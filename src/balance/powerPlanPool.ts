// A pool of Web Workers for the Power Plan (Lab only, S-112).
// Each seed's work (computePowerPlanSeedPart) goes to the next free worker.
// The parts always come back in the order of the seeds list, never in the order
// the workers finish, so every number matches a single-worker run exactly.
// Parts are posted back as they are (no rounding, no JSON text).

import type { LabWorkerMessage, LabWorkerRequest } from './labTypes';
import type {
  PowerPlanSeedJob,
  PowerPlanSeedPart,
  SeedPartsFn,
} from './powerPlanRunner';

export interface PowerPlanSeedPool {
  size: number;
  getParts: SeedPartsFn;
  terminate: () => void;
}

interface CallState {
  failed: boolean;
  onSeedDone: () => void;
}

interface PendingJob {
  jobId: number;
  job: PowerPlanSeedJob;
  baseSeed: number;
  call: CallState;
  resolve: (part: PowerPlanSeedPart) => void;
  reject: (err: Error) => void;
}

interface Slot {
  worker: Worker;
  active: PendingJob | null;
}

let nextPoolId = 1;

export function createPowerPlanSeedPool(size: number): PowerPlanSeedPool {
  const poolSize = Math.max(1, Math.floor(size) || 1);
  const poolId = nextPoolId++;
  const slots: Slot[] = [];
  const queue: PendingJob[] = [];
  let nextJobId = 1;
  let terminated = false;

  function failJob(job: PendingJob, err: Error): void {
    job.call.failed = true;
    job.reject(err);
  }

  function pump(): void {
    if (terminated) return;
    // Drop queued jobs that belong to a call that already failed.
    for (let i = queue.length - 1; i >= 0; i--) {
      if (queue[i].call.failed) queue.splice(i, 1);
    }
    while (queue.length > 0) {
      let slot = slots.find((s) => s.active === null);
      if (!slot && slots.length < poolSize) {
        slot = startSlot();
      }
      if (!slot) return;
      const job = queue.shift() as PendingJob;
      slot.active = job;
      const req: LabWorkerRequest = {
        type: 'run_power_plan_seed',
        runId: poolId,
        jobId: job.jobId,
        job: job.job,
        baseSeed: job.baseSeed,
      };
      slot.worker.postMessage(req);
    }
  }

  function startSlot(): Slot {
    const worker = new Worker(new URL('./labWorker.ts', import.meta.url), {
      type: 'module',
    });
    const slot: Slot = { worker, active: null };
    slots.push(slot);

    worker.onmessage = (event: MessageEvent<LabWorkerMessage>) => {
      const msg = event.data;
      if (terminated || !msg || msg.runId !== poolId) return;
      const job = slot.active;
      if (!job) return;
      if (msg.type === 'power_plan_seed_done' && msg.jobId === job.jobId) {
        slot.active = null;
        if (!job.call.failed) {
          job.call.onSeedDone();
          job.resolve(msg.part);
        }
        pump();
      } else if (msg.type === 'error') {
        slot.active = null;
        failJob(job, new Error(msg.message));
        pump();
      }
    };

    worker.onerror = (err) => {
      if (terminated) return;
      const job = slot.active;
      slot.active = null;
      if (job) {
        failJob(job, new Error(err.message || 'Power Plan worker encountered an error.'));
      }
      pump();
    };

    return slot;
  }

  const getParts: SeedPartsFn = (job, seeds, onSeedDone) => {
    if (terminated) return Promise.reject(new Error('stopped'));
    const call: CallState = { failed: false, onSeedDone };
    const promises = seeds.map(
      (baseSeed) =>
        new Promise<PowerPlanSeedPart>((resolve, reject) => {
          queue.push({
            jobId: nextJobId++,
            job: { ...job, excludedTypes: [...job.excludedTypes] },
            baseSeed,
            call,
            resolve,
            reject,
          });
        })
    );
    pump();
    // Promise.all keeps the order of the seeds list, whatever order the workers finish in.
    return Promise.all(promises);
  };

  const terminate = (): void => {
    if (terminated) return;
    terminated = true;
    const stopped = new Error('stopped');
    for (const slot of slots) {
      slot.worker.terminate();
      if (slot.active) {
        slot.active.call.failed = true;
        slot.active.reject(stopped);
        slot.active = null;
      }
    }
    slots.length = 0;
    for (const job of queue.splice(0, queue.length)) {
      job.call.failed = true;
      job.reject(stopped);
    }
  };

  return { size: poolSize, getParts, terminate };
}

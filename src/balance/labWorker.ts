// Web Worker for the Builder-only Balance Lab.
// Runs the headless balance bot off the main thread so the UI never freezes,
// streaming W1-L1 targets, cell results, progress updates, and verified
// suggestions for any red target cells.

import { runBalanceLab } from './labRunner';
import { LabWorkerMessage, LabWorkerRequest } from './labTypes';
import { computePowerPlanSeedPart, runPowerPlan } from './powerPlanRunner';
import { runSizeCheck } from './sizeCheck';
import { runTestPlans } from './testPlans';

function post(msg: LabWorkerMessage): void {
  self.postMessage(msg);
}

self.onmessage = async (event: MessageEvent<LabWorkerRequest>) => {
  const req = event.data;
  if (!req) return;

  try {
    if (req.type === 'run') {
      runBalanceLab({
        runId: req.runId,
        levelIds: req.levelIds,
        robotMode: req.robotMode,
        gradeMode: req.gradeMode,
        dialsByDifficulty: req.dialsByDifficulty,
        seed: req.seed ?? 101,
        includeTapRows: req.includeTapRows,
        emit: post,
      });
    } else if (req.type === 'run_test_plans') {
      runTestPlans({
        runId: req.runId,
        levelIds: req.levelIds,
        dialsByDifficulty: req.dialsByDifficulty,
        emit: post,
      });
    } else if (req.type === 'run_size_check') {
      const res = runSizeCheck({
        config: req.config,
        onProgress: (info) => {
          post({
            type: 'size_check_progress',
            runId: req.runId,
            completedUnits: info.completedUnits,
            totalUnits: info.totalUnits,
            levelId: info.levelId,
            label: info.label,
          });
        },
        onMapDone: (mapResult) => {
          post({
            type: 'size_check_map_done',
            runId: req.runId,
            mapResult,
          });
        },
      });
      post({
        type: 'size_check_done',
        runId: req.runId,
        elapsedMs: res.elapsedMs,
      });
    } else if (req.type === 'run_power_plan') {
      const result = await runPowerPlan({
        config: req.config,
        onProgress: (info) => {
          post({
            type: 'power_plan_progress',
            runId: req.runId,
            completedUnits: info.completedUnits,
            totalUnits: info.totalUnits,
            label: info.label,
          });
        },
      });
      post({
        type: 'power_plan_done',
        runId: req.runId,
        result,
      });
    } else if (req.type === 'run_power_plan_seed') {
      // One seed of a Power Plan pass (S-112). The part is posted exactly as computed.
      const part = computePowerPlanSeedPart(req.job, req.baseSeed);
      post({
        type: 'power_plan_seed_done',
        runId: req.runId,
        jobId: req.jobId,
        part,
      });
    }
  } catch (err) {
    post({
      type: 'error',
      runId: req.runId,
      message: err instanceof Error ? err.message : String(err),
    });
  }
};

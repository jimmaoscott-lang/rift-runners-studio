import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ClipboardCopy,
  Layers,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { DIFFICULTIES, DIFFICULTY_ORDER, DifficultyId, LevelId } from '../data/level1';
import { getRampTarget, TargetStatus } from '../balance/labTypes';
import { startKeepAwake } from '../balance/keepAwake';
import { createPowerPlanSeedPool, PowerPlanSeedPool } from '../balance/powerPlanPool';
import {
  buildPowerPlanDefenders,
  PLANNED_DEFAULT_BALANCE,
  PLANNED_LEVELS,
  PLANNED_W5_TO_W8_ORDER,
  PLANNED_WORLD_ORDER,
  PLANNED_WORLDS,
  PlannedLevelId,
  PlannedWorldId,
} from '../balance/planned/plannedLevels';
import {
  buildW5ToW8BatchSteps,
  formatPowerPlanPlainText,
  formatTrailPositions,
  getPowerPlanDefenderName,
  makePowerPlanBatchStepKey,
  POWER_PLAN_ALARM_SEEDS,
  POWER_PLAN_BATCH_DIFFS,
  POWER_PLAN_BATCH_MODES,
  POWER_PLAN_SEEDS,
  POWER_PLAN_TUNE_MAX_TRIES,
  PowerPlanBatchStep,
  PowerPlanMode,
  PowerPlanRunResult,
  runPowerPlan,
} from '../balance/powerPlanRunner';

const STORAGE_KEY = 'rift_runners_lab_power_plan_v1_s100';
const BATCH_STORAGE_KEY = 'rift_runners_lab_power_plan_batch_v1_s100';
const MAX_SAVED_RUNS = 250;

// One Web Worker per processor core, at least 1, at most 8 (S-112).
function getPoolSize(): number {
  return Math.max(1, Math.min(navigator.hardwareConcurrency || 2, 8));
}

interface PowerPlanPanelProps {
  copyTextToClipboard: (text: string) => Promise<void>;
}

interface PowerPlanProgressState {
  completedUnits: number;
  totalUnits: number;
  label: string;
  phase: 'idle' | 'running' | 'done' | 'stopped';
}

interface PowerPlanBatchState {
  completedStepKeys: string[];
  tunedScales: Record<string, number>;
  updatedAt: string;
}

const EMPTY_BATCH_STATE: PowerPlanBatchState = {
  completedStepKeys: [],
  tunedScales: {},
  updatedAt: '',
};

function loadSavedRuns(): PowerPlanRunResult[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PowerPlanRunResult =>
        Boolean(item && typeof item === 'object' && typeof item.id === 'string' && item.combatSummary)
    );
  } catch {
    return [];
  }
}

const SAVE_FAILED_MESSAGE =
  'Results could not be saved on this computer (storage is full). Click Copy results now so nothing is lost, then Clear saved.';

// Returns false when the browser refused the save (for example, storage is full).
function saveRunsToStorage(runs: PowerPlanRunResult[]): boolean {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(runs.slice(0, MAX_SAVED_RUNS))
    );
    return true;
  } catch {
    return false;
  }
}

function loadBatchState(): PowerPlanBatchState {
  try {
    const raw = window.localStorage.getItem(BATCH_STORAGE_KEY);
    if (!raw) return EMPTY_BATCH_STATE;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return EMPTY_BATCH_STATE;
    return {
      completedStepKeys: Array.isArray(parsed.completedStepKeys)
        ? parsed.completedStepKeys.filter((x: unknown): x is string => typeof x === 'string')
        : [],
      tunedScales:
        parsed.tunedScales && typeof parsed.tunedScales === 'object'
          ? (parsed.tunedScales as Record<string, number>)
          : {},
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
    };
  } catch {
    return EMPTY_BATCH_STATE;
  }
}

function saveBatchState(state: PowerPlanBatchState): void {
  try {
    window.localStorage.setItem(BATCH_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

function statusBadgeClasses(status: TargetStatus): string {
  if (status === 'green') {
    return 'border-emerald-500/50 bg-emerald-950/60 text-emerald-300';
  }
  if (status === 'yellow') {
    return 'border-amber-400/50 bg-amber-950/60 text-amber-300';
  }
  return 'border-rose-500/50 bg-rose-950/60 text-rose-300';
}

function fmtPct(frac: number): string {
  return `${Math.round(frac * 100)}`;
}

function fmtShortNum(val: number, decimals = 1): string {
  if (!Number.isFinite(val)) return '0';
  const r = Number(val.toFixed(decimals));
  return Number.isInteger(r) ? String(r) : r.toFixed(decimals);
}

export const PowerPlanPanel: React.FC<PowerPlanPanelProps> = ({
  copyTextToClipboard,
}) => {
  const extraDefenders = useMemo(() => buildPowerPlanDefenders(true), []);
  const allBatchSteps = useMemo(() => buildW5ToW8BatchSteps(), []);

  const [levelId, setLevelId] = useState<PlannedLevelId>('w4-l1');
  const [difficulty, setDifficulty] = useState<DifficultyId>('expert');
  const [balanceInput, setBalanceInput] = useState<string>(() =>
    PLANNED_DEFAULT_BALANCE['w4-l1'].expert.toFixed(3)
  );
  const [runs, setRuns] = useState<PowerPlanRunResult[]>(() => loadSavedRuns());
  const runsRef = useRef<PowerPlanRunResult[]>(runs);
  const [saveFailed, setSaveFailed] = useState<boolean>(false);
  const [batchState, setBatchState] = useState<PowerPlanBatchState>(() => loadBatchState());
  const [worldFilter, setWorldFilter] = useState<'all' | PlannedWorldId>('all');

  const [running, setRunning] = useState<boolean>(false);
  const [batchRunning, setBatchRunning] = useState<boolean>(false);
  const [activeMode, setActiveMode] = useState<PowerPlanMode | null>(null);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [progress, setProgress] = useState<PowerPlanProgressState>({
    completedUnits: 0,
    totalUnits: 1,
    label: '',
    phase: 'idle',
  });

  const [poolCores, setPoolCores] = useState<number | null>(null);

  const poolRef = useRef<PowerPlanSeedPool | null>(null);
  // Bumped on every start, Stop and close. A run whose number no longer matches is stale and saves nothing.
  const runIdRef = useRef<number>(0);
  const startedAtRef = useRef<number>(0);
  const batchStateRef = useRef<PowerPlanBatchState>(batchState);

  useEffect(() => {
    batchStateRef.current = batchState;
  }, [batchState]);

  const selectedLevel = PLANNED_LEVELS[levelId];
  const newestTowerName = getPowerPlanDefenderName(
    selectedLevel.newestTower,
    extraDefenders
  );
  const defaultBalanceForCell = PLANNED_DEFAULT_BALANCE[levelId][difficulty];
  const rampTargetPct = getRampTarget(levelId as unknown as LevelId, difficulty);

  // Batch completion stats (20 levels x 2 diffs x 5 modes = 200 steps)
  const batchCompletedSet = useMemo(
    () => new Set(batchState.completedStepKeys),
    [batchState.completedStepKeys]
  );

  const batchLevelStatus = useMemo(() => {
    const map: Record<string, 'done' | 'partial' | 'pending'> = {};
    let doneLevels = 0;
    for (const lid of PLANNED_W5_TO_W8_ORDER) {
      let doneCount = 0;
      const totalPerLevel = POWER_PLAN_BATCH_DIFFS.length * POWER_PLAN_BATCH_MODES.length;
      for (const d of POWER_PLAN_BATCH_DIFFS) {
        for (const m of POWER_PLAN_BATCH_MODES) {
          if (batchCompletedSet.has(makePowerPlanBatchStepKey(lid, d, m))) {
            doneCount += 1;
          }
        }
      }
      if (doneCount >= totalPerLevel) {
        map[lid] = 'done';
        doneLevels += 1;
      } else if (doneCount > 0) {
        map[lid] = 'partial';
      } else {
        map[lid] = 'pending';
      }
    }
    return {
      byLevel: map,
      doneLevels,
      totalLevels: PLANNED_W5_TO_W8_ORDER.length,
      doneSteps: batchCompletedSet.size,
      totalSteps: allBatchSteps.length,
    };
  }, [allBatchSteps.length, batchCompletedSet]);

  const filteredRuns = useMemo(() => {
    if (worldFilter === 'all') return runs;
    return runs.filter((r) => PLANNED_LEVELS[r.levelId]?.worldId === worldFilter);
  }, [runs, worldFilter]);

  const terminatePool = useCallback(() => {
    if (poolRef.current) {
      poolRef.current.terminate();
      poolRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      runIdRef.current += 1;
      terminatePool();
    };
  }, [terminatePool]);

  // Show the new list, save it, and show a red message above the list when the save fails.
  // The message goes away after the next good save.
  const commitRuns = useCallback((next: PowerPlanRunResult[]) => {
    runsRef.current = next;
    setRuns(next);
    setSaveFailed(!saveRunsToStorage(next));
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setElapsedMs(Date.now() - startedAtRef.current);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  // Keep the tab awake while a run is going (S-113).
  useEffect(() => {
    if (!running) return;
    const awake = startKeepAwake();
    return () => awake.release();
  }, [running]);

  const handleSelectLevel = useCallback(
    (nextLevel: PlannedLevelId) => {
      setLevelId(nextLevel);
      setBalanceInput(PLANNED_DEFAULT_BALANCE[nextLevel][difficulty].toFixed(3));
    },
    [difficulty]
  );

  const handleSelectDifficulty = useCallback(
    (nextDiff: DifficultyId) => {
      setDifficulty(nextDiff);
      setBalanceInput(PLANNED_DEFAULT_BALANCE[levelId][nextDiff].toFixed(3));
    },
    [levelId]
  );

  const handleStop = useCallback(() => {
    runIdRef.current += 1;
    terminatePool();
    setRunning(false);
    setBatchRunning(false);
    setActiveMode(null);
    setProgress((prev) => ({
      ...prev,
      label: batchRunning
        ? `Stopped (${batchLevelStatus.doneLevels}/${batchLevelStatus.totalLevels} levels saved). Click Resume anytime.`
        : 'Stopped early.',
      phase: 'stopped',
    }));
  }, [batchLevelStatus.doneLevels, batchLevelStatus.totalLevels, batchRunning, terminatePool]);

  const startRun = useCallback(
    (mode: PowerPlanMode) => {
      terminatePool();
      setErrorMsg(null);
      setCopied(false);

      const parsedScale = Number(balanceInput);
      const balanceScale =
        Number.isFinite(parsedScale) && parsedScale > 0
          ? Number(parsedScale.toFixed(3))
          : defaultBalanceForCell;

      const nextRunId = runIdRef.current + 1;
      runIdRef.current = nextRunId;

      setBatchRunning(false);
      setActiveMode(mode);
      setRunning(true);
      startedAtRef.current = Date.now();
      setElapsedMs(0);
      setProgress({
        completedUnits: 0,
        totalUnits:
          mode === 'tune'
            ? POWER_PLAN_SEEDS.length * POWER_PLAN_TUNE_MAX_TRIES
            : POWER_PLAN_ALARM_SEEDS.length,
        label: `Starting ${levelId.toUpperCase()} ${DIFFICULTIES[difficulty].label}...`,
        phase: 'running',
      });

      // The seeds of one run go to a pool of workers, one per core. The tune loop
      // and the combining of results stay here, in order (S-112).
      const pool = createPowerPlanSeedPool(getPoolSize());
      poolRef.current = pool;
      setPoolCores(pool.size);

      void (async () => {
        try {
          const result = await runPowerPlan(
            {
              config: {
                levelId,
                difficulty,
                balanceScale,
                mode,
              },
              onProgress: (info) => {
                if (runIdRef.current !== nextRunId) return;
                setProgress({
                  completedUnits: info.completedUnits,
                  totalUnits: Math.max(1, info.totalUnits),
                  label: info.label,
                  phase: 'running',
                });
              },
            },
            pool.getParts
          );
          if (runIdRef.current !== nextRunId) return;
          commitRuns([result, ...runsRef.current].slice(0, MAX_SAVED_RUNS));
          if (result.mode === 'tune') {
            setBalanceInput(result.balanceScale.toFixed(3));
          }
          setElapsedMs(result.elapsedMs);
          setProgress((prev) => ({
            ...prev,
            completedUnits: prev.totalUnits,
            label: `Finished ${result.levelId.toUpperCase()} ${DIFFICULTIES[result.difficulty].label} (${result.modeLabel})`,
            phase: 'done',
          }));
          setRunning(false);
          setActiveMode(null);
        } catch (err) {
          if (runIdRef.current !== nextRunId) return;
          setErrorMsg(
            err instanceof Error && err.message
              ? err.message
              : 'Power Plan worker encountered an error.'
          );
          setRunning(false);
          setActiveMode(null);
          setProgress((prev) => ({ ...prev, phase: 'stopped' }));
        } finally {
          pool.terminate();
          if (poolRef.current === pool) poolRef.current = null;
        }
      })();
    },
    [balanceInput, commitRuns, defaultBalanceForCell, difficulty, levelId, terminatePool]
  );

  // Batch runner for Worlds 5 to 8 (Hard & Expert, 4-seed tune then 8-seed alarms + control), saving after every step.
  // One pool of workers serves the whole batch. The steps run one after another; only the seeds inside a step run side by side.
  const runBatch = useCallback(
    async (pool: PowerPlanSeedPool, stepList: PowerPlanBatchStep[], myRunId: number) => {
      const isStale = () => runIdRef.current !== myRunId;
      try {
        for (;;) {
          if (isStale()) return;
          const curState = batchStateRef.current;
          const doneSet = new Set(curState.completedStepKeys);
          const nextStepIdx = stepList.findIndex((s) => !doneSet.has(s.key));

          if (nextStepIdx < 0) {
            setRunning(false);
            setBatchRunning(false);
            setActiveMode(null);
            setProgress({
              completedUnits: stepList.length,
              totalUnits: stepList.length,
              label: `Finished all ${PLANNED_W5_TO_W8_ORDER.length} Worlds 5 to 8 levels (Hard & Expert tune + alarms).`,
              phase: 'done',
            });
            return;
          }

          const step = stepList[nextStepIdx];
          const cellKey = `${step.levelId}:${step.difficulty}`;
          const scale =
            step.mode === 'tune'
              ? PLANNED_DEFAULT_BALANCE[step.levelId][step.difficulty]
              : (curState.tunedScales[cellKey] ??
                PLANNED_DEFAULT_BALANCE[step.levelId][step.difficulty]);

          setActiveMode(step.mode);

          const stepNum = doneSet.size + 1;
          const prefix = `W5-W8 batch (${stepNum}/${stepList.length}) · ${step.levelId.toUpperCase()} ${DIFFICULTIES[step.difficulty].label} · `;

          setProgress({
            completedUnits: doneSet.size,
            totalUnits: stepList.length,
            label: `${prefix}${step.mode}...`,
            phase: 'running',
          });

          const result = await runPowerPlan(
            {
              config: {
                levelId: step.levelId,
                difficulty: step.difficulty,
                balanceScale: scale,
                mode: step.mode,
              },
              onProgress: (info) => {
                if (isStale()) return;
                const frac =
                  info.totalUnits > 0
                    ? Math.min(0.99, info.completedUnits / info.totalUnits)
                    : 0;
                setProgress({
                  completedUnits: doneSet.size + frac,
                  totalUnits: stepList.length,
                  label: `${prefix}${info.label}`,
                  phase: 'running',
                });
              },
            },
            pool.getParts
          );
          if (isStale()) return;

          commitRuns([result, ...runsRef.current].slice(0, MAX_SAVED_RUNS));

          const updatedDone = Array.from(
            new Set([...batchStateRef.current.completedStepKeys, step.key])
          );
          const updatedScales = { ...batchStateRef.current.tunedScales };
          if (step.mode === 'tune') {
            updatedScales[cellKey] = result.balanceScale;
          }
          const nextBatchState: PowerPlanBatchState = {
            completedStepKeys: updatedDone,
            tunedScales: updatedScales,
            updatedAt: new Date().toISOString(),
          };
          batchStateRef.current = nextBatchState;
          saveBatchState(nextBatchState);
          setBatchState(nextBatchState);
        }
      } catch (err) {
        if (isStale()) return;
        setErrorMsg(
          err instanceof Error && err.message
            ? err.message
            : 'Power Plan batch worker encountered an error.'
        );
        setRunning(false);
        setBatchRunning(false);
        setActiveMode(null);
        setProgress((prev) => ({ ...prev, phase: 'stopped' }));
      } finally {
        pool.terminate();
        if (poolRef.current === pool) poolRef.current = null;
      }
    },
    [commitRuns]
  );

  const handleStartOrResumeBatch = useCallback(
    (forceRestart = false) => {
      terminatePool();
      setErrorMsg(null);
      setCopied(false);

      const nextRunId = runIdRef.current + 1;
      runIdRef.current = nextRunId;

      if (forceRestart || batchLevelStatus.doneSteps >= allBatchSteps.length) {
        const fresh = { ...EMPTY_BATCH_STATE, updatedAt: new Date().toISOString() };
        batchStateRef.current = fresh;
        saveBatchState(fresh);
        setBatchState(fresh);
      }

      setRunning(true);
      setBatchRunning(true);
      startedAtRef.current = Date.now();
      setElapsedMs(0);

      const pool = createPowerPlanSeedPool(getPoolSize());
      poolRef.current = pool;
      setPoolCores(pool.size);
      void runBatch(pool, allBatchSteps, nextRunId);
    },
    [allBatchSteps, batchLevelStatus.doneSteps, runBatch, terminatePool]
  );

  const handleResetBatch = useCallback(() => {
    if (running) return;
    batchStateRef.current = EMPTY_BATCH_STATE;
    setBatchState(EMPTY_BATCH_STATE);
    try {
      window.localStorage.removeItem(BATCH_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, [running]);

  const handleCopyResults = useCallback(async () => {
    if (runs.length === 0) return;
    const text = formatPowerPlanPlainText(runs);
    await copyTextToClipboard(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  }, [copyTextToClipboard, runs]);

  const handleClearSaved = useCallback(() => {
    runsRef.current = [];
    setRuns([]);
    setSaveFailed(false);
    batchStateRef.current = EMPTY_BATCH_STATE;
    setBatchState(EMPTY_BATCH_STATE);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(BATCH_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleRemoveRun = useCallback(
    (id: string) => {
      commitRuns(runsRef.current.filter((r) => r.id !== id));
    },
    [commitRuns]
  );

  const pctRatio =
    progress.totalUnits > 0
      ? Math.min(1, Math.max(0, progress.completedUnits / progress.totalUnits))
      : 0;
  const pctDisplay = Math.round(pctRatio * 100);

  const hasPartialBatch =
    batchLevelStatus.doneSteps > 0 && batchLevelStatus.doneSteps < batchLevelStatus.totalSteps;
  const hasCompleteBatch =
    batchLevelStatus.doneSteps >= batchLevelStatus.totalSteps && batchLevelStatus.totalSteps > 0;

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      {/* Controls Bar */}
      <div className="flex flex-col gap-2.5 border-b border-slate-800 bg-[#0f1524] px-4 xl:px-6 py-3 shrink-0">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <span className="font-medium text-slate-400">Level</span>
            <select
              value={levelId}
              disabled={running}
              onChange={(e) => handleSelectLevel(e.target.value as PlannedLevelId)}
              className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-100 focus:border-cyan-400 focus:outline-none disabled:opacity-50"
            >
              {PLANNED_WORLD_ORDER.map((wid) => {
                const world = PLANNED_WORLDS[wid];
                return (
                  <optgroup key={wid} label={world.name}>
                    {world.levelIds.map((id) => {
                      const lv = PLANNED_LEVELS[id];
                      const newName = getPowerPlanDefenderName(lv.newestTower, extraDefenders);
                      return (
                        <option key={id} value={id}>
                          {id.toUpperCase()} · {lv.name} ({lv.borrowedFrom.toUpperCase()} map, new:{' '}
                          {newName})
                        </option>
                      );
                    })}
                  </optgroup>
                );
              })}
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-300">
            <span className="font-medium text-slate-400">Difficulty</span>
            <select
              value={difficulty}
              disabled={running}
              onChange={(e) => handleSelectDifficulty(e.target.value as DifficultyId)}
              className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-100 focus:border-cyan-400 focus:outline-none disabled:opacity-50"
            >
              {DIFFICULTY_ORDER.map((d) => (
                <option key={d} value={d}>
                  {DIFFICULTIES[d].label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-300">
            <span className="font-medium text-slate-400">Health scale</span>
            <input
              type="number"
              step="0.005"
              min="0.05"
              max="2"
              value={balanceInput}
              disabled={running}
              onChange={(e) => setBalanceInput(e.target.value)}
              className="w-24 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs font-medium text-slate-100 focus:border-cyan-400 focus:outline-none disabled:opacity-50"
            />
          </label>

          {Math.abs(Number(balanceInput) - defaultBalanceForCell) > 0.0005 && !running && (
            <button
              type="button"
              onClick={() => setBalanceInput(defaultBalanceForCell.toFixed(3))}
              className="text-[11px] text-cyan-300 hover:text-cyan-200 underline cursor-pointer"
            >
              Reset ({defaultBalanceForCell.toFixed(3)})
            </button>
          )}

          <span className="font-mono text-[11px] text-slate-400">
            Ramp target: <strong className="text-slate-200">{rampTargetPct.toFixed(1)}A</strong> ·
            Start <strong className="text-slate-200">{selectedLevel.startCrystals}</strong> cr ·
            Pay <strong className="text-slate-200">{selectedLevel.economy.readingPayMult.toFixed(2)}x</strong>{' '}
            (cap {selectedLevel.economy.waveKillCap})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!running ? (
            <>
              <button
                type="button"
                onClick={() => startRun('all')}
                className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Run
              </button>
              <button
                type="button"
                onClick={() => startRun('no_newest')}
                className="inline-flex items-center gap-1.5 rounded-md border border-cyan-400/60 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20 transition-colors cursor-pointer"
              >
                Without {newestTowerName}
              </button>
              <button
                type="button"
                onClick={() => startRun('no_rail')}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400/60 hover:text-white transition-colors cursor-pointer"
              >
                Without Rail Turret
              </button>
              <button
                type="button"
                onClick={() => startRun('no_flame')}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400/60 hover:text-white transition-colors cursor-pointer"
              >
                Without Flamethrower
              </button>
              <button
                type="button"
                onClick={() => startRun('control')}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400/60 hover:text-white transition-colors cursor-pointer"
              >
                Control (no Archer)
              </button>
              <button
                type="button"
                onClick={() => startRun('tune')}
                className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/60 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20 transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Tune to ramp
              </button>

              <span className="h-4 w-px bg-slate-700 mx-0.5" />

              <button
                type="button"
                onClick={() => handleStartOrResumeBatch(false)}
                className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400/60 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 transition-colors cursor-pointer"
              >
                <Layers className="h-3.5 w-3.5" />
                {hasPartialBatch
                  ? `Resume Worlds 5 to 8 (${batchLevelStatus.doneLevels}/${batchLevelStatus.totalLevels} levels)`
                  : 'Run all Worlds 5 to 8'}
              </button>

              {(hasPartialBatch || hasCompleteBatch) && (
                <button
                  type="button"
                  onClick={handleResetBatch}
                  title="Reset Worlds 5 to 8 batch progress"
                  className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset batch
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={handleStop}
              className="inline-flex items-center gap-1.5 rounded-md border border-rose-500/70 bg-rose-500/15 px-3.5 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 transition-colors cursor-pointer"
            >
              <Square className="h-3 w-3 fill-current" />
              Stop
            </button>
          )}

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              disabled={runs.length === 0}
              onClick={handleCopyResults}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400/70 hover:text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <ClipboardCopy className="h-3.5 w-3.5" />
                  Copy results{runs.length > 0 ? ` (${runs.length})` : ''}
                </>
              )}
            </button>

            <button
              type="button"
              disabled={(runs.length === 0 && batchLevelStatus.doneSteps === 0) || running}
              onClick={handleClearSaved}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-rose-500/60 hover:text-rose-200 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear saved
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>
            Lab-only Worlds 4 to 8 stand-in levels (borrowed built maps, Fix D Rail pierce 3, Overcharge armor pierce, Grounding Nets, +15% pay per world after W3). Run all Worlds 5 to 8 runs Hard &amp; Expert (4-seed tune, then 8-seed alarms &amp; control) and saves after every step.
          </span>
          {runs.length > 0 && (
            <div className="flex items-center gap-1 shrink-0">
              <span className="text-slate-500 mr-1">Filter:</span>
              {(['all', ...PLANNED_WORLD_ORDER] as const).map((wf) => (
                <button
                  key={wf}
                  type="button"
                  onClick={() => setWorldFilter(wf)}
                  className={`rounded px-2 py-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
                    worldFilter === wf
                      ? 'bg-cyan-500 text-slate-950 font-semibold'
                      : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-700'
                  }`}
                >
                  {wf === 'all' ? 'All' : wf.toUpperCase()}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Worlds 5 to 8 Batch Progress Map (shown when batch has progress or is running) */}
      {(batchRunning || batchLevelStatus.doneSteps > 0) && (
        <div className="border-b border-slate-800 bg-[#0d1322] px-4 xl:px-6 py-2 shrink-0 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="font-semibold text-emerald-300 shrink-0">
            Worlds 5 to 8 batch ({batchLevelStatus.doneLevels}/{batchLevelStatus.totalLevels} levels ·{' '}
            {batchLevelStatus.doneSteps}/{batchLevelStatus.totalSteps} steps):
          </span>
          <div className="flex flex-wrap items-center gap-1">
            {PLANNED_W5_TO_W8_ORDER.map((lid) => {
              const st = batchLevelStatus.byLevel[lid];
              const cls =
                st === 'done'
                  ? 'border-emerald-500/50 bg-emerald-950/70 text-emerald-300'
                  : st === 'partial'
                    ? 'border-cyan-400/60 bg-cyan-950/60 text-cyan-200'
                    : 'border-slate-700/80 bg-slate-900/70 text-slate-500';
              return (
                <span
                  key={lid}
                  className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${cls}`}
                >
                  {lid.toUpperCase()}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Progress Strip */}
      {progress.phase !== 'idle' && (
        <div className="border-b border-slate-800 bg-[#0d1220] px-4 xl:px-6 py-2.5 shrink-0">
          <div className="flex items-center justify-between gap-4 text-xs mb-1.5">
            <span className="text-slate-200 truncate">
              {progress.label || (activeMode ? `Running ${activeMode}...` : '')}
            </span>
            <div className="flex items-center gap-3 font-mono tabular-nums text-slate-300 shrink-0">
              <span>{pctDisplay}%</span>
              <span className="text-slate-500">{(elapsedMs / 1000).toFixed(1)}s</span>
              {running && poolCores !== null && (
                <span className="text-slate-500">
                  Using {poolCores} {poolCores === 1 ? 'core' : 'cores'}
                </span>
              )}
            </div>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-800">
            <div
              className={`h-full w-full origin-left transition-transform duration-150 ${
                progress.phase === 'done'
                  ? 'bg-emerald-400'
                  : progress.phase === 'stopped'
                    ? 'bg-amber-400'
                    : 'bg-cyan-400'
              }`}
              style={{ transform: `scaleX(${pctRatio})` }}
            />
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="border-b border-rose-500/40 bg-rose-950/50 px-4 xl:px-6 py-2.5 text-xs text-rose-200 shrink-0">
          {errorMsg}
        </div>
      )}

      {saveFailed && (
        <div
          role="alert"
          className="border-b border-rose-500/40 bg-rose-950/50 px-4 xl:px-6 py-2.5 text-xs font-semibold text-rose-200 shrink-0"
        >
          {SAVE_FAILED_MESSAGE}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden px-4 xl:px-6 py-4 space-y-4">
        {filteredRuns.length === 0 ? (
          <div className="max-w-2xl rounded-lg border border-slate-800 bg-[#131929] p-6">
            <h2 className="text-sm font-semibold text-white">
              {runs.length === 0
                ? 'Ready to test Worlds 4 to 8 stand-in levels'
                : `No saved runs for ${worldFilter.toUpperCase()} yet`}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Pick any World 4 through World 8 stand-in level above to run a single test or Tune to ramp, or press Run all Worlds 5 to 8 to sweep Hard and Expert across all 20 levels (tune then alarms) with automatic saving so you can stop and resume anytime.
            </p>
          </div>
        ) : (
          filteredRuns.map((run) => {
            const diffLabel = DIFFICULTIES[run.difficulty].label;
            return (
              <section
                key={run.id}
                className="rounded-lg border border-slate-800 bg-[#131929] overflow-hidden"
              >
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                    <span className="font-mono text-xs font-semibold text-cyan-300">
                      {run.levelId.toUpperCase()}
                    </span>
                    <h3 className="text-sm font-semibold text-white">{run.levelName}</h3>
                    <span className="text-xs text-slate-400">({run.borrowedMapLabel})</span>
                    <span className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-slate-200">
                      {diffLabel}
                    </span>
                    <span className="rounded border border-cyan-500/40 bg-cyan-950/50 px-2 py-0.5 text-[11px] font-medium text-cyan-200">
                      {run.modeLabel}
                    </span>
                    <span className="font-mono text-xs text-slate-300">
                      health {run.balanceScale.toFixed(3)}
                    </span>
                    <span
                      className={`rounded border px-2 py-0.5 font-mono text-[11px] font-semibold ${statusBadgeClasses(
                        run.rampStatus
                      )}`}
                    >
                      {run.rampLabel} (ramp {run.rampTargetPct.toFixed(1)}A)
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-slate-400 shrink-0">
                    <span className="font-mono tabular-nums">
                      {(run.elapsedMs / 1000).toFixed(1)}s
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveRun(run.id)}
                      title="Remove saved run"
                      className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-slate-200 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Top Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-800 border-b border-slate-800 bg-[#0f1524]">
                  <div className="px-4 py-2.5">
                    <div className="text-[11px] text-slate-400">Lab target (avg best + 75th)</div>
                    <div className="mt-0.5 font-mono tabular-nums text-base font-semibold text-white">
                      {fmtPct(run.labWinRate)}W / {fmtPct(run.labAnchorPct)}A
                    </div>
                  </div>
                  <div className="px-4 py-2.5">
                    <div className="text-[11px] text-slate-400">Best plan</div>
                    <div className="mt-0.5 font-mono tabular-nums text-base font-semibold text-cyan-200">
                      {fmtPct(run.bestWinRate)}W / {fmtPct(run.bestAnchorPct)}A
                    </div>
                  </div>
                  <div className="px-4 py-2.5">
                    <div className="text-[11px] text-slate-400">Good plan (75th pct)</div>
                    <div className="mt-0.5 font-mono tabular-nums text-base font-semibold text-slate-200">
                      {fmtPct(run.goodWinRate)}W / {fmtPct(run.goodAnchorPct)}A
                    </div>
                  </div>
                  <div className="px-4 py-2.5">
                    <div className="text-[11px] text-slate-400">Any plan wins</div>
                    <div className="mt-0.5 font-mono tabular-nums text-base font-semibold text-slate-200">
                      {fmtPct(run.anyPlanWinRate)}%
                    </div>
                  </div>
                </div>

                {/* Tune History */}
                {run.tuneHistory && run.tuneHistory.length > 0 && (
                  <div className="border-b border-slate-800 bg-[#0d1322] px-4 py-2 text-[11px] font-mono tabular-nums text-slate-300 flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="text-amber-300 font-semibold">Tune tries:</span>
                    {run.tuneHistory.map((step) => (
                      <span
                        key={step.tryIndex}
                        className={
                          step.chosen
                            ? 'rounded bg-emerald-950/70 px-1.5 py-0.5 text-emerald-300 ring-1 ring-emerald-500/40'
                            : 'text-slate-400'
                        }
                      >
                        #{step.tryIndex} {step.balanceScale.toFixed(3)} =&gt; {step.labWinPct}W/
                        {step.labAnchorPct}A (any {step.anyPlanPct}%)
                      </span>
                    ))}
                  </div>
                )}

                {/* Best Plan Combat Report */}
                <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
                  <div className="lg:col-span-2 p-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
                      <h4 className="text-xs font-semibold text-slate-200">
                        Best plan report ({run.combatSummary.replayedSims} sims across{' '}
                        {run.seeds.length} seeds)
                      </h4>
                      <span className="font-mono tabular-nums text-[11px] text-slate-400">
                        Avg total damage:{' '}
                        {Math.round(run.combatSummary.totalAvgDamage).toLocaleString()}
                      </span>
                    </div>

                    {run.combatSummary.weapons.length === 0 ? (
                      <div className="text-xs text-slate-500">No weapon activity recorded.</div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-800 text-[11px] text-slate-400">
                              <th className="py-1.5 pr-3 font-medium">Weapon</th>
                              <th className="py-1.5 px-2 font-medium text-right">Count</th>
                              <th className="py-1.5 px-2 font-medium text-right">Damage %</th>
                              <th className="py-1.5 px-2 font-medium text-right">Dmg / crystal</th>
                              <th className="py-1.5 pl-3 font-medium">Trail pos (0 to 1)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums">
                            {run.combatSummary.weapons.map((w) => (
                              <tr key={w.weaponId}>
                                <td className="py-1.5 pr-3 font-sans font-medium text-slate-100">
                                  {w.name}
                                </td>
                                <td className="py-1.5 px-2 text-right whitespace-nowrap text-white">
                                  {fmtShortNum(w.avgCount, 1)}{' '}
                                  <span className="font-sans text-[11px] text-slate-400">
                                    {w.trackingLabel}
                                  </span>
                                </td>
                                <td className="py-1.5 px-2 text-right text-cyan-200">
                                  {w.damageSharePct.toFixed(1)}%
                                </td>
                                <td className="py-1.5 px-2 text-right text-slate-300">
                                  {w.damagePerCrystal !== null
                                    ? fmtShortNum(w.damagePerCrystal, 1)
                                    : 'free'}
                                </td>
                                <td className="py-1.5 pl-3 text-slate-300">
                                  {formatTrailPositions(w)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Right: Got past */}
                  <div className="p-4">
                    <h4 className="text-xs font-semibold text-slate-200 mb-2.5">Got past</h4>
                    {run.combatSummary.leaked.length === 0 ? (
                      <div className="text-xs text-emerald-300">None leaked.</div>
                    ) : (
                      <ul className="space-y-1.5">
                        {run.combatSummary.leaked.map((leak) => (
                          <li
                            key={leak.creatureId}
                            className="flex items-baseline justify-between gap-2 rounded border border-rose-500/30 bg-rose-950/30 px-2.5 py-1.5 text-xs"
                          >
                            <span className="font-medium text-rose-100">{leak.name}</span>
                            <span className="font-mono tabular-nums text-rose-300">
                              {fmtShortNum(leak.avgLeaked, 1)} avg ({leak.totalLeaked} total)
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {/* Per-seed plans collapsible */}
                <details className="border-t border-slate-800 bg-[#0b101d]">
                  <summary className="cursor-pointer select-none px-4 py-2 text-xs font-medium text-cyan-300 hover:text-cyan-200">
                    Per-seed breakdown ({run.seedSummaries.length} seeds)
                  </summary>
                  <div className="border-t border-slate-800/80 px-4 py-2.5 space-y-1 font-mono tabular-nums text-[11px] text-slate-300">
                    {run.seedSummaries.map((s) => (
                      <div key={s.baseSeed} className="break-words">
                        <span className="text-slate-400">Seed {s.baseSeed}:</span> any{' '}
                        {fmtPct(s.anyPlanWinRate)}% · best {fmtPct(s.bestWinRate)}W/
                        {fmtPct(s.bestAnchorPct)}A ({s.planSummary || 'empty'}) · good{' '}
                        {fmtPct(s.goodWinRate)}W/{fmtPct(s.goodAnchorPct)}A
                      </div>
                    ))}
                  </div>
                </details>
              </section>
            );
          })
        )}
      </main>
    </div>
  );
};

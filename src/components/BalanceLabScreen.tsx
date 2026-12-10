import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ClipboardCopy, Play, Square, X } from 'lucide-react';
import {
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  DifficultyId,
  LEVEL_ORDER,
  LEVELS,
  LevelId,
} from '../data/level1';
import {
  DEFAULT_DIFFICULTY_DIAL_ROW,
  DifficultyDials,
} from '../lib/metrics';
import {
  ANY_PLAN_SUMMARY_LINE,
  DEFAULT_LAB_GRADE_MODE,
  DEFAULT_LAB_ROBOT_MODE,
  EXPERT_CEILING,
  formatBestWithoutRailLine,
  formatDifficultyTowerChecksLines,
  formatLabResultsPlainText,
  formatRailOpeningsLine,
  formatRampTargetDetailLine,
  formatTapRowLine,
  formatTargetAnyPlanLabel,
  formatTargetCellChecksLines,
  formatTestPlansPlainText,
  getDefaultW1L1Targets,
  isTargetCell,
  LAB_ACCURACIES,
  LAB_GRADE_LABELS,
  LAB_ROBOT_LABELS,
  LAB_ROBOT_VERSION,
  LabCellResult,
  LabGradeMode,
  LabRobotMode,
  LabWorkerMessage,
  LevelLabResult,
  LevelTestPlansResult,
  RAMP_SUMMARY_LINE,
  TARGET_ACCURACY_BY_DIFF,
  TargetStatus,
  TestPlanCellResult,
  TestPlanExtraRowCell,
  TestPlanVerdict,
  W1L1Targets,
} from '../balance/labTypes';
import { ReadingAccuracy, SimDials } from '../balance/sim';
import { TEST_PLAN_NAMES, TEST_PLAN_ORDER } from '../balance/testPlans';
import { startKeepAwake } from '../balance/keepAwake';
import { PowerPlanPanel } from './PowerPlanPanel';
import { SizeCheckPanel } from './SizeCheckPanel';

interface BalanceLabScreenProps {
  defaultLevelId: LevelId;
  difficultyDials: DifficultyDials;
  onClose: () => void;
}

type SelectionValue = 'all' | LevelId;
type LabTab = 'balance' | 'size_check' | 'power_plan';

function fmtPct(fraction: number): string {
  return `${Math.round(fraction * 100)}%`;
}

function fmtScale(val: number): string {
  return Number(val.toFixed(2)).toString();
}

function formatClosestCallRow(cell: LabCellResult): string | null {
  if (!cell.closestByWave || cell.closestByWave.length === 0) return null;
  const parts = cell.closestByWave.map((val, idx) => {
    const label = cell.waveLabels?.[idx];
    const suffix = label ? ` (${label})` : '';
    return `W${idx + 1} ${fmtPct(val)}${suffix}`;
  });
  return `Closest call: ${parts.join(' · ')}`;
}

function targetCellClasses(status?: TargetStatus): string {
  if (status === 'green') {
    return 'bg-emerald-950/55 ring-1 ring-inset ring-emerald-500/45';
  }
  if (status === 'yellow') {
    return 'bg-amber-950/50 ring-1 ring-inset ring-amber-400/45';
  }
  if (status === 'red') {
    return 'bg-rose-950/55 ring-1 ring-inset ring-rose-500/50';
  }
  return 'bg-slate-900/60 ring-1 ring-inset ring-slate-700/70';
}

function targetLabelClasses(status?: TargetStatus): string {
  if (status === 'green') return 'text-emerald-300';
  if (status === 'yellow') return 'text-amber-300';
  if (status === 'red') return 'text-rose-300';
  return 'text-slate-400';
}

function testPlanVerdictCellClasses(
  verdict?: TestPlanVerdict,
  available: boolean = true
): string {
  if (!available) {
    return 'bg-slate-900/35 text-slate-500';
  }
  if (verdict === 'PASS') {
    return 'bg-emerald-950/50 ring-1 ring-inset ring-emerald-500/35 text-emerald-200';
  }
  if (
    verdict === 'FAIL' ||
    verdict === 'FAIL (easy)' ||
    verdict === 'FAIL (hopeless)'
  ) {
    return 'bg-rose-950/55 ring-1 ring-inset ring-rose-500/45 text-rose-200';
  }
  return 'bg-slate-900/40 text-slate-300';
}

function testPlanVerdictLabelClasses(verdict?: TestPlanVerdict): string {
  if (verdict === 'PASS') return 'text-emerald-300';
  if (
    verdict === 'FAIL' ||
    verdict === 'FAIL (easy)' ||
    verdict === 'FAIL (hopeless)'
  ) {
    return 'text-rose-300';
  }
  return 'text-slate-400';
}

const TEST_PLAN_EXTRA_ROWS: ReadonlyArray<{ key: string; label: string }> = [
  { key: 'p10_60', label: '#10 Counter plan, 60% reader' },
  { key: 'p11_60', label: '#11 Intel cards, 60% reader' },
  { key: 'strongest_nopow', label: 'Strongest test plan, powers off' },
];

export const BalanceLabScreen: React.FC<BalanceLabScreenProps> = ({
  defaultLevelId,
  difficultyDials,
  onClose,
}) => {
  const playableLevels = useMemo(
    () => LEVEL_ORDER.filter((id) => Boolean(LEVELS[id] && !LEVELS[id].comingSoon)),
    []
  );

  const initialSelection: SelectionValue = playableLevels.includes(defaultLevelId)
    ? defaultLevelId
    : playableLevels[0] || 'w1-l1';

  const [activeTab, setActiveTab] = useState<LabTab>('balance');
  const [selection, setSelection] = useState<SelectionValue>(initialSelection);
  const [robotMode, setRobotMode] = useState<LabRobotMode>(DEFAULT_LAB_ROBOT_MODE);
  const [runRobotMode, setRunRobotMode] = useState<LabRobotMode>(DEFAULT_LAB_ROBOT_MODE);
  const [gradeMode, setGradeMode] = useState<LabGradeMode>(DEFAULT_LAB_GRADE_MODE);
  const [runGradeMode, setRunGradeMode] = useState<LabGradeMode>(DEFAULT_LAB_GRADE_MODE);
  const [applyCustomDials, setApplyCustomDials] = useState(false);
  const [includeTapRows, setIncludeTapRows] = useState(false);
  const [running, setRunning] = useState(false);
  const [activeRunKind, setActiveRunKind] = useState<'lab' | 'test_plans'>('lab');
  const [runLevelIds, setRunLevelIds] = useState<LevelId[]>([]);
  const [resultsByLevel, setResultsByLevel] = useState<
    Partial<Record<LevelId, LevelLabResult>>
  >({});
  const [testPlanLevelIds, setTestPlanLevelIds] = useState<LevelId[]>([]);
  const [testPlanResultsByLevel, setTestPlanResultsByLevel] = useState<
    Partial<Record<LevelId, LevelTestPlansResult>>
  >({});
  const [targets, setTargets] = useState<W1L1Targets>(() =>
    getDefaultW1L1Targets(DEFAULT_LAB_ROBOT_MODE)
  );
  const [progress, setProgress] = useState<{
    completedUnits: number;
    totalUnits: number;
    levelId?: LevelId;
    difficulty?: DifficultyId;
    readingAccuracy?: ReadingAccuracy;
    label?: string;
    phase:
      | 'idle'
      | 'calibrate'
      | 'sim'
      | 'tap'
      | 'suggest'
      | 'test_plans'
      | 'done'
      | 'stopped';
  }>({ completedUnits: 0, totalUnits: 1, phase: 'idle' });
  const [elapsedMs, setElapsedMs] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedTestPlans, setCopiedTestPlans] = useState(false);

  const workerRef = useRef<Worker | null>(null);
  const runIdRef = useRef(0);
  const startedAtRef = useRef(0);

  const customDialsActive = useMemo(() => {
    return DIFFICULTY_ORDER.some((d) => {
      const row = difficultyDials[d];
      return (
        row.healthPct !== DEFAULT_DIFFICULTY_DIAL_ROW.healthPct ||
        row.speedPct !== DEFAULT_DIFFICULTY_DIAL_ROW.speedPct ||
        row.countPct !== DEFAULT_DIFFICULTY_DIAL_ROW.countPct ||
        row.extraWords !== DEFAULT_DIFFICULTY_DIAL_ROW.extraWords
      );
    });
  }, [difficultyDials]);

  const terminateWorker = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      terminateWorker();
    };
  }, [terminateWorker]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setElapsedMs(Date.now() - startedAtRef.current);
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  // Keep the tab awake while a run is going (S-113).
  useEffect(() => {
    if (!running) return;
    const awake = startKeepAwake();
    return () => awake.release();
  }, [running]);

  const handleStop = useCallback(() => {
    terminateWorker();
    setRunning(false);
    setProgress((prev) => ({ ...prev, phase: 'stopped' }));
  }, [terminateWorker]);

  const handleRun = useCallback(() => {
    terminateWorker();
    setErrorMsg(null);
    setCopied(false);

    const targetIds: LevelId[] =
      selection === 'all' ? playableLevels : [selection];
    if (targetIds.length === 0) return;

    const nextRunId = runIdRef.current + 1;
    runIdRef.current = nextRunId;

    const initialMap: Partial<Record<LevelId, LevelLabResult>> = {};
    for (const id of targetIds) {
      initialMap[id] = {
        levelId: id,
        cells: {},
        suggestions: [],
        completed: false,
      };
    }

    setActiveRunKind('lab');
    setRunLevelIds(targetIds);
    setRunRobotMode(robotMode);
    setRunGradeMode(gradeMode);
    setTargets(getDefaultW1L1Targets(robotMode));
    setResultsByLevel(initialMap);
    setProgress({
      completedUnits: 0,
      totalUnits: Math.max(1, targetIds.length * 16 * 380),
      levelId: targetIds[0],
      difficulty: 'easy',
      readingAccuracy: 0.4,
      phase: 'sim',
    });
    startedAtRef.current = Date.now();
    setElapsedMs(0);
    setRunning(true);

    const worker = new Worker(
      new URL('../balance/labWorker.ts', import.meta.url),
      { type: 'module' }
    );
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<LabWorkerMessage>) => {
      const msg = event.data;
      if (!msg || msg.runId !== runIdRef.current) return;

      if (msg.type === 'targets') {
        setTargets(msg.targets);
      } else if (msg.type === 'progress') {
        setProgress({
          completedUnits: msg.completedUnits,
          totalUnits: msg.totalUnits,
          levelId: msg.levelId,
          difficulty: msg.difficulty,
          readingAccuracy: msg.readingAccuracy,
          phase: msg.phase,
        });
      } else if (msg.type === 'cell') {
        const cell: LabCellResult = msg.cell;
        setResultsByLevel((prev) => {
          const existing = prev[cell.levelId] || {
            levelId: cell.levelId,
            cells: {},
            suggestions: [],
            completed: false,
          };
          const diffRow = {
            ...(existing.cells[cell.difficulty] || {}),
            [cell.readingAccuracy]: cell,
          };
          return {
            ...prev,
            [cell.levelId]: {
              ...existing,
              cells: {
                ...existing.cells,
                [cell.difficulty]: diffRow,
              },
            },
          };
        });
      } else if (msg.type === 'tap_cell') {
        const tapCell = msg.tapCell;
        setResultsByLevel((prev) => {
          const existing = prev[tapCell.levelId];
          if (!existing) return prev;
          return {
            ...prev,
            [tapCell.levelId]: {
              ...existing,
              tapRow: {
                ...(existing.tapRow || {}),
                [tapCell.difficulty]: tapCell,
              },
            },
          };
        });
      } else if (msg.type === 'level_probing') {
        setResultsByLevel((prev) => {
          const existing = prev[msg.levelId];
          if (!existing) return prev;
          return {
            ...prev,
            [msg.levelId]: { ...existing, probingSuggestions: true },
          };
        });
      } else if (msg.type === 'level_done') {
        setResultsByLevel((prev) => {
          const existing = prev[msg.levelId];
          if (!existing) return prev;
          return {
            ...prev,
            [msg.levelId]: {
              ...existing,
              tapRow: msg.tapRow ?? existing.tapRow,
              suggestions: msg.suggestions,
              recommendedStartCrystals: msg.recommendedStartCrystals,
              recommendedBalance: msg.recommendedBalance,
              probingSuggestions: false,
              completed: true,
            },
          };
        });
      } else if (msg.type === 'done') {
        setElapsedMs(msg.elapsedMs);
        setProgress((prev) => ({
          ...prev,
          completedUnits: prev.totalUnits,
          phase: 'done',
        }));
        setRunning(false);
        terminateWorker();
      } else if (msg.type === 'error') {
        setErrorMsg(msg.message);
        setRunning(false);
        setProgress((prev) => ({ ...prev, phase: 'stopped' }));
        terminateWorker();
      }
    };

    worker.onerror = (err) => {
      setErrorMsg(err.message || 'Balance worker encountered an error.');
      setRunning(false);
      setProgress((prev) => ({ ...prev, phase: 'stopped' }));
      terminateWorker();
    };

    const dialsByDifficulty: Partial<Record<DifficultyId, SimDials>> | undefined =
      customDialsActive && applyCustomDials ? difficultyDials : undefined;

    worker.postMessage({
      type: 'run',
      runId: nextRunId,
      levelIds: targetIds,
      robotMode,
      gradeMode,
      dialsByDifficulty,
      seed: 101,
      includeTapRows,
    });
  }, [
    applyCustomDials,
    customDialsActive,
    difficultyDials,
    gradeMode,
    includeTapRows,
    playableLevels,
    robotMode,
    selection,
    terminateWorker,
  ]);

  const handleRunTestPlans = useCallback(() => {
    terminateWorker();
    setErrorMsg(null);
    setCopiedTestPlans(false);

    const targetIds: LevelId[] =
      selection === 'all' ? playableLevels : [selection];
    if (targetIds.length === 0) return;

    const nextRunId = runIdRef.current + 1;
    runIdRef.current = nextRunId;

    const initialMap: Partial<Record<LevelId, LevelTestPlansResult>> = {};
    for (const id of targetIds) {
      initialMap[id] = {
        levelId: id,
        plans: {},
        extras: {},
        completed: false,
      };
    }

    setActiveRunKind('test_plans');
    setTestPlanLevelIds(targetIds);
    setTestPlanResultsByLevel(initialMap);
    setProgress({
      completedUnits: 0,
      totalUnits: Math.max(1, targetIds.length * 4 * 17),
      levelId: targetIds[0],
      difficulty: 'easy',
      label: 'Starting test plans',
      phase: 'test_plans',
    });
    startedAtRef.current = Date.now();
    setElapsedMs(0);
    setRunning(true);

    const worker = new Worker(
      new URL('../balance/labWorker.ts', import.meta.url),
      { type: 'module' }
    );
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<LabWorkerMessage>) => {
      const msg = event.data;
      if (!msg || msg.runId !== runIdRef.current) return;

      if (msg.type === 'test_plans_progress') {
        setProgress({
          completedUnits: msg.completedUnits,
          totalUnits: msg.totalUnits,
          levelId: msg.levelId,
          difficulty: msg.difficulty,
          label: msg.label,
          phase: 'test_plans',
        });
      } else if (msg.type === 'test_plans_diff_done') {
        setTestPlanResultsByLevel((prev) => ({
          ...prev,
          [msg.levelId]: msg.partial,
        }));
      } else if (msg.type === 'test_plans_level_done') {
        setTestPlanResultsByLevel((prev) => ({
          ...prev,
          [msg.result.levelId]: msg.result,
        }));
      } else if (msg.type === 'test_plans_done') {
        setElapsedMs(msg.elapsedMs);
        setProgress((prev) => ({
          ...prev,
          completedUnits: prev.totalUnits,
          phase: 'done',
        }));
        setRunning(false);
        terminateWorker();
      } else if (msg.type === 'error') {
        setErrorMsg(msg.message);
        setRunning(false);
        setProgress((prev) => ({ ...prev, phase: 'stopped' }));
        terminateWorker();
      }
    };

    worker.onerror = (err) => {
      setErrorMsg(err.message || 'Balance worker encountered an error.');
      setRunning(false);
      setProgress((prev) => ({ ...prev, phase: 'stopped' }));
      terminateWorker();
    };

    const dialsByDifficulty: Partial<Record<DifficultyId, SimDials>> | undefined =
      customDialsActive && applyCustomDials ? difficultyDials : undefined;

    worker.postMessage({
      type: 'run_test_plans',
      runId: nextRunId,
      levelIds: targetIds,
      dialsByDifficulty,
    });
  }, [
    applyCustomDials,
    customDialsActive,
    difficultyDials,
    playableLevels,
    selection,
    terminateWorker,
  ]);

  const hasAnyCell = useMemo(() => {
    return runLevelIds.some((id) => {
      const res = resultsByLevel[id];
      if (!res) return false;
      return DIFFICULTY_ORDER.some((d) => {
        const row = res.cells[d];
        return row && LAB_ACCURACIES.some((acc) => Boolean(row[acc]));
      });
    });
  }, [resultsByLevel, runLevelIds]);

  const hasAnyTestPlans = useMemo(() => {
    return testPlanLevelIds.some((id) => {
      const res = testPlanResultsByLevel[id];
      if (!res) return false;
      return Object.keys(res.plans).length > 0;
    });
  }, [testPlanLevelIds, testPlanResultsByLevel]);

  const displayedLevelIds = useMemo(() => {
    const idSet = new Set<LevelId>([...runLevelIds, ...testPlanLevelIds]);
    return playableLevels.filter((id) => idSet.has(id));
  }, [playableLevels, runLevelIds, testPlanLevelIds]);

  const copyTextToClipboard = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
  }, []);

  const handleCopyResults = useCallback(async () => {
    if (!hasAnyCell) return;
    const text = formatLabResultsPlainText(
      runLevelIds,
      resultsByLevel,
      targets,
      runRobotMode,
      undefined,
      runGradeMode
    );
    await copyTextToClipboard(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  }, [
    copyTextToClipboard,
    hasAnyCell,
    resultsByLevel,
    runGradeMode,
    runLevelIds,
    runRobotMode,
    targets,
  ]);

  const handleCopyTestPlans = useCallback(async () => {
    if (!hasAnyTestPlans) return;
    const text = formatTestPlansPlainText(
      testPlanLevelIds,
      testPlanResultsByLevel
    );
    await copyTextToClipboard(text);
    setCopiedTestPlans(true);
    window.setTimeout(() => setCopiedTestPlans(false), 2200);
  }, [
    copyTextToClipboard,
    hasAnyTestPlans,
    testPlanLevelIds,
    testPlanResultsByLevel,
  ]);

  const activeGradeMode: LabGradeMode =
    runLevelIds.length > 0 ? runGradeMode : gradeMode;
  const isRampMode = activeGradeMode === 'ramp';

  const pctRatio =
    progress.totalUnits > 0
      ? Math.min(1, Math.max(0, progress.completedUnits / progress.totalUnits))
      : 0;
  const pctDisplay = Math.round(pctRatio * 100);

  const statusLine = useMemo(() => {
    if (progress.phase === 'idle') return '';
    if (progress.phase === 'done') {
      if (activeRunKind === 'test_plans') {
        return `Finished test plans for ${testPlanLevelIds.length} ${testPlanLevelIds.length === 1 ? 'level' : 'levels'}`;
      }
      return `Finished ${runLevelIds.length} ${runLevelIds.length === 1 ? 'level' : 'levels'}`;
    }
    if (progress.phase === 'stopped') {
      return 'Stopped early. Partial results are shown below.';
    }
    const lv = progress.levelId ? LEVELS[progress.levelId] : null;
    const lvLabel = lv ? `${lv.id.toUpperCase()} (${lv.name})` : '';
    if (progress.phase === 'test_plans') {
      const dLabel = progress.difficulty
        ? ` · ${DIFFICULTIES[progress.difficulty].label}`
        : '';
      const planLabel = progress.label ? ` · ${progress.label}` : '';
      return `Test plans · ${lvLabel}${dLabel}${planLabel}`;
    }
    if (progress.phase === 'calibrate') {
      const dLabel = progress.difficulty
        ? ` · ${DIFFICULTIES[progress.difficulty].label}`
        : '';
      return `Calibrating W1-L1 baseline${dLabel}`;
    }
    if (progress.phase === 'tap') {
      const dLabel = progress.difficulty
        ? ` · ${DIFFICULTIES[progress.difficulty].label}`
        : '';
      return `Testing ${lvLabel} · Tap reader${dLabel}`;
    }
    if (progress.phase === 'suggest') {
      const dLabel = progress.difficulty
        ? ` · ${DIFFICULTIES[progress.difficulty].label}`
        : '';
      return `Finding green settings for ${lvLabel}${dLabel}`;
    }
    const dLabel = progress.difficulty
      ? DIFFICULTIES[progress.difficulty].label
      : '';
    const aLabel =
      progress.readingAccuracy !== undefined
        ? `Starts at ${fmtPct(progress.readingAccuracy)}`
        : '';
    return `Testing ${lvLabel} · ${dLabel} · ${aLabel}`;
  }, [activeRunKind, progress, runLevelIds.length, testPlanLevelIds.length]);

  const checksTitle = `Checks (Robot ${LAB_ROBOT_VERSION.split(' ')[0]})`;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0b0f1a] text-slate-100 select-text overflow-x-hidden">
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 xl:px-6 py-3 shrink-0">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 min-w-0">
          <div className="flex items-center gap-1 rounded-md border border-slate-800 bg-slate-950 p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('balance')}
              className={`rounded px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'balance'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Balance Lab
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('size_check')}
              className={`rounded px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'size_check'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Size Check
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('power_plan')}
              className={`rounded px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'power_plan'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Power Plan
            </button>
          </div>
          <span className="text-xs text-slate-400 break-words">
            Builder Mode only · Robot {LAB_ROBOT_VERSION}
            {activeTab === 'balance'
              ? ' · Skilled student bot (Hero Powers + counter-aware) · 5 word-roll seeds'
              : activeTab === 'size_check'
                ? ' · Tower throughput & support value check'
                : ' · Worlds 4 to 8 stand-in Power Plan robot'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            terminateWorker();
            onClose();
          }}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500 hover:text-white transition-colors cursor-pointer shrink-0"
        >
          <X className="h-3.5 w-3.5" />
          Close
        </button>
      </header>

      <div
        className={
          activeTab === 'size_check'
            ? 'flex-1 flex flex-col min-h-0 overflow-hidden'
            : 'hidden'
        }
      >
        <SizeCheckPanel
          playableLevels={playableLevels}
          defaultLevelId={defaultLevelId}
          copyTextToClipboard={copyTextToClipboard}
        />
      </div>

      <div
        className={
          activeTab === 'power_plan'
            ? 'flex-1 flex flex-col min-h-0 overflow-hidden'
            : 'hidden'
        }
      >
        <PowerPlanPanel copyTextToClipboard={copyTextToClipboard} />
      </div>

      <div
        className={
          activeTab === 'balance'
            ? 'flex-1 flex flex-col min-h-0 overflow-hidden'
            : 'hidden'
        }
      >
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-800 bg-[#0f1524] px-4 xl:px-6 py-2.5 shrink-0">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <span className="font-medium text-slate-400">Level</span>
            <select
              value={selection}
              disabled={running}
              onChange={(e) => setSelection(e.target.value as SelectionValue)}
              className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-100 focus:border-cyan-400 focus:outline-none disabled:opacity-50"
            >
              <option value="all">
                All levels ({playableLevels.length})
              </option>
              {playableLevels.map((id) => {
                const lv = LEVELS[id];
                return (
                  <option key={id} value={id}>
                    {lv.id.toUpperCase()} · {lv.worldName} L{lv.num}: {lv.name}
                  </option>
                );
              })}
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-300">
            <span className="font-medium text-slate-400">Robot</span>
            <select
              value={robotMode}
              disabled={running}
              onChange={(e) => {
                const next = e.target.value as LabRobotMode;
                setRobotMode(next);
                if (runLevelIds.length === 0) {
                  setTargets(getDefaultW1L1Targets(next));
                }
              }}
              className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-100 focus:border-cyan-400 focus:outline-none disabled:opacity-50"
            >
              <option value="mr_scott">{LAB_ROBOT_LABELS.mr_scott}</option>
              <option value="current">{LAB_ROBOT_LABELS.current}</option>
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-300">
            <span className="font-medium text-slate-400">Grade against</span>
            <select
              value={gradeMode}
              disabled={running}
              onChange={(e) => setGradeMode(e.target.value as LabGradeMode)}
              className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-100 focus:border-cyan-400 focus:outline-none disabled:opacity-50"
            >
              <option value="ramp">{LAB_GRADE_LABELS.ramp}</option>
              <option value="w1_l1">{LAB_GRADE_LABELS.w1_l1}</option>
            </select>
          </label>

          {!running ? (
            <>
              <button
                type="button"
                onClick={handleRun}
                className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Run
              </button>
              <button
                type="button"
                onClick={handleRunTestPlans}
                className="inline-flex items-center gap-1.5 rounded-md border border-cyan-400/70 bg-cyan-500/15 px-3.5 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 transition-colors cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Run test plans
              </button>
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

          <button
            type="button"
            disabled={!hasAnyCell}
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
                Copy results
              </>
            )}
          </button>

          <button
            type="button"
            disabled={!hasAnyTestPlans}
            onClick={handleCopyTestPlans}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400/70 hover:text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {copiedTestPlans ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Copied test plans
              </>
            ) : (
              <>
                <ClipboardCopy className="h-3.5 w-3.5" />
                Copy test plans
              </>
            )}
          </button>

          <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={includeTapRows}
              disabled={running}
              onChange={(e) => setIncludeTapRows(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-900 accent-cyan-400"
            />
            <span>Extra rows: tap reader (slower)</span>
          </label>

          {customDialsActive && (
            <label className="inline-flex items-center gap-2 text-xs text-amber-300 cursor-pointer">
              <input
                type="checkbox"
                checked={applyCustomDials}
                disabled={running}
                onChange={(e) => setApplyCustomDials(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-900 accent-amber-400"
              />
              <span>Apply active Builder difficulty dials</span>
            </label>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
          <span>Learning curve: +5% per wave (cap 95%; 100% stays 100%)</span>
          {isRampMode ? (
            <>
              <span className="text-emerald-300">Green: within 5 pts of the ramp</span>
              <span className="text-amber-300">Yellow: within 10 pts</span>
              <span className="text-rose-300">Red: beyond 10 pts or wins under 90%</span>
            </>
          ) : (
            <>
              <span className="text-emerald-300">Green: within 10 pts of W1-L1</span>
              <span className="text-amber-300">Yellow: within 20 pts</span>
              <span className="text-rose-300">Red: beyond 20 pts</span>
            </>
          )}
        </div>
      </div>

      {/* Grading Targets Strip */}
      {isRampMode ? (
        <div className="flex flex-col gap-1 border-b border-slate-800 bg-[#0d1322] px-4 xl:px-6 py-2 shrink-0 font-mono text-[11px] text-slate-200 break-words">
          <div>{RAMP_SUMMARY_LINE}</div>
          <div className="text-slate-300">{ANY_PLAN_SUMMARY_LINE}</div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 border-b border-slate-800 bg-[#0d1322] px-4 xl:px-6 py-2 shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-semibold tracking-wide text-cyan-300 uppercase">
              W1-L1 targets
            </span>
            {(runLevelIds.length > 0 ? runRobotMode : robotMode) === 'mr_scott' && (
              <span className="font-mono tabular-nums text-[11px] text-rose-300 whitespace-nowrap">
                Expert ceiling ({EXPERT_CEILING.sourceLevelId.toUpperCase()}):{' '}
                {fmtPct(EXPERT_CEILING.winRate)} win · {fmtPct(EXPERT_CEILING.anchorPct)} Anchor
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono tabular-nums text-xs text-slate-200">
            {DIFFICULTY_ORDER.map((diff) => {
              const t = targets[diff];
              return (
                <span key={diff} className="whitespace-nowrap">
                  <span className="text-slate-400">
                    {DIFFICULTIES[diff].label} ({fmtPct(t.startAccuracy)}):
                  </span>{' '}
                  <strong className="font-semibold text-white">
                    {fmtPct(t.winRate)} win · {fmtPct(t.anchorPct)} Anchor
                  </strong>
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Progress Strip */}
      {progress.phase !== 'idle' && (
        <div className="border-b border-slate-800 bg-[#0d1220] px-6 py-2.5 shrink-0">
          <div className="flex items-center justify-between gap-4 text-xs mb-1.5">
            <span className="text-slate-200 truncate">{statusLine}</span>
            <div className="flex items-center gap-3 font-mono tabular-nums text-slate-300 shrink-0">
              <span>{pctDisplay}%</span>
              <span className="text-slate-500">
                {(elapsedMs / 1000).toFixed(1)}s
              </span>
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
        <div className="border-b border-rose-500/40 bg-rose-950/50 px-6 py-2.5 text-xs text-rose-200 shrink-0">
          {errorMsg}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden px-4 xl:px-6 py-4 space-y-5">
        {displayedLevelIds.length === 0 ? (
          <div className="max-w-2xl rounded-lg border border-slate-800 bg-[#131929] p-6">
            <h2 className="text-sm font-semibold text-white">
              Ready to test level balance
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Pick a single level or All levels above and press Run or Run test plans.
              Run grades each target cell across 200 plans, 3 refinement rounds on the
              top 20, and 5 word-roll seeds against{' '}
              {isRampMode ? 'the difficulty ramp' : 'W1-L1'}. Run test plans grades
              plans 1 to 16 (Kill box through Rift max stack) across Easy, Normal,
              Hard and Expert on 8 fresh word rolls.
            </p>
          </div>
        ) : (
          displayedLevelIds.map((levelId) => {
            const level = LEVELS[levelId];
            const res = resultsByLevel[levelId];
            const testPlanRes = testPlanResultsByLevel[levelId];
            if (!level || (!res && !testPlanRes)) return null;

            const bal = level.balance;
            const balSummary = bal
              ? `E ${fmtScale(bal.easy)} / N ${fmtScale(bal.normal)} / H ${fmtScale(bal.hard)} / X ${fmtScale(bal.expert)}`
              : '1.0 default';

            const checksLines: string[] = [];
            if (res) {
              for (const diff of DIFFICULTY_ORDER) {
                const targetAcc = TARGET_ACCURACY_BY_DIFF[diff];
                const targetCell = res.cells[diff]?.[targetAcc];
                if (targetCell?.extras) {
                  checksLines.push(...formatTargetCellChecksLines(diff, targetCell));
                }
              }
            }

            return (
              <section
                key={levelId}
                className="rounded-lg border border-slate-800 bg-[#131929] overflow-hidden"
              >
                {/* Level Header */}
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-800 px-4 py-3">
                  <div className="flex flex-wrap items-baseline gap-2.5 min-w-0">
                    <span className="font-mono text-xs font-semibold text-cyan-300">
                      {level.id.toUpperCase()}
                    </span>
                    <h2 className="text-sm font-semibold text-white break-words">
                      {level.worldName} Level {level.num}: {level.name}
                    </h2>
                  </div>
                  <div className="font-mono tabular-nums text-[11px] text-slate-400 break-words">
                    startCrystals {level.startCrystals} · anchor {level.anchor} · waves{' '}
                    {level.waves.length} · balance {balSummary}
                  </div>
                </div>

                {/* 4x4 Results Table */}
                {res && (
                <>
                <div className="w-full">
                  <table className="w-full table-fixed border-collapse text-left">
                    <thead>
                      <tr className="border-b border-slate-800 text-[11px] font-medium text-slate-400">
                        <th className="py-2.5 pl-3 xl:pl-4 pr-2 w-24 xl:w-28">Difficulty</th>
                        {LAB_ACCURACIES.map((acc) => (
                          <th key={acc} className="px-2.5 xl:px-3 py-2.5 font-mono tabular-nums">
                            Starts at {fmtPct(acc)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {DIFFICULTY_ORDER.map((diff) => {
                        const diffCfg = DIFFICULTIES[diff];
                        return (
                          <tr key={diff}>
                            <th className="py-2.5 pl-3 xl:pl-4 pr-2 align-top">
                              <div className="text-xs font-semibold text-slate-100">
                                {diffCfg.label}
                              </div>
                              <div className="mt-0.5 font-mono tabular-nums text-[11px] text-slate-500">
                                scale {fmtScale(level.balance?.[diff] ?? 1)}
                              </div>
                            </th>
                            {LAB_ACCURACIES.map((acc) => {
                              const cell = res.cells[diff]?.[acc];
                              const target = isTargetCell(diff, acc);
                              const isCurrent =
                                running &&
                                progress.phase === 'sim' &&
                                progress.levelId === levelId &&
                                progress.difficulty === diff &&
                                progress.readingAccuracy === acc;

                              if (!cell) {
                                return (
                                  <td
                                    key={acc}
                                    className={`px-2.5 xl:px-3 py-2.5 align-top ${
                                      target ? 'bg-slate-900/50' : ''
                                    }`}
                                  >
                                    <div className="font-mono text-xs text-slate-500">
                                      {isCurrent ? 'Running...' : 'Waiting'}
                                    </div>
                                    {target && (
                                      <div className="mt-0.5 text-[11px] text-slate-600">
                                        Target cell
                                      </div>
                                    )}
                                  </td>
                                );
                              }

                              return (
                                <td
                                  key={acc}
                                  className={`px-2.5 xl:px-3 py-2.5 align-top break-words ${
                                    target ? targetCellClasses(cell.targetStatus) : ''
                                  }`}
                                >
                                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                                    <span className="font-mono tabular-nums text-xs font-semibold text-white">
                                      {fmtPct(cell.winRate)} win · {fmtPct(cell.anchorPct)}{' '}
                                      Anchor
                                    </span>
                                    {target && cell.targetLabel && (
                                      <span
                                        className={`text-[11px] font-semibold whitespace-nowrap ${targetLabelClasses(
                                          cell.targetStatus
                                        )}`}
                                      >
                                        {cell.targetLabel}
                                      </span>
                                    )}
                                  </div>
                                  <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 font-mono tabular-nums text-[11px]">
                                    <span
                                      className={
                                        target && isRampMode
                                          ? targetLabelClasses(cell.anyPlanStatus)
                                          : 'text-slate-300'
                                      }
                                    >
                                      {formatTargetAnyPlanLabel(cell)}
                                    </span>
                                    {isRampMode && target && cell.anyPlanLabel && (
                                      <span
                                        className={`font-semibold whitespace-nowrap ${targetLabelClasses(
                                          cell.anyPlanStatus
                                        )}`}
                                      >
                                        {cell.anyPlanLabel}
                                      </span>
                                    )}
                                  </div>
                                  <div className="mt-1 font-mono tabular-nums text-[11px] text-slate-400 break-words">
                                    Opt {fmtPct(cell.optimalWinRate)}W/{fmtPct(cell.optimalAnchorPct)}A
                                    {' · '}
                                    Good {fmtPct(cell.goodWinRate)}W/{fmtPct(cell.goodAnchorPct)}A
                                  </div>
                                  {(() => {
                                    const closestRow = formatClosestCallRow(cell);
                                    if (!closestRow) return null;
                                    return (
                                      <div className="mt-1 font-mono tabular-nums text-[10px] text-slate-400/90 break-words">
                                        {closestRow}
                                      </div>
                                    );
                                  })()}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Optional Tap Reader Row */}
                {res.tapRow && Object.keys(res.tapRow).length > 0 && (
                  <div className="border-t border-slate-800 bg-[#0e1628] px-4 py-2 font-mono tabular-nums text-[11px] text-cyan-200 whitespace-pre-wrap break-words">
                    {formatTapRowLine(res.tapRow)}
                  </div>
                )}

                {/* Rail Openings Row (S-84, only on levels with Rail Turret) */}
                {level.defenders.includes('rail') &&
                  (runRobotMode === 'mr_scott' ||
                    DIFFICULTY_ORDER.some((diff) =>
                      Boolean(
                        res.cells[diff]?.[TARGET_ACCURACY_BY_DIFF[diff]]?.railOpenings
                      )
                    )) && (
                    <div className="border-t border-slate-800 bg-[#0e1628] px-4 py-2 font-mono tabular-nums text-[11px] text-cyan-200 whitespace-pre-wrap break-words">
                      {formatRailOpeningsLine(res.cells)}
                    </div>
                  )}

                {/* Best without Rail Row (S-87, only on levels with Rail Turret) */}
                {level.defenders.includes('rail') && (
                  <div className="border-t border-slate-800 bg-[#0e1628] px-4 py-2 font-mono tabular-nums text-[11px] text-cyan-200 whitespace-pre-wrap break-words">
                    {formatBestWithoutRailLine(res.cells)}
                  </div>
                )}

                {/* Ramp Per-Difficulty Target Lines */}
                {isRampMode && (
                  <div className="border-t border-slate-800 bg-[#0d1322] px-4 py-2.5 space-y-1 font-mono tabular-nums text-[11px] text-slate-300 break-words">
                    {DIFFICULTY_ORDER.map((diff) => {
                      const targetAcc = TARGET_ACCURACY_BY_DIFF[diff];
                      const targetCell = res.cells[diff]?.[targetAcc];
                      return (
                        <div key={diff}>
                          {formatRampTargetDetailLine(levelId, diff, targetCell)}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Collapsible S-80 Checks Box (closed by default) */}
                {checksLines.length > 0 && (
                  <details className="border-t border-slate-800 bg-[#0b101d]">
                    <summary className="cursor-pointer select-none px-4 py-2 text-xs font-medium text-cyan-300 hover:text-cyan-200">
                      {checksTitle}
                    </summary>
                    <pre className="m-0 border-t border-slate-800/80 px-4 py-2.5 font-mono text-[11px] leading-relaxed text-slate-200 whitespace-pre-wrap break-words">
                      {checksLines.join('\n')}
                    </pre>
                  </details>
                )}

                {/* Red Target Cell Suggestions */}
                {res.probingSuggestions && (
                  <div className="border-t border-slate-800 bg-[#0f1524] px-4 py-3 text-xs text-cyan-300">
                    Testing startCrystals and balance numbers for red target cells...
                  </div>
                )}

                {!res.probingSuggestions && res.suggestions.length > 0 && (
                  <div className="border-t border-slate-800 bg-[#0f1524] px-4 py-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-xs font-semibold text-rose-200">
                        Suggested changes for red target cells
                      </h3>
                      {res.recommendedStartCrystals !== undefined &&
                        res.recommendedBalance !== undefined && (
                          <code className="font-mono tabular-nums text-[11px] text-emerald-300 break-words">
                            startCrystals: {res.recommendedStartCrystals}, balance: {'{ '}
                            easy: {res.recommendedBalance.easy.toFixed(2)}, normal:{' '}
                            {res.recommendedBalance.normal.toFixed(2)}, hard:{' '}
                            {res.recommendedBalance.hard.toFixed(2)}, expert:{' '}
                            {res.recommendedBalance.expert.toFixed(2)}
                            {' }'}
                          </code>
                        )}
                    </div>

                    <div className="divide-y divide-slate-800/70 text-xs">
                      {res.suggestions.map((s) => (
                        <div
                          key={`${s.difficulty}-${s.readingAccuracy}`}
                          className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-1.5"
                        >
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="font-semibold text-slate-100">
                              {DIFFICULTIES[s.difficulty].label} @ Starts at{' '}
                              {fmtPct(s.readingAccuracy)}
                            </span>
                            <span className="text-[11px] text-rose-300">
                              {s.currentStatusLabel} ({fmtPct(s.currentWinRate)} win,{' '}
                              {fmtPct(s.currentAnchorPct)} Anchor
                              {isRampMode && s.currentAnyPlanWinRate !== undefined
                                ? `, any ${fmtPct(s.currentAnyPlanWinRate)}`
                                : ''}
                              )
                            </span>
                          </div>
                          <div className="flex flex-wrap items-baseline gap-3 font-mono tabular-nums text-[11px]">
                            {s.needsWaveRedesign ? (
                              <span className="font-semibold text-rose-300">
                                Needs wave redesign
                                {s.mostLeakedCreature
                                  ? ` · Most leaked: ${s.mostLeakedCreature}`
                                  : ''}
                              </span>
                            ) : (
                              <>
                                <span className="text-slate-300">
                                  startCrystals {s.currentStartCrystals} -&gt;{' '}
                                  <strong className="text-white">
                                    {s.suggestedStartCrystals}
                                  </strong>
                                </span>
                                <span className="text-slate-300">
                                  balance {s.currentBalanceScale.toFixed(2)} -&gt;{' '}
                                  <strong className="text-white">
                                    {s.suggestedBalanceScale.toFixed(2)}
                                  </strong>
                                </span>
                                <span className={targetLabelClasses(s.predictedStatus)}>
                                  Est {fmtPct(s.predictedWinRate)} win ·{' '}
                                  {fmtPct(s.predictedAnchorPct)} Anchor
                                  {isRampMode && s.predictedAnyPlanWinRate !== undefined
                                    ? ` · any ${fmtPct(s.predictedAnyPlanWinRate)}`
                                    : ''}{' '}
                                  ({s.predictedLabel})
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                </>
                )}

                {/* Robot Test Plans 1 to 16 + Tower Checks 17 to 21 (S-82, S-83) */}
                {testPlanRes && (
                  <div
                    className={res ? 'border-t border-slate-700/80' : undefined}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-800 bg-[#0f1627] px-4 py-2">
                      <span className="text-xs font-semibold text-cyan-300">
                        Robot Test Plans (1 to 16) &amp; Tower Checks (17 to 21)
                      </span>
                      <span className="font-mono tabular-nums text-[11px] text-slate-400">
                        {testPlanRes.completed
                          ? `Complete${testPlanRes.elapsedMs !== undefined ? ` · ${(testPlanRes.elapsedMs / 1000).toFixed(1)}s` : ''}`
                          : running &&
                              activeRunKind === 'test_plans' &&
                              progress.levelId === levelId
                            ? 'Running...'
                            : 'Waiting'}
                      </span>
                    </div>

                    {/* Tower Alarms (always shown first at the top of each level) */}
                    {testPlanRes.alarms && testPlanRes.alarms.length > 0 ? (
                      <div className="border-b border-rose-500/40 bg-rose-950/35 px-4 py-2.5 space-y-1">
                        {testPlanRes.alarms.map((alarm, idx) => (
                          <div
                            key={idx}
                            className="font-mono text-xs font-semibold text-rose-200 break-words"
                          >
                            {alarm}
                          </div>
                        ))}
                      </div>
                    ) : testPlanRes.completed ? (
                      <div className="border-b border-slate-800 bg-emerald-950/25 px-4 py-2 font-mono text-xs font-medium text-emerald-300">
                        No tower alarms
                      </div>
                    ) : null}

                    <div className="w-full">
                      <table className="w-full table-fixed border-collapse text-left">
                        <thead>
                          <tr className="border-b border-slate-800 text-[11px] font-medium text-slate-400">
                            <th className="py-2 pl-3 xl:pl-4 pr-2 w-[26%]">
                              Plan
                            </th>
                            {DIFFICULTY_ORDER.map((diff) => (
                              <th
                                key={diff}
                                className="px-2 xl:px-3 py-2 w-[18.5%]"
                              >
                                {DIFFICULTIES[diff].label}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/80">
                          {TEST_PLAN_ORDER.map((planNum) => (
                            <tr key={planNum}>
                              <th className="py-1.5 pl-3 xl:pl-4 pr-2 align-top text-xs font-medium text-slate-200 break-words">
                                #{planNum} {TEST_PLAN_NAMES[planNum]}
                              </th>
                              {DIFFICULTY_ORDER.map((diff) => {
                                const cell: TestPlanCellResult | undefined =
                                  testPlanRes.plans[planNum]?.[diff];
                                const isCurrentDiff =
                                  running &&
                                  activeRunKind === 'test_plans' &&
                                  progress.levelId === levelId &&
                                  progress.difficulty === diff;

                                if (!cell) {
                                  return (
                                    <td
                                      key={diff}
                                      className="px-2 xl:px-3 py-1.5 align-top font-mono text-[11px] text-slate-500 break-words"
                                    >
                                      {isCurrentDiff ? 'Running...' : 'Waiting'}
                                    </td>
                                  );
                                }

                                if (!cell.available) {
                                  return (
                                    <td
                                      key={diff}
                                      className={`px-2 xl:px-3 py-1.5 align-top font-mono text-[11px] break-words ${testPlanVerdictCellClasses(
                                        undefined,
                                        false
                                      )}`}
                                    >
                                      not available
                                    </td>
                                  );
                                }

                                if (planNum === 14) {
                                  return (
                                    <td
                                      key={diff}
                                      className={`px-2 xl:px-3 py-1.5 align-top font-mono tabular-nums text-[11px] break-words ${testPlanVerdictCellClasses(
                                        cell.verdict,
                                        true
                                      )}`}
                                    >
                                      <span
                                        className={`font-semibold ${testPlanVerdictLabelClasses(
                                          cell.verdict
                                        )}`}
                                      >
                                        {cell.verdict}
                                      </span>{' '}
                                      {cell.wins}/{cell.total}
                                    </td>
                                  );
                                }

                                return (
                                  <td
                                    key={diff}
                                    className={`px-2 xl:px-3 py-1.5 align-top font-mono tabular-nums text-[11px] break-words ${testPlanVerdictCellClasses(
                                      cell.verdict,
                                      true
                                    )}`}
                                  >
                                    <div>
                                      <span
                                        className={`font-semibold ${testPlanVerdictLabelClasses(
                                          cell.verdict
                                        )}`}
                                      >
                                        {cell.verdict}
                                      </span>{' '}
                                      {cell.wins}/{cell.total}{' '}
                                      {Math.round(cell.anchorPct * 100)}A
                                    </div>
                                    <div className="mt-0.5 text-[10px] text-slate-400 break-words">
                                      {cell.towers}t · u{cell.unspent} ·{' '}
                                      {cell.variant} [{cell.want}]
                                    </div>
                                  </td>
                                );
                              })}
                            </tr>
                          ))}

                          {TEST_PLAN_EXTRA_ROWS.map((rowMeta) => (
                            <tr
                              key={rowMeta.key}
                              className="bg-[#0e1424]/70"
                            >
                              <th className="py-1.5 pl-3 xl:pl-4 pr-2 align-top text-xs font-medium text-slate-300 break-words">
                                {rowMeta.label}
                              </th>
                              {DIFFICULTY_ORDER.map((diff) => {
                                const ex: TestPlanExtraRowCell | undefined =
                                  testPlanRes.extras[rowMeta.key]?.[diff];
                                const isCurrentDiff =
                                  running &&
                                  activeRunKind === 'test_plans' &&
                                  progress.levelId === levelId &&
                                  progress.difficulty === diff;

                                if (
                                  (rowMeta.key === 'p10_60' ||
                                    rowMeta.key === 'p11_60') &&
                                  diff !== 'easy' &&
                                  diff !== 'normal'
                                ) {
                                  return (
                                    <td
                                      key={diff}
                                      className="px-2 xl:px-3 py-1.5 align-top font-mono text-[11px] text-slate-600"
                                    >
                                      -
                                    </td>
                                  );
                                }

                                if (!ex) {
                                  return (
                                    <td
                                      key={diff}
                                      className="px-2 xl:px-3 py-1.5 align-top font-mono text-[11px] text-slate-500 break-words"
                                    >
                                      {isCurrentDiff ? 'Running...' : 'Waiting'}
                                    </td>
                                  );
                                }

                                if (!ex.available) {
                                  return (
                                    <td
                                      key={diff}
                                      className={`px-2 xl:px-3 py-1.5 align-top font-mono text-[11px] break-words ${testPlanVerdictCellClasses(
                                        undefined,
                                        false
                                      )}`}
                                    >
                                      not available
                                    </td>
                                  );
                                }

                                if (rowMeta.key === 'strongest_nopow') {
                                  return (
                                    <td
                                      key={diff}
                                      className="px-2 xl:px-3 py-1.5 align-top font-mono tabular-nums text-[11px] text-slate-200 bg-slate-900/40 break-words"
                                    >
                                      <div>
                                        {ex.wins}/{ex.total}{' '}
                                        {Math.round((ex.anchorPct ?? 0) * 100)}A
                                      </div>
                                      <div className="mt-0.5 text-[10px] text-slate-400 break-words">
                                        with powers {ex.withPowersWins ?? 0}/
                                        {ex.total}{' '}
                                        {Math.round(
                                          (ex.withPowersAnchorPct ?? 0) * 100
                                        )}
                                        A
                                      </div>
                                    </td>
                                  );
                                }

                                return (
                                  <td
                                    key={diff}
                                    className={`px-2 xl:px-3 py-1.5 align-top font-mono tabular-nums text-[11px] break-words ${testPlanVerdictCellClasses(
                                      ex.verdict,
                                      true
                                    )}`}
                                  >
                                    <span
                                      className={`font-semibold ${testPlanVerdictLabelClasses(
                                        ex.verdict
                                      )}`}
                                    >
                                      {ex.verdict}
                                    </span>{' '}
                                    {ex.wins}/{ex.total}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Collapsible Tower Checks 17 to 21 Box (closed by default) */}
                    {testPlanRes.towerChecks &&
                      Object.keys(testPlanRes.towerChecks).length > 0 && (
                        <details className="border-t border-slate-800 bg-[#0b101d]">
                          <summary className="cursor-pointer select-none px-4 py-2 text-xs font-medium text-cyan-300 hover:text-cyan-200">
                            Tower checks (17 to 21)
                          </summary>
                          <pre className="m-0 border-t border-slate-800/80 px-4 py-2.5 font-mono text-[11px] leading-relaxed text-slate-200 whitespace-pre-wrap break-words">
                            {DIFFICULTY_ORDER.flatMap((diff) => {
                              const check = testPlanRes.towerChecks?.[diff];
                              return check
                                ? formatDifficultyTowerChecksLines(
                                    levelId,
                                    diff,
                                    check
                                  )
                                : [];
                            }).join('\n')}
                          </pre>
                        </details>
                      )}
                  </div>
                )}
              </section>
            );
          })
        )}
      </main>
      </div>
    </div>
  );
};

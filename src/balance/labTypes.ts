// Shared types, W1-L1 calibrated target classification, and plain-text report
// formatting for the Builder-only Balance Lab.

import {
  CreatureType,
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  DifficultyId,
  LEVELS,
  LevelId,
} from '../data/level1';
import { ReadingAccuracy, SimDials } from './sim';
import type { SizeCheckConfig, SizeCheckMapResult } from './sizeCheck';
import type {
  PowerPlanRunConfig,
  PowerPlanRunResult,
  PowerPlanSeedJob,
  PowerPlanSeedPart,
} from './powerPlanRunner';

export const LAB_ROBOT_VERSION = 'v3.3 (S-460, Dec 26 2026)';

// S-212 (Mr. Scott, Dec 13): Expert is judged with a 95% reader, so the top column reads 95% (it was 100%).
export const LAB_ACCURACIES: readonly ReadingAccuracy[] = [0.4, 0.6, 0.8, 0.95];

export const LAB_WORD_ROLL_SEEDS = 5;
export const SUGGEST_MIN_BALANCE = 0.1;
export const SUGGEST_MAX_BALANCE = 1.2;

export const TARGET_ACCURACY_BY_DIFF: Record<DifficultyId, ReadingAccuracy> = {
  easy: 0.4,
  normal: 0.6,
  hard: 0.8,
  expert: 0.95,
};

export interface DifficultyTarget {
  difficulty: DifficultyId;
  startAccuracy: ReadingAccuracy;
  winRate: number;
  anchorPct: number;
}

export type W1L1Targets = Record<DifficultyId, DifficultyTarget>;

export type LabRobotMode = 'mr_scott' | 'current';

export const DEFAULT_LAB_ROBOT_MODE: LabRobotMode = 'mr_scott';

export const LAB_ROBOT_LABELS: Record<LabRobotMode, string> = {
  mr_scott: 'Plays like Mr. Scott',
  current: 'Current',
};

export type LabGradeMode = 'ramp' | 'w1_l1';

export const DEFAULT_LAB_GRADE_MODE: LabGradeMode = 'ramp';

export const LAB_GRADE_LABELS: Record<LabGradeMode, string> = {
  ramp: 'Ramp',
  w1_l1: 'W1-L1 (old)',
};

export const RAMP_SUMMARY_LINE =
  'Ramp (best plans, Anchor left): Easy 95 | Normal 95, -0.5 per level and per world | Hard 92, -1.5 per level and per world | Expert 86, -1.5 per level and per world, kept 70 to 85';

export const ANY_PLAN_SUMMARY_LINE =
  'Any plan wins (random plans that win; W1-L1 to W8-L5): Easy 95 to 80% | Normal 65 to 50% | Hard 50 to 36% | Expert 27 to 21% (about 1 to 2, 2 to 3, 3 to 5 and 8 to 12 tries)';

export const RAMP_MARKERS_LINE =
  'Markers: first [G/Y/R] is the ramp (G within 5 pts, Y within 10, R beyond or wins under 90%); second is any plan wins';

export interface AnyPlanWinBand {
  top: number;
  bottom: number;
  greenTolerance: number;
  yellowTolerance: number;
}

/**
 * Per-difficulty "any plan wins" targets (percent of random plans that win),
 * interpolated linearly from W1-L1 (index 0) to W8-L5 (index 39).
 */
export const ANY_PLAN_WIN_TARGETS: Record<DifficultyId, AnyPlanWinBand> = {
  easy: { top: 95, bottom: 80, greenTolerance: 10, yellowTolerance: 20 },
  normal: { top: 65, bottom: 50, greenTolerance: 10, yellowTolerance: 20 },
  hard: { top: 50, bottom: 36, greenTolerance: 10, yellowTolerance: 20 },
  expert: { top: 27, bottom: 21, greenTolerance: 4, yellowTolerance: 8 },
};

export interface ExpertCeiling {
  sourceLevelId: LevelId;
  winRate: number;
  anchorPct: number;
}

/**
 * Expert difficulty ceiling measured on W3-L2 Expert at 100% reading accuracy
 * with the "Plays like Mr. Scott" robot. Any Expert target cell harder than
 * this ceiling is marked red "Too hard", even when W1-L1 targets say otherwise.
 */
export const EXPERT_CEILING: ExpertCeiling = {
  sourceLevelId: 'w3-l2',
  winRate: 1,
  anchorPct: 0.78,
};

/**
 * Measured W1-L1 paired baseline targets under default difficulty dials,
 * Current robot (Hero Powers + counter-aware buying), learning reading curve
 * (+5% after each wave, cap 95%; 100% stays 100%), and 5 word-roll seeds per cell.
 * Recomputed live if custom Builder difficulty dials are applied.
 */
export const W1_L1_DEFAULT_TARGETS: W1L1Targets = {
  easy: { difficulty: 'easy', startAccuracy: 0.4, winRate: 1, anchorPct: 1 },
  normal: { difficulty: 'normal', startAccuracy: 0.6, winRate: 1, anchorPct: 1 },
  hard: { difficulty: 'hard', startAccuracy: 0.8, winRate: 1, anchorPct: 0.95 },
  expert: { difficulty: 'expert', startAccuracy: 1.0, winRate: 1, anchorPct: 1 },
};

/**
 * Measured W1-L1 paired baseline targets for the "Plays like Mr. Scott" robot
 * under default difficulty dials and seed 101.
 */
export const W1_L1_MR_SCOTT_TARGETS: W1L1Targets = {
  easy: { difficulty: 'easy', startAccuracy: 0.4, winRate: 1, anchorPct: 1 },
  normal: { difficulty: 'normal', startAccuracy: 0.6, winRate: 1, anchorPct: 1 },
  hard: { difficulty: 'hard', startAccuracy: 0.8, winRate: 0.9, anchorPct: 0.85 },
  expert: { difficulty: 'expert', startAccuracy: 1.0, winRate: 1, anchorPct: 0.95 },
};

export function getDefaultW1L1Targets(robotMode: LabRobotMode): W1L1Targets {
  return robotMode === 'current'
    ? { ...W1_L1_DEFAULT_TARGETS }
    : { ...W1_L1_MR_SCOTT_TARGETS };
}

export type TargetStatus = 'green' | 'yellow' | 'red';

export type TargetReason =
  | 'target'
  | 'close_low'
  | 'close_high'
  | 'close_split'
  | 'lost'
  | 'too_hard'
  | 'too_easy';

export interface TargetClassification {
  status: TargetStatus;
  reason: TargetReason;
  label: string;
}

export interface AnyPlanClassification {
  status: TargetStatus;
  label: string;
  targetPct: number;
}

export function isTargetCell(
  difficulty: DifficultyId,
  accuracy: ReadingAccuracy
): boolean {
  return TARGET_ACCURACY_BY_DIFF[difficulty] === accuracy;
}

export function getLevelWorldAndNum(levelId: LevelId): {
  worldNum: number;
  levelNum: number;
} {
  const level = LEVELS[levelId];
  if (level) {
    const match = String(level.worldId ?? '').match(/^w(\d+)$/i);
    const worldNum = match ? Number(match[1]) : 1;
    const levelNum = Math.max(1, level.num ?? 1);
    return { worldNum, levelNum };
  }
  const idMatch = String(levelId ?? '').match(/^w(\d+)-l(\d+)$/i);
  if (idMatch) {
    return {
      worldNum: Math.max(1, Number(idMatch[1])),
      levelNum: Math.max(1, Number(idMatch[2])),
    };
  }
  return { worldNum: 1, levelNum: 1 };
}

/**
 * Returns the best-plan Anchor ramp target in percent for a level and difficulty.
 */
export function getRampTarget(
  levelId: LevelId,
  difficulty: DifficultyId
): number {
  const { worldNum: w, levelNum: n } = getLevelWorldAndNum(levelId);
  if (difficulty === 'easy') return 95;
  if (difficulty === 'normal') return 95 - 0.5 * (n - 1) - 0.5 * (w - 1);
  if (difficulty === 'hard') return 92 - 1.5 * (n - 1) - 1.5 * (w - 1);
  const rawExpert = 86 - 1.5 * (n - 1) - 1.5 * (w - 1);
  return Math.max(70, Math.min(85, rawExpert));
}

/**
 * Returns the "any plan wins" target in percent for a level and difficulty.
 */
export function getAnyPlanWinTarget(
  levelId: LevelId,
  difficulty: DifficultyId
): number {
  const { worldNum: w, levelNum: n } = getLevelWorldAndNum(levelId);
  const idx = Math.max(0, Math.min(39, 5 * (w - 1) + (n - 1)));
  const { top, bottom } = ANY_PLAN_WIN_TARGETS[difficulty];
  return top - ((top - bottom) * idx) / 39;
}

/**
 * Classifies a target cell against the difficulty ramp for that level.
 * - Red "Too hard" if win rate is under 90%
 * - Otherwise compares Anchor percent to getRampTarget:
 *   Green within 5 pts, Yellow within 10 pts, Red beyond 10 pts.
 */
export function classifyRampTargetCell(
  levelId: LevelId,
  difficulty: DifficultyId,
  winRate: number,
  anchorPct: number
): TargetClassification {
  if (winRate < 0.9 - 0.0001) {
    return { status: 'red', reason: 'too_hard', label: 'Too hard' };
  }

  const targetPct = getRampTarget(levelId, difficulty);
  const diff = anchorPct * 100 - targetPct;
  const absDiff = Math.abs(diff);

  if (absDiff <= 5.0001) {
    return { status: 'green', reason: 'target', label: 'Target' };
  }
  if (absDiff <= 10.0001) {
    return diff < 0
      ? { status: 'yellow', reason: 'too_hard', label: 'Too hard' }
      : { status: 'yellow', reason: 'too_easy', label: 'Too easy' };
  }
  return diff < 0
    ? { status: 'red', reason: 'too_hard', label: 'Too hard' }
    : { status: 'red', reason: 'too_easy', label: 'Too easy' };
}

/**
 * Classifies a target cell's "any plan wins" rate against ANY_PLAN_WIN_TARGETS.
 * Report only; does not affect suggestions.
 */
export function classifyAnyPlanWinRate(
  levelId: LevelId,
  difficulty: DifficultyId,
  anyPlanWinRate: number
): AnyPlanClassification {
  const targetPct = getAnyPlanWinTarget(levelId, difficulty);
  const band = ANY_PLAN_WIN_TARGETS[difficulty];
  const diff = anyPlanWinRate * 100 - targetPct;
  const absDiff = Math.abs(diff);

  if (absDiff <= band.greenTolerance + 0.0001) {
    return { status: 'green', label: 'Target', targetPct };
  }
  if (absDiff <= band.yellowTolerance + 0.0001) {
    return {
      status: 'yellow',
      label: diff < 0 ? 'Too hard' : 'Too easy',
      targetPct,
    };
  }
  return {
    status: 'red',
    label: diff < 0 ? 'Too hard' : 'Too easy',
    targetPct,
  };
}

/**
 * Computes the 2-sigma error bar on "random plans win" in whole percentage points
 * (minimum 1 point), given win fraction p and total random plans counted n.
 */
export function computeAnyPlanErrorBarPts(p: number, n: number): number {
  if (n <= 0) return 1;
  const clampedP = Math.max(0, Math.min(1, p));
  const rawPts = 2 * Math.sqrt((clampedP * (1 - clampedP)) / n) * 100;
  return Math.max(1, Math.round(rawPts));
}

/**
 * Returns true if either edge of the difficulty's green "any plan wins" band
 * (target - greenTolerance or target + greenTolerance) lies inside [p - bar, p + bar].
 */
export function isBandEdgeInsideErrorBar(
  levelId: LevelId,
  difficulty: DifficultyId,
  anyPlanWinRate: number,
  errorBarPts: number
): boolean {
  const targetPct = getAnyPlanWinTarget(levelId, difficulty);
  const greenTol = ANY_PLAN_WIN_TARGETS[difficulty].greenTolerance;
  const lowerEdge = targetPct - greenTol;
  const upperEdge = targetPct + greenTol;
  const pPct = anyPlanWinRate * 100;
  const lo = pPct - errorBarPts;
  const hi = pPct + errorBarPts;
  return (lowerEdge >= lo && lowerEdge <= hi) || (upperEdge >= lo && upperEdge <= hi);
}

/**
 * Classifies a target diagonal cell against the W1-L1 baseline for that difficulty.
 * - Green: within 10 percentage points of W1-L1 on BOTH win rate and Anchor
 * - Yellow: within 20 percentage points of W1-L1 on BOTH win rate and Anchor
 * - Red: beyond 20 percentage points on either win rate or Anchor
 */
export function classifyTargetCell(
  difficulty: DifficultyId,
  winRate: number,
  anchorPct: number,
  targets: W1L1Targets = W1_L1_DEFAULT_TARGETS,
  expertCeiling?: ExpertCeiling
): TargetClassification {
  if (difficulty === 'expert' && expertCeiling) {
    const harderThanCeiling =
      winRate < expertCeiling.winRate - 0.0001 ||
      (Math.abs(winRate - expertCeiling.winRate) <= 0.0001 &&
        anchorPct < expertCeiling.anchorPct - 0.0001);
    if (harderThanCeiling) {
      return { status: 'red', reason: 'too_hard', label: 'Too hard' };
    }
  }

  const target = targets[difficulty];
  const winDiffPts = Math.abs(winRate - target.winRate) * 100;
  const anchorDiffPts = Math.abs(anchorPct - target.anchorPct) * 100;

  if (winDiffPts <= 10.0001 && anchorDiffPts <= 10.0001) {
    return { status: 'green', reason: 'target', label: 'Target' };
  }

  if (winDiffPts <= 20.0001 && anchorDiffPts <= 20.0001) {
    if (winRate < target.winRate - 0.0001) {
      return { status: 'yellow', reason: 'close_split', label: 'Close' };
    }
    if (anchorPct < target.anchorPct) {
      return { status: 'yellow', reason: 'close_low', label: 'Close' };
    }
    return { status: 'yellow', reason: 'close_high', label: 'Close' };
  }

  if (winRate <= 0 && target.winRate > 0) {
    return { status: 'red', reason: 'lost', label: 'Lost' };
  }

  const harderThanTarget =
    winRate < target.winRate - 0.0001 ||
    (Math.abs(winRate - target.winRate) <= 0.0001 && anchorPct < target.anchorPct);

  if (harderThanTarget) {
    return { status: 'red', reason: 'too_hard', label: 'Too hard' };
  }

  return { status: 'red', reason: 'too_easy', label: 'Too easy' };
}

export interface LostWaveCount {
  waveLabel: string;
  count: number;
}

export interface FreshRollPlanStats {
  winRate: number;
  anchorPct: number;
  anchorLostByWave: number[];
  lostCount: number;
  lostByWave: LostWaveCount[];
  avgFinalCrystals: number;
  avgTotalWavesRun: number;
  towerCount: number;
}

export interface TargetCellExtras {
  freshRollCount: number;
  bestFresh: FreshRollPlanStats;
  goodFirstTryFresh: FreshRollPlanStats;
  killSharePct: number;
  breakEvenHealthLabel: string;
  breakEvenHealthRatio: number | null;
  randomWonCount: number;
  randomTotalCount: number;
  randomAvgWavesToWin: number | null;
  randomMaxWavesToWin: number | null;
  randomNeverFinishedCount: number;
  simRuns: number;
}

export interface TapRowCellResult {
  levelId: LevelId;
  difficulty: DifficultyId;
  readingAccuracy: ReadingAccuracy;
  anyPlanWinRate: number;
  anyPlanErrorBarPts: number;
  randomCount: number;
}

export interface RailOpeningsSummary {
  wins: number;
  count: number;
  a: [number, number];
  b: [number, number];
  c: [number, number];
}

export interface NoRailBestSummary {
  winRate: number;
  anchorPct: number;
  towers: number;
}

export interface LabCellResult {
  levelId: LevelId;
  difficulty: DifficultyId;
  readingAccuracy: ReadingAccuracy;
  isTarget: boolean;
  targetStatus?: TargetStatus;
  targetReason?: TargetReason;
  targetLabel?: string;
  /** Average win rate of good (75th pct) and optimal (best) plans across word-roll seeds. */
  winRate: number;
  /** Average Anchor health fraction (0..1) of good and optimal plans across word-roll seeds. */
  anchorPct: number;
  /** Share of random plans that win (0..1), pooled across extra seeds on target cells when needed. */
  anyPlanWinRate: number;
  /** Whole-point error bar on anyPlanWinRate (target cells only). */
  anyPlanErrorBarPts?: number;
  /** Number of Lab seeds pooled for anyPlanWinRate (1, 4, or 8; target cells only). */
  anyPlanSeedsUsed?: number;
  /** Total random plans counted for anyPlanWinRate (200 * seedsUsed). */
  anyPlanSampleCount?: number;
  anyPlanTargetPct?: number;
  anyPlanStatus?: TargetStatus;
  anyPlanLabel?: string;
  rampTargetAnchorPct?: number;
  anchorLeft: number;
  anchorMax: number;
  wordRollSeeds: number;
  optimalWon: boolean;
  optimalWinRate: number;
  optimalAnchorPct: number;
  goodWon: boolean;
  goodWinRate: number;
  goodAnchorPct: number;
  mostLeakedCreature?: string;
  mostLeakedType?: CreatureType;
  wave1AnchorLost: number;
  endCrystalsOptimal: number;
  evaluatedCount: number;
  durationMs: number;
  extras?: TargetCellExtras;
  railOpenings?: RailOpeningsSummary;
  noRailBest?: NoRailBestSummary;
  // S-161: the best plan's closest call per wave (0 to 1, 1 = a leak) and each wave's label, when the level has them.
  closestByWave?: number[];
  waveLabels?: string[];
}

export interface RedCellSuggestion {
  difficulty: DifficultyId;
  readingAccuracy: ReadingAccuracy;
  currentStatusLabel: string;
  currentWinRate: number;
  currentAnchorPct: number;
  currentAnyPlanWinRate?: number;
  currentStartCrystals: number;
  currentBalanceScale: number;
  suggestedStartCrystals: number;
  suggestedBalanceScale: number;
  predictedWinRate: number;
  predictedAnchorPct: number;
  predictedAnyPlanWinRate?: number;
  predictedStatus: TargetStatus;
  predictedLabel: string;
  needsWaveRedesign: boolean;
  mostLeakedCreature?: string;
  mostLeakedType?: CreatureType;
  note: string;
}

export interface LevelLabResult {
  levelId: LevelId;
  cells: Partial<Record<DifficultyId, Partial<Record<ReadingAccuracy, LabCellResult>>>>;
  tapRow?: Partial<Record<DifficultyId, TapRowCellResult>>;
  suggestions: RedCellSuggestion[];
  recommendedStartCrystals?: number;
  recommendedBalance?: Record<DifficultyId, number>;
  completed: boolean;
  probingSuggestions?: boolean;
}

export type TestPlanVerdict =
  | 'PASS'
  | 'FAIL'
  | 'FAIL (easy)'
  | 'FAIL (hopeless)'
  | 'info';

export interface TestPlanCellResult {
  planNum: number;
  planName: string;
  available: boolean;
  wins: number;
  total: number;
  anchorPct: number;
  finalWaveCount: number;
  towers: number;
  unspent: number;
  variant: string;
  want: string;
  verdict: TestPlanVerdict;
}

export interface TestPlanExtraRowCell {
  key: string;
  label: string;
  available: boolean;
  wins: number;
  total: number;
  anchorPct?: number;
  withPowersWins?: number;
  withPowersAnchorPct?: number;
  verdict?: TestPlanVerdict;
}

export interface Check17TowerResult {
  type: string;
  wins: number;
  total: number;
  anchorPct: number;
}

export interface Check18LeaveOneOutEntry {
  type: string;
  wins: number;
  total: number;
  hasPassingPlans: boolean;
}

export interface Check18RobotWithoutEntry {
  type: string;
  winsWithout: number;
  winsWith: number;
  total: number;
}

export interface Check21BestKnownResult {
  hasSavedPlan: boolean;
  name?: string;
  wins?: number;
  total: number;
  anchorPct?: number;
  robotBestWins: number;
  robotBestAnchorPct: number;
}

export interface DifficultyTowerChecksResult {
  difficulty: DifficultyId;
  check17: Check17TowerResult[];
  check19Newest?: {
    types: string[];
    wins: number;
    total: number;
  };
  check20OldFavorites?: {
    wins: number;
    total: number;
  };
  check18PassingNames: string[];
  check18LeaveOneOut: Check18LeaveOneOutEntry[];
  check18RobotBestWins: number;
  check18RobotBestAnchorPct: number;
  check18RobotBestTypes: string[];
  check18RobotWithout: Check18RobotWithoutEntry[];
  check21BestKnown: Check21BestKnownResult;
}

export interface LevelTestPlansResult {
  levelId: LevelId;
  plans: Partial<Record<number, Partial<Record<DifficultyId, TestPlanCellResult>>>>;
  extras: Partial<Record<string, Partial<Record<DifficultyId, TestPlanExtraRowCell>>>>;
  towerChecks?: Partial<Record<DifficultyId, DifficultyTowerChecksResult>>;
  alarms?: string[];
  completed: boolean;
  elapsedMs?: number;
}

export interface LabWorkerRunRequest {
  type: 'run';
  runId: number;
  levelIds: LevelId[];
  robotMode?: LabRobotMode;
  gradeMode?: LabGradeMode;
  dialsByDifficulty?: Partial<Record<DifficultyId, SimDials>>;
  seed?: number;
  includeTapRows?: boolean;
}

export interface LabWorkerTestPlansRequest {
  type: 'run_test_plans';
  runId: number;
  levelIds: LevelId[];
  dialsByDifficulty?: Partial<Record<DifficultyId, SimDials>>;
}

export interface LabWorkerSizeCheckRequest {
  type: 'run_size_check';
  runId: number;
  config: SizeCheckConfig;
}

export interface LabWorkerPowerPlanRequest {
  type: 'run_power_plan';
  runId: number;
  config: PowerPlanRunConfig;
}

export interface LabWorkerPowerPlanSeedRequest {
  type: 'run_power_plan_seed';
  runId: number;
  jobId: number;
  job: PowerPlanSeedJob;
  baseSeed: number;
}

export type LabWorkerRequest =
  | LabWorkerRunRequest
  | LabWorkerTestPlansRequest
  | LabWorkerSizeCheckRequest
  | LabWorkerPowerPlanRequest
  | LabWorkerPowerPlanSeedRequest;

export type LabWorkerMessage =
  | {
      type: 'targets';
      runId: number;
      targets: W1L1Targets;
    }
  | {
      type: 'progress';
      runId: number;
      completedUnits: number;
      totalUnits: number;
      levelId: LevelId;
      difficulty?: DifficultyId;
      readingAccuracy?: ReadingAccuracy;
      phase: 'calibrate' | 'sim' | 'tap' | 'suggest';
    }
  | {
      type: 'cell';
      runId: number;
      cell: LabCellResult;
    }
  | {
      type: 'tap_cell';
      runId: number;
      tapCell: TapRowCellResult;
    }
  | {
      type: 'level_probing';
      runId: number;
      levelId: LevelId;
    }
  | {
      type: 'level_done';
      runId: number;
      levelId: LevelId;
      tapRow?: Partial<Record<DifficultyId, TapRowCellResult>>;
      suggestions: RedCellSuggestion[];
      recommendedStartCrystals?: number;
      recommendedBalance?: Record<DifficultyId, number>;
    }
  | {
      type: 'done';
      runId: number;
      elapsedMs: number;
    }
  | {
      type: 'test_plans_progress';
      runId: number;
      completedUnits: number;
      totalUnits: number;
      levelId: LevelId;
      difficulty?: DifficultyId;
      label?: string;
    }
  | {
      type: 'test_plans_diff_done';
      runId: number;
      levelId: LevelId;
      difficulty: DifficultyId;
      partial: LevelTestPlansResult;
    }
  | {
      type: 'test_plans_level_done';
      runId: number;
      result: LevelTestPlansResult;
    }
  | {
      type: 'test_plans_done';
      runId: number;
      elapsedMs: number;
    }
  | {
      type: 'size_check_progress';
      runId: number;
      completedUnits: number;
      totalUnits: number;
      levelId: LevelId;
      label: string;
    }
  | {
      type: 'size_check_map_done';
      runId: number;
      mapResult: SizeCheckMapResult;
    }
  | {
      type: 'size_check_done';
      runId: number;
      elapsedMs: number;
    }
  | {
      type: 'power_plan_progress';
      runId: number;
      completedUnits: number;
      totalUnits: number;
      label: string;
    }
  | {
      type: 'power_plan_done';
      runId: number;
      result: PowerPlanRunResult;
    }
  | {
      type: 'power_plan_seed_done';
      runId: number;
      jobId: number;
      part: PowerPlanSeedPart;
    }
  | {
      type: 'error';
      runId: number;
      message: string;
    };

function padRight(text: string, width: number): string {
  return text.length >= width ? text : text + ' '.repeat(width - text.length);
}

function fmtPct(fraction: number): string {
  return `${Math.round(fraction * 100)}%`;
}

function fmtScale(val: number): string {
  return Number(val.toFixed(2)).toString();
}

export function statusGradeLetter(status?: TargetStatus): string {
  if (status === 'green') return 'G';
  if (status === 'yellow') return 'Y';
  return 'R';
}

export function formatTargetAnyPlanLabel(cell: LabCellResult): string {
  const pct = fmtPct(cell.anyPlanWinRate);
  if (!cell.isTarget || cell.anyPlanErrorBarPts === undefined) {
    return `any ${pct}`;
  }
  const seedsSuffix =
    cell.anyPlanSeedsUsed && cell.anyPlanSeedsUsed > 1
      ? ` (${cell.anyPlanSeedsUsed} seeds)`
      : '';
  return `any ${pct} +-${cell.anyPlanErrorBarPts}${seedsSuffix}`;
}

export function formatTapRowLine(
  tapRow: Partial<Record<DifficultyId, TapRowCellResult>>
): string {
  const parts = DIFFICULTY_ORDER.map((diff) => {
    const entry = tapRow[diff];
    const label = DIFFICULTIES[diff].label;
    if (!entry) return `${label} ...`;
    return `${label} any ${fmtPct(entry.anyPlanWinRate)} +-${entry.anyPlanErrorBarPts}`;
  });
  return `Tap     ${parts.join(' | ')}`;
}

export function formatRailOpeningsLine(
  cells: Partial<Record<DifficultyId, Partial<Record<ReadingAccuracy, LabCellResult>>>>
): string {
  const parts = DIFFICULTY_ORDER.map((diff) => {
    const label = DIFFICULTIES[diff].label;
    const targetAcc = TARGET_ACCURACY_BY_DIFF[diff];
    const ro = cells[diff]?.[targetAcc]?.railOpenings;
    if (!ro || ro.count <= 0) return `${label} ...`;
    const rate = ro.wins / ro.count;
    const pct = Math.round(rate * 100);
    const bar = computeAnyPlanErrorBarPts(rate, ro.count);
    const aPct = ro.a[1] > 0 ? Math.round((ro.a[0] / ro.a[1]) * 100) : 0;
    const bPct = ro.b[1] > 0 ? Math.round((ro.b[0] / ro.b[1]) * 100) : 0;
    const cPct = ro.c[1] > 0 ? Math.round((ro.c[0] / ro.c[1]) * 100) : 0;
    return `${label} ${pct} +-${bar} (a${aPct} b${bPct} c${cPct})`;
  });
  return `Rail openings  ${parts.join(' | ')}`;
}

export function formatBestWithoutRailLine(
  cells: Partial<Record<DifficultyId, Partial<Record<ReadingAccuracy, LabCellResult>>>>
): string {
  const parts = DIFFICULTY_ORDER.map((diff) => {
    const label = DIFFICULTIES[diff].label;
    const targetAcc = TARGET_ACCURACY_BY_DIFF[diff];
    const cell = cells[diff]?.[targetAcc];
    if (!cell) return `${label} ...`;
    const nr = cell.noRailBest;
    if (!nr) return `${label} none`;
    return `${label} ${Math.round(nr.winRate * 100)}W ${Math.round(nr.anchorPct * 100)}A`;
  });
  return `Best without Rail  ${parts.join(' | ')}`;
}

export function formatRampTargetDetailLine(
  levelId: LevelId,
  diff: DifficultyId,
  cell?: LabCellResult
): string {
  const diffName = DIFFICULTIES[diff].label;
  const rampTarget = getRampTarget(levelId, diff).toFixed(1);
  const anyTarget = getAnyPlanWinTarget(levelId, diff).toFixed(1);
  if (!cell) {
    return `${diffName} target ${rampTarget}% Anchor (...) | any plan wins target ${anyTarget}% (...)`;
  }
  const gotAnchor = fmtPct(cell.anchorPct);
  const rampGrade = statusGradeLetter(cell.targetStatus);
  const gotAny = fmtPct(cell.anyPlanWinRate);
  const barPart =
    cell.anyPlanErrorBarPts !== undefined ? ` +-${cell.anyPlanErrorBarPts}` : '';
  const seedsPart =
    cell.anyPlanSeedsUsed && cell.anyPlanSeedsUsed > 1
      ? ` (${cell.anyPlanSeedsUsed} seeds)`
      : '';
  const anyGrade = statusGradeLetter(cell.anyPlanStatus);
  return `${diffName} target ${rampTarget}% Anchor (got ${gotAnchor}, ${rampGrade}) | any plan wins target ${anyTarget}% (got ${gotAny}${barPart}${seedsPart}, ${anyGrade})`;
}

export function formatTargetsSummaryLine(
  targets: W1L1Targets = W1_L1_DEFAULT_TARGETS
): string {
  return DIFFICULTY_ORDER.map((diff) => {
    const t = targets[diff];
    return `${DIFFICULTIES[diff].label} (${fmtPct(t.startAccuracy)}): ${fmtPct(t.winRate)}W / ${fmtPct(t.anchorPct)}A`;
  }).join(' | ');
}

function fmtAnchorLostOneDecimal(val: number): string {
  const rounded = Math.round(val * 10) / 10;
  return rounded === 0 ? '0' : rounded.toFixed(1);
}

export function formatTargetCellChecksLines(
  diff: DifficultyId,
  cell: LabCellResult
): string[] {
  const extras = cell.extras;
  if (!extras) return [];

  const diffName = DIFFICULTIES[diff].label;
  const robotShortVer = LAB_ROBOT_VERSION.split(' ')[0];
  const bestW = Math.round(extras.bestFresh.winRate * 100);
  const bestA = Math.round(extras.bestFresh.anchorPct * 100);
  const labW = Math.round(cell.optimalWinRate * 100);
  const labA = Math.round(cell.optimalAnchorPct * 100);
  const bestTowersLabel = `${extras.bestFresh.towerCount} ${extras.bestFresh.towerCount === 1 ? 'tower' : 'towers'}`;

  const goodW = Math.round(extras.goodFirstTryFresh.winRate * 100);
  const goodA = Math.round(extras.goodFirstTryFresh.anchorPct * 100);
  const goodTowersLabel = `${extras.goodFirstTryFresh.towerCount} ${extras.goodFirstTryFresh.towerCount === 1 ? 'tower' : 'towers'}`;

  const anchorLostStr =
    extras.bestFresh.anchorLostByWave.length > 0
      ? extras.bestFresh.anchorLostByWave.map(fmtAnchorLostOneDecimal).join(' ')
      : '0';

  const lostRollsStr =
    extras.bestFresh.lostCount === 0 || extras.bestFresh.lostByWave.length === 0
      ? 'none'
      : extras.bestFresh.lostByWave
          .map((e) => `${e.waveLabel} x${e.count}`)
          .join(', ');

  const bestUnspent = Math.round(extras.bestFresh.avgFinalCrystals);
  const goodUnspent = Math.round(extras.goodFirstTryFresh.avgFinalCrystals);

  const wonWavesStr =
    extras.randomWonCount > 0 &&
    extras.randomAvgWavesToWin !== null &&
    extras.randomMaxWavesToWin !== null
      ? `${extras.randomAvgWavesToWin.toFixed(1)} waves on average, ${extras.randomMaxWavesToWin} longest`
      : 'none';

  return [
    `  ${diffName} checks (Robot ${robotShortVer}, ${extras.freshRollCount} fresh rolls):`,
    `    Best plan ${bestW}W / ${bestA}A (on Lab rolls ${labW}W / ${labA}A), ${bestTowersLabel}, break-even health ${extras.breakEvenHealthLabel}`,
    `    Good first try (90th pct random plan) ${goodW}W / ${goodA}A, ${goodTowersLabel}`,
    `    Best plan Anchor lost per wave: ${anchorLostStr} | lost rolls: ${lostRollsStr}`,
    `    Kill share ${extras.killSharePct}% | unspent crystals at the end: best ${bestUnspent}, good first try ${goodUnspent}`,
    `    Random plans that won: ${wonWavesStr} | never finished: ${extras.randomNeverFinishedCount} of ${extras.randomTotalCount}`,
  ];
}

export function formatLabResultsPlainText(
  levelIds: LevelId[],
  resultsByLevel: Partial<Record<LevelId, LevelLabResult>>,
  targets: W1L1Targets = W1_L1_DEFAULT_TARGETS,
  robotMode: LabRobotMode = DEFAULT_LAB_ROBOT_MODE,
  expertCeiling?: ExpertCeiling,
  gradeMode: LabGradeMode = DEFAULT_LAB_GRADE_MODE
): string {
  const robotLabel = LAB_ROBOT_LABELS[robotMode];
  const isRamp = gradeMode === 'ramp';
  const activeCeiling = isRamp
    ? undefined
    : (expertCeiling ?? (robotMode === 'mr_scott' ? EXPERT_CEILING : undefined));

  const lines: string[] = isRamp
    ? [
        'Rift Runners Balance Lab Results',
        `Robot version: ${LAB_ROBOT_VERSION}`,
        `Robot: ${robotLabel}`,
        'Grading: Ramp',
        `Bot: Skilled student (Hero Powers + counter-aware buying, ${LAB_WORD_ROLL_SEEDS} word-roll seeds per cell; each random plan on its own word roll)`,
        'Reading model: Starts at column accuracy, +5% after each wave (cap 95%; 100% stays 100%)',
        RAMP_SUMMARY_LINE,
        ANY_PLAN_SUMMARY_LINE,
        RAMP_MARKERS_LINE,
        `Suggestion bounds: startCrystals 1x to 2x, balance ${SUGGEST_MIN_BALANCE.toFixed(2)} to ${SUGGEST_MAX_BALANCE.toFixed(2)}`,
        '',
      ]
    : [
        'Rift Runners Balance Lab Results',
        `Robot version: ${LAB_ROBOT_VERSION}`,
        `Robot: ${robotLabel}`,
        `Bot: Skilled student (Hero Powers + counter-aware buying, ${LAB_WORD_ROLL_SEEDS} word-roll seeds per cell; each random plan on its own word roll)`,
        'Reading model: Starts at column accuracy, +5% after each wave (cap 95%; 100% stays 100%)',
        `W1-L1 targets: ${formatTargetsSummaryLine(targets)}`,
        ...(activeCeiling
          ? [
              `Expert ceiling (${activeCeiling.sourceLevelId.toUpperCase()} @ 100%): ${fmtPct(activeCeiling.winRate)}W / ${fmtPct(activeCeiling.anchorPct)}A (harder Expert cells marked Too hard)`,
            ]
          : []),
        'Markers: [G] Within 10 pts of W1-L1, [Y] Within 20 pts, [R] Beyond 20 pts',
        `Suggestion bounds: startCrystals 1x to 2x, balance ${SUGGEST_MIN_BALANCE.toFixed(2)} to ${SUGGEST_MAX_BALANCE.toFixed(2)}`,
        '',
      ];

  const colW = isRamp ? 46 : 36;
  const diffW = 9;

  for (const levelId of levelIds) {
    const level = LEVELS[levelId];
    const res = resultsByLevel[levelId];
    if (!level || !res) continue;

    const bal = level.balance;
    const balText = bal
      ? `E ${fmtScale(bal.easy)} / N ${fmtScale(bal.normal)} / H ${fmtScale(bal.hard)} / X ${fmtScale(bal.expert)}`
      : '1.0 (default)';

    lines.push(
      `${level.id.toUpperCase()} (${level.worldName} Level ${level.num}: ${level.name}) | startCrystals ${level.startCrystals} | balance ${balText}`
    );

    const header =
      padRight('Diff', diffW) +
      LAB_ACCURACIES.map((acc) => padRight(`Starts at ${fmtPct(acc)}`, colW)).join('');
    lines.push(header);
    lines.push('-'.repeat(diffW + colW * LAB_ACCURACIES.length));

    for (const diff of DIFFICULTY_ORDER) {
      const diffName = DIFFICULTIES[diff].label;
      const cols = LAB_ACCURACIES.map((acc) => {
        const cell = res.cells[diff]?.[acc];
        if (!cell) return padRight('...', colW);
        if (!cell.isTarget) {
          return padRight(
            `${fmtPct(cell.winRate)}W / ${fmtPct(cell.anchorPct)}A any ${fmtPct(cell.anyPlanWinRate)}`,
            colW
          );
        }
        const rampTag = `[${statusGradeLetter(cell.targetStatus)}]`;
        const anyText = formatTargetAnyPlanLabel(cell);
        if (isRamp) {
          const anyTag = `[${statusGradeLetter(cell.anyPlanStatus)}]`;
          const text = `${fmtPct(cell.winRate)}W / ${fmtPct(cell.anchorPct)}A ${rampTag} ${anyText} ${anyTag}`;
          return padRight(text, colW);
        }
        const text = `${fmtPct(cell.winRate)}W / ${fmtPct(cell.anchorPct)}A ${rampTag} ${anyText}`;
        return padRight(text, colW);
      });
      lines.push(padRight(diffName, diffW) + cols.join(''));
    }

    if (res.tapRow && Object.keys(res.tapRow).length > 0) {
      lines.push(formatTapRowLine(res.tapRow));
    }

    const hasRailOpeningsData = DIFFICULTY_ORDER.some((diff) =>
      Boolean(res.cells[diff]?.[TARGET_ACCURACY_BY_DIFF[diff]]?.railOpenings)
    );
    if (
      level.defenders.includes('rail') &&
      (robotMode === 'mr_scott' || hasRailOpeningsData)
    ) {
      lines.push(formatRailOpeningsLine(res.cells));
    }
    if (level.defenders.includes('rail')) {
      lines.push(formatBestWithoutRailLine(res.cells));
    }

    if (isRamp) {
      for (const diff of DIFFICULTY_ORDER) {
        const targetAcc = TARGET_ACCURACY_BY_DIFF[diff];
        const targetCell = res.cells[diff]?.[targetAcc];
        lines.push(`  ${formatRampTargetDetailLine(levelId, diff, targetCell)}`);
      }
    }

    for (const diff of DIFFICULTY_ORDER) {
      const targetAcc = TARGET_ACCURACY_BY_DIFF[diff];
      const targetCell = res.cells[diff]?.[targetAcc];
      if (targetCell?.extras) {
        lines.push(...formatTargetCellChecksLines(diff, targetCell));
      }
    }

    if (res.suggestions.length > 0) {
      lines.push('Suggested changes for red target cells:');
      if (
        res.recommendedStartCrystals !== undefined &&
        res.recommendedBalance !== undefined
      ) {
        const rb = res.recommendedBalance;
        lines.push(
          `  startCrystals: ${res.recommendedStartCrystals}, balance: { easy: ${rb.easy.toFixed(2)}, normal: ${rb.normal.toFixed(2)}, hard: ${rb.hard.toFixed(2)}, expert: ${rb.expert.toFixed(2)} }`
        );
      }
      for (const s of res.suggestions) {
        const dName = DIFFICULTIES[s.difficulty].label;
        if (s.needsWaveRedesign) {
          const leakNote = s.mostLeakedCreature
            ? ` (most leaked: ${s.mostLeakedCreature})`
            : '';
          lines.push(
            `  ${dName} @ Starts at ${fmtPct(s.readingAccuracy)} (${s.currentStatusLabel}): Needs wave redesign${leakNote}`
          );
        } else {
          const anyEst =
            isRamp && s.predictedAnyPlanWinRate !== undefined
              ? `, any ${fmtPct(s.predictedAnyPlanWinRate)}`
              : '';
          lines.push(
            `  ${dName} @ Starts at ${fmtPct(s.readingAccuracy)} (${s.currentStatusLabel}): startCrystals ${s.currentStartCrystals} -> ${s.suggestedStartCrystals}, balance ${s.currentBalanceScale.toFixed(2)} -> ${s.suggestedBalanceScale.toFixed(2)} (est ${fmtPct(s.predictedWinRate)}W / ${fmtPct(s.predictedAnchorPct)}A${anyEst} ${s.predictedLabel})`
          );
        }
      }
    }

    lines.push('');
  }

  return lines.join('\n').trimEnd();
}

const MAIN_TEST_PLAN_NUMS: readonly number[] = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16,
];

export function formatDifficultyTowerChecksLines(
  levelId: LevelId,
  diff: DifficultyId,
  check: DifficultyTowerChecksResult
): string[] {
  const lvlTag = levelId.toUpperCase();
  const lines: string[] = [];

  lines.push(
    `${lvlTag} ${diff} #17 all one tower: ${check.check17
      .map((c) => `${c.type} ${c.wins}/${c.total}`)
      .join(', ')}`
  );

  if (check.check19Newest) {
    lines.push(
      `${lvlTag} ${diff} #19 newest only (${check.check19Newest.types.join(',')}): ${check.check19Newest.wins}/${check.check19Newest.total}`
    );
  }

  if (check.check20OldFavorites) {
    lines.push(
      `${lvlTag} ${diff} #20 old favorites: ${check.check20OldFavorites.wins}/${check.check20OldFavorites.total}`
    );
  }

  for (const rw of check.check18RobotWithout) {
    lines.push(
      `${lvlTag} ${diff} #18 robot best without ${rw.type}: ${rw.winsWithout}/${rw.total} (with ${rw.winsWith}/${rw.total})`
    );
  }

  const looList = check.check18LeaveOneOut
    .map((entry) =>
      entry.hasPassingPlans
        ? `${entry.type} ${entry.wins}/${entry.total}`
        : `${entry.type} no winner to test`
    )
    .join(', ');
  lines.push(
    `${lvlTag} ${diff} #18 leave one out (${check.check18PassingNames.join(',')}): ${looList}`
  );

  const bk = check.check21BestKnown;
  if (bk.hasSavedPlan && bk.wins !== undefined && bk.anchorPct !== undefined) {
    lines.push(
      `${lvlTag} ${diff} #21 best known plan (${bk.name ?? 'saved'}): ${bk.wins}/${bk.total} wins ${Math.round(bk.anchorPct * 100)}A (robot best ${bk.robotBestWins}/${bk.total} ${Math.round(bk.robotBestAnchorPct * 100)}A)`
    );
  } else {
    lines.push(`${lvlTag} ${diff} #21 best known plan: no saved plan yet`);
  }

  return lines;
}

export function formatTestPlansPlainText(
  levelIds: LevelId[],
  resultsByLevel: Partial<Record<LevelId, LevelTestPlansResult>>
): string {
  const lines: string[] = [
    'Rift Runners Test Plans',
    `Robot version: ${LAB_ROBOT_VERSION}`,
    '',
  ];

  for (const levelId of levelIds) {
    const res = resultsByLevel[levelId];
    if (!res) continue;
    const level = LEVELS[levelId];
    const lvlTag = levelId.toUpperCase();
    const printedUnavailable = new Set<number>();

    if (level) {
      lines.push(`${lvlTag} (${level.worldName} Level ${level.num}: ${level.name})`);
    } else {
      lines.push(lvlTag);
    }

    if (res.alarms !== undefined) {
      if (res.alarms.length === 0) {
        lines.push('No tower alarms');
      } else {
        for (const alarm of res.alarms) {
          lines.push(alarm);
        }
      }
    }

    for (const diff of DIFFICULTY_ORDER) {
      for (const num of MAIN_TEST_PLAN_NUMS) {
        const cell = res.plans[num]?.[diff];
        if (!cell) continue;
        if (!cell.available) {
          if (!printedUnavailable.has(num)) {
            printedUnavailable.add(num);
            lines.push(`${lvlTag} #${cell.planNum} ${cell.planName}: not available`);
          }
          continue;
        }
        lines.push(
          `${lvlTag} ${diff} #${cell.planNum} ${cell.planName}: ${cell.wins}/${cell.total} wins ${Math.round(cell.anchorPct * 100)}A, ${cell.towers} towers, unspent ${cell.unspent}, ${cell.variant} [${cell.want}] ${cell.verdict}`
        );
      }

      for (const key of ['p10_60', 'p11_60'] as const) {
        const ex = res.extras[key]?.[diff];
        if (ex && ex.available && ex.verdict) {
          lines.push(`${lvlTag} ${diff} ${ex.label}: ${ex.wins}/${ex.total} wins ${ex.verdict}`);
        }
      }

      const noPow = res.extras['strongest_nopow']?.[diff];
      if (noPow && noPow.available) {
        lines.push(
          `${lvlTag} ${diff} strongest test plan, powers off: ${noPow.wins}/${noPow.total} wins ${Math.round((noPow.anchorPct ?? 0) * 100)}A (with powers ${noPow.withPowersWins ?? 0}/${noPow.total} ${Math.round((noPow.withPowersAnchorPct ?? 0) * 100)}A)`
        );
      }

      const p14 = res.plans[14]?.[diff];
      if (p14 && p14.available) {
        lines.push(`${lvlTag} ${diff} #14 Random: ${p14.wins}/${p14.total} wins ${p14.verdict}`);
      }
    }

    if (res.towerChecks) {
      for (const diff of DIFFICULTY_ORDER) {
        const check = res.towerChecks[diff];
        if (check) {
          lines.push(...formatDifficultyTowerChecksLines(levelId, diff, check));
        }
      }
    }

    lines.push('');
  }

  return lines.join('\n').trimEnd();
}

// Shared headless Balance Lab runner used by both the Web Worker and CLI scripts.
// Guarantees identical deterministic seeds, W1-L1 target calibration, 5 word-roll seeds
// per cell, and bounded red-cell suggestion probes (startCrystals 1x..2x, balance 0.40..1.20).

import {
  DIFFICULTY_ORDER,
  DifficultyId,
  LEVEL_ORDER,
  LEVELS,
  LevelConfig,
  LevelId,
} from '../data/level1';
import { BotSearchReport, runBalanceBot } from './bot';
import {
  computeTargetCellExtras,
  EXTRAS_UNITS_PER_TARGET_CELL,
} from './labExtras';
import {
  ANY_PLAN_WIN_TARGETS,
  classifyAnyPlanWinRate,
  classifyRampTargetCell,
  classifyTargetCell,
  computeAnyPlanErrorBarPts,
  DEFAULT_LAB_GRADE_MODE,
  DEFAULT_LAB_ROBOT_MODE,
  DifficultyTarget,
  EXPERT_CEILING,
  ExpertCeiling,
  getAnyPlanWinTarget,
  getDefaultW1L1Targets,
  getRampTarget,
  isBandEdgeInsideErrorBar,
  isTargetCell,
  LAB_ACCURACIES,
  LAB_WORD_ROLL_SEEDS,
  LabCellResult,
  LabGradeMode,
  LabRobotMode,
  LabWorkerMessage,
  LevelLabResult,
  RedCellSuggestion,
  SUGGEST_MAX_BALANCE,
  SUGGEST_MIN_BALANCE,
  TapRowCellResult,
  TARGET_ACCURACY_BY_DIFF,
  TargetClassification,
  W1L1Targets,
} from './labTypes';
import { ReadingAccuracy, SimDials } from './sim';
import { testPlanStarts } from './testPlans';

export const MAIN_RANDOM_PLANS = 200;
export const MAIN_TOP_K = 20;
export const MAIN_REFINE_ROUNDS = 3;
export const MAIN_MUTATIONS_PER_PLAN = 3;
export const PLANS_PER_CELL =
  MAIN_RANDOM_PLANS +
  MAIN_REFINE_ROUNDS * MAIN_TOP_K * MAIN_MUTATIONS_PER_PLAN +
  7 * Math.max(0, LAB_WORD_ROLL_SEEDS - 1);
const EXTRA_SEED_UNITS = MAIN_RANDOM_PLANS;
const TAP_UNITS_PER_CELL = MAIN_RANDOM_PLANS;

const PROBE_RANDOM_PLANS = 45;
const PROBE_TOP_K = 10;
const PROBE_REFINE_ROUNDS = 1;
const PROBE_MUTATIONS_PER_PLAN = 2;

export function getLabCellSeed(
  baseSeed: number,
  levelId: LevelId,
  diffIdx: number,
  accIdx: number
): number {
  const levelOrderIdx = Math.max(0, LEVEL_ORDER.indexOf(levelId));
  return baseSeed + levelOrderIdx * 1009 + diffIdx * 131 + accIdx * 17;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round20(n: number): number {
  return Math.round(n / 20) * 20;
}

function clampBalance(n: number): number {
  return round2(Math.max(SUGGEST_MIN_BALANCE, Math.min(SUGGEST_MAX_BALANCE, n)));
}

function scoreDistanceFromTarget(
  winRate: number,
  anchorPct: number,
  target: DifficultyTarget
): number {
  const winDiffPts = Math.abs(winRate - target.winRate) * 100;
  const anchorDiffPts = Math.abs(anchorPct - target.anchorPct) * 100;

  if (winDiffPts <= 10.0001 && anchorDiffPts <= 10.0001) {
    return winDiffPts + anchorDiffPts;
  }
  if (winDiffPts <= 20.0001 && anchorDiffPts <= 20.0001) {
    return 100 + winDiffPts + anchorDiffPts;
  }
  return 300 + winDiffPts * 2 + anchorDiffPts;
}

function scoreAnyPlanDistanceFromTarget(
  winRate: number,
  anyPlanWinRate: number,
  anyPlanTargetPct: number
): number {
  const anyPlanGap = Math.abs(anyPlanWinRate * 100 - anyPlanTargetPct);
  return anyPlanGap + (winRate < 0.9 - 0.0001 ? 100 : 0);
}

function classifyAnyPlanProbe(
  levelId: LevelId,
  difficulty: DifficultyId,
  winRate: number,
  anyPlanWinRate: number
): TargetClassification {
  if (winRate < 0.9 - 0.0001) {
    return { status: 'red', reason: 'too_hard', label: 'Too hard' };
  }
  const anyCls = classifyAnyPlanWinRate(levelId, difficulty, anyPlanWinRate);
  return {
    status: anyCls.status,
    reason:
      anyCls.status === 'green'
        ? 'target'
        : anyCls.label === 'Too easy'
          ? 'too_easy'
          : 'too_hard',
    label: anyCls.label,
  };
}

function buildStartCrystalCandidates(curStart: number): number[] {
  const maxStart = curStart * 2;
  const raw = [
    curStart,
    Math.min(maxStart, Math.max(curStart, round20(curStart * 1.35))),
    Math.min(maxStart, Math.max(curStart, round20(curStart * 1.7))),
    maxStart,
  ];
  const unique: number[] = [];
  for (const v of raw) {
    const clamped = Math.max(curStart, Math.min(maxStart, Math.round(v)));
    if (!unique.includes(clamped)) unique.push(clamped);
  }
  return unique.sort((a, b) => a - b);
}

function probeSuggestionForRedCell(
  level: LevelConfig,
  cell: LabCellResult,
  baseSeed: number,
  targets: W1L1Targets,
  robotMode: LabRobotMode,
  gradeMode: LabGradeMode,
  expertCeiling?: ExpertCeiling,
  dials?: SimDials
): RedCellSuggestion {
  const diff = cell.difficulty;
  const acc = cell.readingAccuracy;
  const target = targets[diff];
  const isRamp = gradeMode === 'ramp';
  const anyPlanTargetPct = isRamp ? getAnyPlanWinTarget(level.id, diff) : 0;
  const halfAnyPlanGreenTol = ANY_PLAN_WIN_TARGETS[diff].greenTolerance / 2;
  const curStart = level.startCrystals;
  const maxStart = curStart * 2;
  const curBalance = level.balance?.[diff] ?? 1.0;

  const isEasierThanTarget = (
    winRate: number,
    anchorPct: number,
    anyPlanWinRate: number
  ): boolean => {
    if (isRamp) {
      return winRate >= 0.9 - 0.0001 && anyPlanWinRate * 100 > anyPlanTargetPct;
    }
    return (
      winRate > target.winRate + 0.0001 ||
      (Math.abs(winRate - target.winRate) <= 0.0001 && anchorPct > target.anchorPct)
    );
  };

  let stepIdx = 1;
  const evalPoint = (startCrystals: number, scale: number) => {
    const clampedStart = Math.max(curStart, Math.min(maxStart, Math.round(startCrystals)));
    const clampedScale = clampBalance(scale);
    const report = runBalanceBot({
      levelId: level.id,
      difficulty: diff,
      readingAccuracy: acc,
      randomPlans: PROBE_RANDOM_PLANS,
      topK: PROBE_TOP_K,
      refineRounds: PROBE_REFINE_ROUNDS,
      mutationsPerPlan: PROBE_MUTATIONS_PER_PLAN,
      wordRollSeeds: LAB_WORD_ROLL_SEEDS,
      useHeroPowers: true,
      seed: baseSeed + stepIdx++ * 97,
      dials,
      overrideStartCrystals: clampedStart,
      overrideBalanceScale: clampedScale,
      allowFastProbe: true,
      robotMode,
      startPlans: robotMode === 'mr_scott' ? testPlanStarts(level.id, diff) : undefined,
    });
    const winRate = report.balanceTarget.winRate;
    const anchorPct = report.balanceTarget.anchorPct;
    const anyPlanWinRate = report.winRateRandom;
    const cls = isRamp
      ? classifyAnyPlanProbe(level.id, diff, winRate, anyPlanWinRate)
      : classifyTargetCell(diff, winRate, anchorPct, targets, expertCeiling);
    const dist = isRamp
      ? scoreAnyPlanDistanceFromTarget(winRate, anyPlanWinRate, anyPlanTargetPct)
      : scoreDistanceFromTarget(winRate, anchorPct, target);
    return {
      startCrystals: clampedStart,
      scale: clampedScale,
      winRate,
      anchorPct,
      anyPlanWinRate,
      cls,
      dist,
      mostLeaked: report.mostLeakedCreature,
    };
  };

  type ProbePoint = ReturnType<typeof evalPoint>;

  const state: { bestGreen: ProbePoint | null; bestOverall: ProbePoint | null } = {
    bestGreen: null,
    bestOverall: null,
  };

  const consider = (cand: ProbePoint) => {
    if (!state.bestOverall || cand.dist < state.bestOverall.dist) {
      state.bestOverall = cand;
    }
    if (cand.cls.status === 'green') {
      if (
        !state.bestGreen ||
        cand.startCrystals < state.bestGreen.startCrystals ||
        (cand.startCrystals === state.bestGreen.startCrystals && cand.dist < state.bestGreen.dist)
      ) {
        state.bestGreen = cand;
      }
    }
  };

  const bisectBalance = (
    startCrystals: number,
    loInit: number,
    hiInit: number,
    maxIters = 4
  ) => {
    let lo = clampBalance(loInit);
    let hi = clampBalance(hiInit);
    for (let iter = 0; iter < maxIters; iter++) {
      const mid = clampBalance((lo + hi) / 2);
      if (mid <= lo + 0.005 || mid >= hi - 0.005) break;
      const res = evalPoint(startCrystals, mid);
      consider(res);

      if (isRamp) {
        const anyPlanDiffPts = Math.abs(res.anyPlanWinRate * 100 - anyPlanTargetPct);
        if (res.cls.status === 'green' && anyPlanDiffPts <= halfAnyPlanGreenTol) {
          break;
        }
      } else {
        const winDiffPts = Math.abs(res.winRate - target.winRate) * 100;
        const anchorDiffPts = Math.abs(res.anchorPct - target.anchorPct) * 100;
        if (res.cls.status === 'green' && winDiffPts <= 5 && anchorDiffPts <= 5) {
          break;
        }
      }

      if (isEasierThanTarget(res.winRate, res.anchorPct, res.anyPlanWinRate)) {
        // Easier than target -> raise creature health scale
        lo = mid;
      } else {
        // Harder than target -> lower creature health scale
        hi = mid;
      }
    }
  };

  const startTooEasy = isRamp
    ? isEasierThanTarget(cell.winRate, cell.anchorPct, cell.anyPlanWinRate)
    : cell.targetReason === 'too_easy';

  if (startTooEasy) {
    // Search upward within [max(0.10, curBalance), 1.20] keeping startCrystals at curStart
    const hiRes = evalPoint(curStart, SUGGEST_MAX_BALANCE);
    consider(hiRes);
    if (
      hiRes.cls.status === 'green' ||
      !isEasierThanTarget(hiRes.winRate, hiRes.anchorPct, hiRes.anyPlanWinRate)
    ) {
      bisectBalance(curStart, Math.max(SUGGEST_MIN_BALANCE, curBalance), SUGGEST_MAX_BALANCE, 4);
    }
  } else {
    // Lost or too hard: check maximum allowed help first (2x startCrystals, 0.10 balance).
    // If even (2x startCrystals, 0.10) cannot reach green or easier, this cell needs wave redesign.
    const maxHelpRes = evalPoint(maxStart, SUGGEST_MIN_BALANCE);
    consider(maxHelpRes);

    const maxHelpCanReach =
      maxHelpRes.cls.status === 'green' ||
      isEasierThanTarget(maxHelpRes.winRate, maxHelpRes.anchorPct, maxHelpRes.anyPlanWinRate);

    if (maxHelpCanReach) {
      // Find the smallest startCrystals in [curStart..2x] that can reach green within [0.10..1.20]
      const startSteps = buildStartCrystalCandidates(curStart);
      let chosenStart = maxStart;

      for (const candStart of startSteps) {
        if (candStart === maxStart) {
          chosenStart = maxStart;
          break;
        }
        const atFloor = evalPoint(candStart, SUGGEST_MIN_BALANCE);
        consider(atFloor);
        if (
          atFloor.cls.status === 'green' ||
          isEasierThanTarget(atFloor.winRate, atFloor.anchorPct, atFloor.anyPlanWinRate)
        ) {
          chosenStart = candStart;
          break;
        }
      }

      const upperScale = clampBalance(
        chosenStart > curStart ? Math.max(curBalance, SUGGEST_MAX_BALANCE) : Math.min(curBalance, SUGGEST_MAX_BALANCE)
      );
      if (upperScale > SUGGEST_MIN_BALANCE + 0.01) {
        const atUpper = evalPoint(chosenStart, upperScale);
        consider(atUpper);
        const atUpperCloseEnough = isRamp
          ? atUpper.cls.status === 'green' &&
            Math.abs(atUpper.anyPlanWinRate * 100 - anyPlanTargetPct) <= halfAnyPlanGreenTol
          : atUpper.cls.status === 'green' &&
            Math.abs(atUpper.anchorPct - target.anchorPct) * 100 <= 5;
        if (!atUpperCloseEnough) {
          bisectBalance(chosenStart, SUGGEST_MIN_BALANCE, upperScale, 4);
        }
      }
    }
  }

  const bestGreen = state.bestGreen;
  const bestOverall = state.bestOverall;

  const mostLeakedName =
    cell.mostLeakedCreature ||
    bestOverall?.mostLeaked?.name ||
    undefined;
  const mostLeakedType =
    cell.mostLeakedType ||
    bestOverall?.mostLeaked?.type ||
    undefined;

  const currentStatusLabel = isRamp
    ? cell.winRate < 0.9 - 0.0001
      ? 'Too hard'
      : cell.anyPlanLabel || cell.targetLabel || 'Too hard'
    : cell.targetLabel || 'Lost';

  if (!bestGreen) {
    const fallback = bestOverall;
    return {
      difficulty: diff,
      readingAccuracy: acc,
      currentStatusLabel,
      currentWinRate: cell.winRate,
      currentAnchorPct: cell.anchorPct,
      currentAnyPlanWinRate: isRamp ? cell.anyPlanWinRate : undefined,
      currentStartCrystals: curStart,
      currentBalanceScale: curBalance,
      suggestedStartCrystals: curStart,
      suggestedBalanceScale: clampBalance(curBalance),
      predictedWinRate: fallback?.winRate ?? cell.winRate,
      predictedAnchorPct: fallback?.anchorPct ?? cell.anchorPct,
      predictedAnyPlanWinRate: isRamp
        ? (fallback?.anyPlanWinRate ?? cell.anyPlanWinRate)
        : undefined,
      predictedStatus: fallback?.cls.status ?? (isRamp ? (cell.anyPlanStatus || 'red') : (cell.targetStatus || 'red')),
      predictedLabel: fallback?.cls.label ?? currentStatusLabel,
      needsWaveRedesign: true,
      mostLeakedCreature: mostLeakedName,
      mostLeakedType,
      note: mostLeakedName
        ? `Needs wave redesign (most leaked: ${mostLeakedName}).`
        : 'Needs wave redesign.',
    };
  }

  return {
    difficulty: diff,
    readingAccuracy: acc,
    currentStatusLabel,
    currentWinRate: cell.winRate,
    currentAnchorPct: cell.anchorPct,
    currentAnyPlanWinRate: isRamp ? cell.anyPlanWinRate : undefined,
    currentStartCrystals: curStart,
    currentBalanceScale: curBalance,
    suggestedStartCrystals: bestGreen.startCrystals,
    suggestedBalanceScale: bestGreen.scale,
    predictedWinRate: bestGreen.winRate,
    predictedAnchorPct: bestGreen.anchorPct,
    predictedAnyPlanWinRate: isRamp ? bestGreen.anyPlanWinRate : undefined,
    predictedStatus: bestGreen.cls.status,
    predictedLabel: bestGreen.cls.label,
    needsWaveRedesign: false,
    mostLeakedCreature: mostLeakedName,
    mostLeakedType,
    note: isRamp
      ? bestGreen.startCrystals > curStart
        ? 'Raise starting crystals and adjust balance scale into the any plan wins target.'
        : 'Adjust balance scale into the any plan wins target.'
      : bestGreen.startCrystals > curStart
        ? 'Raise starting crystals and adjust balance scale into the W1-L1 green band.'
        : 'Adjust balance scale into the W1-L1 green band.',
  };
}

function buildLabCell(
  level: LevelConfig,
  difficulty: DifficultyId,
  readingAccuracy: ReadingAccuracy,
  report: BotSearchReport,
  targets: W1L1Targets,
  gradeMode: LabGradeMode,
  expertCeiling?: ExpertCeiling
): LabCellResult {
  const target = isTargetCell(difficulty, readingAccuracy);
  const isRamp = gradeMode === 'ramp';
  const classification = target
    ? isRamp
      ? classifyRampTargetCell(
          level.id,
          difficulty,
          report.balanceTarget.winRate,
          report.balanceTarget.anchorPct
        )
      : classifyTargetCell(
          difficulty,
          report.balanceTarget.winRate,
          report.balanceTarget.anchorPct,
          targets,
          expertCeiling
        )
    : undefined;
  const anyPlanCls =
    target && isRamp
      ? classifyAnyPlanWinRate(level.id, difficulty, report.winRateRandom)
      : undefined;
  const rampTargetAnchorPct =
    target && isRamp ? getRampTarget(level.id, difficulty) : undefined;

  const optRes = report.optimal.result;

  return {
    levelId: level.id,
    difficulty,
    readingAccuracy,
    isTarget: target,
    targetStatus: classification?.status,
    targetReason: classification?.reason,
    targetLabel: classification?.label,
    winRate: report.balanceTarget.winRate,
    anchorPct: report.balanceTarget.anchorPct,
    anyPlanWinRate: report.winRateRandom,
    anyPlanErrorBarPts: target
      ? computeAnyPlanErrorBarPts(report.winRateRandom, report.randomCount)
      : undefined,
    anyPlanSeedsUsed: target ? 1 : undefined,
    anyPlanSampleCount: target ? report.randomCount : undefined,
    anyPlanTargetPct: anyPlanCls?.targetPct,
    anyPlanStatus: anyPlanCls?.status,
    anyPlanLabel: anyPlanCls?.label,
    rampTargetAnchorPct,
    anchorLeft: report.balanceTarget.anchorLeft,
    anchorMax: level.anchor,
    wordRollSeeds: report.wordRollSeeds,
    optimalWon: report.optimalWinRate >= 0.5,
    optimalWinRate: report.optimalWinRate,
    optimalAnchorPct: report.optimalAnchorPct,
    goodWon: report.goodWinRate >= 0.5,
    goodWinRate: report.goodWinRate,
    goodAnchorPct: report.goodAnchorPct,
    mostLeakedCreature: report.mostLeakedCreature?.name,
    mostLeakedType: report.mostLeakedCreature?.type,
    wave1AnchorLost: optRes.waves[0]?.anchorLost ?? 0,
    closestByWave: optRes.waves.filter((w) => !w.isBonusWave).map((w) => w.closest ?? 0),
    waveLabels: level.waves.some((w) => w.label) ? level.waves.map((w) => w.label || '') : undefined,
    endCrystalsOptimal: optRes.finalCrystals,
    evaluatedCount: report.evaluatedCount,
    durationMs: report.durationMs,
    railOpenings: report.railOpenings,
    noRailBest: report.noRailBest,
  };
}

export interface RunBalanceLabOptions {
  runId: number;
  levelIds: LevelId[];
  robotMode?: LabRobotMode;
  gradeMode?: LabGradeMode;
  dialsByDifficulty?: Partial<Record<DifficultyId, SimDials>>;
  seed?: number;
  includeTapRows?: boolean;
  emit?: (msg: LabWorkerMessage) => void;
}

export interface RunBalanceLabOutput {
  targets: W1L1Targets;
  resultsByLevel: Partial<Record<LevelId, LevelLabResult>>;
  elapsedMs: number;
}

export function runBalanceLab(options: RunBalanceLabOptions): RunBalanceLabOutput {
  const {
    runId,
    levelIds,
    robotMode = DEFAULT_LAB_ROBOT_MODE,
    gradeMode = DEFAULT_LAB_GRADE_MODE,
    dialsByDifficulty,
    seed = 101,
    includeTapRows = false,
    emit,
  } = options;
  const send = (msg: LabWorkerMessage) => {
    if (emit) emit(msg);
  };

  const startedAt = performance.now();
  const isRamp = gradeMode === 'ramp';
  const hasCustomDials = Boolean(
    dialsByDifficulty && Object.keys(dialsByDifficulty).length > 0
  );
  const needsLiveCalibration = !isRamp && (hasCustomDials || seed !== 101);
  const includesW1L1 = levelIds.includes('w1-l1');
  const activeExpertCeiling: ExpertCeiling | undefined =
    !isRamp && robotMode === 'mr_scott' ? EXPERT_CEILING : undefined;

  const cellsPerLevel = DIFFICULTY_ORDER.length * LAB_ACCURACIES.length;
  const targetCellsPerLevel = DIFFICULTY_ORDER.length;
  const extraCalibCells = needsLiveCalibration
    ? includesW1L1
      ? 0
      : DIFFICULTY_ORDER.length
    : 0;
  let totalUnits = Math.max(
    1,
    (levelIds.length * cellsPerLevel + extraCalibCells) * PLANS_PER_CELL +
      levelIds.length * targetCellsPerLevel * EXTRAS_UNITS_PER_TARGET_CELL +
      (includeTapRows
        ? levelIds.length * targetCellsPerLevel * TAP_UNITS_PER_CELL
        : 0)
  );
  let completedBaseUnits = 0;

  let activeTargets: W1L1Targets = getDefaultW1L1Targets(robotMode);
  const cachedW1L1Reports = new Map<string, BotSearchReport>();

  if (needsLiveCalibration) {
    const computedTargets: Partial<W1L1Targets> = {};
    for (let di = 0; di < DIFFICULTY_ORDER.length; di++) {
      const difficulty = DIFFICULTY_ORDER[di];
      const acc = TARGET_ACCURACY_BY_DIFF[difficulty];
      const ai = LAB_ACCURACIES.indexOf(acc);
      const cellSeed = getLabCellSeed(seed, 'w1-l1', di, ai);

      send({
        type: 'progress',
        runId,
        completedUnits: completedBaseUnits,
        totalUnits,
        levelId: 'w1-l1',
        difficulty,
        readingAccuracy: acc,
        phase: 'calibrate',
      });

      const report = runBalanceBot({
        levelId: 'w1-l1',
        difficulty,
        readingAccuracy: acc,
        randomPlans: MAIN_RANDOM_PLANS,
        topK: MAIN_TOP_K,
        refineRounds: MAIN_REFINE_ROUNDS,
        mutationsPerPlan: MAIN_MUTATIONS_PER_PLAN,
        wordRollSeeds: LAB_WORD_ROLL_SEEDS,
        useHeroPowers: true,
        seed: cellSeed,
        dials: dialsByDifficulty?.[difficulty],
        robotMode,
        startPlans: robotMode === 'mr_scott' ? testPlanStarts('w1-l1', difficulty) : undefined,
        onProgress: (completedPlans, totalPlans) => {
          const clamped = Math.min(
            PLANS_PER_CELL,
            Math.round((completedPlans / Math.max(1, totalPlans)) * PLANS_PER_CELL)
          );
          send({
            type: 'progress',
            runId,
            completedUnits: completedBaseUnits + clamped,
            totalUnits,
            levelId: 'w1-l1',
            difficulty,
            readingAccuracy: acc,
            phase: 'calibrate',
          });
        },
      });

      completedBaseUnits += PLANS_PER_CELL;
      cachedW1L1Reports.set(`${difficulty}:${acc}`, report);
      computedTargets[difficulty] = {
        difficulty,
        startAccuracy: acc,
        winRate: report.balanceTarget.winRate,
        anchorPct: report.balanceTarget.anchorPct,
      };
    }

    activeTargets = computedTargets as W1L1Targets;
  }

  send({
    type: 'targets',
    runId,
    targets: activeTargets,
  });

  const resultsByLevel: Partial<Record<LevelId, LevelLabResult>> = {};

  for (let li = 0; li < levelIds.length; li++) {
    const levelId = levelIds[li];
    const level = LEVELS[levelId];
    if (!level) continue;

    const levelOrderIdx = Math.max(0, LEVEL_ORDER.indexOf(levelId));
    const levelResult: LevelLabResult = {
      levelId,
      cells: {},
      suggestions: [],
      completed: false,
    };
    const firstSeedTargetCells: LabCellResult[] = [];

    for (let di = 0; di < DIFFICULTY_ORDER.length; di++) {
      const difficulty = DIFFICULTY_ORDER[di];
      for (let ai = 0; ai < LAB_ACCURACIES.length; ai++) {
        const readingAccuracy: ReadingAccuracy = LAB_ACCURACIES[ai];
        const cellSeed = getLabCellSeed(seed, levelId, di, ai);

        const cachedReport =
          levelId === 'w1-l1'
            ? cachedW1L1Reports.get(`${difficulty}:${readingAccuracy}`)
            : undefined;

        let report: BotSearchReport;
        if (cachedReport) {
          report = cachedReport;
        } else {
          send({
            type: 'progress',
            runId,
            completedUnits: completedBaseUnits,
            totalUnits,
            levelId,
            difficulty,
            readingAccuracy,
            phase: 'sim',
          });

          const diffDials = dialsByDifficulty?.[difficulty];
          report = runBalanceBot({
            levelId,
            difficulty,
            readingAccuracy,
            randomPlans: MAIN_RANDOM_PLANS,
            topK: MAIN_TOP_K,
            refineRounds: MAIN_REFINE_ROUNDS,
            mutationsPerPlan: MAIN_MUTATIONS_PER_PLAN,
            wordRollSeeds: LAB_WORD_ROLL_SEEDS,
            useHeroPowers: true,
            seed: cellSeed,
            dials: diffDials,
            robotMode,
            startPlans: robotMode === 'mr_scott' ? testPlanStarts(levelId, difficulty) : undefined,
            onProgress: (completedPlans, totalPlans) => {
              const clamped = Math.min(
                PLANS_PER_CELL,
                Math.round(
                  (completedPlans / Math.max(1, totalPlans)) * PLANS_PER_CELL
                )
              );
              send({
                type: 'progress',
                runId,
                completedUnits: completedBaseUnits + clamped,
                totalUnits,
                levelId,
                difficulty,
                readingAccuracy,
                phase: 'sim',
              });
            },
          });

          completedBaseUnits += PLANS_PER_CELL;
        }

        const cell = buildLabCell(
          level,
          difficulty,
          readingAccuracy,
          report,
          activeTargets,
          gradeMode,
          activeExpertCeiling
        );

        if (cell.isTarget) {
          // Keep the first-seed snapshot untouched for suggestions (S-81 rule 3)
          firstSeedTargetCells.push({ ...cell });

          let extrasDone = 0;
          cell.extras = computeTargetCellExtras(
            level,
            difficulty,
            readingAccuracy,
            report,
            cellSeed,
            dialsByDifficulty?.[difficulty],
            () => {
              extrasDone += 1;
              if (
                extrasDone % 8 === 0 ||
                extrasDone >= EXTRAS_UNITS_PER_TARGET_CELL
              ) {
                send({
                  type: 'progress',
                  runId,
                  completedUnits:
                    completedBaseUnits +
                    Math.min(EXTRAS_UNITS_PER_TARGET_CELL, extrasDone),
                  totalUnits,
                  levelId,
                  difficulty,
                  readingAccuracy,
                  phase: 'sim',
                });
              }
            }
          );
          completedBaseUnits += EXTRAS_UNITS_PER_TARGET_CELL;
          send({
            type: 'progress',
            runId,
            completedUnits: completedBaseUnits,
            totalUnits,
            levelId,
            difficulty,
            readingAccuracy,
            phase: 'sim',
          });

          // S-81: add extra seeds when either green band edge lies inside the error bar
          let pooledWins = Math.round(report.winRateRandom * report.randomCount);
          let pooledCount = report.randomCount;
          let seedsUsed = 1;
          let curRate = pooledCount > 0 ? pooledWins / pooledCount : 0;
          let curBar = computeAnyPlanErrorBarPts(curRate, pooledCount);

          const runExtraSeedBatch = (seedOffsets: readonly number[]) => {
            totalUnits += seedOffsets.length * EXTRA_SEED_UNITS;
            for (const offset of seedOffsets) {
              const extraSeed = getLabCellSeed(seed + offset, levelId, di, ai);
              const extraReport = runBalanceBot({
                levelId,
                difficulty,
                readingAccuracy,
                randomPlans: MAIN_RANDOM_PLANS,
                topK: MAIN_TOP_K,
                refineRounds: 0,
                mutationsPerPlan: MAIN_MUTATIONS_PER_PLAN,
                wordRollSeeds: 1,
                useHeroPowers: true,
                seed: extraSeed,
                dials: dialsByDifficulty?.[difficulty],
                robotMode,
                startPlans:
                  robotMode === 'mr_scott' ? testPlanStarts(levelId, difficulty) : undefined,
                onProgress: (completedPlans, totalPlans) => {
                  const clamped = Math.min(
                    EXTRA_SEED_UNITS,
                    Math.round(
                      (completedPlans / Math.max(1, totalPlans)) * EXTRA_SEED_UNITS
                    )
                  );
                  send({
                    type: 'progress',
                    runId,
                    completedUnits: completedBaseUnits + clamped,
                    totalUnits,
                    levelId,
                    difficulty,
                    readingAccuracy,
                    phase: 'sim',
                  });
                },
              });
              pooledWins += Math.round(
                extraReport.winRateRandom * extraReport.randomCount
              );
              pooledCount += extraReport.randomCount;
              seedsUsed += 1;
              completedBaseUnits += EXTRA_SEED_UNITS;
              send({
                type: 'progress',
                runId,
                completedUnits: completedBaseUnits,
                totalUnits,
                levelId,
                difficulty,
                readingAccuracy,
                phase: 'sim',
              });
            }
            curRate = pooledCount > 0 ? pooledWins / pooledCount : 0;
            curBar = computeAnyPlanErrorBarPts(curRate, pooledCount);
          };

          if (isBandEdgeInsideErrorBar(levelId, difficulty, curRate, curBar)) {
            runExtraSeedBatch([1000, 2000, 3000]);
            if (isBandEdgeInsideErrorBar(levelId, difficulty, curRate, curBar)) {
              runExtraSeedBatch([4000, 5000, 6000, 7000]);
            }
          }

          cell.anyPlanWinRate = curRate;
          cell.anyPlanErrorBarPts = curBar;
          cell.anyPlanSeedsUsed = seedsUsed;
          cell.anyPlanSampleCount = pooledCount;
          if (isRamp) {
            const pooledCls = classifyAnyPlanWinRate(levelId, difficulty, curRate);
            cell.anyPlanTargetPct = pooledCls.targetPct;
            cell.anyPlanStatus = pooledCls.status;
            cell.anyPlanLabel = pooledCls.label;
          }
        }

        if (!levelResult.cells[difficulty]) {
          levelResult.cells[difficulty] = {};
        }
        levelResult.cells[difficulty]![readingAccuracy] = cell;

        send({ type: 'cell', runId, cell });
      }
    }

    // Optional tap-reader target row (same cell seeds, no extra seeds, no grades, no suggestions)
    let tapRow: Partial<Record<DifficultyId, TapRowCellResult>> | undefined;
    if (includeTapRows) {
      tapRow = {};
      for (let di = 0; di < DIFFICULTY_ORDER.length; di++) {
        const difficulty = DIFFICULTY_ORDER[di];
        const readingAccuracy = TARGET_ACCURACY_BY_DIFF[difficulty];
        const ai = LAB_ACCURACIES.indexOf(readingAccuracy);
        const cellSeed = getLabCellSeed(seed, levelId, di, ai);

        send({
          type: 'progress',
          runId,
          completedUnits: completedBaseUnits,
          totalUnits,
          levelId,
          difficulty,
          readingAccuracy,
          phase: 'tap',
        });

        const tapReport = runBalanceBot({
          levelId,
          difficulty,
          readingAccuracy,
          randomPlans: MAIN_RANDOM_PLANS,
          topK: MAIN_TOP_K,
          refineRounds: 0,
          mutationsPerPlan: MAIN_MUTATIONS_PER_PLAN,
          wordRollSeeds: 1,
          useHeroPowers: true,
          readMode: 'tap',
          seed: cellSeed,
          dials: dialsByDifficulty?.[difficulty],
          robotMode,
          startPlans: robotMode === 'mr_scott' ? testPlanStarts(levelId, difficulty) : undefined,
          onProgress: (completedPlans, totalPlans) => {
            const clamped = Math.min(
              TAP_UNITS_PER_CELL,
              Math.round(
                (completedPlans / Math.max(1, totalPlans)) * TAP_UNITS_PER_CELL
              )
            );
            send({
              type: 'progress',
              runId,
              completedUnits: completedBaseUnits + clamped,
              totalUnits,
              levelId,
              difficulty,
              readingAccuracy,
              phase: 'tap',
            });
          },
        });

        completedBaseUnits += TAP_UNITS_PER_CELL;
        send({
          type: 'progress',
          runId,
          completedUnits: completedBaseUnits,
          totalUnits,
          levelId,
          difficulty,
          readingAccuracy,
          phase: 'tap',
        });

        const tapCell: TapRowCellResult = {
          levelId,
          difficulty,
          readingAccuracy,
          anyPlanWinRate: tapReport.winRateRandom,
          anyPlanErrorBarPts: computeAnyPlanErrorBarPts(
            tapReport.winRateRandom,
            tapReport.randomCount
          ),
          randomCount: tapReport.randomCount,
        };
        tapRow[difficulty] = tapCell;
        levelResult.tapRow = { ...tapRow };
        send({ type: 'tap_cell', runId, tapCell });
      }
    }

    // Probe bounded suggestions (startCrystals 1x..2x, balance 0.10..1.20) from first seed only
    const redCells = firstSeedTargetCells.filter((c) =>
      isRamp
        ? c.anyPlanStatus === 'red' || c.winRate < 0.9 - 0.0001
        : c.targetStatus === 'red'
    );
    const suggestions: RedCellSuggestion[] = [];
    let recommendedStartCrystals: number | undefined;
    let recommendedBalance: Record<DifficultyId, number> | undefined;

    if (redCells.length > 0) {
      send({ type: 'level_probing', runId, levelId });
      send({
        type: 'progress',
        runId,
        completedUnits: completedBaseUnits,
        totalUnits,
        levelId,
        phase: 'suggest',
      });

      const nextBalance: Record<DifficultyId, number> = {
        easy: clampBalance(level.balance?.easy ?? 1.0),
        normal: clampBalance(level.balance?.normal ?? 1.0),
        hard: clampBalance(level.balance?.hard ?? 1.0),
        expert: clampBalance(level.balance?.expert ?? 1.0),
      };

      for (let ri = 0; ri < redCells.length; ri++) {
        const redCell = redCells[ri];
        send({
          type: 'progress',
          runId,
          completedUnits: completedBaseUnits,
          totalUnits,
          levelId,
          difficulty: redCell.difficulty,
          readingAccuracy: redCell.readingAccuracy,
          phase: 'suggest',
        });

        const suggestion = probeSuggestionForRedCell(
          level,
          redCell,
          seed + levelOrderIdx * 2003 + ri * 311,
          activeTargets,
          robotMode,
          gradeMode,
          activeExpertCeiling,
          dialsByDifficulty?.[redCell.difficulty]
        );
        suggestions.push(suggestion);
        if (!suggestion.needsWaveRedesign) {
          nextBalance[redCell.difficulty] = suggestion.suggestedBalanceScale;
        }
      }

      const solvable = suggestions.filter((s) => !s.needsWaveRedesign);
      if (solvable.length > 0) {
        recommendedStartCrystals = Math.max(
          level.startCrystals,
          ...solvable.map((s) => s.suggestedStartCrystals)
        );
        recommendedBalance = nextBalance;
      }
    }

    levelResult.tapRow = tapRow;
    levelResult.suggestions = suggestions;
    levelResult.recommendedStartCrystals = recommendedStartCrystals;
    levelResult.recommendedBalance = recommendedBalance;
    levelResult.completed = true;
    resultsByLevel[levelId] = levelResult;

    send({
      type: 'level_done',
      runId,
      levelId,
      tapRow,
      suggestions,
      recommendedStartCrystals,
      recommendedBalance,
    });
  }

  const elapsedMs = Math.round(performance.now() - startedAt);
  send({
    type: 'done',
    runId,
    elapsedMs,
  });

  return {
    targets: activeTargets,
    resultsByLevel,
    elapsedMs,
  };
}

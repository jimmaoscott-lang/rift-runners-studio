// Extra target-cell checks for Balance Lab v2 (S-80).
// Runs fresh-roll evaluations for the best plan and 90th-percentile first try,
// break-even health search, Anchor loss per wave, kill crystal share, unspent crystals,
// and random-plan waves-to-finish counts. Report lines only; never alters bot search RNG.

import { DifficultyId, LevelConfig } from '../data/level1';
import { BotSearchReport, EvaluatedPlan } from './bot';
import { FreshRollPlanStats, LostWaveCount, TargetCellExtras } from './labTypes';
import { ReadingAccuracy, SimDials, SimResult, simulateBattle } from './sim';

export const FRESH_ROLL_COUNT = 20;
export const BREAK_EVEN_ROLL_COUNT = 8;
export const BREAK_EVEN_BISECT_ITERS = 7;
export const EXTRAS_UNITS_PER_TARGET_CELL =
  FRESH_ROLL_COUNT * 2 + BREAK_EVEN_ROLL_COUNT * (2 + BREAK_EVEN_BISECT_ITERS);

export function getFreshRollSeeds(cellSeed: number): number[] {
  return Array.from(
    { length: FRESH_ROLL_COUNT },
    (_, i) => ((cellSeed * 40503 + (i + 1) * 2654435761 + 12345) >>> 0) || (i + 99)
  );
}

function sortLostByWave(counts: Map<string, number>): LostWaveCount[] {
  return Array.from(counts.entries())
    .sort(([a], [b]) => {
      if (a === 'Final' && b === 'Final') return 0;
      if (a === 'Final') return 1;
      if (b === 'Final') return -1;
      return Number(a) - Number(b);
    })
    .map(([waveLabel, count]) => ({ waveLabel, count }));
}

function summarizeFreshRuns(
  ep: EvaluatedPlan,
  results: SimResult[],
  maxAnchor: number
): FreshRollPlanStats {
  const n = Math.max(1, results.length);
  let wins = 0;
  let anchorSum = 0;
  let finalCrystalsSum = 0;
  let totalWavesSum = 0;
  let maxWaveNum = 0;
  const lostCounts = new Map<string, number>();

  for (const r of results) {
    if (r.win) {
      wins += 1;
    } else {
      const lastWave = r.waves[r.waves.length - 1];
      const waveLabel = lastWave
        ? lastWave.isFinalWave
          ? 'Final'
          : String(lastWave.wave)
        : '1';
      lostCounts.set(waveLabel, (lostCounts.get(waveLabel) || 0) + 1);
    }

    anchorSum += r.finalAnchor;
    finalCrystalsSum += r.finalCrystals;
    totalWavesSum += r.totalWavesRun;

    for (const ws of r.waves) {
      if (ws.wave > maxWaveNum) maxWaveNum = ws.wave;
    }
  }

  const anchorLostSums = new Array<number>(maxWaveNum).fill(0);
  for (const r of results) {
    for (const ws of r.waves) {
      const idx = ws.wave - 1;
      if (idx >= 0 && idx < maxWaveNum) {
        anchorLostSums[idx] += ws.anchorLost;
      }
    }
  }

  return {
    winRate: wins / n,
    anchorPct: maxAnchor > 0 ? anchorSum / n / maxAnchor : 0,
    anchorLostByWave: anchorLostSums.map((s) => s / n),
    lostCount: results.length - wins,
    lostByWave: sortLostByWave(lostCounts),
    avgFinalCrystals: finalCrystalsSum / n,
    avgTotalWavesRun: totalWavesSum / n,
    towerCount: ep.plan.length,
  };
}

export function computeTargetCellExtras(
  level: LevelConfig,
  difficulty: DifficultyId,
  readingAccuracy: ReadingAccuracy,
  report: BotSearchReport,
  cellSeed: number,
  dials?: SimDials,
  onSimComplete?: () => void
): TargetCellExtras {
  const freshSeeds = getFreshRollSeeds(cellSeed);
  let simRuns = 0;

  const runFreshSim = (
    ep: EvaluatedPlan,
    simSeed: number,
    overrideBalanceScale?: number
  ): SimResult => {
    const res = simulateBattle({
      levelId: level.id,
      difficulty,
      towerPlan: ep.plan,
      readingAccuracy,
      dt: 0.05,
      seed: simSeed,
      readMode: 'speak',
      playBonusSurge: false,
      maxWaves: 25,
      strictBuildOrder: false,
      validatePlacement: true,
      dials,
      overrideBalanceScale,
      useHeroPowers: true,
      buyDuringWaves: true,
      spendLeftoverCrystals: true,
      preservePlanOrder: true,
      saveHeroPowersForFinal: Boolean(ep.saveHeroPowers),
    });
    simRuns += 1;
    if (onSimComplete) onSimComplete();
    return res;
  };

  // b. Best plan on 20 fresh rolls
  const bestEp = report.optimal;
  const bestResults = freshSeeds.map((s) => runFreshSim(bestEp, s));
  const bestFresh = summarizeFreshRuns(bestEp, bestResults, level.anchor);

  // c. Good first try (90th percentile of random plans) on the same 20 fresh rolls
  const randomPlans = report.randomPlansEvaluated;
  const sortedRandomAsc = [...randomPlans].sort((a, b) => a.score - b.score);
  const p90Idx =
    sortedRandomAsc.length > 0
      ? Math.floor(0.9 * (sortedRandomAsc.length - 1))
      : 0;
  const goodFirstTryEp = sortedRandomAsc[p90Idx] ?? bestEp;
  const goodFirstTryResults = freshSeeds.map((s) => runFreshSim(goodFirstTryEp, s));
  const goodFirstTryFresh = summarizeFreshRuns(
    goodFirstTryEp,
    goodFirstTryResults,
    level.anchor
  );

  // d. Kill share for the best plan across its 20 fresh rolls
  let killsPart = 0;
  let readingPart = 0;
  for (const r of bestResults) {
    for (const ws of r.waves) {
      killsPart += ws.crystalsFromKills + ws.crystalsFromWaveBonus;
      readingPart += ws.crystalsFromReading + ws.crystalsFromLocks;
    }
  }
  const totalIncome = killsPart + readingPart;
  const killSharePct = totalIncome > 0 ? Math.round((killsPart / totalIncome) * 100) : 0;

  // e. Break-even health for the best plan (first 8 fresh rolls, overrideBalanceScale)
  const baseBalance = level.balance?.[difficulty] ?? 1.0;
  const breakEvenSeeds = freshSeeds.slice(0, BREAK_EVEN_ROLL_COUNT);
  const countWinsAtScale = (scale: number): number => {
    let wins = 0;
    for (const s of breakEvenSeeds) {
      if (runFreshSim(bestEp, s, scale).win) wins += 1;
    }
    return wins;
  };

  let lo = 0.5 * baseBalance;
  let hi = 3 * baseBalance;
  let breakEvenHealthLabel: string;
  let breakEvenHealthRatio: number | null = null;

  if (countWinsAtScale(lo) < 4) {
    breakEvenHealthLabel = 'under 0.50x';
  } else if (countWinsAtScale(hi) >= 4) {
    breakEvenHealthLabel = 'over 3.00x';
  } else {
    for (let iter = 0; iter < BREAK_EVEN_BISECT_ITERS; iter++) {
      const mid = (lo + hi) / 2;
      if (countWinsAtScale(mid) >= 4) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    breakEvenHealthRatio = (lo + hi) / 2 / baseBalance;
    breakEvenHealthLabel = `${breakEvenHealthRatio.toFixed(2)}x`;
  }

  // f. Waves needed to finish from stored random-plan results
  let randomWonCount = 0;
  let randomWonWavesSum = 0;
  let randomMaxWavesToWin: number | null = null;
  let randomNeverFinishedCount = 0;

  for (const ep of randomPlans) {
    if (ep.result.win) {
      randomWonCount += 1;
      randomWonWavesSum += ep.result.totalWavesRun;
      if (
        randomMaxWavesToWin === null ||
        ep.result.totalWavesRun > randomMaxWavesToWin
      ) {
        randomMaxWavesToWin = ep.result.totalWavesRun;
      }
    }
    if (
      ep.result.outcome === 'max_waves' ||
      ep.result.outcome === 'wave_timeout'
    ) {
      randomNeverFinishedCount += 1;
    }
  }

  const randomAvgWavesToWin =
    randomWonCount > 0 ? randomWonWavesSum / randomWonCount : null;

  return {
    freshRollCount: FRESH_ROLL_COUNT,
    bestFresh,
    goodFirstTryFresh,
    killSharePct,
    breakEvenHealthLabel,
    breakEvenHealthRatio,
    randomWonCount,
    randomTotalCount: randomPlans.length,
    randomAvgWavesToWin,
    randomMaxWavesToWin,
    randomNeverFinishedCount,
    simRuns,
  };
}

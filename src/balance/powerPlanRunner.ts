// Builder-only Power Plan runner for World 4 stand-in levels (S-96).
// Runs the Balance Lab robot on W4-L1 through W4-L5 across 4 seeds, supports
// leave-one-out checks (no newest tower, no Rail Turret, no Flamethrower),
// runs Tune to ramp (matching rerun.py, up to 6 tries), and replays each
// seed's best plan to build the S-90-style combat report.
// Never imported by gameplay files; stays strictly inside the lazy Lab chunk.

import {
  CREATURES,
  DEFENDERS,
  DefenderType,
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  DifficultyId,
  LevelConfig,
  LevelId,
} from '../data/level1';
import { BotPowerPlanContext, runBalanceBot } from './bot';
import {
  MAIN_MUTATIONS_PER_PLAN,
  MAIN_RANDOM_PLANS,
  MAIN_REFINE_ROUNDS,
  MAIN_TOP_K,
} from './labRunner';
import {
  classifyRampTargetCell,
  getRampTarget,
  LAB_ACCURACIES,
  LAB_ROBOT_VERSION,
  LAB_WORD_ROLL_SEEDS,
  statusGradeLetter,
  TARGET_ACCURACY_BY_DIFF,
  TargetStatus,
} from './labTypes';
import { PLANNED_CREATURES } from './planned/plannedCreatures';
import {
  buildPowerPlanDefenders,
  PLANNED_DEFAULT_BALANCE,
  PLANNED_LEVEL_ORDER,
  PLANNED_LEVELS,
  PLANNED_W5_TO_W8_ORDER,
  PlannedLevelId,
} from './planned/plannedLevels';
import {
  SimExtraCreatureDef,
  SimExtraDefenderDef,
  simulateBattle,
  TowerPlanItem,
} from './sim';
import { testPlanStarts } from './testPlans';

export const POWER_PLAN_ALARM_SEEDS: readonly number[] = [
  101, 202, 303, 404, 505, 606, 707, 808,
];
/** Seeds for Tune to ramp. Fix round 3: the same 8 seeds as the alarm runs (was 4: 101, 202, 303, 404). */
export const POWER_PLAN_SEEDS: readonly number[] = POWER_PLAN_ALARM_SEEDS;
export const POWER_PLAN_TUNE_MAX_TRIES = 6;
/** Fix round 3: a try ends the tune early only when it lands this close to the ramp target (was 5). */
export const POWER_PLAN_TUNE_STOP_WITHIN = 2.5;
export const POWER_PLAN_BATCH_DIFFS: readonly DifficultyId[] = ['hard', 'expert'];
export const POWER_PLAN_BATCH_MODES: readonly PowerPlanMode[] = [
  'tune',
  'no_newest',
  'no_rail',
  'no_flame',
  'control',
];

export interface PowerPlanBatchStep {
  key: string;
  levelId: PlannedLevelId;
  difficulty: DifficultyId;
  mode: PowerPlanMode;
}

export function makePowerPlanBatchStepKey(
  levelId: PlannedLevelId,
  difficulty: DifficultyId,
  mode: PowerPlanMode
): string {
  return `${levelId}:${difficulty}:${mode}`;
}

export function buildW5ToW8BatchSteps(): PowerPlanBatchStep[] {
  const steps: PowerPlanBatchStep[] = [];
  for (const levelId of PLANNED_W5_TO_W8_ORDER) {
    for (const difficulty of POWER_PLAN_BATCH_DIFFS) {
      for (const mode of POWER_PLAN_BATCH_MODES) {
        steps.push({
          key: makePowerPlanBatchStepKey(levelId, difficulty, mode),
          levelId,
          difficulty,
          mode,
        });
      }
    }
  }
  return steps;
}

export type PowerPlanMode =
  | 'all'
  | 'no_newest'
  | 'no_rail'
  | 'no_flame'
  | 'control'
  | 'tune';

export interface PowerPlanRunConfig {
  levelId: PlannedLevelId;
  difficulty: DifficultyId;
  balanceScale: number;
  mode: PowerPlanMode;
  seeds?: number[];
}

export interface PowerPlanSeedSummary {
  baseSeed: number;
  cellSeed: number;
  anyPlanWinRate: number;
  bestWinRate: number;
  bestAnchorPct: number;
  goodWinRate: number;
  goodAnchorPct: number;
  labWinRate: number;
  labAnchorPct: number;
  planSummary: string;
  towerCount: number;
  mostLeakedCreature?: string;
}

export interface PowerPlanWeaponRow {
  weaponId: string;
  name: string;
  trackingKind: 'kills' | 'slowed' | 'held';
  trackingLabel: 'Kills' | 'Slow' | 'Stop';
  /** Average kills / slowed / held per battle across replayed best-plan sims. */
  avgCount: number;
  /** Share of total damage dealt across all replayed best-plan sims (0..100). */
  damageSharePct: number;
  /** Average damage dealt per battle. */
  avgDamage: number;
  /** Average crystals spent on this weapon per battle (0 for hero powers). */
  avgCrystalsSpent: number;
  /** Damage per crystal spent (null when crystalsSpent === 0). */
  damagePerCrystal: number | null;
  /** Trail positions (0..1) where this weapon was placed in the best plan. */
  trailPositions: number[];
  /** Average trail position (0..1), null if not placed on the field. */
  avgTrailPos: number | null;
  /** How many of the replayed seed plans included this weapon. */
  usedInSeeds: number;
}

export interface PowerPlanLeakRow {
  creatureId: string;
  name: string;
  /** Average count that reached the Anchor per battle across replayed best-plan sims. */
  avgLeaked: number;
  /** Total count leaked across all replayed sims. */
  totalLeaked: number;
}

export interface PowerPlanCombatSummary {
  replayedSims: number;
  totalAvgDamage: number;
  weapons: PowerPlanWeaponRow[];
  leaked: PowerPlanLeakRow[];
}

export interface PowerPlanTuneStep {
  tryIndex: number;
  balanceScale: number;
  labWinPct: number;
  labAnchorPct: number;
  anyPlanPct: number;
  rampTargetPct: number;
  chosen?: boolean;
}

export interface PowerPlanRunResult {
  id: string;
  createdAt: string;
  levelId: PlannedLevelId;
  levelName: string;
  borrowedMapLabel: string;
  newestTowerId: string;
  newestTowerName: string;
  difficulty: DifficultyId;
  mode: PowerPlanMode;
  modeLabel: string;
  excludedTypes: string[];
  /** Starting health scale requested by user. */
  requestedBalanceScale: number;
  /** Final health scale (equals requestedBalanceScale except in tune mode). */
  balanceScale: number;
  seeds: number[];
  rampTargetPct: number;
  rampStatus: TargetStatus;
  rampLabel: string;
  anyPlanWinRate: number;
  bestWinRate: number;
  bestAnchorPct: number;
  goodWinRate: number;
  goodAnchorPct: number;
  labWinRate: number;
  labAnchorPct: number;
  seedSummaries: PowerPlanSeedSummary[];
  combatSummary: PowerPlanCombatSummary;
  tuneHistory?: PowerPlanTuneStep[];
  elapsedMs: number;
}

export interface PowerPlanProgressInfo {
  completedUnits: number;
  totalUnits: number;
  label: string;
}

export interface RunPowerPlanOptions {
  config: PowerPlanRunConfig;
  onProgress?: (info: PowerPlanProgressInfo) => void;
}

export function getPowerPlanCellSeed(
  baseSeed: number,
  levelId: PlannedLevelId,
  diffIdx: number,
  accIdx: number
): number {
  const levelOrderIdx = Math.max(0, PLANNED_LEVEL_ORDER.indexOf(levelId));
  return baseSeed + levelOrderIdx * 1009 + diffIdx * 131 + accIdx * 17;
}

export function getPowerPlanDefenderName(
  id: string,
  extraDefs?: Record<string, SimExtraDefenderDef>
): string {
  if (id === 'meteor') return 'Ember Rain';
  const extra = extraDefs?.[id];
  if (extra) return extra.name;
  const built = (DEFENDERS as Record<string, { name: string }>)[id];
  if (built) return built.name;
  return id;
}

export function getPowerPlanCreatureName(
  id: string,
  extraCreatures?: Record<string, SimExtraCreatureDef>
): string {
  const extra = extraCreatures?.[id];
  if (extra) return extra.name;
  const built = (CREATURES as Record<string, { name: string }>)[id];
  if (built) return built.name;
  return id;
}

function getWeaponTrackingInfo(
  weaponId: string,
  extraDefs: Record<string, SimExtraDefenderDef>
): { kind: 'kills' | 'slowed' | 'held'; label: 'Kills' | 'Slow' | 'Stop' } {
  const def =
    extraDefs[weaponId] ??
    (DEFENDERS as Record<string, SimExtraDefenderDef | undefined>)[weaponId];
  const lvl1 = def?.levels?.[0];
  if (lvl1 && (lvl1.hold ?? 0) > 0) {
    return { kind: 'held', label: 'Stop' };
  }
  if (lvl1 && (lvl1.slow ?? 0) > 0) {
    return { kind: 'slowed', label: 'Slow' };
  }
  return { kind: 'kills', label: 'Kills' };
}

function formatPlanCompact(plan: TowerPlanItem[]): string {
  const counts: Record<string, number> = {};
  for (const item of plan) {
    const t = String(item.type);
    const spec = (item.upgrades || []).find((u) => u.spec)?.spec;
    const key =
      (t === 'net' || t === 'tesla' || t === 'harpoon') && spec
        ? `${t}.${spec}:`
        : t;
    counts[key] = (counts[key] || 0) + 1;
  }
  return Object.entries(counts)
    .map(([k, v]) => `${k}${v}`)
    .join(' ');
}

export function getPowerPlanModeLabel(
  mode: PowerPlanMode,
  newestTowerName: string
): string {
  if (mode === 'all') return 'All towers';
  if (mode === 'no_newest') return `Without ${newestTowerName}`;
  if (mode === 'no_rail') return 'Without Rail Turret';
  if (mode === 'no_flame') return 'Without Flamethrower';
  if (mode === 'control') return 'Control: without Archer';
  return 'Tune to ramp';
}

export function getExcludedTypesForMode(
  levelId: PlannedLevelId,
  mode: PowerPlanMode
): string[] {
  if (mode === 'no_newest') return [PLANNED_LEVELS[levelId].newestTower];
  if (mode === 'no_rail') return ['rail'];
  if (mode === 'no_flame') return ['flame'];
  if (mode === 'control') return ['archer'];
  return [];
}

function buildContext(
  levelId: PlannedLevelId,
  excludedTypes: string[]
): {
  ctx: BotPowerPlanContext;
  extraDefenders: Record<string, SimExtraDefenderDef>;
  extraCreatures: Record<string, SimExtraCreatureDef>;
} {
  const baseLevel = PLANNED_LEVELS[levelId];
  const extraDefenders = buildPowerPlanDefenders(true);
  const extraCreatures = PLANNED_CREATURES as Record<string, SimExtraCreatureDef>;
  const filteredDefenders =
    excludedTypes.length > 0
      ? baseLevel.defenders.filter((d) => !excludedTypes.includes(String(d)))
      : [...baseLevel.defenders];

  const levelCopy = {
    ...baseLevel,
    defenders: filteredDefenders as DefenderType[],
  };

  return {
    ctx: {
      level: levelCopy as unknown as LevelConfig,
      extraDefenders,
      extraCreatures,
      powerPlanRules: true,
    },
    extraDefenders,
    extraCreatures,
  };
}

interface SinglePassEvaluation {
  balanceScale: number;
  anyPlanWinRate: number;
  bestWinRate: number;
  bestAnchorPct: number;
  goodWinRate: number;
  goodAnchorPct: number;
  labWinRate: number;
  labAnchorPct: number;
  seedSummaries: PowerPlanSeedSummary[];
  combatSummary: PowerPlanCombatSummary;
}

export interface PowerPlanSeedJob {
  levelId: PlannedLevelId;
  difficulty: DifficultyId;
  balanceScale: number;
  excludedTypes: string[];
}

export interface PowerPlanSeedPart {
  bot: {
    winRateRandom: number;
    optimalWinRate: number;
    optimalAnchorPct: number;
    goodWinRate: number;
    goodAnchorPct: number;
    balanceTarget: { winRate: number; anchorPct: number };
    optimal: { plan: TowerPlanItem[]; saveHeroPowers?: boolean };
    mostLeakedCreature?: { name: string };
  };
  replays: Array<{ combatReport: any }>;
}

export function computePowerPlanSeedPart(
  job: PowerPlanSeedJob,
  baseSeed: number
): PowerPlanSeedPart {
  const { levelId, difficulty, balanceScale, excludedTypes } = job;
  const { ctx, extraDefenders, extraCreatures } = buildContext(levelId, excludedTypes);
  const acc = TARGET_ACCURACY_BY_DIFF[difficulty];
  const diffIdx = DIFFICULTY_ORDER.indexOf(difficulty);
  const accIdx = LAB_ACCURACIES.indexOf(acc);
  const startPlans = testPlanStarts(levelId as unknown as LevelId, difficulty, ctx);
  const cellSeed = getPowerPlanCellSeed(baseSeed, levelId, diffIdx, accIdx);

  const botResult = runBalanceBot({
    levelId: levelId as unknown as LevelId,
    difficulty,
    readingAccuracy: acc,
    randomPlans: MAIN_RANDOM_PLANS,
    topK: MAIN_TOP_K,
    refineRounds: MAIN_REFINE_ROUNDS,
    mutationsPerPlan: MAIN_MUTATIONS_PER_PLAN,
    wordRollSeeds: LAB_WORD_ROLL_SEEDS,
    useHeroPowers: true,
    seed: cellSeed,
    robotMode: 'mr_scott',
    startPlans,
    overrideBalanceScale: balanceScale,
    powerPlanCtx: ctx,
  });

  // Replay this seed's best plan on its exact 5 word-roll seeds for combat stats
  const simSeeds = Array.from(
    { length: LAB_WORD_ROLL_SEEDS },
    (_, idx) => (((cellSeed * 2654435761 + idx * 1013904223) >>> 0) || idx + 1)
  );
  const replays: Array<{ combatReport: any }> = [];

  for (const sSeed of simSeeds) {
    const simRes = simulateBattle({
      levelId: levelId as unknown as LevelId,
      difficulty,
      towerPlan: botResult.optimal.plan,
      readingAccuracy: acc,
      dt: 0.05,
      seed: sSeed,
      readMode: 'speak',
      playBonusSurge: false,
      maxWaves: 25,
      strictBuildOrder: false,
      validatePlacement: true,
      useHeroPowers: true,
      buyDuringWaves: true,
      spendLeftoverCrystals: true,
      preservePlanOrder: true,
      saveHeroPowersForFinal: Boolean(botResult.optimal.saveHeroPowers),
      overrideBalanceScale: balanceScale,
      extraLevel: ctx.level,
      extraDefenders,
      extraCreatures,
      powerPlanRules: true,
    });
    replays.push({ combatReport: simRes.combatReport });
  }

  return {
    bot: {
      winRateRandom: botResult.winRateRandom,
      optimalWinRate: botResult.optimalWinRate,
      optimalAnchorPct: botResult.optimalAnchorPct,
      goodWinRate: botResult.goodWinRate,
      goodAnchorPct: botResult.goodAnchorPct,
      balanceTarget: {
        winRate: botResult.balanceTarget.winRate,
        anchorPct: botResult.balanceTarget.anchorPct,
      },
      optimal: {
        plan: botResult.optimal.plan,
        saveHeroPowers: botResult.optimal.saveHeroPowers,
      },
      mostLeakedCreature: botResult.mostLeakedCreature
        ? { name: botResult.mostLeakedCreature.name }
        : undefined,
    },
    replays,
  };
}

function evaluateSinglePass(params: {
  levelId: PlannedLevelId;
  difficulty: DifficultyId;
  balanceScale: number;
  excludedTypes: string[];
  seeds: number[];
  parts: PowerPlanSeedPart[];
}): SinglePassEvaluation {
  const {
    levelId,
    difficulty,
    balanceScale,
    excludedTypes,
    seeds,
    parts,
  } = params;

  const { extraDefenders, extraCreatures } = buildContext(levelId, excludedTypes);
  const acc = TARGET_ACCURACY_BY_DIFF[difficulty];
  const diffIdx = DIFFICULTY_ORDER.indexOf(difficulty);
  const accIdx = LAB_ACCURACIES.indexOf(acc);

  let anySum = 0;
  let bwSum = 0;
  let baSum = 0;
  let gwSum = 0;
  let gaSum = 0;
  let lwSum = 0;
  let laSum = 0;

  const seedSummaries: PowerPlanSeedSummary[] = [];

  // Combat aggregation across replayed best plans (seeds.length * LAB_WORD_ROLL_SEEDS sims)
  let totalReplayedSims = 0;
  const totalKillsByWeapon: Record<string, number> = {};
  const totalSupportByWeapon: Record<string, number> = {};
  const totalDamageByWeapon: Record<string, number> = {};
  const totalCrystalsByWeapon: Record<string, number> = {};
  const allTrailPosByWeapon: Record<string, number[]> = {};
  const usedSeedsByWeapon: Record<string, number> = {};
  const totalLeakedByCreature: Record<string, number> = {};

  // Keep the highest-scoring seed's per-weapon trail positions as the primary display list
  let bestSeedScore = -Infinity;
  let bestSeedTrailPosByWeapon: Record<string, number[]> = {};

  for (let i = 0; i < seeds.length; i++) {
    const baseSeed = seeds[i];
    const cellSeed = getPowerPlanCellSeed(baseSeed, levelId, diffIdx, accIdx);
    const botResult = parts[i].bot;

    const vAny = botResult.winRateRandom;
    const vBw = botResult.optimalWinRate;
    const vBa = botResult.optimalAnchorPct;
    const vGw = botResult.goodWinRate;
    const vGa = botResult.goodAnchorPct;
    const vLw = botResult.balanceTarget.winRate;
    const vLa = botResult.balanceTarget.anchorPct;

    anySum += vAny / seeds.length;
    bwSum += vBw / seeds.length;
    baSum += vBa / seeds.length;
    gwSum += vGw / seeds.length;
    gaSum += vGa / seeds.length;
    lwSum += vLw / seeds.length;
    laSum += vLa / seeds.length;

    seedSummaries.push({
      baseSeed,
      cellSeed,
      anyPlanWinRate: vAny,
      bestWinRate: vBw,
      bestAnchorPct: vBa,
      goodWinRate: vGw,
      goodAnchorPct: vGa,
      labWinRate: vLw,
      labAnchorPct: vLa,
      planSummary: formatPlanCompact(botResult.optimal.plan),
      towerCount: botResult.optimal.plan.length,
      mostLeakedCreature: botResult.mostLeakedCreature?.name,
    });

    // Replay this seed's best plan on its exact 5 word-roll seeds for combat stats
    const simSeeds = Array.from(
      { length: LAB_WORD_ROLL_SEEDS },
      (_, idx) => (((cellSeed * 2654435761 + idx * 1013904223) >>> 0) || idx + 1)
    );
    const seedWeaponsSeen = new Set<string>();
    let firstReplayTrailPos: Record<string, number[]> | null = null;

    for (let ri = 0; ri < simSeeds.length; ri++) {
      const simRes = parts[i].replays[ri];

      totalReplayedSims += 1;
      const report = simRes.combatReport as ReturnType<typeof simulateBattle>['combatReport'];
      if (!report) continue;

      if (!firstReplayTrailPos) {
        firstReplayTrailPos = {};
        for (const [w, positions] of Object.entries(report.trailPositionsByWeapon)) {
          firstReplayTrailPos[w] = [...positions].sort((a, b) => a - b);
        }
      }

      for (const [w, cnt] of Object.entries(report.killsByWeapon)) {
        totalKillsByWeapon[w] = (totalKillsByWeapon[w] || 0) + cnt;
        if (cnt > 0) seedWeaponsSeen.add(w);
      }
      for (const [w, cnt] of Object.entries(report.supportByWeapon)) {
        totalSupportByWeapon[w] = (totalSupportByWeapon[w] || 0) + cnt;
        if (cnt > 0) seedWeaponsSeen.add(w);
      }
      for (const [w, dmg] of Object.entries(report.damageByWeapon)) {
        totalDamageByWeapon[w] = (totalDamageByWeapon[w] || 0) + dmg;
        if (dmg > 0) seedWeaponsSeen.add(w);
      }
      for (const [w, cr] of Object.entries(report.crystalsSpentByWeapon)) {
        totalCrystalsByWeapon[w] = (totalCrystalsByWeapon[w] || 0) + cr;
        if (cr > 0) seedWeaponsSeen.add(w);
      }
      for (const [w, positions] of Object.entries(report.trailPositionsByWeapon)) {
        if (!allTrailPosByWeapon[w]) allTrailPosByWeapon[w] = [];
        allTrailPosByWeapon[w].push(...positions);
        if (positions.length > 0) seedWeaponsSeen.add(w);
      }
      for (const [cId, cnt] of Object.entries(report.leakedByCreature)) {
        if (cnt > 0) {
          totalLeakedByCreature[cId] = (totalLeakedByCreature[cId] || 0) + cnt;
        }
      }
    }

    for (const w of seedWeaponsSeen) {
      usedSeedsByWeapon[w] = (usedSeedsByWeapon[w] || 0) + 1;
    }

    const seedScore = vBw * 10 + vBa;
    if (seedScore > bestSeedScore && firstReplayTrailPos) {
      bestSeedScore = seedScore;
      bestSeedTrailPosByWeapon = firstReplayTrailPos;
    }
  }

  const denom = Math.max(1, totalReplayedSims);
  const totalAllDamage = Object.values(totalDamageByWeapon).reduce((a, b) => a + b, 0);

  const weaponIds = Array.from(
    new Set([
      ...Object.keys(totalKillsByWeapon),
      ...Object.keys(totalSupportByWeapon),
      ...Object.keys(totalDamageByWeapon),
      ...Object.keys(totalCrystalsByWeapon),
      ...Object.keys(allTrailPosByWeapon),
    ])
  );

  const weapons: PowerPlanWeaponRow[] = weaponIds
    .map((weaponId) => {
      const tracking = getWeaponTrackingInfo(weaponId, extraDefenders);
      const rawCount =
        tracking.kind === 'kills'
          ? totalKillsByWeapon[weaponId] || 0
          : totalSupportByWeapon[weaponId] || 0;
      const totalDmg = totalDamageByWeapon[weaponId] || 0;
      const totalCrystals = totalCrystalsByWeapon[weaponId] || 0;
      const damageSharePct = totalAllDamage > 0 ? (totalDmg / totalAllDamage) * 100 : 0;
      const damagePerCrystal = totalCrystals > 0 ? totalDmg / totalCrystals : null;

      const allPos = allTrailPosByWeapon[weaponId] || [];
      const avgTrailPos =
        allPos.length > 0
          ? allPos.reduce((a, b) => a + b, 0) / allPos.length
          : null;

      // Prefer the best seed's exact placed positions; fall back to deduped sorted samples across seeds
      let displayPositions = bestSeedTrailPosByWeapon[weaponId];
      if (!displayPositions || displayPositions.length === 0) {
        if (allPos.length > 0) {
          const roundedUnique = Array.from(
            new Set(allPos.map((p) => Number(p.toFixed(2))))
          ).sort((a, b) => a - b);
          displayPositions = roundedUnique.slice(0, 6);
        } else {
          displayPositions = [];
        }
      }

      return {
        weaponId,
        name: getPowerPlanDefenderName(weaponId, extraDefenders),
        trackingKind: tracking.kind,
        trackingLabel: tracking.label,
        avgCount: rawCount / denom,
        damageSharePct,
        avgDamage: totalDmg / denom,
        avgCrystalsSpent: totalCrystals / denom,
        damagePerCrystal,
        trailPositions: displayPositions,
        avgTrailPos,
        usedInSeeds: usedSeedsByWeapon[weaponId] || 0,
      };
    })
    .filter(
      (row) =>
        row.avgDamage > 0 ||
        row.avgCount > 0 ||
        row.avgCrystalsSpent > 0 ||
        row.trailPositions.length > 0
    )
    .sort((a, b) => {
      const dmgDiff = b.damageSharePct - a.damageSharePct;
      if (Math.abs(dmgDiff) > 1e-6) return dmgDiff;
      return b.avgCount - a.avgCount;
    });

  const leaked: PowerPlanLeakRow[] = Object.entries(totalLeakedByCreature)
    .filter(([, total]) => total > 0)
    .map(([creatureId, totalLeaked]) => ({
      creatureId,
      name: getPowerPlanCreatureName(creatureId, extraCreatures),
      avgLeaked: totalLeaked / denom,
      totalLeaked,
    }))
    .sort((a, b) => b.totalLeaked - a.totalLeaked);

  return {
    balanceScale,
    anyPlanWinRate: anySum,
    bestWinRate: bwSum,
    bestAnchorPct: baSum,
    goodWinRate: gwSum,
    goodAnchorPct: gaSum,
    labWinRate: lwSum,
    labAnchorPct: laSum,
    seedSummaries,
    combatSummary: {
      replayedSims: totalReplayedSims,
      totalAvgDamage: totalAllDamage / denom,
      weapons,
      leaked,
    },
  };
}

function tuneScore(labWinPct: number, labAnchorPct: number): number {
  return labWinPct >= 90 ? labAnchorPct : Math.min(labAnchorPct, labWinPct - 40);
}

export type SeedPartsFn = (
  job: PowerPlanSeedJob,
  seeds: number[],
  onSeedDone: () => void
) => Promise<PowerPlanSeedPart[]>;

async function computePartsHere(
  job: PowerPlanSeedJob,
  seeds: number[],
  onSeedDone: () => void
): Promise<PowerPlanSeedPart[]> {
  const parts: PowerPlanSeedPart[] = [];
  for (const baseSeed of seeds) {
    parts.push(computePowerPlanSeedPart(job, baseSeed));
    onSeedDone();
  }
  return parts;
}

export async function runPowerPlan(
  options: RunPowerPlanOptions,
  getParts: SeedPartsFn = computePartsHere
): Promise<PowerPlanRunResult> {
  const { config, onProgress } = options;
  const startedAt = performance.now();

  const level = PLANNED_LEVELS[config.levelId];
  const extraDefenders = buildPowerPlanDefenders(true);
  const newestTowerId = level.newestTower;
  const newestTowerName = getPowerPlanDefenderName(newestTowerId, extraDefenders);
  const seeds =
    config.seeds && config.seeds.length > 0
      ? [...config.seeds]
      : config.mode === 'tune'
        ? [...POWER_PLAN_SEEDS]
        : [...POWER_PLAN_ALARM_SEEDS];
  const requestedBalanceScale = Number(
    (
      Number.isFinite(config.balanceScale) && config.balanceScale > 0
        ? config.balanceScale
        : PLANNED_DEFAULT_BALANCE[config.levelId][config.difficulty]
    ).toFixed(3)
  );
  const rampTargetPct = getRampTarget(
    config.levelId as unknown as LevelId,
    config.difficulty
  );

  let chosenPass: SinglePassEvaluation;
  let tuneHistory: PowerPlanTuneStep[] | undefined;
  const excludedTypes = getExcludedTypesForMode(config.levelId, config.mode);
  let finishedSeeds = 0;

  if (config.mode === 'tune') {
    const totalUnits = POWER_PLAN_TUNE_MAX_TRIES * seeds.length;
    let b = requestedBalanceScale;
    let lo: [number, number] | null = null;
    let hi: [number, number] | null = null;

    const tries: Array<{
      step: PowerPlanTuneStep;
      pass: SinglePassEvaluation;
    }> = [];

    for (let it = 0; it < POWER_PLAN_TUNE_MAX_TRIES; it++) {
      const roundedB = Number(Math.max(0.05, Math.min(2.0, b)).toFixed(3));
      const tryPrefix = `Try ${it + 1}/${POWER_PLAN_TUNE_MAX_TRIES} (health ${roundedB.toFixed(3)}) · `;
      let tryDone = 0;
      const parts = await getParts(
        {
          levelId: config.levelId,
          difficulty: config.difficulty,
          balanceScale: roundedB,
          excludedTypes: [],
        },
        seeds,
        () => {
          finishedSeeds += 1;
          tryDone += 1;
          onProgress?.({
            completedUnits: finishedSeeds,
            totalUnits,
            label: `${tryPrefix}${tryDone}/${seeds.length} seeds done`,
          });
        }
      );
      const pass = evaluateSinglePass({
        levelId: config.levelId,
        difficulty: config.difficulty,
        balanceScale: roundedB,
        excludedTypes: [],
        seeds,
        parts,
      });

      const lw = Math.round(pass.labWinRate * 100);
      const la = Math.round(pass.labAnchorPct * 100);
      const anyPct = Math.round(pass.anyPlanWinRate * 100);
      const s = tuneScore(lw, la);

      tries.push({
        step: {
          tryIndex: it + 1,
          balanceScale: roundedB,
          labWinPct: lw,
          labAnchorPct: la,
          anyPlanPct: anyPct,
          rampTargetPct,
        },
        pass,
      });

      if (Math.abs(s - rampTargetPct) <= POWER_PLAN_TUNE_STOP_WITHIN && lw >= 90) {
        break;
      }

      if (s > rampTargetPct) {
        lo = [roundedB, s];
      } else {
        hi = [roundedB, s];
      }

      if (lo && hi) {
        const [b1, s1] = lo;
        const [b2, s2] = hi;
        const f = (s1 - rampTargetPct) / Math.max(1e-6, s1 - s2);
        b = Math.exp(Math.log(b1) + f * (Math.log(b2) - Math.log(b1)));
        // Fix round 3: aim with a straight line (score against log health) fitted through every
        // try within 20 points of the target, so one noisy try cannot pull the next guess far off.
        const near = tries
          .map((t) => ({
            x: Math.log(t.step.balanceScale),
            y: tuneScore(t.step.labWinPct, t.step.labAnchorPct),
          }))
          .filter((p) => Math.abs(p.y - rampTargetPct) <= 20);
        if (near.length >= 3) {
          const mx = near.reduce((a, p) => a + p.x, 0) / near.length;
          const my = near.reduce((a, p) => a + p.y, 0) / near.length;
          let sxx = 0;
          let sxy = 0;
          for (const p of near) {
            sxx += (p.x - mx) * (p.x - mx);
            sxy += (p.x - mx) * (p.y - my);
          }
          const slope = sxx > 1e-12 ? sxy / sxx : 0;
          if (slope < 0) {
            b = Math.exp(mx + (rampTargetPct - my) / slope);
          }
        }
        // Stay strictly between the highest health that read too easy and the lowest that read too hard.
        let easyB = -Infinity;
        let hardB = Infinity;
        for (const t of tries) {
          const ts = tuneScore(t.step.labWinPct, t.step.labAnchorPct);
          if (ts > rampTargetPct) easyB = Math.max(easyB, t.step.balanceScale);
          else hardB = Math.min(hardB, t.step.balanceScale);
        }
        if (easyB < hardB) {
          const pad = (hardB - easyB) * 0.15;
          b = Math.min(hardB - pad, Math.max(easyB + pad, b));
        }
      } else if (lo) {
        b = roundedB * (s - rampTargetPct > 10 ? 1.18 : 1.08);
      } else {
        b = roundedB / (rampTargetPct - s > 25 ? 1.3 : 1.12);
      }
      const nextB = Number(Math.max(0.05, Math.min(2.0, b)).toFixed(3));
      if (tries.some((t) => t.step.balanceScale === nextB)) {
        break;
      }
    }

    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < tries.length; i++) {
      const st = tries[i].step;
      const dist = Math.abs(tuneScore(st.labWinPct, st.labAnchorPct) - rampTargetPct);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }

    tuneHistory = tries.map((t, idx) => ({
      ...t.step,
      chosen: idx === bestIdx,
    }));
    chosenPass = tries[bestIdx].pass;

    onProgress?.({
      completedUnits: totalUnits,
      totalUnits,
      label: `Done (best health ${chosenPass.balanceScale.toFixed(3)})`,
    });
  } else {
    const modeLabel = getPowerPlanModeLabel(config.mode, newestTowerName);
    const totalUnits = seeds.length;
    const labelPrefix = `${config.levelId.toUpperCase()} ${DIFFICULTIES[config.difficulty].label} · ${modeLabel} · `;
    let modeDone = 0;
    const parts = await getParts(
      {
        levelId: config.levelId,
        difficulty: config.difficulty,
        balanceScale: requestedBalanceScale,
        excludedTypes,
      },
      seeds,
      () => {
        finishedSeeds += 1;
        modeDone += 1;
        onProgress?.({
          completedUnits: finishedSeeds,
          totalUnits,
          label: `${labelPrefix}${modeDone}/${seeds.length} seeds done`,
        });
      }
    );
    chosenPass = evaluateSinglePass({
      levelId: config.levelId,
      difficulty: config.difficulty,
      balanceScale: requestedBalanceScale,
      excludedTypes,
      seeds,
      parts,
    });
    onProgress?.({
      completedUnits: seeds.length,
      totalUnits: seeds.length,
      label: 'Done',
    });
  }

  const rampClass = classifyRampTargetCell(
    config.levelId as unknown as LevelId,
    config.difficulty,
    chosenPass.labWinRate,
    chosenPass.labAnchorPct
  );

  const elapsedMs = Math.round(performance.now() - startedAt);
  const id = `pp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  return {
    id,
    createdAt: new Date().toISOString(),
    levelId: config.levelId,
    levelName: level.name,
    borrowedMapLabel: `${level.borrowedFrom.toUpperCase()} map`,
    newestTowerId,
    newestTowerName,
    difficulty: config.difficulty,
    mode: config.mode,
    modeLabel: getPowerPlanModeLabel(config.mode, newestTowerName),
    excludedTypes,
    requestedBalanceScale,
    balanceScale: chosenPass.balanceScale,
    seeds,
    rampTargetPct,
    rampStatus: rampClass.status,
    rampLabel: rampClass.label,
    anyPlanWinRate: chosenPass.anyPlanWinRate,
    bestWinRate: chosenPass.bestWinRate,
    bestAnchorPct: chosenPass.bestAnchorPct,
    goodWinRate: chosenPass.goodWinRate,
    goodAnchorPct: chosenPass.goodAnchorPct,
    labWinRate: chosenPass.labWinRate,
    labAnchorPct: chosenPass.labAnchorPct,
    seedSummaries: chosenPass.seedSummaries,
    combatSummary: chosenPass.combatSummary,
    tuneHistory,
    elapsedMs,
  };
}

function fmtPctInt(frac: number): string {
  return `${Math.round(frac * 100)}`;
}

function fmtNum(val: number, decimals = 1): string {
  if (!Number.isFinite(val)) return '0';
  const rounded = Number(val.toFixed(decimals));
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(decimals);
}

export function formatTrailPositions(row: PowerPlanWeaponRow): string {
  if (row.trailPositions.length === 0) return '-';
  return row.trailPositions.map((p) => p.toFixed(2)).join(', ');
}

export function formatPowerPlanPlainText(runs: PowerPlanRunResult[]): string {
  const lines: string[] = [
    'Rift Runners Power Plan Results (Worlds 4 to 8 Stand-In)',
    `Robot version: ${LAB_ROBOT_VERSION}`,
    'Rules: Fix D (Rail pierce 3), Overcharge Beam armor pierce, Grounding Nets, W4+ economy (+15% pay per world after W3, kill cap 40x)',
    '',
  ];

  // Compact per-level/difficulty overview when multiple runs are present (e.g., W5-W8 batch)
  if (runs.length > 1) {
    const byCell = new Map<
      string,
      {
        levelId: PlannedLevelId;
        difficulty: DifficultyId;
        base?: PowerPlanRunResult;
        no_newest?: PowerPlanRunResult;
        no_rail?: PowerPlanRunResult;
        no_flame?: PowerPlanRunResult;
        control?: PowerPlanRunResult;
      }
    >();
    // runs are newest-first; keep the most recent run per (levelId, difficulty, mode)
    for (const r of runs) {
      const k = `${r.levelId}:${r.difficulty}`;
      let entry = byCell.get(k);
      if (!entry) {
        entry = { levelId: r.levelId, difficulty: r.difficulty };
        byCell.set(k, entry);
      }
      if ((r.mode === 'tune' || r.mode === 'all') && !entry.base) {
        entry.base = r;
      } else if (r.mode === 'no_newest' && !entry.no_newest) {
        entry.no_newest = r;
      } else if (r.mode === 'no_rail' && !entry.no_rail) {
        entry.no_rail = r;
      } else if (r.mode === 'no_flame' && !entry.no_flame) {
        entry.no_flame = r;
      } else if (r.mode === 'control' && !entry.control) {
        entry.control = r;
      }
    }

    const orderedCells = Array.from(byCell.values()).sort((a, b) => {
      const li = PLANNED_LEVEL_ORDER.indexOf(a.levelId) - PLANNED_LEVEL_ORDER.indexOf(b.levelId);
      if (li !== 0) return li;
      return DIFFICULTY_ORDER.indexOf(a.difficulty) - DIFFICULTY_ORDER.indexOf(b.difficulty);
    });

    lines.push('Summary by level and difficulty (latest per mode):');
    for (const cell of orderedCells) {
      const diffLabel = DIFFICULTIES[cell.difficulty].label;
      const parts: string[] = [];
      if (cell.base) {
        const g = statusGradeLetter(cell.base.rampStatus);
        parts.push(
          `health ${cell.base.balanceScale.toFixed(3)} | Lab ${fmtPctInt(cell.base.labWinRate)}W/${fmtPctInt(cell.base.labAnchorPct)}A [${g}, ramp ${cell.base.rampTargetPct.toFixed(1)}] | any ${fmtPctInt(cell.base.anyPlanWinRate)}%`
        );
      }
      if (cell.no_newest) {
        parts.push(
          `no_${cell.no_newest.newestTowerId} ${fmtPctInt(cell.no_newest.labWinRate)}W/${fmtPctInt(cell.no_newest.labAnchorPct)}A 75th ${fmtPctInt(cell.no_newest.goodWinRate)}`
        );
      }
      if (cell.no_rail) {
        parts.push(
          `no_rail ${fmtPctInt(cell.no_rail.labWinRate)}W/${fmtPctInt(cell.no_rail.labAnchorPct)}A 75th ${fmtPctInt(cell.no_rail.goodWinRate)}`
        );
      }
      if (cell.no_flame) {
        parts.push(
          `no_flame ${fmtPctInt(cell.no_flame.labWinRate)}W/${fmtPctInt(cell.no_flame.labAnchorPct)}A 75th ${fmtPctInt(cell.no_flame.goodWinRate)}`
        );
      }
      if (cell.control) {
        parts.push(
          `control ${fmtPctInt(cell.control.labWinRate)}W/${fmtPctInt(cell.control.labAnchorPct)}A 75th ${fmtPctInt(cell.control.goodWinRate)}`
        );
      }
      lines.push(`  ${cell.levelId.toUpperCase()} ${diffLabel}: ${parts.join(' | ')}`);
    }
    lines.push('');
  }

  for (const r of runs) {
    const diffLabel = DIFFICULTIES[r.difficulty].label;
    const grade = statusGradeLetter(r.rampStatus);
    const scaleStr = r.balanceScale.toFixed(3);
    lines.push(
      `${r.levelId.toUpperCase()} (${r.levelName}, ${r.borrowedMapLabel}) | ${diffLabel} | ${r.modeLabel} | health ${scaleStr} | seeds ${r.seeds.join(',')}`
    );
    lines.push(
      `  Lab ${fmtPctInt(r.labWinRate)}W/${fmtPctInt(r.labAnchorPct)}A [${grade} ${r.rampLabel}, ramp ${r.rampTargetPct.toFixed(1)}] | Best ${fmtPctInt(r.bestWinRate)}W/${fmtPctInt(r.bestAnchorPct)}A | 75th ${fmtPctInt(r.goodWinRate)}W/${fmtPctInt(r.goodAnchorPct)}A | Any ${fmtPctInt(r.anyPlanWinRate)}%`
    );

    if (r.tuneHistory && r.tuneHistory.length > 0) {
      const steps = r.tuneHistory
        .map(
          (t) =>
            `${t.balanceScale.toFixed(3)}=>${t.labWinPct}W/${t.labAnchorPct}A (any ${t.anyPlanPct}%)${t.chosen ? '*' : ''}`
        )
        .join(' | ');
      lines.push(`  Tune tries: ${steps}`);
    }

    for (const s of r.seedSummaries) {
      lines.push(
        `  Seed ${s.baseSeed}: any ${fmtPctInt(s.anyPlanWinRate)} | best ${fmtPctInt(s.bestWinRate)}/${fmtPctInt(s.bestAnchorPct)} ${s.planSummary} | good ${fmtPctInt(s.goodWinRate)}/${fmtPctInt(s.goodAnchorPct)}`
      );
    }

    lines.push(
      `  Best plan report (${r.combatSummary.replayedSims} sims, avg dmg ${Math.round(r.combatSummary.totalAvgDamage)}):`
    );
    for (const w of r.combatSummary.weapons) {
      const dpc = w.damagePerCrystal !== null ? fmtNum(w.damagePerCrystal, 1) : 'free';
      const trailStr = formatTrailPositions(w);
      lines.push(
        `    ${w.name}: ${fmtNum(w.avgCount, 1)} ${w.trackingLabel} | ${w.damageSharePct.toFixed(1)}% dmg | ${dpc} dmg/cr | trail ${trailStr}`
      );
    }

    if (r.combatSummary.leaked.length > 0) {
      const leakText = r.combatSummary.leaked
        .map((l) => `${l.name} ${fmtNum(l.avgLeaked, 1)}`)
        .join(', ');
      lines.push(`  Got past: ${leakText}`);
    } else {
      lines.push('  Got past: none');
    }

    lines.push('');
  }

  return lines.join('\n').trimEnd();
}

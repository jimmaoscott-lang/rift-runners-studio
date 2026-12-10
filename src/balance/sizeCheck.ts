// Builder-only Tower Size Check engine for the Balance Lab.
// Implements the exact damage check method from tools/power-plan/size.ts and
// the exact support check method from tools/power-plan/net.ts.
// Supports optional Lab-only planned towers and creatures without touching the
// game's DEFENDERS or CREATURES tables.

import {
  ALL_DEFENDER_ORDER,
  CREATURES,
  CreatureType,
  DEFENDERS,
  DefenderType,
  LEVELS,
  LevelId,
} from '../data/level1';
import { PlacementSpot, samplePlacementSpots } from './bot';
import {
  PLANNED_CREATURE_ORDER,
  PLANNED_CREATURES,
  PlannedCreatureDef,
  PlannedCreatureType,
} from './planned/plannedCreatures';
import {
  PLANNED_DEFENDER_ORDER,
  PLANNED_DEFENDERS,
  PlannedDefenderDef,
  PlannedDefenderType,
} from './planned/plannedDefs';
import { buildPowerPlanDefenders, BUILT_AT_PLAN_LOCK } from './planned/plannedLevels';
import {
  __Sim,
  SimExtraCreatureDef,
  SimExtraDefenderDef,
  simulateBattle,
  TowerPlanItem,
  TowerUpgradeStep,
} from './sim';

export type SizeCheckDefenderType = DefenderType | PlannedDefenderType;
export type SizeCheckCreatureType = CreatureType | PlannedCreatureType;
export type SizeCheckForm = 'L3' | 'a' | 'b';

export const SIZE_CHECK_FORMS: readonly SizeCheckForm[] = ['L3', 'a', 'b'];

export const DEFAULT_SIZE_CHECK_COUNT = 12;
export const DEFAULT_SIZE_CHECK_GAP = 1.2;
export const DEFAULT_SUPPORT_PARTNER: SizeCheckDefenderType = 'archer';
export const DEFAULT_SUPPORT_PARTNER_FORM: SizeCheckForm = 'b';
export const DEFAULT_SUPPORT_TOWERS: readonly SizeCheckDefenderType[] = [
  'frost',
  'gravity',
  'foam',
];

export interface SizeCheckDamageRow {
  tower: SizeCheckDefenderType;
  form: SizeCheckForm;
  formLabel: string;
  damage: number;
  exactDamage: number;
  cost: number;
  dmgPerCrystal: number;
  bestSpot: string;
}

export interface SizeCheckSupportRow {
  tower: SizeCheckDefenderType;
  form: SizeCheckForm;
  formLabel: string;
  gain: number;
  exactGain: number;
  cost: number;
  gainPerCrystal: number;
  bestSpot: string;
}

export interface SizeCheckMapResult {
  levelId: LevelId;
  damageRows: SizeCheckDamageRow[];
  partnerAloneDamage?: number;
  partnerBestSpot?: string;
  supportRows: SizeCheckSupportRow[];
}

export interface SizeCheckAverageDamageRow {
  tower: SizeCheckDefenderType;
  form: SizeCheckForm;
  formLabel: string;
  avgDamage: number;
  cost: number;
  avgDmgPerCrystal: number;
  mapsCount: number;
}

export interface SizeCheckAverageSupportRow {
  tower: SizeCheckDefenderType;
  form: SizeCheckForm;
  formLabel: string;
  avgGain: number;
  cost: number;
  avgGainPerCrystal: number;
  mapsCount: number;
}

export interface SizeCheckConfig {
  levelIds: LevelId[];
  creature: SizeCheckCreatureType;
  count: number;
  gap: number;
  includePlanned?: boolean;
  damageTowers: SizeCheckDefenderType[];
  runSupport: boolean;
  supportPartner: SizeCheckDefenderType;
  supportPartnerForm: SizeCheckForm;
  supportTowers: SizeCheckDefenderType[];
}

export interface SizeCheckProgressInfo {
  completedUnits: number;
  totalUnits: number;
  levelId: LevelId;
  label: string;
}

export interface SizeCheckRunResult {
  config: SizeCheckConfig;
  mapResults: SizeCheckMapResult[];
  averageDamageRows: SizeCheckAverageDamageRow[];
  averageSupportRows: SizeCheckAverageSupportRow[];
  averagePartnerAloneDamage?: number;
  elapsedMs: number;
}

export function isPlannedDefender(type: string): type is PlannedDefenderType {
  return Object.prototype.hasOwnProperty.call(PLANNED_DEFENDERS, type);
}

export function isPlannedCreature(type: string): type is PlannedCreatureType {
  return Object.prototype.hasOwnProperty.call(PLANNED_CREATURES, type);
}

export function getSizeCheckDefenderDef(
  type: SizeCheckDefenderType
): SimExtraDefenderDef {
  if (isPlannedDefender(type)) {
    return PLANNED_DEFENDERS[type] as SimExtraDefenderDef;
  }
  return DEFENDERS[type as DefenderType] as SimExtraDefenderDef;
}

export function getSizeCheckCreatureDef(
  type: SizeCheckCreatureType
): SimExtraCreatureDef {
  if (isPlannedCreature(type)) {
    return PLANNED_CREATURES[type] as SimExtraCreatureDef;
  }
  return CREATURES[type as CreatureType] as SimExtraCreatureDef;
}

export function getPlannedDefenderMeta(
  type: SizeCheckDefenderType
): PlannedDefenderDef | undefined {
  return isPlannedDefender(type) ? PLANNED_DEFENDERS[type] : undefined;
}

export function getPlannedCreatureMeta(
  type: SizeCheckCreatureType
): PlannedCreatureDef | undefined {
  return isPlannedCreature(type) ? PLANNED_CREATURES[type] : undefined;
}

export function getAvailableSizeCheckTowers(
  includePlanned: boolean
): SizeCheckDefenderType[] {
  return includePlanned
    ? [...BUILT_AT_PLAN_LOCK, ...PLANNED_DEFENDER_ORDER]
    : [...ALL_DEFENDER_ORDER];
}

export function getAvailableSizeCheckCreatures(
  includePlanned: boolean
): SizeCheckCreatureType[] {
  const built = Object.keys(CREATURES) as CreatureType[];
  return includePlanned ? [...built, ...PLANNED_CREATURE_ORDER] : built;
}

export function isSlowOrSupportTower(type: SizeCheckDefenderType): boolean {
  const def = getSizeCheckDefenderDef(type);
  if (!def) return false;
  if (
    type === 'frost' ||
    type === 'gravity' ||
    type === 'foam' ||
    type === 'golem' ||
    type === 'net' ||
    type === 'chrono' ||
    type === 'sonic'
  ) {
    return true;
  }
  if (def.levels.some((l) => (l.slow ?? 0) > 0)) return true;
  if ((def.spec.a.stats.slow ?? 0) > 0 || (def.spec.b.stats.slow ?? 0) > 0) {
    return true;
  }
  return false;
}

export function getSupportCandidateTowers(
  includePlanned = false
): SizeCheckDefenderType[] {
  return getAvailableSizeCheckTowers(includePlanned).filter((t) =>
    isSlowOrSupportTower(t)
  );
}

export function getFormLabel(
  tower: SizeCheckDefenderType,
  form: SizeCheckForm
): string {
  if (form === 'L3') return 'L3';
  const def = getSizeCheckDefenderDef(tower);
  const specName = def?.spec?.[form]?.name;
  return specName ? `${form.toUpperCase()} (${specName})` : form.toUpperCase();
}

export function getTowerFormCost(
  tower: SizeCheckDefenderType,
  form: SizeCheckForm
): number {
  const d = getSizeCheckDefenderDef(tower);
  const sp = form === 'L3' ? null : form;
  return d.cost + d.up[0] + d.up[1] + (sp ? d.spec[sp].cost : 0);
}

function buildTowerPlanItem(
  tower: SizeCheckDefenderType,
  spot: PlacementSpot,
  form: SizeCheckForm,
  freePlacement: boolean
): TowerPlanItem {
  const upgrades: TowerUpgradeStep[] = [
    { level: 2, buyBeforeWave: 1 },
    { level: 3, buyBeforeWave: 1 },
  ];
  if (form !== 'L3') {
    upgrades.push({ spec: form, buyBeforeWave: 1 });
  }
  return {
    type: tower as DefenderType,
    position: spot.padId && !freePlacement ? spot.padId : { u: spot.u, v: spot.v },
    buyBeforeWave: 1,
    upgrades,
  };
}

export function computeSizeCheckAverages(
  mapResults: SizeCheckMapResult[]
): {
  averageDamageRows: SizeCheckAverageDamageRow[];
  averageSupportRows: SizeCheckAverageSupportRow[];
  averagePartnerAloneDamage?: number;
} {
  const dmgBuckets = new Map<
    string,
    {
      tower: SizeCheckDefenderType;
      form: SizeCheckForm;
      formLabel: string;
      cost: number;
      sumDmg: number;
      sumPerC: number;
      count: number;
    }
  >();

  const supBuckets = new Map<
    string,
    {
      tower: SizeCheckDefenderType;
      form: SizeCheckForm;
      formLabel: string;
      cost: number;
      sumGain: number;
      sumPerC: number;
      count: number;
    }
  >();

  let partnerSum = 0;
  let partnerCount = 0;

  for (const mr of mapResults) {
    if (mr.partnerAloneDamage !== undefined) {
      partnerSum += mr.partnerAloneDamage;
      partnerCount += 1;
    }
    for (const row of mr.damageRows) {
      const key = `${row.tower}:${row.form}`;
      const existing = dmgBuckets.get(key);
      if (existing) {
        existing.sumDmg += row.exactDamage;
        existing.sumPerC += row.cost > 0 ? row.exactDamage / row.cost : 0;
        existing.count += 1;
      } else {
        dmgBuckets.set(key, {
          tower: row.tower,
          form: row.form,
          formLabel: row.formLabel,
          cost: row.cost,
          sumDmg: row.exactDamage,
          sumPerC: row.cost > 0 ? row.exactDamage / row.cost : 0,
          count: 1,
        });
      }
    }
    for (const row of mr.supportRows) {
      const key = `${row.tower}:${row.form}`;
      const existing = supBuckets.get(key);
      if (existing) {
        existing.sumGain += row.exactGain;
        existing.sumPerC += row.cost > 0 ? row.exactGain / row.cost : 0;
        existing.count += 1;
      } else {
        supBuckets.set(key, {
          tower: row.tower,
          form: row.form,
          formLabel: row.formLabel,
          cost: row.cost,
          sumGain: row.exactGain,
          sumPerC: row.cost > 0 ? row.exactGain / row.cost : 0,
          count: 1,
        });
      }
    }
  }

  const averageDamageRows: SizeCheckAverageDamageRow[] = Array.from(
    dmgBuckets.values()
  ).map((b) => ({
    tower: b.tower,
    form: b.form,
    formLabel: b.formLabel,
    avgDamage: Math.round(b.sumDmg / b.count),
    cost: b.cost,
    avgDmgPerCrystal: +(b.sumPerC / b.count).toFixed(1),
    mapsCount: b.count,
  }));

  const averageSupportRows: SizeCheckAverageSupportRow[] = Array.from(
    supBuckets.values()
  ).map((b) => ({
    tower: b.tower,
    form: b.form,
    formLabel: b.formLabel,
    avgGain: Math.round(b.sumGain / b.count),
    cost: b.cost,
    avgGainPerCrystal: +(b.sumPerC / b.count).toFixed(2),
    mapsCount: b.count,
  }));

  return {
    averageDamageRows,
    averageSupportRows,
    averagePartnerAloneDamage:
      partnerCount > 0 ? Math.round(partnerSum / partnerCount) : undefined,
  };
}

export interface RunSizeCheckParams {
  config: SizeCheckConfig;
  onProgress?: (info: SizeCheckProgressInfo) => void;
  onMapDone?: (mapResult: SizeCheckMapResult) => void;
}

export function runSizeCheck({
  config,
  onProgress,
  onMapDone,
}: RunSizeCheckParams): SizeCheckRunResult {
  const startedAt = Date.now();
  const {
    levelIds,
    creature,
    count,
    gap,
    includePlanned,
    damageTowers,
    runSupport,
    supportPartner,
    supportPartnerForm,
    supportTowers,
  } = config;

  const activeSupportTowers = runSupport ? supportTowers : [];
  const damageUnitsPerMap = damageTowers.length * SIZE_CHECK_FORMS.length;
  const supportUnitsPerMap =
    activeSupportTowers.length > 0
      ? 1 + activeSupportTowers.length * SIZE_CHECK_FORMS.length
      : 0;
  const totalUnits = Math.max(
    1,
    levelIds.length * (damageUnitsPerMap + supportUnitsPerMap)
  );
  let completedUnits = 0;

  let dmgAccum = 0;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const simProto = (__Sim as any).prototype;
  const origDamageCreature = simProto.damageCreature;

  const usesPlanned =
    Boolean(includePlanned) ||
    isPlannedCreature(creature) ||
    damageTowers.some((t) => isPlannedDefender(t)) ||
    isPlannedDefender(supportPartner) ||
    activeSupportTowers.some((t) => isPlannedDefender(t));

  const extraDefenders: Record<string, SimExtraDefenderDef> | undefined =
    usesPlanned ? buildPowerPlanDefenders(true) : undefined;

  const baseCreatureDef = getSizeCheckCreatureDef(creature);
  const extraCreatures: Record<string, SimExtraCreatureDef> = {
    ...(usesPlanned
      ? (PLANNED_CREATURES as unknown as Record<string, SimExtraCreatureDef>)
      : {}),
    [creature]: {
      ...baseCreatureDef,
      anchor: 0,
    },
  };

  const mapResults: SizeCheckMapResult[] = [];

  try {
    // Wrap HeadlessBattleSim.prototype.damageCreature identically to size.ts / net.ts
    simProto.damageCreature = function (
      this: unknown,
      cr: { hp: number },
      ...args: unknown[]
    ) {
      const before = cr.hp;
      const ret = origDamageCreature.call(this, cr, ...args);
      dmgAccum += Math.max(0, before - Math.max(cr.hp, 0));
      return ret;
    };

    for (const lid of levelIds) {
      const level = LEVELS[lid];
      if (!level) continue;

      // Snapshot mutable level fields and restore in inner finally
      const origWaves = level.waves;
      const origMinWaves = level.minWaves;
      const origWavesByDifficulty = level.wavesByDifficulty;
      const origDefenders = level.defenders;

      try {
        const allNeededTowers = Array.from(
          new Set<SizeCheckDefenderType>([
            ...origDefenders,
            ...damageTowers,
            ...(activeSupportTowers.length > 0
              ? [supportPartner, ...activeSupportTowers]
              : []),
          ])
        ) as DefenderType[];

        level.waves = [
          {
            hp: 1,
            groups: [{ type: creature as CreatureType, count, gap }],
          },
        ];
        level.minWaves = 1;
        level.wavesByDifficulty = undefined;
        level.defenders = allNeededTowers;

        const spots = samplePlacementSpots(lid, 70);
        const fp = Boolean(level.freePlacement ?? true);

        const damageRows: SizeCheckDamageRow[] = [];

        // 1. Damage check (matches tools/power-plan/size.ts)
        for (const tower of damageTowers) {
          const def = getSizeCheckDefenderDef(tower);
          const matchingSpots = spots.filter(
            (s) => (def.kind === 'trail') === (s.kind === 'trail')
          );

          for (const form of SIZE_CHECK_FORMS) {
            const formLabel = getFormLabel(tower, form);
            onProgress?.({
              completedUnits,
              totalUnits,
              levelId: lid,
              label: `Damage · ${def.name} ${formLabel}`,
            });

            const cost = getTowerFormCost(tower, form);
            let best = 0;
            let bestSpot = '';

            for (const s of matchingSpots) {
              dmgAccum = 0;
              const simRes = simulateBattle({
                levelId: lid,
                difficulty: 'normal',
                readingAccuracy: 1,
                seed: 1,
                overrideBalanceScale: 200,
                overrideStartCrystals: 5000,
                useHeroPowers: false,
                maxWaves: 1,
                maxWaveDuration: 240,
                towerPlan: [buildTowerPlanItem(tower, s, form, fp)],
                extraDefenders,
                extraCreatures,
                ...(usesPlanned ? { powerPlanRules: true } : {}),
              });
              if (simRes.placementWarnings.length > 0) continue;
              if (dmgAccum > best) {
                best = dmgAccum;
                bestSpot = s.id;
              }
            }

            damageRows.push({
              tower,
              form,
              formLabel,
              damage: Math.round(best),
              exactDamage: best,
              cost,
              dmgPerCrystal: cost > 0 ? +(best / cost).toFixed(1) : 0,
              bestSpot,
            });

            completedUnits += 1;
          }
        }

        // 2. Support check (matches tools/power-plan/net.ts)
        const supportRows: SizeCheckSupportRow[] = [];
        let partnerAloneDamage: number | undefined;
        let partnerBestSpot: string | undefined;

        if (activeSupportTowers.length > 0) {
          const partnerDef = getSizeCheckDefenderDef(supportPartner);
          const partnerSpots = spots.filter(
            (s) => (partnerDef.kind === 'trail') === (s.kind === 'trail')
          );

          const runSupportSim = (plan: TowerPlanItem[]): number => {
            dmgAccum = 0;
            const simRes = simulateBattle({
              levelId: lid,
              difficulty: 'normal',
              readingAccuracy: 1,
              seed: 1,
              overrideBalanceScale: 200,
              overrideStartCrystals: 9000,
              useHeroPowers: false,
              maxWaves: 1,
              maxWaveDuration: 400,
              towerPlan: plan,
              extraDefenders,
              extraCreatures,
              ...(usesPlanned ? { powerPlanRules: true } : {}),
            });
            return simRes.placementWarnings.length > 0 ? -1 : dmgAccum;
          };

          onProgress?.({
            completedUnits,
            totalUnits,
            levelId: lid,
            label: `Support partner · ${partnerDef.name} ${getFormLabel(supportPartner, supportPartnerForm)}`,
          });

          let pBest = -1;
          let pSpot: PlacementSpot | null = null;
          for (const s of partnerSpots) {
            const dealt = runSupportSim([
              buildTowerPlanItem(supportPartner, s, supportPartnerForm, fp),
            ]);
            if (dealt > pBest) {
              pBest = dealt;
              pSpot = s;
            }
          }
          completedUnits += 1;

          partnerAloneDamage = pBest >= 0 ? Math.round(pBest) : 0;
          partnerBestSpot = pSpot?.id ?? '';

          for (const tower of activeSupportTowers) {
            const def = getSizeCheckDefenderDef(tower);
            const supSpots = spots.filter(
              (s) => (def.kind === 'trail') === (s.kind === 'trail')
            );

            for (const form of SIZE_CHECK_FORMS) {
              const formLabel = getFormLabel(tower, form);
              onProgress?.({
                completedUnits,
                totalUnits,
                levelId: lid,
                label: `Support · ${def.name} ${formLabel}`,
              });

              const cost = getTowerFormCost(tower, form);
              let best = -1;
              let bestSpot = '';

              if (pSpot) {
                for (const s of supSpots) {
                  if (Math.hypot(s.x - pSpot.x, s.y - pSpot.y) < 48) continue;
                  const dealt = runSupportSim([
                    buildTowerPlanItem(supportPartner, pSpot, supportPartnerForm, fp),
                    buildTowerPlanItem(tower, s, form, fp),
                  ]);
                  if (dealt > best) {
                    best = dealt;
                    bestSpot = s.id;
                  }
                }
              }

              const exactGain = best >= 0 && pBest >= 0 ? best - pBest : 0;
              supportRows.push({
                tower,
                form,
                formLabel,
                gain: Math.round(exactGain),
                exactGain,
                cost,
                gainPerCrystal: cost > 0 ? +(exactGain / cost).toFixed(2) : 0,
                bestSpot,
              });

              completedUnits += 1;
            }
          }
        }

        const mapResult: SizeCheckMapResult = {
          levelId: lid,
          damageRows,
          partnerAloneDamage,
          partnerBestSpot,
          supportRows,
        };
        mapResults.push(mapResult);
        onMapDone?.(mapResult);
      } finally {
        level.waves = origWaves;
        level.minWaves = origMinWaves;
        level.wavesByDifficulty = origWavesByDifficulty;
        level.defenders = origDefenders;
      }
    }
  } finally {
    simProto.damageCreature = origDamageCreature;
  }

  const {
    averageDamageRows,
    averageSupportRows,
    averagePartnerAloneDamage,
  } = computeSizeCheckAverages(mapResults);

  return {
    config,
    mapResults,
    averageDamageRows,
    averageSupportRows,
    averagePartnerAloneDamage,
    elapsedMs: Date.now() - startedAt,
  };
}

export function formatSizeCheckPlainText(
  config: SizeCheckConfig,
  mapResults: SizeCheckMapResult[]
): string {
  const creatureDef = getSizeCheckCreatureDef(config.creature);
  const isAllMaps = mapResults.length > 1;
  const lines: string[] = [
    'Rift Runners Tower Size Check',
    `Creature: ${creatureDef?.name ?? config.creature} (${config.creature}) | Count: ${config.count} | Gap: ${config.gap}s | Health x200 | Anchor dmg 0${config.includePlanned ? ' | Planned included' : ''}`,
    `Maps: ${mapResults.map((m) => m.levelId.toUpperCase()).join(', ')}`,
    '',
  ];

  const {
    averageDamageRows,
    averageSupportRows,
    averagePartnerAloneDamage,
  } = computeSizeCheckAverages(mapResults);

  if (isAllMaps) {
    if (averageDamageRows.length > 0) {
      lines.push(`Average Damage Check (${mapResults.length} maps)`);
      lines.push('Tower\tForm\tAvg Damage\tCrystals\tDmg/Crystal');
      for (const row of averageDamageRows) {
        lines.push(
          `${getSizeCheckDefenderDef(row.tower).name}\t${row.formLabel}\t${row.avgDamage}\t${row.cost}\t${row.avgDmgPerCrystal.toFixed(1)}`
        );
      }
      lines.push('');
    }

    if (averageSupportRows.length > 0) {
      const partnerName = getSizeCheckDefenderDef(config.supportPartner).name;
      const partnerFormLabel = getFormLabel(
        config.supportPartner,
        config.supportPartnerForm
      );
      lines.push(
        `Average Support Check (${mapResults.length} maps | Partner: ${partnerName} ${partnerFormLabel} | Avg alone: ${averagePartnerAloneDamage ?? 0})`
      );
      lines.push('Support Tower\tForm\tAvg Extra Dmg\tCrystals\tExtra Dmg/Crystal');
      for (const row of averageSupportRows) {
        lines.push(
          `${getSizeCheckDefenderDef(row.tower).name}\t${row.formLabel}\t${row.avgGain}\t${row.cost}\t${row.avgGainPerCrystal.toFixed(2)}`
        );
      }
      lines.push('');
    }
  }

  for (const mr of mapResults) {
    const lv = LEVELS[mr.levelId];
    const header = lv
      ? `${mr.levelId.toUpperCase()} (${lv.worldName} L${lv.num}: ${lv.name})`
      : mr.levelId.toUpperCase();
    lines.push(header);

    if (mr.damageRows.length > 0) {
      lines.push('Damage Check:');
      lines.push('Tower\tForm\tDamage\tCrystals\tDmg/Crystal\tBest Spot');
      for (const row of mr.damageRows) {
        lines.push(
          `${getSizeCheckDefenderDef(row.tower).name}\t${row.formLabel}\t${row.damage}\t${row.cost}\t${row.dmgPerCrystal.toFixed(1)}\t${row.bestSpot}`
        );
      }
    }

    if (mr.supportRows.length > 0) {
      const partnerName = getSizeCheckDefenderDef(config.supportPartner).name;
      const partnerFormLabel = getFormLabel(
        config.supportPartner,
        config.supportPartnerForm
      );
      lines.push(
        `Support Check (Partner: ${partnerName} ${partnerFormLabel} | Alone: ${mr.partnerAloneDamage ?? 0} @ ${mr.partnerBestSpot ?? '-'}):`
      );
      lines.push('Support Tower\tForm\tExtra Dmg\tCrystals\tExtra Dmg/Crystal\tBest Spot');
      for (const row of mr.supportRows) {
        lines.push(
          `${getSizeCheckDefenderDef(row.tower).name}\t${row.formLabel}\t${row.gain}\t${row.cost}\t${row.gainPerCrystal.toFixed(2)}\t${row.bestSpot}`
        );
      }
    }

    lines.push('');
  }

  return lines.join('\n').trimEnd();
}

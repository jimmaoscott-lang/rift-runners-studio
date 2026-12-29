// Robot test plans 1 to 16 for the Builder-only Balance Lab (S-82).
// Ported from Claude's reference tools/studio-tests/testPlans_proto.ts with
// identical plan definitions, seeds, variant search, and pass/fail rules.

import {
  CREATURES,
  CreatureType,
  DEFENDERS,
  DefenderType,
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  DifficultyId,
  getLevelWaves,
  LEVELS,
  LevelConfig,
  LevelId,
} from '../data/level1';
import { BEST_KNOWN_PLANS } from './bestKnownPlans';
import {
  BotPowerPlanContext,
  PlacementSpot,
  runBalanceBot,
  samplePlacementSpots,
} from './bot';
import {
  getLabCellSeed,
  MAIN_MUTATIONS_PER_PLAN,
  MAIN_RANDOM_PLANS,
  MAIN_REFINE_ROUNDS,
  MAIN_TOP_K,
} from './labRunner';
import {
  Check17TowerResult,
  Check18LeaveOneOutEntry,
  Check18RobotWithoutEntry,
  Check21BestKnownResult,
  DifficultyTowerChecksResult,
  LAB_ACCURACIES,
  LAB_WORD_ROLL_SEEDS,
  LabWorkerMessage,
  LevelTestPlansResult,
  TARGET_ACCURACY_BY_DIFF,
  TestPlanCellResult,
  TestPlanExtraRowCell,
  TestPlanVerdict,
} from './labTypes';
import {
  DEFENDER_FIELD_LIMITS,
  ReadingAccuracy,
  SimDials,
  SimResult,
  simulateBattle,
  TargetPriority,
  TowerPlanItem,
  TowerUpgradeStep,
} from './sim';

const SPEC: Record<DefenderType, 'a' | 'b'> = {
  archer: 'b',
  spike: 'a',
  golem: 'a',
  frost: 'a',
  ember: 'a',
  tesla: 'a',
  rail: 'b',
  gravity: 'a',
  acid: 'a',
  foam: 'a',
  lens: 'b',
  flak: 'b',
  flame: 'b',
  harpoon: 'b',
  laser: 'b',
  mortar: 'b',
  fog: 'b',
  net: 'a',
  cryo: 'b',
  rocket: 'b',
  prism: 'b',
  plasma: 'b',
  drone: 'b',
  sonic: 'b',
  radar: 'a',
  missile: 'a',
  orbital: 'b',
  chrono: 'b',
  arclance: 'b',
  gammaray: 'b',
  ion: 'b',
  phasesniper: 'b',
  photon: 'a',
  photonspire: 'a',
  starfall: 'a',
  nova: 'a',
  fortress: 'b',
  shocktrap: 'a',
};

// S-163: the Harpoon Gun joins both lists.
const AIR: readonly DefenderType[] = ['archer', 'ember', 'tesla', 'rail', 'flak', 'harpoon', 'prism', 'plasma', 'drone'];
// S-169: the Laser Turret joins the damage list. S-183: the Tide Mortar too.
const DMG: readonly DefenderType[] = ['rail', 'tesla', 'ember', 'flame', 'acid', 'flak', 'harpoon', 'laser', 'mortar', 'cryo', 'rocket', 'prism', 'plasma', 'drone', 'archer'];

const INTEL: Partial<Record<CreatureType, DefenderType[]>> = {
  wisp: [],
  thornback: ['spike', 'golem'],
  bramble: ['ember', 'archer'],
  bat: ['archer'],
  splitter: ['ember'],
  brute: [],
  thornking: [],
  cinderimp: ['archer', 'tesla'],
  shieldbearer: ['rail'],
  shrieker: ['rail', 'archer'],
  weaver: ['rail'],
  ironwarden: ['rail', 'archer', 'tesla'],
  galewraith: ['frost', 'ember'],
  cragtroll: ['acid', 'ember'],
  shellback: ['acid', 'rail'],
  rimehound: ['foam', 'golem', 'tesla'],
  wyvern: ['archer', 'tesla', 'rail'],
  miststalker: ['lens'],
  avalancheram: ['acid', 'rail'],
  stormhawk: ['flak', 'tesla'],
  icegargoyle: ['flak', 'rail'],
  frostwitch: ['flame', 'ember'],
  frostwyrm: [],
  reefcrab: ['acid', 'rail', 'tesla'],
  gullswarm: ['flak', 'harpoon', 'tesla'],
  mirrorcrab: ['flame', 'acid', 'tesla'],
  deeplurker: ['laser', 'tesla', 'rail'],
  siren: ['mortar', 'rail'],
  tiderunner: ['tesla', 'flame', 'mortar'],
  barnaclebrute: ['fog', 'flame', 'acid'],
  jellydrifter: ['flak', 'harpoon', 'archer'],
  eelstrike: ['laser', 'rail', 'mortar'],
  piratewraith: ['lens', 'flak', 'harpoon'],
  leviathan: [],
  magmaslug: ['cryo', 'fog', 'acid'],
  ashimp: ['flak', 'harpoon', 'tesla'],
  lavadrake: ['rocket', 'harpoon', 'laser'],
  cinderswarm: ['rocket', 'tesla', 'fog'],
  obsidianknight: ['prism', 'tesla', 'laser'],
  smokephantom: ['lens', 'fog', 'acid'],
  // S-268: the card says a shock or a stun stops the charge; fast hounds fall to quick zaps and blasts.
  rockcharger: ['gravity', 'golem', 'tesla'],
  emberhound: ['tesla', 'mortar', 'rail'],
  // S-279: the Fire Elemental's card says frost; the boss card names no tower.
  fireelemental: ['cryo', 'frost'],
  ashtitan: [],
  // S-290: the Glider's card says a trap will not stop it; the Bot's card says a zap or a big blast passes its shell.
  skyglider: [],
  hoverbot: ['drone', 'tesla', 'plasma'],
  // S-306: the Jet's card says it flies; the Mech's card says a zap or a big blast passes its shell.
  jettrooper: ['drone', 'rocket', 'tesla'],
  riotmech: ['tesla', 'plasma', 'rocket'],
  // S-316: the Ray's card says a radar sees it and a big blast still harms it; the Storm Mech's says frost, a flame or a blast.
  cloudray: ['radar', 'lens', 'rocket'],
  stormmech: ['frost', 'flame', 'rocket'],
  // S-330: the Airship's card says hit it far from the base (the Silo reaches far); the Hornet's says it can not jam a trap.
  airship: ['missile', 'rocket', 'drone'],
  gundrone: ['spike', 'fog', 'shocktrap'],
  // S-362: the Gunship is a flier with a metal coat (the orders say a blast or a beam); the boss card names the beam only.
  gunship: ['missile', 'rocket', 'orbital'],
  overlord: [],
  // S-373: the Guardian's card says light, flames or a zap; the Swarm's says slow them down, then blast them.
  vaultguardian: ['prism', 'laser', 'tesla', 'flame'],
  tombswarm: ['chrono', 'rocket', 'mortar'],
  // S-386: the Golem's card says a zap cracks its shell; the Wisp's says a ring of light.
  runegolem: ['arclance', 'tesla', 'shocktrap'],
  glyphwisp: ['lens', 'radar', 'tesla'],
  // S-400: the Beetle's card says the ray goes past its coat; the Spider's says light does nothing and it splits.
  gildedbeetle: ['gammaray', 'acid', 'fog'],
  crystalspider: ['rocket', 'mortar', 'gammaray'],
  // S-420: the Wraith's card says light and the ion beam; the Twin's says a ring of light.
  sandwraith: ['ion', 'laser', 'prism'],
  shadowtwin: ['lens', 'radar', 'ion'],
  // S-437: the Drake's card says light, the sniper and the ion beam; the boss card is not a shopping list.
  vaultdrake: ['ion', 'prism', 'phasesniper'],
  vaultkeeper: [],
  // S-452: the Wraith's card says light and the ion beam; the Hulk's says the light cannon.
  riftwraith: ['ion', 'photon', 'prism'],
  voidhulk: ['photon', 'phasesniper', 'ion'],
  // S-469: the Swarm's card says a photon chain; the Knight's says a photon. The rest are the ones that work in the Lab.
  nullswarm: ['photonspire', 'prism', 'chrono'],
  mirrorknight: ['photonspire', 'arclance', 'phasesniper'],
  // S-483: a blast or a chain for the Hydra's three small ones; a way to see the Shade Lord first, then a zap that passes its shield.
  rifthydra: ['frost', 'mortar', 'starfall'], // S-491: the card says to slow the three down, then blast them
  shadelord: ['radar', 'phasesniper', 'tesla'],
  // S-505: a wide blast and a slow tower for the moths, as their card says; what hits the sky without a beam for the drake.
  gloommoth: ['nova', 'chrono', 'mortar'],
  prismdrake: ['gammaray', 'sonic', 'arclance'],
  // S-526: what goes past the champion's shell and what goes past the Heart's, as their cards say.
  riftchampion: ['gammaray', 'arclance', 'nova'],
  heartrift: ['fortress', 'phasesniper', 'arclance'],
};

/** S-163: creatures in a level's waves (every difficulty) that have no INTEL entry. The Lab warns about them. */
export function missingIntel(levelId: LevelId): CreatureType[] {
  const L = LEVELS[levelId];
  if (!L) return [];
  const lists = [L.waves, ...Object.values(L.wavesByDifficulty || {})];
  const seen = new Set<CreatureType>();
  for (const ws of lists) for (const w of ws || []) for (const g of w.groups) seen.add(g.type);
  return [...seen].filter((c) => !(c in INTEL));
}

export const TEST_PLAN_SELECTION_SEEDS: readonly number[] = [5003, 12922, 20841, 28760];
export const TEST_PLAN_REPORT_SEEDS: readonly number[] = Array.from(
  { length: 8 },
  (_, i) => 7001 + i * 7919
);

export const TEST_PLAN_ORDER: readonly number[] = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16,
];

export const TEST_PLAN_NAMES: Record<number, string> = {
  1: 'Kill box',
  2: 'Golem trap',
  3: 'Frost ambush',
  4: 'Gravity cluster',
  5: 'Rail sniper',
  6: 'Two lines',
  7: 'Last stand',
  8: 'Air heavy',
  9: 'Ground heavy',
  10: 'Counter plan',
  11: 'Intel cards',
  12: 'One of each',
  13: 'Build only',
  14: 'Random',
  15: 'Strong and weak pairs',
  16: 'Rift max stack',
};

export interface PlanWant {
  type: DefenderType;
  at: 'rift' | 'anchor' | 'choke' | 'mid' | 'spread' | 'line';
  target?: TargetPriority;
}

export interface PlanDefinition {
  num: number;
  name: string;
  wants: PlanWant[] | null;
  wantSpec: string;
  noUp: boolean;
}

interface RollSummary {
  wins: number;
  n: number;
  anchor: number;
  final: number;
  unspent: number;
}

interface BestVariantResult extends RollSummary {
  variant: string;
  towers: number;
  plan: TowerPlanItem[];
}

export function buildTestPlan(
  levelId: LevelId,
  wants: PlanWant[],
  order: 'tall' | 'wide',
  vary: boolean,
  noUp = false,
  openCount = 3,
  powerPlanCtx?: BotPowerPlanContext
): TowerPlanItem[] {
  const L = powerPlanCtx?.level ?? LEVELS[levelId];
  const getDef = (t: DefenderType) =>
    powerPlanCtx?.extraDefenders?.[t] ?? DEFENDERS[t];
  const getLim = (t: DefenderType) =>
    powerPlanCtx?.extraDefenders?.[t]?.fieldLimit ?? DEFENDER_FIELD_LIMITS[t];
  const spots = samplePlacementSpots(levelId, 50, powerPlanCtx?.level);
  const trail = spots.filter((s) => s.kind === 'trail');
  const choke = [...(trail.length ? trail : spots)].sort(
    (a, b) =>
      spots.filter((t) => t.kind === 'tower' && Math.hypot(t.x - b.x, t.y - b.y) < 200).length -
      spots.filter((t) => t.kind === 'tower' && Math.hypot(t.x - a.x, t.y - a.y) < 200).length
  )[0];
  const mid = [...(trail.length ? trail : spots)].sort(
    (a, b) => Math.abs(a.pathS - 0.55) - Math.abs(b.pathS - 0.55)
  )[0];

  const used: PlacementSpot[] = [];
  const items: Array<{ w: PlanWant; s: PlacementSpot }> = [];
  const count: Partial<Record<DefenderType, number>> = {};

  for (const w of wants) {
    const lim = getLim(w.type);
    if (lim !== undefined && (count[w.type] || 0) >= lim) continue;
    const def = getDef(w.type);
    if (!def) continue;
    const kind = def.kind;
    const pool = spots.filter(
      (s) =>
        s.kind === kind &&
        !used.some(
          (u) =>
            u.id === s.id ||
            (u.kind === s.kind && Math.hypot(u.x - s.x, u.y - s.y) < (kind === 'trail' ? 46 : 48))
        )
    );
    if (!pool.length) continue;

    const cost = (s: PlacementSpot): number => {
      if (w.at === 'rift') return s.pathS * 2000 - s.coverage;
      if (w.at === 'anchor') return (1 - s.pathS) * 2000 - s.coverage;
      if (w.at === 'choke') return Math.hypot(s.x - choke.x, s.y - choke.y) - s.coverage * 2.4;
      if (w.at === 'mid') return Math.hypot(s.x - mid.x, s.y - mid.y) - s.coverage * 2.4;
      if (w.at === 'line') return -s.coverage;
      const near = used.some((u) => Math.hypot(u.x - s.x, u.y - s.y) < 150) ? 10000 : 0;
      return near - s.coverage;
    };

    const s = pool.sort((a, b) => cost(a) - cost(b) || a.pathS - b.pathS)[0];
    used.push(s);
    count[w.type] = (count[w.type] || 0) + 1;
    items.push({ w, s });
  }

  let n = 0;
  const targets: readonly TargetPriority[] = ['first', 'last', 'strong'];
  const plan: TowerPlanItem[] = items.map(({ w, s }, i) => ({
    type: w.type,
    position: !L.freePlacement && s.padId ? s.padId : { u: s.u, v: s.v },
    buyBeforeWave: 1,
    targetMode: vary
      ? targets[i % 3]
      : (w.target ?? (w.type === 'rail' ? 'strong' : 'first')),
    order: 0,
    upgrades: [] as TowerUpgradeStep[],
  }));

  const addUpgrade = (p: TowerPlanItem, k: number) => {
    if (!p.upgrades) p.upgrades = [];
    if (k === 0) {
      p.upgrades.push({ level: 2, buyBeforeWave: 1, order: n++ });
    } else if (k === 1) {
      p.upgrades.push({ level: 3, buyBeforeWave: 1, order: n++ });
    } else {
      p.upgrades.push({ spec: SPEC[p.type], buyBeforeWave: 1, order: n++ });
    }
  };

  if (order === 'tall') {
    const first = [...plan]
      .sort((a, b) => Number(DMG.includes(b.type)) - Number(DMG.includes(a.type)))
      .slice(0, openCount);
    first.forEach((p) => {
      p.order = n++;
    });
    first.forEach((p) => {
      if (!noUp) [0, 1, 2].forEach((k) => addUpgrade(p, k));
    });
    plan
      .filter((p) => !first.includes(p))
      .forEach((p) => {
        p.order = n++;
        if (!noUp) [0, 1, 2].forEach((k) => addUpgrade(p, k));
      });
  } else {
    plan.forEach((p) => {
      p.order = n++;
    });
    if (!noUp) {
      [0, 1, 2].forEach((k) => plan.forEach((p) => addUpgrade(p, k)));
    }
  }

  return plan;
}

function runTestSim(
  levelId: LevelId,
  difficulty: DifficultyId,
  plan: TowerPlanItem[],
  seed: number,
  readingAccuracy: ReadingAccuracy,
  opts?: {
    loose?: boolean;
    useHeroPowers?: boolean;
    dials?: SimDials;
  }
): SimResult {
  const loose = Boolean(opts?.loose);
  const useHeroPowers = opts?.useHeroPowers ?? true;
  return simulateBattle({
    levelId,
    difficulty,
    towerPlan: plan,
    readingAccuracy,
    dt: 0.05,
    seed,
    readMode: 'speak',
    playBonusSurge: false,
    maxWaves: 25,
    strictBuildOrder: !loose,
    validatePlacement: true,
    useHeroPowers,
    buyDuringWaves: true,
    spendLeftoverCrystals: loose,
    preservePlanOrder: true,
    saveHeroPowersForFinal: false,
    dials: opts?.dials,
  });
}

function summarizeRolls(level: LevelConfig, results: SimResult[]): RollSummary {
  const n = results.length;
  return {
    wins: results.filter((r) => r.win).length,
    n,
    anchor: results.reduce((a, r) => a + r.finalAnchor, 0) / n / level.anchor,
    final: results.filter((r) => r.win || r.waves[r.waves.length - 1]?.isFinalWave).length,
    unspent: Math.round(results.reduce((a, r) => a + r.finalCrystals, 0) / n),
  };
}

function evaluateBestVariant(
  levelId: LevelId,
  difficulty: DifficultyId,
  wants: PlanWant[],
  readingAccuracy: ReadingAccuracy,
  noUp = false,
  dials?: SimDials
): BestVariantResult {
  const level = LEVELS[levelId];
  const variants: Array<{ plan: TowerPlanItem[]; name: string; score: number }> = [];
  const orders: Array<'tall' | 'wide'> = noUp ? ['wide'] : ['tall', 'wide'];

  for (const order of orders) {
    for (const vary of [false, true]) {
      const plan = buildTestPlan(levelId, wants, order, vary, noUp);
      const s = summarizeRolls(
        level,
        TEST_PLAN_SELECTION_SEEDS.map((x) =>
          runTestSim(levelId, difficulty, plan, x, readingAccuracy, { dials })
        )
      );
      variants.push({
        plan,
        name: `${order}/${vary ? 'varied' : 'set'}`,
        score: s.wins * 10 + s.anchor,
      });
    }
  }

  variants.sort((a, b) => b.score - a.score);
  const chosen = variants[0];
  const reportStats = summarizeRolls(
    level,
    TEST_PLAN_REPORT_SEEDS.map((x) =>
      runTestSim(levelId, difficulty, chosen.plan, x, readingAccuracy, { dials })
    )
  );

  return {
    ...reportStats,
    variant: chosen.name,
    towers: chosen.plan.length,
    plan: chosen.plan,
  };
}

function cyc(types: DefenderType[], n: number, at: PlanWant['at']): PlanWant[] {
  return types.length
    ? Array.from({ length: n }, (_, i) => ({ type: types[i % types.length], at }))
    : [];
}

function weightedWants(
  levelId: LevelId,
  difficulty: DifficultyId,
  pickFor: (c: CreatureType) => DefenderType[],
  n: number,
  powerPlanCtx?: BotPowerPlanContext
): PlanWant[] {
  const level = powerPlanCtx?.level ?? LEVELS[levelId];
  const getDef = (t: DefenderType) =>
    powerPlanCtx?.extraDefenders?.[t] ?? DEFENDERS[t];
  const getCr = (c: CreatureType) =>
    powerPlanCtx?.extraCreatures?.[c] ?? CREATURES[c];
  const getLim = (t: DefenderType) =>
    powerPlanCtx?.extraDefenders?.[t]?.fieldLimit ?? DEFENDER_FIELD_LIMITS[t];
  const score: Partial<Record<DefenderType, number>> = {};

  for (const w of getLevelWaves(level, difficulty)) {
    for (const g of w.groups) {
      const c = g.type;
      const cnt = g.count || 1;
      const cr = getCr(c);
      if (!cr) continue;
      const ts = pickFor(c).filter((t) => level.defenders.includes(t));
      for (const t of ts) {
        score[t] = (score[t] || 0) + (cr.hp * cnt) / ts.length;
      }
    }
  }

  if (Object.keys(score).length === 0) return [];
  score.archer = score.archer || 1;

  const have: Partial<Record<DefenderType, number>> = {};
  const out: PlanWant[] = [];
  const keys = Object.keys(score) as DefenderType[];

  for (let i = 0; i < n; i++) {
    const t = keys
      .filter((k) => (getLim(k) ?? 99) > (have[k] || 0))
      .sort(
        (a, b) =>
          (score[b] || 0) / ((have[b] || 0) + 1) -
          (score[a] || 0) / ((have[a] || 0) + 1)
      )[0];
    if (!t) break;
    have[t] = (have[t] || 0) + 1;
    out.push({ type: t, at: 'line' });
  }

  return out;
}

function counterFor(
  level: LevelConfig,
  c: CreatureType,
  powerPlanCtx?: BotPowerPlanContext
): DefenderType[] {
  const cr = powerPlanCtx?.extraCreatures?.[c] ?? CREATURES[c];
  if (!cr) return [];
  const getDef = (t: DefenderType) =>
    powerPlanCtx?.extraDefenders?.[t] ?? DEFENDERS[t];
  const val = (t: DefenderType): number => {
    const def = getDef(t);
    if (cr.flying && !AIR.includes(t)) return 0;
    if (!cr.flying && def?.airOnly) return 0;
    const res =
      t === 'ember' || t === 'flame'
        ? cr.fireResist || 0
        : t === 'tesla'
          ? cr.electricResist || 0
          : t === 'archer'
            ? cr.arrowResist || 0
            : 0;
    const arm = t === 'rail' || t === 'acid' ? 0 : cr.armor || 0;
    return (1 - res) * (1 - arm);
  };
  const ts = level.defenders.filter((t) => DMG.includes(t));
  const top = ts.length ? Math.max(...ts.map(val)) : 0;
  const best = top > 0 ? ts.filter((t) => val(t) >= top * 0.9) : [];
  if (cr.camo) {
    const detectors = level.defenders.filter((t) => Boolean(getDef(t)?.detects));
    return [...detectors, ...best];
  }
  return best;
}

export function plansFor(
  levelId: LevelId,
  difficulty: DifficultyId,
  powerPlanCtx?: BotPowerPlanContext
): PlanDefinition[] {
  const L = powerPlanCtx?.level ?? LEVELS[levelId];
  const getDef = (t: DefenderType) =>
    powerPlanCtx?.extraDefenders?.[t] ?? DEFENDERS[t];
  const getCr = (c: CreatureType) =>
    powerPlanCtx?.extraCreatures?.[c] ?? CREATURES[c];
  const getLim = (t: DefenderType) =>
    powerPlanCtx?.extraDefenders?.[t]?.fieldLimit ?? DEFENDER_FIELD_LIMITS[t];
  const D = L.defenders;
  const has = (...t: DefenderType[]) => t.every((x) => D.includes(x));
  const dmg = DMG.filter((t) => D.includes(t));
  const price = D.filter((t) => getLim(t) === undefined).sort(
    (a, b) => (getDef(b)?.cost ?? 0) - (getDef(a)?.cost ?? 0)
  );
  const aoe: DefenderType[] = (['tesla', 'ember', 'flame', 'mortar'] as DefenderType[]).filter((t) => D.includes(t));
  const flies = getLevelWaves(L, difficulty).some((w) =>
    w.groups.some((g) => Boolean(getCr(g.type)?.flying))
  );

  // S-373: on a level with the Chrono Tower, the plans that only list damage towers also buy what the cards ask for: a
  // Chrono second, and a Sentinel Lens fourth when a hidden creature comes. Same number of towers. Older levels: no change.
  const hidden = getLevelWaves(L, difficulty).some((w) => w.groups.some((g) => Boolean(getCr(g.type)?.camo)));
  const helped = (wants: PlanWant[]): PlanWant[] => {
    if (!has('chrono') || wants.length < 5) return wants;
    const out = [...wants];
    out.splice(1, 0, { type: 'chrono', at: wants[0].at });
    if (hidden && has('lens')) out.splice(3, 0, { type: 'lens', at: wants[0].at });
    return out.slice(0, wants.length);
  };

  return [
    {
      num: 1,
      name: 'Kill box',
      wants: has('golem') && aoe.length ? helped([{ type: 'golem', at: 'choke' }, ...cyc(aoe, 13, 'choke')]) : null,
      wantSpec: 'W W W -',
      noUp: false,
    },
    {
      num: 2,
      name: 'Golem trap',
      wants: has('golem', 'gravity', 'spike')
        ? helped([...cyc(['golem', 'golem', 'gravity', 'spike', 'spike'], 5, 'choke'), ...cyc(dmg, 9, 'choke')])
        : null,
      wantSpec: 'W W W C',
      noUp: false,
    },
    {
      num: 3,
      name: 'Frost ambush',
      wants: has('frost') ? helped([{ type: 'frost', at: 'rift' }, ...cyc(dmg, 13, 'rift')]) : null,
      wantSpec: 'W W W C',
      noUp: false,
    },
    {
      num: 4,
      name: 'Gravity cluster',
      wants: has('gravity') ? helped([{ type: 'gravity', at: 'mid' }, ...cyc(dmg, 13, 'mid')]) : null,
      wantSpec: 'W W C -',
      noUp: false,
    },
    {
      num: 5,
      name: 'Rail sniper',
      wants: has('rail')
        ? [
            ...Array.from({ length: 3 }, (): PlanWant => ({ type: 'rail', at: 'line', target: 'last' })),
            ...cyc(dmg.filter((t) => t !== 'rail'), 11, 'spread'),
          ]
        : null,
      wantSpec: 'W W - N',
      noUp: false,
    },
    {
      num: 6,
      name: 'Two lines',
      wants: helped([...cyc(dmg, 7, 'rift'), ...cyc(dmg, 7, 'anchor')]),
      wantSpec: '- - B B',
      noUp: false,
    },
    {
      num: 7,
      name: 'Last stand',
      wants: helped(cyc(dmg, 14, 'anchor')),
      wantSpec: '- - - L',
      noUp: false,
    },
    {
      num: 8,
      name: 'Air heavy',
      wants: cyc(D.filter((t) => AIR.includes(t)), 14, 'line'),
      wantSpec: '- - L L',
      noUp: false,
    },
    {
      num: 9,
      name: 'Ground heavy',
      wants: !flies ? null : cyc(D.filter((t) => !AIR.includes(t)), 14, 'line'),
      wantSpec: '- - L L',
      noUp: false,
    },
    {
      num: 10,
      name: 'Counter plan',
      wants: weightedWants(
        levelId,
        difficulty,
        (c) => counterFor(L, c, powerPlanCtx),
        14,
        powerPlanCtx
      ),
      wantSpec: 'W W W C',
      noUp: false,
    },
    {
      num: 11,
      name: 'Intel cards',
      wants: weightedWants(
        levelId,
        difficulty,
        (c) => INTEL[c] || [],
        14,
        powerPlanCtx
      ),
      wantSpec: 'W W C -',
      noUp: false,
    },
    {
      num: 12,
      name: 'One of each',
      wants: D.map((t): PlanWant => ({ type: t, at: 'spread' })),
      wantSpec: 'W - L L',
      noUp: false,
    },
    {
      num: 13,
      name: 'Build only',
      wants: cyc(dmg, 24, 'line'),
      wantSpec: L.worldId === 'w1' ? '- - - -' : 'L L L L',
      noUp: true,
    },
    {
      num: 15,
      name: 'Strong and weak pairs',
      wants: cyc([price[0], price[price.length - 1]], 14, 'line'),
      wantSpec: 'W W C -',
      noUp: false,
    },
    {
      num: 16,
      name: 'Rift max stack',
      wants: cyc(dmg, 20, 'rift'),
      wantSpec: 'W W - L',
      noUp: false,
    },
  ];
}

export function testPlanStarts(
  levelId: LevelId,
  difficulty: DifficultyId,
  powerPlanCtx?: BotPowerPlanContext
): TowerPlanItem[][] {
  const out: TowerPlanItem[][] = [];
  for (const def of plansFor(levelId, difficulty, powerPlanCtx)) {
    if (!def.wants || def.wants.length === 0) continue;
    out.push(
      buildTestPlan(levelId, def.wants, 'tall', false, def.noUp, 3, powerPlanCtx)
    );
    out.push(
      buildTestPlan(levelId, def.wants, 'wide', false, def.noUp, 3, powerPlanCtx)
    );
  }
  return out;
}

export function verdictFor(want: string, s: RollSummary): TestPlanVerdict {
  if (want === '-') return 'info';
  const r = s.wins / s.n;
  if (want === 'W') return r >= 0.75 ? 'PASS' : 'FAIL';
  if (want === 'L' || want === 'N') return r <= 0.25 ? 'PASS' : 'FAIL';
  if (want === 'C') {
    return (r <= 0.75 || s.anchor <= 0.5) && (s.wins >= 1 || s.final >= s.n / 2)
      ? 'PASS'
      : r > 0.75
        ? 'FAIL (easy)'
        : 'FAIL (hopeless)';
  }
  return 'info';
}

function scorePlanSummary(s?: { wins: number; anchor: number }): number {
  return s ? s.wins * 10 + s.anchor : 0;
}

export interface RunTestPlansOptions {
  runId: number;
  levelIds: LevelId[];
  dialsByDifficulty?: Partial<Record<DifficultyId, SimDials>>;
  emit?: (msg: LabWorkerMessage) => void;
}

export function runTestPlans(options: RunTestPlansOptions): {
  resultsByLevel: Partial<Record<LevelId, LevelTestPlansResult>>;
  elapsedMs: number;
} {
  const { runId, levelIds, dialsByDifficulty, emit } = options;
  const send = (msg: LabWorkerMessage) => {
    if (emit) emit(msg);
  };

  const startedAt = performance.now();

  // Pre-count work units across all selected levels for an accurate progress bar
  const levelOrder = Object.keys(LEVELS).filter((k) => /^w\d/.test(k)) as LevelId[];
  const getLevelNewestAndOld = (levelId: LevelId) => {
    const lv = LEVELS[levelId];
    const prevId = levelOrder[levelOrder.indexOf(levelId) - 1];
    const newest: DefenderType[] = prevId
      ? lv.defenders.filter((t) => !LEVELS[prevId].defenders.includes(t))
      : [];
    const oldDefenders = levelOrder
      .filter((k) => LEVELS[k].worldId < lv.worldId)
      .flatMap((k) => LEVELS[k].defenders);
    const oldSet: DefenderType[] = lv.defenders.filter((t) => oldDefenders.includes(t));
    return { newest, oldSet };
  };

  let totalUnits = 0;
  for (const levelId of levelIds) {
    const lv = LEVELS[levelId];
    if (!lv) continue;
    const { newest, oldSet } = getLevelNewestAndOld(levelId);
    for (let di = 0; di < DIFFICULTY_ORDER.length; di++) {
      const diff = DIFFICULTY_ORDER[di];
      const defs = plansFor(levelId, diff);
      for (const def of defs) {
        if (!def.wants || def.wants.length === 0) continue;
        totalUnits += def.noUp ? 16 : 24;
      }
      if (diff === 'easy' || diff === 'normal') {
        for (const def of defs) {
          if ((def.num === 10 || def.num === 11) && def.wants && def.wants.length > 0) {
            totalUnits += 24;
          }
        }
      }
      totalUnits += 8; // strongest plan powers off
      totalUnits += 40; // Plan 14 Random (40 rolls)
      totalUnits += lv.defenders.length * 24; // Check 17 all one tower
      if (newest.length > 0) totalUnits += 24; // Check 19 newest only
      if (oldSet.length > 0) totalUnits += 24; // Check 20 old favorites
      totalUnits += lv.defenders.length * 24; // Check 18a leave one out estimate
      totalUnits += 240 + lv.defenders.length * 8; // Check 18b robot best + swaps
      totalUnits += 8; // Check 21 best known plan
    }
  }
  totalUnits = Math.max(1, totalUnits);

  let completedUnits = 0;
  const resultsByLevel: Partial<Record<LevelId, LevelTestPlansResult>> = {};

  for (const levelId of levelIds) {
    const level = LEVELS[levelId];
    if (!level) continue;

    const { newest, oldSet } = getLevelNewestAndOld(levelId);
    const usedOnNHE = new Set<DefenderType>();

    const levelStart = performance.now();
    const levelResult: LevelTestPlansResult = {
      levelId,
      plans: {},
      extras: {},
      towerChecks: {},
      alarms: [],
      completed: false,
    };

    const setPlanCell = (planNum: number, diff: DifficultyId, cell: TestPlanCellResult) => {
      if (!levelResult.plans[planNum]) levelResult.plans[planNum] = {};
      levelResult.plans[planNum]![diff] = cell;
    };

    const setExtraCell = (key: string, diff: DifficultyId, cell: TestPlanExtraRowCell) => {
      if (!levelResult.extras[key]) levelResult.extras[key] = {};
      levelResult.extras[key]![diff] = cell;
    };

    const recomputeAlarms = (includeUnused: boolean): string[] => {
      const alarms: string[] = [];
      // S-163: a creature with no INTEL entry makes the Intel cards and Counter plans skip it.
      for (const c of missingIntel(levelId)) {
        alarms.push(`WARNING no Intel entry: ${CREATURES[c]?.name ?? c} (Intel cards plan skips it)`);
      }
      const checksMap = levelResult.towerChecks || {};

      // 1. Too strong alone: Check 17 wins 6 or more of 8 on Hard or Expert
      for (const d of ['hard', 'expert'] as const) {
        const tc = checksMap[d];
        if (!tc) continue;
        for (const c17 of tc.check17) {
          if (c17.wins >= 6) {
            const towerName = DEFENDERS[c17.type as DefenderType]?.name ?? c17.type;
            alarms.push(
              `ALARM too strong alone: ${towerName} on ${DIFFICULTIES[d].label} (${c17.wins}/${c17.total})`
            );
          }
        }
      }

      // 2. Required tower: Easy, Normal, or Hard where some plan wins >= 6/8 and without t neither 5a nor 5b reaches 6
      for (const d of ['easy', 'normal', 'hard'] as const) {
        const tc = checksMap[d];
        if (!tc) continue;
        const somePlanWins =
          tc.check18PassingNames.length > 0 || tc.check18RobotBestWins >= 6;
        if (!somePlanWins) continue;

        for (const t of level.defenders) {
          const loo = tc.check18LeaveOneOut.find((e) => e.type === t);
          const wins5a = loo && loo.hasPassingPlans ? loo.wins : 0;
          const rw = tc.check18RobotWithout.find((e) => e.type === t);
          const wins5b = rw ? rw.winsWithout : tc.check18RobotBestWins;
          if (wins5a < 6 && wins5b < 6) {
            const towerName = DEFENDERS[t]?.name ?? t;
            const newSuffix = newest.includes(t) ? ' (new tower)' : '';
            alarms.push(
              `ALARM required tower: ${towerName} on ${DIFFICULTIES[d].label}${newSuffix}`
            );
          }
        }
      }

      // 3. Unused tower: not in any winning test plan (>= 6/8) and not in robot's best plan on Normal, Hard, and Expert
      if (includeUnused && checksMap.normal && checksMap.hard && checksMap.expert) {
        for (const t of level.defenders) {
          if (!usedOnNHE.has(t)) {
            const towerName = DEFENDERS[t]?.name ?? t;
            alarms.push(`ALARM unused tower: ${towerName}`);
          }
        }
      }

      return alarms;
    };

    for (let di = 0; di < DIFFICULTY_ORDER.length; di++) {
      const diff = DIFFICULTY_ORDER[di];
      const acc = TARGET_ACCURACY_BY_DIFF[diff];
      const diffDials = dialsByDifficulty?.[diff];
      const defs = plansFor(levelId, diff);
      const gotByNum: Partial<Record<number, BestVariantResult>> = {};

      for (const def of defs) {
        const want = def.wantSpec.split(' ')[di] || '-';
        if (!def.wants || def.wants.length === 0) {
          setPlanCell(def.num, diff, {
            planNum: def.num,
            planName: def.name,
            available: false,
            wins: 0,
            total: 8,
            anchorPct: 0,
            finalWaveCount: 0,
            towers: 0,
            unspent: 0,
            variant: '',
            want,
            verdict: 'info',
          });
          continue;
        }

        send({
          type: 'test_plans_progress',
          runId,
          completedUnits,
          totalUnits,
          levelId,
          difficulty: diff,
          label: `#${def.num} ${def.name}`,
        });

        const s = evaluateBestVariant(levelId, diff, def.wants, acc, def.noUp, diffDials);
        gotByNum[def.num] = s;
        completedUnits += def.noUp ? 16 : 24;

        setPlanCell(def.num, diff, {
          planNum: def.num,
          planName: def.name,
          available: true,
          wins: s.wins,
          total: s.n,
          anchorPct: s.anchor,
          finalWaveCount: s.final,
          towers: s.towers,
          unspent: s.unspent,
          variant: s.variant,
          want,
          verdict: verdictFor(want, s),
        });
      }

      // Plan 6 ('B' on Hard and Expert): passes only when it scores higher than BOTH Plan 3 and Plan 7
      const p6Cell = levelResult.plans[6]?.[diff];
      const p6Stats = gotByNum[6];
      if (p6Cell && p6Cell.available && p6Cell.want === 'B' && p6Stats) {
        p6Cell.verdict =
          scorePlanSummary(p6Stats) > Math.max(scorePlanSummary(gotByNum[3]), scorePlanSummary(gotByNum[7]))
            ? 'PASS'
            : 'FAIL';
      }

      // Extra rows: Plans 10 and 11 at 60% reading accuracy on Easy and Normal (want: W)
      for (const num of [10, 11] as const) {
        const def = defs.find((d) => d.num === num);
        const key = num === 10 ? 'p10_60' : 'p11_60';
        const label = `#${num} ${TEST_PLAN_NAMES[num]}, 60% reader`;
        if (def && def.wants && def.wants.length > 0 && (diff === 'easy' || diff === 'normal')) {
          send({
            type: 'test_plans_progress',
            runId,
            completedUnits,
            totalUnits,
            levelId,
            difficulty: diff,
            label,
          });
          const s60 = evaluateBestVariant(levelId, diff, def.wants, 0.6, false, diffDials);
          completedUnits += 24;
          setExtraCell(key, diff, {
            key,
            label,
            available: true,
            wins: s60.wins,
            total: s60.n,
            anchorPct: s60.anchor,
            verdict: verdictFor('W', s60),
          });
        } else {
          setExtraCell(key, diff, {
            key,
            label,
            available: false,
            wins: 0,
            total: 8,
          });
        }
      }

      // Extra row: strongest test plan of this difficulty run again with hero powers off
      const topEntry = (Object.values(gotByNum).filter(Boolean) as BestVariantResult[]).sort(
        (a, b) => scorePlanSummary(b) - scorePlanSummary(a)
      )[0];
      if (topEntry) {
        send({
          type: 'test_plans_progress',
          runId,
          completedUnits,
          totalUnits,
          levelId,
          difficulty: diff,
          label: 'Strongest plan (powers off)',
        });
        const noPowStats = summarizeRolls(
          level,
          TEST_PLAN_REPORT_SEEDS.map((x) =>
            runTestSim(levelId, diff, topEntry.plan, x, acc, {
              useHeroPowers: false,
              dials: diffDials,
            })
          )
        );
        completedUnits += 8;
        setExtraCell('strongest_nopow', diff, {
          key: 'strongest_nopow',
          label: 'Strongest test plan, powers off',
          available: true,
          wins: noPowStats.wins,
          total: noPowStats.n,
          anchorPct: noPowStats.anchor,
          withPowersWins: topEntry.wins,
          withPowersAnchorPct: topEntry.anchor,
        });
      }

      // Plan 14: 40 truly random plans per difficulty, one roll each (loose build rules)
      send({
        type: 'test_plans_progress',
        runId,
        completedUnits,
        totalUnits,
        levelId,
        difficulty: diff,
        label: '#14 Random',
      });
      let seed = 99 + di;
      const rnd = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      let randomWins = 0;
      const spots = samplePlacementSpots(levelId, 50);

      for (let i = 0; i < 40; i++) {
        const used = new Set<string>();
        const counts: Partial<Record<DefenderType, number>> = {};
        const plan: TowerPlanItem[] = [];
        let n = 0;

        for (let k = 0; k < 40 && plan.length < 14; k++) {
          const t = level.defenders[Math.floor(rnd() * level.defenders.length)];
          const pool = spots.filter((s) => s.kind === DEFENDERS[t].kind && !used.has(s.id));
          if (!pool.length || (counts[t] || 0) >= (DEFENDER_FIELD_LIMITS[t] ?? 99)) continue;
          const s = pool[Math.floor(rnd() * pool.length)];
          used.add(s.id);
          counts[t] = (counts[t] || 0) + 1;
          const upgrades: TowerUpgradeStep[] = [];
          const item: TowerPlanItem = {
            type: t,
            position: !level.freePlacement && s.padId ? s.padId : { u: s.u, v: s.v },
            buyBeforeWave: 1,
            order: n++,
            upgrades,
          };
          if (rnd() < 0.5) {
            upgrades.push(
              { level: 2, buyBeforeWave: 1, order: n++ },
              { level: 3, buyBeforeWave: 1, order: n++ }
            );
          }
          plan.push(item);
        }

        const rr = runTestSim(levelId, diff, plan, 31000 + i * 101, acc, {
          loose: true,
          dials: diffDials,
        });
        if (rr.win) randomWins += 1;
      }

      completedUnits += 40;
      const p14Verdict: TestPlanVerdict =
        diff === 'easy'
          ? randomWins >= 1
            ? 'PASS'
            : 'FAIL'
          : randomWins <= 4
            ? 'PASS'
            : 'FAIL';

      setPlanCell(14, diff, {
        planNum: 14,
        planName: 'Random',
        available: true,
        wins: randomWins,
        total: 40,
        anchorPct: 0,
        finalWaveCount: 0,
        towers: 0,
        unspent: 0,
        variant: 'random',
        want: diff === 'easy' ? '>=1' : '<=4',
        verdict: p14Verdict,
      });

      send({
        type: 'test_plans_progress',
        runId,
        completedUnits,
        totalUnits,
        levelId,
        difficulty: diff,
        label: '#14 Random',
      });

      // Track towers used in winning test plans (>= 6/8) on Normal, Hard, Expert for Unused Tower alarm
      if (diff === 'normal' || diff === 'hard' || diff === 'expert') {
        for (const def of defs) {
          const s = gotByNum[def.num];
          if (s && s.wins >= 6) {
            for (const item of s.plan) {
              usedOnNHE.add(item.type);
            }
          }
        }
      }

      // Collect passing plans (1 to 12, 15, 16 with >= 6/8 wins) for Check 18a
      const passing: { name: string; wants: PlanWant[] }[] = [];
      for (const def of defs) {
        if (def.wants && def.wants.length > 0 && !def.noUp) {
          const s = gotByNum[def.num];
          if (s && s.wins >= 6) {
            passing.push({ name: `#${def.num}`, wants: def.wants });
          }
        }
      }

      // Check 17: All one tower
      const check17: Check17TowerResult[] = [];
      for (const t of level.defenders) {
        send({
          type: 'test_plans_progress',
          runId,
          completedUnits,
          totalUnits,
          levelId,
          difficulty: diff,
          label: `#17 All one tower (${t})`,
        });
        const s = evaluateBestVariant(levelId, diff, cyc([t], 14, 'line'), acc, false, diffDials);
        completedUnits += 24;
        check17.push({
          type: t,
          wins: s.wins,
          total: s.n,
          anchorPct: s.anchor,
        });
      }

      // Check 19: Newest only
      let check19Newest: DifficultyTowerChecksResult['check19Newest'];
      if (newest.length > 0) {
        send({
          type: 'test_plans_progress',
          runId,
          completedUnits,
          totalUnits,
          levelId,
          difficulty: diff,
          label: `#19 Newest only (${newest.join(',')})`,
        });
        const s = evaluateBestVariant(levelId, diff, cyc(newest, 14, 'line'), acc, false, diffDials);
        completedUnits += 24;
        check19Newest = {
          types: [...newest],
          wins: s.wins,
          total: s.n,
        };
      }

      // Check 20: Old favorites
      let check20OldFavorites: DifficultyTowerChecksResult['check20OldFavorites'];
      if (oldSet.length > 0) {
        send({
          type: 'test_plans_progress',
          runId,
          completedUnits,
          totalUnits,
          levelId,
          difficulty: diff,
          label: '#20 Old favorites',
        });
        const s = evaluateBestVariant(levelId, diff, cyc(oldSet, 14, 'line'), acc, false, diffDials);
        completedUnits += 24;
        check20OldFavorites = {
          wins: s.wins,
          total: s.n,
        };
      }

      // Check 18a: Leave one out on every passing test plan (1..12, 15, 16)
      const check18LeaveOneOut: Check18LeaveOneOutEntry[] = [];
      for (const t of level.defenders) {
        send({
          type: 'test_plans_progress',
          runId,
          completedUnits,
          totalUnits,
          levelId,
          difficulty: diff,
          label: `#18 Leave one out (${t})`,
        });
        const sub = DMG.filter((x) => x !== t && level.defenders.includes(x));
        let w = 0;
        for (const p of passing) {
          let k = 0;
          const wants = p.wants.flatMap((x) =>
            x.type !== t
              ? [x]
              : sub.length
                ? [{ ...x, type: sub[k++ % sub.length] }]
                : []
          );
          const s = evaluateBestVariant(levelId, diff, wants, acc, false, diffDials);
          w = Math.max(w, s.wins);
          if (w >= 6) break;
        }
        completedUnits += 24;
        check18LeaveOneOut.push({
          type: t,
          wins: w,
          total: 8,
          hasPassingPlans: passing.length > 0,
        });
      }

      // Check 18b: Robot best plan at base seed 101, then swap each tower out
      send({
        type: 'test_plans_progress',
        runId,
        completedUnits,
        totalUnits,
        levelId,
        difficulty: diff,
        label: '#18 Robot best plan',
      });
      const rep = runBalanceBot({
        levelId,
        difficulty: diff,
        readingAccuracy: acc,
        randomPlans: MAIN_RANDOM_PLANS,
        topK: MAIN_TOP_K,
        refineRounds: MAIN_REFINE_ROUNDS,
        mutationsPerPlan: MAIN_MUTATIONS_PER_PLAN,
        wordRollSeeds: LAB_WORD_ROLL_SEEDS,
        useHeroPowers: true,
        seed: getLabCellSeed(101, levelId, di, LAB_ACCURACIES.indexOf(acc)),
        robotMode: 'mr_scott',
        startPlans: testPlanStarts(levelId, diff),
        dials: diffDials,
      });
      completedUnits += 240;

      const runRobotPlanRolls = (plan: TowerPlanItem[], saveHeroPowers: boolean) =>
        summarizeRolls(
          level,
          TEST_PLAN_REPORT_SEEDS.map((x) =>
            simulateBattle({
              levelId,
              difficulty: diff,
              towerPlan: plan,
              readingAccuracy: acc,
              dt: 0.05,
              seed: x,
              readMode: 'speak',
              playBonusSurge: false,
              maxWaves: 25,
              strictBuildOrder: false,
              validatePlacement: true,
              useHeroPowers: true,
              buyDuringWaves: true,
              spendLeftoverCrystals: true,
              preservePlanOrder: true,
              saveHeroPowersForFinal: saveHeroPowers,
              dials: diffDials,
            })
          )
        );

      const robotSavePowers = Boolean(rep.optimal.saveHeroPowers);
      const robotBest = runRobotPlanRolls(rep.optimal.plan, robotSavePowers);
      const robotBestTypes = Array.from(new Set(rep.optimal.plan.map((p) => p.type)));
      if (diff === 'normal' || diff === 'hard' || diff === 'expert') {
        for (const t of robotBestTypes) {
          usedOnNHE.add(t);
        }
      }

      const check18RobotWithout: Check18RobotWithoutEntry[] = [];
      for (const t of level.defenders) {
        if (!rep.optimal.plan.some((p) => p.type === t)) {
          completedUnits += 8;
          continue;
        }
        const kind = DEFENDERS[t].kind;
        const sub = DMG.filter(
          (x) => x !== t && level.defenders.includes(x) && x !== 'rail'
        );
        let k = 0;
        const swappedPlan = rep.optimal.plan.flatMap((p) =>
          p.type !== t
            ? [p]
            : kind === 'trail' || !sub.length
              ? []
              : [{ ...p, type: sub[k++ % sub.length] }]
        );
        const withoutStats = runRobotPlanRolls(swappedPlan, robotSavePowers);
        completedUnits += 8;
        check18RobotWithout.push({
          type: t,
          winsWithout: withoutStats.wins,
          winsWith: robotBest.wins,
          total: 8,
        });
      }

      // Check 21: Best known plan
      send({
        type: 'test_plans_progress',
        runId,
        completedUnits,
        totalUnits,
        levelId,
        difficulty: diff,
        label: '#21 Best known plan',
      });
      const savedBest = BEST_KNOWN_PLANS.find(
        (p) => p.levelId === levelId && p.difficulty === diff
      );
      let check21BestKnown: Check21BestKnownResult;
      if (savedBest) {
        const savedStats = runRobotPlanRolls(
          savedBest.plan,
          Boolean(savedBest.saveHeroPowers)
        );
        check21BestKnown = {
          hasSavedPlan: true,
          name: savedBest.name,
          wins: savedStats.wins,
          total: savedStats.n,
          anchorPct: savedStats.anchor,
          robotBestWins: robotBest.wins,
          robotBestAnchorPct: robotBest.anchor,
        };
      } else {
        check21BestKnown = {
          hasSavedPlan: false,
          total: 8,
          robotBestWins: robotBest.wins,
          robotBestAnchorPct: robotBest.anchor,
        };
      }
      completedUnits += 8;

      if (!levelResult.towerChecks) levelResult.towerChecks = {};
      levelResult.towerChecks[diff] = {
        difficulty: diff,
        check17,
        check19Newest,
        check20OldFavorites,
        check18PassingNames: passing.map((p) => p.name),
        check18LeaveOneOut,
        check18RobotBestWins: robotBest.wins,
        check18RobotBestAnchorPct: robotBest.anchor,
        check18RobotBestTypes: robotBestTypes,
        check18RobotWithout,
        check21BestKnown,
      };

      levelResult.alarms = recomputeAlarms(di === DIFFICULTY_ORDER.length - 1);

      send({
        type: 'test_plans_diff_done',
        runId,
        levelId,
        difficulty: diff,
        partial: {
          ...levelResult,
          plans: { ...levelResult.plans },
          extras: { ...levelResult.extras },
          towerChecks: { ...levelResult.towerChecks },
          alarms: [...(levelResult.alarms || [])],
        },
      });
    }

    levelResult.alarms = recomputeAlarms(true);
    levelResult.completed = true;
    levelResult.elapsedMs = Math.round(performance.now() - levelStart);
    resultsByLevel[levelId] = levelResult;

    send({
      type: 'test_plans_level_done',
      runId,
      result: levelResult,
    });
  }

  const elapsedMs = Math.round(performance.now() - startedAt);
  send({
    type: 'test_plans_done',
    runId,
    elapsedMs,
  });

  return { resultsByLevel, elapsedMs };
}

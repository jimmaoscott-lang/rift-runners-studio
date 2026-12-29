// Keep in sync with CanvasBattleEngine.ts combat rules.

import {
  CREATURE_HEALTH_SPREAD,
  CREATURES,
  CreatureDef,
  CreatureType,
  DEFENDERS,
  DefenderDef,
  DefenderLevelStats,
  DefenderType,
  DIFFICULTIES,
  DifficultyId,
  FORGE_CONFIG,
  CRYO_RULES,
  FROSTFANG_RULES,
  HARPOON_RULES,
  HEALER_RULES,
  isHealer,
  getLevelWaves,
  laserCannotHurt,
  zapCannotHurt,
  fireCannotHurt,
  arrowCannotHurt,
  railCannotHurt,
  RUNE_RULES,
  GLOW_RULES,
  phaseStops,
  CHARGE_RULES,
  MAGMA_RULES,
  HERO_POWER_ORDER,
  LEVIATHAN_RULES,
  ERUPTION_RULES,
  OVERLORD_RULES,
  KEEPER_RULES,
  HEART_RULES,
  startTargetMode,
  HERO_POWERS,
  HeroPowerId,
  LevelConfig,
  LevelId,
  LEVELS,
  trapPowerFor,
  PatternKey,
  WaveDef,
  WordEntry,
} from '../data/level1';
import {
  getGapExtra,
  getReadingExtrasRule,
  ORDER_WORD_EQ,
  ReadingExtrasRule,
  SCOUT_BONUS_WORD_EQ,
  SCOUT_QUESTION_WORD_EQ,
  SCOUT_READ_WORD_EQ,
  SEAL_WORD_EQ,
} from './readingExtras';
import { forgeCrystalState, forgeWordPay } from '../lib/crystalLimit';
import { ComebackQueue, focusCandidates, lockKeyFor, lockRuleFor, usesComeback } from '../lib/lockRule';
import { towerGroundReason, towerRoadReason } from '../game/buildGround';

export type SimDamageType =
  | 'arrow'
  | 'fire'
  | 'electric'
  | 'frost'
  | 'gravity'
  | 'physical'
  | 'rail'
  | 'acid'
  | 'laser'
  | 'true';

export interface SimExtraDefenderDef extends Omit<DefenderDef, 'id'> {
  id: string;
  behavior?: DefenderType;
  damageType?: SimDamageType;
  airOnly?: boolean;
  groundOnly?: boolean;
  airBonus?: number;
  fieldLimit?: number;
  detects?: boolean;
  slowsAir?: boolean;
  /** Fix round 3: seconds a phase creature stays solid after this tower hits it (Power Plan rules only). */
  breaksPhase?: number;
}

export interface SimExtraCreatureDef extends Omit<CreatureDef, 'id' | 'splitsInto'> {
  id: string;
  splitsInto?: { type: string; count: number };
  laserResist?: number;
  physResist?: number;
  railProof?: boolean;
  frostWeak?: number;
  healer?: number;
  camo?: boolean;
  shielded?: boolean;
  runeShield?: boolean;
  phase?: boolean;
}

// Logical 16:9 coordinate space & world-unit scale (CanvasBattleEngine.ts lines 99-100, 480)
const MAP_W = 1600;
const MAP_H = 900;
const RANGE_UNIT_PX = 26;
const PATH_UNIT_FACTOR = 0.055; // CanvasBattleEngine.ts line 2171

// Shared trail defender placement rules (used by both CanvasBattleEngine and Balance Lab)
export const TRAIL_MIN_PROGRESS = 0.25;
// Fix round 4 (Dec 8, 2026): most crystals a wave's kills can pay (Mr. Scott's Dec 4 economy, by world on Dec 8):
// 40 in Worlds 1 to 3, then 15% more each world (46, 53, 61, 70, 80 for Worlds 4 to 8).
export const WAVE_KILL_CAP = 40;
export function waveKillCapForWorld(worldId: string): number {
  const worldNum = Number(String(worldId).replace('w', '')) || 1;
  return Math.round(WAVE_KILL_CAP * (worldNum <= 3 ? 1 : Math.pow(1.15, worldNum - 3)));
}
export const DEFENDER_FIELD_LIMITS: Partial<Record<DefenderType, number>> = {
  golem: 2,
  spike: 2,
  rail: 3,
  // S-198: Poison Fog, at most 2 (the game reads this list too).
  fog: 2,
  // S-269: Shock Trap, at most 2 (the game reads this list too).
  shocktrap: 2,
  // S-205: Net Boat, at most 2 (the game reads this list too).
  net: 2,
  // S-306: Sonic Cannon, at most 2 (the game reads this list too).
  sonic: 2,
  // S-373: Chrono Tower, at most 2 (the game reads this list too). Three or four held Expert with only road traps.
  chrono: 2,
  // S-437: Phase Sniper, at most 3 (the game reads this list too).
  phasesniper: 3,
};

export type TargetPriority = 'first' | 'last' | 'strong';
export type ReadingAccuracy = 0.4 | 0.6 | 0.8 | 1.0 | number;

export type TowerPosition =
  | string
  | { padId: string }
  | { u: number; v: number }
  | { x: number; y: number };

export interface TowerUpgradeStep {
  /** Upgrade base level (2 or 3). */
  level?: 2 | 3;
  /** Choose Level 4 specialization ('a' or 'b'). Automatically requires Level 3. */
  spec?: 'a' | 'b';
  /** 1-indexed wave number before which to purchase this upgrade. Defaults to the tower's buyBeforeWave. */
  buyBeforeWave?: number;
  /** Optional explicit action order when preservePlanOrder is enabled. */
  order?: number;
}

export interface TowerPlanItem {
  /** Optional label/id for diagnostics. */
  id?: string;
  type: DefenderType;
  /** Fixed pad ID (e.g. 't1'), normalized { u, v } in 0..1, or logical { x, y } in 1600x900 space. */
  position: TowerPosition;
  /** 1-indexed wave number before which to build this defender (default: 1). */
  buyBeforeWave?: number;
  /** Ordered upgrade / specialization steps for this defender. */
  upgrades?: TowerUpgradeStep[];
  /** Optional target mode override (defaults to 'strong' for rail, 'first' otherwise). */
  targetMode?: TargetPriority;
  /** Optional 1-indexed wave number before which to sell this defender (70% crystal refund). */
  sellBeforeWave?: number;
  /** Optional explicit action order for the build step when preservePlanOrder is enabled. */
  order?: number;
  /** Reserve tower built early once every built tower is maxed. */
  reserve?: boolean;
}

export interface SimDials {
  healthPct?: number;
  speedPct?: number;
  countPct?: number;
  extraWords?: number;
}

export interface SimInput {
  levelId: LevelId;
  difficulty: DifficultyId;
  towerPlan: TowerPlanItem[];
  readingAccuracy: ReadingAccuracy;
  /** Fixed simulation time step in seconds (default: 0.05). */
  dt?: number;
  /** Deterministic PRNG seed (default: 1). */
  seed?: number;
  /** Clean real-word payout mode: 'speak' (18) or 'tap' (12). Default: 'speak'. */
  readMode?: 'speak' | 'tap';
  /** If true, continues into Bonus Surge waves after clearing the Final Wave. Default: false. */
  playBonusSurge?: boolean;
  /** Safety cap on total waves simulated (prevents infinite endless waves at low accuracy). Default: 25. */
  maxWaves?: number;
  /** Safety cap on seconds per wave. Default: 600. */
  maxWaveDuration?: number;
  /** When true, waits to afford the next scheduled action instead of skipping to cheaper later ones. Default: true. */
  strictBuildOrder?: boolean;
  /** When true, enforces map pad kinds & free-placement geometry rules. Default: true. */
  validatePlacement?: boolean;
  /** Optional builder difficulty dials (defaults to 100/100/100/0). */
  dials?: SimDials;
  /** Optional override for level.startCrystals (used by Balance Lab what-if probes). */
  overrideStartCrystals?: number;
  /** Optional override for level.balance[difficulty] (used by Balance Lab what-if probes). */
  overrideBalanceScale?: number;
  /** When true, automatically casts charged Hero Powers (Rally, Meteor, Freeze). Default: true. */
  useHeroPowers?: boolean;
  /** When true, checks every 0.5s during waves to buy affordable planned builds/upgrades (including next wave). Default: false. */
  buyDuringWaves?: boolean;
  /** When true, spends leftover crystals before every wave on cheapest affordable upgrades of owned defenders. Default: false. */
  spendLeftoverCrystals?: boolean;
  /** When true, keeps each plan's own build/upgrade order within a wave instead of sorting all builds before upgrades. Default: false. */
  preservePlanOrder?: boolean;
  /** When true, holds Rally, Meteor, and Freeze until the Final Wave (and Bonus waves). Default: false. */
  saveHeroPowersForFinal?: boolean;
  /** Optional Lab-only extra defender definitions (never touches game DEFENDERS). */
  extraDefenders?: Record<string, SimExtraDefenderDef>;
  /** Optional Lab-only extra creature definitions (never touches game CREATURES). */
  extraCreatures?: Record<string, SimExtraCreatureDef>;
  /** Optional Lab-only level config (used by Power Plan W4 stand-in levels). */
  extraLevel?: LevelConfig;
  /** Enable Power Plan rules (W4 economy, lockedSpecs, Grounding Nets, Overcharge Beam pierce). Default: false. */
  powerPlanRules?: boolean;
}

export interface SimCombatReport {
  /** Kills per weapon type for damage weapons (plus hero/forge blasts). */
  killsByWeapon: Record<string, number>;
  /** Unique creatures slowed or held per support weapon type (instead of kills). */
  supportByWeapon: Record<string, number>;
  /** Total actual HP removed per weapon type (rounded to 1 decimal). */
  damageByWeapon: Record<string, number>;
  /** Net crystals spent on each weapon type during the run. */
  crystalsSpentByWeapon: Record<string, number>;
  /** Normalized trail positions (0 = rift, 1 = anchor) for each placed defender by type. */
  trailPositionsByWeapon: Record<string, number[]>;
  /** Creatures that reached the Anchor, keyed by creature type. */
  leakedByCreature: Record<string, number>;
}

export interface WaveSnapshot {
  wave: number;
  isFinalWave: boolean;
  isBonusWave: boolean;
  bonusWaveNum: number;
  anchorAfter: number;
  anchorLost: number;
  crystalsBeforeReading: number;
  crystalsFromReading: number;
  crystalsFromLocks: number;
  crystalsSpent: number;
  crystalsFromKills: number;
  crystalsFromWaveBonus: number;
  crystalsAfter: number;
  kills: number;
  durationSec: number;
  locksReady: boolean;
  // S-161: closest call, the furthest share of the road (0 to 1) any creature reached this wave. 1 = a leak.
  closest?: number;
  defendersBuilt: number;
  upgradesBought: number;
  /** Lab only (S-124): crystals from battle orders, scout reports and the Rift Seal in this gap.
   *  Already included in crystalsFromReading. Present only on levels that have these extras. */
  crystalsFromExtras?: number;
}

export interface SimResult {
  win: boolean;
  outcome: 'win' | 'loss' | 'max_waves' | 'wave_timeout';
  stars: number;
  levelId: LevelId;
  difficulty: DifficultyId;
  readingAccuracy: number;
  wavesCleared: number;
  totalWavesRun: number;
  finalAnchor: number;
  maxAnchor: number;
  finalCrystals: number;
  totalKills: number;
  totalShards: number;
  totalWordsRead: number;
  totalCleanReads: number;
  megaForges: number;
  locksSealed: PatternKey[];
  locksReady: boolean;
  bonusWavesCleared: number;
  bonusTotal: number;
  bonusCompleted: boolean;
  bonusAnchorFell: boolean;
  powersUsed: number;
  leakedByType: Partial<Record<CreatureType, { count: number; anchorDmg: number }>>;
  combatReport: SimCombatReport;
  waves: WaveSnapshot[];
  placementWarnings: string[];
}

// --- Internal Runtime Types (mirroring CanvasBattleEngine.ts lines 102-280) ---

interface Vec2 {
  x: number;
  y: number;
}

interface PadRuntime {
  id: string;
  kind: 'tower' | 'trail';
  x: number;
  y: number;
  s: number;
  def: DefenderRuntime | null;
}

interface DefenderRuntime {
  id: string;
  /** S-152B Frost Breath: the tower does nothing until the sim clock passes this. */
  frozenUntil?: number;
  planIndex: number;
  type: DefenderType;
  pad: PadRuntime;
  level: number;
  spec: 'a' | 'b' | null;
  targetMode: TargetPriority;
  spent: number;
  cd: number;
  freezeCd: number;
  hp: number;
  maxHp: number;
  downTimer: number;
  holding: CreatureRuntime[];
  facingLeft: boolean;
  beamTargetId?: string | null;
  beamStacks?: number;
  pullCd?: number;
  zapCd?: number;
}

interface CreatureRuntime {
  id: string;
  // S-161: which road the creature walks.
  pathIdx?: number;
  /** S-152B Frost Ward: seconds of ice shell left (adds armor; any fire hit melts it). */
  frostWard?: number;
  type: CreatureType;
  cfg: SimExtraCreatureDef;
  s: number;
  lane: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  speed: number;
  anchorDmg: number;
  shards: number;
  hitDmg: number;
  alive: boolean;
  slowMult: number;
  slowTimer: number;
  freezeTimer: number;
  freezeImmuneTimer: number;
  pullImmuneTimer: number;
  armorShredTimer: number;
  corrodeTimer: number;
  burnTimer: number;
  /** S-400 Gamma Ray: seconds of glow left, and its harm a second. */
  glowT?: number;
  glowDps?: number;
  glowOwner?: string;
  foamTimer: number;
  foamSlow: number;
  foamBurnDps: number;
  foamAge: number;
  foamOwnerType?: string;
  shieldTimer: number;
  abilityCd: number;
  dashTimer: number;
  summonsUsed: number;
  heldBy: DefenderRuntime | null;
  attackCd: number;
  groundUntil: number;
  groundNext: number;
  phaseBrokenUntil: number;
  /** S-437: the Vault Keeper is sand until this time (KEEPER_RULES). */
  sandUntil?: number;
  supportTrackedBy: Set<string>;
}

interface ProjectileRuntime {
  kind: 'arrow' | 'ember' | 'acid' | 'foam';
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  target: CreatureRuntime;
  progress: number;
  duration: number;
  dmg: number;
  splashRadius?: number;
  armorShred?: number;
  maxHits?: number;
  foam?: number;
  foamSlow?: number;
  burnDps?: number;
  glowDps?: number;
  glowSec?: number;
  // S-235: a Cryo Cannon shell slows the ground creatures in its blast by this share.
  chill?: number;
  owner?: DefenderRuntime;
}

interface SpawnTicket {
  type: CreatureType;
  at: number;
  hpMult: number;
  path?: number;
}

interface MeteorRuntime {
  tx: number;
  ty: number;
  age: number;
  life: number;
  impacted: boolean;
}

type PlanAction =
  | { kind: 'build'; planIndex: number; buyBeforeWave: number; order: number }
  | { kind: 'upgrade'; planIndex: number; level?: 2 | 3; spec?: 'a' | 'b'; buyBeforeWave: number; order: number }
  | { kind: 'sell'; planIndex: number; buyBeforeWave: number; order: number };

// --- Deterministic PRNG (Mulberry32) ---

function createRng(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- SmoothPath (copied exactly from CanvasBattleEngine.ts lines 282-381) ---

class SmoothPath {
  private samples: Vec2[] = [];
  private cumLen: number[] = [];
  private segDx: number[] = [];
  private segDy: number[] = [];
  private segTx: number[] = [];
  private segTy: number[] = [];
  public totalLen = 1;

  constructor(uvs: [number, number][]) {
    const pts = uvs.map(([u, v]) => ({ x: u * MAP_W, y: v * MAP_H }));
    const stepsPerSeg = 20;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let st = 0; st < stepsPerSeg; st++) {
        const t = st / stepsPerSeg;
        this.samples.push(this.catmullRom(p0, p1, p2, p3, t));
      }
    }
    this.samples.push(pts[pts.length - 1]);

    let acc = 0;
    this.cumLen.push(0);
    for (let i = 1; i < this.samples.length; i++) {
      const dx = this.samples[i].x - this.samples[i - 1].x;
      const dy = this.samples[i].y - this.samples[i - 1].y;
      acc += Math.hypot(dx, dy);
      this.cumLen.push(acc);
    }
    this.totalLen = Math.max(1, acc);
    for (let i = 0; i < this.samples.length - 1; i++) {
      const dx = this.samples[i + 1].x - this.samples[i].x;
      const dy = this.samples[i + 1].y - this.samples[i].y;
      const d = Math.hypot(dx, dy) || 1;
      this.segDx.push(dx);
      this.segDy.push(dy);
      this.segTx.push(dx / d);
      this.segTy.push(dy / d);
    }
  }

  private catmullRom(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
    const t2 = t * t;
    const t3 = t2 * t;
    return {
      x:
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
      y:
        0.5 *
        (2 * p1.y +
          (-p0.y + p2.y) * t +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
    };
  }

  pointAt(s: number): { x: number; y: number; tx: number; ty: number } {
    const clamped = Math.max(0, Math.min(1, s));
    const target = clamped * this.totalLen;
    let lo = 0;
    let hi = this.cumLen.length - 1;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (this.cumLen[mid] <= target) lo = mid;
      else hi = mid;
    }
    const segLen = Math.max(0.0001, this.cumLen[hi] - this.cumLen[lo]);
    const frac = (target - this.cumLen[lo]) / segLen;
    const a = this.samples[lo];
    if (hi !== lo + 1) {
      // Only possible on a path with a single sample; keep the original arithmetic.
      const b = this.samples[hi];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      return { x: a.x + dx * frac, y: a.y + dy * frac, tx: dx / d, ty: dy / d };
    }
    return {
      x: a.x + this.segDx[lo] * frac,
      y: a.y + this.segDy[lo] * frac,
      tx: this.segTx[lo],
      ty: this.segTy[lo],
    };
  }

  nearestS(x: number, y: number): number {
    return this.nearestPoint(x, y).s;
  }

  nearestPoint(x: number, y: number): { x: number; y: number; s: number; dist: number } {
    let bestIdx = 0;
    let bestD2 = Infinity;
    for (let i = 0; i < this.samples.length; i++) {
      const dx = this.samples[i].x - x;
      const dy = this.samples[i].y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestIdx = i;
      }
    }
    const pt = this.samples[bestIdx];
    return {
      x: pt.x,
      y: pt.y,
      s: this.cumLen[bestIdx] / this.totalLen,
      dist: Math.sqrt(bestD2),
    };
  }
}

// --- Reading & Pattern Helpers (matching RuneForgePanel.tsx & metrics.ts) ---

function getWordPattern(entry: WordEntry, fallback: PatternKey): PatternKey {
  if (entry.pattern) return entry.pattern;
  const m = entry.w.match(/[aeiou]/);
  return (m ? m[0] : fallback) as PatternKey;
}

// --- Headless Battle Simulator ---

// Immutable per-level path cache for fast repeated simulations
const PATH_CACHE = new Map<string, SmoothPath>();
const RIVER_PATH_CACHE = new Map<string, SmoothPath | null>();

function getCachedPath(level: LevelConfig): SmoothPath {
  let cached = PATH_CACHE.get(level.id);
  if (!cached) {
    cached = new SmoothPath(level.pathUv);
    PATH_CACHE.set(level.id, cached);
  }
  return cached;
}

function getCachedRiverPath(level: LevelConfig): SmoothPath | null {
  if (!RIVER_PATH_CACHE.has(level.id)) {
    RIVER_PATH_CACHE.set(level.id, level.riverUv.length >= 2 ? new SmoothPath(level.riverUv) : null);
  }
  return RIVER_PATH_CACHE.get(level.id) ?? null;
}

// Same answer as Math.hypot(dx, dy) <= r (r must be 0 or more). The squared test settles every case
// except a hair-thin band at the edge, where the original Math.hypot test decides.
function within(dx: number, dy: number, r: number): boolean {
  const d2 = dx * dx + dy * dy;
  const r2 = r * r;
  if (d2 > r2 * 1.000001) return false;
  if (d2 < r2 * 0.999999) return true;
  return Math.hypot(dx, dy) <= r;
}

// Same answer as Math.hypot(dx, dy) < r.
function withinStrict(dx: number, dy: number, r: number): boolean {
  const d2 = dx * dx + dy * dy;
  const r2 = r * r;
  if (d2 > r2 * 1.000001) return false;
  if (d2 < r2 * 0.999999) return true;
  return Math.hypot(dx, dy) < r;
}

// S-136 camo rule. A creature with cfg.camo can be picked as a target only while it is inside
// the detection ring (a detecting defender's current range) of at least one defender whose def has
// detects: true (the Sentinel Lens). Used at every target pick. Splash, trail defenders, slows and
// pools do not pick a target and still hit it.
export interface CamoRing {
  x: number;
  y: number;
  r: number;
}
export function camoVisible(
  cr: { x: number; y: number; cfg: { camo?: boolean } },
  rings: ReadonlyArray<CamoRing>
): boolean {
  if (!cr.cfg.camo) return true;
  for (const ring of rings) {
    if (within(cr.x - ring.x, cr.y - ring.y, ring.r)) return true;
  }
  return false;
}

class HeadlessBattleSim {
  private readonly level: LevelConfig;
  private detectRings: CamoRing[] = [];
  private readonly difficulty: DifficultyId;
  private readonly accuracy: number;
  private readonly dt: number;
  private readonly readMode: 'speak' | 'tap';
  private readonly playBonusSurge: boolean;
  private readonly maxWaves: number;
  private readonly maxWaveDuration: number;
  private readonly strictBuildOrder: boolean;
  private readonly validatePlacement: boolean;
  private readonly dial: { healthPct: number; speedPct: number; countPct: number; extraWords: number };
  private readonly overrideBalanceScale?: number;
  private readonly useHeroPowers: boolean;
  private readonly buyDuringWaves: boolean;
  private readonly spendLeftoverCrystals: boolean;
  private readonly preservePlanOrder: boolean;
  private readonly saveHeroPowersForFinal: boolean;
  private readonly extraDefenders?: Record<string, SimExtraDefenderDef>;
  private readonly extraCreatures?: Record<string, SimExtraCreatureDef>;
  private readonly powerPlanRules: boolean;
  private readonly payMult: number;
  private readonly waveKillCap: number;
  private curDef: DefenderRuntime | null = null;
  private simClock = 0;
  private readonly rng: () => number;
  private readonly hpRng: () => number;
  // Reading extras (S-124): battle orders, scout reports, Rift Seal. Own random stream.
  private readonly extras: ReadingExtrasRule | null;
  private readonly extrasRng: () => number;
  private readonly extrasWaveCount: number;
  private sealPaid = false;

  private readonly path: SmoothPath;
  private readonly riverPath: SmoothPath | null;
  private readonly riftPos: Vec2;
  private readonly campPos: Vec2;
  private readonly wardenPos: Vec2;

  private pads: PadRuntime[] = [];
  private defenders: DefenderRuntime[] = [];
  private defendersByPlan = new Map<number, DefenderRuntime>();
  private creatures: CreatureRuntime[] = [];
  private projectiles: ProjectileRuntime[] = [];
  private meteors: MeteorRuntime[] = [];
  private spawnQueue: SpawnTicket[] = [];
  private idCounter = 1;

  // Gameplay state
  private crystals: number;
  private anchor: number;
  private wave = 0;
  private finalWave = false;
  private bankedWin = false;
  private bankedStars = 0;
  private bankedAnchor = 0;
  private bonusActive = false;
  private bonusWave = 0;
  private bonusWavesCleared = 0;
  private bonusAnchorFell = false;
  private waveClock = 0;
  private kills = 0;
  private shards = 0;
  private done = false;
  private win = false;
  private outcome: 'win' | 'loss' | 'max_waves' | 'wave_timeout' = 'loss';

  // Hero powers state (CanvasBattleEngine.ts lines 435-437, 451)
  private powers: Record<HeroPowerId, number> = { rally: 0, meteor: 0, freeze: 0 };
  private rallyTimer = 0;
  private freezeTimer = 0;
  private powersUsed = 0;

  // Per-wave & leak telemetry counters
  private waveKills = 0;
  private waveKillCrystals = 0;
  private leakedByType: Partial<Record<CreatureType, { count: number; anchorDmg: number }>> = {};
  private killsByWeapon: Record<string, number> = {};
  private supportByWeapon: Record<string, number> = {};
  private damageByWeapon: Record<string, number> = {};
  private crystalsSpentByWeapon: Record<string, number> = {};
  private trailPositionsByWeapon: Record<string, number[]> = {};

  // Forge reading & lock state
  private streak = 0;
  private totalWordsRead = 0;
  private totalCleanReads = 0;
  private megaForges = 0;
  private recentWords: string[] = [];
  private patternReads = new Map<PatternKey, boolean[]>();
  private sealedLocks = new Set<PatternKey>();
  // S-195: missed words come back 3 words later on Easy and Normal (src/lib/lockRule.ts).
  private comeback = new ComebackQueue();
  private locksReady = false;

  // Tower plan state
  private readonly plan: TowerPlanItem[];
  private pendingActions: PlanAction[] = [];
  private placementWarnings: string[] = [];
  private waveSnapshots: WaveSnapshot[] = [];

  constructor(input: SimInput) {
    const level = input.extraLevel ?? LEVELS[input.levelId];
    if (!level) {
      throw new Error(`Unknown levelId "${input.levelId}". Available: ${Object.keys(LEVELS).join(', ')}`);
    }

    this.level = level;
    this.difficulty = input.difficulty;
    this.accuracy = Math.max(0, Math.min(1, input.readingAccuracy));
    this.dt = input.dt && input.dt > 0 ? input.dt : 0.05;
    this.readMode = input.readMode ?? 'speak';
    this.playBonusSurge = Boolean(input.playBonusSurge);
    this.maxWaves = input.maxWaves ?? 25;
    this.maxWaveDuration = input.maxWaveDuration ?? 600;
    this.strictBuildOrder = input.strictBuildOrder ?? true;
    this.validatePlacement = input.validatePlacement ?? true;
    this.dial = {
      healthPct: input.dials?.healthPct ?? 100,
      speedPct: input.dials?.speedPct ?? 100,
      countPct: input.dials?.countPct ?? 100,
      extraWords: input.dials?.extraWords ?? 0,
    };
    this.overrideBalanceScale = input.overrideBalanceScale;
    this.useHeroPowers = input.useHeroPowers ?? true;
    this.buyDuringWaves = Boolean(input.buyDuringWaves);
    this.spendLeftoverCrystals = Boolean(input.spendLeftoverCrystals);
    this.preservePlanOrder = Boolean(input.preservePlanOrder);
    this.saveHeroPowersForFinal = Boolean(input.saveHeroPowersForFinal);
    this.extraDefenders = input.extraDefenders;
    this.extraCreatures = input.extraCreatures;
    // S-163: World 4 rules. A real World 4+ level runs the Power Plan's rules (reading pay x1.15 a world, Overcharge
    // pierces armor, the rest as planned), so the Lab plays it the way the game now does. Worlds 1 to 3 unchanged.
    this.powerPlanRules = Boolean(input.powerPlanRules) || (Number(String(level.worldId).replace('w', '')) || 1) >= 4;
    if (this.powerPlanRules) {
      const worldNum = Number(String(level.worldId).replace('w', '')) || 1;
      this.payMult = worldNum <= 3 ? 1 : Math.pow(1.15, worldNum - 3);
      this.waveKillCap = Math.round(40 * this.payMult);
    } else {
      this.payMult = 1;
      this.waveKillCap = waveKillCapForWorld(level.worldId);
    }
    this.rng = createRng(input.seed ?? 1);
    this.hpRng = createRng((((input.seed ?? 1) ^ 0x5bd1e995) >>> 0) || 7);
    this.extras = getReadingExtrasRule(level);
    this.extrasRng = createRng((((input.seed ?? 1) ^ 0x2c1b3c6d) >>> 0) || 11);
    this.extrasWaveCount = Math.max(getLevelWaves(level, this.difficulty).length, level.minWaves);

    this.crystals = input.overrideStartCrystals ?? level.startCrystals;
    this.anchor = level.anchor;

    this.path = getCachedPath(level);
    // S-161: every road (a level can have two rift openings).
    this.paths = [this.path, ...(level.extraPathsUv || []).map((u) => new SmoothPath(u))];
    this.riverPath = getCachedRiverPath(level);
    this.riftPos = { x: level.riftUv[0] * MAP_W, y: level.riftUv[1] * MAP_H };
    this.campPos = { x: level.campUv[0] * MAP_W, y: level.campUv[1] * MAP_H };
    this.wardenPos = { x: level.wardenUv[0] * MAP_W, y: level.wardenUv[1] * MAP_H };

    for (const pat of level.vowels) {
      this.patternReads.set(pat, []);
    }

    this.plan = input.towerPlan;
    this.initPads();
    this.buildActionQueue();
  }

  private getDefenderDef(type: string): SimExtraDefenderDef {
    return (
      this.extraDefenders?.[type] ??
      (DEFENDERS as Record<string, SimExtraDefenderDef>)[type]
    );
  }

  private getBehavior(type: string): DefenderType {
    return this.getDefenderDef(type)?.behavior ?? (type as DefenderType);
  }

  private getCreatureDef(type: string): SimExtraCreatureDef {
    return (
      this.extraCreatures?.[type] ??
      (CREATURES as Record<string, SimExtraCreatureDef>)[type]
    );
  }

  private isCreatureFlying(cr: CreatureRuntime): boolean {
    return (
      Boolean(cr.cfg.flying) &&
      // S-152B: the Frostfang Wyrm is on the ground during a swoop and after its wing is torn (real levels too).
      // S-205: Grounding Nets pull a flier down in real levels too (groundUntil is set only by the Wyrm and the Net Boat).
      !(cr.groundUntil > this.simClock)
    );
  }

  private getWeaponTrackingKind(type: string): 'kills' | 'slowed' | 'held' {
    const base = this.getDefenderDef(type)?.levels[0];
    if (!base) return 'kills';
    // S-235: the Cryo Cannon slows, but it is a damage tower: it counts kills.
    if (type === 'cryo') return 'kills';
    if ((base.hold ?? 0) > 0) return 'held';
    if ((base.slow ?? 0) > 0) return 'slowed';
    return 'kills';
  }

  private recordSupport(type: string, cr: CreatureRuntime): void {
    if (this.getWeaponTrackingKind(type) === 'kills') return;
    if (cr.supportTrackedBy.has(type)) return;
    cr.supportTrackedBy.add(type);
    this.supportByWeapon[type] = (this.supportByWeapon[type] ?? 0) + 1;
  }

  private recordKill(source: string): void {
    if (source !== 'meteor' && source !== 'megaForge' && this.getWeaponTrackingKind(source) !== 'kills') {
      return;
    }
    this.killsByWeapon[source] = (this.killsByWeapon[source] ?? 0) + 1;
  }

  private initPads() {
    // CanvasBattleEngine.ts lines 539-556
    if (this.level.freePlacement) {
      this.pads = [];
      return;
    }
    this.pads = this.level.pads.map((p) => {
      const x = p.u * MAP_W;
      const y = p.v * MAP_H;
      return {
        id: p.id,
        kind: p.kind,
        x,
        y,
        s: p.kind === 'trail' ? this.nearestAny(x, y).s : 0,
        def: null,
      };
    });
  }

  private buildActionQueue() {
    const actions: PlanAction[] = [];
    let order = 0;

    for (let i = 0; i < this.plan.length; i++) {
      const item = this.plan[i];
      const buildWave = Math.max(1, item.buyBeforeWave ?? 1);
      const buildOrder =
        this.preservePlanOrder && item.order !== undefined ? item.order : order++;
      actions.push({
        kind: 'build',
        planIndex: i,
        buyBeforeWave: buildWave,
        order: buildOrder,
      });

      if (item.upgrades && item.upgrades.length > 0) {
        for (const up of item.upgrades) {
          const upOrder =
            this.preservePlanOrder && up.order !== undefined ? up.order : order++;
          actions.push({
            kind: 'upgrade',
            planIndex: i,
            level: up.level,
            spec: up.spec,
            buyBeforeWave: Math.max(buildWave, up.buyBeforeWave ?? buildWave),
            order: upOrder,
          });
        }
      }

      if (item.sellBeforeWave !== undefined) {
        actions.push({
          kind: 'sell',
          planIndex: i,
          buyBeforeWave: Math.max(buildWave + 1, item.sellBeforeWave),
          order: order++,
        });
      }
    }

    if (this.preservePlanOrder) {
      const sellFirst = (k: PlanAction['kind']) => (k === 'sell' ? 0 : 1);
      actions.sort(
        (a, b) =>
          a.buyBeforeWave - b.buyBeforeWave ||
          sellFirst(a.kind) - sellFirst(b.kind) ||
          a.order - b.order
      );
    } else {
      const kindRank = (k: PlanAction['kind']) => (k === 'sell' ? 0 : k === 'build' ? 1 : 2);
      actions.sort(
        (a, b) =>
          a.buyBeforeWave - b.buyBeforeWave ||
          kindRank(a.kind) - kindRank(b.kind) ||
          a.order - b.order
      );
    }
    this.pendingActions = actions;
  }

  // --- Geometry & Placement Validation (CanvasBattleEngine.ts lines 699-836) ---

  private isInsideNoBuildPoly(
    wx: number,
    wy: number,
    points: [number, number][],
    marginPx = 12
  ): boolean {
    if (points.length < 3) return false;
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const xi = points[i][0] * MAP_W;
      const yi = points[i][1] * MAP_H;
      const xj = points[j][0] * MAP_W;
      const yj = points[j][1] * MAP_H;

      const dx = xj - xi;
      const dy = yj - yi;
      const lenSq = dx * dx + dy * dy;
      const t = lenSq > 0 ? Math.max(0, Math.min(1, ((wx - xi) * dx + (wy - yi) * dy) / lenSq)) : 0;
      const dist = Math.hypot(wx - (xi + t * dx), wy - (yi + t * dy));
      if (dist < marginPx) return true;

      const intersect = yi > wy !== yj > wy && wx < ((xj - xi) * (wy - yi)) / (yj - yi + 1e-9) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  private evaluateFreePlacement(
    wx: number,
    wy: number,
    type: DefenderType
  ): { x: number; y: number; s: number; valid: boolean; reason?: string; kind: 'tower' | 'trail' } {
    const cfg = this.getDefenderDef(type);
    const nearest = cfg.kind === 'trail' ? this.laterPass(wx, wy, this.nearestAny(wx, wy)) : this.nearestAny(wx, wy);

    if (cfg.kind === 'trail') {
      const px = nearest.x;
      const py = nearest.y;
      const u = px / MAP_W;
      const v = py / MAP_H;
      if (nearest.dist > 68) {
        return { x: wx, y: wy, s: nearest.s, valid: false, reason: 'Place on trail', kind: 'trail' };
      }
      if (nearest.s < TRAIL_MIN_PROGRESS) {
        return { x: px, y: py, s: nearest.s, valid: false, reason: 'Too close to Rift', kind: 'trail' };
      }
      // S-237: no trail defender on a bridge (level.bridgePolys, same rule as the game).
      if ((this.level.bridgePolys || []).some((bp) => this.isInsideNoBuildPoly(px, py, bp.points, 0))) {
        return { x: px, y: py, s: nearest.s, valid: false, reason: 'Not on a bridge', kind: 'trail' };
      }
      if (u < 0.36 && v > 0.81) {
        return { x: px, y: py, s: nearest.s, valid: false, reason: 'Keep HUD clear', kind: 'trail' };
      }
      if (Math.hypot(px - this.riftPos.x, py - this.riftPos.y) < 70) {
        return { x: px, y: py, s: nearest.s, valid: false, reason: 'Too close to Rift', kind: 'trail' };
      }
      if (Math.hypot(px - this.campPos.x, py - this.campPos.y) < 76) {
        return { x: px, y: py, s: nearest.s, valid: false, reason: 'Too close to Anchor', kind: 'trail' };
      }
      for (const def of this.defenders) {
        if (def.pad.kind === 'trail' && Math.hypot(px - def.pad.x, py - def.pad.y) < 46) {
          return { x: px, y: py, s: nearest.s, valid: false, reason: 'Space occupied', kind: 'trail' };
        }
      }
      return { x: px, y: py, s: nearest.s, valid: true, kind: 'trail' };
    }

    const u = wx / MAP_W;
    const v = wy / MAP_H;
    if (u < 0.045 || u > 0.945 || v < 0.095 || v > 0.905) {
      return { x: wx, y: wy, s: 0, valid: false, reason: 'Outside map', kind: 'tower' };
    }
    if ((u < 0.36 && v > 0.79) || (u < 0.24 && v < 0.12)) {
      return { x: wx, y: wy, s: 0, valid: false, reason: 'Keep HUD clear', kind: 'tower' };
    }
    {
      // S-205: deep water (level.waterPolys, same rule as the game). Only a waterOnly tower (the Net Boat) stands in it, with its
      // whole base in the water; no other tower may stand in it or on its shore.
      const wp = this.level.waterPolys || [];
      if ((cfg as { waterOnly?: boolean }).waterOnly) {
        const inside = (x: number, y: number) => wp.some((poly) => this.isInsideNoBuildPoly(x, y, poly.points, 0));
        const all = [[0, 0], [16, 0], [-16, 0], [0, 16], [0, -16]].every(([dx, dy]) => inside(wx + dx, wy + dy));
        if (!all) return { x: wx, y: wy, s: 0, valid: false, reason: 'Boats go on deep water', kind: 'tower' };
        if (Math.hypot(wx - this.campPos.x, wy - this.campPos.y) < 78) {
          return { x: wx, y: wy, s: 0, valid: false, reason: 'Too close to Anchor', kind: 'tower' };
        }
        for (const def of this.defenders) {
          if (Math.hypot(wx - def.pad.x, wy - def.pad.y) < 48) {
            return { x: wx, y: wy, s: 0, valid: false, reason: 'Space occupied', kind: 'tower' };
          }
        }
        return { x: wx, y: wy, s: 0, valid: true, kind: 'tower' };
      }
      if (wp.some((poly) => this.isInsideNoBuildPoly(wx, wy, poly.points, 12))) {
        return { x: wx, y: wy, s: 0, valid: false, reason: 'Deep water', kind: 'tower' };
      }
    }
    // S-189: same two ground checks as the game (src/game/buildGround.ts).
    const roadReason = towerRoadReason(this.level.id, wx, wy, (x, y) => this.nearestAny(x, y).dist);
    if (roadReason) {
      return { x: wx, y: wy, s: 0, valid: false, reason: roadReason, kind: 'tower' };
    }
    if (this.riverPath && this.riverPath.nearestPoint(wx, wy).dist < 46) {
      return {
        x: wx,
        y: wy,
        s: 0,
        valid: false,
        reason: this.level.worldId === 'w2' ? 'Molten lava' : 'Over water',
        kind: 'tower',
      };
    }
    if (Math.hypot(wx - this.riftPos.x, wy - this.riftPos.y) < 72) {
      return { x: wx, y: wy, s: 0, valid: false, reason: 'Too close to Rift', kind: 'tower' };
    }
    if (Math.hypot(wx - this.campPos.x, wy - this.campPos.y) < 78) {
      return { x: wx, y: wy, s: 0, valid: false, reason: 'Too close to Anchor', kind: 'tower' };
    }
    if (Math.hypot(wx - this.wardenPos.x, wy - this.wardenPos.y) < 48) {
      return { x: wx, y: wy, s: 0, valid: false, reason: 'Too close to Warden', kind: 'tower' };
    }
    if (this.level.noBuildZones) {
      for (const z of this.level.noBuildZones) {
        if (Math.hypot(wx - z.u * MAP_W, wy - z.v * MAP_H) < z.r * MAP_W) {
          return { x: wx, y: wy, s: 0, valid: false, reason: z.label || 'Blocked terrain', kind: 'tower' };
        }
      }
    }
    if (this.level.noBuildPolys) {
      for (const poly of this.level.noBuildPolys) {
        if (this.isInsideNoBuildPoly(wx, wy, poly.points, 12)) {
          return { x: wx, y: wy, s: 0, valid: false, reason: poly.label || 'Blocked terrain', kind: 'tower' };
        }
      }
    }
    const groundReason = towerGroundReason(this.level.id, wx, wy, nearest.dist);
    if (groundReason) {
      return { x: wx, y: wy, s: 0, valid: false, reason: groundReason, kind: 'tower' };
    }
    for (const def of this.defenders) {
      if (Math.hypot(wx - def.pad.x, wy - def.pad.y) < 48) {
        return { x: wx, y: wy, s: 0, valid: false, reason: 'Space occupied', kind: 'tower' };
      }
    }
    return { x: wx, y: wy, s: 0, valid: true, kind: 'tower' };
  }

  private resolvePadForPlan(item: TowerPlanItem): PadRuntime | null {
    const cfg = this.getDefenderDef(item.type);
    const pos = item.position;

    let wx: number;
    let wy: number;

    if (typeof pos === 'string' || 'padId' in pos) {
      const padId = typeof pos === 'string' ? pos : pos.padId;
      if (!this.level.freePlacement) {
        const pad = this.pads.find((p) => p.id === padId);
        if (!pad) {
          this.placementWarnings.push(`Pad "${padId}" not found on level "${this.level.id}".`);
          return null;
        }
        if (pad.def) {
          this.placementWarnings.push(`Pad "${padId}" is already occupied.`);
          return null;
        }
        if (this.validatePlacement && pad.kind !== cfg.kind) {
          this.placementWarnings.push(`Pad "${padId}" (${pad.kind}) cannot hold ${item.type} (${cfg.kind}).`);
          return null;
        }
        if (cfg.kind === 'trail' && pad.s < TRAIL_MIN_PROGRESS) {
          this.placementWarnings.push(
            `Pad "${padId}" is in the first ${Math.round(TRAIL_MIN_PROGRESS * 100)}% of the trail (s=${pad.s.toFixed(2)}).`
          );
          return null;
        }
        return pad;
      }
      // On free-placement levels, still allow referencing coordinates from level.pads by id
      const spec = this.level.pads.find((p) => p.id === padId);
      if (!spec) {
        this.placementWarnings.push(`Pad "${padId}" not found in level "${this.level.id}" pads.`);
        return null;
      }
      wx = spec.u * MAP_W;
      wy = spec.v * MAP_H;
    } else {
      wx = 'u' in pos ? pos.u * MAP_W : pos.x;
      wy = 'v' in pos ? pos.v * MAP_H : pos.y;
    }

    if (!this.level.freePlacement) {
      // On fixed-pad levels, match nearest unoccupied compatible pad
      let best: PadRuntime | null = null;
      let bestDist = Infinity;
      for (const pad of this.pads) {
        if (pad.def) continue;
        if (this.validatePlacement && pad.kind !== cfg.kind) continue;
        if (cfg.kind === 'trail' && pad.s < TRAIL_MIN_PROGRESS) continue;
        const d = Math.hypot(pad.x - wx, pad.y - wy);
        if (d < bestDist) {
          bestDist = d;
          best = pad;
        }
      }
      if (!best) {
        this.placementWarnings.push(
          `No free ${cfg.kind} pad available for ${item.type} near (${wx.toFixed(0)}, ${wy.toFixed(0)}).`
        );
      }
      return best;
    }

    if (this.validatePlacement) {
      const check = this.evaluateFreePlacement(wx, wy, item.type);
      if (!check.valid) {
        this.placementWarnings.push(
          `Invalid free placement for ${item.type} at (${(wx / MAP_W).toFixed(3)}, ${(wy / MAP_H).toFixed(3)}): ${check.reason || 'blocked'}.`
        );
        return null;
      }
      const dynPad: PadRuntime = {
        id: `free-${this.idCounter++}`,
        kind: check.kind,
        x: check.x,
        y: check.y,
        s: check.kind === 'trail' ? check.s : 0,
        def: null,
      };
      this.pads.push(dynPad);
      return dynPad;
    }

    // Unvalidated free placement: still snap trail traps onto path and enforce 25% rule
    const nearest = cfg.kind === 'trail' ? this.nearestAny(wx, wy) : null;
    if (nearest && nearest.s < TRAIL_MIN_PROGRESS) {
      this.placementWarnings.push(
        `Invalid trail placement for ${item.type} in first ${Math.round(TRAIL_MIN_PROGRESS * 100)}% of trail (s=${nearest.s.toFixed(2)}).`
      );
      return null;
    }
    const dynPad: PadRuntime = {
      id: `free-${this.idCounter++}`,
      kind: cfg.kind,
      x: nearest ? nearest.x : wx,
      y: nearest ? nearest.y : wy,
      s: nearest ? nearest.s : 0,
      def: null,
    };
    this.pads.push(dynPad);
    return dynPad;
  }

  // --- Pre-Wave Reading Model (RuneForgePanel.tsx + metrics.ts + CanvasBattleEngine.ts lines 1098-1111) ---

  private getWordsPerWave(): number {
    // metrics.ts lines 49-56
    return Math.max(3, Math.min(15, this.level.waveEvery + this.dial.extraWords));
  }

  private pickSimulatedWord(): WordEntry {
    // Mirrors RuneForgePanel.tsx pickNextWord (S-195: comeback words, then focus from src/lib/lockRule.ts)
    if (usesComeback(this.difficulty)) {
      const due = this.comeback.takeDue();
      if (due) {
        this.comeback.noteShown();
        this.recentWords = [due.w, ...this.recentWords].slice(0, 4);
        return due;
      }
    }
    const wantRune = this.rng() < this.level.runeRate;
    const primaryPool = wantRune && this.level.runes.length > 0 ? this.level.runes : this.level.realWords;
    const pool = primaryPool.length > 0 ? primaryPool : this.level.runes;
    const fresh = pool.filter((w) => !this.recentWords.includes(w.w));
    let candidates = fresh.length > 0 ? fresh : pool;

    const open = this.level.vowels.filter((p) => !this.sealedLocks.has(p));
    const misses: Partial<Record<PatternKey, number>> = {};
    if (usesComeback(this.difficulty)) {
      const rule = lockRuleFor(this.level, this.difficulty);
      for (const p of open) {
        const reads = this.patternReads.get(p) || [];
        misses[p] = reads.slice(-rule.window).filter((x) => !x).length;
      }
    }
    candidates = focusCandidates(
      candidates,
      open,
      misses,
      this.level.vowels.length,
      this.difficulty,
      (w) => lockKeyFor(getWordPattern(w, this.level.vowels[0]), this.level.lockGroups),
      this.rng
    );

    const chosen = candidates[Math.floor(this.rng() * candidates.length)];
    this.comeback.noteShown();
    this.recentWords = [chosen.w, ...this.recentWords].slice(0, 4);
    return chosen;
  }

  private getCurrentReadingAccuracy(): number {
    // Learning reading curve: starts at chosen accuracy, gains +5% after each completed wave,
    // capped at 95% (100% stays 100%).
    if (this.accuracy >= 1) return 1;
    return Math.min(0.95, this.accuracy + this.wave * 0.05);
  }

  // Reading extras (S-124). Crystals only, counted as word reads. Called after the gap's words.
  private runReadingExtras(curAccuracy: number): number {
    const rule = this.extras!;
    const nextWave = this.wave + 1;
    const cleanBase = this.readMode === 'speak' ? FORGE_CONFIG.speak : FORGE_CONFIG.real;
    const missBase = FORGE_CONFIG.real * FORGE_CONFIG.helpShare;
    const payEq = (eq: number, base: number) => Math.round(eq * base * this.payMult);
    let pay = 0;
    const kind = getGapExtra(rule, nextWave, this.extrasWaveCount);
    if (kind === 'order') {
      pay += this.extrasRng() < curAccuracy
        ? payEq(ORDER_WORD_EQ, cleanBase)
        : payEq(ORDER_WORD_EQ, missBase);
    } else if (kind === 'scout' && rule.scoutBonus) {
      // S-302: the scout report bonus (W6-L2 on). The Lab's student keeps the report: a quarter at Ready, the rest
      // for a right answer, at the Forge's own rate (mic or Tap only); a miss gets the help share.
      pay += payEq(SCOUT_BONUS_WORD_EQ.ready, cleanBase);
      pay += this.extrasRng() < curAccuracy
        ? payEq(SCOUT_BONUS_WORD_EQ.show, cleanBase)
        : payEq(SCOUT_QUESTION_WORD_EQ, missBase);
    } else if (kind === 'scout') {
      pay += payEq(SCOUT_READ_WORD_EQ[rule.worldNum] ?? 3, cleanBase);
      pay += this.extrasRng() < curAccuracy
        ? payEq(SCOUT_QUESTION_WORD_EQ, FORGE_CONFIG.speak)
        : payEq(SCOUT_QUESTION_WORD_EQ, missBase);
    }
    if (rule.seal && !this.sealPaid && this.locksReady && nextWave >= this.level.minWaves) {
      this.sealPaid = true;
      pay += payEq(SEAL_WORD_EQ[rule.worldNum] ?? 10, cleanBase);
    }
    return pay;
  }

  // S-148: the Lab's version of "anything left to buy": an upgrade, a specialty (one is always open), or a defender
  // of this level under its field limit. The Lab assumes the map still has a free spot.
  private hasAnythingToBuy(): boolean {
    for (const def of this.defenders) {
      if (def.level < 3 || !def.spec) return true;
    }
    for (const type of this.level.defenders) {
      const limit = DEFENDER_FIELD_LIMITS[type];
      if (limit === undefined) return true;
      if (this.defenders.filter((d) => d.type === type).length < limit) return true;
    }
    return false;
  }

  private runPreWaveReading(): { readingCrystals: number; lockCrystals: number; extrasCrystals: number } {
    const wordsCount = this.getWordsPerWave();
    const curAccuracy = this.getCurrentReadingAccuracy();
    let readingCrystals = 0;
    let lockCrystals = 0;

    for (let i = 0; i < wordsCount; i++) {
      // S-148: crystal limit (the robot reads a wave's words before it buys, so this is the worst case).
      const forgeState = forgeCrystalState(this.crystals, () => this.hasAnythingToBuy());
      if (forgeState === 'full') break;
      const entry = this.pickSimulatedWord();
      const isRune = entry.kind === 'rune';
      const isClean = this.rng() < curAccuracy;
      if (!isClean && usesComeback(this.difficulty)) this.comeback.addMiss(entry);

      this.totalWordsRead += 1;

      let pay: number;
      let megaBonus = 0;
      if (isClean) {
        this.totalCleanReads += 1;
        // Real Forge pay: Rune (25), Speak (18), or Tap (12) — RuneForgePanel.tsx lines 409-414
        pay = isRune
          ? FORGE_CONFIG.rune
          : this.readMode === 'speak'
          ? FORGE_CONFIG.speak
          : FORGE_CONFIG.real;

        // Mega Forge streak — RuneForgePanel.tsx lines 448-456
        this.streak += 1;
        if (this.streak >= FORGE_CONFIG.megaPips) {
          this.streak = 0;
          megaBonus = FORGE_CONFIG.mega;
          this.megaForges += 1;
        }
      } else {
        // Missed word pays helpShare — RuneForgePanel.tsx lines 106-107, 415-421
        const refBase = isRune ? FORGE_CONFIG.rune : FORGE_CONFIG.real;
        pay = Math.round(refBase * FORGE_CONFIG.helpShare);
        this.streak = 0;
      }

      if (this.powerPlanRules) {
        pay = Math.round(pay * this.payMult);
      }
      // S-460: the Mega Forge bonus is the same in every world, as in the game (RuneForgePanel.tsx adds FORGE_CONFIG.mega
      // after the world's reading pay scale). The Lab used to scale it with the world. Do not change without Claude.
      pay += megaBonus;
      pay = forgeWordPay(pay, forgeState);
      this.crystals += pay;
      readingCrystals += pay;

      // Locks fill from clean reads only (sliding mastery window — metrics.ts lines 589-594, 673-678)
      const pattern = lockKeyFor(getWordPattern(entry, this.level.vowels[0]), this.level.lockGroups); // S-201, S-276
      if (this.patternReads.has(pattern) && !this.sealedLocks.has(pattern)) {
        const reads = this.patternReads.get(pattern)!;
        reads.push(isClean);
        if (reads.length > 120) reads.shift();

        // S-195: the lock rule depends on the difficulty (Easy: 8 of the last 10, S-196).
        const lockRule = lockRuleFor(this.level, this.difficulty);
        const win = lockRule.window;
        const need = lockRule.need;
        const slice = reads.slice(-win);
        const cleanInWindow = slice.filter(Boolean).length;
        if (slice.length >= win && cleanInWindow >= need) {
          this.sealedLocks.add(pattern);
          // Lock bonus — CanvasBattleEngine.ts lines 1109-1111
          const bonus = this.powerPlanRules
            ? Math.round(FORGE_CONFIG.lockBonus * this.payMult)
            : FORGE_CONFIG.lockBonus;
          this.crystals += bonus;
          this.shards += bonus;
          lockCrystals += bonus;
        }
      }

      this.locksReady = this.level.vowels.every((v) => this.sealedLocks.has(v));

      // Hero powers charge +1 on every word read (CanvasBattleEngine.ts lines 1223-1228)
      for (const id of HERO_POWER_ORDER) {
        const max = HERO_POWERS[id].charge;
        if (this.powers[id] < max) {
          this.powers[id] = Math.min(max, this.powers[id] + 1);
        }
      }
    }

    let extrasCrystals = 0;
    if (this.extras && !this.bonusActive) {
      extrasCrystals = this.runReadingExtras(curAccuracy);
      this.crystals += extrasCrystals;
      readingCrystals += extrasCrystals;
    }

    return { readingCrystals, lockCrystals, extrasCrystals };
  }

  // --- Tower Buying, Upgrading & Selling (CanvasBattleEngine.ts lines 1430-1595) ---

  private executePlanBeforeWave(
    nextWaveNum: number,
    allowSell = true
  ): {
    spent: number;
    defendersBuilt: number;
    upgradesBought: number;
  } {
    let spent = 0;
    let defendersBuilt = 0;
    let upgradesBought = 0;

    const remaining: PlanAction[] = [];
    let blockedByBudget = false;

    for (const action of this.pendingActions) {
      if (action.buyBeforeWave > nextWaveNum) {
        remaining.push(action);
        continue;
      }
      if (!allowSell && action.kind === 'sell') {
        remaining.push(action);
        continue;
      }
      if (blockedByBudget && this.strictBuildOrder) {
        remaining.push(action);
        continue;
      }

      const item = this.plan[action.planIndex];

      if (action.kind === 'build') {
        const cfg = this.getDefenderDef(item.type);
        const fieldLimit = cfg.fieldLimit ?? DEFENDER_FIELD_LIMITS[item.type];
        if (fieldLimit !== undefined) {
          const activeCount = this.defenders.filter((d) => d.type === item.type).length;
          if (activeCount >= fieldLimit) {
            this.placementWarnings.push(
              `Field limit reached for ${item.type} (max ${fieldLimit}).`
            );
            continue;
          }
        }
        if (this.crystals < cfg.cost) {
          remaining.push(action);
          blockedByBudget = true;
          continue;
        }
        const pad = this.resolvePadForPlan(item);
        if (!pad) {
          // Invalid/occupied placement: drop action so it does not stall the whole queue
          continue;
        }
        const def = this.placeDefender(pad, item.type, action.planIndex, item.targetMode);
        this.defendersByPlan.set(action.planIndex, def);
        spent += cfg.cost;
        defendersBuilt += 1;
      } else if (action.kind === 'upgrade') {
        const def = this.defendersByPlan.get(action.planIndex);
        if (!def) {
          // Tower not yet built; keep waiting if its build is still pending
          const buildStillPending = remaining.some(
            (a) => a.kind === 'build' && a.planIndex === action.planIndex
          );
          if (buildStillPending) {
            remaining.push(action);
            if (this.strictBuildOrder) blockedByBudget = true;
          }
          continue;
        }

        const cfg = this.getDefenderDef(def.type);
        if (action.spec) {
          // Specialization requires level 3 first
          if (def.level < 3) {
            const upCost = cfg.up[def.level - 1];
            if (this.crystals < upCost) {
              remaining.push(action);
              blockedByBudget = true;
              continue;
            }
            this.upgradeDefenderLevel(def);
            spent += upCost;
            upgradesBought += 1;
            // Re-check if still needs level 3 or spec
            if (def.level < 3) {
              const upCost2 = cfg.up[def.level - 1];
              if (this.crystals < upCost2) {
                remaining.push(action);
                blockedByBudget = true;
                continue;
              }
              this.upgradeDefenderLevel(def);
              spent += upCost2;
              upgradesBought += 1;
            }
          }
          if (!def.spec) {
            const specCost = cfg.spec[action.spec].cost;
            if (this.crystals < specCost) {
              remaining.push(action);
              blockedByBudget = true;
              continue;
            }
            this.specializeDefender(def, action.spec);
            spent += specCost;
            upgradesBought += 1;
          }
        } else if (action.level) {
          const targetLv = Math.min(3, action.level);
          let affordAll = true;
          while (def.level < targetLv) {
            const upCost = cfg.up[def.level - 1];
            if (this.crystals < upCost) {
              affordAll = false;
              break;
            }
            this.upgradeDefenderLevel(def);
            spent += upCost;
            upgradesBought += 1;
          }
          if (!affordAll) {
            remaining.push(action);
            blockedByBudget = true;
          }
        }
      } else if (action.kind === 'sell') {
        const def = this.defendersByPlan.get(action.planIndex);
        if (def) {
          this.sellDefender(def);
          this.defendersByPlan.delete(action.planIndex);
        }
      }
    }

    this.pendingActions = remaining;
    return { spent, defendersBuilt, upgradesBought };
  }

  private chooseDefaultSmartSpec(type: DefenderType): 'a' | 'b' {
    let anyHeavyArmor = false;
    let anyBoss = false;
    let anyRegen = false;
    let swarmWaves = 0;

    const levelWaves = getLevelWaves(this.level, this.difficulty);
    for (const waveDef of levelWaves) {
      let totalCount = 0;
      let maxGroup = 0;
      for (const grp of waveDef.groups) {
        const cfg = this.getCreatureDef(grp.type);
        totalCount += grp.count;
        if (grp.count > maxGroup) maxGroup = grp.count;
        if ((cfg.armor || 0) >= 0.3) anyHeavyArmor = true;
        if (cfg.isBoss) anyBoss = true;
        if ((cfg.regen || 0) > 0) anyRegen = true;
      }
      if (totalCount >= 7 || maxGroup >= 5) swarmWaves += 1;
    }

    const swarmy = swarmWaves >= Math.ceil(levelWaves.length * 0.5);
    const b = this.getBehavior(type);
    if (b === 'archer') return swarmy ? 'b' : 'a';
    if (b === 'rail') return 'a';
    if (b === 'tesla') return swarmy ? 'a' : anyBoss ? 'b' : 'a';
    if (b === 'gravity') return anyHeavyArmor ? 'a' : 'b';
    if (b === 'ember') return swarmy ? 'a' : 'b';
    if (b === 'acid') return swarmy ? 'a' : anyBoss ? 'b' : 'a';
    if (b === 'foam') return anyRegen ? 'a' : swarmy ? 'b' : 'a';
    return 'a';
  }

  private spendLeftoverCrystalsBeforeWave(): { spent: number; upgradesBought: number } {
    let spent = 0;
    let upgradesBought = 0;

    while (this.defenders.length > 0) {
      let best: {
        def: DefenderRuntime;
        tier: 1 | 2 | 3;
        cost: number;
        specChoice?: 'a' | 'b';
      } | null = null;

      for (const def of this.defenders) {
        const cfg = this.getDefenderDef(def.type);
        let tier: 1 | 2 | 3;
        let cost: number;
        let specChoice: 'a' | 'b' | undefined;

        if (def.level === 1) {
          tier = 1;
          cost = cfg.up[0];
        } else if (def.level === 2) {
          tier = 2;
          cost = cfg.up[1];
        } else if (def.level === 3 && !def.spec) {
          tier = 3;
          const plannedSpec = this.plan[def.planIndex]?.upgrades?.find((u) => u.spec)?.spec;
          specChoice = plannedSpec ?? this.chooseDefaultSmartSpec(def.type);
          cost = cfg.spec[specChoice].cost;
        } else {
          continue;
        }

        if (cost > this.crystals) continue;

        if (
          !best ||
          cost < best.cost ||
          (cost === best.cost && tier < best.tier) ||
          (cost === best.cost && tier === best.tier && def.planIndex < best.def.planIndex)
        ) {
          best = { def, tier, cost, specChoice };
        }
      }

      if (!best) {
        // Step 5 leftover habit: every built tower is maxed, so build the next reserve tower early.
        if (!this.defenders.every((d) => d.spec)) break;
        const idx = this.pendingActions.findIndex(
          (a) => a.kind === 'build' && Boolean(this.plan[a.planIndex]?.reserve)
        );
        if (idx < 0) break;
        const act = this.pendingActions[idx];
        const item = this.plan[act.planIndex];
        const cfg = this.getDefenderDef(item.type);
        const lim = cfg.fieldLimit ?? DEFENDER_FIELD_LIMITS[item.type];
        if (lim !== undefined && this.defenders.filter((d) => d.type === item.type).length >= lim) {
          this.pendingActions.splice(idx, 1);
          continue;
        }
        if (this.crystals < cfg.cost) break;
        const pad = this.resolvePadForPlan(item);
        this.pendingActions.splice(idx, 1);
        if (!pad) continue;
        const def = this.placeDefender(pad, item.type, act.planIndex, item.targetMode);
        this.defendersByPlan.set(act.planIndex, def);
        spent += cfg.cost;
        // Its upgrades stay queued at their wave; leftover spending upgrades it on the next pass.
        continue;
      }

      if (best.tier === 3 && best.specChoice) {
        this.specializeDefender(best.def, best.specChoice);
      } else {
        this.upgradeDefenderLevel(best.def);
      }
      spent += best.cost;
      upgradesBought += 1;
    }

    return { spent, upgradesBought };
  }

  private placeDefender(
    pad: PadRuntime,
    type: DefenderType,
    planIndex: number,
    targetMode?: TargetPriority
  ): DefenderRuntime {
    // CanvasBattleEngine.ts lines 1572-1595
    const cfg = this.getDefenderDef(type);
    this.crystals -= cfg.cost;
    const baseStats = cfg.levels[0];
    const def: DefenderRuntime = {
      id: `def-${this.idCounter++}`,
      planIndex,
      type,
      pad,
      level: 1,
      spec: null,
      // S-209: aim like the game (CanvasBattleEngine): the Rail Turret and the Orbital Laser (S-362) start on Strongest. The Harpoon Gun shares the rail behavior but starts on First.
      targetMode: targetMode ?? startTargetMode(type),
      spent: cfg.cost,
      cd: 0,
      freezeCd: 4,
      hp: baseStats.hp || 0,
      maxHp: baseStats.hp || 0,
      downTimer: 0,
      holding: [],
      facingLeft: false,
    };
    pad.def = def;
    this.defenders.push(def);
    this.crystalsSpentByWeapon[type] = (this.crystalsSpentByWeapon[type] ?? 0) + cfg.cost;
    const trailPos = this.nearestAny(pad.x, pad.y).s;
    if (!this.trailPositionsByWeapon[type]) this.trailPositionsByWeapon[type] = [];
    this.trailPositionsByWeapon[type].push(trailPos);
    return def;
  }

  private upgradeDefenderLevel(def: DefenderRuntime) {
    // CanvasBattleEngine.ts lines 1435-1450
    const cfg = this.getDefenderDef(def.type);
    const cost = cfg.up[def.level - 1];
    this.crystals -= cost;
    def.spent += cost;
    this.crystalsSpentByWeapon[def.type] = (this.crystalsSpentByWeapon[def.type] ?? 0) + cost;
    def.level += 1;
    const st = this.getDefenderStats(def);
    if (st.hp) {
      def.maxHp = st.hp;
      def.hp = st.hp;
    }
  }

  private specializeDefender(def: DefenderRuntime, specChoice: 'a' | 'b') {
    // CanvasBattleEngine.ts lines 1465-1479
    // S-144: a locked specialty (reward rule) cannot be bought on real levels either, so the robot takes the other one.
    {
      const locked = (this.level as LevelConfig & { lockedSpecs?: Record<string, 'a' | 'b'> })
        .lockedSpecs?.[def.type];
      if (locked === specChoice) {
        specChoice = specChoice === 'a' ? 'b' : 'a';
      }
    }
    const cfg = this.getDefenderDef(def.type);
    const sp = cfg.spec[specChoice];
    this.crystals -= sp.cost;
    def.spent += sp.cost;
    this.crystalsSpentByWeapon[def.type] = (this.crystalsSpentByWeapon[def.type] ?? 0) + sp.cost;
    def.spec = specChoice;
    const st = this.getDefenderStats(def);
    if (st.hp) {
      def.maxHp = st.hp;
      def.hp = st.hp;
    }
  }

  private sellDefender(def: DefenderRuntime) {
    // CanvasBattleEngine.ts lines 1513-1526
    const refund = Math.round(def.spent * 0.7);
    this.crystals += refund;
    this.crystalsSpentByWeapon[def.type] = Math.max(
      0,
      (this.crystalsSpentByWeapon[def.type] ?? 0) - refund
    );
    for (const cr of def.holding) {
      cr.heldBy = null;
    }
    def.pad.def = null;
    if (this.level.freePlacement) {
      this.pads = this.pads.filter((p) => p !== def.pad);
    }
    this.defenders = this.defenders.filter((d) => d !== def);
  }

  // --- Core Combat Helpers (CanvasBattleEngine.ts lines 1536-1570) ---

  // Returns the tower data's own stats object. Read only: never write to it.
  private getDefenderStats(def: DefenderRuntime): DefenderLevelStats {
    const cfg = this.getDefenderDef(def.type);
    if (def.spec) {
      return cfg.spec[def.spec].stats;
    }
    return cfg.levels[Math.min(def.level - 1, cfg.levels.length - 1)];
  }

  /** S-420: the tower whose turn it is, so canTarget can skip a creature of sand that this tower cannot hurt. */
  private aimingDef: DefenderRuntime | null = null;

  /** S-437: is this creature sand right now? Always for a Sand Wraith or a Vault Drake; for a few seconds for the Vault Keeper. */
  private isSand(cr: CreatureRuntime): boolean {
    return Boolean(cr.cfg.phase) || (cr.sandUntil || 0) > this.simClock;
  }

  private canTarget(cr: CreatureRuntime): boolean {
    if (this.aimingDef && this.isSand(cr) && phaseStops({ phase: true }, this.getDefenderDef(this.aimingDef.type)?.damageType, cr.phaseBrokenUntil > this.simClock)) return false;
    // S-204: on Easy a Pirate Wraith is plainly visible (camoEasyVisible), as in the game.
    if ((cr.cfg as any).camoEasyVisible && this.difficulty === 'easy') return true;
    // S-437: the Phase Sniper sees hidden creatures by itself.
    if (this.aimingDef && (this.getDefenderDef(this.aimingDef.type) as { seesHidden?: boolean } | undefined)?.seesHidden) return true;
    return camoVisible(cr, this.detectRings);
  }

  private sortTargetsByPriority(
    candidates: CreatureRuntime[],
    mode: TargetPriority,
    preferArmor = false
  ): CreatureRuntime[] {
    if (mode === 'last') {
      return candidates.sort((a, b) => a.s - b.s);
    }
    if (mode === 'strong') {
      return candidates.sort((a, b) => {
        const aCfg = a.cfg;
        const bCfg = b.cfg;
        const aBoss = aCfg.isBoss ? 1 : 0;
        const bBoss = bCfg.isBoss ? 1 : 0;
        if (aBoss !== bBoss) return bBoss - aBoss;
        if (preferArmor) {
          const aArmor = (aCfg.armor || 0) > 0 && a.armorShredTimer <= 0 ? 1 : 0;
          const bArmor = (bCfg.armor || 0) > 0 && b.armorShredTimer <= 0 ? 1 : 0;
          if (aArmor !== bArmor) return bArmor - aArmor;
        }
        if (b.hp !== a.hp) return b.hp - a.hp;
        if (b.maxHp !== a.maxHp) return b.maxHp - a.maxHp;
        return b.s - a.s;
      });
    }
    return candidates.sort((a, b) => b.s - a.s);
  }

  // --- Wave Spawning (CanvasBattleEngine.ts lines 1615-1750) ---

  private startNextWave() {
    this.wave += 1;

    const levelWaves = getLevelWaves(this.level, this.difficulty);
    let waveDef: WaveDef;
    let hpScale = 1;
    let waveCountMult = 1;

    if (this.bonusActive) {
      this.bonusWave += 1;
      this.finalWave = false;
      const baseIdx = Math.min(
        levelWaves.length - 1,
        Math.max(0, levelWaves.length - 3 + (this.bonusWave - 1))
      );
      waveDef = levelWaves[baseIdx];
      hpScale = (waveDef.hp || 1) * (1.2 + this.bonusWave * 0.22);
      waveCountMult = 1 + this.bonusWave * 0.16;
    } else {
      const waveIdx = Math.min(this.wave - 1, levelWaves.length - 1);
      waveDef = levelWaves[waveIdx];
      const extraWaves = Math.max(0, this.wave - levelWaves.length);
      const extraScale = 1 + extraWaves * this.level.endless.hpStep;
      this.finalWave = this.locksReady && this.wave >= this.level.minWaves;
      hpScale = (waveDef.hp || 1) * extraScale * (this.finalWave ? this.level.finalBoost : 1);
      waveCountMult = extraWaves > 0 ? 1 + extraWaves * this.level.endless.countStep : 1;
    }

    this._waveMaxS = 0;
    this.waveClock = 0;
    this.spawnQueue = [];
    this.waveKills = 0;
    this.waveKillCrystals = 0;

    const diffCfg = DIFFICULTIES[this.difficulty] || DIFFICULTIES.normal;
    const levelCount = this.level.countScale?.[this.difficulty] ?? 1;

    let t = 0.6;
    for (const grp of waveDef.groups) {
      // S-152B: a finalOnly group (the Frostfang Wyrm) comes only in the Final Wave.
      if (grp.finalOnly && !this.finalWave) continue;
      const startAt = grp.delay !== undefined ? Math.max(0.6, grp.delay) : t;
      let cursor = startAt;
      const isBoss = Boolean(this.getCreatureDef(grp.type)?.isBoss);
      const baseCount = waveCountMult > 1 ? Math.round(grp.count * waveCountMult) : grp.count;
      const count = isBoss
        ? baseCount
        : Math.max(1, Math.round((baseCount * diffCfg.countMult * levelCount * this.dial.countPct) / 100));
      for (let i = 0; i < count; i++) {
        const gp = grp.path === 'both' ? i % 2 : grp.path ?? 0;
        this.spawnQueue.push({
          type: grp.type,
          at: cursor,
          hpMult: hpScale,
          path: gp < this.paths.length ? gp : 0,
        });
        cursor += grp.gap;
      }
      t = Math.max(t, cursor + 0.9);
    }
    this.spawnQueue.sort((a, b) => a.at - b.at);
  }

  // S-470: a road that crosses itself (Null Field). When the nearest point is in the first quarter of the road and the same road comes
  // back within 34 px, a road trap belongs to the later pass. No other level has such a spot. The game and the Balance Lab do the same.
  private laterPass<T extends { x: number; y: number; s: number; dist: number }>(x: number, y: number, near: T): T {
    if (near.s >= TRAIL_MIN_PROGRESS || near.dist > 68) return near;
    const road = this.paths.find((p) => p.nearestPoint(x, y).dist === near.dist) || this.paths[0];
    let best = near;
    let bestDist = 34;
    for (let s = near.s + 0.2; s <= 1; s += 0.002) {
      if (s < TRAIL_MIN_PROGRESS) continue;
      const p = road.pointAt(s);
      const dist = Math.hypot(p.x - x, p.y - y);
      if (dist < bestDist) {
        bestDist = dist;
        best = { ...near, x: p.x, y: p.y, s, dist };
      }
    }
    return best;
  }

  // S-161: every road, the road a spawn inherits, and the wave's closest call.
  paths: SmoothPath[] = [];
  _spawnPathCtx = 0;
  _waveMaxS = 0;
  nearestAny(x: number, y: number) {
    let best = this.paths[0].nearestPoint(x, y);
    for (let k = 1; k < this.paths.length; k++) {
      const n = this.paths[k].nearestPoint(x, y);
      if (n.dist < best.dist) best = n;
    }
    return best;
  }
  private spawnCreature(
    type: CreatureType,
    hpMult: number,
    startS = 0,
    startLane?: number,
    isSplitChild = false,
    pathIdx?: number
  ) {
    const pIdx = pathIdx ?? this._spawnPathCtx ?? 0;
    // CanvasBattleEngine.ts lines 1700-1750
    const cfg = this.getCreatureDef(type);
    const diffCfg = DIFFICULTIES[this.difficulty] || DIFFICULTIES.normal;
    const levelScale = this.overrideBalanceScale ?? (this.level.balance?.[this.difficulty] ?? 1);
    const spreadRoll = this.hpRng();
    const spread =
      cfg.isBoss || isSplitChild ? 1 : 1 + (spreadRoll * 2 - 1) * CREATURE_HEALTH_SPREAD;
    const scaledHp = Math.max(
      1,
      Math.round(cfg.hp * hpMult * diffCfg.hpMult * levelScale * (this.dial.healthPct / 100) * spread)
    );
    const startPt = this.paths[pIdx].pointAt(startS);
    const lane = startLane !== undefined ? startLane : (this.rng() - 0.5) * 20;
    const nx = -startPt.ty;
    const ny = startPt.tx;

    const cr: CreatureRuntime = {
      pathIdx: pIdx,
      id: `cr-${this.idCounter++}`,
      type,
      cfg,
      s: startS,
      lane,
      x: startPt.x + nx * lane,
      y: startPt.y + ny * lane,
      vx: startPt.tx,
      vy: startPt.ty,
      hp: scaledHp,
      maxHp: scaledHp,
      speed: cfg.speed * diffCfg.speedMult * (this.dial.speedPct / 100),
      anchorDmg: cfg.anchor,
      shards: cfg.shards,
      hitDmg: cfg.hit,
      alive: true,
      slowMult: 1,
      slowTimer: 0,
      freezeTimer: 0,
      freezeImmuneTimer: 0,
      pullImmuneTimer: 0,
      armorShredTimer: 0,
      corrodeTimer: 0,
      burnTimer: 0,
      foamTimer: 0,
      foamSlow: 0,
      foamBurnDps: 0,
      foamAge: 0,
      shieldTimer: 0,
      abilityCd: isHealer(type, cfg) ? HEALER_RULES.firstPulse : type === 'ironwarden' ? 4.8 : type === 'galewraith' ? 3.2 : 0,
      dashTimer: 0,
      summonsUsed: 0,
      heldBy: null,
      attackCd: 0.8,
      groundUntil: 0,
      groundNext: 0,
      phaseBrokenUntil: 0,
      supportTrackedBy: new Set<string>(),
    };
    this.creatures.push(cr);
  }

  // --- Damage, Armor, Resists, Armor Shred, Kill Crystals & Splitters (CanvasBattleEngine.ts lines 1752-1945) ---

  private damageCreature(
    cr: CreatureRuntime,
    dmg: number,
    opts?: {
      armorPierce?: boolean;
      armorShred?: number;
      corrode?: number;
      damageType?: SimDamageType;
      isDot?: boolean;
      source?: string;
    }
  ) {
    if (!cr.alive) return;
    const cfg = cr.cfg;
    const ownerCfg = this.curDef ? this.getDefenderDef(this.curDef.type) : null;
    const isFlying = this.isCreatureFlying(cr);
    if (ownerCfg?.groundOnly && isFlying) return;
    if (ownerCfg?.airOnly && !isFlying) return;
    // S-163: the Harpoon pins a flier (never a boss) in place, once every pinCooldown seconds per creature.
    if (ownerCfg?.id === 'harpoon' && isFlying && !cfg.isBoss && !((cr as any).pinNext > this.simClock)) {
      (cr as any).pinnedUntil = this.simClock + HARPOON_RULES.pinSeconds;
      (cr as any).pinNext = this.simClock + HARPOON_RULES.pinCooldown;
      this.recordSupport('harpoon', cr);
    }
    const baseArmor = cfg.armor || 0;
    // S-152B: a Frost Ward counts like a shield (the two do not stack).
    const shieldArmor = cr.shieldTimer > 0 || (cr.frostWard || 0) > 0 ? FROSTFANG_RULES.wardArmor : 0;
    const effectiveArmor = cr.armorShredTimer > 0 ? 0 : Math.min(0.65, baseArmor + shieldArmor);
    const armorActive = effectiveArmor > 0;
    let dType: SimDamageType = opts?.damageType || 'physical';
    if (ownerCfg?.damageType && dType !== 'true') dType = ownerCfg.damageType;
    // S-198: zap does nothing to a Jelly Drifter (zapCannotHurt), as in the game.
    if (dType === 'electric' && zapCannotHurt(cfg)) return;
    // S-268: a shot that hurts a Rock Charger starts its charge (CHARGE_RULES); damage over time never does.
    if (cfg.charges && !opts?.isDot && !((cr as any).chargeT > 0) && !((cr as any).chargeRest > 0) && !(cr.freezeTimer > 0) && !cr.heldBy) {
      (cr as any).chargeT = CHARGE_RULES.sprintSeconds;
    }
    // S-420: only light or true damage hurts a creature of sand until it is solid, as in the game.
    const sandNow = this.isSand(cr); // S-437
    if (phaseStops({ phase: sandNow }, dType, cr.phaseBrokenUntil > this.simClock)) return;
    // Fix round 3: an Ion Beam hit makes a phase creature solid for a few seconds (Phase Break).
    if (sandNow && ownerCfg?.breaksPhase) {
      cr.phaseBrokenUntil = Math.max(cr.phaseBrokenUntil, this.simClock + ownerCfg.breaksPhase);
    }
    if (ownerCfg?.airBonus && isFlying) dmg = dmg * ownerCfg.airBonus;
    if (dType === 'acid' && ownerCfg?.behavior === 'spike') {
      cr.corrodeTimer = Math.max(cr.corrodeTimer, 1.0);
      cr.armorShredTimer = Math.max(cr.armorShredTimer, 1.0);
    }

    // S-373: a Rail slug does nothing to stone (railCannotHurt), as in the game.
    if (dType === 'rail' && railCannotHurt(cfg)) return;
    // S-386: the rune shell (Rune Golem). A zap breaks it for a few seconds; any other hit is cut while it is up. As in the game.
    if (cfg.runeShield) {
      if (dType === 'electric') (cr as any).runeDownUntil = this.simClock + RUNE_RULES.downSeconds;
      else if (!((cr as any).runeDownUntil > this.simClock)) dmg = dmg * RUNE_RULES.passShare;
    }

    let typeResist = 0;
    if (dType === 'fire') {
      // S-236: fire does nothing to a fireproof creature (no damage, no burn), as in the game.
      if (fireCannotHurt(cfg)) return;
      typeResist = cfg.fireResist || 0;
    } else if (dType === 'electric') {
      typeResist = cfg.electricResist || 0;
    } else if (dType === 'arrow') {
      // S-255: arrows do nothing to a knight; a Harpoon is not an arrow (as in the game).
      if (arrowCannotHurt(cfg)) {
        if (ownerCfg?.id !== 'harpoon') return;
      } else {
        typeResist = cfg.arrowResist || 0;
      }
    } else if (dType === 'frost') {
      typeResist = cfg.slowResist || 0;
    } else if (dType === 'gravity') {
      typeResist = cfg.gravityResist || 0;
    } else if (dType === 'laser') {
      typeResist = cfg.laserResist || 0;
      if (typeResist >= 1) return;
    } else if ((dType === 'physical' || dType === 'rail') && this.powerPlanRules) {
      typeResist = cfg.physResist || 0;
    }

    const ignoresArmor = Boolean(opts?.armorPierce) || dType === 'true' || dType === 'acid';
    const armorFactor = armorActive && !ignoresArmor ? 1 - effectiveArmor : 1;
    const typeFactor = dType !== 'true' && dType !== 'acid' ? 1 - typeResist : 1;
    let totalMult = Math.max(0.22, armorFactor * typeFactor);
    if (this.powerPlanRules && dType === 'frost' && cfg.frostWeak) {
      totalMult *= cfg.frostWeak;
    }
    if (
      this.powerPlanRules &&
      cfg.shielded &&
      dType !== 'electric' &&
      // S-255: light passes a shield (as in the game).
      dType !== 'laser' &&
      dType !== 'true' &&
      !(!opts?.isDot && ownerCfg?.levels?.[2]?.splash)
    ) {
      totalMult *= 0.5;
    }
    const mitigated = dmg * totalMult;

    const hpBefore = Math.max(0, cr.hp);
    if (opts?.isDot) {
      cr.hp -= mitigated;
    } else {
      const rounded = Math.max(1, Math.round(mitigated));
      cr.hp -= rounded;
    }
    const dealt = Math.max(0, hpBefore - Math.max(0, cr.hp));
    const source = opts?.source ?? this.curDef?.type;
    if (source && dealt > 0) {
      this.damageByWeapon[source] = (this.damageByWeapon[source] ?? 0) + dealt;
    }

    if (opts?.armorShred && opts.armorShred > 0) {
      cr.armorShredTimer = Math.max(cr.armorShredTimer, opts.armorShred);
      if (cr.shieldTimer > 0) cr.shieldTimer = 0;
    }

    if (opts?.corrode && opts.corrode > 0) {
      cr.corrodeTimer = Math.max(cr.corrodeTimer, opts.corrode);
    }

    // S-236: a frost hit stops a Magma Slug's healing (the Lab's corrode timer only ever stops healing).
    if (dType === 'frost' && cfg.frostStopsRegen) {
      cr.corrodeTimer = Math.max(cr.corrodeTimer, MAGMA_RULES.coolSeconds);
    }

    if (dType === 'fire') {
      // S-152B: any fire hit melts a Frost Ward.
      cr.frostWard = 0;
      cr.burnTimer = Math.max(cr.burnTimer, 2.0);
    }

    if (cr.hp <= 0) {
      cr.alive = false;
      if (cr.heldBy) {
        cr.heldBy.holding = cr.heldBy.holding.filter((c) => c !== cr);
        cr.heldBy = null;
      }
      if (source) {
        this.recordKill(source);
      }
      this.kills += 1;
      this.waveKills += 1;
      const kp = Math.max(0, Math.min(cr.shards, this.waveKillCap - this.waveKillCrystals));
      this.shards += kp;
      this.crystals += kp;
      this.waveKillCrystals += kp;

      this._spawnPathCtx = cr.pathIdx || 0;
      if (cfg.splitsInto) {
        const childHpMult = Math.max(1, cr.maxHp / Math.max(1, cfg.hp));
        const count = cfg.splitsInto.count;
        for (let i = 0; i < count; i++) {
          const offset = cr.type === 'crystalspider' || cr.type === 'rifthydra' ? (i - 1) * 18 : count === 1 ? 0 : i === 0 ? -18 : 18; // S-400, as in the game
          this.spawnCreature(
            cfg.splitsInto.type as CreatureType,
            childHpMult,
            Math.min(0.95, Math.max(0.02, cr.s + (cr.type === 'rifthydra' ? (1 - i) * 0.022 : 0))), // S-491, as in the game
            Math.max(-24, Math.min(24, cr.lane + offset)),
            true
          );
        }
      }
    }
  }

  // --- Hero Powers (CanvasBattleEngine.ts lines 1351-1428, 2157-2158, 2455, 3267-3334) ---

  private castHeroPower(id: HeroPowerId): void {
    const cfg = HERO_POWERS[id];
    if (this.powers[id] < cfg.charge) return;

    this.powers[id] = 0;
    this.powersUsed += 1;

    if (id === 'rally') {
      this.rallyTimer = cfg.time || 10;
    } else if (id === 'meteor') {
      const alive = this.creatures.filter((c) => c.alive);
      let targetPos: Vec2 = this.path.pointAt(0.42);
      if (alive.length > 0) {
        let best = alive[0];
        let bestCount = -1;
        for (const c of alive) {
          let cnt = 0;
          for (const o of alive) {
            if (withinStrict(o.x - c.x, o.y - c.y, 150)) cnt += 1;
          }
          if (cnt > bestCount) {
            bestCount = cnt;
            best = c;
          }
        }
        targetPos = { x: best.x, y: best.y };
      }
      this.meteors.push({
        tx: targetPos.x,
        ty: targetPos.y,
        age: 0,
        life: 0.44,
        impacted: false,
      });
    } else if (id === 'freeze') {
      this.freezeTimer = cfg.time || 5;
      for (const cr of this.creatures) {
        if (!cr.alive || cr.cfg.frostproof) continue;
        cr.freezeTimer = Math.max(cr.freezeTimer, this.freezeTimer);
      }
    }
  }

  private maybeCastHeroPowers(): void {
    if (!this.useHeroPowers || this.creatures.length === 0) return;
    if (this.saveHeroPowersForFinal && !this.finalWave && !this.bonusActive) return;

    const rallyReady =
      this.powers.rally >= HERO_POWERS.rally.charge && this.rallyTimer <= 0;
    const meteorReady = this.powers.meteor >= HERO_POWERS.meteor.charge;
    const freezeReady =
      this.powers.freeze >= HERO_POWERS.freeze.charge && this.freezeTimer <= 0;

    if (!rallyReady && !meteorReady && !freezeReady) return;

    // Count creatures currently inside defender range and detect bosses or imminent leaks
    let inRangeCount = 0;
    let inRangeHp = 0;
    let bossInRange = false;
    let maxInRangeS = 0;
    let bossAlivePastEntry = false;
    let maxAliveS = 0;

    for (const cr of this.creatures) {
      if (!cr.alive) continue;
      if (cr.s > maxAliveS) maxAliveS = cr.s;
      const isBoss = Boolean(cr.cfg.isBoss);
      if (isBoss && cr.s >= 0.14) bossAlivePastEntry = true;

      let covered = false;
      for (const def of this.defenders) {
        const b = this.getBehavior(def.type);
        if (b === 'golem' && def.downTimer > 0) continue;
        const st = this.getDefenderStats(def);
        const radiusPx =
          b === 'spike' || b === 'gravity'
            ? (st.radius || 2.2) * RANGE_UNIT_PX
            : b === 'golem'
            ? 85
            : (st.range || 6.4) * RANGE_UNIT_PX;
        if (within(cr.x - def.pad.x, cr.y - def.pad.y, radiusPx)) {
          covered = true;
          break;
        }
      }
      if (covered) {
        inRangeCount += 1;
        inRangeHp += cr.hp;
        if (cr.s > maxInRangeS) maxInRangeS = cr.s;
        if (isBoss) bossInRange = true;
      }
    }

    if (meteorReady) {
      let bestCluster = 0;
      let bestClusterHasBoss = false;
      let bestClusterMaxS = 0;
      for (const c of this.creatures) {
        if (!c.alive) continue;
        let cnt = 0;
        let hasBoss = false;
        let clusterS = c.s;
        for (const o of this.creatures) {
          if (!o.alive) continue;
          if (withinStrict(o.x - c.x, o.y - c.y, 150)) {
            cnt += 1;
            if (o.cfg.isBoss) hasBoss = true;
            if (o.s > clusterS) clusterS = o.s;
          }
        }
        if (cnt > bestCluster) {
          bestCluster = cnt;
          bestClusterHasBoss = hasBoss;
          bestClusterMaxS = clusterS;
        }
      }

      if (
        bossAlivePastEntry ||
        bestClusterHasBoss ||
        bestCluster >= 4 ||
        (bestCluster >= 3 && bestClusterMaxS >= 0.32) ||
        (bestCluster >= 2 && bestClusterMaxS >= 0.65) ||
        maxAliveS >= 0.82
      ) {
        this.castHeroPower('meteor');
      }
    }

    if (rallyReady) {
      if (
        bossInRange ||
        inRangeCount >= 4 ||
        (inRangeCount >= 3 && maxInRangeS >= 0.4) ||
        (inRangeCount >= 2 && (inRangeHp >= 200 || maxInRangeS >= 0.65))
      ) {
        this.castHeroPower('rally');
      }
    }

    if (freezeReady) {
      if (
        bossInRange ||
        (inRangeCount >= 4 && maxInRangeS >= 0.28) ||
        (inRangeCount >= 2 && maxInRangeS >= 0.6) ||
        (inRangeCount >= 1 && maxInRangeS >= 0.72)
      ) {
        this.castHeroPower('freeze');
      }
    }
  }

  // --- Simulation Step (CanvasBattleEngine.ts lines 2156-3256) ---

  private tagNewProjectiles(prevDef: DefenderRuntime | null, projStartIdx: number): void {
    if (!prevDef) return;
    for (let i = projStartIdx; i < this.projectiles.length; i++) {
      this.projectiles[i].owner = prevDef;
    }
  }

  private mergeSplitChildren(allCreatures: CreatureRuntime[]): void {
    if (this.creatures !== allCreatures) {
      for (const c of this.creatures) {
        if (!allCreatures.includes(c)) allCreatures.push(c);
      }
    }
  }

  private stepWaveTick(dt: number): 'running' | 'wave_cleared' | 'anchor_fell' {
    // Hero power timers (CanvasBattleEngine.ts lines 2157-2158)
    if (this.rallyTimer > 0) this.rallyTimer = Math.max(0, this.rallyTimer - dt);
    if (this.freezeTimer > 0) this.freezeTimer = Math.max(0, this.freezeTimer - dt);

    // Spawn creatures during active wave (lines 2162-2168)
    this.waveClock += dt;
    while (this.spawnQueue.length > 0 && this.spawnQueue[0].at <= this.waveClock) {
      const ticket = this.spawnQueue.shift()!;
      this.spawnCreature(ticket.type, ticket.hpMult, 0, undefined, false, ticket.path ?? 0);
    }

    // Update creatures (lines 2171-2452)
    for (const cr of this.creatures) {
      this._spawnPathCtx = cr.pathIdx || 0;
      if (cr.alive && cr.s > this._waveMaxS) this._waveMaxS = Math.min(1, cr.s);
      if (!cr.alive) continue;

      if (cr.slowTimer > 0) {
        cr.slowTimer -= dt;
        if (cr.slowTimer <= 0) cr.slowMult = 1;
      }
      if (cr.foamTimer > 0) {
        cr.foamTimer = Math.max(0, cr.foamTimer - dt);
        if (cr.foamTimer <= 0) {
          cr.foamSlow = 0;
          cr.foamBurnDps = 0;
          cr.foamAge = 0;
          if (cr.slowTimer <= 0) cr.slowMult = 1;
        } else {
          cr.foamAge += dt;
          const foamResist = cr.cfg.slowResist || 0;
          const foamMult = 1 - cr.foamSlow * (1 - foamResist);
          if (foamMult < cr.slowMult) cr.slowMult = foamMult;
          if (cr.foamBurnDps > 0 && cr.foamAge >= 2.0) {
            this.damageCreature(cr, cr.foamBurnDps * dt, {
              damageType: 'fire',
              isDot: true,
              source: cr.foamOwnerType ?? 'foam',
            });
            if (!cr.alive) continue;
          }
        }
      }
      if (cr.armorShredTimer > 0) {
        cr.armorShredTimer = Math.max(0, cr.armorShredTimer - dt);
      }
      if (cr.corrodeTimer > 0) {
        cr.corrodeTimer = Math.max(0, cr.corrodeTimer - dt);
      }
      if (cr.burnTimer > 0) {
        cr.burnTimer = Math.max(0, cr.burnTimer - dt);
      }
      // S-400: the Gamma Ray's glow goes on hurting a creature wherever it walks. No armor stops it.
      if ((cr.glowT || 0) > 0) {
        cr.glowT = Math.max(0, (cr.glowT || 0) - dt);
        // S-469: a level may weaken the glow (trapPower.gammaray), as in the game.
        this.damageCreature(cr, (cr.glowDps || 0) * trapPowerFor(this.level, 'gammaray') * dt, { damageType: 'true', isDot: true, source: cr.glowOwner });
        if (!cr.alive) continue;
      }
      const crCfg = cr.cfg;
      if (crCfg.regen && crCfg.regen > 0 && cr.corrodeTimer <= 0 && cr.burnTimer <= 0) {
        if (cr.hp < cr.maxHp) {
          cr.hp = Math.min(cr.maxHp, cr.hp + crCfg.regen * cr.maxHp * dt);
        }
      }
      if ((cr.frostWard || 0) > 0) cr.frostWard = Math.max(0, (cr.frostWard || 0) - dt);
      if (cr.shieldTimer > 0) {
        cr.shieldTimer = Math.max(0, cr.shieldTimer - dt);
      }
      if (cr.pullImmuneTimer > 0) {
        cr.pullImmuneTimer = Math.max(0, cr.pullImmuneTimer - dt);
      }
      if (cr.freezeImmuneTimer > 0) {
        cr.freezeImmuneTimer = Math.max(0, cr.freezeImmuneTimer - dt);
      }

      // S-268: the charge. A stun or a Golem hold ends the sprint at once and starts the rest.
      if ((cr as any).chargeT > 0) {
        if (cr.freezeTimer > 0 || cr.heldBy) {
          (cr as any).chargeT = 0;
          (cr as any).chargeRest = CHARGE_RULES.restSeconds;
        } else {
          (cr as any).chargeT = Math.max(0, (cr as any).chargeT - dt);
          if ((cr as any).chargeT === 0) (cr as any).chargeRest = CHARGE_RULES.restSeconds;
        }
      } else if ((cr as any).chargeRest > 0) {
        (cr as any).chargeRest = Math.max(0, (cr as any).chargeRest - dt);
      }

      if (cr.freezeTimer > 0) {
        cr.freezeTimer = Math.max(0, cr.freezeTimer - dt);
        continue;
      }

      // Forge Weaver: periodic Golden Forge Pulse heals & shields up to 3 nearby allies (lines 2203-2237)
      // S-183: every healer (the Siren too) pulses the same way, with the game's HEALER_RULES.
      if (isHealer(cr.type, crCfg)) {
        cr.abilityCd -= dt;
        if (cr.abilityCd <= 0) {
          cr.abilityCd = HEALER_RULES.every;
          const auraR = HEALER_RULES.range * RANGE_UNIT_PX;
          const allies = this.creatures
            .filter(
              (a) =>
                a.alive &&
                a !== cr &&
                within(a.x - cr.x, a.y - cr.y, auraR)
            )
            .sort((a, b) => a.hp / Math.max(1, a.maxHp) - b.hp / Math.max(1, b.maxHp))
            .slice(0, HEALER_RULES.count);
          for (const ally of allies) {
            const healAmt = Math.max(HEALER_RULES.minHeal, Math.round(ally.maxHp * HEALER_RULES.healShare));
            ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
            ally.shieldTimer = Math.max(ally.shieldTimer, HEALER_RULES.shieldSeconds);
          }
        }
      } else if (crCfg.frostWard) {
        // S-152B Frost Witch: Frost Ward on up to 3 nearby creatures (the boss first, then the toughest).
        cr.abilityCd -= dt;
        if (cr.abilityCd <= 0) {
          cr.abilityCd = FROSTFANG_RULES.wardEvery;
          const auraR = FROSTFANG_RULES.wardRange * RANGE_UNIT_PX;
          const allies = this.creatures
            .filter((a) => a.alive && a !== cr && !a.cfg.frostWard && within(a.x - cr.x, a.y - cr.y, auraR))
            .sort((a, b) => (b.cfg.isBoss ? 1 : 0) - (a.cfg.isBoss ? 1 : 0) || b.maxHp - a.maxHp)
            .slice(0, FROSTFANG_RULES.wardCount);
          for (const ally of allies) {
            ally.frostWard = Math.max(ally.frostWard || 0, FROSTFANG_RULES.wardSeconds);
          }
        }
      } else if (cr.cfg.jam) {
        // S-330 Hornet Drone: the same rule as the game. It jams the closest tower (kind 'tower', never a road
        // defender) within jam.range for jam.seconds, every jam.every seconds, and skips a tower that is already stopped.
        cr.abilityCd -= dt;
        if (cr.abilityCd <= 0) {
          const jam = cr.cfg.jam;
          const reach = jam.range * RANGE_UNIT_PX;
          let best: DefenderRuntime | null = null;
          let bestD = Infinity;
          for (const d of this.defenders) {
            if (this.getDefenderDef(d.type)?.kind !== 'tower' || (d.frozenUntil || 0) > this.simClock) continue;
            const dd = Math.hypot(d.pad.x - cr.x, d.pad.y - cr.y);
            if (dd <= reach && dd < bestD) {
              bestD = dd;
              best = d;
            }
          }
          if (best) {
            best.frozenUntil = this.simClock + jam.seconds;
            cr.abilityCd = jam.every;
          }
        }
      } else if (cr.type === 'frostwyrm') {
        // S-152B The Frostfang Wyrm: Frost Breath freezes the closest tower in reach (not traps) and it swoops to
        // the ground; under 3/4 health it lands for good; at 2/3 and 1/3 health it calls 2 Frost Witches.
        cr.abilityCd -= dt;
        if (cr.abilityCd <= 0) {
          const reach = FROSTFANG_RULES.breathRange * RANGE_UNIT_PX;
          let best: DefenderRuntime | null = null;
          let bestD = Infinity;
          for (const d of this.defenders) {
            if (this.getBehavior(d.type) === 'spike' || (d.frozenUntil || 0) > this.simClock) continue;
            const dd = Math.hypot(d.pad.x - cr.x, d.pad.y - cr.y);
            if (dd <= reach && dd < bestD) {
              bestD = dd;
              best = d;
            }
          }
          if (best) {
            best.frozenUntil = this.simClock + FROSTFANG_RULES.breathFreeze;
            cr.abilityCd = FROSTFANG_RULES.breathEvery;
            cr.groundUntil = Math.max(cr.groundUntil, this.simClock + FROSTFANG_RULES.swoopSeconds);
          }
        }
        const frac = cr.hp / Math.max(1, cr.maxHp);
        if (frac < FROSTFANG_RULES.landAt) cr.groundUntil = Infinity;
        const calls = FROSTFANG_RULES.callCount;
        if (
          (cr.summonsUsed === 0 && frac < FROSTFANG_RULES.callAt[0]) ||
          (cr.summonsUsed === calls && frac < FROSTFANG_RULES.callAt[1])
        ) {
          cr.summonsUsed += calls;
          for (let k = 0; k < calls; k++) {
            this.spawnCreature('frostwitch', FROSTFANG_RULES.callHp, Math.max(0.01, cr.s - 0.02), k === 0 ? -18 : 18);
          }
        }
      } else if (cr.type === 'leviathan') {
        // S-204 Deep Call (as in the game): under each share in LEVIATHAN_RULES.callAt it calls callCount Eel Strikes beside it.
        const frac = cr.hp / Math.max(1, cr.maxHp);
        const k = cr.summonsUsed / Math.max(1, LEVIATHAN_RULES.callCount);
        if (k < LEVIATHAN_RULES.callAt.length && frac < LEVIATHAN_RULES.callAt[k]) {
          cr.summonsUsed += LEVIATHAN_RULES.callCount;
          for (let j = 0; j < LEVIATHAN_RULES.callCount; j++) this.spawnCreature('eelstrike', LEVIATHAN_RULES.callHp, Math.max(0.01, cr.s - 0.02), (j - 1) * 18);
        }
      } else if (cr.type === 'ashtitan') {
        // S-279 Eruption (as in the game): under each share in ERUPTION_RULES.callAt it calls Fire Elementals beside it
        // and every tower (not traps) close by freezes.
        const frac = cr.hp / Math.max(1, cr.maxHp);
        const k = cr.summonsUsed / Math.max(1, ERUPTION_RULES.callCount);
        if (k < ERUPTION_RULES.callAt.length && frac < ERUPTION_RULES.callAt[k]) {
          cr.summonsUsed += ERUPTION_RULES.callCount;
          for (let j = 0; j < ERUPTION_RULES.callCount; j++) {
            this.spawnCreature('fireelemental', ERUPTION_RULES.callHp, Math.max(0.01, cr.s - 0.02), (j - 0.5) * 22);
          }
          for (const d of this.defenders) {
            if (['spike', 'fog', 'shocktrap'].includes(d.type)) continue;
            if (Math.hypot(d.pad.x - cr.x, d.pad.y - cr.y) <= ERUPTION_RULES.freezeRange * RANGE_UNIT_PX) {
              d.frozenUntil = Math.max(d.frozenUntil || 0, this.simClock + ERUPTION_RULES.freezeSeconds);
            }
          }
        }
      } else if (cr.type === 'overlord') {
        // S-362 Escort Call (as in the game): under each share in OVERLORD_RULES.callAt it sends out Escort Gunships.
        const frac = cr.hp / Math.max(1, cr.maxHp);
        const k = cr.summonsUsed / Math.max(1, OVERLORD_RULES.callCount);
        if (k < OVERLORD_RULES.callAt.length && frac < OVERLORD_RULES.callAt[k]) {
          cr.summonsUsed += OVERLORD_RULES.callCount;
          for (let j = 0; j < OVERLORD_RULES.callCount; j++) {
            this.spawnCreature('gunship', OVERLORD_RULES.callHp, Math.max(0.01, cr.s - 0.02), (j - 0.5) * 22);
          }
        }
      } else if (cr.type === 'vaultkeeper') {
        // S-437 Sand Form (as in the game): under each share in KEEPER_RULES.sandAt it turns to sand for sandSeconds.
        const k = cr.summonsUsed;
        if (k < KEEPER_RULES.sandAt.length && cr.hp / Math.max(1, cr.maxHp) < KEEPER_RULES.sandAt[k]) {
          cr.summonsUsed += 1;
          cr.sandUntil = this.simClock + KEEPER_RULES.sandSeconds;
        }
      } else if (cr.type === 'heartrift') {
        // S-526 The call (as in the game): under each share in HEART_RULES.callAt a Rift Champion steps out of each side rift.
        const k = cr.summonsUsed;
        if (k < HEART_RULES.callAt.length && cr.hp / Math.max(1, cr.maxHp) < HEART_RULES.callAt[k]) {
          cr.summonsUsed += 1;
          for (const road of HEART_RULES.callRoads) this.spawnCreature('riftchampion', HEART_RULES.callHp, 0, 0, false, road);
        }
      } else if (cr.type === 'ironwarden') {
        // Iron Warden boss: Iron Aegis shield slam + Cinder Imp summons (lines 2238-2278)
        cr.abilityCd -= dt;
        if (cr.abilityCd <= 0) {
          cr.abilityCd = 6.5;
          const slamR = 3.4 * RANGE_UNIT_PX;
          for (const ally of this.creatures) {
            if (!ally.alive || ally === cr) continue;
            if (within(ally.x - cr.x, ally.y - cr.y, slamR)) {
              ally.shieldTimer = Math.max(ally.shieldTimer, 3.5);
            }
          }
          if (cr.summonsUsed < 6 && cr.s > 0.05 && cr.s < 0.88) {
            const count = Math.min(2, 6 - cr.summonsUsed);
            cr.summonsUsed += count;
            for (let k = 0; k < count; k++) {
              this.spawnCreature(
                'cinderimp',
                1.25,
                Math.max(0.01, cr.s - 0.015),
                k === 0 ? -18 : 18
              );
            }
          }
        }
      }

      if (cr.dashTimer > 0) {
        cr.dashTimer = Math.max(0, cr.dashTimer - dt);
      }

      // Gale Wraith wind dash (lines 2297-2316)
      if (cr.type === 'galewraith' && !cr.heldBy) {
        cr.abilityCd -= dt;
        if (cr.abilityCd <= 0 && cr.slowTimer <= 0 && cr.s > 0.04 && cr.s < 0.9) {
          cr.abilityCd = 4.8;
          cr.dashTimer = 1.15;
        }
      }

      // Held in melee combat by a Stone Golem (lines 2318-2340)
      if (cr.heldBy) {
        const golem = cr.heldBy;
        if (golem.downTimer > 0 || !this.defenders.includes(golem)) {
          cr.heldBy = null;
        } else {
          cr.attackCd -= dt;
          if (cr.attackCd <= 0) {
            cr.attackCd = 1.15;
            golem.hp -= cr.hitDmg;
            if (golem.hp <= 0) {
              golem.hp = 0;
              golem.downTimer = 10;
              for (const c of golem.holding) c.heldBy = null;
              golem.holding = [];
            }
          }
          continue;
        }
      }

      // Path movement (lines 2342-2383)
      const prevX = cr.x;
      const prevY = cr.y;
      const dashMult = (cr.dashTimer > 0 ? 1.85 : 1) * ((cr as any).chargeT > 0 ? CHARGE_RULES.speedMult : 1);
      // S-163: a pinned flier holds still.
      if (!((cr as any).pinnedUntil > this.simClock)) cr.s += cr.speed * cr.slowMult * dashMult * PATH_UNIT_FACTOR * dt;

      if (cr.s >= 1) {
        cr.alive = false;
        const prevLeak = this.leakedByType[cr.type] || { count: 0, anchorDmg: 0 };
        prevLeak.count += 1;
        prevLeak.anchorDmg += cr.anchorDmg;
        this.leakedByType[cr.type] = prevLeak;
        this.anchor = Math.max(0, this.anchor - cr.anchorDmg);
        if (this.anchor <= 0) {
          return 'anchor_fell';
        }
        continue;
      }

      const pt = this.paths[cr.pathIdx || 0].pointAt(cr.s);
      const nx = -pt.ty;
      const ny = pt.tx;
      cr.x = pt.x + nx * cr.lane;
      cr.y = pt.y + ny * cr.lane;
      cr.vx = cr.x - prevX;
      cr.vy = cr.y - prevY;
    }

    this.creatures = this.creatures.filter((c) => c.alive);

    // Cast charged Hero Powers when a big group or boss is in range
    this.maybeCastHeroPowers();

    // Update defenders (lines 2455-3106)
    this.simClock += dt;
    const rateBoost = this.rallyTimer > 0 ? 2 : 1;
    const allCreatures = this.creatures;
    this.detectRings = [];
    for (const d of this.defenders) {
      if (!this.getDefenderDef(d.type)?.detects) continue;
      this.detectRings.push({
        x: d.pad.x,
        y: d.pad.y,
        r: (this.getDefenderStats(d).range || 6.8) * RANGE_UNIT_PX,
      });
    }
    let prevDef: DefenderRuntime | null = null;
    let projStartIdx = this.projectiles.length;
    for (const def of this.defenders) {
      this.aimingDef = def;
      const st = this.getDefenderStats(def);
      this.mergeSplitChildren(allCreatures);
      this.tagNewProjectiles(prevDef, projStartIdx);
      prevDef = def;
      projStartIdx = this.projectiles.length;
      this.curDef = def;
      // S-152B Frost Breath: a frozen tower does nothing until it thaws.
      if ((def.frozenUntil || 0) > this.simClock) continue;
      const defCfg = this.getDefenderDef(def.type);
      this.creatures = defCfg.airOnly
        ? allCreatures.filter((c) => this.isCreatureFlying(c))
        : defCfg.groundOnly
        ? allCreatures.filter((c) => !this.isCreatureFlying(c))
        : allCreatures;
      const behavior = this.getBehavior(def.type);

      if (behavior === 'archer') {
        // Archer Tower (lines 2462-2498)
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 6.8) * RANGE_UNIT_PX;
          const inRange = this.sortTargetsByPriority(
            this.creatures.filter(
              (cr) =>
                cr.alive &&
                this.canTarget(cr) &&
                within(cr.x - def.pad.x, cr.y - def.pad.y, rangePx)
            ),
            def.targetMode
          );
          const maxShots = st.multi || 1;
          const targets = inRange.slice(0, maxShots);
          if (targets.length > 0) {
            def.cd = 1 / (st.rate || 1.1);
            def.facingLeft = targets[0].x < def.pad.x;
            for (const target of targets) {
              this.projectiles.push({
                kind: 'arrow',
                sx: def.pad.x,
                sy: def.pad.y - 54,
                tx: target.x,
                ty: target.y - 22,
                target,
                progress: 0,
                duration: Math.max(
                  0.16,
                  Math.min(0.42, Math.hypot(target.x - def.pad.x, target.y - def.pad.y) / 760)
                ),
                dmg: st.dmg || 14,
              });
            }
          }
        }
      } else if (behavior === 'ember') {
        // Ember Cannon (lines 2499-2535)
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 6.6) * RANGE_UNIT_PX;
          const inRange = this.sortTargetsByPriority(
            this.creatures.filter(
              (cr) =>
                cr.alive &&
                this.canTarget(cr) &&
                within(cr.x - def.pad.x, cr.y - def.pad.y, rangePx)
            ),
            def.targetMode
          );
          // S-296: Swarm Rockets (multi 3) fires one rocket at each of up to three different creatures, as in the game.
          const emberTargets = inRange.slice(0, st.multi || 1);
          const target = emberTargets[0] || null;
          if (target) {
            def.cd = 1 / (st.rate || 0.65);
            def.facingLeft = target.x < def.pad.x;
            for (const et of emberTargets) {
              this.projectiles.push({
                kind: 'ember',
                sx: def.pad.x,
                sy: def.pad.y - 58,
                tx: et.x,
                ty: et.y - 16,
                target: et,
                progress: 0,
                duration: Math.max(
                  0.28,
                  Math.min(0.58, Math.hypot(et.x - def.pad.x, et.y - def.pad.y) / 560)
                ),
                dmg: st.dmg || 22,
                // S-144: an air-only cannon with no splash (Seeker Flak) hits one target, as in the game.
                splashRadius: (st.splash || (defCfg.airOnly ? 0 : 2.3)) * RANGE_UNIT_PX,
                // S-235: a frost shell (the Cryo Cannon) also slows, as in the game.
                chill: defCfg.damageType === 'frost' ? st.slow : undefined,
                // S-248: a Bunker Buster rocket takes armor off, as in the game.
                armorShred: st.armorShred,
              });
            }
          }
        }
      } else if (behavior === 'acid') {
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 5.0) * RANGE_UNIT_PX;
          const inRange = this.sortTargetsByPriority(
            this.creatures.filter(
              (cr) =>
                cr.alive &&
                this.canTarget(cr) &&
                (Boolean(st.glowDps) || !this.isCreatureFlying(cr)) &&
                within(cr.x - def.pad.x, cr.y - def.pad.y, rangePx)
            ),
            def.targetMode
          );
          // S-400: the Gamma Ray hits ground and air, and aims first at a creature that is not glowing.
          const target =
            (st.glowDps ? inRange.find((c) => (c.glowT || 0) <= GLOW_RULES.aimAgainSeconds) : undefined) || inRange[0] || null;
          if (target) {
            def.cd = 1 / (st.rate || 1.2);
            def.facingLeft = target.x < def.pad.x;
            this.projectiles.push({
              kind: 'acid',
              sx: def.pad.x,
              sy: def.pad.y - 58,
              tx: target.x,
              ty: target.y - 16,
              target,
              progress: 0,
              duration: st.glowDps
                ? 0.01 // S-400: a ray lands at once
                : Math.max(0.28, Math.min(0.58, Math.hypot(target.x - def.pad.x, target.y - def.pad.y) / 560)),
              dmg: st.dmg || 6,
              splashRadius: st.splash ? st.splash * RANGE_UNIT_PX : undefined,
              armorShred: st.glowDps ? 0 : st.armorShred || 2.5,
              ...(st.glowDps ? { glowDps: st.glowDps, glowSec: st.glowSec || 5, owner: def } : {}),
            });
          }
        }
      } else if (behavior === 'foam') {
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 5.4) * RANGE_UNIT_PX;
          const inRange = this.sortTargetsByPriority(
            this.creatures.filter(
              (cr) =>
                cr.alive &&
                this.canTarget(cr) &&
                !this.isCreatureFlying(cr) &&
                within(cr.x - def.pad.x, cr.y - def.pad.y, rangePx)
            ),
            def.targetMode
          );
          const target = inRange[0] || null;
          if (target) {
            def.cd = 1 / (st.rate || 0.9);
            def.facingLeft = target.x < def.pad.x;
            this.projectiles.push({
              kind: 'foam',
              sx: def.pad.x,
              sy: def.pad.y - 58,
              tx: target.x,
              ty: target.y - 16,
              target,
              progress: 0,
              duration: Math.max(
                0.28,
                Math.min(0.58, Math.hypot(target.x - def.pad.x, target.y - def.pad.y) / 560)
              ),
              dmg: st.dmg || 4,
              splashRadius: (st.splash || 1.5) * RANGE_UNIT_PX,
              maxHits: st.maxHits || 3,
              foam: st.foam || 2.5,
              foamSlow: st.slow || 0.45,
              burnDps: st.burnDps || 0,
            });
          }
        }
      } else if (behavior === 'tesla') {
        // Tesla Spire: Overcharge Beam & Chain Lightning (lines 2536-2691)
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 6.4) * RANGE_UNIT_PX;

          if (st.beamRamp) {
            let target: CreatureRuntime | null = null;
            // S-169: a laser never aims at a creature it cannot hurt (the Mirror Crab), as in the game.
            const isLaser = this.getDefenderDef(def.type)?.damageType === 'laser';
            if (def.beamTargetId) {
              const existing = this.creatures.find(
                (cr) =>
                  cr.alive &&
                  this.canTarget(cr) &&
                  cr.id === def.beamTargetId &&
                  !(isLaser ? laserCannotHurt(cr.cfg) : zapCannotHurt(cr.cfg)) &&
                  within(cr.x - def.pad.x, cr.y - def.pad.y, rangePx)
              );
              if (existing) target = existing;
            }
            if (!target) {
              const inRange = this.sortTargetsByPriority(
                this.creatures.filter(
                  (cr) =>
                    cr.alive &&
                    this.canTarget(cr) &&
                    !(isLaser ? laserCannotHurt(cr.cfg) : zapCannotHurt(cr.cfg)) &&
                    within(cr.x - def.pad.x, cr.y - def.pad.y, rangePx)
                ),
                def.targetMode
              );
              target = inRange[0] || null;
            }

            if (target) {
              if (def.beamTargetId === target.id) {
                def.beamStacks = Math.min(7, (def.beamStacks || 0) + 1);
              } else {
                def.beamTargetId = target.id;
                def.beamStacks = 0;
              }
              const stacks = def.beamStacks || 0;
              const mult = 1 + stacks * st.beamRamp;
              const hitDmg = Math.round((st.dmg || 38) * mult);
              def.cd = 1 / (st.rate || 1.5);
              def.facingLeft = target.x < def.pad.x;
              // S-258: Twin Laser's second beam (as in the game): the next creature in range takes 86%.
              // S-362: Sweeping Orbit has its own hops (below), so it takes no Twin Laser beam.
              const twinSecond =
                isLaser && def.type !== 'orbital' && def.type !== 'ion' && def.spec === 'a'
                  ? this.sortTargetsByPriority(
                      this.creatures.filter(
                        (cr) =>
                          cr.alive &&
                          cr.id !== target!.id &&
                          this.canTarget(cr) &&
                          !laserCannotHurt(cr.cfg) &&
                          within(cr.x - def.pad.x, cr.y - def.pad.y, rangePx)
                      ),
                      def.targetMode
                    )[0] || null
                  : null;
              this.damageCreature(target, hitDmg, {
                damageType: 'electric',
                armorPierce: this.powerPlanRules && def.type === 'tesla',
              });
              if (twinSecond) this.damageCreature(twinSecond, Math.round(hitDmg * 0.86), { damageType: 'electric' });
              // S-362 Sweeping Orbit (as in the game): the beam jumps to the closest creature within chainRange, up to
              // chain creatures, each hop 86% of the one before.
              // S-420: Ion Storm hops the same way.
              if ((def.type === 'orbital' || def.type === 'ion') && (st.chain || 1) > 1) {
                const struck: CreatureRuntime[] = [target];
                while (struck.length < (st.chain || 1)) {
                  const prev = struck[struck.length - 1];
                  let next: CreatureRuntime | null = null;
                  let best = (st.chainRange || 4.5) * RANGE_UNIT_PX;
                  for (const cand of this.creatures) {
                    if (!cand.alive || struck.includes(cand) || !this.canTarget(cand) || laserCannotHurt(cand.cfg)) continue;
                    const d = Math.hypot(cand.x - prev.x, cand.y - prev.y);
                    if (d <= best) {
                      best = d;
                      next = cand;
                    }
                  }
                  if (!next) break;
                  struck.push(next);
                }
                struck.slice(1).forEach((cr, i) => {
                  this.damageCreature(cr, Math.round(hitDmg * Math.max(0.55, Math.pow(0.86, i + 1))), { damageType: 'electric' });
                });
              }
            } else {
              def.beamTargetId = null;
              def.beamStacks = 0;
            }
          } else {
            // S-198: the chain never aims or jumps at a creature zap cannot hurt (the Jelly Drifter), as in the game.
            // S-255: a chain of light (the Prism) skips what lasers cannot hurt instead.
            // S-469: a chain of true damage (the Photon Spire) can hurt every creature, so it skips none.
            const chainType = this.getDefenderDef(def.type)?.damageType;
            const cannot = chainType === 'true' ? () => false : chainType === 'laser' ? laserCannotHurt : zapCannotHurt;
            const inRange = this.sortTargetsByPriority(
              this.creatures.filter(
                (cr) =>
                  cr.alive &&
                  this.canTarget(cr) &&
                  !cannot(cr.cfg) &&
                  within(cr.x - def.pad.x, cr.y - def.pad.y, rangePx)
              ),
              def.targetMode
            );
            const primary = inRange[0] || null;
            if (primary) {
              def.cd = 1 / (st.rate || 0.9);
              def.facingLeft = primary.x < def.pad.x;

              const maxTargets = Math.max(1, st.chain || 3);
              const chainRangePx = (st.chainRange || 3.4) * RANGE_UNIT_PX;
              const struck: CreatureRuntime[] = [primary];
              const struckIds = new Set<string>([primary.id]);

              while (struck.length < maxTargets) {
                const prev = struck[struck.length - 1];
                let nextTarget: CreatureRuntime | null = null;
                let bestDist = chainRangePx;
                for (const cand of this.creatures) {
                  if (!cand.alive || struckIds.has(cand.id) || !this.canTarget(cand) || cannot(cand.cfg)) continue;
                  const d = Math.hypot(cand.x - prev.x, cand.y - prev.y);
                  if (d <= bestDist) {
                    bestDist = d;
                    nextTarget = cand;
                  }
                }
                if (!nextTarget) break;
                struck.push(nextTarget);
                struckIds.add(nextTarget.id);
              }

              const baseDmg = st.dmg || 20;
              struck.forEach((cr, hopIdx) => {
                const hopMult = Math.max(0.55, Math.pow(0.86, hopIdx));
                const hopDmg = Math.round(baseDmg * hopMult);
                this.damageCreature(cr, hopDmg, { damageType: 'electric' });
              });
            }
          }
        }
      } else if (behavior === 'rail') {
        // Rail Turret: armor pierce, line pierce, armor shred (lines 2692-2805)
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 8.6) * RANGE_UNIT_PX;
          const inRange = this.sortTargetsByPriority(
            this.creatures.filter(
              (cr) =>
                cr.alive &&
                this.canTarget(cr) &&
                within(cr.x - def.pad.x, cr.y - def.pad.y, rangePx)
            ),
            def.targetMode,
            true
          );
          // S-163: the Harpoon aims at fliers in range first.
          if (def.type === 'harpoon') {
            const fl = inRange.filter((c) => this.isCreatureFlying(c));
            if (fl.length) inRange.splice(0, inRange.length, ...fl, ...inRange.filter((c) => !this.isCreatureFlying(c)));
          }
          const primary = inRange[0] || null;
          if (primary) {
            def.cd = 1 / (st.rate || 0.72);
            def.facingLeft = primary.x < def.pad.x;
            const muzzleX = def.pad.x + (def.facingLeft ? -26 : 26);
            const muzzleY = def.pad.y - 62;
            const ty = primary.y - (primary.cfg.flying ? 34 : 24);
            const dx = primary.x - muzzleX;
            const dy = ty - muzzleY;
            const dist = Math.max(1, Math.hypot(dx, dy));
            const ux = dx / dist;
            const uy = dy / dist;

            const pierceMax = st.pierceCount || 1;
            const hitTargets: CreatureRuntime[] = [primary];

            if (pierceMax > 1) {
              const beamLen = Math.min(rangePx * 1.15, dist + 240);
              const extras: Array<{ cr: CreatureRuntime; proj: number }> = [];
              for (const cand of this.creatures) {
                if (!cand.alive || cand === primary) continue;
                const cy = cand.y - (cand.cfg.flying ? 34 : 24);
                const rx = cand.x - muzzleX;
                const ry = cy - muzzleY;
                const proj = rx * ux + ry * uy;
                if (proj < 16 || proj > beamLen) continue;
                const perp = Math.abs(rx * -uy + ry * ux);
                if (perp <= 38) {
                  extras.push({ cr: cand, proj });
                }
              }
              extras.sort((a, b) => a.proj - b.proj);
              for (const ex of extras) {
                if (hitTargets.length >= pierceMax) break;
                hitTargets.push(ex.cr);
              }
            }

            const baseDmg = st.dmg || 34;
            hitTargets.forEach((cr, idx) => {
              const hitDmg = idx === 0 ? baseDmg : Math.round(baseDmg * 0.85);
              this.damageCreature(cr, hitDmg, {
                armorPierce: Boolean(st.armorPierce),
                armorShred: st.armorShred,
                damageType: 'rail',
              });
            });
          }
        }
      } else if (behavior === 'spike') {
        // Spike Pit / Blade Pit / Tar Pit: ground-only DoT & optional slow (lines 2806-2831)
        const rangePx = (st.radius || st.range || 2.2) * RANGE_UNIT_PX;
        for (const cr of this.creatures) {
          if (!cr.alive || this.isCreatureFlying(cr)) continue;
          if ((cr.cfg as any).leapsTraps) continue; // S-204: the Eel Strike leaps a Spike Pit
          if (within(cr.x - def.pad.x, cr.y - def.pad.y, rangePx)) {
            // S-198: a Poison Fog (acid) also takes armor off for armorShred seconds after the creature leaves it.
            // S-284: road trap power for this level (1 unless the level sets trapPower).
            this.damageCreature(cr, (st.dps || 12) * trapPowerFor(this.level, def.type) * rateBoost * dt, {
              damageType: 'physical',
              isDot: true,
              armorShred: st.armorShred,
            });
            if (st.slow) {
              const resist = cr.cfg.slowResist || 0;
              const mult = 1 - st.slow * (1 - resist);
              if (mult < cr.slowMult) cr.slowMult = mult;
              cr.slowTimer = Math.max(cr.slowTimer, 0.45 * (1 - resist * 0.5));
              this.recordSupport(def.type, cr);
            }
          }
        }
      } else if (behavior === 'shocktrap') {
        // S-269 Shock Trap: ground-only electric damage over time. Every zapEvery seconds every ground creature in the
        // field is stunned for zapStun seconds (slow resist does not cut it; a boss gets 45%).
        const rangePx = (st.radius || 2.8) * RANGE_UNIT_PX;
        const inField: CreatureRuntime[] = [];
        for (const cr of this.creatures) {
          if (!cr.alive || this.isCreatureFlying(cr)) continue;
          if ((cr.cfg as any).leapsTraps) continue;
          if (within(cr.x - def.pad.x, cr.y - def.pad.y, rangePx)) {
            inField.push(cr);
            this.damageCreature(cr, (st.dps || 0) * trapPowerFor(this.level, def.type) * rateBoost * dt, { damageType: 'electric', isDot: true });
          }
        }
        // A trap with nobody in it stays ready, so the first creature in is zapped at once; then it waits zapEvery seconds.
        def.zapCd = Math.max(0, (def.zapCd ?? 0) - dt * rateBoost);
        if (def.zapCd <= 0 && inField.length > 0) {
          def.zapCd = st.zapEvery || 4;
          for (const cr of inField) {
            const dur = (st.zapStun || 0.8) * (cr.cfg.isBoss ? 0.45 : 1);
            if (dur > cr.freezeTimer) cr.freezeTimer = dur;
            this.recordSupport(def.type, cr);
          }
        } else if (inField.length > 0) {
          // S-274: a charging beast that runs onto the trap is zapped at once, even while the trap waits (as in the game).
          for (const cr of inField) {
            if (!(((cr as any).chargeT || 0) > 0) || cr.freezeTimer > 0) continue;
            cr.freezeTimer = (st.zapStun || 0.8) * (cr.cfg.isBoss ? 0.45 : 1);
            this.recordSupport(def.type, cr);
          }
        }
      } else if (behavior === 'gravity') {
        // Gravity Snare / Singularity Well / Stasis Anchor (lines 2832-2958)
        const rangePx = (st.radius || 2.25) * RANGE_UNIT_PX;
        const trapped: CreatureRuntime[] = [];
        for (const cr of this.creatures) {
          if (!cr.alive) continue;
          const cfg = cr.cfg;
          if (this.isCreatureFlying(cr) && !st.hitsAir) continue;
          if (within(cr.x - def.pad.x, cr.y - def.pad.y, rangePx)) {
            trapped.push(cr);
            this.damageCreature(cr, (st.dps || 9) * rateBoost * dt, {
              armorPierce: Boolean(st.armorPierce),
              damageType: 'gravity',
              isDot: true,
            });
            if (st.slow) {
              const gravResist = Math.max(cfg.gravityResist || 0, (cfg.slowResist || 0) * 0.55);
              const mult = 1 - st.slow * (1 - gravResist);
              if (mult < cr.slowMult) cr.slowMult = mult;
              cr.slowTimer = Math.max(cr.slowTimer, 0.5 * (1 - gravResist * 0.5));
              this.recordSupport(def.type, cr);
            }
          }
        }

        // Periodic graviton pull-back pulse (lines 2858-2918)
        def.pullCd = (def.pullCd ?? (st.pullEvery || 3.2)) - dt * rateBoost;
        if (def.pullCd <= 0 && trapped.length > 0) {
          def.pullCd = st.pullEvery || 3.2;
          for (const cr of trapped) {
            const cfg = cr.cfg;
            const gravResist = cfg.gravityResist || 0;
            if (gravResist < 0.85 && cr.pullImmuneTimer <= 0) {
              const pull =
                (st.pullStrength || 0.018) *
                (1 - gravResist) *
                (cfg.isBoss ? 0.4 : 1);
              if (pull > 0.002) {
                cr.s = Math.max(0.01, cr.s - pull);
                const pt = this.paths[cr.pathIdx || 0].pointAt(cr.s);
                const nx = -pt.ty;
                const ny = pt.tx;
                cr.x = pt.x + nx * cr.lane;
                cr.y = pt.y + ny * cr.lane;
                cr.pullImmuneTimer = 5.5;
                this.recordSupport(def.type, cr);
              }
            }
            if (st.armorShred && st.armorShred > 0) {
              cr.armorShredTimer = Math.max(cr.armorShredTimer, st.armorShred);
              cr.shieldTimer = 0;
            }
          }
        }

        // Stasis Anchor periodic gravity freeze lock (lines 2921-2954)
        if (st.freezeEvery && st.freezeTime) {
          def.freezeCd -= dt * rateBoost;
          if (def.freezeCd <= 0 && trapped.length > 0) {
            def.freezeCd = st.freezeEvery;
            for (const cr of trapped) {
              const cfg = cr.cfg;
              const resist = Math.max(cfg.gravityResist || 0, cfg.slowResist || 0);
              if (resist >= 0.75) continue;
              if (cr.freezeImmuneTimer > 0) continue;
              const dur = st.freezeTime * (1 - resist * 0.65) * (cfg.isBoss ? 0.45 : 1);
              if (dur >= 0.25) {
                cr.freezeTimer = Math.max(cr.freezeTimer, dur);
                cr.freezeImmuneTimer = dur + 3.5;
                this.recordSupport(def.type, cr);
              }
            }
          }
        }
      } else if (behavior === 'golem') {
        // Stone Golem / Mountain Golem / Quake Golem (lines 2959-3031)
        if (def.downTimer > 0) {
          def.downTimer = Math.max(0, def.downTimer - dt);
          if (def.downTimer === 0) {
            def.hp = def.maxHp;
          }
          continue;
        }

        def.holding = def.holding.filter((c) => c.alive);
        const holdCap = st.hold || 2;
        if (def.holding.length < holdCap) {
          for (const cr of this.creatures) {
            if (!cr.alive || cr.heldBy || this.isCreatureFlying(cr) || def.holding.length >= holdCap) {
              continue;
            }
            if ((cr.cfg as any).leapsTraps || (cr.cfg as any).noHold) continue; // S-204: leaps the Golem; too big to hold
            if (within(cr.x - def.pad.x, cr.y - def.pad.y, 68)) {
              cr.heldBy = def;
              def.holding.push(cr);
              this.recordSupport(def.type, cr);
            }
          }
        }

        if (def.holding.length > 0) {
          def.cd -= dt * rateBoost;
          if (def.cd <= 0) {
            def.cd = 1 / (st.rate || 0.85);
            const target = def.holding[0];
            def.facingLeft = target.x < def.pad.x;
            this.damageCreature(target, st.dmg || 16, { damageType: 'physical' });

            if (st.cleave) {
              for (const cr of this.creatures) {
                if (
                  cr.alive &&
                  cr !== target &&
                  !this.isCreatureFlying(cr) &&
                  within(cr.x - def.pad.x, cr.y - def.pad.y, 105)
                ) {
                  this.damageCreature(cr, (st.dmg || 16) * 0.65, { damageType: 'physical' });
                }
              }
            }
          }
        } else if (def.hp < def.maxHp) {
          def.hp = Math.min(def.maxHp, def.hp + def.maxHp * 0.08 * dt);
        }
      } else if (behavior === 'frost') {
        // Frost Totem / Glacier Totem / Blizzard Totem / Net Launcher (lines 3032-3105)
        const rangePx = (st.range || 3.8) * RANGE_UNIT_PX;
        const groundsAir = (st as DefenderLevelStats & { groundsAir?: number }).groundsAir;
        const groundEvery = (st as DefenderLevelStats & { groundEvery?: number }).groundEvery || 5;
        for (const cr of this.creatures) {
          if (!cr.alive) continue;
          if (within(cr.x - def.pad.x, cr.y - def.pad.y, rangePx)) {
            const crCfg = cr.cfg;
            if ((this.powerPlanRules || def.type === 'net') && groundsAir && crCfg.flying && !(cr.groundNext > this.simClock)) {
              cr.groundUntil = this.simClock + groundsAir;
              cr.groundNext = this.simClock + groundEvery;
              this.recordSupport(def.type, cr);
            }
            if (!crCfg.frostproof) {
              const resist = crCfg.slowResist || 0;
              const mult = 1 - (st.slow || 0.35) * (1 - resist);
              if (mult < cr.slowMult) cr.slowMult = mult;
              cr.slowTimer = Math.max(cr.slowTimer, 0.45 * (1 - resist * 0.5));
              this.recordSupport(def.type, cr);
            }
            if (st.dps) {
              // S-400: a level may weaken the Chrono Tower's harm (trapPower.chrono). Its slow stays.
              const harm = def.type === 'chrono' ? trapPowerFor(this.level, 'chrono') : 1;
              this.damageCreature(cr, st.dps * harm * rateBoost * dt, {
                damageType: 'frost',
                isDot: true,
              });
            }
          }
        }
        if (st.freezeEvery) {
          def.freezeCd -= dt * rateBoost;
          if (def.freezeCd <= 0) {
            const victims = this.creatures.filter(
              (c) =>
                c.alive &&
                !c.cfg.frostproof &&
                within(c.x - def.pad.x, c.y - def.pad.y, rangePx)
            );
            if (victims.length > 0) {
              def.freezeCd = st.freezeEvery;
              for (const v of victims) {
                const vCfg = v.cfg;
                if (vCfg.frostproof) continue;
                const slowRes = vCfg.slowResist || 0;
                if (slowRes >= 0.75) continue;
                if (v.freezeImmuneTimer > 0) continue;
                const dur = (st.freezeTime || 1.45) * (1 - slowRes * 0.65) * (vCfg.isBoss ? 0.45 : 1);
                if (dur >= 0.25) {
                  v.freezeTimer = Math.max(v.freezeTimer, dur);
                  v.freezeImmuneTimer = dur + 3.5;
                  this.recordSupport(def.type, v);
                }
              }
            }
          }
        }
      }
    }

    this.mergeSplitChildren(allCreatures);
    this.tagNewProjectiles(prevDef, projStartIdx);
    this.creatures = allCreatures;
    this.curDef = null;

    // Update arrows & ember cannon shells (lines 3109-3193)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      this.curDef = p.owner || null;
      if (p.target.alive) {
        p.tx = p.target.x;
        p.ty = p.target.y - (p.kind === 'ember' || p.kind === 'acid' || p.kind === 'foam' ? 14 : 22);
      }
      p.progress += dt / p.duration;
      if (p.progress >= 1) {
        if (p.kind === 'ember' && p.splashRadius) {
          for (const cr of this.creatures) {
            if (!cr.alive) continue;
            if (within(cr.x - p.tx, cr.y - p.ty, p.splashRadius)) {
              this.damageCreature(cr, p.dmg, { damageType: 'fire', armorShred: p.armorShred });
              // S-235: the Cryo Cannon's slow (ground creatures only; CRYO_RULES).
              if (p.chill && cr.alive && !this.isCreatureFlying(cr) && !cr.cfg.frostproof) {
                const resist = cr.cfg.slowResist || 0;
                const mult = 1 - p.chill * (1 - resist);
                if (mult < cr.slowMult) cr.slowMult = mult;
                cr.slowTimer = Math.max(cr.slowTimer, CRYO_RULES.slowSeconds * (1 - resist * 0.5));
              }
            }
          }
        } else if (p.kind === 'acid') {
          const shredSec = p.glowDps ? 0 : p.armorShred || 2.5;
          if (p.glowDps) {
            // S-400: the ray's hit, then the glow. One glow at a time: the strongest harm and the longest time count.
            const hits = p.splashRadius
              ? this.creatures.filter((cr) => cr.alive && within(cr.x - p.tx, cr.y - p.ty, p.splashRadius!))
              : p.target.alive
              ? [p.target]
              : [];
            for (const cr of hits) {
              if (phaseStops({ phase: this.isSand(cr) }, 'acid', cr.phaseBrokenUntil > this.simClock)) continue; // S-420: no glow on sand
              this.damageCreature(cr, p.dmg, { damageType: 'acid' });
              if (!cr.alive) continue;
              cr.glowDps = Math.max((cr.glowT || 0) > 0 ? cr.glowDps || 0 : 0, p.glowDps);
              cr.glowT = Math.max(cr.glowT || 0, p.glowSec || 5);
              cr.glowOwner = p.owner?.type;
            }
          } else if (p.splashRadius) {
            for (const cr of this.creatures) {
              if (!cr.alive || this.isCreatureFlying(cr)) continue;
              if (within(cr.x - p.tx, cr.y - p.ty, p.splashRadius)) {
                this.damageCreature(cr, p.dmg, {
                  damageType: 'acid',
                  armorShred: shredSec,
                  corrode: shredSec,
                });
              }
            }
          } else if (p.target.alive && !this.isCreatureFlying(p.target)) {
            this.damageCreature(p.target, p.dmg, {
              damageType: 'acid',
              armorShred: shredSec,
              corrode: shredSec,
            });
          }
        } else if (p.kind === 'foam') {
          const splashR = p.splashRadius || 1.5 * RANGE_UNIT_PX;
          const isWildfire = (p.burnDps || 0) > 0;
          const hitList = this.creatures
            .filter(
              (cr) =>
                cr.alive &&
                !this.isCreatureFlying(cr) &&
                within(cr.x - p.tx, cr.y - p.ty, splashR)
            )
            .sort(
              (a, b) =>
                Math.hypot(a.x - p.tx, a.y - p.ty) - Math.hypot(b.x - p.tx, b.y - p.ty)
            )
            .slice(0, p.maxHits || 3);
          for (const cr of hitList) {
            this.damageCreature(cr, p.dmg, {
              damageType: isWildfire ? 'fire' : 'physical',
            });
            if (!cr.alive) continue;
            const resist = cr.cfg.slowResist || 0;
            const foamDur = (p.foam || 2.5) * (1 - resist * 0.5);
            cr.foamTimer = Math.max(cr.foamTimer, foamDur);
            cr.foamSlow = Math.max(cr.foamSlow, p.foamSlow || 0.45);
            cr.foamOwnerType = this.curDef?.type ?? 'foam';
            if (this.curDef) this.recordSupport(this.curDef.type, cr);
            if (isWildfire) {
              cr.foamBurnDps = Math.max(cr.foamBurnDps, p.burnDps || 0);
            }
            const foamMult = 1 - cr.foamSlow * (1 - resist);
            if (foamMult < cr.slowMult) cr.slowMult = foamMult;
          }
        } else {
          if (p.target.alive) {
            this.damageCreature(p.target, p.dmg, { damageType: 'arrow' });
          }
        }
        this.projectiles.splice(i, 1);
      }
    }

    this.curDef = null;
    // Meteor strikes (CanvasBattleEngine.ts lines 3267-3334)
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.age += dt;
      if (m.age >= m.life && !m.impacted) {
        m.impacted = true;
        for (const cr of this.creatures) {
          if (cr.alive && within(cr.x - m.tx, cr.y - m.ty, 195)) {
            this.damageCreature(cr, HERO_POWERS.meteor.dmg || 55, {
              armorPierce: true,
              damageType: 'true',
              source: 'meteor',
            });
          }
        }
        this.meteors.splice(i, 1);
      }
    }

    // Check wave completion (line 3196)
    if (this.spawnQueue.length === 0 && this.creatures.length === 0) {
      return 'wave_cleared';
    }
    return 'running';
  }

  public run(): SimResult {
    let wavesCleared = 0;

    while (!this.done && this.wave < this.maxWaves) {
      const nextWaveNum = this.wave + 1;
      const crystalsBeforeReading = this.crystals;
      const anchorBeforeWave = this.anchor;

      // 1. Pre-wave reading round (no reading during waves)
      const { readingCrystals, lockCrystals, extrasCrystals } = this.runPreWaveReading();

      // 2. Execute tower builds, upgrades & sells scheduled before this wave
      const preBuy = this.executePlanBeforeWave(nextWaveNum);
      let waveSpent = preBuy.spent;
      let waveDefendersBuilt = preBuy.defendersBuilt;
      let waveUpgradesBought = preBuy.upgradesBought;

      if (this.spendLeftoverCrystals) {
        const extra = this.spendLeftoverCrystalsBeforeWave();
        waveSpent += extra.spent;
        waveUpgradesBought += extra.upgradesBought;
      }

      // 3. Start wave and run fixed-step combat loop until cleared or anchor falls
      this.startNextWave();
      const wasFinalWave = this.finalWave;
      const wasBonusWave = this.bonusActive;
      const currentBonusWaveNum = this.bonusActive ? this.bonusWave : 0;

      let tickStatus: 'running' | 'wave_cleared' | 'anchor_fell' = 'running';
      let elapsed = 0;
      let nextMidWaveBuyAt = 0.5;
      while (tickStatus === 'running' && elapsed < this.maxWaveDuration) {
        tickStatus = this.stepWaveTick(this.dt);
        elapsed += this.dt;
        if (
          this.buyDuringWaves &&
          tickStatus === 'running' &&
          elapsed + 1e-9 >= nextMidWaveBuyAt
        ) {
          nextMidWaveBuyAt += 0.5;
          const mid = this.executePlanBeforeWave(nextWaveNum + 1, false);
          waveSpent += mid.spent;
          waveDefendersBuilt += mid.defendersBuilt;
          waveUpgradesBought += mid.upgradesBought;
        }
      }

      let waveBonusAwarded = 0;

      if (tickStatus === 'anchor_fell') {
        // CanvasBattleEngine.ts lines 2365-2371
        if (this.bonusActive && this.bankedWin) {
          this.bonusAnchorFell = true;
          this.win = true;
          this.outcome = 'win';
        } else {
          this.win = false;
          this.outcome = 'loss';
        }
        this.done = true;
      } else if (tickStatus === 'running') {
        this.win = this.bankedWin;
        this.outcome = 'wave_timeout';
        this.done = true;
      } else {
        // Wave cleared — CanvasBattleEngine.ts lines 3196-3255
        wavesCleared += 1;

        // Between-wave recovery while reading next waveEvery words:
        // in-flight projectiles finish, attack cooldowns ready, beams unlock, golems rebuild/regen,
        // and any temporary hero power timers expire before the next wave begins.
        this.projectiles = [];
        this.meteors = [];
        this.rallyTimer = 0;
        this.freezeTimer = 0;
        for (const def of this.defenders) {
          def.cd = 0;
          def.beamTargetId = null;
          def.beamStacks = 0;
          def.holding = [];
          if (this.getBehavior(def.type) === 'golem') {
            def.downTimer = 0;
            def.hp = def.maxHp;
          }
        }

        if (this.bonusActive) {
          this.bonusWavesCleared = this.bonusWave;
          if (this.bonusWave >= this.level.bonusSurgeWaves) {
            this.win = true;
            this.outcome = 'win';
            this.done = true;
          } else {
            waveBonusAwarded = 15 + this.wave * 5;
            this.crystals += waveBonusAwarded;
            this.shards += waveBonusAwarded;
          }
        } else if (this.finalWave) {
          const ratio = this.anchor / this.level.anchor;
          this.bankedWin = true;
          this.bankedStars = ratio >= 0.85 ? 3 : ratio >= 0.45 ? 2 : 1;
          this.bankedAnchor = this.anchor;

          if (this.level.bonusSurgeWaves > 0) {
            waveBonusAwarded = 15 + this.wave * 5;
            this.crystals += waveBonusAwarded;
            this.shards += waveBonusAwarded;
            if (this.playBonusSurge) {
              this.bonusActive = true;
              this.bonusWave = 0;
              this.bonusWavesCleared = 0;
              this.finalWave = false;
            } else {
              this.win = true;
              this.outcome = 'win';
              this.done = true;
            }
          } else {
            this.win = true;
            this.outcome = 'win';
            this.done = true;
          }
        } else {
          waveBonusAwarded = 15 + this.wave * 5;
          this.crystals += waveBonusAwarded;
          this.shards += waveBonusAwarded;
        }
      }

      this.waveSnapshots.push({
        wave: this.wave,
        isFinalWave: wasFinalWave,
        isBonusWave: wasBonusWave,
        bonusWaveNum: currentBonusWaveNum,
        anchorAfter: this.anchor,
        anchorLost: anchorBeforeWave - this.anchor,
        crystalsBeforeReading,
        crystalsFromReading: readingCrystals,
        crystalsFromLocks: lockCrystals,
        crystalsSpent: waveSpent,
        crystalsFromKills: this.waveKillCrystals,
        crystalsFromWaveBonus: waveBonusAwarded,
        crystalsAfter: this.crystals,
        kills: this.waveKills,
        durationSec: Math.round(elapsed * 100) / 100,
        locksReady: this.locksReady,
        closest: +this._waveMaxS.toFixed(3),
        defendersBuilt: waveDefendersBuilt,
        upgradesBought: waveUpgradesBought,
        ...(this.extras ? { crystalsFromExtras: extrasCrystals } : {}),
      });
    }

    if (!this.done) {
      this.win = this.bankedWin;
      this.outcome = this.bankedWin ? 'win' : 'max_waves';
    }

    // Finish battle star & anchor rules — CanvasBattleEngine.ts lines 3405-3411
    const ratio = this.anchor / this.level.anchor;
    const computedStars = !this.win ? 0 : ratio >= 0.85 ? 3 : ratio >= 0.45 ? 2 : 1;
    const finalWin = this.bankedWin || this.win;
    const finalStars = this.bankedWin ? Math.max(this.bankedStars, computedStars) : computedStars;
    const finalAnchor = this.bankedWin && this.bonusAnchorFell ? this.bankedAnchor : this.anchor;
    const bonusTotal = this.level.bonusSurgeWaves;
    const bonusCompleted = this.bonusActive && this.bonusWavesCleared >= bonusTotal && bonusTotal > 0;

    const leakedByCreature: Record<string, number> = {};
    for (const [k, v] of Object.entries(this.leakedByType)) {
      if (v && v.count > 0) leakedByCreature[k] = v.count;
    }
    const roundedDamage: Record<string, number> = {};
    for (const [k, v] of Object.entries(this.damageByWeapon)) {
      if (v > 0) roundedDamage[k] = Math.round(v * 10) / 10;
    }

    return {
      win: finalWin,
      outcome: this.outcome,
      stars: finalStars,
      levelId: this.level.id,
      difficulty: this.difficulty,
      readingAccuracy: this.accuracy,
      wavesCleared,
      totalWavesRun: this.wave,
      finalAnchor,
      maxAnchor: this.level.anchor,
      finalCrystals: this.crystals,
      totalKills: this.kills,
      totalShards: this.shards,
      totalWordsRead: this.totalWordsRead,
      totalCleanReads: this.totalCleanReads,
      megaForges: this.megaForges,
      locksSealed: Array.from(this.sealedLocks),
      locksReady: this.locksReady,
      bonusWavesCleared: this.bonusActive ? this.bonusWavesCleared : 0,
      bonusTotal,
      bonusCompleted,
      bonusAnchorFell: this.bonusAnchorFell,
      powersUsed: this.powersUsed,
      leakedByType: this.leakedByType,
      combatReport: {
        killsByWeapon: this.killsByWeapon,
        supportByWeapon: this.supportByWeapon,
        damageByWeapon: roundedDamage,
        crystalsSpentByWeapon: this.crystalsSpentByWeapon,
        trailPositionsByWeapon: this.trailPositionsByWeapon,
        leakedByCreature,
      },
      waves: this.waveSnapshots,
      placementWarnings: this.placementWarnings,
    };
  }
}

/**
 * Run a single headless battle simulation at fixed time steps.
 */
export function simulateBattle(input: SimInput): SimResult {
  return new HeadlessBattleSim(input).run();
}

export { HeadlessBattleSim as __Sim };


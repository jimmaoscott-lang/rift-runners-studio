// Headless balance bot for Rift Runners.
// Samples legal placement spots, searches random tower plans, refines the top 20,
// and reports optimal (best), good (75th percentile), and their balance target average.

import {
  CREATURES,
  CreatureType,
  DEFENDERS,
  DefenderType,
  DIFFICULTIES,
  DifficultyId,
  FORGE_CONFIG,
  getLevelWaves,
  LevelConfig,
  LevelId,
  LEVELS,
} from '../data/level1';
import { LabRobotMode, NoRailBestSummary, RailOpeningsSummary } from './labTypes';
import { towerGroundReason, towerRoadReason } from '../game/buildGround';
import { BUILD_PADS } from '../data/buildGround';
import {
  DEFENDER_FIELD_LIMITS,
  ReadingAccuracy,
  SimDials,
  SimExtraCreatureDef,
  SimExtraDefenderDef,
  SimResult,
  simulateBattle,
  TargetPriority,
  TowerPlanItem,
  TowerUpgradeStep,
  TRAIL_MIN_PROGRESS,
} from './sim';

export interface BotPowerPlanContext {
  level: LevelConfig;
  extraDefenders: Record<string, SimExtraDefenderDef>;
  extraCreatures: Record<string, SimExtraCreatureDef>;
  powerPlanRules: true;
}

let activePowerPlanCtx: BotPowerPlanContext | null = null;

function getDef(t: string): SimExtraDefenderDef {
  return (
    activePowerPlanCtx?.extraDefenders[t] ??
    (DEFENDERS as Record<string, SimExtraDefenderDef>)[t]
  );
}

function getCr(c: string): SimExtraCreatureDef {
  return (
    activePowerPlanCtx?.extraCreatures[c] ??
    (CREATURES as Record<string, SimExtraCreatureDef>)[c]
  );
}

function beh(t: string): DefenderType {
  // S-144: built towers may name a behavior too (Flak Cannon fights like an Ember Cannon, air only).
  return getDef(t)?.behavior ?? (t as DefenderType);
}

function getFieldLimit(t: string): number | undefined {
  return getDef(t)?.fieldLimit ?? DEFENDER_FIELD_LIMITS[t as DefenderType];
}

const MAP_W = 1600;
const MAP_H = 900;
const RANGE_UNIT_PX = 26;

export interface PlacementSpot {
  id: string;
  kind: 'tower' | 'trail';
  u: number;
  v: number;
  x: number;
  y: number;
  /** Nearest normalized path position (0..1). */
  pathS: number;
  /** Reference pad ID on fixed-pad levels or legacy pad positions. */
  padId?: string;
  /** Number of path samples covered within ~7.5 world units (higher = better choke). */
  coverage: number;
  /** Optional Rail-range (8.6 world units) path sample count (used by Mr. Scott robot). */
  railCoverage?: number;
  /** Optional number of distinct trail passes inside Rail range (2+ = double-pass choke). */
  railPasses?: number;
  /** Optional exact-spot role tag for Mr. Scott's W3-L1 / W3-L2 layout. */
  exactRole?: 'rail' | 'archer' | 'gravity' | 'tesla';
  /** Optional index within exactRole spots. */
  exactIndex?: number;
}

export interface EvaluatedPlan {
  plan: TowerPlanItem[];
  result: SimResult;
  score: number;
  origin: 'random' | 'refined' | 'opening';
  saveHeroPowers?: boolean;
}

export interface MostLeakedInfo {
  type: CreatureType;
  name: string;
  count: number;
  anchorDmg: number;
}

export interface BalanceTargetSummary {
  winRate: number;
  anchorLeft: number;
  anchorPct: number;
  wavesCleared: number;
  score: number;
}

export interface BotSearchInput {
  levelId: LevelId;
  difficulty: DifficultyId;
  readingAccuracy: ReadingAccuracy;
  /** Number of random plans to test before local refinement (minimum 200, default 200). */
  randomPlans?: number;
  /** Number of top plans kept and refined each round (default 20). */
  topK?: number;
  /** Number of refinement rounds on the top plans (default 4). */
  refineRounds?: number;
  /** Small-change mutations tried per top plan per round (default 3). */
  mutationsPerPlan?: number;
  /** Target number of sampled placement spots (clamped to 40..60 on free-placement levels, default 50). */
  targetSpots?: number;
  /** Deterministic PRNG seed for plan generation & simulation (default 1). */
  seed?: number;
  /** Number of distinct word-roll seeds used to evaluate optimal & good plans (default 5). */
  wordRollSeeds?: number;
  /** Whether the robot uses charged Hero Powers (Rally, Meteor, Freeze). Default: true. */
  useHeroPowers?: boolean;
  /** Fixed sim timestep in seconds (default: 0.05). */
  dt?: number;
  /** Clean real-word payout mode (default 'speak'). */
  readMode?: 'speak' | 'tap';
  /** Whether to continue into Bonus Surge waves (default false). */
  playBonusSurge?: boolean;
  /** Optional safety cap on waves simulated (default 25). */
  maxWaves?: number;
  /** Optional builder difficulty dials. */
  dials?: SimDials;
  /** Optional override for level.startCrystals during Balance Lab verification probes. */
  overrideStartCrystals?: number;
  /** Optional override for level.balance[difficulty] during Balance Lab verification probes. */
  overrideBalanceScale?: number;
  /** Allow smaller plan counts strictly for fast suggestion-verification probes. */
  allowFastProbe?: boolean;
  /** Robot strategy mode: 'mr_scott' (new S-23 robot) or 'current' (legacy parity). Default: 'current'. */
  robotMode?: LabRobotMode;
  /** Optional starting plans (e.g. test plans) scored into search candidates in mr_scott mode. */
  startPlans?: TowerPlanItem[][];
  /** Optional Lab-only Power Plan context (W4 stand-in level, extra towers/creatures, Power Plan rules). */
  powerPlanCtx?: BotPowerPlanContext;
  /** Optional progress callback invoked periodically as plans finish evaluating. */
  onProgress?: (completedPlans: number, totalPlans: number) => void;
}

export interface BotSearchReport {
  levelId: LevelId;
  difficulty: DifficultyId;
  readingAccuracy: number;
  spots: PlacementSpot[];
  spotCount: number;
  towerSpotCount: number;
  trailSpotCount: number;
  evaluatedCount: number;
  randomCount: number;
  refinedCount: number;
  wordRollSeeds: number;
  winRateAll: number;
  winRateRandom: number;
  optimal: EvaluatedPlan;
  good: EvaluatedPlan;
  optimalWinRate: number;
  optimalAnchorPct: number;
  goodWinRate: number;
  goodAnchorPct: number;
  mostLeakedCreature?: MostLeakedInfo;
  balanceTarget: BalanceTargetSummary;
  top20: EvaluatedPlan[];
  randomPlansEvaluated: EvaluatedPlan[];
  railOpenings?: RailOpeningsSummary;
  noRailBest?: NoRailBestSummary;
  durationMs: number;
}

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

function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

// --- Geometry Helpers (matching CanvasBattleEngine.ts lines 282-381 & 699-836) ---

interface Vec2 {
  x: number;
  y: number;
}

class PathSampler {
  public readonly samples: Vec2[] = [];
  private readonly cumLen: number[] = [];
  public readonly totalLen: number;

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
    const b = this.samples[hi];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 1;
    return {
      x: a.x + dx * frac,
      y: a.y + dy * frac,
      tx: dx / d,
      ty: dy / d,
    };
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

  countCoveredSamples(x: number, y: number, radiusPx: number): number {
    const r2 = radiusPx * radiusPx;
    let count = 0;
    for (let i = 0; i < this.samples.length; i += 2) {
      const dx = this.samples[i].x - x;
      const dy = this.samples[i].y - y;
      if (dx * dx + dy * dy <= r2) count += 1;
    }
    return count;
  }

  measureRailCoverage(x: number, y: number): { railCoverage: number; railPasses: number } {
    const r2 = (8.6 * RANGE_UNIT_PX) ** 2;
    let railCoverage = 0;
    let passes = 0;
    let inSegment = false;
    let outGap = 0;
    let segSamples = 0;

    for (let i = 0; i < this.samples.length; i++) {
      const dx = this.samples[i].x - x;
      const dy = this.samples[i].y - y;
      const inside = dx * dx + dy * dy <= r2;
      if (inside) {
        railCoverage += 1;
        if (!inSegment) {
          if (passes === 0 || outGap >= 10) {
            passes += 1;
          }
          inSegment = true;
          segSamples = 1;
        } else {
          segSamples += 1;
        }
        outGap = 0;
      } else {
        if (inSegment && segSamples < 3 && passes > 0) {
          // Ignore tiny 1-2 sample grazing clips
          passes -= 1;
        }
        inSegment = false;
        outGap += 1;
      }
    }
    return { railCoverage, railPasses: Math.max(0, passes) };
  }
}

function isInsideNoBuildPoly(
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


// S-161: a level with two roads. The robot samples spots along every road and counts coverage on all of them.
class MultiSampler {
  parts: PathSampler[];
  constructor(lists: [number, number][][]) { this.parts = lists.map((l) => new PathSampler(l)); }
  pointAt(s: number) { const n = this.parts.length; const k = Math.min(n - 1, Math.floor(Math.max(0, Math.min(0.9999, s)) * n)); return this.parts[k].pointAt(s * n - k); }
  nearestPoint(x: number, y: number) { let b: any = null; for (const p of this.parts) { const r = p.nearestPoint(x, y); if (!b || r.dist < b.dist) b = r; } return b; }
  countCoveredSamples(x: number, y: number, r: number) { return this.parts.reduce((a, p) => a + p.countCoveredSamples(x, y, r), 0); }
  measureRailCoverage(x: number, y: number) { let c = 0, q = 0; for (const p of this.parts) { const r = p.measureRailCoverage(x, y); c += r.railCoverage; q += r.railPasses; } return { railCoverage: c, railPasses: q }; }
}
function makePathSampler(level: any): any {
  const ex = level.extraPathsUv as [number, number][][] | undefined;
  return ex && ex.length ? new MultiSampler([level.pathUv, ...ex]) : new PathSampler(level.pathUv);
}

function isLegalFreeSpot(
  level: LevelConfig,
  path: any,
  riverPath: PathSampler | null,
  wx: number,
  wy: number,
  kind: 'tower' | 'trail'
): { valid: boolean; x: number; y: number; pathS: number } {
  const riftPos = { x: level.riftUv[0] * MAP_W, y: level.riftUv[1] * MAP_H };
  const campPos = { x: level.campUv[0] * MAP_W, y: level.campUv[1] * MAP_H };
  const wardenPos = { x: level.wardenUv[0] * MAP_W, y: level.wardenUv[1] * MAP_H };
  const nearest = path.nearestPoint(wx, wy);

  if (kind === 'trail') {
    const px = nearest.x;
    const py = nearest.y;
    const u = px / MAP_W;
    const v = py / MAP_H;
    if (nearest.dist > 68) return { valid: false, x: wx, y: wy, pathS: nearest.s };
    if (nearest.s < TRAIL_MIN_PROGRESS) return { valid: false, x: px, y: py, pathS: nearest.s };
    // S-237: no trail defender on a bridge (level.bridgePolys, same rule as the game).
    if ((level.bridgePolys || []).some((bp) => isInsideNoBuildPoly(px, py, bp.points, 0))) {
      return { valid: false, x: px, y: py, pathS: nearest.s };
    }
    if (u < 0.36 && v > 0.81) return { valid: false, x: px, y: py, pathS: nearest.s };
    if (Math.hypot(px - riftPos.x, py - riftPos.y) < 70) return { valid: false, x: px, y: py, pathS: nearest.s };
    if (Math.hypot(px - campPos.x, py - campPos.y) < 76) return { valid: false, x: px, y: py, pathS: nearest.s };
    return { valid: true, x: px, y: py, pathS: nearest.s };
  }

  const u = wx / MAP_W;
  const v = wy / MAP_H;
  if (u < 0.045 || u > 0.945 || v < 0.095 || v > 0.905) {
    return { valid: false, x: wx, y: wy, pathS: nearest.s };
  }
  if ((u < 0.36 && v > 0.79) || (u < 0.24 && v < 0.12)) {
    return { valid: false, x: wx, y: wy, pathS: nearest.s };
  }
  // S-189: same two ground checks as the game (src/game/buildGround.ts).
  if (towerRoadReason(level.id, wx, wy, (x, y) => path.nearestPoint(x, y).dist)) return { valid: false, x: wx, y: wy, pathS: nearest.s };
  if (riverPath && riverPath.nearestPoint(wx, wy).dist < 46) {
    return { valid: false, x: wx, y: wy, pathS: nearest.s };
  }
  if (Math.hypot(wx - riftPos.x, wy - riftPos.y) < 72) return { valid: false, x: wx, y: wy, pathS: nearest.s };
  if (Math.hypot(wx - campPos.x, wy - campPos.y) < 78) return { valid: false, x: wx, y: wy, pathS: nearest.s };
  if (Math.hypot(wx - wardenPos.x, wy - wardenPos.y) < 48) return { valid: false, x: wx, y: wy, pathS: nearest.s };
  if (level.noBuildZones) {
    for (const z of level.noBuildZones) {
      if (Math.hypot(wx - z.u * MAP_W, wy - z.v * MAP_H) < z.r * MAP_W) {
        return { valid: false, x: wx, y: wy, pathS: nearest.s };
      }
    }
  }
  if (level.noBuildPolys) {
    for (const poly of level.noBuildPolys) {
      if (isInsideNoBuildPoly(wx, wy, poly.points, 12)) {
        return { valid: false, x: wx, y: wy, pathS: nearest.s };
      }
    }
  }
  // S-205: no ordinary tower spot on deep water.
  if (level.waterPolys) {
    for (const poly of level.waterPolys) {
      if (isInsideNoBuildPoly(wx, wy, poly.points, 12)) {
        return { valid: false, x: wx, y: wy, pathS: nearest.s };
      }
    }
  }
  if (towerGroundReason(level.id, wx, wy, nearest.dist)) return { valid: false, x: wx, y: wy, pathS: nearest.s };
  return { valid: true, x: wx, y: wy, pathS: nearest.s };
}

// --- 1. Legal Placement Spot Sampling (40 to 60 legal spots along the path) ---

export function samplePlacementSpots(
  levelId: LevelId,
  targetCount = 50,
  extraLevel?: LevelConfig
): PlacementSpot[] {
  const level = extraLevel ?? activePowerPlanCtx?.level ?? LEVELS[levelId];
  if (!level) {
    throw new Error(`Unknown levelId "${levelId}".`);
  }

  const path = makePathSampler(level);
  const riverPath = level.riverUv.length >= 2 ? new PathSampler(level.riverUv) : null;
  const coverRadius = 7.5 * RANGE_UNIT_PX;

  // Fixed-pad levels: return every legal pad defined on the level (skip trail pads in first 25%)
  if (!level.freePlacement) {
    return level.pads
      .map((p) => {
        const x = p.u * MAP_W;
        const y = p.v * MAP_H;
        const nearest = path.nearestPoint(x, y);
        return {
          id: p.id,
          kind: p.kind,
          u: p.u,
          v: p.v,
          x,
          y,
          pathS: nearest.s,
          padId: p.id,
          coverage: path.countCoveredSamples(x, y, coverRadius),
        };
      })
      .filter((spot) => spot.kind !== 'trail' || spot.pathS >= TRAIL_MIN_PROGRESS);
  }

  const clampedTarget = Math.max(40, Math.min(60, Math.round(targetCount)));
  const desiredTrail = Math.min(18, Math.max(12, Math.round(clampedTarget * 0.3)));
  const desiredTower = clampedTarget - desiredTrail;

  const towerCandidates: PlacementSpot[] = [];
  const trailCandidates: PlacementSpot[] = [];

  const pushUnique = (
    list: PlacementSpot[],
    spot: PlacementSpot,
    minDist: number
  ) => {
    for (const existing of list) {
      if (Math.hypot(existing.x - spot.x, existing.y - spot.y) < minDist) {
        return;
      }
    }
    list.push(spot);
  };

  // Seed with any legacy level.pads coordinates that are legal under free-placement rules
  for (const p of level.pads) {
    const wx = p.u * MAP_W;
    const wy = p.v * MAP_H;
    const check = isLegalFreeSpot(level, path, riverPath, wx, wy, p.kind);
    if (check.valid) {
      const spot: PlacementSpot = {
        id: `pad-${p.id}`,
        kind: p.kind,
        u: check.x / MAP_W,
        v: check.y / MAP_H,
        x: check.x,
        y: check.y,
        pathS: check.pathS,
        padId: p.id,
        coverage: path.countCoveredSamples(check.x, check.y, coverRadius),
      };
      if (p.kind === 'trail') pushUnique(trailCandidates, spot, 48);
      else pushUnique(towerCandidates, spot, 50);
    }
  }

  // Sample trail spots evenly along the legal portion of the path (after TRAIL_MIN_PROGRESS)
  const trailSteps = 44;
  const trailSpan = Math.max(0.05, 0.95 - TRAIL_MIN_PROGRESS);
  for (let i = 0; i <= trailSteps; i++) {
    const s = TRAIL_MIN_PROGRESS + (trailSpan * i) / trailSteps;
    const pt = path.pointAt(s);
    const check = isLegalFreeSpot(level, path, riverPath, pt.x, pt.y, 'trail');
    if (check.valid) {
      pushUnique(
        trailCandidates,
        {
          id: `tr-${trailCandidates.length + 1}`,
          kind: 'trail',
          u: check.x / MAP_W,
          v: check.y / MAP_H,
          x: check.x,
          y: check.y,
          pathS: check.pathS,
          coverage: path.countCoveredSamples(check.x, check.y, 2.5 * RANGE_UNIT_PX),
        },
        48
      );
    }
  }

  // Sample tower spots on both sides of the path at multiple tactical distances
  const towerSteps = 42;
  // S-189: first ring at 62 px, the closest a tower base fits beside a road under the new ground rule.
  const offsets = [62, 84, 106, 130, 156];
  for (const offset of offsets) {
    for (let i = 0; i <= towerSteps; i++) {
      const s = 0.04 + (0.92 * i) / towerSteps;
      const pt = path.pointAt(s);
      const nx = -pt.ty;
      const ny = pt.tx;
      for (const side of [-1, 1]) {
        const wx = pt.x + nx * offset * side;
        const wy = pt.y + ny * offset * side;
        const check = isLegalFreeSpot(level, path, riverPath, wx, wy, 'tower');
        if (check.valid) {
          pushUnique(
            towerCandidates,
            {
              id: `tw-${towerCandidates.length + 1}`,
              kind: 'tower',
              u: check.x / MAP_W,
              v: check.y / MAP_H,
              x: check.x,
              y: check.y,
              pathS: check.pathS,
              coverage: path.countCoveredSamples(check.x, check.y, coverRadius),
            },
            50
          );
        }
      }
    }
  }

  // S-194: maps with little open ground get a fine 6 px grid scan, so the robot can use every pocket a student can.
  // Painted build pads come first, at their centres. Then the scan points go in best road reach first,
  // so a 50 px gap never lets a weak corner block a strong spot beside it.
  if (towerCandidates.length < 30) {
    const scanSpot = (wx: number, wy: number): PlacementSpot | null => {
      const check = isLegalFreeSpot(level, path, riverPath, wx, wy, 'tower');
      if (!check.valid) return null;
      return {
        id: '',
        kind: 'tower',
        u: check.x / MAP_W,
        v: check.y / MAP_H,
        x: check.x,
        y: check.y,
        pathS: check.pathS,
        coverage: path.countCoveredSamples(check.x, check.y, coverRadius),
      };
    };
    const padSpots: PlacementSpot[] = [];
    for (const [wx, wy] of BUILD_PADS[level.id] || []) {
      const sp = scanSpot(wx, wy);
      if (sp) padSpots.push(sp);
    }
    const gridSpots: PlacementSpot[] = [];
    for (let wy = 90; wy <= 810; wy += 6) {
      for (let wx = 74; wx <= 1510; wx += 6) {
        const sp = scanSpot(wx, wy);
        if (sp && sp.coverage > 0) gridSpots.push(sp);
      }
    }
    gridSpots.sort((a, b) => b.coverage - a.coverage || a.pathS - b.pathS || a.y - b.y || a.x - b.x);
    for (const sp of [...padSpots, ...gridSpots]) {
      pushUnique(towerCandidates, { ...sp, id: `tw-${towerCandidates.length + 1}` }, 50);
    }
  }

  // S-194: a tower spot that reaches no road (no road within 7.5 range units) is never used.
  for (let i = towerCandidates.length - 1; i >= 0; i--) {
    if (towerCandidates[i].coverage <= 0) towerCandidates.splice(i, 1);
  }

  // Select well-spread high-coverage spots to hit targetCount (40..60)
  const selectSpread = (candidates: PlacementSpot[], limit: number, minGap: number): PlacementSpot[] => {
    if (candidates.length <= limit) return [...candidates];
    const sorted = [...candidates].sort((a, b) => b.coverage - a.coverage || a.pathS - b.pathS);
    const chosen: PlacementSpot[] = [];

    // First pass: maximize coverage while keeping healthy separation
    for (const c of sorted) {
      if (chosen.length >= limit) break;
      const tooClose = chosen.some((o) => Math.hypot(o.x - c.x, o.y - c.y) < minGap);
      if (!tooClose) chosen.push(c);
    }
    // Second pass: fill remaining slots up to limit if needed
    for (const c of sorted) {
      if (chosen.length >= limit) break;
      if (!chosen.includes(c)) chosen.push(c);
    }
    return chosen;
  };

  // Sort trail spots evenly along pathS
  trailCandidates.sort((a, b) => a.pathS - b.pathS);
  const pickedTrails: PlacementSpot[] = [];
  if (trailCandidates.length <= desiredTrail) {
    pickedTrails.push(...trailCandidates);
  } else {
    for (let i = 0; i < desiredTrail; i++) {
      const idx = Math.min(
        trailCandidates.length - 1,
        Math.round((i * (trailCandidates.length - 1)) / Math.max(1, desiredTrail - 1))
      );
      const cand = trailCandidates[idx];
      if (!pickedTrails.includes(cand)) pickedTrails.push(cand);
    }
  }

  const remainingForTowers = Math.max(desiredTower, clampedTarget - pickedTrails.length);
  const pickedTowers = selectSpread(towerCandidates, remainingForTowers, 62);

  // If still below 40, top up from any unused legal trail or tower candidates
  const combined: PlacementSpot[] = [...pickedTowers, ...pickedTrails];
  if (combined.length < 40) {
    for (const c of [...towerCandidates, ...trailCandidates]) {
      if (combined.length >= 40) break;
      if (!combined.includes(c)) combined.push(c);
    }
  }

  return combined.slice(0, 60);
}

const MR_SCOTT_W3_EXACT_SPOTS: Array<{
  role: 'rail' | 'archer' | 'gravity' | 'tesla';
  kind: 'tower' | 'trail';
  u: number;
  v: number;
  index: number;
}> = [
  // Rails
  { role: 'rail', kind: 'tower', u: 0.371, v: 0.429, index: 0 },
  { role: 'rail', kind: 'tower', u: 0.535, v: 0.372, index: 1 },
  { role: 'rail', kind: 'tower', u: 0.313, v: 0.29, index: 2 },
  { role: 'rail', kind: 'tower', u: 0.173, v: 0.403, index: 3 },
  { role: 'rail', kind: 'tower', u: 0.624, v: 0.385, index: 4 },
  // Archers
  { role: 'archer', kind: 'tower', u: 0.624, v: 0.618, index: 0 },
  { role: 'archer', kind: 'tower', u: 0.733, v: 0.668, index: 1 },
  // Snares
  { role: 'gravity', kind: 'trail', u: 0.453, v: 0.309, index: 0 },
  { role: 'gravity', kind: 'trail', u: 0.641, v: 0.221, index: 1 },
  // Tesla
  { role: 'tesla', kind: 'tower', u: 0.696, v: 0.661, index: 0 },
];

function augmentSpotsForMrScott(
  level: LevelConfig,
  baseSpots: PlacementSpot[]
): PlacementSpot[] {
  const path = makePathSampler(level);
  const riverPath = level.riverUv.length >= 2 ? new PathSampler(level.riverUv) : null;
  const coverRadius = 7.5 * RANGE_UNIT_PX;

  const augmented: PlacementSpot[] = baseSpots.map((s) => {
    if (s.kind !== 'tower') return { ...s };
    const rc = path.measureRailCoverage(s.x, s.y);
    return {
      ...s,
      railCoverage: rc.railCoverage,
      railPasses: rc.railPasses,
    };
  });

  if (level.freePlacement && level.id === 'w3-l1') {
    for (const exact of MR_SCOTT_W3_EXACT_SPOTS) {
      const wx = exact.u * MAP_W;
      const wy = exact.v * MAP_H;
      const check = isLegalFreeSpot(level, path, riverPath, wx, wy, exact.kind);
      if (!check.valid) continue;
      const rc =
        exact.kind === 'tower' ? path.measureRailCoverage(check.x, check.y) : undefined;
      augmented.push({
        id: `scott-${exact.role}-${exact.index + 1}`,
        kind: exact.kind,
        u: check.x / MAP_W,
        v: check.y / MAP_H,
        x: check.x,
        y: check.y,
        pathS: check.pathS,
        coverage: path.countCoveredSamples(
          check.x,
          check.y,
          exact.kind === 'trail' ? 2.5 * RANGE_UNIT_PX : coverRadius
        ),
        railCoverage: rc?.railCoverage,
        railPasses: rc?.railPasses,
        exactRole: exact.role,
        exactIndex: exact.index,
      });
    }
  }

  return augmented;
}

// --- 4. Plan Scoring (win first, then Anchor health left) ---

export function scorePlan(result: SimResult): number {
  const winScore = result.win ? 1_000_000 : 0;
  const anchorScore = result.finalAnchor * 1_000;
  // Tie-breakers for search gradient among 0-HP losses or identical-HP wins
  const waveScore = result.wavesCleared * 10;
  const crystalTie = Math.min(9.99, result.finalCrystals * 0.0001);
  return winScore + anchorScore + waveScore + crystalTie;
}

// --- 2. Plan Representation, Random Generation & Small Mutations ---

interface InternalTowerGene {
  type: DefenderType;
  spot: PlacementSpot;
  buyBeforeWave: number;
  lv2Wave: number | null;
  lv3Wave: number | null;
  spec: 'a' | 'b' | null;
  specWave: number | null;
  targetMode: TargetPriority;
  buildOrder?: number;
  lv2Order?: number;
  lv3Order?: number;
  specOrder?: number;
  reserve?: boolean;
}

function canPlaceAtSpot(
  spot: PlacementSpot,
  existing: InternalTowerGene[],
  ignoreIndex = -1
): boolean {
  const minDist = spot.kind === 'trail' ? 46 : 48;
  for (let i = 0; i < existing.length; i++) {
    if (i === ignoreIndex) continue;
    const other = existing[i].spot;
    if (other.id === spot.id) return false;
    if (other.kind === spot.kind && Math.hypot(other.x - spot.x, other.y - spot.y) < minDist) {
      return false;
    }
  }
  return true;
}

// S-136: a wave with a camo creature cannot be shot at without a detecting defender (the Sentinel Lens).
function waveHasCamo(threat: WaveThreatProfile): boolean {
  return threat.entries.some((e) => Boolean(getCr(e.type)?.camo));
}

// S-210: on roads that never meet (level.separateRoads), the roads hidden creatures walk in any difficulty's waves, as the
// map half each road starts in (true = left half). The robot owns one detector per such road, on that road's side.
function camoRoadSides(level: LevelConfig): boolean[] {
  const roads = new Set<number>();
  const extra = level.extraPathsUv?.length || 0;
  for (const ws of [level.waves, ...Object.values(level.wavesByDifficulty || {})]) {
    for (const w of ws || []) {
      for (const g of w.groups) {
        if (!getCr(g.type)?.camo) continue;
        if (g.path === 'both') {
          roads.add(0);
          roads.add(1);
        } else roads.add(g.path ?? 0);
      }
    }
  }
  return [...roads]
    .filter((r) => r <= extra)
    .sort((a, b) => a - b)
    .map((r) => ((r === 0 ? level.pathUv?.[0]?.[0] : level.extraPathsUv?.[r - 1]?.[0]?.[0]) ?? 0.5) < 0.5);
}

function detectorTypes(level: LevelConfig): DefenderType[] {
  return level.defenders.filter((t) => getDef(t).kind === 'tower' && Boolean(getDef(t).detects));
}

function canAddDefenderType(
  type: DefenderType,
  existing: InternalTowerGene[],
  ignoreIndex = -1
): boolean {
  const limit = getFieldLimit(type);
  if (limit === undefined) return true;
  let count = 0;
  for (let i = 0; i < existing.length; i++) {
    if (i === ignoreIndex) continue;
    if (existing[i].type === type) count += 1;
  }
  return count < limit;
}

function normalizeGeneTiming(gene: InternalTowerGene, maxPlanWave: number): void {
  gene.buyBeforeWave = Math.max(1, Math.min(maxPlanWave, gene.buyBeforeWave));
  if (gene.lv2Wave !== null) {
    gene.lv2Wave = Math.max(gene.buyBeforeWave, Math.min(maxPlanWave, gene.lv2Wave));
  }
  if (gene.lv3Wave !== null) {
    if (gene.lv2Wave === null) gene.lv2Wave = gene.buyBeforeWave;
    gene.lv3Wave = Math.max(gene.lv2Wave, Math.min(maxPlanWave, gene.lv3Wave));
  }
  if (gene.spec !== null) {
    if (gene.lv2Wave === null) gene.lv2Wave = gene.buyBeforeWave;
    if (gene.lv3Wave === null) gene.lv3Wave = gene.lv2Wave;
    gene.specWave = Math.max(
      gene.lv3Wave,
      Math.min(maxPlanWave, gene.specWave ?? gene.lv3Wave)
    );
  } else {
    gene.specWave = null;
  }
}

function genesToTowerPlan(
  genes: InternalTowerGene[],
  freePlacement: boolean,
  preservePlanOrder = false
): TowerPlanItem[] {
  return genes.map((g, idx) => {
    const upgrades: TowerUpgradeStep[] = [];
    if (g.lv2Wave !== null) {
      upgrades.push(
        preservePlanOrder && g.lv2Order !== undefined
          ? { level: 2, buyBeforeWave: g.lv2Wave, order: g.lv2Order }
          : { level: 2, buyBeforeWave: g.lv2Wave }
      );
    }
    if (g.lv3Wave !== null) {
      upgrades.push(
        preservePlanOrder && g.lv3Order !== undefined
          ? { level: 3, buyBeforeWave: g.lv3Wave, order: g.lv3Order }
          : { level: 3, buyBeforeWave: g.lv3Wave }
      );
    }
    if (g.spec !== null && g.specWave !== null) {
      upgrades.push(
        preservePlanOrder && g.specOrder !== undefined
          ? { spec: g.spec, buyBeforeWave: g.specWave, order: g.specOrder }
          : { spec: g.spec, buyBeforeWave: g.specWave }
      );
    }
    const item: TowerPlanItem = {
      id: `bot-${idx + 1}`,
      type: g.type,
      position: !freePlacement && g.spot.padId ? g.spot.padId : { u: g.spot.u, v: g.spot.v },
      buyBeforeWave: g.buyBeforeWave,
      upgrades: upgrades.length > 0 ? upgrades : undefined,
      targetMode: g.targetMode,
    };
    if (preservePlanOrder && g.buildOrder !== undefined) {
      item.order = g.buildOrder;
    }
    if (g.reserve) item.reserve = true;
    return item;
  });
}

function cloneGenes(genes: InternalTowerGene[]): InternalTowerGene[] {
  return genes.map((g) => ({ ...g }));
}

// --- Counter-Aware Wave Analysis & Skilled Student Buying ---

interface WaveCreatureEntry {
  type: CreatureType;
  count: number;
}

interface WaveThreatProfile {
  wave: number;
  entries: WaveCreatureEntry[];
  totalCount: number;
  hasFlying: boolean;
  flyingTypes: CreatureType[];
  hasArmored: boolean;
  armoredTypes: CreatureType[];
  hasHeavyArmor: boolean;
  heavyArmorTypes: CreatureType[];
  hasRegen: boolean;
  regenTypes: CreatureType[];
  hasSwarm: boolean;
  swarmTypes: CreatureType[];
  hasFastPack: boolean;
  fastPackTypes: CreatureType[];
  hasBoss: boolean;
  resistedTypes: CreatureType[];
  highSlowResist: boolean;
  highGravityResist: boolean;
  mostlyFrostproof: boolean;
  frostproofCount: number;
  frostproofWeight: number;
  totalWeight: number;
}

function analyzeWaveThreats(
  level: LevelConfig,
  waveNum: number,
  difficulty: DifficultyId
): WaveThreatProfile {
  const levelWaves = getLevelWaves(level, difficulty);
  const waveDef = levelWaves[Math.min(waveNum - 1, levelWaves.length - 1)];
  const countMap = new Map<CreatureType, number>();
  let totalCount = 0;
  let maxGroupCount = 0;

  for (const grp of waveDef.groups) {
    countMap.set(grp.type, (countMap.get(grp.type) || 0) + grp.count);
    totalCount += grp.count;
    if (grp.count > maxGroupCount) maxGroupCount = grp.count;
  }

  const entries: WaveCreatureEntry[] = Array.from(countMap.entries()).map(([type, count]) => ({
    type,
    count,
  }));

  const flyingTypes: CreatureType[] = [];
  const armoredTypes: CreatureType[] = [];
  const heavyArmorTypes: CreatureType[] = [];
  const regenTypes: CreatureType[] = [];
  const swarmTypes: CreatureType[] = [];
  const fastPackTypes: CreatureType[] = [];
  const resistedTypes: CreatureType[] = [];
  let hasBoss = false;
  let slowResWeight = 0;
  let gravResWeight = 0;
  let frostproofCount = 0;
  let frostproofWeight = 0;
  let fastPackCount = 0;
  let totalWeight = 0;

  for (const { type, count } of entries) {
    const cfg = getCr(type);
    const weight = count * cfg.hp;
    totalWeight += weight;
    slowResWeight += weight * (cfg.slowResist || 0);
    gravResWeight += weight * (cfg.gravityResist || 0);
    if (cfg.frostproof) {
      frostproofCount += count;
      frostproofWeight += weight;
    }

    if (cfg.flying) flyingTypes.push(type);
    if ((cfg.armor || 0) >= 0.2) armoredTypes.push(type);
    if ((cfg.armor || 0) >= 0.5) heavyArmorTypes.push(type);
    if ((cfg.regen || 0) > 0) regenTypes.push(type);
    if (cfg.isBoss) hasBoss = true;
    if (cfg.speed >= 2.0 && cfg.frostproof) {
      fastPackTypes.push(type);
      fastPackCount += count;
    }
    if (
      count >= 5 ||
      type === 'wisp' ||
      type === 'bat' ||
      type === 'cinderimp' ||
      type === 'splitter' ||
      type === 'rimehound'
    ) {
      swarmTypes.push(type);
    }
    if (
      (cfg.fireResist || 0) >= 0.25 ||
      (cfg.electricResist || 0) >= 0.25 ||
      (cfg.arrowResist || 0) >= 0.25 ||
      (cfg.slowResist || 0) >= 0.4 ||
      (cfg.gravityResist || 0) >= 0.4
    ) {
      resistedTypes.push(type);
    }
  }

  const hasSwarm = totalCount >= 7 || maxGroupCount >= 5 || swarmTypes.length > 0;
  const hasFastPack = fastPackCount >= 3;
  const mostlyFrostproof =
    (totalCount > 0 && frostproofCount / totalCount >= 0.5) ||
    (totalWeight > 0 && frostproofWeight / totalWeight >= 0.5);
  return {
    wave: waveNum,
    entries,
    totalCount,
    hasFlying: flyingTypes.length > 0,
    flyingTypes,
    hasArmored: armoredTypes.length > 0,
    armoredTypes,
    hasHeavyArmor: heavyArmorTypes.length > 0,
    heavyArmorTypes,
    hasRegen: regenTypes.length > 0,
    regenTypes,
    hasSwarm,
    swarmTypes: swarmTypes.length > 0 ? swarmTypes : entries.map((e) => e.type),
    hasFastPack,
    fastPackTypes,
    hasBoss,
    resistedTypes,
    highSlowResist: totalWeight > 0 && slowResWeight / totalWeight >= 0.45,
    highGravityResist: totalWeight > 0 && gravResWeight / totalWeight >= 0.55,
    mostlyFrostproof,
    frostproofCount,
    frostproofWeight,
    totalWeight,
  };
}

function isLevelMostlyFrostproof(levelThreats: WaveThreatProfile[]): boolean {
  let fpCount = 0;
  let totCount = 0;
  let fpWeight = 0;
  let totWeight = 0;
  for (const t of levelThreats) {
    fpCount += t.frostproofCount;
    totCount += t.totalCount;
    fpWeight += t.frostproofWeight;
    totWeight += t.totalWeight;
  }
  return (
    (totCount > 0 && fpCount / totCount >= 0.5) ||
    (totWeight > 0 && fpWeight / totWeight >= 0.5)
  );
}

function canTowerDamageAir(type: DefenderType): boolean {
  const d = getDef(type);
  if (d?.groundOnly) return false;
  if (d?.airOnly) return true;
  return (
    beh(type) === 'archer' ||
    beh(type) === 'ember' ||
    beh(type) === 'tesla' ||
    beh(type) === 'rail'
  );
}

function getTowerResistAgainst(type: DefenderType, creature: CreatureType): number {
  const cfg = getCr(creature);
  const def = getDef(type);
  if (
    cfg.flying &&
    (def?.groundOnly ||
      beh(type) === 'spike' ||
      beh(type) === 'golem' ||
      beh(type) === 'acid' ||
      beh(type) === 'foam')
  ) {
    return 1;
  }
  if (!cfg.flying && def?.airOnly) {
    return 1;
  }
  const dType = getTowerDamageType(type);
  if (dType === 'fire') return cfg.fireResist || 0;
  if (dType === 'electric') return cfg.electricResist || 0;
  if (dType === 'arrow') return cfg.arrowResist || 0;
  if (beh(type) === 'frost') return cfg.frostproof ? 1 : (cfg.slowResist || 0);
  if (beh(type) === 'foam') return cfg.slowResist || 0;
  if (beh(type) === 'gravity') return Math.max(cfg.gravityResist || 0, (cfg.slowResist || 0) * 0.5);
  return 0; // rail, flak, acid (ground), spike, golem have no elemental type resist
}

// S-85 data-driven counters: damage type per tower, matching sim.ts damageCreature.
const TOWER_DAMAGE_TYPE: Record<string, string> = {
  archer: 'arrow',
  ember: 'fire',
  tesla: 'electric',
  rail: 'rail',
  spike: 'physical',
  golem: 'physical',
  frost: 'frost',
  gravity: 'gravity',
  acid: 'acid',
  foam: 'physical',
};

function getTowerDamageType(t: DefenderType): string {
  return getDef(t)?.damageType ?? TOWER_DAMAGE_TYPE[beh(t)] ?? 'physical';
}

function towerTopStats(t: DefenderType): any {
  const levels = getDef(t).levels;
  return levels[levels.length - 1] as any;
}

function towerLv3Cost(t: DefenderType): number {
  const d = getDef(t);
  return d.cost + d.up[0] + d.up[1];
}

function towerHitsAir(t: DefenderType): boolean {
  const d = getDef(t);
  if (d?.groundOnly) return false;
  if (d?.airOnly) return true;
  return canTowerDamageAir(t) || Boolean((d.levels[0] as any).hitsAir);
}

/** Damage multiplier the sim applies (armor, resist, floor 0.22). 0 when the tower cannot hit the creature. */
function towerDamageMult(t: DefenderType, c: CreatureType): number {
  const cfg = getCr(c);
  const def = getDef(t);
  if (cfg.flying && !towerHitsAir(t)) return 0;
  if (!cfg.flying && def?.airOnly) return 0;
  const dType = getTowerDamageType(t);
  if (activePowerPlanCtx && cfg.phase && dType !== 'laser' && dType !== 'true') return 0;
  if (def?.damageType === 'laser' && (cfg.laserResist || 0) >= 1) return 0;
  // S-255: arrows do nothing to a knight (a Harpoon is not an arrow).
  if (dType === 'arrow' && t !== 'harpoon' && (cfg.arrowResist || 0) >= 1) return 0;
  const pierce =
    Boolean((def.levels[0] as any).armorPierce) || dType === 'acid' || dType === 'true';
  const armor = Math.min(0.65, cfg.armor || 0);
  const armorFactor = pierce ? 1 : 1 - armor;
  const res =
    dType === 'fire'
      ? cfg.fireResist
      : dType === 'electric'
        ? cfg.electricResist
        : dType === 'arrow'
          ? (cfg.arrowResist || 0) >= 1 ? 0 : cfg.arrowResist
          : dType === 'frost'
            ? cfg.slowResist
            : dType === 'gravity'
              ? cfg.gravityResist
              : (dType === 'physical' || dType === 'rail') && activePowerPlanCtx
                ? cfg.physResist
                : 0;
  const typeFactor = dType === 'acid' || dType === 'true' ? 1 : 1 - (res || 0);
  let mult = Math.max(0.22, armorFactor * typeFactor);
  // S-163: count a tower's air bonus against fliers (before this the robot never tried the Harpoon).
  if (cfg.flying && (def as any)?.airBonus) mult *= (def as any).airBonus;
  if (activePowerPlanCtx && dType === 'frost' && cfg.frostWeak) {
    mult *= cfg.frostWeak;
  }
  if (
    activePowerPlanCtx &&
    cfg.shielded &&
    dType !== 'electric' &&
    dType !== 'laser' &&
    dType !== 'true' &&
    !(def?.levels?.[2] as any)?.splash
  ) {
    mult *= 0.5;
  }
  return mult;
}

/** Level 3 damage per second per crystal spent, from the stats. Packs count splash, chain and trail areas. */
function towerPowerPerCrystal(t: DefenderType, pack: boolean): number {
  const st = towerTopStats(t);
  const def = getDef(t);
  let dps = 0;
  if (st.dps) dps = st.dps * (def.kind === 'trail' ? 0.5 : 1);
  else if (st.dmg && st.rate) dps = st.dmg * st.rate;
  if (st.burnDps) dps += st.burnDps * 0.5;
  // S-400: the Gamma Ray's glow, worth more against a pack (it marks one creature after another).
  if (st.glowDps) dps += st.glowDps * (st.glowSec || 5) * (st.rate || 1) * (pack ? 0.4 : 0.3);
  let area = 1;
  if (pack) {
    if (st.chain && st.chain > 1) area = 1 + (st.chain - 1) * 0.35;
    else if (st.splash) area = 1 + Math.min(1.2, st.splash * 0.4);
    else if (st.maxHits) area = 1 + (st.maxHits - 1) * 0.3;
    else if (def.kind === 'trail') area = 2;
    else if (st.hold && st.hold > 1) area = 1.5;
  }
  return (dps * area) / towerLv3Cost(t);
}

function towerShredsArmor(t: DefenderType): boolean {
  return Boolean(towerTopStats(t).armorShred);
}

function towerDataEffect(t: DefenderType, creatures: CreatureType[], pack: boolean): number {
  if (creatures.length === 0) return towerPowerPerCrystal(t, pack);
  let sum = 0;
  let wsum = 0;
  for (const c of creatures) {
    const cfg = getCr(c);
    const w = Math.max(20, cfg.hp);
    const m = towerDamageMult(t, c);
    let v = m > 0 ? towerPowerPerCrystal(t, pack) * m : 0;
    // Fix round 3: a phase breaker lets every other tower hit phase creatures.
    if (m > 0 && activePowerPlanCtx && cfg.phase && (getDef(t) as any)?.breaksPhase) v *= 2;
    // Armor shred lets every other tower hit at full power: worth the armor share of an average tower.
    if (m > 0 && towerShredsArmor(t)) v += 0.09 * Math.min(0.65, cfg.armor || 0);
    // Regen stops under fire or acid (sim rule): damage that stops healing counts extra.
    const dType = getTowerDamageType(t);
    if (
      m > 0 &&
      (cfg.regen || 0) > 0 &&
      (dType === 'fire' || dType === 'acid' || towerTopStats(t).burnDps)
    ) {
      v *= 1 + (cfg.regen || 0) * 8;
    }
    sum += v * w;
    wsum += w;
  }
  return wsum > 0 ? sum / wsum : 0;
}

function isDamageTower(t: DefenderType): boolean {
  const st = towerTopStats(t);
  return Boolean(st.dmg || st.dps);
}

function isPackTower(t: DefenderType): boolean {
  return towerPowerPerCrystal(t, true) > towerPowerPerCrystal(t, false) * 1.25;
}

function isFastAnswerTower(t: DefenderType): boolean {
  const st = towerTopStats(t);
  return Boolean(st.hold || st.foam || (st.chain && st.chain > 1));
}

function towerStopsRegen(t: DefenderType): boolean {
  const dType = getTowerDamageType(t);
  return dType === 'fire' || dType === 'acid';
}

function getTowerEffectiveness(
  type: DefenderType,
  creatures: CreatureType[],
  preferMulti = false
): number {
  return towerDataEffect(type, creatures, preferMulti) * 10;
}

function isMultiTargetGene(g: InternalTowerGene): boolean {
  return (
    beh(g.type) === 'tesla' ||
    beh(g.type) === 'ember' ||
    beh(g.type) === 'spike' ||
    (beh(g.type) === 'archer' && g.spec === 'b')
  );
}

function isArmorAnswerGene(g: InternalTowerGene): boolean {
  return (
    (Boolean(activePowerPlanCtx) && g.type === 'tesla' && g.spec === 'b') ||
    beh(g.type) === 'rail' ||
    beh(g.type) === 'acid' ||
    (beh(g.type) === 'gravity' && g.spec === 'a')
  );
}

function isHeavyArmorAnswerGene(g: InternalTowerGene): boolean {
  return (
    (Boolean(activePowerPlanCtx) && g.type === 'tesla' && g.spec === 'b') ||
    beh(g.type) === 'rail' ||
    beh(g.type) === 'acid'
  );
}

function isRegenAnswerGene(g: InternalTowerGene): boolean {
  return (
    towerStopsRegen(g.type) ||
    (beh(g.type) === 'foam' && g.spec === 'a')
  );
}

function chooseSmartSpec(
  rng: () => number,
  type: DefenderType,
  levelThreats: WaveThreatProfile[]
): 'a' | 'b' {
  const anyHeavyArmor = levelThreats.some((t) =>
    t.armoredTypes.some((c) => (getCr(c).armor || 0) >= 0.3)
  );
  const anyBoss = levelThreats.some((t) => t.hasBoss);
  const anyRegen = levelThreats.some((t) => t.hasRegen);
  const swarmy = levelThreats.filter((t) => t.hasSwarm).length >= Math.ceil(levelThreats.length * 0.5);

  if (beh(type) === 'archer') {
    return swarmy && rng() < 0.72 ? 'b' : rng() < 0.5 ? 'a' : 'b';
  }
  if (beh(type) === 'rail') {
    if (anyHeavyArmor || anyBoss) return rng() < 0.72 ? 'b' : 'a';
    return rng() < 0.55 ? 'a' : 'b';
  }
  if (beh(type) === 'acid') {
    if (anyBoss && !swarmy) return rng() < 0.65 ? 'b' : 'a';
    return swarmy && rng() < 0.72 ? 'a' : rng() < 0.5 ? 'a' : 'b';
  }
  if (beh(type) === 'foam') {
    if (anyRegen) return rng() < 0.78 ? 'a' : 'b';
    return swarmy && rng() < 0.7 ? 'b' : rng() < 0.5 ? 'a' : 'b';
  }
  if (activePowerPlanCtx) {
    if (type === 'tesla' && anyHeavyArmor) return rng() < 0.72 ? 'b' : 'a';
    if ((type as string) === 'net' && levelThreats.some((t) => t.hasFlying)) {
      return rng() < 0.78 ? 'a' : 'b';
    }
  }
  if (beh(type) === 'tesla') {
    if (anyBoss && rng() < 0.45) return 'b';
    return swarmy && rng() < 0.75 ? 'a' : rng() < 0.5 ? 'a' : 'b';
  }
  if (beh(type) === 'gravity') {
    if (anyHeavyArmor) return rng() < 0.78 ? 'a' : 'b';
    return rng() < 0.5 ? 'a' : 'b';
  }
  if (beh(type) === 'ember') {
    return swarmy && rng() < 0.6 ? 'a' : rng() < 0.5 ? 'b' : 'a';
  }
  return rng() < 0.5 ? 'a' : 'b';
}

function computeWaveShardsEstimate(
  level: LevelConfig,
  waveNum: number,
  difficulty: DifficultyId,
  dials?: SimDials
): number {
  const levelWaves = getLevelWaves(level, difficulty);
  const waveDef = levelWaves[Math.min(Math.max(0, waveNum - 1), levelWaves.length - 1)];
  const diffCfg = DIFFICULTIES[difficulty] || DIFFICULTIES.normal;
  const levelCount = level.countScale?.[difficulty] ?? 1;
  const countPct = dials?.countPct ?? 100;
  let totalShards = 0;

  for (const grp of waveDef.groups) {
    const cfg = getCr(grp.type);
    if (!cfg) continue;
    const count = cfg.isBoss
      ? grp.count
      : Math.max(1, Math.round((grp.count * diffCfg.countMult * levelCount * countPct) / 100));
    totalShards += count * cfg.shards;
    if (cfg.splitsInto) {
      const childCfg = getCr(cfg.splitsInto.type);
      if (childCfg) {
        totalShards += count * cfg.splitsInto.count * childCfg.shards;
      }
    }
  }
  return totalShards;
}

function estimateCumulativeBudgetAtWave(
  level: LevelConfig,
  accuracy: number,
  waveNum: number,
  readMode: 'speak' | 'tap',
  startCrystalsOverride?: number,
  shardBudgetCtx?: { difficulty: DifficultyId; dials?: SimDials }
): number {
  const realCleanPay = readMode === 'speak' ? FORGE_CONFIG.speak : FORGE_CONFIG.real;
  const realHelpPay = Math.round(FORGE_CONFIG.real * FORGE_CONFIG.helpShare);
  const runeHelpPay = Math.round(FORGE_CONFIG.rune * FORGE_CONFIG.helpShare);
  const avgClean = (1 - level.runeRate) * realCleanPay + level.runeRate * FORGE_CONFIG.rune;
  const avgMiss = (1 - level.runeRate) * realHelpPay + level.runeRate * runeHelpPay;

  let total = startCrystalsOverride ?? level.startCrystals;
  for (let w = 0; w < waveNum; w++) {
    const waveAcc = accuracy >= 1 ? 1 : Math.min(0.95, accuracy + w * 0.05);
    const perWord = waveAcc * avgClean + (1 - waveAcc) * avgMiss;
    const megaBonus =
      Math.pow(waveAcc, FORGE_CONFIG.megaPips) * (FORGE_CONFIG.mega / FORGE_CONFIG.megaPips);
    total += level.waveEvery * (perWord + megaBonus);
    if (w > 0) {
      if (shardBudgetCtx) {
        const prevWaveShards = computeWaveShardsEstimate(
          level,
          w,
          shardBudgetCtx.difficulty,
          shardBudgetCtx.dials
        );
        total += 15 + w * 5 + 0.9 * prevWaveShards;
      } else {
        // Legacy Current mode: flat 75 kill crystals estimate
        total += 15 + w * 5 + 75;
      }
    }
  }
  if (waveNum >= 4) {
    total += Math.min(level.vowels.length, waveNum - 3) * FORGE_CONFIG.lockBonus * 0.5;
  }
  return Math.round(total);
}

function pickWeightedCounterType(
  rng: () => number,
  candidates: DefenderType[],
  creatures: CreatureType[],
  preferMulti = false
): DefenderType | null {
  if (candidates.length === 0) return null;
  const scored = candidates
    .map((t) => ({
      type: t,
      score: getTowerEffectiveness(t, creatures, preferMulti),
    }))
    .filter((x) => x.score > 0.05)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) return pick(rng, candidates);
  const top = scored[0].score;
  const good = scored.filter((x) => x.score >= top * 0.45);
  const tot = good.reduce((a, x) => a + x.score, 0);
  let r = rng() * tot;
  for (const x of good) {
    r -= x.score;
    if (r <= 0) return x.type;
  }
  return good[0].type;
}

function generateRandomGenes(
  rng: () => number,
  level: LevelConfig,
  towerSpots: PlacementSpot[],
  trailSpots: PlacementSpot[],
  accuracy: number,
  maxPlanWave: number,
  readMode: 'speak' | 'tap',
  difficulty: DifficultyId,
  startCrystalsOverride?: number
): InternalTowerGene[] {
  // S-205: the robot leaves the Net Boat alone until it has water spots (S-206).
  const availableTowers = level.defenders.filter((t) => getDef(t).kind === 'tower' && !(getDef(t) as { waterOnly?: boolean }).waterOnly);
  const availableTrails = level.defenders.filter((t) => getDef(t).kind === 'trail');
  const allAvailable = level.defenders.filter((t) => !(getDef(t) as { waterOnly?: boolean }).waterOnly);
  const levelWaves = getLevelWaves(level, difficulty);
  const planHorizon = Math.max(2, Math.min(maxPlanWave, levelWaves.length));

  const levelThreats: WaveThreatProfile[] = [];
  for (let w = 1; w <= planHorizon; w++) {
    levelThreats.push(analyzeWaveThreats(level, w, difficulty));
  }

  // Choose 1 or 2 high-coverage choke anchors for clustered killbox placement (85% of plans)
  const useKillbox = rng() < 0.85;
  const allSpotsSorted = [...towerSpots, ...trailSpots].sort((a, b) => b.coverage - a.coverage);
  const topAnchorCutoff = Math.max(1, Math.ceil(allSpotsSorted.length * 0.4));
  const anchor1 = allSpotsSorted[Math.floor(rng() * topAnchorCutoff)] || allSpotsSorted[0];
  let anchor2: PlacementSpot | null = null;
  // S-206: on roads that never meet (level.separateRoads) the kill box always has a second anchor on the far side
  // (more than 500 px away) and towers split between the two (below).
  const sepRoads = Boolean(level.separateRoads);
  if (useKillbox && sepRoads && allSpotsSorted.length > 4) {
    const far = allSpotsSorted.filter((s) => Math.hypot(s.x - anchor1.x, s.y - anchor1.y) > 500);
    if (far.length > 0) anchor2 = pick(rng, far.slice(0, Math.max(1, Math.ceil(far.length * 0.25))));
  } else
  if (useKillbox && rng() < 0.38 && allSpotsSorted.length > 4) {
    const farCandidates = allSpotsSorted
      .slice(0, Math.max(4, Math.ceil(allSpotsSorted.length * 0.7)))
      .filter((s) => Math.hypot(s.x - anchor1.x, s.y - anchor1.y) > 180);
    if (farCandidates.length > 0) {
      anchor2 = pick(rng, farCandidates);
    }
  }

  const genes: InternalTowerGene[] = [];

  const pickSpot = (kind: 'tower' | 'trail'): PlacementSpot | null => {
    const pool = (kind === 'trail' ? trailSpots : towerSpots).filter((s) =>
      canPlaceAtSpot(s, genes)
    );
    if (pool.length === 0) return null;

    if (useKillbox && anchor1) {
      const targetAnchor = anchor2 && rng() < (sepRoads ? 0.5 : 0.3) ? anchor2 : anchor1;
      const byNear = [...pool].sort((a, b) => {
        const da = Math.hypot(a.x - targetAnchor.x, a.y - targetAnchor.y) - a.coverage * 2.4;
        const db = Math.hypot(b.x - targetAnchor.x, b.y - targetAnchor.y) - b.coverage * 2.4;
        return da - db;
      });
      const cutoff = Math.max(1, Math.min(byNear.length, randInt(rng, 2, 5)));
      return byNear[Math.floor(rng() * cutoff)];
    }

    if (rng() < 0.75) {
      const ranked = [...pool].sort((a, b) => b.coverage - a.coverage);
      const cutoff = Math.max(1, Math.ceil(ranked.length * 0.45));
      return ranked[Math.floor(rng() * cutoff)];
    }
    return pick(rng, pool);
  };

  // Strategy archetype: tall (fewer towers, heavier upgrades) vs balanced vs wide
  const archetypeRoll = rng();
  const maxTowers = Math.min(
    towerSpots.length + trailSpots.length,
    archetypeRoll < 0.35 ? 8 : archetypeRoll < 0.78 ? 10 : 12
  );

  let plannedSpent = 0;

  const addTower = (
    type: DefenderType,
    buyBeforeWave: number,
    forcedSpec?: 'a' | 'b'
  ): InternalTowerGene | null => {
    if (genes.length >= maxTowers) return null;
    if (!canAddDefenderType(type, genes)) return null;
    const spot = pickSpot(getDef(type).kind);
    if (!spot) return null;
    const defaultMode: TargetPriority = type === 'rail' ? 'strong' : 'first'; // S-209: the Harpoon starts on First, as in the game
    const targetMode: TargetPriority =
      rng() < 0.9 ? defaultMode : pick(rng, ['first', 'strong', 'last'] as const);
    const gene: InternalTowerGene = {
      type,
      spot,
      buyBeforeWave,
      lv2Wave: null,
      lv3Wave: null,
      spec: forcedSpec ?? null,
      specWave: null,
      targetMode,
    };
    if (forcedSpec) {
      gene.lv2Wave = Math.min(planHorizon, buyBeforeWave + 1);
      gene.lv3Wave = Math.min(planHorizon, gene.lv2Wave + 1);
      gene.specWave = Math.min(planHorizon, gene.lv3Wave + 1);
    }
    normalizeGeneTiming(gene, maxPlanWave);
    genes.push(gene);
    plannedSpent += getDef(type).cost;
    return gene;
  };

  // Walk wave by wave: buy missing counters FIRST, then spend remaining budget on upgrades & support
  for (let w = 1; w <= planHorizon; w++) {
    const threat = levelThreats[w - 1];
    const waveBudget = Math.round(
      estimateCumulativeBudgetAtWave(level, accuracy, w, readMode, startCrystalsOverride) *
        (0.92 + rng() * 0.16)
    );
    const waveCreatureTypes = threat.entries.map((e) => e.type);

    const ownedByWave = () => genes.filter((g) => g.buyBeforeWave <= w);

    // 1. Air-capable counter if any creature flies in this wave
    if (threat.hasFlying) {
      const hasAirAnswer = ownedByWave().some(
        (g) =>
          canTowerDamageAir(g.type) &&
          threat.flyingTypes.some((f) => getTowerResistAgainst(g.type, f) < 0.35)
      );
      if (!hasAirAnswer) {
        const airPool = availableTowers.filter((t) => canTowerDamageAir(t));
        const chosen = pickWeightedCounterType(rng, airPool, threat.flyingTypes, false);
        if (chosen) addTower(chosen, w);
      }
    }

    // 1b. Camo answer (S-136): own a detecting defender (Sentinel Lens) before a camo wave
    if (waveHasCamo(threat)) {
      const detectors = detectorTypes(level);
      // S-206, S-210: roads that never meet need one detector per road that hidden creatures walk (level.separateRoads).
      const needDet = level.separateRoads ? Math.max(1, camoRoadSides(level).length) : 1;
      for (let k = ownedByWave().filter((g) => Boolean(getDef(g.type)?.detects)).length; detectors.length > 0 && k < needDet; k++) {
        addTower(pick(rng, detectors), w);
      }
    }

    // 2. Armor answer (Rail Turret or Acid Sprayer for heavy armor >= 0.5; Gravity armorShred also helps lighter armor)
    if (threat.hasHeavyArmor) {
      const hasHeavyAnswer = ownedByWave().some((g) => isHeavyArmorAnswerGene(g));
      if (!hasHeavyAnswer) {
        const heavyPool = allAvailable.filter(
          (t) => (beh(t) === 'rail' || beh(t) === 'acid') && canAddDefenderType(t, genes)
        );
        if (heavyPool.length > 0) {
          const chosen = pickWeightedCounterType(rng, heavyPool, threat.heavyArmorTypes, false);
          if (chosen) addTower(chosen, w);
        }
      }
    }
    if (threat.hasArmored) {
      const hasArmorAnswer = ownedByWave().some((g) => isArmorAnswerGene(g));
      if (!hasArmorAnswer) {
        const armorPool = allAvailable.filter(
          (t) => (beh(t) === 'rail' || beh(t) === 'acid') && canAddDefenderType(t, genes)
        );
        if (armorPool.length > 0) {
          const chosen = pickWeightedCounterType(rng, armorPool, threat.armoredTypes, false);
          if (chosen) addTower(chosen, w);
        } else if (allAvailable.includes('gravity')) {
          addTower('gravity', w, 'a');
        } else {
          // Before Rail/Acid/Gravity unlock, ensure at least one unresisted high-DPS tower
          const dpsPool = availableTowers.filter((t) => beh(t) !== 'frost' && beh(t) !== 'foam');
          const chosen = pickWeightedCounterType(rng, dpsPool, threat.armoredTypes, false);
          if (chosen && ownedByWave().filter((g) => g.type === chosen).length === 0) {
            addTower(chosen, w);
          }
        }
      }
    }

    // 2b. Regen answer (Ember Cannon fire, Acid Sprayer acid, or Wildfire Foam stops healing)
    if (threat.hasRegen) {
      const hasRegenAnswer = ownedByWave().some((g) => isRegenAnswerGene(g));
      if (!hasRegenAnswer) {
        const regenPool = allAvailable.filter(
          (t) => (towerStopsRegen(t) || beh(t) === 'foam') && canAddDefenderType(t, genes)
        );
        if (regenPool.length > 0) {
          const chosen = pickWeightedCounterType(rng, regenPool, threat.regenTypes, false);
          if (chosen) addTower(chosen, w, beh(chosen) === 'foam' ? 'a' : undefined);
        }
      }
    }

    // 3. Multi-target tower (Tesla chain, Ember splash, Volley archer, Spike Pit) for swarms
    if (threat.hasSwarm) {
      const hasSwarmAnswer = ownedByWave().some(
        (g) =>
          isMultiTargetGene(g) &&
          threat.swarmTypes.some((s) => getTowerResistAgainst(g.type, s) < 0.35)
      );
      if (!hasSwarmAnswer) {
        const multiPool = allAvailable.filter(
          (t) =>
            (beh(t) === 'tesla' || beh(t) === 'ember' || beh(t) === 'spike' || beh(t) === 'archer') &&
            canAddDefenderType(t, genes)
        );
        const chosen = pickWeightedCounterType(rng, multiPool, threat.swarmTypes, true);
        if (chosen) {
          addTower(chosen, w, beh(chosen) === 'archer' ? 'b' : undefined);
        }
      }
    }

    // 3b. Fast pack answer (speed >= 2.0): Fire Foam, Stone Golem, or Tesla Spire
    if (threat.hasFastPack) {
      const hasFastAnswer = ownedByWave().some(
        (g) =>
          (beh(g.type) === 'foam' || beh(g.type) === 'golem' || beh(g.type) === 'tesla') &&
          threat.fastPackTypes.some((ft) => getTowerResistAgainst(g.type, ft) < 0.35)
      );
      if (!hasFastAnswer) {
        const fastPool = allAvailable.filter(
          (t) =>
            (beh(t) === 'foam' || beh(t) === 'golem' || beh(t) === 'tesla') &&
            canAddDefenderType(t, genes)
        );
        if (fastPool.length > 0) {
          const chosen = pickWeightedCounterType(rng, fastPool, threat.fastPackTypes, true);
          if (chosen) addTower(chosen, w);
        }
      }
    }

    // 4. Resistance coverage: ensure at least one owned DPS tower is NOT resisted by each resisted creature
    for (const resCr of threat.resistedTypes) {
      const hasUnresisted = ownedByWave().some(
        (g) =>
          beh(g.type) !== 'frost' &&
          beh(g.type) !== 'foam' &&
          beh(g.type) !== 'gravity' &&
          getTowerResistAgainst(g.type, resCr) <= 0.15
      );
      if (!hasUnresisted) {
        const unresistedPool = allAvailable.filter(
          (t) =>
            beh(t) !== 'frost' &&
            beh(t) !== 'foam' &&
            beh(t) !== 'gravity' &&
            getTowerResistAgainst(t, resCr) <= 0.15 &&
            canAddDefenderType(t, genes)
        );
        const chosen = pickWeightedCounterType(rng, unresistedPool, [resCr], false);
        if (chosen) {
          addTower(chosen, w);
        }
      }
    }

    // Guarantee at least one opening DPS tower on Wave 1 even if Wave 1 has no special traits
    if (w === 1 && genes.length === 0) {
      const dpsPool = allAvailable.filter(
        (t) => beh(t) !== 'frost' && beh(t) !== 'foam' && canAddDefenderType(t, genes)
      );
      const chosen = pickWeightedCounterType(rng, dpsPool, waveCreatureTypes, threat.hasSwarm);
      if (chosen) addTower(chosen, 1);
    }

    // 5. After missing counters are owned, spend remaining wave budget on upgrades first,
    //    then complementary towers (more DPS counters or non-resisted slow/hold support).
    let safety = 0;
    while (plannedSpent < waveBudget - 45 && safety < 6) {
      safety += 1;
      const upgradeable = ownedByWave().filter((g) => {
        if (g.lv2Wave === null) return true;
        if (g.lv3Wave === null && w >= 2) return true;
        if (g.spec === null && w >= 3) return true;
        return false;
      });

      const wantUpgrade =
        upgradeable.length > 0 &&
        (w >= 2
          ? rng() < (archetypeRoll < 0.35 ? 0.78 : archetypeRoll < 0.78 ? 0.62 : 0.45)
          : genes.length >= 2 && rng() < 0.35);

      if (wantUpgrade) {
        // Prefer upgrading high-effectiveness DPS counters for this wave
        const rankedUp = [...upgradeable].sort((a, b) => {
          const ea = getTowerEffectiveness(a.type, waveCreatureTypes, threat.hasSwarm);
          const eb = getTowerEffectiveness(b.type, waveCreatureTypes, threat.hasSwarm);
          return eb - ea;
        });
        const pickIdx = Math.min(rankedUp.length - 1, Math.floor(rng() * Math.min(3, rankedUp.length)));
        const g = rankedUp[pickIdx];
        const cfg = getDef(g.type);

        if (g.lv2Wave === null) {
          g.lv2Wave = w;
          plannedSpent += cfg.up[0];
        } else if (g.lv3Wave === null) {
          g.lv3Wave = w;
          plannedSpent += cfg.up[1];
        } else if (g.spec === null) {
          g.spec = chooseSmartSpec(rng, g.type, levelThreats);
          g.specWave = w;
          plannedSpent += cfg.spec[g.spec].cost;
        }
        normalizeGeneTiming(g, maxPlanWave);
      } else if (genes.length < maxTowers) {
        // Add a complementary counter or support tower (avoid slow/gravity if heavily resisted or frostproof)
        const frostUseless =
          threat.highSlowResist || threat.mostlyFrostproof || isLevelMostlyFrostproof(levelThreats);
        const pool = allAvailable.filter((t) => {
          if (!canAddDefenderType(t, genes)) return false;
          if (beh(t) === 'frost' && frostUseless) return false;
          if (beh(t) === 'foam' && !threat.hasRegen && threat.highSlowResist) return false;
          if (beh(t) === 'gravity' && threat.highGravityResist && !threat.hasArmored) return false;
          if ((beh(t) === 'spike' || beh(t) === 'foam') && threat.hasFlying && threat.entries.every((e) => getCr(e.type).flying)) {
            return false;
          }
          return true;
        });
        const uncappedAll = allAvailable.filter((t) => canAddDefenderType(t, genes));
        const effectivePool = pool.length > 0 ? pool : uncappedAll;
        const includeSupport =
          genes.length >= 2 &&
          rng() < 0.28 &&
          effectivePool.some(
            (t) =>
              (beh(t) === 'frost' && !frostUseless) ||
              beh(t) === 'foam' ||
              beh(t) === 'gravity' ||
              beh(t) === 'golem'
          );

        let chosen: DefenderType | null = null;
        if (includeSupport) {
          const supPool = effectivePool.filter(
            (t) =>
              (beh(t) === 'frost' && !frostUseless) ||
              (beh(t) === 'foam' && !threat.highSlowResist && !threat.entries.every((e) => getCr(e.type).flying)) ||
              (beh(t) === 'gravity' && (!threat.highGravityResist || threat.hasArmored)) ||
              (beh(t) === 'golem' && !threat.entries.every((e) => getCr(e.type).flying))
          );
          if (supPool.length > 0) chosen = pick(rng, supPool);
        }
        if (!chosen) {
          const dpsPool = effectivePool.filter((t) => beh(t) !== 'frost' && beh(t) !== 'foam');
          chosen = pickWeightedCounterType(
            rng,
            dpsPool.length > 0 ? dpsPool : effectivePool,
            waveCreatureTypes,
            threat.hasSwarm
          );
        }
        if (!chosen) break;
        const added = addTower(chosen, w);
        if (!added) break;
      } else {
        break;
      }
    }
  }

  // Ensure late-game upgrades/specs exist so excess endgame crystals are always spent
  for (const g of genes) {
    if (g.lv2Wave === null && rng() < 0.8) {
      g.lv2Wave = Math.min(maxPlanWave, g.buyBeforeWave + randInt(rng, 1, 2));
    }
    if (g.lv2Wave !== null && g.lv3Wave === null && rng() < 0.65) {
      g.lv3Wave = Math.min(maxPlanWave, g.lv2Wave + randInt(rng, 1, 2));
    }
    if (g.lv3Wave !== null && g.spec === null && rng() < 0.55) {
      g.spec = chooseSmartSpec(rng, g.type, levelThreats);
      g.specWave = Math.min(maxPlanWave, g.lv3Wave + randInt(rng, 0, 2));
    }
    normalizeGeneTiming(g, maxPlanWave);
  }

  return genes;
}

function computePlannedSpentUpToWave(genes: InternalTowerGene[], wave: number): number {
  let spent = 0;
  for (const g of genes) {
    const cfg = getDef(g.type);
    if (g.buyBeforeWave <= wave) spent += cfg.cost;
    if (g.lv2Wave !== null && g.lv2Wave <= wave) spent += cfg.up[0];
    if (g.lv3Wave !== null && g.lv3Wave <= wave) spent += cfg.up[1];
    if (g.spec !== null && g.specWave !== null && g.specWave <= wave) {
      spent += cfg.spec[g.spec].cost;
    }
  }
  return spent;
}

function generateRandomGenesMrScott(
  rng: () => number,
  level: LevelConfig,
  towerSpots: PlacementSpot[],
  trailSpots: PlacementSpot[],
  accuracy: number,
  maxPlanWave: number,
  readMode: 'speak' | 'tap',
  difficulty: DifficultyId,
  dials?: SimDials,
  startCrystalsOverride?: number,
  opening: 'none' | 'a' | 'b' | 'c' = 'none'
): { genes: InternalTowerGene[]; saveHeroPowers: boolean } {
  // S-205: the robot leaves the Net Boat alone until it has water spots (S-206).
  const availableTowers = level.defenders.filter((t) => getDef(t).kind === 'tower' && !(getDef(t) as { waterOnly?: boolean }).waterOnly);
  const allAvailable = level.defenders.filter((t) => !(getDef(t) as { waterOnly?: boolean }).waterOnly);
  const hasRail = allAvailable.includes('rail');
  const hasArcher = allAvailable.includes('archer');
  const hasGravity = allAvailable.includes('gravity');
  const hasTesla = allAvailable.includes('tesla');
  const levelWaves = getLevelWaves(level, difficulty);
  const planHorizon = Math.max(2, Math.min(maxPlanWave, levelWaves.length));
  const shardBudgetCtx = { difficulty, dials };

  const levelThreats: WaveThreatProfile[] = [];
  for (let w = 1; w <= planHorizon; w++) {
    levelThreats.push(analyzeWaveThreats(level, w, difficulty));
  }

  // Choose 1 or 2 high-coverage choke anchors for clustered placement (90% of plans)
  const useKillbox = rng() < 0.9;
  const allSpotsSorted = [...towerSpots, ...trailSpots].sort((a, b) => b.coverage - a.coverage);
  const topAnchorCutoff = Math.max(1, Math.ceil(allSpotsSorted.length * 0.45));
  const anchor1 = allSpotsSorted[Math.floor(rng() * topAnchorCutoff)] || allSpotsSorted[0];
  let anchor2: PlacementSpot | null = null;
  // S-206: on roads that never meet (level.separateRoads) the kill box always has a second anchor on the far side
  // (more than 500 px away) and towers split between the two (below).
  const sepRoads = Boolean(level.separateRoads);
  if (useKillbox && sepRoads && allSpotsSorted.length > 4) {
    const far = allSpotsSorted.filter((s) => Math.hypot(s.x - anchor1.x, s.y - anchor1.y) > 500);
    if (far.length > 0) anchor2 = pick(rng, far.slice(0, Math.max(1, Math.ceil(far.length * 0.25))));
  } else
  if (useKillbox && rng() < 0.42 && allSpotsSorted.length > 4) {
    const farCandidates = allSpotsSorted
      .slice(0, Math.max(4, Math.ceil(allSpotsSorted.length * 0.75)))
      .filter((s) => Math.hypot(s.x - anchor1.x, s.y - anchor1.y) > 180);
    if (farCandidates.length > 0) {
      anchor2 = pick(rng, farCandidates);
    }
  }

  const genes: InternalTowerGene[] = [];
  let actionSeq = 1;
  const nextSeq = () => actionSeq++;

  // Raise maxTowers by 4 in each style (12, 14, 16) plus 3 slots for reserve towers
  const archetypeRoll = rng();
  const maxTowers = Math.min(
    towerSpots.length + trailSpots.length,
    (archetypeRoll < 0.35 ? 12 : archetypeRoll < 0.78 ? 14 : 16) + 3
  );

  const pickSpot = (kind: 'tower' | 'trail'): PlacementSpot | null => {
    const pool = (kind === 'trail' ? trailSpots : towerSpots).filter((s) =>
      canPlaceAtSpot(s, genes)
    );
    if (pool.length === 0) return null;

    if (useKillbox && anchor1) {
      const targetAnchor = anchor2 && rng() < (sepRoads ? 0.5 : 0.3) ? anchor2 : anchor1;
      const byNear = [...pool].sort((a, b) => {
        const da = Math.hypot(a.x - targetAnchor.x, a.y - targetAnchor.y) - a.coverage * 2.4;
        const db = Math.hypot(b.x - targetAnchor.x, b.y - targetAnchor.y) - b.coverage * 2.4;
        return da - db;
      });
      const cutoff = Math.max(1, Math.min(byNear.length, randInt(rng, 2, 5)));
      return byNear[Math.floor(rng() * cutoff)];
    }

    if (rng() < 0.65) {
      const ranked = [...pool].sort((a, b) => b.coverage - a.coverage);
      const cutoff = Math.max(1, Math.ceil(ranked.length * 0.5));
      return ranked[Math.floor(rng() * cutoff)];
    }
    return pick(rng, pool);
  };

  // Diverse opening tower spot picker (tries many spots so Wave 1 placement sensitivity is explored)
  const pickDiverseRailSpot = (preferEarlyTwoPass: boolean): PlacementSpot | null => {
    const legal = towerSpots.filter((s) => canPlaceAtSpot(s, genes));
    if (legal.length === 0) return null;

    if (preferEarlyTwoPass) {
      const early = legal.filter((s) => s.pathS <= 0.45);
      const pool = early.length > 0 ? early : legal;
      const ranked = [...pool].sort((a, b) => {
        const passDiff = ((b.railPasses ?? 0) >= 2 ? 1 : 0) - ((a.railPasses ?? 0) >= 2 ? 1 : 0);
        if (passDiff !== 0) return passDiff;
        const covDiff = (b.railCoverage ?? b.coverage) - (a.railCoverage ?? a.coverage);
        if (Math.abs(covDiff) > 4) return covDiff;
        return a.pathS - b.pathS;
      });
      const cutoff = Math.max(1, Math.min(ranked.length, randInt(rng, 2, Math.min(8, ranked.length))));
      return ranked[Math.floor(rng() * cutoff)];
    }

    const modeRoll = rng();
    if (modeRoll < 0.35) {
      const early = legal.filter((s) => s.pathS <= 0.55);
      const pool = early.length > 0 ? early : legal;
      const ranked = [...pool].sort(
        (a, b) =>
          ((b.railPasses ?? 0) >= 2 ? 1 : 0) - ((a.railPasses ?? 0) >= 2 ? 1 : 0) ||
          (b.railCoverage ?? b.coverage) - (a.railCoverage ?? a.coverage)
      );
      const cutoff = Math.max(1, Math.min(ranked.length, Math.ceil(ranked.length * 0.5)));
      return ranked[Math.floor(rng() * cutoff)];
    }
    if (modeRoll < 0.7) {
      const ranked = [...legal].sort(
        (a, b) => (b.railCoverage ?? b.coverage) - (a.railCoverage ?? a.coverage)
      );
      const cutoff = Math.max(1, Math.ceil(ranked.length * 0.6));
      return ranked[Math.floor(rng() * cutoff)];
    }
    return pick(rng, legal);
  };

  const pickLateAnchorSpot = (): PlacementSpot | null => {
    const legal = towerSpots.filter((s) => canPlaceAtSpot(s, genes));
    if (legal.length === 0) return null;
    const lastQuarter = legal.filter((s) => s.pathS >= 0.75);
    const pool =
      lastQuarter.length > 0
        ? lastQuarter
        : legal.filter((s) => s.pathS >= 0.6).length > 0
          ? legal.filter((s) => s.pathS >= 0.6)
          : legal;
    const ranked = [...pool].sort((a, b) => b.coverage - a.coverage || b.pathS - a.pathS);
    const cutoff = Math.max(1, Math.min(ranked.length, Math.min(6, ranked.length)));
    return ranked[Math.floor(rng() * cutoff)];
  };

  const pickSnareBetweenRailsSpot = (): PlacementSpot | null => {
    const legal = trailSpots.filter((s) => s.pathS >= TRAIL_MIN_PROGRESS && canPlaceAtSpot(s, genes));
    if (legal.length === 0) return null;
    const railSpots = genes.filter((g) => beh(g.type) === 'rail').map((g) => g.spot);
    if (railSpots.length > 0) {
      const minS = Math.max(TRAIL_MIN_PROGRESS, Math.min(...railSpots.map((s) => s.pathS)));
      const maxS = Math.min(0.75, Math.max(minS + 0.15, Math.max(...railSpots.map((s) => s.pathS)) + 0.15));
      const between = legal.filter((s) => s.pathS >= minS && s.pathS <= maxS);
      if (between.length > 0) {
        return pick(rng, between);
      }
    }
    const earlyMid = legal.filter((s) => s.pathS <= 0.65);
    return pick(rng, earlyMid.length > 0 ? earlyMid : legal);
  };

  const addTowerAtSpot = (
    type: DefenderType,
    spot: PlacementSpot | null,
    buyBeforeWave: number,
    opts?: {
      targetMode?: TargetPriority;
      lv2Wave?: number | null;
      lv3Wave?: number | null;
      spec?: 'a' | 'b' | null;
      specWave?: number | null;
      interleaveImmediate?: boolean;
    }
  ): InternalTowerGene | null => {
    if (!spot) return null;
    if (genes.length >= maxTowers) return null;
    if (!canAddDefenderType(type, genes)) return null;
    if (!canPlaceAtSpot(spot, genes)) return null;

    const defaultMode: TargetPriority = type === 'rail' ? 'strong' : 'first'; // S-209: the Harpoon starts on First, as in the game
    const targetMode =
      opts?.targetMode ?? (rng() < 0.9 ? defaultMode : pick(rng, ['first', 'strong', 'last'] as const));

    const gene: InternalTowerGene = {
      type,
      spot,
      buyBeforeWave,
      lv2Wave: opts?.lv2Wave ?? null,
      lv3Wave: opts?.lv3Wave ?? null,
      spec: opts?.spec ?? null,
      specWave: opts?.specWave ?? null,
      targetMode,
      buildOrder: nextSeq(),
    };
    if (opts?.interleaveImmediate) {
      if (gene.lv2Wave !== null) gene.lv2Order = nextSeq();
      if (gene.lv3Wave !== null) gene.lv3Order = nextSeq();
      if (gene.spec !== null && gene.specWave !== null) gene.specOrder = nextSeq();
    }
    normalizeGeneTiming(gene, maxPlanWave);
    genes.push(gene);
    return gene;
  };

  const addTower = (
    type: DefenderType,
    buyBeforeWave: number,
    forcedSpec?: 'a' | 'b'
  ): InternalTowerGene | null => {
    const kind = getDef(type).kind;
    const spot = useKillbox
      ? pickSpot(kind)
      : genes.length < 2 && kind === 'tower' && rng() < 0.55
        ? pickDiverseRailSpot(false)
        : pickSpot(kind);
    const gene = addTowerAtSpot(type, spot, buyBeforeWave, {
      spec: forcedSpec ?? null,
      lv2Wave: forcedSpec ? Math.min(planHorizon, buyBeforeWave + 1) : null,
      lv3Wave: forcedSpec ? Math.min(planHorizon, buyBeforeWave + 2) : null,
      specWave: forcedSpec ? Math.min(planHorizon, buyBeforeWave + 3) : null,
      interleaveImmediate: Boolean(forcedSpec),
    });
    return gene;
  };

  // --- Mr. Scott's Openings (Req 3 & 3c; separated from random plans in S-84) ---
  if (hasRail && opening !== 'none') {
    const openRoll = opening === 'a' ? 0.1 : opening === 'b' ? 0.3 : 0.5;

    if (openRoll < 0.2) {
      // Opening (a) (20%): 1 Rail upgraded straight to Piercing Rail (spec a), target Strong,
      // plus 1 Archer Tower upgraded as soon as crystals allow.
      const railSpot = pickDiverseRailSpot(rng() < 0.5);
      addTowerAtSpot('rail', railSpot, 1, {
        targetMode: 'strong',
        lv2Wave: 1,
        lv3Wave: 1,
        spec: 'a',
        specWave: 1,
        interleaveImmediate: true,
      });
      if (hasArcher) {
        const archerSpot = rng() < 0.55 ? pickLateAnchorSpot() : pickDiverseRailSpot(false);
        const archerSpec: 'a' | 'b' = rng() < 0.85 ? 'b' : 'a';
        addTowerAtSpot('archer', archerSpot, 1, {
          targetMode: 'first',
          lv2Wave: 1,
          lv3Wave: rng() < 0.7 ? 1 : 2,
          spec: archerSpec,
          specWave: rng() < 0.5 ? 2 : 3,
          interleaveImmediate: true,
        });
      }
    } else if (openRoll < 0.4) {
      // Opening (b) (20%): as many Rail Turrets as start crystals + 1 Fluent round can buy (at most 4),
      // plus 1 Gravity Snare on the trail past the first quarter if crystals are left.
      const w1Budget = estimateCumulativeBudgetAtWave(
        level,
        accuracy,
        1,
        readMode,
        startCrystalsOverride,
        shardBudgetCtx
      );
      const railCost = getDef('rail').cost;
      const maxAffordableRails = Math.max(1, Math.min(4, Math.floor(w1Budget / railCost)));
      const railCount =
        maxAffordableRails >= 2 && rng() < 0.25 ? maxAffordableRails - 1 : maxAffordableRails;
      for (let r = 0; r < railCount; r++) {
        const spot = pickDiverseRailSpot(rng() < 0.55);
        addTowerAtSpot('rail', spot, 1, { targetMode: 'strong' });
      }
      const leftoverW1 = w1Budget - genes.length * railCost;
      if (hasGravity && leftoverW1 >= getDef('gravity').cost) {
        const snareSpot = pickSnareBetweenRailsSpot();
        addTowerAtSpot('gravity', snareSpot, 1, { targetMode: 'first' });
      }
    } else if (openRoll < 0.65) {
      // Opening (c) (25%): Mr. Scott's layout (Req 3c)
      // Rails beside first 45% (two-pass preferred), Volley Archers beside last 25%, Snares between Rails.
      // On W3-L1 and W3-L2, also try his exact spots.
      const exactRails = towerSpots
        .filter((s) => s.exactRole === 'rail')
        .sort((a, b) => (a.exactIndex ?? 0) - (b.exactIndex ?? 0));
      const exactArchers = towerSpots
        .filter((s) => s.exactRole === 'archer')
        .sort((a, b) => (a.exactIndex ?? 0) - (b.exactIndex ?? 0));
      const exactSnares = trailSpots
        .filter((s) => s.exactRole === 'gravity')
        .sort((a, b) => (a.exactIndex ?? 0) - (b.exactIndex ?? 0));
      const exactTeslas = towerSpots
        .filter((s) => s.exactRole === 'tesla')
        .sort((a, b) => (a.exactIndex ?? 0) - (b.exactIndex ?? 0));

      const useExactSpots = exactRails.length >= 4 && rng() < 0.55;

      if (useExactSpots) {
        // Test 20 exact build sequence with slight variations for search diversity
        const jitter = rng() < 0.35;
        const r1 = addTowerAtSpot('rail', exactRails[0], 1, {
          targetMode: 'strong',
          lv2Wave: 1,
          lv3Wave: 1,
          spec: 'a',
          specWave: 1,
          interleaveImmediate: true,
        });
        if (hasArcher && exactArchers[0]) {
          const a1 = addTowerAtSpot('archer', exactArchers[0], 1, {
            targetMode: 'first',
            lv2Wave: 1,
            lv3Wave: 1,
            interleaveImmediate: true,
          });
          // Rail 2 built right after Archer 1 reaches lv3 (interleaved!)
          const r2Spot = exactRails[1] ?? pickDiverseRailSpot(true);
          const r2 = addTowerAtSpot('rail', r2Spot, 2, { targetMode: 'strong' });
          if (a1) {
            a1.spec = 'b';
            a1.specWave = 2;
            a1.specOrder = nextSeq();
            normalizeGeneTiming(a1, maxPlanWave);
          }
          if (r2) {
            r2.lv2Wave = 2;
            r2.lv2Order = nextSeq();
            r2.lv3Wave = 2;
            r2.lv3Order = nextSeq();
            r2.spec = 'a';
            r2.specWave = 3;
            r2.specOrder = nextSeq();
            normalizeGeneTiming(r2, maxPlanWave);
          }
        } else if (r1 && exactRails[1]) {
          addTowerAtSpot('rail', exactRails[1], 2, {
            targetMode: 'strong',
            lv2Wave: 2,
            lv3Wave: 2,
            spec: 'a',
            specWave: 3,
            interleaveImmediate: true,
          });
        }

        const r3Spot = jitter && rng() < 0.35 ? pickDiverseRailSpot(true) : exactRails[2] ?? pickDiverseRailSpot(true);
        addTowerAtSpot('rail', r3Spot, 3, {
          targetMode: 'strong',
          lv2Wave: 3,
          lv3Wave: 3,
          spec: rng() < 0.7 ? 'b' : 'a',
          specWave: Math.min(planHorizon, 4),
          interleaveImmediate: true,
        });

        if (hasArcher && exactArchers[1]) {
          addTowerAtSpot('archer', exactArchers[1], Math.min(planHorizon, 3), {
            targetMode: 'first',
            lv2Wave: Math.min(planHorizon, 3),
            lv3Wave: Math.min(planHorizon, 4),
            spec: 'b',
            specWave: Math.min(planHorizon, 4),
            interleaveImmediate: true,
          });
        }

        if (exactRails[3]) {
          addTowerAtSpot('rail', exactRails[3], Math.min(planHorizon, 4), {
            targetMode: 'strong',
            lv2Wave: Math.min(planHorizon, 4),
            lv3Wave: Math.min(planHorizon, 5),
            spec: 'a',
            specWave: Math.min(planHorizon, 5),
            interleaveImmediate: true,
          });
        }

        if (hasGravity && exactSnares[0]) {
          addTowerAtSpot('gravity', exactSnares[0], Math.min(planHorizon, 4), {
            targetMode: 'first',
            lv2Wave: Math.min(planHorizon, 5),
            lv3Wave: Math.min(planHorizon, 5),
            spec: 'a',
            specWave: Math.min(planHorizon, 5),
            interleaveImmediate: true,
          });
        }

        if (exactRails[4]) {
          addTowerAtSpot('rail', exactRails[4], Math.min(planHorizon, 5), {
            targetMode: 'strong',
            lv2Wave: Math.min(planHorizon, 5),
            lv3Wave: Math.min(planHorizon, 6),
            spec: 'a',
            specWave: Math.min(planHorizon, 6),
            interleaveImmediate: true,
          });
        }

        if (hasGravity && exactSnares[1]) {
          addTowerAtSpot('gravity', exactSnares[1], Math.min(planHorizon, 6), {
            targetMode: 'first',
            lv2Wave: rng() < 0.5 ? Math.min(planHorizon, 7) : null,
            interleaveImmediate: true,
          });
        }

        if (hasTesla && exactTeslas[0]) {
          addTowerAtSpot('tesla', exactTeslas[0], Math.min(planHorizon, 6), {
            targetMode: 'first',
            lv2Wave: Math.min(planHorizon, 7),
            lv3Wave: Math.min(planHorizon, 7),
            spec: rng() < 0.5 ? 'a' : null,
            specWave: rng() < 0.5 ? Math.min(planHorizon, 7) : null,
            interleaveImmediate: true,
          });
        }
      } else {
        // Generalized Mr. Scott layout: Rails beside first 45% (two-pass preferred),
        // Volley Archers beside last 25%, Snares on trail between Rails.
        addTowerAtSpot('rail', pickDiverseRailSpot(true), 1, {
          targetMode: 'strong',
          lv2Wave: 1,
          lv3Wave: 1,
          spec: 'a',
          specWave: 1,
          interleaveImmediate: true,
        });
        if (hasArcher) {
          const a1 = addTowerAtSpot('archer', pickLateAnchorSpot(), 1, {
            targetMode: 'first',
            lv2Wave: 1,
            lv3Wave: 1,
            interleaveImmediate: true,
          });
          const r2 = addTowerAtSpot('rail', pickDiverseRailSpot(true), 2, {
            targetMode: 'strong',
          });
          if (a1) {
            a1.spec = 'b';
            a1.specWave = 2;
            a1.specOrder = nextSeq();
            normalizeGeneTiming(a1, maxPlanWave);
          }
          if (r2) {
            r2.lv2Wave = 2;
            r2.lv2Order = nextSeq();
            r2.lv3Wave = 2;
            r2.lv3Order = nextSeq();
            r2.spec = 'a';
            r2.specWave = 3;
            r2.specOrder = nextSeq();
            normalizeGeneTiming(r2, maxPlanWave);
          }
        }
        addTowerAtSpot('rail', pickDiverseRailSpot(true), Math.min(planHorizon, 3), {
          targetMode: 'strong',
          lv2Wave: Math.min(planHorizon, 3),
          lv3Wave: Math.min(planHorizon, 3),
          spec: rng() < 0.65 ? 'b' : 'a',
          specWave: Math.min(planHorizon, 4),
          interleaveImmediate: true,
        });
        if (hasArcher) {
          addTowerAtSpot('archer', pickLateAnchorSpot(), Math.min(planHorizon, 3), {
            targetMode: 'first',
            lv2Wave: Math.min(planHorizon, 4),
            lv3Wave: Math.min(planHorizon, 4),
            spec: 'b',
            specWave: Math.min(planHorizon, 4),
            interleaveImmediate: true,
          });
        }
        if (hasGravity) {
          addTowerAtSpot('gravity', pickSnareBetweenRailsSpot(), Math.min(planHorizon, 4), {
            targetMode: 'first',
            lv2Wave: Math.min(planHorizon, 4),
            lv3Wave: Math.min(planHorizon, 5),
            spec: 'a',
            specWave: Math.min(planHorizon, 5),
            interleaveImmediate: true,
          });
        }
        addTowerAtSpot('rail', pickDiverseRailSpot(true), Math.min(planHorizon, 4), {
          targetMode: 'strong',
          lv2Wave: Math.min(planHorizon, 5),
          lv3Wave: Math.min(planHorizon, 5),
          spec: 'a',
          specWave: Math.min(planHorizon, 5),
          interleaveImmediate: true,
        });
        if (planHorizon >= 5) {
          addTowerAtSpot('rail', pickDiverseRailSpot(true), Math.min(planHorizon, 5), {
            targetMode: 'strong',
            lv2Wave: Math.min(planHorizon, 6),
            lv3Wave: Math.min(planHorizon, 6),
            spec: 'a',
            specWave: Math.min(planHorizon, 6),
            interleaveImmediate: true,
          });
        }
      }
    }
  }

  // Walk wave by wave: buy missing counters FIRST, then spend remaining budget (up to 14 steps/wave)
  for (let w = 1; w <= planHorizon; w++) {
    const threat = levelThreats[w - 1];
    const waveBudget = Math.round(
      estimateCumulativeBudgetAtWave(
        level,
        accuracy,
        w,
        readMode,
        startCrystalsOverride,
        shardBudgetCtx
      ) *
        (0.92 + rng() * 0.16)
    );
    const waveCreatureTypes = threat.entries.map((e) => e.type);

    const ownedByWave = () => genes.filter((g) => g.buyBeforeWave <= w);

    // 1. Air-capable counter
    if (threat.hasFlying) {
      const hasAirAnswer = ownedByWave().some(
        (g) =>
          canTowerDamageAir(g.type) &&
          threat.flyingTypes.some((f) => getTowerResistAgainst(g.type, f) < 0.35)
      );
      if (!hasAirAnswer) {
        const airPool = availableTowers.filter((t) => canTowerDamageAir(t));
        const chosen = pickWeightedCounterType(rng, airPool, threat.flyingTypes, false);
        if (chosen) addTower(chosen, w);
      }
    }

    // 1b. Camo answer (S-136): own a detecting defender (Sentinel Lens) before a camo wave
    if (waveHasCamo(threat)) {
      const detectors = detectorTypes(level);
      // S-206, S-210: roads that never meet need one detector per road that hidden creatures walk (level.separateRoads).
      const needDet = level.separateRoads ? Math.max(1, camoRoadSides(level).length) : 1;
      for (let k = ownedByWave().filter((g) => Boolean(getDef(g.type)?.detects)).length; detectors.length > 0 && k < needDet; k++) {
        addTower(pick(rng, detectors), w);
      }
    }

    // 2. Armor answer (data-driven from sim armor and resist math, S-85)
    const dmgPool = allAvailable.filter((t) => isDamageTower(t) && canAddDefenderType(t, genes));
    for (const [list, need] of [
      [threat.heavyArmorTypes, 0.5],
      [threat.armoredTypes, 0.5],
    ] as Array<[CreatureType[], number]>) {
      if (list.length === 0) continue;
      const ok = ownedByWave().some(
        (g) =>
          (towerShredsArmor(g.type) && (beh(g.type) !== 'gravity' || g.spec === 'a')) ||
          list.every((c) => towerDamageMult(g.type, c) >= need && isDamageTower(g.type))
      );
      if (!ok) {
        const chosen = pickWeightedCounterType(rng, dmgPool, list, false);
        if (chosen) addTower(chosen, w);
      }
    }

    // 2b. Regen answer (fire, acid, or burnDps on level 3 / specialty a)
    if (threat.hasRegen) {
      const hasRegenAnswer = ownedByWave().some((g) => isRegenAnswerGene(g));
      if (!hasRegenAnswer) {
        const regenPool = allAvailable.filter(
          (t) =>
            (towerStopsRegen(t) ||
              Boolean(towerTopStats(t).burnDps) ||
              Boolean(getDef(t).spec.a.stats && (getDef(t).spec.a.stats as any).burnDps)) &&
            canAddDefenderType(t, genes)
        );
        if (regenPool.length > 0) {
          const chosen = pickWeightedCounterType(rng, regenPool, threat.regenTypes, false);
          if (chosen) addTower(chosen, w, beh(chosen) === 'foam' ? 'a' : undefined);
        }
      }
    }

    // 3. Multi-target tower for swarms (from pack damage stats)
    if (threat.hasSwarm) {
      const hasSwarmAnswer = ownedByWave().some(
        (g) =>
          isMultiTargetGene(g) &&
          threat.swarmTypes.some((s) => getTowerResistAgainst(g.type, s) < 0.35)
      );
      if (!hasSwarmAnswer) {
        const multiPool = allAvailable.filter(
          (t) => isPackTower(t) && isDamageTower(t) && canAddDefenderType(t, genes)
        );
        const chosen = pickWeightedCounterType(rng, multiPool, threat.swarmTypes, true);
        if (chosen) {
          addTower(chosen, w, beh(chosen) === 'archer' ? 'b' : undefined);
        }
      }
    }

    // 3b. Fast pack answer (level 3 stats have hold, foam, or chain > 1)
    if (threat.hasFastPack) {
      const hasFastAnswer = ownedByWave().some(
        (g) =>
          (beh(g.type) === 'foam' || beh(g.type) === 'golem' || beh(g.type) === 'tesla') &&
          threat.fastPackTypes.some((ft) => getTowerResistAgainst(g.type, ft) < 0.35)
      );
      if (!hasFastAnswer) {
        const fastPool = allAvailable.filter(
          (t) => isFastAnswerTower(t) && canAddDefenderType(t, genes)
        );
        if (fastPool.length > 0) {
          const chosen = pickWeightedCounterType(rng, fastPool, threat.fastPackTypes, true);
          if (chosen) addTower(chosen, w);
        }
      }
    }

    // 4. Resistance coverage
    for (const resCr of threat.resistedTypes) {
      const hasUnresisted = ownedByWave().some(
        (g) =>
          beh(g.type) !== 'frost' &&
          beh(g.type) !== 'foam' &&
          beh(g.type) !== 'gravity' &&
          getTowerResistAgainst(g.type, resCr) <= 0.15
      );
      if (!hasUnresisted) {
        const unresistedPool = allAvailable.filter(
          (t) =>
            beh(t) !== 'frost' &&
            beh(t) !== 'foam' &&
            beh(t) !== 'gravity' &&
            getTowerResistAgainst(t, resCr) <= 0.15 &&
            canAddDefenderType(t, genes)
        );
        const chosen = pickWeightedCounterType(rng, unresistedPool, [resCr], false);
        if (chosen) addTower(chosen, w);
      }
    }

    // Guarantee at least one opening DPS tower on Wave 1
    if (w === 1 && genes.length === 0) {
      const dpsPool = allAvailable.filter(
        (t) => beh(t) !== 'frost' && beh(t) !== 'foam' && canAddDefenderType(t, genes)
      );
      const chosen = pickWeightedCounterType(rng, dpsPool, waveCreatureTypes, threat.hasSwarm);
      if (chosen) addTower(chosen, 1);
    }

    // 5. Spend remaining wave budget (up to 14 steps per wave)
    let safety = 0;
    while (computePlannedSpentUpToWave(genes, w) < waveBudget - 45 && safety < 14) {
      safety += 1;
      const upgradeable = ownedByWave().filter((g) => {
        if (g.lv2Wave === null) return true;
        if (g.lv3Wave === null) return true;
        if (g.spec === null && w >= 2) return true;
        return false;
      });

      const wantUpgrade =
        upgradeable.length > 0 &&
        (w >= 2
          ? rng() < (archetypeRoll < 0.35 ? 0.76 : archetypeRoll < 0.78 ? 0.6 : 0.45)
          : genes.length >= 2 && rng() < 0.45);

      if (wantUpgrade) {
        const rankedUp = [...upgradeable].sort((a, b) => {
          const ea = getTowerEffectiveness(a.type, waveCreatureTypes, threat.hasSwarm);
          const eb = getTowerEffectiveness(b.type, waveCreatureTypes, threat.hasSwarm);
          return eb - ea;
        });
        const pickIdx = Math.min(rankedUp.length - 1, Math.floor(rng() * Math.min(3, rankedUp.length)));
        const g = rankedUp[pickIdx];

        if (g.lv2Wave === null) {
          g.lv2Wave = w;
          g.lv2Order = nextSeq();
        } else if (g.lv3Wave === null) {
          g.lv3Wave = w;
          g.lv3Order = nextSeq();
        } else if (g.spec === null) {
          g.spec = chooseSmartSpec(rng, g.type, levelThreats);
          g.specWave = w;
          g.specOrder = nextSeq();
        }
        normalizeGeneTiming(g, maxPlanWave);
      } else if (genes.length < maxTowers - 3) {
        const frostUseless =
          threat.highSlowResist || threat.mostlyFrostproof || isLevelMostlyFrostproof(levelThreats);
        const pool = allAvailable.filter((t) => {
          if (!canAddDefenderType(t, genes)) return false;
          if (beh(t) === 'frost' && frostUseless) return false;
          if (beh(t) === 'foam' && !threat.hasRegen && threat.highSlowResist) return false;
          if (beh(t) === 'gravity' && threat.highGravityResist && !threat.hasArmored) return false;
          if ((beh(t) === 'spike' || beh(t) === 'foam') && threat.hasFlying && threat.entries.every((e) => getCr(e.type).flying)) {
            return false;
          }
          return true;
        });
        const uncappedAll = allAvailable.filter((t) => canAddDefenderType(t, genes));
        const effectivePool = pool.length > 0 ? pool : uncappedAll;
        const includeSupport =
          genes.length >= 2 &&
          rng() < 0.28 &&
          effectivePool.some(
            (t) =>
              (beh(t) === 'frost' && !frostUseless) ||
              beh(t) === 'foam' ||
              beh(t) === 'gravity' ||
              beh(t) === 'golem'
          );

        let chosen: DefenderType | null = null;
        if (includeSupport) {
          const supPool = effectivePool.filter(
            (t) =>
              (beh(t) === 'frost' && !frostUseless) ||
              (beh(t) === 'foam' && !threat.highSlowResist && !threat.entries.every((e) => getCr(e.type).flying)) ||
              (beh(t) === 'gravity' && (!threat.highGravityResist || threat.hasArmored)) ||
              (beh(t) === 'golem' && !threat.entries.every((e) => getCr(e.type).flying))
          );
          if (supPool.length > 0) chosen = pick(rng, supPool);
        }
        if (!chosen) {
          const dpsPool = effectivePool.filter((t) => beh(t) !== 'frost' && beh(t) !== 'foam');
          chosen = pickWeightedCounterType(
            rng,
            dpsPool.length > 0 ? dpsPool : effectivePool,
            waveCreatureTypes,
            threat.hasSwarm
          );
        }
        if (!chosen) break;
        const added = addTower(chosen, w);
        if (!added) break;
      } else {
        break;
      }
    }
  }

  // Ensure late-game upgrades/specs exist so excess endgame crystals are always spent
  for (const g of genes) {
    if (g.lv2Wave === null && rng() < 0.85) {
      g.lv2Wave = Math.min(maxPlanWave, g.buyBeforeWave + randInt(rng, 1, 2));
      g.lv2Order = nextSeq();
    }
    if (g.lv2Wave !== null && g.lv3Wave === null && rng() < 0.75) {
      g.lv3Wave = Math.min(maxPlanWave, g.lv2Wave + randInt(rng, 1, 2));
      g.lv3Order = nextSeq();
    }
    if (g.lv3Wave !== null && g.spec === null && rng() < 0.65) {
      g.spec = chooseSmartSpec(rng, g.type, levelThreats);
      g.specWave = Math.min(maxPlanWave, g.lv3Wave + randInt(rng, 0, 2));
      g.specOrder = nextSeq();
    }
    normalizeGeneTiming(g, maxPlanWave);
  }

  // Reserve towers: built only when every built tower is maxed (the sim pulls them forward).
  const allCreatures = Array.from(
    new Set(levelThreats.flatMap((t) => t.entries.map((e) => e.type)))
  );
  for (let k = 0; k < 3; k++) {
    const pool = allAvailable.filter((t) => isDamageTower(t) && canAddDefenderType(t, genes));
    const chosen = pickWeightedCounterType(
      rng,
      pool,
      allCreatures,
      levelThreats.some((t) => t.hasSwarm)
    );
    if (!chosen) break;
    const before = genes.length;
    const spot = pickSpot(getDef(chosen).kind);
    const g = addTowerAtSpot(chosen, spot, planHorizon, {
      lv2Wave: planHorizon,
      lv3Wave: planHorizon,
      spec: chooseSmartSpec(rng, chosen, levelThreats),
      specWave: planHorizon,
      interleaveImmediate: true,
    });
    if (g) g.reserve = true;
    if (genes.length === before && genes.length >= maxTowers) break;
  }

  return { genes, saveHeroPowers: rng() < 0.5 };
}

function mutateGenes(
  rng: () => number,
  parent: InternalTowerGene[],
  level: LevelConfig,
  towerSpots: PlacementSpot[],
  trailSpots: PlacementSpot[],
  maxPlanWave: number,
  difficulty: DifficultyId,
  mrScottMode = false
): InternalTowerGene[] {
  const child = cloneGenes(parent);
  if (child.length === 0) return child;
  const maxAddTowers = mrScottMode ? 18 : 14;

  // S-205: the robot leaves the Net Boat alone until it has water spots (S-206).
  const availableTowers = level.defenders.filter((t) => getDef(t).kind === 'tower' && !(getDef(t) as { waterOnly?: boolean }).waterOnly);
  const availableTrails = level.defenders.filter((t) => getDef(t).kind === 'trail');
  const levelWaves = getLevelWaves(level, difficulty);
  const planHorizon = Math.max(2, Math.min(maxPlanWave, levelWaves.length));
  const levelThreats: WaveThreatProfile[] = [];
  for (let w = 1; w <= planHorizon; w++) {
    levelThreats.push(analyzeWaveThreats(level, w, difficulty));
  }
  const allLevelCreatures = Array.from(
    new Set(levelThreats.flatMap((t) => t.entries.map((e) => e.type)))
  );

  // Apply 1 or 2 small mutations
  const numMutations = rng() < 0.7 ? 1 : 2;

  for (let m = 0; m < numMutations; m++) {
    if (rng() < 0.18) {
      const idx = Math.floor(rng() * child.length);
      const g = child[idx];
      if (rng() < 0.5) {
        if (g.spec === null) {
          g.spec = rng() < 0.5 ? 'a' : 'b';
          g.lv2Wave = g.lv2Wave ?? g.buyBeforeWave;
          g.lv3Wave = g.lv3Wave ?? g.lv2Wave;
          g.specWave = Math.min(maxPlanWave, (g.lv3Wave ?? g.buyBeforeWave) + 1);
        } else {
          g.spec = g.spec === 'a' ? 'b' : 'a';
        }
        normalizeGeneTiming(g, maxPlanWave);
      } else {
        const modes: TargetPriority[] = ['first', 'strong', 'last'];
        g.targetMode = modes[(modes.indexOf(g.targetMode) + 1 + Math.floor(rng() * 2)) % 3];
      }
      continue;
    }
    const op = rng();

    if (op < 0.28) {
      // 1. Swap a tower type (counter-biased so swaps favor unresisted counters)
      const idx = Math.floor(rng() * child.length);
      const g = child[idx];
      const sameKindPool = (getDef(g.type).kind === 'trail' ? availableTrails : availableTowers).filter(
        (t) => t !== g.type && canAddDefenderType(t, child, idx)
      );
      if (sameKindPool.length > 0 && rng() < 0.8) {
        const waveCreatures =
          levelThreats[Math.min(g.buyBeforeWave - 1, levelThreats.length - 1)]?.entries.map(
            (e) => e.type
          ) || allLevelCreatures;
        g.type =
          rng() < 0.7
            ? pickWeightedCounterType(rng, sameKindPool, waveCreatures, false) || pick(rng, sameKindPool)
            : pick(rng, sameKindPool);
        if (g.spec !== null) {
          g.spec = chooseSmartSpec(rng, g.type, levelThreats);
        }
        g.targetMode = g.type === 'rail' ? 'strong' : g.targetMode; // S-209
      } else {
        // Cross-kind swap with a legal spot of the other kind near current position
        const otherKind = getDef(g.type).kind === 'trail' ? 'tower' : 'trail';
        const otherTypes = (otherKind === 'trail' ? availableTrails : availableTowers).filter((t) =>
          canAddDefenderType(t, child, idx)
        );
        const otherSpots = (otherKind === 'trail' ? trailSpots : towerSpots).filter((s) =>
          canPlaceAtSpot(s, child, idx)
        );
        if (otherTypes.length > 0 && otherSpots.length > 0) {
          otherSpots.sort(
            (a, b) =>
              Math.hypot(a.x - g.spot.x, a.y - g.spot.y) -
              Math.hypot(b.x - g.spot.x, b.y - g.spot.y)
          );
          g.type = pickWeightedCounterType(rng, otherTypes, allLevelCreatures, false) || pick(rng, otherTypes);
          g.spot = otherSpots[Math.floor(rng() * Math.min(4, otherSpots.length))];
          g.targetMode = g.type === 'rail' ? 'strong' : 'first'; // S-209
        }
      }
    } else if (op < 0.56) {
      // 2. Move a tower to another legal spot (65% clustered near an existing tower)
      const idx = Math.floor(rng() * child.length);
      const g = child[idx];
      const kind = getDef(g.type).kind;
      const legalSpots = (kind === 'trail' ? trailSpots : towerSpots).filter(
        (s) => s.id !== g.spot.id && canPlaceAtSpot(s, child, idx)
      );
      if (legalSpots.length > 0) {
        if (rng() < 0.65 && child.length > 1) {
          const ref = child[(idx + 1 + Math.floor(rng() * (child.length - 1))) % child.length].spot;
          legalSpots.sort(
            (a, b) =>
              Math.hypot(a.x - ref.x, a.y - ref.y) - Math.hypot(b.x - ref.x, b.y - ref.y)
          );
          g.spot = legalSpots[Math.floor(rng() * Math.min(4, legalSpots.length))];
        } else {
          g.spot = pick(rng, legalSpots);
        }
      }
    } else if (op < 0.86) {
      // 3. Change upgrade order / timing or spec branch
      const subOp = rng();
      if (subOp < 0.35 && child.length >= 2) {
        const a = Math.floor(rng() * child.length);
        let b = Math.floor(rng() * child.length);
        if (b === a) b = (a + 1) % child.length;
        const tmpWave = child[a].buyBeforeWave;
        child[a].buyBeforeWave = child[b].buyBeforeWave;
        child[b].buyBeforeWave = tmpWave;
        if (mrScottMode) {
          const tmpOrder = child[a].buildOrder;
          child[a].buildOrder = child[b].buildOrder;
          child[b].buildOrder = tmpOrder;
        }
        [child[a], child[b]] = [child[b], child[a]];
        normalizeGeneTiming(child[a], maxPlanWave);
        normalizeGeneTiming(child[b], maxPlanWave);
      } else if (subOp < 0.72) {
        const idx = Math.floor(rng() * child.length);
        const g = child[idx];
        const delta = rng() < 0.5 ? -1 : 1;
        const which = rng();
        if (which < 0.35) {
          g.buyBeforeWave = Math.max(1, Math.min(maxPlanWave, g.buyBeforeWave + delta));
        } else if (which < 0.65) {
          if (g.lv2Wave === null) g.lv2Wave = Math.min(maxPlanWave, g.buyBeforeWave + 1);
          else g.lv2Wave = Math.max(g.buyBeforeWave, Math.min(maxPlanWave, g.lv2Wave + delta));
        } else if (which < 0.85) {
          if (g.lv3Wave === null) {
            g.lv2Wave = g.lv2Wave ?? g.buyBeforeWave;
            g.lv3Wave = Math.min(maxPlanWave, g.lv2Wave + 1);
          } else {
            g.lv3Wave = Math.max(g.lv2Wave ?? g.buyBeforeWave, Math.min(maxPlanWave, g.lv3Wave + delta));
          }
        } else {
          if (g.spec === null) {
            g.spec = chooseSmartSpec(rng, g.type, levelThreats);
            g.lv2Wave = g.lv2Wave ?? g.buyBeforeWave;
            g.lv3Wave = g.lv3Wave ?? g.lv2Wave;
            g.specWave = Math.min(maxPlanWave, g.lv3Wave + 1);
          } else if (rng() < 0.6) {
            g.spec = g.spec === 'a' ? 'b' : 'a';
          } else {
            g.specWave = Math.max(
              g.lv3Wave ?? g.buyBeforeWave,
              Math.min(maxPlanWave, (g.specWave ?? maxPlanWave) + delta)
            );
          }
        }
        normalizeGeneTiming(g, maxPlanWave);
      } else {
        const idx = Math.floor(rng() * child.length);
        const g = child[idx];
        if (g.spec !== null && rng() < 0.5) {
          g.spec = null;
          g.specWave = null;
        } else if (g.lv3Wave !== null && g.spec === null && rng() < 0.5) {
          g.lv3Wave = null;
        } else if (g.lv2Wave === null) {
          g.lv2Wave = Math.min(maxPlanWave, g.buyBeforeWave + 1);
        } else if (g.lv3Wave === null) {
          g.lv3Wave = Math.min(maxPlanWave, g.lv2Wave + 1);
        } else if (g.spec === null) {
          g.spec = chooseSmartSpec(rng, g.type, levelThreats);
          g.specWave = Math.min(maxPlanWave, g.lv3Wave + 1);
        }
        normalizeGeneTiming(g, maxPlanWave);
      }
    } else if (op < 0.94 && child.length < maxAddTowers) {
      // 4. Add one new counter-aligned tower on an unoccupied legal spot
      const buyWave = randInt(rng, 1, Math.min(maxPlanWave, levelWaves.length));
      const waveCreatures =
        levelThreats[Math.min(buyWave - 1, levelThreats.length - 1)]?.entries.map((e) => e.type) ||
        allLevelCreatures;
      const legalTypes = level.defenders.filter((t) => !(getDef(t) as { waterOnly?: boolean }).waterOnly && canAddDefenderType(t, child));
      if (legalTypes.length > 0) {
        const type =
          pickWeightedCounterType(rng, legalTypes, waveCreatures, false) ||
          pick(rng, legalTypes);
        const kind = getDef(type).kind;
        const legalSpots = (kind === 'trail' ? trailSpots : towerSpots).filter((s) =>
          canPlaceAtSpot(s, child)
        );
        if (legalSpots.length > 0) {
          const spot = pick(rng, legalSpots);
          const gene: InternalTowerGene = {
            type,
            spot,
            buyBeforeWave: buyWave,
            lv2Wave: rng() < 0.65 ? Math.min(maxPlanWave, buyWave + 1) : null,
            lv3Wave: null,
            spec: null,
            specWave: null,
            targetMode: type === 'rail' ? 'strong' : 'first', // S-209
          };
          normalizeGeneTiming(gene, maxPlanWave);
          child.push(gene);
        }
      }
    } else if (child.length > 3) {
      // 5. Drop one tower to free budget for stronger upgrades
      const idx = Math.floor(rng() * child.length);
      child.splice(idx, 1);
    }
  }

  return child;
}

function aggregateMostLeaked(results: SimResult[]): MostLeakedInfo | undefined {
  const totals = new Map<CreatureType, { count: number; anchorDmg: number }>();
  for (const r of results) {
    for (const [k, v] of Object.entries(r.leakedByType) as Array<
      [CreatureType, { count: number; anchorDmg: number } | undefined]
    >) {
      if (!v || v.count <= 0) continue;
      const prev = totals.get(k) || { count: 0, anchorDmg: 0 };
      prev.count += v.count;
      prev.anchorDmg += v.anchorDmg;
      totals.set(k, prev);
    }
  }
  let best: MostLeakedInfo | undefined;
  for (const [type, stats] of totals.entries()) {
    if (
      !best ||
      stats.anchorDmg > best.anchorDmg ||
      (stats.anchorDmg === best.anchorDmg && stats.count > best.count)
    ) {
      best = {
        type,
        name: getCr(type)?.name || type,
        count: stats.count,
        anchorDmg: stats.anchorDmg,
      };
    }
  }
  return best;
}

// --- 3 & 5. Main Bot Search & Multi-Seed Report ---

export function runBalanceBot(input: BotSearchInput): BotSearchReport {
  const prevCtx = activePowerPlanCtx;
  activePowerPlanCtx = input.powerPlanCtx ?? null;
  try {
    return runBalanceBotInner(input);
  } finally {
    activePowerPlanCtx = prevCtx;
  }
}

function runBalanceBotInner(input: BotSearchInput): BotSearchReport {
  const t0 = performance.now();
  const level = input.powerPlanCtx?.level ?? LEVELS[input.levelId];
  if (!level) {
    throw new Error(`Unknown levelId "${input.levelId}".`);
  }

  const minRandom = input.allowFastProbe ? 12 : 200;
  const randomPlans = Math.max(minRandom, Math.round(input.randomPlans ?? 200));
  const topK = Math.max(1, Math.min(randomPlans, Math.round(input.topK ?? 20)));
  const refineRounds = Math.max(0, Math.round(input.refineRounds ?? 4));
  const mutationsPerPlan = Math.max(1, Math.round(input.mutationsPerPlan ?? 3));
  const targetSpots = input.targetSpots ?? 50;
  const seed = input.seed ?? 1;
  const wordRollSeeds = Math.max(1, Math.round(input.wordRollSeeds ?? 5));
  const useHeroPowers = input.useHeroPowers ?? true;
  const dt = input.dt ?? 0.05;
  const readMode = input.readMode ?? 'speak';
  const playBonusSurge = Boolean(input.playBonusSurge);
  const maxWaves = input.maxWaves ?? 25;
  const levelWaves = getLevelWaves(level, input.difficulty);
  const maxPlanWave = Math.min(
    maxWaves,
    Math.max(levelWaves.length, level.minWaves) + (playBonusSurge ? level.bonusSurgeWaves : 0) + 2
  );

  const robotMode: LabRobotMode = input.robotMode ?? 'current';
  const isMrScott = robotMode === 'mr_scott';

  // Sample 40 to 60 legal placement spots along the path
  const rawSpots = samplePlacementSpots(input.levelId, targetSpots, level);
  const spots = isMrScott ? augmentSpotsForMrScott(level, rawSpots) : rawSpots;
  const towerSpots = spots.filter((s) => s.kind === 'tower');
  const trailSpots = spots.filter((s) => s.kind === 'trail');

  const rng = createRng(seed);
  // Distinct deterministic word-roll seeds for multi-seed evaluation
  const simSeeds: number[] = Array.from(
    { length: wordRollSeeds },
    (_, idx) => ((seed * 2654435761 + idx * 1013904223) >>> 0) || idx + 1
  );
  const primarySimSeed = simSeeds[0];
  const freePlacement = Boolean(level.freePlacement);

  const runRailOpenings =
    isMrScott && level.defenders.includes('rail') && refineRounds > 0;
  const startPlanCount = isMrScott && input.startPlans ? input.startPlans.length : 0;
  const multiVerifyCount = wordRollSeeds > 1 ? Math.min(6, topK) + 1 : 0;
  const heroAltVerifyCount = isMrScott && useHeroPowers ? Math.min(3, topK) : 0;
  const noRailVerifyCount =
    level.defenders.includes('rail') && wordRollSeeds > 1 ? wordRollSeeds - 1 : 0;
  const totalPlannedEvals =
    randomPlans * 2 +
    (runRailOpenings ? 120 : 0) +
    startPlanCount +
    refineRounds * topK * mutationsPerPlan +
    multiVerifyCount * Math.max(0, wordRollSeeds - 1) +
    heroAltVerifyCount * wordRollSeeds +
    noRailVerifyCount;
  let completedEvals = 0;

  const ppCtx = input.powerPlanCtx;
  const runSimWithSeed = (
    plan: TowerPlanItem[],
    simSeed: number,
    saveHeroPowers = false
  ): SimResult =>
    simulateBattle({
      levelId: input.levelId,
      difficulty: input.difficulty,
      towerPlan: plan,
      readingAccuracy: input.readingAccuracy,
      dt,
      seed: simSeed,
      readMode,
      playBonusSurge,
      maxWaves,
      strictBuildOrder: false,
      validatePlacement: true,
      dials: input.dials,
      overrideStartCrystals: input.overrideStartCrystals,
      overrideBalanceScale: input.overrideBalanceScale,
      useHeroPowers,
      buyDuringWaves: isMrScott,
      spendLeftoverCrystals: isMrScott,
      preservePlanOrder: isMrScott,
      saveHeroPowersForFinal: isMrScott && saveHeroPowers,
      extraLevel: ppCtx?.level,
      extraDefenders: ppCtx?.extraDefenders,
      extraCreatures: ppCtx?.extraCreatures,
      powerPlanRules: ppCtx?.powerPlanRules,
    });

  const evaluateGenes = (
    genes: InternalTowerGene[],
    origin: 'random' | 'refined' | 'opening',
    saveHeroPowers = false
  ): { genes: InternalTowerGene[]; saveHeroPowers: boolean; evalPlan: EvaluatedPlan } => {
    // S-206 (roads that never meet only): a student who reads the Intel card puts the Sentinel Lens among the towers that can hit
    // fliers. Each Lens moves to the free tower spot nearest the middle of the air towers on its side of the map (the left or the
    // right half).
    if (level.separateRoads && freePlacement) {
      const lensIdx = genes.map((g, i) => (getDef(g.type)?.detects ? i : -1)).filter((i) => i >= 0);
      // S-210: the first Lenses go to the sides of the roads hidden creatures walk (one each); any extra Lens keeps its own side.
      const camoSides = camoRoadSides(level);
      for (const [k, li] of lensIdx.entries()) {
        const me = genes[li];
        const side = k < camoSides.length ? camoSides[k] : me.spot.x < MAP_W / 2;
        const air = genes.filter((g, i) => i !== li && !getDef(g.type)?.detects && getDef(g.type)?.kind === 'tower' && canTowerDamageAir(g.type) && (g.spot.x < MAP_W / 2) === side);
        if (air.length === 0) continue;
        const cx = air.reduce((a, g) => a + g.spot.x, 0) / air.length, cy = air.reduce((a, g) => a + g.spot.y, 0) / air.length;
        let best: PlacementSpot | null = null, bd = Infinity;
        for (const sp of towerSpots) {
          if (!canPlaceAtSpot(sp, genes, li)) continue;
          const d = Math.hypot(sp.x - cx, sp.y - cy);
          if (d < bd) { bd = d; best = sp; }
        }
        if (best) genes[li] = { ...me, spot: best };
      }
    }
    const plan = genesToTowerPlan(genes, freePlacement, isMrScott);
    const result = runSimWithSeed(plan, primarySimSeed, saveHeroPowers);
    const score = scorePlan(result);
    completedEvals += 1;
    if (input.onProgress && (completedEvals % 20 === 0 || completedEvals === totalPlannedEvals)) {
      input.onProgress(completedEvals, totalPlannedEvals);
    }
    return {
      genes,
      saveHeroPowers,
      evalPlan: isMrScott
        ? { plan, result, score, origin, saveHeroPowers }
        : { plan, result, score, origin },
    };
  };

  const allEvaluated: EvaluatedPlan[] = [];
  const randomPlansEvaluated: EvaluatedPlan[] = [];
  let randomWins = 0;

  // Phase 1: Evaluate counter-aware random plans
  const candidates: Array<{
    genes: InternalTowerGene[];
    saveHeroPowers: boolean;
    evalPlan: EvaluatedPlan;
  }> = [];
  for (let i = 0; i < randomPlans; i++) {
    let genes: InternalTowerGene[];
    let saveHeroPowers = false;
    if (isMrScott) {
      const generated = generateRandomGenesMrScott(
        rng,
        level,
        towerSpots,
        trailSpots,
        input.readingAccuracy,
        maxPlanWave,
        readMode,
        input.difficulty,
        input.dials,
        input.overrideStartCrystals,
        'none'
      );
      genes = generated.genes;
      saveHeroPowers = generated.saveHeroPowers;
    } else {
      genes = generateRandomGenes(
        rng,
        level,
        towerSpots,
        trailSpots,
        input.readingAccuracy,
        maxPlanWave,
        readMode,
        input.difficulty,
        input.overrideStartCrystals
      );
    }
    const entry = evaluateGenes(genes, 'random', saveHeroPowers);
    allEvaluated.push(entry.evalPlan);
    randomPlansEvaluated.push(entry.evalPlan);
    // S-52: count this plan's win on its own word roll, so "random plans win"
    // averages over 200 different rolls instead of one shared roll.
    // Ranking and refining still use the shared roll above.
    const ownRollSeed = ((seed * 2654435761 + (i + 1) * 2246822519 + 374761393) >>> 0) || i + 7;
    const ownRollResult = runSimWithSeed(entry.evalPlan.plan, ownRollSeed, saveHeroPowers);
    completedEvals += 1;
    if (ownRollResult.win) randomWins += 1;
    candidates.push(entry);
  }

  // S-84: Scripted Rail openings run on a separate RNG stream as extra starting plans
  // for the search, scored on their own rolls and reported separately (never counted as random).
  let railOpenings: RailOpeningsSummary | undefined;
  if (runRailOpenings) {
    const openingRng = createRng(((seed ^ 0x9e3779b9) >>> 0) || 3);
    const countsByKind: Record<'a' | 'b' | 'c', [number, number]> = {
      a: [0, 0],
      b: [0, 0],
      c: [0, 0],
    };
    let k = 0;
    for (const kind of ['a', 'b', 'c'] as const) {
      for (let i = 0; i < 20; i++) {
        const generated = generateRandomGenesMrScott(
          openingRng,
          level,
          towerSpots,
          trailSpots,
          input.readingAccuracy,
          maxPlanWave,
          readMode,
          input.difficulty,
          input.dials,
          input.overrideStartCrystals,
          kind
        );
        const entry = evaluateGenes(generated.genes, 'opening', generated.saveHeroPowers);
        candidates.push(entry);
        k += 1;
        const rollSeed =
          ((seed * 2654435761 + k * 3266489917 + 668265263) >>> 0) || k + 11;
        const ownRollResult = runSimWithSeed(
          entry.evalPlan.plan,
          rollSeed,
          generated.saveHeroPowers
        );
        completedEvals += 1;
        if (
          input.onProgress &&
          (completedEvals % 20 === 0 || completedEvals === totalPlannedEvals)
        ) {
          input.onProgress(completedEvals, totalPlannedEvals);
        }
        countsByKind[kind][1] += 1;
        if (ownRollResult.win) {
          countsByKind[kind][0] += 1;
        }
      }
    }
    railOpenings = {
      wins: countsByKind.a[0] + countsByKind.b[0] + countsByKind.c[0],
      count: countsByKind.a[1] + countsByKind.b[1] + countsByKind.c[1],
      a: countsByKind.a,
      b: countsByKind.b,
      c: countsByKind.c,
    };
  }

  if (isMrScott && input.startPlans && input.startPlans.length > 0) {
    let fallbackSpots50: PlacementSpot[] | null = null;
    for (const plan of input.startPlans) {
      const genes: InternalTowerGene[] = [];
      for (const it of plan) {
        const pos = it.position;
        const matchesPos = (s: PlacementSpot) =>
          typeof pos === 'string'
            ? s.padId === pos
            : 'u' in pos && Math.abs(s.u - pos.u) < 1e-6 && Math.abs(s.v - pos.v) < 1e-6;
        let spot = spots.find(matchesPos);
        if (!spot) {
          if (!fallbackSpots50) {
            fallbackSpots50 = samplePlacementSpots(input.levelId, 50, level);
          }
          const s50 = fallbackSpots50.find(matchesPos);
          if (!s50) continue;
          spot = { ...s50, id: `tp-${s50.id}` };
          (s50.kind === 'trail' ? trailSpots : towerSpots).push(spot);
        }
        const ups = it.upgrades ?? [];
        const l2 = ups.find((u) => u.level === 2);
        const l3 = ups.find((u) => u.level === 3);
        const sp = ups.find((u) => u.spec);
        genes.push({
          type: it.type,
          spot,
          buyBeforeWave: it.buyBeforeWave ?? 1,
          lv2Wave: l2 ? (l2.buyBeforeWave ?? it.buyBeforeWave ?? 1) : null,
          lv3Wave: l3 ? (l3.buyBeforeWave ?? it.buyBeforeWave ?? 1) : null,
          spec: sp?.spec ?? null,
          specWave: sp ? (sp.buyBeforeWave ?? it.buyBeforeWave ?? 1) : null,
          targetMode: it.targetMode ?? 'first',
          buildOrder: it.order,
          lv2Order: l2?.order,
          lv3Order: l3?.order,
          specOrder: sp?.order,
        });
      }
      if (genes.length === 0) continue;
      const entry = evaluateGenes(genes, 'opening', false);
      candidates.push(entry);
    }
  }

  candidates.sort((a, b) => b.evalPlan.score - a.evalPlan.score);
  let elite = candidates.slice(0, topK);

  // Phase 2: Improve the best 20 with small changes for several rounds
  let refinedCount = 0;
  for (let round = 0; round < refineRounds; round++) {
    const nextPool = [...elite];
    for (const parent of elite) {
      for (let m = 0; m < mutationsPerPlan; m++) {
        const mutatedGenes = mutateGenes(
          rng,
          parent.genes,
          level,
          towerSpots,
          trailSpots,
          maxPlanWave,
          input.difficulty,
          isMrScott
        );
        const nextSaveHero =
          isMrScott && rng() < 0.14 ? !parent.saveHeroPowers : parent.saveHeroPowers;
        const childEntry = evaluateGenes(mutatedGenes, 'refined', nextSaveHero);
        allEvaluated.push(childEntry.evalPlan);
        refinedCount += 1;
        nextPool.push(childEntry);
      }
    }
    nextPool.sort((a, b) => b.evalPlan.score - a.evalPlan.score);
    elite = nextPool.slice(0, topK);
  }

  // Sort all evaluated plans ascending to locate 75th percentile ("good") and top candidates
  const sortedAsc = [...allEvaluated].sort((a, b) => a.score - b.score);
  const p75Idx = Math.floor(0.75 * (sortedAsc.length - 1));
  const good = sortedAsc[p75Idx];

  // Phase 3: Evaluate top elite plans + good (75th pct) across all wordRollSeeds (default 5)
  const evalMultiSeed = (ep: EvaluatedPlan, overrideSaveHero?: boolean) => {
    const saveHero = overrideSaveHero ?? Boolean(ep.saveHeroPowers);
    const reusePrimary = overrideSaveHero === undefined || overrideSaveHero === Boolean(ep.saveHeroPowers);
    const results: SimResult[] = [];
    let scoreSum = 0;

    if (reusePrimary) {
      results.push(ep.result);
      scoreSum += ep.score;
    } else {
      const r0 = runSimWithSeed(ep.plan, simSeeds[0], saveHero);
      results.push(r0);
      scoreSum += scorePlan(r0);
      completedEvals += 1;
    }

    for (let s = 1; s < simSeeds.length; s++) {
      const r = runSimWithSeed(ep.plan, simSeeds[s], saveHero);
      results.push(r);
      scoreSum += scorePlan(r);
      completedEvals += 1;
      if (input.onProgress && (completedEvals % 10 === 0 || completedEvals === totalPlannedEvals)) {
        input.onProgress(completedEvals, totalPlannedEvals);
      }
    }
    const n = results.length;
    const winRate = results.filter((r) => r.win).length / n;
    const avgAnchorLeft = results.reduce((acc, r) => acc + r.finalAnchor, 0) / n;
    const avgAnchorPct = level.anchor > 0 ? avgAnchorLeft / level.anchor : 0;
    const avgWavesCleared = results.reduce((acc, r) => acc + r.wavesCleared, 0) / n;
    const effectiveEp: EvaluatedPlan =
      reusePrimary
        ? ep
        : {
            ...ep,
            result: results[0],
            score: scorePlan(results[0]),
            saveHeroPowers: saveHero,
          };
    return {
      ep: effectiveEp,
      results,
      avgScore: scoreSum / n,
      winRate,
      avgAnchorLeft,
      avgAnchorPct,
      avgWavesCleared,
    };
  };

  const eliteToVerify = elite.slice(0, Math.min(6, elite.length)).map((e) => e.evalPlan);
  let bestOptMulti = evalMultiSeed(eliteToVerify[0] || sortedAsc[sortedAsc.length - 1]);
  if (isMrScott && useHeroPowers && eliteToVerify[0]) {
    const alt0 = evalMultiSeed(eliteToVerify[0], !eliteToVerify[0].saveHeroPowers);
    if (alt0.avgScore > bestOptMulti.avgScore) {
      bestOptMulti = alt0;
    }
  }
  for (let i = 1; i < eliteToVerify.length; i++) {
    const cand = evalMultiSeed(eliteToVerify[i]);
    if (cand.avgScore > bestOptMulti.avgScore) {
      bestOptMulti = cand;
    }
    if (isMrScott && useHeroPowers && i < 3) {
      const alt = evalMultiSeed(eliteToVerify[i], !eliteToVerify[i].saveHeroPowers);
      if (alt.avgScore > bestOptMulti.avgScore) {
        bestOptMulti = alt;
      }
    }
  }

  const goodMulti = evalMultiSeed(good);
  const optimal = bestOptMulti.ep;
  let noRailBest: NoRailBestSummary | undefined;
  if (level.defenders.includes('rail')) {
    const noRail = [...allEvaluated, ...candidates.map((c) => c.evalPlan)]
      .filter((e) => !e.plan.some((p) => p.type === 'rail'))
      .sort((a, b) => b.score - a.score)[0];
    if (noRail) {
      const m = evalMultiSeed(noRail);
      noRailBest = {
        winRate: m.winRate,
        anchorPct: m.avgAnchorPct,
        towers: noRail.plan.length,
      };
    }
  }

  const totalWins = allEvaluated.filter((e) => e.result.win).length;
  const maxAnchor = level.anchor;
  const avgAnchorLeft = (bestOptMulti.avgAnchorLeft + goodMulti.avgAnchorLeft) / 2;

  const balanceTarget: BalanceTargetSummary = {
    winRate: (bestOptMulti.winRate + goodMulti.winRate) / 2,
    anchorLeft: avgAnchorLeft,
    anchorPct: maxAnchor > 0 ? avgAnchorLeft / maxAnchor : 0,
    wavesCleared: (bestOptMulti.avgWavesCleared + goodMulti.avgWavesCleared) / 2,
    score: (bestOptMulti.avgScore + goodMulti.avgScore) / 2,
  };

  // Identify most-leaked creature across the multi-seed runs of optimal + good
  let mostLeakedCreature = aggregateMostLeaked([
    ...bestOptMulti.results,
    ...goodMulti.results,
  ]);
  if (!mostLeakedCreature) {
    mostLeakedCreature = aggregateMostLeaked(allEvaluated.slice(0, 40).map((e) => e.result));
  }

  return {
    levelId: input.levelId,
    difficulty: input.difficulty,
    readingAccuracy: input.readingAccuracy,
    spots,
    spotCount: spots.length,
    towerSpotCount: towerSpots.length,
    trailSpotCount: trailSpots.length,
    evaluatedCount: allEvaluated.length,
    randomCount: randomPlans,
    refinedCount,
    wordRollSeeds,
    winRateAll: allEvaluated.length > 0 ? totalWins / allEvaluated.length : 0,
    winRateRandom: randomPlans > 0 ? randomWins / randomPlans : 0,
    optimal,
    good,
    optimalWinRate: bestOptMulti.winRate,
    optimalAnchorPct: bestOptMulti.avgAnchorPct,
    goodWinRate: goodMulti.winRate,
    goodAnchorPct: goodMulti.avgAnchorPct,
    mostLeakedCreature,
    balanceTarget,
    top20: elite.map((e) => e.evalPlan),
    randomPlansEvaluated,
    railOpenings,
    noRailBest,
    durationMs: Math.round((performance.now() - t0) * 10) / 10,
  };
}

import {
  CREATURE_HEALTH_SPREAD,
  trapPowerFor,
  CREATURES,
  CreatureType,
  DEFENDERS,
  DefenderLevelStats,
  DefenderType,
  DIFFICULTIES,
  DifficultyId,
  FORGE_CONFIG,
  getLevelWaves,
  HERO_POWERS,
  HeroPowerId,
  LevelConfig,
  specOpensLabel,
  CRYO_RULES,
  FROSTFANG_RULES,
  LEVIATHAN_RULES,
  ERUPTION_RULES,
  OVERLORD_RULES,
  KEEPER_RULES,
  HEART_RULES,
  startTargetMode,
  HARPOON_RULES,
  HEALER_RULES,
  isHealer,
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
  WaveDef,
} from '../data/level1';
import { riftSealDue } from '../data/riftSeal';
import { sound } from '../lib/audio';
import {
  createDefaultDifficultyDials,
  DEFAULT_DIFFICULTY_DIAL_ROW,
  DifficultyDials,
  getWordsBetweenWaves,
  isSupportTrackerDefender,
  LevelCombatTracking,
  WeaponSourceId,
} from '../lib/metrics';
import { DEFENDER_FIELD_LIMITS, TRAIL_MIN_PROGRESS, waveKillCapForWorld } from '../balance/sim';
import { readingPayScale } from '../data/battleOrders';
import { TutorialBattlefieldTarget } from '../data/tutorial';
import {
  GameSpriteBank,
  loadBattleSkinOverrides,
  loadGameSprites,
  SpriteAsset,
  SpriteKey,
} from './sprites';
import { isTargetable, LensRing } from './camo';
import { towerGroundReason, towerRoadReason } from './buildGround';

export type CameraPreset = 'tactical' | 'action' | 'rift' | 'camp';

export type TargetPriority = 'first' | 'last' | 'strong';

export interface SelectedDefenderInfo {
  padId: string;
  type: DefenderType;
  level: number;
  spec: 'a' | 'b' | null;
  targetMode: TargetPriority;
  spent: number;
  kills: number;
  supportCount: number;
  screenX: number;
  screenY: number;
}

export interface OverlayLabel {
  id: string;
  kind: 'creature' | 'golem';
  x: number;
  y: number;
  hpRatio: number;
  tag: string;
  color: string;
}

export interface BattleSnapshot {
  /** S-153: the Rift Seal is waiting to be read (no wave can start until it is finished). */
  sealDue?: boolean;
  /** S-153: the Rift Seal was finished this battle. */
  sealDone?: boolean;
  phase: 'build' | 'wave' | 'between' | 'victory' | 'milestone' | 'done';
  crystals: number;
  anchor: number;
  anchorMax: number;
  wave: number;
  totalWaves: number;
  finalWave: boolean;
  locksReady: boolean;
  milestoneStars: number;
  victoryReady: boolean;
  bonusActive: boolean;
  bonusWave: number;
  bonusTotal: number;
  wordsUntilWave: number;
  creaturesAlive: number;
  defendersCount: number;
  spikeCount: number;
  upgradedCount: number;
  kills: number;
  shards: number;
  /** Fix round 4: kill crystals paid so far this wave, and the most a wave's kills can pay (kill gauge). */
  waveKillCrystals: number;
  waveKillCap: number;
  powers: Record<HeroPowerId, number>;
  rallyActive: boolean;
  freezeActive: boolean;
  buildSel: DefenderType | null;
  selectedDef: SelectedDefenderInfo | null;
  paused: boolean;
  speed: number;
  difficulty: DifficultyId;
  cameraPreset: CameraPreset;
  labels: OverlayLabel[];
}

export interface BattleEngineCallbacks {
  onSnapshot: (snap: BattleSnapshot) => void;
  onToast: (message: string, speakId?: string) => void;
  onBattleEnd: (result: {
    win: boolean;
    stars: number;
    waves: number;
    anchor: number;
    kills: number;
    shards: number;
    powersUsed: number;
    bonusWavesCleared?: number;
    bonusTotal?: number;
    bonusCompleted?: boolean;
    bonusAnchorFell?: boolean;
    combatStats?: LevelCombatTracking;
    placedDefenders?: DefenderType[];
    towerCounts?: Partial<Record<DefenderType, number>>; // S-574: towers standing at the end, for the teacher record
    frozenBattlefieldUrl?: string | null;
  }) => void;
}

// Logical 16:9 coordinate space matching painted 2.5D battlefield maps
const MAP_W = 1600;
const MAP_H = 900;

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

interface DroneVisualSlot {
  x: number;
  y: number;
  homeDx: number;
  homeDy: number;
  state: 'idle' | 'out' | 'return';
  proj: ProjectileRuntime | null;
  fromX: number;
  fromY: number;
  retAge: number;
  retDur: number;
  facing: number;
  zapAge: number;
  zapX: number;
  zapY: number;
}

interface DefenderRuntime {
  id: string;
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
  recoil: number;
  facingLeft: boolean;
  pulsePhase: number;
  beamTargetId?: string | null;
  beamStacks?: number;
  /** S-362 Orbital Laser: the creatures under the sky beam right now (one, or up to three with Sweeping Orbit), for drawing. */
  skyBeamIds?: string[];
  /** S-420 Ion Beam: the creatures the beam is on now, in hop order. */
  ionBeamIds?: string[];
  pullCd?: number;
  zapCd?: number;
  kills: number;
  supportCount: number;
  /** S-152B Frost Breath: seconds this tower stays frozen (it does nothing while frozen). */
  frozenTimer?: number;
  /** S-330 Hornet Drone jam: seconds this tower stays jammed (it does nothing while jammed). */
  jamTimer?: number;
  /** Visual-only cooldown for launching a bow rope net from the Net Boat. */
  netCastVisCd?: number;
  /** S-294 look-only hovering/flying drones owned by a Drone Bay (at most 2, or 1 bigger drone for Hunter Drones). */
  droneSlots?: DroneVisualSlot[];
  /** S-310 look-only flag: true while a creature is inside a Sonic Cannon's ring so a faint pale blue range ring shows on the road. */
  sonicActiveVis?: boolean;
  /** S-320 look-only target id for a Target Lock Radar Tower's green lock mark. */
  radarLockTargetId?: string | null;
  /** S-320 look-only cooldown so an idle Tesla Spire shows a harmless visual spark reaching a nearby Storm Mech without changing cooldowns or targeting. */
  teslaVisStormCd?: number;
  /** S-334 look-only timer: Missile Silo launch hatch opens briefly when it fires. */
  siloHatchT?: number;
  /** S-376 look-only Chrono Tower hand angle (radians, 12s per turn) and Time Lock pause timer. */
  chronoHandAngle?: number;
  chronoHandHoldTimer?: number;
}

interface CreatureRuntime {
  id: string;
  // S-163: Harpoon pin. pinTimer = seconds left held in place; pinCd = seconds until it can be pinned again.
  pinTimer?: number;
  pinCd?: number;
  pinBy?: DefenderRuntime | null;
  // S-161: which road the creature walks (0 = pathUv, k = extraPathsUv[k - 1]).
  pathIdx: number;
  type: CreatureType;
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
  foamTimer: number;
  foamSlow: number;
  foamBurnDps: number;
  foamAge: number;
  foamIgnited: boolean;
  shieldTimer: number;
  dotAccum: number;
  resistTextCd: number;
  abilityCd: number;
  dashTimer: number;
  summonsUsed: number;
  heldBy: DefenderRuntime | null;
  attackCd: number;
  hitFlash: number;
  animPhase: number;
  supportTrackedBy: Set<DefenderType>;
  supportTrackedByDefIds: Set<string>;
  foamSourceDef?: DefenderRuntime | null;
  /** S-152B Frost Ward: seconds of ice shell left (adds armor; any fire hit melts it). */
  frostWard?: number;
  /** S-152B Frostfang Wyrm: seconds left on the ground after a Frost Breath swoop. */
  swoopTimer?: number;
  /** S-205 Net Boat: seconds until Grounding Nets can pull this flier down again. */
  netCool?: number;
  /** Visual-only timer showing a woven rope net draped over a creature slowed by a Net Boat. */
  netVisualTimer?: number;
  /** Visual-only timer showing metal barbs/sparks when a Barbed Nets boat hurts this creature. */
  netBarbedTimer?: number;
  /** S-152B Frostfang Wyrm: torn wing, on the ground for good. */
  landed?: boolean;
  /** S-236 Magma Slug: seconds left that it cannot heal after a frost hit (it is drawn dark blue-gray). */
  cooledTimer?: number;
  /** S-245 look-only flag: true when current freezeTimer comes from Stasis Anchor (still violet shell vs Glacier ice block). */
  stasisLocked?: boolean;
  /** S-275 look-only flag: true when current freezeTimer comes from a Shock Trap (electric sparks vs Glacier ice block). */
  shockStunned?: boolean;
  /** S-373 Time Lock: this freeze is a stop in time (drawn as a still, pale figure, no ice). */
  timeLocked?: boolean;
  /** S-420: seconds a creature of sand stays solid after an Ion Beam hit (0 or none = sand). solidVis is the look, 0 to 1. */
  solidT?: number;
  solidVis?: number;
  /** S-437: seconds of Sand Form left (the Vault Keeper). sandVis is the look, 0 (gold and stone) to 1 (sand). */
  sandT?: number;
  sandVis?: number;
  /** S-423 look-only: up to 4 loose sand grains trailing behind a Sand Wraith while it is sand (0.6s fade; off in calm motion). */
  sandGrains?: Array<{ x: number; y: number; vx: number; vy: number; age: number; life: number; r: number; color: string }>;
  sandGrainCd?: number;
  /** S-400 Gamma Ray: seconds of glow left, its harm a second, and the tower that made it. */
  glowT?: number;
  glowDps?: number;
  glowSource?: DefenderRuntime | null;
  /** S-386: seconds the Rune Golem's shell stays broken (0 or none = the shell is up). */
  runeDown?: number;
  /** S-386 / S-389 look: how clearly the shell is drawn (0 to 1), glint state, break drift timer, and Glyph Wisp trail. */
  runeVis?: number;
  runeGlint?: number;
  runeGlintAt?: number;
  runeBreakT?: number;
  runeBreakTurn?: number;
  wispTrail?: Array<{ x: number; y: number }>;
  /** S-373: seconds left of the Chrono Tower's pale tint. */
  chronoTimer?: number;
  /** S-376 look-only timer: seconds left of Decay Field rust-orange flecks on this creature. */
  chronoDecayTimer?: number;
  /** S-376 look-only timestamp (this.clock) of the last grey stone chip bounce on Vault Guardian (at most every 0.5s). */
  stoneChipAt?: number;
  /** S-376 look-only step counter for Vault Guardian footfall stone dust. */
  lastStepIdx?: number;
  /** S-376 look-only phase/rate offsets so each Tomb Swarm bug scuttles slightly out of step. */
  scuttleRate?: number;
  scuttleOffset?: number;
  /** S-255 look-only timer: brief volcanic-glass shield shimmer when an Obsidian Knight's shield halves a hit (skipped in calm motion). */
  shieldShimmerTimer?: number;
  /** S-367 look only: when the Overlord's shell ring last brightened (this.clock, real seconds at any battle speed). */
  shellRingAt?: number;
  /** S-268 Rock Charger: seconds of sprint left (CHARGE_RULES), and seconds of rest before a hit can start another. */
  chargeT?: number;
  chargeRest?: number;
  /** S-281 look-only timers: Ashfall Titan Eruption slam crouch and Fire Elemental ground climb-out. */
  slamT?: number;
  emergeT?: number;
  /** S-529 look-only timers for Heart of the Rift: ~1s pit climb-out and smooth once-per-threshold crack widening (0 -> 1 -> 2). */
  heartClimbT?: number;
  heartCrackStage?: number;
  heartCrackVis?: number;
  /** S-294 look-only heading & smooth turn bank for Sky Glider and Jet Trooper (no flapping; off in calm motion). */
  glideHeading?: number;
  glideTilt?: number;
  /** S-310 look-only knock-back slide offset (~0.2s visual ease-out; real cr.s/cr.x/cr.y update immediately). */
  knockVisOx?: number;
  knockVisOy?: number;
  knockVisT?: number;
  knockVisDur?: number;
  /** S-320 look-only opacity for Cloud Ray's ~0.3s fade-in when entering a Radar Tower or Sentinel Lens ring. */
  camoVisAlpha?: number;
  /** S-320 look-only timers for Storm Mech's ~0.3s metal coat spark and 2s-throttled "No effect" text when zapped. */
  zapSparkTimer?: number;
  zapSparkCd?: number;
  noEffectTextCd?: number;
  /** S-334 look-only timer (~0.40s): Jet Troopers visibly drop out as the shot-down Airship breaks apart (gameplay timing/position untouched). */
  airshipDropT?: number;
  /** S-365 look-only Escort Call fly-out offset (~0.6s; shrinks smoothly to zero; real x/y/s/speed untouched). */
  escortLaunchT?: number;
  escortLaunchOx?: number;
  escortLaunchOy?: number;
  escortLaunchArcX?: number;
}

interface ProjectileRuntime {
  kind: 'arrow' | 'ember' | 'acid' | 'foam' | 'flak' | 'flame' | 'mortar' | 'cryo' | 'rocket' | 'plasma' | 'photon' | 'starfall' | 'nova';
  // S-235: a Cryo Cannon shell slows the ground creatures in its blast by this share.
  chill?: number;
  sourceDef?: DefenderRuntime;
  sx: number;
  sy: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  target: CreatureRuntime;
  progress: number;
  duration: number;
  arcHeight: number;
  dmg: number;
  splashRadius?: number;
  armorShred?: number;
  maxHits?: number;
  foam?: number;
  foamSlow?: number;
  burnDps?: number;
  color: string;
  // S-241 look-only fields for Cryo Cannon upgrade visuals
  level?: number;
  isLance?: boolean;
  // S-242 / S-243 look-only fields for tower upgrade visuals
  look?:
    | 'archer_l2'
    | 'archer_l3'
    | 'archer_a'
    | 'archer_b'
    | 'drone'
    | 'lens_l2'
    | 'lens_l3'
    | 'lens_a'
    | 'lens_b'
    | 'ember_l2'
    | 'ember_l3'
    | 'ember_a'
    | 'ember_b'
    | 'mortar_l2'
    | 'mortar_l3'
    | 'mortar_a'
    | 'mortar_b'
    | 'flak_l2'
    | 'flak_l3'
    | 'flak_a'
    | 'flak_b'
    | 'flame_l2'
    | 'flame_l3'
    | 'flame_a'
    | 'flame_b'
    | 'acid_l2'
    | 'acid_l3'
    | 'acid_a'
    | 'acid_b'
    | 'foam_l2'
    | 'foam_l3'
    | 'foam_a'
    | 'foam_b';
  fanOffset?: number;
  trailPts?: Array<{ x: number; y: number }>;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  age: number;
  life: number;
  scale: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  age: number;
  life: number;
  glow?: boolean;
  kind?: 'dot' | 'streak' | 'smoke' | 'shard' | 'plus' | 'crystalChip';
  gravity?: number;
  drag?: number;
  rot?: number;
  vrot?: number;
}

interface RingEffect {
  x: number;
  y: number;
  r0: number;
  r1: number;
  color: string;
  lineWidth: number;
  age: number;
  life: number;
  fillAlpha?: number;
  circle?: boolean;
  // S-241 look-only fields for Ice Lance ground spikes and calm-motion still ring
  iceSpikes?: number;
  still?: boolean;
  // S-242 / S-243 / S-244 look-only fields for reticles, shrapnel puffs, caustic mist, acid hiss, crystal bloom spikes, and glacier ice wave
  reticle?: boolean;
  followTarget?: CreatureRuntime;
  shrapnelPuffs?: number;
  mistCloud?: boolean;
  acidHiss?: boolean;
  crystalSpikes?: number;
  iceWave?: boolean;
  dustShock?: boolean;
  /** S-281 look-only flag: radiating molten ground cracks for Ashfall Titan's Eruption. */
  eruptionCracks?: boolean;
  /** S-310 look-only style for Sonic Cannon pale blue rings of sound. */
  sonicStyle?: 'base' | 'shockwave' | 'resonator';
  /** S-403 look-only flag: soft yellow-green spreading ring for Gamma Burst. */
  gammaStyle?: boolean;
  /** S-455 look-only flag: soft pale-gold expanding ring with light gold wash for Photon Cannon blast. */
  photonStyle?: boolean;
  /** S-486 look-only flag: subtle dark-brown outer hair-edge on Starfall Array's gold ring for contrast on pale roads. */
  starfallStyle?: boolean;
  /** S-508 look-only flags: the Nova Bomb's ring, pale blue with a dark blue edge so it shows on the pale road (novaTight for Nova Shell). */
  novaStyle?: boolean;
  /** S-526 / S-529 look-only flags: the Photon Fortress's ring, pale gold with a dark brown edge so it shows on the pale road. */
  fortressStyle?: boolean;
  fortressSpec?: 'base' | 'a' | 'b';
  novaTight?: boolean;
}

interface NetCastFX {
  kind: 'cast' | 'grounding';
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  target?: CreatureRuntime;
  barbed: boolean;
  age: number;
  life: number;
  arcHeight: number;
  // S-244 look-only fields for Net Boat tier size and Grounding Nets weighted drop
  netScale?: number;
  groundingSpec?: boolean;
}

type ExplosionTheme = 'fire' | 'inferno' | 'plasma' | 'electric' | 'frost' | 'earth' | 'gravity' | 'boss';

interface ExplosionLobe {
  ox: number;
  oy: number;
  scale: number;
  delay: number;
}

interface ExplosionFX {
  x: number;
  y: number;
  radius: number;
  age: number;
  life: number;
  theme: ExplosionTheme;
  lobes: ExplosionLobe[];
}

interface CraterDecal {
  x: number;
  y: number;
  radius: number;
  age: number;
  life: number;
  glowColor: string;
}

interface CrystalGroundDecal {
  x: number;
  y: number;
  age: number;
  life: number;
  ember: boolean;
  spikes: Array<{ ox: number; oy: number; tilt: number; len: number; w: number }>;
}

interface CrystalBloomShardFX {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  target: CreatureRuntime;
  age: number;
  life: number;
}

interface CreatureCrystalSpot {
  nx: number;
  ny: number;
  dirX: number;
  spikes: Array<{ angOff: number; lenMul: number; wMul: number }>;
}

interface MeteorFX {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  age: number;
  life: number;
  impacted: boolean;
}

interface LightningArcFX {
  points: Array<{ x: number; y: number }>;
  color: string;
  coreColor: string;
  width: number;
  age: number;
  life: number;
  style?: 'harpoon_shot' | 'harpoon_pin' | 'laser' | 'gravity_tug' | 'hornet_jam' | 'arclance' | 'gammaray' | 'phasesniper' | 'photonspire';
  // S-242 / S-244 look-only fields for Harpoon, Rail, Tesla, and Laser upgrade visuals
  harpoonLook?: 'l2' | 'l3' | 'chain' | 'anchor';
  railBright?: boolean;
  teslaSoftGlow?: boolean;
  overchargeStacks?: number;
  laserBright?: boolean;
  laserSpot?: boolean;
  laserHeat?: number;
  // S-472 look-only: mark the first hop from the Photon Spire's star tip
  spireOrigin?: boolean;
}

interface SpawnTicket {
  type: CreatureType;
  at: number;
  hpMult: number;
  // S-161: the road (rift) this creature comes from.
  path: number;
}

class SmoothPath {
  private samples: Vec2[] = [];
  private cumLen: number[] = [];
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

/** S-527: where the shared rift label sits on Heart of the Rift: on the rock above the east half of the road, clear of both rifts and of the
 *  Heart's name when it comes up out of the pit. */
const RIFT_TURNS_LABEL = { x: 905, y: 122 };

export class BattleEngine {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private level: LevelConfig;
  private callbacks: BattleEngineCallbacks;

  private sprites: GameSpriteBank | null = null;
  private path: SmoothPath;
  private riverPath: SmoothPath | null;
  private riftPos: Vec2;
  // S-161: every road and rift. paths[0] is this.path and riftsPos[0] is this.riftPos.
  private paths: SmoothPath[] = [];
  private riftsPos: Vec2[] = [];
  private riftOpened: boolean[] = [];
  private riftOpenLineAt = 0;
  private campPos: Vec2;
  private wardenPos: Vec2;

  // Viewport transform (maps 1600x900 painted world cleanly into canvas pixels)
  private viewW = 1280;
  private viewH = 720;
  private mapScale = 1;
  private mapOffX = 0;
  private mapOffY = 0;

  // Gameplay state
  private phase: 'build' | 'wave' | 'between' | 'victory' | 'milestone' | 'done' = 'build';
  private crystals: number;
  private anchor: number;
  private wave = 0;
  private finalWave = false;
  // S-153: the Rift Seal (boss levels). Finished once a battle; until then the Final Wave cannot start.
  private sealDone = false;
  private bankedWin = false;
  private bankedStars = 0;
  private bankedAnchor = 0;
  private victoryHoldTimer = 0;
  private victoryHoldTarget: 'milestone' | 'ready' = 'ready';
  private victoryReady = false;
  private bonusActive = false;
  private bonusWave = 0;
  private bonusWavesCleared = 0;
  private wordsUntilWave: number;
  private wordsForgedInWait = 0;
  private wordsBankedInWave = 0;
  private autoWaveTimer = 0;
  private kills = 0;
  private killsByWeapon: Partial<Record<WeaponSourceId, number>> = {};
  private supportByWeapon: Partial<Record<DefenderType, number>> = {};
  private leakedByCreature: Partial<Record<CreatureType, number>> = {};
  private shards = 0;
  private waveKillCrystals = 0;
  private powersUsed = 0;
  private upgradedCount = 0;
  private locksReady = false;
  private rewardedLocks = new Set<string>();
  private paused = false;
  private externalHold = false;
  private tutorialFreeze = false;
  private speed = 1;
  private difficulty: DifficultyId = 'normal';
  private difficultyDials: DifficultyDials = createDefaultDifficultyDials();
  private focusMode = false;
  private reducedMotion = false;
  private cameraPreset: CameraPreset = 'tactical';

  private powers: Record<HeroPowerId, number> = { rally: 0, meteor: 0, freeze: 0 };
  private rallyTimer = 0;
  private freezeTimer = 0;
  private frostproofShown = false;
  private wardenCastTimer = 0;
  private shakeTimer = 0;
  private shakeStrength = 0;

  private pads: PadRuntime[] = [];
  private defenders: DefenderRuntime[] = [];
  private creatures: CreatureRuntime[] = [];
  private projectiles: ProjectileRuntime[] = [];
  private particles: Particle[] = [];
  private rings: RingEffect[] = [];
  private netCasts: NetCastFX[] = [];
  private explosions: ExplosionFX[] = [];
  private craters: CraterDecal[] = [];
  private crystalDecals: CrystalGroundDecal[] = [];
  private bloomShards: CrystalBloomShardFX[] = [];
  private crystalSpotCache = new Map<CreatureType, CreatureCrystalSpot[]>();
  private floatingTexts: FloatingText[] = [];
  private meteors: MeteorFX[] = [];
  private lightningArcs: LightningArcFX[] = [];
  private airshipBreakups: Array<{ x: number; y: number; facingLeft: boolean; age: number; life: number; bobY: number }> = [];
  private overlordBreakups: Array<{ x: number; y: number; facingLeft: boolean; age: number; life: number }> = [];
  private keeperBreakups: Array<{ x: number; y: number; facingLeft: boolean; age: number; life: number }> = [];
  private wraithBreakups: Array<{ x: number; y: number; facingLeft: boolean; age: number; life: number; solidVis: number }> = [];
  private hulkBreakups: Array<{ x: number; y: number; facingLeft: boolean; age: number; life: number }> = [];
  private nullSwarmBreakups: Array<{ x: number; y: number; facingLeft: boolean; age: number; life: number }> = [];
  private mirrorKnightBreakups: Array<{ x: number; y: number; facingLeft: boolean; age: number; life: number; champion?: boolean }> = []; // S-526: champion
  private heartBreakups: Array<{ x: number; y: number; facingLeft: boolean; age: number; life: number }> = []; // S-526 / S-529
  /** S-529 look-only: thin pale-violet lines of light from the Heart to each side rift when it calls for help (fades once in 0.5s). */
  private heartCallLines: Array<{ sx: number; sy: number; tx: number; ty: number; age: number; life: number }> = [];
  /** S-529 look-only: once the Heart falls, the pit light dims out smoothly for the rest of the battle. */
  private heartFallen = false;
  private heartPitDim = 0;
  private hydraBreakups: Array<{ x: number; y: number; facingLeft: boolean; age: number; life: number }> = [];
  private shadeLordBreakups: Array<{ x: number; y: number; facingLeft: boolean; age: number; life: number; alpha: number }> = [];
  private mothBreakups: Array<{ x: number; y: number; facingLeft: boolean; age: number; life: number }> = [];
  private drakeBreakups: Array<{ x: number; y: number; facingLeft: boolean; age: number; life: number }> = [];
  private spawnQueue: SpawnTicket[] = [];
  private waveClock = 0;
  private ambientMotes: { x: number; y: number; phase: number; speed: number; r: number; violet: boolean }[] = [];
  private riverRipples: { s: number; offset: number; speed: number; len: number }[] = [];

  private buildSel: DefenderType | null = null;
  private selectedDef: DefenderRuntime | null = null;
  private hoverPad: PadRuntime | null = null;
  private pointerWorld: Vec2 | null = null;
  private freePreview: {
    x: number;
    y: number;
    s: number;
    valid: boolean;
    reason?: string;
    kind: 'tower' | 'trail';
  } | null = null;
  private idCounter = 1;

  private rafId = 0;
  private lastTs = 0;
  private clock = 0;
  private snapAccum = 0;
  private loopFrozen = false;
  private disposed = false;

  // Scale conversion: 1 world unit in level1.ts stats -> 26px in 1600x900 map space
  // Keeps Level 1 towers focused on their local curve and Level 3 / Sharpshooter genuinely tactical.
  private readonly RANGE_UNIT_PX = 26;
  private lensRings: LensRing[] = [];
  private towerSkinSprites: Partial<Record<DefenderType, SpriteAsset>> = {};

  constructor(
    container: HTMLElement,
    level: LevelConfig,
    callbacks: BattleEngineCallbacks,
    initialDifficulty: DifficultyId = 'normal',
    initialDials?: DifficultyDials,
    skinUrls?: Partial<Record<DefenderType, string>>
  ) {
    this.container = container;
    this.level = level;
    this.callbacks = callbacks;
    this.difficulty = initialDifficulty;
    if (initialDials) {
      this.difficultyDials = initialDials;
    }

    this.crystals = level.startCrystals;
    this.anchor = level.anchor;
    this.wordsForgedInWait = 0;
    this.wordsBankedInWave = 0;
    this.autoWaveTimer = 0;
    this.wordsUntilWave = this.getWordsPerWave();
    this.path = new SmoothPath(level.pathUv);
    this.riverPath = level.riverUv.length >= 2 ? new SmoothPath(level.riverUv) : null;
    this.riftPos = { x: level.riftUv[0] * MAP_W, y: level.riftUv[1] * MAP_H };
    // S-161: extra rift openings (a level with two roads). The first rift is open from the start.
    this.paths = [this.path, ...(level.extraPathsUv || []).map((uv) => new SmoothPath(uv))];
    this.riftsPos = [
      this.riftPos,
      ...(level.extraPathsUv || []).map((uv, k) => {
        const r = level.extraRiftsUv?.[k] || uv[0];
        return { x: r[0] * MAP_W, y: r[1] * MAP_H };
      }),
    ];
    // S-373: a road that starts at the first rift (Vault Gate) is open from the start: no second swirl, burst or warning.
    this.riftOpened = this.paths.map((_p, k) => k === 0 || this.sharesFirstRift(k));
    this.riftOpenLineAt = 0;
    this.campPos = { x: level.campUv[0] * MAP_W, y: level.campUv[1] * MAP_H };
    this.wardenPos = { x: level.wardenUv[0] * MAP_W, y: level.wardenUv[1] * MAP_H };

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'block h-full w-full cursor-pointer';
    this.container.innerHTML = '';
    this.container.appendChild(this.canvas);

    const ctx = this.canvas.getContext('2d');
    if (!ctx) {
      throw new Error('2D canvas context unavailable');
    }
    this.ctx = ctx;

    this.initPads();
    this.initAtmosphere();
    this.bindEvents();
    this.handleResize();

    loadGameSprites()
      .then((bank) => {
        cachedPortraitSprites = bank;
        if (!this.disposed) {
          this.sprites = bank;
        }
      })
      .catch(() => {
        // Fallback drawing handles missing images gracefully
      });

    if (skinUrls && Object.keys(skinUrls).length > 0) {
      loadBattleSkinOverrides(skinUrls)
        .then((loaded) => {
          if (!this.disposed) {
            this.towerSkinSprites = loaded;
          }
        })
        .catch(() => {
          // Normal sprites stay in use if any skin image fails to load
        });
    }

    this.emitSnapshot();
    this.lastTs = performance.now();
    this.loop(this.lastTs);
  }

  private initPads() {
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
        s: p.kind === 'trail' ? this.nearestRoad(x, y).s : 0,
        def: null,
      };
    });
  }

  private initAtmosphere() {
    this.ambientMotes = Array.from({ length: 34 }, (_, i) => {
      const violet = i < 12;
      return {
        x: violet ? (0.08 + Math.random() * 0.24) * MAP_W : (0.24 + Math.random() * 0.56) * MAP_W,
        y: violet ? (0.14 + Math.random() * 0.30) * MAP_H : (0.12 + Math.random() * 0.78) * MAP_H,
        phase: Math.random() * Math.PI * 2,
        speed: 0.4 + Math.random() * 0.7,
        r: 2 + Math.random() * 2.6,
        violet,
      };
    });

    this.riverRipples = Array.from({ length: 18 }, (_, i) => ({
      s: i / 18,
      offset: (Math.random() - 0.5) * 34,
      speed: 0.055 + Math.random() * 0.035,
      len: 16 + Math.random() * 20,
    }));
  }

  private bindEvents() {
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointerleave', this.onPointerLeave);
    this.canvas.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('resize', this.handleResize);
  }

  private handleResize = () => {
    const rect = this.container.getBoundingClientRect();
    this.viewW = Math.max(320, rect.width || window.innerWidth);
    this.viewH = Math.max(240, rect.height || window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.viewW * dpr);
    this.canvas.height = Math.round(this.viewH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Fill entire battlefield stage seamlessly while keeping the playable corridor (u: 0.14..0.78, v: 0.14..0.88)
    // comfortably framed inside the viewport.
    const coverScale = Math.max(this.viewW / MAP_W, this.viewH / MAP_H);
    const safeFitScale = Math.min(this.viewW / (MAP_W * 0.88), this.viewH / (MAP_H * 0.94));
    this.mapScale = Math.min(coverScale, Math.max(Math.min(this.viewW / MAP_W, this.viewH / MAP_H), safeFitScale));
    this.mapOffX = (this.viewW - MAP_W * this.mapScale) * 0.5;
    this.mapOffY = (this.viewH - MAP_H * this.mapScale) * 0.5;
    if (this.loopFrozen && !this.disposed) {
      this.render();
    }
  };

  private screenToWorld(sx: number, sy: number): Vec2 {
    return {
      x: (sx - this.mapOffX) / this.mapScale,
      y: (sy - this.mapOffY) / this.mapScale,
    };
  }

  private worldToScreen(wx: number, wy: number): Vec2 {
    return {
      x: wx * this.mapScale + this.mapOffX,
      y: wy * this.mapScale + this.mapOffY,
    };
  }

  public setTutorialFreeze(val: boolean) {
    this.tutorialFreeze = val;
    this.emitSnapshot();
  }

  public getTutorialTargetRect(name: TutorialBattlefieldTarget): DOMRect | null {
    const canvasRect = this.canvas.getBoundingClientRect();
    if (canvasRect.width <= 0 || canvasRect.height <= 0) return null;

    const worldBoxToRect = (wx1: number, wy1: number, wx2: number, wy2: number): DOMRect => {
      const p1 = this.worldToScreen(wx1, wy1);
      const p2 = this.worldToScreen(wx2, wy2);
      const rawLeft = canvasRect.left + Math.min(p1.x, p2.x);
      const rawTop = canvasRect.top + Math.min(p1.y, p2.y);
      const rawRight = canvasRect.left + Math.max(p1.x, p2.x);
      const rawBottom = canvasRect.top + Math.max(p1.y, p2.y);
      const left = Math.max(canvasRect.left + 4, Math.min(canvasRect.right - 20, rawLeft));
      const top = Math.max(canvasRect.top + 4, Math.min(canvasRect.bottom - 20, rawTop));
      const right = Math.max(left + 16, Math.min(canvasRect.right - 4, rawRight));
      const bottom = Math.max(top + 16, Math.min(canvasRect.bottom - 4, rawBottom));
      return new DOMRect(left, top, right - left, bottom - top);
    };

    if (name === 'spawn') {
      return worldBoxToRect(
        this.riftPos.x - 108,
        this.riftPos.y - 92,
        this.riftPos.x + 150,
        this.riftPos.y + 82
      );
    }
    if (name === 'anchor') {
      return worldBoxToRect(
        this.campPos.x - 86,
        this.campPos.y - 118,
        this.campPos.x + 86,
        this.campPos.y + 20
      );
    }
    if (name === 'anchor-health') {
      return worldBoxToRect(
        this.campPos.x - 128,
        this.campPos.y + 20,
        this.campPos.x + 128,
        this.campPos.y + 68
      );
    }
    if (name === 'open-ground') {
      const cx = this.level.id === 'w1-l1' ? 0.435 * MAP_W : (this.pads.find((p) => p.kind === 'tower')?.x ?? 0.45 * MAP_W);
      const cy = this.level.id === 'w1-l1' ? 0.405 * MAP_H : (this.pads.find((p) => p.kind === 'tower')?.y ?? 0.4 * MAP_H);
      return worldBoxToRect(cx - 96, cy - 60, cx + 96, cy + 60);
    }
    if (name === 'trail') {
      const startS = Math.max(TRAIL_MIN_PROGRESS + 0.11, 0.36);
      const endS = 0.54;
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (let i = 0; i <= 12; i++) {
        const s = startS + ((endS - startS) * i) / 12;
        const pt = this.path.pointAt(s);
        if (pt.x < minX) minX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y > maxY) maxY = pt.y;
      }
      return worldBoxToRect(minX - 42, minY - 42, maxX + 42, maxY + 42);
    }
    if (name === 'placed-archer') {
      const def = this.defenders.find((d) => d.type === 'archer') || this.defenders[0];
      if (!def) return null;
      return worldBoxToRect(def.pad.x - 62, def.pad.y - 78, def.pad.x + 62, def.pad.y + 42);
    }
    return null;
  }

  private findPadAt(wx: number, wy: number): PadRuntime | null {
    let best: PadRuntime | null = null;
    let bestDist = 48;
    for (const pad of this.pads) {
      // Slightly generous vertical hit box for tall towers
      const cy = pad.def ? pad.y - 18 : pad.y;
      const d = Math.hypot(wx - pad.x, wy - cy);
      if (d < bestDist) {
        bestDist = d;
        best = pad;
      }
    }
    return best;
  }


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

      // Edge proximity check so tower bases never hang over lava or cliff edges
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

  private getDefenderCount(type: DefenderType): number {
    let count = 0;
    for (const def of this.defenders) {
      if (def.type === type) count += 1;
    }
    return count;
  }

  // S-148 (Claude): true while the student can still buy something: an upgrade, an open specialty, or a new
  // defender of this level that is under its field limit and has a free spot. Used only at 1,000+ crystals.
  private buyCheckKey = '';
  private buyCheckResult = true;
  public hasAnythingToBuy(): boolean {
    // The answer only changes when defenders are built, upgraded or sold, so the map scan runs once per change.
    const key = this.defenders.map((d) => `${d.pad.id}:${d.type}:${d.level}:${d.spec ?? ''}`).join('|');
    if (key === this.buyCheckKey) return this.buyCheckResult;
    this.buyCheckKey = key;
    this.buyCheckResult = this.computeAnythingToBuy();
    return this.buyCheckResult;
  }

  private computeAnythingToBuy(): boolean {
    for (const def of this.defenders) {
      if (def.level < 3) return true;
      if (!def.spec && (!specOpensLabel(this.level, def.type, 'a') || !specOpensLabel(this.level, def.type, 'b'))) {
        return true;
      }
    }
    for (const type of this.level.defenders) {
      const limit = DEFENDER_FIELD_LIMITS[type];
      if (limit !== undefined && this.getDefenderCount(type) >= limit) continue;
      if (this.hasFreeSpotFor(type)) return true;
    }
    return false;
  }

  private hasFreeSpotFor(type: DefenderType): boolean {
    const cfg = DEFENDERS[type];
    if (!this.level.freePlacement) {
      return this.pads.some((p) => !p.def && p.kind === cfg.kind);
    }
    for (let x = 20; x < MAP_W; x += 20) {
      for (let y = 20; y < MAP_H; y += 20) {
        if (this.evaluateFreePlacement(x, y, type).valid) return true;
      }
    }
    return false;
  }

  private getDefenderLimitToast(type: DefenderType): string | null {
    const limit = DEFENDER_FIELD_LIMITS[type];
    if (limit === undefined) return null;
    if (this.getDefenderCount(type) < limit) return null;
    if (type === 'golem') {
      return 'You can have 2 Stone Golems at a time. Sell one to move it.';
    }
    if (type === 'spike') {
      return 'You can have 2 Spike Pits at a time. Sell one to move it.';
    }
    if (type === 'rail') {
      return 'You can have 3 Rail Turrets at a time. Sell one to move it.';
    }
    return `You can have ${limit} ${DEFENDERS[type].name}s at a time. Sell one to move it.`;
  }

  private evaluateFreePlacement(
    wx: number,
    wy: number,
    type: DefenderType
  ): { x: number; y: number; s: number; valid: boolean; reason?: string; kind: 'tower' | 'trail' } {
    const cfg = DEFENDERS[type];
    // S-161: check against the nearest road (a level can have two).
    const nearest = cfg.kind === 'trail' ? this.laterPass(wx, wy, this.nearestRoad(wx, wy)) : this.nearestRoad(wx, wy);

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
      // S-237: no trail defender on a bridge (level.bridgePolys, same rule as the Balance Lab).
      if ((this.level.bridgePolys || []).some((bp) => this.isInsideNoBuildPoly(px, py, bp.points, 0))) {
        return { x: px, y: py, s: nearest.s, valid: false, reason: 'Not on a bridge', kind: 'trail' };
      }
      if (u < 0.36 && v > 0.81) {
        return { x: px, y: py, s: nearest.s, valid: false, reason: 'Keep HUD clear', kind: 'trail' };
      }
      if (this.riftsPos.some((rp) => Math.hypot(px - rp.x, py - rp.y) < 70)) {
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

    // Open-terrain ranged tower validation
    const u = wx / MAP_W;
    const v = wy / MAP_H;
    if (u < 0.045 || u > 0.945 || v < 0.095 || v > 0.905) {
      return { x: wx, y: wy, s: 0, valid: false, reason: 'Outside map', kind: 'tower' };
    }
    if ((u < 0.36 && v > 0.79) || (u < 0.24 && v < 0.12)) {
      return { x: wx, y: wy, s: 0, valid: false, reason: 'Keep HUD clear', kind: 'tower' };
    }
    {
      // S-205: deep water (level.waterPolys, same rule as the Balance Lab). Only a waterOnly tower (the Net Boat) stands in it, with
      // its whole base in the water; no other tower may stand in it or on its shore.
      const wp = this.level.waterPolys || [];
      if (cfg.waterOnly) {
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
    // S-189: every point of the tower's base must clear the road (src/game/buildGround.ts).
    const roadReason = towerRoadReason(this.level.id, wx, wy, (x, y) => this.nearestRoad(x, y).dist);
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
    if (this.riftsPos.some((rp) => Math.hypot(wx - rp.x, wy - rp.y) < 72)) {
      // S-527: the third road of Heart of the Rift starts in the pit.
      const inPit = Boolean(this.level.pitLight) && Math.hypot(wx - this.riftsPos[2].x, wy - this.riftsPos[2].y) < 72;
      return { x: wx, y: wy, s: 0, valid: false, reason: inPit ? 'No tower can stand on the pit' : 'Too close to Rift', kind: 'tower' };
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
          return {
            x: wx,
            y: wy,
            s: 0,
            valid: false,
            reason: z.label || 'Blocked terrain',
            kind: 'tower',
          };
        }
      }
    }
    if (this.level.noBuildPolys) {
      for (const poly of this.level.noBuildPolys) {
        if (this.isInsideNoBuildPoly(wx, wy, poly.points, 12)) {
          return {
            x: wx,
            y: wy,
            s: 0,
            valid: false,
            reason: poly.label || 'Blocked terrain',
            kind: 'tower',
          };
        }
      }
    }
    // S-189, S-190: the base must sit on open ground from the level's ground map (src/game/buildGround.ts).
    const groundReason = towerGroundReason(this.level.id, wx, wy, nearest.dist);
    if (groundReason) {
      return {
        x: wx,
        y: wy,
        s: 0,
        valid: false,
        reason: groundReason,
        kind: 'tower',
      };
    }
    for (const def of this.defenders) {
      if (Math.hypot(wx - def.pad.x, wy - def.pad.y) < 48) {
        return { x: wx, y: wy, s: 0, valid: false, reason: 'Space occupied', kind: 'tower' };
      }
    }
    return { x: wx, y: wy, s: 0, valid: true, kind: 'tower' };
  }

  private onPointerLeave = () => {
    this.pointerWorld = null;
    this.freePreview = null;
    this.hoverPad = null;
  };

  private onContextMenu = (ev: MouseEvent) => {
    if (this.buildSel || this.selectedDef) {
      ev.preventDefault();
      this.buildSel = null;
      this.selectedDef = null;
      this.freePreview = null;
      this.emitSnapshot();
    }
  };

  private onPointerMove = (ev: PointerEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    const pt = this.screenToWorld(ev.clientX - rect.left, ev.clientY - rect.top);
    this.pointerWorld = pt;
    this.hoverPad = this.findPadAt(pt.x, pt.y);

    if (this.level.freePlacement && this.buildSel) {
      this.freePreview = this.evaluateFreePlacement(pt.x, pt.y, this.buildSel);
      this.canvas.style.cursor = this.freePreview.valid ? 'crosshair' : 'not-allowed';
      return;
    }

    this.freePreview = null;
    if (
      this.buildSel &&
      this.hoverPad &&
      !this.hoverPad.def &&
      DEFENDERS[this.buildSel].kind === 'trail' &&
      this.hoverPad.kind === 'trail' &&
      this.hoverPad.s < TRAIL_MIN_PROGRESS
    ) {
      this.canvas.style.cursor = 'not-allowed';
      return;
    }
    this.canvas.style.cursor = this.hoverPad ? 'pointer' : 'default';
  };

  private onPointerDown = (ev: PointerEvent) => {
    if (
      ev.button !== 0 ||
      this.phase === 'done' ||
      this.phase === 'milestone' ||
      this.phase === 'victory'
    ) {
      return;
    }
    const rect = this.canvas.getBoundingClientRect();
    const pt = this.screenToWorld(ev.clientX - rect.left, ev.clientY - rect.top);
    const pad = this.findPadAt(pt.x, pt.y);

    // Free Placement flow (World 3 open terrain)
    if (this.level.freePlacement) {
      if (pad && pad.def && !this.buildSel) {
        this.selectedDef = this.selectedDef === pad.def ? null : pad.def;
        sound.sfx('tap');
        this.emitSnapshot();
        return;
      }

      if (this.buildSel) {
        const cfg = DEFENDERS[this.buildSel];
        const limitMsg = this.getDefenderLimitToast(this.buildSel);
        if (limitMsg) {
          this.buildSel = null;
          this.freePreview = null;
          this.callbacks.onToast(limitMsg);
          sound.sfx('soft');
          this.emitSnapshot();
          return;
        }
        const check = this.evaluateFreePlacement(pt.x, pt.y, this.buildSel);
        this.freePreview = check;
        if (!check.valid) {
          this.callbacks.onToast(
            cfg.kind === 'trail' && check.reason === 'Too close to Rift'
              ? 'Too close to the Rift. Place it farther down the trail.'
              : check.reason === 'Place on trail'
              ? `${cfg.name} snaps right onto the trail.`
              : `${check.reason || 'Cannot build here'}. Try another spot.`
          );
          sound.sfx('soft');
          return;
        }
        if (this.crystals < cfg.cost) {
          this.callbacks.onToast(`Need ${cfg.cost} crystals for ${cfg.name}. Forge words to earn more.`);
          sound.sfx('soft');
          return;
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
        this.freePreview = null;
        this.placeDefender(dynPad, this.buildSel);
        return;
      }

      if (this.selectedDef) {
        this.selectedDef = null;
        this.emitSnapshot();
      }
      return;
    }

    if (!pad) {
      if (this.selectedDef || this.buildSel) {
        this.selectedDef = null;
        this.buildSel = null;
        this.emitSnapshot();
      }
      return;
    }

    if (pad.def) {
      this.buildSel = null;
      this.selectedDef = this.selectedDef === pad.def ? null : pad.def;
      sound.sfx('tap');
      this.emitSnapshot();
      return;
    }

    if (this.buildSel) {
      const cfg = DEFENDERS[this.buildSel];
      const limitMsg = this.getDefenderLimitToast(this.buildSel);
      if (limitMsg) {
        this.buildSel = null;
        this.callbacks.onToast(limitMsg);
        sound.sfx('soft');
        this.emitSnapshot();
        return;
      }
      if (cfg.kind !== pad.kind) {
        this.callbacks.onToast(
          cfg.kind === 'tower'
            ? `${cfg.name} goes on a stone pad beside the trail.`
            : `${cfg.name} goes right on a glowing trail spot.`
        );
        sound.sfx('soft');
        return;
      }
      if (cfg.kind === 'trail' && pad.s < TRAIL_MIN_PROGRESS) {
        this.callbacks.onToast('Too close to the Rift. Place it farther down the trail.');
        sound.sfx('soft');
        return;
      }
      if (this.crystals < cfg.cost) {
        this.callbacks.onToast(`Need ${cfg.cost} crystals for ${cfg.name}. Forge words to earn more.`);
        sound.sfx('soft');
        return;
      }
      this.placeDefender(pad, this.buildSel);
    } else {
      const towerHint = this.level.defenders.includes('rail')
        ? 'Pick Archer, Frost, Ember, Tesla, or Rail Turret below to build on this stone pad.'
        : this.level.defenders.includes('tesla')
        ? 'Pick Archer, Frost, Ember Cannon, or Tesla Spire below to build on this stone pad.'
        : this.level.defenders.includes('ember')
        ? 'Pick Archer Tower, Frost Totem, or Ember Cannon below to build on this stone pad.'
        : 'Pick Archer Tower or Frost Totem below to build on this stone pad.';
      this.callbacks.onToast(
        pad.kind === 'tower'
          ? towerHint
          : 'Pick Spike Pit or Stone Golem below to place on this trail spot.'
      );
      sound.sfx('tap');
    }
  };

  // --- Public API (matches BattleEngine interface in App.tsx) ---

  public selectBuild(type: DefenderType | null) {
    if (this.phase === 'done' || this.phase === 'milestone' || this.phase === 'victory') return;
    this.selectedDef = null;
    if (type && this.buildSel !== type) {
      const limitMsg = this.getDefenderLimitToast(type);
      if (limitMsg) {
        this.buildSel = null;
        this.freePreview = null;
        sound.sfx('soft');
        this.callbacks.onToast(limitMsg);
        this.emitSnapshot();
        return;
      }
    }
    this.buildSel = this.buildSel === type ? null : type;
    if (this.buildSel) {
      const cfg = DEFENDERS[this.buildSel];
      sound.sfx('tap');
      if (this.level.freePlacement) {
        this.freePreview = this.pointerWorld
          ? this.evaluateFreePlacement(this.pointerWorld.x, this.pointerWorld.y, this.buildSel)
          : null;
        this.callbacks.onToast(
          cfg.kind === 'tower'
            ? `${cfg.name} (${cfg.cost} crystals): click any open ground beside the trail to place.`
            : `${cfg.name} (${cfg.cost} crystals): click anywhere along the glowing trail to place.`
        );
      } else {
        this.callbacks.onToast(
          `${cfg.name} (${cfg.cost} crystals): tap a glowing ${cfg.kind === 'tower' ? 'stone pad' : 'trail spot'}.`
        );
      }
    } else {
      this.freePreview = null;
    }
    this.emitSnapshot();
  }

  public clearSelection() {
    this.buildSel = null;
    this.selectedDef = null;
    this.freePreview = null;
    this.emitSnapshot();
  }

  public setPaused(val: boolean) {
    this.paused = val;
    this.emitSnapshot();
  }

  public setExternalHold(val: boolean) {
    this.externalHold = val;
  }

  // S-540: true while a card, a window or the pause button holds the battle.
  public isHeld(): boolean {
    return this.externalHold || this.paused || this.tutorialFreeze;
  }

  public setSpeed(val: number, silent = false) {
    this.speed = val === 0.5 ? 0.5 : val === 2 ? 2 : 1;
    if (!silent) sound.sfx('tap');
    this.emitSnapshot();
  }

  public setFocusMode(val: boolean) {
    this.focusMode = val;
  }

  public setReducedMotion(val: boolean) {
    this.reducedMotion = val;
  }

  // S-351: ask the browser for the reduced-motion setting once. The answer object stays up to date by itself.
  private calmMotionQuery: MediaQueryList | null =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

  private isCalmMotion(): boolean {
    return this.focusMode || this.reducedMotion || Boolean(this.calmMotionQuery?.matches);
  }

  private getWordsPerWave(): number {
    return getWordsBetweenWaves(this.level.waveEvery, this.difficulty, this.difficultyDials);
  }

  private syncWordsUntilWave() {
    const target = this.getWordsPerWave();
    if (this.phase === 'wave') {
      this.wordsBankedInWave = Math.min(this.wordsBankedInWave, target);
      this.wordsUntilWave = Math.max(0, target - this.wordsBankedInWave);
    } else if (this.phase === 'build' || this.phase === 'between') {
      if (this.autoWaveTimer > 0) {
        this.wordsUntilWave = 0;
      } else {
        this.wordsUntilWave = Math.max(1, target - this.wordsForgedInWait);
      }
    }
  }

  public setDifficulty(diff: DifficultyId) {
    if (this.difficulty === diff) return;
    this.difficulty = diff;
    this.syncWordsUntilWave();
    this.emitSnapshot();
  }

  public setDifficultyDials(dials: DifficultyDials) {
    this.difficultyDials = dials;
    this.syncWordsUntilWave();
    this.emitSnapshot();
  }

  public setLocksReady(val: boolean, clearedPatterns?: string[]) {
    this.locksReady = val;
    if (!val) {
      if (clearedPatterns && clearedPatterns.length > 0) {
        for (const p of clearedPatterns) this.rewardedLocks.delete(p);
      } else {
        this.rewardedLocks.clear();
      }
    }
    this.emitSnapshot();
  }

  public acceptVictoryAndFinish() {
    if (!this.bankedWin || this.phase === 'done') return;
    this.finishBattle(true, false);
  }

  public startBonusSurge() {
    if (this.phase !== 'milestone' || this.level.bonusSurgeWaves <= 0) return;
    this.bonusActive = true;
    this.bonusWave = 0;
    this.bonusWavesCleared = 0;
    this.finalWave = false;
    this.phase = 'between';
    this.wordsForgedInWait = 0;
    this.wordsBankedInWave = 0;
    this.autoWaveTimer = 0;
    this.wordsUntilWave = this.getWordsPerWave();
    sound.sfx('power');
    sound.setMusic('calm');
    this.callbacks.onToast(
      `Bonus Surge active! Upgrade your towers or press Send for Bonus Wave 1 of ${this.level.bonusSurgeWaves}.`
    );
    this.emitSnapshot();
    this.resumeLoop();
  }

  public setCameraPreset(preset: CameraPreset) {
    this.cameraPreset = preset;
    this.emitSnapshot();
  }

  public grantCrystals(amount: number) {
    this.crystals += amount;
    this.spawnFloatingText(this.campPos.x, this.campPos.y - 45, `+${amount}`, '#38e0ff', 1.15);
    this.emitSnapshot();
  }

  public triggerLockSealBonus(
    newlyLocked: Array<{ vowel: string; label: string }>,
    allLocksDone: boolean
  ): number {
    const fresh = newlyLocked.filter((lk) => !this.rewardedLocks.has(lk.vowel));
    if (fresh.length === 0) return 0;

    for (const lk of fresh) {
      this.rewardedLocks.add(lk.vowel);
    }

    // S-163: World 4 rule. Reading pay (and the lock bonus) rises 15% a world from World 4.
    const bonusAmount = fresh.length * Math.round(FORGE_CONFIG.lockBonus * readingPayScale(this.level));
    this.crystals += bonusAmount;
    this.shards += bonusAmount;
    this.wardenCastTimer = Math.max(this.wardenCastTimer, 0.85);
    this.shakeTimer = Math.max(this.shakeTimer, 0.25);
    this.shakeStrength = Math.max(this.shakeStrength, 5);

    this.rings.push({
      x: this.campPos.x,
      y: this.campPos.y,
      r0: 22,
      r1: 380,
      color: '#fbbf24',
      lineWidth: 7,
      age: 0,
      life: 0.65,
      fillAlpha: 0.14,
    });
    this.rings.push({
      x: this.campPos.x,
      y: this.campPos.y,
      r0: 14,
      r1: 270,
      color: '#38e0ff',
      lineWidth: 5,
      age: 0,
      life: 0.55,
    });
    this.spawnBurst(this.campPos.x, this.campPos.y, '#fbbf24', 22);
    this.spawnBurst(this.campPos.x, this.campPos.y, '#38e0ff', 14);

    const floatLabel =
      fresh.length === 1
        ? `${fresh[0].label.toUpperCase()} LOCKED! +${bonusAmount}`
        : `${fresh.length} LOCKS SEALED! +${bonusAmount}`;
    this.spawnFloatingText(this.campPos.x, this.campPos.y - 82, floatLabel, '#fbbf24', 1.4);
    sound.sfx('power');

    const lockNames = fresh.map((lk) => lk.label).join(' & ');
    if (allLocksDone && !this.bonusActive && !this.bankedWin) {
      const wavesLeft = this.level.minWaves - this.wave - 1;
      const tail =
        wavesLeft <= 0
          ? 'The next wave is the Final Wave.'
          : wavesLeft === 1
          ? 'Clear 1 more wave to unlock the Final Wave.'
          : `Clear ${wavesLeft} more waves to reach the Final Wave.`;
      this.callbacks.onToast(
        `${lockNames} Lock Sealed (+${bonusAmount} bonus crystals)! All Rift Locks filled. ${tail}`
      );
    } else {
      this.callbacks.onToast(
        `${lockNames} Lock Sealed! +${bonusAmount} bonus crystals awarded.`
      );
    }

    this.emitSnapshot();
    return bonusAmount;
  }

  public triggerPlacementTierClear(
    tierLabel: string,
    openedLabel: string,
    bonusCrystals: number
  ) {
    this.crystals += bonusCrystals;
    this.shards += bonusCrystals;
    this.wardenCastTimer = Math.max(this.wardenCastTimer, 0.85);
    this.shakeTimer = Math.max(this.shakeTimer, 0.22);
    this.shakeStrength = Math.max(this.shakeStrength, 4.5);

    this.rings.push({
      x: this.campPos.x,
      y: this.campPos.y,
      r0: 22,
      r1: 360,
      color: '#fbbf24',
      lineWidth: 7,
      age: 0,
      life: 0.65,
      fillAlpha: 0.14,
    });
    this.rings.push({
      x: this.campPos.x,
      y: this.campPos.y,
      r0: 14,
      r1: 260,
      color: '#34d399',
      lineWidth: 5,
      age: 0,
      life: 0.55,
    });
    this.spawnBurst(this.campPos.x, this.campPos.y, '#fbbf24', 20);
    this.spawnBurst(this.campPos.x, this.campPos.y, '#34d399', 14);
    this.spawnFloatingText(
      this.campPos.x,
      this.campPos.y - 82,
      `${tierLabel.toUpperCase()} CLEARED! +${bonusCrystals}`,
      '#34d399',
      1.35
    );
    sound.sfx('power');
    this.callbacks.onToast(
      `${tierLabel} cleared (+${bonusCrystals} crystals)! ${openedLabel} opened!`
    );
    this.emitSnapshot();
  }

  /** S-449: words left before the next wave starts (0 during a wave). */
  public wordsLeft(): number {
    return this.phase === 'build' || this.phase === 'between' ? this.wordsUntilWave : 0;
  }

  public onWordRead(
    allLocksDone: boolean,
    newlyLocked: Array<{ vowel: string; label: string }> = []
  ) {
    const justCompletedLocks = !this.locksReady && allLocksDone;
    this.locksReady = allLocksDone;
    for (const id of ['rally', 'meteor', 'freeze'] as HeroPowerId[]) {
      const max = HERO_POWERS[id].charge;
      if (this.powers[id] < max) {
        this.powers[id] = Math.min(max, this.powers[id] + 1);
      }
    }

    const awardedLockBonus = this.triggerLockSealBonus(newlyLocked, allLocksDone);

    if (
      justCompletedLocks &&
      awardedLockBonus === 0 &&
      !this.bonusActive &&
      !this.bankedWin &&
      !this.level.isPlacement
    ) {
      const wavesLeft = this.level.minWaves - this.wave - 1;
      const tail =
        wavesLeft <= 0
          ? 'The next wave is the Final Wave.'
          : wavesLeft === 1
          ? 'Clear 1 more wave to unlock the Final Wave.'
          : `Clear ${wavesLeft} more waves to reach the Final Wave.`;
      this.callbacks.onToast(`All Rift Locks filled! ${tail}`);
    }

    if (this.phase === 'build' || this.phase === 'between') {
      if (this.autoWaveTimer <= 0) {
        if (this.tutorialFreeze) {
          this.wordsUntilWave = Math.max(1, this.wordsUntilWave - 1);
        } else {
          this.wordsForgedInWait += 1;
          this.wordsUntilWave = Math.max(0, this.wordsUntilWave - 1);
          if (this.wordsUntilWave === 0) {
            this.startNextWave();
          } else if (this.wordsUntilWave === 1) {
            const nextIsFinal =
              !this.bonusActive && this.locksReady && this.wave + 1 >= this.level.minWaves;
            const warnMsg =
              this.defenders.length === 0
                ? 'Last word before Wave 1! Place defenders now before you guess.'
                : this.bonusActive
                ? `Last word before Bonus Wave ${this.bonusWave + 1}! Build or upgrade towers before you guess.`
                : nextIsFinal
                ? 'Last word before the Final Wave! Build or upgrade towers before you guess.'
                : `Last word before Wave ${this.wave + 1}! Build or upgrade defenders before you guess.`;
            this.callbacks.onToast(warnMsg);
          }
        }
      }
    } else if (this.phase === 'wave') {
      const target = this.getWordsPerWave();
      if (this.wordsBankedInWave < target) {
        this.wordsBankedInWave += 1;
      }
      this.wordsUntilWave = Math.max(0, target - this.wordsBankedInWave);
    }
    this.emitSnapshot();
  }

  public onSimulatedRound(
    wordCount: number,
    allLocksDone: boolean,
    newlyLocked: Array<{ vowel: string; label: string }> = []
  ) {
    const justCompletedLocks = !this.locksReady && allLocksDone;
    this.locksReady = allLocksDone;
    for (const id of ['rally', 'meteor', 'freeze'] as HeroPowerId[]) {
      const max = HERO_POWERS[id].charge;
      if (this.powers[id] < max) {
        this.powers[id] = Math.min(max, this.powers[id] + wordCount);
      }
    }

    const awardedLockBonus = this.triggerLockSealBonus(newlyLocked, allLocksDone);

    if (
      justCompletedLocks &&
      awardedLockBonus === 0 &&
      !this.bonusActive &&
      !this.bankedWin &&
      !this.level.isPlacement
    ) {
      const wavesLeft = this.level.minWaves - this.wave - 1;
      const tail =
        wavesLeft <= 0
          ? 'The next wave is the Final Wave.'
          : wavesLeft === 1
          ? 'Clear 1 more wave to unlock the Final Wave.'
          : `Clear ${wavesLeft} more waves to reach the Final Wave.`;
      this.callbacks.onToast(`All Rift Locks filled! ${tail}`);
    }

    if (this.phase === 'wave') {
      const target = this.getWordsPerWave();
      this.wordsBankedInWave = Math.min(target, this.wordsBankedInWave + wordCount);
      this.wordsUntilWave = Math.max(0, target - this.wordsBankedInWave);
    }

    this.emitSnapshot();
  }

  // S-153: true while the Rift Seal waits to be read (locks full, all planned waves but the last done, calm moment).
  private sealWaiting(): boolean {
    return riftSealDue(
      this.level,
      { phase: this.phase, wave: this.wave, locksReady: this.locksReady, bonusActive: this.bonusActive },
      this.sealDone
    );
  }

  /**
   * S-153: call when the student finishes the Rift Seal (read aloud or the tap path). Pay the crystals with
   * grantCrystals; this only opens the way to the Final Wave. If the words for the next wave are already read,
   * the Final Wave starts in 3 seconds, like any wave whose words are banked.
   */
  public completeRiftSeal() {
    if (this.sealDone) return;
    this.sealDone = true;
    if ((this.phase === 'build' || this.phase === 'between') && this.wordsUntilWave === 0 && !this.tutorialFreeze) {
      this.autoWaveTimer = 3;
      this.callbacks.onToast('Rift Seal read! The Final Wave starts in 3 seconds.');
    } else {
      this.callbacks.onToast('Rift Seal read! The next wave is the Final Wave.');
    }
    this.emitSnapshot();
  }

  public callWave() {
    if (this.phase === 'victory' || this.phase === 'milestone' || this.phase === 'done') return;
    if (this.sealWaiting()) {
      this.callbacks.onToast('Read the Rift Seal to bring the Final Wave.');
      return;
    }
    if (this.tutorialFreeze) {
      this.tutorialFreeze = false;
    }
    if (this.phase === 'build' || this.phase === 'between') {
      this.startNextWave();
    }
  }

  public triggerMegaBlast() {
    this.wardenCastTimer = 1.2;
    this.shakeTimer = 0.45;
    this.shakeStrength = 10;
    this.rings.push({
      x: this.campPos.x,
      y: this.campPos.y,
      r0: 30,
      r1: 1150,
      color: '#38e0ff',
      lineWidth: 10,
      age: 0,
      life: 0.78,
      fillAlpha: 0.18,
    });
    this.rings.push({
      x: this.campPos.x,
      y: this.campPos.y,
      r0: 16,
      r1: 900,
      color: '#fbbf24',
      lineWidth: 6,
      age: 0,
      life: 0.65,
    });
    this.spawnExplosion(this.campPos.x, this.campPos.y - 12, 130, 'plasma', { shake: 11, crater: false });
    this.spawnBurst(this.campPos.x, this.campPos.y, '#38e0ff', 28);
    this.spawnFloatingText(this.campPos.x, this.campPos.y - 75, 'MEGA FORGE!', '#fbbf24', 1.45);

    for (const cr of this.creatures) {
      if (!cr.alive) continue;
      this.spawnBurst(cr.x, cr.y - 16, '#fbbf24', 8);
      this.damageCreature(cr, FORGE_CONFIG.megaBlast, {
        armorPierce: true,
        damageType: 'true',
        source: 'megaForge',
      });
    }
    sound.sfx('mega');
    this.emitSnapshot();
  }

  public castHeroPower(id: HeroPowerId) {
    const cfg = HERO_POWERS[id];
    if (
      this.powers[id] < cfg.charge ||
      this.phase === 'done' ||
      this.phase === 'milestone' ||
      this.phase === 'victory'
    ) {
      return;
    }

    this.powers[id] = 0;
    this.powersUsed += 1;
    this.wardenCastTimer = 1.0;

    if (id === 'rally') {
      this.rallyTimer = cfg.time || 10;
      sound.sfx('power');
      for (const def of this.defenders) {
        this.rings.push({
          x: def.pad.x,
          y: def.pad.y,
          r0: 14,
          r1: 88,
          color: '#fbbf24',
          lineWidth: 5,
          age: 0,
          life: 0.65,
        });
        this.spawnBurst(def.pad.x, def.pad.y - 16, '#fbbf24', 10);
      }
      this.spawnFloatingText(this.wardenPos.x, this.wardenPos.y - 72, 'RALLY!', '#fbbf24', 1.3);
      this.callbacks.onToast('Rally active! Defenders strike faster.', 'hero.rally');
    } else if (id === 'meteor') {
      const alive = this.creatures.filter((c) => c.alive);
      let targetPos: Vec2 = this.path.pointAt(0.42);
      if (alive.length > 0) {
        let best = alive[0];
        let bestCount = -1;
        for (const c of alive) {
          const cnt = alive.filter((o) => Math.hypot(o.x - c.x, o.y - c.y) < 150).length;
          if (cnt > bestCount) {
            bestCount = cnt;
            best = c;
          }
        }
        targetPos = { x: best.x, y: best.y };
      }

      this.meteors.push({
        sx: targetPos.x + 260,
        sy: targetPos.y - 480,
        tx: targetPos.x,
        ty: targetPos.y,
        age: 0,
        life: 0.44,
        impacted: false,
      });
      sound.sfx('meteorLaunch');
      this.callbacks.onToast('Meteor strike incoming!', 'hero.meteor');
    } else if (id === 'freeze') {
      this.freezeTimer = cfg.time || 5;
      sound.sfx('frost');
      this.rings.push({
        x: this.riftPos.x + 280,
        y: this.riftPos.y + 160,
        r0: 20,
        r1: 960,
        color: '#7dd3fc',
        lineWidth: 8,
        age: 0,
        life: 0.72,
        fillAlpha: 0.16,
      });
      for (const cr of this.creatures) {
        if (!cr.alive || CREATURES[cr.type].frostproof) continue;
        cr.freezeTimer = Math.max(cr.freezeTimer, this.freezeTimer);
        cr.shockStunned = false;
        this.spawnBurst(cr.x, cr.y - 12, '#7dd3fc', 8);
      }
      this.spawnFloatingText(this.wardenPos.x, this.wardenPos.y - 72, 'TIME FREEZE!', '#7dd3fc', 1.3);
      this.callbacks.onToast('Time Freeze! Every creature is frozen solid.', 'hero.freeze');
    }

    this.emitSnapshot();
  }

  public upgradeSelected(specChoice?: 'a' | 'b') {
    if (this.phase === 'done' || this.phase === 'milestone' || this.phase === 'victory') return;
    const def = this.selectedDef;
    if (!def) return;
    const cfg = DEFENDERS[def.type];

    if (def.level < 3) {
      const cost = cfg.up[def.level - 1];
      if (this.crystals < cost) {
        this.callbacks.onToast(`Need ${cost} crystals to upgrade.`);
        sound.sfx('soft');
        return;
      }
      this.crystals -= cost;
      def.spent += cost;
      def.level += 1;
      this.upgradedCount += 1;
      const st = this.getDefenderStats(def);
      if (st.hp) {
        def.maxHp = st.hp;
        def.hp = st.hp;
      }
      this.rings.push({
        x: def.pad.x,
        y: def.pad.y,
        r0: 12,
        r1: 72,
        color: '#fbbf24',
        lineWidth: 4,
        age: 0,
        life: 0.55,
      });
      this.spawnBurst(def.pad.x, def.pad.y - 18, '#fbbf24', 14);
      this.spawnFloatingText(def.pad.x, def.pad.y - 60, `LV ${def.level}!`, '#fbbf24', 1.1);
      sound.sfx('select');
      this.callbacks.onToast(`${cfg.name} upgraded to Level ${def.level}!`);
    } else if (!def.spec && specChoice) {
      const sp = cfg.spec[specChoice];
      // S-144 reward rule: a locked specialty (for example Storm Flak in World 3) cannot be bought here.
      const opens = specOpensLabel(this.level, def.type, specChoice);
      if (opens) {
        this.callbacks.onToast(`${sp.name}: ${opens}.`);
        sound.sfx('soft');
        return;
      }
      if (this.crystals < sp.cost) {
        this.callbacks.onToast(`Need ${sp.cost} crystals for ${sp.name}.`);
        sound.sfx('soft');
        return;
      }
      this.crystals -= sp.cost;
      def.spent += sp.cost;
      def.spec = specChoice;
      const st = this.getDefenderStats(def);
      if (st.hp) {
        def.maxHp = st.hp;
        def.hp = st.hp;
      }
      this.rings.push({
        x: def.pad.x,
        y: def.pad.y,
        r0: 16,
        r1: 92,
        color: '#c084fc',
        lineWidth: 5,
        age: 0,
        life: 0.65,
      });
      this.spawnBurst(def.pad.x, def.pad.y - 20, '#c084fc', 18);
      this.spawnFloatingText(def.pad.x, def.pad.y - 64, sp.name.toUpperCase(), '#e879f9', 1.15);
      sound.sfx('power');
      this.callbacks.onToast(`${cfg.name} specialized into ${sp.name}!`);
    }

    this.emitSnapshot();
  }

  public setSelectedTargetMode(mode: TargetPriority) {
    const def = this.selectedDef;
    if (!def || def.targetMode === mode) return;
    def.targetMode = mode;
    if (def.beamTargetId) {
      def.beamTargetId = null;
      def.beamStacks = 0;
    }
    sound.sfx('tap');
    const label = mode === 'first' ? 'FIRST' : mode === 'last' ? 'LAST' : 'STRONG';
    this.spawnFloatingText(def.pad.x, def.pad.y - 62, `TARGET: ${label}`, '#67e8f9', 0.92);
    this.emitSnapshot();
  }

  public sellSelected() {
    if (this.phase === 'done' || this.phase === 'milestone' || this.phase === 'victory') return;
    const def = this.selectedDef;
    if (!def) return;
    const refund = Math.round(def.spent * 0.7);
    this.crystals += refund;
    for (const cr of def.holding) {
      cr.heldBy = null;
    }
    def.pad.def = null;
    if (this.level.freePlacement) {
      this.pads = this.pads.filter((p) => p !== def.pad);
    }
    this.defenders = this.defenders.filter((d) => d !== def);
    this.selectedDef = null;
    this.spawnBurst(def.pad.x, def.pad.y - 12, '#38e0ff', 10);
    this.spawnFloatingText(def.pad.x, def.pad.y - 36, `+${refund}`, '#38e0ff', 1.05);
    sound.sfx('tap');
    this.callbacks.onToast(`Defender sold for +${refund} crystals.`);
    this.emitSnapshot();
  }

  // --- Core Combat Simulation ---

  private getDefenderStats(def: DefenderRuntime): DefenderLevelStats {
    const cfg = DEFENDERS[def.type];
    if (def.spec) {
      return { ...cfg.spec[def.spec].stats };
    }
    return { ...cfg.levels[Math.min(def.level - 1, cfg.levels.length - 1)] };
  }

  // S-134 camo rule. Detection rings of every Sentinel Lens on the map (a Lens ring = its current attack range).
  private getLensRings(): LensRing[] {
    const rings: LensRing[] = [];
    for (const d of this.defenders) {
      if (!DEFENDERS[d.type].detects) continue;
      rings.push({ x: d.pad.x, y: d.pad.y, r: (this.getDefenderStats(d).range || 8) * this.RANGE_UNIT_PX });
    }
    return rings;
  }

  // Use this at EVERY place a defender picks a target. Area effects (splash, auras, pools, trail defenders) do not call it.
  // S-420: the tower whose turn it is, or null outside the tower loop. A tower that cannot hurt a creature of sand skips it.
  private aimingDef: DefenderRuntime | null = null;

  // S-437: is this creature sand right now? Always for a Sand Wraith or a Vault Drake; for a few seconds for the Vault Keeper.
  private isSand(cr: CreatureRuntime): boolean {
    return Boolean(CREATURES[cr.type].phase) || (cr.sandT || 0) > 0;
  }

  private canTarget(cr: CreatureRuntime): boolean {
    if (this.aimingDef && phaseStops({ phase: this.isSand(cr) }, DEFENDERS[this.aimingDef.type]?.damageType, (cr.solidT || 0) > 0)) return false;
    // S-437: the Phase Sniper sees hidden creatures by itself. It lights no ring, so other towers still need one.
    if (this.aimingDef && DEFENDERS[this.aimingDef.type]?.seesHidden) return true;
    // S-204: on Easy a Pirate Wraith is plainly visible and shootable (camoEasyVisible).
    const cd = CREATURES[cr.type];
    return isTargetable(cd.camo && !(cd.camoEasyVisible && this.difficulty === 'easy'), cr.x, cr.y, this.lensRings);
  }

  // S-152: is this creature in the air right now? Use this at EVERY place that asks whether a creature flies
  // (aim, splash, traps, golems), never CREATURES[type].flying, so a creature that lands is treated as landed.
  // S-152B: the Frostfang Wyrm is on the ground during a swoop and after its wing is torn.
  // S-163: the level's world number (World 4 rules switch on from 4).
  private worldNum(): number {
    return Number(String(this.level.worldId).replace('w', '')) || 1;
  }

  private isFlying(cr: CreatureRuntime): boolean {
    return !!CREATURES[cr.type].flying && !cr.landed && !((cr.swoopTimer || 0) > 0);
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
        const aCfg = CREATURES[a.type];
        const bCfg = CREATURES[b.type];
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

  private placeDefender(pad: PadRuntime, type: DefenderType) {
    const cfg = DEFENDERS[type];
    const limitMsg = this.getDefenderLimitToast(type);
    if (limitMsg) {
      this.buildSel = null;
      this.freePreview = null;
      sound.sfx('soft');
      this.callbacks.onToast(limitMsg);
      this.emitSnapshot();
      return;
    }
    if (cfg.kind === 'trail' && pad.s < TRAIL_MIN_PROGRESS) {
      sound.sfx('soft');
      this.callbacks.onToast('Too close to the Rift. Place it farther down the trail.');
      return;
    }
    this.crystals -= cfg.cost;
    const baseStats = cfg.levels[0];
    const def: DefenderRuntime = {
      id: `def-${this.idCounter++}`,
      type,
      pad,
      level: 1,
      spec: null,
      targetMode: startTargetMode(type),
      spent: cfg.cost,
      cd: 0,
      freezeCd: 4,
      hp: baseStats.hp || 0,
      maxHp: baseStats.hp || 0,
      downTimer: 0,
      holding: [],
      recoil: 0.35,
      facingLeft: false,
      pulsePhase: Math.random() * Math.PI * 2,
      kills: 0,
      supportCount: 0,
    };
    pad.def = def;
    this.defenders.push(def);
    this.buildSel = null;
    this.selectedDef = null;

    this.rings.push({
      x: pad.x,
      y: pad.y,
      r0: 10,
      r1: 62,
      color: '#38e0ff',
      lineWidth: 4,
      age: 0,
      life: 0.45,
    });
    this.spawnBurst(pad.x, pad.y - 12, '#38e0ff', 14);
    sound.sfx('build');
    this.callbacks.onToast(`${cfg.name} built!`);
    this.emitSnapshot();
  }

  private startNextWave() {
    // S-153: no wave starts while the Rift Seal waits to be read.
    if (this.sealWaiting()) {
      this.autoWaveTimer = 0;
      this.emitSnapshot();
      return;
    }
    this.wave += 1;
    this.waveKillCrystals = 0;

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
      // Next wave becomes the Final Wave once all locks are filled (with minWaves floor)
      this.finalWave = this.locksReady && this.wave >= this.level.minWaves;
      hpScale = (waveDef.hp || 1) * extraScale * (this.finalWave ? this.level.finalBoost : 1);
      waveCountMult = extraWaves > 0 ? 1 + extraWaves * this.level.endless.countStep : 1;
    }

    this.phase = 'wave';
    this.waveClock = 0;
    this.spawnQueue = [];
    this.wordsBankedInWave = 0;
    this.autoWaveTimer = 0;
    this.wordsUntilWave = this.getWordsPerWave();

    const diffCfg = DIFFICULTIES[this.difficulty] || DIFFICULTIES.normal;
    const dial = this.difficultyDials[this.difficulty] || DEFAULT_DIFFICULTY_DIAL_ROW;
    const levelCount = this.level.countScale?.[this.difficulty] ?? 1;

    let t = 0.6;
    for (const grp of waveDef.groups) {
      // S-152B: a finalOnly group (the Frostfang Wyrm) comes only in the Final Wave.
      if (grp.finalOnly && !this.finalWave) continue;
      const startAt = grp.delay !== undefined ? Math.max(0.6, grp.delay) : t;
      let cursor = startAt;
      const isBoss = Boolean(CREATURES[grp.type]?.isBoss);
      const baseCount = waveCountMult > 1 ? Math.round(grp.count * waveCountMult) : grp.count;
      const count = isBoss
        ? baseCount
        : Math.max(1, Math.round((baseCount * diffCfg.countMult * levelCount * dial.countPct) / 100));
      for (let i = 0; i < count; i++) {
        // S-161: the group's road. 'both' alternates 0, 1, 0, 1 ... A road the level does not have falls back to 0.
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
    // S-161: a rift that sends its first creature this wave opens now (flash), and its warning line plays about
    // 4 seconds in, after the wave call.
    for (let k = 1; k < this.paths.length; k++) {
      if (!this.riftOpened[k] && this.spawnQueue.some((tk) => tk.path === k)) {
        this.riftOpened[k] = true;
        if (this.level.riftsTakeTurns) continue; // S-527: the glow and the label say which rift is open
        this.flashRift(k);
        this.riftOpenLineAt = 4.0;
      }
    }

    // S-527: with rifts that take turns the ring opens at each rift that sends creatures in this wave.
    for (const rp of this.level.riftsTakeTurns ? this.riftsPos.filter((_r, k) => k < 2 && this.spawnQueue.some((tk) => tk.path === k)) : [this.riftPos])
      this.rings.push({
        x: rp.x,
        y: rp.y,
        r0: 18,
        r1: 150,
        color: this.bonusActive ? '#38e0ff' : '#e879f9',
        lineWidth: 5,
        age: 0,
        life: 0.75,
      });

    sound.setMusic('battle');
    sound.sfx('waveStart');
    if (this.bonusActive) {
      this.callbacks.onToast(
        `Bonus Wave ${this.bonusWave} of ${this.level.bonusSurgeWaves} incoming!`,
        `battle.waveStart.${this.bonusWave}`
      );
    } else {
      this.callbacks.onToast(
        this.finalWave
          ? `Final Wave! Hold the Rift Anchor to seal ${this.level.name}.`
          : `Wave ${this.wave} incoming from the Rift!`,
        this.finalWave ? 'battle.finalWave' : `battle.waveStart.${this.wave}`
      );
    }
    this.emitSnapshot();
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

  // S-161: the nearest point on any road (a level can have two). Same fields as SmoothPath.nearestPoint.
  private nearestRoad(x: number, y: number): { x: number; y: number; s: number; dist: number; pathIdx: number } {
    let best = { ...this.path.nearestPoint(x, y), pathIdx: 0 };
    for (let k = 1; k < this.paths.length; k++) {
      const n = this.paths[k].nearestPoint(x, y);
      if (n.dist < best.dist) best = { ...n, pathIdx: k };
    }
    return best;
  }

  // S-373: road k comes out of the first rift (one gate, two roads).
  private sharesFirstRift(k: number): boolean {
    const rp = this.riftsPos[k];
    return Boolean(rp) && Math.hypot(rp.x - this.riftPos.x, rp.y - this.riftPos.y) < 40;
  }

  // S-161: a rift opening for the first time. S-161 look: AI Studio may restyle.
  private flashRift(k: number) {
    const rp = this.riftsPos[k];
    if (!rp) return;
    this.rings.push({ x: rp.x, y: rp.y, r0: 18, r1: 190, color: '#f0abfc', lineWidth: 6, age: 0, life: 1.1 });
    this.spawnBurst(rp.x, rp.y, '#e879f9', 26);
    this.shakeTimer = Math.max(this.shakeTimer, 0.3);
    this.shakeStrength = Math.max(this.shakeStrength, 6);
  }

  private spawnCreature(
    type: CreatureType,
    hpMult: number,
    startS = 0,
    startLane?: number,
    isSplitChild = false,
    pathIdx = 0
  ) {
    const cfg = CREATURES[type];
    const road = this.paths[pathIdx] ? pathIdx : 0;
    const diffCfg = DIFFICULTIES[this.difficulty] || DIFFICULTIES.normal;
    const dial = this.difficultyDials[this.difficulty] || DEFAULT_DIFFICULTY_DIAL_ROW;
    const levelScale = this.level.balance?.[this.difficulty] ?? 1;
    const spreadRoll = Math.random();
    const spread =
      cfg.isBoss || isSplitChild ? 1 : 1 + (spreadRoll * 2 - 1) * CREATURE_HEALTH_SPREAD;
    const scaledHp = Math.max(
      1,
      Math.round(cfg.hp * hpMult * diffCfg.hpMult * levelScale * (dial.healthPct / 100) * spread)
    );
    const startPt = this.paths[road].pointAt(startS);
    const lane = startLane !== undefined ? startLane : (Math.random() - 0.5) * 20;
    const nx = -startPt.ty;
    const ny = startPt.tx;
    const cr: CreatureRuntime = {
      pathIdx: road,
      id: `cr-${this.idCounter++}`,
      type,
      s: startS,
      lane,
      x: startPt.x + nx * lane,
      y: startPt.y + ny * lane,
      vx: startPt.tx,
      vy: startPt.ty,
      hp: scaledHp,
      maxHp: scaledHp,
      speed: cfg.speed * diffCfg.speedMult * (dial.speedPct / 100),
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
      foamIgnited: false,
      shieldTimer: 0,
      dotAccum: 0,
      resistTextCd: 0,
      abilityCd: isHealer(type, CREATURES[type]) ? HEALER_RULES.firstPulse : type === 'ironwarden' ? 4.8 : type === 'galewraith' ? 3.2 : 0,
      dashTimer: 0,
      summonsUsed: 0,
      heldBy: null,
      attackCd: 0.8,
      hitFlash: 0,
      animPhase: Math.random() * Math.PI * 2,
      scuttleRate: type === 'tombswarm' || type === 'gloommoth' ? 0.84 + Math.random() * 0.34 : undefined,
      scuttleOffset: type === 'tombswarm' || type === 'gloommoth' ? Math.random() * Math.PI * 2 : undefined,
      supportTrackedBy: new Set<DefenderType>(),
      supportTrackedByDefIds: new Set<string>(),
      foamSourceDef: null,
      heartClimbT: type === 'heartrift' && startS === 0 ? 1.05 : undefined,
      heartCrackStage: type === 'heartrift' ? 0 : undefined,
      heartCrackVis: type === 'heartrift' ? 0 : undefined,
    };
    this.creatures.push(cr);
    if (startS === 0 && type !== 'heartrift') {
      const rp = this.riftsPos[road] || this.riftPos;
      this.spawnBurst(rp.x, rp.y, cfg.isBoss ? '#fbbf24' : '#e879f9', cfg.isBoss ? 18 : 8);
    }
  }

  private recordSupportEffect(
    cr: CreatureRuntime,
    type: DefenderType,
    sourceDef?: DefenderRuntime
  ) {
    if (!isSupportTrackerDefender(type)) return;
    if (!cr.supportTrackedBy.has(type)) {
      cr.supportTrackedBy.add(type);
      this.supportByWeapon[type] = (this.supportByWeapon[type] ?? 0) + 1;
    }
    if (sourceDef && !cr.supportTrackedByDefIds.has(sourceDef.id)) {
      cr.supportTrackedByDefIds.add(sourceDef.id);
      sourceDef.supportCount += 1;
    }
  }

  private damageCreature(
    cr: CreatureRuntime,
    dmg: number,
    opts?: {
      armorPierce?: boolean;
      armorShred?: number;
      corrode?: number;
      damageType?: 'arrow' | 'fire' | 'electric' | 'frost' | 'gravity' | 'physical' | 'rail' | 'acid' | 'laser' | 'true';
      isDot?: boolean;
      source?: WeaponSourceId;
      sourceDef?: DefenderRuntime;
    }
  ) {
    if (!cr.alive) return;
    const cfg = CREATURES[cr.type];
    const baseArmor = cfg.armor || 0;
    // S-152B: a Frost Ward counts like a shield (the two do not stack).
    const shieldArmor = cr.shieldTimer > 0 || (cr.frostWard || 0) > 0 ? FROSTFANG_RULES.wardArmor : 0;
    const effectiveArmor = cr.armorShredTimer > 0 ? 0 : Math.min(0.65, baseArmor + shieldArmor);
    const armorActive = effectiveArmor > 0;
    const dType = opts?.damageType || 'physical';

    // S-236: fire does nothing to a fireproof creature: no damage, no burn (fireCannotHurt).
    // S-255: and arrows do nothing to a knight (a Harpoon is not an arrow).
    const hitBy: string = opts?.sourceDef?.type ?? opts?.source ?? '';
    // S-373: and a Rail slug does nothing to stone.
    if (
      (dType === 'fire' && fireCannotHurt(cfg)) ||
      (dType === 'arrow' && hitBy !== 'harpoon' && arrowCannotHurt(cfg)) ||
      (dType === 'rail' && railCannotHurt(cfg)) ||
      phaseStops({ phase: this.isSand(cr) }, dType, (cr.solidT || 0) > 0) // S-420, S-437: sand
    ) {
      // S-376 look: grey stone chips bounce off a Vault Guardian when an arrow or Rail shot does nothing (at most every 0.5s per giant, off in calm motion).
      if (
        cr.type === 'vaultguardian' &&
        ((dType === 'arrow' && hitBy !== 'harpoon' && arrowCannotHurt(cfg)) ||
          (dType === 'rail' && railCannotHurt(cfg))) &&
        !this.isCalmMotion() &&
        this.clock - (cr.stoneChipAt ?? -9) >= 0.5
      ) {
        cr.stoneChipAt = this.clock;
        const chipColors = ['#cbd5e1', '#94a3b8', '#64748b', '#e2e8f0'];
        for (let i = 0; i < 5; i++) {
          const ang = -Math.PI * 0.88 + Math.random() * Math.PI * 0.76;
          const spd = 48 + Math.random() * 64;
          this.pushParticle({
            x: cr.x + (Math.random() - 0.5) * 22,
            y: cr.y - 36 + (Math.random() - 0.5) * 18,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 22,
            r: 2.2 + Math.random() * 1.5,
            color: chipColors[i % chipColors.length],
            age: 0,
            life: 0.36 + Math.random() * 0.16,
            kind: 'shard',
            gravity: 340,
            drag: 0.97,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 14,
          });
        }
      }
      // S-236 look: AI Studio may restyle (a small gray "no harm" puff and the words NO HARM, at most every 1.6 s)
      if (cr.resistTextCd <= 0) {
        cr.resistTextCd = 1.6;
        this.spawnFloatingText(cr.x, cr.y - 56, 'NO HARM', '#e2e8f0', 0.85);
        this.rings.push({
          x: cr.x,
          y: cr.y - 24,
          r0: 6,
          r1: 24,
          color: '#94a3b8',
          lineWidth: 3,
          age: 0,
          life: 0.34,
          fillAlpha: 0.14,
        });
        if (!this.isCalmMotion()) {
          this.spawnBurst(cr.x, cr.y - 26, '#94a3b8', 4);
          this.spawnBurst(cr.x, cr.y - 30, '#cbd5e1', 3);
        }
      }
      return;
    }

    // S-420: an Ion Beam hit makes a creature of sand solid for a few seconds. The Balance Lab does the same.
    const breaksPhase = this.isSand(cr) && opts?.sourceDef ? DEFENDERS[opts.sourceDef.type]?.breaksPhase : undefined;
    if (breaksPhase) {
      if (!((cr.solidT || 0) > 0)) this.spawnFloatingText(cr.x, cr.y - 74, 'SOLID!', '#ddd6fe', 0.95);
      cr.solidT = Math.max(cr.solidT || 0, breaksPhase);
    }

    let typeResist = 0;
    let resistLabel = '';
    if (dType === 'fire') {
      typeResist = cfg.fireResist || 0;
      resistLabel = 'FIRE RESIST';
    } else if (dType === 'electric') {
      typeResist = cfg.electricResist || 0;
      resistLabel = 'SHOCK RESIST';
    } else if (dType === 'arrow') {
      typeResist = arrowCannotHurt(cfg) ? 0 : cfg.arrowResist || 0;
      resistLabel = 'ARROW RESIST';
    } else if (dType === 'frost') {
      typeResist = cfg.slowResist || 0;
      resistLabel = 'FROST RESIST';
    } else if (dType === 'gravity') {
      typeResist = cfg.gravityResist || 0;
      resistLabel = 'GRAV RESIST';
    } else if (dType === 'laser') {
      // S-169: laser resist. A creature lasers cannot hurt takes nothing (lasers never aim at it anyway).
      typeResist = cfg.laserResist || 0;
      resistLabel = 'LASER RESIST';
      if (laserCannotHurt(cfg)) return;
    } else if (dType === 'physical' || dType === 'rail') {
      // S-373: stone shrugs off part of a plain hit (physResist), as in the Balance Lab.
      typeResist = cfg.physResist || 0;
      resistLabel = 'TOUGH STONE';
    }
    // S-198: zap does nothing to a Jelly Drifter (a Tesla never aims or chains to it anyway).
    if (dType === 'electric' && zapCannotHurt(cfg)) {
      this.triggerStormMechZapNoEffect(cr, Boolean(opts?.isDot));
      return;
    }

    // S-386: the rune shell (Rune Golem, RUNE_RULES). A zap does full harm and breaks it for a few seconds; any other hit is
    // cut to a third while it is up. The Balance Lab does the same.
    let runeHit = false;
    if (cfg.runeShield) {
      if (dType === 'electric') {
        if (!((cr.runeDown || 0) > 0)) {
          this.spawnFloatingText(cr.x, cr.y - 74, 'SHELL CRACKED!', '#5eead4', 0.95);
          if (!this.isCalmMotion()) {
            cr.runeBreakT = 0.4;
            cr.runeBreakTurn = (this.clock * Math.PI * 2) / 16;
          }
        }
        cr.runeDown = RUNE_RULES.downSeconds;
      } else if (!((cr.runeDown || 0) > 0)) {
        dmg = dmg * RUNE_RULES.passShare;
        runeHit = true;
        if (cr.resistTextCd <= 0) {
          cr.resistTextCd = 2.6;
          this.spawnFloatingText(cr.x, cr.y - 56, 'RUNE SHELL', '#99f6e4', 0.78);
        }
        // S-386 look: a soft glint on the ring of runes, at most once a second of real time; none in calm motion.
        if (!this.isCalmMotion() && this.clock - (cr.runeGlintAt ?? -9) >= 1) {
          cr.runeGlintAt = this.clock;
          cr.runeGlint = 0.4;
        }
      }
    }

    const ignoresArmor = Boolean(opts?.armorPierce) || dType === 'true' || dType === 'acid';
    const armorFactor = armorActive && !ignoresArmor ? 1 - effectiveArmor : 1;
    const typeFactor = dType !== 'true' && dType !== 'acid' ? 1 - typeResist : 1;
    // S-255: a knight's shield halves every hit except zaps, beams of light, blasts (a tower whose Level 3 bursts)
    // and true damage. Damage over time is not a blast. The Balance Lab does the same.
    const blast = !opts?.isDot && Boolean((DEFENDERS as Record<string, any>)[hitBy]?.levels?.[2]?.splash);
    const shieldHit = Boolean(cfg.shielded) && dType !== 'electric' && dType !== 'laser' && dType !== 'true' && !blast;
    if (shieldHit) {
      if (cr.type === 'overlord' || cr.type === 'vaultkeeper' || cr.type === 'heartrift') {
        // S-365 and S-367 look (S-437: the Vault Keeper too): brighten the Overlord's shell ring softly for ~0.3s, at most once a second of real time at
        // any battle speed, however many towers hit it. In calm motion the ring stays steady.
        if (!this.isCalmMotion() && this.clock - (cr.shellRingAt ?? -9) >= 1) {
          cr.shellRingAt = this.clock;
          cr.shieldShimmerTimer = 0.3;
        }
      } else if (cr.type === 'riftchampion') {
        // S-529 look: when a shot is cut by the Rift Champion's shell, its round shield edge shines softly once (off in calm motion, rate-limited so rapid hits never blink).
        if (!this.isCalmMotion() && this.clock - (cr.shellRingAt ?? -9) >= 0.75) {
          cr.shellRingAt = this.clock;
          cr.shieldShimmerTimer = 0.36;
        }
      } else if (!this.isCalmMotion()) {
        // S-255 look: glassy shimmer on the Obsidian Knight when its shield halves a hit (off in calm motion)
        cr.shieldShimmerTimer = 0.36;
      }
    }
    // S-279: a Fire Elemental takes double from frost. The Balance Lab does the same.
    const frostWeak = dType === 'frost' && cfg.frostWeak ? cfg.frostWeak : 1;
    const totalMult = Math.max(0.22, armorFactor * typeFactor) * frostWeak * (shieldHit ? 0.5 : 1);
    const mitigated = dmg * totalMult;
    const heavilyResisted = shieldHit || runeHit || typeResist >= 0.4 || (armorActive && !ignoresArmor);

    // S-268: a shot that hurts a Rock Charger starts its charge. Damage over time never does; a stunned or held one
    // cannot start one; no new sprint starts during the rest.
    if (cfg.charges && !opts?.isDot && !(cr.chargeT && cr.chargeT > 0) && !(cr.chargeRest && cr.chargeRest > 0) && !(cr.freezeTimer > 0) && !cr.heldBy) {
      cr.chargeT = CHARGE_RULES.sprintSeconds;
      this.spawnFloatingText(cr.x, cr.y - 66, 'CHARGE!', '#fb923c', 0.9);
    }

    if (opts?.isDot) {
      cr.hp -= mitigated;
      cr.dotAccum += mitigated;
      if (cr.dotAccum >= 6) {
        const shown = Math.round(cr.dotAccum);
        cr.dotAccum = 0;
        // S-373: no blink from the Chrono ring (Decay Field would blink about five times a second).
        // S-400: nor from the Gamma Ray's glow (it would blink up to seven times a second).
        if (hitBy !== 'chrono' && hitBy !== 'gammaray') cr.hitFlash = Math.max(cr.hitFlash, 0.08);
        const dmgColor = heavilyResisted
          ? '#94a3b8'
          : dType === 'frost'
          ? '#7dd3fc'
          : dType === 'gravity'
          ? '#c084fc'
          : '#fbbf24';
        this.spawnFloatingText(
          cr.x + (Math.random() - 0.5) * 18,
          cr.y - 38,
          `-${shown}`,
          dmgColor,
          0.85
        );
      }
    } else {
      const rounded = Math.max(1, Math.round(mitigated));
      cr.hp -= rounded;
      cr.hitFlash = 0.14;

      if (typeResist >= 0.4 && resistLabel && cr.resistTextCd <= 0) {
        cr.resistTextCd = 2.6;
        this.spawnFloatingText(cr.x, cr.y - 56, resistLabel, '#cbd5e1', 0.78);
      }

      if (armorActive && !ignoresArmor && dmg >= 8 && Math.random() < 0.32) {
        this.spawnBurst(cr.x, cr.y - 26, '#fbbf24', 3);
      }

      if (rounded >= 4 || Math.random() < 0.35) {
        const dmgColor =
          dType === 'acid'
            ? '#84cc16'
            : opts?.armorPierce && armorActive
            ? '#38e0ff'
            : heavilyResisted
            ? '#94a3b8'
            : '#fbbf24';
        this.spawnFloatingText(
          cr.x + (Math.random() - 0.5) * 18,
          cr.y - 38,
          `-${rounded}`,
          dmgColor,
          rounded >= 25 ? 1.2 : 0.95
        );
      }
    }

    if (opts?.armorShred && opts.armorShred > 0) {
      const wasIntact = cr.armorShredTimer <= 0 && (baseArmor > 0 || cr.shieldTimer > 0);
      cr.armorShredTimer = Math.max(cr.armorShredTimer, opts.armorShred);
      if (cr.shieldTimer > 0) cr.shieldTimer = 0;
      if (wasIntact) {
        this.spawnFloatingText(cr.x, cr.y - 68, 'ARMOR CRACKED!', '#38e0ff', 1.05);
      }
    }

    if (opts?.corrode && opts.corrode > 0) {
      cr.corrodeTimer = Math.max(cr.corrodeTimer, opts.corrode);
    }

    // S-236: a frost hit stops a Magma Slug's healing for MAGMA_RULES.coolSeconds.
    if (dType === 'frost' && cfg.frostStopsRegen) {
      cr.cooledTimer = Math.max(cr.cooledTimer || 0, MAGMA_RULES.coolSeconds);
    }

    if (dType === 'fire') {
      // S-152B: any fire hit melts a Frost Ward (this hit was still cut by it; the next is not).
      if ((cr.frostWard || 0) > 0) {
        cr.frostWard = 0;
        // S-152B look: AI Studio may restyle
        this.spawnFloatingText(cr.x, cr.y - 62, 'WARD MELTED!', '#fb923c', 0.9);
      }
      cr.burnTimer = Math.max(cr.burnTimer, 2.0);
    }

    if (cr.hp <= 0) {
      cr.alive = false;
      if (cr.heldBy) {
        cr.heldBy.holding = cr.heldBy.holding.filter((c) => c !== cr);
        cr.heldBy = null;
      }
      this.kills += 1;
      if (opts?.sourceDef) {
        opts.sourceDef.kills += 1;
      }
      if (opts?.source) {
        const src = opts.source;
        const isSupportDefender =
          src in DEFENDERS && isSupportTrackerDefender(src as DefenderType);
        if (!isSupportDefender) {
          this.killsByWeapon[src] = (this.killsByWeapon[src] ?? 0) + 1;
        }
      }
      const killPay = Math.max(0, Math.min(cr.shards, waveKillCapForWorld(this.level.worldId) - this.waveKillCrystals));
      this.waveKillCrystals += killPay;
      this.shards += killPay;
      this.crystals += killPay;

      const burstCol =
        cr.type === 'wisp' || cr.type === 'bat'
          ? '#f0abfc'
          : cr.type === 'shrieker' || cr.type === 'cinderimp'
          ? '#fb923c'
          : cr.type === 'shieldbearer' || cr.type === 'weaver'
          ? '#f59e0b'
          : cr.type === 'ironwarden'
          ? '#fb923c'
          : cr.type === 'splitter' || cr.type === 'rimehound'
          ? '#38e0ff'
          : cr.type === 'thornking' || cr.type === 'shellback' || cr.type === 'wyvern'
          ? '#c084fc'
          : cr.type === 'cragtroll'
          ? '#84cc16'
          : cr.type === 'overlord' || cr.type === 'gunship'
          ? '#93c5fd'
          : cr.type === 'vaultdrake'
          ? '#e4c38c'
          : cr.type === 'vaultkeeper'
          ? '#fcd34d'
          : cr.type === 'riftwraith' || cr.type === 'voidhulk' || cr.type === 'nullswarm' || cr.type === 'mirrorknight' || cr.type === 'rifthydra' || cr.type === 'shadelord' || cr.type === 'gloommoth' || cr.type === 'prismdrake' || cr.type === 'riftchampion' || cr.type === 'heartrift'
          ? '#a78bfa'
          : '#a3e635';
      if (cr.type !== 'crystalspider' && cr.type !== 'shadowtwin' && cr.type !== 'vaultkeeper' && cr.type !== 'riftwraith' && cr.type !== 'voidhulk' && cr.type !== 'nullswarm' && cr.type !== 'mirrorknight' && cr.type !== 'rifthydra' && cr.type !== 'shadelord' && cr.type !== 'gloommoth' && cr.type !== 'prismdrake' && cr.type !== 'riftchampion' && cr.type !== 'heartrift') {
        this.spawnBurst(cr.x, cr.y - 12, burstCol, cr.type === 'overlord' ? (this.isCalmMotion() ? 0 : 12) : cfg.isBoss ? 36 : 14);
      }
      if (killPay > 0) this.spawnFloatingText(cr.x, cr.y - 52, `+${killPay}`, '#38e0ff', cfg.isBoss ? 1.35 : 0.95);

      if (cfg.splitsInto) {
        const childHpMult = Math.max(1, cr.maxHp / Math.max(1, cfg.hp));
        const count = cfg.splitsInto.count;
        const isAirshipSplit = cr.type === 'airship';
        for (let i = 0; i < count; i++) {
          const offset = cr.type === 'crystalspider' || cr.type === 'rifthydra' ? (i - 1) * 18 : count === 1 ? 0 : (i === 0 ? -18 : 18); // S-400: left, middle, right
          this.spawnCreature(
            cfg.splitsInto.type,
            childHpMult,
            // S-491: a hydra's three come out one behind the other along the road (one ahead, one behind), so a student can count three. The Lab has the same line.
            Math.min(0.95, Math.max(0.02, cr.s + (cr.type === 'rifthydra' ? (1 - i) * 0.022 : 0))),
            Math.max(-24, Math.min(24, cr.lane + offset)),
            true,
            cr.pathIdx
          );
          if (isAirshipSplit && this.creatures.length > 0) {
            this.creatures[this.creatures.length - 1].airshipDropT = 0.4;
          }
        }
        if (isAirshipSplit) {
          // S-334 look: Airship tips and breaks apart over ~0.4s around the 93px hull before the three Jet Troopers drop out (no flash)
          const calm = this.isCalmMotion();
          this.airshipBreakups.push({
            x: cr.x,
            y: cr.y,
            facingLeft: cr.vx < -0.05,
            age: 0,
            life: 0.42,
            bobY: -28,
          });
          this.rings.push({
            x: cr.x,
            y: cr.y - 68,
            r0: calm ? 84 : 20,
            r1: 84,
            color: '#94a3b8',
            lineWidth: 3.5,
            age: 0,
            life: 0.42,
            fillAlpha: 0.1,
            still: calm,
          });
          if (!calm) {
            this.spawnBurst(cr.x, cr.y - 68, '#fb923c', 10);
            this.spawnBurst(cr.x, cr.y - 64, '#64748b', 8);
          }
        } else if (cr.type === 'crystalspider') {
          // S-403 look: six to eight small clear crystal chips fall and fade in 0.5s (no chips in calm motion); keep SPLIT!
          if (!this.isCalmMotion()) {
            const chipCount = 7;
            for (let i = 0; i < chipCount; i++) {
              const spread = (i - (chipCount - 1) * 0.5) * 19 + (Math.random() - 0.5) * 18;
              this.particles.push({
                x: cr.x + (Math.random() - 0.5) * 18,
                y: cr.y - 22 + (Math.random() - 0.5) * 12,
                vx: spread,
                vy: -52 - Math.random() * 52,
                r: 3.4 + Math.random() * 2.1,
                color: i % 2 === 0 ? '#e0f2fe' : '#f0f9ff',
                age: 0,
                life: 0.48,
                kind: 'crystalChip',
                gravity: 340,
                drag: 1.5,
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 7.5,
              });
            }
          }
          this.spawnFloatingText(cr.x, cr.y - 76, 'SPLIT!', '#38e0ff', 1.1);
        } else if (cr.type === 'rifthydra') {
          // S-486 look (replaces S-483 look): pale seams part and body sinks/fades over ~0.5s behind the three Null Swarm (no bright burst). Keep SPLIT!
          this.hydraBreakups.push({
            x: cr.x,
            y: cr.y,
            facingLeft: cr.vx < -0.05,
            age: 0,
            life: 0.52,
          });
          this.spawnFloatingText(cr.x, cr.y - 90, 'SPLIT!', '#38e0ff', 1.1);
        } else if (cr.type === 'shadowtwin') {
          // S-423 look: soft puff of dark smoke that fades in 0.5s (no smoke in calm motion); keep SPLIT!
          if (!this.isCalmMotion()) {
            const puffCount = 7;
            for (let i = 0; i < puffCount; i++) {
              const ang = (i * Math.PI * 2) / puffCount + (Math.random() - 0.5) * 0.4;
              const spd = 16 + Math.random() * 24;
              this.pushParticle({
                x: cr.x + Math.cos(ang) * (5 + Math.random() * 7),
                y: cr.y - 26 + Math.sin(ang) * (5 + Math.random() * 6),
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd * 0.55 - 14 - Math.random() * 14,
                r: 8.5 + Math.random() * 5.5,
                color: i % 3 === 0 ? '#1e1b4b' : i % 3 === 1 ? '#0f172a' : '#312e81',
                age: 0,
                life: 0.5,
                kind: 'smoke',
                gravity: -18,
                drag: 2.6,
              });
            }
          }
          this.spawnFloatingText(cr.x, cr.y - 76, 'SPLIT!', '#38e0ff', 1.1);
        } else {
          this.rings.push({
            x: cr.x,
            y: cr.y,
            r0: 12,
            r1: 72,
            color: '#38e0ff',
            lineWidth: 4,
            age: 0,
            life: 0.45,
          });
          this.spawnBurst(cr.x, cr.y - 16, '#e879f9', 12);
          this.spawnFloatingText(cr.x, cr.y - 76, 'SPLIT!', '#38e0ff', 1.1);
        }
      }

      if (cfg.isBoss) {
        const bossTitle =
          cr.type === 'ironwarden'
            ? 'IRON WARDEN FALLS!'
            : cr.type === 'frostwyrm'
            ? 'THE WYRM FALLS!'
            : cr.type === 'leviathan'
            ? 'THE LEVIATHAN FALLS!'
            : cr.type === 'ashtitan'
            ? 'THE TITAN FALLS!'
            : cr.type === 'overlord'
            ? 'THE OVERLORD FALLS!'
            : cr.type === 'vaultkeeper'
            ? 'THE KEEPER FALLS!'
            : cr.type === 'heartrift'
            ? 'THE HEART BREAKS!'
            : 'THORNKING FALLS!';
        if (cr.type === 'overlord') {
          // S-365 look: the Overlord drops to one knee and breaks apart over ~1s with a soft blue glow (no white screen, no flash).
          const calm = this.isCalmMotion();
          this.overlordBreakups.push({
            x: cr.x,
            y: cr.y,
            facingLeft: cr.vx < -0.05,
            age: 0,
            life: 1.05,
          });
          this.rings.push({
            x: cr.x,
            y: cr.y - 24,
            r0: calm ? 132 : 26,
            r1: 142,
            color: '#60a5fa',
            lineWidth: 4.5,
            age: 0,
            life: 0.96,
            fillAlpha: 0.14,
            still: calm,
          });
          if (!calm) {
            this.spawnBurst(cr.x, cr.y - 54, '#93c5fd', 12);
            this.spawnBurst(cr.x, cr.y - 44, '#64748b', 10);
          }
          this.spawnFloatingText(cr.x, cr.y - 96, bossTitle, '#fbbf24', 1.45);
        } else if (cr.type === 'vaultkeeper') {
          // S-440 look: the Vault Keeper breaks up into falling sand and settles over ~1s (no flash, no bright rings, no screen shake).
          this.keeperBreakups.push({
            x: cr.x,
            y: cr.y,
            facingLeft: cr.vx < -0.05,
            age: 0,
            life: 1.05,
          });
          this.spawnFloatingText(cr.x, cr.y - 96, bossTitle, '#fbbf24', 1.45);
        } else if (cr.type === 'heartrift') {
          // S-529 look (replaces S-526 look): the Heart stops, raises its head, the crack opens and dims out, its front legs fold, and the beast
          // comes apart like dark glass (mane first, then body) into large dull black shards over ~1.8s. Then the pit light goes out. No flash, no shake.
          this.heartBreakups.push({ x: cr.x, y: cr.y, facingLeft: cr.vx < -0.05, age: 0, life: 1.85 });
          this.heartFallen = true;
          this.spawnFloatingText(cr.x, cr.y - 96, bossTitle, '#fbbf24', 1.45);
        } else {
          this.spawnExplosion(cr.x, cr.y - 26, 175, 'boss', { shake: 15, crater: true });
          this.rings.push({
            x: cr.x,
            y: cr.y,
            r0: 20,
            r1: 255,
            color: '#fbbf24',
            lineWidth: 9,
            age: 0,
            life: 0.78,
            fillAlpha: 0.24,
          });
          this.rings.push({
            x: cr.x,
            y: cr.y,
            r0: 12,
            r1: 195,
            color: '#e879f9',
            lineWidth: 6,
            age: 0,
            life: 0.62,
          });
          this.spawnFloatingText(cr.x, cr.y - 96, bossTitle, '#fbbf24', 1.45);
        }
      } else if (cr.type === 'riftwraith') {
        // S-455 look: Rift Wraith breaks up softly into violet mist over ~0.6s (no bright flash).
        this.wraithBreakups.push({
          x: cr.x,
          y: cr.y,
          facingLeft: cr.vx < -0.05,
          age: 0,
          life: 0.62,
          solidVis: Math.max(0, Math.min(1, cr.solidVis || 0)),
        });
      } else if (cr.type === 'voidhulk') {
        // S-455 look: Void Hulk settles and crumbles softly over ~0.6s (no bright flash, no screen shake).
        this.hulkBreakups.push({
          x: cr.x,
          y: cr.y,
          facingLeft: cr.vx < -0.05,
          age: 0,
          life: 0.62,
        });
      } else if (cr.type === 'nullswarm') {
        // S-472 look: Null Swarm comes apart softly into a few dark fading shards (no bright flash).
        this.nullSwarmBreakups.push({
          x: cr.x,
          y: cr.y,
          facingLeft: cr.vx < -0.05,
          age: 0,
          life: 0.56,
        });
      } else if (cr.type === 'riftchampion') {
        // S-526 look: AI Studio may restyle. The Rift Champion sinks to one knee and its plates come apart, as the Mirror Knight's do.
        this.mirrorKnightBreakups.push({ x: cr.x, y: cr.y, facingLeft: cr.vx < -0.05, age: 0, life: 0.7, champion: true });
      } else if (cr.type === 'mirrorknight') {
        // S-472 look: Mirror Knight sinks to one knee and its mirrored plates crumble softly over ~0.6s (no bright flash).
        this.mirrorKnightBreakups.push({
          x: cr.x,
          y: cr.y,
          facingLeft: cr.vx < -0.05,
          age: 0,
          life: 0.62,
        });
      } else if (cr.type === 'rifthydra') {
        // S-486 look: handled cleanly by hydraBreakups above (no bright plasma explosion).
      } else if (cr.type === 'shadelord') {
        // S-486 look: Shade Lord's cape folds inward and it fades to dark smoke over ~0.6s (no bright burst).
        const fallAlpha =
          CREATURES.shadelord.camoEasyVisible && this.difficulty === 'easy'
            ? 1
            : (cr.camoVisAlpha ?? (this.canTarget(cr) ? 1 : 0.35));
        this.shadeLordBreakups.push({
          x: cr.x,
          y: cr.y,
          facingLeft: cr.vx < -0.05,
          age: 0,
          life: 0.62,
          alpha: fallAlpha,
        });
      } else if (cr.type === 'gloommoth') {
        // S-508 look: Gloom Moth folds its legs and fades to grey dust over ~0.5s (no bright burst).
        this.mothBreakups.push({
          x: cr.x,
          y: cr.y,
          facingLeft: cr.vx < -0.05,
          age: 0,
          life: 0.52,
        });
      } else if (cr.type === 'prismdrake') {
        // S-508 look: Prism Drake glides down and its glass plates part into dull fading shards over ~0.6s (no bright burst).
        this.drakeBreakups.push({
          x: cr.x,
          y: cr.y,
          facingLeft: cr.vx < -0.05,
          age: 0,
          life: 0.62,
        });
      } else {
        this.spawnExplosion(cr.x, cr.y - 14, 34, cr.type === 'cinderimp' ? 'fire' : 'plasma', {
          shake: 0,
          crater: false,
          light: true,
        });
      }

      sound.sfx(cfg.isBoss ? 'bossDie' : 'enemyDie', cfg.isBoss ? 0 : 60);
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, scale = 1) {
    this.floatingTexts.push({
      x,
      y,
      vy: -42,
      text,
      color,
      age: 0,
      life: 0.95,
      scale,
    });
  }

  /** S-320 look-only: small fading spark on Storm Mech's metal coat (~0.3s) and "No effect" text at most once every 2s. */
  // S-469: when "No effect" was last shown over a Null Swarm. They come in packs, so one mark stands for the pack.
  private swarmNoEffectAt = -9;

  private triggerStormMechZapNoEffect(cr: CreatureRuntime, isDot = false) {
    if (cr.type === 'nullswarm') {
      if (this.clock - this.swarmNoEffectAt >= 1.6) {
        this.swarmNoEffectAt = this.clock;
        this.spawnFloatingText(cr.x, cr.y - 60, 'No effect', '#cbd5e1', 0.68);
      }
      return;
    }
    if (cr.type !== 'stormmech') return;
    if (!isDot || (cr.zapSparkCd || 0) <= 0) {
      cr.zapSparkTimer = 0.3;
      if (isDot) cr.zapSparkCd = 0.9;
    }
    if ((cr.noEffectTextCd || 0) <= 0) {
      cr.noEffectTextCd = 2.0;
      this.spawnFloatingText(cr.x, cr.y - 68, 'No effect', '#cbd5e1', 0.68);
    }
  }

  private pushParticle(p: Particle) {
    const cap = this.focusMode ? 90 : 340;
    if (this.particles.length >= cap) {
      this.particles.shift();
    }
    this.particles.push(p);
  }

  private addShake(strength: number, duration = 0.28) {
    if (this.focusMode || strength <= 0) return;
    this.shakeStrength = Math.max(this.shakeStrength, strength);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  private spawnExplosion(
    x: number,
    y: number,
    radius: number,
    theme: ExplosionTheme,
    opts?: { shake?: number; crater?: boolean; light?: boolean }
  ) {
    const isLight = Boolean(opts?.light);
    const scale = this.focusMode ? 0.68 : 1;
    const r = radius * scale;
    const lobeCount = isLight ? 3 : this.focusMode ? 4 : theme === 'inferno' || theme === 'boss' ? 8 : 6;
    const lobes: ExplosionLobe[] = [];
    for (let i = 0; i < lobeCount; i++) {
      const ang = (Math.PI * 2 * i) / lobeCount + (Math.random() - 0.5) * 0.55;
      const dist = i === 0 ? 0 : r * (0.22 + Math.random() * 0.28);
      lobes.push({
        ox: Math.cos(ang) * dist,
        oy: Math.sin(ang) * dist * 0.72,
        scale: i === 0 ? 0.85 : 0.42 + Math.random() * 0.34,
        delay: i === 0 ? 0 : Math.random() * 0.14,
      });
    }

    if (this.explosions.length >= 28) this.explosions.shift();
    this.explosions.push({
      x,
      y,
      radius: r,
      age: 0,
      life: isLight ? 0.28 : theme === 'inferno' || theme === 'boss' ? 0.72 : 0.5,
      theme,
      lobes,
    });

    if (opts?.crater && !this.focusMode) {
      if (this.craters.length >= 14) this.craters.shift();
      const glowColor =
        theme === 'fire' || theme === 'inferno'
          ? '#f97316'
          : theme === 'boss'
          ? '#fbbf24'
          : theme === 'frost'
          ? '#38e0ff'
          : theme === 'gravity'
          ? '#a855f7'
          : '#94a3b8';
      this.craters.push({
        x,
        y: y + 6,
        radius: Math.min(110, r * 0.56),
        age: 0,
        life: 3.4,
        glowColor,
      });
    }

    if (opts?.shake) {
      this.addShake(opts.shake, theme === 'inferno' || theme === 'boss' ? 0.48 : 0.26);
    }

    if (isLight) return;

    // Directional streaking sparks + shards + rising smoke plume
    const palette: Record<ExplosionTheme, { sparks: string[]; shard: string; smoke?: string }> = {
      fire: { sparks: ['#fef08a', '#fbbf24', '#f97316', '#ef4444'], shard: '#fb923c', smoke: 'rgba(30, 27, 26, 0.58)' },
      inferno: { sparks: ['#ffffff', '#fef08a', '#fb923c', '#ef4444'], shard: '#f97316', smoke: 'rgba(24, 18, 16, 0.66)' },
      plasma: { sparks: ['#ffffff', '#67e8f9', '#38e0ff', '#fbbf24'], shard: '#38e0ff' },
      electric: { sparks: ['#ffffff', '#67e8f9', '#38e0ff', '#c084fc'], shard: '#a5f3fc' },
      frost: { sparks: ['#ffffff', '#bae6fd', '#38e0ff'], shard: '#e0f2fe' },
      earth: { sparks: ['#fef08a', '#d6d3d1', '#a8a29e'], shard: '#78716c', smoke: 'rgba(68, 64, 60, 0.48)' },
      gravity: { sparks: ['#f5d0fe', '#c084fc', '#38e0ff'], shard: '#a855f7' },
      boss: { sparks: ['#ffffff', '#fef08a', '#fbbf24', '#e879f9'], shard: '#fbbf24', smoke: 'rgba(28, 16, 38, 0.58)' },
    };
    const pal = palette[theme];
    const sparkCount = this.focusMode ? 6 : Math.min(28, Math.max(10, Math.round(r * 0.2)));
    for (let i = 0; i < sparkCount; i++) {
      const ang = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.45;
      const spd = (95 + Math.random() * 210) * Math.min(1.5, Math.max(0.75, r / 85));
      this.pushParticle({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 8,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.8 - 35,
        r: 2.2 + Math.random() * 2.6,
        color: pal.sparks[i % pal.sparks.length],
        age: 0,
        life: 0.3 + Math.random() * 0.34,
        glow: true,
        kind: 'streak',
        drag: 2.2,
        gravity: 170,
      });
    }

    const shardCount = this.focusMode ? 3 : Math.min(14, Math.max(5, Math.round(r * 0.09)));
    for (let i = 0; i < shardCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 160;
      this.pushParticle({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.75 - 55,
        r: 3.4 + Math.random() * 3.8,
        color: pal.shard,
        age: 0,
        life: 0.42 + Math.random() * 0.32,
        glow: theme !== 'earth',
        kind: 'shard',
        drag: 1.4,
        gravity: 240,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
      });
    }

    if (pal.smoke && !this.focusMode) {
      const smokeCount = Math.min(10, Math.max(4, Math.round(r * 0.07)));
      for (let i = 0; i < smokeCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 18 + Math.random() * 44;
        this.pushParticle({
          x: x + (Math.random() - 0.5) * r * 0.35,
          y: y + (Math.random() - 0.5) * r * 0.25,
          vx: Math.cos(ang) * spd,
          vy: -24 - Math.random() * 38,
          r: 10 + Math.random() * (r * 0.16),
          color: pal.smoke,
          age: 0,
          life: 0.65 + Math.random() * 0.55,
          kind: 'smoke',
          drag: 1.8,
          gravity: -22,
        });
      }
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number) {
    if (this.focusMode) count = Math.min(count, 4);
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 55 + Math.random() * 145;
      this.pushParticle({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 24,
        r: 2.5 + Math.random() * 3.4,
        color,
        age: 0,
        life: 0.34 + Math.random() * 0.32,
        glow: true,
        kind: i % 2 === 0 ? 'streak' : 'dot',
        drag: 1.8,
        gravity: 110,
      });
    }
  }

  private pauseLoopForEndScreen() {
    this.loopFrozen = true;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    this.shakeTimer = 0;
    this.selectedDef = null;
    this.buildSel = null;
    this.hoverPad = null;
    this.freePreview = null;
    if (!this.disposed) {
      this.render();
    }
  }

  private resumeLoop() {
    if (this.disposed || !this.loopFrozen) return;
    this.loopFrozen = false;
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public captureBattlefieldStill(): string | null {
    if (this.disposed) return null;
    this.shakeTimer = 0;
    this.selectedDef = null;
    this.buildSel = null;
    this.hoverPad = null;
    this.freePreview = null;
    this.render();
    try {
      return this.canvas.toDataURL('image/png');
    } catch {
      return null;
    }
  }

  public clearTransientEntities() {
    this.creatures = [];
    this.spawnQueue = [];
    this.projectiles = [];
    this.particles = [];
    this.rings = [];
    this.netCasts = [];
    this.explosions = [];
    this.craters = [];
    this.crystalDecals = [];
    this.bloomShards = [];
    this.floatingTexts = [];
    this.meteors = [];
    this.lightningArcs = [];
    this.airshipBreakups = [];
    this.overlordBreakups = [];
    this.keeperBreakups = [];
    this.wraithBreakups = [];
    this.hulkBreakups = [];
    this.nullSwarmBreakups = [];
    this.mirrorKnightBreakups = [];
    this.heartBreakups = []; // S-526 / S-529
    this.heartCallLines = []; // S-529
    this.heartFallen = false; // S-529
    this.heartPitDim = 0; // S-529
    this.riftGlow = [0, 0];
    this.hydraBreakups = [];
    this.shadeLordBreakups = [];
    this.mothBreakups = [];
    this.drakeBreakups = [];
    for (const def of this.defenders) {
      def.holding = [];
    }
  }

  // S-344: an error inside one frame must not freeze the battle with no message.
  private loopErrorCount = 0;
  private loopErrorToastAt = 0;

  private loop = (ts: number) => {
    if (this.disposed || this.loopFrozen) return;
    this.rafId = requestAnimationFrame(this.loop);
    try {
      this.loopStep(ts);
      this.loopErrorCount = 0;
    } catch (err) {
      this.loopErrorCount += 1;
      if (this.loopErrorCount === 1) console.error('Battle loop error', err);
      // A throw in the middle of drawing leaves saved canvas state behind. Start the next frame clean.
      try {
        this.handleResize();
      } catch {
        // ignore
      }
      // About half a second of failed frames in a row: tell the student how to get out. Repeat while it lasts.
      if (this.loopErrorCount >= 30 && ts - this.loopErrorToastAt > 5000) {
        this.loopErrorToastAt = ts;
        this.callbacks.onToast('Something went wrong in this battle. Press Stop, then start the level again.');
      }
    }
  };

  private loopStep = (ts: number) => {
    const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    this.clock += rawDt;

    if (
      !this.paused &&
      !this.externalHold &&
      !this.tutorialFreeze &&
      this.phase !== 'done' &&
      this.phase !== 'milestone' &&
      this.phase !== 'victory'
    ) {
      this.stepSimulation(rawDt * this.speed);
      if (this.disposed || this.loopFrozen) return;
    }

    if (
      this.phase === 'victory' &&
      !this.victoryReady &&
      !this.paused &&
      !this.externalHold
    ) {
      this.victoryHoldTimer = Math.max(0, this.victoryHoldTimer - rawDt);
      if (this.victoryHoldTimer === 0) {
        if (this.victoryHoldTarget === 'milestone') {
          this.phase = 'milestone';
        } else {
          this.victoryReady = true;
        }
        this.emitSnapshot();
        this.pauseLoopForEndScreen();
        return;
      }
    }

    this.stepEffects(rawDt);
    this.render();

    this.snapAccum += rawDt;
    if (this.snapAccum >= 0.14) {
      this.snapAccum = 0;
      this.emitSnapshot();
    }
  };

  private stepSimulation(dt: number) {
    if (this.rallyTimer > 0) this.rallyTimer = Math.max(0, this.rallyTimer - dt);
    if (this.freezeTimer > 0) this.freezeTimer = Math.max(0, this.freezeTimer - dt);
    for (const cr of this.creatures) {
      if (cr.chronoTimer) cr.chronoTimer = Math.max(0, cr.chronoTimer - dt);
      if (cr.chronoDecayTimer) cr.chronoDecayTimer = Math.max(0, cr.chronoDecayTimer - dt);
    }
    for (const def of this.defenders) {
      if (def.chronoHandHoldTimer) def.chronoHandHoldTimer = Math.max(0, def.chronoHandHoldTimer - dt);
    }
    if (this.wardenCastTimer > 0) this.wardenCastTimer = Math.max(0, this.wardenCastTimer - dt);

    if (this.phase === 'between' && this.autoWaveTimer > 0 && this.freezeTimer <= 0) {
      this.autoWaveTimer = Math.max(0, this.autoWaveTimer - dt);
      if (this.autoWaveTimer === 0) {
        this.startNextWave();
        return;
      }
    }

    // Spawn creatures during active wave
    if (this.phase === 'wave') {
      this.waveClock += dt;
      while (this.spawnQueue.length > 0 && this.spawnQueue[0].at <= this.waveClock) {
        const ticket = this.spawnQueue.shift()!;
        this.spawnCreature(ticket.type, ticket.hpMult, 0, undefined, false, ticket.path);
      }
      // S-161: the second rift's warning line (recorded voice; the toast shows the same words).
      if (this.riftOpenLineAt > 0 && this.waveClock >= this.riftOpenLineAt) {
        this.riftOpenLineAt = 0;
        this.callbacks.onToast('A second rift is open!', 'hud.riftOpen');
      }
    }

    // Update creatures
    const pathUnitFactor = 0.055; // maps level1 speed (~1.05..1.9) cleanly to ~11-18s traverse across S-curve
    for (const cr of this.creatures) {
      if (!cr.alive) continue;
      cr.animPhase +=
        dt * (cr.type === 'wisp' ? 7 : cr.type === 'cinderimp' ? 12 : cr.type === 'rimehound' ? 11 : 8.5);
      if (cr.hitFlash > 0) cr.hitFlash = Math.max(0, cr.hitFlash - dt);

      if (cr.slowTimer > 0) {
        cr.slowTimer -= dt;
        if (cr.slowTimer <= 0) cr.slowMult = 1;
      }
      if (cr.foamTimer > 0) {
        cr.foamTimer = Math.max(0, cr.foamTimer - dt);
        if (cr.foamTimer <= 0) {
          const wasIgnited = cr.foamIgnited;
          cr.foamSlow = 0;
          cr.foamBurnDps = 0;
          cr.foamAge = 0;
          cr.foamIgnited = false;
          if (cr.slowTimer <= 0) cr.slowMult = 1;
          if (!this.isCalmMotion()) {
            const isBoss = Boolean(CREATURES[cr.type].isBoss);
            const midY = cr.y - (isBoss ? 44 : 26);
            for (let s = 0; s < 8; s++) {
              const ang = (s / 8) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
              const spd = 34 + Math.random() * 44;
              this.pushParticle({
                x: cr.x + (Math.random() - 0.5) * (isBoss ? 34 : 20),
                y: midY + (Math.random() - 0.5) * 16,
                vx: Math.cos(ang) * spd,
                vy: -35 - Math.random() * 55,
                r: 3.4 + Math.random() * 1.8,
                color: wasIgnited
                  ? s % 2 === 0
                    ? '#fb923c'
                    : '#fde047'
                  : s % 3 === 0
                  ? '#e0e7ff'
                  : '#a78bfa',
                age: 0,
                life: 0.45 + Math.random() * 0.22,
                kind: 'shard',
                gravity: 220,
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 10,
              });
            }
          }
        } else {
          cr.foamAge += dt;
          const foamResist = CREATURES[cr.type].slowResist || 0;
          const foamMult = 1 - cr.foamSlow * (1 - foamResist);
          if (foamMult < cr.slowMult) cr.slowMult = foamMult;
          if (cr.foamBurnDps > 0 && cr.foamAge >= 2.0) {
            if (!cr.foamIgnited) {
              cr.foamIgnited = true;
              const isBoss = Boolean(CREATURES[cr.type].isBoss);
              const flareY = cr.y - (isBoss ? 52 : 34);
              this.spawnExplosion(cr.x, flareY, 36, 'fire', { shake: 0 });
              this.rings.push({
                x: cr.x,
                y: flareY,
                r0: 8,
                r1: 36,
                color: '#f97316',
                lineWidth: 3.5,
                age: 0,
                life: 0.28,
                fillAlpha: 0.16,
              });
            }
            if (!this.isCalmMotion() && Math.random() < dt * 8.5) {
              const isBoss = Boolean(CREATURES[cr.type].isBoss);
              const roll = Math.random();
              this.pushParticle({
                x: cr.x + (Math.random() - 0.5) * (isBoss ? 36 : 22),
                y: cr.y - (isBoss ? 46 : 28) + (Math.random() - 0.5) * 14,
                vx: (Math.random() - 0.5) * 20,
                vy: -32 - Math.random() * 28,
                r: 2.3 + Math.random() * 1.5,
                color: roll < 0.45 ? '#ef4444' : roll < 0.82 ? '#f97316' : '#fbbf24',
                age: 0,
                life: 0.42 + Math.random() * 0.24,
                kind: 'dot',
                glow: true,
                gravity: -22,
              });
            }
            this.damageCreature(cr, cr.foamBurnDps * dt, {
              damageType: 'fire',
              isDot: true,
              source: 'foam',
              sourceDef: cr.foamSourceDef || undefined,
            });
            if (!cr.alive) continue;
          }
        }
      }
      if (cr.armorShredTimer > 0) {
        cr.armorShredTimer = Math.max(0, cr.armorShredTimer - dt);
      }
      // S-420: a solid creature of sand turns back to sand. The look follows in about 0.3 s, so nothing blinks.
      if (CREATURES[cr.type].phase || cr.type === 'vaultkeeper') {
        // S-437: the Vault Keeper's Sand Form runs out. Its look fades to sand and back over about half a second.
        if ((cr.sandT || 0) > 0) cr.sandT = Math.max(0, (cr.sandT || 0) - dt);
        if (cr.type === 'vaultkeeper') {
          const toSand = (cr.sandT || 0) > 0 && !((cr.solidT || 0) > 0);
          cr.sandVis = Math.max(0, Math.min(1, (cr.sandVis || 0) + (toSand ? dt / 0.5 : -dt / 0.5)));
        }
        if ((cr.solidT || 0) > 0) cr.solidT = Math.max(0, (cr.solidT || 0) - dt);
        cr.solidVis = Math.max(0, Math.min(1, (cr.solidVis || 0) + ((cr.solidT || 0) > 0 ? dt / 0.3 : -dt / 0.3)));
        // S-423 look: up to 4 loose sand grains trail behind a sand creature while it is sand, fading in 0.6s (off in calm motion).
        if (this.isCalmMotion()) {
          cr.sandGrains = undefined;
        } else {
          const grains = cr.sandGrains;
          if (grains) {
            for (let gi = grains.length - 1; gi >= 0; gi--) {
              const g = grains[gi];
              g.age += dt;
              if (g.age >= g.life) {
                grains.splice(gi, 1);
              } else {
                g.x += g.vx * dt;
                g.y += g.vy * dt;
                g.vy += (cr.type === 'riftwraith' ? -5 : 16) * dt;
              }
            }
          }
          cr.sandGrainCd = Math.max(0, (cr.sandGrainCd || 0) - dt);
          const maxGrains = cr.type === 'vaultkeeper' ? 8 : 4;
          if (cr.sandGrainCd <= 0 && (cr.solidVis || 0) < 0.7 && (cr.type !== 'vaultkeeper' || (cr.sandVis || 0) > 0.25) && cr.freezeTimer <= 0 && (cr.sandGrains?.length || 0) < maxGrains) {
            const list = cr.sandGrains || (cr.sandGrains = []);
            const spd = Math.hypot(cr.vx, cr.vy);
            const bx = spd > 1 ? -cr.vx / spd : cr.vx < 0 ? 1 : -1;
            const by = spd > 1 ? -cr.vy / spd : 0;
            // S-455 look (was S-452 look): a Rift Wraith trails up to 4 soft violet wisps that drift and fade in 0.6s.
            const isRiftWraith = cr.type === 'riftwraith';
            const palette = isRiftWraith ? ['#c4b5fd', '#a78bfa', '#7c3aed'] : ['#f5e1bc', '#e4c38c', '#cfa468'];
            list.push({
              x:
                cr.x +
                bx * (cr.type === 'vaultkeeper' ? 14 + Math.random() * 24 : isRiftWraith ? 10 + Math.random() * 14 : 8 + Math.random() * 14) +
                (Math.random() - 0.5) * (cr.type === 'vaultkeeper' ? 26 : 10),
              y: cr.y - (cr.type === 'vaultdrake' ? 36 : cr.type === 'vaultkeeper' ? 16 : isRiftWraith ? 18 : 12) - Math.random() * (cr.type === 'vaultkeeper' ? 114 : isRiftWraith ? 48 : 46),
              vx: bx * (isRiftWraith ? 14 + Math.random() * 12 : 12 + Math.random() * 14) + (Math.random() - 0.5) * 7,
              vy: by * 6 + (isRiftWraith ? -6 - Math.random() * 8 : (Math.random() - 0.5) * 10),
              age: 0,
              life: 0.6,
              r: cr.type === 'vaultkeeper' ? 1.9 + Math.random() * 1.2 : isRiftWraith ? 5.2 + Math.random() * 2.8 : 1.6 + Math.random() * 1.1,
              color: palette[Math.floor(Math.random() * palette.length)],
            });
            cr.sandGrainCd = cr.type === 'vaultkeeper' ? 0.085 + Math.random() * 0.045 : 0.16 + Math.random() * 0.08;
          }
        }
      }
      // S-386: the broken rune shell grows back. The ring fades out in about 0.4 s and in again in about 0.8 s.
      if (CREATURES[cr.type].runeShield) {
        if ((cr.runeDown || 0) > 0) cr.runeDown = Math.max(0, (cr.runeDown || 0) - dt);
        if ((cr.runeGlint || 0) > 0) cr.runeGlint = Math.max(0, (cr.runeGlint || 0) - dt);
        if ((cr.runeBreakT || 0) > 0) cr.runeBreakT = Math.max(0, (cr.runeBreakT || 0) - dt);
        const up = !((cr.runeDown || 0) > 0);
        cr.runeVis = Math.max(0, Math.min(1, (cr.runeVis ?? 1) + (up ? dt / 0.8 : -dt / 0.4)));
      }
      if (cr.corrodeTimer > 0) {
        cr.corrodeTimer = Math.max(0, cr.corrodeTimer - dt);
        if (!this.isCalmMotion() && Math.random() < dt * 5) {
          this.pushParticle({
            x: cr.x + (Math.random() - 0.5) * 20,
            y: cr.y - 16 - Math.random() * 20,
            vx: (Math.random() - 0.5) * 10,
            vy: 24 + Math.random() * 20,
            r: 2.3 + Math.random() * 1.4,
            color: '#84cc16',
            age: 0,
            life: 0.36 + Math.random() * 0.16,
            kind: 'dot',
            gravity: 65,
            drag: 0.6,
          });
        }
      }
      if (cr.burnTimer > 0) {
        cr.burnTimer = Math.max(0, cr.burnTimer - dt);
      }
      // S-400: the Gamma Ray's glow goes on hurting a creature wherever it walks. No armor stops it. The Lab does the same.
      if ((cr.glowT || 0) > 0) {
        cr.glowT = Math.max(0, (cr.glowT || 0) - dt);
        // S-469: a level may weaken the glow (trapPower.gammaray). The ray's own hit stays.
        this.damageCreature(cr, (cr.glowDps || 0) * trapPowerFor(this.level, 'gammaray') * dt, { damageType: 'true', isDot: true, source: 'gammaray', sourceDef: cr.glowSource || undefined });
        if (!cr.alive) continue;
      }
      // S-236: a cooled Magma Slug cannot heal.
      if ((cr.cooledTimer || 0) > 0) {
        cr.cooledTimer = Math.max(0, (cr.cooledTimer || 0) - dt);
      }
      const crCfg = CREATURES[cr.type];
      if (crCfg.regen && crCfg.regen > 0 && cr.corrodeTimer <= 0 && cr.burnTimer <= 0 && !((cr.cooledTimer || 0) > 0)) {
        if (cr.hp < cr.maxHp) {
          cr.hp = Math.min(cr.maxHp, cr.hp + crCfg.regen * cr.maxHp * dt);
          if (!this.isCalmMotion() && Math.random() < dt * 5.5) {
            this.pushParticle({
              x: cr.x + (Math.random() - 0.5) * 26,
              y: cr.y - 22 - Math.random() * 24,
              vx: (Math.random() - 0.5) * 8,
              vy: -28 - Math.random() * 18,
              r: 4.4 + Math.random() * 1.4,
              color: '#4ade80',
              age: 0,
              life: 0.62 + Math.random() * 0.2,
              kind: 'plus',
              gravity: 0,
              drag: 0.35,
            });
          }
        }
      }
      if ((cr.frostWard || 0) > 0) cr.frostWard = Math.max(0, (cr.frostWard || 0) - dt);
      if ((cr.swoopTimer || 0) > 0) cr.swoopTimer = Math.max(0, (cr.swoopTimer || 0) - dt);
      if ((cr.netCool || 0) > 0) cr.netCool = Math.max(0, (cr.netCool || 0) - dt);
      if ((cr.netVisualTimer || 0) > 0) cr.netVisualTimer = Math.max(0, (cr.netVisualTimer || 0) - dt);
      if ((cr.netBarbedTimer || 0) > 0) cr.netBarbedTimer = Math.max(0, (cr.netBarbedTimer || 0) - dt);
      if (cr.shieldTimer > 0) {
        cr.shieldTimer = Math.max(0, cr.shieldTimer - dt);
      }
      if (cr.pullImmuneTimer > 0) {
        cr.pullImmuneTimer = Math.max(0, cr.pullImmuneTimer - dt);
      }
      if (cr.freezeImmuneTimer > 0) {
        cr.freezeImmuneTimer = Math.max(0, cr.freezeImmuneTimer - dt);
      }
      // S-163: Harpoon pin timers (a landed or grounded flier drops the pin).
      if ((cr.pinCd || 0) > 0) cr.pinCd = Math.max(0, (cr.pinCd || 0) - dt);
      if ((cr.pinTimer || 0) > 0) {
        cr.pinTimer = this.isFlying(cr) ? Math.max(0, (cr.pinTimer || 0) - dt) : 0;
        if (cr.pinTimer > 0 && cr.pinBy && !this.isCalmMotion()) {
          // S-163 look: AI Studio may restyle (the harpoon line holding the flier)
          this.lightningArcs.push({
            points: [
              { x: cr.pinBy.pad.x, y: cr.pinBy.pad.y - 58 },
              { x: cr.x, y: cr.y - 34 },
            ],
            color: '#c8a675',
            coreColor: '#f3e4c6',
            width: 2.6,
            age: 0,
            life: 0.055,
            style: 'harpoon_pin',
          });
        }
      }
      if (cr.resistTextCd > 0) {
        cr.resistTextCd = Math.max(0, cr.resistTextCd - dt);
      }
      if ((cr.shieldShimmerTimer || 0) > 0) {
        cr.shieldShimmerTimer = Math.max(0, (cr.shieldShimmerTimer || 0) - dt);
      }
      if ((cr.knockVisT || 0) > 0) {
        cr.knockVisT = Math.max(0, (cr.knockVisT || 0) - dt);
        if (cr.knockVisT === 0) {
          cr.knockVisOx = 0;
          cr.knockVisOy = 0;
        }
      }
      if ((cr.zapSparkTimer || 0) > 0) {
        cr.zapSparkTimer = Math.max(0, (cr.zapSparkTimer || 0) - dt);
      }
      if ((cr.zapSparkCd || 0) > 0) {
        cr.zapSparkCd = Math.max(0, (cr.zapSparkCd || 0) - dt);
      }
      if ((cr.noEffectTextCd || 0) > 0) {
        cr.noEffectTextCd = Math.max(0, (cr.noEffectTextCd || 0) - dt);
      }
      if ((cr.airshipDropT || 0) > 0) {
        cr.airshipDropT = Math.max(0, (cr.airshipDropT || 0) - dt);
      }
      if ((cr.escortLaunchT || 0) > 0) {
        cr.escortLaunchT = Math.max(0, (cr.escortLaunchT || 0) - dt);
        if (cr.escortLaunchT === 0) {
          cr.escortLaunchOx = 0;
          cr.escortLaunchOy = 0;
          cr.escortLaunchArcX = 0;
        }
      }
      // S-320 / S-389 look-only: Cloud Ray and Glyph Wisp fade in smoothly over ~0.3s; Glyph Wisp keeps a short soft teal
      // trail only while visible (no trail when hidden or in calm motion).
      if (cr.type === 'cloudray' || cr.type === 'glyphwisp' || cr.type === 'shadowtwin' || cr.type === 'shadelord') {
        const canSee = this.canTarget(cr);
        const targetAlpha = canSee ? 1 : 0.35;
        if (cr.camoVisAlpha === undefined) {
          cr.camoVisAlpha = targetAlpha;
        } else {
          const step = (0.65 / 0.3) * dt;
          if (targetAlpha > cr.camoVisAlpha) {
            cr.camoVisAlpha = Math.min(targetAlpha, cr.camoVisAlpha + step);
          } else if (targetAlpha < cr.camoVisAlpha) {
            cr.camoVisAlpha = Math.max(targetAlpha, cr.camoVisAlpha - step);
          }
        }
        if (cr.type === 'glyphwisp') {
          const visibleNow =
            !this.isCalmMotion() &&
            !this.focusMode &&
            canSee &&
            (this.difficulty === 'easy' || (cr.camoVisAlpha ?? 0) >= 0.78);
          if (!visibleNow) {
            cr.wispTrail = undefined;
          } else {
            const trail = cr.wispTrail || (cr.wispTrail = []);
            const last = trail[trail.length - 1];
            if (!last || Math.hypot(cr.x - last.x, cr.y - last.y) >= 6.5) {
              trail.push({ x: cr.x, y: cr.y });
              if (trail.length > 5) trail.shift();
            }
          }
        }
      }

      // S-268: the charge. A stun or a Golem hold ends the sprint at once and starts the rest; a sprint that runs out
      // starts the rest too. During the sprint the Rock Charger kicks up dust (S-268 look: AI Studio may restyle).
      if ((cr.chargeT || 0) > 0) {
        if (cr.freezeTimer > 0 || cr.heldBy) {
          cr.chargeT = 0;
          cr.chargeRest = CHARGE_RULES.restSeconds;
        } else {
          cr.chargeT = Math.max(0, (cr.chargeT || 0) - dt);
          if (cr.chargeT === 0) cr.chargeRest = CHARGE_RULES.restSeconds;
          if (!this.isCalmMotion() && Math.random() < dt * 18) {
            const spd = Math.hypot(cr.vx, cr.vy);
            const bx = spd > 1 ? -cr.vx / spd : -1;
            const by = spd > 1 ? -cr.vy / spd : 0;
            const dustTone = Math.random() < 0.72 ? '#a8a29e' : '#78716c';
            this.pushParticle({
              x: cr.x + bx * (14 + Math.random() * 10) + (Math.random() - 0.5) * 12,
              y: cr.y + 4 + by * (8 + Math.random() * 6) + (Math.random() - 0.5) * 6,
              vx: bx * (22 + Math.random() * 16) + (Math.random() - 0.5) * 10,
              vy: by * (14 + Math.random() * 10) - 8 - Math.random() * 10,
              r: 3.2 + Math.random() * 2.6,
              color: dustTone,
              age: 0,
              life: 0.36 + Math.random() * 0.24,
              kind: 'dot',
            });
          }
        }
      } else if ((cr.chargeRest || 0) > 0) {
        cr.chargeRest = Math.max(0, (cr.chargeRest || 0) - dt);
      }

      // S-281 look-only timers and ambient embers/smoke (off in calm motion)
      if ((cr.slamT || 0) > 0) cr.slamT = Math.max(0, (cr.slamT || 0) - dt);
      if ((cr.emergeT || 0) > 0) cr.emergeT = Math.max(0, (cr.emergeT || 0) - dt);
      // S-529 look-only: Heart of the Rift ~1s climb out of the pit, and slow once-per-threshold widening of its one crack under 2/3 and 1/3 HP.
      if ((cr.heartClimbT || 0) > 0) cr.heartClimbT = Math.max(0, (cr.heartClimbT || 0) - dt);
      if (cr.type === 'heartrift') {
        const hpFrac = cr.hp / Math.max(1, cr.maxHp);
        const stage = hpFrac < HEART_RULES.callAt[1] ? 2 : hpFrac < HEART_RULES.callAt[0] ? 1 : 0;
        const target = Math.max(cr.heartCrackStage || 0, stage);
        cr.heartCrackStage = target;
        const cur = cr.heartCrackVis || 0;
        if (cur < target) {
          cr.heartCrackVis = this.isCalmMotion() ? target : Math.min(target, cur + dt / 1.15);
        }
      }
      if (!this.isCalmMotion()) {
        if (cr.type === 'ashtitan') {
          // Slow dark ash smoke drifting up from the Titan's shoulders
          if (Math.random() < dt * 5.5) {
            const side = Math.random() < 0.5 ? -1 : 1;
            this.pushParticle({
              x: cr.x + side * (24 + Math.random() * 14),
              y: cr.y - 98 - Math.random() * 14,
              vx: side * (5 + Math.random() * 8) + (Math.random() - 0.5) * 6,
              vy: -14 - Math.random() * 10,
              r: 6.5 + Math.random() * 4.5,
              color: Math.random() < 0.6 ? 'rgba(41, 37, 36, 0.5)' : 'rgba(68, 64, 60, 0.42)',
              age: 0,
              life: 1.05 + Math.random() * 0.45,
              kind: 'smoke',
              drag: 0.6,
            });
          }
          if (Math.random() < dt * 2.4) {
            const side = Math.random() < 0.5 ? -1 : 1;
            this.pushParticle({
              x: cr.x + side * (18 + Math.random() * 16),
              y: cr.y - 94 - Math.random() * 12,
              vx: (Math.random() - 0.5) * 14,
              vy: -20 - Math.random() * 16,
              r: 2.0 + Math.random() * 1.4,
              color: Math.random() < 0.5 ? '#fb923c' : '#fde047',
              age: 0,
              life: 0.55 + Math.random() * 0.3,
              kind: 'dot',
              glow: true,
            });
          }
        } else if (cr.type === 'fireelemental' && cr.freezeTimer <= 0 && Math.random() < dt * 6.5) {
          // A few rising embers as the Fire Elemental moves
          this.pushParticle({
            x: cr.x + (Math.random() - 0.5) * 26,
            y: cr.y - 18 - Math.random() * 44,
            vx: (Math.random() - 0.5) * 18,
            vy: -20 - Math.random() * 20,
            r: 1.9 + Math.random() * 1.4,
            color: Math.random() < 0.45 ? '#fde047' : '#fb923c',
            age: 0,
            life: 0.4 + Math.random() * 0.28,
            kind: 'dot',
            glow: true,
          });
        }
      }

      if (cr.freezeTimer > 0) {
        cr.freezeTimer = Math.max(0, cr.freezeTimer - dt);
        if (cr.freezeTimer <= 0) {
          cr.shockStunned = false;
          cr.timeLocked = false;
        }
        continue;
      }

      // Forge Weaver: periodic Golden Forge Pulse heals & shields up to 3 nearby allies.
      // S-183: every healer (the Siren too) pulses the same way (HEALER_RULES). The Weaver's pulse is gold; the
      // Siren's is a soft teal ring, and the creatures it heals flash teal. No sound (Claude's pick, Mr. Scott Dec 12).
      if (isHealer(cr.type, crCfg)) {
        cr.abilityCd -= dt;
        if (cr.abilityCd <= 0) {
          cr.abilityCd = HEALER_RULES.every;
          const auraR = HEALER_RULES.range * this.RANGE_UNIT_PX;
          const allies = this.creatures
            .filter(
              (a) =>
                a.alive &&
                a !== cr &&
                Math.hypot(a.x - cr.x, a.y - cr.y) <= auraR
            )
            .sort((a, b) => a.hp / Math.max(1, a.maxHp) - b.hp / Math.max(1, b.maxHp))
            .slice(0, HEALER_RULES.count);
          if (allies.length > 0) {
            // S-183 look: AI Studio may restyle (the Siren's teal ring and flash)
            const teal = cr.type !== 'weaver';
            this.rings.push({
              x: cr.x,
              y: cr.y - 24,
              r0: 12,
              r1: auraR * 0.72,
              color: teal ? '#2dd4bf' : '#fbbf24',
              lineWidth: 3.5,
              age: 0,
              life: 0.48,
              fillAlpha: 0.08,
            });
            for (const ally of allies) {
              const healAmt = Math.max(HEALER_RULES.minHeal, Math.round(ally.maxHp * HEALER_RULES.healShare));
              ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
              ally.shieldTimer = Math.max(ally.shieldTimer, HEALER_RULES.shieldSeconds);
              this.spawnBurst(ally.x, ally.y - 28, teal ? '#5eead4' : '#fde047', 6);
              this.spawnFloatingText(ally.x, ally.y - 54, `+${healAmt}`, teal ? '#99f6e4' : '#fde047', 0.9);
            }
          }
        }
      } else if (crCfg.frostWard) {
        // S-152B Frost Witch: Frost Ward on up to 3 nearby creatures (the boss first, then the toughest).
        // She cannot ward herself or another Witch.
        cr.abilityCd -= dt;
        if (cr.abilityCd <= 0) {
          cr.abilityCd = FROSTFANG_RULES.wardEvery;
          const auraR = FROSTFANG_RULES.wardRange * this.RANGE_UNIT_PX;
          const allies = this.creatures
            .filter(
              (a) =>
                a.alive &&
                a !== cr &&
                !CREATURES[a.type].frostWard &&
                Math.hypot(a.x - cr.x, a.y - cr.y) <= auraR
            )
            .sort(
              (a, b) =>
                (CREATURES[b.type].isBoss ? 1 : 0) - (CREATURES[a.type].isBoss ? 1 : 0) || b.maxHp - a.maxHp
            )
            .slice(0, FROSTFANG_RULES.wardCount);
          for (const ally of allies) {
            ally.frostWard = Math.max(ally.frostWard || 0, FROSTFANG_RULES.wardSeconds);
          }
          if (allies.length > 0) {
            // S-152B look: AI Studio may restyle
            this.rings.push({
              x: cr.x,
              y: cr.y - 20,
              r0: 10,
              r1: auraR * 0.7,
              color: '#7dd3fc',
              lineWidth: 3,
              age: 0,
              life: 0.45,
              fillAlpha: 0.06,
            });
          }
        }
      } else if (crCfg.jam) {
        // S-330 Hornet Drone: every jam.every seconds it jams the closest tower (kind 'tower', never a road defender)
        // within jam.range for jam.seconds. It skips a tower that is already jammed or frozen. If no tower is in reach
        // it tries again next frame. Same rule as the Balance Lab.
        cr.abilityCd -= dt;
        if (cr.abilityCd <= 0) {
          const jam = crCfg.jam;
          const reach = jam.range * this.RANGE_UNIT_PX;
          let best: DefenderRuntime | null = null;
          let bestD = Infinity;
          for (const d of this.defenders) {
            if (DEFENDERS[d.type]?.kind !== 'tower' || (d.jamTimer || 0) > 0 || (d.frozenTimer || 0) > 0) continue;
            const dd = Math.hypot(d.pad.x - cr.x, d.pad.y - cr.y);
            if (dd <= reach && dd < bestD) {
              bestD = dd;
              best = d;
            }
          }
          if (best) {
            best.jamTimer = jam.seconds;
            cr.abilityCd = jam.every;
            // S-334 look: thin yellow line from Hornet Drone to jammed tower that fades in ~0.3s (no flashing)
            const droneFaceLeft = cr.vx < -0.05;
            this.lightningArcs.push({
              points: [
                { x: cr.x + (droneFaceLeft ? -14 : 14), y: cr.y - (cr.type === 'gloommoth' ? 20 : 36) }, // S-505: a moth is on the ground
                { x: best.pad.x, y: best.pad.y - 44 },
              ],
              color: '#facc15',
              coreColor: '#fef08a',
              width: 2.2,
              age: 0,
              life: 0.3,
              style: 'hornet_jam',
            });
            // Subtle non-flashing pale yellow ring on the tower
            this.rings.push({
              x: best.pad.x,
              y: best.pad.y - 34,
              r0: this.isCalmMotion() ? 36 : 10,
              r1: 36,
              color: '#fde047',
              lineWidth: 2.4,
              age: 0,
              life: 0.32,
              fillAlpha: 0.08,
              still: this.isCalmMotion(),
            });
          }
        }
      } else if (cr.type === 'frostwyrm') {
        // S-152B The Frostfang Wyrm. Frost Breath: freezes the closest tower in reach (not traps) and swoops to the
        // ground. Torn wing: under 3/4 health it lands for good. Witch call: at 2/3 and 1/3 health, 2 Frost Witches.
        cr.abilityCd -= dt;
        if (cr.abilityCd <= 0) {
          const reach = FROSTFANG_RULES.breathRange * this.RANGE_UNIT_PX;
          let best: DefenderRuntime | null = null;
          let bestD = Infinity;
          for (const d of this.defenders) {
            if (d.type === 'spike' || d.type === 'fog' || d.type === 'shocktrap' || (d.frozenTimer || 0) > 0) continue;
            const dd = Math.hypot(d.pad.x - cr.x, d.pad.y - cr.y);
            if (dd <= reach && dd < bestD) {
              bestD = dd;
              best = d;
            }
          }
          if (best) {
            best.frozenTimer = FROSTFANG_RULES.breathFreeze;
            cr.abilityCd = FROSTFANG_RULES.breathEvery;
            cr.swoopTimer = FROSTFANG_RULES.swoopSeconds;
            // S-152B look: AI Studio may restyle
            this.rings.push({
              x: best.pad.x,
              y: best.pad.y - 30,
              r0: 8,
              r1: 46,
              color: '#bae6fd',
              lineWidth: 4,
              age: 0,
              life: 0.5,
              fillAlpha: 0.18,
            });
            this.spawnFloatingText(cr.x, cr.y - 96, 'FROST BREATH!', '#7dd3fc', 1.2);
            this.spawnFloatingText(best.pad.x, best.pad.y - 84, 'FROZEN', '#bae6fd', 1.0);
            sound.sfx('frost', 120);
          }
        }
        const frac = cr.hp / Math.max(1, cr.maxHp);
        if (!cr.landed && frac < FROSTFANG_RULES.landAt) {
          cr.landed = true;
          // S-152B look: AI Studio may restyle
          this.shakeTimer = Math.max(this.shakeTimer, 0.3);
          this.shakeStrength = Math.max(this.shakeStrength, 7);
          this.spawnBurst(cr.x, cr.y - 10, '#bae6fd', 16);
          this.spawnFloatingText(cr.x, cr.y - 110, 'TORN WING! IT IS ON THE GROUND', '#fbbf24', 1.2);
        }
        const calls = FROSTFANG_RULES.callCount;
        if (
          (cr.summonsUsed === 0 && frac < FROSTFANG_RULES.callAt[0]) ||
          (cr.summonsUsed === calls && frac < FROSTFANG_RULES.callAt[1])
        ) {
          cr.summonsUsed += calls;
          for (let k = 0; k < calls; k++) {
            this.spawnCreature('frostwitch', FROSTFANG_RULES.callHp, Math.max(0.01, cr.s - 0.02), k === 0 ? -18 : 18, false, cr.pathIdx);
          }
          // S-152B look: AI Studio may restyle
          this.spawnFloatingText(cr.x, cr.y - 124, 'WITCH CALL!', '#c4b5fd', 1.1);
        }
      } else if (cr.type === 'leviathan') {
        // S-204 The Leviathan. Deep Call: under each share of its health in LEVIATHAN_RULES.callAt it calls callCount Eel Strikes beside it.
        const frac = cr.hp / Math.max(1, cr.maxHp);
        const k = cr.summonsUsed / Math.max(1, LEVIATHAN_RULES.callCount);
        if (k < LEVIATHAN_RULES.callAt.length && frac < LEVIATHAN_RULES.callAt[k]) {
          cr.summonsUsed += LEVIATHAN_RULES.callCount;
          for (let j = 0; j < LEVIATHAN_RULES.callCount; j++) {
            this.spawnCreature('eelstrike', LEVIATHAN_RULES.callHp, Math.max(0.01, cr.s - 0.02), (j - 1) * 18, false, cr.pathIdx);
          }
          // S-204 look: AI Studio may restyle
          this.spawnBurst(cr.x, cr.y - 10, '#38bdf8', 14);
          this.spawnFloatingText(cr.x, cr.y - 124, 'DEEP CALL!', '#7dd3fc', 1.1);
        }
      } else if (cr.type === 'overlord') {
        // S-362 The Skyport Overlord. Escort Call: under each share of its health in OVERLORD_RULES.callAt it sends out
        // callCount Escort Gunships beside it. Same rule as the Balance Lab.
        const frac = cr.hp / Math.max(1, cr.maxHp);
        const k = cr.summonsUsed / Math.max(1, OVERLORD_RULES.callCount);
        if (k < OVERLORD_RULES.callAt.length && frac < OVERLORD_RULES.callAt[k]) {
          const calm = this.isCalmMotion();
          cr.summonsUsed += OVERLORD_RULES.callCount;
          for (let j = 0; j < OVERLORD_RULES.callCount; j++) {
            this.spawnCreature('gunship', OVERLORD_RULES.callHp, Math.max(0.01, cr.s - 0.02), (j - 0.5) * 22, false, cr.pathIdx);
            const gs = this.creatures[this.creatures.length - 1];
            if (gs && gs.type === 'gunship' && !calm) {
              // S-365 look: Escort Gunships fly out from behind the Overlord's back, one to each side, over ~0.6s (drawing offset only).
              const side = j === 0 ? -1 : 1;
              const backX = cr.x + (cr.vx < -0.05 ? 10 : -10);
              const backY = cr.y - 46;
              gs.escortLaunchT = 0.6;
              gs.escortLaunchOx = backX - gs.x;
              gs.escortLaunchOy = backY - gs.y;
              gs.escortLaunchArcX = side * 34;
            }
          }
          // S-365 look (was S-362 look): keep "ESCORT CALL!" above the boss (no flashing; gentle particles off in calm motion)
          if (!calm) {
            this.spawnBurst(cr.x, cr.y - 60, '#93c5fd', 10);
          }
          this.spawnFloatingText(cr.x, cr.y - 124, 'ESCORT CALL!', '#bfdbfe', 1.1);
        }
      } else if (cr.type === 'vaultkeeper') {
        // S-437 The Vault Keeper. Sand Form: under each share of its health in KEEPER_RULES.sandAt it turns to sand for
        // sandSeconds, once each. Same rule as the Balance Lab. The look is a slow fade (sandVis), never a flash.
        const k = cr.summonsUsed;
        if (k < KEEPER_RULES.sandAt.length && cr.hp / Math.max(1, cr.maxHp) < KEEPER_RULES.sandAt[k]) {
          cr.summonsUsed += 1;
          cr.sandT = KEEPER_RULES.sandSeconds;
          this.spawnFloatingText(cr.x, cr.y - 124, 'TURNS TO SAND!', '#f5e1bc', 1.1);
        }
      } else if (cr.type === 'heartrift') {
        // S-526 The Heart of the Rift. The call: under each share of its health in HEART_RULES.callAt one Rift Champion steps out of each
        // side rift. Same rule as the Balance Lab. No flash and no shake.
        const k = cr.summonsUsed;
        if (k < HEART_RULES.callAt.length && cr.hp / Math.max(1, cr.maxHp) < HEART_RULES.callAt[k]) {
          cr.summonsUsed += 1;
          for (const road of HEART_RULES.callRoads) {
            this.spawnCreature('riftchampion', HEART_RULES.callHp, 0, 0, false, road);
            const at = this.paths[road].pointAt(0.03);
            this.spawnFloatingText(at.x, at.y + 24, 'CHAMPION!', '#ddd6fe', 1.1);
            // S-529 look: one thin pale violet line of light runs from the Heart to each side rift and fades once in 0.5s.
            const rp = this.riftsPos[road] || this.paths[road].pointAt(0);
            this.heartCallLines.push({
              sx: cr.x,
              sy: cr.y - 84,
              tx: rp.x,
              ty: rp.y,
              age: 0,
              life: 0.5,
            });
          }
          this.spawnFloatingText(cr.x, cr.y - 128, 'IT CALLS FOR HELP!', '#ddd6fe', 1.1);
        }
      } else if (cr.type === 'ashtitan') {
        // S-279 The Ashfall Titan. Eruption: under each share of its health in ERUPTION_RULES.callAt it slams the ground.
        // Fire Elementals climb out beside it, and every tower (not traps) close by freezes.
        const frac = cr.hp / Math.max(1, cr.maxHp);
        const k = cr.summonsUsed / Math.max(1, ERUPTION_RULES.callCount);
        if (k < ERUPTION_RULES.callAt.length && frac < ERUPTION_RULES.callAt[k]) {
          const calm = this.isCalmMotion();
          cr.summonsUsed += ERUPTION_RULES.callCount;
          for (let j = 0; j < ERUPTION_RULES.callCount; j++) {
            this.spawnCreature('fireelemental', ERUPTION_RULES.callHp, Math.max(0.01, cr.s - 0.02), (j - 0.5) * 22, false, cr.pathIdx);
            // S-281 look: newly summoned Fire Elementals climb out of molten fissures
            const fe = this.creatures[this.creatures.length - 1];
            if (fe && fe.type === 'fireelemental') {
              fe.emergeT = 0.55;
              this.rings.push({
                x: fe.x,
                y: fe.y,
                r0: 6,
                r1: 26,
                color: '#fb923c',
                lineWidth: 3,
                age: 0,
                life: 0.55,
                fillAlpha: 0.22,
                still: calm,
              });
            }
          }
          for (const d of this.defenders) {
            if (d.type === 'spike' || d.type === 'fog' || d.type === 'shocktrap') continue;
            if (Math.hypot(d.pad.x - cr.x, d.pad.y - cr.y) <= ERUPTION_RULES.freezeRange * this.RANGE_UNIT_PX) {
              d.frozenTimer = Math.max(d.frozenTimer || 0, ERUPTION_RULES.freezeSeconds);
              this.spawnFloatingText(d.pad.x, d.pad.y - 84, 'FROZEN', '#bae6fd', 1.0);
            }
          }
          // S-281 look (was S-279 look): Titan slams the ground, cracks and embers fly out to the edge of the ring
          const slamR = ERUPTION_RULES.freezeRange * this.RANGE_UNIT_PX;
          cr.slamT = 0.48;
          if (!calm) {
            this.shakeTimer = Math.max(this.shakeTimer, 0.3);
            this.shakeStrength = Math.max(this.shakeStrength, 7);
            const burstCount = 14;
            for (let m = 0; m < burstCount; m++) {
              const ang = (m / burstCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.26;
              const spd = (slamR * (0.95 + Math.random() * 0.35)) / 0.52;
              const isShard = m % 3 === 0;
              this.pushParticle({
                x: cr.x + Math.cos(ang) * 14,
                y: cr.y + Math.sin(ang) * 9,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd * 0.68 - (isShard ? 46 : 26),
                r: isShard ? 3.8 + Math.random() * 2.0 : 2.6 + Math.random() * 1.8,
                color: isShard ? '#44403c' : m % 2 === 0 ? '#fde047' : '#fb923c',
                age: 0,
                life: 0.48 + Math.random() * 0.22,
                kind: isShard ? 'shard' : 'streak',
                glow: !isShard,
                gravity: isShard ? 140 : 48,
                drag: 1.35,
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 9,
              });
            }
          }
          this.rings.push({
            x: cr.x,
            y: cr.y,
            r0: 20,
            r1: slamR,
            color: '#fb923c',
            lineWidth: 6.5,
            age: 0,
            life: 0.72,
            fillAlpha: 0.16,
            still: calm,
            eruptionCracks: true,
          });
          this.spawnFloatingText(cr.x, cr.y - 124, 'ERUPTION!', '#fdba74', 1.1);
          sound.sfx('explosion', 55);
        }
      } else if (cr.type === 'ironwarden') {
        // The Iron Warden boss: periodic Iron Aegis warhammer slam shields nearby escorts & spawns Cinder Imps
        cr.abilityCd -= dt;
        if (cr.abilityCd <= 0) {
          cr.abilityCd = 6.5;
          const slamR = 3.4 * this.RANGE_UNIT_PX;
          this.shakeTimer = Math.max(this.shakeTimer, 0.25);
          this.shakeStrength = Math.max(this.shakeStrength, 6);
          this.rings.push({
            x: cr.x,
            y: cr.y - 18,
            r0: 18,
            r1: slamR,
            color: '#fb923c',
            lineWidth: 5,
            age: 0,
            life: 0.58,
            fillAlpha: 0.12,
          });
          this.spawnFloatingText(cr.x, cr.y - 96, 'IRON AEGIS!', '#fb923c', 1.25);
          for (const ally of this.creatures) {
            if (!ally.alive || ally === cr) continue;
            if (Math.hypot(ally.x - cr.x, ally.y - cr.y) <= slamR) {
              ally.shieldTimer = Math.max(ally.shieldTimer, 3.5);
              this.spawnBurst(ally.x, ally.y - 24, '#fbbf24', 5);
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
                k === 0 ? -18 : 18,
                false,
                cr.pathIdx
              );
            }
          }
        }
      }

      if (cr.dashTimer > 0) {
        cr.dashTimer = Math.max(0, cr.dashTimer - dt);
        if (Math.random() < dt * 16) {
          this.particles.push({
            x: cr.x - cr.vx * 18 + (Math.random() - 0.5) * 14,
            y: cr.y - 26 + (Math.random() - 0.5) * 16,
            vx: -cr.vx * 45,
            vy: -cr.vy * 45 - 8,
            r: 2.8 + Math.random() * 2.2,
            color: '#67e8f9',
            age: 0,
            life: 0.32,
            glow: true,
          });
        }
      }

      if (cr.type === 'galewraith' && !cr.heldBy) {
        cr.abilityCd -= dt;
        // Gale Wraith triggers a Wind Dash speed burst unless chilled/snared
        if (cr.abilityCd <= 0 && cr.slowTimer <= 0 && cr.s > 0.04 && cr.s < 0.9) {
          cr.abilityCd = 4.8;
          cr.dashTimer = 1.15;
          this.rings.push({
            x: cr.x,
            y: cr.y - 24,
            r0: 10,
            r1: 48,
            color: '#67e8f9',
            lineWidth: 3.5,
            age: 0,
            life: 0.4,
          });
          this.spawnBurst(cr.x, cr.y - 24, '#a5f3fc', 8);
          this.spawnFloatingText(cr.x, cr.y - 62, 'GALE DASH!', '#67e8f9', 0.92);
        }
      }

      // Held in melee combat by a Stone Golem
      if (cr.heldBy) {
        const golem = cr.heldBy;
        if (golem.downTimer > 0 || !this.defenders.includes(golem)) {
          cr.heldBy = null;
        } else {
          cr.attackCd -= dt;
          if (cr.attackCd <= 0) {
            cr.attackCd = 1.15;
            golem.hp -= cr.hitDmg;
            this.spawnBurst(golem.pad.x, golem.pad.y - 20, '#fb923c', 5);
            if (golem.hp <= 0) {
              golem.hp = 0;
              golem.downTimer = 10;
              for (const c of golem.holding) c.heldBy = null;
              golem.holding = [];
              this.spawnBurst(golem.pad.x, golem.pad.y - 16, '#94a3b8', 16);
              sound.sfx('soft');
            }
          }
          continue;
        }
      }

      const prevX = cr.x;
      const prevY = cr.y;
      const dashMult = (cr.dashTimer > 0 ? 1.85 : 1) * ((cr.chargeT || 0) > 0 ? CHARGE_RULES.speedMult : 1);
      // S-163: a pinned flier holds still.
      if (!((cr.pinTimer || 0) > 0)) cr.s += cr.speed * cr.slowMult * dashMult * pathUnitFactor * dt;

      if (cr.s >= 1) {
        cr.alive = false;
        this.leakedByCreature[cr.type] = (this.leakedByCreature[cr.type] ?? 0) + 1;
        this.anchor = Math.max(0, this.anchor - cr.anchorDmg);
        this.shakeTimer = 0.35;
        this.shakeStrength = 8;
        this.rings.push({
          x: this.campPos.x,
          y: this.campPos.y,
          r0: 14,
          r1: 95,
          color: '#fb7185',
          lineWidth: 5,
          age: 0,
          life: 0.55,
        });
        this.spawnFloatingText(this.campPos.x, this.campPos.y - 50, `-${cr.anchorDmg} HP`, '#fb7185', 1.25);
        sound.sfx('anchorHit');

        if (this.anchor <= 0) {
          if (this.bonusActive && this.bankedWin) {
            this.finishBattle(true, true);
          } else {
            this.finishBattle(false, false);
          }
          return;
        }
        continue;
      }

      const pt = this.paths[cr.pathIdx].pointAt(cr.s);
      // Perpendicular lane offset so packs look organic instead of single-file
      const nx = -pt.ty;
      const ny = pt.tx;
      cr.x = pt.x + nx * cr.lane;
      cr.y = pt.y + ny * cr.lane;
      cr.vx = cr.x - prevX;
      cr.vy = cr.y - prevY;

      // S-294 / S-310 / S-320 / S-508 look: Sky Glider, Jet Trooper, Cloud Ray, and Prism Drake bank gently on road turns and level out on straightaways (off in calm motion)
      if (cr.type === 'skyglider' || cr.type === 'jettrooper' || cr.type === 'cloudray' || cr.type === 'prismdrake') {
        const moveSpd = Math.hypot(cr.vx, cr.vy);
        if (moveSpd > 0.05 && dt > 0 && !this.isCalmMotion() && cr.freezeTimer <= 0) {
          const heading = Math.atan2(cr.vy, cr.vx);
          if (cr.glideHeading !== undefined) {
            let dAng = heading - cr.glideHeading;
            while (dAng > Math.PI) dAng -= Math.PI * 2;
            while (dAng < -Math.PI) dAng += Math.PI * 2;
            const turnRate = dAng / dt;
            const targetTilt = Math.max(-0.24, Math.min(0.24, turnRate * 0.16));
            const blend = Math.min(1, dt * 6);
            cr.glideTilt = (cr.glideTilt || 0) + (targetTilt - (cr.glideTilt || 0)) * blend;
          }
          cr.glideHeading = heading;
        } else if (cr.glideTilt) {
          cr.glideTilt *= Math.max(0, 1 - dt * 6);
          if (Math.abs(cr.glideTilt) < 0.002) cr.glideTilt = 0;
        }
      }

      // S-376 / S-455 look: Vault Guardian and Void Hulk kick up a small puff of stone dust at the foot on each heavy step (off in calm motion, no screen shake).
      if ((cr.type === 'vaultguardian' || cr.type === 'voidhulk') && !this.isCalmMotion() && !this.focusMode && cr.freezeTimer <= 0 && !cr.heldBy) {
        const isHulk = cr.type === 'voidhulk';
        const strideRate = isHulk ? 0.34 : 0.42;
        const stepIdx = Math.floor((cr.animPhase * strideRate) / Math.PI);
        if (cr.lastStepIdx !== undefined && stepIdx !== cr.lastStepIdx) {
          const facingSign = cr.vx < -0.05 ? -1 : 1;
          const hulkFeet = [-24, 20, -10, 28];
          const footOx = isHulk
            ? hulkFeet[((stepIdx % 4) + 4) % 4] * facingSign
            : stepIdx % 2 === 0
            ? -10
            : 10;
          const dustColors = isHulk
            ? ['#78716c', '#57534e', '#a8a29e', '#64748b']
            : ['#a8a29e', '#94a3b8', '#d6d3d1'];
          const puffCount = isHulk ? 4 : 3;
          for (let d = 0; d < puffCount; d++) {
            this.pushParticle({
              x: cr.x + footOx + (Math.random() - 0.5) * (isHulk ? 14 : 10),
              y: cr.y + (isHulk ? 3 : 2) + (Math.random() - 0.5) * 4,
              vx: (Math.random() - 0.5) * (isHulk ? 42 : 34),
              vy: isHulk ? -4 - Math.random() * 11 : -6 - Math.random() * 14,
              r: (isHulk ? 3.2 : 2.6) + Math.random() * 1.9,
              color: dustColors[d % dustColors.length],
              age: 0,
              life: (isHulk ? 0.42 : 0.36) + Math.random() * 0.16,
              kind: 'smoke',
              drag: 0.91,
            });
          }
        }
        cr.lastStepIdx = stepIdx;
      }

      // Subtle arcane/ember spark trail behind ethereal, fiery, flying, splitting, weaver, and boss creatures
      if (
        (cr.type === 'wisp' ||
          cr.type === 'cinderimp' ||
          cr.type === 'bat' ||
          cr.type === 'shrieker' ||
          cr.type === 'wyvern' ||
          cr.type === 'rimehound' ||
          cr.type === 'weaver' ||
          cr.type === 'bramble' ||
          cr.type === 'splitter' ||
          cr.type === 'thornking' ||
          cr.type === 'ironwarden') &&
        !this.focusMode &&
        Math.random() <
          dt *
            (cr.type === 'wisp' ||
            cr.type === 'cinderimp' ||
            cr.type === 'shrieker' ||
            cr.type === 'thornking' ||
            cr.type === 'ironwarden'
              ? 9
              : 5)
      ) {
        this.particles.push({
          x: cr.x + (Math.random() - 0.5) * (cr.type === 'thornking' || cr.type === 'ironwarden' ? 34 : 12),
          y:
            cr.y -
            (cr.type === 'bat' || cr.type === 'shrieker' || cr.type === 'wyvern'
              ? 42
              : cr.type === 'weaver'
              ? 36
              : cr.type === 'cinderimp' || cr.type === 'rimehound'
              ? 18
              : 24),
          vx: (Math.random() - 0.5) * 18,
          vy: -12 - Math.random() * 14,
          r: 2.2 + Math.random() * 2.2,
          color:
            cr.type === 'cinderimp' || cr.type === 'ironwarden'
              ? Math.random() < 0.5
                ? '#fb923c'
                : '#fde047'
              : cr.type === 'rimehound'
              ? Math.random() < 0.5
                ? '#bae6fd'
                : '#67e8f9'
              : cr.type === 'weaver'
              ? Math.random() < 0.5
                ? '#fbbf24'
                : '#38e0ff'
              : cr.type === 'shrieker'
              ? Math.random() < 0.5
                ? '#fb923c'
                : '#c084fc'
              : cr.type === 'splitter'
              ? Math.random() < 0.5
                ? '#38e0ff'
                : '#c084fc'
              : cr.type === 'thornking'
              ? Math.random() < 0.5
                ? '#fbbf24'
                : '#c084fc'
              : Math.random() < 0.5
              ? '#e879f9'
              : '#c084fc',
          age: 0,
          life: 0.45,
          glow: true,
        });
      }
    }

    this.creatures = this.creatures.filter((c) => c.alive);

    // Update defenders
    const rateBoost = this.rallyTimer > 0 ? 2 : 1;
    this.lensRings = this.getLensRings();
    for (const def of this.defenders) {
      this.aimingDef = def;
      def.pulsePhase += dt * 3;
      if (def.recoil > 0) def.recoil = Math.max(0, def.recoil - dt * 2.6);
      if ((def.siloHatchT || 0) > 0) def.siloHatchT = Math.max(0, (def.siloHatchT || 0) - dt);
      if (def.type === 'drone') this.updateDroneSlots(def, dt);

      // S-152B Frost Breath: a frozen tower does nothing until it thaws.
      if ((def.frozenTimer || 0) > 0) {
        def.frozenTimer = Math.max(0, (def.frozenTimer || 0) - dt);
        continue;
      }
      // S-330 Hornet Drone: a jammed tower does nothing until the jam ends.
      if ((def.jamTimer || 0) > 0) {
        def.jamTimer = Math.max(0, (def.jamTimer || 0) - dt);
        continue;
      }

      const st = this.getDefenderStats(def);

      // S-290: the Drone Bay fires like the Archer Tower (two targets), with zap damage and its own shot look.
      // S-316: the Radar Tower fires like the Archer Tower too (one plain shot, pale green); its ring is a Lens ring.
      if (def.type === 'archer' || def.type === 'lens' || def.type === 'drone' || def.type === 'radar') {
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 6.8) * this.RANGE_UNIT_PX;
          const inRange = this.sortTargetsByPriority(
            this.creatures.filter(
              (cr) =>
                cr.alive && this.canTarget(cr) && Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
            ),
            def.targetMode
          );
          // Hunter Lens: camo creatures first (stable sort keeps the chosen priority inside each group)
          if (def.type === 'lens' && def.spec === 'b') {
            inRange.sort((a, b) => Number(!!CREATURES[b.type].camo) - Number(!!CREATURES[a.type].camo));
          }
          const maxShots = st.multi || 1;
          const targets = inRange.slice(0, maxShots);
          if (targets.length > 0) {
            def.cd = 1 / (st.rate || 1.1);
            def.recoil = 0.5;
            def.facingLeft = targets[0].x < def.pad.x;
            if (def.type === 'radar' && def.spec === 'b') {
              def.radarLockTargetId = targets[0].id;
            }
            const calm = this.isCalmMotion();
            const isLens = def.type === 'lens';
            const shotLook: ProjectileRuntime['look'] = def.type === 'drone'
              ? 'drone'
              : def.type === 'radar'
              ? undefined
              : isLens
              ? def.spec === 'a'
                ? 'lens_a'
                : def.spec === 'b'
                ? 'lens_b'
                : def.level === 3
                ? 'lens_l3'
                : def.level === 2
                ? 'lens_l2'
                : undefined
              : def.spec === 'a'
              ? 'archer_a'
              : def.spec === 'b'
              ? 'archer_b'
              : def.level === 3
              ? 'archer_l3'
              : def.level === 2
              ? 'archer_l2'
              : undefined;
            const shotColor = def.type === 'radar'
              ? def.spec === 'b'
                ? '#4ade80'
                : '#86efac'
              : isLens
              ? def.spec === 'b'
                ? '#f59e0b'
                : def.spec === 'a'
                ? '#e0f2fe'
                : def.level === 3
                ? '#a5f3fc'
                : def.level === 2
                ? '#67e8f9'
                : '#38e0ff'
              : def.spec === 'b'
              ? '#fbbf24'
              : def.spec === 'a'
              ? '#e0f2fe'
              : def.level === 3
              ? '#7dd3fc'
              : def.level === 2
              ? '#67e8f9'
              : '#38e0ff';
            const baseArc =
              shotLook === 'archer_a'
                ? 28
                : shotLook === 'lens_b'
                ? 34
                : shotLook === 'lens_a'
                ? 42
                : 46;
            const usedDroneSlots = shotLook === 'drone' ? new Set<number>() : null;
            targets.forEach((target, idx) => {
              let sx = def.pad.x;
              let sy = def.pad.y - 54;
              let fanOffset = 0;
              let arcHeight = baseArc;
              // S-242 look: Volley fans its gold arrows cleanly out from the bow so the spread is easy to see
              if (shotLook === 'archer_b' && targets.length > 1) {
                const fanSlot =
                  targets.length === 2 ? (idx === 0 ? -0.85 : 0.85) : idx - (targets.length - 1) / 2;
                const adx = target.x - sx;
                const ady = target.y - 22 - sy;
                const adist = Math.max(1, Math.hypot(adx, ady));
                const perpX = -ady / adist;
                const perpY = adx / adist;
                sx += perpX * fanSlot * 10;
                sy += perpY * fanSlot * 10;
                fanOffset = fanSlot * 30;
                arcHeight = baseArc + (Math.abs(fanSlot) < 0.2 ? 12 : -4);
              }
              const proj: ProjectileRuntime = {
                kind: 'arrow',
                sourceDef: def,
                sx,
                sy,
                x: sx,
                y: sy,
                tx: target.x,
                ty: target.y - 22,
                target,
                progress: 0,
                duration: Math.max(0.16, Math.min(0.42, Math.hypot(target.x - def.pad.x, target.y - def.pad.y) / 760)),
                arcHeight,
                dmg: st.dmg || 14,
                color: shotColor,
                look: shotLook,
                fanOffset: fanOffset || undefined,
              };
              this.projectiles.push(proj);
              // S-294 look: bind this drone shot to one of the bay's visual drone slots (never >2 per bay, or 1 for Hunter Drones)
              if (shotLook === 'drone' && usedDroneSlots) {
                const slots = this.ensureDroneSlots(def);
                let chosen = slots.findIndex((s, si) => !usedDroneSlots.has(si) && s.state === 'idle');
                if (chosen < 0) chosen = slots.findIndex((s, si) => !usedDroneSlots.has(si) && s.state === 'return');
                if (chosen < 0) chosen = slots.findIndex((_, si) => !usedDroneSlots.has(si));
                if (chosen < 0) chosen = idx % slots.length;
                usedDroneSlots.add(chosen);
                const slot = slots[chosen];
                slot.state = 'out';
                slot.proj = proj;
                slot.fromX = slot.x;
                slot.fromY = slot.y;
                slot.facing = Math.atan2(target.y - 22 - slot.y, target.x - slot.x);
              }
              // S-242 look: Hunter Lens marks the creature it aims at with a small gold reticle
              if (shotLook === 'lens_b') {
                this.rings.push({
                  x: target.x,
                  y: target.y,
                  r0: 13,
                  r1: 13,
                  color: '#fbbf24',
                  lineWidth: 2,
                  age: 0,
                  life: 0.65,
                  reticle: true,
                  still: true,
                  followTarget: target,
                });
              }
            });
            if (!calm) {
              this.spawnBurst(
                def.pad.x,
                def.pad.y - 54,
                def.spec === 'b' ? '#fbbf24' : def.spec === 'a' ? '#e0f2fe' : '#67e8f9',
                3
              );
            }
            sound.sfx('arrow', 45);
          }
        }
      } else if (def.type === 'ember') {
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 6.6) * this.RANGE_UNIT_PX;
          const inRange = this.sortTargetsByPriority(
            this.creatures.filter(
              (cr) =>
                cr.alive && this.canTarget(cr) && Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
            ),
            def.targetMode
          );
          const target = inRange[0] || null;
          if (target) {
            def.cd = 1 / (st.rate || 0.65);
            def.recoil = 0.72;
            def.facingLeft = target.x < def.pad.x;
            const calm = this.isCalmMotion();
            const emberLook: ProjectileRuntime['look'] =
              def.spec === 'a'
                ? 'ember_a'
                : def.spec === 'b'
                ? 'ember_b'
                : def.level === 3
                ? 'ember_l3'
                : def.level === 2
                ? 'ember_l2'
                : undefined;
            this.projectiles.push({
              kind: 'ember',
              sourceDef: def,
              sx: def.pad.x,
              sy: def.pad.y - 58,
              x: def.pad.x,
              y: def.pad.y - 58,
              tx: target.x,
              ty: target.y - 16,
              target,
              progress: 0,
              duration: Math.max(0.28, Math.min(0.58, Math.hypot(target.x - def.pad.x, target.y - def.pad.y) / 560)),
              arcHeight:
                emberLook === 'ember_a'
                  ? 148
                  : emberLook === 'ember_b'
                  ? 34
                  : emberLook === 'ember_l3'
                  ? 90
                  : emberLook === 'ember_l2'
                  ? 86
                  : 82,
              dmg: st.dmg || 22,
              splashRadius: (st.splash || 2.3) * this.RANGE_UNIT_PX,
              color: def.spec === 'a' ? '#f97316' : '#fbbf24',
              look: emberLook,
            });
            // Fiery muzzle flash blast & smoke kickback
            if (!calm) {
              this.spawnExplosion(
                def.pad.x,
                def.pad.y - 58,
                emberLook === 'ember_b' ? 18 : emberLook === 'ember_a' ? 36 : 28,
                'fire',
                { shake: 0, light: true }
              );
              this.spawnBurst(def.pad.x, def.pad.y - 56, '#fbbf24', emberLook === 'ember_b' ? 4 : 8);
            }
            sound.sfx('cannonFire', 60);
          }
        }
      } else if (def.type === 'plasma') {
        // S-279 Plasma Cannon: ground and air. A slow heavy shot that bursts over the splash where it lands. The blast
        // is physical (armor counts, fire resist does not). Target and timing match the Balance Lab (an Ember Cannon shot).
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 10) * this.RANGE_UNIT_PX;
          const inRange = this.sortTargetsByPriority(
            this.creatures.filter(
              (cr) =>
                cr.alive && this.canTarget(cr) && Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
            ),
            def.targetMode
          );
          const target = inRange[0] || null;
          if (target) {
            def.cd = 1 / (st.rate || 0.45);
            def.recoil = 0.72;
            def.facingLeft = target.x < def.pad.x;
            this.projectiles.push({
              kind: 'plasma',
              sourceDef: def,
              sx: def.pad.x,
              sy: def.pad.y - 58,
              x: def.pad.x,
              y: def.pad.y - 58,
              tx: target.x,
              ty: target.y - 16,
              target,
              progress: 0,
              duration: Math.max(0.28, Math.min(0.58, Math.hypot(target.x - def.pad.x, target.y - def.pad.y) / 560)),
              arcHeight: 42, // S-281 look (was S-279 look)
              dmg: st.dmg || 54.8,
              splashRadius: (st.splash || 3) * this.RANGE_UNIT_PX,
              color: '#bae6fd', // S-281 look (was S-279 look)
              trailPts: [{ x: def.pad.x, y: def.pad.y - 58 }],
            });
            sound.sfx('cannonFire', 60);
          }
        }
      } else if (def.type === 'nova' || def.type === 'fortress') {
        // S-526: the Photon Fortress fires the same way: its own numbers, a very long reach, and a ball of light in place of a shell.
        // S-505 Nova Bomb: ground and air. One big shell flies in an arc to the creature it picks and bursts over the splash where it
        // lands. True damage, so no coat, shell or sand cuts it. Target and timing match the Balance Lab (an Ember Cannon shot). Change
        // no number here without Claude.
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 9) * this.RANGE_UNIT_PX;
          const target =
            this.sortTargetsByPriority(
              this.creatures.filter(
                (cr) => cr.alive && this.canTarget(cr) && Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
              ),
              def.targetMode
            )[0] || null;
          if (target) {
            def.cd = 1 / (st.rate || 0.16);
            def.recoil = 0.6;
            this.projectiles.push({
              kind: 'nova',
              sourceDef: def,
              sx: def.pad.x,
              sy: def.pad.y - 74,
              x: def.pad.x,
              y: def.pad.y - 74,
              tx: target.x,
              ty: target.y - 16,
              target,
              progress: 0,
              duration: Math.max(0.28, Math.min(0.58, Math.hypot(target.x - def.pad.x, target.y - def.pad.y) / 560)),
              arcHeight: def.type === 'fortress' ? 210 : 150, // S-505 look: AI Studio may restyle (a high, calm arc)
              dmg: st.dmg || 193.6,
              splashRadius: (st.splash || 5) * this.RANGE_UNIT_PX,
              color: '#bfdbfe',
            });
            sound.sfx('cannonFire', 80);
          }
        }
      } else if (def.type === 'starfall') {
        // S-483 Starfall Array: ground and air. Bolts of light fall on the creature it picks and burst over the splash where they land.
        // True damage, so no coat, shell or sand cuts it. Target and timing match the Balance Lab (an Ember Cannon shot). Change no
        // number here without Claude.
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 13) * this.RANGE_UNIT_PX;
          const target =
            this.sortTargetsByPriority(
              this.creatures.filter(
                (cr) => cr.alive && this.canTarget(cr) && Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
              ),
              def.targetMode
            )[0] || null;
          if (target) {
            def.cd = 1 / (st.rate || 0.7);
            def.recoil = 0.3;
            this.projectiles.push({
              kind: 'starfall',
              sourceDef: def,
              sx: target.x,
              sy: target.y - 16,
              x: target.x,
              y: target.y - 16,
              tx: target.x,
              ty: target.y - 16,
              target,
              progress: 0,
              duration: Math.max(0.28, Math.min(0.58, Math.hypot(target.x - def.pad.x, target.y - def.pad.y) / 560)),
              arcHeight: 0,
              dmg: st.dmg || 30.6,
              splashRadius: (st.splash || 3.6) * this.RANGE_UNIT_PX,
              color: '#fde68a',
            });
            sound.sfx('cannonFire', 60);
          }
        }
      } else if (def.type === 'photonspire') {
        // S-469 Photon Spire: ground and air. One photon hits the first creature, then jumps to the closest one within chainRange, up
        // to chain creatures, each jump 86% of the one before (never under 55%). True damage, so no creature is skipped and no coat,
        // shell, glass or sand cuts it. Same targets, timing and jumps as the Balance Lab (behavior 'tesla', true damage). Change no
        // number here without Claude.
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 10) * this.RANGE_UNIT_PX;
          const first =
            this.sortTargetsByPriority(
              this.creatures.filter(
                (cr) => cr.alive && this.canTarget(cr) && Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
              ),
              def.targetMode
            )[0] || null;
          if (first) {
            def.cd = 1 / (st.rate || 1.2);
            def.recoil = 0.2;
            def.facingLeft = first.x < def.pad.x;
            const reach = (st.chainRange || 4.5) * this.RANGE_UNIT_PX;
            const struck: CreatureRuntime[] = [first];
            while (struck.length < Math.max(1, st.chain || 4)) {
              const prev = struck[struck.length - 1];
              let next: CreatureRuntime | null = null;
              let best = reach;
              for (const cand of this.creatures) {
                if (!cand.alive || struck.includes(cand) || !this.canTarget(cand)) continue;
                const d = Math.hypot(cand.x - prev.x, cand.y - prev.y);
                if (d <= best) {
                  best = d;
                  next = cand;
                }
              }
              if (!next) break;
              struck.push(next);
            }
            // S-472 look (replaces S-469 look): thin pale gold light from the star at the top of the spire to each creature in turn,
            // fading once over ~0.25s. Photon Web (spec A) uses thinner lines across its 6 hits; Photon Arc (spec B) uses a slightly thicker line.
            let px = def.pad.x;
            let py = def.pad.y - 86;
            const baseWidth = def.spec === 'b' ? 3.5 : def.spec === 'a' ? 1.85 : 2.4;
            const hopTaper = def.spec === 'b' ? 0.16 : def.spec === 'a' ? 0.1 : 0.14;
            const minWidth = def.spec === 'b' ? 2.4 : def.spec === 'a' ? 1.25 : 1.6;
            struck.forEach((cr, hop) => {
              const ty = cr.y - (this.isFlying(cr) ? 34 : 22);
              this.lightningArcs.push({
                points: [
                  { x: px, y: py },
                  { x: cr.x, y: ty },
                ],
                color: '#fcd98a',
                coreColor: '#fffbeb',
                width: Math.max(minWidth, baseWidth - hop * hopTaper),
                age: 0,
                life: 0.25,
                style: 'photonspire',
                spireOrigin: hop === 0,
              });
              px = cr.x;
              py = ty;
              this.damageCreature(cr, Math.round((st.dmg || 16.2) * Math.max(0.55, Math.pow(0.86, hop))), {
                damageType: 'true',
                source: def.type,
                sourceDef: def,
              });
            });
            sound.sfx('zap', 60);
          }
        }
      } else if (def.type === 'photon') {
        // S-452 Photon Cannon: ground and air. A slow ball of light that bursts over the splash where it lands. True damage, so no
        // coat, shell or sand cuts it. Target and timing match the Balance Lab (an Ember Cannon shot). Change no number here
        // without Claude.
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 11) * this.RANGE_UNIT_PX;
          const target =
            this.sortTargetsByPriority(
              this.creatures.filter(
                (cr) => cr.alive && this.canTarget(cr) && Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
              ),
              def.targetMode
            )[0] || null;
          if (target) {
            def.cd = 1 / (st.rate || 0.45);
            def.recoil = 0.6;
            def.facingLeft = target.x < def.pad.x;
            // S-455 look (was S-452 look): the ball leaves the exact center of the cannon mouth (left or right, any upgrade tier).
            const tierScale = 1 + (def.level - 1) * 0.08 + (def.spec ? 0.06 : 0);
            const photonDrawH = 104 * tierScale;
            const photonSprite = this.sprites?.sprites['photon'];
            const photonDrawW = photonDrawH * (photonSprite ? photonSprite.width / Math.max(1, photonSprite.height) : 0.693);
            const mx = def.pad.x + (def.facingLeft ? -1 : 1) * (0.206 * photonDrawW);
            const my = def.pad.y + 6 - 0.7 * photonDrawH;
            this.projectiles.push({
              kind: 'photon',
              sourceDef: def,
              sx: mx,
              sy: my,
              x: mx,
              y: my,
              tx: target.x,
              ty: target.y - 16,
              target,
              progress: 0,
              duration: Math.max(0.28, Math.min(0.58, Math.hypot(target.x - def.pad.x, target.y - def.pad.y) / 560)),
              arcHeight: 26,
              dmg: st.dmg || 47,
              splashRadius: (st.splash || 3) * this.RANGE_UNIT_PX,
              color: '#fde68a',
              trailPts: [{ x: mx, y: my }],
            });
            sound.sfx('cannonFire', 60);
          }
        }
      } else if (def.type === 'mortar') {
        // S-183 Tide Mortar: ground only. Lobs a heavy shell; every ground creature within the splash where it lands
        // takes physical damage (armor counts). The timing matches the Balance Lab (an Ember Cannon shot).
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 12.5) * this.RANGE_UNIT_PX;
          const inRange = this.sortTargetsByPriority(
            this.creatures.filter(
              (cr) =>
                cr.alive &&
                !this.isFlying(cr) &&
                this.canTarget(cr) &&
                Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
            ),
            def.targetMode
          );
          const target = inRange[0] || null;
          if (target) {
            def.cd = 1 / (st.rate || 0.45);
            def.recoil = 0.85;
            def.facingLeft = target.x < def.pad.x;
            const calm = this.isCalmMotion();
            const mortarLook: ProjectileRuntime['look'] =
              def.spec === 'a'
                ? 'mortar_a'
                : def.spec === 'b'
                ? 'mortar_b'
                : def.level === 3
                ? 'mortar_l3'
                : def.level === 2
                ? 'mortar_l2'
                : undefined;
            this.projectiles.push({
              kind: 'mortar',
              sourceDef: def,
              sx: def.pad.x,
              sy: def.pad.y - 62,
              x: def.pad.x,
              y: def.pad.y - 62,
              tx: target.x,
              ty: target.y - 16,
              target,
              progress: 0,
              duration: Math.max(0.28, Math.min(0.58, Math.hypot(target.x - def.pad.x, target.y - def.pad.y) / 560)),
              // S-183 / S-243 look: AI Studio may restyle (a high arc)
              arcHeight: mortarLook === 'mortar_b' ? 170 : mortarLook === 'mortar_a' ? 156 : 150,
              dmg: st.dmg || 42.5,
              splashRadius: (st.splash || 3.0) * this.RANGE_UNIT_PX,
              color: mortarLook === 'mortar_b' ? '#1e293b' : '#475569',
              look: mortarLook,
            });
            if (!calm) this.spawnBurst(def.pad.x, def.pad.y - 62, '#cbd5e1', 6);
            sound.sfx('cannonFire', 70);
          }
        }
      } else if (def.type === 'cryo') {
        // S-235 Cryo Cannon: ground only. Lobs a frost shell; every ground creature within the splash where it lands
        // takes frost damage and is slowed. The timing matches the Balance Lab (an Ember Cannon shot).
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 9.5) * this.RANGE_UNIT_PX;
          const inRange = this.sortTargetsByPriority(
            this.creatures.filter(
              (cr) =>
                cr.alive &&
                !this.isFlying(cr) &&
                this.canTarget(cr) &&
                Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
            ),
            def.targetMode
          );
          const target = inRange[0] || null;
          if (target) {
            def.cd = 1 / (st.rate || 0.6);
            def.recoil = 0.8;
            def.facingLeft = target.x < def.pad.x;
            const isLance = def.spec === 'b';
            this.projectiles.push({
              kind: 'cryo',
              sourceDef: def,
              sx: def.pad.x,
              sy: def.pad.y - 58,
              x: def.pad.x,
              y: def.pad.y - 58,
              tx: target.x,
              ty: target.y - 16,
              target,
              progress: 0,
              duration: Math.max(0.28, Math.min(0.58, Math.hypot(target.x - def.pad.x, target.y - def.pad.y) / 560)),
              // S-235 / S-241 look: AI Studio may restyle (the arc and the shell/spear look)
              arcHeight: isLance ? 40 : 82,
              dmg: st.dmg || 40.6,
              splashRadius: (st.splash || 2.4) * this.RANGE_UNIT_PX,
              chill: st.slow || 0,
              color: isLance ? '#f0f9ff' : def.level >= 3 ? '#bae6fd' : '#7dd3fc',
              level: def.level,
              isLance,
            });
            if (!this.isCalmMotion()) {
              this.spawnBurst(def.pad.x, def.pad.y - 58, isLance ? '#f0f9ff' : '#bae6fd', isLance ? 8 : 6);
            }
            sound.sfx('cannonFire', 55);
          }
        }
      } else if (def.type === 'rocket' || def.type === 'missile') {
        // S-330: the Missile Silo fires this same code with its own numbers (whole-map reach) and a higher arc.
        // S-248 Rocket Launcher: ground and air. The rocket follows its target and bursts where it arrives. The timing
        // matches the Balance Lab (an Ember Cannon shot).
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 11) * this.RANGE_UNIT_PX;
          const inRange = this.sortTargetsByPriority(
            this.creatures.filter(
              (cr) =>
                cr.alive &&
                this.canTarget(cr) &&
                Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
            ),
            def.targetMode
          );
          // S-296: Swarm Rockets (multi 3) sends one rocket at each of up to three different creatures per shot.
          const rocketTargets = inRange.slice(0, st.multi || 1);
          const target = rocketTargets[0] || null;
          if (target) {
            def.cd = 1 / (st.rate || 0.6);
            def.recoil = 0.8;
            if (def.type === 'missile') def.siloHatchT = 0.58;
            def.facingLeft = target.x < def.pad.x;
            rocketTargets.forEach((rt, ri) => {
              const launchY = def.type === 'missile' ? def.pad.y - 68 : def.pad.y - 62;
              this.projectiles.push({
                kind: 'rocket',
                sourceDef: def,
                sx: def.pad.x,
                sy: launchY,
                x: def.pad.x,
                y: launchY,
                tx: rt.x,
                ty: rt.y - 22,
                target: rt,
                progress: 0,
                duration: Math.max(0.28, Math.min(0.58, Math.hypot(rt.x - def.pad.x, rt.y - def.pad.y) / 560)),
                // S-248 / S-334 look: Missile Silo rises out of its hatch before arcing high across the map.
                arcHeight: def.type === 'missile'
                  ? def.spec === 'b' ? 84 : 98
                  : (def.spec === 'b' ? 38 : 48) + (rocketTargets.length > 1 ? (ri - (rocketTargets.length - 1) / 2) * 12 : 0),
                dmg: st.dmg || 31.2,
                splashRadius: (st.splash || 2.2) * this.RANGE_UNIT_PX,
                armorShred: st.armorShred,
                color: def.type === 'missile' ? (def.spec === 'b' ? '#991b1b' : '#e2e8f0') : def.spec === 'b' ? '#ea580c' : '#94a3b8',
              });
            });
            if (!this.isCalmMotion()) {
              if (def.type === 'missile') {
                this.spawnBurst(def.pad.x, def.pad.y - 68, def.spec === 'b' ? '#ea580c' : '#cbd5e1', 5);
              } else {
                this.spawnBurst(def.pad.x, def.pad.y - 62, def.spec === 'b' ? '#f97316' : '#fdba74', def.spec === 'b' ? 8 : 6);
              }
            }
            sound.sfx('cannonFire', 55);
          }
        }
      } else if (def.type === 'flak') {
        // S-144 Flak Cannon: aims at flying creatures only. Splash (base and Storm Flak) hurts fliers only.
        // Seeker Flak has no splash: one heavy shell at one flier.
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 10) * this.RANGE_UNIT_PX;
          const inRange = this.sortTargetsByPriority(
            this.creatures.filter(
              (cr) =>
                cr.alive &&
                this.isFlying(cr) &&
                this.canTarget(cr) &&
                Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
            ),
            def.targetMode
          );
          const target = inRange[0] || null;
          if (target) {
            def.cd = 1 / (st.rate || 0.9);
            def.recoil = 0.6;
            def.facingLeft = target.x < def.pad.x;
            const flakLook: ProjectileRuntime['look'] =
              def.spec === 'a'
                ? 'flak_a'
                : def.spec === 'b'
                ? 'flak_b'
                : def.level === 3
                ? 'flak_l3'
                : def.level === 2
                ? 'flak_l2'
                : undefined;
            this.projectiles.push({
              kind: 'flak',
              sourceDef: def,
              sx: def.pad.x,
              sy: def.pad.y - 60,
              x: def.pad.x,
              y: def.pad.y - 60,
              tx: target.x,
              ty: target.y - 34,
              target,
              progress: 0,
              duration: Math.max(0.2, Math.min(0.45, Math.hypot(target.x - def.pad.x, target.y - def.pad.y) / 900)),
              arcHeight: flakLook === 'flak_b' ? 38 : 24,
              dmg: st.dmg || 16,
              splashRadius: st.splash ? st.splash * this.RANGE_UNIT_PX : 0,
              color: def.spec === 'b' ? '#ef4444' : def.spec === 'a' ? '#fde68a' : '#fbbf24',
              look: flakLook,
              fanOffset: flakLook === 'flak_b' ? (def.facingLeft ? -26 : 26) : undefined,
              trailPts: flakLook === 'flak_b' ? [{ x: def.pad.x, y: def.pad.y - 60 }] : undefined,
            });
            // S-187 / S-243 look: muzzle flash at barrel
            if (!this.isCalmMotion()) {
              this.spawnBurst(def.pad.x, def.pad.y - 60, flakLook === 'flak_b' ? '#f87171' : '#f59e0b', 6);
            }
            sound.sfx('cannonFire', 45);
          }
        }
      } else if (def.type === 'flame') {
        // S-152 Flamethrower: ground only. Each shot hits its target and every ground creature within its splash.
        // The timing and the hit rule match the Balance Lab (a cannon shot with a short flight); the stream of
        // fire is only how it is drawn.
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 4.2) * this.RANGE_UNIT_PX;
          const inRange = this.sortTargetsByPriority(
            this.creatures.filter(
              (cr) =>
                cr.alive &&
                !this.isFlying(cr) &&
                this.canTarget(cr) &&
                Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
            ),
            def.targetMode
          );
          const target = inRange[0] || null;
          if (target) {
            def.cd = 1 / (st.rate || 3.0);
            def.recoil = 0.3;
            def.facingLeft = target.x < def.pad.x;
            const flameLook: ProjectileRuntime['look'] =
              def.spec === 'a'
                ? 'flame_a'
                : def.spec === 'b'
                ? 'flame_b'
                : def.level === 3
                ? 'flame_l3'
                : def.level === 2
                ? 'flame_l2'
                : undefined;
            this.projectiles.push({
              kind: 'flame',
              sourceDef: def,
              sx: def.pad.x,
              sy: def.pad.y - 58,
              x: def.pad.x,
              y: def.pad.y - 58,
              tx: target.x,
              ty: target.y - 16,
              target,
              progress: 0,
              duration: Math.max(
                0.28,
                Math.min(0.58, Math.hypot(target.x - def.pad.x, target.y - def.pad.y) / 560)
              ),
              arcHeight: 0,
              dmg: st.dmg || 12,
              splashRadius: (st.splash || 2.0) * this.RANGE_UNIT_PX,
              color: def.spec === 'b' ? '#60a5fa' : '#fb923c',
              look: flameLook,
            });
            sound.sfx('cannonFire', 260);
          }
        }
      } else if (def.type === 'acid') {
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 5.0) * this.RANGE_UNIT_PX;
          const inRange = this.sortTargetsByPriority(
            this.creatures.filter(
              (cr) =>
                cr.alive &&
                this.canTarget(cr) &&
                !this.isFlying(cr) &&
                Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
            ),
            def.targetMode
          );
          const target = inRange[0] || null;
          if (target) {
            def.cd = 1 / (st.rate || 1.2);
            def.recoil = 0.62;
            def.facingLeft = target.x < def.pad.x;
            const acidLook: ProjectileRuntime['look'] =
              def.spec === 'a'
                ? 'acid_a'
                : def.spec === 'b'
                ? 'acid_b'
                : def.level === 3
                ? 'acid_l3'
                : def.level === 2
                ? 'acid_l2'
                : undefined;
            this.projectiles.push({
              kind: 'acid',
              sourceDef: def,
              sx: def.pad.x,
              sy: def.pad.y - 58,
              x: def.pad.x,
              y: def.pad.y - 58,
              tx: target.x,
              ty: target.y - 16,
              target,
              progress: 0,
              duration: Math.max(
                0.28,
                Math.min(0.58, Math.hypot(target.x - def.pad.x, target.y - def.pad.y) / 560)
              ),
              arcHeight: acidLook === 'acid_b' ? 14 : st.splash ? 76 : 44,
              dmg: st.dmg || 6,
              splashRadius: st.splash ? st.splash * this.RANGE_UNIT_PX : undefined,
              armorShred: st.armorShred || 2.5,
              color: def.spec === 'b' ? '#4ade80' : '#84cc16',
              look: acidLook,
            });
            if (!this.isCalmMotion()) {
              this.spawnBurst(def.pad.x, def.pad.y - 56, def.spec === 'b' ? '#4ade80' : '#84cc16', 6);
            }
            sound.sfx('cannonFire', 75);
          }
        }
      } else if (def.type === 'foam') {
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 5.4) * this.RANGE_UNIT_PX;
          const inRange = this.sortTargetsByPriority(
            this.creatures.filter(
              (cr) =>
                cr.alive &&
                this.canTarget(cr) &&
                !this.isFlying(cr) &&
                Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
            ),
            def.targetMode
          );
          const target = inRange[0] || null;
          if (target) {
            def.cd = 1 / (st.rate || 0.9);
            def.recoil = 0.62;
            def.facingLeft = target.x < def.pad.x;
            const isWildfire = (st.burnDps || 0) > 0;
            const foamLook =
              def.spec === 'a' || isWildfire
                ? 'foam_a'
                : def.spec === 'b' || (st.splash || 1.5) >= 2.5
                ? 'foam_b'
                : def.level >= 3
                ? 'foam_l3'
                : def.level === 2
                ? 'foam_l2'
                : undefined;
            this.projectiles.push({
              kind: 'foam',
              sourceDef: def,
              sx: def.pad.x,
              sy: def.pad.y - 58,
              x: def.pad.x,
              y: def.pad.y - 58,
              tx: target.x,
              ty: target.y - 16,
              target,
              progress: 0,
              duration: Math.max(
                0.28,
                Math.min(0.58, Math.hypot(target.x - def.pad.x, target.y - def.pad.y) / 560)
              ),
              arcHeight: (st.splash || 1.5) >= 2.5 ? 86 : 72,
              dmg: st.dmg || 4,
              splashRadius: (st.splash || 1.5) * this.RANGE_UNIT_PX,
              maxHits: st.maxHits || 3,
              foam: st.foam || 2.5,
              foamSlow: st.slow || 0.45,
              burnDps: st.burnDps || 0,
              color: foamLook === 'foam_a' ? '#fb923c' : '#a78bfa',
              level: def.level,
              look: foamLook,
            });
            if (!this.isCalmMotion()) {
              this.spawnBurst(def.pad.x, def.pad.y - 56, foamLook === 'foam_a' ? '#fb923c' : '#a78bfa', 5);
              this.spawnBurst(def.pad.x, def.pad.y - 56, '#67e8f9', 3);
            }
            sound.sfx('cannonFire', 75);
          }
        }
      } else if (def.type === 'tesla') {
        if ((def.teslaVisStormCd || 0) > 0) {
          def.teslaVisStormCd = Math.max(0, (def.teslaVisStormCd || 0) - dt);
        }
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 6.4) * this.RANGE_UNIT_PX;
          const orbX = def.pad.x;
          const orbY = def.pad.y - 78;
          let teslaFiredReal = false;

          // Overcharge Beam specialty (locks onto one high-priority target and ramps damage)
          if (st.beamRamp) {
            let target: CreatureRuntime | null = null;
            if (def.beamTargetId) {
              const existing = this.creatures.find(
                (cr) =>
                  cr.alive &&
                  this.canTarget(cr) &&
                  cr.id === def.beamTargetId &&
                  !zapCannotHurt(CREATURES[cr.type]) &&
                  Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
              );
              if (existing) target = existing;
            }
            if (!target) {
              // S-198: a Tesla never aims at a creature zap cannot hurt (the Jelly Drifter).
              const inRange = this.sortTargetsByPriority(
                this.creatures.filter(
                  (cr) =>
                    cr.alive &&
                    this.canTarget(cr) &&
                    !zapCannotHurt(CREATURES[cr.type]) &&
                    Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
                ),
                def.targetMode
              );
              target = inRange[0] || null;
            }

            if (target) {
              teslaFiredReal = true;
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
              def.recoil = 0.45;
              def.facingLeft = target.x < def.pad.x;

              const ty = target.y - (this.isFlying(target) ? 34 : 20);
              const calm = this.isCalmMotion();
              // S-244 look: Overcharge Beam — one thick white-blue arc that grows thicker and brighter as hits build up
              const obColor =
                stacks >= 6
                  ? '#e0f2fe'
                  : stacks >= 4
                  ? '#bae6fd'
                  : stacks >= 2
                  ? '#7dd3fc'
                  : '#38bdf8';
              this.lightningArcs.push({
                points: calm
                  ? [
                      { x: orbX, y: orbY },
                      { x: target.x, y: ty },
                    ]
                  : this.buildJaggedArcPoints(orbX, orbY, target.x, ty, 7 + stacks * 0.9),
                color: obColor,
                coreColor: '#ffffff',
                width: 4.6 + stacks * 1.15,
                age: 0,
                life: 0.28,
                railBright: stacks >= 2,
                teslaSoftGlow: true,
                overchargeStacks: stacks,
              });
              if (!calm) {
                // Subtle braided white-blue surge filament along the locked arc
                this.lightningArcs.push({
                  points: this.buildJaggedArcPoints(orbX, orbY, target.x, ty, 13 + stacks * 1.3),
                  color: stacks >= 4 ? '#f0f9ff' : '#7dd3fc',
                  coreColor: '#ffffff',
                  width: 1.5 + stacks * 0.25,
                  age: 0,
                  life: 0.18,
                });
                this.spawnExplosion(target.x, ty, 30 + stacks * 6, 'electric', {
                  shake: stacks >= 4 ? 2.8 : 0,
                  light: stacks < 3,
                });
                this.spawnBurst(target.x, ty, stacks >= 4 ? '#e0f2fe' : '#7dd3fc', 6 + stacks);
              }
              this.damageCreature(target, hitDmg, {
                damageType: 'electric',
                source: def.type,
                sourceDef: def,
                // S-163: World 4 rule. The Overcharge Beam punches through armor from World 4 on.
                armorPierce: this.worldNum() >= 4,
              });
              sound.sfx('zap', 60);
            } else {
              def.beamTargetId = null;
              def.beamStacks = 0;
            }
          } else {
            // Chain Lightning mode (hits primary target and arcs across nearby enemies, ground & air)
            // S-198: the chain never aims or jumps at a creature zap cannot hurt (the Jelly Drifter).
            const inRange = this.sortTargetsByPriority(
              this.creatures.filter(
                (cr) =>
                  cr.alive &&
                  this.canTarget(cr) &&
                  !zapCannotHurt(CREATURES[cr.type]) &&
                  Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
              ),
              def.targetMode
            );
            const primary = inRange[0] || null;
            if (primary) {
              teslaFiredReal = true;
              def.cd = 1 / (st.rate || 0.9);
              def.recoil = 0.55;
              def.facingLeft = primary.x < def.pad.x;

              const maxTargets = Math.max(1, st.chain || 3);
              const chainRangePx = (st.chainRange || 3.4) * this.RANGE_UNIT_PX;
              const struck: CreatureRuntime[] = [primary];
              const struckIds = new Set<string>([primary.id]);

              while (struck.length < maxTargets) {
                const prev = struck[struck.length - 1];
                let nextTarget: CreatureRuntime | null = null;
                let bestDist = chainRangePx;
                for (const cand of this.creatures) {
                  if (!cand.alive || struckIds.has(cand.id) || !this.canTarget(cand) || zapCannotHurt(CREATURES[cand.type])) continue;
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

              let prevX = orbX;
              let prevY = orbY;
              const baseDmg = st.dmg || 20;
              const calm = this.isCalmMotion();
              const isStorm = def.spec === 'a';
              const isL3 = !isStorm && def.level >= 3;
              const isL2 = !isStorm && def.level === 2;
              if (!calm) {
                this.spawnExplosion(orbX, orbY, isL3 || isStorm ? 28 : 24, 'electric', { shake: 0, light: true });
              }
              struck.forEach((cr, hopIdx) => {
                const ty = cr.y - (this.isFlying(cr) ? 34 : 20);
                const hopMult = Math.max(0.55, Math.pow(0.86, hopIdx));
                const hopDmg = Math.round(baseDmg * hopMult);
                const arcWidth = isStorm
                  ? Math.max(3.4, 6.0 - hopIdx * 0.35)
                  : isL3
                  ? Math.max(3.6, 6.6 - hopIdx * 0.45)
                  : isL2
                  ? Math.max(2.9, 5.4 - hopIdx * 0.4)
                  : Math.max(2.4, 4.6 - hopIdx * 0.4);
                this.lightningArcs.push({
                  points: calm
                    ? [
                        { x: prevX, y: prevY },
                        { x: cr.x, y: ty },
                      ]
                    : this.buildJaggedArcPoints(prevX, prevY, cr.x, ty, hopIdx === 0 ? 13 : 10),
                  color: isStorm ? '#a855f7' : isL3 ? '#7dd3fc' : isL2 ? '#67e8f9' : '#38e0ff',
                  coreColor: isStorm ? '#f5d0fe' : isL3 ? '#ffffff' : '#e0f2fe',
                  width: arcWidth,
                  age: 0,
                  life: 0.25,
                  railBright: isL3 || isStorm,
                  teslaSoftGlow: isL3 || isStorm,
                });
                if (hopIdx === 0) {
                  if (!calm) {
                    this.lightningArcs.push({
                      points: this.buildJaggedArcPoints(prevX, prevY, cr.x, ty, 22),
                      color: isStorm ? '#e879f9' : isL3 ? '#bae6fd' : '#67e8f9',
                      coreColor: '#ffffff',
                      width: isL3 || isStorm ? 2.1 : 1.6,
                      age: 0,
                      life: 0.17,
                    });
                    this.spawnExplosion(cr.x, ty, isL3 || isStorm ? 48 : 44, 'electric', { shake: 2.2 });
                  }
                } else if (!calm) {
                  this.spawnExplosion(cr.x, ty, 28, 'electric', { shake: 0, light: true });
                }
                this.rings.push({
                  x: cr.x,
                  y: ty,
                  r0: 6,
                  r1: hopIdx === 0 ? (isL3 || isStorm ? 50 : 46) : 30,
                  color: isStorm ? '#c084fc' : isL3 ? '#bae6fd' : '#38e0ff',
                  lineWidth: isL3 || isStorm ? 3.2 : 2.5,
                  age: 0,
                  life: 0.24,
                });
                if (!calm) {
                  this.spawnBurst(cr.x, ty, isStorm ? '#e879f9' : '#38e0ff', hopIdx === 0 ? 9 : 5);
                }
                this.damageCreature(cr, hopDmg, {
                  damageType: 'electric',
                  source: def.type,
                  sourceDef: def,
                });
                prevX = cr.x;
                prevY = ty;
              });
              sound.sfx('zap', 60);
            }
          }
          // S-320 look-only: if no zappable target was in range, show a harmless stray spark arc reaching a nearby Storm Mech
          // so students see the zap has no effect. Never changes def.cd, targeting, damage, or sound.
          if (!teslaFiredReal && (def.teslaVisStormCd || 0) <= 0) {
            const stormMech = this.creatures.find(
              (cr) =>
                cr.alive &&
                cr.type === 'stormmech' &&
                this.canTarget(cr) &&
                Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
            );
            if (stormMech) {
              def.teslaVisStormCd = 1.35;
              const calm = this.isCalmMotion();
              const ty = stormMech.y - 30;
              this.lightningArcs.push({
                points: calm
                  ? [
                      { x: orbX, y: orbY },
                      { x: stormMech.x, y: ty },
                    ]
                  : this.buildJaggedArcPoints(orbX, orbY, stormMech.x, ty, 8),
                color: '#7dd3fc',
                coreColor: '#e0f2fe',
                width: 2.0,
                age: 0,
                life: 0.22,
              });
              this.triggerStormMechZapNoEffect(stormMech, false);
            }
          }
        }
      } else if (def.type === 'prism') {
        // S-255 Prism Tower: light that splits (chain) or, as Solar Prism, one hot beam on one creature (beamRamp).
        // Laser damage, ground and air, never aimed at a creature lasers cannot hurt. Same timing and hops as the
        // Balance Lab (behavior 'tesla', laser damage). Change no number here without Claude.
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 9.5) * this.RANGE_UNIT_PX;
          const canHit = (cr: CreatureRuntime) => cr.alive && this.canTarget(cr) && !laserCannotHurt(CREATURES[cr.type]);
          const inRange = (cr: CreatureRuntime) => canHit(cr) && Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx;
          let first: CreatureRuntime | null =
            st.beamRamp && def.beamTargetId
              ? this.creatures.find((cr) => cr.id === def.beamTargetId && inRange(cr)) || null
              : null;
          if (!first) first = this.sortTargetsByPriority(this.creatures.filter(inRange), def.targetMode)[0] || null;
          if (!first) {
            def.beamTargetId = null;
            def.beamStacks = 0;
          } else {
            def.cd = 1 / (st.rate || 1.3);
            def.recoil = 0.2;
            def.facingLeft = first.x < def.pad.x;
            // S-255 look: AI Studio may restyle (where the light leaves the tower, the beam colors and widths)
            const lightX = def.pad.x;
            const lightY = def.pad.y - 80;
            const chest = (cr: CreatureRuntime) => cr.y - (this.isFlying(cr) ? 34 : 22);
            const isUpgraded = def.level >= 3 || Boolean(def.spec);
            const beam = (
              x1: number,
              y1: number,
              x2: number,
              y2: number,
              color: string,
              width: number,
              extra?: { coreColor?: string; laserBright?: boolean; laserSpot?: boolean; laserHeat?: number }
            ) =>
              this.lightningArcs.push({
                points: [
                  { x: x1, y: y1 },
                  { x: x2, y: y2 },
                ],
                color,
                coreColor: extra?.coreColor || '#ffffff',
                width,
                age: 0,
                life: 1 / (st.rate || 1.3) / 2,
                style: 'laser',
                laserBright: extra?.laserBright,
                laserSpot: extra?.laserSpot,
                laserHeat: extra?.laserHeat,
              });
            if (st.beamRamp) {
              def.beamStacks = def.beamTargetId === first.id ? Math.min(7, (def.beamStacks || 0) + 1) : 0;
              def.beamTargetId = first.id;
              const stacks = def.beamStacks || 0;
              const heat = Math.min(1, stacks / 7);
              const solarW = 3.6 + stacks * 0.48;
              beam(lightX - 6, lightY, first.x, chest(first), '#facc15', solarW, {
                coreColor: '#fefce8',
                laserBright: stacks >= 3,
                laserSpot: true,
                laserHeat: heat,
              });
              beam(lightX + 6, lightY, first.x, chest(first), '#f59e0b', Math.max(2.6, solarW - 0.8), {
                coreColor: '#fef9c3',
                laserBright: stacks >= 4,
              });
              this.damageCreature(first, Math.round((st.dmg || 38.2) * (1 + stacks * st.beamRamp)), {
                damageType: 'laser',
                source: def.type,
                sourceDef: def,
              });
            } else {
              const struck: CreatureRuntime[] = [first];
              const reach = (st.chainRange || 4.2) * this.RANGE_UNIT_PX;
              while (struck.length < Math.max(1, st.chain || 3)) {
                const prev = struck[struck.length - 1];
                let next: CreatureRuntime | null = null;
                let best = reach;
                for (const cand of this.creatures) {
                  if (struck.includes(cand) || !canHit(cand)) continue;
                  const d = Math.hypot(cand.x - prev.x, cand.y - prev.y);
                  if (d <= best) {
                    best = d;
                    next = cand;
                  }
                }
                if (!next) break;
                struck.push(next);
              }
              const spectrum = ['#38bdf8', '#c084fc', '#facc15', '#4ade80', '#fb7185'];
              let px = lightX;
              let py = lightY;
              struck.forEach((cr, hop) => {
                const tx = cr.x;
                const ty = chest(cr);
                const w = Math.max(2.6, (isUpgraded ? 5.0 : 4.4) - hop * 0.45);
                if (hop === 0) {
                  // Primary refracted prism ray: cyan core with subtle magenta/gold rainbow edge bands
                  beam(px - 2.5, py, tx, ty, '#f472b6', Math.max(2.2, w * 0.58), { coreColor: '#fdf2f8' });
                  beam(px + 2.5, py, tx, ty, '#fde047', Math.max(2.2, w * 0.58), { coreColor: '#fefce8' });
                  beam(px, py, tx, ty, spectrum[0], w, { laserBright: isUpgraded });
                } else {
                  beam(px, py, tx, ty, spectrum[hop % spectrum.length], w, { laserBright: isUpgraded });
                }
                px = tx;
                py = ty;
                this.damageCreature(cr, Math.round((st.dmg || 13.5) * Math.max(0.55, Math.pow(0.86, hop))), {
                  damageType: 'laser',
                  source: def.type,
                  sourceDef: def,
                });
              });
            }
            sound.sfx('zap', 35);
          }
        }
      } else if (def.type === 'orbital') {
        // S-362 Orbital Laser: a beam from the sky. It holds one creature anywhere on the map; each hit on the same
        // creature adds beamRamp (up to 7 steps); a new target starts cold. Sweeping Orbit: the beam jumps to the closest
        // creature within chainRange, up to chain creatures, each hop 86% of the one before (the Tesla chain's steps).
        // Laser damage. The beam is drawn every frame in drawSkyBeams. The Balance Lab fights the same way (sim.ts).
        def.cd -= dt * rateBoost;
        const skyRangePx = (st.range || 30) * this.RANGE_UNIT_PX;
        const skyCanHit = (cr: CreatureRuntime) => cr.alive && this.canTarget(cr) && !laserCannotHurt(CREATURES[cr.type]);
        if (def.cd <= 0) {
          const inRange = (cr: CreatureRuntime) =>
            skyCanHit(cr) && Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= skyRangePx;
          let target: CreatureRuntime | null = def.beamTargetId
            ? this.creatures.find((cr) => cr.id === def.beamTargetId && inRange(cr)) || null
            : null;
          if (!target) {
            target = this.sortTargetsByPriority(this.creatures.filter(inRange), def.targetMode)[0] || null;
          }
          if (!target) {
            def.beamTargetId = null;
            def.beamStacks = 0;
            def.skyBeamIds = [];
          } else {
            def.beamStacks = def.beamTargetId === target.id ? Math.min(7, (def.beamStacks || 0) + 1) : 0;
            def.beamTargetId = target.id;
            const hitDmg = Math.round((st.dmg || 11.9) * (1 + (def.beamStacks || 0) * (st.beamRamp || 0.5)));
            def.cd = 1 / (st.rate || 1);
            def.recoil = 0.12;
            const struck: CreatureRuntime[] = [target];
            const hopPx = (st.chainRange || 4.5) * this.RANGE_UNIT_PX;
            while (struck.length < Math.max(1, st.chain || 1)) {
              const prev = struck[struck.length - 1];
              let next: CreatureRuntime | null = null;
              let best = hopPx;
              for (const cand of this.creatures) {
                if (struck.includes(cand) || !skyCanHit(cand)) continue;
                const d = Math.hypot(cand.x - prev.x, cand.y - prev.y);
                if (d <= best) {
                  best = d;
                  next = cand;
                }
              }
              if (!next) break;
              struck.push(next);
            }
            def.skyBeamIds = struck.map((cr) => cr.id);
            struck.forEach((cr, hop) => {
              this.damageCreature(cr, Math.round(hitDmg * Math.max(0.55, Math.pow(0.86, hop))), {
                damageType: 'laser',
                source: def.type,
                sourceDef: def,
              });
            });
            sound.sfx('zap', 35);
          }
        }
      } else if (def.type === 'laser') {
        // S-169 Laser Turret: locks a beam on one creature. Each hit on the same creature adds beamRamp (up to 7
        // steps); a new target starts cold. Laser damage, never aimed at a creature it cannot hurt (laserCannotHurt,
        // the Mirror Crab). No armor pierce. The Balance Lab fights the same way (behavior 'tesla', laser damage).
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 9) * this.RANGE_UNIT_PX;
          const canHit = (cr: CreatureRuntime) =>
            cr.alive &&
            this.canTarget(cr) &&
            !laserCannotHurt(CREATURES[cr.type]) &&
            Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx;
          let target: CreatureRuntime | null = null;
          if (def.beamTargetId) {
            target = this.creatures.find((cr) => cr.id === def.beamTargetId && canHit(cr)) || null;
          }
          if (!target) {
            target = this.sortTargetsByPriority(this.creatures.filter(canHit), def.targetMode)[0] || null;
          }
          if (target) {
            if (def.beamTargetId === target.id) {
              def.beamStacks = Math.min(7, (def.beamStacks || 0) + 1);
            } else {
              def.beamTargetId = target.id;
              def.beamStacks = 0;
            }
            const stacks = def.beamStacks || 0;
            const hitDmg = Math.round((st.dmg || 10.2) * (1 + stacks * (st.beamRamp || 0.4)));
            def.cd = 1 / (st.rate || 1.5);
            def.recoil = 0.2;
            def.facingLeft = target.x < def.pad.x;
            const lensTierScale = 1 + (def.level - 1) * 0.08 + (def.spec ? 0.06 : 0);
            const lensX = def.pad.x;
            const lensY = def.pad.y + 6 - 104 * lensTierScale * 0.9;
            const ty = target.y - (this.isFlying(target) ? 34 : 22);
            const beamLife = 1 / (st.rate || 1.5) + 0.04;

            // S-258: Twin Laser's second beam. It takes the next creature in range and does real damage (below).
            const second =
              def.spec === 'a'
                ? this.sortTargetsByPriority(
                    this.creatures.filter((cr) => cr.id !== target!.id && canHit(cr)),
                    def.targetMode
                  )[0] || null
                : null;

            if (def.spec === 'a') {
              // S-244 look: Twin Laser — two beams in two colors (red and orange) from the same lens
              const yOff1 = second ? 0 : -6;
              this.lightningArcs.push({
                points: [
                  { x: lensX, y: lensY },
                  { x: target.x, y: ty + yOff1 },
                ],
                color: '#ef4444',
                coreColor: '#fef2f2',
                width: 4.4 + stacks * 0.55,
                age: 0,
                life: beamLife,
                style: 'laser',
                laserBright: true,
              });
              const tx2 = second ? second.x : target.x;
              const ty2 = second ? second.y - (this.isFlying(second) ? 34 : 22) : ty + 6;
              this.lightningArcs.push({
                points: [
                  { x: lensX, y: lensY },
                  { x: tx2, y: ty2 },
                ],
                color: '#f97316',
                coreColor: '#fff7ed',
                width: 4.4 + stacks * 0.55,
                age: 0,
                life: beamLife,
                style: 'laser',
                laserBright: true,
              });
            } else if (def.spec === 'b') {
              // S-244 look: Focus Laser — thin beam turning from red to white-hot as it holds, with a glowing spot on the creature
              const focusColors = [
                '#ef4444',
                '#f97316',
                '#fb923c',
                '#fbbf24',
                '#fde047',
                '#fef9c3',
                '#ffffff',
                '#ffffff',
              ];
              const focusColor = focusColors[Math.min(7, stacks)];
              this.lightningArcs.push({
                points: [
                  { x: lensX, y: lensY },
                  { x: target.x, y: ty },
                ],
                color: focusColor,
                coreColor: '#ffffff',
                width: 2.3 + stacks * 0.34,
                age: 0,
                life: beamLife,
                style: 'laser',
                laserSpot: true,
                laserHeat: stacks / 7,
              });
            } else if (def.level >= 3) {
              // S-244 look: Laser Level 3 — noticeably brighter beam
              this.lightningArcs.push({
                points: [
                  { x: lensX, y: lensY },
                  { x: target.x, y: ty },
                ],
                color: stacks >= 5 ? '#fb923c' : stacks >= 2 ? '#f43f5e' : '#fb7185',
                coreColor: '#ffffff',
                width: 5.4 + stacks * 0.9,
                age: 0,
                life: beamLife,
                style: 'laser',
                laserBright: true,
              });
            } else if (def.level === 2) {
              // S-244 look: Laser Level 2 — slightly brighter/wider beam
              this.lightningArcs.push({
                points: [
                  { x: lensX, y: lensY },
                  { x: target.x, y: ty },
                ],
                color: stacks >= 5 ? '#f97316' : stacks >= 2 ? '#fb7185' : '#fda4af',
                coreColor: '#ffffff',
                width: 4.6 + stacks * 0.85,
                age: 0,
                life: beamLife,
                style: 'laser',
              });
            } else {
              // Level 1: exact existing look (4px -> 9.6px)
              this.lightningArcs.push({
                points: [
                  { x: lensX, y: lensY },
                  { x: target.x, y: ty },
                ],
                color: stacks >= 5 ? '#f97316' : stacks >= 2 ? '#fb7185' : '#fda4af',
                coreColor: '#fff7ed',
                width: 4 + stacks * 0.8,
                age: 0,
                life: beamLife,
                style: 'laser',
              });
            }
            if (stacks >= 3 && !this.isCalmMotion()) {
              this.spawnBurst(
                target.x,
                ty,
                def.spec === 'b' && stacks >= 5 ? '#ffffff' : '#fdba74',
                2 + Math.floor(stacks / 2)
              );
            }
            this.damageCreature(target, hitDmg, {
              damageType: 'laser',
              source: def.type,
              sourceDef: def,
            });
            // S-258: the second beam hits for 86% (the same step a chain takes). The Balance Lab does the same.
            if (second) {
              this.damageCreature(second, Math.round(hitDmg * 0.86), {
                damageType: 'laser',
                source: def.type,
                sourceDef: def,
              });
            }
            sound.sfx('zap', 35);
          } else {
            def.beamTargetId = null;
            def.beamStacks = 0;
          }
        }
      } else if (def.type === 'harpoon') {
        // S-163 Harpoon Gun: one spear (Chain Harpoon: up to 3 in a line). Fliers in range come first, then the
        // usual target order. A flier takes airBonus times the damage, and a hit pins a flier (not a boss) for
        // HARPOON_RULES.pinSeconds, once every pinCooldown seconds per creature. Arrow damage; Anchor Harpoon pierces
        // armor. The Balance Lab fights the same way (behavior 'rail' plus the pin).
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 10.5) * this.RANGE_UNIT_PX;
          const sorted = this.sortTargetsByPriority(
            this.creatures.filter(
              (cr) =>
                cr.alive && this.canTarget(cr) && Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
            ),
            def.targetMode,
            true
          );
          const inRange = [...sorted.filter((cr) => this.isFlying(cr)), ...sorted.filter((cr) => !this.isFlying(cr))];
          const primary = inRange[0] || null;
          if (primary) {
            def.cd = 1 / (st.rate || 0.9);
            def.recoil = 0.6;
            def.facingLeft = primary.x < def.pad.x;
            const muzzleX = def.pad.x + (def.facingLeft ? -24 : 24);
            const muzzleY = def.pad.y - 58;
            const ty = primary.y - (this.isFlying(primary) ? 34 : 24);
            const dx = primary.x - muzzleX;
            const dy = ty - muzzleY;
            const dist = Math.max(1, Math.hypot(dx, dy));
            const ux = dx / dist;
            const uy = dy / dist;
            const pierceMax = st.pierceCount || 1;
            const hitTargets: CreatureRuntime[] = [primary];
            if (pierceMax > 1) {
              const lineLen = Math.min(rangePx * 1.15, dist + 240);
              const extras: Array<{ cr: CreatureRuntime; proj: number }> = [];
              for (const cand of this.creatures) {
                if (!cand.alive || cand === primary) continue;
                const cy = cand.y - (this.isFlying(cand) ? 34 : 24);
                const rx = cand.x - muzzleX;
                const ry = cy - muzzleY;
                const proj = rx * ux + ry * uy;
                if (proj < 16 || proj > lineLen) continue;
                if (Math.abs(rx * -uy + ry * ux) <= 38) extras.push({ cr: cand, proj });
              }
              extras.sort((a, b) => a.proj - b.proj);
              for (const ex of extras) {
                if (hitTargets.length >= pierceMax) break;
                hitTargets.push(ex.cr);
              }
            }
            // S-163 / S-242 look: harpoon tier and specialty visuals (L2/L3 bigger head, Chain metal chain + sparks, Anchor head + thick rope + thud ring)
            const calm = this.isCalmMotion();
            const harpoonLook: LightningArcFX['harpoonLook'] =
              def.spec === 'a'
                ? 'chain'
                : def.spec === 'b'
                ? 'anchor'
                : def.level === 3
                ? 'l3'
                : def.level === 2
                ? 'l2'
                : undefined;
            let farTarget = primary;
            if (harpoonLook === 'chain' && hitTargets.length > 1) {
              let bestD = dist;
              for (const cr of hitTargets) {
                const cy = cr.y - (this.isFlying(cr) ? 34 : 24);
                const d = Math.hypot(cr.x - muzzleX, cy - muzzleY);
                if (d > bestD) {
                  bestD = d;
                  farTarget = cr;
                }
              }
            }
            const endX = farTarget.x;
            const endY = farTarget.y - (this.isFlying(farTarget) ? 34 : 24);
            this.lightningArcs.push({
              points: [
                { x: muzzleX, y: muzzleY },
                { x: endX, y: endY },
              ],
              color:
                harpoonLook === 'chain'
                  ? '#94a3b8'
                  : harpoonLook === 'anchor'
                  ? '#b48a54'
                  : '#c8a675',
              coreColor:
                harpoonLook === 'chain'
                  ? '#e2e8f0'
                  : harpoonLook === 'anchor'
                  ? '#f5e1b8'
                  : '#f5ead2',
              width:
                harpoonLook === 'anchor'
                  ? 5.6
                  : harpoonLook === 'chain' || harpoonLook === 'l3'
                  ? 3.8
                  : harpoonLook === 'l2'
                  ? 3.5
                  : 3.2,
              age: 0,
              life: 0.24,
              style: 'harpoon_shot',
              harpoonLook,
            });
            const baseDmg = st.dmg || 15.9;
            const airBonus = DEFENDERS.harpoon.airBonus || 1;
            hitTargets.forEach((cr, idx) => {
              const flying = this.isFlying(cr);
              const hitDmg = (idx === 0 ? baseDmg : Math.round(baseDmg * 0.85)) * (flying ? airBonus : 1);
              this.damageCreature(cr, hitDmg, {
                armorPierce: Boolean(st.armorPierce),
                damageType: 'arrow',
                source: def.type,
                sourceDef: def,
              });
              if (cr.alive && flying && !CREATURES[cr.type].isBoss && !((cr.pinCd || 0) > 0)) {
                cr.pinTimer = HARPOON_RULES.pinSeconds;
                cr.pinCd = HARPOON_RULES.pinCooldown;
                cr.pinBy = def;
                this.recordSupportEffect(cr, def.type, def);
              }
              const hitY = cr.y - (flying ? 34 : 24);
              if (harpoonLook === 'chain') {
                if (!calm) {
                  for (let s = 0; s < 5; s++) {
                    const ang = (s / 5) * Math.PI * 2 + Math.random() * 0.5;
                    const spd = 65 + Math.random() * 55;
                    this.pushParticle({
                      x: cr.x,
                      y: hitY,
                      vx: Math.cos(ang) * spd,
                      vy: Math.sin(ang) * spd,
                      r: 2.2,
                      color: s % 2 === 0 ? '#ffffff' : '#fde047',
                      age: 0,
                      life: 0.22,
                      kind: 'streak',
                      drag: 3.5,
                    });
                  }
                } else {
                  this.rings.push({
                    x: cr.x,
                    y: hitY,
                    r0: 14,
                    r1: 14,
                    color: '#e2e8f0',
                    lineWidth: 2.4,
                    age: 0,
                    life: 0.24,
                    circle: true,
                    still: true,
                  });
                }
              } else if (harpoonLook === 'anchor') {
                this.rings.push({
                  x: cr.x,
                  y: cr.y,
                  r0: 8,
                  r1: 42,
                  color: '#e2e8f0',
                  lineWidth: 5.5,
                  age: 0,
                  life: 0.34,
                  fillAlpha: 0.14,
                  still: calm,
                });
                this.rings.push({
                  x: cr.x,
                  y: cr.y,
                  r0: 5,
                  r1: 28,
                  color: '#b48a54',
                  lineWidth: 3.5,
                  age: 0,
                  life: 0.28,
                  still: calm,
                });
                if (!calm) this.spawnBurst(cr.x, hitY, '#e2e8f0', 5);
              } else if (!calm) {
                this.spawnBurst(cr.x, hitY, '#e7d3a8', 6);
              }
            });
            sound.sfx('arrow', 50);
          }
        }
      } else if (def.type === 'rail') {
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 8.6) * this.RANGE_UNIT_PX;
          const inRange = this.sortTargetsByPriority(
            this.creatures.filter(
              (cr) =>
                cr.alive && this.canTarget(cr) && Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
            ),
            def.targetMode,
            true
          );
          const primary = inRange[0] || null;
          if (primary) {
            def.cd = 1 / (st.rate || 0.72);
            def.recoil = 0.72;
            def.facingLeft = primary.x < def.pad.x;
            const muzzleX = def.pad.x + (def.facingLeft ? -26 : 26);
            const muzzleY = def.pad.y - 62;
            const ty = primary.y - (this.isFlying(primary) ? 34 : 24);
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
                const cy = cand.y - (this.isFlying(cand) ? 34 : 24);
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

            const endDist =
              pierceMax > 1 ? Math.min(rangePx * 1.12, Math.max(dist + 95, 220)) : dist;
            const endX = muzzleX + ux * endDist;
            const endY = muzzleY + uy * endDist;

            // S-242 look: Rail Turret L2/L3 brighter and slightly wider beam (A and B unchanged; skip helix in calm motion)
            const calm = this.isCalmMotion();
            const isRailL3 = !def.spec && def.level === 3;
            const isRailL2 = !def.spec && def.level === 2;
            const railColor =
              def.spec === 'b'
                ? '#f59e0b'
                : def.spec === 'a'
                ? '#22d3ee'
                : isRailL3
                ? '#a5f3fc'
                : isRailL2
                ? '#38e0ff'
                : '#22d3ee';
            const railWidth = def.spec
              ? 6.4
              : isRailL3
              ? 6.6
              : isRailL2
              ? 5.8
              : 5.2;
            this.lightningArcs.push({
              points: [
                { x: muzzleX, y: muzzleY },
                { x: endX, y: endY },
              ],
              color: railColor,
              coreColor: '#ffffff',
              width: railWidth,
              age: 0,
              life: 0.28,
              railBright: isRailL3 || undefined,
            });
            // Crackling electromagnetic helix around rail slug (skipped in calm motion)
            if (!calm) {
              this.lightningArcs.push({
                points: this.buildJaggedArcPoints(muzzleX, muzzleY, endX, endY, 10),
                color: def.spec === 'b' ? '#fde047' : isRailL3 ? '#e0f2fe' : '#67e8f9',
                coreColor: '#ffffff',
                width: isRailL3 ? 2.4 : isRailL2 ? 2.0 : 1.8,
                age: 0,
                life: 0.2,
              });
            }
            this.spawnExplosion(muzzleX, muzzleY, isRailL3 ? 38 : 32, 'plasma', { shake: 0, light: true });
            this.rings.push({
              x: muzzleX,
              y: muzzleY,
              r0: 6,
              r1: isRailL3 ? 46 : isRailL2 ? 41 : 38,
              color: def.spec === 'b' ? '#fbbf24' : isRailL3 ? '#bae6fd' : '#38e0ff',
              lineWidth: isRailL3 ? 4.4 : 3.5,
              age: 0,
              life: 0.24,
              still: calm,
            });

            const baseDmg = st.dmg || 34;
            hitTargets.forEach((cr, idx) => {
              const cy = cr.y - (this.isFlying(cr) ? 34 : 24);
              const hitDmg = idx === 0 ? baseDmg : Math.round(baseDmg * 0.85);
              this.spawnExplosion(cr.x, cy, def.spec === 'b' ? 66 : isRailL3 ? 54 : 48, def.spec === 'b' ? 'fire' : 'plasma', {
                shake: idx === 0 ? (def.spec ? 4.8 : 3.2) : 0,
              });
              this.rings.push({
                x: cr.x,
                y: cy,
                r0: 10,
                r1: def.spec === 'b' ? 68 : isRailL3 ? 56 : 48,
                color: def.spec === 'b' ? '#fbbf24' : isRailL3 ? '#a5f3fc' : '#38e0ff',
                lineWidth: isRailL3 ? 4.8 : 4,
                age: 0,
                life: 0.34,
                fillAlpha: isRailL3 ? 0.24 : 0.16,
                still: calm,
              });
              this.damageCreature(cr, hitDmg, {
                armorPierce: Boolean(st.armorPierce),
                armorShred: st.armorShred,
                damageType: 'rail',
                source: def.type,
                sourceDef: def,
              });
            });
            sound.sfx('rail', 70);
          }
        }
      } else if (def.type === 'ion') {
        // S-420 Ion Beam: it holds one creature, ground or air; each hit in a row on the same creature adds beamRamp (up to 7
        // steps); a new creature starts cold. Ion Storm hops to the closest creature within chainRange, up to chain creatures,
        // each hop 86% of the one before. Light damage; it makes a Sand Wraith solid (damageCreature). The beam is drawn every
        // frame in drawIonBeams. The Balance Lab fights the same way (sim.ts). Change no number here without Claude.
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 10) * this.RANGE_UNIT_PX;
          const canHit = (cr: CreatureRuntime) => cr.alive && this.canTarget(cr) && !laserCannotHurt(CREATURES[cr.type]);
          const inRange = (cr: CreatureRuntime) => canHit(cr) && Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx;
          const held = def.beamTargetId ? this.creatures.find((cr) => cr.id === def.beamTargetId && inRange(cr)) : undefined;
          const target = held || this.sortTargetsByPriority(this.creatures.filter(inRange), def.targetMode)[0] || null;
          if (!target) {
            def.beamTargetId = null;
            def.beamStacks = 0;
            def.ionBeamIds = [];
          } else {
            def.beamStacks = def.beamTargetId === target.id ? Math.min(7, (def.beamStacks || 0) + 1) : 0;
            def.beamTargetId = target.id;
            def.cd = 1 / (st.rate || 1.4);
            def.recoil = 0.12;
            def.facingLeft = target.x < def.pad.x;
            const hitDmg = Math.round((st.dmg || 14.1) * (1 + (def.beamStacks || 0) * (st.beamRamp || 0.45)));
            const struck: CreatureRuntime[] = [target];
            const hopPx = (st.chainRange || 4.5) * this.RANGE_UNIT_PX;
            while (struck.length < Math.max(1, st.chain || 1)) {
              const prev = struck[struck.length - 1];
              let next: CreatureRuntime | null = null;
              let best = hopPx;
              for (const cand of this.creatures) {
                if (struck.includes(cand) || !canHit(cand)) continue;
                const d = Math.hypot(cand.x - prev.x, cand.y - prev.y);
                if (d <= best) {
                  best = d;
                  next = cand;
                }
              }
              if (!next) break;
              struck.push(next);
            }
            def.ionBeamIds = struck.map((cr) => cr.id);
            struck.forEach((cr, hop) => {
              this.damageCreature(cr, Math.round(hitDmg * Math.max(0.55, Math.pow(0.86, hop))), { damageType: 'laser', source: def.type, sourceDef: def });
            });
            sound.sfx('zap', 35);
          }
        }
      } else if (def.type === 'gammaray') {
        // S-400 Gamma Ray: one ray at one creature, ground or air, aimed first at one that is not glowing. The hit passes armor
        // and strips none. Then the creature glows (glowDps for glowSec seconds). One glow at a time: the strongest harm and
        // the longest time count. Gamma Burst does the same to every creature near the hit. The Balance Lab fights the same
        // way (behavior 'acid' with glowDps). Change no number here without Claude.
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 8) * this.RANGE_UNIT_PX;
          const inRange = this.sortTargetsByPriority(
            this.creatures.filter(
              (cr) => cr.alive && this.canTarget(cr) && Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
            ),
            def.targetMode
          );
          const target = inRange.find((c) => (c.glowT || 0) <= GLOW_RULES.aimAgainSeconds) || inRange[0] || null;
          if (target) {
            def.cd = 1 / (st.rate || 1);
            def.recoil = 0.4;
            def.facingLeft = target.x < def.pad.x;
            const aimY = (c: CreatureRuntime) => c.y - (this.isFlying(c) ? 34 : 24);
            const splashPx = st.splash ? st.splash * this.RANGE_UNIT_PX : 0;
            const hits = splashPx
              ? this.creatures.filter((c) => c.alive && Math.hypot(c.x - target.x, c.y - (target.y - 16)) <= splashPx)
              : [target];

            // S-403 look (replaces S-400 look): thin straight yellow-green ray from the glass tube, fades under 0.2s, soft edges, no flash.
            const tierScale = 1 + (def.level - 1) * 0.08 + (def.spec ? 0.06 : 0);
            const drawH = 104 * tierScale;
            const tubeX = def.pad.x + (def.facingLeft ? -1 : 1) * drawH * 0.24;
            const tubeY = def.pad.y + 6 - drawH * 0.75;
            this.lightningArcs.push({
              points: [
                { x: tubeX, y: tubeY },
                { x: target.x, y: aimY(target) },
              ],
              color: '#bef264',
              coreColor: '#ecfccb',
              width: def.spec === 'b' ? 3.1 : 1.7 + (def.level - 1) * 0.2,
              age: 0,
              life: 0.18,
              style: 'gammaray',
            });
            if (splashPx && !this.isCalmMotion()) {
              this.rings.push({
                x: target.x,
                y: target.y - 16,
                r0: Math.max(10, splashPx * 0.18),
                r1: splashPx,
                color: '#bef264',
                lineWidth: 2.6,
                age: 0,
                life: 0.38,
                fillAlpha: 0.08,
                gammaStyle: true,
              });
            }
            for (const cr of hits) {
              this.damageCreature(cr, st.dmg || 16, { damageType: 'acid', source: def.type, sourceDef: def });
              if (phaseStops({ phase: this.isSand(cr) }, 'acid', (cr.solidT || 0) > 0)) continue; // S-420: no glow on sand
              if (!cr.alive) continue;
              const stronger = !((cr.glowT || 0) > 0) || (st.glowDps || 0) >= (cr.glowDps || 0);
              if (stronger) {
                cr.glowDps = st.glowDps || 14;
                cr.glowSource = def;
              }
              cr.glowT = Math.max(cr.glowT || 0, st.glowSec || 5);
            }
            sound.sfx('zap', 90);
          }
        }
      } else if (def.type === 'phasesniper') {
        // S-437 Phase Sniper: one slow, strong shot at one creature, ground or air (Ghost Round: up to pierceCount in a line). The
        // same shot as the Rail Turret with true damage, so no coat, shield or sand cuts it, and it aims at hidden creatures by
        // itself (canTarget). The Balance Lab fights the same way (behavior 'rail', damageType 'true'). Change no number here
        // without Claude.
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 14) * this.RANGE_UNIT_PX;
          const primary = this.sortTargetsByPriority(
            this.creatures.filter(
              (cr) => cr.alive && this.canTarget(cr) && Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
            ),
            def.targetMode,
            true
          )[0];
          if (primary) {
            def.cd = 1 / (st.rate || 0.55);
            def.recoil = 0.6;
            def.facingLeft = primary.x < def.pad.x;
            const aimY = (c: CreatureRuntime) => c.y - (this.isFlying(c) ? 34 : 24);
            const muzzleX = def.pad.x + (def.facingLeft ? -26 : 26);
            const muzzleY = def.pad.y - 62;
            const dx = primary.x - muzzleX;
            const dy = aimY(primary) - muzzleY;
            const dist = Math.max(1, Math.hypot(dx, dy));
            const ux = dx / dist;
            const uy = dy / dist;
            const pierceMax = st.pierceCount || 1;
            const hits: CreatureRuntime[] = [primary];
            if (pierceMax > 1) {
              const beamLen = Math.min(rangePx * 1.15, dist + 240);
              const extras: Array<{ cr: CreatureRuntime; proj: number }> = [];
              for (const cand of this.creatures) {
                if (!cand.alive || cand === primary) continue;
                const rx = cand.x - muzzleX;
                const ry = aimY(cand) - muzzleY;
                const proj = rx * ux + ry * uy;
                if (proj < 16 || proj > beamLen) continue;
                if (Math.abs(rx * -uy + ry * ux) <= 38) extras.push({ cr: cand, proj });
              }
              extras.sort((a, b) => a.proj - b.proj);
              hits.push(...extras.slice(0, pierceMax - 1).map((x) => x.cr));
            }
            // S-440 look (was S-437 look): thin, straight pale blue line from the barrel tip (left or right, any upgrade tier) to the target, fading in under 0.3s. No flash.
            const last = hits[hits.length - 1];
            const tierScale = 1 + (def.level - 1) * 0.08 + (def.spec ? 0.06 : 0);
            const sniperDrawH = 104 * tierScale;
            const sniperSprite = this.sprites?.sprites['phasesniper'];
            const sniperDrawW = sniperDrawH * (sniperSprite ? sniperSprite.width / Math.max(1, sniperSprite.height) : 0.783);
            const tipX = def.pad.x + (def.facingLeft ? -1 : 1) * (0.437 * sniperDrawW);
            const tipY = def.pad.y + 6 - 0.884 * sniperDrawH;
            this.lightningArcs.push({
              points: [
                { x: tipX, y: tipY },
                hits.length > 1
                  ? { x: muzzleX + ux * (dist + 95), y: muzzleY + uy * (dist + 95) }
                  : { x: last.x, y: aimY(last) },
              ],
              color: '#7dd3fc',
              coreColor: '#e0f2fe',
              width: def.spec === 'b' ? 2.9 : 1.6 + def.level * 0.16,
              age: 0,
              life: 0.24,
              style: 'phasesniper',
            });
            const baseDmg = st.dmg || 41.2;
            hits.forEach((cr, idx) => {
              this.damageCreature(cr, idx === 0 ? baseDmg : Math.round(baseDmg * 0.85), {
                damageType: 'true',
                source: def.type,
                sourceDef: def,
              });
            });
            sound.sfx('rail', 70);
          }
        }
      } else if (def.type === 'arclance') {
        // S-386 Arc Lance: one straight bolt of zap at one creature, ground or air (Arc Spear: up to pierceCount in a line).
        // The same shot as the Rail Turret with zap damage, so it breaks a rune shell and does nothing to a Storm Mech. The
        // Balance Lab fights the same way (behavior 'rail', damageType 'electric'). Change no number here without Claude.
        def.cd -= dt * rateBoost;
        if (def.cd <= 0) {
          const rangePx = (st.range || 12) * this.RANGE_UNIT_PX;
          const primary = this.sortTargetsByPriority(
            this.creatures.filter(
              (cr) => cr.alive && this.canTarget(cr) && Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
            ),
            def.targetMode,
            true
          )[0];
          if (primary) {
            def.cd = 1 / (st.rate || 1);
            def.recoil = 0.5;
            def.facingLeft = primary.x < def.pad.x;
            const aimY = (c: CreatureRuntime) => c.y - (this.isFlying(c) ? 34 : 24);
            const muzzleX = def.pad.x + (def.facingLeft ? -26 : 26);
            const muzzleY = def.pad.y - 62;
            const dx = primary.x - muzzleX;
            const dy = aimY(primary) - muzzleY;
            const dist = Math.max(1, Math.hypot(dx, dy));
            const ux = dx / dist;
            const uy = dy / dist;
            const pierceMax = st.pierceCount || 1;
            const hits: CreatureRuntime[] = [primary];
            if (pierceMax > 1) {
              const beamLen = Math.min(rangePx * 1.15, dist + 240);
              const extras: Array<{ cr: CreatureRuntime; proj: number }> = [];
              for (const cand of this.creatures) {
                if (!cand.alive || cand === primary) continue;
                const rx = cand.x - muzzleX;
                const ry = aimY(cand) - muzzleY;
                const proj = rx * ux + ry * uy;
                if (proj < 16 || proj > beamLen) continue;
                if (Math.abs(rx * -uy + ry * ux) <= 38) extras.push({ cr: cand, proj });
              }
              extras.sort((a, b) => a.proj - b.proj);
              hits.push(...extras.slice(0, pierceMax - 1).map((x) => x.cr));
            }

            // S-389 look (replaces S-386 look): one thin, jagged blue-white bolt from the lance tip, gone in under 0.2s,
            // with a small landing spark; Breaker Lance thicker with 2-3 falling metal chips on armored targets; Arc Spear
            // one straight line through hits. Soft edges, no white flash, no shadowBlur. Calm motion: plain thin line only.
            const calm = this.isCalmMotion();
            const isSpear = pierceMax > 1;
            const isBreaker = def.spec === 'b';
            const endDist = isSpear ? Math.min(rangePx * 1.12, Math.max(dist + 95, 220)) : dist;
            const tip = { x: def.pad.x + (def.facingLeft ? -30 : 30), y: def.pad.y - 84 };
            const end = isSpear
              ? { x: muzzleX + ux * endDist, y: muzzleY + uy * endDist }
              : { x: primary.x, y: aimY(primary) };
            const boltWidth = isBreaker ? 2.85 : isSpear ? 2.3 : 1.55 + def.level * 0.22;
            const boltPoints =
              calm || isSpear ? [tip, end] : this.buildJaggedArcPoints(tip.x, tip.y, end.x, end.y, 7);
            this.lightningArcs.push({
              points: boltPoints,
              color: '#7dd3fc',
              coreColor: '#f0f9ff',
              width: boltWidth,
              age: 0,
              life: 0.16,
              style: 'arclance',
            });

            const baseDmg = st.dmg || 38.7;
            hits.forEach((cr, idx) => {
              const hitY = aimY(cr);
              if (!calm) {
                const sparkCount = idx === 0 ? 4 : 2;
                for (let k = 0; k < sparkCount; k++) {
                  const ang = Math.random() * Math.PI * 2;
                  const spd = 48 + Math.random() * 58;
                  this.pushParticle({
                    x: cr.x + (Math.random() - 0.5) * 6,
                    y: hitY + (Math.random() - 0.5) * 6,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd - 12,
                    r: 1.5 + Math.random() * 0.5,
                    color: k % 2 === 0 ? '#e0f2fe' : '#7dd3fc',
                    age: 0,
                    life: 0.14 + Math.random() * 0.06,
                    kind: 'streak',
                    drag: 0.86,
                  });
                }
                if (isBreaker && (CREATURES[cr.type].armor || 0) > 0) {
                  const chipCount = 2 + (Math.random() < 0.55 ? 1 : 0);
                  const chipColors = ['#cbd5e1', '#94a3b8', '#64748b'];
                  for (let c = 0; c < chipCount; c++) {
                    const side = c % 2 === 0 ? -1 : 1;
                    this.pushParticle({
                      x: cr.x + side * (5 + Math.random() * 6),
                      y: hitY + (Math.random() - 0.5) * 10,
                      vx: side * (22 + Math.random() * 34),
                      vy: -32 - Math.random() * 28,
                      r: 2.9 + Math.random() * 0.9,
                      color: chipColors[c % chipColors.length],
                      age: 0,
                      life: 0.44 + Math.random() * 0.14,
                      kind: 'shard',
                      gravity: 210,
                      rot: Math.random() * Math.PI * 2,
                      vrot: side * (5 + Math.random() * 4),
                    });
                  }
                }
              }
              this.damageCreature(cr, idx === 0 ? baseDmg : Math.round(baseDmg * 0.85), {
                armorShred: st.armorShred,
                damageType: 'electric',
                source: def.type,
                sourceDef: def,
              });
            });
            sound.sfx('zap', 60);
          }
        }
      } else if (def.type === 'spike') {
        const rangePx = (st.radius || st.range || 2.2) * this.RANGE_UNIT_PX;
        let hitAny = false;
        for (const cr of this.creatures) {
          if (!cr.alive || this.isFlying(cr)) continue;
          if (CREATURES[cr.type].leapsTraps) continue; // S-204: the Eel Strike leaps a Spike Pit
          if (Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx) {
            hitAny = true;
            // S-284: road trap power for this level (1 unless the level sets trapPower).
            this.damageCreature(cr, (st.dps || 12) * trapPowerFor(this.level, def.type) * rateBoost * dt, {
              damageType: 'physical',
              isDot: true,
              source: def.type,
              sourceDef: def,
            });
            if (st.slow) {
              const resist = CREATURES[cr.type].slowResist || 0;
              const mult = 1 - st.slow * (1 - resist);
              if (mult < cr.slowMult) cr.slowMult = mult;
              cr.slowTimer = Math.max(cr.slowTimer, 0.45 * (1 - resist * 0.5));
              // S-245 look: Tar Pit creatures leave small black tar drips behind them
              if (!this.isCalmMotion() && Math.random() < dt * 6) {
                this.pushParticle({
                  x: cr.x + (Math.random() - 0.5) * 14,
                  y: cr.y + 2 + (Math.random() - 0.5) * 5,
                  vx: 0,
                  vy: 4,
                  r: 3.2 + Math.random() * 1.4,
                  color: '#0f172a',
                  age: 0,
                  life: 0.9,
                  kind: 'dot',
                });
              }
            }
          }
        }
        if (hitAny) {
          def.recoil = Math.max(def.recoil, 0.35);
          if (Math.random() < dt * 8) {
            if (!this.isCalmMotion()) {
              if (def.spec === 'a') {
                this.spawnBurst(def.pad.x + (Math.random() - 0.5) * 32, def.pad.y - 4, '#e2e8f0', 4);
              } else if (def.spec === 'b') {
                this.spawnBurst(def.pad.x + (Math.random() - 0.5) * 30, def.pad.y, '#1e293b', 3);
              } else {
                this.spawnBurst(def.pad.x + (Math.random() - 0.5) * 32, def.pad.y, st.slow ? '#a855f7' : '#38e0ff', 4);
              }
            }
            sound.sfx('spike', 155);
          }
        }
      } else if (def.type === 'shocktrap') {
        // S-269 Shock Trap: every ground creature in the field takes electric damage over time, and every zapEvery
        // seconds the field stuns each of them for zapStun seconds. Slow resist does not cut the stun; a boss gets 45%.
        // The Balance Lab fights the same way (behavior 'shocktrap'). Fliers pass over it.
        const rangePx = (st.radius || 2.8) * this.RANGE_UNIT_PX;
        const inField: CreatureRuntime[] = [];
        for (const cr of this.creatures) {
          if (!cr.alive || this.isFlying(cr)) continue;
          if (CREATURES[cr.type].leapsTraps) continue;
          if (Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx) {
            inField.push(cr);
            this.damageCreature(cr, (st.dps || 0) * trapPowerFor(this.level, def.type) * rateBoost * dt, {
              damageType: 'electric',
              isDot: true,
              source: def.type,
              sourceDef: def,
            });
          }
        }
        // A trap with nobody in it stays ready, so the first creature in is zapped at once; then it waits zapEvery seconds.
        def.zapCd = Math.max(0, (def.zapCd ?? 0) - dt * rateBoost);
        if (def.zapCd <= 0 && inField.length > 0) {
          def.zapCd = st.zapEvery || 4;
          for (const cr of inField) {
            const dur = (st.zapStun || 0.8) * (CREATURES[cr.type].isBoss ? 0.45 : 1);
            if (dur > cr.freezeTimer) {
              cr.freezeTimer = dur;
              cr.shockStunned = true;
              cr.stasisLocked = false;
            }
            this.recordSupportEffect(cr, def.type, def);
            if (!this.isCalmMotion()) this.spawnBurst(cr.x, cr.y - 14, '#facc15', 5);
            this.spawnFloatingText(cr.x, cr.y - 46, 'ZAP!', '#fde047', 0.6);
          }
          sound.sfx('spike', 155);
        } else if (inField.length > 0) {
          // S-274 (Mr. Scott, Dec 17: the trap did not stop the charge): a charging beast that runs onto the trap is
          // zapped at once, even while the trap waits for its next zap. It ends the sprint (the charge rule). The wait
          // is not reset. The Balance Lab fights the same way (sim.ts).
          let zapped = false;
          for (const cr of inField) {
            if (!((cr.chargeT || 0) > 0) || cr.freezeTimer > 0) continue;
            const dur = (st.zapStun || 0.8) * (CREATURES[cr.type].isBoss ? 0.45 : 1);
            cr.freezeTimer = dur;
            cr.shockStunned = true;
            cr.stasisLocked = false;
            this.recordSupportEffect(cr, def.type, def);
            if (!this.isCalmMotion()) this.spawnBurst(cr.x, cr.y - 14, '#facc15', 5);
            this.spawnFloatingText(cr.x, cr.y - 46, 'ZAP!', '#fde047', 0.6);
            zapped = true;
          }
          if (zapped) sound.sfx('spike', 155);
        }
      } else if (def.type === 'fog') {
        // S-198 Poison Fog: every ground creature in the cloud takes acid damage (armor and resist do not count),
        // cannot regrow health while in it and for 1 second after, and loses its armor while in it and for
        // armorShred seconds after. Fliers pass over it. No sound (Mr. Scott, Dec 12). The Balance Lab fights the
        // same way (behavior 'spike', acid damage).
        const rangePx = (st.radius || 3) * this.RANGE_UNIT_PX;
        for (const cr of this.creatures) {
          if (!cr.alive || this.isFlying(cr)) continue;
          if (CREATURES[cr.type].leapsFog) continue; // S-284: the Ember Hound leaps the fog
          if (Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx) {
            this.damageCreature(cr, (st.dps || 0) * trapPowerFor(this.level, def.type) * rateBoost * dt, {
              damageType: 'acid',
              isDot: true,
              corrode: 1.0,
              armorShred: st.armorShred,
              source: def.type,
              sourceDef: def,
            });
            // S-245 look: Corrosive Fog small hissing acid-green sparks on creatures inside it
            if (def.spec === 'b' && !this.isCalmMotion() && Math.random() < dt * 7.5) {
              const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.4;
              const spd = 28 + Math.random() * 34;
              this.pushParticle({
                x: cr.x + (Math.random() - 0.5) * 20,
                y: cr.y - 18 + (Math.random() - 0.5) * 14,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                r: 2.0 + Math.random() * 0.9,
                color: Math.random() < 0.5 ? '#86efac' : '#4ade80',
                age: 0,
                life: 0.28 + Math.random() * 0.14,
                kind: 'streak',
              });
            }
          }
        }
      } else if (def.type === 'gravity' || def.type === 'sonic') {
        // S-306: the Sonic Cannon runs the Gravity Snare's code with its own numbers: plain damage (a shell halves it,
        // a metal coat cuts it), pale blue rings of sound, no tug line. The Balance Lab does the same.
        const isSonic = def.type === 'sonic';
        const rangePx = (st.radius || 2.25) * this.RANGE_UNIT_PX;
        let hitAny = false;
        const trapped: CreatureRuntime[] = [];
        for (const cr of this.creatures) {
          if (!cr.alive) continue;
          const cfg = CREATURES[cr.type];
          if (this.isFlying(cr) && !st.hitsAir) continue;
          if (Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx) {
            hitAny = true;
            trapped.push(cr);
            this.damageCreature(cr, (st.dps || 9) * rateBoost * dt, {
              armorPierce: Boolean(st.armorPierce),
              damageType: isSonic ? 'physical' : 'gravity',
              isDot: true,
              source: def.type,
              sourceDef: def,
            });
            if (st.slow) {
              const gravResist = Math.max(cfg.gravityResist || 0, (cfg.slowResist || 0) * 0.55);
              const mult = 1 - st.slow * (1 - gravResist);
              if (mult < cr.slowMult) cr.slowMult = mult;
              cr.slowTimer = Math.max(cr.slowTimer, 0.5 * (1 - gravResist * 0.5));
              if (mult < 1) {
                this.recordSupportEffect(cr, def.type, def);
              }
            }
          }
        }

        if (isSonic) def.sonicActiveVis = hitAny;

        // Periodic graviton pull-back pulse (drags lighter foes back, grants 5.5s pull anchor recovery, optional armor shred)
        def.pullCd = (def.pullCd ?? (st.pullEvery || 3.2)) - dt * rateBoost;
        if (def.pullCd <= 0 && trapped.length > 0) {
          def.pullCd = st.pullEvery || 3.2;
          def.recoil = 0.65;
          const calm = this.isCalmMotion();
          if (isSonic) {
            // S-310 look: two or three pale blue rings of sound spreading from the horn to the edge of the ring and fading
            const hornY = def.pad.y - 32;
            const isShockwave = def.spec === 'a';
            const isResonator = def.spec === 'b';
            const outerR = isShockwave ? rangePx * 1.08 : rangePx;
            if (isShockwave) {
              // Shockwave: rings a little wider and brighter
              this.rings.push({
                x: def.pad.x,
                y: hornY,
                r0: 14,
                r1: outerR,
                color: '#e0f2fe',
                lineWidth: 4.4,
                age: 0,
                life: 0.48,
                fillAlpha: 0.1,
                still: calm,
                sonicStyle: 'shockwave',
              });
              this.rings.push({
                x: def.pad.x,
                y: hornY,
                r0: 14,
                r1: outerR * 0.94,
                color: '#bae6fd',
                lineWidth: 3.1,
                age: calm ? 0 : -0.065,
                life: 0.44,
                still: calm,
                sonicStyle: 'shockwave',
              });
              if (!calm) {
                this.rings.push({
                  x: def.pad.x,
                  y: hornY,
                  r0: 14,
                  r1: outerR * 0.84,
                  color: '#7dd3fc',
                  lineWidth: 2.2,
                  age: -0.13,
                  life: 0.4,
                  still: false,
                  sonicStyle: 'shockwave',
                });
              }
            } else if (isResonator) {
              // Resonator: pale blue outer sound rings plus a thin sharp inner ring
              this.rings.push({
                x: def.pad.x,
                y: hornY,
                r0: 14,
                r1: outerR,
                color: '#bae6fd',
                lineWidth: 3.2,
                age: 0,
                life: 0.44,
                fillAlpha: 0.07,
                still: calm,
                sonicStyle: 'base',
              });
              if (!calm) {
                this.rings.push({
                  x: def.pad.x,
                  y: hornY,
                  r0: 14,
                  r1: outerR * 0.9,
                  color: '#7dd3fc',
                  lineWidth: 2.2,
                  age: -0.075,
                  life: 0.4,
                  still: false,
                  sonicStyle: 'base',
                });
              }
              this.rings.push({
                x: def.pad.x,
                y: hornY,
                r0: 10,
                r1: outerR * 0.72,
                color: '#f0f9ff',
                lineWidth: 2.1,
                age: calm ? 0 : -0.03,
                life: 0.34,
                still: calm,
                sonicStyle: 'resonator',
              });
            } else {
              // Base Sonic Cannon: two to three pale blue rings spreading smoothly from the horn
              this.rings.push({
                x: def.pad.x,
                y: hornY,
                r0: 14,
                r1: outerR,
                color: '#bae6fd',
                lineWidth: 3.4,
                age: 0,
                life: 0.45,
                fillAlpha: 0.08,
                still: calm,
                sonicStyle: 'base',
              });
              this.rings.push({
                x: def.pad.x,
                y: hornY,
                r0: 14,
                r1: outerR * 0.9,
                color: '#7dd3fc',
                lineWidth: 2.4,
                age: calm ? 0 : -0.07,
                life: 0.41,
                still: calm,
                sonicStyle: 'base',
              });
              if (!calm) {
                this.rings.push({
                  x: def.pad.x,
                  y: hornY,
                  r0: 14,
                  r1: outerR * 0.78,
                  color: '#e0f2fe',
                  lineWidth: 1.8,
                  age: -0.135,
                  life: 0.37,
                  still: false,
                  sonicStyle: 'base',
                });
              }
            }
          } else {
            this.rings.push({
              x: def.pad.x,
              y: def.pad.y,
              r0: rangePx * 0.85,
              r1: 18,
              color: def.spec === 'a' ? '#c084fc' : '#a855f7',
              lineWidth: def.spec === 'a' || def.level >= 3 ? 5 : 4,
              age: 0,
              life: 0.44,
              fillAlpha: 0.14,
              still: calm,
            });
            this.rings.push({
              x: def.pad.x,
              y: def.pad.y,
              r0: 14,
              r1: rangePx * 0.65,
              color: def.spec === 'a' ? '#7e22ce' : '#38e0ff',
              lineWidth: 2.5,
              age: 0,
              life: 0.36,
              still: calm,
            });
            if (!calm) {
              this.spawnExplosion(def.pad.x, def.pad.y, rangePx * 0.62, 'gravity', { shake: 2.8 });
            }
          }
          for (const cr of trapped) {
            const cfg = CREATURES[cr.type];
            const gravResist = cfg.gravityResist || 0;
            if (gravResist >= 0.85) {
              if (cr.resistTextCd <= 0) {
                cr.resistTextCd = 2.8;
                this.spawnFloatingText(cr.x, cr.y - 58, 'GRAV RESIST!', '#d8b4fe', 0.82);
              }
            } else if (cr.pullImmuneTimer <= 0) {
              const pull =
                (st.pullStrength || 0.018) *
                (1 - gravResist) *
                (cfg.isBoss ? 0.4 : 1);
              if (pull > 0.002) {
                const oldX = cr.x;
                const oldY = cr.y;
                cr.s = Math.max(0.01, cr.s - pull);
                const pt = this.paths[cr.pathIdx].pointAt(cr.s);
                const nx = -pt.ty;
                const ny = pt.tx;
                cr.x = pt.x + nx * cr.lane;
                cr.y = pt.y + ny * cr.lane;
                // S-310 look: smooth ~0.2s visual knock-back slide (real cr.s/cr.x/cr.y change immediately; off in calm motion)
                if (!calm) {
                  const prevDrawX = oldX + (cr.knockVisOx || 0);
                  const prevDrawY = oldY + (cr.knockVisOy || 0);
                  cr.knockVisOx = prevDrawX - cr.x;
                  cr.knockVisOy = prevDrawY - cr.y;
                  cr.knockVisT = 0.2;
                  cr.knockVisDur = 0.2;
                }
                cr.pullImmuneTimer = 5.5;
                this.recordSupportEffect(cr, def.type, def);
                // S-245 look: Singularity Well visible tug line on a creature when pulled
                if (def.spec === 'a' && !isSonic) {
                  this.lightningArcs.push({
                    points: [
                      { x: def.pad.x, y: def.pad.y },
                      { x: cr.x, y: cr.y - (this.isFlying(cr) ? 32 : 18) },
                    ],
                    color: '#c084fc',
                    coreColor: '#f5d0fe',
                    width: 3.4,
                    age: 0,
                    life: 0.44,
                    style: 'gravity_tug',
                  });
                }
                if (!calm) {
                  this.spawnBurst(cr.x, cr.y - 16, isSonic ? '#bae6fd' : '#c084fc', 7);
                }
              }
            }
            if (st.armorShred && st.armorShred > 0) {
              const wasIntact = cr.armorShredTimer <= 0 && ((cfg.armor || 0) > 0 || cr.shieldTimer > 0);
              cr.armorShredTimer = Math.max(cr.armorShredTimer, st.armorShred);
              cr.shieldTimer = 0;
              if (wasIntact) {
                this.spawnFloatingText(cr.x, cr.y - 68, 'ARMOR CRACKED!', '#38e0ff', 1.0);
              }
            }
          }
          sound.sfx('gravity', 160);
        }

        // Stasis Anchor specialty: periodic gravity freeze lock (respects gravity/slow resistance & recovery)
        if (st.freezeEvery && st.freezeTime) {
          def.freezeCd -= dt * rateBoost;
          if (def.freezeCd <= 0 && trapped.length > 0) {
            def.freezeCd = st.freezeEvery;
            for (const cr of trapped) {
              const cfg = CREATURES[cr.type];
              const resist = Math.max(cfg.gravityResist || 0, cfg.slowResist || 0);
              if (resist >= 0.75) {
                if (cr.resistTextCd <= 0) {
                  cr.resistTextCd = 2.8;
                  this.spawnFloatingText(cr.x, cr.y - 58, 'STASIS RESIST!', '#d8b4fe', 0.82);
                }
                continue;
              }
              if (cr.freezeImmuneTimer > 0) continue;
              const dur = st.freezeTime * (1 - resist * 0.65) * (cfg.isBoss ? 0.45 : 1);
              if (dur >= 0.25) {
                cr.freezeTimer = Math.max(cr.freezeTimer, dur);
                cr.freezeImmuneTimer = dur + 3.5;
                cr.stasisLocked = true;
                cr.shockStunned = false;
                this.recordSupportEffect(cr, def.type, def);
              }
            }
            this.rings.push({
              x: def.pad.x,
              y: def.pad.y,
              r0: 16,
              r1: rangePx,
              color: '#ddd6fe',
              lineWidth: 4.5,
              age: 0,
              life: 0.48,
              fillAlpha: 0.14,
              still: this.isCalmMotion(),
            });
          }
        }

        if (hitAny && !this.isCalmMotion() && Math.random() < dt * 7) {
          this.spawnBurst(def.pad.x + (Math.random() - 0.5) * 32, def.pad.y, isSonic ? '#bae6fd' : '#c084fc', 3);
        }
      } else if (def.type === 'golem') {
        if (def.downTimer > 0) {
          def.downTimer = Math.max(0, def.downTimer - dt);
          if (def.downTimer === 0) {
            def.hp = def.maxHp;
            this.rings.push({
              x: def.pad.x,
              y: def.pad.y,
              r0: 10,
              r1: 68,
              color: '#38e0ff',
              lineWidth: 4,
              age: 0,
              life: 0.5,
            });
          }
          continue;
        }

        // Grab nearby passing ground enemies up to hold capacity (flying creatures pass overhead)
        def.holding = def.holding.filter((c) => c.alive);
        const holdCap = st.hold || 2;
        if (def.holding.length < holdCap) {
          for (const cr of this.creatures) {
            if (!cr.alive || cr.heldBy || this.isFlying(cr) || def.holding.length >= holdCap) continue;
            // S-204: the Eel Strike leaps over a Golem and the Leviathan is too big to hold.
            if (CREATURES[cr.type].leapsTraps || CREATURES[cr.type].noHold) continue;
            if (Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= 68) {
              cr.heldBy = def;
              def.holding.push(cr);
              this.recordSupportEffect(cr, def.type, def);
            }
          }
        }

        if (def.holding.length > 0) {
          def.cd -= dt * rateBoost;
          if (def.cd <= 0) {
            def.cd = 1 / (st.rate || 0.85);
            def.recoil = 0.65;
            const target = def.holding[0];
            def.facingLeft = target.x < def.pad.x;
            this.damageCreature(target, st.dmg || 16, {
              damageType: 'physical',
              source: def.type,
              sourceDef: def,
            });
            const calm = this.isCalmMotion();
            const isQuake = Boolean(st.cleave) || def.spec === 'b';
            if (!calm) {
              this.spawnExplosion(target.x, target.y, isQuake ? 78 : 50, 'earth', {
                shake: isQuake ? 5.2 : 3.0,
                crater: isQuake,
              });
            }
            if (isQuake) {
              // S-245 look: Quake Golem sends a dust shock ring across the ground under the creatures it holds
              this.rings.push({
                x: def.pad.x,
                y: def.pad.y,
                r0: 16,
                r1: 112,
                color: '#d6b88d',
                lineWidth: 6,
                age: 0,
                life: 0.52,
                fillAlpha: 0.16,
                dustShock: true,
                still: calm,
              });
            } else {
              this.rings.push({
                x: target.x,
                y: target.y,
                r0: 10,
                r1: def.level >= 3 ? 66 : 58,
                color: def.spec === 'a' ? '#86efac' : '#38e0ff',
                lineWidth: def.level >= 3 ? 4.8 : 4,
                age: 0,
                life: 0.42,
                fillAlpha: 0.14,
              });
            }
            sound.sfx('golemSlam', 85);

            if (st.cleave) {
              for (const cr of this.creatures) {
                if (
                  cr.alive &&
                  cr !== target &&
                  !this.isFlying(cr) &&
                  Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= 105
                ) {
                  this.damageCreature(cr, (st.dmg || 16) * 0.65, {
                    damageType: 'physical',
                    source: def.type,
                    sourceDef: def,
                  });
                }
              }
            }
          }
        } else if (def.hp < def.maxHp) {
          def.hp = Math.min(def.maxHp, def.hp + def.maxHp * 0.08 * dt);
        }
      } else if (def.type === 'net') {
        // S-205 Net Boat. Slows every creature in its ring (ground and air); Grounding Nets (specialty a) pull a flier down for
        // groundsAir seconds, at most once every groundEvery seconds per flier; Barbed Nets (specialty b) hurt (dps).
        const rangePx = (st.range || 8) * this.RANGE_UNIT_PX;
        const groundsAir = st.groundsAir || 0;
        const groundEvery = st.groundEvery || 5;
        const isBarbed = (st.dps || 0) > 0;
        let netted = false;
        const inRangeCreatures: CreatureRuntime[] = [];
        for (const cr of this.creatures) {
          if (!cr.alive) continue;
          if (Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) > rangePx) continue;
          inRangeCreatures.push(cr);
          const crCfg = CREATURES[cr.type];
          if (groundsAir && crCfg.flying && !((cr.netCool || 0) > 0)) {
            cr.swoopTimer = Math.max(cr.swoopTimer || 0, groundsAir);
            cr.netCool = groundEvery;
            this.recordSupportEffect(cr, def.type, def);
            // S-205 / S-244 look: weighted net dropping a flier down with a small splash ring
            def.facingLeft = cr.x < def.pad.x;
            def.recoil = 1;
            const bowX = def.pad.x + (def.facingLeft ? -26 : 26);
            const bowY = def.pad.y - 44;
            this.netCasts.push({
              kind: 'grounding',
              sx: bowX,
              sy: bowY,
              tx: cr.x,
              ty: cr.y - 12,
              target: cr,
              barbed: isBarbed,
              age: 0,
              life: 0.48,
              arcHeight: 14,
              netScale: 1.35,
              groundingSpec: true,
            });
            // Small water splash ring where the grounded flier drops
            this.rings.push({
              x: cr.x,
              y: cr.y - 4,
              r0: 6,
              r1: 36,
              color: '#38bdf8',
              lineWidth: 3.4,
              age: 0,
              life: 0.44,
              fillAlpha: 0.16,
            });
            this.rings.push({
              x: cr.x,
              y: cr.y - 4,
              r0: 4,
              r1: 22,
              color: '#f0f9ff',
              lineWidth: 2,
              age: 0,
              life: 0.3,
            });
            if (!this.isCalmMotion()) {
              this.spawnBurst(cr.x, cr.y - 16, '#7dd3fc', 8);
            }
            this.spawnFloatingText(cr.x, cr.y - 54, 'GROUNDED!', '#bae6fd', 0.9);
          }
          if (!crCfg.frostproof) {
            netted = true;
            const resist = crCfg.slowResist || 0;
            const mult = 1 - (st.slow || 0.5) * (1 - resist);
            if (mult < cr.slowMult) cr.slowMult = mult;
            cr.slowTimer = Math.max(cr.slowTimer, 0.45 * (1 - resist * 0.5));
            cr.netVisualTimer = Math.max(cr.netVisualTimer || 0, 0.6);
            if (mult < 1) this.recordSupportEffect(cr, def.type, def);
          }
          if (st.dps) {
            cr.netBarbedTimer = Math.max(cr.netBarbedTimer || 0, 0.6);
            this.damageCreature(cr, st.dps * rateBoost * dt, { damageType: 'frost', isDot: true, source: def.type, sourceDef: def });
            if (!this.isCalmMotion() && Math.random() < dt * 3.2) {
              // S-244 look: small red sparks on creatures caught in Barbed Nets
              for (let s = 0; s < 3; s++) {
                const ang = Math.random() * Math.PI * 2;
                const spd = 42 + Math.random() * 52;
                this.pushParticle({
                  x: cr.x + (Math.random() - 0.5) * 18,
                  y: cr.y - 22 + (Math.random() - 0.5) * 14,
                  vx: Math.cos(ang) * spd,
                  vy: Math.sin(ang) * spd - 14,
                  r: 2.0 + Math.random() * 0.8,
                  color: s === 0 ? '#fca5a5' : '#ef4444',
                  age: 0,
                  life: 0.24 + Math.random() * 0.12,
                  kind: 'streak',
                });
              }
            }
          }
        }
        def.netCastVisCd = Math.max(0, (def.netCastVisCd || 0) - dt);
        if ((netted || inRangeCreatures.length > 0) && def.netCastVisCd <= 0) {
          // S-205 / S-244 look: launch woven nets from bow ballista (L2 slightly bigger, L3 bigger, Grounding weighted, Barbed dark barbed)
          def.netCastVisCd = 0.92;
          inRangeCreatures.sort((a, b) => b.s - a.s);
          const targets = inRangeCreatures.slice(0, 2);
          const lead = targets[0];
          def.facingLeft = lead.x < def.pad.x;
          def.recoil = 1;
          const bowX = def.pad.x + (def.facingLeft ? -26 : 26);
          const bowY = def.pad.y - 44;
          const netScale =
            def.spec === 'a'
              ? 1.32
              : def.spec === 'b' || isBarbed
              ? 1.34
              : def.level >= 3
              ? 1.44
              : def.level === 2
              ? 1.18
              : 1.0;
          for (let ti = 0; ti < targets.length; ti++) {
            const tgt = targets[ti];
            const dist = Math.hypot(tgt.x - bowX, tgt.y - bowY);
            this.netCasts.push({
              kind: 'cast',
              sx: bowX,
              sy: bowY,
              tx: tgt.x,
              ty: tgt.y - 22,
              target: tgt,
              barbed: isBarbed || def.spec === 'b',
              age: 0,
              life: Math.max(0.32, Math.min(0.56, dist / 620)),
              arcHeight: Math.min(72, 24 + dist * 0.14),
              netScale,
              groundingSpec: def.spec === 'a' || groundsAir > 0,
            });
          }
          this.rings.push({
            x: def.pad.x,
            y: def.pad.y + 4,
            r0: 24,
            r1: def.level >= 3 || def.spec ? 76 : 68,
            color: isBarbed ? '#fca5a5' : '#7dd3fc',
            lineWidth: 2.2,
            age: 0,
            life: 0.55,
          });
        }
      } else if (def.type === 'chrono') {
        // S-373 Chrono Tower: slows every creature in the ring, ground and air, and wears it down a little. Time Lock stops
        // them for freezeTime once every freezeEvery seconds (a boss for less time). The Balance Lab fights the same way
        // (sim.ts, behavior 'frost').
        const rangePx = (st.range || 9) * this.RANGE_UNIT_PX;
        const inRing = this.creatures.filter(
          (cr) => cr.alive && Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
        );
        for (const cr of inRing) {
          const crCfg = CREATURES[cr.type];
          if (!crCfg.frostproof) {
            const resist = crCfg.slowResist || 0;
            const mult = 1 - (st.slow || 0.5) * (1 - resist);
            if (mult < cr.slowMult) cr.slowMult = mult;
            cr.slowTimer = Math.max(cr.slowTimer, 0.45 * (1 - resist * 0.5));
            cr.chronoTimer = 0.45;
            if (def.spec === 'b') cr.chronoDecayTimer = 0.45;
            if (mult < 1) this.recordSupportEffect(cr, def.type, def);
          }
          if (st.dps) {
            if (def.spec === 'b') cr.chronoDecayTimer = 0.45;
            this.damageCreature(cr, st.dps * rateBoost * dt, {
              damageType: 'physical',
              isDot: true,
              source: def.type,
              sourceDef: def,
            });
          }
        }
        if (st.freezeEvery) {
          def.freezeCd -= dt * rateBoost;
          if (def.freezeCd <= 0) {
            const victims = inRing.filter((c) => c.alive && !CREATURES[c.type].frostproof);
            if (victims.length > 0) {
              def.freezeCd = st.freezeEvery;
              let maxLockDur = 0;
              for (const v of victims) {
                const vCfg = CREATURES[v.type];
                const slowRes = vCfg.slowResist || 0;
                if (slowRes >= 0.75 || v.freezeImmuneTimer > 0) continue;
                const dur = (st.freezeTime || 1.6) * (1 - slowRes * 0.65) * (vCfg.isBoss ? 0.45 : 1);
                if (dur >= 0.25) {
                  v.freezeTimer = Math.max(v.freezeTimer, dur);
                  v.freezeImmuneTimer = dur + 3.5;
                  v.stasisLocked = false;
                  v.shockStunned = false;
                  v.timeLocked = true;
                  if (dur > maxLockDur) maxLockDur = dur;
                  this.recordSupportEffect(v, def.type, def);
                }
              }
              if (maxLockDur > 0) {
                def.chronoHandHoldTimer = Math.max(def.chronoHandHoldTimer || 0, maxLockDur);
              }
            }
          }
        }
      } else if (def.type === 'frost') {
        const rangePx = (st.range || 3.8) * this.RANGE_UNIT_PX;
        let slowedAny = false;
        for (const cr of this.creatures) {
          if (!cr.alive) continue;
          if (Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx) {
            const crCfg = CREATURES[cr.type];
            if (crCfg.frostproof) {
              if (!this.frostproofShown) {
                this.frostproofShown = true;
                this.spawnFloatingText(cr.x, cr.y - 58, 'Frostproof!', '#bae6fd', 0.92);
              }
            } else {
              slowedAny = true;
              const resist = crCfg.slowResist || 0;
              const mult = 1 - (st.slow || 0.35) * (1 - resist);
              if (mult < cr.slowMult) cr.slowMult = mult;
              cr.slowTimer = Math.max(cr.slowTimer, 0.45 * (1 - resist * 0.5));
              if (mult < 1) {
                this.recordSupportEffect(cr, def.type, def);
              }
            }
            if (st.dps) {
              // S-400: a level may weaken the Chrono Tower's harm (trapPower.chrono). Its slow stays.
              this.damageCreature(cr, st.dps * trapPowerFor(this.level, def.type) * rateBoost * dt, {
                damageType: 'frost',
                isDot: true,
                source: def.type,
                sourceDef: def,
              });
            }
          }
        }
        if (slowedAny && !this.isCalmMotion() && Math.random() < dt * 2.2) {
          this.rings.push({
            x: def.pad.x,
            y: def.pad.y,
            r0: 16,
            r1: rangePx * 0.85,
            color: def.level >= 3 ? '#bae6fd' : '#7dd3fc',
            lineWidth: def.level >= 3 ? 3.2 : 2.5,
            age: 0,
            life: 0.65,
          });
        }
        if (st.freezeEvery) {
          def.freezeCd -= dt * rateBoost;
          if (def.freezeCd <= 0) {
            const victims = this.creatures.filter(
              (c) =>
                c.alive &&
                !CREATURES[c.type].frostproof &&
                Math.hypot(c.x - def.pad.x, c.y - def.pad.y) <= rangePx
            );
            if (victims.length > 0) {
              def.freezeCd = st.freezeEvery;
              def.recoil = 0.5;
              for (const v of victims) {
                const vCfg = CREATURES[v.type];
                if (vCfg.frostproof) continue;
                const slowRes = vCfg.slowResist || 0;
                if (slowRes >= 0.75) {
                  if (v.resistTextCd <= 0) {
                    v.resistTextCd = 2.8;
                    this.spawnFloatingText(v.x, v.y - 58, 'FROST RESIST!', '#7dd3fc', 0.82);
                  }
                  continue;
                }
                if (v.freezeImmuneTimer > 0) continue;
                const dur = (st.freezeTime || 1.45) * (1 - slowRes * 0.65) * (vCfg.isBoss ? 0.45 : 1);
                if (dur >= 0.25) {
                  v.freezeTimer = Math.max(v.freezeTimer, dur);
                  v.freezeImmuneTimer = dur + 3.5;
                  v.stasisLocked = false;
                  v.shockStunned = false;
                  v.timeLocked = false;
                  this.recordSupportEffect(v, def.type, def);
                }
              }
              if (!this.isCalmMotion()) {
                this.spawnExplosion(def.pad.x, def.pad.y, rangePx * 0.68, 'frost', { shake: 2.2 });
              }
              // S-244 look: Glacier Totem quick wave of ice crawling out across the ring
              this.rings.push({
                x: def.pad.x,
                y: def.pad.y,
                r0: 14,
                r1: rangePx,
                color: '#e0f2fe',
                lineWidth: 5.5,
                age: 0,
                life: 0.62,
                fillAlpha: 0.2,
                iceWave: true,
                still: this.isCalmMotion(),
              });
              sound.sfx('frost', 120);
            }
          }
        }
      }
    }
    this.aimingDef = null; // S-420

    // Update arrows & ember cannon shells
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (p.target.alive) {
        p.tx = p.target.x;
        p.ty = p.target.y - (p.kind === 'ember' || p.kind === 'acid' || p.kind === 'foam' || p.kind === 'flame' || p.kind === 'mortar' || p.kind === 'cryo' || p.kind === 'plasma' || p.kind === 'photon' || p.kind === 'starfall' || p.kind === 'nova' ? 14 : p.kind === 'flak' ? 34 : 22);
      }
      p.progress += dt / p.duration;
      if (p.progress >= 1) {
        if (p.kind === 'ember' && p.splashRadius) {
          const calm = this.isCalmMotion();
          const isInferno = p.look === 'ember_a' || (!p.look && p.splashRadius >= 75);
          const isRepeater = p.look === 'ember_b';
          const isEmberL3 = p.look === 'ember_l3';
          if (isRepeater) {
            // S-243 look: Cinder Repeater compact quick blasts
            this.spawnExplosion(
              p.tx,
              p.ty,
              Math.max(30, p.splashRadius * 0.62),
              'fire',
              { shake: 0, light: true }
            );
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: 6,
              r1: p.splashRadius * 0.85,
              color: '#fbbf24',
              lineWidth: 4,
              age: 0,
              life: 0.28,
              fillAlpha: 0.18,
              still: calm,
            });
            if (!calm) this.spawnBurst(p.tx, p.ty, '#fde047', 5);
          } else if (isInferno) {
            // S-243 look: Inferno Mortar huge fireball blast + fading dark scorch mark on the ground
            this.spawnExplosion(
              p.tx,
              p.ty,
              Math.max(76, p.splashRadius * 1.12),
              'inferno',
              { shake: calm ? 0 : 6.0, crater: true }
            );
            this.rings.push({
              x: p.tx,
              y: p.ty + 4,
              r0: p.splashRadius * 0.68,
              r1: p.splashRadius * 0.72,
              color: '#1c1917',
              lineWidth: 0,
              age: 0,
              life: 2.6,
              fillAlpha: 0.48,
              still: true,
            });
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: 14,
              r1: p.splashRadius * 1.2,
              color: '#f97316',
              lineWidth: 8.5,
              age: 0,
              life: 0.54,
              fillAlpha: 0.28,
              still: calm,
            });
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: 8,
              r1: p.splashRadius * 0.82,
              color: '#fef08a',
              lineWidth: 5,
              age: 0,
              life: 0.34,
              still: calm,
            });
          } else {
            this.spawnExplosion(
              p.tx,
              p.ty,
              Math.max(58, p.splashRadius * (isEmberL3 ? 1.06 : 0.96)),
              'fire',
              { shake: calm ? 0 : isEmberL3 ? 5.2 : 4.6, crater: true }
            );
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: 12,
              r1: p.splashRadius * (isEmberL3 ? 1.2 : 1.15),
              color: '#fb923c',
              lineWidth: isEmberL3 ? 8 : 7,
              age: 0,
              life: 0.48,
              fillAlpha: isEmberL3 ? 0.27 : 0.24,
              still: calm,
            });
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: 6,
              r1: p.splashRadius * (isEmberL3 ? 0.78 : 0.72),
              color: '#fef08a',
              lineWidth: isEmberL3 ? 5 : 4.5,
              age: 0,
              life: 0.3,
              still: calm,
            });
          }
          for (const cr of this.creatures) {
            if (!cr.alive) continue;
            if (Math.hypot(cr.x - p.tx, cr.y - p.ty) <= p.splashRadius) {
              this.damageCreature(cr, p.dmg, {
                damageType: 'fire',
                source: 'ember',
                sourceDef: p.sourceDef,
              });
            }
          }
          sound.sfx('explosion', 55);
        } else if (p.kind === 'nova') {
          // S-505: the shell bursts. Every creature within the splash, ground or air, takes true damage.
          const r = p.splashRadius || 0;
          // S-508 look (replaces S-505 look): one wide soft pale-blue ring opens to exact blast edge r1 and fades once in 0.7s,
          // with a light inner wash and high-contrast dark-blue under-edge. Nova Shell (spec 'b') gets a tighter ring.
          // No flash, no shake. Calm motion: plain still ring at exact r1.
          const calm = this.isCalmMotion();
          const isSupernova = p.sourceDef?.spec === 'a';
          const isNovaShell = p.sourceDef?.spec === 'b';
          // S-529 look (replaces S-526 look): The Photon Fortress: one wide soft pale gold ring with a dark brown under-edge, opening to the exact
          // edge of the blast and fading once in 0.8s, with a light gold wash inside. Dawn Fortress ('a') gets a larger ring; Final Light ('b') gets a tight ring.
          if (p.sourceDef?.type === 'fortress') {
            const fSpec: 'base' | 'a' | 'b' = isSupernova ? 'a' : isNovaShell ? 'b' : 'base';
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: calm ? r : Math.min(fSpec === 'b' ? 16 : 24, r * 0.14),
              r1: r,
              color: fSpec === 'b' ? '#fef08a' : '#fde68a',
              lineWidth: calm ? (fSpec === 'b' ? 2.8 : fSpec === 'a' ? 3.8 : 3.2) : fSpec === 'b' ? 3.0 : fSpec === 'a' ? 5.0 : 4.0,
              age: 0,
              life: 0.8,
              fillAlpha: calm ? 0 : fSpec === 'b' ? 0.09 : fSpec === 'a' ? 0.15 : 0.125,
              still: calm,
              photonStyle: true,
              fortressStyle: true,
              fortressSpec: fSpec,
            });
          } else
          this.rings.push({
            x: p.tx,
            y: p.ty,
            r0: calm ? r : Math.min(22, r * 0.14),
            r1: r,
            color: '#cfe8ff',
            lineWidth: calm ? (isNovaShell ? 3 : 3.4) : isNovaShell ? 2.6 : isSupernova ? 4.6 : 3.8,
            age: 0,
            life: 0.7,
            fillAlpha: calm ? 0 : isNovaShell ? 0.08 : isSupernova ? 0.14 : 0.11,
            still: calm,
            photonStyle: true,
            novaStyle: true,
            novaTight: isNovaShell,
          });
          for (const cr of this.creatures) {
            if (!cr.alive) continue;
            if (Math.hypot(cr.x - p.tx, cr.y - p.ty) <= r) {
              this.damageCreature(cr, p.dmg, { damageType: 'true', source: p.sourceDef?.type === 'fortress' ? 'fortress' : 'nova', sourceDef: p.sourceDef });
            }
          }
          sound.sfx('explosion', 60);
        } else if (p.kind === 'starfall') {
          // S-483: the bolts land. Every creature within the splash, ground or air, takes true damage.
          const r = p.splashRadius || 0;
          // S-486 look (replaces S-483 look): one soft gold ring opens to the exact edge of the blast and fades once over 0.5s.
          // Star Spear (spec 'b') gets a tighter stroke; subtle dark-brown outer edge keeps it legible on pale roads. No flash, no shake.
          const calm = this.isCalmMotion();
          const isStarSpear = p.sourceDef?.spec === 'b';
          this.rings.push({
            x: p.tx,
            y: p.ty,
            r0: calm ? r : Math.min(isStarSpear ? 12 : 18, r * 0.16),
            r1: r,
            color: '#fde68a',
            lineWidth: calm ? 1.8 : isStarSpear ? 2.5 : 3.0,
            age: 0,
            life: 0.5,
            fillAlpha: calm ? 0 : isStarSpear ? 0.08 : 0.1,
            still: calm,
            photonStyle: true,
            starfallStyle: true,
          });
          for (const cr of this.creatures) {
            if (!cr.alive) continue;
            if (Math.hypot(cr.x - p.tx, cr.y - p.ty) <= r) {
              this.damageCreature(cr, p.dmg, { damageType: 'true', source: 'starfall', sourceDef: p.sourceDef });
            }
          }
          sound.sfx('explosion', 40);
        } else if (p.kind === 'photon') {
          // S-452: the light bursts. Every creature within the splash, ground or air, takes true damage.
          const r = p.splashRadius || 0;
          // S-455 look (was S-452 look): one soft gold ring opens to the exact edge of the blast and fades in 0.5s, with a light gold wash inside.
          // No white flash, no screen shake. Calm motion: one thin ring that does not move.
          const calm = this.isCalmMotion();
          this.rings.push({
            x: p.tx,
            y: p.ty,
            r0: calm ? r : Math.min(18, r * 0.16),
            r1: r,
            color: '#fde68a',
            lineWidth: calm ? 1.8 : 3.6,
            age: 0,
            life: 0.5,
            fillAlpha: calm ? 0 : 0.14,
            still: calm,
            photonStyle: true,
          });
          for (const cr of this.creatures) {
            if (!cr.alive) continue;
            if (Math.hypot(cr.x - p.tx, cr.y - p.ty) <= r) {
              this.damageCreature(cr, p.dmg, { damageType: 'true', source: 'photon', sourceDef: p.sourceDef });
            }
          }
          sound.sfx('explosion', 40);
        } else if (p.kind === 'plasma') {
          // S-279: the plasma shot bursts. Every creature within the splash, ground or air, takes physical damage.
          const r = p.splashRadius || 0;
          const calm = this.isCalmMotion();
          // S-281 look (was S-279 look): heavy blue-white plasma burst; outer ring matches exact blast radius r
          this.spawnExplosion(p.tx, p.ty, Math.max(58, r), 'plasma', { shake: calm ? 0 : 4, light: calm });
          this.rings.push({
            x: p.tx,
            y: p.ty,
            r0: 12,
            r1: r,
            color: '#38bdf8',
            lineWidth: 6.5,
            age: 0,
            life: 0.46,
            fillAlpha: 0.16,
            still: calm,
          });
          this.rings.push({
            x: p.tx,
            y: p.ty,
            r0: 8,
            r1: r * 0.62,
            color: '#e0f2fe',
            lineWidth: 4,
            age: 0,
            life: 0.3,
            fillAlpha: 0.18,
            still: calm,
          });
          if (!calm) {
            for (let m = 0; m < 8; m++) {
              const ang = (m / 8) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
              const spd = Math.max(95, r * 1.45) * (0.8 + Math.random() * 0.35);
              this.pushParticle({
                x: p.tx + Math.cos(ang) * 8,
                y: p.ty + Math.sin(ang) * 6,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd * 0.72 - 14,
                r: 2.6 + Math.random() * 1.5,
                color: m % 2 === 0 ? '#ffffff' : '#7dd3fc',
                age: 0,
                life: 0.32 + Math.random() * 0.14,
                kind: 'streak',
                glow: true,
                drag: 2.2,
              });
            }
          }
          for (const cr of this.creatures) {
            if (!cr.alive) continue;
            if (Math.hypot(cr.x - p.tx, cr.y - p.ty) <= r) {
              this.damageCreature(cr, p.dmg, { damageType: 'physical', source: 'plasma', sourceDef: p.sourceDef });
            }
          }
          sound.sfx('explosion', 55);
        } else if (p.kind === 'flak') {
          // S-144: flak bursts in the air. Only flying creatures take damage (splash and Seeker shell alike).
          const r = p.splashRadius || 0;
          const calm = this.isCalmMotion();
          // S-187 / S-243 look: L1 base burst, L2/L3 bigger bursts, Storm wide ring of shrapnel puffs, Seeker tight blast
          const puffR = r > 0 ? r : 26;
          if (p.look === 'flak_a') {
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: Math.max(12, puffR * 0.35),
              r1: puffR * 1.05,
              color: '#fde68a',
              lineWidth: 5.5,
              age: 0,
              life: 0.52,
              fillAlpha: 0.14,
              circle: true,
              still: calm,
              shrapnelPuffs: 7,
            });
            if (!calm) {
              this.spawnBurst(p.tx, p.ty, '#fde68a', 6);
              this.spawnBurst(p.tx, p.ty, '#475569', 6);
            }
          } else if (p.look === 'flak_b') {
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: 20,
              r1: 20,
              color: '#334155',
              lineWidth: 0,
              age: 0,
              life: 0.42,
              fillAlpha: 0.48,
              circle: true,
              still: true,
            });
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: 5,
              r1: 26,
              color: '#f97316',
              lineWidth: 4.8,
              age: 0,
              life: 0.3,
              fillAlpha: 0.28,
              circle: true,
              still: calm,
            });
            if (!calm) this.spawnBurst(p.tx, p.ty, '#f87171', 6);
          } else {
            const burstScale = p.look === 'flak_l3' ? 1.25 : p.look === 'flak_l2' ? 1.12 : 1.0;
            const scaledR = puffR * burstScale;
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: scaledR,
              r1: scaledR,
              color: '#475569',
              lineWidth: 0,
              age: 0,
              life: 0.55,
              fillAlpha: p.look === 'flak_l3' ? 0.5 : 0.45,
              circle: true,
              still: true,
            });
            if (!p.look) {
              this.rings.push({
                x: p.tx,
                y: p.ty,
                r0: 14,
                r1: 14,
                color: '#fbbf24',
                lineWidth: 0,
                age: 0,
                life: 0.12,
                fillAlpha: 0.9,
                circle: true,
              });
            } else {
              this.rings.push({
                x: p.tx,
                y: p.ty,
                r0: 8,
                r1: scaledR * 0.72,
                color: '#fde68a',
                lineWidth: p.look === 'flak_l3' ? 4 : 3,
                age: 0,
                life: 0.32,
                fillAlpha: 0.25,
                circle: true,
                still: calm,
              });
            }
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: 6,
              r1: scaledR,
              color: '#f59e0b',
              lineWidth: p.look === 'flak_l3' ? 6.5 : p.look === 'flak_l2' ? 5.5 : 5,
              age: 0,
              life: 0.34,
              circle: true,
              still: calm,
            });
            if (!calm) this.spawnBurst(p.tx, p.ty, '#64748b', p.look === 'flak_l3' ? 10 : 8);
          }
          if (r > 0) {
            for (const cr of this.creatures) {
              if (!cr.alive || !this.isFlying(cr)) continue;
              if (Math.hypot(cr.x - p.tx, cr.y - p.ty) <= r) {
                this.damageCreature(cr, p.dmg, { damageType: 'physical', source: 'flak', sourceDef: p.sourceDef });
              }
            }
          } else if (p.target.alive && this.isFlying(p.target)) {
            this.damageCreature(p.target, p.dmg, { damageType: 'physical', source: 'flak', sourceDef: p.sourceDef });
          }
          sound.sfx('explosion', 35);
        } else if (p.kind === 'mortar') {
          // S-183: the shell lands. Ground creatures within the splash take physical damage; fliers take none.
          const r = p.splashRadius || 0;
          const calm = this.isCalmMotion();
          // S-183 / S-243 look: L3 water splash ring, Cluster 5 small splashes across blast area, Siege heavy blast + small shake
          if (p.look === 'mortar_a') {
            const spreadR = r * 0.62;
            const subR = Math.max(22, r * 0.36);
            for (let k = 0; k < 5; k++) {
              const ang = (k / 5) * Math.PI * 2 + 0.3;
              const sx = p.tx + Math.cos(ang) * spreadR;
              const sy = p.ty + Math.sin(ang) * spreadR * 0.68;
              this.rings.push({
                x: sx,
                y: sy,
                r0: 5,
                r1: subR,
                color: '#38bdf8',
                lineWidth: 3.6,
                age: 0,
                life: 0.42,
                fillAlpha: 0.18,
                still: calm,
              });
              if (!calm) this.spawnBurst(sx, sy, '#bae6fd', 3);
            }
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: r * 0.5,
              r1: r,
              color: '#bae6fd',
              lineWidth: 2,
              age: 0,
              life: 0.44,
              still: calm,
            });
          } else if (p.look === 'mortar_b') {
            this.spawnExplosion(p.tx, p.ty, Math.max(66, r * 1.05), 'earth', {
              shake: calm ? 0 : 3.2,
              crater: true,
            });
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: 12,
              r1: r * 1.08,
              color: '#94a3b8',
              lineWidth: 8,
              age: 0,
              life: 0.52,
              fillAlpha: 0.24,
              still: calm,
            });
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: 8,
              r1: r * 0.66,
              color: '#e2e8f0',
              lineWidth: 4.5,
              age: 0,
              life: 0.34,
              still: calm,
            });
          } else if (p.look === 'mortar_l3') {
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: 12,
              r1: r * 1.08,
              color: '#38bdf8',
              lineWidth: 6,
              age: 0,
              life: 0.48,
              fillAlpha: 0.2,
              still: calm,
            });
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: 6,
              r1: r * 0.72,
              color: '#e0f2fe',
              lineWidth: 3,
              age: 0,
              life: 0.36,
              still: calm,
            });
            if (!calm) this.spawnBurst(p.tx, p.ty, '#7dd3fc', 10);
          } else {
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: 10,
              r1: r * 1.05,
              color: p.look === 'mortar_l2' ? '#7dd3fc' : '#94a3b8',
              lineWidth: p.look === 'mortar_l2' ? 6.5 : 6,
              age: 0,
              life: 0.45,
              fillAlpha: 0.18,
              still: calm,
            });
            if (!calm) this.spawnBurst(p.tx, p.ty, '#cbd5e1', 10);
          }
          for (const cr of this.creatures) {
            if (!cr.alive || this.isFlying(cr)) continue;
            if (Math.hypot(cr.x - p.tx, cr.y - p.ty) <= r) {
              this.damageCreature(cr, p.dmg, { damageType: 'physical', source: 'mortar', sourceDef: p.sourceDef });
            }
          }
          sound.sfx('explosion', 60);
        } else if (p.kind === 'rocket') {
          // S-248: the rocket bursts. Every creature within the splash, ground or air, takes physical damage.
          const r = p.splashRadius || 0;
          const cx = p.tx;
          const cy = p.ty + 22;
          // S-248 / S-334 look: Missile Silo Cluster = three small bursts close together; Bunker = one heavy deep-orange blast; no flashing.
          const calm = this.isCalmMotion();
          const isMissile = p.sourceDef?.type === 'missile';
          const isBunker = Boolean(p.armorShred) || p.sourceDef?.spec === 'b';
          const isClusterMissile = isMissile && p.sourceDef?.spec === 'a';
          if (isClusterMissile) {
            // Faint outer ring showing the wide splash zone + three small bursts close together
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: calm ? r : r * 0.35,
              r1: r,
              color: '#fbbf24',
              lineWidth: 2.5,
              age: 0,
              life: 0.34,
              fillAlpha: 0.08,
              still: calm,
            });
            const subR = Math.max(22, r * 0.42);
            const clusterOffsets: Array<[number, number]> = [
              [-r * 0.25, -r * 0.14],
              [r * 0.27, -r * 0.08],
              [-r * 0.02, r * 0.22],
            ];
            for (const [ox, oy] of clusterOffsets) {
              const bx = p.tx + ox;
              const by = p.ty + oy;
              this.rings.push({
                x: bx,
                y: by,
                r0: calm ? subR : 6,
                r1: subR,
                color: '#f97316',
                lineWidth: 4,
                age: 0,
                life: 0.36,
                fillAlpha: 0.22,
                still: calm,
              });
              this.rings.push({
                x: bx,
                y: by,
                r0: calm ? subR * 0.56 : 4,
                r1: subR * 0.56,
                color: '#fde047',
                lineWidth: 2.6,
                age: 0,
                life: 0.28,
                fillAlpha: 0.22,
                still: calm,
              });
              if (!calm) {
                this.spawnBurst(bx, by, '#fb923c', 5);
              }
            }
          } else if (isMissile && isBunker) {
            // Bunker Missiles: one heavy, deep orange blast
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: calm ? r : 12,
              r1: r,
              color: '#c2410c',
              lineWidth: 7.5,
              age: 0,
              life: 0.48,
              fillAlpha: 0.28,
              still: calm,
            });
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: calm ? r * 0.66 : 8,
              r1: r * 0.66,
              color: '#ea580c',
              lineWidth: 5,
              age: 0,
              life: 0.36,
              fillAlpha: 0.32,
              still: calm,
            });
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: calm ? r * 0.36 : 5,
              r1: r * 0.36,
              color: '#9a3412',
              lineWidth: 3.5,
              age: 0,
              life: 0.3,
              fillAlpha: 0.34,
              still: calm,
            });
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: calm ? r * 0.92 : 16,
              r1: r * 0.92,
              color: '#292524',
              lineWidth: 3.6,
              age: 0,
              life: 0.5,
              still: calm,
            });
            if (!calm) {
              this.spawnBurst(p.tx, p.ty, '#ea580c', 12);
              this.spawnBurst(p.tx, p.ty, '#44403c', 6);
            }
          } else {
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: calm ? r : 10,
              r1: r,
              color: isBunker ? '#f97316' : isMissile ? '#fb923c' : '#fdba74',
              lineWidth: isBunker ? 6.5 : isMissile ? 5.2 : 4.5,
              age: 0,
              life: isBunker ? 0.44 : isMissile ? 0.4 : 0.36,
              fillAlpha: isBunker ? 0.24 : isMissile ? 0.22 : 0.18,
              still: calm,
            });
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: calm ? r * (isBunker ? 0.64 : 0.56) : 6,
              r1: r * (isBunker ? 0.64 : 0.56),
              color: isBunker ? '#fb923c' : '#fbbf24',
              lineWidth: isBunker ? 4 : 3,
              age: 0,
              life: 0.28,
              fillAlpha: isBunker ? 0.28 : 0.2,
              still: calm,
            });
            if (isBunker) {
              this.rings.push({
                x: p.tx,
                y: p.ty,
                r0: calm ? r * 0.88 : 14,
                r1: r * 0.88,
                color: '#44403c',
                lineWidth: 3.2,
                age: 0,
                life: 0.46,
                still: calm,
              });
            }
            if (!calm) {
              this.spawnBurst(p.tx, p.ty, isBunker ? '#f97316' : isMissile ? '#fb923c' : '#fdba74', isBunker ? 10 : isMissile ? 9 : 7);
              if (isBunker) {
                this.spawnBurst(p.tx, p.ty, '#78716c', 4);
              }
            }
          }
          for (const cr of this.creatures) {
            if (!cr.alive) continue;
            if (Math.hypot(cr.x - cx, cr.y - cy) <= r) {
              this.damageCreature(cr, p.dmg, {
                damageType: 'physical',
                armorShred: p.armorShred,
                // S-330: book a Missile Silo's kills to the Silo.
                source: p.sourceDef?.type === 'missile' ? 'missile' : 'rocket',
                sourceDef: p.sourceDef,
              });
            }
          }
          sound.sfx('explosion', 55);
        } else if (p.kind === 'cryo') {
          // S-235: the frost shell lands. Ground creatures within the splash take frost damage and are slowed
          // (CRYO_RULES); fliers take nothing.
          const r = p.splashRadius || 0;
          // S-235 / S-241 look: AI Studio may restyle (frost ring, brighter at L2/L3, Ice Lance spikes + blast-sized white ring)
          const calm = this.isCalmMotion();
          if (p.isLance) {
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: calm ? r : Math.max(6, r * 0.28),
              r1: r,
              color: '#f0f9ff',
              lineWidth: 4,
              age: 0,
              life: 0.44,
              fillAlpha: 0.22,
              iceSpikes: calm ? undefined : 6,
              still: calm,
            });
            if (!calm) {
              this.spawnBurst(p.tx, p.ty, '#f0f9ff', 7);
              this.spawnBurst(p.tx, p.ty, '#7dd3fc', 5);
            }
          } else {
            const lvl = p.level || 1;
            const ringColor = lvl >= 3 ? '#e0f2fe' : lvl === 2 ? '#bae6fd' : '#7dd3fc';
            const ringWidth = lvl >= 3 ? 6.5 : lvl === 2 ? 6.0 : 5.5;
            const ringFill = lvl >= 3 ? 0.28 : lvl === 2 ? 0.25 : 0.22;
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: 10,
              r1: r * 1.05,
              color: ringColor,
              lineWidth: ringWidth,
              age: 0,
              life: 0.45,
              fillAlpha: ringFill,
            });
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: 6,
              r1: r * 0.68,
              color: '#f0f9ff',
              lineWidth: lvl >= 3 ? 3.2 : 2.5,
              age: 0,
              life: 0.34,
              fillAlpha: lvl >= 3 ? 0.2 : 0.14,
            });
            if (!calm) {
              this.spawnBurst(p.tx, p.ty, '#e0f2fe', lvl >= 3 ? 10 : 8);
              this.spawnBurst(p.tx, p.ty, '#7dd3fc', 6);
            }
          }
          for (const cr of this.creatures) {
            if (!cr.alive || this.isFlying(cr)) continue;
            if (Math.hypot(cr.x - p.tx, cr.y - p.ty) <= r) {
              this.damageCreature(cr, p.dmg, { damageType: 'frost', source: 'cryo', sourceDef: p.sourceDef });
              if (p.chill && cr.alive && !CREATURES[cr.type].frostproof) {
                const resist = CREATURES[cr.type].slowResist || 0;
                const mult = 1 - p.chill * (1 - resist);
                if (mult < cr.slowMult) cr.slowMult = mult;
                cr.slowTimer = Math.max(cr.slowTimer, CRYO_RULES.slowSeconds * (1 - resist * 0.5));
              }
            }
          }
          sound.sfx('explosion', 40);
        } else if (p.kind === 'flame') {
          // S-152: the fire lands. Ground creatures within the splash take fire damage; fliers take none.
          const r = p.splashRadius || 0;
          const calm = this.isCalmMotion();
          // S-187 / S-243 look: warm ground glow (Firestorm wider blaze, Blue Flame narrow white-hot sear)
          const isBlue = p.look === 'flame_b' || p.color === '#60a5fa';
          const isStorm = p.look === 'flame_a';
          const isFlameL3 = p.look === 'flame_l3';
          if (isStorm) {
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: Math.max(14, r * 0.45),
              r1: Math.max(22, r * 1.05),
              color: '#dc2626',
              lineWidth: 4.5,
              age: 0,
              life: 0.42,
              fillAlpha: 0.28,
              still: calm,
            });
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: Math.max(10, r * 0.6),
              r1: Math.max(16, r * 0.72),
              color: '#f97316',
              lineWidth: 0,
              age: 0,
              life: 0.34,
              fillAlpha: 0.32,
              still: true,
            });
          } else if (isBlue) {
            const glowR = Math.max(12, r * 0.65);
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: glowR,
              r1: glowR,
              color: '#38bdf8',
              lineWidth: 0,
              age: 0,
              life: 0.35,
              fillAlpha: 0.28,
              still: true,
            });
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: Math.max(6, glowR * 0.38),
              r1: Math.max(6, glowR * 0.38),
              color: '#f0f9ff',
              lineWidth: 0,
              age: 0,
              life: 0.26,
              fillAlpha: 0.5,
              still: true,
            });
          } else {
            const glowR = Math.max(12, r * (isFlameL3 ? 0.92 : 0.8));
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: glowR,
              r1: glowR,
              color: isFlameL3 ? '#fbbf24' : '#f97316',
              lineWidth: 0,
              age: 0,
              life: 0.35,
              fillAlpha: isFlameL3 ? 0.32 : 0.25,
              still: true,
            });
          }
          if (!calm) this.spawnBurst(p.tx, p.ty, isBlue ? '#60a5fa' : isStorm ? '#ea580c' : '#f97316', 6);
          for (const cr of this.creatures) {
            if (!cr.alive || this.isFlying(cr)) continue;
            if (Math.hypot(cr.x - p.tx, cr.y - p.ty) <= r) {
              this.damageCreature(cr, p.dmg, { damageType: 'fire', source: 'flame', sourceDef: p.sourceDef });
            }
          }
        } else if (p.kind === 'acid') {
          const shredSec = p.armorShred || 2.5;
          const calm = this.isCalmMotion();
          if (p.splashRadius) {
            if (p.look === 'acid_a') {
              // S-243 look: Caustic Cloud — green mist that puffs out over the blast area and fades
              this.rings.push({
                x: p.tx,
                y: p.ty,
                r0: Math.max(16, p.splashRadius * 0.38),
                r1: p.splashRadius * 1.05,
                color: '#84cc16',
                lineWidth: 3.2,
                age: 0,
                life: 0.78,
                fillAlpha: 0.26,
                still: calm,
                mistCloud: true,
              });
              if (!calm) this.spawnBurst(p.tx, p.ty, '#bef264', 8);
            } else {
              const isAcidL3 = p.look === 'acid_l3';
              this.rings.push({
                x: p.tx,
                y: p.ty,
                r0: 10,
                r1: p.splashRadius * 1.05,
                color: '#84cc16',
                lineWidth: isAcidL3 ? 7 : 5.5,
                age: 0,
                life: 0.42,
                fillAlpha: isAcidL3 ? 0.26 : 0.2,
                still: calm,
              });
              this.rings.push({
                x: p.tx,
                y: p.ty,
                r0: 5,
                r1: p.splashRadius * (isAcidL3 ? 0.72 : 0.62),
                color: '#bef264',
                lineWidth: isAcidL3 ? 4.5 : 3.5,
                age: 0,
                life: 0.26,
                still: calm,
              });
              if (!calm) {
                this.spawnBurst(p.tx, p.ty, '#84cc16', isAcidL3 ? 12 : 10);
                this.spawnBurst(p.tx, p.ty, '#bef264', 6);
              }
            }
            for (const cr of this.creatures) {
              if (!cr.alive || this.isFlying(cr)) continue;
              if (Math.hypot(cr.x - p.tx, cr.y - p.ty) <= p.splashRadius) {
                this.damageCreature(cr, p.dmg, {
                  damageType: 'acid',
                  armorShred: shredSec,
                  corrode: shredSec,
                  source: 'acid',
                  sourceDef: p.sourceDef,
                });
              }
            }
          } else {
            // S-243 look: Melt Jet — hissing bright green glow on the creature it hits
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: 18,
              r1: 18,
              color: '#4ade80',
              lineWidth: 2.8,
              age: 0,
              life: 0.62,
              fillAlpha: 0.24,
              still: true,
              acidHiss: p.look === 'acid_b' || undefined,
              followTarget: p.look === 'acid_b' ? p.target : undefined,
            });
            if (!calm) {
              this.spawnBurst(p.tx, p.ty, '#4ade80', 8);
            }
            if (p.target.alive && !this.isFlying(p.target)) {
              this.damageCreature(p.target, p.dmg, {
                damageType: 'acid',
                armorShred: shredSec,
                corrode: shredSec,
                source: 'acid',
                sourceDef: p.sourceDef,
              });
            }
          }
          sound.sfx('arrowHit', 65);
        } else if (p.kind === 'foam') {
          const splashR = p.splashRadius || 1.5 * this.RANGE_UNIT_PX;
          const isEmber = (p.burnDps || 0) > 0 || p.look === 'foam_a';
          const isBloom = splashR >= 75 || p.look === 'foam_b';
          const isFoamL3 = p.look === 'foam_l3';
          const isFoamL2 = p.look === 'foam_l2';
          this.rings.push({
            x: p.tx,
            y: p.ty,
            r0: 10,
            r1: splashR * 1.05,
            color: isEmber ? '#f97316' : isFoamL3 ? '#c4b5fd' : '#a78bfa',
            lineWidth: isBloom ? 6.5 : isFoamL3 ? 5.8 : 5,
            age: 0,
            life: isBloom ? 0.82 : 0.38,
            fillAlpha: isBloom ? 0.22 : 0.2,
            crystalSpikes: isBloom ? 12 : undefined,
            still: isBloom && this.isCalmMotion(),
          });
          this.rings.push({
            x: p.tx,
            y: p.ty,
            r0: 5,
            r1: splashR * 0.65,
            color: isEmber ? '#fb923c' : '#67e8f9',
            lineWidth: isFoamL3 || isBloom ? 3.5 : 3,
            age: 0,
            life: 0.28,
          });
          if (this.crystalDecals.length >= 18) this.crystalDecals.shift();
          const spikeCount = isBloom ? 14 : isFoamL3 ? 9 : 7;
          const spikeScale = isBloom ? 1.25 : isFoamL3 ? 1.32 : isFoamL2 ? 1.12 : 1.0;
          const spikes: Array<{ ox: number; oy: number; tilt: number; len: number; w: number }> = [];
          const baseRot = Math.random() * Math.PI * 2;
          for (let k = 0; k < spikeCount; k++) {
            const ang = baseRot + (k / spikeCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.32;
            const ringFrac = isBloom
              ? k < 6
                ? 0.28 + Math.random() * 0.24
                : 0.58 + Math.random() * 0.36
              : 0.26 + Math.random() * 0.22;
            const dist = splashR * ringFrac;
            const ox = Math.cos(ang) * dist;
            const oy = Math.sin(ang) * dist * 0.68;
            const tilt = Math.cos(ang) * 0.42 + (Math.random() - 0.5) * 0.16;
            const len = ((isBloom ? 16 : 12) + Math.random() * (isBloom ? 10 : 7)) * spikeScale;
            const w = len * (0.28 + Math.random() * 0.08);
            spikes.push({ ox, oy, tilt, len, w });
          }
          this.crystalDecals.push({
            x: p.tx,
            y: p.ty,
            age: 0,
            life: 2.0,
            ember: isEmber,
            spikes,
          });
          if (isBloom && !this.focusMode) {
            this.shakeTimer = Math.max(this.shakeTimer, 0.25);
            this.shakeStrength = Math.max(this.shakeStrength, 3);
          }
          if (!this.isCalmMotion()) {
            this.spawnBurst(p.tx, p.ty, '#a78bfa', isBloom ? 14 : isFoamL3 ? 11 : 9);
            this.spawnBurst(p.tx, p.ty, '#67e8f9', isBloom ? 9 : 6);
            if (isEmber) {
              this.spawnBurst(p.tx, p.ty, '#f97316', 7);
            }
          }
          const hitList = this.creatures
            .filter(
              (cr) =>
                cr.alive &&
                !this.isFlying(cr) &&
                Math.hypot(cr.x - p.tx, cr.y - p.ty) <= splashR
            )
            .sort(
              (a, b) =>
                Math.hypot(a.x - p.tx, a.y - p.ty) - Math.hypot(b.x - p.tx, b.y - p.ty)
            )
            .slice(0, p.maxHits || 3);
          for (const cr of hitList) {
            if (isBloom && !this.isCalmMotion()) {
              this.bloomShards.push({
                sx: p.tx,
                sy: p.ty,
                tx: cr.x,
                ty: cr.y - 20,
                target: cr,
                age: 0,
                life: 0.25,
              });
            }
            this.damageCreature(cr, p.dmg, {
              damageType: isEmber ? 'fire' : 'physical',
              source: 'foam',
              sourceDef: p.sourceDef,
            });
            if (!cr.alive) continue;
            const resist = CREATURES[cr.type].slowResist || 0;
            const foamDur = (p.foam || 2.5) * (1 - resist * 0.5);
            cr.foamTimer = Math.max(cr.foamTimer, foamDur);
            cr.foamSlow = Math.max(cr.foamSlow, p.foamSlow || 0.45);
            if (isEmber) {
              cr.foamBurnDps = Math.max(cr.foamBurnDps, p.burnDps || 0);
              if (p.sourceDef) cr.foamSourceDef = p.sourceDef;
            }
            const foamMult = 1 - cr.foamSlow * (1 - resist);
            if (foamMult < cr.slowMult) cr.slowMult = foamMult;
            if (foamMult < 1) {
              this.recordSupportEffect(cr, 'foam', p.sourceDef);
            }
          }
          sound.sfx(isBloom ? 'cannon' : 'arrowHit', isBloom ? 80 : 65);
        } else {
          if (p.target.alive) {
            this.damageCreature(p.target, p.dmg, {
              // S-290: a drone's shot is a zap (it passes a Hover Bot's shell). The Balance Lab does the same.
              // S-316: a Radar Tower's shot is plain damage (not an arrow), as in the Balance Lab.
              damageType: p.sourceDef?.type === 'drone' ? 'electric' : p.sourceDef?.type === 'radar' ? 'physical' : 'arrow',
              // S-211: the Sentinel Lens shoots the same arrow; book its kills to the Lens. S-290: and the Drone Bay's.
              // S-316: and the Radar Tower's.
              source: p.sourceDef?.type === 'lens' ? 'lens' : p.sourceDef?.type === 'drone' ? 'drone' : p.sourceDef?.type === 'radar' ? 'radar' : 'archer',
              sourceDef: p.sourceDef,
            });
          }
          const calm = this.isCalmMotion();
          if (p.look === 'archer_a') {
            // S-242 look: Sharpshooter small white-blue spark on hit
            if (!calm) {
              for (let s = 0; s < 5; s++) {
                const ang = (s / 5) * Math.PI * 2 + Math.random() * 0.4;
                const spd = 70 + Math.random() * 60;
                this.pushParticle({
                  x: p.tx,
                  y: p.ty,
                  vx: Math.cos(ang) * spd,
                  vy: Math.sin(ang) * spd,
                  r: 2.3,
                  color: s % 2 === 0 ? '#ffffff' : '#bae6fd',
                  age: 0,
                  life: 0.22,
                  kind: 'streak',
                  drag: 3.2,
                });
              }
            }
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: 5,
              r1: 28,
              color: '#bae6fd',
              lineWidth: 3.2,
              age: 0,
              life: 0.22,
              circle: true,
              still: calm,
            });
          } else if (p.look === 'lens_b') {
            if (!calm) this.spawnBurst(p.tx, p.ty, '#fbbf24', 6);
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: 5,
              r1: 26,
              color: '#fbbf24',
              lineWidth: 3.2,
              age: 0,
              life: 0.22,
              still: calm,
            });
          } else if (p.look === 'drone') {
            // S-294 look: small blue zap spark when a drone shot lands + recall the bay's drone back to its hatch
            if (!calm) {
              for (let s = 0; s < 5; s++) {
                const ang = (s / 5) * Math.PI * 2 + Math.random() * 0.5;
                const spd = 65 + Math.random() * 55;
                this.pushParticle({
                  x: p.tx,
                  y: p.ty,
                  vx: Math.cos(ang) * spd,
                  vy: Math.sin(ang) * spd,
                  r: 2.0,
                  color: s % 2 === 0 ? '#e0f2fe' : '#38bdf8',
                  age: 0,
                  life: 0.18,
                  kind: 'streak',
                  drag: 3.5,
                });
              }
            }
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: 3,
              r1: p.sourceDef?.spec === 'b' ? 24 : 18,
              color: '#38bdf8',
              lineWidth: 2.2,
              age: 0,
              life: 0.16,
              circle: true,
              still: calm,
            });
            const baySlots = p.sourceDef?.droneSlots;
            if (baySlots && p.sourceDef) {
              const slot = baySlots.find((s) => s.proj === p);
              if (slot) {
                slot.x = p.tx;
                slot.y = p.ty - 6;
                slot.proj = null;
                slot.state = 'return';
                slot.fromX = slot.x;
                slot.fromY = slot.y;
                slot.retAge = 0;
                const homeX = p.sourceDef.pad.x + slot.homeDx;
                const homeY = p.sourceDef.pad.y + slot.homeDy;
                const dist = Math.hypot(homeX - slot.x, homeY - slot.y);
                slot.retDur = Math.max(0.22, Math.min(0.46, dist / 560));
                slot.zapAge = 0.14;
                slot.zapX = p.tx;
                slot.zapY = p.ty;
              }
            }
          } else {
            if (!calm) this.spawnBurst(p.tx, p.ty, p.color, 7);
            this.rings.push({
              x: p.tx,
              y: p.ty,
              r0: 4,
              r1: p.look === 'lens_l3' || p.look === 'lens_a' ? 26 : 22,
              color: p.color,
              lineWidth: p.look === 'lens_l3' || p.look === 'lens_a' ? 3 : 2.5,
              age: 0,
              life: 0.18,
              still: calm,
            });
          }
          sound.sfx('arrowHit', 65);
        }
        this.projectiles.splice(i, 1);
      } else {
        const t = p.progress;
        let px: number;
        let py: number;
        if (p.kind === 'rocket' && p.sourceDef?.type === 'missile') {
          const mp = this.computeMissilePos(p, t);
          px = mp.x;
          py = mp.y;
        } else {
          px = p.sx + (p.tx - p.sx) * t;
          py = p.sy + (p.ty - p.sy) * t - Math.sin(t * Math.PI) * p.arcHeight;
        }
        if (p.fanOffset) {
          const fdx = p.tx - p.sx;
          const fdy = p.ty - p.sy;
          const fdist = Math.max(1, Math.hypot(fdx, fdy));
          const lateral = Math.sin(t * Math.PI) * p.fanOffset;
          px += (-fdy / fdist) * lateral;
          py += (fdx / fdist) * lateral;
        }
        p.x = px;
        p.y = py;
        // S-243 / S-281 / S-455 look: record curved trail points for Seeker Flak, short glowing trail for Plasma Cannon, and short soft gold tail for Photon Cannon (skipped in calm motion)
        if ((p.look === 'flak_b' || p.kind === 'plasma' || p.kind === 'photon') && p.trailPts && !this.isCalmMotion()) {
          const last = p.trailPts[p.trailPts.length - 1];
          const minStep = p.kind === 'photon' ? 5 : p.kind === 'plasma' ? 6 : 8;
          const maxPts = p.kind === 'photon' ? 6 : p.kind === 'plasma' ? 7 : 10;
          if (!last || Math.hypot(px - last.x, py - last.y) >= minStep) {
            p.trailPts.push({ x: px, y: py });
            if (p.trailPts.length > maxPts) p.trailPts.shift();
          }
        }
        if (p.kind === 'plasma' && !this.isCalmMotion() && Math.random() < dt * 16) {
          this.pushParticle({
            x: p.x + (Math.random() - 0.5) * 6,
            y: p.y + (Math.random() - 0.5) * 6,
            vx: (Math.random() - 0.5) * 18,
            vy: (Math.random() - 0.5) * 18 - 6,
            r: 2.0 + Math.random() * 1.4,
            color: Math.random() < 0.5 ? '#e0f2fe' : '#38bdf8',
            age: 0,
            life: 0.2 + Math.random() * 0.12,
            kind: 'dot',
            glow: true,
          });
        }
        // Live fire & smoke trail behind airborne Ember Cannon shells (skipped in calm motion; Cinder Repeater uses its own thin bright trail)
        if (p.kind === 'ember' && p.look !== 'ember_b' && !this.isCalmMotion() && Math.random() < dt * (p.look === 'ember_a' ? 42 : 34)) {
          this.pushParticle({
            x: p.x + (Math.random() - 0.5) * 6,
            y: p.y + (Math.random() - 0.5) * 6,
            vx: (Math.random() - 0.5) * 26,
            vy: -14 - Math.random() * 20,
            r: (p.look === 'ember_a' ? 5.2 : 4) + Math.random() * 4.5,
            color: Math.random() < 0.55 ? '#fb923c' : 'rgba(38, 32, 30, 0.52)',
            age: 0,
            life: 0.28 + Math.random() * 0.2,
            kind: Math.random() < 0.55 ? 'dot' : 'smoke',
            gravity: -18,
            drag: 1.5,
          });
        } else if (p.kind === 'acid' && !this.isCalmMotion() && Math.random() < dt * (p.look === 'acid_b' ? 32 : 26)) {
          const isJet = p.look === 'acid_b';
          this.pushParticle({
            x: p.x + (Math.random() - 0.5) * (isJet ? 3 : 5),
            y: p.y + (Math.random() - 0.5) * (isJet ? 3 : 5),
            vx: (Math.random() - 0.5) * (isJet ? 10 : 18),
            vy: (isJet ? 28 : 10) + Math.random() * (isJet ? 32 : 18),
            r: (isJet ? 2.2 : 2.8) + Math.random() * 2.0,
            color: isJet ? (Math.random() < 0.55 ? '#4ade80' : '#bbf7d0') : Math.random() < 0.6 ? '#84cc16' : '#bef264',
            age: 0,
            life: 0.24 + Math.random() * 0.14,
            kind: 'dot',
            gravity: isJet ? 125 : 55,
            drag: 1.0,
          });
        } else if (p.kind === 'foam' && !this.isCalmMotion() && Math.random() < dt * 26) {
          this.pushParticle({
            x: p.x + (Math.random() - 0.5) * 6,
            y: p.y + (Math.random() - 0.5) * 6,
            vx: (Math.random() - 0.5) * 14,
            vy: (Math.random() - 0.5) * 14,
            r: 2.0 + Math.random() * 1.8,
            color: Math.random() < 0.45 ? '#67e8f9' : Math.random() < 0.7 ? '#e0e7ff' : '#c4b5fd',
            age: 0,
            life: 0.18 + Math.random() * 0.1,
            kind: 'dot',
            glow: true,
            gravity: 10,
            drag: 1.4,
          });
        }
      }
    }

    // Check wave completion
    if (this.phase === 'wave' && this.spawnQueue.length === 0 && this.creatures.length === 0) {
      if (this.bonusActive) {
        this.bonusWavesCleared = this.bonusWave;
        if (this.bonusWave >= this.level.bonusSurgeWaves) {
          const ratio = this.anchor / this.level.anchor;
          const computedStars = ratio >= 0.85 ? 3 : ratio >= 0.45 ? 2 : 1;
          this.bankedWin = true;
          this.bankedStars = Math.max(this.bankedStars, computedStars);
          this.beginVictoryHold('ready');
        } else {
          const waveBonus = 15 + this.wave * 5;
          this.crystals += waveBonus;
          this.shards += waveBonus;
          this.spawnFloatingText(this.campPos.x, this.campPos.y - 72, `+${waveBonus} Wave Bonus`, '#38e0ff', 1.25);
          this.phase = 'between';
          this.wordsForgedInWait = this.wordsBankedInWave;
          this.wordsUntilWave = Math.max(0, this.getWordsPerWave() - this.wordsBankedInWave);
          this.wordsBankedInWave = 0;
          sound.setMusic('calm');
          if (this.wordsUntilWave === 0) {
            this.autoWaveTimer = 3;
            this.callbacks.onToast(
              `Next wave words already read! Wave ${this.wave + 1} starts in 3 seconds.`
            );
          } else {
            this.autoWaveTimer = 0;
            this.callbacks.onToast(
              `Bonus Wave ${this.bonusWave} of ${this.level.bonusSurgeWaves} cleared (+${waveBonus} crystals)! Keep forging or launch the next wave.`,
              `battle.waveClear.${this.bonusWave}`
            );
          }
          this.emitSnapshot();
        }
      } else if (this.finalWave) {
        // Lock in and bank the level win & stars immediately before victory hold
        this.wordsBankedInWave = 0;
        this.autoWaveTimer = 0;
        const ratio = this.anchor / this.level.anchor;
        this.bankedWin = true;
        this.bankedStars = ratio >= 0.85 ? 3 : ratio >= 0.45 ? 2 : 1;
        this.bankedAnchor = this.anchor;

        if (this.level.bonusSurgeWaves > 0) {
          const waveBonus = 15 + this.wave * 5;
          this.crystals += waveBonus;
          this.shards += waveBonus;
          this.spawnFloatingText(this.campPos.x, this.campPos.y - 72, `+${waveBonus} Wave Bonus`, '#38e0ff', 1.25);
          this.beginVictoryHold('milestone');
        } else {
          this.beginVictoryHold('ready');
        }
      } else {
        const waveBonus = 15 + this.wave * 5;
        this.crystals += waveBonus;
        this.shards += waveBonus;
        this.spawnFloatingText(this.campPos.x, this.campPos.y - 72, `+${waveBonus} Wave Bonus`, '#38e0ff', 1.25);
        this.phase = 'between';
        this.wordsForgedInWait = this.wordsBankedInWave;
        this.wordsUntilWave = Math.max(0, this.getWordsPerWave() - this.wordsBankedInWave);
        this.wordsBankedInWave = 0;
        sound.setMusic('calm');
        if (this.wordsUntilWave === 0) {
          this.autoWaveTimer = 3;
          this.callbacks.onToast(
            `Next wave words already read! Wave ${this.wave + 1} starts in 3 seconds.`
          );
        } else {
          this.autoWaveTimer = 0;
          const nextIsFinal = this.locksReady && this.wave + 1 >= this.level.minWaves;
          this.callbacks.onToast(
            nextIsFinal
              ? this.sealWaiting()
                ? `Wave ${this.wave} cleared (+${waveBonus} crystals)! All locks filled. Read the Rift Seal to bring the Final Wave.`
                : `Wave ${this.wave} cleared (+${waveBonus} crystals)! All locks filled. Launch the Final Wave when ready.`
              : `Wave ${this.wave} cleared (+${waveBonus} crystals)! Forge words to fill your locks or start the next wave.`,
            `battle.waveClear.${this.wave}`
          );
        }
        this.emitSnapshot();
      }
    }
  }

  private stepEffects(dt: number) {
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);

    // River sparkles drift continuously
    for (const rp of this.riverRipples) {
      rp.s = (rp.s + rp.speed * dt) % 1;
    }

    // Meteor strikes
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      // S-348: a meteor waits in the air while the battle is paused or held for a reading card.
      if (this.paused || this.externalHold || this.tutorialFreeze) continue;
      m.age += dt;
      // Blazing comet trail particles as meteor streaks across the sky
      if (!m.impacted && !this.focusMode && Math.random() < dt * 75) {
        const mt = Math.min(1, m.age / m.life);
        const mx = m.sx + (m.tx - m.sx) * mt;
        const my = m.sy + (m.ty - m.sy) * mt;
        this.pushParticle({
          x: mx + (Math.random() - 0.5) * 18,
          y: my + (Math.random() - 0.5) * 18,
          vx: 40 + Math.random() * 55,
          vy: -55 - Math.random() * 55,
          r: 8 + Math.random() * 9,
          color: Math.random() < 0.65 ? '#fb923c' : 'rgba(28, 20, 18, 0.55)',
          age: 0,
          life: 0.34 + Math.random() * 0.24,
          kind: Math.random() < 0.65 ? 'dot' : 'smoke',
          gravity: -15,
          drag: 1.5,
        });
      }
      if (m.age >= m.life && !m.impacted) {
        m.impacted = true;
        this.spawnExplosion(m.tx, m.ty, 182, 'inferno', { shake: 16, crater: true });
        this.rings.push({
          x: m.tx,
          y: m.ty,
          r0: 16,
          r1: 225,
          color: '#fb923c',
          lineWidth: 11,
          age: 0,
          life: 0.72,
          fillAlpha: 0.3,
        });
        this.rings.push({
          x: m.tx,
          y: m.ty,
          r0: 10,
          r1: 145,
          color: '#fef08a',
          lineWidth: 6,
          age: 0,
          life: 0.44,
        });
        this.rings.push({
          x: m.tx,
          y: m.ty,
          r0: 26,
          r1: 260,
          color: '#ef4444',
          lineWidth: 4.5,
          age: 0,
          life: 0.85,
        });
        sound.sfx('meteorImpact');
        for (const cr of this.creatures) {
          if (cr.alive && Math.hypot(cr.x - m.tx, cr.y - m.ty) <= 195) {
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

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.particles.splice(i, 1);
      } else {
        const drag = p.drag ?? 0;
        if (drag > 0) {
          const damp = Math.max(0, 1 - drag * dt);
          p.vx *= damp;
          p.vy *= damp;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += (p.gravity ?? 90) * dt;
        if (p.rot !== undefined && p.vrot !== undefined) {
          p.rot += p.vrot * dt;
        }
      }
    }

    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const ex = this.explosions[i];
      ex.age += dt;
      if (ex.age >= ex.life) {
        this.explosions.splice(i, 1);
      }
    }

    for (let i = this.craters.length - 1; i >= 0; i--) {
      const c = this.craters[i];
      c.age += dt;
      if (c.age >= c.life) {
        this.craters.splice(i, 1);
      }
    }

    for (let i = this.crystalDecals.length - 1; i >= 0; i--) {
      const dec = this.crystalDecals[i];
      dec.age += dt;
      if (dec.age >= dec.life) {
        this.crystalDecals.splice(i, 1);
      }
    }

    for (let i = this.bloomShards.length - 1; i >= 0; i--) {
      const sh = this.bloomShards[i];
      sh.age += dt;
      if (sh.target.alive) {
        sh.tx = sh.target.x;
        sh.ty = sh.target.y - 20;
      }
      if (sh.age >= sh.life) {
        this.bloomShards.splice(i, 1);
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.age += dt;
      if (r.age >= r.life) {
        this.rings.splice(i, 1);
      }
    }

    for (let i = this.netCasts.length - 1; i >= 0; i--) {
      const nc = this.netCasts[i];
      nc.age += dt;
      if (nc.target && nc.target.alive) {
        nc.tx = nc.target.x;
        nc.ty = nc.target.y - 22;
      }
      if (nc.age >= nc.life) {
        if (nc.kind === 'cast') {
          this.spawnBurst(nc.tx, nc.ty, nc.barbed ? '#fda4af' : '#e7c994', 6);
        }
        this.netCasts.splice(i, 1);
      }
    }

    for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
      const arc = this.lightningArcs[i];
      arc.age += dt;
      if (arc.age >= arc.life) {
        this.lightningArcs.splice(i, 1);
      }
    }

    for (let i = this.airshipBreakups.length - 1; i >= 0; i--) {
      const fx = this.airshipBreakups[i];
      fx.age += dt;
      if (fx.age >= fx.life) {
        this.airshipBreakups.splice(i, 1);
      }
    }

    for (let i = this.overlordBreakups.length - 1; i >= 0; i--) {
      const fx = this.overlordBreakups[i];
      fx.age += dt;
      if (fx.age >= fx.life) {
        this.overlordBreakups.splice(i, 1);
      }
    }

    for (let i = this.keeperBreakups.length - 1; i >= 0; i--) {
      const fx = this.keeperBreakups[i];
      fx.age += dt;
      if (fx.age >= fx.life) {
        this.keeperBreakups.splice(i, 1);
      }
    }

    for (let i = this.wraithBreakups.length - 1; i >= 0; i--) {
      const fx = this.wraithBreakups[i];
      fx.age += dt;
      if (fx.age >= fx.life) {
        this.wraithBreakups.splice(i, 1);
      }
    }

    for (let i = this.hulkBreakups.length - 1; i >= 0; i--) {
      const fx = this.hulkBreakups[i];
      fx.age += dt;
      if (fx.age >= fx.life) {
        this.hulkBreakups.splice(i, 1);
      }
    }

    for (let i = this.nullSwarmBreakups.length - 1; i >= 0; i--) {
      const fx = this.nullSwarmBreakups[i];
      fx.age += dt;
      if (fx.age >= fx.life) {
        this.nullSwarmBreakups.splice(i, 1);
      }
    }

    for (let i = this.heartBreakups.length - 1; i >= 0; i--) {
      const fx = this.heartBreakups[i]; // S-526 / S-529
      fx.age += dt;
      if (fx.age >= fx.life) this.heartBreakups.splice(i, 1);
    }
    for (let i = this.heartCallLines.length - 1; i >= 0; i--) {
      const ln = this.heartCallLines[i]; // S-529
      ln.age += dt;
      if (ln.age >= ln.life) this.heartCallLines.splice(i, 1);
    }
    if (this.heartFallen && this.heartPitDim < 1) {
      // S-529 look: once the Heart falls and its shards sink, the pit light dims smoothly out for the rest of the battle.
      const stillBreaking = this.heartBreakups.some((fx) => fx.age < fx.life * 0.62);
      if (!stillBreaking) {
        this.heartPitDim = this.isCalmMotion() ? 1 : Math.min(1, this.heartPitDim + dt / 1.1);
      }
    }
    for (let i = this.mirrorKnightBreakups.length - 1; i >= 0; i--) {
      const fx = this.mirrorKnightBreakups[i];
      fx.age += dt;
      if (fx.age >= fx.life) {
        this.mirrorKnightBreakups.splice(i, 1);
      }
    }

    for (let i = this.hydraBreakups.length - 1; i >= 0; i--) {
      const fx = this.hydraBreakups[i];
      fx.age += dt;
      if (fx.age >= fx.life) {
        this.hydraBreakups.splice(i, 1);
      }
    }

    for (let i = this.shadeLordBreakups.length - 1; i >= 0; i--) {
      const fx = this.shadeLordBreakups[i];
      fx.age += dt;
      if (fx.age >= fx.life) {
        this.shadeLordBreakups.splice(i, 1);
      }
    }

    for (let i = this.mothBreakups.length - 1; i >= 0; i--) {
      const fx = this.mothBreakups[i];
      fx.age += dt;
      if (fx.age >= fx.life) {
        this.mothBreakups.splice(i, 1);
      }
    }

    for (let i = this.drakeBreakups.length - 1; i >= 0; i--) {
      const fx = this.drakeBreakups[i];
      fx.age += dt;
      if (fx.age >= fx.life) {
        this.drakeBreakups.splice(i, 1);
      }
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.age += dt;
      if (ft.age >= ft.life) {
        this.floatingTexts.splice(i, 1);
      } else {
        ft.y += ft.vy * dt;
        ft.vy *= 0.96;
      }
    }

    // S-376 look: advance each Chrono Tower's slow hand (12 seconds per full turn), resting smoothly while Time Lock holds.
    if (!this.paused && !this.externalHold && !this.tutorialFreeze) {
      const stepRad = (dt * Math.PI * 2) / 12;
      for (const def of this.defenders) {
        if (def.type !== 'chrono') continue;
        if (def.chronoHandAngle === undefined) {
          def.chronoHandAngle = (this.clock * Math.PI * 2) / 12 - Math.PI / 2;
        }
        if ((def.chronoHandHoldTimer || 0) <= 0 && (def.frozenTimer || 0) <= 0 && (def.jamTimer || 0) <= 0) {
          def.chronoHandAngle += stepRad;
        }
      }
    }
  }

  private beginVictoryHold(target: 'milestone' | 'ready') {
    this.phase = 'victory';
    // S-533: when the Heart of the Rift falls last, the end card waits until its fall is over and the light in the pit is out.
    this.victoryHoldTimer = Math.max(1.5, ...this.heartBreakups.map((fx) => 2.7 - fx.age));
    this.victoryHoldTarget = target;
    this.victoryReady = false;
    this.projectiles = [];
    this.selectedDef = null;
    this.buildSel = null;
    this.freePreview = null;
    sound.setMusic('calm');
    sound.sfx('win');
    if (!this.isCalmMotion()) {
      this.spawnBurst(this.campPos.x, this.campPos.y - 14, '#fbbf24', 24);
      this.spawnBurst(this.campPos.x, this.campPos.y - 14, '#38e0ff', 18);
    }
    this.emitSnapshot();
  }

  private finishBattle(win: boolean, bonusAnchorFell = false) {
    if (this.phase === 'done') return;
    this.phase = 'done';
    sound.setMusic('calm');
    const ratio = this.anchor / this.level.anchor;
    const computedStars = !win ? 0 : ratio >= 0.85 ? 3 : ratio >= 0.45 ? 2 : 1;
    const finalWin = this.bankedWin || win;
    const finalStars = this.bankedWin ? Math.max(this.bankedStars, computedStars) : computedStars;
    const finalAnchor = this.bankedWin && bonusAnchorFell ? this.bankedAnchor : this.anchor;
    const bonusTotal = this.level.bonusSurgeWaves;
    const bonusCompleted = this.bonusActive && this.bonusWavesCleared >= bonusTotal && bonusTotal > 0;
    const placedDefenders = Array.from(new Set(this.defenders.map((d) => d.type)));
    const towerCounts: Partial<Record<DefenderType, number>> = {}; // S-574
    for (const d of this.defenders) towerCounts[d.type] = (towerCounts[d.type] ?? 0) + 1;

    // Stop the battle animation loop, capture a crisp still of the battlefield with placed towers,
    // and free creature and effect objects from the finished level before any report/cutscene.
    this.pauseLoopForEndScreen();
    const frozenBattlefieldUrl = this.captureBattlefieldStill();
    this.clearTransientEntities();

    this.emitSnapshot();
    this.callbacks.onBattleEnd({
      win: finalWin,
      stars: finalStars,
      waves: this.wave,
      anchor: finalAnchor,
      kills: this.kills,
      shards: this.shards,
      powersUsed: this.powersUsed,
      bonusWavesCleared: this.bonusActive ? this.bonusWavesCleared : 0,
      bonusTotal,
      bonusCompleted,
      bonusAnchorFell,
      combatStats: {
        killsByWeapon: { ...this.killsByWeapon },
        supportByWeapon: { ...this.supportByWeapon },
        leakedByCreature: { ...this.leakedByCreature },
      },
      placedDefenders,
      towerCounts,
      frozenBattlefieldUrl,
    });
  }

  // --- Rich Painted 2.5D Renderer ---

  private render() {
    const ctx = this.ctx;
    ctx.save();

    // Biome-aware backdrop fallback
    ctx.fillStyle =
      this.level.worldId === 'w2'
        ? '#1c1210'
        : this.level.worldId === 'w3'
        ? '#0e1c2b'
        : this.level.worldId === 'w4'
        ? '#0b252b'
        : this.level.worldId === 'w5'
        ? '#1f1614'
        : this.level.worldId === 'w6'
        ? '#141c2b'
        : this.level.worldId === 'w7'
        ? '#1a1512'
        : this.level.worldId === 'w8'
        ? '#1c0a26'
        : '#1b3a22';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Subtle screen shake on impacts
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0 && !this.focusMode) {
      const mag = this.shakeStrength * (this.shakeTimer / 0.45);
      shakeX = (Math.random() - 0.5) * mag;
      shakeY = (Math.random() - 0.5) * mag;
    }

    ctx.translate(this.mapOffX + shakeX, this.mapOffY + shakeY);
    ctx.scale(this.mapScale, this.mapScale);

    // 1. Hand-painted sunlit battlefield map for the active level
    const mapImg = this.sprites?.maps[this.level.id] || this.sprites?.map;
    if (mapImg) {
      ctx.drawImage(mapImg, 0, 0, MAP_W, MAP_H);
    } else {
      const g = ctx.createLinearGradient(0, 0, MAP_W, MAP_H);
      g.addColorStop(0, '#3a225c');
      g.addColorStop(0.4, '#4eb640');
      g.addColorStop(1, '#398f32');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, MAP_W, MAP_H);
    }

    // 2. Animated sparkling river shimmer
    this.drawRiverShimmer(ctx);

    // 3. Swirling Rift Portal vortex at upper-left
    if (this.level.riftsTakeTurns) this.drawRiftTurns(ctx); // S-527
    else this.drawRiftPortal(ctx);
    // S-161: a second rift shows once it has opened. S-161 look: AI Studio may restyle.
    for (let k = 1; k < this.riftsPos.length && !this.level.riftsTakeTurns; k++) {
      if (this.riftOpened[k] && !this.sharesFirstRift(k)) this.drawRiftPortal(ctx, this.riftsPos[k]);
    }

    // 4. Warm golden Anchor Sanctuary rune pad
    this.drawCampSanctuary(ctx);

    // 5. Build pads & range preview rings
    this.drawPads(ctx);

    // 6. Ground-level craters, rift crystal decals & expanding spell rings
    this.drawCraters(ctx);
    if (!this.focusMode) {
      this.drawCrystalDecals(ctx);
    }
    this.drawRings(ctx);

    // 7. Depth-sorted 2.5D entities (Spike Pits first on ground, then Towers, Golems, Warden, Creatures by Y)
    this.drawDepthSortedEntities(ctx);

    // 8. Projectiles, Drones, Lightning Arcs, Meteors & Multi-Stage Explosions
    this.drawProjectiles(ctx);
    this.drawDrones(ctx);
    this.drawNetCasts(ctx);
    this.drawSkyBeams(ctx);
    this.drawIonBeams(ctx);
    this.drawHeartCallLines(ctx);
    this.drawLightningArcs(ctx);
    this.drawMeteors(ctx);
    this.drawExplosions(ctx);

    // 9. Particles & ambient sunlit meadow motes
    this.drawParticles(ctx);

    // 10. Crisp outlined floating damage numbers
    this.drawFloatingTexts(ctx);

    // 11. In-world landmark badges (matching Mr. Scott's screenshot!)
    this.drawLandmarkBadges(ctx);

    ctx.restore();
  }

  private drawRiverShimmer(ctx: CanvasRenderingContext2D) {
    if (!this.riverPath) return;
    ctx.save();
    ctx.lineCap = 'round';
    for (const rp of this.riverRipples) {
      const pt = this.riverPath.pointAt(rp.s);
      const nx = -pt.ty;
      const ny = pt.tx;
      const x = pt.x + nx * rp.offset;
      const y = pt.y + ny * rp.offset;
      const alpha = Math.sin(rp.s * Math.PI) * (this.level.worldId === 'w2' ? 0.65 : 0.55);
      ctx.strokeStyle =
        this.level.worldId === 'w2'
          ? `rgba(255, 224, 130, ${alpha.toFixed(2)})`
          : `rgba(224, 247, 255, ${alpha.toFixed(2)})`;
      ctx.lineWidth = this.level.worldId === 'w2' ? 4.2 : 3.2;
      ctx.beginPath();
      ctx.moveTo(x - pt.tx * rp.len * 0.5, y - pt.ty * rp.len * 0.5);
      ctx.lineTo(x + pt.tx * rp.len * 0.5, y + pt.ty * rp.len * 0.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  // S-527: is rift k open now? In a wave, while it still has creatures to send or one of its creatures is close to it.
  private riftIsOpen(k: number): boolean {
    if (this.phase !== 'wave') return false;
    return this.spawnQueue.some((tk) => tk.path === k) || this.creatures.some((cr) => cr.alive && cr.pathIdx === k && cr.s < 0.12);
  }

  // S-529 look (replaces S-527 look): Rifts that take turns (Heart of the Rift). Between waves both rifts look identical and dim.
  // The open rift is clearly brighter (smoothly rising over ~0.5s, zero shadowBlur, never blinks). The pit light swells slowly once every
  // 3.2 seconds (steady in calm motion), and goes out smoothly for the rest of the battle once the Heart falls.
  private riftGlow: number[] = [0, 0];
  private riftGlowAt = 0;
  private drawRiftTurns(ctx: CanvasRenderingContext2D) {
    const calm = this.isCalmMotion();
    const step = Math.max(0, Math.min(0.1, this.clock - this.riftGlowAt)) / 0.5;
    this.riftGlowAt = this.clock;
    const idlePulse = calm ? 0.5 : 0.5 + 0.5 * Math.sin((this.clock * Math.PI * 2) / 3.2);
    for (let k = 0; k < 2; k++) {
      this.riftGlow[k] = Math.max(0, Math.min(1, this.riftGlow[k] + (this.riftIsOpen(k) ? step : -step)));
      const open = this.riftGlow[k];
      const rp = this.riftsPos[k];
      if (!rp) continue;

      ctx.save();
      ctx.translate(rp.x, rp.y);

      // Soft ambient glow: dim and identical on both rifts before a wave; clearly wide and bright when open (zero shadowBlur)
      const glowR = 54 + 52 * open + (calm ? 0 : 4 * open * idlePulse);
      const grad = ctx.createRadialGradient(0, 0, 5, 0, 0, glowR);
      grad.addColorStop(0, `rgba(245, 232, 255, ${(0.14 + 0.78 * open).toFixed(3)})`);
      grad.addColorStop(0.32, `rgba(216, 118, 252, ${(0.12 + 0.62 * open).toFixed(3)})`);
      grad.addColorStop(0.68, `rgba(126, 34, 206, ${(0.08 + 0.3 * open).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(88, 28, 135, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Quiet slow-turning arcane rings (identical angle/phase on both rifts when closed; brighter and steadier when open; still in calm motion)
      ctx.save();
      ctx.scale(1, 0.68);
      const outerSpin = calm ? 0.45 : this.clock * (0.45 + 0.75 * open);
      ctx.rotate(outerSpin);
      ctx.strokeStyle = `rgba(233, 213, 255, ${(0.16 + 0.68 * open).toFixed(3)})`;
      ctx.lineWidth = 2.2 + 1.8 * open;
      ctx.setLineDash([16, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, 38 + 14 * open, 0, Math.PI * 2);
      ctx.stroke();

      const innerSpin = calm ? -0.9 : -this.clock * (0.8 + 1.3 * open);
      ctx.rotate(innerSpin - outerSpin);
      ctx.strokeStyle = `rgba(192, 132, 252, ${(0.18 + 0.72 * open).toFixed(3)})`;
      ctx.lineWidth = 1.8 + 1.4 * open;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, 24 + 10 * open, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Central rift tear core: faint dark-violet slit when dormant, bright pale violet-white core when open (zero shadowBlur)
      if (open > 0.04) {
        ctx.fillStyle = `rgba(232, 121, 249, ${(0.55 * open).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(0, -6, 14 * open, 26 * open, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(250, 245, 255, ${(0.92 * open).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(0, -6, 8 * open, 18 * open, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(139, 92, 246, 0.16)';
        ctx.beginPath();
        ctx.ellipse(0, -4, 7, 13, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    const pit = this.level.pitLight;
    const pitAlive = Math.max(0, 1 - this.heartPitDim);
    if (!pit || pitAlive <= 0.005) return;
    // Slow gentle swell once every 3.2 seconds (never faster than 2.6s; steady in calm motion)
    const beat = calm ? 0.5 : 0.5 + 0.5 * Math.sin((this.clock * Math.PI * 2) / 3.2);
    ctx.save();
    ctx.translate(pit.at[0] * MAP_W, pit.at[1] * MAP_H);
    ctx.scale(1, pit.ry / pit.rx);
    const outerR = pit.rx * (1.06 + 0.1 * beat);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, outerR);
    g.addColorStop(0, `rgba(245, 243, 255, ${(pitAlive * (0.34 + 0.22 * beat)).toFixed(3)})`);
    g.addColorStop(0.45, `rgba(196, 181, 253, ${(pitAlive * (0.24 + 0.16 * beat)).toFixed(3)})`);
    g.addColorStop(0.76, `rgba(139, 92, 246, ${(pitAlive * (0.12 + 0.08 * beat)).toFixed(3)})`);
    g.addColorStop(1, 'rgba(109, 40, 217, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawRiftPortal(ctx: CanvasRenderingContext2D, at?: Vec2) {
    const { x, y } = at || this.riftPos;
    const pulse = 1 + Math.sin(this.clock * 3.8) * 0.1;

    ctx.save();
    // Outer neon-magenta ambient glow on cracked stone
    const grad = ctx.createRadialGradient(x, y, 8, x, y, 108 * pulse);
    grad.addColorStop(0, 'rgba(255, 225, 255, 0.95)');
    grad.addColorStop(0.28, 'rgba(232, 121, 249, 0.78)');
    grad.addColorStop(0.62, 'rgba(147, 51, 234, 0.38)');
    grad.addColorStop(1, 'rgba(147, 51, 234, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, 108 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Rotating arcane vortex rings
    ctx.translate(x, y);
    ctx.scale(1, 0.68);
    ctx.rotate(this.clock * 1.4);
    ctx.strokeStyle = 'rgba(245, 208, 254, 0.85)';
    ctx.lineWidth = 4;
    ctx.setLineDash([18, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(-this.clock * 2.5);
    ctx.strokeStyle = 'rgba(217, 70, 239, 0.9)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Blazing white-violet vertical tear core
    ctx.scale(1, 1.45);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#e879f9';
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.ellipse(0, -10, 14 * pulse, 30 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawCampSanctuary(ctx: CanvasRenderingContext2D) {
    const { x, y } = this.campPos;
    const pulse = 1 + Math.sin(this.clock * 2.8) * 0.08;

    ctx.save();
    // Warm sunlit golden-cyan aura over camp center
    const grad = ctx.createRadialGradient(x, y, 8, x, y, 96 * pulse);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.82)');
    grad.addColorStop(0.35, 'rgba(56, 224, 255, 0.45)');
    grad.addColorStop(0.7, 'rgba(251, 191, 36, 0.22)');
    grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, 96 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Glowing cyan sanctuary rune ring
    ctx.strokeStyle = 'rgba(56, 224, 255, 0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 46, 26, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Floating cyan Anchor Crystal diamond
    const bob = Math.sin(this.clock * 3.1) * 5;
    const cy = y - 18 + bob;
    ctx.shadowColor = '#38e0ff';
    ctx.shadowBlur = 18;

    // Left facet
    ctx.fillStyle = '#38e0ff';
    ctx.beginPath();
    ctx.moveTo(x, cy - 26);
    ctx.lineTo(x - 16, cy);
    ctx.lineTo(x, cy + 20);
    ctx.closePath();
    ctx.fill();

    // Right bright facet
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.moveTo(x, cy - 26);
    ctx.lineTo(x + 16, cy);
    ctx.lineTo(x, cy + 20);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, cy - 26);
    ctx.lineTo(x + 16, cy);
    ctx.lineTo(x, cy + 20);
    ctx.lineTo(x - 16, cy);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  private drawPads(ctx: CanvasRenderingContext2D) {
    const wantKind = this.buildSel ? DEFENDERS[this.buildSel].kind : null;
    const pulse = 0.5 + 0.5 * Math.sin(this.clock * 4.5);

    // S-134 / S-320 look: Faint seeing ring around every Sentinel Lens and Radar Tower.
    for (const d of this.defenders) {
      if (!DEFENDERS[d.type].detects) continue;
      if (d.type === 'radar') {
        const r = (this.getDefenderStats(d).range || 11) * this.RANGE_UNIT_PX;
        const calm = this.isCalmMotion();
        ctx.save();
        // Faint green outer ring (skipped when selected so selection ring stays crisp, while sweep still turns inside)
        if (d !== this.selectedDef) {
          ctx.strokeStyle = 'rgba(74, 222, 128, 0.24)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(d.pad.x, d.pad.y, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Subtle inner range ring(s) like a radar screen (Wide Radar adds an extra outer guide ring)
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(d.pad.x, d.pad.y, r * 0.52, 0, Math.PI * 2);
        ctx.stroke();
        if (d.spec === 'a') {
          ctx.strokeStyle = 'rgba(74, 222, 128, 0.09)';
          ctx.beginPath();
          ctx.arc(d.pad.x, d.pad.y, r * 0.78, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (calm) {
          // Calm motion: steady faint cardinal ticks inside the seeing ring (no turning sweep or flashing)
          ctx.strokeStyle = 'rgba(134, 239, 172, 0.24)';
          ctx.lineWidth = 1.4;
          const tickLen = 10;
          ctx.beginPath();
          ctx.moveTo(d.pad.x + r - tickLen, d.pad.y);
          ctx.lineTo(d.pad.x + r, d.pad.y);
          ctx.moveTo(d.pad.x - r, d.pad.y);
          ctx.lineTo(d.pad.x - r + tickLen, d.pad.y);
          ctx.moveTo(d.pad.x, d.pad.y + r - tickLen);
          ctx.lineTo(d.pad.x, d.pad.y + r);
          ctx.moveTo(d.pad.x, d.pad.y - r);
          ctx.lineTo(d.pad.x, d.pad.y - r + tickLen);
          ctx.stroke();
        } else {
          // Slow sweep line turning once every 3 seconds with a very soft trailing wedge
          const sweepAng = (this.clock * ((Math.PI * 2) / 3) + d.pulsePhase) % (Math.PI * 2);
          const trailSpan = 0.42;
          ctx.fillStyle = 'rgba(74, 222, 128, 0.055)';
          ctx.beginPath();
          ctx.moveTo(d.pad.x, d.pad.y);
          ctx.arc(d.pad.x, d.pad.y, r, sweepAng - trailSpan, sweepAng);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(134, 239, 172, 0.36)';
          ctx.lineWidth = 1.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(d.pad.x, d.pad.y);
          ctx.lineTo(d.pad.x + Math.cos(sweepAng) * r, d.pad.y + Math.sin(sweepAng) * r);
          ctx.stroke();
        }
        ctx.restore();
        continue;
      }
      if (d === this.selectedDef) continue;
      ctx.save();
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.28)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 10]);
      ctx.beginPath();
      ctx.arc(d.pad.x, d.pad.y, (this.getDefenderStats(d).range || 8) * this.RANGE_UNIT_PX, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Draw range circle for hovered pad while placing, or selected placed defender
    if (this.selectedDef) {
      const st = this.getDefenderStats(this.selectedDef);
      const rUnits = st.range || st.radius;
      if (rUnits) {
        this.drawRangeCircle(
          ctx,
          this.selectedDef.pad.x,
          this.selectedDef.pad.y,
          rUnits * this.RANGE_UNIT_PX,
          '#38e0ff'
        );
      } else if (this.selectedDef.type === 'golem') {
        this.drawRangeCircle(ctx, this.selectedDef.pad.x, this.selectedDef.pad.y, 68, '#38e0ff');
      }
    } else if (this.level.freePlacement && this.buildSel) {
      const cfg = DEFENDERS[this.buildSel];

      // Always illuminate the legal trail (after first 25%) and mark the blocked Rift entrance zone
      if (cfg.kind === 'trail') {
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.28)';
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.setLineDash([10, 10]);
        ctx.beginPath();
        for (const road of this.paths) {
          for (let i = 0; i <= 14; i++) {
            const p = road.pointAt((TRAIL_MIN_PROGRESS * i) / 14);
            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          }
        }
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = `rgba(56, 224, 255, ${(0.22 + pulse * 0.16).toFixed(2)})`;
        ctx.lineWidth = 18;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const legalSpan = 1 - TRAIL_MIN_PROGRESS;
        for (const road of this.paths) {
          for (let i = 0; i <= 40; i++) {
            const p = road.pointAt(TRAIL_MIN_PROGRESS + (legalSpan * i) / 40);
            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          }
        }
        ctx.stroke();
        ctx.restore();
      }

      if (this.freePreview) {
      const fp = this.freePreview;
      const rUnits = cfg.levels[0].range || cfg.levels[0].radius;
      const previewColor = fp.valid ? '#34d399' : '#fb7185';

      if (rUnits) {
        this.drawRangeCircle(ctx, fp.x, fp.y, rUnits * this.RANGE_UNIT_PX, previewColor);
      } else if (this.buildSel === 'golem') {
        this.drawRangeCircle(ctx, fp.x, fp.y, 68, previewColor);
      }

      // Ground footprint ring
      ctx.save();
      ctx.translate(fp.x, fp.y);
      ctx.fillStyle = fp.valid ? 'rgba(52, 211, 153, 0.24)' : 'rgba(251, 113, 133, 0.26)';
      ctx.strokeStyle = previewColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 2, 30, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Ghost preview sprite of the defender being placed
      const ghostSprite =
        this.towerSkinSprites[this.buildSel] || this.sprites?.sprites[this.buildSel as SpriteKey];
      if (ghostSprite) {
        const isFlatTrap = this.buildSel === 'spike' || this.buildSel === 'gravity' || this.buildSel === 'fog' || this.buildSel === 'shocktrap';
        const targetH =
          this.buildSel === 'archer' || this.buildSel === 'lens' || this.buildSel === 'radar' || this.buildSel === 'orbital' || this.buildSel === 'chrono'
            ? 106
            : this.buildSel === 'rail' || this.buildSel === 'harpoon' || this.buildSel === 'laser' || this.buildSel === 'arclance' || this.buildSel === 'gammaray' || this.buildSel === 'ion' || this.buildSel === 'phasesniper' || this.buildSel === 'photon' || this.buildSel === 'starfall'
            ? 104
            : this.buildSel === 'tesla' || this.buildSel === 'prism' || this.buildSel === 'photonspire' || this.buildSel === 'fortress' || this.buildSel === 'drone'
            ? 108
            : this.buildSel === 'ember' || this.buildSel === 'acid' || this.buildSel === 'foam' || this.buildSel === 'flak' || this.buildSel === 'flame' || this.buildSel === 'mortar' || this.buildSel === 'cryo' || this.buildSel === 'rocket' || this.buildSel === 'missile' || this.buildSel === 'plasma' || this.buildSel === 'nova'
            ? 104
            : this.buildSel === 'frost' || this.buildSel === 'net'
            ? 102
            : this.buildSel === 'golem'
            ? 86
            : this.buildSel === 'sonic'
            ? 84
            : this.buildSel === 'gravity'
            ? 66
            : 60;
        const aspect = ghostSprite.width / Math.max(1, ghostSprite.height);
        const drawW = targetH * aspect;
        ctx.globalAlpha = fp.valid ? 0.78 : 0.45;
        if (!fp.valid) {
          ctx.filter = 'hue-rotate(300deg) saturate(1.8) brightness(0.92)';
        }
        ctx.drawImage(
          ghostSprite.canvas,
          -drawW * 0.5,
          isFlatTrap ? 14 - targetH * 0.68 : 6 - targetH * 0.94,
          drawW,
          targetH
        );
        ctx.filter = 'none';
        ctx.globalAlpha = 1;
      }

      if (!fp.valid && fp.reason) {
        ctx.font = '700 13px system-ui, -apple-system, sans-serif';
        const tw = ctx.measureText(fp.reason).width;
        const bw = tw + 18;
        const bh = 24;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2;
        this.roundRect(ctx, -bw / 2, 24, bw, bh, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fecdd3';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(fp.reason, 0, 36);
      }
      ctx.restore();
      }
    } else if (this.buildSel && this.hoverPad && !this.hoverPad.def) {
      const cfg = DEFENDERS[this.buildSel];
      const rUnits = cfg.levels[0].range || cfg.levels[0].radius;
      const isBlockedTrail =
        cfg.kind === 'trail' && this.hoverPad.kind === 'trail' && this.hoverPad.s < TRAIL_MIN_PROGRESS;
      if (cfg.kind === this.hoverPad.kind) {
        if (rUnits) {
          this.drawRangeCircle(
            ctx,
            this.hoverPad.x,
            this.hoverPad.y,
            rUnits * this.RANGE_UNIT_PX,
            isBlockedTrail ? '#fb7185' : '#fbbf24'
          );
        } else if (this.buildSel === 'golem') {
          this.drawRangeCircle(
            ctx,
            this.hoverPad.x,
            this.hoverPad.y,
            68,
            isBlockedTrail ? '#fb7185' : '#fbbf24'
          );
        }
        if (isBlockedTrail) {
          ctx.save();
          ctx.translate(this.hoverPad.x, this.hoverPad.y);
          ctx.font = '700 13px system-ui, -apple-system, sans-serif';
          const label = 'Too close to Rift';
          const tw = ctx.measureText(label).width;
          const bw = tw + 18;
          const bh = 24;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
          ctx.strokeStyle = '#fb7185';
          ctx.lineWidth = 2;
          this.roundRect(ctx, -bw / 2, 24, bw, bh, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fecdd3';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, 0, 36);
          ctx.restore();
        }
      }
    }

    for (const pad of this.pads) {
      const isHovered = this.hoverPad === pad;
      const isBlockedTrailPad = pad.kind === 'trail' && pad.s < TRAIL_MIN_PROGRESS;
      const isValidTarget = !pad.def && wantKind === pad.kind && !isBlockedTrailPad;
      const isSelected = Boolean(pad.def && pad.def === this.selectedDef);

      // On Free Placement levels, placed defenders sit directly on the open grass/road with a sleek rune rim
      if (this.level.freePlacement) {
        if (!pad.def) continue;
        ctx.save();
        ctx.translate(pad.x, pad.y);
        ctx.fillStyle = pad.kind === 'tower' ? 'rgba(15, 23, 42, 0.34)' : 'rgba(56, 224, 255, 0.14)';
        ctx.strokeStyle = isSelected ? '#ffffff' : 'rgba(56, 224, 255, 0.55)';
        ctx.lineWidth = isSelected ? 3 : 2;
        ctx.beginPath();
        ctx.ellipse(0, 3, pad.kind === 'tower' ? 28 : 26, pad.kind === 'tower' ? 16 : 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        continue;
      }

      ctx.save();
      ctx.translate(pad.x, pad.y);

      if (pad.kind === 'tower') {
        // Carved hexagonal stone rune pad (matching Mr. Scott's screenshot!)
        const rx = 31;
        const ry = 21;

        // Ground shadow rim
        ctx.fillStyle = 'rgba(15, 28, 18, 0.42)';
        this.traceHex(ctx, 0, 5, rx + 2, ry + 2);
        ctx.fill();

        // Beveled stone body
        ctx.fillStyle = isValidTarget
          ? '#dbeafe'
          : isHovered
          ? '#cbd5e1'
          : '#94a3b8';
        ctx.strokeStyle = isSelected || isValidTarget ? '#38e0ff' : '#334155';
        ctx.lineWidth = isSelected || isValidTarget ? 3.5 : 2.5;
        this.traceHex(ctx, 0, 0, rx, ry);
        ctx.fill();
        ctx.stroke();

        // Inner glowing cyan rune octagon
        ctx.strokeStyle = isValidTarget
          ? `rgba(56, 224, 255, ${(0.7 + pulse * 0.3).toFixed(2)})`
          : 'rgba(56, 224, 255, 0.55)';
        ctx.lineWidth = 2.2;
        this.traceHex(ctx, 0, 0, rx * 0.62, ry * 0.62);
        ctx.stroke();

        if (isValidTarget) {
          ctx.strokeStyle = `rgba(251, 191, 36, ${(0.55 + pulse * 0.45).toFixed(2)})`;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx + 7 + pulse * 4, ry + 5 + pulse * 3, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        // Trail spot: recessed rune ring right on the brown dirt path
        const rx = 28;
        const ry = 19;
        const showBlocked = !pad.def && isBlockedTrailPad && wantKind === 'trail';
        ctx.fillStyle = isValidTarget
          ? 'rgba(56, 224, 255, 0.25)'
          : showBlocked
          ? 'rgba(251, 113, 133, 0.24)'
          : 'rgba(120, 74, 38, 0.38)';
        ctx.strokeStyle = isValidTarget
          ? `rgba(251, 191, 36, ${(0.7 + pulse * 0.3).toFixed(2)})`
          : showBlocked
          ? isHovered
            ? '#fb7185'
            : 'rgba(251, 113, 133, 0.72)'
          : 'rgba(196, 181, 253, 0.65)';
        ctx.lineWidth = isValidTarget || (showBlocked && isHovered) ? 3.5 : 2.2;
        ctx.setLineDash(pad.def ? [] : [8, 6]);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fill();
        ctx.setLineDash([]);
      }

      ctx.restore();
    }
  }

  private traceHex(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      const px = cx + Math.cos(a) * rx;
      const py = cy + Math.sin(a) * ry;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  private drawRangeCircle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
    ctx.save();
    ctx.fillStyle =
      color === '#fbbf24'
        ? 'rgba(251, 191, 36, 0.12)'
        : color === '#34d399'
        ? 'rgba(52, 211, 153, 0.13)'
        : color === '#fb7185'
        ? 'rgba(251, 113, 133, 0.14)'
        : 'rgba(56, 224, 255, 0.12)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // S-285 (look only): packed scratch fields to avoid per-creature object allocations when checking trap hops.
  private hopOverFogTmp = false;
  private hopSortYTmp = 0;

  // S-285 (look only): smooth 0..1 parabolic hop arc when a leaping creature crosses a road trap or standing Golem.
  private computeTrapHop(cr: CreatureRuntime, cfg: (typeof CREATURES)[CreatureType]): number {
    this.hopOverFogTmp = false;
    this.hopSortYTmp = cr.y;
    if ((!cfg.leapsTraps && !cfg.leapsFog) || this.isFlying(cr)) return 0;
    let maxHop = 0;
    let overFog = false;
    let sortY = cr.y;
    const defs = this.defenders;
    for (let i = 0; i < defs.length; i++) {
      const def = defs[i];
      let r = 0;
      let isFog = false;
      let isGolem = false;
      if (def.type === 'spike' || def.type === 'shocktrap') {
        if (!cfg.leapsTraps) continue;
        const dcfg = DEFENDERS[def.type];
        const st = def.spec
          ? dcfg.spec[def.spec].stats
          : dcfg.levels[Math.min(def.level - 1, dcfg.levels.length - 1)];
        r = (st.radius || (def.type === 'spike' ? st.range || 2.2 : 2.8)) * this.RANGE_UNIT_PX;
      } else if (def.type === 'golem') {
        if (!cfg.leapsTraps || def.downTimer > 0) continue;
        r = 68;
        isGolem = true;
      } else if (def.type === 'fog') {
        if (!cfg.leapsFog) continue;
        const dcfg = DEFENDERS[def.type];
        const st = def.spec
          ? dcfg.spec[def.spec].stats
          : dcfg.levels[Math.min(def.level - 1, dcfg.levels.length - 1)];
        r = (st.radius || 3) * this.RANGE_UNIT_PX;
        isFog = true;
      } else {
        continue;
      }
      const dx = cr.x - def.pad.x;
      const dy = cr.y - def.pad.y;
      const d2 = dx * dx + dy * dy;
      const r2 = r * r;
      if (d2 >= r2) continue;
      const hop = 1 - d2 / r2;
      if (hop > maxHop) maxHop = hop;
      if (isFog) overFog = true;
      if (isGolem && def.pad.y + 1 > sortY) sortY = def.pad.y + 1;
    }
    this.hopOverFogTmp = overFog;
    this.hopSortYTmp = sortY;
    return maxHop;
  }

  private drawDepthSortedEntities(ctx: CanvasRenderingContext2D) {
    // 1. Flat trail traps (Spike Pit, Gravity Snare, Poison Fog) lie recessed in the trail under walking creatures
    for (const def of this.defenders) {
      if (def.type === 'spike' || def.type === 'gravity' || def.type === 'fog' || def.type === 'shocktrap') {
        this.drawDefenderSprite(ctx, def);
      }
    }

    // 2. Collect all standing entities (towers, golems, Rift Warden, creatures) and sort by Y
    type DrawItem = { y: number; draw: () => void };
    const items: DrawItem[] = [];

    for (const def of this.defenders) {
      if (def.type === 'spike' || def.type === 'gravity' || def.type === 'fog' || def.type === 'shocktrap') continue;
      items.push({ y: def.pad.y, draw: () => this.drawDefenderSprite(ctx, def) });
    }

    // Rift Warden hero standing guard at the Anchor Camp
    items.push({
      y: this.wardenPos.y,
      draw: () => this.drawWardenSprite(ctx),
    });

    const calm = this.isCalmMotion();
    let overFogCreatures: Array<{ cr: CreatureRuntime; hopFrac: number }> | null = null;
    for (const cr of this.creatures) {
      if (!cr.alive) continue;
      const cfg = CREATURES[cr.type];
      const hopFrac = this.computeTrapHop(cr, cfg);
      if (hopFrac > 0 && this.hopOverFogTmp && !calm) {
        if (!overFogCreatures) overFogCreatures = [];
        overFogCreatures.push({ cr, hopFrac });
      } else {
        const launchingBehind = !calm && (cr.escortLaunchT || 0) > 0.42;
        const sortY = !calm && hopFrac > 0 ? this.hopSortYTmp : launchingBehind ? cr.y - 2 : cr.y;
        items.push({ y: sortY, draw: () => this.drawCreatureSprite(ctx, cr, hopFrac) });
      }
    }

    for (const fx of this.airshipBreakups) {
      items.push({ y: fx.y + 1, draw: () => this.drawAirshipBreakup(ctx, fx) });
    }

    for (const fx of this.overlordBreakups) {
      items.push({ y: fx.y + 1, draw: () => this.drawOverlordBreakup(ctx, fx) });
    }

    for (const fx of this.keeperBreakups) {
      items.push({ y: fx.y + 1, draw: () => this.drawKeeperBreakup(ctx, fx) });
    }

    for (const fx of this.wraithBreakups) {
      items.push({ y: fx.y + 1, draw: () => this.drawWraithBreakup(ctx, fx) });
    }

    for (const fx of this.hulkBreakups) {
      items.push({ y: fx.y + 1, draw: () => this.drawHulkBreakup(ctx, fx) });
    }

    for (const fx of this.nullSwarmBreakups) {
      items.push({ y: fx.y + 1, draw: () => this.drawNullSwarmBreakup(ctx, fx) });
    }

    for (const fx of this.heartBreakups) items.push({ y: fx.y - 2, draw: () => this.drawHeartBreakup(ctx, fx) }); // S-526
    for (const fx of this.mirrorKnightBreakups) {
      items.push({ y: fx.y + 1, draw: () => this.drawMirrorKnightBreakup(ctx, fx) });
    }

    for (const fx of this.hydraBreakups) {
      // Draw just behind the three newly spawned Null Swarm so all three are plain to see at once
      items.push({ y: fx.y - 2, draw: () => this.drawRiftHydraBreakup(ctx, fx) });
    }

    for (const fx of this.shadeLordBreakups) {
      items.push({ y: fx.y + 1, draw: () => this.drawShadeLordBreakup(ctx, fx) });
    }

    for (const fx of this.mothBreakups) {
      items.push({ y: fx.y + 1, draw: () => this.drawGloomMothBreakup(ctx, fx) });
    }

    for (const fx of this.drakeBreakups) {
      items.push({ y: fx.y + 1, draw: () => this.drawPrismDrakeBreakup(ctx, fx) });
    }

    items.sort((a, b) => a.y - b.y);
    for (const it of items) {
      it.draw();
    }

    // S-198: the Poison Fog cloud hangs over the road, over the creatures walking through it.
    this.drawFogClouds(ctx);

    // S-285 (look only): creatures actively leaping over a Poison Fog draw cleanly above the cloud.
    if (overFogCreatures) {
      overFogCreatures.sort((a, b) => a.cr.y - b.cr.y);
      for (let i = 0; i < overFogCreatures.length; i++) {
        const item = overFogCreatures[i];
        this.drawCreatureSprite(ctx, item.cr, item.hopFrac);
      }
    }

    // S-320 look-only: Target Lock Radar Tower shows a small green lock mark on the creature it is aiming at.
    for (const def of this.defenders) {
      if (def.type !== 'radar' || def.spec !== 'b' || !def.radarLockTargetId) continue;
      const rangePx = (this.getDefenderStats(def).range || 12) * this.RANGE_UNIT_PX;
      const target = this.creatures.find(
        (cr) =>
          cr.alive &&
          cr.id === def.radarLockTargetId &&
          this.canTarget(cr) &&
          Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) <= rangePx
      );
      if (!target) {
        def.radarLockTargetId = null;
        continue;
      }
      const my = target.y - (this.isFlying(target) ? 38 : 28);
      ctx.save();
      ctx.translate(target.x, my);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.moveTo(-14, 0);
      ctx.lineTo(-6.5, 0);
      ctx.moveTo(6.5, 0);
      ctx.lineTo(14, 0);
      ctx.moveTo(0, -14);
      ctx.lineTo(0, -6.5);
      ctx.moveTo(0, 6.5);
      ctx.lineTo(0, 14);
      ctx.stroke();
      ctx.fillStyle = '#86efac';
      ctx.beginPath();
      ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // S-152B look: crystalline Frost Ward ring on warded creatures and faceted ice shell on frozen towers
    for (const cr of this.creatures) {
      if (!cr.alive || !((cr.frostWard || 0) > 0)) continue;
      const sz = CREATURES[cr.type].size;
      const rx = 21 * sz;
      const ry = 27 * sz;
      const cy = cr.y - 22;
      ctx.save();
      ctx.fillStyle = 'rgba(125, 211, 252, 0.14)';
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.92)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(cr.x, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Four small orbiting frost diamond shards
      const rot = this.clock * 1.8;
      ctx.fillStyle = 'rgba(224, 242, 254, 0.95)';
      ctx.strokeStyle = 'rgba(14, 116, 144, 0.85)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 4; i++) {
        const ang = rot + (i * Math.PI) / 2;
        const sx = cr.x + Math.cos(ang) * rx;
        const sy = cy + Math.sin(ang) * ry;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 5);
        ctx.lineTo(sx + 3.5, sy);
        ctx.lineTo(sx, sy + 5);
        ctx.lineTo(sx - 3.5, sy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
    // S-334 look: a jammed tower is dimmed (in drawDefenderSprite) and wears a clear light-yellow "Jam" badge with dark Lexend text (no flashing)
    for (const def of this.defenders) {
      if (!((def.jamTimer || 0) > 0)) continue;
      const x = def.pad.x;
      const y = def.pad.y;
      const jamFrac = Math.max(0, Math.min(1, (def.jamTimer || 0) / 2));
      ctx.save();
      // Subtle static amber interference ring around the jammed tower silhouette (never blinks/flashes)
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.ellipse(x, y - 40, 28, 38, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      // Soft dark drop shadow behind badge
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      this.roundRect(ctx, x - 24, y - 105, 48, 22, 6);
      ctx.fill();
      // High-contrast light yellow badge with dark border and dark Lexend "Jam" label
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      this.roundRect(ctx, x - 24, y - 107, 48, 22, 6);
      ctx.fill();
      ctx.stroke();
      // Steady bottom timer strip inside badge
      if (jamFrac > 0.02) {
        ctx.fillStyle = '#ca8a04';
        this.roundRect(ctx, x - 20, y - 89, 40 * jamFrac, 2.5, 1.2);
        ctx.fill();
      }
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 13px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Jam', x, y - 97);
      ctx.restore();
    }
    for (const def of this.defenders) {
      if (!((def.frozenTimer || 0) > 0)) continue;
      const x = def.pad.x;
      const y = def.pad.y;
      ctx.save();
      // Faceted crystalline ice block encasing the frozen tower
      ctx.fillStyle = 'rgba(186, 230, 253, 0.42)';
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.96)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x - 28, y + 6);
      ctx.lineTo(x - 32, y - 44);
      ctx.lineTo(x - 12, y - 82);
      ctx.lineTo(x + 14, y - 88);
      ctx.lineTo(x + 32, y - 48);
      ctx.lineTo(x + 28, y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Crisp inner ice facet lines
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x - 12, y - 82);
      ctx.lineTo(x - 4, y - 34);
      ctx.lineTo(x - 28, y + 6);
      ctx.moveTo(x + 14, y - 88);
      ctx.lineTo(x - 4, y - 34);
      ctx.lineTo(x + 28, y + 6);
      ctx.stroke();
      ctx.restore();
    }
  }

  // S-198 / S-245 look: Poison Fog cloud (L1 standard, L2 slightly thicker, L3 thicker, Dense Fog heavier darker yellow-green, Corrosive Fog sharper acid-green)
  private drawFogClouds(ctx: CanvasRenderingContext2D) {
    const calm = this.isCalmMotion();
    for (const def of this.defenders) {
      if (def.type !== 'fog') continue;
      const r = (this.getDefenderStats(def).radius || 3) * this.RANGE_UNIT_PX;
      const { x, y } = def.pad;
      const t = calm ? 0 : this.clock;
      const isDense = def.spec === 'a';
      const isCorrosive = def.spec === 'b';
      const isL3 = !isDense && !isCorrosive && def.level >= 3;
      const isL2 = !isDense && !isCorrosive && def.level === 2;
      ctx.save();

      // Heavy dark olive base mist for Dense Fog, or crisp acid rim for Corrosive Fog / L3
      if (isDense) {
        const baseG = ctx.createRadialGradient(x, y, r * 0.12, x, y, r * 1.04);
        baseG.addColorStop(0, 'rgba(63, 98, 18, 0.44)');
        baseG.addColorStop(0.68, 'rgba(54, 83, 20, 0.34)');
        baseG.addColorStop(1, 'rgba(26, 46, 5, 0)');
        ctx.fillStyle = baseG;
        ctx.beginPath();
        ctx.ellipse(x, y, r * 1.04, r * 0.66, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      const puffCount = isDense ? 9 : isL3 || isCorrosive ? 7 : isL2 ? 6 : 5;
      for (let k = 0; k < puffCount; k++) {
        const ang = def.pulsePhase + k * ((Math.PI * 2) / Math.max(1, puffCount - 1)) + t * (isDense ? 0.16 : 0.25);
        const distFrac = k === 0 ? 0 : isDense ? 0.46 : 0.42;
        const px = x + (k === 0 ? 0 : Math.cos(ang) * r * distFrac);
        const py = y + (k === 0 ? 0 : Math.sin(ang) * r * (isDense ? 0.26 : 0.22));
        const pr = k === 0 ? r : r * (isDense ? 0.68 : isL3 || isCorrosive ? 0.66 : 0.62);
        const g = ctx.createRadialGradient(px, py, pr * 0.1, px, py, pr);
        if (isDense) {
          g.addColorStop(0, 'rgba(132, 204, 22, 0.56)');
          g.addColorStop(0.55, 'rgba(77, 124, 15, 0.52)');
          g.addColorStop(1, 'rgba(54, 83, 20, 0)');
        } else if (isCorrosive) {
          g.addColorStop(0, 'rgba(187, 247, 208, 0.58)');
          g.addColorStop(0.52, 'rgba(34, 197, 94, 0.48)');
          g.addColorStop(1, 'rgba(21, 128, 61, 0)');
        } else if (isL3) {
          g.addColorStop(0, 'rgba(217, 249, 157, 0.62)');
          g.addColorStop(0.6, 'rgba(163, 230, 53, 0.48)');
          g.addColorStop(1, 'rgba(132, 204, 22, 0)');
        } else if (isL2) {
          g.addColorStop(0, 'rgba(217, 249, 157, 0.50)');
          g.addColorStop(0.6, 'rgba(163, 230, 53, 0.38)');
          g.addColorStop(1, 'rgba(132, 204, 22, 0)');
        } else {
          g.addColorStop(0, 'rgba(217, 249, 157, 0.42)');
          g.addColorStop(0.6, 'rgba(163, 230, 53, 0.30)');
          g.addColorStop(1, 'rgba(132, 204, 22, 0)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(px, py, pr, pr * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      if (isCorrosive) {
        // Sharp acid-green cloud outline
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.62)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(x, y, r * 0.96, r * 0.6, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (isDense) {
        ctx.strokeStyle = 'rgba(101, 163, 13, 0.48)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(x, y, r * 0.98, r * 0.62, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (isL3) {
        ctx.strokeStyle = 'rgba(190, 242, 100, 0.36)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x, y, r * 0.96, r * 0.6, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Slow bubbles rising inside the cloud
      ctx.strokeStyle = isCorrosive
        ? 'rgba(187, 247, 208, 0.95)'
        : isDense
        ? 'rgba(190, 242, 100, 0.82)'
        : 'rgba(236, 252, 203, 0.9)';
      ctx.lineWidth = isDense ? 2.4 : 2;
      const bubbleCount = isDense ? 11 : isL3 || isCorrosive ? 10 : isL2 ? 8 : 7;
      for (let i = 0; i < bubbleCount; i++) {
        const seed = def.pulsePhase * 7 + i * 1.91;
        const life = (t * (isDense ? 0.24 : 0.35) + i / bubbleCount) % 1;
        const bx = x + Math.sin(seed * 3.7) * r * 0.62;
        const by = y + Math.cos(seed * 2.3) * r * 0.32 - life * 26;
        ctx.globalAlpha = calm ? 0.62 : Math.sin(life * Math.PI) * 0.9;
        ctx.beginPath();
        ctx.arc(bx, by, (isDense ? 3.8 : 3) + (i % 3) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawDefenderSprite(ctx: CanvasRenderingContext2D, def: DefenderRuntime) {
    const spriteKey: SpriteKey = def.type === 'drone' ? 'drone_bay' : (def.type as SpriteKey);
    const sprite =
      this.towerSkinSprites[def.type] || this.sprites?.sprites[spriteKey];
    const { x, y } = def.pad;
    const isSelected = def === this.selectedDef;
    const isFlatTrap = def.type === 'spike' || def.type === 'gravity' || def.type === 'fog' || def.type === 'shocktrap';

    ctx.save();
    ctx.translate(x, y);

    // S-245 look: Gravity Snare ground effects (L1 subtle ellipse, L2/L3 stronger purple swirl, Singularity Well dark core + inward streaks, Stasis Anchor wide pale violet ring)
    if (def.type === 'gravity') {
      const calm = this.isCalmMotion();
      const gravR = (this.getDefenderStats(def).radius || 2.25) * this.RANGE_UNIT_PX;
      ctx.save();
      if (def.spec === 'b') {
        // Stasis Anchor: wide pale violet ring with steady geometric anchor ticks
        const stasisGrad = ctx.createRadialGradient(0, 0, gravR * 0.25, 0, 0, gravR);
        stasisGrad.addColorStop(0, 'rgba(221, 214, 254, 0.08)');
        stasisGrad.addColorStop(0.75, 'rgba(196, 181, 253, 0.16)');
        stasisGrad.addColorStop(1, 'rgba(167, 139, 250, 0.26)');
        ctx.fillStyle = stasisGrad;
        ctx.beginPath();
        ctx.ellipse(0, 2, gravR, gravR * 0.66, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(221, 214, 254, 0.78)';
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.ellipse(0, 2, gravR, gravR * 0.66, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(245, 243, 255, 0.65)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 2, gravR * 0.86, gravR * 0.56, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Steady geometric stasis anchor ticks around the wide ring
        ctx.strokeStyle = 'rgba(237, 233, 254, 0.85)';
        ctx.lineWidth = 2.2;
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * (gravR - 8), 2 + Math.sin(ang) * (gravR - 8) * 0.66);
          ctx.lineTo(Math.cos(ang) * (gravR + 5), 2 + Math.sin(ang) * (gravR + 5) * 0.66);
          ctx.stroke();
        }
      } else if (def.spec === 'a') {
        // Singularity Well: dark black-indigo center with violet accretion rim and streaks spiraling inward
        const wellR = Math.max(48, gravR * 0.68);
        const wellGlow = ctx.createRadialGradient(0, 2, 12, 0, 2, wellR);
        wellGlow.addColorStop(0, 'rgba(88, 28, 135, 0.65)');
        wellGlow.addColorStop(0.55, 'rgba(147, 51, 234, 0.34)');
        wellGlow.addColorStop(1, 'rgba(147, 51, 234, 0)');
        ctx.fillStyle = wellGlow;
        ctx.beginPath();
        ctx.ellipse(0, 2, wellR, wellR * 0.64, 0, 0, Math.PI * 2);
        ctx.fill();

        // Curved streaks spiraling inward toward the dark center
        ctx.lineCap = 'round';
        for (let k = 0; k < 6; k++) {
          const phase = calm ? 0.45 : (this.clock * 0.85 + k / 6) % 1;
          const baseAng = (k / 6) * Math.PI * 2 + (calm ? 0 : this.clock * 1.15);
          const outerFrac = 1 - phase * 0.55;
          const innerFrac = Math.max(0.24, outerFrac - 0.36);
          const ox = Math.cos(baseAng) * wellR * outerFrac;
          const oy = 2 + Math.sin(baseAng) * wellR * 0.62 * outerFrac;
          const mx = Math.cos(baseAng + 0.42) * wellR * ((outerFrac + innerFrac) * 0.5);
          const my = 2 + Math.sin(baseAng + 0.42) * wellR * 0.62 * ((outerFrac + innerFrac) * 0.5);
          const ix = Math.cos(baseAng + 0.86) * wellR * innerFrac;
          const iy = 2 + Math.sin(baseAng + 0.86) * wellR * 0.62 * innerFrac;
          ctx.strokeStyle = k % 2 === 0 ? 'rgba(216, 180, 254, 0.82)' : 'rgba(168, 85, 247, 0.72)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(ox, oy);
          ctx.quadraticCurveTo(mx, my, ix, iy);
          ctx.stroke();
        }

        // Dark void center with crisp bright violet rim
        ctx.fillStyle = '#07040f';
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.ellipse(0, 2, 22, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (def.level >= 3) {
        // Level 3: stronger purple swirl
        const swirlR = Math.max(50, gravR * 0.58);
        const aura = ctx.createRadialGradient(0, 2, 8, 0, 2, swirlR);
        aura.addColorStop(0, 'rgba(192, 132, 252, 0.38)');
        aura.addColorStop(0.6, 'rgba(147, 51, 234, 0.22)');
        aura.addColorStop(1, 'rgba(147, 51, 234, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.ellipse(0, 2, swirlR, swirlR * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();

        const rot = calm ? 0.3 : this.clock * 1.55 + def.pulsePhase;
        ctx.lineCap = 'round';
        for (let k = 0; k < 4; k++) {
          const a0 = rot + (k / 4) * Math.PI * 2;
          ctx.strokeStyle = k % 2 === 0 ? 'rgba(216, 180, 254, 0.85)' : 'rgba(168, 85, 247, 0.78)';
          ctx.lineWidth = 3.4;
          ctx.beginPath();
          for (let s = 0; s <= 10; s++) {
            const f = s / 10;
            const ang = a0 + f * 1.45;
            const rr = 16 + f * (swirlR - 18);
            const sx = Math.cos(ang) * rr;
            const sy = 2 + Math.sin(ang) * rr * 0.6;
            if (s === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();
        }
      } else if (def.level === 2) {
        // Level 2: slightly stronger purple ring + 2 gentle swirl arcs
        const rot = calm ? 0.2 : this.clock * 1.2 + def.pulsePhase;
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.62)';
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.ellipse(0, 2, 48, 28, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(216, 180, 254, 0.68)';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        for (let k = 0; k < 2; k++) {
          const a0 = rot + k * Math.PI;
          ctx.beginPath();
          ctx.ellipse(0, 2, 36, 21, 0, a0, a0 + 1.35);
          ctx.stroke();
        }
      } else {
        // Level 1: exact existing look (steady in calm motion)
        const pulse = calm ? 0.55 : 0.45 + 0.35 * Math.sin(this.clock * 4.5 + def.pulsePhase);
        ctx.strokeStyle = `rgba(168, 85, 247, ${pulse.toFixed(2)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 2, 42 + pulse * 8, 24 + pulse * 4, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // S-245 look: Tar Pit (Spike Pit specialty B) pool of black tar with slow bubbles underneath the spikes
    if (def.type === 'spike' && def.spec === 'b') {
      const calm = this.isCalmMotion();
      const tarR = Math.max(46, (this.getDefenderStats(def).radius || 2.2) * this.RANGE_UNIT_PX * 0.72);
      ctx.save();
      // Main glossy black tar pool with irregular lobed edge
      ctx.fillStyle = 'rgba(9, 13, 22, 0.92)';
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.9)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 4, tarR, tarR * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-tarR * 0.48, 8, tarR * 0.42, tarR * 0.26, -0.2, 0, Math.PI * 2);
      ctx.ellipse(tarR * 0.46, 0, tarR * 0.4, tarR * 0.25, 0.25, 0, Math.PI * 2);
      ctx.fill();

      // Subtle glossy dark sheen highlight on tar surface
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(-tarR * 0.2, 0, tarR * 0.48, tarR * 0.22, -0.15, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();

      // Slow tar bubbles rising gently on the pool (held still in calm motion)
      const bubPts: [number, number][] = [
        [-tarR * 0.56, 4],
        [tarR * 0.52, 8],
        [-tarR * 0.22, -tarR * 0.34],
        [tarR * 0.28, tarR * 0.34],
      ];
      for (let b = 0; b < bubPts.length; b++) {
        const [bx, by] = bubPts[b];
        const cyc = calm ? 0.6 : (this.clock * 0.34 + b * 0.27 + def.pulsePhase * 0.13) % 1;
        const br = 2.6 + Math.sin(cyc * Math.PI) * 3.8;
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Tiny glossy crescent on bubble
        ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
        ctx.beginPath();
        ctx.arc(bx - br * 0.3, by - br * 0.3, Math.max(0.8, br * 0.25), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // S-242 look: Beacon Lens soft beam sweep at the edge of its reveal ring (slow, no flashing; calm motion keeps steady rim)
    if (def.type === 'lens' && def.spec === 'a') {
      const revealR = (this.getDefenderStats(def).range || 8) * this.RANGE_UNIT_PX;
      const calm = this.isCalmMotion();
      ctx.save();
      if (calm) {
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, revealR, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Gentle periodic sweep around the reveal ring edge (~4.5s cycle, smooth sine fade in/out)
        const cycle = (this.clock * 0.22 + def.pulsePhase * 0.17) % 1;
        if (cycle < 0.72) {
          const env = Math.sin((cycle / 0.72) * Math.PI);
          const sweepAng = (this.clock * 0.55 + def.pulsePhase) % (Math.PI * 2);
          const arcSpan = 0.62;
          // Soft translucent beam wedge from lens crown out to the reveal edge
          ctx.fillStyle = `rgba(224, 242, 254, ${(0.075 * env).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(0, -82);
          ctx.arc(0, 0, revealR, sweepAng - arcSpan * 0.5, sweepAng + arcSpan * 0.5);
          ctx.closePath();
          ctx.fill();
          // Soft pale rim arc along the reveal edge
          ctx.lineCap = 'round';
          ctx.strokeStyle = `rgba(186, 230, 253, ${(0.34 * env).toFixed(3)})`;
          ctx.lineWidth = 6.5;
          ctx.beginPath();
          ctx.arc(0, 0, revealR, sweepAng - arcSpan * 0.5, sweepAng + arcSpan * 0.5);
          ctx.stroke();
          ctx.strokeStyle = `rgba(240, 249, 255, ${(0.56 * env).toFixed(3)})`;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, revealR, sweepAng - arcSpan * 0.38, sweepAng + arcSpan * 0.38);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // S-376 look (replaces S-373 look): Chrono Tower's old-gold (or Decay Field rust-orange) antique clock face drawn once to an
    // offscreen canvas, with one slow hand (12s/turn) and soft light trail. Calm motion: plain still ring only. Zero flashing.
    if (def.type === 'chrono') {
      const chronoR = (this.getDefenderStats(def).range || 9) * this.RANGE_UNIT_PX;
      const decay = def.spec === 'b';
      const calm = this.isCalmMotion();
      ctx.save();
      if (calm) {
        // Calm motion: plain still ring (no hand, no trail, no gears)
        const rimColor = decay ? 'rgba(224, 114, 42, 0.42)' : 'rgba(218, 178, 92, 0.40)';
        const washEdge = decay ? 'rgba(224, 114, 42, 0.08)' : 'rgba(218, 178, 92, 0.075)';
        const face = ctx.createRadialGradient(0, 0, chronoR * 0.55, 0, 0, chronoR);
        face.addColorStop(0, 'rgba(0, 0, 0, 0)');
        face.addColorStop(1, washEdge);
        ctx.fillStyle = face;
        ctx.beginPath();
        ctx.arc(0, 0, chronoR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = rimColor;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      } else {
        // Draw cached offscreen antique clock face (rim, 12 hour marks, translucent central gear pattern)
        const faceCanvas = this.getChronoClockFace(chronoR, decay);
        ctx.drawImage(faceCanvas, -faceCanvas.width * 0.5, -faceCanvas.height * 0.5);

        const hand = def.chronoHandAngle ?? ((this.clock * Math.PI * 2) / 12 - Math.PI / 2);
        const trailSpan = 0.42;
        const trailSlices = 6;
        const innerR = 26;
        const outerR = chronoR * 0.87;

        // Soft trail of light behind the slow hand (steady layered slices, no shadowBlur, no flashing)
        for (let s = 0; s < trailSlices; s++) {
          const frac0 = s / trailSlices;
          const frac1 = (s + 1) / trailSlices;
          const a0 = hand - trailSpan * (1 - frac0);
          const a1 = hand - trailSpan * (1 - frac1);
          const alpha = 0.015 + frac1 * frac1 * 0.085;
          ctx.fillStyle = decay
            ? `rgba(244, 140, 66, ${alpha.toFixed(3)})`
            : `rgba(248, 224, 150, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(0, 0, outerR, a0, a1);
          ctx.arc(0, 0, innerR, a1, a0, true);
          ctx.closePath();
          ctx.fill();
        }

        // Antique tapered clock hand with delicate open ring accent
        ctx.save();
        ctx.rotate(hand);
        const handFill = decay ? 'rgba(244, 146, 72, 0.54)' : 'rgba(246, 218, 136, 0.52)';
        const handEdge = decay ? 'rgba(138, 52, 16, 0.34)' : 'rgba(126, 92, 32, 0.30)';
        const eyeX = chronoR * 0.67;
        ctx.fillStyle = handFill;
        ctx.strokeStyle = handEdge;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(innerR, -2.5);
        ctx.lineTo(eyeX - 7, -2.1);
        ctx.lineTo(eyeX + 7, -1.7);
        ctx.lineTo(outerR, 0);
        ctx.lineTo(eyeX + 7, 1.7);
        ctx.lineTo(eyeX - 7, 2.1);
        ctx.lineTo(innerR, 2.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Small ornamental circular eye along the hand
        ctx.strokeStyle = handFill;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(eyeX, 0, 5.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    // S-244 look: Frost Totem ground rings (L2 subtle, L3 frost ring, Glacier ice rim, Blizzard swirling snow & wind; kept faint so they never overpower the map)
    if (def.type === 'frost' && (def.level >= 2 || def.spec)) {
      const frostR = (this.getDefenderStats(def).range || 3.8) * this.RANGE_UNIT_PX;
      const calm = this.isCalmMotion();
      ctx.save();
      if (def.spec === 'b') {
        // Blizzard Totem: misty frost ring with snowflakes and wind streaks drifting inside all the time
        const mistGrad = ctx.createRadialGradient(0, 0, frostR * 0.15, 0, 0, frostR);
        mistGrad.addColorStop(0, 'rgba(224, 242, 254, 0.08)');
        mistGrad.addColorStop(0.75, 'rgba(186, 230, 253, 0.055)');
        mistGrad.addColorStop(1, 'rgba(125, 211, 252, 0)');
        ctx.fillStyle = mistGrad;
        ctx.beginPath();
        ctx.arc(0, 0, frostR, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(224, 242, 254, 0.22)';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(0, 0, frostR, 0, Math.PI * 2);
        ctx.stroke();

        // Swirling pale wind streaks inside the ring (skipped in calm motion)
        if (!calm) {
          ctx.lineCap = 'round';
          for (let w = 0; w < 6; w++) {
            const orbitR = frostR * (0.36 + (w % 3) * 0.24);
            const speed = 0.72 + (w % 2) * 0.34;
            const ang = this.clock * speed + w * 1.05 + def.pulsePhase * 0.4;
            ctx.strokeStyle = w % 2 === 0 ? 'rgba(240, 249, 255, 0.21)' : 'rgba(186, 230, 253, 0.17)';
            ctx.lineWidth = w % 2 === 0 ? 2.2 : 1.6;
            ctx.beginPath();
            ctx.arc(0, 0, orbitR, ang, ang + 0.68);
            ctx.stroke();
          }
        }

        // Drifting snowflakes inside the ring (held still in calm motion)
        ctx.strokeStyle = 'rgba(240, 249, 255, 0.41)';
        ctx.lineWidth = 1.4;
        for (let s = 0; s < 14; s++) {
          const fracR = 0.22 + ((s * 0.37) % 0.7);
          const baseAng = (s / 14) * Math.PI * 2 + def.pulsePhase * 0.25;
          const ang = calm ? baseAng : baseAng + this.clock * (0.45 + (s % 3) * 0.18);
          const sx = Math.cos(ang) * frostR * fracR;
          const sy = Math.sin(ang) * frostR * fracR;
          const fSize = 3.2 + (s % 3) * 1.1;
          ctx.beginPath();
          ctx.moveTo(sx - fSize, sy);
          ctx.lineTo(sx + fSize, sy);
          ctx.moveTo(sx, sy - fSize);
          ctx.lineTo(sx, sy + fSize);
          ctx.moveTo(sx - fSize * 0.68, sy - fSize * 0.68);
          ctx.lineTo(sx + fSize * 0.68, sy + fSize * 0.68);
          ctx.moveTo(sx - fSize * 0.68, sy + fSize * 0.68);
          ctx.lineTo(sx + fSize * 0.68, sy - fSize * 0.68);
          ctx.stroke();
        }
      } else if (def.spec === 'a') {
        // Glacier Totem: crisp glacial frost ring with faceted ice rim
        const gGrad = ctx.createRadialGradient(0, 0, frostR * 0.55, 0, 0, frostR);
        gGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        gGrad.addColorStop(0.84, 'rgba(125, 211, 252, 0.06)');
        gGrad.addColorStop(1, 'rgba(224, 242, 254, 0.14)');
        ctx.fillStyle = gGrad;
        ctx.beginPath();
        ctx.arc(0, 0, frostR, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(186, 230, 253, 0.27)';
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.arc(0, 0, frostR, 0, Math.PI * 2);
        ctx.stroke();

        // Crisp steady ice notches around the perimeter
        ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
        for (let n = 0; n < 8; n++) {
          const ang = (n / 8) * Math.PI * 2 + 0.2;
          const nx = Math.cos(ang) * frostR;
          const ny = Math.sin(ang) * frostR;
          ctx.beginPath();
          ctx.moveTo(nx + Math.cos(ang) * 7, ny + Math.sin(ang) * 7);
          ctx.lineTo(nx + Math.cos(ang + 1.57) * 4, ny + Math.sin(ang + 1.57) * 4);
          ctx.lineTo(nx - Math.cos(ang) * 5, ny - Math.sin(ang) * 5);
          ctx.lineTo(nx - Math.cos(ang + 1.57) * 4, ny - Math.sin(ang + 1.57) * 4);
          ctx.closePath();
          ctx.fill();
        }
      } else if (def.level >= 3) {
        // Level 3: brighter steady frost ring on the ground
        const l3Grad = ctx.createRadialGradient(0, 0, frostR * 0.5, 0, 0, frostR);
        l3Grad.addColorStop(0, 'rgba(125, 211, 252, 0.02)');
        l3Grad.addColorStop(0.78, 'rgba(186, 230, 253, 0.07)');
        l3Grad.addColorStop(1, 'rgba(224, 242, 254, 0.15)');
        ctx.fillStyle = l3Grad;
        ctx.beginPath();
        ctx.arc(0, 0, frostR, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(186, 230, 253, 0.29)';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.arc(0, 0, frostR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(240, 249, 255, 0.36)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, frostR - 3, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Level 2: subtle steady frost ring on the ground
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.17)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, frostR, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // S-310 look: while a creature is in the Sonic Cannon's ring, show a faint pale blue range ring on the road (steady, no flashing)
    if (def.type === 'sonic' && def.sonicActiveVis) {
      const sonicR = (this.getDefenderStats(def).radius || 3.0) * this.RANGE_UNIT_PX;
      const isShockwave = def.spec === 'a';
      const isResonator = def.spec === 'b';
      ctx.save();
      const rangeGrad = ctx.createRadialGradient(0, 2, sonicR * 0.4, 0, 2, sonicR);
      rangeGrad.addColorStop(0, 'rgba(186, 230, 253, 0)');
      rangeGrad.addColorStop(0.82, isShockwave ? 'rgba(186, 230, 253, 0.06)' : 'rgba(186, 230, 253, 0.04)');
      rangeGrad.addColorStop(1, isShockwave ? 'rgba(224, 242, 254, 0.14)' : 'rgba(186, 230, 253, 0.10)');
      ctx.fillStyle = rangeGrad;
      ctx.beginPath();
      ctx.ellipse(0, 2, sonicR, sonicR * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isShockwave ? 'rgba(224, 242, 254, 0.42)' : 'rgba(186, 230, 253, 0.34)';
      ctx.lineWidth = isShockwave ? 2.8 : 2.1;
      ctx.beginPath();
      ctx.ellipse(0, 2, sonicR, sonicR * 0.68, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (isResonator) {
        ctx.strokeStyle = 'rgba(240, 249, 255, 0.36)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(0, 2, sonicR * 0.72, sonicR * 0.72 * 0.68, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // S-241 look: steady pale blue frost glow around an Ice Lance Cryo Cannon base (no pulsing/blinking)
    if (def.type === 'cryo' && def.spec === 'b') {
      ctx.save();
      ctx.scale(1, 0.58);
      const glow = ctx.createRadialGradient(0, 4, 8, 0, 4, 48);
      glow.addColorStop(0, 'rgba(224, 242, 254, 0.62)');
      glow.addColorStop(0.55, 'rgba(125, 211, 252, 0.34)');
      glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 4, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Tier & Specialty glowing ground rune rings (S-242: Specialty A pink #e879f9, Specialty B lime #a3e635)
    if (def.level >= 2 || def.spec || this.rallyTimer > 0) {
      ctx.strokeStyle =
        this.rallyTimer > 0
          ? '#fbbf24'
          : def.spec === 'b'
          ? '#a3e635'
          : def.spec
          ? '#e879f9'
          : def.level === 3
          ? '#fbbf24'
          : '#38e0ff';
      ctx.lineWidth = def.spec ? 4 : 3;
      ctx.beginPath();
      ctx.ellipse(0, 2, 34, 20, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (isSelected) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 2, 38, 23, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Grounded contact shadow (water wake ripples for Net Boat; skip flat trail traps)
    if (def.type === 'net') {
      const wave = (this.clock * 1.1 + def.pulsePhase * 0.25) % 1;
      ctx.save();
      ctx.strokeStyle = `rgba(186, 230, 253, ${(0.45 * (1 - wave)).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 6, 36 + wave * 18, 13 + wave * 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (!isFlatTrap) {
      ctx.fillStyle = 'rgba(12, 22, 16, 0.44)';
      ctx.beginPath();
      const shadowRx = def.type === 'golem' ? (def.spec === 'a' ? 42 : def.level >= 3 || def.spec ? 36 : 32) : 29;
      const shadowRy = def.type === 'golem' && def.spec === 'a' ? 16 : 13;
      ctx.ellipse(0, 4, shadowRx, shadowRy, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Downed Stone Golem re-forming indicator
    if (def.type === 'golem' && def.downTimer > 0) {
      ctx.globalAlpha = 0.35;
    }

    // Subtle squash-and-stretch recoil + tier scale growth
    const tierScale = 1 + (def.level - 1) * 0.08 + (def.spec ? 0.06 : 0);
    const recoilStretch = 1 + def.recoil * 0.14;
    const recoilSquash = 1 - def.recoil * 0.09;
    const idleBob =
      def.type === 'net'
        ? Math.sin(def.pulsePhase * 0.9) * 2.4
        : def.type === 'golem'
        ? Math.sin(def.pulsePhase) * 2
        : 0;

    const targetH =
      def.type === 'archer' || def.type === 'lens' || def.type === 'radar' || def.type === 'orbital' || def.type === 'chrono'
        ? 106
        : def.type === 'rail' || def.type === 'harpoon' || def.type === 'laser' || def.type === 'arclance' || def.type === 'gammaray' || def.type === 'ion' || def.type === 'phasesniper' || def.type === 'photon' || def.type === 'starfall'
        ? 104
        : def.type === 'tesla' || def.type === 'prism' || def.type === 'photonspire' || def.type === 'fortress'
        ? 108
        : def.type === 'drone'
        ? 76
        : def.type === 'ember' || def.type === 'acid' || def.type === 'foam' || def.type === 'flak' || def.type === 'flame' || def.type === 'mortar' || def.type === 'cryo' || def.type === 'rocket' || def.type === 'missile' || def.type === 'plasma' || def.type === 'nova'
        ? 104
        : def.type === 'frost' || def.type === 'net'
        ? 102
        : def.type === 'golem'
        ? 86
        : def.type === 'sonic'
        ? 84
        : def.type === 'gravity'
        ? 66
        : 60;

    if (sprite) {
      const aspect = sprite.width / Math.max(1, sprite.height);
      const golemHExtra =
        def.type === 'golem'
          ? def.spec === 'a'
            ? 1.22
            : def.spec === 'b' || def.level >= 3
            ? 1.12
            : def.level === 2
            ? 1.04
            : 1.0
          : 1.0;
      const golemWExtra =
        def.type === 'golem'
          ? def.spec === 'a'
            ? 1.28
            : def.spec === 'b'
            ? 1.14
            : def.level >= 3
            ? 1.12
            : def.level === 2
            ? 1.04
            : 1.0
          : 1.0;
      const drawH = targetH * tierScale * golemHExtra;
      const drawW = drawH * aspect * (golemWExtra / golemHExtra);

      ctx.save();
      ctx.translate(0, isFlatTrap ? 14 : 6 + idleBob);
      if (def.type === 'net') {
        const boatTilt = Math.sin(def.pulsePhase * 0.65) * 0.035 + (def.facingLeft ? 1 : -1) * def.recoil * 0.12;
        ctx.rotate(boatTilt);
      }
      if (
        (def.facingLeft && (def.type === 'golem' || def.type === 'rail' || def.type === 'arclance' || def.type === 'gammaray' || def.type === 'ion' || def.type === 'phasesniper' || def.type === 'photon' || def.type === 'foam' || def.type === 'net')) ||
        (!def.facingLeft && def.type === 'acid')
      ) {
        ctx.scale(-recoilSquash, recoilStretch);
      } else {
        ctx.scale(recoilSquash, recoilStretch);
      }
      const towerCanvas =
        (def.jamTimer || 0) > 0
          ? this.getTintedSprite(sprite.canvas, 'grayscale(0.55) brightness(0.68)')
          : sprite.canvas;
      ctx.drawImage(
        towerCanvas,
        -drawW * 0.5,
        isFlatTrap ? -drawH * 0.68 : -drawH * 0.94,
        drawW,
        drawH
      );

      // S-486 look: Starfall Array's five crown prongs glow softly once when it fires (cached offscreen sprite, no blink, no shadowBlur, off in calm motion).
      if (def.type === 'starfall' && def.recoil > 0.01 && !this.isCalmMotion()) {
        const glowAmt = Math.min(1, def.recoil / 0.3);
        const glowSprite = this.getStarfallProngGlowSprite();
        const gSize = drawW * 0.34;
        const prongs: Array<[number, number]> = [
          [-drawW * 0.41, -drawH * 0.55],
          [-drawW * 0.25, -drawH * 0.59],
          [0, -drawH * 0.51],
          [drawW * 0.25, -drawH * 0.59],
          [drawW * 0.41, -drawH * 0.55],
        ];
        ctx.save();
        ctx.globalAlpha = glowAmt * 0.68;
        for (const [px, py] of prongs) {
          ctx.drawImage(glowSprite, px - gSize * 0.5, py - gSize * 0.5, gSize, gSize);
        }
        ctx.restore();
      }

      // S-508 look: Nova Bomb's pale core inside its dark glass shell grows slowly brighter once while loading,
      // then returns dim right after firing (cached offscreen sprite, no pulse/blink, no shadowBlur, off when jammed or in calm motion).
      if (def.type === 'nova' && (def.jamTimer || 0) <= 0 && !this.isCalmMotion()) {
        const rate = this.getDefenderStats(def).rate || 0.16;
        const period = 1 / Math.max(0.01, rate);
        const rawLoad = Math.max(0, Math.min(1, 1 - Math.max(0, def.cd) / period));
        // Smooth monotonic ramp from dim (0 right after shot) to soft bright core (1 when ready)
        const loadEase = rawLoad * rawLoad * (3 - 2 * rawLoad);
        // S-518 look: the painted ball is bright by itself, so a dark shade lies over it after a shot and lifts as it loads.
        if (loadEase < 0.98) {
          ctx.save();
          ctx.globalAlpha = 0.66 * (1 - loadEase);
          ctx.fillStyle = '#0b1220';
          ctx.beginPath();
          ctx.arc(0, -drawH * 0.6, drawH * 0.27, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        if (loadEase > 0.02) {
          const coreSprite = this.getNovaCoreGlowSprite();
          const cx = drawW * 0.03;
          const cy = -drawH * 0.65;
          const gSize = drawW * (0.24 + loadEase * 0.62); // S-518: wide enough to see
          ctx.save();
          ctx.globalAlpha = 0.08 + loadEase * 0.72;
          ctx.drawImage(coreSprite, cx - gSize * 0.5, cy - gSize * 0.5, gSize, gSize);
          if (loadEase > 0.25) {
            ctx.globalAlpha = (loadEase - 0.25) * 0.75;
            ctx.fillStyle = '#f0f9ff';
            ctx.beginPath();
            ctx.arc(cx, cy, drawW * (0.035 + loadEase * 0.032), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // S-529 look (replaces S-526 look): The Photon Fortress's lamp goes dark right after a shot and grows slowly brighter, once, until the
      // next shot. Keep the dark shade over the tall glass column so the brightening is unmistakably clear; off when jammed and in calm motion.
      if (def.type === 'fortress' && (def.jamTimer || 0) <= 0 && !this.isCalmMotion()) {
        const rate = this.getDefenderStats(def).rate || 0.125;
        const period = 1 / Math.max(0.01, rate);
        const load = Math.max(0, Math.min(1, 1 - Math.max(0, def.cd) / period));
        const ease = load * load * (3 - 2 * load);
        const lampW = drawW * 0.24;
        const lampH = drawH * 0.3;
        const lampY = -drawH * 0.705;
        // Dark shade lying cleanly over the painted glass cylinder right after a shot, lifting steadily as the lamp charges
        if (ease < 0.98) {
          ctx.save();
          ctx.globalAlpha = 0.78 * (1 - ease);
          ctx.fillStyle = '#161311';
          this.roundRect(ctx, -lampW * 0.5, lampY - lampH * 0.5, lampW, lampH, 4);
          ctx.fill();
          ctx.restore();
        }
        // Soft steady gold lamp glow growing once from dim to full readiness (cached offscreen sprite, zero shadowBlur, no blink)
        if (ease > 0.02) {
          const glow = this.getFortressGlowSprite();
          const specBoost = def.spec === 'a' ? 1.12 : def.spec === 'b' ? 0.92 : 1.0;
          const gw = drawW * (0.36 + ease * 0.8) * specBoost;
          ctx.save();
          ctx.globalAlpha = 0.06 + ease * 0.68;
          ctx.drawImage(glow, -gw * 0.5, lampY - gw * 0.5, gw, gw);
          if (ease > 0.35) {
            ctx.globalAlpha = (ease - 0.35) * 0.72;
            ctx.fillStyle = '#fffbeb';
            this.roundRect(ctx, -lampW * 0.28, lampY - lampH * 0.42, lampW * 0.56, lampH * 0.84, 3);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // S-365 look: Orbital Laser dish glows softly in the same steady blue while its beam is on (no blink, no shadowBlur).
      if (def.type === 'orbital' && this.isOrbitalBeamOn(def)) {
        const dishY = -drawH * 0.53;
        const rx = drawW * 0.4;
        const ry = drawH * 0.14;
        ctx.save();
        ctx.translate(0, dishY);
        ctx.scale(1, ry / Math.max(1, rx));
        const dishGlow = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
        dishGlow.addColorStop(0, 'rgba(224, 242, 254, 0.78)');
        dishGlow.addColorStop(0.42, 'rgba(96, 165, 250, 0.48)');
        dishGlow.addColorStop(0.78, 'rgba(59, 130, 246, 0.18)');
        dishGlow.addColorStop(1, 'rgba(37, 99, 235, 0)');
        ctx.fillStyle = dishGlow;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Soft blue glow in the upper focal lens ring
        ctx.save();
        const lensY = -drawH * 0.69;
        const lensR = drawW * 0.13;
        const lensGlow = ctx.createRadialGradient(0, lensY, 1, 0, lensY, lensR);
        lensGlow.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
        lensGlow.addColorStop(0.5, 'rgba(147, 197, 253, 0.44)');
        lensGlow.addColorStop(1, 'rgba(59, 130, 246, 0)');
        ctx.fillStyle = lensGlow;
        ctx.beginPath();
        ctx.arc(0, lensY, lensR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // S-334 look: Missile Silo hatch opens briefly on fire + subtle Cluster/Bunker accent (steady in calm motion, no flashing)
      if (def.type === 'missile') {
        const calm = this.isCalmMotion();
        const hatchT = def.siloHatchT || 0;
        if (def.spec === 'b' && hatchT <= 0.02) {
          // Bunker Missiles: dark red warhead tip visible in the silo
          ctx.fillStyle = '#991b1b';
          ctx.beginPath();
          ctx.moveTo(0, -drawH * 0.91);
          ctx.quadraticCurveTo(drawW * 0.08, -drawH * 0.78, drawW * 0.07, -drawH * 0.7);
          ctx.lineTo(-drawW * 0.07, -drawH * 0.7);
          ctx.quadraticCurveTo(-drawW * 0.08, -drawH * 0.78, 0, -drawH * 0.91);
          ctx.closePath();
          ctx.fill();
        } else if (def.spec === 'a' && hatchT <= 0.02) {
          // Cluster Missiles: three pale gold canister bands on the standing warhead
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(-drawW * 0.065, -drawH * 0.77, drawW * 0.13, 2.2);
          ctx.fillRect(-drawW * 0.065, -drawH * 0.72, drawW * 0.13, 2.2);
        }
        if (hatchT > 0) {
          const openFrac = calm ? 0.75 : Math.sin(Math.min(1, (0.58 - hatchT) / 0.58) * Math.PI);
          const rimY = -drawH * 0.54;
          // Open recessed silo launch mouth with warm non-flashing exhaust glow
          ctx.save();
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.ellipse(0, rimY, drawW * 0.17, drawH * 0.055, 0, 0, Math.PI * 2);
          ctx.fill();
          const ventAlpha = (0.34 + 0.34 * openFrac).toFixed(2);
          ctx.fillStyle = def.spec === 'b' ? `rgba(234, 88, 12, ${ventAlpha})` : `rgba(251, 191, 36, ${ventAlpha})`;
          ctx.beginPath();
          ctx.ellipse(0, rimY, drawW * 0.125, drawH * 0.036, 0, 0, Math.PI * 2);
          ctx.fill();
          // Twin hinged armored hatch leaves swinging open slightly wider
          const swing = openFrac * 0.28;
          for (const side of [-1, 1]) {
            ctx.save();
            ctx.translate(side * drawW * 0.2, rimY - 2);
            ctx.rotate(side * (0.45 + swing));
            ctx.fillStyle = '#64748b';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(side * 6, -12, 7.5, 13, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
          // Light exhaust wisp rising from the open hatch (off in calm motion)
          if (!calm && openFrac > 0.2) {
            ctx.fillStyle = `rgba(226, 232, 240, ${(0.32 * openFrac).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(-3, rimY - 8 - (1 - hatchT / 0.58) * 14, 5.5, 0, Math.PI * 2);
            ctx.arc(4, rimY - 12 - (1 - hatchT / 0.58) * 18, 4.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // S-245 look: Stone Golem tier & specialty body details (L2 faint rune, L3 glowing rune cracks, Mountain Golem stone plates & moss, Quake Golem amber fissures)
      if (def.type === 'golem' && (def.level >= 2 || def.spec)) {
        const chestY = -drawH * 0.52;
        const shY = -drawH * 0.68;
        if (def.spec === 'a') {
          // Mountain Golem: heavy layered granite stone plates & green moss patches
          ctx.fillStyle = '#475569';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          // Left and right bulky granite shoulder plates
          for (const dir of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(dir * drawW * 0.16, shY - 8);
            ctx.lineTo(dir * drawW * 0.42, shY - 3);
            ctx.lineTo(dir * drawW * 0.46, shY + 14);
            ctx.lineTo(dir * drawW * 0.22, shY + 17);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Bright stone bevel highlight
            ctx.strokeStyle = '#94a3b8';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(dir * drawW * 0.19, shY - 5);
            ctx.lineTo(dir * drawW * 0.38, shY - 1);
            ctx.stroke();
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2;
          }
          // Heavy chest slab plate
          ctx.fillStyle = '#64748b';
          ctx.beginPath();
          ctx.moveTo(-drawW * 0.18, chestY - 8);
          ctx.lineTo(drawW * 0.18, chestY - 8);
          ctx.lineTo(drawW * 0.14, chestY + 12);
          ctx.lineTo(-drawW * 0.14, chestY + 12);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Lush green moss patches across shoulders, crown, and stone plates
          const mossSpots: Array<[number, number, number, number]> = [
            [-drawW * 0.3, shY - 5, 11, 5.5],
            [drawW * 0.28, shY - 4, 12, 6],
            [0, -drawH * 0.84, 10, 5],
            [-drawW * 0.1, chestY - 5, 7, 4],
            [drawW * 0.34, shY + 8, 7, 4.5],
          ];
          for (const [mx, my, mrx, mry] of mossSpots) {
            ctx.fillStyle = '#15803d';
            ctx.beginPath();
            ctx.ellipse(mx, my + 1.5, mrx, mry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#4ade80';
            ctx.beginPath();
            ctx.ellipse(mx - 1, my, mrx * 0.78, mry * 0.72, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (def.spec === 'b') {
          // Quake Golem: steady warm amber-earth tremor cracks on chest & knuckles
          ctx.lineCap = 'round';
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(-drawW * 0.16, chestY - 10);
          ctx.lineTo(0, chestY + 2);
          ctx.lineTo(drawW * 0.17, chestY - 8);
          ctx.moveTo(0, chestY + 2);
          ctx.lineTo(-drawW * 0.05, chestY + 17);
          ctx.stroke();
          ctx.strokeStyle = '#fde68a';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (def.level >= 3) {
          // Level 3: glowing steady cyan-blue rune cracks across chest and shoulders
          ctx.lineCap = 'round';
          ctx.strokeStyle = 'rgba(56, 224, 255, 0.58)';
          ctx.lineWidth = 5.2;
          ctx.beginPath();
          ctx.moveTo(-drawW * 0.24, shY + 2);
          ctx.lineTo(-drawW * 0.08, chestY - 4);
          ctx.lineTo(0, chestY + 6);
          ctx.lineTo(drawW * 0.1, chestY - 6);
          ctx.lineTo(drawW * 0.24, shY + 3);
          ctx.moveTo(0, chestY + 6);
          ctx.lineTo(-drawW * 0.04, chestY + 20);
          ctx.moveTo(0, chestY + 6);
          ctx.lineTo(drawW * 0.12, chestY + 16);
          ctx.stroke();
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2.1;
          ctx.stroke();
        } else {
          // Level 2: subtle steady cyan rune line on chest
          ctx.lineCap = 'round';
          ctx.strokeStyle = 'rgba(56, 224, 255, 0.45)';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(-drawW * 0.1, chestY - 4);
          ctx.lineTo(0, chestY + 5);
          ctx.lineTo(drawW * 0.1, chestY - 4);
          ctx.stroke();
          ctx.strokeStyle = '#bae6fd';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      }
      ctx.restore();
    } else {
      ctx.fillStyle = '#38e0ff';
      ctx.beginPath();
      ctx.arc(0, -24, 24, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;

    // S-245 look: Spike Pit tier & specialty spikes/blades rising crisply above the pit
    if (def.type === 'spike' && (def.level >= 2 || def.spec)) {
      const calm = this.isCalmMotion();
      ctx.save();
      if (def.spec === 'a') {
        // Blade Pit: gleaming curved steel blades in place of spikes with a cold glint now and then
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.beginPath();
        ctx.ellipse(0, 5, 31, 16, 0, 0, Math.PI * 2);
        ctx.fill();

        const blades: Array<[number, number, number, number]> = [
          [-22, 6, 22, -0.22],
          [-12, 11, 26, -0.1],
          [0, 12, 29, 0.02],
          [12, 10, 26, 0.12],
          [22, 5, 22, 0.24],
          [-15, -1, 21, -0.14],
          [14, -2, 21, 0.15],
        ];
        for (const [bx, by, bh, tilt] of blades) {
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(tilt);
          // Broad curved steel blade body
          ctx.fillStyle = '#94a3b8';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-4.5, 0);
          ctx.quadraticCurveTo(-5.5, -bh * 0.65, 2.2, -bh);
          ctx.quadraticCurveTo(5.2, -bh * 0.45, 3.8, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Bright honed cold-steel cutting edge
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.moveTo(-3.2, -2);
          ctx.quadraticCurveTo(-4.2, -bh * 0.62, 1.8, -bh + 1);
          ctx.quadraticCurveTo(0.2, -bh * 0.48, -0.5, -2);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Cold glint now and then (smooth fade, zero flashing; steady small highlight star in calm motion)
        const glintCycle = (this.clock * 0.42 + def.pulsePhase * 0.31) % 1;
        const glintEnv = calm ? 0.85 : glintCycle < 0.28 ? Math.sin((glintCycle / 0.28) * Math.PI) : 0;
        if (glintEnv > 0.05) {
          const gx = 2;
          const gy = -15;
          const gs = 6.5 * (0.65 + glintEnv * 0.35);
          ctx.globalAlpha = glintEnv;
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(gx - gs, gy);
          ctx.lineTo(gx + gs, gy);
          ctx.moveTo(gx, gy - gs);
          ctx.lineTo(gx, gy + gs);
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(gx, gy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (def.spec === 'b') {
        // Tar Pit: dark tar-slick spikes poking up through the black tar pool
        const tarSpikes: Array<[number, number, number]> = [
          [-18, 7, 16],
          [-6, 10, 19],
          [8, 9, 18],
          [19, 5, 15],
          [0, 0, 17],
        ];
        for (const [sx, sy, sh] of tarSpikes) {
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#090d16';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(sx - 4.2, sy);
          ctx.lineTo(sx, sy - sh);
          ctx.lineTo(sx + 4.2, sy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Glossy wet tar tip highlight
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(sx - 1.2, sy - 3);
          ctx.lineTo(sx, sy - sh + 2);
          ctx.stroke();
        }
      } else if (def.level >= 3) {
        // Level 3: taller, sharper metallic spikes rising cleanly out of the pit
        const spikes: Array<[number, number, number]> = [
          [-22, 6, 22],
          [-12, 10, 26],
          [-1, 12, 28],
          [11, 10, 26],
          [22, 5, 22],
          [-14, -1, 21],
          [13, -1, 21],
        ];
        for (const [sx, sy, sh] of spikes) {
          ctx.fillStyle = '#cbd5e1';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(sx - 3.6, sy);
          ctx.lineTo(sx, sy - sh);
          ctx.lineTo(sx + 3.6, sy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Sharp white-silver edge highlight
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(sx - 1.2, sy - 3);
          ctx.lineTo(sx, sy - sh + 1);
          ctx.stroke();
        }
      } else {
        // Level 2: slightly taller spikes peeking above the pit
        const spikes: Array<[number, number, number]> = [
          [-17, 7, 16],
          [-5, 10, 19],
          [8, 9, 18],
          [18, 6, 15],
          [0, 0, 16],
        ];
        for (const [sx, sy, sh] of spikes) {
          ctx.fillStyle = '#94a3b8';
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(sx - 3.2, sy);
          ctx.lineTo(sx, sy - sh);
          ctx.lineTo(sx + 3.2, sy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // S-242 look: Beacon Lens steady pale light on top of the tower (zero pulsing/flashing)
    if (def.type === 'lens' && def.spec === 'a') {
      const topY = -targetH * tierScale * 0.82;
      ctx.save();
      const beaconGlow = ctx.createRadialGradient(0, topY, 2, 0, topY, 26);
      beaconGlow.addColorStop(0, 'rgba(240, 249, 255, 0.85)');
      beaconGlow.addColorStop(0.45, 'rgba(186, 230, 253, 0.42)');
      beaconGlow.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = beaconGlow;
      ctx.beginPath();
      ctx.arc(0, topY, 26, 0, Math.PI * 2);
      ctx.fill();

      // Steady pale 4-point beacon glint
      ctx.strokeStyle = 'rgba(240, 249, 255, 0.82)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-11, topY);
      ctx.lineTo(11, topY);
      ctx.moveTo(0, topY - 11);
      ctx.lineTo(0, topY + 11);
      ctx.stroke();

      ctx.fillStyle = '#f0f9ff';
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, topY, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Level star pips above upgraded towers (Lv 2, Lv 3, or Specialty star: A pink, B lime)
    if (def.level >= 2 || def.spec) {
      const pipY = isFlatTrap ? -26 : -targetH * tierScale - 2;
      const count = def.spec ? 4 : def.level;
      const gap = 11;
      const startX = -((count - 1) * gap) / 2;
      for (let i = 0; i < count; i++) {
        ctx.fillStyle =
          def.spec && i === count - 1
            ? def.spec === 'b'
              ? '#a3e635'
              : '#e879f9'
            : '#fbbf24';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(startX + i * gap, pipY, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Stone Golem HP bar (or reforming timer)
    if (def.type === 'golem') {
      const barW = 48;
      const barY = -92;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.fillRect(-barW / 2 - 1, barY - 1, barW + 2, 8);
      if (def.downTimer > 0) {
        const pct = 1 - def.downTimer / 10;
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(-barW / 2, barY, barW * pct, 6);
      } else {
        const pct = Math.max(0, def.hp / Math.max(1, def.maxHp));
        ctx.fillStyle = '#38e0ff';
        ctx.fillRect(-barW / 2, barY, barW * pct, 6);
      }
    }

    ctx.restore();
  }

  private drawWardenSprite(ctx: CanvasRenderingContext2D) {
    const sprite = this.sprites?.sprites.warden;
    const { x, y } = this.wardenPos;
    const breathe = Math.sin(this.clock * 2.6) * 1.8;

    ctx.save();
    ctx.translate(x, y);

    // Shadow
    ctx.fillStyle = 'rgba(12, 22, 16, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 24, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Casting glow ring when hero power or Mega Forge fires
    if (this.wardenCastTimer > 0) {
      ctx.strokeStyle = '#38e0ff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 2, 34, 18, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (sprite) {
      const drawH = 88;
      const drawW = drawH * (sprite.width / Math.max(1, sprite.height));
      ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.94 + breathe, drawW, drawH);
    }
    ctx.restore();
  }

  // S-138 (Claude, Dec 7): speed. Setting ctx.filter on every creature draw cost about 2.4 ms per frozen or
  // just-hit creature per frame, which made bonus waves stutter. Each sprite is tinted once per filter and reused.
  private tintCache = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement>>();
  private getTintedSprite(src: HTMLCanvasElement, filter: string): HTMLCanvasElement {
    if (!filter) return src;
    let byFilter = this.tintCache.get(src);
    if (!byFilter) {
      byFilter = new Map();
      this.tintCache.set(src, byFilter);
    }
    let tinted = byFilter.get(filter);
    if (!tinted) {
      tinted = document.createElement('canvas');
      tinted.width = src.width;
      tinted.height = src.height;
      const tctx = tinted.getContext('2d')!;
      tctx.filter = filter;
      tctx.drawImage(src, 0, 0);
      byFilter.set(filter, tinted);
    }
    return tinted;
  }

  // S-403 look: pre-bake one soft steady yellow-green glow edge per creature sprite offscreen (no blur filter, no shadowBlur).
  private static readonly GAMMA_GLOW_PAD = 24;
  private gammaGlowCache = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
  private getGammaGlowSprite(src: HTMLCanvasElement): HTMLCanvasElement {
    const cached = this.gammaGlowCache.get(src);
    if (cached) return cached;

    const sw = src.width;
    const sh = src.height;
    const pad = BattleEngine.GAMMA_GLOW_PAD;

    const makeSilhouette = (fill: string): HTMLCanvasElement => {
      const c = document.createElement('canvas');
      c.width = sw;
      c.height = sh;
      const g = c.getContext('2d')!;
      g.drawImage(src, 0, 0);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = fill;
      g.fillRect(0, 0, sw, sh);
      return c;
    };

    const silOuter = makeSilhouette('#84cc16');
    const silMid = makeSilhouette('#a3e635');
    const silInner = makeSilhouette('#d9f99d');

    const off = document.createElement('canvas');
    off.width = sw + pad * 2;
    off.height = sh + pad * 2;
    const ctx = off.getContext('2d')!;

    const stampRing = (sil: HTMLCanvasElement, radius: number, steps: number, alpha: number) => {
      ctx.globalAlpha = alpha;
      for (let i = 0; i < steps; i++) {
        const ang = (i * Math.PI * 2) / steps;
        ctx.drawImage(sil, pad + Math.cos(ang) * radius, pad + Math.sin(ang) * radius);
      }
    };

    stampRing(silOuter, 17, 12, 0.065);
    stampRing(silMid, 11, 10, 0.11);
    stampRing(silInner, 6, 8, 0.17);
    ctx.globalAlpha = 1;

    this.gammaGlowCache.set(src, off);
    return off;
  }

  // S-423 look: pre-bake one soft, steady violet-white solid edge per phase creature sprite offscreen (no blur filter, no shadowBlur).
  private static readonly SOLID_EDGE_PAD = 22;
  private solidEdgeCache = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
  private getSolidEdgeSprite(src: HTMLCanvasElement): HTMLCanvasElement {
    const cached = this.solidEdgeCache.get(src);
    if (cached) return cached;

    const sw = src.width;
    const sh = src.height;
    const pad = BattleEngine.SOLID_EDGE_PAD;

    const makeSilhouette = (fill: string): HTMLCanvasElement => {
      const c = document.createElement('canvas');
      c.width = sw;
      c.height = sh;
      const g = c.getContext('2d')!;
      g.drawImage(src, 0, 0);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = fill;
      g.fillRect(0, 0, sw, sh);
      return c;
    };

    const silOuter = makeSilhouette('#7c3aed');
    const silMid = makeSilhouette('#a78bfa');
    const silInner = makeSilhouette('#f5f3ff');

    const off = document.createElement('canvas');
    off.width = sw + pad * 2;
    off.height = sh + pad * 2;
    const ctx = off.getContext('2d')!;

    const stampRing = (sil: HTMLCanvasElement, radius: number, steps: number, alpha: number) => {
      ctx.globalAlpha = alpha;
      for (let i = 0; i < steps; i++) {
        const ang = (i * Math.PI * 2) / steps;
        ctx.drawImage(sil, pad + Math.cos(ang) * radius, pad + Math.sin(ang) * radius);
      }
    };

    stampRing(silOuter, 15, 12, 0.06);
    stampRing(silMid, 10, 10, 0.11);
    stampRing(silInner, 5, 8, 0.21);
    ctx.globalAlpha = 1;

    this.solidEdgeCache.set(src, off);
    return off;
  }

  // S-440 look: pre-bake one warm-sand tinted offscreen version of the Vault Keeper once and reuse every frame (no per-frame filters).
  private sandFormCache = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
  private getSandFormSprite(src: HTMLCanvasElement): HTMLCanvasElement {
    const cached = this.sandFormCache.get(src);
    if (cached) return cached;

    const off = document.createElement('canvas');
    off.width = src.width;
    off.height = src.height;
    const ctx = off.getContext('2d')!;
    ctx.filter = 'sepia(0.84) saturate(1.18) hue-rotate(-6deg) brightness(1.18) contrast(0.92)';
    ctx.drawImage(src, 0, 0);
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(232, 198, 140, 0.34)';
    ctx.fillRect(0, 0, off.width, off.height);
    ctx.globalCompositeOperation = 'source-over';

    this.sandFormCache.set(src, off);
    return off;
  }

  // S-455 look: pre-bake one thin, steady pale-lavender readability rim for Rift Wraith offscreen (zero per-frame blur or shadowBlur).
  private static readonly WRAITH_RIM_PAD = 12;
  private wraithRimCache = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
  private getRiftWraithRimSprite(src: HTMLCanvasElement): HTMLCanvasElement {
    const cached = this.wraithRimCache.get(src);
    if (cached) return cached;

    const sw = src.width;
    const sh = src.height;
    const pad = BattleEngine.WRAITH_RIM_PAD;

    const makeSil = (fill: string): HTMLCanvasElement => {
      const c = document.createElement('canvas');
      c.width = sw;
      c.height = sh;
      const g = c.getContext('2d')!;
      g.drawImage(src, 0, 0);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = fill;
      g.fillRect(0, 0, sw, sh);
      return c;
    };

    const silOuter = makeSil('#a78bfa');
    const silInner = makeSil('#e0e7ff');

    const off = document.createElement('canvas');
    off.width = sw + pad * 2;
    off.height = sh + pad * 2;
    const ctx = off.getContext('2d')!;

    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI * 2) / 8;
      ctx.globalAlpha = 0.14;
      ctx.drawImage(silOuter, pad + Math.cos(ang) * 7, pad + Math.sin(ang) * 7);
      ctx.globalAlpha = 0.2;
      ctx.drawImage(silInner, pad + Math.cos(ang) * 3, pad + Math.sin(ang) * 3);
    }
    ctx.globalAlpha = 1;

    this.wraithRimCache.set(src, off);
    return off;
  }

  // S-472 look: pre-bake a crisp pale-blue-white readability rim for Null Swarm offscreen so 14 tight clouds stay clear on dark grey-brown rock and pale roads (zero per-frame blur or shadowBlur).
  private static readonly SWARM_RIM_PAD = 10;
  private nullSwarmRimCache = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
  private getNullSwarmRimSprite(src: HTMLCanvasElement): HTMLCanvasElement {
    const cached = this.nullSwarmRimCache.get(src);
    if (cached) return cached;

    const sw = src.width;
    const sh = src.height;
    const pad = BattleEngine.SWARM_RIM_PAD;

    const makeSil = (fill: string): HTMLCanvasElement => {
      const c = document.createElement('canvas');
      c.width = sw;
      c.height = sh;
      const g = c.getContext('2d')!;
      g.drawImage(src, 0, 0);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = fill;
      g.fillRect(0, 0, sw, sh);
      return c;
    };

    const silOuter = makeSil('#a78bfa');
    const silInner = makeSil('#e0f2fe');

    const off = document.createElement('canvas');
    off.width = sw + pad * 2;
    off.height = sh + pad * 2;
    const ctx = off.getContext('2d')!;

    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI * 2) / 8;
      ctx.globalAlpha = 0.16;
      ctx.drawImage(silOuter, pad + Math.cos(ang) * 6, pad + Math.sin(ang) * 6);
      ctx.globalAlpha = 0.28;
      ctx.drawImage(silInner, pad + Math.cos(ang) * 3, pad + Math.sin(ang) * 3);
    }
    ctx.globalAlpha = 1;

    this.nullSwarmRimCache.set(src, off);
    return off;
  }

  // S-486 look: pre-bake a crisp pale-blue-white & soft-violet readability rim for Rift Hydra offscreen so dark scales stand out on volcanic rock, pale roads, and beside dark water (zero per-frame blur).
  private static readonly HYDRA_RIM_PAD = 10;
  private riftHydraRimCache = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
  private getRiftHydraRimSprite(src: HTMLCanvasElement): HTMLCanvasElement {
    const cached = this.riftHydraRimCache.get(src);
    if (cached) return cached;

    const sw = src.width;
    const sh = src.height;
    const pad = BattleEngine.HYDRA_RIM_PAD;

    const makeSil = (fill: string): HTMLCanvasElement => {
      const c = document.createElement('canvas');
      c.width = sw;
      c.height = sh;
      const g = c.getContext('2d')!;
      g.drawImage(src, 0, 0);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = fill;
      g.fillRect(0, 0, sw, sh);
      return c;
    };

    const silOuter = makeSil('#8b5cf6');
    const silInner = makeSil('#e0f2fe');

    const off = document.createElement('canvas');
    off.width = sw + pad * 2;
    off.height = sh + pad * 2;
    const ctx = off.getContext('2d')!;

    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI * 2) / 8;
      ctx.globalAlpha = 0.14;
      ctx.drawImage(silOuter, pad + Math.cos(ang) * 6, pad + Math.sin(ang) * 6);
      ctx.globalAlpha = 0.24;
      ctx.drawImage(silInner, pad + Math.cos(ang) * 3, pad + Math.sin(ang) * 3);
    }
    ctx.globalAlpha = 1;

    this.riftHydraRimCache.set(src, off);
    return off;
  }

  // S-486 look: pre-bake one soft pale-gold prong tip glow for Starfall Array firing (zero per-frame gradients or shadowBlur).
  private starfallProngGlowCache: HTMLCanvasElement | null = null;
  private getStarfallProngGlowSprite(): HTMLCanvasElement {
    if (this.starfallProngGlowCache) return this.starfallProngGlowCache;
    const size = 28;
    const mid = size * 0.5;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const c = off.getContext('2d')!;
    const grad = c.createRadialGradient(mid, mid, 1, mid, mid, mid);
    grad.addColorStop(0, 'rgba(255, 251, 235, 0.92)');
    grad.addColorStop(0.38, 'rgba(253, 230, 138, 0.56)');
    grad.addColorStop(0.74, 'rgba(245, 158, 11, 0.16)');
    grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    c.fillStyle = grad;
    c.beginPath();
    c.arc(mid, mid, mid, 0, Math.PI * 2);
    c.fill();
    this.starfallProngGlowCache = off;
    return off;
  }

  // S-508 look: pre-bake one soft pale blue-white core glow for Nova Bomb loading (zero per-frame gradients or shadowBlur).
  private novaCoreGlowCache: HTMLCanvasElement | null = null;
  // S-526 / S-529 look: soft pale-gold light round the Photon Fortress's lamp, drawn once and reused.
  private fortressGlowCache: HTMLCanvasElement | null = null;
  private getFortressGlowSprite(): HTMLCanvasElement {
    if (this.fortressGlowCache) return this.fortressGlowCache;
    const off = document.createElement('canvas');
    off.width = 96;
    off.height = 96;
    const c = off.getContext('2d')!;
    const grad = c.createRadialGradient(48, 48, 2, 48, 48, 48);
    grad.addColorStop(0, 'rgba(255, 251, 235, 0.96)');
    grad.addColorStop(0.32, 'rgba(253, 230, 138, 0.66)');
    grad.addColorStop(0.68, 'rgba(245, 158, 11, 0.22)');
    grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    c.fillStyle = grad;
    c.fillRect(0, 0, 96, 96);
    this.fortressGlowCache = off;
    return off;
  }

  // S-529 look: pre-baked pale-gold light orb with a crisp dark bronze-brown edge for Photon Fortress shots
  // (base, Dawn Fortress 'a' larger orb, Final Light 'b' smaller denser orb). Zero per-frame blur or gradient allocs.
  private fortressOrbCache = new Map<'base' | 'a' | 'b', HTMLCanvasElement>();
  private getFortressOrbSprite(variant: 'base' | 'a' | 'b'): HTMLCanvasElement {
    const cached = this.fortressOrbCache.get(variant);
    if (cached) return cached;

    const rad = variant === 'a' ? 20 : variant === 'b' ? 12.5 : 15.5;
    const rimPad = variant === 'b' ? 2.8 : 3.0;
    const size = Math.ceil((rad + rimPad + 2) * 2);
    const mid = size * 0.5;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const c = off.getContext('2d')!;

    // Crisp dark bronze-brown outer edge so pale gold reads sharply over both pale road and dark basalt
    c.fillStyle = variant === 'b' ? '#2b1a05' : '#3d2707';
    c.beginPath();
    c.arc(mid, mid, rad + rimPad, 0, Math.PI * 2);
    c.fill();

    // Warm golden-amber outer body transitioning to luminous pale gold
    const bodyGrad = c.createRadialGradient(mid - rad * 0.2, mid - rad * 0.2, rad * 0.08, mid, mid, rad);
    if (variant === 'b') {
      // Final Light: smaller, denser, concentrated white-gold core
      bodyGrad.addColorStop(0, '#ffffff');
      bodyGrad.addColorStop(0.46, '#fef3c7');
      bodyGrad.addColorStop(0.76, '#f59e0b');
      bodyGrad.addColorStop(1, '#92400e');
    } else if (variant === 'a') {
      // Dawn Fortress: larger, broader radiant pale gold sphere
      bodyGrad.addColorStop(0, '#fffbeb');
      bodyGrad.addColorStop(0.45, '#fde68a');
      bodyGrad.addColorStop(0.82, '#f59e0b');
      bodyGrad.addColorStop(1, '#b45309');
    } else {
      bodyGrad.addColorStop(0, '#fffbeb');
      bodyGrad.addColorStop(0.42, '#fde68a');
      bodyGrad.addColorStop(0.8, '#f59e0b');
      bodyGrad.addColorStop(1, '#a16207');
    }
    c.fillStyle = bodyGrad;
    c.beginPath();
    c.arc(mid, mid, rad, 0, Math.PI * 2);
    c.fill();

    // Subtle cream-white upper crescent highlight
    c.strokeStyle = 'rgba(255, 251, 235, 0.55)';
    c.lineWidth = variant === 'b' ? 1.4 : 1.8;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(mid, mid, rad * 0.72, Math.PI * 1.12, Math.PI * 1.56);
    c.stroke();

    this.fortressOrbCache.set(variant, off);
    return off;
  }

  private getNovaCoreGlowSprite(): HTMLCanvasElement {
    if (this.novaCoreGlowCache) return this.novaCoreGlowCache;
    const size = 40;
    const mid = size * 0.5;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const c = off.getContext('2d')!;
    const grad = c.createRadialGradient(mid, mid, 1, mid, mid, mid);
    grad.addColorStop(0, 'rgba(240, 249, 255, 0.96)');
    grad.addColorStop(0.34, 'rgba(186, 230, 253, 0.68)');
    grad.addColorStop(0.68, 'rgba(96, 165, 250, 0.22)');
    grad.addColorStop(1, 'rgba(59, 130, 246, 0)');
    c.fillStyle = grad;
    c.beginPath();
    c.arc(mid, mid, mid, 0, Math.PI * 2);
    c.fill();
    this.novaCoreGlowCache = off;
    return off;
  }

  // S-508 look: pre-bake dark smoky glass shells for Nova Bomb once per variant (base, Supernova 'a', Nova Shell 'b') and stamp every frame.
  private novaShellCache = new Map<'base' | 'a' | 'b', HTMLCanvasElement>();
  private getNovaShellSprite(variant: 'base' | 'a' | 'b'): HTMLCanvasElement {
    const cached = this.novaShellCache.get(variant);
    if (cached) return cached;

    const rad = variant === 'a' ? 19 : variant === 'b' ? 13.5 : 16;
    const rimPad = variant === 'b' ? 2.6 : 2.8;
    const size = Math.ceil((rad + rimPad + 2) * 2);
    const mid = size * 0.5;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const c = off.getContext('2d')!;

    // Crisp dark obsidian outer edge so the shell reads clearly against both dark ground and pale road
    c.fillStyle = variant === 'b' ? '#070c18' : '#0b1324';
    c.beginPath();
    c.arc(mid, mid, rad + rimPad, 0, Math.PI * 2);
    c.fill();

    // Dark smoky glass body
    const bodyGrad = c.createRadialGradient(mid - rad * 0.24, mid - rad * 0.24, rad * 0.08, mid, mid, rad);
    if (variant === 'b') {
      // Nova Shell: smaller, denser dark glass
      bodyGrad.addColorStop(0, '#475569');
      bodyGrad.addColorStop(0.55, '#1e293b');
      bodyGrad.addColorStop(1, '#0f172a');
    } else if (variant === 'a') {
      // Supernova: slightly larger smoky glass shell with broader core glow
      bodyGrad.addColorStop(0, '#64748b');
      bodyGrad.addColorStop(0.56, '#334155');
      bodyGrad.addColorStop(1, '#151f34');
    } else {
      bodyGrad.addColorStop(0, '#5a6b82');
      bodyGrad.addColorStop(0.56, '#2b384d');
      bodyGrad.addColorStop(1, '#131c30');
    }
    c.fillStyle = bodyGrad;
    c.beginPath();
    c.arc(mid, mid, rad, 0, Math.PI * 2);
    c.fill();

    // Pale blue-white inner core
    const coreRad = variant === 'b' ? rad * 0.52 : variant === 'a' ? rad * 0.62 : rad * 0.56;
    const coreGrad = c.createRadialGradient(mid, mid, coreRad * 0.1, mid, mid, coreRad);
    coreGrad.addColorStop(0, 'rgba(240, 249, 255, 0.96)');
    coreGrad.addColorStop(0.45, variant === 'b' ? 'rgba(186, 230, 253, 0.85)' : 'rgba(191, 219, 254, 0.78)');
    coreGrad.addColorStop(1, 'rgba(96, 165, 250, 0)');
    c.fillStyle = coreGrad;
    c.beginPath();
    c.arc(mid, mid, coreRad, 0, Math.PI * 2);
    c.fill();

    // Soft glass highlight crescent on upper-left curve
    c.strokeStyle = 'rgba(226, 232, 240, 0.42)';
    c.lineWidth = variant === 'b' ? 1.5 : 1.8;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(mid, mid, rad * 0.78, Math.PI * 1.12, Math.PI * 1.54);
    c.stroke();

    this.novaShellCache.set(variant, off);
    return off;
  }

  // S-508 look: pre-bake a steady dual-tone readability rim for Gloom Moth once (zero per-frame blur)
  // so up to 10 moths stay clear on both dark dusty floors and pale roads.
  private static readonly MOTH_RIM_PAD = 6;
  private gloomMothRimCache = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
  private getGloomMothRimSprite(src: HTMLCanvasElement): HTMLCanvasElement {
    const cached = this.gloomMothRimCache.get(src);
    if (cached) return cached;

    const pad = BattleEngine.MOTH_RIM_PAD;
    const sw = src.width;
    const sh = src.height;

    const makeSil = (fill: string) => {
      const c = document.createElement('canvas');
      c.width = sw;
      c.height = sh;
      const g = c.getContext('2d')!;
      g.drawImage(src, 0, 0);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = fill;
      g.fillRect(0, 0, sw, sh);
      return c;
    };

    const silDark = makeSil('#0f172a');
    const silLight = makeSil('#cbd5e1');

    const off = document.createElement('canvas');
    off.width = sw + pad * 2;
    off.height = sh + pad * 2;
    const ctx = off.getContext('2d')!;

    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI * 2) / 8;
      ctx.globalAlpha = 0.2;
      ctx.drawImage(silDark, pad + Math.cos(ang) * 4.5, pad + Math.sin(ang) * 4.5);
      ctx.globalAlpha = 0.26;
      ctx.drawImage(silLight, pad + Math.cos(ang) * 2.4, pad + Math.sin(ang) * 2.4);
    }
    ctx.globalAlpha = 1;

    this.gloomMothRimCache.set(src, off);
    return off;
  }

  // S-455 look: pre-bake soft-edged pale gold Photon Cannon light orbs once per variant (base, burst 'a', lance 'b') and stamp every frame.
  private photonOrbCache = new Map<'base' | 'a' | 'b', HTMLCanvasElement>();
  private getPhotonOrbSprite(variant: 'base' | 'a' | 'b'): HTMLCanvasElement {
    const cached = this.photonOrbCache.get(variant);
    if (cached) return cached;

    const radius = variant === 'a' ? 30 : variant === 'b' ? 19 : 23;
    const size = radius * 2 + 4;
    const mid = size * 0.5;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const c = off.getContext('2d')!;

    // Soft outer pale-gold halo fading smoothly to zero at the edge (no hard outline, no blinking)
    const outer = c.createRadialGradient(mid, mid, radius * 0.1, mid, mid, radius);
    if (variant === 'b') {
      // Photon Lance: smaller, brighter warm-ivory/gold ball
      outer.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
      outer.addColorStop(0.28, 'rgba(255, 251, 235, 0.96)');
      outer.addColorStop(0.52, 'rgba(254, 240, 138, 0.72)');
      outer.addColorStop(0.76, 'rgba(251, 191, 36, 0.24)');
      outer.addColorStop(1, 'rgba(245, 158, 11, 0)');
    } else if (variant === 'a') {
      // Photon Burst: bigger, broad soft pale-gold ball
      outer.addColorStop(0, 'rgba(255, 253, 240, 0.96)');
      outer.addColorStop(0.32, 'rgba(254, 243, 199, 0.9)');
      outer.addColorStop(0.58, 'rgba(253, 224, 116, 0.56)');
      outer.addColorStop(0.82, 'rgba(245, 158, 11, 0.18)');
      outer.addColorStop(1, 'rgba(245, 158, 11, 0)');
    } else {
      // Base Photon Cannon: round ball of pale gold light with soft edge
      outer.addColorStop(0, 'rgba(255, 252, 238, 0.96)');
      outer.addColorStop(0.3, 'rgba(254, 243, 199, 0.88)');
      outer.addColorStop(0.56, 'rgba(253, 224, 116, 0.54)');
      outer.addColorStop(0.8, 'rgba(245, 158, 11, 0.16)');
      outer.addColorStop(1, 'rgba(245, 158, 11, 0)');
    }
    c.fillStyle = outer;
    c.beginPath();
    c.arc(mid, mid, radius, 0, Math.PI * 2);
    c.fill();

    this.photonOrbCache.set(variant, off);
    return off;
  }

  // S-389 look: draw the eight carved teal rune glyphs once to offscreen canvases and reuse every frame.
  private runeGlyphCanvases: HTMLCanvasElement[] | null = null;
  private getRuneGlyphCanvases(): HTMLCanvasElement[] {
    if (this.runeGlyphCanvases) return this.runeGlyphCanvases;
    const size = 22;
    const mid = size * 0.5;
    const strokes: Array<Array<[number, number, number, number]>> = [
      [[0, -6, 0, 6], [0, -6, 4.5, -2], [0, -1, 3.8, 2.5]],
      [[0, -6, 0, 6], [-4, -3, 4, 2]],
      [[-3.5, -6, -3.5, 6], [-3.5, -6, 3.5, -2], [3.5, -2, -3.5, 2]],
      [[0, -6, 4, 0], [4, 0, 0, 6], [0, 6, -4, 0], [-4, 0, 0, -6]],
      [[-3.5, -6, 3.5, 6], [3.5, -6, -3.5, 6]],
      [[0, -6, 0, 6], [-4, -2.5, 0, -6], [4, -2.5, 0, -6]],
      [[0, -6, 0, 6], [-4, -2, 4, -2], [-3, 3, 3, 3]],
      [[-3.5, -5.5, 3.5, -5.5], [3.5, -5.5, -3.5, 1], [-3.5, 1, 3.5, 5.5]],
    ];
    this.runeGlyphCanvases = strokes.map((segs) => {
      const off = document.createElement('canvas');
      off.width = size;
      off.height = size;
      const c = off.getContext('2d')!;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const drawPath = () => {
        c.beginPath();
        for (const [x1, y1, x2, y2] of segs) {
          c.moveTo(mid + x1, mid + y1);
          c.lineTo(mid + x2, mid + y2);
        }
        c.stroke();
      };
      // Soft dark carved edge
      c.strokeStyle = 'rgba(13, 59, 62, 0.72)';
      c.lineWidth = 4.2;
      drawPath();
      // Teal carved glow
      c.strokeStyle = 'rgba(45, 212, 191, 0.85)';
      c.lineWidth = 2.4;
      drawPath();
      // Bright pale-teal core
      c.strokeStyle = 'rgba(204, 251, 241, 0.95)';
      c.lineWidth = 1.15;
      drawPath();
      return off;
    });
    return this.runeGlyphCanvases;
  }

  // S-376 look: draw each Chrono Tower antique clock face once to an offscreen canvas and reuse it every frame.
  private chronoFaceCache = new Map<string, HTMLCanvasElement>();
  private getChronoClockFace(radiusPx: number, decay: boolean): HTMLCanvasElement {
    const r = Math.max(40, Math.round(radiusPx));
    const key = `${r}:${decay ? 'b' : 'a'}`;
    const cached = this.chronoFaceCache.get(key);
    if (cached) return cached;

    const pad = 10;
    const size = r * 2 + pad * 2;
    const cx = size * 0.5;
    const cy = size * 0.5;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const c = off.getContext('2d')!;

    const col = (a: number) => (decay ? `rgba(224, 114, 42, ${a})` : `rgba(218, 178, 92, ${a})`);
    const hi = (a: number) => (decay ? `rgba(246, 166, 98, ${a})` : `rgba(248, 224, 150, ${a})`);
    const dark = (a: number) => (decay ? `rgba(138, 52, 16, ${a})` : `rgba(130, 96, 36, ${a})`);

    // Very light edge wash so road, creatures, health bars, and overlapping rings stay clear
    const wash = c.createRadialGradient(cx, cy, r * 0.52, cx, cy, r);
    wash.addColorStop(0, 'rgba(0, 0, 0, 0)');
    wash.addColorStop(0.76, col(0.035));
    wash.addColorStop(1, col(0.095));
    c.fillStyle = wash;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();

    // Thin outer old-gold (or rust-orange) rim + antique inner bezel & dial track
    c.strokeStyle = dark(0.24);
    c.lineWidth = 3.2;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.stroke();

    c.strokeStyle = col(0.46);
    c.lineWidth = 1.9;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.stroke();

    c.strokeStyle = hi(0.24);
    c.lineWidth = 1.0;
    c.beginPath();
    c.arc(cx, cy, r * 0.962, 0, Math.PI * 2);
    c.stroke();

    c.strokeStyle = col(0.16);
    c.lineWidth = 1.0;
    c.beginPath();
    c.arc(cx, cy, r * 0.855, 0, Math.PI * 2);
    c.stroke();

    // Twelve antique hour marks (cardinal marks slightly bolder with small diamond accents)
    c.lineCap = 'round';
    for (let h = 0; h < 12; h++) {
      const ang = (h * Math.PI) / 6 - Math.PI / 2;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const cardinal = h % 3 === 0;
      const r0 = r * (cardinal ? 0.855 : 0.892);
      const r1 = r * 0.954;
      c.strokeStyle = cardinal ? hi(0.44) : col(0.32);
      c.lineWidth = cardinal ? 3.0 : 1.7;
      c.beginPath();
      c.moveTo(cx + cos * r0, cy + sin * r0);
      c.lineTo(cx + cos * r1, cy + sin * r1);
      c.stroke();
      if (cardinal) {
        const dx = cx + cos * (r * 0.822);
        const dy = cy + sin * (r * 0.822);
        c.fillStyle = hi(0.34);
        c.beginPath();
        c.arc(dx, dy, 2.2, 0, Math.PI * 2);
        c.fill();
      }
    }

    // Translucent small gear pattern near the middle (fine strokes so stone floor & creatures remain clearly visible)
    const drawGear = (gx: number, gy: number, innerRad: number, outerRad: number, teeth: number, spokes: number, alpha: number) => {
      c.save();
      c.translate(gx, gy);
      c.strokeStyle = col(alpha);
      c.lineWidth = 1.25;
      c.beginPath();
      c.arc(0, 0, innerRad, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.arc(0, 0, outerRad, 0, Math.PI * 2);
      c.stroke();

      // Squared teeth around outer ring
      const toothR = outerRad + Math.max(3.5, outerRad * 0.12);
      const step = (Math.PI * 2) / teeth;
      c.beginPath();
      for (let i = 0; i < teeth; i++) {
        const a0 = i * step - step * 0.18;
        const a1 = i * step + step * 0.18;
        c.moveTo(Math.cos(a0) * outerRad, Math.sin(a0) * outerRad);
        c.lineTo(Math.cos(a0) * toothR, Math.sin(a0) * toothR);
        c.lineTo(Math.cos(a1) * toothR, Math.sin(a1) * toothR);
        c.lineTo(Math.cos(a1) * outerRad, Math.sin(a1) * outerRad);
      }
      c.stroke();

      // Thin spokes
      if (spokes > 0) {
        c.strokeStyle = col(alpha * 0.8);
        c.lineWidth = 1.05;
        c.beginPath();
        for (let s = 0; s < spokes; s++) {
          const sa = (s * Math.PI * 2) / spokes;
          c.moveTo(Math.cos(sa) * (innerRad * 0.56), Math.sin(sa) * (innerRad * 0.56));
          c.lineTo(Math.cos(sa) * innerRad, Math.sin(sa) * innerRad);
        }
        c.stroke();
      }
      c.restore();
    };

    const mainGearR = Math.min(54, r * 0.25);
    drawGear(cx, cy, mainGearR * 0.84, mainGearR, 12, 6, 0.22);
    drawGear(cx + mainGearR * 0.72, cy - mainGearR * 0.62, mainGearR * 0.22, mainGearR * 0.34, 8, 4, 0.16);
    drawGear(cx - mainGearR * 0.68, cy + mainGearR * 0.58, mainGearR * 0.18, mainGearR * 0.28, 8, 4, 0.15);

    this.chronoFaceCache.set(key, off);
    return off;
  }

  // S-334 look: Missile Silo launches upward out of its hatch before arching over to the target (endpoints match sx/sy and tx/ty).
  private computeMissilePos(p: ProjectileRuntime, t: number): { x: number; y: number } {
    const tc = Math.max(0, Math.min(1, t));
    const u = tc < 0.24 ? (tc / 0.24) * (tc / 0.24) * 0.08 : 0.08 + 0.92 * ((tc - 0.24) / 0.76);
    const arc = p.arcHeight || 98;
    const rise = Math.sin(Math.min(1, tc / 0.32) * Math.PI * 0.5) * 44 * (1 - tc);
    return {
      x: p.sx + (p.tx - p.sx) * u,
      y: p.sy + (p.ty - p.sy) * u - Math.sin(tc * Math.PI) * arc - rise,
    };
  }

  // S-334 look: Shot-down Airship tips and breaks apart over ~0.4s around the 93px hull before the three Jet Troopers drop out (no flash).
  private drawAirshipBreakup(
    ctx: CanvasRenderingContext2D,
    fx: { x: number; y: number; facingLeft: boolean; age: number; life: number; bobY: number }
  ) {
    const sprite = this.sprites?.sprites['airship'];
    if (!sprite) return;
    const calm = this.isCalmMotion();
    const p = Math.max(0, Math.min(1, fx.age / Math.max(0.01, fx.life)));
    const drawH = 93;
    const drawW = drawH * (sprite.width / Math.max(1, sprite.height));
    const alpha = Math.max(0, 1 - p * p);

    ctx.save();
    ctx.translate(fx.x, fx.y + fx.bobY + (calm ? 0 : p * 14));
    ctx.globalAlpha = alpha;
    if (!calm) {
      ctx.rotate((fx.facingLeft ? -1 : 1) * p * 0.34);
    }
    if (fx.facingLeft) ctx.scale(-1, 1);

    const sep = calm ? 6 + p * 8 : p * 26;
    const halfTilt = calm ? 0 : p * 0.18;

    // Rear hull half drifting back and tipping down
    ctx.save();
    ctx.translate(-sep * 0.55, calm ? 0 : p * 6);
    ctx.rotate(-halfTilt);
    ctx.beginPath();
    ctx.rect(-drawW * 0.55, -drawH, drawW * 0.55, drawH * 1.15);
    ctx.clip();
    ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
    ctx.restore();

    // Forward hull half drifting forward and tipping nose-down
    ctx.save();
    ctx.translate(sep * 0.55, calm ? 0 : p * 9);
    ctx.rotate(halfTilt * 1.15);
    ctx.beginPath();
    ctx.rect(0, -drawH, drawW * 0.55, drawH * 1.15);
    ctx.clip();
    ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
    ctx.restore();

    // Hull debris shards & dark smoke puffs around the breaking hull (skipped in calm motion; zero flashing)
    if (!calm) {
      const smokeAlpha = Math.max(0, (1 - p) * 0.45);
      ctx.fillStyle = `rgba(51, 65, 85, ${smokeAlpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(-8 - p * 16, -drawH * 0.46 - p * 10, 10 + p * 8, 0, Math.PI * 2);
      ctx.arc(10 + p * 18, -drawH * 0.42 - p * 6, 9 + p * 7, 0, Math.PI * 2);
      ctx.arc(0, -drawH * 0.52 - p * 14, 11 + p * 6, 0, Math.PI * 2);
      ctx.fill();

      const shards: Array<[number, number, number, string]> = [
        [-14, -drawH * 0.55, -0.8, '#475569'],
        [16, -drawH * 0.5, 0.9, '#b45309'],
        [-8, -drawH * 0.34, -0.5, '#64748b'],
        [12, -drawH * 0.3, 0.6, '#334155'],
      ];
      for (const [sx, sy, rot, col] of shards) {
        ctx.save();
        ctx.translate(sx * (1 + p * 1.4), sy + p * 18);
        ctx.rotate(rot * (1 + p * 1.8));
        ctx.fillStyle = col;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.2;
        ctx.fillRect(-5, -2.5, 10, 5);
        ctx.strokeRect(-5, -2.5, 10, 5);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // S-365 look-only helper: true while an Orbital Laser is actively holding at least one live creature.
  private isOrbitalBeamOn(def: DefenderRuntime): boolean {
    if (def.type !== 'orbital' || !def.skyBeamIds?.length) return false;
    if ((def.frozenTimer || 0) > 0 || (def.jamTimer || 0) > 0) return false;
    return def.skyBeamIds.some((id) => this.creatures.some((c) => c.id === id && c.alive));
  }

  // S-365 look-only helper: visual draw offset for Escort Call fly-out (~0.6s) and knock-back slide (real x/y untouched).
  private getCreatureVisualOffset(cr: CreatureRuntime): { ox: number; oy: number; launchScale: number } {
    let ox = 0;
    let oy = 0;
    let launchScale = 1;
    if (this.isCalmMotion()) return { ox, oy, launchScale };
    if ((cr.knockVisT || 0) > 0) {
      const frac = Math.max(0, Math.min(1, (cr.knockVisT || 0) / (cr.knockVisDur || 0.2)));
      const ease = frac * frac;
      ox += (cr.knockVisOx || 0) * ease;
      oy += (cr.knockVisOy || 0) * ease;
    }
    if ((cr.escortLaunchT || 0) > 0) {
      const rem = Math.max(0, Math.min(1, (cr.escortLaunchT || 0) / 0.6));
      const t = 1 - rem;
      const easeRem = rem * rem;
      const arcSin = Math.sin(t * Math.PI);
      ox += (cr.escortLaunchOx || 0) * easeRem + (cr.escortLaunchArcX || 0) * arcSin;
      oy += (cr.escortLaunchOy || 0) * easeRem - arcSin * 14;
      launchScale = 0.62 + 0.38 * (1 - easeRem);
    }
    return { ox, oy, launchScale };
  }

  // S-365 look: when the Skyport Overlord falls, it drops to one knee and breaks apart over ~1s with a soft blue glow (no white screen, no flash).
  private drawOverlordBreakup(
    ctx: CanvasRenderingContext2D,
    fx: { x: number; y: number; facingLeft: boolean; age: number; life: number }
  ) {
    const sprite = this.sprites?.sprites['overlord'];
    if (!sprite) return;
    const calm = this.isCalmMotion();
    const p = Math.max(0, Math.min(1, fx.age / Math.max(0.01, fx.life)));
    const drawH = 150;
    const drawW = drawH * (sprite.width / Math.max(1, sprite.height));

    // Phase 1 (0..0.42): drops heavily to one knee. Phase 2 (0.42..1): breaks apart and fades with soft blue glow.
    const kneelT = Math.min(1, p / 0.42);
    const easeKneel = 1 - Math.pow(1 - kneelT, 2);
    const breakT = Math.max(0, (p - 0.42) / 0.58);
    const easeBreak = breakT * breakT;
    const alpha = Math.max(0, 1 - easeBreak);

    ctx.save();
    ctx.translate(fx.x, fx.y);

    // Soft blue core glow (no white flash, no shadowBlur)
    const glowAlpha = Math.sin(Math.min(1, p) * Math.PI) * 0.44;
    if (glowAlpha > 0.01) {
      const glowR = drawH * (0.42 + p * 0.24);
      const glowY = -drawH * 0.42 + easeKneel * 20;
      const g = ctx.createRadialGradient(0, glowY, 6, 0, glowY, glowR);
      g.addColorStop(0, `rgba(186, 230, 253, ${(glowAlpha * 1.1).toFixed(3)})`);
      g.addColorStop(0.45, `rgba(96, 165, 250, ${(glowAlpha * 0.72).toFixed(3)})`);
      g.addColorStop(1, 'rgba(37, 99, 235, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, glowY, glowR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ground shadow softening as the boss breaks apart
    ctx.fillStyle = `rgba(15, 10, 24, ${(0.52 * alpha).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 4, 52 * (1 + easeKneel * 0.1), 15, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = alpha;
    if (fx.facingLeft) ctx.scale(-1, 1);

    if (calm) {
      // Calm motion: settles gently down and fades out inside the steady soft blue glow
      ctx.translate(0, easeKneel * 14);
      ctx.scale(1, 1 - easeKneel * 0.1);
      ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
      ctx.restore();
      return;
    }

    // Drop to one knee transform
    ctx.translate(0, easeKneel * 24);
    ctx.scale(1 + easeKneel * 0.05, 1 - easeKneel * 0.15);
    ctx.rotate(easeKneel * 0.14);

    if (breakT <= 0.001) {
      ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
    } else {
      // Break apart into 3 clean armor segments (upper helm/shoulders, armored torso, lower greaves/cape)
      const pieces: Array<{
        clipY0: number;
        clipY1: number;
        dx: number;
        dy: number;
        rot: number;
      }> = [
        { clipY0: -drawH * 0.94, clipY1: -drawH * 0.56, dx: -16 * easeBreak, dy: -14 * easeBreak, rot: -0.22 * easeBreak },
        { clipY0: -drawH * 0.56, clipY1: -drawH * 0.24, dx: 18 * easeBreak, dy: 4 * easeBreak, rot: 0.18 * easeBreak },
        { clipY0: -drawH * 0.24, clipY1: drawH * 0.14, dx: -6 * easeBreak, dy: 14 * easeBreak, rot: -0.08 * easeBreak },
      ];
      for (const pc of pieces) {
        ctx.save();
        ctx.translate(pc.dx, pc.dy);
        ctx.rotate(pc.rot);
        ctx.beginPath();
        ctx.rect(-drawW * 0.58, pc.clipY0, drawW * 1.16, pc.clipY1 - pc.clipY0);
        ctx.clip();
        ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();
      }

      // Soft blue energy seams & dark-steel armor plates drifting outward
      const shards: Array<[number, number, number, string]> = [
        [-22, -drawH * 0.62, -0.7, '#475569'],
        [24, -drawH * 0.55, 0.85, '#b45309'],
        [-18, -drawH * 0.36, -0.5, '#581c87'],
        [20, -drawH * 0.3, 0.6, '#334155'],
        [0, -drawH * 0.48, 0.3, '#93c5fd'],
      ];
      for (const [sx, sy, rot, col] of shards) {
        ctx.save();
        ctx.translate(sx * (1 + easeBreak * 1.65), sy + easeBreak * 22);
        ctx.rotate(rot * (1 + breakT * 2.1));
        ctx.fillStyle = col;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.2;
        ctx.fillRect(-6, -3, 12, 6);
        ctx.strokeRect(-6, -3, 12, 6);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  // S-440 look: when the Vault Keeper falls, it fades to warm sand, breaks into falling sand, and settles over ~1s (no flash, no bright rings).
  private drawKeeperBreakup(
    ctx: CanvasRenderingContext2D,
    fx: { x: number; y: number; facingLeft: boolean; age: number; life: number }
  ) {
    const sprite = this.sprites?.sprites['vaultkeeper'];
    if (!sprite) return;
    const calm = this.isCalmMotion();
    const p = Math.max(0, Math.min(1, fx.age / Math.max(0.01, fx.life)));
    const drawH = 156;
    const drawW = drawH * (sprite.width / Math.max(1, sprite.height));
    const sandCanvas = this.getSandFormSprite(sprite.canvas);

    // Phase 1 (0..0.38): stone statue turns to warm sand and begins to settle. Phase 2 (0.38..1): crumbles into falling sand and fades out.
    const toSandT = Math.min(1, p / 0.36);
    const settleT = Math.max(0, (p - 0.24) / 0.76);
    const easeSettle = settleT * settleT;
    const bodyAlpha = Math.max(0, 1 - easeSettle);

    ctx.save();
    ctx.translate(fx.x, fx.y);

    // Soft ground shadow fading gently
    ctx.fillStyle = `rgba(15, 10, 24, ${(0.5 * bodyAlpha).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 4, 52 * (1 + easeSettle * 0.12), 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft settling sand drift mound at its feet (rises quietly as body crumbles, then fades out smoothly)
    const moundAlpha = Math.sin(Math.min(1, Math.max(0, (p - 0.18) / 0.82)) * Math.PI) * 0.48;
    if (moundAlpha > 0.01) {
      ctx.fillStyle = `rgba(218, 182, 126, ${moundAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 5, 42 + easeSettle * 26, 10 + easeSettle * 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(245, 225, 188, ${(moundAlpha * 0.65).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 3, 28 + easeSettle * 18, 6 + easeSettle * 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (fx.facingLeft) ctx.scale(-1, 1);

    if (calm) {
      // Calm motion: no falling grains or drift; fades smoothly into warm sand and fades out in place
      if (bodyAlpha > 0.005) {
        const sandAlpha = bodyAlpha * toSandT;
        const normAlpha = toSandT >= 0.995 ? 0 : Math.max(0, (bodyAlpha - sandAlpha) / Math.max(0.01, 1 - sandAlpha));
        if (normAlpha > 0.005) {
          ctx.globalAlpha = normAlpha;
          ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        }
        if (sandAlpha > 0.005) {
          ctx.globalAlpha = sandAlpha;
          ctx.drawImage(sandCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        }
      }
      ctx.restore();
      return;
    }

    // Normal motion: statue sinks slightly and crumbles from top to bottom into warm sand
    if (bodyAlpha > 0.005) {
      const tiers: Array<{ clipY0: number; clipY1: number; delay: number; drop: number; spreadX: number }> = [
        { clipY0: -drawH * 0.94, clipY1: -drawH * 0.58, delay: 0.0, drop: 38, spreadX: -8 },
        { clipY0: -drawH * 0.58, clipY1: -drawH * 0.24, delay: 0.12, drop: 26, spreadX: 9 },
        { clipY0: -drawH * 0.24, clipY1: drawH * 0.14, delay: 0.24, drop: 14, spreadX: -3 },
      ];
      for (const tier of tiers) {
        const localT = Math.max(0, Math.min(1, (p - tier.delay) / Math.max(0.1, 1 - tier.delay)));
        const localEase = localT * localT;
        const tAlpha = Math.max(0, 1 - localEase);
        if (tAlpha <= 0.005) continue;

        ctx.save();
        ctx.translate(tier.spreadX * localEase, tier.drop * localEase);
        ctx.beginPath();
        ctx.rect(-drawW * 0.58, tier.clipY0, drawW * 1.16, tier.clipY1 - tier.clipY0);
        ctx.clip();

        const sandAlpha = tAlpha * toSandT;
        const normAlpha = toSandT >= 0.995 ? 0 : Math.max(0, (tAlpha - sandAlpha) / Math.max(0.01, 1 - sandAlpha));
        if (normAlpha > 0.005) {
          ctx.globalAlpha = normAlpha;
          ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        }
        if (sandAlpha > 0.005) {
          ctx.globalAlpha = sandAlpha;
          ctx.drawImage(sandCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        }
        ctx.restore();
      }
    }

    // Eight falling sand grains drifting gently downward and settling (max 8, zero flash)
    const grains: Array<[number, number, number, number, number, string]> = [
      [-34, -drawH * 0.78, -14, 0.02, 2.8, '#f5e1bc'],
      [26, -drawH * 0.82, 16, 0.06, 2.5, '#e4c38c'],
      [-12, -drawH * 0.68, -8, 0.10, 3.0, '#cfa468'],
      [38, -drawH * 0.62, 18, 0.14, 2.4, '#f5e1bc'],
      [-42, -drawH * 0.50, -16, 0.08, 2.7, '#e4c38c'],
      [14, -drawH * 0.54, 10, 0.16, 2.9, '#cfa468'],
      [-20, -drawH * 0.36, -10, 0.20, 2.5, '#e4c38c'],
      [30, -drawH * 0.34, 14, 0.22, 2.3, '#f5e1bc'],
    ];
    for (const [gx0, gy0, driftX, delay, rad, col] of grains) {
      const gp = Math.max(0, Math.min(1, (p - delay) / Math.max(0.15, 0.92 - delay)));
      if (gp <= 0 || gp >= 1) continue;
      const gAlpha = Math.sin(gp * Math.PI) * 0.85;
      const gx = gx0 + driftX * gp;
      const gy = gy0 + (4 - gy0) * (gp * gp);
      ctx.globalAlpha = gAlpha;
      ctx.fillStyle = '#5c4427';
      ctx.beginPath();
      ctx.arc(gx, gy, rad + 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(gx, gy, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // S-455 look: Rift Wraith breaks up softly into violet mist over ~0.6s (no bright flash; calm motion fades gently in place).
  private drawWraithBreakup(
    ctx: CanvasRenderingContext2D,
    fx: { x: number; y: number; facingLeft: boolean; age: number; life: number; solidVis: number }
  ) {
    const sprite = this.sprites?.sprites['riftwraith'];
    if (!sprite) return;
    const calm = this.isCalmMotion();
    const p = Math.max(0, Math.min(1, fx.age / Math.max(0.01, fx.life)));
    const drawH = 98;
    const drawW = drawH * (sprite.width / Math.max(1, sprite.height));
    const bodyAlpha = Math.max(0, Math.pow(1 - p, 1.45)) * (0.86 + 0.14 * fx.solidVis);

    ctx.save();
    ctx.translate(fx.x, fx.y);

    // Ground shadow fading gently
    ctx.fillStyle = `rgba(36, 18, 66, ${(0.3 * (1 - p)).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 3, 24 * (1 - p * 0.25), 9 * (1 - p * 0.25), 0, 0, Math.PI * 2);
    ctx.fill();

    if (calm) {
      // Calm motion: still soft violet mist halo + sprite fading smoothly in place
      const mistA = Math.sin(p * Math.PI) * 0.26;
      if (mistA > 0.005) {
        ctx.fillStyle = `rgba(124, 58, 237, ${mistA.toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(0, -drawH * 0.48, 26, 32, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (bodyAlpha > 0.005) {
        ctx.save();
        ctx.translate(0, -5);
        if (fx.facingLeft) ctx.scale(-1, 1);
        ctx.globalAlpha = bodyAlpha;
        ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();
      }
      ctx.restore();
      return;
    }

    // Dissolving wraith body drifting gently upward as it breaks into mist
    if (bodyAlpha > 0.005) {
      ctx.save();
      ctx.translate(0, -10 - p * 12);
      if (fx.facingLeft) ctx.scale(-1, 1);
      ctx.scale(1 + p * 0.12, 1 + p * 0.06);
      ctx.globalAlpha = bodyAlpha * 0.85;
      ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
      ctx.restore();
    }

    // Seven soft violet mist puffs drifting gently apart and fading smoothly (no bright flash)
    const dir = fx.facingLeft ? 1 : -1;
    const puffs: Array<[number, number, number, number, number, string]> = [
      [-12 * dir, -drawH * 0.72, -16 * dir, -18, 13, '#6d28d9'],
      [8 * dir, -drawH * 0.64, 14 * dir, -22, 11, '#8b5cf6'],
      [-2 * dir, -drawH * 0.52, -8 * dir, -14, 15, '#4c1d95'],
      [14 * dir, -drawH * 0.44, 18 * dir, -12, 10, '#a78bfa'],
      [-16 * dir, -drawH * 0.36, -20 * dir, -8, 12, '#7c3aed'],
      [4 * dir, -drawH * 0.28, 10 * dir, -10, 11, '#5b21b6'],
      [-6 * dir, -drawH * 0.58, 4 * dir, -24, 9, '#c4b5fd'],
    ];
    for (const [x0, y0, dx, dy, r0, col] of puffs) {
      const fade = Math.sin(Math.min(1, p * 1.05) * Math.PI) * (1 - p * 0.35);
      if (fade <= 0.005) continue;
      const ease = 1 - Math.pow(1 - p, 2);
      const px = x0 + dx * ease;
      const py = y0 + dy * ease;
      const rad = r0 * (0.75 + ease * 0.65);
      ctx.globalAlpha = fade * 0.42;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(px, py, rad * 1.18, rad * 0.86, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // S-455 look: Void Hulk settles and crumbles softly over ~0.6s (no bright flash, no screen shake; calm motion fades gently in place).
  private drawHulkBreakup(
    ctx: CanvasRenderingContext2D,
    fx: { x: number; y: number; facingLeft: boolean; age: number; life: number }
  ) {
    const sprite = this.sprites?.sprites['voidhulk'];
    if (!sprite) return;
    const calm = this.isCalmMotion();
    const p = Math.max(0, Math.min(1, fx.age / Math.max(0.01, fx.life)));
    const drawH = 130;
    const drawW = drawH * (sprite.width / Math.max(1, sprite.height));
    const ease = p * p;
    const bodyAlpha = Math.max(0, 1 - ease);

    ctx.save();
    ctx.translate(fx.x, fx.y);

    // Wide heavy ground shadow widening slightly as the hulk settles, then fading out
    ctx.fillStyle = `rgba(15, 10, 24, ${(0.52 * bodyAlpha).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 4, 52 * (1 + ease * 0.14), 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft basalt rubble and ash mound settling at its feet (rises quietly, then fades out)
    const moundAlpha = Math.sin(Math.min(1, Math.max(0, (p - 0.12) / 0.88)) * Math.PI) * 0.46;
    if (moundAlpha > 0.01) {
      ctx.fillStyle = `rgba(54, 49, 58, ${moundAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 5, 38 + ease * 22, 9 + ease * 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(113, 106, 118, ${(moundAlpha * 0.6).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 3, 24 + ease * 14, 5 + ease * 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (fx.facingLeft) ctx.scale(-1, 1);

    if (calm) {
      if (bodyAlpha > 0.005) {
        ctx.globalAlpha = bodyAlpha;
        ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
      }
      ctx.restore();
      return;
    }

    // Three heavy volcanic-plate tiers settling downward and crumbling apart
    if (bodyAlpha > 0.005) {
      const tiers: Array<{ clipY0: number; clipY1: number; delay: number; drop: number; spreadX: number }> = [
        { clipY0: -drawH * 0.94, clipY1: -drawH * 0.54, delay: 0.0, drop: 28, spreadX: -7 },
        { clipY0: -drawH * 0.54, clipY1: -drawH * 0.22, delay: 0.1, drop: 18, spreadX: 8 },
        { clipY0: -drawH * 0.22, clipY1: drawH * 0.14, delay: 0.2, drop: 8, spreadX: -3 },
      ];
      for (const tier of tiers) {
        const localT = Math.max(0, Math.min(1, (p - tier.delay) / Math.max(0.1, 1 - tier.delay)));
        const localEase = localT * localT;
        const tAlpha = Math.max(0, 1 - localEase);
        if (tAlpha <= 0.005) continue;

        ctx.save();
        ctx.translate(tier.spreadX * localEase, tier.drop * localEase);
        ctx.beginPath();
        ctx.rect(-drawW * 0.58, tier.clipY0, drawW * 1.16, tier.clipY1 - tier.clipY0);
        ctx.clip();
        ctx.globalAlpha = tAlpha;
        ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();
      }
    }

    // Falling dark volcanic rock chips and two faint violet core specks settling to the ground
    const chips: Array<[number, number, number, number, number, string]> = [
      [-28, -drawH * 0.72, -16, 0.02, 4.0, '#27272a'],
      [22, -drawH * 0.76, 15, 0.05, 3.6, '#3f3f46'],
      [-8, -drawH * 0.62, -10, 0.08, 4.4, '#57534e'],
      [32, -drawH * 0.52, 18, 0.12, 3.4, '#27272a'],
      [-34, -drawH * 0.44, -14, 0.10, 3.8, '#52525b'],
      [12, -drawH * 0.42, 11, 0.16, 3.5, '#3f3f46'],
      [-18, -drawH * 0.30, -9, 0.18, 3.2, '#71717a'],
      [4, -drawH * 0.56, 6, 0.06, 2.5, '#7c3aed'],
      [-14, -drawH * 0.48, -6, 0.14, 2.2, '#8b5cf6'],
    ];
    for (const [cx0, cy0, driftX, delay, rad, col] of chips) {
      const cp = Math.max(0, Math.min(1, (p - delay) / Math.max(0.15, 0.94 - delay)));
      if (cp <= 0 || cp >= 1) continue;
      const cAlpha = Math.sin(cp * Math.PI) * 0.85;
      const cx = cx0 + driftX * cp;
      const cy = cy0 + (5 - cy0) * (cp * cp);
      ctx.globalAlpha = cAlpha;
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(cx, cy, rad + 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // S-472 look: Null Swarm comes apart softly into a few dark fading shards (no bright flash; calm motion fades gently in place).
  private drawNullSwarmBreakup(
    ctx: CanvasRenderingContext2D,
    fx: { x: number; y: number; facingLeft: boolean; age: number; life: number }
  ) {
    const sprite = this.sprites?.sprites['nullswarm'];
    if (!sprite) return;
    const calm = this.isCalmMotion();
    const p = Math.max(0, Math.min(1, fx.age / Math.max(0.01, fx.life)));
    const drawH = 52;
    const drawW = drawH * (sprite.width / Math.max(1, sprite.height));

    ctx.save();
    ctx.translate(fx.x, fx.y);

    // Ground shadow fading smoothly
    ctx.fillStyle = `rgba(18, 12, 34, ${(0.38 * (1 - p)).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 3, 18 * (1 - p * 0.2), 7.5 * (1 - p * 0.2), 0, 0, Math.PI * 2);
    ctx.fill();

    if (calm) {
      const bodyAlpha = Math.max(0, 1 - p);
      if (bodyAlpha > 0.005) {
        ctx.save();
        ctx.translate(0, -3);
        if (fx.facingLeft) ctx.scale(-1, 1);
        ctx.globalAlpha = bodyAlpha;
        ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();
      }
      ctx.restore();
      return;
    }

    // Main cloud body fades quickly as it separates into shards
    const cloudAlpha = Math.max(0, 1 - p * 2.1);
    if (cloudAlpha > 0.005) {
      ctx.save();
      ctx.translate(0, -3);
      if (fx.facingLeft) ctx.scale(-1, 1);
      ctx.scale(1 + p * 0.16, 1 + p * 0.08);
      ctx.globalAlpha = cloudAlpha * 0.85;
      ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
      ctx.restore();
    }

    // Seven small dark glass shards drifting gently apart and fading softly (no bright flash)
    const dir = fx.facingLeft ? -1 : 1;
    const shards: Array<[number, number, number, number, number, number, string, string]> = [
      [-10 * dir, -28, -16 * dir, -8, 4.4, 0.35, '#131020', '#6d28d9'],
      [8 * dir, -32, 16 * dir, -10, 4.0, -0.55, '#1e1b2e', '#94a3b8'],
      [14 * dir, -22, 22 * dir, -2, 3.8, 0.9, '#0f0d1a', '#7c3aed'],
      [-14 * dir, -18, -19 * dir, 4, 3.6, -0.8, '#1e1b2e', '#5b21b6'],
      [2 * dir, -25, 6 * dir, 9, 4.2, 1.3, '#131020', '#a78bfa'],
      [-5 * dir, -34, -8 * dir, -14, 3.2, -1.2, '#2e1065', '#cbd5e1'],
      [10 * dir, -15, 13 * dir, 10, 3.3, 0.65, '#181426', '#6d28d9'],
    ];
    const ease = 1 - Math.pow(1 - p, 2);
    const shardAlpha = Math.max(0, (1 - p) * Math.min(1, p * 5.5 + 0.35));
    if (shardAlpha > 0.005) {
      for (const [x0, y0, dx, dy, sz, rot0, fill, edge] of shards) {
        const sx = x0 + dx * ease;
        const sy = y0 + dy * ease + p * p * 9;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rot0 + ease * 0.9 * dir);
        ctx.globalAlpha = shardAlpha * 0.92;
        ctx.fillStyle = fill;
        ctx.strokeStyle = edge;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(sz, 0);
        ctx.lineTo(-sz * 0.65, -sz * 0.48);
        ctx.lineTo(-sz * 0.35, 0);
        ctx.lineTo(-sz * 0.65, sz * 0.48);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  // S-529 look (replaces S-526 look): the Heart of the Rift stops, raises its head, the crack opens from brow through chest and dims to nothing,
  // its front legs fold, and the whole beast comes apart like dark glass (mane first, then body) into large dull black shards sinking and fading
  // over ~1.8s. Calm and monumental: no flash, no white screen, no bright burst, no shake. Calm motion: fades cleanly in place.
  private drawHeartBreakup(ctx: CanvasRenderingContext2D, fx: { x: number; y: number; facingLeft: boolean; age: number; life: number }) {
    const sprite = this.sprites?.sprites['heartrift'];
    if (!sprite) return;
    const calm = this.isCalmMotion();
    const p = Math.max(0, Math.min(1, fx.age / Math.max(0.01, fx.life)));
    const drawH = 184;
    const drawW = drawH * (sprite.width / Math.max(1, sprite.height));
    const smooth = (a: number, b: number, x: number) => {
      const t = Math.max(0, Math.min(1, (x - a) / Math.max(0.001, b - a)));
      return t * t * (3 - 2 * t);
    };

    ctx.save();
    ctx.translate(fx.x, fx.y);

    // Heavy ground shadow softens and fades out with the beast
    const shadowAlpha = Math.max(0, 1 - smooth(0.45, 0.98, p));
    if (shadowAlpha > 0.005) {
      ctx.fillStyle = `rgba(12, 8, 20, ${(0.56 * shadowAlpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 3, 72 * (1 + p * 0.08), 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (fx.facingLeft) ctx.scale(-1, 1);

    if (calm) {
      const fadeOut = Math.max(0, 1 - p * p);
      if (fadeOut > 0.005) {
        ctx.globalAlpha = fadeOut;
        ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
      }
      ctx.restore();
      return;
    }

    // Phase 1 (0..0.24): stops and raises its head proudly
    const headRaise = smooth(0, 0.24, p);
    // Phase 2 (0.16..0.52): crack opens from brow down chest, light inside fades to nothing
    const crackOpen = smooth(0.16, 0.48, p);
    const crackDim = smooth(0.22, 0.54, p);
    // Phase 3 (0.34..0.64): front legs fold under heavy shoulders
    const legFold = smooth(0.34, 0.64, p);
    // Phase 4: comes apart like dark glass — mane first (0.40..0.78), then body (0.52..0.94)
    const maneBreak = smooth(0.4, 0.78, p);
    const bodyBreak = smooth(0.52, 0.94, p);

    const shoulderSink = legFold * 18 + bodyBreak * 14;
    const headLiftY = -headRaise * 7 + legFold * 10 + maneBreak * 14;
    const headPitch = -headRaise * 0.065 + legFold * 0.05;

    // S-534: measured brow and chest crack spines [x, y, leftRatio, rightRatio] (leftRatio + rightRatio <= 2.0)
    const browSpine: Array<[number, number, number, number]> = [
      [drawW * 0.244, -drawH * 0.686, 0, 0],
      [drawW * 0.251, -drawH * 0.660, 0.44, 0.30],
      [drawW * 0.264, -drawH * 0.638, 0.50, 0.78],
      [drawW * 0.266, -drawH * 0.616, 0.76, 0.54],
      [drawW * 0.276, -drawH * 0.596, 1.04, 0.86],
      [drawW * 0.287, -drawH * 0.580, 0.84, 1.08],
      [drawW * 0.293, -drawH * 0.562, 0, 0],
    ];
    const chestSpine: Array<[number, number, number, number]> = [
      [drawW * 0.258, -drawH * 0.437, 0, 0],
      [drawW * 0.250, -drawH * 0.410, 0.46, 0.32],
      [drawW * 0.253, -drawH * 0.382, 0.54, 0.84],
      [drawW * 0.247, -drawH * 0.356, 0.88, 0.60],
      [drawW * 0.255, -drawH * 0.334, 0.72, 1.04],
      [drawW * 0.244, -drawH * 0.308, 1.08, 0.92],
      [drawW * 0.242, -drawH * 0.282, 0.82, 1.06],
      [drawW * 0.223, -drawH * 0.254, 0.98, 0.72],
      [drawW * 0.207, -drawH * 0.226, 0.62, 0.84],
      [drawW * 0.198, -drawH * 0.198, 0.52, 0.36],
      [drawW * 0.178, -drawH * 0.175, 0, 0],
    ];
    const traceJaggedCrack = (spine: Array<[number, number, number, number]>, maxW: number, uniform = false) => {
      const halfW = maxW * 0.5;
      const n = spine.length;
      const lx: number[] = [];
      const ly: number[] = [];
      const rx: number[] = [];
      const ry: number[] = [];
      for (let i = 1; i < n - 1; i++) {
        const dx = spine[i + 1][0] - spine[i - 1][0];
        const dy = spine[i + 1][1] - spine[i - 1][1];
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const lr = uniform ? 1.05 : spine[i][2];
        const rr = uniform ? 0.95 : spine[i][3];
        lx.push(spine[i][0] + nx * halfW * lr);
        ly.push(spine[i][1] + ny * halfW * lr);
        rx.push(spine[i][0] - nx * halfW * rr);
        ry.push(spine[i][1] - ny * halfW * rr);
      }
      ctx.beginPath();
      ctx.moveTo(spine[0][0], spine[0][1]);
      for (let i = 0; i < lx.length; i++) ctx.lineTo(lx[i], ly[i]);
      ctx.lineTo(spine[n - 1][0], spine[n - 1][1]);
      for (let i = rx.length - 1; i >= 0; i--) ctx.lineTo(rx[i], ry[i]);
      ctx.closePath();
    };
    const dimPaintedCrack = (spine: Array<[number, number, number, number]>, corridorW: number, pieceAlpha: number) => {
      if (crackDim <= 0.01 || pieceAlpha <= 0.005) return;
      ctx.save();
      ctx.globalCompositeOperation = 'darken';
      ctx.globalAlpha = crackDim * pieceAlpha;
      ctx.fillStyle = '#221c2e';
      traceJaggedCrack(spine, corridorW, true);
      ctx.fill();
      ctx.restore();
    };

    // 1) Tail & hindquarters (breaks with the body)
    const bodyAlpha = Math.max(0, 1 - bodyBreak);
    if (bodyAlpha > 0.005) {
      ctx.save();
      ctx.globalAlpha = bodyAlpha;
      ctx.translate(-crackOpen * 3.5 - bodyBreak * 8, shoulderSink * 0.55 + bodyBreak * 12);
      ctx.rotate(-bodyBreak * 0.08);
      ctx.beginPath();
      ctx.rect(-drawW * 0.56, -drawH * 0.52, drawW * 0.6, drawH * 0.68);
      ctx.clip();
      ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
      ctx.restore();
    }

    // 2) Front legs folding under the chest
    if (bodyAlpha > 0.005) {
      ctx.save();
      ctx.globalAlpha = bodyAlpha;
      ctx.translate(drawW * 0.14 + crackOpen * 3, -drawH * 0.28 + legFold * 15 + bodyBreak * 10);
      ctx.rotate(-legFold * 0.15);
      ctx.scale(1 + legFold * 0.06, Math.max(0.45, 1 - legFold * 0.36));
      ctx.translate(-drawW * 0.14, drawH * 0.28);
      ctx.beginPath();
      ctx.rect(-drawW * 0.06, -drawH * 0.34, drawW * 0.62, drawH * 0.48);
      ctx.clip();
      ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
      dimPaintedCrack(chestSpine, 20, bodyAlpha);
      ctx.restore();
    }

    // 3) Chest & shoulders parting subtly along the opening crack
    if (bodyAlpha > 0.005) {
      // S-534: single backing piece behind the two parting chest halves so no map ground shows through
      ctx.save();
      ctx.globalAlpha = bodyAlpha;
      ctx.translate(0, shoulderSink + bodyBreak * 12);
      ctx.beginPath();
      ctx.rect(-drawW * 0.08, -drawH * 0.52, drawW * 0.63, drawH * 0.3);
      ctx.clip();
      ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
      dimPaintedCrack(chestSpine, 20, bodyAlpha);
      ctx.restore();

      for (const side of [-1, 1] as const) {
        ctx.save();
        ctx.globalAlpha = bodyAlpha;
        ctx.translate(side * (crackOpen * 4.5 + bodyBreak * 10), shoulderSink + bodyBreak * 12);
        ctx.rotate(side * (crackOpen * 0.03 + bodyBreak * 0.11));
        ctx.beginPath();
        if (side < 0) {
          ctx.rect(-drawW * 0.08, -drawH * 0.52, drawW * 0.27, drawH * 0.3);
        } else {
          ctx.rect(drawW * 0.19, -drawH * 0.52, drawW * 0.36, drawH * 0.3);
        }
        ctx.clip();
        ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        dimPaintedCrack(chestSpine, 20, bodyAlpha);
        ctx.restore();
      }
    }

    // 4) Sunburst mane (breaks apart FIRST like dark glass, fanning slightly outward then sinking)
    const maneAlpha = Math.max(0, 1 - maneBreak);
    if (maneAlpha > 0.005) {
      const manePieces: Array<{ x0: number; y0: number; w: number; h: number; dx: number; dy: number; rot: number }> = [
        { x0: -drawW * 0.46, y0: -drawH * 0.96, w: drawW * 0.42, h: drawH * 0.5, dx: -16, dy: 14, rot: -0.18 },
        { x0: -drawW * 0.04, y0: -drawH * 0.98, w: drawW * 0.32, h: drawH * 0.56, dx: -3, dy: 10, rot: -0.06 },
        { x0: drawW * 0.28, y0: -drawH * 0.96, w: drawW * 0.28, h: drawH * 0.54, dx: 15, dy: 15, rot: 0.17 },
      ];
      for (const mp of manePieces) {
        ctx.save();
        ctx.globalAlpha = maneAlpha;
        ctx.translate(mp.dx * maneBreak * maneBreak, headLiftY + mp.dy * maneBreak * maneBreak);
        ctx.rotate(headPitch + mp.rot * maneBreak);
        ctx.beginPath();
        ctx.rect(mp.x0, mp.y0, mp.w, mp.h);
        ctx.clip();
        ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();
      }
    }

    // 5) Head & horns raised high, breaking after the mane
    const headBreak = smooth(0.48, 0.86, p);
    const headAlpha = Math.max(0, 1 - headBreak);
    if (headAlpha > 0.005) {
      ctx.save();
      ctx.globalAlpha = headAlpha;
      ctx.translate(drawW * 0.22, -drawH * 0.56 + headLiftY + headBreak * 16);
      ctx.rotate(headPitch + headBreak * 0.1);
      ctx.translate(-drawW * 0.22, drawH * 0.56);
      ctx.beginPath();
      ctx.rect(drawW * 0.04, -drawH * 0.84, drawW * 0.36, drawH * 0.42);
      ctx.clip();
      ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
      dimPaintedCrack(browSpine, 15, headAlpha);
      ctx.restore();
    }

    // 6) S-534: jagged opening dark tear on brow and chest (sharp corners, pointed ends, <= 7px wide at chest),
    // locked to the head and chest pieces and fading out with headAlpha and bodyAlpha.
    if (crackOpen > 0.02) {
      const tearVis = Math.min(1, crackOpen * 1.25) * (0.45 + 0.55 * crackDim);
      const glowLeft = Math.max(0, (1 - crackDim) * Math.min(1, crackOpen * 1.6));

      // Brow jagged tear (moves and fades with the head)
      if (headAlpha > 0.005) {
        ctx.save();
        ctx.translate(drawW * 0.22, -drawH * 0.56 + headLiftY + headBreak * 16);
        ctx.rotate(headPitch + headBreak * 0.1);
        ctx.translate(-drawW * 0.22, drawH * 0.56);
        ctx.globalAlpha = tearVis * headAlpha;
        ctx.fillStyle = '#0d0a14';
        traceJaggedCrack(browSpine, 1.3 + crackOpen * 3.5);
        ctx.fill();
        if (glowLeft > 0.01) {
          ctx.globalAlpha = glowLeft * 0.58 * headAlpha;
          ctx.fillStyle = '#c4b5fd';
          traceJaggedCrack(browSpine, (0.8 + crackOpen * 1.5) * (1 - crackDim * 0.6));
          ctx.fill();
        }
        ctx.restore();
      }

      // Chest jagged tear (moves and fades with the chest piece carrying the painted crack, <= 7px wide)
      if (bodyAlpha > 0.005) {
        ctx.save();
        ctx.translate(crackOpen * 4.5 + bodyBreak * 10, shoulderSink + bodyBreak * 12);
        ctx.rotate(crackOpen * 0.03 + bodyBreak * 0.11);
        ctx.globalAlpha = tearVis * bodyAlpha;
        ctx.fillStyle = '#0d0a14';
        traceJaggedCrack(chestSpine, 1.6 + crackOpen * 5.4);
        ctx.fill();
        if (glowLeft > 0.01) {
          ctx.globalAlpha = glowLeft * 0.58 * bodyAlpha;
          ctx.fillStyle = '#c4b5fd';
          traceJaggedCrack(chestSpine, (1.0 + crackOpen * 2.1) * (1 - crackDim * 0.6));
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // 7) Large dull black glass shards sinking and fading: mane blades first (0.38..0.52), then body plates (0.52..0.68). Zero bright flash.
    const shards: Array<[number, number, number, number, number, number, number, string, string]> = [
      // Mane shards (long, sharp dull obsidian blades peeling first)
      [-drawW * 0.28, -drawH * 0.74, -26, 0.36, 17, 5.2, -0.7, '#14111c', '#3d3450'],
      [-drawW * 0.12, -drawH * 0.84, -14, 0.39, 19, 5.6, -0.35, '#1b1626', '#4a3f62'],
      [drawW * 0.06, -drawH * 0.86, 4, 0.41, 18, 5.0, 0.15, '#13101a', '#3b334d'],
      [drawW * 0.26, -drawH * 0.82, 20, 0.43, 17, 5.4, 0.52, '#1d1828', '#463c5c'],
      [-drawW * 0.34, -drawH * 0.58, -28, 0.45, 16, 5.0, -1.05, '#161220', '#3f3652'],
      [drawW * 0.34, -drawH * 0.64, 26, 0.47, 15, 4.8, 0.88, '#1a1524', '#483e5d'],
      [drawW * 0.14, -drawH * 0.70, 12, 0.49, 14, 5.8, 0.3, '#120f19', '#383049'],
      // Heavy body & chest crystal shards (breaking second, sinking heavily to the basalt)
      [drawW * 0.18, -drawH * 0.46, 16, 0.52, 16, 9.5, 0.4, '#15121d', '#3a324b'],
      [drawW * 0.02, -drawH * 0.44, -8, 0.55, 17, 10.2, -0.25, '#191523', '#443a59'],
      [-drawW * 0.14, -drawH * 0.38, -20, 0.58, 16, 9.2, -0.6, '#120f1a', '#373047'],
      [drawW * 0.24, -drawH * 0.30, 22, 0.60, 14, 8.2, 0.72, '#1b1726', '#433956'],
      [-drawW * 0.04, -drawH * 0.26, -6, 0.62, 15, 8.8, -0.15, '#14111c', '#3b324c'],
      [-drawW * 0.28, -drawH * 0.32, -24, 0.64, 14, 7.2, -0.82, '#181422', '#423955'],
      [drawW * 0.10, -drawH * 0.22, 10, 0.66, 13, 7.8, 0.48, '#110e18', '#362f46'],
    ];
    for (const [sx0, sy0, driftX, delay, len, wid, rot0, fill, facet] of shards) {
      const sp = Math.max(0, Math.min(1, (p - delay) / Math.max(0.18, 1 - delay)));
      if (sp <= 0 || sp >= 1) continue;
      const sAlpha = Math.min(1, sp * 3.5) * Math.max(0, 1 - sp * sp);
      const sx = sx0 + driftX * sp;
      const startY = sy0 + shoulderSink * 0.4;
      const sy = startY + (6 - startY) * (sp * sp);
      const rot = rot0 + (driftX >= 0 ? 1 : -1) * sp * 0.7;

      ctx.save();
      ctx.globalAlpha = sAlpha * 0.92;
      ctx.translate(sx, sy);
      ctx.rotate(rot);
      ctx.fillStyle = fill;
      ctx.strokeStyle = '#07050c';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -len * 0.55);
      ctx.lineTo(wid * 0.55, -len * 0.08);
      ctx.lineTo(wid * 0.32, len * 0.5);
      ctx.lineTo(-wid * 0.48, len * 0.36);
      ctx.lineTo(-wid * 0.52, -len * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle dull obsidian facet edge (never bright)
      ctx.fillStyle = facet;
      ctx.globalAlpha = sAlpha * 0.45;
      ctx.beginPath();
      ctx.moveTo(0, -len * 0.48);
      ctx.lineTo(wid * 0.44, -len * 0.08);
      ctx.lineTo(0, len * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  // S-529 look: thin pale violet line of light running from the Heart to each side rift when it calls for help, fading once in 0.5s.
  private drawHeartCallLines(ctx: CanvasRenderingContext2D) {
    if (this.heartCallLines.length === 0) return;
    const calm = this.isCalmMotion();
    ctx.save();
    ctx.lineCap = 'round';
    for (const ln of this.heartCallLines) {
      const t = Math.max(0, Math.min(1, ln.age / Math.max(0.01, ln.life)));
      const fade = Math.max(0, 1 - t * t);
      const reach = calm ? 1 : Math.min(1, t / 0.34);
      const ex = ln.sx + (ln.tx - ln.sx) * reach;
      const ey = ln.sy + (ln.ty - ln.sy) * reach;
      // Soft outer pale-violet stroke (no shadowBlur, no blink)
      ctx.globalAlpha = fade * 0.38;
      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth = 5.2;
      ctx.beginPath();
      ctx.moveTo(ln.sx, ln.sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Thin crisp pale-violet-white inner thread
      ctx.globalAlpha = fade * 0.88;
      ctx.strokeStyle = '#ede9fe';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(ln.sx, ln.sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    ctx.restore();
  }

  // S-472 / S-529 look: Mirror Knight sinks to one knee and its mirrored plates crumble softly; Rift Champion sinks to one knee, leans on its
  // upright staff, and its dark violet plates come apart into a few dull pieces that fade over ~0.7s (calm motion fades gently in place).
  private drawMirrorKnightBreakup(
    ctx: CanvasRenderingContext2D,
    fx: { x: number; y: number; facingLeft: boolean; age: number; life: number; champion?: boolean }
  ) {
    const sprite = this.sprites?.sprites[fx.champion ? 'riftchampion' : 'mirrorknight']; // S-526
    if (!sprite) return;
    const calm = this.isCalmMotion();
    const p = Math.max(0, Math.min(1, fx.age / Math.max(0.01, fx.life)));
    const drawH = fx.champion ? 112 : 102;
    const drawW = drawH * (sprite.width / Math.max(1, sprite.height));
    const fadeOut = Math.max(0, 1 - p * p);

    ctx.save();
    ctx.translate(fx.x, fx.y);

    // Ground shadow widens slightly as the fighter sinks to one knee, then fades softly
    ctx.fillStyle = `rgba(15, 10, 24, ${(0.52 * fadeOut).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 3, (fx.champion ? 28 : 26) * (1 + p * 0.16), 10, 0, 0, Math.PI * 2);
    ctx.fill();

    if (fx.facingLeft) ctx.scale(-1, 1);

    if (calm) {
      if (fadeOut > 0.005) {
        ctx.globalAlpha = fadeOut;
        ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
      }
      ctx.restore();
      return;
    }

    if (fx.champion) {
      // S-529 look: Rift Champion sinks to one knee, leans forward onto its planted staff, and its dark plates come apart into a few dull pieces (~0.7s).
      const kneel = Math.min(1, p / 0.44);
      const kneelEase = kneel * (2 - kneel);
      const sinkY = kneelEase * 19;
      const leanAng = kneelEase * 0.14;
      const squashY = 1 - kneelEase * 0.13;

      // Planted upright staff stays grounded while the champion leans onto it, fading softly with the body
      const staffFade = Math.max(0, 1 - Math.max(0, (p - 0.36) / 0.64) ** 2);
      if (staffFade > 0.005) {
        ctx.save();
        ctx.translate(drawW * 0.26, 0);
        ctx.rotate(kneelEase * 0.05);
        ctx.translate(-drawW * 0.26, 0);
        ctx.beginPath();
        ctx.moveTo(drawW * 0.37, -drawH * 0.94);
        ctx.lineTo(drawW * 0.54, -drawH * 0.94);
        ctx.lineTo(drawW * 0.36, -drawH * 0.04);
        ctx.lineTo(drawW * 0.21, -drawH * 0.04);
        ctx.closePath();
        ctx.clip();
        ctx.globalAlpha = staffFade;
        ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();
      }

      // Armored torso, crowned helm, and round shield sink to one knee and come apart into quiet tiers
      if (fadeOut > 0.005) {
        const tiers: Array<{ clipY0: number; clipY1: number; delay: number; drop: number; spreadX: number; tilt: number }> = [
          { clipY0: -drawH * 0.94, clipY1: -drawH * 0.58, delay: 0.28, drop: 20, spreadX: 5, tilt: 0.09 },
          { clipY0: -drawH * 0.58, clipY1: -drawH * 0.24, delay: 0.36, drop: 14, spreadX: -6, tilt: -0.06 },
          { clipY0: -drawH * 0.24, clipY1: drawH * 0.14, delay: 0.44, drop: 6, spreadX: 2, tilt: 0.03 },
        ];
        for (const tier of tiers) {
          const localT = Math.max(0, Math.min(1, (p - tier.delay) / Math.max(0.14, 1 - tier.delay)));
          const localEase = localT * localT;
          const tAlpha = Math.max(0, 1 - localEase);
          if (tAlpha <= 0.005) continue;

          ctx.save();
          ctx.translate(kneelEase * 5 + tier.spreadX * localEase, sinkY + tier.drop * localEase);
          ctx.rotate(leanAng + tier.tilt * localEase);
          ctx.scale(1 + kneelEase * 0.03, squashY);
          ctx.beginPath();
          ctx.rect(-drawW * 0.56, tier.clipY0, drawW * 0.88, tier.clipY1 - tier.clipY0);
          ctx.clip();
          ctx.globalAlpha = tAlpha;
          ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
          ctx.restore();
        }
      }

      // Six dull dark-violet armor pieces settling quietly to the rock (no bright flash or mirror gleam)
      const dullPlates: Array<[number, number, number, number, number, number, string, string]> = [
        [-10, -drawH * 0.66, -10, 0.26, 5.2, 0.35, '#2b223b', '#4e4266'],
        [8, -drawH * 0.60, 11, 0.30, 5.0, -0.45, '#332847', '#564970'],
        [-20, -drawH * 0.42, -14, 0.34, 5.8, -0.25, '#261e34', '#4a3f60'],
        [4, -drawH * 0.46, 9, 0.36, 4.8, 0.6, '#1f192b', '#443a58'],
        [-8, -drawH * 0.30, -8, 0.40, 4.5, -0.5, '#2c233d', '#504468'],
        [10, -drawH * 0.26, 8, 0.44, 4.2, 0.4, '#241c32', '#473c5c'],
      ];
      for (const [px0, py0, driftX, delay, sz, rot0, fill, edge] of dullPlates) {
        const cp = Math.max(0, Math.min(1, (p - delay) / Math.max(0.18, 0.98 - delay)));
        if (cp <= 0 || cp >= 1) continue;
        const cAlpha = Math.sin(cp * Math.PI) * 0.82;
        const cx = px0 + driftX * cp;
        const cy = py0 + sinkY * 0.55 + (5 - (py0 + sinkY * 0.55)) * (cp * cp);
        ctx.save();
        ctx.globalAlpha = cAlpha;
        ctx.translate(cx, cy);
        ctx.rotate(rot0 + (driftX >= 0 ? 1 : -1) * cp * 0.95);
        ctx.fillStyle = fill;
        ctx.strokeStyle = '#0e0b16';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(-sz, -sz * 0.48);
        ctx.lineTo(sz * 0.85, -sz * 0.62);
        ctx.lineTo(sz * 0.62, sz * 0.56);
        ctx.lineTo(-sz * 0.72, sz * 0.48);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = edge;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-sz * 0.65, -sz * 0.3);
        ctx.lineTo(sz * 0.55, -sz * 0.38);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
      return;
    }

    // Phase 1: sink cleanly onto one knee (0..0.42), then Phase 2: plates separate and crumble downward softly
    const kneel = Math.min(1, p / 0.42);
    const kneelEase = kneel * (2 - kneel);
    const sinkY = kneelEase * 17;
    const leanAng = kneelEase * 0.11;
    const squashY = 1 - kneelEase * 0.13;

    if (fadeOut > 0.005) {
      const tiers: Array<{ clipY0: number; clipY1: number; delay: number; drop: number; spreadX: number; tilt: number }> = [
        { clipY0: -drawH * 0.94, clipY1: -drawH * 0.56, delay: 0.24, drop: 24, spreadX: 6, tilt: 0.1 },
        { clipY0: -drawH * 0.56, clipY1: -drawH * 0.24, delay: 0.32, drop: 15, spreadX: -6, tilt: -0.07 },
        { clipY0: -drawH * 0.24, clipY1: drawH * 0.14, delay: 0.40, drop: 6, spreadX: 2, tilt: 0.03 },
      ];
      for (const tier of tiers) {
        const localT = Math.max(0, Math.min(1, (p - tier.delay) / Math.max(0.12, 1 - tier.delay)));
        const localEase = localT * localT;
        const tAlpha = Math.max(0, 1 - localEase);
        if (tAlpha <= 0.005) continue;

        ctx.save();
        ctx.translate(tier.spreadX * localEase, sinkY + tier.drop * localEase);
        ctx.rotate(leanAng + tier.tilt * localEase);
        ctx.scale(1 + kneelEase * 0.04, squashY);
        ctx.beginPath();
        ctx.rect(-drawW * 0.56, tier.clipY0, drawW * 1.12, tier.clipY1 - tier.clipY0);
        ctx.clip();
        ctx.globalAlpha = tAlpha;
        ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();
      }
    }

    // Eight small mirrored-plate and dark-violet armor fragments crumbling softly to the ground (no bright flash)
    const plates: Array<[number, number, number, number, number, number, string, string]> = [
      [-12, -drawH * 0.68, -12, 0.22, 4.6, 0.4, '#64748b', '#cbd5e1'],
      [14, -drawH * 0.62, 14, 0.26, 5.0, -0.5, '#94a3b8', '#e2e8f0'],
      [18, -drawH * 0.44, 16, 0.30, 5.4, 0.25, '#475569', '#c4b5fd'],
      [-16, -drawH * 0.48, -14, 0.32, 4.2, -0.7, '#2e1065', '#a78bfa'],
      [4, -drawH * 0.52, 8, 0.28, 4.4, 0.9, '#64748b', '#e2e8f0'],
      [-6, -drawH * 0.34, -9, 0.36, 4.0, -0.35, '#1e1b2e', '#94a3b8'],
      [11, -drawH * 0.28, 12, 0.40, 3.8, 0.6, '#475569', '#cbd5e1'],
      [-2, -drawH * 0.72, 4, 0.24, 3.4, -0.8, '#6d28d9', '#ddd6fe'],
    ];
    for (const [px0, py0, driftX, delay, sz, rot0, fill, sheen] of plates) {
      const cp = Math.max(0, Math.min(1, (p - delay) / Math.max(0.16, 0.96 - delay)));
      if (cp <= 0 || cp >= 1) continue;
      const cAlpha = Math.sin(cp * Math.PI) * 0.86;
      const cx = px0 + driftX * cp;
      const cy = py0 + sinkY * 0.55 + (5 - (py0 + sinkY * 0.55)) * (cp * cp);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot0 + cp * 1.4);
      ctx.globalAlpha = cAlpha;
      ctx.fillStyle = fill;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-sz, -sz * 0.55);
      ctx.lineTo(sz * 0.9, -sz * 0.4);
      ctx.lineTo(sz * 0.7, sz * 0.6);
      ctx.lineTo(-sz * 0.8, sz * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = sheen;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-sz * 0.55, -sz * 0.25);
      ctx.lineTo(sz * 0.45, -sz * 0.15);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  // S-486 look: Rift Hydra's pale seams part, its body sinks and fades over ~0.5s behind the three Null Swarm (no bright burst; calm motion fades gently in place).
  private drawRiftHydraBreakup(
    ctx: CanvasRenderingContext2D,
    fx: { x: number; y: number; facingLeft: boolean; age: number; life: number }
  ) {
    const sprite = this.sprites?.sprites['rifthydra'];
    if (!sprite) return;
    const calm = this.isCalmMotion();
    const p = Math.max(0, Math.min(1, fx.age / Math.max(0.01, fx.life)));
    const drawH = 116;
    const drawW = drawH * (sprite.width / Math.max(1, sprite.height));
    const fadeOut = Math.max(0, 1 - Math.pow(p, 1.45));

    ctx.save();
    ctx.translate(fx.x, fx.y);

    // Ground shadow fades smoothly
    ctx.fillStyle = `rgba(15, 10, 26, ${(0.44 * fadeOut).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 4, 42 * (1 + p * 0.12), 14 * (1 - p * 0.15), 0, 0, Math.PI * 2);
    ctx.fill();

    if (fx.facingLeft) ctx.scale(-1, 1);

    if (calm) {
      if (fadeOut > 0.005) {
        ctx.globalAlpha = fadeOut * 0.85;
        ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
      }
      ctx.restore();
      return;
    }

    const ease = 1 - Math.pow(1 - p, 2);
    const sinkY = ease * 14;
    const partSpread = ease * 11;

    // Three parting vertical-seam strips (left tail/hind, middle torso/neck, right chest/front necks)
    const strips: Array<{ x0: number; x1: number; dx: number; dy: number; tilt: number }> = [
      { x0: -drawW * 0.54, x1: -drawW * 0.05, dx: -partSpread, dy: sinkY * 0.85, tilt: -0.05 * ease },
      { x0: -drawW * 0.05, x1: drawW * 0.19, dx: 0, dy: sinkY * 1.1, tilt: 0 },
      { x0: drawW * 0.19, x1: drawW * 0.54, dx: partSpread, dy: sinkY * 0.92, tilt: 0.055 * ease },
    ];

    if (fadeOut > 0.005) {
      for (const st of strips) {
        ctx.save();
        ctx.translate(st.dx, st.dy);
        ctx.rotate(st.tilt);
        ctx.scale(1, 1 - ease * 0.12);
        ctx.beginPath();
        ctx.rect(st.x0, -drawH * 0.94, st.x1 - st.x0, drawH * 1.1);
        ctx.clip();
        ctx.globalAlpha = fadeOut * 0.88;
        ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();
      }
    }

    // Soft pale blue-white seam lines briefly visible where the body parts (no bright burst or flash)
    const seamAlpha = Math.sin(p * Math.PI) * 0.52;
    if (seamAlpha > 0.01) {
      ctx.save();
      ctx.lineCap = 'round';
      for (const sx of [-drawW * 0.05, drawW * 0.19]) {
        ctx.strokeStyle = `rgba(147, 197, 253, ${(seamAlpha * 0.55).toFixed(3)})`;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(sx, -drawH * 0.72 + sinkY * 0.6);
        ctx.lineTo(sx, -drawH * 0.22 + sinkY * 0.85);
        ctx.stroke();

        ctx.strokeStyle = `rgba(224, 242, 254, ${seamAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sx, -drawH * 0.72 + sinkY * 0.6);
        ctx.lineTo(sx, -drawH * 0.22 + sinkY * 0.85);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  // S-486 look: Shade Lord's cape folds inward and it fades softly into dark smoke over ~0.6s (no bright burst; calm motion fades gently in place).
  private drawShadeLordBreakup(
    ctx: CanvasRenderingContext2D,
    fx: { x: number; y: number; facingLeft: boolean; age: number; life: number; alpha: number }
  ) {
    const sprite = this.sprites?.sprites['shadelord'];
    if (!sprite) return;
    const calm = this.isCalmMotion();
    const p = Math.max(0, Math.min(1, fx.age / Math.max(0.01, fx.life)));
    const drawH = 108;
    const drawW = drawH * (sprite.width / Math.max(1, sprite.height));
    const visBase = Math.max(0.35, Math.min(1, fx.alpha || 1));
    const fadeOut = Math.max(0, 1 - Math.pow(p, 1.55));

    ctx.save();
    ctx.translate(fx.x, fx.y);

    // Ground shadow narrows and fades softly
    ctx.fillStyle = `rgba(12, 10, 22, ${(0.48 * visBase * fadeOut).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 3, 28 * (1 - p * 0.24), 10 * (1 - p * 0.2), 0, 0, Math.PI * 2);
    ctx.fill();

    if (fx.facingLeft) ctx.scale(-1, 1);

    if (calm) {
      if (fadeOut > 0.005) {
        ctx.globalAlpha = visBase * fadeOut;
        ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
      }
      ctx.restore();
      return;
    }

    const ease = 1 - Math.pow(1 - p, 2);
    const sinkY = ease * 8;
    const bodyAlpha = visBase * Math.max(0, 1 - p * 1.45);

    if (bodyAlpha > 0.005) {
      // Back trailing cape folds smoothly inward around the figure
      const seamX = -drawW * 0.04;
      const shoulderY = -drawH * 0.66;
      const capeScaleX = Math.max(0.24, 1 - ease * 0.76);
      const capeFoldRot = -ease * 0.22;

      ctx.save();
      ctx.translate(seamX, shoulderY + sinkY);
      ctx.rotate(capeFoldRot);
      ctx.scale(capeScaleX, 1 - ease * 0.06);
      ctx.translate(-seamX, -shoulderY);
      ctx.beginPath();
      ctx.rect(-drawW * 0.56, shoulderY, seamX + drawW * 0.6, drawH * 0.8);
      ctx.clip();
      ctx.globalAlpha = bodyAlpha;
      ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
      ctx.restore();

      // Upright armored body & shield settle slightly as they dissolve into dark smoke
      ctx.save();
      ctx.translate(0, sinkY);
      ctx.beginPath();
      ctx.moveTo(-drawW * 0.56, -drawH * 0.95);
      ctx.lineTo(drawW * 0.56, -drawH * 0.95);
      ctx.lineTo(drawW * 0.56, drawH * 0.16);
      ctx.lineTo(seamX, drawH * 0.16);
      ctx.lineTo(seamX, shoulderY);
      ctx.lineTo(-drawW * 0.56, shoulderY);
      ctx.closePath();
      ctx.clip();
      ctx.globalAlpha = bodyAlpha;
      ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
      ctx.restore();
    }

    // Eight soft dark-shadow smoke puffs drifting gently upward and fading over ~0.6s (strictly dark smoke, no bright flash)
    const puffs: Array<[number, number, number, number, number, string]> = [
      [-14, -drawH * 0.34, -8, -16, 12, '#0f172a'],
      [-6, -drawH * 0.54, -4, -22, 13, '#1e1b4b'],
      [8, -drawH * 0.48, 6, -20, 12, '#0f172a'],
      [14, -drawH * 0.3, 10, -14, 11, '#1e1b4b'],
      [-10, -drawH * 0.68, -5, -26, 10, '#2e1065'],
      [4, -drawH * 0.72, 4, -25, 11, '#0f172a'],
      [0, -drawH * 0.24, 2, -12, 13, '#181426'],
      [-2, -drawH * 0.44, -2, -18, 14, '#1e1b4b'],
    ];
    const smokeAlpha = Math.sin(p * Math.PI) * 0.68 * visBase;
    if (smokeAlpha > 0.008) {
      ctx.save();
      for (const [px0, py0, dx, dy, rad0, fill] of puffs) {
        const cx = px0 + dx * ease;
        const cy = py0 + dy * ease;
        const rad = rad0 * (0.75 + ease * 0.65);
        ctx.globalAlpha = smokeAlpha;
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  // S-508 look: fallen Gloom Moth folds its legs inward and fades to quiet grey dust over ~0.5s (no bright burst; calm motion fades gently in place).
  private drawGloomMothBreakup(
    ctx: CanvasRenderingContext2D,
    fx: { x: number; y: number; facingLeft: boolean; age: number; life: number }
  ) {
    const sprite = this.sprites?.sprites['gloommoth'];
    if (!sprite) return;
    const calm = this.isCalmMotion();
    const p = Math.max(0, Math.min(1, fx.age / Math.max(0.01, fx.life)));
    const drawH = 72;
    const drawW = drawH * (sprite.width / Math.max(1, sprite.height));
    const fadeOut = Math.max(0, 1 - Math.pow(p, 1.5));

    ctx.save();
    ctx.translate(fx.x, fx.y);

    // Soft ground shadow fades quietly
    ctx.fillStyle = `rgba(18, 20, 28, ${(0.42 * fadeOut).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 3, 26 * (1 - p * 0.2), 9 * (1 - p * 0.2), 0, 0, Math.PI * 2);
    ctx.fill();

    if (fx.facingLeft) ctx.scale(-1, 1);

    if (calm) {
      if (fadeOut > 0.005) {
        ctx.globalAlpha = fadeOut;
        ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
      }
      ctx.restore();
      return;
    }

    const ease = 1 - Math.pow(1 - p, 2);
    const settleY = ease * 5.5;
    const bodyAlpha = Math.max(0, 1 - p * 1.55);

    if (bodyAlpha > 0.005) {
      const legSeamY = -drawH * 0.24;

      // Legs tuck inward and upward beneath the body as it settles
      ctx.save();
      ctx.translate(0, legSeamY + settleY);
      ctx.scale(1 - ease * 0.44, Math.max(0.14, 1 - ease * 0.86));
      ctx.translate(0, -legSeamY);
      ctx.beginPath();
      ctx.rect(-drawW * 0.54, legSeamY, drawW * 1.08, drawH * 0.4);
      ctx.clip();
      ctx.globalAlpha = bodyAlpha;
      ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
      ctx.restore();

      // Folded wings & body lower softly into the dust
      ctx.save();
      ctx.translate(0, settleY);
      ctx.beginPath();
      ctx.rect(-drawW * 0.54, -drawH * 0.96, drawW * 1.08, drawH * 0.74);
      ctx.clip();
      ctx.globalAlpha = bodyAlpha;
      ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
      ctx.restore();
    }

    // Quiet matte grey dust motes settling and fading over ~0.5s (no bright burst)
    const dust: Array<[number, number, number, number, number, string]> = [
      [-14, -drawH * 0.36, -9, 6, 4.6, '#64748b'],
      [-5, -drawH * 0.5, -4, -3, 5.4, '#94a3b8'],
      [6, -drawH * 0.44, 7, 2, 5.0, '#64748b'],
      [15, -drawH * 0.32, 11, 7, 4.2, '#475569'],
      [-10, -drawH * 0.22, -6, 8, 4.8, '#94a3b8'],
      [2, -drawH * 0.28, 3, 6, 5.8, '#64748b'],
      [10, -drawH * 0.54, 6, -4, 3.8, '#cbd5e1'],
    ];
    const dustAlpha = Math.sin(p * Math.PI) * 0.66;
    if (dustAlpha > 0.008) {
      ctx.save();
      for (const [px0, py0, dx, dy, rad0, fill] of dust) {
        const cx = px0 + dx * ease;
        const cy = py0 + dy * ease;
        const rad = rad0 * (0.72 + ease * 0.55);
        ctx.globalAlpha = dustAlpha;
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  // S-508 look: fallen Prism Drake glides gently down and its glass plates part into a few dull glass pieces that fade over ~0.6s (no bright burst; calm motion fades gently in place).
  private drawPrismDrakeBreakup(
    ctx: CanvasRenderingContext2D,
    fx: { x: number; y: number; facingLeft: boolean; age: number; life: number }
  ) {
    const sprite = this.sprites?.sprites['prismdrake'];
    if (!sprite) return;
    const calm = this.isCalmMotion();
    const p = Math.max(0, Math.min(1, fx.age / Math.max(0.01, fx.life)));
    const drawH = 80;
    const drawW = drawH * (sprite.width / Math.max(1, sprite.height));
    const fadeOut = Math.max(0, 1 - Math.pow(p, 1.55));

    ctx.save();
    ctx.translate(fx.x, fx.y);

    // Ground shadow narrows and fades quietly below
    ctx.fillStyle = `rgba(35, 18, 60, ${(0.28 * fadeOut).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(0, 3, 26 * (1 - p * 0.25), 9.5 * (1 - p * 0.22), 0, 0, Math.PI * 2);
    ctx.fill();

    if (fx.facingLeft) ctx.scale(-1, 1);

    if (calm) {
      if (fadeOut > 0.005) {
        ctx.globalAlpha = fadeOut;
        ctx.drawImage(sprite.canvas, -drawW * 0.5, -26 - drawH * 0.9, drawW, drawH);
      }
      ctx.restore();
      return;
    }

    const ease = 1 - Math.pow(1 - p, 2);
    const glideX = ease * 15;
    const glideY = -26 + ease * 21;
    const bodyAlpha = Math.max(0, 1 - p * 1.55);

    if (bodyAlpha > 0.005) {
      ctx.save();
      ctx.translate(glideX, glideY);
      ctx.rotate(ease * 0.14);
      ctx.globalAlpha = bodyAlpha;
      ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
      ctx.restore();
    }

    // Seven dull glass plate pieces parting from wings & spine and fading downward over ~0.6s (no bright burst)
    const shards: Array<[number, number, number, number, number, number, number, string]> = [
      [-16, -drawH * 0.64, -14, 18, 6.2, 3.0, -0.42, '#94a3b8'],
      [-6, -drawH * 0.52, -7, 22, 5.4, 2.8, 0.35, '#cbd5e1'],
      [8, -drawH * 0.58, 10, 16, 5.8, 2.6, 0.52, '#64748b'],
      [18, -drawH * 0.48, 18, 20, 4.8, 2.4, -0.36, '#94a3b8'],
      [-10, -drawH * 0.36, -12, 24, 5.2, 2.5, 0.48, '#64748b'],
      [4, -drawH * 0.34, 8, 25, 5.6, 2.7, -0.5, '#94a3b8'],
      [14, -drawH * 0.28, 15, 22, 4.4, 2.2, 0.38, '#cbd5e1'],
    ];
    const shardAlpha = Math.sin(p * Math.PI) * 0.72;
    if (shardAlpha > 0.008) {
      ctx.save();
      ctx.translate(glideX * 0.55, glideY);
      for (const [sx0, sy0, dx, dy, w, h, rotRate, fill] of shards) {
        const sx = sx0 + dx * ease;
        const sy = sy0 + dy * ease;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rotRate * ease);
        ctx.globalAlpha = shardAlpha;
        ctx.fillStyle = fill;
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-w, 0);
        ctx.lineTo(-w * 0.15, -h);
        ctx.lineTo(w, -h * 0.2);
        ctx.lineTo(w * 0.2, h);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  private drawCreatureSprite(ctx: CanvasRenderingContext2D, cr: CreatureRuntime, hopFrac = 0) {
    const cfg = CREATURES[cr.type];
    const key: SpriteKey = cr.type;
    const sprite = this.sprites?.sprites[key];

    const dropRem = (cr.airshipDropT || 0) > 0 ? Math.min(1, (cr.airshipDropT || 0) / 0.4) : 0;
    if (dropRem > 0.55) return;

    ctx.save();
    if (dropRem > 0) {
      ctx.globalAlpha *= 1 - dropRem / 0.55;
    }
    const visOff = this.getCreatureVisualOffset(cr);
    const drawX = cr.x + visOff.ox;
    const drawY = cr.y + visOff.oy;
    ctx.translate(drawX, drawY);
    if (visOff.launchScale !== 1) {
      ctx.scale(visOff.launchScale, visOff.launchScale);
    }
    // S-134 / S-320 look: Hidden (camo) creatures outside every Lens/Radar ring are drawn faint.
    // Cloud Ray fades in smoothly over ~0.3s on Normal and up, and is plainly visible on Easy.
    if (CREATURES[cr.type].phase) {
      // S-423 look (replaces S-420 look): sand is a little see-through; solid fades smoothly to plain and full via solidVis.
      const sv = Math.max(0, Math.min(1, cr.solidVis || 0));
      // S-455 look (was S-452 look): the Rift Wraith is dark, so it stays clearly visible on both grey volcanic rock and pale stone roads.
      const seeThrough = cr.type === 'riftwraith' ? 0.86 : 0.64;
      ctx.globalAlpha = seeThrough + (1 - seeThrough) * sv;
    } else if (cr.type === 'cloudray' || cr.type === 'glyphwisp' || cr.type === 'shadowtwin' || cr.type === 'shadelord') {
      if (!(CREATURES[cr.type].camoEasyVisible && this.difficulty === 'easy')) {
        ctx.globalAlpha = cr.camoVisAlpha ?? (this.canTarget(cr) ? 1 : 0.35);
      }
    } else if (!this.canTarget(cr)) {
      ctx.globalAlpha = 0.35;
    } else if (CREATURES[cr.type].camoEasyVisible && this.difficulty === 'easy') {
      // S-204 look: AI Studio may restyle. On Easy a Pirate Wraith shimmers (faint, still shootable).
      ctx.globalAlpha = 0.62 + 0.18 * Math.sin(cr.animPhase * 1.7);
    }
    // S-440 look (was S-437 look): the Vault Keeper cross-fades cleanly to a warm, slightly see-through sand form at sprite draw time.

    const facingLeft = cr.vx < -0.05;
    const isFrozen = cr.freezeTimer > 0;
    const isSlowed = cr.slowTimer > 0;

    const shadowR =
      cr.type === 'ashtitan' || cr.type === 'overlord' || cr.type === 'vaultkeeper'
        ? 52
        : cr.type === 'heartrift'
        ? 72
        : cr.type === 'voidhulk'
        ? 52
        : cr.type === 'rifthydra'
        ? 44
        : cr.type === 'shadelord'
        ? 28
        : cr.type === 'thornking' || cr.type === 'ironwarden'
        ? 46
        : cr.type === 'rockcharger'
        ? 38
        : cr.type === 'brute' || cr.type === 'shellback'
        ? 36
        : cr.type === 'cragtroll'
        ? 35
        : cr.type === 'shieldbearer'
        ? 34
        : cr.type === 'weaver' || cr.type === 'wyvern' || cr.type === 'fireelemental'
        ? 28
        : cr.type === 'galewraith' || cr.type === 'rimehound' || cr.type === 'emberhound'
        ? 26
        : cr.type === 'shrieker'
        ? 26
        : cr.type === 'bramble'
        ? 31
        : cr.type === 'splitter'
        ? 30
        : cr.type === 'thornback'
        ? 28
        : cr.type === 'skyglider'
        ? 24
        : cr.type === 'jettrooper'
        ? 22
        : cr.type === 'riotmech'
        ? 32
        : cr.type === 'stormmech'
        ? 34
        : cr.type === 'airship'
        ? 42
        : cr.type === 'gunship' || cr.type === 'vaultguardian' || cr.type === 'runegolem' || cr.type === 'gildedbeetle'
        ? 34
        : cr.type === 'vaultdrake' || cr.type === 'prismdrake'
        ? 26
        : cr.type === 'crystalspider' || cr.type === 'gloommoth'
        ? 28
        : cr.type === 'sandwraith' || cr.type === 'riftwraith' || cr.type === 'shadowtwin'
        ? 24
        : cr.type === 'glyphwisp'
        ? 15
        : cr.type === 'nullswarm'
        ? 18
        : cr.type === 'mirrorknight' || cr.type === 'riftchampion'
        ? 26
        : cr.type === 'tombswarm'
        ? 15
        : cr.type === 'gundrone'
        ? 20
        : cr.type === 'cloudray'
        ? 25
        : cr.type === 'hoverbot'
        ? 19
        : cr.type === 'cinderimp'
        ? 22
        : 20;

    // Boss arcane/molten aura ring beneath feet
    const calmLocomotion = this.isCalmMotion();
    if (cr.type === 'ashtitan') {
      // S-281 look: heavy molten glow under the Ashfall Titan's feet (steady in calm motion, no flashing)
      const heat = calmLocomotion ? 0.78 : 0.72 + 0.16 * Math.sin(this.clock * 2.2);
      ctx.save();
      ctx.scale(1, 0.38);
      const glowR = shadowR + 22;
      const g = ctx.createRadialGradient(0, 8, shadowR * 0.15, 0, 8, glowR);
      g.addColorStop(0, `rgba(254, 240, 138, ${(0.52 * heat).toFixed(2)})`);
      g.addColorStop(0.45, `rgba(249, 115, 22, ${(0.58 * heat).toFixed(2)})`);
      g.addColorStop(0.78, `rgba(185, 28, 28, ${(0.32 * heat).toFixed(2)})`);
      g.addColorStop(1, 'rgba(124, 45, 18, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 8, glowR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = `rgba(251, 146, 60, ${(0.72 * heat).toFixed(2)})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 4, shadowR + 9, 19, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (cr.type === 'vaultkeeper') {
      // S-440 look: thin, soft, steady gold shell ring at the Vault Keeper's feet, sized to the new picture (steady in calm motion, no flash).
      const shRem = !calmLocomotion ? Math.max(0, Math.min(1, (cr.shieldShimmerTimer || 0) / 0.3)) : 0;
      const brighten = shRem > 0 ? Math.sin((1 - shRem) * Math.PI) : 0;
      const ringRx = shadowR + 4;
      const ringRy = 16;
      ctx.strokeStyle = `rgba(217, 165, 52, ${(0.22 + brighten * 0.14).toFixed(3)})`;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.ellipse(0, 4, ringRx, ringRy, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(252, 211, 77, ${(0.76 + brighten * 0.16).toFixed(3)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 4, ringRx, ringRy, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (cfg.isBoss) {
      const pulse = calmLocomotion ? 0.75 : 0.65 + 0.35 * Math.sin(this.clock * 4);
      ctx.strokeStyle =
        cr.type === 'ironwarden'
          ? `rgba(251, 146, 60, ${pulse.toFixed(2)})`
          : cr.type === 'overlord'
          ? 'rgba(147, 197, 253, 0.8)' // S-362: a steady pale blue ring
          : cr.type === 'heartrift'
          ? 'rgba(196, 181, 253, 0.8)' // S-526: a steady pale violet ring
          : `rgba(192, 132, 252, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 4, shadowR + 10, 18, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Gale Wraith active Wind Dash cyan slipstream ring
    if (cr.type === 'galewraith' && cr.dashTimer > 0) {
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.85)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 2, shadowR + 9, 14, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Forge Weaver / Iron Aegis golden shield ring on buffed allies
    if (cr.shieldTimer > 0 && cr.armorShredTimer <= 0) {
      const spulse = 0.55 + 0.3 * Math.sin(this.clock * 6 + cr.animPhase);
      ctx.strokeStyle = `rgba(251, 191, 36, ${spulse.toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 2, shadowR + 6, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Ground contact shadow
    ctx.fillStyle =
      cr.type === 'bat' || cr.type === 'shrieker' || cr.type === 'wyvern' || cr.type === 'skyglider' || cr.type === 'jettrooper' || cr.type === 'cloudray' || cr.type === 'airship' || cr.type === 'gundrone' || cr.type === 'gunship' || cr.type === 'vaultdrake' || cr.type === 'prismdrake'
        ? 'rgba(35, 18, 60, 0.28)'
        : cr.type === 'smokephantom'
        ? 'rgba(30, 41, 59, 0.30)'
        : cr.type === 'sandwraith'
        ? 'rgba(38, 30, 22, 0.30)'
        : cr.type === 'riftwraith'
        ? 'rgba(36, 18, 66, 0.34)'
        : cr.type === 'nullswarm'
        ? 'rgba(18, 12, 34, 0.48)'
        : cr.type === 'ashtitan'
        ? 'rgba(28, 12, 8, 0.62)'
        : cr.type === 'fireelemental'
        ? 'rgba(154, 52, 18, 0.42)'
        : cr.type === 'obsidianknight' || cr.type === 'mirrorknight' || cr.type === 'rockcharger' || cr.type === 'riotmech' || cr.type === 'stormmech' || cr.type === 'overlord' || cr.type === 'vaultkeeper' || cr.type === 'heartrift' || cr.type === 'riftchampion' || cr.type === 'vaultguardian' || cr.type === 'voidhulk' || cr.type === 'rifthydra' || cr.type === 'shadelord' || cr.type === 'runegolem' || cr.type === 'gildedbeetle'
        ? 'rgba(15, 10, 24, 0.56)'
        : cr.type === 'emberhound'
        ? 'rgba(28, 14, 10, 0.42)'
        : cr.type === 'lavadrake'
        ? 'rgba(28, 16, 12, 0.34)'
        : cr.type === 'galewraith' || cr.type === 'rimehound' || cr.type === 'hoverbot'
        ? 'rgba(14, 116, 144, 0.35)'
        : cr.type === 'wisp'
        ? 'rgba(107, 33, 168, 0.4)'
        : cr.type === 'cinderimp' || cr.type === 'ironwarden' || cr.type === 'cinderswarm'
        ? 'rgba(124, 45, 18, 0.48)'
        : 'rgba(12, 22, 16, 0.48)';
    // S-285 (look only): a smaller road shadow stays under a leaping creature (also shown without hop in Reduced Motion).
    const hopShadowScale = hopFrac > 0 ? 1 - 0.42 * hopFrac : 1;
    ctx.beginPath();
    ctx.ellipse(
      0,
      3,
      shadowR * hopShadowScale,
      (cfg.isBoss ? 15 : cr.type === 'hoverbot' ? 7.5 : 10) * hopShadowScale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // S-294 look: soft blue hover glow on the road beneath Hover Bot (steady in calm motion, no flashing)
    if (cr.type === 'hoverbot') {
      const hGlow = calmLocomotion ? 0.56 : 0.52 + 0.1 * Math.sin(this.clock * 3.4 + cr.animPhase);
      ctx.save();
      ctx.scale(1, 0.42);
      const hg = ctx.createRadialGradient(0, 5, 3, 0, 5, shadowR + 14);
      hg.addColorStop(0, `rgba(186, 230, 253, ${(0.56 * hGlow).toFixed(2)})`);
      hg.addColorStop(0.5, `rgba(56, 189, 248, ${(0.42 * hGlow).toFixed(2)})`);
      hg.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(0, 5, shadowR + 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // S-281 look: soft warm ember glow under Fire Elemental's feet
    if (cr.type === 'fireelemental') {
      const fHeat = calmLocomotion ? 0.55 : 0.5 + 0.14 * Math.sin(this.clock * 5.2 + cr.animPhase);
      ctx.save();
      ctx.scale(1, 0.42);
      const fg = ctx.createRadialGradient(0, 6, 4, 0, 6, shadowR + 12);
      fg.addColorStop(0, `rgba(254, 240, 138, ${(0.5 * fHeat).toFixed(2)})`);
      fg.addColorStop(0.55, `rgba(249, 115, 22, ${(0.42 * fHeat).toFixed(2)})`);
      fg.addColorStop(1, 'rgba(234, 88, 12, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(0, 6, shadowR + 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Soft violet (or red-hot ember) glow on the ground under a crystal-weighed creature
    if (cr.foamTimer > 0) {
      const isHot = cr.foamBurnDps > 0 && cr.foamAge >= 2.0;
      ctx.save();
      ctx.globalAlpha = 0.35;
      const glowR = shadowR * 1.35;
      ctx.scale(1, (cfg.isBoss ? 18 : 13) / Math.max(1, glowR));
      const gGlow = ctx.createRadialGradient(0, 4, glowR * 0.12, 0, 4, glowR);
      gGlow.addColorStop(0, isHot ? '#f97316' : '#a78bfa');
      gGlow.addColorStop(0.6, isHot ? 'rgba(249, 115, 22, 0.55)' : 'rgba(139, 92, 246, 0.55)');
      gGlow.addColorStop(1, isHot ? 'rgba(249, 115, 22, 0)' : 'rgba(139, 92, 246, 0)');
      ctx.fillStyle = gGlow;
      ctx.beginPath();
      ctx.arc(0, 4, glowR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Animated locomotion by archetype
    const bobY = isFrozen
      ? cr.type === 'bat' || cr.type === 'shrieker' || cr.type === 'wyvern' || cr.type === 'lavadrake' || cr.type === 'skyglider' || cr.type === 'jettrooper' || cr.type === 'cloudray' || cr.type === 'airship' || cr.type === 'gundrone' || cr.type === 'gunship' || cr.type === 'vaultdrake' || cr.type === 'prismdrake'
        ? cr.type === 'airship'
          ? -28
          : -22
        : cr.type === 'weaver' || cr.type === 'galewraith' || cr.type === 'hoverbot'
        ? -14
        : cr.type === 'smokephantom'
        ? -9
        : cr.type === 'sandwraith'
        ? calmLocomotion
          ? 0
          : -7
        : cr.type === 'riftwraith'
        ? calmLocomotion
          ? -5
          : -10
        : cr.type === 'nullswarm'
        ? -3
        : 0
      : cr.type === 'airship'
      ? calmLocomotion
        ? -28
        : -28 + Math.sin(cr.animPhase * 0.42) * 3.4
      : cr.type === 'gunship'
      ? calmLocomotion
        ? -26
        : -26 + Math.sin(this.clock * 2.8 + cr.animPhase * 0.5) * 3.2
      : cr.type === 'vaultdrake'
      ? calmLocomotion
        ? -26
        : -26 + Math.sin(this.clock * 4.4 + cr.animPhase * 0.7 - 0.6) * 4.2
      : cr.type === 'prismdrake'
      ? calmLocomotion
        ? -26
        : -26 + Math.sin(this.clock * 2.5 + cr.animPhase * 0.6) * 2.6
      : cr.type === 'overlord'
      ? calmLocomotion
        ? 0
        : -Math.pow(Math.abs(Math.sin(cr.animPhase * 0.42)), 0.72) * 3.4
      : cr.type === 'vaultkeeper'
      ? calmLocomotion
        ? 0
        : 2.6 - Math.pow(Math.abs(Math.sin(cr.animPhase * 0.3)), 0.56) * 3.8
      : cr.type === 'gundrone'
      ? calmLocomotion
        ? -25
        : -25 + Math.sin(cr.animPhase * 1.6) * 2.2
      : cr.type === 'hoverbot'
      ? calmLocomotion
        ? -14
        : -15 + Math.sin(cr.animPhase * 1.15) * 4.2
      : cr.type === 'skyglider'
      ? calmLocomotion
        ? -26
        : -26 + Math.sin(cr.animPhase * 0.45) * 1.6
      : cr.type === 'cloudray'
      ? calmLocomotion
        ? -26
        : -26 + Math.sin(cr.animPhase * 0.55) * 2.2
      : cr.type === 'jettrooper'
      ? calmLocomotion
        ? -26
        : -26 + Math.sin(cr.animPhase * 0.95) * 2.4
      : cr.type === 'riotmech' || cr.type === 'stormmech'
      ? calmLocomotion
        ? 0
        : -Math.abs(Math.sin(cr.animPhase * 0.62)) * 3.5
      : cr.type === 'ashtitan'
      ? calmLocomotion
        ? 0
        : (cr.slamT || 0) > 0
        ? Math.sin(((0.48 - (cr.slamT || 0)) / 0.48) * Math.PI) * 9
        : -Math.abs(Math.sin(cr.animPhase * 0.55)) * 4.2
      : cr.type === 'fireelemental'
      ? calmLocomotion
        ? 0
        : -Math.abs(Math.sin(cr.animPhase * 1.15)) * 5.2
      : cr.type === 'lavadrake'
      ? calmLocomotion
        ? -24
        : -26 + Math.sin(cr.animPhase * 1.15) * 6.5
      : cr.type === 'cinderswarm'
      ? calmLocomotion
        ? 0
        : -Math.abs(Math.sin(cr.animPhase * 1.65)) * 3.5
      : cr.type === 'tombswarm'
      ? calmLocomotion
        ? 0
        : -Math.abs(Math.sin(cr.animPhase * (cr.scuttleRate || 1) * 2.35 + (cr.scuttleOffset || 0))) * 2.1
      : cr.type === 'smokephantom'
      ? calmLocomotion
        ? -9
        : -10 + Math.sin(cr.animPhase * 1.05) * 4.5
      : cr.type === 'obsidianknight'
      ? calmLocomotion
        ? 0
        : -Math.abs(Math.sin(cr.animPhase * 0.6)) * 3.2
      : cr.type === 'mirrorknight'
      ? calmLocomotion
        ? 0
        : 1.2 - Math.pow(Math.abs(Math.sin(cr.animPhase * 0.44)), 0.55) * 2.2
      : cr.type === 'riftchampion'
      ? calmLocomotion
        ? 0
        : 1.6 - Math.pow(Math.abs(Math.sin(cr.animPhase * 0.42)), 0.58) * 2.6
      : cr.type === 'shadelord'
      ? calmLocomotion
        ? 0
        : 0.8 - Math.abs(Math.sin(cr.animPhase * 0.42)) * 1.6
      : cr.type === 'glyphwisp'
      ? calmLocomotion
        ? -9
        : -9 + Math.sin(cr.animPhase * 0.48) * 3.0
      : cr.type === 'nullswarm'
      ? calmLocomotion
        ? -3
        : -3 + Math.sin(cr.animPhase * 1.7) * 1.4
      : cr.type === 'crystalspider'
      ? calmLocomotion
        ? 0
        : 1.5 - Math.abs(Math.sin(cr.animPhase * 2.2)) * 1.35
      : cr.type === 'gloommoth'
      ? calmLocomotion
        ? 0
        : 1.6 - Math.abs(Math.sin(cr.animPhase * (cr.scuttleRate || 1) * 2.4 + (cr.scuttleOffset || 0))) * 1.05
      : cr.type === 'sandwraith'
      ? calmLocomotion
        ? 0
        : -7 + Math.sin(cr.animPhase * 0.36) * 2.8
      : cr.type === 'riftwraith'
      ? calmLocomotion
        ? -5
        : -10 + Math.sin(cr.animPhase * 0.32) * 3.4
      : cr.type === 'shadowtwin'
      ? calmLocomotion
        ? 0
        : 2.5 - Math.abs(Math.sin(cr.animPhase * 2.05)) * 2.4
      : cr.type === 'gildedbeetle'
      ? calmLocomotion
        ? 0
        : 2.4 - Math.pow(Math.abs(Math.sin(cr.animPhase * 0.46)), 0.62) * 3.4
      : cr.type === 'runegolem'
      ? calmLocomotion
        ? 0
        : 3.0 - Math.pow(Math.abs(Math.sin(cr.animPhase * 0.34)), 0.55) * 4.4
      : cr.type === 'vaultguardian'
      ? calmLocomotion
        ? 0
        : 2.2 - Math.pow(Math.abs(Math.sin(cr.animPhase * 0.42)), 0.65) * 3.8
      : cr.type === 'voidhulk'
      ? calmLocomotion
        ? 0
        : 4.2 - Math.pow(Math.abs(Math.sin(cr.animPhase * 0.34)), 0.52) * 5.8
      : cr.type === 'heartrift'
      ? calmLocomotion
        ? 0
        : 3.4 * Math.pow(Math.max(0, Math.cos(cr.animPhase * 0.48)), 2) - Math.abs(Math.sin(cr.animPhase * 0.24)) * 2.6
      : cr.type === 'rifthydra'
      ? calmLocomotion
        ? 0
        : 3.6 - Math.pow(Math.abs(Math.sin(cr.animPhase * 0.3)), 0.52) * 4.8
      : cr.type === 'rockcharger'
      ? calmLocomotion
        ? 0
        : (cr.chargeT || 0) > 0
        ? -Math.abs(Math.sin(cr.animPhase * 1.45)) * 4.5
        : -Math.abs(Math.sin(cr.animPhase * 0.65)) * 3.0
      : cr.type === 'emberhound'
      ? calmLocomotion
        ? 0
        : -Math.abs(Math.sin(cr.animPhase * 1.35)) * 6.5
      : cr.type === 'bat'
      ? -26 + Math.sin(cr.animPhase * 1.7) * 7
      : cr.type === 'shrieker'
      ? -28 + Math.sin(cr.animPhase * 1.35) * 8
      : cr.type === 'wyvern'
      ? -28 + Math.sin(cr.animPhase * 1.3) * 8
      : cr.type === 'galewraith'
      ? -14 + Math.sin(cr.animPhase * 1.4) * 6
      : cr.type === 'weaver'
      ? -12 + Math.sin(cr.animPhase * 1.15) * 5
      : cr.type === 'wisp'
      ? -12 + Math.sin(cr.animPhase) * 6
      : cr.type === 'cinderimp'
      ? -Math.abs(Math.sin(cr.animPhase)) * 9
      : cr.type === 'rimehound'
      ? -Math.abs(Math.sin(cr.animPhase * 1.15)) * 8
      : cr.type === 'splitter'
      ? -4 + Math.sin(cr.animPhase * 1.1) * 4
      : cr.type === 'thornking' || cr.type === 'ironwarden'
      ? -Math.abs(Math.sin(cr.animPhase * 0.65)) * 5
      : cr.type === 'shellback'
      ? -Math.abs(Math.sin(cr.animPhase * 0.6)) * 3.5
      : cr.type === 'brute' || cr.type === 'shieldbearer' || cr.type === 'cragtroll'
      ? -Math.abs(Math.sin(cr.animPhase * 0.72)) * 5
      : -Math.abs(Math.sin(cr.animPhase)) * 7;

    const tilt = isFrozen
      ? 0
      : cr.type === 'airship'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * 0.35) * 0.025
      : cr.type === 'gunship'
      ? calmLocomotion
        ? 0
        : Math.sin(this.clock * 2.2 + cr.animPhase * 0.4) * 0.024
      : cr.type === 'vaultdrake'
      ? calmLocomotion
        ? 0
        : Math.sin(this.clock * 4.4 + cr.animPhase * 0.7) * 0.038
      : cr.type === 'prismdrake'
      ? calmLocomotion
        ? 0
        : (cr.glideTilt || 0) * 0.55 + Math.sin(this.clock * 2.5 + cr.animPhase * 0.6) * 0.016
      : cr.type === 'overlord'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * 0.42) * 0.028
      : cr.type === 'vaultkeeper'
      ? calmLocomotion
        ? 0
        : (facingLeft ? -0.024 : 0.024) + Math.sin(cr.animPhase * 0.3) * 0.026
      : cr.type === 'gundrone'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * 1.1) * 0.035
      : cr.type === 'skyglider'
      ? calmLocomotion
        ? 0
        : cr.glideTilt || 0
      : cr.type === 'cloudray'
      ? calmLocomotion
        ? 0
        : (cr.glideTilt || 0) * 0.9
      : cr.type === 'jettrooper'
      ? calmLocomotion
        ? 0
        : (cr.glideTilt || 0) * 0.85
      : cr.type === 'riotmech' || cr.type === 'stormmech'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * 0.62) * 0.025
      : cr.type === 'hoverbot'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * 0.65) * 0.03
      : cr.type === 'ashtitan'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * 0.55) * 0.03
      : cr.type === 'fireelemental'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * 1.15) * 0.055
      : cr.type === 'lavadrake'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * 0.85) * 0.06
      : cr.type === 'cinderswarm'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * 1.65) * 0.06
      : cr.type === 'tombswarm'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * (cr.scuttleRate || 1) * 2.35 + (cr.scuttleOffset || 0)) * 0.085
      : cr.type === 'smokephantom'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * 0.7) * 0.05
      : cr.type === 'obsidianknight'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * 0.6) * 0.03
      : cr.type === 'mirrorknight'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * 0.44) * 0.011
      : cr.type === 'riftchampion'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * 0.42) * 0.014
      : cr.type === 'shadelord'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * 0.42) * 0.008
      : cr.type === 'glyphwisp'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * 0.42) * 0.035
      : cr.type === 'nullswarm'
      ? calmLocomotion
        ? 0
        : (facingLeft ? -0.045 : 0.045) + Math.sin(cr.animPhase * 1.5) * 0.024
      : cr.type === 'crystalspider'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * 2.2) * 0.032
      : cr.type === 'gloommoth'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * (cr.scuttleRate || 1) * 2.4 + (cr.scuttleOffset || 0)) * 0.022
      : cr.type === 'sandwraith'
      ? calmLocomotion
        ? 0
        : (facingLeft ? -0.045 : 0.045) + Math.sin(cr.animPhase * 0.28) * 0.028
      : cr.type === 'riftwraith'
      ? calmLocomotion
        ? 0
        : (facingLeft ? -0.075 : 0.075) + Math.sin(cr.animPhase * 0.24) * 0.036
      : cr.type === 'shadowtwin'
      ? calmLocomotion
        ? 0
        : (facingLeft ? -0.085 : 0.085) + Math.sin(cr.animPhase * 2.05) * 0.032
      : cr.type === 'gildedbeetle'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * 0.46) * 0.024
      : cr.type === 'runegolem'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * 0.34) * 0.032
      : cr.type === 'vaultguardian'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * 0.42) * 0.034
      : cr.type === 'voidhulk'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * 0.34) * 0.036
      : cr.type === 'heartrift'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * 0.24) * 0.022
      : cr.type === 'rifthydra'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * 0.3) * 0.026
      : cr.type === 'rockcharger'
      ? calmLocomotion
        ? 0
        : (cr.chargeT || 0) > 0
        ? (facingLeft ? -0.09 : 0.09) + Math.sin(cr.animPhase * 1.45) * 0.04
        : Math.sin(cr.animPhase * 0.65) * 0.035
      : cr.type === 'emberhound'
      ? calmLocomotion
        ? 0
        : Math.sin(cr.animPhase * 1.35) * 0.075
      : cr.type === 'galewraith' && cr.dashTimer > 0
      ? (facingLeft ? -0.18 : 0.18)
      : cr.type === 'bat' || cr.type === 'shrieker' || cr.type === 'wyvern'
      ? Math.sin(cr.animPhase * 0.9) * 0.09
      : cr.type === 'wisp' || cr.type === 'weaver' || cr.type === 'galewraith'
      ? Math.sin(cr.animPhase * 0.6) * 0.06
      : cr.type === 'cinderimp'
      ? Math.sin(cr.animPhase) * 0.11
      : cr.type === 'thornking' ||
        cr.type === 'ironwarden' ||
        cr.type === 'shieldbearer' ||
        cr.type === 'cragtroll' ||
        cr.type === 'shellback'
      ? Math.sin(cr.animPhase * 0.65) * 0.04
      : Math.sin(cr.animPhase) * 0.07;

    const drawH =
      cr.type === 'frostwyrm' || cr.type === 'leviathan'
        ? 144
        : cr.type === 'ashtitan' || cr.type === 'overlord'
        ? 150
        : cr.type === 'vaultkeeper'
        ? 156
        : cr.type === 'heartrift'
        ? 184
        : cr.type === 'riftchampion'
        ? 112
        : cr.type === 'gunship'
        ? 82
        : cr.type === 'vaultdrake' || cr.type === 'prismdrake'
        ? 80
        : cr.type === 'fireelemental'
        ? 92
        : cr.type === 'ironwarden'
        ? 136
        : cr.type === 'thornking'
        ? 124
        : cr.type === 'brute'
        ? 98
        : cr.type === 'cragtroll'
        ? 96
        : cr.type === 'shieldbearer'
        ? 90
        : cr.type === 'weaver' || cr.type === 'wyvern'
        ? 88
        : cr.type === 'shellback'
        ? 86
        : cr.type === 'splitter'
        ? 84
        : cr.type === 'shrieker' || cr.type === 'galewraith'
        ? 82
        : cr.type === 'bramble'
        ? 80
        : cr.type === 'thornback'
        ? 74
        : cr.type === 'rimehound'
        ? 72
        : cr.type === 'bat'
        ? 66
        : cr.type === 'cinderimp' || cr.type === 'ashimp'
        ? 64
        : cr.type === 'obsidianknight' || cr.type === 'vaultguardian' || cr.type === 'mirrorknight'
        ? 102
        : cr.type === 'runegolem'
        ? 106
        : cr.type === 'gildedbeetle'
        ? 86
        : cr.type === 'crystalspider' || cr.type === 'gloommoth'
        ? 72
        : cr.type === 'sandwraith'
        ? 88
        : cr.type === 'riftwraith'
        ? 98
        : cr.type === 'voidhulk'
        ? 130
        : cr.type === 'rifthydra'
        ? 116
        : cr.type === 'shadelord'
        ? 108
        : cr.type === 'shadowtwin'
        ? 80
        : cr.type === 'glyphwisp'
        ? 54
        : cr.type === 'nullswarm'
        ? 52
        : cr.type === 'rockcharger'
        ? 96
        : cr.type === 'emberhound'
        ? 70
        : cr.type === 'smokephantom'
        ? 82
        : cr.type === 'cinderswarm'
        ? 48
        : cr.type === 'tombswarm'
        ? 42
        : cr.type === 'lavadrake'
        ? 108
        : cr.type === 'magmaslug'
        ? 100
        : cr.type === 'frostwitch'
        ? 90
        : cr.type === 'icegargoyle'
        ? 88
        : cr.type === 'avalancheram'
        ? 84
        : cr.type === 'miststalker'
        ? 74
        : cr.type === 'stormhawk'
        ? 60
        : cr.type === 'reefcrab'
        ? 98
        : cr.type === 'gullswarm'
        ? 64
        : cr.type === 'mirrorcrab'
        ? 98
        : cr.type === 'deeplurker'
        ? 108
        : cr.type === 'siren'
        ? 82
        : cr.type === 'tiderunner'
        ? 44
        : cr.type === 'barnaclebrute'
        ? 110
        : cr.type === 'jellydrifter'
        ? 82
        : cr.type === 'eelstrike'
        ? 42
        : cr.type === 'piratewraith'
        ? 84
        : cr.type === 'skyglider'
        ? 76
        : cr.type === 'cloudray'
        ? 78
        : cr.type === 'jettrooper'
        ? 72
        : cr.type === 'riotmech'
        ? 86
        : cr.type === 'stormmech'
        ? 94
        : cr.type === 'airship'
        ? 93
        : cr.type === 'hoverbot'
        ? 74
        : 58;

    // S-285 (look only): rise about half its own height during a road-trap or Golem hop; no lift in Reduced Motion.
    const hopLift = calmLocomotion || hopFrac <= 0 ? 0 : drawH * 0.5 * hopFrac;
    const bodyBobY = bobY - hopLift;

    const drawW = sprite
      ? drawH * (sprite.width / Math.max(1, sprite.height))
      : cfg.isBoss
      ? 64
      : 40;

    if (sprite) {
      // S-389 look: Glyph Wisp short, soft teal trail (only while visible and not in calm motion).
      if (cr.type === 'glyphwisp' && !calmLocomotion && cr.wispTrail && cr.wispTrail.length > 0 && this.canTarget(cr)) {
        const trail = cr.wispTrail;
        const bodyCy = bodyBobY - drawH * 0.48;
        ctx.save();
        for (let i = 0; i < trail.length; i++) {
          const frac = (i + 1) / (trail.length + 1);
          const tx = trail[i].x - drawX;
          const ty = trail[i].y - drawY + bodyCy;
          const rad = 4.5 + frac * 6.5;
          ctx.fillStyle = `rgba(94, 234, 212, ${(frac * 0.22).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(tx, ty, rad, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      // S-423 / S-440 look: loose grains of sand trailing behind a sand creature (max 4) or Vault Keeper in Sand Form (max 8), fading in 0.6s (off in calm motion).
      if (!calmLocomotion && cr.sandGrains && cr.sandGrains.length > 0) {
        const sv = Math.max(0, Math.min(1, cr.solidVis || 0));
        const keeperVis = cr.type === 'vaultkeeper' ? Math.max(0, Math.min(1, cr.sandVis || 0)) : 1;
        const sandShare = Math.max(0, 1 - sv * 0.9) * keeperVis;
        if (sandShare > 0.02) {
          ctx.save();
          for (const g of cr.sandGrains) {
            const rem = Math.max(0, 1 - g.age / g.life);
            if (rem <= 0) continue;
            const gx = g.x - drawX;
            const gy = g.y - drawY;
            if (cr.type === 'riftwraith') {
              // S-455 look: soft elongated violet mist wisps trailing behind Rift Wraith (max 4, fade in 0.6s, off in calm motion).
              const rad = g.r * (0.72 + 0.55 * (1 - rem));
              ctx.globalAlpha = rem * sandShare * 0.34;
              ctx.fillStyle = '#5b21b6';
              ctx.beginPath();
              ctx.ellipse(gx, gy, rad * 1.45, rad * 0.82, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.globalAlpha = rem * sandShare * 0.48;
              ctx.fillStyle = g.color;
              ctx.beginPath();
              ctx.ellipse(gx, gy, rad * 0.92, rad * 0.54, 0, 0, Math.PI * 2);
              ctx.fill();
            } else {
              const rad = g.r * (0.65 + 0.35 * rem);
              ctx.globalAlpha = rem * sandShare * 0.88;
              ctx.fillStyle = '#5c4427';
              ctx.beginPath();
              ctx.arc(gx, gy, rad + 0.6, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = g.color;
              ctx.beginPath();
              ctx.arc(gx, gy, rad, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.restore();
        }
      }
      const emergeFrac = (cr.emergeT || 0) > 0 ? Math.min(1, (cr.emergeT || 0) / 0.55) : 0;
      const heartClimbRem = cr.type === 'heartrift' && (cr.heartClimbT || 0) > 0 ? Math.min(1, (cr.heartClimbT || 0) / 1.05) : 0;
      const heartClimbProg = 1 - heartClimbRem;
      if (emergeFrac > 0) {
        // S-281 look: molten ground fissure as Fire Elemental climbs out during Eruption
        ctx.save();
        ctx.fillStyle = `rgba(28, 12, 8, ${(0.72 * emergeFrac).toFixed(2)})`;
        ctx.strokeStyle = `rgba(251, 146, 60, ${(0.88 * emergeFrac).toFixed(2)})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(0, 4, shadowR * 1.1, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      if (emergeFrac > 0) {
        if (calmLocomotion) {
          ctx.globalAlpha *= 1 - emergeFrac * 0.65;
        } else {
          // Clip at ground line so the elemental visibly climbs up out of the fissure
          ctx.beginPath();
          ctx.rect(-drawW, -drawH * 1.4, drawW * 2, drawH * 1.4 + 6);
          ctx.clip();
          ctx.translate(0, emergeFrac * drawH * 0.72);
        }
      }
      if (heartClimbRem > 0) {
        // S-529 look: Heart of the Rift climbs up out of the pit over ~1 second from behind the pit's curved front rim
        // (horns and mane first, then front claws on the rim). Calm motion: gentle fade-in in place.
        if (calmLocomotion) {
          ctx.globalAlpha *= 0.25 + 0.75 * heartClimbProg;
        } else {
          const climbEase = 1 - Math.pow(heartClimbRem, 2.2);
          ctx.beginPath();
          ctx.moveTo(-drawW, -drawH * 1.5);
          ctx.lineTo(drawW, -drawH * 1.5);
          ctx.lineTo(drawW, 4);
          ctx.quadraticCurveTo(0, 14, -drawW, 4);
          ctx.closePath();
          ctx.clip();
          ctx.translate(0, (1 - climbEase) * drawH * 0.86);
        }
      }
      // S-334 look: Jet Troopers visibly drop out from the breaking Airship hull (~0.4s, gameplay unchanged)
      ctx.translate(0, bodyBobY - (!calmLocomotion && dropRem > 0 ? dropRem * 36 : 0));
      ctx.rotate(tilt);

      // S-281 look: soft flickering flame aura behind Fire Elemental (gentle warmth, steady in calm motion, no flashing)
      if (cr.type === 'fireelemental') {
        const flick = calmLocomotion
          ? 0.24
          : 0.2 + 0.07 * Math.sin(this.clock * 6.5 + cr.animPhase) + 0.04 * Math.sin(this.clock * 11.2 + cr.animPhase * 1.7);
        const auraR = drawH * 0.56;
        const fg = ctx.createRadialGradient(0, -drawH * 0.44, auraR * 0.14, 0, -drawH * 0.44, auraR);
        fg.addColorStop(0, `rgba(254, 240, 138, ${(flick * 1.25).toFixed(3)})`);
        fg.addColorStop(0.5, `rgba(251, 146, 60, ${(flick * 0.95).toFixed(3)})`);
        fg.addColorStop(1, 'rgba(234, 88, 12, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(0, -drawH * 0.44, auraR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cinder Imp source art faces left; mirror when moving right so it sprints head-first
      const flipX = cr.type === 'cinderimp' ? !facingLeft : facingLeft;
      if (flipX) ctx.scale(-1, 1);

      // S-455 look: heavy weight-compression as each of Void Hulk's four legs presses into a step (off in calm motion and when frozen).
      if (cr.type === 'voidhulk' && !calmLocomotion && !isFrozen) {
        const press = Math.pow(1 - Math.abs(Math.sin(cr.animPhase * 0.34)), 2);
        ctx.scale(1 + press * 0.038, 1 - press * 0.042);
      }

      // S-310 look: two small blue jet flames under the Jet Trooper's pack nozzles (steady in calm motion, no flashing)
      if (cr.type === 'jettrooper' && !isFrozen) {
        const hum = calmLocomotion ? 1.0 : 0.92 + 0.1 * Math.sin(this.clock * 12 + cr.animPhase);
        const nozzles: Array<[number, number, number]> = [
          [-drawW * 0.14, -drawH * 0.51, 1.0],
          [-drawW * 0.02, -drawH * 0.44, 0.86],
        ];
        ctx.save();
        for (const [nx, ny, sc] of nozzles) {
          ctx.save();
          ctx.translate(nx, ny);
          ctx.rotate(2.44); // down-left along jet pack tube axis
          const flen = (14 + 3 * sc) * hum;
          const fw = 3.8 * sc;
          // Soft outer blue glow
          const g = ctx.createRadialGradient(flen * 0.42, 0, 1, flen * 0.42, 0, flen * 0.72);
          g.addColorStop(0, 'rgba(186, 230, 253, 0.78)');
          g.addColorStop(0.55, 'rgba(56, 189, 248, 0.45)');
          g.addColorStop(1, 'rgba(14, 165, 233, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(flen * 0.42, 0, flen * 0.72, fw * 1.45, 0, 0, Math.PI * 2);
          ctx.fill();
          // Crisp outer sky-blue teardrop
          ctx.fillStyle = 'rgba(56, 189, 248, 0.88)';
          ctx.beginPath();
          ctx.moveTo(0, -fw * 0.65);
          ctx.quadraticCurveTo(flen * 0.55, -fw, flen, 0);
          ctx.quadraticCurveTo(flen * 0.55, fw, 0, fw * 0.65);
          ctx.closePath();
          ctx.fill();
          // Pale blue-white inner flame core
          ctx.fillStyle = 'rgba(224, 242, 254, 0.95)';
          ctx.beginPath();
          ctx.moveTo(0, -fw * 0.34);
          ctx.quadraticCurveTo(flen * 0.35, -fw * 0.45, flen * 0.62, 0);
          ctx.quadraticCurveTo(flen * 0.35, fw * 0.45, 0, fw * 0.34);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      let tintFilter = '';
      if (cr.hitFlash > 0) {
        tintFilter = 'brightness(1.85) saturate(1.4)';
      } else if (isFrozen && cr.timeLocked) {
        // S-376 look (replaces S-373 look): still pale-gold figure while Time Locked (no ice, no blue, no flash).
        tintFilter = 'grayscale(0.32) sepia(0.68) saturate(1.08) brightness(1.22)';
      } else if (isFrozen && !cr.shockStunned) {
        tintFilter = 'hue-rotate(155deg) brightness(1.35) saturate(1.5)';
      } else if ((cr.cooledTimer || 0) > 0) {
        // S-236 look: AI Studio may restyle (Mr. Scott, Dec 15: a frost-hit Magma Slug turns dark blue-gray for the
        // 2 seconds it cannot heal)
        tintFilter = 'grayscale(0.95) sepia(0.35) hue-rotate(178deg) saturate(1.45) brightness(0.56) contrast(1.12)';
      } else if (cr.corrodeTimer > 0) {
        tintFilter = 'sepia(0.35) hue-rotate(65deg) saturate(1.75) brightness(1.08)';
      } else if ((cr.chronoTimer || 0) > 0) {
        // S-376 look (replaces S-373 look): soft pale-gold tint on creatures slowed by the Chrono Tower.
        tintFilter = 'sepia(0.55) saturate(1.15) hue-rotate(6deg) brightness(1.14)';
      } else if (isSlowed && !cfg.frostproof) {
        tintFilter = 'hue-rotate(115deg) brightness(1.12)';
      } else if (cr.type === 'galewraith' && cr.dashTimer > 0) {
        tintFilter = 'brightness(1.28) saturate(1.35)';
      }

      const tintedCanvas = this.getTintedSprite(sprite.canvas, tintFilter);
      // S-403 look (replaces S-400 look): soft, steady yellow-green cached offscreen glow edge around a glowing creature.
      // Never blinks or pulses; fades smoothly over the final 0.5s. Drawn behind sprite so creature and health bar stay clear.
      if ((cr.glowT || 0) > 0) {
        const glowCanvas = this.getGammaGlowSprite(sprite.canvas);
        const padX = (BattleEngine.GAMMA_GLOW_PAD / Math.max(1, sprite.canvas.width)) * drawW;
        const padY = (BattleEngine.GAMMA_GLOW_PAD / Math.max(1, sprite.canvas.height)) * drawH;
        const baseAlpha = ctx.globalAlpha;
        ctx.globalAlpha = baseAlpha * 0.72 * Math.min(1, (cr.glowT || 0) / 0.5);
        ctx.drawImage(
          glowCanvas,
          -drawW * 0.5 - padX,
          -drawH * 0.9 - padY,
          drawW + padX * 2,
          drawH + padY * 2
        );
        ctx.globalAlpha = baseAlpha;
      }

      // S-455 look: subtle steady pale-lavender readability rim on Rift Wraith so it stays clear on dark grey rock and pale roads;
      // fades smoothly into the solidVis edge when Ion Beam makes it solid.
      if (cr.type === 'riftwraith' && (cr.solidVis || 0) < 0.98) {
        const rimCanvas = this.getRiftWraithRimSprite(sprite.canvas);
        const sv = Math.max(0, Math.min(1, cr.solidVis || 0));
        const padX = (BattleEngine.WRAITH_RIM_PAD / Math.max(1, sprite.canvas.width)) * drawW;
        const padY = (BattleEngine.WRAITH_RIM_PAD / Math.max(1, sprite.canvas.height)) * drawH;
        const baseAlpha = ctx.globalAlpha;
        ctx.globalAlpha = baseAlpha * 0.38 * (1 - sv);
        ctx.drawImage(
          rimCanvas,
          -drawW * 0.5 - padX,
          -drawH * 0.9 - padY,
          drawW + padX * 2,
          drawH + padY * 2
        );
        ctx.globalAlpha = baseAlpha;
      }

      // S-472 look: steady cached offscreen pale-blue-white readability rim on Null Swarm so 14 close clouds stay easy to read on grey-brown rock and pale roads (zero per-frame blur).
      if (cr.type === 'nullswarm') {
        const rimCanvas = this.getNullSwarmRimSprite(sprite.canvas);
        const padX = (BattleEngine.SWARM_RIM_PAD / Math.max(1, sprite.canvas.width)) * drawW;
        const padY = (BattleEngine.SWARM_RIM_PAD / Math.max(1, sprite.canvas.height)) * drawH;
        const baseAlpha = ctx.globalAlpha;
        ctx.globalAlpha = baseAlpha * 0.56;
        ctx.drawImage(
          rimCanvas,
          -drawW * 0.5 - padX,
          -drawH * 0.9 - padY,
          drawW + padX * 2,
          drawH + padY * 2
        );
        ctx.globalAlpha = baseAlpha;
      }

      // S-486 look: steady cached offscreen readability rim on Rift Hydra so dark scales stay easy to see on grey-brown rock, pale roads, and beside dark water (zero per-frame blur).
      if (cr.type === 'rifthydra') {
        const rimCanvas = this.getRiftHydraRimSprite(sprite.canvas);
        const padX = (BattleEngine.HYDRA_RIM_PAD / Math.max(1, sprite.canvas.width)) * drawW;
        const padY = (BattleEngine.HYDRA_RIM_PAD / Math.max(1, sprite.canvas.height)) * drawH;
        const baseAlpha = ctx.globalAlpha;
        ctx.globalAlpha = baseAlpha * 0.48;
        ctx.drawImage(
          rimCanvas,
          -drawW * 0.5 - padX,
          -drawH * 0.9 - padY,
          drawW + padX * 2,
          drawH + padY * 2
        );
        ctx.globalAlpha = baseAlpha;
      }

      // S-508 look: steady cached offscreen readability rim on Gloom Moth so dark moths stay easy to see on dusty floors and pale roads (zero per-frame blur).
      if (cr.type === 'gloommoth') {
        const rimCanvas = this.getGloomMothRimSprite(sprite.canvas);
        const padX = (BattleEngine.MOTH_RIM_PAD / Math.max(1, sprite.canvas.width)) * drawW;
        const padY = (BattleEngine.MOTH_RIM_PAD / Math.max(1, sprite.canvas.height)) * drawH;
        const baseAlpha = ctx.globalAlpha;
        ctx.globalAlpha = baseAlpha * 0.52;
        ctx.drawImage(
          rimCanvas,
          -drawW * 0.5 - padX,
          -drawH * 0.9 - padY,
          drawW + padX * 2,
          drawH + padY * 2
        );
        ctx.globalAlpha = baseAlpha;
      }

      // S-423 look: soft, steady violet-white cached offscreen edge while a sand creature is solid.
      // Fades smoothly with solidVis (0 to 1); stays steady and still shows in calm motion.
      if ((cr.solidVis || 0) > 0.01) {
        const solidEdge = this.getSolidEdgeSprite(sprite.canvas);
        const sv = Math.max(0, Math.min(1, cr.solidVis || 0));
        const padX = (BattleEngine.SOLID_EDGE_PAD / Math.max(1, sprite.canvas.width)) * drawW;
        const padY = (BattleEngine.SOLID_EDGE_PAD / Math.max(1, sprite.canvas.height)) * drawH;
        const baseAlpha = ctx.globalAlpha;
        ctx.globalAlpha = baseAlpha * 0.85 * sv;
        ctx.drawImage(
          solidEdge,
          -drawW * 0.5 - padX,
          -drawH * 0.9 - padY,
          drawW + padX * 2,
          drawH + padY * 2
        );
        ctx.globalAlpha = baseAlpha;
      }

      if (cr.type === 'overlord' && !calmLocomotion && !isFrozen) {
        // S-365 look: Skyport Overlord's flowing back cape sways gently anchored at the shoulder (no cape sway in calm motion).
        const seamX = -drawW * 0.275;
        const shoulderY = -drawH * 0.61;
        const capeSway = Math.sin(this.clock * 2.0 + cr.animPhase * 0.5) * 0.058;

        ctx.save();
        ctx.translate(seamX, shoulderY);
        ctx.rotate(capeSway);
        ctx.translate(-seamX, -shoulderY);
        ctx.beginPath();
        ctx.rect(-drawW * 0.58, shoulderY, seamX + drawW * 0.66, drawH * 0.76);
        ctx.clip();
        ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(-drawW * 0.58, -drawH * 0.95);
        ctx.lineTo(drawW * 0.58, -drawH * 0.95);
        ctx.lineTo(drawW * 0.58, drawH * 0.16);
        ctx.lineTo(seamX, drawH * 0.16);
        ctx.lineTo(seamX, shoulderY);
        ctx.lineTo(-drawW * 0.58, shoulderY);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();
      } else if (cr.type === 'vaultdrake' && !calmLocomotion && !isFrozen) {
        // S-440 look: smooth wing movement in the air for the Vault Drake, pivoting the upper wing canopy gently at the shoulder (still in calm motion).
        const flap = Math.sin(this.clock * 4.4 + cr.animPhase * 0.7);
        const pivotX = drawW * 0.06;
        const pivotY = -drawH * 0.41;

        // Upper wing canopy with smooth wingbeat
        ctx.save();
        ctx.translate(pivotX, pivotY);
        ctx.rotate(-flap * 0.055);
        ctx.scale(1 + flap * 0.02, 1 - flap * 0.14);
        ctx.translate(-pivotX, -pivotY);
        ctx.beginPath();
        ctx.moveTo(-drawW * 0.56, -drawH * 0.96);
        ctx.lineTo(drawW * 0.56, -drawH * 0.96);
        ctx.lineTo(drawW * 0.56, -drawH * 0.58);
        ctx.lineTo(drawW * 0.38, -drawH * 0.58);
        ctx.lineTo(drawW * 0.2, -drawH * 0.52);
        ctx.lineTo(drawW * 0.08, -drawH * 0.4);
        ctx.lineTo(-drawW * 0.06, -drawH * 0.32);
        ctx.lineTo(-drawW * 0.56, -drawH * 0.29);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();

        // Body, head, legs, and tail drawn cleanly over the shoulder seam
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(-drawW * 0.56, -drawH * 0.31);
        ctx.lineTo(-drawW * 0.06, -drawH * 0.34);
        ctx.lineTo(drawW * 0.08, -drawH * 0.42);
        ctx.lineTo(drawW * 0.2, -drawH * 0.54);
        ctx.lineTo(drawW * 0.38, -drawH * 0.6);
        ctx.lineTo(drawW * 0.56, -drawH * 0.6);
        ctx.lineTo(drawW * 0.56, drawH * 0.16);
        ctx.lineTo(-drawW * 0.56, drawH * 0.16);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();
      } else if (cr.type === 'vaultkeeper' && (cr.sandVis || 0) > 0.005) {
        // S-440 look: smooth cross-fade over ~0.5s to a warm, slightly see-through sand form using a cached offscreen sprite (and back).
        const sv = Math.max(0, Math.min(1, cr.sandVis || 0));
        const sandCanvas = this.getSandFormSprite(sprite.canvas);
        const baseAlpha = ctx.globalAlpha;
        const targetAlpha = baseAlpha * (1 - 0.34 * sv);
        const sandAlpha = targetAlpha * sv;
        const normAlpha = sv >= 0.995 ? 0 : Math.max(0, (targetAlpha - sandAlpha) / Math.max(0.01, 1 - sandAlpha));
        if (normAlpha > 0.005) {
          ctx.globalAlpha = normAlpha;
          ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        }
        if (sandAlpha > 0.005) {
          ctx.globalAlpha = sandAlpha;
          ctx.drawImage(sandCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        }
        ctx.globalAlpha = baseAlpha;
      } else if (cr.type === 'rifthydra' && !calmLocomotion && !isFrozen) {
        // S-486 look: Rift Hydra's three necks sway gently above the heavy planted body (completely still in calm motion or while frozen).
        const pivotX = drawW * 0.14;
        const pivotY = -drawH * 0.42;
        const neckSway =
          Math.sin(this.clock * 2.05 + cr.animPhase * 0.42) * 0.036 +
          Math.sin(this.clock * 1.3 + cr.animPhase * 0.24) * 0.014;
        const neckBreath = 1 + Math.sin(this.clock * 1.85 + cr.animPhase * 0.35) * 0.015;

        // Upper three-neck crown with gentle organic sway
        ctx.save();
        ctx.translate(pivotX, pivotY);
        ctx.rotate(neckSway);
        ctx.scale(1, neckBreath);
        ctx.translate(-pivotX, -pivotY);
        ctx.beginPath();
        ctx.moveTo(-drawW * 0.24, -drawH * 0.96);
        ctx.lineTo(drawW * 0.58, -drawH * 0.96);
        ctx.lineTo(drawW * 0.58, -drawH * 0.38);
        ctx.lineTo(drawW * 0.12, -drawH * 0.38);
        ctx.lineTo(-drawW * 0.18, -drawH * 0.54);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();

        // Heavy four-legged body and curled tail drawn cleanly over the shoulder seam
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(-drawW * 0.56, -drawH * 0.96);
        ctx.lineTo(-drawW * 0.22, -drawH * 0.96);
        ctx.lineTo(-drawW * 0.16, -drawH * 0.52);
        ctx.lineTo(drawW * 0.12, -drawH * 0.4);
        ctx.lineTo(drawW * 0.58, -drawH * 0.4);
        ctx.lineTo(drawW * 0.58, drawH * 0.16);
        ctx.lineTo(-drawW * 0.56, drawH * 0.16);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();
      } else if (cr.type === 'shadelord' && !calmLocomotion && !isFrozen) {
        // S-486 look: Shade Lord's ragged dark cape trails and sways gently behind its steady upright armor and front shield (still in calm motion or while frozen).
        const seamX = -drawW * 0.04;
        const shoulderY = -drawH * 0.66;
        const capeSway = Math.sin(this.clock * 2.2 + cr.animPhase * 0.55) * 0.052;

        ctx.save();
        ctx.translate(seamX, shoulderY);
        ctx.rotate(capeSway);
        ctx.translate(-seamX, -shoulderY);
        ctx.beginPath();
        ctx.rect(-drawW * 0.58, shoulderY, seamX + drawW * 0.62, drawH * 0.8);
        ctx.clip();
        ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(-drawW * 0.58, -drawH * 0.95);
        ctx.lineTo(drawW * 0.58, -drawH * 0.95);
        ctx.lineTo(drawW * 0.58, drawH * 0.16);
        ctx.lineTo(seamX, drawH * 0.16);
        ctx.lineTo(seamX, shoulderY);
        ctx.lineTo(-drawW * 0.58, shoulderY);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();
      } else if (cr.type === 'gloommoth' && !calmLocomotion && !isFrozen) {
        // S-508 look: Gloom Moth crawls low with wings folded still, small quick independent leg steps, and gentle feeler movement
        // (off in calm motion or while frozen; swarm moths step out of phase via scuttleRate / scuttleOffset).
        const stepPhase = cr.animPhase * (cr.scuttleRate || 1) * 4.2 + (cr.scuttleOffset || 0);
        const stepA = Math.sin(stepPhase);
        const stepB = Math.sin(stepPhase + Math.PI);
        const feelerSway = Math.sin(this.clock * 4.1 * (cr.scuttleRate || 1) + (cr.scuttleOffset || 0)) * 0.07;
        const legSeamY = -drawH * 0.25;

        // Back legs strip (alternating quick small step)
        ctx.save();
        ctx.translate(stepA * 1.7, -Math.max(0, stepA) * 1.3);
        ctx.beginPath();
        ctx.rect(-drawW * 0.42, legSeamY, drawW * 0.42, drawH * 0.4);
        ctx.clip();
        ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();

        // Front legs strip (opposite phase quick small step)
        ctx.save();
        ctx.translate(stepB * 1.7, -Math.max(0, stepB) * 1.3);
        ctx.beginPath();
        ctx.rect(0, legSeamY, drawW * 0.48, drawH * 0.4);
        ctx.clip();
        ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();

        // Feelers / antennae moving softly at the head
        const fPivotX = drawW * 0.2;
        const fPivotY = -drawH * 0.5;
        ctx.save();
        ctx.translate(fPivotX, fPivotY);
        ctx.rotate(feelerSway);
        ctx.translate(-fPivotX, -fPivotY);
        ctx.beginPath();
        ctx.rect(drawW * 0.16, -drawH * 0.94, drawW * 0.42, drawH * 0.48);
        ctx.clip();
        ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();

        // Folded wings and low thorax/body drawn completely still over the seams (never opens wings)
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(-drawW * 0.56, -drawH * 0.94);
        ctx.lineTo(drawW * 0.18, -drawH * 0.94);
        ctx.lineTo(drawW * 0.18, -drawH * 0.46);
        ctx.lineTo(drawW * 0.56, -drawH * 0.46);
        ctx.lineTo(drawW * 0.56, legSeamY + 1);
        ctx.lineTo(-drawW * 0.56, legSeamY + 1);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();
      } else if (cr.type === 'prismdrake' && !calmLocomotion && !isFrozen) {
        // S-508 look: Prism Drake glides lean and steady with slow wing beats and soft thin pale lines along its glass plates as it turns
        // (off in calm motion or while frozen; no flash or blink).
        const flap = Math.sin(this.clock * 2.5 + cr.animPhase * 0.6);

        // Upper-left raised wing with slow steady beat
        const uPivotX = -drawW * 0.02;
        const uPivotY = -drawH * 0.48;
        ctx.save();
        ctx.translate(uPivotX, uPivotY);
        ctx.rotate(-flap * 0.058);
        ctx.scale(1 + flap * 0.014, 1 - flap * 0.105);
        ctx.translate(-uPivotX, -uPivotY);
        ctx.beginPath();
        ctx.moveTo(-drawW * 0.56, -drawH * 0.96);
        ctx.lineTo(drawW * 0.16, -drawH * 0.96);
        ctx.lineTo(drawW * 0.12, -drawH * 0.46);
        ctx.lineTo(-drawW * 0.14, -drawH * 0.4);
        ctx.lineTo(-drawW * 0.56, -drawH * 0.4);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();

        // Lower-right trailing wing with complementary slow beat
        const lPivotX = drawW * 0.05;
        const lPivotY = -drawH * 0.4;
        ctx.save();
        ctx.translate(lPivotX, lPivotY);
        ctx.rotate(flap * 0.045);
        ctx.scale(1, 1 + flap * 0.08);
        ctx.translate(-lPivotX, -lPivotY);
        ctx.beginPath();
        ctx.moveTo(0, -drawH * 0.4);
        ctx.lineTo(drawW * 0.56, -drawH * 0.4);
        ctx.lineTo(drawW * 0.56, drawH * 0.14);
        ctx.lineTo(-drawW * 0.06, drawH * 0.14);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();

        // Lean central neck, head, spine, and tail cleanly over the wing seams
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(-drawW * 0.56, -drawH * 0.42);
        ctx.lineTo(-drawW * 0.12, -drawH * 0.42);
        ctx.lineTo(drawW * 0.1, -drawH * 0.48);
        ctx.lineTo(drawW * 0.14, -drawH * 0.86);
        ctx.lineTo(drawW * 0.56, -drawH * 0.86);
        ctx.lineTo(drawW * 0.56, -drawH * 0.38);
        ctx.lineTo(0, -drawH * 0.38);
        ctx.lineTo(-drawW * 0.06, drawH * 0.14);
        ctx.lineTo(-drawW * 0.56, drawH * 0.14);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();

        // Thin pale lines shining softly along its glass plates as it turns (no flash/blink, zero shadowBlur)
        const turnAmt = Math.min(1, Math.abs(cr.glideTilt || 0) / 0.11);
        if (turnAmt > 0.06) {
          const shift = Math.max(-1, Math.min(1, (cr.glideTilt || 0) / 0.14)) * 2.5;
          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineWidth = 1.25;
          ctx.strokeStyle = `rgba(224, 242, 254, ${(turnAmt * 0.48).toFixed(3)})`;
          ctx.beginPath();
          // Dorsal neck glass crest
          ctx.moveTo(drawW * 0.11 + shift, -drawH * 0.54);
          ctx.lineTo(drawW * 0.25 + shift, -drawH * 0.65);
          // Back spine plate line
          ctx.moveTo(-drawW * 0.17 + shift * 0.7, -drawH * 0.37);
          ctx.lineTo(drawW * 0.04 + shift * 0.7, -drawH * 0.45);
          // Upper wing glass leading edge
          ctx.moveTo(-drawW * 0.22 + shift * 0.6, -drawH * 0.74 - flap * 2.4);
          ctx.lineTo(-drawW * 0.05 + shift * 0.6, -drawH * 0.56 - flap * 1.2);
          ctx.stroke();
          ctx.restore();
        }
      } else if (cr.type === 'heartrift' && !calmLocomotion && !isFrozen) {
        // S-529 look: Heart of the Rift colossal black-crystal beast. Slow, heavy, proud diagonal quadruped steps (far front + near back move
        // together, opposite pair alternates), rolling shoulders, weighted body settle, high slightly turning head, mane blades shifting a moment
        // after each step, slow tail sway, and drifting loose crystal shards around its top (still in calm motion or while frozen).
        const gait = cr.animPhase * 0.24;
        const stepA = Math.sin(gait);
        const stepB = Math.sin(gait + Math.PI);
        const settle = Math.pow(Math.max(0, Math.cos(gait * 2)), 2);
        const maneLag = Math.sin(gait * 2 - 0.85);
        const headTurn = Math.sin(gait * 0.5) * 0.028;
        const tailSway = Math.sin(gait * 0.65) * 0.075;
        const shoulderRoll = Math.sin(gait) * 0.018;

        // 1) Tail swaying slowly from its base at the hindquarters
        const tailPivotX = -drawW * 0.26;
        const tailPivotY = -drawH * 0.3;
        ctx.save();
        ctx.translate(tailPivotX, tailPivotY);
        ctx.rotate(tailSway);
        ctx.translate(-tailPivotX, -tailPivotY);
        ctx.beginPath();
        ctx.rect(-drawW * 0.56, -drawH * 0.62, drawW * 0.31, drawH * 0.54);
        ctx.clip();
        ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();

        // 2) Diagonal quadruped legs: far back (B) & far front (A) behind, then near back (A) & near front (B)
        const legZones: Array<[number, number, number, number]> = [
          // [x0, width, stepSin, liftScale]
          [-drawW * 0.16, drawW * 0.15, stepB, 3.0], // Far back leg (paired with near front)
          [drawW * 0.17, drawW * 0.34, stepA, 3.8], // Far front leg (paired with near back)
          [-drawW * 0.36, drawW * 0.21, stepA, 3.4], // Near back leg (paired with far front)
          [-drawW * 0.02, drawW * 0.2, stepB, 3.6], // Near front leg (paired with far back)
        ];
        for (const [lx, lw, st, lift] of legZones) {
          ctx.save();
          ctx.translate(st * 4.2, -Math.max(0, st) * lift);
          ctx.beginPath();
          ctx.rect(lx, -drawH * 0.29, lw, drawH * 0.44);
          ctx.clip();
          ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
          ctx.restore();
        }

        // 3) Heavy crystal torso & rolling shoulders settling with weight after each step
        ctx.save();
        ctx.translate(0, settle * 1.8);
        ctx.rotate(shoulderRoll);
        ctx.scale(1 + settle * 0.016, 1 - settle * 0.018);
        ctx.beginPath();
        ctx.moveTo(-drawW * 0.32, -drawH * 0.52);
        ctx.lineTo(drawW * 0.48, -drawH * 0.52);
        ctx.lineTo(drawW * 0.48, -drawH * 0.26);
        ctx.lineTo(-drawW * 0.32, -drawH * 0.26);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();

        // 4) Sunburst crystal mane shifting gently a moment after each heavy step
        const manePivotX = drawW * 0.16;
        const manePivotY = -drawH * 0.56;
        ctx.save();
        ctx.translate(manePivotX, manePivotY);
        ctx.rotate(maneLag * 0.024);
        ctx.scale(1 + maneLag * 0.018, 1 + maneLag * 0.012);
        ctx.translate(-manePivotX, -manePivotY);
        ctx.beginPath();
        ctx.moveTo(-drawW * 0.48, -drawH * 0.98);
        ctx.lineTo(drawW * 0.54, -drawH * 0.98);
        ctx.lineTo(drawW * 0.54, -drawH * 0.42);
        ctx.lineTo(drawW * 0.34, -drawH * 0.42);
        ctx.lineTo(drawW * 0.34, -drawH * 0.82);
        ctx.lineTo(drawW * 0.08, -drawH * 0.82);
        ctx.lineTo(drawW * 0.08, -drawH * 0.44);
        ctx.lineTo(-drawW * 0.48, -drawH * 0.44);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();

        // 5) Head & great horns held high (countering downward settle) and turning slightly as it walks
        const headPivotX = drawW * 0.22;
        const headPivotY = -drawH * 0.56;
        ctx.save();
        ctx.translate(headPivotX + headTurn * 18, headPivotY - bodyBobY * 0.55);
        ctx.rotate(-tilt * 0.55 + headTurn * 0.65);
        ctx.scale(1 - Math.abs(headTurn) * 0.55, 1);
        ctx.translate(-headPivotX, -headPivotY);
        ctx.beginPath();
        ctx.rect(drawW * 0.05, -drawH * 0.86, drawW * 0.44, drawH * 0.44);
        ctx.clip();
        ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();

        // 6) Five small loose black crystal shards drifting gently around the top of the mane (zero flash/blur)
        const driftShards: Array<[number, number, number, number, number, number]> = [
          [-drawW * 0.27, -drawH * 0.83, 3.2, 2.4, 7.5, -0.55],
          [-drawW * 0.03, -drawH * 0.91, 2.6, 2.8, 6.5, -0.15],
          [drawW * 0.29, -drawH * 0.87, 3.0, 2.5, 7.2, 0.45],
          [-drawW * 0.36, -drawH * 0.61, 2.8, 2.0, 6.2, -1.1],
          [drawW * 0.39, -drawH * 0.45, 2.4, 2.4, 6.0, 0.72],
        ];
        ctx.save();
        for (let i = 0; i < driftShards.length; i++) {
          const [bx, by, rx, ry, sz, baseRot] = driftShards[i];
          const ph = this.clock * 1.15 + cr.animPhase * 0.4 + i * 1.32;
          const sx = bx + Math.cos(ph) * rx;
          const sy = by + Math.sin(ph * 1.2) * ry;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(baseRot + Math.sin(ph * 0.9) * 0.14);
          ctx.fillStyle = '#181324';
          ctx.strokeStyle = '#09070f';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(0, -sz * 0.62);
          ctx.lineTo(sz * 0.34, 0);
          ctx.lineTo(0, sz * 0.52);
          ctx.lineTo(-sz * 0.32, 0.08 * sz);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(139, 92, 246, 0.38)';
          ctx.beginPath();
          ctx.moveTo(0, -sz * 0.54);
          ctx.lineTo(sz * 0.26, 0);
          ctx.lineTo(0, sz * 0.16);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      } else if (cr.type === 'riftchampion' && !calmLocomotion && !isFrozen) {
        // S-529 look: Rift Champion proud, steady march: firm step, dark metal staff touches the ground with every second step,
        // and the round shield stays steady in front (still in calm motion or while frozen).
        const stepPhase = cr.animPhase * 0.42;
        const staffCycle = stepPhase * 0.5; // one plant every two steps
        const staffLift = Math.max(0, Math.sin(staffCycle)) * 5.6;

        // 1) Armored body, crowned helm, and legs marching steadily (excluding the upper staff shaft polygon so it articulates cleanly)
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(-drawW * 0.54, -drawH * 0.96);
        ctx.lineTo(drawW * 0.36, -drawH * 0.96);
        ctx.lineTo(drawW * 0.24, -drawH * 0.06);
        ctx.lineTo(drawW * 0.54, -drawH * 0.06);
        ctx.lineTo(drawW * 0.54, drawH * 0.14);
        ctx.lineTo(-drawW * 0.54, drawH * 0.14);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();

        // 2) Far-hand upright dark metal staff lifting on step 1 and planting cleanly to touch the ground on every second step
        ctx.save();
        ctx.translate(0, -staffLift + (staffLift < 0.4 ? 1.4 : 0));
        ctx.beginPath();
        ctx.moveTo(drawW * 0.35, -drawH * 0.95);
        ctx.lineTo(drawW * 0.54, -drawH * 0.95);
        ctx.lineTo(drawW * 0.35, -drawH * 0.03);
        ctx.lineTo(drawW * 0.21, -drawH * 0.03);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();

        // 3) Near-arm round shield held steadily in front (exact ellipse clip so legs and shoulder stay unaffected)
        ctx.save();
        ctx.translate(0, -bodyBobY * 0.6);
        ctx.rotate(-tilt * 0.8);
        ctx.beginPath();
        ctx.ellipse(-drawW * 0.28, -drawH * 0.36, drawW * 0.218, drawH * 0.198, 0, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
        ctx.restore();
      } else {
        ctx.drawImage(tintedCanvas, -drawW * 0.5, -drawH * 0.9, drawW, drawH);
      }

      // S-529 look (repaired in S-534): Heart of the Rift's ONE bright brow-to-chest crack. Steady at full health, widening slowly
      // once under 2/3 HP (<= 4px wide) and once under 1/3 HP (<= 6px wide) as sharp-cornered jagged polygons with pointed ends
      // so the small painted side branches still show (steady in calm motion, zero blink, zero shadowBlur).
      if (cr.type === 'heartrift' && (cr.heartCrackVis || 0) > 0.01) {
        const cv = Math.max(0, Math.min(2, cr.heartCrackVis || 0));
        const widen = cv * 0.5; // 0 -> 0.5 (under 2/3) -> 1.0 (under 1/3)
        const chestMaxW = cv <= 1 ? 4 * cv : 4 + 2 * (cv - 1);
        const browMaxW = chestMaxW * 0.72;
        const browSpine: Array<[number, number, number, number]> = [
          [drawW * 0.244, -drawH * 0.686, 0, 0],
          [drawW * 0.251, -drawH * 0.660, 0.44, 0.30],
          [drawW * 0.264, -drawH * 0.638, 0.50, 0.78],
          [drawW * 0.266, -drawH * 0.616, 0.76, 0.54],
          [drawW * 0.276, -drawH * 0.596, 1.04, 0.86],
          [drawW * 0.287, -drawH * 0.580, 0.84, 1.08],
          [drawW * 0.293, -drawH * 0.562, 0, 0],
        ];
        const chestSpine: Array<[number, number, number, number]> = [
          [drawW * 0.258, -drawH * 0.437, 0, 0],
          [drawW * 0.250, -drawH * 0.410, 0.46, 0.32],
          [drawW * 0.253, -drawH * 0.382, 0.54, 0.84],
          [drawW * 0.247, -drawH * 0.356, 0.88, 0.60],
          [drawW * 0.255, -drawH * 0.334, 0.72, 1.04],
          [drawW * 0.244, -drawH * 0.308, 1.08, 0.92],
          [drawW * 0.242, -drawH * 0.282, 0.82, 1.06],
          [drawW * 0.223, -drawH * 0.254, 0.98, 0.72],
          [drawW * 0.207, -drawH * 0.226, 0.62, 0.84],
          [drawW * 0.198, -drawH * 0.198, 0.52, 0.36],
          [drawW * 0.178, -drawH * 0.175, 0, 0],
        ];
        const fillJaggedCrack = (spine: Array<[number, number, number, number]>, maxW: number) => {
          const halfW = maxW * 0.5;
          const n = spine.length;
          const lx: number[] = [];
          const ly: number[] = [];
          const rx: number[] = [];
          const ry: number[] = [];
          for (let i = 1; i < n - 1; i++) {
            const dx = spine[i + 1][0] - spine[i - 1][0];
            const dy = spine[i + 1][1] - spine[i - 1][1];
            const len = Math.hypot(dx, dy) || 1;
            const nx = -dy / len;
            const ny = dx / len;
            lx.push(spine[i][0] + nx * halfW * spine[i][2]);
            ly.push(spine[i][1] + ny * halfW * spine[i][2]);
            rx.push(spine[i][0] - nx * halfW * spine[i][3]);
            ry.push(spine[i][1] - ny * halfW * spine[i][3]);
          }
          ctx.beginPath();
          ctx.moveTo(spine[0][0], spine[0][1]);
          for (let i = 0; i < lx.length; i++) ctx.lineTo(lx[i], ly[i]);
          ctx.lineTo(spine[n - 1][0], spine[n - 1][1]);
          for (let i = rx.length - 1; i >= 0; i--) ctx.lineTo(rx[i], ry[i]);
          ctx.closePath();
          ctx.fill();
        };

        ctx.save();
        // Outer pale violet jagged crack (sharp corners, pointed ends)
        ctx.fillStyle = `rgba(196, 181, 253, ${(0.38 + widen * 0.34).toFixed(3)})`;
        fillJaggedCrack(browSpine, browMaxW);
        fillJaggedCrack(chestSpine, chestMaxW);

        // Crisp white-violet inner jagged core along the same crack
        ctx.fillStyle = `rgba(245, 243, 255, ${(0.56 + widen * 0.36).toFixed(3)})`;
        fillJaggedCrack(browSpine, browMaxW * 0.46);
        fillJaggedCrack(chestSpine, chestMaxW * 0.46);
        ctx.restore();
      }

      // S-529 look: front claws gripping the rocky pit rim during the second half of the Heart's ~1s climb-out (off in calm motion).
      if (cr.type === 'heartrift' && heartClimbRem > 0 && !calmLocomotion && heartClimbProg > 0.46) {
        const clawAlpha = Math.sin(Math.min(1, (heartClimbProg - 0.46) / 0.54) * Math.PI);
        if (clawAlpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = clawAlpha * 0.92;
          ctx.fillStyle = '#181422';
          ctx.strokeStyle = '#09070f';
          ctx.lineWidth = 1.5;
          for (const [cx, cy] of [[drawW * 0.08, 4], [drawW * 0.32, 2]] as Array<[number, number]>) {
            for (const dx of [-5.5, 0, 5.5]) {
              ctx.beginPath();
              ctx.moveTo(cx + dx - 2.2, cy - 6);
              ctx.lineTo(cx + dx + 2.2, cy - 6);
              ctx.lineTo(cx + dx + 0.8, cy + 5.5);
              ctx.lineTo(cx + dx - 1.2, cy + 5.5);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
            }
          }
          ctx.restore();
        }
      }

      // S-472 look: a few small dark glass shards drift gently inside the Null Swarm cloud (completely still in calm motion or while frozen; zero shadowBlur).
      if (cr.type === 'nullswarm' && !calmLocomotion && !isFrozen) {
        const t = this.clock * 3.8 + cr.animPhase * 1.4;
        const motes: Array<[number, number, number, number, number, string, string]> = [
          [-drawW * 0.14, -drawH * 0.56, 3.2, 2.1, 3.0, '#131020', '#a78bfa'],
          [drawW * 0.1, -drawH * 0.48, 2.8, 2.4, 2.7, '#1e1b2e', '#bae6fd'],
          [-drawW * 0.04, -drawH * 0.36, 3.4, 1.8, 2.8, '#0f0d1a', '#7c3aed'],
          [drawW * 0.18, -drawH * 0.42, 2.4, 2.0, 2.5, '#2e1065', '#cbd5e1'],
          [-drawW * 0.2, -drawH * 0.44, 2.6, 1.9, 2.4, '#181426', '#94a3b8'],
        ];
        ctx.save();
        for (let i = 0; i < motes.length; i++) {
          const [bx, by, rx, ry, sz, fill, edge] = motes[i];
          const ph = t + i * 1.26;
          const mx = bx + Math.cos(ph) * rx;
          const my = by + Math.sin(ph * 1.15) * ry;
          ctx.fillStyle = fill;
          ctx.strokeStyle = edge;
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.moveTo(mx + sz, my);
          ctx.lineTo(mx - sz * 0.55, my - sz * 0.48);
          ctx.lineTo(mx - sz * 0.25, my);
          ctx.lineTo(mx - sz * 0.55, my + sz * 0.48);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // S-365 look: Escort Gunship's two turbine intakes spin smoothly (zero turbine spin in calm motion or while frozen).
      if (cr.type === 'gunship' && !calmLocomotion && !isFrozen) {
        const spin = this.clock * 11.5 + cr.animPhase * 2.2;
        const turbines: Array<[number, number, number, number, number]> = [
          [-drawW * 0.119, -drawH * 0.097, drawW * 0.068, drawH * 0.11, 0.28],
          [drawW * 0.389, -drawH * 0.536, drawW * 0.054, drawH * 0.092, 0.25],
        ];
        ctx.save();
        for (const [tx, ty, rx, ry, tiltAng] of turbines) {
          ctx.save();
          ctx.translate(tx, ty);
          ctx.rotate(tiltAng);
          ctx.scale(rx, ry);
          // Subtle intake swirl backdrop
          ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
          ctx.beginPath();
          ctx.arc(0, 0, 0.96, 0, Math.PI * 2);
          ctx.fill();
          // Six spinning turbine blades
          ctx.lineCap = 'round';
          for (let b = 0; b < 6; b++) {
            const ang = spin + (b * Math.PI) / 3;
            const c = Math.cos(ang);
            const s = Math.sin(ang);
            ctx.strokeStyle = b % 2 === 0 ? 'rgba(226, 232, 240, 0.76)' : 'rgba(148, 163, 184, 0.55)';
            ctx.lineWidth = 0.22;
            ctx.beginPath();
            ctx.moveTo(c * 0.22, s * 0.22);
            ctx.lineTo(c * 0.88, s * 0.88);
            ctx.stroke();
          }
          // Rim glint & central nose cone
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.42)';
          ctx.lineWidth = 0.12;
          ctx.beginPath();
          ctx.arc(0, 0, 0.9, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.arc(0, 0, 0.26, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.arc(-0.07, -0.07, 0.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      // S-334 look: small fast translucent fluttering wings on the Hornet Drone (zero wing motion in calm motion, no flashing)
      if (cr.type === 'gundrone' && !calmLocomotion && !isFrozen) {
        const flap = Math.sin(this.clock * 42 + cr.animPhase * 5);
        const flap2 = Math.cos(this.clock * 42 + cr.animPhase * 5);
        ctx.save();
        ctx.translate(-drawW * 0.02, -drawH * 0.55);
        const wings: Array<[number, number, number, number]> = [
          [-0.65 + flap * 0.34, 15, 4.2, -13],
          [-0.22 - flap2 * 0.28, 12, 3.4, -10],
          [0.48 - flap * 0.3, 13, 3.6, 10],
        ];
        for (const [ang, rx, ry, ox] of wings) {
          ctx.save();
          ctx.rotate(ang);
          ctx.fillStyle = 'rgba(226, 232, 240, 0.34)';
          ctx.strokeStyle = 'rgba(248, 250, 252, 0.52)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(ox, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }

      if ((cr.cooledTimer || 0) > 0) {
        // S-236 look: steady frosty crust sheen across the cooled Magma Slug (no flashing)
        ctx.save();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
        ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, -drawH * 0.34, drawW * 0.32, drawH * 0.16, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
        const specks = [
          [-drawW * 0.18, -drawH * 0.44, 2.2],
          [drawW * 0.04, -drawH * 0.52, 2.6],
          [drawW * 0.19, -drawH * 0.38, 2.0],
          [-drawW * 0.06, -drawH * 0.32, 1.8],
        ];
        for (const [sx, sy, sr] of specks) {
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // S-389 look (replaces S-386 look): the Rune Golem's shell: a ring of eight cached offscreen carved teal runes
      // with a very faint teal skin between them, turning once every 16s (still in calm motion). When a zap cracks the
      // shell, the eight runes crack apart and drift down while fading over 0.4s (steady fade in calm motion); when the
      // shell grows back, the runes fade in over 0.8s. No flashing, no shadowBlur.
      if (cfg.runeShield) {
        const glyphs = this.getRuneGlyphCanvases();
        const sy = -drawH * 0.47;
        const rX = drawW * 0.5;
        const rY = drawH * 0.48;
        const breakRem = !calmLocomotion ? cr.runeBreakT || 0 : 0;
        const vis = cr.runeVis ?? 1;

        if (breakRem > 0.01) {
          const p = 1 - Math.max(0, Math.min(1, breakRem / 0.4));
          const fade = Math.max(0, 1 - p);
          const skinFade = fade * fade;
          const baseTurn = cr.runeBreakTurn ?? 0;
          ctx.save();
          if (skinFade > 0.02) {
            ctx.fillStyle = `rgba(45, 212, 191, ${(skinFade * 0.05).toFixed(3)})`;
            ctx.strokeStyle = `rgba(94, 234, 212, ${(skinFade * 0.34).toFixed(3)})`;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.ellipse(0, sy, rX * (1 + p * 0.14), rY * (1 + p * 0.1), 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          ctx.globalAlpha *= fade;
          for (let k = 0; k < 8; k++) {
            const a = baseTurn + (k * Math.PI) / 4;
            const spreadX = rX * (1 + p * 0.34);
            const spreadY = rY * (1 + p * 0.24);
            const driftX = ((k % 3) - 1) * 4.5 * p;
            const driftY = p * 9 + p * p * 24;
            const mx = Math.cos(a) * spreadX + driftX;
            const my = sy + Math.sin(a) * spreadY + driftY;
            const rot = (k % 2 === 0 ? 1 : -1) * p * 0.42;
            const gCanvas = glyphs[k];
            ctx.save();
            ctx.translate(mx, my);
            ctx.rotate(rot);
            ctx.drawImage(gCanvas, -gCanvas.width * 0.5, -gCanvas.height * 0.5);
            ctx.restore();
          }
          ctx.restore();
        } else if (vis > 0.02) {
          const glint = calmLocomotion ? 0 : Math.sin((Math.max(0, Math.min(0.4, cr.runeGlint || 0)) / 0.4) * Math.PI);
          ctx.save();
          ctx.fillStyle = `rgba(45, 212, 191, ${(vis * (0.045 + glint * 0.055)).toFixed(3)})`;
          ctx.strokeStyle = `rgba(94, 234, 212, ${(vis * (0.34 + glint * 0.24)).toFixed(3)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(0, sy, rX, rY, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.globalAlpha *= Math.min(1, vis * (0.88 + glint * 0.12));
          const turn = calmLocomotion ? 0 : (this.clock * Math.PI * 2) / 16;
          for (let k = 0; k < 8; k++) {
            const a = turn + (k * Math.PI) / 4;
            const mx = Math.cos(a) * rX;
            const my = sy + Math.sin(a) * rY;
            const gCanvas = glyphs[k];
            ctx.drawImage(gCanvas, mx - gCanvas.width * 0.5, my - gCanvas.height * 0.5);
          }
          ctx.restore();
        }
      }

      // S-365 look: thin blue shell ring around the Skyport Overlord's body so a student sees its shell;
      // softens and brightens smoothly for ~0.3s when a hit is cut by the shell (never flashes, no shadowBlur).
      if (cr.type === 'overlord') {
        const sx = 0;
        const sy = -drawH * 0.47;
        const srX = drawW * 0.45;
        const srY = drawH * 0.46;
        const shRem = Math.max(0, Math.min(1, (cr.shieldShimmerTimer || 0) / 0.3));
        const brighten = shRem > 0 ? Math.sin((1 - shRem) * Math.PI) : 0;

        ctx.save();
        // Faint translucent blue dome tint
        ctx.fillStyle = `rgba(96, 165, 250, ${(0.045 + brighten * 0.085).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(sx, sy, srX, srY, 0, 0, Math.PI * 2);
        ctx.fill();

        // Soft outer blue halo around the shell ring
        ctx.strokeStyle = `rgba(56, 189, 248, ${(0.24 + brighten * 0.28).toFixed(3)})`;
        ctx.lineWidth = 4.4 + brighten * 2.2;
        ctx.beginPath();
        ctx.ellipse(sx, sy, srX, srY, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Crisp thin blue shell ring (brightens softly toward pale ice-blue when cutting a hit)
        ctx.strokeStyle =
          brighten > 0.05
            ? `rgba(224, 242, 254, ${(0.66 + brighten * 0.3).toFixed(3)})`
            : 'rgba(147, 197, 253, 0.74)';
        ctx.lineWidth = 1.9 + brighten * 1.1;
        ctx.beginPath();
        ctx.ellipse(sx, sy, srX, srY, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if ((cr.shieldShimmerTimer || 0) > 0 && !calmLocomotion && cr.type !== 'overlord' && cr.type !== 'vaultkeeper') {
        const progress = 1 - Math.max(0, Math.min(1, (cr.shieldShimmerTimer || 0) / 0.36));
        const fade = Math.sin(progress * Math.PI);
        if (cr.type === 'hoverbot' || cr.type === 'riotmech') {
          // S-294 / S-310 look: quick pale blue shimmer sweeping across the Hover Bot / Riot Mech energy shell when it halves a hit (no flashing; off in calm motion)
          const sx = 0;
          const sy = -drawH * 0.46;
          const srX = drawW * 0.46;
          const srY = drawH * 0.46;
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(sx, sy, srX, srY, 0, 0, Math.PI * 2);
          ctx.clip();
          const sweepX = sx - srX + progress * (srX * 2.2);
          const sheen = ctx.createLinearGradient(sweepX - 16, sy - srY, sweepX + 16, sy + srY);
          sheen.addColorStop(0, 'rgba(56, 189, 248, 0)');
          sheen.addColorStop(0.5, `rgba(224, 242, 254, ${(0.76 * fade).toFixed(3)})`);
          sheen.addColorStop(1, 'rgba(14, 165, 233, 0)');
          ctx.fillStyle = sheen;
          ctx.fillRect(sx - srX - 2, sy - srY - 2, srX * 2 + 4, srY * 2 + 4);
          ctx.restore();
          ctx.save();
          ctx.strokeStyle = `rgba(56, 189, 248, ${(0.72 * fade).toFixed(3)})`;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(sx, sy, srX, srY, 0, -Math.PI * 0.72, Math.PI * 0.72);
          ctx.stroke();
          ctx.restore();
        } else if (cr.type === 'riftchampion') {
          // S-529 look: when a shot is cut by the Rift Champion's shell, its round shield edge shines softly once (zero shadowBlur, off in calm motion).
          const sx = -drawW * 0.28;
          const sy = -drawH * 0.36;
          const srx = drawW * 0.215;
          const sry = drawH * 0.195;
          ctx.save();
          ctx.strokeStyle = `rgba(186, 230, 253, ${(0.42 * fade).toFixed(3)})`;
          ctx.lineWidth = 4.6;
          ctx.beginPath();
          ctx.ellipse(sx, sy, srx, sry, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = `rgba(224, 242, 254, ${(0.86 * fade).toFixed(3)})`;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.ellipse(sx, sy, srx, sry, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = `rgba(221, 214, 254, ${(0.55 * fade).toFixed(3)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(sx, sy, srx * 0.54, sry * 0.54, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else {
          // S-255 / S-472 / S-486 look: sleek glass diagonal sheen gliding across Obsidian Knight's, Mirror Knight's, and Shade Lord's front shield (no brighter, no flashing; off in calm motion)
          const isShade = cr.type === 'shadelord';
          const sx = isShade ? drawW * 0.33 : drawW * 0.14;
          const sy = isShade ? -drawH * 0.45 : -drawH * 0.43;
          const sw = isShade ? drawW * 0.14 : drawW * 0.19;
          const sh = isShade ? drawH * 0.16 : drawH * 0.28;
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(sx, sy, sw, sh, 0, 0, Math.PI * 2);
          ctx.clip();
          const sweepY = sy - sh + progress * (sh * 2.1);
          const sheen = ctx.createLinearGradient(sx - sw, sweepY - 12, sx + sw, sweepY + 12);
          sheen.addColorStop(0, 'rgba(216, 180, 254, 0)');
          sheen.addColorStop(0.5, `rgba(243, 232, 255, ${(0.72 * fade).toFixed(3)})`);
          sheen.addColorStop(1, 'rgba(192, 132, 252, 0)');
          ctx.fillStyle = sheen;
          ctx.fillRect(sx - sw - 2, sy - sh - 2, sw * 2 + 4, sh * 2 + 4);
          ctx.restore();
          ctx.save();
          ctx.strokeStyle = `rgba(216, 180, 254, ${(0.58 * fade).toFixed(3)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(sx, sy, sw, sh, 0, -Math.PI * 0.45, Math.PI * 0.45);
          ctx.stroke();
          ctx.restore();
        }
      }

      // S-320 look-only: small spark on Storm Mech's metal coat that fades smoothly over ~0.3s when a zap reaches it (no flashing)
      if (cr.type === 'stormmech' && (cr.zapSparkTimer || 0) > 0) {
        const sparkAlpha = Math.max(0, Math.min(1, (cr.zapSparkTimer || 0) / 0.3));
        const sx = 0;
        const sy = -drawH * 0.48;
        ctx.save();
        ctx.globalAlpha = sparkAlpha * 0.92;
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (calmLocomotion) {
          // Steady 4-point pale-blue spark glint fading out smoothly
          ctx.moveTo(sx - 9, sy);
          ctx.lineTo(sx + 9, sy);
          ctx.moveTo(sx, sy - 9);
          ctx.lineTo(sx, sy + 9);
        } else {
          // Small crisp forked coat spark (3 short pale-blue forks across the armor chest)
          ctx.moveTo(sx - 10, sy - 4);
          ctx.lineTo(sx - 3, sy - 1);
          ctx.lineTo(sx + 2, sy - 9);
          ctx.moveTo(sx - 2, sy + 1);
          ctx.lineTo(sx + 6, sy + 4);
          ctx.lineTo(sx + 11, sy + 1);
          ctx.moveTo(sx, sy + 2);
          ctx.lineTo(sx - 5, sy + 9);
        }
        ctx.stroke();
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (cr.foamTimer > 0) {
        this.drawCreatureCrystals(ctx, cr, sprite.canvas, drawW, drawH);
      }

      ctx.restore();
    } else {
      ctx.fillStyle =
        cr.type === 'cinderimp' || cr.type === 'ironwarden'
          ? '#fb923c'
          : cr.type === 'galewraith' || cr.type === 'rimehound'
          ? '#67e8f9'
          : cr.type === 'shellback' || cr.type === 'wyvern'
          ? '#7e22ce'
          : cr.type === 'cragtroll'
          ? '#65a30d'
          : cr.type === 'shieldbearer' || cr.type === 'shrieker' || cr.type === 'weaver'
          ? '#f59e0b'
          : cr.type === 'wisp' || cr.type === 'bat'
          ? '#e879f9'
          : '#4d7c0f';
      ctx.beginPath();
      ctx.arc(0, -24 + bodyBobY, cfg.isBoss ? 32 : 20, 0, Math.PI * 2);
      ctx.fill();
      if (cr.foamTimer > 0) {
        ctx.save();
        ctx.translate(0, bodyBobY);
        this.drawCreatureCrystals(ctx, cr, null, drawW, drawH);
        ctx.restore();
      }
    }

    // Crisp frozen crystal diamond sheath (skipped for Shock Trap stuns, which draw electric sparks instead)
    if (isFrozen && !cr.shockStunned && !cr.timeLocked) {
      const sheathW = cfg.isBoss ? 36 : 24;
      ctx.strokeStyle = '#bae6fd';
      ctx.fillStyle = 'rgba(125, 211, 252, 0.28)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -drawH + bodyBobY - 2);
      ctx.lineTo(sheathW, -drawH * 0.45 + bodyBobY);
      ctx.lineTo(sheathW * 0.68, 4 + bodyBobY);
      ctx.lineTo(-sheathW * 0.68, 4 + bodyBobY);
      ctx.lineTo(-sheathW, -drawH * 0.45 + bodyBobY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Woven hemp rope-net wrap draped over creatures snared by a Net Boat
    if ((cr.netVisualTimer || 0) > 0) {
      const netAlpha = Math.min(0.9, (cr.netVisualTimer || 0) / 0.25);
      const barbed = (cr.netBarbedTimer || 0) > 0;
      const rx = Math.max(18, Math.min(48, drawW * 0.36));
      const ry = Math.max(14, Math.min(42, drawH * 0.36));
      const cy = -drawH * 0.44 + bodyBobY;

      ctx.save();
      ctx.globalAlpha = netAlpha;
      ctx.translate(0, cy);

      // Clip woven diamond grid cleanly inside the net drape oval
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.save();
      ctx.clip();

      const step = 9;
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = 'rgba(62, 41, 18, 0.72)';
      ctx.beginPath();
      for (let d = -rx - ry; d <= rx + ry; d += step) {
        ctx.moveTo(d - ry, -ry);
        ctx.lineTo(d + ry, ry);
        ctx.moveTo(d + ry, -ry);
        ctx.lineTo(d - ry, ry);
      }
      ctx.stroke();

      ctx.lineWidth = 1.4;
      ctx.strokeStyle = barbed ? '#f3d5a5' : '#e7c994';
      ctx.stroke();

      // Glinting metal barbs at knots for Barbed Nets specialty
      if (barbed) {
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 1;
        for (let bx = -rx + 6; bx <= rx - 6; bx += step * 1.4) {
          for (let by = -ry + 6; by <= ry - 6; by += step * 1.4) {
            ctx.beginPath();
            ctx.moveTo(bx, by - 3);
            ctx.lineTo(bx + 2.5, by);
            ctx.lineTo(bx, by + 3);
            ctx.lineTo(bx - 2.5, by);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        }
      }
      ctx.restore();

      // Outer rope rim + 4 weighted corner sinkers
      ctx.strokeStyle = '#5c3d1e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = barbed ? '#fca5a5' : '#e7c994';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const corners: [number, number][] = [
        [-rx * 0.78, -ry * 0.62],
        [rx * 0.78, -ry * 0.62],
        [-rx * 0.78, ry * 0.62],
        [rx * 0.78, ry * 0.62],
      ];
      for (const [cx, cwy] of corners) {
        ctx.fillStyle = barbed ? '#94a3b8' : '#475569';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cwy, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Crisp HP bar (elevated for flying creatures, wider & golden-rimmed for bosses)
    const barW = cfg.isBoss
      ? 84
      : cr.type === 'airship' || cr.type === 'gunship'
      ? 66
      : cr.type === 'brute' || cr.type === 'shieldbearer' || cr.type === 'cragtroll' || cr.type === 'shellback' || cr.type === 'riotmech' || cr.type === 'stormmech' || cr.type === 'runegolem' || cr.type === 'gildedbeetle' || cr.type === 'voidhulk' || cr.type === 'rifthydra'
      ? 60
      : cr.type === 'shrieker' || cr.type === 'weaver' || cr.type === 'wyvern'
      ? 54
      : cr.type === 'wisp' || cr.type === 'glyphwisp' || cr.type === 'nullswarm' || cr.type === 'bat' || cr.type === 'eelstrike' || cr.type === 'tiderunner'
      ? 44
      : 52;
    const barH = cfg.isBoss ? 8 : 6;
    let barY =
      -drawH -
      12 -
      hopLift +
      (cr.type === 'bat' || cr.type === 'shrieker' || cr.type === 'wyvern' || cr.type === 'skyglider' || cr.type === 'jettrooper' || cr.type === 'cloudray' || cr.type === 'airship' || cr.type === 'gundrone' || cr.type === 'gunship' || cr.type === 'vaultdrake' || cr.type === 'prismdrake'
        ? -22
        : cr.type === 'wisp' || cr.type === 'weaver' || cr.type === 'hoverbot'
        ? -12
        : cfg.isBoss
        ? -8
        : 0);
    // S-442: near the top of the map the Vault Keeper's name and health bar slide down, so the top bar never covers them.
    if (cr.type === 'vaultkeeper' || cr.type === 'heartrift') {
      const nameTop = this.worldToScreen(cr.x, cr.y + barY - 20).y;
      const perUnit = (this.worldToScreen(cr.x, cr.y + 100).y - this.worldToScreen(cr.x, cr.y).y) / 100;
      if (perUnit > 0 && nameTop < 46) barY += (46 - nameTop) / perUnit;
    }
    const ratio = Math.max(0, Math.min(1, cr.hp / Math.max(1, cr.maxHp)));

    if (cfg.isBoss) {
      const bossTitle = cfg.name.replace(/^The\s+/i, '').toUpperCase();
      ctx.font = '800 13px Lexend, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      ctx.strokeText(bossTitle, 0, barY - 4);
      ctx.fillStyle =
        cr.type === 'ironwarden'
          ? '#fb923c'
          : cr.type === 'frostwyrm'
          ? '#7dd3fc'
          : '#fbbf24';
      ctx.fillText(bossTitle, 0, barY - 4);
    }

    ctx.fillStyle = cfg.isBoss ? '#fbbf24' : '#0f172a';
    this.roundRect(ctx, -barW / 2 - 2, barY - 2, barW + 4, barH + 4, 4);
    ctx.fill();

    if (cfg.isBoss) {
      ctx.fillStyle = '#0f172a';
      this.roundRect(ctx, -barW / 2 - 0.5, barY - 0.5, barW + 1, barH + 1, 3);
      ctx.fill();
    }

    ctx.fillStyle =
      cr.type === 'ironwarden'
        ? '#fb923c'
        : cfg.isBoss
        ? '#c084fc'
        : ratio > 0.35
        ? '#fb7185'
        : '#ef4444';
    if (ratio > 0) {
      this.roundRect(ctx, -barW / 2, barY, Math.max(4, barW * ratio), barH, 3);
      ctx.fill();
    }

    // Armored / Aegis shield emblem beside HP bar (glows amber while protected, cyan cracked when shredded)
    if ((cfg.armor || 0) > 0 || cr.shieldTimer > 0) {
      const sx = -barW / 2 - 11;
      const sy = barY + barH / 2;
      const shredded = cr.armorShredTimer > 0;
      ctx.save();
      ctx.fillStyle = shredded ? '#22d3ee' : '#f59e0b';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 6);
      ctx.lineTo(sx + 5.5, sy - 3.5);
      ctx.lineTo(sx + 4.5, sy + 2.5);
      ctx.lineTo(sx, sy + 6);
      ctx.lineTo(sx - 4.5, sy + 2.5);
      ctx.lineTo(sx - 5.5, sy - 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (shredded) {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(sx - 2, sy - 3.5);
        ctx.lineTo(sx + 1, sy);
        ctx.lineTo(sx - 1, sy + 3.5);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Compact color-coded resistance pips to the right of the HP bar (max 2 primary traits)
    const resistBadges: Array<{ color: string; stroke: string; glyph: string }> = [];
    if ((cfg.slowResist || 0) >= 0.45) {
      resistBadges.push({ color: '#0284c7', stroke: '#bae6fd', glyph: 'I' });
    }
    if ((cfg.gravityResist || 0) >= 0.65) {
      resistBadges.push({ color: '#7e22ce', stroke: '#e9d5ff', glyph: 'G' });
    }
    if ((cfg.fireResist || 0) >= 0.45) {
      resistBadges.push({ color: '#c2410c', stroke: '#fed7aa', glyph: 'F' });
    }
    if ((cfg.electricResist || 0) >= 0.45) {
      resistBadges.push({ color: '#a16207', stroke: '#fef08a', glyph: 'Z' });
    }
    if ((cfg.arrowResist || 0) >= 0.4) {
      resistBadges.push({ color: '#475569', stroke: '#e2e8f0', glyph: 'A' });
    }
    if (resistBadges.length > 0) {
      const shown = resistBadges.slice(0, 2);
      ctx.save();
      ctx.font = '800 8px Lexend, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      shown.forEach((b, idx) => {
        const bx = barW / 2 + 9 + idx * 12;
        const by = barY + barH / 2;
        ctx.fillStyle = b.color;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx, by, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = b.stroke;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.fillText(b.glyph, bx, by + 0.5);
      });
      ctx.restore();
    }

    ctx.restore();
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D) {
    for (const p of this.projectiles) {
      if (p.kind === 'nova' && p.sourceDef?.type === 'fortress') {
        // S-529 look (replaces S-526 look): round ball of pale gold light with a crisp dark bronze edge stamped from a cached offscreen sprite
        // (Dawn Fortress 'a' larger, Final Light 'b' smaller & denser), in a high calm arc with a soft landing shadow where it will land. No blink.
        const variant: 'base' | 'a' | 'b' = p.sourceDef.spec === 'a' ? 'a' : p.sourceDef.spec === 'b' ? 'b' : 'base';
        const orb = this.getFortressOrbSprite(variant);
        const prog = Math.max(0, Math.min(1, p.progress));
        const shadowRx = (variant === 'a' ? 25 : variant === 'b' ? 16.5 : 20.5) * (1.28 - prog * 0.28);
        const shadowRy = shadowRx * 0.52;
        ctx.save();
        ctx.fillStyle = `rgba(41, 28, 8, ${(this.isCalmMotion() ? 0.22 : 0.1 + 0.26 * prog).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(p.tx, p.ty + 8, shadowRx, shadowRy, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(orb, p.x - orb.width * 0.5, p.y - orb.height * 0.5);
        ctx.restore();
        continue;
      }
      if (p.kind === 'nova') {
        // S-508 look (replaces S-505 look): dark smoky glass sphere with pale blue-white core and dark edge
        // stamped from a cached offscreen sprite (Supernova 'a' slightly larger, Nova Shell 'b' smaller & denser),
        // plus a soft landing shadow on the ground where it will land. Never blinks, zero shadowBlur.
        const variant: 'base' | 'a' | 'b' = p.sourceDef?.spec === 'a' ? 'a' : p.sourceDef?.spec === 'b' ? 'b' : 'base';
        const shell = this.getNovaShellSprite(variant);
        const prog = Math.max(0, Math.min(1, p.progress));
        const shadowRx = (variant === 'a' ? 24 : variant === 'b' ? 17 : 20) * (1.28 - prog * 0.28);
        const shadowRy = shadowRx * 0.52;
        ctx.save();
        ctx.fillStyle = `rgba(15, 23, 42, ${(this.isCalmMotion() ? 0.22 : 0.1 + 0.26 * prog).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(p.tx, p.ty + 8, shadowRx, shadowRy, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(shell, p.x - shell.width * 0.5, p.y - shell.height * 0.5);
        ctx.restore();
        continue;
      }
      if (p.kind === 'starfall') {
        // S-486 look (replaces S-483 look): thin pale gold streaks with a crisp dark brown edge (high contrast on pale roads)
        // fall straight down and land together: three over the blast, five thinner ones for Meteor Rain, one long thick streak for Star Spear.
        // Calm motion: still streaks standing where they will land. Never blink, no shadowBlur.
        const spec = p.sourceDef?.spec;
        const calm = this.isCalmMotion();
        const r = p.splashRadius || 0;
        const spots: Array<[number, number]> =
          spec === 'b'
            ? [[0, 0]]
            : spec === 'a'
            ? [[0, 0], [-0.62, -0.2], [0.6, 0.18], [-0.24, 0.44], [0.28, -0.46]]
            : [[0, 0], [-0.55, 0.16], [0.52, -0.18]];
        const long = spec === 'b' ? 86 : spec === 'a' ? 48 : 56;
        const wide = spec === 'b' ? 5.2 : spec === 'a' ? 2.2 : 2.8;
        const up = calm ? 0 : (1 - Math.min(1, p.progress)) * 260;
        ctx.save();
        ctx.lineCap = 'round';
        for (const [ox, oy] of spots) {
          const x = p.tx + ox * r;
          const y = p.ty + oy * r - up;
          // Crisp dark-brown outline so pale gold stands out clearly on the pale road (>= 2.4 contrast)
          ctx.strokeStyle = '#4a2906';
          ctx.lineWidth = wide + 3.4;
          ctx.beginPath();
          ctx.moveTo(x, y - long);
          ctx.lineTo(x, y);
          ctx.stroke();

          // Warm pale-gold body
          ctx.strokeStyle = '#fde68a';
          ctx.lineWidth = wide;
          ctx.beginPath();
          ctx.moveTo(x, y - long * 0.95);
          ctx.lineTo(x, y);
          ctx.stroke();

          // Bright ivory inner core along the lower two-thirds of the falling star
          ctx.strokeStyle = '#fffbeb';
          ctx.lineWidth = Math.max(1.0, wide * 0.42);
          ctx.beginPath();
          ctx.moveTo(x, y - long * 0.65);
          ctx.lineTo(x, y - 0.5);
          ctx.stroke();

          // Crisp pointed starhead tip (dark-brown rim + pale-gold spearhead)
          const tipW = spec === 'b' ? 5.6 : spec === 'a' ? 2.8 : 3.4;
          const tipH = spec === 'b' ? 11 : spec === 'a' ? 5.5 : 6.8;
          ctx.fillStyle = '#fde68a';
          ctx.strokeStyle = '#4a2906';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(x, y + tipH * 0.45);
          ctx.lineTo(x - tipW, y - tipH * 0.55);
          ctx.lineTo(x, y - tipH * 0.95);
          ctx.lineTo(x + tipW, y - tipH * 0.55);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
        continue;
      }
      if (p.kind === 'photon') {
        // S-455 look (was S-452 look): slow, round ball of pale gold light with a soft edge and a short soft tail (no tail in calm motion).
        // Photon Burst (spec 'a'): bigger ball. Photon Lance (spec 'b'): smaller, brighter ball. Never blinks.
        const calm = this.isCalmMotion();
        const variant: 'base' | 'a' | 'b' =
          p.sourceDef?.spec === 'a' ? 'a' : p.sourceDef?.spec === 'b' ? 'b' : 'base';
        const tailScale = variant === 'a' ? 1.28 : variant === 'b' ? 0.78 : 1.0;
        ctx.save();
        if (!calm && p.trailPts && p.trailPts.length >= 2) {
          const pts = p.trailPts;
          ctx.lineCap = 'round';
          for (let i = 1; i < pts.length; i++) {
            const frac = i / pts.length;
            ctx.strokeStyle = `rgba(251, 191, 36, ${(frac * 0.22).toFixed(3)})`;
            ctx.lineWidth = (2.6 + frac * 10.5) * tailScale;
            ctx.beginPath();
            ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
            ctx.lineTo(pts[i].x, pts[i].y);
            ctx.stroke();

            ctx.strokeStyle = `rgba(255, 251, 235, ${(frac * (variant === 'b' ? 0.56 : 0.42)).toFixed(3)})`;
            ctx.lineWidth = (1.1 + frac * 4.8) * tailScale;
            ctx.beginPath();
            ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
            ctx.lineTo(pts[i].x, pts[i].y);
            ctx.stroke();
          }
          const last = pts[pts.length - 1];
          ctx.strokeStyle = variant === 'b' ? 'rgba(255, 251, 235, 0.58)' : 'rgba(254, 243, 199, 0.46)';
          ctx.lineWidth = 5.4 * tailScale;
          ctx.beginPath();
          ctx.moveTo(last.x, last.y);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }
        const orb = this.getPhotonOrbSprite(variant);
        ctx.drawImage(orb, p.x - orb.width * 0.5, p.y - orb.height * 0.5);
        ctx.restore();
        continue;
      }
      if (p.kind === 'plasma') {
        // S-281 look (was S-279 look): heavy blue-white ball of plasma with a short tapered trail
        const calm = this.isCalmMotion();
        ctx.save();
        if (!calm && p.trailPts && p.trailPts.length >= 2) {
          const pts = p.trailPts;
          ctx.lineCap = 'round';
          for (let i = 1; i < pts.length; i++) {
            const frac = i / pts.length;
            ctx.strokeStyle = `rgba(56, 189, 248, ${(frac * 0.42).toFixed(3)})`;
            ctx.lineWidth = 4 + frac * 11;
            ctx.beginPath();
            ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
            ctx.lineTo(pts[i].x, pts[i].y);
            ctx.stroke();

            ctx.strokeStyle = `rgba(224, 242, 254, ${(frac * 0.65).toFixed(3)})`;
            ctx.lineWidth = 1.8 + frac * 5.2;
            ctx.beginPath();
            ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
            ctx.lineTo(pts[i].x, pts[i].y);
            ctx.stroke();
          }
          const last = pts[pts.length - 1];
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.moveTo(last.x, last.y);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }
        ctx.translate(p.x, p.y);
        // Outer luminous blue halo
        const halo = ctx.createRadialGradient(0, 0, 3, 0, 0, 23);
        halo.addColorStop(0, '#ffffff');
        halo.addColorStop(0.34, '#e0f2fe');
        halo.addColorStop(0.62, 'rgba(56, 189, 248, 0.78)');
        halo.addColorStop(1, 'rgba(2, 132, 199, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, 23, 0, Math.PI * 2);
        ctx.fill();
        // Dense white-hot plasma core with crisp cyan rim
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Two smooth orbiting energy arcs around the heavy ball (static in calm motion)
        const spin = calm ? 0.5 : this.clock * 5.2;
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, 14, spin, spin + Math.PI * 0.65);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 14, spin + Math.PI, spin + Math.PI * 1.65);
        ctx.stroke();
        ctx.restore();
        continue;
      }
      if (p.kind === 'ember') {
        const calm = this.isCalmMotion();
        ctx.save();
        if (p.look === 'ember_b') {
          // S-243 look: Cinder Repeater — small quick shell on flat arc with thin bright trail
          if (!calm) {
            const vx = p.tx - p.sx;
            const vy = p.ty - p.sy - Math.cos(p.progress * Math.PI) * Math.PI * p.arcHeight;
            const vLen = Math.hypot(vx, vy) || 1;
            const tailX = p.x - (vx / vLen) * 34;
            const tailY = p.y - (vy / vLen) * 34;
            const tGrad = ctx.createLinearGradient(tailX, tailY, p.x, p.y);
            tGrad.addColorStop(0, 'rgba(251, 146, 60, 0)');
            tGrad.addColorStop(0.6, 'rgba(254, 240, 138, 0.75)');
            tGrad.addColorStop(1, '#ffffff');
            ctx.strokeStyle = tGrad;
            ctx.lineWidth = 2.4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(tailX, tailY);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
          }
          ctx.translate(p.x, p.y);
          const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 13);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.45, '#fde047');
          grad.addColorStop(1, 'rgba(249, 115, 22, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.strokeStyle = '#9a3412';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, 0, 5.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          continue;
        }

        // S-243 look: short ember trail for L3 and Inferno Mortar (skipped in calm motion)
        if (!calm && (p.look === 'ember_l3' || p.look === 'ember_a')) {
          const steps = p.look === 'ember_a' ? 5 : 4;
          for (let step = 1; step <= steps; step++) {
            const tp = Math.max(0, p.progress - step * 0.048);
            const tx = p.sx + (p.tx - p.sx) * tp;
            const ty = p.sy + (p.ty - p.sy) * tp - Math.sin(tp * Math.PI) * p.arcHeight;
            ctx.fillStyle =
              step % 2 === 1
                ? `rgba(254, 240, 138, ${(0.55 - step * 0.09).toFixed(2)})`
                : `rgba(249, 115, 22, ${(0.5 - step * 0.08).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(tx, ty, Math.max(2.2, (p.look === 'ember_a' ? 8.5 : 6.2) - step * 1.1), 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.translate(p.x, p.y);
        const isInferno = p.look === 'ember_a';
        const auraR = isInferno ? 36 : p.look === 'ember_l3' ? 29 : p.look === 'ember_l2' ? 25 : 22;
        const coreR = isInferno ? 13.5 : p.look === 'ember_l3' ? 11.2 : p.look === 'ember_l2' ? 9.6 : 8.5;

        // Glowing fiery aura
        const grad = ctx.createRadialGradient(0, 0, 3, 0, 0, auraR);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.35, '#fbbf24');
        grad.addColorStop(0.75, isInferno ? '#dc2626' : '#ea580c');
        grad.addColorStop(1, 'rgba(234, 88, 12, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, auraR, 0, Math.PI * 2);
        ctx.fill();

        // Molten cannonball core (Inferno Mortar has dark crust + glowing lava seams)
        ctx.fillStyle = isInferno ? '#f97316' : '#fde68a';
        ctx.strokeStyle = isInferno ? '#450a0a' : '#7c2d12';
        ctx.lineWidth = isInferno ? 3.2 : 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, coreR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (isInferno) {
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(-2, -2, coreR * 0.48, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#7c2d12';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-coreR * 0.7, -coreR * 0.2);
          ctx.lineTo(coreR * 0.6, coreR * 0.35);
          ctx.moveTo(coreR * 0.25, -coreR * 0.72);
          ctx.lineTo(-coreR * 0.3, coreR * 0.65);
          ctx.stroke();
        }

        ctx.restore();
        continue;
      }

      if (p.kind === 'flame') {
        // S-187 / S-243 look: L1 base cone, L2/L3 longer brighter flame, Firestorm wider orange-red rolling cone, Blue Flame narrow blue with white-hot core
        const rawDx = p.x - p.sx;
        const rawDy = p.y - p.sy;
        const rawDist = Math.hypot(rawDx, rawDy);
        if (rawDist > 1) {
          const isBlue = p.look === 'flame_b' || p.color === '#60a5fa';
          const isStorm = p.look === 'flame_a';
          const isFlameL3 = p.look === 'flame_l3';
          const isFlameL2 = p.look === 'flame_l2';
          const lenScale = isFlameL3 ? 1.24 : isFlameL2 ? 1.1 : isStorm ? 1.12 : 1.0;
          const dx = rawDx * lenScale;
          const dy = rawDy * lenScale;
          const tipX = p.sx + dx;
          const tipY = p.sy + dy;
          const ux = rawDx / rawDist;
          const uy = rawDy / rawDist;
          const nx = -uy;
          const ny = ux;
          const calm = this.isCalmMotion();
          const flick = () => (calm ? 0 : (Math.random() * 2 - 1) * (isStorm ? 4.5 : isBlue ? 1.4 : 3));

          const rStart = isStorm ? 5.0 : isBlue ? 2.0 : isFlameL3 ? 3.2 : 2.5;
          const rTip = isStorm
            ? 24 + 14 * p.progress
            : isBlue
            ? 6.5 + 3.0 * p.progress
            : isFlameL3
            ? 13.5 + 7.5 * p.progress
            : isFlameL2
            ? 11.5 + 6 * p.progress
            : 10 + 5 * p.progress;
          const rMid = (rStart + rTip) * (isStorm ? 0.64 : 0.56);
          const mx = p.sx + dx * 0.55;
          const my = p.sy + dy * 0.55;

          const rMidL = Math.max(2, rMid + flick());
          const rMidR = Math.max(2, rMid + flick());
          const rTipL = Math.max(3, rTip + flick());
          const rTipR = Math.max(3, rTip + flick());

          ctx.save();
          // Outer fire cone
          const grad = ctx.createLinearGradient(p.sx, p.sy, tipX, tipY);
          if (isBlue) {
            grad.addColorStop(0, 'rgba(191, 219, 254, 0.94)');
            grad.addColorStop(0.5, 'rgba(37, 99, 235, 0.88)');
            grad.addColorStop(1, 'rgba(29, 78, 216, 0.52)');
          } else if (isStorm) {
            grad.addColorStop(0, 'rgba(254, 240, 138, 0.94)');
            grad.addColorStop(0.4, 'rgba(249, 115, 22, 0.9)');
            grad.addColorStop(0.78, 'rgba(220, 38, 38, 0.82)');
            grad.addColorStop(1, 'rgba(153, 27, 27, 0.55)');
          } else if (isFlameL3) {
            grad.addColorStop(0, 'rgba(255, 255, 240, 0.96)');
            grad.addColorStop(0.45, 'rgba(253, 224, 71, 0.9)');
            grad.addColorStop(1, 'rgba(234, 88, 12, 0.62)');
          } else {
            grad.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
            grad.addColorStop(0.5, 'rgba(249, 115, 22, 0.86)');
            grad.addColorStop(1, 'rgba(220, 38, 38, 0.54)');
          }
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(p.sx + nx * rStart, p.sy + ny * rStart);
          ctx.quadraticCurveTo(mx + nx * rMidL, my + ny * rMidL, tipX + nx * rTipL, tipY + ny * rTipL);
          ctx.quadraticCurveTo(
            tipX + ux * (rTip * 0.45),
            tipY + uy * (rTip * 0.45),
            tipX - nx * rTipR,
            tipY - ny * rTipR
          );
          ctx.quadraticCurveTo(mx - nx * rMidR, my - ny * rMidR, p.sx - nx * rStart, p.sy - ny * rStart);
          ctx.closePath();
          ctx.fill();

          // Narrow white-hot inner core for Blue Flame (and luminous inner tongue for L3)
          if (isBlue || isFlameL3) {
            const cStart = isBlue ? 1.1 : 1.8;
            const cTip = isBlue ? 2.8 + 1.2 * p.progress : 5.5 + 3 * p.progress;
            const cEndX = p.sx + dx * (isBlue ? 0.88 : 0.72);
            const cEndY = p.sy + dy * (isBlue ? 0.88 : 0.72);
            const cGrad = ctx.createLinearGradient(p.sx, p.sy, cEndX, cEndY);
            cGrad.addColorStop(0, '#ffffff');
            cGrad.addColorStop(0.7, isBlue ? 'rgba(240, 249, 255, 0.95)' : 'rgba(254, 249, 195, 0.88)');
            cGrad.addColorStop(1, isBlue ? 'rgba(186, 230, 253, 0.2)' : 'rgba(253, 224, 71, 0.15)');
            ctx.fillStyle = cGrad;
            ctx.beginPath();
            ctx.moveTo(p.sx + nx * cStart, p.sy + ny * cStart);
            ctx.lineTo(cEndX + nx * cTip, cEndY + ny * cTip);
            ctx.lineTo(cEndX + ux * (cTip * 0.9), cEndY + uy * (cTip * 0.9));
            ctx.lineTo(cEndX - nx * cTip, cEndY - ny * cTip);
            ctx.lineTo(p.sx - nx * cStart, p.sy - ny * cStart);
            ctx.closePath();
            ctx.fill();
          }

          // Rolling flame billows (Firestorm: 8 wide rolling orange-red billows; others: 6 puffs, Blue Flame: 4 tight puffs)
          const puffCount = isStorm ? 8 : isBlue ? 4 : 6;
          const puffAlpha = (isStorm ? 0.78 : 0.7) * (1 - p.progress * 0.4);
          ctx.globalAlpha = puffAlpha;
          for (let i = 0; i < puffCount; i++) {
            const frac = 0.25 + (i / Math.max(1, puffCount - 1)) * 0.75;
            const halfW = rStart + (rTip - rStart) * frac;
            const roll = isStorm && !calm ? Math.sin(p.progress * Math.PI * 2 + i * 1.1) * 4 : 0;
            const side =
              (i % 2 === 0 ? 1 : -1) * halfW * (isStorm ? 0.44 : 0.28) +
              (calm ? 0 : (Math.random() * 2 - 1) * 1.6);
            const rise = calm ? 0 : p.progress * (5 + i * 1.8);
            const puffX = p.sx + dx * frac + nx * side + ux * roll;
            const puffY = p.sy + dy * frac + ny * side + uy * roll - rise;
            const puffR = isStorm
              ? 8.5 + (i / Math.max(1, puffCount - 1)) * 9
              : isBlue
              ? 3.5 + (i / Math.max(1, puffCount - 1)) * 2.5
              : (isFlameL3 ? 6 : 5) + (i / Math.max(1, puffCount - 1)) * (isFlameL3 ? 6.5 : 5);
            const pGrad = ctx.createRadialGradient(puffX, puffY, puffR * 0.15, puffX, puffY, puffR);
            if (isBlue) {
              pGrad.addColorStop(0, '#ffffff');
              pGrad.addColorStop(0.55, '#60a5fa');
              pGrad.addColorStop(1, 'rgba(37, 99, 235, 0.1)');
            } else if (isStorm) {
              pGrad.addColorStop(0, '#fef08a');
              pGrad.addColorStop(0.5, '#f97316');
              pGrad.addColorStop(0.85, '#dc2626');
              pGrad.addColorStop(1, 'rgba(153, 27, 27, 0.1)');
            } else {
              pGrad.addColorStop(0, isFlameL3 ? '#ffffff' : '#fef08a');
              pGrad.addColorStop(0.62, isFlameL3 ? '#fbbf24' : '#f97316');
              pGrad.addColorStop(1, 'rgba(234, 88, 12, 0.12)');
            }
            ctx.fillStyle = pGrad;
            ctx.beginPath();
            ctx.arc(puffX, puffY, puffR, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        continue;
      }

      if (p.kind === 'rocket') {
        const calm = this.isCalmMotion();
        const isMissile = p.sourceDef?.type === 'missile';
        const isBunker = Boolean(p.armorShred) || p.sourceDef?.spec === 'b';
        const isClusterMissile = isMissile && p.sourceDef?.spec === 'a';

        if (isMissile) {
          // S-334 look: Missile Silo launches a longer, paler missile rising before arcing over, with a thin smoke trail (off in calm motion).
          // Bunker Missiles wear a dark red nose; Cluster Missiles wear subtle canister bands.
          ctx.save();
          if (!calm) {
            // Thin pale smoke trail along the rising arc
            const steps = 7;
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.34)';
            ctx.lineWidth = 2.6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            for (let step = 1; step <= steps; step++) {
              const tp = Math.max(0, p.progress - step * 0.032);
              const pt = this.computeMissilePos(p, tp);
              ctx.lineTo(pt.x, pt.y);
            }
            ctx.stroke();
            for (let step = 1; step <= 6; step++) {
              const tp = Math.max(0, p.progress - step * 0.036);
              const pt = this.computeMissilePos(p, tp);
              const alpha = 0.32 - step * 0.045;
              if (alpha <= 0.02) continue;
              const rad = 2.2 + step * 0.34;
              ctx.fillStyle =
                step === 1
                  ? `rgba(251, 146, 60, ${(alpha * 1.15).toFixed(2)})`
                  : `rgba(203, 213, 225, ${alpha.toFixed(2)})`;
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          const tPrev = Math.max(0, p.progress - 0.015);
          const tNext = Math.min(1, p.progress + 0.015);
          const p0 = this.computeMissilePos(p, tPrev);
          const p1 = this.computeMissilePos(p, tNext);
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.atan2(p1.y - p0.y, p1.x - p0.x));

          const bodyHalfW = isBunker ? 5.0 : 4.2;
          // Slim non-flashing exhaust tail (off in calm motion)
          if (!calm) {
            ctx.fillStyle = isBunker ? '#ea580c' : '#fb923c';
            ctx.beginPath();
            ctx.moveTo(-14, -bodyHalfW * 0.65);
            ctx.lineTo(-24, 0);
            ctx.lineTo(-14, bodyHalfW * 0.65);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.moveTo(-14, -bodyHalfW * 0.32);
            ctx.lineTo(-19, 0);
            ctx.lineTo(-14, bodyHalfW * 0.32);
            ctx.closePath();
            ctx.fill();
          }
          // Swept pale-steel tail fins
          ctx.fillStyle = '#94a3b8';
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 1.4;
          for (const dir of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(-6, dir * bodyHalfW);
            ctx.lineTo(-15, dir * (bodyHalfW + 4.4));
            ctx.lineTo(-14, dir * (bodyHalfW - 0.6));
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          // Longer, paler steel fuselage
          ctx.fillStyle = '#e2e8f0';
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(20, 0);
          ctx.lineTo(10, -bodyHalfW);
          ctx.lineTo(-14, -bodyHalfW);
          ctx.lineTo(-14, bodyHalfW);
          ctx.lineTo(10, bodyHalfW);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Subtle lower shading strip for cylindrical depth
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(-13, 0.4, 22, bodyHalfW - 1.1);
          // Nosecone: Bunker Missiles = dark red nose; Cluster = pale gold; Base = warm amber-slate
          ctx.fillStyle = isBunker ? '#991b1b' : isClusterMissile ? '#f59e0b' : '#64748b';
          ctx.beginPath();
          ctx.moveTo(19, 0);
          ctx.lineTo(9.5, -bodyHalfW + 0.6);
          ctx.lineTo(9.5, bodyHalfW - 0.6);
          ctx.closePath();
          ctx.fill();
          if (isBunker) {
            // Darker crimson lower shade on Bunker nosecone
            ctx.fillStyle = '#7f1d1d';
            ctx.beginPath();
            ctx.moveTo(19, 0);
            ctx.lineTo(9.5, 0);
            ctx.lineTo(9.5, bodyHalfW - 0.6);
            ctx.closePath();
            ctx.fill();
          }
          // Brass reinforcement bands (Cluster shows three crisp canister seams)
          ctx.fillStyle = '#d97706';
          ctx.fillRect(6.5, -bodyHalfW + 0.5, 2.4, (bodyHalfW - 0.5) * 2);
          if (isBunker) {
            ctx.fillRect(-3.5, -bodyHalfW + 0.5, 2.4, (bodyHalfW - 0.5) * 2);
          } else if (isClusterMissile) {
            ctx.fillStyle = '#475569';
            ctx.fillRect(2.2, -bodyHalfW + 0.7, 1.3, (bodyHalfW - 0.7) * 2);
            ctx.fillRect(-1.8, -bodyHalfW + 0.7, 1.3, (bodyHalfW - 0.7) * 2);
            ctx.fillRect(-5.8, -bodyHalfW + 0.7, 1.3, (bodyHalfW - 0.7) * 2);
          }
          ctx.restore();
          continue;
        }

        // S-248 look: iron rocket with brass bands and red-orange warhead (Bunker Buster heavier);
        // no trails or flame tail in calm motion, no flashing.
        const arc = p.arcHeight || 48;
        ctx.save();
        if (!calm) {
          const steps = isBunker ? 5 : 4;
          for (let step = 1; step <= steps; step++) {
            const tp = Math.max(0, p.progress - step * 0.042);
            const tx = p.sx + (p.tx - p.sx) * tp;
            const ty = p.sy + (p.ty - p.sy) * tp - Math.sin(tp * Math.PI) * arc;
            const alpha = (isBunker ? 0.42 : 0.34) - step * 0.065;
            if (alpha <= 0.02) continue;
            const rad = (isBunker ? 6.2 : 4.6) + step * (isBunker ? 0.65 : 0.45);
            ctx.fillStyle =
              step === 1
                ? `rgba(251, 146, 60, ${alpha.toFixed(2)})`
                : `rgba(120, 113, 108, ${alpha.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(tx, ty, rad, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        const vx = p.tx - p.sx;
        const vy = p.ty - p.sy - Math.cos(p.progress * Math.PI) * Math.PI * arc;
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.atan2(vy, vx));

        if (isBunker) {
          // Heavier Bunker Buster warhead: thicker dark-iron shell, twin brass bands, wide fins, crimson-orange nose
          if (!calm) {
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.moveTo(-13, -5.2);
            ctx.lineTo(-27, 0);
            ctx.lineTo(-13, 5.2);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.moveTo(-13, -2.8);
            ctx.lineTo(-21, 0);
            ctx.lineTo(-13, 2.8);
            ctx.closePath();
            ctx.fill();
          }
          // Heavy iron fins
          ctx.fillStyle = '#1c1917';
          ctx.strokeStyle = '#0c0a09';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-6, -6.5);
          ctx.lineTo(-14, -10.5);
          ctx.lineTo(-13, -5.5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-6, 6.5);
          ctx.lineTo(-14, 10.5);
          ctx.lineTo(-13, 5.5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Thick iron body + blunted armor-piercing warhead
          ctx.fillStyle = '#292524';
          ctx.strokeStyle = '#0c0a09';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(18, 0);
          ctx.lineTo(10, -7);
          ctx.lineTo(-13, -7);
          ctx.lineTo(-13, 7);
          ctx.lineTo(10, 7);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Red-orange armor-breaker nosecone
          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          ctx.moveTo(17, 0);
          ctx.lineTo(9, -6.2);
          ctx.lineTo(9, 6.2);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.moveTo(15, 0);
          ctx.lineTo(10, -3.6);
          ctx.lineTo(10, 3.6);
          ctx.closePath();
          ctx.fill();
          // Twin brass reinforcement bands
          ctx.fillStyle = '#d97706';
          ctx.fillRect(4, -6.4, 3.2, 12.8);
          ctx.fillRect(-5, -6.4, 3.2, 12.8);
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(4.4, -5.6, 2.4, 3.2);
          ctx.fillRect(-4.6, -5.6, 2.4, 3.2);
        } else {
          // Standard Rocket Launcher rocket: soot-iron casing, brass collar, red-orange tip
          if (!calm) {
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.moveTo(-10, -3.6);
            ctx.lineTo(-21, 0);
            ctx.lineTo(-10, 3.6);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.moveTo(-10, -1.9);
            ctx.lineTo(-16, 0);
            ctx.lineTo(-10, 1.9);
            ctx.closePath();
            ctx.fill();
          }
          // Compact tail fins
          ctx.fillStyle = '#334155';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(-4, -4.5);
          ctx.lineTo(-11, -7.8);
          ctx.lineTo(-10, -4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-4, 4.5);
          ctx.lineTo(-11, 7.8);
          ctx.lineTo(-10, 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Dark iron body
          ctx.fillStyle = '#475569';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          ctx.moveTo(14, 0);
          ctx.lineTo(6, -4.8);
          ctx.lineTo(-10, -4.8);
          ctx.lineTo(-10, 4.8);
          ctx.lineTo(6, 4.8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Red-orange tip
          ctx.fillStyle = '#ea580c';
          ctx.beginPath();
          ctx.moveTo(13, 0);
          ctx.lineTo(5.8, -4.1);
          ctx.lineTo(5.8, 4.1);
          ctx.closePath();
          ctx.fill();
          // Brass cap ring
          ctx.fillStyle = '#d97706';
          ctx.fillRect(2.6, -4.3, 2.8, 8.6);
        }
        ctx.restore();
        continue;
      }

      if (p.kind === 'cryo') {
        // S-235 / S-241 look: Ice Lance long ice spear or L1/L2/L3 scaled frost shell (no flashing)
        ctx.save();
        const calm = this.isCalmMotion();
        if (p.isLance) {
          const arc = p.arcHeight || 40;
          if (!calm) {
            for (let step = 1; step <= 4; step++) {
              const tp = Math.max(0, p.progress - step * 0.048);
              const tx = p.sx + (p.tx - p.sx) * tp;
              const ty = p.sy + (p.ty - p.sy) * tp - Math.sin(tp * Math.PI) * arc;
              const alpha = 0.42 - step * 0.085;
              const rad = 5.5 - step * 0.9;
              ctx.fillStyle =
                step % 2 === 1
                  ? `rgba(240, 249, 255, ${alpha.toFixed(2)})`
                  : `rgba(125, 211, 252, ${alpha.toFixed(2)})`;
              ctx.beginPath();
              ctx.arc(tx, ty, Math.max(1.8, rad), 0, Math.PI * 2);
              ctx.fill();
            }
          }
          // Exact tangent along parabolic flight path so the spear always points the way it flies
          const vx = p.tx - p.sx;
          const vy = p.ty - p.sy - Math.cos(p.progress * Math.PI) * Math.PI * arc;
          const ang = Math.atan2(vy, vx);
          ctx.translate(p.x, p.y);
          ctx.rotate(ang);
          // Long ice spear (~34px long x ~11px wide = ~3:1 ratio), pointed front, pale white-blue with dark blue edge
          const spearGrad = ctx.createLinearGradient(-16, 0, 18, 0);
          spearGrad.addColorStop(0, '#7dd3fc');
          spearGrad.addColorStop(0.55, '#e0f2fe');
          spearGrad.addColorStop(1, '#ffffff');
          ctx.fillStyle = spearGrad;
          ctx.strokeStyle = '#0369a1';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(18, 0);      // sharp spear tip
          ctx.lineTo(4, -5.5);    // upper blade shoulder
          ctx.lineTo(-14, -3.5);  // upper shaft
          ctx.lineTo(-17, -6);    // upper tail fin
          ctx.lineTo(-13, 0);     // tail notch
          ctx.lineTo(-17, 6);     // lower tail fin
          ctx.lineTo(-14, 3.5);   // lower shaft
          ctx.lineTo(4, 5.5);     // lower blade shoulder
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Crisp white center ice ridge
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-10, 0);
          ctx.lineTo(13, 0);
          ctx.stroke();
          ctx.restore();
          continue;
        }

        const shellScale = p.level && p.level >= 3 ? 1.3 : p.level === 2 ? 1.15 : 1.0;
        if (!calm) {
          for (let step = 1; step <= 4; step++) {
            const tp = Math.max(0, p.progress - step * 0.055);
            const tx = p.sx + (p.tx - p.sx) * tp;
            const ty = p.sy + (p.ty - p.sy) * tp - Math.sin(tp * Math.PI) * (p.arcHeight || 82);
            const alpha = 0.34 - step * 0.07;
            const rad = (7 - step * 1.1) * shellScale;
            ctx.fillStyle =
              step % 2 === 1
                ? `rgba(224, 242, 254, ${alpha.toFixed(2)})`
                : `rgba(125, 211, 252, ${alpha.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(tx, ty, Math.max(2, rad), 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.translate(p.x, p.y);
        // Subtle icy halo (steady pale blue, no flashing)
        ctx.fillStyle = 'rgba(186, 230, 253, 0.34)';
        ctx.beginPath();
        ctx.arc(0, 0, 12.5 * shellScale, 0, Math.PI * 2);
        ctx.fill();
        // Faceted ice shell body
        const grad = ctx.createRadialGradient(-2.5 * shellScale, -2.5 * shellScale, 1.5 * shellScale, 0, 0, 9 * shellScale);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.45, p.color || '#bae6fd');
        grad.addColorStop(1, '#38bdf8');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#0369a1';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        const pts = 6;
        for (let k = 0; k < pts; k++) {
          const ang = (k / pts) * Math.PI * 2 + p.progress * 3.2;
          const rad = (k % 2 === 0 ? 9.5 : 7.6) * shellScale;
          const px = Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Crisp white frost core glint
        ctx.fillStyle = '#f0f9ff';
        ctx.beginPath();
        ctx.arc(-2.5 * shellScale, -2.5 * shellScale, 2.5 * shellScale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }

      if (p.kind === 'mortar') {
        // S-183 / S-243 look: L1 round shell, L2/L3 bigger shell, Cluster splits into 5 small shells, Siege huge dark shell + looming ground shadow
        const calm = this.isCalmMotion();
        ctx.save();
        if (p.look === 'mortar_b') {
          // Heavy looming shadow on the ground under where the Siege shell will land
          const shadowR = 19 + 18 * (1 - p.progress);
          const shadowAlpha = 0.2 + 0.45 * p.progress;
          ctx.fillStyle = `rgba(15, 23, 42, ${shadowAlpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.ellipse(p.tx, p.ty + 6, shadowR, shadowR * 0.62, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = `rgba(148, 163, 184, ${(0.25 + 0.35 * p.progress).toFixed(2)})`;
          ctx.lineWidth = 2;
          ctx.stroke();

          // Huge dark siege shell
          ctx.translate(p.x, p.y);
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.arc(0, 0, 16.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Riveted iron band & steel highlight
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, 0, 11.5, -Math.PI * 0.78, -Math.PI * 0.18);
          ctx.stroke();
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.arc(-5.5, -5.5, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          continue;
        }

        if (p.look === 'mortar_a' && p.progress >= 0.58) {
          // Cluster Mortar splits into 5 small shells fanning out across the real blast area just before landing
          const splitT = Math.min(1, (p.progress - 0.58) / 0.42);
          const spreadR = (p.splashRadius || 80) * 0.62;
          for (let k = 0; k < 5; k++) {
            const ang = (k / 5) * Math.PI * 2 + 0.3;
            const ox = Math.cos(ang) * spreadR * splitT;
            const oy = Math.sin(ang) * spreadR * 0.68 * splitT;
            const bx = p.x + ox;
            const by = p.y + oy;
            if (!calm) {
              ctx.strokeStyle = 'rgba(186, 230, 253, 0.5)';
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.moveTo(p.x + ox * 0.55, p.y + oy * 0.55 - 10);
              ctx.lineTo(bx, by);
              ctx.stroke();
            }
            ctx.fillStyle = '#475569';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(bx, by, 5.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#bae6fd';
            ctx.beginPath();
            ctx.arc(bx - 1.5, by - 1.5, 1.6, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
          continue;
        }

        const shellR =
          p.look === 'mortar_l3' ? 12.2 : p.look === 'mortar_a' ? 11.2 : p.look === 'mortar_l2' ? 10.4 : 9;
        ctx.translate(p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = p.look === 'mortar_l3' ? 2.8 : 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, shellR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (p.look === 'mortar_a') {
          // Cluster seam lines showing the canister is packed with sub-shells
          ctx.strokeStyle = '#bae6fd';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-shellR * 0.72, 0);
          ctx.lineTo(shellR * 0.72, 0);
          ctx.moveTo(0, -shellR * 0.72);
          ctx.lineTo(0, shellR * 0.72);
          ctx.stroke();
        } else if (p.look === 'mortar_l3' || p.look === 'mortar_l2') {
          ctx.fillStyle = p.look === 'mortar_l3' ? '#bae6fd' : '#cbd5e1';
          ctx.beginPath();
          ctx.arc(-shellR * 0.3, -shellR * 0.3, shellR * 0.24, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        continue;
      }

      if (p.kind === 'flak') {
        // S-187 / S-243 look: L1 base shell, L2/L3 bigger shell, Storm bright cap, Seeker pointed tracking shell with red guiding light + curved smoke trail
        const calm = this.isCalmMotion();
        ctx.save();
        if (p.look === 'flak_b') {
          // Curved smoke trail following the flier (skipped in calm motion)
          if (!calm && p.trailPts && p.trailPts.length >= 2) {
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            for (let k = 1; k < p.trailPts.length; k++) {
              const frac = k / p.trailPts.length;
              ctx.strokeStyle = `rgba(203, 213, 225, ${(0.55 * frac).toFixed(2)})`;
              ctx.lineWidth = 2 + frac * 4.5;
              ctx.beginPath();
              ctx.moveTo(p.trailPts[k - 1].x, p.trailPts[k - 1].y);
              ctx.lineTo(p.trailPts[k].x, p.trailPts[k].y);
              ctx.stroke();
            }
          }
          const nextT = Math.min(1, p.progress + 0.05);
          let nx = p.sx + (p.tx - p.sx) * nextT;
          let ny = p.sy + (p.ty - p.sy) * nextT - Math.sin(nextT * Math.PI) * p.arcHeight;
          if (p.fanOffset) {
            const fdx = p.tx - p.sx;
            const fdy = p.ty - p.sy;
            const fdist = Math.max(1, Math.hypot(fdx, fdy));
            const nLat = Math.sin(nextT * Math.PI) * p.fanOffset;
            nx += (-fdy / fdist) * nLat;
            ny += (fdx / fdist) * nLat;
          }
          const ang = Math.atan2(ny - p.y, nx - p.x);
          ctx.translate(p.x, p.y);
          ctx.rotate(ang);
          // Tail fins
          ctx.fillStyle = '#475569';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(-11, 0);
          ctx.lineTo(-15, -6);
          ctx.lineTo(-7, -3.5);
          ctx.lineTo(-7, 3.5);
          ctx.lineTo(-15, 6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Heavy gunmetal seeker shell body
          ctx.fillStyle = '#334155';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(12, 0);
          ctx.lineTo(4, -5);
          ctx.lineTo(-10, -4.5);
          ctx.lineTo(-10, 4.5);
          ctx.lineTo(4, 5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Steady glowing red guiding light at nose (no blinking)
          const rGlow = ctx.createRadialGradient(11, 0, 1, 11, 0, 10);
          rGlow.addColorStop(0, '#ffffff');
          rGlow.addColorStop(0.35, '#ef4444');
          rGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = rGlow;
          ctx.beginPath();
          ctx.arc(11, 0, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fecaca';
          ctx.beginPath();
          ctx.arc(10.5, 0, 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          continue;
        }

        const vx = p.tx - p.sx;
        const vy = p.ty - p.sy - Math.cos(p.progress * Math.PI) * Math.PI * p.arcHeight;
        const vLen = Math.hypot(vx, vy) || 1;
        const isStorm = p.look === 'flak_a' || p.sourceDef?.spec === 'a';
        const shellR = p.look === 'flak_a' ? 10.5 : p.look === 'flak_l3' ? 10 : p.look === 'flak_l2' ? 9 : 8;

        if (!calm) {
          const tailLen = p.look === 'flak_a' ? 28 : p.look === 'flak_l3' ? 26 : 22;
          const tailX = p.x - (vx / vLen) * tailLen;
          const tailY = p.y - (vy / vLen) * tailLen;
          const trailGrad = ctx.createLinearGradient(tailX, tailY, p.x, p.y);
          trailGrad.addColorStop(0, isStorm ? 'rgba(253, 230, 138, 0)' : 'rgba(251, 191, 36, 0)');
          trailGrad.addColorStop(1, isStorm ? '#fde68a' : '#fbbf24');
          ctx.strokeStyle = trailGrad;
          ctx.lineWidth = p.look === 'flak_a' || p.look === 'flak_l3' ? 3.8 : 3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }

        // Dark steel shell body with near-black outline
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, shellR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (isStorm || p.look === 'flak_l3') {
          ctx.fillStyle = isStorm ? '#fde68a' : '#fbbf24';
          ctx.beginPath();
          ctx.arc(p.x, p.y, shellR * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        continue;
      }

      if (p.kind === 'acid') {
        const calm = this.isCalmMotion();
        ctx.save();
        if (p.look === 'acid_b') {
          // S-243 look: Melt Jet — thin bright green focused jet stream with drips
          const dx = p.x - p.sx;
          const dy = p.y - p.sy;
          const dist = Math.hypot(dx, dy);
          if (dist > 2) {
            const segStart = Math.max(0, 1 - 110 / dist);
            const jx = p.sx + dx * segStart;
            const jy = p.sy + dy * segStart;
            ctx.lineCap = 'round';
            ctx.strokeStyle = '#14532d';
            ctx.lineWidth = 6.2;
            ctx.beginPath();
            ctx.moveTo(jx, jy);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
            ctx.strokeStyle = '#4ade80';
            ctx.lineWidth = 3.6;
            ctx.beginPath();
            ctx.moveTo(jx, jy);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
            ctx.strokeStyle = '#dcfce7';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(jx, jy);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
            // Small hanging acid drips along the jet
            for (let d = 1; d <= 3; d++) {
              const frac = segStart + (1 - segStart) * (d / 4);
              const dripX = p.sx + dx * frac;
              const dripY = p.sy + dy * frac + (calm ? 5 : 4 + d * 2.4);
              ctx.fillStyle = '#4ade80';
              ctx.strokeStyle = '#14532d';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.arc(dripX, dripY, 2.3, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
          }
          // Bright focused jet tip
          ctx.fillStyle = '#bbf7d0';
          ctx.strokeStyle = '#14532d';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          continue;
        }

        if (p.look === 'acid_l3') {
          // S-243 look: Acid L3 — thicker multi-glob spray stream
          const vx = p.tx - p.sx;
          const vy = p.ty - p.sy - Math.cos(p.progress * Math.PI) * Math.PI * p.arcHeight;
          const vLen = Math.hypot(vx, vy) || 1;
          const ux = vx / vLen;
          const uy = vy / vLen;
          const nx = -uy;
          const ny = ux;
          const globs = [
            { back: 0, side: 0, r: 9.6 },
            { back: 10, side: -5.5, r: 6.4 },
            { back: 12, side: 5.5, r: 6.0 },
            { back: 20, side: -1.5, r: 4.8 },
          ];
          const aura = ctx.createRadialGradient(p.x - ux * 6, p.y - uy * 6, 3, p.x - ux * 6, p.y - uy * 6, 26);
          aura.addColorStop(0, '#ecfccb');
          aura.addColorStop(0.5, 'rgba(132, 204, 22, 0.55)');
          aura.addColorStop(1, 'rgba(22, 163, 74, 0)');
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(p.x - ux * 6, p.y - uy * 6, 26, 0, Math.PI * 2);
          ctx.fill();
          for (let g = globs.length - 1; g >= 0; g--) {
            const gx = p.x - ux * globs[g].back + nx * globs[g].side;
            const gy = p.y - uy * globs[g].back + ny * globs[g].side;
            ctx.fillStyle = g === 0 ? '#bef264' : '#84cc16';
            ctx.strokeStyle = '#14532d';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(gx, gy, globs[g].r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
          continue;
        }

        ctx.translate(p.x, p.y);
        const isCloud = p.look === 'acid_a';
        const isL2 = p.look === 'acid_l2';
        const auraR = isCloud ? 26 : isL2 ? 21 : 18;
        const coreR = isCloud ? 9.2 : isL2 ? 8.4 : p.splashRadius ? 7.5 : 6.2;

        // Bright green glowing acid aura (Caustic Cloud has soft billowing outer mist)
        const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, auraR);
        grad.addColorStop(0, '#ecfccb');
        grad.addColorStop(0.42, isCloud ? 'rgba(163, 230, 53, 0.72)' : '#84cc16');
        grad.addColorStop(0.76, isCloud ? 'rgba(132, 204, 22, 0.38)' : '#16a34a');
        grad.addColorStop(1, 'rgba(22, 163, 74, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, auraR, 0, Math.PI * 2);
        ctx.fill();

        // Acid glob core
        ctx.fillStyle = p.splashRadius ? '#bef264' : '#86efac';
        ctx.strokeStyle = '#14532d';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, coreR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.restore();
        continue;
      }

      if (p.kind === 'foam') {
        ctx.save();
        ctx.translate(p.x, p.y);
        const isBloom = p.look === 'foam_b' || (p.splashRadius || 0) >= 75;
        const isEmber = p.look === 'foam_a' || (p.burnDps || 0) > 0;
        const isL3 = p.look === 'foam_l3';
        const isL2 = p.look === 'foam_l2';
        const sc = isBloom ? 2.25 : isL3 ? 1.48 : isEmber ? 1.38 : isL2 ? 1.18 : 1.0;
        const spin = this.isCalmMotion() ? 0.35 : p.progress * Math.PI * 6;
        const glowR = 16 * sc;

        // Outer glow (warm orange-violet halo for Ember Crystals, luminous cyan-violet for L3 / Bloom)
        const grad = ctx.createRadialGradient(0, 0, 2 * sc, 0, 0, glowR);
        if (isEmber) {
          grad.addColorStop(0, 'rgba(251, 146, 60, 0.88)');
          grad.addColorStop(0.5, 'rgba(167, 139, 250, 0.52)');
          grad.addColorStop(1, 'rgba(249, 115, 22, 0)');
        } else {
          grad.addColorStop(0, isL3 || isBloom ? 'rgba(165, 243, 252, 0.92)' : 'rgba(103, 232, 249, 0.85)');
          grad.addColorStop(0.5, 'rgba(167, 139, 250, 0.52)');
          grad.addColorStop(1, 'rgba(103, 232, 249, 0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, glowR, 0, Math.PI * 2);
        ctx.fill();

        // Spinning six-sided rift shard (plus side crystal prongs for Crystal Bloom)
        ctx.rotate(spin);
        const hLen = 11 * sc;
        const wMid = 5.2 * sc;

        if (isBloom) {
          // Side crystal cluster prongs on the large Bloom shard
          ctx.fillStyle = '#c4b5fd';
          ctx.strokeStyle = '#f5f3ff';
          ctx.lineWidth = 1.6;
          for (const dir of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(dir * wMid * 0.45, -hLen * 0.1);
            ctx.lineTo(dir * wMid * 1.65, -hLen * 0.52);
            ctx.lineTo(dir * wMid * 1.15, hLen * 0.28);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        }

        ctx.fillStyle = isL3 || isBloom ? '#c4b5fd' : '#a78bfa';
        ctx.strokeStyle = isEmber ? '#fed7aa' : '#e0e7ff';
        ctx.lineWidth = isBloom ? 2.4 : isL3 ? 2.0 : 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -hLen);
        ctx.lineTo(wMid, -hLen * 0.38);
        ctx.lineTo(wMid * 0.82, hLen * 0.42);
        ctx.lineTo(0, hLen);
        ctx.lineTo(-wMid * 0.82, hLen * 0.42);
        ctx.lineTo(-wMid, -hLen * 0.38);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Warm red-orange ember core inside Ember Crystals shards
        if (isEmber) {
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.moveTo(0, -hLen * 0.58);
          ctx.lineTo(wMid * 0.48, 0);
          ctx.lineTo(0, hLen * 0.55);
          ctx.lineTo(-wMid * 0.48, 0);
          ctx.closePath();
          ctx.fill();
        }

        // Bright crystal facet highlight
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = isBloom ? 1.8 : isL3 ? 1.4 : 1.1;
        ctx.globalAlpha = 0.88;
        ctx.beginPath();
        ctx.moveTo(0, -hLen * 0.85);
        ctx.lineTo(-wMid * 0.32, hLen * 0.2);
        ctx.stroke();

        ctx.restore();
        continue;
      }

      // S-294 look: Drone Bay shots are drawn as flying drones in drawDrones() instead of arrows
      if (p.look === 'drone') continue;

      const calm = this.isCalmMotion();
      const nextT = Math.min(1, p.progress + 0.05);
      let nx = p.sx + (p.tx - p.sx) * nextT;
      let ny = p.sy + (p.ty - p.sy) * nextT - Math.sin(nextT * Math.PI) * p.arcHeight;
      if (p.fanOffset) {
        const fdx = p.tx - p.sx;
        const fdy = p.ty - p.sy;
        const fdist = Math.max(1, Math.hypot(fdx, fdy));
        const nLat = Math.sin(nextT * Math.PI) * p.fanOffset;
        nx += (-fdy / fdist) * nLat;
        ny += (fdx / fdist) * nLat;
      }
      const ang = Math.atan2(ny - p.y, nx - p.x);

      // S-242 look: Hunter Lens shows a small gold target mark right on the creature it aims at
      if (p.look === 'lens_b' && p.target && p.target.alive) {
        const my = p.target.y - (this.isFlying(p.target) ? 34 : 24);
        ctx.save();
        ctx.translate(p.target.x, my);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.moveTo(-15, 0);
        ctx.lineTo(-7, 0);
        ctx.moveTo(7, 0);
        ctx.lineTo(15, 0);
        ctx.moveTo(0, -15);
        ctx.lineTo(0, -7);
        ctx.moveTo(0, 7);
        ctx.lineTo(0, 15);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(ang);

      if (p.look === 'archer_a') {
        // S-242 look: Sharpshooter — one long, heavy bolt with a bright white-blue streak
        if (!calm) {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 5.5;
          ctx.globalAlpha = 0.52;
          ctx.beginPath();
          ctx.moveTo(-54, 0);
          ctx.lineTo(4, 0);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.2;
          ctx.globalAlpha = 0.88;
          ctx.beginPath();
          ctx.moveTo(-46, 0);
          ctx.lineTo(8, 0);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        // Metallic tail vanes
        ctx.fillStyle = '#bae6fd';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-26, 0);
        ctx.lineTo(-31, -5.5);
        ctx.lineTo(-20, -2.2);
        ctx.lineTo(-20, 2.2);
        ctx.lineTo(-31, 5.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Heavy dark-outlined bolt shaft
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(-26, 0);
        ctx.lineTo(15, 0);
        ctx.stroke();
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-24, 0);
        ctx.lineTo(14, 0);
        ctx.stroke();
        // Heavy armored broadhead
        ctx.fillStyle = '#f0f9ff';
        ctx.strokeStyle = '#0369a1';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(24, 0);
        ctx.lineTo(9, -6.8);
        ctx.lineTo(13, 0);
        ctx.lineTo(9, 6.8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.look === 'archer_b') {
        // S-242 look: Volley — fanned gold arrow with crisp gold fletching
        if (!calm) {
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 3.5;
          ctx.globalAlpha = 0.44;
          ctx.beginPath();
          ctx.moveTo(-28, 0);
          ctx.lineTo(2, 0);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        // Gold fletching
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-16, 0);
        ctx.lineTo(-20, -4.5);
        ctx.moveTo(-16, 0);
        ctx.lineTo(-20, 4.5);
        ctx.stroke();
        // Shaft
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-16, 0);
        ctx.lineTo(11, 0);
        ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.lineTo(10, 0);
        ctx.stroke();
        // Gold arrowhead
        ctx.fillStyle = '#fbbf24';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(5, -5.2);
        ctx.lineTo(7.5, 0);
        ctx.lineTo(5, 5.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.look === 'archer_l3') {
        // S-242 look: Archer Level 3 — longer arrow with a short faint streak behind it
        if (!calm) {
          ctx.strokeStyle = '#7dd3fc';
          ctx.lineWidth = 3.5;
          ctx.globalAlpha = 0.32;
          ctx.beginPath();
          ctx.moveTo(-36, 0);
          ctx.lineTo(-4, 0);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-21, 0);
        ctx.lineTo(-25, -4);
        ctx.moveTo(-21, 0);
        ctx.lineTo(-25, 4);
        ctx.stroke();
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 4.4;
        ctx.beginPath();
        ctx.moveTo(-21, 0);
        ctx.lineTo(13, 0);
        ctx.stroke();
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-19, 0);
        ctx.lineTo(12, 0);
        ctx.stroke();
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.moveTo(19, 0);
        ctx.lineTo(6.5, -5.8);
        ctx.lineTo(9, 0);
        ctx.lineTo(6.5, 5.8);
        ctx.closePath();
        ctx.fill();
      } else if (p.look === 'lens_b') {
        // S-242 look: Hunter Lens — thick gold bolt
        if (!calm) {
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 6;
          ctx.globalAlpha = 0.42;
          ctx.beginPath();
          ctx.moveTo(-36, 0);
          ctx.lineTo(4, 0);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(-19, 0);
        ctx.lineTo(12, 0);
        ctx.stroke();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 4.4;
        ctx.beginPath();
        ctx.moveTo(-17, 0);
        ctx.lineTo(11, 0);
        ctx.stroke();
        ctx.strokeStyle = '#fef9c3';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-15, 0);
        ctx.lineTo(10, 0);
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(21, 0);
        ctx.lineTo(7, -7.5);
        ctx.lineTo(10.5, 0);
        ctx.lineTo(7, 7.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.look === 'lens_l3' || p.look === 'lens_a') {
        // S-242 look: Sentinel Lens L3 / Beacon Lens — noticeably brighter luminous shot
        const isBeacon = p.look === 'lens_a';
        if (!calm) {
          ctx.strokeStyle = isBeacon ? '#bae6fd' : '#67e8f9';
          ctx.lineWidth = 6;
          ctx.globalAlpha = 0.48;
          ctx.beginPath();
          ctx.moveTo(-32, 0);
          ctx.lineTo(6, 0);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        // Bright steady glow around tip
        const tipGlow = ctx.createRadialGradient(8, 0, 2, 8, 0, 14);
        tipGlow.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
        tipGlow.addColorStop(0.5, isBeacon ? 'rgba(186, 230, 253, 0.5)' : 'rgba(103, 232, 249, 0.55)');
        tipGlow.addColorStop(1, 'rgba(56, 224, 255, 0)');
        ctx.fillStyle = tipGlow;
        ctx.beginPath();
        ctx.arc(8, 0, 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 4.6;
        ctx.beginPath();
        ctx.moveTo(-16, 0);
        ctx.lineTo(12, 0);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.lineTo(11, 0);
        ctx.stroke();
        ctx.fillStyle = isBeacon ? '#f0f9ff' : '#a5f3fc';
        ctx.beginPath();
        ctx.moveTo(17, 0);
        ctx.lineTo(5, -6);
        ctx.lineTo(8, 0);
        ctx.lineTo(5, 6);
        ctx.closePath();
        ctx.fill();
      } else {
        // Level 1 (exact existing look) and subtle Level 2 bump
        const isL2 = p.look === 'archer_l2' || p.look === 'lens_l2';
        if (!calm) {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = isL2 ? 4.6 : 4;
          ctx.globalAlpha = isL2 ? 0.52 : 0.45;
          ctx.beginPath();
          ctx.moveTo(isL2 ? -28 : -26, 0);
          ctx.lineTo(2, 0);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Crisp arrow shaft & glowing arrowhead
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = isL2 ? 4.2 : 4;
        ctx.beginPath();
        ctx.moveTo(isL2 ? -16 : -14, 0);
        ctx.lineTo(isL2 ? 11 : 10, 0);
        ctx.stroke();

        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = isL2 ? 2.2 : 2;
        ctx.beginPath();
        ctx.moveTo(isL2 ? -14 : -12, 0);
        ctx.lineTo(isL2 ? 10 : 9, 0);
        ctx.stroke();

        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(isL2 ? 15.5 : 14, 0);
        ctx.lineTo(4.5, isL2 ? -5.4 : -5);
        ctx.lineTo(6.5, 0);
        ctx.lineTo(4.5, isL2 ? 5.4 : 5);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    }

    // Visual-only flying shards from Crystal Bloom landing point to each coated creature
    for (const sh of this.bloomShards) {
      const t = Math.min(1, sh.age / sh.life);
      const x = sh.sx + (sh.tx - sh.sx) * t;
      const y = sh.sy + (sh.ty - sh.sy) * t - Math.sin(t * Math.PI) * 28;
      const ang = Math.atan2(sh.ty - sh.sy, sh.tx - sh.sx) + Math.PI * 0.5;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.globalAlpha = 1 - t * 0.2;
      ctx.fillStyle = '#a78bfa';
      ctx.strokeStyle = '#e0e7ff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(3.5, -2.5);
      ctx.lineTo(2.8, 3.5);
      ctx.lineTo(0, 7);
      ctx.lineTo(-2.8, 3.5);
      ctx.lineTo(-3.5, -2.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  /** S-294 look-only: maintain 2 drone visual slots per Drone Bay (or 1 bigger drone for Hunter Drones). */
  private ensureDroneSlots(def: DefenderRuntime): DroneVisualSlot[] {
    const want = def.spec === 'b' ? 1 : 2;
    const tierScale = 1 + (def.level - 1) * 0.08 + (def.spec ? 0.06 : 0);
    const hatchY = -66 * tierScale;
    const homes: Array<[number, number, number]> =
      want === 1
        ? [[0, hatchY - 16, 0.2]]
        : [
            [-19, hatchY - 16, 0.22],
            [20, hatchY - 6, Math.PI - 0.22],
          ];

    if (!def.droneSlots || def.droneSlots.length !== want) {
      const prev = def.droneSlots || [];
      def.droneSlots = homes.map(([hdx, hdy, face], idx) => {
        const keep = prev[idx];
        return {
          x: keep ? keep.x : def.pad.x + hdx,
          y: keep ? keep.y : def.pad.y + hdy,
          homeDx: hdx,
          homeDy: hdy,
          state: 'idle',
          proj: null,
          fromX: def.pad.x + hdx,
          fromY: def.pad.y + hdy,
          retAge: 0,
          retDur: 0.32,
          facing: face,
          zapAge: 0,
          zapX: 0,
          zapY: 0,
        };
      });
    } else {
      for (let i = 0; i < want; i++) {
        def.droneSlots[i].homeDx = homes[i][0];
        def.droneSlots[i].homeDy = homes[i][1];
      }
    }
    return def.droneSlots;
  }

  /** S-294 look-only: move each Drone Bay's hovering/flying drones (no gameplay effect). */
  private updateDroneSlots(def: DefenderRuntime, dt: number) {
    const slots = this.ensureDroneSlots(def);
    const calm = this.isCalmMotion();
    for (let idx = 0; idx < slots.length; idx++) {
      const slot = slots[idx];
      if (slot.zapAge > 0) slot.zapAge = Math.max(0, slot.zapAge - dt);

      const bob = calm ? 0 : Math.sin(this.clock * 3.1 + idx * 2.4 + def.pad.x * 0.05) * 3.2;
      const homeX = def.pad.x + slot.homeDx;
      const homeY = def.pad.y + slot.homeDy + bob;

      if (slot.state === 'out') {
        const p = slot.proj;
        if (p && p.progress < 1 && this.projectiles.includes(p)) {
          const t = Math.max(0, Math.min(1, p.progress));
          const nx = slot.fromX + (p.tx - slot.fromX) * t;
          const ny = slot.fromY + (p.ty - 6 - slot.fromY) * t - Math.sin(t * Math.PI) * 18;
          const dx = nx - slot.x;
          const dy = ny - slot.y;
          if (Math.hypot(dx, dy) > 0.2) slot.facing = Math.atan2(dy, dx);
          slot.x = nx;
          slot.y = ny;
        } else {
          slot.state = 'return';
          slot.proj = null;
          slot.fromX = slot.x;
          slot.fromY = slot.y;
          slot.retAge = 0;
          const d = Math.hypot(homeX - slot.x, homeY - slot.y);
          slot.retDur = Math.max(0.22, Math.min(0.46, d / 560));
        }
      } else if (slot.state === 'return') {
        slot.retAge += dt;
        const rt = Math.min(1, slot.retAge / Math.max(0.05, slot.retDur));
        const ease = rt * rt * (3 - 2 * rt);
        const nx = slot.fromX + (homeX - slot.fromX) * ease;
        const ny = slot.fromY + (homeY - slot.fromY) * ease - Math.sin(rt * Math.PI) * 14;
        const dx = nx - slot.x;
        const dy = ny - slot.y;
        if (Math.hypot(dx, dy) > 0.2) slot.facing = Math.atan2(dy, dx);
        slot.x = nx;
        slot.y = ny;
        if (rt >= 1) slot.state = 'idle';
      } else {
        const blend = Math.min(1, dt * 10);
        slot.x += (homeX - slot.x) * blend;
        slot.y += (homeY - slot.y) * blend;
        slot.facing = slots.length === 1 ? (def.facingLeft ? Math.PI - 0.2 : 0.2) : idx === 0 ? 0.22 : Math.PI - 0.22;
      }
    }
  }

  /** S-294 look-only: draw hovering and flying drones for every Drone Bay (2 normal, 1 bigger for Hunter Drones). */
  private drawDrones(ctx: CanvasRenderingContext2D) {
    const calm = this.isCalmMotion();
    const rotorOffsets: ReadonlyArray<readonly [number, number]> = [
      [-9.5, -5.8],
      [9.5, -5.8],
      [-9.5, 5.8],
      [9.5, 5.8],
    ];

    for (const def of this.defenders) {
      if (def.type !== 'drone') continue;
      const slots = this.ensureDroneSlots(def);
      const isHunter = def.spec === 'b';
      const scale = (isHunter ? 1.38 : 1.0) * (1 + (def.level - 1) * 0.04);

      for (let idx = 0; idx < slots.length; idx++) {
        const slot = slots[idx];

        // Brief small blue zap spark at target when the shot lands (no flashing; static cross in calm motion)
        if (slot.zapAge > 0) {
          const zAlpha = Math.max(0, Math.min(1, slot.zapAge / 0.14));
          ctx.save();
          ctx.globalAlpha = zAlpha * 0.9;
          ctx.lineCap = 'round';
          if (!calm) {
            const mx = (slot.x + slot.zapX) * 0.5 + (idx % 2 === 0 ? 3 : -3);
            const my = (slot.y + slot.zapY) * 0.5 - 2;
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = isHunter ? 3.2 : 2.4;
            ctx.beginPath();
            ctx.moveTo(slot.x, slot.y);
            ctx.lineTo(mx, my);
            ctx.lineTo(slot.zapX, slot.zapY);
            ctx.stroke();
            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
          const spR = isHunter ? 7 : 5;
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(slot.zapX - spR, slot.zapY);
          ctx.lineTo(slot.zapX + spR, slot.zapY);
          ctx.moveTo(slot.zapX, slot.zapY - spR);
          ctx.lineTo(slot.zapX, slot.zapY + spR);
          ctx.stroke();
          ctx.fillStyle = '#e0f2fe';
          ctx.beginPath();
          ctx.arc(slot.zapX, slot.zapY, isHunter ? 2.8 : 2.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Subtle cyan slipstream line while flying out (skipped in calm motion)
        if (slot.state === 'out' && !calm) {
          const tailLen = isHunter ? 18 : 13;
          ctx.save();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.36)';
          ctx.lineWidth = isHunter ? 2.6 : 1.9;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(slot.x, slot.y);
          ctx.lineTo(slot.x - Math.cos(slot.facing) * tailLen, slot.y - Math.sin(slot.facing) * tailLen);
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(slot.x, slot.y);
        ctx.scale(scale, scale);

        const flipX = Math.cos(slot.facing) < 0;
        const pitch = calm ? 0 : Math.max(-0.24, Math.min(0.24, Math.sin(slot.facing) * 0.22));
        if (flipX) ctx.scale(-1, 1);
        ctx.rotate(pitch);

        // Quad-rotor arms
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        for (const [rx, ry] of rotorOffsets) {
          ctx.moveTo(0, 0);
          ctx.lineTo(rx, ry);
        }
        ctx.stroke();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Four shrouded rotors with spinning blades (still in calm motion)
        for (let rIdx = 0; rIdx < rotorOffsets.length; rIdx++) {
          const [rx, ry] = rotorOffsets[rIdx];
          if (!calm) {
            ctx.fillStyle = 'rgba(186, 230, 253, 0.22)';
            ctx.beginPath();
            ctx.ellipse(rx, ry, 4.6, 2.6, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          const spin = calm ? 0.55 + rIdx * 0.6 : this.clock * 24 + idx * 1.9 + rIdx * 1.1;
          const bx = Math.cos(spin) * 3.8;
          const by = Math.sin(spin) * 2.1;
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(rx - bx, ry - by);
          ctx.lineTo(rx + bx, ry + by);
          ctx.stroke();

          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.ellipse(rx, ry, 5.1, 3.0, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = isHunter ? '#d4a24c' : '#a18352';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }

        // Bronze/gold armored drone hull (bigger & gold-trimmed on Hunter Drones)
        ctx.fillStyle = isHunter ? '#c5933e' : '#b0905e';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;
        this.roundRect(ctx, -7, -4.4, 14, 8.8, 3.6);
        ctx.fill();
        ctx.stroke();

        // Top armor highlight plate
        ctx.fillStyle = isHunter ? '#f2cf7e' : '#d6bc8b';
        this.roundRect(ctx, -4.5, -3.1, 8.5, 3.2, 1.4);
        ctx.fill();

        if (isHunter) {
          // Dark slate sensor band so Hunter Drone reads distinctly
          ctx.fillStyle = '#334155';
          this.roundRect(ctx, -2.5, -1.6, 5.5, 3.2, 1.2);
          ctx.fill();
        }

        // Glowing blue nose zap emitter
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(6.8, 0, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(6.8, 0, 1.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(7.1, -0.3, 0.9, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }
  }

  private buildJaggedArcPoints(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    jitter = 11
  ): Array<{ x: number; y: number }> {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const segments = Math.max(4, Math.min(10, Math.round(dist / 36)));
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.max(1, dist);
    const nx = -dy / len;
    const ny = dx / len;
    const pts: Array<{ x: number; y: number }> = [{ x: x1, y: y1 }];
    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const offset = (Math.random() - 0.5) * 2 * jitter;
      pts.push({
        x: x1 + dx * t + nx * offset,
        y: y1 + dy * t + ny * offset,
      });
    }
    pts.push({ x: x2, y: y2 });
    return pts;
  }

  /**
   * S-365 look (was S-362 look): The Orbital Laser's steady sky beam comes straight down from the top of the screen
   * onto each held creature and follows it. Width grows with def.beamStacks (one width in calm motion), staying thin
   * enough to see the creature underneath. Sweeping Orbit hops 1 and 2 stay thinner than hop 0. A thin, faint steady
   * blue uplink line runs straight up from the firing dish to the top of the screen so ownership is clear. No blinking,
   * no fading in and out, no blur filters, and no shadowBlur.
   */
  // S-423 look (replaces S-420 look): smooth, steady violet-white beam from the smallest glass ring of the Ion Beam tower
  // to the creature it holds (and any Ion Storm hops). Starts thin and grows up to 1.85x wide as beamStacks rises; Ion Spear
  // (spec 'b') is slightly thicker with a brighter core. Soft layered edges, zero shadowBlur, zero flash, steady in calm motion.
  private drawIonBeams(ctx: CanvasRenderingContext2D) {
    for (const def of this.defenders) {
      if (def.type !== 'ion' || !def.ionBeamIds?.length || (def.frozenTimer || 0) > 0 || (def.jamTimer || 0) > 0) continue;
      const reach = ((this.getDefenderStats(def).range || 10) + 0.6) * this.RANGE_UNIT_PX;
      const sprite = this.towerSkinSprites.ion || this.sprites?.sprites.ion;
      const tierScale = 1 + (def.level - 1) * 0.08 + (def.spec ? 0.06 : 0);
      const drawH = 104 * tierScale;
      const aspect = sprite ? sprite.width / Math.max(1, sprite.height) : 295 / 456;
      const drawW = drawH * aspect;
      const ringX = def.pad.x + (def.facingLeft ? -1 : 1) * drawW * 0.34;
      const ringY = def.pad.y + 6 - drawH * 0.8;
      let px = ringX;
      let py = ringY;
      const isSpear = def.spec === 'b';
      const stacks = Math.max(0, Math.min(7, def.beamStacks || 0));
      const baseW = isSpear ? 3.2 : 2.3;
      const width = baseW * (1 + (stacks / 7) * 0.85);
      let drewAny = false;
      for (let hop = 0; hop < def.ionBeamIds.length; hop++) {
        const cr = this.creatures.find((c) => c.id === def.ionBeamIds![hop] && c.alive);
        if (!cr || (hop === 0 && Math.hypot(cr.x - def.pad.x, cr.y - def.pad.y) > reach)) break;
        const vis = this.getCreatureVisualOffset(cr);
        const tx = cr.x + vis.ox;
        const ty = cr.y + vis.oy - (this.isFlying(cr) ? 34 : 26);
        const w = hop === 0 ? width : Math.max(1.7, width * Math.pow(0.78, hop));
        ctx.save();
        ctx.lineCap = 'round';
        const layers: ReadonlyArray<readonly [string, number, number]> = isSpear
          ? [
              ['#6d28d9', 3.15, 0.14],
              ['#8b5cf6', 2.05, 0.3],
              ['#c4b5fd', 1.2, 0.74],
              ['#ffffff', 0.62, 0.98],
            ]
          : [
              ['#6d28d9', 3.05, 0.12],
              ['#8b5cf6', 2.0, 0.26],
              ['#c4b5fd', 1.15, 0.62],
              ['#f5f3ff', 0.5, 0.92],
            ];
        for (const [color, k, alpha] of layers) {
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = color;
          ctx.lineWidth = Math.max(1.1, w * k);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(tx, ty);
          ctx.stroke();
        }
        // Soft steady contact glow where the beam meets the target (no flash, no shadowBlur)
        const hitR = w * (isSpear ? 2.45 : 2.15);
        const hitGrad = ctx.createRadialGradient(tx, ty, w * 0.2, tx, ty, hitR);
        hitGrad.addColorStop(0, isSpear ? 'rgba(255, 255, 255, 0.72)' : 'rgba(245, 243, 255, 0.58)');
        hitGrad.addColorStop(0.45, isSpear ? 'rgba(196, 181, 253, 0.36)' : 'rgba(167, 139, 250, 0.28)');
        hitGrad.addColorStop(1, 'rgba(109, 40, 217, 0)');
        ctx.globalAlpha = 1;
        ctx.fillStyle = hitGrad;
        ctx.beginPath();
        ctx.arc(tx, ty, hitR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        drewAny = true;
        px = tx;
        py = ty;
      }
      if (drewAny) {
        // Soft steady glow anchored in the smallest glass ring while the beam is on
        ctx.save();
        const ringR = width * (isSpear ? 2.5 : 2.2);
        const ringGrad = ctx.createRadialGradient(ringX, ringY, width * 0.2, ringX, ringY, ringR);
        ringGrad.addColorStop(0, isSpear ? 'rgba(255, 255, 255, 0.78)' : 'rgba(245, 243, 255, 0.65)');
        ringGrad.addColorStop(0.48, isSpear ? 'rgba(196, 181, 253, 0.38)' : 'rgba(167, 139, 250, 0.28)');
        ringGrad.addColorStop(1, 'rgba(109, 40, 217, 0)');
        ctx.fillStyle = ringGrad;
        ctx.beginPath();
        ctx.arc(ringX, ringY, ringR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  private drawSkyBeams(ctx: CanvasRenderingContext2D) {
    const calm = this.isCalmMotion();
    for (const def of this.defenders) {
      if (!this.isOrbitalBeamOn(def) || !def.skyBeamIds?.length) continue;

      // Thin, faint steady blue line from this tower's dish straight up to the top of the screen
      const tierScale = 1 + (def.level - 1) * 0.08 + (def.spec ? 0.06 : 0);
      const dishY = def.pad.y + 6 - 106 * tierScale * 0.54;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#3b82f6';
      ctx.globalAlpha = 0.14;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(def.pad.x, dishY);
      ctx.lineTo(def.pad.x, -20);
      ctx.stroke();
      ctx.strokeStyle = '#93c5fd';
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(def.pad.x, dishY);
      ctx.lineTo(def.pad.x, -20);
      ctx.stroke();
      ctx.strokeStyle = '#e0f2fe';
      ctx.globalAlpha = 0.46;
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(def.pad.x, dishY);
      ctx.lineTo(def.pad.x, -20);
      ctx.stroke();
      ctx.restore();

      const stacks = def.beamStacks || 0;
      const mainW = calm ? 6.5 : 4.2 + stacks * 0.75;
      def.skyBeamIds.forEach((id, hop) => {
        const cr = this.creatures.find((c) => c.id === id && c.alive);
        if (!cr) return;
        const w = hop === 0 ? mainW : Math.max(2.2, mainW * (hop === 1 ? 0.62 : 0.45));
        const visOff = this.getCreatureVisualOffset(cr);
        const bx = cr.x + visOff.ox;
        const ty = cr.y + visOff.oy - (this.isFlying(cr) ? 36 : 20);

        ctx.save();
        ctx.lineCap = 'round';
        const line = (color: string, width: number, alpha: number) => {
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.beginPath();
          ctx.moveTo(bx, -20);
          ctx.lineTo(bx, ty);
          ctx.stroke();
        };
        // Steady layered blue-and-white beam with soft glow (no blink, no shadowBlur)
        line('#2563eb', w * 3.1, 0.15);
        line('#3b82f6', w * 1.85, 0.34);
        line('#7dd3fc', w, 0.85);
        line('#ffffff', Math.max(1.4, w * 0.4), 0.96);

        // Soft radial light pool where the beam lands
        ctx.save();
        ctx.globalAlpha = 1;
        ctx.translate(bx, ty);
        ctx.scale(1, 0.46);
        const glowR = w * 2.55;
        const landGlow = ctx.createRadialGradient(0, 0, w * 0.25, 0, 0, glowR);
        landGlow.addColorStop(0, 'rgba(224, 242, 254, 0.56)');
        landGlow.addColorStop(0.45, 'rgba(56, 189, 248, 0.28)');
        landGlow.addColorStop(1, 'rgba(37, 99, 235, 0)');
        ctx.fillStyle = landGlow;
        ctx.beginPath();
        ctx.arc(0, 0, glowR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Crisp small ring of light at the impact spot
        ctx.globalAlpha = 0.46;
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(bx, ty, w * 1.78, w * 0.8, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = 0.92;
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(bx, ty, w * 1.66, w * 0.74, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Steady pale core dot where the beam meets the target
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(bx, ty, Math.max(2, w * 0.65), Math.max(1.1, w * 0.32), 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      });
    }
  }

  private drawLightningArcs(ctx: CanvasRenderingContext2D) {
    if (!this.lightningArcs.length) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const arc of this.lightningArcs) {
      if (arc.points.length < 2) continue;
      const alpha = Math.max(0, 1 - arc.age / arc.life);

      if (arc.style === 'hornet_jam') {
        // S-334 look: thin yellow line from Hornet Drone to jammed tower that fades cleanly in ~0.3s (no flashing)
        const p0 = arc.points[0];
        const p1 = arc.points[arc.points.length - 1];
        ctx.save();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = alpha * 0.55;
        ctx.strokeStyle = arc.color;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        ctx.globalAlpha = alpha;
        ctx.strokeStyle = arc.coreColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        ctx.fillStyle = arc.coreColor;
        ctx.beginPath();
        ctx.arc(p1.x, p1.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }

      if (arc.style === 'phasesniper') {
        // S-440 look (was S-437 look): thin, straight, soft-edged pale blue line from barrel tip to target, fading smoothly in under 0.3s (no shadowBlur, no white flash).
        const p0 = arc.points[0];
        const p1 = arc.points[arc.points.length - 1];
        const softAlpha = alpha * alpha;
        ctx.save();
        ctx.shadowBlur = 0;
        ctx.lineCap = 'round';
        const traceShot = () => {
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        };
        // Wide soft pale-blue outer feather
        ctx.globalAlpha = softAlpha * 0.14;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = Math.max(1.5, arc.width * 3.2);
        traceShot();
        // Soft mid edge
        ctx.globalAlpha = softAlpha * 0.32;
        ctx.strokeStyle = arc.color;
        ctx.lineWidth = Math.max(1.2, arc.width * 1.9);
        traceShot();
        // Main crisp pale-blue line
        ctx.globalAlpha = softAlpha * 0.82;
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = Math.max(1, arc.width);
        traceShot();
        // Subtle pale-ice core (never a stark white flash)
        ctx.globalAlpha = softAlpha * 0.88;
        ctx.strokeStyle = arc.coreColor;
        ctx.lineWidth = Math.max(0.8, arc.width * 0.45);
        traceShot();
        // Small soft pale-blue barrel-tip and impact points (never lights up the screen)
        ctx.globalAlpha = softAlpha * 0.42;
        ctx.fillStyle = '#bae6fd';
        ctx.beginPath();
        ctx.arc(p0.x, p0.y, Math.max(2, arc.width * 1.05), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = softAlpha * 0.48;
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.arc(p1.x, p1.y, Math.max(2.4, arc.width * 1.3), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }

      if (arc.style === 'photonspire') {
        // S-472 look (replaces S-469 look): thin pale gold light chain with a soft edge and a small soft dot where it lands.
        // Fades softly once over ~0.25s with no flash; in calm motion draws plain thin lines with no fade.
        const p0 = arc.points[0];
        const p1 = arc.points[arc.points.length - 1];
        const calm = this.isCalmMotion();
        ctx.save();
        ctx.shadowBlur = 0;
        ctx.lineCap = 'round';
        if (calm) {
          // S-476 look: the same dark brown edge, steady
          ctx.globalAlpha = 0.9;
          ctx.strokeStyle = '#5c3508';
          ctx.lineWidth = Math.max(1.25, arc.width) + 4.4;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
          ctx.globalAlpha = 0.95;
          ctx.strokeStyle = '#f5d27a';
          ctx.lineWidth = Math.max(1.25, arc.width);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
          ctx.fillStyle = '#fde68a';
          ctx.beginPath();
          ctx.arc(p1.x, p1.y, Math.max(2.1, arc.width * 1.1), 0, Math.PI * 2);
          ctx.fill();
        } else {
          const fade = Math.max(0, Math.min(1, alpha * alpha));
          const traceChain = () => {
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
          };
          // Wide soft pale-gold outer feather (no shadowBlur)
          ctx.globalAlpha = fade * 0.18;
          ctx.strokeStyle = '#fde68a';
          ctx.lineWidth = arc.width * 3.1;
          traceChain();
          // Warm pale-gold mid edge
          ctx.globalAlpha = fade * 0.44;
          ctx.strokeStyle = arc.color;
          ctx.lineWidth = arc.width * 1.75;
          traceChain();
          // S-476 look: a dark brown edge just outside the center line, so the chain shows on the pale road
          ctx.globalAlpha = Math.max(0, Math.min(1, alpha)) * 0.9;
          ctx.strokeStyle = '#5c3508';
          ctx.lineWidth = arc.width + 4.4;
          traceChain();
          // Crisp ivory-gold center filament
          ctx.globalAlpha = Math.max(0, Math.min(1, alpha)) * 0.95;
          ctx.strokeStyle = arc.coreColor;
          ctx.lineWidth = arc.width;
          traceChain();

          // Small soft dot at the spire star origin on the first hop
          if (arc.spireOrigin) {
            ctx.globalAlpha = fade * 0.22;
            ctx.fillStyle = '#fde68a';
            ctx.beginPath();
            ctx.arc(p0.x, p0.y, Math.max(3.2, arc.width * 1.55), 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = fade * 0.58;
            ctx.fillStyle = arc.coreColor;
            ctx.beginPath();
            ctx.arc(p0.x, p0.y, Math.max(1.7, arc.width * 0.72), 0, Math.PI * 2);
            ctx.fill();
          }

          // Small soft dot where the chain lands on each creature
          ctx.globalAlpha = fade * 0.24;
          ctx.fillStyle = '#fde68a';
          ctx.beginPath();
          ctx.arc(p1.x, p1.y, Math.max(3.6, arc.width * 2.15), 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = fade * 0.62;
          ctx.fillStyle = arc.color;
          ctx.beginPath();
          ctx.arc(p1.x, p1.y, Math.max(2.2, arc.width * 1.22), 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = fade * 0.84;
          ctx.fillStyle = arc.coreColor;
          ctx.beginPath();
          ctx.arc(p1.x, p1.y, Math.max(1.2, arc.width * 0.58), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        continue;
      }

      if (arc.style === 'gammaray') {
        // S-403 look: thin, straight, soft-edged yellow-green Gamma Ray fading out cleanly under 0.2s (no shadowBlur, no white flash).
        const p0 = arc.points[0];
        const p1 = arc.points[arc.points.length - 1];
        const softAlpha = alpha * alpha;
        ctx.save();
        ctx.shadowBlur = 0;
        ctx.lineCap = 'round';
        const traceRay = () => {
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        };
        // Wide soft outer yellow-green feather
        ctx.globalAlpha = softAlpha * 0.16;
        ctx.strokeStyle = '#84cc16';
        ctx.lineWidth = arc.width * 3.8;
        traceRay();
        // Soft lime inner edge
        ctx.globalAlpha = softAlpha * 0.36;
        ctx.strokeStyle = '#a3e635';
        ctx.lineWidth = arc.width * 2.15;
        traceRay();
        // Main yellow-green ray
        ctx.globalAlpha = softAlpha * 0.85;
        ctx.strokeStyle = arc.color;
        ctx.lineWidth = arc.width * 1.1;
        traceRay();
        // Soft pale yellow-green core (never stark white)
        ctx.globalAlpha = softAlpha * 0.92;
        ctx.strokeStyle = arc.coreColor;
        ctx.lineWidth = Math.max(1.0, arc.width * 0.48);
        traceRay();
        // Small soft tube-tip & impact glow dots (no flash)
        ctx.globalAlpha = softAlpha * 0.42;
        ctx.fillStyle = '#bef264';
        ctx.beginPath();
        ctx.arc(p0.x, p0.y, arc.width * 1.35, 0, Math.PI * 2);
        ctx.arc(p1.x, p1.y, arc.width * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }

      if (arc.style === 'arclance') {
        // S-389 look: thin soft-edged blue-white Arc Lance bolt with no shadowBlur and no white screen flash.
        ctx.save();
        ctx.shadowBlur = 0;
        const traceBolt = () => {
          ctx.beginPath();
          ctx.moveTo(arc.points[0].x, arc.points[0].y);
          for (let i = 1; i < arc.points.length; i++) {
            ctx.lineTo(arc.points[i].x, arc.points[i].y);
          }
          ctx.stroke();
        };
        // Soft blue outer edge
        ctx.globalAlpha = alpha * 0.24;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = arc.width * 3.1;
        traceBolt();
        // Electric sky-blue body
        ctx.globalAlpha = alpha * 0.82;
        ctx.strokeStyle = arc.color;
        ctx.lineWidth = arc.width * 1.4;
        traceBolt();
        // Slender blue-white core
        ctx.globalAlpha = alpha * 0.96;
        ctx.strokeStyle = arc.coreColor;
        ctx.lineWidth = Math.max(1.1, arc.width * 0.62);
        traceBolt();
        ctx.restore();
        continue;
      }

      if (arc.style === 'gravity_tug') {
        // S-245 look: Singularity Well visible violet tug line pulling a creature back toward the dark center
        const p0 = arc.points[0];
        const p1 = arc.points[arc.points.length - 1];
        const dx = p1.x - p0.x;
        const dy = p1.y - p0.y;
        const ang = Math.atan2(dy, dx);

        ctx.save();
        ctx.shadowBlur = 0;
        // Soft purple outer pull tether
        ctx.globalAlpha = alpha * 0.42;
        ctx.strokeStyle = arc.color;
        ctx.lineWidth = arc.width * 2.4;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        // Crisp inner violet-white tug line
        ctx.globalAlpha = alpha * 0.95;
        ctx.strokeStyle = arc.coreColor;
        ctx.lineWidth = Math.max(1.8, arc.width * 0.65);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        // Two inward-pointing tug chevrons along the line pointing back toward the well
        ctx.strokeStyle = '#e9d5ff';
        ctx.lineWidth = 2.2;
        for (const frac of [0.42, 0.72]) {
          const cx = p0.x + dx * frac;
          const cy = p0.y + dy * frac;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(6, -5);
          ctx.lineTo(-4, 0);
          ctx.lineTo(6, 5);
          ctx.stroke();
          ctx.restore();
        }

        // Small violet grip ring on the pulled creature
        ctx.strokeStyle = arc.color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(p1.x, p1.y, 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        continue;
      }

      if (arc.style === 'laser') {
        // S-187 / S-244 look: straight glowing laser beam (L3 brighter, Twin dual red/orange, Focus thin red-to-white-hot + glowing spot)
        const p0 = arc.points[0];
        const p1 = arc.points[arc.points.length - 1];
        const isBright = Boolean(arc.laserBright);
        const isFocus = Boolean(arc.laserSpot);
        const heat = arc.laserHeat || 0;

        ctx.save();
        ctx.shadowBlur = 0;

        // Under-glow: wider and brighter for Level 3 / Twin; tight for Focus Laser
        ctx.globalAlpha = alpha * (isBright ? 0.5 : isFocus ? 0.32 + heat * 0.2 : 0.35);
        ctx.strokeStyle = arc.color;
        ctx.lineWidth = arc.width * (isBright ? 3.1 : isFocus ? 2.2 : 2.5);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        // Main beam
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = arc.color;
        ctx.lineWidth = arc.width;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        // White core
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = arc.coreColor;
        ctx.lineWidth = Math.max(1.5, arc.width * (isBright ? 0.48 : isFocus ? 0.42 + heat * 0.35 : 0.35));
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        // Bright dot at lens (radius 0.9 * width)
        ctx.globalAlpha = alpha * 0.95;
        ctx.fillStyle = arc.color;
        ctx.beginPath();
        ctx.arc(p0.x, p0.y, arc.width * (isBright ? 1.05 : 0.9), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = arc.coreColor;
        ctx.beginPath();
        ctx.arc(p0.x, p0.y, Math.max(1.5, arc.width * 0.48), 0, Math.PI * 2);
        ctx.fill();

        // Target impact glow (Focus Laser gets a focused glowing hot spot right on the creature)
        if (isFocus) {
          const spotR = 9 + heat * 9;
          const spotGrad = ctx.createRadialGradient(p1.x, p1.y, 1.5, p1.x, p1.y, spotR);
          spotGrad.addColorStop(0, '#ffffff');
          spotGrad.addColorStop(0.45, arc.color);
          spotGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.globalAlpha = alpha * (0.85 + heat * 0.15);
          ctx.fillStyle = spotGrad;
          ctx.beginPath();
          ctx.arc(p1.x, p1.y, spotR, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(p1.x, p1.y, 2.8 + heat * 2.6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.globalAlpha = alpha * (isBright ? 0.82 : 0.72);
          ctx.fillStyle = arc.color;
          ctx.beginPath();
          ctx.arc(p1.x, p1.y, arc.width * (isBright ? 1.65 : 1.4), 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = alpha * 0.95;
          ctx.fillStyle = arc.coreColor;
          ctx.beginPath();
          ctx.arc(p1.x, p1.y, Math.max(2, arc.width * 0.65), 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
        continue;
      }

      if (arc.style === 'harpoon_shot' || arc.style === 'harpoon_pin') {
        const p0 = arc.points[0];
        const p1 = arc.points[arc.points.length - 1];
        const dx = p1.x - p0.x;
        const dy = p1.y - p0.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const ang = Math.atan2(dy, dx);
        const isPin = arc.style === 'harpoon_pin';
        const lineAlpha = isPin ? 0.92 : Math.min(1, alpha * 1.15);
        const hLook = arc.harpoonLook;

        ctx.save();
        ctx.shadowBlur = 0;

        if (!isPin && hLook === 'chain') {
          // S-242 look: Chain Harpoon — interlocking steel chain links
          ctx.save();
          ctx.translate(p0.x, p0.y);
          ctx.rotate(ang);
          const linkStep = 11;
          const links = Math.max(2, Math.floor(dist / linkStep));
          for (let li = 0; li < links; li++) {
            const lx = li * linkStep + linkStep * 0.5;
            const flat = li % 2 === 0;
            ctx.globalAlpha = lineAlpha;
            if (flat) {
              ctx.strokeStyle = '#0f172a';
              ctx.lineWidth = 4.2;
              ctx.beginPath();
              ctx.ellipse(lx, 0, 5.2, 2.9, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.strokeStyle = '#cbd5e1';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.ellipse(lx, 0, 5.2, 2.9, 0, 0, Math.PI * 2);
              ctx.stroke();
            } else {
              ctx.strokeStyle = '#0f172a';
              ctx.lineWidth = 4.6;
              ctx.beginPath();
              ctx.moveTo(lx - 4.2, 0);
              ctx.lineTo(lx + 4.2, 0);
              ctx.stroke();
              ctx.strokeStyle = '#94a3b8';
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.moveTo(lx - 3.8, 0);
              ctx.lineTo(lx + 3.8, 0);
              ctx.stroke();
            }
          }
          ctx.restore();
        } else {
          // Weathered dark ink edge around taut hemp rope (thicker for Anchor Harpoon)
          const isAnchor = !isPin && hLook === 'anchor';
          ctx.globalAlpha = lineAlpha * 0.88;
          ctx.strokeStyle = '#2c1e12';
          ctx.lineWidth = isPin ? 3.8 : isAnchor ? arc.width + 2.6 : arc.width + 1.8;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();

          // Warm braided sea-salvage hemp rope
          ctx.globalAlpha = lineAlpha;
          ctx.strokeStyle = arc.color;
          ctx.lineWidth = isPin ? 2.2 : isAnchor ? arc.width * 0.85 : Math.max(2.0, arc.width * 0.68);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();

          // Rope-twist highlights along the line
          ctx.globalAlpha = lineAlpha * 0.85;
          ctx.strokeStyle = arc.coreColor;
          ctx.lineWidth = isAnchor ? 1.8 : 1.15;
          ctx.setLineDash(isAnchor ? [5, 5] : [4, 6]);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        if (isPin) {
          // Hooked brass/iron barb anchor and subtle rift glint holding the flier
          ctx.translate(p1.x, p1.y);
          ctx.rotate(ang);
          ctx.globalAlpha = 0.72;
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
          ctx.stroke();

          ctx.globalAlpha = 0.96;
          ctx.fillStyle = '#cbd5e1';
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(6, 0);
          ctx.lineTo(-5, -4.5);
          ctx.lineTo(-2, 0);
          ctx.lineTo(-5, 4.5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          // Harpoon head at the strike tip (L1 standard, L2/L3 bigger, Chain piercing steel, Anchor nautical anchor)
          const prog = this.isCalmMotion() ? 1 : Math.min(1, 0.35 + (arc.age / arc.life) * 0.85);
          const tipX = p0.x + dx * Math.min(1, prog);
          const tipY = p0.y + dy * Math.min(1, prog);
          ctx.translate(tipX, tipY);
          ctx.rotate(ang);
          ctx.globalAlpha = lineAlpha;

          if (hLook === 'anchor') {
            // S-242 look: Big anchor-shaped head
            // Brass anchor ring & heavy iron shank
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 7.2;
            ctx.beginPath();
            ctx.moveTo(-26, 0);
            ctx.lineTo(12, 0);
            ctx.stroke();
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 3.6;
            ctx.beginPath();
            ctx.moveTo(-24, 0);
            ctx.lineTo(11, 0);
            ctx.stroke();

            // Crossbar stock near the rope shackle
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 5.4;
            ctx.beginPath();
            ctx.moveTo(-16, -9);
            ctx.lineTo(-16, 9);
            ctx.stroke();
            ctx.strokeStyle = '#d99b38';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(-16, -8);
            ctx.lineTo(-16, 8);
            ctx.stroke();

            // Sweeping twin anchor flukes & pointed palms
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.moveTo(11, 0);
            ctx.quadraticCurveTo(4, -14, -6, -15);
            ctx.moveTo(11, 0);
            ctx.quadraticCurveTo(4, 14, -6, 15);
            ctx.stroke();
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 3.4;
            ctx.beginPath();
            ctx.moveTo(10, 0);
            ctx.quadraticCurveTo(4, -13.5, -5.5, -14.5);
            ctx.moveTo(10, 0);
            ctx.quadraticCurveTo(4, 13.5, -5.5, 14.5);
            ctx.stroke();

            // Triangular anchor palms at each fluke tip + central crown spike
            ctx.fillStyle = '#f1f5f9';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.6;
            for (const dir of [-1, 1]) {
              ctx.beginPath();
              ctx.moveTo(-9, dir * 16.5);
              ctx.lineTo(-1, dir * 11);
              ctx.lineTo(-3, dir * 18.5);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
            }
            ctx.beginPath();
            ctx.moveTo(16, 0);
            ctx.lineTo(8, -4.5);
            ctx.lineTo(8, 4.5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          } else {
            const headScale = hLook === 'l3' ? 1.48 : hLook === 'l2' ? 1.2 : hLook === 'chain' ? 1.25 : 1.0;
            ctx.scale(headScale, headScale);

            // Iron shaft behind the barbs
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 4.2;
            ctx.beginPath();
            ctx.moveTo(-24, 0);
            ctx.lineTo(2, 0);
            ctx.stroke();
            ctx.strokeStyle = hLook === 'l3' || hLook === 'chain' ? '#f8fafc' : '#cbd5e1';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(-22, 0);
            ctx.lineTo(2, 0);
            ctx.stroke();

            // Collar with rift crystal glint
            ctx.fillStyle = hLook === 'chain' ? '#64748b' : '#d99b38';
            ctx.fillRect(-10, -3.2, 5, 6.4);
            ctx.fillStyle = hLook === 'chain' ? '#e879f9' : '#c084fc';
            ctx.beginPath();
            ctx.arc(-7.5, 0, 2.2, 0, Math.PI * 2);
            ctx.fill();

            // Barbed harpoon spearhead
            ctx.fillStyle = hLook === 'l3' ? '#f8fafc' : '#e2e8f0';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(11, 0);
            ctx.lineTo(-4, -6.5);
            ctx.lineTo(-0.5, 0);
            ctx.lineTo(-4, 6.5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        }

        ctx.restore();
        continue;
      }

      // Outer electric glow stroke (S-242 / S-244: soft wide glow for Tesla L3, Storm Conduit, and Overcharge Beam)
      const isRailBright = Boolean(arc.railBright);
      const isTeslaSoft = Boolean(arc.teslaSoftGlow);
      if (isTeslaSoft) {
        ctx.globalAlpha = alpha * 0.28;
        ctx.shadowBlur = 0;
        ctx.strokeStyle = arc.color;
        ctx.lineWidth = arc.width * 4.0;
        ctx.beginPath();
        ctx.moveTo(arc.points[0].x, arc.points[0].y);
        for (let i = 1; i < arc.points.length; i++) {
          ctx.lineTo(arc.points[i].x, arc.points[i].y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = alpha * (isRailBright ? 0.74 : 0.55);
      ctx.strokeStyle = arc.color;
      ctx.lineWidth = arc.width * (isRailBright ? 2.7 : 2.4);
      ctx.shadowColor = arc.color;
      ctx.shadowBlur = this.isCalmMotion() ? 0 : isRailBright ? 14 : 12;
      ctx.beginPath();
      ctx.moveTo(arc.points[0].x, arc.points[0].y);
      for (let i = 1; i < arc.points.length; i++) {
        ctx.lineTo(arc.points[i].x, arc.points[i].y);
      }
      ctx.stroke();

      // Inner blazing white-cyan lightning core
      ctx.globalAlpha = alpha;
      ctx.shadowBlur = this.isCalmMotion() ? 0 : 6;
      ctx.strokeStyle = arc.coreColor;
      ctx.lineWidth = Math.max(1.5, arc.width * (isRailBright ? 0.88 : 0.72));
      ctx.beginPath();
      ctx.moveTo(arc.points[0].x, arc.points[0].y);
      for (let i = 1; i < arc.points.length; i++) {
        ctx.lineTo(arc.points[i].x, arc.points[i].y);
      }
      ctx.stroke();

      // S-244 look: Overcharge Beam steady white-blue focus glow on target & orb that scales with hits
      if (arc.overchargeStacks !== undefined) {
        const s = arc.overchargeStacks;
        const p0 = arc.points[0];
        const p1 = arc.points[arc.points.length - 1];
        const endR = 11 + s * 2.4;
        ctx.shadowBlur = 0;
        const endGrad = ctx.createRadialGradient(p1.x, p1.y, 2, p1.x, p1.y, endR);
        endGrad.addColorStop(0, '#ffffff');
        endGrad.addColorStop(0.5, arc.color);
        endGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
        ctx.globalAlpha = alpha * 0.9;
        ctx.fillStyle = endGrad;
        ctx.beginPath();
        ctx.arc(p1.x, p1.y, endR, 0, Math.PI * 2);
        ctx.fill();

        const orbR = 8 + s * 1.6;
        ctx.globalAlpha = alpha * 0.82;
        ctx.fillStyle = arc.color;
        ctx.beginPath();
        ctx.arc(p0.x, p0.y, orbR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(p0.x, p0.y, orbR * 0.52, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawMeteors(ctx: CanvasRenderingContext2D) {
    for (const m of this.meteors) {
      const t = Math.min(1, m.age / m.life);
      const x = m.sx + (m.tx - m.sx) * t;
      const y = m.sy + (m.ty - m.sy) * t;

      // Target warning reticle on ground
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
      ctx.fillStyle = 'rgba(251, 146, 60, 0.18)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(m.tx, m.ty, 95 * (1 - t * 0.25), 55 * (1 - t * 0.25), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Blazing fireball meteor
      const grad = ctx.createRadialGradient(x, y, 4, x, y, 46);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, '#fbbf24');
      grad.addColorStop(0.75, '#ea580c');
      grad.addColorStop(1, 'rgba(234, 88, 12, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawCraters(ctx: CanvasRenderingContext2D) {
    if (!this.craters.length) return;
    ctx.save();
    for (const c of this.craters) {
      const t = c.age / c.life;
      const alpha = t < 0.65 ? 0.55 : Math.max(0, 0.55 * (1 - (t - 0.65) / 0.35));
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(1, 0.64);
      const grad = ctx.createRadialGradient(0, 0, c.radius * 0.1, 0, 0, c.radius);
      grad.addColorStop(0, `rgba(12, 10, 9, ${alpha.toFixed(2)})`);
      grad.addColorStop(0.55, `rgba(28, 22, 20, ${(alpha * 0.72).toFixed(2)})`);
      grad.addColorStop(1, 'rgba(12, 10, 9, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, c.radius, 0, Math.PI * 2);
      ctx.fill();

      // Cooling glowing ember core in first 1.2 seconds
      if (t < 0.38) {
        const emberAlpha = (1 - t / 0.38) * 0.55;
        ctx.globalAlpha = emberAlpha;
        ctx.fillStyle = c.glowColor;
        ctx.beginPath();
        ctx.arc(0, 0, c.radius * 0.32, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private getCreatureCrystalSpots(
    type: CreatureType,
    source: HTMLCanvasElement | null
  ): CreatureCrystalSpot[] {
    const cached = this.crystalSpotCache.get(type);
    if (cached) return cached;

    const targets: Array<[number, number]> = [
      [0.26, 0.5],
      [0.74, 0.5],
      [0.36, 0.67],
      [0.64, 0.67],
      [0.31, 0.83],
      [0.69, 0.83],
    ];
    const picked: Array<[number, number]> = [];

    if (source && source.width > 4 && source.height > 4) {
      const w = source.width;
      const h = source.height;
      const sctx = source.getContext('2d', { willReadFrequently: true });
      if (sctx) {
        try {
          const data = sctx.getImageData(0, 0, w, h).data;
          const yStart = Math.floor(h * 0.4);
          const yEnd = h - 2;
          const step = Math.max(1, Math.floor(Math.min(w, h) / 48));
          const solidPts: Array<[number, number]> = [];
          for (let py = yStart; py <= yEnd; py += step) {
            for (let px = 2; px < w - 2; px += step) {
              if (data[(py * w + px) * 4 + 3] >= 170) {
                solidPts.push([px / w, py / h]);
              }
            }
          }
          if (solidPts.length >= 6) {
            for (const [tx, ty] of targets) {
              let best: [number, number] | null = null;
              let bestScore = Infinity;
              for (const minSep of [0.14, 0.08, 0.0]) {
                for (const [sx, sy] of solidPts) {
                  let tooClose = false;
                  for (const [ex, ey] of picked) {
                    if (Math.hypot(sx - ex, sy - ey) < minSep) {
                      tooClose = true;
                      break;
                    }
                  }
                  if (tooClose) continue;
                  const d = Math.hypot(sx - tx, sy - ty);
                  if (d < bestScore) {
                    bestScore = d;
                    best = [sx, sy];
                  }
                }
                if (best) break;
              }
              if (best) picked.push(best);
            }
          }
        } catch {
          // Fall back to default lower-body spots below
        }
      }
    }

    const finalCoords = picked.length === 6 ? picked : targets;
    const spots: CreatureCrystalSpot[] = finalCoords.map(([nx, ny], idx) => {
      const dirX = nx < 0.5 ? -1 : 1;
      const spikeCount = idx % 2 === 0 ? 3 : 2;
      const spikes: Array<{ angOff: number; lenMul: number; wMul: number }> =
        spikeCount === 3
          ? [
              { angOff: -0.34, lenMul: 0.13 + (idx % 3) * 0.015, wMul: 0.3 },
              { angOff: 0.02, lenMul: 0.19 + (idx % 2) * 0.025, wMul: 0.32 },
              { angOff: 0.36, lenMul: 0.14 + ((idx + 1) % 3) * 0.015, wMul: 0.28 },
            ]
          : [
              { angOff: -0.22, lenMul: 0.14 + (idx % 2) * 0.02, wMul: 0.3 },
              { angOff: 0.24, lenMul: 0.18 + (idx % 3) * 0.015, wMul: 0.32 },
            ];
      return { nx, ny, dirX, spikes };
    });

    if (source) {
      this.crystalSpotCache.set(type, spots);
    }
    return spots;
  }

  private drawCrystalSpike(
    ctx: CanvasRenderingContext2D,
    len: number,
    halfW: number,
    isHot: boolean
  ) {
    const grad = ctx.createLinearGradient(0, 0, 0, -len);
    if (isHot) {
      grad.addColorStop(0, '#f97316');
      grad.addColorStop(1, '#fde047');
    } else {
      grad.addColorStop(0, '#8b5cf6');
      grad.addColorStop(1, '#c4b5fd');
    }
    ctx.fillStyle = grad;
    ctx.strokeStyle = isHot ? '#fef08a' : '#e0e7ff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-halfW * 0.72, 0);
    ctx.lineTo(-halfW, -len * 0.44);
    ctx.lineTo(-halfW * 0.65, -len * 0.74);
    ctx.lineTo(0, -len);
    ctx.lineTo(halfW * 0.65, -len * 0.74);
    ctx.lineTo(halfW, -len * 0.44);
    ctx.lineTo(halfW * 0.72, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // One crisp white facet line
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -len * 0.92);
    ctx.lineTo(-halfW * 0.32, -len * 0.28);
    ctx.stroke();
  }

  private drawCreatureCrystals(
    ctx: CanvasRenderingContext2D,
    cr: CreatureRuntime,
    source: HTMLCanvasElement | null,
    drawW: number,
    drawH: number
  ) {
    const calm = this.isCalmMotion();
    const spots = this.getCreatureCrystalSpots(cr.type, source);
    const grow = calm ? 1 : Math.min(1, Math.max(0.08, cr.foamAge / 0.3));
    const hasEmber = cr.foamBurnDps > 0;
    const isHot = hasEmber && cr.foamAge >= 2.0;

    ctx.save();
    for (let i = 0; i < spots.length; i++) {
      const spot = spots[i];
      const sx = (spot.nx - 0.5) * drawW;
      const sy = -drawH * 0.9 + spot.ny * drawH;
      const outwardLean = spot.dirX * (0.28 + Math.abs(spot.nx - 0.5) * 0.75);

      ctx.save();
      ctx.translate(sx, sy);

      // Faint orange glow at the base before Ember Crystals flare at 2.0s
      if (hasEmber && !isHot) {
        const heatFrac = Math.min(1, cr.foamAge / 2.0);
        const glowR = drawH * 0.085;
        const g = ctx.createRadialGradient(0, 0, 1, 0, 0, glowR);
        g.addColorStop(0, `rgba(249, 115, 22, ${(0.35 + 0.35 * heatFrac).toFixed(2)})`);
        g.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, glowR, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let j = 0; j < spot.spikes.length; j++) {
        const sp = spot.spikes[j];
        const len = sp.lenMul * drawH * grow;
        const halfW = len * sp.wMul * 0.5;
        ctx.save();
        ctx.rotate(outwardLean + sp.angOff);
        this.drawCrystalSpike(ctx, len, halfW, isHot);

        // Small licking flames off the crystal tips when red-hot (skipped in Reduced Motion / Focus Mode)
        if (isHot && !calm && j === 1) {
          const flick = Math.sin(this.clock * 16 + cr.animPhase + i * 1.7) * 1.6;
          const fh = Math.max(5.5, len * 0.42);
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.moveTo(-2.8, -len * 0.88);
          ctx.quadraticCurveTo(-1.8, -len - fh * 0.45, flick * 0.55, -len - fh);
          ctx.quadraticCurveTo(1.8, -len - fh * 0.45, 2.8, -len * 0.88);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.moveTo(-1.4, -len * 0.9);
          ctx.quadraticCurveTo(0, -len - fh * 0.45, flick * 0.3, -len - fh * 0.62);
          ctx.quadraticCurveTo(1.1, -len - fh * 0.25, 1.4, -len * 0.9);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private drawCrystalDecals(ctx: CanvasRenderingContext2D) {
    if (!this.crystalDecals.length) return;
    ctx.save();
    for (const dec of this.crystalDecals) {
      const fade = Math.max(0, 1 - dec.age / dec.life);
      if (fade <= 0) continue;
      ctx.save();
      ctx.translate(dec.x, dec.y);
      ctx.globalAlpha = fade * 0.88;
      for (const sp of dec.spikes) {
        ctx.save();
        ctx.translate(sp.ox, sp.oy);
        ctx.rotate(sp.tilt);
        this.drawCrystalSpike(ctx, sp.len, sp.w * 0.5, false);
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private drawExplosions(ctx: CanvasRenderingContext2D) {
    if (!this.explosions.length) return;
    const themes: Record<ExplosionTheme, { core: string; mid: string; outer: string; edge: string }> = {
      fire: { core: '#ffffff', mid: '#fef08a', outer: '#f97316', edge: 'rgba(220, 38, 38, 0)' },
      inferno: { core: '#ffffff', mid: '#fde047', outer: '#ea580c', edge: 'rgba(185, 28, 28, 0)' },
      plasma: { core: '#ffffff', mid: '#a5f3fc', outer: '#06b6d4', edge: 'rgba(14, 116, 144, 0)' },
      electric: { core: '#ffffff', mid: '#e0f2fe', outer: '#38bdf8', edge: 'rgba(168, 85, 247, 0)' },
      frost: { core: '#ffffff', mid: '#e0f2fe', outer: '#38bdf8', edge: 'rgba(14, 165, 233, 0)' },
      earth: { core: '#fef3c7', mid: '#d6d3d1', outer: '#78716c', edge: 'rgba(41, 37, 36, 0)' },
      gravity: { core: '#ffffff', mid: '#f5d0fe', outer: '#9333ea', edge: 'rgba(56, 224, 255, 0)' },
      boss: { core: '#ffffff', mid: '#fef08a', outer: '#e879f9', edge: 'rgba(249, 115, 22, 0)' },
    };

    ctx.save();
    for (const ex of this.explosions) {
      const t = Math.min(1, ex.age / ex.life);
      const pal = themes[ex.theme];

      // Billowing multi-lobe radial fire/energy clouds
      for (const lobe of ex.lobes) {
        const lt = Math.max(0, Math.min(1, (t - lobe.delay) / Math.max(0.15, 1 - lobe.delay)));
        if (lt <= 0 || lt >= 1) continue;
        const easeOut = 1 - Math.pow(1 - lt, 3);
        const rad = ex.radius * lobe.scale * (0.28 + 0.88 * easeOut);
        const alpha = lt < 0.25 ? 0.96 : Math.max(0, (1 - (lt - 0.25) / 0.75) * 0.94);
        const lx = ex.x + lobe.ox * easeOut;
        const ly = ex.y + lobe.oy * easeOut - easeOut * (ex.theme === 'fire' || ex.theme === 'inferno' ? 14 : 4);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.globalCompositeOperation = ex.theme === 'earth' ? 'source-over' : 'lighter';
        const grad = ctx.createRadialGradient(lx, ly, rad * 0.06, lx, ly, rad);
        grad.addColorStop(0, pal.core);
        grad.addColorStop(0.28, pal.mid);
        grad.addColorStop(0.68, pal.outer);
        grad.addColorStop(1, pal.edge);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(lx, ly, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Blinding hot flash bloom in the first 28% of detonation
      if (t < 0.28) {
        const ft = t / 0.28;
        const flashR = ex.radius * (0.45 + 0.55 * ft);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = (1 - ft) * 0.92;
        const flashGrad = ctx.createRadialGradient(ex.x, ex.y, 2, ex.x, ex.y, flashR);
        flashGrad.addColorStop(0, '#ffffff');
        flashGrad.addColorStop(0.45, pal.mid);
        flashGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = flashGrad;
        ctx.beginPath();
        ctx.arc(ex.x, ex.y, flashR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  private drawNetCasts(ctx: CanvasRenderingContext2D) {
    if (this.netCasts.length === 0) return;
    const calm = this.isCalmMotion();
    ctx.save();
    for (const nc of this.netCasts) {
      const t = Math.max(0, Math.min(1, nc.age / Math.max(0.01, nc.life)));
      const nScale = nc.netScale || 1.0;
      if (nc.kind === 'grounding') {
        // S-244 look: Grounding Nets weighted net dropping a flier down into a splash ring
        const alpha = Math.max(0, 1 - t * 0.82);
        const dropEase = calm ? 1 : Math.min(1, t * 1.35);
        const pullY = nc.ty - (1 - dropEase) * 32;
        ctx.save();
        ctx.globalAlpha = alpha;
        // Dark rope outline + taut sky-blue anchor line
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.lineWidth = 5.4;
        ctx.beginPath();
        ctx.moveTo(nc.sx, nc.sy);
        ctx.quadraticCurveTo(
          (nc.sx + nc.tx) * 0.5,
          (nc.sy + pullY) * 0.5 + 16 * (1 - dropEase),
          nc.tx,
          pullY
        );
        ctx.stroke();

        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Weighted dropping net draped over the grounded flier
        const rx = (18 + (1 - dropEase) * 8) * Math.min(1.25, nScale);
        const ry = rx * 0.66;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.ellipse(nc.tx, pullY, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#e7c994';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Inner woven net crosslines
        ctx.strokeStyle = 'rgba(231, 201, 148, 0.85)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (const frac of [-0.45, 0, 0.45]) {
          ctx.moveTo(nc.tx + frac * rx, pullY - ry * 0.85);
          ctx.lineTo(nc.tx + frac * rx, pullY + ry * 0.85);
          ctx.moveTo(nc.tx - rx * 0.85, pullY + frac * ry);
          ctx.lineTo(nc.tx + rx * 0.85, pullY + frac * ry);
        }
        ctx.stroke();

        // 4 heavy iron drop weights pulling the corners down
        for (let w = 0; w < 4; w++) {
          const ang = (w / 4) * Math.PI * 2 + Math.PI * 0.25;
          const wx = nc.tx + Math.cos(ang) * rx;
          const wy = pullY + Math.sin(ang) * ry + 3;
          ctx.fillStyle = '#334155';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(wx, wy, 4.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.arc(wx - 1.2, wy - 1.2, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else {
        // Bow-launched expanding woven net arcing toward the target
        const x = nc.sx + (nc.tx - nc.sx) * t;
        const baseY = nc.sy + (nc.ty - nc.sy) * t;
        const y = baseY - (calm ? 0 : Math.sin(t * Math.PI) * nc.arcHeight);
        const spread = (8 + Math.pow(t, 0.72) * 22) * nScale;
        const rot = Math.atan2(nc.ty - nc.sy, nc.tx - nc.sx) + (calm ? 0.25 : t * 0.7);
        const alpha = t > 0.85 ? Math.max(0, (1 - t) / 0.15) : 1;

        ctx.save();
        ctx.globalAlpha = alpha;

        // Trailing tether rope whisper from the bow ballista (skipped in calm motion)
        if (!calm) {
          ctx.strokeStyle = nc.barbed ? 'rgba(100, 116, 139, 0.45)' : 'rgba(231, 201, 148, 0.35)';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(nc.sx, nc.sy);
          ctx.quadraticCurveTo(
            (nc.sx + x) * 0.5,
            Math.min(nc.sy, y) - nc.arcHeight * 0.4,
            x,
            y
          );
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Expanding woven net square (L3 bigger 4x4, Grounding heavier iron sinkers, Barbed dark iron mesh + glinting metal barbs)
        ctx.translate(x, y);
        ctx.rotate(rot);
        const half = spread;
        const cells = nScale >= 1.3 ? 4 : 3;
        const step = (half * 2) / cells;

        ctx.strokeStyle = nc.barbed ? 'rgba(15, 23, 42, 0.95)' : 'rgba(56, 36, 15, 0.88)';
        ctx.lineWidth = nScale >= 1.3 ? 3.8 : 3.2;
        ctx.beginPath();
        for (let k = 0; k <= cells; k++) {
          const p = -half + k * step;
          ctx.moveTo(p, -half);
          ctx.lineTo(p, half);
          ctx.moveTo(-half, p);
          ctx.lineTo(half, p);
        }
        ctx.stroke();

        ctx.strokeStyle = nc.barbed
          ? '#334155'
          : nc.groundingSpec
          ? '#bae6fd'
          : nScale >= 1.3
          ? '#f3d8a8'
          : '#e7c994';
        ctx.lineWidth = nScale >= 1.3 ? 1.9 : 1.6;
        ctx.stroke();

        if (nc.barbed) {
          // S-244 look: Barbed Nets — sharp glinting silver metal barbs along grid crossings
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 1.5;
          for (let r = 0; r <= cells; r++) {
            for (let c = 0; c <= cells; c++) {
              if ((r + c) % 2 !== 0) continue;
              const bx = -half + c * step;
              const by = -half + r * step;
              ctx.beginPath();
              ctx.moveTo(bx - 3.6, by - 3.6);
              ctx.lineTo(bx + 3.6, by + 3.6);
              ctx.moveTo(bx + 3.6, by - 3.6);
              ctx.lineTo(bx - 3.6, by + 3.6);
              ctx.stroke();
            }
          }
        }

        // Weighted corner balls (heavier dark iron weights for Grounding Nets, silver-red barbed tips for Barbed Nets)
        const cPts: [number, number][] = [
          [-half, -half],
          [half, -half],
          [half, half],
          [-half, half],
        ];
        const weightR = nc.groundingSpec ? 4.8 : nScale >= 1.3 ? 3.8 : 3.2;
        for (const [cx, cy] of cPts) {
          ctx.fillStyle = nc.barbed ? '#e2e8f0' : nc.groundingSpec ? '#1e293b' : '#475569';
          ctx.strokeStyle = nc.barbed ? '#ef4444' : '#0f172a';
          ctx.lineWidth = nc.groundingSpec ? 1.8 : 1.4;
          ctx.beginPath();
          ctx.arc(cx, cy, weightR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }

  private drawRings(ctx: CanvasRenderingContext2D) {
    for (const r of this.rings) {
      if (r.age < 0) continue;
      if (r.followTarget && !r.followTarget.alive) continue;
      const rx = r.followTarget ? r.followTarget.x : r.x;
      const ry = r.followTarget ? r.followTarget.y : r.y;
      const t = r.age / r.life;
      const rad = r.still ? r.r1 : r.r0 + (r.r1 - r.r0) * (1 - Math.pow(1 - t, 3));
      const alpha = Math.max(0, 1 - t);
      ctx.save();
      if (r.photonStyle) {
        // S-455 look: one soft pale-gold ring opening to the exact blast radius r1 and fading in 0.5s, with a light gold wash inside.
        // No white flash, no shadowBlur. Calm motion (r.still): one thin static ring at exact r1.
        const fade = Math.max(0, 1 - t * t);
        ctx.shadowBlur = 0;
        if (r.fortressStyle) {
          // S-529 look (replaces S-526 look): wide soft pale-gold ring opening to the exact edge of the blast and fading once in 0.8s,
          // with a light gold wash inside and a crisp dark-brown edge under the ring so pale gold shows clearly on the pale road.
          // Dawn Fortress ('a'): larger ring; Final Light ('b'): tight ring. Calm motion (r.still): still ring at exact r1, no wash. Zero shadowBlur.
          const isTight = r.fortressSpec === 'b';
          const isDawn = r.fortressSpec === 'a';
          if (r.fillAlpha && !r.still && rad > 2) {
            ctx.globalAlpha = fade * r.fillAlpha;
            ctx.fillStyle = isDawn ? '#fde68a' : '#fef3c7';
            ctx.beginPath();
            ctx.arc(rx, ry, rad, 0, Math.PI * 2);
            ctx.fill();
          }
          const edgeExtra = r.still ? 4.4 : isTight ? 3.8 : isDawn ? 4.8 : 4.4;
          ctx.globalAlpha = fade * (r.still ? 0.74 : 0.84);
          ctx.strokeStyle = '#3f2a07';
          ctx.lineWidth = r.lineWidth + edgeExtra;
          ctx.beginPath();
          ctx.arc(rx, ry, rad, 0, Math.PI * 2);
          ctx.stroke();

          ctx.globalAlpha = fade * (r.still ? 0.88 : 0.96);
          ctx.strokeStyle = r.color;
          ctx.lineWidth = r.lineWidth;
          ctx.beginPath();
          ctx.arc(rx, ry, rad, 0, Math.PI * 2);
          ctx.stroke();

          if (!r.still && isTight && rad > 12) {
            // Subtle crisp inner gold rim on Final Light's tight ring
            ctx.globalAlpha = fade * 0.42;
            ctx.strokeStyle = '#fffbeb';
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.arc(rx, ry, Math.max(4, rad - 3.5), 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
          continue;
        }
        if (r.novaStyle) {
          // S-508 look (replaces S-505 look): wide soft pale blue ring opening to exact blast edge r1 with a light inner wash,
          // backed by a crisp deep-blue edge so students see pale blue cleanly on the pale road (contrast >= 2.4).
          // Calm motion (r.still): still ring at exact r1, no inner wash. Never flashes, zero shadowBlur.
          if (r.fillAlpha && !r.still && rad > 2) {
            ctx.globalAlpha = fade * r.fillAlpha;
            ctx.fillStyle = '#bfdbfe';
            ctx.beginPath();
            ctx.arc(rx, ry, rad, 0, Math.PI * 2);
            ctx.fill();
          }
          const edgeExtra = r.still ? 4.4 : r.novaTight ? 3.6 : 4.2; // S-518: the dark edge shows on the pale road
          ctx.globalAlpha = fade * (r.still ? 0.72 : 0.82);
          ctx.strokeStyle = '#0f1f44';
          ctx.lineWidth = r.lineWidth + edgeExtra;
          ctx.beginPath();
          ctx.arc(rx, ry, rad, 0, Math.PI * 2);
          ctx.stroke();

          ctx.globalAlpha = fade * (r.still ? 0.86 : 0.94);
          ctx.strokeStyle = r.color;
          ctx.lineWidth = r.lineWidth;
          ctx.beginPath();
          ctx.arc(rx, ry, rad, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          continue;
        }
        if (r.still) {
          if (r.starfallStyle) {
            ctx.globalAlpha = fade * 0.65;
            ctx.strokeStyle = '#4a2906';
            ctx.lineWidth = r.lineWidth + 2.0;
            ctx.beginPath();
            ctx.arc(rx, ry, r.r1, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.globalAlpha = fade * 0.72;
          ctx.strokeStyle = r.color;
          ctx.lineWidth = r.lineWidth;
          ctx.beginPath();
          ctx.arc(rx, ry, r.r1, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          if (r.fillAlpha && rad > 2) {
            ctx.globalAlpha = fade * r.fillAlpha;
            ctx.fillStyle = '#fde68a';
            ctx.beginPath();
            ctx.arc(rx, ry, rad, 0, Math.PI * 2);
            ctx.fill();
          }
          if (r.starfallStyle) {
            // Subtle warm dark-brown rim outside Starfall's gold ring so it stays easy to see on pale roads
            ctx.globalAlpha = fade * 0.44;
            ctx.strokeStyle = '#4a2906';
            ctx.lineWidth = Math.max(2.6, r.lineWidth * (1 - t * 0.35) + 2.4);
            ctx.beginPath();
            ctx.arc(rx, ry, rad, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            // Soft outer warm-gold halo
            ctx.globalAlpha = fade * 0.24;
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = r.lineWidth + 4.4;
            ctx.beginPath();
            ctx.arc(rx, ry, rad, 0, Math.PI * 2);
            ctx.stroke();
          }
          // Main soft pale-gold ring at exact blast radius
          ctx.globalAlpha = fade * 0.82;
          ctx.strokeStyle = r.color;
          ctx.lineWidth = Math.max(1.4, r.lineWidth * (1 - t * 0.35));
          ctx.beginPath();
          ctx.arc(rx, ry, rad, 0, Math.PI * 2);
          ctx.stroke();
          // Gentle warm-cream inner edge (soft, no bright flash)
          ctx.globalAlpha = fade * 0.36;
          ctx.strokeStyle = '#fffbeb';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(rx, ry, Math.max(1, rad - 1.2), 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
        continue;
      }
      if (r.gammaStyle) {
        // S-403 look: Gamma Burst soft yellow-green ring that spreads once where the ray lands and fades (no shadowBlur, no flash).
        const fade = Math.max(0, 1 - t * t);
        ctx.shadowBlur = 0;
        if (r.fillAlpha) {
          ctx.globalAlpha = fade * r.fillAlpha;
          ctx.fillStyle = '#a3e635';
          ctx.beginPath();
          ctx.ellipse(rx, ry, rad, rad * 0.68, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // Soft outer yellow-green edge
        ctx.globalAlpha = fade * 0.26;
        ctx.strokeStyle = '#84cc16';
        ctx.lineWidth = r.lineWidth + 3.8;
        ctx.beginPath();
        ctx.ellipse(rx, ry, rad, rad * 0.68, 0, 0, Math.PI * 2);
        ctx.stroke();
        // Main soft yellow-green ring
        ctx.globalAlpha = fade * 0.78;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = Math.max(1.2, r.lineWidth * (1 - t * 0.35));
        ctx.beginPath();
        ctx.ellipse(rx, ry, rad, rad * 0.68, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        continue;
      }
      if (r.sonicStyle) {
        // S-310 look: pale blue rings of sound spreading smoothly from the Sonic Cannon horn and fading (no flashing)
        const easeY = r.still ? ry + 34 : ry + 34 * (1 - Math.pow(1 - t, 2));
        const fade = Math.max(0, 1 - t * t);
        if (r.fillAlpha) {
          ctx.globalAlpha = fade * r.fillAlpha;
          ctx.fillStyle = r.color;
          ctx.beginPath();
          ctx.ellipse(rx, easeY, rad, rad * 0.68, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // Soft acoustic outer halo
        ctx.globalAlpha = fade * (r.sonicStyle === 'shockwave' ? 0.42 : r.sonicStyle === 'resonator' ? 0.28 : 0.3);
        ctx.strokeStyle = r.sonicStyle === 'shockwave' ? '#7dd3fc' : '#38bdf8';
        ctx.lineWidth = r.sonicStyle === 'resonator' ? r.lineWidth + 2.2 : r.lineWidth + 3.6;
        ctx.beginPath();
        ctx.ellipse(rx, easeY, rad, rad * 0.68, 0, 0, Math.PI * 2);
        ctx.stroke();
        // Crisp pale blue sound wave crest
        ctx.globalAlpha = fade * (r.sonicStyle === 'shockwave' ? 0.96 : r.sonicStyle === 'resonator' ? 0.98 : 0.88);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.still ? r.lineWidth : Math.max(1.2, r.lineWidth * (1 - t * 0.4));
        ctx.beginPath();
        ctx.ellipse(rx, easeY, rad, rad * 0.68, 0, 0, Math.PI * 2);
        ctx.stroke();
        // Resonator: thin sharp inner harmonic edge
        if (r.sonicStyle === 'resonator' && rad > 18) {
          ctx.globalAlpha = fade * 0.9;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.ellipse(rx, easeY, rad * 0.92, rad * 0.92 * 0.68, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
        continue;
      }
      if (r.reticle) {
        // S-242 look: small steady fading gold target mark around the creature Hunter Lens aims at
        ctx.globalAlpha = alpha * 0.92;
        ctx.translate(rx, ry);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, rad + 4, (rad + 4) * 0.65, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.lineWidth;
        ctx.beginPath();
        ctx.ellipse(0, 0, rad + 4, (rad + 4) * 0.65, 0, 0, Math.PI * 2);
        ctx.moveTo(-(rad + 9), 0);
        ctx.lineTo(-(rad + 1), 0);
        ctx.moveTo(rad + 1, 0);
        ctx.lineTo(rad + 9, 0);
        ctx.moveTo(0, -(rad * 0.65 + 7));
        ctx.lineTo(0, -(rad * 0.65 + 1));
        ctx.moveTo(0, rad * 0.65 + 1);
        ctx.lineTo(0, rad * 0.65 + 7);
        ctx.stroke();
        ctx.restore();
        continue;
      }
      if (r.acidHiss) {
        // S-243 look: Melt Jet hissing bright green glow on the creature it hits
        const cy = ry - 18;
        ctx.globalAlpha = alpha * 0.9;
        const hissGrad = ctx.createRadialGradient(rx, cy, 3, rx, cy, 24);
        hissGrad.addColorStop(0, 'rgba(220, 252, 231, 0.85)');
        hissGrad.addColorStop(0.45, 'rgba(74, 222, 128, 0.55)');
        hissGrad.addColorStop(1, 'rgba(34, 197, 94, 0)');
        ctx.fillStyle = hissGrad;
        ctx.beginPath();
        ctx.arc(rx, cy, 24, 0, Math.PI * 2);
        ctx.fill();
        if (!this.isCalmMotion()) {
          ctx.strokeStyle = '#bbf7d0';
          ctx.lineWidth = 1.6;
          for (let b = 0; b < 3; b++) {
            const bx = rx + (b - 1) * 9;
            const by = cy - 6 - t * (14 + b * 4);
            ctx.beginPath();
            ctx.arc(bx, by, 2.5 + (b % 2), 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        ctx.restore();
        continue;
      }
      if (r.mistCloud) {
        // S-243 look: Caustic Cloud green mist that puffs out over the blast area and fades
        const mistAlpha = Math.max(0, 1 - t * t);
        ctx.globalAlpha = mistAlpha;
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * Math.PI * 2 + 0.4;
          const dist = k === 0 ? 0 : rad * 0.54;
          const mx = rx + Math.cos(ang) * dist;
          const my = ry + Math.sin(ang) * dist * 0.68;
          const pr = k === 0 ? rad * 0.72 : rad * 0.48;
          const mg = ctx.createRadialGradient(mx, my, pr * 0.1, mx, my, pr);
          mg.addColorStop(0, 'rgba(217, 249, 157, 0.46)');
          mg.addColorStop(0.55, 'rgba(132, 204, 22, 0.3)');
          mg.addColorStop(1, 'rgba(101, 163, 13, 0)');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.ellipse(mx, my, pr, pr * 0.68, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = mistAlpha * 0.55;
        ctx.strokeStyle = '#a3e635';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(rx, ry, rad, rad * 0.68, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        continue;
      }
      ctx.beginPath();
      if (r.circle) {
        ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      } else {
        ctx.ellipse(rx, ry, rad, rad * 0.68, 0, 0, Math.PI * 2);
      }
      if (r.lineWidth > 0) {
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.still ? r.lineWidth : r.lineWidth * (1 - t * 0.5);
        ctx.stroke();
      }
      if (r.fillAlpha) {
        ctx.globalAlpha = alpha * r.fillAlpha;
        ctx.fillStyle = r.color;
        ctx.fill();
      }
      // S-243 look: Storm Flak wide ring of shrapnel puffs
      if (r.shrapnelPuffs && r.shrapnelPuffs > 0) {
        const puffAlpha = Math.max(0, 1 - t);
        const ringRad = rad * 0.88;
        for (let i = 0; i < r.shrapnelPuffs; i++) {
          const ang = (i / r.shrapnelPuffs) * Math.PI * 2 + 0.25;
          const px = rx + Math.cos(ang) * ringRad;
          const py = ry + Math.sin(ang) * ringRad;
          const pr = 11 + (i % 2) * 3;
          ctx.globalAlpha = puffAlpha * 0.62;
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = puffAlpha * 0.72;
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(px, py, pr * 0.36, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // S-244 look: Crystal Bloom ring of crystal spikes bursting across the blast
      if (r.crystalSpikes && r.crystalSpikes > 0) {
        const pop = r.still ? 1 : Math.min(1, t / 0.18);
        const spikeAlpha = Math.max(0, 1 - t * t);
        const ringR = r.r1 * 0.78 * pop;
        ctx.globalAlpha = spikeAlpha;
        for (let i = 0; i < r.crystalSpikes; i++) {
          const ang = (i / r.crystalSpikes) * Math.PI * 2 + 0.15;
          const bx = rx + Math.cos(ang) * ringR;
          const by = ry + Math.sin(ang) * ringR * 0.68;
          const h = (20 + (i % 3) * 6) * pop;
          const lean = Math.cos(ang) * 7 * pop;
          const w = 5.2;
          ctx.fillStyle = i % 2 === 0 ? '#c4b5fd' : '#a78bfa';
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(bx - w, by);
          ctx.lineTo(bx - w * 0.65 + lean * 0.45, by - h * 0.55);
          ctx.lineTo(bx + lean, by - h);
          ctx.lineTo(bx + w * 0.65 + lean * 0.45, by - h * 0.55);
          ctx.lineTo(bx + w, by);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
      // S-244 look: Glacier Totem quick crawling wave of ice across the ring
      if (r.iceWave) {
        const waveAlpha = Math.max(0, 1 - t);
        ctx.globalAlpha = waveAlpha * 0.92;
        ctx.strokeStyle = '#f0f9ff';
        ctx.lineWidth = 3.2;
        const pts = 24;
        ctx.beginPath();
        for (let i = 0; i <= pts; i++) {
          const ang = (i / pts) * Math.PI * 2;
          const tooth = i % 2 === 0 ? 1.07 : 0.94;
          const wx = rx + Math.cos(ang) * rad * tooth;
          const wy = ry + Math.sin(ang) * rad * 0.68 * tooth;
          if (i === 0) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.closePath();
        ctx.stroke();

        // Trailing crystalline frost sheen inside the advancing ice front
        ctx.globalAlpha = waveAlpha * 0.42;
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.ellipse(rx, ry, Math.max(4, rad - 8), Math.max(3, (rad - 8) * 0.68), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // S-245 look: Quake Golem dust shock ring across the ground under held creatures
      if (r.dustShock) {
        const dustAlpha = Math.max(0, 1 - t);
        // Dusty puffs rolling around the shock ring perimeter
        for (let i = 0; i < 10; i++) {
          const ang = (i / 10) * Math.PI * 2 + 0.18;
          const px = rx + Math.cos(ang) * rad * 0.96;
          const py = ry + Math.sin(ang) * rad * 0.65;
          const pr = 9 + (i % 3) * 3;
          ctx.globalAlpha = dustAlpha * 0.58;
          ctx.fillStyle = i % 2 === 0 ? '#a8845a' : '#d6b88d';
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
        }
        // Crisp inner earth fissure cracks radiating from under the golem
        ctx.globalAlpha = dustAlpha * 0.75;
        ctx.strokeStyle = '#573b22';
        ctx.lineWidth = 2.4;
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * Math.PI * 2 + 0.35;
          const x1 = rx + Math.cos(ang) * Math.min(20, rad * 0.3);
          const y1 = ry + Math.sin(ang) * Math.min(13, rad * 0.2);
          const x2 = rx + Math.cos(ang) * rad * 0.85;
          const y2 = ry + Math.sin(ang) * rad * 0.58;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      }
      // S-281 look: Ashfall Titan Eruption jagged molten basalt cracks reaching out to the edge of the ring
      if (r.eruptionCracks) {
        const crackAlpha = Math.max(0, 1 - t);
        const crackReach = r.still ? r.r1 : rad;
        const crackCount = 8;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let k = 0; k < crackCount; k++) {
          const ang = (k / crackCount) * Math.PI * 2 + 0.22;
          const perp = ang + Math.PI * 0.5;
          const p0x = rx + Math.cos(ang) * Math.min(20, crackReach * 0.16);
          const p0y = ry + Math.sin(ang) * Math.min(14, crackReach * 0.11);
          const jag1 = (k % 2 === 0 ? 1 : -1) * Math.min(12, crackReach * 0.08);
          const p1x = rx + Math.cos(ang) * crackReach * 0.48 + Math.cos(perp) * jag1;
          const p1y = ry + Math.sin(ang) * crackReach * 0.48 * 0.68 + Math.sin(perp) * jag1 * 0.68;
          const jag2 = -jag1 * 0.7;
          const p2x = rx + Math.cos(ang) * crackReach * 0.76 + Math.cos(perp) * jag2;
          const p2y = ry + Math.sin(ang) * crackReach * 0.76 * 0.68 + Math.sin(perp) * jag2 * 0.68;
          const p3x = rx + Math.cos(ang) * crackReach * 0.98;
          const p3y = ry + Math.sin(ang) * crackReach * 0.98 * 0.68;

          // Dark basalt seam outline
          ctx.globalAlpha = crackAlpha * 0.85;
          ctx.strokeStyle = '#431407';
          ctx.lineWidth = 4.6;
          ctx.beginPath();
          ctx.moveTo(p0x, p0y);
          ctx.lineTo(p1x, p1y);
          ctx.lineTo(p2x, p2y);
          ctx.lineTo(p3x, p3y);
          ctx.stroke();

          // Glowing orange-gold magma inside the fissure
          ctx.globalAlpha = crackAlpha * 0.92;
          ctx.strokeStyle = k % 2 === 0 ? '#fb923c' : '#fde047';
          ctx.lineWidth = 2.0;
          ctx.stroke();
        }
      }
      // S-241 look: Ice Lance ground spikes erupting in a tight circle and fading within 0.5s
      if (r.iceSpikes && r.iceSpikes > 0) {
        const pop = Math.min(1, t / 0.2);
        const spikeAlpha = Math.max(0, 1 - t * t);
        const ringR = Math.min(r.r1 * 0.55, 26);
        ctx.globalAlpha = spikeAlpha;
        for (let i = 0; i < r.iceSpikes; i++) {
          const ang = (i / r.iceSpikes) * Math.PI * 2 + 0.35;
          const bx = rx + Math.cos(ang) * ringR;
          const by = ry + Math.sin(ang) * ringR * 0.64;
          const h = (18 + (i % 2) * 6) * pop;
          const lean = Math.cos(ang) * 5 * pop;
          const w = 4.2;
          ctx.fillStyle = i % 2 === 0 ? '#f0f9ff' : '#bae6fd';
          ctx.strokeStyle = '#0369a1';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(bx - w, by);
          ctx.lineTo(bx + lean, by - h);
          ctx.lineTo(bx + w, by);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D) {
    // Combat sparks, fiery streaks, shards & rising smoke
    for (const p of this.particles) {
      const t = p.age / p.life;
      const alpha = Math.max(0, 1 - t);
      ctx.save();
      if (p.kind === 'smoke') {
        ctx.globalAlpha = alpha * 0.72;
        ctx.fillStyle = p.color;
        const rad = p.r * (0.75 + t * 1.15);
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'streak') {
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.4, p.r * (0.55 + 0.5 * alpha));
        ctx.lineCap = 'round';
        const tail = 0.055;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * tail, p.y - p.vy * tail);
        ctx.stroke();
      } else if (p.kind === 'crystalChip') {
        // S-403 look: small clear cut-glass crystal chip falling and fading cleanly (no shadowBlur).
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        const s = p.r * (0.72 + 0.28 * alpha);
        ctx.fillStyle = 'rgba(224, 242, 254, 0.74)';
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.3);
        ctx.lineTo(s * 0.85, -s * 0.15);
        ctx.lineTo(s * 0.35, s * 1.05);
        ctx.lineTo(-s * 0.65, s * 0.6);
        ctx.lineTo(-s * 0.8, -s * 0.45);
        ctx.closePath();
        ctx.fill();
        // Bright clear glass facet highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.25);
        ctx.lineTo(s * 0.78, -s * 0.15);
        ctx.lineTo(-s * 0.15, s * 0.05);
        ctx.closePath();
        ctx.fill();
        // Crisp dark slate ink rim so clear chips read on stone
        ctx.strokeStyle = 'rgba(30, 58, 95, 0.76)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.3);
        ctx.lineTo(s * 0.85, -s * 0.15);
        ctx.lineTo(s * 0.35, s * 1.05);
        ctx.lineTo(-s * 0.65, s * 0.6);
        ctx.lineTo(-s * 0.8, -s * 0.45);
        ctx.closePath();
        ctx.stroke();
      } else if (p.kind === 'shard') {
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        const s = p.r * (0.5 + 0.55 * alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.35);
        ctx.lineTo(s * 0.72, 0);
        ctx.lineTo(0, s * 1.1);
        ctx.lineTo(-s * 0.72, 0);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'plus') {
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        const s = p.r * (0.7 + 0.35 * alpha);
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(10, 28, 16, 0.8)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-s, 0);
        ctx.lineTo(s, 0);
        ctx.moveTo(0, -s);
        ctx.lineTo(0, s);
        ctx.stroke();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-s, 0);
        ctx.lineTo(s, 0);
        ctx.moveTo(0, -s);
        ctx.lineTo(0, s);
        ctx.stroke();
      } else {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // S-244 / S-245 look: creature status overlays (Stasis Anchor violet shell, Glacier melting ice block, Ember Crystals glow, Barbed Nets glints, Tar Pit drips, Corrosive Fog sparks)
    const calm = this.isCalmMotion();
    const tarPits = this.defenders.filter((d) => d.type === 'spike' && d.spec === 'b');
    const corrosiveFogs = this.defenders.filter((d) => d.type === 'fog' && d.spec === 'b');

    for (const cr of this.creatures) {
      if (!cr.alive) continue;
      const isBoss = Boolean(CREATURES[cr.type].isBoss);
      const scale = isBoss ? 1.45 : 1.0;

      // Stasis Anchor (S-245): still translucent violet shell around locked creatures for the lock time
      if (cr.freezeTimer > 0 && cr.stasisLocked) {
        const sw = 21 * scale;
        const sh = 42 * scale;
        const baseY = cr.y + 2;
        ctx.save();
        ctx.translate(cr.x, baseY);

        // Soft steady pale-violet stasis ground ring
        ctx.strokeStyle = 'rgba(221, 214, 254, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 1, sw * 1.08, 7 * scale, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Still hexagonal translucent violet shell
        const sGrad = ctx.createLinearGradient(-sw, -sh, sw, 0);
        sGrad.addColorStop(0, 'rgba(245, 243, 255, 0.52)');
        sGrad.addColorStop(0.5, 'rgba(196, 181, 253, 0.36)');
        sGrad.addColorStop(1, 'rgba(139, 92, 246, 0.48)');
        ctx.fillStyle = sGrad;
        ctx.strokeStyle = '#ddd6fe';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, -sh);
        ctx.lineTo(sw, -sh * 0.72);
        ctx.lineTo(sw * 0.94, -sh * 0.16);
        ctx.lineTo(0, 2);
        ctx.lineTo(-sw * 0.94, -sh * 0.16);
        ctx.lineTo(-sw, -sh * 0.72);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Crisp still vertical prism highlight
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -sh * 0.94);
        ctx.lineTo(0, -4);
        ctx.stroke();
        ctx.restore();
      } else if (cr.freezeTimer > 0 && cr.shockStunned) {
        // S-275: Shock Trap stun drawn as small yellow and pale blue lightning arcs with a faint yellow glow (no ice block)
        const rad = 22 * scale;
        const cy = cr.y - 19 * scale;
        const step = calm ? 0 : Math.floor(this.clock * 14 + cr.animPhase * 3);
        ctx.save();
        ctx.translate(cr.x, cy);

        // Faint yellow electric glow around the creature
        const glowR = rad * 1.18;
        const sGlow = ctx.createRadialGradient(0, 0, rad * 0.12, 0, 0, glowR);
        sGlow.addColorStop(0, 'rgba(253, 224, 71, 0.30)');
        sGlow.addColorStop(0.6, 'rgba(250, 204, 21, 0.14)');
        sGlow.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = sGlow;
        ctx.beginPath();
        ctx.arc(0, 0, glowR, 0, Math.PI * 2);
        ctx.fill();

        // 4 small jagged yellow and pale blue lightning lines flickering around the creature
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let b = 0; b < 4; b++) {
          const seed = step * 19 + b * 41 + Math.round(cr.animPhase * 11);
          const a0 = (b * Math.PI) / 2 + (((seed * 37) % 100) / 100 - 0.5) * 0.65;
          const span = 0.95 + (((seed * 23) % 100) / 100) * 0.45;
          const isBlue = b % 2 === 1;
          ctx.strokeStyle = isBlue ? '#bae6fd' : '#fde047';
          ctx.lineWidth = isBlue ? 1.6 : 2.1;
          ctx.beginPath();
          const segs = 4;
          for (let s = 0; s <= segs; s++) {
            const t = s / segs;
            const ang = a0 + t * span;
            const jitter = s === 0 || s === segs ? 0 : ((((seed + s * 29) % 11) - 5) / 5) * 0.34;
            const rr = rad * (0.68 + jitter);
            const px = Math.cos(ang) * rr;
            const py = Math.sin(ang) * rr * 0.88;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        ctx.restore();
      } else if (cr.freezeTimer > 0 && cr.timeLocked) {
        // S-376 look (replaces S-373 look): still, thin antique-gold ring at the feet of a Time Locked creature (no ice, no blue, no flashing).
        const rx = 22 * scale;
        const ry = 8 * scale;
        ctx.save();
        ctx.strokeStyle = 'rgba(245, 208, 108, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cr.x, cr.y + 3, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(254, 243, 199, 0.42)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(cr.x, cr.y + 3, rx * 0.82, ry * 0.82, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(253, 230, 138, 0.85)';
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2;
          ctx.beginPath();
          ctx.arc(cr.x + Math.cos(a) * rx, cr.y + 3 + Math.sin(a) * ry, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (cr.freezeTimer > 0) {
        // Glacier Totem (S-244): translucent faceted ice block encasing frozen creatures that visibly melts away
        const melt = Math.min(1, cr.freezeTimer / 0.65);
        const bw = 20 * scale;
        const bh = (36 * melt + 6) * scale;
        const baseY = cr.y + 2;
        ctx.save();
        ctx.translate(cr.x, baseY);

        // Pale melt-water puddle at the creature's base as the block melts
        ctx.fillStyle = `rgba(186, 230, 253, ${(0.34 * (1 - melt * 0.45)).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(0, 1, bw * (1.05 + (1 - melt) * 0.35), 7 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Faceted ice block body
        ctx.globalAlpha = 0.25 + melt * 0.55;
        const iceGrad = ctx.createLinearGradient(-bw, -bh, bw, 0);
        iceGrad.addColorStop(0, 'rgba(240, 249, 255, 0.85)');
        iceGrad.addColorStop(0.5, 'rgba(125, 211, 252, 0.58)');
        iceGrad.addColorStop(1, 'rgba(56, 189, 248, 0.72)');
        ctx.fillStyle = iceGrad;
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-bw, 0);
        ctx.lineTo(-bw * 0.92, -bh * 0.88);
        ctx.lineTo(-bw * 0.42, -bh);
        ctx.lineTo(bw * 0.52, -bh * 0.96);
        ctx.lineTo(bw, -bh * 0.78);
        ctx.lineTo(bw * 0.94, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Diagonal glossy crystal facet line
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-bw * 0.52, -bh * 0.82);
        ctx.lineTo(-bw * 0.12, -bh * 0.22);
        ctx.moveTo(bw * 0.18, -bh * 0.76);
        ctx.lineTo(bw * 0.52, -bh * 0.35);
        ctx.stroke();

        // Gentle falling melt drops when melting and not in calm motion
        if (!calm && melt < 0.88) {
          const dropT = (this.clock * 2.2 + cr.animPhase) % 1;
          ctx.fillStyle = '#e0f2fe';
          ctx.globalAlpha = (1 - dropT) * 0.8;
          ctx.beginPath();
          ctx.arc(-bw * 0.55, -bh * 0.5 + dropT * bh * 0.5, 2.2, 0, Math.PI * 2);
          ctx.arc(bw * 0.48, -bh * 0.65 + ((dropT + 0.5) % 1) * bh * 0.65, 2.0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // S-376 look: drifting pale-gold specks on Chrono-slowed creatures, and small rust-orange flecks on creatures inside Decay Field (off in calm motion and while Time Locked).
      if (!calm && !(cr.freezeTimer > 0 && cr.timeLocked) && ((cr.chronoDecayTimer || 0) > 0 || (cr.chronoTimer || 0) > 0)) {
        const isDecay = (cr.chronoDecayTimer || 0) > 0;
        const hSpan = (isBoss ? 56 : 34) * scale;
        const wSpan = (isBoss ? 22 : 14) * scale;
        const baseTop = cr.y - hSpan - 6;
        ctx.save();
        for (let i = 0; i < 3; i++) {
          // S-379: a fixed offset for each creature. (animPhase moves 8.5 a second, so the specks raced and flickered.)
          const t = (this.clock * (isDecay ? 0.56 : 0.42) + (parseInt(cr.id.slice(3), 10) || 0) * 0.37 + i * 0.333) % 1;
          const alpha = Math.sin(t * Math.PI) * (isDecay ? 0.82 : 0.78);
          if (alpha <= 0.04) continue;
          const side = i === 0 ? -0.85 : i === 1 ? 0.85 : 0.1;
          const driftX = isDecay ? side * (wSpan * (0.65 + t * 0.55)) : side * wSpan + Math.sin(t * Math.PI * 2 + i) * 2.2;
          const px = cr.x + driftX;
          const py = baseTop + t * (hSpan + 6);
          ctx.globalAlpha = alpha;
          if (isDecay) {
            ctx.fillStyle = i === 0 ? '#ea580c' : i === 1 ? '#c2410c' : '#fb923c';
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(t * 2.4 + i * 1.3);
            const sz = (i === 1 ? 2.4 : 3.0) * Math.min(1.25, scale);
            ctx.fillRect(-sz * 0.5, -sz * 0.4, sz, sz * 0.75);
            ctx.restore();
          } else {
            ctx.fillStyle = i === 0 ? '#fef08a' : i === 1 ? '#fde68a' : '#f5d06c';
            const rad = (i === 2 ? 1.6 : 2.1) * Math.min(1.25, scale);
            ctx.beginPath();
            ctx.arc(px, py, rad, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      // Ember Crystals: steady glowing red-orange aura once crystals ignite after 2 seconds (clearly visible in calm motion too)
      if (cr.foamTimer > 0 && cr.foamIgnited) {
        const cy = cr.y - (isBoss ? 42 : 24);
        const auraR = 24 * scale;
        ctx.save();
        const eg = ctx.createRadialGradient(cr.x, cy, 3, cr.x, cy, auraR);
        eg.addColorStop(0, 'rgba(251, 146, 60, 0.42)');
        eg.addColorStop(0.55, 'rgba(239, 68, 68, 0.24)');
        eg.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = eg;
        ctx.beginPath();
        ctx.arc(cr.x, cy, auraR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Barbed Nets: glinting silver metal barbs and small red spark glints on caught creatures
      if ((cr.netBarbedTimer || 0) > 0) {
        const cy = cr.y - (isBoss ? 36 : 20);
        const bw = 16 * scale;
        const bh = 12 * scale;
        ctx.save();
        ctx.translate(cr.x, cy);
        // Dark barbed cord strands + glinting silver barbs
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.82)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-bw, -bh * 0.5);
        ctx.lineTo(bw, bh * 0.5);
        ctx.moveTo(-bw, bh * 0.5);
        ctx.lineTo(bw, -bh * 0.5);
        ctx.stroke();

        const barbPts: [number, number][] = [
          [-bw * 0.65, -bh * 0.35],
          [0, 0],
          [bw * 0.65, bh * 0.35],
          [-bw * 0.55, bh * 0.4],
          [bw * 0.55, -bh * 0.4],
        ];
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1.5;
        for (const [bx, by] of barbPts) {
          ctx.beginPath();
          ctx.moveTo(bx - 3.4, by);
          ctx.lineTo(bx + 3.4, by);
          ctx.moveTo(bx, by - 3.4);
          ctx.lineTo(bx, by + 3.4);
          ctx.stroke();
        }
        // Small steady red spark glints on caught creatures
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(-bw * 0.65, -bh * 0.35, 2.1, 0, Math.PI * 2);
        ctx.arc(bw * 0.65, bh * 0.35, 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fca5a5';
        ctx.beginPath();
        ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Tar Pit (S-245): small glossy black tar drips trailing at the feet of creatures in/leaving Tar Pit
      if (tarPits.length > 0 && !this.isFlying(cr)) {
        const inTar = tarPits.some(
          (tp) =>
            Math.hypot(cr.x - tp.pad.x, cr.y - tp.pad.y) <=
            ((this.getDefenderStats(tp).radius || 2.2) * this.RANGE_UNIT_PX) * 1.25
        );
        if (inTar) {
          const dirX = Math.hypot(cr.vx, cr.vy) > 0.01 ? cr.vx / Math.hypot(cr.vx, cr.vy) : 1;
          const dirY = Math.hypot(cr.vx, cr.vy) > 0.01 ? cr.vy / Math.hypot(cr.vx, cr.vy) : 0;
          ctx.save();
          ctx.fillStyle = 'rgba(9, 13, 22, 0.9)';
          ctx.strokeStyle = 'rgba(71, 85, 105, 0.55)';
          ctx.lineWidth = 1;
          for (let d = 0; d < 3; d++) {
            const back = (d + 1) * 7.5;
            const dx = cr.x - dirX * back + (d === 1 ? -4 : 3);
            const dy = cr.y + 3 - dirY * back + (d === 2 ? 2 : -1);
            const rx = (4.2 - d * 0.8) * scale;
            ctx.beginPath();
            ctx.ellipse(dx, dy, rx, rx * 0.58, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // Corrosive Fog (S-245): crisp acid-green hissing spark glints on ground creatures inside the cloud
      if (corrosiveFogs.length > 0 && !this.isFlying(cr)) {
        const inCorrosive = corrosiveFogs.some(
          (cf) =>
            Math.hypot(cr.x - cf.pad.x, cr.y - cf.pad.y) <=
            (this.getDefenderStats(cf).radius || 3) * this.RANGE_UNIT_PX
        );
        if (inCorrosive) {
          const cy = cr.y - (isBoss ? 34 : 19);
          ctx.save();
          ctx.strokeStyle = '#86efac';
          ctx.lineWidth = 1.6;
          ctx.lineCap = 'round';
          const sparkOffsets: Array<[number, number]> = [
            [-11 * scale, -7 * scale],
            [10 * scale, -3 * scale],
            [0, -14 * scale],
          ];
          for (const [ox, oy] of sparkOffsets) {
            ctx.beginPath();
            ctx.moveTo(cr.x + ox - 3, cy + oy);
            ctx.lineTo(cr.x + ox + 3, cy + oy);
            ctx.moveTo(cr.x + ox, cy + oy - 3);
            ctx.lineTo(cr.x + ox, cy + oy + 3);
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    }

    // Gentle sunlit pollen & violet Rift motes
    if (!this.focusMode) {
      for (const m of this.ambientMotes) {
        const mx = m.x + Math.sin(this.clock * m.speed + m.phase) * 18;
        const my = m.y + Math.cos(this.clock * m.speed * 0.8 + m.phase) * 12;
        const alpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(this.clock * 2.2 + m.phase));
        ctx.fillStyle = m.violet
          ? `rgba(232, 121, 249, ${alpha.toFixed(2)})`
          : this.level.worldId === 'w2'
          ? `rgba(251, 146, 60, ${alpha.toFixed(2)})`
          : `rgba(254, 240, 138, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(mx, my, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const ft of this.floatingTexts) {
      const t = ft.age / ft.life;
      const alpha = t < 0.7 ? 1 : Math.max(0, (1 - t) / 0.3);
      ctx.globalAlpha = alpha;
      const fontSize = Math.round(22 * ft.scale);
      ctx.font = `800 ${fontSize}px Lexend, system-ui, sans-serif`;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }

  private drawLandmarkBadges(ctx: CanvasRenderingContext2D) {
    // 1. "The Rift" badge above the Rift Portal
    const riftLabel =
      this.phase === 'wave'
        ? 'The Rift · wave incoming'
        : this.finalWave
        ? 'The Rift · final wave ready'
        : 'The Rift · quiet';
    // S-527: two rifts that take turns share one label between them. In a wave it says which one is open.
    if (this.level.riftsTakeTurns) {
      const west = this.riftIsOpen(0);
      const east = this.riftIsOpen(1);
      this.drawWorldPill(
        ctx,
        RIFT_TURNS_LABEL.x,
        RIFT_TURNS_LABEL.y,
        west && east ? 'Both rifts are open' : west ? 'The west rift is open' : east ? 'The east rift is open' : this.phase === 'wave' ? 'The rifts · dark' : this.finalWave ? 'The rifts · final wave ready' : 'The rifts · quiet',
        '#d946ef',
        '#fdf4ff'
      );
    }
    const riftLabelY = this.riftPos.y - 62 < 130 ? this.riftPos.y + 74 : this.riftPos.y - 62;
    // S-363: on Overlord Spire the label sits to the right of the gate, clear of the road and the boss's name bar.
    const riftBesideGate = this.level.id === 'w6-l5';
    // S-438: on Keeper Throne it sits on the wall to the right of the door, clear of the steps, the road and the boss's name bar.
    const riftOnWall = this.level.id === 'w7-l5';
    // S-457: on Rift Edge it sits on the bare rock to the left of the first rift, above the second road, so it covers no creature.
    // S-470: Null Field the same. S-484: Hydra Pools too. S-506: Blackout Hollow too.
    const riftOnRock = this.level.id === 'w8-l1' || this.level.id === 'w8-l2' || this.level.id === 'w8-l3' || this.level.id === 'w8-l4';
    if (!this.level.riftsTakeTurns) this.drawWorldPill(
      ctx,
      riftBesideGate ? this.riftPos.x + 400 : riftOnWall ? this.riftPos.x + 360 : riftOnRock ? this.riftPos.x - 189 : this.riftPos.x + 28,
      riftBesideGate ? this.riftPos.y + 20 : riftOnWall ? this.riftPos.y + 42 : riftOnRock ? riftLabelY - 19 : riftLabelY,
      riftLabel,
      '#d946ef',
      '#fdf4ff'
    );

    // 2. "Rift Anchor 20/20" badge neatly below the Anchor Crystal. On Charger Ridge the Anchor sits at the very bottom
    // of the painting, so there the badge goes above it and the Rift Locks bar cannot cover it. (S-272)
    // S-317: Cloud Deck's beacon sits low too, so its badge goes above the crystal from the start (as S-300 and S-311).
    // S-331: and Storm Gantry's storm rod. S-363: Overlord Spire's lamp is tall, so its badge goes below the lamp's foot.
    // S-393: on Rune Hall the Rift Locks bar is right under the lantern, so the badge sits to the left of the lamp post,
    // on open floor, clear of the bar, the crystal, the keeper and both roads. Three older levels had the same trouble in a
    // short browser window (650 or 500 px tall): World 3 Level 2, World 5 Level 2 and Vault Gate now use the spot above.
    // S-401: Gilded Crypt has the same lantern; its road runs closer above, so the badge sits a little lower beside the post.
    // S-421: Shifting Sands has the lantern too; the badge sits beside it, as at Gilded Crypt.
    const anchorBesideLamp = this.level.id === 'w7-l2' || this.level.id === 'w7-l3' || this.level.id === 'w7-l4';
    // S-438: Keeper Throne's road comes in from the left, so there the badge sits to the right of the lamp, over the crates.
    const anchorRightOfLamp = this.level.id === 'w7-l5';
    // S-453: Rift Edge's roads come in from the right and the Warden stands on the left, so the badge sits up and to the left of both.
    const anchorLeftOfWarden = this.level.id === 'w8-l1';
    // S-470: on Null Field the road comes in from above and the Warden stands on the right, so the badge sits under the lamp's foot, a little to the left.
    const anchorUnderLamp = this.level.id === 'w8-l2';
    // S-527: Heart of the Rift: the road comes in from the right and the Warden stands there too, so the badge sits to the left of the crates.
    const anchorLeftOfCrates = this.level.id === 'w8-l5';
    const anchorLabel = `♦ Rift Anchor ${this.anchor}/${this.level.anchor}`;
    this.drawWorldPill(
      ctx,
      anchorLeftOfCrates ? this.campPos.x - 182 : anchorBesideLamp ? this.campPos.x - 140 : anchorRightOfLamp ? this.campPos.x + 200 : anchorLeftOfWarden ? this.campPos.x - 226 : anchorUnderLamp ? this.campPos.x - 60 : this.campPos.x,
      anchorLeftOfCrates ? this.campPos.y - 6 : anchorRightOfLamp ? this.campPos.y - 54 : anchorLeftOfWarden ? this.campPos.y - 76 : anchorUnderLamp ? this.campPos.y + 90 : anchorBesideLamp ? this.campPos.y - (this.level.id === 'w7-l2' ? 92 : 66) : this.level.id === 'w3-l2' || this.level.id === 'w5-l2' || this.level.id === 'w7-l1' || this.level.id === 'w5-l4' || this.level.id === 'w6-l1' || this.level.id === 'w6-l2' || this.level.id === 'w6-l3' || this.level.id === 'w6-l4' ? this.campPos.y - 66 : this.level.id === 'w6-l5' ? this.campPos.y + 138 : this.campPos.y + 44,
      anchorLabel,
      this.anchor <= 6 ? '#fb7185' : '#38e0ff',
      '#ecfeff'
    );
  }

  private drawWorldPill(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    text: string,
    borderColor: string,
    textColor: string
  ) {
    ctx.save();
    ctx.font = '700 18px Lexend, system-ui, sans-serif';
    const w = ctx.measureText(text).width + 32;
    const h = 34;
    const minX = this.screenToWorld(0, 0).x + w / 2 + 8;
    const maxX = this.screenToWorld(this.viewW, 0).x - w / 2 - 8;
    const x = minX <= maxX ? Math.max(minX, Math.min(maxX, cx)) : (minX + maxX) * 0.5;

    ctx.fillStyle = 'rgba(18, 14, 40, 0.9)';
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2.5;
    this.roundRect(ctx, x - w / 2, cy - h / 2, w, h, 17);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, cy + 1);
    ctx.restore();
  }

  private roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  private emitSnapshot() {
    let selInfo: SelectedDefenderInfo | null = null;
    if (this.selectedDef) {
      const sc = this.worldToScreen(this.selectedDef.pad.x, this.selectedDef.pad.y - 45);
      selInfo = {
        padId: this.selectedDef.pad.id,
        type: this.selectedDef.type,
        level: this.selectedDef.level,
        spec: this.selectedDef.spec,
        targetMode: this.selectedDef.targetMode,
        spent: this.selectedDef.spent,
        kills: this.selectedDef.kills,
        supportCount: this.selectedDef.supportCount,
        screenX: sc.x,
        screenY: sc.y,
      };
    }

    // S-352: build the battle numbers first, and tell the screen only when one of them changed.
    const nextSnapshot: BattleSnapshot = {
      phase: this.phase,
      crystals: this.crystals,
      anchor: this.anchor,
      anchorMax: this.level.anchor,
      wave: this.wave,
      totalWaves: getLevelWaves(this.level, this.difficulty).length,
      sealDue: this.sealWaiting(),
      sealDone: this.sealDone,
      finalWave: this.finalWave,
      locksReady: this.locksReady,
      milestoneStars: this.bankedStars,
      victoryReady: this.victoryReady,
      bonusActive: this.bonusActive,
      bonusWave: this.bonusWave,
      bonusTotal: this.level.bonusSurgeWaves,
      wordsUntilWave: this.wordsUntilWave,
      creaturesAlive: this.creatures.length + this.spawnQueue.length,
      defendersCount: this.defenders.length,
      spikeCount: this.defenders.filter((d) => d.type === 'spike').length,
      upgradedCount: this.upgradedCount,
      kills: this.kills,
      shards: this.shards,
      waveKillCrystals: this.waveKillCrystals,
      waveKillCap: waveKillCapForWorld(this.level.worldId),
      powers: { ...this.powers },
      rallyActive: this.rallyTimer > 0,
      freezeActive: this.freezeTimer > 0,
      buildSel: this.buildSel,
      selectedDef: selInfo,
      paused: this.paused,
      speed: this.speed,
      difficulty: this.difficulty,
      cameraPreset: this.cameraPreset,
      labels: [], // Health bars are rendered crisply in-canvas for zero lag
    };
    const signature = JSON.stringify(nextSnapshot);
    if (signature === this.lastSnapshotSignature) return;
    this.lastSnapshotSignature = signature;
    this.callbacks.onSnapshot(nextSnapshot);
  }

  private lastSnapshotSignature = '';

  public dispose() {
    this.disposed = true;
    this.loopFrozen = true;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    this.clearTransientEntities();
    this.defenders = [];
    this.pads = [];
    this.ambientMotes = [];
    this.riverRipples = [];
    this.crystalSpotCache.clear();
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointerleave', this.onPointerLeave);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('resize', this.handleResize);
    this.container.innerHTML = '';
  }
}

export function getTutorialTargetRect(
  engine: BattleEngine | null,
  name: TutorialBattlefieldTarget
): DOMRect | null {
  return engine ? engine.getTutorialTargetRect(name) : null;
}

let cachedPortraitSprites: GameSpriteBank | null = null;

/**
 * Draws a single creature portrait onto a square canvas context using the same
 * sprites, orientation, boss aura, ground shadow, and fallback colors as the battlefield.
 */
export function drawCreaturePortrait(
  ctx: CanvasRenderingContext2D,
  type: CreatureType,
  size: number,
  sprites?: GameSpriteBank | null
) {
  const cfg = CREATURES[type];
  const bank = sprites ?? cachedPortraitSprites;
  const sprite = bank?.sprites[type as SpriteKey];

  ctx.save();
  ctx.clearRect(0, 0, size, size);

  const cx = size * 0.5;
  const footY = size * 0.87;
  const shadowRx = size * (cfg?.isBoss ? 0.34 : 0.28);
  const shadowRy = size * (cfg?.isBoss ? 0.085 : 0.065);

  if (cfg?.isBoss) {
    ctx.strokeStyle =
      type === 'ironwarden' ? 'rgba(251, 146, 60, 0.85)' : 'rgba(192, 132, 252, 0.85)';
    ctx.lineWidth = Math.max(2, size * 0.03);
    ctx.beginPath();
    ctx.ellipse(cx, footY, shadowRx + size * 0.07, shadowRy + size * 0.03, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle =
    type === 'bat' || type === 'shrieker' || type === 'wyvern'
      ? 'rgba(35, 18, 60, 0.38)'
      : type === 'galewraith' || type === 'rimehound'
      ? 'rgba(14, 116, 144, 0.42)'
      : type === 'wisp'
      ? 'rgba(107, 33, 168, 0.45)'
      : type === 'cinderimp' || type === 'ironwarden'
      ? 'rgba(124, 45, 18, 0.5)'
      : 'rgba(12, 22, 16, 0.52)';
  ctx.beginPath();
  ctx.ellipse(cx, footY, shadowRx, shadowRy, 0, 0, Math.PI * 2);
  ctx.fill();

  const flyingLift =
    type === 'bat' || type === 'shrieker' || type === 'wyvern'
      ? size * 0.08
      : type === 'wisp' || type === 'weaver' || type === 'galewraith'
      ? size * 0.05
      : 0;

  if (sprite) {
    const maxW = size * 0.86;
    const maxH = size * 0.78;
    const aspect = sprite.width / Math.max(1, sprite.height);
    let drawW = maxH * aspect;
    let drawH = maxH;
    if (drawW > maxW) {
      drawW = maxW;
      drawH = drawW / Math.max(0.01, aspect);
    }

    ctx.save();
    ctx.translate(cx, footY - flyingLift);
    // Cinder Imp source art faces left; mirror so it faces right like other portraits
    if (type === 'cinderimp') {
      ctx.scale(-1, 1);
    }
    ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH, drawW, drawH);
    ctx.restore();
  } else {
    ctx.fillStyle =
      type === 'cinderimp' || type === 'ironwarden'
        ? '#fb923c'
        : type === 'galewraith' || type === 'rimehound'
        ? '#67e8f9'
        : type === 'shellback' || type === 'wyvern'
        ? '#7e22ce'
        : type === 'cragtroll'
        ? '#65a30d'
        : type === 'shieldbearer' || type === 'shrieker' || type === 'weaver'
        ? '#f59e0b'
        : type === 'wisp' || type === 'bat'
        ? '#e879f9'
        : '#4d7c0f';
    ctx.beginPath();
    ctx.arc(cx, size * 0.48 - flyingLift * 0.5, size * (cfg?.isBoss ? 0.28 : 0.22), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}


export type WorldId = 'training' | 'w1' | 'w2' | 'w3' | 'w4' | 'w5' | 'w6' | 'w7' | 'w8';
export type VowelKey = 'a' | 'e' | 'i' | 'o' | 'u';
export type PatternKey = VowelKey | (string & {});
export type LevelId = 'placement' | 'w1-l1' | 'w1-l2' | 'w1-l3' | 'w1-l4' | 'w1-l5' | 'w2-l1' | 'w2-l2' | 'w2-l3' | 'w2-l4' | 'w2-l5' | 'w3-l1' | 'w3-l2' | 'w3-l3' | 'w3-l4' | 'w3-l5' | 'w3-l6' | 'w4-l1' | 'w4-l2' | 'w4-l3' | 'w4-l4' | 'w4-l5' | 'w5-l1' | 'w5-l2' | 'w5-l3' | 'w5-l4' | 'w5-l5' | 'w6-l1' | 'w6-l2' | 'w6-l3' | 'w6-l4' | 'w6-l5' | 'w7-l1' | 'w7-l2' | 'w7-l3' | 'w7-l4' | 'w7-l5' | 'w8-l1' | 'w8-l2' | 'w8-l3' | 'w8-l4' | 'w8-l5' | (string & {});
export type DifficultyId = 'easy' | 'normal' | 'hard' | 'expert';

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  shortLabel: string;
  desc: string;
  hpMult: number;
  speedMult: number;
  countMult: number;
}

export const DIFFICULTY_ORDER: DifficultyId[] = ['easy', 'normal', 'hard', 'expert'];

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: 'Easy',
    shortLabel: 'Easy',
    desc: 'Weakest creatures, so students can focus on reading.',
    hpMult: 0.38,
    speedMult: 0.828,
    countMult: 1.0,
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    shortLabel: 'Normal',
    desc: 'Balanced for steady runs.',
    hpMult: 0.504,
    speedMult: 0.855,
    countMult: 1.0,
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    shortLabel: 'Hard',
    desc: 'Tough waves that reward smart upgrades.',
    hpMult: 0.92,
    speedMult: 0.98,
    countMult: 1.0,
  },
  expert: {
    id: 'expert',
    label: 'Expert',
    shortLabel: 'Expert',
    desc: 'The most, fastest and strongest creatures for veteran Rift Runners.',
    hpMult: 1.0,
    speedMult: 1.1,
    countMult: 1.1,
  },
};

// Each creature's health is multiplied by a random number from 1 - spread to 1 + spread when it spawns. Bosses and split children get no roll (Mr. Scott's robot fix plan step 6, S-88).
export const CREATURE_HEALTH_SPREAD = 0.08;

export interface WordEntry {
  w: string;
  kind: 'real' | 'rune';
  options: [string, string];
  pattern?: PatternKey;
  tiles?: string[];
  targetTileIdx?: number;
  es?: string;
  cognate?: boolean;
  sayAlso?: string[];
  azureRef?: string;
  noSpeak?: boolean;
  vowelSound?: string;
}

export interface DefenderLevelStats {
  dmg?: number;
  range?: number;
  rate?: number;
  dps?: number;
  radius?: number;
  splash?: number;
  hp?: number;
  hold?: number;
  slow?: number;
  multi?: number;
  respawn?: number;
  freezeEvery?: number;
  freezeTime?: number;
  zapStun?: number;
  zapEvery?: number;
  cleave?: boolean;
  chain?: number;
  chainRange?: number;
  beamRamp?: number;
  armorPierce?: boolean;
  pierceCount?: number;
  armorShred?: number;
  pullEvery?: number;
  pullStrength?: number;
  hitsAir?: boolean;
  maxHits?: number;
  foam?: number;
  burnDps?: number;
  // S-400: Gamma Ray. A creature it hits glows: it loses glowDps health a second for glowSec seconds, wherever it walks.
  glowDps?: number;
  glowSec?: number;
  // S-205: Net Boat. Grounding Nets pull a flier to the ground for groundsAir seconds, at most once every groundEvery seconds per flier.
  groundsAir?: number;
  groundEvery?: number;
}

export interface DefenderSpec {
  id: 'a' | 'b';
  name: string;
  desc: string;
  cost: number;
  stats: DefenderLevelStats;
}

export type DefenderType =
  | 'archer'
  | 'spike'
  | 'golem'
  | 'frost'
  | 'ember'
  | 'tesla'
  | 'rail'
  | 'gravity'
  | 'acid'
  | 'foam'
  | 'lens'
  | 'flak'
  | 'flame'
  | 'harpoon'
  | 'laser'
  | 'mortar'
  | 'fog'
  | 'net'
  | 'cryo'
  | 'rocket'
  | 'prism'
  | 'shocktrap'
  | 'plasma'
  | 'drone'
  | 'sonic'
  | 'radar'
  | 'missile'
  | 'orbital'
  | 'chrono'
  | 'arclance'
  | 'gammaray'
  | 'ion'
  | 'phasesniper'
  | 'photon'
  | 'photonspire'
  | 'starfall'
  | 'nova'
  | 'fortress';

export interface DefenderDef {
  id: DefenderType;
  name: string;
  shortName: string;
  desc: string;
  kind: 'tower' | 'trail';
  cost: number;
  up: [number, number];
  respawn?: number;
  regen?: number;
  // S-134: Sentinel Lens. Its attack range is also its camo detection ring.
  detects?: boolean;
  // S-144: Flak Cannon. airOnly: aims at and damages flying creatures only (its splash too).
  // behavior and damageType tell the Balance Lab which tower it fights like (the game reads def.type).
  airOnly?: boolean;
  // S-152: Flamethrower. groundOnly: aims at and damages creatures on the ground only (its splash too).
  groundOnly?: boolean;
  // S-205: Net Boat. waterOnly: can only be built on deep water (the level's waterPolys), and no other tower can.
  waterOnly?: boolean;
  // S-163: Harpoon Gun. Damage times airBonus against a creature in the air (the Balance Lab reads it too).
  airBonus?: number;
  behavior?: DefenderType;
  damageType?: 'arrow' | 'fire' | 'electric' | 'frost' | 'gravity' | 'physical' | 'rail' | 'acid' | 'laser' | 'true';
  // S-437: this tower can aim at a hidden creature anywhere in its reach. It lights no ring for other towers (the Phase Sniper).
  seesHidden?: boolean;
  // S-420: a hit from this tower makes a creature of sand (phase) solid for this many seconds (the Ion Beam).
  breaksPhase?: number;
  levels: [DefenderLevelStats, DefenderLevelStats, DefenderLevelStats];
  spec: {
    a: DefenderSpec;
    b: DefenderSpec;
  };
}

export type CreatureType =
  | 'wisp'
  | 'thornback'
  | 'bramble'
  | 'bat'
  | 'splitter'
  | 'brute'
  | 'thornking'
  | 'cinderimp'
  | 'shieldbearer'
  | 'shrieker'
  | 'weaver'
  | 'ironwarden'
  | 'galewraith'
  | 'cragtroll'
  | 'shellback'
  | 'rimehound'
  | 'wyvern'
  | 'miststalker'
  | 'avalancheram'
  | 'stormhawk'
  | 'icegargoyle'
  | 'frostwitch'
  | 'frostwyrm'
  | 'reefcrab'
  | 'gullswarm'
  | 'mirrorcrab'
  | 'deeplurker'
  | 'siren'
  | 'tiderunner'
  | 'barnaclebrute'
  | 'jellydrifter'
  | 'eelstrike'
  | 'piratewraith'
  | 'leviathan'
  | 'magmaslug'
  | 'ashimp'
  | 'lavadrake'
  | 'cinderswarm'
  | 'obsidianknight'
  | 'smokephantom'
  | 'rockcharger'
  | 'emberhound'
  | 'ashtitan'
  | 'fireelemental'
  | 'skyglider'
  | 'hoverbot'
  | 'jettrooper'
  | 'riotmech'
  | 'cloudray'
  | 'stormmech'
  | 'airship'
  | 'gundrone'
  | 'gunship'
  | 'overlord'
  | 'vaultguardian'
  | 'tombswarm'
  | 'runegolem'
  | 'glyphwisp'
  | 'gildedbeetle'
  | 'crystalspider'
  | 'sandwraith'
  | 'shadowtwin'
  | 'vaultdrake'
  | 'vaultkeeper'
  | 'riftwraith'
  | 'voidhulk'
  | 'nullswarm'
  | 'mirrorknight'
  | 'rifthydra'
  | 'shadelord'
  | 'gloommoth'
  | 'prismdrake'
  | 'riftchampion'
  | 'heartrift';

export interface CreatureDef {
  id: CreatureType;
  name: string;
  hp: number;
  speed: number;
  anchor: number;
  shards: number;
  hit: number;
  size: number;
  flying?: boolean;
  // S-134: camo creatures can only be targeted inside a Sentinel Lens ring (see src/game/camo.ts).
  camo?: boolean;
  isBoss?: boolean;
  frostproof?: boolean;
  slowResist?: number;
  gravityResist?: number;
  armor?: number;
  // S-236: 1 = fireproof. Fire does nothing at all (no damage, no burn); see fireCannotHurt.
  fireResist?: number;
  // S-236: a frost hit stops this creature's healing for MAGMA_RULES.coolSeconds (the Magma Slug).
  frostStopsRegen?: boolean;
  // S-198: 1 = zap does nothing (the Jelly Drifter), so a Tesla never aims or chains to it (zapCannotHurt).
  electricResist?: number;
  // S-204: the Eel Strike leaps a Stone Golem (never held) and a Spike Pit (no damage). It does not leap a Poison Fog or a Gravity Snare.
  leapsTraps?: boolean;
  // S-284: it also leaps a Poison Fog (the Ember Hound). The Eel Strike does not have this, so World 4 plays as before.
  leapsFog?: boolean;
  // S-204: a Stone Golem can never hold it (the Leviathan).
  noHold?: boolean;
  // S-204: a camo creature that is plainly visible and shootable on Easy (a faint shimmer). Normal and up: camo as usual.
  camoEasyVisible?: boolean;
  // S-420: made of sand (the Sand Wraith). Only light or true damage hurts it until an Ion Beam makes it solid (phaseStops).
  phase?: boolean;
  arrowResist?: number;
  /** S-373: stone. A Rail slug does nothing to it (railCannotHurt), the way arrows do nothing at arrowResist 1. */
  railProof?: boolean;
  /** S-373: share of plain damage it shrugs off: blasts, fists, spikes, the Chrono ring (the Vault Guardian). */
  physResist?: number;
  /** S-279: frost damage is multiplied by this (the Fire Elemental takes double). */
  frostWeak?: number;
  /** S-255: a shield halves every hit except zaps, beams of light, blasts and true damage. */
  shielded?: boolean;
  /** S-386: a rune shell (the Rune Golem). A zap breaks it for a few seconds; any other hit does a third (RUNE_RULES). */
  runeShield?: boolean;
  /** S-268: the first shot that hurts it starts a charge (CHARGE_RULES): double speed for a few seconds (the Rock Charger). */
  charges?: boolean;
  // S-169: share of laser damage it shrugs off. 1 = lasers do nothing (the Mirror Crab), so a laser never aims at it.
  laserResist?: number;
  // S-183: a healer pulses like the Forge Weaver (HEALER_RULES). The Balance Lab already reads this field.
  healer?: number;
  regen?: number;
  splitsInto?: { type: CreatureType; count: number };
  /** S-330: the Hornet Drone. Every `every` seconds it jams the closest tower (kind 'tower', never a road defender)
   *  within `range` (tower reach units) for `seconds`; a jammed tower does nothing. JAM in the game and the Lab. */
  jam?: { range: number; every: number; seconds: number };
  // S-152B: Frost Witch. Casts Frost Ward on nearby creatures (FROSTFANG_RULES).
  frostWard?: boolean;
}

export interface WaveGroup {
  type: CreatureType;
  count: number;
  gap: number;
  delay?: number;
  // S-152B: this group comes only when the wave is the Final Wave (the boss). Never in an extra or bonus wave.
  finalOnly?: boolean;
  // S-161: which rift the group comes from on a level with two roads: 0 (the first rift, the default), 1 (the
  // second rift, extraPathsUv[0]), 2 (the third rift, S-401) or 'both' (0 and 1 in turn: 0, 1, 0, 1 ...). One-road levels
  // ignore it.
  path?: 0 | 1 | 2 | 'both';
}

export interface WaveDef {
  hp: number;
  groups: WaveGroup[];
  // S-161: the wave's job in the level's shape (Balance Lab label only; the game ignores it).
  label?: 'intro' | 'normal' | 'test' | 'spike' | 'boss';
}

export type HeroPowerId = 'rally' | 'meteor' | 'freeze';

export interface HeroPowerDef {
  id: HeroPowerId;
  name: string;
  desc: string;
  charge: number;
  haste?: number;
  time?: number;
  dmg?: number;
  radius?: number;
}

export type CutsceneId = 'opening' | 'victory' | 'defeat';

export interface CutsceneBeat {
  id: string;
  image: string;
  motion: 'zoom' | 'pan' | 'lift';
  durationMs: number;
  speaker: string;
  voiceText: string;
  captions: string[];
  accent: 'violet' | 'cyan' | 'crimson';
  voiceStyle?: string;
}

export interface CutsceneScript {
  id: CutsceneId;
  title: string;
  subtitle: string;
  beats: CutsceneBeat[];
}

export interface PadSpec {
  id: string;
  kind: 'tower' | 'trail';
  u: number;
  v: number;
}

export interface LevelConfig {
  id: LevelId;
  worldId: WorldId;
  num: number;
  worldName: string;
  name: string;
  headline: string;
  description: string;
  enemiesSummary: string;
  wordsSummary: string;
  rewardSummary: string;
  nextLevelId?: LevelId;
  vowels: PatternKey[];
  /** S-276: locks by sound. A word of the pattern on the left counts toward the lock on the right. */
  lockGroups?: Partial<Record<PatternKey, PatternKey>>;
  // S-527: the rifts take turns. Only the rift that sends creatures in this wave glows, so before a wave just the scout report tells which one
  // is next. The third road starts in a pit: it has no swirl, and a soft light at pitLight (across, down; half width, half height in px).
  riftsTakeTurns?: boolean;
  pitLight?: { at: [number, number]; rx: number; ry: number };
  /** S-478: names for locks that hold more than one word part (con-, com-, in- and im-). Without one, a lock shows its own card's name. */
  lockNames?: Partial<Record<PatternKey, { label: string; shortLabel: string }>>;
  defenders: DefenderType[];
  runeRate: number;
  startCrystals: number;
  waveEvery: number;
  anchor: number;
  minWaves: number;
  bonusSurgeWaves: number;
  mastery: {
    window: number;
    need: number;
  };
  endless: {
    hpStep: number;
    countStep: number;
  };
  finalBoost: number;
  // Per-level creature health scale from the balance formula. 1.0 = no change.
  balance?: { easy: number; normal: number; hard: number; expert: number };
  // Per-level creature count scale for one difficulty. 1.0 = no change. Bosses are never scaled.
  countScale?: Partial<Record<DifficultyId, number>>;
  // S-284: road trap power on this level. Multiplies the damage over time of a road trap (Spike Pit, Poison Fog, Shock
  // Trap) on this level only. S-400: a 'chrono' row does the same to the Chrono Tower's harm; its slow never changes. S-469: a 'gammaray' row does the same to the Gamma Ray's glow; its own ray never changes. The game and the Balance Lab both read it through trapPowerFor. Missing = 1 (no change).
  // Claude sets it from the ground-hold check (docs/LEVEL-WORKFLOW.md). Do not change without Claude.
  trapPower?: Partial<Record<DefenderType, number>>;
  // Optional wave list for one difficulty. Uses only creature types already in waves. Missing = use waves.
  wavesByDifficulty?: Partial<Record<DifficultyId, WaveDef[]>>;
  // S-144 reward rule: a specialty that is shown but cannot be bought on this level (see specOpensLabel).
  lockedSpecs?: Partial<Record<DefenderType, 'a' | 'b'>>;
  // S-161: more rift openings. Each extra road runs from its own rift to the Anchor (fractions of map width and
  // height, like pathUv); extraRiftsUv[k] is where extra road k's rift sits. Wave groups pick a road with path.
  extraPathsUv?: [number, number][][];
  extraRiftsUv?: [number, number][];
  hasWalkthrough: boolean;
  isPlacement?: boolean;
  comingSoon?: boolean;
  freePlacement?: boolean;
  noBuildZones?: Array<{ u: number; v: number; r: number; label?: string }>;
  noBuildPolys?: Array<{ points: [number, number][]; label?: string }>;
  // S-206: the level's roads never meet (the Lab robot splits its towers between them and owns one Lens per road).
  separateRoads?: boolean;
  // S-205: deep water (points as fractions of the map, like noBuildPolys). Only a waterOnly tower (the Net Boat) can be built
  // here, and no other tower can. Do not list the same shape in noBuildPolys.
  waterPolys?: Array<{ points: [number, number][]; label?: string }>;
  // S-237: bridges (points as fractions of the map, like noBuildPolys). No trail defender (Spike Pit, Stone Golem,
  // Gravity Snare, Poison Fog) can be placed on the road inside one (Mr. Scott, Dec 12). Creatures walk across as usual.
  bridgePolys?: Array<{ points: [number, number][]; label?: string }>;
  backdropImage: string;
  pathUv: [number, number][];
  riverUv: [number, number][];
  riftUv: [number, number];
  campUv: [number, number];
  wardenUv: [number, number];
  pads: PadSpec[];
  waves: WaveDef[];
  realWords: WordEntry[];
  runes: WordEntry[];
  cutscenes: Record<CutsceneId, CutsceneScript>;
}

// S-284: the road trap power for one tower type on one level (1 when the level sets none).
export function trapPowerFor(
  level: { trapPower?: Partial<Record<DefenderType, number>> } | undefined,
  type: string
): number {
  const v = level?.trapPower?.[type as DefenderType];
  return typeof v === 'number' && v >= 0 ? v : 1;
}

export function getLevelWaves(level: LevelConfig, difficulty: DifficultyId): WaveDef[] {
  return level.wavesByDifficulty?.[difficulty] ?? level.waves;
}

export const FORGE_CONFIG = {
  real: 12,
  rune: 25,
  speak: 18,
  helpShare: 0.3,
  expertSecondShare: 0.5,
  shown: 3,
  mega: 115,
  megaPips: 8,
  megaBlast: 25,
  lockBonus: 100,
  fastGuessMs: 1500,
  cooldownFirst: 5,
  cooldownLater: 10,
} as const;

export interface PatternRule {
  label: string;
  shortLabel?: string;
  sound?: string;
  show: string;
  word: string;
  ruleLine: string;
  ruleAudioId?: string;
}

export const VOWEL_RULES: Record<VowelKey, PatternRule> = {
  a: {
    label: 'Short a',
    shortLabel: 'a',
    show: '/ă/',
    word: 'at',
    ruleLine: 'One vowel, closed in by a consonant, says its short sound.',
    ruleAudioId: 'rule.cvc',
  },
  e: {
    label: 'Short e',
    shortLabel: 'e',
    show: '/ĕ/',
    word: 'jet',
    ruleLine: 'One vowel, closed in by a consonant, says its short sound.',
    ruleAudioId: 'rule.cvc',
  },
  i: {
    label: 'Short i',
    shortLabel: 'i',
    show: '/ĭ/',
    word: 'it',
    ruleLine: 'One vowel, closed in by a consonant, says its short sound.',
    ruleAudioId: 'rule.cvc',
  },
  o: {
    label: 'Short o',
    shortLabel: 'o',
    show: '/ŏ/',
    word: 'on',
    ruleLine: 'One vowel, closed in by a consonant, says its short sound.',
    ruleAudioId: 'rule.cvc',
  },
  u: {
    label: 'Short u',
    shortLabel: 'u',
    show: '/ŭ/',
    word: 'up',
    ruleLine: 'One vowel, closed in by a consonant, says its short sound.',
    ruleAudioId: 'rule.cvc',
  },
};

export const PATTERN_RULES: Record<string, PatternRule> = {
  ...VOWEL_RULES,
  sh: {
    label: 'sh digraph',
    shortLabel: 'sh',
    show: '/sh/',
    word: 'ship',
    ruleAudioId: 'rule.sh.v2',
    ruleLine: 'Two letters, s and h, team up to make one quiet sound.',
  },
  ch: {
    label: 'ch digraph',
    shortLabel: 'ch',
    show: '/ch/',
    word: 'chip',
    ruleAudioId: 'rule.ch.v2',
    ruleLine: 'Two letters, c and h, team up to make one crisp sound.',
  },
  th: {
    label: 'th digraph',
    shortLabel: 'th',
    show: '/th/',
    word: 'thin',
    ruleAudioId: 'rule.th.v2',
    ruleLine: 'Two letters, t and h, team up to make one smooth sound.',
  },
  wh: {
    label: 'wh digraph',
    shortLabel: 'wh',
    show: '/wh/',
    word: 'whip',
    ruleAudioId: 'rule.wh.v2',
    ruleLine: 'Two letters, w and h, team up at the start of a word to make one sound.',
  },
  ck: {
    label: '-ck digraph',
    shortLabel: 'ck',
    show: '/k/',
    word: 'lock',
    ruleAudioId: 'rule.ck.v2',
    ruleLine: 'Right after a short vowel, c and k team up to make one sound.',
  },
  bl: {
    label: 'bl blend',
    shortLabel: 'bl',
    show: '/bl/',
    word: 'black',
    ruleAudioId: 'rule.blend.v2',
    ruleLine: 'Two consonants slide smoothly together at the start, and you hear both sounds.',
  },
  cl: {
    label: 'cl blend',
    shortLabel: 'cl',
    show: '/kl/',
    word: 'clap',
    ruleAudioId: 'rule.blend.v2',
    ruleLine: 'Two consonants slide smoothly together at the start, and you hear both sounds.',
  },
  fr: {
    label: 'fr blend',
    shortLabel: 'fr',
    show: '/fr/',
    word: 'frog',
    ruleAudioId: 'rule.blend.v2',
    ruleLine: 'Two consonants slide smoothly together at the start, and you hear both sounds.',
  },
  gr: {
    label: 'gr blend',
    shortLabel: 'gr',
    show: '/gr/',
    word: 'grab',
    ruleAudioId: 'rule.blend.v2',
    ruleLine: 'Two consonants slide smoothly together at the start, and you hear both sounds.',
  },
  sp: {
    label: 'sp blend',
    shortLabel: 'sp',
    show: '/sp/',
    word: 'spin',
    ruleAudioId: 'rule.blend.v2',
    ruleLine: 'Two consonants slide smoothly together at the start, and you hear both sounds.',
  },
  st: {
    label: 'st blend',
    shortLabel: 'st',
    show: '/st/',
    word: 'stop',
    ruleAudioId: 'rule.blend.v2',
    ruleLine: 'Two consonants slide smoothly together at the start, and you hear both sounds.',
  },
  nd: {
    label: '-nd blend',
    shortLabel: 'nd',
    show: '/nd/',
    word: 'hand',
    ruleAudioId: 'rule.endblend.v2',
    ruleLine: 'Two consonants blend smoothly together at the end of a word, and you hear both sounds.',
  },
  mp: {
    label: '-mp blend',
    shortLabel: 'mp',
    show: '/mp/',
    word: 'camp',
    ruleAudioId: 'rule.endblend.v2',
    ruleLine: 'Two consonants blend smoothly together at the end of a word, and you hear both sounds.',
  },
  a_e: {
    label: 'Long a (a_e)',
    shortLabel: 'a_e',
    show: '/ā/',
    word: 'cake',
    ruleAudioId: 'rule.magice.v1',
    ruleLine: 'When a silent e sits at the end, it makes the vowel say its long name.',
  },
  i_e: {
    label: 'Long i (i_e)',
    shortLabel: 'i_e',
    show: '/ī/',
    word: 'bike',
    ruleAudioId: 'rule.magice.v1',
    ruleLine: 'When a silent e sits at the end, it makes the vowel say its long name.',
  },
  o_e: {
    label: 'Long o (o_e)',
    shortLabel: 'o_e',
    show: '/ō/',
    word: 'home',
    ruleAudioId: 'rule.magice.v1',
    ruleLine: 'When a silent e sits at the end, it makes the vowel say its long name.',
  },
  u_e: {
    label: 'Long u (u_e)',
    shortLabel: 'u_e',
    show: '/ū/',
    word: 'cube',
    ruleAudioId: 'rule.magice.v1',
    ruleLine: 'When a silent e sits at the end, it makes the vowel say its long name.',
  },
  u_e_oo: {
    label: 'Long u (u_e)',
    shortLabel: 'u_e',
    sound: 'u_e_oo',
    show: '/oo/',
    word: 'rule',
    ruleAudioId: 'rule.magice.uoo.v1',
    ruleLine: 'With a silent e at the end, u can also say oo, like in rule.',
  },
  e_e: {
    label: 'Long e (e_e)',
    shortLabel: 'e_e',
    show: '/ē/',
    word: 'these',
    ruleAudioId: 'rule.magice.v1',
    ruleLine: 'When a silent e sits at the end, it makes the vowel say its long name.',
  },
  ng: {
    label: '-ng ending',
    shortLabel: 'ng',
    show: '/ng/',
    word: 'sing',
    ruleAudioId: 'rule.ng.v1',
    ruleLine: 'At the end of a word, n and g team up to make one sound. The g stays quiet.',
  },
  nk: {
    label: '-nk ending',
    shortLabel: 'nk',
    show: '/ngk/',
    word: 'think',
    ruleAudioId: 'rule.nk.v1',
    ruleLine: 'At the end of a word, n and k make the ng sound and then a k. Say both.',
  },
  tch: {
    label: '-tch ending',
    shortLabel: 'tch',
    sound: 'ch',
    show: '/ch/',
    word: 'match',
    ruleAudioId: 'rule.tch.v1',
    ruleLine: 'After a short vowel, t, c and h team up to make one ch sound. The t stays quiet.',
  },
  floss: {
    label: 'Double ending (ff, ll, ss, zz)',
    shortLabel: 'll',
    sound: 'l',
    show: '/l/',
    word: 'hill',
    ruleAudioId: 'rule.floss.v1',
    ruleLine: 'After a short vowel, a double f, l, s or z at the end makes just one sound.',
  },
  ff: {
    label: 'Double f (ff)',
    shortLabel: 'ff',
    sound: 'f',
    show: '/f/',
    word: 'cliff',
    ruleAudioId: 'rule.floss.v1',
    ruleLine: 'After a short vowel, a double f, l, s or z at the end makes just one sound.',
  },
  ll: {
    label: 'Double l (ll)',
    shortLabel: 'll',
    sound: 'l',
    show: '/l/',
    word: 'hill',
    ruleAudioId: 'rule.floss.v1',
    ruleLine: 'After a short vowel, a double f, l, s or z at the end makes just one sound.',
  },
  ss: {
    label: 'Double s (ss)',
    shortLabel: 'ss',
    sound: 's',
    show: '/s/',
    word: 'moss',
    ruleAudioId: 'rule.floss.v1',
    ruleLine: 'After a short vowel, a double f, l, s or z at the end makes just one sound.',
  },
  lp: {
    label: '-lp blend',
    shortLabel: 'lp',
    show: '/lp/',
    word: 'help',
    ruleAudioId: 'rule.endblend.v2',
    ruleLine: 'Two consonants blend smoothly together at the end of a word, and you hear both sounds.',
  },
  ft: {
    label: '-ft blend',
    shortLabel: 'ft',
    show: '/ft/',
    word: 'gift',
    ruleAudioId: 'rule.endblend.v2',
    ruleLine: 'Two consonants blend smoothly together at the end of a word, and you hear both sounds.',
  },
  xt: {
    label: '-xt blend',
    shortLabel: 'xt',
    show: '/kst/',
    word: 'next',
    ruleAudioId: 'rule.endblend.v2',
    ruleLine: 'Two consonants blend smoothly together at the end of a word, and you hear both sounds.',
  },
  sk_end: {
    label: '-sk blend',
    shortLabel: 'sk',
    sound: 'sk',
    show: '/sk/',
    word: 'desk',
    ruleAudioId: 'rule.endblend.v2',
    ruleLine: 'Two consonants blend smoothly together at the end of a word, and you hear both sounds.',
  },
  st_end: {
    label: '-st blend',
    shortLabel: 'st',
    sound: 'st',
    show: '/st/',
    word: 'mist',
    ruleAudioId: 'rule.endblend.v2',
    ruleLine: 'Two consonants blend smoothly together at the end of a word, and you hear both sounds.',
  },
  soft_c: {
    label: 'Soft c',
    shortLabel: 'c',
    sound: 's',
    show: '/s/',
    word: 'ice',
    ruleAudioId: 'rule.softc.v1',
    ruleLine: 'When c comes before e, i or y, it says s, like in ice and fence.',
  },
  soft_g: {
    label: 'Soft g and dge',
    shortLabel: 'g',
    sound: 'j',
    show: '/j/',
    word: 'page',
    ruleAudioId: 'rule.softg.v1',
    ruleLine: 'When g comes before e, it often says j, like in page. After a short vowel, dge says j, like in edge.',
  },
  blend3: {
    label: 'Three-letter blend',
    shortLabel: 'str',
    show: '/str/',
    word: 'strike',
    ruleAudioId: 'rule.blend3.v1',
    ruleLine: 'Three consonants slide together at the start, and you hear all three sounds.',
  },
  long_closed: {
    label: 'Long vowel, no silent e',
    shortLabel: 'i o',
    show: '/ī/ /ō/',
    word: 'kind',
    ruleAudioId: 'rule.longclosed.v1',
    ruleLine: 'Before ld, nd, st and lt, the vowels i and o often say their names, like in kind and old.',
  },
  // S-159 (Claude, Dec 10): vowel teams. sound is the long vowel clip the team plays (the same clip as silent e).
  ee: {
    label: 'Vowel team ee',
    shortLabel: 'ee',
    sound: 'e_e',
    show: '/ē/',
    word: 'tree',
    ruleAudioId: 'rule.ee.v1',
    ruleLine: 'Two e letters together say long e, the name of the letter e, like in tree.',
  },
  ea: {
    label: 'Vowel team ea',
    shortLabel: 'ea',
    sound: 'e_e',
    show: '/ē/',
    word: 'sea',
    ruleAudioId: 'rule.ea.v1',
    ruleLine: 'When e and a sit together, they usually say long e, like in sea. You do not hear the a.',
  },
  ai: {
    label: 'Vowel team ai',
    shortLabel: 'ai',
    sound: 'a_e',
    show: '/ā/',
    word: 'rain',
    ruleAudioId: 'rule.ai.v1',
    ruleLine: 'When a and i sit together, they say long a, like in rain. You do not hear the i.',
  },
  ay: {
    label: 'Vowel team ay',
    shortLabel: 'ay',
    sound: 'a_e',
    show: '/ā/',
    word: 'day',
    ruleAudioId: 'rule.ay.v1',
    ruleLine: 'At the end of a word, a and y say long a, like in day.',
  },
  // S-166 (Claude, Dec 11): igh, oa, ow and ou. ow has two sounds (snow, cow); its card teaches "try the other sound".
  // The ow card's sound row follows the word's vowelSound (o_e or ow_cow); see SoundRuleModal.
  igh: {
    label: 'Vowel team igh',
    shortLabel: 'igh',
    sound: 'i_e',
    show: '/ī/',
    word: 'night',
    ruleAudioId: 'rule.igh.v1',
    ruleLine: 'When i, g and h sit together, they say long i, like in night. You do not hear the g or the h.',
  },
  oa: {
    label: 'Vowel team oa',
    shortLabel: 'oa',
    sound: 'o_e',
    show: '/ō/',
    word: 'boat',
    ruleAudioId: 'rule.oa.v1',
    ruleLine: 'When o and a sit together, they say long o, like in boat. You do not hear the a.',
  },
  ow: {
    label: 'Vowel team ow',
    shortLabel: 'ow',
    sound: 'o_e',
    show: '/ō/ or /ow/',
    word: 'snow',
    ruleAudioId: 'rule.ow.v1',
    ruleLine: 'The letters o and w can say long o, like in snow, or ow, like in cow. Try one sound. If it is not a word you know, try the other.',
  },
  ou: {
    label: 'Vowel team ou',
    shortLabel: 'ou',
    sound: 'ow_cow',
    show: '/ow/',
    word: 'out',
    ruleAudioId: 'rule.ou.v1',
    ruleLine: 'When o and u sit together, they usually say ow, like in out.',
  },
  // S-175 (Claude, Dec 12): oi and oy, aw and au (with where each spelling goes), and silent k and w (taught, no lock).
  oi: {
    label: 'Vowel team oi',
    shortLabel: 'oi',
    sound: 'oi',
    show: '/oi/',
    word: 'coin',
    ruleAudioId: 'rule.oi.v1',
    ruleLine: 'The letters o and i say oi, like in coin. Use oi in the middle of a word.',
  },
  oy: {
    label: 'Vowel team oy',
    shortLabel: 'oy',
    sound: 'oi',
    show: '/oi/',
    word: 'boy',
    ruleAudioId: 'rule.oy.v1',
    ruleLine: 'The letters o and y say oi, like in boy. Use oy at the end of a word.',
  },
  aw: {
    label: 'Vowel team aw',
    shortLabel: 'aw',
    sound: 'aw',
    show: '/aw/',
    word: 'saw',
    ruleAudioId: 'rule.aw.v1',
    ruleLine: 'The letters a and w say aw, like in saw. Use aw at the end of a word, or before n, l or k.',
  },
  au: {
    label: 'Vowel team au',
    shortLabel: 'au',
    sound: 'aw',
    show: '/aw/',
    word: 'haul',
    ruleAudioId: 'rule.au.v1',
    ruleLine: 'The letters a and u say aw, like in haul. Use au in the middle of a word.',
  },
  kn_wr: {
    label: 'Silent k and w',
    shortLabel: 'kn wr',
    show: '/n/ and /r/',
    word: 'knot',
    ruleAudioId: 'rule.kn_wr.v1',
    ruleLine: 'In kn, the k is silent, like in knot. In wr, the w is silent, like in wrap.',
  },
  // S-186 (Claude, Dec 12): oo has two sounds (moon, book) and its card teaches "try the other sound", like ow. ew and ue
  // say oo, sometimes yoo. ea can also say short e (head; taught with no lock). The oo, ew and ue cards' sound row
  // follows the word's vowelSound (u_e_oo, oo_book or u_e); see SoundRuleModal.
  oo: {
    label: 'Vowel team oo',
    shortLabel: 'oo',
    sound: 'u_e_oo',
    show: '/oo/ or /ŏŏ/',
    word: 'moon',
    ruleAudioId: 'rule.oo.v1',
    ruleLine: 'The letters o and o can say oo, like in moon, or a short oo, like in book. Try one sound. If it is not a word you know, try the other.',
  },
  ew: {
    label: 'Vowel team ew',
    shortLabel: 'ew',
    sound: 'u_e_oo',
    show: '/oo/ or /yoo/',
    word: 'new',
    ruleAudioId: 'rule.ew.v1',
    ruleLine: 'The letters e and w say oo, like in new. Sometimes they say yoo, like in few. ew is usually at the end of a word.',
  },
  ue: {
    label: 'Vowel team ue',
    shortLabel: 'ue',
    sound: 'u_e_oo',
    show: '/oo/ or /yoo/',
    word: 'true',
    ruleAudioId: 'rule.ue.v1',
    ruleLine: 'The letters u and e say oo, like in true. Sometimes they say yoo, like in cue. ue comes at the end of a word.',
  },
  ea_short: {
    label: 'ea as in head',
    shortLabel: 'ea',
    sound: 'e',
    show: '/e/',
    word: 'head',
    ruleAudioId: 'rule.ea_short.v1',
    ruleLine: 'The letters e and a can also say short e, like in head. Try one sound. If it is not a word you know, try the other.',
  },
  // S-233 (Claude, Dec 15): ar and or, the first vowels with r. The r changes the vowel, so the two letters make one
  // sound and sit on one tile. One card for the pair: each pattern shows its own sound and key word.
  ar: {
    label: 'Vowel with r: ar',
    shortLabel: 'ar',
    sound: 'ar',
    show: '/ar/',
    word: 'car',
    ruleAudioId: 'rule.ar.v1',
    ruleLine: 'When r comes after a, the two letters make one sound: ar, like in car. You do not hear short a.',
  },
  or: {
    label: 'Vowel with r: or',
    shortLabel: 'or',
    sound: 'or',
    show: '/or/',
    word: 'corn',
    ruleAudioId: 'rule.or.v1',
    ruleLine: 'When r comes after o, the two letters make one sound: or, like in corn. You do not hear short o.',
  },
  // S-246 (Claude, Dec 15): er, ir and ur say one sound. Each spelling is its own tile, lock and card.
  er: {
    label: 'Vowel with r: er',
    shortLabel: 'er',
    sound: 'er',
    show: '/er/',
    word: 'her',
    ruleAudioId: 'rule.er.v1',
    ruleLine: 'When r comes after e, the two letters make one sound: er, like in her. er, ir and ur all say the same sound.',
  },
  ir: {
    label: 'Vowel with r: ir',
    shortLabel: 'ir',
    sound: 'er',
    show: '/er/',
    word: 'bird',
    ruleAudioId: 'rule.ir.v1',
    ruleLine: 'When r comes after i, the two letters make one sound: ir, like in bird. er, ir and ur all say the same sound.',
  },
  ur: {
    label: 'Vowel with r: ur',
    shortLabel: 'ur',
    sound: 'er',
    show: '/er/',
    word: 'turn',
    ruleAudioId: 'rule.ur.v1',
    ruleLine: 'When r comes after u, the two letters make one sound: ur, like in turn. er, ir and ur all say the same sound.',
  },
  // S-253 (Claude, Dec 16): ore and oar say or. The w rule is one lock with three sounds (want, war, word).
  ore: {
    label: 'ore',
    shortLabel: 'ore',
    sound: 'or',
    show: '/or/',
    word: 'more',
    ruleAudioId: 'rule.ore.v1',
    ruleLine: 'When o, r and e come together, they make one sound: ore, like in more. The e is silent. or, ore and oar all say the same sound.',
  },
  oar: {
    label: 'oar',
    shortLabel: 'oar',
    sound: 'or',
    show: '/or/',
    word: 'roar',
    ruleAudioId: 'rule.oar.v1',
    ruleLine: 'When o, a and r come together, they make one sound: oar, like in roar. or, ore and oar all say the same sound.',
  },
  w_rule: {
    label: 'The w rule',
    shortLabel: 'w',
    sound: 'w',
    show: '/w/',
    word: 'war',
    ruleAudioId: 'rule.w.v1',
    ruleLine: 'A w can change the vowel after it. a after w says short o, as in want. ar after w says or, as in war. or after w says er, as in word.',
  },
  // S-266 (Claude, Dec 17): air and are say one sound (chair, care); ear and eer say one sound (near, deer).
  air: {
    label: 'air',
    shortLabel: 'air',
    sound: 'air',
    show: '/air/',
    word: 'chair',
    ruleAudioId: 'rule.air.v1',
    ruleLine: 'When a, i and r come together, they make one sound: air, like in chair. air and are say the same sound.',
  },
  are: {
    label: 'are',
    shortLabel: 'are',
    sound: 'air',
    show: '/air/',
    word: 'care',
    ruleAudioId: 'rule.are.v1',
    ruleLine: 'When a, r and e come together, they make one sound: are, like in care. The e is silent. air and are say the same sound.',
  },
  ear: {
    label: 'ear',
    shortLabel: 'ear',
    sound: 'ear',
    show: '/ear/',
    word: 'near',
    ruleAudioId: 'rule.ear.v1',
    ruleLine: 'When e, a and r come together, they often say ear, like in near. ear and eer say the same sound.',
  },
  eer: {
    label: 'eer',
    shortLabel: 'eer',
    sound: 'ear',
    show: '/ear/',
    word: 'deer',
    ruleAudioId: 'rule.eer.v1',
    ruleLine: 'When e, e and r come together, they make one sound: eer, like in deer. ear and eer say the same sound.',
  },
  // S-287 (Claude, Dec 18): the first two-syllable words. Each tile is a syllable; the card shows the split.
  compound: {
    label: 'Compound words',
    shortLabel: 'compound',
    show: 'sun | set',
    word: 'sunset',
    ruleAudioId: 'rule.compound.v1',
    ruleLine: 'Two small words can join to make one big word. Find the two words. Read each one, then put them together: sun, set, sunset.',
  },
  vccv: {
    label: 'Two consonants in the middle',
    shortLabel: 'VC/CV',
    show: 'bas | ket',
    word: 'basket',
    ruleAudioId: 'rule.vccv.v1',
    ruleLine: 'Two consonants in the middle? Split the word between them. Read each part, then put them together: bas, ket, basket. If it does not sound quite right, say it the way you know it.',
  },
  // S-302 (Claude, Dec 19): Hangar Nine. Long sound first (ro | bot), then the flex (cab | in); y as a vowel.
  open: {
    label: 'Open syllables',
    shortLabel: 'open',
    show: 'ro | bot',
    word: 'robot',
    ruleAudioId: 'rule.open.v1',
    ruleLine: 'One consonant in the middle? Split the word in front of it. The first part ends in a vowel, so the vowel is long: ro, bot, robot.',
  },
  flex: {
    label: 'Flex the split',
    shortLabel: 'flex',
    show: 'cab | in',
    word: 'cabin',
    ruleAudioId: 'rule.flex.v1',
    ruleLine: 'If the long sound does not make a word you know, flex it. Split after the consonant and try the short sound: cab, in, cabin.',
  },
  y_i: {
    label: 'y says long i',
    shortLabel: 'y (fly)',
    sound: 'i_e',
    show: '/ī/',
    word: 'fly',
    ruleAudioId: 'rule.y_i.v1',
    ruleLine: 'At the end of a short word, y says long i, like in fly.',
  },
  y_e: {
    label: 'y says long e',
    shortLabel: 'y (happy)',
    show: 'hap | py',
    word: 'happy',
    ruleAudioId: 'rule.y_e.v1',
    ruleLine: 'At the end of a longer word, y says long e, like in happy.',
  },
  // S-312 (Claude, Dec 20): Cloud Deck. Count back three letters for a consonant-le word; keep a blend whole.
  cle: {
    label: 'Consonant-le',
    shortLabel: 'c + le',
    show: 'can | dle',
    word: 'candle',
    ruleAudioId: 'rule.cle.v1',
    ruleLine: 'A consonant and le at the end? Count back three letters and split there. If the first part ends in a vowel, the vowel is long: ta, ble, table. If it ends in a consonant, the vowel is short: can, dle, candle.',
  },
  vcccv: {
    label: 'Three consonants in the middle',
    shortLabel: 'vcccv',
    show: 'hun | dred',
    word: 'hundred',
    ruleAudioId: 'rule.vcccv.v1',
    ruleLine: 'Three consonants in the middle? Two of them stay together. Split so they stay in one part: hun, dred, hundred.',
  },
  // S-326 (Claude, Dec 20): Storm Gantry. A long word is more parts read the same way; two vowels that split.
  multi3: {
    label: 'Long words',
    shortLabel: 'long word',
    show: 'fan | tas | tic',
    word: 'fantastic',
    ruleAudioId: 'rule.multi3.v1',
    ruleLine: 'A long word? Find the vowels. Split the word into parts with the rules you know. Read each part, then put them together: fan, tas, tic, fantastic. A vowel alone in the middle can be soft and quick: an, i, mal, animal.',
  },
  v_v: {
    label: 'Two vowels that split',
    shortLabel: 'v | v',
    show: 'li | on',
    word: 'lion',
    ruleAudioId: 'rule.v_v.v1',
    ruleLine: 'Two vowels side by side that are not a team? Split between them. The first vowel is long: li, on, lion. In a long word, i before a vowel can say ee: ra, di, o, radio.',
  },
  // S-368 (Claude, Dec 22): Vault Gate. Endings -s and -es, -ed, -ing, and the two spelling changes (cards only, no lock).
  s_es: {
    label: '-s and -es endings',
    shortLabel: '-s, -es',
    show: 'box | es',
    word: 'boxes',
    ruleAudioId: 'rule.s_es.v1',
    ruleLine: 'Add -s for more than one, or for what he or she does: plan, plans. If the base ends in s, x, z, ch or sh, add -es. It adds a beat: box, boxes.',
  },
  ed: {
    label: '-ed ending',
    shortLabel: '-ed',
    show: 'jump | ed',
    word: 'jumped',
    ruleAudioId: 'rule.ed.v1',
    ruleLine: 'The ending -ed means it has happened. It has three sounds. After t or d it says /id/ and adds a beat: landed. After a quiet sound like p, k, s, ch, sh or x it says /t/: jumped. After the rest it says /d/: played.',
  },
  ing: {
    label: '-ing ending',
    shortLabel: '-ing',
    show: 'jump | ing',
    word: 'jumping',
    ruleAudioId: 'rule.ing.v1',
    ruleLine: 'The ending -ing means it is going on now. It adds a beat: jumping.',
  },
  dbl: {
    label: 'Double the last letter',
    shortLabel: 'double',
    show: 'stopp | ed',
    word: 'stopped',
    ruleAudioId: 'rule.dbl.v1',
    ruleLine: 'One beat, one short vowel, one last letter: double that letter, then add -ed or -ing. Stop, stopped, stopping. The twin letters keep the vowel short.',
  },
  drop_e: {
    label: 'Drop the silent e',
    shortLabel: 'drop e',
    show: 'hop | ing',
    word: 'hoping',
    ruleAudioId: 'rule.drop_e.v1',
    ruleLine: 'If the base ends in a silent e, drop the e, then add -ed or -ing. Hope, hoped, hoping. One p: the o stays long.',
  },
  // S-465 (Claude, Dec 26): Null Field. Greek word parts. ology, ph_f, strong_beat and ch_k are cards only, no lock.
  tele_auto: {
    label: 'tele- and auto-',
    shortLabel: 'tele-, auto-',
    show: 'tele | scope',
    word: 'telescope',
    ruleAudioId: 'rule.tele_auto.v1',
    ruleLine: 'tele- means far: telephone, telescope. auto- means self: automatic, autograph.',
  },
  photo_micro: {
    label: 'photo- and micro-',
    shortLabel: 'photo-, micro-',
    show: 'photo | graph',
    word: 'photograph',
    ruleAudioId: 'rule.photo_micro.v1',
    ruleLine: 'photo- means light: photograph, photon. micro- means tiny: microscope, microchip.',
  },
  bio_geo: {
    label: 'bio- and geo-',
    shortLabel: 'bio-, geo-',
    show: 'bio | mass',
    word: 'biomass',
    ruleAudioId: 'rule.bio_geo.v1',
    ruleLine: 'bio- means life: biology, biography. geo- means earth: geology, geography.',
  },
  graph_meter: {
    label: 'graph and -meter',
    shortLabel: 'graph, -meter',
    show: 'cen | ti | meter',
    word: 'centimeter',
    ruleAudioId: 'rule.graph_meter.v1',
    ruleLine: 'graph means write or draw: telegraph, photograph. -meter means measure: thermometer, speedometer.',
  },
  ology: {
    label: '-ology',
    shortLabel: '-ology',
    show: 'ec | ology',
    word: 'ecology',
    ruleAudioId: 'rule.ology.v1',
    ruleLine: '-ology means the study of: biology, ecology.',
  },
  ph_f: {
    label: 'ph says f',
    shortLabel: 'ph says f',
    show: 'photo',
    word: 'photo',
    ruleAudioId: 'rule.ph_f.v1',
    ruleLine: 'ph says f: photo, graph, phone.',
  },
  strong_beat: {
    label: 'the strong beat moves',
    shortLabel: 'strong beat',
    show: 'photo | gra | phy',
    word: 'photography',
    ruleAudioId: 'rule.strong_beat.v1',
    ruleLine: 'The strong beat can move in a long word: photograph, photography.',
  },
  ch_k: {
    label: 'ch can say k',
    shortLabel: 'ch says k',
    show: 'tech | no | lo | gy',
    word: 'technology',
    ruleAudioId: 'rule.ch_k.v1',
    ruleLine: 'ch can say k in Greek words: technology, chemist.',
  },
  // S-447 (Claude, Dec 25): Rift Edge. Latin prefixes. im_not and n_to_m are cards only, no lock.
  con_com: {
    label: 'con- and com-',
    shortLabel: 'con-, com-',
    show: 'con | nect',
    word: 'connect',
    ruleAudioId: 'rule.con_com.v1',
    ruleLine: 'con- and com- mean together: connect, combine. In some words the meaning is hard to see.',
  },
  in_im: {
    label: 'in- and im-',
    shortLabel: 'in-, im-',
    show: 'in | hale',
    word: 'inhale',
    ruleAudioId: 'rule.in_im.v1',
    ruleLine: 'in- and im- can mean in: inhale, import.',
  },
  im_not: {
    label: 'in- and im- for not',
    shortLabel: 'in-, im- not',
    show: 'in | ac | tive',
    word: 'inactive',
    ruleAudioId: 'rule.im_not.v1',
    ruleLine: 'in- and im- can mean not: inactive, impossible.',
  },
  n_to_m: {
    label: 'n turns to m',
    shortLabel: 'n to m',
    show: 'com | bine',
    word: 'combine',
    ruleAudioId: 'rule.n_to_m.v1',
    ruleLine: 'Before p, b or m, the n turns to m: import, combine.',
  },
  ex_sub: {
    label: 'ex- and sub-',
    shortLabel: 'ex-, sub-',
    show: 'ex | port',
    word: 'export',
    ruleAudioId: 'rule.ex_sub.v1',
    ruleLine: 'ex- means out: exhale, export. sub- means under: submarine, subway.',
  },
  inter_trans: {
    label: 'inter- and trans-',
    shortLabel: 'inter-, trans-',
    show: 'trans | port',
    word: 'transport',
    ruleAudioId: 'rule.inter_trans.v1',
    ruleLine: 'inter- means between: intersect, interrupt. trans- means across: transport, transfer.',
  },
  // S-415 (Claude, Dec 24): Shifting Sands. Longer endings and roots. The four root pairs are cards only, no lock.
  tion_sion: {
    label: '-tion and -sion',
    shortLabel: '-tion, -sion',
    show: 'ac | tion',
    word: 'action',
    ruleAudioId: 'rule.tion_sion.v1',
    ruleLine: '-tion says shun: action, station. -sion says shun or zhun: tension, invasion.',
  },
  ture: {
    label: '-ture ending',
    shortLabel: '-ture',
    show: 'pic | ture',
    word: 'picture',
    ruleAudioId: 'rule.ture.v1',
    ruleLine: '-ture says cher: picture, future.',
  },
  able: {
    label: '-able and -ible',
    shortLabel: '-able, -ible',
    show: 'read | able',
    word: 'readable',
    ruleAudioId: 'rule.able.v1',
    ruleLine: '-able and -ible mean can be: read, readable. You can see it, so it is visible.',
  },
  roots: {
    label: 'Roots',
    shortLabel: 'roots',
    show: 're | port',
    word: 'report',
    ruleAudioId: 'rule.roots.v1',
    ruleLine: 'A root is the main part of a word. Find the root, then read the parts round it.',
  },
  port_struct: {
    label: 'Roots port and struct',
    shortLabel: 'port, struct',
    show: 're | port',
    word: 'report',
    ruleAudioId: 'rule.port_struct.v1',
    ruleLine: 'port means carry: a report carries news back. struct means build: construct.',
  },
  ject_rupt: {
    label: 'Roots ject and rupt',
    shortLabel: 'ject, rupt',
    show: 're | ject',
    word: 'reject',
    ruleAudioId: 'rule.ject_rupt.v1',
    ruleLine: 'ject means throw: reject, throw back. rupt means break: erupt, break out.',
  },
  spect_dict: {
    label: 'Roots spect and dict',
    shortLabel: 'spect, dict',
    show: 'in | spect',
    word: 'inspect',
    ruleAudioId: 'rule.spect_dict.v1',
    ruleLine: 'spect means look: inspect, look into. dict means say: predict, say before.',
  },
  tract_form: {
    label: 'Roots tract and form',
    shortLabel: 'tract, form',
    show: 'sub | tract',
    word: 'subtract',
    ruleAudioId: 'rule.tract_form.v1',
    ruleLine: 'tract means pull: subtract, pull away. form means shape: inform.',
  },
  // S-395 (Claude, Dec 23): Gilded Crypt. Prefixes, and one card that says what a prefix is (card only, no lock).
  prefix: {
    label: 'What a prefix is',
    shortLabel: 'prefix',
    show: 'pre | fix',
    word: 'prefix',
    ruleAudioId: 'rule.prefix.v1',
    ruleLine: 'A prefix is a word part that goes first. Read the prefix, read the base, then put them together.',
  },
  un: {
    label: 'un- prefix',
    shortLabel: 'un-',
    show: 'un | lock',
    word: 'unlock',
    ruleAudioId: 'rule.un.v1',
    ruleLine: 'The prefix un- means not, or the other way: fair, unfair. Lock, unlock.',
  },
  re: {
    label: 're- prefix',
    shortLabel: 're-',
    show: 're | start',
    word: 'restart',
    ruleAudioId: 'rule.re.v1',
    ruleLine: 'The prefix re- means again or back: start, restart. Turn, return.',
  },
  pre: {
    label: 'pre- prefix',
    shortLabel: 'pre-',
    show: 'pre | paid',
    word: 'prepaid',
    ruleAudioId: 'rule.pre.v1',
    ruleLine: 'The prefix pre- means before: paid, prepaid. In some words the base is not a word you know: prevent.',
  },
  dis_mis: {
    label: 'dis- and mis- prefixes',
    shortLabel: 'dis-, mis-',
    show: 'dis | agree',
    word: 'disagree',
    ruleAudioId: 'rule.dis_mis.v1',
    ruleLine: 'The prefix dis- means not or apart: agree, disagree. The prefix mis- means wrong: spell, misspell.',
  },
  // S-381 (Claude, Dec 23): Rune Hall. Endings that build longer words, and three spelling cards (cards only, no lock).
  er_est: {
    label: '-er and -est endings',
    shortLabel: '-er, -est',
    show: 'fast | er',
    word: 'faster',
    ruleAudioId: 'rule.er_est.v1',
    ruleLine: 'Add -er for more and -est for most: fast, faster, fastest. The ending -er can also name one who does it: teach, teacher.',
  },
  ly: {
    label: '-ly ending',
    shortLabel: '-ly',
    show: 'quick | ly',
    word: 'quickly',
    ruleAudioId: 'rule.ly.v1',
    ruleLine: 'The ending -ly tells how. It adds a beat, and the y says long e: quick, quickly.',
  },
  ful_less: {
    label: '-ful and -less endings',
    shortLabel: '-ful, -less',
    show: 'care | ful',
    word: 'careful',
    ruleAudioId: 'rule.ful_less.v1',
    ruleLine: 'The ending -ful means full of. The ending -less means with none. Care, careful, careless. Each one adds a beat.',
  },
  ness_ment: {
    label: '-ness and -ment endings',
    shortLabel: '-ness, -ment',
    show: 'dark | ness',
    word: 'darkness',
    ruleAudioId: 'rule.ness_ment.v1',
    ruleLine: 'The endings -ness and -ment turn a word into a thing you can name: dark, darkness. Pay, payment. Each one adds a beat.',
  },
  dbl_er: {
    label: 'Double the last letter',
    shortLabel: 'double',
    show: 'bigg | er',
    word: 'bigger',
    ruleAudioId: 'rule.dbl_er.v1',
    ruleLine: 'One beat, one short vowel, one last letter: double that letter, then add -er or -est. Big, bigger, biggest. The twin letters keep the vowel short.',
  },
  drop_e_er: {
    label: 'Drop the silent e',
    shortLabel: 'drop e',
    show: 'saf | er',
    word: 'safer',
    ruleAudioId: 'rule.drop_e_er.v1',
    ruleLine: 'If the base ends in a silent e, drop the e, then add -er or -est. Safe, safer, safest. Keep the e when you add -ly, -ful or -less: safely, hopeful, careless.',
  },
  y_to_i: {
    label: 'Change y to i',
    shortLabel: 'y to i',
    show: 'happi | er',
    word: 'happier',
    ruleAudioId: 'rule.y_to_i.v1',
    ruleLine: 'If the base ends in a consonant and y, change the y to i, then add the ending. Happy, happier, happily, happiness.',
  },
  br: {
    label: 'br blend',
    shortLabel: 'br',
    show: '/br/',
    word: 'brave',
    ruleAudioId: 'rule.blend.v2',
    ruleLine: 'Two consonants slide smoothly together at the start, and you hear both sounds.',
  },
  cr: {
    label: 'cr blend',
    shortLabel: 'cr',
    show: '/kr/',
    word: 'crab',
    ruleAudioId: 'rule.blend.v2',
    ruleLine: 'Two consonants slide smoothly together at the start, and you hear both sounds.',
  },
  dr: {
    label: 'dr blend',
    shortLabel: 'dr',
    show: '/dr/',
    word: 'drip',
    ruleAudioId: 'rule.blend.v2',
    ruleLine: 'Two consonants slide smoothly together at the start, and you hear both sounds.',
  },
  tr: {
    label: 'tr blend',
    shortLabel: 'tr',
    show: '/tr/',
    word: 'trip',
    ruleAudioId: 'rule.blend.v2',
    ruleLine: 'Two consonants slide smoothly together at the start, and you hear both sounds.',
  },
  pr: {
    label: 'pr blend',
    shortLabel: 'pr',
    show: '/pr/',
    word: 'print',
    ruleAudioId: 'rule.blend.v2',
    ruleLine: 'Two consonants slide smoothly together at the start, and you hear both sounds.',
  },
  gl: {
    label: 'gl blend',
    shortLabel: 'gl',
    show: '/gl/',
    word: 'glad',
    ruleAudioId: 'rule.blend.v2',
    ruleLine: 'Two consonants slide smoothly together at the start, and you hear both sounds.',
  },
  pl: {
    label: 'pl blend',
    shortLabel: 'pl',
    show: '/pl/',
    word: 'plan',
    ruleAudioId: 'rule.blend.v2',
    ruleLine: 'Two consonants slide smoothly together at the start, and you hear both sounds.',
  },
  sl: {
    label: 'sl blend',
    shortLabel: 'sl',
    show: '/sl/',
    word: 'slip',
    ruleAudioId: 'rule.blend.v2',
    ruleLine: 'Two consonants slide smoothly together at the start, and you hear both sounds.',
  },
  sm: {
    label: 'sm blend',
    shortLabel: 'sm',
    show: '/sm/',
    word: 'smell',
    ruleAudioId: 'rule.blend.v2',
    ruleLine: 'Two consonants slide smoothly together at the start, and you hear both sounds.',
  },
  sn: {
    label: 'sn blend',
    shortLabel: 'sn',
    show: '/sn/',
    word: 'snap',
    ruleAudioId: 'rule.blend.v2',
    ruleLine: 'Two consonants slide smoothly together at the start, and you hear both sounds.',
  },
  sw: {
    label: 'sw blend',
    shortLabel: 'sw',
    show: '/sw/',
    word: 'swim',
    ruleAudioId: 'rule.blend.v2',
    ruleLine: 'Two consonants slide smoothly together at the start, and you hear both sounds.',
  },
  sk: {
    label: 'sk blend',
    shortLabel: 'sk',
    show: '/sk/',
    word: 'skip',
    ruleAudioId: 'rule.blend.v2',
    ruleLine: 'Two consonants slide smoothly together at the start, and you hear both sounds.',
  },
  sc: {
    label: 'sc blend',
    shortLabel: 'sc',
    show: '/sk/',
    word: 'scan',
    ruleAudioId: 'rule.blend.v2',
    ruleLine: 'Two consonants slide smoothly together at the start, and you hear both sounds.',
  },
  fl: {
    label: 'fl blend',
    shortLabel: 'fl',
    show: '/fl/',
    word: 'flag',
    ruleAudioId: 'rule.blend.v2',
    ruleLine: 'Two consonants slide smoothly together at the start, and you hear both sounds.',
  },
  tw: {
    label: 'tw blend',
    shortLabel: 'tw',
    show: '/tw/',
    word: 'twin',
    ruleAudioId: 'rule.blend.v2',
    ruleLine: 'Two consonants slide smoothly together at the start, and you hear both sounds.',
  },
};

export function getPatternRule(key: PatternKey): PatternRule {
  return (
    PATTERN_RULES[key] || {
      label: key.toUpperCase(),
      shortLabel: key,
      show: `/${key}/`,
      word: key,
      ruleLine: 'Listen to each sound tile and blend the word together.',
    }
  );
}

export const LEVEL1_REAL_WORDS: WordEntry[] = [
  { w: 'map', kind: 'real', options: ['mip', 'mup'], es: 'mapa', cognate: true },
  { w: 'zap', kind: 'real', options: ['zip', 'zup'], es: 'descarga' },
  { w: 'gas', kind: 'real', options: ['gus', 'gos'], es: 'gas', cognate: true },
  { w: 'lab', kind: 'real', options: ['lib', 'lub'], es: 'laboratorio', cognate: true },
  { w: 'cab', kind: 'real', options: ['cub', 'cob'], es: 'taxi' },
  { w: 'jab', kind: 'real', options: ['jib', 'jub'], es: 'golpe rápido' },
  { w: 'tag', kind: 'real', options: ['tig', 'tug'], es: 'etiqueta' },
  { w: 'fan', kind: 'real', options: ['fin', 'fun'], es: 'ventilador o aficionado' },
  { w: 'hit', kind: 'real', options: ['hat', 'hut'], es: 'golpear' },
  { w: 'rip', kind: 'real', options: ['rap', 'rup'], es: 'rasgar' },
  { w: 'dig', kind: 'real', options: ['dag', 'dug'], es: 'cavar' },
  { w: 'zip', kind: 'real', options: ['zap', 'zup'], es: 'cierre' },
  { w: 'fit', kind: 'real', options: ['fut', 'fot'], es: 'en forma' },
  { w: 'win', kind: 'real', options: ['wan', 'wun'], es: 'ganar', sayAlso: ['when'] },
  { w: 'pin', kind: 'real', options: ['pan', 'pun'], es: 'alfiler', cognate: true },
  { w: 'mix', kind: 'real', options: ['max', 'mux'], es: 'mezclar', cognate: true, sayAlso: ['mics'] },
];

export const LEVEL1_RUNES: WordEntry[] = [
  { w: 'mib', kind: 'rune', options: ['mab', 'mub'] },
  { w: 'pid', kind: 'rune', options: ['pad', 'pod'], azureRef: 'pidd' },
  { w: 'yat', kind: 'rune', options: ['yit', 'yut'] },
  { w: 'zim', kind: 'rune', options: ['zam', 'zum'] },
  { w: 'baf', kind: 'rune', options: ['bif', 'buf'], azureRef: 'baff', noSpeak: true },
  { w: 'jat', kind: 'rune', options: ['jit', 'jut'] },
  { w: 'kib', kind: 'rune', options: ['kab', 'kub'] },
];

export const LEVEL2_REAL_WORDS: WordEntry[] = [
  // Short o
  { w: 'cob', kind: 'real', options: ['cab', 'cub'], es: 'mazorca' },
  { w: 'pod', kind: 'real', options: ['pad', 'pid'], es: 'vaina' },
  { w: 'box', kind: 'real', options: ['bax', 'bux'], es: 'caja' },
  { w: 'fog', kind: 'real', options: ['fig', 'dog'], es: 'niebla' },
  { w: 'hot', kind: 'real', options: ['hat', 'hut'], es: 'caliente' },
  { w: 'job', kind: 'real', options: ['jab', 'jub'], es: 'trabajo' },
  { w: 'log', kind: 'real', options: ['lag', 'lug'], es: 'tronco' },
  { w: 'top', kind: 'real', options: ['tap', 'tip'], es: 'cima' },
  // Short u
  { w: 'cub', kind: 'real', options: ['cab', 'cob'], es: 'cachorro' },
  { w: 'dug', kind: 'real', options: ['dag', 'dig'], es: 'cavó' },
  { w: 'fun', kind: 'real', options: ['fan', 'fin'], es: 'diversión' },
  { w: 'hut', kind: 'real', options: ['hat', 'hit'], es: 'cabaña' },
  { w: 'jut', kind: 'real', options: ['jat', 'jit'], es: 'sobresalir' },
  { w: 'pun', kind: 'real', options: ['pan', 'pin'], es: 'juego de palabras' },
  { w: 'sun', kind: 'real', options: ['san', 'sin'], es: 'sol', sayAlso: ['son'] },
  { w: 'tug', kind: 'real', options: ['tag', 'tig'], es: 'tirar' },
];

export const LEVEL2_RUNES: WordEntry[] = [
  { w: 'fot', kind: 'rune', options: ['fit', 'fut'] },
  { w: 'gos', kind: 'rune', options: ['gas', 'gus'], azureRef: 'goss' },
  { w: 'mub', kind: 'rune', options: ['mab', 'mib'] },
  { w: 'buf', kind: 'rune', options: ['baf', 'bif'] },
  { w: 'fum', kind: 'rune', options: ['fam', 'fub'] },
  { w: 'kub', kind: 'rune', options: ['kab', 'kib'] },
  { w: 'zup', kind: 'rune', options: ['zap', 'zip'] },
  { w: 'lub', kind: 'rune', options: ['lab', 'lib'] },
  { w: 'jub', kind: 'rune', options: ['jab', 'jib'] },
];

export const DEFENDERS: Record<DefenderType, DefenderDef> = {
  archer: {
    id: 'archer',
    name: 'Archer Tower',
    shortName: 'Archer',
    desc: 'Fires steady arrows at rift creatures along the trail.',
    kind: 'tower',
    cost: 60,
    up: [45, 80],
    levels: [
      { dmg: 7, range: 6.8, rate: 1.0 },
      { dmg: 10, range: 7.8, rate: 1.15 },
      { dmg: 14.5, range: 8.8, rate: 1.3 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Sharpshooter Tower',
        desc: 'Heavy arrows that reach far and hit hard.',
        cost: 145,
        stats: { dmg: 20.8, range: 11.8, rate: 0.85 },
      },
      b: {
        id: 'b',
        name: 'Volley Tower',
        desc: 'Fires three arrows at once, at three creatures.',
        cost: 145,
        stats: { dmg: 10, range: 9.2, rate: 1.45, multi: 3 },
      },
    },
  },
  spike: {
    id: 'spike',
    name: 'Spike Pit',
    shortName: 'Spikes',
    desc: 'A trap on the trail. Hurts everything that walks over it.',
    kind: 'trail',
    cost: 40,
    up: [35, 60],
    levels: [
      { dps: 8, radius: 2.2 },
      { dps: 12, radius: 2.4 },
      { dps: 17, radius: 2.6 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Blade Pit',
        desc: 'Sharper spikes. Huge damage to anything that walks over.',
        cost: 110,
        stats: { dps: 29, radius: 2.8 },
      },
      b: {
        id: 'b',
        name: 'Tar Pit',
        desc: 'Sticky tar slows creatures while the spikes hurt them.',
        cost: 110,
        stats: { dps: 13, radius: 3.2, slow: 0.45 },
      },
    },
  },
  golem: {
    id: 'golem',
    name: 'Stone Golem',
    shortName: 'Golem',
    desc: 'Stands on the trail and holds creatures in place. Rebuilds itself if it falls.',
    kind: 'trail',
    cost: 100,
    up: [70, 110],
    respawn: 14,
    regen: 2,
    levels: [
      { hp: 150, dmg: 9, rate: 1.0, hold: 3 },
      { hp: 210, dmg: 13, rate: 1.1, hold: 3 },
      { hp: 290, dmg: 19, rate: 1.2, hold: 4 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Mountain Golem',
        desc: 'Huge and tough. Holds 6 creatures and rebuilds faster.',
        cost: 195,
        stats: { hp: 470, dmg: 20, rate: 1.2, hold: 6, respawn: 9 },
      },
      b: {
        id: 'b',
        name: 'Quake Golem',
        desc: 'Every slam hits all the creatures it holds.',
        cost: 195,
        stats: { hp: 320, dmg: 24, rate: 1.2, hold: 4, cleave: true },
      },
    },
  },
  frost: {
    id: 'frost',
    name: 'Frost Totem',
    shortName: 'Frost',
    desc: 'Slows creatures in its ring. Frost-resistant foes shrug off chill.',
    kind: 'tower',
    cost: 80,
    up: [55, 90],
    levels: [
      { range: 5.2, slow: 0.35 },
      { range: 6.1, slow: 0.44 },
      { range: 7.0, slow: 0.5 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Glacier Totem',
        desc: 'Periodically freezes non-resistant creatures in its ring.',
        cost: 160,
        stats: { range: 7.2, slow: 0.5, freezeEvery: 6.0, freezeTime: 1.45 },
      },
      b: {
        id: 'b',
        name: 'Blizzard Totem',
        desc: 'A wider icy storm that slows and steadily chips down unresisted packs.',
        cost: 160,
        stats: { range: 8.2, slow: 0.55, dps: 6 },
      },
    },
  },
  ember: {
    id: 'ember',
    name: 'Ember Cannon',
    shortName: 'Ember',
    desc: 'Lobs molten shells that explode and scorch packs of rift creatures.',
    kind: 'tower',
    cost: 110,
    up: [75, 115],
    levels: [
      { dmg: 15, range: 6.6, rate: 0.62, splash: 2.3 },
      { dmg: 21, range: 7.6, rate: 0.68, splash: 2.6 },
      { dmg: 29, range: 8.6, rate: 0.74, splash: 2.9 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Inferno Mortar',
        desc: 'Massive fiery blasts with long reach that smash packed waves.',
        cost: 175,
        stats: { dmg: 36.5, range: 10.8, rate: 0.56, splash: 3.7 },
      },
      b: {
        id: 'b',
        name: 'Cinder Repeater',
        desc: 'Rapid-fire blazing shells that keep steady splash pressure on the bridge.',
        cost: 175,
        stats: { dmg: 20, range: 8.6, rate: 1.45, splash: 2.2 },
      },
    },
  },
  tesla: {
    id: 'tesla',
    name: 'Tesla Spire',
    shortName: 'Tesla',
    desc: 'Arc-tech lightning tower that zaps ground and flying foes and jumps between nearby targets.',
    kind: 'tower',
    cost: 130,
    up: [90, 130],
    levels: [
      { dmg: 13, range: 6.4, rate: 0.9, chain: 3, chainRange: 3.4 },
      { dmg: 19, range: 7.2, rate: 1.0, chain: 4, chainRange: 3.8 },
      { dmg: 27, range: 8.0, rate: 1.1, chain: 4, chainRange: 4.1 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Storm Conduit',
        desc: 'Supercharged arcs chain across 6 creatures at once, shredding swarms and flyers.',
        cost: 190,
        stats: { dmg: 30, range: 8.8, rate: 1.25, chain: 6, chainRange: 4.8 },
      },
      b: {
        id: 'b',
        name: 'Overcharge Beam',
        desc: 'Locks a surging plasma arc onto one enemy, ramping damage higher each hit to melt Brutes and Bosses.',
        cost: 190,
        stats: { dmg: 22.7, range: 9.2, rate: 1.5, chain: 1, beamRamp: 0.35 },
      },
    },
  },
  rail: {
    id: 'rail',
    name: 'Rail Turret',
    shortName: 'Rail',
    desc: 'Electromagnetic railgun that punches straight through heavy enemy armor on ground and air.',
    kind: 'tower',
    cost: 135,
    up: [100, 145],
    levels: [
      { dmg: 19.6, range: 8.6, rate: 0.72, armorPierce: true },
      { dmg: 24.7, range: 9.6, rate: 0.8, armorPierce: true },
      { dmg: 29.9, range: 10.6, rate: 0.88, armorPierce: true },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Piercing Rail',
        desc: 'Fires a hyper-velocity cyan rail beam that punches through up to 3 enemies in a line.',
        cost: 200,
        stats: { dmg: 34.3, range: 11.8, rate: 0.92, armorPierce: true, pierceCount: 3 },
      },
      b: {
        id: 'b',
        name: 'Shatter Coil',
        desc: 'Massive armor-piercing round that cracks enemy armor for 5 seconds so every tower hits at full power.',
        cost: 200,
        stats: { dmg: 49.7, range: 11.0, rate: 0.82, armorPierce: true, armorShred: 5.0 },
      },
    },
  },
  gravity: {
    id: 'gravity',
    name: 'Gravity Snare',
    shortName: 'Gravity',
    desc: 'Trail vortex that slows and periodically pulls lighter foes back into tower range. Heavy and anchored foes resist pulls.',
    kind: 'trail',
    cost: 95,
    up: [65, 105],
    levels: [
      { dps: 6, radius: 2.25, slow: 0.34, pullEvery: 3.2, pullStrength: 0.015, hitsAir: true },
      { dps: 9, radius: 2.45, slow: 0.4, pullEvery: 2.9, pullStrength: 0.019, hitsAir: true },
      { dps: 13, radius: 2.65, slow: 0.46, pullEvery: 2.6, pullStrength: 0.023, hitsAir: true },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Singularity Well',
        desc: 'Tactical vortex that pulls lighter foes back and cracks armor for 3 seconds so your towers shred them.',
        cost: 175,
        stats: {
          dps: 18,
          radius: 2.8,
          slow: 0.5,
          pullEvery: 2.5,
          pullStrength: 0.028,
          armorShred: 3.0,
          hitsAir: true,
        },
      },
      b: {
        id: 'b',
        name: 'Stasis Anchor',
        desc: 'Wide graviton field that briefly locks non-resistant ground and air foes in place every 5 seconds.',
        cost: 175,
        stats: {
          dps: 12,
          radius: 3.0,
          slow: 0.48,
          freezeEvery: 5.0,
          freezeTime: 1.25,
          pullEvery: 3.2,
          pullStrength: 0.018,
          hitsAir: true,
        },
      },
    },
  },
  acid: {
    id: 'acid',
    name: 'Acid Sprayer',
    shortName: 'Acid',
    desc: 'Sprays acid that melts armor for a few seconds, so your other towers hit at full power. Ground creatures only.',
    kind: 'tower',
    cost: 115,
    up: [80, 120],
    levels: [
      { dmg: 6, range: 5.0, rate: 1.2, splash: 1.6, armorShred: 2.5 },
      { dmg: 8, range: 5.4, rate: 1.3, splash: 1.8, armorShred: 3.0 },
      { dmg: 11, range: 5.8, rate: 1.4, splash: 2.0, armorShred: 3.5 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Caustic Cloud',
        desc: 'A wide burst of acid that melts the armor of a whole pack.',
        cost: 175,
        stats: { dmg: 12, range: 6.2, rate: 1.4, splash: 2.8, armorShred: 4.0 },
      },
      b: {
        id: 'b',
        name: 'Melt Jet',
        desc: "A focused stream that melts one big creature's armor for a long time.",
        cost: 175,
        stats: { dmg: 34, range: 6.4, rate: 1.1, armorShred: 6.0 },
      },
    },
  },
  foam: {
    id: 'foam',
    name: 'Rift Crystal Launcher',
    shortName: 'Crystal',
    desc: 'Fires rift shards that grow crystals on creatures and weigh them down, even after they walk away. Ground creatures only.',
    kind: 'tower',
    cost: 105,
    up: [70, 110],
    levels: [
      { dmg: 4, range: 5.4, rate: 0.9, splash: 1.5, maxHits: 3, foam: 2.5, slow: 0.45 },
      { dmg: 5, range: 5.8, rate: 0.95, splash: 1.6, maxHits: 3, foam: 3.0, slow: 0.48 },
      { dmg: 6, range: 6.2, rate: 1.0, splash: 1.7, maxHits: 4, foam: 3.5, slow: 0.5 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Ember Crystals',
        desc: 'The crystals glow red-hot 2 seconds after they grow. Burning creatures take damage, and fire stops healing.',
        cost: 170,
        stats: { dmg: 6, range: 6.4, rate: 1.0, splash: 1.8, maxHits: 4, foam: 3.5, slow: 0.5, burnDps: 10 },
      },
      b: {
        id: 'b',
        name: 'Crystal Bloom',
        desc: 'One huge shard bursts into crystals across a whole crowd.',
        cost: 170,
        stats: { dmg: 5, range: 6.6, rate: 0.55, splash: 3.2, maxHits: 12, foam: 3.5, slow: 0.5 },
      },
    },
  },
  lens: {
    id: 'lens',
    name: 'Sentinel Lens',
    shortName: 'Sentinel',
    desc: 'Fires steady arrows. The ring around it shows hidden creatures, so every tower can shoot them while they are inside it.',
    kind: 'tower',
    cost: 90,
    up: [60, 95],
    detects: true,
    levels: [
      { dmg: 6, range: 8.0, rate: 1.0 },
      { dmg: 8.64, range: 8.0, rate: 1.0 },
      { dmg: 12, range: 8.0, rate: 1.0 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Beacon Lens',
        desc: 'A much bigger ring shows hidden creatures from far away.',
        cost: 150,
        stats: { dmg: 12, range: 10.5, rate: 1.0 },
      },
      b: {
        id: 'b',
        name: 'Hunter Lens',
        desc: 'Slow, heavy shots that go for hidden creatures first.',
        cost: 150,
        stats: { dmg: 40, range: 10.0, rate: 0.8 },
      },
    },
  },
  // S-144: Flak Cannon. Numbers from the Balance Lab's planned data (Power Plan, locked Dec 9). Do not change without Claude.
  flak: {
    id: 'flak',
    name: 'Flak Cannon',
    shortName: 'Flak',
    desc: 'Air only. Bursts of shrapnel blast flying creatures out of the sky.',
    kind: 'tower',
    cost: 120,
    up: [85, 125],
    airOnly: true,
    behavior: 'ember',
    damageType: 'physical',
    levels: [
      { dmg: 16.3, range: 10.0, rate: 0.9, splash: 2.6 },
      { dmg: 23.5, range: 10.0, rate: 0.9, splash: 2.6 },
      { dmg: 32.7, range: 10.0, rate: 0.9, splash: 2.6 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Storm Flak',
        desc: 'Bigger bursts over a wider sky.',
        cost: 180,
        stats: { dmg: 38.4, range: 10.5, rate: 0.95, splash: 3.4 },
      },
      b: {
        id: 'b',
        name: 'Seeker Flak',
        desc: 'One heavy shell that tracks a single flier.',
        cost: 180,
        stats: { dmg: 69.2, range: 11.0, rate: 0.8 },
      },
    },
  },
  // S-152: Flamethrower. Numbers from the Balance Lab's planned data (Power Plan, locked Dec 9). Ground only.
  // Each shot hits its target and every ground creature within its splash. Fire: stops troll healing for
  // 2 seconds and melts Frost Ward. Firestorm opens in World 4 (its burn is written then). Do not change without Claude.
  flame: {
    id: 'flame',
    name: 'Flamethrower',
    shortName: 'Flame',
    desc: 'Ground only. A short blast of fire that burns packs, stops troll healing and melts Frost Ward.',
    kind: 'tower',
    cost: 125,
    up: [85, 130],
    groundOnly: true,
    behavior: 'ember',
    damageType: 'fire',
    levels: [
      { dmg: 12.0, range: 4.2, rate: 3.0, splash: 2.0 },
      { dmg: 17.3, range: 4.2, rate: 3.0, splash: 2.0 },
      { dmg: 24.0, range: 4.2, rate: 3.0, splash: 2.0 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Firestorm',
        desc: 'A wider blast of fire that hits harder.',
        cost: 185,
        stats: { dmg: 25.8, range: 4.6, rate: 3.0, splash: 2.8, burnDps: 17.1 },
      },
      b: {
        id: 'b',
        name: 'Blue Flame',
        desc: 'A hotter, narrower flame that hits harder.',
        cost: 185,
        stats: { dmg: 37.8, range: 4.4, rate: 3.2, splash: 1.6 },
      },
    },
  },
  // S-163: Harpoon Gun (World 4). Numbers from the Balance Lab's planned data (Power Plan, locked Dec 9).
  // Its job (W4-L1 brief, Mr. Scott Dec 10): it aims at fliers first, hits fliers 1.6 times as hard, and a hit pins a
  // flier (not a boss) in place (HARPOON_RULES). Anchor Harpoon pierces armor. Chain Harpoon opens in World 5.
  // Do not change without Claude.
  harpoon: {
    id: 'harpoon',
    name: 'Harpoon Gun',
    shortName: 'Harpoon',
    desc: 'Long range. Spears fliers first and pins them in place for a moment.',
    kind: 'tower',
    cost: 130,
    up: [90, 135],
    behavior: 'rail',
    damageType: 'arrow',
    airBonus: 1.6,
    levels: [
      { dmg: 15.9, range: 10.5, rate: 0.9 },
      { dmg: 22.9, range: 10.5, rate: 0.9 },
      { dmg: 31.9, range: 10.5, rate: 0.9 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Chain Harpoon',
        desc: 'Hits up to 3 in a line.',
        cost: 195,
        stats: { dmg: 36.2, range: 11.0, rate: 0.9, pierceCount: 3 },
      },
      b: {
        id: 'b',
        name: 'Anchor Harpoon',
        desc: 'A heavy harpoon that punches through armor.',
        cost: 195,
        stats: { dmg: 60.8, range: 11.0, rate: 0.72, armorPierce: true },
      },
    },
  },
  // S-169: Laser Turret (World 4 Level 2). Numbers from the Balance Lab's planned data (Power Plan, locked Dec 9).
  // It locks a beam on one creature; each hit on the same creature adds beamRamp (up to 7 steps). Laser damage, so
  // Mirror Crabs take none, and it never aims at them (laserCannotHurt). Twin Laser opens in World 5.
  // The Balance Lab fights it as a Tesla beam (behavior 'tesla') with laser damage. Do not change without Claude.
  laser: {
    id: 'laser',
    name: 'Laser Turret',
    shortName: 'Laser',
    desc: 'Locks a beam on one creature. The longer it holds, the harder it burns. Mirror Crabs reflect it.',
    kind: 'tower',
    cost: 140,
    up: [95, 140],
    behavior: 'tesla',
    damageType: 'laser',
    levels: [
      { dmg: 10.2, range: 9.0, rate: 1.5, chain: 1, beamRamp: 0.4 },
      { dmg: 14.7, range: 9.0, rate: 1.5, chain: 1, beamRamp: 0.4 },
      { dmg: 20.4, range: 9.0, rate: 1.5, chain: 1, beamRamp: 0.4 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Twin Laser',
        desc: 'Splits the beam onto a second creature.',
        cost: 200,
        stats: { dmg: 21.9, range: 9.4, rate: 1.5, chain: 2, chainRange: 4.0, beamRamp: 0.4 },
      },
      b: {
        id: 'b',
        name: 'Focus Laser',
        desc: 'A tighter beam that heats up faster.',
        cost: 200,
        stats: { dmg: 23.5, range: 9.8, rate: 1.6, chain: 1, beamRamp: 0.65 },
      },
    },
  },
  // S-183: Tide Mortar (World 4 Level 3; name: Mr. Scott, Dec 12). Numbers from the Balance Lab's planned data (Power
  // Plan, locked Dec 9). Ground only. It lobs a heavy shell the longest range in the game; the shell hits every ground
  // creature where it lands (physical damage, so armor counts). Cluster Mortar opens in World 5.
  // The Balance Lab fights it as an Ember Cannon shot (behavior 'ember') with physical damage. Do not change without Claude.
  mortar: {
    id: 'mortar',
    name: 'Tide Mortar',
    shortName: 'Mortar',
    desc: 'Lobs a heavy shell a long way. The blast hits a whole group. Cannot hit fliers.',
    kind: 'tower',
    cost: 135,
    up: [95, 140],
    groundOnly: true,
    behavior: 'ember',
    damageType: 'physical',
    levels: [
      { dmg: 42.5, range: 12.5, rate: 0.45, splash: 3.0 },
      { dmg: 61.1, range: 12.5, rate: 0.45, splash: 3.0 },
      { dmg: 84.9, range: 12.5, rate: 0.45, splash: 3.0 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Cluster Mortar',
        desc: 'Splits into small shells over a wider blast.',
        cost: 200,
        stats: { dmg: 90.8, range: 13.0, rate: 0.45, splash: 3.9 },
      },
      b: {
        id: 'b',
        name: 'Siege Mortar',
        desc: 'One huge shell. Slower, but it hits very hard.',
        cost: 200,
        stats: { dmg: 161.0, range: 13.5, rate: 0.4, splash: 2.3 },
      },
    },
  },
  // S-198: Poison Fog (World 4 Level 4). Sits on the road like the Spike Pit. Creatures in the fog take acid damage
  // (armor and resist do not count), cannot regrow health while in it and for 1 second after, and lose their armor
  // while in it and for armorShred seconds after. Ground only. At most 2 on the field. Damage is the Power Plan's x0.7
  // (W4-L4 brief, rule 3); cost, radius and armor time are the planned numbers. Both specialties open with the tower.
  // The Balance Lab fights it as a Spike Pit (behavior 'spike') with acid damage. Do not change without Claude.
  fog: {
    id: 'fog',
    name: 'Poison Fog',
    shortName: 'Fog',
    desc: 'Sits on the road. Creatures in the fog take damage, lose their armor and cannot heal. At most 2.',
    kind: 'trail',
    cost: 110,
    up: [75, 115],
    groundOnly: true,
    behavior: 'spike',
    damageType: 'acid',
    levels: [
      { dps: 23.9, radius: 3.0, armorShred: 3 },
      { dps: 34.4, radius: 3.0, armorShred: 3 },
      { dps: 47.7, radius: 3.0, armorShred: 3 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Dense Fog',
        desc: 'A wider cloud.',
        cost: 175,
        stats: { dps: 53.7, radius: 3.8, armorShred: 3 },
      },
      b: {
        id: 'b',
        name: 'Corrosive Fog',
        desc: 'Eats armor longer and hits harder.',
        cost: 175,
        stats: { dps: 75.5, radius: 3.0, armorShred: 5 },
      },
    },
  },
  // S-205: Net Boat (World 4 Level 5). A small boat anchored on deep water; it never moves. Slows ground and air creatures in
  // its ring. The planned Net Launcher's numbers. Both specialties open with the tower (no reward path). At most 2 on the field.
  // Grounding Nets pull a flier down for 2.5 s (once every 5 s per flier) so ground towers can hit it. The Balance Lab fights it
  // as a Frost Totem with the same grounding (behavior 'frost'). Do not change without Claude.
  net: {
    id: 'net',
    name: 'Net Boat',
    shortName: 'Net',
    desc: 'Goes on deep water. Its nets slow creatures. At most 2.',
    kind: 'tower',
    cost: 88,
    up: [62, 92],
    waterOnly: true,
    behavior: 'frost',
    damageType: 'frost',
    levels: [
      { range: 8.0, slow: 0.5 },
      { range: 8.0, slow: 0.5 },
      { range: 8.0, slow: 0.5 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Grounding Nets',
        desc: 'Nets pull fliers down to the ground.',
        cost: 145,
        stats: { range: 8.5, slow: 0.55, groundsAir: 2.5, groundEvery: 5 },
      },
      b: {
        id: 'b',
        name: 'Barbed Nets',
        desc: 'Nets that hurt.',
        cost: 145,
        stats: { range: 8.5, slow: 0.5, dps: 10 },
      },
    },
  },
  // S-235: Cryo Cannon (World 5 Level 1). Ground only. Lobs a frost shell: every ground creature in the blast takes
  // frost damage (a creature with slow resist takes less) and is slowed by `slow` for CRYO_RULES.slowSeconds. The
  // planned numbers (Power Plan, locked Dec 9). Deep Freeze opens in World 6 (SPEC_OPENS_IN); its ice lock
  // (freezeEvery, freezeTime) is built then. The Balance Lab fights it as an Ember Cannon (behavior 'ember') with
  // frost damage and the same slow. Do not change without Claude.
  cryo: {
    id: 'cryo',
    name: 'Cryo Cannon',
    shortName: 'Cryo',
    desc: 'Shoots frost that hurts and slows a ground beast. Frost stops a slug from healing.',
    kind: 'tower',
    cost: 150,
    up: [100, 150],
    groundOnly: true,
    behavior: 'ember',
    damageType: 'frost',
    levels: [
      { dmg: 40.6, range: 9.5, rate: 0.6, splash: 2.4, slow: 0.5 },
      { dmg: 58.4, range: 9.5, rate: 0.6, splash: 2.4, slow: 0.5 },
      { dmg: 81.2, range: 9.5, rate: 0.6, splash: 2.4, slow: 0.5 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Deep Freeze',
        desc: 'Locks a beast in ice for a moment.',
        cost: 215,
        stats: { dmg: 87.5, range: 10.0, rate: 0.6, splash: 3.0, slow: 0.5, freezeEvery: 5, freezeTime: 1.2 },
      },
      b: {
        id: 'b',
        name: 'Ice Lance',
        desc: 'A big frost shot that hits one spot hard.',
        cost: 215,
        stats: { dmg: 148.3, range: 10.5, rate: 0.55, splash: 1.4, slow: 0.5 },
      },
    },
  },
  // S-248: Rocket Launcher (World 5 Level 2). Fires a rocket that follows its target, ground or air, and bursts: every
  // creature within the splash takes physical damage (armor counts). Bunker Buster also takes armor off for
  // armorShred seconds. The planned numbers (Power Plan, locked Dec 9). Swarm Rockets opens in World 6 (SPEC_OPENS_IN);
  // its three rockets (multi) are built then. The Balance Lab fights it as an Ember Cannon (behavior 'ember') with
  // physical damage. Do not change without Claude.
  rocket: {
    id: 'rocket',
    name: 'Rocket Launcher',
    shortName: 'Rocket',
    desc: 'Fires a rocket that chases its target, on the ground or in the air, and bursts.',
    kind: 'tower',
    cost: 155,
    up: [105, 155],
    behavior: 'ember',
    damageType: 'physical',
    levels: [
      { dmg: 31.2, range: 11.0, rate: 0.6, splash: 2.2 },
      { dmg: 45.0, range: 11.0, rate: 0.6, splash: 2.2 },
      { dmg: 62.5, range: 11.0, rate: 0.6, splash: 2.2 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Swarm Rockets',
        desc: 'Fires three rockets at once.',
        cost: 220,
        stats: { dmg: 36.8, range: 11.5, rate: 0.6, splash: 2.2, multi: 3 },
      },
      b: {
        id: 'b',
        name: 'Bunker Buster',
        desc: 'A heavy rocket that cracks armor for a moment.',
        cost: 220,
        stats: { dmg: 119.5, range: 11.5, rate: 0.5, splash: 1.6, armorShred: 3 },
      },
    },
  },
  // S-255: Prism Tower (World 5 Level 3). A beam of light that splits: it hits one creature, then jumps to two more
  // close by. Laser damage, ground and air, so it passes a knight's shield, and it never aims at a creature lasers
  // cannot hurt. Solar Prism is one beam that grows hotter on the same creature (+40% a hit, up to 7 steps). The
  // planned numbers (Power Plan, locked Dec 9). Rainbow Prism opens in World 6. Do not change without Claude.
  prism: {
    id: 'prism',
    name: 'Prism Tower',
    shortName: 'Prism',
    desc: "Fires a beam of light that splits and hits three creatures. Light goes through a knight's shield.",
    kind: 'tower',
    cost: 165,
    up: [110, 165],
    behavior: 'tesla',
    damageType: 'laser',
    levels: [
      { dmg: 13.5, range: 9.5, rate: 1.3, chain: 3, chainRange: 4.2 },
      { dmg: 19.5, range: 9.5, rate: 1.3, chain: 3, chainRange: 4.2 },
      { dmg: 27.0, range: 9.5, rate: 1.3, chain: 3, chainRange: 4.2 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Rainbow Prism',
        desc: 'Splits into five beams.',
        cost: 230,
        stats: { dmg: 28.7, range: 10.0, rate: 1.35, chain: 5, chainRange: 4.8 },
      },
      b: {
        id: 'b',
        name: 'Solar Prism',
        desc: 'Two strong beams that grow hotter on the same target.',
        cost: 230,
        stats: { dmg: 38.2, range: 10.5, rate: 1.4, chain: 2, beamRamp: 0.4 },
      },
    },
  },
  // S-269 (Claude, W5-L4 brief section 7): the Shock Trap (World 5 Level 4). A trail tower like the Spike Pit: ground only,
  // at most 2. Every ground creature in the field takes electric damage over time, and every zapEvery seconds the field
  // stuns each of them for zapStun seconds. Slow resist does not shorten the stun; a boss gets 45% of it. Fliers pass over
  // it. Both specialties open with the tower. The Balance Lab fights it with behavior 'shocktrap'. Do not change without Claude.
  // S-284 (Dec 18): damage cut to 18% of the planned numbers (two Overload Traps were holding both roads of Charger
  // Ridge alone). The stun is unchanged: its job is to stop a charge, not to clear the road.
  shocktrap: {
    id: 'shocktrap',
    name: 'Shock Trap',
    shortName: 'Shock',
    desc: 'Set it on the road. It will zap a beast on it and stop it cold for a bit. Two at most.',
    kind: 'trail',
    cost: 120,
    up: [80, 125],
    groundOnly: true,
    behavior: 'shocktrap',
    damageType: 'electric',
    levels: [
      { dps: 8.0, radius: 2.8, zapStun: 0.8, zapEvery: 4 },
      { dps: 11.5, radius: 2.8, zapStun: 0.8, zapEvery: 4 },
      { dps: 16.0, radius: 2.8, zapStun: 0.8, zapEvery: 4 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Storm Trap',
        desc: 'A wide trap.',
        cost: 185,
        stats: { dps: 18.8, radius: 3.4, zapStun: 0.8, zapEvery: 4 },
      },
      b: {
        id: 'b',
        name: 'Overload Trap',
        desc: 'It can zap hard, but it will stun less.',
        cost: 185,
        stats: { dps: 25.9, radius: 2.8, zapStun: 0.6, zapEvery: 6 },
      },
    },
  },
  // S-279: Plasma Cannon (World 5 Level 5). A slow, heavy shot that bursts over a wide patch of road, ground and air.
  // The blast is physical, not fire (W5-L5 brief): fireproof creatures take all of it, and it halves no shield. It fires
  // like the Ember Cannon. The planned numbers (Power Plan, locked Dec 9). Plasma Storm opens in World 6. Do not change
  // without Claude.
  plasma: {
    id: 'plasma',
    name: 'Plasma Cannon',
    shortName: 'Plasma',
    desc: 'It will shoot a hot blast that can scorch a big part of the road.',
    kind: 'tower',
    cost: 190,
    up: [130, 190],
    behavior: 'ember',
    damageType: 'physical',
    levels: [
      { dmg: 54.8, range: 10.0, rate: 0.45, splash: 3.0 },
      { dmg: 78.8, range: 10.0, rate: 0.45, splash: 3.0 },
      { dmg: 109.5, range: 10.0, rate: 0.45, splash: 3.0 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Plasma Storm',
        desc: 'A wide blast.',
        cost: 260,
        stats: { dmg: 114.0, range: 10.5, rate: 0.48, splash: 3.9 },
      },
      b: {
        id: 'b',
        name: 'Sun Core',
        desc: 'One huge blast. It can hurt the forge lord a lot.',
        cost: 260,
        stats: { dmg: 209.7, range: 11.0, rate: 0.4, splash: 2.2 },
      },
    },
  },
  // S-290: Drone Bay (World 6 Level 1). Two drones fly out, each zaps one creature, ground or air, and flies back.
  // Zap damage (W6-L1 brief, Claude): a Hover Bot's shell does not halve it. It fires like the Archer Tower with two
  // targets (multi). The planned numbers (Power Plan, locked Dec 9). Drone Swarm opens in World 7. Do not change
  // without Claude.
  drone: {
    id: 'drone',
    name: 'Drone Bay',
    shortName: 'Drone',
    desc: 'It can send a drone a long way, out past the edge of the dock. The drone will zap a beast on the land or in the air.',
    kind: 'tower',
    cost: 170,
    up: [115, 170],
    behavior: 'archer',
    damageType: 'electric',
    levels: [
      { dmg: 10.9, range: 14.0, rate: 1.2, multi: 2 },
      { dmg: 15.6, range: 14.0, rate: 1.2, multi: 2 },
      { dmg: 21.7, range: 14.0, rate: 1.2, multi: 2 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Drone Swarm',
        desc: 'A swarm of drone help.',
        cost: 240,
        stats: { dmg: 20.5, range: 15.0, rate: 1.25, multi: 4 },
      },
      b: {
        id: 'b',
        name: 'Hunter Drones',
        desc: 'One big drone. It can hit hard.',
        cost: 240,
        stats: { dmg: 42.2, range: 15.0, rate: 1.1, multi: 1 },
      },
    },
  },
  // S-306: Sonic Cannon (World 6 Level 2). A road defender like the Gravity Snare (behavior 'gravity'): it sits on the
  // road and works on everything inside its ring, ground and air. Every pullEvery seconds it knocks each creature in the
  // ring back pullStrength of its road (about 55 px), then that creature cannot be pushed again for 5.5 s; bosses are
  // pushed less. Plain damage (Claude, W6-L2 brief): a shell halves it and a metal coat cuts it. The Resonator takes the
  // metal coat and shell off for 3 s. Ember Hounds do not leap it. At most 2 on the field. Both specialties open with
  // the tower. The planned numbers (Power Plan, locked Dec 9). Do not change without Claude.
  sonic: {
    id: 'sonic',
    name: 'Sonic Cannon',
    shortName: 'Sonic',
    desc: 'Set it on the road. The blast will slow a robot and push it back up the road. It can reach up in the air, too.',
    kind: 'trail',
    cost: 160,
    up: [110, 160],
    behavior: 'gravity',
    damageType: 'physical',
    levels: [
      { dps: 15, radius: 3.0, slow: 0.5, pullEvery: 2.4, pullStrength: 0.03, hitsAir: true },
      { dps: 21.6, radius: 3.0, slow: 0.5, pullEvery: 2.4, pullStrength: 0.03, hitsAir: true },
      { dps: 30, radius: 3.0, slow: 0.5, pullEvery: 2.4, pullStrength: 0.03, hitsAir: true },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Shockwave',
        desc: 'A big blast. It can push hard and reach far.',
        cost: 230,
        stats: { dps: 34, radius: 3.6, slow: 0.5, pullEvery: 2.0, pullStrength: 0.035, hitsAir: true },
      },
      b: {
        id: 'b',
        name: 'Resonator',
        desc: 'A sharp blast. It can crack a metal coat.',
        cost: 230,
        stats: { dps: 50, radius: 3.0, slow: 0.45, pullEvery: 2.6, pullStrength: 0.03, hitsAir: true, armorShred: 3 },
      },
    },
  },
  // S-316: Radar Tower (World 6 Level 3). It fires like the Archer Tower (one plain shot, ground and air) and has the
  // Sentinel Lens's seeing ring (detects): while a hidden creature is inside its ring, every tower can aim at it. Its
  // ring is big (reach 11 against the Lens's 8). A helper by design: it does little damage of its own. Both
  // specialties open with the tower. The planned numbers (Power Plan, locked Dec 9); the Balance Lab reads the same
  // behavior and damage type. Do not change without Claude.
  radar: {
    id: 'radar',
    name: 'Radar Tower',
    shortName: 'Radar',
    desc: 'Set it by the road. If a ray is in the ring, you can see it and hit it. The radar can hit, too.',
    kind: 'tower',
    cost: 120,
    up: [80, 120],
    behavior: 'archer',
    damageType: 'physical',
    detects: true,
    levels: [
      { dmg: 9, range: 11.0, rate: 1.0 },
      { dmg: 12.96, range: 11.0, rate: 1.0 },
      { dmg: 18, range: 11.0, rate: 1.0 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Wide Radar',
        desc: 'A wide ring. It can see far.',
        cost: 180,
        stats: { dmg: 18, range: 14.0, rate: 1.0 },
      },
      b: {
        id: 'b',
        name: 'Target Lock',
        desc: 'A hard hit on a single target.',
        cost: 180,
        stats: { dmg: 60, range: 12.0, rate: 0.9 },
      },
    },
  },
  // S-330: Missile Silo (World 6 Level 4). Whole-map reach (30), a slow shot and a big blast, ground and air, plain
  // damage (a metal coat cuts it, a blast passes a shell). It fires the Rocket Launcher's rocket code with its own
  // numbers and look. It cannot aim at a hidden Cloud Ray until a Radar Tower or a Sentinel Lens sees it. Both
  // specialties open with the tower. The planned numbers (Power Plan, locked Dec 9). The Balance Lab fights it as an
  // Ember Cannon shot (behavior 'ember'), as it does the Rocket Launcher. Do not change without Claude.
  missile: {
    id: 'missile',
    name: 'Missile Silo',
    shortName: 'Missile',
    desc: 'Set it far from the road. It can hit a target at the far end of the map. It is slow, but the blast is big.',
    kind: 'tower',
    cost: 200,
    up: [135, 200],
    behavior: 'ember',
    damageType: 'physical',
    levels: [
      { dmg: 72, range: 30.0, rate: 0.3, splash: 2.4 },
      { dmg: 103.7, range: 30.0, rate: 0.3, splash: 2.4 },
      { dmg: 144, range: 30.0, rate: 0.3, splash: 2.4 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Cluster Missiles',
        desc: 'A wide blast. It can hit a whole pack.',
        cost: 270,
        stats: { dmg: 144, range: 30.0, rate: 0.3, splash: 3.6 },
      },
      b: {
        id: 'b',
        name: 'Bunker Missiles',
        desc: 'A huge blast for a giant target.',
        cost: 270,
        stats: { dmg: 271.1, range: 30.0, rate: 0.27, splash: 1.8 },
      },
    },
  },
  // S-362: Orbital Laser (World 6 Level 5). A beam from the sky with whole-map reach (30), ground and air, laser damage
  // (it passes a shell, S-255; a metal coat cuts it). It holds one creature and burns harder with each hit (beamRamp, up
  // to 7 steps); a new target starts cold. It starts on "strong" so it aims at the boss. Sweeping Orbit's beam jumps to
  // up to three creatures close together (chain, chainRange). Both specialties open with the tower. The planned numbers
  // (Power Plan, locked Dec 9). The Balance Lab fights it as a Laser Turret (behavior 'tesla'). Do not change without Claude.
  orbital: {
    id: 'orbital',
    name: 'Orbital Laser',
    shortName: 'Orbital',
    desc: 'A beam from up high. It can hit a target at the far end of the map. Keep the beam on one target, and it will burn more and more. Aim it at the strong one to hit the overlord.',
    kind: 'tower',
    cost: 230,
    up: [155, 230],
    behavior: 'tesla',
    damageType: 'laser',
    levels: [
      { dmg: 11.9, range: 30.0, rate: 1.0, chain: 1, beamRamp: 0.5 },
      { dmg: 17.1, range: 30.0, rate: 1.0, chain: 1, beamRamp: 0.5 },
      { dmg: 23.7, range: 30.0, rate: 1.0, chain: 1, beamRamp: 0.5 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Sweeping Orbit',
        desc: 'The beam can jump from one target to the next, three in a row.',
        cost: 300,
        stats: { dmg: 23.7, range: 30.0, rate: 1.0, chain: 3, chainRange: 4.5, beamRamp: 0.5 },
      },
      b: {
        id: 'b',
        name: 'Focused Orbit',
        desc: 'One strong beam. It can melt the overlord.',
        cost: 300,
        stats: { dmg: 31.6, range: 30.0, rate: 1.0, chain: 1, beamRamp: 0.8 },
      },
    },
  },
  // S-373: Chrono Tower (World 7 Level 1). Slows everything in its ring to half speed, ground and air, and wears it down a
  // little (plain damage, dps). Time Lock stops every creature in the ring for freezeTime, once every freezeEvery seconds.
  // Decay Field slows less and hurts more. At most 2 on the field (DEFENDER_FIELD_LIMITS). Both specialties open with the
  // tower. The planned cost, reach and damage (Power Plan, locked Dec 9); the slow is 50, 55 and 45% (planned 55, 60 and
  // 50; W7-L1 brief, stage 1b). The Balance Lab fights it as a Frost Totem (behavior 'frost'). Do not change without Claude.
  chrono: {
    id: 'chrono',
    name: 'Chrono Tower',
    shortName: 'Chrono',
    desc: 'It slows time inside the ring. Beasts on the road and in the air all slow down. It does little harm, so set cannons next to it.',
    kind: 'tower',
    cost: 150,
    up: [100, 150],
    behavior: 'frost',
    damageType: 'physical',
    levels: [
      { range: 9.0, slow: 0.5, dps: 6.0 },
      { range: 9.0, slow: 0.5, dps: 8.64 },
      { range: 9.0, slow: 0.5, dps: 12 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Time Lock',
        desc: 'It stops time. Each beast in the ring is frozen for a moment.',
        cost: 215,
        stats: { range: 9.5, slow: 0.55, dps: 12, freezeEvery: 5, freezeTime: 1.6 },
      },
      b: {
        id: 'b',
        name: 'Decay Field',
        desc: 'Time speeds up for the beasts in the ring. They rust and crack.',
        cost: 215,
        stats: { range: 9.5, slow: 0.45, dps: 30 },
      },
    },
  },
  // S-386: Arc Lance (World 7 Level 2). One straight bolt at one creature, ground or air, far down the road, like a Rail
  // Turret, and the bolt is a zap: it cracks a rune shell and does nothing to a Storm Mech. The planned cost, reach and
  // damage (Power Plan, locked Dec 9); it fires once a second (planned 0.7; W7-L2 brief), Breaker Lance 0.9. Arc Spear is
  // locked on Rune Hall (lockedSpecs) and opens in World 8. The Balance Lab fights it as a Rail Turret with zap damage
  // (behavior 'rail', damageType 'electric'). Do not change without Claude.
  arclance: {
    id: 'arclance',
    name: 'Arc Lance',
    shortName: 'Arc',
    desc: 'It shoots a bolt of sparks far down the road. The bolt is a zap, so it cracks a rune shell. It hits one beast at a time, so aim it at the strongest beast.',
    kind: 'tower',
    cost: 190,
    up: [130, 190],
    behavior: 'rail',
    damageType: 'electric',
    levels: [
      { dmg: 38.7, range: 12.0, rate: 1.0 },
      { dmg: 55.8, range: 12.0, rate: 1.0 },
      { dmg: 77.4, range: 12.0, rate: 1.0 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Arc Spear',
        desc: 'The bolt goes through up to four beasts in a line.',
        cost: 260,
        stats: { dmg: 84.4, range: 12.5, rate: 1.0, pierceCount: 4 },
      },
      b: {
        id: 'b',
        name: 'Breaker Lance',
        desc: 'A much harder bolt. It strips the metal coat from a beast, too.',
        cost: 260,
        stats: { dmg: 126.6, range: 12.5, rate: 0.9, armorShred: 4 },
      },
    },
  },
  // S-400: Gamma Ray (World 7 Level 3), in the place of the planned Nanite Hive (Mr. Scott, Dec 12 and 23). One straight
  // ray at one creature, ground or air. The hit and the glow both pass armor in full; the ray strips no armor. The glow
  // hurts the creature for glowSec seconds wherever it walks. A second ray does not stack: the strongest glow and the
  // longest time count. The ray aims first at a creature that is not glowing. Gamma Burst is locked on Gilded Crypt
  // (lockedSpecs) and opens in World 8. The Balance Lab fights it as behavior 'acid' with a glow. Do not change without Claude.
  gammaray: {
    id: 'gammaray',
    name: 'Gamma Ray',
    shortName: 'Gamma',
    desc: 'It shoots a ray that no coat can stop. A beast it hits keeps glowing, and the glow keeps hurting the beast while it runs on. A second ray will not make the glow stronger. It can hit a jet, too.',
    kind: 'tower',
    cost: 180,
    up: [120, 180],
    behavior: 'acid',
    damageType: 'acid',
    levels: [
      { dmg: 16, range: 8.0, rate: 1.0, glowDps: 14, glowSec: 5, hitsAir: true },
      { dmg: 23, range: 8.0, rate: 1.0, glowDps: 20, glowSec: 5, hitsAir: true },
      { dmg: 32, range: 8.0, rate: 1.0, glowDps: 28, glowSec: 5, hitsAir: true },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Gamma Burst',
        desc: 'The ray bursts. Each beast near the hit starts glowing, too.',
        cost: 250,
        stats: { dmg: 32, range: 8.5, rate: 1.0, splash: 2.5, glowDps: 28, glowSec: 5, hitsAir: true },
      },
      b: {
        id: 'b',
        name: 'Core Ray',
        desc: 'A much stronger ray. The glow lasts longer.',
        cost: 250,
        stats: { dmg: 52, range: 8.5, rate: 1.0, glowDps: 42, glowSec: 6, hitsAir: true },
      },
    },
  },
  // S-420: Ion Beam (World 7 Level 4). A beam of light that stays on one creature, ground or air. Each hit in a row on the same
  // creature is stronger (beamRamp, up to 7 steps); a new creature starts cold. A hit makes a Sand Wraith solid for breaksPhase
  // seconds. Light damage, so a creature lasers cannot hurt is never aimed at. Ion Storm is locked on Shifting Sands (lockedSpecs)
  // and opens in World 8. The Balance Lab fights it as behavior 'tesla' with laser damage. Do not change without Claude.
  ion: {
    id: 'ion',
    name: 'Ion Beam',
    shortName: 'Ion',
    desc: 'It locks a beam of light on one beast. The beam gets stronger the longer it stays on that beast. A sand wraith it hits turns solid for a moment. It can hit a jet, too.',
    kind: 'tower',
    cost: 210,
    up: [140, 210],
    behavior: 'tesla',
    damageType: 'laser',
    breaksPhase: 3,
    levels: [
      { dmg: 14.1, range: 10, rate: 1.4, chain: 1, beamRamp: 0.45, hitsAir: true },
      { dmg: 20.3, range: 10, rate: 1.4, chain: 1, beamRamp: 0.45, hitsAir: true },
      { dmg: 28.1, range: 10, rate: 1.4, chain: 1, beamRamp: 0.45, hitsAir: true },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Ion Storm',
        desc: 'The beam jumps on to two more beasts.',
        cost: 280,
        stats: { dmg: 28.1, range: 10.5, rate: 1.4, chain: 3, chainRange: 4.5, beamRamp: 0.45, hitsAir: true },
      },
      b: {
        id: 'b',
        name: 'Ion Spear',
        desc: 'A much stronger beam with a longer reach.',
        cost: 280,
        stats: { dmg: 36.3, range: 11, rate: 1.5, chain: 1, beamRamp: 0.75, hitsAir: true },
      },
    },
  },
  // S-437: Phase Sniper (World 7 Level 5). One slow, strong shot with a very long reach, ground or air. Its damage is true
  // damage: no coat, shield or sand takes anything off it (a Rune Golem's rune shell still cuts it). It sees hidden creatures by itself (seesHidden). Ghost Round is locked on
  // Keeper Throne (lockedSpecs) and opens in World 8. At most 3 on the field (DEFENDER_FIELD_LIMITS). The planned numbers (Power
  // Plan, locked Dec 9). The Balance Lab fights it as behavior 'rail' with true damage. Do not change without Claude.
  phasesniper: {
    id: 'phasesniper',
    name: 'Phase Sniper',
    shortName: 'Sniper',
    desc: 'It has a very long reach and takes one strong shot at a time. No coat of metal or gold can stop the shot. It can hit a beast made of sand. It can see a hidden beast with no ring of light.',
    kind: 'tower',
    cost: 220,
    up: [150, 220],
    behavior: 'rail',
    damageType: 'true',
    seesHidden: true,
    levels: [
      { dmg: 41.2, range: 14, rate: 0.55, hitsAir: true },
      { dmg: 59.4, range: 14, rate: 0.55, hitsAir: true },
      { dmg: 82.5, range: 14, rate: 0.55, hitsAir: true },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Ghost Round',
        desc: 'The shot goes on to hit three beasts in a row.',
        cost: 290,
        stats: { dmg: 88, range: 15, rate: 0.55, pierceCount: 3, hitsAir: true },
      },
      b: {
        id: 'b',
        name: 'Void Round',
        desc: 'One huge shot. It hits the keeper hard.',
        cost: 290,
        stats: { dmg: 154, range: 15, rate: 0.5, hitsAir: true },
      },
    },
  },
  // S-452: Photon Cannon (World 8 Level 1). A slow, wide blast of light that can reach two roads, ground and air. Its damage is true
  // damage: no coat, shell or sand takes anything off it. Both specialties open with the tower. The planned numbers (Power Plan,
  // locked Dec 9). The Balance Lab fights it as behavior 'ember' with true damage. Do not change without Claude.
  photon: {
    id: 'photon',
    name: 'Photon Cannon',
    shortName: 'Photon',
    desc: 'It sends out a wide blast of light that can reach two roads. Thick plates do not stop the blast, and it can hurt a wraith or a jet. It takes a long time to load, so set it where a lot of beasts pass.',
    kind: 'tower',
    cost: 260,
    up: [175, 260],
    behavior: 'ember',
    damageType: 'true',
    levels: [
      { dmg: 47, range: 11, rate: 0.45, splash: 3.0 },
      { dmg: 67.7, range: 11, rate: 0.45, splash: 3.0 },
      { dmg: 94, range: 11, rate: 0.45, splash: 3.0 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Photon Burst',
        desc: 'A much wider blast.',
        cost: 340,
        stats: { dmg: 94, range: 11.5, rate: 0.48, splash: 4.0 },
      },
      b: {
        id: 'b',
        name: 'Photon Lance',
        desc: 'A tight blast with twice the power.',
        cost: 340,
        stats: { dmg: 188.1, range: 12, rate: 0.42, splash: 1.8 },
      },
    },
  },
  // S-469: Photon Spire (World 8 Level 2). A photon that jumps from creature to creature, ground and air, each jump 86% of the one
  // before (the Tesla chain's steps). Its damage is true damage: no coat, shell, glass or sand takes anything off it, so its chain
  // aims at and jumps to every creature. Both specialties open with the tower. The planned numbers (Power Plan, locked Dec 9). The
  // Balance Lab fights it as behavior 'tesla' with true damage. Do not change without Claude.
  photonspire: {
    id: 'photonspire',
    name: 'Photon Spire',
    shortName: 'Spire',
    desc: 'It sends out a photon that jumps from beast to beast in a chain. Plates do not stop it, and glass does not bounce it back. Set it where beasts bunch up.',
    kind: 'tower',
    cost: 270,
    up: [180, 270],
    behavior: 'tesla',
    damageType: 'true',
    levels: [
      { dmg: 16.2, range: 10, rate: 1.2, chain: 4, chainRange: 4.5 },
      { dmg: 23.3, range: 10, rate: 1.2, chain: 4, chainRange: 4.5 },
      { dmg: 32.3, range: 10, rate: 1.2, chain: 4, chainRange: 4.5 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Photon Web',
        desc: 'A longer chain that can reach more beasts.',
        cost: 350,
        stats: { dmg: 33.3, range: 10.5, rate: 1.25, chain: 6, chainRange: 5 },
      },
      b: {
        id: 'b',
        name: 'Photon Arc',
        desc: 'A short chain with much harder hits.',
        cost: 350,
        stats: { dmg: 50.8, range: 11, rate: 1.3, chain: 2, chainRange: 3.4 },
      },
    },
  },
  // S-483: Starfall Array (World 8 Level 3). Photon bolts fall from the sky on a wide patch of road, ground and air, from very far
  // away. Its damage is true damage: no coat, shell, glass or sand takes anything off it. Its blast hurts a hidden creature that
  // stands near one it can see; it can not aim at a hidden creature. Both specialties open with the tower. The planned numbers (Power
  // Plan, locked Dec 9). The Balance Lab fights it as behavior 'ember' with true damage. Do not change without Claude.
  starfall: {
    id: 'starfall',
    name: 'Starfall Array',
    shortName: 'Starfall',
    desc: 'It rains photon bolts from the sky on a wide patch of road. It has a very long reach, so it can hit the far side of the map. Plates and shells do not make it weak. It can not hit what it can not see.',
    kind: 'tower',
    cost: 290,
    up: [195, 290],
    behavior: 'ember',
    damageType: 'true',
    levels: [
      { dmg: 30.6, range: 13, rate: 0.7, splash: 3.6 },
      { dmg: 44, range: 13, rate: 0.7, splash: 3.6 },
      { dmg: 61.1, range: 13, rate: 0.7, splash: 3.6 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Meteor Rain',
        desc: 'A wider rain of bolts.',
        cost: 370,
        stats: { dmg: 64.5, range: 14, rate: 0.72, splash: 4.6 },
      },
      b: {
        id: 'b',
        name: 'Star Spear',
        desc: 'One much harder bolt on a tiny spot.',
        cost: 370,
        stats: { dmg: 129, range: 14, rate: 0.6, splash: 2.4 },
      },
    },
  },
  // S-505: Nova Bomb (World 8 Level 4). It loads for about six seconds, then lobs one shell that bursts over a very wide patch of road,
  // ground and air. Its damage is true damage: no coat, shell, glass or sand takes anything off it. It can not aim at a hidden creature,
  // and its blast hurts one that stands near its target. Both specialties open with the tower. The planned numbers (Power Plan, locked
  // Dec 9). The Balance Lab fights it as behavior 'ember' with true damage. Do not change without Claude.
  nova: {
    id: 'nova',
    name: 'Nova Bomb',
    shortName: 'Nova',
    desc: 'It loads slowly. Then one blast hits a very wide patch of road. Plates and shells do not make it weak. It has a middle reach, and it is costly. Its job is a swarm.',
    kind: 'tower',
    cost: 300,
    up: [200, 300],
    behavior: 'ember',
    damageType: 'true',
    levels: [
      { dmg: 193.6, range: 9, rate: 0.16, splash: 5 },
      { dmg: 278.8, range: 9, rate: 0.16, splash: 5 },
      { dmg: 387.2, range: 9, rate: 0.16, splash: 5 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Supernova',
        desc: 'A wider blast.',
        cost: 380,
        stats: { dmg: 424.1, range: 9.5, rate: 0.17, splash: 6 },
      },
      b: {
        id: 'b',
        name: 'Nova Shell',
        desc: 'A much harder hit on a tiny patch.',
        cost: 380,
        stats: { dmg: 645.4, range: 9.5, rate: 0.15, splash: 3.5 },
      },
    },
  },
  // S-526: Photon Fortress (World 8 Level 5), the last tower. Its reach is 30 (780 px): from a
  // spot near the middle of the map it covers the whole road. It loads for about eight seconds, then one wide
  // blast of light lands on its target, ground or air. Its damage is true damage: no coat or shell takes anything off it. It can not aim
  // at a hidden creature, and its blast hurts one that stands near its target. No limit on how many (Mr. Scott, Dec 28, after the balance
  // test). Both specialties open with the tower. The planned numbers (Power Plan, locked Dec 9), with Final Light's blast 5 wide (planned
  // 4 was weaker than the tower it is built on). The Balance Lab fights it as behavior 'ember' with true damage. Do not change without Claude.
  fortress: {
    id: 'fortress',
    name: 'Photon Fortress',
    shortName: 'Fortress',
    desc: 'It can reach the whole road from one spot. It takes a long time to load, and then one wide blast lands on the leader. No coat and no shell can stop it. It takes a lot of cash to build one.',
    kind: 'tower',
    cost: 360,
    up: [240, 360],
    behavior: 'ember',
    damageType: 'true',
    levels: [
      { dmg: 159, range: 30, rate: 0.12, splash: 6 },
      { dmg: 229, range: 30, rate: 0.12, splash: 6 },
      { dmg: 318, range: 30, rate: 0.12, splash: 6 },
    ],
    spec: {
      a: {
        id: 'a',
        name: 'Dawn Fortress',
        desc: 'A much wider blast, and it loads a bit faster.',
        cost: 450,
        stats: { dmg: 339.2, range: 30, rate: 0.13, splash: 8 },
      },
      b: {
        id: 'b',
        name: 'Final Light',
        desc: 'One huge blast on a tight spot. It hits the heart hard.',
        cost: 450,
        stats: { dmg: 583, range: 30, rate: 0.12, splash: 5 },
      },
    },
  },
};

// S-235 (Claude, W5-L1 brief): how long a Cryo Cannon shell slows the ground creatures in its blast. A creature with
// slow resist is slowed less and for a shorter time (the Frost Totem's rule); a frostproof creature is never slowed.
// The game engine and the Balance Lab both read this. Do not change without Claude.
export const CRYO_RULES = {
  slowSeconds: 1.0,
} as const;

// S-198 (Claude, W4-L4 brief): zap does nothing to a creature with electricResist 1 (the Jelly Drifter). A Tesla
// never aims at it and its chain never jumps to it; it picks other creatures. The game engine and the Balance Lab both
// follow this. Do not change without Claude.
export function zapCannotHurt(c: { electricResist?: number } | undefined): boolean {
  return (c?.electricResist || 0) >= 1;
}

// S-236 (Claude, W5-L1 brief; Mr. Scott, Dec 15): fireproof. Fire does nothing to a creature with fireResist 1 (the
// Magma Slug and the Ash Imp): no damage and no burn, so fire never stops its healing. Fire towers still shoot at it
// (a student sees the shot do nothing and learns to pick another tower). The game engine and the Balance Lab both
// follow this. Do not change without Claude.
// S-255 (Claude, W5-L3 brief): arrows do nothing to a creature with arrow resist 1 (the Obsidian Knight). Archers and
// Lenses still shoot it, so the student sees NO HARM and picks another tower. A Harpoon is not an arrow. The game
// engine and the Balance Lab both follow this. Do not change without Claude.
export function arrowCannotHurt(c: { arrowResist?: number } | undefined): boolean {
  return (c?.arrowResist || 0) >= 1;
}

// S-373 (Claude, W7-L1 brief; Mr. Scott, Dec 22): the stone rule. A Rail slug does nothing to a creature with railProof
// (the Vault Guardian). Rail Turrets still shoot it, so the student sees NO HARM and picks another tower. The game engine
// and the Balance Lab both follow this. Do not change without Claude.
export function railCannotHurt(c: { railProof?: boolean } | undefined): boolean {
  return Boolean(c?.railProof);
}

// S-268 (Claude, W5-L4 brief section 8): the charge. The first SHOT that hurts a creature with charges set makes it lower
// its horns and run at double speed for sprintSeconds. After the sprint it walks for restSeconds, and no hit starts a new
// sprint in that time. A stun (a creature that cannot move: Gravity freeze, Shock Trap) or a Stone Golem's hold ends the
// sprint at once and starts the rest. Damage over time (Shock Trap field, Poison Fog, Spike Pit, burn, Frost Totem) never
// starts a sprint. The game engine and the Balance Lab both follow this. Do not change without Claude.
export const CHARGE_RULES = { sprintSeconds: 2, speedMult: 2, restSeconds: 3 };

// S-420 (Claude, W7-L4 brief): the sand rule. A creature made of sand (phase) that is not solid is hurt only by light or true
// damage (Meteor, the Mega Rune Forge). Other towers do not aim at it. The game engine and the Balance Lab both read this.
// Do not change without Claude.
export function phaseStops(c: { phase?: boolean } | undefined, damageType: string | undefined, solid: boolean): boolean {
  return Boolean(c?.phase) && !solid && damageType !== 'laser' && damageType !== 'true';
}

// S-400 (Claude, W7-L3 brief): the Gamma Ray aims first at a creature whose glow has this many seconds or less left. The game
// engine and the Balance Lab both read this. Do not change without Claude.
export const GLOW_RULES = { aimAgainSeconds: 0.5 } as const;

// S-386 (Claude, W7-L2 brief; Mr. Scott, Dec 22: only a zap breaks it): the rune shell of a creature with runeShield (the
// Rune Golem). While the shell is up, every hit that is not a zap does passShare of its harm, light and blasts too. A zap
// does full harm and breaks the shell for downSeconds; each zap starts that time again. Then the shell grows back. The
// game engine and the Balance Lab both read this. Do not change without Claude.
export const RUNE_RULES = { passShare: 0.33, downSeconds: 4 } as const;

export function fireCannotHurt(c: { fireResist?: number } | undefined): boolean {
  return (c?.fireResist || 0) >= 1;
}

// S-236 (Claude, W5-L1 brief): a frost hit (the Cryo Cannon, a Blizzard Totem) stops a Magma Slug's healing for
// coolSeconds, the way acid stops every healer. The game engine and the Balance Lab both read this.
export const MAGMA_RULES = {
  coolSeconds: 2,
} as const;

// S-163 (Claude, W4-L1 brief, Mr. Scott Dec 10): the Harpoon Gun's pin. A Harpoon hit holds a flier (never a boss) in
// place for pinSeconds; the same creature can be pinned again pinCooldown seconds after the pin starts. The game
// engine and the Balance Lab both read these. Do not change without Claude.
export const HARPOON_RULES = {
  pinSeconds: 1.5,
  pinCooldown: 4,
} as const;

// S-169 (Claude, W4-L2 brief, Mr. Scott Dec 11): a laser never aims at a creature it cannot hurt (laserResist 1, the
// Mirror Crab); it picks another target. The game engine and the Balance Lab both follow this. Do not change without
// Claude.
export function laserCannotHurt(c: { laserResist?: number } | undefined): boolean {
  return (c?.laserResist || 0) >= 1;
}

// S-183 (Claude, W4-L3 brief): every healer pulses the way the Forge Weaver does. Every 3.4 seconds (the first pulse
// 2.4 seconds after it appears) it heals the 3 most hurt creatures within 2.9 of it by 14% of their health (at least
// 8) and shields them for 3 seconds. The game engine and the Balance Lab both use these numbers. Do not change without
// Claude.
export const HEALER_RULES = {
  firstPulse: 2.4,
  every: 3.4,
  range: 2.9,
  count: 3,
  healShare: 0.14,
  minHeal: 8,
  shieldSeconds: 3.0,
} as const;
export function isHealer(type: string, c: { healer?: number } | undefined): boolean {
  return type === 'weaver' || Boolean(c?.healer);
}

// S-152B (Claude, W3-L6 brief): the Frost Witch's ward and the Frostfang Wyrm's three rules. The game engine and
// the Balance Lab both read these, so they agree. Do not change without Claude.
export const FROSTFANG_RULES = {
  /** Frost Ward: every wardEvery seconds a Frost Witch wards up to wardCount creatures within wardRange (the boss first, then the toughest). */
  wardEvery: 4,
  wardRange: 3.0,
  wardCount: 3,
  /** The ward lasts wardSeconds and adds wardArmor (armor still tops out at 0.65). Any fire hit melts it. */
  wardSeconds: 3.5,
  wardArmor: 0.25,
  /** Frost Breath: with a tower (not a trap) within breathRange, every breathEvery seconds the Wyrm freezes the closest one for breathFreeze seconds. */
  breathRange: 4.0,
  breathEvery: 9,
  breathFreeze: 2.5,
  /** Each breath, the Wyrm swoops to the ground for swoopSeconds (ground towers can hit it). */
  swoopSeconds: 3,
  /** Torn wing: under this share of its health the Wyrm lands for good. */
  landAt: 0.75,
  /** Witch call: under each of these shares of its health it calls callCount Frost Witches (health multiplier callHp). */
  callAt: [0.67, 0.34],
  callCount: 2,
  callHp: 1.6,
} as const;

// S-204 (Claude, W4-L5 brief): the Leviathan's Deep Call. Under each of these shares of its health it calls callCount
// Eel Strikes beside it (health multiplier callHp). The game engine and the Balance Lab both read this.
// Do not change without Claude.
export const LEVIATHAN_RULES = {
  callAt: [0.66, 0.33],
  callCount: 3,
  callHp: 1,
} as const;

// S-279 (Claude, W5-L5 brief; Mr. Scott, Dec 17): the Ashfall Titan's Eruption. Under each of these shares of its health
// it slams the ground: callCount Fire Elementals climb out beside it, and every tower (not traps) within freezeRange of
// the Titan freezes for freezeSeconds. The game engine and the Balance Lab both read this. Do not change without Claude.
export const ERUPTION_RULES = {
  callAt: [0.66, 0.33],
  callCount: 2,
  callHp: 1,
  freezeRange: 3,
  freezeSeconds: 2,
} as const;

// S-362 (Claude, W6-L5 brief; Mr. Scott, Dec 21): the Skyport Overlord's Escort Call. Under each of these shares of its
// health it sends out callCount Escort Gunships beside it. The game engine and the Balance Lab both read this. Do not
// change without Claude.
export const OVERLORD_RULES = {
  callAt: [0.66, 0.33],
  callCount: 2,
  callHp: 1,
} as const;

// S-437 (Claude, W7-L5 brief; Mr. Scott, Dec 24): the Vault Keeper's Sand Form. Under each of these shares of its health it turns
// to sand for sandSeconds, once each. While it is sand it follows the Sand Wraith rule (phaseStops). The game engine and the
// Balance Lab both read this. Do not change without Claude.
export const KEEPER_RULES = {
  sandAt: [0.66, 0.33],
  sandSeconds: 3,
} as const;

// S-526 (Claude, W8-L5 brief; Mr. Scott, Dec 28): the Heart of the Rift's call. Under each of these shares of its health one Rift Champion
// steps out of each of these roads' rifts: 0 is the west rift, 1 the east rift. The game engine and the Balance Lab both read this. Do not
// change without Claude.
export const HEART_RULES = {
  callAt: [0.66, 0.33],
  callRoads: [0, 1],
  callHp: 1,
} as const;

/** S-362: towers that start on "strong" (the biggest creature). Every other tower starts on "first". Game and Lab. */
export function startTargetMode(type: string): 'strong' | 'first' {
  return type === 'rail' || type === 'orbital' ? 'strong' : 'first';
}

// S-144 reward rule (Mr. Scott, Dec 9): each new tower's first specialty opens at Level 1 of the next world.
// Where it is still locked, the specialty shows this label in place of its price and cannot be bought.
export const SPEC_OPENS_IN: Partial<Record<DefenderType, string>> = {
  flak: 'World 4',
  flame: 'World 4',
  harpoon: 'World 5',
  laser: 'World 5',
  mortar: 'World 5',
  cryo: 'World 6',
  rocket: 'World 6',
  prism: 'World 6',
  plasma: 'World 6',
  drone: 'World 7',
  arclance: 'World 8', // S-386
  gammaray: 'World 8', // S-400
  ion: 'World 8', // S-420
  phasesniper: 'World 8', // S-437
};

export function specOpensLabel(level: LevelConfig, type: DefenderType, spec: 'a' | 'b'): string | null {
  if (level.lockedSpecs?.[type] !== spec) return null;
  return `Opens in ${SPEC_OPENS_IN[type] ?? 'a later world'}`;
}

export const DEFENDER_ORDER: DefenderType[] = ['archer', 'spike', 'golem', 'frost'];
export const ALL_DEFENDER_ORDER: DefenderType[] = [
  'archer',
  'spike',
  'golem',
  'frost',
  'ember',
  'tesla',
  'rail',
  'gravity',
  'acid',
  'foam',
  'lens',
  'flak',
  'flame',
  'harpoon',
  'laser',
  'mortar',
  'fog',
  'net',
  'cryo',
  'rocket',
  'prism',
  'shocktrap',
  'plasma',
  'drone',
  'sonic',
  'radar',
  'missile',
  'orbital',
  'chrono',
  'arclance',
  'gammaray',
  'ion',
  'phasesniper',
  'photon',
  'photonspire',
  'starfall',
  'nova',
  'fortress',
];

export const CREATURES: Record<CreatureType, CreatureDef> = {
  wisp: {
    id: 'wisp',
    name: 'Rift Wisp',
    hp: 18,
    speed: 2.28,
    anchor: 1,
    shards: 1,
    hit: 5,
    size: 1.0,
  },
  bat: {
    id: 'bat',
    name: 'Rift Bat',
    hp: 30,
    speed: 2.7,
    anchor: 1,
    shards: 2,
    hit: 6,
    size: 1.0,
    flying: true,
  },
  thornback: {
    id: 'thornback',
    name: 'Thornback',
    hp: 70,
    speed: 1.27,
    anchor: 2,
    shards: 3,
    hit: 12,
    size: 1.0,
    arrowResist: 0.25,
  },
  bramble: {
    id: 'bramble',
    name: 'Bramble Stalker',
    hp: 115,
    speed: 1.57,
    anchor: 3,
    shards: 4,
    hit: 16,
    size: 1.1,
    slowResist: 0.45,
  },
  splitter: {
    id: 'splitter',
    name: 'Rift Splitter',
    hp: 140,
    speed: 1.17,
    anchor: 2,
    shards: 5,
    hit: 14,
    size: 1.15,
    electricResist: 0.5,
    splitsInto: { type: 'wisp', count: 2 },
  },
  brute: {
    id: 'brute',
    name: 'Ironbark Brute',
    hp: 265,
    speed: 0.97,
    anchor: 4,
    shards: 10,
    hit: 21,
    size: 1.28,
    armor: 0.3,
    gravityResist: 0.85,
  },
  thornking: {
    id: 'thornking',
    name: 'The Thornking',
    hp: 820,
    speed: 0.75,
    anchor: 8,
    shards: 40,
    hit: 33,
    size: 1.5,
    isBoss: true,
    armor: 0.3,
    slowResist: 0.55,
    gravityResist: 0.9,
  },
  cinderimp: {
    id: 'cinderimp',
    name: 'Cinder Imp',
    hp: 46,
    speed: 2.77,
    anchor: 1,
    shards: 2,
    hit: 8,
    size: 0.96,
    slowResist: 0.5,
  },
  shieldbearer: {
    id: 'shieldbearer',
    name: 'Shieldbearer',
    hp: 175,
    speed: 1.04,
    anchor: 3,
    shards: 7,
    hit: 18,
    size: 1.18,
    armor: 0.5,
    arrowResist: 0.45,
    gravityResist: 0.5,
  },
  shrieker: {
    id: 'shrieker',
    name: 'Rift Shrieker',
    hp: 112,
    speed: 1.57,
    anchor: 2,
    shards: 6,
    hit: 12,
    size: 1.05,
    flying: true,
    armor: 0.4,
    gravityResist: 0.7,
  },
  weaver: {
    id: 'weaver',
    name: 'Forge Weaver',
    hp: 165,
    speed: 1.19,
    anchor: 3,
    shards: 8,
    hit: 14,
    size: 1.15,
    armor: 0.2,
    fireResist: 0.6,
    electricResist: 0.45,
  },
  ironwarden: {
    id: 'ironwarden',
    name: 'The Iron Warden',
    hp: 1280,
    speed: 0.65,
    anchor: 10,
    shards: 65,
    hit: 44,
    size: 1.65,
    isBoss: true,
    armor: 0.5,
    slowResist: 0.65,
    gravityResist: 0.95,
    fireResist: 0.5,
  },
  galewraith: {
    id: 'galewraith',
    name: 'Gale Wraith',
    hp: 165,
    speed: 1.57,
    anchor: 2,
    shards: 8,
    hit: 14,
    size: 1.08,
    armor: 0.15,
    arrowResist: 0.25,
    electricResist: 0.5,
    gravityResist: 0.9,
  },
  cragtroll: {
    id: 'cragtroll',
    name: 'Crag Troll',
    hp: 210,
    speed: 1.0,
    anchor: 3,
    shards: 6,
    hit: 16,
    size: 1.22,
    armor: 0.15,
    slowResist: 0.2,
    regen: 0.06,
  },
  shellback: {
    id: 'shellback',
    name: 'Granite Shellback',
    hp: 240,
    speed: 0.85,
    anchor: 3,
    shards: 7,
    hit: 18,
    size: 1.2,
    armor: 0.6,
    fireResist: 0.4,
    electricResist: 0.3,
    slowResist: 0.3,
    gravityResist: 0.6,
  },
  rimehound: {
    id: 'rimehound',
    name: 'Rime Hound',
    hp: 80,
    speed: 2.4,
    anchor: 1,
    shards: 3,
    hit: 8,
    size: 0.9,
    frostproof: true,
  },
  wyvern: {
    id: 'wyvern',
    name: 'Spire Wyvern',
    hp: 150,
    speed: 1.35,
    anchor: 2,
    shards: 6,
    hit: 14,
    size: 1.15,
    flying: true,
    armor: 0.3,
    gravityResist: 0.6,
  },
  miststalker: {
    id: 'miststalker',
    name: 'Mist Stalker',
    hp: 120,
    speed: 1.5,
    anchor: 2,
    shards: 5,
    hit: 10,
    size: 1.0,
    camo: true,
  },
  avalancheram: {
    id: 'avalancheram',
    name: 'Avalanche Ram',
    hp: 230,
    speed: 1.9,
    anchor: 3,
    shards: 7,
    hit: 18,
    size: 1.0,
    armor: 0.45,
    slowResist: 0.5,
    gravityResist: 0.8,
  },
  // S-144: The Silver Crown fliers. Numbers from the Balance Lab's planned data (locked Dec 9).
  stormhawk: {
    id: 'stormhawk',
    name: 'Storm Hawk',
    hp: 55,
    speed: 2.8,
    anchor: 1,
    shards: 2,
    hit: 10,
    size: 1.0,
    flying: true,
  },
  icegargoyle: {
    id: 'icegargoyle',
    name: 'Ice Gargoyle',
    hp: 260,
    speed: 1.1,
    anchor: 3,
    shards: 8,
    hit: 18,
    size: 1.2,
    flying: true,
    armor: 0.4,
  },
  // S-152B: Stormspire Keep. Frost Witch from the planned data. The Wyrm's health is 1,400 (planned 2,200): see
  // docs/BRIEF-W3-L6.md section 3 in jimmaoscott-lang/rift-runners. Do not change without Claude.
  frostwitch: {
    id: 'frostwitch',
    name: 'Frost Witch',
    hp: 180,
    speed: 1.1,
    anchor: 3,
    shards: 8,
    hit: 18,
    size: 1.0,
    slowResist: 0.4,
    frostWard: true,
  },
  frostwyrm: {
    id: 'frostwyrm',
    name: 'The Frostfang Wyrm',
    hp: 1400,
    speed: 0.6,
    anchor: 12,
    shards: 80,
    hit: 18,
    size: 1.6,
    flying: true,
    isBoss: true,
    slowResist: 0.6,
    gravityResist: 0.95,
    armor: 0.4,
  },
  // S-163: World 4 creatures, the planned numbers (Power Plan, locked Dec 9). Do not change without Claude.
  reefcrab: {
    id: 'reefcrab',
    name: 'Reef Crab',
    hp: 300,
    speed: 0.95,
    anchor: 3,
    shards: 7,
    hit: 18,
    size: 1.2,
    armor: 0.5,
    fireResist: 0.3,
  },
  gullswarm: {
    id: 'gullswarm',
    name: 'Gull Swarm',
    hp: 40,
    speed: 2.6,
    anchor: 1,
    shards: 1,
    hit: 10,
    size: 1.0,
    flying: true,
  },
  // S-169: World 4 Level 2 creatures, the planned numbers (Power Plan, locked Dec 9). Do not change without Claude.
  mirrorcrab: {
    id: 'mirrorcrab',
    name: 'Mirror Crab',
    hp: 280,
    speed: 1.0,
    anchor: 3,
    shards: 7,
    hit: 18,
    size: 1.2,
    armor: 0.35,
    laserResist: 1.0,
  },
  deeplurker: {
    id: 'deeplurker',
    name: 'Deep Lurker',
    hp: 1100,
    speed: 0.55,
    anchor: 6,
    shards: 20,
    hit: 18,
    size: 1.2,
    slowResist: 0.4,
    gravityResist: 0.8,
    armor: 0.2,
  },
  // S-183: World 4 Level 3 creatures, the planned numbers (Power Plan, locked Dec 9). Do not change without Claude.
  // The Siren heals like the Forge Weaver (HEALER_RULES). The Tide Runner is fast; frost slows it only half as much.
  siren: {
    id: 'siren',
    name: 'Siren',
    hp: 170,
    speed: 1.2,
    anchor: 2,
    shards: 6,
    hit: 18,
    size: 1.0,
    healer: 1,
  },
  tiderunner: {
    id: 'tiderunner',
    name: 'Tide Runner',
    hp: 100,
    speed: 2.6,
    anchor: 1,
    shards: 3,
    hit: 10,
    size: 1.0,
    slowResist: 0.5,
  },
  // S-198: World 4 Level 4 creatures, the planned numbers (Power Plan, locked Dec 9). Do not change without Claude.
  // The Barnacle Brute has a thick shell and regrows 5% of its health a second (fire, acid and Poison Fog stop it).
  // The Jelly Drifter flies, and zap does nothing to it (zapCannotHurt).
  barnaclebrute: {
    id: 'barnaclebrute',
    name: 'Barnacle Brute',
    hp: 360,
    speed: 0.85,
    anchor: 4,
    shards: 10,
    hit: 18,
    size: 1.2,
    armor: 0.5,
    regen: 0.05,
  },
  jellydrifter: {
    id: 'jellydrifter',
    name: 'Jelly Drifter',
    hp: 140,
    speed: 1.3,
    anchor: 2,
    shards: 4,
    hit: 10,
    size: 1.0,
    flying: true,
    electricResist: 1,
  },
  // S-204: World 4 Level 5 creatures. Planned numbers (Power Plan), with the W4-L5 brief's changes: the Leviathan's health is
  // 1,600 (plan 3,200). The Eel Strike is new (Mr. Scott, Dec 12). Do not change without Claude.
  eelstrike: {
    id: 'eelstrike',
    name: 'Eel Strike',
    hp: 150,
    speed: 2.2,
    anchor: 2,
    shards: 5,
    hit: 10,
    size: 1.0,
    slowResist: 0.3,
    leapsTraps: true,
  },
  piratewraith: {
    id: 'piratewraith',
    name: 'Pirate Wraith',
    hp: 190,
    speed: 1.6,
    anchor: 2,
    shards: 6,
    hit: 18,
    size: 1.0,
    flying: true,
    arrowResist: 0.4,
    camo: true,
    camoEasyVisible: true,
  },
  leviathan: {
    id: 'leviathan',
    name: 'The Leviathan',
    hp: 1600,
    speed: 0.5,
    anchor: 14,
    shards: 90,
    hit: 18,
    size: 1.6,
    isBoss: true,
    armor: 0.5,
    fireResist: 0.3,
    slowResist: 0.6,
    gravityResist: 0.95,
    noHold: true,
  },
  // S-236: World 5 Level 1 creatures, the planned numbers (Power Plan, locked Dec 9). Do not change without Claude.
  // Both are fireproof (fireResist 1: fire does nothing, fireCannotHurt). The Magma Slug heals 5% of its health a
  // second; acid, the Poison Fog or a frost hit stop the healing (frost for MAGMA_RULES.coolSeconds).
  // The Ash Imp flies and comes in flocks.
  magmaslug: {
    id: 'magmaslug',
    name: 'Magma Slug',
    hp: 380,
    speed: 0.8,
    anchor: 3,
    shards: 9,
    hit: 18,
    size: 1.2,
    fireResist: 1,
    regen: 0.05,
    frostStopsRegen: true,
  },
  ashimp: {
    id: 'ashimp',
    name: 'Ash Imp',
    hp: 70,
    speed: 2.7,
    anchor: 1,
    shards: 2,
    hit: 10,
    size: 1.0,
    flying: true,
    fireResist: 1,
  },
  // S-248: World 5 Level 2 creatures, the planned numbers (Power Plan, locked Dec 9; the Spark Mite's name is Mr.
  // Scott's, Dec 15; its id stays cinderswarm). Do not change without Claude. The Lava Drake flies, has thick plates
  // (armor) and resists fire (fire does 40%). The Spark Mite is small, quick, fireproof and comes by the dozen.
  lavadrake: {
    id: 'lavadrake',
    name: 'Lava Drake',
    hp: 320,
    speed: 1.3,
    anchor: 3,
    shards: 9,
    hit: 18,
    size: 1.2,
    flying: true,
    armor: 0.45,
    fireResist: 0.6,
  },
  cinderswarm: {
    id: 'cinderswarm',
    name: 'Spark Mite',
    hp: 60,
    speed: 2.2,
    anchor: 1,
    shards: 1,
    hit: 10,
    size: 1.0,
    fireResist: 1,
  },
  // S-255: World 5 Level 3 creatures, the planned numbers (Power Plan, locked Dec 9; the name Smoke Shade is Mr.
  // Scott's, Dec 16; its id stays smokephantom). Do not change without Claude. The Obsidian Knight wears black glass:
  // arrows do nothing and its shield halves most hits. The Smoke Shade is camo (only a Lens lets towers aim at it),
  // plainly visible on Easy.
  obsidianknight: {
    id: 'obsidianknight',
    name: 'Obsidian Knight',
    hp: 420,
    speed: 0.95,
    anchor: 4,
    shards: 10,
    hit: 18,
    size: 1.2,
    armor: 0.3,
    arrowResist: 1,
    shielded: true,
  },
  smokephantom: {
    id: 'smokephantom',
    name: 'Smoke Shade',
    hp: 170,
    speed: 1.6,
    anchor: 2,
    shards: 5,
    hit: 18,
    size: 1.0,
    fireResist: 0.5,
    camo: true,
    camoEasyVisible: true,
  },
  // S-268: World 5 Level 4 creatures, the planned numbers (Power Plan, locked Dec 9). Do not change without Claude. The Rock
  // Charger is armored rock that sprints when shot (CHARGE_RULES); frost, cryo and net slows work at half strength. The
  // Ember Hound comes in fast packs and takes little from fire.
  rockcharger: {
    id: 'rockcharger',
    name: 'Rock Charger',
    hp: 340,
    speed: 2.0,
    anchor: 3,
    shards: 8,
    hit: 18,
    size: 1.2,
    armor: 0.45,
    slowResist: 0.5,
    charges: true,
  },
  emberhound: {
    id: 'emberhound',
    name: 'Ember Hound',
    hp: 110,
    speed: 2.4,
    anchor: 1,
    shards: 3,
    hit: 10,
    size: 1.0,
    fireResist: 0.6,
    // S-284 (Mr. Scott's idea, Dec 18): the pack leaps every road trap (Spike Pit, Poison Fog, Shock Trap) and a Stone
    // Golem cannot hold it, so no trap holds a road alone. Do not change without Claude.
    leapsTraps: true,
    leapsFog: true,
  },
  // S-279: World 5 Level 5 creatures, the planned numbers (Power Plan, locked Dec 9). The Fire Elemental is fireproof
  // and takes double from frost. The Ashfall Titan is the World 5 boss: a Golem cannot hold it, and it has the
  // Eruption (ERUPTION_RULES). Do not change without Claude.
  fireelemental: {
    id: 'fireelemental',
    name: 'Fire Elemental',
    hp: 260,
    speed: 1.3,
    anchor: 3,
    shards: 7,
    hit: 18,
    size: 1.2,
    fireResist: 1,
    frostWeak: 2.0,
  },
  ashtitan: {
    id: 'ashtitan',
    name: 'The Ashfall Titan',
    hp: 4600,
    speed: 0.45,
    anchor: 16,
    shards: 110,
    hit: 18,
    size: 1.6,
    isBoss: true,
    slowResist: 0.6,
    gravityResist: 0.95,
    armor: 0.55,
    fireResist: 0.5,
    noHold: true,
  },
  // S-290: World 6 Level 1 creatures, the planned numbers (Power Plan, locked Dec 9). The Sky Glider flies fast. The
  // Hover Bot floats just above the road (a ground creature: traps and ground towers hit it) and has a shell that
  // halves every hit except zaps, beams of light and blasts (the S-255 shield rule). Do not change without Claude.
  skyglider: {
    id: 'skyglider',
    name: 'Sky Glider',
    hp: 160,
    speed: 2.2,
    anchor: 2,
    shards: 4,
    hit: 18,
    size: 1.0,
    flying: true,
  },
  hoverbot: {
    id: 'hoverbot',
    name: 'Hover Bot',
    hp: 300,
    speed: 1.3,
    anchor: 3,
    shards: 7,
    hit: 18,
    size: 1.2,
    shielded: true,
  },
  // S-306: World 6 Level 2 creatures, the planned numbers (Power Plan, locked Dec 9). The Jet Trooper flies fast with a
  // metal coat (25% off every hit). The Riot Mech is slow, with a metal coat (40% off) and the Hover Bot's shell (halves
  // every hit except zaps, beams of light and blasts). Do not change without Claude.
  jettrooper: {
    id: 'jettrooper',
    name: 'Jet Trooper',
    hp: 200,
    speed: 2.0,
    anchor: 2,
    shards: 5,
    hit: 18,
    size: 1.0,
    flying: true,
    armor: 0.25,
  },
  riotmech: {
    id: 'riotmech',
    name: 'Riot Mech',
    hp: 520,
    speed: 0.9,
    anchor: 4,
    shards: 12,
    hit: 18,
    size: 1.2,
    armor: 0.4,
    shielded: true,
  },
  // S-316: World 6 Level 3 creatures, the planned numbers (Power Plan, locked Dec 9). The Cloud Ray flies and is hidden
  // (camo): towers can aim at it only inside a Radar Tower's or a Sentinel Lens's ring. It is plainly visible on Easy
  // (Mr. Scott, Dec 20), as the Pirate Wraith and the Smoke Phantom. The Storm Mech has a metal coat (35% off every hit)
  // and a zap does nothing to it (zapCannotHurt). Do not change without Claude.
  cloudray: {
    id: 'cloudray',
    name: 'Cloud Ray',
    hp: 240,
    speed: 1.5,
    anchor: 2,
    shards: 6,
    hit: 18,
    size: 1.0,
    flying: true,
    camo: true,
    camoEasyVisible: true,
  },
  stormmech: {
    id: 'stormmech',
    name: 'Storm Mech',
    hp: 480,
    speed: 1.0,
    anchor: 4,
    shards: 11,
    hit: 18,
    size: 1.2,
    armor: 0.35,
    electricResist: 1,
  },
  // S-330: World 6 Level 4 creatures, the planned numbers (Power Plan, locked Dec 9). The Airship flies, is slow and
  // has a metal coat (30% off every hit); when it is shot down, 3 Jet Troopers drop out where it was (the split rule).
  // The Hornet Drone (planned id gundrone; Mr. Scott named it Dec 20) flies fast and jams the closest tower beside the
  // road for 2 seconds every 6 (jam; Mr. Scott said yes Dec 20). Do not change without Claude.
  airship: {
    id: 'airship',
    name: 'Airship',
    hp: 1300,
    speed: 0.6,
    anchor: 6,
    shards: 25,
    hit: 18,
    size: 1.2,
    flying: true,
    armor: 0.3,
    splitsInto: { type: 'jettrooper', count: 3 },
  },
  gundrone: {
    id: 'gundrone',
    name: 'Hornet Drone',
    hp: 220,
    speed: 1.6,
    anchor: 2,
    shards: 6,
    hit: 18,
    size: 1.0,
    flying: true,
    jam: { range: 3.5, every: 6, seconds: 2 },
  },
  // S-362: World 6 Level 5 creatures. The Escort Gunship flies and has a metal coat (40% off every hit), the planned
  // numbers (Power Plan, locked Dec 9). The Skyport Overlord is the World 6 boss: a metal coat, a shell (shielded, the
  // S-255 rule) and Escort Call (OVERLORD_RULES); no Golem or net can hold it. Health 3,600 from the smart plans (planned
  // 6,200; Mr. Scott said yes Dec 21). Do not change without Claude.
  gunship: {
    id: 'gunship',
    name: 'Escort Gunship',
    hp: 600,
    speed: 1.0,
    anchor: 4,
    shards: 14,
    hit: 18,
    size: 1.2,
    flying: true,
    armor: 0.4,
  },
  overlord: {
    id: 'overlord',
    name: 'The Skyport Overlord',
    hp: 3600,
    speed: 0.45,
    anchor: 18,
    shards: 130,
    hit: 18,
    size: 1.6,
    isBoss: true,
    slowResist: 0.6,
    gravityResist: 0.95,
    armor: 0.4,
    shielded: true,
    noHold: true,
  },
  // S-373: World 7 Level 1 creatures, the planned numbers (Power Plan, locked Dec 9). The Vault Guardian is stone: arrows
  // and Rail slugs do nothing to it, and it shrugs off 60% of plain damage. Do not change without Claude.
  vaultguardian: {
    id: 'vaultguardian',
    name: 'Vault Guardian',
    hp: 620,
    speed: 0.9,
    anchor: 4,
    shards: 13,
    hit: 18,
    size: 1.2,
    armor: 0.3,
    arrowResist: 1,
    railProof: true,
    physResist: 0.6,
  },
  tombswarm: {
    id: 'tombswarm',
    name: 'Tomb Swarm',
    hp: 80,
    speed: 2.2,
    anchor: 1,
    shards: 1,
    hit: 10,
    size: 1.0,
  },
  // S-386: World 7 Level 2 creatures, the planned numbers (Power Plan, locked Dec 9). The Rune Golem has a rune shell
  // (RUNE_RULES) in place of the planned plain shield. The Glyph Wisp walks the road and is hidden (camo); it is plainly
  // visible on Easy, as every hidden creature is (Mr. Scott, Dec 20). Do not change without Claude.
  runegolem: {
    id: 'runegolem',
    name: 'Rune Golem',
    hp: 700,
    speed: 0.8,
    anchor: 5,
    shards: 15,
    hit: 18,
    size: 1.2,
    armor: 0.3,
    runeShield: true,
  },
  glyphwisp: {
    id: 'glyphwisp',
    name: 'Glyph Wisp',
    hp: 140,
    speed: 2.6,
    anchor: 1,
    shards: 3,
    hit: 10,
    size: 1.0,
    camo: true,
    camoEasyVisible: true,
  },
  // S-400: World 7 Level 3 creatures, the planned numbers (Power Plan, locked Dec 9). The Gilded Beetle's coat of gold is
  // plain armor, the most the game allows. The Crystal Spider is glass: light does nothing to it, and it splits into three
  // Tomb Swarm. Do not change without Claude.
  gildedbeetle: {
    id: 'gildedbeetle',
    name: 'Gilded Beetle',
    hp: 560,
    speed: 0.9,
    anchor: 4,
    shards: 12,
    hit: 18,
    size: 1.2,
    armor: 0.65,
  },
  crystalspider: {
    id: 'crystalspider',
    name: 'Crystal Spider',
    hp: 260,
    speed: 1.6,
    anchor: 2,
    shards: 6,
    hit: 18,
    size: 1.2,
    laserResist: 1.0,
    splitsInto: { type: 'tombswarm', count: 3 },
  },
  // S-420: World 7 Level 4 creatures, the planned numbers (Power Plan, locked Dec 9). The Sand Wraith is sand (phase): only light
  // or true damage hurts it until an Ion Beam makes it solid. The Shadow Twin is hidden outside a ring of light (plain to see on
  // Easy) and splits into two Glyph Wisps. Do not change without Claude.
  sandwraith: {
    id: 'sandwraith',
    name: 'Sand Wraith',
    hp: 300,
    speed: 1.4,
    anchor: 3,
    shards: 8,
    hit: 18,
    size: 1.2,
    phase: true,
  },
  shadowtwin: {
    id: 'shadowtwin',
    name: 'Shadow Twin',
    hp: 280,
    speed: 1.5,
    anchor: 2,
    shards: 7,
    hit: 18,
    size: 1.2,
    camo: true,
    camoEasyVisible: true,
    splitsInto: { type: 'glyphwisp', count: 2 },
  },  // S-437: World 7 Level 5 creatures. The Vault Drake is a flier made of sand (phase). Health 300 (planned 420, the Rule 3 fix).
  // The Vault Keeper is the World 7 boss: a thick coat, a shell (shielded, the S-255 rule) and Sand Form (KEEPER_RULES); no Golem
  // or net can hold it. Health 4,400 from the smart plans (planned 8,200; Mr. Scott said yes Dec 24). Do not change without Claude.
  vaultdrake: {
    id: 'vaultdrake',
    name: 'Vault Drake',
    hp: 300,
    speed: 1.3,
    anchor: 3,
    shards: 10,
    hit: 18,
    size: 1.2,
    flying: true,
    phase: true,
  },
  vaultkeeper: {
    id: 'vaultkeeper',
    name: 'The Vault Keeper',
    hp: 4400,
    speed: 0.42,
    anchor: 20,
    shards: 150,
    hit: 18,
    size: 1.6,
    isBoss: true,
    slowResist: 0.65,
    gravityResist: 0.95,
    armor: 0.55,
    shielded: true,
    noHold: true,
  },
  // S-452: World 8 Level 1 creatures, the planned numbers (Power Plan, locked Dec 9). The Rift Wraith follows the Sand Wraith rule
  // (phase): only light or true damage hurts it until an Ion Beam makes it solid. The Void Hulk is slow and thickly plated, and a
  // slow does half as much to it. Do not change without Claude.
  riftwraith: {
    id: 'riftwraith',
    name: 'Rift Wraith',
    hp: 420,
    speed: 1.4,
    anchor: 3,
    shards: 9,
    hit: 18,
    size: 1.2,
    phase: true,
  },
  voidhulk: {
    id: 'voidhulk',
    name: 'Void Hulk',
    hp: 1500,
    speed: 0.6,
    anchor: 6,
    shards: 26,
    hit: 18,
    size: 1.2,
    slowResist: 0.5,
    armor: 0.55,
  },
  // S-469: World 8 Level 2 creatures, the planned numbers (Power Plan, locked Dec 9). A zap does nothing to a Null Swarm (the Jelly
  // Drifter rule). A beam does nothing to a Mirror Knight (the Mirror Crab rule); it wears plates and a shield (the Obsidian Knight
  // rule). Do not change without Claude.
  nullswarm: {
    id: 'nullswarm',
    name: 'Null Swarm',
    hp: 120,
    speed: 2.3,
    anchor: 1,
    shards: 2,
    hit: 10,
    size: 1.0,
    electricResist: 1,
  },
  mirrorknight: {
    id: 'mirrorknight',
    name: 'Mirror Knight',
    hp: 700,
    speed: 0.9,
    anchor: 4,
    shards: 14,
    hit: 18,
    size: 1.2,
    armor: 0.4,
    laserResist: 1,
    shielded: true,
  },
  // S-483: World 8 Level 3 creatures, the planned numbers (Power Plan, locked Dec 9). When a Rift Hydra falls, three Null Swarm come out
  // where it was (the Airship rule). The Shade Lord is hidden until a Radar Tower or a Sentinel Lens shows it (the Phase Sniper sees it
  // alone), wears a shield (the Obsidian Knight rule) and is plainly visible on Easy. Do not change without Claude.
  rifthydra: {
    id: 'rifthydra',
    name: 'Rift Hydra',
    hp: 900,
    speed: 0.9,
    anchor: 4,
    shards: 18,
    hit: 18,
    size: 1.2,
    splitsInto: { type: 'nullswarm', count: 3 },
  },
  shadelord: {
    id: 'shadelord',
    name: 'Shade Lord',
    hp: 600,
    speed: 1.2,
    anchor: 4,
    shards: 14,
    hit: 18,
    size: 1.2,
    camo: true,
    camoEasyVisible: true,
    shielded: true,
  },
  // S-505: World 8 Level 4 creatures. The planned health, speed and pay (Power Plan, locked Dec 9). The Gloom Moth (planned id riftleech;
  // Mr. Scott named it Dec 27) crawls on the ground in swarms and jams the closest tower with the Hornet Drone's rule and its own
  // numbers: within 4.5, every 4 seconds, for 2 seconds; never a road trap or a Golem. The Prism Drake flies, has a coat (30% off every
  // hit), and a laser does nothing to it and never aims at it. Do not change without Claude.
  gloommoth: {
    id: 'gloommoth',
    name: 'Gloom Moth',
    hp: 380,
    speed: 1.4,
    anchor: 2,
    shards: 9,
    hit: 18,
    size: 1.2,
    jam: { range: 4.5, every: 4, seconds: 2 },
  },
  prismdrake: {
    id: 'prismdrake',
    name: 'Prism Drake',
    hp: 560,
    speed: 1.3,
    anchor: 3,
    shards: 12,
    hit: 18,
    size: 1.2,
    flying: true,
    armor: 0.3,
    laserResist: 1,
  },
  // S-526: World 8 Level 5 creatures. The Rift Champion walks in a thick coat (45% off every hit) and a shell (shielded, the S-255 rule),
  // the planned numbers (Power Plan, locked Dec 9). The Heart of the Rift is the last boss: a coat, a shell and the call (HEART_RULES); no
  // Golem or net can hold it. Health 6,000 from the smart plans (planned 12,000). Do not change without Claude.
  riftchampion: {
    id: 'riftchampion',
    name: 'Rift Champion',
    hp: 900,
    speed: 1.1,
    anchor: 5,
    shards: 18,
    hit: 18,
    size: 1.2,
    armor: 0.45,
    shielded: true,
  },
  heartrift: {
    id: 'heartrift',
    name: 'The Heart of the Rift',
    hp: 6000,
    speed: 0.38,
    anchor: 25,
    shards: 200,
    hit: 18,
    size: 1.6,
    isBoss: true,
    slowResist: 0.7,
    gravityResist: 0.95,
    armor: 0.5,
    shielded: true,
    noHold: true,
  },
};

export const HERO_POWERS: Record<HeroPowerId, HeroPowerDef> = {
  rally: {
    id: 'rally',
    name: 'Rally',
    desc: 'Your defenders fire faster for a short time.',
    charge: 15,
    haste: 1.25,
    time: 5,
  },
  meteor: {
    id: 'meteor',
    name: 'Meteor',
    desc: 'Drops a meteor on the biggest group of creatures.',
    charge: 20,
    dmg: 55,
    radius: 3.5,
  },
  freeze: {
    id: 'freeze',
    name: 'Time Freeze',
    desc: 'Freezes every creature and stops the rift for a few seconds.',
    charge: 25,
    time: 2.5,
  },
};

export const HERO_POWER_ORDER: HeroPowerId[] = ['rally', 'meteor', 'freeze'];

export const SPEECH_SCORE_CONFIG = {
  vowelMin: 52,
  vowelClearMiss: 60,
  consonantAvgMin: 35,
  consonantEachMin: 8,
  wordMin: 40,
  maxListenMs: 4200,
  endSilenceMs: 650,
  checkTimeoutMs: 5000,
};

export type WardenVoiceId = 'Leda' | 'Aoede' | 'Kore' | 'Zephyr' | 'Charon' | 'Orus';

export interface WardenVoiceOption {
  id: WardenVoiceId;
  label: string;
  role: string;
  vibe: string;
}

export const WARDEN_VOICES: WardenVoiceOption[] = [
  {
    id: 'Leda',
    label: 'Leda (Default)',
    role: 'Female',
    vibe: 'Warm, steady field mentor',
  },
  {
    id: 'Aoede',
    label: 'Aoede',
    role: 'Female',
    vibe: 'Crisp, clear tactical guide',
  },
  {
    id: 'Kore',
    label: 'Kore',
    role: 'Female',
    vibe: 'Direct, grounded commander',
  },
  {
    id: 'Zephyr',
    label: 'Zephyr',
    role: 'Female',
    vibe: 'Bright, energetic scout',
  },
  {
    id: 'Charon',
    label: 'Charon',
    role: 'Male',
    vibe: 'Calm, deep veteran guardian',
  },
  {
    id: 'Orus',
    label: 'Orus',
    role: 'Male',
    vibe: 'Firm, resolute squad captain',
  },
];

export const WARDEN_SAMPLE_LINE =
  'Runner, we have a breach at Thornwood Edge. Your Archer Towers, Frost Totems, Spike Pits, and Stone Golems are ready to deploy.';

export const CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'World 1, Level 1: Thornwood Edge',
    subtitle: 'Opening Cutscene',
    beats: [
      {
        id: 'l01-open-v2-1',
        image: '/src/assets/images/cutscene_opening_rift_1795457393659.jpg',
        motion: 'zoom',
        durationMs: 9500,
        speaker: 'The Rift Warden',
        voiceText:
          'Runner, we have a breach at Thornwood Edge. Rift Wisps and Thornbacks are pouring down the trail toward our Anchor. Read words in the Rune Forge to power our crystals.',
        captions: [
          'Breach at Thornwood Edge. Rift Wisps and Thornbacks are pushing down the trail.',
          'Read words in the Rune Forge to charge our crystals.',
        ],
        accent: 'violet',
        voiceStyle:
          'Calm, urgent veteran guardian briefing a capable teenage recruit. Clear, natural pacing.',
      },
      {
        id: 'l01-open-v2-2',
        image: '/src/assets/images/cutscene_opening_warden_1795457392314.jpg',
        motion: 'pan',
        durationMs: 11000,
        speaker: 'The Rift Warden',
        voiceText:
          'You have four defenses ready to deploy. Place Archer Towers and Frost Totems on any open ground beside the trail. Drop Spike Pits and Stone Golems anywhere along the dirt path to hold the line.',
        captions: [
          'Four defenses ready: place Archer Towers and Frost Totems on any open ground beside the trail.',
          'Drop Spike Pits and Stone Golems anywhere along the dirt path to hold the line.',
        ],
        accent: 'cyan',
        voiceStyle:
          'Steady, confident tactical mentor explaining starting defenses with crisp clarity.',
      },
      {
        id: 'l01-open-v2-3',
        image: '/src/assets/images/cutscene_opening_warden_1795457392314.jpg',
        motion: 'lift',
        durationMs: 10500,
        speaker: 'The Rift Warden',
        voiceText:
          'Fill both Rift Locks on the left with clean short a and short i reads to unlock the final wave. When your top bar powers charge, fire Rally, Meteor, or Freeze. Ready, Runner? Let us hold the edge.',
        captions: [
          'Fill both Rift Locks on the left with clean short a and short i reads.',
          'Fire Rally, Meteor, and Freeze on the top bar when charged. Ready, Runner?',
        ],
        accent: 'cyan',
        voiceStyle:
          'Resolute, encouraging guardian rallying her partner right before battle.',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Thornwood Edge: Rift Sealed',
    subtitle: 'Victory Cutscene',
    beats: [
      {
        id: 'l01-vic-v2-1',
        image: '/src/assets/images/cutscene_victory_seal_1795457393110.jpg',
        motion: 'lift',
        durationMs: 10000,
        speaker: 'The Rift Warden',
        voiceText:
          'First rift sealed. Solid work, Runner. Holding this border unlocked heavy firepower for your armory: the Ember Cannon is now yours, and the road to Bramble Crossing is open.',
        captions: [
          'First rift sealed! Solid work, Runner.',
          'Unlocked: Ember Cannon added to your armory. Bramble Crossing is open.',
        ],
        accent: 'cyan',
        voiceStyle:
          'Relieved, quietly proud veteran guardian congratulating her recruit after sealing the rift.',
      },
      {
        id: 'l01-vic-v2-2',
        image: '/src/assets/images/cutscene_victory_thornking_1795457393719.jpg',
        motion: 'zoom',
        durationMs: 9500,
        speaker: 'The Rift Warden',
        voiceText:
          'Those were only scouts at the treeline. Something much larger is waking up deeper in the woods. Catch your breath. We push into Bramble Crossing next.',
        captions: [
          'Those were only scouts. Something bigger is waking deeper in the woods.',
          'Level Clear. Bramble Crossing awaits.',
        ],
        accent: 'crimson',
        voiceStyle:
          'Low, serious, watchful guardian looking deeper into the forest as a larger threat stirs.',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Anchor Fell',
    subtitle: 'Defeat Cutscene',
    beats: [
      {
        id: 'l01-def-v2-1',
        image: '/src/assets/images/cutscene_defeat_breach_1795457392970.jpg',
        motion: 'zoom',
        durationMs: 10000,
        speaker: 'The Rift Warden',
        voiceText:
          'The Anchor took too many hits, and the rift pushed through. Shake it off, Runner. Every word you forged already counts on your locks. Let us reset the line and try again.',
        captions: [
          'The Anchor fell, and the rift pushed through.',
          'Every clean word you forged still counts. Reset the line and try again.',
        ],
        accent: 'violet',
        voiceStyle:
          'Winded but determined guardian rallying her recruit with zero blame and steady confidence.',
      },
    ],
  },
};

export const LEVEL2_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'World 1, Level 2: Bramble Crossing',
    subtitle: 'Opening Cutscene',
    beats: [
      {
        id: 'l02-open-v1-1',
        image: '/src/assets/images/cutscene_w1_l2_opening_1797257410959.jpg',
        motion: 'zoom',
        durationMs: 10500,
        speaker: 'The Rift Warden',
        voiceText:
          'Welcome to Bramble Crossing, Runner. A fresh rift tore open above the ravine, and tough Bramble Stalkers are charging straight for our timber bridge.',
        captions: [
          'Bramble Crossing is under attack. Tough Bramble Stalkers are charging the bridge.',
          'Hold the gorge before they cross into our Anchor camp.',
        ],
        accent: 'violet',
        voiceStyle:
          'Focused, urgent veteran guardian surveying a canyon bridge ambush with her recruit.',
      },
      {
        id: 'l02-open-v1-2',
        image: '/src/assets/images/cutscene_w1_l2_opening_1797257410959.jpg',
        motion: 'pan',
        durationMs: 11000,
        speaker: 'The Rift Warden',
        voiceText:
          'Your new Ember Cannon is live on the build bar. Place it near the bridge choke to blast packed waves with splash fire. Fill the short o and short u Rift Locks to unlock the final push.',
        captions: [
          'Ember Cannon unlocked: place it by the bridge to blast packed waves with splash fire.',
          'Fill the short o and short u Rift Locks to unlock the Final Wave.',
        ],
        accent: 'cyan',
        voiceStyle:
          'Confident, clear field mentor introducing the Ember Cannon and short o and short u locks.',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Bramble Crossing: Rift Sealed',
    subtitle: 'Victory Cutscene',
    beats: [
      {
        id: 'l02-vic-v1-1',
        image: '/src/assets/images/cutscene_w1_l2_victory_1797259258571.jpg',
        motion: 'lift',
        durationMs: 10000,
        speaker: 'The Rift Warden',
        voiceText:
          'Bramble Crossing is secure! Your Ember Cannons and clean short o and short u reads shattered the breach before the Stalkers could take the bridge.',
        captions: [
          'Bramble Crossing is secure! The bridge and Anchor held strong.',
          'Clean short o and short u reads sealed the gorge rift.',
        ],
        accent: 'cyan',
        voiceStyle:
          'Warm, triumphant veteran guardian celebrating a hard-won crossing defense.',
      },
      {
        id: 'l02-vic-v1-2',
        image: '/src/assets/images/cutscene_w1_l2_victory_1797259258571.jpg',
        motion: 'zoom',
        durationMs: 9500,
        speaker: 'The Rift Warden',
        voiceText:
          'Look past the treeline. Ancient stone ruins are glowing through the mist, and the Thornking knows we are coming. Rest up, Runner. Hollow Bridge is next.',
        captions: [
          'Ancient ruins glow beyond the mist. The Thornking knows we are coming.',
          'Level 2 Clear. Road to Hollow Bridge unlocked.',
        ],
        accent: 'crimson',
        voiceStyle:
          'Steady, watchful guardian gazing toward ancient ruins deeper in the forest.',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Crossing Fell',
    subtitle: 'Defeat Cutscene',
    beats: [
      {
        id: 'l02-def-v1-1',
        image: '/src/assets/images/cutscene_defeat_breach_1795457392970.jpg',
        motion: 'zoom',
        durationMs: 9500,
        speaker: 'The Rift Warden',
        voiceText:
          'The Stalkers broke across the bridge and cracked our Anchor. Keep your head up, Runner. Pair Frost Totems with an Ember Cannon near the bend and we will lock this crossing down.',
        captions: [
          'The Bramble Stalkers broke across the bridge.',
          'Tip: pair Frost Totems with an Ember Cannon at the bend, then try again.',
        ],
        accent: 'violet',
        voiceStyle:
          'Encouraging, tactical field mentor offering a smart tip with zero blame.',
      },
    ],
  },
};

export const LEVEL1: LevelConfig = {
  id: 'w1-l1',
  num: 1,
  worldId: 'w1',
  worldName: 'World 1: The Thornwood',
  name: 'Thornwood Edge',
  headline: 'Hold the Rift at Thornwood Edge',
  description:
    'The dimensional rift has torn open at the forest border. Decode short a and short i words in the Rune Forge to power stone towers, frost totems, and guardians before the Thornbacks shatter the Anchor.',
  enemiesSummary: 'Rift Wisps and Thornbacks',
  wordsSummary: 'short a and short i, plus runes',
  rewardSummary: 'Ember Cannon and Bramble Crossing open',
  nextLevelId: 'w1-l2',
  vowels: ['a', 'i'],
  defenders: ['archer', 'spike', 'golem', 'frost'],
  runeRate: 0.25,
  startCrystals: 105,
  balance: { easy: 0.507, normal: 0.966, hard: 0.773, expert: 1.05 },
  waveEvery: 8,
  anchor: 20,
  minWaves: 5,
  bonusSurgeWaves: 3,
  mastery: {
    window: 10,
    need: 9,
  },
  endless: {
    hpStep: 0.1,
    countStep: 0.12,
  },
  finalBoost: 1.2,
  hasWalkthrough: true,
  freePlacement: true,
  noBuildZones: [
    // Large mossy boulders on open grass
    { u: 0.625, v: 0.08, r: 0.052, label: 'Boulder' },
    { u: 0.555, v: 0.345, r: 0.038, label: 'Boulder' },
    { u: 0.68, v: 0.575, r: 0.045, label: 'Boulder' },
    { u: 0.155, v: 0.64, r: 0.042, label: 'Boulder' },
  ],
  noBuildPolys: [
    // Far-right dense pine treeline beyond the river
    { points: [[0.82, 0.0], [1.0, 0.0], [1.0, 1.0], [0.80, 1.0], [0.84, 0.55]], label: 'Dense forest' },
    // Top-left dark rift cliff & purple pines
    { points: [[0.0, 0.0], [0.34, 0.0], [0.34, 0.18], [0.16, 0.36], [0.0, 0.42]], label: 'Rift cliff' },
    // Bottom-left dense trees
    { points: [[0.0, 0.56], [0.14, 0.72], [0.25, 0.92], [0.25, 1.0], [0.0, 1.0]], label: 'Dense forest' },
  ],
  backdropImage: '/src/assets/images/cutscene_opening_warden_1795457392314.jpg',
  pathUv: [
    [0.19, 0.28],
    [0.27, 0.36],
    [0.36, 0.35],
    [0.44, 0.27],
    [0.54, 0.22],
    [0.625, 0.27],
    [0.65, 0.36],
    [0.61, 0.46],
    [0.50, 0.51],
    [0.37, 0.53],
    [0.28, 0.57],
    [0.255, 0.67],
    [0.31, 0.77],
    [0.405, 0.77],
    [0.485, 0.74],
    [0.54, 0.80],
  ],
  riverUv: [
    [0.75, 0.0],
    [0.74, 0.14],
    [0.77, 0.28],
    [0.805, 0.42],
    [0.825, 0.58],
    [0.795, 0.75],
    [0.745, 0.90],
    [0.72, 1.0],
  ],
  riftUv: [0.19, 0.28],
  campUv: [0.545, 0.805],
  wardenUv: [0.525, 0.755],
  pads: [
    { id: 't1', kind: 'tower', u: 0.36, v: 0.235 },
    { id: 't2', kind: 'tower', u: 0.47, v: 0.375 },
    { id: 't3', kind: 'tower', u: 0.665, v: 0.165 },
    { id: 't4', kind: 'tower', u: 0.715, v: 0.38 },
    { id: 't5', kind: 'tower', u: 0.38, v: 0.435 },
    { id: 't6', kind: 'tower', u: 0.215, v: 0.51 },
    { id: 't7', kind: 'tower', u: 0.41, v: 0.645 },
    { id: 't8', kind: 'tower', u: 0.59, v: 0.635 },
    { id: 'r1', kind: 'trail', u: 0.365, v: 0.34 },
    { id: 'r2', kind: 'trail', u: 0.648, v: 0.355 },
    { id: 'r3', kind: 'trail', u: 0.435, v: 0.52 },
    { id: 'r4', kind: 'trail', u: 0.325, v: 0.77 },
  ],
  waves: [
    {
      hp: 1.0,
      groups: [
        { type: 'wisp', count: 10, gap: 1.45 },
        { type: 'thornback', count: 4, gap: 3.6, delay: 7.5 },
      ],
    },
    {
      hp: 1.25,
      groups: [
        { type: 'thornback', count: 7, gap: 3.1 },
        { type: 'wisp', count: 12, gap: 1.05, delay: 8.5 },
      ],
    },
    {
      hp: 1.6,
      groups: [
        { type: 'wisp', count: 16, gap: 0.82 },
        { type: 'thornback', count: 9, gap: 2.6, delay: 5.5 },
        { type: 'wisp', count: 8, gap: 0.75, delay: 16 },
      ],
    },
    {
      hp: 2.0,
      groups: [
        { type: 'thornback', count: 12, gap: 2.3 },
        { type: 'wisp', count: 18, gap: 0.78, delay: 6 },
        { type: 'thornback', count: 6, gap: 2.1, delay: 18 },
      ],
    },
    {
      hp: 2.45,
      groups: [
        { type: 'thornback', count: 16, gap: 1.95 },
        { type: 'wisp', count: 20, gap: 0.75, delay: 4 },
        { type: 'wisp', count: 12, gap: 0.55, delay: 22 },
      ],
    },
  ],
  realWords: LEVEL1_REAL_WORDS,
  runes: LEVEL1_RUNES,
  cutscenes: CUTSCENES,
};

export const LEVEL2: LevelConfig = {
  id: 'w1-l2',
  num: 2,
  worldId: 'w1',
  worldName: 'World 1: The Thornwood',
  name: 'Bramble Crossing',
  headline: 'Defend the Bridge at Bramble Crossing',
  description:
    'Bramble Stalkers are rushing across the ravine bridge. Deploy your newly unlocked Ember Cannon for explosive splash damage and master short o and short u words to seal the crossing.',
  enemiesSummary: 'Rift Wisps, Thornbacks, and Bramble Stalkers',
  wordsSummary: 'short o and short u, plus runes',
  rewardSummary: 'Hollow Bridge road opens ahead',
  nextLevelId: 'w1-l3',
  vowels: ['o', 'u'],
  defenders: ['archer', 'spike', 'golem', 'frost', 'ember'],
  runeRate: 0.28,
  startCrystals: 140,
  waveEvery: 8,
  anchor: 20,
  minWaves: 5,
  bonusSurgeWaves: 3,
  mastery: {
    window: 11,
    need: 10,
  },
  endless: {
    hpStep: 0.14,
    countStep: 0.14,
  },
  finalBoost: 1.25,
  balance: { easy: 0.60, normal: 0.804, hard: 0.67, expert: 0.90 },
  hasWalkthrough: false,
  freePlacement: true,
  noBuildZones: [
    { u: 0.70, v: 0.07, r: 0.08, label: 'Bramble thicket' },
  ],
  noBuildPolys: [
    // Left & bottom-left thick brambles and pines
    { points: [[0.0, 0.0], [0.13, 0.0], [0.13, 0.60], [0.27, 0.84], [0.27, 1.0], [0.0, 1.0]], label: 'Bramble thicket' },
    // Top treeline & upper-right brambles
    { points: [[0.14, 0.0], [0.84, 0.0], [0.76, 0.16], [0.58, 0.18], [0.56, 0.10], [0.14, 0.10]], label: 'Dense forest' },
    // Right pines & brambles
    { points: [[0.84, 0.12], [1.0, 0.08], [1.0, 1.0], [0.87, 0.64], [0.80, 0.42]], label: 'Bramble thicket' },
    // Bottom trees beside river
    { points: [[0.43, 0.78], [0.68, 0.80], [0.74, 1.0], [0.40, 1.0]], label: 'Dense forest' },
  ],
  backdropImage: '/src/assets/images/cutscene_w1_l2_opening_1797257410959.jpg',
  pathUv: [
    [0.195, 0.235],
    [0.255, 0.305],
    [0.295, 0.375],
    [0.285, 0.440],
    [0.215, 0.515],
    [0.200, 0.595],
    [0.245, 0.675],
    [0.320, 0.695],
    [0.395, 0.630],
    [0.465, 0.505],
    [0.525, 0.415],
    [0.585, 0.415],
    [0.650, 0.470],
    [0.715, 0.530],
    [0.768, 0.590],
    [0.770, 0.690],
    [0.815, 0.775],
  ],
  riverUv: [
    [0.91, 0.0],
    [0.83, 0.14],
    [0.76, 0.28],
    [0.68, 0.41],
    [0.58, 0.56],
    [0.47, 0.72],
    [0.39, 0.87],
    [0.33, 1.0],
  ],
  riftUv: [0.195, 0.215],
  campUv: [0.820, 0.775],
  wardenUv: [0.755, 0.750],
  pads: [
    { id: 'b_t1', kind: 'tower', u: 0.385, v: 0.285 },
    { id: 'b_t2', kind: 'tower', u: 0.495, v: 0.295 },
    { id: 'b_t3', kind: 'tower', u: 0.355, v: 0.485 },
    { id: 'b_t4', kind: 'tower', u: 0.155, v: 0.440 },
    { id: 'b_t5', kind: 'tower', u: 0.285, v: 0.575 },
    { id: 'b_t6', kind: 'tower', u: 0.425, v: 0.720 },
    { id: 'b_t7', kind: 'tower', u: 0.530, v: 0.520 },
    { id: 'b_t8', kind: 'tower', u: 0.790, v: 0.460 },
    { id: 'b_t9', kind: 'tower', u: 0.675, v: 0.655 },
    { id: 'b_r1', kind: 'trail', u: 0.285, v: 0.395 },
    { id: 'b_r2', kind: 'trail', u: 0.235, v: 0.665 },
    { id: 'b_r3', kind: 'trail', u: 0.490, v: 0.465 },
    { id: 'b_r4', kind: 'trail', u: 0.768, v: 0.625 },
  ],
  waves: [
    {
      hp: 1.0,
      groups: [
        { type: 'wisp', count: 12, gap: 1.25 },
        { type: 'thornback', count: 5, gap: 3.1, delay: 6 },
      ],
    },
    {
      hp: 1.18,
      groups: [
        { type: 'bramble', count: 5, gap: 3.1 },
        { type: 'wisp', count: 14, gap: 0.85, delay: 5 },
        { type: 'thornback', count: 5, gap: 2.9, delay: 11 },
      ],
    },
    {
      hp: 1.4,
      groups: [
        { type: 'wisp', count: 18, gap: 0.72 },
        { type: 'bramble', count: 7, gap: 2.5, delay: 4.5 },
        { type: 'thornback', count: 7, gap: 2.5, delay: 10.5 },
      ],
    },
    {
      hp: 1.65,
      groups: [
        { type: 'bramble', count: 9, gap: 2.15 },
        { type: 'thornback', count: 10, gap: 2.2, delay: 4 },
        { type: 'wisp', count: 18, gap: 0.7, delay: 10 },
      ],
    },
    {
      hp: 1.95,
      groups: [
        { type: 'bramble', count: 12, gap: 1.85 },
        { type: 'wisp', count: 22, gap: 0.62, delay: 4 },
        { type: 'thornback', count: 11, gap: 1.95, delay: 9.5 },
      ],
    },
    {
      hp: 2.25,
      groups: [
        { type: 'bramble', count: 14, gap: 1.7 },
        { type: 'thornback', count: 13, gap: 1.8, delay: 4 },
        { type: 'wisp', count: 24, gap: 0.55, delay: 9 },
      ],
    },
  ],
  wavesByDifficulty: {
    hard: [
      { hp: 1.0, groups: [
        { type: 'wisp', count: 10, gap: 1.25 },
        { type: 'thornback', count: 4, gap: 3.1, delay: 6 },
      ] },
      { hp: 1.12, groups: [
        { type: 'bramble', count: 3, gap: 3.1 },
        { type: 'wisp', count: 12, gap: 0.85, delay: 5 },
        { type: 'thornback', count: 4, gap: 2.9, delay: 11 },
      ] },
      { hp: 1.32, groups: [
        { type: 'wisp', count: 16, gap: 0.72 },
        { type: 'bramble', count: 5, gap: 2.5, delay: 4.5 },
        { type: 'thornback', count: 6, gap: 2.5, delay: 10.5 },
      ] },
      { hp: 1.7, groups: [
        { type: 'bramble', count: 10, gap: 2.15 },
        { type: 'thornback', count: 10, gap: 2.2, delay: 4 },
        { type: 'wisp', count: 18, gap: 0.7, delay: 10 },
      ] },
      { hp: 2.0, groups: [
        { type: 'bramble', count: 12, gap: 1.85 },
        { type: 'wisp', count: 22, gap: 0.62, delay: 4 },
        { type: 'thornback', count: 11, gap: 1.95, delay: 9.5 },
        { type: 'bramble', count: 5, gap: 1.0, delay: 20 },
      ] },
      { hp: 2.3, groups: [
        { type: 'bramble', count: 14, gap: 1.7 },
        { type: 'thornback', count: 13, gap: 1.8, delay: 4 },
        { type: 'wisp', count: 24, gap: 0.55, delay: 9 },
        { type: 'bramble', count: 6, gap: 1.0, delay: 20 },
      ] },
    ],
  },
  realWords: LEVEL2_REAL_WORDS,
  runes: LEVEL2_RUNES,
  cutscenes: LEVEL2_CUTSCENES,
};

// ---------------------------------------------------------------------------
// World 1 · Level 3: Hollow Bridge (Short e & Short i contrast + Rift Bats)
// ---------------------------------------------------------------------------
export const LEVEL3_REAL_WORDS: WordEntry[] = [
  { w: 'jet', kind: 'real', options: ['jit', 'jut'], es: 'avión' },
  { w: 'net', kind: 'real', options: ['nit', 'nap'], es: 'red' },
  { w: 'vet', kind: 'real', options: ['vit', 'vat'], es: 'veterinario' },
  { w: 'web', kind: 'real', options: ['wib', 'wub'], es: 'telaraña' },
  { w: 'bed', kind: 'real', options: ['bad', 'bud'], es: 'cama' },
  { w: 'peg', kind: 'real', options: ['pig', 'pug'], es: 'clavija' },
  { w: 'fed', kind: 'real', options: ['fid', 'fad'], es: 'alimentó' },
  { w: 'red', kind: 'real', options: ['rid', 'rod'], es: 'rojo' },
  { w: 'leg', kind: 'real', options: ['lag', 'log'], es: 'pierna' },
  { w: 'set', kind: 'real', options: ['sit', 'sat'], es: 'poner' },
  { w: 'beg', kind: 'real', options: ['big', 'bag'], es: 'rogar' },
  { w: 'let', kind: 'real', options: ['lot', 'lad'], es: 'dejar' },
  { w: 'pin', kind: 'real', options: ['pan', 'pun'], es: 'alfiler' },
  { w: 'fit', kind: 'real', options: ['fet', 'fot'], es: 'en forma' },
  { w: 'rip', kind: 'real', options: ['rep', 'rap'], es: 'rasgar' },
  { w: 'dig', kind: 'real', options: ['deg', 'dag'], es: 'cavar' },
  { w: 'mix', kind: 'real', options: ['mux', 'max'], es: 'mezclar' },
  { w: 'hit', kind: 'real', options: ['het', 'hat'], es: 'golpear' },
  { w: 'win', kind: 'real', options: ['wan', 'wun'], es: 'ganar' },
  { w: 'zip', kind: 'real', options: ['zep', 'zap'], es: 'cierre' },
];

export const LEVEL3_RUNES: WordEntry[] = [
  { w: 'mep', kind: 'rune', options: ['mip', 'map'], azureRef: 'mepp' },
  { w: 'feb', kind: 'rune', options: ['fib', 'fub'] },
  { w: 'ked', kind: 'rune', options: ['kid', 'kad'], azureRef: 'kedd' },
  { w: 'zem', kind: 'rune', options: ['zum', 'zam'] },
  { w: 'bep', kind: 'rune', options: ['bip', 'bap'], azureRef: 'bepp' },
  { w: 'teb', kind: 'rune', options: ['tab', 'tib'] },
  { w: 'mib', kind: 'rune', options: ['meb', 'mab'] },
  { w: 'kib', kind: 'rune', options: ['keb', 'kab'] },
  { w: 'yit', kind: 'rune', options: ['yet', 'yat'], noSpeak: true },
];

export const LEVEL3_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Hollow Bridge',
    subtitle: 'World 1 · Level 3 Opening',
    beats: [
      {
        id: 'l03-open-v1-1',
        image: '/src/assets/images/cutscene_w1_l3_opening_1797257414583.jpg',
        motion: 'zoom',
        durationMs: 10000,
        speaker: 'The Rift Warden',
        voiceText:
          'We reached Hollow Bridge, Runner. Fast Rift Bats are pouring straight out of the gorge, and they fly clean over floor spikes and Stone Golems.',
        captions: [
          'Rift Bats are pouring out of the gorge.',
          'They fly straight over floor spikes and Stone Golems.',
        ],
        voiceStyle: 'Steady, focused veteran guardian warning a teen recruit.',
        accent: 'violet',
      },
      {
        id: 'l03-open-v1-2',
        image: '/src/assets/images/cutscene_w1_l3_opening_1797257414583.jpg',
        motion: 'pan',
        durationMs: 10500,
        speaker: 'The Rift Warden',
        voiceText:
          'Anchor the stone arch with Archer Towers and Frost Totems to drop the bats out of the sky. Watch short e and short i closely in the Forge to seal this crossing.',
        captions: [
          'Use Archer Towers and Frost Totems to bring down flying Rift Bats.',
          'Fill the short e and short i locks to unlock the Final Wave.',
        ],
        voiceStyle: 'Calm, tactical, encouraging veteran guardian.',
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Bridge Held',
    subtitle: 'World 1 · Level 3 Victory',
    beats: [
      {
        id: 'l03-vic-v1-1',
        image: '/src/assets/images/cutscene_w1_l3_victory_1797257413310.jpg',
        motion: 'lift',
        durationMs: 9500,
        speaker: 'The Rift Warden',
        voiceText:
          'Hollow Bridge is clear! Your sharp short e and short i reads kept the skies locked down across the whole gorge.',
        captions: [
          'Hollow Bridge is clear! The skies over the gorge are safe.',
          'Your sharp short e and short i reads held the line.',
        ],
        voiceStyle: 'Warm, proud veteran guardian celebrating a clean win.',
        accent: 'cyan',
      },
      {
        id: 'l03-vic-v1-2',
        image: '/src/assets/images/cutscene_w1_l3_victory_1797257413310.jpg',
        motion: 'zoom',
        durationMs: 9500,
        speaker: 'The Rift Warden',
        voiceText:
          'Just past the stone arch lie the Sunless Ruins. Every short vowel lock is firing at once down there, and strange crystal creatures are splitting apart in the courtyard.',
        captions: [
          'Ahead lie the Sunless Ruins, where all five short vowels combine.',
          'Prepare for crystal Rift Splitters in the courtyard.',
        ],
        voiceStyle: 'Low, steady, adventurous mentor setting up the next mission.',
        accent: 'violet',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'Skies Overrun',
    subtitle: 'World 1 · Level 3 Defeat',
    beats: [
      {
        id: 'l03-def-v1-1',
        image: '/src/assets/images/cutscene_defeat_breach_1795457392970.jpg',
        motion: 'zoom',
        durationMs: 9000,
        speaker: 'The Rift Warden',
        voiceText:
          'The Rift Bats slipped past our line and hit the Anchor. Shake it off, Runner. Place two Archer Towers near the bridge bends and pair them with a Frost Totem next run.',
        captions: [
          'The Rift Bats slipped past the bridge defense.',
          'Pair Archer Towers with a Frost Totem near the bends and try again.',
        ],
        voiceStyle: 'Grounded, supportive veteran guardian after a defeat.',
        accent: 'crimson',
      },
    ],
  },
};

export const LEVEL3: LevelConfig = {
  id: 'w1-l3',
  num: 3,
  worldId: 'w1',
  worldName: 'World 1: The Thornwood',
  name: 'Hollow Bridge',
  headline: 'Hold the Skies at Hollow Bridge',
  description:
    'Swift Rift Bats are swooping across the misty stone gorge, flying straight over ground traps. Sharpen your ear on short e and short i contrast words to power Archer Towers and Frost Totems.',
  enemiesSummary: 'Rift Bats, Thornbacks, and Bramble Stalkers',
  wordsSummary: 'short e and short i, plus runes',
  rewardSummary: 'Sunless Ruins path opens ahead',
  nextLevelId: 'w1-l4',
  vowels: ['e', 'i'],
  defenders: ['archer', 'spike', 'golem', 'frost', 'ember'],
  runeRate: 0.28,
  startCrystals: 155,
  waveEvery: 8,
  anchor: 20,
  minWaves: 5,
  bonusSurgeWaves: 3,
  mastery: {
    window: 11,
    need: 10,
  },
  endless: {
    hpStep: 0.15,
    countStep: 0.14,
  },
  finalBoost: 1.25,
  balance: { easy: 0.363, normal: 0.686, hard: 0.55, expert: 0.696 },
  hasWalkthrough: false,
  freePlacement: true,
  noBuildZones: [],
  noBuildPolys: [
    // Sky, distant mountains, and upper treeline
    { points: [[0.0, 0.0], [1.0, 0.0], [1.0, 0.44], [0.75, 0.42], [0.73, 0.20], [0.42, 0.18], [0.0, 0.16]], label: 'Deep gorge' },
    // Canyon river chasm above the stone arch bridge
    { points: [[0.56, 0.18], [0.74, 0.18], [0.72, 0.45], [0.56, 0.45]], label: 'Deep gorge' },
    // Canyon river chasm below the stone arch bridge
    { points: [[0.53, 0.56], [0.72, 0.56], [0.66, 1.0], [0.48, 1.0]], label: 'Deep gorge' },
    // Left and bottom-left dense pine forest
    { points: [[0.0, 0.16], [0.15, 0.20], [0.15, 0.66], [0.24, 0.84], [0.48, 0.86], [0.48, 1.0], [0.0, 1.0]], label: 'Dense forest' },
  ],
  backdropImage: '/src/assets/images/cutscene_w1_l3_opening_1797257414583.jpg',
  pathUv: [
    [0.165, 0.255],
    [0.245, 0.295],
    [0.355, 0.300],
    [0.398, 0.365],
    [0.375, 0.435],
    [0.285, 0.495],
    [0.215, 0.565],
    [0.195, 0.645],
    [0.240, 0.720],
    [0.335, 0.755],
    [0.425, 0.715],
    [0.490, 0.605],
    [0.565, 0.525],
    [0.655, 0.495],
    [0.745, 0.515],
    [0.825, 0.575],
    [0.855, 0.655],
    [0.825, 0.755],
  ],
  riverUv: [
    [0.675, 0.25],
    [0.645, 0.38],
    [0.655, 0.54],
    [0.645, 0.72],
    [0.595, 0.96],
  ],
  riftUv: [0.165, 0.235],
  campUv: [0.825, 0.775],
  wardenUv: [0.765, 0.740],
  pads: [
    { id: 'h_t1', kind: 'tower', u: 0.275, v: 0.385 },
    { id: 'h_t2', kind: 'tower', u: 0.465, v: 0.325 },
    { id: 'h_t3', kind: 'tower', u: 0.455, v: 0.485 },
    { id: 'h_t4', kind: 'tower', u: 0.335, v: 0.605 },
    { id: 'h_t5', kind: 'tower', u: 0.295, v: 0.665 },
    { id: 'h_t6', kind: 'tower', u: 0.505, v: 0.705 },
    { id: 'h_t7', kind: 'tower', u: 0.775, v: 0.435 },
    { id: 'h_t8', kind: 'tower', u: 0.770, v: 0.630 },
    { id: 'h_t9', kind: 'tower', u: 0.395, v: 0.235 },
    { id: 'h_r1', kind: 'trail', u: 0.385, v: 0.390 },
    { id: 'h_r2', kind: 'trail', u: 0.215, v: 0.625 },
    { id: 'h_r3', kind: 'trail', u: 0.495, v: 0.595 },
    { id: 'h_r4', kind: 'trail', u: 0.835, v: 0.605 },
  ],
  waves: [
    {
      hp: 1.0,
      groups: [
        { type: 'bat', count: 10, gap: 1.2 },
        { type: 'thornback', count: 5, gap: 3.0, delay: 6.5 },
      ],
    },
    {
      hp: 1.18,
      groups: [
        { type: 'bat', count: 14, gap: 0.9 },
        { type: 'bramble', count: 5, gap: 2.9, delay: 5.5 },
        { type: 'wisp', count: 10, gap: 0.85, delay: 11 },
      ],
    },
    {
      hp: 1.4,
      groups: [
        { type: 'wisp', count: 16, gap: 0.72 },
        { type: 'bat', count: 16, gap: 0.78, delay: 4.5 },
        { type: 'bramble', count: 7, gap: 2.4, delay: 10 },
      ],
    },
    {
      hp: 1.66,
      groups: [
        { type: 'bramble', count: 9, gap: 2.1 },
        { type: 'bat', count: 18, gap: 0.7, delay: 4 },
        { type: 'thornback', count: 9, gap: 2.1, delay: 9.5 },
      ],
    },
    {
      hp: 1.96,
      groups: [
        { type: 'bat', count: 22, gap: 0.62 },
        { type: 'bramble', count: 11, gap: 1.9, delay: 4.5 },
        { type: 'thornback', count: 11, gap: 1.9, delay: 10.5 },
        { type: 'wisp', count: 16, gap: 0.6, delay: 16 },
      ],
    },
    {
      hp: 2.25,
      groups: [
        { type: 'bat', count: 26, gap: 0.56 },
        { type: 'bramble', count: 12, gap: 1.75, delay: 4 },
        { type: 'thornback', count: 12, gap: 1.8, delay: 10 },
      ],
    },
  ],
  realWords: LEVEL3_REAL_WORDS,
  runes: LEVEL3_RUNES,
  cutscenes: LEVEL3_CUTSCENES,
};

// ---------------------------------------------------------------------------
// World 1 · Level 4: Sunless Ruins (All 5 Short Vowels Mixed + Rift Splitters)
// ---------------------------------------------------------------------------
export const LEVEL4_REAL_WORDS: WordEntry[] = [
  // Short a
  { w: 'map', kind: 'real', options: ['mip', 'mup'], es: 'mapa', cognate: true },
  { w: 'cab', kind: 'real', options: ['cub', 'cob'], es: 'taxi' },
  { w: 'gas', kind: 'real', options: ['gus', 'gos'], es: 'gas', cognate: true },
  { w: 'fan', kind: 'real', options: ['fin', 'fun'], es: 'ventilador' },
  { w: 'tag', kind: 'real', options: ['tig', 'tug'], es: 'etiqueta' },
  // Short e
  { w: 'jet', kind: 'real', options: ['jit', 'jut'], es: 'avión' },
  { w: 'net', kind: 'real', options: ['nit', 'nap'], es: 'red' },
  { w: 'pen', kind: 'real', options: ['pun', 'pan'], es: 'pluma' },
  { w: 'web', kind: 'real', options: ['wib', 'wub'], es: 'telaraña' },
  { w: 'red', kind: 'real', options: ['rid', 'rod'], es: 'rojo' },
  // Short i
  { w: 'pin', kind: 'real', options: ['pan', 'pun'], es: 'alfiler' },
  { w: 'dig', kind: 'real', options: ['dug', 'dog'], es: 'cavar' },
  { w: 'mix', kind: 'real', options: ['max', 'mux'], es: 'mezclar' },
  { w: 'win', kind: 'real', options: ['wan', 'wun'], es: 'ganar' },
  { w: 'zip', kind: 'real', options: ['zap', 'zup'], es: 'cierre' },
  // Short o
  { w: 'cob', kind: 'real', options: ['cab', 'cub'], es: 'mazorca' },
  { w: 'pod', kind: 'real', options: ['pad', 'pid'], es: 'vaina' },
  { w: 'box', kind: 'real', options: ['bax', 'bix'], es: 'caja' },
  { w: 'fog', kind: 'real', options: ['fig', 'dog'], es: 'niebla' },
  { w: 'hot', kind: 'real', options: ['hat', 'hit'], es: 'caliente' },
  // Short u
  { w: 'sun', kind: 'real', options: ['sin', 'san'], es: 'sol' },
  { w: 'cub', kind: 'real', options: ['cab', 'cob'], es: 'cachorro' },
  { w: 'dug', kind: 'real', options: ['dig', 'dog'], es: 'cavó' },
  { w: 'hut', kind: 'real', options: ['hat', 'hit'], es: 'cabaña' },
  { w: 'tug', kind: 'real', options: ['tag', 'tig'], es: 'jalar' },
];

export const LEVEL4_RUNES: WordEntry[] = [
  { w: 'mab', kind: 'rune', options: ['mib', 'mub'] },
  { w: 'baf', kind: 'rune', options: ['bif', 'buf'], noSpeak: true },
  { w: 'mep', kind: 'rune', options: ['mip', 'map'], azureRef: 'mepp' },
  { w: 'feb', kind: 'rune', options: ['fib', 'fub'] },
  { w: 'mib', kind: 'rune', options: ['mab', 'mub'] },
  { w: 'kib', kind: 'rune', options: ['kab', 'kub'] },
  { w: 'fot', kind: 'rune', options: ['fit', 'fut'] },
  { w: 'gos', kind: 'rune', options: ['gas', 'gus'], azureRef: 'goss' },
  { w: 'zup', kind: 'rune', options: ['zap', 'zip'] },
  { w: 'mub', kind: 'rune', options: ['mab', 'mib'] },
];

export const LEVEL4_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Sunless Ruins',
    subtitle: 'World 1 · Level 4 Opening',
    beats: [
      {
        id: 'l04-open-v1-1',
        image: '/src/assets/images/cutscene_w1_l4_opening_1797257416431.jpg',
        motion: 'zoom',
        durationMs: 10000,
        speaker: 'The Rift Warden',
        voiceText:
          'We are deep inside the Sunless Ruins now. Heavy Rift Splitters are marching out of the temple gate, and each one bursts into two fast Rift Wisps when it shatters.',
        captions: [
          'Rift Splitters are marching from the temple gate.',
          'Each Splitter bursts into two Rift Wisps when defeated.',
        ],
        voiceStyle: 'Calm, focused veteran guardian briefing a teen recruit.',
        accent: 'violet',
      },
      {
        id: 'l04-open-v1-2',
        image: '/src/assets/images/cutscene_w1_l4_opening_1797257416431.jpg',
        motion: 'pan',
        durationMs: 10500,
        speaker: 'The Rift Warden',
        voiceText:
          'Keep Ember Cannons and Spike Pits behind your front line to wipe out the split wisps fast. All five short vowels are live in the Forge now. Fill every lock to break through to the Thornking.',
        captions: [
          'Ember Cannons and Spike Pits clean up the split wisps fast.',
          'All five short vowels are active in the Rune Forge.',
        ],
        voiceStyle: 'Encouraging, steady, plain-spoken guardian.',
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Ruins Cleared',
    subtitle: 'World 1 · Level 4 Victory',
    beats: [
      {
        id: 'l04-vic-v1-1',
        image: '/src/assets/images/cutscene_w1_l4_victory_1797257417036.jpg',
        motion: 'lift',
        durationMs: 9500,
        speaker: 'The Rift Warden',
        voiceText:
          'All five short vowels locked down, and the Sunless Ruins are ours! Every single Splitter wave shattered before reaching the Anchor.',
        captions: [
          'All five short vowels mastered! The Sunless Ruins are clear.',
          'Only one barrier stands left in the Thornwood.',
        ],
        voiceStyle: 'Warm, proud veteran guardian.',
        accent: 'cyan',
      },
      {
        id: 'l04-vic-v1-2',
        image: '/src/assets/images/cutscene_w1_l4_victory_1797257417036.jpg',
        motion: 'zoom',
        durationMs: 10000,
        speaker: 'The Rift Warden',
        voiceText:
          'Beyond the ruins sits the Thornking Heart. Ironbark Brutes guard the root causeway, and the Thornking himself is waking up. Ready your best towers, Runner. This is the final stand of World One.',
        captions: [
          'Next stop: Thornking Heart, the World 1 Boss battle.',
          'Ironbark Brutes and the Thornking await ahead.',
        ],
        voiceStyle: 'Deep, resolute, dramatic mentor before the boss battle.',
        accent: 'violet',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'Courtyard Breached',
    subtitle: 'World 1 · Level 4 Defeat',
    beats: [
      {
        id: 'l04-def-v1-1',
        image: '/src/assets/images/cutscene_defeat_breach_1795457392970.jpg',
        motion: 'zoom',
        durationMs: 9000,
        speaker: 'The Rift Warden',
        voiceText:
          'Those split wisps slipped past the courtyard arch. Keep your chin up, Runner. Drop an Ember Cannon near the rune circle and back it with Spike Pits next run.',
        captions: [
          'The split wisps overwhelmed the courtyard defense.',
          'Place an Ember Cannon by the rune circle and try again.',
        ],
        voiceStyle: 'Calm, encouraging mentor after a defeat.',
        accent: 'crimson',
      },
    ],
  },
};

export const LEVEL4: LevelConfig = {
  id: 'w1-l4',
  num: 4,
  worldId: 'w1',
  worldName: 'World 1: The Thornwood',
  name: 'Sunless Ruins',
  headline: 'Survive the Surge at Sunless Ruins',
  description:
    'Crystal Rift Splitters are advancing through the sunken temple courtyard and bursting into Rift Wisps when cracked. Switch cleanly across all five short vowels to hold the ruins.',
  enemiesSummary: 'Rift Splitters, Rift Bats, and Bramble Stalkers',
  wordsSummary: 'all 5 short vowels (a, e, i, o, u), plus runes',
  rewardSummary: 'Thornking Heart boss stage + Tesla Spire unlock',
  nextLevelId: 'w1-l5',
  vowels: ['a', 'e', 'i', 'o', 'u'],
  defenders: ['archer', 'spike', 'golem', 'frost', 'ember'],
  runeRate: 0.3,
  startCrystals: 205,
  waveEvery: 8,
  anchor: 20,
  minWaves: 6,
  bonusSurgeWaves: 3,
  mastery: {
    window: 6,
    need: 5,
  },
  endless: {
    hpStep: 0.16,
    countStep: 0.14,
  },
  finalBoost: 1.25,
  balance: { easy: 0.399, normal: 0.625, hard: 0.615, expert: 0.569 },
  hasWalkthrough: false,
  freePlacement: true,
  noBuildZones: [],
  noBuildPolys: [
    // Tall ruined sanctuary back walls
    { points: [[0.42, 0.05], [0.74, 0.04], [0.89, 0.34], [0.83, 0.52], [0.74, 0.39], [0.62, 0.24], [0.42, 0.35]], label: 'Ruin wall' },
    // Central ruined archway and broken wall
    { points: [[0.56, 0.48], [0.65, 0.48], [0.63, 0.66], [0.45, 0.88], [0.41, 0.79]], label: 'Ruin wall' },
    // Dense pine forest perimeter (left, right, top)
    { points: [[0.0, 0.0], [0.11, 0.0], [0.11, 1.0], [0.0, 1.0]], label: 'Dense forest' },
    { points: [[0.89, 0.0], [1.0, 0.0], [1.0, 1.0], [0.89, 1.0]], label: 'Dense forest' },
    { points: [[0.11, 0.0], [0.89, 0.0], [0.89, 0.11], [0.11, 0.11]], label: 'Dense forest' },
  ],
  backdropImage: '/src/assets/images/cutscene_w1_l4_opening_1797257416431.jpg',
  pathUv: [
    [0.235, 0.285],
    [0.295, 0.340],
    [0.332, 0.415],
    [0.312, 0.485],
    [0.255, 0.545],
    [0.215, 0.625],
    [0.235, 0.715],
    [0.320, 0.770],
    [0.425, 0.755],
    [0.490, 0.675],
    [0.530, 0.555],
    [0.585, 0.455],
    [0.665, 0.420],
    [0.735, 0.460],
    [0.730, 0.540],
    [0.675, 0.620],
    [0.648, 0.695],
    [0.695, 0.765],
    [0.790, 0.805],
  ],
  riverUv: [],
  riftUv: [0.228, 0.255],
  campUv: [0.805, 0.815],
  wardenUv: [0.745, 0.770],
  pads: [
    { id: 's_t1', kind: 'tower', u: 0.205, v: 0.500 },
    { id: 's_t2', kind: 'tower', u: 0.160, v: 0.595 },
    { id: 's_t3', kind: 'tower', u: 0.165, v: 0.715 },
    { id: 's_t4', kind: 'tower', u: 0.220, v: 0.825 },
    { id: 's_t5', kind: 'tower', u: 0.310, v: 0.870 },
    { id: 's_t6', kind: 'tower', u: 0.425, v: 0.670 },
    { id: 's_t7', kind: 'tower', u: 0.670, v: 0.495 },
    { id: 's_t8', kind: 'tower', u: 0.615, v: 0.820 },
    { id: 's_t9', kind: 'tower', u: 0.725, v: 0.710 },
    { id: 's_r1', kind: 'trail', u: 0.320, v: 0.455 },
    { id: 's_r2', kind: 'trail', u: 0.355, v: 0.765 },
    { id: 's_r3', kind: 'trail', u: 0.560, v: 0.495 },
    { id: 's_r4', kind: 'trail', u: 0.665, v: 0.645 },
  ],
  waves: [
    {
      hp: 1.0,
      groups: [
        { type: 'splitter', count: 4, gap: 3.4 },
        { type: 'bat', count: 10, gap: 1.1, delay: 5.5 },
      ],
    },
    {
      hp: 1.16,
      groups: [
        { type: 'splitter', count: 5, gap: 2.9 },
        { type: 'bramble', count: 5, gap: 2.7, delay: 5 },
        { type: 'bat', count: 11, gap: 0.95, delay: 9.5 },
      ],
    },
    {
      hp: 1.36,
      groups: [
        { type: 'splitter', count: 7, gap: 2.5 },
        { type: 'bat', count: 14, gap: 0.8, delay: 4.5 },
        { type: 'bramble', count: 7, gap: 2.3, delay: 10 },
      ],
    },
    {
      hp: 1.6,
      groups: [
        { type: 'splitter', count: 9, gap: 2.2 },
        { type: 'bramble', count: 9, gap: 2.05, delay: 4.5 },
        { type: 'bat', count: 16, gap: 0.72, delay: 10 },
      ],
    },
    {
      hp: 1.88,
      groups: [
        { type: 'splitter', count: 11, gap: 1.95 },
        { type: 'bat', count: 19, gap: 0.65, delay: 4 },
        { type: 'bramble', count: 10, gap: 1.85, delay: 9.5 },
      ],
    },
    {
      hp: 2.18,
      groups: [
        { type: 'splitter', count: 13, gap: 1.8 },
        { type: 'bramble', count: 12, gap: 1.75, delay: 3.5 },
        { type: 'bat', count: 22, gap: 0.6, delay: 9 },
        { type: 'wisp', count: 18, gap: 0.55, delay: 15 },
      ],
    },
  ],
  wavesByDifficulty: {
    hard: [
      { hp: 1.0, groups: [
        { type: 'splitter', count: 2, gap: 3.4 },
        { type: 'bat', count: 5, gap: 1.1, delay: 5.5 },
      ] },
      { hp: 1.05, groups: [
        { type: 'splitter', count: 3, gap: 2.9 },
        { type: 'bramble', count: 2, gap: 2.7, delay: 5 },
        { type: 'bat', count: 5, gap: 0.95, delay: 9.5 },
      ] },
      { hp: 1.3, groups: [
        { type: 'splitter', count: 5, gap: 2.5 },
        { type: 'bat', count: 10, gap: 0.8, delay: 4.5 },
        { type: 'bramble', count: 5, gap: 2.3, delay: 10 },
      ] },
      { hp: 1.5, groups: [
        { type: 'splitter', count: 6, gap: 2.2 },
        { type: 'bramble', count: 6, gap: 2.05, delay: 4.5 },
        { type: 'bat', count: 11, gap: 0.72, delay: 10 },
      ] },
      { hp: 2.0, groups: [
        { type: 'splitter', count: 10, gap: 1.6 },
        { type: 'bat', count: 16, gap: 0.65, delay: 4 },
        { type: 'bramble', count: 9, gap: 1.85, delay: 9.5 },
      ] },
      { hp: 2.3, groups: [
        { type: 'splitter', count: 10, gap: 1.8 },
        { type: 'bramble', count: 11, gap: 1.75, delay: 3.5 },
        { type: 'bat', count: 19, gap: 0.6, delay: 9 },
        { type: 'splitter', count: 6, gap: 1.2, delay: 20 },
      ] },
    ],
  },
  realWords: LEVEL4_REAL_WORDS,
  runes: LEVEL4_RUNES,
  cutscenes: LEVEL4_CUTSCENES,
};

// ---------------------------------------------------------------------------
// World 1 · Level 5: Thornking's Heart (World 1 Boss Finale - No Bonus Surge)
// ---------------------------------------------------------------------------
export const LEVEL5_REAL_WORDS: WordEntry[] = [
  { w: 'zap', kind: 'real', options: ['zip', 'zup'], es: 'descarga' },
  { w: 'lab', kind: 'real', options: ['lib', 'lub'], es: 'laboratorio', cognate: true },
  { w: 'jab', kind: 'real', options: ['jib', 'jub'], es: 'golpe' },
  { w: 'pad', kind: 'real', options: ['pid', 'pod'], es: 'almohadilla' },
  { w: 'hat', kind: 'real', options: ['hit', 'hut'], es: 'sombrero' },
  { w: 'vet', kind: 'real', options: ['vit', 'vat'], es: 'veterinario' },
  { w: 'hem', kind: 'real', options: ['hum', 'ham'], es: 'dobladillo' },
  { w: 'peg', kind: 'real', options: ['pig', 'pug'], es: 'clavija' },
  { w: 'fed', kind: 'real', options: ['fid', 'fad'], es: 'alimentó' },
  { w: 'den', kind: 'real', options: ['dan', 'dug'], es: 'guarida' },
  { w: 'fit', kind: 'real', options: ['fet', 'fot'], es: 'en forma' },
  { w: 'rip', kind: 'real', options: ['rep', 'rap'], es: 'rasgar' },
  { w: 'hit', kind: 'real', options: ['het', 'hat'], es: 'golpear' },
  { w: 'fin', kind: 'real', options: ['fan', 'fun'], es: 'aleta' },
  { w: 'pin', kind: 'real', options: ['pan', 'pun'], es: 'alfiler' },
  { w: 'rod', kind: 'real', options: ['red', 'rid'], es: 'vara' },
  { w: 'log', kind: 'real', options: ['lag', 'lug'], es: 'tronco' },
  { w: 'mop', kind: 'real', options: ['map', 'mup'], es: 'trapeador' },
  { w: 'top', kind: 'real', options: ['tap', 'tip'], es: 'cima' },
  { w: 'dot', kind: 'real', options: ['dit', 'dut'], es: 'punto' },
  { w: 'fun', kind: 'real', options: ['fan', 'fin'], es: 'diversión' },
  { w: 'mug', kind: 'real', options: ['mag', 'mig'], es: 'taza' },
  { w: 'tub', kind: 'real', options: ['tab', 'tib'], es: 'tina' },
  { w: 'bus', kind: 'real', options: ['bas', 'bis'], es: 'autobús', cognate: true },
  { w: 'cut', kind: 'real', options: ['cat', 'cot'], es: 'cortar' },
];

export const LEVEL5_RUNES: WordEntry[] = [
  { w: 'dag', kind: 'rune', options: ['dig', 'dug'] },
  { w: 'jat', kind: 'rune', options: ['jit', 'jut'] },
  { w: 'ked', kind: 'rune', options: ['kid', 'kad'], azureRef: 'kedd' },
  { w: 'zem', kind: 'rune', options: ['zum', 'zam'] },
  { w: 'pid', kind: 'rune', options: ['pad', 'pod'], azureRef: 'pidd' },
  { w: 'zim', kind: 'rune', options: ['zam', 'zum'] },
  { w: 'rup', kind: 'rune', options: ['rap', 'rip'] },
  { w: 'mux', kind: 'rune', options: ['max', 'mix'] },
  { w: 'mub', kind: 'rune', options: ['mab', 'mib'] },
  { w: 'gos', kind: 'rune', options: ['gas', 'gus'], azureRef: 'goss' },
];

export const LEVEL5_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: "Thornking's Heart",
    subtitle: 'World 1 · Final Boss Opening',
    beats: [
      {
        id: 'l05-open-v1-1',
        image: '/src/assets/images/cutscene_w1_l5_opening_1797257418775.jpg',
        motion: 'zoom',
        durationMs: 10500,
        speaker: 'The Rift Warden',
        voiceText:
          'This is the heart of the Thornwood, Runner. Massive Ironbark Brutes are marching down the root bridge, and the Thornking himself is stepping through the crown portal.',
        captions: [
          'Welcome to the Thornking Heart, the final battle of World 1.',
          'Ironbark Brutes and the Thornking are marching on the citadel.',
        ],
        voiceStyle: 'Resolute, epic, grounded veteran guardian before a final boss fight.',
        accent: 'violet',
      },
      {
        id: 'l05-open-v1-2',
        image: '/src/assets/images/cutscene_w1_l5_opening_1797257418775.jpg',
        motion: 'pan',
        durationMs: 10500,
        speaker: 'The Rift Warden',
        voiceText:
          'We built our first arc-tech weapon for this fight: the Tesla Spire. Chain lightning across the swarms or push it to Overcharge Beam to melt the Thornking. Lock all five short vowels and seal World One for good.',
        captions: [
          'New weapon unlocked: Tesla Spire chains lightning across ground and air.',
          'Lock all five short vowels and defeat the Thornking to seal World 1.',
        ],
        voiceStyle: 'Steadfast, inspiring guardian rallying a teen hero.',
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'The Thornwood Restored',
    subtitle: 'World 1 · Campaign Finale',
    beats: [
      {
        id: 'l05-vic-v1-1',
        image: '/src/assets/images/cutscene_victory_thornking_1795457393719.jpg',
        motion: 'lift',
        durationMs: 10500,
        speaker: 'The Rift Warden',
        voiceText:
          'You did it, Runner! The Thornking shattered, the crown rift collapsed, and sunlight is breaking back over the entire Thornwood.',
        captions: [
          'The Thornking has fallen and the crown rift is sealed!',
          'Sunlight breaks across World 1: The Thornwood.',
        ],
        voiceStyle: 'Triumphant, heartfelt veteran guardian celebrating World 1 victory.',
        accent: 'cyan',
      },
      {
        id: 'l05-vic-v1-2',
        image: '/src/assets/images/cutscene_victory_seal_1795457393110.jpg',
        motion: 'zoom',
        durationMs: 10000,
        speaker: 'The Rift Warden',
        voiceText:
          'Every short vowel is yours now. Rest up and celebrate this win. Beyond the northern mountains, World Two is already calling for a Rift Runner.',
        captions: [
          'All five short vowels mastered across World 1.',
          'You can load a full-motion finale video here anytime using Load MP4.',
        ],
        voiceStyle: 'Warm, inspiring, triumphant closing note.',
        accent: 'violet',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Thornking Advances',
    subtitle: 'World 1 · Boss Defeat',
    beats: [
      {
        id: 'l05-def-v1-1',
        image: '/src/assets/images/cutscene_defeat_breach_1795457392970.jpg',
        motion: 'zoom',
        durationMs: 9500,
        speaker: 'The Rift Warden',
        voiceText:
          'The Thornking pushed through the citadel gate. Do not back down, Runner. Slow the Brutes on the root causeway with Frost Totems and hammer them with Sharpshooter and Inferno upgrades.',
        captions: [
          'The Thornking pushed through the citadel gate.',
          'Slow the Brutes at the root bridge and hit hard with Level 3 specialties.',
        ],
        voiceStyle: 'Steady, encouraging guardian after a tough boss attempt.',
        accent: 'crimson',
      },
    ],
  },
};

export const LEVEL5: LevelConfig = {
  id: 'w1-l5',
  num: 5,
  worldId: 'w1',
  worldName: 'World 1: The Thornwood',
  name: "Thornking's Heart",
  headline: 'Defeat the Thornking at the Heart',
  description:
    'The World 1 finale. Armored Ironbark Brutes and the Thornking himself are marching across the root causeway. Deploy the new Tesla Spire alongside your full roster and lock all five short vowels to seal the Thornwood.',
  enemiesSummary: 'Ironbark Brutes, Rift Splitters, and The Thornking',
  wordsSummary: 'Boss Finale · all 5 short vowels + runes',
  rewardSummary: 'World 2: The Sunken Foundry Unlocked',
  nextLevelId: 'w2-l1',
  vowels: ['a', 'e', 'i', 'o', 'u'],
  defenders: ['archer', 'spike', 'golem', 'frost', 'ember', 'tesla'],
  runeRate: 0.32,
  startCrystals: 440,
  waveEvery: 8,
  anchor: 20,
  minWaves: 6,
  bonusSurgeWaves: 3,
  mastery: {
    window: 6,
    need: 5,
  },
  endless: {
    hpStep: 0.18,
    countStep: 0.14,
  },
  finalBoost: 1.2,
  balance: { easy: 0.435, normal: 0.596, hard: 0.417, expert: 0.483 },
  hasWalkthrough: false,
  freePlacement: true,
  noBuildZones: [],
  noBuildPolys: [
    // Giant gnarled thorn-tree trunk at top-center
    { points: [[0.26, 0.0], [0.54, 0.0], [0.51, 0.31], [0.30, 0.31]], label: 'Ancient trunk' },
    // Central dark thorn chasm beneath the root bridge
    { points: [[0.36, 0.35], [0.54, 0.35], [0.61, 0.64], [0.50, 0.88], [0.42, 0.72], [0.34, 0.56]], label: 'Thorn chasm' },
    // Massive thorn arch top-right
    { points: [[0.79, 0.0], [1.0, 0.0], [1.0, 0.50], [0.85, 0.34]], label: 'Thorn thicket' },
    // Left cliff and crystal rim
    { points: [[0.0, 0.42], [0.13, 0.46], [0.16, 0.84], [0.38, 0.86], [0.42, 1.0], [0.0, 1.0]], label: 'Thorn cliff' },
    // Right bramble tangle above citadel
    { points: [[0.70, 0.55], [0.86, 0.50], [0.86, 0.66], [0.72, 0.68]], label: 'Thorn thicket' },
  ],
  backdropImage: '/src/assets/images/cutscene_w1_l5_opening_1797257418775.jpg',
  pathUv: [
    [0.195, 0.295],
    [0.265, 0.365],
    [0.265, 0.435],
    [0.200, 0.525],
    [0.175, 0.615],
    [0.225, 0.695],
    [0.320, 0.715],
    [0.405, 0.645],
    [0.485, 0.530],
    [0.555, 0.425],
    [0.620, 0.320],
    [0.705, 0.295],
    [0.775, 0.365],
    [0.770, 0.455],
    [0.695, 0.555],
    [0.642, 0.665],
    [0.680, 0.765],
    [0.785, 0.800],
  ],
  riverUv: [],
  riftUv: [0.155, 0.225],
  campUv: [0.805, 0.805],
  wardenUv: [0.745, 0.770],
  pads: [
    { id: 'k_t1', kind: 'tower', u: 0.175, v: 0.425 },
    { id: 'k_t2', kind: 'tower', u: 0.345, v: 0.445 },
    { id: 'k_t3', kind: 'tower', u: 0.285, v: 0.585 },
    { id: 'k_t4', kind: 'tower', u: 0.555, v: 0.300 },
    { id: 'k_t5', kind: 'tower', u: 0.635, v: 0.225 },
    { id: 'k_t6', kind: 'tower', u: 0.710, v: 0.220 },
    { id: 'k_t7', kind: 'tower', u: 0.780, v: 0.265 },
    { id: 'k_t8', kind: 'tower', u: 0.835, v: 0.365 },
    { id: 'k_t9', kind: 'tower', u: 0.675, v: 0.485 },
    { id: 'k_r1', kind: 'trail', u: 0.245, v: 0.455 },
    { id: 'k_r2', kind: 'trail', u: 0.325, v: 0.710 },
    { id: 'k_r3', kind: 'trail', u: 0.615, v: 0.330 },
    { id: 'k_r4', kind: 'trail', u: 0.655, v: 0.695 },
  ],
  waves: [
    {
      hp: 1.0,
      groups: [
        { type: 'brute', count: 3, gap: 4.2 },
        { type: 'bat', count: 10, gap: 1.0, delay: 4 },
        { type: 'splitter', count: 4, gap: 3.1, delay: 10 },
      ],
    },
    {
      hp: 1.15,
      groups: [
        { type: 'brute', count: 4, gap: 3.5 },
        { type: 'splitter', count: 6, gap: 2.6, delay: 5 },
        { type: 'bramble', count: 6, gap: 2.3, delay: 10.5 },
      ],
    },
    {
      hp: 1.32,
      groups: [
        { type: 'brute', count: 5, gap: 3.1 },
        { type: 'bat', count: 14, gap: 0.82, delay: 4 },
        { type: 'splitter', count: 6, gap: 2.4, delay: 9.5 },
        { type: 'bramble', count: 6, gap: 2.1, delay: 14.5 },
      ],
    },
    {
      hp: 1.5,
      groups: [
        { type: 'thornking', count: 1, gap: 1.0, delay: 4.5 },
        { type: 'brute', count: 5, gap: 3.1, delay: 1 },
        { type: 'bat', count: 15, gap: 0.78, delay: 7 },
        { type: 'splitter', count: 5, gap: 2.4, delay: 13.5 },
      ],
    },
    {
      hp: 1.75,
      groups: [
        { type: 'brute', count: 7, gap: 2.65 },
        { type: 'splitter', count: 8, gap: 2.1, delay: 4.5 },
        { type: 'bramble', count: 8, gap: 1.95, delay: 9.5 },
        { type: 'bat', count: 18, gap: 0.68, delay: 14 },
      ],
    },
    {
      hp: 2.02,
      groups: [
        { type: 'thornking', count: 1, gap: 1.0, delay: 2.5 },
        { type: 'brute', count: 8, gap: 2.5, delay: 1 },
        { type: 'splitter', count: 9, gap: 1.95, delay: 6.5 },
        { type: 'bramble', count: 8, gap: 1.85, delay: 12 },
        { type: 'bat', count: 16, gap: 0.66, delay: 16.5 },
      ],
    },
  ],
  realWords: LEVEL5_REAL_WORDS,
  runes: LEVEL5_RUNES,
  cutscenes: LEVEL5_CUTSCENES,
};

// ---------------------------------------------------------------------------
// World 2 · Level 1: Ashgate Outpost (sh & ch Digraphs + Cinder Imps)
// ---------------------------------------------------------------------------
export const W2_L1_REAL_WORDS: WordEntry[] = [
  // sh digraph (initial & final)
  { w: 'ship', kind: 'real', pattern: 'sh', tiles: ['sh', 'i', 'p'], targetTileIdx: 0, options: ['chip', 'sip'], es: 'barco' },
  { w: 'shop', kind: 'real', pattern: 'sh', tiles: ['sh', 'o', 'p'], targetTileIdx: 0, options: ['chop', 'cop'], es: 'tienda' },
  { w: 'shut', kind: 'real', pattern: 'sh', tiles: ['sh', 'u', 't'], targetTileIdx: 0, options: ['cut', 'rut'], es: 'cerrar' },
  { w: 'shed', kind: 'real', pattern: 'sh', tiles: ['sh', 'e', 'd'], targetTileIdx: 0, options: ['fed', 'red'], es: 'cobertizo' },
  { w: 'shot', kind: 'real', pattern: 'sh', tiles: ['sh', 'o', 't'], targetTileIdx: 0, options: ['hot', 'lot'], es: 'tiro' },
  { w: 'shin', kind: 'real', pattern: 'sh', tiles: ['sh', 'i', 'n'], targetTileIdx: 0, options: ['chin', 'pin'], es: 'espinilla' },
  { w: 'cash', kind: 'real', pattern: 'sh', tiles: ['c', 'a', 'sh'], targetTileIdx: 2, options: ['cat', 'cap'], es: 'efectivo' },
  { w: 'dish', kind: 'real', pattern: 'sh', tiles: ['d', 'i', 'sh'], targetTileIdx: 2, options: ['dig', 'dip'], es: 'plato' },
  { w: 'rush', kind: 'real', pattern: 'sh', tiles: ['r', 'u', 'sh'], targetTileIdx: 2, options: ['rug', 'run'], es: 'prisa' },
  { w: 'mash', kind: 'real', pattern: 'sh', tiles: ['m', 'a', 'sh'], targetTileIdx: 2, options: ['map', 'mat'], es: 'machacar' },
  // ch digraph (initial & final)
  { w: 'chip', kind: 'real', pattern: 'ch', tiles: ['ch', 'i', 'p'], targetTileIdx: 0, options: ['ship', 'tip'], es: 'ficha' },
  { w: 'chop', kind: 'real', pattern: 'ch', tiles: ['ch', 'o', 'p'], targetTileIdx: 0, options: ['shop', 'top'], es: 'cortar' },
  { w: 'chat', kind: 'real', pattern: 'ch', tiles: ['ch', 'a', 't'], targetTileIdx: 0, options: ['sat', 'hat'], es: 'charlar', cognate: true },
  { w: 'chin', kind: 'real', pattern: 'ch', tiles: ['ch', 'i', 'n'], targetTileIdx: 0, options: ['shin', 'fin'], es: 'barbilla' },
  { w: 'chug', kind: 'real', pattern: 'ch', tiles: ['ch', 'u', 'g'], targetTileIdx: 0, options: ['hug', 'tug'], es: 'avanzar fuerte' },
  { w: 'chap', kind: 'real', pattern: 'ch', tiles: ['ch', 'a', 'p'], targetTileIdx: 0, options: ['tap', 'map'], es: 'tipo' },
  { w: 'chum', kind: 'real', pattern: 'ch', tiles: ['ch', 'u', 'm'], targetTileIdx: 0, options: ['hum', 'sum'], es: 'amigo' },
  { w: 'much', kind: 'real', pattern: 'ch', tiles: ['m', 'u', 'ch'], targetTileIdx: 2, options: ['mug', 'mud'], es: 'mucho', cognate: true },
  { w: 'rich', kind: 'real', pattern: 'ch', tiles: ['r', 'i', 'ch'], targetTileIdx: 2, options: ['rip', 'rid'], es: 'rico', cognate: true },
  { w: 'such', kind: 'real', pattern: 'ch', tiles: ['s', 'u', 'ch'], targetTileIdx: 2, options: ['sun', 'sub'], es: 'tal' },
];

export const W2_L1_RUNES: WordEntry[] = [
  { w: 'shab', kind: 'rune', pattern: 'sh', tiles: ['sh', 'a', 'b'], targetTileIdx: 0, options: ['chab', 'cab'], azureRef: 'shabb' },
  { w: 'shep', kind: 'rune', pattern: 'sh', tiles: ['sh', 'e', 'p'], targetTileIdx: 0, options: ['chep', 'step'], azureRef: 'shepp' },
  { w: 'shib', kind: 'rune', pattern: 'sh', tiles: ['sh', 'i', 'b'], targetTileIdx: 0, options: ['chib', 'kib'], azureRef: 'shibb' },
  { w: 'shom', kind: 'rune', pattern: 'sh', tiles: ['sh', 'o', 'm'], targetTileIdx: 0, options: ['chom', 'mom'], azureRef: 'shomm' },
  { w: 'shup', kind: 'rune', pattern: 'sh', tiles: ['sh', 'u', 'p'], targetTileIdx: 0, options: ['chup', 'cup'], azureRef: 'shupp' },
  { w: 'chab', kind: 'rune', pattern: 'ch', tiles: ['ch', 'a', 'b'], targetTileIdx: 0, options: ['shab', 'cab'], azureRef: 'chabb' },
  { w: 'chep', kind: 'rune', pattern: 'ch', tiles: ['ch', 'e', 'p'], targetTileIdx: 0, options: ['shep', 'pep'], azureRef: 'chepp' },
  { w: 'chib', kind: 'rune', pattern: 'ch', tiles: ['ch', 'i', 'b'], targetTileIdx: 0, options: ['shib', 'kib'], azureRef: 'chibb' },
  { w: 'chot', kind: 'rune', pattern: 'ch', tiles: ['ch', 'o', 't'], targetTileIdx: 0, options: ['shot', 'cot'], azureRef: 'chott' },
  { w: 'chup', kind: 'rune', pattern: 'ch', tiles: ['ch', 'u', 'p'], targetTileIdx: 0, options: ['shup', 'cup'], azureRef: 'chupp' },
];

export const W2_L1_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'World 2, Level 1: Ashgate Outpost',
    subtitle: 'Opening Cutscene',
    beats: [
      {
        id: 'w2-l01-open-v1-1',
        image: '/src/assets/images/cutscene_w2_l1_opening_1797259264866.jpg',
        motion: 'zoom',
        durationMs: 10000,
        speaker: 'The Rift Warden',
        voiceText:
          'Welcome to the Sunken Foundry, Runner. A new breach just split the obsidian cliffs above Ashgate Outpost, and fast Cinder Imps are sprinting down the stone road in tight packs.',
        captions: [
          'Breach at Ashgate Outpost, the border of World 2: The Sunken Foundry.',
          'Fast Cinder Imps are sprinting down the ash road in tight packs.',
        ],
        accent: 'violet',
        voiceStyle:
          'Focused, steady veteran guardian briefing a capable teenage partner at a volcanic fortress gate.',
      },
      {
        id: 'w2-l01-open-v1-2',
        image: '/src/assets/images/cutscene_w2_l1_opening_1797259264866.jpg',
        motion: 'pan',
        durationMs: 11000,
        speaker: 'The Rift Warden',
        voiceText:
          'Cinder Imps shrug off half of frost slows, so bring your full World One roster: chain lightning with Tesla Spires and blast clusters with Ember Cannons. Lock sh and ch digraphs in the Forge to seal the gate.',
        captions: [
          'Cinder Imps resist half of slows. Use Tesla Spires and Ember Cannons against packs.',
          'Fill the sh and ch Rift Locks in the Forge to unlock the Final Wave.',
        ],
        accent: 'cyan',
        voiceStyle:
          'Confident, tactical mentor giving clear, direct battlefield guidance.',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Ashgate Outpost: Rift Sealed',
    subtitle: 'Victory Cutscene',
    beats: [
      {
        id: 'w2-l01-vic-v1-1',
        image: '/src/assets/images/cutscene_w2_l1_victory_1797259264254.jpg',
        motion: 'lift',
        durationMs: 10000,
        speaker: 'The Rift Warden',
        voiceText:
          'Ashgate Outpost is ours, Runner! Your clean sh and ch reads locked the fissure down before the Cinder Imps could torch the Anchor.',
        captions: [
          'Ashgate Outpost is secure! The Cinder Imp breach is sealed.',
          'Clean sh and ch digraph reads held the foundry border.',
        ],
        accent: 'cyan',
        voiceStyle:
          'Warm, proud veteran guardian celebrating a crisp opening win in World 2.',
      },
      {
        id: 'w2-l01-vic-v1-2',
        image: '/src/assets/images/cutscene_w2_l1_victory_1797259264254.jpg',
        motion: 'zoom',
        durationMs: 10000,
        speaker: 'The Rift Warden',
        voiceText:
          'Look past the iron arch. The smelters deeper in the gorge are roaring, and armored Shieldbearers are marching across Smelter Causeway. Our engineers are finishing the Rail Turret for what comes next.',
        captions: [
          'Deeper inside the Sunken Foundry, armored Shieldbearers guard Smelter Causeway.',
          'Next stage ahead: Smelter Causeway (Rail Turret unlock).',
        ],
        accent: 'violet',
        voiceStyle:
          'Steady, watchful guardian looking ahead toward the glowing smelters.',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'Ashgate Breached',
    subtitle: 'Defeat Cutscene',
    beats: [
      {
        id: 'w2-l01-def-v1-1',
        image: '/src/assets/images/cutscene_w2_defeat_breach_1797259262305.jpg',
        motion: 'zoom',
        durationMs: 9500,
        speaker: 'The Rift Warden',
        voiceText:
          'The Cinder Imps outran our frost line and cracked the Anchor. Shake it off, Runner. Pair a Tesla Spire with an Ember Cannon at the center hairpin and drop Spike Pits along the bends next run.',
        captions: [
          'The Cinder Imps slipped past the line and hit the Anchor.',
          'Tip: pair Tesla Spires with Ember Cannons at the bends, then try again.',
        ],
        accent: 'crimson',
        voiceStyle:
          'Calm, encouraging mentor offering a clear tactical tip with zero blame.',
      },
    ],
  },
};

export const W2_LEVEL1: LevelConfig = {
  id: 'w2-l1',
  num: 1,
  worldId: 'w2',
  worldName: 'World 2: The Sunken Foundry',
  name: 'Ashgate Outpost',
  headline: 'Hold the Gate at Ashgate Outpost',
  description:
    'The Sunken Foundry opens with a volcanic breach. Fast Cinder Imps resist half of slow effects and sprint in tight packs. Master sh and ch digraphs alongside your full World 1 defender roster.',
  enemiesSummary: 'Cinder Imps, Rift Bats, and Bramble Stalkers',
  wordsSummary: 'sh and ch digraphs, plus runes',
  rewardSummary: 'Smelter Causeway road opens ahead',
  nextLevelId: 'w2-l2',
  vowels: ['sh', 'ch'],
  defenders: ['archer', 'spike', 'golem', 'frost', 'ember', 'tesla'],
  runeRate: 0.28,
  startCrystals: 225,
  waveEvery: 8,
  anchor: 20,
  minWaves: 6,
  bonusSurgeWaves: 3,
  mastery: {
    window: 11,
    need: 10,
  },
  endless: {
    hpStep: 0.14,
    countStep: 0.14,
  },
  finalBoost: 1.25,
  balance: { easy: 0.363, normal: 0.477, hard: 0.357, expert: 0.459 },
  hasWalkthrough: false,
  freePlacement: true,
  noBuildZones: [],
  noBuildPolys: [
    // Molten lava lake and volcanic cliffs along right edge
    { points: [[0.71, 0.0], [1.0, 0.0], [1.0, 0.66], [0.86, 0.52], [0.81, 0.24], [0.69, 0.13]], label: 'Molten lava' },
    // Top-left rift cliffs and upper foundry skyline
    { points: [[0.0, 0.0], [0.42, 0.0], [0.36, 0.15], [0.18, 0.38], [0.0, 0.54]], label: 'Volcanic cliff' },
    { points: [[0.40, 0.0], [0.73, 0.0], [0.68, 0.12], [0.40, 0.12]], label: 'Factory cliff' },
    // Bottom-left molten lava gorge
    { points: [[0.0, 0.56], [0.15, 0.68], [0.27, 0.90], [0.24, 1.0], [0.0, 1.0]], label: 'Molten lava' },
    // Anchor camp tents bottom-right
    { points: [[0.75, 0.70], [1.0, 0.66], [1.0, 1.0], [0.70, 1.0]], label: 'Anchor camp' },
  ],
  backdropImage: '/src/assets/images/cutscene_w2_l1_opening_1797259264866.jpg',
  pathUv: [
    [0.215, 0.275],
    [0.285, 0.335],
    [0.385, 0.345],
    [0.495, 0.280],
    [0.585, 0.245],
    [0.665, 0.275],
    [0.700, 0.355],
    [0.655, 0.435],
    [0.555, 0.490],
    [0.435, 0.525],
    [0.345, 0.575],
    [0.305, 0.665],
    [0.345, 0.745],
    [0.440, 0.785],
    [0.545, 0.765],
    [0.640, 0.715],
    [0.730, 0.720],
    [0.805, 0.765],
  ],
  riverUv: [
    [0.74, 0.12],
    [0.82, 0.20],
    [0.88, 0.31],
    [0.92, 0.44],
    [0.94, 0.56],
    [0.97, 0.68],
  ],
  riftUv: [0.205, 0.235],
  campUv: [0.845, 0.795],
  wardenUv: [0.790, 0.790],
  pads: [
    { id: 'a_t1', kind: 'tower', u: 0.495, v: 0.190 },
    { id: 'a_t2', kind: 'tower', u: 0.628, v: 0.180 },
    { id: 'a_t3', kind: 'tower', u: 0.608, v: 0.335 },
    { id: 'a_t4', kind: 'tower', u: 0.464, v: 0.435 },
    { id: 'a_t5', kind: 'tower', u: 0.758, v: 0.420 },
    { id: 'a_t6', kind: 'tower', u: 0.288, v: 0.520 },
    { id: 'a_t7', kind: 'tower', u: 0.400, v: 0.655 },
    { id: 'a_t8', kind: 'tower', u: 0.578, v: 0.645 },
    { id: 'a_t9', kind: 'tower', u: 0.703, v: 0.630 },
    { id: 'a_t10', kind: 'tower', u: 0.515, v: 0.885 },
    { id: 'a_r1', kind: 'trail', u: 0.495, v: 0.280 },
    { id: 'a_r2', kind: 'trail', u: 0.555, v: 0.490 },
    { id: 'a_r3', kind: 'trail', u: 0.305, v: 0.665 },
    { id: 'a_r4', kind: 'trail', u: 0.640, v: 0.715 },
  ],
  waves: [
    {
      hp: 1.0,
      groups: [
        { type: 'cinderimp', count: 12, gap: 0.78 },
        { type: 'bramble', count: 4, gap: 3.0, delay: 5.5 },
      ],
    },
    {
      hp: 1.15,
      groups: [
        { type: 'cinderimp', count: 16, gap: 0.65 },
        { type: 'bat', count: 10, gap: 0.95, delay: 5 },
        { type: 'bramble', count: 5, gap: 2.6, delay: 10.5 },
      ],
    },
    {
      hp: 1.35,
      groups: [
        { type: 'cinderimp', count: 20, gap: 0.56 },
        { type: 'splitter', count: 5, gap: 2.6, delay: 4.5 },
        { type: 'bat', count: 12, gap: 0.85, delay: 10.5 },
      ],
    },
    {
      hp: 1.58,
      groups: [
        { type: 'cinderimp', count: 24, gap: 0.5 },
        { type: 'brute', count: 3, gap: 3.3, delay: 4.5 },
        { type: 'splitter', count: 6, gap: 2.4, delay: 9.5 },
        { type: 'bramble', count: 6, gap: 2.1, delay: 14 },
      ],
    },
    {
      hp: 1.84,
      groups: [
        { type: 'cinderimp', count: 28, gap: 0.46 },
        { type: 'brute', count: 4, gap: 2.9, delay: 4 },
        { type: 'bat', count: 15, gap: 0.74, delay: 8.5 },
        { type: 'splitter', count: 7, gap: 2.2, delay: 13.5 },
      ],
    },
    {
      hp: 2.12,
      groups: [
        { type: 'cinderimp', count: 32, gap: 0.42 },
        { type: 'brute', count: 5, gap: 2.65, delay: 3.5 },
        { type: 'bat', count: 18, gap: 0.68, delay: 8.5 },
        { type: 'splitter', count: 8, gap: 2.0, delay: 13.5 },
      ],
    },
  ],
  realWords: W2_L1_REAL_WORDS,
  runes: W2_L1_RUNES,
  cutscenes: W2_L1_CUTSCENES,
};

// ---------------------------------------------------------------------------
// World 2 · Level 2: Smelter Causeway (th, wh, -ck Digraphs + Shieldbearer + Rail Turret)
// ---------------------------------------------------------------------------
export const W2_L2_REAL_WORDS: WordEntry[] = [
  // th digraph (unvoiced & voiced, initial & final)
  { w: 'thin', kind: 'real', pattern: 'th', tiles: ['th', 'i', 'n'], targetTileIdx: 0, options: ['tin', 'fin'], es: 'delgado' },
  { w: 'path', kind: 'real', pattern: 'th', tiles: ['p', 'a', 'th'], targetTileIdx: 2, options: ['pat', 'pan'], es: 'sendero' },
  { w: 'bath', kind: 'real', pattern: 'th', tiles: ['b', 'a', 'th'], targetTileIdx: 2, options: ['bat', 'bag'], es: 'baño' },
  { w: 'math', kind: 'real', pattern: 'th', tiles: ['m', 'a', 'th'], targetTileIdx: 2, options: ['mat', 'map'], es: 'matemáticas' },
  { w: 'moth', kind: 'real', pattern: 'th', tiles: ['m', 'o', 'th'], targetTileIdx: 2, options: ['mop', 'lot'], es: 'polilla' },
  { w: 'with', kind: 'real', pattern: 'th', tiles: ['w', 'i', 'th'], targetTileIdx: 2, options: ['win', 'wig'], es: 'con' },
  { w: 'that', kind: 'real', pattern: 'th', tiles: ['th', 'a', 't'], targetTileIdx: 0, options: ['hat', 'cat'], es: 'ese' },
  { w: 'then', kind: 'real', pattern: 'th', tiles: ['th', 'e', 'n'], targetTileIdx: 0, options: ['ten', 'den'], es: 'entonces' },
  // wh digraph
  { w: 'whip', kind: 'real', pattern: 'wh', tiles: ['wh', 'i', 'p'], targetTileIdx: 0, options: ['rip', 'tip'], es: 'látigo' },
  { w: 'when', kind: 'real', pattern: 'wh', tiles: ['wh', 'e', 'n'], targetTileIdx: 0, options: ['hen', 'pen'], es: 'cuándo' },
  { w: 'whiz', kind: 'real', pattern: 'wh', tiles: ['wh', 'i', 'z'], targetTileIdx: 0, options: ['zip', 'win'], es: 'genio' },
  { w: 'whim', kind: 'real', pattern: 'wh', tiles: ['wh', 'i', 'm'], targetTileIdx: 0, options: ['rim', 'him'], es: 'capricho' },
  { w: 'wham', kind: 'real', pattern: 'wh', tiles: ['wh', 'a', 'm'], targetTileIdx: 0, options: ['jam', 'ram'], es: 'golpe fuerte' },
  { w: 'which', kind: 'real', pattern: 'wh', tiles: ['wh', 'i', 'ch'], targetTileIdx: 0, options: ['rich', 'wish'], es: 'cuál' },
  // -ck digraph
  { w: 'lock', kind: 'real', pattern: 'ck', tiles: ['l', 'o', 'ck'], targetTileIdx: 2, options: ['log', 'lot'], es: 'cerradura' },
  { w: 'rock', kind: 'real', pattern: 'ck', tiles: ['r', 'o', 'ck'], targetTileIdx: 2, options: ['rod', 'rot'], es: 'roca', cognate: true },
  { w: 'dock', kind: 'real', pattern: 'ck', tiles: ['d', 'o', 'ck'], targetTileIdx: 2, options: ['dot', 'dog'], es: 'muelle' },
  { w: 'back', kind: 'real', pattern: 'ck', tiles: ['b', 'a', 'ck'], targetTileIdx: 2, options: ['bag', 'bat'], es: 'espalda' },
  { w: 'deck', kind: 'real', pattern: 'ck', tiles: ['d', 'e', 'ck'], targetTileIdx: 2, options: ['den', 'red'], es: 'cubierta' },
  { w: 'kick', kind: 'real', pattern: 'ck', tiles: ['k', 'i', 'ck'], targetTileIdx: 2, options: ['kid', 'kit'], es: 'patear' },
  { w: 'luck', kind: 'real', pattern: 'ck', tiles: ['l', 'u', 'ck'], targetTileIdx: 2, options: ['lug', 'rug'], es: 'suerte' },
  { w: 'pack', kind: 'real', pattern: 'ck', tiles: ['p', 'a', 'ck'], targetTileIdx: 2, options: ['pan', 'pad'], es: 'paquete', cognate: true },
];

export const W2_L2_RUNES: WordEntry[] = [
  { w: 'thab', kind: 'rune', pattern: 'th', tiles: ['th', 'a', 'b'], targetTileIdx: 0, options: ['tab', 'cab'], azureRef: 'thabb' },
  { w: 'thip', kind: 'rune', pattern: 'th', tiles: ['th', 'i', 'p'], targetTileIdx: 0, options: ['tip', 'ship'], azureRef: 'thipp' },
  { w: 'thog', kind: 'rune', pattern: 'th', tiles: ['th', 'o', 'g'], targetTileIdx: 0, options: ['fog', 'log'], azureRef: 'thogg' },
  { w: 'whep', kind: 'rune', pattern: 'wh', tiles: ['wh', 'e', 'p'], targetTileIdx: 0, options: ['bep', 'web'], azureRef: 'whepp' },
  { w: 'whib', kind: 'rune', pattern: 'wh', tiles: ['wh', 'i', 'b'], targetTileIdx: 0, options: ['kib', 'rib'], azureRef: 'whibb' },
  { w: 'whum', kind: 'rune', pattern: 'wh', tiles: ['wh', 'u', 'm'], targetTileIdx: 0, options: ['hum', 'sum'], azureRef: 'whumm', noSpeak: true },
  { w: 'teck', kind: 'rune', pattern: 'ck', tiles: ['t', 'e', 'ck'], targetTileIdx: 2, options: ['ten', 'teg'], azureRef: 'teck' },
  { w: 'bick', kind: 'rune', pattern: 'ck', tiles: ['b', 'i', 'ck'], targetTileIdx: 2, options: ['big', 'bit'], azureRef: 'bick' },
  { w: 'zock', kind: 'rune', pattern: 'ck', tiles: ['z', 'o', 'ck'], targetTileIdx: 2, options: ['zot', 'zod'], azureRef: 'zock' },
];

export const W2_L2_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'World 2, Level 2: Smelter Causeway',
    subtitle: 'Opening Cutscene',
    beats: [
      {
        id: 'w2-l02-open-v1-1',
        image: '/src/assets/images/cutscene_w2_l2_opening_1795606912950.jpg',
        motion: 'zoom',
        durationMs: 10000,
        speaker: 'The Rift Warden',
        voiceText:
          'Welcome to Smelter Causeway, Runner. Heavily armored Shieldbearers are marching across the iron viaduct, and their forged shields block almost half of normal damage.',
        captions: [
          'Armored Shieldbearers are marching across Smelter Causeway.',
          'Their forged iron shields block nearly half of standard tower hits.',
        ],
        accent: 'violet',
        voiceStyle:
          'Steady, focused veteran guardian briefing a teenage partner above a volcanic iron bridge.',
      },
      {
        id: 'w2-l02-open-v1-2',
        image: '/src/assets/images/cutscene_w2_l2_opening_1795606912950.jpg',
        motion: 'pan',
        durationMs: 11000,
        speaker: 'The Rift Warden',
        voiceText:
          'Our foundry engineers finished the Rail Turret just in time. Its electromagnetic rounds punch straight through heavy armor. Use the Loadout button below to pick your six active defenders, and lock th, wh, and ck in the Forge.',
        captions: [
          'New tower unlocked: Rail Turret pierces heavy enemy armor on ground and air.',
          'Use the Loadout picker below to customize 6 active towers, and seal th, wh, and -ck.',
        ],
        accent: 'cyan',
        voiceStyle:
          'Confident, tactical mentor giving clear, direct battlefield guidance.',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Smelter Causeway: Rift Sealed',
    subtitle: 'Victory Cutscene',
    beats: [
      {
        id: 'w2-l02-vic-v1-1',
        image: '/src/assets/images/cutscene_w2_l2_victory_1795606914624.jpg',
        motion: 'lift',
        durationMs: 10000,
        speaker: 'The Rift Warden',
        voiceText:
          'Smelter Causeway is clear! Your Rail Turrets punched straight through the Shieldbearer column, and your clean th, wh, and ck reads locked the viaduct breach down tight.',
        captions: [
          'Smelter Causeway is clear! The armored Shieldbearer column is broken.',
          'Your sharp th, wh, and -ck reads sealed the viaduct Rift.',
        ],
        accent: 'cyan',
        voiceStyle:
          'Warm, proud veteran guardian celebrating a strong victory on the lava viaduct.',
      },
      {
        id: 'w2-l02-vic-v1-2',
        image: '/src/assets/images/cutscene_w2_l2_victory_1795606914624.jpg',
        motion: 'zoom',
        durationMs: 10000,
        speaker: 'The Rift Warden',
        voiceText:
          'Look past the smokestacks ahead. The high iron bridges of Ironrift Crossing are swarming with armored flying Shriekers. Keep those Rail Turrets and Tesla Spires tuned up for the skies.',
        captions: [
          'Ahead rise the high foundry bridges of Ironrift Crossing.',
          'Next stage ahead: Ironrift Crossing (armored Rift Shriekers + L and R blends).',
        ],
        accent: 'violet',
        voiceStyle:
          'Steady, watchful guardian looking ahead toward the towering foundry stacks.',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'Causeway Breached',
    subtitle: 'Defeat Cutscene',
    beats: [
      {
        id: 'w2-l02-def-v1-1',
        image: '/src/assets/images/cutscene_w2_defeat_breach_1797259262305.jpg',
        motion: 'zoom',
        durationMs: 9500,
        speaker: 'The Rift Warden',
        voiceText:
          'The Shieldbearers shrugged off light fire and pushed through to the Anchor. Shake it off, Runner. Place a Rail Turret inside the center viaduct bend and upgrade it to Piercing Rail or Shatter Coil next run.',
        captions: [
          'The armored Shieldbearers broke through to the Anchor.',
          'Tip: place a Rail Turret inside the center bend to punch through armor, then try again.',
        ],
        accent: 'crimson',
        voiceStyle:
          'Calm, encouraging mentor offering a clear tactical tip with zero blame.',
      },
    ],
  },
};

export const W2_LEVEL2: LevelConfig = {
  id: 'w2-l2',
  num: 2,
  worldId: 'w2',
  worldName: 'World 2: The Sunken Foundry',
  name: 'Smelter Causeway',
  headline: 'Break the Armor at Smelter Causeway',
  description:
    'Heavily armored Shieldbearers march across the iron viaduct while blocking nearly half of normal tower damage. Deploy the new electromagnetic Rail Turret and customize your 6-tower Loadout while mastering th, wh, and -ck digraphs.',
  enemiesSummary: 'Shieldbearers, Cinder Imps, and Bramble Stalkers',
  wordsSummary: 'th, wh, and -ck digraphs, plus runes',
  rewardSummary: 'Rail Turret + Side Loadout Selector unlocked',
  nextLevelId: 'w2-l3',
  vowels: ['th', 'wh', 'ck'],
  defenders: ['archer', 'spike', 'golem', 'frost', 'ember', 'tesla', 'rail'],
  runeRate: 0.28,
  startCrystals: 245,
  waveEvery: 8,
  anchor: 20,
  minWaves: 6,
  bonusSurgeWaves: 3,
  mastery: {
    window: 8,
    need: 7,
  },
  endless: {
    hpStep: 0.15,
    countStep: 0.14,
  },
  finalBoost: 1.25,
  balance: { easy: 0.20, normal: 0.282, hard: 0.303, expert: 0.41 },
  hasWalkthrough: false,
  freePlacement: true,
  noBuildZones: [],
  noBuildPolys: [
    // Upper molten lava chasm & cross-bridge beneath the viaduct
    { points: [[0.39, 0.34], [0.64, 0.28], [0.65, 0.42], [0.43, 0.48]], label: 'Molten lava' },
    // Lower molten lava basin, bridge pillars & smelter pipes
    { points: [[0.48, 0.50], [0.70, 0.44], [0.84, 0.64], [0.50, 0.72]], label: 'Molten lava' },
    // Bottom molten lava river under the lower arch bridge
    { points: [[0.58, 0.76], [0.74, 0.76], [0.74, 1.0], [0.56, 1.0]], label: 'Molten lava' },
    // Far-right lava lake and volcanic cliff wall
    { points: [[0.79, 0.0], [1.0, 0.0], [1.0, 0.66], [0.85, 0.46], [0.80, 0.20], [0.70, 0.12]], label: 'Molten lava' },
    // Top-left rift cliff, brass smelter pipes, and background skyline
    { points: [[0.0, 0.0], [0.42, 0.0], [0.42, 0.20], [0.22, 0.32], [0.16, 0.50], [0.0, 0.54]], label: 'Foundry cliff' },
    { points: [[0.42, 0.0], [0.76, 0.0], [0.70, 0.12], [0.42, 0.12]], label: 'Foundry cliff' },
  ],
  backdropImage: '/src/assets/images/cutscene_w2_l2_opening_1795606912950.jpg',
  pathUv: [
    [0.215, 0.270],
    [0.285, 0.335],
    [0.385, 0.340],
    [0.495, 0.275],
    [0.585, 0.245],
    [0.665, 0.275],
    [0.700, 0.350],
    [0.660, 0.425],
    [0.560, 0.480],
    [0.440, 0.525],
    [0.345, 0.575],
    [0.310, 0.655],
    [0.350, 0.740],
    [0.440, 0.785],
    [0.545, 0.760],
    [0.640, 0.715],
    [0.730, 0.720],
    [0.810, 0.765],
  ],
  riverUv: [
    [0.73, 0.13],
    [0.85, 0.22],
    [0.91, 0.36],
    [0.91, 0.50],
    [0.81, 0.59],
    [0.66, 0.88],
  ],
  riftUv: [0.205, 0.235],
  campUv: [0.900, 0.785],
  wardenUv: [0.805, 0.785],
  pads: [
    { id: 'sc_t1', kind: 'tower', u: 0.495, v: 0.190 },
    { id: 'sc_t2', kind: 'tower', u: 0.628, v: 0.180 },
    { id: 'sc_t3', kind: 'tower', u: 0.728, v: 0.230 },
    { id: 'sc_t4', kind: 'tower', u: 0.758, v: 0.418 },
    { id: 'sc_t5', kind: 'tower', u: 0.287, v: 0.520 },
    { id: 'sc_t6', kind: 'tower', u: 0.223, v: 0.663 },
    { id: 'sc_t7', kind: 'tower', u: 0.398, v: 0.655 },
    { id: 'sc_t8', kind: 'tower', u: 0.256, v: 0.805 },
    { id: 'sc_t9', kind: 'tower', u: 0.366, v: 0.875 },
    { id: 'sc_t10', kind: 'tower', u: 0.515, v: 0.883 },
    { id: 'sc_r1', kind: 'trail', u: 0.495, v: 0.275 },
    { id: 'sc_r2', kind: 'trail', u: 0.560, v: 0.480 },
    { id: 'sc_r3', kind: 'trail', u: 0.310, v: 0.655 },
    { id: 'sc_r4', kind: 'trail', u: 0.640, v: 0.715 },
  ],
  waves: [
    {
      hp: 1.0,
      groups: [
        { type: 'shieldbearer', count: 5, gap: 3.1 },
        { type: 'cinderimp', count: 10, gap: 0.82, delay: 5 },
      ],
    },
    {
      hp: 1.15,
      groups: [
        { type: 'shieldbearer', count: 7, gap: 2.7 },
        { type: 'cinderimp', count: 14, gap: 0.68, delay: 4 },
        { type: 'bat', count: 10, gap: 0.95, delay: 9.5 },
      ],
    },
    {
      hp: 1.35,
      groups: [
        { type: 'shieldbearer', count: 9, gap: 2.35 },
        { type: 'bramble', count: 6, gap: 2.4, delay: 4.5 },
        { type: 'cinderimp', count: 16, gap: 0.58, delay: 10 },
      ],
    },
    {
      hp: 1.58,
      groups: [
        { type: 'shieldbearer', count: 11, gap: 2.1 },
        { type: 'splitter', count: 5, gap: 2.6, delay: 4 },
        { type: 'bat', count: 13, gap: 0.78, delay: 9 },
        { type: 'cinderimp', count: 18, gap: 0.52, delay: 13.5 },
      ],
    },
    {
      hp: 1.84,
      groups: [
        { type: 'shieldbearer', count: 13, gap: 1.9 },
        { type: 'brute', count: 3, gap: 3.1, delay: 4 },
        { type: 'cinderimp', count: 22, gap: 0.48, delay: 8.5 },
        { type: 'splitter', count: 6, gap: 2.25, delay: 13 },
      ],
    },
    {
      hp: 2.12,
      groups: [
        { type: 'shieldbearer', count: 15, gap: 1.75 },
        { type: 'brute', count: 4, gap: 2.8, delay: 3.5 },
        { type: 'bat', count: 16, gap: 0.7, delay: 8 },
        { type: 'cinderimp', count: 26, gap: 0.44, delay: 12.5 },
        { type: 'splitter', count: 7, gap: 2.1, delay: 16.5 },
      ],
    },
  ],
  realWords: W2_L2_REAL_WORDS,
  runes: W2_L2_RUNES,
  cutscenes: W2_L2_CUTSCENES,
};

export const W2_L3_REAL_WORDS: WordEntry[] = [
  // bl blend (6)
  { w: 'black', kind: 'real', pattern: 'bl', tiles: ['bl', 'a', 'ck'], targetTileIdx: 0, options: ['back', 'block'], es: 'negro' },
  { w: 'block', kind: 'real', pattern: 'bl', tiles: ['bl', 'o', 'ck'], targetTileIdx: 0, options: ['lock', 'black'], es: 'bloque', cognate: true },
  { w: 'blip', kind: 'real', pattern: 'bl', tiles: ['bl', 'i', 'p'], targetTileIdx: 0, options: ['lip', 'blob'], es: 'punto en el radar' },
  { w: 'blob', kind: 'real', pattern: 'bl', tiles: ['bl', 'o', 'b'], targetTileIdx: 0, options: ['bob', 'blot'], es: 'gota espesa' },
  { w: 'blot', kind: 'real', pattern: 'bl', tiles: ['bl', 'o', 't'], targetTileIdx: 0, options: ['lot', 'blob'], es: 'mancha' },
  { w: 'blush', kind: 'real', pattern: 'bl', tiles: ['bl', 'u', 'sh'], targetTileIdx: 0, options: ['gush', 'rush'], es: 'sonrojarse' },
  // cl blend (6)
  { w: 'clap', kind: 'real', pattern: 'cl', tiles: ['cl', 'a', 'p'], targetTileIdx: 0, options: ['cap', 'clip'], es: 'aplaudir' },
  { w: 'clip', kind: 'real', pattern: 'cl', tiles: ['cl', 'i', 'p'], targetTileIdx: 0, options: ['lip', 'clap'], es: 'sujetador', cognate: true },
  { w: 'clock', kind: 'real', pattern: 'cl', tiles: ['cl', 'o', 'ck'], targetTileIdx: 0, options: ['lock', 'clog'], es: 'reloj' },
  { w: 'club', kind: 'real', pattern: 'cl', tiles: ['cl', 'u', 'b'], targetTileIdx: 0, options: ['cub', 'clog'], es: 'club', cognate: true },
  { w: 'clam', kind: 'real', pattern: 'cl', tiles: ['cl', 'a', 'm'], targetTileIdx: 0, options: ['ram', 'clap'], es: 'almeja' },
  { w: 'clog', kind: 'real', pattern: 'cl', tiles: ['cl', 'o', 'g'], targetTileIdx: 0, options: ['log', 'clock'], es: 'atascar' },
  // fr blend (6)
  { w: 'frog', kind: 'real', pattern: 'fr', tiles: ['fr', 'o', 'g'], targetTileIdx: 0, options: ['fog', 'frock'], es: 'rana' },
  { w: 'fresh', kind: 'real', pattern: 'fr', tiles: ['fr', 'e', 'sh'], targetTileIdx: 0, options: ['mesh', 'fret'], es: 'fresco', cognate: true },
  { w: 'fret', kind: 'real', pattern: 'fr', tiles: ['fr', 'e', 't'], targetTileIdx: 0, options: ['met', 'frog'], es: 'preocuparse' },
  { w: 'frock', kind: 'real', pattern: 'fr', tiles: ['fr', 'o', 'ck'], targetTileIdx: 0, options: ['rock', 'frog'], es: 'túnica' },
  // gr blend (6)
  { w: 'grab', kind: 'real', pattern: 'gr', tiles: ['gr', 'a', 'b'], targetTileIdx: 0, options: ['gab', 'grub'], es: 'agarrar' },
  { w: 'grin', kind: 'real', pattern: 'gr', tiles: ['gr', 'i', 'n'], targetTileIdx: 0, options: ['fin', 'grip'], es: 'sonrisa amplia' },
  { w: 'grip', kind: 'real', pattern: 'gr', tiles: ['gr', 'i', 'p'], targetTileIdx: 0, options: ['rip', 'grin'], es: 'agarre' },
  { w: 'grit', kind: 'real', pattern: 'gr', tiles: ['gr', 'i', 't'], targetTileIdx: 0, options: ['bit', 'grid'], es: 'determinación' },
  { w: 'grub', kind: 'real', pattern: 'gr', tiles: ['gr', 'u', 'b'], targetTileIdx: 0, options: ['cub', 'grab'], es: 'larva' },
  { w: 'grid', kind: 'real', pattern: 'gr', tiles: ['gr', 'i', 'd'], targetTileIdx: 0, options: ['rid', 'grit'], es: 'red' },
];

export const W2_L3_RUNES: WordEntry[] = [
  { w: 'blap', kind: 'rune', pattern: 'bl', tiles: ['bl', 'a', 'p'], targetTileIdx: 0, options: ['bap', 'blip'], azureRef: 'blapp' },
  { w: 'bleg', kind: 'rune', pattern: 'bl', tiles: ['bl', 'e', 'g'], targetTileIdx: 0, options: ['beg', 'blug'], azureRef: 'blegg' },
  { w: 'clep', kind: 'rune', pattern: 'cl', tiles: ['cl', 'e', 'p'], targetTileIdx: 0, options: ['clap', 'clip'], azureRef: 'clepp' },
  { w: 'clug', kind: 'rune', pattern: 'cl', tiles: ['cl', 'u', 'g'], targetTileIdx: 0, options: ['clog', 'club'], azureRef: 'clugg' },
  { w: 'frab', kind: 'rune', pattern: 'fr', tiles: ['fr', 'a', 'b'], targetTileIdx: 0, options: ['frib', 'frop'], azureRef: 'frabb' },
  { w: 'frep', kind: 'rune', pattern: 'fr', tiles: ['fr', 'e', 'p'], targetTileIdx: 0, options: ['fret', 'frop'], azureRef: 'frepp' },
  { w: 'grem', kind: 'rune', pattern: 'gr', tiles: ['gr', 'e', 'm'], targetTileIdx: 0, options: ['grin', 'grub'], azureRef: 'gremm' },
  { w: 'grob', kind: 'rune', pattern: 'gr', tiles: ['gr', 'o', 'b'], targetTileIdx: 0, options: ['grab', 'grub'], azureRef: 'grob' },
];

export const W2_L3_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'WORLD 2 · LEVEL 3 · IRONRIFT CROSSING',
    subtitle: 'Armored Flyers Above the Molten Gorge',
    beats: [
      {
        id: 'w2-l03-open-v1-1',
        image: '/src/assets/images/cutscene_w2_l3_opening_1795608966519.jpg',
        motion: 'zoom',
        durationMs: 7400,
        speaker: 'THE RIFT WARDEN',
        voiceStyle: 'Focused, urgent, grounded veteran guardian warning a teenage recruit about armored airborne enemies.',
        voiceText:
          'Eyes up, Runner! Armored Rift Shriekers are diving straight across Ironrift Crossing. They fly right over Spike Pits and Stone Golems, and their steel plates shrug off light arrows.',
        captions: [
          'Armored Rift Shriekers dive straight across Ironrift Crossing.',
          'They fly over ground traps and deflect light arrows with steel plates.',
        ],
        accent: 'violet',
      },
      {
        id: 'w2-l03-open-v1-2',
        image: '/src/assets/images/cutscene_w2_l3_opening_1795608966519.jpg',
        motion: 'pan',
        durationMs: 7400,
        speaker: 'THE RIFT WARDEN',
        voiceStyle: 'Steady, tactical, encouraging mentor preparing a recruit for a combined air and ground defense.',
        voiceText:
          'Pair Rail Turrets and Tesla Spires across the central island to lock down the skies. Decode clean b l, c l, f r, and g r blends in the Rune Forge to unlock the Final Wave.',
        captions: [
          'Pair Rail Turrets and Tesla Spires on the center island to lock the skies.',
          'Seal the bl, cl, fr, and gr locks in the Forge to open the Final Wave.',
        ],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'IRONRIFT CROSSING SECURED',
    subtitle: 'Skies Cleared Across the Foundry Gorge',
    beats: [
      {
        id: 'w2-l03-vic-v1-1',
        image: '/src/assets/images/cutscene_w2_l3_victory_1795608966935.jpg',
        motion: 'lift',
        durationMs: 7200,
        speaker: 'THE RIFT WARDEN',
        voiceStyle: 'Warm, proud, grounded mentor celebrating a clean anti-air victory.',
        voiceText:
          'Ironrift Crossing is clear! The armored Shrieker flock broke apart over the gorge, and your steady blend reads kept our air grid locked tight.',
        captions: [
          'Ironrift Crossing is clear! The armored Shriekers broke above the gorge.',
          'Your clean bl, cl, fr, and gr reads kept the anti-air grid locked.',
        ],
        accent: 'cyan',
      },
      {
        id: 'w2-l03-vic-v1-2',
        image: '/src/assets/images/cutscene_w2_l3_victory_1795608966935.jpg',
        motion: 'zoom',
        durationMs: 7000,
        speaker: 'THE RIFT WARDEN',
        voiceStyle: 'Calm, resolute veteran looking across the bridge toward the fortress ahead.',
        voiceText:
          'Ahead stands Crucible Bastion, the last fortified gate before the Furnace Core. Catch your breath, Runner. The foundry is throwing everything it has left at us.',
        captions: [
          'Ahead burns Crucible Bastion, the final barrier before the Furnace Core.',
          'Level 3 cleared. Crucible Bastion lies ahead.',
        ],
        accent: 'violet',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'THE SKYBRIDGE FELL',
    subtitle: 'Adjust Your Anti-Air Grid and Try Again',
    beats: [
      {
        id: 'w2-l03-def-v1-1',
        image: '/src/assets/images/cutscene_w2_defeat_breach_1797259262305.jpg',
        motion: 'zoom',
        durationMs: 6800,
        speaker: 'THE RIFT WARDEN',
        voiceStyle: 'Calm, supportive, steady mentor giving clear tactical advice after a tough run.',
        voiceText:
          'The armored Shriekers slipped past the skybridge and struck the Anchor. Try pairing Rail Turrets and Tesla Spires on the central pads with a Frost Totem to slow the flock.',
        captions: [
          'The armored Shriekers slipped through and struck the Anchor.',
          'Tip: pair Rail Turrets and Tesla Spires on the center pads with Frost Totem.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

export const W2_LEVEL3: LevelConfig = {
  id: 'w2-l3',
  worldId: 'w2',
  num: 3,
  worldName: 'World 2: The Sunken Foundry',
  name: 'Ironrift Crossing',
  headline: 'Lock the Skies at Ironrift Crossing',
  description:
    'Armored Rift Shriekers surge overhead across the foundry gorge, flying past ground traps while Shieldbearers press the bridges below. Decode initial L-blends and R-blends cleanly to keep your anti-air grid online.',
  enemiesSummary: 'Rift Shriekers (Armored Flyers), Shieldbearers, and Cinder Imps',
  wordsSummary: 'L-blends and R-blends (bl, cl, fr, gr) + runes',
  rewardSummary: 'Crucible Bastion path opens ahead',
  nextLevelId: 'w2-l4',
  vowels: ['bl', 'cl', 'fr', 'gr'],
  defenders: ['archer', 'spike', 'golem', 'frost', 'ember', 'tesla', 'rail'],
  runeRate: 0.32,
  startCrystals: 255,
  waveEvery: 8,
  anchor: 20,
  minWaves: 6,
  bonusSurgeWaves: 3,
  mastery: {
    window: 8,
    need: 7,
  },
  endless: {
    hpStep: 0.15,
    countStep: 0.14,
  },
  finalBoost: 1.25,
  balance: { easy: 0.245, normal: 0.414, hard: 0.371, expert: 0.407 },
  hasWalkthrough: false,
  freePlacement: true,
  noBuildZones: [
    { u: 0.535, v: 0.305, r: 0.038, label: 'Jagged rock' },
  ],
  noBuildPolys: [
    // Upper smelters, cranes, and molten lava gorge
    { points: [[0.22, 0.0], [1.0, 0.0], [1.0, 0.42], [0.74, 0.38], [0.60, 0.27], [0.42, 0.29], [0.26, 0.22]], label: 'Foundry gorge' },
    // Left molten lava river beneath the suspension bridge
    { points: [[0.0, 0.30], [0.30, 0.40], [0.28, 0.64], [0.0, 0.56]], label: 'Molten lava' },
    // Right molten lava gorge beneath the steel bridges
    { points: [[0.74, 0.40], [1.0, 0.40], [1.0, 0.72], [0.80, 0.72], [0.71, 0.58]], label: 'Molten lava' },
    // Bottom molten lava chasm beneath the Anchor bridge
    { points: [[0.56, 0.76], [0.78, 0.78], [0.80, 1.0], [0.52, 1.0]], label: 'Molten lava' },
  ],
  backdropImage: '/src/assets/images/cutscene_w2_l3_opening_1795608966519.jpg',
  pathUv: [
    [0.115, 0.175],
    [0.185, 0.235],
    [0.285, 0.310],
    [0.380, 0.385],
    [0.422, 0.440],
    [0.388, 0.515],
    [0.400, 0.578],
    [0.478, 0.585],
    [0.528, 0.490],
    [0.575, 0.415],
    [0.635, 0.445],
    [0.640, 0.515],
    [0.592, 0.585],
    [0.595, 0.645],
    [0.680, 0.705],
    [0.785, 0.785],
    [0.865, 0.845],
  ],
  riverUv: [
    [0.49, 0.06],
    [0.49, 0.24],
    [0.35, 0.36],
    [0.24, 0.52],
    [0.16, 0.56],
  ],
  riftUv: [0.095, 0.115],
  campUv: [0.930, 0.850],
  wardenUv: [0.840, 0.845],
  pads: [
    { id: 'ic_t1', kind: 'tower', u: 0.465, v: 0.365 },
    { id: 'ic_t2', kind: 'tower', u: 0.525, v: 0.372 },
    { id: 'ic_t3', kind: 'tower', u: 0.342, v: 0.498 },
    { id: 'ic_t4', kind: 'tower', u: 0.445, v: 0.530 },
    { id: 'ic_t5', kind: 'tower', u: 0.582, v: 0.472 },
    { id: 'ic_t6', kind: 'tower', u: 0.690, v: 0.428 },
    { id: 'ic_t7', kind: 'tower', u: 0.668, v: 0.575 },
    { id: 'ic_t8', kind: 'tower', u: 0.573, v: 0.702 },
    { id: 'ic_t9', kind: 'tower', u: 0.472, v: 0.670 },
    { id: 'ic_t10', kind: 'tower', u: 0.155, v: 0.278 },
    { id: 'ic_r1', kind: 'trail', u: 0.285, v: 0.310 },
    { id: 'ic_r2', kind: 'trail', u: 0.400, v: 0.578 },
    { id: 'ic_r3', kind: 'trail', u: 0.575, v: 0.415 },
    { id: 'ic_r4', kind: 'trail', u: 0.680, v: 0.705 },
  ],
  waves: [
    {
      hp: 1.0,
      groups: [
        { type: 'shrieker', count: 6, gap: 2.3 },
        { type: 'cinderimp', count: 11, gap: 0.78, delay: 4.5 },
      ],
    },
    {
      hp: 1.16,
      groups: [
        { type: 'shieldbearer', count: 6, gap: 2.7 },
        { type: 'shrieker', count: 8, gap: 1.85, delay: 3.5 },
        { type: 'bat', count: 10, gap: 0.85, delay: 9.5 },
      ],
    },
    {
      hp: 1.35,
      groups: [
        { type: 'shrieker', count: 10, gap: 1.65 },
        { type: 'shieldbearer', count: 8, gap: 2.35, delay: 4 },
        { type: 'cinderimp', count: 16, gap: 0.56, delay: 9 },
      ],
    },
    {
      hp: 1.58,
      groups: [
        { type: 'shrieker', count: 12, gap: 1.45 },
        { type: 'shieldbearer', count: 9, gap: 2.1, delay: 3.5 },
        { type: 'splitter', count: 5, gap: 2.5, delay: 8 },
        { type: 'bat', count: 14, gap: 0.74, delay: 12.5 },
      ],
    },
    {
      hp: 1.84,
      groups: [
        { type: 'shrieker', count: 15, gap: 1.3 },
        { type: 'shieldbearer', count: 11, gap: 1.9, delay: 3.5 },
        { type: 'brute', count: 3, gap: 3.0, delay: 7.5 },
        { type: 'cinderimp', count: 20, gap: 0.48, delay: 12 },
      ],
    },
    {
      hp: 2.14,
      groups: [
        { type: 'shrieker', count: 18, gap: 1.18 },
        { type: 'shieldbearer', count: 13, gap: 1.75, delay: 3 },
        { type: 'brute', count: 4, gap: 2.75, delay: 7 },
        { type: 'splitter', count: 6, gap: 2.2, delay: 11.5 },
        { type: 'cinderimp', count: 22, gap: 0.44, delay: 15.5 },
      ],
    },
  ],
  realWords: W2_L3_REAL_WORDS,
  runes: W2_L3_RUNES,
  cutscenes: W2_L3_CUTSCENES,
};

// ---------------------------------------------------------------------------
// World 2 · Level 4: Crucible Bastion (sp, st, nd, mp Blends + Forge Weavers + Gravity Snare)
// ---------------------------------------------------------------------------
export const W2_L4_REAL_WORDS: WordEntry[] = [
  // sp initial blend
  { w: 'spin', kind: 'real', pattern: 'sp', tiles: ['sp', 'i', 'n'], targetTileIdx: 0, options: ['pin', 'sin'], es: 'girar' },
  { w: 'spot', kind: 'real', pattern: 'sp', tiles: ['sp', 'o', 't'], targetTileIdx: 0, options: ['pot', 'sot'], es: 'lugar o punto' },
  { w: 'spun', kind: 'real', pattern: 'sp', tiles: ['sp', 'u', 'n'], targetTileIdx: 0, options: ['pun', 'sun'], es: 'hiló o giró' },
  { w: 'spit', kind: 'real', pattern: 'sp', tiles: ['sp', 'i', 't'], targetTileIdx: 0, options: ['pit', 'sit'], es: 'escupir' },
  { w: 'span', kind: 'real', pattern: 'sp', tiles: ['sp', 'a', 'n'], targetTileIdx: 0, options: ['pan', 'san'], es: 'alcance o tramo' },
  { w: 'sped', kind: 'real', pattern: 'sp', tiles: ['sp', 'e', 'd'], targetTileIdx: 0, options: ['fed', 'red'], es: 'aceleró' },
  // st initial blend
  { w: 'stop', kind: 'real', pattern: 'st', tiles: ['st', 'o', 'p'], targetTileIdx: 0, options: ['top', 'sop'], es: 'parar o alto' },
  { w: 'step', kind: 'real', pattern: 'st', tiles: ['st', 'e', 'p'], targetTileIdx: 0, options: ['pep', 'set'], es: 'paso' },
  { w: 'stem', kind: 'real', pattern: 'st', tiles: ['st', 'e', 'm'], targetTileIdx: 0, options: ['hem', 'set'], es: 'tallo' },
  { w: 'stun', kind: 'real', pattern: 'st', tiles: ['st', 'u', 'n'], targetTileIdx: 0, options: ['sun', 'ton'], es: 'aturdir' },
  { w: 'stag', kind: 'real', pattern: 'st', tiles: ['st', 'a', 'g'], targetTileIdx: 0, options: ['tag', 'sag'], es: 'ciervo' },
  { w: 'stub', kind: 'real', pattern: 'st', tiles: ['st', 'u', 'b'], targetTileIdx: 0, options: ['tub', 'sub'], es: 'trozo o talón' },
  // -nd final blend
  { w: 'hand', kind: 'real', pattern: 'nd', tiles: ['h', 'a', 'nd'], targetTileIdx: 2, options: ['had', 'hat'], es: 'mano' },
  { w: 'sand', kind: 'real', pattern: 'nd', tiles: ['s', 'a', 'nd'], targetTileIdx: 2, options: ['sad', 'sat'], es: 'arena' },
  { w: 'land', kind: 'real', pattern: 'nd', tiles: ['l', 'a', 'nd'], targetTileIdx: 2, options: ['lad', 'lap'], es: 'tierra' },
  { w: 'band', kind: 'real', pattern: 'nd', tiles: ['b', 'a', 'nd'], targetTileIdx: 2, options: ['bad', 'bat'], es: 'banda', cognate: true },
  { w: 'bend', kind: 'real', pattern: 'nd', tiles: ['b', 'e', 'nd'], targetTileIdx: 2, options: ['bed', 'bet'], es: 'doblar' },
  { w: 'send', kind: 'real', pattern: 'nd', tiles: ['s', 'e', 'nd'], targetTileIdx: 2, options: ['fed', 'set'], es: 'enviar' },
  // -mp final blend
  { w: 'camp', kind: 'real', pattern: 'mp', tiles: ['c', 'a', 'mp'], targetTileIdx: 2, options: ['cap', 'cat'], es: 'campamento', cognate: true },
  { w: 'lamp', kind: 'real', pattern: 'mp', tiles: ['l', 'a', 'mp'], targetTileIdx: 2, options: ['lap', 'lad'], es: 'lámpara', cognate: true },
  { w: 'jump', kind: 'real', pattern: 'mp', tiles: ['j', 'u', 'mp'], targetTileIdx: 2, options: ['jug', 'jut'], es: 'saltar' },
  { w: 'bump', kind: 'real', pattern: 'mp', tiles: ['b', 'u', 'mp'], targetTileIdx: 2, options: ['bud', 'bug'], es: 'golpe o bache' },
  { w: 'pump', kind: 'real', pattern: 'mp', tiles: ['p', 'u', 'mp'], targetTileIdx: 2, options: ['pup', 'pug'], es: 'bomba de agua' },
  { w: 'ramp', kind: 'real', pattern: 'mp', tiles: ['r', 'a', 'mp'], targetTileIdx: 2, options: ['rap', 'rat'], es: 'rampa', cognate: true },
];

export const W2_L4_RUNES: WordEntry[] = [
  // sp runes
  { w: 'spab', kind: 'rune', pattern: 'sp', tiles: ['sp', 'a', 'b'], targetTileIdx: 0, options: ['pab', 'sab'], azureRef: 'spabb' },
  { w: 'spog', kind: 'rune', pattern: 'sp', tiles: ['sp', 'o', 'g'], targetTileIdx: 0, options: ['pog', 'sog'], azureRef: 'spogg' },
  // st runes
  { w: 'steb', kind: 'rune', pattern: 'st', tiles: ['st', 'e', 'b'], targetTileIdx: 0, options: ['teb', 'seb'], azureRef: 'stebb' },
  { w: 'stug', kind: 'rune', pattern: 'st', tiles: ['st', 'u', 'g'], targetTileIdx: 0, options: ['tug', 'sug'], azureRef: 'stugg' },
  // -nd runes
  { w: 'fand', kind: 'rune', pattern: 'nd', tiles: ['f', 'a', 'nd'], targetTileIdx: 2, options: ['fad', 'fan'], azureRef: 'fand' },
  { w: 'rond', kind: 'rune', pattern: 'nd', tiles: ['r', 'o', 'nd'], targetTileIdx: 2, options: ['rod', 'ron'], azureRef: 'rond' },
  // -mp runes
  { w: 'bamp', kind: 'rune', pattern: 'mp', tiles: ['b', 'a', 'mp'], targetTileIdx: 2, options: ['bap', 'bam'], azureRef: 'bamp' },
  { w: 'zump', kind: 'rune', pattern: 'mp', tiles: ['z', 'u', 'mp'], targetTileIdx: 2, options: ['zup', 'zum'], azureRef: 'zump' },
];

export const W2_L4_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'World 2, Level 4: Crucible Bastion',
    subtitle: 'Opening Cutscene',
    beats: [
      {
        id: 'w2-l04-open-v1-1',
        image: '/src/assets/images/cutscene_w2_l4_opening_1795713155111.jpg',
        motion: 'zoom',
        durationMs: 10000,
        speaker: 'The Rift Warden',
        voiceText:
          'Crucible Bastion stands just ahead of the Furnace Core. Cloaked Forge Weavers are healing the iron column and wrapping their allies in golden shields.',
        captions: [
          'Crucible Bastion guards the gate to the Furnace Core.',
          'Forge Weavers heal and shield nearby allies until brought down.',
        ],
        accent: 'violet',
        voiceStyle:
          'Focused, tactical field commander briefing on Forge Weavers and the Gravity Snare.',
      },
      {
        id: 'w2-l04-open-v1-2',
        image: '/src/assets/images/cutscene_w2_l4_opening_1795713155111.jpg',
        motion: 'pan',
        durationMs: 11000,
        speaker: 'The Rift Warden',
        voiceText:
          'Our engineers unlocked the Gravity Snare. Drop it on the trail to drag both flyers and armored foes into range, and read every sp, st, nd, and mp blend cleanly to crack their line.',
        captions: [
          'New trap unlocked: Gravity Snare pulls ground and flying foes backward on the trail.',
          'Fill the sp, st, nd, and mp Rift Locks to open the Final Wave.',
        ],
        accent: 'cyan',
        voiceStyle:
          'Sharp, encouraging mentor introducing initial S-blends, final blends, and the Gravity Snare.',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Crucible Bastion: Rift Sealed',
    subtitle: 'Victory Cutscene',
    beats: [
      {
        id: 'w2-l04-vic-v1-1',
        image: '/src/assets/images/cutscene_w2_l4_victory_1795713157719.jpg',
        motion: 'lift',
        durationMs: 9500,
        speaker: 'The Rift Warden',
        voiceText:
          'Every Forge Weaver fell, and the Gravity Snares pinned the bastion garrison in its tracks. Your starting and ending blends stayed crisp under pressure.',
        captions: [
          'Crucible Bastion secured! Every Forge Weaver fell.',
          'Your clean sp, st, nd, and mp blend reads broke the bastion line.',
        ],
        accent: 'cyan',
        voiceStyle:
          'Warm, victorious commander praising strong blend mastery.',
      },
      {
        id: 'w2-l04-vic-v1-2',
        image: '/src/assets/images/cutscene_w2_l4_victory_1795713157719.jpg',
        motion: 'zoom',
        durationMs: 10000,
        speaker: 'The Rift Warden',
        voiceText:
          'The heavy gates stand open to the Furnace Core. Deep inside waits the Iron Warden. Bring your strongest loadout and get ready to seal the Sunken Foundry for good.',
        captions: [
          'The heavy gates stand open to the Furnace Core.',
          'World 2 Boss Finale unlocked: The Iron Warden awaits.',
        ],
        accent: 'violet',
        voiceStyle:
          'Steady, dramatic build-up to the World 2 boss finale.',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'Bastion Line Broken',
    subtitle: 'Defeat Cutscene',
    beats: [
      {
        id: 'w2-l04-def-v1-1',
        image: '/src/assets/images/cutscene_w2_defeat_breach_1797259262305.jpg',
        motion: 'zoom',
        durationMs: 9800,
        speaker: 'The Rift Warden',
        voiceText:
          'The Forge Weavers kept the armored column standing too long. Every lock progress count stays banked. Place a Gravity Snare at the bend with Rail Turrets overhead and try again.',
        captions: [
          'The Forge Weavers kept the armored column standing past the line.',
          'Tip: place a Gravity Snare at the bend with Rail Turrets overhead and try again.',
        ],
        accent: 'crimson',
        voiceStyle:
          'Calm, supportive mentor encouraging a tactical reset.',
      },
    ],
  },
};

export const W2_LEVEL4: LevelConfig = {
  id: 'w2-l4',
  worldId: 'w2',
  num: 4,
  worldName: 'World 2: The Sunken Foundry',
  name: 'Crucible Bastion',
  headline: 'Shatter the Line at Crucible Bastion',
  description:
    'Forge Weavers heal and shield armored foundry columns until focused down. Deploy the new Gravity Snare on key trail bends and decode initial S-blends and final blends cleanly.',
  enemiesSummary: 'Forge Weavers (Healers/Shielders), Rift Shriekers, and Shieldbearers',
  wordsSummary: 'S-blends and final blends (sp, st, nd, mp) + runes',
  rewardSummary: 'The Furnace Core boss stage + Gravity Snare unlocked',
  nextLevelId: 'w2-l5',
  vowels: ['sp', 'st', 'nd', 'mp'],
  defenders: ['archer', 'spike', 'golem', 'frost', 'ember', 'tesla', 'rail', 'gravity'],
  runeRate: 0.32,
  startCrystals: 440,
  waveEvery: 7,
  anchor: 20,
  minWaves: 7,
  bonusSurgeWaves: 3,
  mastery: {
    window: 8,
    need: 7,
  },
  endless: {
    hpStep: 0.16,
    countStep: 0.14,
  },
  finalBoost: 1.25,
  balance: { easy: 0.157, normal: 0.305, hard: 0.197, expert: 0.213 },
  countScale: { normal: 0.77 },
  hasWalkthrough: false,
  freePlacement: true,
  noBuildZones: [
    { u: 0.62, v: 0.44, r: 0.068, label: 'Molten crucible' },
  ],
  noBuildPolys: [
    // Top cavern wall & glowing furnace arches
    { points: [[0.0, 0.0], [1.0, 0.0], [1.0, 0.22], [0.84, 0.17], [0.48, 0.14], [0.22, 0.16], [0.0, 0.24]], label: 'Foundry wall' },
    // Upper-center molten cauldron and lava river
    { points: [[0.33, 0.08], [0.54, 0.12], [0.44, 0.42], [0.34, 0.42], [0.32, 0.29]], label: 'Molten lava' },
    // Left molten cauldron and lower lava canyon
    { points: [[0.0, 0.36], [0.09, 0.37], [0.16, 0.58], [0.47, 0.70], [0.54, 1.0], [0.44, 1.0], [0.41, 0.75], [0.08, 0.62], [0.0, 0.56]], label: 'Molten lava' },
    // Right lava waterfall and pool
    { points: [[0.79, 0.58], [0.92, 0.39], [1.0, 0.36], [1.0, 0.64], [0.79, 0.63]], label: 'Molten lava' },
  ],
  backdropImage: '/src/assets/images/cutscene_w2_l4_opening_1795713155111.jpg',
  pathUv: [
    [0.115, 0.195],
    [0.190, 0.250],
    [0.245, 0.315],
    [0.240, 0.375],
    [0.195, 0.445],
    [0.215, 0.525],
    [0.295, 0.568],
    [0.385, 0.558],
    [0.455, 0.480],
    [0.515, 0.370],
    [0.595, 0.285],
    [0.695, 0.290],
    [0.765, 0.365],
    [0.750, 0.455],
    [0.665, 0.515],
    [0.595, 0.585],
    [0.605, 0.675],
    [0.670, 0.740],
    [0.765, 0.785],
    [0.835, 0.815],
  ],
  riverUv: [
    [0.50, 0.15],
    [0.42, 0.30],
    [0.36, 0.42],
    [0.48, 0.78],
    [0.51, 0.94],
  ],
  riftUv: [0.095, 0.125],
  campUv: [0.910, 0.800],
  wardenUv: [0.825, 0.835],
  pads: [
    { id: 'cb_t1', kind: 'tower', u: 0.138, v: 0.326 },
    { id: 'cb_t2', kind: 'tower', u: 0.285, v: 0.205 },
    { id: 'cb_t3', kind: 'tower', u: 0.305, v: 0.448 },
    { id: 'cb_t4', kind: 'tower', u: 0.567, v: 0.198 },
    { id: 'cb_t5', kind: 'tower', u: 0.745, v: 0.208 },
    { id: 'cb_t6', kind: 'tower', u: 0.852, v: 0.338 },
    { id: 'cb_t7', kind: 'tower', u: 0.836, v: 0.506 },
    { id: 'cb_t8', kind: 'tower', u: 0.514, v: 0.635 },
    { id: 'cb_t9', kind: 'tower', u: 0.747, v: 0.652 },
    { id: 'cb_t10', kind: 'tower', u: 0.576, v: 0.802 },
    { id: 'cb_t11', kind: 'tower', u: 0.678, v: 0.875 },
    { id: 'cb_r1', kind: 'trail', u: 0.242, v: 0.345 },
    { id: 'cb_r2', kind: 'trail', u: 0.365, v: 0.562 },
    { id: 'cb_r3', kind: 'trail', u: 0.655, v: 0.285 },
    { id: 'cb_r4', kind: 'trail', u: 0.600, v: 0.625 },
  ],
  waves: [
    {
      hp: 1.05,
      groups: [
        { type: 'shieldbearer', count: 5, gap: 2.6 },
        { type: 'weaver', count: 2, gap: 4.2, delay: 3.0 },
        { type: 'cinderimp', count: 10, gap: 0.78, delay: 6.0 },
      ],
    },
    {
      hp: 1.2,
      groups: [
        { type: 'shrieker', count: 7, gap: 1.95 },
        { type: 'shieldbearer', count: 6, gap: 2.35, delay: 2.8 },
        { type: 'weaver', count: 3, gap: 3.6, delay: 5.5 },
        { type: 'cinderimp', count: 12, gap: 0.65, delay: 9.0 },
      ],
    },
    {
      hp: 1.38,
      groups: [
        { type: 'shieldbearer', count: 7, gap: 2.15 },
        { type: 'weaver', count: 4, gap: 3.1, delay: 2.8 },
        { type: 'shrieker', count: 9, gap: 1.65, delay: 6.0 },
        { type: 'splitter', count: 5, gap: 2.3, delay: 9.5 },
        { type: 'cinderimp', count: 16, gap: 0.55, delay: 12.5 },
      ],
    },
    {
      hp: 1.6,
      groups: [
        { type: 'shieldbearer', count: 9, gap: 1.95 },
        { type: 'weaver', count: 5, gap: 2.75, delay: 2.5 },
        { type: 'shrieker', count: 11, gap: 1.45, delay: 5.5 },
        { type: 'brute', count: 4, gap: 2.8, delay: 9.5 },
      ],
    },
    {
      hp: 1.85,
      groups: [
        { type: 'shieldbearer', count: 11, gap: 1.8 },
        { type: 'weaver', count: 6, gap: 2.45, delay: 2.2 },
        { type: 'shrieker', count: 13, gap: 1.32, delay: 5.0 },
        { type: 'splitter', count: 6, gap: 2.1, delay: 8.5 },
        { type: 'cinderimp', count: 20, gap: 0.48, delay: 11.5 },
      ],
    },
    {
      hp: 2.12,
      groups: [
        { type: 'shieldbearer', count: 12, gap: 1.7 },
        { type: 'weaver', count: 7, gap: 2.25, delay: 2.0 },
        { type: 'brute', count: 5, gap: 2.6, delay: 5.0 },
        { type: 'shrieker', count: 15, gap: 1.22, delay: 9.0 },
        { type: 'cinderimp', count: 20, gap: 0.46, delay: 13.0 },
      ],
    },
    {
      hp: 2.4,
      groups: [
        { type: 'shieldbearer', count: 14, gap: 1.6 },
        { type: 'weaver', count: 8, gap: 2.1, delay: 2.0 },
        { type: 'shrieker', count: 17, gap: 1.12, delay: 5.0 },
        { type: 'brute', count: 6, gap: 2.4, delay: 9.0 },
        { type: 'splitter', count: 7, gap: 1.95, delay: 12.0 },
        { type: 'cinderimp', count: 24, gap: 0.42, delay: 15.0 },
      ],
    },
  ],
  realWords: W2_L4_REAL_WORDS,
  runes: W2_L4_RUNES,
  cutscenes: W2_L4_CUTSCENES,
};

// ---------------------------------------------------------------------------
// World 2 · Level 5: The Furnace Core (World 2 Boss Finale · The Iron Warden)
// ---------------------------------------------------------------------------
export const W2_L5_REAL_WORDS: WordEntry[] = [
  // sh review (5)
  { w: 'ship', kind: 'real', pattern: 'sh', tiles: ['sh', 'i', 'p'], targetTileIdx: 0, options: ['chip', 'sip'], es: 'barco' },
  { w: 'shop', kind: 'real', pattern: 'sh', tiles: ['sh', 'o', 'p'], targetTileIdx: 0, options: ['chop', 'cop'], es: 'tienda' },
  { w: 'shut', kind: 'real', pattern: 'sh', tiles: ['sh', 'u', 't'], targetTileIdx: 0, options: ['cut', 'rut'], es: 'cerrar' },
  { w: 'cash', kind: 'real', pattern: 'sh', tiles: ['c', 'a', 'sh'], targetTileIdx: 2, options: ['cat', 'cap'], es: 'efectivo' },
  { w: 'rush', kind: 'real', pattern: 'sh', tiles: ['r', 'u', 'sh'], targetTileIdx: 2, options: ['rug', 'run'], es: 'prisa' },
  // th review (5)
  { w: 'thin', kind: 'real', pattern: 'th', tiles: ['th', 'i', 'n'], targetTileIdx: 0, options: ['tin', 'fin'], es: 'delgado' },
  { w: 'this', kind: 'real', pattern: 'th', tiles: ['th', 'i', 's'], targetTileIdx: 0, options: ['dis', 'his'], es: 'esto o este' },
  { w: 'that', kind: 'real', pattern: 'th', tiles: ['th', 'a', 't'], targetTileIdx: 0, options: ['hat', 'cat'], es: 'eso o ese' },
  { w: 'path', kind: 'real', pattern: 'th', tiles: ['p', 'a', 'th'], targetTileIdx: 2, options: ['pat', 'pad'], es: 'camino' },
  { w: 'math', kind: 'real', pattern: 'th', tiles: ['m', 'a', 'th'], targetTileIdx: 2, options: ['mat', 'mad'], es: 'matemáticas', cognate: true },
  // bl review (5)
  { w: 'black', kind: 'real', pattern: 'bl', tiles: ['bl', 'a', 'ck'], targetTileIdx: 0, options: ['back', 'rack'], es: 'negro' },
  { w: 'block', kind: 'real', pattern: 'bl', tiles: ['bl', 'o', 'ck'], targetTileIdx: 0, options: ['lock', 'rock'], es: 'bloque', cognate: true },
  { w: 'blast', kind: 'real', pattern: 'bl', tiles: ['bl', 'a', 's', 't'], targetTileIdx: 0, options: ['last', 'fast'], es: 'explosión' },
  { w: 'blend', kind: 'real', pattern: 'bl', tiles: ['bl', 'e', 'n', 'd'], targetTileIdx: 0, options: ['bend', 'lend'], es: 'mezclar' },
  { w: 'blip', kind: 'real', pattern: 'bl', tiles: ['bl', 'i', 'p'], targetTileIdx: 0, options: ['lip', 'blob'], es: 'señal breve' },
  // st review (5)
  { w: 'stop', kind: 'real', pattern: 'st', tiles: ['st', 'o', 'p'], targetTileIdx: 0, options: ['top', 'sop'], es: 'parar o alto' },
  { w: 'step', kind: 'real', pattern: 'st', tiles: ['st', 'e', 'p'], targetTileIdx: 0, options: ['pep', 'set'], es: 'paso' },
  { w: 'stem', kind: 'real', pattern: 'st', tiles: ['st', 'e', 'm'], targetTileIdx: 0, options: ['hem', 'set'], es: 'tallo' },
  { w: 'stun', kind: 'real', pattern: 'st', tiles: ['st', 'u', 'n'], targetTileIdx: 0, options: ['sun', 'ton'], es: 'aturdir' },
  { w: 'stag', kind: 'real', pattern: 'st', tiles: ['st', 'a', 'g'], targetTileIdx: 0, options: ['tag', 'sag'], es: 'ciervo' },
  // -mp review (5)
  { w: 'camp', kind: 'real', pattern: 'mp', tiles: ['c', 'a', 'mp'], targetTileIdx: 2, options: ['cap', 'cat'], es: 'campamento', cognate: true },
  { w: 'lamp', kind: 'real', pattern: 'mp', tiles: ['l', 'a', 'mp'], targetTileIdx: 2, options: ['lap', 'lad'], es: 'lámpara', cognate: true },
  { w: 'jump', kind: 'real', pattern: 'mp', tiles: ['j', 'u', 'mp'], targetTileIdx: 2, options: ['jug', 'jut'], es: 'saltar' },
  { w: 'bump', kind: 'real', pattern: 'mp', tiles: ['b', 'u', 'mp'], targetTileIdx: 2, options: ['bud', 'bug'], es: 'golpe o bache' },
  { w: 'ramp', kind: 'real', pattern: 'mp', tiles: ['r', 'a', 'mp'], targetTileIdx: 2, options: ['rap', 'rat'], es: 'rampa', cognate: true },
];

export const W2_L5_RUNES: WordEntry[] = [
  { w: 'shib', kind: 'rune', pattern: 'sh', tiles: ['sh', 'i', 'b'], targetTileIdx: 0, options: ['sib', 'chib'], azureRef: 'shibb' },
  { w: 'shog', kind: 'rune', pattern: 'sh', tiles: ['sh', 'o', 'g'], targetTileIdx: 0, options: ['sog', 'chog'], azureRef: 'shogg' },
  { w: 'thab', kind: 'rune', pattern: 'th', tiles: ['th', 'a', 'b'], targetTileIdx: 0, options: ['tab', 'shab'], azureRef: 'thabb' },
  { w: 'thip', kind: 'rune', pattern: 'th', tiles: ['th', 'i', 'p'], targetTileIdx: 0, options: ['tip', 'sip'], azureRef: 'thipp' },
  { w: 'blap', kind: 'rune', pattern: 'bl', tiles: ['bl', 'a', 'p'], targetTileIdx: 0, options: ['bap', 'lap'], azureRef: 'blapp' },
  { w: 'bleg', kind: 'rune', pattern: 'bl', tiles: ['bl', 'e', 'g'], targetTileIdx: 0, options: ['beg', 'leg'], azureRef: 'blegg' },
  { w: 'steb', kind: 'rune', pattern: 'st', tiles: ['st', 'e', 'b'], targetTileIdx: 0, options: ['teb', 'seb'], azureRef: 'stebb' },
  { w: 'stug', kind: 'rune', pattern: 'st', tiles: ['st', 'u', 'g'], targetTileIdx: 0, options: ['tug', 'sug'], azureRef: 'stugg' },
  { w: 'bamp', kind: 'rune', pattern: 'mp', tiles: ['b', 'a', 'mp'], targetTileIdx: 2, options: ['bap', 'bam'], azureRef: 'bamp' },
  { w: 'zump', kind: 'rune', pattern: 'mp', tiles: ['z', 'u', 'mp'], targetTileIdx: 2, options: ['zup', 'zum'], azureRef: 'zump' },
];

export const W2_L5_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'World 2, Level 5: The Furnace Core',
    subtitle: 'Boss Finale Opening',
    beats: [
      {
        id: 'w2-l05-open-v1-1',
        image: '/src/assets/images/cutscene_w2_l5_opening_1795713159897.jpg',
        motion: 'zoom',
        durationMs: 10000,
        speaker: 'The Rift Warden',
        voiceText:
          'We have reached the heart of the Sunken Foundry. Out of the magma rift rises the Iron Warden, armored in furnace steel and backed by Forge Weavers.',
        captions: [
          'Boss Finale: The Iron Warden rises from the Furnace Core.',
          'Armored in furnace steel and backed by Forge Weavers.',
        ],
        accent: 'violet',
        voiceStyle:
          'Dramatic, resolute commander standing at the edge of the volcanic boss arena.',
      },
      {
        id: 'w2-l05-open-v1-2',
        image: '/src/assets/images/cutscene_w2_l5_opening_1795713159897.jpg',
        motion: 'pan',
        durationMs: 11000,
        speaker: 'The Rift Warden',
        voiceText:
          'Combine Gravity Snares, Rail Turrets, and Tesla Spires around the furnace ring. Seal all five digraph and blend locks, shatter the Iron Warden, and close this foundry rift forever.',
        captions: [
          'Combine Gravity Snares, Rail Turrets, and Tesla Spires around the molten ring.',
          'Seal all five World 2 locks and defeat the Iron Warden.',
        ],
        accent: 'cyan',
        voiceStyle:
          'Inspiring, confident field mentor rallying the Runner for the World 2 finale.',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'The Sunken Foundry: Rift Sealed',
    subtitle: 'World 2 Finale Victory',
    beats: [
      {
        id: 'w2-l05-vic-v1-1',
        image: '/src/assets/images/cutscene_w2_l5_victory_1795713159483.jpg',
        motion: 'lift',
        durationMs: 9600,
        speaker: 'The Rift Warden',
        voiceText:
          'The Iron Warden is broken, and the Furnace Core grows cool. A pillar of pure Anchor light seals the last volcanic rift above the Sunken Foundry.',
        captions: [
          'The Iron Warden is defeated and the Furnace Core grows cool!',
          'Pure Anchor light seals the last volcanic rift above the Sunken Foundry.',
        ],
        accent: 'cyan',
        voiceStyle:
          'Triumphant, warm, and deeply proud at the end of World 2.',
      },
      {
        id: 'w2-l05-vic-v1-2',
        image: '/src/assets/images/cutscene_w2_l5_victory_1795713159483.jpg',
        motion: 'zoom',
        durationMs: 10200,
        speaker: 'The Rift Warden',
        voiceText:
          'Every digraph and consonant blend in the foundry is yours now, Runner. Step into the silver dawn beyond these iron arches. New skies and stronger magic await ahead.',
        captions: [
          'Every World 2 digraph and blend is mastered!',
          'World 2: The Sunken Foundry Completed.',
        ],
        accent: 'violet',
        voiceStyle:
          'Hopeful, calm, looking ahead toward World 3.',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Core Overwhelmed the Line',
    subtitle: 'Defeat Cutscene',
    beats: [
      {
        id: 'w2-l05-def-v1-1',
        image: '/src/assets/images/cutscene_w2_defeat_breach_1797259262305.jpg',
        motion: 'zoom',
        durationMs: 10200,
        speaker: 'The Rift Warden',
        voiceText:
          'The Iron Warden takes serious firepower to bring down. Your lock progress is already saved. Crack his armor with a Shatter Coil Rail Turret and hold him inside a Gravity Snare on the next run.',
        captions: [
          'The Iron Warden broke through the furnace ring.',
          'Tip: shatter his armor with a Rail Turret and hold him in a Gravity Snare.',
        ],
        accent: 'crimson',
        voiceStyle:
          'Steady, encouraging mentor after a tough boss battle.',
      },
    ],
  },
};

export const W2_LEVEL5: LevelConfig = {
  id: 'w2-l5',
  worldId: 'w2',
  num: 5,
  worldName: 'World 2: The Sunken Foundry',
  name: 'The Furnace Core',
  headline: 'Defeat the Iron Warden at the Core',
  description:
    'The World 2 boss finale. The towering Iron Warden fortifies escorts and summons Cinder Imps around the molten ring. Deploy your custom 6-defender loadout across all World 2 digraphs and blends.',
  enemiesSummary: 'The Iron Warden (Boss), Forge Weavers, Rift Shriekers, and Shieldbearers',
  wordsSummary: 'Boss Finale · World 2 digraphs & blends (sh, th, bl, st, mp)',
  rewardSummary: 'World 2: The Sunken Foundry Completed',
  vowels: ['sh', 'th', 'bl', 'st', 'mp'],
  defenders: ['archer', 'spike', 'golem', 'frost', 'ember', 'tesla', 'rail', 'gravity'],
  runeRate: 0.34,
  startCrystals: 440,
  waveEvery: 7,
  anchor: 20,
  minWaves: 7,
  bonusSurgeWaves: 3,
  mastery: {
    window: 7,
    need: 6,
  },
  endless: {
    hpStep: 0.18,
    countStep: 0.14,
  },
  finalBoost: 1.2,
  balance: { easy: 0.18, normal: 0.27, hard: 0.211, expert: 0.22 }, // S-193 (Dec 13): Normal set by Mr. Scott's play at 0.27.
  countScale: { normal: 0.77 },
  hasWalkthrough: false,
  freePlacement: true,
  noBuildZones: [
    // Central blazing molten furnace core cauldron
    { u: 0.495, v: 0.495, r: 0.132, label: 'Furnace core' },
  ],
  noBuildPolys: [
    // Upper cavern ceiling, stalactites, and lava waterfalls
    { points: [[0.0, 0.0], [1.0, 0.0], [1.0, 0.26], [0.78, 0.20], [0.54, 0.08], [0.30, 0.15], [0.18, 0.12], [0.0, 0.16]], label: 'Cavern wall' },
    // Left molten lava moat under the bridge
    { points: [[0.0, 0.30], [0.22, 0.38], [0.29, 0.66], [0.18, 0.66], [0.0, 0.54]], label: 'Molten lava' },
    // Right inner molten lava moat
    { points: [[0.70, 0.30], [0.83, 0.38], [0.82, 0.60], [0.70, 0.58]], label: 'Molten lava' },
    // Bottom molten lava chasm
    { points: [[0.42, 0.79], [0.68, 0.74], [0.70, 1.0], [0.40, 1.0]], label: 'Molten lava' },
    // Far-right molten lava pool
    { points: [[0.89, 0.26], [1.0, 0.26], [1.0, 0.66], [0.89, 0.64]], label: 'Molten lava' },
  ],
  backdropImage: '/src/assets/images/cutscene_w2_l5_opening_1795713159897.jpg',
  pathUv: [
    [0.095, 0.185],
    [0.185, 0.265],
    [0.270, 0.285],
    [0.380, 0.180],
    [0.490, 0.145],
    [0.615, 0.185],
    [0.640, 0.245],
    [0.610, 0.295],
    [0.485, 0.295],
    [0.365, 0.345],
    [0.312, 0.465],
    [0.335, 0.585],
    [0.440, 0.675],
    [0.565, 0.670],
    [0.645, 0.635],
    [0.715, 0.695],
    [0.795, 0.755],
    [0.870, 0.810],
  ],
  riverUv: [
    [0.49, 0.48],
    [0.54, 0.44],
    [0.46, 0.52],
  ],
  riftUv: [0.085, 0.125],
  campUv: [0.905, 0.805],
  wardenUv: [0.835, 0.845],
  pads: [
    { id: 'fc_t1', kind: 'tower', u: 0.358, v: 0.212 },
    { id: 'fc_t2', kind: 'tower', u: 0.483, v: 0.125 },
    { id: 'fc_t3', kind: 'tower', u: 0.727, v: 0.252 },
    { id: 'fc_t4', kind: 'tower', u: 0.652, v: 0.388 },
    { id: 'fc_t5', kind: 'tower', u: 0.665, v: 0.535 },
    { id: 'fc_t6', kind: 'tower', u: 0.265, v: 0.455 },
    { id: 'fc_t7', kind: 'tower', u: 0.365, v: 0.725 },
    { id: 'fc_t8', kind: 'tower', u: 0.560, v: 0.755 },
    { id: 'fc_t9', kind: 'tower', u: 0.824, v: 0.665 },
    { id: 'fc_t10', kind: 'tower', u: 0.735, v: 0.825 },
    { id: 'fc_r1', kind: 'trail', u: 0.255, v: 0.280 },
    { id: 'fc_r2', kind: 'trail', u: 0.618, v: 0.270 },
    { id: 'fc_r3', kind: 'trail', u: 0.315, v: 0.495 },
    { id: 'fc_r4', kind: 'trail', u: 0.708, v: 0.690 },
  ],
  waves: [
    {
      hp: 1.08,
      groups: [
        { type: 'shieldbearer', count: 6, gap: 2.5 },
        { type: 'weaver', count: 2, gap: 3.8, delay: 3.0 },
        { type: 'shrieker', count: 7, gap: 1.95, delay: 5.5 },
        { type: 'cinderimp', count: 12, gap: 0.65, delay: 9.0 },
      ],
    },
    {
      hp: 1.24,
      groups: [
        { type: 'shieldbearer', count: 7, gap: 2.2 },
        { type: 'weaver', count: 4, gap: 3.2, delay: 2.5 },
        { type: 'shrieker', count: 9, gap: 1.7, delay: 5.5 },
        { type: 'cinderimp', count: 16, gap: 0.56, delay: 10.0 },
      ],
    },
    {
      hp: 1.42,
      groups: [
        { type: 'shieldbearer', count: 8, gap: 2.0 },
        { type: 'weaver', count: 4, gap: 2.9, delay: 2.5 },
        { type: 'shrieker', count: 11, gap: 1.5, delay: 5.5 },
        { type: 'splitter', count: 6, gap: 2.15, delay: 8.5 },
        { type: 'brute', count: 3, gap: 2.9, delay: 11.0 },
      ],
    },
    {
      hp: 1.62,
      groups: [
        { type: 'shieldbearer', count: 10, gap: 1.85 },
        { type: 'weaver', count: 5, gap: 2.6, delay: 2.2 },
        { type: 'shrieker', count: 12, gap: 1.4, delay: 5.0 },
        { type: 'brute', count: 4, gap: 2.7, delay: 9.0 },
        { type: 'cinderimp', count: 18, gap: 0.5, delay: 13.0 },
      ],
    },
    {
      hp: 1.82,
      groups: [
        { type: 'ironwarden', count: 1, gap: 1.0, delay: 4.0 },
        { type: 'shieldbearer', count: 8, gap: 2.0, delay: 1.0 },
        { type: 'weaver', count: 5, gap: 2.8, delay: 4.5 },
        { type: 'shrieker', count: 12, gap: 1.35, delay: 8.5 },
        { type: 'cinderimp', count: 16, gap: 0.5, delay: 12.5 },
      ],
    },
    {
      hp: 2.05,
      groups: [
        { type: 'shieldbearer', count: 11, gap: 1.75 },
        { type: 'weaver', count: 6, gap: 2.4, delay: 2.0 },
        { type: 'shrieker', count: 14, gap: 1.25, delay: 5.0 },
        { type: 'splitter', count: 7, gap: 2.0, delay: 8.5 },
        { type: 'brute', count: 5, gap: 2.5, delay: 11.5 },
        { type: 'cinderimp', count: 22, gap: 0.46, delay: 14.5 },
      ],
    },
    {
      hp: 2.3,
      groups: [
        { type: 'ironwarden', count: 1, gap: 1.0, delay: 2.5 },
        { type: 'shieldbearer', count: 10, gap: 1.85, delay: 1.0 },
        { type: 'weaver', count: 6, gap: 2.5, delay: 4.0 },
        { type: 'shrieker', count: 15, gap: 1.2, delay: 8.0 },
        { type: 'brute', count: 4, gap: 2.6, delay: 11.5 },
        { type: 'cinderimp', count: 24, gap: 0.44, delay: 15.0 },
      ],
    },
  ],
  realWords: W2_L5_REAL_WORDS,
  runes: W2_L5_RUNES,
  cutscenes: W2_L5_CUTSCENES,
};

W2_LEVEL5.nextLevelId = 'w3-l1';
W2_LEVEL5.rewardSummary = 'World 3: The Silver Spires Unlocked';

// ---------------------------------------------------------------------------
// World 3 · Level 1: Dawnbreak Terrace (Silent-E Long a_e & i_e + Free Placement + Gale Wraith)
// ---------------------------------------------------------------------------
export const W3_L1_REAL_WORDS: WordEntry[] = [
  // Long a (a_e)
  { w: 'cake', kind: 'real', pattern: 'a_e', tiles: ['c', 'a', 'k', 'e'], targetTileIdx: 1, options: ['cap', 'bike'], es: 'pastel' },
  { w: 'make', kind: 'real', pattern: 'a_e', tiles: ['m', 'a', 'k', 'e'], targetTileIdx: 1, options: ['mike', 'mad'], es: 'hacer' },
  { w: 'lake', kind: 'real', pattern: 'a_e', tiles: ['l', 'a', 'k', 'e'], targetTileIdx: 1, options: ['like', 'lock'], es: 'lago' },
  { w: 'tape', kind: 'real', pattern: 'a_e', tiles: ['t', 'a', 'p', 'e'], targetTileIdx: 1, options: ['tap', 'top'], es: 'cinta' },
  { w: 'cape', kind: 'real', pattern: 'a_e', tiles: ['c', 'a', 'p', 'e'], targetTileIdx: 1, options: ['cap', 'cup'], es: 'capa', cognate: true },
  { w: 'gate', kind: 'real', pattern: 'a_e', tiles: ['g', 'a', 't', 'e'], targetTileIdx: 1, options: ['got', 'get'], es: 'portón' },
  { w: 'late', kind: 'real', pattern: 'a_e', tiles: ['l', 'a', 't', 'e'], targetTileIdx: 1, options: ['let', 'lot'], es: 'tarde' },
  { w: 'game', kind: 'real', pattern: 'a_e', tiles: ['g', 'a', 'm', 'e'], targetTileIdx: 1, options: ['gum', 'gem'], es: 'juego' },
  { w: 'name', kind: 'real', pattern: 'a_e', tiles: ['n', 'a', 'm', 'e'], targetTileIdx: 1, options: ['nine', 'nap'], es: 'nombre' },
  { w: 'made', kind: 'real', pattern: 'a_e', tiles: ['m', 'a', 'd', 'e'], targetTileIdx: 1, options: ['mad', 'mud'], es: 'hizo' },
  // Long i (i_e)
  { w: 'bike', kind: 'real', pattern: 'i_e', tiles: ['b', 'i', 'k', 'e'], targetTileIdx: 1, options: ['bake', 'back'], es: 'bicicleta' },
  { w: 'hike', kind: 'real', pattern: 'i_e', tiles: ['h', 'i', 'k', 'e'], targetTileIdx: 1, options: ['hate', 'hit'], es: 'caminata' },
  { w: 'like', kind: 'real', pattern: 'i_e', tiles: ['l', 'i', 'k', 'e'], targetTileIdx: 1, options: ['lake', 'lick'], es: 'gustar' },
  { w: 'time', kind: 'real', pattern: 'i_e', tiles: ['t', 'i', 'm', 'e'], targetTileIdx: 1, options: ['tame', 'tin'], es: 'tiempo' },
  { w: 'dime', kind: 'real', pattern: 'i_e', tiles: ['d', 'i', 'm', 'e'], targetTileIdx: 1, options: ['dim', 'dam'], es: 'moneda de diez centavos' },
  { w: 'line', kind: 'real', pattern: 'i_e', tiles: ['l', 'i', 'n', 'e'], targetTileIdx: 1, options: ['lane', 'lip'], es: 'línea', cognate: true },
  { w: 'pine', kind: 'real', pattern: 'i_e', tiles: ['p', 'i', 'n', 'e'], targetTileIdx: 1, options: ['pin', 'pan'], es: 'pino', cognate: true },
  { w: 'kite', kind: 'real', pattern: 'i_e', tiles: ['k', 'i', 't', 'e'], targetTileIdx: 1, options: ['kit', 'cat'], es: 'cometa' },
  { w: 'bite', kind: 'real', pattern: 'i_e', tiles: ['b', 'i', 't', 'e'], targetTileIdx: 1, options: ['bit', 'bat'], es: 'morder' },
  { w: 'ride', kind: 'real', pattern: 'i_e', tiles: ['r', 'i', 'd', 'e'], targetTileIdx: 1, options: ['rid', 'red'], es: 'montar' },
];

export const W3_L1_RUNES: WordEntry[] = [
  { w: 'bape', kind: 'rune', pattern: 'a_e', tiles: ['b', 'a', 'p', 'e'], targetTileIdx: 1, options: ['bipe', 'bap'], azureRef: 'bape' },
  { w: 'dake', kind: 'rune', pattern: 'a_e', tiles: ['d', 'a', 'k', 'e'], targetTileIdx: 1, options: ['dak', 'dime'], azureRef: 'dake' },
  { w: 'zate', kind: 'rune', pattern: 'a_e', tiles: ['z', 'a', 't', 'e'], targetTileIdx: 1, options: ['zite', 'zat'], azureRef: 'zate' },
  { w: 'mave', kind: 'rune', pattern: 'a_e', tiles: ['m', 'a', 'v', 'e'], targetTileIdx: 1, options: ['mive', 'mav'], azureRef: 'mave' },
  { w: 'bipe', kind: 'rune', pattern: 'i_e', tiles: ['b', 'i', 'p', 'e'], targetTileIdx: 1, options: ['bape', 'bip'], azureRef: 'bipe' },
  { w: 'zime', kind: 'rune', pattern: 'i_e', tiles: ['z', 'i', 'm', 'e'], targetTileIdx: 1, options: ['zame', 'zim'], azureRef: 'zime' },
  { w: 'tibe', kind: 'rune', pattern: 'i_e', tiles: ['t', 'i', 'b', 'e'], targetTileIdx: 1, options: ['tabe', 'tib'], azureRef: 'tibe' },
  { w: 'kide', kind: 'rune', pattern: 'i_e', tiles: ['k', 'i', 'd', 'e'], targetTileIdx: 1, options: ['kade', 'kid'], azureRef: 'kide' },
];

export const W3_L1_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Dawnbreak Terrace',
    subtitle: 'World 3 · Level 1 Opening',
    beats: [
      {
        id: 'w3-l01-open-v1-1',
        image: '/src/assets/images/cutscene_w3_l1_opening_1795720712774.jpg',
        motion: 'zoom',
        durationMs: 10000,
        speaker: 'The Rift Warden',
        voiceText:
          'Welcome to the Silver Spires, Runner. High above the clouds, Dawnbreak Terrace is under attack by Gale Wraiths that ride bursts of wind straight down the mountain road.',
        captions: [
          'Welcome to World 3: The Silver Spires.',
          'Gale Wraiths surge forward on sudden bursts of wind.',
        ],
        voiceStyle: 'Calm, inspiring veteran guardian surveying high mountain spires at sunrise.',
        accent: 'cyan',
      },
      {
        id: 'w3-l01-open-v1-2',
        image: '/src/assets/images/cutscene_w3_l1_opening_1795720712774.jpg',
        motion: 'pan',
        durationMs: 11000,
        speaker: 'The Rift Warden',
        voiceText:
          'Watch for silent e in the Rune Forge. It makes the vowel say its long name. Lock in long a and long i to seal Dawnbreak Terrace.',
        captions: [
          'Watch for silent e in the Rune Forge.',
          'Master silent-e long vowels (a_e and i_e) to seal Dawnbreak Terrace.',
        ],
        voiceStyle: 'Encouraging, energetic mentor.',
        accent: 'violet',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Terrace Cleared',
    subtitle: 'World 3 · Level 1 Victory',
    beats: [
      {
        id: 'w3-l01-vic-v1-1',
        image: '/src/assets/images/cutscene_w3_l1_victory_1795720712044.jpg',
        motion: 'lift',
        durationMs: 9500,
        speaker: 'The Rift Warden',
        voiceText:
          'Dawnbreak Terrace is clear! Your custom tower layout broke every Gale Wraith wind dash, and your silent-e readings locked in long a and long i.',
        captions: [
          'Dawnbreak Terrace secured! Every Gale Wraith dash was stopped cold.',
          'Long a (a_e) and long i (i_e) locks sealed.',
        ],
        voiceStyle: 'Warm, proud veteran guardian celebrating a crisp victory.',
        accent: 'cyan',
      },
      {
        id: 'w3-l01-vic-v1-2',
        image: '/src/assets/images/cutscene_w3_l1_victory_1795720712044.jpg',
        motion: 'zoom',
        durationMs: 9500,
        speaker: 'The Rift Warden',
        voiceText:
          'The upper bridges of the Silver Spires gleam ahead in the morning sun. Rest your voice, Runner. Even higher peaks await.',
        captions: [
          'The upper Silver Spires stand open ahead.',
          'World 3 · Level 1 Complete!',
        ],
        voiceStyle: 'Hopeful, poised veteran mentor looking up toward alpine citadels.',
        accent: 'violet',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'Terrace Breached',
    subtitle: 'World 3 · Level 1 Defeat',
    beats: [
      {
        id: 'w3-l01-def-v1-1',
        image: '/src/assets/images/cutscene_w3_defeat_breach_1797260283902.jpg',
        motion: 'zoom',
        durationMs: 9000,
        speaker: 'The Rift Warden',
        voiceText:
          'Those Gale Wraiths dashed right past our outer bend. Cluster a Frost Totem and Gravity Snare right on the hairpin curve to shut down their wind bursts.',
        captions: [
          'The Gale Wraith wind dashes slipped past the terrace defense.',
          'Tip: cluster a Frost Totem and Gravity Snare near the middle bend and try again.',
        ],
        voiceStyle: 'Calm, supportive mentor offering tactical advice after a defeat.',
        accent: 'crimson',
      },
    ],
  },
};

export const W3_LEVEL1: LevelConfig = {
  id: 'w3-l1',
  num: 1,
  worldId: 'w3',
  worldName: 'World 3: The Silver Spires',
  name: 'Dawnbreak Terrace',
  headline: 'Hold Dawnbreak Terrace',
  description:
    'Place towers anywhere on the open alpine terraces and snap trail traps anywhere along the mountain road. Slow down dashing Gale Wraiths while mastering silent-e long vowels (a_e and i_e).',
  enemiesSummary: 'Gale Wraiths, Shieldbearers, Cinder Imps, Rift Shriekers, Forge Weavers, and Brutes',
  wordsSummary: 'silent-e long a (a_e) & long i (i_e), plus runes',
  rewardSummary: 'Stonewatch Pass road opens ahead',
  nextLevelId: 'w3-l2',
  vowels: ['a_e', 'i_e'],
  defenders: ['archer', 'spike', 'golem', 'frost', 'ember', 'tesla', 'rail', 'gravity'],
  runeRate: 0.25,
  startCrystals: 520,
  waveEvery: 7,
  anchor: 20,
  minWaves: 7,
  bonusSurgeWaves: 3,
  mastery: {
    window: 10,
    need: 9,
  },
  endless: {
    hpStep: 0.16,
    countStep: 0.14,
  },
  finalBoost: 1.25,
  balance: { easy: 0.13, normal: 0.255, hard: 0.153, expert: 0.196 },
  hasWalkthrough: false,
  freePlacement: true,
  noBuildZones: [],
  noBuildPolys: [
    // Upper fortress masonry & cliff face
    { points: [[0.0, 0.0], [0.70, 0.0], [0.69, 0.065], [0.60, 0.07], [0.50, 0.085], [0.42, 0.10], [0.37, 0.13], [0.31, 0.25], [0.0, 0.36]], label: 'Fortress wall' },
    // Right sky clouds & sheer cliff drop-off
    { points: [[0.68, 0.0], [1.0, 0.0], [1.0, 0.70], [0.875, 0.52], [0.88, 0.30], [0.865, 0.20], [0.81, 0.12], [0.75, 0.08], [0.70, 0.065]], label: 'Cliff drop' },
    // Bottom-left sheer cliff drop & clouds
    { points: [[0.0, 0.44], [0.09, 0.60], [0.19, 0.82], [0.24, 1.0], [0.0, 1.0]], label: 'Cliff drop' },
  ],
  backdropImage: '/src/assets/images/cutscene_w3_l1_opening_1795720712774.jpg',
  pathUv: [
    [0.175, 0.235],
    [0.225, 0.295],
    [0.285, 0.355],
    [0.345, 0.378],
    [0.415, 0.355],
    [0.475, 0.290],
    [0.535, 0.235],
    [0.610, 0.215],
    [0.695, 0.250],
    [0.735, 0.315],
    [0.700, 0.390],
    [0.630, 0.445],
    [0.568, 0.515],
    [0.555, 0.595],
    [0.590, 0.670],
    [0.665, 0.720],
    [0.745, 0.750],
    [0.805, 0.770],
  ],
  riverUv: [],
  riftUv: [0.165, 0.165],
  campUv: [0.848, 0.775],
  wardenUv: [0.775, 0.875],
  pads: [],
  waves: [
    {
      hp: 1.12,
      groups: [
        { type: 'galewraith', count: 6, gap: 2.1 },
        { type: 'shieldbearer', count: 5, gap: 2.7, delay: 3.5 },
        { type: 'cinderimp', count: 4, gap: 0.72, delay: 7.5 },
      ],
    },
    {
      hp: 1.3,
      groups: [
        { type: 'galewraith', count: 8, gap: 1.75 },
        { type: 'shrieker', count: 8, gap: 1.85, delay: 3.0 },
        { type: 'shieldbearer', count: 6, gap: 2.4, delay: 6.5 },
        { type: 'cinderimp', count: 14, gap: 0.6, delay: 10.5 },
      ],
    },
    {
      hp: 1.5,
      groups: [
        { type: 'galewraith', count: 10, gap: 1.5 },
        { type: 'weaver', count: 4, gap: 3.0, delay: 2.5 },
        { type: 'shrieker', count: 10, gap: 1.55, delay: 5.5 },
        { type: 'splitter', count: 6, gap: 2.2, delay: 9.0 },
      ],
    },
    {
      hp: 1.74,
      groups: [
        { type: 'shieldbearer', count: 8, gap: 1.95 },
        { type: 'galewraith', count: 12, gap: 1.35, delay: 2.5 },
        { type: 'weaver', count: 5, gap: 2.7, delay: 5.5 },
        { type: 'shrieker', count: 11, gap: 1.4, delay: 8.5 },
        { type: 'cinderimp', count: 18, gap: 0.5, delay: 12.0 },
      ],
    },
    {
      hp: 2.0,
      groups: [
        { type: 'galewraith', count: 14, gap: 1.2 },
        { type: 'shieldbearer', count: 10, gap: 1.8, delay: 2.2 },
        { type: 'weaver', count: 6, gap: 2.5, delay: 5.0 },
        { type: 'shrieker', count: 13, gap: 1.3, delay: 8.0 },
        { type: 'brute', count: 4, gap: 2.8, delay: 11.0 },
        { type: 'splitter', count: 6, gap: 2.0, delay: 14.0 },
      ],
    },
    {
      hp: 2.28,
      groups: [
        { type: 'galewraith', count: 16, gap: 1.1 },
        { type: 'shieldbearer', count: 11, gap: 1.7, delay: 2.0 },
        { type: 'weaver', count: 7, gap: 2.3, delay: 4.5 },
        { type: 'shrieker', count: 15, gap: 1.2, delay: 7.5 },
        { type: 'brute', count: 5, gap: 2.55, delay: 11.0 },
        { type: 'cinderimp', count: 22, gap: 0.44, delay: 14.5 },
      ],
    },
    {
      hp: 2.55,
      groups: [
        { type: 'galewraith', count: 18, gap: 1.0 },
        { type: 'shieldbearer', count: 13, gap: 1.6, delay: 2.0 },
        { type: 'weaver', count: 8, gap: 2.1, delay: 4.5 },
        { type: 'shrieker', count: 16, gap: 1.12, delay: 7.5 },
        { type: 'brute', count: 6, gap: 2.35, delay: 11.0 },
        { type: 'splitter', count: 7, gap: 1.9, delay: 14.0 },
        { type: 'cinderimp', count: 26, gap: 0.4, delay: 16.5 },
      ],
    },
  ],
  realWords: W3_L1_REAL_WORDS,
  runes: W3_L1_RUNES,
  cutscenes: W3_L1_CUTSCENES,
};

// ---------------------------------------------------------------------------
// World 3 · Level 2: Stonewatch Pass (Silent-E Long o_e + a_e & i_e review)
// ---------------------------------------------------------------------------
export const W3_L2_REAL_WORDS: WordEntry[] = [
  // Long o (o_e)
  { w: 'home', kind: 'real', pattern: 'o_e', tiles: ['h', 'o', 'm', 'e'], targetTileIdx: 1, options: ['hum', 'hike'], es: 'casa' },
  { w: 'hope', kind: 'real', pattern: 'o_e', tiles: ['h', 'o', 'p', 'e'], targetTileIdx: 1, options: ['hop', 'hate'], es: 'esperanza' },
  { w: 'note', kind: 'real', pattern: 'o_e', tiles: ['n', 'o', 't', 'e'], targetTileIdx: 1, options: ['not', 'nine'], es: 'nota', cognate: true },
  { w: 'rope', kind: 'real', pattern: 'o_e', tiles: ['r', 'o', 'p', 'e'], targetTileIdx: 1, options: ['rap', 'ride'], es: 'cuerda' },
  { w: 'robe', kind: 'real', pattern: 'o_e', tiles: ['r', 'o', 'b', 'e'], targetTileIdx: 1, options: ['rob', 'rib'], es: 'bata' },
  { w: 'code', kind: 'real', pattern: 'o_e', tiles: ['c', 'o', 'd', 'e'], targetTileIdx: 1, options: ['cod', 'cake'], es: 'código', cognate: true },
  { w: 'zone', kind: 'real', pattern: 'o_e', tiles: ['z', 'o', 'n', 'e'], targetTileIdx: 1, options: ['zip', 'zap'], es: 'zona', cognate: true },
  { w: 'joke', kind: 'real', pattern: 'o_e', tiles: ['j', 'o', 'k', 'e'], targetTileIdx: 1, options: ['jug', 'jab'], es: 'chiste' },
  { w: 'vote', kind: 'real', pattern: 'o_e', tiles: ['v', 'o', 't', 'e'], targetTileIdx: 1, options: ['vat', 'vet'], es: 'votar', cognate: true },
  { w: 'pole', kind: 'real', pattern: 'o_e', tiles: ['p', 'o', 'l', 'e'], targetTileIdx: 1, options: ['pot', 'pine'], es: 'poste' },
  { w: 'stone', kind: 'real', pattern: 'o_e', tiles: ['st', 'o', 'n', 'e'], targetTileIdx: 1, options: ['stun', 'stem'], es: 'piedra' },
  { w: 'spoke', kind: 'real', pattern: 'o_e', tiles: ['sp', 'o', 'k', 'e'], targetTileIdx: 1, options: ['spun', 'spin'], es: 'habló' },
  { w: 'froze', kind: 'real', pattern: 'o_e', tiles: ['fr', 'o', 'z', 'e'], targetTileIdx: 1, options: ['frog', 'frill'], es: 'se congeló' },
  { w: 'chose', kind: 'real', pattern: 'o_e', tiles: ['ch', 'o', 's', 'e'], targetTileIdx: 1, options: ['chop', 'chip'], es: 'eligió' },
  // Review: Long a (a_e)
  { w: 'gate', kind: 'real', pattern: 'a_e', tiles: ['g', 'a', 't', 'e'], targetTileIdx: 1, options: ['got', 'get'], es: 'portón' },
  { w: 'name', kind: 'real', pattern: 'a_e', tiles: ['n', 'a', 'm', 'e'], targetTileIdx: 1, options: ['nine', 'nap'], es: 'nombre' },
  { w: 'tape', kind: 'real', pattern: 'a_e', tiles: ['t', 'a', 'p', 'e'], targetTileIdx: 1, options: ['tap', 'top'], es: 'cinta' },
  // Review: Long i (i_e)
  { w: 'time', kind: 'real', pattern: 'i_e', tiles: ['t', 'i', 'm', 'e'], targetTileIdx: 1, options: ['tame', 'tin'], es: 'tiempo' },
  { w: 'kite', kind: 'real', pattern: 'i_e', tiles: ['k', 'i', 't', 'e'], targetTileIdx: 1, options: ['kit', 'cat'], es: 'cometa' },
  { w: 'ride', kind: 'real', pattern: 'i_e', tiles: ['r', 'i', 'd', 'e'], targetTileIdx: 1, options: ['rid', 'red'], es: 'montar' },
];

export const W3_L2_RUNES: WordEntry[] = [
  { w: 'zote', kind: 'rune', pattern: 'o_e', tiles: ['z', 'o', 't', 'e'], targetTileIdx: 1, options: ['zot', 'zite'], azureRef: 'zote' },
  { w: 'vope', kind: 'rune', pattern: 'o_e', tiles: ['v', 'o', 'p', 'e'], targetTileIdx: 1, options: ['vop', 'vipe'], azureRef: 'vope' },
  { w: 'fobe', kind: 'rune', pattern: 'o_e', tiles: ['f', 'o', 'b', 'e'], targetTileIdx: 1, options: ['fob', 'fibe'], azureRef: 'fobe' },
  { w: 'jome', kind: 'rune', pattern: 'o_e', tiles: ['j', 'o', 'm', 'e'], targetTileIdx: 1, options: ['jom', 'jime'], azureRef: 'jome' },
  { w: 'dobe', kind: 'rune', pattern: 'o_e', tiles: ['d', 'o', 'b', 'e'], targetTileIdx: 1, options: ['dob', 'dabe'], azureRef: 'dobe' },
  { w: 'tobe', kind: 'rune', pattern: 'o_e', tiles: ['t', 'o', 'b', 'e'], targetTileIdx: 1, options: ['tob', 'tibe'], azureRef: 'tobe' },
  { w: 'bape', kind: 'rune', pattern: 'a_e', tiles: ['b', 'a', 'p', 'e'], targetTileIdx: 1, options: ['bipe', 'bap'], azureRef: 'bape' },
  { w: 'zime', kind: 'rune', pattern: 'i_e', tiles: ['z', 'i', 'm', 'e'], targetTileIdx: 1, options: ['zame', 'zim'], azureRef: 'zime' },
];

export const W3_L2_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Stonewatch Pass',
    subtitle: 'World 3 · Level 2 Opening',
    beats: [
      {
        id: 'w3-l02-open-v1-1',
        image: '/src/assets/images/cutscene_w3_l2_opening_1797259812463.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: ['Stonewatch Pass. Master silent-e long o (o_e) to seal the pass.'],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Stonewatch Pass Sealed',
    subtitle: 'World 3 · Level 2 Victory',
    beats: [
      {
        id: 'w3-l02-vic-v1-1',
        image: '/src/assets/images/cutscene_w3_l2_victory_1797259813410.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: ['Stonewatch Pass is sealed. Long o (o_e) mastered.'],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'Pass Breached',
    subtitle: 'World 3 · Level 2 Defeat',
    beats: [
      {
        id: 'w3-l02-def-v1-1',
        image: '/src/assets/images/cutscene_w3_defeat_breach_1797260283902.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: ['The rift creatures broke through the pass. Regroup and try again.'],
        accent: 'crimson',
      },
    ],
  },
};

export const W3_LEVEL2: LevelConfig = {
  id: 'w3-l2',
  num: 2,
  worldId: 'w3',
  worldName: 'World 3: The Silver Spires',
  name: 'Stonewatch Pass',
  headline: 'Hold Stonewatch Pass',
  description:
    'Wind-carved watchtowers guard the switchbacks of Stonewatch Pass. Build inside the hairpin turns to cover two roads at once while you master silent-e long o (o_e) and keep your a_e and i_e skills sharp.',
  enemiesSummary:
    'Crag Trolls, Granite Shellbacks, Gale Wraiths, Shieldbearers, Rift Shriekers, Forge Weavers, Cinder Imps, Rift Splitters, and Ironbark Brutes',
  wordsSummary: 'silent-e long o (o_e), with a_e and i_e review, plus runes',
  rewardSummary: 'Long o (o_e) sealed',
  nextLevelId: 'w3-l3',
  vowels: ['o_e', 'a_e', 'i_e'],
  defenders: [...W3_LEVEL1.defenders, 'acid'],
  runeRate: 0.28,
  startCrystals: 520,
  waveEvery: W3_LEVEL1.waveEvery,
  anchor: W3_LEVEL1.anchor,
  minWaves: 7,
  bonusSurgeWaves: W3_LEVEL1.bonusSurgeWaves,
  mastery: { ...W3_LEVEL1.mastery },
  endless: { ...W3_LEVEL1.endless },
  finalBoost: W3_LEVEL1.finalBoost,
  balance: { easy: 0.118, normal: 0.269, hard: 0.172, expert: 0.193 },
  countScale: { normal: 0.77 },
  hasWalkthrough: false,
  freePlacement: true,
  noBuildZones: [],
  noBuildPolys: [
    // Top-left sky clouds & cliff drop-off
    { points: [[0.0, 0.0], [0.43, 0.0], [0.39, 0.14], [0.31, 0.17], [0.24, 0.24], [0.15, 0.30], [0.06, 0.40], [0.0, 0.30]], label: 'Cliff drop' },
    // Far-left rocky cliff outcrop
    { points: [[0.0, 0.28], [0.045, 0.37], [0.068, 0.54], [0.045, 0.60], [0.0, 0.60]], label: 'Cliff wall' },
    // Upper mountain cliff wall along top edge
    { points: [[0.39, 0.0], [0.68, 0.0], [0.68, 0.14], [0.66, 0.14], [0.56, 0.12], [0.44, 0.15], [0.39, 0.13]], label: 'Mountain cliff' },
    // Ruined stone watchtower gate housing the Rift & flanking boulders (upper right)
    { points: [[0.67, 0.0], [0.95, 0.0], [0.95, 0.28], [0.89, 0.28], [0.85, 0.22], [0.76, 0.17], [0.67, 0.16]], label: 'Watchtower gate' },
    // Far-right cliff wall beside upper gate and outer right hairpin rim
    { points: [[0.94, 0.0], [1.0, 0.0], [1.0, 0.54], [0.935, 0.54], [0.92, 0.42], [0.935, 0.34], [0.90, 0.28]], label: 'Cliff wall' },
    // Upper gorge watchtower (north side of the gorge)
    { points: [[0.606, 0.355], [0.666, 0.355], [0.668, 0.645], [0.604, 0.645]], label: 'Watchtower' },
    // Lower gorge watchtower (south side of the gorge)
    { points: [[0.706, 0.455], [0.766, 0.455], [0.766, 0.820], [0.702, 0.820]], label: 'Watchtower' },
    // Rocky gorge wall & cleft north of the bridge
    { points: [[0.48, 0.52], [0.55, 0.465], [0.61, 0.460], [0.61, 0.66], [0.54, 0.73], [0.495, 0.69], [0.475, 0.59]], label: 'Gorge wall' },
    // Misty chasm directly beneath the stone arch bridge
    { points: [[0.585, 0.79], [0.665, 0.69], [0.71, 0.70], [0.72, 1.0], [0.595, 1.0]], label: 'Chasm' },
    // Bottom-right cliff drop & clouds
    { points: [[0.765, 0.66], [0.885, 0.61], [0.94, 0.53], [1.0, 0.48], [1.0, 1.0], [0.715, 1.0], [0.72, 0.81], [0.765, 0.81]], label: 'Cliff drop' },
    // Bottom-left cliff notch beneath the lower terrace
    { points: [[0.20, 0.94], [0.255, 0.79], [0.268, 0.84], [0.255, 1.0], [0.20, 1.0]], label: 'Cliff drop' },
  ],
  backdropImage: '/src/assets/images/map_w3_l2_stonewatch_pass_1796265861378.jpg',
  pathUv: [
    [0.818, 0.175],
    [0.785, 0.232],
    [0.720, 0.253],
    [0.600, 0.232],
    [0.470, 0.212],
    [0.365, 0.222],
    [0.275, 0.270],
    [0.195, 0.335],
    [0.135, 0.410],
    [0.125, 0.485],
    [0.185, 0.568],
    [0.265, 0.575],
    [0.360, 0.525],
    [0.445, 0.455],
    [0.540, 0.410],
    [0.665, 0.385],
    [0.775, 0.375],
    [0.865, 0.410],
    [0.895, 0.495],
    [0.855, 0.585],
    [0.770, 0.618],
    [0.680, 0.655],
    [0.605, 0.718],
    [0.538, 0.790],
    [0.488, 0.845],
  ],
  riverUv: [],
  riftUv: [0.822, 0.115],
  campUv: [0.464, 0.865],
  wardenUv: [0.568, 0.888],
  pads: [],
  waves: [
    {
      hp: 1.12,
      groups: [
        { type: 'shieldbearer', count: 4, gap: 2.7 },
        { type: 'galewraith', count: 4, gap: 2.1, delay: 3.5 },
        { type: 'cragtroll', count: 1, gap: 1, delay: 8 },
        { type: 'cinderimp', count: 4, gap: 0.72, delay: 11 },
      ],
    },
    {
      hp: 1.3,
      groups: [
        { type: 'galewraith', count: 6, gap: 1.75 },
        { type: 'shrieker', count: 4, gap: 1.85, delay: 3 },
        { type: 'shieldbearer', count: 5, gap: 2.4, delay: 6.5 },
        { type: 'shellback', count: 1, gap: 1, delay: 10 },
        { type: 'cinderimp', count: 8, gap: 0.6, delay: 13 },
      ],
    },
    {
      hp: 1.5,
      groups: [
        { type: 'galewraith', count: 8, gap: 1.5 },
        { type: 'weaver', count: 4, gap: 3, delay: 2.5 },
        { type: 'shrieker', count: 6, gap: 1.55, delay: 5.5 },
        { type: 'cragtroll', count: 2, gap: 3, delay: 8 },
        { type: 'splitter', count: 5, gap: 2.2, delay: 10 },
      ],
    },
    {
      hp: 1.74,
      groups: [
        { type: 'shieldbearer', count: 6, gap: 1.95 },
        { type: 'shellback', count: 3, gap: 2.6, delay: 2.5 },
        { type: 'galewraith', count: 9, gap: 1.35, delay: 4.5 },
        { type: 'weaver', count: 4, gap: 2.7, delay: 7 },
        { type: 'shrieker', count: 7, gap: 1.4, delay: 9 },
        { type: 'cinderimp', count: 10, gap: 0.5, delay: 12 },
      ],
    },
    {
      hp: 2.0,
      groups: [
        { type: 'galewraith', count: 10, gap: 1.2 },
        { type: 'shellback', count: 4, gap: 2.4, delay: 2.2 },
        { type: 'cragtroll', count: 3, gap: 2.6, delay: 5 },
        { type: 'weaver', count: 5, gap: 2.5, delay: 7.5 },
        { type: 'shrieker', count: 8, gap: 1.3, delay: 9.5 },
        { type: 'brute', count: 3, gap: 2.8, delay: 12 },
        { type: 'splitter', count: 5, gap: 2, delay: 14 },
      ],
    },
    {
      hp: 2.28,
      groups: [
        { type: 'galewraith', count: 12, gap: 1.1 },
        { type: 'shieldbearer', count: 8, gap: 1.7, delay: 2 },
        { type: 'shellback', count: 5, gap: 2.2, delay: 4.5 },
        { type: 'weaver', count: 6, gap: 2.3, delay: 7 },
        { type: 'shrieker', count: 9, gap: 1.2, delay: 9 },
        { type: 'cragtroll', count: 4, gap: 2.2, delay: 11.5 },
        { type: 'cinderimp', count: 12, gap: 0.44, delay: 14.5 },
      ],
    },
    {
      hp: 2.55,
      groups: [
        { type: 'galewraith', count: 12, gap: 1 },
        { type: 'shellback', count: 6, gap: 2, delay: 2 },
        { type: 'shieldbearer', count: 8, gap: 1.6, delay: 4 },
        { type: 'weaver', count: 6, gap: 2.1, delay: 6.5 },
        { type: 'shrieker', count: 10, gap: 1.12, delay: 8.5 },
        { type: 'brute', count: 4, gap: 2.35, delay: 11 },
        { type: 'cinderimp', count: 12, gap: 0.4, delay: 14 },
        { type: 'cragtroll', count: 6, gap: 1.1, delay: 20 },
      ],
    },
  ],
  realWords: W3_L2_REAL_WORDS,
  runes: W3_L2_RUNES,
  cutscenes: W3_L2_CUTSCENES,
};

// ---------------------------------------------------------------------------
// World 3 · Level 3: Skyreach Bridge (Silent-E Long u_e & Long e_e + review)
// ---------------------------------------------------------------------------
export const W3_L3_REAL_WORDS: WordEntry[] = [
  // Long u (u_e): /juː/ as in cube
  { w: 'cube', kind: 'real', pattern: 'u_e', tiles: ['c', 'u', 'b', 'e'], targetTileIdx: 1, options: ['cub', 'cab'], es: 'cubo', cognate: true },
  { w: 'cute', kind: 'real', pattern: 'u_e', tiles: ['c', 'u', 't', 'e'], targetTileIdx: 1, options: ['cut', 'cat'], es: 'lindo' },
  { w: 'mule', kind: 'real', pattern: 'u_e', tiles: ['m', 'u', 'l', 'e'], targetTileIdx: 1, options: ['mull', 'made'], es: 'mula', cognate: true },
  { w: 'mute', kind: 'real', pattern: 'u_e', tiles: ['m', 'u', 't', 'e'], targetTileIdx: 1, options: ['mutt', 'mat'], es: 'silenciar' },
  { w: 'fuse', kind: 'real', pattern: 'u_e', tiles: ['f', 'u', 's', 'e'], targetTileIdx: 1, options: ['fuzz', 'fan'], es: 'fusible', cognate: true },
  { w: 'fume', kind: 'real', pattern: 'u_e', tiles: ['f', 'u', 'm', 'e'], targetTileIdx: 1, options: ['fum', 'fin'], es: 'humo' },
  { w: 'use', kind: 'real', pattern: 'u_e', tiles: ['u', 's', 'e'], targetTileIdx: 0, options: ['up', 'yes'], es: 'usar', cognate: true },
  // Long u (u_e): /uː/ as in rule
  { w: 'tube', kind: 'real', pattern: 'u_e', tiles: ['t', 'u', 'b', 'e'], targetTileIdx: 1, options: ['tub', 'tab'], es: 'tubo', cognate: true, vowelSound: 'u_e_oo' },
  { w: 'tune', kind: 'real', pattern: 'u_e', tiles: ['t', 'u', 'n', 'e'], targetTileIdx: 1, options: ['tone', 'tan'], es: 'melodía', vowelSound: 'u_e_oo' },
  { w: 'dune', kind: 'real', pattern: 'u_e', tiles: ['d', 'u', 'n', 'e'], targetTileIdx: 1, options: ['den', 'dime'], es: 'duna', cognate: true, vowelSound: 'u_e_oo' },
  { w: 'rude', kind: 'real', pattern: 'u_e', tiles: ['r', 'u', 'd', 'e'], targetTileIdx: 1, options: ['rod', 'ride'], es: 'grosero', vowelSound: 'u_e_oo' },
  { w: 'rule', kind: 'real', pattern: 'u_e', tiles: ['r', 'u', 'l', 'e'], targetTileIdx: 1, options: ['role', 'rail'], es: 'regla', vowelSound: 'u_e_oo' },
  { w: 'dude', kind: 'real', pattern: 'u_e', tiles: ['d', 'u', 'd', 'e'], targetTileIdx: 1, options: ['dud', 'dig'], es: 'tipo', vowelSound: 'u_e_oo' },
  // Long e (e_e)
  { w: 'these', kind: 'real', pattern: 'e_e', tiles: ['th', 'e', 's', 'e'], targetTileIdx: 1, options: ['those', 'this'], es: 'estos' },
  { w: 'theme', kind: 'real', pattern: 'e_e', tiles: ['th', 'e', 'm', 'e'], targetTileIdx: 1, options: ['them', 'thin'], es: 'tema', cognate: true },
  // Review (no lock): a_e, i_e, o_e copied from W3_L1 and W3_L2
  { w: 'cake', kind: 'real', pattern: 'a_e', tiles: ['c', 'a', 'k', 'e'], targetTileIdx: 1, options: ['cap', 'bike'], es: 'pastel' },
  { w: 'bike', kind: 'real', pattern: 'i_e', tiles: ['b', 'i', 'k', 'e'], targetTileIdx: 1, options: ['bake', 'back'], es: 'bicicleta' },
  { w: 'gate', kind: 'real', pattern: 'a_e', tiles: ['g', 'a', 't', 'e'], targetTileIdx: 1, options: ['got', 'get'], es: 'portón' },
  { w: 'time', kind: 'real', pattern: 'i_e', tiles: ['t', 'i', 'm', 'e'], targetTileIdx: 1, options: ['tame', 'tin'], es: 'tiempo' },
  { w: 'hope', kind: 'real', pattern: 'o_e', tiles: ['h', 'o', 'p', 'e'], targetTileIdx: 1, options: ['hop', 'hate'], es: 'esperanza' },
  { w: 'stone', kind: 'real', pattern: 'o_e', tiles: ['st', 'o', 'n', 'e'], targetTileIdx: 1, options: ['stun', 'stem'], es: 'piedra' },
];

export const W3_L3_RUNES: WordEntry[] = [
  { w: 'pume', kind: 'rune', pattern: 'u_e', tiles: ['p', 'u', 'm', 'e'], targetTileIdx: 1, options: ['pum', 'pime'], azureRef: 'pume' },
  { w: 'vune', kind: 'rune', pattern: 'u_e', tiles: ['v', 'u', 'n', 'e'], targetTileIdx: 1, options: ['vun', 'vane'], azureRef: 'vune' },
  { w: 'hube', kind: 'rune', pattern: 'u_e', tiles: ['h', 'u', 'b', 'e'], targetTileIdx: 1, options: ['hub', 'hike'], azureRef: 'hube' },
  { w: 'rupe', kind: 'rune', pattern: 'u_e', tiles: ['r', 'u', 'p', 'e'], targetTileIdx: 1, options: ['rup', 'ripe'], azureRef: 'rupe', vowelSound: 'u_e_oo', noSpeak: true },
  { w: 'zede', kind: 'rune', pattern: 'e_e', tiles: ['z', 'e', 'd', 'e'], targetTileIdx: 1, options: ['zed', 'zade'], azureRef: 'zede' },
  { w: 'kete', kind: 'rune', pattern: 'e_e', tiles: ['k', 'e', 't', 'e'], targetTileIdx: 1, options: ['ket', 'kite'], azureRef: 'kete' },
  { w: 'vede', kind: 'rune', pattern: 'e_e', tiles: ['v', 'e', 'd', 'e'], targetTileIdx: 1, options: ['ved', 'vade'], azureRef: 'vede', noSpeak: true },
  { w: 'zeme', kind: 'rune', pattern: 'e_e', tiles: ['z', 'e', 'm', 'e'], targetTileIdx: 1, options: ['zem', 'zome'], azureRef: 'zeme' },
  { w: 'tepe', kind: 'rune', pattern: 'e_e', tiles: ['t', 'e', 'p', 'e'], targetTileIdx: 1, options: ['tep', 'tape'], azureRef: 'tepe' },
];

export const W3_L3_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Skyreach Bridge',
    subtitle: 'World 3 · Level 3 Opening',
    beats: [
      {
        id: 'w3-l03-open-v1-1',
        image: '/src/assets/images/cutscene_w3_l3_opening_1797259813941.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: ['Skyreach Bridge. Master silent-e long u (u_e) and long e (e_e) to cross the spires.'],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Skyreach Bridge Sealed',
    subtitle: 'World 3 · Level 3 Victory',
    beats: [
      {
        id: 'w3-l03-vic-v1-1',
        image: '/src/assets/images/cutscene_w3_l3_victory_1797259816588.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: ['Skyreach Bridge is sealed. Long u and long e mastered.'],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'Bridge Breached',
    subtitle: 'World 3 · Level 3 Defeat',
    beats: [
      {
        id: 'w3-l03-def-v1-1',
        image: '/src/assets/images/cutscene_w3_defeat_breach_1797260283902.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: ['The rift creatures took the bridge. Regroup and try again.'],
        accent: 'crimson',
      },
    ],
  },
};

export const W3_LEVEL3: LevelConfig = {
  ...W3_LEVEL2,
  id: 'w3-l3',
  num: 3,
  name: 'Skyreach Bridge',
  headline: 'Cross Skyreach Bridge',
  description:
    'Rope bridges swing between three stone spires above the clouds. Hold the crossing while you master silent-e long u (u_e) and long e (e_e).',
  wordsSummary: 'silent-e long u (u_e) and long e (e_e), with a_e, i_e and o_e review, plus runes',
  rewardSummary: 'Long u and long e sealed',
  nextLevelId: 'w3-l4',
  vowels: ['u_e', 'e_e'],
  defenders: [...W3_LEVEL2.defenders, 'foam'],
  runeRate: 0.30,
  minWaves: 7,
  balance: { easy: 0.20, normal: 0.322, hard: 0.194, expert: 0.219 },
  waves: [
    { hp: 1.12, groups: [ { type: 'shieldbearer', count: 4, gap: 2.7 }, { type: 'galewraith', count: 4, gap: 2.1, delay: 3.5 }, { type: 'rimehound', count: 1, gap: 1, delay: 9 } ] },
    { hp: 1.3, groups: [ { type: 'galewraith', count: 6, gap: 1.75 }, { type: 'shrieker', count: 3, gap: 1.85, delay: 3 }, { type: 'shieldbearer', count: 4, gap: 2.4, delay: 6.5 }, { type: 'wyvern', count: 1, gap: 1, delay: 10 }, { type: 'rimehound', count: 4, gap: 0.8, delay: 13 } ] },
    { hp: 1.5, groups: [ { type: 'galewraith', count: 7, gap: 1.5 }, { type: 'weaver', count: 4, gap: 3, delay: 2.5 }, { type: 'wyvern', count: 3, gap: 2.2, delay: 5.5 }, { type: 'cragtroll', count: 2, gap: 3, delay: 8 }, { type: 'rimehound', count: 5, gap: 0.7, delay: 11 } ] },
    { hp: 1.74, groups: [ { type: 'shieldbearer', count: 6, gap: 1.95 }, { type: 'shellback', count: 2, gap: 2.6, delay: 2.5 }, { type: 'galewraith', count: 8, gap: 1.35, delay: 4.5 }, { type: 'wyvern', count: 4, gap: 1.9, delay: 7 }, { type: 'shrieker', count: 4, gap: 1.4, delay: 9 }, { type: 'rimehound', count: 6, gap: 0.6, delay: 12 } ] },
    { hp: 2.0, groups: [ { type: 'galewraith', count: 9, gap: 1.2 }, { type: 'shellback', count: 3, gap: 2.4, delay: 2.2 }, { type: 'cragtroll', count: 3, gap: 2.6, delay: 5 }, { type: 'weaver', count: 4, gap: 2.5, delay: 7.5 }, { type: 'wyvern', count: 5, gap: 1.7, delay: 9.5 }, { type: 'rimehound', count: 8, gap: 0.55, delay: 12 }, { type: 'brute', count: 3, gap: 2.8, delay: 14 } ] },
    { hp: 2.28, groups: [ { type: 'galewraith', count: 10, gap: 1.1 }, { type: 'shieldbearer', count: 7, gap: 1.7, delay: 2 }, { type: 'shellback', count: 4, gap: 2.2, delay: 4.5 }, { type: 'wyvern', count: 6, gap: 1.5, delay: 7 }, { type: 'shrieker', count: 5, gap: 1.2, delay: 9 }, { type: 'cragtroll', count: 3, gap: 2.2, delay: 11.5 }, { type: 'rimehound', count: 10, gap: 0.5, delay: 14.5 } ] },
    { hp: 2.55, groups: [ { type: 'galewraith', count: 10, gap: 1 }, { type: 'shellback', count: 5, gap: 2, delay: 2 }, { type: 'shieldbearer', count: 7, gap: 1.6, delay: 4 }, { type: 'weaver', count: 5, gap: 2.1, delay: 6.5 }, { type: 'wyvern', count: 7, gap: 1.4, delay: 8.5 }, { type: 'brute', count: 4, gap: 2.35, delay: 11 }, { type: 'rimehound', count: 8, gap: 0.7, delay: 20 } ] },
  ],
  realWords: W3_L3_REAL_WORDS,
  runes: W3_L3_RUNES,
  cutscenes: W3_L3_CUTSCENES,
  noBuildZones: [],
  noBuildPolys: [
    // Broken stone rift arch and flanking boulders on upper-left spire
    { points: [[0.075, 0.0], [0.200, 0.0], [0.200, 0.135], [0.160, 0.165], [0.155, 0.195], [0.080, 0.210], [0.075, 0.100]], label: 'Rift arch' },
    // Clouds along top-left margin outside upper-left spire
    { points: [[0.0, 0.0], [0.080, 0.0], [0.080, 0.165], [0.052, 0.205], [0.048, 0.255], [0.0, 0.265]], label: 'Top-left clouds' },
    // Clouds across top edge between upper-left spire and center spire
    { points: [[0.195, 0.0], [0.650, 0.0], [0.650, 0.082], [0.560, 0.108], [0.502, 0.160], [0.498, 0.205], [0.456, 0.255], [0.422, 0.308], [0.312, 0.262], [0.320, 0.185], [0.290, 0.145], [0.240, 0.110], [0.195, 0.098]], label: 'Upper clouds' },
    // Clouds along top-right and far-right margin
    { points: [[0.640, 0.0], [1.0, 0.0], [1.0, 1.0], [0.850, 1.0], [0.862, 0.865], [0.850, 0.825], [0.812, 0.770], [0.765, 0.732], [0.708, 0.718], [0.880, 0.650], [0.892, 0.385], [0.894, 0.285], [0.865, 0.185], [0.815, 0.110], [0.745, 0.078], [0.640, 0.082]], label: 'Right clouds' },
    // First rope-and-plank bridge and clouds directly around it (trail defenders snap to road; towers blocked)
    { points: [[0.260, 0.232], [0.428, 0.310], [0.412, 0.382], [0.245, 0.308]], label: 'First rope bridge' },
    // Left spire cliff face, cloud chasm under Bridge 1, center spire west cliff, and entire bottom-left cloud sea
    { points: [[0.0, 0.250], [0.055, 0.250], [0.100, 0.300], [0.155, 0.340], [0.200, 0.358], [0.248, 0.332], [0.262, 0.305], [0.408, 0.378], [0.402, 0.405], [0.440, 0.480], [0.500, 0.535], [0.558, 0.565], [0.642, 0.570], [0.642, 0.718], [0.585, 0.730], [0.540, 0.775], [0.510, 0.845], [0.505, 0.885], [0.520, 0.945], [0.550, 1.0], [0.0, 1.0]], label: 'Left cliffs and clouds' },
    // Center spire south-east cliff face and clouds between center spire and lower spire
    { points: [[0.696, 0.562], [0.740, 0.550], [0.805, 0.505], [0.858, 0.452], [0.892, 0.380], [0.895, 0.665], [0.770, 0.738], [0.702, 0.720]], label: 'Center spire cliff and clouds' },
    // Second rope-and-plank bridge and clouds immediately beside it (trail defenders snap to road; towers blocked)
    { points: [[0.640, 0.556], [0.702, 0.556], [0.702, 0.724], [0.640, 0.724]], label: 'Second rope bridge' },
    // Lower spire bottom cliff edges
    { points: [[0.505, 0.930], [0.545, 0.965], [0.620, 0.985], [0.750, 0.985], [0.820, 0.955], [0.860, 0.895], [0.865, 1.0], [0.505, 1.0]], label: 'Lower spire cliff' },
  ],
  backdropImage: '/src/assets/images/map_w3_l3_skyreach_bridge_1796326740614.jpg',
  pathUv: [
    [0.132, 0.180],
    [0.165, 0.215],
    [0.215, 0.232],
    [0.262, 0.260],
    [0.295, 0.288],
    [0.338, 0.318],
    [0.382, 0.338],
    [0.415, 0.348],
    [0.455, 0.352],
    [0.498, 0.336],
    [0.528, 0.282],
    [0.553, 0.218],
    [0.595, 0.165],
    [0.655, 0.138],
    [0.720, 0.145],
    [0.785, 0.182],
    [0.831, 0.252],
    [0.842, 0.322],
    [0.818, 0.395],
    [0.768, 0.452],
    [0.715, 0.482],
    [0.676, 0.512],
    [0.671, 0.562],
    [0.671, 0.615],
    [0.671, 0.668],
    [0.671, 0.718],
    [0.671, 0.785],
    [0.670, 0.865],
  ],
  riverUv: [],
  riftUv: [0.118, 0.125],
  campUv: [0.670, 0.890],
  wardenUv: [0.768, 0.860],
  pads: [],
};

// ---------------------------------------------------------------------------
// World 3 · Level 4: Mistveil Gorge (ng, nk, tch, double letters + review)
// ---------------------------------------------------------------------------
export const W3_L4_REAL_WORDS: WordEntry[] = [
  // -ng ending
  { w: 'long', kind: 'real', pattern: 'ng', tiles: ['l', 'o', 'ng'], targetTileIdx: 2, options: ['lang', 'ling'], es: 'largo' },
  { w: 'thing', kind: 'real', pattern: 'ng', tiles: ['th', 'i', 'ng'], targetTileIdx: 2, options: ['thin', 'thick'], es: 'cosa' },
  { w: 'song', kind: 'real', pattern: 'ng', tiles: ['s', 'o', 'ng'], targetTileIdx: 2, options: ['sang', 'sing'], es: 'canción' },
  { w: 'king', kind: 'real', pattern: 'ng', tiles: ['k', 'i', 'ng'], targetTileIdx: 2, options: ['kin', 'kid'], es: 'rey' },
  { w: 'ring', kind: 'real', pattern: 'ng', tiles: ['r', 'i', 'ng'], targetTileIdx: 2, options: ['rin', 'rip'], es: 'anillo' },
  { w: 'wing', kind: 'real', pattern: 'ng', tiles: ['w', 'i', 'ng'], targetTileIdx: 2, options: ['win', 'wig'], es: 'ala' },
  { w: 'hang', kind: 'real', pattern: 'ng', tiles: ['h', 'a', 'ng'], targetTileIdx: 2, options: ['hong', 'hing'], es: 'colgar' },
  { w: 'sing', kind: 'real', pattern: 'ng', tiles: ['s', 'i', 'ng'], targetTileIdx: 2, options: ['sin', 'sip'], es: 'cantar' },
  { w: 'lung', kind: 'real', pattern: 'ng', tiles: ['l', 'u', 'ng'], targetTileIdx: 2, options: ['lun', 'lug'], es: 'pulmón' },
  { w: 'sting', kind: 'real', pattern: 'ng', tiles: ['st', 'i', 'ng'], targetTileIdx: 2, options: ['stin', 'stick'], es: 'picadura o picar' },
  { w: 'cling', kind: 'real', pattern: 'ng', tiles: ['cl', 'i', 'ng'], targetTileIdx: 2, options: ['clin', 'clip'], es: 'aferrarse' },
  { w: 'fang', kind: 'real', pattern: 'ng', tiles: ['f', 'a', 'ng'], targetTileIdx: 2, options: ['fong', 'fung'], es: 'colmillo' },
  // -nk ending
  { w: 'think', kind: 'real', pattern: 'nk', tiles: ['th', 'i', 'nk'], targetTileIdx: 2, options: ['thing', 'thick'], es: 'pensar' },
  { w: 'thank', kind: 'real', pattern: 'nk', tiles: ['th', 'a', 'nk'], targetTileIdx: 2, options: ['thonk', 'think'], es: 'agradecer' },
  { w: 'bank', kind: 'real', pattern: 'nk', tiles: ['b', 'a', 'nk'], targetTileIdx: 2, options: ['vank', 'bunk'], es: 'banco', cognate: true },
  { w: 'link', kind: 'real', pattern: 'nk', tiles: ['l', 'i', 'nk'], targetTileIdx: 2, options: ['ling', 'lip'], es: 'eslabón o enlace' },
  { w: 'tank', kind: 'real', pattern: 'nk', tiles: ['t', 'a', 'nk'], targetTileIdx: 2, options: ['tang', 'tap'], es: 'tanque', cognate: true },
  { w: 'sink', kind: 'real', pattern: 'nk', tiles: ['s', 'i', 'nk'], targetTileIdx: 2, options: ['sing', 'sit'], es: 'hundirse' },
  { w: 'rank', kind: 'real', pattern: 'nk', tiles: ['r', 'a', 'nk'], targetTileIdx: 2, options: ['rang', 'rat'], es: 'rango' },
  { w: 'blank', kind: 'real', pattern: 'nk', tiles: ['bl', 'a', 'nk'], targetTileIdx: 2, options: ['vlank', 'blink'], es: 'en blanco', cognate: true },
  { w: 'blink', kind: 'real', pattern: 'nk', tiles: ['bl', 'i', 'nk'], targetTileIdx: 2, options: ['vlink', 'blank'], es: 'parpadear' },
  { w: 'ink', kind: 'real', pattern: 'nk', tiles: ['i', 'nk'], targetTileIdx: 1, options: ['in', 'it'], es: 'tinta' },
  { w: 'chunk', kind: 'real', pattern: 'nk', tiles: ['ch', 'u', 'nk'], targetTileIdx: 2, options: ['chuck', 'chug'], es: 'trozo' },
  { w: 'sank', kind: 'real', pattern: 'nk', tiles: ['s', 'a', 'nk'], targetTileIdx: 2, options: ['sang', 'sad'], es: 'se hundió' },
  // -tch ending
  { w: 'match', kind: 'real', pattern: 'tch', tiles: ['m', 'a', 'tch'], targetTileIdx: 2, options: ['mash', 'mutch'], es: 'fósforo o partido' },
  { w: 'catch', kind: 'real', pattern: 'tch', tiles: ['c', 'a', 'tch'], targetTileIdx: 2, options: ['cash', 'citch'], es: 'atrapar' },
  { w: 'pitch', kind: 'real', pattern: 'tch', tiles: ['p', 'i', 'tch'], targetTileIdx: 2, options: ['pish', 'patch'], es: 'lanzar' },
  { w: 'patch', kind: 'real', pattern: 'tch', tiles: ['p', 'a', 'tch'], targetTileIdx: 2, options: ['pash', 'pitch'], es: 'parche' },
  { w: 'ditch', kind: 'real', pattern: 'tch', tiles: ['d', 'i', 'tch'], targetTileIdx: 2, options: ['detch', 'datch'], es: 'zanja' },
  { w: 'hatch', kind: 'real', pattern: 'tch', tiles: ['h', 'a', 'tch'], targetTileIdx: 2, options: ['hash', 'hat'], es: 'escotilla' },
  { w: 'fetch', kind: 'real', pattern: 'tch', tiles: ['f', 'e', 'tch'], targetTileIdx: 2, options: ['fesh', 'fed'], es: 'ir a traer' },
  { w: 'notch', kind: 'real', pattern: 'tch', tiles: ['n', 'o', 'tch'], targetTileIdx: 2, options: ['nosh', 'not'], es: 'muesca' },
  { w: 'latch', kind: 'real', pattern: 'tch', tiles: ['l', 'a', 'tch'], targetTileIdx: 2, options: ['lash', 'lap'], es: 'pestillo' },
  { w: 'clutch', kind: 'real', pattern: 'tch', tiles: ['cl', 'u', 'tch'], targetTileIdx: 2, options: ['clush', 'club'], es: 'agarrar fuerte' },
  { w: 'stitch', kind: 'real', pattern: 'tch', tiles: ['st', 'i', 'tch'], targetTileIdx: 2, options: ['stetch', 'statch'], es: 'puntada' },
  { w: 'batch', kind: 'real', pattern: 'tch', tiles: ['b', 'a', 'tch'], targetTileIdx: 2, options: ['bash', 'bat'], es: 'tanda' },
  // Double letters (floss: ff, ll, ss)
  { w: 'still', kind: 'real', pattern: 'floss', tiles: ['st', 'i', 'll'], targetTileIdx: 2, options: ['stell', 'stall'], es: 'quieto o todavía', vowelSound: 'll' },
  { w: 'well', kind: 'real', pattern: 'floss', tiles: ['w', 'e', 'll'], targetTileIdx: 2, options: ['will', 'woll'], es: 'bien o pozo', vowelSound: 'll' },
  { w: 'off', kind: 'real', pattern: 'floss', tiles: ['o', 'ff'], targetTileIdx: 1, options: ['on', 'at'], es: 'apagado o fuera', vowelSound: 'ff' },
  { w: 'tell', kind: 'real', pattern: 'floss', tiles: ['t', 'e', 'll'], targetTileIdx: 2, options: ['tall', 'ten'], es: 'decir', vowelSound: 'll' },
  { w: 'less', kind: 'real', pattern: 'floss', tiles: ['l', 'e', 'ss'], targetTileIdx: 2, options: ['loss', 'let'], es: 'menos', vowelSound: 'ss' },
  { w: 'class', kind: 'real', pattern: 'floss', tiles: ['cl', 'a', 'ss'], targetTileIdx: 2, options: ['clash', 'clap'], es: 'clase', cognate: true, vowelSound: 'ss' },
  { w: 'miss', kind: 'real', pattern: 'floss', tiles: ['m', 'i', 'ss'], targetTileIdx: 2, options: ['mess', 'mill'], es: 'extrañar o fallar', vowelSound: 'ss' },
  { w: 'hill', kind: 'real', pattern: 'floss', tiles: ['h', 'i', 'll'], targetTileIdx: 2, options: ['hall', 'hit'], es: 'colina', vowelSound: 'll' },
  { w: 'shell', kind: 'real', pattern: 'floss', tiles: ['sh', 'e', 'll'], targetTileIdx: 2, options: ['shall', 'shed'], es: 'concha', vowelSound: 'll' },
  { w: 'grass', kind: 'real', pattern: 'floss', tiles: ['gr', 'a', 'ss'], targetTileIdx: 2, options: ['gross', 'grab'], es: 'pasto', vowelSound: 'ss' },
  { w: 'spell', kind: 'real', pattern: 'floss', tiles: ['sp', 'e', 'll'], targetTileIdx: 2, options: ['spill', 'spend'], es: 'hechizo o deletrear', vowelSound: 'll' },
  { w: 'cliff', kind: 'real', pattern: 'floss', tiles: ['cl', 'i', 'ff'], targetTileIdx: 2, options: ['cuff', 'clip'], es: 'acantilado', vowelSound: 'ff' },
  { w: 'moss', kind: 'real', pattern: 'floss', tiles: ['m', 'o', 'ss'], targetTileIdx: 2, options: ['mass', 'mob'], es: 'musgo', vowelSound: 'ss' },
  { w: 'chill', kind: 'real', pattern: 'floss', tiles: ['ch', 'i', 'll'], targetTileIdx: 2, options: ['chip', 'chat'], es: 'frío o escalofrío', vowelSound: 'll' },
  // Review end blends (no lock)
  { w: 'help', kind: 'real', pattern: 'lp', tiles: ['h', 'e', 'lp'], targetTileIdx: 2, options: ['held', 'hop'], es: 'ayudar' },
  { w: 'gift', kind: 'real', pattern: 'ft', tiles: ['g', 'i', 'ft'], targetTileIdx: 2, options: ['gill', 'gap'], es: 'regalo' },
  { w: 'left', kind: 'real', pattern: 'ft', tiles: ['l', 'e', 'ft'], targetTileIdx: 2, options: ['lift', 'let'], es: 'izquierda o se fue' },
  { w: 'desk', kind: 'real', pattern: 'sk_end', tiles: ['d', 'e', 'sk'], targetTileIdx: 2, options: ['disk', 'dust'], es: 'escritorio' },
  { w: 'next', kind: 'real', pattern: 'xt', tiles: ['n', 'e', 'xt'], targetTileIdx: 2, options: ['net', 'nest'], es: 'siguiente' },
  { w: 'mist', kind: 'real', pattern: 'st_end', tiles: ['m', 'i', 'st'], targetTileIdx: 2, options: ['mitt', 'mix'], es: 'neblina' },
  // Review silent-e words (no lock), copied from W3_L1, W3_L2 and W3_L3
  { w: 'cape', kind: 'real', pattern: 'a_e', tiles: ['c', 'a', 'p', 'e'], targetTileIdx: 1, options: ['cap', 'cup'], es: 'capa', cognate: true },
  { w: 'kite', kind: 'real', pattern: 'i_e', tiles: ['k', 'i', 't', 'e'], targetTileIdx: 1, options: ['kit', 'cat'], es: 'cometa' },
  { w: 'ride', kind: 'real', pattern: 'i_e', tiles: ['r', 'i', 'd', 'e'], targetTileIdx: 1, options: ['rid', 'red'], es: 'montar' },
  { w: 'hope', kind: 'real', pattern: 'o_e', tiles: ['h', 'o', 'p', 'e'], targetTileIdx: 1, options: ['hop', 'hate'], es: 'esperanza' },
  { w: 'note', kind: 'real', pattern: 'o_e', tiles: ['n', 'o', 't', 'e'], targetTileIdx: 1, options: ['not', 'nine'], es: 'nota', cognate: true },
  { w: 'cube', kind: 'real', pattern: 'u_e', tiles: ['c', 'u', 'b', 'e'], targetTileIdx: 1, options: ['cub', 'cab'], es: 'cubo', cognate: true },
];

export const W3_L4_RUNES: WordEntry[] = [
  { w: 'freng', kind: 'rune', pattern: 'ng', tiles: ['fr', 'e', 'ng'], targetTileIdx: 2, options: ['fren', 'frog'], azureRef: 'freng', noSpeak: true },
  { w: 'sping', kind: 'rune', pattern: 'ng', tiles: ['sp', 'i', 'ng'], targetTileIdx: 2, options: ['spin', 'spit'], azureRef: 'sping' },
  { w: 'grong', kind: 'rune', pattern: 'ng', tiles: ['gr', 'o', 'ng'], targetTileIdx: 2, options: ['gron', 'grog'], azureRef: 'grong' },
  { w: 'veng', kind: 'rune', pattern: 'ng', tiles: ['v', 'e', 'ng'], targetTileIdx: 2, options: ['ven', 'vet'], azureRef: 'veng', noSpeak: true },
  { w: 'frung', kind: 'rune', pattern: 'ng', tiles: ['fr', 'u', 'ng'], targetTileIdx: 2, options: ['frun', 'frug'], azureRef: 'frung' },
  { w: 'theng', kind: 'rune', pattern: 'ng', tiles: ['th', 'e', 'ng'], targetTileIdx: 2, options: ['then', 'thud'], azureRef: 'theng', noSpeak: true },
  { w: 'grank', kind: 'rune', pattern: 'nk', tiles: ['gr', 'a', 'nk'], targetTileIdx: 2, options: ['gran', 'grab'], azureRef: 'grank' },
  { w: 'tenk', kind: 'rune', pattern: 'nk', tiles: ['t', 'e', 'nk'], targetTileIdx: 2, options: ['teng', 'tep'], azureRef: 'tenk', noSpeak: true },
  { w: 'nonk', kind: 'rune', pattern: 'nk', tiles: ['n', 'o', 'nk'], targetTileIdx: 2, options: ['nong', 'nop'], azureRef: 'nonk' },
  { w: 'nank', kind: 'rune', pattern: 'nk', tiles: ['n', 'a', 'nk'], targetTileIdx: 2, options: ['nang', 'nap'], azureRef: 'nank' },
  { w: 'jonk', kind: 'rune', pattern: 'nk', tiles: ['j', 'o', 'nk'], targetTileIdx: 2, options: ['jong', 'job'], azureRef: 'jonk', noSpeak: true },
  { w: 'venk', kind: 'rune', pattern: 'nk', tiles: ['v', 'e', 'nk'], targetTileIdx: 2, options: ['ven', 'vet'], azureRef: 'venk' },
  { w: 'clitch', kind: 'rune', pattern: 'tch', tiles: ['cl', 'i', 'tch'], targetTileIdx: 2, options: ['clish', 'clip'], azureRef: 'clitch' },
  { w: 'sputch', kind: 'rune', pattern: 'tch', tiles: ['sp', 'u', 'tch'], targetTileIdx: 2, options: ['spush', 'spud'], azureRef: 'sputch' },
  { w: 'shatch', kind: 'rune', pattern: 'tch', tiles: ['sh', 'a', 'tch'], targetTileIdx: 2, options: ['shash', 'shad'], azureRef: 'shatch' },
  { w: 'jotch', kind: 'rune', pattern: 'tch', tiles: ['j', 'o', 'tch'], targetTileIdx: 2, options: ['josh', 'job'], azureRef: 'jotch' },
  { w: 'jetch', kind: 'rune', pattern: 'tch', tiles: ['j', 'e', 'tch'], targetTileIdx: 2, options: ['jesh', 'jet'], azureRef: 'jetch' },
  { w: 'stetch', kind: 'rune', pattern: 'tch', tiles: ['st', 'e', 'tch'], targetTileIdx: 2, options: ['stesh', 'step'], azureRef: 'stetch' },
  { w: 'fraff', kind: 'rune', pattern: 'floss', tiles: ['fr', 'a', 'ff'], targetTileIdx: 2, options: ['frap', 'frat'], azureRef: 'fraff', vowelSound: 'ff' },
  { w: 'juff', kind: 'rune', pattern: 'floss', tiles: ['j', 'u', 'ff'], targetTileIdx: 2, options: ['jug', 'jut'], azureRef: 'juff', vowelSound: 'ff' },
  { w: 'zess', kind: 'rune', pattern: 'floss', tiles: ['z', 'e', 'ss'], targetTileIdx: 2, options: ['zet', 'zed'], azureRef: 'zess', vowelSound: 'ss' },
  { w: 'peff', kind: 'rune', pattern: 'floss', tiles: ['p', 'e', 'ff'], targetTileIdx: 2, options: ['pet', 'peg'], azureRef: 'peff', vowelSound: 'ff' },
  { w: 'thuss', kind: 'rune', pattern: 'floss', tiles: ['th', 'u', 'ss'], targetTileIdx: 2, options: ['thud', 'thug'], azureRef: 'thuss', vowelSound: 'ss' },
  { w: 'vuss', kind: 'rune', pattern: 'floss', tiles: ['v', 'u', 'ss'], targetTileIdx: 2, options: ['vud', 'vug'], azureRef: 'vuss', vowelSound: 'ss' },
];

export const W3_L4_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Mistveil Gorge',
    subtitle: 'World 3 · Level 4 Opening',
    beats: [
      {
        id: 'w3-l04-open-v1-1',
        image: '/src/assets/images/cutscene_w3_l4_opening_1797259819195.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: ['Mistveil Gorge. Master the endings ng, nk, tch and double letters to hold the pass.'],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Mistveil Gorge Sealed',
    subtitle: 'World 3 · Level 4 Victory',
    beats: [
      {
        id: 'w3-l04-vic-v1-1',
        image: '/src/assets/images/cutscene_w3_l4_victory_1797259817917.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: ['Mistveil Gorge is sealed. The gorge endings are mastered.'],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'Gorge Breached',
    subtitle: 'World 3 · Level 4 Defeat',
    beats: [
      {
        id: 'w3-l04-def-v1-1',
        image: '/src/assets/images/cutscene_w3_defeat_breach_1797260283902.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: ['The rift creatures flooded the gorge. Regroup and try again.'],
        accent: 'crimson',
      },
    ],
  },
};

export const W3_LEVEL4: LevelConfig = {
  ...W3_LEVEL3,
  id: 'w3-l4',
  num: 4,
  defenders: [...W3_LEVEL3.defenders, 'lens'],
  // S-137 (Claude, Dec 7): Mistveil Gorge waves. Mist Stalkers scout alone in Wave 2 and close the level with a rush; Avalanche Rams from Wave 3.
  balance: { easy: 0.166, normal: 0.275, hard: 0.207, expert: 0.213 },
  waves: [
    { hp: 1.12, groups: [{ type: 'shieldbearer', count: 4, gap: 2.7 }, { type: 'galewraith', count: 4, gap: 2.1, delay: 3.5 }, { type: 'rimehound', count: 1, gap: 1, delay: 9 }] },
    { hp: 1.3, groups: [{ type: 'galewraith', count: 6, gap: 1.75 }, { type: 'shrieker', count: 3, gap: 1.85, delay: 3 }, { type: 'shieldbearer', count: 4, gap: 2.4, delay: 6.5 }, { type: 'wyvern', count: 1, gap: 1, delay: 10 }, { type: 'rimehound', count: 4, gap: 0.8, delay: 13 }, { type: 'miststalker', count: 1, gap: 1, delay: 16 }] },
    { hp: 1.5, groups: [{ type: 'galewraith', count: 7, gap: 1.5 }, { type: 'weaver', count: 4, gap: 3, delay: 2.5 }, { type: 'wyvern', count: 3, gap: 2.2, delay: 5.5 }, { type: 'avalancheram', count: 2, gap: 3, delay: 8 }, { type: 'miststalker', count: 3, gap: 1.6, delay: 12 }] },
    { hp: 1.74, groups: [{ type: 'shieldbearer', count: 6, gap: 1.95 }, { type: 'shellback', count: 2, gap: 2.6, delay: 2.5 }, { type: 'galewraith', count: 8, gap: 1.35, delay: 4.5 }, { type: 'wyvern', count: 4, gap: 1.9, delay: 7 }, { type: 'avalancheram', count: 2, gap: 2.6, delay: 9 }, { type: 'miststalker', count: 5, gap: 1.2, delay: 12 }] },
    { hp: 2, groups: [{ type: 'galewraith', count: 9, gap: 1.2 }, { type: 'shellback', count: 3, gap: 2.4, delay: 2.2 }, { type: 'avalancheram', count: 3, gap: 2.6, delay: 5 }, { type: 'weaver', count: 4, gap: 2.5, delay: 7.5 }, { type: 'wyvern', count: 5, gap: 1.7, delay: 9.5 }, { type: 'miststalker', count: 6, gap: 1, delay: 12 }, { type: 'brute', count: 3, gap: 2.8, delay: 14 }] },
    { hp: 2.28, groups: [{ type: 'galewraith', count: 10, gap: 1.1 }, { type: 'shieldbearer', count: 7, gap: 1.7, delay: 2 }, { type: 'shellback', count: 4, gap: 2.2, delay: 4.5 }, { type: 'wyvern', count: 6, gap: 1.5, delay: 7 }, { type: 'shrieker', count: 5, gap: 1.2, delay: 9 }, { type: 'avalancheram', count: 3, gap: 2.2, delay: 11.5 }, { type: 'miststalker', count: 8, gap: 0.9, delay: 14.5 }] },
    { hp: 2.55, groups: [{ type: 'galewraith', count: 10, gap: 1 }, { type: 'shellback', count: 5, gap: 2, delay: 2 }, { type: 'shieldbearer', count: 7, gap: 1.6, delay: 4 }, { type: 'weaver', count: 5, gap: 2.1, delay: 6.5 }, { type: 'wyvern', count: 7, gap: 1.4, delay: 8.5 }, { type: 'avalancheram', count: 3, gap: 2.35, delay: 11 }, { type: 'miststalker', count: 6, gap: 1.1, delay: 20 }] },
  ],
  name: 'Mistveil Gorge',
  headline: 'Hold Mistveil Gorge',
  description:
    'A road winds along the bottom of a misty gorge, past a roaring waterfall. Hold the pass while you master the endings ng, nk, tch and double letters.',
  wordsSummary: 'the endings ng, nk, tch and double letters (ff, ll, ss), with other end blends and silent e review, plus runes',
  rewardSummary: 'Gorge endings sealed',
  nextLevelId: 'w3-l5',
  noBuildZones: [],
  noBuildPolys: [
    // Left sheer cliff wall and upper-left rim
    { points: [[0.0, 0.0], [0.19, 0.0], [0.21, 0.24], [0.17, 0.44], [0.132, 0.50], [0.132, 0.57], [0.155, 0.68], [0.0, 0.62]], label: 'Left cliff' },
    // Waterfall, round blue-teal water pool, and boulder ring
    { points: [[0.14, 0.0], [0.28, 0.0], [0.29, 0.22], [0.43, 0.24], [0.48, 0.28], [0.44, 0.33], [0.40, 0.37], [0.36, 0.43], [0.29, 0.46], [0.18, 0.46], [0.17, 0.34], [0.19, 0.20]], label: 'Waterfall and pool' },
    // Tall northern gorge cliff wall along the top edge
    { points: [[0.28, 0.0], [0.76, 0.0], [0.75, 0.22], [0.72, 0.24], [0.64, 0.23], [0.60, 0.29], [0.56, 0.31], [0.47, 0.29], [0.43, 0.25], [0.29, 0.23]], label: 'Top cliff wall' },
    // Dark cave mouth housing the purple rift portal
    { points: [[0.74, 0.0], [0.89, 0.0], [0.88, 0.22], [0.84, 0.23], [0.79, 0.22], [0.75, 0.23], [0.74, 0.14]], label: 'Cave mouth' },
    // Tall eastern cliff wall running down the right side
    { points: [[0.87, 0.0], [1.0, 0.0], [1.0, 1.0], [0.89, 1.0], [0.92, 0.85], [0.87, 0.78], [0.83, 0.72], [0.85, 0.62], [0.815, 0.59], [0.82, 0.48], [0.82, 0.38], [0.85, 0.26]], label: 'Right cliff wall' },
    // Elevated bottom-left cliff ledge and vertical cliff edge (keeps Rift Locks bar corner clear)
    { points: [[0.0, 0.61], [0.14, 0.68], [0.26, 0.69], [0.355, 0.715], [0.38, 0.85], [0.41, 1.0], [0.0, 1.0]], label: 'Bottom-left cliff ledge' },
  ],
  backdropImage: '/src/assets/images/map_w3_l4_mistveil_gorge_1796678816761.jpg',
  pathUv: [
    [0.828, 0.185],
    [0.818, 0.232],
    [0.802, 0.276],
    [0.775, 0.314],
    [0.732, 0.338],
    [0.678, 0.354],
    [0.614, 0.364],
    [0.548, 0.368],
    [0.490, 0.369],
    [0.448, 0.376],
    [0.418, 0.416],
    [0.382, 0.457],
    [0.335, 0.487],
    [0.275, 0.497],
    [0.215, 0.497],
    [0.174, 0.503],
    [0.161, 0.525],
    [0.186, 0.566],
    [0.234, 0.608],
    [0.288, 0.638],
    [0.344, 0.644],
    [0.406, 0.626],
    [0.470, 0.606],
    [0.535, 0.614],
    [0.592, 0.648],
    [0.645, 0.700],
    [0.695, 0.758],
    [0.744, 0.814],
  ],
  riverUv: [],
  riftUv: [0.835, 0.130],
  campUv: [0.754, 0.840],
  wardenUv: [0.635, 0.845],
  pads: [],
  vowels: ['ng', 'nk', 'tch', 'floss'],
  runeRate: 0.32,
  realWords: W3_L4_REAL_WORDS,
  runes: W3_L4_RUNES,
  cutscenes: W3_L4_CUTSCENES,
};

// ---------------------------------------------------------------------------
// World 3 · Level 5: The Silver Crown (soft c, soft g, 3-letter blends, long closed + start-blend review)
// ---------------------------------------------------------------------------
export const W3_L5_REAL_WORDS: WordEntry[] = [
  // Soft c (/s/)
  { w: 'since', kind: 'real', pattern: 'soft_c', tiles: ['s', 'i', 'n', 'ce'], targetTileIdx: 3, options: ['sink', 'sing'], es: 'desde que o puesto que', vowelSound: 's' },
  { w: 'place', kind: 'real', pattern: 'soft_c', tiles: ['pl', 'a', 'c', 'e'], targetTileIdx: 2, options: ['plate', 'plan'], es: 'lugar', vowelSound: 's' },
  { w: 'face', kind: 'real', pattern: 'soft_c', tiles: ['f', 'a', 'c', 'e'], targetTileIdx: 2, options: ['fake', 'fate'], es: 'cara', vowelSound: 's' },
  { w: 'nice', kind: 'real', pattern: 'soft_c', tiles: ['n', 'i', 'c', 'e'], targetTileIdx: 2, options: ['nick', 'nine'], es: 'agradable', vowelSound: 's' },
  { w: 'chance', kind: 'real', pattern: 'soft_c', tiles: ['ch', 'a', 'n', 'ce'], targetTileIdx: 3, options: ['chant', 'chin'], es: 'oportunidad', vowelSound: 's', cognate: true },
  { w: 'price', kind: 'real', pattern: 'soft_c', tiles: ['pr', 'i', 'c', 'e'], targetTileIdx: 2, options: ['prim', 'prize'], es: 'precio', vowelSound: 's' },
  { w: 'space', kind: 'real', pattern: 'soft_c', tiles: ['sp', 'a', 'c', 'e'], targetTileIdx: 2, options: ['spade', 'spat'], es: 'espacio', vowelSound: 's', cognate: true },
  { w: 'race', kind: 'real', pattern: 'soft_c', tiles: ['r', 'a', 'c', 'e'], targetTileIdx: 2, options: ['rack', 'rate'], es: 'carrera', vowelSound: 's' },
  { w: 'ice', kind: 'real', pattern: 'soft_c', tiles: ['i', 'c', 'e'], targetTileIdx: 1, options: ['it', 'ill'], es: 'hielo', vowelSound: 's' },
  { w: 'dance', kind: 'real', pattern: 'soft_c', tiles: ['d', 'a', 'n', 'ce'], targetTileIdx: 3, options: ['dank', 'dash'], es: 'bailar', vowelSound: 's', cognate: true },
  { w: 'twice', kind: 'real', pattern: 'soft_c', tiles: ['tw', 'i', 'c', 'e'], targetTileIdx: 2, options: ['twig', 'twine'], es: 'dos veces', vowelSound: 's' },
  { w: 'prince', kind: 'real', pattern: 'soft_c', tiles: ['pr', 'i', 'n', 'ce'], targetTileIdx: 3, options: ['prink', 'print'], es: 'príncipe', vowelSound: 's', cognate: true },
  { w: 'slice', kind: 'real', pattern: 'soft_c', tiles: ['sl', 'i', 'c', 'e'], targetTileIdx: 2, options: ['slick', 'slide'], es: 'rebanada', vowelSound: 's' },
  { w: 'fence', kind: 'real', pattern: 'soft_c', tiles: ['f', 'e', 'n', 'ce'], targetTileIdx: 3, options: ['fend', 'fell'], es: 'cerca', vowelSound: 's' },
  // Soft g (/j/)
  { w: 'age', kind: 'real', pattern: 'soft_g', tiles: ['a', 'g', 'e'], targetTileIdx: 1, options: ['ag', 'ate'], es: 'edad', vowelSound: 'j' },
  { w: 'page', kind: 'real', pattern: 'soft_g', tiles: ['p', 'a', 'g', 'e'], targetTileIdx: 2, options: ['pag', 'pale'], es: 'página', vowelSound: 'j', cognate: true },
  { w: 'stage', kind: 'real', pattern: 'soft_g', tiles: ['st', 'a', 'g', 'e'], targetTileIdx: 2, options: ['stag', 'state'], es: 'escenario', vowelSound: 'j' },
  { w: 'huge', kind: 'real', pattern: 'soft_g', tiles: ['h', 'u', 'g', 'e'], targetTileIdx: 2, options: ['hug', 'hut'], es: 'enorme', vowelSound: 'j' },
  { w: 'judge', kind: 'real', pattern: 'soft_g', tiles: ['j', 'u', 'dge'], targetTileIdx: 2, options: ['jug', 'jut'], es: 'juez o juzgar', vowelSound: 'j' },
  { w: 'bridge', kind: 'real', pattern: 'soft_g', tiles: ['br', 'i', 'dge'], targetTileIdx: 2, options: ['brig', 'brick'], es: 'puente', vowelSound: 'j' },
  { w: 'edge', kind: 'real', pattern: 'soft_g', tiles: ['e', 'dge'], targetTileIdx: 1, options: ['egg', 'end'], es: 'borde', vowelSound: 'j' },
  { w: 'cage', kind: 'real', pattern: 'soft_g', tiles: ['c', 'a', 'g', 'e'], targetTileIdx: 2, options: ['cag', 'cake'], es: 'jaula', vowelSound: 'j' },
  { w: 'ridge', kind: 'real', pattern: 'soft_g', tiles: ['r', 'i', 'dge'], targetTileIdx: 2, options: ['rig', 'rim'], es: 'cresta', vowelSound: 'j' },
  { w: 'badge', kind: 'real', pattern: 'soft_g', tiles: ['b', 'a', 'dge'], targetTileIdx: 2, options: ['bag', 'bat'], es: 'insignia', vowelSound: 'j' },
  { w: 'ledge', kind: 'real', pattern: 'soft_g', tiles: ['l', 'e', 'dge'], targetTileIdx: 2, options: ['leg', 'led'], es: 'saliente o repisa', vowelSound: 'j' },
  { w: 'wedge', kind: 'real', pattern: 'soft_g', tiles: ['w', 'e', 'dge'], targetTileIdx: 2, options: ['web', 'wet'], es: 'cuña', vowelSound: 'j' },
  { w: 'plunge', kind: 'real', pattern: 'soft_g', tiles: ['pl', 'u', 'n', 'ge'], targetTileIdx: 3, options: ['plug', 'plum'], es: 'zambullirse', vowelSound: 'j' },
  // Three-letter blends
  { w: 'strong', kind: 'real', pattern: 'blend3', tiles: ['str', 'o', 'ng'], targetTileIdx: 0, options: ['strung', 'song'], es: 'fuerte' },
  { w: 'spring', kind: 'real', pattern: 'blend3', tiles: ['spr', 'i', 'ng'], targetTileIdx: 0, options: ['sprang', 'sing'], es: 'primavera o resorte' },
  { w: 'strike', kind: 'real', pattern: 'blend3', tiles: ['str', 'i', 'k', 'e'], targetTileIdx: 0, options: ['stick', 'stride'], es: 'golpear o huelga' },
  { w: 'split', kind: 'real', pattern: 'blend3', tiles: ['spl', 'i', 't'], targetTileIdx: 0, options: ['spit', 'slit'], es: 'dividir o partir' },
  { w: 'string', kind: 'real', pattern: 'blend3', tiles: ['str', 'i', 'ng'], targetTileIdx: 0, options: ['sting', 'strung'], es: 'cuerda o hilo' },
  { w: 'strap', kind: 'real', pattern: 'blend3', tiles: ['str', 'a', 'p'], targetTileIdx: 0, options: ['trap', 'strip'], es: 'correa' },
  { w: 'stretch', kind: 'real', pattern: 'blend3', tiles: ['str', 'e', 'tch'], targetTileIdx: 0, options: ['sketch', 'stitch'], es: 'estirar' },
  { w: 'stroke', kind: 'real', pattern: 'blend3', tiles: ['str', 'o', 'k', 'e'], targetTileIdx: 0, options: ['stoke', 'stock'], es: 'caricia o trazo' },
  { w: 'scratch', kind: 'real', pattern: 'blend3', tiles: ['scr', 'a', 'tch'], targetTileIdx: 0, options: ['scrap', 'catch'], es: 'rasguñar o rascar' },
  { w: 'throne', kind: 'real', pattern: 'blend3', tiles: ['thr', 'o', 'n', 'e'], targetTileIdx: 0, options: ['thorn', 'throw'], es: 'trono' },
  { w: 'splash', kind: 'real', pattern: 'blend3', tiles: ['spl', 'a', 'sh'], targetTileIdx: 0, options: ['slash', 'spat'], es: 'salpicar o chapoteo' },
  { w: 'shrink', kind: 'real', pattern: 'blend3', tiles: ['shr', 'i', 'nk'], targetTileIdx: 0, options: ['shrunk', 'sink'], es: 'encoger' },
  { w: 'stripe', kind: 'real', pattern: 'blend3', tiles: ['str', 'i', 'p', 'e'], targetTileIdx: 0, options: ['strip', 'stride'], es: 'raya' },
  { w: 'scrape', kind: 'real', pattern: 'blend3', tiles: ['scr', 'a', 'p', 'e'], targetTileIdx: 0, options: ['scrap', 'strap'], es: 'raspar' },
  // Long vowels with no silent e
  { w: 'most', kind: 'real', pattern: 'long_closed', tiles: ['m', 'o', 'st'], targetTileIdx: 1, options: ['mist', 'must'], es: 'la mayoría', vowelSound: 'o_e' },
  { w: 'find', kind: 'real', pattern: 'long_closed', tiles: ['f', 'i', 'nd'], targetTileIdx: 1, options: ['fin', 'fund'], es: 'encontrar', vowelSound: 'i_e' },
  { w: 'old', kind: 'real', pattern: 'long_closed', tiles: ['o', 'ld'], targetTileIdx: 0, options: ['odd', 'ill'], es: 'viejo', vowelSound: 'o_e' },
  { w: 'told', kind: 'real', pattern: 'long_closed', tiles: ['t', 'o', 'ld'], targetTileIdx: 1, options: ['tell', 'toll'], es: 'dijo o contó', vowelSound: 'o_e' },
  { w: 'kind', kind: 'real', pattern: 'long_closed', tiles: ['k', 'i', 'nd'], targetTileIdx: 1, options: ['kin', 'kid'], es: 'amable', vowelSound: 'i_e' },
  { w: 'post', kind: 'real', pattern: 'long_closed', tiles: ['p', 'o', 'st'], targetTileIdx: 1, options: ['pot', 'past'], es: 'poste o publicar', vowelSound: 'o_e' },
  { w: 'mind', kind: 'real', pattern: 'long_closed', tiles: ['m', 'i', 'nd'], targetTileIdx: 1, options: ['mint', 'mild'], es: 'mente', vowelSound: 'i_e' },
  { w: 'child', kind: 'real', pattern: 'long_closed', tiles: ['ch', 'i', 'ld'], targetTileIdx: 1, options: ['chill', 'chip'], es: 'niño o niña', vowelSound: 'i_e' },
  { w: 'hold', kind: 'real', pattern: 'long_closed', tiles: ['h', 'o', 'ld'], targetTileIdx: 1, options: ['hole', 'held'], es: 'sostener', vowelSound: 'o_e' },
  { w: 'gold', kind: 'real', pattern: 'long_closed', tiles: ['g', 'o', 'ld'], targetTileIdx: 1, options: ['goat', 'golf'], es: 'oro', vowelSound: 'o_e' },
  { w: 'cold', kind: 'real', pattern: 'long_closed', tiles: ['c', 'o', 'ld'], targetTileIdx: 1, options: ['cot', 'coal'], es: 'frío', vowelSound: 'o_e' },
  { w: 'wild', kind: 'real', pattern: 'long_closed', tiles: ['w', 'i', 'ld'], targetTileIdx: 1, options: ['will', 'wind'], es: 'salvaje', vowelSound: 'i_e' },
  { w: 'bolt', kind: 'real', pattern: 'long_closed', tiles: ['b', 'o', 'lt'], targetTileIdx: 1, options: ['belt', 'boat'], es: 'perno o rayo', vowelSound: 'o_e' },
  { w: 'troll', kind: 'real', pattern: 'long_closed', tiles: ['tr', 'o', 'll'], targetTileIdx: 1, options: ['trill', 'drill'], es: 'trol', vowelSound: 'o_e' },
  // Start-blend review (no lock)
  { w: 'brave', kind: 'real', pattern: 'br', tiles: ['br', 'a', 'v', 'e'], targetTileIdx: 0, options: ['brag', 'crave'], es: 'valiente' },
  { w: 'drive', kind: 'real', pattern: 'dr', tiles: ['dr', 'i', 'v', 'e'], targetTileIdx: 0, options: ['drip', 'dive'], es: 'conducir' },
  { w: 'globe', kind: 'real', pattern: 'gl', tiles: ['gl', 'o', 'b', 'e'], targetTileIdx: 0, options: ['glob', 'glove'], es: 'globo terráqueo', cognate: true },
  { w: 'smile', kind: 'real', pattern: 'sm', tiles: ['sm', 'i', 'l', 'e'], targetTileIdx: 0, options: ['smell', 'mile'], es: 'sonreír o sonrisa' },
  { w: 'flame', kind: 'real', pattern: 'fl', tiles: ['fl', 'a', 'm', 'e'], targetTileIdx: 0, options: ['flap', 'blame'], es: 'llama' },
];

export const W3_L5_RUNES: WordEntry[] = [
  // Soft c runes
  { w: 'drence', kind: 'rune', pattern: 'soft_c', tiles: ['dr', 'e', 'n', 'ce'], targetTileIdx: 3, options: ['drent', 'drend'], azureRef: 'drence', vowelSound: 's' },
  { w: 'rence', kind: 'rune', pattern: 'soft_c', tiles: ['r', 'e', 'n', 'ce'], targetTileIdx: 3, options: ['renk', 'rend'], azureRef: 'rence', vowelSound: 's' },
  { w: 'brence', kind: 'rune', pattern: 'soft_c', tiles: ['br', 'e', 'n', 'ce'], targetTileIdx: 3, options: ['brenk', 'brend'], azureRef: 'brence', vowelSound: 's' },
  { w: 'prace', kind: 'rune', pattern: 'soft_c', tiles: ['pr', 'a', 'c', 'e'], targetTileIdx: 2, options: ['prack', 'prake'], azureRef: 'prace', vowelSound: 's' },
  { w: 'thace', kind: 'rune', pattern: 'soft_c', tiles: ['th', 'a', 'c', 'e'], targetTileIdx: 2, options: ['thack', 'thate'], azureRef: 'thace', vowelSound: 's', noSpeak: true },
  { w: 'plince', kind: 'rune', pattern: 'soft_c', tiles: ['pl', 'i', 'n', 'ce'], targetTileIdx: 3, options: ['plink', 'plind'], azureRef: 'plince', vowelSound: 's' },
  { w: 'slince', kind: 'rune', pattern: 'soft_c', tiles: ['sl', 'i', 'n', 'ce'], targetTileIdx: 3, options: ['slink', 'slind'], azureRef: 'slince', vowelSound: 's' },
  // Soft g runes
  { w: 'dadge', kind: 'rune', pattern: 'soft_g', tiles: ['d', 'a', 'dge'], targetTileIdx: 2, options: ['dag', 'dab'], azureRef: 'dadge', vowelSound: 'j' },
  { w: 'clidge', kind: 'rune', pattern: 'soft_g', tiles: ['cl', 'i', 'dge'], targetTileIdx: 2, options: ['clig', 'clib'], azureRef: 'clidge', vowelSound: 'j' },
  { w: 'tradge', kind: 'rune', pattern: 'soft_g', tiles: ['tr', 'a', 'dge'], targetTileIdx: 2, options: ['trag', 'trat'], azureRef: 'tradge', vowelSound: 'j' },
  { w: 'smodge', kind: 'rune', pattern: 'soft_g', tiles: ['sm', 'o', 'dge'], targetTileIdx: 2, options: ['smog', 'smod'], azureRef: 'smodge', vowelSound: 'j' },
  { w: 'spedge', kind: 'rune', pattern: 'soft_g', tiles: ['sp', 'e', 'dge'], targetTileIdx: 2, options: ['speg', 'sped'], azureRef: 'spedge', vowelSound: 'j' },
  { w: 'thodge', kind: 'rune', pattern: 'soft_g', tiles: ['th', 'o', 'dge'], targetTileIdx: 2, options: ['thog', 'thod'], azureRef: 'thodge', vowelSound: 'j' },
  { w: 'studge', kind: 'rune', pattern: 'soft_g', tiles: ['st', 'u', 'dge'], targetTileIdx: 2, options: ['stug', 'stud'], azureRef: 'studge', vowelSound: 'j' },
  { w: 'ludge', kind: 'rune', pattern: 'soft_g', tiles: ['l', 'u', 'dge'], targetTileIdx: 2, options: ['lug', 'lud'], azureRef: 'ludge', vowelSound: 'j' },
  { w: 'vodge', kind: 'rune', pattern: 'soft_g', tiles: ['v', 'o', 'dge'], targetTileIdx: 2, options: ['vog', 'vod'], azureRef: 'vodge', vowelSound: 'j' },
  // Three-letter blend runes
  { w: 'thramp', kind: 'rune', pattern: 'blend3', tiles: ['thr', 'a', 'mp'], targetTileIdx: 0, options: ['thram', 'thrap'], azureRef: 'thramp' },
  { w: 'splud', kind: 'rune', pattern: 'blend3', tiles: ['spl', 'u', 'd'], targetTileIdx: 0, options: ['spud', 'splug'], azureRef: 'splud' },
  { w: 'sprid', kind: 'rune', pattern: 'blend3', tiles: ['spr', 'i', 'd'], targetTileIdx: 0, options: ['spid', 'sprig'], azureRef: 'sprid' },
  { w: 'shrud', kind: 'rune', pattern: 'blend3', tiles: ['shr', 'u', 'd'], targetTileIdx: 0, options: ['shud', 'shrug'], azureRef: 'shrud' },
  { w: 'shrab', kind: 'rune', pattern: 'blend3', tiles: ['shr', 'a', 'b'], targetTileIdx: 0, options: ['shab', 'shrag'], azureRef: 'shrab' },
  { w: 'sprod', kind: 'rune', pattern: 'blend3', tiles: ['spr', 'o', 'd'], targetTileIdx: 0, options: ['spod', 'sprog'], azureRef: 'sprod' },
  { w: 'thrip', kind: 'rune', pattern: 'blend3', tiles: ['thr', 'i', 'p'], targetTileIdx: 0, options: ['thip', 'thrim'], azureRef: 'thrip' },
  { w: 'strup', kind: 'rune', pattern: 'blend3', tiles: ['str', 'u', 'p'], targetTileIdx: 0, options: ['stup', 'strub'], azureRef: 'strup' },
  { w: 'thrag', kind: 'rune', pattern: 'blend3', tiles: ['thr', 'a', 'g'], targetTileIdx: 0, options: ['thag', 'thrab'], azureRef: 'thrag' },
];

export const W3_L5_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'The Silver Crown',
    subtitle: 'World 3 · Level 5 Opening',
    beats: [
      {
        id: 'w3-l05-open-v1-1',
        image: '/src/assets/images/cutscene_w3_l5_opening_1797260283332.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The Silver Crown. Master soft c and g, three-letter blends and long vowels to hold the summit.',
        ],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'The Silver Crown Sealed',
    subtitle: 'World 3 · Level 5 Victory',
    beats: [
      {
        id: 'w3-l05-vic-v1-1',
        image: '/src/assets/images/cutscene_w3_l5_victory_1797260284709.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: ['The Silver Crown is sealed. The summit is yours.'],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'Summit Breached',
    subtitle: 'World 3 · Level 5 Defeat',
    beats: [
      {
        id: 'w3-l05-def-v1-1',
        image: '/src/assets/images/cutscene_w3_defeat_breach_1797260283902.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: ['The rift creatures swarmed the summit. Regroup and try again.'],
        accent: 'crimson',
      },
    ],
  },
};

export const W3_LEVEL5: LevelConfig = {
  ...W3_LEVEL4,
  pathUv: [
    [0.078, 0.222],
    [0.115, 0.207],
    [0.155, 0.193],
    [0.200, 0.184],
    [0.250, 0.194],
    [0.310, 0.224],
    [0.375, 0.244],
    [0.445, 0.236],
    [0.515, 0.215],
    [0.585, 0.202],
    [0.640, 0.230],
    [0.671, 0.285],
    [0.671, 0.335],
    [0.644, 0.386],
    [0.592, 0.409],
    [0.530, 0.394],
    [0.460, 0.378],
    [0.390, 0.389],
    [0.325, 0.422],
    [0.278, 0.462],
    [0.263, 0.506],
    [0.278, 0.556],
    [0.325, 0.586],
    [0.395, 0.580],
    [0.475, 0.553],
    [0.555, 0.570],
    [0.625, 0.608],
    [0.680, 0.665],
    [0.735, 0.720],
    [0.812, 0.755],
  ],
  riftUv: [0.075, 0.175],
  campUv: [0.842, 0.760],
  wardenUv: [0.710, 0.835],
  riverUv: [],
  noBuildPolys: [
    // Top fortress battlements, ruined stone wall, and sky behind it
    { points: [[0.0, 0.0], [1.0, 0.0], [1.0, 0.145], [0.92, 0.152], [0.13, 0.150], [0.0, 0.150]], label: 'Top battlements wall' },
    // Broken stone outer gate and swirling purple rift on upper-left edge
    { points: [[0.0, 0.05], [0.132, 0.05], [0.132, 0.18], [0.095, 0.25], [0.025, 0.32], [0.0, 0.32]], label: 'Outer rift gate' },
    // Steep eastern cliff drop and white clouds along the right edge
    { points: [[0.892, 0.12], [1.0, 0.12], [1.0, 1.0], [0.805, 1.0], [0.845, 0.895], [0.890, 0.82], [0.875, 0.69], [0.855, 0.56], [0.865, 0.40], [0.880, 0.24]], label: 'East cliff and clouds' },
    // Three slender silver spire towers (small round footprints)
    { points: [[0.764, 0.145], [0.836, 0.145], [0.836, 0.302], [0.764, 0.302]], label: 'Northeast silver tower' },
    { points: [[0.082, 0.370], [0.157, 0.370], [0.157, 0.542], [0.082, 0.542]], label: 'West silver tower' },
    { points: [[0.483, 0.695], [0.557, 0.695], [0.557, 0.862], [0.483, 0.862]], label: 'South silver tower' },
    // Rift Anchor round stepped stone platform
    { points: [[0.794, 0.688], [0.890, 0.688], [0.890, 0.838], [0.794, 0.838]], label: 'Rift Anchor platform' },
    // Bottom-left cliff drop edge (keeps Rift Locks corner clear)
    { points: [[0.0, 0.795], [0.115, 0.838], [0.208, 0.872], [0.245, 1.0], [0.0, 1.0]], label: 'Bottom-left cliff edge' },
  ],
  backdropImage: '/src/assets/images/map_w3_l5_silver_crown_1796817551972.jpg',
  // S-145 (Claude, Dec 10, 2026): The Silver Crown waves. Fliers are about half of the creature health from Wave 3;
  // Wave 2 ends with one Storm Hawk scout, Wave 3 with one Ice Gargoyle, Wave 7 with a flock of 10 Storm Hawks.
  waves: [
    { hp: 1.12, groups: [
      { type: 'shieldbearer', count: 4, gap: 2.6 },
      { type: 'galewraith', count: 4, gap: 2, delay: 3.5 },
      { type: 'shrieker', count: 2, gap: 2, delay: 8 },
      { type: 'rimehound', count: 3, gap: 0.9, delay: 11 },
    ] },
    { hp: 1.3, groups: [
      { type: 'galewraith', count: 5, gap: 1.7 },
      { type: 'shieldbearer', count: 4, gap: 2.3, delay: 3 },
      { type: 'wyvern', count: 3, gap: 2, delay: 6.5 },
      { type: 'shrieker', count: 2, gap: 1.8, delay: 10 },
      { type: 'stormhawk', count: 1, gap: 1, delay: 15 },
    ] },
    { hp: 1.5, groups: [
      { type: 'galewraith', count: 6, gap: 1.5 },
      { type: 'shellback', count: 2, gap: 2.6, delay: 2.5 },
      { type: 'stormhawk', count: 6, gap: 0.5, delay: 6 },
      { type: 'wyvern', count: 3, gap: 1.8, delay: 9 },
      { type: 'avalancheram', count: 1, gap: 1, delay: 11 },
      { type: 'icegargoyle', count: 1, gap: 1, delay: 15 },
    ] },
    { hp: 1.74, groups: [
      { type: 'shieldbearer', count: 5, gap: 1.9 },
      { type: 'stormhawk', count: 8, gap: 0.45, delay: 3 },
      { type: 'wyvern', count: 4, gap: 1.7, delay: 6 },
      { type: 'avalancheram', count: 2, gap: 2.6, delay: 8 },
      { type: 'icegargoyle', count: 2, gap: 2.6, delay: 10 },
      { type: 'shrieker', count: 3, gap: 1.5, delay: 13 },
    ] },
    { hp: 2, groups: [
      { type: 'galewraith', count: 7, gap: 1.2 },
      { type: 'icegargoyle', count: 3, gap: 2.4, delay: 3 },
      { type: 'stormhawk', count: 9, gap: 0.45, delay: 6 },
      { type: 'shellback', count: 3, gap: 2.4, delay: 8 },
      { type: 'wyvern', count: 4, gap: 1.6, delay: 10 },
      { type: 'miststalker', count: 3, gap: 1.2, delay: 13 },
    ] },
    { hp: 2.28, groups: [
      { type: 'shieldbearer', count: 6, gap: 1.7 },
      { type: 'icegargoyle', count: 4, gap: 2.1, delay: 3 },
      { type: 'wyvern', count: 5, gap: 1.5, delay: 6 },
      { type: 'stormhawk', count: 9, gap: 0.42, delay: 9 },
      { type: 'avalancheram', count: 3, gap: 2.2, delay: 11 },
      { type: 'shrieker', count: 4, gap: 1.3, delay: 13.5 },
    ] },
    { hp: 2.55, groups: [
      { type: 'galewraith', count: 8, gap: 1 },
      { type: 'icegargoyle', count: 5, gap: 1.9, delay: 3 },
      { type: 'shellback', count: 3, gap: 2, delay: 5 },
      { type: 'wyvern', count: 6, gap: 1.4, delay: 7.5 },
      { type: 'avalancheram', count: 3, gap: 2.3, delay: 10 },
      { type: 'stormhawk', count: 10, gap: 0.4, delay: 16 },
    ] },
  ],
  // S-145: health set on the robot so a first try plays about as hard as Mistveil Gorge, a little under it.
  balance: { easy: 0.235, normal: 0.41, hard: 0.275, expert: 0.265 },
  id: 'w3-l5',
  num: 5,
  name: 'The Silver Crown',
  headline: 'Hold The Silver Crown',
  description:
    'A road climbs to a fortress of silver towers at the top of the world. Hold the summit while you master soft c and g, three-letter blends and long vowels with no silent e.',
  wordsSummary: 'soft c and g, three-letter blends and long vowels with no silent e, with more start blends, plus runes',
  rewardSummary: 'Silver Crown sealed',
  nextLevelId: 'w3-l6',
  vowels: ['soft_c', 'soft_g', 'blend3', 'long_closed'],
  runeRate: 0.33,
  // S-144: Flak Cannon joins (W3-L6 copies this list). Storm Flak opens in World 4.
  defenders: [...W3_LEVEL4.defenders, 'flak'],
  lockedSpecs: { flak: 'a' },
  realWords: W3_L5_REAL_WORDS,
  runes: W3_L5_RUNES,
  cutscenes: W3_L5_CUTSCENES,
};

// ---------------------------------------------------------------------------
// World 3 · Level 6: Stormspire Keep (the World 3 boss level: silent e a_e, i_e, o_e, u_e)
// Word list by Claude (S-120). Do not change a word, rune or choice without Claude.
// ---------------------------------------------------------------------------
export const W3_L6_REAL_WORDS: WordEntry[] = [
  // Long a (a_e)
  { w: 'make', kind: 'real', pattern: 'a_e', tiles: ['m', 'a', 'k', 'e'], targetTileIdx: 1, options: ['mike', 'mad'], es: 'hacer' },
  { w: 'made', kind: 'real', pattern: 'a_e', tiles: ['m', 'a', 'd', 'e'], targetTileIdx: 1, options: ['mad', 'mud'], es: 'hizo' },
  { w: 'take', kind: 'real', pattern: 'a_e', tiles: ['t', 'a', 'k', 'e'], targetTileIdx: 1, options: ['tap', 'tame'], es: 'tomar o llevar' },
  { w: 'same', kind: 'real', pattern: 'a_e', tiles: ['s', 'a', 'm', 'e'], targetTileIdx: 1, options: ['sad', 'safe'], es: 'mismo o igual' },
  { w: 'state', kind: 'real', pattern: 'a_e', tiles: ['st', 'a', 't', 'e'], targetTileIdx: 1, options: ['stag', 'stage'], es: 'estado', cognate: true },
  { w: 'game', kind: 'real', pattern: 'a_e', tiles: ['g', 'a', 'm', 'e'], targetTileIdx: 1, options: ['gum', 'gem'], es: 'juego' },
  { w: 'name', kind: 'real', pattern: 'a_e', tiles: ['n', 'a', 'm', 'e'], targetTileIdx: 1, options: ['nine', 'nap'], es: 'nombre' },
  { w: 'late', kind: 'real', pattern: 'a_e', tiles: ['l', 'a', 't', 'e'], targetTileIdx: 1, options: ['let', 'lot'], es: 'tarde' },
  { w: 'gave', kind: 'real', pattern: 'a_e', tiles: ['g', 'a', 'v', 'e'], targetTileIdx: 1, options: ['gab', 'gate'], es: 'dio' },
  { w: 'date', kind: 'real', pattern: 'a_e', tiles: ['d', 'a', 't', 'e'], targetTileIdx: 1, options: ['dam', 'dime'], es: 'fecha' },
  { w: 'trade', kind: 'real', pattern: 'a_e', tiles: ['tr', 'a', 'd', 'e'], targetTileIdx: 1, options: ['trap', 'trail'], es: 'cambiar o intercambio' },
  { w: 'safe', kind: 'real', pattern: 'a_e', tiles: ['s', 'a', 'f', 'e'], targetTileIdx: 1, options: ['sag', 'save'], es: 'seguro' },
  { w: 'base', kind: 'real', pattern: 'a_e', tiles: ['b', 'a', 's', 'e'], targetTileIdx: 1, options: ['bat', 'bake'], es: 'base', cognate: true },
  { w: 'lake', kind: 'real', pattern: 'a_e', tiles: ['l', 'a', 'k', 'e'], targetTileIdx: 1, options: ['like', 'lock'], es: 'lago' },
  { w: 'scale', kind: 'real', pattern: 'a_e', tiles: ['sc', 'a', 'l', 'e'], targetTileIdx: 1, options: ['scab', 'scrape'], es: 'escala o escama' },
  { w: 'grade', kind: 'real', pattern: 'a_e', tiles: ['gr', 'a', 'd', 'e'], targetTileIdx: 1, options: ['grab', 'gate'], es: 'grado o calificación', cognate: true },
  { w: 'wave', kind: 'real', pattern: 'a_e', tiles: ['w', 'a', 'v', 'e'], targetTileIdx: 1, options: ['wag', 'wade'], es: 'ola o saludar con la mano' },
  { w: 'frame', kind: 'real', pattern: 'a_e', tiles: ['fr', 'a', 'm', 'e'], targetTileIdx: 1, options: ['fram', 'flame'], es: 'marco' },
  { w: 'plate', kind: 'real', pattern: 'a_e', tiles: ['pl', 'a', 't', 'e'], targetTileIdx: 1, options: ['plan', 'place'], es: 'plato', cognate: true },
  { w: 'brave', kind: 'real', pattern: 'a_e', tiles: ['br', 'a', 'v', 'e'], targetTileIdx: 1, options: ['vrave', 'brive'], es: 'valiente' },
  { w: 'flame', kind: 'real', pattern: 'a_e', tiles: ['fl', 'a', 'm', 'e'], targetTileIdx: 1, options: ['flap', 'blame'], es: 'llama' },
  { w: 'crane', kind: 'real', pattern: 'a_e', tiles: ['cr', 'a', 'n', 'e'], targetTileIdx: 1, options: ['can', 'crave'], es: 'grúa' },
  { w: 'skate', kind: 'real', pattern: 'a_e', tiles: ['sk', 'a', 't', 'e'], targetTileIdx: 1, options: ['skip', 'state'], es: 'patinar o patín' },
  { w: 'blaze', kind: 'real', pattern: 'a_e', tiles: ['bl', 'a', 'z', 'e'], targetTileIdx: 1, options: ['vlaze', 'blize'], es: 'llamarada o incendio' },
  { w: 'shape', kind: 'real', pattern: 'a_e', tiles: ['sh', 'a', 'p', 'e'], targetTileIdx: 1, options: ['shop', 'shade'], es: 'forma' },
  // Long i (i_e)
  { w: 'time', kind: 'real', pattern: 'i_e', tiles: ['t', 'i', 'm', 'e'], targetTileIdx: 1, options: ['tame', 'tin'], es: 'tiempo' },
  { w: 'life', kind: 'real', pattern: 'i_e', tiles: ['l', 'i', 'f', 'e'], targetTileIdx: 1, options: ['lift', 'like'], es: 'vida' },
  { w: 'side', kind: 'real', pattern: 'i_e', tiles: ['s', 'i', 'd', 'e'], targetTileIdx: 1, options: ['sit', 'sad'], es: 'lado' },
  { w: 'line', kind: 'real', pattern: 'i_e', tiles: ['l', 'i', 'n', 'e'], targetTileIdx: 1, options: ['lane', 'lip'], es: 'línea', cognate: true },
  { w: 'five', kind: 'real', pattern: 'i_e', tiles: ['f', 'i', 'v', 'e'], targetTileIdx: 1, options: ['fib', 'fire'], es: 'cinco' },
  { w: 'fine', kind: 'real', pattern: 'i_e', tiles: ['f', 'i', 'n', 'e'], targetTileIdx: 1, options: ['fin', 'fan'], es: 'bien o fino' },
  { w: 'drive', kind: 'real', pattern: 'i_e', tiles: ['dr', 'i', 'v', 'e'], targetTileIdx: 1, options: ['drip', 'dive'], es: 'conducir' },
  { w: 'size', kind: 'real', pattern: 'i_e', tiles: ['s', 'i', 'z', 'e'], targetTileIdx: 1, options: ['sit', 'side'], es: 'tamaño' },
  { w: 'wide', kind: 'real', pattern: 'i_e', tiles: ['w', 'i', 'd', 'e'], targetTileIdx: 1, options: ['win', 'wipe'], es: 'ancho' },
  { w: 'ride', kind: 'real', pattern: 'i_e', tiles: ['r', 'i', 'd', 'e'], targetTileIdx: 1, options: ['rid', 'red'], es: 'montar' },
  { w: 'prime', kind: 'real', pattern: 'i_e', tiles: ['pr', 'i', 'm', 'e'], targetTileIdx: 1, options: ['prim', 'price'], es: 'principal o primero', cognate: true },
  { w: 'rise', kind: 'real', pattern: 'i_e', tiles: ['r', 'i', 's', 'e'], targetTileIdx: 1, options: ['rid', 'ride'], es: 'subir o levantarse' },
  { w: 'smile', kind: 'real', pattern: 'i_e', tiles: ['sm', 'i', 'l', 'e'], targetTileIdx: 1, options: ['smell', 'mile'], es: 'sonreír o sonrisa' },
  { w: 'prize', kind: 'real', pattern: 'i_e', tiles: ['pr', 'i', 'z', 'e'], targetTileIdx: 1, options: ['print', 'price'], es: 'premio' },
  { w: 'slide', kind: 'real', pattern: 'i_e', tiles: ['sl', 'i', 'd', 'e'], targetTileIdx: 1, options: ['slit', 'slice'], es: 'deslizar o resbalar' },
  { w: 'tribe', kind: 'real', pattern: 'i_e', tiles: ['tr', 'i', 'b', 'e'], targetTileIdx: 1, options: ['trip', 'tide'], es: 'tribu', cognate: true },
  // Long o (o_e)
  { w: 'home', kind: 'real', pattern: 'o_e', tiles: ['h', 'o', 'm', 'e'], targetTileIdx: 1, options: ['hum', 'hike'], es: 'casa' },
  { w: 'hope', kind: 'real', pattern: 'o_e', tiles: ['h', 'o', 'p', 'e'], targetTileIdx: 1, options: ['hop', 'hate'], es: 'esperanza' },
  { w: 'vote', kind: 'real', pattern: 'o_e', tiles: ['v', 'o', 't', 'e'], targetTileIdx: 1, options: ['bote', 'vite'], es: 'votar', cognate: true },
  { w: 'code', kind: 'real', pattern: 'o_e', tiles: ['c', 'o', 'd', 'e'], targetTileIdx: 1, options: ['cod', 'cake'], es: 'código', cognate: true },
  { w: 'note', kind: 'real', pattern: 'o_e', tiles: ['n', 'o', 't', 'e'], targetTileIdx: 1, options: ['not', 'nine'], es: 'nota', cognate: true },
  { w: 'broke', kind: 'real', pattern: 'o_e', tiles: ['br', 'o', 'k', 'e'], targetTileIdx: 1, options: ['vroke', 'brike'], es: 'se rompió o sin dinero' },
  { w: 'rose', kind: 'real', pattern: 'o_e', tiles: ['r', 'o', 's', 'e'], targetTileIdx: 1, options: ['rob', 'rope'], es: 'rosa', cognate: true },
  { w: 'stone', kind: 'real', pattern: 'o_e', tiles: ['st', 'o', 'n', 'e'], targetTileIdx: 1, options: ['stun', 'stem'], es: 'piedra' },
  { w: 'zone', kind: 'real', pattern: 'o_e', tiles: ['z', 'o', 'n', 'e'], targetTileIdx: 1, options: ['zip', 'zap'], es: 'zona', cognate: true },
  { w: 'smoke', kind: 'real', pattern: 'o_e', tiles: ['sm', 'o', 'k', 'e'], targetTileIdx: 1, options: ['smog', 'smile'], es: 'humo' },
  { w: 'spoke', kind: 'real', pattern: 'o_e', tiles: ['sp', 'o', 'k', 'e'], targetTileIdx: 1, options: ['spun', 'spin'], es: 'habló' },
  { w: 'chose', kind: 'real', pattern: 'o_e', tiles: ['ch', 'o', 's', 'e'], targetTileIdx: 1, options: ['shose', 'chise'], es: 'eligió' },
  { w: 'globe', kind: 'real', pattern: 'o_e', tiles: ['gl', 'o', 'b', 'e'], targetTileIdx: 1, options: ['glob', 'glove'], es: 'globo terráqueo', cognate: true },
  { w: 'throne', kind: 'real', pattern: 'o_e', tiles: ['thr', 'o', 'n', 'e'], targetTileIdx: 1, options: ['thorn', 'throw'], es: 'trono' },
  { w: 'stove', kind: 'real', pattern: 'o_e', tiles: ['st', 'o', 'v', 'e'], targetTileIdx: 1, options: ['stop', 'stone'], es: 'estufa' },
  // Long u (u_e)
  { w: 'use', kind: 'real', pattern: 'u_e', tiles: ['u', 's', 'e'], targetTileIdx: 0, options: ['up', 'yes'], es: 'usar', cognate: true },
  { w: 'rule', kind: 'real', pattern: 'u_e', tiles: ['r', 'u', 'l', 'e'], targetTileIdx: 1, options: ['role', 'rail'], es: 'regla', vowelSound: 'u_e_oo' },
  { w: 'tune', kind: 'real', pattern: 'u_e', tiles: ['t', 'u', 'n', 'e'], targetTileIdx: 1, options: ['tone', 'tan'], es: 'melodía', vowelSound: 'u_e_oo' },
  { w: 'cube', kind: 'real', pattern: 'u_e', tiles: ['c', 'u', 'b', 'e'], targetTileIdx: 1, options: ['cub', 'cab'], es: 'cubo', cognate: true },
  { w: 'cute', kind: 'real', pattern: 'u_e', tiles: ['c', 'u', 't', 'e'], targetTileIdx: 1, options: ['cut', 'cat'], es: 'lindo' },
];

export const W3_L6_RUNES: WordEntry[] = [
  // a_e runes
  { w: 'frafe', kind: 'rune', pattern: 'a_e', tiles: ['fr', 'a', 'f', 'e'], targetTileIdx: 1, options: ['frife', 'fraf'], azureRef: 'frafe' },
  { w: 'dafe', kind: 'rune', pattern: 'a_e', tiles: ['d', 'a', 'f', 'e'], targetTileIdx: 1, options: ['dife', 'daf'], azureRef: 'dafe' },
  { w: 'clale', kind: 'rune', pattern: 'a_e', tiles: ['cl', 'a', 'l', 'e'], targetTileIdx: 1, options: ['clile', 'clal'], azureRef: 'clale' },
  { w: 'snade', kind: 'rune', pattern: 'a_e', tiles: ['sn', 'a', 'd', 'e'], targetTileIdx: 1, options: ['snide', 'snad'], azureRef: 'snade' },
  { w: 'prane', kind: 'rune', pattern: 'a_e', tiles: ['pr', 'a', 'n', 'e'], targetTileIdx: 1, options: ['prine', 'pran'], azureRef: 'prane' },
  { w: 'spame', kind: 'rune', pattern: 'a_e', tiles: ['sp', 'a', 'm', 'e'], targetTileIdx: 1, options: ['speme', 'spam'], azureRef: 'spame' },
  // i_e runes
  { w: 'smipe', kind: 'rune', pattern: 'i_e', tiles: ['sm', 'i', 'p', 'e'], targetTileIdx: 1, options: ['smape', 'smip'], azureRef: 'smipe' },
  { w: 'plipe', kind: 'rune', pattern: 'i_e', tiles: ['pl', 'i', 'p', 'e'], targetTileIdx: 1, options: ['plape', 'plip'], azureRef: 'plipe' },
  { w: 'sife', kind: 'rune', pattern: 'i_e', tiles: ['s', 'i', 'f', 'e'], targetTileIdx: 1, options: ['sofe', 'sif'], azureRef: 'sife' },
  { w: 'spime', kind: 'rune', pattern: 'i_e', tiles: ['sp', 'i', 'm', 'e'], targetTileIdx: 1, options: ['spome', 'spim'], azureRef: 'spime' },
  { w: 'nibe', kind: 'rune', pattern: 'i_e', tiles: ['n', 'i', 'b', 'e'], targetTileIdx: 1, options: ['nabe', 'nib'], azureRef: 'nibe' },
  { w: 'crife', kind: 'rune', pattern: 'i_e', tiles: ['cr', 'i', 'f', 'e'], targetTileIdx: 1, options: ['crafe', 'crif'], azureRef: 'crife' },
  // o_e runes
  { w: 'bofe', kind: 'rune', pattern: 'o_e', tiles: ['b', 'o', 'f', 'e'], targetTileIdx: 1, options: ['bafe', 'bof'], azureRef: 'bofe' },
  { w: 'drode', kind: 'rune', pattern: 'o_e', tiles: ['dr', 'o', 'd', 'e'], targetTileIdx: 1, options: ['drade', 'drod'], azureRef: 'drode' },
  { w: 'plone', kind: 'rune', pattern: 'o_e', tiles: ['pl', 'o', 'n', 'e'], targetTileIdx: 1, options: ['plune', 'plon'], azureRef: 'plone' },
  { w: 'snofe', kind: 'rune', pattern: 'o_e', tiles: ['sn', 'o', 'f', 'e'], targetTileIdx: 1, options: ['snafe', 'snof'], azureRef: 'snofe' },
  { w: 'snote', kind: 'rune', pattern: 'o_e', tiles: ['sn', 'o', 't', 'e'], targetTileIdx: 1, options: ['snate', 'snop'], azureRef: 'snote' },
  { w: 'joze', kind: 'rune', pattern: 'o_e', tiles: ['j', 'o', 'z', 'e'], targetTileIdx: 1, options: ['jaze', 'joz'], azureRef: 'joze' },
  // u_e runes
  { w: 'fluze', kind: 'rune', pattern: 'u_e', tiles: ['fl', 'u', 'z', 'e'], targetTileIdx: 1, options: ['flaze', 'fluz'], azureRef: 'fluze', vowelSound: 'u_e_oo' },
  { w: 'trute', kind: 'rune', pattern: 'u_e', tiles: ['tr', 'u', 't', 'e'], targetTileIdx: 1, options: ['trate', 'trut'], azureRef: 'trute', vowelSound: 'u_e_oo' },
  { w: 'lufe', kind: 'rune', pattern: 'u_e', tiles: ['l', 'u', 'f', 'e'], targetTileIdx: 1, options: ['lafe', 'luf'], azureRef: 'lufe', vowelSound: 'u_e_oo' },
  { w: 'mume', kind: 'rune', pattern: 'u_e', tiles: ['m', 'u', 'm', 'e'], targetTileIdx: 1, options: ['mame', 'mum'], azureRef: 'mume' },
  { w: 'sluze', kind: 'rune', pattern: 'u_e', tiles: ['sl', 'u', 'z', 'e'], targetTileIdx: 1, options: ['slaze', 'sluz'], azureRef: 'sluze', vowelSound: 'u_e_oo' },
];

export const W3_L6_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Stormspire Keep',
    subtitle: 'World 3 · Level 6 Opening',
    beats: [
      {
        id: 'w3-l06-open-v1-1',
        image: '/src/assets/images/cutscene_w3_l6_opening_1797260285639.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Stormspire Keep. Read every silent e word to hold the keep.',
        ],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Stormspire Keep Sealed',
    subtitle: 'World 3 · Level 6 Victory',
    beats: [
      {
        id: 'w3-l06-vic-v1-1',
        image: '/src/assets/images/cutscene_w3_l1_victory_1795720712044.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Stormspire Keep is sealed. The Silver Spires are yours.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'Keep Breached',
    subtitle: 'World 3 · Level 6 Defeat',
    beats: [
      {
        id: 'w3-l06-def-v1-1',
        image: '/src/assets/images/cutscene_w3_defeat_breach_1797260283902.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The rift creatures stormed the keep. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

export const W3_LEVEL6: LevelConfig = {
  ...W3_LEVEL5,
  pathUv: [
    [0.885, 0.145],
    [0.820, 0.140],
    [0.750, 0.145],
    [0.681, 0.165],
    [0.628, 0.193],
    [0.602, 0.242],
    [0.607, 0.291],
    [0.641, 0.335],
    [0.700, 0.355],
    [0.760, 0.380],
    [0.796, 0.437],
    [0.803, 0.487],
    [0.765, 0.533],
    [0.704, 0.556],
    [0.638, 0.557],
    [0.574, 0.525],
    [0.510, 0.487],
    [0.448, 0.446],
    [0.386, 0.407],
    [0.324, 0.404],
    [0.268, 0.432],
    [0.231, 0.481],
    [0.224, 0.542],
    [0.242, 0.603],
    [0.290, 0.633],
    [0.348, 0.651],
    [0.408, 0.669],
    [0.466, 0.687],
    [0.520, 0.702],
  ],
  riftUv: [0.885, 0.142],
  campUv: [0.520, 0.702],
  wardenUv: [0.625, 0.725],
  riverUv: [],
  noBuildPolys: [
    // Broken dark-gray stone battlements along the top edge
    { points: [[0.030, 0.0], [0.855, 0.0], [0.855, 0.122], [0.605, 0.122], [0.605, 0.145], [0.556, 0.145], [0.556, 0.125], [0.354, 0.125], [0.354, 0.145], [0.305, 0.145], [0.305, 0.125], [0.088, 0.125], [0.088, 0.145], [0.030, 0.145]], label: 'North battlements' },
    // Storm-torn north-east breach wall and swirling purple rift
    { points: [[0.836, 0.0], [1.0, 0.0], [1.0, 0.315], [0.918, 0.315], [0.875, 0.235], [0.836, 0.120]], label: 'North-east rift breach' },
    // Western cliff rim and storm clouds (leaves bottom-left Rift Locks corner open)
    { points: [[0.0, 0.0], [0.052, 0.0], [0.052, 0.255], [0.042, 0.480], [0.0, 0.580]], label: 'West storm cliff' },
    // Eastern cliff rim, storm clouds, and southern precipice
    { points: [[0.918, 0.295], [1.0, 0.295], [1.0, 1.0], [0.635, 1.0], [0.735, 0.942], [0.872, 0.878], [0.928, 0.775], [0.938, 0.550], [0.918, 0.390]], label: 'East cliff and storm clouds' },
    // Broken gothic spire in the upper-left courtyard
    { points: [[0.362, 0.160], [0.436, 0.160], [0.436, 0.295], [0.362, 0.295]], label: 'Broken spire' },
    // Tall intact gothic spire near the lower-right cliff
    { points: [[0.842, 0.610], [0.916, 0.610], [0.916, 0.762], [0.842, 0.762]], label: 'Tall spire' },
    // Rift Anchor round stone platform
    { points: [[0.474, 0.632], [0.566, 0.632], [0.566, 0.770], [0.474, 0.770]], label: 'Rift Anchor platform' },
  ],
  backdropImage: '/src/assets/images/map_w3_l6_stormspire_keep_1796879487496.jpg',
  // S-145: W3-L6 copies W3-L5, so it pins the waves it has played since S-137 until its own level brief.
  waves: W3_LEVEL3.waves,
  // Fix round 4 (Dec 8, 2026): own balance after the Rail cut and the kill cap.
  balance: { easy: 0.177, normal: 0.329, hard: 0.213, expert: 0.228 },
  id: 'w3-l6',
  num: 6,
  name: 'Stormspire Keep',
  headline: 'Hold Stormspire Keep',
  description:
    'Storm clouds ring a keep at the top of the Silver Spires. Hold the keep while you read every silent e long vowel, with all the blends and endings you have learned.',
  wordsSummary: 'silent e long vowels (a_e, i_e, o_e, u_e) with the blends and digraphs from Worlds 2 and 3, plus runes',
  rewardSummary: 'Stormspire Keep sealed',
  nextLevelId: 'w4-l1',
  vowels: ['a_e', 'i_e', 'o_e', 'u_e'],
  runeRate: 0.30,
  realWords: W3_L6_REAL_WORDS,
  runes: W3_L6_RUNES,
  cutscenes: W3_L6_CUTSCENES,
};

// S-152: the Flamethrower joins Stormspire Keep. Firestorm opens in World 4 (Storm Flak stays locked here too).
W3_LEVEL6.defenders = [...W3_LEVEL5.defenders, 'flame'];
W3_LEVEL6.lockedSpecs = { ...W3_LEVEL5.lockedSpecs, flame: 'a' };

// S-154 (Dec 10, 2026, Claude): Stormspire Keep's own waves and health. FINAL (S-156, Test 80): checked on the traced
// road on 4 Lab seeds and with the 16-seed check that no tower carries the level. Do not change without Claude.
W3_LEVEL6.waves = [
  // Wave 1
  { hp: 1.15, groups: [
    { type: 'shieldbearer', count: 4, gap: 2.5 },
    { type: 'cragtroll', count: 3, gap: 2.4, delay: 4 },
    { type: 'galewraith', count: 4, gap: 1.8, delay: 8 },
    { type: 'rimehound', count: 4, gap: 0.8, delay: 12 },
  ] },
  // Wave 2
  { hp: 1.33, groups: [
    { type: 'galewraith', count: 5, gap: 1.6 },
    { type: 'cragtroll', count: 3, gap: 2.2, delay: 3 },
    { type: 'wyvern', count: 2, gap: 2.2, delay: 7 },
    { type: 'cinderimp', count: 10, gap: 0.5, delay: 10 },
    { type: 'frostwitch', count: 1, gap: 1, delay: 15 },
  ] },
  // Wave 3
  { hp: 1.55, groups: [
    { type: 'shieldbearer', count: 5, gap: 2.0 },
    { type: 'frostwitch', count: 2, gap: 3, delay: 2 },
    { type: 'stormhawk', count: 4, gap: 0.45, delay: 6 },
    { type: 'cragtroll', count: 4, gap: 2.0, delay: 8 },
    { type: 'avalancheram', count: 2, gap: 2.4, delay: 11 },
    { type: 'icegargoyle', count: 1, gap: 1, delay: 14 },
  ] },
  // Wave 4
  { hp: 1.8, groups: [
    { type: 'galewraith', count: 6, gap: 1.3 },
    { type: 'frostwitch', count: 3, gap: 2.5, delay: 2 },
    { type: 'shellback', count: 3, gap: 2.3, delay: 4 },
    { type: 'rimehound', count: 10, gap: 0.5, delay: 7 },
    { type: 'wyvern', count: 1, gap: 1, delay: 10 },
    { type: 'stormhawk', count: 4, gap: 0.45, delay: 13 },
    { type: 'cragtroll', count: 2, gap: 2.2, delay: 15 },
  ] },
  // Wave 5
  { hp: 2.05, groups: [
    { type: 'shieldbearer', count: 6, gap: 1.8 },
    { type: 'frostwitch', count: 3, gap: 2.2, delay: 2 },
    { type: 'cragtroll', count: 5, gap: 1.9, delay: 5 },
    { type: 'icegargoyle', count: 1, gap: 1, delay: 8 },
    { type: 'cinderimp', count: 16, gap: 0.45, delay: 11 },
  ] },
  // Wave 6
  { hp: 2.32, groups: [
    { type: 'galewraith', count: 7, gap: 1.1 },
    { type: 'frostwitch', count: 4, gap: 2.2, delay: 2 },
    { type: 'shellback', count: 3, gap: 2.1, delay: 4 },
    { type: 'avalancheram', count: 3, gap: 2.2, delay: 7 },
    { type: 'wyvern', count: 2, gap: 1.8, delay: 9 },
    { type: 'rimehound', count: 12, gap: 0.45, delay: 11 },
    { type: 'stormhawk', count: 4, gap: 0.42, delay: 14 },
    { type: 'miststalker', count: 3, gap: 1.2, delay: 15 },
  ] },
  // Wave 7 (the Frostfang Wyrm comes only when this is the Final Wave)
  { hp: 2.6, groups: [
    { type: 'shieldbearer', count: 7, gap: 1.6 },
    { type: 'frostwyrm', count: 1, gap: 1, delay: 3, finalOnly: true },
    { type: 'frostwitch', count: 4, gap: 2, delay: 3.5 },
    { type: 'cragtroll', count: 6, gap: 1.8, delay: 6 },
    { type: 'icegargoyle', count: 1, gap: 1, delay: 9 },
    { type: 'rimehound', count: 12, gap: 0.45, delay: 12 },
    { type: 'stormhawk', count: 4, gap: 0.42, delay: 15 },
  ] },
];
W3_LEVEL6.wavesByDifficulty = undefined;
W3_LEVEL6.balance = { easy: 0.156, normal: 0.30, hard: 0.247, expert: 0.22 };

// ---------------------------------------------------------------------------
// World 4 · Level 1: Saltglass Shore (vowel teams ee, ea, ai, ay)
// Word list by Claude (S-159). Do not change a word, rune or choice without Claude.
// Until S-161 to S-164 it borrows The Silver Crown's map, waves and health (stand-in, like S-120).
// ---------------------------------------------------------------------------
// Written by tools/studio-tests/w4l1_list.py --ts. Copy exactly; do not retype, reorder or fix any row.
export const W4_L1_REAL_WORDS: WordEntry[] = [
  { w: 'see', kind: 'real', pattern: 'ee', tiles: ['s', 'ee'], targetTileIdx: 1, options: ['sip', 'say'], es: 'ver', vowelSound: 'e_e' },
  { w: 'need', kind: 'real', pattern: 'ee', tiles: ['n', 'ee', 'd'], targetTileIdx: 1, options: ['nid', 'noad'], es: 'necesitar', vowelSound: 'e_e' },
  { w: 'feel', kind: 'real', pattern: 'ee', tiles: ['f', 'ee', 'l'], targetTileIdx: 1, options: ['fil', 'foal'], es: 'sentir', vowelSound: 'e_e' },
  { w: 'keep', kind: 'real', pattern: 'ee', tiles: ['k', 'ee', 'p'], targetTileIdx: 1, options: ['kip', 'koop'], es: 'guardar o mantener', vowelSound: 'e_e' },
  { w: 'free', kind: 'real', pattern: 'ee', tiles: ['fr', 'ee'], targetTileIdx: 1, options: ['fri', 'froa'], es: 'libre o gratis', vowelSound: 'e_e' },
  { w: 'three', kind: 'real', pattern: 'ee', tiles: ['thr', 'ee'], targetTileIdx: 1, options: ['thri', 'throa'], es: 'tres', vowelSound: 'e_e' },
  { w: 'tree', kind: 'real', pattern: 'ee', tiles: ['tr', 'ee'], targetTileIdx: 1, options: ['trip', 'tray'], es: 'árbol', vowelSound: 'e_e' },
  { w: 'green', kind: 'real', pattern: 'ee', tiles: ['gr', 'ee', 'n'], targetTileIdx: 1, options: ['grin', 'grain'], es: 'verde', vowelSound: 'e_e' },
  { w: 'deep', kind: 'real', pattern: 'ee', tiles: ['d', 'ee', 'p'], targetTileIdx: 1, options: ['dip', 'dap'], es: 'profundo', vowelSound: 'e_e' },
  { w: 'sleep', kind: 'real', pattern: 'ee', tiles: ['sl', 'ee', 'p'], targetTileIdx: 1, options: ['slip', 'slap'], es: 'dormir', vowelSound: 'e_e' },
  { w: 'speed', kind: 'real', pattern: 'ee', tiles: ['sp', 'ee', 'd'], targetTileIdx: 1, options: ['sped', 'spud'], es: 'velocidad', vowelSound: 'e_e' },
  { w: 'street', kind: 'real', pattern: 'ee', tiles: ['str', 'ee', 't'], targetTileIdx: 1, options: ['strut', 'strait'], es: 'calle', vowelSound: 'e_e' },
  { w: 'steel', kind: 'real', pattern: 'ee', tiles: ['st', 'ee', 'l'], targetTileIdx: 1, options: ['still', 'stale'], es: 'acero', vowelSound: 'e_e' },
  { w: 'wheel', kind: 'real', pattern: 'ee', tiles: ['wh', 'ee', 'l'], targetTileIdx: 1, options: ['whale', 'whip'], es: 'rueda', vowelSound: 'e_e' },
  { w: 'sweep', kind: 'real', pattern: 'ee', tiles: ['sw', 'ee', 'p'], targetTileIdx: 1, options: ['swap', 'swipe'], es: 'barrer', vowelSound: 'e_e' },
  { w: 'each', kind: 'real', pattern: 'ea', tiles: ['ea', 'ch'], targetTileIdx: 0, options: ['itch', 'etch'], es: 'cada', vowelSound: 'e_e' },
  { w: 'team', kind: 'real', pattern: 'ea', tiles: ['t', 'ea', 'm'], targetTileIdx: 1, options: ['tame', 'tum'], es: 'equipo', vowelSound: 'e_e' },
  { w: 'please', kind: 'real', pattern: 'ea', tiles: ['pl', 'ea', 'se'], targetTileIdx: 1, options: ['place', 'plus'], es: 'por favor', vowelSound: 'e_e' },
  { w: 'east', kind: 'real', pattern: 'ea', tiles: ['ea', 'st'], targetTileIdx: 0, options: ['ist', 'oast'], es: 'este (el punto cardinal)', vowelSound: 'e_e' },
  { w: 'eat', kind: 'real', pattern: 'ea', tiles: ['ea', 't'], targetTileIdx: 0, options: ['it', 'ate'], es: 'comer', vowelSound: 'e_e' },
  { w: 'sea', kind: 'real', pattern: 'ea', tiles: ['s', 'ea'], targetTileIdx: 1, options: ['say', 'sip'], es: 'mar', vowelSound: 'e_e' },
  { w: 'speak', kind: 'real', pattern: 'ea', tiles: ['sp', 'ea', 'k'], targetTileIdx: 1, options: ['spike', 'spoke'], es: 'hablar', vowelSound: 'e_e' },
  { w: 'clean', kind: 'real', pattern: 'ea', tiles: ['cl', 'ea', 'n'], targetTileIdx: 1, options: ['clan', 'clone'], es: 'limpio o limpiar', vowelSound: 'e_e' },
  { w: 'reach', kind: 'real', pattern: 'ea', tiles: ['r', 'ea', 'ch'], targetTileIdx: 1, options: ['reash', 'roach'], es: 'alcanzar', vowelSound: 'e_e' },
  { w: 'dream', kind: 'real', pattern: 'ea', tiles: ['dr', 'ea', 'm'], targetTileIdx: 1, options: ['drum', 'dram'], es: 'sueño o soñar', vowelSound: 'e_e' },
  { w: 'heat', kind: 'real', pattern: 'ea', tiles: ['h', 'ea', 't'], targetTileIdx: 1, options: ['hit', 'hate'], es: 'calor', vowelSound: 'e_e' },
  { w: 'seat', kind: 'real', pattern: 'ea', tiles: ['s', 'ea', 't'], targetTileIdx: 1, options: ['sit', 'set'], es: 'asiento', vowelSound: 'e_e' },
  { w: 'steam', kind: 'real', pattern: 'ea', tiles: ['st', 'ea', 'm'], targetTileIdx: 1, options: ['stem', 'stomp'], es: 'vapor', vowelSound: 'e_e' },
  { w: 'teach', kind: 'real', pattern: 'ea', tiles: ['t', 'ea', 'ch'], targetTileIdx: 1, options: ['teash', 'toach'], es: 'enseñar', vowelSound: 'e_e' },
  { w: 'least', kind: 'real', pattern: 'ea', tiles: ['l', 'ea', 'st'], targetTileIdx: 1, options: ['list', 'last'], es: 'lo menos', vowelSound: 'e_e' },
  { w: 'wait', kind: 'real', pattern: 'ai', tiles: ['w', 'ai', 't'], targetTileIdx: 1, options: ['wet', 'wit'], es: 'esperar', vowelSound: 'a_e' },
  { w: 'main', kind: 'real', pattern: 'ai', tiles: ['m', 'ai', 'n'], targetTileIdx: 1, options: ['man', 'moan'], es: 'principal', vowelSound: 'a_e' },
  { w: 'paid', kind: 'real', pattern: 'ai', tiles: ['p', 'ai', 'd'], targetTileIdx: 1, options: ['pad', 'pod'], es: 'pagó o pagado', vowelSound: 'a_e' },
  { w: 'pain', kind: 'real', pattern: 'ai', tiles: ['p', 'ai', 'n'], targetTileIdx: 1, options: ['pan', 'pine'], es: 'dolor', vowelSound: 'a_e' },
  { w: 'train', kind: 'real', pattern: 'ai', tiles: ['tr', 'ai', 'n'], targetTileIdx: 1, options: ['trap', 'trine'], es: 'tren o entrenar', cognate: true, vowelSound: 'a_e' },
  { w: 'claim', kind: 'real', pattern: 'ai', tiles: ['cl', 'ai', 'm'], targetTileIdx: 1, options: ['clam', 'clime'], es: 'reclamar', vowelSound: 'a_e' },
  { w: 'brain', kind: 'real', pattern: 'ai', tiles: ['br', 'ai', 'n'], targetTileIdx: 1, options: ['bran', 'brine'], es: 'cerebro', vowelSound: 'a_e' },
  { w: 'chain', kind: 'real', pattern: 'ai', tiles: ['ch', 'ai', 'n'], targetTileIdx: 1, options: ['chin', 'chant'], es: 'cadena', vowelSound: 'a_e' },
  { w: 'rain', kind: 'real', pattern: 'ai', tiles: ['r', 'ai', 'n'], targetTileIdx: 1, options: ['ran', 'run'], es: 'lluvia', vowelSound: 'a_e' },
  { w: 'paint', kind: 'real', pattern: 'ai', tiles: ['p', 'ai', 'n', 't'], targetTileIdx: 1, options: ['pant', 'punt'], es: 'pintura o pintar', vowelSound: 'a_e' },
  { w: 'trail', kind: 'real', pattern: 'ai', tiles: ['tr', 'ai', 'l'], targetTileIdx: 1, options: ['trill', 'troll'], es: 'sendero', vowelSound: 'a_e' },
  { w: 'plain', kind: 'real', pattern: 'ai', tiles: ['pl', 'ai', 'n'], targetTileIdx: 1, options: ['plan', 'plum'], es: 'sencillo o llanura', vowelSound: 'a_e' },
  { w: 'sail', kind: 'real', pattern: 'ai', tiles: ['s', 'ai', 'l'], targetTileIdx: 1, options: ['sell', 'sill'], es: 'vela o navegar', vowelSound: 'a_e' },
  { w: 'grain', kind: 'real', pattern: 'ai', tiles: ['gr', 'ai', 'n'], targetTileIdx: 1, options: ['gran', 'grin'], es: 'grano', vowelSound: 'a_e' },
  { w: 'faith', kind: 'real', pattern: 'ai', tiles: ['f', 'ai', 'th'], targetTileIdx: 1, options: ['fath', 'fith'], es: 'fe', vowelSound: 'a_e' },
  { w: 'way', kind: 'real', pattern: 'ay', tiles: ['w', 'ay'], targetTileIdx: 1, options: ['wee', 'wet'], es: 'camino o manera', vowelSound: 'a_e' },
  { w: 'may', kind: 'real', pattern: 'ay', tiles: ['m', 'ay'], targetTileIdx: 1, options: ['me', 'mat'], es: 'poder (quizás)', vowelSound: 'a_e' },
  { w: 'day', kind: 'real', pattern: 'ay', tiles: ['d', 'ay'], targetTileIdx: 1, options: ['dee', 'dot'], es: 'día', vowelSound: 'a_e' },
  { w: 'say', kind: 'real', pattern: 'ay', tiles: ['s', 'ay'], targetTileIdx: 1, options: ['see', 'sad'], es: 'decir', vowelSound: 'a_e' },
  { w: 'play', kind: 'real', pattern: 'ay', tiles: ['pl', 'ay'], targetTileIdx: 1, options: ['plea', 'plan'], es: 'jugar', vowelSound: 'a_e' },
  { w: 'pay', kind: 'real', pattern: 'ay', tiles: ['p', 'ay'], targetTileIdx: 1, options: ['pea', 'pat'], es: 'pagar', vowelSound: 'a_e' },
  { w: 'stay', kind: 'real', pattern: 'ay', tiles: ['st', 'ay'], targetTileIdx: 1, options: ['step', 'stab'], es: 'quedarse', vowelSound: 'a_e' },
  { w: 'gray', kind: 'real', pattern: 'ay', tiles: ['gr', 'ay'], targetTileIdx: 1, options: ['grab', 'greet'], es: 'gris', vowelSound: 'a_e' },
  { w: 'bay', kind: 'real', pattern: 'ay', tiles: ['b', 'ay'], targetTileIdx: 1, options: ['vay', 'bee'], es: 'bahía', vowelSound: 'a_e' },
  { w: 'clay', kind: 'real', pattern: 'ay', tiles: ['cl', 'ay'], targetTileIdx: 1, options: ['clap', 'clot'], es: 'arcilla o barro', vowelSound: 'a_e' },
  { w: 'spray', kind: 'real', pattern: 'ay', tiles: ['spr', 'ay'], targetTileIdx: 1, options: ['sprat', 'spree'], es: 'rociar', vowelSound: 'a_e' },
  { w: 'tray', kind: 'real', pattern: 'ay', tiles: ['tr', 'ay'], targetTileIdx: 1, options: ['trap', 'tree'], es: 'bandeja', vowelSound: 'a_e' },
  { w: 'stray', kind: 'real', pattern: 'ay', tiles: ['str', 'ay'], targetTileIdx: 1, options: ['strap', 'street'], es: 'perdido o callejero', vowelSound: 'a_e' },
  { w: 'sway', kind: 'real', pattern: 'ay', tiles: ['sw', 'ay'], targetTileIdx: 1, options: ['swap', 'sweet'], es: 'balancearse', vowelSound: 'a_e' },
  { w: 'ray', kind: 'real', pattern: 'ay', tiles: ['r', 'ay'], targetTileIdx: 1, options: ['rat', 'reel'], es: 'rayo', vowelSound: 'a_e' },
];

export const W4_L1_RUNES: WordEntry[] = [
  { w: 'preef', kind: 'rune', pattern: 'ee', tiles: ['pr', 'ee', 'f'], targetTileIdx: 1, options: ['prif', 'prof'], azureRef: 'preef', vowelSound: 'e_e' },
  { w: 'speeth', kind: 'rune', pattern: 'ee', tiles: ['sp', 'ee', 'th'], targetTileIdx: 1, options: ['spith', 'spoth'], azureRef: 'speeth', vowelSound: 'e_e' },
  { w: 'cleem', kind: 'rune', pattern: 'ee', tiles: ['cl', 'ee', 'm'], targetTileIdx: 1, options: ['clim', 'clam'], azureRef: 'cleem', vowelSound: 'e_e' },
  { w: 'gleeb', kind: 'rune', pattern: 'ee', tiles: ['gl', 'ee', 'b'], targetTileIdx: 1, options: ['glib', 'glab'], azureRef: 'gleeb', vowelSound: 'e_e' },
  { w: 'seef', kind: 'rune', pattern: 'ee', tiles: ['s', 'ee', 'f'], targetTileIdx: 1, options: ['sif', 'saf'], azureRef: 'seef', vowelSound: 'e_e' },
  { w: 'deech', kind: 'rune', pattern: 'ee', tiles: ['d', 'ee', 'ch'], targetTileIdx: 1, options: ['dich', 'doch'], azureRef: 'deech', vowelSound: 'e_e' },
  { w: 'dreet', kind: 'rune', pattern: 'ee', tiles: ['dr', 'ee', 't'], targetTileIdx: 1, options: ['drit', 'drot'], azureRef: 'dreet', vowelSound: 'e_e' },
  { w: 'sneel', kind: 'rune', pattern: 'ee', tiles: ['sn', 'ee', 'l'], targetTileIdx: 1, options: ['snil', 'snal'], azureRef: 'sneel', vowelSound: 'e_e' },
  { w: 'cleet', kind: 'rune', pattern: 'ee', tiles: ['cl', 'ee', 't'], targetTileIdx: 1, options: ['clet', 'clot'], azureRef: 'cleet', vowelSound: 'e_e' },
  { w: 'fleech', kind: 'rune', pattern: 'ee', tiles: ['fl', 'ee', 'ch'], targetTileIdx: 1, options: ['flich', 'floch'], azureRef: 'fleech', vowelSound: 'e_e' },
  { w: 'greesh', kind: 'rune', pattern: 'ee', tiles: ['gr', 'ee', 'sh'], targetTileIdx: 1, options: ['grish', 'grosh'], azureRef: 'greesh', vowelSound: 'e_e' },
  { w: 'claid', kind: 'rune', pattern: 'ai', tiles: ['cl', 'ai', 'd'], targetTileIdx: 1, options: ['clad', 'clid'], azureRef: 'claid', vowelSound: 'a_e' },
  { w: 'plaip', kind: 'rune', pattern: 'ai', tiles: ['pl', 'ai', 'p'], targetTileIdx: 1, options: ['plap', 'plip'], azureRef: 'plape', vowelSound: 'a_e' },
  { w: 'zail', kind: 'rune', pattern: 'ai', tiles: ['z', 'ai', 'l'], targetTileIdx: 1, options: ['zal', 'zil'], azureRef: 'zail', vowelSound: 'a_e' },
  { w: 'snaist', kind: 'rune', pattern: 'ai', tiles: ['sn', 'ai', 'st'], targetTileIdx: 1, options: ['snast', 'snist'], azureRef: 'snaist', vowelSound: 'a_e' },
  { w: 'zaik', kind: 'rune', pattern: 'ai', tiles: ['z', 'ai', 'k'], targetTileIdx: 1, options: ['zak', 'zik'], azureRef: 'zaik', vowelSound: 'a_e' },
  { w: 'craim', kind: 'rune', pattern: 'ai', tiles: ['cr', 'ai', 'm'], targetTileIdx: 1, options: ['cram', 'crum'], azureRef: 'craim', vowelSound: 'a_e' },
  { w: 'saip', kind: 'rune', pattern: 'ai', tiles: ['s', 'ai', 'p'], targetTileIdx: 1, options: ['sap', 'sop'], azureRef: 'saip', vowelSound: 'a_e' },
  { w: 'slaist', kind: 'rune', pattern: 'ai', tiles: ['sl', 'ai', 'st'], targetTileIdx: 1, options: ['slast', 'slist'], azureRef: 'slaist', vowelSound: 'a_e' },
  { w: 'staist', kind: 'rune', pattern: 'ai', tiles: ['st', 'ai', 'st'], targetTileIdx: 1, options: ['stast', 'stist'], azureRef: 'staist', vowelSound: 'a_e' },
];

export const W4_L1_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Saltglass Shore',
    subtitle: 'World 4 · Level 1 Opening',
    beats: [
      {
        id: 'w4-l01-open-v1-1',
        image: '/src/assets/images/cutscene_w4_l1_opening_r1_1798653201887.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Saltglass Shore. Read every long e and long a team to hold the lighthouse.',
        ],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Saltglass Shore Sealed',
    subtitle: 'World 4 · Level 1 Victory',
    beats: [
      {
        id: 'w4-l01-vic-v1-1',
        image: '/src/assets/images/cutscene_w4_l1_victory_r1_1798653203453.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Saltglass Shore is sealed. The Drowned Coast is waiting.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'Keep Breached',
    subtitle: 'World 4 · Level 1 Defeat',
    beats: [
      {
        id: 'w4-l01-def-v1-1',
        image: '/src/assets/images/cutscene_w4_defeat_r1_1798653578229.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the shore. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

export const W4_LEVEL1: LevelConfig = {
  ...W3_LEVEL5,
  // S-162: Saltglass Shore map, two traced roads sharing every point from the beach join to the lighthouse.
  pathUv: [
    [0.084, 0.290],
    [0.114, 0.394],
    [0.145, 0.440],
    [0.194, 0.468],
    [0.240, 0.494],
    [0.270, 0.438],
    [0.296, 0.382],
    [0.288, 0.312],
    [0.282, 0.242],
    [0.342, 0.212],
    [0.400, 0.184],
    [0.430, 0.242],
    [0.456, 0.302],
    [0.448, 0.368],
    [0.442, 0.435],
    [0.470, 0.498],
    [0.498, 0.562],
    [0.454, 0.614],
    [0.404, 0.664],
    [0.421, 0.730],
    [0.442, 0.798],
    [0.510, 0.808],
    [0.578, 0.814],
    [0.620, 0.766],
    [0.660, 0.718],
    [0.720, 0.728],
    [0.780, 0.748],
  ],
  extraPathsUv: [
    [
      [0.912, 0.130],
      [0.892, 0.244],
      [0.864, 0.296],
      [0.872, 0.368],
      [0.880, 0.438],
      [0.832, 0.466],
      [0.782, 0.492],
      [0.740, 0.444],
      [0.702, 0.398],
      [0.682, 0.318],
      [0.662, 0.240],
      [0.612, 0.228],
      [0.562, 0.224],
      [0.541, 0.320],
      [0.520, 0.422],
      [0.508, 0.495],
      [0.498, 0.562],
      [0.454, 0.614],
      [0.404, 0.664],
      [0.421, 0.730],
      [0.442, 0.798],
      [0.510, 0.808],
      [0.578, 0.814],
      [0.620, 0.766],
      [0.660, 0.718],
      [0.720, 0.728],
      [0.780, 0.748],
    ],
  ],
  riftUv: [0.084, 0.290],
  extraRiftsUv: [[0.912, 0.130]],
  campUv: [0.780, 0.748],
  wardenUv: [0.864, 0.702],
  riverUv: [],
  noBuildPolys: [
    // Cliff wall and sea cave framing the west rift
    { points: [[0.0, 0.0], [0.465, 0.0], [0.492, 0.080], [0.458, 0.116], [0.405, 0.080], [0.325, 0.066], [0.244, 0.140], [0.218, 0.205], [0.244, 0.305], [0.196, 0.404], [0.148, 0.396], [0.125, 0.358], [0.066, 0.388], [0.118, 0.528], [0.032, 0.605], [0.0, 0.625]], label: 'West cliffs and sea cave' },
    // Reef rocks and swirling rift over the north-east shallows
    { points: [[0.855, 0.0], [1.0, 0.0], [1.0, 0.365], [0.915, 0.365], [0.900, 0.285], [0.915, 0.235], [0.868, 0.225], [0.830, 0.255], [0.790, 0.225], [0.760, 0.160], [0.765, 0.115], [0.842, 0.095]], label: 'North-east reef and rift' },
    // Lighthouse and round stepped stone platform
    { points: [[0.754, 0.568], [0.804, 0.568], [0.804, 0.684], [0.842, 0.715], [0.842, 0.790], [0.805, 0.828], [0.752, 0.828], [0.718, 0.790], [0.718, 0.715], [0.754, 0.684]], label: 'Lighthouse platform' },
    // Bottom-right rocky cliff drop into the sea
    { points: [[0.905, 0.688], [0.946, 0.735], [1.0, 0.738], [1.0, 1.0], [0.775, 1.0], [0.832, 0.940], [0.866, 0.878], [0.906, 0.822], [0.920, 0.750]], label: 'South-east sea cliffs' },
  ],
  backdropImage: '/src/assets/images/map_w4_l1_stormy_1797355900286.jpg',
  id: 'w4-l1',
  num: 1,
  worldId: 'w4',
  worldName: 'World 4: The Drowned Coast',
  name: 'Saltglass Shore',
  headline: 'Hold Saltglass Shore',
  description:
    'Two rifts tear open over a pale shore of salt flats and tide pools. Hold the old lighthouse while you read long e and long a vowel teams: ee, ea, ai and ay.',
  wordsSummary: 'long e and long a vowel teams (ee, ea, ai, ay) with the blends and digraphs you know, plus runes',
  rewardSummary: 'Saltglass Shore sealed',
  nextLevelId: 'w4-l2',
  vowels: ['ee', 'ea', 'ai', 'ay'],
  runeRate: 0.25,
  // S-163: the Harpoon Gun joins. World 4 rules: Storm Flak and Firestorm open; Chain Harpoon opens in World 5.
  defenders: [...W3_LEVEL6.defenders, 'harpoon'],
  lockedSpecs: { harpoon: 'a' },
  realWords: W4_L1_REAL_WORDS,
  runes: W4_L1_RUNES,
  cutscenes: W4_L1_CUTSCENES,
};

// S-164 (Dec 10, 2026, Claude): Saltglass Shore's own waves and health. DRAFT: set on the brief's sketched roads
// (2 Lab seeds; Expert 0.25 after the Studio's Dec 10 Lab fix); Claude sets final health on AI Studio's traced roads at stage 6. Wave 1 comes from the west rift
// only, Wave 2 from the new rift only, then both (each group alternates rifts). Labels are for the Balance Lab.
// Do not change without Claude.
W4_LEVEL1.startCrystals = 580;
W4_LEVEL1.waves = [
  { hp: 1.12, label: 'intro', groups: [
      { type: 'galewraith', count: 5, gap: 2.2, path: 0 },
      { type: 'shellback', count: 2, gap: 3, delay: 4, path: 0 },
      { type: 'reefcrab', count: 1, gap: 1, delay: 9, path: 0 },
  ] },
  { hp: 1.3, label: 'intro', groups: [
      { type: 'galewraith', count: 6, gap: 1.8, path: 1 },
      { type: 'wyvern', count: 2, gap: 2, delay: 3, path: 1 },
      { type: 'reefcrab', count: 2, gap: 2.6, delay: 6, path: 1 },
      { type: 'gullswarm', count: 3, gap: 0.6, delay: 11, path: 1 },
  ] },
  { hp: 1.5, label: 'normal', groups: [
      { type: 'reefcrab', count: 4, gap: 2.4, path: 'both' },
      { type: 'stormhawk', count: 3, gap: 1, delay: 3, path: 'both' },
      { type: 'galewraith', count: 6, gap: 1.5, delay: 5, path: 'both' },
      { type: 'gullswarm', count: 5, gap: 0.5, delay: 10, path: 'both' },
  ] },
  { hp: 1.74, label: 'test', groups: [
      { type: 'reefcrab', count: 5, gap: 2.2, path: 'both' },
      { type: 'shellback', count: 3, gap: 2.4, delay: 3, path: 'both' },
      { type: 'wyvern', count: 2, gap: 1.8, delay: 6, path: 'both' },
      { type: 'gullswarm', count: 6, gap: 0.5, delay: 9, path: 'both' },
      { type: 'rimehound', count: 5, gap: 0.7, delay: 13, path: 'both' },
  ] },
  { hp: 2, label: 'normal', groups: [
      { type: 'reefcrab', count: 6, gap: 2, path: 'both' },
      { type: 'icegargoyle', count: 2, gap: 2.2, delay: 3, path: 'both' },
      { type: 'galewraith', count: 8, gap: 1.3, delay: 5, path: 'both' },
      { type: 'gullswarm', count: 8, gap: 0.45, delay: 9, path: 'both' },
      { type: 'cragtroll', count: 3, gap: 2.5, delay: 12, path: 'both' },
  ] },
  { hp: 2.28, label: 'spike', groups: [
      { type: 'reefcrab', count: 7, gap: 1.8, path: 'both' },
      { type: 'shellback', count: 4, gap: 2.2, delay: 3, path: 'both' },
      { type: 'wyvern', count: 4, gap: 1.5, delay: 6, path: 'both' },
      { type: 'gullswarm', count: 10, gap: 0.4, delay: 9, path: 'both' },
      { type: 'rimehound', count: 8, gap: 0.55, delay: 13, path: 'both' },
  ] },
  { hp: 2.55, label: 'spike', groups: [
      { type: 'reefcrab', count: 8, gap: 1.6, path: 'both' },
      { type: 'icegargoyle', count: 3, gap: 2, delay: 3, path: 'both' },
      { type: 'galewraith', count: 10, gap: 1.1, delay: 5, path: 'both' },
      { type: 'shellback', count: 5, gap: 2, delay: 8, path: 'both' },
      { type: 'gullswarm', count: 12, gap: 0.35, delay: 14, path: 'both' },
  ] },
];
W4_LEVEL1.wavesByDifficulty = undefined;
W4_LEVEL1.countScale = undefined;
W4_LEVEL1.balance = { easy: 0.11, normal: 0.245, hard: 0.285, expert: 0.265 };

// ---------------------------------------------------------------------------
// World 4 · Level 2: The Mirror Shoals (vowel teams igh, oa, ow, ou)
// Word list by Claude (S-166). Do not change a word, rune or choice without Claude.
// Until the World sitting it borrows Saltglass Shore's map, towers, waves and health (stand-in, like S-159).
// ---------------------------------------------------------------------------
// Written by tools/studio-tests/w4l2_list.py --ts. Copy exactly; do not retype, reorder or fix any row.
export const W4_L2_REAL_WORDS: WordEntry[] = [
  { w: 'right', kind: 'real', pattern: 'igh', tiles: ['r', 'igh', 't'], targetTileIdx: 1, options: ['rit', 'rote'], es: 'correcto o derecha', vowelSound: 'i_e' },
  { w: 'high', kind: 'real', pattern: 'igh', tiles: ['h', 'igh'], targetTileIdx: 1, options: ['hit', 'hay'], es: 'alto', vowelSound: 'i_e' },
  { w: 'might', kind: 'real', pattern: 'igh', tiles: ['m', 'igh', 't'], targetTileIdx: 1, options: ['mit', 'moat'], es: 'podría o fuerza', vowelSound: 'i_e' },
  { w: 'night', kind: 'real', pattern: 'igh', tiles: ['n', 'igh', 't'], targetTileIdx: 1, options: ['nit', 'note'], es: 'noche', vowelSound: 'i_e' },
  { w: 'light', kind: 'real', pattern: 'igh', tiles: ['l', 'igh', 't'], targetTileIdx: 1, options: ['lit', 'late'], es: 'luz', vowelSound: 'i_e' },
  { w: 'fight', kind: 'real', pattern: 'igh', tiles: ['f', 'igh', 't'], targetTileIdx: 1, options: ['fit', 'fate'], es: 'pelear o pelea', vowelSound: 'i_e' },
  { w: 'flight', kind: 'real', pattern: 'igh', tiles: ['fl', 'igh', 't'], targetTileIdx: 1, options: ['flit', 'flute'], es: 'vuelo', vowelSound: 'i_e' },
  { w: 'bright', kind: 'real', pattern: 'igh', tiles: ['br', 'igh', 't'], targetTileIdx: 1, options: ['vright', 'broat'], es: 'brillante', vowelSound: 'i_e' },
  { w: 'tight', kind: 'real', pattern: 'igh', tiles: ['t', 'igh', 't'], targetTileIdx: 1, options: ['tat', 'tote'], es: 'apretado', vowelSound: 'i_e' },
  { w: 'sight', kind: 'real', pattern: 'igh', tiles: ['s', 'igh', 't'], targetTileIdx: 1, options: ['sit', 'soat'], es: 'vista', vowelSound: 'i_e' },
  { w: 'slight', kind: 'real', pattern: 'igh', tiles: ['sl', 'igh', 't'], targetTileIdx: 1, options: ['slit', 'slate'], es: 'leve o pequeño', vowelSound: 'i_e' },
  { w: 'sigh', kind: 'real', pattern: 'igh', tiles: ['s', 'igh'], targetTileIdx: 1, options: ['sib', 'say'], es: 'suspiro o suspirar', vowelSound: 'i_e' },
  { w: 'fright', kind: 'real', pattern: 'igh', tiles: ['fr', 'igh', 't'], targetTileIdx: 1, options: ['frit', 'frote'], es: 'susto', vowelSound: 'i_e' },
  { w: 'road', kind: 'real', pattern: 'oa', tiles: ['r', 'oa', 'd'], targetTileIdx: 1, options: ['rod', 'raid'], es: 'camino o carretera', vowelSound: 'o_e' },
  { w: 'goal', kind: 'real', pattern: 'oa', tiles: ['g', 'oa', 'l'], targetTileIdx: 1, options: ['gol', 'gale'], es: 'meta u objetivo', cognate: true, vowelSound: 'o_e' },
  { w: 'coach', kind: 'real', pattern: 'oa', tiles: ['c', 'oa', 'ch'], targetTileIdx: 1, options: ['coash', 'ceech'], es: 'entrenador', vowelSound: 'o_e' },
  { w: 'coast', kind: 'real', pattern: 'oa', tiles: ['c', 'oa', 'st'], targetTileIdx: 1, options: ['cost', 'cast'], es: 'costa', cognate: true, vowelSound: 'o_e' },
  { w: 'boat', kind: 'real', pattern: 'oa', tiles: ['b', 'oa', 't'], targetTileIdx: 1, options: ['voat', 'beet'], es: 'barco o bote', vowelSound: 'o_e' },
  { w: 'load', kind: 'real', pattern: 'oa', tiles: ['l', 'oa', 'd'], targetTileIdx: 1, options: ['lod', 'laid'], es: 'carga o cargar', vowelSound: 'o_e' },
  { w: 'coal', kind: 'real', pattern: 'oa', tiles: ['c', 'oa', 'l'], targetTileIdx: 1, options: ['col', 'kale'], es: 'carbón', vowelSound: 'o_e' },
  { w: 'coat', kind: 'real', pattern: 'oa', tiles: ['c', 'oa', 't'], targetTileIdx: 1, options: ['cot', 'cat'], es: 'abrigo', vowelSound: 'o_e' },
  { w: 'throat', kind: 'real', pattern: 'oa', tiles: ['thr', 'oa', 't'], targetTileIdx: 1, options: ['throt', 'threat'], es: 'garganta', vowelSound: 'o_e' },
  { w: 'oak', kind: 'real', pattern: 'oa', tiles: ['oa', 'k'], targetTileIdx: 0, options: ['ock', 'ache'], es: 'roble', vowelSound: 'o_e' },
  { w: 'soap', kind: 'real', pattern: 'oa', tiles: ['s', 'oa', 'p'], targetTileIdx: 1, options: ['sop', 'sap'], es: 'jabón', vowelSound: 'o_e' },
  { w: 'goat', kind: 'real', pattern: 'oa', tiles: ['g', 'oa', 't'], targetTileIdx: 1, options: ['got', 'gate'], es: 'cabra', vowelSound: 'o_e' },
  { w: 'toast', kind: 'real', pattern: 'oa', tiles: ['t', 'oa', 'st'], targetTileIdx: 1, options: ['tost', 'taste'], es: 'pan tostado', vowelSound: 'o_e' },
  { w: 'float', kind: 'real', pattern: 'oa', tiles: ['fl', 'oa', 't'], targetTileIdx: 1, options: ['flot', 'flat'], es: 'flotar', vowelSound: 'o_e' },
  { w: 'roast', kind: 'real', pattern: 'oa', tiles: ['r', 'oa', 'st'], targetTileIdx: 1, options: ['rost', 'rust'], es: 'asar', vowelSound: 'o_e' },
  { w: 'show', kind: 'real', pattern: 'ow', tiles: ['sh', 'ow'], targetTileIdx: 1, options: ['chow', 'shai'], es: 'mostrar o espectáculo', vowelSound: 'o_e' },
  { w: 'low', kind: 'real', pattern: 'ow', tiles: ['l', 'ow'], targetTileIdx: 1, options: ['lou', 'lee'], es: 'bajo', vowelSound: 'o_e' },
  { w: 'grow', kind: 'real', pattern: 'ow', tiles: ['gr', 'ow'], targetTileIdx: 1, options: ['grou', 'gree'], es: 'crecer', vowelSound: 'o_e' },
  { w: 'slow', kind: 'real', pattern: 'ow', tiles: ['sl', 'ow'], targetTileIdx: 1, options: ['slou', 'slay'], es: 'lento', vowelSound: 'o_e' },
  { w: 'throw', kind: 'real', pattern: 'ow', tiles: ['thr', 'ow'], targetTileIdx: 1, options: ['thray', 'three'], es: 'lanzar', vowelSound: 'o_e' },
  { w: 'snow', kind: 'real', pattern: 'ow', tiles: ['sn', 'ow'], targetTileIdx: 1, options: ['snou', 'snee'], es: 'nieve', vowelSound: 'o_e' },
  { w: 'bowl', kind: 'real', pattern: 'ow', tiles: ['b', 'ow', 'l'], targetTileIdx: 1, options: ['vowl', 'bail'], es: 'tazón', vowelSound: 'o_e' },
  { w: 'own', kind: 'real', pattern: 'ow', tiles: ['ow', 'n'], targetTileIdx: 0, options: ['oun', 'in'], es: 'propio', vowelSound: 'o_e' },
  { w: 'how', kind: 'real', pattern: 'ow', tiles: ['h', 'ow'], targetTileIdx: 1, options: ['hoa', 'hay'], es: 'cómo', vowelSound: 'ow_cow' },
  { w: 'now', kind: 'real', pattern: 'ow', tiles: ['n', 'ow'], targetTileIdx: 1, options: ['noa', 'nay'], es: 'ahora', vowelSound: 'ow_cow' },
  { w: 'down', kind: 'real', pattern: 'ow', tiles: ['d', 'ow', 'n'], targetTileIdx: 1, options: ['doan', 'dean'], es: 'abajo', vowelSound: 'ow_cow' },
  { w: 'town', kind: 'real', pattern: 'ow', tiles: ['t', 'ow', 'n'], targetTileIdx: 1, options: ['tone', 'teen'], es: 'pueblo', vowelSound: 'ow_cow' },
  { w: 'brown', kind: 'real', pattern: 'ow', tiles: ['br', 'ow', 'n'], targetTileIdx: 1, options: ['vrown', 'breen'], es: 'café o marrón', vowelSound: 'ow_cow' },
  { w: 'crown', kind: 'real', pattern: 'ow', tiles: ['cr', 'ow', 'n'], targetTileIdx: 1, options: ['crone', 'crane'], es: 'corona', vowelSound: 'ow_cow' },
  { w: 'crowd', kind: 'real', pattern: 'ow', tiles: ['cr', 'ow', 'd'], targetTileIdx: 1, options: ['crode', 'creed'], es: 'multitud', vowelSound: 'ow_cow' },
  { w: 'out', kind: 'real', pattern: 'ou', tiles: ['ou', 't'], targetTileIdx: 0, options: ['oat', 'eat'], es: 'afuera', vowelSound: 'ow_cow' },
  { w: 'house', kind: 'real', pattern: 'ou', tiles: ['h', 'ou', 'se'], targetTileIdx: 1, options: ['hoas', 'hiss'], es: 'casa', vowelSound: 'ow_cow' },
  { w: 'found', kind: 'real', pattern: 'ou', tiles: ['f', 'ou', 'nd'], targetTileIdx: 1, options: ['fond', 'fund'], es: 'encontró', vowelSound: 'ow_cow' },
  { w: 'south', kind: 'real', pattern: 'ou', tiles: ['s', 'ou', 'th'], targetTileIdx: 1, options: ['soath', 'seeth'], es: 'sur', vowelSound: 'ow_cow' },
  { w: 'ground', kind: 'real', pattern: 'ou', tiles: ['gr', 'ou', 'nd'], targetTileIdx: 1, options: ['grond', 'grand'], es: 'suelo', vowelSound: 'ow_cow' },
  { w: 'sound', kind: 'real', pattern: 'ou', tiles: ['s', 'ou', 'nd'], targetTileIdx: 1, options: ['sond', 'sand'], es: 'sonido', vowelSound: 'ow_cow' },
  { w: 'round', kind: 'real', pattern: 'ou', tiles: ['r', 'ou', 'nd'], targetTileIdx: 1, options: ['rond', 'rand'], es: 'redondo', vowelSound: 'ow_cow' },
  { w: 'mouth', kind: 'real', pattern: 'ou', tiles: ['m', 'ou', 'th'], targetTileIdx: 1, options: ['moath', 'math'], es: 'boca', vowelSound: 'ow_cow' },
  { w: 'proud', kind: 'real', pattern: 'ou', tiles: ['pr', 'ou', 'd'], targetTileIdx: 1, options: ['prode', 'prod'], es: 'orgulloso', vowelSound: 'ow_cow' },
  { w: 'count', kind: 'real', pattern: 'ou', tiles: ['c', 'ou', 'n', 't'], targetTileIdx: 1, options: ['coant', 'cant'], es: 'contar', vowelSound: 'ow_cow' },
  { w: 'loud', kind: 'real', pattern: 'ou', tiles: ['l', 'ou', 'd'], targetTileIdx: 1, options: ['lode', 'lid'], es: 'fuerte (sonido)', vowelSound: 'ow_cow' },
  { w: 'cloud', kind: 'real', pattern: 'ou', tiles: ['cl', 'ou', 'd'], targetTileIdx: 1, options: ['clode', 'clad'], es: 'nube', vowelSound: 'ow_cow' },
  { w: 'mouse', kind: 'real', pattern: 'ou', tiles: ['m', 'ou', 'se'], targetTileIdx: 1, options: ['moas', 'mass'], es: 'ratón', vowelSound: 'ow_cow' },
  { w: 'shout', kind: 'real', pattern: 'ou', tiles: ['sh', 'ou', 't'], targetTileIdx: 1, options: ['chout', 'sheet'], es: 'gritar', vowelSound: 'ow_cow' },
  { w: 'scout', kind: 'real', pattern: 'ou', tiles: ['sc', 'ou', 't'], targetTileIdx: 1, options: ['scoat', 'skate'], es: 'explorador', vowelSound: 'ow_cow' },
  { w: 'sprout', kind: 'real', pattern: 'ou', tiles: ['spr', 'ou', 't'], targetTileIdx: 1, options: ['sproat', 'sprite'], es: 'brote', vowelSound: 'ow_cow' },
];

export const W4_L2_RUNES: WordEntry[] = [
  { w: 'clight', kind: 'rune', pattern: 'igh', tiles: ['cl', 'igh', 't'], targetTileIdx: 1, options: ['clet', 'clot'], azureRef: 'clight', vowelSound: 'i_e' },
  { w: 'jight', kind: 'rune', pattern: 'igh', tiles: ['j', 'igh', 't'], targetTileIdx: 1, options: ['jit', 'jot'], azureRef: 'jight', vowelSound: 'i_e' },
  { w: 'thight', kind: 'rune', pattern: 'igh', tiles: ['th', 'igh', 't'], targetTileIdx: 1, options: ['thet', 'thut'], azureRef: 'thight', vowelSound: 'i_e' },
  { w: 'chight', kind: 'rune', pattern: 'igh', tiles: ['ch', 'igh', 't'], targetTileIdx: 1, options: ['chit', 'chat'], azureRef: 'chight', vowelSound: 'i_e' },
  { w: 'gright', kind: 'rune', pattern: 'igh', tiles: ['gr', 'igh', 't'], targetTileIdx: 1, options: ['grit', 'grat'], azureRef: 'gright', vowelSound: 'i_e' },
  { w: 'glight', kind: 'rune', pattern: 'igh', tiles: ['gl', 'igh', 't'], targetTileIdx: 1, options: ['glit', 'glat'], azureRef: 'glight', vowelSound: 'i_e' },
  { w: 'cligh', kind: 'rune', pattern: 'igh', tiles: ['cl', 'igh'], targetTileIdx: 1, options: ['clee', 'clay'], azureRef: 'cligh', vowelSound: 'i_e' },
  { w: 'smigh', kind: 'rune', pattern: 'igh', tiles: ['sm', 'igh'], targetTileIdx: 1, options: ['smee', 'smay'], azureRef: 'smigh', vowelSound: 'i_e' },
  { w: 'thoach', kind: 'rune', pattern: 'oa', tiles: ['th', 'oa', 'ch'], targetTileIdx: 1, options: ['thotch', 'thatch'], azureRef: 'thoach', vowelSound: 'o_e' },
  { w: 'smoan', kind: 'rune', pattern: 'oa', tiles: ['sm', 'oa', 'n'], targetTileIdx: 1, options: ['smon', 'sman'], azureRef: 'smoan', vowelSound: 'o_e' },
  { w: 'noaf', kind: 'rune', pattern: 'oa', tiles: ['n', 'oa', 'f'], targetTileIdx: 1, options: ['nof', 'naf'], azureRef: 'noaf', vowelSound: 'o_e' },
  { w: 'droach', kind: 'rune', pattern: 'oa', tiles: ['dr', 'oa', 'ch'], targetTileIdx: 1, options: ['drotch', 'dratch'], azureRef: 'droach', vowelSound: 'o_e' },
  { w: 'smoal', kind: 'rune', pattern: 'oa', tiles: ['sm', 'oa', 'l'], targetTileIdx: 1, options: ['smol', 'smal'], azureRef: 'smoal', vowelSound: 'o_e' },
  { w: 'troat', kind: 'rune', pattern: 'oa', tiles: ['tr', 'oa', 't'], targetTileIdx: 1, options: ['trot', 'trat'], azureRef: 'troat', vowelSound: 'o_e' },
  { w: 'snoad', kind: 'rune', pattern: 'oa', tiles: ['sn', 'oa', 'd'], targetTileIdx: 1, options: ['snod', 'snad'], azureRef: 'snoad', vowelSound: 'o_e' },
  { w: 'bround', kind: 'rune', pattern: 'ou', tiles: ['br', 'ou', 'nd'], targetTileIdx: 1, options: ['brond', 'brand'], azureRef: 'bround', vowelSound: 'ow_cow' },
  { w: 'houn', kind: 'rune', pattern: 'ou', tiles: ['h', 'ou', 'n'], targetTileIdx: 1, options: ['hon', 'han'], azureRef: 'howne', vowelSound: 'ow_cow' },
  { w: 'snoun', kind: 'rune', pattern: 'ou', tiles: ['sn', 'ou', 'n'], targetTileIdx: 1, options: ['snon', 'snan'], azureRef: 'snoun', vowelSound: 'ow_cow' },
  { w: 'clouch', kind: 'rune', pattern: 'ou', tiles: ['cl', 'ou', 'ch'], targetTileIdx: 1, options: ['cloach', 'clatch'], azureRef: 'clouch', vowelSound: 'ow_cow' },
  { w: 'stoud', kind: 'rune', pattern: 'ou', tiles: ['st', 'ou', 'd'], targetTileIdx: 1, options: ['stod', 'stad'], azureRef: 'stoud', vowelSound: 'ow_cow' },
  { w: 'flound', kind: 'rune', pattern: 'ou', tiles: ['fl', 'ou', 'nd'], targetTileIdx: 1, options: ['flond', 'fland'], azureRef: 'flound', vowelSound: 'ow_cow' },
  { w: 'loun', kind: 'rune', pattern: 'ou', tiles: ['l', 'ou', 'n'], targetTileIdx: 1, options: ['lon', 'lan'], azureRef: 'loun', vowelSound: 'ow_cow' },
];

export const W4_L2_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'The Mirror Shoals',
    subtitle: 'World 4 · Level 2 Opening',
    beats: [
      {
        id: 'w4-l02-open-v1-1',
        image: '/src/assets/images/cutscene_w4_l2_opening_r1_1798653205756.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The Mirror Shoals. Read every long i, long o and ow team to hold the tide tower.',
        ],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'The Mirror Shoals Sealed',
    subtitle: 'World 4 · Level 2 Victory',
    beats: [
      {
        id: 'w4-l02-vic-v1-1',
        image: '/src/assets/images/cutscene_w4_l2_victory_r1_1798653148509.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The Mirror Shoals are sealed. The tide is turning.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Shoals Fell',
    subtitle: 'World 4 · Level 2 Defeat',
    beats: [
      {
        id: 'w4-l02-def-v1-1',
        image: '/src/assets/images/cutscene_w4_defeat_r1_1798653578229.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the shoals. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

export const W4_LEVEL2: LevelConfig = {
  ...W4_LEVEL1,
  id: 'w4-l2',
  num: 2,
  name: 'The Mirror Shoals',
  // S-168: The Mirror Shoals map, two traced roads sharing the top pool junction and the tail from the bottom of the pool to the tide tower.
  backdropImage: '/src/assets/images/map_w4_l2_stormy_1797355868316.jpg',
  pathUv: [
    [0.048, 0.495],
    [0.078, 0.412],
    [0.105, 0.342],
    [0.152, 0.292],
    [0.200, 0.242],
    [0.249, 0.291],
    [0.298, 0.340],
    [0.270, 0.400],
    [0.242, 0.460],
    [0.281, 0.500],
    [0.320, 0.540],
    [0.370, 0.450],
    [0.420, 0.360],
    [0.460, 0.381],
    [0.500, 0.402],
    [0.460, 0.472],
    [0.420, 0.542],
    [0.420, 0.622],
    [0.420, 0.704],
    [0.458, 0.786],
    [0.493, 0.800],
    [0.528, 0.814],
    [0.564, 0.827],
    [0.600, 0.840],
    [0.662, 0.822],
    [0.722, 0.805],
  ],
  extraPathsUv: [
    [
      [0.954, 0.496],
      [0.924, 0.410],
      [0.898, 0.340],
      [0.850, 0.290],
      [0.800, 0.242],
      [0.750, 0.290],
      [0.702, 0.340],
      [0.730, 0.400],
      [0.758, 0.460],
      [0.720, 0.500],
      [0.680, 0.540],
      [0.630, 0.450],
      [0.580, 0.360],
      [0.540, 0.381],
      [0.500, 0.402],
      [0.540, 0.472],
      [0.580, 0.542],
      [0.580, 0.622],
      [0.580, 0.702],
      [0.556, 0.755],
      [0.528, 0.814],
      [0.564, 0.827],
      [0.600, 0.840],
      [0.662, 0.822],
      [0.722, 0.805],
    ],
  ],
  riftUv: [0.048, 0.495],
  extraRiftsUv: [[0.954, 0.496]],
  campUv: [0.722, 0.805],
  wardenUv: [0.612, 0.908],
  riverUv: [],
  noBuildPolys: [
    // Cliff and sea cave framing the west rift
    { points: [[0.0, 0.080], [0.058, 0.145], [0.082, 0.210], [0.092, 0.325], [0.072, 0.365], [0.106, 0.435], [0.118, 0.550], [0.048, 0.710], [0.0, 0.730]], label: 'West cliff and sea cave' },
    // Reef rocks in the north-east shallows
    { points: [[0.852, 0.132], [0.954, 0.095], [1.0, 0.130], [1.0, 0.275], [0.958, 0.285], [0.905, 0.220], [0.854, 0.175]], label: 'North-east reef rocks' },
    // East rift and surrounding reef rocks
    { points: [[0.922, 0.398], [1.0, 0.385], [1.0, 0.730], [0.915, 0.725], [0.875, 0.670], [0.910, 0.575], [0.830, 0.535], [0.862, 0.460], [0.908, 0.440]], label: 'East rift and reef rocks' },
    // Tide-gauge tower and round rock
    { points: [[0.700, 0.635], [0.742, 0.635], [0.750, 0.755], [0.798, 0.818], [0.798, 0.895], [0.755, 0.958], [0.695, 0.958], [0.656, 0.900], [0.656, 0.830], [0.688, 0.760]], label: 'Tide tower and round rock' },
  ],
  headline: 'Hold the Mirror Shoals',
  description:
    'Glassy shallows at low tide, where still pools shine like mirrors. Hold the old tide tower while you read long i, long o and ow teams: igh, oa, ow and ou.',
  wordsSummary: 'vowel teams igh, oa, ow (two sounds) and ou, with the blends and digraphs you know, plus runes',
  rewardSummary: 'The Mirror Shoals sealed',
  nextLevelId: 'w4-l3',
  vowels: ['igh', 'oa', 'ow', 'ou'],
  runeRate: 0.28,
  // S-169: the Laser Turret joins. Chain Harpoon and Twin Laser open in World 5.
  defenders: [...W4_LEVEL1.defenders, 'laser'],
  lockedSpecs: { harpoon: 'a', laser: 'a' },
  realWords: W4_L2_REAL_WORDS,
  runes: W4_L2_RUNES,
  cutscenes: W4_L2_CUTSCENES,
};

// S-170 (Dec 11, 2026, Claude): The Mirror Shoals' own waves and health. DRAFT: set on the brief's sketched roads
// (2 Lab seeds), between the robot and the Test Plans; Claude sets final health on AI Studio's traced roads at stage 6.
// Both rifts from Wave 1 (Mr. Scott, Dec 11): every group alternates rifts. New creatures come alone first (a Mirror
// Crab at the end of Wave 1, a Deep Lurker at the end of Wave 2). Labels are for the Balance Lab.
// Do not change without Claude.
W4_LEVEL2.startCrystals = 580;
W4_LEVEL2.waves = [
  { hp: 1.12, label: 'intro', groups: [
      { type: 'reefcrab', count: 4, gap: 2.4, path: 'both' },
      { type: 'gullswarm', count: 4, gap: 0.6, delay: 4, path: 'both' },
      { type: 'mirrorcrab', count: 1, gap: 1, delay: 9, path: 'both' },
  ] },
  { hp: 1.3, label: 'intro', groups: [
      { type: 'reefcrab', count: 4, gap: 2.2, path: 'both' },
      { type: 'mirrorcrab', count: 3, gap: 2.4, delay: 3, path: 'both' },
      { type: 'galewraith', count: 5, gap: 1.8, delay: 6, path: 'both' },
      { type: 'deeplurker', count: 1, gap: 1, delay: 11, path: 'both' },
  ] },
  { hp: 1.5, label: 'normal', groups: [
      { type: 'mirrorcrab', count: 5, gap: 2.2, path: 'both' },
      { type: 'gullswarm', count: 8, gap: 0.5, delay: 3, path: 'both' },
      { type: 'shellback', count: 3, gap: 2.4, delay: 6, path: 'both' },
      { type: 'deeplurker', count: 1, gap: 1, delay: 10, path: 'both' },
  ] },
  { hp: 1.74, label: 'test', groups: [
      { type: 'mirrorcrab', count: 6, gap: 2, path: 'both' },
      { type: 'reefcrab', count: 4, gap: 2, delay: 3, path: 'both' },
      { type: 'wyvern', count: 4, gap: 1.8, delay: 6, path: 'both' },
      { type: 'deeplurker', count: 2, gap: 4, delay: 10, path: 'both' },
      { type: 'rimehound', count: 4, gap: 0.6, delay: 12, path: 'both' },
  ] },
  { hp: 2, label: 'normal', groups: [
      { type: 'mirrorcrab', count: 7, gap: 1.8, path: 'both' },
      { type: 'gullswarm', count: 10, gap: 0.45, delay: 3, path: 'both' },
      { type: 'reefcrab', count: 4, gap: 1.8, delay: 6, path: 'both' },
      { type: 'deeplurker', count: 2, gap: 4, delay: 10, path: 'both' },
      { type: 'rimehound', count: 6, gap: 0.6, delay: 14, path: 'both' },
      { type: 'cragtroll', count: 4, gap: 2.2, delay: 8, path: 'both' },
  ] },
  { hp: 2.28, label: 'spike', groups: [
      { type: 'mirrorcrab', count: 8, gap: 1.6, path: 'both' },
      { type: 'icegargoyle', count: 4, gap: 2, delay: 3, path: 'both' },
      { type: 'reefcrab', count: 5, gap: 1.7, delay: 6, path: 'both' },
      { type: 'deeplurker', count: 3, gap: 3.5, delay: 10, path: 'both' },
      { type: 'cragtroll', count: 3, gap: 2.4, delay: 12, path: 'both' },
  ] },
  { hp: 2.55, label: 'spike', groups: [
      { type: 'mirrorcrab', count: 9, gap: 1.5, path: 'both' },
      { type: 'gullswarm', count: 12, gap: 0.4, delay: 3, path: 'both' },
      { type: 'reefcrab', count: 5, gap: 1.6, delay: 6, path: 'both' },
      { type: 'deeplurker', count: 4, gap: 3, delay: 14, path: 'both' },
      { type: 'cragtroll', count: 5, gap: 2, delay: 9, path: 'both' },
  ] },
];
W4_LEVEL2.wavesByDifficulty = undefined;
W4_LEVEL2.countScale = undefined;
W4_LEVEL2.balance = { easy: 0.22, normal: 0.33, hard: 0.285, expert: 0.29 }; // S-171 (Claude, Dec 11); S-193 (Dec 13): Easy 0.25 to 0.22 from Mr. Scott's play.

// ---------------------------------------------------------------------------
// World 4 · Level 3: Siren Reef (vowel teams oi, oy, aw, au; silent k and w taught with no lock)
// Word list by Claude (S-175). Do not change a word, rune or choice without Claude.
// Until the World sitting it borrows The Mirror Shoals' map, towers, waves and health (stand-in, like S-166).
// ---------------------------------------------------------------------------
// Written by tools/studio-tests/w4l3_list.py --ts. Copy exactly; do not retype, reorder or fix any row.
export const W4_L3_REAL_WORDS: WordEntry[] = [
  { w: 'point', kind: 'real', pattern: 'oi', tiles: ['p', 'oi', 'n', 't'], targetTileIdx: 1, options: ['pont', 'paint'], es: 'punto o señalar', vowelSound: 'oi' },
  { w: 'oil', kind: 'real', pattern: 'oi', tiles: ['oi', 'l'], targetTileIdx: 0, options: ['ole', 'eel'], es: 'aceite', vowelSound: 'oi' },
  { w: 'choice', kind: 'real', pattern: 'oi', tiles: ['ch', 'oi', 'ce'], targetTileIdx: 1, options: ['shoice', 'cheece'], es: 'elección', vowelSound: 'oi' },
  { w: 'voice', kind: 'real', pattern: 'oi', tiles: ['v', 'oi', 'ce'], targetTileIdx: 1, options: ['vose', 'vice'], es: 'voz', vowelSound: 'oi' },
  { w: 'join', kind: 'real', pattern: 'oi', tiles: ['j', 'oi', 'n'], targetTileIdx: 1, options: ['jone', 'jean'], es: 'unirse', vowelSound: 'oi' },
  { w: 'joint', kind: 'real', pattern: 'oi', tiles: ['j', 'oi', 'n', 't'], targetTileIdx: 1, options: ['jont', 'jaint'], es: 'articulación o unión', vowelSound: 'oi' },
  { w: 'noise', kind: 'real', pattern: 'oi', tiles: ['n', 'oi', 'se'], targetTileIdx: 1, options: ['nose', 'niece'], es: 'ruido', vowelSound: 'oi' },
  { w: 'soil', kind: 'real', pattern: 'oi', tiles: ['s', 'oi', 'l'], targetTileIdx: 1, options: ['sole', 'seal'], es: 'tierra o suelo', vowelSound: 'oi' },
  { w: 'coin', kind: 'real', pattern: 'oi', tiles: ['c', 'oi', 'n'], targetTileIdx: 1, options: ['cone', 'keen'], es: 'moneda', vowelSound: 'oi' },
  { w: 'boil', kind: 'real', pattern: 'oi', tiles: ['b', 'oi', 'l'], targetTileIdx: 1, options: ['voil', 'bail'], es: 'hervir', vowelSound: 'oi' },
  { w: 'spoil', kind: 'real', pattern: 'oi', tiles: ['sp', 'oi', 'l'], targetTileIdx: 1, options: ['spole', 'spail'], es: 'echar a perder', vowelSound: 'oi' },
  { w: 'foil', kind: 'real', pattern: 'oi', tiles: ['f', 'oi', 'l'], targetTileIdx: 1, options: ['foal', 'feel'], es: 'papel de aluminio o frustrar', vowelSound: 'oi' },
  { w: 'coil', kind: 'real', pattern: 'oi', tiles: ['c', 'oi', 'l'], targetTileIdx: 1, options: ['coal', 'keel'], es: 'espiral o enrollar', vowelSound: 'oi' },
  { w: 'hoist', kind: 'real', pattern: 'oi', tiles: ['h', 'oi', 'st'], targetTileIdx: 1, options: ['host', 'heist'], es: 'izar o levantar', vowelSound: 'oi' },
  { w: 'boy', kind: 'real', pattern: 'oy', tiles: ['b', 'oy'], targetTileIdx: 1, options: ['voy', 'bee'], es: 'niño o chico', vowelSound: 'oi' },
  { w: 'joy', kind: 'real', pattern: 'oy', tiles: ['j', 'oy'], targetTileIdx: 1, options: ['joe', 'jay'], es: 'alegría', vowelSound: 'oi' },
  { w: 'toy', kind: 'real', pattern: 'oy', tiles: ['t', 'oy'], targetTileIdx: 1, options: ['toe', 'tea'], es: 'juguete', vowelSound: 'oi' },
  { w: 'soy', kind: 'real', pattern: 'oy', tiles: ['s', 'oy'], targetTileIdx: 1, options: ['soe', 'see'], es: 'soya', vowelSound: 'oi' },
  { w: 'ploy', kind: 'real', pattern: 'oy', tiles: ['pl', 'oy'], targetTileIdx: 1, options: ['ploe', 'play'], es: 'truco', vowelSound: 'oi' },
  { w: 'coy', kind: 'real', pattern: 'oy', tiles: ['c', 'oy'], targetTileIdx: 1, options: ['coe', 'key'], es: 'tímido', vowelSound: 'oi' },
  { w: 'law', kind: 'real', pattern: 'aw', tiles: ['l', 'aw'], targetTileIdx: 1, options: ['lou', 'lay'], es: 'ley', vowelSound: 'aw' },
  { w: 'saw', kind: 'real', pattern: 'aw', tiles: ['s', 'aw'], targetTileIdx: 1, options: ['sou', 'say'], es: 'vio o sierra', vowelSound: 'aw' },
  { w: 'draw', kind: 'real', pattern: 'aw', tiles: ['dr', 'aw'], targetTileIdx: 1, options: ['drou', 'dray'], es: 'dibujar', vowelSound: 'aw' },
  { w: 'raw', kind: 'real', pattern: 'aw', tiles: ['r', 'aw'], targetTileIdx: 1, options: ['rou', 'ray'], es: 'crudo', vowelSound: 'aw' },
  { w: 'dawn', kind: 'real', pattern: 'aw', tiles: ['d', 'aw', 'n'], targetTileIdx: 1, options: ['down', 'dean'], es: 'amanecer', vowelSound: 'aw' },
  { w: 'straw', kind: 'real', pattern: 'aw', tiles: ['str', 'aw'], targetTileIdx: 1, options: ['strou', 'stray'], es: 'paja o popote', vowelSound: 'aw' },
  { w: 'jaw', kind: 'real', pattern: 'aw', tiles: ['j', 'aw'], targetTileIdx: 1, options: ['jou', 'jay'], es: 'mandíbula', vowelSound: 'aw' },
  { w: 'lawn', kind: 'real', pattern: 'aw', tiles: ['l', 'aw', 'n'], targetTileIdx: 1, options: ['lain', 'lean'], es: 'césped', vowelSound: 'aw' },
  { w: 'hawk', kind: 'real', pattern: 'aw', tiles: ['h', 'aw', 'k'], targetTileIdx: 1, options: ['houk', 'hake'], es: 'halcón', vowelSound: 'aw' },
  { w: 'crawl', kind: 'real', pattern: 'aw', tiles: ['cr', 'aw', 'l'], targetTileIdx: 1, options: ['croul', 'creel'], es: 'gatear o arrastrarse', vowelSound: 'aw' },
  { w: 'claw', kind: 'real', pattern: 'aw', tiles: ['cl', 'aw'], targetTileIdx: 1, options: ['clou', 'clay'], es: 'garra', vowelSound: 'aw' },
  { w: 'paw', kind: 'real', pattern: 'aw', tiles: ['p', 'aw'], targetTileIdx: 1, options: ['pou', 'pay'], es: 'pata', vowelSound: 'aw' },
  { w: 'flaw', kind: 'real', pattern: 'aw', tiles: ['fl', 'aw'], targetTileIdx: 1, options: ['flou', 'flay'], es: 'defecto', vowelSound: 'aw' },
  { w: 'yawn', kind: 'real', pattern: 'aw', tiles: ['y', 'aw', 'n'], targetTileIdx: 1, options: ['yane', 'yeen'], es: 'bostezo o bostezar', vowelSound: 'aw' },
  { w: 'drawn', kind: 'real', pattern: 'aw', tiles: ['dr', 'aw', 'n'], targetTileIdx: 1, options: ['droun', 'drain'], es: 'dibujado', vowelSound: 'aw' },
  { w: 'shawl', kind: 'real', pattern: 'aw', tiles: ['sh', 'aw', 'l'], targetTileIdx: 1, options: ['chawl', 'sheel'], es: 'chal', vowelSound: 'aw' },
  { w: 'thaw', kind: 'real', pattern: 'aw', tiles: ['th', 'aw'], targetTileIdx: 1, options: ['thoe', 'thee'], es: 'derretir o deshielo', vowelSound: 'aw' },
  { w: 'cause', kind: 'real', pattern: 'au', tiles: ['c', 'au', 'se'], targetTileIdx: 1, options: ['cows', 'case'], es: 'causa', cognate: true, vowelSound: 'aw' },
  { w: 'launch', kind: 'real', pattern: 'au', tiles: ['l', 'au', 'n', 'ch'], targetTileIdx: 1, options: ['lounch', 'lunch'], es: 'lanzar', vowelSound: 'aw' },
  { w: 'fault', kind: 'real', pattern: 'au', tiles: ['f', 'au', 'lt'], targetTileIdx: 1, options: ['fout', 'felt'], es: 'culpa o falta', cognate: true, vowelSound: 'aw' },
  { w: 'fraud', kind: 'real', pattern: 'au', tiles: ['fr', 'au', 'd'], targetTileIdx: 1, options: ['froud', 'freed'], es: 'fraude', cognate: true, vowelSound: 'aw' },
  { w: 'sauce', kind: 'real', pattern: 'au', tiles: ['s', 'au', 'ce'], targetTileIdx: 1, options: ['souce', 'seece'], es: 'salsa', vowelSound: 'aw' },
  { w: 'pause', kind: 'real', pattern: 'au', tiles: ['p', 'au', 'se'], targetTileIdx: 1, options: ['pows', 'pays'], es: 'pausa', cognate: true, vowelSound: 'aw' },
  { w: 'clause', kind: 'real', pattern: 'au', tiles: ['cl', 'au', 'se'], targetTileIdx: 1, options: ['clows', 'clays'], es: 'cláusula', vowelSound: 'aw' },
  { w: 'vault', kind: 'real', pattern: 'au', tiles: ['v', 'au', 'lt'], targetTileIdx: 1, options: ['bault', 'veelt'], es: 'bóveda', vowelSound: 'aw' },
  { w: 'haul', kind: 'real', pattern: 'au', tiles: ['h', 'au', 'l'], targetTileIdx: 1, options: ['howl', 'hail'], es: 'arrastrar o cargar', vowelSound: 'aw' },
  { w: 'haunt', kind: 'real', pattern: 'au', tiles: ['h', 'au', 'n', 't'], targetTileIdx: 1, options: ['hount', 'hint'], es: 'embrujar o rondar', vowelSound: 'aw' },
  { w: 'taunt', kind: 'real', pattern: 'au', tiles: ['t', 'au', 'n', 't'], targetTileIdx: 1, options: ['tount', 'tent'], es: 'burla o burlarse', vowelSound: 'aw' },
  { w: 'know', kind: 'real', pattern: 'kn_wr', tiles: ['kn', 'ow'], targetTileIdx: 0, options: ['knay', 'knee'], es: 'saber o conocer', vowelSound: 'o_e' },
  { w: 'knot', kind: 'real', pattern: 'kn_wr', tiles: ['kn', 'o', 't'], targetTileIdx: 0, options: ['knat', 'knit'], es: 'nudo' },
  { w: 'knock', kind: 'real', pattern: 'kn_wr', tiles: ['kn', 'o', 'ck'], targetTileIdx: 0, options: ['knack', 'knick'], es: 'tocar (la puerta) o golpe' },
  { w: 'knee', kind: 'real', pattern: 'kn_wr', tiles: ['kn', 'ee'], targetTileIdx: 0, options: ['kni', 'knoa'], es: 'rodilla', vowelSound: 'e_e' },
  { w: 'wrap', kind: 'real', pattern: 'kn_wr', tiles: ['wr', 'a', 'p'], targetTileIdx: 0, options: ['wrip', 'wrop'], es: 'envolver' },
  { w: 'wreck', kind: 'real', pattern: 'kn_wr', tiles: ['wr', 'e', 'ck'], targetTileIdx: 0, options: ['wrick', 'wrock'], es: 'naufragio o destrozar' },
  { w: 'write', kind: 'real', pattern: 'kn_wr', tiles: ['wr', 'i', 't', 'e'], targetTileIdx: 0, options: ['wrote', 'wrate'], es: 'escribir', vowelSound: 'i_e' },
  { w: 'wrong', kind: 'real', pattern: 'kn_wr', tiles: ['wr', 'o', 'ng'], targetTileIdx: 0, options: ['wring', 'wrang'], es: 'incorrecto' },
  { w: 'knight', kind: 'real', pattern: 'kn_wr', tiles: ['kn', 'igh', 't'], targetTileIdx: 0, options: ['knit', 'knote'], es: 'caballero', vowelSound: 'i_e' },
  { w: 'wrist', kind: 'real', pattern: 'kn_wr', tiles: ['wr', 'i', 'st'], targetTileIdx: 0, options: ['wrest', 'wrast'], es: 'muñeca (de la mano)' },
  { w: 'kneel', kind: 'real', pattern: 'kn_wr', tiles: ['kn', 'ee', 'l'], targetTileIdx: 0, options: ['knil', 'knoal'], es: 'arrodillarse', vowelSound: 'e_e' },
];

export const W4_L3_RUNES: WordEntry[] = [
  { w: 'foit', kind: 'rune', pattern: 'oi', tiles: ['f', 'oi', 't'], targetTileIdx: 1, options: ['fote', 'fate'], azureRef: 'foit', vowelSound: 'oi' },
  { w: 'spoit', kind: 'rune', pattern: 'oi', tiles: ['sp', 'oi', 't'], targetTileIdx: 1, options: ['spote', 'spate'], azureRef: 'spoit', vowelSound: 'oi' },
  { w: 'ploin', kind: 'rune', pattern: 'oi', tiles: ['pl', 'oi', 'n'], targetTileIdx: 1, options: ['plone', 'plane'], azureRef: 'ploin', vowelSound: 'oi' },
  { w: 'foid', kind: 'rune', pattern: 'oi', tiles: ['f', 'oi', 'd'], targetTileIdx: 1, options: ['fode', 'fade'], azureRef: 'foid', vowelSound: 'oi' },
  { w: 'zoip', kind: 'rune', pattern: 'oi', tiles: ['z', 'oi', 'p'], targetTileIdx: 1, options: ['zope', 'zape'], azureRef: 'zoip', vowelSound: 'oi' },
  { w: 'smoit', kind: 'rune', pattern: 'oi', tiles: ['sm', 'oi', 't'], targetTileIdx: 1, options: ['smote', 'smate'], azureRef: 'smoit', vowelSound: 'oi' },
  { w: 'smoy', kind: 'rune', pattern: 'oy', tiles: ['sm', 'oy'], targetTileIdx: 1, options: ['smoe', 'smay'], azureRef: 'smoy', vowelSound: 'oi' },
  { w: 'thoy', kind: 'rune', pattern: 'oy', tiles: ['th', 'oy'], targetTileIdx: 1, options: ['thoa', 'thay'], azureRef: 'thoy', vowelSound: 'oi' },
  { w: 'sloy', kind: 'rune', pattern: 'oy', tiles: ['sl', 'oy'], targetTileIdx: 1, options: ['sloe', 'slay'], azureRef: 'sloy', vowelSound: 'oi' },
  { w: 'shoy', kind: 'rune', pattern: 'oy', tiles: ['sh', 'oy'], targetTileIdx: 1, options: ['shoa', 'shay'], azureRef: 'shoy', vowelSound: 'oi' },
  { w: 'droy', kind: 'rune', pattern: 'oy', tiles: ['dr', 'oy'], targetTileIdx: 1, options: ['droe', 'dray'], azureRef: 'droy', vowelSound: 'oi' },
  { w: 'gloy', kind: 'rune', pattern: 'oy', tiles: ['gl', 'oy'], targetTileIdx: 1, options: ['gloe', 'glay'], azureRef: 'gloy', vowelSound: 'oi' },
  { w: 'plawk', kind: 'rune', pattern: 'aw', tiles: ['pl', 'aw', 'k'], targetTileIdx: 1, options: ['plouk', 'plake'], azureRef: 'plawk', vowelSound: 'aw' },
  { w: 'blawl', kind: 'rune', pattern: 'aw', tiles: ['bl', 'aw', 'l'], targetTileIdx: 1, options: ['bloul', 'blail'], azureRef: 'blawl', vowelSound: 'aw' },
  { w: 'trawk', kind: 'rune', pattern: 'aw', tiles: ['tr', 'aw', 'k'], targetTileIdx: 1, options: ['trouk', 'trake'], azureRef: 'trawk', vowelSound: 'aw' },
  { w: 'drawk', kind: 'rune', pattern: 'aw', tiles: ['dr', 'aw', 'k'], targetTileIdx: 1, options: ['drouk', 'draik'], azureRef: 'drawk', vowelSound: 'aw' },
  { w: 'glawp', kind: 'rune', pattern: 'aw', tiles: ['gl', 'aw', 'p'], targetTileIdx: 1, options: ['gloup', 'glape'], azureRef: 'glawp', vowelSound: 'aw' },
  { w: 'vawl', kind: 'rune', pattern: 'aw', tiles: ['v', 'aw', 'l'], targetTileIdx: 1, options: ['voul', 'vail'], azureRef: 'vawl', vowelSound: 'aw' },
  { w: 'vaul', kind: 'rune', pattern: 'au', tiles: ['v', 'au', 'l'], targetTileIdx: 1, options: ['vole', 'veel'], azureRef: 'vaul', vowelSound: 'aw' },
  { w: 'bauth', kind: 'rune', pattern: 'au', tiles: ['b', 'au', 'th'], targetTileIdx: 1, options: ['bouth', 'baith'], azureRef: 'bauth', vowelSound: 'aw' },
  { w: 'glaut', kind: 'rune', pattern: 'au', tiles: ['gl', 'au', 't'], targetTileIdx: 1, options: ['glout', 'glate'], azureRef: 'glaut', vowelSound: 'aw' },
  { w: 'zauch', kind: 'rune', pattern: 'au', tiles: ['z', 'au', 'ch'], targetTileIdx: 1, options: ['zouch', 'zaich'], azureRef: 'zauch', vowelSound: 'aw' },
  { w: 'staun', kind: 'rune', pattern: 'au', tiles: ['st', 'au', 'n'], targetTileIdx: 1, options: ['stoun', 'stain'], azureRef: 'staun', vowelSound: 'aw' },
];

export const W4_L3_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Siren Reef',
    subtitle: 'World 4 · Level 3 Opening',
    beats: [
      {
        id: 'w4-l03-open-v1-1',
        image: '/src/assets/images/cutscene_w4_l3_opening_r1_1798653152404.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Siren Reef. Read every oi, oy, aw and au team to hold the bell buoy.',
        ],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Siren Reef Sealed',
    subtitle: 'World 4 · Level 3 Victory',
    beats: [
      {
        id: 'w4-l03-vic-v1-1',
        image: '/src/assets/images/cutscene_w4_l3_victory_r1_1798653560524.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Siren Reef is sealed. The song has gone quiet.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Reef Fell',
    subtitle: 'World 4 · Level 3 Defeat',
    beats: [
      {
        id: 'w4-l03-def-v1-1',
        image: '/src/assets/images/cutscene_w4_defeat_r1_1798653578229.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the reef. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

export const W4_LEVEL3: LevelConfig = {
  ...W4_LEVEL2,
  id: 'w4-l3',
  num: 3,
  name: 'Siren Reef',
  // S-182: Siren Reef map, two braided roads crossing four times and sharing every point from the meeting point to the bell buoy.
  backdropImage: '/src/assets/images/map_w4_l3_stormy_1797355869878.jpg',
  pathUv: [
    [0.040, 0.430],
    [0.100, 0.358],
    [0.160, 0.290],
    [0.205, 0.395],
    [0.250, 0.500],
    [0.280, 0.570],
    [0.310, 0.500],
    [0.355, 0.395],
    [0.400, 0.290],
    [0.445, 0.395],
    [0.490, 0.500],
    [0.520, 0.570],
    [0.550, 0.500],
    [0.595, 0.395],
    [0.640, 0.290],
    [0.680, 0.395],
    [0.720, 0.500],
    [0.750, 0.580],
    [0.780, 0.660],
    [0.820, 0.730],
    [0.860, 0.800],
  ],
  extraPathsUv: [
    [
      [0.040, 0.570],
      [0.100, 0.640],
      [0.160, 0.710],
      [0.205, 0.605],
      [0.250, 0.500],
      [0.280, 0.430],
      [0.310, 0.500],
      [0.355, 0.605],
      [0.400, 0.710],
      [0.445, 0.605],
      [0.490, 0.500],
      [0.520, 0.430],
      [0.550, 0.500],
      [0.595, 0.605],
      [0.640, 0.710],
      [0.680, 0.605],
      [0.720, 0.500],
      [0.750, 0.580],
      [0.780, 0.660],
      [0.820, 0.730],
      [0.860, 0.800],
    ],
  ],
  riftUv: [0.040, 0.430],
  extraRiftsUv: [[0.040, 0.570]],
  campUv: [0.860, 0.800],
  wardenUv: [0.745, 0.805],
  riverUv: [],
  noBuildPolys: [
    // West reef wall and sea cave around both rift mouths
    {
      points: [
        [0.000, 0.000],
        [0.195, 0.000],
        [0.268, 0.165],
        [0.276, 0.268],
        [0.236, 0.316],
        [0.202, 0.285],
        [0.172, 0.218],
        [0.098, 0.255],
        [0.075, 0.350],
        [0.080, 0.440],
        [0.080, 0.575],
        [0.068, 0.685],
        [0.032, 0.758],
        [0.000, 0.768],
      ],
      label: 'West reef wall and sea cave',
    },
    // Bell buoy and round rock
    {
      points: [
        [0.842, 0.665],
        [0.880, 0.665],
        [0.892, 0.750],
        [0.904, 0.812],
        [0.885, 0.860],
        [0.835, 0.860],
        [0.816, 0.812],
        [0.828, 0.745],
      ],
      label: 'Bell buoy and round rock',
    },
  ],
  headline: 'Hold Siren Reef',
  description:
    'A coral reef at low tide, where two sand channels braid through the coral. Hold the old bell buoy while you read the vowel teams oi, oy, aw and au.',
  wordsSummary: 'vowel teams oi, oy, aw and au, and silent k and w (kn, wr), with the blends and digraphs you know, plus runes',
  rewardSummary: 'Siren Reef sealed',
  nextLevelId: 'w4-l4',
  vowels: ['oi', 'oy', 'aw', 'au'],
  runeRate: 0.30,
  // S-183: the Tide Mortar joins. Chain Harpoon, Twin Laser and Cluster Mortar open in World 5.
  defenders: [...W4_LEVEL2.defenders, 'mortar'],
  lockedSpecs: { harpoon: 'a', laser: 'a', mortar: 'a' },
  realWords: W4_L3_REAL_WORDS,
  runes: W4_L3_RUNES,
  cutscenes: W4_L3_CUTSCENES,
};

// S-184 (Dec 12, 2026, Claude): Siren Reef's own waves and health. DRAFT: set on the brief's sketched roads, between
// the robot and the Test Plans; Claude sets final health on AI Studio's traced roads at stage 6. Both rifts from
// Wave 1: every group alternates rifts. New creatures come alone first (a Siren at the end of Wave 1, a Tide Runner at
// the end of Wave 2). Labels are for the Balance Lab. Do not change without Claude.
W4_LEVEL3.startCrystals = 580;
W4_LEVEL3.waves = [
  { hp: 1.12, label: 'intro', groups: [
      { type: 'reefcrab', count: 4, gap: 2.4, path: 'both' },
      { type: 'mirrorcrab', count: 3, gap: 2.4, delay: 4, path: 'both' },
      { type: 'siren', count: 1, gap: 1, delay: 9, path: 'both' },
  ] },
  { hp: 1.3, label: 'intro', groups: [
      { type: 'mirrorcrab', count: 4, gap: 2.2, path: 'both' },
      { type: 'gullswarm', count: 6, gap: 0.5, delay: 3, path: 'both' },
      { type: 'siren', count: 2, gap: 3, delay: 6, path: 'both' },
      { type: 'tiderunner', count: 1, gap: 1, delay: 11, path: 'both' },
  ] },
  { hp: 1.5, label: 'normal', groups: [
      { type: 'reefcrab', count: 5, gap: 2.2, path: 'both' },
      { type: 'siren', count: 3, gap: 2.6, delay: 3, path: 'both' },
      { type: 'tiderunner', count: 8, gap: 0.6, delay: 7, path: 'both' },
      { type: 'wyvern', count: 3, gap: 2, delay: 10, path: 'both' },
  ] },
  { hp: 1.74, label: 'test', groups: [
      { type: 'mirrorcrab', count: 6, gap: 2, path: 'both' },
      { type: 'siren', count: 3, gap: 2.4, delay: 3, path: 'both' },
      { type: 'deeplurker', count: 1, gap: 1, delay: 6, path: 'both' },
      { type: 'tiderunner', count: 8, gap: 0.55, delay: 10, path: 'both' },
      { type: 'gullswarm', count: 8, gap: 0.45, delay: 13, path: 'both' },
  ] },
  { hp: 2, label: 'normal', groups: [
      { type: 'reefcrab', count: 7, gap: 1.8, path: 'both' },
      { type: 'siren', count: 4, gap: 2.2, delay: 3, path: 'both' },
      { type: 'icegargoyle', count: 3, gap: 2.2, delay: 6, path: 'both' },
      { type: 'tiderunner', count: 10, gap: 0.5, delay: 10, path: 'both' },
      { type: 'deeplurker', count: 2, gap: 4, delay: 13, path: 'both' },
  ] },
  { hp: 2.28, label: 'spike', groups: [
      { type: 'mirrorcrab', count: 8, gap: 1.6, path: 'both' },
      { type: 'siren', count: 5, gap: 2, delay: 3, path: 'both' },
      { type: 'gullswarm', count: 12, gap: 0.4, delay: 6, path: 'both' },
      { type: 'tiderunner', count: 10, gap: 0.45, delay: 10, path: 'both' },
      { type: 'deeplurker', count: 2, gap: 4, delay: 13, path: 'both' },
  ] },
  { hp: 2.55, label: 'spike', groups: [
      { type: 'reefcrab', count: 8, gap: 1.6, path: 'both' },
      { type: 'siren', count: 6, gap: 1.8, delay: 3, path: 'both' },
      { type: 'deeplurker', count: 2, gap: 4, delay: 6, path: 'both' },
      { type: 'mirrorcrab', count: 6, gap: 1.6, delay: 9, path: 'both' },
      { type: 'tiderunner', count: 14, gap: 0.4, delay: 14, path: 'both' },
  ] },
];
W4_LEVEL3.wavesByDifficulty = undefined;
W4_LEVEL3.countScale = undefined;
W4_LEVEL3.balance = { easy: 0.24, normal: 0.32, hard: 0.285, expert: 0.285 };

// ---------------------------------------------------------------------------
// World 4 · Level 4: Barnacle Wreck (vowel teams oo with two sounds, ew, ue; ea as in head taught with no lock)
// Word list by Claude (S-186). Do not change a word, rune or choice without Claude.
// Until the World sitting it borrows Siren Reef's map, towers, waves and health (stand-in, like S-175).
// ---------------------------------------------------------------------------
// Written by tools/studio-tests/w4l4_list.py --ts. Copy exactly; do not retype, reorder or fix any row.
export const W4_L4_REAL_WORDS: WordEntry[] = [
  { w: 'food', kind: 'real', pattern: 'oo', tiles: ['f', 'oo', 'd'], targetTileIdx: 1, options: ['fode', 'feed'], es: 'comida', vowelSound: 'u_e_oo' },
  { w: 'room', kind: 'real', pattern: 'oo', tiles: ['r', 'oo', 'm'], targetTileIdx: 1, options: ['roam', 'ream'], es: 'cuarto o espacio', vowelSound: 'u_e_oo' },
  { w: 'soon', kind: 'real', pattern: 'oo', tiles: ['s', 'oo', 'n'], targetTileIdx: 1, options: ['soan', 'seen'], es: 'pronto', vowelSound: 'u_e_oo' },
  { w: 'cool', kind: 'real', pattern: 'oo', tiles: ['c', 'oo', 'l'], targetTileIdx: 1, options: ['coal', 'keel'], es: 'fresco', vowelSound: 'u_e_oo' },
  { w: 'moon', kind: 'real', pattern: 'oo', tiles: ['m', 'oo', 'n'], targetTileIdx: 1, options: ['mon', 'mean'], es: 'luna', vowelSound: 'u_e_oo' },
  { w: 'proof', kind: 'real', pattern: 'oo', tiles: ['pr', 'oo', 'f'], targetTileIdx: 1, options: ['proaf', 'preef'], es: 'prueba', vowelSound: 'u_e_oo' },
  { w: 'pool', kind: 'real', pattern: 'oo', tiles: ['p', 'oo', 'l'], targetTileIdx: 1, options: ['pole', 'peel'], es: 'piscina o charco', vowelSound: 'u_e_oo' },
  { w: 'tool', kind: 'real', pattern: 'oo', tiles: ['t', 'oo', 'l'], targetTileIdx: 1, options: ['toal', 'teal'], es: 'herramienta', vowelSound: 'u_e_oo' },
  { w: 'roof', kind: 'real', pattern: 'oo', tiles: ['r', 'oo', 'f'], targetTileIdx: 1, options: ['roaf', 'reef'], es: 'techo', vowelSound: 'u_e_oo' },
  { w: 'tooth', kind: 'real', pattern: 'oo', tiles: ['t', 'oo', 'th'], targetTileIdx: 1, options: ['toath', 'teeth'], es: 'diente', vowelSound: 'u_e_oo' },
  { w: 'spoon', kind: 'real', pattern: 'oo', tiles: ['sp', 'oo', 'n'], targetTileIdx: 1, options: ['spone', 'spin'], es: 'cuchara', vowelSound: 'u_e_oo' },
  { w: 'scoop', kind: 'real', pattern: 'oo', tiles: ['sc', 'oo', 'p'], targetTileIdx: 1, options: ['scope', 'scape'], es: 'cucharón o recoger', vowelSound: 'u_e_oo' },
  { w: 'boot', kind: 'real', pattern: 'oo', tiles: ['b', 'oo', 't'], targetTileIdx: 1, options: ['voot', 'beet'], es: 'bota', vowelSound: 'u_e_oo' },
  { w: 'bloom', kind: 'real', pattern: 'oo', tiles: ['bl', 'oo', 'm'], targetTileIdx: 1, options: ['vloom', 'bleem'], es: 'florecer', vowelSound: 'u_e_oo' },
  { w: 'booth', kind: 'real', pattern: 'oo', tiles: ['b', 'oo', 'th'], targetTileIdx: 1, options: ['vooth', 'beeth'], es: 'cabina o puesto', vowelSound: 'u_e_oo' },
  { w: 'smooth', kind: 'real', pattern: 'oo', tiles: ['sm', 'oo', 'th'], targetTileIdx: 1, options: ['smoath', 'smeeth'], es: 'liso o suave', vowelSound: 'u_e_oo' },
  { w: 'groove', kind: 'real', pattern: 'oo', tiles: ['gr', 'oo', 've'], targetTileIdx: 1, options: ['grove', 'grave'], es: 'ranura o ritmo', vowelSound: 'u_e_oo' },
  { w: 'good', kind: 'real', pattern: 'oo', tiles: ['g', 'oo', 'd'], targetTileIdx: 1, options: ['goad', 'gad'], es: 'bueno', vowelSound: 'oo_book' },
  { w: 'look', kind: 'real', pattern: 'oo', tiles: ['l', 'oo', 'k'], targetTileIdx: 1, options: ['loak', 'lake'], es: 'mirar', vowelSound: 'oo_book' },
  { w: 'took', kind: 'real', pattern: 'oo', tiles: ['t', 'oo', 'k'], targetTileIdx: 1, options: ['tock', 'take'], es: 'tomó o llevó', vowelSound: 'oo_book' },
  { w: 'book', kind: 'real', pattern: 'oo', tiles: ['b', 'oo', 'k'], targetTileIdx: 1, options: ['vook', 'beek'], es: 'libro', vowelSound: 'oo_book' },
  { w: 'foot', kind: 'real', pattern: 'oo', tiles: ['f', 'oo', 't'], targetTileIdx: 1, options: ['fote', 'feet'], es: 'pie', vowelSound: 'oo_book' },
  { w: 'wood', kind: 'real', pattern: 'oo', tiles: ['w', 'oo', 'd'], targetTileIdx: 1, options: ['wode', 'wade'], es: 'madera', vowelSound: 'oo_book' },
  { w: 'cook', kind: 'real', pattern: 'oo', tiles: ['c', 'oo', 'k'], targetTileIdx: 1, options: ['cake', 'keek'], es: 'cocinar o cocinero', vowelSound: 'oo_book' },
  { w: 'stood', kind: 'real', pattern: 'oo', tiles: ['st', 'oo', 'd'], targetTileIdx: 1, options: ['stode', 'steed'], es: 'se paró o estuvo de pie', vowelSound: 'oo_book' },
  { w: 'hood', kind: 'real', pattern: 'oo', tiles: ['h', 'oo', 'd'], targetTileIdx: 1, options: ['hoad', 'heed'], es: 'capucha', vowelSound: 'oo_book' },
  { w: 'wool', kind: 'real', pattern: 'oo', tiles: ['w', 'oo', 'l'], targetTileIdx: 1, options: ['wole', 'wail'], es: 'lana', vowelSound: 'oo_book' },
  { w: 'shook', kind: 'real', pattern: 'oo', tiles: ['sh', 'oo', 'k'], targetTileIdx: 1, options: ['shoke', 'shake'], es: 'sacudió o tembló', vowelSound: 'oo_book' },
  { w: 'new', kind: 'real', pattern: 'ew', tiles: ['n', 'ew'], targetTileIdx: 1, options: ['now', 'nay'], es: 'nuevo', vowelSound: 'u_e_oo' },
  { w: 'few', kind: 'real', pattern: 'ew', tiles: ['f', 'ew'], targetTileIdx: 1, options: ['fow', 'fee'], es: 'pocos', vowelSound: 'u_e' },
  { w: 'news', kind: 'real', pattern: 'ew', tiles: ['n', 'ew', 's'], targetTileIdx: 1, options: ['nows', 'nays'], es: 'noticias', vowelSound: 'u_e_oo' },
  { w: 'knew', kind: 'real', pattern: 'ew', tiles: ['kn', 'ew'], targetTileIdx: 1, options: ['know', 'knee'], es: 'sabía o conocía', vowelSound: 'u_e_oo' },
  { w: 'crew', kind: 'real', pattern: 'ew', tiles: ['cr', 'ew'], targetTileIdx: 1, options: ['crow', 'cray'], es: 'tripulación o equipo', vowelSound: 'u_e_oo' },
  { w: 'grew', kind: 'real', pattern: 'ew', tiles: ['gr', 'ew'], targetTileIdx: 1, options: ['grow', 'gray'], es: 'creció', vowelSound: 'u_e_oo' },
  { w: 'drew', kind: 'real', pattern: 'ew', tiles: ['dr', 'ew'], targetTileIdx: 1, options: ['drow', 'dray'], es: 'dibujó', vowelSound: 'u_e_oo' },
  { w: 'threw', kind: 'real', pattern: 'ew', tiles: ['thr', 'ew'], targetTileIdx: 1, options: ['throw', 'three'], es: 'lanzó o tiró', vowelSound: 'u_e_oo' },
  { w: 'flew', kind: 'real', pattern: 'ew', tiles: ['fl', 'ew'], targetTileIdx: 1, options: ['flow', 'flee'], es: 'voló', vowelSound: 'u_e_oo' },
  { w: 'blew', kind: 'real', pattern: 'ew', tiles: ['bl', 'ew'], targetTileIdx: 1, options: ['vlew', 'blee'], es: 'sopló', vowelSound: 'u_e_oo' },
  { w: 'chew', kind: 'real', pattern: 'ew', tiles: ['ch', 'ew'], targetTileIdx: 1, options: ['shew', 'chee'], es: 'masticar', vowelSound: 'u_e_oo' },
  { w: 'stew', kind: 'real', pattern: 'ew', tiles: ['st', 'ew'], targetTileIdx: 1, options: ['stow', 'stay'], es: 'guiso o estofado', vowelSound: 'u_e_oo' },
  { w: 'dew', kind: 'real', pattern: 'ew', tiles: ['d', 'ew'], targetTileIdx: 1, options: ['dow', 'day'], es: 'rocío', vowelSound: 'u_e_oo' },
  { w: 'true', kind: 'real', pattern: 'ue', tiles: ['tr', 'ue'], targetTileIdx: 1, options: ['troe', 'tree'], es: 'verdadero o cierto', vowelSound: 'u_e_oo' },
  { w: 'due', kind: 'real', pattern: 'ue', tiles: ['d', 'ue'], targetTileIdx: 1, options: ['doe', 'day'], es: 'para entregar o pendiente', vowelSound: 'u_e_oo' },
  { w: 'blue', kind: 'real', pattern: 'ue', tiles: ['bl', 'ue'], targetTileIdx: 1, options: ['bloe', 'blay'], es: 'azul', vowelSound: 'u_e_oo' },
  { w: 'clue', kind: 'real', pattern: 'ue', tiles: ['cl', 'ue'], targetTileIdx: 1, options: ['cloe', 'clay'], es: 'pista', vowelSound: 'u_e_oo' },
  { w: 'glue', kind: 'real', pattern: 'ue', tiles: ['gl', 'ue'], targetTileIdx: 1, options: ['gloe', 'glee'], es: 'pegamento', vowelSound: 'u_e_oo' },
  { w: 'cue', kind: 'real', pattern: 'ue', tiles: ['c', 'ue'], targetTileIdx: 1, options: ['coe', 'key'], es: 'señal', vowelSound: 'u_e' },
  { w: 'hue', kind: 'real', pattern: 'ue', tiles: ['h', 'ue'], targetTileIdx: 1, options: ['how', 'hay'], es: 'tono o matiz', vowelSound: 'u_e' },
  { w: 'head', kind: 'real', pattern: 'ea_short', tiles: ['h', 'ea', 'd'], targetTileIdx: 1, options: ['heed', 'had'], es: 'cabeza', vowelSound: 'e' },
  { w: 'bread', kind: 'real', pattern: 'ea_short', tiles: ['br', 'ea', 'd'], targetTileIdx: 1, options: ['breed', 'brad'], es: 'pan', vowelSound: 'e' },
  { w: 'spread', kind: 'real', pattern: 'ea_short', tiles: ['spr', 'ea', 'd'], targetTileIdx: 1, options: ['spreed', 'sprad'], es: 'esparcir o untar', vowelSound: 'e' },
  { w: 'thread', kind: 'real', pattern: 'ea_short', tiles: ['thr', 'ea', 'd'], targetTileIdx: 1, options: ['threed', 'thrad'], es: 'hilo', vowelSound: 'e' },
  { w: 'breath', kind: 'real', pattern: 'ea_short', tiles: ['br', 'ea', 'th'], targetTileIdx: 1, options: ['breeth', 'brath'], es: 'aliento', vowelSound: 'e' },
  { w: 'health', kind: 'real', pattern: 'ea_short', tiles: ['h', 'ea', 'l', 'th'], targetTileIdx: 1, options: ['heelth', 'hilth'], es: 'salud', vowelSound: 'e' },
  { w: 'wealth', kind: 'real', pattern: 'ea_short', tiles: ['w', 'ea', 'l', 'th'], targetTileIdx: 1, options: ['weelth', 'wilth'], es: 'riqueza', vowelSound: 'e' },
  { w: 'sweat', kind: 'real', pattern: 'ea_short', tiles: ['sw', 'ea', 't'], targetTileIdx: 1, options: ['sweet', 'swat'], es: 'sudor o sudar', vowelSound: 'e' },
  { w: 'meant', kind: 'real', pattern: 'ea_short', tiles: ['m', 'ea', 'n', 't'], targetTileIdx: 1, options: ['mant', 'mount'], es: 'quiso decir', vowelSound: 'e' },
  { w: 'threat', kind: 'real', pattern: 'ea_short', tiles: ['thr', 'ea', 't'], targetTileIdx: 1, options: ['threet', 'throat'], es: 'amenaza', vowelSound: 'e' },
  { w: 'deaf', kind: 'real', pattern: 'ea_short', tiles: ['d', 'ea', 'f'], targetTileIdx: 1, options: ['deef', 'daf'], es: 'sordo', vowelSound: 'e' },
  { w: 'dread', kind: 'real', pattern: 'ea_short', tiles: ['dr', 'ea', 'd'], targetTileIdx: 1, options: ['dreed', 'drad'], es: 'miedo o temor', vowelSound: 'e' },
];

export const W4_L4_RUNES: WordEntry[] = [
  { w: 'hoosh', kind: 'rune', pattern: 'oo', tiles: ['h', 'oo', 'sh'], targetTileIdx: 1, options: ['hoash', 'haish'], azureRef: 'hoosh', vowelSound: 'u_e_oo' },
  { w: 'groob', kind: 'rune', pattern: 'oo', tiles: ['gr', 'oo', 'b'], targetTileIdx: 1, options: ['grobe', 'grabe'], azureRef: 'groob', vowelSound: 'u_e_oo' },
  { w: 'glooch', kind: 'rune', pattern: 'oo', tiles: ['gl', 'oo', 'ch'], targetTileIdx: 1, options: ['gloach', 'glaich'], azureRef: 'glooch', vowelSound: 'u_e_oo', noSpeak: true },
  { w: 'smoon', kind: 'rune', pattern: 'oo', tiles: ['sm', 'oo', 'n'], targetTileIdx: 1, options: ['smone', 'smane'], azureRef: 'smoon', vowelSound: 'u_e_oo' },
  { w: 'cloof', kind: 'rune', pattern: 'oo', tiles: ['cl', 'oo', 'f'], targetTileIdx: 1, options: ['clofe', 'clafe'], azureRef: 'cloof', vowelSound: 'u_e_oo' },
  { w: 'croob', kind: 'rune', pattern: 'oo', tiles: ['cr', 'oo', 'b'], targetTileIdx: 1, options: ['crobe', 'crabe'], azureRef: 'croob', vowelSound: 'u_e_oo' },
  { w: 'troof', kind: 'rune', pattern: 'oo', tiles: ['tr', 'oo', 'f'], targetTileIdx: 1, options: ['trofe', 'trafe'], azureRef: 'troof', vowelSound: 'u_e_oo' },
  { w: 'snew', kind: 'rune', pattern: 'ew', tiles: ['sn', 'ew'], targetTileIdx: 1, options: ['snow', 'snay'], azureRef: 'snew', vowelSound: 'u_e_oo' },
  { w: 'twew', kind: 'rune', pattern: 'ew', tiles: ['tw', 'ew'], targetTileIdx: 1, options: ['twow', 'tway'], azureRef: 'twew', vowelSound: 'u_e_oo' },
  { w: 'frue', kind: 'rune', pattern: 'ue', tiles: ['fr', 'ue'], targetTileIdx: 1, options: ['froe', 'fray'], azureRef: 'frue', vowelSound: 'u_e_oo' },
  { w: 'smue', kind: 'rune', pattern: 'ue', tiles: ['sm', 'ue'], targetTileIdx: 1, options: ['smoe', 'smay'], azureRef: 'smue', vowelSound: 'u_e_oo' },
  { w: 'strue', kind: 'rune', pattern: 'ue', tiles: ['str', 'ue'], targetTileIdx: 1, options: ['stroe', 'stray'], azureRef: 'strue', vowelSound: 'u_e_oo' },
  { w: 'snoak', kind: 'rune', pattern: 'oa', tiles: ['sn', 'oa', 'k'], targetTileIdx: 1, options: ['snock', 'snack'], azureRef: 'snoak' },
  { w: 'thoab', kind: 'rune', pattern: 'oa', tiles: ['th', 'oa', 'b'], targetTileIdx: 1, options: ['thob', 'thab'], azureRef: 'thobe' },
  { w: 'stoab', kind: 'rune', pattern: 'oa', tiles: ['st', 'oa', 'b'], targetTileIdx: 1, options: ['stob', 'steb'], azureRef: 'stoab' },
  { w: 'boach', kind: 'rune', pattern: 'oa', tiles: ['b', 'oa', 'ch'], targetTileIdx: 1, options: ['botch', 'batch'], azureRef: 'boach' },
  { w: 'thaid', kind: 'rune', pattern: 'ai', tiles: ['th', 'ai', 'd'], targetTileIdx: 1, options: ['thad', 'thed'], azureRef: 'thaid' },
  { w: 'glaim', kind: 'rune', pattern: 'ai', tiles: ['gl', 'ai', 'm'], targetTileIdx: 1, options: ['glam', 'glom'], azureRef: 'glaim' },
  { w: 'paif', kind: 'rune', pattern: 'ai', tiles: ['p', 'ai', 'f'], targetTileIdx: 1, options: ['paf', 'pef'], azureRef: 'paif' },
  { w: 'praif', kind: 'rune', pattern: 'ai', tiles: ['pr', 'ai', 'f'], targetTileIdx: 1, options: ['praf', 'pref'], azureRef: 'praif', noSpeak: true },
  { w: 'thoist', kind: 'rune', pattern: 'oi', tiles: ['th', 'oi', 'st'], targetTileIdx: 1, options: ['thost', 'thaist'], azureRef: 'thoist' },
  { w: 'gloik', kind: 'rune', pattern: 'oi', tiles: ['gl', 'oi', 'k'], targetTileIdx: 1, options: ['gloke', 'glake'], azureRef: 'gloik' },
  { w: 'doip', kind: 'rune', pattern: 'oi', tiles: ['d', 'oi', 'p'], targetTileIdx: 1, options: ['doap', 'dape'], azureRef: 'doyp' },
  { w: 'gloin', kind: 'rune', pattern: 'oi', tiles: ['gl', 'oi', 'n'], targetTileIdx: 1, options: ['glone', 'glane'], azureRef: 'gloin' },
];

export const W4_L4_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Barnacle Wreck',
    subtitle: 'World 4 · Level 4 Opening',
    beats: [
      {
        id: 'w4-l04-open-v1-1',
        image: '/src/assets/images/cutscene_w4_l4_opening_r1_1798653565732.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Barnacle Wreck. Read every oo, ew and ue team to hold the ship\'s bell.',
        ],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Barnacle Wreck Sealed',
    subtitle: 'World 4 · Level 4 Victory',
    beats: [
      {
        id: 'w4-l04-vic-v1-1',
        image: '/src/assets/images/cutscene_w4_l4_victory_r1_1798653611650.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Barnacle Wreck is sealed. The old bell rings clear.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Wreck Fell',
    subtitle: 'World 4 · Level 4 Defeat',
    beats: [
      {
        id: 'w4-l04-def-v1-1',
        image: '/src/assets/images/cutscene_w4_defeat_r1_1798653578229.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the wreck. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

export const W4_LEVEL4: LevelConfig = {
  ...W4_LEVEL3,
  id: 'w4-l4',
  num: 4,
  name: 'Barnacle Wreck',
  // S-197: Barnacle Wreck map, two roads from the two mouths of one sea cave meeting near the cave and folding to the ship's bell.
  backdropImage: '/src/assets/images/map_w4_l4_stormy_1797355871745.jpg',
  pathUv: [
    [0.112, 0.235],
    [0.145, 0.340],
    [0.198, 0.452],
    [0.252, 0.335],
    [0.296, 0.238],
    [0.312, 0.218],
    [0.345, 0.218],
    [0.376, 0.218],
    [0.392, 0.242],
    [0.422, 0.435],
    [0.453, 0.632],
    [0.466, 0.660],
    [0.495, 0.662],
    [0.525, 0.660],
    [0.540, 0.628],
    [0.573, 0.430],
    [0.600, 0.245],
    [0.616, 0.218],
    [0.648, 0.218],
    [0.678, 0.220],
    [0.696, 0.248],
    [0.735, 0.395],
    [0.775, 0.540],
  ],
  extraPathsUv: [
    [
      [0.038, 0.695],
      [0.100, 0.630],
      [0.158, 0.580],
      [0.198, 0.452],
      [0.252, 0.335],
      [0.296, 0.238],
      [0.312, 0.218],
      [0.345, 0.218],
      [0.376, 0.218],
      [0.392, 0.242],
      [0.422, 0.435],
      [0.453, 0.632],
      [0.466, 0.660],
      [0.495, 0.662],
      [0.525, 0.660],
      [0.540, 0.628],
      [0.573, 0.430],
      [0.600, 0.245],
      [0.616, 0.218],
      [0.648, 0.218],
      [0.678, 0.220],
      [0.696, 0.248],
      [0.735, 0.395],
      [0.775, 0.540],
    ],
  ],
  riftUv: [0.112, 0.235],
  extraRiftsUv: [[0.038, 0.695]],
  campUv: [0.775, 0.540],
  wardenUv: [0.715, 0.640],
  riverUv: [],
  noBuildPolys: [
    // West cliff and sea cave around both rift mouths
    {
      points: [
        [0.000, 0.000],
        [0.255, 0.000],
        [0.285, 0.165],
        [0.238, 0.290],
        [0.195, 0.325],
        [0.165, 0.310],
        [0.145, 0.265],
        [0.105, 0.320],
        [0.098, 0.340],
        [0.138, 0.460],
        [0.136, 0.525],
        [0.095, 0.595],
        [0.068, 0.635],
        [0.078, 0.735],
        [0.042, 0.800],
        [0.028, 0.865],
        [0.000, 0.880],
      ],
      label: 'West cliff and sea cave',
    },
    // Wrecked ship, hull and leaning mast
    {
      points: [
        [0.822, 0.000],
        [0.840, 0.000],
        [0.850, 0.065],
        [0.915, 0.165],
        [0.925, 0.285],
        [0.999, 0.160],
        [0.999, 0.205],
        [0.935, 0.340],
        [0.985, 0.475],
        [0.999, 0.490],
        [0.999, 0.545],
        [0.960, 0.585],
        [0.915, 0.628],
        [0.865, 0.618],
        [0.818, 0.500],
        [0.770, 0.355],
        [0.762, 0.230],
        [0.790, 0.110],
        [0.815, 0.045],
      ],
      label: 'Wrecked ship, hull and leaning mast',
    },
    // Bell post and rock
    {
      points: [
        [0.750, 0.485],
        [0.818, 0.485],
        [0.822, 0.685],
        [0.844, 0.735],
        [0.822, 0.805],
        [0.762, 0.812],
        [0.700, 0.755],
        [0.722, 0.695],
        [0.768, 0.680],
        [0.750, 0.615],
      ],
      label: 'Bell post and rock',
    },
    // Open sea along top edge
    {
      points: [
        [0.255, 0.000],
        [0.822, 0.000],
        [0.798, 0.095],
        [0.740, 0.095],
        [0.678, 0.078],
        [0.605, 0.108],
        [0.515, 0.076],
        [0.420, 0.056],
        [0.335, 0.070],
        [0.270, 0.078],
      ],
      label: 'Open sea along top edge',
    },
    // Open sea along right edge behind wreck
    {
      points: [
        [0.840, 0.000],
        [1.000, 0.000],
        [1.000, 1.000],
        [0.815, 1.000],
        [0.868, 0.900],
        [0.918, 0.795],
        [0.922, 0.700],
        [0.942, 0.610],
        [0.955, 0.450],
        [0.932, 0.285],
        [0.935, 0.155],
        [0.900, 0.090],
        [0.858, 0.055],
      ],
      label: 'Open sea along right edge behind wreck',
    },
  ],
  headline: 'Hold Barnacle Wreck',
  description:
    'A rocky cove at low tide, where a great ship lies wrecked on the sand. Hold the ship\'s old bell while you read the vowel teams oo, ew and ue.',
  wordsSummary: 'vowel teams oo (two sounds), ew and ue, and ea as in head, with the blends and digraphs you know, plus runes',
  rewardSummary: 'Barnacle Wreck sealed',
  nextLevelId: 'w4-l5',
  vowels: ['oo', 'ew', 'ue'],
  runeRate: 0.32,
  // S-198: the Poison Fog joins (both specialties open). Chain Harpoon, Twin Laser and Cluster Mortar open in World 5.
  defenders: [...W4_LEVEL3.defenders, 'fog'],
  realWords: W4_L4_REAL_WORDS,
  runes: W4_L4_RUNES,
  cutscenes: W4_L4_CUTSCENES,
};

// S-199 (Dec 13, 2026, Claude): Barnacle Wreck's own waves and health. DRAFT: set on the brief's sketched roads with
// the Lab's winning plans; Claude sets final health on the traced roads and the traced ground at stage 6. Both rifts
// from Wave 1: every group alternates rifts. New creatures come alone first (a Barnacle Brute at the end of Wave 1, a
// Jelly Drifter at the end of Wave 2, a Mist Stalker at the end of Wave 3). Labels are for the Balance Lab. Do not
// change without Claude.
W4_LEVEL4.startCrystals = 580;
W4_LEVEL4.waves = [
  { hp: 1.12, label: 'intro', groups: [
      { type: 'tiderunner', count: 4, gap: 1, path: 'both' },
      { type: 'siren', count: 2, gap: 3, delay: 4, path: 'both' },
      { type: 'barnaclebrute', count: 1, gap: 1, delay: 9, path: 'both' },
  ] },
  { hp: 1.3, label: 'intro', groups: [
      { type: 'reefcrab', count: 5, gap: 2.2, path: 'both' },
      { type: 'barnaclebrute', count: 2, gap: 3, delay: 7, path: 'both' },
      { type: 'tiderunner', count: 4, gap: 0.7, delay: 11, path: 'both' },
      { type: 'jellydrifter', count: 1, gap: 1, delay: 16, path: 'both' },
  ] },
  { hp: 1.5, label: 'normal', groups: [
      { type: 'barnaclebrute', count: 4, gap: 2.6, path: 'both' },
      { type: 'jellydrifter', count: 7, gap: 1.6, delay: 3, path: 'both' },
      { type: 'siren', count: 3, gap: 2.4, delay: 6, path: 'both' },
      { type: 'mirrorcrab', count: 4, gap: 2.2, delay: 9, path: 'both' },
      { type: 'miststalker', count: 1, gap: 1, delay: 18, path: 'both' },
  ] },
  { hp: 1.74, label: 'test', groups: [
      { type: 'barnaclebrute', count: 5, gap: 2.4, path: 'both' },
      { type: 'gullswarm', count: 10, gap: 0.45, delay: 3, path: 'both' },
      { type: 'siren', count: 3, gap: 2.2, delay: 6, path: 'both' },
      { type: 'jellydrifter', count: 6, gap: 1.4, delay: 9, path: 'both' },
      { type: 'deeplurker', count: 1, gap: 1, delay: 12, path: 'both' },
  ] },
  { hp: 2, label: 'normal', groups: [
      { type: 'barnaclebrute', count: 6, gap: 2.2, path: 'both' },
      { type: 'jellydrifter', count: 7, gap: 1.3, delay: 3, path: 'both' },
      { type: 'tiderunner', count: 10, gap: 0.5, delay: 6, path: 'both' },
      { type: 'mirrorcrab', count: 6, gap: 1.8, delay: 9, path: 'both' },
      { type: 'deeplurker', count: 2, gap: 4, delay: 12, path: 'both' },
      { type: 'miststalker', count: 3, gap: 1.4, delay: 15, path: 'both' },
  ] },
  { hp: 2.28, label: 'spike', groups: [
      { type: 'barnaclebrute', count: 7, gap: 2, path: 'both' },
      { type: 'siren', count: 4, gap: 2, delay: 3, path: 'both' },
      { type: 'jellydrifter', count: 8, gap: 1.2, delay: 6, path: 'both' },
      { type: 'reefcrab', count: 7, gap: 1.7, delay: 9, path: 'both' },
      { type: 'deeplurker', count: 2, gap: 4, delay: 12, path: 'both' },
      { type: 'miststalker', count: 3, gap: 1.4, delay: 15, path: 'both' },
  ] },
  { hp: 2.55, label: 'spike', groups: [
      { type: 'jellydrifter', count: 8, gap: 1.2, path: 'both' },
      { type: 'siren', count: 5, gap: 1.8, delay: 3, path: 'both' },
      { type: 'deeplurker', count: 2, gap: 4, delay: 6, path: 'both' },
      { type: 'barnaclebrute', count: 10, gap: 1.4, delay: 12, path: 'both' },
  ] },
];
W4_LEVEL4.wavesByDifficulty = undefined;
W4_LEVEL4.countScale = undefined;
W4_LEVEL4.balance = { easy: 0.16, normal: 0.30, hard: 0.28, expert: 0.30 }; // S-200: final, on the traced roads and ground (Dec 13)

// ---------------------------------------------------------------------------
// World 4 · Level 5: The Leviathan Deep, the World 4 boss level (locks ea, ow, oo: the teams with two sounds)
// Word list by Claude (S-201). Do not change a word, rune or choice without Claude.
// The ea lock counts both ea sounds: the head words (pattern ea_short) count toward it (lockKeyFor, src/lib/lockRule.ts).
// Until the World sitting it borrows Barnacle Wreck's map, towers, waves and health (stand-in, like S-186).
// ---------------------------------------------------------------------------
// Written by tools/studio-tests/w4l5_list.py --ts. Copy exactly; do not retype, reorder or fix any row.
export const W4_L5_REAL_WORDS: WordEntry[] = [
  { w: 'sea', kind: 'real', pattern: 'ea', tiles: ['s', 'ea'], targetTileIdx: 1, options: ['say', 'sip'], es: 'mar', vowelSound: 'e_e' },
  { w: 'beast', kind: 'real', pattern: 'ea', tiles: ['b', 'ea', 'st'], targetTileIdx: 1, options: ['veast', 'boast'], es: 'bestia', vowelSound: 'e_e' },
  { w: 'stream', kind: 'real', pattern: 'ea', tiles: ['str', 'ea', 'm'], targetTileIdx: 1, options: ['strim', 'stroam'], es: 'arroyo o corriente', vowelSound: 'e_e' },
  { w: 'dream', kind: 'real', pattern: 'ea', tiles: ['dr', 'ea', 'm'], targetTileIdx: 1, options: ['drim', 'droam'], es: 'sueño o soñar', vowelSound: 'e_e' },
  { w: 'heat', kind: 'real', pattern: 'ea', tiles: ['h', 'ea', 't'], targetTileIdx: 1, options: ['hit', 'hoot'], es: 'calor', vowelSound: 'e_e' },
  { w: 'seal', kind: 'real', pattern: 'ea', tiles: ['s', 'ea', 'l'], targetTileIdx: 1, options: ['sil', 'soal'], es: 'foca o sello', vowelSound: 'e_e' },
  { w: 'leak', kind: 'real', pattern: 'ea', tiles: ['l', 'ea', 'k'], targetTileIdx: 1, options: ['lake', 'lock'], es: 'gotear o fuga', vowelSound: 'e_e' },
  { w: 'head', kind: 'real', pattern: 'ea_short', tiles: ['h', 'ea', 'd'], targetTileIdx: 1, options: ['heed', 'had'], es: 'cabeza', vowelSound: 'e' },
  { w: 'breath', kind: 'real', pattern: 'ea_short', tiles: ['br', 'ea', 'th'], targetTileIdx: 1, options: ['vreath', 'broath'], es: 'aliento', vowelSound: 'e' },
  { w: 'dread', kind: 'real', pattern: 'ea_short', tiles: ['dr', 'ea', 'd'], targetTileIdx: 1, options: ['dreed', 'drad'], es: 'miedo o temor', vowelSound: 'e' },
  { w: 'threat', kind: 'real', pattern: 'ea_short', tiles: ['thr', 'ea', 't'], targetTileIdx: 1, options: ['threet', 'throat'], es: 'amenaza', vowelSound: 'e' },
  { w: 'spread', kind: 'real', pattern: 'ea_short', tiles: ['spr', 'ea', 'd'], targetTileIdx: 1, options: ['spreed', 'sprad'], es: 'esparcir o untar', vowelSound: 'e' },
  { w: 'wealth', kind: 'real', pattern: 'ea_short', tiles: ['w', 'ea', 'l', 'th'], targetTileIdx: 1, options: ['weelth', 'wilth'], es: 'riqueza', vowelSound: 'e' },
  { w: 'glow', kind: 'real', pattern: 'ow', tiles: ['gl', 'ow'], targetTileIdx: 1, options: ['glou', 'glay'], es: 'brillar o brillo', vowelSound: 'o_e' },
  { w: 'flow', kind: 'real', pattern: 'ow', tiles: ['fl', 'ow'], targetTileIdx: 1, options: ['flou', 'flay'], es: 'fluir o corriente', vowelSound: 'o_e' },
  { w: 'grown', kind: 'real', pattern: 'ow', tiles: ['gr', 'ow', 'n'], targetTileIdx: 1, options: ['groun', 'grin'], es: 'crecido', vowelSound: 'o_e' },
  { w: 'throw', kind: 'real', pattern: 'ow', tiles: ['thr', 'ow'], targetTileIdx: 1, options: ['thray', 'three'], es: 'lanzar', vowelSound: 'o_e' },
  { w: 'owl', kind: 'real', pattern: 'ow', tiles: ['ow', 'l'], targetTileIdx: 0, options: ['ole', 'ill'], es: 'búho', vowelSound: 'ow_cow' },
  { w: 'growl', kind: 'real', pattern: 'ow', tiles: ['gr', 'ow', 'l'], targetTileIdx: 1, options: ['grole', 'grill'], es: 'gruñir o gruñido', vowelSound: 'ow_cow' },
  { w: 'howl', kind: 'real', pattern: 'ow', tiles: ['h', 'ow', 'l'], targetTileIdx: 1, options: ['hole', 'hill'], es: 'aullar o aullido', vowelSound: 'ow_cow' },
  { w: 'frown', kind: 'real', pattern: 'ow', tiles: ['fr', 'ow', 'n'], targetTileIdx: 1, options: ['frone', 'freen'], es: 'fruncir el ceño', vowelSound: 'ow_cow' },
  { w: 'crowd', kind: 'real', pattern: 'ow', tiles: ['cr', 'ow', 'd'], targetTileIdx: 1, options: ['crode', 'creed'], es: 'multitud', vowelSound: 'ow_cow' },
  { w: 'brown', kind: 'real', pattern: 'ow', tiles: ['br', 'ow', 'n'], targetTileIdx: 1, options: ['vrown', 'breen'], es: 'café o marrón', vowelSound: 'ow_cow' },
  { w: 'blown', kind: 'real', pattern: 'ow', tiles: ['bl', 'ow', 'n'], targetTileIdx: 1, options: ['vlown', 'blain'], es: 'soplado', vowelSound: 'o_e' },
  { w: 'slow', kind: 'real', pattern: 'ow', tiles: ['sl', 'ow'], targetTileIdx: 1, options: ['slou', 'slay'], es: 'lento', vowelSound: 'o_e' },
  { w: 'gloom', kind: 'real', pattern: 'oo', tiles: ['gl', 'oo', 'm'], targetTileIdx: 1, options: ['gloam', 'gleem'], es: 'penumbra o tristeza', vowelSound: 'u_e_oo' },
  { w: 'doom', kind: 'real', pattern: 'oo', tiles: ['d', 'oo', 'm'], targetTileIdx: 1, options: ['dome', 'deem'], es: 'perdición o destino', vowelSound: 'u_e_oo' },
  { w: 'boom', kind: 'real', pattern: 'oo', tiles: ['b', 'oo', 'm'], targetTileIdx: 1, options: ['boam', 'beem'], es: 'estruendo o auge', vowelSound: 'u_e_oo' },
  { w: 'loom', kind: 'real', pattern: 'oo', tiles: ['l', 'oo', 'm'], targetTileIdx: 1, options: ['loam', 'lame'], es: 'asomarse', vowelSound: 'u_e_oo' },
  { w: 'cool', kind: 'real', pattern: 'oo', tiles: ['c', 'oo', 'l'], targetTileIdx: 1, options: ['coal', 'keel'], es: 'fresco', vowelSound: 'u_e_oo' },
  { w: 'pool', kind: 'real', pattern: 'oo', tiles: ['p', 'oo', 'l'], targetTileIdx: 1, options: ['pole', 'peel'], es: 'piscina o charco', vowelSound: 'u_e_oo' },
  { w: 'moon', kind: 'real', pattern: 'oo', tiles: ['m', 'oo', 'n'], targetTileIdx: 1, options: ['mon', 'mean'], es: 'luna', vowelSound: 'u_e_oo' },
  { w: 'tooth', kind: 'real', pattern: 'oo', tiles: ['t', 'oo', 'th'], targetTileIdx: 1, options: ['toath', 'teeth'], es: 'diente', vowelSound: 'u_e_oo' },
  { w: 'hook', kind: 'real', pattern: 'oo', tiles: ['h', 'oo', 'k'], targetTileIdx: 1, options: ['hoke', 'hake'], es: 'gancho', vowelSound: 'oo_book' },
  { w: 'crook', kind: 'real', pattern: 'oo', tiles: ['cr', 'oo', 'k'], targetTileIdx: 1, options: ['croke', 'crake'], es: 'gancho o ladrón', vowelSound: 'oo_book' },
  { w: 'shook', kind: 'real', pattern: 'oo', tiles: ['sh', 'oo', 'k'], targetTileIdx: 1, options: ['shoke', 'shake'], es: 'sacudió o tembló', vowelSound: 'oo_book' },
  { w: 'brook', kind: 'real', pattern: 'oo', tiles: ['br', 'oo', 'k'], targetTileIdx: 1, options: ['vrook', 'breek'], es: 'arroyo', vowelSound: 'oo_book' },
  { w: 'stood', kind: 'real', pattern: 'oo', tiles: ['st', 'oo', 'd'], targetTileIdx: 1, options: ['stode', 'steed'], es: 'se paró o estuvo de pie', vowelSound: 'oo_book' },
  { w: 'wool', kind: 'real', pattern: 'oo', tiles: ['w', 'oo', 'l'], targetTileIdx: 1, options: ['wole', 'wail'], es: 'lana', vowelSound: 'oo_book' },
  { w: 'hood', kind: 'real', pattern: 'oo', tiles: ['h', 'oo', 'd'], targetTileIdx: 1, options: ['hoad', 'heed'], es: 'capucha', vowelSound: 'oo_book' },
  { w: 'deep', kind: 'real', pattern: 'ee', tiles: ['d', 'ee', 'p'], targetTileIdx: 1, options: ['dip', 'dap'], es: 'profundo', vowelSound: 'e_e' },
  { w: 'reef', kind: 'real', pattern: 'ee', tiles: ['r', 'ee', 'f'], targetTileIdx: 1, options: ['rif', 'rafe'], es: 'arrecife', vowelSound: 'e_e' },
  { w: 'sweep', kind: 'real', pattern: 'ee', tiles: ['sw', 'ee', 'p'], targetTileIdx: 1, options: ['swap', 'swipe'], es: 'barrer', vowelSound: 'e_e' },
  { w: 'wait', kind: 'real', pattern: 'ai', tiles: ['w', 'ai', 't'], targetTileIdx: 1, options: ['wet', 'wit'], es: 'esperar', vowelSound: 'a_e' },
  { w: 'chain', kind: 'real', pattern: 'ai', tiles: ['ch', 'ai', 'n'], targetTileIdx: 1, options: ['chin', 'chant'], es: 'cadena', vowelSound: 'a_e' },
  { w: 'sail', kind: 'real', pattern: 'ai', tiles: ['s', 'ai', 'l'], targetTileIdx: 1, options: ['sell', 'sill'], es: 'vela o navegar', vowelSound: 'a_e' },
  { w: 'spray', kind: 'real', pattern: 'ay', tiles: ['spr', 'ay'], targetTileIdx: 1, options: ['sprat', 'spree'], es: 'rociar', vowelSound: 'a_e' },
  { w: 'sway', kind: 'real', pattern: 'ay', tiles: ['sw', 'ay'], targetTileIdx: 1, options: ['swap', 'sweet'], es: 'balancearse', vowelSound: 'a_e' },
  { w: 'bright', kind: 'real', pattern: 'igh', tiles: ['br', 'igh', 't'], targetTileIdx: 1, options: ['vright', 'broat'], es: 'brillante', vowelSound: 'i_e' },
  { w: 'fight', kind: 'real', pattern: 'igh', tiles: ['f', 'igh', 't'], targetTileIdx: 1, options: ['fit', 'fate'], es: 'pelear o pelea', vowelSound: 'i_e' },
  { w: 'float', kind: 'real', pattern: 'oa', tiles: ['fl', 'oa', 't'], targetTileIdx: 1, options: ['flot', 'flat'], es: 'flotar', vowelSound: 'o_e' },
  { w: 'boat', kind: 'real', pattern: 'oa', tiles: ['b', 'oa', 't'], targetTileIdx: 1, options: ['voat', 'beet'], es: 'barco o bote', vowelSound: 'o_e' },
  { w: 'coast', kind: 'real', pattern: 'oa', tiles: ['c', 'oa', 'st'], targetTileIdx: 1, options: ['cost', 'cast'], es: 'costa', cognate: true, vowelSound: 'o_e' },
  { w: 'foam', kind: 'real', pattern: 'oa', tiles: ['f', 'oa', 'm'], targetTileIdx: 1, options: ['fom', 'fame'], es: 'espuma', vowelSound: 'o_e' },
  { w: 'cloud', kind: 'real', pattern: 'ou', tiles: ['cl', 'ou', 'd'], targetTileIdx: 1, options: ['clode', 'clad'], es: 'nube', vowelSound: 'ow_cow' },
  { w: 'sound', kind: 'real', pattern: 'ou', tiles: ['s', 'ou', 'nd'], targetTileIdx: 1, options: ['sond', 'sand'], es: 'sonido', vowelSound: 'ow_cow' },
  { w: 'shout', kind: 'real', pattern: 'ou', tiles: ['sh', 'ou', 't'], targetTileIdx: 1, options: ['chout', 'sheet'], es: 'gritar', vowelSound: 'ow_cow' },
  { w: 'south', kind: 'real', pattern: 'ou', tiles: ['s', 'ou', 'th'], targetTileIdx: 1, options: ['soath', 'seeth'], es: 'sur', vowelSound: 'ow_cow' },
  { w: 'voice', kind: 'real', pattern: 'oi', tiles: ['v', 'oi', 'ce'], targetTileIdx: 1, options: ['vose', 'vice'], es: 'voz', vowelSound: 'oi' },
  { w: 'point', kind: 'real', pattern: 'oi', tiles: ['p', 'oi', 'n', 't'], targetTileIdx: 1, options: ['pont', 'paint'], es: 'punto o señalar', vowelSound: 'oi' },
  { w: 'dawn', kind: 'real', pattern: 'aw', tiles: ['d', 'aw', 'n'], targetTileIdx: 1, options: ['down', 'dean'], es: 'amanecer', vowelSound: 'aw' },
  { w: 'hawk', kind: 'real', pattern: 'aw', tiles: ['h', 'aw', 'k'], targetTileIdx: 1, options: ['houk', 'hake'], es: 'halcón', vowelSound: 'aw' },
  { w: 'claw', kind: 'real', pattern: 'aw', tiles: ['cl', 'aw'], targetTileIdx: 1, options: ['clou', 'clay'], es: 'garra', vowelSound: 'aw' },
  { w: 'haul', kind: 'real', pattern: 'au', tiles: ['h', 'au', 'l'], targetTileIdx: 1, options: ['howl', 'hail'], es: 'arrastrar o cargar', vowelSound: 'aw' },
  { w: 'vault', kind: 'real', pattern: 'au', tiles: ['v', 'au', 'lt'], targetTileIdx: 1, options: ['bault', 'veelt'], es: 'bóveda', vowelSound: 'aw' },
  { w: 'crew', kind: 'real', pattern: 'ew', tiles: ['cr', 'ew'], targetTileIdx: 1, options: ['crow', 'cray'], es: 'tripulación o equipo', vowelSound: 'u_e_oo' },
  { w: 'threw', kind: 'real', pattern: 'ew', tiles: ['thr', 'ew'], targetTileIdx: 1, options: ['throw', 'three'], es: 'lanzó o tiró', vowelSound: 'u_e_oo' },
  { w: 'true', kind: 'real', pattern: 'ue', tiles: ['tr', 'ue'], targetTileIdx: 1, options: ['troe', 'tree'], es: 'verdadero o cierto', vowelSound: 'u_e_oo' },
  { w: 'blue', kind: 'real', pattern: 'ue', tiles: ['bl', 'ue'], targetTileIdx: 1, options: ['bloe', 'blay'], es: 'azul', vowelSound: 'u_e_oo' },
];

export const W4_L5_RUNES: WordEntry[] = [
  { w: 'cheel', kind: 'rune', pattern: 'ee', tiles: ['ch', 'ee', 'l'], targetTileIdx: 1, options: ['chil', 'chol'], azureRef: 'cheel', vowelSound: 'e_e' },
  { w: 'taist', kind: 'rune', pattern: 'ai', tiles: ['t', 'ai', 'st'], targetTileIdx: 1, options: ['tast', 'tist'], azureRef: 'taist', vowelSound: 'a_e' },
  { w: 'poaf', kind: 'rune', pattern: 'oa', tiles: ['p', 'oa', 'f'], targetTileIdx: 1, options: ['pof', 'paf'], azureRef: 'poaf', vowelSound: 'o_e' },
  { w: 'shoid', kind: 'rune', pattern: 'oi', tiles: ['sh', 'oi', 'd'], targetTileIdx: 1, options: ['shode', 'shade'], azureRef: 'shoid', vowelSound: 'oi' },
  { w: 'vight', kind: 'rune', pattern: 'igh', tiles: ['v', 'igh', 't'], targetTileIdx: 1, options: ['vit', 'vat'], azureRef: 'vight', vowelSound: 'i_e' },
  { w: 'croist', kind: 'rune', pattern: 'oi', tiles: ['cr', 'oi', 'st'], targetTileIdx: 1, options: ['crote', 'crate'], azureRef: 'croist', vowelSound: 'oi' },
  { w: 'snaif', kind: 'rune', pattern: 'ai', tiles: ['sn', 'ai', 'f'], targetTileIdx: 1, options: ['snaf', 'snif'], azureRef: 'snaif', vowelSound: 'a_e' },
  { w: 'sloam', kind: 'rune', pattern: 'oa', tiles: ['sl', 'oa', 'm'], targetTileIdx: 1, options: ['slom', 'slam'], azureRef: 'sloam', vowelSound: 'o_e' },
  { w: 'floik', kind: 'rune', pattern: 'oi', tiles: ['fl', 'oi', 'k'], targetTileIdx: 1, options: ['floke', 'flake'], azureRef: 'floik', vowelSound: 'oi' },
  { w: 'smaid', kind: 'rune', pattern: 'ai', tiles: ['sm', 'ai', 'd'], targetTileIdx: 1, options: ['smad', 'smid'], azureRef: 'smaid', vowelSound: 'a_e' },
  { w: 'smouch', kind: 'rune', pattern: 'ou', tiles: ['sm', 'ou', 'ch'], targetTileIdx: 1, options: ['smoach', 'smatch'], azureRef: 'smouch', vowelSound: 'ow_cow' },
  { w: 'droash', kind: 'rune', pattern: 'oa', tiles: ['dr', 'oa', 'sh'], targetTileIdx: 1, options: ['drosh', 'drash'], azureRef: 'droash', vowelSound: 'o_e' },
  { w: 'spawk', kind: 'rune', pattern: 'aw', tiles: ['sp', 'aw', 'k'], targetTileIdx: 1, options: ['spouk', 'spake'], azureRef: 'spawk', vowelSound: 'aw' },
  { w: 'sleen', kind: 'rune', pattern: 'ee', tiles: ['sl', 'ee', 'n'], targetTileIdx: 1, options: ['slin', 'slan'], azureRef: 'sleen', vowelSound: 'e_e' },
  { w: 'joat', kind: 'rune', pattern: 'oa', tiles: ['j', 'oa', 't'], targetTileIdx: 1, options: ['jot', 'jat'], azureRef: 'joat', vowelSound: 'o_e' },
  { w: 'leem', kind: 'rune', pattern: 'ee', tiles: ['l', 'ee', 'm'], targetTileIdx: 1, options: ['lim', 'lam'], azureRef: 'leem', vowelSound: 'e_e' },
  { w: 'snigh', kind: 'rune', pattern: 'igh', tiles: ['sn', 'igh'], targetTileIdx: 1, options: ['snig', 'snag'], azureRef: 'snigh', vowelSound: 'i_e' },
  { w: 'dreesh', kind: 'rune', pattern: 'ee', tiles: ['dr', 'ee', 'sh'], targetTileIdx: 1, options: ['drish', 'drosh'], azureRef: 'dreesh', vowelSound: 'e_e' },
  { w: 'ploon', kind: 'rune', pattern: 'oo', tiles: ['pl', 'oo', 'n'], targetTileIdx: 1, options: ['plone', 'plane'], azureRef: 'ploon', vowelSound: 'u_e_oo' },
  { w: 'sloof', kind: 'rune', pattern: 'oo', tiles: ['sl', 'oo', 'f'], targetTileIdx: 1, options: ['slofe', 'slafe'], azureRef: 'sloof', vowelSound: 'u_e_oo' },
  { w: 'throom', kind: 'rune', pattern: 'oo', tiles: ['thr', 'oo', 'm'], targetTileIdx: 1, options: ['throme', 'thrame'], azureRef: 'throom', vowelSound: 'u_e_oo' },
  { w: 'spoom', kind: 'rune', pattern: 'oo', tiles: ['sp', 'oo', 'm'], targetTileIdx: 1, options: ['spome', 'spame'], azureRef: 'spoom', vowelSound: 'u_e_oo' },
  { w: 'gloof', kind: 'rune', pattern: 'oo', tiles: ['gl', 'oo', 'f'], targetTileIdx: 1, options: ['glofe', 'glafe'], azureRef: 'gloof', vowelSound: 'u_e_oo' },
];

export const W4_L5_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'The Leviathan Deep',
    subtitle: 'World 4 · Level 5 Opening',
    beats: [
      {
        id: 'w4-l05-open-v1-1',
        image: '/src/assets/images/cutscene_w4_l5_opening_r1_1798653578480.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The Leviathan Deep. Read every ea, ow and oo team to hold the sunken shrine.',
        ],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'The Leviathan Deep Sealed',
    subtitle: 'World 4 · Level 5 Victory',
    beats: [
      {
        id: 'w4-l05-vic-v1-1',
        image: '/src/assets/images/cutscene_w3_l1_victory_1795720712044.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The Leviathan Deep is sealed. The sea went still.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Deep Fell',
    subtitle: 'World 4 · Level 5 Defeat',
    beats: [
      {
        id: 'w4-l05-def-v1-1',
        image: '/src/assets/images/cutscene_w4_defeat_r1_1798653578229.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the shrine. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

export const W4_LEVEL5: LevelConfig = {
  ...W4_LEVEL4,
  id: 'w4-l5',
  num: 5,
  name: 'The Leviathan Deep',
  // S-203: The Leviathan Deep map, two roads that never meet until the altar and two deep bays (waterPolys) for the Net Boat.
  backdropImage: '/src/assets/images/map_w4_l5_stormy_1797355872297.jpg',
  pathUv: [
    [0.081, 0.281],
    [0.066, 0.420],
    [0.082, 0.560],
    [0.095, 0.680],
    [0.100, 0.700],
    [0.108, 0.680],
    [0.144, 0.460],
    [0.181, 0.240],
    [0.187, 0.220],
    [0.193, 0.240],
    [0.230, 0.460],
    [0.267, 0.680],
    [0.273, 0.700],
    [0.279, 0.680],
    [0.317, 0.460],
    [0.354, 0.240],
    [0.360, 0.220],
    [0.366, 0.240],
    [0.391, 0.365],
    [0.415, 0.485],
    [0.426, 0.500],
    [0.485, 0.500],
    [0.500, 0.500],
  ],
  extraPathsUv: [
    [
      [0.960, 0.700],
      [0.930, 0.500],
      [0.905, 0.320],
      [0.900, 0.300],
      [0.894, 0.320],
      [0.857, 0.540],
      [0.819, 0.760],
      [0.813, 0.780],
      [0.807, 0.760],
      [0.770, 0.540],
      [0.733, 0.320],
      [0.727, 0.300],
      [0.721, 0.320],
      [0.684, 0.540],
      [0.646, 0.760],
      [0.640, 0.780],
      [0.634, 0.760],
      [0.609, 0.638],
      [0.585, 0.515],
      [0.574, 0.500],
      [0.515, 0.500],
      [0.500, 0.500],
    ],
  ],
  riftUv: [0.081, 0.281],
  extraRiftsUv: [[0.960, 0.700]],
  campUv: [0.500, 0.500],
  wardenUv: [0.362, 0.605],
  riverUv: [],
  waterPolys: [
    {
      points: [
        [0.398, 0.000],
        [0.640, 0.000],
        [0.634, 0.045],
        [0.610, 0.095],
        [0.588, 0.145],
        [0.576, 0.195],
        [0.556, 0.232],
        [0.528, 0.266],
        [0.500, 0.282],
        [0.470, 0.260],
        [0.452, 0.215],
        [0.440, 0.160],
        [0.452, 0.105],
        [0.438, 0.055],
      ],
      label: 'North bay',
    },
    {
      points: [
        [0.382, 1.000],
        [0.398, 0.925],
        [0.416, 0.875],
        [0.436, 0.822],
        [0.458, 0.775],
        [0.482, 0.742],
        [0.505, 0.730],
        [0.532, 0.745],
        [0.550, 0.785],
        [0.560, 0.840],
        [0.570, 0.892],
        [0.606, 0.935],
        [0.620, 1.000],
      ],
      label: 'South bay',
    },
  ],
  noBuildPolys: [
    {
      points: [
        [0.422, 0.295],
        [0.455, 0.295],
        [0.478, 0.372],
        [0.530, 0.372],
        [0.548, 0.305],
        [0.582, 0.312],
        [0.635, 0.420],
        [0.615, 0.468],
        [0.576, 0.468],
        [0.575, 0.565],
        [0.588, 0.610],
        [0.550, 0.695],
        [0.525, 0.672],
        [0.460, 0.648],
        [0.442, 0.675],
        [0.392, 0.605],
        [0.374, 0.505],
        [0.430, 0.405],
      ],
      label: 'Drowned shrine altar and pillars',
    },
    {
      points: [
        [0.000, 0.000],
        [0.088, 0.000],
        [0.085, 0.140],
        [0.120, 0.245],
        [0.118, 0.345],
        [0.062, 0.392],
        [0.048, 0.465],
        [0.052, 0.590],
        [0.000, 0.600],
      ],
      label: 'West cliff and sea cave',
    },
    {
      points: [
        [1.000, 0.460],
        [1.000, 1.000],
        [0.680, 1.000],
        [0.710, 0.875],
        [0.728, 0.805],
        [0.775, 0.822],
        [0.822, 0.816],
        [0.855, 0.765],
        [0.876, 0.640],
        [0.892, 0.555],
        [0.938, 0.595],
        [0.965, 0.635],
        [0.978, 0.520],
      ],
      label: 'Wrecked ship and east reef',
    },
  ],
  headline: 'Hold the Leviathan Deep',
  description:
    'A drowned sea shrine at low tide, where the rift opens on two shores. Hold the broken altar while you read the vowel teams ea, ow and oo, each with two sounds.',
  wordsSummary: 'vowel teams ea, ow and oo, each with two sounds, with every team you know, plus runes',
  rewardSummary: 'The Leviathan Deep sealed',
  nextLevelId: 'w5-l1',
  vowels: ['ea', 'ow', 'oo'],
  runeRate: 0.30,
  realWords: W4_L5_REAL_WORDS,
  runes: W4_L5_RUNES,
  cutscenes: W4_L5_CUTSCENES,
};

// S-206 (Dec 13, 2026, Claude): The Leviathan Deep's own waves, health and towers. DRAFT: set on the brief's sketched roads with
// the Lab's winning plans, without the Net Boat (the robot has no water spots yet); Claude sets final health on the traced roads at
// stage 6. Both rifts from Wave 1; every group alternates rifts except the Pirate Wraiths and the Leviathan, which come only from
// the east rift (path 1). The first Pirate Wraith comes alone at the end of Wave 1 and the first Eel Strike alone at the end of
// Wave 2. The Leviathan comes only in the Final Wave. Labels are for the Balance Lab. separateRoads tells the Lab robot the two
// roads never meet. The Net Boat joins the tower list; both its specialties are open. Do not change without Claude.
W4_LEVEL5.startCrystals = 700;
W4_LEVEL5.defenders = [...W4_LEVEL4.defenders, 'net'];
W4_LEVEL5.separateRoads = true;
W4_LEVEL5.waves = [
  { hp: 1.12, label: 'intro', groups: [
      { type: 'reefcrab', count: 5, gap: 2.2, path: 'both' },
      { type: 'gullswarm', count: 6, gap: 0.5, delay: 4, path: 'both' },
      { type: 'piratewraith', count: 1, gap: 1, delay: 9, path: 1 },
  ] },
  { hp: 1.3, label: 'intro', groups: [
      { type: 'mirrorcrab', count: 5, gap: 2.2, path: 'both' },
      { type: 'piratewraith', count: 2, gap: 2, delay: 3, path: 1 },
      { type: 'barnaclebrute', count: 2, gap: 3, delay: 6, path: 'both' },
      { type: 'tiderunner', count: 4, gap: 0.6, delay: 10, path: 'both' },
      { type: 'eelstrike', count: 1, gap: 1, delay: 15, path: 1 },
  ] },
  { hp: 1.5, label: 'normal', groups: [
      { type: 'barnaclebrute', count: 4, gap: 2.4, path: 'both' },
      { type: 'piratewraith', count: 2, gap: 1.8, delay: 3, path: 1 },
      { type: 'siren', count: 3, gap: 2.4, delay: 6, path: 'both' },
      { type: 'jellydrifter', count: 5, gap: 1.4, delay: 9, path: 'both' },
      { type: 'eelstrike', count: 4, gap: 0.7, delay: 12, path: 'both' },
  ] },
  { hp: 1.74, label: 'test', groups: [
      { type: 'reefcrab', count: 6, gap: 2, path: 'both' },
      { type: 'deeplurker', count: 2, gap: 4, delay: 3, path: 'both' },
      { type: 'piratewraith', count: 2, gap: 1.6, delay: 7, path: 1 },
      { type: 'eelstrike', count: 8, gap: 0.6, delay: 11, path: 'both' },
  ] },
  { hp: 2, label: 'normal', groups: [
      { type: 'mirrorcrab', count: 7, gap: 1.8, path: 'both' },
      { type: 'barnaclebrute', count: 5, gap: 2.2, delay: 3, path: 'both' },
      { type: 'piratewraith', count: 3, gap: 1.5, delay: 6, path: 1 },
      { type: 'siren', count: 4, gap: 2, delay: 9, path: 'both' },
      { type: 'gullswarm', count: 12, gap: 0.4, delay: 12, path: 'both' },
      { type: 'eelstrike', count: 4, gap: 0.6, delay: 15, path: 'both' },
  ] },
  { hp: 2.28, label: 'spike', groups: [
      { type: 'barnaclebrute', count: 6, gap: 2, path: 'both' },
      { type: 'jellydrifter', count: 8, gap: 1.2, delay: 3, path: 'both' },
      { type: 'deeplurker', count: 2, gap: 4, delay: 6, path: 'both' },
      { type: 'piratewraith', count: 4, gap: 1.4, delay: 10, path: 1 },
      { type: 'tiderunner', count: 6, gap: 0.45, delay: 13, path: 'both' },
      { type: 'eelstrike', count: 6, gap: 0.6, delay: 16, path: 'both' },
  ] },
  { hp: 2.55, label: 'spike', groups: [
      { type: 'leviathan', count: 1, gap: 1, path: 1, finalOnly: true },
      { type: 'siren', count: 4, gap: 2, delay: 4, path: 'both' },
      { type: 'barnaclebrute', count: 6, gap: 2, delay: 7, path: 'both' },
      { type: 'piratewraith', count: 4, gap: 1.3, delay: 10, path: 1 },
      { type: 'deeplurker', count: 2, gap: 4, delay: 14, path: 'both' },
      { type: 'eelstrike', count: 6, gap: 0.6, delay: 12, path: 'both' },
  ] },
];
W4_LEVEL5.wavesByDifficulty = undefined;
W4_LEVEL5.countScale = undefined;
// S-208: Expert 0.20 from Mr. Scott's dial tests (Dec 13): won at 174% with the Anchor at 9 of 20.
// S-212 (Mr. Scott, Dec 13): Normal 0.16, Hard 0.14, Expert 0.18 after the smart-plan trial. Expert is judged with a
// 95% reader. Easy stays 0.06.
W4_LEVEL5.balance = { easy: 0.06, normal: 0.16, hard: 0.14, expert: 0.18 };

// ---------------------------------------------------------------------------
// World 5 · Level 1: Cinder Gate (locks ar and or, the first vowels with r)
// Word list by Claude (S-233). Do not change a word, rune or choice without Claude.
// for is never offered against four or fore, and or never against oar or ore: they sound the same.
// Until the World sitting it borrows Barnacle Wreck's map, towers, waves and health (stand-in, like S-201).
// ---------------------------------------------------------------------------
// Written by tools/studio-tests/w5l1_list.py --ts. Copy exactly; do not retype, reorder or fix any row.
export const W5_L1_REAL_WORDS: WordEntry[] = [
  { w: 'part', kind: 'real', pattern: 'ar', tiles: ['p', 'ar', 't'], targetTileIdx: 1, options: ['port', 'purt'], es: 'parte', vowelSound: 'ar' },
  { w: 'start', kind: 'real', pattern: 'ar', tiles: ['st', 'ar', 't'], targetTileIdx: 1, options: ['stort', 'sturt'], es: 'empezar o comienzo', vowelSound: 'ar' },
  { w: 'hard', kind: 'real', pattern: 'ar', tiles: ['h', 'ar', 'd'], targetTileIdx: 1, options: ['hord', 'hurd'], es: 'duro o difícil', vowelSound: 'ar' },
  { w: 'far', kind: 'real', pattern: 'ar', tiles: ['f', 'ar'], targetTileIdx: 1, options: ['for', 'fur'], es: 'lejos', vowelSound: 'ar' },
  { w: 'car', kind: 'real', pattern: 'ar', tiles: ['c', 'ar'], targetTileIdx: 1, options: ['cor', 'cur'], es: 'carro o coche', vowelSound: 'ar' },
  { w: 'large', kind: 'real', pattern: 'ar', tiles: ['l', 'ar', 'ge'], targetTileIdx: 1, options: ['lorge', 'lurge'], es: 'grande', vowelSound: 'ar' },
  { w: 'art', kind: 'real', pattern: 'ar', tiles: ['ar', 't'], targetTileIdx: 0, options: ['ort', 'urt'], es: 'arte', cognate: true, vowelSound: 'ar' },
  { w: 'march', kind: 'real', pattern: 'ar', tiles: ['m', 'ar', 'ch'], targetTileIdx: 1, options: ['marsh', 'murch'], es: 'marchar', cognate: true, vowelSound: 'ar' },
  { w: 'star', kind: 'real', pattern: 'ar', tiles: ['st', 'ar'], targetTileIdx: 1, options: ['stor', 'stur'], es: 'estrella', vowelSound: 'ar' },
  { w: 'park', kind: 'real', pattern: 'ar', tiles: ['p', 'ar', 'k'], targetTileIdx: 1, options: ['pork', 'purk'], es: 'parque o estacionar', vowelSound: 'ar' },
  { w: 'mark', kind: 'real', pattern: 'ar', tiles: ['m', 'ar', 'k'], targetTileIdx: 1, options: ['mork', 'murk'], es: 'marca o marcar', vowelSound: 'ar' },
  { w: 'card', kind: 'real', pattern: 'ar', tiles: ['c', 'ar', 'd'], targetTileIdx: 1, options: ['cord', 'curd'], es: 'tarjeta o carta', vowelSound: 'ar' },
  { w: 'dark', kind: 'real', pattern: 'ar', tiles: ['d', 'ar', 'k'], targetTileIdx: 1, options: ['durk', 'dack'], es: 'oscuro', vowelSound: 'ar' },
  { w: 'charge', kind: 'real', pattern: 'ar', tiles: ['ch', 'ar', 'ge'], targetTileIdx: 1, options: ['sharge', 'churge'], es: 'cargar o atacar', vowelSound: 'ar' },
  { w: 'bar', kind: 'real', pattern: 'ar', tiles: ['b', 'ar'], targetTileIdx: 1, options: ['var', 'bur'], es: 'barra', vowelSound: 'ar' },
  { w: 'smart', kind: 'real', pattern: 'ar', tiles: ['sm', 'ar', 't'], targetTileIdx: 1, options: ['smort', 'smurt'], es: 'listo o inteligente', vowelSound: 'ar' },
  { w: 'farm', kind: 'real', pattern: 'ar', tiles: ['f', 'ar', 'm'], targetTileIdx: 1, options: ['form', 'furm'], es: 'granja', vowelSound: 'ar' },
  { w: 'arm', kind: 'real', pattern: 'ar', tiles: ['ar', 'm'], targetTileIdx: 0, options: ['orm', 'urm'], es: 'brazo', vowelSound: 'ar' },
  { w: 'yard', kind: 'real', pattern: 'ar', tiles: ['y', 'ar', 'd'], targetTileIdx: 1, options: ['yord', 'yurd'], es: 'patio o yarda', vowelSound: 'ar' },
  { w: 'sharp', kind: 'real', pattern: 'ar', tiles: ['sh', 'ar', 'p'], targetTileIdx: 1, options: ['charp', 'shurp'], es: 'afilado', vowelSound: 'ar' },
  { w: 'chart', kind: 'real', pattern: 'ar', tiles: ['ch', 'ar', 't'], targetTileIdx: 1, options: ['chort', 'churt'], es: 'gráfica o tabla', vowelSound: 'ar' },
  { w: 'harm', kind: 'real', pattern: 'ar', tiles: ['h', 'ar', 'm'], targetTileIdx: 1, options: ['horm', 'hurm'], es: 'daño o dañar', vowelSound: 'ar' },
  { w: 'charm', kind: 'real', pattern: 'ar', tiles: ['ch', 'ar', 'm'], targetTileIdx: 1, options: ['sharm', 'churm'], es: 'encanto o amuleto', vowelSound: 'ar' },
  { w: 'shark', kind: 'real', pattern: 'ar', tiles: ['sh', 'ar', 'k'], targetTileIdx: 1, options: ['chark', 'shurk'], es: 'tiburón', vowelSound: 'ar' },
  { w: 'spark', kind: 'real', pattern: 'ar', tiles: ['sp', 'ar', 'k'], targetTileIdx: 1, options: ['spork', 'spurk'], es: 'chispa', vowelSound: 'ar' },
  { w: 'barn', kind: 'real', pattern: 'ar', tiles: ['b', 'ar', 'n'], targetTileIdx: 1, options: ['born', 'burn'], es: 'granero', vowelSound: 'ar' },
  { w: 'arch', kind: 'real', pattern: 'ar', tiles: ['ar', 'ch'], targetTileIdx: 0, options: ['orch', 'urch'], es: 'arco', vowelSound: 'ar' },
  { w: 'scar', kind: 'real', pattern: 'ar', tiles: ['sc', 'ar'], targetTileIdx: 1, options: ['scor', 'scur'], es: 'cicatriz', vowelSound: 'ar' },
  { w: 'scarf', kind: 'real', pattern: 'ar', tiles: ['sc', 'ar', 'f'], targetTileIdx: 1, options: ['scorf', 'scurf'], es: 'bufanda', vowelSound: 'ar' },
  { w: 'carve', kind: 'real', pattern: 'ar', tiles: ['c', 'ar', 've'], targetTileIdx: 1, options: ['corve', 'curve'], es: 'tallar', vowelSound: 'ar' },
  { w: 'for', kind: 'real', pattern: 'or', tiles: ['f', 'or'], targetTileIdx: 1, options: ['far', 'fur'], es: 'para o por', vowelSound: 'or' },
  { w: 'or', kind: 'real', pattern: 'or', tiles: ['or'], targetTileIdx: 0, options: ['ar', 'ur'], es: 'o', vowelSound: 'or' },
  { w: 'north', kind: 'real', pattern: 'or', tiles: ['n', 'or', 'th'], targetTileIdx: 1, options: ['narth', 'nurth'], es: 'norte', cognate: true, vowelSound: 'or' },
  { w: 'short', kind: 'real', pattern: 'or', tiles: ['sh', 'or', 't'], targetTileIdx: 1, options: ['chort', 'shurt'], es: 'corto o bajo', vowelSound: 'or' },
  { w: 'form', kind: 'real', pattern: 'or', tiles: ['f', 'or', 'm'], targetTileIdx: 1, options: ['farm', 'furm'], es: 'forma o formar', cognate: true, vowelSound: 'or' },
  { w: 'force', kind: 'real', pattern: 'or', tiles: ['f', 'or', 'ce'], targetTileIdx: 1, options: ['farce', 'furce'], es: 'fuerza', cognate: true, vowelSound: 'or' },
  { w: 'sort', kind: 'real', pattern: 'or', tiles: ['s', 'or', 't'], targetTileIdx: 1, options: ['sart', 'surt'], es: 'clasificar o tipo', vowelSound: 'or' },
  { w: 'born', kind: 'real', pattern: 'or', tiles: ['b', 'or', 'n'], targetTileIdx: 1, options: ['vorn', 'burn'], es: 'nacido', vowelSound: 'or' },
  { w: 'port', kind: 'real', pattern: 'or', tiles: ['p', 'or', 't'], targetTileIdx: 1, options: ['part', 'purt'], es: 'puerto', cognate: true, vowelSound: 'or' },
  { w: 'sport', kind: 'real', pattern: 'or', tiles: ['sp', 'or', 't'], targetTileIdx: 1, options: ['spart', 'spurt'], es: 'deporte', cognate: true, vowelSound: 'or' },
  { w: 'storm', kind: 'real', pattern: 'or', tiles: ['st', 'or', 'm'], targetTileIdx: 1, options: ['starm', 'sturm'], es: 'tormenta', vowelSound: 'or' },
  { w: 'fort', kind: 'real', pattern: 'or', tiles: ['f', 'or', 't'], targetTileIdx: 1, options: ['furt', 'fot'], es: 'fuerte o fortaleza', cognate: true, vowelSound: 'or' },
  { w: 'forth', kind: 'real', pattern: 'or', tiles: ['f', 'or', 'th'], targetTileIdx: 1, options: ['farth', 'furth'], es: 'adelante', vowelSound: 'or' },
  { w: 'corn', kind: 'real', pattern: 'or', tiles: ['c', 'or', 'n'], targetTileIdx: 1, options: ['carn', 'curn'], es: 'maíz', vowelSound: 'or' },
  { w: 'horn', kind: 'real', pattern: 'or', tiles: ['h', 'or', 'n'], targetTileIdx: 1, options: ['harn', 'hurn'], es: 'cuerno o bocina', vowelSound: 'or' },
  { w: 'torn', kind: 'real', pattern: 'or', tiles: ['t', 'or', 'n'], targetTileIdx: 1, options: ['tarn', 'turn'], es: 'roto o rasgado', vowelSound: 'or' },
  { w: 'fork', kind: 'real', pattern: 'or', tiles: ['f', 'or', 'k'], targetTileIdx: 1, options: ['vork', 'foke'], es: 'tenedor', vowelSound: 'or' },
  { w: 'cord', kind: 'real', pattern: 'or', tiles: ['c', 'or', 'd'], targetTileIdx: 1, options: ['card', 'curd'], es: 'cuerda o cable', vowelSound: 'or' },
  { w: 'porch', kind: 'real', pattern: 'or', tiles: ['p', 'or', 'ch'], targetTileIdx: 1, options: ['parch', 'purch'], es: 'porche o portal', vowelSound: 'or' },
  { w: 'horse', kind: 'real', pattern: 'or', tiles: ['h', 'or', 'se'], targetTileIdx: 1, options: ['house', 'hurse'], es: 'caballo', vowelSound: 'or' },
  { w: 'forge', kind: 'real', pattern: 'or', tiles: ['f', 'or', 'ge'], targetTileIdx: 1, options: ['farge', 'furge'], es: 'forja o forjar', vowelSound: 'or' },
  { w: 'torch', kind: 'real', pattern: 'or', tiles: ['t', 'or', 'ch'], targetTileIdx: 1, options: ['tarch', 'turch'], es: 'antorcha', vowelSound: 'or' },
  { w: 'cork', kind: 'real', pattern: 'or', tiles: ['c', 'or', 'k'], targetTileIdx: 1, options: ['cark', 'curk'], es: 'corcho', vowelSound: 'or' },
  { w: 'thorn', kind: 'real', pattern: 'or', tiles: ['th', 'or', 'n'], targetTileIdx: 1, options: ['tharn', 'thurn'], es: 'espina', vowelSound: 'or' },
  { w: 'scorn', kind: 'real', pattern: 'or', tiles: ['sc', 'or', 'n'], targetTileIdx: 1, options: ['scarn', 'scurn'], es: 'desprecio', vowelSound: 'or' },
  { w: 'snort', kind: 'real', pattern: 'or', tiles: ['sn', 'or', 't'], targetTileIdx: 1, options: ['snart', 'snurt'], es: 'resoplar', vowelSound: 'or' },
  { w: 'orb', kind: 'real', pattern: 'or', tiles: ['or', 'b'], targetTileIdx: 0, options: ['arb', 'urb'], es: 'orbe o esfera', vowelSound: 'or' },
  { w: 'norm', kind: 'real', pattern: 'or', tiles: ['n', 'or', 'm'], targetTileIdx: 1, options: ['narm', 'nurm'], es: 'norma', cognate: true, vowelSound: 'or' },
  { w: 'stork', kind: 'real', pattern: 'or', tiles: ['st', 'or', 'k'], targetTileIdx: 1, options: ['stark', 'sturk'], es: 'cigüeña', vowelSound: 'or' },
  { w: 'lord', kind: 'real', pattern: 'or', tiles: ['l', 'or', 'd'], targetTileIdx: 1, options: ['lard', 'lurd'], es: 'señor', vowelSound: 'or' },
];

export const W5_L1_RUNES: WordEntry[] = [
  { w: 'larm', kind: 'rune', pattern: 'ar', tiles: ['l', 'ar', 'm'], targetTileIdx: 1, options: ['lorm', 'lurm'], azureRef: 'larm', vowelSound: 'ar', noSpeak: true },
  { w: 'blorsh', kind: 'rune', pattern: 'or', tiles: ['bl', 'or', 'sh'], targetTileIdx: 1, options: ['blarsh', 'blursh'], azureRef: 'blorsh', vowelSound: 'or', noSpeak: true },
  { w: 'jarth', kind: 'rune', pattern: 'ar', tiles: ['j', 'ar', 'th'], targetTileIdx: 1, options: ['jorth', 'jurth'], azureRef: 'jarth', vowelSound: 'ar', noSpeak: true },
  { w: 'brorf', kind: 'rune', pattern: 'or', tiles: ['br', 'or', 'f'], targetTileIdx: 1, options: ['brarf', 'brurf'], azureRef: 'brorf', vowelSound: 'or', noSpeak: true },
  { w: 'grorch', kind: 'rune', pattern: 'or', tiles: ['gr', 'or', 'ch'], targetTileIdx: 1, options: ['grorsh', 'grurch'], azureRef: 'grorch', vowelSound: 'or', noSpeak: true },
  { w: 'drarp', kind: 'rune', pattern: 'ar', tiles: ['dr', 'ar', 'p'], targetTileIdx: 1, options: ['drorp', 'drurp'], azureRef: 'drarp', vowelSound: 'ar', noSpeak: true },
  { w: 'grarch', kind: 'rune', pattern: 'ar', tiles: ['gr', 'ar', 'ch'], targetTileIdx: 1, options: ['grarsh', 'grurch'], azureRef: 'grarch', vowelSound: 'ar', noSpeak: true },
  { w: 'shork', kind: 'rune', pattern: 'or', tiles: ['sh', 'or', 'k'], targetTileIdx: 1, options: ['chork', 'shurk'], azureRef: 'shork', vowelSound: 'or', noSpeak: true },
  { w: 'plarth', kind: 'rune', pattern: 'ar', tiles: ['pl', 'ar', 'th'], targetTileIdx: 1, options: ['plorth', 'plurth'], azureRef: 'plarth', vowelSound: 'ar', noSpeak: true },
  { w: 'clorb', kind: 'rune', pattern: 'or', tiles: ['cl', 'or', 'b'], targetTileIdx: 1, options: ['clarb', 'clurb'], azureRef: 'clorb', vowelSound: 'or', noSpeak: true },
  { w: 'slarb', kind: 'rune', pattern: 'ar', tiles: ['sl', 'ar', 'b'], targetTileIdx: 1, options: ['slorb', 'slurb'], azureRef: 'slarb', vowelSound: 'ar', noSpeak: true },
  { w: 'slarsh', kind: 'rune', pattern: 'ar', tiles: ['sl', 'ar', 'sh'], targetTileIdx: 1, options: ['slorsh', 'slursh'], azureRef: 'slarsh', vowelSound: 'ar', noSpeak: true },
  { w: 'flark', kind: 'rune', pattern: 'ar', tiles: ['fl', 'ar', 'k'], targetTileIdx: 1, options: ['flork', 'flurk'], azureRef: 'flark', vowelSound: 'ar', noSpeak: true },
  { w: 'thord', kind: 'rune', pattern: 'or', tiles: ['th', 'or', 'd'], targetTileIdx: 1, options: ['thard', 'thurd'], azureRef: 'thord', vowelSound: 'or', noSpeak: true },
];

export const W5_L1_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Cinder Gate',
    subtitle: 'World 5 · Level 1 Opening',
    beats: [
      {
        id: 'w5-l01-open-v1-1',
        image: '/src/assets/images/cutscene_w5_l1_opening_r1_1798654490415.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Cinder Gate. Read every ar and or word to hold the dark arch.',
        ],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Cinder Gate Sealed',
    subtitle: 'World 5 · Level 1 Victory',
    beats: [
      {
        id: 'w5-l01-vic-v1-1',
        image: '/src/assets/images/cutscene_w5_l1_victory_r1_1798654412081.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Cinder Gate is sealed. The arch stands.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Gate Fell',
    subtitle: 'World 5 · Level 1 Defeat',
    beats: [
      {
        id: 'w5-l01-def-v1-1',
        image: '/src/assets/images/cutscene_w5_defeat_r1_1798654886590.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the gate. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

// S-238: Cinder Gate's own battle (Claude, Dec 15; Lab runs on the traced map, tools/power-plan/step9w5l1 in the director's
// repo). Seven waves. Both rifts from Wave 1. One Magma Slug comes alone at the end of Wave 1 (road A) and the first four
// Ash Imps come alone at the end of Wave 2 (road B). Easy has the same waves with half the flocks (Ash Imps and Gull
// Swarms). Health is set with smart plans; the robot is a floor alarm only. Labels are for the Balance Lab.
// Do not change a number without Claude.
const W5_L1_WAVES: WaveDef[] = [
  { hp: 1.0, label: 'intro', groups: [
      { type: 'tiderunner', count: 8, gap: 0.9, path: 'both' },
      { type: 'barnaclebrute', count: 3, gap: 1.3, delay: 2.2, path: 'both' },
      { type: 'magmaslug', count: 1, gap: 1.3, delay: 8.2, path: 0 },
  ] },
  { hp: 1.18, label: 'intro', groups: [
      { type: 'magmaslug', count: 3, gap: 1.3, path: 'both' },
      { type: 'tiderunner', count: 6, gap: 0.9, delay: 2.2, path: 'both' },
      { type: 'barnaclebrute', count: 2, gap: 1.3, delay: 4.4, path: 'both' },
      { type: 'gullswarm', count: 6, gap: 0.5, delay: 6.6, path: 'both' },
      { type: 'ashimp', count: 4, gap: 0.5, delay: 12.6, path: 1 },
  ] },
  { hp: 1.4, label: 'normal', groups: [
      { type: 'magmaslug', count: 4, gap: 1.3, path: 'both' },
      { type: 'ashimp', count: 5, gap: 0.5, delay: 2.2, path: 'both' },
      { type: 'tiderunner', count: 6, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'barnaclebrute', count: 3, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'gullswarm', count: 4, gap: 0.5, delay: 8.8, path: 'both' },
  ] },
  { hp: 1.65, label: 'normal', groups: [
      { type: 'magmaslug', count: 5, gap: 1.3, path: 'both' },
      { type: 'ashimp', count: 6, gap: 0.5, delay: 2.2, path: 'both' },
      { type: 'tiderunner', count: 8, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'barnaclebrute', count: 4, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'gullswarm', count: 6, gap: 0.5, delay: 8.8, path: 'both' },
  ] },
  { hp: 1.95, label: 'test', groups: [
      { type: 'magmaslug', count: 6, gap: 1.3, path: 'both' },
      { type: 'ashimp', count: 7, gap: 0.5, delay: 2.2, path: 'both' },
      { type: 'tiderunner', count: 9, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'barnaclebrute', count: 5, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'gullswarm', count: 6, gap: 0.5, delay: 8.8, path: 'both' },
  ] },
  { hp: 2.25, label: 'spike', groups: [
      { type: 'magmaslug', count: 7, gap: 1.3, path: 'both' },
      { type: 'ashimp', count: 8, gap: 0.5, delay: 2.2, path: 'both' },
      { type: 'tiderunner', count: 10, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'barnaclebrute', count: 6, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'gullswarm', count: 8, gap: 0.5, delay: 8.8, path: 'both' },
  ] },
  { hp: 2.6, label: 'spike', groups: [
      { type: 'magmaslug', count: 8, gap: 1.3, path: 'both' },
      { type: 'ashimp', count: 10, gap: 0.5, delay: 2.2, path: 'both' },
      { type: 'tiderunner', count: 12, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'barnaclebrute', count: 6, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'gullswarm', count: 8, gap: 0.5, delay: 8.8, path: 'both' },
  ] },
];
const W5_L1_WAVES_EASY: WaveDef[] = [
  { hp: 1.0, label: 'intro', groups: [
      { type: 'tiderunner', count: 8, gap: 0.9, path: 'both' },
      { type: 'barnaclebrute', count: 3, gap: 1.3, delay: 2.2, path: 'both' },
      { type: 'magmaslug', count: 1, gap: 1.3, delay: 8.2, path: 0 },
  ] },
  { hp: 1.18, label: 'intro', groups: [
      { type: 'magmaslug', count: 3, gap: 1.3, path: 'both' },
      { type: 'tiderunner', count: 6, gap: 0.9, delay: 2.2, path: 'both' },
      { type: 'barnaclebrute', count: 2, gap: 1.3, delay: 4.4, path: 'both' },
      { type: 'gullswarm', count: 3, gap: 0.5, delay: 6.6, path: 'both' },
      { type: 'ashimp', count: 2, gap: 0.5, delay: 12.6, path: 1 },
  ] },
  { hp: 1.4, label: 'normal', groups: [
      { type: 'magmaslug', count: 4, gap: 1.3, path: 'both' },
      { type: 'ashimp', count: 3, gap: 0.5, delay: 2.2, path: 'both' },
      { type: 'tiderunner', count: 6, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'barnaclebrute', count: 3, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'gullswarm', count: 3, gap: 0.5, delay: 8.8, path: 'both' },
  ] },
  { hp: 1.65, label: 'normal', groups: [
      { type: 'magmaslug', count: 5, gap: 1.3, path: 'both' },
      { type: 'ashimp', count: 3, gap: 0.5, delay: 2.2, path: 'both' },
      { type: 'tiderunner', count: 8, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'barnaclebrute', count: 4, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'gullswarm', count: 3, gap: 0.5, delay: 8.8, path: 'both' },
  ] },
  { hp: 1.95, label: 'test', groups: [
      { type: 'magmaslug', count: 6, gap: 1.3, path: 'both' },
      { type: 'ashimp', count: 4, gap: 0.5, delay: 2.2, path: 'both' },
      { type: 'tiderunner', count: 9, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'barnaclebrute', count: 5, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'gullswarm', count: 3, gap: 0.5, delay: 8.8, path: 'both' },
  ] },
  { hp: 2.25, label: 'spike', groups: [
      { type: 'magmaslug', count: 7, gap: 1.3, path: 'both' },
      { type: 'ashimp', count: 4, gap: 0.5, delay: 2.2, path: 'both' },
      { type: 'tiderunner', count: 10, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'barnaclebrute', count: 6, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'gullswarm', count: 4, gap: 0.5, delay: 8.8, path: 'both' },
  ] },
  { hp: 2.6, label: 'spike', groups: [
      { type: 'magmaslug', count: 8, gap: 1.3, path: 'both' },
      { type: 'ashimp', count: 5, gap: 0.5, delay: 2.2, path: 'both' },
      { type: 'tiderunner', count: 12, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'barnaclebrute', count: 6, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'gullswarm', count: 4, gap: 0.5, delay: 8.8, path: 'both' },
  ] },
];

export const W5_LEVEL1: LevelConfig = {
  ...W4_LEVEL4,
  id: 'w5-l1',
  worldId: 'w5',
  num: 1,
  worldName: 'World 5: The Ashfall Caldera',
  name: 'Cinder Gate',
  headline: 'Hold Cinder Gate',
  description:
    'A gate in the side of a volcano, where two roads cross over the lava. Hold the dark arch while you read words with ar and or.',
  wordsSummary: 'ar and or, the first vowels with r, with the blends and digraphs you know, plus runes',
  rewardSummary: 'Cinder Gate sealed',
  nextLevelId: 'w5-l2',
  vowels: ['ar', 'or'],
  runeRate: 0.25,
  realWords: W5_L1_REAL_WORDS,
  runes: W5_L1_RUNES,
  cutscenes: W5_L1_CUTSCENES,
  // S-237: Cinder Gate's own map, traced by Claude from the painting (1600 x 900; docs/BRIEF-W5-L1.md section 1b in the
  // director's repo). Two roads: road A from the west rift, road B from the east rift. They cross on the bridges over the
  // two lava pools and meet at the Anchor. Lava: no tower (noBuildPolys). Bridges: no trail defender (bridgePolys).
  // Do not move a point without Claude: health is set on these roads.
  backdropImage: '/src/assets/images/map_w5_l1_cinder_gate_1797305116088.jpg',
  pathUv: [[0.04, 0.3], [0.085, 0.24], [0.1802, 0.2135], [0.2199, 0.2118], [0.3891, 0.2442], [0.4262, 0.2662], [0.5638, 0.4118], [0.5998, 0.4177], [0.6612, 0.3773], [0.68, 0.4006], [0.68, 0.5454], [0.6613, 0.5683], [0.6017, 0.5277], [0.566, 0.5338], [0.429, 0.6852], [0.3982, 0.7187], [0.3798, 0.7383], [0.3765, 0.7755], [0.3905, 0.8055], [0.4207, 0.8344], [0.5, 0.86]],
  extraPathsUv: [[[0.96, 0.3], [0.915, 0.24], [0.8198, 0.2135], [0.7801, 0.2123], [0.6159, 0.2477], [0.5784, 0.269], [0.4316, 0.411], [0.3952, 0.4156], [0.3388, 0.3784], [0.3203, 0.4016], [0.3217, 0.5464], [0.3405, 0.5684], [0.4015, 0.5236], [0.4368, 0.5292], [0.5662, 0.6768], [0.5983, 0.7134], [0.6187, 0.7366], [0.6235, 0.7762], [0.6095, 0.8058], [0.5793, 0.8344], [0.5, 0.86]]],
  riftUv: [0.04, 0.3],
  extraRiftsUv: [[0.96, 0.3]],
  campUv: [0.5, 0.86],
  wardenUv: [0.5, 0.72],
  riverUv: [],
  noBuildZones: [],
  noBuildPolys: [
    { label: 'Upper lava pool', points: [[0.5, 0.2404], [0.53, 0.2737], [0.57, 0.335], [0.53, 0.4041], [0.5, 0.4348], [0.47, 0.4041], [0.43, 0.335], [0.47, 0.2737]] },
    { label: 'Lower lava pool', points: [[0.5, 0.5064], [0.53, 0.5371], [0.57, 0.5972], [0.53, 0.6624], [0.5, 0.6931], [0.47, 0.6624], [0.43, 0.5972], [0.47, 0.5371]] },
  ],
  bridgePolys: [
    { label: 'Upper crossing bridges', points: [[0.4464, 0.2711], [0.5536, 0.2711], [0.5536, 0.4118], [0.4464, 0.4118]] },
    { label: 'Lower crossing bridges', points: [[0.4464, 0.5115], [0.5536, 0.5115], [0.5536, 0.6777], [0.4464, 0.6777]] },
  ],
  waterPolys: [],
  separateRoads: false,
  // S-238: the level's own battle. The Cryo Cannon joins the bar; Deep Freeze opens in World 6. The three upgrades the
  // World 4 levels held back (Chain Harpoon, Twin Laser, Cluster Mortar) are open here.
  minWaves: 7,
  startCrystals: 640,
  defenders: [...W4_LEVEL4.defenders, 'cryo'],
  lockedSpecs: { cryo: 'a' },
  waves: W5_L1_WAVES,
  wavesByDifficulty: { easy: W5_L1_WAVES_EASY },
  countScale: undefined,
  balance: { easy: 0.08, normal: 0.17, hard: 0.26, expert: 0.29 }, // S-238: smart plans on the traced map (Dec 15)
  enemiesSummary: 'Magma Slugs, Ash Imps, Tide Runners, Barnacle Brutes and Gull Swarms',
};

// ---------------------------------------------------------------------------
// World 5 · Level 2: Lava Steps (locks er, ir, ur: one sound, three spellings)
// Word list by Claude (S-246). Do not change a word, rune or choice without Claude.
// No choice may sound like its word (her is never offered against hur, fur never against fir).
// Until the World sitting it borrows Cinder Gate's map, towers, waves and health (stand-in).
// ---------------------------------------------------------------------------
// Written by tools/studio-tests/w5l2_list.py --ts. Copy exactly; do not retype, reorder or fix any row.
export const W5_L2_REAL_WORDS: WordEntry[] = [
  { w: 'her', kind: 'real', pattern: 'er', tiles: ['h', 'er'], targetTileIdx: 1, options: ['har', 'hen'], es: 'su o ella', sayAlso: ['herr'], vowelSound: 'er' },
  { w: 'per', kind: 'real', pattern: 'er', tiles: ['p', 'er'], targetTileIdx: 1, options: ['par', 'pen'], es: 'por o cada', sayAlso: ['purr'], vowelSound: 'er' },
  { w: 'term', kind: 'real', pattern: 'er', tiles: ['t', 'er', 'm'], targetTileIdx: 1, options: ['tarm', 'team'], es: 'término o periodo', cognate: true, vowelSound: 'er' },
  { w: 'serve', kind: 'real', pattern: 'er', tiles: ['s', 'er', 've'], targetTileIdx: 1, options: ['sarve', 'save'], es: 'servir', cognate: true, vowelSound: 'er' },
  { w: 'nerve', kind: 'real', pattern: 'er', tiles: ['n', 'er', 've'], targetTileIdx: 1, options: ['narve', 'nave'], es: 'nervio o valor', cognate: true, vowelSound: 'er' },
  { w: 'verse', kind: 'real', pattern: 'er', tiles: ['v', 'er', 'se'], targetTileIdx: 1, options: ['berse', 'varse'], es: 'verso o estrofa', cognate: true, vowelSound: 'er' },
  { w: 'clerk', kind: 'real', pattern: 'er', tiles: ['cl', 'er', 'k'], targetTileIdx: 1, options: ['clark', 'click'], es: 'empleado o dependiente', vowelSound: 'er' },
  { w: 'stern', kind: 'real', pattern: 'er', tiles: ['st', 'er', 'n'], targetTileIdx: 1, options: ['starn', 'stain'], es: 'severo', vowelSound: 'er' },
  { w: 'perm', kind: 'real', pattern: 'er', tiles: ['p', 'er', 'm'], targetTileIdx: 1, options: ['parm', 'pim'], es: 'permanente (de pelo)', vowelSound: 'er' },
  { w: 'herd', kind: 'real', pattern: 'er', tiles: ['h', 'er', 'd'], targetTileIdx: 1, options: ['hard', 'head'], es: 'manada o rebaño', sayAlso: ['heard'], vowelSound: 'er' },
  { w: 'verb', kind: 'real', pattern: 'er', tiles: ['v', 'er', 'b'], targetTileIdx: 1, options: ['berb', 'varb'], es: 'verbo', cognate: true, vowelSound: 'er' },
  { w: 'fern', kind: 'real', pattern: 'er', tiles: ['f', 'er', 'n'], targetTileIdx: 1, options: ['farn', 'fan'], es: 'helecho', vowelSound: 'er' },
  { w: 'perch', kind: 'real', pattern: 'er', tiles: ['p', 'er', 'ch'], targetTileIdx: 1, options: ['persh', 'porch'], es: 'posarse o percha', vowelSound: 'er' },
  { w: 'germ', kind: 'real', pattern: 'er', tiles: ['g', 'er', 'm'], targetTileIdx: 1, options: ['jarm', 'gem'], es: 'germen o microbio', cognate: true, vowelSound: 'er' },
  { w: 'perk', kind: 'real', pattern: 'er', tiles: ['p', 'er', 'k'], targetTileIdx: 1, options: ['park', 'peck'], es: 'beneficio o ventaja', vowelSound: 'er' },
  { w: 'merge', kind: 'real', pattern: 'er', tiles: ['m', 'er', 'ge'], targetTileIdx: 1, options: ['marge', 'mage'], es: 'unir o fusionar', vowelSound: 'er' },
  { w: 'swerve', kind: 'real', pattern: 'er', tiles: ['sw', 'er', 've'], targetTileIdx: 1, options: ['swarve', 'sweep'], es: 'desviarse', vowelSound: 'er' },
  { w: 'first', kind: 'real', pattern: 'ir', tiles: ['f', 'ir', 'st'], targetTileIdx: 1, options: ['forst', 'fist'], es: 'primero', vowelSound: 'er' },
  { w: 'girl', kind: 'real', pattern: 'ir', tiles: ['g', 'ir', 'l'], targetTileIdx: 1, options: ['garl', 'gill'], es: 'niña o muchacha', vowelSound: 'er' },
  { w: 'third', kind: 'real', pattern: 'ir', tiles: ['th', 'ir', 'd'], targetTileIdx: 1, options: ['thard', 'thud'], es: 'tercero', vowelSound: 'er' },
  { w: 'sir', kind: 'real', pattern: 'ir', tiles: ['s', 'ir'], targetTileIdx: 1, options: ['sar', 'sit'], es: 'señor', vowelSound: 'er' },
  { w: 'firm', kind: 'real', pattern: 'ir', tiles: ['f', 'ir', 'm'], targetTileIdx: 1, options: ['form', 'fin'], es: 'firme', cognate: true, vowelSound: 'er' },
  { w: 'birth', kind: 'real', pattern: 'ir', tiles: ['b', 'ir', 'th'], targetTileIdx: 1, options: ['virth', 'barth'], es: 'nacimiento', sayAlso: ['berth'], vowelSound: 'er' },
  { w: 'bird', kind: 'real', pattern: 'ir', tiles: ['b', 'ir', 'd'], targetTileIdx: 1, options: ['vird', 'bard'], es: 'pájaro o ave', vowelSound: 'er' },
  { w: 'shirt', kind: 'real', pattern: 'ir', tiles: ['sh', 'ir', 't'], targetTileIdx: 1, options: ['chirt', 'short'], es: 'camisa', vowelSound: 'er' },
  { w: 'dirt', kind: 'real', pattern: 'ir', tiles: ['d', 'ir', 't'], targetTileIdx: 1, options: ['dart', 'dit'], es: 'tierra o suciedad', vowelSound: 'er' },
  { w: 'skirt', kind: 'real', pattern: 'ir', tiles: ['sk', 'ir', 't'], targetTileIdx: 1, options: ['skort', 'skit'], es: 'falda', vowelSound: 'er' },
  { w: 'stir', kind: 'real', pattern: 'ir', tiles: ['st', 'ir'], targetTileIdx: 1, options: ['star', 'stem'], es: 'revolver o agitar', vowelSound: 'er' },
  { w: 'thirst', kind: 'real', pattern: 'ir', tiles: ['th', 'ir', 'st'], targetTileIdx: 1, options: ['thorst', 'thist'], es: 'sed', vowelSound: 'er' },
  { w: 'birch', kind: 'real', pattern: 'ir', tiles: ['b', 'ir', 'ch'], targetTileIdx: 1, options: ['virch', 'borch'], es: 'abedul', vowelSound: 'er' },
  { w: 'swirl', kind: 'real', pattern: 'ir', tiles: ['sw', 'ir', 'l'], targetTileIdx: 1, options: ['swarl', 'swill'], es: 'remolino o girar', vowelSound: 'er' },
  { w: 'smirk', kind: 'real', pattern: 'ir', tiles: ['sm', 'ir', 'k'], targetTileIdx: 1, options: ['smark', 'smick'], es: 'sonrisa burlona', vowelSound: 'er' },
  { w: 'chirp', kind: 'real', pattern: 'ir', tiles: ['ch', 'ir', 'p'], targetTileIdx: 1, options: ['shirp', 'charp'], es: 'piar o chirrido', vowelSound: 'er' },
  { w: 'twirl', kind: 'real', pattern: 'ir', tiles: ['tw', 'ir', 'l'], targetTileIdx: 1, options: ['twarl', 'twill'], es: 'dar vueltas', vowelSound: 'er' },
  { w: 'whirl', kind: 'real', pattern: 'ir', tiles: ['wh', 'ir', 'l'], targetTileIdx: 1, options: ['wharl', 'whip'], es: 'girar rápido', vowelSound: 'er' },
  { w: 'squirm', kind: 'real', pattern: 'ir', tiles: ['squ', 'ir', 'm'], targetTileIdx: 1, options: ['squarm', 'squim'], es: 'retorcerse', vowelSound: 'er' },
  { w: 'turn', kind: 'real', pattern: 'ur', tiles: ['t', 'ur', 'n'], targetTileIdx: 1, options: ['torn', 'tan'], es: 'girar o turno', sayAlso: ['tern'], vowelSound: 'er' },
  { w: 'church', kind: 'real', pattern: 'ur', tiles: ['ch', 'ur', 'ch'], targetTileIdx: 1, options: ['shursh', 'charch'], es: 'iglesia', vowelSound: 'er' },
  { w: 'hurt', kind: 'real', pattern: 'ur', tiles: ['h', 'ur', 't'], targetTileIdx: 1, options: ['hart', 'hut'], es: 'lastimar o doler', vowelSound: 'er' },
  { w: 'burn', kind: 'real', pattern: 'ur', tiles: ['b', 'ur', 'n'], targetTileIdx: 1, options: ['barn', 'bun'], es: 'quemar', sayAlso: ['bern'], vowelSound: 'er' },
  { w: 'nurse', kind: 'real', pattern: 'ur', tiles: ['n', 'ur', 'se'], targetTileIdx: 1, options: ['norse', 'nuse'], es: 'enfermera o enfermero', vowelSound: 'er' },
  { w: 'burst', kind: 'real', pattern: 'ur', tiles: ['b', 'ur', 'st'], targetTileIdx: 1, options: ['barst', 'best'], es: 'estallar o ráfaga', vowelSound: 'er' },
  { w: 'curve', kind: 'real', pattern: 'ur', tiles: ['c', 'ur', 've'], targetTileIdx: 1, options: ['carve', 'cave'], es: 'curva', cognate: true, vowelSound: 'er' },
  { w: 'urge', kind: 'real', pattern: 'ur', tiles: ['ur', 'ge'], targetTileIdx: 0, options: ['arge', 'age'], es: 'impulso o animar', cognate: true, vowelSound: 'er' },
  { w: 'burnt', kind: 'real', pattern: 'ur', tiles: ['b', 'ur', 'nt'], targetTileIdx: 1, options: ['barnt', 'bunt'], es: 'quemado', vowelSound: 'er' },
  { w: 'fur', kind: 'real', pattern: 'ur', tiles: ['f', 'ur'], targetTileIdx: 1, options: ['far', 'fun'], es: 'pelaje o piel', sayAlso: ['fir'], vowelSound: 'er' },
  { w: 'purse', kind: 'real', pattern: 'ur', tiles: ['p', 'ur', 'se'], targetTileIdx: 1, options: ['parse', 'pulse'], es: 'bolso o cartera', vowelSound: 'er' },
  { w: 'surf', kind: 'real', pattern: 'ur', tiles: ['s', 'ur', 'f'], targetTileIdx: 1, options: ['sarf', 'sum'], es: 'surfear u olas', sayAlso: ['serf'], vowelSound: 'er' },
  { w: 'curb', kind: 'real', pattern: 'ur', tiles: ['c', 'ur', 'b'], targetTileIdx: 1, options: ['carb', 'cub'], es: 'bordillo o frenar', vowelSound: 'er' },
  { w: 'turf', kind: 'real', pattern: 'ur', tiles: ['t', 'ur', 'f'], targetTileIdx: 1, options: ['tarf', 'tub'], es: 'césped o territorio', vowelSound: 'er' },
  { w: 'blur', kind: 'real', pattern: 'ur', tiles: ['bl', 'ur'], targetTileIdx: 1, options: ['blar', 'blue'], es: 'borrón o mancha', vowelSound: 'er' },
  { w: 'curl', kind: 'real', pattern: 'ur', tiles: ['c', 'ur', 'l'], targetTileIdx: 1, options: ['carl', 'cull'], es: 'rizo o enroscar', vowelSound: 'er' },
  { w: 'spur', kind: 'real', pattern: 'ur', tiles: ['sp', 'ur'], targetTileIdx: 1, options: ['spar', 'spun'], es: 'espuela o impulsar', vowelSound: 'er' },
  { w: 'churn', kind: 'real', pattern: 'ur', tiles: ['ch', 'ur', 'n'], targetTileIdx: 1, options: ['charn', 'chin'], es: 'agitar o revolver', vowelSound: 'er' },
  { w: 'lurk', kind: 'real', pattern: 'ur', tiles: ['l', 'ur', 'k'], targetTileIdx: 1, options: ['lark', 'luck'], es: 'acechar', vowelSound: 'er' },
  { w: 'hurl', kind: 'real', pattern: 'ur', tiles: ['h', 'ur', 'l'], targetTileIdx: 1, options: ['harl', 'hull'], es: 'lanzar con fuerza', vowelSound: 'er' },
  { w: 'surge', kind: 'real', pattern: 'ur', tiles: ['s', 'ur', 'ge'], targetTileIdx: 1, options: ['sarge', 'sage'], es: 'oleada', vowelSound: 'er' },
  { w: 'curt', kind: 'real', pattern: 'ur', tiles: ['c', 'ur', 't'], targetTileIdx: 1, options: ['cart', 'cut'], es: 'cortante o seco', sayAlso: ['kurt'], vowelSound: 'er' },
];

export const W5_L2_RUNES: WordEntry[] = [
  { w: 'sherb', kind: 'rune', pattern: 'er', tiles: ['sh', 'er', 'b'], targetTileIdx: 1, options: ['sharb', 'sheb'], azureRef: 'sherb', vowelSound: 'er', noSpeak: true },
  { w: 'grirn', kind: 'rune', pattern: 'ir', tiles: ['gr', 'ir', 'n'], targetTileIdx: 1, options: ['grarn', 'grin'], azureRef: 'grirn', vowelSound: 'er', noSpeak: true },
  { w: 'blurp', kind: 'rune', pattern: 'ur', tiles: ['bl', 'ur', 'p'], targetTileIdx: 1, options: ['blarp', 'blup'], azureRef: 'blurp', vowelSound: 'er', noSpeak: true },
  { w: 'rerth', kind: 'rune', pattern: 'er', tiles: ['r', 'er', 'th'], targetTileIdx: 1, options: ['rarth', 'reth'], azureRef: 'rerth', vowelSound: 'er', noSpeak: true },
  { w: 'smirb', kind: 'rune', pattern: 'ir', tiles: ['sm', 'ir', 'b'], targetTileIdx: 1, options: ['smarb', 'smib'], azureRef: 'smirb', vowelSound: 'er', noSpeak: true },
  { w: 'jurn', kind: 'rune', pattern: 'ur', tiles: ['j', 'ur', 'n'], targetTileIdx: 1, options: ['jarn', 'jun'], azureRef: 'jurn', vowelSound: 'er', noSpeak: true },
  { w: 'plerk', kind: 'rune', pattern: 'er', tiles: ['pl', 'er', 'k'], targetTileIdx: 1, options: ['plark', 'pleck'], azureRef: 'plerk', vowelSound: 'er', noSpeak: true },
  { w: 'virf', kind: 'rune', pattern: 'ir', tiles: ['v', 'ir', 'f'], targetTileIdx: 1, options: ['varf', 'vif'], azureRef: 'virf', vowelSound: 'er', noSpeak: true },
  { w: 'drurt', kind: 'rune', pattern: 'ur', tiles: ['dr', 'ur', 't'], targetTileIdx: 1, options: ['drart', 'drut'], azureRef: 'drurt', vowelSound: 'er', noSpeak: true },
  { w: 'sterd', kind: 'rune', pattern: 'er', tiles: ['st', 'er', 'd'], targetTileIdx: 1, options: ['stard', 'sted'], azureRef: 'sterd', vowelSound: 'er', noSpeak: true },
  { w: 'pirth', kind: 'rune', pattern: 'ir', tiles: ['p', 'ir', 'th'], targetTileIdx: 1, options: ['parth', 'pith'], azureRef: 'pirth', vowelSound: 'er', noSpeak: true },
  { w: 'flirb', kind: 'rune', pattern: 'ir', tiles: ['fl', 'ir', 'b'], targetTileIdx: 1, options: ['flarb', 'flib'], azureRef: 'flirb', vowelSound: 'er', noSpeak: true },
  { w: 'rurd', kind: 'rune', pattern: 'ur', tiles: ['r', 'ur', 'd'], targetTileIdx: 1, options: ['rard', 'rud'], azureRef: 'rurd', vowelSound: 'er', noSpeak: true },
  { w: 'flerth', kind: 'rune', pattern: 'er', tiles: ['fl', 'er', 'th'], targetTileIdx: 1, options: ['flarth', 'fleth'], azureRef: 'flerth', vowelSound: 'er', noSpeak: true },
  { w: 'blirt', kind: 'rune', pattern: 'ir', tiles: ['bl', 'ir', 't'], targetTileIdx: 1, options: ['blart', 'blit'], azureRef: 'blirt', vowelSound: 'er', noSpeak: true },
  { w: 'grirp', kind: 'rune', pattern: 'ir', tiles: ['gr', 'ir', 'p'], targetTileIdx: 1, options: ['grarp', 'grip'], azureRef: 'grirp', vowelSound: 'er', noSpeak: true },
  { w: 'grurth', kind: 'rune', pattern: 'ur', tiles: ['gr', 'ur', 'th'], targetTileIdx: 1, options: ['grarth', 'gruth'], azureRef: 'grurth', vowelSound: 'er', noSpeak: true },
  { w: 'trert', kind: 'rune', pattern: 'er', tiles: ['tr', 'er', 't'], targetTileIdx: 1, options: ['trart', 'tret'], azureRef: 'trert', vowelSound: 'er', noSpeak: true },
];

export const W5_L2_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Lava Steps',
    subtitle: 'World 5 · Level 2 Opening',
    beats: [
      {
        id: 'w5-l02-open-v1-1',
        image: '/src/assets/images/cutscene_w5_l2_opening_r1_1798654418628.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The Lava Steps. Read every er, ir and ur word to hold the camp.',
        ],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Lava Steps Held',
    subtitle: 'World 5 · Level 2 Victory',
    beats: [
      {
        id: 'w5-l02-vic-v1-1',
        image: '/src/assets/images/cutscene_w5_l2_victory_r1_1798654462867.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The Lava Steps are held. The camp stands.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Steps Fell',
    subtitle: 'World 5 · Level 2 Defeat',
    beats: [
      {
        id: 'w5-l02-def-v1-1',
        image: '/src/assets/images/cutscene_w5_defeat_r1_1798654886590.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the steps. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

// ---------------------------------------------------------------------------
// World 5 · Level 3: Obsidian Hall (locks ore, oar and the w rule)
// Word list by Claude (S-253). Do not change a word, rune or choice without Claude.
// No choice may sound like its word (more is never offered against mor, war never against wore).
// vowelSound names the sound tile: or (ore, oar, war), o (want), er (word), aw (wall).
// Until the World sitting it borrows Lava Steps' map, towers, waves and health (stand-in).
// ---------------------------------------------------------------------------
// Written by tools/studio-tests/w5l3_list.py --ts. Copy exactly; do not retype, reorder or fix any row.
export const W5_L3_REAL_WORDS: WordEntry[] = [
  { w: 'more', kind: 'real', pattern: 'ore', tiles: ['m', 'ore'], targetTileIdx: 1, options: ['mar', 'mow'], es: 'más', vowelSound: 'or' },
  { w: 'store', kind: 'real', pattern: 'ore', tiles: ['st', 'ore'], targetTileIdx: 1, options: ['star', 'stone'], es: 'tienda o guardar', vowelSound: 'or' },
  { w: 'score', kind: 'real', pattern: 'ore', tiles: ['sc', 'ore'], targetTileIdx: 1, options: ['scar', 'scone'], es: 'puntos o anotar', vowelSound: 'or' },
  { w: 'core', kind: 'real', pattern: 'ore', tiles: ['c', 'ore'], targetTileIdx: 1, options: ['car', 'cone'], es: 'núcleo o centro', sayAlso: ['corps'], vowelSound: 'or' },
  { w: 'shore', kind: 'real', pattern: 'ore', tiles: ['sh', 'ore'], targetTileIdx: 1, options: ['chore', 'shire'], es: 'orilla', vowelSound: 'or' },
  { w: 'wore', kind: 'real', pattern: 'ore', tiles: ['w', 'ore'], targetTileIdx: 1, options: ['wire', 'woke'], es: 'usó (ropa)', sayAlso: ['war'], vowelSound: 'or' },
  { w: 'ore', kind: 'real', pattern: 'ore', tiles: ['ore'], targetTileIdx: 0, options: ['are', 'oat'], es: 'mineral', sayAlso: ['or', 'oar'], vowelSound: 'or' },
  { w: 'tore', kind: 'real', pattern: 'ore', tiles: ['t', 'ore'], targetTileIdx: 1, options: ['tar', 'tone'], es: 'rompió', vowelSound: 'or' },
  { w: 'lore', kind: 'real', pattern: 'ore', tiles: ['l', 'ore'], targetTileIdx: 1, options: ['lar', 'low'], es: 'leyendas o saber', vowelSound: 'or' },
  { w: 'chore', kind: 'real', pattern: 'ore', tiles: ['ch', 'ore'], targetTileIdx: 1, options: ['shore', 'chire'], es: 'quehacer', vowelSound: 'or' },
  { w: 'swore', kind: 'real', pattern: 'ore', tiles: ['sw', 'ore'], targetTileIdx: 1, options: ['swire', 'sweep'], es: 'juró', vowelSound: 'or' },
  { w: 'spore', kind: 'real', pattern: 'ore', tiles: ['sp', 'ore'], targetTileIdx: 1, options: ['spar', 'spoke'], es: 'espora', vowelSound: 'or' },
  { w: 'snore', kind: 'real', pattern: 'ore', tiles: ['sn', 'ore'], targetTileIdx: 1, options: ['snar', 'snow'], es: 'roncar', vowelSound: 'or' },
  { w: 'bore', kind: 'real', pattern: 'ore', tiles: ['b', 'ore'], targetTileIdx: 1, options: ['vore', 'bire'], es: 'aburrir o taladrar', sayAlso: ['boar'], vowelSound: 'or' },
  { w: 'sore', kind: 'real', pattern: 'ore', tiles: ['s', 'ore'], targetTileIdx: 1, options: ['sar', 'soap'], es: 'adolorido', sayAlso: ['soar'], vowelSound: 'or' },
  { w: 'board', kind: 'real', pattern: 'oar', tiles: ['b', 'oar', 'd'], targetTileIdx: 1, options: ['voard', 'burd'], es: 'tabla', sayAlso: ['bored'], vowelSound: 'or' },
  { w: 'roar', kind: 'real', pattern: 'oar', tiles: ['r', 'oar'], targetTileIdx: 1, options: ['rar', 'row'], es: 'rugido o rugir', vowelSound: 'or' },
  { w: 'soar', kind: 'real', pattern: 'oar', tiles: ['s', 'oar'], targetTileIdx: 1, options: ['sar', 'soak'], es: 'elevarse', sayAlso: ['sore'], vowelSound: 'or' },
  { w: 'boar', kind: 'real', pattern: 'oar', tiles: ['b', 'oar'], targetTileIdx: 1, options: ['voar', 'bur'], es: 'jabalí', sayAlso: ['bore'], vowelSound: 'or' },
  { w: 'hoard', kind: 'real', pattern: 'oar', tiles: ['h', 'oar', 'd'], targetTileIdx: 1, options: ['hard', 'hood'], es: 'tesoro guardado o acumular', sayAlso: ['horde'], vowelSound: 'or' },
  { w: 'coarse', kind: 'real', pattern: 'oar', tiles: ['c', 'oar', 'se'], targetTileIdx: 1, options: ['carse', 'close'], es: 'áspero o grueso', sayAlso: ['course'], vowelSound: 'or' },
  { w: 'oar', kind: 'real', pattern: 'oar', tiles: ['oar'], targetTileIdx: 0, options: ['are', 'oak'], es: 'remo', sayAlso: ['or', 'ore'], vowelSound: 'or' },
  { w: 'want', kind: 'real', pattern: 'w_rule', tiles: ['w', 'a', 'nt'], targetTileIdx: 1, options: ['pant', 'went'], es: 'querer', vowelSound: 'o' },
  { w: 'work', kind: 'real', pattern: 'w_rule', tiles: ['w', 'or', 'k'], targetTileIdx: 1, options: ['cork', 'week'], es: 'trabajo o trabajar', vowelSound: 'er' },
  { w: 'world', kind: 'real', pattern: 'w_rule', tiles: ['w', 'or', 'ld'], targetTileIdx: 1, options: ['torld', 'wild'], es: 'mundo', vowelSound: 'er' },
  { w: 'war', kind: 'real', pattern: 'w_rule', tiles: ['w', 'ar'], targetTileIdx: 1, options: ['jar', 'wire'], es: 'guerra', sayAlso: ['wore'], vowelSound: 'or' },
  { w: 'watch', kind: 'real', pattern: 'w_rule', tiles: ['w', 'a', 'tch'], targetTileIdx: 1, options: ['match', 'wash'], es: 'mirar o reloj', vowelSound: 'o' },
  { w: 'word', kind: 'real', pattern: 'w_rule', tiles: ['w', 'or', 'd'], targetTileIdx: 1, options: ['cord', 'weed'], es: 'palabra', sayAlso: ['whirred'], vowelSound: 'er' },
  { w: 'worth', kind: 'real', pattern: 'w_rule', tiles: ['w', 'or', 'th'], targetTileIdx: 1, options: ['north', 'with'], es: 'valor', vowelSound: 'er' },
  { w: 'wash', kind: 'real', pattern: 'w_rule', tiles: ['w', 'a', 'sh'], targetTileIdx: 1, options: ['cash', 'wish'], es: 'lavar', vowelSound: 'o' },
  { w: 'worst', kind: 'real', pattern: 'w_rule', tiles: ['w', 'or', 'st'], targetTileIdx: 1, options: ['forst', 'west'], es: 'peor', vowelSound: 'er' },
  { w: 'worse', kind: 'real', pattern: 'w_rule', tiles: ['w', 'or', 'se'], targetTileIdx: 1, options: ['horse', 'wise'], es: 'peor', vowelSound: 'er' },
  { w: 'squad', kind: 'real', pattern: 'w_rule', tiles: ['squ', 'a', 'd'], targetTileIdx: 1, options: ['scad', 'squid'], es: 'escuadrón', vowelSound: 'o' },
  { w: 'warm', kind: 'real', pattern: 'w_rule', tiles: ['w', 'ar', 'm'], targetTileIdx: 1, options: ['farm', 'wim'], es: 'tibio', vowelSound: 'or' },
  { w: 'ward', kind: 'real', pattern: 'w_rule', tiles: ['w', 'ar', 'd'], targetTileIdx: 1, options: ['card', 'weed'], es: 'sala o proteger', vowelSound: 'or' },
  { w: 'warn', kind: 'real', pattern: 'w_rule', tiles: ['w', 'ar', 'n'], targetTileIdx: 1, options: ['barn', 'win'], es: 'advertir', sayAlso: ['worn'], vowelSound: 'or' },
  { w: 'swap', kind: 'real', pattern: 'w_rule', tiles: ['sw', 'a', 'p'], targetTileIdx: 1, options: ['slap', 'sweep'], es: 'intercambiar', vowelSound: 'o' },
  { w: 'swamp', kind: 'real', pattern: 'w_rule', tiles: ['sw', 'a', 'mp'], targetTileIdx: 1, options: ['stamp', 'swim'], es: 'pantano', vowelSound: 'o' },
  { w: 'swan', kind: 'real', pattern: 'w_rule', tiles: ['sw', 'a', 'n'], targetTileIdx: 1, options: ['scan', 'swim'], es: 'cisne', vowelSound: 'o' },
  { w: 'wand', kind: 'real', pattern: 'w_rule', tiles: ['w', 'a', 'nd'], targetTileIdx: 1, options: ['band', 'wind'], es: 'varita', vowelSound: 'o' },
  { w: 'swarm', kind: 'real', pattern: 'w_rule', tiles: ['sw', 'ar', 'm'], targetTileIdx: 1, options: ['starm', 'swim'], es: 'enjambre', vowelSound: 'or' },
  { w: 'wasp', kind: 'real', pattern: 'w_rule', tiles: ['w', 'a', 'sp'], targetTileIdx: 1, options: ['gasp', 'wisp'], es: 'avispa', vowelSound: 'o' },
  { w: 'worm', kind: 'real', pattern: 'w_rule', tiles: ['w', 'or', 'm'], targetTileIdx: 1, options: ['form', 'warm'], es: 'gusano', vowelSound: 'er' },
  { w: 'squash', kind: 'real', pattern: 'w_rule', tiles: ['squ', 'a', 'sh'], targetTileIdx: 1, options: ['stash', 'squish'], es: 'aplastar o calabaza', vowelSound: 'o' },
  { w: 'warp', kind: 'real', pattern: 'w_rule', tiles: ['w', 'ar', 'p'], targetTileIdx: 1, options: ['carp', 'wipe'], es: 'deformar', vowelSound: 'or' },
  { w: 'squat', kind: 'real', pattern: 'w_rule', tiles: ['squ', 'a', 't'], targetTileIdx: 1, options: ['scat', 'squid'], es: 'ponerse en cuclillas', vowelSound: 'o' },
  { w: 'wall', kind: 'real', pattern: 'w_rule', tiles: ['w', 'a', 'll'], targetTileIdx: 1, options: ['pal', 'well'], es: 'pared o muro', vowelSound: 'aw' },
  { w: 'wart', kind: 'real', pattern: 'w_rule', tiles: ['w', 'ar', 't'], targetTileIdx: 1, options: ['cart', 'wit'], es: 'verruga', vowelSound: 'or' },
  { w: 'swab', kind: 'real', pattern: 'w_rule', tiles: ['sw', 'a', 'b'], targetTileIdx: 1, options: ['slab', 'swim'], es: 'hisopo', vowelSound: 'o' },
  { w: 'harsh', kind: 'real', pattern: 'ar', tiles: ['h', 'ar', 'sh'], targetTileIdx: 1, options: ['harch', 'heersh'], es: 'duro o severo', vowelSound: 'ar' },
  { w: 'marsh', kind: 'real', pattern: 'ar', tiles: ['m', 'ar', 'sh'], targetTileIdx: 1, options: ['march', 'mash'], es: 'ciénaga', vowelSound: 'ar' },
  { w: 'starch', kind: 'real', pattern: 'ar', tiles: ['st', 'ar', 'ch'], targetTileIdx: 1, options: ['storch', 'stash'], es: 'almidón', vowelSound: 'ar' },
  { w: 'scorch', kind: 'real', pattern: 'or', tiles: ['sc', 'or', 'ch'], targetTileIdx: 1, options: ['scarch', 'scotch'], es: 'chamuscar', vowelSound: 'or' },
  { w: 'stark', kind: 'real', pattern: 'ar', tiles: ['st', 'ar', 'k'], targetTileIdx: 1, options: ['stork', 'stack'], es: 'desolado o marcado', vowelSound: 'ar' },
  { w: 'dorm', kind: 'real', pattern: 'or', tiles: ['d', 'or', 'm'], targetTileIdx: 1, options: ['darm', 'dome'], es: 'dormitorio', vowelSound: 'or' },
  { w: 'gorge', kind: 'real', pattern: 'or', tiles: ['g', 'or', 'ge'], targetTileIdx: 1, options: ['garge', 'gage'], es: 'desfiladero', vowelSound: 'or' },
  { w: 'tarp', kind: 'real', pattern: 'ar', tiles: ['t', 'ar', 'p'], targetTileIdx: 1, options: ['torp', 'tap'], es: 'lona', vowelSound: 'ar' },
];

export const W5_L3_RUNES: WordEntry[] = [
  { w: 'plore', kind: 'rune', pattern: 'ore', tiles: ['pl', 'ore'], targetTileIdx: 1, options: ['plar', 'plee'], azureRef: 'plore', vowelSound: 'or', noSpeak: true },
  { w: 'floard', kind: 'rune', pattern: 'oar', tiles: ['fl', 'oar', 'd'], targetTileIdx: 1, options: ['flard', 'fleed'], azureRef: 'floard', vowelSound: 'or', noSpeak: true },
  { w: 'jore', kind: 'rune', pattern: 'ore', tiles: ['j', 'ore'], targetTileIdx: 1, options: ['jar', 'jee'], azureRef: 'jore', vowelSound: 'or', noSpeak: true },
  { w: 'stoard', kind: 'rune', pattern: 'oar', tiles: ['st', 'oar', 'd'], targetTileIdx: 1, options: ['stard', 'steed'], azureRef: 'stoard', vowelSound: 'or', noSpeak: true },
  { w: 'grore', kind: 'rune', pattern: 'ore', tiles: ['gr', 'ore'], targetTileIdx: 1, options: ['grar', 'gree'], azureRef: 'grore', vowelSound: 'or', noSpeak: true },
  { w: 'gloarl', kind: 'rune', pattern: 'oar', tiles: ['gl', 'oar', 'l'], targetTileIdx: 1, options: ['glarl', 'gleel'], azureRef: 'gloarl', vowelSound: 'or', noSpeak: true },
  { w: 'brore', kind: 'rune', pattern: 'ore', tiles: ['br', 'ore'], targetTileIdx: 1, options: ['brar', 'bree'], azureRef: 'brore', vowelSound: 'or', noSpeak: true },
  { w: 'froarl', kind: 'rune', pattern: 'oar', tiles: ['fr', 'oar', 'l'], targetTileIdx: 1, options: ['frarl', 'freel'], azureRef: 'froarl', vowelSound: 'or', noSpeak: true },
  { w: 'zore', kind: 'rune', pattern: 'ore', tiles: ['z', 'ore'], targetTileIdx: 1, options: ['zar', 'zee'], azureRef: 'zore', vowelSound: 'or', noSpeak: true },
  { w: 'hoart', kind: 'rune', pattern: 'oar', tiles: ['h', 'oar', 't'], targetTileIdx: 1, options: ['hart', 'heet'], azureRef: 'hoart', vowelSound: 'or', noSpeak: true },
  { w: 'trore', kind: 'rune', pattern: 'ore', tiles: ['tr', 'ore'], targetTileIdx: 1, options: ['trar', 'tree'], azureRef: 'trore', vowelSound: 'or', noSpeak: true },
  { w: 'doard', kind: 'rune', pattern: 'oar', tiles: ['d', 'oar', 'd'], targetTileIdx: 1, options: ['dard', 'deed'], azureRef: 'doard', vowelSound: 'or', noSpeak: true },
  { w: 'slore', kind: 'rune', pattern: 'ore', tiles: ['sl', 'ore'], targetTileIdx: 1, options: ['slar', 'slee'], azureRef: 'slore', vowelSound: 'or', noSpeak: true },
  { w: 'drore', kind: 'rune', pattern: 'ore', tiles: ['dr', 'ore'], targetTileIdx: 1, options: ['drar', 'dree'], azureRef: 'drore', vowelSound: 'or', noSpeak: true },
  { w: 'troart', kind: 'rune', pattern: 'oar', tiles: ['tr', 'oar', 't'], targetTileIdx: 1, options: ['trart', 'treet'], azureRef: 'troart', vowelSound: 'or', noSpeak: true },
  { w: 'prore', kind: 'rune', pattern: 'ore', tiles: ['pr', 'ore'], targetTileIdx: 1, options: ['prar', 'pree'], azureRef: 'prore', vowelSound: 'or', noSpeak: true },
  { w: 'joarf', kind: 'rune', pattern: 'oar', tiles: ['j', 'oar', 'f'], targetTileIdx: 1, options: ['jarf', 'jeef'], azureRef: 'joarf', vowelSound: 'or', noSpeak: true },
  { w: 'smore', kind: 'rune', pattern: 'ore', tiles: ['sm', 'ore'], targetTileIdx: 1, options: ['smar', 'smee'], azureRef: 'smore', vowelSound: 'or', noSpeak: true },
  { w: 'shoard', kind: 'rune', pattern: 'oar', tiles: ['sh', 'oar', 'd'], targetTileIdx: 1, options: ['shard', 'sheed'], azureRef: 'shoard', vowelSound: 'or', noSpeak: true },
  { w: 'ploarch', kind: 'rune', pattern: 'oar', tiles: ['pl', 'oar', 'ch'], targetTileIdx: 1, options: ['plarch', 'pleech'], azureRef: 'ploarch', vowelSound: 'or', noSpeak: true },
];

export const W5_L3_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Obsidian Hall',
    subtitle: 'World 5 · Level 3 Opening',
    beats: [
      {
        id: 'w5-l03-open-v1-1',
        image: '/src/assets/images/cutscene_w5_l3_opening_r1_1798654425469.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Obsidian Hall. Read every ore, oar and w word to hold the throne.',
        ],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Obsidian Hall Held',
    subtitle: 'World 5 · Level 3 Victory',
    beats: [
      {
        id: 'w5-l03-vic-v1-1',
        image: '/src/assets/images/cutscene_w5_l3_victory_r1_1798654870330.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Obsidian Hall is held. The throne stands.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Hall Fell',
    subtitle: 'World 5 · Level 3 Defeat',
    beats: [
      {
        id: 'w5-l03-def-v1-1',
        image: '/src/assets/images/cutscene_w5_defeat_r1_1798654886590.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the hall. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

// S-251: Lava Steps' own battle (Claude, Dec 15; Lab runs on the traced map, tools/power-plan/step9w5l2 in the director's
// repo). Seven waves on one road. Lava Drakes fly from Wave 1; Spark Mites come in packs from Wave 2. Easy has the same
// waves with smaller flocks. Health is set with smart plans; the robot is a floor alarm only. Labels are for the Balance
// Lab. Do not change a number without Claude.
const W5_L2_WAVES: WaveDef[] = [
  { hp: 1.0, label: 'intro', groups: [
      { type: 'tiderunner', count: 8, gap: 0.9, path: 'both' },
      { type: 'jellydrifter', count: 4, gap: 0.9, delay: 2.2, path: 'both' },
      { type: 'lavadrake', count: 1, gap: 1.3, delay: 8.2, path: 'both' },
  ] },
  { hp: 1.18, label: 'intro', groups: [
      { type: 'magmaslug', count: 2, gap: 1.3, path: 'both' },
      { type: 'tiderunner', count: 6, gap: 0.9, delay: 2.2, path: 'both' },
      { type: 'ashimp', count: 6, gap: 0.5, delay: 4.4, path: 'both' },
      { type: 'lavadrake', count: 2, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'barnaclebrute', count: 2, gap: 1.3, delay: 8.8, path: 'both' },
      { type: 'cinderswarm', count: 4, gap: 0.4, delay: 14.8, path: 'both' },
  ] },
  { hp: 1.4, label: 'normal', groups: [
      { type: 'cinderswarm', count: 10, gap: 0.4, path: 'both' },
      { type: 'lavadrake', count: 2, gap: 1.3, delay: 2.2, path: 'both' },
      { type: 'tiderunner', count: 5, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'barnaclebrute', count: 2, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'jellydrifter', count: 3, gap: 0.9, delay: 8.8, path: 'both' },
      { type: 'ashimp', count: 6, gap: 0.5, delay: 11.0, path: 'both' },
  ] },
  { hp: 1.65, label: 'normal', groups: [
      { type: 'lavadrake', count: 2, gap: 1.3, path: 'both' },
      { type: 'magmaslug', count: 2, gap: 1.3, delay: 2.2, path: 'both' },
      { type: 'cinderswarm', count: 13, gap: 0.4, delay: 4.4, path: 'both' },
      { type: 'jellydrifter', count: 4, gap: 0.9, delay: 6.6, path: 'both' },
      { type: 'tiderunner', count: 6, gap: 0.9, delay: 8.8, path: 'both' },
      { type: 'barnaclebrute', count: 2, gap: 1.3, delay: 11.0, path: 'both' },
      { type: 'ashimp', count: 7, gap: 0.5, delay: 13.2, path: 'both' },
  ] },
  { hp: 1.95, label: 'test', groups: [
      { type: 'magmaslug', count: 2, gap: 1.3, path: 'both' },
      { type: 'barnaclebrute', count: 3, gap: 1.3, delay: 2.2, path: 'both' },
      { type: 'lavadrake', count: 3, gap: 1.3, delay: 4.4, path: 'both' },
      { type: 'cinderswarm', count: 15, gap: 0.4, delay: 6.6, path: 'both' },
      { type: 'jellydrifter', count: 5, gap: 0.9, delay: 8.8, path: 'both' },
      { type: 'ashimp', count: 8, gap: 0.5, delay: 11.0, path: 'both' },
      { type: 'tiderunner', count: 7, gap: 0.9, delay: 13.2, path: 'both' },
  ] },
  { hp: 2.25, label: 'spike', groups: [
      { type: 'ashimp', count: 10, gap: 0.5, path: 'both' },
      { type: 'lavadrake', count: 3, gap: 1.3, delay: 2.2, path: 'both' },
      { type: 'cinderswarm', count: 17, gap: 0.4, delay: 4.4, path: 'both' },
      { type: 'jellydrifter', count: 6, gap: 0.9, delay: 6.6, path: 'both' },
      { type: 'tiderunner', count: 8, gap: 0.9, delay: 8.8, path: 'both' },
      { type: 'barnaclebrute', count: 3, gap: 1.3, delay: 11.0, path: 'both' },
      { type: 'magmaslug', count: 3, gap: 1.3, delay: 13.2, path: 'both' },
  ] },
  { hp: 2.6, label: 'spike', groups: [
      { type: 'lavadrake', count: 4, gap: 1.3, path: 'both' },
      { type: 'cinderswarm', count: 19, gap: 0.4, delay: 2.2, path: 'both' },
      { type: 'barnaclebrute', count: 4, gap: 1.3, delay: 4.4, path: 'both' },
      { type: 'magmaslug', count: 3, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'jellydrifter', count: 7, gap: 0.9, delay: 8.8, path: 'both' },
      { type: 'tiderunner', count: 9, gap: 0.9, delay: 11.0, path: 'both' },
      { type: 'ashimp', count: 12, gap: 0.5, delay: 13.2, path: 'both' },
  ] },
];
const W5_L2_WAVES_EASY: WaveDef[] = [
  { hp: 1.0, label: 'intro', groups: [
      { type: 'tiderunner', count: 8, gap: 0.9, path: 'both' },
      { type: 'jellydrifter', count: 4, gap: 0.9, delay: 2.2, path: 'both' },
      { type: 'lavadrake', count: 1, gap: 1.3, delay: 8.2, path: 'both' },
  ] },
  { hp: 1.18, label: 'intro', groups: [
      { type: 'magmaslug', count: 2, gap: 1.3, path: 'both' },
      { type: 'tiderunner', count: 6, gap: 0.9, delay: 2.2, path: 'both' },
      { type: 'ashimp', count: 3, gap: 0.5, delay: 4.4, path: 'both' },
      { type: 'lavadrake', count: 2, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'barnaclebrute', count: 2, gap: 1.3, delay: 8.8, path: 'both' },
      { type: 'cinderswarm', count: 4, gap: 0.4, delay: 14.8, path: 'both' },
  ] },
  { hp: 1.4, label: 'normal', groups: [
      { type: 'cinderswarm', count: 5, gap: 0.4, path: 'both' },
      { type: 'lavadrake', count: 2, gap: 1.3, delay: 2.2, path: 'both' },
      { type: 'tiderunner', count: 5, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'barnaclebrute', count: 2, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'jellydrifter', count: 3, gap: 0.9, delay: 8.8, path: 'both' },
      { type: 'ashimp', count: 3, gap: 0.5, delay: 11.0, path: 'both' },
  ] },
  { hp: 1.65, label: 'normal', groups: [
      { type: 'lavadrake', count: 2, gap: 1.3, path: 'both' },
      { type: 'magmaslug', count: 2, gap: 1.3, delay: 2.2, path: 'both' },
      { type: 'cinderswarm', count: 7, gap: 0.4, delay: 4.4, path: 'both' },
      { type: 'jellydrifter', count: 4, gap: 0.9, delay: 6.6, path: 'both' },
      { type: 'tiderunner', count: 6, gap: 0.9, delay: 8.8, path: 'both' },
      { type: 'barnaclebrute', count: 2, gap: 1.3, delay: 11.0, path: 'both' },
      { type: 'ashimp', count: 4, gap: 0.5, delay: 13.2, path: 'both' },
  ] },
  { hp: 1.95, label: 'test', groups: [
      { type: 'magmaslug', count: 2, gap: 1.3, path: 'both' },
      { type: 'barnaclebrute', count: 3, gap: 1.3, delay: 2.2, path: 'both' },
      { type: 'lavadrake', count: 3, gap: 1.3, delay: 4.4, path: 'both' },
      { type: 'cinderswarm', count: 8, gap: 0.4, delay: 6.6, path: 'both' },
      { type: 'jellydrifter', count: 5, gap: 0.9, delay: 8.8, path: 'both' },
      { type: 'ashimp', count: 4, gap: 0.5, delay: 11.0, path: 'both' },
      { type: 'tiderunner', count: 7, gap: 0.9, delay: 13.2, path: 'both' },
  ] },
  { hp: 2.25, label: 'spike', groups: [
      { type: 'ashimp', count: 5, gap: 0.5, path: 'both' },
      { type: 'lavadrake', count: 3, gap: 1.3, delay: 2.2, path: 'both' },
      { type: 'cinderswarm', count: 9, gap: 0.4, delay: 4.4, path: 'both' },
      { type: 'jellydrifter', count: 6, gap: 0.9, delay: 6.6, path: 'both' },
      { type: 'tiderunner', count: 8, gap: 0.9, delay: 8.8, path: 'both' },
      { type: 'barnaclebrute', count: 3, gap: 1.3, delay: 11.0, path: 'both' },
      { type: 'magmaslug', count: 3, gap: 1.3, delay: 13.2, path: 'both' },
  ] },
  { hp: 2.6, label: 'spike', groups: [
      { type: 'lavadrake', count: 4, gap: 1.3, path: 'both' },
      { type: 'cinderswarm', count: 10, gap: 0.4, delay: 2.2, path: 'both' },
      { type: 'barnaclebrute', count: 4, gap: 1.3, delay: 4.4, path: 'both' },
      { type: 'magmaslug', count: 3, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'jellydrifter', count: 7, gap: 0.9, delay: 8.8, path: 'both' },
      { type: 'tiderunner', count: 9, gap: 0.9, delay: 11.0, path: 'both' },
      { type: 'ashimp', count: 6, gap: 0.5, delay: 13.2, path: 'both' },
  ] },
];

export const W5_LEVEL2: LevelConfig = {
  ...W5_LEVEL1,
  id: 'w5-l2',
  num: 2,
  name: 'Lava Steps',
  headline: 'Hold the Lava Steps',
  description:
    'Stone steps beside a falling river of lava, with one bridge across the pool. Hold the camp while you read words with er, ir and ur.',
  wordsSummary: 'er, ir and ur, three spellings of one sound, with the blends and digraphs you know, plus runes',
  rewardSummary: 'The Lava Steps held',
  nextLevelId: 'w5-l3',
  vowels: ['er', 'ir', 'ur'],
  runeRate: 0.28,
  realWords: W5_L2_REAL_WORDS,
  runes: W5_L2_RUNES,
  cutscenes: W5_L2_CUTSCENES,
  // S-249: Lava Steps' own map, traced by Claude from the painting (1600 x 900; docs/BRIEF-W5-L2.md in the director's
  // repo). One road from the west rift down the steps to the Anchor. Lava: no tower (noBuildPolys). Bridge: no trail
  // defender (bridgePolys). Do not move a point without Claude: health is set on this road.
  backdropImage: '/src/assets/images/map_w5_l2_lava_steps_1797363845398.jpg',
  pathUv: [[0.0443, 0.3043], [0.0633, 0.2811], [0.0849, 0.2593], [0.1687, 0.1857], [0.1965, 0.1724], [0.2156, 0.1703], [0.2383, 0.191], [0.2503, 0.2233], [0.2736, 0.2455], [0.4114, 0.2455], [0.434, 0.2686], [0.446, 0.3056], [0.4686, 0.3286], [0.6121, 0.3286], [0.634, 0.3524], [0.646, 0.3944], [0.6679, 0.4182], [0.8271, 0.4182], [0.8421, 0.4448], [0.8421, 0.5577], [0.8271, 0.5844], [0.7779, 0.5844], [0.7601, 0.6101], [0.7564, 0.6444], [0.7386, 0.6701], [0.6829, 0.6701], [0.6651, 0.6931], [0.6614, 0.7238], [0.6436, 0.7468], [0.6007, 0.7468], [0.5842, 0.7733], [0.5815, 0.8226], [0.565, 0.8496], [0.5036, 0.8517]],
  extraPathsUv: [],
  riftUv: [0.0443, 0.3043],
  extraRiftsUv: [],
  campUv: [0.5, 0.86],
  wardenUv: [0.42, 0.8],
  riverUv: [],
  noBuildZones: [],
  noBuildPolys: [
    { label: 'Lava fall', points: [[0.5171, 0.0], [0.5471, 0.0], [0.5514, 0.1535], [0.5643, 0.2621], [0.575, 0.3261], [0.5964, 0.3836], [0.6229, 0.4412], [0.6429, 0.4834], [0.6229, 0.509], [0.6014, 0.4757], [0.5757, 0.422], [0.5586, 0.3708], [0.5457, 0.3133], [0.5357, 0.2366], [0.5229, 0.1279]] },
    { label: 'Lava pool and its crust', points: [[0.6071, 0.5051], [0.6214, 0.4629], [0.6571, 0.4501], [0.7143, 0.4604], [0.7393, 0.4923], [0.7393, 0.5499], [0.7214, 0.5946], [0.6857, 0.6138], [0.6464, 0.6036], [0.6179, 0.5754], [0.6057, 0.5371]] },
  ],
  bridgePolys: [
    { label: 'Bridge over the lava fall', points: [[0.5371, 0.2839], [0.6129, 0.2839], [0.6129, 0.3734], [0.5371, 0.3734]] },
  ],
  waterPolys: [],
  separateRoads: false,
  // S-251: the level's own battle. The Rocket Launcher joins the bar; Swarm Rockets opens in World 6.
  minWaves: 7,
  startCrystals: 640,
  defenders: [...W5_LEVEL1.defenders, 'rocket'],
  lockedSpecs: { cryo: 'a', rocket: 'a' },
  waves: W5_L2_WAVES,
  wavesByDifficulty: { easy: W5_L2_WAVES_EASY },
  countScale: undefined,
  balance: { easy: 0.16, normal: 0.22, hard: 0.34, expert: 0.34 }, // S-251: smart plans on the traced map (Dec 15)
  enemiesSummary: 'Lava Drakes, Spark Mites, Magma Slugs, Ash Imps, Tide Runners, Barnacle Brutes and Jelly Drifters',
};

// S-256: Obsidian Hall's own battle (Claude, Dec 16; Lab runs on the traced map, tools/power-plan/step9w5l3 in the
// director's repo). Seven waves split between two rifts. Obsidian Knights from Wave 1, Smoke Shades from Wave 2. Easy has
// the same waves with smaller flocks. Health is set with smart plans; the robot is a floor alarm only. Labels are for the
// Balance Lab. Do not change a number without Claude.
const W5_L3_WAVES: WaveDef[] = [
  { hp: 1.0, label: 'intro', groups: [
      { type: 'magmaslug', count: 2, gap: 1.3, path: 'both' },
      { type: 'ashimp', count: 6, gap: 0.5, delay: 2.2, path: 'both' },
      { type: 'obsidianknight', count: 1, gap: 1.3, delay: 8.2, path: 'both' },
  ] },
  { hp: 1.18, label: 'intro', groups: [
      { type: 'ashimp', count: 6, gap: 0.5, path: 'both' },
      { type: 'lavadrake', count: 2, gap: 1.3, delay: 2.2, path: 'both' },
      { type: 'cinderswarm', count: 9, gap: 0.4, delay: 4.4, path: 'both' },
      { type: 'obsidianknight', count: 2, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'smokephantom', count: 2, gap: 0.9, delay: 12.6, path: 'both' },
  ] },
  { hp: 1.4, label: 'normal', groups: [
      { type: 'smokephantom', count: 6, gap: 0.9, path: 'both' },
      { type: 'obsidianknight', count: 2, gap: 1.3, delay: 2.2, path: 'both' },
      { type: 'magmaslug', count: 2, gap: 1.3, delay: 4.4, path: 'both' },
      { type: 'ashimp', count: 9, gap: 0.5, delay: 6.6, path: 'both' },
      { type: 'lavadrake', count: 2, gap: 1.3, delay: 8.8, path: 'both' },
      { type: 'cinderswarm', count: 10, gap: 0.4, delay: 11.0, path: 'both' },
  ] },
  { hp: 1.65, label: 'normal', groups: [
      { type: 'obsidianknight', count: 3, gap: 1.3, path: 'both' },
      { type: 'magmaslug', count: 2, gap: 1.3, delay: 2.2, path: 'both' },
      { type: 'smokephantom', count: 7, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'cinderswarm', count: 13, gap: 0.4, delay: 6.6, path: 'both' },
      { type: 'lavadrake', count: 2, gap: 1.3, delay: 8.8, path: 'both' },
      { type: 'ashimp', count: 11, gap: 0.5, delay: 11.0, path: 'both' },
  ] },
  { hp: 1.95, label: 'test', groups: [
      { type: 'cinderswarm', count: 16, gap: 0.4, path: 'both' },
      { type: 'obsidianknight', count: 4, gap: 1.3, delay: 2.2, path: 'both' },
      { type: 'smokephantom', count: 9, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'lavadrake', count: 3, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'magmaslug', count: 3, gap: 1.3, delay: 8.8, path: 'both' },
      { type: 'ashimp', count: 14, gap: 0.5, delay: 11.0, path: 'both' },
  ] },
  { hp: 2.25, label: 'spike', groups: [
      { type: 'lavadrake', count: 3, gap: 1.3, path: 'both' },
      { type: 'smokephantom', count: 10, gap: 0.9, delay: 2.2, path: 'both' },
      { type: 'obsidianknight', count: 4, gap: 1.3, delay: 4.4, path: 'both' },
      { type: 'ashimp', count: 16, gap: 0.5, delay: 6.6, path: 'both' },
      { type: 'magmaslug', count: 3, gap: 1.3, delay: 8.8, path: 'both' },
      { type: 'cinderswarm', count: 18, gap: 0.4, delay: 11.0, path: 'both' },
  ] },
  { hp: 2.6, label: 'spike', groups: [
      { type: 'obsidianknight', count: 5, gap: 1.3, path: 'both' },
      { type: 'smokephantom', count: 12, gap: 0.9, delay: 2.2, path: 'both' },
      { type: 'lavadrake', count: 4, gap: 1.3, delay: 4.4, path: 'both' },
      { type: 'cinderswarm', count: 22, gap: 0.4, delay: 6.6, path: 'both' },
      { type: 'magmaslug', count: 4, gap: 1.3, delay: 8.8, path: 'both' },
      { type: 'ashimp', count: 19, gap: 0.5, delay: 11.0, path: 'both' },
  ] },
];
const W5_L3_WAVES_EASY: WaveDef[] = [
  { hp: 1.0, label: 'intro', groups: [
      { type: 'magmaslug', count: 2, gap: 1.3, path: 'both' },
      { type: 'ashimp', count: 3, gap: 0.5, delay: 2.2, path: 'both' },
      { type: 'obsidianknight', count: 1, gap: 1.3, delay: 8.2, path: 'both' },
  ] },
  { hp: 1.18, label: 'intro', groups: [
      { type: 'ashimp', count: 3, gap: 0.5, path: 'both' },
      { type: 'lavadrake', count: 2, gap: 1.3, delay: 2.2, path: 'both' },
      { type: 'cinderswarm', count: 5, gap: 0.4, delay: 4.4, path: 'both' },
      { type: 'obsidianknight', count: 2, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'smokephantom', count: 2, gap: 0.9, delay: 12.6, path: 'both' },
  ] },
  { hp: 1.4, label: 'normal', groups: [
      { type: 'smokephantom', count: 6, gap: 0.9, path: 'both' },
      { type: 'obsidianknight', count: 2, gap: 1.3, delay: 2.2, path: 'both' },
      { type: 'magmaslug', count: 2, gap: 1.3, delay: 4.4, path: 'both' },
      { type: 'ashimp', count: 3, gap: 0.5, delay: 6.6, path: 'both' },
      { type: 'lavadrake', count: 2, gap: 1.3, delay: 8.8, path: 'both' },
      { type: 'cinderswarm', count: 5, gap: 0.4, delay: 11.0, path: 'both' },
  ] },
  { hp: 1.65, label: 'normal', groups: [
      { type: 'obsidianknight', count: 3, gap: 1.3, path: 'both' },
      { type: 'magmaslug', count: 2, gap: 1.3, delay: 2.2, path: 'both' },
      { type: 'smokephantom', count: 7, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'cinderswarm', count: 7, gap: 0.4, delay: 6.6, path: 'both' },
      { type: 'lavadrake', count: 2, gap: 1.3, delay: 8.8, path: 'both' },
      { type: 'ashimp', count: 4, gap: 0.5, delay: 11.0, path: 'both' },
  ] },
  { hp: 1.95, label: 'test', groups: [
      { type: 'cinderswarm', count: 8, gap: 0.4, path: 'both' },
      { type: 'obsidianknight', count: 4, gap: 1.3, delay: 2.2, path: 'both' },
      { type: 'smokephantom', count: 9, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'lavadrake', count: 3, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'magmaslug', count: 3, gap: 1.3, delay: 8.8, path: 'both' },
      { type: 'ashimp', count: 5, gap: 0.5, delay: 11.0, path: 'both' },
  ] },
  { hp: 2.25, label: 'spike', groups: [
      { type: 'lavadrake', count: 3, gap: 1.3, path: 'both' },
      { type: 'smokephantom', count: 10, gap: 0.9, delay: 2.2, path: 'both' },
      { type: 'obsidianknight', count: 4, gap: 1.3, delay: 4.4, path: 'both' },
      { type: 'ashimp', count: 5, gap: 0.5, delay: 6.6, path: 'both' },
      { type: 'magmaslug', count: 3, gap: 1.3, delay: 8.8, path: 'both' },
      { type: 'cinderswarm', count: 9, gap: 0.4, delay: 11.0, path: 'both' },
  ] },
  { hp: 2.6, label: 'spike', groups: [
      { type: 'obsidianknight', count: 5, gap: 1.3, path: 'both' },
      { type: 'smokephantom', count: 12, gap: 0.9, delay: 2.2, path: 'both' },
      { type: 'lavadrake', count: 4, gap: 1.3, delay: 4.4, path: 'both' },
      { type: 'cinderswarm', count: 11, gap: 0.4, delay: 6.6, path: 'both' },
      { type: 'magmaslug', count: 4, gap: 1.3, delay: 8.8, path: 'both' },
      { type: 'ashimp', count: 7, gap: 0.5, delay: 11.0, path: 'both' },
  ] },
];

// ---------------------------------------------------------------------------
// World 5 · Level 4: Charger Ridge (locks air, are, ear and eer)
// Word list by Claude (S-266). Do not change a word, rune or choice without Claude.
// No choice may sound like its word (chair is never offered against chare, deer never against dear).
// vowelSound names the sound tile: air (air, are words), ear (ear, eer words); review words keep their own.
// Until the World sitting it borrows Obsidian Hall's map, towers, waves and health (stand-in).
// ---------------------------------------------------------------------------
// Written by tools/studio-tests/w5l4_list.py --ts. Copy exactly; do not retype, reorder or fix any row.
export const W5_L4_REAL_WORDS: WordEntry[] = [
  { w: 'air', kind: 'real', pattern: 'air', tiles: ['air'], targetTileIdx: 0, options: ['ear', 'or'], es: 'aire', cognate: true, sayAlso: ['heir'], vowelSound: 'air' },
  { w: 'hair', kind: 'real', pattern: 'air', tiles: ['h', 'air'], targetTileIdx: 1, options: ['hear', 'her'], es: 'pelo o cabello', sayAlso: ['hare'], vowelSound: 'air' },
  { w: 'fair', kind: 'real', pattern: 'air', tiles: ['f', 'air'], targetTileIdx: 1, options: ['fear', 'fur'], es: 'justo o feria', sayAlso: ['fare'], vowelSound: 'air' },
  { w: 'pair', kind: 'real', pattern: 'air', tiles: ['p', 'air'], targetTileIdx: 1, options: ['peer', 'par'], es: 'par', cognate: true, sayAlso: ['pare', 'pear'], vowelSound: 'air' },
  { w: 'chair', kind: 'real', pattern: 'air', tiles: ['ch', 'air'], targetTileIdx: 1, options: ['shair', 'chur'], es: 'silla', vowelSound: 'air' },
  { w: 'stair', kind: 'real', pattern: 'air', tiles: ['st', 'air'], targetTileIdx: 1, options: ['steer', 'star'], es: 'escalón', sayAlso: ['stare'], vowelSound: 'air' },
  { w: 'flair', kind: 'real', pattern: 'air', tiles: ['fl', 'air'], targetTileIdx: 1, options: ['fleer', 'flur'], es: 'talento o estilo', sayAlso: ['flare'], vowelSound: 'air' },
  { w: 'lair', kind: 'real', pattern: 'air', tiles: ['l', 'air'], targetTileIdx: 1, options: ['lear', 'lur'], es: 'guarida', vowelSound: 'air' },
  { w: 'care', kind: 'real', pattern: 'are', tiles: ['c', 'are'], targetTileIdx: 1, options: ['keer', 'car'], es: 'cuidado o cuidar', vowelSound: 'air' },
  { w: 'share', kind: 'real', pattern: 'are', tiles: ['sh', 'are'], targetTileIdx: 1, options: ['chare', 'shore'], es: 'compartir', vowelSound: 'air' },
  { w: 'rare', kind: 'real', pattern: 'are', tiles: ['r', 'are'], targetTileIdx: 1, options: ['reer', 'rar'], es: 'raro o poco común', cognate: true, vowelSound: 'air' },
  { w: 'square', kind: 'real', pattern: 'are', tiles: ['squ', 'are'], targetTileIdx: 1, options: ['squeer', 'squar'], es: 'cuadrado', vowelSound: 'air' },
  { w: 'dare', kind: 'real', pattern: 'are', tiles: ['d', 'are'], targetTileIdx: 1, options: ['dear', 'dar'], es: 'atreverse', vowelSound: 'air' },
  { w: 'spare', kind: 'real', pattern: 'are', tiles: ['sp', 'are'], targetTileIdx: 1, options: ['spear', 'spar'], es: 'de repuesto o perdonar', vowelSound: 'air' },
  { w: 'bare', kind: 'real', pattern: 'are', tiles: ['b', 'are'], targetTileIdx: 1, options: ['vare', 'bore'], es: 'desnudo o vacío', sayAlso: ['bear'], vowelSound: 'air' },
  { w: 'scare', kind: 'real', pattern: 'are', tiles: ['sc', 'are'], targetTileIdx: 1, options: ['sceer', 'scar'], es: 'asustar', vowelSound: 'air' },
  { w: 'stare', kind: 'real', pattern: 'are', tiles: ['st', 'are'], targetTileIdx: 1, options: ['steer', 'star'], es: 'mirar fijamente', sayAlso: ['stair'], vowelSound: 'air' },
  { w: 'flare', kind: 'real', pattern: 'are', tiles: ['fl', 'are'], targetTileIdx: 1, options: ['fleer', 'flur'], es: 'llamarada', sayAlso: ['flair'], vowelSound: 'air' },
  { w: 'glare', kind: 'real', pattern: 'are', tiles: ['gl', 'are'], targetTileIdx: 1, options: ['gleer', 'glar'], es: 'mirada de enojo o brillo fuerte', vowelSound: 'air' },
  { w: 'snare', kind: 'real', pattern: 'are', tiles: ['sn', 'are'], targetTileIdx: 1, options: ['sneer', 'snar'], es: 'trampa', vowelSound: 'air' },
  { w: 'hare', kind: 'real', pattern: 'are', tiles: ['h', 'are'], targetTileIdx: 1, options: ['hear', 'her'], es: 'liebre', sayAlso: ['hair'], vowelSound: 'air' },
  { w: 'mare', kind: 'real', pattern: 'are', tiles: ['m', 'are'], targetTileIdx: 1, options: ['meer', 'mar'], es: 'yegua', vowelSound: 'air' },
  { w: 'fare', kind: 'real', pattern: 'are', tiles: ['f', 'are'], targetTileIdx: 1, options: ['fear', 'far'], es: 'tarifa', sayAlso: ['fair'], vowelSound: 'air' },
  { w: 'year', kind: 'real', pattern: 'ear', tiles: ['y', 'ear'], targetTileIdx: 1, options: ['yair', 'yur'], es: 'año', vowelSound: 'ear' },
  { w: 'near', kind: 'real', pattern: 'ear', tiles: ['n', 'ear'], targetTileIdx: 1, options: ['nare', 'nur'], es: 'cerca', vowelSound: 'ear' },
  { w: 'clear', kind: 'real', pattern: 'ear', tiles: ['cl', 'ear'], targetTileIdx: 1, options: ['clair', 'clar'], es: 'claro', vowelSound: 'ear' },
  { w: 'fear', kind: 'real', pattern: 'ear', tiles: ['f', 'ear'], targetTileIdx: 1, options: ['fair', 'far'], es: 'miedo', vowelSound: 'ear' },
  { w: 'dear', kind: 'real', pattern: 'ear', tiles: ['d', 'ear'], targetTileIdx: 1, options: ['dare', 'dar'], es: 'querido', sayAlso: ['deer'], vowelSound: 'ear' },
  { w: 'ear', kind: 'real', pattern: 'ear', tiles: ['ear'], targetTileIdx: 0, options: ['air', 'or'], es: 'oreja u oído', vowelSound: 'ear' },
  { w: 'gear', kind: 'real', pattern: 'ear', tiles: ['g', 'ear'], targetTileIdx: 1, options: ['gare', 'gar'], es: 'equipo', vowelSound: 'ear' },
  { w: 'spear', kind: 'real', pattern: 'ear', tiles: ['sp', 'ear'], targetTileIdx: 1, options: ['spare', 'spar'], es: 'lanza', vowelSound: 'ear' },
  { w: 'smear', kind: 'real', pattern: 'ear', tiles: ['sm', 'ear'], targetTileIdx: 1, options: ['smair', 'smar'], es: 'manchar o untar', vowelSound: 'ear' },
  { w: 'beard', kind: 'real', pattern: 'ear', tiles: ['b', 'ear', 'd'], targetTileIdx: 1, options: ['veard', 'bard'], es: 'barba', vowelSound: 'ear' },
  { w: 'shear', kind: 'real', pattern: 'ear', tiles: ['sh', 'ear'], targetTileIdx: 1, options: ['chear', 'shor'], es: 'esquilar', sayAlso: ['sheer'], vowelSound: 'ear' },
  { w: 'peer', kind: 'real', pattern: 'eer', tiles: ['p', 'eer'], targetTileIdx: 1, options: ['pair', 'per'], es: 'compañero o mirar de cerca', sayAlso: ['pier'], vowelSound: 'ear' },
  { w: 'deer', kind: 'real', pattern: 'eer', tiles: ['d', 'eer'], targetTileIdx: 1, options: ['dare', 'dar'], es: 'venado o ciervo', sayAlso: ['dear'], vowelSound: 'ear' },
  { w: 'cheer', kind: 'real', pattern: 'eer', tiles: ['ch', 'eer'], targetTileIdx: 1, options: ['sheer', 'char'], es: 'vitorear o ánimo', vowelSound: 'ear' },
  { w: 'steer', kind: 'real', pattern: 'eer', tiles: ['st', 'eer'], targetTileIdx: 1, options: ['stair', 'star'], es: 'dirigir o guiar', vowelSound: 'ear' },
  { w: 'sheer', kind: 'real', pattern: 'eer', tiles: ['sh', 'eer'], targetTileIdx: 1, options: ['cheer', 'shor'], es: 'total o muy fino', sayAlso: ['shear'], vowelSound: 'ear' },
  { w: 'veer', kind: 'real', pattern: 'eer', tiles: ['v', 'eer'], targetTileIdx: 1, options: ['vair', 'var'], es: 'desviarse', vowelSound: 'ear' },
  { w: 'sneer', kind: 'real', pattern: 'eer', tiles: ['sn', 'eer'], targetTileIdx: 1, options: ['snare', 'snar'], es: 'burlarse', vowelSound: 'ear' },
  { w: 'farm', kind: 'real', pattern: 'ar', tiles: ['f', 'ar', 'm'], targetTileIdx: 1, options: ['form', 'furm'], es: 'granja', vowelSound: 'ar' },
  { w: 'storm', kind: 'real', pattern: 'or', tiles: ['st', 'or', 'm'], targetTileIdx: 1, options: ['starm', 'sturm'], es: 'tormenta', vowelSound: 'or' },
  { w: 'bird', kind: 'real', pattern: 'ir', tiles: ['b', 'ir', 'd'], targetTileIdx: 1, options: ['vird', 'bard'], es: 'pájaro o ave', vowelSound: 'er' },
  { w: 'burn', kind: 'real', pattern: 'ur', tiles: ['b', 'ur', 'n'], targetTileIdx: 1, options: ['vurn', 'barn'], es: 'quemar', sayAlso: ['bern'], vowelSound: 'er' },
  { w: 'more', kind: 'real', pattern: 'ore', tiles: ['m', 'ore'], targetTileIdx: 1, options: ['mar', 'mow'], es: 'más', vowelSound: 'or' },
  { w: 'board', kind: 'real', pattern: 'oar', tiles: ['b', 'oar', 'd'], targetTileIdx: 1, options: ['voard', 'burd'], es: 'tabla', sayAlso: ['bored'], vowelSound: 'or' },
  { w: 'star', kind: 'real', pattern: 'ar', tiles: ['st', 'ar'], targetTileIdx: 1, options: ['stor', 'stur'], es: 'estrella', vowelSound: 'ar' },
  { w: 'shirt', kind: 'real', pattern: 'ir', tiles: ['sh', 'ir', 't'], targetTileIdx: 1, options: ['chirt', 'short'], es: 'camisa', vowelSound: 'er' },
  { w: 'church', kind: 'real', pattern: 'ur', tiles: ['ch', 'ur', 'ch'], targetTileIdx: 1, options: ['shursh', 'charch'], es: 'iglesia', vowelSound: 'er' },
  { w: 'shore', kind: 'real', pattern: 'ore', tiles: ['sh', 'ore'], targetTileIdx: 1, options: ['chore', 'shire'], es: 'orilla', vowelSound: 'or' },
  { w: 'warm', kind: 'real', pattern: 'w_rule', tiles: ['w', 'ar', 'm'], targetTileIdx: 1, options: ['farm', 'wim'], es: 'tibio', vowelSound: 'or' },
  { w: 'north', kind: 'real', pattern: 'or', tiles: ['n', 'or', 'th'], targetTileIdx: 1, options: ['narth', 'nurth'], es: 'norte', cognate: true, vowelSound: 'or' },
  { w: 'turn', kind: 'real', pattern: 'ur', tiles: ['t', 'ur', 'n'], targetTileIdx: 1, options: ['torn', 'tan'], es: 'girar o turno', sayAlso: ['tern'], vowelSound: 'er' },
  { w: 'first', kind: 'real', pattern: 'ir', tiles: ['f', 'ir', 'st'], targetTileIdx: 1, options: ['forst', 'fist'], es: 'primero', vowelSound: 'er' },
  { w: 'dark', kind: 'real', pattern: 'ar', tiles: ['d', 'ar', 'k'], targetTileIdx: 1, options: ['durk', 'dack'], es: 'oscuro', vowelSound: 'ar' },
  { w: 'roar', kind: 'real', pattern: 'oar', tiles: ['r', 'oar'], targetTileIdx: 1, options: ['rar', 'row'], es: 'rugido o rugir', vowelSound: 'or' },
  { w: 'score', kind: 'real', pattern: 'ore', tiles: ['sc', 'ore'], targetTileIdx: 1, options: ['scar', 'scone'], es: 'puntos o anotar', vowelSound: 'or' },
];

export const W5_L4_RUNES: WordEntry[] = [
  { w: 'pairf', kind: 'rune', pattern: 'air', tiles: ['p', 'air', 'f'], targetTileIdx: 1, options: ['peerf', 'parf'], azureRef: 'pairf', vowelSound: 'air', noSpeak: true },
  { w: 'crare', kind: 'rune', pattern: 'are', tiles: ['cr', 'are'], targetTileIdx: 1, options: ['creer', 'crar'], azureRef: 'crare', vowelSound: 'air', noSpeak: true },
  { w: 'steern', kind: 'rune', pattern: 'eer', tiles: ['st', 'eer', 'n'], targetTileIdx: 1, options: ['stairn', 'starn'], azureRef: 'steern', vowelSound: 'ear', noSpeak: true },
  { w: 'pairp', kind: 'rune', pattern: 'air', tiles: ['p', 'air', 'p'], targetTileIdx: 1, options: ['peerp', 'parp'], azureRef: 'pairp', vowelSound: 'air', noSpeak: true },
  { w: 'plare', kind: 'rune', pattern: 'are', tiles: ['pl', 'are'], targetTileIdx: 1, options: ['pleer', 'plar'], azureRef: 'plare', vowelSound: 'air', noSpeak: true },
  { w: 'smeerk', kind: 'rune', pattern: 'eer', tiles: ['sm', 'eer', 'k'], targetTileIdx: 1, options: ['smairk', 'smark'], azureRef: 'smeerk', vowelSound: 'ear', noSpeak: true },
  { w: 'smare', kind: 'rune', pattern: 'are', tiles: ['sm', 'are'], targetTileIdx: 1, options: ['smeer', 'smar'], azureRef: 'smare', vowelSound: 'air', noSpeak: true },
  { w: 'snairp', kind: 'rune', pattern: 'air', tiles: ['sn', 'air', 'p'], targetTileIdx: 1, options: ['sneerp', 'snarp'], azureRef: 'snairp', vowelSound: 'air', noSpeak: true },
  { w: 'trare', kind: 'rune', pattern: 'are', tiles: ['tr', 'are'], targetTileIdx: 1, options: ['treer', 'trar'], azureRef: 'trare', vowelSound: 'air', noSpeak: true },
  { w: 'reerm', kind: 'rune', pattern: 'eer', tiles: ['r', 'eer', 'm'], targetTileIdx: 1, options: ['rairm', 'rarm'], azureRef: 'reerm', vowelSound: 'ear', noSpeak: true },
  { w: 'frare', kind: 'rune', pattern: 'are', tiles: ['fr', 'are'], targetTileIdx: 1, options: ['freer', 'frar'], azureRef: 'frare', vowelSound: 'air', noSpeak: true },
  { w: 'veersh', kind: 'rune', pattern: 'eer', tiles: ['v', 'eer', 'sh'], targetTileIdx: 1, options: ['vairsh', 'varsh'], azureRef: 'veersh', vowelSound: 'ear', noSpeak: true },
  { w: 'grare', kind: 'rune', pattern: 'are', tiles: ['gr', 'are'], targetTileIdx: 1, options: ['greer', 'grar'], azureRef: 'grare', vowelSound: 'air', noSpeak: true },
  { w: 'keern', kind: 'rune', pattern: 'eer', tiles: ['k', 'eer', 'n'], targetTileIdx: 1, options: ['kairn', 'karn'], azureRef: 'keern', vowelSound: 'ear', noSpeak: true },
  { w: 'fairm', kind: 'rune', pattern: 'air', tiles: ['f', 'air', 'm'], targetTileIdx: 1, options: ['feerm', 'furm'], azureRef: 'fairm', vowelSound: 'air', noSpeak: true },
  { w: 'thare', kind: 'rune', pattern: 'are', tiles: ['th', 'are'], targetTileIdx: 1, options: ['theer', 'thar'], azureRef: 'thare', vowelSound: 'air', noSpeak: true },
  { w: 'sheerd', kind: 'rune', pattern: 'eer', tiles: ['sh', 'eer', 'd'], targetTileIdx: 1, options: ['shaird', 'shard'], azureRef: 'sheerd', vowelSound: 'ear', noSpeak: true },
];

export const W5_L4_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Charger Ridge',
    subtitle: 'World 5 · Level 4 Opening',
    beats: [
      {
        id: 'w5-l04-open-v1-1',
        image: '/src/assets/images/cutscene_w5_l4_opening_r1_1798654875813.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Charger Ridge. Two roads run down two ridges to the flare. Hold both. Read every air, are, ear and eer word.',
        ],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Charger Ridge Held',
    subtitle: 'World 5 · Level 4 Victory',
    beats: [
      {
        id: 'w5-l04-vic-v1-1',
        image: '/src/assets/images/cutscene_w5_l4_victory_r1_1798654879590.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Charger Ridge is held. The flare still burns.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Ridge Fell',
    subtitle: 'World 5 · Level 4 Defeat',
    beats: [
      {
        id: 'w5-l04-def-v1-1',
        image: '/src/assets/images/cutscene_w5_defeat_r1_1798654886590.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the ridge. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

// S-253: Obsidian Hall. S-256 gave it its own map, towers, waves and health.
export const W5_LEVEL3: LevelConfig = {
  ...W5_LEVEL2,
  id: 'w5-l3',
  num: 3,
  name: 'Obsidian Hall',
  headline: 'Hold Obsidian Hall',
  description:
    'A roofless hall of black glass inside the volcano. Hold the throne while you read words with ore, oar and the w rule.',
  wordsSummary: 'ore and oar, and the w rule (want, war, word), with the blends and digraphs you know, plus runes',
  rewardSummary: 'Obsidian Hall held',
  nextLevelId: 'w5-l4',
  vowels: ['ore', 'oar', 'w_rule'],
  runeRate: 0.3,
  realWords: W5_L3_REAL_WORDS,
  runes: W5_L3_RUNES,
  cutscenes: W5_L3_CUTSCENES,
  // S-256: the hall, traced by Claude from the painting (docs/BRIEF-W5-L3.md in the director's repo). Two roads, from the
  // west rift and the east rift, join in the nave and end at the throne. Eight pillars: no tower. Do not move a point
  // without Claude: health is set on these roads.
  backdropImage: '/src/assets/images/map_w5_l3_obsidian_hall_1797435344191.jpg',
  pathUv: [[0.0414, 0.2864], [0.0624, 0.2703], [0.0858, 0.2557], [0.1671, 0.2123], [0.1814, 0.1779], [0.1814, 0.1277], [0.1964, 0.101], [0.3257, 0.101], [0.3407, 0.1277], [0.3407, 0.3135], [0.3557, 0.3402], [0.4864, 0.3402], [0.5014, 0.3668], [0.5014, 0.4158], [0.4864, 0.4425], [0.3636, 0.4425], [0.3486, 0.4691], [0.3486, 0.614], [0.3636, 0.6407], [0.6364, 0.6407], [0.6514, 0.6673], [0.6514, 0.7598], [0.6364, 0.7867], [0.5086, 0.789]],
  extraPathsUv: [[[0.9643, 0.2212], [0.9483, 0.223], [0.9264, 0.2238], [0.8379, 0.2238], [0.8229, 0.1971], [0.8229, 0.129], [0.8079, 0.1023], [0.6743, 0.1023], [0.6593, 0.129], [0.6593, 0.3135], [0.6443, 0.3402], [0.5164, 0.3402], [0.5014, 0.3668], [0.5014, 0.4158], [0.4864, 0.4425], [0.3636, 0.4425], [0.3486, 0.4691], [0.3486, 0.614], [0.3636, 0.6407], [0.6364, 0.6407], [0.6514, 0.6673], [0.6514, 0.7598], [0.6364, 0.7867], [0.5086, 0.789]]],
  riftUv: [0.0414, 0.2864],
  extraRiftsUv: [[0.9643, 0.2212]],
  campUv: [0.505, 0.79],
  wardenUv: [0.42, 0.84],
  riverUv: [],
  noBuildZones: [],
  noBuildPolys: [
    { label: 'Obsidian pillar', points: [[0.52, 0.1944], [0.5173, 0.2123], [0.51, 0.2254], [0.5, 0.2302], [0.49, 0.2254], [0.4827, 0.2123], [0.48, 0.1944], [0.4827, 0.1765], [0.49, 0.1634], [0.5, 0.1586], [0.51, 0.1634], [0.5173, 0.1765]] },
    { label: 'Obsidian pillar', points: [[0.2821, 0.3939], [0.2795, 0.4118], [0.2721, 0.4249], [0.2621, 0.4297], [0.2521, 0.4249], [0.2448, 0.4118], [0.2421, 0.3939], [0.2448, 0.376], [0.2521, 0.3629], [0.2621, 0.3581], [0.2721, 0.3629], [0.2795, 0.376]] },
    { label: 'Obsidian pillar', points: [[0.7579, 0.3951], [0.7552, 0.413], [0.7479, 0.4261], [0.7379, 0.4309], [0.7279, 0.4261], [0.7205, 0.413], [0.7179, 0.3951], [0.7205, 0.3772], [0.7279, 0.3641], [0.7379, 0.3593], [0.7479, 0.3641], [0.7552, 0.3772]] },
    { label: 'Obsidian pillar', points: [[0.4593, 0.5563], [0.4566, 0.5742], [0.4493, 0.5873], [0.4393, 0.5921], [0.4293, 0.5873], [0.422, 0.5742], [0.4193, 0.5563], [0.422, 0.5384], [0.4293, 0.5253], [0.4393, 0.5205], [0.4493, 0.5253], [0.4566, 0.5384]] },
    { label: 'Obsidian pillar', points: [[0.5807, 0.5563], [0.578, 0.5742], [0.5707, 0.5873], [0.5607, 0.5921], [0.5507, 0.5873], [0.5434, 0.5742], [0.5407, 0.5563], [0.5434, 0.5384], [0.5507, 0.5253], [0.5607, 0.5205], [0.5707, 0.5253], [0.578, 0.5384]] },
    { label: 'Obsidian pillar', points: [[0.7579, 0.5512], [0.7552, 0.5691], [0.7479, 0.5822], [0.7379, 0.587], [0.7279, 0.5822], [0.7205, 0.5691], [0.7179, 0.5512], [0.7205, 0.5332], [0.7279, 0.5201], [0.7379, 0.5153], [0.7479, 0.5201], [0.7552, 0.5332]] },
    { label: 'Obsidian pillar', points: [[0.2821, 0.7008], [0.2795, 0.7187], [0.2721, 0.7318], [0.2621, 0.7366], [0.2521, 0.7318], [0.2448, 0.7187], [0.2421, 0.7008], [0.2448, 0.6829], [0.2521, 0.6698], [0.2621, 0.665], [0.2721, 0.6698], [0.2795, 0.6829]] },
    { label: 'Obsidian pillar', points: [[0.4407, 0.7046], [0.438, 0.7225], [0.4307, 0.7356], [0.4207, 0.7404], [0.4107, 0.7356], [0.4034, 0.7225], [0.4007, 0.7046], [0.4034, 0.6867], [0.4107, 0.6736], [0.4207, 0.6688], [0.4307, 0.6736], [0.438, 0.6867]] },
  ],
  bridgePolys: [],
  waterPolys: [],
  separateRoads: false,
  // S-256: the level's own battle. The Prism Tower joins the bar; Rainbow Prism opens in World 6.
  minWaves: 7,
  startCrystals: 640,
  defenders: [...W5_LEVEL2.defenders, 'prism'],
  lockedSpecs: { cryo: 'a', rocket: 'a', prism: 'a' },
  waves: W5_L3_WAVES,
  wavesByDifficulty: { easy: W5_L3_WAVES_EASY },
  countScale: undefined,
  balance: { easy: 0.12, normal: 0.22, hard: 0.25, expert: 0.27 }, // S-256: smart plans on the traced map (Dec 16)
  enemiesSummary: 'Obsidian Knights, Smoke Shades, Lava Drakes, Spark Mites, Magma Slugs and Ash Imps',
};

const W5_L4_WAVES: WaveDef[] = [
  { hp: 1.0, label: 'intro', groups: [
      { type: 'lavadrake', count: 3, gap: 1.3, path: 'both' },
      { type: 'cinderswarm', count: 19, gap: 0.4, delay: 2.2, path: 'both' },
      { type: 'rockcharger', count: 1, gap: 1.4, delay: 8.2, path: 'both' },
  ] },
  { hp: 1.18, label: 'intro', groups: [
      { type: 'cinderswarm', count: 13, gap: 0.4, path: 'both' },
      { type: 'obsidianknight', count: 2, gap: 1.3, delay: 2.2, path: 'both' },
      { type: 'smokephantom', count: 5, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'rockcharger', count: 4, gap: 1.4, delay: 6.6, path: 'both' },
      { type: 'emberhound', count: 4, gap: 0.45, delay: 12.6, path: 'both' },
  ] },
  { hp: 1.4, label: 'normal', groups: [
      { type: 'rockcharger', count: 3, gap: 1.4, path: 'both' },
      { type: 'emberhound', count: 10, gap: 0.45, delay: 2.2, path: 'both' },
      { type: 'lavadrake', count: 2, gap: 1.3, delay: 4.4, path: 'both' },
      { type: 'cinderswarm', count: 11, gap: 0.4, delay: 6.6, path: 'both' },
      { type: 'obsidianknight', count: 2, gap: 1.3, delay: 8.8, path: 'both' },
      { type: 'smokephantom', count: 4, gap: 0.9, delay: 11.0, path: 'both' },
  ] },
  { hp: 1.65, label: 'normal', groups: [
      { type: 'emberhound', count: 13, gap: 0.45, path: 'both' },
      { type: 'rockcharger', count: 4, gap: 1.4, delay: 2.2, path: 'both' },
      { type: 'smokephantom', count: 5, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'lavadrake', count: 3, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'cinderswarm', count: 15, gap: 0.4, delay: 8.8, path: 'both' },
      { type: 'obsidianknight', count: 2, gap: 1.3, delay: 11.0, path: 'both' },
  ] },
  { hp: 1.95, label: 'test', groups: [
      { type: 'smokephantom', count: 6, gap: 0.9, path: 'both' },
      { type: 'rockcharger', count: 5, gap: 1.4, delay: 2.2, path: 'both' },
      { type: 'emberhound', count: 15, gap: 0.45, delay: 4.4, path: 'both' },
      { type: 'obsidianknight', count: 3, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'cinderswarm', count: 18, gap: 0.4, delay: 8.8, path: 'both' },
      { type: 'lavadrake', count: 3, gap: 1.3, delay: 11.0, path: 'both' },
  ] },
  { hp: 2.25, label: 'spike', groups: [
      { type: 'obsidianknight', count: 3, gap: 1.3, path: 'both' },
      { type: 'emberhound', count: 18, gap: 0.45, delay: 2.2, path: 'both' },
      { type: 'rockcharger', count: 6, gap: 1.4, delay: 4.4, path: 'both' },
      { type: 'lavadrake', count: 4, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'smokephantom', count: 7, gap: 0.9, delay: 8.8, path: 'both' },
      { type: 'cinderswarm', count: 21, gap: 0.4, delay: 11.0, path: 'both' },
  ] },
  { hp: 2.6, label: 'spike', groups: [
      { type: 'rockcharger', count: 7, gap: 1.4, path: 'both' },
      { type: 'emberhound', count: 11, gap: 0.45, delay: 2.2, path: 'both' },
      { type: 'smokephantom', count: 9, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'obsidianknight', count: 4, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'emberhound', count: 10, gap: 0.45, delay: 8.8, path: 'both' },
      { type: 'lavadrake', count: 5, gap: 1.3, delay: 11.0, path: 'both' },
      { type: 'cinderswarm', count: 24, gap: 0.4, delay: 13.2, path: 'both' },
  ] },
];

const W5_L4_WAVES_EASY: WaveDef[] = [
  { hp: 1.0, label: 'intro', groups: [
      { type: 'lavadrake', count: 1, gap: 1.3, path: 'both' },
      { type: 'cinderswarm', count: 6, gap: 0.4, delay: 2.2, path: 'both' },
      { type: 'rockcharger', count: 1, gap: 1.4, delay: 8.2, path: 'both' },
  ] },
  { hp: 1.18, label: 'intro', groups: [
      { type: 'cinderswarm', count: 4, gap: 0.4, path: 'both' },
      { type: 'obsidianknight', count: 2, gap: 1.3, delay: 2.2, path: 'both' },
      { type: 'smokephantom', count: 5, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'rockcharger', count: 2, gap: 1.4, delay: 6.6, path: 'both' },
      { type: 'emberhound', count: 1, gap: 0.45, delay: 12.6, path: 'both' },
  ] },
  { hp: 1.4, label: 'normal', groups: [
      { type: 'rockcharger', count: 2, gap: 1.4, path: 'both' },
      { type: 'emberhound', count: 3, gap: 0.45, delay: 2.2, path: 'both' },
      { type: 'lavadrake', count: 1, gap: 1.3, delay: 4.4, path: 'both' },
      { type: 'cinderswarm', count: 4, gap: 0.4, delay: 6.6, path: 'both' },
      { type: 'obsidianknight', count: 2, gap: 1.3, delay: 8.8, path: 'both' },
      { type: 'smokephantom', count: 4, gap: 0.9, delay: 11.0, path: 'both' },
  ] },
  { hp: 1.65, label: 'normal', groups: [
      { type: 'emberhound', count: 4, gap: 0.45, path: 'both' },
      { type: 'rockcharger', count: 2, gap: 1.4, delay: 2.2, path: 'both' },
      { type: 'smokephantom', count: 5, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'lavadrake', count: 1, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'cinderswarm', count: 5, gap: 0.4, delay: 8.8, path: 'both' },
      { type: 'obsidianknight', count: 2, gap: 1.3, delay: 11.0, path: 'both' },
  ] },
  { hp: 1.95, label: 'test', groups: [
      { type: 'smokephantom', count: 6, gap: 0.9, path: 'both' },
      { type: 'rockcharger', count: 3, gap: 1.4, delay: 2.2, path: 'both' },
      { type: 'emberhound', count: 5, gap: 0.45, delay: 4.4, path: 'both' },
      { type: 'obsidianknight', count: 3, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'cinderswarm', count: 6, gap: 0.4, delay: 8.8, path: 'both' },
      { type: 'lavadrake', count: 1, gap: 1.3, delay: 11.0, path: 'both' },
  ] },
  { hp: 2.25, label: 'spike', groups: [
      { type: 'obsidianknight', count: 3, gap: 1.3, path: 'both' },
      { type: 'emberhound', count: 6, gap: 0.45, delay: 2.2, path: 'both' },
      { type: 'rockcharger', count: 3, gap: 1.4, delay: 4.4, path: 'both' },
      { type: 'lavadrake', count: 1, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'smokephantom', count: 7, gap: 0.9, delay: 8.8, path: 'both' },
      { type: 'cinderswarm', count: 7, gap: 0.4, delay: 11.0, path: 'both' },
  ] },
  { hp: 2.6, label: 'spike', groups: [
      { type: 'rockcharger', count: 4, gap: 1.4, path: 'both' },
      { type: 'emberhound', count: 4, gap: 0.45, delay: 2.2, path: 'both' },
      { type: 'smokephantom', count: 9, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'obsidianknight', count: 4, gap: 1.3, delay: 6.6, path: 'both' },
      { type: 'emberhound', count: 3, gap: 0.45, delay: 8.8, path: 'both' },
      { type: 'lavadrake', count: 1, gap: 1.3, delay: 11.0, path: 'both' },
      { type: 'cinderswarm', count: 8, gap: 0.4, delay: 13.2, path: 'both' },
  ] },
];

// S-270: Charger Ridge's own map, traced by Claude from the painting (docs/BRIEF-W5-L4.md in the director's repo). Two roads,
// from the west rift and the east rift, run down two ridges and meet at the flare. The gorge between them: no tower. Do not
// move a point without Claude: health is set on these roads.
export const W5_LEVEL4: LevelConfig = {
  ...W5_LEVEL3,
  id: 'w5-l4',
  num: 4,
  name: 'Charger Ridge',
  headline: 'Hold Charger Ridge',
  description:
    'Two ridges split by a gorge, with a road down each one. Hold the flare while you read words with air, are, ear and eer.',
  wordsSummary: 'air and are (one sound), ear and eer (one sound), with the blends and digraphs you know, plus runes',
  rewardSummary: 'Charger Ridge held',
  nextLevelId: 'w5-l5',
  vowels: ['air', 'are', 'ear', 'eer'],
  runeRate: 0.32,
  realWords: W5_L4_REAL_WORDS,
  runes: W5_L4_RUNES,
  cutscenes: W5_L4_CUTSCENES,
  backdropImage: '/src/assets/images/map_w5_l4_charger_ridge_1797475931697.jpg',
  pathUv: [[0.2536, 0.0844], [0.2536, 0.2483], [0.2686, 0.2749], [0.375, 0.2749], [0.39, 0.3016], [0.39, 0.4887], [0.375, 0.5153], [0.285, 0.5153], [0.27, 0.542], [0.27, 0.669], [0.2831, 0.7088], [0.4312, 0.8577], [0.4587, 0.8784], [0.5, 0.9003]],
  extraPathsUv: [[[0.7464, 0.0844], [0.7464, 0.2483], [0.7314, 0.2749], [0.625, 0.2749], [0.61, 0.3016], [0.61, 0.4887], [0.625, 0.5153], [0.715, 0.5153], [0.73, 0.542], [0.73, 0.669], [0.7169, 0.7088], [0.5688, 0.8577], [0.5413, 0.8784], [0.5, 0.9003]]],
  riftUv: [0.2536, 0.0844],
  extraRiftsUv: [[0.7464, 0.0844]],
  campUv: [0.5, 0.9003],
  wardenUv: [0.42, 0.86],
  riverUv: [],
  noBuildZones: [],
  noBuildPolys: [
    { label: 'gorge', points: [[0.42, 0.0], [0.58, 0.0], [0.5714, 0.1279], [0.5657, 0.3197], [0.55, 0.5115], [0.53, 0.601], [0.5, 0.6752], [0.47, 0.601], [0.45, 0.5115], [0.4343, 0.3197], [0.4286, 0.1279]] },
  ],
  bridgePolys: [],
  waterPolys: [],
  separateRoads: true,
  // S-270: the level's own battle. The Shock Trap joins the bar; Storm Trap and Overload Trap open with the tower.
  minWaves: 7,
  startCrystals: 640,
  defenders: [...W5_LEVEL3.defenders, 'shocktrap'],
  lockedSpecs: { cryo: 'a', rocket: 'a', prism: 'a' },
  waves: W5_L4_WAVES,
  wavesByDifficulty: { easy: W5_L4_WAVES_EASY },
  countScale: undefined,
  balance: { easy: 0.06, normal: 0.09, hard: 0.12, expert: 0.14 }, // S-270: smart plans on the traced map (Dec 17). S-284: Expert 0.14 with the trap retune (Dec 18; S-273's 0.17 was set while traps held the roads)
  trapPower: { spike: 0.5, fog: 0.5 }, // S-284: ground-hold check (Dec 18). Do not change without Claude.
  enemiesSummary: 'Rock Chargers, Ember Hounds, Obsidian Knights, Smoke Shades, Lava Drakes and Cinder Swarms',
};

// ---------------------------------------------------------------------------
// S-276 (Claude, Dec 17): World 5 · Level 5, Titan Forge, the World 5 boss level. The boss review: every r sound.
// Four locks by sound (lockGroups): ar; or (or, ore, oar); er (er, ir, ur); air (air, are). Every word and rune comes
// from W5-L1 to W5-L4 with the same tiles, tap choices, speech rule and clip, so they are picked from those banks by
// name. Do not add, drop or change a word without Claude. S-280 gave it its own map, waves and health.
// ---------------------------------------------------------------------------
function pickWords(pool: WordEntry[], names: string[]): WordEntry[] {
  return names.map((n) => {
    const e = pool.find((x) => x.w === n);
    if (!e) throw new Error('Boss level word is not in an earlier bank: ' + n);
    return e;
  });
}

export const W5_L5_REAL_WORDS: WordEntry[] = pickWords(
  [...W5_L1_REAL_WORDS, ...W5_L2_REAL_WORDS, ...W5_L3_REAL_WORDS, ...W5_L4_REAL_WORDS],
  [
  'spark', 'charge', 'march', 'harsh', 'sharp', 'scar', 'barn', 'chart', 'yard', 'arch', 'star', 'dark',
  'carve', 'forge', 'storm', 'horn', 'torch', 'scorn', 'thorn', 'fork', 'score', 'shore', 'core', 'swore',
  'roar', 'board', 'soar', 'stern', 'serve', 'verse', 'herd', 'swerve', 'first', 'birth', 'third', 'swirl',
  'stir', 'burn', 'burst', 'curve', 'churn', 'surge', 'air', 'chair', 'stair', 'flair', 'lair', 'share',
  'scare', 'square', 'glare', 'flare', 'stare', 'spare', 'near', 'clear', 'spear', 'steer', 'cheer', 'swarm',
  ]
);

export const W5_L5_RUNES: WordEntry[] = pickWords(
  [...W5_L1_RUNES, ...W5_L2_RUNES, ...W5_L3_RUNES, ...W5_L4_RUNES],
  [
  'plarth', 'slarb', 'drarp', 'flark', 'blorsh', 'grorch', 'plore', 'jore', 'stoard',
  'sherb', 'plerk', 'smirb', 'flirb', 'blurp', 'drurt', 'pairf', 'plare',
  ]
);

export const W5_L5_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Titan Forge',
    subtitle: 'World 5 · Level 5 Opening',
    beats: [
      {
        id: 'w5-l05-open-v1-1',
        image: '/src/assets/images/cutscene_w5_l5_opening_r1_1798654886703.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Titan Forge. The rift is open in the heart of the forge. Read every r sound and hold the flare.',
        ],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'The Forge Went Dark',
    subtitle: 'World 5 · Level 5 Victory',
    beats: [
      {
        id: 'w5-l05-vic-v1-1',
        image: '/src/assets/images/cutscene_w3_l1_victory_1795720712044.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The forge went dark. The caldera is safe.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Forge Fell',
    subtitle: 'World 5 · Level 5 Defeat',
    beats: [
      {
        id: 'w5-l05-def-v1-1',
        image: '/src/assets/images/cutscene_w5_defeat_r1_1798654886590.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the forge. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

// S-280: Titan Forge waves (one road, one list for every difficulty). The Titan comes only on the Final Wave.
export const W5_L5_WAVES: WaveDef[] = [
  {
    hp: 1.0,
    groups: [
      { type: 'obsidianknight', count: 5, gap: 1.3 },
      { type: 'cinderswarm', count: 14, gap: 0.4, delay: 2.2 },
      { type: 'fireelemental', count: 1, gap: 1.2, delay: 10.4 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'magmaslug', count: 5, gap: 1.4 },
      { type: 'smokephantom', count: 3, gap: 0.9, delay: 2.2 },
      { type: 'emberhound', count: 7, gap: 0.45, delay: 4.4 },
      { type: 'fireelemental', count: 2, gap: 1.2, delay: 6.6 },
      { type: 'ashimp', count: 9, gap: 0.5, delay: 8.8 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'rockcharger', count: 3, gap: 1.4 },
      { type: 'fireelemental', count: 6, gap: 1.2, delay: 2.2 },
      { type: 'lavadrake', count: 3, gap: 1.3, delay: 4.4 },
      { type: 'emberhound', count: 9, gap: 0.45, delay: 6.6 },
      { type: 'obsidianknight', count: 3, gap: 1.3, delay: 8.8 },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'smokephantom', count: 5, gap: 0.9 },
      { type: 'fireelemental', count: 9, gap: 1.2, delay: 2.2 },
      { type: 'magmaslug', count: 5, gap: 1.4, delay: 4.4 },
      { type: 'cinderswarm', count: 16, gap: 0.4, delay: 6.6 },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'obsidianknight', count: 5, gap: 1.3 },
      { type: 'fireelemental', count: 9, gap: 1.2, delay: 2.2 },
      { type: 'rockcharger', count: 5, gap: 1.4, delay: 4.4 },
      { type: 'emberhound', count: 14, gap: 0.45, delay: 6.6 },
      { type: 'ashimp', count: 12, gap: 0.5, delay: 8.8 },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'lavadrake', count: 5, gap: 1.3 },
      { type: 'fireelemental', count: 12, gap: 1.2, delay: 2.2 },
      { type: 'smokephantom', count: 6, gap: 0.9, delay: 4.4 },
      { type: 'magmaslug', count: 5, gap: 1.4, delay: 6.6 },
      { type: 'cinderswarm', count: 19, gap: 0.4, delay: 8.8 },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'ashtitan', count: 1, gap: 1, finalOnly: true },
      { type: 'fireelemental', count: 7, gap: 1.2, delay: 2.2 },
      { type: 'obsidianknight', count: 5, gap: 1.3, delay: 4.4 },
      { type: 'rockcharger', count: 5, gap: 1.4, delay: 6.6 },
      { type: 'emberhound', count: 12, gap: 0.45, delay: 8.8 },
      { type: 'lavadrake', count: 5, gap: 1.3, delay: 11.0 },
    ],
  },
];

export const W5_LEVEL5: LevelConfig = {
  ...W5_LEVEL4,
  id: 'w5-l5',
  num: 5,
  name: 'Titan Forge',
  headline: 'Hold Titan Forge',
  description:
    'The great forge of a giant, in the middle of the caldera. Hold the flare while you read words with every r sound.',
  wordsSummary: 'every r sound: ar; or, ore, oar; er, ir, ur; air, are, plus review words and runes',
  rewardSummary: 'The forge went dark. World 5 complete',
  nextLevelId: 'w6-l1', // S-287
  // S-280: the Titan Forge map, traced from the painting. One road out of the rift in the middle. Do not change a
  // point without Claude.
  backdropImage: '/src/assets/images/map_w5_l5_titan_forge_1797526636604.jpg',
  pathUv: [
    [0.5129, 0.5077], [0.5594, 0.5104], [0.5793, 0.5514], [0.5793, 0.6046], [0.5449, 0.6445], [0.4751, 0.6445],
    [0.4407, 0.5834], [0.4407, 0.446], [0.4751, 0.3849], [0.6249, 0.3849], [0.6593, 0.446], [0.6593, 0.7215],
    [0.6249, 0.7826], [0.3944, 0.7826], [0.36, 0.7215], [0.36, 0.2772], [0.3256, 0.2161], [0.1415, 0.2161],
    [0.1018, 0.2364], [0.0893, 0.2839],
  ],
  extraPathsUv: [],
  riftUv: [0.5129, 0.5077],
  extraRiftsUv: [],
  campUv: [0.0893, 0.2839],
  wardenUv: [0.14, 0.4],
  riverUv: [],
  noBuildZones: [],
  noBuildPolys: [
    {
      label: 'Forge: anvil, dais and molten metal',
      points: [
        [0.4557, 0.4066], [0.5607, 0.4066], [0.5714, 0.4246], [0.6393, 0.422], [0.6443, 0.4668],
        [0.6286, 0.5013], [0.5643, 0.5013], [0.5557, 0.5627], [0.4571, 0.5691],
      ],
    },
    {
      label: 'Lava pool (north-east)',
      points: [
        [0.9036, 0.2302], [0.8973, 0.2668], [0.8799, 0.2962], [0.8547, 0.3125], [0.8267, 0.3125],
        [0.8015, 0.2962], [0.7841, 0.2668], [0.7779, 0.2302], [0.7841, 0.1936], [0.8015, 0.1642],
        [0.8267, 0.1479], [0.8547, 0.1479], [0.8799, 0.1642], [0.8973, 0.1936],
      ],
    },
    {
      label: 'Lava pool (west)',
      points: [
        [0.18, 0.6586], [0.1736, 0.6952], [0.1558, 0.7246], [0.13, 0.7409], [0.1014, 0.7409], [0.0756, 0.7246],
        [0.0578, 0.6952], [0.0514, 0.6586], [0.0578, 0.6219], [0.0756, 0.5926], [0.1014, 0.5763],
        [0.13, 0.5763], [0.1558, 0.5926], [0.1736, 0.6219],
      ],
    },
    {
      label: 'Lava pool (south-east)',
      points: [
        [0.9157, 0.7161], [0.9089, 0.7527], [0.8899, 0.7821], [0.8624, 0.7984], [0.8319, 0.7984],
        [0.8044, 0.7821], [0.7854, 0.7527], [0.7786, 0.7161], [0.7854, 0.6795], [0.8044, 0.6501],
        [0.8319, 0.6338], [0.8624, 0.6338], [0.8899, 0.6501], [0.9089, 0.6795],
      ],
    },
  ],
  bridgePolys: [],
  waterPolys: [],
  separateRoads: false,
  minWaves: 7,
  startCrystals: 760,
  defenders: [...W5_LEVEL4.defenders, 'plasma'],
  lockedSpecs: { ...W5_LEVEL4.lockedSpecs, plasma: 'a' },
  waves: W5_L5_WAVES,
  wavesByDifficulty: undefined,
  balance: { easy: 0.11, normal: 0.23, hard: 0.19, expert: 0.2 }, // S-284: Expert 0.20 with the trap retune (Dec 18)
  trapPower: { spike: 0.5, fog: 0.5 }, // S-284: ground-hold check (Dec 18). Do not change without Claude.
  enemiesSummary: 'Fire Elementals with every World 5 creature, then the Ashfall Titan',
  vowels: ['ar', 'or', 'er', 'air'],
  lockGroups: { ore: 'or', oar: 'or', ir: 'er', ur: 'er', are: 'air' },
  runeRate: 0.3,
  realWords: W5_L5_REAL_WORDS,
  runes: W5_L5_RUNES,
  cutscenes: W5_L5_CUTSCENES,
};

// ---------------------------------------------------------------------------
// S-287 (Claude, Dec 18): World 6 · Level 1, Skyport Docks. The first two-syllable words. Locks compound (sun|set)
// and vccv (bas|ket). Tiles are syllables; targetTileIdx names the tile the split mark sits before. Runes are tap only
// (noSpeak). Rows written by tools/studio-tests/w6l1_list.py in the director's repo: do not add, drop or change a row
// without Claude. S-291 gives it its own map, towers, waves and health. Road traps run at full power here (no trapPower): the ground-hold check passes (Dec 18).
// ---------------------------------------------------------------------------
export const W6_L1_REAL_WORDS: WordEntry[] = [
  { w: 'outside', kind: 'real', pattern: 'compound', tiles: ['out', 'side'], targetTileIdx: 1, options: ['otside', 'oupside'], es: 'afuera' },
  { w: 'inside', kind: 'real', pattern: 'compound', tiles: ['in', 'side'], targetTileIdx: 1, options: ['anside', 'itside'], es: 'adentro' },
  { w: 'sunset', kind: 'real', pattern: 'compound', tiles: ['sun', 'set'], targetTileIdx: 1, options: ['sonset', 'sunbet'], es: 'atardecer' },
  { w: 'airport', kind: 'real', pattern: 'compound', tiles: ['air', 'port'], targetTileIdx: 1, options: ['earport', 'airfort'], es: 'aeropuerto', cognate: true },
  { w: 'network', kind: 'real', pattern: 'compound', tiles: ['net', 'work'], targetTileIdx: 1, options: ['natwork', 'nekwork'], es: 'red' },
  { w: 'bedroom', kind: 'real', pattern: 'compound', tiles: ['bed', 'room'], targetTileIdx: 1, options: ['vedroom', 'bodroom'], es: 'dormitorio o cuarto' },
  { w: 'railway', kind: 'real', pattern: 'compound', tiles: ['rail', 'way'], targetTileIdx: 1, options: ['roilway', 'raidway'], es: 'ferrocarril' },
  { w: 'railroad', kind: 'real', pattern: 'compound', tiles: ['rail', 'road'], targetTileIdx: 1, options: ['reelroad', 'rainroad'], es: 'ferrocarril' },
  { w: 'midnight', kind: 'real', pattern: 'compound', tiles: ['mid', 'night'], targetTileIdx: 1, options: ['madnight', 'mignight'], es: 'medianoche' },
  { w: 'laptop', kind: 'real', pattern: 'compound', tiles: ['lap', 'top'], targetTileIdx: 1, options: ['loptop', 'lattop'], es: 'computadora portátil' },
  { w: 'highway', kind: 'real', pattern: 'compound', tiles: ['high', 'way'], targetTileIdx: 1, options: ['heeway', 'highray'], es: 'carretera' },
  { w: 'background', kind: 'real', pattern: 'compound', tiles: ['back', 'ground'], targetTileIdx: 1, options: ['vackground', 'bickground'], es: 'fondo' },
  { w: 'downtown', kind: 'real', pattern: 'compound', tiles: ['down', 'town'], targetTileIdx: 1, options: ['dawntown', 'downcown'], es: 'centro de la ciudad' },
  { w: 'classroom', kind: 'real', pattern: 'compound', tiles: ['class', 'room'], targetTileIdx: 1, options: ['clossroom', 'classloom'], es: 'salón de clases' },
  { w: 'lighthouse', kind: 'real', pattern: 'compound', tiles: ['light', 'house'], targetTileIdx: 1, options: ['lothouse', 'lightmouse'], es: 'faro' },
  { w: 'footprint', kind: 'real', pattern: 'compound', tiles: ['foot', 'print'], targetTileIdx: 1, options: ['fitprint', 'foodprint'], es: 'huella' },
  { w: 'sunrise', kind: 'real', pattern: 'compound', tiles: ['sun', 'rise'], targetTileIdx: 1, options: ['sanrise', 'sunlise'], es: 'amanecer' },
  { w: 'playground', kind: 'real', pattern: 'compound', tiles: ['play', 'ground'], targetTileIdx: 1, options: ['ployground', 'playbround'], es: 'patio de recreo' },
  { w: 'spaceship', kind: 'real', pattern: 'compound', tiles: ['space', 'ship'], targetTileIdx: 1, options: ['spacechip', 'spiceship'], es: 'nave espacial' },
  { w: 'shipwreck', kind: 'real', pattern: 'compound', tiles: ['ship', 'wreck'], targetTileIdx: 1, options: ['chipwreck', 'shapwreck'], es: 'naufragio' },
  { w: 'sunlight', kind: 'real', pattern: 'compound', tiles: ['sun', 'light'], targetTileIdx: 1, options: ['senlight', 'sunbight'], es: 'luz del sol' },
  { w: 'airship', kind: 'real', pattern: 'compound', tiles: ['air', 'ship'], targetTileIdx: 1, options: ['earship', 'airchip'], es: 'dirigible' },
  { w: 'lookout', kind: 'real', pattern: 'compound', tiles: ['look', 'out'], targetTileIdx: 1, options: ['lackout', 'loopout'], es: 'vigía' },
  { w: 'takeoff', kind: 'real', pattern: 'compound', tiles: ['take', 'off'], targetTileIdx: 1, options: ['tikeoff', 'tadeoff'], es: 'despegue' },
  { w: 'sandstorm', kind: 'real', pattern: 'compound', tiles: ['sand', 'storm'], targetTileIdx: 1, options: ['sondstorm', 'sankstorm'], es: 'tormenta de arena' },
  { w: 'moonlight', kind: 'real', pattern: 'compound', tiles: ['moon', 'light'], targetTileIdx: 1, options: ['mainlight', 'moonsight'], es: 'luz de la luna' },
  { w: 'starlight', kind: 'real', pattern: 'compound', tiles: ['star', 'light'], targetTileIdx: 1, options: ['storlight', 'starmight'], es: 'luz de las estrellas' },
  { w: 'windmill', kind: 'real', pattern: 'compound', tiles: ['wind', 'mill'], targetTileIdx: 1, options: ['wandmill', 'windbill'], es: 'molino de viento' },
  { w: 'sunburn', kind: 'real', pattern: 'compound', tiles: ['sun', 'burn'], targetTileIdx: 1, options: ['sinburn', 'sunturn'], es: 'quemadura de sol' },
  { w: 'public', kind: 'real', pattern: 'vccv', tiles: ['pub', 'lic'], targetTileIdx: 1, options: ['poblic', 'pudlic'], es: 'público', cognate: true },
  { w: 'problem', kind: 'real', pattern: 'vccv', tiles: ['prob', 'lem'], targetTileIdx: 1, options: ['preblem', 'prodlem'], es: 'problema', cognate: true },
  { w: 'market', kind: 'real', pattern: 'vccv', tiles: ['mar', 'ket'], targetTileIdx: 1, options: ['morket', 'marpet'], es: 'mercado' },
  { w: 'common', kind: 'real', pattern: 'vccv', tiles: ['com', 'mon'], targetTileIdx: 1, options: ['cammon', 'cotmon'], es: 'común' },
  { w: 'perfect', kind: 'real', pattern: 'vccv', tiles: ['per', 'fect'], targetTileIdx: 1, options: ['parfect', 'pertect'], es: 'perfecto', cognate: true },
  { w: 'happen', kind: 'real', pattern: 'vccv', tiles: ['hap', 'pen'], targetTileIdx: 1, options: ['hoppen', 'hapten'], es: 'pasar u ocurrir' },
  { w: 'attack', kind: 'real', pattern: 'vccv', tiles: ['at', 'tack'], targetTileIdx: 1, options: ['attock', 'aptack'], es: 'ataque o atacar' },
  { w: 'forget', kind: 'real', pattern: 'vccv', tiles: ['for', 'get'], targetTileIdx: 1, options: ['forgat', 'forbet'], es: 'olvidar' },
  { w: 'normal', kind: 'real', pattern: 'vccv', tiles: ['nor', 'mal'], targetTileIdx: 1, options: ['narmal', 'norpal'], es: 'normal', cognate: true },
  { w: 'contact', kind: 'real', pattern: 'vccv', tiles: ['con', 'tact'], targetTileIdx: 1, options: ['cantact', 'condact'], es: 'contacto', cognate: true },
  { w: 'insect', kind: 'real', pattern: 'vccv', tiles: ['in', 'sect'], targetTileIdx: 1, options: ['ansect', 'inpect'], es: 'insecto', cognate: true },
  { w: 'sister', kind: 'real', pattern: 'vccv', tiles: ['sis', 'ter'], targetTileIdx: 1, options: ['sester', 'sipter'], es: 'hermana' },
  { w: 'impact', kind: 'real', pattern: 'vccv', tiles: ['im', 'pact'], targetTileIdx: 1, options: ['ampact', 'imtact'], es: 'impacto', cognate: true },
  { w: 'winter', kind: 'real', pattern: 'vccv', tiles: ['win', 'ter'], targetTileIdx: 1, options: ['wanter', 'wilter'], es: 'invierno' },
  { w: 'bottom', kind: 'real', pattern: 'vccv', tiles: ['bot', 'tom'], targetTileIdx: 1, options: ['vottom', 'bittom'], es: 'fondo' },
  { w: 'target', kind: 'real', pattern: 'vccv', tiles: ['tar', 'get'], targetTileIdx: 1, options: ['turget', 'tarpet'], es: 'blanco u objetivo', cognate: true },
  { w: 'silver', kind: 'real', pattern: 'vccv', tiles: ['sil', 'ver'], targetTileIdx: 1, options: ['sulver', 'silder'], es: 'plata' },
  { w: 'garden', kind: 'real', pattern: 'vccv', tiles: ['gar', 'den'], targetTileIdx: 1, options: ['gorden', 'garmen'], es: 'jardín' },
  { w: 'border', kind: 'real', pattern: 'vccv', tiles: ['bor', 'der'], targetTileIdx: 1, options: ['vorder', 'berder'], es: 'frontera o borde' },
  { w: 'chapter', kind: 'real', pattern: 'vccv', tiles: ['chap', 'ter'], targetTileIdx: 1, options: ['shapter', 'chipter'], es: 'capítulo' },
  { w: 'signal', kind: 'real', pattern: 'vccv', tiles: ['sig', 'nal'], targetTileIdx: 1, options: ['sagnal', 'sidnal'], es: 'señal', cognate: true },
  { w: 'button', kind: 'real', pattern: 'vccv', tiles: ['but', 'ton'], targetTileIdx: 1, options: ['bitton', 'bupton'], es: 'botón' },
  { w: 'pattern', kind: 'real', pattern: 'vccv', tiles: ['pat', 'tern'], targetTileIdx: 1, options: ['pottern', 'pactern'], es: 'patrón', cognate: true },
  { w: 'plastic', kind: 'real', pattern: 'vccv', tiles: ['plas', 'tic'], targetTileIdx: 1, options: ['plostic', 'plaptic'], es: 'plástico', cognate: true },
  { w: 'shelter', kind: 'real', pattern: 'vccv', tiles: ['shel', 'ter'], targetTileIdx: 1, options: ['sholter', 'shelper'], es: 'refugio' },
  { w: 'basket', kind: 'real', pattern: 'vccv', tiles: ['bas', 'ket'], targetTileIdx: 1, options: ['bosket', 'baspet'], es: 'canasta' },
  { w: 'magnet', kind: 'real', pattern: 'vccv', tiles: ['mag', 'net'], targetTileIdx: 1, options: ['mognet', 'madnet'], es: 'imán', cognate: true },
  { w: 'helmet', kind: 'real', pattern: 'vccv', tiles: ['hel', 'met'], targetTileIdx: 1, options: ['holmet', 'hedmet'], es: 'casco', cognate: true },
  { w: 'cannon', kind: 'real', pattern: 'vccv', tiles: ['can', 'non'], targetTileIdx: 1, options: ['connon', 'candon'], es: 'cañón', cognate: true },
  { w: 'contest', kind: 'real', pattern: 'vccv', tiles: ['con', 'test'], targetTileIdx: 1, options: ['cantest', 'conbest'], es: 'concurso', cognate: true },
  { w: 'rescue', kind: 'real', pattern: 'vccv', tiles: ['res', 'cue'], targetTileIdx: 1, options: ['rascue', 'repcue'], es: 'rescate o rescatar', cognate: true },
  { w: 'escape', kind: 'real', pattern: 'vccv', tiles: ['es', 'cape'], targetTileIdx: 1, options: ['escope', 'espape'], es: 'escapar' },
  { w: 'collect', kind: 'real', pattern: 'vccv', tiles: ['col', 'lect'], targetTileIdx: 1, options: ['colluct', 'colpect'], es: 'coleccionar o recoger', cognate: true },
  { w: 'connect', kind: 'real', pattern: 'vccv', tiles: ['con', 'nect'], targetTileIdx: 1, options: ['connact', 'condect'], es: 'conectar', cognate: true },
  { w: 'follow', kind: 'real', pattern: 'vccv', tiles: ['fol', 'low'], targetTileIdx: 1, options: ['fillow', 'folrow'], es: 'seguir' },
];

export const W6_L1_RUNES: WordEntry[] = [
  { w: 'hupjen', kind: 'rune', pattern: 'vccv', tiles: ['hup', 'jen'], targetTileIdx: 1, options: ['hipjen', 'hupken'], azureRef: 'hupjen', noSpeak: true },
  { w: 'vumfom', kind: 'rune', pattern: 'vccv', tiles: ['vum', 'fom'], targetTileIdx: 1, options: ['vimfom', 'vumtom'], azureRef: 'vumfom', noSpeak: true },
  { w: 'rinfup', kind: 'rune', pattern: 'vccv', tiles: ['rin', 'fup'], targetTileIdx: 1, options: ['ranfup', 'rindup'], azureRef: 'rinfup', noSpeak: true },
  { w: 'jundig', kind: 'rune', pattern: 'vccv', tiles: ['jun', 'dig'], targetTileIdx: 1, options: ['jindig', 'junbig'], azureRef: 'jundig', noSpeak: true },
  { w: 'bibvig', kind: 'rune', pattern: 'vccv', tiles: ['bib', 'vig'], targetTileIdx: 1, options: ['babvig', 'sibvig'], azureRef: 'bibvig', noSpeak: true },
  { w: 'natfop', kind: 'rune', pattern: 'vccv', tiles: ['nat', 'fop'], targetTileIdx: 1, options: ['nitfop', 'satfop'], azureRef: 'natfop', noSpeak: true },
  { w: 'kagteb', kind: 'rune', pattern: 'vccv', tiles: ['kag', 'teb'], targetTileIdx: 1, options: ['kogteb', 'kagleb'], azureRef: 'kagteb', noSpeak: true },
  { w: 'rigmin', kind: 'rune', pattern: 'vccv', tiles: ['rig', 'min'], targetTileIdx: 1, options: ['ragmin', 'rigpin'], azureRef: 'rigmin', noSpeak: true },
  { w: 'dopshob', kind: 'rune', pattern: 'vccv', tiles: ['dop', 'shob'], targetTileIdx: 1, options: ['depshob', 'kopshob'], azureRef: 'dopshob', noSpeak: true },
  { w: 'leddond', kind: 'rune', pattern: 'vccv', tiles: ['led', 'dond'], targetTileIdx: 1, options: ['loddond', 'beddond'], azureRef: 'leddond', noSpeak: true },
  { w: 'chetchen', kind: 'rune', pattern: 'vccv', tiles: ['chet', 'chen'], targetTileIdx: 1, options: ['chotchen', 'metchen'], azureRef: 'chetchen', noSpeak: true },
  { w: 'fitsheg', kind: 'rune', pattern: 'vccv', tiles: ['fit', 'sheg'], targetTileIdx: 1, options: ['futsheg', 'mitsheg'], azureRef: 'fitsheg', noSpeak: true },
];

export const W6_L1_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Skyport Docks',
    subtitle: 'World 6 · Level 1 Opening',
    beats: [
      {
        id: 'w6-l01-open-v1-1',
        image: '/src/assets/images/cutscene_w6_l1_opening_r1_1798655458345.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Skyport Docks. Split each long word into parts, read the parts, then read the whole word.',
        ],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Skyport Docks Held',
    subtitle: 'World 6 · Level 1 Victory',
    beats: [
      {
        id: 'w6-l01-vic-v1-1',
        image: '/src/assets/images/cutscene_w6_l1_victory_r1_1798655280085.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The docks are held. The lighthouse still shines.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Docks Fell',
    subtitle: 'World 6 · Level 1 Defeat',
    beats: [
      {
        id: 'w6-l01-def-v1-1',
        image: '/src/assets/images/cutscene_w6_defeat_r1_1798655712614.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the docks. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

// S-291 (Claude, Dec 18): Skyport Docks waves. Each wave starts with a different creature (the scout question needs
// a fresh answer); the first Sky Glider comes alone at the end of Wave 1 from the west rift, the first Hover Bot alone
// at the end of Wave 2 from the east rift. Easy has its own list: every count times 0.6, the lone scouts kept. Source:
// tools/power-plan/step9w6l1/waves_traced.json in the director's repo. Do not change without Claude.
export const W6_L1_WAVES: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'emberhound', count: 11, gap: 0.45, path: 'both' },
      { type: 'rockcharger', count: 4, gap: 1.4, delay: 2.2, path: 'both' },
      { type: 'skyglider', count: 1, gap: 0.5, delay: 10.4, path: 0 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'skyglider', count: 8, gap: 0.5, path: 'both' },
      { type: 'emberhound', count: 8, gap: 0.45, delay: 2.2, path: 'both' },
      { type: 'fireelemental', count: 4, gap: 1.2, delay: 4.4, path: 'both' },
      { type: 'hoverbot', count: 1, gap: 1.1, delay: 12.6, path: 1 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'hoverbot', count: 5, gap: 1.1, path: 'both' },
      { type: 'skyglider', count: 11, gap: 0.5, delay: 2.2, path: 'both' },
      { type: 'emberhound', count: 11, gap: 0.45, delay: 4.4, path: 'both' },
      { type: 'smokephantom', count: 4, gap: 0.9, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'rockcharger', count: 4, gap: 1.4, path: 'both' },
      { type: 'skyglider', count: 13, gap: 0.5, delay: 2.2, path: 'both' },
      { type: 'hoverbot', count: 7, gap: 1.1, delay: 4.4, path: 'both' },
      { type: 'fireelemental', count: 5, gap: 1.2, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'smokephantom', count: 5, gap: 0.9, path: 'both' },
      { type: 'hoverbot', count: 8, gap: 1.1, delay: 2.2, path: 'both' },
      { type: 'emberhound', count: 13, gap: 0.45, delay: 4.4, path: 'both' },
      { type: 'skyglider', count: 16, gap: 0.5, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'fireelemental', count: 7, gap: 1.2, path: 'both' },
      { type: 'skyglider', count: 19, gap: 0.5, delay: 2.2, path: 'both' },
      { type: 'hoverbot', count: 9, gap: 1.1, delay: 4.4, path: 'both' },
      { type: 'rockcharger', count: 5, gap: 1.4, delay: 6.6, path: 'both' },
      { type: 'emberhound', count: 13, gap: 0.45, delay: 8.8, path: 'both' },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'skyglider', count: 21, gap: 0.5, path: 'both' },
      { type: 'hoverbot', count: 12, gap: 1.1, delay: 2.2, path: 'both' },
      { type: 'smokephantom', count: 7, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'rockcharger', count: 5, gap: 1.4, delay: 6.6, path: 'both' },
      { type: 'fireelemental', count: 8, gap: 1.2, delay: 8.8, path: 'both' },
      { type: 'emberhound', count: 16, gap: 0.45, delay: 11, path: 'both' },
    ],
  },
];

export const W6_L1_WAVES_EASY: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'emberhound', count: 6, gap: 0.45, path: 'both' },
      { type: 'rockcharger', count: 2, gap: 1.4, delay: 2.2, path: 'both' },
      { type: 'skyglider', count: 1, gap: 0.5, delay: 10.4, path: 0 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'skyglider', count: 5, gap: 0.5, path: 'both' },
      { type: 'emberhound', count: 5, gap: 0.45, delay: 2.2, path: 'both' },
      { type: 'fireelemental', count: 2, gap: 1.2, delay: 4.4, path: 'both' },
      { type: 'hoverbot', count: 1, gap: 1.1, delay: 12.6, path: 1 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'hoverbot', count: 3, gap: 1.1, path: 'both' },
      { type: 'skyglider', count: 6, gap: 0.5, delay: 2.2, path: 'both' },
      { type: 'emberhound', count: 6, gap: 0.45, delay: 4.4, path: 'both' },
      { type: 'smokephantom', count: 2, gap: 0.9, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'rockcharger', count: 2, gap: 1.4, path: 'both' },
      { type: 'skyglider', count: 8, gap: 0.5, delay: 2.2, path: 'both' },
      { type: 'hoverbot', count: 4, gap: 1.1, delay: 4.4, path: 'both' },
      { type: 'fireelemental', count: 3, gap: 1.2, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'smokephantom', count: 3, gap: 0.9, path: 'both' },
      { type: 'hoverbot', count: 5, gap: 1.1, delay: 2.2, path: 'both' },
      { type: 'emberhound', count: 8, gap: 0.45, delay: 4.4, path: 'both' },
      { type: 'skyglider', count: 10, gap: 0.5, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'fireelemental', count: 4, gap: 1.2, path: 'both' },
      { type: 'skyglider', count: 11, gap: 0.5, delay: 2.2, path: 'both' },
      { type: 'hoverbot', count: 6, gap: 1.1, delay: 4.4, path: 'both' },
      { type: 'rockcharger', count: 3, gap: 1.4, delay: 6.6, path: 'both' },
      { type: 'emberhound', count: 8, gap: 0.45, delay: 8.8, path: 'both' },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'skyglider', count: 13, gap: 0.5, path: 'both' },
      { type: 'hoverbot', count: 7, gap: 1.1, delay: 2.2, path: 'both' },
      { type: 'smokephantom', count: 4, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'rockcharger', count: 3, gap: 1.4, delay: 6.6, path: 'both' },
      { type: 'fireelemental', count: 5, gap: 1.2, delay: 8.8, path: 'both' },
      { type: 'emberhound', count: 10, gap: 0.45, delay: 11, path: 'both' },
    ],
  },
];

export const W6_LEVEL1: LevelConfig = {
  ...W5_LEVEL4,
  id: 'w6-l1',
  worldId: 'w6',
  num: 1,
  worldName: 'World 6: Skyport Zero',
  name: 'Skyport Docks',
  headline: 'Hold Skyport Docks',
  description:
    'Four docks float in open sky, joined by rope bridges. Hold the lighthouse while you read words in two parts.',
  wordsSummary: 'two small words in one (sun|set) and two consonants in the middle (bas|ket), plus runes',
  rewardSummary: 'Skyport Docks held',
  nextLevelId: 'w6-l2', // S-303
  vowels: ['compound', 'vccv'],
  runeRate: 0.15,
  realWords: W6_L1_REAL_WORDS,
  runes: W6_L1_RUNES,
  cutscenes: W6_L1_CUTSCENES,
  // S-291: the Skyport Docks map, traced from the painting (Dec 18). Two roads cross open sky on rope bridges to the
  // hub, where they join; one road runs south to the lighthouse (the Rift Anchor). Open sky is no-build for every
  // tower; the three bridges take no road trap or Golem. Do not change a point without Claude.
  backdropImage: '/src/assets/images/map_w6_l1_skyport_docks_1797555230096.jpg',
  pathUv: [
    [0.0286, 0.0972], [0.1312, 0.0972], [0.15, 0.1305], [0.15, 0.3311], [0.168, 0.374], [0.3877, 0.4905],
    [0.4245, 0.5], [0.4812, 0.5], [0.5, 0.5333], [0.5, 0.7569], [0.5188, 0.7903], [0.6212, 0.7903],
    [0.64, 0.8141], [0.64, 0.8458], [0.6212, 0.8696], [0.3795, 0.8696], [0.3607, 0.8849], [0.3607, 0.9054],
    [0.3795, 0.9211], [0.4964, 0.9233],
  ],
  extraPathsUv: [
    [
      [0.9679, 0.1995], [0.8688, 0.1995], [0.85, 0.2328], [0.85, 0.4296], [0.8313, 0.4656], [0.613, 0.4973],
      [0.5755, 0.5], [0.5188, 0.5], [0.5, 0.5333], [0.5, 0.7569], [0.5188, 0.7903], [0.6212, 0.7903],
      [0.64, 0.8141], [0.64, 0.8458], [0.6212, 0.8696], [0.3795, 0.8696], [0.3607, 0.8849], [0.3607, 0.9054],
      [0.3795, 0.9211], [0.4964, 0.9233],
    ],
  ],
  riftUv: [0.0286, 0.0972],
  extraRiftsUv: [[0.9679, 0.1995]],
  campUv: [0.4964, 0.9233],
  wardenUv: [0.58, 0.93],
  riverUv: [],
  noBuildZones: [],
  noBuildPolys: [
    {
      label: "No tower can stand in open sky",
      points: [
        [1, 0], [0.4993, 0], [0.4993, 0.3942], [0.5293, 0.4015], [0.5507, 0.3964], [0.5721, 0.4092],
        [0.5793, 0.3887], [0.5814, 0.4054], [0.5757, 0.4066], [0.57, 0.4156], [0.5779, 0.4271], [0.5857, 0.4169],
        [0.5864, 0.4041], [0.6014, 0.399], [0.6093, 0.3887], [0.6314, 0.4054], [0.6343, 0.4284], [0.62, 0.4591],
        [0.6293, 0.4783], [0.6357, 0.4808], [0.6357, 0.5115], [0.6257, 0.5205], [0.63, 0.5269], [0.6257, 0.5409],
        [0.6371, 0.5742], [0.6286, 0.5959], [0.6257, 0.5908], [0.6093, 0.5908], [0.6057, 0.5959], [0.6007, 0.5882],
        [0.5921, 0.5959], [0.57, 0.5806], [0.5636, 0.5857], [0.5614, 0.5831], [0.5557, 0.5934], [0.5307, 0.5831],
        [0.5079, 0.6087], [0.4993, 0.6087], [0.4993, 0.7238], [0.5136, 0.7238], [0.5193, 0.7417], [0.5479, 0.757],
        [0.5679, 0.7289], [0.595, 0.7417], [0.6136, 0.7366], [0.6207, 0.7263], [0.625, 0.734], [0.6364, 0.7315],
        [0.6414, 0.7417], [0.6471, 0.734], [0.6629, 0.7417], [0.67, 0.7724], [0.6571, 0.8018], [0.6586, 0.8363],
        [0.6671, 0.8696], [0.6571, 0.9054], [0.6629, 0.9412], [0.6729, 0.9642], [0.665, 1], [1, 1],
        [1, 0.4118], [0.99, 0.4194], [0.9814, 0.4194], [0.9757, 0.4412], [0.9857, 0.4565], [0.9714, 0.468],
        [0.9643, 0.4578], [0.9671, 0.4514], [0.9614, 0.4425], [0.9514, 0.4629], [0.9514, 0.4706], [0.9457, 0.4578],
        [0.9386, 0.468], [0.94, 0.4783], [0.9357, 0.491], [0.9414, 0.5013], [0.9214, 0.5243], [0.9036, 0.5064],
        [0.8621, 0.5064], [0.8457, 0.5192], [0.8093, 0.5013], [0.7886, 0.5141], [0.7857, 0.5102], [0.79, 0.4949],
        [0.7857, 0.4885], [0.7857, 0.4565], [0.7914, 0.4399], [0.79, 0.4246], [0.7971, 0.39], [0.7914, 0.376],
        [0.7943, 0.3683], [0.7857, 0.3453], [0.7843, 0.3299], [0.7871, 0.3107], [0.7943, 0.2967], [0.7786, 0.2545],
        [0.78, 0.2506], [0.7757, 0.234], [0.7843, 0.1944], [0.7943, 0.1701], [0.7886, 0.1394], [0.79, 0.1355],
        [0.81, 0.1304], [0.8193, 0.1381], [0.8407, 0.1407], [0.8493, 0.133], [0.8536, 0.1407], [0.905, 0.1509],
        [0.925, 0.1355], [0.9329, 0.1445], [0.93, 0.1496], [0.9343, 0.1598], [0.92, 0.179], [0.9257, 0.1944],
        [0.9257, 0.2072], [0.9229, 0.2174], [0.9286, 0.2289], [0.9286, 0.2379], [0.94, 0.2506], [0.9371, 0.2583],
        [0.9571, 0.2839], [0.9736, 0.2839], [0.9786, 0.289], [1, 0.2813],
      ],
    },
    {
      label: "No tower can stand in open sky",
      points: [
        [0.4993, 0], [0.2121, 0], [0.2071, 0.032], [0.2114, 0.0882], [0.2043, 0.1202], [0.2186, 0.1483],
        [0.2214, 0.1726], [0.2186, 0.1841], [0.2086, 0.1918], [0.2114, 0.1957], [0.2043, 0.2084], [0.2186, 0.2379],
        [0.2029, 0.2749], [0.2071, 0.2864], [0.2071, 0.2992], [0.2143, 0.312], [0.2143, 0.3402], [0.2071, 0.3568],
        [0.2143, 0.3772], [0.2143, 0.4118], [0.2107, 0.4169], [0.205, 0.4066], [0.1886, 0.4041], [0.185, 0.3964],
        [0.18, 0.4054], [0.1829, 0.4105], [0.1771, 0.4169], [0.155, 0.4194], [0.1386, 0.4092], [0.1157, 0.4092],
        [0.1121, 0.4169], [0.0979, 0.4194], [0.0671, 0.4066], [0.0593, 0.399], [0.0407, 0.422], [0.03, 0.4194],
        [0.0271, 0.4246], [0, 0.4143], [0, 1], [0.3364, 1], [0.3257, 0.9616], [0.3286, 0.9386],
        [0.3343, 0.9284], [0.3414, 0.8734], [0.3314, 0.8376], [0.3314, 0.8069], [0.3443, 0.7724], [0.3371, 0.7455],
        [0.3757, 0.7263], [0.3943, 0.7315], [0.4043, 0.7417], [0.4329, 0.7519], [0.4486, 0.7366], [0.4593, 0.7391],
        [0.4643, 0.7315], [0.4814, 0.7315], [0.4857, 0.7238], [0.4993, 0.7238], [0.4993, 0.6087], [0.4914, 0.6087],
        [0.4857, 0.5934], [0.4671, 0.5985], [0.45, 0.5831], [0.4279, 0.6113], [0.4107, 0.5908], [0.3993, 0.6087],
        [0.3914, 0.6036], [0.3871, 0.6113], [0.3714, 0.5959], [0.3629, 0.5729], [0.3771, 0.5422], [0.3714, 0.5243],
        [0.375, 0.5192], [0.3786, 0.5243], [0.3843, 0.5141], [0.3893, 0.5217], [0.3929, 0.5153], [0.3879, 0.5064],
        [0.3843, 0.5115], [0.3786, 0.5013], [0.3714, 0.5013], [0.3714, 0.4655], [0.3757, 0.4591], [0.3743, 0.4373],
        [0.3771, 0.4322], [0.3714, 0.4092], [0.3736, 0.399], [0.395, 0.3964], [0.4093, 0.4041], [0.4229, 0.3964],
        [0.4279, 0.399], [0.4343, 0.3887], [0.4371, 0.3913], [0.4436, 0.3836], [0.4557, 0.3836], [0.4993, 0.3942],
      ],
    },
    {
      label: "No tower can stand in open sky",
      points: [
        [1, 0.3926], [0.9907, 0.3734], [0.9829, 0.3824], [0.9786, 0.4028], [0.99, 0.4118], [1, 0.399],
      ],
    },
    {
      label: "No tower can stand in open sky",
      points: [
        [0.5171, 1], [0.5364, 0.977], [0.5443, 0.9604], [0.5457, 0.9501], [0.5386, 0.9386], [0.535, 0.9412],
        [0.5293, 0.9284], [0.5243, 0.9373], [0.5236, 0.9463], [0.5114, 0.9514], [0.5257, 0.9309], [0.52, 0.9118],
        [0.5214, 0.89], [0.51, 0.8696], [0.5057, 0.8772], [0.5057, 0.9028], [0.4993, 0.9124], [0.4993, 1],
      ],
    },
    {
      label: "No tower can stand in open sky",
      points: [
        [0.4993, 0.9124], [0.4914, 0.9361], [0.4857, 0.9182], [0.4914, 0.9066], [0.4886, 0.9015], [0.4914, 0.8875],
        [0.4843, 0.8798], [0.4786, 0.8875], [0.4786, 0.9348], [0.4871, 0.9488], [0.485, 0.954], [0.4671, 0.9309],
        [0.4543, 0.9514], [0.4621, 0.977], [0.4807, 1], [0.4993, 1],
      ],
    },
    {
      label: "No tower can stand in open sky",
      points: [
        [0, 0.399], [0.0471, 0.4041], [0.0571, 0.3913], [0.0614, 0.3708], [0.0536, 0.3555], [0.0493, 0.3555],
        [0.0414, 0.3708], [0.04, 0.367], [0.0457, 0.3504], [0.0414, 0.3402], [0.0364, 0.3504], [0.0307, 0.3478],
        [0.0229, 0.3708], [0.0114, 0.3593], [0.0257, 0.3453], [0.0179, 0.3223], [0.0086, 0.3171], [0, 0.3248],
      ],
    },
    {
      label: "No tower can stand in open sky",
      points: [
        [0, 0.1726], [0.0107, 0.1893], [0.0214, 0.1893], [0.0243, 0.1969], [0.02, 0.2033], [0.025, 0.2123],
        [0.0357, 0.1816], [0.0471, 0.1739], [0.0786, 0.1151], [0.0729, 0.0959], [0.0757, 0.0806], [0.0686, 0.0703],
        [0.0686, 0.0614], [0.0443, 0.0307], [0.0157, 0.0332], [0, 0.0512],
      ],
    },
    {
      label: "Lighthouse",
      points: [
        [0.48, 0.7481], [0.52, 0.7481], [0.525, 0.8951], [0.5464, 0.9207], [0.5464, 0.9847], [0.4536, 0.9847],
        [0.4536, 0.9207], [0.475, 0.8951],
      ],
    },
  ],
  bridgePolys: [
    {
      label: "West rope bridge",
      points: [
        [0.1464, 0.3299], [0.4179, 0.4501], [0.4179, 0.5294], [0.1464, 0.4015],
      ],
    },
    {
      label: "East rope bridge",
      points: [
        [0.5843, 0.4604], [0.8514, 0.4118], [0.8514, 0.4962], [0.5843, 0.5294],
      ],
    },
    {
      label: "South bridge",
      points: [
        [0.4829, 0.5166], [0.5171, 0.5166], [0.5171, 0.757], [0.4829, 0.757],
      ],
    },
  ],
  waterPolys: [],
  separateRoads: false,
  minWaves: 7,
  startCrystals: 700,
  defenders: [...W5_LEVEL5.defenders, 'drone'],
  // World 6 opens Deep Freeze, Swarm Rockets, Rainbow Prism and Plasma Storm (S-144 reward rule); Drone Swarm waits for World 7.
  lockedSpecs: { drone: 'a' },
  waves: W6_L1_WAVES,
  wavesByDifficulty: { easy: W6_L1_WAVES_EASY },
  // S-291: health from the smart plans on the traced map with the S-284 Shock Trap (Dec 18; Expert judged with a 95%
  // reader). Do not change without Claude.
  balance: { easy: 0.12, normal: 0.2, hard: 0.24, expert: 0.22 },
  enemiesSummary: 'Sky Gliders and Hover Bots, with World 5 creatures',
  trapPower: undefined,
};

// ---------------------------------------------------------------------------
// S-303 (Claude, Dec 19): World 6 · Level 2, Hangar Nine. Locks open (ro|bot), flex (cab|in), y_i (fly) and y_e
// (happy). Two-part words keep syllable tiles with the split before tile 1; one-part y words use sound tiles with the y
// as the target tile. Runes are tap only (noSpeak). Rows written by tools/studio-tests/w6l2_list.py in the director's
// repo: do not add, drop or change a row without Claude. S-307 gives it its own map, towers, waves and health.
// ---------------------------------------------------------------------------
export const W6_L2_REAL_WORDS: WordEntry[] = [
  { w: 'music', kind: 'real', pattern: 'open', tiles: ['mu', 'sic'], targetTileIdx: 1, options: ['muzzic', 'mupic'], es: 'música', cognate: true },
  { w: 'human', kind: 'real', pattern: 'open', tiles: ['hu', 'man'], targetTileIdx: 1, options: ['humman', 'huvan'], es: 'humano', cognate: true },
  { w: 'open', kind: 'real', pattern: 'open', tiles: ['o', 'pen'], targetTileIdx: 1, options: ['oppen', 'olen'], es: 'abrir o abierto' },
  { w: 'final', kind: 'real', pattern: 'open', tiles: ['fi', 'nal'], targetTileIdx: 1, options: ['finnal', 'fimal'], es: 'final', cognate: true },
  { w: 'local', kind: 'real', pattern: 'open', tiles: ['lo', 'cal'], targetTileIdx: 1, options: ['loccal', 'lofal'], es: 'local', cognate: true },
  { w: 'basic', kind: 'real', pattern: 'open', tiles: ['ba', 'sic'], targetTileIdx: 1, options: ['vasic', 'bisic'], es: 'básico', cognate: true },
  { w: 'robot', kind: 'real', pattern: 'open', tiles: ['ro', 'bot'], targetTileIdx: 1, options: ['robbot', 'romot'], es: 'robot', cognate: true },
  { w: 'tiger', kind: 'real', pattern: 'open', tiles: ['ti', 'ger'], targetTileIdx: 1, options: ['tigger', 'tiber'], es: 'tigre', cognate: true },
  { w: 'pilot', kind: 'real', pattern: 'open', tiles: ['pi', 'lot'], targetTileIdx: 1, options: ['pillot', 'pifot'], es: 'piloto', cognate: true },
  { w: 'hero', kind: 'real', pattern: 'open', tiles: ['he', 'ro'], targetTileIdx: 1, options: ['herro', 'hemo'], es: 'héroe', cognate: true },
  { w: 'zero', kind: 'real', pattern: 'open', tiles: ['ze', 'ro'], targetTileIdx: 1, options: ['zerro', 'zemo'], es: 'cero', cognate: true },
  { w: 'focus', kind: 'real', pattern: 'open', tiles: ['fo', 'cus'], targetTileIdx: 1, options: ['foccus', 'fopus'], es: 'enfocar o concentrarse' },
  { w: 'student', kind: 'real', pattern: 'open', tiles: ['stu', 'dent'], targetTileIdx: 1, options: ['studdent', 'stubent'], es: 'estudiante', cognate: true },
  { w: 'secret', kind: 'real', pattern: 'open', tiles: ['se', 'cret'], targetTileIdx: 1, options: ['seccret', 'sepret'], es: 'secreto', cognate: true },
  { w: 'protect', kind: 'real', pattern: 'open', tiles: ['pro', 'tect'], targetTileIdx: 1, options: ['prottect', 'propect'], es: 'proteger', cognate: true },
  { w: 'defend', kind: 'real', pattern: 'open', tiles: ['de', 'fend'], targetTileIdx: 1, options: ['deffend', 'desend'], es: 'defender', cognate: true },
  { w: 'begin', kind: 'real', pattern: 'open', tiles: ['be', 'gin'], targetTileIdx: 1, options: ['beggin', 'bemin'], es: 'empezar' },
  { w: 'broken', kind: 'real', pattern: 'open', tiles: ['bro', 'ken'], targetTileIdx: 1, options: ['vroken', 'briken'], es: 'roto' },
  { w: 'bonus', kind: 'real', pattern: 'open', tiles: ['bo', 'nus'], targetTileIdx: 1, options: ['bonnus', 'bomus'], es: 'bono o premio extra', cognate: true },
  { w: 'moment', kind: 'real', pattern: 'open', tiles: ['mo', 'ment'], targetTileIdx: 1, options: ['momment', 'mobent'], es: 'momento', cognate: true },
  { w: 'silent', kind: 'real', pattern: 'open', tiles: ['si', 'lent'], targetTileIdx: 1, options: ['sillent', 'sifent'], es: 'silencioso', cognate: true },
  { w: 'radar', kind: 'real', pattern: 'open', tiles: ['ra', 'dar'], targetTileIdx: 1, options: ['raddar', 'rabar'], es: 'radar', cognate: true },
  { w: 'glider', kind: 'real', pattern: 'open', tiles: ['gli', 'der'], targetTileIdx: 1, options: ['glidder', 'gliper'], es: 'planeador' },
  { w: 'program', kind: 'real', pattern: 'open', tiles: ['pro', 'gram'], targetTileIdx: 1, options: ['proggram', 'probram'], es: 'programa', cognate: true },
  { w: 'tiny', kind: 'real', pattern: 'open', tiles: ['ti', 'ny'], targetTileIdx: 1, options: ['tinny', 'timy'], es: 'diminuto' },
  { w: 'navy', kind: 'real', pattern: 'open', tiles: ['na', 'vy'], targetTileIdx: 1, options: ['navvy', 'naby'], es: 'marina' },
  { w: 'duty', kind: 'real', pattern: 'open', tiles: ['du', 'ty'], targetTileIdx: 1, options: ['dutty', 'dumy'], es: 'deber' },
  { w: 'crazy', kind: 'real', pattern: 'open', tiles: ['cra', 'zy'], targetTileIdx: 1, options: ['crazzy', 'cravy'], es: 'loco' },
  { w: 'never', kind: 'real', pattern: 'flex', tiles: ['nev', 'er'], targetTileIdx: 1, options: ['neever', 'nemer'], es: 'nunca' },
  { w: 'second', kind: 'real', pattern: 'flex', tiles: ['sec', 'ond'], targetTileIdx: 1, options: ['seecond', 'sepond'], es: 'segundo', cognate: true },
  { w: 'level', kind: 'real', pattern: 'flex', tiles: ['lev', 'el'], targetTileIdx: 1, options: ['leevel', 'lebel'], es: 'nivel' },
  { w: 'seven', kind: 'real', pattern: 'flex', tiles: ['sev', 'en'], targetTileIdx: 1, options: ['seeven', 'sefen'], es: 'siete' },
  { w: 'river', kind: 'real', pattern: 'flex', tiles: ['riv', 'er'], targetTileIdx: 1, options: ['ryver', 'riber'], es: 'río' },
  { w: 'visit', kind: 'real', pattern: 'flex', tiles: ['vis', 'it'], targetTileIdx: 1, options: ['bisit', 'vasit'], es: 'visitar', cognate: true },
  { w: 'model', kind: 'real', pattern: 'flex', tiles: ['mod', 'el'], targetTileIdx: 1, options: ['moadel', 'mobel'], es: 'modelo', cognate: true },
  { w: 'travel', kind: 'real', pattern: 'flex', tiles: ['trav', 'el'], targetTileIdx: 1, options: ['traivel', 'trabel'], es: 'viajar' },
  { w: 'solid', kind: 'real', pattern: 'flex', tiles: ['sol', 'id'], targetTileIdx: 1, options: ['sohlid', 'sobid'], es: 'sólido', cognate: true },
  { w: 'finish', kind: 'real', pattern: 'flex', tiles: ['fin', 'ish'], targetTileIdx: 1, options: ['finich', 'fanish'], es: 'terminar' },
  { w: 'limit', kind: 'real', pattern: 'flex', tiles: ['lim', 'it'], targetTileIdx: 1, options: ['lymit', 'linit'], es: 'límite', cognate: true },
  { w: 'planet', kind: 'real', pattern: 'flex', tiles: ['plan', 'et'], targetTileIdx: 1, options: ['plainet', 'plamet'], es: 'planeta', cognate: true },
  { w: 'cabin', kind: 'real', pattern: 'flex', tiles: ['cab', 'in'], targetTileIdx: 1, options: ['caibin', 'camin'], es: 'cabaña o cabina', cognate: true },
  { w: 'comet', kind: 'real', pattern: 'flex', tiles: ['com', 'et'], targetTileIdx: 1, options: ['coamet', 'conet'], es: 'cometa', cognate: true },
  { w: 'metal', kind: 'real', pattern: 'flex', tiles: ['met', 'al'], targetTileIdx: 1, options: ['meetal', 'mepal'], es: 'metal', cognate: true },
  { w: 'sonic', kind: 'real', pattern: 'flex', tiles: ['son', 'ic'], targetTileIdx: 1, options: ['soanic', 'somic'], es: 'sónico', cognate: true },
  { w: 'try', kind: 'real', pattern: 'y_i', tiles: ['tr', 'y'], targetTileIdx: 1, options: ['tree', 'bry'], es: 'intentar' },
  { w: 'fly', kind: 'real', pattern: 'y_i', tiles: ['fl', 'y'], targetTileIdx: 1, options: ['flee', 'fry'], es: 'volar' },
  { w: 'dry', kind: 'real', pattern: 'y_i', tiles: ['dr', 'y'], targetTileIdx: 1, options: ['dree', 'gry'], es: 'seco' },
  { w: 'sky', kind: 'real', pattern: 'y_i', tiles: ['sk', 'y'], targetTileIdx: 1, options: ['skee', 'sly'], es: 'cielo' },
  { w: 'cry', kind: 'real', pattern: 'y_i', tiles: ['cr', 'y'], targetTileIdx: 1, options: ['cree', 'cly'], es: 'llorar o gritar' },
  { w: 'shy', kind: 'real', pattern: 'y_i', tiles: ['sh', 'y'], targetTileIdx: 1, options: ['shee', 'chy'], es: 'tímido' },
  { w: 'spy', kind: 'real', pattern: 'y_i', tiles: ['sp', 'y'], targetTileIdx: 1, options: ['spee', 'sty'], es: 'espía' },
  { w: 'why', kind: 'real', pattern: 'y_i', tiles: ['wh', 'y'], targetTileIdx: 1, options: ['whee', 'hy'], es: 'por qué' },
  { w: 'happy', kind: 'real', pattern: 'y_e', tiles: ['hap', 'py'], targetTileIdx: 1, options: ['happigh', 'haffy'], es: 'feliz' },
  { w: 'party', kind: 'real', pattern: 'y_e', tiles: ['par', 'ty'], targetTileIdx: 1, options: ['partigh', 'parky'], es: 'fiesta' },
  { w: 'army', kind: 'real', pattern: 'y_e', tiles: ['ar', 'my'], targetTileIdx: 1, options: ['armigh', 'arny'], es: 'ejército' },
  { w: 'plenty', kind: 'real', pattern: 'y_e', tiles: ['plen', 'ty'], targetTileIdx: 1, options: ['plentigh', 'plenky'], es: 'mucho o bastante' },
  { w: 'twenty', kind: 'real', pattern: 'y_e', tiles: ['twen', 'ty'], targetTileIdx: 1, options: ['twentigh', 'twenly'], es: 'veinte' },
  { w: 'heavy', kind: 'real', pattern: 'y_e', tiles: ['hea', 'vy'], targetTileIdx: 1, options: ['heavigh', 'heaby'], es: 'pesado', vowelSound: 'ea_short' },
  { w: 'dirty', kind: 'real', pattern: 'y_e', tiles: ['dir', 'ty'], targetTileIdx: 1, options: ['dirtigh', 'dirpy'], es: 'sucio' },
  { w: 'sunny', kind: 'real', pattern: 'y_e', tiles: ['sun', 'ny'], targetTileIdx: 1, options: ['sunnigh', 'suppy'], es: 'soleado' },
  { w: 'sixty', kind: 'real', pattern: 'y_e', tiles: ['six', 'ty'], targetTileIdx: 1, options: ['sixtigh', 'sixly'], es: 'sesenta' },
  { w: 'funny', kind: 'real', pattern: 'y_e', tiles: ['fun', 'ny'], targetTileIdx: 1, options: ['funnigh', 'fubby'], es: 'gracioso' },
  { w: 'windy', kind: 'real', pattern: 'y_e', tiles: ['win', 'dy'], targetTileIdx: 1, options: ['windigh', 'wingy'], es: 'ventoso' },
  { w: 'fifty', kind: 'real', pattern: 'y_e', tiles: ['fif', 'ty'], targetTileIdx: 1, options: ['fiftigh', 'fifky'], es: 'cincuenta' },
];

export const W6_L2_RUNES: WordEntry[] = [
  { w: 'prufeg', kind: 'rune', pattern: 'open', tiles: ['pru', 'feg'], targetTileIdx: 1, options: ['prifeg', 'prumeg'], azureRef: 'prufeg', noSpeak: true },
  { w: 'glachab', kind: 'rune', pattern: 'open', tiles: ['gla', 'chab'], targetTileIdx: 1, options: ['glechab', 'glapab'], azureRef: 'glachab', noSpeak: true },
  { w: 'smojod', kind: 'rune', pattern: 'open', tiles: ['smo', 'jod'], targetTileIdx: 1, options: ['smajod', 'smobod'], azureRef: 'smojod', noSpeak: true },
  { w: 'plirimp', kind: 'rune', pattern: 'open', tiles: ['pli', 'rimp'], targetTileIdx: 1, options: ['plarimp', 'plorimp'], azureRef: 'plirimp', noSpeak: true },
  { w: 'lichib', kind: 'rune', pattern: 'open', tiles: ['li', 'chib'], targetTileIdx: 1, options: ['lochib', 'lipib'], azureRef: 'lichib', noSpeak: true },
  { w: 'vidramp', kind: 'rune', pattern: 'open', tiles: ['vi', 'dramp'], targetTileIdx: 1, options: ['vodramp', 'vadramp'], azureRef: 'vidramp', noSpeak: true },
  { w: 'zumep', kind: 'rune', pattern: 'open', tiles: ['zu', 'mep'], targetTileIdx: 1, options: ['zimep', 'zamep'], azureRef: 'zumep', noSpeak: true },
  { w: 'frodib', kind: 'rune', pattern: 'open', tiles: ['fro', 'dib'], targetTileIdx: 1, options: ['fridib', 'fromib'], azureRef: 'frodib', noSpeak: true },
  { w: 'gly', kind: 'rune', pattern: 'y_i', tiles: ['gl', 'y'], targetTileIdx: 1, options: ['glee', 'sly'], azureRef: 'gly', noSpeak: true },
  { w: 'sny', kind: 'rune', pattern: 'y_i', tiles: ['sn', 'y'], targetTileIdx: 1, options: ['snee', 'sty'], azureRef: 'sny', noSpeak: true },
  { w: 'bly', kind: 'rune', pattern: 'y_i', tiles: ['bl', 'y'], targetTileIdx: 1, options: ['blee', 'bry'], azureRef: 'bly', noSpeak: true },
  { w: 'smy', kind: 'rune', pattern: 'y_i', tiles: ['sm', 'y'], targetTileIdx: 1, options: ['smee', 'swy'], azureRef: 'smy', noSpeak: true },
];

export const W6_L2_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Hangar Nine',
    subtitle: 'World 6 · Level 2 Opening',
    beats: [
      {
        id: 'w6-l02-open-v1-1',
        image: '/src/assets/images/cutscene_w6_l2_opening_r1_1798655325050.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Hangar Nine. Split each word in front of the middle consonant and try the long sound. If it is not a word, flex it.',
        ],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Hangar Nine Held',
    subtitle: 'World 6 · Level 2 Victory',
    beats: [
      {
        id: 'w6-l02-vic-v1-1',
        image: '/src/assets/images/cutscene_w6_l2_victory_r1_1798655336786.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The hangar is held. The radar post still turns.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Hangar Fell',
    subtitle: 'World 6 · Level 2 Defeat',
    beats: [
      {
        id: 'w6-l02-def-v1-1',
        image: '/src/assets/images/cutscene_w6_defeat_r1_1798655712614.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the hangar. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

// S-307 (Claude, Dec 19): Hangar Nine waves. No wave starts with the same creature as the wave before (the scout
// question needs a fresh answer); the first Jet Trooper comes alone at the end of Wave 1 from the west door, the first
// Riot Mech alone at the end of Wave 2 from the east door. Four creature kinds in Waves 2 to 5, so a scout report is
// short enough to hold in mind. Easy has its own list: every count times 0.6, the lone scouts kept. Source:
// tools/power-plan/step9w6l2/waves_traced.json in the director's repo. Do not change without Claude.
export const W6_L2_WAVES: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'emberhound', count: 11, gap: 0.45, path: 'both' },
      { type: 'fireelemental', count: 4, gap: 1.2, delay: 2.2, path: 'both' },
      { type: 'jettrooper', count: 1, gap: 0.6, delay: 10.4, path: 0 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'skyglider', count: 5, gap: 0.5, path: 'both' },
      { type: 'hoverbot', count: 3, gap: 1.1, delay: 2.2, path: 'both' },
      { type: 'jettrooper', count: 6, gap: 0.6, delay: 4.4, path: 'both' },
      { type: 'riotmech', count: 1, gap: 1.6, delay: 12.6, path: 1 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'riotmech', count: 2, gap: 1.6, path: 'both' },
      { type: 'jettrooper', count: 6, gap: 0.6, delay: 2.2, path: 'both' },
      { type: 'emberhound', count: 9, gap: 0.45, delay: 4.4, path: 'both' },
      { type: 'fireelemental', count: 3, gap: 1.2, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'jettrooper', count: 9, gap: 0.6, path: 'both' },
      { type: 'hoverbot', count: 4, gap: 1.1, delay: 2.2, path: 'both' },
      { type: 'riotmech', count: 3, gap: 1.6, delay: 4.4, path: 'both' },
      { type: 'skyglider', count: 6, gap: 0.5, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'fireelemental', count: 4, gap: 1.2, path: 'both' },
      { type: 'riotmech', count: 4, gap: 1.6, delay: 2.2, path: 'both' },
      { type: 'jettrooper', count: 11, gap: 0.6, delay: 4.4, path: 'both' },
      { type: 'emberhound', count: 11, gap: 0.45, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'hoverbot', count: 5, gap: 1.1, path: 'both' },
      { type: 'jettrooper', count: 12, gap: 0.6, delay: 2.2, path: 'both' },
      { type: 'riotmech', count: 5, gap: 1.6, delay: 4.4, path: 'both' },
      { type: 'skyglider', count: 9, gap: 0.5, delay: 6.6, path: 'both' },
      { type: 'emberhound', count: 11, gap: 0.45, delay: 8.8, path: 'both' },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'riotmech', count: 6, gap: 1.6, path: 'both' },
      { type: 'skyglider', count: 11, gap: 0.5, delay: 2.2, path: 'both' },
      { type: 'fireelemental', count: 6, gap: 1.2, delay: 4.4, path: 'both' },
      { type: 'jettrooper', count: 14, gap: 0.6, delay: 6.6, path: 'both' },
      { type: 'hoverbot', count: 6, gap: 1.1, delay: 8.8, path: 'both' },
      { type: 'emberhound', count: 13, gap: 0.45, delay: 11, path: 'both' },
    ],
  },
];

export const W6_L2_WAVES_EASY: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'emberhound', count: 6, gap: 0.45, path: 'both' },
      { type: 'fireelemental', count: 3, gap: 1.2, delay: 2.2, path: 'both' },
      { type: 'jettrooper', count: 1, gap: 0.6, delay: 10.4, path: 0 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'skyglider', count: 3, gap: 0.5, path: 'both' },
      { type: 'hoverbot', count: 2, gap: 1.1, delay: 2.2, path: 'both' },
      { type: 'jettrooper', count: 4, gap: 0.6, delay: 4.4, path: 'both' },
      { type: 'riotmech', count: 1, gap: 1.6, delay: 12.6, path: 1 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'riotmech', count: 1, gap: 1.6, path: 'both' },
      { type: 'jettrooper', count: 4, gap: 0.6, delay: 2.2, path: 'both' },
      { type: 'emberhound', count: 5, gap: 0.45, delay: 4.4, path: 'both' },
      { type: 'fireelemental', count: 2, gap: 1.2, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'jettrooper', count: 5, gap: 0.6, path: 'both' },
      { type: 'hoverbot', count: 3, gap: 1.1, delay: 2.2, path: 'both' },
      { type: 'riotmech', count: 2, gap: 1.6, delay: 4.4, path: 'both' },
      { type: 'skyglider', count: 4, gap: 0.5, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'fireelemental', count: 3, gap: 1.2, path: 'both' },
      { type: 'riotmech', count: 3, gap: 1.6, delay: 2.2, path: 'both' },
      { type: 'jettrooper', count: 6, gap: 0.6, delay: 4.4, path: 'both' },
      { type: 'emberhound', count: 6, gap: 0.45, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'hoverbot', count: 3, gap: 1.1, path: 'both' },
      { type: 'jettrooper', count: 7, gap: 0.6, delay: 2.2, path: 'both' },
      { type: 'riotmech', count: 3, gap: 1.6, delay: 4.4, path: 'both' },
      { type: 'skyglider', count: 5, gap: 0.5, delay: 6.6, path: 'both' },
      { type: 'emberhound', count: 6, gap: 0.45, delay: 8.8, path: 'both' },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'riotmech', count: 4, gap: 1.6, path: 'both' },
      { type: 'skyglider', count: 6, gap: 0.5, delay: 2.2, path: 'both' },
      { type: 'fireelemental', count: 4, gap: 1.2, delay: 4.4, path: 'both' },
      { type: 'jettrooper', count: 8, gap: 0.6, delay: 6.6, path: 'both' },
      { type: 'hoverbot', count: 4, gap: 1.1, delay: 8.8, path: 'both' },
      { type: 'emberhound', count: 8, gap: 0.45, delay: 11, path: 'both' },
    ],
  },
];

export const W6_LEVEL2: LevelConfig = {
  ...W6_LEVEL1,
  id: 'w6-l2',
  num: 2,
  name: 'Hangar Nine',
  headline: 'Hold Hangar Nine',
  description:
    'A wide hangar floor with open pits to the sky and one long runway. Hold the radar post while you read words in two parts.',
  wordsSummary: 'open first parts (ro|bot), the flex (cab|in) and y as a vowel (fly, happy), plus runes',
  rewardSummary: 'Hangar Nine held',
  nextLevelId: 'w6-l3', // S-313
  vowels: ['open', 'flex', 'y_i', 'y_e'],
  runeRate: 0.15,
  realWords: W6_L2_REAL_WORDS,
  runes: W6_L2_RUNES,
  cutscenes: W6_L2_CUTSCENES,
  // S-307: the Hangar Nine map, traced from the painting (Dec 19). Two roads come in at the two hangar doors and join
  // at the head of the runway; the runway runs south, loops round, and ends at the radar post (the Rift Anchor). The
  // three open pits are no-build for every tower ("No tower can stand in open sky"), and so is the radar post. No
  // bridges: a road trap or a Sonic Cannon may sit anywhere on the road. Do not change a point without Claude.
  backdropImage: '/src/assets/images/map_w6_l2_hangar_nine_1797714623253.jpg',
  pathUv: [
    [0.0321, 0.1407], [0.2443, 0.1407], [0.3005, 0.1407], [0.3193, 0.174], [0.3193, 0.274], [0.3193, 0.3488],
    [0.3193, 0.4488], [0.338, 0.4821], [0.4812, 0.4821], [0.5, 0.5154], [0.5, 0.7084], [0.5188, 0.7417],
    [0.575, 0.7417], [0.625, 0.7417], [0.6812, 0.7417], [0.7, 0.775], [0.7, 0.8682], [0.6812, 0.9015],
    [0.5357, 0.9015],
  ],
  extraPathsUv: [
    [
      [0.9679, 0.2187], [0.7557, 0.2187], [0.6995, 0.2187], [0.6807, 0.252], [0.6807, 0.4488], [0.662, 0.4821],
      [0.5188, 0.4821], [0.5, 0.5154], [0.5, 0.7084], [0.5188, 0.7417], [0.575, 0.7417], [0.625, 0.7417],
      [0.6812, 0.7417], [0.7, 0.775], [0.7, 0.8682], [0.6812, 0.9015], [0.5357, 0.9015],
    ],
  ],
  riftUv: [0.0321, 0.1407],
  extraRiftsUv: [[0.9679, 0.2187]],
  campUv: [0.5357, 0.9015],
  wardenUv: [0.44, 0.94],
  riverUv: [],
  noBuildZones: [],
  noBuildPolys: [
    {
      label: "No tower can stand in open sky",
      points: [
        [0.3893, 0], [0.6157, 0], [0.6171, 0.1535], [0.6143, 0.3606], [0.575, 0.3836], [0.5286, 0.3734],
        [0.5, 0.3657], [0.4571, 0.3836], [0.4271, 0.3785], [0.3893, 0.3785], [0.3843, 0.2558], [0.3857, 0.1279],
      ],
    },
    {
      label: "No tower can stand in open sky",
      points: [
        [0.0514, 0.2276], [0.2514, 0.2276], [0.2571, 0.3836], [0.2543, 0.5627], [0.2143, 0.578], [0.1714, 0.6036],
        [0.1214, 0.6036], [0.0786, 0.5703], [0.0557, 0.5422], [0.05, 0.3836],
      ],
    },
    {
      label: "No tower can stand in open sky",
      points: [
        [0.74, 0.3069], [0.9471, 0.3069], [0.9486, 0.3836], [0.9443, 0.5703], [0.9086, 0.5934], [0.8429, 0.5857],
        [0.7929, 0.578], [0.7543, 0.5729], [0.7386, 0.4859],
      ],
    },
    {
      label: "Radar post",
      points: [
        [0.4829, 0.7673], [0.54, 0.7673], [0.5414, 0.8184], [0.5536, 0.8824], [0.5536, 0.9207], [0.5414, 0.9335],
        [0.5414, 1], [0.48, 1], [0.48, 0.8184],
      ],
    },
  ],
  bridgePolys: [],
  waterPolys: [],
  separateRoads: false,
  minWaves: 7,
  startCrystals: 700,
  defenders: [...W6_LEVEL1.defenders, 'sonic'],
  // Drone Swarm still waits for World 7. Both Sonic Cannon specialties open with the tower (W6-L2 brief).
  lockedSpecs: { drone: 'a' },
  waves: W6_L2_WAVES,
  wavesByDifficulty: { easy: W6_L2_WAVES_EASY },
  // S-307: health from the smart plans on the traced map (Dec 19; Expert judged with a 95% reader). Full trap power
  // (the ground-hold check passes). Do not change without Claude.
  balance: { easy: 0.2, normal: 0.26, hard: 0.42, expert: 0.42 },
  enemiesSummary: 'Jet Troopers and Riot Mechs, with Skyport Docks and World 5 creatures',
  trapPower: undefined,
};

// ---------------------------------------------------------------------------
// S-313 (Claude, Dec 20): World 6 Level 3, Cloud Deck. Consonant-le (can | dle, ta | ble) and three consonants in the
// middle (hun | dred). Every word is a two-part word with syllable tiles and the split before tile 1; the le part plays
// its own syl: clip. Runes are tap only (noSpeak). Rows written by tools/studio-tests/w6l3_list.py in the director's
// repo: do not add, drop or change a row without Claude. S-317 gives it its own map, towers, waves and health.
// ---------------------------------------------------------------------------
export const W6_L3_REAL_WORDS: WordEntry[] = [
  { w: 'little', kind: 'real', pattern: 'cle', tiles: ['lit', 'tle'], targetTileIdx: 1, options: ['litle', 'lipple'], es: 'pequeño' },
  { w: 'middle', kind: 'real', pattern: 'cle', tiles: ['mid', 'dle'], targetTileIdx: 1, options: ['midle', 'mibble'], es: 'medio o centro' },
  { w: 'battle', kind: 'real', pattern: 'cle', tiles: ['bat', 'tle'], targetTileIdx: 1, options: ['vattle', 'buttle'], es: 'batalla', cognate: true },
  { w: 'bottle', kind: 'real', pattern: 'cle', tiles: ['bot', 'tle'], targetTileIdx: 1, options: ['vottle', 'bettle'], es: 'botella', cognate: true },
  { w: 'settle', kind: 'real', pattern: 'cle', tiles: ['set', 'tle'], targetTileIdx: 1, options: ['setle', 'seggle'], es: 'acomodarse o resolver' },
  { w: 'puzzle', kind: 'real', pattern: 'cle', tiles: ['puz', 'zle'], targetTileIdx: 1, options: ['puzle', 'pubble'], es: 'rompecabezas' },
  { w: 'simple', kind: 'real', pattern: 'cle', tiles: ['sim', 'ple'], targetTileIdx: 1, options: ['symple', 'simkle'], es: 'simple o sencillo', cognate: true },
  { w: 'single', kind: 'real', pattern: 'cle', tiles: ['sin', 'gle'], targetTileIdx: 1, options: ['syngle', 'sindle'], es: 'solo o único' },
  { w: 'handle', kind: 'real', pattern: 'cle', tiles: ['han', 'dle'], targetTileIdx: 1, options: ['haindle', 'hanble'], es: 'manija o manejar' },
  { w: 'candle', kind: 'real', pattern: 'cle', tiles: ['can', 'dle'], targetTileIdx: 1, options: ['caindle', 'canble'], es: 'vela' },
  { w: 'jungle', kind: 'real', pattern: 'cle', tiles: ['jun', 'gle'], targetTileIdx: 1, options: ['joongle', 'jundle'], es: 'jungla o selva', cognate: true },
  { w: 'temple', kind: 'real', pattern: 'cle', tiles: ['tem', 'ple'], targetTileIdx: 1, options: ['teemple', 'temkle'], es: 'templo', cognate: true },
  { w: 'angle', kind: 'real', pattern: 'cle', tiles: ['an', 'gle'], targetTileIdx: 1, options: ['aingle', 'andle'], es: 'ángulo', cognate: true },
  { w: 'tumble', kind: 'real', pattern: 'cle', tiles: ['tum', 'ble'], targetTileIdx: 1, options: ['toomble', 'tumple'], es: 'caer rodando' },
  { w: 'humble', kind: 'real', pattern: 'cle', tiles: ['hum', 'ble'], targetTileIdx: 1, options: ['hoomble', 'humdle'], es: 'humilde', cognate: true },
  { w: 'scramble', kind: 'real', pattern: 'cle', tiles: ['scram', 'ble'], targetTileIdx: 1, options: ['scraimble', 'scrample'], es: 'trepar deprisa o revolver' },
  { w: 'struggle', kind: 'real', pattern: 'cle', tiles: ['strug', 'gle'], targetTileIdx: 1, options: ['strugle', 'strubble'], es: 'luchar o esforzarse' },
  { w: 'shuttle', kind: 'real', pattern: 'cle', tiles: ['shut', 'tle'], targetTileIdx: 1, options: ['shutle', 'shubble'], es: 'transbordador' },
  { w: 'throttle', kind: 'real', pattern: 'cle', tiles: ['throt', 'tle'], targetTileIdx: 1, options: ['throtle', 'throbble'], es: 'acelerador' },
  { w: 'topple', kind: 'real', pattern: 'cle', tiles: ['top', 'ple'], targetTileIdx: 1, options: ['tople', 'tobble'], es: 'derribar o caerse' },
  { w: 'huddle', kind: 'real', pattern: 'cle', tiles: ['hud', 'dle'], targetTileIdx: 1, options: ['hudle', 'hupple'], es: 'acurrucarse o amontonarse' },
  { w: 'table', kind: 'real', pattern: 'cle', tiles: ['ta', 'ble'], targetTileIdx: 1, options: ['tabble', 'tagle'], es: 'mesa' },
  { w: 'cable', kind: 'real', pattern: 'cle', tiles: ['ca', 'ble'], targetTileIdx: 1, options: ['cabble', 'caple'], es: 'cable', cognate: true },
  { w: 'stable', kind: 'real', pattern: 'cle', tiles: ['sta', 'ble'], targetTileIdx: 1, options: ['stabble', 'stagle'], es: 'estable o establo', cognate: true },
  { w: 'noble', kind: 'real', pattern: 'cle', tiles: ['no', 'ble'], targetTileIdx: 1, options: ['nobble', 'nodle'], es: 'noble', cognate: true },
  { w: 'title', kind: 'real', pattern: 'cle', tiles: ['ti', 'tle'], targetTileIdx: 1, options: ['tittle', 'tible'], es: 'título', cognate: true },
  { w: 'able', kind: 'real', pattern: 'cle', tiles: ['a', 'ble'], targetTileIdx: 1, options: ['abble', 'agle'], es: 'capaz' },
  { w: 'idle', kind: 'real', pattern: 'cle', tiles: ['i', 'dle'], targetTileIdx: 1, options: ['iddle', 'ible'], es: 'inactivo' },
  { w: 'marble', kind: 'real', pattern: 'cle', tiles: ['mar', 'ble'], targetTileIdx: 1, options: ['morble', 'marple'], es: 'mármol o canica' },
  { w: 'circle', kind: 'real', pattern: 'cle', tiles: ['cir', 'cle'], targetTileIdx: 1, options: ['sarcle', 'cirple'], es: 'círculo', cognate: true },
  { w: 'purple', kind: 'real', pattern: 'cle', tiles: ['pur', 'ple'], targetTileIdx: 1, options: ['parple', 'purble'], es: 'morado' },
  { w: 'startle', kind: 'real', pattern: 'cle', tiles: ['star', 'tle'], targetTileIdx: 1, options: ['stortle', 'starkle'], es: 'asustar o sobresaltar' },
  { w: 'sparkle', kind: 'real', pattern: 'cle', tiles: ['spar', 'kle'], targetTileIdx: 1, options: ['sporkle', 'sparple'], es: 'brillar o destellar' },
  { w: 'eagle', kind: 'real', pattern: 'cle', tiles: ['ea', 'gle'], targetTileIdx: 1, options: ['aigle', 'eable'], es: 'águila', cognate: true },
  { w: 'needle', kind: 'real', pattern: 'cle', tiles: ['nee', 'dle'], targetTileIdx: 1, options: ['naidle', 'neeble'], es: 'aguja' },
  { w: 'beetle', kind: 'real', pattern: 'cle', tiles: ['bee', 'tle'], targetTileIdx: 1, options: ['baitle', 'beeple'], es: 'escarabajo' },
  { w: 'hundred', kind: 'real', pattern: 'vcccv', tiles: ['hun', 'dred'], targetTileIdx: 1, options: ['hondred', 'hunbred'], es: 'cien' },
  { w: 'children', kind: 'real', pattern: 'vcccv', tiles: ['chil', 'dren'], targetTileIdx: 1, options: ['shildren', 'chaldren'], es: 'niños' },
  { w: 'monster', kind: 'real', pattern: 'vcccv', tiles: ['mon', 'ster'], targetTileIdx: 1, options: ['manster', 'monsker'], es: 'monstruo', cognate: true },
  { w: 'complete', kind: 'real', pattern: 'vcccv', tiles: ['com', 'plete'], targetTileIdx: 1, options: ['camplete', 'comflete'], es: 'completo o completar', cognate: true },
  { w: 'complex', kind: 'real', pattern: 'vcccv', tiles: ['com', 'plex'], targetTileIdx: 1, options: ['cumplex', 'comflex'], es: 'complejo', cognate: true },
  { w: 'district', kind: 'real', pattern: 'vcccv', tiles: ['dis', 'trict'], targetTileIdx: 1, options: ['dastrict', 'disprict'], es: 'distrito', cognate: true },
  { w: 'extra', kind: 'real', pattern: 'vcccv', tiles: ['ex', 'tra'], targetTileIdx: 1, options: ['oxtra', 'expra'], es: 'extra', cognate: true },
  { w: 'address', kind: 'real', pattern: 'vcccv', tiles: ['ad', 'dress'], targetTileIdx: 1, options: ['oddress', 'adbress'], es: 'dirección' },
  { w: 'explain', kind: 'real', pattern: 'vcccv', tiles: ['ex', 'plain'], targetTileIdx: 1, options: ['oxplain', 'exblain'], es: 'explicar' },
  { w: 'conflict', kind: 'real', pattern: 'vcccv', tiles: ['con', 'flict'], targetTileIdx: 1, options: ['canflict', 'conplict'], es: 'conflicto', cognate: true },
  { w: 'extreme', kind: 'real', pattern: 'vcccv', tiles: ['ex', 'treme'], targetTileIdx: 1, options: ['oxtreme', 'expreme'], es: 'extremo', cognate: true },
  { w: 'empty', kind: 'real', pattern: 'vcccv', tiles: ['emp', 'ty'], targetTileIdx: 1, options: ['ampty', 'emply'], es: 'vacío' },
  { w: 'instant', kind: 'real', pattern: 'vcccv', tiles: ['in', 'stant'], targetTileIdx: 1, options: ['anstant', 'inspant'], es: 'instante o instantáneo', cognate: true },
  { w: 'contrast', kind: 'real', pattern: 'vcccv', tiles: ['con', 'trast'], targetTileIdx: 1, options: ['cantrast', 'conprast'], es: 'contraste', cognate: true },
  { w: 'hungry', kind: 'real', pattern: 'vcccv', tiles: ['hun', 'gry'], targetTileIdx: 1, options: ['hingry', 'hunbry'], es: 'hambriento' },
  { w: 'angry', kind: 'real', pattern: 'vcccv', tiles: ['an', 'gry'], targetTileIdx: 1, options: ['ongry', 'anbry'], es: 'enojado' },
  { w: 'explore', kind: 'real', pattern: 'vcccv', tiles: ['ex', 'plore'], targetTileIdx: 1, options: ['oxplore', 'exflore'], es: 'explorar', cognate: true },
  { w: 'explode', kind: 'real', pattern: 'vcccv', tiles: ['ex', 'plode'], targetTileIdx: 1, options: ['oxplode', 'exflode'], es: 'explotar', cognate: true },
  { w: 'inspect', kind: 'real', pattern: 'vcccv', tiles: ['in', 'spect'], targetTileIdx: 1, options: ['anspect', 'instect'], es: 'inspeccionar', cognate: true },
  { w: 'fortress', kind: 'real', pattern: 'vcccv', tiles: ['for', 'tress'], targetTileIdx: 1, options: ['furtress', 'forpress'], es: 'fortaleza', cognate: true },
  { w: 'sentry', kind: 'real', pattern: 'vcccv', tiles: ['sen', 'try'], targetTileIdx: 1, options: ['santry', 'senpry'], es: 'centinela' },
  { w: 'entry', kind: 'real', pattern: 'vcccv', tiles: ['en', 'try'], targetTileIdx: 1, options: ['antry', 'enpry'], es: 'entrada', cognate: true },
  { w: 'transmit', kind: 'real', pattern: 'vcccv', tiles: ['trans', 'mit'], targetTileIdx: 1, options: ['trensmit', 'transbit'], es: 'transmitir', cognate: true },
  { w: 'instruct', kind: 'real', pattern: 'vcccv', tiles: ['in', 'struct'], targetTileIdx: 1, options: ['anstruct', 'inscruct'], es: 'instruir', cognate: true },
  { w: 'construct', kind: 'real', pattern: 'vcccv', tiles: ['con', 'struct'], targetTileIdx: 1, options: ['canstruct', 'conscruct'], es: 'construir', cognate: true },
  { w: 'partner', kind: 'real', pattern: 'vcccv', tiles: ['part', 'ner'], targetTileIdx: 1, options: ['portner', 'parkner'], es: 'compañero' },
  { w: 'surprise', kind: 'real', pattern: 'vcccv', tiles: ['sur', 'prise'], targetTileIdx: 1, options: ['sarprise', 'surbrise'], es: 'sorpresa', cognate: true },
  { w: 'sandwich', kind: 'real', pattern: 'vcccv', tiles: ['sand', 'wich'], targetTileIdx: 1, options: ['sandwish', 'sindwich'], es: 'sándwich' },
];

export const W6_L3_RUNES: WordEntry[] = [
  { w: 'blupple', kind: 'rune', pattern: 'cle', tiles: ['blup', 'ple'], targetTileIdx: 1, options: ['blapple', 'blubble'], azureRef: 'blupple', noSpeak: true },
  { w: 'pruggle', kind: 'rune', pattern: 'cle', tiles: ['prug', 'gle'], targetTileIdx: 1, options: ['praggle', 'pruddle'], azureRef: 'pruggle', noSpeak: true },
  { w: 'plapple', kind: 'rune', pattern: 'cle', tiles: ['plap', 'ple'], targetTileIdx: 1, options: ['plipple', 'plupple'], azureRef: 'plapple', noSpeak: true },
  { w: 'fluddle', kind: 'rune', pattern: 'cle', tiles: ['flud', 'dle'], targetTileIdx: 1, options: ['fliddle', 'flubble'], azureRef: 'fluddle', noSpeak: true },
  { w: 'blibble', kind: 'rune', pattern: 'cle', tiles: ['blib', 'ble'], targetTileIdx: 1, options: ['blobble', 'blubble'], azureRef: 'blibble', noSpeak: true },
  { w: 'fladle', kind: 'rune', pattern: 'cle', tiles: ['fla', 'dle'], targetTileIdx: 1, options: ['flidle', 'flable'], azureRef: 'fladle', noSpeak: true },
  { w: 'smible', kind: 'rune', pattern: 'cle', tiles: ['smi', 'ble'], targetTileIdx: 1, options: ['smoble', 'smidle'], azureRef: 'smible', noSpeak: true },
  { w: 'temfrop', kind: 'rune', pattern: 'vcccv', tiles: ['tem', 'frop'], targetTileIdx: 1, options: ['tumfrop', 'temprop'], azureRef: 'temfrop', noSpeak: true },
  { w: 'snindrid', kind: 'rune', pattern: 'vcccv', tiles: ['snin', 'drid'], targetTileIdx: 1, options: ['snondrid', 'sninbrid'], azureRef: 'snindrid', noSpeak: true },
  { w: 'trilstot', kind: 'rune', pattern: 'vcccv', tiles: ['tril', 'stot'], targetTileIdx: 1, options: ['tralstot', 'trilspot'], azureRef: 'trilstot', noSpeak: true },
  { w: 'crunblen', kind: 'rune', pattern: 'vcccv', tiles: ['crun', 'blen'], targetTileIdx: 1, options: ['cranblen', 'crunflen'], azureRef: 'crunblen', noSpeak: true },
  { w: 'minplim', kind: 'rune', pattern: 'vcccv', tiles: ['min', 'plim'], targetTileIdx: 1, options: ['monplim', 'minclim'], azureRef: 'minplim', noSpeak: true },
];

export const W6_L3_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Cloud Deck',
    subtitle: 'World 6 · Level 3 Opening',
    beats: [
      {
        id: 'w6-l03-open-v1-1',
        image: '/src/assets/images/cutscene_w6_l3_opening_r1_1798655292088.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The top of the base, out in the clouds. If a word ends in le, count back three letters and split there. Keep a blend in one part.',
        ],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Cloud Deck Held',
    subtitle: 'World 6 · Level 3 Victory',
    beats: [
      {
        id: 'w6-l03-vic-v1-1',
        image: '/src/assets/images/cutscene_w6_l3_victory_r1_1798655700389.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The base is held. The beacon still shines.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Base Fell',
    subtitle: 'World 6 · Level 3 Defeat',
    beats: [
      {
        id: 'w6-l03-def-v1-1',
        image: '/src/assets/images/cutscene_w6_defeat_r1_1798655712614.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the base. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

// S-317 (Claude, Dec 20): Cloud Deck waves. No wave starts with the same creature as the wave before (the scout
// question needs a fresh answer); the first Cloud Ray comes alone at the end of Wave 1 from rift A, the first Storm
// Mech alone at the end of Wave 2 from rift B. Only World 6 machines. Four creature kinds in Waves 2 to 5, so a scout
// report is short enough to hold in mind. Easy has its own list: every count times 0.6, the lone scouts kept. Source:
// tools/power-plan/step9w6l3/waves_traced.json in the director's repo. Do not change without Claude.
export const W6_L3_WAVES: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'skyglider', count: 8, gap: 0.5, path: 'both' },
      { type: 'hoverbot', count: 4, gap: 1.1, delay: 2.2, path: 'both' },
      { type: 'cloudray', count: 1, gap: 0.7, delay: 10.4, path: 0 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'jettrooper', count: 4, gap: 0.6, path: 'both' },
      { type: 'hoverbot', count: 3, gap: 1.1, delay: 2.2, path: 'both' },
      { type: 'cloudray', count: 4, gap: 0.7, delay: 4.4, path: 'both' },
      { type: 'stormmech', count: 1, gap: 1.4, delay: 12.6, path: 1 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'stormmech', count: 2, gap: 1.4, path: 'both' },
      { type: 'cloudray', count: 5, gap: 0.7, delay: 2.2, path: 'both' },
      { type: 'skyglider', count: 6, gap: 0.5, delay: 4.4, path: 'both' },
      { type: 'riotmech', count: 1, gap: 1.6, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'cloudray', count: 6, gap: 0.7, path: 'both' },
      { type: 'jettrooper', count: 5, gap: 0.6, delay: 2.2, path: 'both' },
      { type: 'stormmech', count: 3, gap: 1.4, delay: 4.4, path: 'both' },
      { type: 'hoverbot', count: 3, gap: 1.1, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'riotmech', count: 2, gap: 1.6, path: 'both' },
      { type: 'stormmech', count: 3, gap: 1.4, delay: 2.2, path: 'both' },
      { type: 'cloudray', count: 7, gap: 0.7, delay: 4.4, path: 'both' },
      { type: 'skyglider', count: 7, gap: 0.5, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'hoverbot', count: 4, gap: 1.1, path: 'both' },
      { type: 'cloudray', count: 8, gap: 0.7, delay: 2.2, path: 'both' },
      { type: 'stormmech', count: 4, gap: 1.4, delay: 4.4, path: 'both' },
      { type: 'jettrooper', count: 6, gap: 0.6, delay: 6.6, path: 'both' },
      { type: 'riotmech', count: 2, gap: 1.6, delay: 8.8, path: 'both' },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'stormmech', count: 5, gap: 1.4, path: 'both' },
      { type: 'skyglider', count: 8, gap: 0.5, delay: 2.2, path: 'both' },
      { type: 'cloudray', count: 9, gap: 0.7, delay: 4.4, path: 'both' },
      { type: 'riotmech', count: 3, gap: 1.6, delay: 6.6, path: 'both' },
      { type: 'jettrooper', count: 7, gap: 0.6, delay: 8.8, path: 'both' },
      { type: 'hoverbot', count: 4, gap: 1.1, delay: 11, path: 'both' },
    ],
  },
];

export const W6_L3_WAVES_EASY: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'skyglider', count: 5, gap: 0.5, path: 'both' },
      { type: 'hoverbot', count: 2, gap: 1.1, delay: 2.2, path: 'both' },
      { type: 'cloudray', count: 1, gap: 0.7, delay: 10.4, path: 0 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'jettrooper', count: 2, gap: 0.6, path: 'both' },
      { type: 'hoverbot', count: 2, gap: 1.1, delay: 2.2, path: 'both' },
      { type: 'cloudray', count: 2, gap: 0.7, delay: 4.4, path: 'both' },
      { type: 'stormmech', count: 1, gap: 1.4, delay: 12.6, path: 1 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'stormmech', count: 1, gap: 1.4, path: 'both' },
      { type: 'cloudray', count: 3, gap: 0.7, delay: 2.2, path: 'both' },
      { type: 'skyglider', count: 4, gap: 0.5, delay: 4.4, path: 'both' },
      { type: 'riotmech', count: 1, gap: 1.6, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'cloudray', count: 4, gap: 0.7, path: 'both' },
      { type: 'jettrooper', count: 3, gap: 0.6, delay: 2.2, path: 'both' },
      { type: 'stormmech', count: 2, gap: 1.4, delay: 4.4, path: 'both' },
      { type: 'hoverbot', count: 2, gap: 1.1, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'riotmech', count: 1, gap: 1.6, path: 'both' },
      { type: 'stormmech', count: 2, gap: 1.4, delay: 2.2, path: 'both' },
      { type: 'cloudray', count: 4, gap: 0.7, delay: 4.4, path: 'both' },
      { type: 'skyglider', count: 4, gap: 0.5, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'hoverbot', count: 2, gap: 1.1, path: 'both' },
      { type: 'cloudray', count: 5, gap: 0.7, delay: 2.2, path: 'both' },
      { type: 'stormmech', count: 2, gap: 1.4, delay: 4.4, path: 'both' },
      { type: 'jettrooper', count: 4, gap: 0.6, delay: 6.6, path: 'both' },
      { type: 'riotmech', count: 1, gap: 1.6, delay: 8.8, path: 'both' },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'stormmech', count: 3, gap: 1.4, path: 'both' },
      { type: 'skyglider', count: 5, gap: 0.5, delay: 2.2, path: 'both' },
      { type: 'cloudray', count: 5, gap: 0.7, delay: 4.4, path: 'both' },
      { type: 'riotmech', count: 2, gap: 1.6, delay: 6.6, path: 'both' },
      { type: 'jettrooper', count: 4, gap: 0.6, delay: 8.8, path: 'both' },
      { type: 'hoverbot', count: 2, gap: 1.1, delay: 11, path: 'both' },
    ],
  },
];

export const W6_LEVEL3: LevelConfig = {
  ...W6_LEVEL2,
  id: 'w6-l3',
  num: 3,
  name: 'Cloud Deck',
  headline: 'Hold Cloud Deck',
  description:
    'A ring of planks high in the clouds, around one big open well. Hold the beacon while you read words in two parts.',
  wordsSummary: 'a consonant and le at the end (can|dle, ta|ble) and three consonants in the middle (hun|dred), plus runes',
  rewardSummary: 'Cloud Deck held',
  nextLevelId: 'w6-l4', // S-327
  vowels: ['cle', 'vcccv'],
  runeRate: 0.15,
  realWords: W6_L3_REAL_WORDS,
  runes: W6_L3_RUNES,
  cutscenes: W6_L3_CUTSCENES,
  // S-317: the Cloud Deck map, traced from the painting (Dec 20). Two roads come in from the two rifts on the west edge
  // and run round the open well on opposite sides (road A over the top, road B along the bottom); they join south-east
  // of the well, and one road loops east, south and back west to the beacon (the Rift Anchor). The
  // well and the two broken corners are open sky, no-build for every tower ("No tower can stand in open sky"), and so is
  // the beacon. No bridges: a road trap may sit anywhere on the road. Do not change a point without Claude.
  backdropImage: '/src/assets/images/map_w6_l3_cloud_deck_1797725024372.jpg',
  pathUv: [
    [0.0321, 0.1707], [0.1646, 0.1707], [0.2209, 0.1707], [0.2396, 0.1492], [0.2396, 0.1206], [0.2584, 0.0991],
    [0.3146, 0.0991], [0.5954, 0.0991], [0.6516, 0.0991], [0.6704, 0.1324], [0.6704, 0.2324], [0.6704, 0.5572],
    [0.6704, 0.6572], [0.6891, 0.6905], [0.7454, 0.6905], [0.805, 0.6905], [0.8612, 0.6905], [0.88, 0.7239],
    [0.88, 0.8682], [0.8612, 0.9015], [0.805, 0.9015], [0.6843, 0.9015],
  ],
  extraPathsUv: [
    [
      [0.0321, 0.4003], [0.1954, 0.4003], [0.2516, 0.4003], [0.2704, 0.4336], [0.2704, 0.5336], [0.2704, 0.6275],
      [0.2704, 0.7275], [0.2891, 0.7609], [0.3454, 0.7609], [0.445, 0.7609], [0.5012, 0.7609], [0.52, 0.7398],
      [0.52, 0.7116], [0.5387, 0.6905], [0.6516, 0.6905], [0.6891, 0.6905], [0.7454, 0.6905], [0.805, 0.6905],
      [0.8612, 0.6905], [0.88, 0.7239], [0.88, 0.8682], [0.8612, 0.9015], [0.805, 0.9015], [0.6843, 0.9015],
    ],
  ],
  riftUv: [0.0321, 0.1707],
  extraRiftsUv: [[0.0321, 0.4003]],
  campUv: [0.6843, 0.9015],
  wardenUv: [0.59, 0.88],
  riverUv: [],
  noBuildZones: [],
  noBuildPolys: [
    {
      label: "No tower can stand in open sky",
      points: [
        [0.3414, 0.2583], [0.4286, 0.2558], [0.5143, 0.2558], [0.6071, 0.2583], [0.6086, 0.3836], [0.6043, 0.5371],
        [0.6014, 0.601], [0.5, 0.6036], [0.4, 0.6036], [0.35, 0.601], [0.3414, 0.5371], [0.34, 0.3836],
      ],
    },
    {
      label: "No tower can stand in open sky",
      points: [
        [0.7464, 0], [1, 0], [1, 0.3197], [0.9893, 0.3606], [0.95, 0.3645], [0.94, 0.4348],
        [0.9257, 0.3836], [0.8857, 0.3581], [0.8429, 0.3529], [0.8, 0.3606], [0.7714, 0.3657], [0.7586, 0.3261],
        [0.75, 0.2558], [0.7464, 0.1279],
      ],
    },
    {
      label: "No tower can stand in open sky",
      points: [
        [0, 0.8031], [0.0429, 0.8133], [0.1429, 0.821], [0.2143, 0.8184], [0.2643, 0.8184], [0.325, 0.8248],
        [0.3357, 0.8951], [0.3414, 1], [0, 1],
      ],
    },
    {
      label: "Beacon",
      points: [
        [0.6357, 0.7826], [0.6786, 0.7826], [0.6857, 0.8824], [0.6893, 0.9399], [0.6714, 0.9565], [0.6357, 0.9527],
        [0.6314, 0.8824],
      ],
    },
  ],
  bridgePolys: [],
  waterPolys: [],
  separateRoads: false,
  minWaves: 7,
  startCrystals: 700,
  defenders: [...W6_LEVEL2.defenders, 'radar'],
  // Drone Swarm still waits for World 7. Both Radar Tower specialties open with the tower (W6-L3 brief).
  lockedSpecs: { drone: 'a' },
  waves: W6_L3_WAVES,
  wavesByDifficulty: { easy: W6_L3_WAVES_EASY },
  // S-317: health from the smart plans on the traced map (Dec 20; Expert judged with a 95% reader). Full trap power
  // (the ground-hold check passes). Do not change without Claude.
  balance: { easy: 0.2, normal: 0.3, hard: 0.32, expert: 0.3 },
  enemiesSummary: 'Cloud Rays and Storm Mechs, with Hangar Nine and Skyport Docks machines',
  trapPower: undefined,
};

// ---------------------------------------------------------------------------
// S-327 (Claude, Dec 20): World 6 Level 4, Storm Gantry. Long words of three or four parts (fan | tas | tic,
// hel | i | cop | ter) and two vowels that split (li | on). Every word has syllable tiles with a split mark before
// every part after the first (S-326). Runes are tap only (noSpeak). Rows written by tools/studio-tests/w6l4_list.py in
// the director's repo: do not add, drop or change a row without Claude. Until S-331 the level borrows Cloud Deck's
// map, towers, waves and health.
// ---------------------------------------------------------------------------
export const W6_L4_REAL_WORDS: WordEntry[] = [
  { w: 'fantastic', kind: 'real', pattern: 'multi3', tiles: ['fan', 'tas', 'tic'], targetTileIdx: 1, options: ['fantostic', 'fanpastic'], es: 'fantástico', cognate: true },
  { w: 'gigantic', kind: 'real', pattern: 'multi3', tiles: ['gi', 'gan', 'tic'], targetTileIdx: 1, options: ['gigontic', 'gibantic'], es: 'gigantesco', cognate: true },
  { w: 'magnetic', kind: 'real', pattern: 'multi3', tiles: ['mag', 'net', 'ic'], targetTileIdx: 1, options: ['magnatic', 'magmetic'], es: 'magnético', cognate: true },
  { w: 'electric', kind: 'real', pattern: 'multi3', tiles: ['e', 'lec', 'tric'], targetTileIdx: 1, options: ['elactric', 'elecpric'], es: 'eléctrico', cognate: true },
  { w: 'robotic', kind: 'real', pattern: 'multi3', tiles: ['ro', 'bot', 'ic'], targetTileIdx: 1, options: ['robatic', 'rogotic'], es: 'robótico', cognate: true },
  { w: 'intercept', kind: 'real', pattern: 'multi3', tiles: ['in', 'ter', 'cept'], targetTileIdx: 1, options: ['intercipt', 'interfept'], es: 'interceptar', cognate: true },
  { w: 'remember', kind: 'real', pattern: 'multi3', tiles: ['re', 'mem', 'ber'], targetTileIdx: 1, options: ['remamber', 'renember'], es: 'recordar' },
  { w: 'generate', kind: 'real', pattern: 'multi3', tiles: ['gen', 'er', 'ate'], targetTileIdx: 1, options: ['generote', 'gemerate'], es: 'generar', cognate: true },
  { w: 'interrupt', kind: 'real', pattern: 'multi3', tiles: ['in', 'ter', 'rupt'], targetTileIdx: 1, options: ['interrapt', 'interlupt'], es: 'interrumpir', cognate: true },
  { w: 'capital', kind: 'real', pattern: 'multi3', tiles: ['cap', 'i', 'tal'], targetTileIdx: 1, options: ['copital', 'casital'], es: 'capital', cognate: true },
  { w: 'helicopter', kind: 'real', pattern: 'multi3', tiles: ['hel', 'i', 'cop', 'ter'], targetTileIdx: 1, options: ['helicapter', 'helitopter'], es: 'helicóptero', cognate: true },
  { w: 'propeller', kind: 'real', pattern: 'multi3', tiles: ['pro', 'pel', 'ler'], targetTileIdx: 1, options: ['propaller', 'proteller'], es: 'hélice' },
  { w: 'skyscraper', kind: 'real', pattern: 'multi3', tiles: ['sky', 'scra', 'per'], targetTileIdx: 1, options: ['skyscroper', 'skyscrater'], es: 'rascacielos' },
  { w: 'satellite', kind: 'real', pattern: 'multi3', tiles: ['sat', 'el', 'lite'], targetTileIdx: 1, options: ['sotellite', 'sabellite'], es: 'satélite', cognate: true },
  { w: 'telescope', kind: 'real', pattern: 'multi3', tiles: ['tel', 'e', 'scope'], targetTileIdx: 1, options: ['talescope', 'telestope'], es: 'telescopio', cognate: true },
  { w: 'altitude', kind: 'real', pattern: 'multi3', tiles: ['al', 'ti', 'tude'], targetTileIdx: 1, options: ['oltitude', 'alkitude'], es: 'altitud', cognate: true },
  { w: 'hurricane', kind: 'real', pattern: 'multi3', tiles: ['hur', 'ri', 'cane'], targetTileIdx: 1, options: ['harricane', 'hurlicane'], es: 'huracán', cognate: true },
  { w: 'tornado', kind: 'real', pattern: 'multi3', tiles: ['tor', 'na', 'do'], targetTileIdx: 1, options: ['tornodo', 'tormado'], es: 'tornado', cognate: true },
  { w: 'volcano', kind: 'real', pattern: 'multi3', tiles: ['vol', 'ca', 'no'], targetTileIdx: 1, options: ['volcono', 'volpano'], es: 'volcán', cognate: true },
  { w: 'understand', kind: 'real', pattern: 'multi3', tiles: ['un', 'der', 'stand'], targetTileIdx: 1, options: ['understond', 'underspand'], es: 'entender' },
  { w: 'underground', kind: 'real', pattern: 'multi3', tiles: ['un', 'der', 'ground'], targetTileIdx: 1, options: ['undergrund', 'underbround'], es: 'subterráneo' },
  { w: 'overload', kind: 'real', pattern: 'multi3', tiles: ['o', 'ver', 'load'], targetTileIdx: 1, options: ['overlood', 'overnoad'], es: 'sobrecarga' },
  { w: 'overhead', kind: 'real', pattern: 'multi3', tiles: ['o', 'ver', 'head'], targetTileIdx: 1, options: ['overhid', 'overfead'], es: 'por encima' },
  { w: 'afternoon', kind: 'real', pattern: 'multi3', tiles: ['af', 'ter', 'noon'], targetTileIdx: 1, options: ['afternoan', 'aftermoon'], es: 'tarde' },
  { w: 'animal', kind: 'real', pattern: 'multi3', tiles: ['an', 'i', 'mal'], targetTileIdx: 1, options: ['onimal', 'anigal'], es: 'animal', cognate: true },
  { w: 'enemy', kind: 'real', pattern: 'multi3', tiles: ['en', 'e', 'my'], targetTileIdx: 1, options: ['anemy', 'enely'], es: 'enemigo', cognate: true },
  { w: 'family', kind: 'real', pattern: 'multi3', tiles: ['fam', 'i', 'ly'], targetTileIdx: 1, options: ['fomily', 'fasily'], es: 'familia', cognate: true },
  { w: 'energy', kind: 'real', pattern: 'multi3', tiles: ['en', 'er', 'gy'], targetTileIdx: 1, options: ['onergy', 'enerby'], es: 'energía', cognate: true },
  { w: 'different', kind: 'real', pattern: 'multi3', tiles: ['dif', 'fer', 'ent'], targetTileIdx: 1, options: ['dafferent', 'dillerent'], es: 'diferente', cognate: true },
  { w: 'difficult', kind: 'real', pattern: 'multi3', tiles: ['dif', 'fi', 'cult'], targetTileIdx: 1, options: ['dafficult', 'diffipult'], es: 'difícil', cognate: true },
  { w: 'important', kind: 'real', pattern: 'multi3', tiles: ['im', 'por', 'tant'], targetTileIdx: 1, options: ['impartant', 'imfortant'], es: 'importante', cognate: true },
  { w: 'president', kind: 'real', pattern: 'multi3', tiles: ['pres', 'i', 'dent'], targetTileIdx: 1, options: ['prasident', 'presibent'], es: 'presidente', cognate: true },
  { w: 'document', kind: 'real', pattern: 'multi3', tiles: ['doc', 'u', 'ment'], targetTileIdx: 1, options: ['dacument', 'dopument'], es: 'documento', cognate: true },
  { w: 'benefit', kind: 'real', pattern: 'multi3', tiles: ['ben', 'e', 'fit'], targetTileIdx: 1, options: ['venefit', 'bonefit'], es: 'beneficio', cognate: true },
  { w: 'establish', kind: 'real', pattern: 'multi3', tiles: ['es', 'tab', 'lish'], targetTileIdx: 1, options: ['establich', 'ostablish'], es: 'establecer', cognate: true },
  { w: 'example', kind: 'real', pattern: 'multi3', tiles: ['ex', 'am', 'ple'], targetTileIdx: 1, options: ['exomple', 'examkle'], es: 'ejemplo', cognate: true },
  { w: 'hospital', kind: 'real', pattern: 'multi3', tiles: ['hos', 'pit', 'al'], targetTileIdx: 1, options: ['haspital', 'hosfital'], es: 'hospital', cognate: true },
  { w: 'navigate', kind: 'real', pattern: 'multi3', tiles: ['nav', 'i', 'gate'], targetTileIdx: 1, options: ['novigate', 'naligate'], es: 'navegar', cognate: true },
  { w: 'calculate', kind: 'real', pattern: 'multi3', tiles: ['cal', 'cu', 'late'], targetTileIdx: 1, options: ['colculate', 'calpulate'], es: 'calcular', cognate: true },
  { w: 'engineer', kind: 'real', pattern: 'multi3', tiles: ['en', 'gi', 'neer'], targetTileIdx: 1, options: ['enginair', 'engimeer'], es: 'ingeniero', cognate: true },
  { w: 'volunteer', kind: 'real', pattern: 'multi3', tiles: ['vol', 'un', 'teer'], targetTileIdx: 1, options: ['voluntair', 'volunpeer'], es: 'voluntario', cognate: true },
  { w: 'internet', kind: 'real', pattern: 'multi3', tiles: ['in', 'ter', 'net'], targetTileIdx: 1, options: ['anternet', 'intermet'], es: 'internet', cognate: true },
  { w: 'thunderstorm', kind: 'real', pattern: 'multi3', tiles: ['thun', 'der', 'storm'], targetTileIdx: 1, options: ['thunderstarm', 'thunberstorm'], es: 'tormenta eléctrica' },
  { w: 'lion', kind: 'real', pattern: 'v_v', tiles: ['li', 'on'], targetTileIdx: 1, options: ['lin', 'fion'], es: 'león', cognate: true },
  { w: 'diet', kind: 'real', pattern: 'v_v', tiles: ['di', 'et'], targetTileIdx: 1, options: ['dite', 'liet'], es: 'dieta', cognate: true },
  { w: 'quiet', kind: 'real', pattern: 'v_v', tiles: ['qui', 'et'], targetTileIdx: 1, options: ['quite', 'quiek'], es: 'silencioso', cognate: true },
  { w: 'giant', kind: 'real', pattern: 'v_v', tiles: ['gi', 'ant'], targetTileIdx: 1, options: ['gint', 'giast'], es: 'gigante', cognate: true },
  { w: 'poem', kind: 'real', pattern: 'v_v', tiles: ['po', 'em'], targetTileIdx: 1, options: ['poom', 'poen'], es: 'poema', cognate: true },
  { w: 'poet', kind: 'real', pattern: 'v_v', tiles: ['po', 'et'], targetTileIdx: 1, options: ['poot', 'poek'], es: 'poeta', cognate: true },
  { w: 'cruel', kind: 'real', pattern: 'v_v', tiles: ['cru', 'el'], targetTileIdx: 1, options: ['crel', 'cruen'], es: 'cruel', cognate: true },
  { w: 'fuel', kind: 'real', pattern: 'v_v', tiles: ['fu', 'el'], targetTileIdx: 1, options: ['fel', 'fuet'], es: 'combustible' },
  { w: 'duel', kind: 'real', pattern: 'v_v', tiles: ['du', 'el'], targetTileIdx: 1, options: ['del', 'duem'], es: 'duelo' },
  { w: 'neon', kind: 'real', pattern: 'v_v', tiles: ['ne', 'on'], targetTileIdx: 1, options: ['nen', 'neot'], es: 'neón', cognate: true },
  { w: 'riot', kind: 'real', pattern: 'v_v', tiles: ['ri', 'ot'], targetTileIdx: 1, options: ['rot', 'riok'], es: 'disturbio' },
  { w: 'ruin', kind: 'real', pattern: 'v_v', tiles: ['ru', 'in'], targetTileIdx: 1, options: ['roon', 'ruim'], es: 'ruina o arruinar', cognate: true },
  { w: 'fluid', kind: 'real', pattern: 'v_v', tiles: ['flu', 'id'], targetTileIdx: 1, options: ['flude', 'fluip'], es: 'fluido', cognate: true },
  { w: 'react', kind: 'real', pattern: 'v_v', tiles: ['re', 'act'], targetTileIdx: 1, options: ['rect', 'reapt'], es: 'reaccionar', cognate: true },
  { w: 'video', kind: 'real', pattern: 'multi3', tiles: ['vid', 'e', 'o'], targetTileIdx: 1, options: ['bideo', 'vadeo'], es: 'video', cognate: true },
  { w: 'idea', kind: 'real', pattern: 'multi3', tiles: ['i', 'de', 'a'], targetTileIdx: 1, options: ['idoa', 'ibea'], es: 'idea', cognate: true },
  { w: 'violin', kind: 'real', pattern: 'multi3', tiles: ['vi', 'o', 'lin'], targetTileIdx: 1, options: ['biolin', 'vaolin'], es: 'violín', cognate: true },
  { w: 'pioneer', kind: 'real', pattern: 'multi3', tiles: ['pi', 'o', 'neer'], targetTileIdx: 1, options: ['pionair', 'piomeer'], es: 'pionero', cognate: true },
  { w: 'radio', kind: 'real', pattern: 'multi3', tiles: ['ra', 'di', 'o'], targetTileIdx: 1, options: ['rodio', 'rabio'], es: 'radio', cognate: true },
  { w: 'studio', kind: 'real', pattern: 'multi3', tiles: ['stu', 'di', 'o'], targetTileIdx: 1, options: ['stadio', 'stubio'], es: 'estudio', cognate: true },
  { w: 'audio', kind: 'real', pattern: 'multi3', tiles: ['au', 'di', 'o'], targetTileIdx: 1, options: ['oidio', 'aubio'], es: 'audio', cognate: true },
];

export const W6_L4_RUNES: WordEntry[] = [
  { w: 'blinfatep', kind: 'rune', pattern: 'multi3', tiles: ['blin', 'fa', 'tep'], targetTileIdx: 1, options: ['blanfatep', 'slinfatep'], azureRef: 'blinfatep', noSpeak: true },
  { w: 'mostivun', kind: 'rune', pattern: 'multi3', tiles: ['mos', 'ti', 'vun'], targetTileIdx: 1, options: ['mastivun', 'dostivun'], azureRef: 'mostivun', noSpeak: true },
  { w: 'fradmulesh', kind: 'rune', pattern: 'multi3', tiles: ['frad', 'mu', 'lesh'], targetTileIdx: 1, options: ['fredmulesh', 'gradmulesh'], azureRef: 'fradmulesh', noSpeak: true },
  { w: 'zinkodeb', kind: 'rune', pattern: 'multi3', tiles: ['zin', 'ko', 'deb'], targetTileIdx: 1, options: ['zankodeb', 'zintodeb'], azureRef: 'zinkodeb', noSpeak: true },
  { w: 'trelbazom', kind: 'rune', pattern: 'multi3', tiles: ['trel', 'ba', 'zom'], targetTileIdx: 1, options: ['trulbazom', 'trelfazom'], azureRef: 'trelbazom', noSpeak: true },
  { w: 'crundofesp', kind: 'rune', pattern: 'multi3', tiles: ['crun', 'do', 'fesp'], targetTileIdx: 1, options: ['crandofesp', 'crunlofesp'], azureRef: 'crundofesp', noSpeak: true },
  { w: 'skentivap', kind: 'rune', pattern: 'multi3', tiles: ['sken', 'ti', 'vap'], targetTileIdx: 1, options: ['skontivap', 'skenlivap'], azureRef: 'skentivap', noSpeak: true },
  { w: 'plomperist', kind: 'rune', pattern: 'multi3', tiles: ['plom', 'pe', 'rist'], targetTileIdx: 1, options: ['plimperist', 'slomperist'], azureRef: 'plomperist', noSpeak: true },
  { w: 'voem', kind: 'rune', pattern: 'v_v', tiles: ['vo', 'em'], targetTileIdx: 1, options: ['vom', 'voen'], azureRef: 'voem', noSpeak: true },
  { w: 'fliad', kind: 'rune', pattern: 'v_v', tiles: ['fli', 'ad'], targetTileIdx: 1, options: ['flid', 'fliab'], azureRef: 'fliad', noSpeak: true },
  { w: 'griom', kind: 'rune', pattern: 'v_v', tiles: ['gri', 'om'], targetTileIdx: 1, options: ['grom', 'griop'], azureRef: 'griom', noSpeak: true },
  { w: 'druen', kind: 'rune', pattern: 'v_v', tiles: ['dru', 'en'], targetTileIdx: 1, options: ['dren', 'druet'], azureRef: 'druen', noSpeak: true },
];

export const W6_L4_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Storm Gantry',
    subtitle: 'World 6 · Level 4 Opening',
    beats: [
      {
        id: 'w6-l04-open-v1-1',
        image: '/src/assets/images/cutscene_w6_l4_opening_r1_1798655769629.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The top of the gantry, in the storm. A long word is just more parts. Find the vowels, split, and read each part. Two vowels that are not a team split too.',
        ],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Storm Gantry Held',
    subtitle: 'World 6 · Level 4 Victory',
    beats: [
      {
        id: 'w6-l04-vic-v1-1',
        image: '/src/assets/images/cutscene_w6_l4_victory_r1_1798655773515.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The gantry is held. The storm rod still stands.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Gantry Fell',
    subtitle: 'World 6 · Level 4 Defeat',
    beats: [
      {
        id: 'w6-l04-def-v1-1',
        image: '/src/assets/images/cutscene_w6_defeat_r1_1798655712614.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the gantry. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

// S-331 (Claude, Dec 20): Storm Gantry waves. No wave starts with the same creature as the wave before (the scout
// question needs a fresh answer); the first Hornet Drone comes alone at the end of Wave 1 from rift A, the first
// Airship alone at the end of Wave 2 from rift B. Only World 6 machines. Four creature kinds in Waves 2 to 5, so a
// scout report is short enough to hold in mind. Easy has its own list: every count times 0.6, the lone scouts kept.
// Source: tools/power-plan/step9w6l4/waves_traced.json in the director's repo. Do not change without Claude.
export const W6_L4_WAVES: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'skyglider', count: 7, gap: 0.5, path: 'both' },
      { type: 'hoverbot', count: 4, gap: 1.1, delay: 2.2, path: 'both' },
      { type: 'gundrone', count: 1, gap: 0.7, delay: 10.4, path: 0 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'jettrooper', count: 4, gap: 0.6, path: 'both' },
      { type: 'gundrone', count: 3, gap: 0.7, delay: 2.2, path: 'both' },
      { type: 'stormmech', count: 2, gap: 1.4, delay: 4.4, path: 'both' },
      { type: 'airship', count: 1, gap: 3, delay: 12.6, path: 1 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'airship', count: 1, gap: 3, path: 'both' },
      { type: 'gundrone', count: 5, gap: 0.7, delay: 2.2, path: 'both' },
      { type: 'cloudray', count: 4, gap: 0.7, delay: 4.4, path: 'both' },
      { type: 'riotmech', count: 2, gap: 1.6, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'gundrone', count: 6, gap: 0.7, path: 'both' },
      { type: 'stormmech', count: 3, gap: 1.4, delay: 2.2, path: 'both' },
      { type: 'airship', count: 1, gap: 3, delay: 4.4, path: 'both' },
      { type: 'hoverbot', count: 5, gap: 1.1, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'riotmech', count: 3, gap: 1.6, path: 'both' },
      { type: 'airship', count: 1, gap: 3, delay: 2.2, path: 'both' },
      { type: 'cloudray', count: 6, gap: 0.7, delay: 4.4, path: 'both' },
      { type: 'gundrone', count: 7, gap: 0.7, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'stormmech', count: 4, gap: 1.4, path: 'both' },
      { type: 'airship', count: 2, gap: 3, delay: 2.2, path: 'both' },
      { type: 'gundrone', count: 8, gap: 0.7, delay: 4.4, path: 'both' },
      { type: 'jettrooper', count: 5, gap: 0.6, delay: 6.6, path: 'both' },
      { type: 'riotmech', count: 3, gap: 1.6, delay: 8.8, path: 'both' },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'airship', count: 2, gap: 3, path: 'both' },
      { type: 'gundrone', count: 9, gap: 0.7, delay: 2.2, path: 'both' },
      { type: 'cloudray', count: 6, gap: 0.7, delay: 4.4, path: 'both' },
      { type: 'stormmech', count: 5, gap: 1.4, delay: 6.6, path: 'both' },
      { type: 'hoverbot', count: 5, gap: 1.1, delay: 8.8, path: 'both' },
      { type: 'riotmech', count: 4, gap: 1.6, delay: 11, path: 'both' },
    ],
  },
];

export const W6_L4_WAVES_EASY: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'skyglider', count: 4, gap: 0.5, path: 'both' },
      { type: 'hoverbot', count: 2, gap: 1.1, delay: 2.2, path: 'both' },
      { type: 'gundrone', count: 1, gap: 0.7, delay: 10.4, path: 0 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'jettrooper', count: 2, gap: 0.6, path: 'both' },
      { type: 'gundrone', count: 2, gap: 0.7, delay: 2.2, path: 'both' },
      { type: 'stormmech', count: 1, gap: 1.4, delay: 4.4, path: 'both' },
      { type: 'airship', count: 1, gap: 3, delay: 12.6, path: 1 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'airship', count: 1, gap: 3, path: 'both' },
      { type: 'gundrone', count: 3, gap: 0.7, delay: 2.2, path: 'both' },
      { type: 'cloudray', count: 2, gap: 0.7, delay: 4.4, path: 'both' },
      { type: 'riotmech', count: 1, gap: 1.6, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'gundrone', count: 4, gap: 0.7, path: 'both' },
      { type: 'stormmech', count: 2, gap: 1.4, delay: 2.2, path: 'both' },
      { type: 'airship', count: 1, gap: 3, delay: 4.4, path: 'both' },
      { type: 'hoverbot', count: 3, gap: 1.1, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'riotmech', count: 2, gap: 1.6, path: 'both' },
      { type: 'airship', count: 1, gap: 3, delay: 2.2, path: 'both' },
      { type: 'cloudray', count: 4, gap: 0.7, delay: 4.4, path: 'both' },
      { type: 'gundrone', count: 4, gap: 0.7, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'stormmech', count: 2, gap: 1.4, path: 'both' },
      { type: 'airship', count: 1, gap: 3, delay: 2.2, path: 'both' },
      { type: 'gundrone', count: 5, gap: 0.7, delay: 4.4, path: 'both' },
      { type: 'jettrooper', count: 3, gap: 0.6, delay: 6.6, path: 'both' },
      { type: 'riotmech', count: 2, gap: 1.6, delay: 8.8, path: 'both' },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'airship', count: 1, gap: 3, path: 'both' },
      { type: 'gundrone', count: 5, gap: 0.7, delay: 2.2, path: 'both' },
      { type: 'cloudray', count: 4, gap: 0.7, delay: 4.4, path: 'both' },
      { type: 'stormmech', count: 3, gap: 1.4, delay: 6.6, path: 'both' },
      { type: 'hoverbot', count: 3, gap: 1.1, delay: 8.8, path: 'both' },
      { type: 'riotmech', count: 2, gap: 1.6, delay: 11, path: 'both' },
    ],
  },
];

export const W6_LEVEL4: LevelConfig = {
  ...W6_LEVEL3,
  id: 'w6-l4',
  num: 4,
  name: 'Storm Gantry',
  headline: 'Hold Storm Gantry',
  description:
    'The top of a steel frame in a storm, with one cross beam both roads must walk. Hold the storm rod while you read long words.',
  wordsSummary: 'long words in three or four parts (fan|tas|tic) and two vowels that split (li|on), plus runes',
  rewardSummary: 'Storm Gantry held',
  nextLevelId: 'w6-l5', // S-359
  vowels: ['multi3', 'v_v'],
  runeRate: 0.15,
  realWords: W6_L4_REAL_WORDS,
  runes: W6_L4_RUNES,
  cutscenes: W6_L4_CUTSCENES,
  // S-331: the Storm Gantry map, traced from the painting (Dec 20). Two roads come in from the two rifts on the north
  // edge, run down the west and east legs and cross the one cross beam in opposite directions, then go down the far
  // legs and join at the foot; one road runs south, east, south and back west to the storm rod (the Rift Anchor). The
  // three broken corners are open sky, no-build for every tower ("No tower can stand in open sky"), and so is the storm
  // rod. No bridges: a road trap may sit anywhere on the road. Do not change a point without Claude.
  backdropImage: '/src/assets/images/map_w6_l4_storm_gantry_1797795462228.jpg',
  pathUv: [
    [0.3289, 0.0537], [0.3289, 0.2416], [0.3477, 0.2749], [0.4039, 0.2749], [0.5954, 0.2749], [0.6516, 0.2749],
    [0.6704, 0.3083], [0.6704, 0.4083], [0.6704, 0.5272], [0.6704, 0.6272], [0.6516, 0.6605], [0.5188, 0.6605],
    [0.5, 0.6938], [0.5, 0.748], [0.5188, 0.7813], [0.575, 0.7813], [0.745, 0.7813], [0.8012, 0.7813],
    [0.82, 0.8147], [0.82, 0.8784], [0.8012, 0.9118], [0.6857, 0.9118],
  ],
  extraPathsUv: [
    [
      [0.6704, 0.0537], [0.6704, 0.2416], [0.6516, 0.2749], [0.5954, 0.2749], [0.4039, 0.2749], [0.3477, 0.2749],
      [0.3289, 0.3083], [0.3289, 0.4083], [0.3289, 0.5272], [0.3289, 0.6272], [0.3477, 0.6605], [0.4812, 0.6605],
      [0.5, 0.6938], [0.5, 0.748], [0.5188, 0.7813], [0.575, 0.7813], [0.745, 0.7813], [0.8012, 0.7813],
      [0.82, 0.8147], [0.82, 0.8784], [0.8012, 0.9118], [0.6857, 0.9118],
    ],
  ],
  riftUv: [0.3289, 0.0537],
  extraRiftsUv: [[0.6704, 0.0537]],
  campUv: [0.6857, 0.9118],
  wardenUv: [0.56, 0.93],
  riverUv: [],
  noBuildZones: [],
  noBuildPolys: [
    {
      label: "No tower can stand in open sky",
      points: [
        [0, 0], [0.25, 0], [0.2514, 0.0767], [0.2586, 0.2302], [0.2571, 0.3376], [0.2357, 0.3453],
        [0.1786, 0.3504], [0.1143, 0.3542], [0.0714, 0.3453], [0.0286, 0.3376], [0, 0.3376],
      ],
    },
    {
      label: "No tower can stand in open sky",
      points: [
        [0.7586, 0], [1, 0], [1, 0.3542], [0.9571, 0.3478], [0.9, 0.3632], [0.8429, 0.3453],
        [0.8, 0.367], [0.7629, 0.3376], [0.7557, 0.2558], [0.7614, 0.1535],
      ],
    },
    {
      label: "No tower can stand in open sky",
      points: [
        [0, 0.798], [0.0429, 0.8184], [0.0857, 0.8082], [0.1429, 0.8005], [0.1857, 0.8184], [0.2357, 0.8082],
        [0.2857, 0.821], [0.3071, 0.8056], [0.3371, 0.8184], [0.3386, 0.8951], [0.3457, 1], [0, 1],
      ],
    },
    {
      label: "Storm rod",
      points: [
        [0.6429, 0.7161], [0.6786, 0.7161], [0.68, 0.8696], [0.6914, 0.8824], [0.6929, 0.9527], [0.6286, 0.9527],
        [0.63, 0.8824], [0.6414, 0.8696],
      ],
    },
  ],
  bridgePolys: [],
  waterPolys: [],
  separateRoads: false,
  minWaves: 7,
  startCrystals: 700,
  defenders: [...W6_LEVEL3.defenders, 'missile'],
  // Drone Swarm still waits for World 7. Both Missile Silo specialties open with the tower (W6-L4 brief).
  lockedSpecs: { drone: 'a' },
  waves: W6_L4_WAVES,
  wavesByDifficulty: { easy: W6_L4_WAVES_EASY },
  // S-331: health from the smart plans on the traced map (Dec 20; Expert judged with a 95% reader). Full trap power.
  // Do not change without Claude.
  balance: { easy: 0.22, normal: 0.36, hard: 0.34, expert: 0.29 },
  enemiesSummary: 'Airships and Hornet Drones, with Cloud Deck and Hangar Nine machines',
  trapPower: undefined,
};

// ---------------------------------------------------------------------------
// S-359 (Claude, Dec 22): World 6 · Level 5, Overlord Spire, the World 6 boss level. The boss review: every way to split
// a word. Four locks by the split (lockGroups): two consonants in the middle (vccv, compound, vcccv); one consonant
// (open, flex); consonant-le (cle); long words (multi3, v_v). Every word and rune comes from W6-L1 to W6-L4 with the
// same tiles, tap choices, speech rule and clip, so they are picked from those banks by name (sky, fly, happy and heavy
// are review and fill no lock). Do not add, drop or change a word without Claude.
// ---------------------------------------------------------------------------
export const W6_L5_REAL_WORDS: WordEntry[] = pickWords(
  [...W6_L1_REAL_WORDS, ...W6_L2_REAL_WORDS, ...W6_L3_REAL_WORDS, ...W6_L4_REAL_WORDS],
  [
  'target', 'signal', 'magnet', 'helmet', 'cannon', 'rescue', 'attack', 'impact', 'airship', 'lookout', 'takeoff', 'spaceship',
  'monster', 'fortress', 'explode', 'hundred', 'robot', 'pilot', 'hero', 'zero', 'final', 'secret', 'broken', 'bonus',
  'radar', 'program', 'protect', 'planet', 'comet', 'metal', 'level', 'finish', 'battle', 'puzzle', 'simple', 'single',
  'handle', 'temple', 'jungle', 'struggle', 'shuttle', 'throttle', 'table', 'cable', 'noble', 'eagle', 'fantastic', 'gigantic',
  'magnetic', 'electric', 'satellite', 'helicopter', 'altitude', 'hurricane', 'volcano', 'enemy', 'giant', 'lion', 'riot', 'fuel',
  'sky', 'fly', 'happy', 'heavy',
  ]
);

export const W6_L5_RUNES: WordEntry[] = pickWords(
  [...W6_L1_RUNES, ...W6_L2_RUNES, ...W6_L3_RUNES, ...W6_L4_RUNES],
  [
  'hupjen', 'vumfom', 'natfop', 'prufeg', 'smojod', 'frodib', 'blupple', 'pruggle', 'fluddle', 'blinfatep', 'zinkodeb', 'voem',
  ]
);

export const W6_L5_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Overlord Spire',
    subtitle: 'World 6 · Level 5 Opening',
    beats: [
      {
        id: 'w6-l05-open-v1-1',
        image: '/src/assets/images/cutscene_w6_l5_opening_r1_1798655711538.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Overlord Spire. The robot in charge of the sky fortress waits behind the gate. Use every way you know to split a word, and hold the beacon.',
        ],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'The Fortress Went Dark',
    subtitle: 'World 6 · Level 5 Victory',
    beats: [
      {
        id: 'w6-l05-vic-v1-1',
        image: '/src/assets/images/cutscene_w3_l1_victory_1795720712044.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The fortress went dark. The skyport is safe.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Beacon Fell',
    subtitle: 'World 6 · Level 5 Defeat',
    beats: [
      {
        id: 'w6-l05-def-v1-1',
        image: '/src/assets/images/cutscene_w6_defeat_r1_1798655712614.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the beacon. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

// S-363 (Claude, Dec 22): Overlord Spire waves. No wave starts with the same creature as the wave before (the scout
// question needs a fresh answer); the first Escort Gunship comes alone at the end of Wave 1. The Skyport Overlord comes
// in the Final Wave only (finalOnly), fifth of six groups, with the Jet Troopers right behind it (Mr. Scott, Dec 21).
// Easy has its own list: every count times 0.6, the lone scout kept. Source:
// tools/power-plan/step9w6l5/waves_traced.json in the director's repo. Do not change without Claude.
export const W6_L5_WAVES: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'skyglider', count: 6, gap: 0.5 },
      { type: 'hoverbot', count: 4, gap: 1.1, delay: 2.2 },
      { type: 'gunship', count: 1, gap: 1.6, delay: 10.4 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'jettrooper', count: 4, gap: 0.6 },
      { type: 'riotmech', count: 2, gap: 1.6, delay: 2.2 },
      { type: 'gunship', count: 2, gap: 1.6, delay: 4.4 },
      { type: 'cloudray', count: 4, gap: 0.7, delay: 6.6 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'stormmech', count: 3, gap: 1.4 },
      { type: 'gundrone', count: 4, gap: 0.7, delay: 2.2 },
      { type: 'gunship', count: 2, gap: 1.6, delay: 4.4 },
      { type: 'hoverbot', count: 4, gap: 1.1, delay: 6.6 },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'cloudray', count: 4, gap: 0.7 },
      { type: 'airship', count: 1, gap: 3, delay: 2.2 },
      { type: 'riotmech', count: 3, gap: 1.6, delay: 4.4 },
      { type: 'jettrooper', count: 5, gap: 0.6, delay: 6.6 },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'gunship', count: 3, gap: 1.6 },
      { type: 'stormmech', count: 3, gap: 1.4, delay: 2.2 },
      { type: 'gundrone', count: 5, gap: 0.7, delay: 4.4 },
      { type: 'skyglider', count: 7, gap: 0.5, delay: 6.6 },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'airship', count: 2, gap: 3 },
      { type: 'cloudray', count: 4, gap: 0.7, delay: 2.2 },
      { type: 'riotmech', count: 3, gap: 1.6, delay: 4.4 },
      { type: 'gundrone', count: 5, gap: 0.7, delay: 6.6 },
      { type: 'hoverbot', count: 4, gap: 1.1, delay: 8.8 },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'gunship', count: 3, gap: 1.6 },
      { type: 'stormmech', count: 3, gap: 1.4, delay: 2.2 },
      { type: 'airship', count: 1, gap: 3, delay: 4.4 },
      { type: 'gundrone', count: 5, gap: 0.7, delay: 6.6 },
      { type: 'overlord', count: 1, gap: 1, delay: 10.8, finalOnly: true },
      { type: 'jettrooper', count: 5, gap: 0.6, delay: 12.8 },
    ],
  },
];

export const W6_L5_WAVES_EASY: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'skyglider', count: 4, gap: 0.5 },
      { type: 'hoverbot', count: 2, gap: 1.1, delay: 2.2 },
      { type: 'gunship', count: 1, gap: 1.6, delay: 10.4 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'jettrooper', count: 3, gap: 0.6 },
      { type: 'riotmech', count: 1, gap: 1.6, delay: 2.2 },
      { type: 'gunship', count: 1, gap: 1.6, delay: 4.4 },
      { type: 'cloudray', count: 2, gap: 0.7, delay: 6.6 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'stormmech', count: 2, gap: 1.4 },
      { type: 'gundrone', count: 3, gap: 0.7, delay: 2.2 },
      { type: 'gunship', count: 1, gap: 1.6, delay: 4.4 },
      { type: 'hoverbot', count: 3, gap: 1.1, delay: 6.6 },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'cloudray', count: 3, gap: 0.7 },
      { type: 'airship', count: 1, gap: 3, delay: 2.2 },
      { type: 'riotmech', count: 2, gap: 1.6, delay: 4.4 },
      { type: 'jettrooper', count: 3, gap: 0.6, delay: 6.6 },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'gunship', count: 2, gap: 1.6 },
      { type: 'stormmech', count: 2, gap: 1.4, delay: 2.2 },
      { type: 'gundrone', count: 3, gap: 0.7, delay: 4.4 },
      { type: 'skyglider', count: 4, gap: 0.5, delay: 6.6 },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'airship', count: 1, gap: 3 },
      { type: 'cloudray', count: 3, gap: 0.7, delay: 2.2 },
      { type: 'riotmech', count: 2, gap: 1.6, delay: 4.4 },
      { type: 'gundrone', count: 3, gap: 0.7, delay: 6.6 },
      { type: 'hoverbot', count: 3, gap: 1.1, delay: 8.8 },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'gunship', count: 2, gap: 1.6 },
      { type: 'stormmech', count: 2, gap: 1.4, delay: 2.2 },
      { type: 'airship', count: 1, gap: 3, delay: 4.4 },
      { type: 'gundrone', count: 3, gap: 0.7, delay: 6.6 },
      { type: 'overlord', count: 1, gap: 1, delay: 10.8, finalOnly: true },
      { type: 'jettrooper', count: 3, gap: 0.6, delay: 12.8 },
    ],
  },
];

export const W6_LEVEL5: LevelConfig = {
  ...W6_LEVEL4,
  id: 'w6-l5',
  num: 5,
  name: 'Overlord Spire',
  headline: 'Hold Overlord Spire',
  description:
    'A fortress high in the sky, with one road down four terraces from the gate. Hold the beacon while you read words split every way you know.',
  wordsSummary: 'every way to split a word: tar|get, ro|bot, met|al, bat|tle, fan|tas|tic, li|on, plus review words and runes',
  rewardSummary: 'The fortress went dark. World 6 complete',
  nextLevelId: 'w7-l1', // S-369
  vowels: ['vccv', 'open', 'cle', 'multi3'],
  lockGroups: { compound: 'vccv', vcccv: 'vccv', flex: 'open', v_v: 'multi3' },
  runeRate: 0.15,
  realWords: W6_L5_REAL_WORDS,
  runes: W6_L5_RUNES,
  cutscenes: W6_L5_CUTSCENES,
  // S-363: the Overlord Spire map, traced from the painting (Dec 22). One road from the rift in the fortress gate, back
  // and forth down four terraces to the signal lamp (the Rift Anchor). The open sky on both sides, the fortress, the
  // rift, the lamp and the props are no-build. No bridges: a road trap may sit anywhere on the road. Do not change a
  // point without Claude.
  backdropImage: '/src/assets/images/map_w6_l5_overlord_spire_1797947591203.jpg',
  pathUv: [
    [0.5, 0.1125], [0.5, 0.1716], [0.4812, 0.1969], [0.425, 0.1969], [0.3757, 0.1969], [0.3195, 0.1969],
    [0.3003, 0.2303], [0.299, 0.326], [0.3173, 0.3593], [0.3736, 0.3593], [0.6229, 0.3593], [0.6791, 0.3593],
    [0.699, 0.3926], [0.7024, 0.4872], [0.6848, 0.5205], [0.6286, 0.5205], [0.375, 0.5205], [0.3188, 0.5205],
    [0.2994, 0.5538], [0.2977, 0.6502], [0.3159, 0.6835], [0.3721, 0.6835], [0.5, 0.6835],
  ],
  extraPathsUv: [],
  riftUv: [0.5, 0.1125],
  extraRiftsUv: [],
  campUv: [0.5, 0.6835],
  wardenUv: [0.59, 0.77],
  riverUv: [],
  noBuildZones: [],
  noBuildPolys: [
    {
      label: "No tower can stand in open sky",
      points: [
        [0, 0], [0.3129, 0], [0.3, 0.0256], [0.3214, 0.0486], [0.3443, 0.0614], [0.3343, 0.0793],
        [0.35, 0.0972], [0.3229, 0.1176], [0.3036, 0.1304], [0.2871, 0.1637], [0.2643, 0.1739], [0.2486, 0.202],
        [0.2386, 0.2199], [0.2371, 0.2558], [0.2329, 0.3197], [0.2229, 0.3785], [0.2129, 0.4156], [0.2071, 0.4476],
        [0.2114, 0.4757], [0.2186, 0.4923], [0.2143, 0.5179], [0.2271, 0.5473], [0.2129, 0.5754], [0.1914, 0.5857],
        [0.1843, 0.6074], [0.1743, 0.6138], [0.1729, 0.633], [0.1536, 0.7353], [0.14, 0.8338], [0, 0.8338],
      ],
    },
    {
      label: "No tower can stand in open sky",
      points: [
        [0.7143, 0], [1, 0], [1, 0.8363], [0.85, 0.8363], [0.8343, 0.7289], [0.8143, 0.6113],
        [0.8057, 0.6113], [0.8014, 0.5818], [0.7929, 0.5499], [0.7871, 0.5115], [0.7843, 0.4668], [0.7814, 0.4348],
        [0.7757, 0.3964], [0.7657, 0.3581], [0.7514, 0.3171], [0.7571, 0.2558], [0.75, 0.1982], [0.7357, 0.1471],
        [0.7257, 0.0767],
      ],
    },
    {
      label: "The spire",
      points: [
        [0.3586, 0], [0.36, 0.1176], [0.4143, 0.1765], [0.4386, 0.1918], [0.4486, 0.1714], [0.5514, 0.1714],
        [0.5614, 0.1918], [0.5857, 0.1816], [0.64, 0.1202], [0.6414, 0.0767], [0.6357, 0],
      ],
    },
    {
      label: "Signal beacon",
      points: [
        [0.4886, 0.6458], [0.5114, 0.6458], [0.5179, 0.6777], [0.5157, 0.7187], [0.5114, 0.7442], [0.5257, 0.7737],
        [0.5257, 0.8056], [0.5129, 0.8286], [0.4871, 0.8286], [0.4743, 0.8056], [0.4743, 0.7737], [0.4886, 0.7442],
        [0.4843, 0.7187], [0.4821, 0.6777],
      ],
    },
  ],
  bridgePolys: [],
  waterPolys: [],
  separateRoads: false,
  minWaves: 7,
  startCrystals: 820,
  defenders: [...W6_LEVEL4.defenders, 'orbital'],
  // Drone Swarm still waits for World 7. Both Orbital Laser specialties open with the tower (W6-L5 brief).
  lockedSpecs: { drone: 'a' },
  waves: W6_L5_WAVES,
  wavesByDifficulty: { easy: W6_L5_WAVES_EASY },
  // S-363: health from the smart plans on the traced map (Dec 22; Expert judged with a 95% reader). Full trap power.
  // Do not change without Claude.
  balance: { easy: 0.2, normal: 0.42, hard: 0.38, expert: 0.38 },
  enemiesSummary: 'Escort Gunships with every World 6 machine, then the Skyport Overlord',
  trapPower: undefined,
};

// ---------------------------------------------------------------------------
// S-369 (Claude, Dec 22): World 7 · Level 1, Vault Gate. The first words with endings: -s and -es, -ed, -ing (S-368). The
// tiles are the base and the ending (jump | s, stopp | ed, hop | ing); the sounds come from src/data/endingWords.ts. Runes
// are tap only (noSpeak). Rows written by tools/studio-tests/w7l1_list.py in the director's repo: do not add, drop or
// change a row without Claude. Until the World batch it borrows Storm Gantry's map, towers, waves and health (stand-in).
// ---------------------------------------------------------------------------
export const W7_L1_REAL_WORDS: WordEntry[] = [
  { w: 'days', kind: 'real', pattern: 's_es', tiles: ['day', 's'], targetTileIdx: 1, options: ['day', 'dayiz'], es: 'días' },
  { w: 'things', kind: 'real', pattern: 's_es', tiles: ['thing', 's'], targetTileIdx: 1, options: ['thing', 'thingiz'], es: 'cosas' },
  { w: 'hands', kind: 'real', pattern: 's_es', tiles: ['hand', 's'], targetTileIdx: 1, options: ['hand', 'handed'], es: 'manos' },
  { w: 'points', kind: 'real', pattern: 's_es', tiles: ['point', 's'], targetTileIdx: 1, options: ['point', 'pointed'], es: 'puntos', cognate: true },
  { w: 'plans', kind: 'real', pattern: 's_es', tiles: ['plan', 's'], targetTileIdx: 1, options: ['plan', 'planned'], es: 'planes', cognate: true },
  { w: 'rules', kind: 'real', pattern: 's_es', tiles: ['rule', 's'], targetTileIdx: 1, options: ['rule', 'ruled'], es: 'reglas' },
  { w: 'steps', kind: 'real', pattern: 's_es', tiles: ['step', 's'], targetTileIdx: 1, options: ['step', 'stepped'], es: 'pasos o escalones' },
  { w: 'stones', kind: 'real', pattern: 's_es', tiles: ['stone', 's'], targetTileIdx: 1, options: ['stone', 'stains'], es: 'piedras' },
  { w: 'locks', kind: 'real', pattern: 's_es', tiles: ['lock', 's'], targetTileIdx: 1, options: ['lock', 'locked'], es: 'cerraduras' },
  { w: 'boxes', kind: 'real', pattern: 's_es', tiles: ['box', 'es'], targetTileIdx: 1, options: ['box', 'boxing'], es: 'cajas' },
  { w: 'classes', kind: 'real', pattern: 's_es', tiles: ['class', 'es'], targetTileIdx: 1, options: ['class', 'classed'], es: 'clases', cognate: true },
  { w: 'wishes', kind: 'real', pattern: 's_es', tiles: ['wish', 'es'], targetTileIdx: 1, options: ['wish', 'wished'], es: 'deseos' },
  { w: 'matches', kind: 'real', pattern: 's_es', tiles: ['match', 'es'], targetTileIdx: 1, options: ['match', 'matched'], es: 'fósforos o partidos' },
  { w: 'branches', kind: 'real', pattern: 's_es', tiles: ['branch', 'es'], targetTileIdx: 1, options: ['branch', 'branched'], es: 'ramas' },
  { w: 'torches', kind: 'real', pattern: 's_es', tiles: ['torch', 'es'], targetTileIdx: 1, options: ['torch', 'torched'], es: 'antorchas' },
  { w: 'flashes', kind: 'real', pattern: 's_es', tiles: ['flash', 'es'], targetTileIdx: 1, options: ['flash', 'flashed'], es: 'destellos' },
  { w: 'planets', kind: 'real', pattern: 's_es', tiles: ['planet', 's'], targetTileIdx: 1, options: ['planet', 'planetiz'], es: 'planetas', cognate: true },
  { w: 'limits', kind: 'real', pattern: 's_es', tiles: ['limit', 's'], targetTileIdx: 1, options: ['limit', 'limited'], es: 'límites', cognate: true },
  { w: 'signals', kind: 'real', pattern: 's_es', tiles: ['signal', 's'], targetTileIdx: 1, options: ['signal', 'signaled'], es: 'señales', cognate: true },
  { w: 'establishes', kind: 'real', pattern: 's_es', tiles: ['establish', 'es'], targetTileIdx: 1, options: ['establish', 'established'], es: 'establece', cognate: true },
  { w: 'started', kind: 'real', pattern: 'ed', tiles: ['start', 'ed'], targetTileIdx: 1, options: ['start', 'starting'], es: 'empezó' },
  { w: 'wanted', kind: 'real', pattern: 'ed', tiles: ['want', 'ed'], targetTileIdx: 1, options: ['want', 'wanting'], es: 'quería' },
  { w: 'landed', kind: 'real', pattern: 'ed', tiles: ['land', 'ed'], targetTileIdx: 1, options: ['land', 'landing'], es: 'aterrizó' },
  { w: 'melted', kind: 'real', pattern: 'ed', tiles: ['melt', 'ed'], targetTileIdx: 1, options: ['melt', 'melting'], es: 'se derritió' },
  { w: 'collected', kind: 'real', pattern: 'ed', tiles: ['collect', 'ed'], targetTileIdx: 1, options: ['collect', 'collecting'], es: 'recogió o coleccionó', cognate: true },
  { w: 'invented', kind: 'real', pattern: 'ed', tiles: ['invent', 'ed'], targetTileIdx: 1, options: ['invent', 'inventing'], es: 'inventó', cognate: true },
  { w: 'protected', kind: 'real', pattern: 'ed', tiles: ['protect', 'ed'], targetTileIdx: 1, options: ['protect', 'protecting'], es: 'protegió', cognate: true },
  { w: 'helped', kind: 'real', pattern: 'ed', tiles: ['help', 'ed'], targetTileIdx: 1, options: ['helpid', 'helping'], es: 'ayudó' },
  { w: 'jumped', kind: 'real', pattern: 'ed', tiles: ['jump', 'ed'], targetTileIdx: 1, options: ['jumpid', 'jumping'], es: 'saltó' },
  { w: 'stopped', kind: 'real', pattern: 'ed', tiles: ['stopp', 'ed'], targetTileIdx: 1, options: ['stepped', 'stopping'], es: 'paró' },
  { w: 'dropped', kind: 'real', pattern: 'ed', tiles: ['dropp', 'ed'], targetTileIdx: 1, options: ['drop', 'dropping'], es: 'dejó caer' },
  { w: 'hoped', kind: 'real', pattern: 'ed', tiles: ['hop', 'ed'], targetTileIdx: 1, options: ['hopped', 'hoping'], es: 'esperaba' },
  { w: 'marched', kind: 'real', pattern: 'ed', tiles: ['march', 'ed'], targetTileIdx: 1, options: ['marchid', 'marching'], es: 'marchó', cognate: true },
  { w: 'finished', kind: 'real', pattern: 'ed', tiles: ['finish', 'ed'], targetTileIdx: 1, options: ['finish', 'finishing'], es: 'terminó' },
  { w: 'locked', kind: 'real', pattern: 'ed', tiles: ['lock', 'ed'], targetTileIdx: 1, options: ['lockid', 'locking'], es: 'cerró con llave' },
  { w: 'attacked', kind: 'real', pattern: 'ed', tiles: ['attack', 'ed'], targetTileIdx: 1, options: ['attack', 'attacking'], es: 'atacó', cognate: true },
  { w: 'played', kind: 'real', pattern: 'ed', tiles: ['play', 'ed'], targetTileIdx: 1, options: ['playid', 'playing'], es: 'jugó' },
  { w: 'turned', kind: 'real', pattern: 'ed', tiles: ['turn', 'ed'], targetTileIdx: 1, options: ['turnid', 'turning'], es: 'giró' },
  { w: 'named', kind: 'real', pattern: 'ed', tiles: ['nam', 'ed'], targetTileIdx: 1, options: ['nameid', 'naming'], es: 'nombró' },
  { w: 'planned', kind: 'real', pattern: 'ed', tiles: ['plann', 'ed'], targetTileIdx: 1, options: ['planed', 'planning'], es: 'planeó', cognate: true },
  { w: 'saved', kind: 'real', pattern: 'ed', tiles: ['sav', 'ed'], targetTileIdx: 1, options: ['saveid', 'saving'], es: 'salvó o guardó' },
  { w: 'opened', kind: 'real', pattern: 'ed', tiles: ['open', 'ed'], targetTileIdx: 1, options: ['openid', 'opening'], es: 'abrió' },
  { w: 'making', kind: 'real', pattern: 'ing', tiles: ['mak', 'ing'], targetTileIdx: 1, options: ['make', 'makes'], es: 'haciendo' },
  { w: 'taking', kind: 'real', pattern: 'ing', tiles: ['tak', 'ing'], targetTileIdx: 1, options: ['take', 'takes'], es: 'tomando o llevando' },
  { w: 'using', kind: 'real', pattern: 'ing', tiles: ['us', 'ing'], targetTileIdx: 1, options: ['use', 'used'], es: 'usando', cognate: true },
  { w: 'writing', kind: 'real', pattern: 'ing', tiles: ['writ', 'ing'], targetTileIdx: 1, options: ['write', 'writes'], es: 'escribiendo' },
  { w: 'getting', kind: 'real', pattern: 'ing', tiles: ['gett', 'ing'], targetTileIdx: 1, options: ['get', 'gets'], es: 'obteniendo' },
  { w: 'running', kind: 'real', pattern: 'ing', tiles: ['runn', 'ing'], targetTileIdx: 1, options: ['run', 'runs'], es: 'corriendo' },
  { w: 'stopping', kind: 'real', pattern: 'ing', tiles: ['stopp', 'ing'], targetTileIdx: 1, options: ['stop', 'stopped'], es: 'parando' },
  { w: 'hoping', kind: 'real', pattern: 'ing', tiles: ['hop', 'ing'], targetTileIdx: 1, options: ['hopping', 'hoped'], es: 'esperando' },
  { w: 'playing', kind: 'real', pattern: 'ing', tiles: ['play', 'ing'], targetTileIdx: 1, options: ['play', 'played'], es: 'jugando' },
  { w: 'sleeping', kind: 'real', pattern: 'ing', tiles: ['sleep', 'ing'], targetTileIdx: 1, options: ['sleep', 'sleeps'], es: 'durmiendo' },
  { w: 'thinking', kind: 'real', pattern: 'ing', tiles: ['think', 'ing'], targetTileIdx: 1, options: ['think', 'thinks'], es: 'pensando' },
  { w: 'standing', kind: 'real', pattern: 'ing', tiles: ['stand', 'ing'], targetTileIdx: 1, options: ['stand', 'stands'], es: 'de pie' },
  { w: 'saving', kind: 'real', pattern: 'ing', tiles: ['sav', 'ing'], targetTileIdx: 1, options: ['save', 'saved'], es: 'salvando o guardando' },
  { w: 'driving', kind: 'real', pattern: 'ing', tiles: ['driv', 'ing'], targetTileIdx: 1, options: ['drive', 'drives'], es: 'conduciendo' },
  { w: 'planning', kind: 'real', pattern: 'ing', tiles: ['plann', 'ing'], targetTileIdx: 1, options: ['planing', 'planned'], es: 'planeando', cognate: true },
  { w: 'marching', kind: 'real', pattern: 'ing', tiles: ['march', 'ing'], targetTileIdx: 1, options: ['march', 'marched'], es: 'marchando', cognate: true },
  { w: 'attacking', kind: 'real', pattern: 'ing', tiles: ['attack', 'ing'], targetTileIdx: 1, options: ['attack', 'attacked'], es: 'atacando', cognate: true },
  { w: 'jumping', kind: 'real', pattern: 'ing', tiles: ['jump', 'ing'], targetTileIdx: 1, options: ['jump', 'jumped'], es: 'saltando' },
  { w: 'expanding', kind: 'real', pattern: 'ing', tiles: ['expand', 'ing'], targetTileIdx: 1, options: ['expand', 'expanded'], es: 'expandiendo', cognate: true },
  { w: 'finishing', kind: 'real', pattern: 'ing', tiles: ['finish', 'ing'], targetTileIdx: 1, options: ['finish', 'finished'], es: 'terminando' },
  { w: 'connecting', kind: 'real', pattern: 'ing', tiles: ['connect', 'ing'], targetTileIdx: 1, options: ['connect', 'connected'], es: 'conectando', cognate: true },
  { w: 'exploding', kind: 'real', pattern: 'ing', tiles: ['explod', 'ing'], targetTileIdx: 1, options: ['explode', 'exploded'], es: 'explotando', cognate: true },
];

export const W7_L1_RUNES: WordEntry[] = [
  { w: 'zumps', kind: 'rune', pattern: 's_es', tiles: ['zump', 's'], targetTileIdx: 1, options: ['zamps', 'zump'], azureRef: 'zumps', noSpeak: true },
  { w: 'clugs', kind: 'rune', pattern: 's_es', tiles: ['clug', 's'], targetTileIdx: 1, options: ['clogs', 'clug'], azureRef: 'clugs', noSpeak: true },
  { w: 'plishes', kind: 'rune', pattern: 's_es', tiles: ['plish', 'es'], targetTileIdx: 1, options: ['plashes', 'plish'], azureRef: 'plishes', noSpeak: true },
  { w: 'flotches', kind: 'rune', pattern: 's_es', tiles: ['flotch', 'es'], targetTileIdx: 1, options: ['flatches', 'flotch'], azureRef: 'flotches', noSpeak: true },
  { w: 'vumped', kind: 'rune', pattern: 'ed', tiles: ['vump', 'ed'], targetTileIdx: 1, options: ['vemped', 'vumpid'], azureRef: 'vumped', noSpeak: true },
  { w: 'jeshed', kind: 'rune', pattern: 'ed', tiles: ['jesh', 'ed'], targetTileIdx: 1, options: ['jushed', 'jeshid'], azureRef: 'jeshed', noSpeak: true },
  { w: 'chibbed', kind: 'rune', pattern: 'ed', tiles: ['chibb', 'ed'], targetTileIdx: 1, options: ['chabbed', 'chib'], azureRef: 'chibbed', noSpeak: true },
  { w: 'spoited', kind: 'rune', pattern: 'ed', tiles: ['spoit', 'ed'], targetTileIdx: 1, options: ['spouted', 'spoit'], azureRef: 'spoited', noSpeak: true },
  { w: 'shogging', kind: 'rune', pattern: 'ing', tiles: ['shogg', 'ing'], targetTileIdx: 1, options: ['shugging', 'shog'], azureRef: 'shogging', noSpeak: true },
  { w: 'blapping', kind: 'rune', pattern: 'ing', tiles: ['blapp', 'ing'], targetTileIdx: 1, options: ['blopping', 'blap'], azureRef: 'blapping', noSpeak: true },
  { w: 'flimping', kind: 'rune', pattern: 'ing', tiles: ['flimp', 'ing'], targetTileIdx: 1, options: ['flumping', 'flimp'], azureRef: 'flimping', noSpeak: true },
  { w: 'zocking', kind: 'rune', pattern: 'ing', tiles: ['zock', 'ing'], targetTileIdx: 1, options: ['zacking', 'zock'], azureRef: 'zocking', noSpeak: true },
];

export const W7_L1_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Vault Gate',
    subtitle: 'World 7 · Level 1 Opening',
    beats: [
      {
        id: 'w7-l01-open-v1-1',
        image: '/src/assets/images/cutscene_w7_l1_opening_r1_1798656083928.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The vault gate has opened, and stone giants are marching out. Now words have endings: -s, -ed and -ing. Read the base word, then its ending, and hold the camp.',
        ],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Vault Gate Held',
    subtitle: 'World 7 · Level 1 Victory',
    beats: [
      {
        id: 'w7-l01-vic-v1-1',
        image: '/src/assets/images/cutscene_w7_l1_victory_r1_1798656089611.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The gate is held. The camp is safe.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Camp Fell',
    subtitle: 'World 7 · Level 1 Defeat',
    beats: [
      {
        id: 'w7-l01-def-v1-1',
        image: '/src/assets/images/cutscene_w7_defeat_r1_1798656428401.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the camp. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

// S-374 (Claude, Dec 22): Vault Gate waves. path 'both' sends a group down the west and the east road in turn. The first
// Vault Guardian comes alone at the end of Wave 1 on the west road, the first Tomb Swarm alone at the end of Wave 2 on the
// east road. Easy has its own list: about 0.6 of the counts, the first ones kept. Source:
// tools/power-plan/step9w7l1/waves_traced.json in the director's repo. Do not change without Claude.
export const W7_L1_WAVES: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'hoverbot', count: 7, gap: 1.1, path: 'both' },
      { type: 'jettrooper', count: 6, gap: 0.6, delay: 2.2, path: 'both' },
      { type: 'vaultguardian', count: 1, gap: 1.8, delay: 10.4, path: 0 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'stormmech', count: 3, gap: 1.4, path: 'both' },
      { type: 'gundrone', count: 6, gap: 0.7, delay: 2.2, path: 'both' },
      { type: 'vaultguardian', count: 2, gap: 1.8, delay: 4.4, path: 'both' },
      { type: 'tombswarm', count: 6, gap: 0.4, delay: 12.6, path: 1 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'tombswarm', count: 15, gap: 0.4, path: 'both' },
      { type: 'vaultguardian', count: 2, gap: 1.8, delay: 2.2, path: 'both' },
      { type: 'cloudray', count: 4, gap: 0.7, delay: 4.4, path: 'both' },
      { type: 'riotmech', count: 2, gap: 1.6, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'vaultguardian', count: 3, gap: 1.8, path: 'both' },
      { type: 'jettrooper', count: 8, gap: 0.6, delay: 2.2, path: 'both' },
      { type: 'tombswarm', count: 18, gap: 0.4, delay: 4.4, path: 'both' },
      { type: 'stormmech', count: 3, gap: 1.4, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'gundrone', count: 7, gap: 0.7, path: 'both' },
      { type: 'tombswarm', count: 22, gap: 0.4, delay: 2.2, path: 'both' },
      { type: 'vaultguardian', count: 3, gap: 1.8, delay: 4.4, path: 'both' },
      { type: 'riotmech', count: 3, gap: 1.6, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'cloudray', count: 7, gap: 0.7, path: 'both' },
      { type: 'vaultguardian', count: 4, gap: 1.8, delay: 2.2, path: 'both' },
      { type: 'tombswarm', count: 24, gap: 0.4, delay: 4.4, path: 'both' },
      { type: 'stormmech', count: 3, gap: 1.4, delay: 6.6, path: 'both' },
      { type: 'jettrooper', count: 8, gap: 0.6, delay: 8.8, path: 'both' },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'tombswarm', count: 29, gap: 0.4, path: 'both' },
      { type: 'vaultguardian', count: 6, gap: 1.8, delay: 2.2, path: 'both' },
      { type: 'gundrone', count: 8, gap: 0.7, delay: 4.4, path: 'both' },
      { type: 'riotmech', count: 3, gap: 1.6, delay: 6.6, path: 'both' },
      { type: 'cloudray', count: 6, gap: 0.7, delay: 8.8, path: 'both' },
      { type: 'jettrooper', count: 7, gap: 0.6, delay: 11, path: 'both' },
    ],
  },
];

export const W7_L1_WAVES_EASY: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'hoverbot', count: 4, gap: 1.1, path: 'both' },
      { type: 'jettrooper', count: 3, gap: 0.6, delay: 2.2, path: 'both' },
      { type: 'vaultguardian', count: 1, gap: 1.8, delay: 10.4, path: 0 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'stormmech', count: 2, gap: 1.4, path: 'both' },
      { type: 'gundrone', count: 3, gap: 0.7, delay: 2.2, path: 'both' },
      { type: 'vaultguardian', count: 1, gap: 1.8, delay: 4.4, path: 'both' },
      { type: 'tombswarm', count: 6, gap: 0.4, delay: 12.6, path: 1 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'tombswarm', count: 9, gap: 0.4, path: 'both' },
      { type: 'vaultguardian', count: 1, gap: 1.8, delay: 2.2, path: 'both' },
      { type: 'cloudray', count: 3, gap: 0.7, delay: 4.4, path: 'both' },
      { type: 'riotmech', count: 1, gap: 1.6, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'vaultguardian', count: 2, gap: 1.8, path: 'both' },
      { type: 'jettrooper', count: 5, gap: 0.6, delay: 2.2, path: 'both' },
      { type: 'tombswarm', count: 11, gap: 0.4, delay: 4.4, path: 'both' },
      { type: 'stormmech', count: 2, gap: 1.4, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'gundrone', count: 4, gap: 0.7, path: 'both' },
      { type: 'tombswarm', count: 13, gap: 0.4, delay: 2.2, path: 'both' },
      { type: 'vaultguardian', count: 2, gap: 1.8, delay: 4.4, path: 'both' },
      { type: 'riotmech', count: 2, gap: 1.6, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'cloudray', count: 4, gap: 0.7, path: 'both' },
      { type: 'vaultguardian', count: 3, gap: 1.8, delay: 2.2, path: 'both' },
      { type: 'tombswarm', count: 15, gap: 0.4, delay: 4.4, path: 'both' },
      { type: 'stormmech', count: 2, gap: 1.4, delay: 6.6, path: 'both' },
      { type: 'jettrooper', count: 5, gap: 0.6, delay: 8.8, path: 'both' },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'tombswarm', count: 17, gap: 0.4, path: 'both' },
      { type: 'vaultguardian', count: 3, gap: 1.8, delay: 2.2, path: 'both' },
      { type: 'gundrone', count: 5, gap: 0.7, delay: 4.4, path: 'both' },
      { type: 'riotmech', count: 2, gap: 1.6, delay: 6.6, path: 'both' },
      { type: 'cloudray', count: 3, gap: 0.7, delay: 8.8, path: 'both' },
      { type: 'jettrooper', count: 4, gap: 0.6, delay: 11, path: 'both' },
    ],
  },
];

export const W7_LEVEL1: LevelConfig = {
  ...W6_LEVEL4,
  id: 'w7-l1',
  worldId: 'w7',
  num: 1,
  worldName: 'World 7: The Sunken Vault',
  name: 'Vault Gate',
  headline: 'Hold Vault Gate',
  description:
    'An ancient gate has opened, and its road splits around a sunken floor. Hold the camp while you read words with endings.',
  wordsSummary: 'base words with endings: plan|s, box|es, jump|ed, hop|ing, plus runes',
  rewardSummary: 'Vault Gate held',
  nextLevelId: 'w7-l2', // S-382
  vowels: ['s_es', 'ed', 'ing'],
  runeRate: 0.15,
  realWords: W7_L1_REAL_WORDS,
  runes: W7_L1_RUNES,
  cutscenes: W7_L1_CUTSCENES,
  // S-374: the Vault Gate map, traced from the painting (Dec 22). One rift in the vault gate; the road splits at the fork,
  // goes round the flooded court on the west and the east, joins again south of it, and winds to the lighthouse (the Rift
  // Anchor). Creatures take the west road (pathUv) and the east road (extraPathsUv) in turn. The pools, the wall, the gate,
  // the lighthouse and the props are no-build. No bridges: a road trap may sit anywhere on the road. Do not change a point
  // without Claude.
  backdropImage: '/src/assets/images/map_w7_l1_vault_gate_1797957830090.jpg',
  pathUv: [
    [0.5007, 0.1317], [0.5005, 0.2237], [0.4816, 0.257], [0.4254, 0.257], [0.2954, 0.257], [0.2391, 0.257],
    [0.2204, 0.2904], [0.2204, 0.3904], [0.2204, 0.469], [0.2204, 0.569], [0.2391, 0.6023], [0.2954, 0.6023],
    [0.4254, 0.6023], [0.4816, 0.6023], [0.5004, 0.6356], [0.5004, 0.6898], [0.5191, 0.7231], [0.5754, 0.7231],
    [0.685, 0.7231], [0.7412, 0.7231], [0.76, 0.7565], [0.76, 0.8298], [0.7412, 0.8632], [0.685, 0.8632],
    [0.5007, 0.8632],
  ],
  extraPathsUv: [
    [
      [0.5007, 0.1317], [0.5005, 0.2237], [0.5191, 0.2571], [0.5754, 0.2574], [0.7054, 0.258], [0.7616, 0.2582],
      [0.7804, 0.2916], [0.7804, 0.3916], [0.7804, 0.4671], [0.7804, 0.5671], [0.7616, 0.6004], [0.7054, 0.6006],
      [0.5754, 0.6009], [0.5191, 0.601], [0.5004, 0.6344], [0.5004, 0.6898], [0.5191, 0.7231], [0.5754, 0.7231],
      [0.685, 0.7231], [0.7412, 0.7231], [0.76, 0.7565], [0.76, 0.8298], [0.7412, 0.8632], [0.685, 0.8632],
      [0.5007, 0.8632],
    ],
  ],
  riftUv: [0.5007, 0.1317],
  extraRiftsUv: [],
  campUv: [0.5007, 0.8632],
  wardenUv: [0.42, 0.9],
  riverUv: [],
  noBuildZones: [],
  noBuildPolys: [
    {
      label: "No tower can stand on the sunken floor",
      points: [
        [0.2629, 0.3478], [0.3, 0.3453], [0.3714, 0.3453], [0.4286, 0.3465], [0.5, 0.3478], [0.5643, 0.3453],
        [0.5964, 0.3478], [0.6464, 0.3402], [0.6714, 0.3427], [0.7, 0.3478], [0.7257, 0.3427], [0.73, 0.3836],
        [0.7329, 0.422], [0.73, 0.4604], [0.7357, 0.5013], [0.7343, 0.5153], [0.7071, 0.5153], [0.6914, 0.5332],
        [0.675, 0.5141], [0.6214, 0.5128], [0.55, 0.5128], [0.5271, 0.5345], [0.4929, 0.5422], [0.4679, 0.5371],
        [0.4543, 0.5166], [0.4214, 0.5141], [0.4, 0.5192], [0.3679, 0.5345], [0.3429, 0.5217], [0.3071, 0.5141],
        [0.2729, 0.5128], [0.2743, 0.4757], [0.2671, 0.4348], [0.2721, 0.4066], [0.2714, 0.3645],
      ],
    },
    {
      label: "No tower can stand on the sunken floor",
      points: [
        [0, 0.8005], [0.0429, 0.8107], [0.0929, 0.8031], [0.1786, 0.8031], [0.1871, 0.8184], [0.2143, 0.8184],
        [0.2157, 0.8005], [0.2464, 0.8005], [0.3143, 0.798], [0.3257, 0.8082], [0.3386, 0.8338], [0.3386, 0.8951],
        [0.3343, 0.9463], [0.3329, 1], [0, 1],
      ],
    },
    {
      label: "The gate wall",
      points: [
        [0, 0], [0.4229, 0], [0.4229, 0.1982], [0, 0.1982],
      ],
    },
    {
      label: "The gate wall",
      points: [
        [0.58, 0], [1, 0], [1, 0.1982], [0.58, 0.1982],
      ],
    },
    {
      label: "The vault gate",
      points: [
        [0.4229, 0], [0.58, 0], [0.58, 0.2199], [0.5536, 0.2199], [0.55, 0.2123], [0.53, 0.2123],
        [0.53, 0.1918], [0.4714, 0.1918], [0.4714, 0.2123], [0.45, 0.2136], [0.4464, 0.2199], [0.4229, 0.2199],
      ],
    },
  ],
  bridgePolys: [],
  waterPolys: [],
  separateRoads: false,
  minWaves: 7,
  startCrystals: 760,
  defenders: [...W6_LEVEL5.defenders, 'chrono'],
  // World 7 opens Drone Swarm (S-144 reward rule). Both Chrono Tower specialties open with the tower (W7-L1 brief).
  lockedSpecs: {},
  waves: W7_L1_WAVES,
  wavesByDifficulty: { easy: W7_L1_WAVES_EASY },
  // S-374: health from the smart plans on the traced map (Dec 22; Expert judged with a 95% reader). Full trap power.
  // S-380: Expert is Mr. Scott's own dials (Dec 22): 120% health (0.32 to 0.384) and 110% creatures.
  // Do not change without Claude.
  countScale: { expert: 1.1 },
  balance: { easy: 0.2, normal: 0.3, hard: 0.36, expert: 0.384 },
  enemiesSummary: 'Vault Guardians of stone and the Tomb Swarm, with World 6 machines',
  trapPower: undefined,
};

// ---------------------------------------------------------------------------
// S-382 (Claude, Dec 23): World 7 · Level 2, Rune Hall. Endings that build longer words: -er and -est, -ly, -ful and -less,
// -ness and -ment (S-381). The tiles are the base and the ending (dark | ness, bigg | er, happi | ness); the sounds come from
// src/data/endingWords.ts. Runes are tap only (noSpeak). Rows written by tools/studio-tests/w7l2_list.py in the director's
// repo: do not add, drop or change a row without Claude. Until the World batch it borrows Vault Gate's map, towers, waves
// and health (stand-in).
// ---------------------------------------------------------------------------
export const W7_L2_REAL_WORDS: WordEntry[] = [
  { w: 'faster', kind: 'real', pattern: 'er_est', tiles: ['fast', 'er'], targetTileIdx: 1, options: ['fastest', 'fast'], es: 'más rápido' },
  { w: 'strongest', kind: 'real', pattern: 'er_est', tiles: ['strong', 'est'], targetTileIdx: 1, options: ['stronger', 'strong'], es: 'el más fuerte' },
  { w: 'harder', kind: 'real', pattern: 'er_est', tiles: ['hard', 'er'], targetTileIdx: 1, options: ['hardest', 'hard'], es: 'más duro o más difícil' },
  { w: 'bigger', kind: 'real', pattern: 'er_est', tiles: ['bigg', 'er'], targetTileIdx: 1, options: ['biggest', 'big'], es: 'más grande' },
  { w: 'biggest', kind: 'real', pattern: 'er_est', tiles: ['bigg', 'est'], targetTileIdx: 1, options: ['bigger', 'big'], es: 'el más grande' },
  { w: 'deeper', kind: 'real', pattern: 'er_est', tiles: ['deep', 'er'], targetTileIdx: 1, options: ['deepest', 'deep'], es: 'más profundo' },
  { w: 'longest', kind: 'real', pattern: 'er_est', tiles: ['long', 'est'], targetTileIdx: 1, options: ['longer', 'long'], es: 'el más largo' },
  { w: 'safer', kind: 'real', pattern: 'er_est', tiles: ['saf', 'er'], targetTileIdx: 1, options: ['safest', 'safe'], es: 'más seguro' },
  { w: 'darker', kind: 'real', pattern: 'er_est', tiles: ['dark', 'er'], targetTileIdx: 1, options: ['darkest', 'dark'], es: 'más oscuro' },
  { w: 'happier', kind: 'real', pattern: 'er_est', tiles: ['happi', 'er'], targetTileIdx: 1, options: ['happiest', 'happy'], es: 'más feliz' },
  { w: 'easiest', kind: 'real', pattern: 'er_est', tiles: ['easi', 'est'], targetTileIdx: 1, options: ['easier', 'easy'], es: 'el más fácil' },
  { w: 'teacher', kind: 'real', pattern: 'er_est', tiles: ['teach', 'er'], targetTileIdx: 1, options: ['teaching', 'teach'], es: 'maestro o maestra' },
  { w: 'leader', kind: 'real', pattern: 'er_est', tiles: ['lead', 'er'], targetTileIdx: 1, options: ['leading', 'lead'], es: 'líder', cognate: true },
  { w: 'defender', kind: 'real', pattern: 'er_est', tiles: ['defend', 'er'], targetTileIdx: 1, options: ['defended', 'defend'], es: 'defensor', cognate: true },
  { w: 'explorer', kind: 'real', pattern: 'er_est', tiles: ['explor', 'er'], targetTileIdx: 1, options: ['exploring', 'explore'], es: 'explorador', cognate: true },
  { w: 'invader', kind: 'real', pattern: 'er_est', tiles: ['invad', 'er'], targetTileIdx: 1, options: ['invaded', 'invade'], es: 'invasor', cognate: true },
  { w: 'quickly', kind: 'real', pattern: 'ly', tiles: ['quick', 'ly'], targetTileIdx: 1, options: ['quicker', 'quick'], es: 'rápidamente' },
  { w: 'clearly', kind: 'real', pattern: 'ly', tiles: ['clear', 'ly'], targetTileIdx: 1, options: ['clearest', 'clear'], es: 'claramente', cognate: true },
  { w: 'nearly', kind: 'real', pattern: 'ly', tiles: ['near', 'ly'], targetTileIdx: 1, options: ['nearest', 'near'], es: 'casi' },
  { w: 'sadly', kind: 'real', pattern: 'ly', tiles: ['sad', 'ly'], targetTileIdx: 1, options: ['sadder', 'sad'], es: 'tristemente' },
  { w: 'deeply', kind: 'real', pattern: 'ly', tiles: ['deep', 'ly'], targetTileIdx: 1, options: ['deepest', 'deep'], es: 'profundamente' },
  { w: 'safely', kind: 'real', pattern: 'ly', tiles: ['safe', 'ly'], targetTileIdx: 1, options: ['safest', 'safe'], es: 'de forma segura' },
  { w: 'happily', kind: 'real', pattern: 'ly', tiles: ['happi', 'ly'], targetTileIdx: 1, options: ['happiest', 'happy'], es: 'felizmente' },
  { w: 'easily', kind: 'real', pattern: 'ly', tiles: ['easi', 'ly'], targetTileIdx: 1, options: ['easier', 'easy'], es: 'fácilmente' },
  { w: 'slowly', kind: 'real', pattern: 'ly', tiles: ['slow', 'ly'], targetTileIdx: 1, options: ['slower', 'slow'], es: 'lentamente' },
  { w: 'lately', kind: 'real', pattern: 'ly', tiles: ['late', 'ly'], targetTileIdx: 1, options: ['later', 'late'], es: 'últimamente' },
  { w: 'suddenly', kind: 'real', pattern: 'ly', tiles: ['sudden', 'ly'], targetTileIdx: 1, options: ['suddenness', 'sudden'], es: 'de repente' },
  { w: 'completely', kind: 'real', pattern: 'ly', tiles: ['complete', 'ly'], targetTileIdx: 1, options: ['completed', 'complete'], es: 'completamente', cognate: true },
  { w: 'exactly', kind: 'real', pattern: 'ly', tiles: ['exact', 'ly'], targetTileIdx: 1, options: ['exactness', 'exact'], es: 'exactamente', cognate: true },
  { w: 'directly', kind: 'real', pattern: 'ly', tiles: ['direct', 'ly'], targetTileIdx: 1, options: ['directed', 'direct'], es: 'directamente', cognate: true },
  { w: 'instantly', kind: 'real', pattern: 'ly', tiles: ['instant', 'ly'], targetTileIdx: 1, options: ['instants', 'instant'], es: 'al instante', cognate: true },
  { w: 'perfectly', kind: 'real', pattern: 'ly', tiles: ['perfect', 'ly'], targetTileIdx: 1, options: ['perfected', 'perfect'], es: 'perfectamente', cognate: true },
  { w: 'careful', kind: 'real', pattern: 'ful_less', tiles: ['care', 'ful'], targetTileIdx: 1, options: ['careless', 'care'], es: 'cuidadoso' },
  { w: 'helpful', kind: 'real', pattern: 'ful_less', tiles: ['help', 'ful'], targetTileIdx: 1, options: ['helpless', 'help'], es: 'servicial o útil' },
  { w: 'hopeful', kind: 'real', pattern: 'ful_less', tiles: ['hope', 'ful'], targetTileIdx: 1, options: ['hopeless', 'hope'], es: 'esperanzado' },
  { w: 'useful', kind: 'real', pattern: 'ful_less', tiles: ['use', 'ful'], targetTileIdx: 1, options: ['useless', 'use'], es: 'útil', cognate: true },
  { w: 'thankful', kind: 'real', pattern: 'ful_less', tiles: ['thank', 'ful'], targetTileIdx: 1, options: ['thankless', 'thank'], es: 'agradecido' },
  { w: 'painful', kind: 'real', pattern: 'ful_less', tiles: ['pain', 'ful'], targetTileIdx: 1, options: ['painless', 'pain'], es: 'doloroso' },
  { w: 'endless', kind: 'real', pattern: 'ful_less', tiles: ['end', 'less'], targetTileIdx: 1, options: ['ending', 'end'], es: 'sin fin' },
  { w: 'helpless', kind: 'real', pattern: 'ful_less', tiles: ['help', 'less'], targetTileIdx: 1, options: ['helpful', 'help'], es: 'indefenso' },
  { w: 'careless', kind: 'real', pattern: 'ful_less', tiles: ['care', 'less'], targetTileIdx: 1, options: ['careful', 'care'], es: 'descuidado' },
  { w: 'fearless', kind: 'real', pattern: 'ful_less', tiles: ['fear', 'less'], targetTileIdx: 1, options: ['fearful', 'fear'], es: 'sin miedo' },
  { w: 'harmless', kind: 'real', pattern: 'ful_less', tiles: ['harm', 'less'], targetTileIdx: 1, options: ['harmful', 'harm'], es: 'inofensivo' },
  { w: 'powerful', kind: 'real', pattern: 'ful_less', tiles: ['power', 'ful'], targetTileIdx: 1, options: ['powerless', 'power'], es: 'poderoso' },
  { w: 'respectful', kind: 'real', pattern: 'ful_less', tiles: ['respect', 'ful'], targetTileIdx: 1, options: ['respected', 'respect'], es: 'respetuoso', cognate: true },
  { w: 'successful', kind: 'real', pattern: 'ful_less', tiles: ['success', 'ful'], targetTileIdx: 1, options: ['successes', 'success'], es: 'exitoso' },
  { w: 'powerless', kind: 'real', pattern: 'ful_less', tiles: ['power', 'less'], targetTileIdx: 1, options: ['powerful', 'power'], es: 'sin poder' },
  { w: 'regardless', kind: 'real', pattern: 'ful_less', tiles: ['regard', 'less'], targetTileIdx: 1, options: ['regarded', 'regard'], es: 'a pesar de todo' },
  { w: 'darkness', kind: 'real', pattern: 'ness_ment', tiles: ['dark', 'ness'], targetTileIdx: 1, options: ['darkest', 'dark'], es: 'oscuridad' },
  { w: 'kindness', kind: 'real', pattern: 'ness_ment', tiles: ['kind', 'ness'], targetTileIdx: 1, options: ['kindest', 'kind'], es: 'amabilidad' },
  { w: 'sickness', kind: 'real', pattern: 'ness_ment', tiles: ['sick', 'ness'], targetTileIdx: 1, options: ['sicker', 'sick'], es: 'enfermedad' },
  { w: 'weakness', kind: 'real', pattern: 'ness_ment', tiles: ['weak', 'ness'], targetTileIdx: 1, options: ['weaker', 'weak'], es: 'debilidad' },
  { w: 'sadness', kind: 'real', pattern: 'ness_ment', tiles: ['sad', 'ness'], targetTileIdx: 1, options: ['sadly', 'sad'], es: 'tristeza' },
  { w: 'happiness', kind: 'real', pattern: 'ness_ment', tiles: ['happi', 'ness'], targetTileIdx: 1, options: ['happily', 'happy'], es: 'felicidad' },
  { w: 'payment', kind: 'real', pattern: 'ness_ment', tiles: ['pay', 'ment'], targetTileIdx: 1, options: ['paying', 'pay'], es: 'pago' },
  { w: 'shipment', kind: 'real', pattern: 'ness_ment', tiles: ['ship', 'ment'], targetTileIdx: 1, options: ['shipping', 'ship'], es: 'envío' },
  { w: 'statement', kind: 'real', pattern: 'ness_ment', tiles: ['state', 'ment'], targetTileIdx: 1, options: ['stated', 'state'], es: 'declaración' },
  { w: 'treatment', kind: 'real', pattern: 'ness_ment', tiles: ['treat', 'ment'], targetTileIdx: 1, options: ['treated', 'treat'], es: 'tratamiento', cognate: true },
  { w: 'agreement', kind: 'real', pattern: 'ness_ment', tiles: ['agree', 'ment'], targetTileIdx: 1, options: ['agreed', 'agree'], es: 'acuerdo' },
  { w: 'punishment', kind: 'real', pattern: 'ness_ment', tiles: ['punish', 'ment'], targetTileIdx: 1, options: ['punished', 'punish'], es: 'castigo' },
  { w: 'settlement', kind: 'real', pattern: 'ness_ment', tiles: ['settle', 'ment'], targetTileIdx: 1, options: ['settled', 'settle'], es: 'asentamiento o acuerdo' },
  { w: 'amendment', kind: 'real', pattern: 'ness_ment', tiles: ['amend', 'ment'], targetTileIdx: 1, options: ['amended', 'amend'], es: 'enmienda' },
  { w: 'development', kind: 'real', pattern: 'ness_ment', tiles: ['develop', 'ment'], targetTileIdx: 1, options: ['developed', 'develop'], es: 'desarrollo' },
  { w: 'emptiness', kind: 'real', pattern: 'ness_ment', tiles: ['empti', 'ness'], targetTileIdx: 1, options: ['emptier', 'empty'], es: 'vacío' },
];

export const W7_L2_RUNES: WordEntry[] = [
  { w: 'zumpest', kind: 'rune', pattern: 'er_est', tiles: ['zump', 'est'], targetTileIdx: 1, options: ['zampest', 'zump'], azureRef: 'zumpest', noSpeak: true },
  { w: 'flimper', kind: 'rune', pattern: 'er_est', tiles: ['flimp', 'er'], targetTileIdx: 1, options: ['flumper', 'flimp'], azureRef: 'flimper', noSpeak: true },
  { w: 'cluggest', kind: 'rune', pattern: 'er_est', tiles: ['clugg', 'est'], targetTileIdx: 1, options: ['cliggest', 'clug'], azureRef: 'cluggest', noSpeak: true },
  { w: 'shogly', kind: 'rune', pattern: 'ly', tiles: ['shog', 'ly'], targetTileIdx: 1, options: ['shugly', 'shog'], azureRef: 'shogly', noSpeak: true },
  { w: 'zockly', kind: 'rune', pattern: 'ly', tiles: ['zock', 'ly'], targetTileIdx: 1, options: ['zocking', 'zock'], azureRef: 'zockly', noSpeak: true },
  { w: 'craimly', kind: 'rune', pattern: 'ly', tiles: ['craim', 'ly'], targetTileIdx: 1, options: ['croamly', 'craim'], azureRef: 'craimly', noSpeak: true },
  { w: 'vumpful', kind: 'rune', pattern: 'ful_less', tiles: ['vump', 'ful'], targetTileIdx: 1, options: ['vempful', 'vump'], azureRef: 'vumpful', noSpeak: true },
  { w: 'snoadless', kind: 'rune', pattern: 'ful_less', tiles: ['snoad', 'less'], targetTileIdx: 1, options: ['snaidless', 'snoad'], azureRef: 'snoadless', noSpeak: true },
  { w: 'blapful', kind: 'rune', pattern: 'ful_less', tiles: ['blap', 'ful'], targetTileIdx: 1, options: ['blipful', 'blap'], azureRef: 'blapful', noSpeak: true },
  { w: 'chibness', kind: 'rune', pattern: 'ness_ment', tiles: ['chib', 'ness'], targetTileIdx: 1, options: ['chabness', 'chib'], azureRef: 'chibness', noSpeak: true },
  { w: 'ploonment', kind: 'rune', pattern: 'ness_ment', tiles: ['ploon', 'ment'], targetTileIdx: 1, options: ['plainment', 'ploon'], azureRef: 'ploonment', noSpeak: true },
  { w: 'spoitment', kind: 'rune', pattern: 'ness_ment', tiles: ['spoit', 'ment'], targetTileIdx: 1, options: ['spoutment', 'spoit'], azureRef: 'spoitment', noSpeak: true },
];

export const W7_L2_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Rune Hall',
    subtitle: 'World 7 · Level 2 Opening',
    beats: [
      {
        id: 'w7-l02-open-v1-1',
        image: '/src/assets/images/cutscene_w7_l2_opening_r1_1798656132619.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Deep in the vault, two old doors stand open, and rune golems are marching in. Now endings build longer words: -er, -est, -ly, -ful, -less, -ness and -ment. Read the base word, then its ending, and hold the camp.',
        ],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Rune Hall Held',
    subtitle: 'World 7 · Level 2 Victory',
    beats: [
      {
        id: 'w7-l02-vic-v1-1',
        image: '/src/assets/images/cutscene_w7_l2_victory_r1_1798656096314.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The runes are dark, and both doors are shut. The camp is safe.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Camp Fell',
    subtitle: 'World 7 · Level 2 Defeat',
    beats: [
      {
        id: 'w7-l02-def-v1-1',
        image: '/src/assets/images/cutscene_w7_defeat_r1_1798656428401.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the camp. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

// S-387 (Claude, Dec 23): Rune Hall waves. path 0 is the west door, path 1 the north door, 'both' sends a group in through
// the two doors in turn. The first Rune Golem comes alone at the end of Wave 1 from the west, the first Glyph Wisps alone
// at the end of Wave 2 from the north. Easy has its own list: about 0.6 of the counts, the first ones kept. Source:
// tools/power-plan/step9w7l2/waves_traced.json in the director's repo. Do not change without Claude.
export const W7_L2_WAVES: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'hoverbot', count: 4, gap: 1.1, path: 'both' },
      { type: 'jettrooper', count: 8, gap: 0.6, delay: 2.2, path: 'both' },
      { type: 'runegolem', count: 1, gap: 2, delay: 10.4, path: 0 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'tombswarm', count: 8, gap: 0.4, path: 'both' },
      { type: 'vaultguardian', count: 2, gap: 1.8, delay: 2.2, path: 'both' },
      { type: 'gundrone', count: 8, gap: 0.7, delay: 4.4, path: 'both' },
      { type: 'glyphwisp', count: 5, gap: 0.5, delay: 12.6, path: 1 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'runegolem', count: 2, gap: 2, path: 'both' },
      { type: 'glyphwisp', count: 5, gap: 0.5, delay: 2.2, path: 'both' },
      { type: 'stormmech', count: 3, gap: 1.4, delay: 4.4, path: 'both' },
      { type: 'jettrooper', count: 9, gap: 0.6, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'vaultguardian', count: 2, gap: 1.8, path: 'both' },
      { type: 'tombswarm', count: 10, gap: 0.4, delay: 2.2, path: 'both' },
      { type: 'runegolem', count: 3, gap: 2, delay: 4.4, path: 'both' },
      { type: 'gundrone', count: 11, gap: 0.7, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'glyphwisp', count: 8, gap: 0.5, path: 'both' },
      { type: 'stormmech', count: 3, gap: 1.4, delay: 2.2, path: 'both' },
      { type: 'runegolem', count: 3, gap: 2, delay: 4.4, path: 'both' },
      { type: 'gundrone', count: 11, gap: 0.7, delay: 6.6, path: 'both' },
      { type: 'hoverbot', count: 3, gap: 1.1, delay: 8.8, path: 'both' },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'runegolem', count: 3, gap: 2, path: 'both' },
      { type: 'tombswarm', count: 12, gap: 0.4, delay: 2.2, path: 'both' },
      { type: 'glyphwisp', count: 8, gap: 0.5, delay: 4.4, path: 'both' },
      { type: 'gundrone', count: 20, gap: 0.7, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'jettrooper', count: 12, gap: 0.6, path: 'both' },
      { type: 'runegolem', count: 5, gap: 2, delay: 2.2, path: 'both' },
      { type: 'glyphwisp', count: 8, gap: 0.5, delay: 4.4, path: 'both' },
      { type: 'stormmech', count: 4, gap: 1.4, delay: 6.6, path: 'both' },
      { type: 'gundrone', count: 10, gap: 0.7, delay: 8.8, path: 'both' },
      { type: 'vaultguardian', count: 3, gap: 1.8, delay: 11, path: 'both' },
      { type: 'tombswarm', count: 12, gap: 0.4, delay: 13.2, path: 'both' },
    ],
  },
];

export const W7_L2_WAVES_EASY: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'hoverbot', count: 3, gap: 1.1, path: 'both' },
      { type: 'jettrooper', count: 5, gap: 0.6, delay: 2.2, path: 'both' },
      { type: 'runegolem', count: 1, gap: 2, delay: 10.4, path: 0 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'tombswarm', count: 5, gap: 0.4, path: 'both' },
      { type: 'vaultguardian', count: 1, gap: 1.8, delay: 2.2, path: 'both' },
      { type: 'gundrone', count: 5, gap: 0.7, delay: 4.4, path: 'both' },
      { type: 'glyphwisp', count: 5, gap: 0.5, delay: 12.6, path: 1 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'runegolem', count: 1, gap: 2, path: 'both' },
      { type: 'glyphwisp', count: 3, gap: 0.5, delay: 2.2, path: 'both' },
      { type: 'stormmech', count: 2, gap: 1.4, delay: 4.4, path: 'both' },
      { type: 'jettrooper', count: 6, gap: 0.6, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'vaultguardian', count: 1, gap: 1.8, path: 'both' },
      { type: 'tombswarm', count: 6, gap: 0.4, delay: 2.2, path: 'both' },
      { type: 'runegolem', count: 2, gap: 2, delay: 4.4, path: 'both' },
      { type: 'gundrone', count: 7, gap: 0.7, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'glyphwisp', count: 5, gap: 0.5, path: 'both' },
      { type: 'stormmech', count: 2, gap: 1.4, delay: 2.2, path: 'both' },
      { type: 'runegolem', count: 2, gap: 2, delay: 4.4, path: 'both' },
      { type: 'gundrone', count: 7, gap: 0.7, delay: 6.6, path: 'both' },
      { type: 'hoverbot', count: 2, gap: 1.1, delay: 8.8, path: 'both' },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'runegolem', count: 2, gap: 2, path: 'both' },
      { type: 'tombswarm', count: 7, gap: 0.4, delay: 2.2, path: 'both' },
      { type: 'glyphwisp', count: 5, gap: 0.5, delay: 4.4, path: 'both' },
      { type: 'gundrone', count: 12, gap: 0.7, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'jettrooper', count: 7, gap: 0.6, path: 'both' },
      { type: 'runegolem', count: 3, gap: 2, delay: 2.2, path: 'both' },
      { type: 'glyphwisp', count: 5, gap: 0.5, delay: 4.4, path: 'both' },
      { type: 'stormmech', count: 3, gap: 1.4, delay: 6.6, path: 'both' },
      { type: 'gundrone', count: 6, gap: 0.7, delay: 8.8, path: 'both' },
      { type: 'vaultguardian', count: 2, gap: 1.8, delay: 11, path: 'both' },
      { type: 'tombswarm', count: 7, gap: 0.4, delay: 13.2, path: 'both' },
    ],
  },
];

export const W7_LEVEL2: LevelConfig = {
  ...W7_LEVEL1,
  id: 'w7-l2',
  num: 2,
  name: 'Rune Hall',
  headline: 'Hold Rune Hall',
  description:
    'Two doors stand open in a hall of carved rune stones, and their roads cross. Hold the camp while you read longer words, built from a base and an ending.',
  wordsSummary: 'base words with endings: fast|er, quick|ly, care|less, dark|ness, plus runes',
  rewardSummary: 'Rune Hall held',
  nextLevelId: 'w7-l3', // S-396
  vowels: ['er_est', 'ly', 'ful_less', 'ness_ment'],
  runeRate: 0.15,
  realWords: W7_L2_REAL_WORDS,
  runes: W7_L2_RUNES,
  cutscenes: W7_L2_CUTSCENES,
  // S-387: the Rune Hall map, traced from the painting (Dec 22). Two rifts: the west door (riftUv) and the north door
  // (extraRiftsUv). The west road (pathUv) and the north road (extraPathsUv) cross once near the north door, go their own
  // ways, join, and run one last road to the lighthouse (the Rift Anchor). The sunken floor, the seven rune stones, the
  // wall, both doors, the torches, the crates and the lighthouse are no-build. No bridges. A road
  // trap just beside the crossing, on the west road, works on both roads (its dead center counts as too close to the north
  // rift). Do not change a point without Claude.
  backdropImage: '/src/assets/images/map_w7_l2_rune_hall_1797982119678.jpg',
  pathUv: [
    [0.03, 0.3414], [0.1812, 0.3414], [0.2, 0.3171], [0.2, 0.2846], [0.2188, 0.2602], [0.275, 0.2602],
    [0.5046, 0.2602], [0.5609, 0.2602], [0.5796, 0.2936], [0.5796, 0.4078], [0.5984, 0.4412], [0.7212, 0.4412],
    [0.74, 0.4745], [0.74, 0.5658], [0.7212, 0.5991], [0.5984, 0.5991], [0.5796, 0.6324], [0.5796, 0.7084],
    [0.5984, 0.7417], [0.6546, 0.7417], [0.7046, 0.7417], [0.7609, 0.7417], [0.7796, 0.775], [0.7796, 0.8477],
    [0.7609, 0.8811], [0.6021, 0.8811],
  ],
  extraPathsUv: [
    [
      [0.42, 0.0793], [0.42, 0.2861], [0.42, 0.3861], [0.4012, 0.4194], [0.278, 0.4194], [0.2593, 0.4528],
      [0.2593, 0.5658], [0.278, 0.5991], [0.3343, 0.5991], [0.5046, 0.5991], [0.5609, 0.5991], [0.5796, 0.6324],
      [0.5796, 0.7084], [0.5984, 0.7417], [0.6546, 0.7417], [0.7046, 0.7417], [0.7609, 0.7417], [0.7796, 0.775],
      [0.7796, 0.8477], [0.7609, 0.8811], [0.6021, 0.8811],
    ],
  ],
  riftUv: [0.03, 0.3414],
  extraRiftsUv: [[0.42, 0.0793]],
  campUv: [0.6021, 0.8811],
  wardenUv: [0.52, 0.93],
  noBuildPolys: [
    {
      label: "No tower can stand on the sunken floor",
      points: [
        [0, 0.798], [0.0393, 0.7992], [0.0929, 0.7954], [0.1214, 0.7903], [0.1271, 0.7711], [0.1429, 0.7545],
        [0.1586, 0.757], [0.1771, 0.7366], [0.1871, 0.7468], [0.2179, 0.7187], [0.2236, 0.688], [0.2429, 0.6739],
        [0.2486, 0.6957], [0.2557, 0.711], [0.275, 0.6905], [0.2893, 0.679], [0.2986, 0.6957], [0.3057, 0.7212],
        [0.3157, 0.734], [0.3357, 0.7315], [0.3429, 0.7238], [0.35, 0.7366], [0.3714, 0.7455], [0.3793, 0.7442],
        [0.375, 0.7673], [0.37, 0.7928], [0.3771, 0.8184], [0.3714, 0.8389], [0.3671, 0.867], [0.3629, 0.9105],
        [0.355, 0.9207], [0.3536, 1], [0, 1],
      ],
    },
    {
      label: "No tower can stand on a rune stone",
      points: [
        [0.0771, 0.1049], [0.1243, 0.1049], [0.1243, 0.2148], [0.0771, 0.2148],
      ],
    },
    {
      label: "No tower can stand on a rune stone",
      points: [
        [0.6779, 0.0972], [0.7229, 0.0972], [0.7229, 0.2059], [0.6779, 0.2059],
      ],
    },
    {
      label: "No tower can stand on a rune stone",
      points: [
        [0.8786, 0.2379], [0.9236, 0.2379], [0.9236, 0.3453], [0.8786, 0.3453],
      ],
    },
    {
      label: "No tower can stand on a rune stone",
      points: [
        [0.8779, 0.5767], [0.9236, 0.5767], [0.9236, 0.6841], [0.8779, 0.6841],
      ],
    },
    {
      label: "No tower can stand on a rune stone",
      points: [
        [0.0971, 0.5153], [0.1429, 0.5153], [0.1429, 0.624], [0.0971, 0.624],
      ],
    },
    {
      label: "No tower can stand on a rune stone",
      points: [
        [0.3179, 0.4463], [0.3629, 0.4463], [0.3629, 0.555], [0.3179, 0.555],
      ],
    },
    {
      label: "No tower can stand on a rune stone",
      points: [
        [0.6379, 0.4552], [0.6829, 0.4552], [0.6829, 0.5639], [0.6379, 0.5639],
      ],
    },
    {
      label: "The north wall",
      points: [
        [0, 0], [0.3479, 0], [0.3479, 0.0844], [0, 0.0844],
      ],
    },
    {
      label: "The north wall",
      points: [
        [0.4914, 0], [1, 0], [1, 0.0844], [0.4914, 0.0844],
      ],
    },
    {
      label: "The north door",
      points: [
        [0.3479, 0], [0.4914, 0], [0.4914, 0.1535], [0.3479, 0.1535],
      ],
    },
    {
      label: "The west door",
      points: [
        [0, 0.2468], [0.0357, 0.2481], [0.0457, 0.2685], [0.0536, 0.3734], [0.0457, 0.4118], [0.0357, 0.4118],
        [0.0286, 0.5064], [0.0271, 0.5627], [0, 0.5627],
      ],
    },
  ],
  startCrystals: 760,
  defenders: [...W7_LEVEL1.defenders, 'arclance'],
  // The Arc Lance's first specialty, Arc Spear, opens in World 8 (S-144 reward rule).
  lockedSpecs: { arclance: 'a' },
  waves: W7_L2_WAVES,
  wavesByDifficulty: { easy: W7_L2_WAVES_EASY },
  // S-387: health from the smart plans on the traced map (Dec 22; Expert judged with a 95% reader), and 10% more creatures
  // on Expert as at Vault Gate (Mr. Scott's rule for World 7). Full trap power. Do not change without Claude.
  balance: { easy: 0.22, normal: 0.26, hard: 0.3, expert: 0.4 },
  countScale: { expert: 1.1 },
  enemiesSummary: 'Rune Golems and hidden Glyph Wisps',
};

// ---------------------------------------------------------------------------
// S-396 (Claude, Dec 23): World 7 · Level 3, Gilded Crypt. Prefixes: un-, re-, pre-, dis- and mis- (S-395). The first tile is
// the prefix; the base is one tile (un | lock) or its beats (un | ex | pect | ed). The sounds come from src/data/prefixWords.ts.
// Runes are tap only (noSpeak). Rows written by tools/studio-tests/w7l3_list.py in the director's repo: do not add, drop or
// change a row without Claude. Until the World batch it borrows Rune Hall's map, towers, waves and health (stand-in).
// ---------------------------------------------------------------------------
export const W7_L3_REAL_WORDS: WordEntry[] = [
  { w: 'unlock', kind: 'real', pattern: 'un', tiles: ['un', 'lock'], targetTileIdx: 1, options: ['lock', 'unpack'], es: 'abrir con llave' },
  { w: 'unfair', kind: 'real', pattern: 'un', tiles: ['un', 'fair'], targetTileIdx: 1, options: ['fair', 'unfold'], es: 'injusto' },
  { w: 'unsafe', kind: 'real', pattern: 'un', tiles: ['un', 'safe'], targetTileIdx: 1, options: ['safe', 'unseen'], es: 'peligroso' },
  { w: 'unclear', kind: 'real', pattern: 'un', tiles: ['un', 'clear'], targetTileIdx: 1, options: ['clear', 'uncommon'], es: 'confuso o poco claro' },
  { w: 'unseen', kind: 'real', pattern: 'un', tiles: ['un', 'seen'], targetTileIdx: 1, options: ['seen', 'unsafe'], es: 'sin ser visto' },
  { w: 'unpack', kind: 'real', pattern: 'un', tiles: ['un', 'pack'], targetTileIdx: 1, options: ['repack', 'unlock'], es: 'desempacar' },
  { w: 'unfold', kind: 'real', pattern: 'un', tiles: ['un', 'fold'], targetTileIdx: 1, options: ['fold', 'unfair'], es: 'desdoblar' },
  { w: 'unhappy', kind: 'real', pattern: 'un', tiles: ['un', 'hap', 'py'], targetTileIdx: 1, options: ['happy', 'uneven'], es: 'infeliz' },
  { w: 'uncommon', kind: 'real', pattern: 'un', tiles: ['un', 'com', 'mon'], targetTileIdx: 1, options: ['common', 'unclear'], es: 'poco común' },
  { w: 'unexpected', kind: 'real', pattern: 'un', tiles: ['un', 'ex', 'pect', 'ed'], targetTileIdx: 1, options: ['expected', 'unprotected'], es: 'inesperado' },
  { w: 'unfinished', kind: 'real', pattern: 'un', tiles: ['un', 'fin', 'ish', 'ed'], targetTileIdx: 1, options: ['finished', 'unlimited'], es: 'sin terminar' },
  { w: 'unprotected', kind: 'real', pattern: 'un', tiles: ['un', 'pro', 'tect', 'ed'], targetTileIdx: 1, options: ['protected', 'unexpected'], es: 'sin protección' },
  { w: 'unlimited', kind: 'real', pattern: 'un', tiles: ['un', 'lim', 'it', 'ed'], targetTileIdx: 1, options: ['limited', 'unfinished'], es: 'ilimitado' },
  { w: 'unstable', kind: 'real', pattern: 'un', tiles: ['un', 'sta', 'ble'], targetTileIdx: 1, options: ['stable', 'unbroken'], es: 'inestable', cognate: true },
  { w: 'unbroken', kind: 'real', pattern: 'un', tiles: ['un', 'bro', 'ken'], targetTileIdx: 1, options: ['broken', 'unstable'], es: 'intacto o sin interrupción' },
  { w: 'uneven', kind: 'real', pattern: 'un', tiles: ['un', 'e', 'ven'], targetTileIdx: 1, options: ['even', 'unhappy'], es: 'desigual' },
  { w: 'restart', kind: 'real', pattern: 're', tiles: ['re', 'start'], targetTileIdx: 1, options: ['start', 'restore'], es: 'empezar de nuevo' },
  { w: 'refill', kind: 'real', pattern: 're', tiles: ['re', 'fill'], targetTileIdx: 1, options: ['fill', 'replay'], es: 'volver a llenar' },
  { w: 'rewrite', kind: 'real', pattern: 're', tiles: ['re', 'write'], targetTileIdx: 1, options: ['write', 'reuse'], es: 'volver a escribir' },
  { w: 'replay', kind: 'real', pattern: 're', tiles: ['re', 'play'], targetTileIdx: 1, options: ['play', 'replace'], es: 'volver a jugar o ver' },
  { w: 'reuse', kind: 'real', pattern: 're', tiles: ['re', 'use'], targetTileIdx: 1, options: ['misuse', 'rewrite'], es: 'volver a usar' },
  { w: 'repay', kind: 'real', pattern: 're', tiles: ['re', 'pay'], targetTileIdx: 1, options: ['prepay', 'replay'], es: 'devolver dinero' },
  { w: 'return', kind: 'real', pattern: 're', tiles: ['re', 'turn'], targetTileIdx: 1, options: ['turn', 'rejoin'], es: 'regresar o devolver' },
  { w: 'rejoin', kind: 'real', pattern: 're', tiles: ['re', 'join'], targetTileIdx: 1, options: ['join', 'return'], es: 'volver a unirse' },
  { w: 'replace', kind: 'real', pattern: 're', tiles: ['re', 'place'], targetTileIdx: 1, options: ['misplace', 'replay'], es: 'reemplazar' },
  { w: 'recharge', kind: 'real', pattern: 're', tiles: ['re', 'charge'], targetTileIdx: 1, options: ['charge', 'reconnect'], es: 'recargar' },
  { w: 'reconnect', kind: 'real', pattern: 're', tiles: ['re', 'con', 'nect'], targetTileIdx: 1, options: ['disconnect', 'reconsider'], es: 'volver a conectar' },
  { w: 'reconsider', kind: 'real', pattern: 're', tiles: ['re', 'con', 'sid', 'er'], targetTileIdx: 1, options: ['consider', 'reconstruct'], es: 'reconsiderar', cognate: true },
  { w: 'reconstruct', kind: 'real', pattern: 're', tiles: ['re', 'con', 'struct'], targetTileIdx: 1, options: ['construct', 'reconnect'], es: 'reconstruir', cognate: true },
  { w: 'reinvent', kind: 'real', pattern: 're', tiles: ['re', 'in', 'vent'], targetTileIdx: 1, options: ['invent', 'reappear'], es: 'reinventar', cognate: true },
  { w: 'reappear', kind: 'real', pattern: 're', tiles: ['re', 'ap', 'pear'], targetTileIdx: 1, options: ['disappear', 'reinvent'], es: 'reaparecer', cognate: true },
  { w: 'restore', kind: 'real', pattern: 're', tiles: ['re', 'store'], targetTileIdx: 1, options: ['store', 'restart'], es: 'restaurar', cognate: true },
  { w: 'preset', kind: 'real', pattern: 'pre', tiles: ['pre', 'set'], targetTileIdx: 1, options: ['reset', 'prepaid'], es: 'programar de antemano' },
  { w: 'prepaid', kind: 'real', pattern: 'pre', tiles: ['pre', 'paid'], targetTileIdx: 1, options: ['repaid', 'prepay'], es: 'pagado por adelantado' },
  { w: 'preteen', kind: 'real', pattern: 'pre', tiles: ['pre', 'teen'], targetTileIdx: 1, options: ['teen', 'predate'], es: 'preadolescente' },
  { w: 'precook', kind: 'real', pattern: 'pre', tiles: ['pre', 'cook'], targetTileIdx: 1, options: ['cook', 'prepay'], es: 'cocinar de antemano' },
  { w: 'predate', kind: 'real', pattern: 'pre', tiles: ['pre', 'date'], targetTileIdx: 1, options: ['date', 'preteen'], es: 'ser anterior a' },
  { w: 'prepay', kind: 'real', pattern: 'pre', tiles: ['pre', 'pay'], targetTileIdx: 1, options: ['repay', 'prepaid'], es: 'pagar por adelantado' },
  { w: 'predawn', kind: 'real', pattern: 'pre', tiles: ['pre', 'dawn'], targetTileIdx: 1, options: ['dawn', 'predate'], es: 'antes del amanecer' },
  { w: 'presale', kind: 'real', pattern: 'pre', tiles: ['pre', 'sale'], targetTileIdx: 1, options: ['sale', 'preset'], es: 'preventa' },
  { w: 'prewar', kind: 'real', pattern: 'pre', tiles: ['pre', 'war'], targetTileIdx: 1, options: ['war', 'precook'], es: 'de antes de la guerra' },
  { w: 'preseason', kind: 'real', pattern: 'pre', tiles: ['pre', 'sea', 'son'], targetTileIdx: 1, options: ['season', 'prehistoric'], es: 'pretemporada' },
  { w: 'prefix', kind: 'real', pattern: 'pre', tiles: ['pre', 'fix'], targetTileIdx: 1, options: ['fix', 'prevent'], es: 'prefijo', cognate: true },
  { w: 'prevent', kind: 'real', pattern: 'pre', tiles: ['pre', 'vent'], targetTileIdx: 1, options: ['invent', 'prepare'], es: 'prevenir', cognate: true },
  { w: 'prepare', kind: 'real', pattern: 'pre', tiles: ['pre', 'pare'], targetTileIdx: 1, options: ['repair', 'prevent'], es: 'preparar', cognate: true },
  { w: 'prejudge', kind: 'real', pattern: 'pre', tiles: ['pre', 'judge'], targetTileIdx: 1, options: ['misjudge', 'precook'], es: 'juzgar de antemano' },
  { w: 'prehistoric', kind: 'real', pattern: 'pre', tiles: ['pre', 'his', 'tor', 'ic'], targetTileIdx: 1, options: ['historic', 'preseason'], es: 'prehistórico', cognate: true },
  { w: 'prepayment', kind: 'real', pattern: 'pre', tiles: ['pre', 'pay', 'ment'], targetTileIdx: 1, options: ['payment', 'prepaid'], es: 'pago por adelantado' },
  { w: 'dislike', kind: 'real', pattern: 'dis_mis', tiles: ['dis', 'like'], targetTileIdx: 1, options: ['unlike', 'distrust'], es: 'no gustar' },
  { w: 'disagree', kind: 'real', pattern: 'dis_mis', tiles: ['dis', 'a', 'gree'], targetTileIdx: 1, options: ['agree', 'disappear'], es: 'no estar de acuerdo' },
  { w: 'distrust', kind: 'real', pattern: 'dis_mis', tiles: ['dis', 'trust'], targetTileIdx: 1, options: ['mistrust', 'dislike'], es: 'desconfiar' },
  { w: 'disarm', kind: 'real', pattern: 'dis_mis', tiles: ['dis', 'arm'], targetTileIdx: 1, options: ['arm', 'disorder'], es: 'desarmar', cognate: true },
  { w: 'disorder', kind: 'real', pattern: 'dis_mis', tiles: ['dis', 'or', 'der'], targetTileIdx: 1, options: ['order', 'disarm'], es: 'desorden', cognate: true },
  { w: 'disconnect', kind: 'real', pattern: 'dis_mis', tiles: ['dis', 'con', 'nect'], targetTileIdx: 1, options: ['reconnect', 'disrespect'], es: 'desconectar', cognate: true },
  { w: 'disappear', kind: 'real', pattern: 'dis_mis', tiles: ['dis', 'ap', 'pear'], targetTileIdx: 1, options: ['reappear', 'disagree'], es: 'desaparecer', cognate: true },
  { w: 'disrespect', kind: 'real', pattern: 'dis_mis', tiles: ['dis', 're', 'spect'], targetTileIdx: 1, options: ['respect', 'disconnect'], es: 'falta de respeto' },
  { w: 'mistake', kind: 'real', pattern: 'dis_mis', tiles: ['mis', 'take'], targetTileIdx: 1, options: ['retake', 'misplace'], es: 'error' },
  { w: 'misplace', kind: 'real', pattern: 'dis_mis', tiles: ['mis', 'place'], targetTileIdx: 1, options: ['replace', 'mistake'], es: 'extraviar' },
  { w: 'misspell', kind: 'real', pattern: 'dis_mis', tiles: ['mis', 'spell'], targetTileIdx: 1, options: ['spell', 'mislead'], es: 'escribir mal' },
  { w: 'mislead', kind: 'real', pattern: 'dis_mis', tiles: ['mis', 'lead'], targetTileIdx: 1, options: ['lead', 'mistreat'], es: 'engañar' },
  { w: 'misjudge', kind: 'real', pattern: 'dis_mis', tiles: ['mis', 'judge'], targetTileIdx: 1, options: ['prejudge', 'misspell'], es: 'juzgar mal' },
  { w: 'mistreat', kind: 'real', pattern: 'dis_mis', tiles: ['mis', 'treat'], targetTileIdx: 1, options: ['treat', 'mislead'], es: 'maltratar' },
  { w: 'misinform', kind: 'real', pattern: 'dis_mis', tiles: ['mis', 'in', 'form'], targetTileIdx: 1, options: ['inform', 'misunderstand'], es: 'dar información falsa' },
  { w: 'misunderstand', kind: 'real', pattern: 'dis_mis', tiles: ['mis', 'un', 'der', 'stand'], targetTileIdx: 1, options: ['understand', 'misinform'], es: 'entender mal' },
];

export const W7_L3_RUNES: WordEntry[] = [
  { w: 'unzump', kind: 'rune', pattern: 'un', tiles: ['un', 'zump'], targetTileIdx: 1, options: ['rezump', 'unshog'], azureRef: 'unzump', noSpeak: true },
  { w: 'unshog', kind: 'rune', pattern: 'un', tiles: ['un', 'shog'], targetTileIdx: 1, options: ['reshog', 'unblap'], azureRef: 'unshog', noSpeak: true },
  { w: 'unblap', kind: 'rune', pattern: 'un', tiles: ['un', 'blap'], targetTileIdx: 1, options: ['preblap', 'unzump'], azureRef: 'unblap', noSpeak: true },
  { w: 'reflimp', kind: 'rune', pattern: 're', tiles: ['re', 'flimp'], targetTileIdx: 1, options: ['unflimp', 'rezock'], azureRef: 'reflimp', noSpeak: true },
  { w: 'rezock', kind: 'rune', pattern: 're', tiles: ['re', 'zock'], targetTileIdx: 1, options: ['prezock', 'rechib'], azureRef: 'rezock', noSpeak: true },
  { w: 'rechib', kind: 'rune', pattern: 're', tiles: ['re', 'chib'], targetTileIdx: 1, options: ['unchib', 'reflimp'], azureRef: 'rechib', noSpeak: true },
  { w: 'prevump', kind: 'rune', pattern: 'pre', tiles: ['pre', 'vump'], targetTileIdx: 1, options: ['disvump', 'precraim'], azureRef: 'prevump', noSpeak: true },
  { w: 'precraim', kind: 'rune', pattern: 'pre', tiles: ['pre', 'craim'], targetTileIdx: 1, options: ['recraim', 'preploon'], azureRef: 'precraim', noSpeak: true },
  { w: 'preploon', kind: 'rune', pattern: 'pre', tiles: ['pre', 'ploon'], targetTileIdx: 1, options: ['unploon', 'prevump'], azureRef: 'preploon', noSpeak: true },
  { w: 'disclug', kind: 'rune', pattern: 'dis_mis', tiles: ['dis', 'clug'], targetTileIdx: 1, options: ['misclug', 'disflotch'], azureRef: 'disclug', noSpeak: true },
  { w: 'misplish', kind: 'rune', pattern: 'dis_mis', tiles: ['mis', 'plish'], targetTileIdx: 1, options: ['displish', 'misclug'], azureRef: 'misplish', noSpeak: true },
  { w: 'disflotch', kind: 'rune', pattern: 'dis_mis', tiles: ['dis', 'flotch'], targetTileIdx: 1, options: ['misflotch', 'disclug'], azureRef: 'disflotch', noSpeak: true },
];

export const W7_L3_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Gilded Crypt',
    subtitle: 'World 7 · Level 3 Opening',
    beats: [
      {
        id: 'w7-l03-open-v1-1',
        image: '/src/assets/images/cutscene_w7_l3_opening_r1_1798656097877.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Under the vault is a hall of gold, and three doors stand open. Now a word part goes first: un-, re-, pre-, dis- or mis-. Read the prefix, then the base, and hold the camp.',
        ],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Gilded Crypt Held',
    subtitle: 'World 7 · Level 3 Victory',
    beats: [
      {
        id: 'w7-l03-vic-v1-1',
        image: '/src/assets/images/cutscene_w7_l3_victory_r1_1798656454574.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'All three doors are shut, and the hall of gold is quiet. The camp is safe.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Camp Fell',
    subtitle: 'World 7 · Level 3 Defeat',
    beats: [
      {
        id: 'w7-l03-def-v1-1',
        image: '/src/assets/images/cutscene_w7_defeat_r1_1798656428401.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the camp. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

// S-401 (Claude, Dec 23): Gilded Crypt waves. path 0 is the west door, path 1 the north door, path 2 the east door. The first
// Gilded Beetle comes alone at the end of Wave 1 from the west; the first Crystal Spiders alone at the end of Wave 2, when the
// east door opens. Easy has its own list: half the counts, the first ones kept. Source:
// tools/power-plan/step9w7l3/waves_traced.json in the director's repo. Do not change without Claude.
export const W7_L3_WAVES: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'tombswarm', count: 4, gap: 0.8, path: 0 },
      { type: 'tombswarm', count: 4, gap: 0.8, delay: 0.4, path: 1 },
      { type: 'jettrooper', count: 3, gap: 1.2, delay: 2.2, path: 1 },
      { type: 'jettrooper', count: 2, gap: 1.2, delay: 2.8, path: 0 },
      { type: 'gildedbeetle', count: 1, gap: 1.9, delay: 10.4, path: 0 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'vaultguardian', count: 1, gap: 3.6, path: 0 },
      { type: 'gundrone', count: 3, gap: 1.4, delay: 2.2, path: 1 },
      { type: 'gundrone', count: 2, gap: 1.4, delay: 2.9, path: 0 },
      { type: 'glyphwisp', count: 2, gap: 1, delay: 4.4, path: 0 },
      { type: 'glyphwisp', count: 1, gap: 1, delay: 4.9, path: 1 },
      { type: 'crystalspider', count: 3, gap: 0.9, delay: 12.6, path: 2 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'gildedbeetle', count: 1, gap: 5.7, path: 2 },
      { type: 'gildedbeetle', count: 1, gap: 5.7, delay: 1.9, path: 0 },
      { type: 'crystalspider', count: 1, gap: 2.7, delay: 2.2, path: 0 },
      { type: 'crystalspider', count: 1, gap: 2.7, delay: 3.1, path: 1 },
      { type: 'crystalspider', count: 1, gap: 2.7, delay: 4, path: 2 },
      { type: 'runegolem', count: 1, gap: 6, delay: 4.4, path: 1 },
      { type: 'jettrooper', count: 2, gap: 1.8, delay: 6.6, path: 2 },
      { type: 'jettrooper', count: 2, gap: 1.8, delay: 7.2, path: 0 },
      { type: 'jettrooper', count: 2, gap: 1.8, delay: 7.8, path: 1 },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'crystalspider', count: 2, gap: 2.7, path: 0 },
      { type: 'crystalspider', count: 2, gap: 2.7, delay: 0.9, path: 1 },
      { type: 'crystalspider', count: 1, gap: 2.7, delay: 1.8, path: 2 },
      { type: 'gildedbeetle', count: 1, gap: 5.7, delay: 2.2, path: 1 },
      { type: 'gildedbeetle', count: 1, gap: 5.7, delay: 4.1, path: 2 },
      { type: 'gildedbeetle', count: 1, gap: 5.7, delay: 6, path: 0 },
      { type: 'vaultguardian', count: 1, gap: 5.4, delay: 4.4, path: 2 },
      { type: 'gundrone', count: 3, gap: 2.1, delay: 6.6, path: 0 },
      { type: 'gundrone', count: 2, gap: 2.1, delay: 7.3, path: 1 },
      { type: 'gundrone', count: 2, gap: 2.1, delay: 8, path: 2 },
      { type: 'glyphwisp', count: 2, gap: 1.5, delay: 8.8, path: 1 },
      { type: 'glyphwisp', count: 1, gap: 1.5, delay: 9.3, path: 2 },
      { type: 'glyphwisp', count: 1, gap: 1.5, delay: 9.8, path: 0 },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'gildedbeetle', count: 1, gap: 5.7, path: 2 },
      { type: 'gildedbeetle', count: 1, gap: 5.7, delay: 1.9, path: 0 },
      { type: 'gildedbeetle', count: 1, gap: 5.7, delay: 3.8, path: 1 },
      { type: 'tombswarm', count: 4, gap: 1.2, delay: 2.2, path: 0 },
      { type: 'tombswarm', count: 3, gap: 1.2, delay: 2.6, path: 1 },
      { type: 'tombswarm', count: 3, gap: 1.2, delay: 3, path: 2 },
      { type: 'crystalspider', count: 2, gap: 2.7, delay: 4.4, path: 1 },
      { type: 'crystalspider', count: 2, gap: 2.7, delay: 5.3, path: 2 },
      { type: 'crystalspider', count: 1, gap: 2.7, delay: 6.2, path: 0 },
      { type: 'runegolem', count: 1, gap: 6, delay: 6.6, path: 2 },
      { type: 'jettrooper', count: 3, gap: 1.8, delay: 8.8, path: 0 },
      { type: 'jettrooper', count: 3, gap: 1.8, delay: 9.4, path: 1 },
      { type: 'jettrooper', count: 2, gap: 1.8, delay: 10, path: 2 },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'crystalspider', count: 3, gap: 2.7, path: 1 },
      { type: 'crystalspider', count: 2, gap: 2.7, delay: 0.9, path: 2 },
      { type: 'crystalspider', count: 2, gap: 2.7, delay: 1.8, path: 0 },
      { type: 'gildedbeetle', count: 2, gap: 5.7, delay: 2.2, path: 2 },
      { type: 'gildedbeetle', count: 1, gap: 5.7, delay: 4.1, path: 0 },
      { type: 'gildedbeetle', count: 1, gap: 5.7, delay: 6, path: 1 },
      { type: 'glyphwisp', count: 2, gap: 1.5, delay: 4.4, path: 0 },
      { type: 'glyphwisp', count: 2, gap: 1.5, delay: 4.9, path: 1 },
      { type: 'glyphwisp', count: 1, gap: 1.5, delay: 5.4, path: 2 },
      { type: 'vaultguardian', count: 1, gap: 5.4, delay: 6.6, path: 1 },
      { type: 'gundrone', count: 4, gap: 2.1, delay: 8.8, path: 2 },
      { type: 'gundrone', count: 4, gap: 2.1, delay: 9.5, path: 0 },
      { type: 'gundrone', count: 3, gap: 2.1, delay: 10.2, path: 1 },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'gildedbeetle', count: 2, gap: 5.7, path: 0 },
      { type: 'gildedbeetle', count: 2, gap: 5.7, delay: 1.9, path: 1 },
      { type: 'gildedbeetle', count: 1, gap: 5.7, delay: 3.8, path: 2 },
      { type: 'crystalspider', count: 3, gap: 2.7, delay: 2.2, path: 1 },
      { type: 'crystalspider', count: 3, gap: 2.7, delay: 3.1, path: 2 },
      { type: 'crystalspider', count: 2, gap: 2.7, delay: 4, path: 0 },
      { type: 'runegolem', count: 1, gap: 6, delay: 4.4, path: 2 },
      { type: 'runegolem', count: 1, gap: 6, delay: 6.4, path: 0 },
      { type: 'jettrooper', count: 3, gap: 1.8, delay: 6.6, path: 0 },
      { type: 'jettrooper', count: 3, gap: 1.8, delay: 7.2, path: 1 },
      { type: 'jettrooper', count: 2, gap: 1.8, delay: 7.8, path: 2 },
      { type: 'gundrone', count: 3, gap: 2.1, delay: 8.8, path: 1 },
      { type: 'gundrone', count: 2, gap: 2.1, delay: 9.5, path: 2 },
      { type: 'gundrone', count: 2, gap: 2.1, delay: 10.2, path: 0 },
      { type: 'glyphwisp', count: 2, gap: 1.5, delay: 11, path: 2 },
      { type: 'glyphwisp', count: 2, gap: 1.5, delay: 11.5, path: 0 },
      { type: 'glyphwisp', count: 1, gap: 1.5, delay: 12, path: 1 },
      { type: 'tombswarm', count: 4, gap: 1.2, delay: 13.2, path: 0 },
      { type: 'tombswarm', count: 3, gap: 1.2, delay: 13.6, path: 1 },
      { type: 'tombswarm', count: 3, gap: 1.2, delay: 14, path: 2 },
      { type: 'vaultguardian', count: 1, gap: 5.4, delay: 15.4, path: 1 },
      { type: 'vaultguardian', count: 1, gap: 5.4, delay: 17.2, path: 2 },
    ],
  },
];

export const W7_L3_WAVES_EASY: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'tombswarm', count: 2, gap: 0.8, path: 0 },
      { type: 'tombswarm', count: 2, gap: 0.8, delay: 0.4, path: 1 },
      { type: 'jettrooper', count: 2, gap: 1.2, delay: 2.2, path: 1 },
      { type: 'jettrooper', count: 1, gap: 1.2, delay: 2.8, path: 0 },
      { type: 'gildedbeetle', count: 1, gap: 1.9, delay: 10.4, path: 0 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'vaultguardian', count: 1, gap: 3.6, path: 0 },
      { type: 'gundrone', count: 2, gap: 1.4, delay: 2.2, path: 1 },
      { type: 'gundrone', count: 1, gap: 1.4, delay: 2.9, path: 0 },
      { type: 'glyphwisp', count: 1, gap: 1, delay: 4.4, path: 0 },
      { type: 'glyphwisp', count: 1, gap: 1, delay: 4.9, path: 1 },
      { type: 'crystalspider', count: 3, gap: 0.9, delay: 12.6, path: 2 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'gildedbeetle', count: 1, gap: 5.7, path: 2 },
      { type: 'crystalspider', count: 1, gap: 2.7, delay: 2.2, path: 0 },
      { type: 'crystalspider', count: 1, gap: 2.7, delay: 3.1, path: 1 },
      { type: 'runegolem', count: 1, gap: 6, delay: 4.4, path: 1 },
      { type: 'jettrooper', count: 1, gap: 1.8, delay: 6.6, path: 2 },
      { type: 'jettrooper', count: 1, gap: 1.8, delay: 7.2, path: 0 },
      { type: 'jettrooper', count: 1, gap: 1.8, delay: 7.8, path: 1 },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'crystalspider', count: 1, gap: 2.7, path: 0 },
      { type: 'crystalspider', count: 1, gap: 2.7, delay: 0.9, path: 1 },
      { type: 'gildedbeetle', count: 1, gap: 5.7, delay: 2.2, path: 1 },
      { type: 'vaultguardian', count: 1, gap: 5.4, delay: 4.4, path: 2 },
      { type: 'gundrone', count: 2, gap: 2.1, delay: 6.6, path: 0 },
      { type: 'gundrone', count: 1, gap: 2.1, delay: 7.3, path: 1 },
      { type: 'gundrone', count: 1, gap: 2.1, delay: 8, path: 2 },
      { type: 'glyphwisp', count: 1, gap: 1.5, delay: 8.8, path: 1 },
      { type: 'glyphwisp', count: 1, gap: 1.5, delay: 9.3, path: 2 },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'gildedbeetle', count: 1, gap: 5.7, path: 2 },
      { type: 'gildedbeetle', count: 1, gap: 5.7, delay: 1.9, path: 0 },
      { type: 'tombswarm', count: 2, gap: 1.2, delay: 2.2, path: 0 },
      { type: 'tombswarm', count: 2, gap: 1.2, delay: 2.6, path: 1 },
      { type: 'tombswarm', count: 1, gap: 1.2, delay: 3, path: 2 },
      { type: 'crystalspider', count: 1, gap: 2.7, delay: 4.4, path: 1 },
      { type: 'crystalspider', count: 1, gap: 2.7, delay: 5.3, path: 2 },
      { type: 'crystalspider', count: 1, gap: 2.7, delay: 6.2, path: 0 },
      { type: 'runegolem', count: 1, gap: 6, delay: 6.6, path: 2 },
      { type: 'jettrooper', count: 2, gap: 1.8, delay: 8.8, path: 0 },
      { type: 'jettrooper', count: 1, gap: 1.8, delay: 9.4, path: 1 },
      { type: 'jettrooper', count: 1, gap: 1.8, delay: 10, path: 2 },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'crystalspider', count: 1, gap: 2.7, path: 1 },
      { type: 'crystalspider', count: 1, gap: 2.7, delay: 0.9, path: 2 },
      { type: 'crystalspider', count: 1, gap: 2.7, delay: 1.8, path: 0 },
      { type: 'gildedbeetle', count: 1, gap: 5.7, delay: 2.2, path: 2 },
      { type: 'gildedbeetle', count: 1, gap: 5.7, delay: 4.1, path: 0 },
      { type: 'glyphwisp', count: 1, gap: 1.5, delay: 4.4, path: 0 },
      { type: 'glyphwisp', count: 1, gap: 1.5, delay: 4.9, path: 1 },
      { type: 'glyphwisp', count: 1, gap: 1.5, delay: 5.4, path: 2 },
      { type: 'vaultguardian', count: 1, gap: 5.4, delay: 6.6, path: 1 },
      { type: 'gundrone', count: 2, gap: 2.1, delay: 8.8, path: 2 },
      { type: 'gundrone', count: 2, gap: 2.1, delay: 9.5, path: 0 },
      { type: 'gundrone', count: 1, gap: 2.1, delay: 10.2, path: 1 },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'gildedbeetle', count: 1, gap: 5.7, path: 0 },
      { type: 'gildedbeetle', count: 1, gap: 5.7, delay: 1.9, path: 1 },
      { type: 'gildedbeetle', count: 1, gap: 5.7, delay: 3.8, path: 2 },
      { type: 'crystalspider', count: 2, gap: 2.7, delay: 2.2, path: 1 },
      { type: 'crystalspider', count: 1, gap: 2.7, delay: 3.1, path: 2 },
      { type: 'crystalspider', count: 1, gap: 2.7, delay: 4, path: 0 },
      { type: 'runegolem', count: 1, gap: 6, delay: 4.4, path: 2 },
      { type: 'jettrooper', count: 2, gap: 1.8, delay: 6.6, path: 0 },
      { type: 'jettrooper', count: 1, gap: 1.8, delay: 7.2, path: 1 },
      { type: 'jettrooper', count: 1, gap: 1.8, delay: 7.8, path: 2 },
      { type: 'gundrone', count: 1, gap: 2.1, delay: 8.8, path: 1 },
      { type: 'gundrone', count: 1, gap: 2.1, delay: 9.5, path: 2 },
      { type: 'gundrone', count: 1, gap: 2.1, delay: 10.2, path: 0 },
      { type: 'glyphwisp', count: 1, gap: 1.5, delay: 11, path: 2 },
      { type: 'glyphwisp', count: 1, gap: 1.5, delay: 11.5, path: 0 },
      { type: 'glyphwisp', count: 1, gap: 1.5, delay: 12, path: 1 },
      { type: 'tombswarm', count: 2, gap: 1.2, delay: 13.2, path: 0 },
      { type: 'tombswarm', count: 2, gap: 1.2, delay: 13.6, path: 1 },
      { type: 'tombswarm', count: 1, gap: 1.2, delay: 14, path: 2 },
      { type: 'vaultguardian', count: 1, gap: 5.4, delay: 15.4, path: 1 },
    ],
  },
];

export const W7_LEVEL3: LevelConfig = {
  ...W7_LEVEL2,
  id: 'w7-l3',
  num: 3,
  name: 'Gilded Crypt',
  headline: 'Hold Gilded Crypt',
  description:
    'Three doors stand open in a hall of gold statues, and three roads run to the camp. Hold it while you read words that start with a prefix.',
  wordsSummary: 'words with a prefix: un|lock, re|start, pre|paid, dis|agree, mis|take, plus runes',
  rewardSummary: 'Gilded Crypt held',
  nextLevelId: 'w7-l4', // S-416
  vowels: ['un', 're', 'pre', 'dis_mis'],
  runeRate: 0.15,
  realWords: W7_L3_REAL_WORDS,
  runes: W7_L3_RUNES,
  cutscenes: W7_L3_CUTSCENES,
  // S-401: the Gilded Crypt map, traced from the painting (Dec 23). Three rifts: the west door (riftUv, path 0), the north door
  // (extraRiftsUv[0], path 1) and the east door (extraRiftsUv[1], path 2). The west and north roads join in the middle; the
  // east road joins them late, and one last road runs to the camp (the Rift Anchor). The sunken floor, the five gold statues,
  // the north wall and the three doors are no-build. No bridges. Do not change a point without Claude.
  backdropImage: '/src/assets/images/map_w7_l3_gilded_crypt_1798047647733.jpg',
  pathUv: [
    [0.03, 0.3012], [0.1412, 0.3012], [0.16, 0.2678], [0.16, 0.1932], [0.1788, 0.1598], [0.3012, 0.1598],
    [0.32, 0.1932], [0.32, 0.4078], [0.3012, 0.4412], [0.2188, 0.4412], [0.2, 0.4745], [0.2, 0.5677],
    [0.2188, 0.601], [0.275, 0.601], [0.365, 0.601], [0.4212, 0.601], [0.44, 0.6344], [0.44, 0.7084],
    [0.4588, 0.7417], [0.515, 0.7417], [0.705, 0.7417], [0.7612, 0.7417], [0.78, 0.775], [0.78, 0.849],
    [0.7612, 0.8824], [0.6021, 0.8824],
  ],
  extraPathsUv: [
    [
      [0.48, 0.0793], [0.48, 0.287], [0.4988, 0.3203], [0.5812, 0.3203], [0.6, 0.3537], [0.6, 0.4277],
      [0.5812, 0.461], [0.4588, 0.461], [0.44, 0.4943], [0.44, 0.7084], [0.4588, 0.7417], [0.515, 0.7417],
      [0.705, 0.7417], [0.7612, 0.7417], [0.78, 0.775], [0.78, 0.849], [0.7612, 0.8824], [0.6021, 0.8824],
    ],
    [
      [0.97, 0.3005], [0.8588, 0.3005], [0.84, 0.2672], [0.84, 0.1932], [0.8212, 0.1598], [0.7188, 0.1598],
      [0.7, 0.1932], [0.7, 0.4277], [0.7188, 0.461], [0.7812, 0.461], [0.8, 0.4943], [0.8, 0.5677],
      [0.7812, 0.601], [0.6587, 0.601], [0.64, 0.6344], [0.64, 0.7084], [0.6587, 0.7417], [0.7612, 0.7417],
      [0.78, 0.775], [0.78, 0.849], [0.7612, 0.8824], [0.6021, 0.8824],
    ],
  ],
  riftUv: [0.03, 0.3012],
  extraRiftsUv: [[0.48, 0.0793], [0.97, 0.3005]],
  campUv: [0.6021, 0.8824],
  wardenUv: [0.52, 0.93],
  noBuildPolys: [
    {
      label: "No tower can stand on the sunken floor",
      points: [
        [0, 0.8082], [0.0371, 0.8082], [0.04, 0.8005], [0.0929, 0.8031], [0.12, 0.8056], [0.1229, 0.7826],
        [0.1429, 0.7545], [0.1571, 0.7634], [0.1786, 0.7391], [0.1871, 0.7519], [0.22, 0.7187], [0.2236, 0.6905],
        [0.2436, 0.6726], [0.2486, 0.6918], [0.2564, 0.7187], [0.275, 0.6905], [0.29, 0.679], [0.3029, 0.6982],
        [0.305, 0.7251], [0.3143, 0.7366], [0.3357, 0.7327], [0.3421, 0.7212], [0.35, 0.7391], [0.3679, 0.7494],
        [0.3779, 0.743], [0.3729, 0.7737], [0.3707, 0.7992], [0.3771, 0.8082], [0.3736, 0.8274], [0.3771, 0.844],
        [0.365, 0.8798], [0.3629, 0.913], [0.355, 0.9233], [0.3536, 1], [0, 1],
      ],
    },
    {
      label: "No tower can stand on a gold statue",
      points: [
        [0.2407, 0.1867], [0.2857, 0.1867], [0.2857, 0.3529], [0.2407, 0.3529],
      ],
    },
    {
      label: "No tower can stand on a gold statue",
      points: [
        [0.0971, 0.4668], [0.1429, 0.4668], [0.1429, 0.6317], [0.0971, 0.6317],
      ],
    },
    {
      label: "No tower can stand on a gold statue",
      points: [
        [0.5193, 0.5243], [0.565, 0.5243], [0.565, 0.6893], [0.5193, 0.6893],
      ],
    },
    {
      label: "No tower can stand on a gold statue",
      points: [
        [0.7393, 0.1931], [0.785, 0.1931], [0.785, 0.3581], [0.7393, 0.3581],
      ],
    },
    {
      label: "No tower can stand on a gold statue",
      points: [
        [0.8793, 0.5332], [0.9257, 0.5332], [0.9257, 0.6982], [0.8793, 0.6982],
      ],
    },
    {
      label: "The north wall",
      points: [
        [0, 0], [0.4357, 0], [0.4357, 0.0844], [0, 0.0844],
      ],
    },
    {
      label: "The north wall",
      points: [
        [0.5393, 0], [1, 0], [1, 0.0844], [0.5393, 0.0844],
      ],
    },
    {
      label: "The north door",
      points: [
        [0.4357, 0], [0.5393, 0], [0.5393, 0.1547], [0.4357, 0.1547],
      ],
    },
    {
      label: "The west door",
      points: [
        [0, 0.2468], [0.0357, 0.2481], [0.0443, 0.2685], [0.0536, 0.3734], [0.0457, 0.4118], [0.0357, 0.4118],
        [0.03, 0.5064], [0.0271, 0.5627], [0, 0.5627],
      ],
    },
    {
      label: "The east door",
      points: [
        [1, 0.2468], [0.9657, 0.2481], [0.955, 0.2685], [0.9464, 0.3734], [0.955, 0.4118], [0.9643, 0.4118],
        [0.9714, 0.5064], [0.9729, 0.5627], [1, 0.5627],
      ],
    },
  ],
  startCrystals: 760,
  defenders: [...W7_LEVEL2.defenders, 'gammaray'],
  // The first specialty of the Arc Lance and of the Gamma Ray opens in World 8 (S-144 reward rule).
  lockedSpecs: { arclance: 'a', gammaray: 'a' },
  // The Chrono Tower does two fifths of its harm here (ground-hold check, Dec 23: two of them in one bunch won Expert alone).
  // Its slow is unchanged.
  trapPower: { chrono: 0.4 },
  waves: W7_L3_WAVES,
  wavesByDifficulty: { easy: W7_L3_WAVES_EASY },
  // S-401: health from the smart plans on the traced map (Dec 23; Expert judged with a 95% reader), and 10% more creatures
  // on Expert (Mr. Scott's rule for World 7). Do not change without Claude.
  balance: { easy: 0.14, normal: 0.28, hard: 0.3, expert: 0.38 },
  countScale: { expert: 1.1 },
  enemiesSummary: 'Gilded Beetles in gold armor and Crystal Spiders that split',
};

// ---------------------------------------------------------------------------
// S-416 (Claude, Dec 24): World 7 · Level 4, Shifting Sands. Longer endings (-tion, -sion, -ture, -able, -ible) and eight roots
// (S-415). An ending is one tile and a root is one tile; the rest of the word is split into its beats (in | spec | tion). The
// sounds come from src/data/partWords.ts. Runes are tap only (noSpeak). Rows written by tools/studio-tests/w7l4_list.py in the
// director's repo: do not add, drop or change a row without Claude. Until the World batch it borrows Gilded Crypt's map, towers,
// waves and health (stand-in).
// ---------------------------------------------------------------------------
export const W7_L4_REAL_WORDS: WordEntry[] = [
  { w: 'action', kind: 'real', pattern: 'tion_sion', tiles: ['ac', 'tion'], targetTileIdx: 1, options: ['act', 'station'], es: 'acción', cognate: true },
  { w: 'station', kind: 'real', pattern: 'tion_sion', tiles: ['sta', 'tion'], targetTileIdx: 1, options: ['state', 'action'], es: 'estación', cognate: true },
  { w: 'motion', kind: 'real', pattern: 'tion_sion', tiles: ['mo', 'tion'], targetTileIdx: 1, options: ['motor', 'station'], es: 'movimiento' },
  { w: 'direction', kind: 'real', pattern: 'tion_sion', tiles: ['di', 'rec', 'tion'], targetTileIdx: 2, options: ['direct', 'protection'], es: 'dirección', cognate: true },
  { w: 'protection', kind: 'real', pattern: 'tion_sion', tiles: ['pro', 'tec', 'tion'], targetTileIdx: 2, options: ['protect', 'prediction'], es: 'protección', cognate: true },
  { w: 'inspection', kind: 'real', pattern: 'tion_sion', tiles: ['in', 'spec', 'tion'], targetTileIdx: 2, options: ['inspect', 'construction'], es: 'inspección', cognate: true },
  { w: 'construction', kind: 'real', pattern: 'tion_sion', tiles: ['con', 'struc', 'tion'], targetTileIdx: 2, options: ['construct', 'inspection'], es: 'construcción', cognate: true },
  { w: 'prediction', kind: 'real', pattern: 'tion_sion', tiles: ['predic', 'tion'], targetTileIdx: 1, options: ['predict', 'direction'], es: 'predicción', cognate: true },
  { w: 'eruption', kind: 'real', pattern: 'tion_sion', tiles: ['e', 'rup', 'tion'], targetTileIdx: 2, options: ['erupt', 'construction'], es: 'erupción', cognate: true },
  { w: 'information', kind: 'real', pattern: 'tion_sion', tiles: ['in', 'for', 'ma', 'tion'], targetTileIdx: 3, options: ['inform', 'prediction'], es: 'información', cognate: true },
  { w: 'tension', kind: 'real', pattern: 'tion_sion', tiles: ['ten', 'sion'], targetTileIdx: 1, options: ['tense', 'extension'], es: 'tensión', cognate: true },
  { w: 'expansion', kind: 'real', pattern: 'tion_sion', tiles: ['ex', 'pan', 'sion'], targetTileIdx: 2, options: ['expand', 'extension'], es: 'expansión', cognate: true },
  { w: 'extension', kind: 'real', pattern: 'tion_sion', tiles: ['ex', 'ten', 'sion'], targetTileIdx: 2, options: ['extend', 'expansion'], es: 'extensión', cognate: true },
  { w: 'invasion', kind: 'real', pattern: 'tion_sion', tiles: ['in', 'va', 'sion'], targetTileIdx: 2, options: ['invade', 'explosion'], es: 'invasión', cognate: true },
  { w: 'explosion', kind: 'real', pattern: 'tion_sion', tiles: ['ex', 'plo', 'sion'], targetTileIdx: 2, options: ['explode', 'invasion'], es: 'explosión', cognate: true },
  { w: 'version', kind: 'real', pattern: 'tion_sion', tiles: ['ver', 'sion'], targetTileIdx: 1, options: ['verse', 'tension'], es: 'versión', cognate: true },
  { w: 'picture', kind: 'real', pattern: 'ture', tiles: ['pic', 'ture'], targetTileIdx: 1, options: ['picnic', 'mixture'], es: 'imagen o foto' },
  { w: 'future', kind: 'real', pattern: 'ture', tiles: ['fu', 'ture'], targetTileIdx: 1, options: ['fusion', 'feature'], es: 'futuro', cognate: true },
  { w: 'nature', kind: 'real', pattern: 'ture', tiles: ['na', 'ture'], targetTileIdx: 1, options: ['nation', 'creature'], es: 'naturaleza', cognate: true },
  { w: 'capture', kind: 'real', pattern: 'ture', tiles: ['cap', 'ture'], targetTileIdx: 1, options: ['caption', 'picture'], es: 'capturar', cognate: true },
  { w: 'mixture', kind: 'real', pattern: 'ture', tiles: ['mix', 'ture'], targetTileIdx: 1, options: ['mixing', 'texture'], es: 'mezcla' },
  { w: 'creature', kind: 'real', pattern: 'ture', tiles: ['crea', 'ture'], targetTileIdx: 1, options: ['create', 'feature'], es: 'criatura', cognate: true },
  { w: 'adventure', kind: 'real', pattern: 'ture', tiles: ['ad', 'ven', 'ture'], targetTileIdx: 2, options: ['venture', 'departure'], es: 'aventura', cognate: true },
  { w: 'structure', kind: 'real', pattern: 'ture', tiles: ['struc', 'ture'], targetTileIdx: 1, options: ['instruct', 'fracture'], es: 'estructura', cognate: true },
  { w: 'texture', kind: 'real', pattern: 'ture', tiles: ['tex', 'ture'], targetTileIdx: 1, options: ['text', 'mixture'], es: 'textura', cognate: true },
  { w: 'fracture', kind: 'real', pattern: 'ture', tiles: ['frac', 'ture'], targetTileIdx: 1, options: ['fraction', 'structure'], es: 'fractura', cognate: true },
  { w: 'culture', kind: 'real', pattern: 'ture', tiles: ['cul', 'ture'], targetTileIdx: 1, options: ['cultivate', 'capture'], es: 'cultura', cognate: true },
  { w: 'feature', kind: 'real', pattern: 'ture', tiles: ['fea', 'ture'], targetTileIdx: 1, options: ['feat', 'future'], es: 'característica' },
  { w: 'lecture', kind: 'real', pattern: 'ture', tiles: ['lec', 'ture'], targetTileIdx: 1, options: ['collect', 'texture'], es: 'conferencia' },
  { w: 'moisture', kind: 'real', pattern: 'ture', tiles: ['mois', 'ture'], targetTileIdx: 1, options: ['moist', 'culture'], es: 'humedad' },
  { w: 'departure', kind: 'real', pattern: 'ture', tiles: ['de', 'par', 'ture'], targetTileIdx: 2, options: ['depart', 'adventure'], es: 'salida o partida' },
  { w: 'furniture', kind: 'real', pattern: 'ture', tiles: ['fur', 'ni', 'ture'], targetTileIdx: 2, options: ['furnish', 'departure'], es: 'muebles' },
  { w: 'readable', kind: 'real', pattern: 'able', tiles: ['read', 'able'], targetTileIdx: 1, options: ['reader', 'washable'], es: 'legible' },
  { w: 'washable', kind: 'real', pattern: 'able', tiles: ['wash', 'able'], targetTileIdx: 1, options: ['washing', 'fixable'], es: 'lavable' },
  { w: 'enjoyable', kind: 'real', pattern: 'able', tiles: ['en', 'joy', 'able'], targetTileIdx: 2, options: ['enjoy', 'affordable'], es: 'agradable' },
  { w: 'fixable', kind: 'real', pattern: 'able', tiles: ['fix', 'able'], targetTileIdx: 1, options: ['fix', 'portable'], es: 'que se puede arreglar' },
  { w: 'portable', kind: 'real', pattern: 'able', tiles: ['port', 'able'], targetTileIdx: 1, options: ['port', 'washable'], es: 'portátil' },
  { w: 'predictable', kind: 'real', pattern: 'able', tiles: ['pre', 'dict', 'able'], targetTileIdx: 2, options: ['predict', 'dependable'], es: 'predecible' },
  { w: 'affordable', kind: 'real', pattern: 'able', tiles: ['af', 'ford', 'able'], targetTileIdx: 2, options: ['afford', 'enjoyable'], es: 'económico' },
  { w: 'remarkable', kind: 'real', pattern: 'able', tiles: ['re', 'mark', 'able'], targetTileIdx: 2, options: ['remark', 'reasonable'], es: 'extraordinario' },
  { w: 'dependable', kind: 'real', pattern: 'able', tiles: ['de', 'pend', 'able'], targetTileIdx: 2, options: ['depend', 'predictable'], es: 'confiable' },
  { w: 'reasonable', kind: 'real', pattern: 'able', tiles: ['rea', 'son', 'able'], targetTileIdx: 2, options: ['reason', 'remarkable'], es: 'razonable', cognate: true },
  { w: 'visible', kind: 'real', pattern: 'able', tiles: ['vis', 'ible'], targetTileIdx: 1, options: ['visit', 'possible'], es: 'visible', cognate: true },
  { w: 'possible', kind: 'real', pattern: 'able', tiles: ['poss', 'ible'], targetTileIdx: 1, options: ['impossible', 'visible'], es: 'posible', cognate: true },
  { w: 'invisible', kind: 'real', pattern: 'able', tiles: ['in', 'vis', 'ible'], targetTileIdx: 2, options: ['visible', 'incredible'], es: 'invisible', cognate: true },
  { w: 'flexible', kind: 'real', pattern: 'able', tiles: ['flex', 'ible'], targetTileIdx: 1, options: ['flex', 'sensible'], es: 'flexible', cognate: true },
  { w: 'sensible', kind: 'real', pattern: 'able', tiles: ['sens', 'ible'], targetTileIdx: 1, options: ['sense', 'flexible'], es: 'sensato' },
  { w: 'incredible', kind: 'real', pattern: 'able', tiles: ['in', 'cred', 'ible'], targetTileIdx: 2, options: ['credible', 'invisible'], es: 'increíble', cognate: true },
  { w: 'report', kind: 'real', pattern: 'roots', tiles: ['re', 'port'], targetTileIdx: 1, options: ['reject', 'export'], es: 'informe o informar' },
  { w: 'export', kind: 'real', pattern: 'roots', tiles: ['ex', 'port'], targetTileIdx: 1, options: ['extract', 'report'], es: 'exportar', cognate: true },
  { w: 'construct', kind: 'real', pattern: 'roots', tiles: ['con', 'struct'], targetTileIdx: 1, options: ['contract', 'instruct'], es: 'construir', cognate: true },
  { w: 'instruct', kind: 'real', pattern: 'roots', tiles: ['in', 'struct'], targetTileIdx: 1, options: ['inspect', 'construct'], es: 'instruir', cognate: true },
  { w: 'reject', kind: 'real', pattern: 'roots', tiles: ['re', 'ject'], targetTileIdx: 1, options: ['respect', 'inject'], es: 'rechazar' },
  { w: 'inject', kind: 'real', pattern: 'roots', tiles: ['in', 'ject'], targetTileIdx: 1, options: ['inspect', 'reject'], es: 'inyectar', cognate: true },
  { w: 'erupt', kind: 'real', pattern: 'roots', tiles: ['e', 'rupt'], targetTileIdx: 1, options: ['eject', 'interrupt'], es: 'hacer erupción' },
  { w: 'interrupt', kind: 'real', pattern: 'roots', tiles: ['in', 'ter', 'rupt'], targetTileIdx: 2, options: ['interject', 'erupt'], es: 'interrumpir', cognate: true },
  { w: 'inspect', kind: 'real', pattern: 'roots', tiles: ['in', 'spect'], targetTileIdx: 1, options: ['inject', 'respect'], es: 'inspeccionar', cognate: true },
  { w: 'respect', kind: 'real', pattern: 'roots', tiles: ['re', 'spect'], targetTileIdx: 1, options: ['report', 'inspect'], es: 'respeto', cognate: true },
  { w: 'predict', kind: 'real', pattern: 'roots', tiles: ['pre', 'dict'], targetTileIdx: 1, options: ['prevent', 'contradict'], es: 'predecir', cognate: true },
  { w: 'contradict', kind: 'real', pattern: 'roots', tiles: ['con', 'tra', 'dict'], targetTileIdx: 2, options: ['contrast', 'predict'], es: 'contradecir', cognate: true },
  { w: 'subtract', kind: 'real', pattern: 'roots', tiles: ['sub', 'tract'], targetTileIdx: 1, options: ['subject', 'distract'], es: 'restar' },
  { w: 'distract', kind: 'real', pattern: 'roots', tiles: ['dis', 'tract'], targetTileIdx: 1, options: ['disrupt', 'subtract'], es: 'distraer', cognate: true },
  { w: 'inform', kind: 'real', pattern: 'roots', tiles: ['in', 'form'], targetTileIdx: 1, options: ['inspect', 'perform'], es: 'informar', cognate: true },
  { w: 'perform', kind: 'real', pattern: 'roots', tiles: ['per', 'form'], targetTileIdx: 1, options: ['permit', 'inform'], es: 'actuar o realizar' },
];

export const W7_L4_RUNES: WordEntry[] = [
  { w: 'zumption', kind: 'rune', pattern: 'tion_sion', tiles: ['zump', 'tion'], targetTileIdx: 1, options: ['zumpable', 'flimption'], azureRef: 'zumption', noSpeak: true },
  { w: 'flimption', kind: 'rune', pattern: 'tion_sion', tiles: ['flimp', 'tion'], targetTileIdx: 1, options: ['flimpture', 'blaption'], azureRef: 'flimption', noSpeak: true },
  { w: 'blaption', kind: 'rune', pattern: 'tion_sion', tiles: ['blap', 'tion'], targetTileIdx: 1, options: ['blapture', 'zumption'], azureRef: 'blaption', noSpeak: true },
  { w: 'zockture', kind: 'rune', pattern: 'ture', tiles: ['zock', 'ture'], targetTileIdx: 1, options: ['zockable', 'vumpture'], azureRef: 'zockture', noSpeak: true },
  { w: 'vumpture', kind: 'rune', pattern: 'ture', tiles: ['vump', 'ture'], targetTileIdx: 1, options: ['vumption', 'shogture'], azureRef: 'vumpture', noSpeak: true },
  { w: 'shogture', kind: 'rune', pattern: 'ture', tiles: ['shog', 'ture'], targetTileIdx: 1, options: ['shogment', 'zockture'], azureRef: 'shogture', noSpeak: true },
  { w: 'zumpable', kind: 'rune', pattern: 'able', tiles: ['zump', 'able'], targetTileIdx: 1, options: ['zumption', 'zockable'], azureRef: 'zumpable', noSpeak: true },
  { w: 'zockable', kind: 'rune', pattern: 'able', tiles: ['zock', 'able'], targetTileIdx: 1, options: ['zockture', 'plishible'], azureRef: 'zockable', noSpeak: true },
  { w: 'plishible', kind: 'rune', pattern: 'able', tiles: ['plish', 'ible'], targetTileIdx: 1, options: ['plishture', 'zumpable'], azureRef: 'plishible', noSpeak: true },
  { w: 'prestruct', kind: 'rune', pattern: 'roots', tiles: ['pre', 'struct'], targetTileIdx: 1, options: ['preject', 'unstruct'], azureRef: 'prestruct', noSpeak: true },
  { w: 'misrupt', kind: 'rune', pattern: 'roots', tiles: ['mis', 'rupt'], targetTileIdx: 1, options: ['misject', 'unrupt'], azureRef: 'misrupt', noSpeak: true },
  { w: 'unject', kind: 'rune', pattern: 'roots', tiles: ['un', 'ject'], targetTileIdx: 1, options: ['unrupt', 'misject'], azureRef: 'unject', noSpeak: true },
];

export const W7_L4_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Shifting Sands',
    subtitle: 'World 7 · Level 4 Opening',
    beats: [
      {
        id: 'w7-l04-open-v1-1',
        image: '/src/assets/images/cutscene_w7_l4_opening_r1_1798656418930.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Past the hall of gold, the vault is filling with sand, and one door is open. Words get longer endings here: -tion, -ture and -able. Some have a root inside. Find the parts, read them in order, and hold the camp.',
        ],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Shifting Sands Held',
    subtitle: 'World 7 · Level 4 Victory',
    beats: [
      {
        id: 'w7-l04-vic-v1-1',
        image: '/src/assets/images/cutscene_w7_l4_victory_r1_1798656425116.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The door is shut, and the sand is still. The camp is safe.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Camp Fell',
    subtitle: 'World 7 · Level 4 Defeat',
    beats: [
      {
        id: 'w7-l04-def-v1-1',
        image: '/src/assets/images/cutscene_w7_defeat_r1_1798656428401.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the camp. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

// S-421 (Claude, Dec 24): Shifting Sands waves. path 0 is the west road, path 1 the east road, both from one rift. The first
// Sand Wraith comes alone at the end of Wave 1 on the west road; the first two Shadow Twins alone at the end of Wave 2 on the
// east road. Easy has its own list (half the counts, the first ones kept), and so has Normal (one Sand Wraith fewer in Waves
// 3 to 7). Source: tools/power-plan/step9w7l4/waves_traced.json in the director's repo. Do not change without Claude.
export const W7_L4_WAVES: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'tombswarm', count: 5, gap: 0.4, path: 'both' },
      { type: 'jettrooper', count: 3, gap: 0.6, delay: 2.2, path: 'both' },
      { type: 'sandwraith', count: 1, gap: 0.9, delay: 10.4, path: 0 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'gildedbeetle', count: 1, gap: 1.9, path: 'both' },
      { type: 'gundrone', count: 3, gap: 0.7, delay: 2.2, path: 'both' },
      { type: 'glyphwisp', count: 2, gap: 0.5, delay: 4.4, path: 'both' },
      { type: 'shadowtwin', count: 2, gap: 1, delay: 12.6, path: 1 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'sandwraith', count: 2, gap: 0.9, path: 'both' },
      { type: 'runegolem', count: 1, gap: 2, delay: 2.2, path: 'both' },
      { type: 'jettrooper', count: 4, gap: 0.6, delay: 4.4, path: 'both' },
      { type: 'shadowtwin', count: 1, gap: 1, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'shadowtwin', count: 2, gap: 1, path: 'both' },
      { type: 'sandwraith', count: 2, gap: 0.9, delay: 2.2, path: 'both' },
      { type: 'gildedbeetle', count: 2, gap: 1.9, delay: 4.4, path: 'both' },
      { type: 'gundrone', count: 4, gap: 0.7, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'sandwraith', count: 3, gap: 0.9, path: 'both' },
      { type: 'tombswarm', count: 6, gap: 0.4, delay: 2.2, path: 'both' },
      { type: 'crystalspider', count: 2, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'runegolem', count: 1, gap: 2, delay: 6.6, path: 'both' },
      { type: 'jettrooper', count: 5, gap: 0.6, delay: 8.8, path: 'both' },
      { type: 'shadowtwin', count: 2, gap: 1, delay: 11, path: 'both' },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'shadowtwin', count: 3, gap: 1, path: 'both' },
      { type: 'sandwraith', count: 4, gap: 0.9, delay: 2.2, path: 'both' },
      { type: 'gildedbeetle', count: 2, gap: 1.9, delay: 4.4, path: 'both' },
      { type: 'glyphwisp', count: 2, gap: 0.5, delay: 6.6, path: 'both' },
      { type: 'gundrone', count: 6, gap: 0.7, delay: 8.8, path: 'both' },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'sandwraith', count: 5, gap: 0.9, path: 'both' },
      { type: 'shadowtwin', count: 4, gap: 1, delay: 2.2, path: 'both' },
      { type: 'crystalspider', count: 2, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'runegolem', count: 1, gap: 2, delay: 6.6, path: 'both' },
      { type: 'gildedbeetle', count: 2, gap: 1.9, delay: 8.8, path: 'both' },
      { type: 'jettrooper', count: 5, gap: 0.6, delay: 11, path: 'both' },
      { type: 'gundrone', count: 4, gap: 0.7, delay: 13.2, path: 'both' },
      { type: 'tombswarm', count: 6, gap: 0.4, delay: 15.4, path: 'both' },
    ],
  },
];

export const W7_L4_WAVES_EASY: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'tombswarm', count: 2, gap: 0.4, path: 'both' },
      { type: 'jettrooper', count: 2, gap: 0.6, delay: 2.2, path: 'both' },
      { type: 'sandwraith', count: 1, gap: 0.9, delay: 10.4, path: 0 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'gildedbeetle', count: 1, gap: 1.9, path: 'both' },
      { type: 'gundrone', count: 2, gap: 0.7, delay: 2.2, path: 'both' },
      { type: 'glyphwisp', count: 1, gap: 0.5, delay: 4.4, path: 'both' },
      { type: 'shadowtwin', count: 2, gap: 1, delay: 12.6, path: 1 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'sandwraith', count: 1, gap: 0.9, path: 'both' },
      { type: 'runegolem', count: 1, gap: 2, delay: 2.2, path: 'both' },
      { type: 'jettrooper', count: 2, gap: 0.6, delay: 4.4, path: 'both' },
      { type: 'shadowtwin', count: 1, gap: 1, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'shadowtwin', count: 1, gap: 1, path: 'both' },
      { type: 'sandwraith', count: 1, gap: 0.9, delay: 2.2, path: 'both' },
      { type: 'gildedbeetle', count: 1, gap: 1.9, delay: 4.4, path: 'both' },
      { type: 'gundrone', count: 2, gap: 0.7, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'sandwraith', count: 2, gap: 0.9, path: 'both' },
      { type: 'tombswarm', count: 3, gap: 0.4, delay: 2.2, path: 'both' },
      { type: 'crystalspider', count: 1, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'runegolem', count: 1, gap: 2, delay: 6.6, path: 'both' },
      { type: 'jettrooper', count: 2, gap: 0.6, delay: 8.8, path: 'both' },
      { type: 'shadowtwin', count: 1, gap: 1, delay: 11, path: 'both' },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'shadowtwin', count: 2, gap: 1, path: 'both' },
      { type: 'sandwraith', count: 2, gap: 0.9, delay: 2.2, path: 'both' },
      { type: 'gildedbeetle', count: 1, gap: 1.9, delay: 4.4, path: 'both' },
      { type: 'glyphwisp', count: 1, gap: 0.5, delay: 6.6, path: 'both' },
      { type: 'gundrone', count: 3, gap: 0.7, delay: 8.8, path: 'both' },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'sandwraith', count: 2, gap: 0.9, path: 'both' },
      { type: 'shadowtwin', count: 2, gap: 1, delay: 2.2, path: 'both' },
      { type: 'crystalspider', count: 1, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'runegolem', count: 1, gap: 2, delay: 6.6, path: 'both' },
      { type: 'gildedbeetle', count: 1, gap: 1.9, delay: 8.8, path: 'both' },
      { type: 'jettrooper', count: 2, gap: 0.6, delay: 11, path: 'both' },
      { type: 'gundrone', count: 2, gap: 0.7, delay: 13.2, path: 'both' },
      { type: 'tombswarm', count: 3, gap: 0.4, delay: 15.4, path: 'both' },
    ],
  },
];

export const W7_L4_WAVES_NORMAL: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'tombswarm', count: 5, gap: 0.4, path: 'both' },
      { type: 'jettrooper', count: 3, gap: 0.6, delay: 2.2, path: 'both' },
      { type: 'sandwraith', count: 1, gap: 0.9, delay: 10.4, path: 0 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'gildedbeetle', count: 1, gap: 1.9, path: 'both' },
      { type: 'gundrone', count: 3, gap: 0.7, delay: 2.2, path: 'both' },
      { type: 'glyphwisp', count: 2, gap: 0.5, delay: 4.4, path: 'both' },
      { type: 'shadowtwin', count: 2, gap: 1, delay: 12.6, path: 1 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'sandwraith', count: 1, gap: 0.9, path: 'both' },
      { type: 'runegolem', count: 1, gap: 2, delay: 2.2, path: 'both' },
      { type: 'jettrooper', count: 4, gap: 0.6, delay: 4.4, path: 'both' },
      { type: 'shadowtwin', count: 1, gap: 1, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'shadowtwin', count: 2, gap: 1, path: 'both' },
      { type: 'sandwraith', count: 1, gap: 0.9, delay: 2.2, path: 'both' },
      { type: 'gildedbeetle', count: 2, gap: 1.9, delay: 4.4, path: 'both' },
      { type: 'gundrone', count: 4, gap: 0.7, delay: 6.6, path: 'both' },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'sandwraith', count: 2, gap: 0.9, path: 'both' },
      { type: 'tombswarm', count: 6, gap: 0.4, delay: 2.2, path: 'both' },
      { type: 'crystalspider', count: 2, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'runegolem', count: 1, gap: 2, delay: 6.6, path: 'both' },
      { type: 'jettrooper', count: 5, gap: 0.6, delay: 8.8, path: 'both' },
      { type: 'shadowtwin', count: 2, gap: 1, delay: 11, path: 'both' },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'shadowtwin', count: 3, gap: 1, path: 'both' },
      { type: 'sandwraith', count: 3, gap: 0.9, delay: 2.2, path: 'both' },
      { type: 'gildedbeetle', count: 2, gap: 1.9, delay: 4.4, path: 'both' },
      { type: 'glyphwisp', count: 2, gap: 0.5, delay: 6.6, path: 'both' },
      { type: 'gundrone', count: 6, gap: 0.7, delay: 8.8, path: 'both' },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'sandwraith', count: 4, gap: 0.9, path: 'both' },
      { type: 'shadowtwin', count: 4, gap: 1, delay: 2.2, path: 'both' },
      { type: 'crystalspider', count: 2, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'runegolem', count: 1, gap: 2, delay: 6.6, path: 'both' },
      { type: 'gildedbeetle', count: 2, gap: 1.9, delay: 8.8, path: 'both' },
      { type: 'jettrooper', count: 5, gap: 0.6, delay: 11, path: 'both' },
      { type: 'gundrone', count: 4, gap: 0.7, delay: 13.2, path: 'both' },
      { type: 'tombswarm', count: 6, gap: 0.4, delay: 15.4, path: 'both' },
    ],
  },
];

export const W7_LEVEL4: LevelConfig = {
  ...W7_LEVEL3,
  id: 'w7-l4',
  num: 4,
  name: 'Shifting Sands',
  headline: 'Hold Shifting Sands',
  description:
    'One road splits in two round a pit of sand, and both roads run to the camp. Hold it while you read words with longer endings and roots.',
  wordsSummary: 'words with longer endings and roots: ac|tion, pic|ture, read|able, re|port, plus runes',
  rewardSummary: 'Shifting Sands held',
  nextLevelId: 'w7-l5', // S-434
  vowels: ['tion_sion', 'ture', 'able', 'roots'],
  runeRate: 0.15,
  realWords: W7_L4_REAL_WORDS,
  runes: W7_L4_RUNES,
  cutscenes: W7_L4_CUTSCENES,
  // S-421: the Shifting Sands map, traced from the painting (Dec 24). One rift, the north door, and one road that splits at the
  // fork: the west road (pathUv, path 0) and the east road (extraPathsUv[0], path 1) run round the sand pit to the camp (the
  // Rift Anchor). The sand pit, the sunken floor and the north wall are no-build. No bridges. Do not change a point without
  // Claude.
  backdropImage: '/src/assets/images/map_w7_l4_shifting_sands_1798099627608.jpg',
  pathUv: [
    [0.2, 0.0767], [0.2, 0.2672], [0.2188, 0.3005], [0.275, 0.3005], [0.325, 0.3005], [0.3812, 0.3005],
    [0.4, 0.2672], [0.4, 0.1945], [0.4188, 0.1611], [0.475, 0.1611], [0.545, 0.1611], [0.6012, 0.1611],
    [0.62, 0.1945], [0.62, 0.4283], [0.6012, 0.4616], [0.545, 0.4616], [0.495, 0.4616], [0.4388, 0.4616],
    [0.42, 0.495], [0.42, 0.709], [0.4388, 0.7423], [0.4816, 0.7423], [0.5004, 0.7757], [0.5004, 0.8477],
    [0.5191, 0.8811], [0.6214, 0.8811],
  ],
  extraPathsUv: [
    [
      [0.2, 0.0767], [0.2, 0.2672], [0.2188, 0.3005], [0.275, 0.3005], [0.325, 0.3005], [0.3812, 0.3005],
      [0.4, 0.2672], [0.4, 0.1945], [0.4188, 0.1611], [0.475, 0.1611], [0.545, 0.1611], [0.6012, 0.1611],
      [0.62, 0.1945], [0.62, 0.4283], [0.6388, 0.4616], [0.695, 0.4616], [0.765, 0.4616], [0.8212, 0.4616],
      [0.84, 0.495], [0.84, 0.595], [0.84, 0.7477], [0.84, 0.8477], [0.8212, 0.8811], [0.765, 0.8811],
      [0.6214, 0.8811],
    ],
  ],
  riftUv: [0.2, 0.0767],
  extraRiftsUv: [[0.2, 0.0767]],
  campUv: [0.6214, 0.8811],
  wardenUv: [0.7, 0.93],
  noBuildPolys: [
    {
      label: "No tower can stand on the sunken floor",
      points: [
        [0, 0.7187], [0.0371, 0.688], [0.0443, 0.6867], [0.0843, 0.6854], [0.1029, 0.6624], [0.1029, 0.6343],
        [0.1129, 0.6598], [0.1357, 0.6419], [0.1757, 0.665], [0.2114, 0.6407], [0.2193, 0.6164], [0.2271, 0.6394],
        [0.2643, 0.6394], [0.3, 0.6624], [0.2936, 0.7059], [0.3143, 0.7289], [0.3229, 0.7545], [0.3386, 0.7762],
        [0.3307, 0.8082], [0.32, 0.844], [0.3229, 0.8645], [0.3471, 0.9079], [0.3414, 0.9412], [0.33, 0.9821],
        [0.3286, 1], [0, 1],
      ],
    },
    {
      label: "No tower can stand on the sand pit",
      points: [
        [0.4757, 0.5754], [0.4929, 0.5307], [0.5036, 0.5179], [0.5129, 0.5217], [0.55, 0.4962], [0.56, 0.5141],
        [0.57, 0.5269], [0.5986, 0.5243], [0.6086, 0.5141], [0.6186, 0.5269], [0.6643, 0.5345], [0.6843, 0.532],
        [0.69, 0.5269], [0.72, 0.5115], [0.7529, 0.5396], [0.7586, 0.5601], [0.7643, 0.5908], [0.7757, 0.6164],
        [0.7843, 0.6547], [0.7786, 0.6905], [0.7857, 0.7315], [0.7729, 0.7698], [0.74, 0.7749], [0.7286, 0.7737],
        [0.6786, 0.7801], [0.6729, 0.7928], [0.6671, 0.7826], [0.6329, 0.7749], [0.6043, 0.7724], [0.5843, 0.7519],
        [0.5571, 0.711], [0.55, 0.688], [0.5543, 0.6701], [0.5243, 0.6573], [0.5086, 0.6803], [0.4886, 0.6547],
        [0.4814, 0.601],
      ],
    },
    {
      label: "The north wall",
      points: [
        [0, 0], [0.1307, 0], [0.1307, 0.1164], [0, 0.1164],
      ],
    },
    {
      label: "The north wall",
      points: [
        [0.2693, 0], [1, 0], [1, 0.1164], [0.2693, 0.1164],
      ],
    },
    {
      label: "The north door",
      points: [
        [0.1307, 0], [0.2693, 0], [0.2693, 0.1381], [0.1307, 0.1381],
      ],
    },
  ],
  startCrystals: 760,
  defenders: [...W7_LEVEL3.defenders, 'ion'],
  // The first specialty of the Arc Lance, the Gamma Ray and the Ion Beam opens in World 8 (S-144 reward rule).
  lockedSpecs: { arclance: 'a', gammaray: 'a', ion: 'a' },
  // The Chrono Tower does two fifths of its harm here, as at Gilded Crypt. Its slow is unchanged.
  trapPower: { chrono: 0.4 },
  waves: W7_L4_WAVES,
  wavesByDifficulty: { easy: W7_L4_WAVES_EASY, normal: W7_L4_WAVES_NORMAL },
  // S-421: health from the smart plans on the traced map (Dec 24; Expert judged with a 95% reader), and 10% more creatures
  // on Expert (Mr. Scott's rule for World 7). Do not change without Claude.
  balance: { easy: 0.2, normal: 0.28, hard: 0.38, expert: 0.4 },
  countScale: { expert: 1.1 },
  enemiesSummary: 'Sand Wraiths that shots go past, and hidden Shadow Twins that split',
};

// ---------------------------------------------------------------------------
// S-434 (Claude, Dec 24): World 7 · Level 5, Keeper Throne, the World 7 boss level. The boss review: every word part of World 7.
// Four locks, one for each level of the world (lockGroups): -ed (Vault Gate: -s, -es, -ed, -ing); -ly (Rune Hall: -er, -est, -ly,
// -ful, -less, -ness, -ment); re- (Gilded Crypt: un-, re-, pre-, dis-, mis-); -tion and -sion (Shifting Sands: -tion, -sion, -ture,
// -able, -ible and the roots). Every word and rune comes from W7-L1 to W7-L4 with the same tiles, tap choices, speech rule and
// clip, so they are picked from those banks by name. Do not add, drop or change a word without Claude. Until the World batch it
// borrows Shifting Sands' map, towers, waves and health (stand-in).
// ---------------------------------------------------------------------------
export const W7_L5_REAL_WORDS: WordEntry[] = pickWords(
  [...W7_L1_REAL_WORDS, ...W7_L2_REAL_WORDS, ...W7_L3_REAL_WORDS, ...W7_L4_REAL_WORDS],
  [
  'matches', 'branches', 'signals', 'limits', 'establishes', 'collected', 'protected', 'stopped',
  'finished', 'attacked', 'planned', 'planning', 'hoping', 'exploding', 'connecting', 'expanding',
  'strongest', 'happier', 'defender', 'explorer', 'suddenly', 'completely', 'exactly', 'instantly',
  'powerful', 'successful', 'fearless', 'regardless', 'darkness', 'happiness', 'agreement', 'development',
  'unexpected', 'unfinished', 'unlimited', 'unstable', 'reconnect', 'reconstruct', 'reappear', 'recharge',
  'prevent', 'prepare', 'prehistoric', 'prepayment', 'disappear', 'disconnect', 'mislead', 'misunderstand',
  'protection', 'construction', 'explosion', 'expansion', 'structure', 'adventure', 'creature', 'fracture',
  'predictable', 'remarkable', 'invisible', 'flexible', 'inspect', 'interrupt', 'contradict', 'distract',
  ]
);

export const W7_L5_RUNES: WordEntry[] = pickWords(
  [...W7_L1_RUNES, ...W7_L2_RUNES, ...W7_L3_RUNES, ...W7_L4_RUNES],
  [
  'plishes', 'spoited', 'flimping', 'zumpest', 'zockly', 'vumpful', 'unzump', 'rechib',
  'misplish', 'flimption', 'zockture', 'prestruct',
  ]
);

export const W7_L5_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Keeper Throne',
    subtitle: 'World 7 · Level 5 Opening',
    beats: [
      {
        id: 'w7-l05-open-v1-1',
        image: '/src/assets/images/cutscene_w7_l5_opening_r1_1798656427000.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The last door of the vault. The Keeper sits on its throne, and the rift glows behind it. Use every word part you know, and hold the camp.',
        ],
        accent: 'cyan',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'The Vault Is Quiet',
    subtitle: 'World 7 · Level 5 Victory',
    beats: [
      {
        id: 'w7-l05-vic-v1-1',
        image: '/src/assets/images/cutscene_w3_l1_victory_1795720712044.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The Keeper has fallen, and the rift is shut. The vault is quiet at last.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Camp Fell',
    subtitle: 'World 7 · Level 5 Defeat',
    beats: [
      {
        id: 'w7-l05-def-v1-1',
        image: '/src/assets/images/cutscene_w7_defeat_r1_1798656428401.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the camp. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

// S-438 (Claude, Dec 24): Keeper Throne waves. The first Vault Drake comes alone at the end of Wave 1. The Vault Keeper walks in
// Wave 7 only when it is the Final Wave (finalOnly), with Vault Drakes right behind it. Easy has its own list (0.6 of the counts),
// and so has Normal (one Vault Drake in Waves 3 and 4). Source: tools/power-plan/step9w7l5/waves_traced.json in the director's
// repo. Do not change without Claude.
export const W7_L5_WAVES: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'tombswarm', count: 6, gap: 0.4 },
      { type: 'vaultguardian', count: 2, gap: 1.8, delay: 2.2 },
      { type: 'vaultdrake', count: 1, gap: 0.9, delay: 10.4 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'sandwraith', count: 2, gap: 0.9 },
      { type: 'jettrooper', count: 4, gap: 0.6, delay: 2.2 },
      { type: 'glyphwisp', count: 2, gap: 0.5, delay: 4.4 },
      { type: 'gildedbeetle', count: 1, gap: 1.9, delay: 6.6 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'runegolem', count: 1, gap: 2 },
      { type: 'shadowtwin', count: 2, gap: 1, delay: 2.2 },
      { type: 'vaultdrake', count: 2, gap: 0.9, delay: 4.4 },
      { type: 'gildedbeetle', count: 2, gap: 1.9, delay: 6.6 },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'sandwraith', count: 2, gap: 0.9 },
      { type: 'crystalspider', count: 2, gap: 0.9, delay: 2.2 },
      { type: 'gundrone', count: 5, gap: 0.7, delay: 4.4 },
      { type: 'vaultguardian', count: 2, gap: 1.8, delay: 6.6 },
      { type: 'vaultdrake', count: 2, gap: 0.9, delay: 8.8 },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'vaultdrake', count: 2, gap: 0.9 },
      { type: 'shadowtwin', count: 2, gap: 1, delay: 2.2 },
      { type: 'gildedbeetle', count: 2, gap: 1.9, delay: 4.4 },
      { type: 'tombswarm', count: 8, gap: 0.4, delay: 6.6 },
      { type: 'runegolem', count: 1, gap: 2, delay: 8.8 },
      { type: 'jettrooper', count: 4, gap: 0.6, delay: 11 },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'sandwraith', count: 3, gap: 0.9 },
      { type: 'shadowtwin', count: 3, gap: 1, delay: 2.2 },
      { type: 'crystalspider', count: 2, gap: 0.9, delay: 4.4 },
      { type: 'vaultdrake', count: 2, gap: 0.9, delay: 6.6 },
      { type: 'vaultguardian', count: 2, gap: 1.8, delay: 8.8 },
      { type: 'gundrone', count: 5, gap: 0.7, delay: 11 },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'gildedbeetle', count: 3, gap: 1.9 },
      { type: 'sandwraith', count: 3, gap: 0.9, delay: 2.2 },
      { type: 'runegolem', count: 1, gap: 2, delay: 4.4 },
      { type: 'shadowtwin', count: 3, gap: 1, delay: 6.6 },
      { type: 'vaultkeeper', count: 1, gap: 1, delay: 8.8, finalOnly: true },
      { type: 'vaultdrake', count: 3, gap: 0.9, delay: 10.8 },
      { type: 'jettrooper', count: 4, gap: 0.6, delay: 13.2 },
    ],
  },
];

export const W7_L5_WAVES_EASY: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'tombswarm', count: 4, gap: 0.4 },
      { type: 'vaultguardian', count: 1, gap: 1.8, delay: 2.2 },
      { type: 'vaultdrake', count: 1, gap: 0.9, delay: 10.4 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'sandwraith', count: 1, gap: 0.9 },
      { type: 'jettrooper', count: 2, gap: 0.6, delay: 2.2 },
      { type: 'glyphwisp', count: 1, gap: 0.5, delay: 4.4 },
      { type: 'gildedbeetle', count: 1, gap: 1.9, delay: 6.6 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'runegolem', count: 1, gap: 2 },
      { type: 'shadowtwin', count: 1, gap: 1, delay: 2.2 },
      { type: 'vaultdrake', count: 1, gap: 0.9, delay: 4.4 },
      { type: 'gildedbeetle', count: 1, gap: 1.9, delay: 6.6 },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'sandwraith', count: 1, gap: 0.9 },
      { type: 'crystalspider', count: 1, gap: 0.9, delay: 2.2 },
      { type: 'gundrone', count: 3, gap: 0.7, delay: 4.4 },
      { type: 'vaultguardian', count: 1, gap: 1.8, delay: 6.6 },
      { type: 'vaultdrake', count: 1, gap: 0.9, delay: 8.8 },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'vaultdrake', count: 2, gap: 0.9 },
      { type: 'shadowtwin', count: 1, gap: 1, delay: 2.2 },
      { type: 'gildedbeetle', count: 1, gap: 1.9, delay: 4.4 },
      { type: 'tombswarm', count: 5, gap: 0.4, delay: 6.6 },
      { type: 'runegolem', count: 1, gap: 2, delay: 8.8 },
      { type: 'jettrooper', count: 2, gap: 0.6, delay: 11 },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'sandwraith', count: 2, gap: 0.9 },
      { type: 'shadowtwin', count: 2, gap: 1, delay: 2.2 },
      { type: 'crystalspider', count: 1, gap: 0.9, delay: 4.4 },
      { type: 'vaultdrake', count: 2, gap: 0.9, delay: 6.6 },
      { type: 'vaultguardian', count: 1, gap: 1.8, delay: 8.8 },
      { type: 'gundrone', count: 3, gap: 0.7, delay: 11 },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'gildedbeetle', count: 2, gap: 1.9 },
      { type: 'sandwraith', count: 2, gap: 0.9, delay: 2.2 },
      { type: 'runegolem', count: 1, gap: 2, delay: 4.4 },
      { type: 'shadowtwin', count: 2, gap: 1, delay: 6.6 },
      { type: 'vaultkeeper', count: 1, gap: 1, delay: 8.8, finalOnly: true },
      { type: 'vaultdrake', count: 2, gap: 0.9, delay: 10.8 },
      { type: 'jettrooper', count: 2, gap: 0.6, delay: 13.2 },
    ],
  },
];

export const W7_L5_WAVES_NORMAL: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'tombswarm', count: 6, gap: 0.4 },
      { type: 'vaultguardian', count: 2, gap: 1.8, delay: 2.2 },
      { type: 'vaultdrake', count: 1, gap: 0.9, delay: 10.4 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'sandwraith', count: 2, gap: 0.9 },
      { type: 'jettrooper', count: 4, gap: 0.6, delay: 2.2 },
      { type: 'glyphwisp', count: 2, gap: 0.5, delay: 4.4 },
      { type: 'gildedbeetle', count: 1, gap: 1.9, delay: 6.6 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'runegolem', count: 1, gap: 2 },
      { type: 'shadowtwin', count: 2, gap: 1, delay: 2.2 },
      { type: 'vaultdrake', count: 1, gap: 0.9, delay: 4.4 },
      { type: 'gildedbeetle', count: 2, gap: 1.9, delay: 6.6 },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'sandwraith', count: 2, gap: 0.9 },
      { type: 'crystalspider', count: 2, gap: 0.9, delay: 2.2 },
      { type: 'gundrone', count: 5, gap: 0.7, delay: 4.4 },
      { type: 'vaultguardian', count: 2, gap: 1.8, delay: 6.6 },
      { type: 'vaultdrake', count: 1, gap: 0.9, delay: 8.8 },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'vaultdrake', count: 2, gap: 0.9 },
      { type: 'shadowtwin', count: 2, gap: 1, delay: 2.2 },
      { type: 'gildedbeetle', count: 2, gap: 1.9, delay: 4.4 },
      { type: 'tombswarm', count: 8, gap: 0.4, delay: 6.6 },
      { type: 'runegolem', count: 1, gap: 2, delay: 8.8 },
      { type: 'jettrooper', count: 4, gap: 0.6, delay: 11 },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'sandwraith', count: 3, gap: 0.9 },
      { type: 'shadowtwin', count: 3, gap: 1, delay: 2.2 },
      { type: 'crystalspider', count: 2, gap: 0.9, delay: 4.4 },
      { type: 'vaultdrake', count: 2, gap: 0.9, delay: 6.6 },
      { type: 'vaultguardian', count: 2, gap: 1.8, delay: 8.8 },
      { type: 'gundrone', count: 5, gap: 0.7, delay: 11 },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'gildedbeetle', count: 3, gap: 1.9 },
      { type: 'sandwraith', count: 3, gap: 0.9, delay: 2.2 },
      { type: 'runegolem', count: 1, gap: 2, delay: 4.4 },
      { type: 'shadowtwin', count: 3, gap: 1, delay: 6.6 },
      { type: 'vaultkeeper', count: 1, gap: 1, delay: 8.8, finalOnly: true },
      { type: 'vaultdrake', count: 3, gap: 0.9, delay: 10.8 },
      { type: 'jettrooper', count: 4, gap: 0.6, delay: 13.2 },
    ],
  },
];

export const W7_LEVEL5: LevelConfig = {
  ...W7_LEVEL4,
  id: 'w7-l5',
  num: 5,
  name: 'Keeper Throne',
  headline: 'Hold Keeper Throne',
  description:
    'The throne room at the heart of the vault. One door, and one road with a long stretch across the room. Hold the camp while you read words with every part you know.',
  wordsSummary: 'every word part of the vault: plan|ned, sud|den|ly, re|charge, pro|tec|tion, plus runes',
  rewardSummary: 'The vault is quiet. World 7 complete',
  nextLevelId: 'w8-l1', // S-448
  vowels: ['ed', 'ly', 're', 'tion_sion'],
  lockGroups: { s_es: 'ed', ing: 'ed', er_est: 'ly', ful_less: 'ly', ness_ment: 'ly', un: 're', pre: 're', dis_mis: 're', ture: 'tion_sion', able: 'tion_sion', roots: 'tion_sion' },
  runeRate: 0.15,
  realWords: W7_L5_REAL_WORDS,
  runes: W7_L5_RUNES,
  cutscenes: W7_L5_CUTSCENES,
  // S-438: the Keeper Throne map, traced from the painting (Dec 24). One rift, the door behind the throne, and one road: down the
  // throne steps, across the room in one long stretch, and round two bends to the camp (the Rift Anchor). The north wall, the
  // throne steps and the sunken floor are no-build. Do not change a point without Claude.
  backdropImage: '/src/assets/images/map_w7_l5_keeper_throne_1798154550000.jpg',
  pathUv: [
    [0.5, 0.0639], [0.5, 0.2096], [0.4812, 0.243], [0.425, 0.243], [0.335, 0.243], [0.2788, 0.243],
    [0.26, 0.2763], [0.26, 0.427], [0.2788, 0.4604], [0.335, 0.4604], [0.6657, 0.4604], [0.722, 0.4604],
    [0.7407, 0.4937], [0.7407, 0.6483], [0.722, 0.6816], [0.578, 0.6816], [0.5593, 0.7149], [0.5593, 0.8452],
    [0.578, 0.8785], [0.6786, 0.8785],
  ],
  extraPathsUv: [],
  riftUv: [0.5, 0.0639],
  extraRiftsUv: [],
  campUv: [0.6786, 0.8785],
  wardenUv: [0.615, 0.953],
  noBuildPolys: [
    {
      label: "No tower can stand on the sunken floor",
      points: [
        [0, 0.7545], [0.0214, 0.7621], [0.0429, 0.7673], [0.0714, 0.7481], [0.0964, 0.7136], [0.1179, 0.7315],
        [0.1357, 0.7136], [0.15, 0.7545], [0.1786, 0.7647], [0.1914, 0.7072], [0.2036, 0.7647], [0.2143, 0.7992],
        [0.2357, 0.8184], [0.2643, 0.8312], [0.275, 0.8593], [0.2857, 0.8824], [0.3143, 0.9015], [0.3321, 0.9271],
        [0.3414, 0.9527], [0.3357, 1], [0, 1],
      ],
    },
    {
      label: "The north wall",
      points: [
        [0, 0], [1, 0], [1, 0.1381], [0, 0.1381],
      ],
    },
    {
      label: "No tower can stand on the throne steps",
      points: [
        [0.3807, 0.1279], [0.6229, 0.1279], [0.6229, 0.2123], [0.3807, 0.2123],
      ],
    },
  ],
  startCrystals: 880,
  defenders: [...W7_LEVEL4.defenders, 'phasesniper'],
  // The first specialty of the Arc Lance, the Gamma Ray, the Ion Beam and the Phase Sniper opens in World 8 (S-144 reward rule).
  lockedSpecs: { arclance: 'a', gammaray: 'a', ion: 'a', phasesniper: 'a' },
  // The Chrono Tower does two fifths of its harm here, as at Gilded Crypt and Shifting Sands. Its slow is unchanged.
  trapPower: { chrono: 0.4 },
  waves: W7_L5_WAVES,
  wavesByDifficulty: { easy: W7_L5_WAVES_EASY, normal: W7_L5_WAVES_NORMAL },
  // S-438: health from the smart plans on the traced map (Dec 24; Expert judged with a 95% reader), and 10% more creatures
  // on Expert (Mr. Scott's rule for World 7). Do not change without Claude.
  balance: { easy: 0.2, normal: 0.32, hard: 0.36, expert: 0.38 },
  countScale: { expert: 1.1 },
  enemiesSummary: 'Vault Drakes that shots go past, and the Vault Keeper that turns to sand',
};

// ---------------------------------------------------------------------------
// S-448 (Claude, Dec 25): World 8 · Level 1, Rift Edge. Latin prefixes: con- and com-, in- and im-, ex- and sub-, inter- and trans-
// (S-447). The prefix is always the first tile, and inter- is one tile; a longer base is split into its beats (sub | ma | rine).
// The sounds come from src/data/latinWords.ts. Runes are tap only (noSpeak). Rows written by tools/studio-tests/w8l1_list.py in the
// director's repo: do not add, drop or change a row without Claude. Until the World batch it borrows Shifting Sands' map, towers,
// waves and health (stand-in).
// ---------------------------------------------------------------------------
export const W8_L1_REAL_WORDS: WordEntry[] = [
  { w: 'connect', kind: 'real', pattern: 'con_com', tiles: ['con', 'nect'], targetTileIdx: 1, options: ['reconnect', 'condense'], es: 'conectar', cognate: true },
  { w: 'conclude', kind: 'real', pattern: 'con_com', tiles: ['con', 'clude'], targetTileIdx: 1, options: ['include', 'consult'], es: 'concluir', cognate: true },
  { w: 'consult', kind: 'real', pattern: 'con_com', tiles: ['con', 'sult'], targetTileIdx: 1, options: ['insult', 'condense'], es: 'consultar', cognate: true },
  { w: 'confuse', kind: 'real', pattern: 'con_com', tiles: ['con', 'fuse'], targetTileIdx: 1, options: ['refuse', 'conclude'], es: 'confundir', cognate: true },
  { w: 'convince', kind: 'real', pattern: 'con_com', tiles: ['con', 'vince'], targetTileIdx: 1, options: ['condense', 'consult'], es: 'convencer', cognate: true },
  { w: 'condense', kind: 'real', pattern: 'con_com', tiles: ['con', 'dense'], targetTileIdx: 1, options: ['dense', 'convince'], es: 'condensar', cognate: true },
  { w: 'concrete', kind: 'real', pattern: 'con_com', tiles: ['con', 'crete'], targetTileIdx: 1, options: ['complete', 'conclude'], es: 'concreto', cognate: true },
  { w: 'contain', kind: 'real', pattern: 'con_com', tiles: ['con', 'tain'], targetTileIdx: 1, options: ['retain', 'confuse'], es: 'contener', cognate: true },
  { w: 'combine', kind: 'real', pattern: 'con_com', tiles: ['com', 'bine'], targetTileIdx: 1, options: ['confine', 'compete'], es: 'combinar', cognate: true },
  { w: 'compare', kind: 'real', pattern: 'con_com', tiles: ['com', 'pare'], targetTileIdx: 1, options: ['prepare', 'complain'], es: 'comparar', cognate: true },
  { w: 'complete', kind: 'real', pattern: 'con_com', tiles: ['com', 'plete'], targetTileIdx: 1, options: ['concrete', 'complain'], es: 'completo o completar', cognate: true },
  { w: 'compete', kind: 'real', pattern: 'con_com', tiles: ['com', 'pete'], targetTileIdx: 1, options: ['complete', 'compute'], es: 'competir', cognate: true },
  { w: 'compute', kind: 'real', pattern: 'con_com', tiles: ['com', 'pute'], targetTileIdx: 1, options: ['dispute', 'compete'], es: 'calcular' },
  { w: 'command', kind: 'real', pattern: 'con_com', tiles: ['com', 'mand'], targetTileIdx: 1, options: ['demand', 'commit'], es: 'ordenar o mandar' },
  { w: 'commit', kind: 'real', pattern: 'con_com', tiles: ['com', 'mit'], targetTileIdx: 1, options: ['submit', 'command'], es: 'comprometerse' },
  { w: 'complain', kind: 'real', pattern: 'con_com', tiles: ['com', 'plain'], targetTileIdx: 1, options: ['explain', 'complete'], es: 'quejarse' },
  { w: 'include', kind: 'real', pattern: 'in_im', tiles: ['in', 'clude'], targetTileIdx: 1, options: ['exclude', 'inflate'], es: 'incluir', cognate: true },
  { w: 'invent', kind: 'real', pattern: 'in_im', tiles: ['in', 'vent'], targetTileIdx: 1, options: ['prevent', 'inspect'], es: 'inventar', cognate: true },
  { w: 'inflate', kind: 'real', pattern: 'in_im', tiles: ['in', 'flate'], targetTileIdx: 1, options: ['deflate', 'inhale'], es: 'inflar', cognate: true },
  { w: 'inhale', kind: 'real', pattern: 'in_im', tiles: ['in', 'hale'], targetTileIdx: 1, options: ['exhale', 'inflate'], es: 'inhalar', cognate: true },
  { w: 'inspect', kind: 'real', pattern: 'in_im', tiles: ['in', 'spect'], targetTileIdx: 1, options: ['respect', 'invent'], es: 'inspeccionar', cognate: true },
  { w: 'inactive', kind: 'real', pattern: 'in_im', tiles: ['in', 'ac', 'tive'], targetTileIdx: 1, options: ['active', 'indirect'], es: 'inactivo', cognate: true },
  { w: 'indirect', kind: 'real', pattern: 'in_im', tiles: ['in', 'di', 'rect'], targetTileIdx: 1, options: ['direct', 'inactive'], es: 'indirecto', cognate: true },
  { w: 'invisible', kind: 'real', pattern: 'in_im', tiles: ['in', 'vis', 'ible'], targetTileIdx: 1, options: ['visible', 'incredible'], es: 'invisible', cognate: true },
  { w: 'import', kind: 'real', pattern: 'in_im', tiles: ['im', 'port'], targetTileIdx: 1, options: ['export', 'impact'], es: 'importar', cognate: true },
  { w: 'impress', kind: 'real', pattern: 'in_im', tiles: ['im', 'press'], targetTileIdx: 1, options: ['express', 'impose'], es: 'impresionar' },
  { w: 'impossible', kind: 'real', pattern: 'in_im', tiles: ['im', 'poss', 'ible'], targetTileIdx: 1, options: ['possible', 'impolite'], es: 'imposible', cognate: true },
  { w: 'imperfect', kind: 'real', pattern: 'in_im', tiles: ['im', 'per', 'fect'], targetTileIdx: 1, options: ['perfect', 'impolite'], es: 'imperfecto', cognate: true },
  { w: 'impolite', kind: 'real', pattern: 'in_im', tiles: ['im', 'po', 'lite'], targetTileIdx: 1, options: ['polite', 'imperfect'], es: 'descortés' },
  { w: 'impact', kind: 'real', pattern: 'in_im', tiles: ['im', 'pact'], targetTileIdx: 1, options: ['pact', 'import'], es: 'impacto', cognate: true },
  { w: 'impose', kind: 'real', pattern: 'in_im', tiles: ['im', 'pose'], targetTileIdx: 1, options: ['expose', 'impress'], es: 'imponer', cognate: true },
  { w: 'impulse', kind: 'real', pattern: 'in_im', tiles: ['im', 'pulse'], targetTileIdx: 1, options: ['pulse', 'impact'], es: 'impulso', cognate: true },
  { w: 'exhale', kind: 'real', pattern: 'ex_sub', tiles: ['ex', 'hale'], targetTileIdx: 1, options: ['inhale', 'explode'], es: 'exhalar', cognate: true },
  { w: 'expand', kind: 'real', pattern: 'ex_sub', tiles: ['ex', 'pand'], targetTileIdx: 1, options: ['extend', 'expel'], es: 'expandir', cognate: true },
  { w: 'extend', kind: 'real', pattern: 'ex_sub', tiles: ['ex', 'tend'], targetTileIdx: 1, options: ['intend', 'expand'], es: 'extender', cognate: true },
  { w: 'explode', kind: 'real', pattern: 'ex_sub', tiles: ['ex', 'plode'], targetTileIdx: 1, options: ['implode', 'exclaim'], es: 'explotar', cognate: true },
  { w: 'exclude', kind: 'real', pattern: 'ex_sub', tiles: ['ex', 'clude'], targetTileIdx: 1, options: ['include', 'exclaim'], es: 'excluir', cognate: true },
  { w: 'exclaim', kind: 'real', pattern: 'ex_sub', tiles: ['ex', 'claim'], targetTileIdx: 1, options: ['claim', 'exclude'], es: 'exclamar', cognate: true },
  { w: 'export', kind: 'real', pattern: 'ex_sub', tiles: ['ex', 'port'], targetTileIdx: 1, options: ['import', 'expel'], es: 'exportar', cognate: true },
  { w: 'expel', kind: 'real', pattern: 'ex_sub', tiles: ['ex', 'pel'], targetTileIdx: 1, options: ['compel', 'expand'], es: 'expulsar', cognate: true },
  { w: 'submarine', kind: 'real', pattern: 'ex_sub', tiles: ['sub', 'ma', 'rine'], targetTileIdx: 1, options: ['marine', 'submerge'], es: 'submarino', cognate: true },
  { w: 'submerge', kind: 'real', pattern: 'ex_sub', tiles: ['sub', 'merge'], targetTileIdx: 1, options: ['merge', 'submarine'], es: 'sumergir', cognate: true },
  { w: 'subtract', kind: 'real', pattern: 'ex_sub', tiles: ['sub', 'tract'], targetTileIdx: 1, options: ['distract', 'submit'], es: 'restar' },
  { w: 'subway', kind: 'real', pattern: 'ex_sub', tiles: ['sub', 'way'], targetTileIdx: 1, options: ['way', 'subset'], es: 'metro' },
  { w: 'submit', kind: 'real', pattern: 'ex_sub', tiles: ['sub', 'mit'], targetTileIdx: 1, options: ['commit', 'subset'], es: 'entregar' },
  { w: 'subzero', kind: 'real', pattern: 'ex_sub', tiles: ['sub', 'ze', 'ro'], targetTileIdx: 1, options: ['zero', 'subtitle'], es: 'bajo cero' },
  { w: 'subset', kind: 'real', pattern: 'ex_sub', tiles: ['sub', 'set'], targetTileIdx: 1, options: ['reset', 'submit'], es: 'subconjunto', cognate: true },
  { w: 'subtitle', kind: 'real', pattern: 'ex_sub', tiles: ['sub', 'ti', 'tle'], targetTileIdx: 1, options: ['title', 'subzero'], es: 'subtítulo', cognate: true },
  { w: 'interact', kind: 'real', pattern: 'inter_trans', tiles: ['inter', 'act'], targetTileIdx: 1, options: ['react', 'interject'], es: 'interactuar', cognate: true },
  { w: 'intersect', kind: 'real', pattern: 'inter_trans', tiles: ['inter', 'sect'], targetTileIdx: 1, options: ['insect', 'intercept'], es: 'cruzarse' },
  { w: 'interlock', kind: 'real', pattern: 'inter_trans', tiles: ['inter', 'lock'], targetTileIdx: 1, options: ['unlock', 'internet'], es: 'entrelazar' },
  { w: 'internet', kind: 'real', pattern: 'inter_trans', tiles: ['inter', 'net'], targetTileIdx: 1, options: ['net', 'interact'], es: 'internet', cognate: true },
  { w: 'intercept', kind: 'real', pattern: 'inter_trans', tiles: ['inter', 'cept'], targetTileIdx: 1, options: ['concept', 'intersect'], es: 'interceptar', cognate: true },
  { w: 'interstate', kind: 'real', pattern: 'inter_trans', tiles: ['inter', 'state'], targetTileIdx: 1, options: ['state', 'interact'], es: 'entre estados' },
  { w: 'interrupt', kind: 'real', pattern: 'inter_trans', tiles: ['inter', 'rupt'], targetTileIdx: 1, options: ['erupt', 'interact'], es: 'interrumpir', cognate: true },
  { w: 'interject', kind: 'real', pattern: 'inter_trans', tiles: ['inter', 'ject'], targetTileIdx: 1, options: ['reject', 'intersect'], es: 'interponer' },
  { w: 'transport', kind: 'real', pattern: 'inter_trans', tiles: ['trans', 'port'], targetTileIdx: 1, options: ['import', 'transform'], es: 'transportar', cognate: true },
  { w: 'transform', kind: 'real', pattern: 'inter_trans', tiles: ['trans', 'form'], targetTileIdx: 1, options: ['perform', 'transport'], es: 'transformar', cognate: true },
  { w: 'transmit', kind: 'real', pattern: 'inter_trans', tiles: ['trans', 'mit'], targetTileIdx: 1, options: ['submit', 'transplant'], es: 'transmitir', cognate: true },
  { w: 'translate', kind: 'real', pattern: 'inter_trans', tiles: ['trans', 'late'], targetTileIdx: 1, options: ['relate', 'transplant'], es: 'traducir' },
  { w: 'transfer', kind: 'real', pattern: 'inter_trans', tiles: ['trans', 'fer'], targetTileIdx: 1, options: ['prefer', 'transform'], es: 'transferir', cognate: true },
  { w: 'transplant', kind: 'real', pattern: 'inter_trans', tiles: ['trans', 'plant'], targetTileIdx: 1, options: ['plant', 'translate'], es: 'trasplantar', cognate: true },
  { w: 'transaction', kind: 'real', pattern: 'inter_trans', tiles: ['trans', 'ac', 'tion'], targetTileIdx: 1, options: ['action', 'transplant'], es: 'transacción', cognate: true },
  { w: 'transit', kind: 'real', pattern: 'inter_trans', tiles: ['trans', 'it'], targetTileIdx: 1, options: ['transmit', 'transfer'], es: 'tránsito', cognate: true },
];

export const W8_L1_RUNES: WordEntry[] = [
  { w: 'conflimp', kind: 'rune', pattern: 'con_com', tiles: ['con', 'flimp'], targetTileIdx: 1, options: ['reflimp', 'convump'], azureRef: 'conflimp', noSpeak: true },
  { w: 'comblap', kind: 'rune', pattern: 'con_com', tiles: ['com', 'blap'], targetTileIdx: 1, options: ['unblap', 'convump'], azureRef: 'comblap', noSpeak: true },
  { w: 'convump', kind: 'rune', pattern: 'con_com', tiles: ['con', 'vump'], targetTileIdx: 1, options: ['prevump', 'conflimp'], azureRef: 'convump', noSpeak: true },
  { w: 'inshog', kind: 'rune', pattern: 'in_im', tiles: ['in', 'shog'], targetTileIdx: 1, options: ['unshog', 'inchib'], azureRef: 'inshog', noSpeak: true },
  { w: 'implish', kind: 'rune', pattern: 'in_im', tiles: ['im', 'plish'], targetTileIdx: 1, options: ['misplish', 'inshog'], azureRef: 'implish', noSpeak: true },
  { w: 'inchib', kind: 'rune', pattern: 'in_im', tiles: ['in', 'chib'], targetTileIdx: 1, options: ['rechib', 'inshog'], azureRef: 'inchib', noSpeak: true },
  { w: 'exclug', kind: 'rune', pattern: 'ex_sub', tiles: ['ex', 'clug'], targetTileIdx: 1, options: ['disclug', 'exvump'], azureRef: 'exclug', noSpeak: true },
  { w: 'subflotch', kind: 'rune', pattern: 'ex_sub', tiles: ['sub', 'flotch'], targetTileIdx: 1, options: ['disflotch', 'exclug'], azureRef: 'subflotch', noSpeak: true },
  { w: 'exvump', kind: 'rune', pattern: 'ex_sub', tiles: ['ex', 'vump'], targetTileIdx: 1, options: ['prevump', 'exclug'], azureRef: 'exvump', noSpeak: true },
  { w: 'interzump', kind: 'rune', pattern: 'inter_trans', tiles: ['inter', 'zump'], targetTileIdx: 1, options: ['unzump', 'interflimp'], azureRef: 'interzump', noSpeak: true },
  { w: 'transblap', kind: 'rune', pattern: 'inter_trans', tiles: ['trans', 'blap'], targetTileIdx: 1, options: ['unblap', 'interzump'], azureRef: 'transblap', noSpeak: true },
  { w: 'interflimp', kind: 'rune', pattern: 'inter_trans', tiles: ['inter', 'flimp'], targetTileIdx: 1, options: ['reflimp', 'interzump'], azureRef: 'interflimp', noSpeak: true },
];

export const W8_L1_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Rift Edge',
    subtitle: 'World 8 · Level 1 Opening',
    beats: [
      {
        id: 'w8-l01-open-v1-1',
        image: '/src/assets/images/cutscene_w8_l1_opening_r2_1798732170455.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'This is where the rifts begin. The ground is cracked open, and two roads run past the gap to our camp. The words here start with old Latin parts: con-, in-, ex-, sub-, inter- and trans-. Learn the part, and you can read a hundred words. Hold the camp.',
        ],
        accent: 'violet',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Rift Edge Held',
    subtitle: 'World 8 · Level 1 Victory',
    beats: [
      {
        id: 'w8-l01-vic-v1-1',
        image: '/src/assets/images/cutscene_w8_l1_victory_r1_1798656738392.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The edge is quiet, and the camp is safe. The rift goes deeper from here.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Camp Fell',
    subtitle: 'World 8 · Level 1 Defeat',
    beats: [
      {
        id: 'w8-l01-def-v1-1',
        image: '/src/assets/images/cutscene_w8_defeat_r1_1798732028628.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the camp. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

// S-453 (Claude, Dec 25): Rift Edge waves. path: 0 is the outside road, 1 the inside road, 'both' splits the group. The first Rift
// Wraith comes alone at the end of Wave 1, and the first Void Hulk alone at the end of Wave 2. Easy has its own list (half the
// counts). Source: tools/power-plan/step9w8l1/waves_traced.json in the director's repo. Do not change without Claude.
export const W8_L1_WAVES: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'tombswarm', count: 8, gap: 0.4, path: 'both' },
      { type: 'vaultguardian', count: 2, gap: 1.8, delay: 2.2, path: 'both' },
      { type: 'riftwraith', count: 1, gap: 1, delay: 10.4, path: 0 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'jettrooper', count: 5, gap: 0.6, path: 'both' },
      { type: 'gildedbeetle', count: 2, gap: 1.9, delay: 2.2, path: 'both' },
      { type: 'sandwraith', count: 2, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'voidhulk', count: 1, gap: 3, delay: 12.6, path: 1 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'riftwraith', count: 2, gap: 1, path: 'both' },
      { type: 'runegolem', count: 1, gap: 2, delay: 2.2, path: 0 },
      { type: 'shadowtwin', count: 2, gap: 1, delay: 4.4, path: 'both' },
      { type: 'gundrone', count: 5, gap: 0.7, delay: 6.6, path: 'both' },
      { type: 'gildedbeetle', count: 1, gap: 1.9, delay: 8.8, path: 1 },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'voidhulk', count: 1, gap: 3, path: 0 },
      { type: 'crystalspider', count: 3, gap: 0.9, delay: 2.2, path: 'both' },
      { type: 'riftwraith', count: 2, gap: 1, delay: 4.4, path: 'both' },
      { type: 'vaultdrake', count: 1, gap: 0.9, delay: 6.6, path: 1 },
      { type: 'gildedbeetle', count: 2, gap: 1.9, delay: 8.8, path: 'both' },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'riftwraith', count: 3, gap: 1, path: 'both' },
      { type: 'tombswarm', count: 10, gap: 0.4, delay: 2.2, path: 'both' },
      { type: 'shadowtwin', count: 2, gap: 1, delay: 4.4, path: 'both' },
      { type: 'voidhulk', count: 1, gap: 3, delay: 6.6, path: 0 },
      { type: 'jettrooper', count: 6, gap: 0.6, delay: 8.8, path: 'both' },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'voidhulk', count: 2, gap: 3, path: 'both' },
      { type: 'sandwraith', count: 2, gap: 0.9, delay: 2.2, path: 'both' },
      { type: 'crystalspider', count: 3, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'vaultguardian', count: 2, gap: 1.8, delay: 6.6, path: 'both' },
      { type: 'shadowtwin', count: 3, gap: 1, delay: 8.8, path: 'both' },
      { type: 'gundrone', count: 6, gap: 0.7, delay: 11, path: 'both' },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'runegolem', count: 2, gap: 2, path: 'both' },
      { type: 'riftwraith', count: 4, gap: 1, delay: 2.2, path: 'both' },
      { type: 'crystalspider', count: 3, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'voidhulk', count: 2, gap: 3, delay: 6.6, path: 'both' },
      { type: 'shadowtwin', count: 3, gap: 1, delay: 8.8, path: 'both' },
      { type: 'vaultdrake', count: 2, gap: 0.9, delay: 11, path: 'both' },
      { type: 'jettrooper', count: 6, gap: 0.6, delay: 13.2, path: 'both' },
    ],
  },
];

export const W8_L1_WAVES_EASY: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'tombswarm', count: 4, gap: 0.4, path: 'both' },
      { type: 'vaultguardian', count: 1, gap: 1.8, delay: 2.2, path: 0 },
      { type: 'riftwraith', count: 1, gap: 1, delay: 10.4, path: 0 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'jettrooper', count: 2, gap: 0.6, path: 'both' },
      { type: 'gildedbeetle', count: 1, gap: 1.9, delay: 2.2, path: 1 },
      { type: 'sandwraith', count: 1, gap: 0.9, delay: 4.4, path: 0 },
      { type: 'voidhulk', count: 1, gap: 3, delay: 12.6, path: 1 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'riftwraith', count: 1, gap: 1, path: 1 },
      { type: 'runegolem', count: 1, gap: 2, delay: 2.2, path: 0 },
      { type: 'shadowtwin', count: 1, gap: 1, delay: 4.4, path: 1 },
      { type: 'gundrone', count: 2, gap: 0.7, delay: 6.6, path: 'both' },
      { type: 'gildedbeetle', count: 1, gap: 1.9, delay: 8.8, path: 0 },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'voidhulk', count: 1, gap: 3, path: 1 },
      { type: 'crystalspider', count: 2, gap: 0.9, delay: 2.2, path: 'both' },
      { type: 'riftwraith', count: 1, gap: 1, delay: 4.4, path: 0 },
      { type: 'vaultdrake', count: 1, gap: 0.9, delay: 6.6, path: 1 },
      { type: 'gildedbeetle', count: 1, gap: 1.9, delay: 8.8, path: 0 },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'riftwraith', count: 2, gap: 1, path: 'both' },
      { type: 'tombswarm', count: 5, gap: 0.4, delay: 2.2, path: 'both' },
      { type: 'shadowtwin', count: 1, gap: 1, delay: 4.4, path: 1 },
      { type: 'voidhulk', count: 1, gap: 3, delay: 6.6, path: 0 },
      { type: 'jettrooper', count: 3, gap: 0.6, delay: 8.8, path: 'both' },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'voidhulk', count: 1, gap: 3, path: 1 },
      { type: 'sandwraith', count: 1, gap: 0.9, delay: 2.2, path: 0 },
      { type: 'crystalspider', count: 2, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'vaultguardian', count: 1, gap: 1.8, delay: 6.6, path: 1 },
      { type: 'shadowtwin', count: 2, gap: 1, delay: 8.8, path: 'both' },
      { type: 'gundrone', count: 3, gap: 0.7, delay: 11, path: 'both' },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'runegolem', count: 1, gap: 2, path: 0 },
      { type: 'riftwraith', count: 2, gap: 1, delay: 2.2, path: 'both' },
      { type: 'crystalspider', count: 2, gap: 0.9, delay: 4.4, path: 'both' },
      { type: 'voidhulk', count: 1, gap: 3, delay: 6.6, path: 1 },
      { type: 'shadowtwin', count: 2, gap: 1, delay: 8.8, path: 'both' },
      { type: 'vaultdrake', count: 1, gap: 0.9, delay: 11, path: 0 },
      { type: 'jettrooper', count: 3, gap: 0.6, delay: 13.2, path: 'both' },
    ],
  },
];

export const W8_LEVEL1: LevelConfig = {
  ...W7_LEVEL4,
  id: 'w8-l1',
  worldId: 'w8',
  num: 1,
  worldName: 'World 8: The Rift Core',
  name: 'Rift Edge',
  headline: 'Hold Rift Edge',
  description:
    'Two rifts, two roads and a glowing crack between them. Hold the camp while you read words that start with Latin prefixes.',
  wordsSummary: 'words with Latin prefixes: con|nect, im|port, sub|ma|rine, trans|port, plus runes',
  rewardSummary: 'Rift Edge held',
  nextLevelId: 'w8-l2', // S-466
  vowels: ['con_com', 'in_im', 'ex_sub', 'inter_trans'],
  runeRate: 0.15,
  realWords: W8_L1_REAL_WORDS,
  runes: W8_L1_RUNES,
  cutscenes: W8_L1_CUTSCENES,
  // S-453: the Rift Edge map, traced from the painting (Dec 25). Two rifts and two roads with the glowing crack between them. They run
  // side by side and meet only at the camp (the Rift Anchor). The crack, the open rift and the north edge are no-build. Do not change
  // a point without Claude.
  backdropImage: '/src/assets/images/map_w8_l1_rift_edge_1798226082343.jpg',
  pathUv: [
    [0.2429, 0.0921], [0.2429, 0.2275], [0.2616, 0.2609], [0.3179, 0.2609], [0.4125, 0.2609], [0.5071, 0.2609],
    [0.5634, 0.2609], [0.5821, 0.2942], [0.5821, 0.4884], [0.6009, 0.5217], [0.6571, 0.5217], [0.7236, 0.5217],
    [0.7798, 0.5217], [0.7986, 0.5551], [0.7986, 0.6551], [0.7986, 0.726], [0.7986, 0.826], [0.7798, 0.8593],
    [0.633, 0.8593], [0.596, 0.8516], [0.5264, 0.8223],
  ],
  extraPathsUv: [
    [
      [0.0321, 0.3414], [0.1769, 0.3414], [0.3217, 0.3414], [0.4664, 0.3414], [0.5227, 0.3414], [0.5414, 0.3748],
      [0.5414, 0.5651], [0.5602, 0.5985], [0.6164, 0.5985], [0.6879, 0.5985], [0.7441, 0.5985], [0.7629, 0.6318],
      [0.7629, 0.7518], [0.7441, 0.7852], [0.6116, 0.7852], [0.575, 0.7952], [0.5264, 0.8223],
    ],
  ],
  riftUv: [0.2429, 0.0921],
  extraRiftsUv: [[0.0321, 0.3414]],
  campUv: [0.5264, 0.8223],
  wardenUv: [0.47, 0.885],
  riverUv: [],
  noBuildZones: [],
  noBuildPolys: [
    {
      label: "No tower can stand on the rift edge",
      points: [
        [0, 0], [1, 0], [1, 0.0946], [0.7893, 0.0972], [0.78, 0.1151], [0.77, 0.0972],
        [0, 0.0972],
      ],
    },
    {
      label: "No tower can stand over the rift",
      points: [
        [0, 0.6074], [0.0179, 0.6266], [0.0464, 0.6266], [0.0571, 0.6138], [0.0857, 0.6036], [0.1229, 0.6074],
        [0.1429, 0.6368], [0.1714, 0.6586], [0.2, 0.6483], [0.2321, 0.6394], [0.25, 0.6483], [0.2657, 0.6777],
        [0.275, 0.7289], [0.2821, 0.7379], [0.3086, 0.7072], [0.2943, 0.7673], [0.3071, 0.7762], [0.3229, 0.7954],
        [0.3264, 0.8146], [0.3143, 0.8632], [0.3229, 0.8951], [0.3393, 0.9335], [0.3414, 1], [0, 1],
      ],
    },
    {
      label: "No tower can stand over the rift",
      points: [
        [0.2357, 0.2928], [0.5657, 0.2928], [0.5657, 0.5512], [0.785, 0.5512], [0.785, 0.8274], [0.575, 0.8274],
        [0.575, 0.8095], [0.775, 0.8095], [0.775, 0.5691], [0.5557, 0.5691], [0.5557, 0.3107], [0.2357, 0.3107],
      ],
    },
  ],
  bridgePolys: [],
  waterPolys: [],
  startCrystals: 820,
  defenders: [...W7_LEVEL5.defenders, 'photon'],
  // World 8 opens Arc Spear, Gamma Burst, Ion Storm and Ghost Round (S-144 reward rule). The Photon Cannon has both of its own.
  lockedSpecs: {},
  // The Chrono Tower does two fifths of its harm here, as in World 7. Its slow is unchanged.
  trapPower: { chrono: 0.4 },
  waves: W8_L1_WAVES,
  wavesByDifficulty: { easy: W8_L1_WAVES_EASY },
  // S-453: health from the smart plans on the traced map (Dec 25; Expert judged with a 95% reader), and 10% more creatures on
  // Expert. Do not change without Claude. S-459 (Dec 26): Hard 0.40, was 0.36 (Mr. Scott won Hard with a full Anchor; Test 205).
  balance: { easy: 0.12, normal: 0.3, hard: 0.4, expert: 0.38 },
  countScale: { expert: 1.1 },
  enemiesSummary: 'Rift Wraiths that shots go past, and slow Void Hulks with thick plates',
};

// ---------------------------------------------------------------------------
// S-466 (Claude, Dec 26): World 8 · Level 2, Null Field. Greek word parts: tele- and auto-, photo- and micro-, bio- and geo-, graph and
// -meter (S-465). The Greek part is one tile; a longer rest is split into its beats (bio | lo | gy). The sounds come from
// src/data/greekWords.ts. Runes are tap only (noSpeak). Rows written by tools/studio-tests/w8l2_list.py in the director's repo: do not
// add, drop or change a row without Claude. Until the World batch it borrows Rift Edge's map, towers, waves and health (stand-in).
// ---------------------------------------------------------------------------
export const W8_L2_REAL_WORDS: WordEntry[] = [
  { w: 'telephone', kind: 'real', pattern: 'tele_auto', tiles: ['tele', 'phone'], targetTileIdx: 0, options: ['microphone', 'telescope'], es: 'teléfono', cognate: true },
  { w: 'telegraph', kind: 'real', pattern: 'tele_auto', tiles: ['tele', 'graph'], targetTileIdx: 0, options: ['photograph', 'telegram'], es: 'telégrafo', cognate: true },
  { w: 'telescope', kind: 'real', pattern: 'tele_auto', tiles: ['tele', 'scope'], targetTileIdx: 0, options: ['microscope', 'telegraph'], es: 'telescopio', cognate: true },
  { w: 'telegram', kind: 'real', pattern: 'tele_auto', tiles: ['tele', 'gram'], targetTileIdx: 0, options: ['program', 'telephone'], es: 'telegrama', cognate: true },
  { w: 'telephoto', kind: 'real', pattern: 'tele_auto', tiles: ['tele', 'photo'], targetTileIdx: 0, options: ['photo', 'telephone'], es: 'teleobjetivo' },
  { w: 'teleport', kind: 'real', pattern: 'tele_auto', tiles: ['tele', 'port'], targetTileIdx: 0, options: ['transport', 'telegraph'], es: 'teletransportar' },
  { w: 'telecast', kind: 'real', pattern: 'tele_auto', tiles: ['tele', 'cast'], targetTileIdx: 0, options: ['cast', 'telescope'], es: 'transmisión de televisión' },
  { w: 'telepathic', kind: 'real', pattern: 'tele_auto', tiles: ['tele', 'path', 'ic'], targetTileIdx: 0, options: ['photographic', 'telephoto'], es: 'telepático', cognate: true },
  { w: 'auto', kind: 'real', pattern: 'tele_auto', tiles: ['auto'], targetTileIdx: 0, options: ['audio', 'photo'], es: 'auto o automóvil', cognate: true },
  { w: 'automatic', kind: 'real', pattern: 'tele_auto', tiles: ['auto', 'mat', 'ic'], targetTileIdx: 0, options: ['telepathic', 'automotive'], es: 'automático', cognate: true },
  { w: 'autograph', kind: 'real', pattern: 'tele_auto', tiles: ['auto', 'graph'], targetTileIdx: 0, options: ['telegraph', 'automate'], es: 'autógrafo', cognate: true },
  { w: 'autopilot', kind: 'real', pattern: 'tele_auto', tiles: ['auto', 'pi', 'lot'], targetTileIdx: 0, options: ['pilot', 'autograph'], es: 'piloto automático' },
  { w: 'automate', kind: 'real', pattern: 'tele_auto', tiles: ['auto', 'mate'], targetTileIdx: 0, options: ['automatic', 'autograph'], es: 'automatizar', cognate: true },
  { w: 'automation', kind: 'real', pattern: 'tele_auto', tiles: ['auto', 'ma', 'tion'], targetTileIdx: 0, options: ['station', 'automatic'], es: 'automatización', cognate: true },
  { w: 'automotive', kind: 'real', pattern: 'tele_auto', tiles: ['auto', 'mo', 'tive'], targetTileIdx: 0, options: ['automatic', 'automation'], es: 'automotriz', cognate: true },
  { w: 'autobiography', kind: 'real', pattern: 'tele_auto', tiles: ['auto', 'bio', 'gra', 'phy'], targetTileIdx: 0, options: ['biography', 'autograph'], es: 'autobiografía', cognate: true },
  { w: 'photo', kind: 'real', pattern: 'photo_micro', tiles: ['photo'], targetTileIdx: 0, options: ['auto', 'photon'], es: 'foto', cognate: true },
  { w: 'photon', kind: 'real', pattern: 'photo_micro', tiles: ['pho', 'ton'], targetTileIdx: 0, options: ['button', 'photo'], es: 'fotón', cognate: true },
  { w: 'photograph', kind: 'real', pattern: 'photo_micro', tiles: ['photo', 'graph'], targetTileIdx: 0, options: ['telegraph', 'photocopy'], es: 'fotografía (una foto)', cognate: true },
  { w: 'photocopy', kind: 'real', pattern: 'photo_micro', tiles: ['photo', 'cop', 'y'], targetTileIdx: 0, options: ['copy', 'photograph'], es: 'fotocopia', cognate: true },
  { w: 'photographic', kind: 'real', pattern: 'photo_micro', tiles: ['photo', 'graph', 'ic'], targetTileIdx: 0, options: ['infographic', 'photogenic'], es: 'fotográfico', cognate: true },
  { w: 'photogenic', kind: 'real', pattern: 'photo_micro', tiles: ['photo', 'gen', 'ic'], targetTileIdx: 0, options: ['photographic', 'photocopy'], es: 'fotogénico', cognate: true },
  { w: 'photography', kind: 'real', pattern: 'photo_micro', tiles: ['photo', 'gra', 'phy'], targetTileIdx: 0, options: ['geography', 'photocopy'], es: 'fotografía (el arte)', cognate: true },
  { w: 'photoelectric', kind: 'real', pattern: 'photo_micro', tiles: ['photo', 'e', 'lec', 'tric'], targetTileIdx: 0, options: ['electric', 'photographic'], es: 'fotoeléctrico', cognate: true },
  { w: 'microscope', kind: 'real', pattern: 'photo_micro', tiles: ['micro', 'scope'], targetTileIdx: 0, options: ['telescope', 'microphone'], es: 'microscopio', cognate: true },
  { w: 'microphone', kind: 'real', pattern: 'photo_micro', tiles: ['micro', 'phone'], targetTileIdx: 0, options: ['telephone', 'microscope'], es: 'micrófono', cognate: true },
  { w: 'microwave', kind: 'real', pattern: 'photo_micro', tiles: ['micro', 'wave'], targetTileIdx: 0, options: ['wave', 'microphone'], es: 'microondas', cognate: true },
  { w: 'microchip', kind: 'real', pattern: 'photo_micro', tiles: ['micro', 'chip'], targetTileIdx: 0, options: ['chip', 'microwave'], es: 'microchip', cognate: true },
  { w: 'microbe', kind: 'real', pattern: 'photo_micro', tiles: ['mi', 'crobe'], targetTileIdx: 0, options: ['globe', 'microchip'], es: 'microbio', cognate: true },
  { w: 'microfilm', kind: 'real', pattern: 'photo_micro', tiles: ['micro', 'film'], targetTileIdx: 0, options: ['film', 'microphone'], es: 'microfilme', cognate: true },
  { w: 'microscopic', kind: 'real', pattern: 'photo_micro', tiles: ['micro', 'scop', 'ic'], targetTileIdx: 0, options: ['microscope', 'microbiology'], es: 'microscópico', cognate: true },
  { w: 'microbiology', kind: 'real', pattern: 'photo_micro', tiles: ['micro', 'bio', 'lo', 'gy'], targetTileIdx: 0, options: ['biology', 'microscopic'], es: 'microbiología', cognate: true },
  { w: 'biology', kind: 'real', pattern: 'bio_geo', tiles: ['bio', 'lo', 'gy'], targetTileIdx: 0, options: ['geology', 'biography'], es: 'biología', cognate: true },
  { w: 'biography', kind: 'real', pattern: 'bio_geo', tiles: ['bio', 'gra', 'phy'], targetTileIdx: 0, options: ['geography', 'biology'], es: 'biografía', cognate: true },
  { w: 'biologist', kind: 'real', pattern: 'bio_geo', tiles: ['bio', 'lo', 'gist'], targetTileIdx: 0, options: ['geologist', 'biology'], es: 'biólogo o bióloga', cognate: true },
  { w: 'biomass', kind: 'real', pattern: 'bio_geo', tiles: ['bio', 'mass'], targetTileIdx: 0, options: ['mass', 'biometric'], es: 'biomasa', cognate: true },
  { w: 'bionic', kind: 'real', pattern: 'bio_geo', tiles: ['bio', 'nic'], targetTileIdx: 0, options: ['sonic', 'biology'], es: 'biónico', cognate: true },
  { w: 'biometric', kind: 'real', pattern: 'bio_geo', tiles: ['bio', 'met', 'ric'], targetTileIdx: 0, options: ['geometric', 'bionic'], es: 'biométrico', cognate: true },
  { w: 'biodiversity', kind: 'real', pattern: 'bio_geo', tiles: ['bio', 'di', 'ver', 'si', 'ty'], targetTileIdx: 0, options: ['diversity', 'biography'], es: 'biodiversidad', cognate: true },
  { w: 'biochemist', kind: 'real', pattern: 'bio_geo', tiles: ['bio', 'chem', 'ist'], targetTileIdx: 0, options: ['chemist', 'biologist'], es: 'bioquímico', cognate: true },
  { w: 'geology', kind: 'real', pattern: 'bio_geo', tiles: ['geo', 'lo', 'gy'], targetTileIdx: 0, options: ['biology', 'geography'], es: 'geología', cognate: true },
  { w: 'geography', kind: 'real', pattern: 'bio_geo', tiles: ['geo', 'gra', 'phy'], targetTileIdx: 0, options: ['biography', 'geometry'], es: 'geografía', cognate: true },
  { w: 'geometry', kind: 'real', pattern: 'bio_geo', tiles: ['geo', 'me', 'try'], targetTileIdx: 0, options: ['geometric', 'geography'], es: 'geometría', cognate: true },
  { w: 'geologist', kind: 'real', pattern: 'bio_geo', tiles: ['geo', 'lo', 'gist'], targetTileIdx: 0, options: ['biologist', 'geology'], es: 'geólogo o geóloga', cognate: true },
  { w: 'geothermal', kind: 'real', pattern: 'bio_geo', tiles: ['geo', 'ther', 'mal'], targetTileIdx: 0, options: ['thermal', 'geometric'], es: 'geotérmico', cognate: true },
  { w: 'geometric', kind: 'real', pattern: 'bio_geo', tiles: ['geo', 'met', 'ric'], targetTileIdx: 0, options: ['biometric', 'geothermal'], es: 'geométrico', cognate: true },
  { w: 'ecology', kind: 'real', pattern: 'bio_geo', tiles: ['ec', 'ology'], targetTileIdx: 1, options: ['geology', 'biology'], es: 'ecología', cognate: true },
  { w: 'technology', kind: 'real', pattern: 'bio_geo', tiles: ['tech', 'no', 'lo', 'gy'], targetTileIdx: 0, options: ['ecology', 'technical'], es: 'tecnología', cognate: true },
  { w: 'graph', kind: 'real', pattern: 'graph_meter', tiles: ['graph'], targetTileIdx: 0, options: ['grab', 'graphic'], es: 'gráfica', cognate: true },
  { w: 'graphic', kind: 'real', pattern: 'graph_meter', tiles: ['graph', 'ic'], targetTileIdx: 0, options: ['graph', 'graphite'], es: 'gráfico', cognate: true },
  { w: 'graphics', kind: 'real', pattern: 'graph_meter', tiles: ['graph', 'ics'], targetTileIdx: 0, options: ['graphic', 'graphing'], es: 'gráficos', cognate: true },
  { w: 'graphite', kind: 'real', pattern: 'graph_meter', tiles: ['graph', 'ite'], targetTileIdx: 0, options: ['graphic', 'graphing'], es: 'grafito', cognate: true },
  { w: 'graphing', kind: 'real', pattern: 'graph_meter', tiles: ['graph', 'ing'], targetTileIdx: 0, options: ['graphic', 'graph'], es: 'hacer gráficas' },
  { w: 'phonograph', kind: 'real', pattern: 'graph_meter', tiles: ['pho', 'no', 'graph'], targetTileIdx: 2, options: ['photograph', 'telegraph'], es: 'fonógrafo', cognate: true },
  { w: 'polygraph', kind: 'real', pattern: 'graph_meter', tiles: ['pol', 'y', 'graph'], targetTileIdx: 2, options: ['autograph', 'telegraph'], es: 'polígrafo', cognate: true },
  { w: 'infographic', kind: 'real', pattern: 'graph_meter', tiles: ['in', 'fo', 'graph', 'ic'], targetTileIdx: 2, options: ['photographic', 'graphic'], es: 'infografía', cognate: true },
  { w: 'meter', kind: 'real', pattern: 'graph_meter', tiles: ['meter'], targetTileIdx: 0, options: ['metal', 'motor'], es: 'metro o medidor', cognate: true },
  { w: 'thermometer', kind: 'real', pattern: 'graph_meter', tiles: ['ther', 'mo', 'meter'], targetTileIdx: 2, options: ['speedometer', 'thermal'], es: 'termómetro', cognate: true },
  { w: 'speedometer', kind: 'real', pattern: 'graph_meter', tiles: ['speed', 'o', 'meter'], targetTileIdx: 2, options: ['thermometer', 'speed'], es: 'velocímetro' },
  { w: 'kilometer', kind: 'real', pattern: 'graph_meter', tiles: ['ki', 'lo', 'meter'], targetTileIdx: 2, options: ['centimeter', 'millimeter'], es: 'kilómetro', cognate: true },
  { w: 'centimeter', kind: 'real', pattern: 'graph_meter', tiles: ['cen', 'ti', 'meter'], targetTileIdx: 2, options: ['millimeter', 'kilometer'], es: 'centímetro', cognate: true },
  { w: 'millimeter', kind: 'real', pattern: 'graph_meter', tiles: ['mil', 'li', 'meter'], targetTileIdx: 2, options: ['centimeter', 'kilometer'], es: 'milímetro', cognate: true },
  { w: 'diameter', kind: 'real', pattern: 'graph_meter', tiles: ['di', 'a', 'meter'], targetTileIdx: 2, options: ['perimeter', 'thermometer'], es: 'diámetro', cognate: true },
  { w: 'perimeter', kind: 'real', pattern: 'graph_meter', tiles: ['per', 'i', 'meter'], targetTileIdx: 2, options: ['diameter', 'centimeter'], es: 'perímetro', cognate: true },
];

export const W8_L2_RUNES: WordEntry[] = [
  { w: 'teleflimp', kind: 'rune', pattern: 'tele_auto', tiles: ['tele', 'flimp'], targetTileIdx: 0, options: ['geoflimp', 'televump'], azureRef: 'teleflimp', noSpeak: true },
  { w: 'autoblap', kind: 'rune', pattern: 'tele_auto', tiles: ['auto', 'blap'], targetTileIdx: 0, options: ['unblap', 'autograph'], azureRef: 'autoblap', noSpeak: true },
  { w: 'televump', kind: 'rune', pattern: 'tele_auto', tiles: ['tele', 'vump'], targetTileIdx: 0, options: ['biovump', 'teleflimp'], azureRef: 'televump', noSpeak: true },
  { w: 'photoshog', kind: 'rune', pattern: 'photo_micro', tiles: ['photo', 'shog'], targetTileIdx: 0, options: ['unshog', 'photozump'], azureRef: 'photoshog', noSpeak: true },
  { w: 'microplish', kind: 'rune', pattern: 'photo_micro', tiles: ['micro', 'plish'], targetTileIdx: 0, options: ['misplish', 'microchip'], azureRef: 'microplish', noSpeak: true },
  { w: 'photozump', kind: 'rune', pattern: 'photo_micro', tiles: ['photo', 'zump'], targetTileIdx: 0, options: ['unzump', 'photoshog'], azureRef: 'photozump', noSpeak: true },
  { w: 'bioclug', kind: 'rune', pattern: 'bio_geo', tiles: ['bio', 'clug'], targetTileIdx: 0, options: ['disclug', 'biovump'], azureRef: 'bioclug', noSpeak: true },
  { w: 'geoflimp', kind: 'rune', pattern: 'bio_geo', tiles: ['geo', 'flimp'], targetTileIdx: 0, options: ['teleflimp', 'geothermal'], azureRef: 'geoflimp', noSpeak: true },
  { w: 'biovump', kind: 'rune', pattern: 'bio_geo', tiles: ['bio', 'vump'], targetTileIdx: 0, options: ['televump', 'bioclug'], azureRef: 'biovump', noSpeak: true },
  { w: 'blapgraph', kind: 'rune', pattern: 'graph_meter', tiles: ['blap', 'graph'], targetTileIdx: 1, options: ['zumpgraph', 'clugmeter'], azureRef: 'blapgraph', noSpeak: true },
  { w: 'clugmeter', kind: 'rune', pattern: 'graph_meter', tiles: ['clug', 'meter'], targetTileIdx: 1, options: ['meter', 'blapgraph'], azureRef: 'clugmeter', noSpeak: true },
  { w: 'zumpgraph', kind: 'rune', pattern: 'graph_meter', tiles: ['zump', 'graph'], targetTileIdx: 1, options: ['blapgraph', 'clugmeter'], azureRef: 'zumpgraph', noSpeak: true },
];

export const W8_L2_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Null Field',
    subtitle: 'World 8 · Level 2 Opening',
    beats: [
      {
        id: 'w8-l02-open-v1-1',
        image: '/src/assets/images/cutscene_w8_l2_opening_r1_1798656742862.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'This is the Null Field. One road crosses over itself on the way to our camp, and no tower can stand on the black null glass. The words here are built from old Greek parts: tele-, auto-, photo-, micro-, bio-, geo-, graph and -meter. Learn the part, and you can read a hundred words. Hold the camp.',
        ],
        accent: 'violet',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Null Field Held',
    subtitle: 'World 8 · Level 2 Victory',
    beats: [
      {
        id: 'w8-l02-vic-v1-1',
        image: '/src/assets/images/cutscene_w8_l2_victory_r1_1798656747251.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The field is quiet, and the camp is safe. The road goes on, deeper into the rift.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Camp Fell',
    subtitle: 'World 8 · Level 2 Defeat',
    beats: [
      {
        id: 'w8-l02-def-v1-1',
        image: '/src/assets/images/cutscene_w8_defeat_r1_1798732028628.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the camp. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

// S-470 (Claude, Dec 26): Null Field waves, one road. The first Null Swarm comes alone at the end of Wave 1, and the first Mirror Knight
// alone at the end of Wave 2. Easy has its own list (half the counts, and one Rift Wraith, in Wave 7 only). Source:
// tools/power-plan/step9w8l2/waves_traced.json in the director's repo. Do not change without Claude.
export const W8_L2_WAVES: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'tombswarm', count: 8, gap: 0.4 },
      { type: 'vaultguardian', count: 2, gap: 1.8, delay: 2.2 },
      { type: 'nullswarm', count: 1, gap: 0.5, delay: 10.4 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'jettrooper', count: 4, gap: 0.6 },
      { type: 'crystalspider', count: 3, gap: 0.9, delay: 2.2 },
      { type: 'shadowtwin', count: 2, gap: 1, delay: 4.4 },
      { type: 'mirrorknight', count: 1, gap: 1.8, delay: 12.6 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'nullswarm', count: 8, gap: 0.5 },
      { type: 'mirrorknight', count: 1, gap: 1.8, delay: 2.2 },
      { type: 'shadowtwin', count: 1, gap: 1, delay: 4.4 },
      { type: 'gundrone', count: 4, gap: 0.7, delay: 6.6 },
      { type: 'runegolem', count: 1, gap: 2, delay: 8.8 },
      { type: 'tombswarm', count: 4, gap: 0.4, delay: 11 },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'mirrorknight', count: 2, gap: 1.8 },
      { type: 'nullswarm', count: 10, gap: 0.5, delay: 2.2 },
      { type: 'crystalspider', count: 3, gap: 0.9, delay: 4.4 },
      { type: 'voidhulk', count: 1, gap: 3, delay: 6.6 },
      { type: 'tombswarm', count: 6, gap: 0.4, delay: 8.8 },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'nullswarm', count: 12, gap: 0.5 },
      { type: 'mirrorknight', count: 3, gap: 1.8, delay: 2.2 },
      { type: 'shadowtwin', count: 2, gap: 1, delay: 4.4 },
      { type: 'tombswarm', count: 12, gap: 0.4, delay: 6.6 },
      { type: 'runegolem', count: 1, gap: 2, delay: 8.8 },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'voidhulk', count: 1, gap: 3 },
      { type: 'mirrorknight', count: 3, gap: 1.8, delay: 2.2 },
      { type: 'nullswarm', count: 14, gap: 0.5, delay: 4.4 },
      { type: 'riftwraith', count: 1, gap: 1, delay: 6.6 },
      { type: 'crystalspider', count: 4, gap: 0.9, delay: 8.8 },
      { type: 'gundrone', count: 5, gap: 0.7, delay: 11 },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'mirrorknight', count: 4, gap: 1.8 },
      { type: 'nullswarm', count: 18, gap: 0.5, delay: 2.2 },
      { type: 'runegolem', count: 2, gap: 2, delay: 4.4 },
      { type: 'riftwraith', count: 2, gap: 1, delay: 6.6 },
      { type: 'voidhulk', count: 1, gap: 3, delay: 8.8 },
      { type: 'shadowtwin', count: 3, gap: 1, delay: 11 },
      { type: 'crystalspider', count: 3, gap: 0.9, delay: 13.2 },
      { type: 'jettrooper', count: 5, gap: 0.6, delay: 15.4 },
    ],
  },
];

export const W8_L2_WAVES_EASY: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'tombswarm', count: 4, gap: 0.4 },
      { type: 'vaultguardian', count: 1, gap: 1.8, delay: 2.2 },
      { type: 'nullswarm', count: 1, gap: 0.5, delay: 10.4 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'jettrooper', count: 2, gap: 0.6 },
      { type: 'crystalspider', count: 2, gap: 0.9, delay: 2.2 },
      { type: 'shadowtwin', count: 1, gap: 1, delay: 4.4 },
      { type: 'mirrorknight', count: 1, gap: 1.8, delay: 12.6 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'nullswarm', count: 4, gap: 0.5 },
      { type: 'mirrorknight', count: 1, gap: 1.8, delay: 2.2 },
      { type: 'shadowtwin', count: 1, gap: 1, delay: 4.4 },
      { type: 'gundrone', count: 2, gap: 0.7, delay: 6.6 },
      { type: 'runegolem', count: 1, gap: 2, delay: 8.8 },
      { type: 'tombswarm', count: 2, gap: 0.4, delay: 11 },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'mirrorknight', count: 1, gap: 1.8 },
      { type: 'nullswarm', count: 5, gap: 0.5, delay: 2.2 },
      { type: 'crystalspider', count: 2, gap: 0.9, delay: 4.4 },
      { type: 'voidhulk', count: 1, gap: 3, delay: 6.6 },
      { type: 'tombswarm', count: 3, gap: 0.4, delay: 8.8 },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'nullswarm', count: 6, gap: 0.5 },
      { type: 'mirrorknight', count: 2, gap: 1.8, delay: 2.2 },
      { type: 'shadowtwin', count: 1, gap: 1, delay: 4.4 },
      { type: 'tombswarm', count: 6, gap: 0.4, delay: 6.6 },
      { type: 'runegolem', count: 1, gap: 2, delay: 8.8 },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'voidhulk', count: 1, gap: 3 },
      { type: 'mirrorknight', count: 2, gap: 1.8, delay: 2.2 },
      { type: 'nullswarm', count: 7, gap: 0.5, delay: 4.4 },
      { type: 'crystalspider', count: 2, gap: 0.9, delay: 6.6 },
      { type: 'gundrone', count: 2, gap: 0.7, delay: 8.8 },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'mirrorknight', count: 2, gap: 1.8 },
      { type: 'nullswarm', count: 9, gap: 0.5, delay: 2.2 },
      { type: 'runegolem', count: 1, gap: 2, delay: 4.4 },
      { type: 'riftwraith', count: 1, gap: 1, delay: 6.6 },
      { type: 'voidhulk', count: 1, gap: 3, delay: 6.6 },
      { type: 'shadowtwin', count: 2, gap: 1, delay: 8.8 },
      { type: 'crystalspider', count: 2, gap: 0.9, delay: 11 },
      { type: 'jettrooper', count: 2, gap: 0.6, delay: 13.2 },
    ],
  },
];

export const W8_LEVEL2: LevelConfig = {
  ...W8_LEVEL1,
  id: 'w8-l2',
  num: 2,
  name: 'Null Field',
  headline: 'Hold the Null Field',
  description:
    'One road that crosses over itself, and black null glass where no tower can stand. Hold the camp while you read words built from Greek parts.',
  wordsSummary: 'words built from Greek parts: tele|scope, photo|graph, bio|lo|gy, cen|ti|meter, plus runes',
  rewardSummary: 'Null Field held',
  nextLevelId: 'w8-l3', // S-480
  vowels: ['tele_auto', 'photo_micro', 'bio_geo', 'graph_meter'],
  runeRate: 0.15,
  realWords: W8_L2_REAL_WORDS,
  runes: W8_L2_RUNES,
  cutscenes: W8_L2_CUTSCENES,
  // S-470: the Null Field map, traced from the painting (Dec 26). One rift and one road that crosses over itself, so every creature
  // walks through the crossing twice. The null glass, the open rift and the north edge are no-build. Do not change a point without
  // Claude.
  backdropImage: '/src/assets/images/map_w8_l2_null_field_1798314298586.jpg',
  pathUv: [
    [0.3007, 0.0895], [0.3007, 0.2275], [0.3175, 0.2759], [0.3677, 0.3208], [0.4714, 0.4137], [0.5752, 0.5065],
    [0.6254, 0.5515], [0.6421, 0.5998], [0.6421, 0.6495], [0.6234, 0.6829], [0.5671, 0.6829], [0.4704, 0.6829],
    [0.3736, 0.6829], [0.3173, 0.6829], [0.2986, 0.6495], [0.2986, 0.5973], [0.3153, 0.5489], [0.3655, 0.5038],
    [0.4671, 0.4124], [0.5688, 0.321], [0.619, 0.2759], [0.6545, 0.2609], [0.742, 0.2609], [0.7686, 0.2911],
    [0.82, 0.4885],
  ],
  extraPathsUv: [],
  riftUv: [0.3007, 0.0895],
  extraRiftsUv: [],
  campUv: [0.82, 0.4885],
  wardenUv: [0.88, 0.56],
  riverUv: [],
  noBuildZones: [],
  noBuildPolys: [
    {
      label: "No tower can stand over the rift",
      points: [
        [0, 0], [1, 0], [1, 0.0997], [0.7871, 0.0997], [0.78, 0.1253], [0.7714, 0.0997],
        [0, 0.0997],
      ],
    },
    {
      label: "No tower can stand over the rift",
      points: [
        [0, 0.6202], [0.0143, 0.6368], [0.0536, 0.6458], [0.0857, 0.6266], [0.0929, 0.6202], [0.1179, 0.6355],
        [0.1357, 0.656], [0.15, 0.6752], [0.1714, 0.6841], [0.2, 0.6739], [0.205, 0.6969], [0.2271, 0.7097],
        [0.2357, 0.7481], [0.2464, 0.7673], [0.27, 0.7673], [0.2743, 0.7928], [0.2929, 0.821], [0.3071, 0.8223],
        [0.325, 0.8504], [0.3186, 0.8824], [0.325, 0.9079], [0.34, 0.9335], [0.33, 0.9655], [0.33, 1],
        [0, 1],
      ],
    },
    {
      label: "No tower can stand on the null glass",
      points: [
        [0.395, 0.0844], [0.5443, 0.0844], [0.5229, 0.156], [0.5086, 0.188], [0.5014, 0.2379], [0.4857, 0.266],
        [0.47, 0.2992], [0.4543, 0.2685], [0.4414, 0.2302], [0.4271, 0.2123], [0.4221, 0.1637], [0.4079, 0.1381],
      ],
    },
  ],
  bridgePolys: [],
  waterPolys: [],
  startCrystals: 820,
  defenders: [...W8_LEVEL1.defenders, 'photonspire'],
  lockedSpecs: {},
  // The Chrono Tower does two fifths of its harm here, as on Rift Edge (its slow is unchanged). The Gamma Ray's glow does half.
  trapPower: { chrono: 0.4, gammaray: 0.5 },
  waves: W8_L2_WAVES,
  wavesByDifficulty: { easy: W8_L2_WAVES_EASY },
  // S-470: health from the smart plans on the traced map (Dec 26; Expert judged with a 95% reader), and 10% more creatures on
  // Expert. Do not change without Claude.
  balance: { easy: 0.16, normal: 0.4, hard: 0.52, expert: 0.56 },
  countScale: { expert: 1.1 },
  enemiesSummary: 'Fast, zap-proof Null Swarms and slow, light-proof Mirror Knights',
};

// ---------------------------------------------------------------------------
// S-480 (Claude, Dec 27): World 8 · Level 3, Hydra Pools. No new word part. Four locks, each made of two older locks (lockGroups,
// lockNames): con-, com-, in-, im-; ex-, sub-, inter-, trans-; tele-, auto-, photo-, micro-; bio-, geo-, -ology, graph, -meter. 32 words
// come back from Rift Edge and Null Field, picked by name with their tiles, choices, cards and clips. 32 are new words made of the
// same parts. Every word keeps the pattern of its own older lock, so its rule card and mic rule are the built ones (S-447, S-465,
// S-478). Runes are tap only (noSpeak). Rows written by tools/studio-tests/w8l3_list.py in the director's repo: do not add, drop or
// change a row without Claude. Until the World batch it borrows Null Field's map, towers, waves and health (stand-in).
// ---------------------------------------------------------------------------
export const W8_L3_REAL_WORDS: WordEntry[] = [
  ...pickWords([...W8_L1_REAL_WORDS, ...W8_L2_REAL_WORDS], [
    'complain', 'command', 'convince', 'conclude', 'inspect', 'invisible', 'impossible', 'impact',
    'exclaim', 'explode', 'submerge', 'subtract', 'interrupt', 'intercept', 'transmit', 'transport',
    'telescope', 'telephone', 'automatic', 'autograph', 'photograph', 'photon', 'microscope', 'microphone',
    'biology', 'biography', 'geology', 'geometry', 'graph', 'graphic', 'thermometer', 'kilometer',
  ]),
  { w: 'confirm', kind: 'real', pattern: 'con_com', tiles: ['con', 'firm'], targetTileIdx: 1, options: ['firm', 'confess'], es: 'confirmar', cognate: true },
  { w: 'confess', kind: 'real', pattern: 'con_com', tiles: ['con', 'fess'], targetTileIdx: 1, options: ['profess', 'confirm'], es: 'confesar', cognate: true },
  { w: 'comment', kind: 'real', pattern: 'con_com', tiles: ['com', 'ment'], targetTileIdx: 1, options: ['moment', 'commit'], es: 'comentario', cognate: true },
  { w: 'compose', kind: 'real', pattern: 'con_com', tiles: ['com', 'pose'], targetTileIdx: 1, options: ['expose', 'compete'], es: 'componer', cognate: true },
  { w: 'insist', kind: 'real', pattern: 'in_im', tiles: ['in', 'sist'], targetTileIdx: 1, options: ['consist', 'inspect'], es: 'insistir', cognate: true },
  { w: 'inform', kind: 'real', pattern: 'in_im', tiles: ['in', 'form'], targetTileIdx: 1, options: ['perform', 'invent'], es: 'informar', cognate: true },
  { w: 'incomplete', kind: 'real', pattern: 'in_im', tiles: ['in', 'com', 'plete'], targetTileIdx: 1, options: ['complete', 'indirect'], es: 'incompleto', cognate: true },
  { w: 'imbalance', kind: 'real', pattern: 'in_im', tiles: ['im', 'bal', 'ance'], targetTileIdx: 1, options: ['balance', 'impact'], es: 'desequilibrio' },
  { w: 'explain', kind: 'real', pattern: 'ex_sub', tiles: ['ex', 'plain'], targetTileIdx: 1, options: ['complain', 'explode'], es: 'explicar', cognate: true },
  { w: 'extinct', kind: 'real', pattern: 'ex_sub', tiles: ['ex', 'tinct'], targetTileIdx: 1, options: ['instinct', 'extend'], es: 'extinto', cognate: true },
  { w: 'subside', kind: 'real', pattern: 'ex_sub', tiles: ['sub', 'side'], targetTileIdx: 1, options: ['inside', 'submerge'], es: 'disminuir' },
  { w: 'subplot', kind: 'real', pattern: 'ex_sub', tiles: ['sub', 'plot'], targetTileIdx: 1, options: ['plot', 'subset'], es: 'trama secundaria' },
  { w: 'interpret', kind: 'real', pattern: 'inter_trans', tiles: ['inter', 'pret'], targetTileIdx: 1, options: ['intercept', 'internet'], es: 'interpretar', cognate: true },
  { w: 'interval', kind: 'real', pattern: 'inter_trans', tiles: ['inter', 'val'], targetTileIdx: 1, options: ['internal', 'interact'], es: 'intervalo', cognate: true },
  { w: 'translation', kind: 'real', pattern: 'inter_trans', tiles: ['trans', 'la', 'tion'], targetTileIdx: 1, options: ['relation', 'transaction'], es: 'traducción', cognate: true },
  { w: 'transatlantic', kind: 'real', pattern: 'inter_trans', tiles: ['trans', 'at', 'lan', 'tic'], targetTileIdx: 1, options: ['atlantic', 'transaction'], es: 'transatlántico', cognate: true },
  { w: 'telescopic', kind: 'real', pattern: 'tele_auto', tiles: ['tele', 'scop', 'ic'], targetTileIdx: 0, options: ['microscopic', 'telepathic'], es: 'telescópico', cognate: true },
  { w: 'telethon', kind: 'real', pattern: 'tele_auto', tiles: ['tele', 'thon'], targetTileIdx: 0, options: ['marathon', 'telephone'], es: 'teletón', cognate: true },
  { w: 'automated', kind: 'real', pattern: 'tele_auto', tiles: ['auto', 'ma', 'ted'], targetTileIdx: 0, options: ['automotive', 'automate'], es: 'automatizado', cognate: true },
  { w: 'autonomy', kind: 'real', pattern: 'tele_auto', tiles: ['auto', 'no', 'my'], targetTileIdx: 0, options: ['economy', 'automatic'], es: 'autonomía', cognate: true },
  { w: 'photographer', kind: 'real', pattern: 'photo_micro', tiles: ['photo', 'gra', 'pher'], targetTileIdx: 0, options: ['geographer', 'photography'], es: 'fotógrafo', cognate: true },
  { w: 'photons', kind: 'real', pattern: 'photo_micro', tiles: ['pho', 'tons'], targetTileIdx: 0, options: ['protons', 'photon'], es: 'fotones', cognate: true },
  { w: 'microbes', kind: 'real', pattern: 'photo_micro', tiles: ['mi', 'crobes'], targetTileIdx: 0, options: ['probes', 'microbe'], es: 'microbios', cognate: true },
  { w: 'microscopes', kind: 'real', pattern: 'photo_micro', tiles: ['micro', 'scopes'], targetTileIdx: 0, options: ['telescopes', 'microscope'], es: 'microscopios', cognate: true },
  { w: 'biome', kind: 'real', pattern: 'bio_geo', tiles: ['bi', 'ome'], targetTileIdx: 0, options: ['genome', 'biomass'], es: 'bioma', cognate: true },
  { w: 'biotech', kind: 'real', pattern: 'bio_geo', tiles: ['bio', 'tech'], targetTileIdx: 0, options: ['tech', 'biomass'], es: 'biotecnología', cognate: true },
  { w: 'geographic', kind: 'real', pattern: 'bio_geo', tiles: ['geo', 'graph', 'ic'], targetTileIdx: 0, options: ['photographic', 'geometric'], es: 'geográfico', cognate: true },
  { w: 'geographer', kind: 'real', pattern: 'bio_geo', tiles: ['geo', 'gra', 'pher'], targetTileIdx: 0, options: ['photographer', 'geography'], es: 'geógrafo', cognate: true },
  { w: 'zoology', kind: 'real', pattern: 'bio_geo', tiles: ['zo', 'ology'], targetTileIdx: 1, options: ['biology', 'geology'], es: 'zoología', cognate: true },
  { w: 'methodology', kind: 'real', pattern: 'bio_geo', tiles: ['method', 'ology'], targetTileIdx: 1, options: ['technology', 'method'], es: 'metodología', cognate: true },
  { w: 'odometer', kind: 'real', pattern: 'graph_meter', tiles: ['o', 'do', 'meter'], targetTileIdx: 2, options: ['thermometer', 'perimeter'], es: 'odómetro', cognate: true },
  { w: 'graphical', kind: 'real', pattern: 'graph_meter', tiles: ['graph', 'i', 'cal'], targetTileIdx: 0, options: ['magical', 'graphic'], es: 'gráfico', cognate: true },
];

export const W8_L3_RUNES: WordEntry[] = [
  { w: 'conshog', kind: 'rune', pattern: 'con_com', tiles: ['con', 'shog'], targetTileIdx: 1, options: ['unshog', 'conflimp'], azureRef: 'conshog', noSpeak: true },
  { w: 'imflotch', kind: 'rune', pattern: 'in_im', tiles: ['im', 'flotch'], targetTileIdx: 1, options: ['misflotch', 'implish'], azureRef: 'imflotch', noSpeak: true },
  { w: 'inzump', kind: 'rune', pattern: 'in_im', tiles: ['in', 'zump'], targetTileIdx: 1, options: ['unzump', 'inshog'], azureRef: 'inzump', noSpeak: true },
  { w: 'exflimp', kind: 'rune', pattern: 'ex_sub', tiles: ['ex', 'flimp'], targetTileIdx: 1, options: ['reflimp', 'exclug'], azureRef: 'exflimp', noSpeak: true },
  { w: 'subshog', kind: 'rune', pattern: 'ex_sub', tiles: ['sub', 'shog'], targetTileIdx: 1, options: ['reshog', 'subflotch'], azureRef: 'subshog', noSpeak: true },
  { w: 'transclug', kind: 'rune', pattern: 'inter_trans', tiles: ['trans', 'clug'], targetTileIdx: 1, options: ['disclug', 'transblap'], azureRef: 'transclug', noSpeak: true },
  { w: 'telezump', kind: 'rune', pattern: 'tele_auto', tiles: ['tele', 'zump'], targetTileIdx: 0, options: ['photozump', 'televump'], azureRef: 'telezump', noSpeak: true },
  { w: 'autoclug', kind: 'rune', pattern: 'tele_auto', tiles: ['auto', 'clug'], targetTileIdx: 0, options: ['bioclug', 'autoblap'], azureRef: 'autoclug', noSpeak: true },
  { w: 'microvump', kind: 'rune', pattern: 'photo_micro', tiles: ['micro', 'vump'], targetTileIdx: 0, options: ['biovump', 'microplish'], azureRef: 'microvump', noSpeak: true },
  { w: 'geoshog', kind: 'rune', pattern: 'bio_geo', tiles: ['geo', 'shog'], targetTileIdx: 0, options: ['photoshog', 'geoflimp'], azureRef: 'geoshog', noSpeak: true },
  { w: 'bioplish', kind: 'rune', pattern: 'bio_geo', tiles: ['bio', 'plish'], targetTileIdx: 0, options: ['microplish', 'bioclug'], azureRef: 'bioplish', noSpeak: true },
  { w: 'flimpmeter', kind: 'rune', pattern: 'graph_meter', tiles: ['flimp', 'meter'], targetTileIdx: 1, options: ['clugmeter', 'blapgraph'], azureRef: 'flimpmeter', noSpeak: true },
];

export const W8_L3_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Hydra Pools',
    subtitle: 'World 8 · Level 3 Opening',
    beats: [
      {
        id: 'w8-l03-open-v1-1',
        image: '/src/assets/images/cutscene_w8_l3_opening_r1_1798656746987.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'These are the Hydra Pools. One road runs round a long pool to our camp, and no tower can stand in the water. You know the word parts here, so you can read words you have not seen before. You will read whole sentences too. Let the marks tell your voice what to do. Hold the camp.',
        ],
        accent: 'violet',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Hydra Pools Held',
    subtitle: 'World 8 · Level 3 Victory',
    beats: [
      {
        id: 'w8-l03-vic-v1-1',
        image: '/src/assets/images/cutscene_w8_l3_victory_r1_1798657120009.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The water is still, and the camp is safe. The heart of the rift is close now.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Camp Fell',
    subtitle: 'World 8 · Level 3 Defeat',
    beats: [
      {
        id: 'w8-l03-def-v1-1',
        image: '/src/assets/images/cutscene_w8_defeat_r1_1798732028628.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the camp. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

// S-484 (Claude, Dec 27): Hydra Pools waves, one road. The first Rift Hydra comes alone at the end of Wave 1, and the first Shade Lord
// alone at the end of Wave 2. Easy has its own list (half the counts, and one Rift Wraith, in Wave 6 only). Source:
// tools/power-plan/step9w8l3/waves_traced.json in the director's repo. Do not change without Claude.
export const W8_L3_WAVES: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'tombswarm', count: 10, gap: 0.4 },
      { type: 'rifthydra', count: 1, gap: 2.2, delay: 8.2 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'jettrooper', count: 4, gap: 0.6 },
      { type: 'crystalspider', count: 3, gap: 0.9, delay: 2.2 },
      { type: 'nullswarm', count: 4, gap: 0.5, delay: 4.4 },
      { type: 'shadelord', count: 1, gap: 1.4, delay: 12.6 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'rifthydra', count: 1, gap: 2.2 },
      { type: 'shadelord', count: 2, gap: 1.4, delay: 2.2 },
      { type: 'nullswarm', count: 6, gap: 0.5, delay: 4.4 },
      { type: 'gundrone', count: 4, gap: 0.7, delay: 6.6 },
      { type: 'runegolem', count: 1, gap: 2, delay: 8.8 },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'rifthydra', count: 2, gap: 2.2 },
      { type: 'shadelord', count: 2, gap: 1.4, delay: 2.2 },
      { type: 'mirrorknight', count: 1, gap: 1.8, delay: 4.4 },
      { type: 'crystalspider', count: 3, gap: 0.9, delay: 6.6 },
      { type: 'tombswarm', count: 6, gap: 0.4, delay: 8.8 },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'rifthydra', count: 2, gap: 2.2 },
      { type: 'shadelord', count: 3, gap: 1.4, delay: 2.2 },
      { type: 'nullswarm', count: 8, gap: 0.5, delay: 4.4 },
      { type: 'mirrorknight', count: 1, gap: 1.8, delay: 6.6 },
      { type: 'shadowtwin', count: 2, gap: 1, delay: 8.8 },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'rifthydra', count: 2, gap: 2.2 },
      { type: 'shadelord', count: 3, gap: 1.4, delay: 2.2 },
      { type: 'mirrorknight', count: 2, gap: 1.8, delay: 4.4 },
      { type: 'riftwraith', count: 2, gap: 1, delay: 6.6 },
      { type: 'nullswarm', count: 8, gap: 0.5, delay: 8.8 },
      { type: 'gundrone', count: 4, gap: 0.7, delay: 11 },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'rifthydra', count: 3, gap: 2.2 },
      { type: 'shadelord', count: 4, gap: 1.4, delay: 2.2 },
      { type: 'mirrorknight', count: 2, gap: 1.8, delay: 4.4 },
      { type: 'shadowtwin', count: 2, gap: 1, delay: 6.6 },
      { type: 'voidhulk', count: 1, gap: 3, delay: 8.8 },
      { type: 'nullswarm', count: 10, gap: 0.5, delay: 11 },
      { type: 'runegolem', count: 2, gap: 2, delay: 13.2 },
      { type: 'crystalspider', count: 3, gap: 0.9, delay: 15.4 },
      { type: 'jettrooper', count: 4, gap: 0.6, delay: 17.6 },
    ],
  },
];

export const W8_L3_WAVES_EASY: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'tombswarm', count: 5, gap: 0.4 },
      { type: 'rifthydra', count: 1, gap: 2.2, delay: 8.2 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'jettrooper', count: 2, gap: 0.6 },
      { type: 'crystalspider', count: 2, gap: 0.9, delay: 2.2 },
      { type: 'nullswarm', count: 2, gap: 0.5, delay: 4.4 },
      { type: 'shadelord', count: 1, gap: 1.4, delay: 12.6 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'rifthydra', count: 1, gap: 2.2 },
      { type: 'shadelord', count: 1, gap: 1.4, delay: 2.2 },
      { type: 'nullswarm', count: 3, gap: 0.5, delay: 4.4 },
      { type: 'gundrone', count: 2, gap: 0.7, delay: 6.6 },
      { type: 'runegolem', count: 1, gap: 2, delay: 8.8 },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'rifthydra', count: 1, gap: 2.2 },
      { type: 'shadelord', count: 1, gap: 1.4, delay: 2.2 },
      { type: 'mirrorknight', count: 1, gap: 1.8, delay: 4.4 },
      { type: 'crystalspider', count: 2, gap: 0.9, delay: 6.6 },
      { type: 'tombswarm', count: 3, gap: 0.4, delay: 8.8 },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'rifthydra', count: 1, gap: 2.2 },
      { type: 'shadelord', count: 2, gap: 1.4, delay: 2.2 },
      { type: 'nullswarm', count: 4, gap: 0.5, delay: 4.4 },
      { type: 'mirrorknight', count: 1, gap: 1.8, delay: 6.6 },
      { type: 'shadowtwin', count: 1, gap: 1, delay: 8.8 },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'rifthydra', count: 1, gap: 2.2 },
      { type: 'shadelord', count: 2, gap: 1.4, delay: 2.2 },
      { type: 'mirrorknight', count: 1, gap: 1.8, delay: 4.4 },
      { type: 'riftwraith', count: 1, gap: 1, delay: 6.6 },
      { type: 'nullswarm', count: 4, gap: 0.5, delay: 8.8 },
      { type: 'gundrone', count: 2, gap: 0.7, delay: 11 },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'rifthydra', count: 2, gap: 2.2 },
      { type: 'shadelord', count: 2, gap: 1.4, delay: 2.2 },
      { type: 'mirrorknight', count: 1, gap: 1.8, delay: 4.4 },
      { type: 'shadowtwin', count: 1, gap: 1, delay: 6.6 },
      { type: 'voidhulk', count: 1, gap: 3, delay: 8.8 },
      { type: 'nullswarm', count: 5, gap: 0.5, delay: 11 },
      { type: 'runegolem', count: 1, gap: 2, delay: 13.2 },
      { type: 'crystalspider', count: 2, gap: 0.9, delay: 15.4 },
      { type: 'jettrooper', count: 2, gap: 0.6, delay: 17.6 },
    ],
  },
];

export const W8_LEVEL3: LevelConfig = {
  ...W8_LEVEL2,
  id: 'w8-l3',
  num: 3,
  name: 'Hydra Pools',
  headline: 'Hold the Hydra Pools',
  description:
    'One road that runs round a long pool, where only a Net Boat can float. Hold the camp while you read whole sentences and words built from parts you know.',
  wordsSummary: 'words built from parts you know: con|firm, trans|la|tion, tele|scop|ic, bio|tech, plus runes and whole sentences',
  rewardSummary: 'Hydra Pools held',
  nextLevelId: 'w8-l4', // S-502
  vowels: ['con_com', 'ex_sub', 'tele_auto', 'bio_geo'],
  lockGroups: { in_im: 'con_com', inter_trans: 'ex_sub', photo_micro: 'tele_auto', graph_meter: 'bio_geo' },
  lockNames: {
    con_com: { label: 'con-, com-, in- and im-', shortLabel: 'con-, in-' },
    ex_sub: { label: 'ex-, sub-, inter- and trans-', shortLabel: 'ex-, inter-' },
    tele_auto: { label: 'tele-, auto-, photo- and micro-', shortLabel: 'tele-, photo-' },
    bio_geo: { label: 'bio-, geo-, -ology, graph and -meter', shortLabel: 'bio-, -meter' },
  },
  runeRate: 0.15,
  realWords: W8_L3_REAL_WORDS,
  runes: W8_L3_RUNES,
  cutscenes: W8_L3_CUTSCENES,
  // S-484: the Hydra Pools map, traced from the painting (Dec 27). One rift and one road that runs three quarters of the way round a long
  // pool, hooks round and comes down to the camp. The pool with its stone rim and the open rift are no-build. Do not change a point
  // without Claude.
  backdropImage: '/src/assets/images/map_w8_l3_hydra_pools_1798349751704.jpg',
  pathUv: [
    [0.3607, 0.0895], [0.3607, 0.1918], [0.3607, 0.2724], [0.3571, 0.3197], [0.3379, 0.3478], [0.2871, 0.3683],
    [0.2329, 0.39], [0.1886, 0.4373], [0.1736, 0.5192], [0.2064, 0.5895], [0.2579, 0.6279], [0.3079, 0.6483],
    [0.3629, 0.6662], [0.4143, 0.6726], [0.4657, 0.6726], [0.5214, 0.6701], [0.5721, 0.6586], [0.6271, 0.6381],
    [0.6743, 0.6023], [0.715, 0.546], [0.7279, 0.4859], [0.7229, 0.4284], [0.7, 0.3747], [0.6893, 0.3261],
    [0.7036, 0.3005], [0.7557, 0.2928], [0.7964, 0.3018], [0.8193, 0.3478], [0.8279, 0.4003], [0.8329, 0.4923],
    [0.8321, 0.5754], [0.8229, 0.665], [0.7929, 0.7289],
  ],
  extraPathsUv: [],
  riftUv: [0.3607, 0.0895],
  extraRiftsUv: [],
  campUv: [0.7929, 0.7289],
  wardenUv: [0.88, 0.83],
  riverUv: [],
  noBuildZones: [],
  noBuildPolys: [
    {
      label: "No tower can stand over the rift",
      points: [
        [0, 0], [1, 0], [1, 0.1023], [0, 0.1023],
      ],
    },
    {
      label: "No tower can stand in the pool",
      points: [
        [0.35, 0.3708], [0.3714, 0.3581], [0.4, 0.3542], [0.4571, 0.3568], [0.5, 0.3542], [0.5429, 0.3581],
        [0.5714, 0.367], [0.5929, 0.3721], [0.6214, 0.3772], [0.6464, 0.3772], [0.6714, 0.3811], [0.7, 0.3747],
        [0.7229, 0.4284], [0.7279, 0.4859], [0.715, 0.546], [0.6743, 0.6023], [0.6271, 0.6381], [0.5721, 0.6586],
        [0.5214, 0.6701], [0.4657, 0.6726], [0.4143, 0.6726], [0.3629, 0.6662], [0.3079, 0.6483], [0.2579, 0.6279],
        [0.2064, 0.5895], [0.1736, 0.5192], [0.1886, 0.4373], [0.2329, 0.39], [0.2871, 0.3683], [0.3379, 0.3478],
      ],
    },
  ],
  bridgePolys: [],
  // S-490: the pool is deep water, traced from the painting (32 points on the water line). Only the Net Boat can float there. The
  // stone rim stays no-build for every tower. Do not change a point without Claude.
  waterPolys: [
    {
      label: 'The pool',
      points: [
        [0.6930, 0.5117], [0.6875, 0.5336], [0.6711, 0.5541], [0.6485, 0.5730], [0.6185, 0.5894], [0.5918, 0.6092],
        [0.5460, 0.6171], [0.5046, 0.6336], [0.4530, 0.6309], [0.4046, 0.6259], [0.3566, 0.6209], [0.3174, 0.6069],
        [0.2727, 0.5963], [0.2533, 0.5743], [0.2266, 0.5557], [0.2126, 0.5341], [0.2050, 0.5117], [0.2097, 0.4890],
        [0.2329, 0.4689], [0.2525, 0.4488], [0.2867, 0.4336], [0.3278, 0.4237], [0.3573, 0.4033], [0.4067, 0.4025],
        [0.4530, 0.3971], [0.5042, 0.3907], [0.5407, 0.4122], [0.5902, 0.4153], [0.6380, 0.4248], [0.6681, 0.4442],
        [0.6802, 0.4675], [0.6913, 0.4894],
      ],
    },
  ],
  startCrystals: 820,
  // S-490: the Net Boat comes back for this level only (Mr. Scott, Dec 27). A later level must build its list from W8_LEVEL2, plus
  // 'starfall', unless it has deep water of its own.
  defenders: [...W8_LEVEL2.defenders, 'net', 'starfall'],
  lockedSpecs: {},
  // The Chrono Tower does two fifths of its harm here, as on Null Field (its slow is unchanged). The Gamma Ray's glow does half.
  trapPower: { chrono: 0.4, gammaray: 0.5 },
  waves: W8_L3_WAVES,
  wavesByDifficulty: { easy: W8_L3_WAVES_EASY },
  // S-484: health from the smart plans on the traced map (Dec 27; Expert judged with a 95% reader), and 10% more creatures on
  // Expert. Do not change without Claude.
  balance: { easy: 0.28, normal: 0.42, hard: 0.56, expert: 0.56 },
  countScale: { expert: 1.1 },
  enemiesSummary: 'Rift Hydras that split into three Null Swarm, and hidden Shade Lords',
};

// ---------------------------------------------------------------------------
// S-502 (Claude, Dec 27): World 8 · Level 4, Blackout Hollow. No new word part. Four locks, each one Latin prefix pair of Rift Edge with
// one Greek pair of Null Field (lockGroups, lockNames): con-, com-, tele-, auto-; in-, im-, photo-, micro-; ex-, sub-, bio-, geo-;
// inter-, trans-, graph, -meter. 40 words come back, picked by name with their tiles, choices, cards and clips. 24 are new words made of
// the same parts (S-500). Runes are tap only (noSpeak). The reading lesson is the passage card (S-501, src/data/passages.ts). Rows
// written by tools/studio-tests/w8l4_list.py in the director's repo: do not add, drop or change a row without Claude. Until the World
// batch it borrows Hydra Pools' map, towers, waves and health (stand-in), without the Net Boat.
// ---------------------------------------------------------------------------
export const W8_L4_REAL_WORDS: WordEntry[] = [
  ...pickWords([...W8_L1_REAL_WORDS, ...W8_L2_REAL_WORDS, ...W8_L3_REAL_WORDS], [
    'connect', 'combine', 'compare', 'confirm', 'compose', 'telegraph', 'teleport', 'autopilot',
    'telethon', 'automated', 'include', 'invent', 'import', 'impolite', 'incomplete', 'photogenic',
    'photography', 'microwave', 'microchip', 'microbes', 'expand', 'extend', 'extinct', 'subzero',
    'submit', 'biologist', 'biome', 'zoology', 'geography', 'geothermal', 'interact', 'internet',
    'interval', 'translate', 'transfer', 'graphics', 'infographic', 'speedometer', 'centimeter', 'odometer',
  ]),
  { w: 'construct', kind: 'real', pattern: 'con_com', tiles: ['con', 'struct'], targetTileIdx: 1, options: ['instruct', 'contract'], es: 'construir', cognate: true },
  { w: 'consider', kind: 'real', pattern: 'con_com', tiles: ['con', 'sid', 'er'], targetTileIdx: 1, options: ['reconsider', 'consist'], es: 'considerar', cognate: true },
  { w: 'communicate', kind: 'real', pattern: 'con_com', tiles: ['com', 'mu', 'ni', 'cate'], targetTileIdx: 1, options: ['dedicate', 'community'], es: 'comunicar', cognate: true },
  { w: 'telepathy', kind: 'real', pattern: 'tele_auto', tiles: ['tele', 'pa', 'thy'], targetTileIdx: 0, options: ['sympathy', 'telepathic'], es: 'telepatía', cognate: true },
  { w: 'autofocus', kind: 'real', pattern: 'tele_auto', tiles: ['auto', 'fo', 'cus'], targetTileIdx: 0, options: ['focus', 'autopilot'], es: 'enfoque automático' },
  { w: 'autocomplete', kind: 'real', pattern: 'tele_auto', tiles: ['auto', 'com', 'plete'], targetTileIdx: 0, options: ['complete', 'autograph'], es: 'autocompletar', cognate: true },
  { w: 'inhabit', kind: 'real', pattern: 'in_im', tiles: ['in', 'hab', 'it'], targetTileIdx: 1, options: ['habit', 'inhale'], es: 'habitar', cognate: true },
  { w: 'imprint', kind: 'real', pattern: 'in_im', tiles: ['im', 'print'], targetTileIdx: 1, options: ['footprint', 'impress'], es: 'marca o huella' },
  { w: 'immigrate', kind: 'real', pattern: 'in_im', tiles: ['im', 'mi', 'grate'], targetTileIdx: 1, options: ['migrate', 'immigrant'], es: 'inmigrar', cognate: true },
  { w: 'photoshoot', kind: 'real', pattern: 'photo_micro', tiles: ['photo', 'shoot'], targetTileIdx: 0, options: ['shoot', 'photograph'], es: 'sesión de fotos' },
  { w: 'photocopies', kind: 'real', pattern: 'photo_micro', tiles: ['photo', 'cop', 'ies'], targetTileIdx: 0, options: ['copies', 'photocopy'], es: 'fotocopias', cognate: true },
  { w: 'microplastic', kind: 'real', pattern: 'photo_micro', tiles: ['micro', 'plas', 'tic'], targetTileIdx: 0, options: ['plastic', 'microscopic'], es: 'microplástico', cognate: true },
  { w: 'explore', kind: 'real', pattern: 'ex_sub', tiles: ['ex', 'plore'], targetTileIdx: 1, options: ['implore', 'explode'], es: 'explorar', cognate: true },
  { w: 'expect', kind: 'real', pattern: 'ex_sub', tiles: ['ex', 'pect'], targetTileIdx: 1, options: ['respect', 'expel'], es: 'esperar', cognate: true },
  { w: 'subtotal', kind: 'real', pattern: 'ex_sub', tiles: ['sub', 'to', 'tal'], targetTileIdx: 1, options: ['total', 'subtitle'], es: 'subtotal', cognate: true },
  { w: 'biofuel', kind: 'real', pattern: 'bio_geo', tiles: ['bio', 'fuel'], targetTileIdx: 0, options: ['fuel', 'biomass'], es: 'biocombustible', cognate: true },
  { w: 'biodegradable', kind: 'real', pattern: 'bio_geo', tiles: ['bio', 'de', 'grad', 'able'], targetTileIdx: 0, options: ['degradable', 'biodiversity'], es: 'biodegradable', cognate: true },
  { w: 'geoscience', kind: 'real', pattern: 'bio_geo', tiles: ['geo', 'sci', 'ence'], targetTileIdx: 0, options: ['science', 'geothermal'], es: 'geociencia', cognate: true },
  { w: 'intersection', kind: 'real', pattern: 'inter_trans', tiles: ['inter', 'sec', 'tion'], targetTileIdx: 1, options: ['section', 'intersect'], es: 'intersección', cognate: true },
  { w: 'interface', kind: 'real', pattern: 'inter_trans', tiles: ['inter', 'face'], targetTileIdx: 1, options: ['face', 'interstate'], es: 'interfaz', cognate: true },
  { w: 'translucent', kind: 'real', pattern: 'inter_trans', tiles: ['trans', 'lu', 'cent'], targetTileIdx: 1, options: ['recent', 'transplant'], es: 'translúcido', cognate: true },
  { w: 'topographic', kind: 'real', pattern: 'graph_meter', tiles: ['top', 'o', 'graph', 'ic'], targetTileIdx: 2, options: ['photographic', 'topography'], es: 'topográfico', cognate: true },
  { w: 'altimeter', kind: 'real', pattern: 'graph_meter', tiles: ['al', 'ti', 'meter'], targetTileIdx: 2, options: ['perimeter', 'altitude'], es: 'altímetro', cognate: true },
  { w: 'graphed', kind: 'real', pattern: 'graph_meter', tiles: ['graph', 'ed'], targetTileIdx: 0, options: ['laughed', 'graphing'], es: 'graficó', cognate: true },
];

export const W8_L4_RUNES: WordEntry[] = [
  { w: 'comzump', kind: 'rune', pattern: 'con_com', tiles: ['com', 'zump'], targetTileIdx: 1, options: ['inzump', 'comblap'], azureRef: 'comzump', noSpeak: true },
  { w: 'teleclug', kind: 'rune', pattern: 'tele_auto', tiles: ['tele', 'clug'], targetTileIdx: 0, options: ['autoclug', 'teleflimp'], azureRef: 'teleclug', noSpeak: true },
  { w: 'autoflimp', kind: 'rune', pattern: 'tele_auto', tiles: ['auto', 'flimp'], targetTileIdx: 0, options: ['geoflimp', 'autoblap'], azureRef: 'autoflimp', noSpeak: true },
  { w: 'imvump', kind: 'rune', pattern: 'in_im', tiles: ['im', 'vump'], targetTileIdx: 1, options: ['exvump', 'imflotch'], azureRef: 'imvump', noSpeak: true },
  { w: 'photoclug', kind: 'rune', pattern: 'photo_micro', tiles: ['photo', 'clug'], targetTileIdx: 0, options: ['bioclug', 'photoshog'], azureRef: 'photoclug', noSpeak: true },
  { w: 'microzump', kind: 'rune', pattern: 'photo_micro', tiles: ['micro', 'zump'], targetTileIdx: 0, options: ['telezump', 'microplish'], azureRef: 'microzump', noSpeak: true },
  { w: 'exshog', kind: 'rune', pattern: 'ex_sub', tiles: ['ex', 'shog'], targetTileIdx: 1, options: ['inshog', 'exflimp'], azureRef: 'exshog', noSpeak: true },
  { w: 'subplish', kind: 'rune', pattern: 'ex_sub', tiles: ['sub', 'plish'], targetTileIdx: 1, options: ['implish', 'subshog'], azureRef: 'subplish', noSpeak: true },
  { w: 'geovump', kind: 'rune', pattern: 'bio_geo', tiles: ['geo', 'vump'], targetTileIdx: 0, options: ['biovump', 'geoshog'], azureRef: 'geovump', noSpeak: true },
  { w: 'interclug', kind: 'rune', pattern: 'inter_trans', tiles: ['inter', 'clug'], targetTileIdx: 1, options: ['transclug', 'interflimp'], azureRef: 'interclug', noSpeak: true },
  { w: 'transvump', kind: 'rune', pattern: 'inter_trans', tiles: ['trans', 'vump'], targetTileIdx: 1, options: ['convump', 'transblap'], azureRef: 'transvump', noSpeak: true },
  { w: 'plishmeter', kind: 'rune', pattern: 'graph_meter', tiles: ['plish', 'meter'], targetTileIdx: 1, options: ['clugmeter', 'zumpgraph'], azureRef: 'plishmeter', noSpeak: true },
];

export const W8_L4_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Blackout Hollow',
    subtitle: 'World 8 · Level 4 Opening',
    beats: [
      {
        id: 'w8-l04-open-v1-1',
        image: '/src/assets/images/cutscene_w8_l4_opening_r2_1798732171799.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'This is Blackout Hollow. One road winds across the floor of the hollow to our camp. A tower can stand down on the floor or up on the rim, but not on the slope. Moths jam the towers that stand close to the road. You will read short passages here, three times each, and each read gets smoother. Hold the camp.',
        ],
        accent: 'violet',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'Blackout Hollow Held',
    subtitle: 'World 8 · Level 4 Victory',
    beats: [
      {
        id: 'w8-l04-vic-v1-1',
        image: '/src/assets/images/cutscene_w8_l4_victory_r1_1798732031319.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The moths are gone, and every light is on again. Only the heart of the rift is left.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Camp Fell',
    subtitle: 'World 8 · Level 4 Defeat',
    beats: [
      {
        id: 'w8-l04-def-v1-1',
        image: '/src/assets/images/cutscene_w8_defeat_r1_1798732028628.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the camp. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

// S-506 (Claude, Dec 27): Blackout Hollow waves, one road. The first Gloom Moth comes alone at the end of Wave 1, and the first Prism
// Drake alone at the end of Wave 2. Easy has its own list (half the counts; the two that come alone stay). Source:
// tools/power-plan/step9w8l4/waves_traced.json in the director's repo. Do not change without Claude.
export const W8_L4_WAVES: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'tombswarm', count: 10, gap: 0.4 },
      { type: 'gloommoth', count: 1, gap: 0.6, delay: 8.2 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'jettrooper', count: 4, gap: 0.6 },
      { type: 'gloommoth', count: 4, gap: 0.6, delay: 2.2 },
      { type: 'nullswarm', count: 4, gap: 0.5, delay: 4.4 },
      { type: 'prismdrake', count: 1, gap: 1.3, delay: 12.6 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'gloommoth', count: 5, gap: 0.6 },
      { type: 'prismdrake', count: 2, gap: 1.3, delay: 2.2 },
      { type: 'rifthydra', count: 1, gap: 2.2, delay: 4.4 },
      { type: 'nullswarm', count: 6, gap: 0.5, delay: 6.6 },
      { type: 'gundrone', count: 3, gap: 0.7, delay: 8.8 },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'gloommoth', count: 5, gap: 0.6 },
      { type: 'shadelord', count: 2, gap: 1.4, delay: 2.2 },
      { type: 'prismdrake', count: 3, gap: 1.3, delay: 4.4 },
      { type: 'mirrorknight', count: 1, gap: 1.8, delay: 6.6 },
      { type: 'rifthydra', count: 1, gap: 2.2, delay: 8.8 },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'gloommoth', count: 5, gap: 0.6 },
      { type: 'prismdrake', count: 3, gap: 1.3, delay: 2.2 },
      { type: 'shadelord', count: 2, gap: 1.4, delay: 4.4 },
      { type: 'nullswarm', count: 8, gap: 0.5, delay: 6.6 },
      { type: 'mirrorknight', count: 1, gap: 1.8, delay: 8.8 },
      { type: 'rifthydra', count: 1, gap: 2.2, delay: 11 },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'gloommoth', count: 6, gap: 0.6 },
      { type: 'prismdrake', count: 3, gap: 1.3, delay: 2.2 },
      { type: 'rifthydra', count: 2, gap: 2.2, delay: 4.4 },
      { type: 'shadelord', count: 2, gap: 1.4, delay: 6.6 },
      { type: 'mirrorknight', count: 2, gap: 1.8, delay: 8.8 },
      { type: 'nullswarm', count: 8, gap: 0.5, delay: 11 },
      { type: 'gundrone', count: 4, gap: 0.7, delay: 13.2 },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'gloommoth', count: 6, gap: 0.6 },
      { type: 'prismdrake', count: 4, gap: 1.3, delay: 2.2 },
      { type: 'rifthydra', count: 2, gap: 2.2, delay: 4.4 },
      { type: 'shadelord', count: 3, gap: 1.4, delay: 6.6 },
      { type: 'mirrorknight', count: 2, gap: 1.8, delay: 8.8 },
      { type: 'voidhulk', count: 1, gap: 3, delay: 11 },
      { type: 'gloommoth', count: 4, gap: 0.6, delay: 13.2 },
      { type: 'nullswarm', count: 8, gap: 0.5, delay: 15.4 },
      { type: 'jettrooper', count: 4, gap: 0.6, delay: 17.6 },
    ],
  },
];

export const W8_L4_WAVES_EASY: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'tombswarm', count: 5, gap: 0.4 },
      { type: 'gloommoth', count: 1, gap: 0.6, delay: 8.2 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'jettrooper', count: 2, gap: 0.6 },
      { type: 'gloommoth', count: 2, gap: 0.6, delay: 2.2 },
      { type: 'nullswarm', count: 2, gap: 0.5, delay: 4.4 },
      { type: 'prismdrake', count: 1, gap: 1.3, delay: 12.6 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'gloommoth', count: 2, gap: 0.6 },
      { type: 'prismdrake', count: 1, gap: 1.3, delay: 2.2 },
      { type: 'rifthydra', count: 1, gap: 2.2, delay: 4.4 },
      { type: 'nullswarm', count: 3, gap: 0.5, delay: 6.6 },
      { type: 'gundrone', count: 2, gap: 0.7, delay: 8.8 },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'gloommoth', count: 2, gap: 0.6 },
      { type: 'shadelord', count: 1, gap: 1.4, delay: 2.2 },
      { type: 'prismdrake', count: 2, gap: 1.3, delay: 4.4 },
      { type: 'mirrorknight', count: 1, gap: 1.8, delay: 6.6 },
      { type: 'rifthydra', count: 1, gap: 2.2, delay: 8.8 },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'gloommoth', count: 2, gap: 0.6 },
      { type: 'prismdrake', count: 2, gap: 1.3, delay: 2.2 },
      { type: 'shadelord', count: 1, gap: 1.4, delay: 4.4 },
      { type: 'nullswarm', count: 4, gap: 0.5, delay: 6.6 },
      { type: 'mirrorknight', count: 1, gap: 1.8, delay: 8.8 },
      { type: 'rifthydra', count: 1, gap: 2.2, delay: 11 },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'gloommoth', count: 3, gap: 0.6 },
      { type: 'prismdrake', count: 2, gap: 1.3, delay: 2.2 },
      { type: 'rifthydra', count: 1, gap: 2.2, delay: 4.4 },
      { type: 'shadelord', count: 1, gap: 1.4, delay: 6.6 },
      { type: 'mirrorknight', count: 1, gap: 1.8, delay: 8.8 },
      { type: 'nullswarm', count: 4, gap: 0.5, delay: 11 },
      { type: 'gundrone', count: 2, gap: 0.7, delay: 13.2 },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'gloommoth', count: 3, gap: 0.6 },
      { type: 'prismdrake', count: 2, gap: 1.3, delay: 2.2 },
      { type: 'rifthydra', count: 1, gap: 2.2, delay: 4.4 },
      { type: 'shadelord', count: 2, gap: 1.4, delay: 6.6 },
      { type: 'mirrorknight', count: 1, gap: 1.8, delay: 8.8 },
      { type: 'voidhulk', count: 1, gap: 3, delay: 11 },
      { type: 'gloommoth', count: 2, gap: 0.6, delay: 13.2 },
      { type: 'nullswarm', count: 4, gap: 0.5, delay: 15.4 },
      { type: 'jettrooper', count: 2, gap: 0.6, delay: 17.6 },
    ],
  },
];

export const W8_LEVEL4: LevelConfig = {
  ...W8_LEVEL3,
  id: 'w8-l4',
  num: 4,
  name: 'Blackout Hollow',
  headline: 'Hold Blackout Hollow',
  description:
    'One road that winds across the floor of a sunken hollow. Build on the floor or up on the rim, never on the slope. Hold the camp while you read short passages and words built from parts you know.',
  wordsSummary: 'words built from parts you know: con|struct, photo|shoot, bio|de|grad|able, inter|sec|tion, plus runes and short passages',
  rewardSummary: 'Blackout Hollow held',
  nextLevelId: 'w8-l5', // S-523
  vowels: ['con_com', 'in_im', 'ex_sub', 'inter_trans'],
  lockGroups: { tele_auto: 'con_com', photo_micro: 'in_im', bio_geo: 'ex_sub', graph_meter: 'inter_trans' },
  lockNames: {
    con_com: { label: 'con-, com-, tele- and auto-', shortLabel: 'con-, tele-' },
    in_im: { label: 'in-, im-, photo- and micro-', shortLabel: 'in-, photo-' },
    ex_sub: { label: 'ex-, sub-, bio- and geo-', shortLabel: 'ex-, bio-' },
    inter_trans: { label: 'inter-, trans-, graph and -meter', shortLabel: 'inter-, -meter' },
  },
  runeRate: 0.15,
  realWords: W8_L4_REAL_WORDS,
  runes: W8_L4_RUNES,
  cutscenes: W8_L4_CUTSCENES,
  // S-506: the Blackout Hollow map, traced from the painting (Dec 27). One rift and one road that makes an S across the
  // floor of a sunken hollow, to the camp. Towers stand on the floor or up on the rim. The ring of steep slope between them and the open
  // rift are no-build. Do not change a point without Claude.
  backdropImage: '/src/assets/images/map_w8_l4_blackout_hollow_1798404605990.jpg',
  pathUv: [
    [0.56, 0.0895], [0.56, 0.1407], [0.56, 0.1937], [0.5627, 0.2182], [0.5705, 0.2389], [0.582, 0.2528],
    [0.5957, 0.2577], [0.6857, 0.2577], [0.7776, 0.2577], [0.7977, 0.2648], [0.8146, 0.2851], [0.826, 0.3155],
    [0.83, 0.3513], [0.826, 0.3872], [0.8146, 0.4176], [0.7977, 0.4379], [0.7776, 0.445], [0.6857, 0.445],
    [0.5857, 0.445], [0.4857, 0.445], [0.3857, 0.445], [0.3071, 0.445], [0.2321, 0.445], [0.2118, 0.4522],
    [0.1946, 0.4728], [0.1831, 0.5036], [0.1791, 0.54], [0.1831, 0.5763], [0.1946, 0.6071], [0.2118, 0.6277],
    [0.2321, 0.6349], [0.3071, 0.6349], [0.3929, 0.6349], [0.4757, 0.6368],
  ],
  extraPathsUv: [],
  riftUv: [0.56, 0.0895],
  extraRiftsUv: [],
  campUv: [0.4757, 0.6368],
  wardenUv: [0.5344, 0.6611],
  riverUv: [],
  noBuildZones: [],
  noBuildPolys: [
    {
      label: "No tower can stand over the rift",
      points: [
        [0, 0], [1, 0], [1, 0.0972], [0, 0.0972],
      ],
    },
    {
      label: "No tower can stand on the slope",
      points: [
        [0.0586, 0.5115], [0.0629, 0.5256], [0.0636, 0.5665], [0.085, 0.6381], [0.1236, 0.679], [0.1414, 0.711],
        [0.1907, 0.7609], [0.2643, 0.7788], [0.2871, 0.7685], [0.3443, 0.7839], [0.3557, 0.8005], [0.4243, 0.8517],
        [0.4357, 0.8478], [0.4479, 0.8568], [0.4771, 0.8606], [0.5507, 0.8542], [0.565, 0.8402], [0.5979, 0.8299],
        [0.6536, 0.7737], [0.6714, 0.7353], [0.6871, 0.7148], [0.695, 0.6752], [0.7093, 0.6483], [0.7393, 0.6509],
        [0.7864, 0.6419], [0.8186, 0.6228], [0.8479, 0.6176], [0.8886, 0.5665], [0.8907, 0.5524], [0.9029, 0.5371],
        [0.92, 0.4808], [0.9336, 0.4118], [0.9429, 0.3453], [0.9407, 0.3261], [0.9436, 0.312], [0.9364, 0.2903],
        [0.94, 0.2724], [0.9307, 0.2621], [0.925, 0.2327], [0.9043, 0.1854], [0.8507, 0.156], [0.8371, 0.1394],
        [0.805, 0.1202], [0.7893, 0.1202], [0.775, 0.1113], [0.7629, 0.1215], [0.7364, 0.1113], [0.7007, 0.1228],
        [0.6907, 0.1138], [0.665, 0.1138], [0.6479, 0.0972], [0.6014, 0.0985], [0.5986, 0.1036], [0.6, 0.1739],
        [0.61, 0.1841], [0.6386, 0.1829], [0.6486, 0.1957], [0.6979, 0.179], [0.7329, 0.1867], [0.7521, 0.1816],
        [0.7743, 0.1893], [0.7979, 0.1867], [0.8143, 0.1957], [0.82, 0.2263], [0.8407, 0.2366], [0.8507, 0.2327],
        [0.8757, 0.3069], [0.88, 0.3491], [0.8779, 0.3836], [0.855, 0.4604], [0.8293, 0.509], [0.775, 0.5281],
        [0.7036, 0.5217], [0.6893, 0.5269], [0.6664, 0.5192], [0.5986, 0.5345], [0.5914, 0.5294], [0.52, 0.532],
        [0.5179, 0.546], [0.5243, 0.5537], [0.54, 0.5499], [0.585, 0.5844], [0.6, 0.6509], [0.5857, 0.7084],
        [0.5207, 0.7583], [0.4729, 0.7621], [0.4214, 0.7417], [0.4071, 0.7276], [0.3486, 0.6969], [0.3207, 0.7008],
        [0.2393, 0.6944], [0.2193, 0.6995], [0.2064, 0.6931], [0.1579, 0.6458], [0.1521, 0.624], [0.1393, 0.61],
        [0.1321, 0.5281], [0.1443, 0.4476], [0.1529, 0.4258], [0.1771, 0.4182], [0.1907, 0.3951], [0.1943, 0.3772],
        [0.2214, 0.3606], [0.2557, 0.3555], [0.3057, 0.367], [0.3586, 0.3542], [0.4071, 0.3708], [0.43, 0.3632],
        [0.4571, 0.3785], [0.4836, 0.3555], [0.5386, 0.3606], [0.5586, 0.3414], [0.5564, 0.3261], [0.5314, 0.2839],
        [0.5157, 0.2327], [0.5136, 0.1982], [0.5179, 0.188], [0.5164, 0.1714], [0.5271, 0.1279], [0.5271, 0.0985],
        [0.4729, 0.0934], [0.4614, 0.1049], [0.4629, 0.1586], [0.4529, 0.2059], [0.4536, 0.2315], [0.4464, 0.2417],
        [0.3829, 0.2455], [0.3614, 0.234], [0.3386, 0.2391], [0.32, 0.234], [0.3079, 0.2442], [0.2621, 0.2545],
        [0.2221, 0.2519], [0.1693, 0.2737], [0.1364, 0.3082], [0.1093, 0.3542], [0.095, 0.4041], [0.0679, 0.4565],
      ],
    },
  ],
  bridgePolys: [],
  waterPolys: [],
  startCrystals: 820,
  defenders: [...W8_LEVEL2.defenders, 'starfall', 'nova'],
  lockedSpecs: {},
  // The Chrono Tower does two fifths of its harm here, as on Null Field and Hydra Pools (its slow is unchanged). The Gamma Ray's glow does half.
  trapPower: { chrono: 0.4, gammaray: 0.5 },
  waves: W8_L4_WAVES,
  wavesByDifficulty: { easy: W8_L4_WAVES_EASY },
  // S-506: health from the smart plans on the traced map (Dec 27; Expert judged with a 95% reader), and 10% more creatures on
  // Expert. Do not change without Claude.
  balance: { easy: 0.3, normal: 0.4, hard: 0.56, expert: 0.58 },
  countScale: { expert: 1.1 },
  enemiesSummary: 'Gloom Moths that jam the towers close to the road, and Prism Drakes that no beam can hurt',
};

// ---------------------------------------------------------------------------
// S-523 (Claude, Dec 29): World 8 · Level 5, Heart of the Rift, the last level of the game and the World 8 boss. The boss review: every
// way the game teaches to read a long word. Four locks (lockGroups, lockNames): words in beats (World 6), endings and prefixes (World 7),
// Latin parts and Greek parts (World 8). No new word: every word and rune comes from the level that taught it, with the same tiles, tap
// choices, card, speech rule and clip, so each is picked from that level's bank by name. Runes are tap only and 1 word in 10. The reading
// lesson is the story card (S-522, src/data/stories.ts). Do not add, drop or change a word without Claude. Until the World batch it
// borrows Blackout Hollow's map, towers, waves and health (stand-in).
// ---------------------------------------------------------------------------
export const W8_L5_REAL_WORDS: WordEntry[] = [
  // World 6: words in beats
  ...pickWords([...W6_L1_REAL_WORDS, ...W6_L2_REAL_WORDS, ...W6_L3_REAL_WORDS, ...W6_L4_REAL_WORDS], [
    'fortress', 'monster', 'rescue', 'battle', 'struggle', 'remember', 'understand', 'volcano',
    'planet', 'thunderstorm', 'giant', 'final', 'secret', 'sunrise', 'starlight', 'energy',
  ]),
  // World 7: endings and prefixes
  ...pickWords([...W7_L1_REAL_WORDS, ...W7_L2_REAL_WORDS, ...W7_L3_REAL_WORDS, ...W7_L4_REAL_WORDS], [
    'powerful', 'fearless', 'darkness', 'suddenly', 'completely', 'strongest', 'protected', 'stopped',
    'exploding', 'unexpected', 'unbroken', 'reconnect', 'disappear', 'explosion', 'adventure', 'invisible',
  ]),
  // World 8: Latin parts
  ...pickWords([...W8_L1_REAL_WORDS, ...W8_L3_REAL_WORDS, ...W8_L4_REAL_WORDS], [
    'connect', 'construct', 'command', 'combine', 'communicate', 'incomplete', 'impossible', 'inspect',
    'impact', 'expand', 'explore', 'submerge', 'interrupt', 'intersection', 'transmit', 'transform',
  ]),
  // World 8: Greek parts
  ...pickWords([...W8_L2_REAL_WORDS, ...W8_L3_REAL_WORDS], [
    'telescope', 'telegraph', 'teleport', 'automatic', 'automated', 'photon', 'photograph', 'microscope',
    'microphone', 'biology', 'biologist', 'geology', 'geography', 'graphic', 'speedometer', 'thermometer',
  ]),
];

export const W8_L5_RUNES: WordEntry[] = [
  // World 6: words in beats
  ...pickWords([...W6_L3_RUNES, ...W6_L4_RUNES], [
    'zinkodeb', 'pruggle',
  ]),
  // World 7: endings and prefixes
  ...pickWords([...W7_L3_RUNES, ...W7_L4_RUNES], [
    'unzump', 'flimption',
  ]),
  // World 8: Latin parts
  ...pickWords([...W8_L1_RUNES], [
    'conflimp', 'transblap',
  ]),
  // World 8: Greek parts
  ...pickWords([...W8_L2_RUNES], [
    'televump', 'microplish',
  ]),
];

export const W8_L5_CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  opening: {
    id: 'opening',
    title: 'Heart of the Rift',
    subtitle: 'World 8 · Level 5 Opening',
    beats: [
      {
        id: 'w8-l05-open-v1-1',
        image: '/src/assets/images/cutscene_w8_l5_opening_r1_1798657136585.jpg',
        motion: 'zoom',
        durationMs: 10000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'This is the Heart of the Rift. Two rifts feed one road, and the road winds around a deep pit. A scout report tells you which rift opens next, so read it and build on that side. You know every word here. The story of your own road comes with you, one part at a time. Hold the camp.',
        ],
        accent: 'violet',
      },
    ],
  },
  victory: {
    id: 'victory',
    title: 'The Last Rift Is Shut',
    subtitle: 'World 8 · Level 5 Victory',
    beats: [
      {
        id: 'w8-l05-vic-v1-1',
        image: '/src/assets/images/cutscene_victory_seal_1795457393110.jpg',
        motion: 'lift',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'The heart is broken, and every rift is dark. You read your way across eight worlds to get here. The long road is quiet at last. Come home, runner.',
        ],
        accent: 'cyan',
      },
    ],
  },
  defeat: {
    id: 'defeat',
    title: 'The Camp Fell',
    subtitle: 'World 8 · Level 5 Defeat',
    beats: [
      {
        id: 'w8-l05-def-v1-1',
        image: '/src/assets/images/cutscene_w8_defeat_r1_1798732028628.jpg',
        motion: 'zoom',
        durationMs: 8000,
        speaker: 'The Rift Warden',
        voiceText: '',
        captions: [
          'Rift creatures took the camp. Regroup and try again.',
        ],
        accent: 'crimson',
      },
    ],
  },
};

// S-527 (Claude, Dec 29): Heart of the Rift waves. path 0 is the west rift, 1 the east rift, 2 the pit. Waves 1 to 5 come from one rift each
// (west, east, west, east, west), and the scout report says which. The first Rift Champion comes alone at the end of Wave 2. The Heart comes
// up out of the pit in Wave 7 only when it is the Final Wave (finalOnly). Easy has its own list (half the counts; the lone champion and the
// Heart stay). Source: tools/power-plan/step9w8l5/waves_traced.json in the director's repo. Do not change without Claude.
export const W8_L5_WAVES: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'tombswarm', count: 10, gap: 0.4, path: 0 },
      { type: 'nullswarm', count: 4, gap: 0.5, delay: 2.2, path: 0 },
      { type: 'jettrooper', count: 2, gap: 0.6, delay: 4.4, path: 0 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'gloommoth', count: 4, gap: 0.6, path: 1 },
      { type: 'jettrooper', count: 3, gap: 0.6, delay: 2.2, path: 1 },
      { type: 'nullswarm', count: 4, gap: 0.5, delay: 4.4, path: 1 },
      { type: 'riftchampion', count: 1, gap: 1.6, delay: 12.6, path: 1 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'prismdrake', count: 2, gap: 1.3, path: 0 },
      { type: 'rifthydra', count: 1, gap: 2.2, delay: 2.2, path: 0 },
      { type: 'riftchampion', count: 1, gap: 1.6, delay: 4.4, path: 0 },
      { type: 'gloommoth', count: 4, gap: 0.6, delay: 6.6, path: 0 },
      { type: 'gundrone', count: 3, gap: 0.7, delay: 8.8, path: 0 },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'riftchampion', count: 2, gap: 1.6, path: 1 },
      { type: 'shadelord', count: 2, gap: 1.4, delay: 2.2, path: 1 },
      { type: 'prismdrake', count: 2, gap: 1.3, delay: 4.4, path: 1 },
      { type: 'mirrorknight', count: 1, gap: 1.8, delay: 6.6, path: 1 },
      { type: 'nullswarm', count: 6, gap: 0.5, delay: 8.8, path: 1 },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'gloommoth', count: 5, gap: 0.6, path: 0 },
      { type: 'riftchampion', count: 2, gap: 1.6, delay: 2.2, path: 0 },
      { type: 'rifthydra', count: 1, gap: 2.2, delay: 4.4, path: 0 },
      { type: 'prismdrake', count: 3, gap: 1.3, delay: 6.6, path: 0 },
      { type: 'mirrorknight', count: 1, gap: 1.8, delay: 8.8, path: 0 },
      { type: 'jettrooper', count: 4, gap: 0.6, delay: 11, path: 0 },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'riftchampion', count: 2, gap: 1.6, path: 0 },
      { type: 'voidhulk', count: 1, gap: 3, delay: 2.2, path: 1 },
      { type: 'gloommoth', count: 5, gap: 0.6, delay: 4.4, path: 0 },
      { type: 'shadelord', count: 3, gap: 1.4, delay: 6.6, path: 1 },
      { type: 'prismdrake', count: 3, gap: 1.3, delay: 8.8, path: 1 },
      { type: 'rifthydra', count: 1, gap: 2.2, delay: 11, path: 0 },
      { type: 'nullswarm', count: 8, gap: 0.5, delay: 13.2, path: 1 },
      { type: 'gundrone', count: 3, gap: 0.7, delay: 15.4, path: 0 },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'gloommoth', count: 5, gap: 0.6, path: 0 },
      { type: 'mirrorknight', count: 2, gap: 1.8, delay: 2.2, path: 1 },
      { type: 'prismdrake', count: 3, gap: 1.3, delay: 4.4, path: 1 },
      { type: 'rifthydra', count: 1, gap: 2.2, delay: 6.6, path: 0 },
      { type: 'heartrift', count: 1, gap: 1, delay: 8.8, path: 2, finalOnly: true },
      { type: 'riftchampion', count: 1, gap: 1.6, delay: 11, path: 0 },
      { type: 'riftchampion', count: 1, gap: 1.6, delay: 13.2, path: 1 },
      { type: 'shadelord', count: 2, gap: 1.4, delay: 15.4, path: 0 },
      { type: 'nullswarm', count: 8, gap: 0.5, delay: 17.6, path: 1 },
      { type: 'jettrooper', count: 4, gap: 0.6, delay: 19.8, path: 1 },
    ],
  },
];

export const W8_L5_WAVES_EASY: WaveDef[] = [
  {
    hp: 1,
    groups: [
      { type: 'tombswarm', count: 5, gap: 0.4, path: 0 },
      { type: 'nullswarm', count: 2, gap: 0.5, delay: 2.2, path: 0 },
      { type: 'jettrooper', count: 1, gap: 0.6, delay: 4.4, path: 0 },
    ],
  },
  {
    hp: 1.18,
    groups: [
      { type: 'gloommoth', count: 2, gap: 0.6, path: 1 },
      { type: 'jettrooper', count: 1, gap: 0.6, delay: 2.2, path: 1 },
      { type: 'nullswarm', count: 2, gap: 0.5, delay: 4.4, path: 1 },
      { type: 'riftchampion', count: 1, gap: 1.6, delay: 12.6, path: 1 },
    ],
  },
  {
    hp: 1.4,
    groups: [
      { type: 'prismdrake', count: 1, gap: 1.3, path: 0 },
      { type: 'rifthydra', count: 1, gap: 2.2, delay: 2.2, path: 0 },
      { type: 'riftchampion', count: 1, gap: 1.6, delay: 4.4, path: 0 },
      { type: 'gloommoth', count: 2, gap: 0.6, delay: 6.6, path: 0 },
      { type: 'gundrone', count: 1, gap: 0.7, delay: 8.8, path: 0 },
    ],
  },
  {
    hp: 1.65,
    groups: [
      { type: 'riftchampion', count: 1, gap: 1.6, path: 1 },
      { type: 'shadelord', count: 1, gap: 1.4, delay: 2.2, path: 1 },
      { type: 'prismdrake', count: 1, gap: 1.3, delay: 4.4, path: 1 },
      { type: 'mirrorknight', count: 1, gap: 1.8, delay: 6.6, path: 1 },
      { type: 'nullswarm', count: 3, gap: 0.5, delay: 8.8, path: 1 },
    ],
  },
  {
    hp: 1.95,
    groups: [
      { type: 'gloommoth', count: 2, gap: 0.6, path: 0 },
      { type: 'riftchampion', count: 1, gap: 1.6, delay: 2.2, path: 0 },
      { type: 'rifthydra', count: 1, gap: 2.2, delay: 4.4, path: 0 },
      { type: 'prismdrake', count: 1, gap: 1.3, delay: 6.6, path: 0 },
      { type: 'mirrorknight', count: 1, gap: 1.8, delay: 8.8, path: 0 },
      { type: 'jettrooper', count: 2, gap: 0.6, delay: 11, path: 0 },
    ],
  },
  {
    hp: 2.25,
    groups: [
      { type: 'riftchampion', count: 1, gap: 1.6, path: 0 },
      { type: 'voidhulk', count: 1, gap: 3, delay: 2.2, path: 1 },
      { type: 'gloommoth', count: 2, gap: 0.6, delay: 4.4, path: 0 },
      { type: 'shadelord', count: 1, gap: 1.4, delay: 6.6, path: 1 },
      { type: 'prismdrake', count: 1, gap: 1.3, delay: 8.8, path: 1 },
      { type: 'rifthydra', count: 1, gap: 2.2, delay: 11, path: 0 },
      { type: 'nullswarm', count: 4, gap: 0.5, delay: 13.2, path: 1 },
      { type: 'gundrone', count: 1, gap: 0.7, delay: 15.4, path: 0 },
    ],
  },
  {
    hp: 2.6,
    groups: [
      { type: 'gloommoth', count: 2, gap: 0.6, path: 0 },
      { type: 'mirrorknight', count: 1, gap: 1.8, delay: 2.2, path: 1 },
      { type: 'prismdrake', count: 1, gap: 1.3, delay: 4.4, path: 1 },
      { type: 'rifthydra', count: 1, gap: 2.2, delay: 6.6, path: 0 },
      { type: 'heartrift', count: 1, gap: 1, delay: 8.8, path: 2, finalOnly: true },
      { type: 'riftchampion', count: 1, gap: 1.6, delay: 11, path: 0 },
      { type: 'riftchampion', count: 1, gap: 1.6, delay: 13.2, path: 1 },
      { type: 'shadelord', count: 1, gap: 1.4, delay: 15.4, path: 0 },
      { type: 'nullswarm', count: 4, gap: 0.5, delay: 17.6, path: 1 },
      { type: 'jettrooper', count: 2, gap: 0.6, delay: 19.8, path: 1 },
    ],
  },
];

export const W8_LEVEL5: LevelConfig = {
  ...W8_LEVEL4,
  id: 'w8-l5',
  num: 5,
  name: 'Heart of the Rift',
  headline: 'Hold the Heart of the Rift',
  description:
    'Two rifts and one last road that winds around a deep pit. The scout report tells you which rift is next. Hold the camp while you read long words from three worlds and the story of your own road, one part at a time.',
  wordsSummary: 'long words from three worlds: thun|der|storm, un|ex|pect|ed, in|ter|sec|tion, micro|scope, plus runes and a story in eight parts',
  rewardSummary: 'The last rift is shut. World 8 complete',
  nextLevelId: undefined,
  vowels: ['multi3', 're', 'con_com', 'tele_auto'],
  lockGroups: { vccv: 'multi3', vcccv: 'multi3', compound: 'multi3', open: 'multi3', flex: 'multi3', v_v: 'multi3', cle: 'multi3', ed: 're', ing: 're', er_est: 're', ly: 're', ful_less: 're', ness_ment: 're', un: 're', dis_mis: 're', tion_sion: 're', ture: 're', able: 're', in_im: 'con_com', ex_sub: 'con_com', inter_trans: 'con_com', photo_micro: 'tele_auto', bio_geo: 'tele_auto', graph_meter: 'tele_auto' },
  lockNames: {
    multi3: { label: 'words in beats', shortLabel: 'beats' },
    re: { label: 'endings and prefixes', shortLabel: 'endings' },
    con_com: { label: 'Latin parts', shortLabel: 'Latin' },
    tele_auto: { label: 'Greek parts', shortLabel: 'Greek' },
  },
  runeRate: 0.1,
  realWords: W8_L5_REAL_WORDS,
  runes: W8_L5_RUNES,
  cutscenes: W8_L5_CUTSCENES,
  // S-527: the Heart of the Rift map, traced from the painting (Dec 28). Two rifts, west and east. Their roads meet at the top middle and
  // become one last road round a deep pit to the camp. The third road is the Heart's own way up the broken steps of the pit. No tower
  // stands over the open rift, on the pit, or on the two wide cracks (no open ground there). Do not change a point without Claude.
  backdropImage: '/src/assets/images/map_w8_l5_heart_of_the_rift_1798502161231.jpg',
  pathUv: [
    [0.2104, 0.0895], [0.2104, 0.1087], [0.2104, 0.1605], [0.2104, 0.1797], [0.2117, 0.1914], [0.2154, 0.2014],
    [0.2209, 0.208], [0.2275, 0.2104], [0.2382, 0.2104], [0.2596, 0.2104], [0.3235, 0.2104], [0.3873, 0.2104],
    [0.4511, 0.2104], [0.4725, 0.2104], [0.4832, 0.2104], [0.4898, 0.2127], [0.4953, 0.2193], [0.4991, 0.2293],
    [0.5004, 0.241], [0.5004, 0.2602], [0.5004, 0.2807], [0.5004, 0.2999], [0.4991, 0.3116], [0.4953, 0.3216],
    [0.4898, 0.3282], [0.4832, 0.3306], [0.4725, 0.3306], [0.4511, 0.3306], [0.3589, 0.3306], [0.3375, 0.3306],
    [0.3268, 0.3306], [0.3202, 0.3329], [0.3147, 0.3396], [0.3109, 0.3495], [0.3096, 0.3613], [0.3096, 0.3804],
    [0.3096, 0.4188], [0.3096, 0.5224], [0.3096, 0.5607], [0.3096, 0.5799], [0.3109, 0.5917], [0.3147, 0.6016],
    [0.3202, 0.6083], [0.3268, 0.6106], [0.3375, 0.6106], [0.3589, 0.6106], [0.4294, 0.6106], [0.4998, 0.6106],
    [0.5703, 0.6106], [0.6407, 0.6106], [0.6621, 0.6106], [0.6729, 0.6106], [0.6794, 0.6129], [0.685, 0.6196],
    [0.6887, 0.6296], [0.69, 0.6413], [0.69, 0.6605], [0.69, 0.6988], [0.69, 0.7218], [0.69, 0.7602],
    [0.69, 0.7794], [0.6887, 0.7911], [0.685, 0.8011], [0.6794, 0.8077], [0.6728, 0.8101], [0.6621, 0.81],
    [0.6407, 0.81], [0.5614, 0.8098], [0.4821, 0.8095], [0.4607, 0.8095], [0.45, 0.8095],
  ],
  extraPathsUv: [
    [
      [0.7904, 0.0895], [0.7904, 0.1087], [0.7904, 0.1605], [0.7904, 0.1797], [0.7891, 0.1914], [0.7853, 0.2014],
      [0.7798, 0.208], [0.7732, 0.2104], [0.7625, 0.2104], [0.7411, 0.2104], [0.6773, 0.2104], [0.6135, 0.2104],
      [0.5496, 0.2104], [0.5282, 0.2104], [0.5175, 0.2104], [0.5109, 0.2127], [0.5054, 0.2193], [0.5017, 0.2293],
      [0.5004, 0.241], [0.5004, 0.2602], [0.5004, 0.2807], [0.5004, 0.2999], [0.4991, 0.3116], [0.4953, 0.3216],
      [0.4898, 0.3282], [0.4832, 0.3306], [0.4725, 0.3306], [0.4511, 0.3306], [0.3589, 0.3306], [0.3375, 0.3306],
      [0.3268, 0.3306], [0.3202, 0.3329], [0.3147, 0.3396], [0.3109, 0.3495], [0.3096, 0.3613], [0.3096, 0.3804],
      [0.3096, 0.4188], [0.3096, 0.5224], [0.3096, 0.5607], [0.3096, 0.5799], [0.3109, 0.5917], [0.3147, 0.6016],
      [0.3202, 0.6083], [0.3268, 0.6106], [0.3375, 0.6106], [0.3589, 0.6106], [0.4294, 0.6106], [0.4998, 0.6106],
      [0.5703, 0.6106], [0.6407, 0.6106], [0.6621, 0.6106], [0.6729, 0.6106], [0.6794, 0.6129], [0.685, 0.6196],
      [0.6887, 0.6296], [0.69, 0.6413], [0.69, 0.6605], [0.69, 0.6988], [0.69, 0.7218], [0.69, 0.7602],
      [0.69, 0.7794], [0.6887, 0.7911], [0.685, 0.8011], [0.6794, 0.8077], [0.6728, 0.8101], [0.6621, 0.81],
      [0.6407, 0.81], [0.5614, 0.8098], [0.4821, 0.8095], [0.4607, 0.8095], [0.45, 0.8095],
    ],
    [
      [0.4943, 0.4284], [0.493, 0.4094], [0.4913, 0.386], [0.49, 0.367], [0.4821, 0.354], [0.4757, 0.3435],
      [0.4679, 0.3306], [0.4571, 0.3306], [0.4357, 0.3306], [0.3589, 0.3306], [0.3375, 0.3306], [0.3268, 0.3306],
      [0.3202, 0.3329], [0.3147, 0.3396], [0.3109, 0.3495], [0.3096, 0.3613], [0.3096, 0.3804], [0.3096, 0.4188],
      [0.3096, 0.5224], [0.3096, 0.5607], [0.3096, 0.5799], [0.3109, 0.5917], [0.3147, 0.6016], [0.3202, 0.6083],
      [0.3268, 0.6106], [0.3375, 0.6106], [0.3589, 0.6106], [0.4294, 0.6106], [0.4998, 0.6106], [0.5703, 0.6106],
      [0.6407, 0.6106], [0.6621, 0.6106], [0.6729, 0.6106], [0.6794, 0.6129], [0.685, 0.6196], [0.6887, 0.6296],
      [0.69, 0.6413], [0.69, 0.6605], [0.69, 0.6988], [0.69, 0.7218], [0.69, 0.7602], [0.69, 0.7794],
      [0.6887, 0.7911], [0.685, 0.8011], [0.6794, 0.8077], [0.6728, 0.8101], [0.6621, 0.81], [0.6407, 0.81],
      [0.5614, 0.8098], [0.4821, 0.8095], [0.4607, 0.8095], [0.45, 0.8095],
    ],
  ],
  riftUv: [0.2104, 0.0895],
  extraRiftsUv: [[0.7904, 0.0895], [0.4943, 0.4284]],
  riftsTakeTurns: true,
  pitLight: { at: [0.4986, 0.545], rx: 92, ry: 26 },
  campUv: [0.45, 0.8095],
  wardenUv: [0.51, 0.8661],
  riverUv: [],
  noBuildZones: [],
  noBuildPolys: [
    {
      label: "No tower can stand over the rift",
      points: [
        [0, 0], [1, 0], [1, 0.0972], [0, 0.0972],
      ],
    },
    {
      label: "No tower can stand on the pit",
      points: [
        [0.3829, 0.4731], [0.3864, 0.4476], [0.4, 0.422], [0.4143, 0.4003], [0.425, 0.3811], [0.4429, 0.3747],
        [0.4607, 0.3683], [0.4729, 0.3619], [0.5036, 0.3619], [0.5086, 0.3747], [0.5321, 0.3862], [0.5557, 0.3875],
        [0.5714, 0.4028], [0.5857, 0.4092], [0.5986, 0.4373], [0.6079, 0.4578], [0.6093, 0.4834], [0.6021, 0.5115],
        [0.5871, 0.5294], [0.5757, 0.5422], [0.5679, 0.555], [0.5464, 0.5627], [0.5286, 0.5691], [0.4929, 0.5729],
        [0.4514, 0.5665], [0.4414, 0.5754], [0.4229, 0.5703], [0.4121, 0.5575], [0.4121, 0.5371], [0.4, 0.5243],
        [0.39, 0.509],
      ],
    },
  ],
  bridgePolys: [],
  waterPolys: [],
  startCrystals: 940,
  defenders: [...W8_LEVEL4.defenders, 'fortress'],
  lockedSpecs: {},
  // The Chrono Tower does two fifths of its harm here, as on the last three levels (its slow is unchanged). The Gamma Ray's glow does half.
  trapPower: { chrono: 0.4, gammaray: 0.5 },
  waves: W8_L5_WAVES,
  wavesByDifficulty: { easy: W8_L5_WAVES_EASY },
  // S-527: health from the smart plans on the traced map (Dec 28; Expert judged with a 95% reader), and 10% more creatures on
  // Expert. Do not change without Claude.
  balance: { easy: 0.22, normal: 0.32, hard: 0.42, expert: 0.45 },
  countScale: { expert: 1.1 },
  enemiesSummary: 'Rift Champions in a thick coat and a shell, and the Heart of the Rift that comes up out of the pit',
};

// Expert Wave 1 for World 2 (Claude, S-51): main waves with only Wave 1 changed, so early Cinder Imps no longer leak before any plan can build.
W2_LEVEL2.wavesByDifficulty = { ...W2_LEVEL2.wavesByDifficulty, expert: [
  { hp: 1.0, groups: [
    { type: 'shieldbearer', count: 5, gap: 3.1 },
    { type: 'bat', count: 6, gap: 0.95, delay: 5 },
  ] },
  ...W2_LEVEL2.waves.slice(1),
] };
W2_LEVEL3.wavesByDifficulty = { ...W2_LEVEL3.wavesByDifficulty, expert: [
  { hp: 1.0, groups: [
    { type: 'shrieker', count: 6, gap: 2.3 },
    { type: 'cinderimp', count: 5, gap: 0.78, delay: 10 },
  ] },
  ...W2_LEVEL3.waves.slice(1),
] };
W2_LEVEL4.wavesByDifficulty = { ...W2_LEVEL4.wavesByDifficulty, expert: [
  { hp: 1.05, groups: [
    { type: 'shieldbearer', count: 5, gap: 2.6 },
    { type: 'weaver', count: 2, gap: 4.2, delay: 3.0 },
    { type: 'cinderimp', count: 5, gap: 0.78, delay: 10 },
  ] },
  ...W2_LEVEL4.waves.slice(1),
] };
W2_LEVEL5.wavesByDifficulty = { ...W2_LEVEL5.wavesByDifficulty, expert: [
  { hp: 1.08, groups: [
    { type: 'shieldbearer', count: 4, gap: 2.5 },
    { type: 'weaver', count: 1, gap: 3.8, delay: 3.0 },
    { type: 'shrieker', count: 5, gap: 1.95, delay: 5.5 },
    { type: 'cinderimp', count: 4, gap: 0.65, delay: 10 },
  ] },
  ...W2_LEVEL5.waves.slice(1),
] };

export const LEVELS: Record<string, LevelConfig> = {
  'w1-l1': LEVEL1,
  'w1-l2': LEVEL2,
  'w1-l3': LEVEL3,
  'w1-l4': LEVEL4,
  'w1-l5': LEVEL5,
  'w2-l1': W2_LEVEL1,
  'w2-l2': W2_LEVEL2,
  'w2-l3': W2_LEVEL3,
  'w2-l4': W2_LEVEL4,
  'w2-l5': W2_LEVEL5,
  'w3-l1': W3_LEVEL1,
  'w3-l2': W3_LEVEL2,
  'w3-l3': W3_LEVEL3,
  'w3-l4': W3_LEVEL4,
  'w3-l5': W3_LEVEL5,
  'w3-l6': W3_LEVEL6,
  'w4-l1': W4_LEVEL1,
  'w4-l2': W4_LEVEL2,
  'w4-l3': W4_LEVEL3,
  'w4-l4': W4_LEVEL4,
  'w4-l5': W4_LEVEL5,
  'w5-l1': W5_LEVEL1,
  'w5-l2': W5_LEVEL2,
  'w5-l3': W5_LEVEL3,
  'w5-l4': W5_LEVEL4,
  'w5-l5': W5_LEVEL5,
  'w6-l1': W6_LEVEL1,
  'w6-l2': W6_LEVEL2,
  'w6-l3': W6_LEVEL3,
  'w6-l4': W6_LEVEL4,
  'w6-l5': W6_LEVEL5,
  'w7-l1': W7_LEVEL1,
  'w7-l2': W7_LEVEL2,
  'w7-l3': W7_LEVEL3,
  'w7-l4': W7_LEVEL4,
  'w7-l5': W7_LEVEL5,
  'w8-l1': W8_LEVEL1,
  'w8-l2': W8_LEVEL2,
  'w8-l3': W8_LEVEL3,
  'w8-l4': W8_LEVEL4,
  'w8-l5': W8_LEVEL5,
};

export const LEVEL_ORDER: LevelId[] = [
  'w1-l1',
  'w1-l2',
  'w1-l3',
  'w1-l4',
  'w1-l5',
  'w2-l1',
  'w2-l2',
  'w2-l3',
  'w2-l4',
  'w2-l5',
  'w3-l1',
  'w3-l2',
  'w3-l3',
  'w3-l4',
  'w3-l5',
  'w3-l6',
  'w4-l1',
  'w4-l2',
  'w4-l3',
  'w4-l4',
  'w4-l5',
  'w5-l1',
  'w5-l2',
  'w5-l3',
  'w5-l4',
  'w5-l5',
  'w6-l1',
  'w6-l2',
  'w6-l3',
  'w6-l4',
  'w6-l5',
  'w7-l1',
  'w7-l2',
  'w7-l3',
  'w7-l4',
  'w7-l5',
  'w8-l1',
  'w8-l2',
  'w8-l3',
  'w8-l4',
  'w8-l5',
];

export interface WorldDef {
  id: WorldId;
  num: number;
  name: string;
  subtitle: string;
  levelIds: LevelId[];
}

export const WORLDS: Record<string, WorldDef> = {
  w1: {
    id: 'w1',
    num: 1,
    name: 'World 1: The Thornwood',
    subtitle: 'Short Vowels (a, e, i, o, u)',
    levelIds: ['w1-l1', 'w1-l2', 'w1-l3', 'w1-l4', 'w1-l5'],
  },
  w2: {
    id: 'w2',
    num: 2,
    name: 'World 2: The Sunken Foundry',
    subtitle: 'Digraphs & Blends (sh, ch, th, ck, blends)',
    levelIds: ['w2-l1', 'w2-l2', 'w2-l3', 'w2-l4', 'w2-l5'],
  },
  w3: {
    id: 'w3',
    num: 3,
    name: 'World 3: The Silver Spires',
    subtitle: 'Silent-E, Long Vowels, Blends and Endings · Free Placement',
    levelIds: ['w3-l1', 'w3-l2', 'w3-l3', 'w3-l4', 'w3-l5', 'w3-l6'],
  },
  w4: {
    id: 'w4',
    num: 4,
    name: 'World 4: The Drowned Coast',
    subtitle: 'Vowel Teams (ee, ea, ai, ay and more) · Two Rifts',
    levelIds: ['w4-l1', 'w4-l2', 'w4-l3', 'w4-l4', 'w4-l5'],
  },
  w5: {
    id: 'w5',
    num: 5,
    name: 'World 5: The Ashfall Caldera',
    subtitle: 'Vowels with r (ar, or and more) · Lava Bridges',
    levelIds: ['w5-l1', 'w5-l2', 'w5-l3', 'w5-l4', 'w5-l5'],
  },
  // S-287: World 6. More levels join levelIds as they are built.
  w6: {
    id: 'w6',
    num: 6,
    name: 'World 6: Skyport Zero',
    subtitle: 'Words in Two Parts (compound words, VC/CV and more) · Open Sky',
    levelIds: ['w6-l1', 'w6-l2', 'w6-l3', 'w6-l4', 'w6-l5'],
  },
  // S-369: World 7. More levels join levelIds as they are built.
  w7: {
    id: 'w7',
    num: 7,
    name: 'World 7: The Sunken Vault',
    subtitle: 'Words with Endings (-s, -ed, -ing and more) · The Old Vault',
    levelIds: ['w7-l1', 'w7-l2', 'w7-l3', 'w7-l4', 'w7-l5'],
  },
  // S-448: World 8. More levels join levelIds as they are built.
  w8: {
    id: 'w8',
    num: 8,
    name: 'World 8: The Rift Core',
    subtitle: 'Word Parts, Passages and a Story (sub-, tele-, bio- and more) · The Last Rift',
    levelIds: ['w8-l1', 'w8-l2', 'w8-l3', 'w8-l4', 'w8-l5'],
  },
};
export const WORLD_ORDER: WorldId[] = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8'];

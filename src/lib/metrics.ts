import {
  CREATURES,
  CreatureType,
  DEFENDERS,
  DefenderType,
  DifficultyId,
  getPatternRule,
  LEVEL_ORDER,
  LevelId,
  LEVELS,
  PatternKey,
  WardenVoiceId,
} from '../data/level1';
import { asSealLength, DEFAULT_SEAL_LENGTH, SealLength } from '../data/riftSeal';
import { lockKeyFor } from './lockRule';

const STORAGE_KEY = 'rift_runners_gemini_w1l1_v1';

// Builder-only access code (never saved as a setting, never shown in the UI)
export const BUILDER_CODE = 'runner-build';

export interface DifficultyDialRow {
  healthPct: number; // 25..300, default 100
  speedPct: number; // 50..200, default 100
  countPct: number; // 25..300, default 100
  extraWords: number; // -5..10, default 0
}

export type DifficultyDials = Record<DifficultyId, DifficultyDialRow>;

export const DEFAULT_DIFFICULTY_DIAL_ROW: DifficultyDialRow = {
  healthPct: 100,
  speedPct: 100,
  countPct: 100,
  extraWords: 0,
};

export function createDefaultDifficultyDials(): DifficultyDials {
  return {
    easy: { ...DEFAULT_DIFFICULTY_DIAL_ROW },
    normal: { ...DEFAULT_DIFFICULTY_DIAL_ROW },
    hard: { ...DEFAULT_DIFFICULTY_DIAL_ROW },
    expert: { ...DEFAULT_DIFFICULTY_DIAL_ROW },
  };
}

export function clampDialValue(field: keyof DifficultyDialRow, raw: number): number {
  const n = Number.isFinite(raw) ? Math.round(raw) : DEFAULT_DIFFICULTY_DIAL_ROW[field];
  if (field === 'healthPct') return Math.max(25, Math.min(300, n));
  if (field === 'speedPct') return Math.max(50, Math.min(200, n));
  if (field === 'countPct') return Math.max(25, Math.min(300, n));
  return Math.max(-5, Math.min(10, n));
}

export function getWordsBetweenWaves(
  baseWaveEvery: number,
  difficulty: DifficultyId,
  dials?: DifficultyDials
): number {
  const extra = dials?.[difficulty]?.extraWords ?? 0;
  return Math.max(3, Math.min(15, baseWaveEvery + extra));
}

export function formatDifficultyDialsTable(dials: DifficultyDials): string {
  const rows: Array<[string, DifficultyDialRow]> = [
    ['Easy  ', dials.easy],
    ['Normal', dials.normal],
    ['Hard  ', dials.hard],
    ['Expert', dials.expert],
  ];
  return [
    'Difficulty | Health % | Speed % | Count % | Extra Words',
    ...rows.map(
      ([label, r]) =>
        `${label}     | ${String(r.healthPct).padStart(7)}% | ${String(r.speedPct).padStart(6)}% | ${String(r.countPct).padStart(6)}% | ${r.extraWords >= 0 ? `+${r.extraWords}` : r.extraWords}`
    ),
  ].join('\n');
}

export interface GameSettings {
  font: 'lexend' | 'dyslexic';
  textSize: 'normal' | 'large' | 'xlarge';
  spanish: boolean;
  spanishL1Voice: boolean;
  slowBlendAudio: boolean;
  spanishRules: boolean;
  spanishCaptions: boolean;
  difficulty: DifficultyId;
  focusMode: boolean;
  speakFirst: number; // 0..3
  speakRunes: boolean;
  reducedMotion: boolean;
  voiceVol: number;
  musicVol: number;
  effectsVol: number;
  wardenVoice: WardenVoiceId;
  unlockAllLevels: boolean;
  readIntelAloud: boolean;
  showLevelReport: boolean;
  teacherCode: string;
  tapOnlyMode: boolean;
  chromeBackup: boolean; // S-339: Teacher setting. Chrome's own speech engine (sends audio to Google). Off by default.
  sealLength: SealLength; // S-153: Teacher setting, Rift Seal passage length (short, normal, long)
  languageAsked: boolean; // S-129: the first-launch Spanish help question was answered on this device
  skinShop: boolean; // S-213: Teacher setting, the Skins shop and the Level Report cog line show (on by default)
}

export interface PatternHistory {
  // Sequence of booleans: true = first-try clean read without help
  reads: boolean[];
  // Once mastered on a level, stays locked until manually cleared
  locked?: boolean;
}

export interface AccommodationSnapshot {
  ellSupports: string[]; // S-130: holds the Spanish help names (field name kept for older saves)
  readingSupports: string[];
  voiceAdaptations: string[];
  slowBlendUsed?: number;
  meaningTapped?: number;
  voiceFitMatches?: number; // every word accepted with a voice fit (Spanish or personal)
  spanishFitMatches?: number; // S-130: the part of voiceFitMatches the Spanish voice fit accepted
  tapChecks?: number; // S-130: sound checks asked (S-128 tap check)
  tapCheckRight?: number; // S-130: sound checks answered right
  helpUsed?: number;
}

// S-130: teacher-facing names. Student screens never show these lists.
export const SPANISH_HELP_NAMES = {
  spanishL1Voice: 'Spanish voice fit',
  slowBlendAudio: 'Slow Blend',
  spanish: 'Spanish word meanings',
  spanishRules: 'Spanish sound tips',
  spanishCaptions: 'Spanish captions',
} as const;

export const SPANISH_HELP_LABEL = 'Spanish help on (emergent bilingual supports)';

export const SPEECH_CAUTION =
  'Caution: speech checking can mishear accents. Use these counts with other classroom evidence.';

export const SOUND_CHECK_NOTE =
  'Sound check: when the mic could not tell an accent from a misread, the student picked the right sound by ear.';

export type WeaponSourceId = DefenderType | 'meteor' | 'megaForge';

export type WeaponTrackingKind = 'kills' | 'slowed' | 'held';

export interface WeaponCounts {
  /** Kills per weapon type for damage weapons (plus hero/forge blasts). */
  killsByWeapon: Partial<Record<WeaponSourceId, number>>;
  /** Unique creatures slowed or held per support weapon type (instead of kills). */
  supportByWeapon: Partial<Record<DefenderType, number>>;
}

export interface LevelCombatTracking extends WeaponCounts {
  /** Creatures that reached the anchor during the level, keyed by creature type. */
  leakedByCreature: Partial<Record<CreatureType, number>>;
}

export function getDefenderTrackingKind(type: DefenderType): WeaponTrackingKind {
  const base = DEFENDERS[type]?.levels[0];
  if (!base) return 'kills';
  // S-235: the Cryo Cannon slows, but it is a damage tower: it counts kills.
  if (type === 'cryo') return 'kills';
  if ((base.hold ?? 0) > 0) return 'held';
  if ((base.slow ?? 0) > 0) return 'slowed';
  return 'kills';
}

export function isSupportTrackerDefender(type: DefenderType): boolean {
  return getDefenderTrackingKind(type) !== 'kills';
}

export function getAllTimeDefenderTotal(
  totals: WeaponCounts | undefined,
  type: DefenderType
): number {
  if (!totals) return 0;
  if (isSupportTrackerDefender(type)) {
    return totals.supportByWeapon?.[type] ?? 0;
  }
  return totals.killsByWeapon?.[type] ?? 0;
}

export function createEmptyWeaponCounts(): WeaponCounts {
  return {
    killsByWeapon: {},
    supportByWeapon: {},
  };
}

function sanitizeCountMap<K extends string>(raw: unknown): Partial<Record<K, number>> {
  const out: Partial<Record<K, number>> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const n = Number(v);
    if (Number.isFinite(n) && n > 0) {
      out[k as K] = Math.round(n);
    }
  }
  return out;
}

export function mergeWeaponCounts(
  prev: WeaponCounts | undefined,
  delta: WeaponCounts | undefined
): WeaponCounts {
  const killsByWeapon: Partial<Record<WeaponSourceId, number>> = {
    ...(prev?.killsByWeapon || {}),
  };
  const supportByWeapon: Partial<Record<DefenderType, number>> = {
    ...(prev?.supportByWeapon || {}),
  };
  if (delta?.killsByWeapon) {
    for (const [k, v] of Object.entries(delta.killsByWeapon)) {
      if (typeof v === 'number' && v > 0) {
        const key = k as WeaponSourceId;
        killsByWeapon[key] = (killsByWeapon[key] ?? 0) + v;
      }
    }
  }
  if (delta?.supportByWeapon) {
    for (const [k, v] of Object.entries(delta.supportByWeapon)) {
      if (typeof v === 'number' && v > 0) {
        const key = k as DefenderType;
        supportByWeapon[key] = (supportByWeapon[key] ?? 0) + v;
      }
    }
  }
  return { killsByWeapon, supportByWeapon };
}

export function formatCombatTrackingDebugPayload(params: {
  levelId: LevelId;
  levelName: string;
  win: boolean;
  levelStats: LevelCombatTracking;
  allTimeTotals: WeaponCounts;
}) {
  const labelWeapon = (id: WeaponSourceId): string => {
    if (id === 'meteor') return 'Meteor Strike';
    if (id === 'megaForge') return 'Mega Forge Blast';
    return DEFENDERS[id]?.name || id;
  };
  const formatKills = (map: Partial<Record<WeaponSourceId, number>>) =>
    Object.fromEntries(
      Object.entries(map).map(([k, v]) => [labelWeapon(k as WeaponSourceId), v])
    );
  const formatSupport = (map: Partial<Record<DefenderType, number>>) =>
    Object.fromEntries(
      Object.entries(map).map(([k, v]) => {
        const type = k as DefenderType;
        const kind = getDefenderTrackingKind(type);
        return [`${labelWeapon(type)} (${kind})`, v];
      })
    );
  const formatLeaks = (map: Partial<Record<CreatureType, number>>) =>
    Object.fromEntries(
      Object.entries(map).map(([k, v]) => [CREATURES[k as CreatureType]?.name || k, v])
    );
  return {
    level: `${params.levelId} (${params.levelName})`,
    outcome: params.win ? 'win' : 'loss',
    levelKillsByWeapon: formatKills(params.levelStats.killsByWeapon),
    levelSupportByWeapon: formatSupport(params.levelStats.supportByWeapon),
    levelAnchorLeaks: formatLeaks(params.levelStats.leakedByCreature),
    allTimeKillsByWeapon: formatKills(params.allTimeTotals.killsByWeapon),
    allTimeSupportByWeapon: formatSupport(params.allTimeTotals.supportByWeapon),
    raw: {
      level: params.levelStats,
      allTime: params.allTimeTotals,
    },
  };
}

export interface BattleRecord {
  ts: number;
  levelId?: LevelId;
  win: boolean;
  stars: number;
  words: number;
  firstTry: number;
  waves: number;
  anchor: number;
  accommodations?: AccommodationSnapshot;
  combat?: LevelCombatTracking;
}

export interface PlacementStageResult {
  stageId: string;
  label: string;
  targetLevelId: LevelId;
  correct: number;
  total: number;
  passed: boolean;
  status: 'passed' | 'placed_here' | 'not_tested';
}

export interface PlacementReport {
  completedAt: number;
  recommendedLevelId: LevelId;
  unlockedLevelIds: LevelId[];
  clearedStageIds: string[];
  allMastered: boolean;
  stages: PlacementStageResult[];
}

export interface StoredProgress {
  settings: GameSettings;
  patterns: Record<string, PatternHistory>;
  levelPatterns: Record<string, Record<string, PatternHistory>>;
  totalForged: number;
  bestStars: number;
  wins: number;
  losses: number;
  seenHalfSpeedTip: boolean;
  seenKillCapTip: boolean;
  levelStars: Record<string, number>;
  levelWins: Record<string, number>;
  levelDifficultyStars: Record<string, Partial<Record<DifficultyId, number>>>;
  placement?: PlacementReport | null;
  tutorialDone?: boolean;
  introSeen?: boolean;
  teacherStartLevel?: LevelId;
  teacherUnlockedLevels?: LevelId[];
  battles: BattleRecord[];
  weaponTotals: WeaponCounts;
}

export const DEFAULT_SETTINGS: GameSettings = {
  font: 'lexend',
  textSize: 'normal',
  spanish: false,
  spanishL1Voice: false,
  slowBlendAudio: false,
  spanishRules: false,
  spanishCaptions: false,
  difficulty: 'normal',
  focusMode: false,
  speakFirst: 0,
  speakRunes: true,
  reducedMotion: false,
  voiceVol: 8,
  musicVol: 5,
  effectsVol: 8,
  wardenVoice: 'Leda',
  unlockAllLevels: false,
  readIntelAloud: false,
  showLevelReport: true,
  teacherCode: 'rift2026',
  tapOnlyMode: false,
  chromeBackup: false,
  sealLength: DEFAULT_SEAL_LENGTH,
  languageAsked: false,
  skinShop: true,
};

export function countActiveEllSupports(s: GameSettings): number {
  let count = 0;
  if (s.spanish) count += 1;
  if (s.spanishL1Voice) count += 1;
  if (s.slowBlendAudio) count += 1;
  if (s.spanishRules) count += 1;
  if (s.spanishCaptions) count += 1;
  return count;
}

export function buildAccommodationSnapshot(
  settings: GameSettings,
  voiceProfiles: Array<{
    pattern: string;
    mode?: string;
    labelNote?: string;
    targetFloor?: number;
    allowedHeard?: string[];
  }> = [],
  wordOverrides: Array<{ word: string; acceptedHeard: string[] }> = [],
  usage?: {
    slowBlendUsed?: number;
    meaningTapped?: number;
    voiceFitMatches?: number;
    spanishFitMatches?: number;
    tapChecks?: number;
    tapCheckRight?: number;
    helpUsed?: number;
  }
): AccommodationSnapshot {
  const ellSupports: string[] = [];
  if (settings.spanishL1Voice) ellSupports.push(SPANISH_HELP_NAMES.spanishL1Voice);
  if (settings.slowBlendAudio) ellSupports.push(SPANISH_HELP_NAMES.slowBlendAudio);
  if (settings.spanish) ellSupports.push(SPANISH_HELP_NAMES.spanish);
  if (settings.spanishRules) ellSupports.push(SPANISH_HELP_NAMES.spanishRules);
  if (settings.spanishCaptions) ellSupports.push(SPANISH_HELP_NAMES.spanishCaptions);

  const readingSupports: string[] = [];
  if (settings.font === 'dyslexic') readingSupports.push('OpenDyslexic Font');
  if (settings.textSize === 'large') readingSupports.push('Large Word Text');
  if (settings.textSize === 'xlarge') readingSupports.push('Extra Large Word Text');
  if (settings.focusMode) readingSupports.push('Focus Mode (0.5x Speed)');
  if (settings.reducedMotion) readingSupports.push('Reduced Motion');
  if (settings.speakFirst > 0) readingSupports.push(`Speak First (${settings.speakFirst} tries)`);
  if (!settings.speakRunes) readingSupports.push('Tap Mode for Runes');
  if (settings.tapOnlyMode) readingSupports.push('Tap only mode (no microphone)');
  if (settings.sealLength === 'short') readingSupports.push('Rift Seal length: short');
  if (settings.sealLength === 'long') readingSupports.push('Rift Seal length: long');

  const voiceAdaptations: string[] = [];
  for (const vp of voiceProfiles) {
    const label = getPatternRule(vp.pattern as PatternKey).label;
    if (vp.labelNote) {
      voiceAdaptations.push(`${label}: ${vp.labelNote}`);
    } else if (vp.mode === 'accommodation') {
      voiceAdaptations.push(
        `${label}: accepts ${vp.allowedHeard?.join(', ') || 'adapted sound'}`
      );
    } else {
      voiceAdaptations.push(`${label}: calibrated floor ${vp.targetFloor ?? 50}`);
    }
  }
  for (const wo of wordOverrides) {
    const variants = wo.acceptedHeard.map((h) => `"${h}"`).join(', ');
    voiceAdaptations.push(`Word "${wo.word}": counts ${variants}`);
  }

  return {
    ellSupports,
    readingSupports,
    voiceAdaptations,
    slowBlendUsed: usage?.slowBlendUsed ?? 0,
    meaningTapped: usage?.meaningTapped ?? 0,
    voiceFitMatches: usage?.voiceFitMatches ?? 0,
    spanishFitMatches: usage?.spanishFitMatches ?? 0,
    tapChecks: usage?.tapChecks ?? 0,
    tapCheckRight: usage?.tapCheckRight ?? 0,
    helpUsed: usage?.helpUsed ?? 0,
  };
}

// S-130: one list of support counts for the results box and every teacher note.
export function formatSupportUse(snapshot: AccommodationSnapshot): string[] {
  const parts: string[] = [];
  const all = snapshot.voiceFitMatches ?? 0;
  const spanishFit = Math.min(all, snapshot.spanishFitMatches ?? 0);
  const personalFit = all - spanishFit;
  if ((snapshot.helpUsed ?? 0) > 0) parts.push(`Audio help: ${snapshot.helpUsed}`);
  if ((snapshot.slowBlendUsed ?? 0) > 0) parts.push(`Slow Blend: ${snapshot.slowBlendUsed}`);
  if ((snapshot.meaningTapped ?? 0) > 0) {
    parts.push(`Spanish meanings tapped: ${snapshot.meaningTapped}`);
  }
  if (spanishFit > 0) parts.push(`Words accepted with the Spanish voice fit: ${spanishFit}`);
  if (personalFit > 0) parts.push(`Words accepted with a personal voice fit: ${personalFit}`);
  if ((snapshot.tapChecks ?? 0) > 0) {
    parts.push(`Sound checks: ${snapshot.tapCheckRight ?? 0} right of ${snapshot.tapChecks}`);
  }
  return parts;
}

function spanishHelpLine(prefix: string, snapshot: AccommodationSnapshot): string {
  return `${prefix}: ${snapshot.ellSupports.length > 0 ? snapshot.ellSupports.join(', ') : 'None'}`;
}

export function formatBattleTeacherNote(params: {
  worldName: string;
  levelNum: number;
  levelName: string;
  win: boolean;
  stars: number;
  waves: number;
  forged: number;
  firstTry: number;
  runes: number;
  runeFirst: number;
  practice: string[];
  locks: PatternLockStatus[];
  snapshot: AccommodationSnapshot;
  date?: Date;
}): string {
  const dt = (params.date || new Date()).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const accPct = params.forged > 0 ? Math.round((params.firstTry / params.forged) * 100) : 0;
  const runeLine =
    params.runes > 0
      ? `Nonsense runes: ${params.runeFirst}/${params.runes} first try`
      : 'Nonsense runes: 0';
  const lockLine = params.locks
    .map((l) => `${l.label} ${l.recentCorrect}/${l.need}${l.done ? ' (Mastered)' : ''}`)
    .join('; ');

  const usageParts = formatSupportUse(params.snapshot);

  const lines = [
    `Rift Runners Session Summary (${dt})`,
    `Stage: ${params.worldName}, Level ${params.levelNum}: ${params.levelName}`,
    `Outcome: ${params.win ? `Victory (${params.stars}/3 stars)` : 'Attempt completed'}, Waves cleared: ${params.waves}`,
    `Reading: ${params.forged} words forged, ${accPct}% first-try accuracy (${params.firstTry}/${params.forged}). ${runeLine}.`,
    `Rift Locks: ${lockLine}`,
    `Practice words: ${params.practice.length > 0 ? params.practice.join(', ') : 'None'}`,
    spanishHelpLine(SPANISH_HELP_LABEL, params.snapshot),
    `Reading/display supports: ${params.snapshot.readingSupports.length > 0 ? params.snapshot.readingSupports.join(', ') : 'Standard'}`,
    `Voice adaptations: ${params.snapshot.voiceAdaptations.length > 0 ? params.snapshot.voiceAdaptations.join('; ') : 'None'}`,
    `Support use in session: ${usageParts.length > 0 ? usageParts.join(', ') : 'None used'}`,
  ];
  if ((params.snapshot.tapChecks ?? 0) > 0) lines.push(SOUND_CHECK_NOTE);
  lines.push(SPEECH_CAUTION);
  return lines.join('\n');
}

export function formatPlacementTeacherNote(params: {
  report: PlacementReport;
  recommendedLabel: string;
  forged: number;
  firstTry: number;
  practice: string[];
  snapshot: AccommodationSnapshot;
  date?: Date;
}): string {
  const dt = (params.date || new Date()).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const accPct = params.forged > 0 ? Math.round((params.firstTry / params.forged) * 100) : 0;
  const stageLines = params.report.stages
    .filter((s) => s.status !== 'not_tested')
    .map(
      (s) =>
        `- ${s.label}: ${s.correct}/${s.total} (${s.passed ? 'Mastered / Placed past' : 'Recommended starting skill'})`
    );

  const lines = [
    `Rift Runners Basic Training Placement Report (${dt})`,
    `Assigned Starting Level: ${params.recommendedLabel}${params.report.allMastered ? ' (Cleared all 8 placement tiers)' : ''}`,
    `Opened Campaign Levels: ${params.report.unlockedLevelIds.length} of ${LEVEL_ORDER.length}`,
    `Overall Training Reads: ${params.forged} words forged, ${accPct}% first-try accuracy (${params.firstTry}/${params.forged})`,
    'Diagnostic Skill Tiers:',
    ...(stageLines.length > 0 ? stageLines : ['- No tiers completed yet.']),
    `Practice words: ${params.practice.length > 0 ? params.practice.join(', ') : 'None'}`,
    spanishHelpLine(SPANISH_HELP_LABEL, params.snapshot),
    `Reading/display supports: ${params.snapshot.readingSupports.length > 0 ? params.snapshot.readingSupports.join(', ') : 'Standard'}`,
    `Voice adaptations: ${params.snapshot.voiceAdaptations.length > 0 ? params.snapshot.voiceAdaptations.join('; ') : 'None'}`,
    SPEECH_CAUTION,
  ];
  return lines.join('\n');
}

export function getUnlockedLevelIds(progress: StoredProgress): Set<LevelId> {
  const unlocked = new Set<LevelId>(['w1-l1']);
  if (progress.settings.unlockAllLevels) {
    for (const id of LEVEL_ORDER) unlocked.add(id);
    return unlocked;
  }

  if (progress.placement?.unlockedLevelIds) {
    for (const id of progress.placement.unlockedLevelIds) {
      if (id !== 'placement') unlocked.add(id);
    }
  }

  if (progress.teacherUnlockedLevels) {
    for (const id of progress.teacherUnlockedLevels) {
      if (id !== 'placement') unlocked.add(id);
    }
  }

  // Winning any level opens that level plus the next level in campaign order
  for (const id of LEVEL_ORDER) {
    const won =
      (progress.levelWins?.[id] ?? 0) > 0 ||
      (progress.levelStars?.[id] ?? 0) > 0 ||
      (id === 'w1-l1' && progress.wins > 0);
    if (won) {
      unlocked.add(id);
      const nextId = LEVELS[id]?.nextLevelId;
      if (nextId) unlocked.add(nextId);
    }
  }

  return unlocked;
}

export function applyTeacherStartingLevel(
  progress: StoredProgress,
  targetLevelId: LevelId
): StoredProgress {
  const idx = LEVEL_ORDER.indexOf(targetLevelId);
  const toOpen = idx >= 0 ? LEVEL_ORDER.slice(0, idx + 1) : (['w1-l1'] as LevelId[]);
  const merged = new Set<LevelId>(progress.teacherUnlockedLevels || []);
  for (const id of toOpen) merged.add(id);
  const next: StoredProgress = {
    ...progress,
    teacherStartLevel: idx >= 0 ? targetLevelId : 'w1-l1',
    teacherUnlockedLevels: Array.from(merged),
  };
  saveProgress(next);
  return next;
}

export function formatOverallTeacherNote(params: {
  progress: StoredProgress;
  activeLevelLabel: string;
  locks: PatternLockStatus[];
  snapshot: AccommodationSnapshot;
  levelNameLookup: (id?: LevelId) => string;
  date?: Date;
}): string {
  const dt = (params.date || new Date()).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const lockLine = params.locks
    .map((l) => `${l.label} ${l.recentCorrect}/${l.need}${l.done ? ' (Mastered)' : ''}`)
    .join('; ');
  const recent = [...params.progress.battles].slice(-5).reverse();
  const recentLines =
    recent.length > 0
      ? recent.map((b) => {
          const bDate = new Date(b.ts).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
          });
          const pct = b.words > 0 ? Math.round((b.firstTry / b.words) * 100) : 0;
          const ellCount = b.accommodations?.ellSupports.length ?? 0;
          const accTag =
            ellCount > 0
              ? `Spanish help: ${ellCount} of 5 on`
              : b.accommodations?.voiceAdaptations.length
              ? `Voice fits: ${b.accommodations.voiceAdaptations.length}`
              : 'Standard';
          const checks = b.accommodations?.tapChecks ?? 0;
          const checkTag = checks > 0 ? ` | Sound checks ${b.accommodations?.tapCheckRight ?? 0}/${checks} right` : '';
          return `- ${bDate} | ${params.levelNameLookup(b.levelId)} | ${b.win ? `Win (${b.stars}*)` : 'Attempt'} | ${b.words}w (${pct}% first try) | ${accTag}${checkTag}`;
        })
      : ['- No completed battles recorded yet.'];

  const lines = [
    `Rift Runners Progress & Support Snapshot (${dt})`,
    `All-time totals: ${params.progress.totalForged} words forged, ${params.progress.wins} wins`,
    `Active stage (${params.activeLevelLabel}): ${lockLine}`,
    spanishHelpLine(`Current ${SPANISH_HELP_LABEL}`, params.snapshot),
    `Current reading/display supports: ${params.snapshot.readingSupports.length > 0 ? params.snapshot.readingSupports.join(', ') : 'Standard'}`,
    `Saved voice adaptations: ${params.snapshot.voiceAdaptations.length > 0 ? params.snapshot.voiceAdaptations.join('; ') : 'None'}`,
    'Recent sessions:',
    ...recentLines,
    SPEECH_CAUTION,
  ];
  return lines.join('\n');
}

const BASE_PATTERNS: PatternKey[] = ['a', 'e', 'i', 'o', 'u'];

function defaultProgress(): StoredProgress {
  return {
    settings: { ...DEFAULT_SETTINGS },
    patterns: {
      a: { reads: [] },
      e: { reads: [] },
      i: { reads: [] },
      o: { reads: [] },
      u: { reads: [] },
    },
    levelPatterns: {},
    totalForged: 0,
    bestStars: 0,
    wins: 0,
    losses: 0,
    seenHalfSpeedTip: false,
    seenKillCapTip: false,
    levelStars: { 'w1-l1': 0, 'w1-l2': 0, 'w1-l3': 0, 'w1-l4': 0, 'w1-l5': 0 },
    levelWins: { 'w1-l1': 0, 'w1-l2': 0, 'w1-l3': 0, 'w1-l4': 0, 'w1-l5': 0 },
    levelDifficultyStars: {},
    placement: null,
    tutorialDone: false,
    introSeen: false,
    teacherStartLevel: 'w1-l1',
    teacherUnlockedLevels: [],
    battles: [],
    weaponTotals: createEmptyWeaponCounts(),
  };
}

export function loadProgress(): StoredProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProgress();
    const parsed = JSON.parse(raw);
    const mergedSettings: GameSettings = { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) };
    mergedSettings.readIntelAloud = Boolean(mergedSettings.readIntelAloud);
    mergedSettings.showLevelReport = mergedSettings.showLevelReport !== false;
    mergedSettings.tapOnlyMode = mergedSettings.tapOnlyMode === true;
    mergedSettings.chromeBackup = mergedSettings.chromeBackup === true;
    mergedSettings.skinShop = mergedSettings.skinShop !== false;
    mergedSettings.sealLength = asSealLength(mergedSettings.sealLength);
    mergedSettings.wardenVoice = 'Leda';
    if (
      typeof mergedSettings.teacherCode !== 'string' ||
      !/^[A-Za-z0-9]{4,20}$/.test(mergedSettings.teacherCode)
    ) {
      mergedSettings.teacherCode = DEFAULT_SETTINGS.teacherCode;
    }
    // One-time migration so all nonsense runes turn on for spoken testing
    const migKey = `${STORAGE_KEY}_runes_speak_v2`;
    if (!localStorage.getItem(migKey)) {
      mergedSettings.speakRunes = true;
      localStorage.setItem(migKey, '1');
    }
    const bestStars = Number(parsed.bestStars || 0);
    const wins = Number(parsed.wins || 0);
    const parsedPatterns: Record<string, PatternHistory> = {};
    for (const k of BASE_PATTERNS) {
      parsedPatterns[k] = {
        reads: Array.isArray(parsed.patterns?.[k]?.reads)
          ? parsed.patterns[k].reads.slice(-120)
          : [],
      };
    }
    if (parsed.patterns && typeof parsed.patterns === 'object') {
      for (const [k, val] of Object.entries(parsed.patterns)) {
        if (!parsedPatterns[k]) {
          const reads = (val as any)?.reads;
          parsedPatterns[k] = { reads: Array.isArray(reads) ? reads.slice(-120) : [] };
        }
      }
    }

    const parsedStars: Record<string, number> = {
      'w1-l1': Number(parsed.levelStars?.['w1-l1'] ?? bestStars),
      'w1-l2': Number(parsed.levelStars?.['w1-l2'] ?? 0),
      'w1-l3': Number(parsed.levelStars?.['w1-l3'] ?? 0),
      'w1-l4': Number(parsed.levelStars?.['w1-l4'] ?? 0),
      'w1-l5': Number(parsed.levelStars?.['w1-l5'] ?? 0),
    };
    if (parsed.levelStars && typeof parsed.levelStars === 'object') {
      for (const [k, v] of Object.entries(parsed.levelStars)) {
        if (parsedStars[k] === undefined) parsedStars[k] = Number(v || 0);
      }
    }

    const parsedWins: Record<string, number> = {
      'w1-l1': Number(parsed.levelWins?.['w1-l1'] ?? wins),
      'w1-l2': Number(parsed.levelWins?.['w1-l2'] ?? 0),
      'w1-l3': Number(parsed.levelWins?.['w1-l3'] ?? 0),
      'w1-l4': Number(parsed.levelWins?.['w1-l4'] ?? 0),
      'w1-l5': Number(parsed.levelWins?.['w1-l5'] ?? 0),
    };
    if (parsed.levelWins && typeof parsed.levelWins === 'object') {
      for (const [k, v] of Object.entries(parsed.levelWins)) {
        if (parsedWins[k] === undefined) parsedWins[k] = Number(v || 0);
      }
    }

    const validDifficulties: DifficultyId[] = ['easy', 'normal', 'hard', 'expert'];
    const parsedLevelDifficultyStars: Record<string, Partial<Record<DifficultyId, number>>> = {};
    if (
      parsed.levelDifficultyStars &&
      typeof parsed.levelDifficultyStars === 'object' &&
      !Array.isArray(parsed.levelDifficultyStars)
    ) {
      for (const [lvId, diffMap] of Object.entries(parsed.levelDifficultyStars)) {
        if (diffMap && typeof diffMap === 'object' && !Array.isArray(diffMap)) {
          const cleaned: Partial<Record<DifficultyId, number>> = {};
          for (const diffId of validDifficulties) {
            const rawVal = (diffMap as Record<string, unknown>)[diffId];
            if (rawVal === undefined || rawVal === null || rawVal === '') continue;
            const n = Number(rawVal);
            if (Number.isFinite(n) && n >= 1 && n <= 3) {
              cleaned[diffId] = Math.round(n);
            }
          }
          if (Object.keys(cleaned).length > 0) {
            parsedLevelDifficultyStars[lvId] = cleaned;
          }
        }
      }
    } else {
      // One-time migration for older saves: prior level wins count as Easy wins
      const legacyIds = new Set([...Object.keys(parsedWins), ...Object.keys(parsedStars)]);
      for (const lvId of legacyIds) {
        const lvWinCount = parsedWins[lvId] ?? 0;
        const lvStarCount = parsedStars[lvId] ?? 0;
        if (lvWinCount > 0 || lvStarCount > 0) {
          parsedLevelDifficultyStars[lvId] = {
            easy: Math.max(1, Math.min(3, Math.round(lvStarCount || 1))),
          };
        }
      }
    }

    const parsedLevelPatterns: Record<string, Record<string, PatternHistory>> = {};
    if (parsed.levelPatterns && typeof parsed.levelPatterns === 'object') {
      for (const [lvId, lvMap] of Object.entries(parsed.levelPatterns)) {
        if (lvMap && typeof lvMap === 'object') {
          parsedLevelPatterns[lvId] = {};
          for (const [pat, val] of Object.entries(lvMap as Record<string, any>)) {
            parsedLevelPatterns[lvId][pat] = {
              reads: Array.isArray(val?.reads) ? val.reads.slice(-120) : [],
              locked: Boolean(val?.locked),
            };
          }
        }
      }
    } else {
      // One-time migration from legacy global locks: preserve filled locks for already-won levels
      for (const [lvId, lvWinCount] of Object.entries(parsedWins)) {
        if (lvWinCount > 0) {
          parsedLevelPatterns[lvId] = {};
          for (const [pat, hist] of Object.entries(parsedPatterns)) {
            parsedLevelPatterns[lvId][pat] = { reads: [...hist.reads] };
          }
        }
      }
    }

    const parsedBattles: BattleRecord[] = Array.isArray(parsed.battles)
      ? parsed.battles.slice(-20)
      : [];
    const parsedLosses =
      typeof parsed.losses === 'number'
        ? parsed.losses
        : parsedBattles.filter((b) => !b.win).length;

    return {
      settings: mergedSettings,
      patterns: parsedPatterns,
      levelPatterns: parsedLevelPatterns,
      totalForged: Number(parsed.totalForged || 0),
      bestStars,
      wins,
      losses: parsedLosses,
      seenHalfSpeedTip: Boolean(parsed.seenHalfSpeedTip),
      seenKillCapTip: Boolean(parsed.seenKillCapTip),
      levelStars: parsedStars,
      levelWins: parsedWins,
      levelDifficultyStars: parsedLevelDifficultyStars,
      placement:
        parsed.placement && typeof parsed.placement === 'object'
          ? (parsed.placement as PlacementReport)
          : null,
      tutorialDone: Boolean(parsed.tutorialDone),
      introSeen: Boolean(parsed.introSeen),
      teacherStartLevel:
        typeof parsed.teacherStartLevel === 'string' && LEVEL_ORDER.includes(parsed.teacherStartLevel as LevelId)
          ? (parsed.teacherStartLevel as LevelId)
          : 'w1-l1',
      teacherUnlockedLevels: Array.isArray(parsed.teacherUnlockedLevels)
        ? parsed.teacherUnlockedLevels.filter(
            (id: unknown): id is LevelId => typeof id === 'string' && LEVEL_ORDER.includes(id as LevelId)
          )
        : [],
      battles: parsedBattles,
      weaponTotals: {
        killsByWeapon: sanitizeCountMap<WeaponSourceId>(parsed.weaponTotals?.killsByWeapon),
        supportByWeapon: sanitizeCountMap<DefenderType>(parsed.weaponTotals?.supportByWeapon),
      },
    };
  } catch {
    return defaultProgress();
  }
}

export function saveProgress(data: StoredProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota issues
  }
}

export function recordPatternRead(
  progress: StoredProgress,
  patternRaw: PatternKey,
  firstTryClean: boolean,
  levelId?: LevelId,
  mastery?: { window: number; need: number },
  lockGroups?: Partial<Record<PatternKey, PatternKey>>
): StoredProgress {
  const pattern = lockKeyFor(patternRaw); // S-201: head words count toward the ea lock
  // S-276: on a level with locks by sound, its own lock counts under the group; the all-time record keeps the spelling.
  const lockPattern = lockKeyFor(patternRaw, lockGroups);
  const prev = progress.patterns[pattern]?.reads || [];
  const nextReads = [...prev, firstTryClean].slice(-120);

  let nextLevelPatterns = progress.levelPatterns;
  if (levelId) {
    const prevLv = progress.levelPatterns?.[levelId] || {};
    const prevEntry = prevLv[lockPattern];
    const prevLvReads = prevEntry?.reads || [];
    const nextLvReads = [...prevLvReads, firstTryClean].slice(-120);
    const hitMastery = mastery
      ? nextLvReads.length >= mastery.window &&
        nextLvReads.slice(-mastery.window).filter(Boolean).length >= mastery.need
      : false;
    const isLocked = Boolean(prevEntry?.locked) || hitMastery;

    nextLevelPatterns = {
      ...progress.levelPatterns,
      [levelId]: {
        ...prevLv,
        [lockPattern]: { reads: nextLvReads, locked: isLocked },
      },
    };
  }

  const next: StoredProgress = {
    ...progress,
    totalForged: progress.totalForged + 1,
    patterns: {
      ...progress.patterns,
      [pattern]: { reads: nextReads },
    },
    levelPatterns: nextLevelPatterns,
  };
  saveProgress(next);
  return next;
}

export function clearPatternLocks(
  progress: StoredProgress,
  patterns?: PatternKey[],
  levelId?: LevelId
): StoredProgress {
  if (levelId) {
    const prevLv = progress.levelPatterns?.[levelId] || {};
    const nextLv: Record<string, PatternHistory> = { ...prevLv };
    const keys = patterns ?? Object.keys(nextLv);
    for (const p of keys) {
      nextLv[p] = { reads: [], locked: false };
    }
    const next: StoredProgress = {
      ...progress,
      levelPatterns: {
        ...progress.levelPatterns,
        [levelId]: nextLv,
      },
    };
    saveProgress(next);
    return next;
  }

  const keys = patterns ?? Object.keys(progress.patterns);
  const nextPatterns = { ...progress.patterns };
  for (const p of keys) {
    nextPatterns[p] = { reads: [] };
  }
  const next: StoredProgress = {
    ...progress,
    patterns: nextPatterns,
    levelPatterns: {},
  };
  saveProgress(next);
  return next;
}

export interface PatternLockStatus {
  vowel: PatternKey;
  label: string;
  recentCount: number;
  recentCorrect: number;
  need: number;
  window: number;
  done: boolean;
}

export function getPatternLocks(
  progress: StoredProgress,
  patterns: PatternKey[] = ['a', 'i'],
  windowSize = 10,
  need = 9,
  levelId?: LevelId
): PatternLockStatus[] {
  const sourceMap = levelId ? progress.levelPatterns?.[levelId] || {} : progress.patterns;
  return patterns.map((p) => {
    const entry = sourceMap[p];
    const reads = entry?.reads || [];
    const slice = reads.slice(-windowSize);
    const correct = slice.filter(Boolean).length;
    const done = Boolean(entry?.locked) || (slice.length >= windowSize && correct >= need);
    return {
      vowel: p,
      label: (levelId && LEVELS[levelId]?.lockNames?.[p]?.label) || getPatternRule(p).label, // S-478
      recentCount: done ? windowSize : slice.length,
      recentCorrect: done ? need : correct,
      need,
      window: windowSize,
      done,
    };
  });
}

export interface ThenNowRow {
  vowel: PatternKey;
  label: string;
  totalReads: number;
  thenPct: number | null;
  nowPct: number;
  delta: number | null;
}

export function computeThenAndNow(
  progress: StoredProgress,
  patterns: PatternKey[] = ['a', 'i']
): {
  rows: ThenNowRow[];
  headline: string;
} {
  const rows: ThenNowRow[] = patterns.map((p) => {
    const reads = progress.patterns[p]?.reads || [];
    const last10 = reads.slice(-10);
    const nowPct = last10.length ? Math.round((last10.filter(Boolean).length / last10.length) * 100) : 0;
    const label = getPatternRule(p).label;
    if (reads.length >= 15) {
      const first10 = reads.slice(0, 10);
      const thenPct = Math.round((first10.filter(Boolean).length / first10.length) * 100);
      return {
        vowel: p,
        label,
        totalReads: reads.length,
        thenPct,
        nowPct,
        delta: nowPct - thenPct,
      };
    }
    return {
      vowel: p,
      label,
      totalReads: reads.length,
      thenPct: null,
      nowPct,
      delta: null,
    };
  });

  const bestGain = rows
    .filter((r) => r.delta !== null && r.delta > 0)
    .sort((a, b) => (b.delta || 0) - (a.delta || 0))[0];

  const headline = bestGain
    ? `${bestGain.label}: up ${bestGain.delta} points since your first tries`
    : `Holding strong with ${progress.totalForged} words forged all time`;

  return { rows, headline };
}

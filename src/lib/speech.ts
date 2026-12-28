import { isPartPattern, partOf, PART_LOUD_VOWEL, PART_R_VOWEL, PART_TILE_SOUNDS, type PartEnd, type PartWord } from '../data/partWords'; // S-415, S-430, S-425
import { decidePartCheck, decideLatinCheck, decideGreekCheck } from './tapCheck'; // S-415, S-447, S-465
import { isGreekPattern, greekOf, GREEK_LOUD_VOWEL, GREEK_R_VOWEL, type GreekWord } from '../data/greekWords'; // S-465
import { isLatinPattern, latinOf, LATIN_LOUD_VOWEL, LATIN_R_VOWEL, type LatinPrefix, type LatinWord } from '../data/latinWords'; // S-447
import { SPEECH_SCORE_CONFIG, WordEntry } from '../data/level1';
import { isStaticHosting } from './assetUrl';
import { decideTapCheck, decideEndingCheck, decidePrefixCheck, TapCheck, AIR_EAR_PARTNERS } from './tapCheck';
import { endingOf, isEndingPattern, EndingWord, BEAT_ENDINGS } from '../data/endingWords'; // S-368
import { isPrefixPattern, prefixOf, PREFIX_BASE_RULES, type Prefix, type PrefixWord } from '../data/prefixWords'; // S-395, S-404
import { NoiseFloor } from './noiseFloor';

const DIRECT_SPEECH_WORKER_URL = 'https://rift-runners-speech.jimmaoscott.workers.dev';

export type SpeechEngineMode = 'azure' | 'chrome' | 'off';

export interface ObservedPhoneme {
  targetIpa?: string;
  targetScore?: number;
  heardIpa?: string;
  wordScore?: number;
}

export interface SpeechDiagnostic {
  kind: 'pass' | 'quiet' | 'vowel_swap' | 'digraph_swap' | 'borderline' | 'consonant' | 'unclear' | 'ending'; // S-368: base heard, ending not
  expected?: string;
  heard?: string;
  score?: number;
  usedGrace?: boolean;
  usedProfile?: boolean;
  usedSpanishFit?: boolean; // S-130: the Spanish voice fit turned a miss into a pass (teacher note count)
  doubt?: { expected: string; heard: string }; // S-406: the word passed, but one sound may be another: the Forge asks a Sound check
  // S-430: a Shifting Sands miss that sits before an ending that was heard (or before a root that was heard). tile: which
  // tile, when the mic is sure. The Forge then leaves the ending's card closed and points at the tile.
  firstPart?: { tile?: number };
  observed?: ObservedPhoneme;
}

export interface ListenResult {
  outcome: 'match' | 'miss' | 'nothing' | 'down' | 'again' | 'switch' | 'tapcheck';
  engine: SpeechEngineMode;
  heard: string;
  note: string;
  reason?: string;
  diagnostic?: SpeechDiagnostic;
  // S-128: set only when outcome is 'tapcheck'.
  tapCheck?: TapCheck;
}

export interface ListenOptions {
  onLevel?: (level01: number) => void;
  onReady?: () => void;
  // S-128: the level's lock patterns. Only the Forge passes this; it turns the tap check on.
  taughtPatterns?: string[];
}

export interface PatternVoiceProfile {
  pattern: string;
  mode: 'calibrated' | 'grace' | 'accommodation';
  targetFloor: number;
  allowedHeard?: string[];
  allowContrastOverlap?: boolean;
  labelNote?: string;
  targetSampleScore?: number;
  contrastSampleScore?: number;
  updatedAt: number;
}

export interface WordVoiceOverride {
  word: string;
  acceptedHeard: string[];
  acceptedHeardIpa?: string[];
  updatedAt: number;
}

export interface CalibrationOutcome {
  adapted: boolean;
  reason:
    | 'already_clean'
    | 'calibrated_floor'
    | 'calibrated_signature'
    | 'same_sound_swap'
    | 'contrast_unclear'
    | 'too_quiet';
  profile?: PatternVoiceProfile;
  summary: string;
}

const MIC_GRACE_KEY = 'rift_runners_mic_grace_v1';
const VOICE_PROFILES_KEY = 'rift_runners_voice_profiles_v1';
const WORD_VOICES_KEY = 'rift_runners_word_voices_v1';

export function normalizePatternKey(pattern?: string): string {
  return String(pattern || '')
    .trim()
    .toLowerCase()
    .replace(/^[-_]+|[-_]+$/g, '');
}

function loadMicGraceSet(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(MIC_GRACE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.map((item) => normalizePatternKey(String(item))).filter(Boolean));
  } catch {
    return new Set();
  }
}

function saveMicGraceSet(set: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MIC_GRACE_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // ignore storage quota / private mode errors
  }
}

function loadVoiceProfiles(): Record<string, PatternVoiceProfile> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(VOICE_PROFILES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, PatternVoiceProfile> = {};
    for (const [k, val] of Object.entries(parsed)) {
      const key = normalizePatternKey(k);
      if (key && val && typeof val === 'object' && typeof (val as any).targetFloor === 'number') {
        out[key] = { ...(val as PatternVoiceProfile), pattern: key };
      }
    }
    return out;
  } catch {
    return {};
  }
}

function saveVoiceProfiles(map: Record<string, PatternVoiceProfile>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VOICE_PROFILES_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota / private mode errors
  }
}

function loadWordVoiceOverrides(): Record<string, WordVoiceOverride> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(WORD_VOICES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, WordVoiceOverride> = {};
    for (const [k, val] of Object.entries(parsed)) {
      const key = String(k || '').trim().toLowerCase();
      if (key && val && typeof val === 'object' && Array.isArray((val as any).acceptedHeard)) {
        out[key] = { ...(val as WordVoiceOverride), word: key };
      }
    }
    return out;
  } catch {
    return {};
  }
}

function saveWordVoiceOverrides(map: Record<string, WordVoiceOverride>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WORD_VOICES_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota / private mode errors
  }
}

let micGraceCache: Set<string> | null = null;
let voiceProfilesCache: Record<string, PatternVoiceProfile> | null = null;
let wordVoicesCache: Record<string, WordVoiceOverride> | null = null;

function getMicGraceStore(): Set<string> {
  if (!micGraceCache) {
    micGraceCache = loadMicGraceSet();
  }
  return micGraceCache;
}

function getVoiceProfileStore(): Record<string, PatternVoiceProfile> {
  if (!voiceProfilesCache) {
    voiceProfilesCache = loadVoiceProfiles();
  }
  return voiceProfilesCache;
}

function getWordVoiceStore(): Record<string, WordVoiceOverride> {
  if (!wordVoicesCache) {
    wordVoicesCache = loadWordVoiceOverrides();
  }
  return wordVoicesCache;
}

export function getWordVoiceOverride(word: string): WordVoiceOverride | null {
  const key = String(word || '').trim().toLowerCase();
  if (!key) return null;
  return getWordVoiceStore()[key] || null;
}

export function saveWordVoiceOverride(
  word: string,
  heardText: string,
  heardIpa?: string
): WordVoiceOverride | null {
  const key = String(word || '').trim().toLowerCase();
  if (!key) return null;
  const tokens = normTokens(heardText).filter((t) => t.length >= 2 && t !== key);
  if (!tokens.length && !heardIpa) return null;
  const store = getWordVoiceStore();
  const prev = store[key];
  const mergedHeard = Array.from(
    new Set([...(prev?.acceptedHeard || []), ...tokens].filter((t) => t !== key))
  );
  const mergedIpa = Array.from(
    new Set([...(prev?.acceptedHeardIpa || []), ...(heardIpa ? [heardIpa] : [])])
  );
  const next: WordVoiceOverride = {
    word: key,
    acceptedHeard: mergedHeard,
    acceptedHeardIpa: mergedIpa.length ? mergedIpa : undefined,
    updatedAt: Date.now(),
  };
  store[key] = next;
  saveWordVoiceOverrides(store);
  return next;
}

export function removeWordVoiceOverride(word: string): void {
  const key = String(word || '').trim().toLowerCase();
  if (!key) return;
  const store = getWordVoiceStore();
  delete store[key];
  saveWordVoiceOverrides(store);
}

export function getAllWordVoiceOverrides(): WordVoiceOverride[] {
  return Object.values(getWordVoiceStore());
}

export function clearAllWordVoiceOverrides(): void {
  const store = getWordVoiceStore();
  for (const k of Object.keys(store)) {
    delete store[k];
  }
  saveWordVoiceOverrides(store);
}

export function matchesWordVoiceOverride(
  word: string,
  heardTexts: string[],
  observedHeardIpa?: string,
  diagnosticKind?: string
): string | null {
  if (diagnosticKind === 'consonant') return null;
  const key = String(word || '').trim().toLowerCase();
  const ov = getWordVoiceOverride(word);
  if (!ov) return null;
  for (const tx of heardTexts) {
    for (const tok of normTokens(tx)) {
      if (tok !== key && ov.acceptedHeard.includes(tok)) {
        return tok;
      }
    }
  }
  if (observedHeardIpa && ov.acceptedHeardIpa?.includes(observedHeardIpa)) {
    return (
      ov.acceptedHeard.find((t) => t !== key) ||
      ipaToPlainSound(observedHeardIpa) ||
      observedHeardIpa
    );
  }
  return null;
}

const SPANISH_L1_STORAGE_KEY = 'rift_runners_spanish_l1_v1';
let spanishL1Cache: boolean | null = null;

export function getSpanishL1Mode(): boolean {
  if (spanishL1Cache !== null) return spanishL1Cache;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      spanishL1Cache = window.localStorage.getItem(SPANISH_L1_STORAGE_KEY) === '1';
      return spanishL1Cache;
    }
  } catch {
    // ignore
  }
  spanishL1Cache = false;
  return false;
}

export function setSpanishL1Mode(enabled: boolean): void {
  spanishL1Cache = Boolean(enabled);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SPANISH_L1_STORAGE_KEY, enabled ? '1' : '0');
    }
  } catch {
    // ignore
  }
}

export function matchesSpanishSBlendEpenthesis(target: string, heardTexts: string[]): string | null {
  const t = String(target || '').trim().toLowerCase();
  if (!/^s[ptkclmnw]/.test(t)) return null;
  const epenthetic = `e${t}`;
  for (const tx of heardTexts) {
    const toks = normTokens(tx);
    for (let i = 0; i < toks.length; i++) {
      if (toks[i] === epenthetic) return toks[i];
      if ((toks[i] === 'e' || toks[i] === 'eh') && toks[i + 1] === t) {
        return `${toks[i]} ${toks[i + 1]}`;
      }
    }
  }
  return null;
}

export function getVoiceProfile(pattern: string): PatternVoiceProfile | null {
  const key = normalizePatternKey(pattern);
  if (!key) return null;
  return getVoiceProfileStore()[key] || null;
}

export function saveVoiceProfile(profile: PatternVoiceProfile): void {
  const key = normalizePatternKey(profile.pattern);
  if (!key) return;
  const store = getVoiceProfileStore();
  store[key] = { ...profile, pattern: key };
  saveVoiceProfiles(store);
}

export function removeVoiceProfile(pattern: string): void {
  const key = normalizePatternKey(pattern);
  if (!key) return;
  const store = getVoiceProfileStore();
  delete store[key];
  saveVoiceProfiles(store);
}

export function getAllVoiceProfiles(): PatternVoiceProfile[] {
  return Object.values(getVoiceProfileStore());
}

export function saveSpeechAccommodation(
  pattern: string,
  sample: ListenResult,
  customNote?: string
): PatternVoiceProfile {
  const key = normalizePatternKey(pattern);
  const obs = sample.diagnostic?.observed;
  const cfg = DEFAULT_PATTERN_FLOOR[key] || { base: 55, min: 30, forbiddenSwaps: [] };
  const prev = getVoiceProfile(key);
  const heardSet = new Set<string>(prev?.allowedHeard || []);
  if (obs?.heardIpa) {
    heardSet.add(obs.heardIpa);
  }
  // If a student's ch sample came through as a sh-word transcript (e.g. Spanish L1 "ship" for "chip")
  // or sh came through as s/st (e.g. "rust" for "rush"), include the matching IPA signature cleanly.
  const heardLower = String(sample.heard || '').toLowerCase();
  if (key === 'ch' && (heardLower.includes('sh') || sample.diagnostic?.heard === 'sh')) {
    heardSet.add('ʃ');
  }
  if (key === 'sh' && (heardLower.endsWith('st') || heardLower.endsWith('s') || sample.diagnostic?.heard === 's')) {
    heardSet.add('s');
  }
  const allowedHeard = Array.from(heardSet);
  const plainList = allowedHeard.map((ipa) => ipaToPlainSound(ipa) || ipa).join('/');
  const labelNote =
    customNote ||
    (plainList
      ? `accepts "${plainList}" voice fit`
      : 'adapted to student voice');

  const rawScore = obs?.targetScore ?? sample.diagnostic?.score ?? 45;
  const floor = Math.max(cfg.min, Math.min(cfg.base - 6, Math.round(rawScore - 10)));

  const profile: PatternVoiceProfile = {
    pattern: key,
    mode: 'accommodation',
    targetFloor: floor,
    allowedHeard: allowedHeard.length ? allowedHeard : undefined,
    allowContrastOverlap: true,
    labelNote,
    targetSampleScore: Math.round(rawScore),
    updatedAt: Date.now(),
  };
  saveVoiceProfile(profile);
  return profile;
}

export function getPatternGrace(pattern: string): boolean {
  const key = normalizePatternKey(pattern);
  if (!key) return false;
  return getMicGraceStore().has(key) || Boolean(getVoiceProfileStore()[key]);
}

export function setPatternGrace(pattern: string, enabled: boolean): void {
  const key = normalizePatternKey(pattern);
  if (!key) return;
  const store = getMicGraceStore();
  if (enabled) {
    store.add(key);
  } else {
    store.delete(key);
    removeVoiceProfile(key);
  }
  saveMicGraceSet(store);
}

export function getAllPatternGrace(): string[] {
  const keys = new Set<string>([
    ...Array.from(getMicGraceStore()),
    ...Object.keys(getVoiceProfileStore()),
  ]);
  return Array.from(keys);
}

export function clearAllPatternGrace(): void {
  const store = getMicGraceStore();
  store.clear();
  saveMicGraceSet(store);
  const profiles = getVoiceProfileStore();
  for (const k of Object.keys(profiles)) {
    delete profiles[k];
  }
  saveVoiceProfiles(profiles);
  clearAllWordVoiceOverrides();
}

const DEFAULT_PATTERN_FLOOR: Record<string, { base: number; min: number; forbiddenSwaps: string[] }> = {
  sh: { base: 70, min: 36, forbiddenSwaps: ['tʃ'] },
  ch: { base: 70, min: 36, forbiddenSwaps: ['ʃ'] },
  th: { base: 48, min: 28, forbiddenSwaps: ['t', 'd'] },
  wh: { base: 50, min: 30, forbiddenSwaps: ['ɹ', 'r'] },
  ck: { base: 55, min: 32, forbiddenSwaps: ['g', 'd'] },
  bl: { base: 42, min: 26, forbiddenSwaps: [] },
  cl: { base: 42, min: 26, forbiddenSwaps: [] },
  fr: { base: 42, min: 26, forbiddenSwaps: ['w'] },
  gr: { base: 42, min: 26, forbiddenSwaps: ['w'] },
  sp: { base: 44, min: 26, forbiddenSwaps: [] },
  st: { base: 44, min: 26, forbiddenSwaps: [] },
  nd: { base: 42, min: 24, forbiddenSwaps: [] },
  mp: { base: 42, min: 24, forbiddenSwaps: [] },
  a: { base: 52, min: 28, forbiddenSwaps: ['æ', 'ɪ', 'ɑ', 'ɔ', 'ʌ', 'u', 'oʊ'].filter((x) => x !== 'æ') },
  e: { base: 52, min: 28, forbiddenSwaps: ['æ', 'ɑ', 'ɔ', 'ʌ', 'u', 'oʊ'] },
  i: { base: 52, min: 28, forbiddenSwaps: ['æ', 'ɑ', 'ɔ', 'ʌ', 'u', 'oʊ'] },
  o: { base: 52, min: 28, forbiddenSwaps: ['æ', 'ɪ', 'ɛ', 'i', 'eɪ'] },
  u: { base: 52, min: 28, forbiddenSwaps: ['æ', 'ɪ', 'ɛ', 'i', 'eɪ'] },
  a_e: { base: 52, min: 28, forbiddenSwaps: ['æ', 'ɪ', 'ɛ', 'ɑ', 'ɔ', 'ʌ', 'aɪ', 'oʊ'] },
  i_e: { base: 52, min: 28, forbiddenSwaps: ['ɪ', 'æ', 'ɛ', 'ɑ', 'ɔ', 'ʌ', 'eɪ', 'oʊ'] },
  o_e: { base: 52, min: 28, forbiddenSwaps: ['ɑ', 'ɔ', 'æ', 'ɪ', 'ɛ', 'ʌ', 'eɪ', 'aɪ'] },
  u_e: { base: 52, min: 28, forbiddenSwaps: ['ʌ', 'æ', 'ɪ', 'ɛ', 'ɑ', 'eɪ', 'aɪ'] },
  e_e: { base: 52, min: 28, forbiddenSwaps: ['ɛ', 'ɪ', 'æ', 'eɪ', 'aɪ', 'ɑ', 'ʌ', 'oʊ'] },
  ng: { base: 50, min: 28, forbiddenSwaps: ['n', 'm'] },
  nk: { base: 48, min: 26, forbiddenSwaps: ['n'] },
  tch: { base: 70, min: 36, forbiddenSwaps: ['ʃ'] },
  floss: { base: 50, min: 28, forbiddenSwaps: [] },
  lp: { base: 42, min: 24, forbiddenSwaps: [] },
  ft: { base: 42, min: 24, forbiddenSwaps: [] },
  xt: { base: 42, min: 24, forbiddenSwaps: [] },
  sk_end: { base: 42, min: 24, forbiddenSwaps: [] },
  st_end: { base: 42, min: 24, forbiddenSwaps: [] },
  soft_c: { base: 50, min: 28, forbiddenSwaps: ['k'] },
  soft_g: { base: 50, min: 28, forbiddenSwaps: ['g'] },
  blend3: { base: 42, min: 24, forbiddenSwaps: [] },
  long_closed: { base: 52, min: 28, forbiddenSwaps: ['ɪ', 'ɑ', 'ɔ', 'ʌ', 'ɛ', 'æ'] },
  br: { base: 42, min: 26, forbiddenSwaps: ['w'] },
  cr: { base: 42, min: 26, forbiddenSwaps: ['w'] },
  dr: { base: 42, min: 26, forbiddenSwaps: ['w'] },
  tr: { base: 42, min: 26, forbiddenSwaps: ['w'] },
  pr: { base: 42, min: 26, forbiddenSwaps: ['w'] },
  gl: { base: 42, min: 26, forbiddenSwaps: [] },
  pl: { base: 42, min: 26, forbiddenSwaps: [] },
  sl: { base: 42, min: 26, forbiddenSwaps: [] },
  sm: { base: 42, min: 26, forbiddenSwaps: [] },
  sn: { base: 42, min: 26, forbiddenSwaps: [] },
  sw: { base: 42, min: 26, forbiddenSwaps: [] },
  sk: { base: 42, min: 26, forbiddenSwaps: [] },
  sc: { base: 42, min: 26, forbiddenSwaps: [] },
  fl: { base: 42, min: 26, forbiddenSwaps: [] },
  tw: { base: 42, min: 26, forbiddenSwaps: [] },
  // S-159: vowel teams. ee and ea want long e (i); ai and ay want long a (eI).
  ee: { base: 52, min: 28, forbiddenSwaps: ['ɪ', 'ɛ', 'eɪ', 'æ', 'aɪ'] },
  ea: { base: 52, min: 28, forbiddenSwaps: ['ɪ', 'ɛ', 'eɪ', 'æ', 'aɪ'] },
  ai: { base: 52, min: 28, forbiddenSwaps: ['æ', 'ɛ', 'ɪ', 'i', 'aɪ'] },
  ay: { base: 52, min: 28, forbiddenSwaps: ['æ', 'ɛ', 'ɪ', 'i', 'aɪ'] },
  // S-166: igh wants long i (aI); oa long o (oU); ou the ow sound (aU); ow long o or ow by the word (see VOWEL_TEAM_WANT).
  igh: { base: 52, min: 28, forbiddenSwaps: ['ɪ', 'i', 'eɪ', 'æ'] },
  // S-302: y at the end of a one-part word (fly) wants long i, like igh.
  y_i: { base: 52, min: 28, forbiddenSwaps: ['ɪ', 'i', 'eɪ', 'æ'] },
  oa: { base: 52, min: 28, forbiddenSwaps: ['ɑ', 'ɔ', 'ʌ', 'aʊ', 'u'] },
  ow: { base: 52, min: 28, forbiddenSwaps: ['ɑ', 'ʌ', 'u'] },
  ou: { base: 52, min: 28, forbiddenSwaps: ['oʊ', 'ɑ', 'ʌ', 'u'] },
  // S-175: oi and oy want oi; aw and au want aw (the cot vowel counts too: SAME); never long o.
  oi: { base: 52, min: 28, forbiddenSwaps: ['oʊ', 'ɑ', 'aɪ', 'i'] },
  oy: { base: 52, min: 28, forbiddenSwaps: ['oʊ', 'ɑ', 'aɪ', 'i'] },
  aw: { base: 52, min: 28, forbiddenSwaps: ['oʊ', 'aʊ', 'eɪ', 'æ'] },
  au: { base: 52, min: 28, forbiddenSwaps: ['oʊ', 'aʊ', 'eɪ', 'æ'] },
  // S-186: oo wants either oo sound (moon or book), never long o or short o; ew and ue want oo or yoo; ea as in head
  // wants short e, never long e.
  oo: { base: 52, min: 28, forbiddenSwaps: ['oʊ', 'ɑ', 'ʌ', 'aʊ'] },
  ew: { base: 52, min: 28, forbiddenSwaps: ['oʊ', 'aʊ', 'i', 'ɛ'] },
  ue: { base: 52, min: 28, forbiddenSwaps: ['oʊ', 'ʌ', 'i', 'ɛ'] },
  ea_short: { base: 52, min: 28, forbiddenSwaps: ['i', 'eɪ', 'æ', 'ɪ'] },
  // S-233: ar wants the ar sound, never or, er or short a; or wants the or sound, never ar or er.
  ar: { base: 52, min: 28, forbiddenSwaps: ['ɔ', 'oʊ', 'ɝ', 'ɚ', 'æ'] },
  or: { base: 52, min: 28, forbiddenSwaps: ['ɑ', 'ɝ', 'ɚ', 'ʌ', 'aʊ'] },
  // S-246: er, ir and ur want the one er sound, never ar, or or a short vowel.
  er: { base: 52, min: 28, forbiddenSwaps: ['ɑ', 'ɔ', 'oʊ', 'æ', 'ʌ'] },
  ir: { base: 52, min: 28, forbiddenSwaps: ['ɑ', 'ɔ', 'oʊ', 'æ', 'ʌ'] },
  ur: { base: 52, min: 28, forbiddenSwaps: ['ɑ', 'ɔ', 'oʊ', 'æ', 'ʌ'] },
  // S-253: ore and oar want the or sound. The w rule's sound comes from the word, so only never-right vowels are listed.
  ore: { base: 52, min: 28, forbiddenSwaps: ['ɑ', 'ɝ', 'ɚ', 'ʌ', 'aʊ'] },
  oar: { base: 52, min: 28, forbiddenSwaps: ['ɑ', 'ɝ', 'ɚ', 'ʌ', 'aʊ'] },
  w_rule: { base: 52, min: 28, forbiddenSwaps: ['æ', 'eɪ', 'aɪ'] },
  // S-266: air and are want the air sound (as in chair), never the ear sound; ear and eer want the ear sound (near), never air.
  air: { base: 52, min: 28, forbiddenSwaps: ['ɪ', 'i', 'ɑ', 'ɔ', 'ɝ', 'ɚ', 'ʌ'] },
  are: { base: 52, min: 28, forbiddenSwaps: ['ɪ', 'i', 'ɑ', 'ɔ', 'ɝ', 'ɚ', 'ʌ'] },
  ear: { base: 52, min: 28, forbiddenSwaps: ['ɛ', 'e', 'eɪ', 'æ', 'ɑ', 'ɔ', 'ɝ', 'ɚ', 'ʌ'] },
  eer: { base: 52, min: 28, forbiddenSwaps: ['ɛ', 'e', 'eɪ', 'æ', 'ɑ', 'ɔ', 'ɝ', 'ɚ', 'ʌ'] },
};

export function calibratePatternFromSamples(
  pattern: string,
  targetWord: string,
  contrastWord: string,
  targetRes: ListenResult,
  contrastRes: ListenResult,
  label?: string
): CalibrationOutcome {
  const key = normalizePatternKey(pattern);
  const displayLabel = label || key;

  if (targetRes.outcome === 'match') {
    return {
      adapted: false,
      reason: 'already_clean',
      summary: `Your voice already passes cleanly on ${displayLabel}. No adjustment needed.`,
    };
  }

  const tObs = targetRes.diagnostic?.observed;
  const cObs = contrastRes.diagnostic?.observed;
  const tScore = tObs?.targetScore ?? targetRes.diagnostic?.score ?? 0;
  const tWordScore = tObs?.wordScore ?? 0;
  const cWordScore = cObs?.wordScore ?? 0;

  if (
    targetRes.outcome === 'nothing' ||
    targetRes.outcome === 'down' ||
    targetRes.outcome === 'again' ||
    (tWordScore < 32 && tScore < 22)
  ) {
    return {
      adapted: false,
      reason: 'too_quiet',
      summary: `The mic barely caught "${targetWord}". Lean a bit closer and try again, or turn on Mic Grace manually below.`,
    };
  }

  const cfg = DEFAULT_PATTERN_FLOOR[key] || { base: 55, min: 32, forbiddenSwaps: [] };
  const tHeard = tObs?.heardIpa;
  const cTarget = cObs?.targetIpa;
  const cHeard = cObs?.heardIpa;

  // Reject calibration if the student actually produced the contrast word's target sound
  // (for example, saying "chip" /tʃ/ when asked to read "ship" /ʃ/, or saying short "a" for short "i").
  const saidContrastSound =
    Boolean(tHeard && cTarget && tHeard === cTarget && tHeard !== tObs?.targetIpa) ||
    Boolean(tHeard && cfg.forbiddenSwaps.includes(tHeard) && tScore < 55);

  if (saidContrastSound) {
    return {
      adapted: false,
      reason: 'same_sound_swap',
      summary: `To the mic, "${targetWord}" sounded just like "${contrastWord}". Listen to both words side by side, then try again.`,
    };
  }

  const contrastReadable =
    contrastRes.outcome === 'match' ||
    cWordScore >= 38 ||
    (cObs?.targetScore ?? 0) >= 35;

  if (!contrastReadable) {
    return {
      adapted: false,
      reason: 'contrast_unclear',
      summary: `The mic did not clearly hear "${contrastWord}" for comparison. Try saying "${contrastWord}" once more, or toggle Mic Grace below.`,
    };
  }

  // Also check that both words didn't collapse to the exact same heard phoneme
  if (tHeard && cHeard && tHeard === cHeard && tObs?.targetIpa !== cObs?.targetIpa) {
    return {
      adapted: false,
      reason: 'same_sound_swap',
      summary: `Both "${targetWord}" and "${contrastWord}" sounded identical to the mic. Listen to the contrast above and try once more.`,
    };
  }

  const effectiveTargetScore = Math.max(tScore, Math.round(tWordScore * 0.7));
  const personalizedFloor = Math.max(
    cfg.min,
    Math.min(cfg.base - 4, Math.round(effectiveTargetScore - 10))
  );

  // If the student's voice consistently maps this target to a distinct non-contrast sound
  // (e.g., a mild lisp producing 's' for 'sh' while keeping 'ch' clearly /tʃ/), learn that signature!
  const allowedHeard: string[] = [];
  if (
    tHeard &&
    tHeard !== tObs?.targetIpa &&
    tHeard !== cTarget &&
    tHeard !== cHeard &&
    !cfg.forbiddenSwaps.includes(tHeard)
  ) {
    allowedHeard.push(tHeard);
  }

  const profile: PatternVoiceProfile = {
    pattern: key,
    mode: 'calibrated',
    targetFloor: personalizedFloor,
    allowedHeard: allowedHeard.length ? allowedHeard : undefined,
    targetSampleScore: Math.round(tScore),
    contrastSampleScore: Math.round(cObs?.targetScore ?? cWordScore),
    updatedAt: Date.now(),
  };

  saveVoiceProfile(profile);

  return {
    adapted: true,
    reason: allowedHeard.length ? 'calibrated_signature' : 'calibrated_floor',
    profile,
    summary: `Adapted Speak Mode to your voice for ${displayLabel}! Your reading clearly separates "${targetWord}" from "${contrastWord}", so scoring is now tuned for your voice while still catching sound swaps.`,
  };
}

export function inferWordPatterns(target: string, explicitPattern?: string): string[] {
  const keys = new Set<string>();
  const explicit = normalizePatternKey(explicitPattern);
  if (explicit) keys.add(explicit);
  // S-287: a two-syllable word (compound, VC/CV) is checked as a whole word; no single-sound key applies.
  if (TWO_SYLLABLE_KEYS.includes(explicit) || MULTI_PART_KEYS.includes(explicit) || isEndingPattern(explicit) || isPrefixPattern(explicit) || isPartPattern(explicit) || isLatinPattern(explicit) || isGreekPattern(explicit)) return Array.from(keys); // S-368, S-395, S-415, S-447, S-465
  const t = String(target || '').toLowerCase();
  if (t.includes('sh')) keys.add('sh');
  if (t.includes('ch')) keys.add('ch');
  if (t.includes('th')) keys.add('th');
  if (t.includes('wh')) keys.add('wh');
  if (t.endsWith('ck')) keys.add('ck');
  if (t.endsWith('ng') || t.endsWith('ngth')) keys.add('ng');
  if (t.endsWith('tch')) keys.add('tch');
  if (/[aeiou](ff|ll|ss|zz)$/.test(t)) keys.add('floss');
  if (/c[eiy]/.test(t)) keys.add('soft_c');
  if (t.endsWith('dge') || /[aeioun]ge$/.test(t)) keys.add('soft_g');
  if (/^(str|spr|scr|spl|thr|shr|squ)/.test(t)) keys.add('blend3');
  const blendMatch = /^(bl|cl|fl|gl|pl|sl|br|cr|dr|fr|gr|pr|tr|sp|st|sc|sk|sm|sn|sw|tw)/.exec(t);
  if (blendMatch) keys.add(blendMatch[1]);
  const endBlendMatch = /(nd|mp|nt|nk|ft|lt|lp|xt)$/.exec(t);
  if (endBlendMatch) keys.add(endBlendMatch[1]);
  if (t.endsWith('sk')) keys.add('sk_end');
  // S-159: vowel teams (only words with no other vowel team; ea is long e here, ay only at the end).
  // S-266: air, are, ear and eer words are r-controlled, not vowel teams, so they get no ee, ea or ai key.
  const airEarWord = ['air', 'are', 'ear', 'eer'].includes(explicit);
  if (t.includes('ee') && !airEarWord) keys.add('ee');
  if (t.includes('ea') && explicit !== 'ea_short' && !airEarWord) keys.add('ea');
  if (t.includes('ai') && !airEarWord) keys.add('ai');
  if (t.endsWith('ay')) keys.add('ay');
  // S-166: igh, oa, ow and ou.
  if (t.includes('igh')) keys.add('igh');
  if (t.includes('oa')) keys.add('oa');
  if (t.includes('ow')) keys.add('ow');
  if (t.includes('ou')) keys.add('ou');
  // S-175: oi, oy, aw, au; silent k and w.
  if (t.includes('oi')) keys.add('oi');
  if (t.includes('oy')) keys.add('oy');
  if (t.includes('aw')) keys.add('aw');
  if (t.includes('au')) keys.add('au');
  if (/^(kn|wr)/.test(t)) keys.add('kn_wr');
  // S-186: oo, ew, ue. Words of these patterns and of ea as in head get no single-vowel key (new is not short e).
  if (t.includes('oo')) keys.add('oo');
  if (t.includes('ew')) keys.add('ew');
  if (t.endsWith('ue')) keys.add('ue');
  if (/[aeiou]st$/.test(t)) keys.add('st_end');
  const vceMatch = /^[bcdfghjklmnpqrstvwxyz]*([aeiou])[bcdfghjklmnpqstvxz]e$/.exec(t);
  if (['oo', 'ew', 'ue', 'ea_short', 'ar', 'or', 'er', 'ir', 'ur', 'ore', 'oar', 'w_rule', 'air', 'are', 'ear', 'eer'].includes(explicit)) {
    // no single-vowel key (S-233: car is not short a)
  } else if (vceMatch && vceMatch[1]) {
    keys.add(`${vceMatch[1]}_e`);
  } else {
    const vm = /^[^aeiou]*([aeiou])[^aeiouy]*$/.exec(t);
    if (vm && vm[1]) keys.add(vm[1]);
  }
  return Array.from(keys);
}

// S-390 (Claude, Dec 23): wrong readings of World 6 words ("zemo" for zero, "sparple" for sparkle, "furtress" for fortress)
// passed, because the part checks average each part's scores and one wrong sound inside a part hardly moves the average. The
// checker does name the sound it heard, so this looks at its first guess for every sound of the word. A sound is swapped when
// the first guess is clearly another sound and the word's own sound is neither well scored nor a close second. Left alone, on
// purpose: a guess that is only the sound next door (sounds run together in long words), relaxed vowels (any weak vowel after
// the first beat, and every uh), pairs that talk blurs (t and d, s and z, j and ch, l and w, short e and short i), and with the Spanish
// voice fit the pairs Spanish does not keep apart. All limits come from saved checker replies (tools/robot-voice-test).
const LONG_SAME_CONS: string[][] = [['s', 'z'], ['dʒ', 'tʃ'], ['t', 'd'], ['θ', 'ð'], ['l', 'w']];
const LONG_SAME_CONS_ES: string[][] = [['b', 'v'], ['d', 'ð'], ['t', 'θ'], ['s', 'θ'], ['ʃ', 'tʃ']];
const LONG_NEAR_VOWEL: Record<string, string[]> = {
  'æ': ['a'], 'ɑ': ['ɔ', 'a', 'ʌ'], 'ɔ': ['ɑ', 'o', 'oʊ'], 'ʌ': ['ə', 'ɑ', 'ʊ'], 'ɛ': ['e', 'ɪ', 'ə'],
  'ɪ': ['i', 'ɨ', 'ə', 'ɛ'], 'i': ['ɪ', 'ɨ'], 'u': ['ʊ', 'ju'], 'ju': ['u', 'ʊ', 'ə'], 'eɪ': ['e', 'ɛ'], 'aɪ': ['a', 'ɔɪ', 'eɪ'],
  'oʊ': ['o', 'ɔ', 'ə'], 'aʊ': ['a'], 'ʊ': ['ə', 'u', 'ʌ'], 'ɑɹ': ['ɑ'], 'ɔɹ': ['ɔ', 'oʊ'], 'ɛɹ': ['ɛ', 'eɪ', 'æ'],
  'ɪɹ': ['ɪ', 'i'], 'ɝ': ['ɚ', 'ɜ', 'ə', 'ɹ'],
};
const LONG_NEAR_VOWEL_ES: Record<string, string[]> = {
  'æ': ['ɑ', 'ɛ', 'ʌ'], 'ɑ': ['æ', 'oʊ'], 'ʌ': ['æ', 'a'], 'ɛ': ['eɪ', 'æ'], 'eɪ': ['ɪ'], 'ɝ': ['ɛ', 'ɪ', 'i', 'u', 'ʊ', 'ɛɹ', 'ɪɹ'],
};
const LONG_WEAK_VOWELS = ['ə', 'ɨ', 'ɪ', 'ɛ', 'ʌ', 'ʊ'];
// After the first beat, a quick long i or ow is often heard as only a piece of its glide (sunlight, downtown).
const LONG_GLIDE_PIECES: Record<string, string[]> = { 'aɪ': ['ɪ', 'i', 'ɛ'], 'aʊ': ['ɔ', 'ɑ', 'ə', 'ʌ', 'oʊ'] };
const LONG_CAN_WEAKEN = ['æ', 'ɑ', 'ɔ', 'ʌ', 'ɛ', 'ɪ', 'ʊ', 'i'];
const LONG_R_FAR = ['eɪ', 'aɪ', 'aʊ', 'ɔɪ', 'ju']; // S-443: vowels far from every r vowel
const LONG_R_RIVALS = ['ɑɹ', 'ɔɹ', 'ɛɹ', 'ɪɹ', 'ɝ', 'ɔ', 'ɑ', 'ɛ', 'ɪ', 'i', 'oʊ', 'æ'];

/** S-390: the first clearly swapped sound of a World 6 word, or null. easier: the student has a voice fit or the easier mic. */
export function clearSoundSwap(
  ph: Array<{ p: string; score: number; best?: Array<{ p: string; score: number }> }>,
  easier: boolean,
  spanishL1: boolean
): { want: string; heard: string; score: number; vowel: boolean } | null {
  const rVowel = (p: string) => p.length > 1 && p.endsWith('ɹ');
  const isVowel = (p: string) => VOWELS.includes(p) || p === 'ɨ' || p === 'ɜ' || p === 'ju' || rVowel(p);
  const pairs = spanishL1 ? [...LONG_SAME_CONS, ...LONG_SAME_CONS_ES] : LONG_SAME_CONS;
  const sameCons = (a: string, b: string) => a === b || pairs.some((x) => x.includes(a) && x.includes(b));
  const ease = easier ? 15 : 0;
  const firstVowel = ph.findIndex((q) => isVowel(q.p));
  for (let i = 0; i < ph.length; i++) {
    const q = ph[i];
    const list = Array.isArray(q.best) ? q.best : [];
    const top = list[0];
    if (!top || !top.p) continue;
    const score = q.score || 0;
    const topScore = top.score || 0;
    const nextDoor = [ph[i - 1]?.p, ph[i + 1]?.p];
    const swap = (heard: string, vowel: boolean) => ({ want: q.p, heard, score: Math.round(score), vowel });
    const bestOf = (ok: (p: string) => boolean) => Math.max(0, ...list.filter((b) => ok(b.p)).map((b) => b.score || 0));

    if (!isVowel(q.p)) {
      if (nextDoor.includes(top.p) || isVowel(top.p) || sameCons(q.p, top.p) || topScore < 85) continue;
      if (['ʃ', 'tʃ'].includes(q.p) && ['ʃ', 'tʃ'].includes(top.p)) {
        if (score < (i === 0 ? 50 : 82) - ease) return swap(top.p, false);
        continue;
      }
      // The mic clips first sounds and last sounds are often said softly, so both need a lower score to count. m for n at the
      // end (poen for poem) is a clear swap, so it keeps the higher limit.
      const last = i === ph.length - 1;
      const afterS = ph[i - 1]?.p === 's' && ['p', 't', 'k'].includes(q.p); // the hiss of the s blurs the p, t or k after it
      const limit = i === 0 ? 25 : afterS ? 30 : last && !(NASAL.includes(q.p) && NASAL.includes(top.p)) ? 40 : 60;
      if (score < limit - ease && bestOf((p) => sameCons(q.p, p)) < 60) return swap(top.p, false);
      continue;
    }

    const near = [q.p, ...(LONG_NEAR_VOWEL[q.p] || []), ...(spanishL1 ? LONG_NEAR_VOWEL_ES[q.p] || [] : []), ...(i !== firstVowel ? LONG_GLIDE_PIECES[q.p] || [] : [])];
    if (rVowel(q.p)) {
      // "zemo" for zero: a clear other consonant and no r anywhere in the guesses.
      const cons = list.find((b) => !isVowel(b.p) && b.p !== 'ɹ' && !nextDoor.includes(b.p) && (b.score || 0) >= 85);
      if (cons && score < 45 - ease && !list.some((b) => /ɹ$/.test(b.p))) return swap(cons.p, false);
      // S-443: "explainer" for explorer. A long vowel in the r vowel's place, the r vowel itself at almost nothing, and no r close behind.
      if (LONG_R_FAR.includes(top.p) && !nextDoor.includes(top.p) && !near.includes(top.p) && topScore >= 95 && score < 15 && !list.some((b) => /[ɹɚɝ]$/.test(b.p) && (b.score || 0) >= 20) && bestOf((p) => near.includes(p)) < 20) return swap(top.p, true);
      if (nextDoor.includes(top.p) || near.includes(top.p) || topScore < 95 || !LONG_R_RIVALS.includes(top.p)) continue;
      const limit = q.p === 'ɪɹ' && ['ɛɹ', 'ɛ'].includes(top.p) ? 98 : top.p === 'ɝ' ? 60 : 80;
      if (score < limit - ease && bestOf((p) => near.includes(p)) < 60) return swap(top.p, true);
      continue;
    }
    if (q.p === 'ə' || q.p === 'ɚ' || !isVowel(top.p) || nextDoor.includes(top.p) || near.includes(top.p) || topScore < 95) continue;
    if (i !== firstVowel && LONG_WEAK_VOWELS.includes(top.p) && LONG_CAN_WEAKEN.includes(q.p)) continue;
    const own = bestOf((p) => near.includes(p));
    if ((score < 60 - ease && own < 80) || (score < 80 - ease && own < 50)) return swap(top.p, true);
  }
  return null;
}

// S-406 (Claude, Dec 24): the second pass. On words that were never used to set S-390, half of the wrong readings still passed
// ("plamet" for planet, "fifky" for fifty, "traivel" for travel): the checker scores the word's own sound high, yet its first
// guess is another sound. The same thing happens in a few right readings, so this cannot be a miss. It is a doubt: the word
// still passes here, and the Forge asks one Sound check with the word's own three choices. A doubt is:
//   - a consonant after the first sound whose first guess is another consonant at 98 or more, while the word's own sound
//     scored under 90 and is under 80 in the guesses; or
//   - a vowel that is not a relaxed uh or er, whose first guess is a vowel that is not near it, at 85 or more.
// Everything clearSoundSwap leaves alone is left alone here too (the sound next door, blurred pairs, weak vowels after the
// first beat, sh and ch, the Spanish voice fit pairs). Vowels with r are left to clearSoundSwap.
const DOUBT_CONS_GUESS = 98;
const DOUBT_CONS_SCORE = 90;
const DOUBT_CONS_OWN = 80;
const DOUBT_VOWEL_GUESS = 85;

/** S-406: the first doubtful sound of a World 6 word that passed, or null. */
export function clearSoundDoubt(
  ph: Array<{ p: string; score: number; best?: Array<{ p: string; score: number }> }>,
  spanishL1: boolean
): { want: string; heard: string; score: number; vowel: boolean } | null {
  const rVowel = (p: string) => p.length > 1 && p.endsWith('ɹ');
  const isVowel = (p: string) => VOWELS.includes(p) || p === 'ɨ' || p === 'ɜ' || p === 'ju' || rVowel(p);
  const pairs = spanishL1 ? [...LONG_SAME_CONS, ...LONG_SAME_CONS_ES] : LONG_SAME_CONS;
  const sameCons = (a: string, b: string) => a === b || pairs.some((x) => x.includes(a) && x.includes(b));
  const firstVowel = ph.findIndex((q) => isVowel(q.p));
  for (let i = 0; i < ph.length; i++) {
    const q = ph[i];
    const list = Array.isArray(q.best) ? q.best : [];
    const top = list[0];
    if (!top || !top.p || top.p === q.p) continue;
    if ([ph[i - 1]?.p, ph[i + 1]?.p].includes(top.p)) continue;
    const score = q.score || 0;
    const topScore = top.score || 0;
    const doubt = (vowel: boolean) => ({ want: q.p, heard: top.p, score: Math.round(score), vowel });
    if (!isVowel(q.p)) {
      if (i === 0 || isVowel(top.p) || sameCons(q.p, top.p) || topScore < DOUBT_CONS_GUESS) continue;
      if (['ʃ', 'tʃ'].includes(q.p) && ['ʃ', 'tʃ'].includes(top.p)) continue;
      const own = Math.max(0, ...list.filter((b) => sameCons(q.p, b.p)).map((b) => b.score || 0));
      if (own < DOUBT_CONS_OWN && score < DOUBT_CONS_SCORE) return doubt(false);
      continue;
    }
    if (q.p === 'ə' || q.p === 'ɚ' || rVowel(q.p) || !isVowel(top.p) || topScore < DOUBT_VOWEL_GUESS) continue;
    const near = [q.p, ...(LONG_NEAR_VOWEL[q.p] || []), ...(spanishL1 ? LONG_NEAR_VOWEL_ES[q.p] || [] : []), ...(i !== firstVowel ? LONG_GLIDE_PIECES[q.p] || [] : [])];
    if (near.includes(top.p)) continue;
    if (i !== firstVowel && LONG_WEAK_VOWELS.includes(top.p) && LONG_CAN_WEAKEN.includes(q.p)) continue;
    return doubt(true);
  }
  return null;
}

const plainSwapSound = (p: string) => (R_VOWEL_AS[p] && R_CONTROLLED_NAME[R_VOWEL_AS[p]]) || CONS_PLAIN[p] || ipaToPlainSound(p) || p;
const swapNote = (x: { want: string; heard: string; score: number } | null) => (x ? `, swap ${x.want}>${x.heard} ${x.score}` : '');
const doubtNote = (x: { want: string; heard: string; score: number } | null) => (x ? `, doubt ${x.want}>${x.heard} ${x.score}` : '');

// S-287 (Claude, Dec 18): two-syllable words (World 6). The whole word is checked: the relaxed second vowel and
// natural stress are accepted (button said "butn", common said "comun"), so no syllable's vowel is judged on its own.
// Both parts must be there: reading only the first part ("bas" for basket) is a miss. The phonemes are split between
// the first two vowels (half the consonants between them go to each part); each part's consonants must average at
// least the consonant floor, and the word score must pass.
// S-302 (Claude, Dec 19): open (robot), flex (cabin) and y as long e (happy) words are two-part words too. A first
// part that is one vowel (o in open) has no consonant, so that part is judged by its vowel score.
// S-312 (Claude, Dec 20): consonant-le (candle) and three middle consonants (hundred) are two-part words too. An le
// word is split in front of the consonant before its final l (can | dle, ta | ble), so "can" alone is a miss and a
// plain "candl" passes. A word that ends in a relaxed vowel (extra) keeps the relaxed-vowel rule.
export const TWO_SYLLABLE_KEYS = ['compound', 'vccv', 'open', 'flex', 'y_e', 'cle', 'vcccv'];
/** S-302: two-part keys where a final vowel must be heard (World 5 and Skyport Docks words keep their rule). */
export const VOWEL_END_KEYS = ['open', 'flex', 'y_e', 'vcccv'];
/** S-312: two-part keys split in front of the consonant before a final l (candle, table). */
export const LE_END_KEYS = ['cle'];

export function scoreTwoSyllableWord(
  w: { accuracy?: number },
  ph: Array<{ p: string; score: number }>,
  wordMin: number,
  consAvgMin: number,
  graceActive: boolean,
  usedProfile: boolean,
  vowelEndHeard = false,
  leEnd = false,
  spanishL1 = false
): { outcome: 'match' | 'miss'; note: string; diagnostic: SpeechDiagnostic } {
  const acc = Math.round(w.accuracy || 0);
  const vi = ph.map((q, i) => (VOWELS.includes(q.p) ? i : -1)).filter((i) => i >= 0);
  const tag = usedProfile ? ' [adapted]' : graceActive ? ' [grace]' : '';
  const avg = (xs: Array<{ score: number }>) => (xs.length ? xs.reduce((a, q) => a + (q.score || 0), 0) / xs.length : 100);
  let part1 = 100;
  let part2 = 100;
  // S-312: an le word splits in front of the consonant before the final l (k æ n | d ə l), whether or not a vowel
  // is heard before the l.
  let leSplit = -1;
  if (leEnd && ph.length >= 3 && ph[ph.length - 1].p === 'l') {
    let j = ph.length - 2;
    if (VOWELS.includes(ph[j].p)) j -= 1;
    if (j >= 1 && !VOWELS.includes(ph[j].p)) leSplit = j;
  }
  if (vi.length >= 2 || leSplit > 0) {
    const between = vi.length >= 2 ? vi[1] - vi[0] - 1 : 0;
    const split = leSplit > 0 ? leSplit : vi[0] + 1 + Math.floor(between / 2);
    const cons = (xs: Array<{ p: string; score: number }>) => xs.filter((q) => !VOWELS.includes(q.p));
    const c1 = cons(ph.slice(0, split));
    // S-302: with vowelEndHeard, a word that ends in a vowel (happy, hero, tiny) needs that vowel heard: the second
    // part's score is at most the end vowel's, so "hap" for happy is a miss (its p is in both).
    const tail = ph[ph.length - 1];
    const c2 = cons(ph.slice(split));
    // S-312: a final relaxed vowel (the a in extra) is not judged on its own, as in every two-part word.
    const endVowel = vowelEndHeard && tail && VOWELS.includes(tail.p) && tail.p !== 'ə' && ph.length - 1 >= split ? tail : null;
    part1 = Math.round(c1.length ? avg(c1) : avg(ph.slice(0, split)));
    part2 = Math.round(c2.length ? avg(c2) : avg(ph.slice(split)));
    if (endVowel) part2 = Math.min(part2, Math.round(endVowel.score || 0));
    // S-312: the le part counts only as well as its final l is heard, so "lit" for little is a miss (the t is in both).
    if (leSplit > 0) part2 = Math.min(part2, Math.round(tail.score || 0));
  }
  const partsPass = acc >= wordMin && part1 >= consAvgMin && part2 >= consAvgMin;
  const swap = partsPass ? clearSoundSwap(ph, graceActive || usedProfile, spanishL1) : null; // S-390
  const pass = partsPass && !swap;
  const doubt = pass ? clearSoundDoubt(ph, spanishL1) : null; // S-406
  const firstOnly = !partsPass && part1 >= consAvgMin && part2 < consAvgMin;
  return {
    outcome: pass ? 'match' : 'miss',
    note: `two parts ${part1}/${part2} word ${acc}${firstOnly ? ' (second part missing)' : ''}${swapNote(swap)}${doubtNote(doubt)}${tag}`,
    diagnostic: {
      kind: pass ? 'pass' : swap ? (swap.vowel ? 'vowel_swap' : 'consonant') : 'unclear',
      ...(swap ? { expected: plainSwapSound(swap.want), heard: plainSwapSound(swap.heard) } : {}),
      ...(doubt ? { doubt: { expected: plainSwapSound(doubt.want), heard: plainSwapSound(doubt.heard) } } : {}),
      score: acc,
      usedGrace: graceActive,
      usedProfile,
      observed: { wordScore: acc },
    },
  };
}

// S-326 (Claude, Dec 20): Storm Gantry. A long word (fantastic, helicopter) and a word with two vowels that split
// (lion) are checked part by part, the S-287 way extended to any number of parts. The phonemes are split between
// each pair of vowels next to each other in the word (half the consonants between them go to each side). Every
// part must be heard: a part's score is its consonants' average, or its vowel's score when it has no consonant (the
// o in radio). A word that ends in a vowel that is not a relaxed vowel needs that vowel heard (S-302). The word
// score must pass. Relaxed vowels inside a part are not judged, so a natural "animal" passes and "fantas" misses.
// Two vowels that split (v_v): the second vowel of the pair must be heard, so "line" misses for lion and "quite"
// for quiet. fuel, cruel, duel and poem are often said in one beat, which is a correct reading, so for those four
// the second vowel is not judged on its own.
export const MULTI_PART_KEYS = ['multi3', 'v_v'];
/** S-326: v_v words where a one-beat reading is correct (fyool, pome). */
export const ONE_BEAT_OK_WORDS = ['fuel', 'cruel', 'duel', 'poem'];

export function scoreMultiPartWord(
  w: { accuracy?: number },
  ph: Array<{ p: string; score: number }>,
  wordMin: number,
  consAvgMin: number,
  graceActive: boolean,
  usedProfile: boolean,
  splitVowelHeard = false,
  spanishL1 = false,
  rVowels = false // S-395: a vowel with its r in one sound (clear, fair) makes a beat too. Prefix words only.
): { outcome: 'match' | 'miss'; note: string; diagnostic: SpeechDiagnostic } {
  const acc = Math.round(w.accuracy || 0);
  const isBeat = (p: string) => VOWELS.includes(p) || (rVowels && p.length > 1 && p.endsWith('ɹ'));
  const vi = ph.map((q, i) => (isBeat(q.p) ? i : -1)).filter((i) => i >= 0);
  const tag = usedProfile ? ' [adapted]' : graceActive ? ' [grace]' : '';
  const avg = (xs: Array<{ score: number }>) => (xs.length ? xs.reduce((a, q) => a + (q.score || 0), 0) / xs.length : 100);
  const cuts: number[] = [];
  for (let k = 0; k + 1 < vi.length; k++) cuts.push(vi[k] + 1 + Math.floor((vi[k + 1] - vi[k] - 1) / 2));
  const bounds = [0, ...cuts, ph.length];
  const parts: number[] = [];
  for (let k = 0; k + 1 < bounds.length; k++) {
    const seg = ph.slice(bounds[k], bounds[k + 1]);
    const cons = seg.filter((q) => !isBeat(q.p));
    let score = Math.round(cons.length ? avg(cons) : avg(seg));
    // Two vowels that split: the part that starts with the second vowel needs that vowel heard.
    if (splitVowelHeard && k > 0 && vi[k] === vi[k - 1] + 1 && bounds[k] === vi[k]) {
      score = Math.min(score, Math.round(ph[vi[k]].score || 0));
    }
    parts.push(score);
  }
  const tail = ph[ph.length - 1];
  if (parts.length > 1 && tail && isBeat(tail.p) && tail.p !== 'ə') {
    parts[parts.length - 1] = Math.min(parts[parts.length - 1], Math.round(tail.score || 0));
  }
  const missing = parts.findIndex((p) => p < consAvgMin);
  const partsPass = acc >= wordMin && missing < 0;
  const swap = partsPass ? clearSoundSwap(ph, graceActive || usedProfile, spanishL1) : null; // S-390
  const pass = partsPass && !swap;
  const doubt = pass && !rVowels ? clearSoundDoubt(ph, spanishL1) : null; // S-406: not for prefix words until they are tested
  const partMissing = !partsPass && missing > 0 && parts.slice(0, missing).every((p) => p >= consAvgMin);
  return {
    outcome: pass ? 'match' : 'miss',
    note: `${parts.length} parts ${parts.join('/')} word ${acc}${partMissing ? ` (part ${missing + 1} missing)` : ''}${swapNote(swap)}${doubtNote(doubt)}${tag}`,
    diagnostic: {
      kind: pass ? 'pass' : swap ? (swap.vowel ? 'vowel_swap' : 'consonant') : 'unclear',
      ...(swap ? { expected: plainSwapSound(swap.want), heard: plainSwapSound(swap.heard) } : {}),
      ...(doubt ? { doubt: { expected: plainSwapSound(doubt.want), heard: plainSwapSound(doubt.heard) } } : {}),
      score: acc,
      usedGrace: graceActive,
      usedProfile,
      observed: { wordScore: acc },
    },
  };
}

function ipaToPlainSound(ipa?: string | null): string | undefined {
  if (!ipa) return undefined;
  const map: Record<string, string> = {
    'æ': 'short a',
    'ɛ': 'short e',
    'ɪ': 'short i',
    'ɑ': 'short o',
    'ɔ': 'short o',
    'ʌ': 'short u',
    'ə': 'short u',
    'eɪ': 'long a',
    'i': 'long e',
    'aɪ': 'long i',
    'oʊ': 'long o',
    'u': 'long u',
    'ʃ': 'sh',
    'tʃ': 'ch',
    'θ': 'th',
    'ð': 'th',
    'w': 'wh',
    'k': 'ck',
    's': 's',
    't': 't',
    'd': 'd',
    'g': 'g',
    'b': 'b',
    'p': 'p',
    'l': 'l',
    'z': 'z',
    'f': 'f',
    'v': 'v',
    'dʒ': 'j',
    'ʒ': 'zh',
    'ɹ': 'r',
    'n': 'n',
    'm': 'm',
    'ŋ': 'ng',
  };
  return map[ipa];
}

const VOWELS = [
  'æ', 'ɪ', 'ɛ', 'ɑ', 'ɔ', 'ʌ', 'ə', 'ʊ', 'i', 'u',
  'eɪ', 'aɪ', 'aʊ', 'ɔɪ', 'oʊ', 'ɝ', 'ɚ', 'a', 'e', 'o',
];

const SAME: Record<string, string[]> = {
  'æ': ['æ', 'a'],
  'ɪ': ['ɪ', 'i'],
  'ɛ': ['ɛ'],
  'ɑ': ['ɑ', 'ɔ'],
  'ɔ': ['ɔ', 'ɑ'],
  'ʌ': ['ʌ', 'ə'],
  'eɪ': ['eɪ', 'e'],
  'i': ['i'],
  'aɪ': ['aɪ'],
  'oʊ': ['oʊ', 'o'],
  'u': ['u'],
};

const NASAL = ['m', 'n', 'ŋ'];
// S-411 (Claude, Dec 24): one-beat words (Worlds 1 to 5). Robot voice tests found wrong vowels that pass ("jit" for jet,
// "chop" for chap, "curd" for card, "cone" for core): the word's own vowel scores well enough, yet the checker's first guess
// is plainly another vowel. A few right readings look the same, so this is never a miss. It is a doubt, as in S-406: the
// word still passes, and the Forge asks one Sound check with the word's own three choices. A doubt is:
//   - the first guess for the vowel is a vowel the word does not accept, at 95 or more, while the word's own vowel is under
//     80 in the guesses (or not in them); or
//   - an or, ore or oar word whose first guess is a plain long o with no r, while the or sound scored under 60.
// With the Spanish voice fit on, the vowel pairs Spanish does not keep apart are left alone.
const ONE_BEAT_DOUBT_GUESS = 95;
const ONE_BEAT_DOUBT_OWN = 80;
const OR_LONG_O_SCORE = 60;
const ONE_BEAT_NEAR_VOWEL_ES: Record<string, string[]> = {
  'æ': ['ɑ', 'ɔ', 'a'], 'ɑ': ['æ', 'a', 'oʊ', 'o'], 'ɔ': ['oʊ', 'o', 'æ'], 'ɪ': ['ɛ', 'i', 'e'], 'ɛ': ['ɪ', 'e', 'eɪ'],
  'ʌ': ['ɑ', 'ɔ', 'a', 'æ'], 'ɝ': ['ɛ', 'e', 'eɪ', 'i', 'ɪ', 'u', 'ʊ'],
};
const CONS_PLAIN: Record<string, string> = {
  b: 'b', d: 'd', f: 'f', g: 'g', h: 'h', j: 'y', k: 'k', l: 'l', m: 'm', n: 'n', p: 'p', s: 's', t: 't',
  v: 'v', w: 'w', z: 'z', ɹ: 'r', ŋ: 'ng', ʃ: 'sh', tʃ: 'ch', dʒ: 'j', θ: 'th', ð: 'th', ʒ: 'zh',
};
const SHORT: Record<string, string> = { a: 'æ', e: 'ɛ', i: 'ɪ', o: 'ɑ', u: 'ʌ' };
const LONG_VCE: Record<string, string> = { a: 'eɪ', e: 'i', i: 'aɪ', o: 'oʊ', u: 'u' };
// S-159: the vowel a vowel team word wants. Set only by the word's own pattern (ee, ea, ai, ay).
const VOWEL_TEAM_WANT: Record<string, string> = { ee: 'i', ea: 'i', ai: 'eɪ', ay: 'eɪ', igh: 'aɪ', y_i: 'aɪ', oa: 'oʊ', ou: 'aʊ', oi: 'ɔɪ', oy: 'ɔɪ', aw: 'ɔ', au: 'ɔ', ew: 'u', ue: 'u', ea_short: 'ɛ' };
// S-186: oo has two sounds. The word's vowelSound names the one it wants (oo_book: the book sound, else the moon sound),
// and either sound passes, because many students say roof and room with the book sound and Spanish has no book sound.
function ooWant(vowelSound?: string): string {
  return vowelSound === 'oo_book' ? 'ʊ' : 'u';
}
// S-233: ar and or (r-controlled vowels). Azure scores the vowel and its r as one sound (ar as in car, or as in
// corn). For an ar or or word that sound is read as its vowel alone, so the checks below treat it like any vowel.
// Unlike short o and aw, the ar vowel and the or vowel are never taken for each other: far read as for is a miss.
// S-266: air is ɛɹ and ear is ɪɹ; they are read as their vowel alone too.
const R_VOWEL_AS: Record<string, string> = { 'ɑɹ': 'ɑ', 'ɔɹ': 'ɔ', 'ɛɹ': 'ɛ', 'ɪɹ': 'ɪ', 'eɪɹ': 'ɛ', 'iɹ': 'ɪ', 'ɪɚ': 'ɪ', 'ɛɚ': 'ɛ' };
// S-266: air wants ɛ (e and a long a before r pass; so does a short a, a common r-colored a), ear wants ɪ (i passes).
const R_CONTROLLED_OK: Record<string, string[]> = { ar: ['ɑ', 'a'], or: ['ɔ', 'oʊ', 'o'], er: ['ɝ'], ir: ['ɝ'], ur: ['ɝ'], air: ['ɛ', 'e', 'eɪ', 'æ'], ear: ['ɪ', 'i'] };
// S-253: the sound a w-rule word wants: its vowelSound (o want, or war, er word, aw wall), else worked out from the word.
export function wRuleSound(word: string, vowelSound?: string): string {
  if (vowelSound === 'o' || vowelSound === 'or' || vowelSound === 'er' || vowelSound === 'aw') return vowelSound;
  const w = String(word || '').toLowerCase();
  if (/(w|qu)ar/.test(w)) return 'or';
  if (/wor/.test(w)) return 'er';
  return /all$/.test(w) ? 'aw' : 'o';
}
// S-246: er, ir and ur say one sound. Azure may write it several ways; all of them are read as ɝ.
const ER_KEYS = ['er', 'ir', 'ur'];
const ER_VOWEL_AS: Record<string, string> = { 'ɚ': 'ɝ', 'ɜ': 'ɝ', 'ɜɹ': 'ɝ', 'ɝɹ': 'ɝ', 'əɹ': 'ɝ', 'ɚɹ': 'ɝ' };
// S-246: the clear vowels a Spanish speaker may say before a tapped r (bird said close to "beerd").
const CLEAR_VOWELS = ['ɛ', 'e', 'eɪ', 'i', 'ɪ', 'u', 'ʊ'];
const R_CONTROLLED_NAME: Record<string, string> = { 'ɑ': 'ar', 'a': 'ar', 'ɔ': 'or', 'oʊ': 'or', 'o': 'or', 'ɝ': 'er', 'ɚ': 'er', 'ɛ': 'air', 'e': 'air', 'eɪ': 'air', 'æ': 'air', 'ɪ': 'ear', 'i': 'ear' };
// S-175: a kn or wr word wants the vowel its vowel tile says (vowelSound), else the vowel of the word without kn or wr.
const VOWEL_SOUND_WANT: Record<string, string> = { a_e: 'eɪ', e_e: 'i', i_e: 'aɪ', o_e: 'oʊ', u_e: 'u', ow_cow: 'aʊ' };
function knWrWant(target: string, vowelSound?: string): string | null {
  return (vowelSound && VOWEL_SOUND_WANT[vowelSound]) || shortVowel(String(target || '').toLowerCase().replace(/^(kn|wr)/, ''));
}
// S-166: ow has two sounds. The word's own vowelSound decides: ow_cow wants the ow sound (aU), any other ow word long o.
function owWant(vowelSound?: string): string {
  return vowelSound === 'ow_cow' ? 'aʊ' : 'oʊ';
}

function shortVowel(w: string): string | null {
  const s = String(w || '').toLowerCase();
  const vce = /^[bcdfghjklmnpqrstvwxyz]*([aeiou])[bcdfghjklmnpqstvxz]e$/.exec(s);
  if (vce && LONG_VCE[vce[1]]) return LONG_VCE[vce[1]];
  const m = /^[^aeiou]*([aeiou])[^aeiouy]*$/.exec(s);
  return m ? SHORT[m[1]] || null : null;
}

function normTokens(s: string): string[] {
  return String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9' ]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

export function acceptsWord(target: string, also?: string[]): string[] {
  const t = String(target).toLowerCase();
  const out = [t, ...(also || []).map((a) => String(a).toLowerCase())];
  const isSilentE = /^[bcdfghjklmnpqrstvwxyz]*[aeiou][bcdfghjklmnpqstvxz]e$/.test(t);
  // Gulf Coast pin/pen merger support (skip silent-e vowels so e.g. "theme" never accepts "thime")
  for (let i = 0; i < t.length - 1; i++) {
    if (isSilentE && i === t.length - 3) continue;
    if ((t[i] === 'i' || t[i] === 'e') && (t[i + 1] === 'm' || t[i + 1] === 'n')) {
      out.push(t.slice(0, i) + (t[i] === 'i' ? 'e' : 'i') + t.slice(i + 1));
    }
  }
  return out;
}

export function matchesChromeTranscript(
  target: string,
  transcripts: string[],
  also?: string[]
): boolean {
  const ok = acceptsWord(target, also);
  return transcripts.some((tx) => normTokens(tx).some((w) => ok.includes(w)));
}

// S-103: first-letter limits for start blends (bl, cl, fr, gr and the rest), set by Claude from the S-103 benchmark table (Dec 6).
// First letter heard as the l or r after it: dropped-letter readings (lack, lock) topped out at 88; correct blank scored 94 and 95.
const BLEND_LEAD_SWALLOW_FLOOR = 92;
// S-125 (Claude, Dec 6, from Mr. Scott's 82d82d1 mic test).
const ONSET_SWAP_MAX = 45; // first consonant of the word counts as swapped only under this score
const SH_CH_OWN_FIRST_MIN = 90; // ch, sh or tch passes when Azure's first guess is that sound at this score or more...
const SH_CH_OWN_FIRST_FLOOR = 40; // ...and the sound itself scored at least this
const X_K_MIN = 70; // the k in x fails under this score when Azure did not guess k or g at all
// First letter heard as some other sound while the l or r is clean (95 or more): its limit drops from 95 (grace 84) to 75.
const BLEND_CLEAN_LIQUID = 95;
const BLEND_LEAD_CLEAN_LIQUID_FLOOR = 75;
// Real letter swaps keep the old limit (plack for black, vrog for frog, glap for clap).
const BLEND_LEAD_NEAR_SWAPS: Record<string, string[]> = {
  b: ['p', 'd'], p: ['b'], d: ['b', 't'], t: ['d'], k: ['g'], g: ['k'], f: ['v', 'θ'], s: ['ʃ', 'z'],
};
// S-488 (Claude, Dec 27): the first sound of an l or r blend (the b of blast) is very short in normal speech. Mr. Scott's
// right readings of blast and blend were refused 5 times in 13 unless he stressed the b: the rest of the word scored 85 or
// more and only the checker's first guess for the b was another sound. His planned wrong reading "last" passed with the
// same scores, so that first guess cannot tell the two apart. When the first sound scored at least BLEND_LEAD_DOUBT_LEAD,
// the l or r is clean, the whole word scored well and the checker did not write the word without its first sound, this
// is no longer a miss. It is a doubt, as in S-406: the word passes and the Forge asks one Sound check.
const BLEND_LEAD_DOUBT_LEAD = 40;
const BLEND_LEAD_DOUBT_LIQUID = 84;
const BLEND_LEAD_DOUBT_WORD = 85;

// S-368 (Claude, Dec 22): Vault Gate. A word with an ending (jumped, boxes, hoping) is scored in two pieces. The base's
// sounds go through the base word's own rule from its earlier level, so hoped and hopped are told apart by the vowel. The
// ending is one sound (s, z, t, d) or a beat (iz, id, ing). It counts as heard when it scores, or when the checker's first
// guess is its twin (t and d, s and z sound alike at the end of a word). In a beat, either sound is enough, so "runnin'"
// passes. A clear base with no ending heard is a miss of the kind 'ending', which the Forge turns into a Sound check: a
// quiet or dropped ending is often how a student talks, and the mic alone cannot call it a reading miss.
const ENDING_TAILS: Record<string, string[][]> = {
  s: [['s', 'z']],
  z: [['z', 's']],
  t: [['t', 'd']],
  d: [['d', 't']],
  iz: [['ɪ', 'ə', 'ɨ', 'ɛ'], ['z', 's']],
  id: [['ɪ', 'ə', 'ɨ', 'ɛ'], ['d', 't']],
  ing: [['ɪ', 'i', 'ə', 'ɨ'], ['ŋ', 'n']],
};
const ENDING_BEAT_ONE_SOUND = 60;
const ES_LONG_E_GUESS = 95; // S-444

// S-381 (Claude, Dec 23): Rune Hall. -er, -est, -ly, -ful, -less, -ness and -ment are beats with a weak vowel, which English
// speakers say in more than one way (darkness with "niss" or "nuss", careful with "ful" or "full"), so that vowel is never
// judged by itself. What decides is the ending's own sound: the r vowel of -er (see erHeard), the s of -est, the l and long e of -ly, the f,
// l, n or m that starts the rest. Each row lists the shapes the checker may write, longest first. key: the place of the sound
// that must be heard. A soft last t (-est, -ment) or l (-ful) is how many people talk, so it is never asked for alone.
const ER_FORMS = ['ɚ', 'ɝ', 'ɜ', 'əɹ', 'ɜɹ', 'ɝɹ', 'ɚɹ'];
const WEAK_VOWELS = ['ə', 'ɪ', 'ɨ', 'ɛ', 'ʌ', 'ʊ', 'e', 'i'];
const BEAT_TAILS: Record<string, Array<{ shape: string[][]; key: number }>> = {
  er: [{ shape: [['ə', 'ɛ', 'ɪ'], ['ɹ']], key: 0 }, { shape: [[...ER_FORMS, 'ə']], key: 0 }],
  est: [{ shape: [WEAK_VOWELS, ['s'], ['t']], key: 1 }],
  ly: [{ shape: [['l'], ['i', 'ɪ']], key: 0 }],
  ful: [{ shape: [['f'], [...WEAK_VOWELS, 'u'], ['l']], key: 0 }, { shape: [['f'], ['l']], key: 0 }],
  less: [{ shape: [['l'], WEAK_VOWELS, ['s']], key: 0 }],
  ness: [{ shape: [['n'], WEAK_VOWELS, ['s']], key: 0 }],
  ment: [{ shape: [['m'], WEAK_VOWELS, ['n'], ['t']], key: 0 }],
};
type HeardSound = { p: string; score: number; best?: Array<{ p: string; score: number }> };
const topSound = (q?: HeardSound) => (q?.best?.[0] ? q.best[0].p : '');
// -er against -est. The checker listens for "faster", writes "faster" and can score the last sound 60 when the student read
// "fastest". Its own guesses tell the two apart: a real -er is an r vowel first, or a plain "uh" with nothing else close; -est
// (and -ly) puts a front vowel or an s, t or l first, or "uh" with a front vowel or s right behind it.
const FRONT_VOWELS = ['ɪ', 'ɨ', 'ɛ', 'i', 'e', 'eɪ', 'æ'];
const ER_RIVAL_CLOSE = 60;
// "explore" for explorer: the base ends in r, so an r there proves nothing. The er vowel itself must be among the guesses.
// The easier mic modes lower endMin; a score alone, with a consonant guessed first ("big" for bigger), still needs the full 35.
const ER_SCORE_ALONE = 35;
const soundGuess = (q: HeardSound, p: string) => (q.best || []).some((b) => b.p === p && b.score >= ER_RIVAL_CLOSE);
function erHeard(q: HeardSound, endMin: number, afterR: boolean): boolean {
  const top = topSound(q);
  if (afterR && !['ə', 'ʌ'].includes(top)) return soundGuess(q, 'ɚ') || soundGuess(q, 'ɝ');
  if (/[ɹɚɝɜ]$/.test(top)) return true;
  if ([...FRONT_VOWELS, 's', 'z', 't', 'l'].includes(top)) return false;
  if ((q.best || []).some((b) => [...FRONT_VOWELS, 's'].includes(b.p) && b.score >= ER_RIVAL_CLOSE)) return false;
  return ['ə', 'ʌ'].includes(top) || (q.score || 0) >= (VOWELS.includes(top) ? endMin : Math.max(endMin, ER_SCORE_ALONE));
}

/** S-381: how many sounds the ending takes, whether it was heard, and whether -ly was read "lie". Null: another shape. */
function readBeatEnding(raw: HeardSound[], end: string, endMin: number): { len: number; heard: boolean; lie: boolean } | null {
  const row = (BEAT_TAILS[end] || []).find(
    ({ shape }) => raw.length - shape.length >= 2 && shape.every((oks, i) => oks.includes(raw[raw.length - shape.length + i].p))
  );
  if (!row) return null;
  const tail = raw.slice(raw.length - row.shape.length);
  const ok = (q: HeardSound, also: string[] = []) => (q.score || 0) >= endMin || topSound(q) === q.p || also.includes(topSound(q));
  const key = tail[row.key];
  let heard = end === 'er' ? erHeard(key, endMin, /ɹ$/.test(raw[raw.length - tail.length - 1].p)) || (tail.length === 2 && /[ɹɚɝ]$/.test(topSound(tail[1]))) : ok(key);
  let lie = false;
  if (end === 'est') {
    // "fast" for fastest: the s can be the base word's own s, so the beat before it must be there too.
    heard = heard && ok(tail[0], WEAK_VOWELS);
  } else if (end === 'ly') {
    // "quick-lie": the checker can score the long e up to 79 there. A right -ly never brings a long i guess, so the guess decides.
    lie = soundGuess(tail[1], 'aɪ');
    heard = heard && !lie && ok(tail[1], ['i', 'ɪ', 'e', 'eɪ']);
  } else if (end !== 'er') {
    // The rest of the beat: its vowel or its next consonant, so a base that ends in the same sound is not enough.
    heard = heard && tail.slice(1).some((q, i) => ok(q, VOWELS.includes(row.shape[i + 1][0]) ? WEAK_VOWELS : []));
  }
  return { len: tail.length, heard, lie };
}

/** S-381: the base's sounds as its own level's check expects them. */
function baseSoundsBeforeBeat(sounds: HeardSound[], info: EndingWord): HeardSound[] {
  const out = sounds.map((q) => ({ ...q }));
  const lift = (q: HeardSound, to: number) => { q.score = Math.max(q.score || 0, to); q.best = [{ p: q.p, score: 100 }]; };
  const last = () => out[out.length - 1];
  // longer and strongest say a g that long and strong do not.
  if (/ng$/.test(info.base) && out.length > 2 && ['g', 'ɡ'].includes(last().p) && out[out.length - 2].p === 'ŋ') out.pop();
  // happily and happiness: the changed y is a weak vowel (hap-uh-lee, hap-ee-ness). Any weak vowel there is a right reading.
  if (info.rule === 'y_to_i' && VOWELS.includes(last().p) && WEAK_VOWELS.includes(topSound(last()))) lift(last(), 75);
  // exactly, kindness, endless: people drop the t or d between two consonants when they talk.
  const before = out[out.length - 2];
  if (/^[lfnm]/.test(info.end) && before && ['t', 'd'].includes(last().p) && !VOWELS.includes(before.p) && !/ɹ$/.test(before.p)) lift(last(), 75);
  return out;
}

// S-415 (Claude, Dec 24): Shifting Sands. A word with a longer ending (action, invasion, picture, readable) is scored in two
// pieces: the ending's own sounds, and the part before it beat by beat. The weak vowels of these endings are never judged by
// themselves. sh and zh count as the same sound here, because many right readers mix them (vershun, verzhun). A clear first part
// with no ending heard is a miss of the kind 'ending', which the Forge turns into a Sound check (inspection or inspect). Another
// ending that is clearly there (fraction for fracture, reader for readable) is a plain miss. A root word (report, inspect) is
// checked beat by beat with no ending.
const PART_SH = ['ʃ', 'ʒ', 'tʃ', 'dʒ'];
const PART_WEAK = [...WEAK_VOWELS, 'æ', 'ɑ', 'a'];
const PART_ENDS: Record<PartEnd, string[][][]> = {
  shun: [[PART_SH, WEAK_VOWELS, ['n']], [PART_SH, ['n']]],
  zhun: [[PART_SH, WEAK_VOWELS, ['n']], [PART_SH, ['n']]],
  cher: [[PART_SH, WEAK_VOWELS, ['ɹ']], [PART_SH, [...ER_FORMS, 'ə']]],
  able: [[[...PART_WEAK, 'eɪ'], ['b'], WEAK_VOWELS, ['l']], [[...PART_WEAK, 'eɪ'], ['b'], ['l']]],
};
const topScore = (q?: HeardSound) => q?.best?.[0]?.score || 0;

/** S-415: how many sounds the ending takes, whether it was heard, and a clearly different sound in its place. Null: another shape. */
export function readPartEnding(
  raw: HeardSound[],
  end: PartEnd,
  endMin: number,
  spanishL1: boolean
): { len: number; heard: boolean; wrong: { want: string; heard: string } | null } | null {
  const shape = PART_ENDS[end].find((s) => raw.length - s.length >= 1 && s.every((oks, i) => oks.includes(raw[raw.length - s.length + i].p)));
  if (!shape) return null;
  const tail = raw.slice(raw.length - shape.length);
  const last = tail[tail.length - 1];
  const clear = (q: HeardSound, list: string[]) => list.includes(topSound(q)) && topScore(q) >= 85;
  const none = { len: tail.length, heard: false, wrong: null };
  if (end === 'able') {
    // The b is the ending's own sound; its l or its first weak vowel must be there too ("read-able" with a long a is right).
    const b = tail[1];
    const bOk = ['b', 'v', 'p'].includes(topSound(b)) || (b.score || 0) >= Math.max(endMin, 50);
    const rest = ['l', 'oʊ', 'w', 'ʊ'].includes(topSound(last)) || (last.score || 0) >= endMin || clear(tail[0], [...PART_WEAK, 'eɪ']);
    if (bOk && rest) return { len: tail.length, heard: true, wrong: null };
    // reader for readable, washing for washable.
    if ((last.score || 0) < 20 && (clear(last, ['ɹ', 'ɚ', 'ɝ']) || clear(last, ['ŋ']))) return { ...none, wrong: { want: 'b', heard: topSound(last) } };
    return none;
  }
  const key = tail[0];
  const keyOk = PART_SH.includes(topSound(key)) || ((key.score || 0) >= Math.max(endMin, 50) && topScore(key) < 85);
  const rest = tail.slice(1);
  if (end === 'cher') {
    const r = rest.some((q) => /[ɹɚɝɜ]$/.test(topSound(q)) || (q.score || 0) >= Math.max(endMin, 50));
    if (keyOk && r) return { len: tail.length, heard: true, wrong: null };
    // fraction for fracture, pictoor for picture.
    if (clear(last, ['n']) && (last.score || 0) < 20) return { ...none, wrong: { want: 'ɹ', heard: 'n' } };
    if (!keyOk && r && clear(key, ['t']) && (key.score || 0) < 50) return { ...none, wrong: { want: 'tʃ', heard: 't' } };
    return none;
  }
  const n = ['n', 'm', 'ŋ'].includes(topSound(last)) || (last.score || 0) >= Math.max(endMin, 50);
  if (keyOk && n) return { len: tail.length, heard: true, wrong: null };
  // inspector for inspection.
  if (clear(last, ['ɹ', 'ɚ', 'ɝ']) && (last.score || 0) < 20) return { ...none, wrong: { want: 'ʃ', heard: 't' } };
  // "ac-see-on": the Spanish -ción. With the Spanish voice fit it is a Sound check, so it is never called wrong there.
  if (!spanishL1 && !keyOk && clear(key, ['s']) && rest.some((q) => clear(q, ['i', 'j', 'oʊ']))) return { ...none, wrong: { want: 'ʃ', heard: 's' } };
  return none;
}

/**
 * S-415: what the parts' averages hide. lost: the first part read as another one (instruct for construct), or one consonant that is
 * plainly not there: a miss. doubt: a consonant that scored, while the checker's clear first guess is the sound next to it
 * (facture for fracture, pitcher for picture). A few right readings do that too, so it is a Sound check, as in S-406.
 */
export function lostPartSound(ph: HeardSound[]): { want: string; heard: string; lost: boolean } | null {
  const vowel = (p?: string) => VOWELS.includes(p || '') || /.ɹ$/.test(p || '');
  const gone = (q?: HeardSound) => Boolean(q && topSound(q) && topSound(q) !== q.p && (q.score || 0) < 15 && topScore(q) >= 85);
  // The first consonant is not there at all (instruct for construct): a clear vowel sits in its place.
  const noStart = gone(ph[0]) && !vowel(ph[0].p) && vowel(topSound(ph[0])) && (ph[0].score || 0) < 10 && topScore(ph[0]) >= 95 && !(ph[0].best || []).some((b) => b.p === ph[0].p && b.score >= 20);
  if (ph.length > 3 && (noStart || (gone(ph[0]) && gone(ph[1])))) return { want: ph[0].p, heard: topSound(ph[0]), lost: true };
  let doubt: { want: string; heard: string; lost: boolean } | null = null;
  for (let i = 1; i < ph.length; i++) {
    const q = ph[i];
    const top = topSound(q);
    if (!top || top === q.p || vowel(q.p)) continue;
    if (['t', 'd'].includes(q.p) && !vowel(ph[i + 1]?.p)) continue; // people drop a t or d between consonants
    const own = Math.max(0, ...(q.best || []).filter((b) => b.p === q.p).map((b) => b.score || 0));
    if (topScore(q) < 95 || own >= 40) continue;
    if ((q.score || 0) < 15) return { want: q.p, heard: top, lost: true };
    if (topScore(q) >= 98) doubt = doubt || { want: q.p, heard: top, lost: false };
  }
  return doubt;
}

/**
 * S-430 (Claude, Dec 24): which tile a Shifting Sands miss sits in. sounds: the checker's sounds before the ending (a root
 * word: all of them). A sound is missed when it scored under 40 and the checker's first guess is another sound, or under 15.
 * A weak vowel (uh, er) is counted only when no vowel was heard there at all: a full vowel there is a right reading. The word's first consonant is counted only
 * when another sound of its tile is missed too: the checker often mishears the very first sound.
 * Answers a tile only when every missed sound sits in one tile, and for a root word only when that tile is not the root.
 * undefined: the mic cannot say (the checker split the word another way, or more than one tile is weak).
 */
export function missedPartTile(word: string, info: PartWord, sounds: HeardSound[]): number | undefined {
  // S-432: one tile before the ending (ac | tion, frac | ture): the miss can only sit there ("auction", "frocture").
  if (info.end && info.sounds.length === 2) return 0;
  const counts = PART_TILE_SOUNDS[String(word || '').toLowerCase()] || null;
  if (!counts || counts.reduce((a, n) => a + n, 0) !== sounds.length) return undefined;
  const isVowel = (p: string) => VOWELS.includes(p) || /.ɹ$/.test(p);
  const weak = (q: HeardSound) => ['ə', 'ɚ'].includes(q.p) && (isVowel(topSound(q)) || (q.score || 0) >= 15);
  const missed = (q: HeardSound) => !weak(q) && ((q.score || 0) < 15 || ((q.score || 0) < 40 && Boolean(topSound(q)) && topSound(q) !== q.p));
  const tiles: number[] = [];
  let at = 0;
  counts.forEach((n, t) => {
    const bad = sounds.slice(at, at + n).map((q, i) => (missed(q) ? at + i : -1)).filter((i) => i >= 0);
    if (bad.length && !(bad.length === 1 && bad[0] === 0 && !isVowel(sounds[0].p))) tiles.push(t);
    at += n;
  });
  // S-432: no sound was plainly missed. A second, softer look: one sound under 60 whose clear first guess (95 or more) is
  // another sound, a weak vowel and the first consonant left out as above.
  if (!tiles.length) {
    at = 0;
    counts.forEach((n, t) => {
      const soft = sounds.slice(at, at + n).some((q, i) => !weak(q) && !(at + i === 0 && !isVowel(q.p)) && (q.score || 0) < 60 && Boolean(topSound(q)) && topSound(q) !== q.p && topScore(q) >= 95);
      if (soft) tiles.push(t);
      at += n;
    });
  }
  if (tiles.length !== 1) return undefined;
  if (!info.end && tiles[0] === counts.length - 1) return undefined; // the root itself: its card is the right help
  return tiles[0];
}

/**
 * S-425 (Claude, Dec 24): the loud vowel of a Shifting Sands word read as another vowel (constriction for construction, destruct
 * for distract). The older rules let it go: after the first beat they take a short first guess (ih, uh, eh) for a weak vowel,
 * and the loud vowel is never weak. A slip is: the checker's first guess there is another vowel, not a near one, at 95 or more,
 * while the word's own vowel scored under 85. sure (a miss): it scored under 50. Otherwise it is a doubt: a Sound check.
 * In 210 right robot voice readings the loud vowel never scored under 74 with another vowel as the first guess.
 */
const LOUD_VOWEL_GUESS = 95;
const LOUD_VOWEL_DOUBT = 85;
const LOUD_VOWEL_MISS = 50;
export function loudVowelSlip(word: string, ph: HeardSound[], spanishL1: boolean): { want: string; heard: string; lost: boolean; at: number } | null {
  const key = String(word || '').toLowerCase();
  const spot = PART_LOUD_VOWEL[key] || LATIN_LOUD_VOWEL[key] || GREEK_LOUD_VOWEL[key]; // S-447, S-465
  if (!spot || ph.length !== spot[1]) return null; // not listed, or the checker split the word another way
  const q = ph[spot[0]];
  const top = topSound(q);
  if (!q || !VOWELS.includes(q.p) || !top || top === q.p || !VOWELS.includes(top) || topScore(q) < LOUD_VOWEL_GUESS) return null;
  const near = [...(LONG_NEAR_VOWEL[q.p] || []), ...(spanishL1 ? LONG_NEAR_VOWEL_ES[q.p] || [] : [])];
  if (near.includes(top) || (q.score || 0) >= LOUD_VOWEL_DOUBT) return null;
  return { want: q.p, heard: top, lost: (q.score || 0) < LOUD_VOWEL_MISS, at: spot[0] };
}

/**
 * S-431 (Claude, Dec 24): the vowel with r of a Shifting Sands word read as another sound (expert for export, infirm for
 * inform, preform for perform). A slip: the checker's first guess there, at 95 or more, is a sound of another family
 * (or, ar, and er with uh are the three families), while the word's own sound scored under 85. sure (a miss): it scored
 * under 30. Otherwise it is a doubt: a Sound check. In 80 right robot voice readings of these words and 15 of
 * Mr. Scott's real voice r vowels, none scored under 85 with another family as the first guess.
 */
const R_VOWEL_FAMILY: Record<string, string> = { 'ɔɹ': 'or', 'ɑɹ': 'ar', 'ɝ': 'er', 'ɚ': 'er', 'ə': 'er', 'ɹ': 'er' };
const R_VOWEL_GUESS = 95;
const R_VOWEL_DOUBT = 85;
const R_VOWEL_MISS = 30;
export function rVowelSlip(word: string, ph: HeardSound[]): { want: string; heard: string; lost: boolean; at: number } | null {
  let found: { want: string; heard: string; lost: boolean; at: number } | null = null;
  for (const [at, len] of PART_R_VOWEL[String(word || '').toLowerCase()] || LATIN_R_VOWEL[String(word || '').toLowerCase()] || GREEK_R_VOWEL[String(word || '').toLowerCase()] || []) {
    const q = ph[at];
    if (ph.length !== len || !q || !R_VOWEL_FAMILY[q.p]) continue; // the checker split the word another way
    const top = topSound(q);
    if (!top || top === q.p || R_VOWEL_FAMILY[top] === R_VOWEL_FAMILY[q.p] || topScore(q) < R_VOWEL_GUESS || (q.score || 0) >= R_VOWEL_DOUBT) continue;
    const slip = { want: q.p, heard: top, lost: (q.score || 0) < R_VOWEL_MISS, at };
    if (slip.lost) return slip;
    found = found || slip;
  }
  return found;
}

function scorePartWord(
  target: string,
  w: { accuracy?: number },
  ph: HeardSound[],
  info: PartWord,
  endMin: number,
  wordMin: number,
  graceActive: boolean,
  usedProfile: boolean,
  spanishL1: boolean
): ReturnType<typeof scoreMultiPartWord> | null {
  const ending = info.end ? readPartEnding(ph, info.end, endMin, spanishL1) : null;
  if (info.end && !ending) return null; // the checker split the word another way
  const acc = Math.round(w.accuracy || 0);
  // The base alone pulls the scores near its end down (act for action: the k scores 0, but k is the checker's first guess).
  const lift = Boolean(ending && !ending.heard);
  const sounds = (ending ? ph.slice(0, ph.length - ending.len) : ph).map((q) => (lift && topSound(q) === q.p && topScore(q) >= 85 ? { ...q, score: Math.max(q.score || 0, 60) } : q));
  const own = Math.round(sounds.reduce((a, q) => a + (q.score || 0), 0) / Math.max(1, sounds.length));
  const base = scoreMultiPartWord({ accuracy: ending ? own : acc }, sounds, wordMin, endMin, graceActive, usedProfile, false, spanishL1, true);
  const tail = ending ? ph.slice(ph.length - ending.len).map((q) => Math.round(q.score || 0)).join('/') : '';
  const note = ending ? `first part [${base.note}], ending ${info.end} ${tail}${ending.wrong ? ` (sounded like ${ending.wrong.heard})` : ending.heard ? '' : ' (ending not heard)'}, word ${acc}` : base.note;
  const miss = (kind: SpeechDiagnostic['kind'], more: Partial<SpeechDiagnostic> = {}, tag = '') => ({ outcome: 'miss' as const, note: note + tag, diagnostic: { ...base.diagnostic, kind, score: acc, ...more } });
  // S-430: the ending was heard, so the miss sits before it (espansion for expansion). A root word: only when the tile is known.
  const tile = missedPartTile(target, info, sounds);
  const first: Partial<SpeechDiagnostic> = (ending ? ending.heard && !ending.wrong : tile !== undefined) ? { firstPart: tile === undefined ? {} : { tile } } : {};
  const firstTag = first.firstPart ? `, miss before the ${ending ? 'ending' : 'root'}${tile === undefined ? '' : `, tile ${tile + 1}`}` : '';
  if (base.outcome !== 'match') return { ...base, note: note + firstTag, diagnostic: { ...base.diagnostic, ...first } };
  const lost = lostPartSound(sounds);
  if (lost?.lost) return miss('consonant', { expected: plainSwapSound(lost.want), heard: plainSwapSound(lost.heard), ...first }, `, lost ${lost.want}${firstTag}`);
  // S-425: the loud vowel read as another vowel. A sure slip is a miss; the Forge points at its tile when the tile is known.
  const loud = loudVowelSlip(target, ph, spanishL1) || rVowelSlip(target, ph); // S-431: or its vowel with r
  if (loud?.lost) {
    const counts = PART_TILE_SOUNDS[String(target || '').toLowerCase()] || (info.end && info.sounds.length === 2 ? [sounds.length] : null);
    let loudTile: number | undefined;
    if (counts && counts.reduce((a, n) => a + n, 0) === sounds.length) {
      let at = 0;
      counts.forEach((n, t) => { if (loud.at >= at && loud.at < at + n) loudTile = t; at += n; });
      if (!info.end && loudTile === counts.length - 1) loudTile = undefined; // the root itself: its card is the right help
    }
    const part: Partial<SpeechDiagnostic> = ending ? (ending.heard && !ending.wrong ? { firstPart: loudTile === undefined ? {} : { tile: loudTile } } : {}) : loudTile === undefined ? {} : { firstPart: { tile: loudTile } };
    return miss('vowel_swap', { expected: plainSwapSound(loud.want), heard: plainSwapSound(loud.heard), ...part }, `, loud vowel ${loud.want} heard as ${loud.heard}${part.firstPart ? `, miss before the ${ending ? 'ending' : 'root'}${loudTile === undefined ? '' : `, tile ${loudTile + 1}`}` : ''}`);
  }
  if (ending?.wrong) return miss('consonant', { expected: plainSwapSound(ending.wrong.want), heard: plainSwapSound(ending.wrong.heard) });
  if (ending && !ending.heard) return miss('ending', { expected: 'ending', heard: '' });
  if (acc < wordMin) return miss('unclear');
  const doubt = lost || loud || clearSoundDoubt(sounds, spanishL1); // S-406's doubt: the word passes, and the Forge asks one Sound check (S-425: the loud vowel too)
  return {
    ...base,
    note: note + doubtNote(doubt ? { ...doubt, score: acc } : null),
    diagnostic: { ...base.diagnostic, score: acc, ...(doubt ? { doubt: { expected: plainSwapSound(doubt.want), heard: plainSwapSound(doubt.heard) } } : {}) },
  };
}

// S-447 (Claude, Dec 25): Rift Edge. A word with a Latin prefix (connect, import, submarine, interrupt, transport) is scored in two
// pieces: the prefix's own sounds, and the base beat by beat. The weak first vowel (kun-NECT, sub-MIT) and the full one (CON-crete)
// are both right in every word. inter- may lose its t ("innerstate"). ex- is "eks" or "iks". trans- may end in s or z. A clear base
// with no prefix heard (port for import) is a miss of the kind 'ending', which the Forge turns into a Sound check, never a miss by
// itself. A clearly different prefix (export for import) is a plain miss.
const LATIN_WEAK_O = ['ə', 'ɑ', 'ɔ', 'ʌ', 'ʊ', 'ɪ', 'ɨ', 'ɛ', 'a'];
const LATIN_WEAK_I = ['ɪ', 'i', 'ə', 'ɨ', 'ɛ', 'e'];
const LATIN_NASAL = ['n', 'm', 'ŋ'];
const LATIN_SHAPES: Record<LatinPrefix, string[][]> = {
  con: [['k', 'g'], LATIN_WEAK_O, LATIN_NASAL],
  com: [['k', 'g'], LATIN_WEAK_O, LATIN_NASAL],
  in: [LATIN_WEAK_I, LATIN_NASAL],
  im: [LATIN_WEAK_I, LATIN_NASAL],
  ex: [[...LATIN_WEAK_I, 'æ', 'eɪ'], ['k', 'g'], ['s', 'z', 'ʃ']],
  sub: [['s', 'z'], [...LATIN_WEAK_O, 'u'], ['b', 'p', 'm']],
  inter: [LATIN_WEAK_I, LATIN_NASAL, ['t', 'd', 'n', 'ɾ', 'θ'], ['ɚ', 'ɝ', 'ə', 'ɹ', 'ɛ', 'ɪ']],
  trans: [['t', 'tʃ', 'd'], ['ɹ', 'w'], ['æ', 'ɛ', 'ə', 'ɑ', 'a', 'eɪ', 'ʌ'], LATIN_NASAL, ['s', 'z', 'ʃ', 't']],
};
/** The sounds that tell a prefix from the others. The t of inter- and the vowels are never asked for alone. */
const LATIN_KEYS: Record<LatinPrefix, number[]> = { con: [0, 2], com: [0, 2], in: [1], im: [1], ex: [1, 2], sub: [0, 2], inter: [1, 3], trans: [0, 1, 3] };

/** S-447: how many sounds the prefix takes, whether it was heard, and a clearly different sound in its place. Null: another shape. */
export function readLatinPrefix(
  raw: HeardSound[],
  prefix: LatinPrefix,
  endMin: number
): { len: number; heard: boolean; wrong: { want: string; heard: string; vowel: boolean } | null; doubt: { want: string; heard: string } | null } | null {
  const shape = LATIN_SHAPES[prefix];
  if (raw.length < shape.length + 1 || !shape.every((oks, i) => oks.includes(raw[i].p))) return null;
  const own = raw.slice(0, shape.length);
  const ok = own.map((q, i) => shape[i].includes(topSound(q)) || (q.score || 0) >= Math.max(endMin, topSound(q) ? 50 : 0));
  const clear = (q: HeardSound, i: number) => !ok[i] && Boolean(topSound(q)) && topScore(q) >= 90 && (q.score || 0) < 20;
  const keys = LATIN_KEYS[prefix];
  const missing = keys.filter((i) => !ok[i]);
  // Another prefix in its place (export for import): two different clear strange sounds, one of them where the telling sound sits.
  // The base starting early (port for import: the p of port sits where the m should be) and a buzz are not another prefix.
  const early = raw.slice(shape.length, shape.length + 4).map((q) => q.p);
  const strange = own.map((q, i) => (clear(q, i) && !early.includes(topSound(q)) ? i : -1)).filter((i) => i >= 0);
  const at = strange.find((i) => keys.includes(i));
  const wrong = at !== undefined && new Set(strange.map((i) => topSound(own[i]))).size > 1 ? { want: own[at].p, heard: topSound(own[at]), vowel: false } : null;
  // One strange sound can be a cough or a clipped start: the word may pass, and the Forge asks a Sound check.
  const odd = own.findIndex((q, i) => !ok[i] && Boolean(topSound(q)) && topScore(q) >= 90 && (q.score || 0) < 40 && !(keys.length > 2 && !keys.includes(i)));
  const doubt = odd >= 0 ? { want: own[odd].p, heard: topSound(own[odd]) } : null;
  const n = ok.filter(Boolean).length;
  const heard = !wrong && missing.length <= (keys.length > 2 ? 1 : 0) && n >= Math.ceil(own.length / 2);
  return { len: own.length, heard, wrong, doubt };
}

function scoreLatinWord(
  target: string,
  w: { accuracy?: number },
  ph: HeardSound[],
  info: LatinWord,
  endMin: number,
  wordMin: number,
  graceActive: boolean,
  usedProfile: boolean,
  spanishL1: boolean
): ReturnType<typeof scoreMultiPartWord> | null {
  const pre = readLatinPrefix(ph, info.prefix, endMin);
  if (!pre) return null; // the checker split the word another way
  const acc = Math.round(w.accuracy || 0);
  const t = String(target || '').toLowerCase();
  // connect, command and commit say one n or m for two letters: that sound belongs to the base too. transaction and transit: the s.
  // Fair to every voice: an a before n or m ("plant", "mand") leans toward e, an h inside a word is only a breath,
  // a soft d ("indirect") is close to the th of this, and a last l ("exhale") is dark and blurs into m.
  const itself = (q: HeardSound): HeardSound => ({ ...q, best: [{ p: q.p, score: 100 }] });
  const from = info.shared ? pre.len - 1 : pre.len;
  const sounds = ph.slice(from).map((q, i, all) =>
    (q.p === 'æ' && LATIN_NASAL.includes(all[i + 1]?.p) && ['ɛ', 'eɪ'].includes(topSound(q))) || (q.p === 'h' && !VOWELS.includes(topSound(q))) ||
    (q.p === 'd' && topSound(q) === 'ð') || (q.p === 'l' && i === all.length - 1 && topSound(q) === 'm') ? { ...itself(q), score: Math.max(q.score || 0, 60) } : q
  );
  // The base with the prefix's last sound in front of it, so the first sound of the base is checked as strictly as a middle sound.
  const joined = [itself(ph[from - 1]), ...sounds];
  const own = Math.round(sounds.reduce((a, q) => a + (q.score || 0), 0) / Math.max(1, sounds.length));
  const base = scoreMultiPartWord({ accuracy: pre.heard ? Math.min(own, acc + 15) : own }, sounds, wordMin, endMin, graceActive, usedProfile, false, spanishL1, true);
  const head = ph.slice(0, pre.len).map((q) => Math.round(q.score || 0)).join('/');
  const note = `prefix ${info.prefix} ${head}${pre.wrong ? ` (sounded like ${pre.wrong.heard})` : pre.heard ? '' : ' (prefix not heard)'}, base [${base.note}], word ${acc}`;
  const miss = (kind: SpeechDiagnostic['kind'], more: Partial<SpeechDiagnostic> = {}, tag = '') => ({ outcome: 'miss' as const, note: note + tag, diagnostic: { ...base.diagnostic, kind, score: acc, ...more } });
  if (base.outcome !== 'match') return { ...base, note };
  const lost = lostPartSound(sounds);
  if (lost?.lost) return miss('consonant', { expected: plainSwapSound(lost.want), heard: plainSwapSound(lost.heard) }, `, lost ${lost.want}`);
  const loud = loudVowelSlip(t, ph, spanishL1) || rVowelSlip(t, ph);
  if (loud?.lost) return miss('vowel_swap', { expected: plainSwapSound(loud.want), heard: plainSwapSound(loud.heard) }, `, loud vowel ${loud.want} heard as ${loud.heard}`);
  const swap = clearSoundSwap(joined, graceActive || usedProfile, spanishL1);
  if (swap) return miss(swap.vowel ? 'vowel_swap' : 'consonant', { expected: plainSwapSound(swap.want), heard: plainSwapSound(swap.heard) }, swapNote(swap));
  if (pre.wrong) return miss('consonant', { expected: plainSwapSound(pre.wrong.want), heard: plainSwapSound(pre.wrong.heard) });
  if (!pre.heard) return miss('ending', { expected: target, heard: info.base || '' });
  if (acc < wordMin) return miss('unclear');
  const unsure = clearSoundDoubt(joined, spanishL1);
  const doubt = lost || loud || (unsure && !(unsure.vowel && unsure.score >= 95) ? unsure : null) || pre.doubt; // S-406's doubt: the word passes, and the Forge asks one Sound check
  return {
    ...base,
    note: note + doubtNote(doubt ? { ...doubt, score: acc } : null),
    diagnostic: { ...base.diagnostic, score: acc, ...(doubt ? { doubt: { expected: plainSwapSound(doubt.want), heard: plainSwapSound(doubt.heard) } } : {}) },
  };
}

// S-465 (Claude, Dec 26): Null Field. A word built from Greek parts (telescope, biology, thermometer) is checked beat by beat, as a
// long word is, then sound by sound. The word as people say it is right (by-OL-uh-jee). Three answers are a Sound check and never a
// miss by themselves: every part read in its clear form with the strong beat not moved yet (by-oh-LOH-jee), the first part not
// heard (scope for telescope), and one odd sound. Another part in its place (geology for biology) is a miss.
const GREEK_FULL_O = ['oʊ', 'o', 'ɔ'];
function scoreGreekWord(
  target: string,
  w: { accuracy?: number },
  raw: HeardSound[],
  info: GreekWord,
  endMin: number,
  wordMin: number,
  graceActive: boolean,
  usedProfile: boolean,
  spanishL1: boolean
): ReturnType<typeof scoreMultiPartWord> {
  const acc = Math.round(w.accuracy || 0);
  const t = String(target || '').toLowerCase();
  const spot = GREEK_LOUD_VOWEL[t];
  const strong = info.shift && spot && raw.length === spot[1] ? raw[spot[0]] : undefined;
  // The strong beat not moved yet: the o of bio, geo, photo or lo said long where the word says a short o.
  const clearForm = Boolean(strong && strong.p === 'ɑ' && GREEK_FULL_O.includes(topSound(strong)) && topScore(strong) >= 85 && (strong.score || 0) < 60);
  const clipped = Boolean(raw[0] && VOWELS.includes(raw[0].p) && topSound(raw[0]) && !VOWELS.includes(topSound(raw[0])) && (raw[0].score || 0) < 60);
  const itself = (q: HeardSound): HeardSound => ({ ...q, score: Math.max(q.score || 0, 60), best: [{ p: q.p, score: 100 }] });
  // Sounds that a right reading often blurs: they pass, and the Forge asks one Sound check.
  let blurred: { want: string; heard: string } | null = null;
  const blur = (q: HeardSound): HeardSound => {
    if ((q.score || 0) < 60) blurred = blurred || { want: q.p, heard: topSound(q) };
    return itself(q);
  };
  const vowelAt = (i: number) => VOWELS.includes(raw[i]?.p || '');
  const ph = raw.map((q, i) => {
    const top = topSound(q);
    const next = raw[i + 1]?.p;
    if (q === strong && clearForm) return itself(q);
    // Fair to every voice: an a before n or m leans toward e, a last l is dark, and in a weak beat any vowel is a right one.
    if (q.p === 'æ' && ['n', 'm'].includes(next) && ['ɛ', 'eɪ'].includes(top)) return itself(q);
    if (q.p === 'l' && i === raw.length - 1 && top === 'm') return itself(q);
    // tele- with an open or a long e names the same part. A word that starts with a vowel (auto) can lose its start to the mic.
    if (i === 1 && info.part === 'tele' && ['æ', 'eɪ'].includes(top)) return itself(q);
    if (i === 0 && clipped) return ['θ', 'b', 'v', 'h'].includes(top) ? itself(q) : blur(q); // f: photo-, t: tele-
    // S-492: the first beat of autonomy is weak, so people say it lightly (uh-TON-uh-mee). Any relaxed vowel there is right.
    if (i === 0 && t === 'autonomy' && ['ə', 'ʌ', 'ɑ', 'ɝ', 'ɚ'].includes(top)) return itself(q);
    // S-500: telepathy starts with a weak beat too (tuh-LEP-uh-thee), so its t can sound like d, and the light p before the next weak
    // beat can sound like another stop: that one is a Sound check, not a miss.
    if (t === 'telepathy' && i === 0 && top === 'd') return itself(q);
    if (t === 'telepathy' && i === 4 && ['k', 't', 'b'].includes(top)) return blur(q);
    // The checker expects "mahs" at the end of biomass; people say "mass", which also pulls its m down.
    if (t === 'biomass' && i > 2 && raw.some((x) => x.p === 'ɑ' && ['æ', 'ɛ'].includes(topSound(x)) && topScore(x) >= 90)) return itself(q);
    if (i === 0 && q.p === 'dʒ' && ['d', 'ð', 'tʃ'].includes(top)) return itself(q); // the start of geo-
    if (q.p === 'm' && top === 'n' && info.part === 'meter') return itself(q); // no other word part is near -meter
    if (i > 0 && ((q.p === 'm' && ['n', 'ŋ'].includes(top)) || (q.p === 'n' && ['m', 'ŋ'].includes(top)))) return blur(q);
    if (q.p === 't' && vowelAt(i - 1) && vowelAt(i + 1) && ['d', 'ð', 'v', 'l'].includes(top)) return t === 'auto' ? blur(q) : itself(q); // audio is a word too // the quick t of photo and meter
    // An o that is not the strong beat relaxes (by-uh-mass, foe-tuh-copy).
    if (q.p === 'oʊ' && i < raw.length - 1 && !(spot && raw.length === spot[1] && spot[0] === i) && LONG_WEAK_VOWELS.includes(top)) return itself(q);
    if (['ə', 'ɚ'].includes(q.p) && VOWELS.includes(top)) return itself(q);
    return q;
  });
  // One sound that is only half off, in a long word that is clear everywhere else, is a Sound check and not a miss.
  const half = clearSoundSwap(ph, graceActive || usedProfile, spanishL1);
  if (half && half.score >= 40 && acc >= 80 && raw.length >= 6) {
    const at = ph.findIndex((q) => q.p === half.want && topSound(q) === half.heard && Math.round(q.score || 0) === half.score);
    if (at >= 0) ph[at] = blur(ph[at]);
  }
  const base = scoreMultiPartWord({ accuracy: clearForm ? Math.max(acc, wordMin) : acc }, ph, wordMin, endMin, graceActive, usedProfile, false, spanishL1, true);
  const note = `greek ${info.part} [${base.note}]${clearForm ? ' (clear parts)' : ''}`;
  const miss = (kind: SpeechDiagnostic['kind'], more: Partial<SpeechDiagnostic> = {}, tag = '') => ({ outcome: 'miss' as const, note: note + tag, diagnostic: { ...base.diagnostic, kind, score: acc, ...more } });

  // The first Greek part not heard at all, and the rest clear (scope for telescope).
  const n = info.first && raw.length > info.first + 1 ? info.first : 0;
  if (n && info.base) {
    const avg = (xs: HeardSound[]) => xs.reduce((a, q) => a + (q.score || 0), 0) / Math.max(1, xs.length);
    const head = raw.slice(0, n);
    const rest = ph.slice(n);
    // Where the first part should be, the checker hears sounds of the rest of the word, or one odd noise. Two odd sounds are another part.
    const strange = head.filter((q) => topSound(q) && topSound(q) !== q.p && topScore(q) >= 90 && (q.score || 0) < 20 && !rest.some((x) => x.p === topSound(q)));
    if (avg(head) < 40 && avg(rest.slice(1)) >= 45 && new Set(strange.map((q) => topSound(q))).size < 2) return miss('ending', { expected: target, heard: info.base }, ' (first part not heard)');
  }
  if (base.outcome !== 'match') return { ...base, note };
  // A whole beat that is not there (graph for graphite): its full vowel scored nothing and a consonant sits in its place.
  const gone = ph.find((q) => VOWELS.includes(q.p) && !LONG_WEAK_VOWELS.includes(q.p) && q.p !== 'i' && (q.score || 0) < 10 && topSound(q) && !VOWELS.includes(topSound(q)) && topScore(q) >= 95);
  if (gone) return miss('unclear', {}, `, beat ${gone.p} not heard`);
  const lost = lostPartSound(ph);
  if (lost?.lost) return miss('consonant', { expected: plainSwapSound(lost.want), heard: plainSwapSound(lost.heard) }, `, lost ${lost.want}`);
  const loud = loudVowelSlip(t, ph, spanishL1) || rVowelSlip(t, ph);
  if (loud?.lost) return miss('vowel_swap', { expected: plainSwapSound(loud.want), heard: plainSwapSound(loud.heard) }, `, loud vowel ${loud.want} heard as ${loud.heard}`);
  if (acc < wordMin && !clearForm) return miss('unclear');
  if (clearForm) return miss('ending', { expected: target, heard: '' }, ' (strong beat not moved)');
  // auto for photo: a clear vowel where the word starts with a consonant.
  if (!VOWELS.includes(raw[0].p) && VOWELS.includes(topSound(raw[0])) && topScore(raw[0]) >= 95 && (raw[0].score || 0) < 70) blurred = blurred || { want: raw[0].p, heard: topSound(raw[0]) };
  // The end of the word hardly heard (graphic for graph, automat for automatic).
  const end = raw[raw.length - 1];
  if (raw.length > 3 && (end.score || 0) < 45 && !['t', 'd'].includes(end.p)) blurred = blurred || { want: end.p, heard: topSound(end) };
  const doubt = lost || loud || clearSoundDoubt(ph, spanishL1) || (blurred as { want: string; heard: string } | null); // S-406's doubt: the word passes, and the Forge asks one Sound check
  return {
    ...base,
    note: note + doubtNote(doubt ? { ...doubt, score: acc } : null),
    diagnostic: { ...base.diagnostic, score: acc, ...(doubt ? { doubt: { expected: plainSwapSound(doubt.want), heard: plainSwapSound(doubt.heard) } } : {}) },
  };
}

function scoreEndingWord(
  res: any,
  target: string,
  isRune: boolean,
  info: EndingWord,
  endMin: number,
  wordMin: number,
  graceActive: boolean,
  profile: PatternVoiceProfile | null,
  spanishL1?: boolean
): ReturnType<typeof scoreAzureWord> | null {
  const w = res.word;
  const raw: Array<{ p: string; score: number; best?: Array<{ p: string; score: number }> }> = w.phonemes || [];
  // S-381: a beat ending (-er, -est, -ly, -ful, -less, -ness, -ment) has its own reader.
  const isBeat = BEAT_ENDINGS.includes(info.end);
  const beat = isBeat ? readBeatEnding(raw, info.end, endMin) : null;
  if (isBeat && !beat) return null;
  const tail = ENDING_TAILS[info.end] || [];
  const cut = raw.length - (beat ? beat.len : tail.length);
  if (cut < 2 || !tail.every((oks, i) => oks.includes(raw[cut + i].p))) return null; // the checker split the word another way
  const acc = Math.round(w.accuracy || 0);
  const end = raw.slice(cut);
  const avg = end.reduce((a, q) => a + (q.score || 0), 0) / end.length;
  const twin = tail.length === 1 && Boolean(end[0].best?.[0] && tail[0].includes(end[0].best[0].p));
  const endHeard = beat ? beat.heard : avg >= endMin || twin || (tail.length === 2 && end.some((q) => (q.score || 0) >= ENDING_BEAT_ONE_SOUND));
  // "hopping" heard for hoping is "hop" for hope: the base check already knows that slip.
  const suffix = isBeat ? info.end : target.toLowerCase().endsWith('ing') ? 'ing' : 'ed';
  const short = info.rule === 'drop_e' || info.rule === 'drop_e_er' ? info.base.slice(0, -1) : '';
  const heard = short
    ? normTokens(res.heard || '').map((t) => (t === short + short.slice(-1) + suffix ? short : t)).join(' ')
    : '';
  const base = scoreAzureWord(
    { ...res, heard, word: { ...w, phonemes: beat ? baseSoundsBeforeBeat(raw.slice(0, cut), info) : raw.slice(0, cut) } },
    info.base,
    isRune,
    { pattern: info.basePattern, vowelSound: info.baseSound, spanishL1, ...(graceActive ? { grace: true } : {}), ...(profile ? { profile } : {}) }
  );
  const note = `base ${info.base} [${base.note}], ending ${info.end} ${end.map((q) => Math.round(q.score || 0)).join('/')}${endHeard ? '' : ' (ending not heard)'}, word ${acc}`;
  if (base.outcome !== 'match') return { ...base, note };
  // S-381: quickly read "quick-lie" is a reading slip, so it is a plain miss.
  if (beat?.lie) return { outcome: 'miss', note, diagnostic: { ...base.diagnostic, kind: 'vowel_swap', expected: 'long e', heard: 'long i' } };
  // S-381: when -er sounded like -est, the Sound check offers the -est word if the word has one (faster or fastest).
  // "happy" for happier leaves a long e there: that is the base, so the choice is happy.
  const baseY = info.rule === 'y_to_i' && topSound(end[0]) === 'i';
  if (!endHeard && info.end === 'er' && !baseY && [...FRONT_VOWELS, 'ə', 'ʌ', 's'].includes(topSound(end[0]))) {
    return { outcome: 'miss', note, diagnostic: { ...base.diagnostic, kind: 'ending', expected: target, heard: '-est', score: Math.round(avg) } };
  }
  if (!endHeard) {
    return { outcome: 'miss', note, diagnostic: { ...base.diagnostic, kind: 'ending', expected: target, heard: info.base, score: Math.round(avg) } };
  }
  if (acc < wordMin) return { outcome: 'miss', note, diagnostic: { ...base.diagnostic, kind: 'unclear', score: acc } };
  // S-444: "matchees" for matches. The checker's clear first guess for the -es vowel is a long e. The word passes with a doubt,
  // so the Forge asks one Sound check. With the Spanish voice fit on it passes as before.
  if (info.end === 'iz' && topSound(end[0]) === 'i' && (end[0].best?.[0]?.score || 0) >= ES_LONG_E_GUESS && !(spanishL1 ?? getSpanishL1Mode()) && !base.diagnostic.doubt) {
    return { ...base, note: note + ', doubt short i>long e', diagnostic: { ...base.diagnostic, doubt: { expected: 'short i', heard: 'long e' } } };
  }
  return { ...base, note };
}

// S-404 (Claude, Dec 23): Gilded Crypt. A word with a prefix (unlock, restart) is scored in two pieces. The base goes through
// its own rule from its earlier level. The prefix is heard when enough of its sounds are there. re- and pre- have a clear long
// e (restart) and a quick weak sound (return); both are right in every word. un- may sound like "on", and its n may lean to
// the next sound ("umpack", "ung-clear"). A clear base with no prefix heard is a miss of the kind 'ending', which the Forge
// turns into a Sound check (unlock or lock). A clearly different prefix (relock, mislike for dislike) is a plain miss.
const PREFIX_WEAK_E = ['i', 'ɪ', 'ə', 'ɨ', 'ɛ', 'ʌ'];
const PREFIX_WEAK_I = ['ɪ', 'i', 'ə', 'ɨ', 'ɛ', 'ʌ'];
const PREFIX_SOUNDS: Record<Prefix, string[][]> = {
  un: [['ʌ', 'ə', 'ɑ', 'ʊ', 'ɔ', 'a', 'ɐ'], ['n', 'm', 'ŋ']],
  re: [['ɹ'], PREFIX_WEAK_E],
  pre: [['p', 'b'], ['ɹ'], PREFIX_WEAK_E],
  dis: [['d', 'ð', 't'], PREFIX_WEAK_I, ['s', 'z']],
  mis: [['m'], PREFIX_WEAK_I, ['s', 'z']],
};
const PREFIX_SOUNDS_ES: Record<Prefix, string[]> = { un: ['æ', 'u', 'o', 'oʊ'], re: ['e', 'eɪ'], pre: ['e', 'eɪ'], dis: ['e'], mis: ['e'] };
const PREFIX_ES_AT: Record<Prefix, number> = { un: 0, re: 1, pre: 2, dis: 1, mis: 1 };

/** How many sounds the prefix takes, whether it was heard, and a clearly different sound in its place. Null: another shape. */
export function readPrefix(
  raw: HeardSound[],
  prefix: Prefix,
  endMin: number,
  spanishL1: boolean
): { len: number; heard: boolean; onlyRe: boolean; wrong: { want: string; heard: string; vowel: boolean } | null } | null {
  const row = PREFIX_SOUNDS[prefix];
  if (raw.length < row.length + 1 || !row.every((oks, i) => oks.includes(raw[i].p))) return null;
  const own = raw.slice(0, row.length);
  const at = PREFIX_ES_AT[prefix];
  const oks = row.map((r, i) => (spanishL1 && i === at ? [...r, ...PREFIX_SOUNDS_ES[prefix]] : r));
  // A clear guess of another sound beats a middling score: "relock" can still score the n a little.
  const ok = own.map((q, i) => (oks[i].includes(topSound(q)) ? true : (q.score || 0) >= Math.max(endMin, topSound(q) ? 50 : 0)));
  const clear = (q: HeardSound, min: number) => ((q.best?.[0]?.score || 0) >= min ? topSound(q) : '');
  // Every sound of another prefix of the same length, each one clear: that prefix was read.
  const other = (Object.keys(PREFIX_SOUNDS) as Prefix[]).find(
    (k) => k !== prefix && PREFIX_SOUNDS[k].length === own.length && own.every((q, i) => PREFIX_SOUNDS[k][i].includes(clear(q, 85)))
  );
  let wrong: { want: string; heard: string; vowel: boolean } | null = null;
  if (other) {
    const i = own.findIndex((q, k) => !row[k].includes(topSound(q)));
    if (i >= 0) wrong = { want: own[i].p, heard: topSound(own[i]), vowel: i === at };
  }
  // The right consonants with a clear long i, long a or long o: "rye-start", "ray-start". (Long a is right in Spanish mode.)
  const v = own[at];
  if (!wrong && ok.every((x, i) => x || i === at) && !ok[at] && ['aɪ', 'eɪ', 'oʊ', 'aʊ'].includes(clear(v, 95)) && (v.score || 0) < 50) {
    wrong = { want: v.p, heard: topSound(v), vowel: true };
  }
  const n = ok.filter(Boolean).length;
  const onlyRe = prefix === 'pre' && !ok[0] && ok[1] && ok[2]; // "reset" for preset
  return { len: own.length, heard: !wrong && !onlyRe && n >= 2, onlyRe, wrong };
}

function scorePrefixWord(
  res: any,
  target: string,
  isRune: boolean,
  info: PrefixWord,
  endMin: number,
  wordMin: number,
  graceActive: boolean,
  profile: PatternVoiceProfile | null,
  spanishL1: boolean
): ReturnType<typeof scoreAzureWord> | null {
  const rule = PREFIX_BASE_RULES[info.base];
  const w = res.word;
  const raw: HeardSound[] = w.phonemes || [];
  const pre = readPrefix(raw, info.prefix, endMin, spanishL1);
  if (!rule || !pre) return null; // the checker split the word another way
  // misspell has one s sound for both letters: it belongs to spell too.
  const shared = info.prefix.endsWith('s') && info.base[0] === 's' && !['s', 'z'].includes(raw[pre.len]?.p);
  const sounds = raw.slice(shared ? pre.len - 1 : pre.len);
  const acc = Math.round(w.accuracy || 0);
  const heard = normTokens(res.heard || '').map((t) => (t.startsWith(info.prefix) ? t.slice(info.prefix.length) : t)).join(' ');
  const base = scoreAzureWord(
    { ...res, heard, word: { ...w, phonemes: sounds } },
    info.base,
    isRune,
    { pattern: rule.pattern, vowelSound: rule.vowelSound, spanishL1, ...(graceActive ? { grace: true } : {}), ...(profile ? { profile } : {}) }
  );
  const own = raw.slice(0, pre.len).map((q) => Math.round(q.score || 0)).join('/');
  const note = `prefix ${info.prefix} ${own}${pre.wrong ? ` (sounded like ${pre.wrong.heard})` : pre.onlyRe ? ' (re heard)' : pre.heard ? '' : ' (prefix not heard)'}, base ${info.base} [${base.note}], word ${acc}`;
  const check = (heardAs: string) =>
    ({ outcome: 'miss' as const, note, diagnostic: { ...base.diagnostic, kind: 'ending' as const, expected: target, heard: heardAs } });
  if (base.outcome !== 'match') {
    // A base with an ending of its own (unfinished): the ending alone was not heard. The word's own three choices show.
    return base.diagnostic.kind === 'ending' && pre.heard ? check('') : { ...base, note, diagnostic: base.diagnostic.kind === 'ending' ? { ...base.diagnostic, kind: 'unclear' } : base.diagnostic };
  }
  if (pre.wrong) {
    return { outcome: 'miss', note, diagnostic: { ...base.diagnostic, kind: pre.wrong.vowel ? 'vowel_swap' : 'consonant', expected: plainSwapSound(pre.wrong.want), heard: plainSwapSound(pre.wrong.heard) } };
  }
  if (pre.onlyRe) return check('re-');
  if (!pre.heard) return check(info.base);
  if (acc < wordMin) return { outcome: 'miss', note, diagnostic: { ...base.diagnostic, kind: 'unclear', score: acc } };
  return { ...base, note };
}

export function scoreAzureWord(
  res: any,
  target: string,
  isRune = false,
  opts?: {
    pattern?: string;
    grace?: boolean;
    profile?: PatternVoiceProfile | null;
    spanishL1?: boolean;
    // S-166: the word's vowelSound (ow words: o_e or ow_cow).
    vowelSound?: string;
  }
): {
  outcome: 'match' | 'miss' | 'nothing';
  note: string;
  alignmentDrop?: boolean;
  glitchRedo?: boolean;
  nasalSchwa?: boolean;
  diagnostic: SpeechDiagnostic;
} {
  const s = SPEECH_SCORE_CONFIG;
  if (!res || res.status !== 'Success' || !res.word) {
    return {
      outcome: res && res.heard ? 'miss' : 'nothing',
      note: 'azure ' + (res && res.status ? res.status : 'no-match'),
      diagnostic: { kind: res && res.heard ? 'unclear' : 'quiet' },
    };
  }
  const w = res.word;
  // Azure sends long u after a y sound (cube, use) as one combined 'ju' sound. Score it as the vowel u.
  // S-233: only for ar and or words, an r-coloured vowel (ar, or) is read as its vowel.
  // S-253: a w-rule word is scored by the sound it wants; ore and oar are scored as or.
  const wSound = normalizePatternKey(opts?.pattern) === 'w_rule' ? wRuleSound(target, opts?.vowelSound) : '';
  // S-266: air and are are scored as air (ɛ); ear and eer as ear (ɪ).
  const rKey =
    wSound === 'or' || wSound === 'er'
      ? wSound
      : ['ore', 'oar'].includes(normalizePatternKey(opts?.pattern))
      ? 'or'
      : ['air', 'are'].includes(normalizePatternKey(opts?.pattern))
      ? 'air'
      : ['ear', 'eer'].includes(normalizePatternKey(opts?.pattern))
      ? 'ear'
      : normalizePatternKey(opts?.pattern);
  const erKey = ER_KEYS.includes(rKey);
  const airEarKey = rKey === 'air' || rKey === 'ear';
  const rControlled = erKey || airEarKey || ['ar', 'or'].includes(rKey);
  const juToU = (q: string) =>
    q === 'ju' ? 'u' : erKey && ER_VOWEL_AS[q] ? ER_VOWEL_AS[q] : rControlled && R_VOWEL_AS[q] ? R_VOWEL_AS[q] : q;
  const ph: Array<{ p: string; score: number; best?: Array<{ p: string; score: number }> }> = (w.phonemes || []).map(
    (q: any) => ({ ...q, p: juToU(q.p), best: Array.isArray(q.best) ? q.best.map((b: any) => ({ ...b, p: juToU(b.p) })) : q.best })
  );
  if (w.error === 'Omission' || !ph.length) {
    return {
      outcome: res.heard ? 'miss' : 'nothing',
      note: 'azure skipped the word',
      diagnostic: { kind: res.heard ? 'unclear' : 'quiet' },
    };
  }

  const inferredPatterns = inferWordPatterns(target, opts?.pattern);
  const explicitKey = normalizePatternKey(opts?.pattern);
  const activeProfile: PatternVoiceProfile | null =
    opts?.profile !== undefined
      ? opts.profile
      : (explicitKey ? getVoiceProfile(explicitKey) : null) ||
        inferredPatterns.map((k) => getVoiceProfile(k)).find(Boolean) ||
        null;

  const graceActive =
    typeof opts?.grace === 'boolean'
      ? opts.grace
      : Boolean(activeProfile) || inferredPatterns.some((k) => getMicGraceStore().has(k));

  const profileForVowel =
    activeProfile && ['a', 'e', 'i', 'o', 'u', 'a_e', 'i_e', 'o_e', 'u_e', 'e_e', 'long_closed', 'ee', 'ea', 'ai', 'ay', 'igh', 'y_i', 'oa', 'ow', 'ou', 'oi', 'oy', 'aw', 'au', 'oo', 'ew', 'ue', 'ea_short', 'ar', 'or', 'er', 'ir', 'ur', 'ore', 'oar', 'w_rule', 'air', 'are', 'ear', 'eer'].includes(activeProfile.pattern)
      ? activeProfile
      : null;

  const vowelMin = profileForVowel
    ? Math.min(s.vowelMin, profileForVowel.targetFloor)
    : graceActive
    ? Math.max(36, s.vowelMin - 14)
    : s.vowelMin;
  const vowelClearMiss = graceActive ? Math.max(50, s.vowelClearMiss - 8) : s.vowelClearMiss;
  const consAvgMin = activeProfile
    ? Math.max(22, s.consonantAvgMin - 10)
    : graceActive
    ? Math.max(26, s.consonantAvgMin - 7)
    : s.consonantAvgMin;
  const wordMin = activeProfile
    ? Math.max(28, s.wordMin - 10)
    : graceActive
    ? Math.max(32, s.wordMin - 8)
    : s.wordMin;

  // S-415: a word with a longer ending or a root (inspection, readable, report).
  if (isPartPattern(explicitKey)) {
    const info = partOf(target);
    const spanish = opts?.spanishL1 ?? getSpanishL1Mode();
    const scored = info ? scorePartWord(target, w, ph, info, consAvgMin, wordMin, graceActive, Boolean(activeProfile), spanish) : null; // S-430: target
    return scored || scoreMultiPartWord(w, ph, wordMin, consAvgMin, graceActive, Boolean(activeProfile), false, spanish, true);
  }
  // S-465: a word built from Greek parts (telescope, biology, thermometer).
  if (isGreekPattern(explicitKey)) {
    const info = greekOf(target);
    const spanish = opts?.spanishL1 ?? getSpanishL1Mode();
    return info
      ? scoreGreekWord(target, w, ph, info, consAvgMin, wordMin, graceActive, Boolean(activeProfile), spanish)
      : scoreMultiPartWord(w, ph, wordMin, consAvgMin, graceActive, Boolean(activeProfile), false, spanish, true);
  }
  // S-447: a word with a Latin prefix (import, submarine, interrupt).
  if (isLatinPattern(explicitKey)) {
    const info = latinOf(target);
    const spanish = opts?.spanishL1 ?? getSpanishL1Mode();
    const scored = info ? scoreLatinWord(target, w, ph, info, consAvgMin, wordMin, graceActive, Boolean(activeProfile), spanish) : null;
    return scored || scoreMultiPartWord(w, ph, wordMin, consAvgMin, graceActive, Boolean(activeProfile), false, spanish, true);
  }
  // S-368: a word with an ending: its base by the base's own rule, then the ending.
  if (isEndingPattern(explicitKey)) {
    const info = endingOf(target);
    const scored = info ? scoreEndingWord(res, target, isRune, info, consAvgMin, wordMin, graceActive, activeProfile, opts?.spanishL1) : null;
    return scored || scoreMultiPartWord(w, ph, wordMin, consAvgMin, graceActive, Boolean(activeProfile), false, opts?.spanishL1 ?? getSpanishL1Mode());
  }
  // S-326: long words and two vowels that split are checked part by part. S-395: a word with a prefix too.
  // S-404: a word with a prefix: the prefix, then the base by its own rule. Another shape falls back to the part check.
  const prefixed = isPrefixPattern(explicitKey) ? prefixOf(target) : null;
  const prefixScore = prefixed ? scorePrefixWord(res, target, isRune, prefixed, consAvgMin, wordMin, graceActive, activeProfile, opts?.spanishL1 ?? getSpanishL1Mode()) : null;
  if (prefixScore) return prefixScore;
  if (MULTI_PART_KEYS.includes(explicitKey) || isPrefixPattern(explicitKey)) {
    const splitVowel = explicitKey === 'v_v' && !ONE_BEAT_OK_WORDS.includes(String(target || '').toLowerCase());
    return scoreMultiPartWord(w, ph, wordMin, consAvgMin, graceActive, Boolean(activeProfile), splitVowel, opts?.spanishL1 ?? getSpanishL1Mode(), isPrefixPattern(explicitKey));
  }
  // S-287: compound and VC/CV words are checked as whole words in two parts.
  if (TWO_SYLLABLE_KEYS.includes(explicitKey)) {
    return scoreTwoSyllableWord(w, ph, wordMin, consAvgMin, graceActive, Boolean(activeProfile), VOWEL_END_KEYS.includes(explicitKey), LE_END_KEYS.includes(explicitKey), opts?.spanishL1 ?? getSpanishL1Mode());
  }

  const vi = ph.findIndex((p) => VOWELS.includes(p.p));
  if (vi < 0) {
    const pass = (w.accuracy || 0) >= wordMin;
    const tag = activeProfile ? ' [adapted]' : graceActive ? ' [grace]' : '';
    return {
      outcome: pass ? 'match' : 'miss',
      note: `word ${Math.round(w.accuracy || 0)}${tag}`,
      diagnostic: {
        kind: pass ? 'pass' : 'unclear',
        score: Math.round(w.accuracy || 0),
        usedGrace: graceActive,
        usedProfile: Boolean(activeProfile),
        observed: { wordScore: Math.round(w.accuracy || 0) },
      },
    };
  }

  const v = ph[vi];
  const nasal = Boolean(ph[vi + 1] && NASAL.includes(ph[vi + 1].p));
  const want =
    explicitKey === 'long_closed'
      ? (/[aeiou]/.exec(String(target).toLowerCase())?.[0] === 'i' ? 'aɪ' : 'oʊ')
      : explicitKey === 'ow'
      ? owWant(opts?.vowelSound)
      : explicitKey === 'kn_wr'
      ? knWrWant(target, opts?.vowelSound) || v.p
      : explicitKey === 'oo'
      ? ooWant(opts?.vowelSound)
      : rControlled
      ? R_CONTROLLED_OK[rKey][0]
      : wSound
      ? wSound === 'aw' ? 'ɔ' : 'ɑ'
      : VOWEL_TEAM_WANT[explicitKey] || shortVowel(target) || v.p;
  const offGuess = want !== v.p;

  let ok = (SAME[want] || [want]).slice();
  if (explicitKey === 'oo') ok = ['u', 'ʊ'];
  if (rControlled) ok = R_CONTROLLED_OK[rKey].slice();
  if (nasal && (want === 'ɪ' || want === 'ɛ')) {
    ok = ok.concat(['ɪ', 'ɛ', 'i']);
  }
  const spanishL1 = typeof opts?.spanishL1 === 'boolean' ? opts.spanishL1 : getSpanishL1Mode();
  let usedSpanishL1 = false;

  if (nasal && want === 'æ') {
    // Nasalized short a before m/n (e.g., fan) can raise slightly in Azure NBest
    ok = ok.concat(['ɛ']);
  }
  if (spanishL1 && want === 'ɪ') {
    // Spanish L1 has one /i/ vowel; short i ("ship", "sit") often realizes as tense /i/
    ok = ok.concat(['i']);
  }
  if (profileForVowel?.allowedHeard?.length) {
    ok = ok.concat(profileForVowel.allowedHeard);
  }

  const rawBest = Array.isArray(v.best) ? v.best : [];
  const vowelOnlyBest = rawBest.filter((b) => VOWELS.includes(b.p));
  const bestList = rawBest[0] && !VOWELS.includes(rawBest[0].p) && vowelOnlyBest.length ? vowelOnlyBest : rawBest;
  const top = bestList[0]?.p || null;
  const second = bestList[1] || null;
  const topOK = Boolean(top && ok.includes(top));
  const topOther = Boolean(top && !topOK && VOWELS.includes(top));
  const spanishShortIOK =
    spanishL1 &&
    want === 'ɪ' &&
    (top === 'i' || Boolean(second && second.p === 'i' && (second.score || 0) >= 48));
  if (spanishShortIOK) {
    usedSpanishL1 = true;
  }

  // For nonsense runes where Azure's dictionary guesses the wrong reference vowel,
  // also accept if our intended short vowel is a strong #2 candidate and #1 is NOT the opposite Level 1 vowel.
  const oppositeTargetVowel = want === 'æ' ? 'ɪ' : want === 'ɪ' ? 'æ' : null;
  const runeSecondOK =
    isRune &&
    offGuess &&
    Boolean(second && ok.includes(second.p) && (second.score || 0) >= (graceActive ? 34 : 42)) &&
    top !== oppositeTargetVowel &&
    // S-266: an air rune is never rescued by a clear ear sound on top, nor an ear rune by a clear air sound.
    !(airEarKey && top && !ok.includes(top) && (rKey === 'air' ? ['ɪ', 'i'] : ['ɛ', 'e', 'eɪ', 'æ']).includes(top));

  // Natural Southern / relaxed short i can dip slightly toward ɛ or ə while keeping ɪ right behind as #2.
  // Never allow clear wrong vowels (æ, ɑ, ɔ, ʌ, aɪ, eɪ, oʊ, u).
  const relaxedShortIOK =
    want === 'ɪ' &&
    !airEarKey &&
    Boolean(top && ['ɛ', 'ə', 'ɨ'].includes(top)) &&
    Boolean(second && ok.includes(second.p) && (second.score || 0) >= (graceActive ? 28 : 35)) &&
    (v.score || 0) >= (graceActive ? 20 : 25);

  const vs = v.score || 0;
  // For Silent-E (VCe) words, explicitly reject when Azure transcribed the dropped-e short-vowel word
  // (e.g., "cap" for "cape", "tap" for "tape", "bit" for "bite", "pin" for "pine") unless the long vowel scored strongly.
  const targetCleanLower = String(target || '').toLowerCase();
  const isVceTarget = /^[bcdfghjklmnpqrstvwxyz]*[aeiou][bcdfghjklmnpqstvxz]e$/.test(targetCleanLower);
  const droppedSilentEWord = isVceTarget ? targetCleanLower.slice(0, -1) : '';
  const heardDroppedSilentE =
    isVceTarget &&
    Boolean(droppedSilentEWord) &&
    normTokens(res.heard || '').includes(droppedSilentEWord) &&
    vs < (graceActive ? 74 : 84);

  const vowelCands = bestList.filter((b) => VOWELS.includes(b.p));
  const targetCand = vowelCands.find((b) => ok.includes(b.p));
  const targetCandScore = targetCand ? targetCand.score || 0 : 0;
  const targetRank = targetCand ? vowelCands.indexOf(targetCand) : 99;
  const prevSound = vi > 0 ? ph[vi - 1].p : '';
  const palatalBefore = ['dʒ', 'tʃ', 'ʃ', 'j', 'ʒ'].includes(prevSound);
  const sureOtherVowel =
    !isRune && !offGuess && topOther && !relaxedShortIOK && !spanishShortIOK && !palatalBefore &&
    (bestList[0]?.score || 0) >= 95 &&
    (targetCandScore < 80 || targetRank >= 2);
  const closeSecond = !isRune && !offGuess && topOther && targetRank === 1 && targetCandScore >= 90;

  // S-445: "haind" for hand. Before n or m the checker's clear first guess is a long a, however close the short a is behind it.
  // Not before ng or nk: many right readers say hang and bank with a sound near long a.
  const longABeforeNasal =
    !isRune && !offGuess && want === 'æ' && topOther && top === 'eɪ' && ['n', 'm'].includes(ph[vi + 1]?.p || '') && (bestList[0]?.score || 0) >= 95;

  // S-446: "peen" for pen, "feen" for fin. Before n or m the checker's clear first guess is a long e. It is a miss, or one Sound
  // check when a short e or short i is close behind. Pin for pen still passes. Not before ng or nk, and with the Spanish voice
  // fit a short i said as a long e passes as before.
  const longEGuess =
    !isRune && !offGuess && (want === 'ɛ' || (want === 'ɪ' && !spanishL1)) && top === 'i' && ['n', 'm'].includes(ph[vi + 1]?.p || '') && (bestList[0]?.score || 0) >= 95;
  const longENear = longEGuess && bestList.some((b) => ['ɪ', 'ɛ'].includes(b.p) && (b.score || 0) >= 80);
  const longEBeforeNasal = longEGuess && !longENear;

  const vowelPass =
    !heardDroppedSilentE &&
    !sureOtherVowel &&
    !longABeforeNasal &&
    !longEBeforeNasal &&
    (offGuess
      ? topOK || runeSecondOK || spanishShortIOK
      : spanishShortIOK ||
        (topOK && vs >= 10) ||
        relaxedShortIOK ||
        (vs >= vowelMin && !(topOther && vs < vowelClearMiss && !closeSecond)));

  const consPh = ph.filter((_p, k) => k !== vi);
  const cons = consPh.map((p) => p.score || 0);
  const effectiveCons = cons.slice();

  // Catch World 2 digraph swaps (sh, ch, th unvoiced/voiced, wh, -ck) using multi-voice calibrated cutoffs.
  // When a student has a calibrated PatternVoiceProfile (or explicit Speech/ELL Accommodation), apply their
  // verified personal floor and allowed speech signature while keeping all other sounds in the word graded.
  const targetLower = String(target || '').toLowerCase();
  const hasWh = targetLower.includes('wh');
  const endsCk = targetLower.endsWith('ck');
  const startsSoftC = /^c[eiy]/.test(targetLower);
  const endsSoftC = targetLower.endsWith('ce');
  const hasMidSoftC = /c[eiy]/.test(targetLower) && !startsSoftC && !endsSoftC;
  const hasSoftG = targetLower.endsWith('dge') || /[aeioun]ge$/.test(targetLower) || /^ge/.test(targetLower);
  let digraphSwapMiss = false;
  let digraphBorderlineMiss = false;
  let digraphExpected: string | undefined;
  let digraphHeard: string | undefined;
  let digraphScore: number | undefined;
  let digraphDetail = '';
  let observedDigraph: ObservedPhoneme | null = null;
  let usedAccommodation = false;

  const getDigraphProfile = (patKey: string): PatternVoiceProfile | null => {
    if (activeProfile && activeProfile.pattern === patKey) return activeProfile;
    return opts?.profile !== undefined ? null : getVoiceProfile(patKey);
  };

  for (let ci = 0; ci < consPh.length; ci++) {
    const cp = consPh[ci];
    const topC = Array.isArray(cp.best) ? cp.best[0]?.p : null;
    const sc = cp.score || 0;
    const isFinalCons = ci === consPh.length - 1;

    if (cp.p === 'ʃ' || cp.p === 'tʃ') {
      const wantsCh =
        (!isFinalCons && targetLower.startsWith('ch')) ||
        (isFinalCons && targetLower.endsWith('ch'));
      const wantsSh =
        (!isFinalCons && targetLower.startsWith('sh')) ||
        (isFinalCons && targetLower.endsWith('sh'));
      const expected = wantsCh ? 'tʃ' : wantsSh ? 'ʃ' : cp.p;
      const patKey = expected === 'tʃ' ? 'ch' : 'sh';
      const dgProfile = getDigraphProfile(patKey);
      const dgGrace = graceActive || Boolean(dgProfile);
      const azureDictMismatch = expected !== cp.p;

      observedDigraph = {
        targetIpa: expected,
        targetScore: Math.round(sc),
        heardIpa: topC || undefined,
        wordScore: Math.round(w.accuracy || 0),
      };

      digraphDetail = `, ${expected} ${Math.round(sc)}${topC ? ` (heard ${topC})` : ''}`;
      if (azureDictMismatch) {
        const secondC = Array.isArray(cp.best) ? cp.best[1] : null;
        const allowedSig = Boolean(topC && dgProfile?.allowedHeard?.includes(topC));
        const spanishChSh =
          spanishL1 && ((expected === 'tʃ' && topC === 'ʃ') || (expected === 'ʃ' && topC === 'tʃ'));
        const accommodated = Boolean((dgProfile?.allowContrastOverlap && allowedSig) || spanishChSh);
        const heardExpected =
          accommodated ||
          topC === expected ||
          Boolean(
            secondC &&
              secondC.p === expected &&
              (secondC.score || 0) >= (dgGrace ? 45 : 55) &&
              topC !== cp.p
          );
        if (accommodated) {
          usedAccommodation = true;
          if (spanishChSh) usedSpanishL1 = true;
          effectiveCons[ci] = Math.max(effectiveCons[ci], 78);
        }
        if (!heardExpected) {
          digraphSwapMiss = true;
          digraphExpected = ipaToPlainSound(expected);
          digraphHeard = ipaToPlainSound(topC);
          digraphScore = Math.round(sc);
        }
      } else {
        const allowedSig = Boolean(topC && dgProfile?.allowedHeard?.includes(topC));
        const spanishChSh =
          spanishL1 && ((expected === 'tʃ' && topC === 'ʃ') || (expected === 'ʃ' && topC === 'tʃ'));
        const accommodatedOverlap = Boolean(
          (dgProfile?.allowContrastOverlap && allowedSig) || spanishChSh
        );
        if (accommodatedOverlap) {
          usedAccommodation = true;
          if (spanishChSh) usedSpanishL1 = true;
          effectiveCons[ci] = Math.max(effectiveCons[ci], 78);
        } else {
          const directOpposite =
            (expected === 'ʃ' && topC === 'tʃ') || (expected === 'tʃ' && topC === 'ʃ');
          const swappedWithNeighbor =
            directOpposite ||
            (!allowedSig &&
              ((expected === 'ʃ' && (topC === 's' || topC === 'ʒ')) ||
                (expected === 'tʃ' && (topC === 's' || topC === 't' || topC === 'dʒ'))));
          const baseFloor = dgProfile ? dgProfile.targetFloor : dgGrace ? 55 : 70;
          const swapFloor = dgGrace ? 78 : 82;
          // S-125: Azure's own first guess is the right sound at 90 or more (jetch: tʃ 66 but tʃ 93 first).
          const ownSoundFirst = topC === expected && ((cp.best?.[0]?.score) || 0) >= SH_CH_OWN_FIRST_MIN && sc >= SH_CH_OWN_FIRST_FLOOR;
          if (!ownSoundFirst && (sc < baseFloor || (swappedWithNeighbor && sc < swapFloor))) {
            digraphSwapMiss = true;
            digraphBorderlineMiss = !swappedWithNeighbor && sc >= 36;
            digraphExpected = ipaToPlainSound(expected);
            digraphHeard = ipaToPlainSound(topC);
            digraphScore = Math.round(sc);
          }
        }
      }
    } else if (cp.p === 'θ') {
      const dgProfile = getDigraphProfile('th');
      const dgGrace = graceActive || Boolean(dgProfile);
      observedDigraph = {
        targetIpa: 'θ',
        targetScore: Math.round(sc),
        heardIpa: topC || undefined,
        wordScore: Math.round(w.accuracy || 0),
      };
      digraphDetail = `, θ ${Math.round(sc)}${topC ? ` (heard ${topC})` : ''}`;
      const allowedSig = Boolean(topC && dgProfile?.allowedHeard?.includes(topC));
      const spanishUnvoicedTh = spanishL1 && Boolean(topC && ['t', 's', 'f'].includes(topC));
      if ((dgProfile?.allowContrastOverlap && allowedSig) || spanishUnvoicedTh) {
        usedAccommodation = true;
        if (spanishUnvoicedTh) usedSpanishL1 = true;
        effectiveCons[ci] = Math.max(effectiveCons[ci], 78);
      } else {
        const swapped = topC === 't';
        const baseFloor = dgProfile ? dgProfile.targetFloor : dgGrace ? 36 : 48;
        const swapFloor = dgGrace ? 62 : 65;
        if (sc < baseFloor || (swapped && sc < swapFloor)) {
          digraphSwapMiss = true;
          digraphBorderlineMiss = !swapped && sc >= 24;
          digraphExpected = 'th';
          digraphHeard = ipaToPlainSound(topC);
          digraphScore = Math.round(sc);
        }
      }
    } else if (cp.p === 'ð') {
      const dgProfile = getDigraphProfile('th');
      const dgGrace = graceActive || Boolean(dgProfile);
      observedDigraph = {
        targetIpa: 'ð',
        targetScore: Math.round(sc),
        heardIpa: topC || undefined,
        wordScore: Math.round(w.accuracy || 0),
      };
      digraphDetail = `, ð ${Math.round(sc)}${topC ? ` (heard ${topC})` : ''}`;
      const allowedSig = Boolean(topC && dgProfile?.allowedHeard?.includes(topC));
      const spanishVoicedTh = spanishL1 && Boolean(topC && ['d', 'z', 't'].includes(topC));
      if ((dgProfile?.allowContrastOverlap && allowedSig) || spanishVoicedTh) {
        usedAccommodation = true;
        if (spanishVoicedTh) usedSpanishL1 = true;
        effectiveCons[ci] = Math.max(effectiveCons[ci], 78);
      } else {
        const swappedVoicedTh =
          topC === 'd' || topC === 't' || (!allowedSig && (topC === 'z' || topC === 'v'));
        const baseFloor = dgProfile ? dgProfile.targetFloor : dgGrace ? 42 : 55;
        const swapFloor = dgGrace ? 72 : 75;
        if (sc < baseFloor || (swappedVoicedTh && sc < swapFloor)) {
          digraphSwapMiss = true;
          digraphBorderlineMiss = !swappedVoicedTh && sc >= 28;
          digraphExpected = 'th';
          digraphHeard = ipaToPlainSound(topC);
          digraphScore = Math.round(sc);
        }
      }
    } else if (hasWh && cp.p === 'w') {
      const dgProfile = getDigraphProfile('wh');
      const dgGrace = graceActive || Boolean(dgProfile);
      observedDigraph = {
        targetIpa: 'w',
        targetScore: Math.round(sc),
        heardIpa: topC || undefined,
        wordScore: Math.round(w.accuracy || 0),
      };
      digraphDetail = `, w ${Math.round(sc)}${topC ? ` (heard ${topC})` : ''}`;
      const allowedSig = Boolean(topC && dgProfile?.allowedHeard?.includes(topC));
      if (dgProfile?.allowContrastOverlap && allowedSig) {
        usedAccommodation = true;
        effectiveCons[ci] = Math.max(effectiveCons[ci], 78);
      } else {
        const swapped = Boolean(topC && topC !== 'w' && !allowedSig);
        const baseFloor = dgProfile ? dgProfile.targetFloor : dgGrace ? 38 : 50;
        const swapFloor = dgGrace ? 66 : 70;
        if (sc < baseFloor || (swapped && sc < swapFloor)) {
          digraphSwapMiss = true;
          digraphBorderlineMiss = !swapped && sc >= 26;
          digraphExpected = 'wh';
          digraphHeard = ipaToPlainSound(topC);
          digraphScore = Math.round(sc);
        }
      }
    } else if (endsCk && isFinalCons && cp.p === 'k') {
      const dgProfile = getDigraphProfile('ck');
      const dgGrace = graceActive || Boolean(dgProfile);
      observedDigraph = {
        targetIpa: 'k',
        targetScore: Math.round(sc),
        heardIpa: topC || undefined,
        wordScore: Math.round(w.accuracy || 0),
      };
      digraphDetail = `, k ${Math.round(sc)}${topC ? ` (heard ${topC})` : ''}`;
      const allowedSig = Boolean(topC && dgProfile?.allowedHeard?.includes(topC));
      if (dgProfile?.allowContrastOverlap && allowedSig) {
        usedAccommodation = true;
        effectiveCons[ci] = Math.max(effectiveCons[ci], 78);
      } else {
        const swappedCk =
          topC === 'g' || topC === 'd' || (!allowedSig && (topC === 't' || topC === 'p'));
        const baseFloor = dgProfile ? dgProfile.targetFloor : dgGrace ? 42 : 55;
        const swapFloor = dgGrace ? 68 : 72;
        if (sc < baseFloor || (swappedCk && sc < swapFloor)) {
          digraphSwapMiss = true;
          digraphBorderlineMiss = !swappedCk && sc >= 28;
          digraphExpected = 'ck';
          digraphHeard = ipaToPlainSound(topC);
          digraphScore = Math.round(sc);
        }
      }
    } else if (
      cp.p === 'ŋ' &&
      (targetLower.endsWith('ng') || targetLower.endsWith('ngth') || targetLower.endsWith('nk'))
    ) {
      const nasalKey = targetLower.endsWith('nk') ? 'nk' : 'ng';
      const dgProfile = getDigraphProfile(nasalKey);
      const dgGrace = graceActive || Boolean(dgProfile);
      observedDigraph = {
        targetIpa: 'ŋ',
        targetScore: Math.round(sc),
        heardIpa: topC || undefined,
        wordScore: Math.round(w.accuracy || 0),
      };
      digraphDetail = `, ŋ ${Math.round(sc)}${topC ? ` (heard ${topC})` : ''}`;
      const allowedSig = Boolean(topC && dgProfile?.allowedHeard?.includes(topC));
      if (dgProfile?.allowContrastOverlap && allowedSig) {
        usedAccommodation = true;
        effectiveCons[ci] = Math.max(effectiveCons[ci], 78);
      } else {
        const swapped = Boolean(
          (topC === 'n' || topC === 'm' || topC === 'ɲ') && !allowedSig
        );
        const baseFloor = dgProfile ? dgProfile.targetFloor : dgGrace ? 40 : 52;
        const swapFloor = dgGrace ? 66 : 70;
        if (sc < baseFloor || (swapped && sc < swapFloor)) {
          digraphSwapMiss = true;
          digraphBorderlineMiss = !swapped && sc >= 26;
          digraphExpected = nasalKey;
          digraphHeard = ipaToPlainSound(topC);
          digraphScore = Math.round(sc);
        }
      }
    } else if (
      (cp.p === 's' && ((startsSoftC && ci === 0) || (endsSoftC && isFinalCons) || hasMidSoftC)) ||
      (cp.p === 'dʒ' && hasSoftG)
    ) {
      const softKey = cp.p === 's' ? 'soft_c' : 'soft_g';
      const dgProfile = getDigraphProfile(softKey);
      const dgGrace = graceActive || Boolean(dgProfile);
      observedDigraph = {
        targetIpa: cp.p,
        targetScore: Math.round(sc),
        heardIpa: topC || undefined,
        wordScore: Math.round(w.accuracy || 0),
      };
      digraphDetail = `, ${cp.p} ${Math.round(sc)}${topC ? ` (heard ${topC})` : ''}`;
      const allowedSig = Boolean(topC && dgProfile?.allowedHeard?.includes(topC));
      if (dgProfile?.allowContrastOverlap && allowedSig) {
        usedAccommodation = true;
        effectiveCons[ci] = Math.max(effectiveCons[ci], 78);
      } else {
        const swapped = Boolean(
          ((softKey === 'soft_c' && topC === 'k') || (softKey === 'soft_g' && topC === 'g')) && !allowedSig
        );
        const baseFloor = dgProfile ? dgProfile.targetFloor : dgGrace ? 40 : 52;
        const swapFloor = dgGrace ? 66 : 70;
        if (sc < baseFloor || (swapped && sc < swapFloor)) {
          digraphSwapMiss = true;
          digraphBorderlineMiss = !swapped && sc >= 26;
          digraphExpected = softKey;
          digraphHeard = ipaToPlainSound(topC);
          digraphScore = Math.round(sc);
        }
      }
    } else if (spanishL1 && (cp.p === 'v' || cp.p === 'b')) {
      const vbSwap =
        (cp.p === 'v' && (topC === 'b' || topC === 'β')) ||
        (cp.p === 'b' && (topC === 'v' || topC === 'β'));
      if (vbSwap) {
        usedSpanishL1 = true;
        usedAccommodation = true;
        effectiveCons[ci] = Math.max(effectiveCons[ci], 78);
      }
    } else if (spanishL1 && ci === 0 && cp.p === 's' && /^s[ptkclmnw]/.test(targetLower)) {
      const secondC = Array.isArray(cp.best) ? cp.best[1] : null;
      if ((topC === 's' || secondC?.p === 's') && sc >= 24 && sc < 72) {
        usedSpanishL1 = true;
        effectiveCons[ci] = Math.max(effectiveCons[ci], 72);
      }
    }
  }

  // Catch initial L-blend and R-blend drops or l/r swaps (bl, cl, fr, gr, etc.) while honoring Personal Voice Profiles.
  let blendLeadDoubt: { expected: string; heard: string } | null = null; // S-488
  const initBlendMatch = targetLower.match(/^(bl|cl|fl|gl|pl|sl|br|cr|dr|fr|gr|pr|tr)/);
  if (initBlendMatch && !digraphSwapMiss && consPh.length >= 2) {
    const blendKey = initBlendMatch[1];
    const isLBlend = blendKey[1] === 'l';
    const expectedLiquid = isLBlend ? 'l' : 'ɹ';
    const leadPh = consPh[0];
    const liquidPh = consPh[1];
    const leadSc = effectiveCons[0] ?? 0;
    const liqSc = effectiveCons[1] ?? 0;
    const leadTop = Array.isArray(leadPh.best) ? leadPh.best[0]?.p : null;
    const liqTop = Array.isArray(liquidPh.best) ? liquidPh.best[0]?.p : null;
    const blendProfile = getDigraphProfile(blendKey);
    const blendGrace = graceActive || Boolean(blendProfile);

    if (!observedDigraph || explicitKey === blendKey) {
      observedDigraph = {
        targetIpa: expectedLiquid,
        targetScore: Math.round(liqSc),
        heardIpa: liqTop || undefined,
        wordScore: Math.round(w.accuracy || 0),
      };
    }
    digraphDetail += `, ${blendKey} ${Math.round(leadSc)}/${Math.round(liqSc)}${
      leadTop && leadTop !== leadPh.p ? ` (lead ${leadTop})` : ''
    }${liqTop ? ` (heard ${liqTop})` : ''}`;

    const allowedLiqSig = Boolean(liqTop && blendProfile?.allowedHeard?.includes(liqTop));
    if (blendProfile?.allowContrastOverlap && allowedLiqSig) {
      usedAccommodation = true;
      effectiveCons[1] = Math.max(effectiveCons[1], 76);
    } else {
      const mismatchedLiquid = Boolean(liqTop && liqTop !== expectedLiquid);
      const mismatchedLead = Boolean(leadTop && leadTop !== leadPh.p);
      const leadSwallowedByLiquid = Boolean(leadTop && leadTop === expectedLiquid && leadTop !== leadPh.p);
      // Check if Azure transcribed the dropped-liquid single-consonant word (e.g., "back" for "black", "fog" for "frog")
      const droppedLiquidWord = blendKey[0] + targetLower.slice(2);
      const heardSingleWord = normTokens(res.heard || '').includes(droppedLiquidWord);
      const liqBaseFloor = blendProfile ? blendProfile.targetFloor : blendGrace ? 30 : 42;
      const liqSwapFloor = blendGrace ? 82 : 92;
      const leadFloor = blendGrace ? 24 : 34;
      const leadSwapFloor = blendGrace ? 84 : 95;
      const liquidClean = liqSc >= BLEND_CLEAN_LIQUID && (!liqTop || liqTop === expectedLiquid);
      const leadNearSwap = Boolean(leadTop && (BLEND_LEAD_NEAR_SWAPS[leadPh.p] || []).includes(leadTop));
      const heardDroppedLead = normTokens(res.heard || '').includes(targetLower.slice(1));
      const leadOtherFloor = liquidClean && !leadNearSwap && !heardDroppedLead && !heardSingleWord
        ? Math.min(leadSwapFloor, BLEND_LEAD_CLEAN_LIQUID_FLOOR)
        : leadSwapFloor;

      if (
        liqSc < liqBaseFloor ||
        (mismatchedLiquid && liqSc < liqSwapFloor) ||
        (heardSingleWord && liqSc < 84)
      ) {
        digraphSwapMiss = true;
        digraphBorderlineMiss = !mismatchedLiquid && !heardSingleWord && liqSc >= 24;
        digraphExpected = blendKey;
        digraphHeard = heardSingleWord
          ? blendKey[0]
          : ipaToPlainSound(liqTop);
        digraphScore = Math.round(liqSc);
      } else if (
        leadSc < leadFloor ||
        (mismatchedLead && !leadSwallowedByLiquid && leadSc < leadOtherFloor) ||
        (leadSwallowedByLiquid && (leadSc < BLEND_LEAD_SWALLOW_FLOOR || heardDroppedLead))
      ) {
        // S-488: a short first sound with a clean rest of the word is a doubt (a Sound check), not a miss.
        const leadUnsure =
          mismatchedLead &&
          leadSc >= BLEND_LEAD_DOUBT_LEAD &&
          liqSc >= BLEND_LEAD_DOUBT_LIQUID &&
          !mismatchedLiquid &&
          Math.round(w.accuracy || 0) >= BLEND_LEAD_DOUBT_WORD &&
          !heardDroppedLead &&
          !heardSingleWord;
        if (leadUnsure) {
          blendLeadDoubt = { expected: blendKey, heard: ipaToPlainSound(leadTop) || String(leadTop || '') };
          digraphDetail += ' (lead unsure)';
        } else {
          digraphSwapMiss = true;
          digraphBorderlineMiss = !mismatchedLead && leadSc >= 20;
          digraphExpected = blendKey;
          digraphHeard = ipaToPlainSound(leadTop);
          digraphScore = Math.round(leadSc);
        }
      }
    }
  }

  // Catch initial S-blend drops (sp, st, sc, sk, sm, sn, sw -> pin/sin, top/sop) while honoring Spanish L1 & Voice Profiles.
  const initSBlendMatch = targetLower.match(/^(sp|st|sc|sk|sm|sn|sw)/);
  if (initSBlendMatch && !digraphSwapMiss && consPh.length >= 2 && vi >= 2) {
    const blendKey = initSBlendMatch[1];
    const sPh = consPh[0];
    const secondPh = consPh[1];
    const sSc = effectiveCons[0] ?? 0;
    const secondSc = effectiveCons[1] ?? 0;
    const sTop = Array.isArray(sPh.best) ? sPh.best[0]?.p : null;
    const secondTop = Array.isArray(secondPh.best) ? secondPh.best[0]?.p : null;
    const blendProfile = getDigraphProfile(blendKey);
    const blendGrace = graceActive || Boolean(blendProfile);
    const heardTokens = normTokens(res.heard || '');
    const droppedSWord = targetLower.slice(1); // spin -> pin, stop -> top
    const droppedSecondWord = 's' + targetLower.slice(2); // spin -> sin, stop -> sop
    const heardDroppedS = heardTokens.includes(droppedSWord);
    const heardDroppedSecond = heardTokens.includes(droppedSecondWord);

    if (!observedDigraph || explicitKey === blendKey) {
      observedDigraph = {
        targetIpa: sSc <= secondSc ? 's' : secondPh.p,
        targetScore: Math.round(Math.min(sSc, secondSc)),
        heardIpa: (sSc <= secondSc ? sTop : secondTop) || undefined,
        wordScore: Math.round(w.accuracy || 0),
      };
    }
    digraphDetail += `, ${blendKey} ${Math.round(sSc)}/${Math.round(secondSc)}${
      sTop && sTop !== 's' ? ` (s->${sTop})` : ''
    }${secondTop && secondTop !== secondPh.p ? ` (${secondPh.p}->${secondTop})` : ''}`;

    const allowedSBlendSig = Boolean(
      (sTop && blendProfile?.allowedHeard?.includes(sTop)) ||
        (secondTop && blendProfile?.allowedHeard?.includes(secondTop))
    );
    if (blendProfile?.allowContrastOverlap && allowedSBlendSig) {
      usedAccommodation = true;
      effectiveCons[0] = Math.max(effectiveCons[0], 76);
      effectiveCons[1] = Math.max(effectiveCons[1], 76);
    } else {
      const sFloor = blendProfile ? blendProfile.targetFloor : blendGrace ? 28 : 40;
      const secondFloor = blendProfile ? blendProfile.targetFloor : blendGrace ? 30 : 42;
      const sMismatched = Boolean(sTop && sTop !== 's');
      const secondMismatched = Boolean(secondTop && secondTop !== secondPh.p);
      const swapFloor = blendGrace ? 76 : 86;

      if (
        sSc < sFloor ||
        (sMismatched && sSc < swapFloor) ||
        (heardDroppedS && sSc < 88)
      ) {
        digraphSwapMiss = true;
        digraphBorderlineMiss = !sMismatched && !heardDroppedS && sSc >= 22;
        digraphExpected = blendKey;
        digraphHeard = heardDroppedS ? blendKey[1] : ipaToPlainSound(sTop);
        digraphScore = Math.round(sSc);
      } else if (
        secondSc < secondFloor ||
        (secondMismatched && secondSc < swapFloor) ||
        (heardDroppedSecond && secondSc < 88)
      ) {
        digraphSwapMiss = true;
        digraphBorderlineMiss = !secondMismatched && !heardDroppedSecond && secondSc >= 22;
        digraphExpected = blendKey;
        digraphHeard = heardDroppedSecond ? 's' : ipaToPlainSound(secondTop);
        digraphScore = Math.round(secondSc);
      }
    }
  }

  // Catch three-letter start-blend drops (str, spr, scr, spl, thr, shr, squ) and tw start-blend drops (S-106).
  const init3BlendMatch = targetLower.match(/^(str|spr|scr|spl|thr|shr|squ)/);
  if (init3BlendMatch && !digraphSwapMiss) {
    const blendKey = init3BlendMatch[1];
    const blendProfile = getDigraphProfile('blend3');
    const blendGrace = graceActive || Boolean(blendProfile);
    const heardTokens = normTokens(res.heard || '');

    if ((blendKey === 'str' || blendKey === 'spr' || blendKey === 'scr' || blendKey === 'spl') && consPh.length >= 3 && vi >= 3) {
      const expectedLiquid = blendKey[2] === 'l' ? 'l' : 'ɹ';
      const liquidPh = consPh[2];
      const liqSc = effectiveCons[2] ?? 0;
      const liqTop = Array.isArray(liquidPh.best) ? liquidPh.best[0]?.p : null;
      const droppedLiquidWord = targetLower.slice(0, 2) + targetLower.slice(3); // string -> sting, split -> spit
      const droppedTwoWord = 's' + targetLower.slice(3); // string -> sing
      const heardDroppedLiq = heardTokens.includes(droppedLiquidWord) || heardTokens.includes(droppedTwoWord);
      const mismatchedLiquid = Boolean(liqTop && liqTop !== expectedLiquid);
      const liqBaseFloor = blendProfile ? blendProfile.targetFloor : blendGrace ? 30 : 42;
      const liqSwapFloor = blendGrace ? 82 : 92;

      if (!observedDigraph || explicitKey === 'blend3') {
        observedDigraph = {
          targetIpa: expectedLiquid,
          targetScore: Math.round(liqSc),
          heardIpa: liqTop || undefined,
          wordScore: Math.round(w.accuracy || 0),
        };
      }
      digraphDetail += `, ${blendKey} ${Math.round(liqSc)}${liqTop ? ` (heard ${liqTop})` : ''}`;

      const allowedLiqSig = Boolean(liqTop && blendProfile?.allowedHeard?.includes(liqTop));
      if (blendProfile?.allowContrastOverlap && allowedLiqSig) {
        usedAccommodation = true;
        effectiveCons[2] = Math.max(effectiveCons[2], 76);
      } else if (
        liqSc < liqBaseFloor ||
        (mismatchedLiquid && liqSc < liqSwapFloor) ||
        (heardDroppedLiq && liqSc < 84)
      ) {
        digraphSwapMiss = true;
        digraphBorderlineMiss = !mismatchedLiquid && !heardDroppedLiq && liqSc >= 24;
        digraphExpected = 'blend3';
        digraphHeard = heardDroppedLiq ? blendKey.slice(0, 2) : ipaToPlainSound(liqTop);
        digraphScore = Math.round(liqSc);
      }
    } else if ((blendKey === 'thr' || blendKey === 'shr') && consPh.length >= 2 && vi >= 2) {
      const liquidPh = consPh[1];
      const liqSc = effectiveCons[1] ?? 0;
      const liqTop = Array.isArray(liquidPh.best) ? liquidPh.best[0]?.p : null;
      const droppedLiquidWord = blendKey.slice(0, 2) + targetLower.slice(3); // shred -> shed, throne -> thone
      const heardDroppedLiq = heardTokens.includes(droppedLiquidWord);
      const mismatchedLiquid = Boolean(liqTop && liqTop !== 'ɹ');
      const liqBaseFloor = blendProfile ? blendProfile.targetFloor : blendGrace ? 30 : 42;
      const liqSwapFloor = blendGrace ? 82 : 92;

      if (!observedDigraph || explicitKey === 'blend3') {
        observedDigraph = {
          targetIpa: 'ɹ',
          targetScore: Math.round(liqSc),
          heardIpa: liqTop || undefined,
          wordScore: Math.round(w.accuracy || 0),
        };
      }
      digraphDetail += `, ${blendKey} ${Math.round(liqSc)}${liqTop ? ` (heard ${liqTop})` : ''}`;

      const allowedLiqSig = Boolean(liqTop && blendProfile?.allowedHeard?.includes(liqTop));
      if (blendProfile?.allowContrastOverlap && allowedLiqSig) {
        usedAccommodation = true;
        effectiveCons[1] = Math.max(effectiveCons[1], 76);
      } else if (
        liqSc < liqBaseFloor ||
        (mismatchedLiquid && liqSc < liqSwapFloor) ||
        (heardDroppedLiq && liqSc < 84)
      ) {
        digraphSwapMiss = true;
        digraphBorderlineMiss = !mismatchedLiquid && !heardDroppedLiq && liqSc >= 24;
        digraphExpected = 'blend3';
        digraphHeard = heardDroppedLiq ? blendKey.slice(0, 2) : ipaToPlainSound(liqTop);
        digraphScore = Math.round(liqSc);
      }
    } else if (blendKey === 'squ' && consPh.length >= 3 && vi >= 3) {
      const sSc = effectiveCons[0] ?? 0;
      const kSc = effectiveCons[1] ?? 0;
      const wSc = effectiveCons[2] ?? 0;
      const sTop = Array.isArray(consPh[0].best) ? consPh[0].best[0]?.p : null;
      const kTop = Array.isArray(consPh[1].best) ? consPh[1].best[0]?.p : null;
      const wTop = Array.isArray(consPh[2].best) ? consPh[2].best[0]?.p : null;
      const heardDroppedS = heardTokens.includes(targetLower.slice(1));
      const baseFloor = blendProfile ? blendProfile.targetFloor : blendGrace ? 28 : 40;
      const swapFloor = blendGrace ? 76 : 86;

      if (!observedDigraph || explicitKey === 'blend3') {
        observedDigraph = {
          targetIpa: 's',
          targetScore: Math.round(Math.min(sSc, kSc, wSc)),
          heardIpa: (sSc <= kSc && sSc <= wSc ? sTop : kSc <= wSc ? kTop : wTop) || undefined,
          wordScore: Math.round(w.accuracy || 0),
        };
      }
      digraphDetail += `, squ ${Math.round(sSc)}/${Math.round(kSc)}/${Math.round(wSc)}`;

      if (sSc < baseFloor || (Boolean(sTop && sTop !== 's') && sSc < swapFloor) || (heardDroppedS && sSc < 88)) {
        digraphSwapMiss = true;
        digraphBorderlineMiss = !heardDroppedS && (!sTop || sTop === 's') && sSc >= 22;
        digraphExpected = 'blend3';
        digraphHeard = ipaToPlainSound(sTop);
        digraphScore = Math.round(sSc);
      } else if (kSc < baseFloor || (Boolean(kTop && kTop !== 'k') && kSc < swapFloor)) {
        digraphSwapMiss = true;
        digraphBorderlineMiss = (!kTop || kTop === 'k') && kSc >= 22;
        digraphExpected = 'blend3';
        digraphHeard = ipaToPlainSound(kTop);
        digraphScore = Math.round(kSc);
      } else if (wSc < baseFloor || (Boolean(wTop && wTop !== 'w') && wSc < swapFloor)) {
        digraphSwapMiss = true;
        digraphBorderlineMiss = (!wTop || wTop === 'w') && wSc >= 22;
        digraphExpected = 'blend3';
        digraphHeard = ipaToPlainSound(wTop);
        digraphScore = Math.round(wSc);
      }
    }
  }

  if (targetLower.startsWith('tw') && !digraphSwapMiss && consPh.length >= 2 && vi >= 2) {
    const leadPh = consPh[0];
    const secondPh = consPh[1];
    const leadSc = effectiveCons[0] ?? 0;
    const secondSc = effectiveCons[1] ?? 0;
    const leadTop = Array.isArray(leadPh.best) ? leadPh.best[0]?.p : null;
    const secondTop = Array.isArray(secondPh.best) ? secondPh.best[0]?.p : null;
    const blendProfile = getDigraphProfile('tw');
    const blendGrace = graceActive || Boolean(blendProfile);
    const heardTokens = normTokens(res.heard || '');
    const heardDroppedLead = heardTokens.includes(targetLower.slice(1)); // twin -> win
    const heardDroppedSecond = heardTokens.includes('t' + targetLower.slice(2)); // twin -> tin
    const secondFloor = blendProfile ? blendProfile.targetFloor : blendGrace ? 30 : 42;
    const secondSwapFloor = blendGrace ? 82 : 92;
    const leadFloor = blendGrace ? 24 : 34;
    const leadSwapFloor = blendGrace ? 84 : 95;
    const secondClean = secondSc >= BLEND_CLEAN_LIQUID && (!secondTop || secondTop === 'w');
    const leadNearSwap = Boolean(leadTop && (BLEND_LEAD_NEAR_SWAPS[leadPh.p] || []).includes(leadTop));
    const leadOtherFloor = secondClean && !leadNearSwap && !heardDroppedLead && !heardDroppedSecond
      ? Math.min(leadSwapFloor, BLEND_LEAD_CLEAN_LIQUID_FLOOR)
      : leadSwapFloor;
    const mismatchedSecond = Boolean(secondTop && secondTop !== 'w');
    const mismatchedLead = Boolean(leadTop && leadTop !== leadPh.p);
    const leadSwallowedBySecond = Boolean(leadTop && leadTop === 'w' && leadTop !== leadPh.p);

    if (!observedDigraph || explicitKey === 'tw') {
      observedDigraph = {
        targetIpa: 'w',
        targetScore: Math.round(secondSc),
        heardIpa: secondTop || undefined,
        wordScore: Math.round(w.accuracy || 0),
      };
    }
    digraphDetail += `, tw ${Math.round(leadSc)}/${Math.round(secondSc)}`;

    if (secondSc < secondFloor || (mismatchedSecond && secondSc < secondSwapFloor) || (heardDroppedSecond && secondSc < 84)) {
      digraphSwapMiss = true;
      digraphBorderlineMiss = !mismatchedSecond && !heardDroppedSecond && secondSc >= 24;
      digraphExpected = 'tw';
      digraphHeard = heardDroppedSecond ? 't' : ipaToPlainSound(secondTop);
      digraphScore = Math.round(secondSc);
    } else if (
      leadSc < leadFloor ||
      (mismatchedLead && !leadSwallowedBySecond && leadSc < leadOtherFloor) ||
      (leadSwallowedBySecond && (leadSc < BLEND_LEAD_SWALLOW_FLOOR || heardDroppedLead))
    ) {
      digraphSwapMiss = true;
      digraphBorderlineMiss = !mismatchedLead && leadSc >= 20;
      digraphExpected = 'tw';
      digraphHeard = ipaToPlainSound(leadTop);
      digraphScore = Math.round(leadSc);
    }
  }

  // Catch final nasal/stop blend drops (nd, mp, nt, nk, ft, lt -> had/hat, cap/cat) while allowing soft final stop release.
  const endBlendMatch = targetLower.match(/(nd|mp|nt|nk|ft|lt)$/);
  if (endBlendMatch && !digraphSwapMiss && consPh.length >= 2 && ph.length - 1 - vi >= 2) {
    const blendKey = endBlendMatch[1];
    const firstIdx = consPh.length - 2;
    const secondIdx = consPh.length - 1;
    const firstPh = consPh[firstIdx];
    const secondPh = consPh[secondIdx];
    const firstSc = effectiveCons[firstIdx] ?? 0;
    const secondSc = effectiveCons[secondIdx] ?? 0;
    const firstTop = Array.isArray(firstPh.best) ? firstPh.best[0]?.p : null;
    const secondTop = Array.isArray(secondPh.best) ? secondPh.best[0]?.p : null;
    const blendProfile = getDigraphProfile(blendKey);
    const blendGrace = graceActive || Boolean(blendProfile);
    const heardTokens = normTokens(res.heard || '');
    const droppedFirstWord = targetLower.slice(0, -2) + blendKey[1]; // hand -> had, camp -> cap
    const droppedSecondWord = targetLower.slice(0, -1); // hand -> han, camp -> cam
    const heardDroppedFirst = heardTokens.includes(droppedFirstWord);
    const heardDroppedSecond = heardTokens.includes(droppedSecondWord);

    if (!observedDigraph || explicitKey === blendKey) {
      observedDigraph = {
        targetIpa: firstSc <= secondSc ? firstPh.p : secondPh.p,
        targetScore: Math.round(Math.min(firstSc, secondSc)),
        heardIpa: (firstSc <= secondSc ? firstTop : secondTop) || undefined,
        wordScore: Math.round(w.accuracy || 0),
      };
    }
    digraphDetail += `, -${blendKey} ${Math.round(firstSc)}/${Math.round(secondSc)}${
      firstTop && firstTop !== firstPh.p ? ` (${firstPh.p}->${firstTop})` : ''
    }${secondTop && secondTop !== secondPh.p ? ` (${secondPh.p}->${secondTop})` : ''}`;

    const allowedEndSig = Boolean(
      (firstTop && blendProfile?.allowedHeard?.includes(firstTop)) ||
        (secondTop && blendProfile?.allowedHeard?.includes(secondTop))
    );
    if (blendProfile?.allowContrastOverlap && allowedEndSig) {
      usedAccommodation = true;
      effectiveCons[firstIdx] = Math.max(effectiveCons[firstIdx], 76);
      effectiveCons[secondIdx] = Math.max(effectiveCons[secondIdx], 76);
    } else {
      const firstFloor = blendProfile ? blendProfile.targetFloor : blendGrace ? 26 : 36;
      const secondFloor = blendProfile ? Math.max(20, blendProfile.targetFloor - 8) : blendGrace ? 20 : 28;
      const firstMismatched = Boolean(firstTop && firstTop !== firstPh.p);
      // Allow devoiced /t/ for final /d/ after /n/ or soft unreleased final stop when Azure's top-2 matches
      const secondNBest = (secondPh.best || []).slice(0, 2).map((b) => b.p);
      const softFinalStopOK =
        (secondPh.p === 'd' && secondNBest.some((p) => p === 'd' || p === 't')) ||
        (secondPh.p === 'p' && secondNBest.some((p) => p === 'p' || p === 'b')) ||
        (secondPh.p === 't' && secondNBest.some((p) => p === 't' || p === 'd'));
      const secondMismatched = Boolean(secondTop && secondTop !== secondPh.p && !softFinalStopOK);
      const swapFloor = blendGrace ? 74 : 84;

      if (
        firstSc < firstFloor ||
        (firstMismatched && firstSc < swapFloor) ||
        (heardDroppedFirst && firstSc < 88)
      ) {
        digraphSwapMiss = true;
        digraphBorderlineMiss = !firstMismatched && !heardDroppedFirst && firstSc >= 20;
        digraphExpected = blendKey;
        digraphHeard = heardDroppedFirst ? blendKey[1] : ipaToPlainSound(firstTop);
        digraphScore = Math.round(firstSc);
      } else if (
        secondSc < secondFloor ||
        (secondMismatched && secondSc < swapFloor) ||
        (heardDroppedSecond && secondSc < 84)
      ) {
        digraphSwapMiss = true;
        digraphBorderlineMiss = !secondMismatched && !heardDroppedSecond && secondSc >= 16;
        digraphExpected = blendKey;
        digraphHeard = heardDroppedSecond ? blendKey[0] : ipaToPlainSound(secondTop);
        digraphScore = Math.round(secondSc);
      }
    }
  }

  // S-125: x says k + s. A missing k (under 70 and not in Azure's guesses at all, nest for next) is a consonant miss.
  let xKMissing: { want: string; heard: string; score: number } | null = null;
  if (targetLower.includes('x')) {
    for (let ci = 0; ci < consPh.length - 1; ci++) {
      const kp = consPh[ci];
      if (kp.p !== 'k' || consPh[ci + 1].p !== 's') continue;
      const kBest = Array.isArray(kp.best) ? kp.best.map((b) => b.p) : [];
      if ((effectiveCons[ci] ?? 0) < X_K_MIN && !kBest.includes('k') && !kBest.includes('g')) {
        xKMissing = { want: 'k', heard: 's', score: Math.round(kp.score || 0) };
        digraphDetail += `, x k ${Math.round(kp.score || 0)} (missing)`;
      }
      break;
    }
  }

  const avg = effectiveCons.length
    ? effectiveCons.reduce((a, b) => a + b, 0) / effectiveCons.length
    : 100;

  // Natural American English often leaves final voiced stops (b/d/g) or nasals (m/n) softly unreleased.
  // If the vowel and opening consonant are solid, accept a quiet final consonant whose NBest matches its place of articulation.
  const SOFT_FINAL_NEIGHBORS: Record<string, string[]> = {
    b: ['b', 'p', 'm'],
    d: ['d', 't', 'n'],
    g: ['g', 'k', 'ŋ'],
    n: ['n', 'm', 'ŋ', 'd'],
    m: ['m', 'n', 'b'],
    p: ['p', 'b'],
    t: ['t', 'd'],
  };
  let consEachOK = effectiveCons.every((c) => c >= s.consonantEachMin);
  if (!consEachOK && consPh.length >= 2 && (topOK || vs >= 55)) {
    const leadingOK = effectiveCons.slice(0, -1).every((c) => c >= s.consonantEachMin);
    const finalIdx = consPh.length - 1;
    const finalPh = consPh[finalIdx];
    const allowedFinals = SOFT_FINAL_NEIGHBORS[finalPh.p] || [finalPh.p];
    const finalNBest = (finalPh.best || []).slice(0, 3).map((b) => b.p);
    if (leadingOK && effectiveCons[finalIdx] >= 4 && finalNBest.some((p) => allowedFinals.includes(p))) {
      consEachOK = true;
    }
  }

  const CONS_SAME: Record<string, string[]> = spanishL1
    ? { z: ['z', 's'], dʒ: ['dʒ', 'tʃ'], v: ['v', 'b'], b: ['b', 'v'], ð: ['ð', 'd'], d: ['d', 'ð'] }
    : { z: ['z', 's'], dʒ: ['dʒ', 'tʃ'] };
  let consSwap: { want: string; heard: string; score: number } | null = null;
  for (let ci = 0; ci < consPh.length; ci++) {
    const cp = consPh[ci];
    if (cp.p === 'ʃ' || cp.p === 'tʃ') continue;
    const nb = Array.isArray(cp.best) ? cp.best : [];
    const t1 = nb[0];
    if (!t1 || VOWELS.includes(t1.p)) continue;
    const same = CONS_SAME[cp.p] || [cp.p];
    if (same.includes(t1.p)) continue;
    const selfInList = nb.find((b) => same.includes(b.p));
    // S-125: Azure scores the first sound low when the mic clips the start; the word's first consonant needs under 45 to count as a swap.
    const swapLimit = ci === 0 && vi > 0 ? ONSET_SWAP_MAX : 60;
    if ((t1.score || 0) >= 85 && (cp.score || 0) < swapLimit && !(selfInList && (selfInList.score || 0) >= 60)) {
      consSwap = { want: cp.p, heard: t1.p, score: Math.round(cp.score || 0) };
      break;
    }
  }
  if (!consSwap && xKMissing) consSwap = xKMissing;
  const consPass = avg >= consAvgMin && consEachOK && !digraphSwapMiss && !consSwap;
  const wordPass =
    usedSpanishL1 ||
    usedAccommodation ||
    topOK ||
    runeSecondOK ||
    relaxedShortIOK ||
    (w.accuracy || 0) >= wordMin;

  // Detect Azure forced-alignment collapse or cold-mic onset clip where every phoneme drops very low
  // (e.g., word 0/12/25, vowel <= 30, cons 0/0, 15/0, or 0/28 even when Azure recognized the word)
  const maxCons = cons.length ? Math.max(...cons) : 0;
  const minCons = cons.length ? Math.min(...cons) : 0;
  const alignmentDrop =
    Math.round(w.accuracy || 0) <= 30 &&
    Math.round(vs) <= 30 &&
    maxCons <= 35 &&
    minCons <= 5;

  const tops = ph.map((p) => (Array.isArray(p.best) && p.best[0] ? p.best[0].p : ''));
  const sameTopEverywhere = ph.length >= 2 && tops[0] !== '' && tops.every((x) => x === tops[0]) && !ph.some((p) => p.p === tops[0]);
  const simpleWord = /^[a-z]+$/.test(targetCleanLower) && !/(sh|ch|th|wh|ck|ng|qu|ll|ss|ff|zz|ee|oo|ea|ai|oa|e$)/.test(targetCleanLower);
  const expectedSounds = simpleWord ? targetCleanLower.length + (targetCleanLower.match(/x/g) || []).length : 0;
  const glitchRedo = (sameTopEverywhere && Math.round(w.accuracy || 0) < 50) || (simpleWord && ph.length < expectedSounds);

  const nasalSchwa =
    !isRune &&
    nasal &&
    (want === 'ɪ' || want === 'ɛ') &&
    Boolean(top && ['ɪ', 'ɛ', 'i', 'ə', 'ɨ'].includes(top));

  const primaryObserved: ObservedPhoneme =
    observedDigraph && (!explicitKey || explicitKey.length > 1)
      ? observedDigraph
      : {
          targetIpa: want,
          targetScore: Math.round(vs),
          heardIpa: top || undefined,
          wordScore: Math.round(w.accuracy || 0),
        };

  const passed = vowelPass && consPass && wordPass;
  let diagnostic: SpeechDiagnostic;
  // S-411: the word passed, but its vowel may be another vowel.
  const vowelDoubt =
    passed && topOther && !usedSpanishL1 && !relaxedShortIOK &&
    (bestList[0]?.score || 0) >= ONE_BEAT_DOUBT_GUESS && targetCandScore < ONE_BEAT_DOUBT_OWN &&
    !(spanishL1 && top && (ONE_BEAT_NEAR_VOWEL_ES[want] || []).includes(top));
  const orDoubt = passed && !vowelDoubt && rKey === 'or' && Boolean(top && ['oʊ', 'o'].includes(top)) && vs < OR_LONG_O_SCORE;
  const doubtHeard = orDoubt ? 'long o' : (rControlled && top && R_CONTROLLED_NAME[top]) || ipaToPlainSound(top) || String(top || '');
  if (passed) {
    diagnostic = {
      kind: 'pass',
      ...(vowelDoubt || orDoubt || longENear
        ? { doubt: { expected: rControlled ? explicitKey : ipaToPlainSound(want) || want, heard: doubtHeard } }
        : blendLeadDoubt
        ? { doubt: blendLeadDoubt } // S-488
        : {}),
      score: Math.round(w.accuracy || 0),
      usedGrace: graceActive,
      usedProfile: Boolean(activeProfile || usedSpanishL1),
      observed: primaryObserved,
    };
  } else if (digraphSwapMiss) {
    diagnostic = {
      kind: digraphBorderlineMiss ? 'borderline' : 'digraph_swap',
      expected: digraphExpected,
      heard: digraphHeard,
      score: digraphScore,
      usedGrace: graceActive,
      usedProfile: Boolean(activeProfile || usedSpanishL1),
      observed: primaryObserved,
    };
  } else if (consSwap && vowelPass) {
    diagnostic = {
      kind: 'consonant',
      expected: CONS_PLAIN[consSwap.want] || consSwap.want,
      heard: CONS_PLAIN[consSwap.heard] || consSwap.heard,
      score: consSwap.score,
      usedGrace: graceActive,
      usedProfile: Boolean(activeProfile || usedSpanishL1),
      observed: primaryObserved,
    };
  } else if (!vowelPass) {
    const isBorderlineVowel = !topOther && !longEBeforeNasal && vs >= 34;
    diagnostic = {
      kind: isBorderlineVowel ? 'borderline' : 'vowel_swap',
      expected: rControlled ? explicitKey : ipaToPlainSound(want),
      // S-246: with the Spanish voice fit on, a clear vowel on an er, ir or ur word is named for the tap check.
      heard:
        ((erKey || airEarKey) && spanishL1 && top && CLEAR_VOWELS.includes(top)) ||
        // S-253: a clear Spanish a on a wa word (want) goes to the tap check too.
        (wSound === 'o' && spanishL1 && (top === 'a' || top === 'æ'))
          ? 'clear vowel'
          : rControlled
          ? (top && R_CONTROLLED_NAME[top]) || ipaToPlainSound(top)
          : ipaToPlainSound(top),
      score: Math.round(vs),
      usedGrace: graceActive,
      usedProfile: Boolean(activeProfile || usedSpanishL1),
      observed: primaryObserved,
    };
  } else if (!consPass) {
    diagnostic = {
      kind: avg >= 24 ? 'borderline' : 'consonant',
      score: Math.round(avg),
      usedGrace: graceActive,
      usedProfile: Boolean(activeProfile || usedSpanishL1),
      observed: primaryObserved,
    };
  } else {
    diagnostic = {
      kind: (w.accuracy || 0) >= 28 ? 'borderline' : 'unclear',
      score: Math.round(w.accuracy || 0),
      usedGrace: graceActive,
      usedProfile: Boolean(activeProfile || usedSpanishL1),
      observed: primaryObserved,
    };
  }

  const consSummary = cons.map((c) => Math.round(c)).join('/');
  const tag = usedSpanishL1
    ? ' [Spanish L1 fit]'
    : usedAccommodation
    ? ' [voice fit]'
    : activeProfile
    ? ' [adapted]'
    : graceActive
    ? ' [grace]'
    : '';
  const note = `vowel ${v.p} ${Math.round(vs)}${top ? ` (heard ${top})` : ''}${vowelDoubt || orDoubt ? ` doubt>${doubtHeard}` : ''}${digraphDetail}${consSwap ? `, swap ${CONS_PLAIN[consSwap.want] || consSwap.want}>${CONS_PLAIN[consSwap.heard] || consSwap.heard}` : ''}, cons ${consSummary || 'n/a'}, word ${Math.round(w.accuracy || 0)}${tag}`;

  return {
    outcome: passed ? 'match' : 'miss',
    note,
    alignmentDrop,
    glitchRedo,
    nasalSchwa,
    diagnostic,
  };
}

function to16k(chunks: Float32Array[], rate: number): Float32Array {
  let total = 0;
  for (const c of chunks) total += c.length;
  const all = new Float32Array(total);
  let offset = 0;
  for (const c of chunks) {
    all.set(c, offset);
    offset += c.length;
  }
  if (Math.abs(rate - 16000) < 1) return all;
  const ratio = rate / 16000;
  const out = new Float32Array(Math.floor(total / ratio));
  for (let i = 0; i < out.length; i++) {
    const a = Math.floor(i * ratio);
    const b = Math.min(total, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let k = a; k < b; k++) sum += all[k];
    out[i] = sum / Math.max(1, b - a);
  }
  return out;
}

// Only trim excess leading/trailing silence on longer recordings (> 2.2s)
// so soft opening consonants (/h/, /p/, /f/, /r/, /m/) are never clipped on short CVC words.
function trimSilence(samples: Float32Array, rate: number, threshold: number): Float32Array {
  if (samples.length < rate * 2.2) return samples;
  const frameLen = Math.floor(rate * 0.02); // 20ms frames
  let firstActive = -1;
  let lastActive = -1;
  for (let i = 0; i < samples.length; i += frameLen) {
    const end = Math.min(samples.length, i + frameLen);
    let sumSq = 0;
    for (let k = i; k < end; k++) sumSq += samples[k] * samples[k];
    const rms = Math.sqrt(sumSq / Math.max(1, end - i));
    if (rms >= threshold) {
      if (firstActive < 0) firstActive = i;
      lastActive = end;
    }
  }
  if (firstActive < 0 || lastActive <= firstActive) return samples;
  const padBefore = Math.floor(rate * 0.4);
  const padAfter = Math.floor(rate * 0.35);
  const start = Math.max(0, firstActive - padBefore);
  const stop = Math.min(samples.length, lastActive + padAfter);
  return samples.subarray(start, stop);
}

// RMS-aware normalization with soft peak limiting + 220ms clean silence lead/tail
// so Azure's acoustic aligner gets a reliable silence runway before initial plosives (/p/, /b/, /k/)
// and after final stops (/d/, /b/, /t/).
function encodeWav(samples: Float32Array, rate: number): ArrayBuffer {
  let sumSq = 0;
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i]);
    if (a > peak) peak = a;
    sumSq += samples[i] * samples[i];
  }
  const rms = Math.sqrt(sumSq / Math.max(1, samples.length));
  const targetRmsGain = rms > 0.0015 ? 0.19 / rms : 1;
  const peakSafeGain = peak > 0.0015 ? 0.95 / peak : 1;
  const gain = Math.max(1, Math.min(14, Math.min(targetRmsGain, peakSafeGain * 1.45)));

  const padSamples = Math.floor(rate * 0.22); // 220ms silence runway on both ends
  const totalSamples = padSamples + samples.length + padSamples;

  const buf = new ArrayBuffer(44 + totalSamples * 2);
  const dv = new DataView(buf);
  const writeStr = (o: number, str: string) => {
    for (let i = 0; i < str.length; i++) dv.setUint8(o + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  dv.setUint32(4, 36 + totalSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  dv.setUint32(16, 16, true);
  dv.setUint16(20, 1, true);
  dv.setUint16(22, 1, true);
  dv.setUint32(24, rate, true);
  dv.setUint32(28, rate * 2, true);
  dv.setUint16(32, 2, true);
  dv.setUint16(34, 16, true);
  writeStr(36, 'data');
  dv.setUint32(40, totalSamples * 2, true);

  const dataOffset = 44 + padSamples * 2;
  for (let i = 0; i < samples.length; i++) {
    // Soft clip with tanh above 0.85 so stop bursts stay crisp without harsh digital clipping
    const v = samples[i] * gain;
    const clamped = Math.abs(v) > 0.85 ? Math.tanh(v) : v;
    dv.setInt16(dataOffset + i * 2, Math.max(-1, Math.min(1, clamped)) * 0x7fff, true);
  }
  return buf;
}

class SpeechVerifier {
  public azureOnline = false;
  public azureRegion = '';
  public azureChecked = false;
  public micBlockedReason: string | null = null;
  public busy = false;
  // Tap only mode (Stage 1 setting, OFF by default). The flag starts true as a safe start, so no speech or health call can run before App has read the saved setting. App sets it right away at startup.
  private tapOnly = true;
  private activeCancel: (() => void) | null = null;
  private activeSubmitNow: (() => void) | null = null;
  private azureFailures = 0;
  private azureCooldownUntil = 0;
  private speechApiBase = isStaticHosting() ? DIRECT_SPEECH_WORKER_URL : '/api/speech';

  // Persistent warm mic + AudioContext + 240ms in-memory pre-roll ring buffer
  // so clicking SAY IT never clips initial consonants (/p/, /m/, /h/) and zero audio is ever stored.
  private warmStream: MediaStream | null = null;
  private warmCtx: AudioContext | null = null;
  private warmSource: MediaStreamAudioSourceNode | null = null;
  private warmProc: ScriptProcessorNode | null = null;
  private warmGain: GainNode | null = null;
  private warmFramesSeen = 0;
  private preRollChunks: Float32Array[] = [];
  private preRollSamples = 0;
  private activeFrameHandler: ((chunk: Float32Array, rms: number) => void) | null = null;
  private warmIdleTimer = 0;
  // S-147: room noise learned while the warm mic is idle between words
  private noiseFloor = new NoiseFloor();

  // S-339: Chrome's own speech engine sends audio to Google. It runs only when a teacher turns it on.
  private chromeBackupOn = false;

  setChromeBackup(on: boolean): void {
    this.chromeBackupOn = on;
  }

  private getSpeechRecCtor(): any {
    if (!this.chromeBackupOn) return null;
    if (typeof window === 'undefined') return null;
    return (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;
  }

  private get canRecord(): boolean {
    if (typeof window === 'undefined') return false;
    return Boolean(
      typeof navigator.mediaDevices?.getUserMedia === 'function' &&
        (window.AudioContext || (window as any).webkitAudioContext)
    );
  }

  setTapOnly(on: boolean): void {
    this.tapOnly = on;
    if (on) {
      this.stop();
      this.releaseMicStream();
      this.azureOnline = false;
    }
  }

  isTapOnly(): boolean {
    return this.tapOnly;
  }

  /** S-153: where the speech worker is (the Rift Seal's read-aloud check posts to its /passage). */
  getSpeechApiBase(): string {
    return this.speechApiBase;
  }

  // S-463: one mic opening at a time. A second caller waits for the first opening and shares its mic.
  private warmOpening: Promise<{ sampleRate: number }> | null = null;

  private ensureWarmPipeline(): Promise<{ sampleRate: number }> {
    if (this.warmOpening) return this.warmOpening;
    const opening: Promise<{ sampleRate: number }> = this.openWarmPipeline().finally(() => {
      if (this.warmOpening === opening) this.warmOpening = null;
    });
    this.warmOpening = opening;
    return opening;
  }

  /**
   * S-463: lends the Forge's mic to a phrase read, so the mic is not closed and opened again between a word and a phrase.
   * Opens the mic first if it is not open. onFrame gets every mic frame until release() is called. lead: the sound just before.
   */
  async lendMic(
    onFrame: (chunk: Float32Array, rms: number) => void
  ): Promise<{ sampleRate: number; lead: Float32Array[]; release: () => void }> {
    const { sampleRate } = await this.ensureWarmPipeline();
    const lead = this.preRollChunks;
    this.preRollChunks = [];
    this.preRollSamples = 0;
    this.busy = true;
    this.activeFrameHandler = onFrame;
    return {
      sampleRate,
      lead,
      release: () => {
        if (this.activeFrameHandler !== onFrame) return;
        this.activeFrameHandler = null;
        this.busy = false;
        this.scheduleMicRelease();
      },
    };
  }

  /** S-463: opens the mic when a phrase card shows, so it is ready before SAY IT is pressed. Does nothing in Tap only mode. */
  prepareMic(): void {
    if (this.tapOnly || this.busy || !this.canRecord) return;
    this.ensureWarmPipeline()
      .then(() => {
        if (!this.busy) this.scheduleMicRelease();
      })
      .catch(() => {});
  }

  private async openWarmPipeline(): Promise<{ sampleRate: number }> {
    if (this.tapOnly) throw new Error('Tap only mode');
    clearTimeout(this.warmIdleTimer);

    const hasLiveStream = Boolean(
      this.warmStream &&
        this.warmStream.getAudioTracks().some((t) => t.readyState === 'live') &&
        this.warmCtx &&
        this.warmCtx.state !== 'closed' &&
        this.warmProc
    );

    if (hasLiveStream && this.warmCtx) {
      if (this.warmCtx.state === 'suspended') {
        await this.warmCtx.resume().catch(() => {});
      }
      return { sampleRate: this.warmCtx.sampleRate };
    }

    this.releaseMicStream();

    // Disable browser WebRTC noiseSuppression and autoGainControl because they gate/attenuate
    // isolated initial plosives (/p/, /t/, /k/) and soft nasals (/m/) on short CVC words.
    // Our encodeWav RMS normalization + Azure's speech acoustic frontend handle gain cleanly.
    // S-342: an unanswered permission bubble must not hold the word. After 10 seconds the open
    // counts as failed, the listen ends as "down", and the student taps. A mic that arrives late is let go.
    const stream = await new Promise<MediaStream>((resolve, reject) => {
      let settled = false;
      let retryTimer = 0;
      const openTimer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        window.clearTimeout(retryTimer);
        const late = new Error('The microphone did not open in time');
        late.name = 'MicOpenTimeout';
        reject(late);
      }, 10000);
      const ask = () => {
        navigator.mediaDevices
          .getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: false,
              autoGainControl: false,
            },
          })
          .then(
            (s) => {
              if (settled) {
                s.getTracks().forEach((t) => t.stop());
                return;
              }
              settled = true;
              window.clearTimeout(openTimer);
              window.clearTimeout(retryTimer);
              resolve(s);
            },
            (err) => {
              if (settled) return;
              settled = true;
              window.clearTimeout(openTimer);
              window.clearTimeout(retryTimer);
              reject(err);
            }
          );
      };
      ask();
      // S-463: a request the browser has not answered in 4 seconds is asked once more. The first mic to arrive is used
      // and a late one is let go. (Mr. Scott, Dec 26: twice the mic did not open in 10 seconds, and opened at once on the next press.)
      retryTimer = window.setTimeout(() => {
        if (!settled) ask();
      }, 4000);
    });
    // S-342: a teacher turned Tap only mode on while the mic was opening. Let the mic go.
    if (this.tapOnly) {
      stream.getTracks().forEach((t) => t.stop());
      throw new Error('Tap only mode');
    }

    const AC = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AC();
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }

    const source = ctx.createMediaStreamSource(stream);
    const proc = ctx.createScriptProcessor(1024, 1, 1);
    const silentGain = ctx.createGain();
    silentGain.gain.value = 0;

    this.warmStream = stream;
    this.warmCtx = ctx;
    this.warmSource = source;
    this.warmProc = proc;
    this.warmGain = silentGain;
    this.warmFramesSeen = 0;
    this.preRollChunks = [];
    this.preRollSamples = 0;

    const maxPreRollSamples = Math.floor(ctx.sampleRate * 0.08); // Tight 80ms pre-roll avoids capturing mouse clicks or trailing SFX

    proc.onaudioprocess = (ev) => {
      const data = ev.inputBuffer.getChannelData(0);
      const copy = new Float32Array(data);
      this.warmFramesSeen++;

      let sumSq = 0;
      for (let i = 0; i < copy.length; i++) sumSq += copy[i] * copy[i];
      const rms = Math.sqrt(sumSq / copy.length);

      if (this.activeFrameHandler) {
        this.activeFrameHandler(copy, rms);
      } else {
        this.noiseFloor.update(rms);
        this.preRollChunks.push(copy);
        this.preRollSamples += copy.length;
        while (this.preRollSamples > maxPreRollSamples && this.preRollChunks.length > 1) {
          const dropped = this.preRollChunks.shift();
          if (dropped) this.preRollSamples -= dropped.length;
        }
      }
    };

    source.connect(proc);
    proc.connect(silentGain);
    silentGain.connect(ctx.destination);

    // Wait briefly until cold-mic AEC ramp-up settles (fixes word #1 clipping on soft /sh/, /p/, /f/)
    await new Promise<void>((resolve) => {
      const startWait = performance.now();
      const check = () => {
        if (this.warmFramesSeen >= 6 || performance.now() - startWait >= 320 || !this.warmCtx) {
          resolve();
          return;
        }
        window.setTimeout(check, 20);
      };
      check();
    });
    // Discard cold ramp-up frames so the first word starts on clean steady mic gain
    this.preRollChunks = [];
    this.preRollSamples = 0;
    this.noiseFloor.reset();

    return { sampleRate: ctx.sampleRate };
  }

  private scheduleMicRelease() {
    clearTimeout(this.warmIdleTimer);
    this.warmIdleTimer = window.setTimeout(() => {
      if (!this.busy) this.releaseMicStream();
    }, 60000);
  }

  releaseMicStream() {
    clearTimeout(this.warmIdleTimer);
    this.activeFrameHandler = null;
    this.preRollChunks = [];
    this.preRollSamples = 0;
    this.warmFramesSeen = 0;
    this.noiseFloor.reset();
    try {
      if (this.warmProc) this.warmProc.disconnect();
      if (this.warmSource) this.warmSource.disconnect();
      if (this.warmGain) this.warmGain.disconnect();
      if (this.warmCtx) this.warmCtx.close().catch(() => {});
    } catch {
      // ignore
    }
    this.warmProc = null;
    this.warmSource = null;
    this.warmGain = null;
    this.warmCtx = null;

    if (this.warmStream) {
      try {
        this.warmStream.getTracks().forEach((t) => t.stop());
      } catch {
        // ignore
      }
      this.warmStream = null;
    }
  }

  async initAzure(): Promise<boolean> {
    if (this.tapOnly) {
      this.azureOnline = false;
      this.azureChecked = true;
      return false;
    }
    if (!this.canRecord) {
      this.azureOnline = false;
      this.azureChecked = true;
      return false;
    }
    const candidates = isStaticHosting()
      ? [DIRECT_SPEECH_WORKER_URL]
      : ['/api/speech', DIRECT_SPEECH_WORKER_URL];

    for (const base of candidates) {
      try {
        const res = await fetch(`${base}/health`, {
          cache: 'no-store',
          signal: AbortSignal.timeout(4000),
        });
        const data = await res.json().catch(() => ({ ok: false }));
        if (res.ok && data.ok) {
          this.speechApiBase = base;
          this.azureOnline = true;
          this.azureRegion = data.region || '';
          this.azureChecked = true;
          return true;
        }
      } catch {
        // try next endpoint
      }
    }
    this.azureOnline = false;
    this.azureChecked = true;
    return false;
  }

  engine(): SpeechEngineMode {
    if (this.tapOnly) return 'off';
    if (this.micBlockedReason) return 'off';
    if (this.azureOnline && this.canRecord && performance.now() >= this.azureCooldownUntil) {
      return 'azure';
    }
    if (this.getSpeechRecCtor()) return 'chrome';
    return 'off';
  }

  usable(): boolean {
    return this.engine() !== 'off';
  }

  canCheck(word: WordEntry, allowSpokenRunes = true): boolean {
    if (!word || word.noSpeak) return false;
    const eng = this.engine();
    if (eng === 'azure') {
      return word.kind !== 'rune' || allowSpokenRunes;
    }
    if (eng === 'chrome') {
      return word.kind !== 'rune' && !/[ie][mn]/.test(word.w);
    }
    return false;
  }

  // Allow fast readers to click LISTENING again to immediately score what they just said
  submitNow() {
    if (this.activeSubmitNow) {
      this.activeSubmitNow();
    }
  }

  stop() {
    this.activeSubmitNow = null;
    if (this.activeCancel) {
      const fn = this.activeCancel;
      this.activeCancel = null;
      fn();
    }
    this.busy = false;
  }

  getVoiceProfile(pattern: string): PatternVoiceProfile | null {
    return getVoiceProfile(pattern);
  }

  removeVoiceProfile(pattern: string): void {
    removeVoiceProfile(pattern);
  }

  getAllVoiceProfiles(): PatternVoiceProfile[] {
    return getAllVoiceProfiles();
  }

  saveSpeechAccommodation(
    pattern: string,
    sample: ListenResult,
    customNote?: string
  ): PatternVoiceProfile {
    return saveSpeechAccommodation(pattern, sample, customNote);
  }

  getWordVoiceOverride(word: string): WordVoiceOverride | null {
    return getWordVoiceOverride(word);
  }

  saveWordVoiceOverride(
    word: string,
    heardText: string,
    heardIpa?: string
  ): WordVoiceOverride | null {
    return saveWordVoiceOverride(word, heardText, heardIpa);
  }

  removeWordVoiceOverride(word: string): void {
    removeWordVoiceOverride(word);
  }

  getAllWordVoiceOverrides(): WordVoiceOverride[] {
    return getAllWordVoiceOverrides();
  }

  clearAllWordVoiceOverrides(): void {
    clearAllWordVoiceOverrides();
  }

  getSpanishL1Mode(): boolean {
    return getSpanishL1Mode();
  }

  setSpanishL1Mode(enabled: boolean): void {
    setSpanishL1Mode(enabled);
  }

  calibratePattern(
    pattern: string,
    targetWord: string,
    contrastWord: string,
    targetRes: ListenResult,
    contrastRes: ListenResult,
    label?: string
  ): CalibrationOutcome {
    return calibratePatternFromSamples(pattern, targetWord, contrastWord, targetRes, contrastRes, label);
  }

  getPatternGrace(pattern: string): boolean {
    return getPatternGrace(pattern);
  }

  setPatternGrace(pattern: string, enabled: boolean): void {
    setPatternGrace(pattern, enabled);
  }

  getAllPatternGrace(): string[] {
    return getAllPatternGrace();
  }

  clearAllPatternGrace(): void {
    clearAllPatternGrace();
  }

  listen(
    word: Pick<WordEntry, 'w' | 'sayAlso' | 'kind' | 'azureRef' | 'pattern' | 'vowelSound'> & Partial<Pick<WordEntry, 'options'>>,
    options?: ListenOptions
  ): Promise<ListenResult> {
    this.stop();
    const eng = this.engine();
    if (eng === 'off') {
      return Promise.resolve({
        outcome: 'down',
        engine: 'off',
        heard: '',
        note: 'Microphone unavailable',
        reason: this.micBlockedReason || 'This browser cannot use speak mode. Tap mode still works for everything.',
      });
    }

    if (eng === 'azure') {
      return this.listenAzureWithBackup(word, options);
    }
    return this.listenChromeOnly(word, options);
  }

  private listenChromeOnly(
    word: Pick<WordEntry, 'w' | 'sayAlso'>,
    options?: ListenOptions
  ): Promise<ListenResult> {
    return new Promise((resolve) => {
      const Rec = this.getSpeechRecCtor();
      if (!Rec) {
        resolve({ outcome: 'down', engine: 'off', heard: '', note: 'No speech recognizer' });
        return;
      }
      this.busy = true;
      const rec = new Rec();
      rec.lang = 'en-US';
      rec.interimResults = true;
      rec.continuous = true;
      rec.maxAlternatives = 5;

      const heard: string[] = [];
      let done = false;
      let settleTimer = 0;
      const maxTimer = window.setTimeout(() => finish('timeout'), SPEECH_SCORE_CONFIG.maxListenMs);

      const finish = (why: string, matched = false) => {
        if (done) return;
        done = true;
        clearTimeout(maxTimer);
        clearTimeout(settleTimer);
        this.busy = false;
        this.activeCancel = null;
        this.activeSubmitNow = null;
        options?.onLevel?.(0);
        try {
          rec.abort();
        } catch {
          // ignore
        }
        if (matched) {
          resolve({ outcome: 'match', engine: 'chrome', heard: heard.join(', '), note: 'matched in Chrome' });
        } else if (why === 'not-allowed' || why === 'service-not-allowed') {
          this.micBlockedReason = 'The microphone is blocked here. Tap mode still works for everything.';
          resolve({ outcome: 'down', engine: 'chrome', heard: '', note: why, reason: this.micBlockedReason });
        } else if (!heard.length) {
          resolve({ outcome: 'nothing', engine: 'chrome', heard: '', note: why });
        } else {
          const learnedMatch = matchesWordVoiceOverride(word.w, heard);
          if (learnedMatch) {
            resolve({
              outcome: 'match',
              engine: 'chrome',
              heard: heard.join(', '),
              note: `matched saved "${learnedMatch}" [word voice fit]`,
              diagnostic: { kind: 'pass', usedProfile: true },
            });
          } else {
            resolve({ outcome: 'miss', engine: 'chrome', heard: heard.join(', '), note: 'heard different word' });
          }
        }
      };

      this.activeCancel = () => finish('cancelled');
      this.activeSubmitNow = () => finish('manual-submit');

      rec.onstart = () => options?.onReady?.();
      rec.onresult = (ev: any) => {
        options?.onLevel?.(0.6);
        let isFinal = false;
        for (let i = ev.resultIndex || 0; i < ev.results.length; i++) {
          const r = ev.results[i];
          if (r.isFinal) isFinal = true;
          for (let k = 0; k < r.length; k++) {
            const tx = (r[k].transcript || '').trim();
            if (tx && !heard.includes(tx)) heard.push(tx);
          }
        }
        if (
          matchesChromeTranscript(word.w, heard, word.sayAlso) ||
          matchesWordVoiceOverride(word.w, heard) ||
          (getSpanishL1Mode() && matchesSpanishSBlendEpenthesis(word.w, heard))
        ) {
          finish('matched', true);
          return;
        }
        if (isFinal) {
          clearTimeout(settleTimer);
          settleTimer = window.setTimeout(() => finish('settled'), 650);
        }
      };
      rec.onerror = (ev: any) => finish(ev?.error || 'error');
      rec.onend = () => finish('ended');

      try {
        rec.start();
      } catch {
        finish('start-error');
      }
    });
  }

  private listenAzureWithBackup(
    word: Pick<WordEntry, 'w' | 'sayAlso' | 'kind' | 'azureRef' | 'pattern' | 'vowelSound'> & Partial<Pick<WordEntry, 'options'>>,
    options?: ListenOptions
  ): Promise<ListenResult> {
    return new Promise((resolve) => {
      this.busy = true;
      let done = false;
      const chunks: Float32Array[] = [];
      let speechStarted = false;
      let lastLoudAt = 0;
      let maxTimer = 0;

      // Voice activity detector: require sustained speech frames and ignore the initial click transient
      // S-147: twice the room noise, never below 0.013 (the old fixed line) or above 0.04
      const voiceThreshold = this.noiseFloor.voiceThreshold();
      let peakRmsSeen = 0;
      let consecutiveVoiceFrames = 0;
      let speechStartedAt = 0;

      // Parallel Chrome backup (for real words only; runes go exclusively to Azure phoneme scoring)
      const Rec = this.getSpeechRecCtor();
      let rec: any = null;
      const chromeHeard: string[] = [];
      let chromeMatched = false;

      const stopMicCapture = (abortChrome: boolean) => {
        clearTimeout(maxTimer);
        this.activeSubmitNow = null;
        this.activeFrameHandler = null;
        options?.onLevel?.(0);
        try {
          if (rec) {
            if (abortChrome) rec.abort();
            else rec.stop();
          }
        } catch {
          // ignore
        }
        this.scheduleMicRelease();
      };

      const finish = (result: ListenResult) => {
        if (done) return;
        done = true;
        this.busy = false;
        this.activeCancel = null;
        stopMicCapture(true);
        resolve(result);
      };

      this.activeCancel = () => {
        finish({ outcome: 'nothing', engine: 'azure', heard: '', note: 'cancelled' });
      };

      const submitRecording = async (sampleRate: number) => {
        if (done) return;
        // Stop mic capture and let Chrome flush its final transcript while Azure runs in parallel
        stopMicCapture(false);
        const raw16k = to16k(chunks, sampleRate);
        if (raw16k.length < 1600 || peakRmsSeen < 0.005) {
          if (chromeMatched && word.kind !== 'rune') {
            finish({ outcome: 'match', engine: 'chrome', heard: chromeHeard.join(', '), note: 'Chrome backup' });
            return;
          }
          finish({
            outcome: 'nothing',
            engine: 'azure',
            heard: chromeHeard.join(', '),
            note: 'too quiet',
            diagnostic: { kind: 'quiet' },
          });
          return;
        }

        const trimmed = trimSilence(raw16k, 16000, 0.009);
        const clipToSend = trimmed.length >= 2400 ? trimmed : raw16k;
        const wav = encodeWav(clipToSend, 16000);
        const azureRefWord = (word.azureRef || word.w).toLowerCase();

        try {
          const isDirectWorker = this.speechApiBase.startsWith('http');
          const res = await fetch(`${this.speechApiBase}/check?ref=${encodeURIComponent(azureRefWord)}`, {
            method: 'POST',
            headers: {
              'Content-Type': isDirectWorker
                ? 'audio/wav; codecs=audio/pcm; samplerate=16000'
                : 'application/octet-stream',
            },
            body: wav,
            signal: AbortSignal.timeout(SPEECH_SCORE_CONFIG.checkTimeoutMs),
          });
          if (done) return;
          if (!res.ok) {
            if (res.status === 429) {
              this.azureCooldownUntil = performance.now() + 60000;
            } else if (res.status >= 500) {
              this.azureFailures++;
              if (this.azureFailures >= 3) {
                this.azureCooldownUntil = performance.now() + 30000;
                this.azureFailures = 0;
              }
            }
            if (chromeMatched && word.kind !== 'rune') {
              finish({ outcome: 'match', engine: 'chrome', heard: chromeHeard.join(', '), note: 'Chrome fallback', diagnostic: { kind: 'pass' } });
              return;
            }
            finish({ outcome: 'again', engine: 'azure', heard: chromeHeard.join(', '), note: `worker ${res.status}` });
            return;
          }
          const json = await res.json();
          const scored = scoreAzureWord(json, word.w, word.kind === 'rune', {
            pattern: word.pattern,
            vowelSound: word.vowelSound,
          });
          const heardText = json.heard || chromeHeard.join(', ');
          // S-406: the word passed with one doubtful sound (Forge only). The partner is empty, so the Sound check shows the
          // word's own three choices.
          const doubtCheck: TapCheck | null =
            scored.outcome === 'match' && scored.diagnostic.doubt && Array.isArray(options?.taughtPatterns)
              ? { target: word.w, partner: '', reason: 'unsure', expected: scored.diagnostic.doubt.expected, heard: scored.diagnostic.doubt.heard }
              : null;
          const learnedWordMatch = matchesWordVoiceOverride(
            word.w,
            [json.heard || '', ...chromeHeard],
            scored.diagnostic?.observed?.heardIpa,
            scored.diagnostic?.kind
          );
          const spanishSBlendMatch = getSpanishL1Mode()
            ? matchesSpanishSBlendEpenthesis(word.w, [json.heard || '', ...chromeHeard])
            : null;
          // S-130: the Spanish voice fit decided this pass (the same reply misses with the fit off).
          const spanishFitDecided =
            scored.outcome === 'match' &&
            getSpanishL1Mode() &&
            scoreAzureWord(json, word.w, word.kind === 'rune', { pattern: word.pattern, spanishL1: false, vowelSound: word.vowelSound }).outcome !==
              'match';
          // S-128: tap check (Spanish voice fit on, Forge only).
          // S-415: inspection read as "inspect": the base was clear and the ending was not heard, so it is a Sound check.
          const part = isPartPattern(word.pattern) ? partOf(word.w) : null;
          const partMissed = Boolean(part) && scored.outcome === 'miss' && scored.diagnostic.kind === 'ending';
          const partConfirmed = partMissed && chromeMatched && word.kind !== 'rune';
          // S-447: import read as "port": the base was clear and the prefix was not heard, so it is a Sound check.
          const latin = isLatinPattern(word.pattern) ? latinOf(word.w) : null;
          const latinMissed = Boolean(latin) && scored.outcome === 'miss' && scored.diagnostic.kind === 'ending';
          const latinConfirmed = latinMissed && chromeMatched && word.kind !== 'rune';
          const latinCheck = latin && latinMissed && !latinConfirmed && Array.isArray(options?.taughtPatterns) ? decideLatinCheck(word.w, latin, chromeHeard) : null;
          // S-465: telescope read as "scope", or biology with the strong beat not moved yet: a Sound check.
          const greek = isGreekPattern(word.pattern) ? greekOf(word.w) : null;
          const greekMissed = Boolean(greek) && scored.outcome === 'miss' && scored.diagnostic.kind === 'ending';
          const greekConfirmed = greekMissed && chromeMatched && word.kind !== 'rune';
          const greekCheck = greek && greekMissed && !greekConfirmed && Array.isArray(options?.taughtPatterns) ? decideGreekCheck(word.w, greek, scored.diagnostic.heard || '', chromeHeard) : null;
          const partCheck = part && partMissed && !partConfirmed && Array.isArray(options?.taughtPatterns) ? decidePartCheck(word.w, part, chromeHeard) : null;
          // S-368: a clear base with no ending heard is a Sound check for everyone, not only with the Spanish voice fit.
          const ending = isEndingPattern(word.pattern) ? endingOf(word.w) : null;
          const endingR = ending && ['er', 'ir', 'ur', 'w_rule', 'are', 'ear'].includes(String(ending.basePattern)) ? ending : null; // S-381: careful, nearly
          const prefixed = isPrefixPattern(word.pattern) ? prefixOf(word.w) : null; // S-404: a prefix left off is a Sound check for everyone
          const endingMissed = scored.outcome === 'miss' && scored.diagnostic.kind === 'ending' && Boolean(ending || prefixed);
          const endingConfirmed = endingMissed && chromeMatched && word.kind !== 'rune';
          const endingBase =
            endingMissed && ending && !endingConfirmed && Array.isArray(options?.taughtPatterns)
              ? decideEndingCheck(word.w, ending.base, chromeHeard)
              : null;
          // S-381: faster read as "fastest": the choices are faster and fastest, when fastest is one of the word's own choices.
          const estWord = scored.diagnostic.heard === '-est' ? word.options?.find((o) => o.endsWith('est')) : undefined;
          const prefixCheck =
            endingMissed && prefixed && !endingConfirmed && Array.isArray(options?.taughtPatterns)
              ? decidePrefixCheck(word.w, prefixed, scored.diagnostic.heard || '', chromeHeard, word.options || [])
              : null;
          const endingCheck = endingBase && estWord ? { ...endingBase, partner: estWord, heard: estWord } : endingBase || prefixCheck;
          const tapCheck =
            endingCheck ||
            (Array.isArray(options?.taughtPatterns) && getSpanishL1Mode()
              ? decideTapCheck({
                  target: word.w,
                  isRune: word.kind === 'rune',
                  pattern: endingR ? endingR.basePattern : word.pattern, // S-368: turned is checked like turn
                  // S-246: the word's own ar or or choice, for er, ir and ur words.
                  // S-253: a w-rule word's partner is its first choice (the plain vowel: want, pant).
                  // S-266: an air, are, ear or eer word's partner is the word that shows the other sound (AIR_EAR_PARTNERS).
                  partner: endingR?.base || AIR_EAR_PARTNERS[word.w] || (word.pattern === 'w_rule' ? word.options?.[0] : word.options?.find((o) => /ar|or/.test(o))),
                  taughtPatterns: options?.taughtPatterns,
                  spanishL1: true,
                  fitScore: scored,
                  plainScore:
                    scored.outcome === 'match'
                      ? scoreAzureWord(json, word.w, word.kind === 'rune', { pattern: word.pattern, spanishL1: false, vowelSound: word.vowelSound })
                      : null,
                })
              : null) ||
            doubtCheck || // S-406
            partCheck || // S-415
            latinCheck || // S-447
            greekCheck; // S-465
          if (scored.outcome === 'match' && tapCheck) {
            this.azureFailures = 0;
            finish({
              outcome: 'tapcheck',
              engine: 'azure',
              heard: heardText,
              note: `tap check ${tapCheck.expected}>${tapCheck.heard} (${scored.note})`,
              diagnostic: scored.diagnostic,
              tapCheck,
            });
          } else if (scored.outcome === 'match') {
            this.azureFailures = 0;
            finish({
              outcome: 'match',
              engine: 'azure',
              heard: heardText,
              note: scored.note,
              diagnostic: spanishFitDecided
                ? { ...scored.diagnostic, kind: 'pass', usedSpanishFit: true }
                : scored.diagnostic,
            });
          } else if (learnedWordMatch) {
            this.azureFailures = 0;
            finish({
              outcome: 'match',
              engine: 'azure',
              heard: heardText,
              note: `matched saved "${learnedWordMatch}" [word voice fit] (${scored.note})`,
              diagnostic: { ...scored.diagnostic, kind: 'pass', usedProfile: true },
            });
          } else if (spanishSBlendMatch) {
            this.azureFailures = 0;
            finish({
              outcome: 'match',
              engine: 'azure',
              heard: heardText,
              note: `matched s-blend "${spanishSBlendMatch}" [Spanish L1 fit] (${scored.note})`,
              diagnostic: { ...scored.diagnostic, kind: 'pass', usedProfile: true, usedSpanishFit: true },
            });
          } else if (scored.glitchRedo) {
            finish({
              outcome: 'again',
              engine: 'azure',
              heard: heardText,
              note: `azure glitch (${scored.note})`,
            });
          } else if (scored.outcome === 'nothing') {
            if (chromeMatched && word.kind !== 'rune') {
              finish({ outcome: 'match', engine: 'chrome', heard: chromeHeard.join(', '), note: 'Chrome backup', diagnostic: { kind: 'pass' } });
              return;
            }
            finish({
              outcome: 'nothing',
              engine: 'azure',
              heard: heardText,
              note: scored.note,
              diagnostic: scored.diagnostic,
            });
          } else if (
            chromeMatched &&
            word.kind !== 'rune' &&
            (scored.alignmentDrop || scored.nasalSchwa || endingConfirmed || partConfirmed || latinConfirmed || greekConfirmed)
          ) {
            this.azureFailures = 0;
            finish({
              outcome: 'match',
              engine: 'azure',
              heard: heardText,
              note: `confirmed (${scored.note})`,
              diagnostic: { kind: 'pass' },
            });
          } else if (
            scored.alignmentDrop &&
            matchesChromeTranscript(
              word.w,
              [json.heard || ''],
              [...(word.sayAlso || []), ...(word.azureRef ? [word.azureRef] : [])]
            )
          ) {
            // Azure recognized the word but its phoneme aligner collapsed (e.g., word 0/12, cons 0/0).
            // Never penalize the reader's streak or payout for an aligner glitch; offer a clean retry.
            finish({
              outcome: 'again',
              engine: 'azure',
              heard: heardText,
              note: `aligner glitch (${scored.note})`,
            });
          } else if (tapCheck) {
            this.azureFailures = 0;
            finish({
              outcome: 'tapcheck',
              engine: 'azure',
              heard: heardText,
              note: `tap check ${tapCheck.expected}>${tapCheck.heard} (${scored.note})`,
              diagnostic: scored.diagnostic,
              tapCheck,
            });
          } else {
            finish({
              outcome: 'miss',
              engine: 'azure',
              heard: heardText,
              note: scored.note,
              diagnostic: scored.diagnostic,
            });
          }
        } catch {
          // S-345: a request that fails or times out (Wi-Fi drop, scorer down) counts like a server error.
          // Two in a row rest the scorer for 30 seconds, so the next words do not each wait on it.
          this.azureFailures++;
          if (this.azureFailures >= 2) {
            this.azureCooldownUntil = performance.now() + 30000;
            this.azureFailures = 0;
          }
          if (chromeMatched && word.kind !== 'rune') {
            finish({ outcome: 'match', engine: 'chrome', heard: chromeHeard.join(', '), note: 'Chrome timeout backup' });
            return;
          }
          finish({ outcome: 'again', engine: 'azure', heard: chromeHeard.join(', '), note: 'network timeout' });
        }
      };

      this.ensureWarmPipeline()
        .then(({ sampleRate }) => {
          if (done) return;

          // Prepend rolling 240ms pre-roll so starting to speak right on click never clips /p/ or /m/
          if (this.preRollChunks.length > 0) {
            for (const c of this.preRollChunks) {
              chunks.push(c);
            }
            this.preRollChunks = [];
            this.preRollSamples = 0;
          }

          if (Rec && word.kind !== 'rune') {
            try {
              rec = new Rec();
              rec.lang = 'en-US';
              rec.interimResults = true;
              rec.continuous = true;
              rec.maxAlternatives = 4;
              rec.onresult = (ev: any) => {
                for (let i = ev.resultIndex || 0; i < ev.results.length; i++) {
                  for (let k = 0; k < ev.results[i].length; k++) {
                    const tx = (ev.results[i][k].transcript || '').trim();
                    if (tx && !chromeHeard.includes(tx)) chromeHeard.push(tx);
                  }
                }
                if (matchesChromeTranscript(word.w, chromeHeard, word.sayAlso)) {
                  chromeMatched = true;
                }
              };
              rec.start();
            } catch {
              rec = null;
            }
          }

          const startedAt = performance.now();
          let submitted = false;

          const triggerSubmit = () => {
            if (!submitted && !done) {
              submitted = true;
              submitRecording(sampleRate);
            }
          };
          this.activeSubmitNow = triggerSubmit;

          this.activeFrameHandler = (chunk, rms) => {
            if (done || submitted) return;
            chunks.push(chunk);

            if (rms > peakRmsSeen) peakRmsSeen = rms;

            const now = performance.now();
            const elapsed = now - startedAt;

            // Live input meter normalized nicely for visual feedback
            options?.onLevel?.(Math.min(1, rms * 16));

            // Ignore the first 90ms after clicking SAY IT so mouse-click transients cannot arm end-of-speech early
            if (elapsed >= 90) {
              if (rms >= voiceThreshold) {
                consecutiveVoiceFrames++;
                lastLoudAt = now;
                if (!speechStarted && consecutiveVoiceFrames >= 3) {
                  speechStarted = true;
                  speechStartedAt = now;
                }
              } else {
                consecutiveVoiceFrames = 0;
              }
            }

            if (
              speechStarted &&
              now - speechStartedAt >= 200 &&
              now - lastLoudAt >= SPEECH_SCORE_CONFIG.endSilenceMs &&
              elapsed >= 650
            ) {
              triggerSubmit();
            }
          };

          options?.onReady?.();

          maxTimer = window.setTimeout(triggerSubmit, SPEECH_SCORE_CONFIG.maxListenMs);
        })
        .catch((err) => {
          const name = err?.name || 'Error';
          if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'NotFoundError') {
            this.micBlockedReason =
              'The microphone is blocked or not connected. Tap mode still works for everything.';
          }
          finish({
            outcome: 'down',
            engine: 'off',
            heard: '',
            note: name,
            reason:
              this.micBlockedReason ||
              'The microphone did not turn on. Tap mode still works for everything.',
          });
        });
    });
  }
}

export const speech = new SpeechVerifier();

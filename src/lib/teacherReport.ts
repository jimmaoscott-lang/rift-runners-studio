// S-217 (Claude, Dec 13, 2026): the teacher report. Copy this file exactly into src/lib/teacherReport.ts.
// Plan: docs/TEACHER-REPORT.md in the director's repo (jimmaoscott-lang/rift-runners).
//
// What it does:
//  - The student code (such as RR-7K4M): checked, saved on this device, never a name.
//  - One small record at the end of every level, every Rift Seal read and every Rift Scan.
//  - A queue on the device. Records wait there when the device is offline and go out later.
//  - The sender: posts waiting records to the teacher's Google Sheet script (an Apps Script web app).
//  - "Copy my report": the same records as text, for when the Sheet cannot be reached.
//
// Privacy rules (hard rules; do not change without Claude):
//  - A record holds the student code, a random device tag, dates, counts, and words from the game's own word
//    lists. Never a name, nickname, typed text, audio, or what the speech checker heard.
//  - Nothing is sent without a student code. A device with no code keeps no records.
//  - The record format version is REPORT_FORMAT. The Sheet script reads it. Change both together.
import type { LevelId, PatternKey } from '../data/level1';

export const REPORT_FORMAT = 1;

// ---------- teachers ----------

/**
 * Each teacher has a two-letter tag (the start of every code) and the address of their Sheet script.
 * Mr. Scott's tag is RR. An empty address means records wait on the device until one is set
 * (a later prompt fills it in, or a teacher sets a test address in Teacher settings).
 */
export const TEACHERS: Record<string, { address: string }> = {
  RR: { address: 'https://script.google.com/macros/s/AKfycbz-6jxW7hroMZRFMZGjFjvOFujPArOnvjd-UWV_DE1EwrAf7WW_ohhXwepj4P9AiYBe/exec' },
};

// ---------- the student code ----------

/** 26 characters: no vowels (so no words can form) and no look-alikes (no 0, 1, L, S or Y). */
export const CODE_CHARS = '23456789BCDFGHJKMNPQRTVWXZ';
const WEIGHTS = [1, 3, 5, 7, 9, 11]; // odd and never 13: every single wrong character is caught

function checkChar(tagAndBody: string): string {
  let sum = 0;
  for (let i = 0; i < tagAndBody.length; i++) {
    const c = tagAndBody[i];
    const n = /[A-Z]/.test(c) && i < 2 ? c.charCodeAt(0) - 65 : CODE_CHARS.indexOf(c);
    sum += WEIGHTS[i] * Math.max(0, n);
  }
  return CODE_CHARS[sum % CODE_CHARS.length];
}

/** Makes a new code for a teacher tag (used by tests; the Sheet script makes the real codes). */
export function makeStudentCode(tag: string, rand: () => number = Math.random): string {
  let body = '';
  for (let i = 0; i < 3; i++) body += CODE_CHARS[Math.floor(rand() * CODE_CHARS.length) % CODE_CHARS.length];
  return `${tag}-${body}${checkChar(tag + body)}`;
}

/**
 * Cleans what the student typed: capitals, no spaces, the dash put back.
 * Returns the code when it is a real code for a known teacher, otherwise null.
 */
export function normalizeStudentCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const s = raw.toUpperCase().replace(/[\s\-_.]/g, '');
  if (!/^[A-Z]{2}[0-9A-Z]{4}$/.test(s)) return null;
  const tag = s.slice(0, 2);
  const body = s.slice(2, 5);
  const check = s[5];
  if (!TEACHERS[tag]) return null;
  for (const c of body + check) if (!CODE_CHARS.includes(c)) return null;
  if (checkChar(tag + body) !== check) return null;
  return `${tag}-${body}${check}`;
}

// ---------- the device store ----------

const STORE_KEY = 'rift_runners_report_v1';
const QUEUE_MAX = 300;
const SENT_LOG_MAX = 30;
const MISS_MAX = 40;
const STILL_MISSED_MAX = 400; // S-574

export interface ReportStore {
  code: string | null;
  /** The first-launch code question was answered on this device (a code, or "I don't have a code"). */
  asked: boolean;
  /** Random tag for this device (6 characters). Lets the teacher see "started over on a new device". */
  dev: string;
  /** Counts every record made on this device, for record ids. */
  seq: number;
  /** Records not yet confirmed by the Sheet, oldest first. */
  queue: ReportRecord[];
  /** The last records the Sheet confirmed (for the teacher panel). */
  sent: Array<{ id: string; kind: RecordKind; level?: string; at: string }>;
  /** Rift Scans made on this device. */
  scans: number;
  /** Teacher setting for testing: a Sheet script address that replaces the teacher's address on this device. */
  testAddress: string;
  lastTry: number;
  lastOk: number;
  lastError: string;
  failStreak: number;
  /** S-225: a teacher paused sending on this device. Records keep waiting; nothing is posted until Resume. */
  paused: boolean;
  /** S-574: the battle being played, from its first word until it ends. Still here at the next start = it was left. */
  open: { level: string; diff: string } | null;
  /** S-574: battles left since the last record. */
  left: LeftBattles[];
  /** S-574: words missed and not yet read right in a later battle: word to the start time of the battle of the miss. */
  stillMissed: Record<string, number>;
}

function randomTag(n: number): string {
  let s = '';
  for (let i = 0; i < n; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return s;
}

function emptyStore(): ReportStore {
  return {
    code: null,
    asked: false,
    dev: randomTag(6),
    seq: 0,
    queue: [],
    sent: [],
    scans: 0,
    testAddress: '',
    lastTry: 0,
    lastOk: 0,
    lastError: '',
    failStreak: 0,
    paused: false,
    open: null,
    left: [],
    stillMissed: {},
  };
}

/** S-574: these three belong to one student, so a changed or removed code clears them. */
function clearStudentNotes(s: ReportStore): void {
  s.open = null;
  s.left = [];
  s.stillMissed = {};
}

function readOpen(v: any): ReportStore['open'] {
  return v && typeof v.level === 'string' && typeof v.diff === 'string' ? { level: v.level.slice(0, 12), diff: v.diff.slice(0, 10) } : null;
}
function readLeft(v: any): LeftBattles[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((x) => x && typeof x.level === 'string' && typeof x.diff === 'string' && Number.isFinite(x.n) && x.n > 0)
    .slice(0, 60)
    .map((x) => ({ level: x.level.slice(0, 12), diff: x.diff.slice(0, 10), n: Math.floor(x.n) }));
}
function readStillMissed(v: any): Record<string, number> {
  const out: Record<string, number> = {};
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  for (const [w, t] of Object.entries(v).slice(-STILL_MISSED_MAX)) if (typeof t === 'number' && Number.isFinite(t)) out[w.slice(0, 30)] = t;
  return out;
}

/** S-574: a battle was still open: it stopped before the end. Counts it once. */
function countLeftBattle(s: ReportStore): void {
  const o = s.open;
  if (!o) return;
  s.open = null;
  const row = s.left.find((x) => x.level === o.level && x.diff === o.diff);
  if (row) row.n += 1;
  else if (s.left.length < 60) s.left.push({ ...o, n: 1 });
}

/** S-574: the biggest counts first, for the record. */
function topCounts(m: Partial<Record<string, number>> | undefined, max: number): Array<[string, number]> {
  return Object.entries(m || {})
    .filter((e): e is [string, number] => typeof e[1] === 'number' && Number.isFinite(e[1]) && e[1] > 0)
    .map(([k, v]): [string, number] => [String(k).slice(0, 20), Math.round(v)])
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .slice(0, max);
}

function isRecord(v: unknown): v is ReportRecord {
  const r = v as ReportRecord;
  return Boolean(r && typeof r === 'object' && typeof r.id === 'string' && typeof r.kind === 'string' && typeof r.code === 'string');
}

export function loadReportStore(): ReportStore {
  const base = emptyStore();
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) {
      saveReportStore(base);
      return base;
    }
    const p = JSON.parse(raw);
    if (!p || typeof p !== 'object') return base;
    const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : d);
    return {
      code: normalizeStudentCode(p.code),
      asked: p.asked === true || Boolean(normalizeStudentCode(p.code)),
      dev: typeof p.dev === 'string' && /^[0-9A-Z]{6}$/.test(p.dev) ? p.dev : base.dev,
      seq: num(p.seq),
      queue: Array.isArray(p.queue) ? p.queue.filter(isRecord).slice(-QUEUE_MAX) : [],
      sent: Array.isArray(p.sent) ? p.sent.filter((x: any) => x && typeof x.id === 'string').slice(-SENT_LOG_MAX) : [],
      scans: num(p.scans),
      testAddress: cleanAddress(p.testAddress),
      lastTry: num(p.lastTry),
      lastOk: num(p.lastOk),
      lastError: typeof p.lastError === 'string' ? p.lastError.slice(0, 120) : '',
      failStreak: num(p.failStreak),
      paused: p.paused === true,
      open: readOpen(p.open),
      left: readLeft(p.left),
      stillMissed: readStillMissed(p.stillMissed),
    };
  } catch {
    return base;
  }
}

export function saveReportStore(s: ReportStore): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(s));
  } catch {
    // storage full or blocked: the game keeps playing
  }
}

export function getStudentCode(): string | null {
  return loadReportStore().code;
}

/** True once the first-launch code question was answered on this device. */
export function codeQuestionAnswered(): boolean {
  return loadReportStore().asked;
}

/** "I don't have a code": the question does not come back on this device. Nothing is kept or sent. */
export function skipCodeQuestion(): void {
  const s = loadReportStore();
  s.asked = true;
  saveReportStore(s);
}

/**
 * Saves the student code. Returns the cleaned code, or null when it is not a real code (nothing saved).
 * Pass null to remove the code from this device (teacher tool); waiting records stay and still send.
 */
export function setStudentCode(raw: string | null): string | null {
  const s = loadReportStore();
  if (raw === null) {
    s.code = null;
    clearStudentNotes(s);
    saveReportStore(s);
    return null;
  }
  const code = normalizeStudentCode(raw);
  if (!code) return null;
  if (s.code !== code) clearStudentNotes(s);
  s.code = code;
  s.asked = true;
  saveReportStore(s);
  return code;
}

/** Only Google Apps Script web app addresses are accepted. */
export function cleanAddress(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const a = raw.trim();
  return /^https:\/\/script\.google\.com\/(a\/macros\/[A-Za-z0-9.\-]+\/|macros\/)s\/[A-Za-z0-9_\-]{20,}\/exec$/.test(a) ? a : '';
}

/** Teacher setting: a test address for this device, or '' to go back to the teacher's own address. Returns what was saved. */
export function setTestAddress(raw: string): string {
  const s = loadReportStore();
  s.testAddress = cleanAddress(raw);
  saveReportStore(s);
  return s.testAddress;
}

/** Where this device sends (the test address wins), or '' when there is nowhere to send yet. */
export function sendAddressFor(store: ReportStore, code: string | null): string {
  if (store.testAddress) return store.testAddress;
  if (!code) return '';
  return TEACHERS[code.slice(0, 2)]?.address || '';
}

// ---------- the record format (version 1) ----------

export type RecordKind = 'level' | 'scan' | 'fit';
export type CheckerId = 'azure' | 'chrome' | 'tap';

/** One missed word: the word from our lists, its pattern, and how the student answered. */
export interface MissedWord {
  /** The word (from the game's own word lists). */
  w: string;
  /** Its pattern key (a, sh, a_e, ee...). */
  p: string;
  /** true for a made-up word (rune). */
  made: boolean;
  /** How it was read: 'said' (mic) or 'tap'. */
  how: 'said' | 'tap';
  /** Wrong choices tapped first, in order (tap choices are words from our lists). */
  picks: string[];
  /** true when the student tapped to hear the word before answering. */
  heard: boolean;
}

export interface RecordBase {
  v: number;
  id: string;
  code: string;
  dev: string;
  kind: RecordKind;
  /** When the record was made: ISO time from the device clock, and the device's minutes from UTC. */
  at: string;
  tz: number;
}

export interface SealPart {
  passage: string;
  length: string;
  mode: 'aloud' | 'tap';
  /** Aloud: words right and words in the passage. Tap: 1 or 0 of 1 (the hidden word check). */
  right: number;
  total: number;
  /** Words correct per minute; null on the tap path. */
  wcpm: number | null;
  /**
   * S-265: the numbers above are the battle's first read (its cold read; a first read aloud wins over a tap read).
   * reads: Seal reads in this battle. bestWcpm: the best words a minute of any read aloud in this battle (re-reads are
   * practice). missed: words missed in the first read aloud (first 30). cold: true when this was the student's first
   * read of this passage on this device.
   */
  reads?: number;
  bestWcpm?: number | null;
  missed?: string[];
  cold?: boolean;
}

/**
 * S-302 (Mr. Scott, Dec 19): scout report bonus cards in one battle (W6-L2 on). cards: bonus cards answered; hidden:
 * answered with the report hidden; hiddenRight: of those, right on the first pick. A student near 1 in 3 is guessing.
 */
export interface ScoutPart {
  cards: number;
  hidden: number;
  hiddenRight: number;
}

/** S-574: battles of one level that stopped before the end (quit, restarted, or the tab was closed) after at least one word. */
export interface LeftBattles {
  level: string;
  diff: string;
  n: number;
}

export interface LevelRecord extends RecordBase {
  kind: 'level';
  level: string;
  diff: string;
  win: boolean;
  stars: number;
  waves: number;
  anchor: number;
  /** Minutes from battle start to battle end (pauses included), one decimal. */
  minutes: number;
  words: number;
  firstTry: number;
  madeUp: number;
  madeUpFirstTry: number;
  /** Words where the student tapped to hear the word first. */
  heard: number;
  /** Each pattern read this battle: [right on the first try, words]. */
  patterns: Record<string, [number, number]>;
  /** Words not right on the first try, first 40. */
  missed: MissedWord[];
  /** Which checker scored each word: azure (the speech worker), chrome (Chrome's own), tap (no mic). */
  checker: Record<CheckerId, number>;
  /** Supports on during the battle (teacher names) and support use counts. */
  supports: string[];
  use: {
    slowBlend: number;
    meanings: number;
    voiceFit: number;
    spanishFit: number;
    soundChecks: number;
    soundChecksRight: number;
  };
  seal: SealPart | null;
  /** S-302: scout report bonus counts; null on levels without the bonus (before W6-L2) or when no card was answered. */
  scout?: ScoutPart | null;
  /** S-574: unfinished battles since the last record, any level. Absent when there were none. */
  left?: LeftBattles[];
  /** S-574: creatures that reached the Anchor, most first (up to 5): [creature, how many]. */
  past?: Array<[string, number]>;
  /** S-574: towers standing at the end, most first (up to 12): [tower, how many]. */
  towers?: Array<[string, number]>;
  /** S-574: words missed in an earlier battle and read right on the first try in this one. */
  fixed?: string[];
  /** S-574: Battle Orders answered, and right on the first pick. Absent when none came up. */
  orders?: { n: number; first: number };
}

export interface ScanGroupResult {
  /** Group id from the Rift Scan word list (such as 'short-a-i'). */
  g: string;
  real: [number, number];
  made: [number, number];
}

export interface ScanPassageResult {
  passage: string;
  mode: 'aloud' | 'tap';
  right: number;
  total: number;
  wcpm: number | null;
  /** The two questions: their type and right on the first try. */
  questions: Array<{ type: 'detail' | 'inference'; right: boolean }>;
}

/** S-261: one part of a baseline read in three parts (after W1-L1, W1-L2 and W1-L3). */
export interface ScanPiece {
  part: number;
  /** The level whose win opened this part. */
  after: string;
  /** Battles played (wins and losses) before this part, or null if the game did not say. */
  battles: number | null;
  /** Levels won before this part. */
  levelsWon: number;
  /** The day the part was read (device date, YYYY-MM-DD). */
  day: string;
  minutes: number;
  /** Words answered in this part. */
  words: number;
  /** The story read in this part, or ''. */
  passage: string;
}

export interface ScanRecord extends RecordBase {
  kind: 'scan';
  /** 1 for this device's first scan. The Sheet decides the true baseline by date across devices. */
  scanNo: number;
  /** Why it ran: 'start', 'after:<boss level id>' or 'teacher'. */
  reason: string;
  minutes: number;
  groups: ScanGroupResult[];
  /** The group where the word check stopped early (two weak groups in a row), or ''. */
  stoppedAfter: string;
  missed: MissedWord[];
  passages: ScanPassageResult[];
  /** The middle words-correct-per-minute of the passages read aloud (null when none were read aloud). */
  wcpmMiddle: number | null;
  checker: Record<CheckerId, number>;
  /** S-261: present when the baseline was read in parts. */
  pieces?: ScanPiece[];
}

/** S-603: a voice fit was saved or removed. The teacher's Sheet shows it by name and can turn it off. */
export interface FitRecord extends RecordBase {
  kind: 'fit';
  /** The fit, such as 'θ>t' or 'ease>sh' (src/lib/voiceFits.ts). */
  fit: string;
  /** In plain words: "t for th (thin)". */
  label: string;
  /** The game word it was saved on. */
  word: string;
  act: 'save' | 'remove';
  by: 'student' | 'teacher';
}

export type ReportRecord = LevelRecord | ScanRecord | FitRecord;

function newBase(store: ReportStore, kind: RecordKind, now: Date): RecordBase {
  store.seq += 1;
  return {
    v: REPORT_FORMAT,
    id: `${store.dev}-${store.seq}-${randomTag(3)}`,
    code: store.code || '',
    dev: store.dev,
    kind,
    at: now.toISOString(),
    tz: -now.getTimezoneOffset(),
  };
}

/** The middle value: of three the middle one, of two the lower one, of one that one. */
export function middleScore(values: number[]): number | null {
  const v = values.filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
  if (v.length === 0) return null;
  if (v.length === 2) return v[0];
  return v[Math.floor((v.length - 1) / 2)];
}

// ---------- the battle log (filled while a level is played) ----------

interface BattleLog {
  levelId: string;
  difficulty: string;
  startedAt: number;
  /** S-572: time that does not count as play (the tab was hidden or the computer slept), in ms. */
  awayMs: number;
  /** S-572: the last moment the clock looked, and whether the tab was hidden then. */
  seenAt: number;
  wasHidden: boolean;
  patterns: Record<string, [number, number]>;
  missed: MissedWord[];
  checker: Record<CheckerId, number>;
  heard: number;
  /** Wrong taps and hearing for the word on screen, until it is forged. */
  pendingPicks: Record<string, string[]>;
  pendingHeard: Record<string, boolean>;
  seal: SealPart | null;
  /** S-302: scout report bonus cards this battle (W6-L2 on). */
  scout?: ScoutPart;
  /** S-574 */
  opened: boolean;
  fixed: string[];
  orders: { n: number; first: number };
}

let battle: BattleLog | null = null;

const emptyChecker = (): Record<CheckerId, number> => ({ azure: 0, chrome: 0, tap: 0 });

// S-572: battle minutes stop while the tab is hidden or the computer sleeps. The clock looks every 10 seconds and
// each time the tab is hidden or shown. A hidden stretch never counts. A gap over 30 seconds between two looks on a
// tab that was showing means the computer slept, so only the first 10 seconds of it count.
const CLOCK_LOOK_MS = 10_000;
const CLOCK_GAP_MS = 30_000;
let clockOn = false;

export function lookAtBattleClock(now: number = Date.now(), hidden: boolean = isTabHidden()): void {
  if (!battle) return;
  const gap = Math.max(0, now - battle.seenAt);
  if (battle.wasHidden) battle.awayMs += gap;
  else if (gap > CLOCK_GAP_MS) battle.awayMs += gap - CLOCK_LOOK_MS;
  battle.seenAt = now;
  battle.wasHidden = hidden;
}

function isTabHidden(): boolean {
  return typeof document !== 'undefined' && document.hidden === true;
}

function startBattleClock(): void {
  if (clockOn || typeof window === 'undefined' || typeof document === 'undefined') return;
  if (typeof document.addEventListener !== 'function') return;
  clockOn = true;
  document.addEventListener('visibilitychange', () => lookAtBattleClock());
  window.setInterval(() => lookAtBattleClock(), CLOCK_LOOK_MS);
}

/** Call when a battle starts (not for Basic Training). */
export function startBattleLog(levelId: LevelId | string, difficulty: string, now: number = Date.now()): void {
  startBattleClock();
  // S-574: a battle still open from before (quit, restarted, or the tab was closed) counts as left.
  const store = loadReportStore();
  if (store.open) {
    countLeftBattle(store);
    saveReportStore(store);
  }
  battle = {
    levelId: String(levelId),
    difficulty: String(difficulty),
    startedAt: now,
    awayMs: 0,
    seenAt: now,
    wasHidden: isTabHidden(),
    patterns: {},
    missed: [],
    checker: emptyChecker(),
    heard: 0,
    pendingPicks: {},
    pendingHeard: {},
    seal: null,
    opened: false,
    fixed: [],
    orders: { n: 0, first: 0 },
  };
}

/**
 * S-574: notes kept on the device as each word is answered: the battle is open from its first word, a missed word is
 * remembered, and a word missed in an earlier battle that is right on the first try now is counted as fixed.
 */
function noteWord(word: string, firstTry: boolean): void {
  if (!battle) return;
  const w = String(word).toLowerCase().slice(0, 30);
  const store = loadReportStore();
  if (!store.code) return;
  let changed = false;
  if (!battle.opened) {
    battle.opened = true;
    store.open = { level: battle.levelId, diff: battle.difficulty };
    changed = true;
  }
  const since = Object.prototype.hasOwnProperty.call(store.stillMissed, w) ? store.stillMissed[w] : null;
  if (!firstTry) {
    delete store.stillMissed[w];
    const keys = Object.keys(store.stillMissed);
    if (keys.length >= STILL_MISSED_MAX) delete store.stillMissed[keys[0]];
    store.stillMissed[w] = battle.startedAt;
    changed = true;
  } else if (since !== null && since !== battle.startedAt) {
    delete store.stillMissed[w];
    if (battle.fixed.length < 60) battle.fixed.push(w);
    changed = true;
  }
  if (changed) saveReportStore(store);
}

/** S-574: a Battle Order was answered: 'first' (right on the first pick), 'second' or 'miss'. Call once per order. */
export function logBattleOrder(kind: 'first' | 'second' | 'miss'): void {
  if (!battle) return;
  battle.orders.n += 1;
  if (kind === 'first') battle.orders.first += 1;
}

/** The student tapped a wrong choice (or a wrong sound in a sound check) for the word on screen. */
export function logWrongPick(word: string, picked: string): void {
  if (!battle || !word || !picked || picked === word) return;
  const list = (battle.pendingPicks[word] = battle.pendingPicks[word] || []);
  if (list.length < 3 && !list.includes(picked)) list.push(picked);
}

/** The student tapped to hear the word on screen (the speaker or Slow Blend) before forging it. */
export function logHeardWord(word: string): void {
  if (!battle || !word) return;
  battle.pendingHeard[word] = true;
}

/** A word was forged. Call once per forged word, with the result the Forge already uses. */
export function logForgedWord(entry: {
  w: string;
  pattern: PatternKey | string;
  kind: 'real' | 'rune';
  firstTry: boolean;
  checker: CheckerId;
}): void {
  if (!battle) return;
  const p = String(entry.pattern || '');
  const row = (battle.patterns[p] = battle.patterns[p] || [0, 0]);
  row[1] += 1;
  if (entry.firstTry) row[0] += 1;
  battle.checker[entry.checker] = (battle.checker[entry.checker] || 0) + 1;
  const heard = Boolean(battle.pendingHeard[entry.w]);
  if (heard) battle.heard += 1;
  if (!entry.firstTry && battle.missed.length < MISS_MAX) {
    battle.missed.push({
      w: entry.w,
      p,
      made: entry.kind === 'rune',
      how: entry.checker === 'tap' ? 'tap' : 'said',
      picks: [...(battle.pendingPicks[entry.w] || [])],
      heard,
    });
  }
  delete battle.pendingPicks[entry.w];
  delete battle.pendingHeard[entry.w];
  noteWord(entry.w, entry.firstTry); // S-574
}

/**
 * A Rift Seal was read in this battle. S-265: the first read is kept (the cold read; re-reads are practice), except
 * that a first read aloud replaces an earlier tap read. Every read adds to reads and may raise bestWcpm.
 */
export function logSealRead(part: SealPart): void {
  if (!battle) return;
  const aloud = part.mode !== 'tap';
  const wcpm = !aloud || part.wcpm === null ? null : Math.max(0, Math.round(part.wcpm));
  const prev = battle.seal;
  const reads = (prev?.reads ?? 0) + 1;
  const bestWcpm = wcpm === null ? prev?.bestWcpm ?? null : Math.max(wcpm, prev?.bestWcpm ?? 0);
  if (prev && !(prev.mode === 'tap' && aloud)) {
    battle.seal = { ...prev, reads, bestWcpm };
    return;
  }
  battle.seal = {
    passage: String(part.passage),
    length: String(part.length),
    mode: aloud ? 'aloud' : 'tap',
    right: Math.max(0, Math.round(part.right)),
    total: Math.max(0, Math.round(part.total)),
    wcpm,
    reads,
    bestWcpm,
    missed: aloud && Array.isArray(part.missed) ? part.missed.map((w) => String(w).slice(0, 30)).slice(0, 30) : [],
    cold: part.cold === true,
  };
}

/** S-302: a scout report bonus card was answered (call once per card, from scoutBonusRecord). */
export function logScoutCard(part: { hidden: boolean; firstRight: boolean }): void {
  if (!battle) return;
  const sc = (battle.scout = battle.scout || { cards: 0, hidden: 0, hiddenRight: 0 });
  sc.cards += 1;
  if (part.hidden) {
    sc.hidden += 1;
    if (part.firstRight) sc.hiddenRight += 1;
  }
}

/** Throws the battle log away without a record (Basic Training, a battle left to the title). */
export function cancelBattleLog(): void {
  battle = null;
}

/**
 * The battle ended. Builds the level record, puts it in the queue and returns it.
 * Returns null (and keeps nothing) when this device has no student code or no battle was logged.
 */
export function finishBattleLog(
  end: {
    /** The difficulty the win counts for, when it differs from the start (S-172). */
    difficulty?: string;
    win: boolean;
    stars: number;
    waves: number;
    anchor: number;
    words: number;
    firstTry: number;
    runes: number;
    runeFirst: number;
    supports: { ellSupports: string[]; readingSupports: string[]; voiceAdaptations: string[] };
    use: {
      slowBlendUsed?: number;
      meaningTapped?: number;
      voiceFitMatches?: number;
      spanishFitMatches?: number;
      tapChecks?: number;
      tapCheckRight?: number;
    };
    /** S-574: creatures that reached the Anchor, and towers standing at the end. */
    leaked?: Partial<Record<string, number>>;
    towers?: Partial<Record<string, number>>;
  },
  now: Date = new Date()
): LevelRecord | null {
  if (clockOn) lookAtBattleClock(now.getTime());
  const log = battle;
  battle = null;
  if (!log) return null;
  const store = loadReportStore();
  if (!store.code) return null;
  store.open = null; // S-574: this battle ended
  const left = store.left;
  store.left = [];
  const past = topCounts(end.leaked, 5);
  const towers = topCounts(end.towers, 12);
  const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : 0);
  const rec: LevelRecord = {
    ...(newBase(store, 'level', now) as RecordBase & { kind: 'level' }),
    kind: 'level',
    level: log.levelId,
    diff: end.difficulty ? String(end.difficulty) : log.difficulty,
    win: Boolean(end.win),
    stars: n(end.stars),
    waves: n(end.waves),
    anchor: n(end.anchor),
    minutes: Math.min(180, Math.round((Math.max(0, now.getTime() - log.startedAt - log.awayMs) / 60000) * 10) / 10),
    words: n(end.words),
    firstTry: n(end.firstTry),
    madeUp: n(end.runes),
    madeUpFirstTry: n(end.runeFirst),
    heard: log.heard,
    patterns: log.patterns,
    missed: log.missed,
    checker: log.checker,
    supports: [
      ...(end.supports?.ellSupports || []),
      ...(end.supports?.readingSupports || []),
      ...((end.supports?.voiceAdaptations || []).length > 0 ? [`Voice fits: ${end.supports.voiceAdaptations.length}`] : []),
    ].map((s) => String(s).slice(0, 60)),
    use: {
      slowBlend: n(end.use?.slowBlendUsed),
      meanings: n(end.use?.meaningTapped),
      voiceFit: n(end.use?.voiceFitMatches),
      spanishFit: n(end.use?.spanishFitMatches),
      soundChecks: n(end.use?.tapChecks),
      soundChecksRight: n(end.use?.tapCheckRight),
    },
    seal: log.seal,
    scout: log.scout ? { ...log.scout } : null,
    ...(left.length ? { left } : {}),
    ...(past.length ? { past } : {}),
    ...(towers.length ? { towers } : {}),
    ...(log.fixed.length ? { fixed: log.fixed } : {}),
    ...(log.orders.n ? { orders: { ...log.orders } } : {}),
  };
  queueRecord(rec, store);
  return rec;
}

/**
 * A Rift Scan finished. Builds the scan record, queues it and returns it (null with no student code).
 * The Rift Scan screen (a later prompt) calls this.
 */
export function finishScan(
  scan: {
    reason: string;
    startedAt: number;
    groups: ScanGroupResult[];
    stoppedAfter: string;
    missed: MissedWord[];
    passages: ScanPassageResult[];
    checker: Record<CheckerId, number>;
    pieces?: ScanPiece[];
  },
  now: Date = new Date()
): ScanRecord | null {
  const store = loadReportStore();
  if (!store.code) return null;
  store.scans += 1;
  const aloud = scan.passages.filter((p) => p.mode === 'aloud' && p.wcpm !== null).map((p) => p.wcpm as number);
  const rec: ScanRecord = {
    ...(newBase(store, 'scan', now) as RecordBase & { kind: 'scan' }),
    kind: 'scan',
    scanNo: store.scans,
    reason: String(scan.reason).slice(0, 30),
    minutes: Math.min(180, Math.round((Math.max(0, now.getTime() - scan.startedAt) / 60000) * 10) / 10),
    groups: scan.groups,
    stoppedAfter: scan.stoppedAfter || '',
    missed: scan.missed.slice(0, 60),
    passages: scan.passages,
    wcpmMiddle: middleScore(aloud),
    checker: scan.checker,
    ...(scan.pieces && scan.pieces.length ? { pieces: scan.pieces } : {}),
  };
  queueRecord(rec, store);
  return rec;
}

/** S-603: tells the teacher's Sheet about a voice fit. Nothing is kept or sent without a student code. */
export function reportFit(fit: Pick<FitRecord, 'fit' | 'label' | 'word' | 'act' | 'by'>, now: Date = new Date()): void {
  const store = loadReportStore();
  if (!store.code) return;
  queueRecord({ ...(newBase(store, 'fit', now) as RecordBase & { kind: 'fit' }), ...fit }, store);
}

/** Adds a record to the queue. A full queue drops the oldest level records first; scans are kept. */
export function queueRecord(rec: ReportRecord, store: ReportStore = loadReportStore()): void {
  store.queue.push(rec);
  while (store.queue.length > QUEUE_MAX) {
    const i = store.queue.findIndex((r) => r.kind === 'level');
    store.queue.splice(i >= 0 ? i : 0, 1);
  }
  saveReportStore(store);
  scheduleSend(1500);
}

export function pendingCount(): number {
  return loadReportStore().queue.length;
}

// ---------- the sender ----------

const BATCH_MAX = 25;
const RETRY_MS = [60_000, 120_000, 300_000, 900_000];

export interface SendResult {
  sent: number;
  left: number;
  /** '' when all went well. Teacher-facing words. */
  error: string;
}

let sending = false;
let timer: ReturnType<typeof setTimeout> | null = null;

/**
 * Sends waiting records, up to 25 per post, until the queue is empty or a post fails.
 * The Sheet answers {"ok":true,"got":[ids]}; only ids it names leave the queue, so nothing is lost
 * and a resend is harmless (the Sheet skips ids it already has).
 * The body is plain text (no custom headers), so the browser sends it without a pre-check, the way
 * Apps Script web apps need.
 */
export async function sendPending(fetchImpl: typeof fetch = fetch): Promise<SendResult> {
  if (sending) return { sent: 0, left: pendingCount(), error: 'busy' };
  if (loadReportStore().paused) return { sent: 0, left: pendingCount(), error: PAUSED_MESSAGE };
  sending = true;
  let sent = 0;
  let error = '';
  try {
    for (let round = 0; round < 20; round++) {
      const store = loadReportStore();
      const address = sendAddressFor(store, store.code);
      if (store.paused) {
        error = PAUSED_MESSAGE;
        break;
      }
      if (store.queue.length === 0) break;
      if (!address) {
        error = 'No Sheet address yet. Records wait on this device.';
        break;
      }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        error = 'Offline. Records wait on this device.';
        break;
      }
      const batch = store.queue.slice(0, BATCH_MAX);
      store.lastTry = Date.now();
      saveReportStore(store);
      let got: string[] = [];
      try {
        const res = await fetchImpl(address, {
          method: 'POST',
          body: JSON.stringify({ format: REPORT_FORMAT, records: batch }),
          redirect: 'follow',
        });
        const text = await res.text();
        let reply: any = null;
        try {
          reply = JSON.parse(text);
        } catch {
          reply = null;
        }
        if (!reply || reply.ok !== true || !Array.isArray(reply.got)) {
          error = reply && typeof reply.error === 'string' ? `The Sheet said: ${reply.error.slice(0, 80)}` : 'The Sheet did not answer as expected.';
        } else {
          got = reply.got.filter((x: unknown) => typeof x === 'string');
        }
      } catch {
        error = 'Could not reach the Sheet (offline, blocked, or the script needs sign-in).';
      }
      const after = loadReportStore();
      if (got.length > 0) {
        const gotSet = new Set(got);
        const done = after.queue.filter((r) => gotSet.has(r.id));
        after.queue = after.queue.filter((r) => !gotSet.has(r.id));
        for (const r of done) {
          after.sent.push({ id: r.id, kind: r.kind, level: r.kind === 'level' ? r.level : undefined, at: r.at });
        }
        after.sent = after.sent.slice(-SENT_LOG_MAX);
        sent += done.length;
      }
      if (error || got.length === 0) {
        after.lastError = error || 'The Sheet took none of the records.';
        error = after.lastError;
        after.failStreak += 1;
        saveReportStore(after);
        break;
      }
      after.lastOk = Date.now();
      after.lastError = '';
      after.failStreak = 0;
      saveReportStore(after);
    }
  } finally {
    sending = false;
  }
  const left = pendingCount();
  if (left > 0) {
    const s = loadReportStore();
    scheduleSend(RETRY_MS[Math.min(RETRY_MS.length - 1, Math.max(0, s.failStreak - 1))]);
  }
  return { sent, left, error };
}

export const PAUSED_MESSAGE = 'Sending is paused. Records wait on this device.';

/** Teacher Mode: pause or resume sending on this device. While paused, records still queue and nothing is posted. */
export function setReportPaused(on: boolean): void {
  const s = loadReportStore();
  s.paused = on === true;
  saveReportStore(s);
  if (s.paused) {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  } else if (s.queue.length > 0) {
    scheduleSend(1500);
  }
}

export function isReportPaused(): boolean {
  return loadReportStore().paused;
}

function scheduleSend(ms: number): void {
  if (typeof window === 'undefined') return;
  if (timer) clearTimeout(timer);
  timer = null;
  if (loadReportStore().paused) return;
  timer = setTimeout(() => {
    timer = null;
    void sendPending();
  }, ms);
}

let autoStarted = false;
/** Call once when the game loads: sends anything waiting now, when the device comes back online, and on retries. */
export function startReportSender(): void {
  if (autoStarted || typeof window === 'undefined') return;
  autoStarted = true;
  window.addEventListener('online', () => scheduleSend(2000));
  if (pendingCount() > 0 && !isReportPaused()) scheduleSend(3000);
}

// ---------- the teacher panel and "Copy my report" ----------

export interface ReportStatus {
  code: string | null;
  dev: string;
  waiting: number;
  sentRecently: number;
  lastOk: number;
  lastError: string;
  address: 'teacher' | 'test' | 'none';
  /** S-225: sending is paused on this device. */
  paused: boolean;
}

export function reportStatus(): ReportStatus {
  const s = loadReportStore();
  const addr = sendAddressFor(s, s.code);
  return {
    code: s.code,
    dev: s.dev,
    waiting: s.queue.length,
    sentRecently: s.sent.length,
    lastOk: s.lastOk,
    lastError: s.lastError,
    address: s.testAddress ? 'test' : addr ? 'teacher' : 'none',
    paused: s.paused,
  };
}

/**
 * "Copy my report": the waiting records as text the teacher can paste into the Sheet's Paste tab.
 * First a short readable list, then one line per record that starts with RR1 (the Sheet reads those).
 */
export function copyReportText(): string {
  const s = loadReportStore();
  const lines: string[] = [`Rift Runners report for ${s.code || 'no code'} (${s.queue.length} waiting${s.paused ? ', sending paused' : ''})`];
  for (const r of s.queue) {
    const day = r.at.slice(0, 10);
    if (r.kind === 'level') {
      lines.push(`${day} ${r.level} ${r.win ? 'win' : 'try'}: ${r.firstTry} of ${r.words} first try`);
    } else if (r.kind === 'fit') {
      lines.push(`${day} voice fit ${r.act === 'save' ? 'saved' : 'removed'}: ${r.label}`);
    } else {
      lines.push(`${day} Rift Scan ${r.scanNo}: ${r.wcpmMiddle === null ? 'tap' : `${r.wcpmMiddle} words a minute`}`);
    }
  }
  lines.push('');
  for (const r of s.queue) lines.push(`RR1 ${JSON.stringify(r)}`);
  return lines.join('\n');
}

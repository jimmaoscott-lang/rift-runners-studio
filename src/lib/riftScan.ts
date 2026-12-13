// S-219 (Claude, Dec 13, 2026): the Rift Scan, logic and data. The design is Claude's reading-instruction call
// (docs/RIFT-SCAN.md in the director's repo). The screen (S-220) only calls these functions; it never scores.
// The scan record is built and queued by finishScan() in src/lib/teacherReport.ts (S-217).
//
// Two parts:
//   1. Word check: 12 groups of 4 words (real, made-up, real, made-up), World 1 to World 4. First try only.
//      Stops after two groups in a row with 1 or 0 right.
//   2. Cold reads: three passages decodable through World 3, each followed by a detail and an inference question.
//      Read aloud with the Rift Seal reader when the mic works, or read silently (tap path). If passage 1 read
//      aloud has fewer than 10 words right, passages 2 and 3 are skipped.
// No timer on screen. No score shown to the student. A device with no student code never runs a scan on its own.
//
// Do not change words, passages, questions or rules without Claude.
import { LEVELS, LevelId, WordEntry } from '../data/level1';
import {
  CheckerId,
  MissedWord,
  ScanGroupResult,
  ScanPassageResult,
  ScanRecord,
  finishScan,
  getStudentCode,
  loadReportStore,
} from './teacherReport';

// ---------- words the student sees ----------

/** Exact screen text (S-220). Spanish lines show under the English when Spanish captions are on. */
export const SCAN_TEXT = {
  title: 'Calibrating your rift gear',
  intro: 'Before your first mission, your gear needs a reading check. Read each word and each short story. There is no timer.',
  introAgain: 'Time to calibrate your gear again. Same words, same stories. There is no timer.',
  introEs: 'Antes de tu primera misión, tu equipo necesita una prueba de lectura. Lee cada palabra y cada cuento corto. No hay reloj.',
  introAgainEs: 'Es hora de calibrar tu equipo otra vez. Las mismas palabras, los mismos cuentos. No hay reloj.',
  start: 'Start',
  wordsHeading: 'Word check',
  wordsLineSay: 'Read the word out loud.',
  wordsLineTap: 'Read the word. Tap the one you read.',
  madeUpNote: 'Some words are made up. Read them the way they are spelled.',
  madeUpNoteEs: 'Algunas palabras son inventadas. Léelas como se escriben.',
  next: 'Next',
  storyHeading: 'Story',
  storyLineSay: 'Read the story out loud, one line at a time. Press Next after each line.',
  storyLineTap: 'Read the story to yourself. Press Done when you finish.',
  done: 'Done',
  questionHeading: 'Question',
  doneTitle: 'Gear calibrated',
  doneLine: 'Thanks, runner. Your gear is ready.',
  doneLineEs: 'Gracias. Tu equipo está listo.',
  /** Shown after every answer, right or wrong (no right or wrong feedback during a scan). */
  gotIt: 'Got it.',
  /** The mic heard nothing usable (listenOutcome 'again'). No try is counted. */
  again: 'I did not catch that. Say the word again.',
  /** The Rift Seal reader failed during a story: that story goes to the read-to-yourself path. */
  micFailed: 'The mic stopped working. Read the story to yourself, then press Done.',
} as const;

// ---------- part 1: the word check ----------

/** Each word with the level whose word list holds it, so the clip, tap choices and mic rules are the game's own. */
const GROUP_WORDS: Array<{ id: string; words: Array<[string, LevelId]> }> = [
  { id: 'short-a-i', words: [['cab', 'w1-l1'], ['baf', 'w1-l1'], ['mix', 'w1-l1'], ['kib', 'w1-l1']] },
  { id: 'short-o-u-e', words: [['cob', 'w1-l2'], ['zup', 'w1-l2'], ['web', 'w1-l3'], ['mep', 'w1-l3']] },
  { id: 'digraphs', words: [['chum', 'w2-l1'], ['shep', 'w2-l1'], ['whim', 'w2-l2'], ['thog', 'w2-l2']] },
  { id: 'blends', words: [['clog', 'w2-l3'], ['frep', 'w2-l3'], ['bend', 'w2-l4'], ['spog', 'w2-l4']] },
  { id: 'ng-nk-tch-floss', words: [['notch', 'w3-l4'], ['freng', 'w3-l4'], ['blink', 'w3-l4'], ['zess', 'w3-l4']] },
  { id: 'silent-e-a-i', words: [['dime', 'w3-l1'], ['zate', 'w3-l1'], ['tape', 'w3-l1'], ['tibe', 'w3-l1']] },
  { id: 'silent-e-o-u', words: [['robe', 'w3-l2'], ['fobe', 'w3-l2'], ['mule', 'w3-l3'], ['pume', 'w3-l3']] },
  { id: 'soft-c-g-3-blends', words: [['slice', 'w3-l5'], ['clidge', 'w3-l5'], ['strap', 'w3-l5'], ['sprid', 'w3-l5']] },
  { id: 'ee-ea-ai-ay', words: [['steam', 'w4-l1'], ['gleeb', 'w4-l1'], ['claim', 'w4-l1'], ['snaist', 'w4-l1']] },
  { id: 'igh-oa-ow-ou', words: [['slight', 'w4-l2'], ['thoach', 'w4-l2'], ['throat', 'w4-l2'], ['clouch', 'w4-l2']] },
  { id: 'oi-oy-aw-au', words: [['hoist', 'w4-l3'], ['smoit', 'w4-l3'], ['haunt', 'w4-l3'], ['trawk', 'w4-l3']] },
  { id: 'oo-ew-ue', words: [['groove', 'w4-l4'], ['troof', 'w4-l4'], ['crew', 'w4-l4'], ['snew', 'w4-l4']] },
];

export interface ScanWord {
  group: string;
  /** The game's own word entry (clip, tap choices, mic rules). */
  entry: WordEntry;
  /** Pattern key, as the Forge works it out (World 1 words carry no pattern: their vowel). */
  pattern: string;
  /** true for a made-up word. */
  made: boolean;
}

function patternOf(entry: WordEntry): string {
  if (entry.pattern) return String(entry.pattern);
  const m = entry.w.match(/[aeiou]/);
  return m ? m[0] : '';
}

function findEntry(word: string, levelId: LevelId): WordEntry {
  const lv = LEVELS[levelId];
  const e = lv ? [...lv.realWords, ...lv.runes].find((x) => x.w === word) : undefined;
  if (!e) throw new Error(`Rift Scan word "${word}" is not in ${levelId}`);
  return e;
}

/** The 48 words in order, group by group. */
export const SCAN_WORDS: ScanWord[] = GROUP_WORDS.flatMap((g) =>
  g.words.map(([w, lv]) => {
    const entry = findEntry(w, lv);
    return { group: g.id, entry, pattern: patternOf(entry), made: entry.kind === 'rune' };
  })
);

export const SCAN_GROUP_IDS: string[] = GROUP_WORDS.map((g) => g.id);
export const WORDS_PER_GROUP = 4;
/** A group with this many right or fewer is weak. Two weak groups in a row stop the word check. */
export const WEAK_GROUP_MAX = 1;

/** The three choices for the tap path, shuffled: the word and its two tap choices from the word list. */
export function wordChoices(w: ScanWord, rand: () => number = Math.random): string[] {
  return shuffle([w.entry.w, w.entry.options[0], w.entry.options[1]], rand);
}

// ---------- part 2: the cold reads ----------

export interface ScanQuestion {
  type: 'detail' | 'inference';
  q: string;
  /** The right answer first; the screen shows them shuffled (questionChoices). */
  choices: [string, string, string];
}

export interface ScanPassage {
  id: string;
  /** One entry per sentence, read aloud one at a time with the Rift Seal reader. */
  sentences: string[];
  questions: [ScanQuestion, ScanQuestion];
}

export const SCAN_PASSAGES: ScanPassage[] = [
  {
    id: 'scan-dock',
    sentences: [
      'The fog was thick on the dock.',
      'Kit held up a lamp and spun to the left.',
      'A black ship slid past the rock with no lamp lit.',
      'She sent a quick note to the base: a ship came in, and it has no lamp.',
      'Then she ran to the gate.',
    ],
    questions: [
      { type: 'detail', q: 'What did Kit hold up?', choices: ['a lamp', 'a stone', 'a rope'] },
      { type: 'inference', q: 'What did Kit think of the ship?', choices: ['It was not safe.', 'It was a gift.', 'It was a raft.'] },
    ],
  },
  {
    id: 'scan-mine',
    sentences: [
      'Max and Dan dug at the end of the mine.',
      'The rock was hot, and dust hung like smoke.',
      'Then the lamp went dim.',
      'Dan felt the rock shake.',
      'Max got Dan by the hand, and they ran up the shaft to the top.',
      'The mine fell in, but they were safe.',
    ],
    questions: [
      { type: 'detail', q: 'What did the dust hang like?', choices: ['smoke', 'ice', 'a flag'] },
      { type: 'inference', q: 'What made Max and Dan run?', choices: ['The mine was not safe.', 'The lamp was hot.', 'They had a game.'] },
    ],
  },
  {
    id: 'scan-ledge',
    sentences: [
      'Zed had to get the drone back.',
      'It sat on a ledge at the top of the cliff.',
      'He held the rope and went up, step by step.',
      'The rock was slick with mist.',
      'At the ledge, he set the drone in the pack, then slid back to the base.',
    ],
    questions: [
      { type: 'detail', q: 'Where did the drone sit?', choices: ['on a ledge', 'in a pit', 'on a ship'] },
      { type: 'inference', q: 'What made Zed go up step by step?', choices: ['The rock was slick.', 'He had a nap.', 'The drone was hot.'] },
    ],
  },
];

/** If passage 1 read aloud has fewer words right than this, passages 2 and 3 are skipped. */
export const PASSAGE_STOP_BELOW = 10;

/** Words of the passages and questions with no clip before S-220 (S-220 records them in Leda's voice). */
export const SCAN_NEW_CLIPS = ['did', 'drone', 'he', 'hung', 'mine', 'no', 'raft', 'sent', 'shaft', 'she', 'slid', 'were'];

/** Every word a student can tap to hear in the scan (lower case, each once). Each needs a word clip. */
export function scanClipWords(): string[] {
  const out = new Set<string>();
  const add = (s: string) => (s.toLowerCase().match(/[a-z]+/g) || []).forEach((w) => out.add(w));
  for (const w of SCAN_WORDS) [w.entry.w, ...w.entry.options].forEach(add);
  for (const p of SCAN_PASSAGES) {
    p.sentences.forEach(add);
    for (const q of p.questions) {
      add(q.q);
      q.choices.forEach(add);
    }
  }
  return [...out].sort();
}

/** The three answer choices, shuffled. */
export function questionChoices(q: ScanQuestion, rand: () => number = Math.random): string[] {
  return shuffle([...q.choices], rand);
}

export function passageWordCount(p: ScanPassage): number {
  return p.sentences.reduce((n, s) => n + (s.toLowerCase().match(/[a-z]+/g) || []).length, 0);
}

// ---------- the scan in progress ----------

export type ScanPhase = 'words' | 'read' | 'questions' | 'done';

export interface ScanState {
  reason: string;
  startedAt: number;
  phase: ScanPhase;
  /** Index into SCAN_WORDS of the word on screen. */
  wordIndex: number;
  /** The student tapped to hear the word on screen before answering. */
  heard: boolean;
  /** Right on the first try, per word answered (same order as SCAN_WORDS). */
  wordRight: boolean[];
  groups: ScanGroupResult[];
  weakRun: number;
  stoppedAfter: string;
  missed: MissedWord[];
  passageIndex: number;
  questionIndex: number;
  passages: ScanPassageResult[];
  checker: Record<CheckerId, number>;
}

export function createScan(reason: string, now: number = Date.now()): ScanState {
  return {
    reason,
    startedAt: now,
    phase: 'words',
    wordIndex: 0,
    heard: false,
    wordRight: [],
    groups: [],
    weakRun: 0,
    stoppedAfter: '',
    missed: [],
    passageIndex: 0,
    questionIndex: 0,
    passages: [],
    checker: { azure: 0, chrome: 0, tap: 0 },
  };
}

export function currentWord(s: ScanState): ScanWord | null {
  return s.phase === 'words' ? SCAN_WORDS[s.wordIndex] ?? null : null;
}

/** The student tapped the speaker on the word before answering. The word then counts as not right. */
export function markHeard(s: ScanState): ScanState {
  return s.phase === 'words' ? { ...s, heard: true } : s;
}

/**
 * What a mic result means for the word on screen.
 *   right: the checker matched.  wrong: the checker heard another word.
 *   again: nothing usable was heard; the student tries again (no try is counted).
 *   tap:   the mic cannot check this word now; show the three tap choices for this word.
 */
export function listenOutcome(outcome: string): 'right' | 'wrong' | 'again' | 'tap' {
  if (outcome === 'match') return 'right';
  if (outcome === 'miss') return 'wrong';
  if (outcome === 'nothing' || outcome === 'again') return 'again';
  return 'tap';
}

/**
 * The student answered the word on screen (first try only; the screen moves on after one answer).
 * how: 'said' (mic) or 'tap'. checker: who scored it. picked: the tap choice the student picked (tap path).
 */
export function answerWord(
  s: ScanState,
  a: { right: boolean; how: 'said' | 'tap'; checker: CheckerId; picked?: string }
): ScanState {
  const w = currentWord(s);
  if (!w) return s;
  const right = a.right && !s.heard;
  const next: ScanState = {
    ...s,
    wordRight: [...s.wordRight, right],
    checker: { ...s.checker, [a.checker]: s.checker[a.checker] + 1 },
    heard: false,
    missed: right
      ? s.missed
      : [
          ...s.missed,
          {
            w: w.entry.w,
            p: w.pattern,
            made: w.made,
            how: a.how,
            picks: a.how === 'tap' && a.picked && a.picked !== w.entry.w ? [a.picked] : [],
            heard: s.heard,
          },
        ],
    wordIndex: s.wordIndex + 1,
  };
  // End of a group: count it, then check the stop rule.
  if (next.wordIndex % WORDS_PER_GROUP === 0) {
    const start = next.wordIndex - WORDS_PER_GROUP;
    const group: ScanGroupResult = { g: w.group, real: [0, 0], made: [0, 0] };
    for (let i = start; i < next.wordIndex; i++) {
      const slot = SCAN_WORDS[i].made ? group.made : group.real;
      slot[1] += 1;
      if (next.wordRight[i]) slot[0] += 1;
    }
    next.groups = [...s.groups, group];
    const weak = group.real[0] + group.made[0] <= WEAK_GROUP_MAX;
    next.weakRun = weak ? s.weakRun + 1 : 0;
    if (next.weakRun >= 2) {
      next.stoppedAfter = w.group;
      next.phase = 'read';
    } else if (next.wordIndex >= SCAN_WORDS.length) {
      next.phase = 'read';
    }
  }
  return next;
}

export function currentPassage(s: ScanState): ScanPassage | null {
  return s.phase === 'read' || s.phase === 'questions' ? SCAN_PASSAGES[s.passageIndex] ?? null : null;
}

/**
 * The passage on screen was read.
 *   aloud: from the Rift Seal reader's result (sealReadTotals): words right, words total, words a minute.
 *   tap:   read silently (Tap only mode, no mic, or the mic failed). No words-a-minute.
 */
export function passageRead(
  s: ScanState,
  r: { mode: 'aloud'; right: number; total: number; wcpm: number } | { mode: 'tap' }
): ScanState {
  const p = currentPassage(s);
  if (!p || s.phase !== 'read') return s;
  const res: ScanPassageResult =
    r.mode === 'aloud'
      ? { passage: p.id, mode: 'aloud', right: r.right, total: r.total, wcpm: r.wcpm, questions: [] }
      : { passage: p.id, mode: 'tap', right: 0, total: 0, wcpm: null, questions: [] };
  return { ...s, phase: 'questions', questionIndex: 0, passages: [...s.passages, res] };
}

export function currentQuestion(s: ScanState): ScanQuestion | null {
  const p = currentPassage(s);
  return p && s.phase === 'questions' ? p.questions[s.questionIndex] ?? null : null;
}

/** The student picked an answer (first try only). After the last question the next passage starts, or the scan is done. */
export function answerQuestion(s: ScanState, picked: string): ScanState {
  const p = currentPassage(s);
  const q = currentQuestion(s);
  if (!p || !q) return s;
  const passages = s.passages.slice();
  const cur = { ...passages[passages.length - 1] };
  cur.questions = [...cur.questions, { type: q.type, right: picked === q.choices[0] }];
  passages[passages.length - 1] = cur;
  const next: ScanState = { ...s, passages };
  if (s.questionIndex + 1 < p.questions.length) {
    next.questionIndex = s.questionIndex + 1;
    return next;
  }
  const lowFirstRead = s.passageIndex === 0 && cur.mode === 'aloud' && cur.right < PASSAGE_STOP_BELOW;
  if (lowFirstRead || s.passageIndex + 1 >= SCAN_PASSAGES.length) {
    next.phase = 'done';
    return next;
  }
  next.passageIndex = s.passageIndex + 1;
  next.questionIndex = 0;
  next.phase = 'read';
  return next;
}

/** How far along the scan is, 0 to 1, for a quiet progress bar (no numbers shown). */
export function scanProgress(s: ScanState): number {
  if (s.phase === 'done') return 1;
  const wordsShare = 0.6;
  if (s.phase === 'words') return (wordsShare * s.wordIndex) / SCAN_WORDS.length;
  const steps = SCAN_PASSAGES.length * 3; // read plus two questions each
  const done = s.passageIndex * 3 + (s.phase === 'questions' ? 1 + s.questionIndex : 0);
  return wordsShare + ((1 - wordsShare) * done) / steps;
}

// ---------- when a scan runs ----------

/**
 * Boss levels. The first win of each (any difficulty) brings a re-scan the next time the title screen opens.
 * Add each new world's boss level here when it is built.
 */
export const SCAN_AFTER_BOSSES: LevelId[] = ['w1-l5', 'w2-l5', 'w3-l6', 'w4-l5'];

const SCAN_STORE_KEY = 'rift_runners_scan_v1';

interface ScanStore {
  /** Boss levels whose re-scan is done (or that were already won when a scan finished). */
  bossesDone: string[];
  /** A teacher asked for a scan on this device. */
  teacherAsked: boolean;
  /** Student codes that finished a scan on this device. A new code on the same device gets its own first scan. */
  doneCodes: string[];
  /** Student codes whose first scan a teacher skipped on this device. */
  skippedCodes: string[];
}

/**
 * S-222: a device that ran the first S-219 build kept one device-wide flag instead of a list of codes.
 * Read it once so the code saved there now is not asked for its first scan again.
 */
function carryOverDone(p: any): string[] {
  if (!p) return [];
  const code = getStudentCode();
  return code && loadReportStore().scans > 0 && p.startSkipped !== true ? [code] : [];
}
function carryOverSkipped(p: any): string[] {
  const code = getStudentCode();
  return p?.startSkipped === true && code ? [code] : [];
}

function loadScanStore(): ScanStore {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(SCAN_STORE_KEY) : null;
    const p = raw ? JSON.parse(raw) : null;
    const st: ScanStore = {
      bossesDone: Array.isArray(p?.bossesDone) ? p.bossesDone.filter((x: unknown) => typeof x === 'string') : [],
      teacherAsked: p?.teacherAsked === true,
      doneCodes: Array.isArray(p?.doneCodes)
        ? p.doneCodes.filter((x: unknown) => typeof x === 'string')
        : carryOverDone(p),
      skippedCodes: Array.isArray(p?.skippedCodes)
        ? p.skippedCodes.filter((x: unknown) => typeof x === 'string')
        : carryOverSkipped(p),
    };
    // S-222: change an old store to the new form once, for the code saved on the device at that moment.
    if (p && !Array.isArray(p.doneCodes)) saveScanStore(st);
    return st;
  } catch {
    return { bossesDone: [], teacherAsked: false, doneCodes: [], skippedCodes: [] };
  }
}

function saveScanStore(s: ScanStore): void {
  try {
    localStorage.setItem(SCAN_STORE_KEY, JSON.stringify(s));
  } catch {
    // storage full or blocked: the scan simply runs again later
  }
}

type Wins = Record<string, Partial<Record<string, number>>> | undefined;

function bossesWon(wins: Wins): string[] {
  return SCAN_AFTER_BOSSES.filter((id) => {
    const w = wins?.[id];
    return Boolean(w && Object.values(w).some((n) => typeof n === 'number' && n > 0));
  });
}

/**
 * Is a scan due on this device? Returns the reason ('start', 'after:<boss level>', 'teacher') or null.
 * Pass the saved progress's levelDifficultyStars. Never due without a student code.
 */
export function scanDue(wins: Wins): string | null {
  const code = getStudentCode();
  if (!code) return null;
  const st = loadScanStore();
  if (st.teacherAsked) return 'teacher';
  // Each code gets its own first scan, even on a device where another code (a teacher's test code) already did one.
  if (!st.doneCodes.includes(code) && !st.skippedCodes.includes(code)) return 'start';
  const open = bossesWon(wins).filter((id) => !st.bossesDone.includes(id));
  return open.length ? `after:${open[open.length - 1]}` : null;
}

/** Teacher setting: run a scan on this device the next time the title screen shows. */
export function requestTeacherScan(): void {
  const st = loadScanStore();
  st.teacherAsked = true;
  saveScanStore(st);
}

/** S-222: "End scan (teacher)" also takes back a scan the teacher asked for. A scan that is due for another reason stays due. */
export function cancelTeacherScan(): void {
  const st = loadScanStore();
  st.teacherAsked = false;
  saveScanStore(st);
}

/** Teacher setting: skip the scan that is due now on this device (no record is made). */
export function skipDueScan(wins: Wins): void {
  const st = loadScanStore();
  const code = getStudentCode();
  st.teacherAsked = false;
  if (code && !st.doneCodes.includes(code) && !st.skippedCodes.includes(code)) st.skippedCodes.push(code);
  st.bossesDone = Array.from(new Set([...st.bossesDone, ...bossesWon(wins)]));
  saveScanStore(st);
}

/**
 * The scan is finished. Makes and queues the scan record (null with no student code) and marks every boss level
 * already won as done, so a student never gets two scans in a row.
 */
export function finishRiftScan(s: ScanState, wins: Wins, now: Date = new Date()): ScanRecord | null {
  const rec = finishScan(
    {
      reason: s.reason,
      startedAt: s.startedAt,
      groups: s.groups,
      stoppedAfter: s.stoppedAfter,
      missed: s.missed,
      passages: s.passages,
      checker: s.checker,
    },
    now
  );
  const st = loadScanStore();
  st.teacherAsked = false;
  if (rec && !st.doneCodes.includes(rec.code)) st.doneCodes.push(rec.code);
  st.bossesDone = Array.from(new Set([...st.bossesDone, ...bossesWon(wins)]));
  saveScanStore(st);
  return rec;
}

// ---------- helpers ----------

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

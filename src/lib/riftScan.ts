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
// S-261 (Claude, Dec 17, 2026; Mr. Scott's decision): the first scan (the baseline) comes in three short parts, one
// after each of World 1 Levels 1, 2 and 3. Each part is four word groups and one story with its two questions. The
// stop rules carry across parts. A part that is closed before it ends starts over next time; finished parts are kept.
// One scan record is sent when the last part ends. Each finished part pays SCAN_PART_COGS cogs, never more for
// being right. No re-scans after boss levels (S-264).
//
// S-554 (Claude, Dec 29, 2026; Mr. Scott's decision): the only other scan is the end scan, the same test in the same three
// parts, one after each of World 8 Levels 1, 2 and 3, so it is finished before the final boss. Same rules, same 10 cogs a
// part, one record with the reason 'end'. A teacher can still run the whole test in one sitting at any time.
//
// Do not change words, passages, questions or rules without Claude.
import { LEVELS, LevelId, WordEntry } from '../data/level1';
import { loadShop, saveShop } from './shop';
import {
  CheckerId,
  MissedWord,
  ScanGroupResult,
  ScanPassageResult,
  ScanPiece,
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
  /** S-261, S-554: the intro of each part of the first scan and of the end scan (index 0 to 2). It says what the part earns. */
  partIntro: [
    'Gear check, part 1 of 3. A few words and one short story. There is no timer. Each part you finish earns 10 cogs. Cogs buy skins for your towers.',
    'Gear check, part 2 of 3. A few words and one short story. There is no timer. Finish it to earn 10 cogs for skins.',
    'Gear check, part 3 of 3. A few words and one short story. There is no timer. Finish it to earn 10 cogs for skins.',
  ],
  partIntroEs: [
    'Prueba del equipo, parte 1 de 3. Unas palabras y un cuento corto. No hay reloj. Cada parte que terminas te da 10 engranajes. Con los engranajes compras diseños para tus torres.',
    'Prueba del equipo, parte 2 de 3. Unas palabras y un cuento corto. No hay reloj. Termínala para ganar 10 engranajes.',
    'Prueba del equipo, parte 3 de 3. Unas palabras y un cuento corto. No hay reloj. Termínala para ganar 10 engranajes.',
  ],
  /** S-261: the done title of parts 1 and 2. The last part shows doneTitle and doneLine. */
  partDoneTitle: ['Part 1 of 3 done', 'Part 2 of 3 done'],
  partDoneLine: 'Nice work, runner. The next part comes after your next level.',
  partDoneLineEs: 'Buen trabajo. La próxima parte viene después de tu próximo nivel.',
  /** S-261: under the done line of every baseline part, the last one too. */
  cogsLine: 'You earned 10 cogs for finishing.',
  cogsLineEs: 'Ganaste 10 engranajes por terminar.',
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
  /** S-261, S-554: which part this sitting is (0, 1 or 2), of the first scan or the end scan (see reason), or null for a whole scan in one sitting. */
  piece: number | null;
  /** S-261: this sitting ends its words before this index into SCAN_WORDS, and its stories before passageEnd. */
  wordEnd: number;
  passageEnd: number;
  /** S-261: story 1 read aloud had fewer than PASSAGE_STOP_BELOW words right, so no more stories are read. */
  passagesStopped: boolean;
  /** S-261: where this sitting started, for the progress bar. */
  startWord: number;
  startPassage: number;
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
    piece: null,
    wordEnd: SCAN_WORDS.length,
    passageEnd: SCAN_PASSAGES.length,
    passagesStopped: false,
    startWord: 0,
    startPassage: 0,
  };
}

/** S-261: after the words of this sitting, read this sitting's story, or end the sitting. */
function phaseAfterWords(s: ScanState): ScanPhase {
  return !s.passagesStopped && s.passageIndex < s.passageEnd ? 'read' : 'done';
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
      next.phase = phaseAfterWords(next);
    } else if (next.wordIndex >= s.wordEnd) {
      next.phase = phaseAfterWords(next);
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
  next.passageIndex = s.passageIndex + 1;
  next.questionIndex = 0;
  if (lowFirstRead) next.passagesStopped = true;
  if (next.passagesStopped || next.passageIndex >= s.passageEnd) {
    next.phase = 'done';
    return next;
  }
  next.phase = 'read';
  return next;
}

/** How far along the scan is, 0 to 1, for a quiet progress bar (no numbers shown). */
export function scanProgress(s: ScanState): number {
  if (s.phase === 'done') return 1;
  if (s.piece !== null) {
    // S-261: one part. Each word is one step; each story is three (the read and two questions).
    const words = Math.max(0, s.wordEnd - s.startWord);
    const stories = Math.max(0, s.passageEnd - s.startPassage);
    const total = words + stories * 3;
    if (total === 0) return 1;
    const wordsDone = s.phase === 'words' ? s.wordIndex - s.startWord : words;
    const storyDone =
      s.phase === 'words' ? 0 : (s.passageIndex - s.startPassage) * 3 + (s.phase === 'questions' ? 1 + s.questionIndex : 0);
    return Math.min(1, Math.max(0, (wordsDone + storyDone) / total));
  }
  const wordsShare = 0.6;
  if (s.phase === 'words') return (wordsShare * s.wordIndex) / SCAN_WORDS.length;
  const steps = SCAN_PASSAGES.length * 3; // read plus two questions each
  const done = s.passageIndex * 3 + (s.phase === 'questions' ? 1 + s.questionIndex : 0);
  return wordsShare + ((1 - wordsShare) * done) / steps;
}

// ---------- when a scan runs ----------

/**
 * Boss levels that bring a re-scan: none.
 * S-264 (Mr. Scott, Dec 17): only two scans, the baseline in World 1 and one at the end; fluency in between comes from
 * the Rift Seals. The end scan comes from END_PART_AFTER below (S-554). Keep this list empty.
 */
export const SCAN_AFTER_BOSSES: LevelId[] = [];

// ---------- S-261: the baseline in three parts ----------

/** Part 1 comes after a win on W1-L1, part 2 after W1-L2, part 3 after W1-L3. */
export const BASELINE_PART_AFTER: LevelId[] = ['w1-l1', 'w1-l2', 'w1-l3'];
/**
 * S-554: the end scan, the same three parts in the same order. Part 1 comes after a win on W8-L1, part 2 after W8-L2,
 * part 3 after W8-L3, so the end scan is finished before the final boss (W8-L5).
 */
export const END_PART_AFTER: LevelId[] = ['w8-l1', 'w8-l2', 'w8-l3'];
export const GROUPS_PER_PART = 4;
/** Cogs for finishing one part, first scan or end scan (the same for any answers). */
export const SCAN_PART_COGS = 10;

/** Finished parts of the first scan or the end scan for one student code, kept until the last part sends the record. */
interface SavedBaseline {
  /** When part 1 started (ms). */
  firstStart: number;
  /** Minutes spent in the finished parts, added up (time between parts does not count). */
  activeMs: number;
  wordIndex: number;
  weakRun: number;
  stoppedAfter: string;
  groups: ScanGroupResult[];
  missed: MissedWord[];
  passageIndex: number;
  passagesStopped: boolean;
  passages: ScanPassageResult[];
  checker: Record<CheckerId, number>;
  pieces: ScanPiece[];
}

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
  /** S-261: finished baseline parts, by student code. */
  parts: Record<string, SavedBaseline>;
  /** S-554: finished end scan parts, by student code. */
  endParts: Record<string, SavedBaseline>;
  /** S-554: student codes whose end scan is finished or skipped on this device. */
  endDoneCodes: string[];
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
      parts: readParts(p?.parts),
      endParts: readParts(p?.endParts),
      endDoneCodes: Array.isArray(p?.endDoneCodes)
        ? p.endDoneCodes.filter((x: unknown) => typeof x === 'string')
        : [],
    };
    // S-222: change an old store to the new form once, for the code saved on the device at that moment.
    if (p && !Array.isArray(p.doneCodes)) saveScanStore(st);
    return st;
  } catch {
    return { bossesDone: [], teacherAsked: false, doneCodes: [], skippedCodes: [], parts: {}, endParts: {}, endDoneCodes: [] };
  }
}

/** S-261: read saved parts; a damaged entry is dropped (that student starts that scan again at part 1). */
function readParts(raw: unknown): Record<string, SavedBaseline> {
  const out: Record<string, SavedBaseline> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [code, v] of Object.entries(raw as Record<string, any>)) {
    if (
      v &&
      typeof v === 'object' &&
      Array.isArray(v.pieces) &&
      v.pieces.length >= 1 &&
      v.pieces.length < BASELINE_PART_AFTER.length &&
      Array.isArray(v.groups) &&
      Array.isArray(v.missed) &&
      Array.isArray(v.passages) &&
      typeof v.wordIndex === 'number' &&
      typeof v.passageIndex === 'number' &&
      v.checker &&
      typeof v.checker === 'object'
    ) {
      out[code] = {
        firstStart: Number(v.firstStart) || 0,
        activeMs: Math.max(0, Number(v.activeMs) || 0),
        wordIndex: Math.max(0, Math.min(SCAN_WORDS.length, Math.floor(v.wordIndex))),
        weakRun: Math.max(0, Math.floor(Number(v.weakRun) || 0)),
        stoppedAfter: typeof v.stoppedAfter === 'string' ? v.stoppedAfter : '',
        groups: v.groups,
        missed: v.missed,
        passageIndex: Math.max(0, Math.min(SCAN_PASSAGES.length, Math.floor(v.passageIndex))),
        passagesStopped: v.passagesStopped === true,
        passages: v.passages,
        checker: {
          azure: Number(v.checker.azure) || 0,
          chrome: Number(v.checker.chrome) || 0,
          tap: Number(v.checker.tap) || 0,
        },
        pieces: v.pieces,
      };
    }
  }
  return out;
}

function saveScanStore(s: ScanStore): void {
  try {
    localStorage.setItem(SCAN_STORE_KEY, JSON.stringify(s));
  } catch {
    // storage full or blocked: the scan simply runs again later
  }
}

type Wins = Record<string, Partial<Record<string, number>>> | undefined;

function wonLevel(wins: Wins, id: string): boolean {
  const w = wins?.[id];
  return Boolean(w && Object.values(w).some((n) => typeof n === 'number' && n > 0));
}

function bossesWon(wins: Wins): string[] {
  return SCAN_AFTER_BOSSES.filter((id) => wonLevel(wins, id));
}

function levelsWonCount(wins: Wins): number {
  return Object.keys(wins || {}).filter((id) => wonLevel(wins, id)).length;
}

/** S-261: does the next part have anything left to read (words or a story)? */
function hasMore(wordIndex: number, stoppedAfter: string, passageIndex: number, passagesStopped: boolean): boolean {
  const wordsLeft = !stoppedAfter && wordIndex < SCAN_WORDS.length;
  const storiesLeft = !passagesStopped && passageIndex < SCAN_PASSAGES.length;
  return wordsLeft || storiesLeft;
}

/** S-554: the end scan for this code is over: finished, skipped, or made needless by a scan taken this late. */
function closeEndScan(st: ScanStore, code: string): void {
  delete st.endParts[code];
  if (!st.endDoneCodes.includes(code)) st.endDoneCodes.push(code);
}

/**
 * S-261, S-554: the part due now (0, 1 or 2), or null. saved holds the finished parts of this scan; after lists its levels.
 * Part k is due once after[k] has been won. Parts 2 and 3 also need one more battle played since the
 * part before (battles = progress wins + losses), so a student who has already won W1-L1 to W1-L3 still gets one
 * part per return to the title screen after a battle, never two in a row.
 */
function partDue(saved: SavedBaseline | undefined, after: LevelId[], wins: Wins, battles?: number): number | null {
  const k = saved ? saved.pieces.length : 0;
  if (k >= after.length) return null;
  if (!wonLevel(wins, after[k])) return null;
  if (saved && typeof battles === 'number') {
    const before = saved.pieces[saved.pieces.length - 1]?.battles;
    if (typeof before === 'number' && battles <= before) return null;
  }
  return k;
}

/**
 * Is a scan due on this device? Returns the reason ('start', 'end', 'teacher') or null.
 * Pass the saved progress's levelDifficultyStars, and (S-261) the battles played: progress.wins + progress.losses.
 * Never due without a student code. 'start' means the baseline part shown by baselinePartsDone() + 1;
 * 'end' (S-554) means the next part of the end scan.
 */
export function scanDue(wins: Wins, battles?: number): string | null {
  const code = getStudentCode();
  if (!code) return null;
  const st = loadScanStore();
  if (st.teacherAsked) return 'teacher';
  // Each code gets its own first scan, even on a device where another code (a teacher's test code) already did one.
  // S-261: the first scan comes in three parts, after wins on W1-L1, W1-L2 and W1-L3. Nothing before the first win.
  if (!st.doneCodes.includes(code) && !st.skippedCodes.includes(code)) {
    return partDue(st.parts[code], BASELINE_PART_AFTER, wins, battles) === null ? null : 'start';
  }
  // S-554: the end scan, in the same three parts, after wins on W8-L1, W8-L2 and W8-L3.
  if (!st.endDoneCodes.includes(code) && partDue(st.endParts[code], END_PART_AFTER, wins, battles) !== null) return 'end';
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

/**
 * Teacher setting: skip the scan that is due now on this device (no record is made).
 * S-261: skipping a baseline part skips the rest of the baseline for this code (finished parts are dropped).
 * S-554: skipping an end scan part skips the rest of the end scan. Skipping a scan the teacher asked for leaves the end scan.
 */
export function skipDueScan(wins: Wins): void {
  const st = loadScanStore();
  const code = getStudentCode();
  const asked = st.teacherAsked;
  st.teacherAsked = false;
  const firstOpen = Boolean(code && !st.doneCodes.includes(code) && !st.skippedCodes.includes(code));
  if (code && firstOpen) st.skippedCodes.push(code);
  if (code && (firstOpen || !asked) && wonLevel(wins, END_PART_AFTER[0])) closeEndScan(st, code);
  if (code) delete st.parts[code];
  st.bossesDone = Array.from(new Set([...st.bossesDone, ...bossesWon(wins)]));
  saveScanStore(st);
}

/**
 * The scan is finished. Makes and queues the scan record (null with no student code) and marks every boss level
 * already won as done, so a student never gets two scans in a row.
 */
export function finishRiftScan(s: ScanState, wins: Wins, now: Date = new Date(), battles?: number): ScanRecord | null {
  if (s.piece !== null) return finishPart(s, wins, now, battles);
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
  if (rec) delete st.parts[rec.code];
  // S-554: a whole scan taken in World 8 is the end scan, so its parts do not come as well.
  if (rec && wonLevel(wins, END_PART_AFTER[0])) closeEndScan(st, rec.code);
  st.bossesDone = Array.from(new Set([...st.bossesDone, ...bossesWon(wins)]));
  saveScanStore(st);
  return rec;
}

// ---------- S-261, S-554: the parts of the first scan and the end scan ----------

/**
 * The screen's state for a scan that is due. Use this in place of createScan(reason).
 * For 'start' and 'end' it builds the next part from the parts already finished; any other reason is a whole scan.
 */
export function createScanFor(reason: string, now: number = Date.now()): ScanState {
  const whole = createScan(reason, now);
  if (reason !== 'start' && reason !== 'end') return whole;
  const code = getStudentCode();
  if (!code) return whole;
  const store = loadScanStore();
  const saved = (reason === 'end' ? store.endParts : store.parts)[code];
  const k = saved ? saved.pieces.length : 0;
  if (k >= BASELINE_PART_AFTER.length) return whole;
  const stoppedAfter = saved?.stoppedAfter ?? '';
  const startWord = stoppedAfter ? SCAN_WORDS.length : k * GROUPS_PER_PART * WORDS_PER_GROUP;
  const wordEnd = stoppedAfter ? startWord : Math.min(SCAN_WORDS.length, (k + 1) * GROUPS_PER_PART * WORDS_PER_GROUP);
  const passagesStopped = saved?.passagesStopped ?? false;
  const s: ScanState = {
    ...whole,
    piece: k,
    wordIndex: startWord,
    // Earlier words are not kept here; the slots only keep group counting in line with SCAN_WORDS.
    wordRight: new Array(startWord).fill(false),
    groups: saved ? saved.groups.slice() : [],
    weakRun: saved?.weakRun ?? 0,
    stoppedAfter,
    missed: saved ? saved.missed.slice() : [],
    passageIndex: k,
    passages: saved ? saved.passages.slice() : [],
    checker: saved ? { ...saved.checker } : whole.checker,
    wordEnd,
    passageEnd: k + 1,
    passagesStopped,
    startWord,
    startPassage: k,
  };
  s.phase = startWord < wordEnd ? 'words' : phaseAfterWords(s);
  return s;
}

/**
 * For the screen: which part this is and whether it is the last one.
 * last is true for part 3, or when the stop rules left nothing to read in a later part.
 * Returns null for a whole scan.
 */
export function scanPartInfo(s: ScanState): { part: number; of: number; last: boolean } | null {
  if (s.piece === null) return null;
  const of = BASELINE_PART_AFTER.length;
  const passageNext = Math.max(s.passageIndex, s.passageEnd);
  const last =
    s.piece + 1 >= of ||
    !hasMore(Math.max(s.wordIndex, s.wordEnd), s.stoppedAfter, passageNext, s.passagesStopped);
  return { part: s.piece + 1, of, last };
}

/** For Teacher settings: baseline parts finished for the code on this device (3 once the first scan is done). */
export function baselinePartsDone(): number {
  const code = getStudentCode();
  if (!code) return 0;
  const st = loadScanStore();
  if (st.doneCodes.includes(code)) return BASELINE_PART_AFTER.length;
  return st.parts[code]?.pieces.length ?? 0;
}

/** S-554: end scan parts finished for the code on this device (3 once the end scan is done or skipped). */
export function endPartsDone(): number {
  const code = getStudentCode();
  if (!code) return 0;
  const st = loadScanStore();
  if (st.endDoneCodes.includes(code)) return END_PART_AFTER.length;
  return st.endParts[code]?.pieces.length ?? 0;
}

/** For Teacher settings: the scan due, in teacher words, or 'No'. */
export function scanDueLabel(wins: Wins, battles?: number): string {
  const due = scanDue(wins, battles);
  if (!due) return 'No';
  if (due === 'teacher') return 'Teacher scan';
  if (due === 'start') return `Baseline part ${baselinePartsDone() + 1} of ${BASELINE_PART_AFTER.length}`;
  if (due === 'end') return `End scan part ${endPartsDone() + 1} of ${END_PART_AFTER.length}`;
  return `Re-scan after ${due.slice('after:'.length).toUpperCase()}`;
}

function dayOf(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Pays the finishing cogs for one part (the same for any answers). */
function payPartCogs(): void {
  try {
    const shop = loadShop();
    saveShop({ ...shop, cogs: shop.cogs + SCAN_PART_COGS });
  } catch {
    // shop storage blocked: no cogs, the scan still counts
  }
}

function finishPart(s: ScanState, wins: Wins, now: Date, battles?: number): ScanRecord | null {
  const code = getStudentCode();
  if (!code || s.piece === null || s.phase !== 'done') return null;
  const end = s.reason === 'end';
  const levels = end ? END_PART_AFTER : BASELINE_PART_AFTER;
  const st = loadScanStore();
  if (end ? st.endDoneCodes.includes(code) : st.doneCodes.includes(code) || st.skippedCodes.includes(code)) return null;
  const parts = end ? st.endParts : st.parts;
  const prev = parts[code];
  const k = prev ? prev.pieces.length : 0;
  if (k !== s.piece) return null; // this part was already saved (a second call does nothing)
  const ms = Math.max(0, now.getTime() - s.startedAt);
  const piece: ScanPiece = {
    part: k + 1,
    after: levels[k],
    battles: typeof battles === 'number' ? battles : null,
    levelsWon: levelsWonCount(wins),
    day: dayOf(now),
    minutes: Math.round((ms / 60000) * 10) / 10,
    words: Math.max(0, s.wordIndex - s.startWord),
    passage: s.passages.length > (prev?.passages.length ?? 0) ? s.passages[s.passages.length - 1].passage : '',
  };
  const saved: SavedBaseline = {
    firstStart: prev?.firstStart ?? s.startedAt,
    activeMs: (prev?.activeMs ?? 0) + ms,
    wordIndex: Math.max(s.wordIndex, s.wordEnd),
    weakRun: s.weakRun,
    stoppedAfter: s.stoppedAfter,
    groups: s.groups,
    missed: s.missed,
    passageIndex: Math.max(s.passageIndex, s.passageEnd),
    passagesStopped: s.passagesStopped,
    passages: s.passages,
    checker: s.checker,
    pieces: [...(prev?.pieces ?? []), piece],
  };
  payPartCogs();
  const info = scanPartInfo(s);
  if (!info || !info.last) {
    parts[code] = saved;
    saveScanStore(st);
    return null;
  }
  // The last part: one record for the whole scan. Its minutes are the parts' minutes added up.
  const rec = finishScan(
    {
      reason: end ? 'end' : 'start',
      startedAt: now.getTime() - saved.activeMs,
      groups: saved.groups,
      stoppedAfter: saved.stoppedAfter,
      missed: saved.missed,
      passages: saved.passages,
      checker: saved.checker,
      pieces: saved.pieces,
    },
    now
  );
  const after = loadScanStore();
  after.teacherAsked = false;
  if (!end) {
    delete after.parts[code];
    if (rec && !after.doneCodes.includes(rec.code)) after.doneCodes.push(rec.code);
  }
  // Also closed when a first scan is finished this late (a teacher's test device): never two scans in a row.
  if (end || wonLevel(wins, END_PART_AFTER[0])) closeEndScan(after, code);
  after.bossesDone = Array.from(new Set([...after.bossesDone, ...bossesWon(wins)]));
  saveScanStore(after);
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

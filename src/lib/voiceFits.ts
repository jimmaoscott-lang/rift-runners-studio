// S-602 (Claude, Jan 1, 2027): voice fits. Copy this file exactly into src/lib/voiceFits.ts.
//
// A voice fit lets the mic accept how one student says ONE sound, such as t for the th in "thin". The rules (Mr. Scott, Dec 31):
//  1. Only one sound in the word may be off. Every other sound is still checked, when a fit is saved and every time it is used,
//     and only one fit counts in a reading.
//  2. The two sounds must be close, the kind accents and speech differences swap (CLOSE below). A wrong word can never be saved.
//  3. The student says it the same way three times before it can be saved.
//  4. A fit never turns a game word into a rude or hurtful word (NEVER below).
// The other kind is "easier grading" for one sound, for a voice that is right but soft. It also takes three readings.
//
// Fits belong to the student code, so the next student on a shared computer does not get them. Mr. Scott sees each one in his Sheet
// (S-603) and can turn it off there. Only Claude changes CLOSE, NEVER or the number three.
import { getStudentCode, reportFit } from './teacherReport';

const STORE_KEY = 'rift_runners_voice_fits_v1';
/** The first voice fits (before S-602) belonged to the device and could hold a wrong word. They are cleared once. */
const OLD_KEYS = ['rift_runners_mic_grace_v1', 'rift_runners_voice_profiles_v1', 'rift_runners_word_voices_v1'];
const NO_CODE = 'none';
const MAX_CODES = 40;
const MAX_FITS = 30;
/** Readings the same way before a fit can be saved. */
export const FIT_READINGS = 3;

/** The sound in the word, then the sound the mic may hear in its place. Vowels: only long and short i, and the two oo sounds. */
const CLOSE: Record<string, string[]> = {
  tʃ: ['ʃ'],
  ʃ: ['tʃ', 's'],
  s: ['θ', 'ʃ'],
  z: ['s', 'ð'],
  θ: ['t', 's', 'f'],
  ð: ['d', 'z', 'v'],
  v: ['b', 'f', 'w'],
  b: ['v'],
  w: ['v'],
  dʒ: ['tʃ', 'j'],
  j: ['dʒ'],
  ɹ: ['w', 'l'],
  l: ['w', 'ɹ'],
  ŋ: ['n'],
  ɪ: ['i'],
  i: ['ɪ'],
  ʊ: ['u'],
  u: ['ʊ'],
};

/** Words that one close sound would turn into a rude or hurtful word. Made by tools/voice-fits/never.py in the director's repo. */
const NEVER: Record<string, string[]> = {
  clap: ['l>ɹ'],
  clear: ['l>w'],
  haul: ['l>ɹ'],
  speak: ['i>ɪ'],
  use: ['j>dʒ'],
};

const PLAIN: Record<string, string> = {
  tʃ: 'ch', ʃ: 'sh', θ: 'th (thin)', ð: 'th (this)', dʒ: 'j', j: 'y', ɹ: 'r', ŋ: 'ng', ɪ: 'short i', i: 'long e', ʊ: 'oo (book)', u: 'oo (moon)',
};
const plain = (ipa: string): string => PLAIN[ipa] || ipa;

/** 'on': saved by the student. 'ok': approved by the teacher, so it also counts in the Rift Scan. 'off': the teacher turned it off. */
export type FitState = 'on' | 'ok' | 'off';
export interface VoiceFit {
  /** 'θ>t' (t is accepted for th), or 'ease>sh' (easier grading for that lesson sound). */
  key: string;
  state: FitState;
  /** The word it was saved on. */
  word: string;
  at: number;
}
type Store = Record<string, Record<string, Omit<VoiceFit, 'key'>>>;

let store: Store | null = null;

const KEY_RULE = /^(ease>[a-z0-9_]{1,14}|\S{1,3}>\S{1,3})$/;
/** A fit this file could have made. Anything else, such as a hand-made one, is dropped. */
export function isFitKey(key: unknown): key is string {
  if (typeof key !== 'string' || !KEY_RULE.test(key)) return false;
  const [want, got] = key.split('>');
  return want === 'ease' || Boolean(CLOSE[want]?.includes(got));
}

function load(): Store {
  if (store) return store;
  store = {};
  try {
    OLD_KEYS.forEach((k) => localStorage.removeItem(k));
    const p = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    if (p && typeof p === 'object' && !Array.isArray(p)) {
      for (const [code, fits] of Object.entries(p as Record<string, any>)) {
        if (!fits || typeof fits !== 'object') continue;
        for (const [key, f] of Object.entries(fits as Record<string, any>)) {
          if (!isFitKey(key) || !f || !['on', 'ok', 'off'].includes(f.state)) continue;
          (store[code] = store[code] || {})[key] = {
            state: f.state,
            word: typeof f.word === 'string' ? f.word.slice(0, 20) : '',
            at: Number.isFinite(f.at) ? f.at : 0,
          };
        }
      }
    }
  } catch {
    // unreadable or blocked: no fits
  }
  return store;
}

function save(): void {
  const all = load();
  const newest = (c: string) => Math.max(0, ...Object.values(all[c]).map((f) => f.at));
  Object.keys(all).sort((a, b) => newest(b) - newest(a)).slice(MAX_CODES).forEach((c) => delete all[c]);
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(all));
  } catch {
    // storage full or blocked: the fits hold until the page closes
  }
}

const mine = (): Record<string, Omit<VoiceFit, 'key'>> => load()[getStudentCode() || NO_CODE] || {};

/** Every fit of the student on this computer, turned-off ones too, oldest first. */
export function allFits(): VoiceFit[] {
  return Object.entries(mine()).map(([key, f]) => ({ key, ...f })).sort((a, b) => a.at - b.at);
}

export function fitState(key: string): FitState | null {
  return mine()[key]?.state || null;
}

/** The fits in use. approvedOnly: the Rift Scan counts only the ones a teacher approved. */
export function fitsOn(approvedOnly = false): VoiceFit[] {
  return allFits().filter((f) => f.state === 'ok' || (f.state === 'on' && !approvedOnly));
}

export function easeOn(pattern: string, approvedOnly = false): boolean {
  const s = mine()[`ease>${pattern}`]?.state;
  return s === 'ok' || (s === 'on' && !approvedOnly);
}

/** Saves a fit. A student cannot bring back one the teacher turned off. Returns false when it was not saved. */
export function saveFit(key: string, word: string, by: 'student' | 'teacher' = 'student'): boolean {
  if (!isFitKey(key) || isNever(word, key)) return false;
  const code = getStudentCode() || NO_CODE;
  const all = load();
  const fits = (all[code] = all[code] || {});
  if (by === 'student' && fits[key]?.state === 'off') return false;
  if (!fits[key] && Object.keys(fits).length >= MAX_FITS) return false;
  const state: FitState = by === 'teacher' || fits[key]?.state === 'ok' ? 'ok' : 'on';
  fits[key] = { state, word: word.toLowerCase().slice(0, 20), at: Date.now() };
  save();
  reportFit({ fit: key, label: fitLabel(key), word: fits[key].word, act: 'save', by });
  return true;
}

/** Takes a fit away. One the teacher turned off stays on the list as off, unless a teacher removes it. */
export function removeFit(key: string, by: 'student' | 'teacher' = 'student'): void {
  const fits = mine();
  if (!fits[key] || (by === 'student' && fits[key].state === 'off')) return;
  const word = fits[key].word;
  delete fits[key];
  save();
  reportFit({ fit: key, label: fitLabel(key), word, act: 'remove', by });
}

/** S-603: the teacher's Sheet says 'ok' or 'off' for fits of this code. 'on' takes an earlier 'ok' or 'off' back. */
export function setFitStates(code: string, states: Record<string, unknown>): void {
  const fits = load()[code];
  if (!fits) return;
  let changed = false;
  for (const [key, s] of Object.entries(states)) {
    if (fits[key] && (s === 'on' || s === 'ok' || s === 'off') && fits[key].state !== s) {
      fits[key].state = s;
      changed = true;
    }
  }
  if (changed) save();
}

/** In plain words: "t for th (thin)", or "easier grading for sh". */
export function fitLabel(key: string): string {
  const [want, got] = key.split('>');
  return want === 'ease' ? `easier grading for ${got}` : `${plain(got)} for ${plain(want)}`;
}

function isNever(word: string, key: string): boolean {
  return Boolean(NEVER[word.toLowerCase()]?.includes(key));
}

// ---------- reading the speech checker's answer ----------

const sounds = (json: any): any[] => (Array.isArray(json?.word?.phonemes) ? json.word.phonemes : []);
const firstGuess = (q: any): { p: string; score: number } | null =>
  Array.isArray(q?.best) && q.best[0] && typeof q.best[0].p === 'string' ? { p: q.best[0].p, score: Number(q.best[0].score) || 0 } : null;

/**
 * The checker's answer as it would be if the sound of ONE fit had been said the usual way. Null when the fit is not in this reading,
 * is never allowed on this word, or when any other sound is clearly wrong. One fit to a reading: two together could make another word.
 */
export function applyFit(json: any, word: string, key: string): any | null {
  if (!isFitKey(key) || isNever(word, key)) return null;
  const list = sounds(json);
  let changed = 0;
  let gained = 0;
  let wrong = false;
  const phonemes = list.map((q) => {
    const top = firstGuess(q);
    if (!top || top.p === q.p) return q;
    const score = Number(q.score) || 0;
    if (`${q.p}>${top.p}` !== key) {
      if (score < 30 && top.score >= 60) wrong = true;
      return q;
    }
    changed++;
    gained += Math.max(0, 92 - score);
    return { ...q, score: 92, best: [{ p: q.p, score: 92 }] };
  });
  if (!changed || wrong) return null;
  const accuracy = Math.min(95, (Number(json.word.accuracy) || 0) + gained / Math.max(1, list.length));
  // What the checker wrote down came from the fitted sound, so the word itself stands there now.
  return { ...json, heard: word, word: { ...json.word, w: word, accuracy, error: 'None', phonemes } };
}

/** Would one of the student's fits make this missed reading right? passes is the game's own grading. */
export function passesWithFit(json: any, word: string, approvedOnly: boolean, passes: (json: any) => boolean): boolean {
  return fitsOn(approvedOnly).some((f) => {
    const fitted = applyFit(json, word, f.key);
    return Boolean(fitted) && passes(fitted);
  });
}

export interface MissReading {
  /** 'sound': one close sound was off. 'soft': every sound was right but weak. 'far': anything else, never a voice fit. */
  kind: 'sound' | 'soft' | 'far';
  /** The fit this reading could become ('' for 'far'). */
  key: string;
  /** Where the weakest sound stands in the word. */
  where: 'start' | 'middle' | 'end';
}

/**
 * Looks at a missed reading. passes(json, ease) is the game's own grading: a reading may become a fit only when, with that one
 * sound forgiven, the game would pass the word. So every other sound was right.
 */
export function readMiss(json: any, word: string, pattern: string, passes: (json: any, ease: boolean) => boolean): MissReading {
  const list = sounds(json);
  let worst = 0;
  list.forEach((q, i) => {
    if ((Number(q.score) || 0) < (Number(list[worst].score) || 0)) worst = i;
  });
  const at = list.length > 1 ? worst / (list.length - 1) : 0;
  const where = at < 0.34 ? 'start' : at > 0.66 ? 'end' : 'middle';
  const off = list.map((q) => ({ q, top: firstGuess(q) })).filter(({ q, top }) => top && top.p !== q.p && top.score >= 60);
  const keys = Array.from(new Set(off.map(({ q, top }) => `${q.p}>${top!.p}`)));
  for (const key of keys) {
    const fitted = applyFit(json, word, key);
    if (fitted && passes(fitted, false)) return { kind: 'sound', key, where };
  }
  if (!off.length && list.length && pattern && passes(json, true)) return { kind: 'soft', key: `ease>${pattern}`, where };
  return { kind: 'far', key: '', where };
}

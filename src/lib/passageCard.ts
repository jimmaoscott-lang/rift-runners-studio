// S-501 (Claude, Dec 27): passage cards (from World 8 Level 4). This file has the rules; src/data/passages.ts has the passages;
// src/components/PassageCard.tsx is the card. A passage is read three times, with 2 to 4 single words between two reads, and a new
// passage starts only when the last one has had its three reads. Copy exactly. Do not change a number or a rule without Claude.
import type { SentenceMark } from '../data/phrases';
import type { PassageEntry } from '../data/passages';
import type { SealWordMark } from './sealReading';
import { PHRASE_GAP_MAX, PHRASE_GAP_MIN, phraseMisses } from './phraseCard';

export const PASSAGE_READS = 3;
/** A read counts as three words and pays for three. The second and third reads pay the same as the first, and never for speed. */
export const PASSAGE_WORDS = 3;
/** A read aloud is right at 9 words in 10. */
export const PASSAGE_RIGHT = 0.9;
/** A student may hear up to this many words of a passage (1 in 10) and still have a clean read. */
export const PASSAGE_FREE_WORDS = 2;
/** The mic goes on by itself after this much quiet. Longer than a phrase card's: a sentence here can hold 14 words. */
export const PASSAGE_QUIET_MS = 6000;
/** A passage does not come back until this many others were shown. */
export const PASSAGE_REST = 5;
/** A Battle Order or a scout report waits this long for a passage that is being read. */
export const PASSAGE_HOLD_MS = 60000;

/** One read aloud. A tap read has no score. */
export interface PassageScore {
  right: number;
  total: number;
  /** Words right a minute, measured without a clock on screen. */
  wcpm: number;
}

/** The three reads of one passage, as far as they are done. null: that read was done by tap. first: its first try. last: the try that passed. */
export type PassageRead = { first: PassageScore; last: PassageScore } | null;

export interface PassageTurn {
  passage: PassageEntry;
  /** 1, 2 or 3. */
  read: number;
  /** The reads of this passage before this one. */
  before: PassageRead[];
}

/** Counts the words between reads, keeps a passage until its three reads are done, and picks the next one. One per battle. */
export class PassageDeck {
  private left: number;
  private recent: string[] = [];
  private now: PassageEntry | null = null;
  private reads: PassageRead[] = [];

  constructor(private rng: () => number = Math.random) {
    this.left = this.gap();
  }

  private gap(): number {
    return PHRASE_GAP_MIN + Math.floor(this.rng() * (PHRASE_GAP_MAX - PHRASE_GAP_MIN + 1));
  }

  /** Call once for every single word put on the Forge. */
  noteWord(): void {
    this.left -= 1;
  }

  /**
   * wordsLeft: words before the next wave. With two or three left a read would step over the last-word warning, so it waits.
   */
  due(wordsLeft?: number): boolean {
    return this.left <= 0 && wordsLeft !== 2 && wordsLeft !== PASSAGE_WORDS;
  }

  /** The next read: the same passage until it has had three, then a new one. focus narrows new passages to the locks that need work. */
  take(bank: PassageEntry[], focus: (list: PassageEntry[]) => PassageEntry[] = (l) => l): PassageTurn | null {
    if (!bank.length) return null;
    if (!this.now || this.reads.length >= PASSAGE_READS || !bank.includes(this.now)) {
      const rest = Math.min(PASSAGE_REST, bank.length - 1);
      const fresh = bank.filter((p) => !this.recent.slice(0, rest).includes(p.id));
      const picked = focus(fresh);
      const list = picked.length ? picked : fresh;
      this.now = list[Math.floor(this.rng() * list.length)];
      this.reads = [];
      this.recent = [this.now.id, ...this.recent].slice(0, PASSAGE_REST);
    }
    this.left = this.gap();
    return { passage: this.now, read: this.reads.length + 1, before: [...this.reads] };
  }

  /** A read is done. */
  done(read: PassageRead): void {
    this.reads.push(read);
  }

  reset(): void {
    this.recent = [];
    this.now = null;
    this.reads = [];
    this.left = this.gap();
  }
}

/** The name of a passage's recorded clip in the ui pack. */
export function passageClip(id: string): string {
  return `passage.${id}.v1`;
}

/** The words of a sentence as the card shows them (with marks) and as the clips name them. */
export function passageTokens(sentence: string): Array<{ shown: string; word: string }> {
  return sentence
    .split(/\s+/)
    .filter((t) => /[a-z]/i.test(t))
    .map((shown) => ({ shown, word: shown.toLowerCase().replace(/[^a-z]/g, '') }));
}

/** The kinds of mark in a passage beyond the period, in reading order of the lines on the card. */
export function passageMarks(sentences: string[]): SentenceMark[] {
  const all = sentences.join(' ');
  const out: SentenceMark[] = [];
  if (all.replace(/"[^"]*"/g, '').includes(',')) out.push('comma');
  if (all.includes('?')) out.push('question');
  if (all.includes('!')) out.push('exclamation');
  if (all.includes('"')) out.push('quote');
  return out;
}

export interface PassageCheck {
  right: number;
  total: number;
  /** 9 words in 10, or better. */
  pass: boolean;
  /** The missed words, as "sentence:word" places counted from 0. */
  missed: string[];
  missedWords: string[];
  /** Sentences the mic heard nothing of (counted from 0). */
  unheard: number[];
}

/** One read aloud. A little word that was said lightly is never a miss; a word left out is. */
export function checkPassage(sentences: SealWordMark[][]): PassageCheck {
  const missed: string[] = [];
  const missedWords: string[] = [];
  const unheard: number[] = [];
  let total = 0;
  sentences.forEach((marks, s) => {
    total += marks.length;
    if (marks.length && marks.every((m) => m.skipped)) unheard.push(s);
    for (const w of phraseMisses(marks)) {
      missed.push(`${s}:${w}`);
      if (!missedWords.includes(marks[w].w)) missedWords.push(marks[w].w);
    }
  });
  const right = total - missed.length;
  return { right, total, pass: total > 0 && right >= total * PASSAGE_RIGHT - 1e-9, missed, missedWords, unheard };
}

/** After the second and third reads: "First read: 19 of 22 words. This read: 22 of 22." null when either one was not read aloud. */
export function passageGainLine(before: PassageRead[], now: PassageRead): { line: string; es: string } | null {
  const a = before[0]?.first;
  const b = now?.last;
  if (!a || !b) return null;
  return {
    line: `First read: ${a.right} of ${a.total} words. This read: ${b.right} of ${b.total}.`,
    es: `Primera lectura: ${a.right} de ${a.total} palabras. Esta lectura: ${b.right} de ${b.total}.`,
  };
}

/** "See my pace", after the third read: the student's own words a minute, for each read that was aloud. Empty with fewer than two. */
export function passagePace(reads: PassageRead[]): Array<{ read: number; wcpm: number }> {
  const rows = reads.map((r, i) => ({ read: i + 1, wcpm: r?.first.wcpm ?? 0 })).filter((r) => r.wcpm > 0);
  return rows.length >= 2 ? rows : [];
}

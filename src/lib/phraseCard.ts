// S-449 (Claude, Dec 25): phrase cards (from World 8 Level 1). About 1 Forge card in 4 is a phrase of 3 to 5 words that holds a word
// of the level. This file has the rules; src/data/phrases.ts has the phrases; src/components/PhraseCard.tsx is the card.
// Copy exactly. Do not change a number or a rule without Claude.
import type { SealWordMark } from './sealReading';
import type { PhraseEntry } from '../data/phrases';
import { NoiseFloor } from './noiseFloor';

/** A phrase counts as two reads and pays for two words, because it takes about twice as long. */
export const PHRASE_WORDS = 2;
/** Words between two phrases: 2, 3 or 4 (3 on average, so 1 card in 4 is a phrase). */
export const PHRASE_GAP_MIN = 2;
export const PHRASE_GAP_MAX = 4;
/** A phrase does not come back until this many others were shown. */
export const PHRASE_REST = 6;
/** Little words. Right readers say them fast and light, so a low score never misses one. Leaving one out does. */
export const PHRASE_SMALL_WORDS = ['a', 'an', 'the', 'of', 'at', 'to', 'in', 'on'];
/** The mic sends itself after this much quiet once a voice was heard. Long, so a pause between words is safe. */
export const PHRASE_QUIET_MS = 4000;
/**
 * S-463: sound softer than this share of the reader's own voice counts as quiet. A TV or a classmate across the room is far
 * softer at the mic than the reader, so the 4 seconds of quiet can still come in a noisy room.
 */
export const PHRASE_VOICE_SHARE = 0.3;
/** S-463: how fast the reader's loudness is learned, per mic frame: up slowly (a knock on the desk barely moves it), down slower. */
export const PHRASE_LOUD_UP = 0.1;
export const PHRASE_LOUD_DOWN = 0.02;
export const PHRASE_LOUD_FADE = 0.002;

/** Counts the words between phrases and picks the next phrase. One per battle. */
export class PhraseDeck {
  private left: number;
  private recent: string[] = [];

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

  due(): boolean {
    return this.left <= 0;
  }

  /**
   * The next phrase. focus narrows the phrases to the locks that need work (the Forge's own lock rule); it gets the phrases that
   * were not shown lately and answers some of them.
   */
  take(bank: PhraseEntry[], focus: (list: PhraseEntry[]) => PhraseEntry[] = (l) => l): PhraseEntry | null {
    if (!bank.length) return null;
    const rest = Math.min(PHRASE_REST, bank.length - 1);
    const fresh = bank.filter((p) => !this.recent.slice(0, rest).includes(p.id));
    const picked = focus(fresh);
    const list = picked.length ? picked : fresh;
    const next = list[Math.floor(this.rng() * list.length)];
    this.recent = [next.id, ...this.recent].slice(0, PHRASE_REST);
    this.left = this.gap();
    return next;
  }

  reset(): void {
    this.recent = [];
    this.left = this.gap();
  }
}

/** The words of a phrase, as the checker and the clips name them. */
export function phraseWords(text: string): string[] {
  return (String(text || '').toLowerCase().match(/[a-z]+/g) || []) as string[];
}

/** S-479: the words as the card shows them, with the capital letter and the marks: "Explain it," the captain said. One for each word. */
export function phraseTokens(text: string): string[] {
  return String(text || '').split(/\s+/).filter((t) => /[a-z]/i.test(t));
}

/** S-479: the name of a phrase's or a sentence's recorded clip: its words in small letters, no marks (explain it the captain said). */
export function phraseClip(text: string): string {
  return phraseWords(text).join(' ');
}

/** Which words the mic missed (their places). None: the phrase was read right. */
export function phraseMisses(marks: SealWordMark[]): number[] {
  return marks.map((m, i) => (m.ok || (!m.skipped && PHRASE_SMALL_WORDS.includes(m.w)) ? -1 : i)).filter((i) => i >= 0);
}

/** Listens to the mic's loudness and says when the reader has been quiet for a long time after speaking. */
export class PhraseQuiet {
  private floor = new NoiseFloor();
  private lastVoice = 0;
  private loud = 0; // S-463: the reader's own loudness

  /** S-501: a passage card waits longer than a phrase card. */
  constructor(private quietMs: number = PHRASE_QUIET_MS) {}

  /** S-501: the next sentence of a passage begins. The quiet is counted again from its first voice; the room and the voice stay learned. */
  nextSentence(): void {
    this.lastVoice = 0;
  }

  /** rms: the newest loudness. now: the clock in ms. True once: send the recording. */
  hear(rms: number, now: number): boolean {
    const line = Math.max(this.floor.voiceThreshold(), this.loud * PHRASE_VOICE_SHARE);
    if (this.floor.ready() && rms >= line) {
      this.lastVoice = now;
      this.loud += (rms - this.loud) * (rms > this.loud ? PHRASE_LOUD_UP : PHRASE_LOUD_DOWN);
      return false;
    }
    this.loud -= this.loud * PHRASE_LOUD_FADE;
    this.floor.update(rms);
    if (this.lastVoice > 0 && now - this.lastVoice >= this.quietMs) {
      this.lastVoice = 0;
      return true;
    }
    return false;
  }
}

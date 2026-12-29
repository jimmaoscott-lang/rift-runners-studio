// S-522 (Claude, Dec 29): story cards (World 8 Level 5). This file has the rules; src/data/stories.ts has the story;
// src/components/StoryCard.tsx is the card. A story has parts that come in order, with 2 to 4 single words between two parts. A part is
// read once, and then the student answers one question about what it means. The place is kept on the device, so the next battle goes on
// with the next part. Copy exactly. Do not change a number or a rule without Claude.
import type { Story, StoryPart } from '../data/stories';
import { PHRASE_GAP_MAX, PHRASE_GAP_MIN } from './phraseCard';
import type { PassageScore } from './passageCard';

/** A part counts as four words and pays for four. */
export const STORY_WORDS = 4;
/** A right first answer counts as one more word and pays for it. A wrong answer takes no crystals away. */
export const STORY_ANSWER_WORDS = 1;
/** A student may hear up to this many words of a part (1 in 10) and still have a clean read. */
export const STORY_FREE_WORDS = 4;
/** A Battle Order or a scout report waits this long for a part that is being read. */
export const STORY_HOLD_MS = 90000;

const PLACE_KEY = 'rift_runners_story_place_v1';

/** Where a student is in a story. next: the part that comes next, from 0. ended: how many times the whole story was read. */
export interface StoryPlace {
  next: number;
  ended: number;
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const deviceStore = (): Store | null => {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
};

/** The place kept on this device. A story that was never read, or a save that cannot be read, starts at the first part. */
export function loadStoryPlace(story: Story, store: Store | null = deviceStore()): StoryPlace {
  try {
    const p = JSON.parse(store?.getItem(PLACE_KEY) || '{}')?.[story.id];
    const whole = (n: unknown) => Number.isInteger(n) && (n as number) >= 0;
    if (p && whole(p.next) && p.next < story.parts.length && whole(p.ended)) return { next: p.next, ended: p.ended };
  } catch {
    // a broken save starts the story again
  }
  return { next: 0, ended: 0 };
}

export function saveStoryPlace(story: Story, place: StoryPlace, store: Store | null = deviceStore()): void {
  try {
    let all: Record<string, StoryPlace> = {};
    try {
      all = JSON.parse(store?.getItem(PLACE_KEY) || '{}') || {};
    } catch {
      // a broken save is written over
    }
    store?.setItem(PLACE_KEY, JSON.stringify({ ...all, [story.id]: place }));
  } catch {
    // storage blocked: the story starts at the first part next time
  }
}

/** The place after one more part. After the last part the story starts over. */
export function nextStoryPlace(story: Story, place: StoryPlace): StoryPlace {
  return place.next + 1 < story.parts.length ? { next: place.next + 1, ended: place.ended } : { next: 0, ended: place.ended + 1 };
}

export interface StoryTurn {
  story: Story;
  part: StoryPart;
  /** 1 is the first part. */
  n: number;
  /** The part before this one, or null for the first part. */
  last: StoryPart | null;
  /** The story was read to the end before, so this is the first part once more: it opens on "Read it again". */
  startsOver: boolean;
}

/** Counts the words between parts and gives the next part. One per battle. */
export class StoryDeck {
  private left: number;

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

  /** wordsLeft: words before the next wave. With two to five left a part would step over the last-word warning, so it waits. */
  due(wordsLeft?: number): boolean {
    return this.left <= 0 && !(wordsLeft !== undefined && wordsLeft >= 2 && wordsLeft <= STORY_WORDS + STORY_ANSWER_WORDS);
  }

  /** The part at the place kept on this device. */
  take(story: Story, place: StoryPlace = loadStoryPlace(story)): StoryTurn {
    this.left = this.gap();
    return {
      story,
      part: story.parts[place.next],
      n: place.next + 1,
      last: place.next > 0 ? story.parts[place.next - 1] : null,
      startsOver: place.next === 0 && place.ended > 0,
    };
  }

  reset(): void {
    this.left = this.gap();
  }
}

/** The name of a part's recorded clip in the ui pack. */
export function storyClip(id: string): string {
  return `story.${id}.v1`;
}

export interface StoryResult {
  mode: 'speak' | 'tap';
  /** Reads aloud that were not right yet. Wrong answers are not counted here. */
  tries: number;
  usedHelp: boolean;
  revealed: boolean;
  /** The first answer was right. */
  answerRight: boolean;
  /** The read aloud: its first try and the try that passed. Null for a tap read. */
  score: { first: PassageScore; last: PassageScore } | null;
  /** The words missed on the way, in small letters. */
  missedWords: string[];
}

/**
 * What each word of a part counts as toward its Rift Lock, in order. true: right the first time. A part counts as four reads, and a right
 * first answer is one more. With the mic the read is the proof. By tap the answer is the only proof, so a wrong first answer counts as
 * one missed read, like one missed word.
 */
export function storyReads(r: Pick<StoryResult, 'mode' | 'tries' | 'usedHelp' | 'revealed' | 'answerRight'>): boolean[] {
  const clean = r.tries === 0 && !r.usedHelp && !r.revealed;
  const reads = Array.from({ length: STORY_WORDS }, () => clean);
  if (r.answerRight) return [...reads, true];
  if (r.mode === 'tap') reads[STORY_WORDS - 1] = false;
  return reads;
}

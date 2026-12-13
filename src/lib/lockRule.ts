// S-195 (Claude, Dec 13 2026): Rift Lock rule and Forge word focus by difficulty.
// Locks always ask for accuracy. On Easy the rule is 5 right in the last 7 first tries (about 70%,
// the instructional range); Normal, Hard and Expert keep each level's own rule.
// On Easy and Normal the Forge focuses words on the open locks from the first word, leans toward the
// lock with the most recent misses, and brings a missed word back 3 words later.
// Hard and Expert pick words exactly as before S-195.
// Shared by the game (App.tsx, RuneForgePanel.tsx) and the Balance Lab (sim.ts). Do not change without Claude.
import type { DifficultyId, LevelConfig, PatternKey, WordEntry } from '../data/level1';

export interface LockRule {
  window: number;
  need: number;
}

export const EASY_LOCK_RULE: LockRule = { window: 7, need: 5 };

/** The lock rule for this level on this difficulty. Easy never asks for more than the level's own rule. */
export function lockRuleFor(
  level: Pick<LevelConfig, 'mastery'>,
  difficulty: DifficultyId | undefined
): LockRule {
  const own = level.mastery;
  if (difficulty !== 'easy') return { window: own.window, need: own.need };
  if (own.need / own.window <= EASY_LOCK_RULE.need / EASY_LOCK_RULE.window) {
    return { window: own.window, need: own.need };
  }
  return { ...EASY_LOCK_RULE };
}

/** Share of words taken from open locks, and whether that starts at the first word. */
export const FORGE_FOCUS: Record<DifficultyId, { share: number; fromFirstWord: boolean; leanToMisses: boolean }> = {
  easy: { share: 0.85, fromFirstWord: true, leanToMisses: true },
  normal: { share: 0.75, fromFirstWord: true, leanToMisses: true },
  hard: { share: 0.75, fromFirstWord: false, leanToMisses: false },
  expert: { share: 0.75, fromFirstWord: false, leanToMisses: false },
};

/** A missed word comes back after this many other words (Easy and Normal). */
export const COMEBACK_AFTER = 3;
/** A word comes back at most this many times in one battle. */
export const COMEBACK_MAX_PER_WORD = 2;

export function usesComeback(difficulty: DifficultyId | undefined): boolean {
  return difficulty === 'easy' || difficulty === 'normal';
}

/**
 * Narrows the Forge's candidate words to the open locks.
 * open: patterns whose lock is not yet full. misses: misses in each open lock's current window.
 * allLockCount: how many locks the level has. rng: Math.random in the game, the Lab's seeded rng in sim.ts.
 * Hard and Expert: the pre-S-195 rule, with the same rng calls (75% of words, only once a lock has closed,
 * spread over every open-lock word).
 */
export function focusCandidates(
  candidates: WordEntry[],
  open: PatternKey[],
  misses: Partial<Record<PatternKey, number>>,
  allLockCount: number,
  difficulty: DifficultyId | undefined,
  patternOf: (w: WordEntry) => PatternKey,
  rng: () => number
): WordEntry[] {
  const rule = FORGE_FOCUS[difficulty || 'normal'];
  if (open.length === 0) return candidates;
  if (!rule.fromFirstWord && open.length >= allLockCount) return candidates;
  if (rng() >= rule.share) return candidates;

  const focused = candidates.filter((w) => open.includes(patternOf(w)));
  if (focused.length === 0) return candidates;
  if (!rule.leanToMisses) return focused;

  // Pick one open lock, weight 1 + its recent misses, among locks that have a word here.
  const present = open.filter((p) => focused.some((w) => patternOf(w) === p));
  if (present.length <= 1) return focused;
  const weights = present.map((p) => 1 + Math.max(0, misses[p] ?? 0));
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  let chosen = present[present.length - 1];
  for (let i = 0; i < present.length; i++) {
    r -= weights[i];
    if (r < 0) {
      chosen = present[i];
      break;
    }
  }
  return focused.filter((w) => patternOf(w) === chosen);
}

/** Comeback queue for missed words (Easy and Normal). Counts words shown, not time. */
export class ComebackQueue {
  private items: { entry: WordEntry; due: number }[] = [];
  private shownCount = 0;
  private returns: Record<string, number> = {};

  /** Call once for every word put on the Forge. */
  noteShown(): void {
    this.shownCount += 1;
  }

  /** Call when a word was missed on the first try (or needed help). */
  addMiss(entry: WordEntry): void {
    if ((this.returns[entry.w] ?? 0) >= COMEBACK_MAX_PER_WORD) return;
    if (this.items.some((it) => it.entry.w === entry.w)) return;
    this.items.push({ entry, due: this.shownCount + COMEBACK_AFTER });
  }

  /** The word that is due now, if any (removed from the queue). */
  takeDue(): WordEntry | null {
    const i = this.items.findIndex((it) => it.due <= this.shownCount);
    if (i < 0) return null;
    const [it] = this.items.splice(i, 1);
    this.returns[it.entry.w] = (this.returns[it.entry.w] ?? 0) + 1;
    return it.entry;
  }

  clear(): void {
    this.items = [];
    this.shownCount = 0;
    this.returns = {};
  }
}

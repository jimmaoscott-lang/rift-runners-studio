// S-172 (Claude, Dec 11, 2026): difficulty rules (Mr. Scott's decisions, Dec 11).
// 1. In a battle the difficulty can go down, never up, and the win counts for the lowest difficulty used.
// 2. Expert opens per level after that level is won on Hard. Easy, Normal and Hard are open from the start.
//    Teacher Mode opens everything. A level already won on Expert (older saves) stays open.
// Logic only; the buttons and their looks are AI Studio's. Do not change without Claude.
import { DIFFICULTY_ORDER, type DifficultyId } from '../data/level1';

export type LevelDifficultyStars = Record<string, Partial<Record<DifficultyId, number>>> | undefined;

const rank = (d: DifficultyId | undefined | null): number => {
  const i = DIFFICULTY_ORDER.indexOf((d || 'normal') as DifficultyId);
  return i < 0 ? 1 : i;
};

/** True when Expert is open on this level: Teacher Mode, a Hard win, or an Expert win already saved. */
export function isExpertOpen(stars: LevelDifficultyStars, levelId: string, teacherMode: boolean): boolean {
  if (teacherMode) return true;
  const s = stars?.[levelId];
  return (s?.hard ?? 0) > 0 || (s?.expert ?? 0) > 0;
}

/** True when this difficulty can be picked for this level (only Expert is ever locked). */
export function isDifficultyOpen(diff: DifficultyId, stars: LevelDifficultyStars, levelId: string, teacherMode: boolean): boolean {
  return diff !== 'expert' || isExpertOpen(stars, levelId, teacherMode);
}

/** The difficulty a battle on this level starts on: the chosen one, or Hard when Expert is still locked here. */
export function difficultyForLevel(
  chosen: DifficultyId | undefined,
  stars: LevelDifficultyStars,
  levelId: string,
  teacherMode: boolean
): DifficultyId {
  const d = (chosen && DIFFICULTY_ORDER.includes(chosen) ? chosen : 'normal') as DifficultyId;
  return isDifficultyOpen(d, stars, levelId, teacherMode) ? d : 'hard';
}

/** The lower of two difficulties. */
export function lowerDifficulty(a: DifficultyId, b: DifficultyId): DifficultyId {
  return rank(b) < rank(a) ? b : a;
}

/** In a battle: the difficulty a change asks for, kept at or below the battle's current (lowest used) one. */
export function battleDifficultyChange(current: DifficultyId, asked: DifficultyId): DifficultyId {
  return lowerDifficulty(current, asked);
}

/** The battle button's next step: one lower, or null at Easy. */
export function stepDownDifficulty(current: DifficultyId): DifficultyId | null {
  const i = rank(current);
  return i > 0 ? DIFFICULTY_ORDER[i - 1] : null;
}

/** Words the student sees (AI Studio may restyle where they show, not the words). */
export const DIFFICULTY_TEXT = {
  battleOnlyDown: 'In a battle, difficulty can only go down.',
  lowest: 'Easy is the lowest difficulty.',
  expertLocked: 'Win this level on Hard to open Expert.',
  expertLockedShort: 'win Hard',
  startedOnHard: 'Expert opens after you win this level on Hard. This battle is on Hard.',
} as const;

/** Toast after the battle button lowers the difficulty. */
export function loweredToast(label: string, desc: string): string {
  return `Difficulty: ${label}. ${desc} ${DIFFICULTY_TEXT.battleOnlyDown}`;
}

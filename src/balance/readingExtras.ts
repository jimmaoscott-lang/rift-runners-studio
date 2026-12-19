// Balance Lab rule (S-124). Battle orders, scout reports and Rift Seals counted as word reads.
// Since S-146 the live game also uses the gap rule and ORDER_WORD_EQ (src/data/battleOrders.ts), so the Lab and
// the game agree. Crystals only: nothing here touches the battle, the Mega Forge streak, the Rift Locks, hero
// power charge or the count of words read.
//
// One word-equivalent pays like one clean real word: FORGE_CONFIG.speak (18) in speak mode,
// FORGE_CONFIG.real (12) in tap mode, times the world reading pay scale under Power Plan rules.
// The numbers come from reading time: a Forge word card takes about 10 seconds, and connected
// text runs about 60 words a minute in World 3, rising 8 a world to 100 in World 8.

import type { LevelConfig } from '../data/level1';

/** Master switch. false = the Lab behaves exactly as before S-124 (used for the same-numbers check). */
export const LAB_READING_EXTRAS_ON = true;

/** Battle order (from W3-L5): one sentence of 4 to 8 words plus picking the action. */
export const ORDER_WORD_EQ = 1.5;
/** Scout report (from W5-L2): reading part, by world number. */
export const SCOUT_READ_WORD_EQ: Record<number, number> = { 5: 2, 6: 2, 7: 3, 8: 3 };
/** Scout report question: paid like one word (first try right) or the help share (missed). */
export const SCOUT_QUESTION_WORD_EQ = 1;
/**
 * S-302 (Claude, Dec 19): the scout report bonus, from W6-L2 Hangar Nine on (docs/DESIGN.md, "Scout report bonus from
 * W6-L2"). Pay in Forge words: a quarter at Ready, the rest on the question. Keep the report and answer right: show.
 * Hide the report and answer right on the first pick: hide. Hidden, missed once, then right with the report back:
 * second. A miss pays the help share, and Expert's second try with the report showing pays as today. Earlier levels
 * keep SCOUT_READ_WORD_EQ and SCOUT_QUESTION_WORD_EQ.
 */
export const SCOUT_BONUS_WORD_EQ = { ready: 0.75, show: 2.25, hide: 3.25, second: 1.5 } as const;

/** Does this level use the scout report bonus? W6-L2 and every later level. */
export function scoutBonusOn(level: Pick<LevelConfig, 'worldId' | 'num'>): boolean {
  const worldNum = Number(String(level.worldId).replace('w', '')) || 1;
  const num = Number(level.num) || 0;
  return worldNum > 6 || (worldNum === 6 && num >= 2);
}

/** Rift Seal (boss levels from the World 3 boss), by world number. Same at every Teacher length. */
export const SEAL_WORD_EQ: Record<number, number> = { 3: 5, 4: 6, 5: 7, 6: 8, 7: 9, 8: 10 };
/** Boss levels that end with a Rift Seal. w3-l6 is the World 3 boss level (S-120). */
export const SEAL_LEVEL_IDS: readonly string[] = ['w3-l6', 'w4-l5', 'w5-l5', 'w6-l5', 'w7-l5', 'w8-l5'];

/**
 * Battle orders plus scout reports between waves, per level, by world (Mr. Scott, Dec 6: start with
 * 3 cards a level and ramp up through the worlds). 6 = every gap from Wave 2 on a 7-wave level.
 * Capped at the number of gaps. The Rift Seal is extra, once.
 */
export const CARDS_PER_LEVEL: Record<number, number> = { 3: 3, 4: 4, 5: 5, 6: 6, 7: 6, 8: 6 };

export interface ReadingExtrasRule {
  worldNum: number;
  orders: boolean;
  scouts: boolean;
  /** S-302: scout cards use the bonus pay (W6-L2 on). */
  scoutBonus: boolean;
  seal: boolean;
  cards: number;
}

/** Returns null for every level with no extras (all of Worlds 1 and 2, W3-L1 to W3-L4), or when the switch is off. */
export function getReadingExtrasRule(level: LevelConfig): ReadingExtrasRule | null {
  if (!LAB_READING_EXTRAS_ON) return null;
  const worldNum = Number(String(level.worldId).replace('w', '')) || 1;
  const num = Number(level.num) || 0;
  const orders = worldNum >= 4 || (worldNum === 3 && num >= 5);
  const scouts = worldNum >= 6 || (worldNum === 5 && num >= 2);
  const seal = SEAL_LEVEL_IDS.includes(String(level.id));
  if (!orders && !scouts && !seal) return null;
  const cards = orders || scouts ? (CARDS_PER_LEVEL[worldNum] ?? 6) : 0;
  return { worldNum, orders, scouts, scoutBonus: scouts && scoutBonusOn(level), seal, cards };
}

/**
 * Which card the gap before wave `waveNum` gets. `waveCount` is the level's planned wave count for the
 * difficulty being run (the larger of its wave list and minWaves), so the gaps are before Waves 2 to
 * waveCount (G gaps). N cards (capped at G) are spread evenly with the early gaps left free first:
 * gap g (1-based) gets card number floor(g*N/G) when that is more than floor((g-1)*N/G).
 * For G = 6: N = 3 gives Waves 3, 5, 7; N = 4 gives 3, 4, 6, 7; N = 5 gives 3 to 7; N = 6 gives 2 to 7.
 * Nothing before Wave 1, and nothing in waves past waveCount (a level that runs long while its locks
 * fill gets no more cards). Levels with scout reports: cards take turns scout report, battle order,
 * starting with a scout report. Levels without scout reports: every card is a battle order.
 */
export function getGapExtra(
  rule: ReadingExtrasRule,
  waveNum: number,
  waveCount: number
): 'order' | 'scout' | null {
  const gaps = waveCount - 1;
  const g = waveNum - 1;
  if (gaps < 1 || g < 1 || g > gaps) return null;
  const n = Math.min(rule.cards, gaps);
  const card = Math.floor((g * n) / gaps);
  if (card <= Math.floor(((g - 1) * n) / gaps)) return null;
  if (rule.scouts) return card % 2 === 1 ? 'scout' : rule.orders ? 'order' : null;
  return rule.orders ? 'order' : null;
}

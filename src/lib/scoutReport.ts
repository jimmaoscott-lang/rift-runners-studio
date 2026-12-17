// S-250 (Claude, Dec 15): the logic of the scout report card (docs/DESIGN.md section 23): which card a gap gets, what
// it pays, and how its words are split so each can be tapped. The card's look is src/components/ScoutReportCard.tsx.
// Copy this file exactly. Do not change a number without Claude.
import { DifficultyId, FORGE_CONFIG, getLevelWaves, LevelConfig } from '../data/level1';
import {
  BattleOrder,
  BattleOrderResult,
  BattleOrderRun,
  nextBattleOrder,
  readingPayScale,
} from '../data/battleOrders';
import { ScoutReport, SCOUT_REPORTS } from '../data/scoutReports';
import {
  getGapExtra,
  getReadingExtrasRule,
  SCOUT_QUESTION_WORD_EQ,
  SCOUT_READ_WORD_EQ,
} from '../balance/readingExtras';

/** Is the gap before wave `nextWave` a scout report gap, with a report written for that wave? */
export function scoutReportFor(
  level: LevelConfig,
  difficulty: DifficultyId,
  nextWave: number,
  bonusActive = false,
  locksReady = false
): ScoutReport | null {
  if (bonusActive) return null;
  // S-280: a boss wave has two reports. With the Rift Locks full the next wave past the floor is the Final Wave, so the
  // report that names the boss shows; without them, the other one.
  const forWave = (SCOUT_REPORTS[level.id] || []).filter((r) => r.wave === nextWave);
  const report = forWave.find((r) => Boolean(r.final) === locksReady) || forWave.find((r) => !r.final);
  const rule = getReadingExtrasRule(level);
  if (!report || !rule) return null;
  const waveCount = Math.max(getLevelWaves(level, difficulty).length, level.minWaves);
  return getGapExtra(rule, nextWave, waveCount) === 'scout' ? report : null;
}

/** Pay for reading the report, given when the student taps Ready: 2 Forge words in World 5. */
export function scoutReadPay(level: LevelConfig, speakMode: boolean): number {
  const worldNum = Number(String(level.worldId).replace('w', '')) || 1;
  const base = speakMode ? FORGE_CONFIG.speak : FORGE_CONFIG.real;
  return Math.round((SCOUT_READ_WORD_EQ[worldNum] ?? 3) * base * readingPayScale(level));
}

/** Pay for the question: 1 Forge word right first try; the help share for a miss; Expert's second try as in the Forge. */
export function scoutQuestionPay(level: LevelConfig, speakMode: boolean, result: BattleOrderResult): number {
  const base =
    result === 'first'
      ? speakMode
        ? FORGE_CONFIG.speak
        : FORGE_CONFIG.real
      : result === 'second'
      ? FORGE_CONFIG.real * FORGE_CONFIG.expertSecondShare
      : FORGE_CONFIG.real * FORGE_CONFIG.helpShare;
  return Math.round(SCOUT_QUESTION_WORD_EQ * base * readingPayScale(level));
}

/** Words (each can be tapped to hear) and the text between them. */
export function scoutTokens(text: string): Array<{ text: string; word: string | null }> {
  const out: Array<{ text: string; word: string | null }> = [];
  const re = /([A-Za-z]+)|([^A-Za-z]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    out.push(m[1] ? { text: m[1], word: m[1].toLowerCase() } : { text: m[2], word: null });
  }
  return out;
}

/** The answer and the two other choices in a random order. */
export function scoutChoices(report: ScoutReport, rand: () => number = Math.random): string[] {
  const c = [report.answer, ...report.others];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rand() * (i + 1)));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

/** What one battle remembers about its scout reports. Start a fresh one for every battle (and on Restart). */
export interface ScoutRun {
  shownWaves: number[];
}

export function newScoutRun(): ScoutRun {
  return { shownWaves: [] };
}

export type GapCard =
  | { kind: 'order'; order: BattleOrder; beforeWave: number }
  | { kind: 'scout'; report: ScoutReport; beforeWave: number };

/**
 * Call with every battle snapshot when no card is open. Returns the card to show now, or null. Like nextBattleOrder,
 * a card shows only in a calm moment, one at a time, and a gap that was missed shows at the next calm moment (oldest
 * first). A scout report whose wave has already started is skipped: it would be old news.
 */
export function nextGapCard(
  level: LevelConfig,
  snap: { phase: string; wave: number; difficulty: DifficultyId; bonusActive: boolean; locksReady?: boolean },
  orderRun: BattleOrderRun,
  scoutRun: ScoutRun,
  rand: () => number = Math.random
): GapCard | null {
  if (snap.phase !== 'build' && snap.phase !== 'between') return null;
  if (snap.bonusActive) return null;
  const nextWave = snap.wave + 1;
  const report = scoutReportFor(level, snap.difficulty, nextWave, false, Boolean(snap.locksReady));
  // An order owed from an earlier gap comes first. (A scout gap is never an order gap.)
  const owed = nextBattleOrder(level, snap, orderRun, rand);
  if (owed) return { kind: 'order', order: owed.order, beforeWave: owed.beforeWave };
  if (report && !scoutRun.shownWaves.includes(nextWave)) {
    scoutRun.shownWaves.push(nextWave);
    return { kind: 'scout', report, beforeWave: nextWave };
  }
  return null;
}

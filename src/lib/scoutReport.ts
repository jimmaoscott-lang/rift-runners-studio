// S-250 (Claude, Dec 15): the logic of the scout report card (docs/DESIGN.md section 23): which card a gap gets, what
// it pays, and how its words are split so each can be tapped. The card's look is src/components/ScoutReportCard.tsx.
// Copy this file exactly. Do not change a number without Claude.
import { DifficultyId, FORGE_CONFIG, getLevelWaves, LevelConfig } from '../data/level1';
import {
  BattleOrder,
  battleOrderAllowsSecondTry,
  BattleOrderResult,
  BattleOrderRun,
  nextBattleOrder,
  readingPayScale,
} from '../data/battleOrders';
import { ScoutReport, SCOUT_REPORTS } from '../data/scoutReports';
import {
  getGapExtra,
  getReadingExtrasRule,
  SCOUT_BONUS_WORD_EQ,
  SCOUT_QUESTION_WORD_EQ,
  SCOUT_READ_WORD_EQ,
  scoutBonusOn,
} from '../balance/readingExtras';

export { scoutBonusOn };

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

// ---------------------------------------------------------------------------------------------------------------
// S-302 (Claude, Dec 19): the scout report bonus, from W6-L2 Hangar Nine on (Mr. Scott's idea; pay Claude's call).
// After Ready the student picks Keep the report or Hide the report. Hidden: the report goes away and only the question
// and choices show. A first miss brings the report back ("Look back"), crosses out the wrong pick and gives one more
// chance. No timer, no mic, no typing. Copy exactly; do not change a number without Claude.
// ---------------------------------------------------------------------------------------------------------------

/** What a step of the bonus card pays. expertSecond = Expert's second try with the report showing (as today). */
export type ScoutBonusPayStep = 'ready' | 'show' | 'hide' | 'second' | 'miss' | 'expertSecond';

export function scoutBonusPay(level: LevelConfig, speakMode: boolean, step: ScoutBonusPayStep): number {
  const scale = readingPayScale(level);
  const clean = speakMode ? FORGE_CONFIG.speak : FORGE_CONFIG.real;
  const eq =
    step === 'miss'
      ? FORGE_CONFIG.real * FORGE_CONFIG.helpShare
      : step === 'expertSecond'
      ? FORGE_CONFIG.real * FORGE_CONFIG.expertSecondShare
      : SCOUT_BONUS_WORD_EQ[step] * clean;
  return Math.round(eq * scale);
}

/** The number on the Hide button: what hiding adds to a right answer (one Forge word: 27 with the mic in World 6). */
export function scoutHideBonus(level: LevelConfig, speakMode: boolean): number {
  return scoutBonusPay(level, speakMode, 'hide') - scoutBonusPay(level, speakMode, 'show');
}

export type ScoutBonusPhase = 'read' | 'choose' | 'question' | 'done';
export type ScoutBonusResult = 'show' | 'hide' | 'second' | 'miss' | 'expertSecond';

export interface ScoutBonusState {
  phase: ScoutBonusPhase;
  /** true after Hide the report. */
  hidden: boolean;
  /** true when a hidden report came back after a miss ("Look back"). */
  lookBack: boolean;
  /** Wrong picks so far (crossed out). */
  missed: string[];
  /** How the question ended; null until done. */
  result: ScoutBonusResult | null;
  /** Crystals paid on this card so far. */
  paid: number;
}

export type ScoutBonusAction =
  | { type: 'ready' }
  | { type: 'keep' }
  | { type: 'hide' }
  | { type: 'pick'; choice: string };

export function scoutBonusStart(): ScoutBonusState {
  return { phase: 'read', hidden: false, lookBack: false, missed: [], result: null, paid: 0 };
}

/** May the report text be seen now? Always, except after Hide until a miss brings it back. */
export function scoutReportVisible(st: ScoutBonusState): boolean {
  return !st.hidden || st.lookBack || st.phase === 'done';
}

/**
 * One step of the card. Returns the new state and the crystals to pay now (0 for none). Pure: the card calls it and
 * pays `pay` with onPay. Actions that do not fit the phase change nothing and pay nothing.
 */
export function scoutBonusAct(
  level: LevelConfig,
  speakMode: boolean,
  difficulty: DifficultyId,
  answer: string,
  st: ScoutBonusState,
  action: ScoutBonusAction
): { state: ScoutBonusState; pay: number } {
  const none = { state: st, pay: 0 };
  const pay = (step: ScoutBonusPayStep) => scoutBonusPay(level, speakMode, step);
  if (action.type === 'ready') {
    if (st.phase !== 'read') return none;
    const p = pay('ready');
    return { state: { ...st, phase: 'choose', paid: st.paid + p }, pay: p };
  }
  if (action.type === 'keep' || action.type === 'hide') {
    if (st.phase !== 'choose') return none;
    return { state: { ...st, phase: 'question', hidden: action.type === 'hide' }, pay: 0 };
  }
  if (st.phase !== 'question' || st.missed.includes(action.choice)) return none;
  const finish = (result: ScoutBonusResult, missedChoice?: string) => {
    const p = pay(result === 'expertSecond' ? 'expertSecond' : result);
    return {
      state: {
        ...st,
        phase: 'done' as const,
        result,
        missed: missedChoice ? [...st.missed, missedChoice] : st.missed,
        paid: st.paid + p,
      },
      pay: p,
    };
  };
  if (action.choice === answer) {
    if (st.hidden) return finish(st.missed.length ? 'second' : 'hide');
    return finish(st.missed.length ? 'expertSecond' : 'show');
  }
  // A wrong pick.
  if (st.missed.length === 0 && (st.hidden || battleOrderAllowsSecondTry(difficulty))) {
    return { state: { ...st, missed: [action.choice], lookBack: st.hidden }, pay: 0 };
  }
  return finish('miss', action.choice);
}

/** For the level record (S-302): did the student hide the report, and were they right on the first pick? */
export function scoutBonusRecord(st: ScoutBonusState): { hidden: boolean; firstRight: boolean } | null {
  if (st.phase !== 'done' || !st.result) return null;
  return { hidden: st.hidden, firstRight: st.result === 'hide' || st.result === 'show' };
}

const SCOUT_DARE_KEY = 'rift_runners_scout_dare_v1';

/** The dare message shows once per device, on the first bonus card. */
export function scoutDareSeen(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(SCOUT_DARE_KEY) === '1';
  } catch {
    return true;
  }
}

export function markScoutDareSeen(): void {
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(SCOUT_DARE_KEY, '1');
  } catch {
    // private mode: the message may show again; that is fine
  }
}

/** The card's words (every word can be tapped). The dare is also the directions clip (scout.dare.v1). */
export const SCOUT_BONUS_TEXT = {
  dare: 'You made it this far, so you get a new dare. Hide the report, then answer, and win a bonus. If you miss, the report will come back and you get one more chance.',
  dareEs:
    'Llegaste hasta aquí, así que tienes un nuevo reto. Oculta el informe, luego responde y gana un bono. Si fallas, el informe regresa y tienes una oportunidad más.',
  dareAudioId: 'scout.dare.v1',
  keep: 'Keep the report',
  keepEs: 'Quédate con el informe',
  hide: (bonus: number) => `Hide the report: +${bonus} bonus`,
  hideEs: (bonus: number) => `Oculta el informe: +${bonus} de bono`,
  lookBack: 'Look back',
  lookBackEs: 'Mira otra vez',
  oneMore: 'You get one more chance',
  oneMoreEs: 'Tienes una oportunidad más',
} as const;

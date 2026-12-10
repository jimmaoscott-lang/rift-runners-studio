// S-146 (Claude, Dec 10, 2026): battle orders. A short command the student reads between waves, then a check: the
// order comes back with one word hidden and the student taps the missing word (3 choices). Crystals only: an order
// never changes the battle, the Mega Forge streak, the Rift Locks, hero power charge or the words that bring a wave.
// The pay and the gaps match the Balance Lab rule (src/balance/readingExtras.ts, S-124), so the Lab and the game agree.
import { DifficultyId, FORGE_CONFIG, getLevelWaves, LevelConfig, LevelId } from './level1';
import { getGapExtra, getReadingExtrasRule, ORDER_WORD_EQ } from '../balance/readingExtras';

export interface BattleOrder {
  id: string;
  /** The order exactly as the student reads it. */
  text: string;
  /** The word hidden in the check (lower case; its first match in the order is hidden). */
  key: string;
  /** The two wrong choices. */
  others: [string, string];
}

// S-146 (Claude, Dec 10, 2026): World 3 battle orders, from docs/W3-ORDERS-AND-SEAL.md section 1 (48, checked
// decodable for W3-L5 with tools/word_plan/check_passages.py). key = the word hidden in the check; others = the two
// wrong choices. Do not change an order, key or choice without Claude.
export const W3_BATTLE_ORDERS: BattleOrder[] = [
  { id: 'w3o01', text: "Hold the bridge.", key: 'bridge', others: ['ridge', 'ledge'] },
  { id: 'w3o02', text: "Stop the troll at the gate.", key: 'gate', others: ['bend', 'ridge'] },
  { id: 'w3o03', text: "Lock the gate. Lock it twice.", key: 'twice', others: ['fast', 'back'] },
  { id: 'w3o04', text: "Set a Spike Pit at the bend.", key: 'bend', others: ['gate', 'cliff'] },
  { id: 'w3o05', text: "Spot the imp in the mist.", key: 'imp', others: ['troll', 'bat'] },
  { id: 'w3o06', text: "Strike it fast, then step back.", key: 'strike', others: ['smash', 'chase'] },
  { id: 'w3o07', text: "Smash the ice on the bridge.", key: 'ice', others: ['rock', 'stone'] },
  { id: 'w3o08', text: "Crush them at the ledge.", key: 'ledge', others: ['ridge', 'bridge'] },
  { id: 'w3o09', text: "Block the path with stone.", key: 'stone', others: ['rock', 'flame'] },
  { id: 'w3o10', text: "Trap the pack on the ledge.", key: 'trap', others: ['chase', 'stun'] },
  { id: 'w3o11', text: "Drive them back to the cliff.", key: 'cliff', others: ['gate', 'bend'] },
  { id: 'w3o12', text: "Stun the troll, then strike.", key: 'stun', others: ['trap', 'chase'] },
  { id: 'w3o13', text: "Hit the troll with flame.", key: 'flame', others: ['stone', 'rock'] },
  { id: 'w3o14', text: "Shake it off. Get back in line.", key: 'line', others: ['bend', 'ridge'] },
  { id: 'w3o15', text: "Scan the cliff on the left.", key: 'scan', others: ['spot', 'stun'] },
  { id: 'w3o16', text: "Chase them up the ridge.", key: 'ridge', others: ['bridge', 'ledge'] },
  { id: 'w3o17', text: "Fling a rock at the imp.", key: 'rock', others: ['stone', 'flame'] },
  { id: 'w3o18', text: "Slice them at the bridge.", key: 'slice', others: ['smash', 'crush'] },
  { id: 'w3o19', text: "Get set for the big one.", key: 'big', others: ['next', 'old'] },
  { id: 'w3o20', text: "That troll is huge. Hit it twice.", key: 'huge', others: ['wild', 'cold'] },
  { id: 'w3o21', text: "The imp is fast. Hit it fast.", key: 'imp', others: ['troll', 'bat'] },
  { id: 'w3o22', text: "Shut the gap on the left.", key: 'gap', others: ['gate', 'path'] },
  { id: 'w3o23', text: "Hold fast. Help is on the ridge.", key: 'help', others: ['ice', 'rock'] },
  { id: 'w3o24', text: "Stretch the line to the cliff.", key: 'stretch', others: ['split', 'strap'] },
  { id: 'w3o25', text: "Split them at the bend.", key: 'split', others: ['splash', 'slice'] },
  { id: 'w3o26', text: "Splash the path with flame.", key: 'splash', others: ['split', 'spring'] },
  { id: 'w3o27', text: "Strap in. It is time.", key: 'strap', others: ['step', 'spring'] },
  { id: 'w3o28', text: "Hold the ridge to the end.", key: 'end', others: ['gate', 'left'] },
  { id: 'w3o29', text: "Most of them will hit the left.", key: 'left', others: ['bridge', 'gate'] },
  { id: 'w3o30', text: "Find the gap and shut it.", key: 'find', others: ['mind', 'scan'] },
  { id: 'w3o31', text: "Mind the ice on the ridge.", key: 'mind', others: ['find', 'spot'] },
  { id: 'w3o32', text: "Not one of them will get past.", key: 'past', others: ['back', 'in'] },
  { id: 'w3o33', text: "Old plan. Trap them at the ledge.", key: 'old', others: ['cold', 'big'] },
  { id: 'w3o34', text: "Since the gate is shut, hold the bridge.", key: 'shut', others: ['cold', 'huge'] },
  { id: 'w3o35', text: "Strike the troll, then the imp.", key: 'imp', others: ['bat', 'rock'] },
  { id: 'w3o36', text: "The wind is cold. The line is strong.", key: 'cold', others: ['wild', 'fast'] },
  { id: 'w3o37', text: "Strong strike. Next one.", key: 'strong', others: ['nice', 'wild'] },
  { id: 'w3o38', text: "Nice strike. Get the next one.", key: 'nice', others: ['wild', 'strong'] },
  { id: 'w3o39', text: "Wild shot. Set up the next one.", key: 'wild', others: ['nice', 'strong'] },
  { id: 'w3o40', text: "Spring the trap.", key: 'spring', others: ['split', 'splash'] },
  { id: 'w3o41', text: "Scrape the ice off the bridge.", key: 'scrape', others: ['smash', 'crush'] },
  { id: 'w3o42', text: "Fling the stone off the ledge.", key: 'fling', others: ['block', 'smash'] },
  { id: 'w3o43', text: "Strike the bat on the wing.", key: 'bat', others: ['imp', 'troll'] },
  { id: 'w3o44', text: "Bolt the gate and hold it.", key: 'bolt', others: ['block', 'lock'] },
  { id: 'w3o45', text: "Spot the gap, then shut it.", key: 'spot', others: ['scan', 'find'] },
  { id: 'w3o46', text: "Pack them in at the bend.", key: 'pack', others: ['lock', 'block'] },
  { id: 'w3o47', text: "Kind of a mess. Hold the line.", key: 'kind', others: ['mind', 'find'] },
  { id: 'w3o48', text: "Hit the troll in the back.", key: 'back', others: ['gate', 'end'] },
];

/**
 * Which orders a level draws from. The boss level (Stormspire Keep) reviews the W3-L5 bank until its own boss
 * orders come with its level brief; every W3-L5 order decodes there too.
 */
export const BATTLE_ORDER_BANKS: Partial<Record<LevelId, BattleOrder[]>> = {
  'w3-l5': W3_BATTLE_ORDERS,
  'w3-l6': W3_BATTLE_ORDERS,
};

/**
 * Does the gap before wave `nextWave` get a battle order? Same rule as the Lab: 3 cards a level in World 3, spread
 * over the planned waves with the early gaps left free (on a 7-wave level: before Waves 3, 5 and 7). Never before
 * Wave 1, never in a Bonus Surge, never in waves past the planned count, never on a level with no order bank.
 */
export function battleOrderDue(
  level: LevelConfig,
  difficulty: DifficultyId,
  nextWave: number,
  bonusActive = false
): boolean {
  if (bonusActive || !BATTLE_ORDER_BANKS[level.id]) return false;
  const rule = getReadingExtrasRule(level);
  if (!rule) return false;
  const waveCount = Math.max(getLevelWaves(level, difficulty).length, level.minWaves);
  return getGapExtra(rule, nextWave, waveCount) === 'order';
}

/** Reading pay scale by world: 1 in Worlds 1 to 3, then x1.15 a world (Power Plan economy). */
export function readingPayScale(level: LevelConfig): number {
  const worldNum = Number(String(level.worldId).replace('w', '')) || 1;
  return worldNum >= 4 ? Math.pow(1.15, worldNum - 3) : 1;
}

export type BattleOrderResult = 'first' | 'second' | 'miss';

/**
 * Crystals for one order, like 1.5 Forge words (World 3: 27 with the mic on, 18 in Tap only, 9 for a right second
 * try on Expert, 5 for a miss). speakMode = the Forge is using the mic (the same test that makes a Forge word pay 18).
 */
export function battleOrderPay(
  level: LevelConfig,
  speakMode: boolean,
  result: BattleOrderResult
): number {
  const scale = readingPayScale(level);
  const base =
    result === 'first'
      ? speakMode
        ? FORGE_CONFIG.speak
        : FORGE_CONFIG.real
      : result === 'second'
      ? FORGE_CONFIG.real * FORGE_CONFIG.expertSecondShare
      : FORGE_CONFIG.real * FORGE_CONFIG.helpShare;
  return Math.round(ORDER_WORD_EQ * base * scale);
}

/** A wrong first pick gets a second try only on Expert, as in the Forge. */
export function battleOrderAllowsSecondTry(difficulty: DifficultyId): boolean {
  return difficulty === 'expert';
}

/**
 * Picks the next order: one this battle has not shown yet, at random. When every order has been shown, starts over.
 * Pass the ids already shown this battle.
 */
export function pickBattleOrder(
  level: LevelConfig,
  shownIds: readonly string[],
  rand: () => number = Math.random
): BattleOrder | null {
  const bank = BATTLE_ORDER_BANKS[level.id];
  if (!bank || bank.length === 0) return null;
  const fresh = bank.filter((o) => !shownIds.includes(o.id));
  const pool = fresh.length > 0 ? fresh : bank;
  return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))];
}

export interface BattleOrderToken {
  /** What to show: a word or the punctuation and space after it. */
  text: string;
  /** Lower-case word for tap-to-hear (the clip key), or null for punctuation and spaces. */
  word: string | null;
  /** True for the one word hidden in the check. */
  hidden: boolean;
}

/** Splits an order into words (each can be tapped to hear) and the text between them. Marks the hidden word. */
export function battleOrderTokens(order: BattleOrder): BattleOrderToken[] {
  const out: BattleOrderToken[] = [];
  let hiddenDone = false;
  const re = /([A-Za-z]+)|([^A-Za-z]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(order.text))) {
    if (m[1]) {
      const word = m[1].toLowerCase();
      const hidden = !hiddenDone && word === order.key;
      if (hidden) hiddenDone = true;
      out.push({ text: m[1], word, hidden });
    } else {
      out.push({ text: m[2], word: null, hidden: false });
    }
  }
  return out;
}

/** The three choices in a random order (the key and the two others). */
export function battleOrderChoices(order: BattleOrder, rand: () => number = Math.random): string[] {
  const c = [order.key, ...order.others];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rand() * (i + 1)));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

/** What one battle remembers about its orders. Start a fresh one for every battle (and on Restart). */
export interface BattleOrderRun {
  /** Waves whose gap already had its order (shown, answered or not). */
  shownWaves: number[];
  /** Order ids already shown this battle (no repeats until the bank runs out). */
  shownIds: string[];
}

export function newBattleOrderRun(): BattleOrderRun {
  return { shownWaves: [], shownIds: [] };
}

/**
 * Call with every battle snapshot. Returns the order to show now, or null. An order shows only in a calm moment
 * (the build or between phase, never during a wave), one at a time. If a wave started so fast that its gap was
 * missed, that order shows at the next calm moment, so a battle always gets its 3 orders. The order is marked as
 * shown in `run` when it is returned, so the same gap never shows twice; keep the returned order on screen until
 * the student answers it.
 */
export function nextBattleOrder(
  level: LevelConfig,
  snap: { phase: string; wave: number; difficulty: DifficultyId; bonusActive: boolean },
  run: BattleOrderRun,
  rand: () => number = Math.random
): { order: BattleOrder; beforeWave: number } | null {
  if (snap.phase !== 'build' && snap.phase !== 'between') return null;
  if (snap.bonusActive) return null;
  for (let w = 2; w <= snap.wave + 1; w++) {
    if (run.shownWaves.includes(w) || !battleOrderDue(level, snap.difficulty, w)) continue;
    const order = pickBattleOrder(level, run.shownIds, rand);
    if (!order) return null;
    run.shownWaves.push(w);
    run.shownIds.push(order.id);
    return { order, beforeWave: w };
  }
  return null;
}

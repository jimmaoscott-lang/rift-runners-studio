// S-148 (Claude, Dec 10, 2026): the crystal limit (Mr. Scott's decision, Dec 10).
// At 1,000 crystals or more the whole Rune Forge closes (mic and tap) and reopens as soon as the student drops
// below 1,000. Rewards always pay in full (no clamping), so a balance can pass 1,000. If nothing is left to buy,
// the Forge stays open and words pay no crystals, so locks can still fill and the Final Wave can still come.
// The same rule paused or unpaused. Do not change these numbers or rules without Claude.

export const CRYSTAL_LIMIT = 1000;

/** open: the Forge works as usual. full: the Forge is closed. noPay: the Forge is open but words pay 0. */
export type ForgeCrystalState = 'open' | 'full' | 'noPay';

/** anythingToBuy is only called at or above the limit (it can scan the map). */
export function forgeCrystalState(crystals: number, anythingToBuy: () => boolean): ForgeCrystalState {
  if (crystals < CRYSTAL_LIMIT) return 'open';
  return anythingToBuy() ? 'full' : 'noPay';
}

/** Crystals a Forge word pays in this state (rule 4: nothing to buy pays 0). */
export function forgeWordPay(amount: number, state: ForgeCrystalState): number {
  return state === 'noPay' ? 0 : amount;
}

export const CRYSTALS_FULL_MESSAGE = 'Crystals full! Build or upgrade to earn more.';
export const CRYSTALS_FULL_MESSAGE_ES = '¡Cristales llenos! Construye o mejora para ganar más.';
export const NOTHING_TO_BUY_LINE = 'Nothing left to buy. Words still fill your locks.';
export const NOTHING_TO_BUY_LINE_ES = 'No queda nada que comprar. Las palabras aún llenan tus candados.';

// S-449 (Claude, Dec 25): the phrases of the phrase cards, by level (docs/W8-L1-ORDERS.md in the director's repo). word: the word of the
// level that is in the phrase; the phrase counts toward that word's Rift Lock. others: the two wrong phrases a student hears in tap
// mode. Each one changes a single word. Every phrase has its own recorded clip, named by its text.
// Do not add, drop or change a phrase without Claude.

export interface PhraseEntry {
  id: string;
  word: string;
  text: string;
  others: [string, string];
}

export const PHRASE_LINE = 'Read the words in one group, the way you would say them.';
export const PHRASE_LINE_ES = 'Lee las palabras juntas, en un solo grupo, como las dices al hablar.';

export const W8_L1_PHRASES: PhraseEntry[] = [
  { id: 'w8p01', word: 'connect', text: 'connect the two roads', others: ['inspect the two roads', 'connect the two runes'] },
  { id: 'w8p02', word: 'concrete', text: 'a concrete wall', others: ['a complete wall', 'a concrete well'] },
  { id: 'w8p03', word: 'complete', text: 'complete the last wave', others: ['compare the last wave', 'complete the lost wave'] },
  { id: 'w8p04', word: 'compare', text: 'compare each scout report', others: ['prepare each scout report', 'compare each short report'] },
  { id: 'w8p05', word: 'invisible', text: 'an invisible beast', others: ['an incredible beast', 'an invisible blast'] },
  { id: 'w8p06', word: 'inspect', text: 'inspect the dark crack', others: ['expect the dark crack', 'inspect the dark track'] },
  { id: 'w8p07', word: 'impossible', text: 'an impossible jump', others: ['an invisible jump', 'an impossible job'] },
  { id: 'w8p08', word: 'impact', text: 'the impact of a blast', others: ['the impulse of a blast', 'the impact of a beast'] },
  { id: 'w8p09', word: 'extend', text: 'extend the ion beam', others: ['expand the ion beam', 'extend the iron beam'] },
  { id: 'w8p10', word: 'explode', text: 'explode near the camp', others: ['exhale near the camp', 'explode near the cliff'] },
  { id: 'w8p11', word: 'subway', text: 'a subway under the camp', others: ['a submarine under the camp', 'a subway under the ramp'] },
  { id: 'w8p12', word: 'submerge', text: 'submerge the low road', others: ['submit the low road', 'submerge the long road'] },
  { id: 'w8p13', word: 'intercept', text: 'intercept the last wraith', others: ['interrupt the last wraith', 'intercept the lost wraith'] },
  { id: 'w8p14', word: 'intersect', text: 'intersect at the camp', others: ['interlock at the camp', 'intersect at the lamp'] },
  { id: 'w8p15', word: 'transport', text: 'transport a big cannon', others: ['transform a big cannon', 'transport a bent cannon'] },
  { id: 'w8p16', word: 'transmit', text: 'transmit the next report', others: ['translate the next report', 'transmit the new report'] },
];

export const PHRASE_BANKS: Record<string, PhraseEntry[]> = {
  'w8-l1': W8_L1_PHRASES,
};

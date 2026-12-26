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

// S-466 (Claude, Dec 26): Null Field (docs/W8-L2-ORDERS.md in the director's repo).
export const W8_L2_PHRASES: PhraseEntry[] = [
  { id: 'w8q01', word: 'telescope', text: 'a telescope on the wall', others: ['a telephone on the wall', 'a telescope on the hill'] },
  { id: 'w8q02', word: 'telegram', text: 'a telegram for the camp', others: ['a telegraph for the camp', 'a telegram for the crew'] },
  { id: 'w8q03', word: 'automatic', text: 'an automatic gate lock', others: ['an electric gate lock', 'an automatic gate latch'] },
  { id: 'w8q04', word: 'autograph', text: 'autograph the last scout report', others: ['photograph the last scout report', 'autograph the last scout record'] },
  { id: 'w8q05', word: 'photon', text: 'a photon hits each beast', others: ['a spark hits each beast', 'a photon hits each knight'] },
  { id: 'w8q06', word: 'photograph', text: 'photograph the knight up close', others: ['telegraph the knight up close', 'photograph the knight up high'] },
  { id: 'w8q07', word: 'microscope', text: 'a microscope in the tent', others: ['a microphone in the tent', 'a microscope in the tank'] },
  { id: 'w8q08', word: 'microphone', text: 'speak into the microphone', others: ['shout into the microphone', 'speak into the telephone'] },
  { id: 'w8q09', word: 'biology', text: 'the biology of a swarm', others: ['the geology of a swarm', 'the biology of a storm'] },
  { id: 'w8q10', word: 'geography', text: 'geography of the null zone', others: ['geometry of the null zone', 'geography of the next zone'] },
  { id: 'w8q11', word: 'bionic', text: 'a bionic arm of steel', others: ['a biometric arm of steel', 'a bionic arm of stone'] },
  { id: 'w8q12', word: 'ecology', text: 'the ecology of the rift', others: ['the geology of the rift', 'the ecology of the reef'] },
  { id: 'w8q13', word: 'graph', text: 'graph the wave speed', others: ['check the wave speed', 'graph the wave size'] },
  { id: 'w8q14', word: 'thermometer', text: 'a thermometer in the wind', others: ['a speedometer in the wind', 'a thermometer in the wave'] },
  { id: 'w8q15', word: 'kilometer', text: 'one kilometer from the camp', others: ['one centimeter from the camp', 'one kilometer from the cliff'] },
  { id: 'w8q16', word: 'diameter', text: 'diameter of the blast ring', others: ['perimeter of the blast ring', 'diameter of the blast zone'] },
];

export const PHRASE_BANKS: Record<string, PhraseEntry[]> = {
  'w8-l1': W8_L1_PHRASES,
  'w8-l2': W8_L2_PHRASES,
};

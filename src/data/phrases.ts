// S-449 (Claude, Dec 25): the phrases of the phrase cards, by level (docs/W8-L1-ORDERS.md in the director's repo). word: the word of the
// level that is in the phrase; the phrase counts toward that word's Rift Lock. others: the two wrong phrases a student hears in tap
// mode. Each one changes a single word. Every phrase has its own recorded clip, named by its text.
// Do not add, drop or change a phrase without Claude.

export interface PhraseEntry {
  id: string;
  word: string;
  text: string;
  others: [string, string];
  /** S-479: a sentence card. text and others are whole sentences with a capital letter and their marks. */
  mark?: SentenceMark;
}

// S-479 (Claude, Dec 27): sentence cards, from World 8 Level 3 (docs/W8-L3-ORDERS.md in the director's repo). The marks are taught and
// never scored. A sentence card shows the line for its own mark in place of the phrase line; a comma card also ends with a period, so
// it shows both. New Spanish lines for the Spanish teacher review. Do not change a line without Claude.
export type SentenceMark = 'comma' | 'question' | 'exclamation' | 'quote';
export interface MarkLine {
  id: string;
  line: string;
  es: string;
}
const PERIOD_LINE: MarkLine = {
  id: 'rule.mark_period.v1',
  line: 'A period ends a sentence. Stop, and let your voice drop.',
  es: 'Igual que el punto en español.',
};
export const MARK_LINES: Record<SentenceMark, MarkLine[]> = {
  comma: [
    {
      id: 'rule.mark_comma.v1',
      line: 'A comma is a short pause. Do not stop.',
      es: 'Igual que la coma en español.',
    },
    PERIOD_LINE,
  ],
  question: [
    {
      id: 'rule.mark_question.v1',
      line: 'A question mark ends a question. Let your voice go up at the end.',
      es: 'En español la pregunta empieza con ¿. En inglés la marca va solo al final, así que mira el final antes de leer.',
    },
  ],
  exclamation: [
    {
      id: 'rule.mark_exclamation.v1',
      line: 'An exclamation mark shows a strong feeling. Read it with a strong voice.',
      es: 'En español empieza con ¡. En inglés va solo al final.',
    },
  ],
  quote: [
    {
      id: 'rule.mark_quote.v1',
      line: 'Quotation marks hold the exact words that a person said. Read them the way that person would say them.',
      es: 'En español el diálogo se escribe muchas veces con raya. En inglés se usan comillas.',
    },
  ],
};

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

// S-480 (Claude, Dec 27): Hydra Pools sentence cards (docs/W8-L3-ORDERS.md in the director's repo). Four for each lock, one of each mark.
export const W8_L3_SENTENCES: PhraseEntry[] = [
  { id: 'w8s01', word: 'inspect', mark: 'comma', text: "Inspect the road, then build.", others: ["Cross the road, then build.", "Inspect the road, then rest."] },
  { id: 'w8s02', word: 'confirm', mark: 'question', text: "Will you confirm the report?", others: ["Can you confirm the report?", "Will you confirm the impact?"] },
  { id: 'w8s03', word: 'impossible', mark: 'exclamation', text: "That jump is impossible!", others: ["That plan is impossible!", "That jump is invisible!"] },
  { id: 'w8s04', word: 'complain', mark: 'quote', text: "\"Do not complain,\" she said.", others: ["\"Can not complain,\" she said.", "\"Do not complain,\" she joked."] },
  { id: 'w8s05', word: 'transmit', mark: 'comma', text: "Transmit the report, then wait.", others: ["Translate the report, then wait.", "Transmit the report, then sleep."] },
  { id: 'w8s06', word: 'intercept', mark: 'question', text: "Can we intercept the swarm?", others: ["Did we intercept the swarm?", "Can we intercept the hydra?"] },
  { id: 'w8s07', word: 'subtract', mark: 'exclamation', text: "Subtract the cost first!", others: ["Check the cost first!", "Subtract the cost now!"] },
  { id: 'w8s08', word: 'explain', mark: 'quote', text: "\"Explain it,\" the captain said.", others: ["\"Transmit it,\" the captain said.", "\"Explain it,\" the captain groaned."] },
  { id: 'w8s09', word: 'telephone', mark: 'comma', text: "Telephone the camp, then hide.", others: ["Photograph the camp, then hide.", "Telephone the camp, then run."] },
  { id: 'w8s10', word: 'photograph', mark: 'question', text: "Did you take that photograph?", others: ["Can you take that photograph?", "Did you take that telescope?"] },
  { id: 'w8s11', word: 'microscope', mark: 'exclamation', text: "My microscope is wet!", others: ["My telescope is wet!", "My microscope is safe!"] },
  { id: 'w8s12', word: 'autograph', mark: 'quote', text: "\"Autograph this,\" the scout joked.", others: ["\"Photograph this,\" the scout joked.", "\"Autograph this,\" the scout said."] },
  { id: 'w8s13', word: 'graph', mark: 'comma', text: "Graph the wave, then plan.", others: ["Check the wave, then plan.", "Graph the wave, then eat."] },
  { id: 'w8s14', word: 'biography', mark: 'question', text: "Did you write a biography?", others: ["Can you write a biography?", "Did you write a telegram?"] },
  { id: 'w8s15', word: 'thermometer', mark: 'exclamation', text: "The thermometer just broke!", others: ["The odometer just broke!", "The thermometer just fell!"] },
  { id: 'w8s16', word: 'biology', mark: 'quote', text: "\"I like biology,\" he said.", others: ["\"We like biology,\" he said.", "\"I like biology,\" he whispered."] },
];

export const PHRASE_BANKS: Record<string, PhraseEntry[]> = {
  'w8-l1': W8_L1_PHRASES,
  'w8-l2': W8_L2_PHRASES,
  'w8-l3': W8_L3_SENTENCES,
};

// S-501 (Claude, Dec 27): passage cards, from World 8 Level 4 (docs/W8-L4-ORDERS.md in the director's repo). A passage is three
// sentences, 18 to 26 words, and it is read three times in a battle. word: the word of the level that names the passage's Rift Lock.
// questions: one for each read, for the tap path. sentence counts from 1; the card shows that sentence with the answer taken out.
// The whole passage has one recorded clip in the ui pack: passage.<id>.v1. Do not add, drop or change a line without Claude.

export interface PassageQuestion {
  sentence: 1 | 2 | 3;
  answer: string;
  others: [string, string];
}

export interface PassageEntry {
  id: string;
  word: string;
  sentences: [string, string, string];
  questions: [PassageQuestion, PassageQuestion, PassageQuestion];
}

export interface PassageLine {
  id: string;
  line: string;
  es: string;
}

/** What each read is for. */
export const PASSAGE_READ_LINES: [PassageLine, PassageLine, PassageLine] = [
  { id: 'rule.passage_read1.v1', line: 'First read. Get each word.', es: 'Primera lectura. Lee bien cada palabra.' },
  { id: 'rule.passage_read2.v1', line: 'Second read. Keep the words and follow the marks.', es: 'Segunda lectura. Lee bien las palabras y sigue los signos.' },
  { id: 'rule.passage_read3.v1', line: 'Third read. Make it sound like speaking.', es: 'Tercera lectura. Haz que suene como cuando hablas.' },
];

/** The rule card "Read it again". Never a lock. */
export const READ_AGAIN: PassageLine & { title: string } = {
  id: 'rule.read_again.v1',
  title: 'Read it again',
  line: 'Good readers go back. The first read is for the words. The next read is for the sense and the sound.',
  es: 'Leer otra vez no es empezar de cero. Cada lectura sale mejor.',
};

// S-502 (Claude, Dec 27): Blackout Hollow. Two passages for each lock, and each kind of mark in four of the eight.
export const W8_L4_PASSAGES: PassageEntry[] = [
  {
    id: 'w8h01',
    word: 'telegraph',
    sentences: [
      "A scout sent a plan by telegraph at dawn.",
      "Did the captain confirm it?",
      "Yes, and the crew will construct a nova by the road.",
    ],
    questions: [
      { sentence: 1, answer: 'dawn', others: ['noon', 'dusk'] },
      { sentence: 3, answer: 'road', others: ['camp', 'rift'] },
      { sentence: 2, answer: 'confirm', others: ['change', 'drop'] },
    ],
  },
  {
    id: 'w8h02',
    word: 'telepathy',
    sentences: [
      "The scouts have no telepathy.",
      "\"Then communicate with a flag!\" the captain said.",
      "Now each scout on the rim can connect with the camp.",
    ],
    questions: [
      { sentence: 2, answer: 'flag', others: ['lamp', 'horn'] },
      { sentence: 1, answer: 'telepathy', others: ['telegraph', 'telescope'] },
      { sentence: 3, answer: 'rim', others: ['road', 'floor'] },
    ],
  },
  {
    id: 'w8h03',
    word: 'inhabit',
    sentences: [
      "Moths inhabit the floor of the hollow, and they jam any tower close by.",
      "One jammed the microchip in my camera!",
      "Now my report is incomplete.",
    ],
    questions: [
      { sentence: 1, answer: 'floor', others: ['rim', 'slope'] },
      { sentence: 3, answer: 'report', others: ['map', 'plan'] },
      { sentence: 2, answer: 'camera', others: ['radar', 'truck'] },
    ],
  },
  {
    id: 'w8h04',
    word: 'photography',
    sentences: [
      "The scout took up photography on the rim.",
      "\"Did you include the drake?\" the captain asked.",
      "The scout held up a print of one impolite drake.",
    ],
    questions: [
      { sentence: 2, answer: 'include', others: ['catch', 'feed'] },
      { sentence: 1, answer: 'photography', others: ['geography', 'zoology'] },
      { sentence: 3, answer: 'impolite', others: ['sleepy', 'tiny'] },
    ],
  },
  {
    id: 'w8h05',
    word: 'subzero',
    sentences: [
      "It is subzero in the hollow at night.",
      "\"Expect moths at dusk,\" the biologist said.",
      "They wake when the floor cools, and they come in swarms.",
    ],
    questions: [
      { sentence: 3, answer: 'swarms', others: ['pairs', 'waves'] },
      { sentence: 2, answer: 'biologist', others: ['captain', 'scout'] },
      { sentence: 1, answer: 'subzero', others: ['quiet', 'dark'] },
    ],
  },
  {
    id: 'w8h06',
    word: 'biofuel',
    sentences: [
      "The camp trucks run on biofuel.",
      "Can the scouts explore the hollow and extend the map?",
      "A moth swarm is in the tank!",
    ],
    questions: [
      { sentence: 1, answer: 'biofuel', others: ['steam', 'gas'] },
      { sentence: 3, answer: 'tank', others: ['tent', 'cab'] },
      { sentence: 2, answer: 'map', others: ['road', 'trail'] },
    ],
  },
  {
    id: 'w8h07',
    word: 'translucent',
    sentences: [
      "A glass drake has translucent plates, so no beam can hurt it.",
      "Did the altimeter show how high it flies?",
      "Yes, the scout graphed each trip.",
    ],
    questions: [
      { sentence: 1, answer: 'beam', others: ['dart', 'bolt'] },
      { sentence: 2, answer: 'high', others: ['fast', 'far'] },
      { sentence: 3, answer: 'trip', others: ['wave', 'pack'] },
    ],
  },
  {
    id: 'w8h08',
    word: 'infographic',
    sentences: [
      "The scout drew an infographic of the hollow.",
      "\"Translate it for me!\" the captain said.",
      "The graphics had no words at all.",
    ],
    questions: [
      { sentence: 3, answer: 'words', others: ['lines', 'numbers'] },
      { sentence: 1, answer: 'hollow', others: ['camp', 'rift'] },
      { sentence: 2, answer: 'translate', others: ['copy', 'hold'] },
    ],
  },
];

export const PASSAGE_BANKS: Record<string, PassageEntry[]> = {
  'w8-l4': W8_L4_PASSAGES,
};

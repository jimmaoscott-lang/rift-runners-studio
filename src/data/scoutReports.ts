// S-247 (Claude, Dec 15): scout reports (docs/DESIGN.md section 23). A card between waves that names the creature
// kinds of the next wave, in the order they come, then asks which one comes first. Text source: docs/W5-L2-ORDERS.md
// in the director's repo. Copy this file exactly. Do not change a word, answer or choice without Claude.

export interface ScoutReport {
  id: string;
  /** The wave this report is about: the card shows in the gap before it. */
  wave: number;
  /** S-280: a second report for the same wave, shown when the Rift Locks are full, so the boss is coming. */
  final?: boolean;
  /** The report exactly as the student reads it. */
  text: string;
  /** S-292: this report's own question (from World 6). Without one the card asks SCOUT_QUESTION. */
  question?: string;
  /** S-292: the Spanish line shown under the question when Spanish help is on. */
  questionEs?: string;
  /** The right answer to the question (SCOUT_QUESTION: the word for the kind that comes first). */
  answer: string;
  /** The two wrong choices: other kinds, in the same wave unless the question asks which one will not come. */
  others: [string, string];
  /** Creature ids in the order the report names them, for the pictures shown after the answer. */
  named: string[];
}

export const SCOUT_QUESTION = 'What will come first?';

/** The creature each answer word stands for. */
export const SCOUT_CREATURE: Record<string, string> = {
  slug: 'magmaslug',
  imp: 'ashimp',
  drake: 'lavadrake',
  mite: 'cinderswarm',
  brute: 'barnaclebrute',
  // S-257: World 5 Level 3.
  knight: 'obsidianknight',
  shade: 'smokephantom',
  // S-271: World 5 Level 4.
  beast: 'rockcharger',
  hound: 'emberhound',
  // S-280: World 5 Level 5.
  blaze: 'fireelemental',
  lord: 'ashtitan',
  // S-292: World 6 Level 1.
  wing: 'skyglider',
  bot: 'hoverbot',
  rock: 'rockcharger',
};

export const SCOUT_REPORTS: Record<string, ScoutReport[]> = {
  'w5-l2': [
    { id: 'w5s02', wave: 2, answer: 'slug', others: ['imp', 'drake'],
      text: 'First up is the slug. Then come the quick beast, the imp, the drake and the brute. A new beast is at the back.',
      named: ['magmaslug', 'tiderunner', 'ashimp', 'lavadrake', 'barnaclebrute'] },
    { id: 'w5s03', wave: 3, answer: 'mite', others: ['drake', 'imp'],
      text: 'The scout saw the mite herd first. Then come the drake, the quick beast, the brute, the float beast and the imp.',
      named: ['cinderswarm', 'lavadrake', 'tiderunner', 'barnaclebrute', 'jellydrifter', 'ashimp'] },
    { id: 'w5s04', wave: 4, answer: 'drake', others: ['slug', 'mite'],
      text: 'First up is the drake. Then come the slug, the mite herd, the float beast, the quick beast, the brute and the imp.',
      named: ['lavadrake', 'magmaslug', 'cinderswarm', 'jellydrifter', 'tiderunner', 'barnaclebrute', 'ashimp'] },
    { id: 'w5s05', wave: 5, answer: 'slug', others: ['brute', 'imp'],
      text: 'First up is the slug. Next are the brute, the drake, the mite herd, the float beast, the imp and the quick beast.',
      named: ['magmaslug', 'barnaclebrute', 'lavadrake', 'cinderswarm', 'jellydrifter', 'ashimp', 'tiderunner'] },
    { id: 'w5s06', wave: 6, answer: 'imp', others: ['drake', 'slug'],
      text: 'First up is the imp flock. Then come the drake, the mite herd, the float beast, the quick beast, the brute and the slug.',
      named: ['ashimp', 'lavadrake', 'cinderswarm', 'jellydrifter', 'tiderunner', 'barnaclebrute', 'magmaslug'] },
    { id: 'w5s07', wave: 7, answer: 'drake', others: ['mite', 'brute'],
      text: 'The drake will burst out first! The mite herd, the brute, the slug, the float beast, the quick beast and the imp come next.',
      named: ['lavadrake', 'cinderswarm', 'barnaclebrute', 'magmaslug', 'jellydrifter', 'tiderunner', 'ashimp'] },
  ],
  // S-257 (Claude, Dec 16): Obsidian Hall. Text source: docs/W5-L3-ORDERS.md.
  'w5-l3': [
    { id: 'w5t02', wave: 2, answer: 'imp', others: ['drake', 'knight'],
      text: 'First up is the imp flock. Then come the drake, the mite herd and the knight. A new beast is at the back.',
      named: ['ashimp', 'lavadrake', 'cinderswarm', 'obsidianknight'] },
    { id: 'w5t03', wave: 3, answer: 'shade', others: ['knight', 'mite'],
      text: 'The scout saw the shade first. Then come the knight, the slug, the imp, the drake and the mite herd.',
      named: ['smokephantom', 'obsidianknight', 'magmaslug', 'ashimp', 'lavadrake', 'cinderswarm'] },
    { id: 'w5t04', wave: 4, answer: 'knight', others: ['slug', 'shade'],
      text: 'First up is the knight. Then come the slug, the shade, the mite herd, the drake and the imp.',
      named: ['obsidianknight', 'magmaslug', 'smokephantom', 'cinderswarm', 'lavadrake', 'ashimp'] },
    { id: 'w5t05', wave: 5, answer: 'mite', others: ['knight', 'drake'],
      text: 'The mite herd will rush out first! The knight, the shade, the drake, the slug and the imp come next.',
      named: ['cinderswarm', 'obsidianknight', 'smokephantom', 'lavadrake', 'magmaslug', 'ashimp'] },
    { id: 'w5t06', wave: 6, answer: 'drake', others: ['shade', 'slug'],
      text: 'First up is the drake. Next are the shade, the knight, the imp flock, the slug and the mite herd.',
      named: ['lavadrake', 'smokephantom', 'obsidianknight', 'ashimp', 'magmaslug', 'cinderswarm'] },
    { id: 'w5t07', wave: 7, answer: 'knight', others: ['shade', 'mite'],
      text: 'The knight will march out first. The shade, the drake, the mite herd, the slug and the imp come next.',
      named: ['obsidianknight', 'smokephantom', 'lavadrake', 'cinderswarm', 'magmaslug', 'ashimp'] },
  ],
  // S-271 (Claude, Dec 17): Charger Ridge. Text source: docs/W5-L4-ORDERS.md.
  'w5-l4': [
    { id: 'w5u02', wave: 2, answer: 'mite', others: ['knight', 'beast'],
      text: 'First up is the mite herd. Then come the knight, the shade and the rock beast. A new beast is at the back.',
      named: ['cinderswarm', 'obsidianknight', 'smokephantom', 'rockcharger'] },
    { id: 'w5u03', wave: 3, answer: 'beast', others: ['hound', 'drake'],
      text: 'The scout saw the rock beast first. Then come the hound pack, the drake, the mite herd, the knight and the shade.',
      named: ['rockcharger', 'emberhound', 'lavadrake', 'cinderswarm', 'obsidianknight', 'smokephantom'] },
    { id: 'w5u04', wave: 4, answer: 'hound', others: ['beast', 'shade'],
      text: 'First up is the hound pack. Then come the rock beast, the shade, the drake, the mite herd and the knight.',
      named: ['emberhound', 'rockcharger', 'smokephantom', 'lavadrake', 'cinderswarm', 'obsidianknight'] },
    { id: 'w5u05', wave: 5, answer: 'shade', others: ['beast', 'knight'],
      text: 'The shade will slip out first! The rock beast, the hound pack, the knight, the mite herd and the drake come next.',
      named: ['smokephantom', 'rockcharger', 'emberhound', 'obsidianknight', 'cinderswarm', 'lavadrake'] },
    { id: 'w5u06', wave: 6, answer: 'knight', others: ['hound', 'drake'],
      text: 'First up is the knight. Next are the hound pack, the rock beast, the drake, the shade and the mite herd.',
      named: ['obsidianknight', 'emberhound', 'rockcharger', 'lavadrake', 'smokephantom', 'cinderswarm'] },
    { id: 'w5u07', wave: 7, answer: 'beast', others: ['hound', 'mite'],
      text: 'The rock beast will charge out first. The hound pack, the shade, the knight, the drake and the mite herd come next.',
      named: ['rockcharger', 'emberhound', 'smokephantom', 'obsidianknight', 'lavadrake', 'cinderswarm'] },
  ],
  // S-280 (Claude, Dec 17): Titan Forge. Text source: docs/W5-L5-ORDERS-AND-SEAL.md.
  'w5-l5': [
    { id: 'w5v02', wave: 2, answer: 'slug', others: ['shade', 'imp'],
      text: 'First up is the slug. Then come the shade, the hound pack and the blaze. The imp is at the back.',
      named: ['magmaslug', 'smokephantom', 'emberhound', 'fireelemental', 'ashimp'] },
    { id: 'w5v03', wave: 3, answer: 'beast', others: ['blaze', 'knight'],
      text: 'The scout saw the rock beast first. Then come the blaze, the drake, the hound pack and the knight.',
      named: ['rockcharger', 'fireelemental', 'lavadrake', 'emberhound', 'obsidianknight'] },
    { id: 'w5v04', wave: 4, answer: 'shade', others: ['slug', 'mite'],
      text: 'The shade will slip out first! The blaze, the slug and the mite herd come next.',
      named: ['smokephantom', 'fireelemental', 'magmaslug', 'cinderswarm'] },
    { id: 'w5v05', wave: 5, answer: 'knight', others: ['blaze', 'imp'],
      text: 'First up is the knight. Next are the blaze, the rock beast, the hound pack and the imp.',
      named: ['obsidianknight', 'fireelemental', 'rockcharger', 'emberhound', 'ashimp'] },
    { id: 'w5v06', wave: 6, answer: 'drake', others: ['shade', 'mite'],
      text: 'The drake will soar out first. The blaze, the shade, the slug and the mite herd come next.',
      named: ['lavadrake', 'fireelemental', 'smokephantom', 'magmaslug', 'cinderswarm'] },
    { id: 'w5v07', wave: 7, answer: 'blaze', others: ['knight', 'drake'],
      text: 'First up is the blaze. The knight, the rock beast, the hound pack and the drake come next.',
      named: ['fireelemental', 'obsidianknight', 'rockcharger', 'emberhound', 'lavadrake'] },
    { id: 'w5v07b', wave: 7, final: true, answer: 'lord', others: ['blaze', 'drake'],
      text: 'The forge lord will rise first! The blaze, the knight, the rock beast, the hound pack and the drake come next.',
      named: ['ashtitan', 'fireelemental', 'obsidianknight', 'rockcharger', 'emberhound', 'lavadrake'] },
  ],
  // S-292 (Claude, Dec 18): Skyport Docks. Text source: docs/W6-L1-ORDERS.md. World 6 asks about order (sequence), and
  // each report asks its own question; no two reports in a row ask the same kind. The text never opens with the answer
  // and never says "first" or "last".
  'w6-l1': [
    { id: 'w6s02', wave: 2, question: 'What will come last?', questionEs: '¿Qué va a venir al final?',
      answer: 'bot', others: ['wing', 'hound'],
      text: 'The wing will glide in to start this wave. The hound pack and the blaze beast will run in next. A new bot will hum in at the end.',
      named: ['skyglider', 'emberhound', 'fireelemental', 'hoverbot'] },
    { id: 'w6s03', wave: 3, question: 'What will the shade follow?', questionEs: '¿Qué va a venir justo antes de «the shade»?',
      answer: 'hound', others: ['bot', 'wing'],
      text: 'The bot will lead this wave. Then the wing will glide in, and the hound pack will run in next. The shade will slip in at the end.',
      named: ['hoverbot', 'skyglider', 'emberhound', 'smokephantom'] },
    { id: 'w6s04', wave: 4, question: 'What will not come in this wave?', questionEs: '¿Qué no va a venir en esta ola?',
      answer: 'shade', others: ['wing', 'bot'],
      text: 'The rock beast will charge out to start. The wing and then the bot come next. The blaze beast is at the back.',
      named: ['rockcharger', 'skyglider', 'hoverbot', 'fireelemental'] },
    { id: 'w6s05', wave: 5, question: 'What will follow the bot?', questionEs: '¿Qué va a venir justo después de «the bot»?',
      answer: 'hound', others: ['shade', 'wing'],
      text: 'The wing will come at the back of this wave. The shade will slip out to start it. Then the bot will lead the hound pack in.',
      named: ['smokephantom', 'hoverbot', 'emberhound', 'skyglider'] },
    { id: 'w6s06', wave: 6, question: 'What will the rock beast follow?', questionEs: '¿Qué va a venir justo antes de «the rock beast»?',
      answer: 'bot', others: ['wing', 'hound'],
      text: 'The blaze beast will lead this wave. The wing will glide in next, and the bot will follow it. Then the rock beast will charge, and the hound pack will run in at the end.',
      named: ['fireelemental', 'skyglider', 'hoverbot', 'rockcharger', 'emberhound'] },
    { id: 'w6s07', wave: 7, question: 'What will follow the shade?', questionEs: '¿Qué va a venir justo después de «the shade»?',
      answer: 'rock', others: ['bot', 'blaze'],
      text: 'The hound pack will be at the end of this wave. The wing will glide in to start, and the bot will follow it. Then come the shade, the rock beast and the blaze beast.',
      named: ['skyglider', 'hoverbot', 'smokephantom', 'rockcharger', 'fireelemental', 'emberhound'] },
  ],
};

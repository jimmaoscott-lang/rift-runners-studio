// S-247 (Claude, Dec 15): scout reports (docs/DESIGN.md section 23). A card between waves that names the creature
// kinds of the next wave, in the order they come, then asks which one comes first. Text source: docs/W5-L2-ORDERS.md
// in the director's repo. Copy this file exactly. Do not change a word, answer or choice without Claude.

export interface ScoutReport {
  id: string;
  /** The wave this report is about: the card shows in the gap before it. */
  wave: number;
  /** The report exactly as the student reads it. */
  text: string;
  /** The right answer to SCOUT_QUESTION: the word for the kind that comes first. */
  answer: string;
  /** The two wrong choices: kinds that come later in the same wave. */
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
};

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
  // S-308: World 6 Level 2.
  jet: 'jettrooper',
  tank: 'riotmech',
  // S-318: World 6 Level 3. On Cloud Deck "brute" is the Storm Mech ("the storm brute"); the key above still names
  // the World 4 Barnacle Brute. Nothing reads this list (the pictures come from each report's own named list).
  ray: 'cloudray',
  // S-332: World 6 Level 4.
  airship: 'airship',
  hornet: 'gundrone',
  // S-364: World 6 Level 5.
  escort: 'gunship',
  overlord: 'overlord',
  // S-375: World 7 Level 1.
  giant: 'vaultguardian',
  swarm: 'tombswarm',
  // S-388: World 7 Level 2.
  golem: 'runegolem',
  wisp: 'glyphwisp',
  // S-402: World 7 Level 3.
  beetle: 'gildedbeetle',
  spider: 'crystalspider',
};

export const SCOUT_REPORTS: Record<string, ScoutReport[]> = {
  // S-297 (Claude, Dec 19): World 5 reports ask their own questions (detail: what comes first, what comes last, what will
  // not come, what does an action). No two in a row ask the same thing. The text never opens with the answer and never
  // says "first" or "last". Text source: docs/W5-SCOUT-QUESTIONS.md.
  'w5-l2': [
    { id: 'w5s02', wave: 2, question: 'What will stomp in?', questionEs: '¿Qué va a entrar pisando fuerte?',
      answer: 'brute', others: ['slug', 'drake'],
      text: 'The slug and the quick beast will start this wave. The imp and the drake come next. Then the brute will stomp in, and the mite herd is at the back.',
      named: ['magmaslug', 'tiderunner', 'ashimp', 'lavadrake', 'barnaclebrute', 'cinderswarm'] },
    { id: 'w5s03', wave: 3, question: 'What will not come in this wave?', questionEs: '¿Qué no va a venir en esta ola?',
      answer: 'slug', others: ['drake', 'imp'],
      text: 'The mite herd will rush out to start this wave. The drake, the quick beast and the brute come next. The float beast and the imp are at the back.',
      named: ['cinderswarm', 'lavadrake', 'tiderunner', 'barnaclebrute', 'jellydrifter', 'ashimp'] },
    { id: 'w5s04', wave: 4, question: 'What will come last?', questionEs: '¿Qué va a venir al final?',
      answer: 'imp', others: ['drake', 'mite'],
      text: 'The drake will lead this wave. Then come the slug, the mite herd, the float beast, the quick beast and the brute. The imp flock will close it out.',
      named: ['lavadrake', 'magmaslug', 'cinderswarm', 'jellydrifter', 'tiderunner', 'barnaclebrute', 'ashimp'] },
    { id: 'w5s05', wave: 5, question: 'What will rush in?', questionEs: '¿Qué va a entrar corriendo?',
      answer: 'mite', others: ['slug', 'drake'],
      text: 'The slug will start this wave, with the brute and the drake close by. The mite herd will rush in next. The float beast, the imp and the quick beast are at the back.',
      named: ['magmaslug', 'barnaclebrute', 'lavadrake', 'cinderswarm', 'jellydrifter', 'ashimp', 'tiderunner'] },
    { id: 'w5s06', wave: 6, question: 'What will come first?', questionEs: '¿Qué va a venir primero?',
      answer: 'imp', others: ['drake', 'slug'],
      text: 'The slug will be at the back of this wave. The imp flock will lead it, and the drake, the mite herd, the float beast, the quick beast and the brute come next.',
      named: ['ashimp', 'lavadrake', 'cinderswarm', 'jellydrifter', 'tiderunner', 'barnaclebrute', 'magmaslug'] },
    { id: 'w5s07', wave: 7, question: 'What will come last?', questionEs: '¿Qué va a venir al final?',
      answer: 'imp', others: ['mite', 'brute'],
      text: 'The drake will burst out to start this wave! The mite herd, the brute, the slug, the float beast and the quick beast come next. At the back will be the imp flock.',
      named: ['lavadrake', 'cinderswarm', 'barnaclebrute', 'magmaslug', 'jellydrifter', 'tiderunner', 'ashimp'] },
  ],
  // S-257 (Claude, Dec 16): Obsidian Hall. Text source: docs/W5-L3-ORDERS.md.
  'w5-l3': [
    { id: 'w5t02', wave: 2, question: 'What will come first?', questionEs: '¿Qué va a venir primero?',
      answer: 'imp', others: ['drake', 'knight'],
      text: 'A new beast, the shade, will be at the back of this wave. The imp flock will lead it. The drake, the mite herd and the knight come next.',
      named: ['ashimp', 'lavadrake', 'cinderswarm', 'obsidianknight', 'smokephantom'] },
    { id: 'w5t03', wave: 3, question: 'What will come last?', questionEs: '¿Qué va a venir al final?',
      answer: 'mite', others: ['knight', 'imp'],
      text: 'The shade will slip out to start this wave. The knight, the slug, the imp and the drake come next. The mite herd will close it out.',
      named: ['smokephantom', 'obsidianknight', 'magmaslug', 'ashimp', 'lavadrake', 'cinderswarm'] },
    { id: 'w5t04', wave: 4, question: 'What will march out?', questionEs: '¿Qué va a salir marchando?',
      answer: 'knight', others: ['slug', 'shade'],
      text: 'To start this wave, the knight will march out. Then come the slug, the shade, the mite herd, the drake and the imp.',
      named: ['obsidianknight', 'magmaslug', 'smokephantom', 'cinderswarm', 'lavadrake', 'ashimp'] },
    { id: 'w5t05', wave: 5, question: 'What will not come in this wave?', questionEs: '¿Qué no va a venir en esta ola?',
      answer: 'brute', others: ['knight', 'drake'],
      text: 'The mite herd will rush out to start this wave. The knight and the shade come next. The drake, the slug and the imp are at the back.',
      named: ['cinderswarm', 'obsidianknight', 'smokephantom', 'lavadrake', 'magmaslug', 'ashimp'] },
    { id: 'w5t06', wave: 6, question: 'What will come first?', questionEs: '¿Qué va a venir primero?',
      answer: 'drake', others: ['shade', 'mite'],
      text: 'The mite herd will be at the back of this wave. The drake will lead it, and the shade, the knight, the imp and the slug come next.',
      named: ['lavadrake', 'smokephantom', 'obsidianknight', 'ashimp', 'magmaslug', 'cinderswarm'] },
    { id: 'w5t07', wave: 7, question: 'What will soar in?', questionEs: '¿Qué va a entrar volando?',
      answer: 'drake', others: ['knight', 'shade'],
      text: 'The knight will march out to start this wave. The shade will slip in next. Then the drake will soar in, and the mite herd, the slug and the imp are at the back.',
      named: ['obsidianknight', 'smokephantom', 'lavadrake', 'cinderswarm', 'magmaslug', 'ashimp'] },
  ],
  // S-271 (Claude, Dec 17): Charger Ridge. Text source: docs/W5-L4-ORDERS.md.
  'w5-l4': [
    { id: 'w5u02', wave: 2, question: 'What will come last?', questionEs: '¿Qué va a venir al final?',
      answer: 'hound', others: ['knight', 'shade'],
      text: 'The mite herd will rush out to start this wave. The knight, the shade and the rock beast come next. A new beast, the hound pack, will close it out.',
      named: ['cinderswarm', 'obsidianknight', 'smokephantom', 'rockcharger', 'emberhound'] },
    { id: 'w5u03', wave: 3, question: 'What will charge out?', questionEs: '¿Qué va a salir a la carga?',
      answer: 'beast', others: ['hound', 'drake'],
      text: 'To start this wave, the rock beast will charge out. The hound pack, the drake, the mite herd and the knight come next, and the shade is at the back.',
      named: ['rockcharger', 'emberhound', 'lavadrake', 'cinderswarm', 'obsidianknight', 'smokephantom'] },
    { id: 'w5u04', wave: 4, question: 'What will not come in this wave?', questionEs: '¿Qué no va a venir en esta ola?',
      answer: 'slug', others: ['hound', 'knight'],
      text: 'The hound pack will run out to start this wave. The rock beast and the shade come next. The drake, the mite herd and the knight are at the back.',
      named: ['emberhound', 'rockcharger', 'smokephantom', 'lavadrake', 'cinderswarm', 'obsidianknight'] },
    { id: 'w5u05', wave: 5, question: 'What will come first?', questionEs: '¿Qué va a venir primero?',
      answer: 'shade', others: ['beast', 'knight'],
      text: 'The drake will be at the back of this wave. The shade will lead it, and the rock beast, the hound pack, the knight and the mite herd come next.',
      named: ['smokephantom', 'rockcharger', 'emberhound', 'obsidianknight', 'cinderswarm', 'lavadrake'] },
    { id: 'w5u06', wave: 6, question: 'What will come last?', questionEs: '¿Qué va a venir al final?',
      answer: 'mite', others: ['hound', 'shade'],
      text: 'The knight will march out to start this wave. The hound pack, the rock beast, the drake and the shade come next. The mite herd will be at the back.',
      named: ['obsidianknight', 'emberhound', 'rockcharger', 'lavadrake', 'smokephantom', 'cinderswarm'] },
    { id: 'w5u07', wave: 7, question: 'What will not come in this wave?', questionEs: '¿Qué no va a venir en esta ola?',
      answer: 'imp', others: ['hound', 'drake'],
      text: 'The rock beast will charge out to start this wave, with the hound pack close by. Then come the shade, the knight and the drake. The mite herd is at the back.',
      named: ['rockcharger', 'emberhound', 'smokephantom', 'obsidianknight', 'lavadrake', 'cinderswarm'] },
  ],
  // S-280 (Claude, Dec 17): Titan Forge. Text source: docs/W5-L5-ORDERS-AND-SEAL.md.
  'w5-l5': [
    { id: 'w5v02', wave: 2, question: 'What will slip out?', questionEs: '¿Qué va a salir sin hacer ruido?',
      answer: 'shade', others: ['slug', 'hound'],
      text: 'The slug will start this wave. Then the shade will slip out, and the hound pack and the blaze come next. The imp flock is at the back.',
      named: ['magmaslug', 'smokephantom', 'emberhound', 'fireelemental', 'ashimp'] },
    { id: 'w5v03', wave: 3, question: 'What will not come in this wave?', questionEs: '¿Qué no va a venir en esta ola?',
      answer: 'mite', others: ['blaze', 'knight'],
      text: 'The rock beast will charge out to start this wave. The blaze, the drake and the hound pack come next. The knight is at the back.',
      named: ['rockcharger', 'fireelemental', 'lavadrake', 'emberhound', 'obsidianknight'] },
    { id: 'w5v04', wave: 4, question: 'What will come last?', questionEs: '¿Qué va a venir al final?',
      answer: 'mite', others: ['shade', 'blaze'],
      text: 'The shade will slip out to start this wave. The blaze and the slug come next, and the mite herd will close it out.',
      named: ['smokephantom', 'fireelemental', 'magmaslug', 'cinderswarm'] },
    { id: 'w5v05', wave: 5, question: 'What will come first?', questionEs: '¿Qué va a venir primero?',
      answer: 'knight', others: ['blaze', 'imp'],
      text: 'The imp flock will be at the back of this wave. The knight will lead it, and the blaze, the rock beast and the hound pack come next.',
      named: ['obsidianknight', 'fireelemental', 'rockcharger', 'emberhound', 'ashimp'] },
    { id: 'w5v06', wave: 6, question: 'What will not come in this wave?', questionEs: '¿Qué no va a venir en esta ola?',
      answer: 'hound', others: ['blaze', 'slug'],
      text: 'The drake will soar out to start this wave. The blaze, the shade and the slug come next. The mite herd is at the back.',
      named: ['lavadrake', 'fireelemental', 'smokephantom', 'magmaslug', 'cinderswarm'] },
    { id: 'w5v07', wave: 7, question: 'What will come last?', questionEs: '¿Qué va a venir al final?',
      answer: 'drake', others: ['knight', 'hound'],
      text: 'The blaze will start this wave. The knight, the rock beast and the hound pack come next. The drake will be at the back.',
      named: ['fireelemental', 'obsidianknight', 'rockcharger', 'emberhound', 'lavadrake'] },
    { id: 'w5v07b', wave: 7, final: true, question: 'What will rise?', questionEs: '¿Qué se va a alzar?',
      answer: 'lord', others: ['blaze', 'drake'],
      text: 'To start this wave, the forge lord will rise! The blaze, the knight, the rock beast, the hound pack and the drake come next.',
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
  // S-308 (Claude, Dec 19): Hangar Nine. Text source: docs/W6-L2-ORDERS.md. Each report asks its own question; no two
  // in a row ask the same kind, and the three cards a student sees (before Waves 2, 4 and 6) ask three different kinds.
  // Four to six creatures and two to four sentences, so a student can hide the report and answer from memory (the
  // scout report bonus, S-302). The text never opens with the answer and never says "first" or "last".
  'w6-l2': [
    { id: 'w6t02', wave: 2, question: 'What will the jet follow?', questionEs: '¿Qué va a venir justo antes de «the jet»?',
      answer: 'bot', others: ['wing', 'tank'],
      text: 'The wing will glide in to start this wave, and the bot will hum in next. Then a jet will zoom in. A new tank will stomp in at the end.',
      named: ['skyglider', 'hoverbot', 'jettrooper', 'riotmech'] },
    { id: 'w6t03', wave: 3, question: 'What will not come in this wave?', questionEs: '¿Qué no va a venir en esta ola?',
      answer: 'wing', others: ['jet', 'hound'],
      text: 'The blaze beast will be at the back of this wave. The tank will lead it. The jet will zoom in next, and then the hound pack will run in.',
      named: ['riotmech', 'jettrooper', 'emberhound', 'fireelemental'] },
    { id: 'w6t04', wave: 4, question: 'What will come last?', questionEs: '¿Qué va a venir al final?',
      answer: 'wing', others: ['tank', 'bot'],
      text: 'The jet will zoom out to start this wave. The bot will follow it, and the tank will stomp in next. Then the wing will glide in to close it out.',
      named: ['jettrooper', 'hoverbot', 'riotmech', 'skyglider'] },
    { id: 'w6t05', wave: 5, question: 'What will follow the tank?', questionEs: '¿Qué va a venir justo después de «the tank»?',
      answer: 'jet', others: ['blaze', 'hound'],
      text: 'The hound pack will be at the end of this wave. The blaze beast will lead, and the tank will stomp in next. Then the jet will zoom in.',
      named: ['fireelemental', 'riotmech', 'jettrooper', 'emberhound'] },
    { id: 'w6t06', wave: 6, question: 'What will not come in this wave?', questionEs: '¿Qué no va a venir en esta ola?',
      answer: 'blaze', others: ['wing', 'hound'],
      text: 'The bot will hum in to start this wave. The jet will zoom in next. Then the tank will stomp in, and the wing will follow it. The hound pack will run in at the end.',
      named: ['hoverbot', 'jettrooper', 'riotmech', 'skyglider', 'emberhound'] },
    { id: 'w6t07', wave: 7, question: 'What will come last?', questionEs: '¿Qué va a venir al final?',
      answer: 'hound', others: ['bot', 'jet'],
      text: 'The tank will lead this wave, and the wing will glide in next. Then come the blaze beast, the jet and the bot. The hound pack will close it out.',
      named: ['riotmech', 'skyglider', 'fireelemental', 'jettrooper', 'hoverbot', 'emberhound'] },
  ],
  // S-318 (Claude, Dec 20): Cloud Deck. Text source: docs/W6-L3-ORDERS.md. Same rules as Hangar Nine: each report asks
  // its own question, no two in a row ask the same kind, the cards before Waves 2, 4 and 6 ask three different kinds,
  // four to six creatures in two to four sentences, never opening with the answer and never saying "first" or "last".
  'w6-l3': [
    { id: 'w6u02', wave: 2, question: 'What will the ray follow?', questionEs: '¿Qué va a venir justo antes de «the ray»?',
      answer: 'bot', others: ['jet', 'brute'],
      text: 'The jet will zoom out to start this wave, and the bot will hum in next. Then the ray will drift in. A new storm brute will march in at the end.',
      named: ['jettrooper', 'hoverbot', 'cloudray', 'stormmech'] },
    { id: 'w6u03', wave: 3, question: 'What will not come in this wave?', questionEs: '¿Qué no va a venir en esta ola?',
      answer: 'jet', others: ['wing', 'ray'],
      text: 'The tank will stomp in at the back of this wave. The storm brute will lead it. The ray will drift in next, and then the wing will glide in.',
      named: ['stormmech', 'cloudray', 'skyglider', 'riotmech'] },
    { id: 'w6u04', wave: 4, question: 'What will come last?', questionEs: '¿Qué va a venir al final?',
      answer: 'bot', others: ['brute', 'jet'],
      text: 'The ray will slip out to start this wave. The jet will follow it, and the storm brute will march in next. Then the bot will hum in to close it out.',
      named: ['cloudray', 'jettrooper', 'stormmech', 'hoverbot'] },
    { id: 'w6u05', wave: 5, question: 'What will follow the storm brute?', questionEs: '¿Qué va a venir justo después de «the storm brute»?',
      answer: 'ray', others: ['wing', 'tank'],
      text: 'The wing will be at the end of this wave. The tank will lead, and the storm brute will march in next. Then the ray will drift in.',
      named: ['riotmech', 'stormmech', 'cloudray', 'skyglider'] },
    { id: 'w6u06', wave: 6, question: 'What will not come in this wave?', questionEs: '¿Qué no va a venir en esta ola?',
      answer: 'wing', others: ['jet', 'tank'],
      text: 'The bot will hum in to start this wave. The ray will drift in next. Then the storm brute will march in, and the jet will follow it. The tank will stomp in at the end.',
      named: ['hoverbot', 'cloudray', 'stormmech', 'jettrooper', 'riotmech'] },
    { id: 'w6u07', wave: 7, question: 'What will the tank follow?', questionEs: '¿Qué va a venir justo antes de «the tank»?',
      answer: 'ray', others: ['wing', 'jet'],
      text: 'The storm brute will lead this wave, and the wing will glide in next. Then come the ray, the tank and the jet. The bot will close it out.',
      named: ['stormmech', 'skyglider', 'cloudray', 'riotmech', 'jettrooper', 'hoverbot'] },
  ],
  // S-332 (Claude, Dec 20): Storm Gantry. Text source: docs/W6-L4-ORDERS.md. Same rules as Cloud Deck: each report asks
  // its own question, no two in a row ask the same kind, the cards before Waves 2, 4 and 6 ask three different kinds,
  // four to six creatures in two to four sentences, never opening with the answer and never saying "first" or "last".
  // The Hornet Drone is "the hornet".
  'w6-l4': [
    { id: 'w6v02', wave: 2, question: 'What will the storm brute follow?', questionEs: '¿Qué va a venir justo antes de «the storm brute»?',
      answer: 'hornet', others: ['jet', 'airship'],
      text: 'The jet will zoom out to start this wave, and the hornet will buzz in next. Then the storm brute will march in. A new airship will float in at the end.',
      named: ['jettrooper', 'gundrone', 'stormmech', 'airship'] },
    { id: 'w6v03', wave: 3, question: 'What will not come in this wave?', questionEs: '¿Qué no va a venir en esta ola?',
      answer: 'jet', others: ['ray', 'tank'],
      text: 'The tank will stomp in at the back of this wave. The airship will lead it. The hornet will buzz in next, and then the ray will drift in.',
      named: ['airship', 'gundrone', 'cloudray', 'riotmech'] },
    { id: 'w6v04', wave: 4, question: 'What will come last?', questionEs: '¿Qué va a venir al final?',
      answer: 'bot', others: ['airship', 'brute'],
      text: 'The hornet will buzz out to start this wave. The storm brute will follow it, and the airship will float in next. Then the bot will hum in to close it out.',
      named: ['gundrone', 'stormmech', 'airship', 'hoverbot'] },
    { id: 'w6v05', wave: 5, question: 'What will follow the airship?', questionEs: '¿Qué va a venir justo después de «the airship»?',
      answer: 'ray', others: ['hornet', 'tank'],
      text: 'The hornet will be at the end of this wave. The tank will lead, and the airship will float in next. Then the ray will drift in.',
      named: ['riotmech', 'airship', 'cloudray', 'gundrone'] },
    { id: 'w6v06', wave: 6, question: 'What will not come in this wave?', questionEs: '¿Qué no va a venir en esta ola?',
      answer: 'ray', others: ['jet', 'tank'],
      text: 'The storm brute will march out to start this wave. The airship will float in next. Then the hornet will buzz in, and the jet will follow it. The tank will stomp in at the end.',
      named: ['stormmech', 'airship', 'gundrone', 'jettrooper', 'riotmech'] },
    { id: 'w6v07', wave: 7, question: 'What will the bot follow?', questionEs: '¿Qué va a venir justo antes de «the bot»?',
      answer: 'brute', others: ['ray', 'hornet'],
      text: 'The airship will lead this wave, and the hornet will buzz in next. Then come the ray, the storm brute and the bot. The tank will close it out.',
      named: ['airship', 'gundrone', 'cloudray', 'stormmech', 'hoverbot', 'riotmech'] },
  ],
  // S-364 (Claude, Dec 22): Overlord Spire. Text source: docs/W6-L5-ORDERS-AND-SEAL.md section 2. Same rules as Storm
  // Gantry. The Escort Gunship is "the escort", the Skyport Overlord "the overlord". Wave 7 has two texts that share one
  // question and one answer: the overlord comes only when the locks are full (final: true).
  'w6-l5': [
    { id: 'w6x02', wave: 2, question: 'What will the escort follow?', questionEs: '¿Qué va a venir justo antes de «the escort»?',
      answer: 'tank', others: ['jet', 'ray'],
      text: 'The jet will zoom out to start this wave. The tank will stomp in next, and then the escort will fly in. A ray will drift in at the end.',
      named: ['jettrooper', 'riotmech', 'gunship', 'cloudray'] },
    { id: 'w6x03', wave: 3, question: 'What will not come in this wave?', questionEs: '¿Qué no va a venir en esta ola?',
      answer: 'tank', others: ['bot', 'hornet'],
      text: 'The bot will hum in at the end of this wave. The storm brute will lead it. Then the hornet will buzz in, and the escort will follow it.',
      named: ['stormmech', 'gundrone', 'gunship', 'hoverbot'] },
    { id: 'w6x04', wave: 4, question: 'What will come last?', questionEs: '¿Qué va a venir al final?',
      answer: 'jet', others: ['airship', 'tank'],
      text: 'The ray will drift out to start this wave. Then a big airship will float in. The tank will stomp in next, and the jet will zoom in to close it out.',
      named: ['cloudray', 'airship', 'riotmech', 'jettrooper'] },
    { id: 'w6x05', wave: 5, question: 'What will follow the storm brute?', questionEs: '¿Qué va a venir justo después de «the storm brute»?',
      answer: 'hornet', others: ['escort', 'wing'],
      text: 'The escort will fly out to start this wave. The storm brute will march in next. Then the hornet will buzz in, and the wing will glide in at the end.',
      named: ['gunship', 'stormmech', 'gundrone', 'skyglider'] },
    { id: 'w6x06', wave: 6, question: 'What will not come in this wave?', questionEs: '¿Qué no va a venir en esta ola?',
      answer: 'jet', others: ['tank', 'bot'],
      text: 'The airship will lead this wave, and the ray will drift in next. The tank and the hornet will follow. The bot will hum in at the end.',
      named: ['airship', 'cloudray', 'riotmech', 'gundrone', 'hoverbot'] },
    { id: 'w6x07', wave: 7, question: 'What will the airship follow?', questionEs: '¿Qué va a venir justo antes de «the airship»?',
      answer: 'brute', others: ['escort', 'hornet'],
      text: 'The escort will fly out to start this wave, and the storm brute will march in next. Then come the airship and the hornet. The jet will zoom in at the end.',
      named: ['gunship', 'stormmech', 'airship', 'gundrone', 'jettrooper'] },
    { id: 'w6x07b', wave: 7, final: true, question: 'What will the airship follow?', questionEs: '¿Qué va a venir justo antes de «the airship»?',
      answer: 'brute', others: ['escort', 'hornet'],
      text: 'The escort will fly out to start this wave, and the storm brute will march in next. Then come the airship and the hornet. The overlord will rise up, and the jet will zoom in right behind it.',
      named: ['gunship', 'stormmech', 'airship', 'gundrone', 'overlord', 'jettrooper'] },
  ],
  // S-375 (Claude, Dec 22): Vault Gate. Text source: docs/W7-L1-ORDERS.md. World 7 reports give a reason, and the question
  // asks for the cause or the effect (docs/DESIGN.md section 32), so an answer can be a word for how or what, and not only a
  // creature. A question that ends in "is" or "are" is finished by the answer. True on every difficulty.
  'w7-l1': [
    { id: 'w7a02', wave: 2, question: 'Why can the swarm pass the giants? The swarm is ...', questionEs: '¿Por qué puede «the swarm» pasar a «the giants»?',
      answer: 'fast', others: ['slow', 'strong'],
      text: 'The storm brute pack will march out to start this wave, and hornets will buzz in next. A stone giant or two will come after them. A little swarm will rush down the east road at the end. The swarm is fast, so it can pass the giants.',
      named: ['stormmech', 'gundrone', 'vaultguardian', 'tombswarm'] },
    { id: 'w7a03', wave: 3, question: 'What will the swarm do at the fork?', questionEs: '¿Qué hará «the swarm» en «the fork», donde el camino se divide?',
      answer: 'split', others: ['stop', 'jam'],
      text: 'A big swarm will lead this wave. The road splits at the fork, so the swarm will split in two and take each road. A stone giant or two will march in next. Rays will drift in, and a tank or two will close it out.',
      named: ['tombswarm', 'vaultguardian', 'cloudray', 'riotmech'] },
    { id: 'w7a04', wave: 4, question: 'What will hurt a stone giant?', questionEs: '¿Qué le hará daño a «a stone giant»?',
      answer: 'light', others: ['bows', 'jets'],
      text: 'Stone giants will lead, so this wave starts slow. Jets will zoom over them. Then a swarm will rush in, and the storm brute pack will be at the back. A bow can not hurt stone, so use light on the giants.',
      named: ['vaultguardian', 'jettrooper', 'tombswarm', 'stormmech'] },
    { id: 'w7a05', wave: 5, question: 'What can jam the clock?', questionEs: '¿Qué puede trabar «the clock»?',
      answer: 'hornets', others: ['tanks', 'giants'],
      text: 'Hornets will buzz in to start this wave. A hornet can jam a cannon, so keep the clock back from the road. A big swarm will rush in next, and more stone giants will march in after it. Tanks will be at the end.',
      named: ['gundrone', 'tombswarm', 'vaultguardian', 'riotmech'] },
    { id: 'w7a06', wave: 6, question: 'What will a ray do when no light shines on it?', questionEs: '¿Qué hará «a ray» si ninguna luz la alumbra?',
      answer: 'hide', others: ['jam', 'split'],
      text: 'Rays will drift in to start this wave. A ray hides until light shines on it, so keep a ring of light on the road. Stone giants, a swarm and the storm brute pack will come next. Jets will close it out.',
      named: ['cloudray', 'vaultguardian', 'tombswarm', 'stormmech', 'jettrooper'] },
    { id: 'w7a07', wave: 7, question: 'Why will the jets pass the giants? The giants are ...', questionEs: '¿Por qué «the jets» van a pasar a «the giants»?',
      answer: 'slow', others: ['fast', 'weak'],
      text: 'A huge swarm will lead this wave. A line of stone giants will march behind it. Hornets, tanks and rays will come next. Jets will come at the end, but the giants are slow, so the jets will pass them.',
      named: ['tombswarm', 'vaultguardian', 'gundrone', 'riotmech', 'cloudray', 'jettrooper'] },
  ],
  // S-388 (Claude, Dec 23): Rune Hall. Text source: docs/W7-L2-ORDERS.md. Cause and effect, as at Vault Gate. True on every
  // difficulty.
  'w7-l2': [
    { id: 'w7b02', wave: 2, question: 'Why can the wisps slip past you? The wisps are ...', questionEs: '¿Por qué pueden «the wisps» pasar sin que los detengas?',
      answer: 'fast', others: ['slow', 'harmless'],
      text: 'A swarm will rush in to start. A stone giant or two will march in next, with hornets after them. A little pack of wisps will come in the north door at the end. Wisps are fast, so they can slip past you. If a wisp hides, you will not see it without a ring of light.',
      named: ['tombswarm', 'vaultguardian', 'gundrone', 'glyphwisp'] },
    { id: 'w7b03', wave: 3, question: 'What will a zap do to the rune shell?', questionEs: '¿Qué le hará una descarga eléctrica a «the rune shell»?',
      answer: 'crack', others: ['grow', 'hide'],
      text: 'A rune golem or two will lead this wave. A shell of runes glows on each golem, so most hits do little harm. A zap cracks the shell. Wisps will slip in next. The storm brute pack and jets will come last.',
      named: ['runegolem', 'glyphwisp', 'stormmech', 'jettrooper'] },
    { id: 'w7b04', wave: 4, question: 'What will keep the rune shell down?', questionEs: '¿Qué hará que «the rune shell» no vuelva a crecer?',
      answer: 'lance', others: ['bow', 'clock'],
      text: 'A stone giant or two will lead, so this wave starts slowly. A swarm will rush in next. Rune golems will march in after it, and hornets will be at the back. The rune shell grows back quickly, so keep a lance on the golems.',
      named: ['vaultguardian', 'tombswarm', 'runegolem', 'gundrone'] },
    { id: 'w7b05', wave: 5, question: 'Which beast will a zap not hurt?', questionEs: '¿A qué bestia no le hace daño una descarga eléctrica?',
      answer: 'brutes', others: ['golems', 'wisps'],
      text: 'Wisps will lead this wave, and they are the fastest beasts in the vault. The storm brute pack will march in next. A zap is useless on a storm brute, so do not plan on a zap alone. Rune golems, hornets and bots will come after them.',
      named: ['glyphwisp', 'stormmech', 'runegolem', 'gundrone', 'hoverbot'] },
    { id: 'w7b06', wave: 6, question: 'What will the swarm do when it gets to the golems?', questionEs: '¿Qué hará «the swarm» cuando alcance a «the golems»?',
      answer: 'pass', others: ['stop', 'hide'],
      text: 'Rune golems will lead this wave, and a swarm will rush in behind them. The golems are slower, so the swarm will pass them. Wisps will slip in next. A big pack of hornets will come last.',
      named: ['runegolem', 'tombswarm', 'glyphwisp', 'gundrone'] },
    { id: 'w7b07', wave: 7, question: 'Why will the golems take the longest to stop? The golems are the ...', questionEs: '¿Por qué se tardará más en detener a «the golems»?',
      answer: 'strongest', others: ['weakest', 'fastest'],
      text: 'Jets will lead the last wave. A line of rune golems will march in behind them. The golems are the strongest beasts in this wave, so they will take the longest to stop. Wisps, the storm brute pack, hornets, stone giants and a swarm will come next.',
      named: ['jettrooper', 'runegolem', 'glyphwisp', 'stormmech', 'gundrone', 'vaultguardian', 'tombswarm'] },
  ],
  // S-402 (Claude, Dec 23): Gilded Crypt. Text source: docs/W7-L3-ORDERS.md. Cause and effect, as at Rune Hall. True on every
  // difficulty.
  'w7-l3': [
    { id: 'w7c02', wave: 2, question: 'Why will a beam of light not hurt a glass spider? The light ...', questionEs: '¿Por qué un rayo de luz no le hace daño a «a glass spider»?',
      answer: 'bounces', others: ['burns', 'sticks'],
      text: 'A stone giant will lead this wave, with hornets and wisps after it. The east door will open at the end, and glass spiders will come in. Light bounces off a glass spider, so a beam of light does no harm. When a spider breaks, a little swarm spills out.',
      named: ['vaultguardian', 'gundrone', 'glyphwisp', 'crystalspider'] },
    { id: 'w7c03', wave: 3, question: 'Which cannon goes right past the coat of gold?', questionEs: '¿Qué cañón atraviesa «the coat of gold»?',
      answer: 'ray', others: ['bow', 'lance'],
      text: 'A gold beetle or two will lead this wave. A thick coat of gold is on each beetle, so most hits do little harm. The ray goes right past the coat. Spiders, a rune golem and jets will come next.',
      named: ['gildedbeetle', 'crystalspider', 'runegolem', 'jettrooper'] },
    { id: 'w7c04', wave: 4, question: 'What will happen to a glowing beast after it leaves the ray behind? It is still ...', questionEs: '¿Qué le pasa a una bestia que brilla después de alejarse de «the ray»?',
      answer: 'hurt', others: ['healed', 'hidden'],
      text: 'Spiders will lead this wave, and one or more gold beetles will march in behind them. A stone giant, hornets and wisps will come next. A beast that the ray hits keeps glowing, so it is still hurt after it leaves the ray behind.',
      named: ['crystalspider', 'gildedbeetle', 'vaultguardian', 'gundrone', 'glyphwisp'] },
    { id: 'w7c05', wave: 5, question: 'Why must you set your rays apart? A second ray will not make the glow ...', questionEs: '¿Por qué debes separar tus «rays»?',
      answer: 'stronger', others: ['weaker', 'darker'],
      text: 'Gold beetles will lead this wave, and a swarm will rush in behind them. Spiders, a rune golem and jets will come next. A second ray will not make the glow stronger, so set your rays apart.',
      named: ['gildedbeetle', 'tombswarm', 'crystalspider', 'runegolem', 'jettrooper'] },
    { id: 'w7c06', wave: 6, question: 'What must you keep on the gold beetles?', questionEs: '¿Qué debes mantener sobre «the gold beetles»?',
      answer: 'ray', others: ['bow', 'net'],
      text: 'Spiders will lead this wave. Gold beetles will march in behind them. The coat of gold is thick, so keep the ray on them. Wisps, a stone giant and a pack of hornets will come next.',
      named: ['crystalspider', 'gildedbeetle', 'glyphwisp', 'vaultguardian', 'gundrone'] },
    { id: 'w7c07', wave: 7, question: 'Which beast splits when it breaks?', questionEs: '¿Qué bestia se divide cuando se rompe?',
      answer: 'spiders', others: ['beetles', 'golems'],
      text: 'Gold beetles will lead the last wave, with spiders behind them. Each spider splits into a little swarm when it breaks, so plan for more beasts than you see. A rune golem or two, jets, hornets, wisps, a swarm and a stone giant or two will come next.',
      named: ['gildedbeetle', 'crystalspider', 'runegolem', 'jettrooper', 'gundrone', 'glyphwisp', 'tombswarm', 'vaultguardian'] },
  ],
};

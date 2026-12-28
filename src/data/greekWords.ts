// S-465 (Claude, Dec 26): words built from Greek parts (tele, auto, photo, micro, bio, geo, graph, meter), from World 8 Level 2. One row
// per word: its Greek part, how many sounds that part has when it comes first, the word that is left when it comes off (only when
// that is a word a student may read in its place: phone for telephone), its second rule card, whether the strong beat moves, and the
// sound key of every tile. A tile always plays its clear form (bio says by-oh, also in biology); the whole word plays as it is said.
// Built by Claude (tools/studio-tests/w8l2_list.py in the director's repo). Copy exactly; do not add or change a row.

/** The four locks of Null Field, two Greek parts each. */
export const GREEK_PATTERNS = ['tele_auto', 'photo_micro', 'bio_geo', 'graph_meter'];
/** Cards that are never locks: -ology, ph says f, the strong beat moves, ch says k. */
export const GREEK_CARDS = ['ology', 'ph_f', 'strong_beat', 'ch_k'];

export interface GreekWord {
  part: string;
  /** How many sounds the first part has. Only in a word with a base. */
  first?: number;
  base?: string;
  card?: string;
  /** The strong beat falls on a tile whose clear form says a long o (biology, photography, thermometer, technology). */
  shift?: boolean;
  sounds: string[];
}

export const GREEK_WORDS: Record<string, GreekWord> = {
  // W8-L2 Null Field
  telephone: { part: 'tele', first: 4, base: 'phone', card: 'ph_f', sounds: ['syl:tele', 'base:phone'] },
  telegraph: { part: 'tele', first: 4, base: 'graph', card: 'ph_f', sounds: ['syl:tele', 'base:graph'] },
  telescope: { part: 'tele', first: 4, base: 'scope', sounds: ['syl:tele', 'syl:scope'] },
  telegram: { part: 'tele', sounds: ['syl:tele', 'syl:gram'] },
  telephoto: { part: 'tele', first: 4, base: 'photo', card: 'ph_f', sounds: ['syl:tele', 'base:photo'] },
  teleport: { part: 'tele', first: 4, base: 'port', sounds: ['syl:tele', 'base:port'] },
  telecast: { part: 'tele', first: 4, base: 'cast', sounds: ['syl:tele', 'base:cast'] },
  telepathic: { part: 'tele', sounds: ['syl:tele', 'base:path', 'syl:ic'] },
  auto: { part: 'auto', sounds: ['base:auto'] },
  automatic: { part: 'auto', sounds: ['base:auto', 'base:mat', 'syl:ic'] },
  autograph: { part: 'auto', first: 3, base: 'graph', card: 'ph_f', sounds: ['base:auto', 'base:graph'] },
  autopilot: { part: 'auto', first: 3, base: 'pilot', sounds: ['base:auto', 'syl:pi', 'syl:lot'] },
  automate: { part: 'auto', sounds: ['base:auto', 'syl:mate'] },
  automation: { part: 'auto', sounds: ['base:auto', 'base:may', 'syl:tion'] },
  automotive: { part: 'auto', sounds: ['base:auto', 'syl:mo', 'syl:tive'] },
  autobiography: { part: 'auto', first: 3, base: 'biography', card: 'strong_beat', shift: true, sounds: ['base:auto', 'syl:bio', 'syl:gra', 'syl:fea'] },
  photo: { part: 'photo', card: 'ph_f', sounds: ['base:photo'] },
  photon: { part: 'photo', card: 'ph_f', sounds: ['syl:fo', 'syl:ton'] },
  photograph: { part: 'photo', first: 4, base: 'graph', card: 'ph_f', sounds: ['base:photo', 'base:graph'] },
  photocopy: { part: 'photo', first: 4, base: 'copy', card: 'ph_f', sounds: ['base:photo', 'syl:cop', 'syl:ea'] },
  photographic: { part: 'photo', first: 4, base: 'graphic', card: 'ph_f', sounds: ['base:photo', 'base:graph', 'syl:ic'] },
  photogenic: { part: 'photo', card: 'ph_f', sounds: ['base:photo', 'syl:gen', 'syl:ic'] },
  photography: { part: 'photo', card: 'strong_beat', shift: true, sounds: ['base:photo', 'syl:gra', 'syl:fea'] },
  photoelectric: { part: 'photo', first: 4, base: 'electric', card: 'ph_f', sounds: ['base:photo', 'syl:e', 'syl:lec', 'syl:tric'] },
  microscope: { part: 'micro', first: 5, base: 'scope', sounds: ['syl:micro', 'syl:scope'] },
  microphone: { part: 'micro', first: 5, base: 'phone', card: 'ph_f', sounds: ['syl:micro', 'base:phone'] },
  microwave: { part: 'micro', first: 5, base: 'wave', sounds: ['syl:micro', 'base:wave'] },
  microchip: { part: 'micro', first: 5, base: 'chip', sounds: ['syl:micro', 'base:chip'] },
  microbe: { part: 'micro', sounds: ['base:my', 'base:crobe'] },
  microfilm: { part: 'micro', first: 5, base: 'film', sounds: ['syl:micro', 'base:film'] },
  microscopic: { part: 'micro', sounds: ['syl:micro', 'syl:scop', 'syl:ic'] },
  microbiology: { part: 'micro', first: 5, base: 'biology', card: 'ology', shift: true, sounds: ['syl:micro', 'syl:bio', 'syl:lo', 'syl:gy'] },
  biology: { part: 'bio', card: 'ology', shift: true, sounds: ['syl:bio', 'syl:lo', 'syl:gy'] },
  biography: { part: 'bio', card: 'strong_beat', shift: true, sounds: ['syl:bio', 'syl:gra', 'syl:fea'] },
  biologist: { part: 'bio', card: 'strong_beat', shift: true, sounds: ['syl:bio', 'syl:lo', 'syl:gist'] },
  biomass: { part: 'bio', first: 3, base: 'mass', sounds: ['syl:bio', 'base:mass'] },
  bionic: { part: 'bio', card: 'strong_beat', shift: true, sounds: ['syl:bio', 'syl:nic'] },
  biometric: { part: 'bio', sounds: ['syl:bio', 'syl:met', 'syl:ric'] },
  biodiversity: { part: 'bio', first: 3, base: 'diversity', sounds: ['syl:bio', 'syl:di', 'syl:ver', 'syl:si_soft', 'syl:ty'] },
  biochemist: { part: 'bio', first: 3, base: 'chemist', card: 'ch_k', sounds: ['syl:bio', 'syl:chem', 'base:ist'] },
  geology: { part: 'geo', card: 'ology', shift: true, sounds: ['syl:geo', 'syl:lo', 'syl:gy'] },
  geography: { part: 'geo', card: 'strong_beat', shift: true, sounds: ['syl:geo', 'syl:gra', 'syl:fea'] },
  geometry: { part: 'geo', card: 'strong_beat', shift: true, sounds: ['syl:geo', 'syl:ma', 'syl:try'] },
  geologist: { part: 'geo', card: 'strong_beat', shift: true, sounds: ['syl:geo', 'syl:lo', 'syl:gist'] },
  geothermal: { part: 'geo', first: 3, base: 'thermal', sounds: ['syl:geo', 'syl:ther', 'syl:mal'] },
  geometric: { part: 'geo', sounds: ['syl:geo', 'syl:met', 'syl:ric'] },
  ecology: { part: 'ology', card: 'ology', sounds: ['syl:ec', 'syl:ology'] },
  technology: { part: 'ology', card: 'ch_k', shift: true, sounds: ['syl:tech', 'syl:no', 'syl:lo', 'syl:gy'] },
  graph: { part: 'graph', card: 'ph_f', sounds: ['base:graph'] },
  graphic: { part: 'graph', card: 'ph_f', sounds: ['base:graph', 'syl:ic'] },
  graphics: { part: 'graph', card: 'ph_f', sounds: ['base:graph', 'syl:ics'] },
  graphite: { part: 'graph', card: 'ph_f', sounds: ['base:graph', 'syl:ite'] },
  graphing: { part: 'graph', card: 'ph_f', sounds: ['base:graph', 'syl:ing'] },
  phonograph: { part: 'graph', card: 'ph_f', sounds: ['syl:fo', 'syl:no', 'base:graph'] },
  polygraph: { part: 'graph', card: 'ph_f', sounds: ['syl:pol', 'syl:ea', 'base:graph'] },
  infographic: { part: 'graph', card: 'ph_f', sounds: ['syl:in', 'syl:fo', 'base:graph', 'syl:ic'] },
  meter: { part: 'meter', sounds: ['base:meter'] },
  thermometer: { part: 'meter', card: 'strong_beat', shift: true, sounds: ['syl:ther', 'syl:mo', 'base:meter'] },
  speedometer: { part: 'meter', card: 'strong_beat', shift: true, sounds: ['base:speed', 'syl:o', 'base:meter'] },
  kilometer: { part: 'meter', card: 'strong_beat', shift: true, sounds: ['syl:ki', 'syl:lo', 'base:meter'] },
  centimeter: { part: 'meter', sounds: ['syl:sen', 'syl:ti_soft', 'base:meter'] },
  millimeter: { part: 'meter', sounds: ['syl:mil', 'syl:li_soft', 'base:meter'] },
  diameter: { part: 'meter', card: 'strong_beat', shift: true, sounds: ['syl:di', 'a', 'base:meter'] },
  perimeter: { part: 'meter', card: 'strong_beat', shift: true, sounds: ['syl:per', 'syl:i_soft', 'base:meter'] },
  teleflimp: { part: 'tele', sounds: ['syl:tele', 'base:flimp'] },
  autoblap: { part: 'auto', sounds: ['base:auto', 'base:blap'] },
  televump: { part: 'tele', sounds: ['syl:tele', 'base:vump'] },
  photoshog: { part: 'photo', sounds: ['base:photo', 'base:shog'] },
  microplish: { part: 'micro', sounds: ['syl:micro', 'base:plish'] },
  photozump: { part: 'photo', sounds: ['base:photo', 'base:zump'] },
  bioclug: { part: 'bio', sounds: ['syl:bio', 'base:clug'] },
  geoflimp: { part: 'geo', sounds: ['syl:geo', 'base:flimp'] },
  biovump: { part: 'bio', sounds: ['syl:bio', 'base:vump'] },
  blapgraph: { part: 'graph', sounds: ['base:blap', 'base:graph'] },
  clugmeter: { part: 'meter', sounds: ['base:clug', 'base:meter'] },
  zumpgraph: { part: 'graph', sounds: ['base:zump', 'base:graph'] },
  // S-478 (Claude, Dec 27): W8-L3 Hydra Pools, new words
  telescopic: { part: 'tele', sounds: ['syl:tele', 'syl:scop', 'syl:ic'] },
  telethon: { part: 'tele', sounds: ['syl:tele', 'syl:thon'] },
  automated: { part: 'auto', sounds: ['base:auto', 'base:may', 'syl:ted'] },
  autonomy: { part: 'auto', card: 'strong_beat', shift: true, sounds: ['base:auto', 'syl:no', 'syl:my'] },
  photographer: { part: 'photo', card: 'strong_beat', shift: true, sounds: ['base:photo', 'syl:gra', 'syl:fer'] },
  photons: { part: 'photo', card: 'ph_f', sounds: ['syl:fo', 'syl:tons'] },
  microbes: { part: 'micro', sounds: ['base:my', 'syl:crobes'] },
  microscopes: { part: 'micro', first: 5, base: 'scopes', sounds: ['syl:micro', 'base:scopes'] },
  biome: { part: 'bio', sounds: ['base:by', 'syl:ome'] },
  biotech: { part: 'bio', first: 3, base: 'tech', card: 'ch_k', sounds: ['syl:bio', 'syl:tech'] },
  geographic: { part: 'geo', first: 3, base: 'graphic', card: 'ph_f', sounds: ['syl:geo', 'base:graph', 'syl:ic'] },
  geographer: { part: 'geo', card: 'strong_beat', shift: true, sounds: ['syl:geo', 'syl:gra', 'syl:fer'] },
  zoology: { part: 'ology', card: 'ology', sounds: ['syl:zo', 'syl:ology'] },
  methodology: { part: 'ology', card: 'ology', sounds: ['base:method', 'syl:ology'] },
  odometer: { part: 'meter', card: 'strong_beat', shift: true, sounds: ['syl:o', 'syl:do', 'base:meter'] },
  graphical: { part: 'graph', card: 'ph_f', sounds: ['base:graph', 'syl:i_soft', 'syl:cal'] },
  telezump: { part: 'tele', sounds: ['syl:tele', 'base:zump'] },
  autoclug: { part: 'auto', sounds: ['base:auto', 'base:clug'] },
  microvump: { part: 'micro', sounds: ['syl:micro', 'base:vump'] },
  geoshog: { part: 'geo', sounds: ['syl:geo', 'base:shog'] },
  bioplish: { part: 'bio', sounds: ['syl:bio', 'base:plish'] },
  flimpmeter: { part: 'meter', sounds: ['base:flimp', 'base:meter'] },
  // S-500 (Claude, Dec 27): W8-L4 Blackout Hollow, new words
  telepathy: { part: 'tele', card: 'strong_beat', shift: true, sounds: ['syl:tele', 'syl:pa', 'syl:thy'] },
  autofocus: { part: 'auto', first: 3, base: 'focus', sounds: ['base:auto', 'syl:fo', 'syl:cus'] },
  autocomplete: { part: 'auto', first: 3, base: 'complete', sounds: ['base:auto', 'syl:com', 'syl:plete'] },
  photoshoot: { part: 'photo', first: 4, base: 'shoot', card: 'ph_f', sounds: ['base:photo', 'base:shoot'] },
  photocopies: { part: 'photo', first: 4, base: 'copies', card: 'ph_f', sounds: ['base:photo', 'syl:cop', 'syl:ies'] },
  microplastic: { part: 'micro', first: 5, base: 'plastic', sounds: ['syl:micro', 'syl:plas', 'syl:tic'] },
  biofuel: { part: 'bio', first: 3, base: 'fuel', sounds: ['syl:bio', 'base:fuel'] },
  biodegradable: { part: 'bio', first: 3, base: 'degradable', sounds: ['syl:bio', 'syl:de', 'base:grade', 'syl:able'] },
  geoscience: { part: 'geo', first: 3, base: 'science', sounds: ['syl:geo', 'base:sigh', 'syl:ance'] },
  topographic: { part: 'graph', card: 'ph_f', sounds: ['base:top', 'syl:o_soft', 'base:graph', 'syl:ic'] },
  altimeter: { part: 'meter', card: 'strong_beat', shift: true, sounds: ['syl:al', 'syl:ti_soft', 'base:meter'] },
  graphed: { part: 'graph', card: 'ph_f', sounds: ['base:graph', 't'] },
  teleclug: { part: 'tele', sounds: ['syl:tele', 'base:clug'] },
  autoflimp: { part: 'auto', sounds: ['base:auto', 'base:flimp'] },
  photoclug: { part: 'photo', sounds: ['base:photo', 'base:clug'] },
  microzump: { part: 'micro', sounds: ['syl:micro', 'base:zump'] },
  geovump: { part: 'geo', sounds: ['syl:geo', 'base:vump'] },
  plishmeter: { part: 'meter', sounds: ['base:plish', 'base:meter'] },
};

// The loud vowel of the word, as [its place among the checker's sounds, how many sounds the word has]. The mic uses it the way
// Shifting Sands does (S-425, S-431): a clear other vowel there is a miss or a Sound check.
export const GREEK_LOUD_VOWEL: Record<string, [number, number]> = {
  telephone: [1, 7], telegraph: [1, 8], telescope: [1, 8], telegram: [1, 8], telephoto: [5, 8], teleport: [1, 7],
  telecast: [1, 8], telepathic: [5, 9], auto: [0, 3], automatic: [4, 8], autograph: [0, 7], autopilot: [0, 8],
  automate: [0, 6], automation: [4, 8], automotive: [4, 8], autobiography: [5, 11], photo: [1, 4], photon: [1, 5],
  photograph: [1, 8], photocopy: [1, 8], photographic: [6, 10], photogenic: [5, 9], photography: [3, 9], photoelectric: [6, 12],
  microscope: [1, 9], microphone: [1, 8], microwave: [1, 8], microchip: [1, 8], microbe: [1, 6], microfilm: [1, 9],
  microscopic: [7, 11], microbiology: [7, 12], biology: [2, 7], biography: [2, 8], biologist: [2, 9], biomass: [1, 6],
  bionic: [2, 6], biometric: [4, 9], biochemist: [4, 9], geology: [2, 7], geography: [2, 8], geometry: [2, 8],
  geologist: [2, 9], geometric: [4, 9], ecology: [2, 7], technology: [4, 9], graph: [2, 4], graphic: [2, 6],
  graphics: [2, 7], graphite: [2, 6], graphing: [2, 6], phonograph: [1, 8], polygraph: [1, 8], infographic: [6, 10],
  meter: [1, 4], thermometer: [3, 8], speedometer: [4, 9], kilometer: [3, 8], centimeter: [1, 9], millimeter: [1, 8],
  diameter: [2, 7], perimeter: [3, 8],
  // S-478
  telescopic: [6, 10], telethon: [1, 7], automated: [0, 8], autonomy: [2, 7], photographer: [3, 9], photons: [1, 6],
  microbes: [1, 7], microscopes: [1, 10], biome: [1, 4], biotech: [1, 6], geographic: [5, 9], geographer: [2, 8],
  zoology: [2, 7], methodology: [5, 10], odometer: [2, 7], graphical: [2, 8],
  // S-500
  telepathy: [3, 8], autofocus: [0, 8], autocomplete: [8, 10], photoshoot: [1, 7], photocopies: [1, 9], microplastic: [7, 12],
  biofuel: [1, 7], biodegradable: [7, 13], geoscience: [4, 8], topographic: [6, 10], altimeter: [3, 8], graphed: [2, 5],
};
export const GREEK_R_VOWEL: Record<string, [number, number][]> = {
  biodiversity: [[6, 11]], geothermal: [[4, 8]],
};

export function greekOf(word?: string): GreekWord | null {
  return GREEK_WORDS[String(word || '').toLowerCase()] || null;
}

export function isGreekPattern(pattern?: string): boolean {
  const p = String(pattern || '');
  return GREEK_PATTERNS.includes(p) || GREEK_CARDS.includes(p);
}

/** The second card of a word: ch says k (technology), -ology (biology), the strong beat (photography) or ph says f (graph). */
export function greekCardOf(word?: string): string | undefined {
  return greekOf(word)?.card;
}

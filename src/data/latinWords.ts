// S-447 (Claude, Dec 25): words with a Latin prefix (con-, com-, in-, im-, ex-, sub-, inter-, trans-), from World 8 Level 1. One row
// per word: its prefix, the word that is left when the prefix comes off (only when that is a word a student may read in its place:
// port for import), and the sound key of every tile. The prefix is always the first tile; inter- is one tile.
// Built by Claude (tools/studio-tests/w8l1_list.py in the director's repo). Copy exactly; do not add or change a row.

/** The four locks of Rift Edge, two prefixes each. */
export const LATIN_PATTERNS = ['con_com', 'in_im', 'ex_sub', 'inter_trans'];
/** Cards that are never locks: in- and im- that mean not, and the n that turns to m. */
export const LATIN_CARDS = ['im_not', 'n_to_m'];

export type LatinPrefix = 'con' | 'com' | 'in' | 'im' | 'ex' | 'sub' | 'inter' | 'trans';

export interface LatinWord {
  prefix: LatinPrefix;
  base?: string;
  /** One sound belongs to the prefix and the base (connect, command, commit, transaction, transit, communicate, immigrate). */
  shared?: boolean;
  sounds: string[];
}

export const LATIN_WORDS: Record<string, LatinWord> = {
  // W8-L1 Rift Edge
  connect: { prefix: 'con', shared: true, sounds: ['syl:con', 'syl:nect'] },
  conclude: { prefix: 'con', sounds: ['syl:con', 'syl:clude'] },
  consult: { prefix: 'con', sounds: ['syl:con', 'syl:sult'] },
  confuse: { prefix: 'con', base: 'fuse', sounds: ['syl:con', 'base:fuse'] },
  convince: { prefix: 'con', sounds: ['syl:con', 'syl:vince'] },
  condense: { prefix: 'con', base: 'dense', sounds: ['syl:con', 'base:dense'] },
  concrete: { prefix: 'con', sounds: ['syl:con', 'syl:crete'] },
  contain: { prefix: 'con', sounds: ['syl:con', 'syl:tain'] },
  combine: { prefix: 'com', sounds: ['syl:com', 'syl:bine'] },
  compare: { prefix: 'com', sounds: ['syl:com', 'base:pare'] },
  complete: { prefix: 'com', sounds: ['syl:com', 'syl:plete'] },
  compete: { prefix: 'com', sounds: ['syl:com', 'syl:pete'] },
  compute: { prefix: 'com', sounds: ['syl:com', 'syl:pute'] },
  command: { prefix: 'com', shared: true, sounds: ['syl:com', 'syl:mand'] },
  commit: { prefix: 'com', shared: true, sounds: ['syl:com', 'syl:mit'] },
  complain: { prefix: 'com', base: 'plain', sounds: ['syl:com', 'syl:plain'] },
  include: { prefix: 'in', sounds: ['syl:in', 'syl:clude'] },
  invent: { prefix: 'in', base: 'vent', sounds: ['syl:in', 'base:vent'] },
  inflate: { prefix: 'in', sounds: ['syl:in', 'syl:flate'] },
  inhale: { prefix: 'in', sounds: ['syl:in', 'syl:hale'] },
  inspect: { prefix: 'in', sounds: ['syl:in', 'syl:spect'] },
  inactive: { prefix: 'in', base: 'active', sounds: ['syl:in', 'syl:ac', 'syl:tive'] },
  indirect: { prefix: 'in', base: 'direct', sounds: ['syl:in', 'syl:di', 'base:wreck'] },
  invisible: { prefix: 'in', base: 'visible', sounds: ['syl:in', 'syl:vis', 'syl:able'] },
  import: { prefix: 'im', base: 'port', sounds: ['syl:im', 'base:port'] },
  impress: { prefix: 'im', base: 'press', sounds: ['syl:im', 'base:press'] },
  impossible: { prefix: 'im', base: 'possible', sounds: ['syl:im', 'syl:poss', 'syl:able'] },
  imperfect: { prefix: 'im', base: 'perfect', sounds: ['syl:im', 'syl:per', 'syl:fect'] },
  impolite: { prefix: 'im', base: 'polite', sounds: ['syl:im', 'syl:po', 'syl:lite'] },
  impact: { prefix: 'im', base: 'pact', sounds: ['syl:im', 'syl:pact'] },
  impose: { prefix: 'im', sounds: ['syl:im', 'syl:pose'] },
  impulse: { prefix: 'im', base: 'pulse', sounds: ['syl:im', 'base:pulse'] },
  exhale: { prefix: 'ex', sounds: ['syl:ex', 'syl:hale'] },
  expand: { prefix: 'ex', sounds: ['syl:ex', 'syl:pand'] },
  extend: { prefix: 'ex', sounds: ['syl:ex', 'syl:tend'] },
  explode: { prefix: 'ex', sounds: ['syl:ex', 'syl:plode'] },
  exclude: { prefix: 'ex', sounds: ['syl:ex', 'syl:clude'] },
  exclaim: { prefix: 'ex', base: 'claim', sounds: ['syl:ex', 'base:claim'] },
  export: { prefix: 'ex', base: 'port', sounds: ['syl:ex', 'base:port'] },
  expel: { prefix: 'ex', sounds: ['syl:ex', 'syl:pel'] },
  submarine: { prefix: 'sub', base: 'marine', sounds: ['base:sub', 'syl:ma', 'syl:rine'] },
  submerge: { prefix: 'sub', base: 'merge', sounds: ['base:sub', 'base:merge'] },
  subtract: { prefix: 'sub', sounds: ['base:sub', 'syl:tract'] },
  subway: { prefix: 'sub', base: 'way', sounds: ['base:sub', 'base:way'] },
  submit: { prefix: 'sub', sounds: ['base:sub', 'syl:mit'] },
  subzero: { prefix: 'sub', base: 'zero', sounds: ['base:sub', 'syl:ze', 'syl:ro'] },
  subset: { prefix: 'sub', base: 'set', sounds: ['base:sub', 'base:set'] },
  subtitle: { prefix: 'sub', base: 'title', sounds: ['base:sub', 'syl:ti', 'syl:tle'] },
  interact: { prefix: 'inter', base: 'act', sounds: ['syl:inter', 'base:act'] },
  intersect: { prefix: 'inter', sounds: ['syl:inter', 'syl:sect'] },
  interlock: { prefix: 'inter', base: 'lock', sounds: ['syl:inter', 'base:lock'] },
  internet: { prefix: 'inter', base: 'net', sounds: ['syl:inter', 'base:net'] },
  intercept: { prefix: 'inter', sounds: ['syl:inter', 'syl:cept'] },
  interstate: { prefix: 'inter', base: 'state', sounds: ['syl:inter', 'base:state'] },
  interrupt: { prefix: 'inter', sounds: ['syl:inter', 'syl:rupt'] },
  interject: { prefix: 'inter', sounds: ['syl:inter', 'syl:ject'] },
  transport: { prefix: 'trans', base: 'port', sounds: ['syl:trans', 'base:port'] },
  transform: { prefix: 'trans', base: 'form', sounds: ['syl:trans', 'base:form'] },
  transmit: { prefix: 'trans', sounds: ['syl:trans', 'syl:mit'] },
  translate: { prefix: 'trans', base: 'late', sounds: ['syl:trans', 'base:late'] },
  transfer: { prefix: 'trans', sounds: ['syl:trans', 'syl:fer'] },
  transplant: { prefix: 'trans', base: 'plant', sounds: ['syl:trans', 'base:plant'] },
  transaction: { prefix: 'trans', base: 'action', shared: true, sounds: ['syl:trans', 'syl:ac', 'syl:tion'] },
  transit: { prefix: 'trans', shared: true, sounds: ['syl:trans', 'syl:it'] },
  conflimp: { prefix: 'con', sounds: ['syl:con', 'base:flimp'] },
  comblap: { prefix: 'com', sounds: ['syl:com', 'base:blap'] },
  convump: { prefix: 'con', sounds: ['syl:con', 'base:vump'] },
  inshog: { prefix: 'in', sounds: ['syl:in', 'base:shog'] },
  implish: { prefix: 'im', sounds: ['syl:im', 'base:plish'] },
  inchib: { prefix: 'in', sounds: ['syl:in', 'base:chib'] },
  exclug: { prefix: 'ex', sounds: ['syl:ex', 'base:clug'] },
  subflotch: { prefix: 'sub', sounds: ['base:sub', 'base:flotch'] },
  exvump: { prefix: 'ex', sounds: ['syl:ex', 'base:vump'] },
  interzump: { prefix: 'inter', sounds: ['syl:inter', 'base:zump'] },
  transblap: { prefix: 'trans', sounds: ['syl:trans', 'base:blap'] },
  interflimp: { prefix: 'inter', sounds: ['syl:inter', 'base:flimp'] },
  // S-478 (Claude, Dec 27): W8-L3 Hydra Pools, new words
  confirm: { prefix: 'con', base: 'firm', sounds: ['syl:con', 'base:firm'] },
  confess: { prefix: 'con', sounds: ['syl:con', 'syl:fess'] },
  comment: { prefix: 'com', shared: true, sounds: ['syl:com', 'syl:ment'] },
  compose: { prefix: 'com', base: 'pose', sounds: ['syl:com', 'syl:pose'] },
  insist: { prefix: 'in', sounds: ['syl:in', 'syl:sist'] },
  inform: { prefix: 'in', base: 'form', sounds: ['syl:in', 'base:form'] },
  incomplete: { prefix: 'in', base: 'complete', sounds: ['syl:in', 'syl:com', 'syl:plete'] },
  imbalance: { prefix: 'im', base: 'balance', sounds: ['syl:im', 'syl:bal', 'syl:ance'] },
  explain: { prefix: 'ex', base: 'plain', sounds: ['syl:ex', 'syl:plain'] },
  extinct: { prefix: 'ex', sounds: ['syl:ex', 'syl:tinct'] },
  subside: { prefix: 'sub', base: 'side', sounds: ['base:sub', 'base:side'] },
  subplot: { prefix: 'sub', base: 'plot', sounds: ['base:sub', 'base:plot'] },
  interpret: { prefix: 'inter', sounds: ['syl:inter', 'syl:pret'] },
  interval: { prefix: 'inter', sounds: ['syl:inter', 'syl:val'] },
  translation: { prefix: 'trans', sounds: ['syl:trans', 'base:lay', 'syl:tion'] },
  transatlantic: { prefix: 'trans', base: 'atlantic', sounds: ['syl:trans', 'syl:at', 'syl:lan', 'syl:tic'] },
  conshog: { prefix: 'con', sounds: ['syl:con', 'base:shog'] },
  imflotch: { prefix: 'im', sounds: ['syl:im', 'base:flotch'] },
  inzump: { prefix: 'in', sounds: ['syl:in', 'base:zump'] },
  exflimp: { prefix: 'ex', sounds: ['syl:ex', 'base:flimp'] },
  subshog: { prefix: 'sub', sounds: ['base:sub', 'base:shog'] },
  transclug: { prefix: 'trans', sounds: ['syl:trans', 'base:clug'] },
  // S-500 (Claude, Dec 27): W8-L4 Blackout Hollow, new words
  construct: { prefix: 'con', sounds: ['syl:con', 'syl:struct'] },
  consider: { prefix: 'con', sounds: ['syl:con', 'syl:sid', 'syl:er'] },
  communicate: { prefix: 'com', shared: true, sounds: ['syl:com', 'syl:mu', 'syl:ni', 'syl:cate'] },
  inhabit: { prefix: 'in', base: 'habit', sounds: ['syl:in', 'syl:hab', 'syl:it'] },
  imprint: { prefix: 'im', base: 'print', sounds: ['syl:im', 'base:print'] },
  immigrate: { prefix: 'im', shared: true, sounds: ['syl:im', 'syl:ma', 'syl:grate'] },
  explore: { prefix: 'ex', sounds: ['syl:ex', 'syl:plore'] },
  expect: { prefix: 'ex', sounds: ['syl:ex', 'syl:pect'] },
  subtotal: { prefix: 'sub', base: 'total', sounds: ['base:sub', 'base:toe', 'syl:tal'] },
  intersection: { prefix: 'inter', base: 'section', sounds: ['syl:inter', 'syl:sec', 'syl:tion'] },
  interface: { prefix: 'inter', base: 'face', sounds: ['syl:inter', 'base:face'] },
  translucent: { prefix: 'trans', sounds: ['syl:trans', 'syl:lu', 'base:sent'] },
  comzump: { prefix: 'com', sounds: ['syl:com', 'base:zump'] },
  imvump: { prefix: 'im', sounds: ['syl:im', 'base:vump'] },
  exshog: { prefix: 'ex', sounds: ['syl:ex', 'base:shog'] },
  subplish: { prefix: 'sub', sounds: ['base:sub', 'base:plish'] },
  interclug: { prefix: 'inter', sounds: ['syl:inter', 'base:clug'] },
  transvump: { prefix: 'trans', sounds: ['syl:trans', 'base:vump'] },
};

/** in- and im- mean not in these words. */
export const LATIN_NOT_WORDS = ['inactive', 'indirect', 'invisible', 'impossible', 'imperfect', 'impolite', 'incomplete', 'imbalance']; // S-478: the last two

// The loud vowel of the base, as [its place among the checker's sounds, how many sounds the word has]. The mic uses it the way
// Shifting Sands does (S-425, S-431): a clear other vowel there is a miss or a Sound check.
export const LATIN_LOUD_VOWEL: Record<string, [number, number]> = {
  connect: [3, 6], conclude: [5, 7], consult: [4, 7], confuse: [4, 6], convince: [4, 7], condense: [4, 7],
  concrete: [5, 7], contain: [4, 6], combine: [4, 6], complete: [5, 7], compete: [4, 6], compute: [4, 6],
  command: [3, 6], commit: [3, 5], complain: [5, 7], include: [4, 6], invent: [3, 6], inflate: [4, 6],
  inhale: [3, 5], inspect: [4, 7], inactive: [2, 7], indirect: [5, 8], invisible: [3, 9], impress: [4, 6],
  impossible: [3, 9], impolite: [5, 7], impact: [3, 6], impose: [3, 5], impulse: [3, 6], exhale: [4, 6],
  expand: [4, 7], extend: [4, 7], explode: [5, 7], exclude: [5, 7], exclaim: [5, 7], expel: [4, 6],
  submarine: [6, 8], subtract: [5, 8], subway: [4, 5], submit: [4, 6], subzero: [5, 6], subset: [4, 6],
  subtitle: [4, 8], interact: [5, 8], intersect: [5, 8], interlock: [5, 7], internet: [5, 7], intercept: [5, 8],
  interstate: [6, 8], interrupt: [5, 8], interject: [5, 8], transmit: [6, 8], translate: [6, 8], transplant: [7, 10],
  transaction: [5, 10], transit: [5, 7],
  // S-478
  confess: [4, 6], comment: [3, 6], compose: [4, 6], insist: [3, 6], incomplete: [7, 9], imbalance: [3, 8],
  explain: [5, 7], extinct: [4, 8], subside: [4, 6], subplot: [5, 7], translation: [6, 10], transatlantic: [8, 13],
  // S-500
  construct: [6, 9], consider: [4, 7], communicate: [3, 9], inhabit: [3, 7], imprint: [4, 7], expect: [4, 7],
  subtotal: [4, 8], intersection: [5, 10], interface: [5, 7], translucent: [6, 11],
};
export const LATIN_R_VOWEL: Record<string, [number, number][]> = {
  import: [[3, 5]], imperfect: [[3, 8]], export: [[4, 6]], submerge: [[4, 6]], transport: [[6, 8]], transform: [[6, 8]],
  transfer: [[6, 7]],
  // S-478
  confirm: [[4, 6]], inform: [[3, 5]],
  // S-500
  explore: [[5, 6]],
};

export function latinOf(word?: string): LatinWord | null {
  return LATIN_WORDS[String(word || '').toLowerCase()] || null;
}

export function isLatinPattern(pattern?: string): boolean {
  const p = String(pattern || '');
  return LATIN_PATTERNS.includes(p) || LATIN_CARDS.includes(p);
}

/** The second card of a word: im- that means not (impossible), or the n that turned to m (import, combine). */
export function latinCardOf(word?: string): string | undefined {
  const w = String(word || '').toLowerCase();
  if (LATIN_NOT_WORDS.includes(w)) return 'im_not';
  const p = latinOf(w)?.prefix;
  return p === 'com' || p === 'im' ? 'n_to_m' : undefined;
}

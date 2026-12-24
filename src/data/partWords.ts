// S-415 (Claude, Dec 24): words with a longer ending (-tion, -sion, -ture, -able, -ible) or a root (port, struct, ject, rupt, spect,
// dict, tract, form), from World 7 Level 4. One row per word: its ending or its root, the word it comes from when that is a word
// a student may read in its place (inspect for inspection), and the sound key of every tile.
// Built by Claude (tools/studio-tests/w7l4_list.py in the director's repo). Copy exactly; do not add or change a row.

/** The four locks of Shifting Sands. roots is also the card that says what a root is. */
export const PART_PATTERNS = ['tion_sion', 'ture', 'able', 'roots'];
/** Two roots a card. These are never locks: a root word shows its own card once the roots card has been seen. */
export const ROOT_CARDS = ['port_struct', 'ject_rupt', 'spect_dict', 'tract_form'];

/** How the ending sounds: action, invasion, picture, readable. */
export type PartEnd = 'shun' | 'zhun' | 'cher' | 'able';

export interface PartWord {
  end?: PartEnd;
  root?: string;
  base?: string;
  sounds: string[];
}

export const PART_WORDS: Record<string, PartWord> = {
  // W7-L4 Shifting Sands
  action: { end: 'shun', base: 'act', sounds: ['syl:ac', 'syl:tion'] },
  station: { end: 'shun', sounds: ['syl:sta', 'syl:tion'] },
  motion: { end: 'shun', sounds: ['syl:mo', 'syl:tion'] },
  direction: { end: 'shun', base: 'direct', sounds: ['syl:di', 'base:wreck', 'syl:tion'] },
  protection: { end: 'shun', base: 'protect', sounds: ['syl:pro', 'base:teck', 'syl:tion'] },
  inspection: { end: 'shun', base: 'inspect', sounds: ['syl:in', 'syl:spec', 'syl:tion'] },
  construction: { end: 'shun', base: 'construct', sounds: ['syl:con', 'syl:struc', 'syl:tion'] },
  prediction: { end: 'shun', base: 'predict', sounds: ['base:predict', 'syl:tion'] },
  eruption: { end: 'shun', base: 'erupt', sounds: ['syl:e', 'base:rup', 'syl:tion'] },
  information: { end: 'shun', base: 'inform', sounds: ['syl:in', 'syl:for', 'base:may', 'syl:tion'] },
  tension: { end: 'shun', base: 'tense', sounds: ['base:ten', 'syl:tion'] },
  expansion: { end: 'shun', base: 'expand', sounds: ['syl:ex', 'base:pan', 'syl:tion'] },
  extension: { end: 'shun', base: 'extend', sounds: ['syl:ex', 'base:ten', 'syl:tion'] },
  invasion: { end: 'zhun', base: 'invade', sounds: ['syl:in', 'base:vay', 'syl:zhun'] },
  explosion: { end: 'zhun', base: 'explode', sounds: ['syl:ex', 'base:ploe', 'syl:zhun'] },
  version: { end: 'zhun', sounds: ['syl:ver', 'syl:zhun'] },
  picture: { end: 'cher', sounds: ['base:pick', 'syl:ture'] },
  future: { end: 'cher', sounds: ['syl:fu', 'syl:ture'] },
  nature: { end: 'cher', sounds: ['syl:na', 'syl:ture'] },
  capture: { end: 'cher', sounds: ['syl:cap', 'syl:ture'] },
  mixture: { end: 'cher', sounds: ['base:mix', 'syl:ture'] },
  creature: { end: 'cher', sounds: ['base:cree', 'syl:ture'] },
  adventure: { end: 'cher', sounds: ['syl:ad', 'base:ven', 'syl:ture'] },
  structure: { end: 'cher', sounds: ['syl:struc', 'syl:ture'] },
  texture: { end: 'cher', base: 'text', sounds: ['syl:tex', 'syl:ture'] },
  fracture: { end: 'cher', sounds: ['syl:frac', 'syl:ture'] },
  culture: { end: 'cher', sounds: ['base:cull', 'syl:ture'] },
  feature: { end: 'cher', base: 'feat', sounds: ['syl:fea', 'syl:ture'] },
  lecture: { end: 'cher', sounds: ['syl:lec', 'syl:ture'] },
  moisture: { end: 'cher', base: 'moist', sounds: ['syl:mois', 'syl:ture'] },
  departure: { end: 'cher', base: 'depart', sounds: ['syl:de', 'syl:par', 'syl:ture'] },
  furniture: { end: 'cher', sounds: ['base:fur', 'syl:ni', 'syl:ture'] },
  readable: { end: 'able', sounds: ['base:read', 'syl:able'] },
  washable: { end: 'able', sounds: ['base:wash', 'syl:able'] },
  enjoyable: { end: 'able', base: 'enjoy', sounds: ['syl:en', 'base:joy', 'syl:able'] },
  fixable: { end: 'able', base: 'fix', sounds: ['base:fix', 'syl:able'] },
  portable: { end: 'able', base: 'port', sounds: ['base:port', 'syl:able'] },
  predictable: { end: 'able', base: 'predict', sounds: ['syl:pre', 'syl:dict', 'syl:able'] },
  affordable: { end: 'able', base: 'afford', sounds: ['syl:af', 'syl:ford', 'syl:able'] },
  remarkable: { end: 'able', base: 'remark', sounds: ['syl:re', 'base:mark', 'syl:able'] },
  dependable: { end: 'able', base: 'depend', sounds: ['syl:de', 'syl:pend', 'syl:able'] },
  reasonable: { end: 'able', base: 'reason', sounds: ['syl:re', 'syl:zun', 'syl:able'] },
  visible: { end: 'able', sounds: ['syl:vis', 'syl:able'] },
  possible: { end: 'able', sounds: ['syl:poss', 'syl:able'] },
  invisible: { end: 'able', sounds: ['syl:in', 'syl:vis', 'syl:able'] },
  flexible: { end: 'able', base: 'flex', sounds: ['base:flex', 'syl:able'] },
  sensible: { end: 'able', base: 'sense', sounds: ['base:sense', 'syl:able'] },
  incredible: { end: 'able', sounds: ['syl:in', 'syl:cred', 'syl:able'] },
  report: { root: 'port', sounds: ['syl:re', 'base:port'] },
  export: { root: 'port', sounds: ['syl:ex', 'base:port'] },
  construct: { root: 'struct', sounds: ['syl:con', 'syl:struct'] },
  instruct: { root: 'struct', sounds: ['syl:in', 'syl:struct'] },
  reject: { root: 'ject', sounds: ['syl:re', 'syl:ject'] },
  inject: { root: 'ject', sounds: ['syl:in', 'syl:ject'] },
  erupt: { root: 'rupt', sounds: ['syl:e', 'syl:rupt'] },
  interrupt: { root: 'rupt', sounds: ['syl:in', 'syl:ter', 'syl:rupt'] },
  inspect: { root: 'spect', sounds: ['syl:in', 'syl:spect'] },
  respect: { root: 'spect', sounds: ['syl:re', 'syl:spect'] },
  predict: { root: 'dict', sounds: ['syl:pre', 'syl:dict'] },
  contradict: { root: 'dict', sounds: ['syl:con', 'syl:tra', 'syl:dict'] },
  subtract: { root: 'tract', sounds: ['base:sub', 'syl:tract'] },
  distract: { root: 'tract', sounds: ['syl:dis', 'syl:tract'] },
  inform: { root: 'form', sounds: ['syl:in', 'base:form'] },
  perform: { root: 'form', sounds: ['syl:per', 'base:form'] },
  zumption: { end: 'shun', sounds: ['base:zump', 'syl:tion'] },
  flimption: { end: 'shun', sounds: ['base:flimp', 'syl:tion'] },
  blaption: { end: 'shun', sounds: ['base:blap', 'syl:tion'] },
  zockture: { end: 'cher', sounds: ['base:zock', 'syl:ture'] },
  vumpture: { end: 'cher', sounds: ['base:vump', 'syl:ture'] },
  shogture: { end: 'cher', sounds: ['base:shog', 'syl:ture'] },
  zumpable: { end: 'able', sounds: ['base:zump', 'syl:able'] },
  zockable: { end: 'able', sounds: ['base:zock', 'syl:able'] },
  plishible: { end: 'able', sounds: ['base:plish', 'syl:able'] },
  prestruct: { root: 'struct', sounds: ['syl:pre', 'syl:struct'] },
  misrupt: { root: 'rupt', sounds: ['syl:mis', 'syl:rupt'] },
  unject: { root: 'ject', sounds: ['syl:un', 'syl:ject'] },
};

// S-430 (Claude, Dec 24): how many of the checker's sounds each tile holds, for the tiles before the ending (a root word: every
// tile). Only words with two or more such tiles are listed; the mic uses it to say which tile a miss sits in. direction, eruption
// and erupt are left out: the checker hears their first vowel and the r as one sound across two tiles.
export const PART_TILE_SOUNDS: Record<string, number[]> = {
  protection: [3, 3], inspection: [2, 4], construction: [3, 5], information: [2, 2, 2], expansion: [3, 3], extension: [3, 3],
  invasion: [2, 2], explosion: [3, 3], adventure: [2, 3], departure: [2, 2], furniture: [2, 2], enjoyable: [2, 2],
  predictable: [3, 4], affordable: [1, 3], remarkable: [2, 3], dependable: [2, 4], reasonable: [2, 3], invisible: [2, 3],
  incredible: [2, 4], report: [2, 3], export: [3, 3], construct: [3, 6], instruct: [2, 6], reject: [2, 4], inject: [2, 4],
  interrupt: [2, 2, 4], inspect: [2, 5], respect: [2, 5], predict: [3, 4], contradict: [3, 3, 4], subtract: [3, 5],
  distract: [3, 5], inform: [2, 3], perform: [2, 3],
};

// S-425 (Claude, Dec 24): the loud vowel of each Shifting Sands word: [which of the checker's sounds it is, counted from 0,
// how many sounds the word has]. Words whose loud vowel is a vowel with r (report, portable, version) are left out.
export const PART_LOUD_VOWEL: Record<string, [number, number]> = {
  action: [0, 5], station: [2, 6], motion: [1, 5], direction: [2, 7], protection: [4, 9], inspection: [4, 9],
  construction: [6, 11], prediction: [4, 9], eruption: [1, 6], information: [5, 9], tension: [1, 6], expansion: [4, 9],
  extension: [4, 9], invasion: [3, 7], explosion: [5, 9], picture: [1, 5], future: [2, 5], nature: [1, 4], capture: [1, 5],
  mixture: [1, 6], creature: [2, 5], adventure: [3, 7], structure: [3, 7], texture: [1, 6], fracture: [2, 6], culture: [1, 5],
  feature: [1, 4], lecture: [1, 5], moisture: [1, 5], readable: [1, 7], washable: [1, 7], enjoyable: [3, 8], fixable: [1, 8],
  predictable: [4, 11], dependable: [3, 10], reasonable: [1, 9], visible: [1, 7], possible: [1, 7], invisible: [3, 9],
  flexible: [2, 9], sensible: [1, 8], incredible: [4, 10], export: [0, 6], construct: [6, 9], instruct: [5, 8], reject: [3, 6],
  inject: [3, 6], erupt: [1, 4], interrupt: [5, 8], inspect: [4, 7], respect: [4, 7], predict: [4, 7], contradict: [7, 10],
  subtract: [5, 8], distract: [5, 8],
};

// S-431 (Claude, Dec 24): the vowel with r that carries a Shifting Sands word or its root (export, report, perform), as
// [its place among the checker's sounds, how many sounds the word has]. S-425 left these words out. perform has two rows:
// the er of per- too, so "preform" is caught.
export const PART_R_VOWEL: Record<string, [number, number][]> = {
  version: [[1, 5]], departure: [[3, 6]], furniture: [[1, 6]], portable: [[1, 7]], affordable: [[2, 8]], remarkable: [[3, 9]],
  report: [[3, 5]], export: [[4, 6]], inform: [[3, 5]], perform: [[3, 5], [1, 5]],
};

export function partOf(word?: string): PartWord | null {
  return PART_WORDS[String(word || '').toLowerCase()] || null;
}

export function isPartPattern(pattern?: string): boolean {
  const p = String(pattern || '');
  return PART_PATTERNS.includes(p) || ROOT_CARDS.includes(p);
}

/** The card for a word's own root, or undefined. */
export function rootCardOf(word?: string): string | undefined {
  const root = partOf(word)?.root;
  return root ? ROOT_CARDS.find((c) => c.split('_').includes(root)) : undefined;
}

// S-395 (Claude, Dec 23): words with a prefix (un-, re-, pre-, dis-, mis-), from World 7 Level 3. One row per word: its prefix and
// its base. A word whose base is one tile (un | lock) plays the prefix, then the base word. A longer base is split into its beats
// (un | ex | pect | ed); parts then lists the sound key of every tile.
// Built by Claude (tools/studio-tests/w7l3_list.py in the director's repo). Copy exactly; do not add or change a row.

/** The four prefix locks. dis- and mis- share one. */
export const PREFIX_PATTERNS = ['un', 're', 'pre', 'dis_mis'];
/** The rule card that says what a prefix is. It is never a lock; the Forge shows it once, before the first prefix card. */
export const PREFIX_CARD = 'prefix';

export type Prefix = 'un' | 're' | 'pre' | 'dis' | 'mis';

export interface PrefixWord {
  prefix: Prefix;
  base: string;
  parts?: string[];
}

export const PREFIX_WORDS: Record<string, PrefixWord> = {
  // W7-L3 Gilded Crypt
  unlock: { prefix: 'un', base: 'lock' },
  unfair: { prefix: 'un', base: 'fair' },
  unsafe: { prefix: 'un', base: 'safe' },
  unclear: { prefix: 'un', base: 'clear' },
  unseen: { prefix: 'un', base: 'seen' },
  unpack: { prefix: 'un', base: 'pack' },
  unfold: { prefix: 'un', base: 'fold' },
  unhappy: { prefix: 'un', base: 'happy', parts: ['syl:un', 'syl:hap', 'syl:py'] },
  uncommon: { prefix: 'un', base: 'common', parts: ['syl:un', 'syl:com', 'syl:mon'] },
  unexpected: { prefix: 'un', base: 'expected', parts: ['syl:un', 'syl:ex', 'syl:pect', 'syl:id'] },
  unfinished: { prefix: 'un', base: 'finished', parts: ['syl:un', 'syl:fin', 'syl:ish', 't'] },
  unprotected: { prefix: 'un', base: 'protected', parts: ['syl:un', 'syl:pro', 'syl:tect', 'syl:id'] },
  unlimited: { prefix: 'un', base: 'limited', parts: ['syl:un', 'syl:lim', 'syl:it', 'syl:id'] },
  unstable: { prefix: 'un', base: 'stable', parts: ['syl:un', 'syl:sta', 'syl:ble'] },
  unbroken: { prefix: 'un', base: 'broken', parts: ['syl:un', 'syl:bro', 'syl:ken'] },
  uneven: { prefix: 'un', base: 'even', parts: ['syl:un', 'syl:e', 'syl:ven'] },
  restart: { prefix: 're', base: 'start' },
  refill: { prefix: 're', base: 'fill' },
  rewrite: { prefix: 're', base: 'write' },
  replay: { prefix: 're', base: 'play' },
  reuse: { prefix: 're', base: 'use' },
  repay: { prefix: 're', base: 'pay' },
  return: { prefix: 're', base: 'turn' },
  rejoin: { prefix: 're', base: 'join' },
  replace: { prefix: 're', base: 'place' },
  recharge: { prefix: 're', base: 'charge' },
  reconnect: { prefix: 're', base: 'connect', parts: ['syl:re', 'syl:con', 'syl:nect'] },
  reconsider: { prefix: 're', base: 'consider', parts: ['syl:re', 'syl:con', 'syl:sid', 'syl:er'] },
  reconstruct: { prefix: 're', base: 'construct', parts: ['syl:re', 'syl:con', 'syl:struct'] },
  reinvent: { prefix: 're', base: 'invent', parts: ['syl:re', 'syl:in', 'base:vent'] },
  reappear: { prefix: 're', base: 'appear', parts: ['syl:re', 'syl:ap', 'syl:pear'] },
  restore: { prefix: 're', base: 'store' },
  preset: { prefix: 'pre', base: 'set' },
  prepaid: { prefix: 'pre', base: 'paid' },
  preteen: { prefix: 'pre', base: 'teen' },
  precook: { prefix: 'pre', base: 'cook' },
  predate: { prefix: 'pre', base: 'date' },
  prepay: { prefix: 'pre', base: 'pay' },
  predawn: { prefix: 'pre', base: 'dawn' },
  presale: { prefix: 'pre', base: 'sale' },
  prewar: { prefix: 'pre', base: 'war' },
  preseason: { prefix: 'pre', base: 'season', parts: ['syl:pre', 'base:sea', 'syl:son'] },
  prefix: { prefix: 'pre', base: 'fix' },
  prevent: { prefix: 'pre', base: 'vent' },
  prepare: { prefix: 'pre', base: 'pare' },
  prejudge: { prefix: 'pre', base: 'judge' },
  prehistoric: { prefix: 'pre', base: 'historic', parts: ['syl:pre', 'syl:his', 'syl:tor', 'syl:ic'] },
  prepayment: { prefix: 'pre', base: 'payment', parts: ['syl:pre', 'base:pay', 'syl:ment'] },
  dislike: { prefix: 'dis', base: 'like' },
  disagree: { prefix: 'dis', base: 'agree', parts: ['syl:dis', 'syl:a_soft', 'syl:gree'] },
  distrust: { prefix: 'dis', base: 'trust' },
  disarm: { prefix: 'dis', base: 'arm' },
  disorder: { prefix: 'dis', base: 'order', parts: ['syl:dis', 'base:or', 'syl:der'] },
  disconnect: { prefix: 'dis', base: 'connect', parts: ['syl:dis', 'syl:con', 'syl:nect'] },
  disappear: { prefix: 'dis', base: 'appear', parts: ['syl:dis', 'syl:ap', 'syl:pear'] },
  disrespect: { prefix: 'dis', base: 'respect', parts: ['syl:dis', 'syl:re', 'syl:spect'] },
  mistake: { prefix: 'mis', base: 'take' },
  misplace: { prefix: 'mis', base: 'place' },
  misspell: { prefix: 'mis', base: 'spell' },
  mislead: { prefix: 'mis', base: 'lead' },
  misjudge: { prefix: 'mis', base: 'judge' },
  mistreat: { prefix: 'mis', base: 'treat' },
  misinform: { prefix: 'mis', base: 'inform', parts: ['syl:mis', 'syl:in', 'base:form'] },
  misunderstand: { prefix: 'mis', base: 'understand', parts: ['syl:mis', 'syl:un', 'syl:der', 'syl:stand'] },
  unzump: { prefix: 'un', base: 'zump' },
  unshog: { prefix: 'un', base: 'shog' },
  unblap: { prefix: 'un', base: 'blap' },
  reflimp: { prefix: 're', base: 'flimp' },
  rezock: { prefix: 're', base: 'zock' },
  rechib: { prefix: 're', base: 'chib' },
  prevump: { prefix: 'pre', base: 'vump' },
  precraim: { prefix: 'pre', base: 'craim' },
  preploon: { prefix: 'pre', base: 'ploon' },
  disclug: { prefix: 'dis', base: 'clug' },
  misplish: { prefix: 'mis', base: 'plish' },
  disflotch: { prefix: 'dis', base: 'flotch' },
};

export function prefixOf(word?: string): PrefixWord | null {
  return PREFIX_WORDS[String(word || '').toLowerCase()] || null;
}

export function isPrefixPattern(pattern?: string): boolean {
  const p = String(pattern || '');
  return PREFIX_PATTERNS.includes(p) || p === PREFIX_CARD;
}

/** S-404: each real base word's own reading pattern (and vowel sound), as an earlier level has it. The mic checks the base by it. */
export const PREFIX_BASE_RULES: Record<string, { pattern: string; vowelSound?: string }> = {
  lock: { pattern: 'ck' },
  fair: { pattern: 'air', vowelSound: 'air' },
  safe: { pattern: 'a_e' },
  clear: { pattern: 'ear', vowelSound: 'ear' },
  seen: { pattern: 'ee', vowelSound: 'e_e' },
  pack: { pattern: 'ck' },
  fold: { pattern: 'long_closed', vowelSound: 'o_e' },
  happy: { pattern: 'y_e' },
  common: { pattern: 'vccv' },
  expected: { pattern: 'multi3' },
  finished: { pattern: 'ed' },
  protected: { pattern: 'ed' },
  limited: { pattern: 'multi3' },
  stable: { pattern: 'cle' },
  broken: { pattern: 'open' },
  even: { pattern: 'open' },
  start: { pattern: 'ar', vowelSound: 'ar' },
  fill: { pattern: 'floss', vowelSound: 'll' },
  write: { pattern: 'kn_wr', vowelSound: 'i_e' },
  play: { pattern: 'ay', vowelSound: 'a_e' },
  use: { pattern: 'u_e' },
  pay: { pattern: 'ay', vowelSound: 'a_e' },
  turn: { pattern: 'ur', vowelSound: 'er' },
  join: { pattern: 'oi', vowelSound: 'oi' },
  place: { pattern: 'soft_c', vowelSound: 's' },
  charge: { pattern: 'ar', vowelSound: 'ar' },
  connect: { pattern: 'vccv' },
  consider: { pattern: 'multi3' },
  construct: { pattern: 'vcccv' },
  invent: { pattern: 'vccv' },
  appear: { pattern: 'open' },
  store: { pattern: 'ore', vowelSound: 'or' },
  set: { pattern: 'e' },
  paid: { pattern: 'ai', vowelSound: 'a_e' },
  teen: { pattern: 'ee', vowelSound: 'e_e' },
  cook: { pattern: 'oo', vowelSound: 'oo_book' },
  date: { pattern: 'a_e' },
  dawn: { pattern: 'aw', vowelSound: 'aw' },
  sale: { pattern: 'a_e' },
  war: { pattern: 'w_rule', vowelSound: 'or' },
  season: { pattern: 'open' },
  fix: { pattern: 'i' },
  vent: { pattern: 'nt' },
  pare: { pattern: 'are', vowelSound: 'air' },
  judge: { pattern: 'soft_g', vowelSound: 'j' },
  historic: { pattern: 'multi3' },
  payment: { pattern: 'ness_ment' },
  like: { pattern: 'i_e' },
  agree: { pattern: 'open' },
  trust: { pattern: 'st' },
  arm: { pattern: 'ar', vowelSound: 'ar' },
  order: { pattern: 'vccv' },
  respect: { pattern: 'open' },
  take: { pattern: 'a_e' },
  spell: { pattern: 'floss', vowelSound: 'll' },
  lead: { pattern: 'ea', vowelSound: 'e_e' },
  treat: { pattern: 'ea', vowelSound: 'e_e' },
  inform: { pattern: 'vccv' },
  understand: { pattern: 'multi3' },
};

/** The sound key a tile of a prefix word plays: syl:un, then base:lock or the beat's own key. */
export function prefixTileKey(info: PrefixWord, idx: number): string {
  return info.parts?.[idx] || (idx === 0 ? `syl:${info.prefix}` : `base:${info.base}`);
}

// S-368 (Claude, Dec 22): words with an ending (-s and -es, -ed, -ing), from World 7. One row per word: its base word, the
// sound its ending makes, and the base word's own reading pattern (so the mic checks the base the way its earlier level did).
// rule: the spelling change its rule card teaches (dbl: stop, stopped. drop_e: hope, hoping).
// Built by Claude (tools/studio-tests/w7l1_list.py in the director's repo). Copy exactly; do not add or change a row.

export const ENDING_PATTERNS = ['s_es', 'ed', 'ing'];
/** Rule cards for the two spelling changes. They are never locks. */
export const ENDING_SPELLING_RULES = ['dbl', 'drop_e'];

export type EndingSound = 's' | 'z' | 'iz' | 't' | 'd' | 'id' | 'ing';

export interface EndingWord {
  base: string;
  end: EndingSound;
  basePattern?: string;
  baseSound?: string;
  rule?: 'dbl' | 'drop_e';
}

export const ENDING_WORDS: Record<string, EndingWord> = {
  // W7-L1 Vault Gate
  days: { base: 'day', end: 'z', basePattern: 'ay', baseSound: 'a_e' },
  things: { base: 'thing', end: 'z', basePattern: 'ng' },
  hands: { base: 'hand', end: 'z', basePattern: 'nd' },
  points: { base: 'point', end: 's', basePattern: 'oi', baseSound: 'oi' },
  plans: { base: 'plan', end: 'z', basePattern: 'a' },
  rules: { base: 'rule', end: 'z', basePattern: 'u_e', baseSound: 'u_e_oo' },
  steps: { base: 'step', end: 's', basePattern: 'st' },
  stones: { base: 'stone', end: 'z', basePattern: 'o_e' },
  locks: { base: 'lock', end: 's', basePattern: 'ck' },
  boxes: { base: 'box', end: 'iz', basePattern: 'o' },
  classes: { base: 'class', end: 'iz', basePattern: 'floss' },
  wishes: { base: 'wish', end: 'iz', basePattern: 'sh' },
  matches: { base: 'match', end: 'iz', basePattern: 'tch' },
  branches: { base: 'branch', end: 'iz', basePattern: 'ch' },
  torches: { base: 'torch', end: 'iz', basePattern: 'or', baseSound: 'or' },
  flashes: { base: 'flash', end: 'iz', basePattern: 'sh' },
  planets: { base: 'planet', end: 's', basePattern: 'flex' },
  limits: { base: 'limit', end: 's', basePattern: 'flex' },
  signals: { base: 'signal', end: 'z', basePattern: 'vccv' },
  establishes: { base: 'establish', end: 'iz', basePattern: 'multi3' },
  started: { base: 'start', end: 'id', basePattern: 'ar', baseSound: 'ar' },
  wanted: { base: 'want', end: 'id', basePattern: 'w_rule', baseSound: 'o' },
  landed: { base: 'land', end: 'id', basePattern: 'nd' },
  melted: { base: 'melt', end: 'id', basePattern: 'lt' },
  collected: { base: 'collect', end: 'id', basePattern: 'vccv' },
  invented: { base: 'invent', end: 'id', basePattern: 'vccv' },
  protected: { base: 'protect', end: 'id', basePattern: 'open' },
  helped: { base: 'help', end: 't', basePattern: 'lp' },
  jumped: { base: 'jump', end: 't', basePattern: 'mp' },
  stopped: { base: 'stop', end: 't', basePattern: 'st', rule: 'dbl' },
  dropped: { base: 'drop', end: 't', basePattern: 'dr', rule: 'dbl' },
  hoped: { base: 'hope', end: 't', basePattern: 'o_e', rule: 'drop_e' },
  marched: { base: 'march', end: 't', basePattern: 'ar', baseSound: 'ar' },
  finished: { base: 'finish', end: 't', basePattern: 'flex' },
  locked: { base: 'lock', end: 't', basePattern: 'ck' },
  attacked: { base: 'attack', end: 't', basePattern: 'vccv' },
  played: { base: 'play', end: 'd', basePattern: 'ay', baseSound: 'a_e' },
  turned: { base: 'turn', end: 'd', basePattern: 'ur', baseSound: 'er' },
  named: { base: 'name', end: 'd', basePattern: 'a_e', rule: 'drop_e' },
  planned: { base: 'plan', end: 'd', basePattern: 'a', rule: 'dbl' },
  saved: { base: 'save', end: 'd', basePattern: 'a_e', rule: 'drop_e' },
  opened: { base: 'open', end: 'd', basePattern: 'open' },
  making: { base: 'make', end: 'ing', basePattern: 'a_e', rule: 'drop_e' },
  taking: { base: 'take', end: 'ing', basePattern: 'a_e', rule: 'drop_e' },
  using: { base: 'use', end: 'ing', basePattern: 'u_e', rule: 'drop_e' },
  writing: { base: 'write', end: 'ing', basePattern: 'kn_wr', baseSound: 'i_e', rule: 'drop_e' },
  getting: { base: 'get', end: 'ing', basePattern: 'e', rule: 'dbl' },
  running: { base: 'run', end: 'ing', basePattern: 'u', rule: 'dbl' },
  stopping: { base: 'stop', end: 'ing', basePattern: 'st', rule: 'dbl' },
  hoping: { base: 'hope', end: 'ing', basePattern: 'o_e', rule: 'drop_e' },
  playing: { base: 'play', end: 'ing', basePattern: 'ay', baseSound: 'a_e' },
  sleeping: { base: 'sleep', end: 'ing', basePattern: 'ee', baseSound: 'e_e' },
  thinking: { base: 'think', end: 'ing', basePattern: 'nk' },
  standing: { base: 'stand', end: 'ing', basePattern: 'nd' },
  saving: { base: 'save', end: 'ing', basePattern: 'a_e', rule: 'drop_e' },
  driving: { base: 'drive', end: 'ing', basePattern: 'i_e', rule: 'drop_e' },
  planning: { base: 'plan', end: 'ing', basePattern: 'a', rule: 'dbl' },
  marching: { base: 'march', end: 'ing', basePattern: 'ar', baseSound: 'ar' },
  attacking: { base: 'attack', end: 'ing', basePattern: 'vccv' },
  jumping: { base: 'jump', end: 'ing', basePattern: 'mp' },
  expanding: { base: 'expand', end: 'ing', basePattern: 'vccv' },
  finishing: { base: 'finish', end: 'ing', basePattern: 'flex' },
  connecting: { base: 'connect', end: 'ing', basePattern: 'vccv' },
  exploding: { base: 'explode', end: 'ing', basePattern: 'vcccv', rule: 'drop_e' },
  jomps: { base: 'jomp', end: 's' },
  zunds: { base: 'zund', end: 'z' },
  plishes: { base: 'plish', end: 'iz' },
  flotches: { base: 'flotch', end: 'iz' },
  vumped: { base: 'vump', end: 't' },
  jeshed: { base: 'jesh', end: 't' },
  chibbed: { base: 'chib', end: 'd', rule: 'dbl' },
  frinted: { base: 'frint', end: 'id' },
  shogging: { base: 'shog', end: 'ing', rule: 'dbl' },
  thopping: { base: 'thop', end: 'ing', rule: 'dbl' },
  flimping: { base: 'flimp', end: 'ing' },
  plending: { base: 'plend', end: 'ing' },
};

export function endingOf(word?: string): EndingWord | null {
  return ENDING_WORDS[String(word || '').toLowerCase()] || null;
}

/** The sound key an ending tile plays: one sound (snd:s, snd:z, snd:t, snd:d) or a small part (syl:id, syl:iz, syl:ing). */
export function endingSoundKey(end: EndingSound): string {
  return end === 'id' || end === 'iz' || end === 'ing' ? `syl:${end}` : end;
}

export function isEndingPattern(pattern?: string): boolean {
  const p = String(pattern || '');
  return ENDING_PATTERNS.includes(p) || ENDING_SPELLING_RULES.includes(p);
}

// S-368 (Claude, Dec 22): words with an ending (-s and -es, -ed, -ing), from World 7. One row per word: its base word, the
// sound its ending makes, and the base word's own reading pattern (so the mic checks the base the way its earlier level did).
// rule: the spelling change its rule card teaches (dbl: stop, stopped. drop_e: hope, hoping).
// Built by Claude (tools/studio-tests/w7l1_list.py in the director's repo). Copy exactly; do not add or change a row.

// S-381 (Claude, Dec 23): Rune Hall adds -er and -est, -ly, -ful and -less, -ness and -ment.
export const ENDING_PATTERNS = ['s_es', 'ed', 'ing', 'er_est', 'ly', 'ful_less', 'ness_ment'];
/** Rule cards for the spelling changes. They are never locks. S-381: big, bigger; safe, safer; happy, happier. */
export const ENDING_SPELLING_RULES = ['dbl', 'drop_e', 'dbl_er', 'drop_e_er', 'y_to_i'];
/** S-381: the endings that are a whole beat, spelled as they are. */
export const BEAT_ENDINGS = ['er', 'est', 'ly', 'ful', 'less', 'ness', 'ment'];

export type EndingSound = 's' | 'z' | 'iz' | 't' | 'd' | 'id' | 'ing' | 'er' | 'est' | 'ly' | 'ful' | 'less' | 'ness' | 'ment';

export interface EndingWord {
  base: string;
  end: EndingSound;
  basePattern?: string;
  baseSound?: string;
  rule?: 'dbl' | 'drop_e' | 'dbl_er' | 'drop_e_er' | 'y_to_i';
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
  zumps: { base: 'zump', end: 's' },
  clugs: { base: 'clug', end: 'z' },
  plishes: { base: 'plish', end: 'iz' },
  flotches: { base: 'flotch', end: 'iz' },
  vumped: { base: 'vump', end: 't' },
  jeshed: { base: 'jesh', end: 't' },
  chibbed: { base: 'chib', end: 'd', rule: 'dbl' },
  spoited: { base: 'spoit', end: 'id' },
  shogging: { base: 'shog', end: 'ing', rule: 'dbl' },
  blapping: { base: 'blap', end: 'ing', rule: 'dbl' },
  flimping: { base: 'flimp', end: 'ing' },
  zocking: { base: 'zock', end: 'ing' },
  // S-381: W7-L2 Rune Hall (tools/studio-tests/w7l2_list.py)
  faster: { base: 'fast', end: 'er', basePattern: 'st' },
  strongest: { base: 'strong', end: 'est', basePattern: 'blend3' },
  harder: { base: 'hard', end: 'er', basePattern: 'ar', baseSound: 'ar' },
  bigger: { base: 'big', end: 'er', basePattern: 'i', rule: 'dbl_er' },
  biggest: { base: 'big', end: 'est', basePattern: 'i', rule: 'dbl_er' },
  deeper: { base: 'deep', end: 'er', basePattern: 'ee', baseSound: 'e_e' },
  longest: { base: 'long', end: 'est', basePattern: 'ng' },
  safer: { base: 'safe', end: 'er', basePattern: 'a_e', rule: 'drop_e_er' },
  darker: { base: 'dark', end: 'er', basePattern: 'ar', baseSound: 'ar' },
  happier: { base: 'happy', end: 'er', basePattern: 'y_e', rule: 'y_to_i' },
  easiest: { base: 'easy', end: 'est', basePattern: 'y_e', rule: 'y_to_i' },
  teacher: { base: 'teach', end: 'er', basePattern: 'ea', baseSound: 'e_e' },
  leader: { base: 'lead', end: 'er', basePattern: 'ea', baseSound: 'e_e' },
  defender: { base: 'defend', end: 'er', basePattern: 'open' },
  explorer: { base: 'explore', end: 'er', basePattern: 'vcccv', rule: 'drop_e_er' },
  invader: { base: 'invade', end: 'er', basePattern: 'vccv', rule: 'drop_e_er' },
  quickly: { base: 'quick', end: 'ly', basePattern: 'ck' },
  clearly: { base: 'clear', end: 'ly', basePattern: 'ear', baseSound: 'ear' },
  nearly: { base: 'near', end: 'ly', basePattern: 'ear', baseSound: 'ear' },
  sadly: { base: 'sad', end: 'ly', basePattern: 'a' },
  deeply: { base: 'deep', end: 'ly', basePattern: 'ee', baseSound: 'e_e' },
  safely: { base: 'safe', end: 'ly', basePattern: 'a_e' },
  happily: { base: 'happy', end: 'ly', basePattern: 'y_e', rule: 'y_to_i' },
  easily: { base: 'easy', end: 'ly', basePattern: 'y_e', rule: 'y_to_i' },
  slowly: { base: 'slow', end: 'ly', basePattern: 'ow', baseSound: 'o_e' },
  lately: { base: 'late', end: 'ly', basePattern: 'a_e' },
  suddenly: { base: 'sudden', end: 'ly', basePattern: 'vccv' },
  completely: { base: 'complete', end: 'ly', basePattern: 'vcccv' },
  exactly: { base: 'exact', end: 'ly', basePattern: 'flex' },
  directly: { base: 'direct', end: 'ly', basePattern: 'open' },
  instantly: { base: 'instant', end: 'ly', basePattern: 'vcccv' },
  perfectly: { base: 'perfect', end: 'ly', basePattern: 'vccv' },
  careful: { base: 'care', end: 'ful', basePattern: 'are', baseSound: 'air' },
  helpful: { base: 'help', end: 'ful', basePattern: 'lp' },
  hopeful: { base: 'hope', end: 'ful', basePattern: 'o_e' },
  useful: { base: 'use', end: 'ful', basePattern: 'u_e' },
  thankful: { base: 'thank', end: 'ful', basePattern: 'nk' },
  painful: { base: 'pain', end: 'ful', basePattern: 'ai', baseSound: 'a_e' },
  endless: { base: 'end', end: 'less', basePattern: 'nd' },
  helpless: { base: 'help', end: 'less', basePattern: 'lp' },
  careless: { base: 'care', end: 'less', basePattern: 'are', baseSound: 'air' },
  fearless: { base: 'fear', end: 'less', basePattern: 'ear', baseSound: 'ear' },
  harmless: { base: 'harm', end: 'less', basePattern: 'ar', baseSound: 'ar' },
  powerful: { base: 'power', end: 'ful', basePattern: 'multi3' },
  respectful: { base: 'respect', end: 'ful', basePattern: 'open' },
  successful: { base: 'success', end: 'ful', basePattern: 'vccv' },
  powerless: { base: 'power', end: 'less', basePattern: 'multi3' },
  regardless: { base: 'regard', end: 'less', basePattern: 'open' },
  darkness: { base: 'dark', end: 'ness', basePattern: 'ar', baseSound: 'ar' },
  kindness: { base: 'kind', end: 'ness', basePattern: 'long_closed', baseSound: 'i_e' },
  sickness: { base: 'sick', end: 'ness', basePattern: 'ck' },
  weakness: { base: 'weak', end: 'ness', basePattern: 'ea', baseSound: 'e_e' },
  sadness: { base: 'sad', end: 'ness', basePattern: 'a' },
  happiness: { base: 'happy', end: 'ness', basePattern: 'y_e', rule: 'y_to_i' },
  payment: { base: 'pay', end: 'ment', basePattern: 'ay', baseSound: 'a_e' },
  shipment: { base: 'ship', end: 'ment', basePattern: 'sh' },
  statement: { base: 'state', end: 'ment', basePattern: 'a_e' },
  treatment: { base: 'treat', end: 'ment', basePattern: 'ea', baseSound: 'e_e' },
  agreement: { base: 'agree', end: 'ment', basePattern: 'open' },
  punishment: { base: 'punish', end: 'ment', basePattern: 'flex' },
  settlement: { base: 'settle', end: 'ment', basePattern: 'cle' },
  amendment: { base: 'amend', end: 'ment', basePattern: 'open' },
  development: { base: 'develop', end: 'ment', basePattern: 'multi3' },
  emptiness: { base: 'empty', end: 'ness', basePattern: 'vcccv', rule: 'y_to_i' },
  zumpest: { base: 'zump', end: 'est' },
  flimper: { base: 'flimp', end: 'er' },
  cluggest: { base: 'clug', end: 'est', rule: 'dbl_er' },
  shogly: { base: 'shog', end: 'ly' },
  zockly: { base: 'zock', end: 'ly' },
  craimly: { base: 'craim', end: 'ly' },
  vumpful: { base: 'vump', end: 'ful' },
  snoadless: { base: 'snoad', end: 'less' },
  blapful: { base: 'blap', end: 'ful' },
  chibness: { base: 'chib', end: 'ness' },
  ploonment: { base: 'ploon', end: 'ment' },
  spoitment: { base: 'spoit', end: 'ment' },
};

export function endingOf(word?: string): EndingWord | null {
  return ENDING_WORDS[String(word || '').toLowerCase()] || null;
}

/** The sound key an ending tile plays: one sound (snd:s, snd:z, snd:t, snd:d) or a small part (syl:id, syl:iz, syl:ing). */
export function endingSoundKey(end: EndingSound): string {
  return end === 'id' || end === 'iz' || end === 'ing' || BEAT_ENDINGS.includes(end) ? `syl:${end}` : end;
}

export function isEndingPattern(pattern?: string): boolean {
  const p = String(pattern || '');
  return ENDING_PATTERNS.includes(p) || ENDING_SPELLING_RULES.includes(p);
}

// Tap check for the Spanish voice fit (S-128, prewritten by Claude, DESIGN.md section 8.1).
// Copy this file exactly. Do not retype, reorder or rename anything.
//
// With the Spanish voice fit on, some speech results cannot tell an accent from a decoding slip.
// In those cases the game asks the student to tap one of two sound choices in place of
// passing or missing the word:
//   1. The level teaches sh, ch, tch or th (a lock in this level), and the fit was the only
//      reason the word passed: Azure heard the Spanish swap (ship said as chip, thin as tin).
//   2. Any level: the word missed only because Azure heard short a for short o (or o for a),
//      or short i for short e (or e for i). Never before m or n (pin and pen sound alike).
//   3. S-246: er, ir and ur words: Azure heard a clear vowel (the way Spanish says e, i or u before a tapped r).
//      The student taps the word or its ar or or choice. It is never a plain miss.
//   4. S-368, for every student (Spanish voice fit on or off): a word with an ending (jumped) whose base was clear but
//      whose ending was not heard. The student taps the word or its base (jump).
//   5. S-406, for every student: a World 6 word passed, but the checker's first guess for one sound was another sound.
//      The partner is empty, so the student taps one of the word's own three choices.
// Outside these cases the fit works as before.

export type TapCheckReason = 'sh_ch' | 'th' | 'short_a_o' | 'short_i_e' | 'r_vowel' | 'ending' | 'unsure'; // S-406: unsure

export interface TapCheck {
  target: string;
  partner: string;
  reason: TapCheckReason;
  expected: string;
  heard: string;
}

export interface TapCheckScore {
  outcome: 'match' | 'miss' | 'nothing';
  diagnostic?: { kind: string; expected?: string; heard?: string } | null;
}

export interface TapCheckInput {
  target: string;
  isRune?: boolean;
  pattern?: string;
  // S-246: the word's ar or or choice (er, ir and ur words only).
  partner?: string;
  taughtPatterns?: string[];
  spanishL1: boolean;
  // Score with the Spanish voice fit on (what the game uses today).
  fitScore: TapCheckScore;
  // The same Azure result scored with the Spanish voice fit off. Needed only for case 1.
  plainScore?: TapCheckScore | null;
}

// Lock keys that make case 1 apply when the level teaches them.
export const TAP_CHECK_DIGRAPH_LOCKS = ['sh', 'ch', 'tch', 'th'];

// Sounds the Spanish voice fit accepts for th (unvoiced th heard as t, s or f; voiced th as d, z or t).
const TH_HEARD = ['t', 's', 'f', 'd', 'z'];

const VOWEL_PAIRS: Record<string, string> = {
  'short a': 'short o',
  'short o': 'short a',
  'short i': 'short e',
  'short e': 'short i',
};

const VOWEL_LETTER: Record<string, string> = {
  'short a': 'a',
  'short o': 'o',
  'short i': 'i',
  'short e': 'e',
};

function countOf(word: string, part: string): number {
  let n = 0;
  let i = word.indexOf(part);
  while (i >= 0) {
    n += 1;
    i = word.indexOf(part, i + part.length);
  }
  return n;
}

// Builds the word the student's speech sounded like by swapping one spelling.
// Returns null when the swap is unclear (the word has the spelling twice, or has both sh and ch).
export function tapCheckPartner(target: string, expected: string, heard: string): string | null {
  const w = String(target || '').toLowerCase();
  if (!/^[a-z]+$/.test(w)) return null;

  if ((expected === 'sh' && heard === 'ch') || (expected === 'ch' && heard === 'sh')) {
    if (w.includes('sh') && w.includes('ch')) return null;
    if (expected === 'sh') {
      if (countOf(w, 'sh') !== 1) return null;
      return w.replace('sh', 'ch');
    }
    if (countOf(w, 'ch') !== 1) return null;
    return w.includes('tch') ? w.replace('tch', 'sh') : w.replace('ch', 'sh');
  }

  if (expected === 'th' && TH_HEARD.includes(heard)) {
    if (countOf(w, 'th') !== 1) return null;
    return w.replace('th', heard);
  }

  if (VOWEL_PAIRS[expected] === heard) {
    const vi = w.search(/[aeiou]/);
    if (vi < 0) return null;
    if (w[vi] !== VOWEL_LETTER[expected]) return null;
    const next = w[vi + 1] || '';
    // Short vowels only: no vowel team, no silent e word.
    if (/[aeiouy]/.test(next)) return null;
    if (/[aeiou][bcdfghjklmnpqrstvwxz]e$/.test(w.slice(vi))) return null;
    // Pin and pen sound alike for many Gulf Coast students: no i and e choice before m or n.
    if ((expected === 'short i' || expected === 'short e') && (next === 'm' || next === 'n')) return null;
    return w.slice(0, vi) + VOWEL_LETTER[heard] + w.slice(vi + 1);
  }

  return null;
}

export function decideTapCheck(input: TapCheckInput): TapCheck | null {
  if (!input.spanishL1) return null;
  const target = String(input.target || '').toLowerCase();
  const fit = input.fitScore;
  const fitDiag = fit?.diagnostic || null;

  // Case 1: the fit passed a swap on the sound this level teaches.
  if (fit?.outcome === 'match' && input.plainScore) {
    const pattern = String(input.pattern || '').toLowerCase();
    const taught = (input.taughtPatterns || []).map((p) => String(p).toLowerCase());
    const plainDiag = input.plainScore.diagnostic || null;
    if (
      TAP_CHECK_DIGRAPH_LOCKS.includes(pattern) &&
      taught.includes(pattern) &&
      input.plainScore.outcome === 'miss' &&
      plainDiag &&
      (plainDiag.kind === 'digraph_swap' || plainDiag.kind === 'borderline') &&
      plainDiag.expected &&
      plainDiag.heard
    ) {
      const expected = plainDiag.expected;
      const heard = plainDiag.heard;
      const shCh = (expected === 'sh' && heard === 'ch') || (expected === 'ch' && heard === 'sh');
      const th = expected === 'th' && TH_HEARD.includes(heard);
      const fitsPattern = pattern === 'th' ? th : shCh;
      if (fitsPattern) {
        const partner = tapCheckPartner(target, expected, heard);
        if (partner && partner !== target) {
          return { target: input.target, partner, reason: th ? 'th' : 'sh_ch', expected, heard };
        }
      }
    }
    return null;
  }

  // Case 3 (S-246): an er, ir or ur word read with a clear vowel.
  const patternKey = String(input.pattern || '').toLowerCase();
  // S-253: w-rule words too (want read with a clear a).
  // S-266: air, are, ear and eer words too (a clear vowel before r that may be the other sound of the pair).
  if (['er', 'ir', 'ur', 'w_rule', 'air', 'are', 'ear', 'eer'].includes(patternKey)) {
    if (
      fit?.outcome === 'miss' &&
      fitDiag &&
      fitDiag.kind === 'vowel_swap' &&
      fitDiag.heard === 'clear vowel' &&
      input.partner &&
      input.partner !== target
    ) {
      return { target: input.target, partner: input.partner, reason: 'r_vowel', expected: patternKey, heard: 'clear vowel' };
    }
    return null;
  }

  // Case 2: a short a and o, or short i and e, vowel miss.
  if (fit?.outcome === 'miss' && fitDiag && fitDiag.kind === 'vowel_swap' && fitDiag.expected && fitDiag.heard) {
    const expected = fitDiag.expected;
    const heard = fitDiag.heard;
    if (VOWEL_PAIRS[expected] !== heard) return null;
    const partner = tapCheckPartner(target, expected, heard);
    if (partner && partner !== target) {
      return {
        target: input.target,
        partner,
        reason: expected === 'short a' || expected === 'short o' ? 'short_a_o' : 'short_i_e',
        expected,
        heard,
      };
    }
  }

  return null;
}

// S-415 (Claude, Dec 24): Shifting Sands. The first part of the word was heard and its ending was not (inspect for inspection). When
// the browser clearly wrote the same word part with another ending (inspector, fraction for fracture), that is a reading miss, so
// there is no Sound check. The partner is the base when the base is a word (inspect). Otherwise it is empty, and the word's own
// three choices show.
const PART_TAILS: Record<string, string> = { shun: '[ts]ion', zhun: 'sion', cher: 'ture', able: '[ai]ble' };
export function decidePartCheck(target: string, info: { end?: string; base?: string }, heard: string[]): TapCheck | null {
  const t = String(target || '').toLowerCase();
  if (!t || !info.end) return null;
  const stem = t.replace(new RegExp(PART_TAILS[info.end] + '$'), '');
  const words = heard.join(' ').toLowerCase().split(/[^a-z]+/).filter(Boolean);
  const other = /(tion|sion|ture|able|ible|ing|ed|or|er|ive|al|ment)$/;
  const long = /(tion|sion|ture|able|ible)$/; // nation for nature: two letters are enough when the other ending is a long one
  if (words.some((x) => x !== t && x !== info.base && x.startsWith(stem) && (stem.length > 2 ? other : long).test(x))) return null;
  return { target, partner: info.base || '', reason: 'ending', expected: t, heard: info.base || '' };
}

// S-447 (Claude, Dec 25): Rift Edge. The base was heard and the prefix was not (port for import). When the browser clearly wrote the
// same base with another prefix (export), that is a reading miss, so there is no Sound check. The partner is the base when it is a
// word (port). Otherwise it is empty, and the word's own three choices show.
const LATIN_LIST = ['con', 'com', 'in', 'im', 'ex', 'sub', 'inter', 'trans', 'un', 're', 'pre', 'dis', 'mis', 'de', 'e', 'pro', 'per'];
export function decideLatinCheck(target: string, info: { prefix: string; base?: string }, heard: string[]): TapCheck | null {
  const t = String(target || '').toLowerCase();
  if (!t) return null;
  const rest = t.slice(info.prefix.length);
  const others = LATIN_LIST.map((p) => p + rest).filter((x) => x !== t && x !== info.base);
  const words = heard.join(' ').toLowerCase().split(/[^a-z]+/).filter(Boolean);
  if (words.some((x) => others.includes(x))) return null;
  return { target, partner: info.base || '', reason: 'ending', expected: t, heard: info.base || '' };
}

// S-465 (Claude, Dec 26): Null Field. The first Greek part was not heard (scope for telescope), or the strong beat was not moved yet
// (by-oh-LOH-jee for biology; heardAs is then empty). When the browser clearly wrote another word built on the same rest
// (microscope for telescope, geology for biology), that is a reading miss, so there is no Sound check.
const GREEK_LIST = ['tele', 'auto', 'photo', 'micro', 'bio', 'geo', 'peri', 'dia', 'centi', 'milli', 'kilo', 'thermo', 'speedo', 'phono', 'poly', 'zoo', 'odo', 'alti', 'topo']; // S-478: zoo (zoology), odo (odometer). S-500: alti (altimeter), topo (topographic)
export function decideGreekCheck(target: string, info: { part: string; base?: string }, heardAs: string, heard: string[]): TapCheck | null {
  const t = String(target || '').toLowerCase();
  if (!t) return null;
  const first = GREEK_LIST.find((p) => t.startsWith(p)) || '';
  const rest = t.slice(first.length);
  const others = first ? GREEK_LIST.map((p) => p + rest).filter((x) => x !== t && x !== info.base) : [];
  const words = heard.join(' ').toLowerCase().split(/[^a-z]+/).filter(Boolean);
  if (words.some((x) => others.includes(x))) return null;
  return { target, partner: heardAs ? info.base || '' : '', reason: 'ending', expected: t, heard: heardAs };
}

// S-381: from Rune Hall a word can also be read with one of these endings (darker for darkness).
const MORE_ENDINGS = ['er', 'est', 'ly', 'ful', 'less', 'ness', 'ment'];

// S-368 (Claude, Dec 22): the base was heard and the ending was not. When the browser clearly wrote the same base with a
// different ending (jumping for jumped), that is a reading miss, so there is no Sound check.
export function decideEndingCheck(target: string, base: string, heard: string[]): TapCheck | null {
  const t = String(target || '').toLowerCase();
  const b = String(base || '').toLowerCase();
  if (!t || !b || t === b) return null;
  const stems = [b, b + b.slice(-1), b.endsWith('e') ? b.slice(0, -1) : b];
  const more = MORE_ENDINGS.some((e) => t.endsWith(e) && !b.endsWith(e));
  if (more && b.endsWith('y')) stems.push(b.slice(0, -1) + 'i');
  const forms = new Set(stems.flatMap((s) => ['s', 'es', 'd', 'ed', 'ing', ...(more ? MORE_ENDINGS : [])].map((e) => s + e)));
  forms.delete(t);
  const words = heard.join(' ').toLowerCase().split(/[^a-z]+/).filter(Boolean);
  if (words.some((x) => forms.has(x))) return null;
  return { target, partner: base, reason: 'ending', expected: t, heard: b };
}

// S-404 (Claude, Dec 23): the base was heard and the prefix was not (lock for unlock). When the browser clearly wrote the same
// base with another prefix (relock), that is a reading miss, so there is no Sound check. heardAs: the base; 're-' when pre-
// lost its p (reset for preset); '' when only the base's own ending was missed, and then the word's own choices show.
const PREFIX_LIST = ['un', 're', 'pre', 'dis', 'mis'];
export function decidePrefixCheck(
  target: string,
  info: { prefix: string; base: string },
  heardAs: string,
  heard: string[],
  options: string[]
): TapCheck | null {
  const t = String(target || '').toLowerCase();
  const others = PREFIX_LIST.filter((p) => p !== info.prefix && !(heardAs === 're-' && p === 're')).map((p) => p + info.base);
  const words = heard.join(' ').toLowerCase().split(/[^a-z]+/).filter(Boolean);
  if (words.some((x) => others.includes(x))) return null;
  const re = heardAs === 're-' ? options.find((o) => o === 're' + info.base) : undefined;
  const partner = heardAs === '' ? '' : re || info.base;
  return { target, partner, reason: 'ending', expected: t, heard: partner };
}

// Partner words Claude checked for this use (Dec 7, levels W1-L1 to W3-L6): each has a Leda clip,
// is classroom safe, does not sound like its word, and is never a pin and pen pair.
// Only Claude adds to this list, when a new level's words are checked.
export const TAP_CHECK_PARTNERS: readonly string[] = [
  'bad', 'baf', 'bas', 'bash', 'bat', 'bax', 'big', 'bip', 'black', 'block', 'bof', 'cab', 'cash',
  'chab', 'chap', 'chat', 'chep', 'chib', 'chin', 'chip', 'chog', 'chom', 'chop', 'chot', 'chup',
  'clep', 'clip', 'clish', 'clush', 'cob', 'dab', 'deg', 'den', 'detch', 'din', 'dip', 'dis',
  'dish', 'disk', 'dog', 'fesh', 'fet', 'fib', 'fid', 'fin', 'fog', 'fong', 'gas', 'gos', 'grab',
  'grob', 'gross', 'hash', 'hat', 'het', 'hong', 'hot', 'jab', 'jesh', 'jit', 'job', 'josh', 'keb',
  'kid', 'lag', 'lang', 'lash', 'lift', 'mad', 'map', 'mash', 'mass', 'mat', 'math', 'meb', 'mess',
  'mip', 'mob', 'mop', 'moth', 'nank', 'nit', 'nonk', 'nosh', 'pad', 'pash', 'past', 'pat', 'pig',
  'pish', 'pod', 'rack', 'rep', 'rid', 'sab', 'sang', 'sat', 'shab', 'shep', 'shib', 'shin',
  'ship', 'shop', 'shot', 'shup', 'sin', 'sip', 'sit', 'sog', 'spat', 'spid', 'spill', 'spush',
  'stell', 'stesh', 'stetch', 'stitch', 'tab', 'tap', 'ten', 'thag', 'thonk', 'tib', 'tin', 'tip',
  'vit', 'whep', 'whip', 'wib', 'will', 'yet', 'zat', 'zep', 'zip',
  // S-246: the ar or or choice of every W5-L2 word and rune (Claude, Dec 15).
  'arge', 'bard', 'barn', 'barnt', 'barst', 'barth', 'blar', 'blarp', 'blart', 'borch', 'carb',
  'carl', 'cart', 'carve', 'charch', 'charn', 'charp', 'clark', 'crarch', 'dart', 'drart', 'far',
  'farn', 'flarb', 'flarth', 'form', 'forst', 'frarf', 'garl', 'grarn', 'grarp', 'grarth', 'har',
  'hard', 'harl', 'hart', 'jarm', 'jarn', 'lark', 'marge', 'narve', 'norse', 'par', 'park',
  'parm', 'parse', 'parth', 'plark', 'porch', 'rard', 'rarth', 'sar', 'sarf', 'sarge', 'sarve',
  'sharb', 'sharl', 'short', 'skort', 'smarb', 'smark', 'spar', 'squarm', 'star', 'stard',
  'starn', 'swarl', 'swarve', 'tarch', 'tarf', 'tarm', 'thard', 'thorst', 'torn', 'trart',
  'twarl', 'varb', 'varf', 'varse', 'wharl',
  // S-253: the plain-vowel choice of every W5-L3 w-rule word (Claude, Dec 16).
  'band', 'card', 'carp', 'cord', 'cork', 'farm', 'gasp', 'horse', 'jar', 'match', 'north',
  'pal', 'pant', 'scad', 'scan', 'scat', 'slab', 'slap', 'stamp', 'starm', 'stash', 'torld',
  // S-266: the other-sound word of every W5-L4 air, are, ear and eer word (Claude, Dec 17).
  'air', 'baird', 'bier', 'chair', 'cheer', 'clair', 'dare', 'dear', 'ear', 'fair', 'fear', 'fleer',
  'gare', 'gleer', 'hear', 'keer', 'lear', 'meer', 'nare', 'pair', 'peer', 'reer', 'sceer', 'share',
  'sheer', 'smair', 'snare', 'sneer', 'spare', 'spear', 'squeer', 'stair', 'steer', 'vair', 'yair',
];

// S-266: for an air, are, ear or eer word, the word that shows the other sound (chair: cheer). Claude's list.
export const AIR_EAR_PARTNERS: Record<string, string> = {
  air: 'ear',
  hair: 'hear',
  fair: 'fear',
  pair: 'peer',
  chair: 'cheer',
  stair: 'steer',
  flair: 'fleer',
  lair: 'lear',
  care: 'keer',
  share: 'sheer',
  rare: 'reer',
  square: 'squeer',
  dare: 'dear',
  spare: 'spear',
  bare: 'bier',
  scare: 'sceer',
  stare: 'steer',
  flare: 'fleer',
  glare: 'gleer',
  snare: 'sneer',
  hare: 'hear',
  mare: 'meer',
  fare: 'fear',
  year: 'yair',
  near: 'nare',
  clear: 'clair',
  fear: 'fair',
  dear: 'dare',
  ear: 'air',
  gear: 'gare',
  spear: 'spare',
  smear: 'smair',
  beard: 'baird',
  shear: 'share',
  peer: 'pair',
  deer: 'dare',
  cheer: 'chair',
  steer: 'stair',
  sheer: 'share',
  veer: 'vair',
  sneer: 'snare',
};

const PARTNER_SET = new Set(TAP_CHECK_PARTNERS);

// The sound choices to show. The partner is used only when it is on Claude's list and its clip
// is loaded. Otherwise the word's own three tap choices are used, so the student still answers by sound.
export function tapCheckChoices(
  tc: TapCheck,
  wordOptions: [string, string],
  hasClip: (word: string) => boolean
): string[] {
  // S-368: the base of an ending word is always one of Claude's checked words.
  if ((tc.reason === 'ending' || PARTNER_SET.has(tc.partner)) && hasClip(tc.partner)) return [tc.target, tc.partner];
  return [tc.target, wordOptions[0], wordOptions[1]];
}

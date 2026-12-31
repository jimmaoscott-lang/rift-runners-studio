import { assetUrl, isStaticHosting } from './assetUrl';
import { endingOf, endingSoundKey, isEndingPattern } from '../data/endingWords';
import { isPrefixPattern, prefixOf, prefixTileKey } from '../data/prefixWords'; // S-395
import { isPartPattern, partOf, PART_PATTERNS, ROOT_CARDS } from '../data/partWords'; // S-415
import { isLatinPattern, latinOf, LATIN_PATTERNS, LATIN_CARDS } from '../data/latinWords'; // S-447
import { isGreekPattern, greekOf, GREEK_PATTERNS, GREEK_CARDS } from '../data/greekWords'; // S-465
import { spanishSpokenText } from './spanishSpeech'; // S-598

// S-337: a clip from a later words pack carries its own sound file as a third item.
type ManifestEntry = string | [number, number] | [number, number, string];

interface Manifest {
  sprite?: string;
  en: Record<string, ManifestEntry>;
  es?: Record<string, ManifestEntry>;
}

// S-336: a sprite is played by loading only the few frames around each clip, never the whole file.
// The words sprite is over an hour of sound; decoding all of it needs about 800 MB of memory, which a
// school laptop or Chromebook cannot give, so every word went silent. A clip needs about 10 KB.
export interface Mp3Layout {
  dataStart: number; // byte where the first audio frame starts (after ID3 and the Info frame)
  frameBytes: number; // every audio frame has this many bytes (constant bit rate, no padding)
  frameSec: number; // seconds of sound per frame
  delaySec: number; // encoder delay plus decoder delay: the full-file decode drops this much from the front
}

const MP3_KBPS_V1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
const MP3_KBPS_V2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
const MP3_RATES: Record<number, number[]> = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };
const MP3_DECODER_DELAY = 529;

function mp3FrameAt(b: Uint8Array, o: number) {
  if (o + 4 > b.length || b[o] !== 0xff || (b[o + 1] & 0xe0) !== 0xe0) return null;
  const version = (b[o + 1] >> 3) & 3;
  const layer = (b[o + 1] >> 1) & 3;
  if (version === 1 || layer !== 1) return null; // Layer III only
  const kbps = (version === 3 ? MP3_KBPS_V1 : MP3_KBPS_V2)[b[o + 2] >> 4];
  const rate = MP3_RATES[version][(b[o + 2] >> 2) & 3];
  if (!kbps || !rate) return null;
  const k = version === 3 ? 144 : 72;
  if ((k * kbps * 1000) % rate !== 0) return null; // frame sizes would vary
  const padding = (b[o + 2] >> 1) & 1;
  return { version, kbps, rate, padding, bytes: (k * kbps * 1000) / rate + padding, samples: version === 3 ? 1152 : 576 };
}

/** Reads the start of an MP3 sprite. Returns null unless every frame has the same size, so a clip's bytes can be found by arithmetic. */
export function parseMp3Layout(b: Uint8Array, totalBytes?: number): Mp3Layout | null {
  let p = 0;
  if (b.length >= 10 && b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) {
    p = 10 + (((b[6] & 0x7f) << 21) | ((b[7] & 0x7f) << 14) | ((b[8] & 0x7f) << 7) | (b[9] & 0x7f)) + (b[5] & 0x10 ? 10 : 0);
  }
  const info = mp3FrameAt(b, p);
  if (!info || p + info.bytes > b.length) return null;
  const text = (o: number, n: number) => String.fromCharCode(...b.subarray(o, o + n));
  let infoAt = -1;
  for (let i = p + 4; i < p + 40; i++) if (text(i, 4) === 'Info') { infoAt = i; break; }
  if (infoAt < 0) return null; // no CBR Info frame (a VBR Xing file is not supported)
  let tagAt = -1;
  for (let i = infoAt + 8; i < p + info.bytes - 24; i++) {
    const t = text(i, 4);
    if (t === 'LAME' || t === 'Lavf' || t === 'Lavc') { tagAt = i; break; }
  }
  if (tagAt < 0) return null; // unknown encoder delay
  const encDelay = (b[tagAt + 21] << 4) | (b[tagAt + 22] >> 4);
  const dataStart = p + info.bytes;
  const first = mp3FrameAt(b, dataStart);
  if (!first || first.padding || first.kbps !== info.kbps || first.rate !== info.rate || first.version !== info.version) return null;
  if (info.padding) return null;
  if (totalBytes !== undefined && (totalBytes - dataStart) % first.bytes !== 0) return null;
  return { dataStart, frameBytes: first.bytes, frameSec: first.samples / first.rate, delaySec: (encDelay + MP3_DECODER_DELAY) / first.rate };
}

// S-464 (Claude, Dec 26): one part of a sound file, asked for up to three times. A download that drops, or a server error,
// is tried again after a short wait. Before this a single dropped download meant a silent word.
export const CLIP_RETRY_WAITS_MS = [300, 900];
export async function fetchRangeRetry(url: string, range: string, waits: number[] = CLIP_RETRY_WAITS_MS): Promise<Response> {
  for (let i = 0; ; i++) {
    try {
      // S-532: skip the browser's saved copy. When the file's version tag changes, a saved copy makes the server send the whole file, and the word falls to the computer voice.
      const res = await fetch(url, { headers: { Range: range }, cache: 'no-store' });
      if ((res.status < 500 && res.status !== 429 && res.status !== 408) || i >= waits.length) return res;
      res.body?.cancel().catch(() => {});
    } catch (err) {
      if (i >= waits.length) throw err;
    }
    await new Promise((r) => setTimeout(r, waits[i]));
  }
}

/** The byte range to fetch for a clip, and where the clip starts inside the decoded piece. Four frames of lead-in: a frame may borrow up to 511 bytes from the frames before it. */
export function mp3ClipRange(L: Mp3Layout, startSec: number, durSec: number) {
  const k0 = Math.max(0, Math.floor((startSec + L.delaySec) / L.frameSec) - 4);
  const k1 = Math.ceil((startSec + durSec + L.delaySec) / L.frameSec) + 2;
  return { from: L.dataStart + k0 * L.frameBytes, to: L.dataStart + k1 * L.frameBytes - 1, offsetSec: startSec + L.delaySec - k0 * L.frameSec };
}

// S-337: word clips live in more than one sound file ("packs"). The AI Studio sync stops carrying a sound
// file past about 33 MB, so words/ is closed at 33,162,477 bytes and new clips go in the last pack listed here.
// A key in a later pack wins, so a clip recorded again also goes in the newest pack. A missing pack is skipped.
export const WORD_PACKS = ['words', 'words2', 'words3'];

/** Puts the later packs' clips into the first pack's manifest; each one keeps the sound file it lives in. */
export function mergeWordPacks(base: Manifest, packs: Array<{ dir: string; manifest: Manifest | null }>): Manifest {
  const out: Manifest = { ...base, en: { ...(base.en || {}) }, es: { ...(base.es || {}) } };
  for (const { dir, manifest } of packs) {
    if (!manifest) continue;
    const sprite = manifest.sprite || `/assets/audio/${dir}/sprite.mp3`;
    for (const lang of ['en', 'es'] as const) {
      const into = out[lang] as Record<string, ManifestEntry>;
      for (const [key, v] of Object.entries(manifest[lang] || {})) {
        if (Array.isArray(v) && Number.isFinite(v[0]) && Number.isFinite(v[1])) into[key] = [v[0], v[1], sprite];
        else if (typeof v === 'string') into[key] = `../${dir}/${v}`;
      }
    }
  }
  return out;
}

export interface AudioVolumes {
  voice: number;   // 0..10
  music: number;   // 0..10
  effects: number; // 0..10
}

const TILE_START_BLENDS = new Set([
  'br', 'cr', 'dr', 'tr', 'pr', 'gl', 'pl', 'sl', 'sm', 'sn', 'sw', 'sk', 'sc', 'fl', 'tw',
]);

// Words where the s before a final silent e says z (the s tile plays the z sound).
const VOICED_S_E_WORDS = new Set(['use', 'fuse', 'these', 'chose', 'rise', 'rose']);

function normalizeTileSound(raw: string): string {
  const k = raw.toLowerCase();
  if (k === 'll') return 'l';
  if (k === 'ss') return 's';
  if (k === 'ff') return 'f';
  if (k === 'zz') return 'z';
  return k;
}

function hasSilentEShape(tiles: string[]): boolean {
  return (
    tiles.length >= 3 &&
    tiles[tiles.length - 1].toLowerCase() === 'e' &&
    /^[aeiou]$/.test(tiles[tiles.length - 3].toLowerCase()) &&
    !/^[aeiou]$/.test(tiles[tiles.length - 2].toLowerCase())
  );
}

export function isSilentETile(tiles: string[], idx: number, pattern?: string): boolean {
  if (idx !== tiles.length - 1 || (tiles[idx] || '').toLowerCase() !== 'e') return false;
  const pat = String(pattern || '');
  if (/^[aeiou]_e$/.test(pat)) return true;
  if (
    (pat === 'soft_c' || pat === 'soft_g' || pat === 'blend3' || pat === 'kn_wr' || TILE_START_BLENDS.has(pat)) &&
    hasSilentEShape(tiles)
  ) {
    return true;
  }
  return false;
}

// S-287 (Claude, Dec 18): syllable tiles, from World 6. In a compound or VC/CV word each tile is a syllable. Its key
// is syl:<tile> (a VC/CV or rune syllable: always its own clip, read the way it is spelled, so ton is never the word
// ton) or part:<tile> (a compound part, a real word: its syl: clip if one is recorded, else the word's own clip).
// S-302 (Claude, Dec 19): Hangar Nine adds open syllables (ro | bot), the flex (cab | in) and y as long e at the end of
// a two-part word (hap | py). Their parts are syl: clips, read alone: an open first part says its long vowel (ro), and
// a part that ends in y says long e (py).
// S-312 (Claude, Dec 20): Cloud Deck adds consonant-le (can | dle, ta | ble) and three middle consonants (hun | dred).
// The le part plays its own syl: clip (syl:dle says "dul"); an open first part says its long vowel (ta).
// S-326 (Claude, Dec 20): Storm Gantry adds long words of three or four parts (fan | tas | tic, hel | i | cop | ter) and
// two vowels that split (li | on). Each part plays its own syl: clip, read as spelled, with the parts in
// PART_SOUNDS said the way they sound in the word: a vowel alone in the middle is soft and quick (the i in animal),
// and i before a vowel says ee (the di in radio).
// S-368 (Claude, Dec 22): Vault Gate adds endings. The tiles are the base and the ending (jump | s, stopp | ed, hop | ing).
// The base tile plays the base word (base:hope for hoping, the word's own clip); the ending tile plays its sound in that word.
export const SYLLABLE_PATTERNS = ['compound', 'vccv', 'open', 'flex', 'y_e', 'cle', 'vcccv', 'multi3', 'v_v', 's_es', 'ed', 'ing', 'dbl', 'drop_e', 'er_est', 'ly', 'ful_less', 'ness_ment', 'dbl_er', 'drop_e_er', 'y_to_i', 'un', 're', 'pre', 'dis_mis', 'prefix', ...PART_PATTERNS, ...ROOT_CARDS, ...LATIN_PATTERNS, ...LATIN_CARDS, ...GREEK_PATTERNS, ...GREEK_CARDS]; // S-381: Rune Hall (dark | ness). S-395: Gilded Crypt (un | lock)
/** S-326: patterns with a split mark before every part after the first. */
export const MULTI_PART_PATTERNS = ['multi3', 'v_v'];
export function isMultiPartPattern(pattern?: string): boolean {
  return MULTI_PART_PATTERNS.includes(String(pattern || ''));
}
/** S-326: for a long word, the part (by tile index) that plays a clip said as in the word. Key syl:<value>. */
export const PART_SOUNDS: Record<string, Record<number, string>> = {
  animal: { 1: 'i_soft' },
  capital: { 1: 'i_soft' },
  family: { 1: 'i_soft' },
  president: { 1: 'i_soft' },
  navigate: { 1: 'i_soft' },
  helicopter: { 1: 'i_soft' },
  enemy: { 1: 'e_soft' },
  benefit: { 1: 'e_soft' },
  document: { 1: 'u_soft' },
  violin: { 1: 'o_soft' },
  pioneer: { 1: 'o_soft' },
  telescope: { 1: 'e_soft' },
  idea: { 2: 'a_soft' },
  radio: { 1: 'di_ee' },
  studio: { 1: 'di_ee' },
  audio: { 1: 'di_ee' },
};

export function isSyllablePattern(pattern?: string): boolean {
  return SYLLABLE_PATTERNS.includes(String(pattern || ''));
}

export function isSyllableSoundKey(key?: string): boolean {
  return /^(syl|part|base):/.test(String(key || '')); // S-368: base
}

export function tileSoundKey(
  tiles: string[],
  idx: number,
  opts?: {
    pattern?: string;
    vowelSound?: string;
    targetTileIdx?: number;
  }
): string {
  const rawTile = (tiles[idx] || '').toLowerCase();
  const pat = String(opts?.pattern || '');

  // S-287: a syllable tile plays the whole syllable.
  if (isSyllablePattern(pat)) {
    // S-368: base | ending.
    const ending = isEndingPattern(pat) ? endingOf(tiles.join('')) : null;
    if (ending) return idx === 0 ? `base:${ending.base}` : endingSoundKey(ending.end);
    // S-395: prefix | base, or prefix | the beats of a longer base.
    const prefixed = isPrefixPattern(pat) ? prefixOf(tiles.join('')) : null;
    if (prefixed) return prefixTileKey(prefixed, idx);
    // S-415: a longer ending or a root (in | spec | tion, re | port): every tile has its own sound key.
    const part = isPartPattern(pat) ? partOf(tiles.join('')) : null;
    if (part && part.sounds.length === tiles.length) return part.sounds[idx];
    // S-447: a Latin prefix and its base (trans | port, sub | ma | rine): every tile has its own sound key.
    const latin = isLatinPattern(pat) ? latinOf(tiles.join('')) : null;
    if (latin && latin.sounds.length === tiles.length) return latin.sounds[idx];
    // S-465: Greek parts (tele | scope, bio | lo | gy): every tile has its own sound key, the clear form of the part.
    const greek = isGreekPattern(pat) ? greekOf(tiles.join('')) : null;
    if (greek && greek.sounds.length === tiles.length) return greek.sounds[idx];
    // S-326: a part said the way it sounds in the word (an | i | mal plays syl:i_soft).
    const said = isMultiPartPattern(pat) ? PART_SOUNDS[tiles.join('').toLowerCase()]?.[idx] : undefined;
    if (said) return `syl:${said}`;
    return `${pat === 'compound' ? 'part' : 'syl'}:${rawTile}`;
  }
  const vowelSound = opts?.vowelSound;
  const targetIdx = opts?.targetTileIdx;

  // 1. Existing silent-e patterns (a_e, i_e, o_e, u_e, e_e): keep exact existing behavior.
  if (/^[aeiou]_e$/.test(pat)) {
    const isSilentE = idx === tiles.length - 1 && rawTile === 'e';
    const isTarget = idx === (targetIdx ?? (hasSilentEShape(tiles) ? tiles.length - 3 : 1));
    if (isTarget || isSilentE) {
      return vowelSound || pat;
    }
    if (
      rawTile === 's' &&
      idx === tiles.length - 2 &&
      VOICED_S_E_WORDS.has(tiles.join('').toLowerCase())
    ) {
      return 'z';
    }
    return normalizeTileSound(rawTile);
  }

  // S-302: y says long i at the end of a one-part word (fly): the y tile plays the long i sound.
  if (pat === 'y_i') {
    if (rawTile === 'y' && idx === (targetIdx ?? tiles.length - 1)) return vowelSound || 'i_e';
    return normalizeTileSound(rawTile);
  }

  // 2. Silent-e shape detection for non-VCe patterns.
  const silentEShape = hasSilentEShape(tiles);
  const vceVowelIdx = silentEShape ? tiles.length - 3 : -1;
  const isFinalE = silentEShape && idx === tiles.length - 1;

  // 3. soft_c / soft_g: target tile c/g plays vowelSound (s/j), while ce/ge/dge stay unchanged;
  // in a silent-e shape word, the vowel tile (and final e tap) plays the long vowel by its letter.
  if (pat === 'soft_c' || pat === 'soft_g') {
    if (targetIdx !== undefined && idx === targetIdx && (rawTile === 'c' || rawTile === 'g')) {
      return vowelSound || (pat === 'soft_c' ? 's' : 'j');
    }
    if (silentEShape && (idx === vceVowelIdx || isFinalE)) {
      return `${tiles[vceVowelIdx].toLowerCase()}_e`;
    }
    return normalizeTileSound(rawTile);
  }

  // S-159: vowel teams (ee, ea, ai, ay). The team tile plays the long vowel (vowelSound, e_e or a_e); a final se
  // tile says z (please).
  if (pat === 'ee' || pat === 'ea' || pat === 'ai' || pat === 'ay') {
    if (targetIdx !== undefined && idx === targetIdx) {
      return vowelSound || (pat === 'ee' || pat === 'ea' ? 'e_e' : 'a_e');
    }
    if (rawTile === 'se' && idx === tiles.length - 1) return 'z';
    return normalizeTileSound(rawTile);
  }

  // S-166: igh, oa, ow and ou. The team tile plays its sound (vowelSound: i_e, o_e or ow_cow); a final se tile says s
  // (house, mouse).
  if (pat === 'igh' || pat === 'oa' || pat === 'ow' || pat === 'ou') {
    if (targetIdx !== undefined && idx === targetIdx) {
      return vowelSound || (pat === 'igh' ? 'i_e' : pat === 'ou' ? 'ow_cow' : 'o_e');
    }
    if (rawTile === 'se' && idx === tiles.length - 1) return 's';
    return normalizeTileSound(rawTile);
  }

  // S-175: oi and oy say oi (snd:oi); aw and au say aw (snd:aw). A final se tile says z (noise, cause, pause,
  // clause); a final ce says s (choice, voice, sauce).
  if (pat === 'oi' || pat === 'oy' || pat === 'aw' || pat === 'au') {
    if (targetIdx !== undefined && idx === targetIdx) {
      return vowelSound || (pat === 'oi' || pat === 'oy' ? 'oi' : 'aw');
    }
    if (rawTile === 'se' && idx === tiles.length - 1) return 'z';
    if (rawTile === 'ce' && idx === tiles.length - 1) return 's';
    return normalizeTileSound(rawTile);
  }

  // S-175: silent k and w. The kn tile says n and the wr tile says r. The vowel tile plays the word's vowelSound when it
  // has one (know, knee, knight, write); in write the silent e is skipped like any silent-e word.
  if (pat === 'kn_wr') {
    if (rawTile === 'kn') return 'n';
    if (rawTile === 'wr') return 'r';
    if (vowelSound && /[aeiou]/.test(rawTile) && (silentEShape ? idx === vceVowelIdx : true)) return vowelSound;
    return normalizeTileSound(rawTile);
  }

  // S-186: oo, ew and ue play the word's own sound (vowelSound: u_e_oo moon, oo_book book, u_e yoo). A kn tile says n
  // (knew), a final s says z (news), a final ve says v (groove). ea as in head: the ea tile says short e.
  if (pat === 'oo' || pat === 'ew' || pat === 'ue') {
    if (targetIdx !== undefined && idx === targetIdx) return vowelSound || 'u_e_oo';
    if (rawTile === 'kn') return 'n';
    if (rawTile === 's' && idx === tiles.length - 1 && pat === 'ew') return 'z';
    if (rawTile === 've' && idx === tiles.length - 1) return 'v';
    return normalizeTileSound(rawTile);
  }
  if (pat === 'ea_short') {
    if (targetIdx !== undefined && idx === targetIdx) return vowelSound || 'e';
    return normalizeTileSound(rawTile);
  }

  // S-233: ar and or. The ar or or tile plays its own sound (snd:ar, snd:or). A final se says s (horse), a final ve
  // says v (carve). A final ce (force) and ge (large, charge, forge) play their own clips, which say s and j.
  // S-246: er, ir and ur tiles all play the one er sound (snd:er). A final se says s (nurse), a final ve says v
  // (curve). A final ge (merge, urge) plays its own clip, which says j.
  // S-253: ore, oar and w-rule tiles play the word's vowelSound (or, o, er, aw), all clips already recorded.
  // S-266: air, are, ear and eer tiles play the word's vowelSound too: air (air, are) or ear (ear, eer), two new clips.
  if (['ar', 'or', 'er', 'ir', 'ur', 'ore', 'oar', 'w_rule', 'air', 'are', 'ear', 'eer'].includes(pat)) {
    if (targetIdx !== undefined && idx === targetIdx) return vowelSound || pat;
    if (rawTile === 'se' && idx === tiles.length - 1) return 's';
    if (rawTile === 've' && idx === tiles.length - 1) return 'v';
    return normalizeTileSound(rawTile);
  }

  // 4. long_closed: target vowel tile plays vowelSound (i_e or o_e).
  if (pat === 'long_closed') {
    if (targetIdx !== undefined && idx === targetIdx && vowelSound) {
      return vowelSound;
    }
    return normalizeTileSound(rawTile);
  }

  // 5. blend3 or start blends with a silent-e shape: vowel tile (and final e tap) plays long vowel.
  if ((pat === 'blend3' || TILE_START_BLENDS.has(pat)) && silentEShape) {
    if (idx === vceVowelIdx || isFinalE) {
      return `${tiles[vceVowelIdx].toLowerCase()}_e`;
    }
    return normalizeTileSound(rawTile);
  }

  // 6. Everything else: tile plays its own sound (with ll/ss/ff/zz normalized).
  return normalizeTileSound(rawTile);
}

/** S-539: on fires when the voice of a clip is heard, off when it goes quiet. */
export interface SoundCue {
  on: () => void;
  off: () => void;
}

/** S-539: where the voice starts and ends inside a clip, in seconds from the clip's start (clips carry quiet at both ends). */
export function heardSpan(
  buf: { sampleRate: number; getChannelData: (c: number) => Float32Array },
  startSec: number,
  durSec: number
): { from: number; to: number } {
  const data = buf.getChannelData(0);
  const hop = Math.max(1, Math.floor(buf.sampleRate / 100));
  const first = Math.floor(startSec * buf.sampleRate);
  const last = Math.min(data.length, Math.floor((startSec + durSec) * buf.sampleRate));
  const level: number[] = [];
  let peak = 0;
  for (let i = first; i + hop <= last; i += hop) {
    let sum = 0;
    for (let j = i; j < i + hop; j++) sum += data[j] * data[j];
    const v = Math.sqrt(sum / hop);
    level.push(v);
    if (v > peak) peak = v;
  }
  if (peak <= 0) return { from: 0, to: durSec };
  const floor = peak * 0.03;
  let a = 0;
  while (a < level.length && level[a] <= floor) a++;
  let z = level.length - 1;
  while (z > a && level[z] <= floor) z--;
  return { from: a / 100, to: Math.min(durSec, (z + 1) / 100) };
}

class SoundManager {
  private wordManifest: Manifest = { en: {}, es: {} };
  private uiManifest: Manifest = { en: {}, es: {} };
  private loaded = false;
  private initPromise: Promise<void> | null = null;
  private activeVoice: HTMLAudioElement | null = null;
  private activeSource: AudioBufferSourceNode | null = null;
  private spriteBuffers = new Map<string, Promise<AudioBuffer | null>>();
  private spriteLayouts = new Map<string, Promise<Mp3Layout | null>>(); // S-336
  private spriteClips = new Map<string, Promise<{ buf: AudioBuffer; offset: number } | null>>(); // S-336
  private seqToken = 0;
  private audioCtx: AudioContext | null = null;
  private fxMasterGain: GainNode | null = null;
  private fxCompressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private musicState: {
    mood: 'calm' | 'battle';
    masterGain: GainNode;
    compressor: DynamicsCompressorNode;
    highpass: BiquadFilterNode;
    lowpass: BiquadFilterNode;
    timerId: number | null;
    startTimeoutId: number | null;
    step: number;
    activeSources: Set<AudioScheduledSourceNode>;
    stopped: boolean;
  } | null = null;
  private musicMood: 'calm' | 'battle' | null = null;
  private unlockBound = false;
  private duckLevel = 0; // 0 = normal, 1 = soft, 2 = muted for mic
  private volumes: AudioVolumes = { voice: 8, music: 5, effects: 8 };
  private wardenVoice = 'Leda';
  private cutsceneBlobCache = new Map<string, string>();
  private inFlightTts = new Map<string, Promise<{ url: string | null; quotaExceeded: boolean }>>();
  private ttsQuotaUntil = 0;
  private lastFxAt = new Map<string, number>();
  private wordAudioInFlight = 0;
  private wordAudioWaiters: Array<() => void> = [];
  private narrationToken = 0;
  private clipsInFlight = 0; // S-540: recorded clips being fetched or played

  private enterWordAudio(): () => void {
    this.wordAudioInFlight += 1;
    let released = false;
    return () => {
      if (released) return;
      released = true;
      this.wordAudioInFlight = Math.max(0, this.wordAudioInFlight - 1);
      if (this.wordAudioInFlight === 0 && this.wordAudioWaiters.length > 0) {
        const waiters = this.wordAudioWaiters.splice(0);
        for (const resolve of waiters) resolve();
      }
    };
  }

  private waitForWordAudio(): Promise<void> {
    if (this.wordAudioInFlight <= 0) return Promise.resolve();
    return new Promise((resolve) => {
      this.wordAudioWaiters.push(resolve);
    });
  }

  // S-540: true while any voice is on its way or being heard: a clip, a word, a story line or the computer voice.
  isSpeaking(): boolean {
    return (
      this.clipsInFlight > 0 ||
      this.wordAudioInFlight > 0 ||
      this.activeVoice !== null ||
      this.activeSource !== null ||
      (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.speaking)
    );
  }

  // S-540: the game goes silent (duck 2) while a mic is open.
  isMicOpen(): boolean {
    return this.duckLevel === 2;
  }

  // S-540: a recorded line of the screen (ui pack) that waits for a word or sound to finish first.
  async speakLine(id: string, text: string): Promise<void> {
    const mine = ++this.narrationToken;
    if (this.wordAudioInFlight > 0) {
      await this.waitForWordAudio();
      if (mine !== this.narrationToken || this.wordAudioInFlight > 0) return;
    }
    await this.speakUI(id, text);
  }

  isTtsInCooldown(): boolean {
    return Date.now() < this.ttsQuotaUntil;
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    if (this.initPromise) return this.initPromise;
    this.initPromise = (async () => {
      try {
        const [wm, um, ...more] = await Promise.all([
          fetch(assetUrl('/assets/audio/words/manifest.json')).then((r) => (r.ok ? r.json() : { en: {}, es: {} })),
          fetch(assetUrl('/assets/audio/ui/manifest.json')).then((r) => (r.ok ? r.json() : { en: {}, es: {} })),
          // S-337: the later words packs; one that cannot be read is skipped and the rest still play
          ...WORD_PACKS.slice(1).map((dir) =>
            fetch(assetUrl(`/assets/audio/${dir}/manifest.json`))
              .then((r) => (r.ok ? r.json() : null))
              .catch(() => null)
          ),
        ]);
        this.wordManifest = mergeWordPacks(wm, WORD_PACKS.slice(1).map((dir, i) => ({ dir, manifest: more[i] })));
        this.uiManifest = um;
        this.loaded = true;
      } catch {
        // Manifests optional
      } finally {
        this.initPromise = null;
      }
    })();
    return this.initPromise;
  }

  setVolumes(v: AudioVolumes) {
    this.volumes = { ...v };
    this.applyMusicGain();
  }

  setWardenVoice(voiceName: string) {
    if (voiceName) this.wardenVoice = voiceName;
  }

  getWardenVoice(): string {
    return this.wardenVoice;
  }

  duck(level: 0 | 1 | 2) {
    this.duckLevel = level;
    this.applyMusicGain();
    this.applyFxMasterGain();
  }

  private getCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (AC) {
        this.audioCtx = new AC();
        this.fxMasterGain = this.audioCtx.createGain();
        this.fxMasterGain.gain.value = this.duckLevel === 2 ? 0 : 1;
        // Soft limiter/compressor keeps simultaneous explosions punchy without speaker clipping
        this.fxCompressor = this.audioCtx.createDynamicsCompressor();
        this.fxCompressor.threshold.value = -10;
        this.fxCompressor.knee.value = 14;
        this.fxCompressor.ratio.value = 6;
        this.fxCompressor.attack.value = 0.004;
        this.fxCompressor.release.value = 0.16;
        this.fxMasterGain.connect(this.fxCompressor);
        this.fxCompressor.connect(this.audioCtx.destination);
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 1.6);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    // Warm slightly shaped broadband white noise for explosive rumble and crisp snaps
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private applyFxMasterGain() {
    if (!this.fxMasterGain || !this.audioCtx) return;
    const target = this.duckLevel === 2 ? 0 : 1;
    const tc = this.duckLevel === 2 ? 0.012 : 0.06;
    try {
      this.fxMasterGain.gain.setTargetAtTime(target, this.audioCtx.currentTime, tc);
    } catch {
      // ignore
    }
  }

  private voiceGain(): number {
    if (this.duckLevel === 2) return 0;
    return Math.max(0, Math.min(1, this.volumes.voice / 10));
  }

  private fxGain(): number {
    if (this.duckLevel === 2) return 0;
    const base = Math.max(0, Math.min(1, this.volumes.effects / 10));
    return this.duckLevel === 1 ? base * 0.35 : base;
  }

  private musicTargetGain(): number {
    const base = Math.max(0, Math.min(1, this.volumes.music / 10)) * 0.30;
    const mult = this.duckLevel === 2 ? 0 : this.duckLevel === 1 ? 0.24 : 1;
    return base * mult;
  }

  private applyMusicGain() {
    if (!this.musicState || this.musicState.stopped || !this.audioCtx) return;
    const target = this.musicTargetGain();
    const tc = this.duckLevel === 2 ? 0.02 : 0.22;
    try {
      this.musicState.masterGain.gain.setTargetAtTime(target, this.audioCtx.currentTime, tc);
    } catch {
      // ignore
    }
  }

  private ensureAudioUnlock() {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;
    const onGesture = () => {
      if (!this.audioCtx && !this.musicMood) return;
      const ctx = this.getCtx();
      if (!ctx) return;
      const startIfReady = () => {
        if (this.musicMood && (!this.musicState || this.musicState.mood !== this.musicMood)) {
          this.startMusicEngine(this.musicMood);
        }
        if (ctx.state === 'running') {
          window.removeEventListener('pointerdown', onGesture, true);
          window.removeEventListener('keydown', onGesture, true);
          this.unlockBound = false;
        }
      };
      if (ctx.state === 'suspended') {
        ctx.resume().then(startIfReady).catch(() => {});
      } else {
        startIfReady();
      }
    };
    window.addEventListener('pointerdown', onGesture, true);
    window.addEventListener('keydown', onGesture, true);
  }

  stopSpeaking() {
    this.seqToken++;
    if (this.activeVoice) {
      try {
        this.activeVoice.pause();
        this.activeVoice.currentTime = 0;
      } catch {
        // ignore
      }
      this.activeVoice = null;
    }
    if (this.activeSource) {
      try {
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {
        // ignore
      }
      this.activeSource = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  private loadSpriteBuffer(spriteUrl: string): Promise<AudioBuffer | null> {
    const existing = this.spriteBuffers.get(spriteUrl);
    if (existing) return existing;
    const promise = (async () => {
      try {
        const ctx = this.getCtx();
        if (!ctx) return null;
        const res = await fetch(assetUrl(spriteUrl));
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        return await ctx.decodeAudioData(arr);
      } catch {
        this.spriteBuffers.delete(spriteUrl);
        return null;
      }
    })();
    this.spriteBuffers.set(spriteUrl, promise);
    return promise;
  }

  // S-336: read the sprite's frame layout once from its first 4 KB (null: play from the whole file as before).
  private loadSpriteLayout(spriteUrl: string): Promise<Mp3Layout | null> {
    const existing = this.spriteLayouts.get(spriteUrl);
    if (existing) return existing;
    const promise = (async () => {
      try {
        const res = await fetchRangeRetry(assetUrl(spriteUrl), 'bytes=0-4095');
        if (res.status !== 206) {
          res.body?.cancel().catch(() => {});
          return null;
        }
        const total = Number((res.headers.get('Content-Range') || '').split('/')[1]);
        const head = new Uint8Array(await res.arrayBuffer());
        return parseMp3Layout(head, Number.isFinite(total) && total > 0 ? total : undefined);
      } catch (err) {
        this.spriteLayouts.delete(spriteUrl); // a network error: ask again on the next tap
        throw err;
      }
    })();
    this.spriteLayouts.set(spriteUrl, promise);
    return promise;
  }

  // S-336: fetch and decode only one clip's frames. Kept for the last 80 clips played.
  private loadSpriteClip(spriteUrl: string, layout: Mp3Layout, startSec: number, durSec: number) {
    const key = `${spriteUrl}|${startSec}|${durSec}`;
    const existing = this.spriteClips.get(key);
    if (existing) {
      this.spriteClips.delete(key);
      this.spriteClips.set(key, existing);
      return existing;
    }
    const promise = (async () => {
      try {
        const ctx = this.getCtx();
        if (!ctx) return null;
        const r = mp3ClipRange(layout, startSec, durSec);
        const res = await fetchRangeRetry(assetUrl(spriteUrl), `bytes=${r.from}-${r.to}`);
        if (res.status !== 206) {
          res.body?.cancel().catch(() => {});
          throw new Error('no range');
        }
        const buf = await ctx.decodeAudioData(await res.arrayBuffer());
        return { buf, offset: r.offsetSec };
      } catch {
        this.spriteClips.delete(key);
        return null;
      }
    })();
    this.spriteClips.set(key, promise);
    while (this.spriteClips.size > 80) this.spriteClips.delete(this.spriteClips.keys().next().value as string);
    return promise;
  }

  private async playManifestEntry(
    ...args: Parameters<SoundManager['playManifestClip']>
  ): Promise<boolean> {
    this.clipsInFlight += 1; // S-540
    try {
      return await this.playManifestClip(...args);
    } finally {
      this.clipsInFlight -= 1;
    }
  }

  private async playManifestClip(
    manifest: Manifest,
    baseDir: string,
    entry: ManifestEntry,
    token?: number,
    cue?: SoundCue
  ): Promise<boolean> {
    if (token !== undefined && token !== this.seqToken) return false;
    if (typeof entry === 'string') {
      return this.playUrl(`${baseDir}/${entry}`, undefined, cue);
    }
    const vol = this.voiceGain();
    if (vol <= 0.001) return true;
    const spriteUrl = entry[2] || manifest.sprite; // S-337: a later pack names its own sound file
    if (!spriteUrl) return false;
    const [startSec, durSec] = entry;
    // S-336: only the clip's own frames when the sprite allows it; the whole file only as a fallback.
    let layout: Mp3Layout | null;
    try {
      layout = await this.loadSpriteLayout(spriteUrl);
    } catch {
      return false;
    }
    let buf: AudioBuffer | null = null;
    let clipStart = startSec;
    if (layout) {
      const clip = await this.loadSpriteClip(spriteUrl, layout, startSec, durSec);
      if (!clip) return false;
      buf = clip.buf;
      clipStart = clip.offset;
    } else {
      buf = await this.loadSpriteBuffer(spriteUrl);
    }
    if (token !== undefined && token !== this.seqToken) return false;
    const ctx = this.getCtx();
    if (!buf || !ctx) return false;
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
      if (token !== undefined && token !== this.seqToken) return false;
    }
    const safeStart = Math.max(0, Math.min(clipStart, Math.max(0, buf.duration - 0.02)));
    const safeDur = Math.max(0.02, Math.min(durSec, buf.duration - safeStart));
    return new Promise((resolve) => {
      try {
        const src = ctx.createBufferSource();
        const gain = ctx.createGain();
        src.buffer = buf;
        gain.gain.value = vol;
        src.connect(gain);
        gain.connect(ctx.destination);
        this.activeSource = src;
        let done = false;
        const finish = (ok: boolean) => {
          if (done) return;
          done = true;
          if (this.activeSource === src) this.activeSource = null;
          try {
            src.disconnect();
            gain.disconnect();
          } catch {
            // ignore
          }
          resolve(ok);
        };
        src.onended = () => finish(true);
        src.start(0, safeStart, safeDur);
        if (cue) {
          // S-539: the cue fires when the voice is heard, and again when it goes quiet, not when the file is asked for.
          const heard = heardSpan(buf, safeStart, safeDur);
          const live = () => token === undefined || token === this.seqToken;
          window.setTimeout(() => { if (live()) cue.on(); }, heard.from * 1000);
          window.setTimeout(() => { if (live()) cue.off(); }, heard.to * 1000);
        }
      } catch {
        resolve(false);
      }
    });
  }

  private playUrl(
    url: string,
    onProgress?: (pct: number, currentSec: number, durationSec: number) => void,
    cue?: SoundCue
  ): Promise<boolean> {
    return new Promise((resolve) => {
      const vol = this.voiceGain();
      if (vol <= 0.001) {
        onProgress?.(100, 0, 0);
        resolve(true);
        return;
      }
      const el = new Audio(assetUrl(url));
      el.volume = vol;
      this.activeVoice = el;
      let finished = false;
      const done = (ok: boolean) => {
        if (finished) return;
        finished = true;
        if (this.activeVoice === el) this.activeVoice = null;
        if (ok) onProgress?.(100, el.duration || 0, el.duration || 0);
        resolve(ok);
      };
      el.ontimeupdate = () => {
        if (el.duration && Number.isFinite(el.duration) && el.duration > 0) {
          const pct = Math.min(100, (el.currentTime / el.duration) * 100);
          onProgress?.(pct, el.currentTime, el.duration);
        }
      };
      if (cue) el.onplaying = () => { if (this.activeVoice === el) cue.on(); }; // S-539
      el.onended = () => done(true);
      el.onerror = () => done(false);
      el.play().catch(() => done(false));
    });
  }

  speakFallback(text: string, lang = 'en-US'): Promise<void> {
    return new Promise((resolve) => {
      const vol = this.voiceGain();
      if (vol <= 0.001 || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        resolve();
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(lang.startsWith('es') ? spanishSpokenText(text) : text); // S-598
        u.lang = lang;
        u.rate = 0.94;
        u.volume = vol;
        u.onend = () => resolve();
        u.onerror = () => resolve();
        window.speechSynthesis.speak(u);
      } catch {
        resolve();
      }
    });
  }

  private wordFallbackText(word: string): string {
    const key = word.toLowerCase();
    const runeSpellings: Record<string, string> = {
      shab: 'shabb',
      shep: 'shepp',
      shib: 'shibb',
      shom: 'shahm',
      shup: 'shupp',
      chab: 'chabb',
      chep: 'chepp',
      chib: 'chibb',
      chot: 'chaht',
      chup: 'chupp',
      thab: 'thabb',
      thip: 'thipp',
      thog: 'thahg',
      whep: 'whepp',
      whib: 'whibb',
      whum: 'whumm',
      teck: 'teck',
      bick: 'bick',
      zock: 'zahck',
      teg: 'tegg',
      zod: 'zahd',
      zot: 'zaht',
      blap: 'blapp',
      bleg: 'blegg',
      blug: 'blugg',
      bap: 'bapp',
      clep: 'clepp',
      clug: 'clugg',
      clob: 'clahb',
      frab: 'frabb',
      frep: 'frepp',
      frib: 'fribb',
      frop: 'frahp',
      fab: 'fabb',
      grem: 'gremm',
      grob: 'grahb',
      spab: 'spabb',
      spog: 'spahg',
      steb: 'stebb',
      stug: 'stugg',
      fand: 'fannd',
      rond: 'rahnd',
      bamp: 'bammpp',
      zump: 'zummpp',
      shog: 'shahg',
      chog: 'chahg',
      pab: 'pabb',
      sab: 'sabb',
      pog: 'pahg',
      sog: 'sahg',
      teb: 'tebb',
      seb: 'sebb',
      sug: 'sugg',
      zup: 'zupp',
      zum: 'zumm',
      dis: 'diss',
      bape: 'bayp',
      dake: 'dayk',
      zate: 'zayt',
      mave: 'mayv',
      bipe: 'bype',
      zime: 'zyme',
      tibe: 'tybe',
      kide: 'kyde',
      dike: 'dyke',
      zite: 'zyte',
      mive: 'myve',
      zame: 'zaym',
      tabe: 'tayb',
      kade: 'kayd',
      dak: 'dakk',
      zat: 'zatt',
      mav: 'mavv',
      bip: 'bipp',
      zim: 'zimm',
      tib: 'tibb',
    };
    return runeSpellings[key] || word;
  }

  private async playNeuralOrFallback(
    cacheId: string,
    text: string,
    style: string,
    token?: number,
    lang = 'en-US',
    cue?: SoundCue
  ): Promise<void> {
    if (lang === 'en-US') {
      const { url } = await this.fetchNeuralVoiceUrl(cacheId, text, style);
      if (token !== undefined && token !== this.seqToken) return;
      if (url) {
        const ok = await this.playUrl(url, undefined, cue);
        if (ok) return;
      }
    }
    if (token !== undefined && token !== this.seqToken) return;
    cue?.on();
    await this.speakFallback(text, lang);
  }

  preloadPhonicsClip(kind: 'rule' | 'snd' | 'word', keyOrId: string, text: string): void {
    if (this.isTtsInCooldown()) return;
    const cleanKey = keyOrId.toLowerCase();
    if (kind === 'word' && this.wordManifest.en[cleanKey]) return;
    if (kind === 'snd' && this.wordManifest.en[`snd:${cleanKey}`]) return;
    if (kind === 'rule' && this.uiManifest.en[keyOrId]) return;

    if (kind === 'rule') {
      const cacheId = `rule-${cleanKey.replace(/[^a-z0-9_-]/g, '-')}`;
      void this.fetchNeuralVoiceUrl(
        cacheId,
        text,
        'Warm, clear, plain-spoken reading coach teaching a teenager a phonics rule. Calm, steady, natural pacing.'
      );
    } else if (kind === 'snd') {
      const spoken = this.phonemeFallbackText(cleanKey);
      const cacheId = `snd-${cleanKey.replace(/[^a-z0-9_-]/g, '-')}`;
      void this.fetchNeuralVoiceUrl(
        cacheId,
        spoken,
        'Phonics teacher pronouncing only one isolated English speech sound clearly and crisply, with no extra words.'
      );
    } else {
      const spoken = this.wordFallbackText(cleanKey);
      const cacheId = `word-${cleanKey.replace(/[^a-z0-9_-]/g, '-')}`;
      void this.fetchNeuralVoiceUrl(
        cacheId,
        spoken,
        'Clear, natural American English reading teacher pronouncing one single word cleanly with a crisp short vowel and clear consonants.'
      );
    }
  }

  // S-128: true when an English word clip is in the loaded word manifest.
  hasWordClip(word: string): boolean {
    const map = this.wordManifest.en || {};
    return Boolean(map[String(word || '').toLowerCase()] || map[word]);
  }

  async speakWord(word: string, lang: 'en' | 'es' = 'en'): Promise<void> {
    const release = this.enterWordAudio();
    try {
      await this.init();
      this.stopSpeaking();
      const myToken = this.seqToken;
      const map = lang === 'es' ? this.wordManifest.es || {} : this.wordManifest.en || {};
      const key = lang === 'en' ? word.toLowerCase() : word;
      const rel = map[key] || map[word];
      if (rel) {
        const played = await this.playManifestEntry(this.wordManifest, '/assets/audio/words', rel, myToken);
        // S-464: the clip could not be fetched after three tries. The browser's own voice says the word, so no word is silent.
        if (!played && myToken === this.seqToken) {
          await this.speakFallback(lang === 'en' ? this.wordFallbackText(word) : word, lang === 'en' ? 'en-US' : 'es-MX');
        }
      } else if (lang === 'en') {
        const spoken = this.wordFallbackText(word);
        const cacheId = `word-${key.replace(/[^a-z0-9_-]/g, '-')}`;
        await this.playNeuralOrFallback(
          cacheId,
          spoken,
          'Clear, natural American English reading teacher pronouncing one single word cleanly with a crisp short vowel and clear consonants.',
          myToken
        );
      } else {
        await this.speakFallback(word, 'es-MX');
      }
    } finally {
      release();
    }
  }

  /**
   * S-464: fetches the clips of these words ahead of time, four at a time, at most 60 words. A scout report calls it when its card
   * opens, so Hear and a tap do not wait on the network word by word. Plays nothing. A word with no clip is skipped.
   */
  async preloadWords(words: string[]): Promise<void> {
    try {
      await this.init();
      const seen = new Set<string>();
      const jobs: Array<() => Promise<void>> = [];
      for (const w of words) {
        const key = String(w || '').toLowerCase();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        const rel = this.wordManifest.en[key];
        if (!rel || typeof rel === 'string') continue;
        const spriteUrl = rel[2] || this.wordManifest.sprite;
        if (!spriteUrl) continue;
        jobs.push(async () => {
          const layout = await this.loadSpriteLayout(spriteUrl).catch(() => null);
          if (layout) await this.loadSpriteClip(spriteUrl, layout, rel[0], rel[1]);
        });
        if (jobs.length >= 60) break;
      }
      let next = 0;
      const run = async () => {
        while (next < jobs.length) await jobs[next++]();
      };
      await Promise.all([run(), run(), run(), run()]);
    } catch {
      // a preload that fails changes nothing: the word is fetched when it is needed
    }
  }

  private splitBlendTiles(word: string, tiles?: string[]): string[] {
    if (tiles && tiles.length > 0) return tiles;
    const lower = word.toLowerCase();
    const out: string[] = [];
    const digraphs = ['sh', 'ch', 'th', 'wh', 'ck', 'ng', 'nk', 'ph', 'qu'];
    let i = 0;
    while (i < lower.length) {
      const pair = lower.slice(i, i + 2);
      if (digraphs.includes(pair)) {
        out.push(pair);
        i += 2;
      } else {
        out.push(lower[i]);
        i += 1;
      }
    }
    return out;
  }

  async speakWordSlow(
    word: string,
    tiles?: string[],
    onTileIdx?: (idx: number | null) => void,
    vowelSound?: string,
    pattern?: string,
    targetTileIdx?: number
  ): Promise<void> {
    const release = this.enterWordAudio();
    let myToken = 0;
    try {
      await this.init();
      this.stopSpeaking();
      myToken = this.seqToken;
      const parts = this.splitBlendTiles(word, tiles);
      const hasSilentEndE = parts.length > 0 && isSilentETile(parts, parts.length - 1, pattern);
      const lastSpokenIdx = hasSilentEndE ? parts.length - 2 : parts.length - 1;

      for (let i = 0; i < parts.length; i++) {
        if (myToken !== this.seqToken) return;
        if (isSilentETile(parts, i, pattern)) continue;
        onTileIdx?.(i);
        const key = tileSoundKey(parts, i, { pattern, vowelSound, targetTileIdx });
        const rel = this.wordManifest.en[`snd:${key}`];
        if (isSyllableSoundKey(key)) {
          // S-287: syllable by syllable, with a longer gap ("sun" ... "set" ... "sunset").
          await this.playSyllable(key, myToken);
        } else if (rel) {
          await this.playManifestEntry(this.wordManifest, '/assets/audio/words', rel, myToken);
        } else {
          const spoken = this.phonemeFallbackText(key);
          const cacheId = `snd-${key.replace(/[^a-z0-9_-]/g, '-')}`;
          await this.playNeuralOrFallback(
            cacheId,
            spoken,
            'Phonics teacher pronouncing only one isolated English speech sound clearly and crisply, with no extra words.',
            myToken
          );
        }
        if (myToken !== this.seqToken) return;
        if (i < lastSpokenIdx) {
          await new Promise((r) => setTimeout(r, isSyllablePattern(pattern) ? 320 : 175));
        }
      }

      if (myToken !== this.seqToken) return;
      onTileIdx?.(null);
      await new Promise((r) => setTimeout(r, 240));
      if (myToken !== this.seqToken) return;

      const wordKey = word.toLowerCase();
      const wordRel = this.wordManifest.en[wordKey] || this.wordManifest.en[word];
      if (wordRel) {
        await this.playManifestEntry(this.wordManifest, '/assets/audio/words', wordRel, myToken);
      } else {
        const spoken = this.wordFallbackText(word);
        const cacheId = `word-${wordKey.replace(/[^a-z0-9_-]/g, '-')}`;
        await this.playNeuralOrFallback(
          cacheId,
          spoken,
          'Clear, natural American English reading teacher pronouncing one single word cleanly with a crisp short vowel and clear consonants.',
          myToken
        );
      }
    } finally {
      if (myToken === this.seqToken) {
        onTileIdx?.(null);
      }
      release();
    }
  }

  private phonemeFallbackText(key: string): string {
    const fallbackMap: Record<string, string> = {
      sh: 'shhh',
      ch: 'ch',
      th: 'thh',
      wh: 'wuh',
      ck: 'kuh',
      ng: 'ng',
      nk: 'nk',
      ph: 'fff',
      qu: 'kwuh',
      ll: 'lll',
      ss: 'sss',
      ff: 'fff',
      zz: 'zzz',
      bl: 'bl',
      cl: 'cl',
      fr: 'fr',
      gr: 'gr',
      sp: 'sp',
      st: 'st',
      nd: 'nd',
      mp: 'mp',
      a_e: 'ay',
      e_e: 'ee',
      i_e: 'eye',
      o_e: 'oh',
      u_e: 'you',
      u_e_oo: 'oo',
      ow_cow: 'ow',
      oo_book: 'oo',
    };
    return fallbackMap[key] || key;
  }

  // S-287: the clip for a syllable key. syl:<x> plays only its own clip; part:<x> (a compound part) plays syl:<x> if
  // recorded, else the word clip <x>. Undefined when there is no clip (the computer voice then says the part).
  private syllableClip(key: string): ManifestEntry | undefined {
    const k = String(key || '').toLowerCase();
    const m = /^(syl|part|base):(.+)$/.exec(k);
    if (!m) return undefined;
    const map = this.wordManifest.en || {};
    if (m[1] === 'base') return map[m[2]]; // S-368: the base word's own clip, never a syl: clip
    return map[`syl:${m[2]}`] || (m[1] === 'part' ? map[m[2]] : undefined);
  }

  // S-287: true when a syllable key has a recorded clip (the S-288 check uses it).
  hasSyllableClip(key: string): boolean {
    return Boolean(this.syllableClip(key));
  }

  private async playSyllable(key: string, myToken: number, cue?: SoundCue): Promise<void> {
    const rel = this.syllableClip(key);
    if (rel) {
      await this.playManifestEntry(this.wordManifest, '/assets/audio/words', rel, myToken, cue);
      return;
    }
    const text = String(key).replace(/^(syl|part|base):/, '');
    await this.playNeuralOrFallback(
      `syl-${text.replace(/[^a-z0-9_-]/g, '-')}`,
      text,
      'Reading teacher saying one short part of a longer word, exactly as it is spelled, clearly, with no extra words.',
      myToken,
      'en-US',
      cue
    );
  }

  async speakPhoneme(letter: string): Promise<void> {
    const release = this.enterWordAudio();
    try {
      await this.init();
      this.stopSpeaking();
      const myToken = this.seqToken;
      const rawKey = letter.toLowerCase();
      // S-287: a syllable tile.
      if (isSyllableSoundKey(rawKey)) {
        await this.playSyllable(rawKey, myToken);
        return;
      }
      // S-186: the oo, ew and ue Voice Check buttons play the moon sound.
      const key =
        rawKey === 'll' ? 'l' : rawKey === 'ss' ? 's' : rawKey === 'ff' ? 'f' : rawKey === 'zz' ? 'z'
        : rawKey === 'oo' || rawKey === 'ew' || rawKey === 'ue' ? 'u_e_oo'
        : rawKey === 'ore' || rawKey === 'oar' ? 'or'
        : rawKey === 'are' ? 'air' : rawKey === 'eer' ? 'ear' : rawKey;
      const rel = this.wordManifest.en[`snd:${key}`];
      if (rel) {
        await this.playManifestEntry(this.wordManifest, '/assets/audio/words', rel, myToken);
      } else {
        const spoken = this.phonemeFallbackText(key);
        const cacheId = `snd-${key.replace(/[^a-z0-9_-]/g, '-')}`;
        await this.playNeuralOrFallback(
          cacheId,
          spoken,
          'Phonics teacher pronouncing only one isolated English speech sound clearly and crisply, with no extra words.',
          myToken
        );
      }
    } finally {
      release();
    }
  }

  async speakUI(id: string, fallbackText?: string, lang: 'en' | 'es' = 'en'): Promise<void> {
    await this.init();
    this.stopSpeaking();
    const myToken = this.seqToken;
    const map = lang === 'es' ? this.uiManifest.es || {} : this.uiManifest.en || {};

    // Dynamic wave announcements use pre-recorded studio clips ("Wave" + number, "Final wave", "Wave cleared")
    const waveStartMatch = id.match(/^battle\.waveStart\.(\d+)$/);
    if (waveStartMatch) {
      const n = waveStartMatch[1];
      if (map['hud.wave'] && map[`num.${n}`]) {
        await this.speakSequence([{ id: 'hud.wave' }, { id: `num.${n}` }]);
        return;
      }
      if (fallbackText) {
        await this.speakFallback(fallbackText, lang === 'es' ? 'es-MX' : 'en-US');
      }
      return;
    }

    // S-161 (Mr. Scott, Dec 10): the second rift's warning is a recorded voice only. No clip, no voice.
    if (id === 'hud.riftOpen') {
      if (map[id]) await this.playManifestEntry(this.uiManifest, '/assets/audio/ui', map[id], myToken);
      return;
    }

    if (id === 'battle.finalWave') {
      if (map['hud.finalWave']) {
        await this.playManifestEntry(this.uiManifest, '/assets/audio/ui', map['hud.finalWave'], myToken);
        return;
      }
    }

    if (id.startsWith('battle.waveClear')) {
      if (map['hud.waveCleared']) {
        await this.playManifestEntry(this.uiManifest, '/assets/audio/ui', map['hud.waveCleared'], myToken);
        return;
      }
    }

    const rel = map[id];
    if (rel) {
      await this.playManifestEntry(this.uiManifest, '/assets/audio/ui', rel, myToken);
    } else if (fallbackText) {
      if (lang === 'en' && id.startsWith('rule.')) {
        const cacheId = `rule-${id.toLowerCase().replace(/[^a-z0-9_-]/g, '-')}`;
        await this.playNeuralOrFallback(
          cacheId,
          fallbackText,
          'Warm, clear, plain-spoken reading coach teaching a teenager a phonics rule. Calm, steady, natural pacing.',
          myToken
        );
        return;
      }
      // Use static cached clip if one was pre-generated, otherwise browser speech so HUD toasts never consume Gemini TTS quota
      const staticUrl = await this.checkStaticTtsCache(`ui-${id}`, this.wardenVoice);
      if (staticUrl) {
        await this.playUrl(staticUrl);
      } else {
        await this.speakFallback(fallbackText, lang === 'es' ? 'es-MX' : 'en-US');
      }
    }
  }

  async speakSequence(
    steps: Array<{
      id?: string;
      word?: string;
      snd?: string;
      text?: string;
      es?: string; // S-598: a Spanish piece, said by the Spanish voice
      pause?: number;
      on?: () => void;
      off?: () => void;
    }>
  ): Promise<void> {
    await this.init();
    this.stopSpeaking();
    const myToken = this.seqToken;
    this.preloadSteps(steps); // S-539: every clip of the card is on its way before the first one plays

    for (const step of steps) {
      if (myToken !== this.seqToken) return;
      if (step.pause) {
        step.on?.();
        await new Promise((r) => setTimeout(r, step.pause));
        continue;
      }
      // S-539: a step's on runs when its voice is heard and its off when the voice goes quiet, once each.
      const muted = this.voiceGain() <= 0.001;
      let didOn = false;
      let didOff = false;
      const cue: SoundCue = {
        on: () => {
          if (didOn || myToken !== this.seqToken) return;
          didOn = true;
          step.on?.();
        },
        off: () => {
          if (didOff || !didOn || myToken !== this.seqToken) return;
          didOff = true;
          step.off?.();
        },
      };
      if (muted) cue.on();
      if (step.snd) {
        const rawKey = step.snd.toLowerCase();
        const key =
          rawKey === 'll' ? 'l' : rawKey === 'ss' ? 's' : rawKey === 'ff' ? 'f' : rawKey === 'zz' ? 'z' : rawKey;
        const rel = this.wordManifest.en[`snd:${key}`];
        if (isSyllableSoundKey(key)) {
          await this.playSyllable(key, myToken, cue); // S-287
        } else if (rel) {
          await this.playManifestEntry(this.wordManifest, '/assets/audio/words', rel, myToken, cue);
        } else {
          const spoken = this.phonemeFallbackText(key);
          const cacheId = `snd-${key.replace(/[^a-z0-9_-]/g, '-')}`;
          await this.playNeuralOrFallback(
            cacheId,
            spoken,
            'Phonics teacher pronouncing only one isolated English speech sound clearly and crisply, with no extra words.',
            myToken,
            'en-US',
            cue
          );
        }
      } else if (step.word) {
        const key = step.word.toLowerCase();
        const rel = this.wordManifest.en[key];
        if (rel) {
          await this.playManifestEntry(this.wordManifest, '/assets/audio/words', rel, myToken, cue);
        } else {
          const spoken = this.wordFallbackText(step.word);
          const cacheId = `word-${key.replace(/[^a-z0-9_-]/g, '-')}`;
          await this.playNeuralOrFallback(
            cacheId,
            spoken,
            'Clear, natural American English reading teacher pronouncing one single word cleanly with a crisp short vowel and clear consonants.',
            myToken,
            'en-US',
            cue
          );
        }
      } else if (step.id) {
        const rel = this.uiManifest.en[step.id];
        if (rel) {
          await this.playManifestEntry(this.uiManifest, '/assets/audio/ui', rel, myToken, cue);
        } else if (step.text) {
          const cacheId = `rule-${step.id.toLowerCase().replace(/[^a-z0-9_-]/g, '-')}`;
          await this.playNeuralOrFallback(
            cacheId,
            step.text,
            'Warm, clear, plain-spoken reading coach teaching a teenager a phonics rule. Calm, steady, natural pacing.',
            myToken,
            'en-US',
            cue
          );
        }
      } else if (step.text) {
        cue.on();
        await this.speakFallback(step.text);
      } else if (step.es) {
        cue.on();
        await this.speakFallback(step.es, 'es-MX');
      }
      cue.on(); // a clip that could not play still moves the card on
      if (!muted) cue.off();
    }
  }

  /** S-539: fetches the clips of a sequence ahead of time. Plays nothing. A clip that fails is fetched again on its turn. */
  private preloadSteps(steps: Array<{ id?: string; word?: string; snd?: string }>): void {
    if (this.voiceGain() <= 0.001) return;
    for (const step of steps) {
      let manifest = this.wordManifest;
      let rel: ManifestEntry | undefined;
      if (step.snd) {
        const raw = step.snd.toLowerCase();
        const key = raw === 'll' ? 'l' : raw === 'ss' ? 's' : raw === 'ff' ? 'f' : raw === 'zz' ? 'z' : raw;
        rel = isSyllableSoundKey(key) ? this.syllableClip(key) : this.wordManifest.en[`snd:${key}`];
      } else if (step.word) {
        rel = this.wordManifest.en[step.word.toLowerCase()];
      } else if (step.id) {
        manifest = this.uiManifest;
        rel = this.uiManifest.en[step.id];
      }
      if (!rel || typeof rel === 'string') continue;
      const spriteUrl = rel[2] || manifest.sprite;
      if (!spriteUrl) continue;
      const [startSec, durSec] = rel;
      void this.loadSpriteLayout(spriteUrl)
        .then((layout) => (layout ? this.loadSpriteClip(spriteUrl, layout, startSec, durSec) : null))
        .catch(() => null);
    }
  }

  // S-347: remember the answer for each line, so a line with no saved clip is looked up once, not on every tap.
  private staticTtsFound = new Map<string, string | null>();

  private async checkStaticTtsCache(id: string, voiceName: string): Promise<string | null> {
    const key = `${voiceName}|${id}`;
    if (this.staticTtsFound.has(key)) return this.staticTtsFound.get(key) ?? null;
    const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
    const base = assetUrl(`/assets/audio/tts-cache/${encodeURIComponent(voiceName)}_${encodeURIComponent(safeId)}`);
    let requestFailed = false;
    for (const ext of ['mp3', 'wav']) {
      const staticPath = `${base}.${ext}`;
      try {
        const head = await fetch(staticPath, { method: 'HEAD' });
        if (head.ok && head.headers.get('content-type')?.includes('audio')) {
          this.staticTtsFound.set(key, staticPath);
          return staticPath;
        }
      } catch {
        // try next extension
        requestFailed = true;
      }
    }
    // A request that failed (offline) is not remembered, so the line is looked up again next time.
    if (!requestFailed) this.staticTtsFound.set(key, null);
    return null;
  }

  private async fetchNeuralVoiceUrl(
    id: string,
    text: string,
    style?: string,
    voiceName?: string
  ): Promise<{ url: string | null; quotaExceeded: boolean }> {
    const voice = voiceName || this.wardenVoice || 'Leda';
    const key = `${voice}:${id}`;
    const existing = this.cutsceneBlobCache.get(key);
    if (existing) return { url: existing, quotaExceeded: false };

    const pending = this.inFlightTts.get(key);
    if (pending) return pending;

    const req = (async (): Promise<{ url: string | null; quotaExceeded: boolean }> => {
      // 1. Check pre-cached MP3/WAV on disk first (zero API call, works even during quota cooldown)
      const staticUrl =
        (await this.checkStaticTtsCache(id, voice)) ||
        (voice !== 'Leda' ? await this.checkStaticTtsCache(id, 'Leda') : null);
      if (staticUrl) {
        this.cutsceneBlobCache.set(key, staticUrl);
        return { url: staticUrl, quotaExceeded: false };
      }

      // 2. On static hosting (GitHub Pages), skip server-only /api/tts route cleanly
      if (isStaticHosting()) {
        return { url: null, quotaExceeded: false };
      }

      // 3. Respect active quota cooldown so we never spam the endpoint
      if (Date.now() < this.ttsQuotaUntil) {
        return { url: null, quotaExceeded: true };
      }

      try {
        const res = await fetch('/api/tts/cutscene', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, text, style, voiceName: voice }),
        });
        if (res.ok && res.headers.get('content-type')?.includes('audio')) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          this.cutsceneBlobCache.set(key, url);
          return { url, quotaExceeded: false };
        }
        if (res.status === 429) {
          const retryHeader = Number(res.headers.get('Retry-After') || 0);
          let retrySec = Number.isFinite(retryHeader) && retryHeader > 0 ? retryHeader : 60;
          try {
            const payload = await res.json();
            if (payload?.retryAfterSec && Number(payload.retryAfterSec) > 0) {
              retrySec = Number(payload.retryAfterSec);
            }
          } catch {
            // ignore JSON parse error
          }
          this.ttsQuotaUntil = Date.now() + retrySec * 1000;
          return { url: null, quotaExceeded: true };
        }
      } catch {
        // Network error
      }
      return { url: null, quotaExceeded: false };
    })();

    this.inFlightTts.set(key, req);
    try {
      return await req;
    } finally {
      this.inFlightTts.delete(key);
    }
  }

  preloadCutsceneLine(id: string, text: string, style?: string, voiceName?: string): void {
    if (this.isTtsInCooldown()) return;
    void this.fetchNeuralVoiceUrl(id, text, style, voiceName);
  }

  async speakCutsceneLine(
    id: string,
    text: string,
    style?: string,
    options?: {
      voiceName?: string;
      onStart?: () => void;
      onProgress?: (pct: number, currentSec: number, durationSec: number) => void;
    }
  ): Promise<{ ok: boolean; cancelled: boolean; quotaExceeded?: boolean }> {
    this.stopSpeaking();
    const myToken = this.seqToken;
    const vol = this.voiceGain();
    if (vol <= 0.001) {
      return { ok: true, cancelled: false };
    }

    const { url, quotaExceeded } = await this.fetchNeuralVoiceUrl(id, text, style, options?.voiceName);
    if (myToken !== this.seqToken) {
      return { ok: false, cancelled: true };
    }
    if (!url) {
      return { ok: false, cancelled: false, quotaExceeded };
    }

    options?.onStart?.();
    const played = await this.playUrl(url, options?.onProgress);
    if (myToken !== this.seqToken) {
      return { ok: false, cancelled: true };
    }
    return { ok: played, cancelled: false };
  }

  async speakNarration(id: string, text: string): Promise<boolean> {
    const myNarration = ++this.narrationToken;
    if (this.voiceGain() <= 0.001) return false;

    // Word and phoneme audio always wins: wait until any active word audio ends
    if (this.wordAudioInFlight > 0) {
      await this.waitForWordAudio();
      if (myNarration !== this.narrationToken || this.wordAudioInFlight > 0) {
        return false;
      }
    }

    // Check static pre-generated clip first (active voice, then Leda fallback) so cached tutorial clips always play
    const staticUrl =
      (await this.checkStaticTtsCache(id, this.wardenVoice)) ||
      (this.wardenVoice !== 'Leda' ? await this.checkStaticTtsCache(id, 'Leda') : null);

    if (myNarration !== this.narrationToken || this.wordAudioInFlight > 0) {
      return false;
    }

    if (staticUrl) {
      this.stopSpeaking();
      const mySeq = this.seqToken;
      const played = await this.playUrl(staticUrl);
      if (played || mySeq !== this.seqToken) return played;
    }

    if (myNarration !== this.narrationToken || this.wordAudioInFlight > 0) {
      return false;
    }

    this.stopSpeaking(); // S-540: the computer voice never talks over a recorded one
    await this.speakFallback(text);
    return true;
  }

  async auditionVoice(voiceName: string, sampleText: string): Promise<boolean> {
    const res = await this.speakCutsceneLine(
      `sample-v2`,
      sampleText,
      'Calm, steady, plain-spoken veteran guardian talking to a teenage recruit. Clear natural pacing.',
      { voiceName }
    );
    return res.ok;
  }

  // -------------------------------------------------------------------------
  // Procedural Layered Web Audio Weapon & Explosion SFX
  // -------------------------------------------------------------------------
  sfx(
    name:
      | 'tap'
      | 'select'
      | 'hit'
      | 'soft'
      | 'mega'
      | 'arrow'
      | 'arrowHit'
      | 'golemSlam'
      | 'frost'
      | 'spike'
      | 'cannonFire'
      | 'cannon'
      | 'explosion'
      | 'meteorLaunch'
      | 'meteorImpact'
      | 'zap'
      | 'rail'
      | 'gravity'
      | 'enemyDie'
      | 'bossDie'
      | 'waveStart'
      | 'waveClear'
      | 'anchorHit'
      | 'build'
      | 'upgrade'
      | 'sell'
      | 'power'
      | 'win'
      | 'lose',
    throttleMs = 0
  ) {
    const g = this.fxGain();
    if (g <= 0.001) return;
    if (throttleMs > 0) {
      const now = performance.now();
      const prev = this.lastFxAt.get(name) || 0;
      if (now - prev < throttleMs) return;
      this.lastFxAt.set(name, now);
    }
    const ctx = this.getCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const dest = this.fxMasterGain || ctx.destination;
    const jitter = (pct = 0.06) => 1 + (Math.random() * 2 - 1) * pct;

    const tone = (
      freqStart: number,
      freqEnd: number,
      dur: number,
      type: OscillatorType,
      vol: number,
      delay = 0,
      attack = 0.01
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freqStart), t + delay);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + delay + dur);
      }
      gain.gain.setValueAtTime(0.0001, t + delay);
      gain.gain.linearRampToValueAtTime(vol * g, t + delay + Math.min(attack, dur * 0.4));
      gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + dur);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t + delay);
      osc.stop(t + delay + dur + 0.03);
    };

    const noise = (opts: {
      dur: number;
      vol: number;
      filterType?: BiquadFilterType;
      freqStart: number;
      freqEnd?: number;
      q?: number;
      delay?: number;
      attack?: number;
    }) => {
      const delay = opts.delay || 0;
      const attack = opts.attack ?? 0.008;
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      // Random offset inside noise buffer so repeated explosions never phase-clone
      const maxOffset = Math.max(0.01, src.buffer.duration - opts.dur - 0.05);
      const offset = Math.random() * maxOffset;

      const filter = ctx.createBiquadFilter();
      filter.type = opts.filterType || 'lowpass';
      filter.Q.value = opts.q ?? 1.2;
      filter.frequency.setValueAtTime(Math.max(30, opts.freqStart), t + delay);
      if (opts.freqEnd && opts.freqEnd !== opts.freqStart) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(30, opts.freqEnd), t + delay + opts.dur);
      }

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t + delay);
      gain.gain.linearRampToValueAtTime(opts.vol * g, t + delay + Math.min(attack, opts.dur * 0.35));
      gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + opts.dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      src.start(t + delay, offset, opts.dur + 0.03);
      src.stop(t + delay + opts.dur + 0.04);
    };

    switch (name) {
      case 'tap':
        tone(520, 420, 0.055, 'triangle', 0.14);
        break;
      case 'select':
        tone(540, 740, 0.09, 'triangle', 0.18);
        break;
      case 'hit':
        tone(523.25, 659.25, 0.11, 'triangle', 0.22);
        tone(783.99, 1046.5, 0.16, 'sine', 0.18, 0.06);
        break;
      case 'soft':
        tone(240, 175, 0.18, 'sine', 0.16);
        break;
      case 'mega':
        // Huge arcane shockwave + triumphant chord burst
        tone(135, 34, 0.55, 'sine', 0.42, 0, 0.008);
        noise({ dur: 0.52, vol: 0.28, filterType: 'bandpass', freqStart: 1400, freqEnd: 260, q: 1.0 });
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          tone(f, f * 1.04, 0.38, 'triangle', 0.22, i * 0.05);
        });
        break;
      case 'arrow': {
        // Crisp bowstring snap + feathered air whoosh
        const j = jitter(0.08);
        tone(520 * j, 175 * j, 0.075, 'triangle', 0.13, 0, 0.004);
        tone(1120 * j, 480 * j, 0.045, 'sine', 0.07, 0.004, 0.003);
        noise({ dur: 0.08, vol: 0.11, filterType: 'bandpass', freqStart: 2800 * j, freqEnd: 1100 * j, q: 2.2, attack: 0.004 });
        break;
      }
      case 'arrowHit': {
        // Tactile thwack + crisp crystal spark tick
        const j = jitter(0.1);
        tone(280 * j, 115 * j, 0.065, 'triangle', 0.14, 0, 0.004);
        noise({ dur: 0.045, vol: 0.12, filterType: 'bandpass', freqStart: 1900 * j, freqEnd: 850, q: 1.8, attack: 0.003 });
        break;
      }
      case 'cannonFire': {
        // Deep heavy mortar THOOMP launch from barrel
        const j = jitter(0.07);
        tone(165 * j, 42 * j, 0.24, 'sine', 0.34, 0, 0.006);
        tone(240 * j, 68 * j, 0.16, 'triangle', 0.2, 0, 0.005);
        noise({ dur: 0.22, vol: 0.28, filterType: 'lowpass', freqStart: 900 * j, freqEnd: 180, q: 1.4, attack: 0.005 });
        break;
      }
      case 'cannon':
      case 'explosion': {
        // Full multi-layered fiery KABOOM detonation (sub-bass punch + roaring blast + fiery crackle)
        const j = jitter(0.07);
        tone(118 * j, 26, 0.44, 'sine', 0.46, 0, 0.005);
        tone(82 * j, 30, 0.36, 'sawtooth', 0.18, 0.01, 0.008);
        noise({ dur: 0.48, vol: 0.38, filterType: 'lowpass', freqStart: 1150 * j, freqEnd: 130, q: 1.1, attack: 0.006 });
        noise({ dur: 0.28, vol: 0.24, filterType: 'bandpass', freqStart: 1950 * j, freqEnd: 420, q: 1.3, delay: 0.015, attack: 0.005 });
        noise({ dur: 0.32, vol: 0.11, filterType: 'highpass', freqStart: 2600, freqEnd: 1200, q: 0.8, delay: 0.04, attack: 0.01 });
        break;
      }
      case 'meteorLaunch': {
        // Screaming blazing sky-fall whistle before impact
        tone(740, 190, 0.42, 'sawtooth', 0.12, 0, 0.02);
        noise({ dur: 0.42, vol: 0.22, filterType: 'bandpass', freqStart: 2100, freqEnd: 340, q: 2.2, attack: 0.03 });
        break;
      }
      case 'meteorImpact': {
        // Cataclysmic earth-shattering MEGA BOOM
        tone(105, 22, 0.72, 'sine', 0.56, 0, 0.005);
        tone(68, 24, 0.62, 'sawtooth', 0.24, 0.015, 0.008);
        tone(190, 42, 0.35, 'triangle', 0.28, 0, 0.004);
        noise({ dur: 0.78, vol: 0.48, filterType: 'lowpass', freqStart: 1600, freqEnd: 95, q: 1.0, attack: 0.005 });
        noise({ dur: 0.46, vol: 0.32, filterType: 'bandpass', freqStart: 2400, freqEnd: 320, q: 1.2, delay: 0.02, attack: 0.006 });
        noise({ dur: 0.54, vol: 0.16, filterType: 'highpass', freqStart: 2800, freqEnd: 900, q: 0.7, delay: 0.06, attack: 0.015 });
        break;
      }
      case 'zap': {
        // High-voltage Tesla CRACK-SNAP + ozone spark buzz
        const j = jitter(0.08);
        tone(1680 * j, 360 * j, 0.095, 'sawtooth', 0.17, 0, 0.003);
        tone(1140 * j, 220 * j, 0.125, 'square', 0.11, 0.018, 0.004);
        tone(220 * j, 72, 0.09, 'triangle', 0.16, 0, 0.004);
        noise({ dur: 0.11, vol: 0.22, filterType: 'highpass', freqStart: 2600 * j, freqEnd: 1100, q: 1.5, attack: 0.002 });
        noise({ dur: 0.14, vol: 0.16, filterType: 'bandpass', freqStart: 1900 * j, freqEnd: 650, q: 2.4, delay: 0.015, attack: 0.004 });
        break;
      }
      case 'rail': {
        // Iconic electromagnetic RAILGUN hypervelocity CRACK + sub-bass sonic boom
        const j = jitter(0.05);
        tone(820 * j, 2750 * j, 0.042, 'sine', 0.14, 0, 0.004);
        tone(290 * j, 40, 0.34, 'sine', 0.42, 0.02, 0.004);
        tone(1820 * j, 210 * j, 0.22, 'sawtooth', 0.21, 0.02, 0.003);
        tone(1280 * j, 540 * j, 0.18, 'triangle', 0.15, 0.035, 0.005);
        noise({ dur: 0.14, vol: 0.32, filterType: 'highpass', freqStart: 2200 * j, freqEnd: 700, q: 1.2, delay: 0.018, attack: 0.002 });
        noise({ dur: 0.3, vol: 0.26, filterType: 'lowpass', freqStart: 1400, freqEnd: 190, q: 1.0, delay: 0.022, attack: 0.004 });
        break;
      }
      case 'golemSlam': {
        // Heavy seismic boulder GROUND CRUSH + stone debris crunch
        const j = jitter(0.07);
        tone(124 * j, 30, 0.32, 'sine', 0.42, 0, 0.005);
        tone(155 * j, 46, 0.24, 'sawtooth', 0.16, 0, 0.005);
        noise({ dur: 0.28, vol: 0.32, filterType: 'lowpass', freqStart: 780 * j, freqEnd: 140, q: 1.3, attack: 0.004 });
        noise({ dur: 0.15, vol: 0.18, filterType: 'bandpass', freqStart: 1200 * j, freqEnd: 420, q: 1.6, delay: 0.015, attack: 0.004 });
        break;
      }
      case 'frost': {
        // Crystalline ice shatter + shimmering glacial chime
        const j = jitter(0.06);
        tone(1480 * j, 2240 * j, 0.22, 'sine', 0.14, 0, 0.006);
        tone(2217 * j, 2960 * j, 0.26, 'triangle', 0.1, 0.025, 0.006);
        noise({ dur: 0.22, vol: 0.2, filterType: 'highpass', freqStart: 3200 * j, freqEnd: 1600, q: 1.6, attack: 0.005 });
        noise({ dur: 0.26, vol: 0.12, filterType: 'bandpass', freqStart: 1200, freqEnd: 480, q: 1.1, attack: 0.01 });
        break;
      }
      case 'spike': {
        // Sharp metallic blade slice + steel clang
        const j = jitter(0.09);
        tone(820 * j, 340 * j, 0.085, 'sawtooth', 0.11, 0, 0.003);
        tone(1340 * j, 620 * j, 0.07, 'triangle', 0.08, 0.01, 0.003);
        noise({ dur: 0.075, vol: 0.15, filterType: 'highpass', freqStart: 3000 * j, freqEnd: 1400, q: 2.0, attack: 0.002 });
        break;
      }
      case 'gravity': {
        // Deep sci-fi graviton vortex implosion WUB + cosmic shimmer
        const j = jitter(0.05);
        tone(195 * j, 48 * j, 0.34, 'sine', 0.36, 0, 0.015);
        tone(120 * j, 260 * j, 0.22, 'triangle', 0.18, 0.08, 0.02);
        noise({ dur: 0.32, vol: 0.24, filterType: 'bandpass', freqStart: 1350, freqEnd: 210, q: 2.8, attack: 0.02 });
        tone(660 * j, 440 * j, 0.24, 'sine', 0.11, 0.04, 0.015);
        break;
      }
      case 'enemyDie': {
        // Crisp shattering pop when an enemy dissolves
        const j = jitter(0.12);
        tone(340 * j, 120 * j, 0.12, 'triangle', 0.16, 0, 0.004);
        tone(680 * j, 980 * j, 0.09, 'sine', 0.1, 0.02, 0.005);
        noise({ dur: 0.11, vol: 0.14, filterType: 'bandpass', freqStart: 1650 * j, freqEnd: 480, q: 1.5, attack: 0.004 });
        break;
      }
      case 'bossDie': {
        // Massive boss chain-detonation with golden resonance
        tone(110, 22, 0.85, 'sine', 0.56, 0, 0.005);
        tone(165, 34, 0.55, 'sawtooth', 0.22, 0.04, 0.008);
        noise({ dur: 0.88, vol: 0.46, filterType: 'lowpass', freqStart: 1500, freqEnd: 100, q: 1.0, attack: 0.006 });
        noise({ dur: 0.42, vol: 0.3, filterType: 'bandpass', freqStart: 2200, freqEnd: 380, q: 1.3, delay: 0.12, attack: 0.005 });
        [392, 523.25, 659.25, 783.99].forEach((f, i) => {
          tone(f, f * 1.03, 0.45, 'triangle', 0.18, 0.08 + i * 0.07);
        });
        break;
      }
      case 'build':
        tone(220, 330, 0.12, 'triangle', 0.22);
        tone(440, 587, 0.15, 'triangle', 0.18, 0.06);
        noise({ dur: 0.08, vol: 0.12, filterType: 'lowpass', freqStart: 700, freqEnd: 240, q: 1.2 });
        break;
      case 'upgrade':
        [392, 523.25, 659.25, 783.99].forEach((f, i) => tone(f, f * 1.02, 0.16, 'triangle', 0.19, i * 0.05));
        break;
      case 'sell':
        tone(440, 290, 0.14, 'triangle', 0.16);
        break;
      case 'waveStart': {
        // Bold two-note medieval brass war-horn fanfare (D -> A) with real sustain, clear on laptop speakers
        const brassNote = (freq: number, delay: number, sustain: number, release: number, vol: number) => {
          const start = t + delay;
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(Math.min(2600, freq * 5.2), start);
          filter.frequency.exponentialRampToValueAtTime(Math.max(480, freq * 2.4), start + sustain + release);
          filter.Q.value = 1.4;

          const env = ctx.createGain();
          env.gain.setValueAtTime(0.0001, start);
          env.gain.linearRampToValueAtTime(vol * g, start + 0.045);
          env.gain.setValueAtTime(vol * g * 0.92, start + 0.045 + sustain);
          env.gain.exponentialRampToValueAtTime(0.0001, start + 0.045 + sustain + release);

          filter.connect(env);
          env.connect(dest);

          // Layered slightly detuned sawtooth + triangle for warm resonant brass timbre
          [
            { f: freq, detune: -5, type: 'sawtooth' as OscillatorType },
            { f: freq, detune: 5, type: 'sawtooth' as OscillatorType },
            { f: freq * 2, detune: 0, type: 'triangle' as OscillatorType },
          ].forEach((layer) => {
            const osc = ctx.createOscillator();
            osc.type = layer.type;
            osc.frequency.setValueAtTime(layer.f, start);
            osc.detune.setValueAtTime(layer.detune, start);
            osc.connect(filter);
            osc.start(start);
            osc.stop(start + 0.045 + sustain + release + 0.05);
          });
        };

        // Call note 1 (D3/D4) -> Heroic rising fifth call note 2 (A3/A4) + war drum strike (7/10 level)
        brassNote(146.83, 0, 0.18, 0.22, 0.24);
        brassNote(293.66, 0, 0.18, 0.22, 0.17);
        brassNote(220.0, 0.2, 0.44, 0.46, 0.28);
        brassNote(440.0, 0.2, 0.42, 0.44, 0.15);
        tone(160, 118, 0.24, 'sine', 0.22, 0, 0.006);
        break;
      }
      case 'waveClear':
        [440, 554.37, 659.25, 880].forEach((f, i) => tone(f, f, 0.24, 'triangle', 0.18, i * 0.08));
        break;
      case 'anchorHit':
        tone(145, 42, 0.38, 'sawtooth', 0.28, 0, 0.005);
        tone(96, 30, 0.42, 'sine', 0.36, 0, 0.005);
        noise({ dur: 0.32, vol: 0.28, filterType: 'lowpass', freqStart: 950, freqEnd: 160, q: 1.2, attack: 0.004 });
        break;
      case 'power':
        tone(293.66, 587.33, 0.32, 'sawtooth', 0.18);
        tone(587.33, 880, 0.38, 'triangle', 0.2, 0.08);
        noise({ dur: 0.28, vol: 0.14, filterType: 'bandpass', freqStart: 1600, freqEnd: 600, q: 1.5, delay: 0.05 });
        break;
      case 'win':
        [392, 493.88, 587.33, 783.99, 987.77].forEach((f, i) =>
          tone(f, f, 0.36, 'triangle', 0.22, i * 0.09)
        );
        break;
      case 'lose':
        [293.66, 261.63, 220, 174.61].forEach((f, i) =>
          tone(f, f * 0.96, 0.32, 'sine', 0.18, i * 0.12)
        );
        break;
    }
  }

  private stopMusicEngine() {
    const old = this.musicState;
    if (!old) return;
    old.stopped = true;
    this.musicState = null;
    if (old.startTimeoutId !== null) {
      window.clearTimeout(old.startTimeoutId);
      old.startTimeoutId = null;
    }
    if (old.timerId !== null) {
      window.clearInterval(old.timerId);
      old.timerId = null;
    }
    const ctx = this.audioCtx;
    try {
      if (ctx) {
        const now = ctx.currentTime;
        old.masterGain.gain.cancelScheduledValues(now);
        old.masterGain.gain.setTargetAtTime(0, now, 0.07);
        old.activeSources.forEach((src) => {
          try {
            src.stop(now + 0.32);
          } catch {
            // ignore
          }
        });
        window.setTimeout(() => {
          try {
            old.highpass.disconnect();
            old.lowpass.disconnect();
            old.compressor.disconnect();
            old.masterGain.disconnect();
          } catch {
            // ignore
          }
        }, 420);
      } else {
        old.activeSources.forEach((src) => {
          try {
            src.stop();
          } catch {
            // ignore
          }
        });
        old.highpass.disconnect();
        old.lowpass.disconnect();
        old.compressor.disconnect();
        old.masterGain.disconnect();
      }
    } catch {
      // ignore
    }
  }

  private startMusicEngine(mood: 'calm' | 'battle') {
    this.stopMusicEngine();
    const ctx = this.getCtx();
    if (!ctx || ctx.state !== 'running') return;

    // 125 Hz highpass removes laptop/Chromebook speaker buzz; warm lowpass keeps melodies crisp without harshness
    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 125;
    highpass.Q.value = 0.707;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = mood === 'battle' ? 2800 : 1550;
    lowpass.Q.value = mood === 'battle' ? 0.85 : 0.55;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 16;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.008;
    compressor.release.value = 0.18;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    highpass.connect(lowpass);
    lowpass.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    const state = {
      mood,
      masterGain,
      compressor,
      highpass,
      lowpass,
      timerId: null as number | null,
      startTimeoutId: null as number | null,
      step: 0,
      activeSources: new Set<AudioScheduledSourceNode>(),
      stopped: false,
    };
    this.musicState = state;
    this.applyMusicGain();

    // CALM: Light, airy, peaceful G-major outpost harp & flute (~96 BPM, zero drums, warm & relaxing)
    const calmBars = [
      {
        bass: [196.0, 293.66], // G3, D4
        pad: [293.66, 392.0, 493.88], // G
        harp: [293.66, 392.0, 493.88, 587.33],
      },
      {
        bass: [164.81, 246.94], // E3, B3
        pad: [246.94, 329.63, 392.0], // Em
        harp: [246.94, 329.63, 392.0, 493.88],
      },
      {
        bass: [130.81, 196.0], // C3, G3
        pad: [261.63, 329.63, 392.0], // C
        harp: [261.63, 329.63, 392.0, 523.25],
      },
      {
        bass: [146.83, 220.0], // D3, A3
        pad: [293.66, 369.99, 440.0], // D
        harp: [293.66, 369.99, 440.0, 587.33],
      },
    ];
    const calmMelody: Array<Array<[number, number, number]>> = [
      // [eighthIndex, freq, durEighths] - spacious gentle flute phrases
      [[0, 587.33, 2.2], [3, 659.25, 1.4], [5, 587.33, 2.2]],
      [[0, 493.88, 2.4], [4, 392.0, 2.8]],
      [[0, 523.25, 2.0], [2, 587.33, 1.8], [4, 659.25, 2.6]],
      [[0, 587.33, 2.4], [4, 440.0, 2.8]],
      [[0, 783.99, 2.2], [3, 659.25, 1.5], [5, 587.33, 2.2]],
      [[0, 493.88, 2.0], [3, 587.33, 1.5], [5, 493.88, 2.2]],
      [[0, 523.25, 2.2], [3, 493.88, 1.5], [5, 392.0, 2.4]],
      [[0, 440.0, 2.4], [4, 587.33, 2.8]],
    ];

    // BATTLE: Urgent, driving D-minor action march (~148 BPM, punchy war drums + gritty brass-strings chug)
    const battleBars = [
      {
        root: 146.83, // D3
        fifth: 220.0, // A3
        oct: 293.66,  // D4
        pad: [293.66, 349.23, 440.0], // Dm
      },
      {
        root: 174.61, // F3 (Bb inversion, cleanly above 125 Hz)
        fifth: 233.08, // Bb3
        oct: 349.23,  // F4
        pad: [233.08, 293.66, 349.23], // Bb
      },
      {
        root: 130.81, // C3
        fifth: 196.0, // G3
        oct: 261.63,  // C4
        pad: [261.63, 329.63, 392.0], // C
      },
      {
        root: 164.81, // E3 (A7 turnaround)
        fifth: 220.0, // A3
        oct: 277.18,  // C#4
        pad: [277.18, 329.63, 440.0], // A
      },
    ];
    const battleMelody: Array<Array<[number, number, number]>> = [
      [[0, 587.33, 1.4], [2, 587.33, 0.8], [3, 698.46, 1.5], [5, 659.25, 0.8], [6, 587.33, 1.5]],
      [[0, 466.16, 1.4], [2, 587.33, 1.4], [4, 698.46, 1.6], [6, 659.25, 1.4]],
      [[0, 523.25, 1.4], [2, 659.25, 1.4], [4, 783.99, 1.6], [6, 659.25, 1.4]],
      [[0, 659.25, 1.4], [2, 554.37, 1.4], [4, 440.0, 1.6], [6, 554.37, 1.4]],
      [[0, 880.0, 1.4], [2, 783.99, 0.8], [3, 698.46, 1.5], [5, 659.25, 0.8], [6, 587.33, 1.5]],
      [[0, 932.33, 1.4], [2, 880.0, 1.4], [4, 783.99, 1.6], [6, 698.46, 1.4]],
      [[0, 783.99, 1.4], [2, 698.46, 1.4], [4, 659.25, 1.6], [6, 523.25, 1.4]],
      [[0, 659.25, 1.4], [2, 698.46, 1.4], [4, 659.25, 1.6], [6, 554.37, 1.4]],
    ];

    const scheduleTone = (
      freq: number,
      startTime: number,
      attack: number,
      hold: number,
      release: number,
      peak: number,
      type: OscillatorType = 'sine',
      freqEnd?: number
    ) => {
      if (state.stopped || !this.audioCtx) return;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);
      if (freqEnd && freqEnd !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(125, freqEnd), startTime + attack + hold + release);
      }
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(peak, startTime + attack);
      if (hold > 0.001) {
        env.gain.setValueAtTime(peak, startTime + attack + hold);
      }
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + attack + hold + release);
      osc.connect(env);
      env.connect(highpass);
      state.activeSources.add(osc);
      osc.onended = () => {
        state.activeSources.delete(osc);
        try {
          osc.disconnect();
          env.disconnect();
        } catch {
          // ignore
        }
      };
      osc.start(startTime);
      osc.stop(startTime + attack + hold + release + 0.04);
    };

    const schedulePerc = (startTime: number, dur: number, peak: number, freq: number, q = 1.6) => {
      if (state.stopped || !this.audioCtx) return;
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const maxOffset = Math.max(0.01, src.buffer.duration - dur - 0.04);
      const offset = Math.random() * maxOffset;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(freq, startTime);
      bp.Q.value = q;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(peak, startTime + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
      src.connect(bp);
      bp.connect(env);
      env.connect(highpass);
      state.activeSources.add(src);
      src.onended = () => {
        state.activeSources.delete(src);
        try {
          src.disconnect();
          bp.disconnect();
          env.disconnect();
        } catch {
          // ignore
        }
      };
      src.start(startTime, offset, dur + 0.02);
      src.stop(startTime + dur + 0.03);
    };

    const playBar = (leadDelay = 0.04) => {
      if (state.stopped || !this.audioCtx || ctx.state !== 'running') return;
      if (typeof document !== 'undefined' && document.hidden) return;
      const now = ctx.currentTime + leadDelay;
      const barIndex = state.step % 8;
      const chordIndex = barIndex % 4;
      state.step += 1;

      if (mood === 'calm') {
        const eighth = 0.3125; // 96 BPM - unhurried, peaceful, bright
        const bar = calmBars[chordIndex];

        // 1. Soft breathing harmonic cushion
        bar.pad.forEach((f, i) => {
          scheduleTone(f, now + i * 0.05, 0.55, 0.7, 1.5, 0.09, 'sine');
        });

        // 2. Gentle acoustic bass notes on beats 1 and 3
        scheduleTone(bar.bass[0], now, 0.02, 0.06, 0.65, 0.22, 'sine');
        scheduleTone(bar.bass[1], now + eighth * 4, 0.02, 0.05, 0.55, 0.16, 'sine');

        // 3. Light harp plucks (spacious, peaceful, zero drums)
        [0, 2, 4, 6].forEach((slot, i) => {
          const f = bar.harp[i % bar.harp.length];
          scheduleTone(f, now + slot * eighth, 0.012, 0.02, 0.42, 0.14, 'sine');
        });

        // 4. Airy flute lead melody
        const notes = calmMelody[barIndex];
        notes.forEach(([slot, f, durE]) => {
          const dur = durE * eighth;
          scheduleTone(f, now + slot * eighth, 0.035, Math.max(0.05, dur * 0.3), dur * 0.72, 0.2, 'sine');
        });
      } else {
        const eighth = 0.2027; // 148 BPM - fast, urgent, energetic action!
        const bar = battleBars[chordIndex];

        // 1. Gritty driving staccato battle-strings / brass gallop on every eighth note
        const gallop = [bar.root, bar.root, bar.fifth, bar.root, bar.oct, bar.fifth, bar.root, bar.fifth];
        gallop.forEach((f, slot) => {
          const accent = slot === 0 || slot === 4 ? 0.22 : slot === 2 || slot === 6 ? 0.17 : 0.13;
          scheduleTone(f, now + slot * eighth, 0.006, 0.02, 0.13, accent, 'sawtooth');
        });

        // 2. Unmistakable marching war drums (punchy toms above 125 Hz + crisp military snare on 2 & 4)
        scheduleTone(175, now, 0.004, 0.01, 0.14, 0.34, 'sine', 126);
        scheduleTone(165, now + eighth * 3, 0.004, 0.01, 0.12, 0.22, 'sine', 126);
        scheduleTone(175, now + eighth * 4, 0.004, 0.01, 0.14, 0.32, 'sine', 126);
        scheduleTone(160, now + eighth * 7, 0.004, 0.01, 0.1, 0.2, 'sine', 126);
        // Snare crack on beats 2 & 4 + crisp double-time marching ticks
        schedulePerc(now + eighth * 2, 0.11, 0.26, 1750, 1.1);
        schedulePerc(now + eighth * 6, 0.11, 0.28, 1850, 1.1);
        schedulePerc(now + eighth * 1, 0.035, 0.08, 2500, 2.2);
        schedulePerc(now + eighth * 5, 0.035, 0.08, 2500, 2.2);
        schedulePerc(now + eighth * 7.5, 0.045, 0.12, 2000, 1.5);

        // 3. Bold heroic brass/horn lead melody (sawtooth + triangle unison)
        const notes = battleMelody[barIndex];
        notes.forEach(([slot, f, durE]) => {
          const dur = durE * eighth;
          scheduleTone(f, now + slot * eighth, 0.014, Math.max(0.05, dur * 0.42), dur * 0.55, 0.2, 'sawtooth');
          scheduleTone(f, now + slot * eighth, 0.016, Math.max(0.04, dur * 0.36), dur * 0.5, 0.15, 'triangle');
        });
      }
    };

    const intervalMs = mood === 'battle' ? Math.round(8 * 0.2027 * 1000) : Math.round(8 * 0.3125 * 1000);
    if (mood === 'battle') {
      // Leave 0.78s spotlight so the waveStart war horn rings out boldly before the battle groove drops in
      state.startTimeoutId = window.setTimeout(() => {
        state.startTimeoutId = null;
        if (state.stopped) return;
        playBar(0.04);
        state.timerId = window.setInterval(() => playBar(0.04), intervalMs);
      }, 780);
    } else {
      playBar(0.04);
      state.timerId = window.setInterval(() => playBar(0.04), intervalMs);
    }
  }

  setMusic(mood: 'calm' | 'battle' | null) {
    if (!mood) {
      this.musicMood = null;
      this.stopMusicEngine();
      return;
    }
    this.musicMood = mood;
    const ctx = this.getCtx();
    if (!ctx) return;
    if (this.musicState && !this.musicState.stopped && this.musicState.mood === mood) {
      if (ctx.state === 'suspended') {
        this.ensureAudioUnlock();
        ctx.resume().catch(() => {});
      }
      this.applyMusicGain();
      return;
    }
    if (ctx.state === 'running') {
      this.startMusicEngine(mood);
    } else {
      this.ensureAudioUnlock();
      ctx.resume()
        .then(() => {
          if (this.musicMood === mood && (!this.musicState || this.musicState.mood !== mood)) {
            this.startMusicEngine(mood);
          }
        })
        .catch(() => {});
    }
  }
}

export const sound = new SoundManager();

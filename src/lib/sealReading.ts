// S-153 (Claude, Dec 10, 2026): reading the Rift Seal aloud. Copy this file exactly into src/lib/sealReading.ts.
// The student taps Start, reads one sentence, taps Next, and so on. Each sentence's recording goes to the speech
// worker's /passage check, which marks every word right or missed. Nothing is stored but numbers: no audio, no
// text heard, no names. If the mic or the checker cannot be used, the result says why and the screen uses the
// tap path (src/data/riftSeal.ts), which is always a full path.
//
// Scoring rules (Claude's reading call, carried over from the old build's read-aloud, Sessions 14 and 15):
//  - A word is right when the checker says it was read (None), or read with an accent (Mispronunciation with a
//    word score of 50 or more). Repeats and extra words never count against the student. A skipped word is a miss.
//  - Vowel check: a word misses when one of its vowels sounded most like a different vowel. Accent and everyday
//    speech are allowed (short i and long e, pin and pen before m or n, cot and caught, unstressed vowels).
//  - Reading time is first voice to last voice inside each sentence, added up. The time between sentences (finding
//    the Next button) is left out. Words correct per minute = words right / minutes.
// Do not change the numbers or rules without Claude.
import { speech } from './speech';
import { NoiseFloor } from './noiseFloor';

export const SEAL_READING_CONFIG = {
  wordMin: 50, // Mispronunciation at or above this word score still counts (accent)
  vowelClearMiss: 80, // a vowel heard as another vowel misses unless its own score is this high
  vowelMin: 35, // a vowel scored under this misses unless the checker's top guess is an allowed sound
  checkTimeoutMs: 12000, // one sentence check
  settleMs: 500, // mic open before the first sentence starts: learns the room noise
  leadMs: 300, // audio kept before the first voice
  tailMs: 400, // audio kept after the last voice
  nextTailMs: 450, // S-510: after the tap on Next the mic keeps this much more for the same sentence, so its last word is whole
  clipMaxMs: 28000, // the checker takes under 30 seconds a sentence
  minMsPerWord: 250, // floor on reading time, so a clipped recording cannot make the speed explode
};

// ---------- scoring (no mic needed) ----------

export interface PassagePhoneme {
  p: string;
  score?: number;
  best?: Array<{ p: string; score?: number }>;
}
/** One word of the worker's /passage answer. */
export interface PassageWord {
  w: string;
  accuracy?: number;
  error?: string;
  phonemes?: PassagePhoneme[];
}

export interface SealWordMark {
  /** The passage word, lower case. */
  w: string;
  ok: boolean;
  /** True when the checker did not hear the word at all. */
  skipped: boolean;
}

const VOWELS = ['æ', 'ɪ', 'ɛ', 'ɑ', 'ɔ', 'ʌ', 'ə', 'ʊ', 'i', 'u', 'eɪ', 'aɪ', 'aʊ', 'ɔɪ', 'oʊ', 'ɝ', 'ɚ', 'a', 'e', 'o'];
const NASAL = ['m', 'n', 'ŋ'];
const PSAME: Record<string, string[]> = {
  'æ': ['æ', 'a'], 'ɪ': ['ɪ', 'i', 'ə'], 'ɛ': ['ɛ', 'e', 'eɪ'], 'ɑ': ['ɑ', 'ɔ', 'a'], 'ɔ': ['ɔ', 'ɑ', 'o', 'oʊ'],
  'ʌ': ['ʌ', 'ə', 'ɑ'], 'ə': ['ə', 'ʌ', 'ɪ', 'i', 'ʊ', 'ɚ', 'ɛ', 'ɑ'], 'ʊ': ['ʊ', 'u', 'ə'], 'i': ['i', 'ɪ'],
  'u': ['u', 'ʊ'], 'eɪ': ['eɪ', 'e', 'ɛ'], 'aɪ': ['aɪ', 'a', 'ɑ'], 'aʊ': ['aʊ', 'a', 'æ'], 'ɔɪ': ['ɔɪ', 'ɔ', 'o'],
  'oʊ': ['oʊ', 'o', 'ɔ'], 'ɝ': ['ɝ', 'ɚ', 'ə'], 'ɚ': ['ɚ', 'ɝ', 'ə'],
};

/** '' when every vowel is fine, or a short note such as "ɪ>aɪ" naming the vowel that missed. */
export function passageVowelMiss(aw: PassageWord): string {
  const c = SEAL_READING_CONFIG;
  const ph = aw.phonemes || [];
  for (let k = 0; k < ph.length; k++) {
    const v = ph[k];
    if (!VOWELS.includes(v.p)) continue;
    let ok = (PSAME[v.p] || [v.p]).slice();
    if ((v.p === 'ɪ' || v.p === 'ɛ') && ph[k + 1] && NASAL.includes(ph[k + 1].p)) ok = ok.concat(['ɪ', 'ɛ', 'i']);
    const top = v.best && v.best[0] ? v.best[0].p : null;
    const vs = v.score || 0;
    const other = !!top && !ok.includes(top) && VOWELS.includes(top);
    if (other && vs < c.vowelClearMiss) return v.p + '>' + top;
    if (vs < c.vowelMin && !(top && ok.includes(top))) return v.p + ' ' + Math.round(vs);
  }
  return '';
}

/** Is this word of the checker's answer a right read? */
export function passageWordOk(aw: PassageWord | null | undefined): boolean {
  if (!aw) return false;
  let ok = false;
  if (aw.error === 'None') ok = true;
  else if (aw.error === 'Mispronunciation') ok = (aw.accuracy || 0) >= SEAL_READING_CONFIG.wordMin;
  if (ok && aw.phonemes && passageVowelMiss(aw)) ok = false;
  return ok;
}

const clean = (t: string) => String(t || '').toLowerCase().replace(/[^a-z0-9']/g, '');

/**
 * Lines the checker's word list up with the sentence's words (refWords: lower case, in reading order, from
 * riftSeal.sealWords). Same count: one to one. Different count: each passage word looks for itself among the
 * next 3 answer words; a word not found is a skipped miss.
 */
export function markSentence(refWords: string[], words: PassageWord[] | null | undefined): SealWordMark[] {
  const ws = (words || []).map((w) => ({ t: clean(w.w), w }));
  if (ws.length === refWords.length) {
    return refWords.map((r, i) => ({ w: r, ok: passageWordOk(ws[i].w), skipped: ws[i].w.error === 'Omission' }));
  }
  const out: SealWordMark[] = refWords.map((r) => ({ w: r, ok: false, skipped: true }));
  let p = 0;
  refWords.forEach((r, i) => {
    for (let k = p; k < Math.min(ws.length, p + 3); k++) {
      if (ws[k].t === r) {
        out[i] = { w: r, ok: passageWordOk(ws[k].w), skipped: ws[k].w.error === 'Omission' };
        p = k + 1;
        return;
      }
    }
  });
  return out;
}

/** A sentence nobody read (no voice, or never reached): every word is a skipped miss. */
export function unreadSentence(refWords: string[]): SealWordMark[] {
  return refWords.map((w) => ({ w, ok: false, skipped: true }));
}

/** Words correct per minute, rounded. 0 when there is no reading time. */
export function sealWcpm(wordsRight: number, ms: number): number {
  if (!(ms > 0) || !(wordsRight > 0)) return 0;
  return Math.round(wordsRight / (ms / 60000));
}

export interface SealSentenceRead {
  marks: SealWordMark[];
  /** First voice to last voice in this sentence's recording, in ms (0 if no voice). */
  voiceMs: number;
}

export interface SealReadTotals {
  wordsRight: number;
  wordsTotal: number;
  /** Whole percent of the words right. */
  percent: number;
  /** Reading time used for the speed, in ms. */
  ms: number;
  wcpm: number;
  /** Missed words in reading order, each once (for Words to practice). */
  missed: string[];
}

export function sealReadTotals(sentences: SealSentenceRead[]): SealReadTotals {
  let wordsRight = 0;
  let wordsTotal = 0;
  let voiceMs = 0;
  let wordsVoiced = 0;
  const missed: string[] = [];
  for (const s of sentences) {
    wordsTotal += s.marks.length;
    for (const m of s.marks) {
      if (m.ok) wordsRight++;
      else if (!missed.includes(m.w)) missed.push(m.w);
    }
    if (s.voiceMs > 0) {
      voiceMs += s.voiceMs;
      wordsVoiced += s.marks.length;
    }
  }
  const ms = voiceMs > 0 ? Math.round(Math.max(voiceMs, wordsVoiced * SEAL_READING_CONFIG.minMsPerWord)) : 0;
  return {
    wordsRight,
    wordsTotal,
    percent: wordsTotal > 0 ? Math.round((100 * wordsRight) / wordsTotal) : 0,
    ms,
    wcpm: sealWcpm(wordsRight, ms),
    missed,
  };
}

// ---------- the baseline and personal best, on this device only ----------

const SEAL_STORE_KEY = 'rift_runners_gemini_w1l1_v1_seal_reads_v1';

export interface SealReadScore {
  wcpm: number;
  wordsRight: number;
  wordsTotal: number;
}
export interface SealReadRecord {
  /** The first read aloud of this passage at this length (Mr. Scott, Dec 10: the baseline). */
  baseline: SealReadScore;
  /** The fastest read so far (by words correct per minute). */
  best: SealReadScore;
  /** The newest read. */
  last: SealReadScore;
  /** How many reads aloud so far. */
  reads: number;
}
export interface SealReadOutcome extends SealReadRecord {
  /** last.wcpm minus baseline.wcpm (0 on the first read). */
  change: number;
  /** True for the baseline read. */
  isFirst: boolean;
  /** True when a later read beat the best: show "New personal best!". */
  isBest: boolean;
}

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : null);
function asScore(v: any): SealReadScore | null {
  if (!v || typeof v !== 'object') return null;
  const wcpm = num(v.wcpm);
  const wordsRight = num(v.wordsRight);
  const wordsTotal = num(v.wordsTotal);
  if (wcpm === null || wordsRight === null || wordsTotal === null) return null;
  return { wcpm, wordsRight, wordsTotal };
}
function loadSealStore(): Record<string, SealReadRecord> {
  const out: Record<string, SealReadRecord> = {};
  try {
    const raw = localStorage.getItem(SEAL_STORE_KEY);
    if (!raw) return out;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return out;
    for (const k of Object.keys(parsed)) {
      const r = parsed[k];
      const baseline = asScore(r?.baseline);
      const best = asScore(r?.best);
      const last = asScore(r?.last);
      const reads = num(r?.reads);
      if (baseline && best && last && reads !== null && reads >= 1) out[k] = { baseline, best, last, reads };
    }
  } catch {
    // unreadable storage: start fresh
  }
  return out;
}
function saveSealStore(store: Record<string, SealReadRecord>): void {
  try {
    localStorage.setItem(SEAL_STORE_KEY, JSON.stringify(store));
  } catch {
    // storage full or blocked: the screen still shows this read
  }
}
const sealKey = (passageId: string, length: string) => `${passageId}|${length}`;

/**
 * Saves one finished read aloud and says how it compares. The first read is the baseline; every later read
 * shows beside it with the change. Call once per finished read aloud ("Read it again" too). Never call it
 * for the tap path (there is no speed to compare).
 */
export function recordSealRead(passageId: string, length: string, score: SealReadScore): SealReadOutcome {
  const store = loadSealStore();
  const key = sealKey(passageId, length);
  const now = asScore(score) || { wcpm: 0, wordsRight: 0, wordsTotal: 0 };
  const old = store[key];
  if (!old) {
    const rec: SealReadRecord = { baseline: now, best: now, last: now, reads: 1 };
    store[key] = rec;
    saveSealStore(store);
    return { ...rec, change: 0, isFirst: true, isBest: false };
  }
  const isBest = now.wcpm > old.best.wcpm;
  const rec: SealReadRecord = { baseline: old.baseline, best: isBest ? now : old.best, last: now, reads: old.reads + 1 };
  store[key] = rec;
  saveSealStore(store);
  return { ...rec, change: now.wcpm - old.baseline.wcpm, isFirst: false, isBest };
}

/** What this device has for one passage and length (for the Seal screen before a read), or null. */
export function getSealRecord(passageId: string, length: string): SealReadRecord | null {
  return loadSealStore()[sealKey(passageId, length)] ?? null;
}

/** Every saved Seal record on this device (for the results screen or the Level Report). */
export function getAllSealRecords(): Array<{ passageId: string; length: string } & SealReadRecord> {
  const store = loadSealStore();
  return Object.keys(store).map((k) => {
    const cut = k.lastIndexOf('|');
    return { passageId: k.slice(0, cut), length: k.slice(cut + 1), ...store[k] };
  });
}

/** Teacher tool: forget the Seal reading numbers on this device. */
export function clearSealRecords(): void {
  try {
    localStorage.removeItem(SEAL_STORE_KEY);
  } catch {
    // ignore
  }
}

// ---------- the reader (mic) ----------

/** Why a read aloud could not be scored. The screen then offers the tap path. */
export type SealReadFailure =
  | 'tap-only' // Tap only mode is on: the mic is never opened
  | 'no-mic' // this browser cannot record
  | 'mic-blocked' // the student or the school blocked the microphone
  | 'offline' // the checker could not be reached, or answered too slowly
  | 'busy' // the checker is at its limit (429)
  | 'checker' // the checker answered with an error
  | 'quiet' // no voice was heard in any sentence
  | 'stopped'; // stop() was called

export type SealReadResult =
  | ({ ok: true; sentences: SealWordMark[][] } & SealReadTotals)
  | { ok: false; why: SealReadFailure };

export interface SealReaderCallbacks {
  /** The mic is open and sentence `index` (0-based) is being recorded: light that sentence up. */
  onSentence?: (index: number) => void;
  /** The last sentence was sent; waiting for the checker. */
  onChecking?: () => void;
  /** Loudness of the newest mic frame (0 to 1), for a small level meter. Optional. */
  onLevel?: (rms: number) => void;
  /** Called exactly once, with the score or the reason there is none. The mic is already released. */
  onDone: (result: SealReadResult) => void;
}

/** S-463: how a phrase card reads. S-510: the Rift Seal and the Rift Scan read this way too. */
export interface SealReadOptions {
  /**
   * A phrase card, a Rift Seal or a Rift Scan passage. The read uses the Forge's own mic (no close and reopen), listening starts the moment the mic
   * is open, and the first half second is kept, so a reader who starts speaking at the press loses nothing.
   */
  phrase?: boolean;
}

export interface SealReader {
  /** The student's Next button: ends the current sentence (the last one ends the read). */
  next: () => void;
  /** Leaves the read (Back, Escape, screen closed). Releases the mic. onDone gets { ok: false, why: 'stopped' }. */
  stop: () => void;
}

/** Can the Seal be read aloud right now? False in Tap only mode, with no recorder, or with the checker offline. */
export function canReadSealAloud(): boolean {
  if (speech.isTapOnly() || !speech.azureOnline) return false;
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  return Boolean(
    typeof navigator.mediaDevices?.getUserMedia === 'function' &&
      ((window as any).AudioContext || (window as any).webkitAudioContext)
  );
}

function to16k(chunks: Float32Array[], rate: number): Float32Array {
  let total = 0;
  for (const c of chunks) total += c.length;
  const all = new Float32Array(total);
  let offset = 0;
  for (const c of chunks) {
    all.set(c, offset);
    offset += c.length;
  }
  if (Math.abs(rate - 16000) < 1) return all;
  const ratio = rate / 16000;
  const out = new Float32Array(Math.floor(total / ratio));
  for (let i = 0; i < out.length; i++) {
    const a = Math.floor(i * ratio);
    const b = Math.min(total, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let k = a; k < b; k++) sum += all[k];
    out[i] = sum / Math.max(1, b - a);
  }
  return out;
}

/** 16-bit mono WAV. A quiet recording is raised (at most 8 times) so its peak sits near 0.7. */
export function encodeSealWav(samples: Float32Array, rate: number): ArrayBuffer {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
  const gain = peak > 0.0001 ? Math.min(8, Math.max(1, 0.7 / peak)) : 1;
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const dv = new DataView(buf);
  const writeStr = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  dv.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  dv.setUint32(16, 16, true);
  dv.setUint16(20, 1, true);
  dv.setUint16(22, 1, true);
  dv.setUint32(24, rate, true);
  dv.setUint32(28, rate * 2, true);
  dv.setUint16(32, 2, true);
  dv.setUint16(34, 16, true);
  writeStr(36, 'data');
  dv.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    dv.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i] * gain)) * 0x7fff, true);
  }
  return buf;
}

/** The sentence as the worker accepts it (letters, digits, spaces and plain punctuation). */
export function passageRef(sentence: string): string {
  return sentence.replace(/\s+/g, ' ').replace(/[^A-Za-z0-9 '.,!?;:"\-]/g, '').trim();
}

const refWordsOf = (sentence: string) => (sentence.toLowerCase().match(/[a-z]+/g) || []) as string[];

/**
 * Starts a read aloud of `sentences` (riftSeal.sealSentences). Opens one mic stream for the whole passage.
 * Call from the student's tap on "Read it aloud" (the browser wants a tap before the mic opens). Then call
 * next() each time the student taps Next. Wait for onDone before showing a score.
 */
export function startSealRead(sentences: string[], cb: SealReaderCallbacks, opts: SealReadOptions = {}): SealReader {
  const c = SEAL_READING_CONFIG;
  const refs = sentences.map(refWordsOf);
  let done = false;
  let listening = false;
  let stream: MediaStream | null = null;
  let ctx: AudioContext | null = null;
  let proc: ScriptProcessorNode | null = null;
  let source: MediaStreamAudioSourceNode | null = null;
  let gainNode: GainNode | null = null;
  let rate = 16000;
  let chunkMs = 64;
  let si = 0;
  let segChunks: Float32Array[] = [];
  let segFirst = -1;
  let segLast = -1;
  let settleLeft = 0;
  // S-463 (phrase reads only): the loudness of each frame kept while the room noise is learned, and the borrowed mic's release.
  let settleRms: number[] = [];
  let releaseMic: (() => void) | null = null;
  const floor = new NoiseFloor();
  // S-510: a sentence whose Next was tapped while the voice was still going. It gets a little more sound before it is sent.
  let ending: { idx: number; chunks: Float32Array[]; first: number; last: number; voiceMs: number; need: number; isLast: boolean } | null = null;
  const reads: Array<SealSentenceRead | null> = refs.map(() => null);
  let queue: Promise<void> = Promise.resolve();

  const stopAudio = () => {
    listening = false;
    try {
      if (proc) {
        proc.onaudioprocess = null;
        proc.disconnect();
      }
      if (source) source.disconnect();
      if (gainNode) gainNode.disconnect();
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (ctx) ctx.close().catch(() => {});
      if (releaseMic) releaseMic();
    } catch {
      // ignore
    }
    releaseMic = null;
    settleRms = [];
    stream = null;
    ctx = null;
    proc = null;
    source = null;
    gainNode = null;
    segChunks = [];
  };

  const finish = (result: SealReadResult) => {
    if (done) return;
    done = true;
    stopAudio();
    cb.onDone(result);
  };
  const fail = (why: SealReadFailure) => finish({ ok: false, why });

  const checkOnce = async (sentence: string, wav: ArrayBuffer): Promise<PassageWord[] | SealReadFailure> => {
    const base = speech.getSpeechApiBase();
    const isDirectWorker = base.startsWith('http');
    let res: Response;
    try {
      res = await fetch(`${base}/passage?ref=${encodeURIComponent(passageRef(sentence))}`, {
        method: 'POST',
        headers: {
          'Content-Type': isDirectWorker ? 'audio/wav; codecs=audio/pcm; samplerate=16000' : 'application/octet-stream',
        },
        body: wav,
        cache: 'no-store',
        signal: AbortSignal.timeout(c.checkTimeoutMs),
      });
    } catch {
      return 'offline';
    }
    if (res.status === 429) return 'busy';
    if (!res.ok) return 'checker';
    try {
      const j = await res.json();
      if (!j || j.ok !== true || !Array.isArray(j.words)) return 'checker';
      return j.words as PassageWord[];
    } catch {
      return 'checker';
    }
  };

  // Sentence checks run one after another (the free checker plan allows one at a time).
  const sendSentence = (idx: number, wav: ArrayBuffer, voiceMs: number) => {
    queue = queue.then(async () => {
      if (done) return;
      let got = await checkOnce(sentences[idx], wav);
      // One more try after a dropped connection or a checker error. A busy checker (429) is not asked again.
      if (!done && (got === 'offline' || got === 'checker')) got = await checkOnce(sentences[idx], wav);
      if (done) return;
      if (typeof got === 'string') {
        fail(got);
        return;
      }
      reads[idx] = { marks: markSentence(refs[idx], got), voiceMs };
    });
  };

  // S-463 (phrase reads only): the room noise is learned. Any voice in the frames kept so far marks where the reading began.
  const closeSettle = () => {
    settleLeft = 0;
    const line = floor.voiceThreshold();
    for (let i = 0; i < settleRms.length; i++) {
      if (settleRms[i] >= line) {
        if (segFirst < 0) segFirst = i;
        segLast = i;
      }
    }
    settleRms = [];
  };

  // S-463 (phrase reads only): one mic frame from the Forge's mic. Nothing is thrown away before the first voice is found.
  const phraseFrame = (copy: Float32Array, rms: number) => {
    if (done || !listening) return;
    if (endingFrame(copy, rms)) return;
    cb.onLevel?.(rms);
    if (settleLeft > 0) {
      floor.update(rms);
      segChunks.push(copy);
      settleRms.push(rms);
      settleLeft--;
      if (settleLeft === 0) closeSettle();
      return;
    }
    const leadChunks = Math.ceil(c.leadMs / chunkMs);
    if (segFirst < 0) {
      while (segChunks.length > leadChunks) segChunks.shift();
    } else if (segChunks.length - Math.max(0, segFirst - leadChunks) > Math.ceil((c.clipMaxMs + c.tailMs) / chunkMs)) {
      return;
    }
    segChunks.push(copy);
    if (rms >= floor.voiceThreshold()) {
      if (segFirst < 0) segFirst = segChunks.length - 1;
      segLast = segChunks.length - 1;
    } else {
      floor.update(rms);
    }
  };

  const sendRange = (idx: number, chunks: Float32Array[], first: number, last: number, voiceMs?: number) => {
    const lead = Math.ceil(c.leadMs / chunkMs);
    const tail = Math.ceil(c.tailMs / chunkMs);
    const maxChunks = Math.max(1, Math.floor(c.clipMaxMs / chunkMs));
    const a = Math.max(0, first - lead);
    const b = Math.min(chunks.length, last + 1 + tail, a + maxChunks);
    const ms = voiceMs ?? Math.round((Math.min(last, b - 1) - first + 1) * chunkMs);
    sendSentence(idx, encodeSealWav(to16k(chunks.slice(a, b), rate), 16000), ms);
  };

  // S-510: sends the sentence that was waiting for its last sound. Safe to call more than once.
  const closeEnding = () => {
    const e = ending;
    if (!e || done) return;
    ending = null;
    sendRange(e.idx, e.chunks, e.first, e.last, e.voiceMs);
    if (e.isLast) finishRead();
  };

  // S-510: one more mic frame for the sentence that is ending. The next sentence gets the same frame. True: the last sentence is
  // ending, so nobody else needs the frame.
  const endingFrame = (copy: Float32Array, rms: number): boolean => {
    const e = ending;
    if (!e) return false;
    e.chunks.push(copy);
    if (rms >= floor.voiceThreshold()) e.last = e.chunks.length - 1;
    e.need--;
    if (e.need <= 0) closeEnding();
    return e.isLast;
  };

  const endSentence = () => {
    if (done || !listening || si >= refs.length) return;
    closeEnding();
    if (settleLeft > 0) closeSettle();
    const idx = si;
    const isLast = idx === refs.length - 1;
    if (segFirst >= 0) {
      // S-510: many readers tap Next while they say the last word. The reading time still stops at the tap.
      // A recording already at its longest gets no more.
      const full = segChunks.length - segFirst >= Math.floor(c.clipMaxMs / chunkMs);
      const need = full ? 0 : Math.ceil(c.nextTailMs / chunkMs) - (segChunks.length - 1 - segLast);
      if (need > 0) {
        const voiceMs = Math.round((segLast - segFirst + 1) * chunkMs);
        ending = { idx, chunks: segChunks, first: segFirst, last: segLast, voiceMs, need, isLast };
      } else {
        sendRange(idx, segChunks, segFirst, segLast);
      }
    } else {
      reads[idx] = { marks: unreadSentence(refs[idx]), voiceMs: 0 };
    }
    segChunks = [];
    segFirst = -1;
    segLast = -1;
    si++;
    if (!isLast) {
      cb.onSentence?.(si);
      return;
    }
    cb.onChecking?.();
    if (ending) window.setTimeout(closeEnding, 1500); // a mic that went silent must not hold the read
    else finishRead();
  };

  // Last sentence sent: release the mic, then wait for the checks.
  const finishRead = () => {
    stopAudio();
    queue.then(() => {
      if (done) return;
      const all = reads.map((r, i) => r || { marks: unreadSentence(refs[i]), voiceMs: 0 });
      const totals = sealReadTotals(all);
      if (totals.ms <= 0) {
        fail('quiet');
        return;
      }
      finish({ ok: true, sentences: all.map((r) => r.marks), ...totals });
    });
  };

  const reader: SealReader = {
    next: endSentence,
    stop: () => fail('stopped'),
  };

  if (speech.isTapOnly()) {
    Promise.resolve().then(() => fail('tap-only'));
    return reader;
  }
  const AC: any = typeof window !== 'undefined' ? (window as any).AudioContext || (window as any).webkitAudioContext : null;
  if (!AC || typeof navigator === 'undefined' || typeof navigator.mediaDevices?.getUserMedia !== 'function') {
    Promise.resolve().then(() => fail('no-mic'));
    return reader;
  }

  if (opts.phrase) {
    // S-463: a phrase read borrows the Forge's mic. The mic is not closed and opened again, and listening starts at once.
    speech.stop();
    speech
      .lendMic(phraseFrame)
      .then((mic) => {
        if (done) {
          mic.release();
          return;
        }
        releaseMic = mic.release;
        rate = mic.sampleRate;
        chunkMs = (1024 / rate) * 1000;
        settleLeft = Math.ceil(c.settleMs / chunkMs);
        for (const lead of mic.lead) {
          let sumSq = 0;
          for (let i = 0; i < lead.length; i++) sumSq += lead[i] * lead[i];
          segChunks.push(lead);
          settleRms.push(Math.sqrt(sumSq / Math.max(1, lead.length)));
        }
        listening = true;
        cb.onSentence?.(0);
      })
      .catch((err) => {
        if (speech.isTapOnly()) fail('tap-only');
        else fail(err && err.name === 'MicOpenTimeout' ? 'no-mic' : 'mic-blocked');
      });
    return reader;
  }

  // The Forge's warm mic is let go first, so only one mic stream is open at a time.
  speech.stop();
  speech.releaseMicStream();

  // S-342: an unanswered permission bubble must not leave "Opening microphone..." up. After 10 seconds
  // the read ends as "no-mic" and the tap path shows. A mic that arrives late is stopped below (done is true).
  // S-463: only a mic that never opened ends the read. Before this the check also fired when the mic had opened, the read was
  // over and the checker's answer came after the 10 second mark: a good read ended as "no-mic".
  let micOpened = false;
  window.setTimeout(() => {
    if (!done && !micOpened) fail('no-mic');
  }, 10000);

  navigator.mediaDevices
    .getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false } })
    .then((s) => {
      if (done || speech.isTapOnly()) {
        s.getTracks().forEach((t) => t.stop());
        if (!done) fail('tap-only');
        return;
      }
      stream = s;
      micOpened = true;
      ctx = new AC() as AudioContext;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      rate = ctx.sampleRate;
      const size = 1024;
      chunkMs = (size / rate) * 1000;
      source = ctx.createMediaStreamSource(s);
      proc = ctx.createScriptProcessor(size, 1, 1);
      gainNode = ctx.createGain();
      gainNode.gain.value = 0;
      settleLeft = Math.ceil(c.settleMs / chunkMs);
      proc.onaudioprocess = (ev) => {
        if (done) return;
        const copy = new Float32Array(ev.inputBuffer.getChannelData(0));
        let sumSq = 0;
        for (let i = 0; i < copy.length; i++) sumSq += copy[i] * copy[i];
        const rms = Math.sqrt(sumSq / copy.length);
        if (endingFrame(copy, rms)) return;
        cb.onLevel?.(rms);
        if (settleLeft > 0) {
          // Before the first sentence: learn the room's noise (a TV, a fan, a classroom).
          floor.update(rms);
          settleLeft--;
          if (settleLeft === 0) {
            listening = true;
            cb.onSentence?.(0);
          }
          return;
        }
        if (!listening) return;
        const leadChunks = Math.ceil(c.leadMs / chunkMs);
        if (segFirst < 0) {
          // Waiting for the first voice: keep only the lead-in, so a long wait uses no memory.
          while (segChunks.length > leadChunks) segChunks.shift();
        } else if (segChunks.length - Math.max(0, segFirst - leadChunks) > Math.ceil((c.clipMaxMs + c.tailMs) / chunkMs)) {
          return; // past the longest clip the checker takes: stop keeping audio
        }
        segChunks.push(copy);
        if (rms >= floor.voiceThreshold()) {
          if (segFirst < 0) segFirst = segChunks.length - 1;
          segLast = segChunks.length - 1;
        } else {
          floor.update(rms);
        }
      };
      source.connect(proc);
      proc.connect(gainNode);
      gainNode.connect(ctx.destination);
    })
    .catch(() => fail('mic-blocked'));

  return reader;
}

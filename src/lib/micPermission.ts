// S-600 (Claude, Dec 31, 2026): may this student use the microphone? Copy this file exactly into src/lib/micPermission.ts.
//
// The rule (Mr. Scott, Dec 31): the mic is OFF until the teacher's Sheet says yes for this student's code. The teacher ticks
// "Mic on" beside the code on the Roster tab after a parent signs. The answer is remembered on this device by code, so it
// holds when the device is offline, and a code entered on another computer brings its own answer.
//  - The Sheet wins every time it answers. A teacher can also allow the mic on one computer (Settings, Teacher Mode), for a
//    computer that cannot reach the Sheet or has no student code.
//  - "Tap only mode" in Teacher settings still turns the mic off for everyone on the device, whatever the Sheet says.
//  - Only the student code is sent, and the names of the voice fits saved on this computer for it (S-603). The answer is "on" or
//    "off" for the mic, and for each of those fits whether the teacher turned it off or approved it.
import { getStudentCode, loadReportStore, sendAddressFor } from './teacherReport';
import { allFits, setFitStates } from './voiceFits'; // S-603

const STORE_KEY = 'rift_runners_mic_v1';
/** The entry for a device with no student code. */
const NO_CODE = 'none';
const MAX_CODES = 40;
const ASK_AGAIN_MS = 10 * 60_000;
const RETRY_MS = 30_000;
const WAIT_MS = 15_000;

export interface MicAnswer {
  on: boolean;
  /** Who said so last: the teacher's Sheet, or a teacher on this computer. */
  by: 'sheet' | 'teacher';
  at: number;
}

function loadAnswers(): Record<string, MicAnswer> {
  const out: Record<string, MicAnswer> = {};
  try {
    const p = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    if (!p || typeof p !== 'object' || Array.isArray(p)) return out;
    for (const [k, v] of Object.entries(p as Record<string, any>)) {
      if (v && typeof v === 'object' && typeof v.on === 'boolean') {
        out[k] = { on: v.on, by: v.by === 'teacher' ? 'teacher' : 'sheet', at: Number.isFinite(v.at) ? v.at : 0 };
      }
    }
  } catch {
    // unreadable: every code starts at off again
  }
  return out;
}

function saveAnswer(key: string, answer: MicAnswer): void {
  const all = loadAnswers();
  all[key] = answer;
  const newest = Object.entries(all).sort((a, b) => b[1].at - a[1].at).slice(0, MAX_CODES);
  held = { key, answer }; // kept even when the device cannot save
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(Object.fromEntries(newest)));
  } catch {
    // storage full or blocked: the answer holds until the page closes
  }
}

let held: { key: string; answer: MicAnswer } | null = null;
let allowed: boolean | null = null;
const listeners = new Set<() => void>();

const keyNow = (): string => getStudentCode() || NO_CODE;

/** The last answer for the code on this device, or null when nobody has said yet (which means off). */
export function micAnswer(): MicAnswer | null {
  const key = keyNow();
  return loadAnswers()[key] || (held && held.key === key ? held.answer : null);
}

/** May the student on this device use the mic? Cheap: it is read on every draw. */
export function micAllowed(): boolean {
  if (allowed === null) allowed = micAnswer()?.on === true;
  return allowed;
}

/** For React's useSyncExternalStore. */
export function onMicChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function tellAll(): void {
  allowed = null;
  listeners.forEach((fn) => fn());
}

/** A teacher allows or stops the mic on this computer for the code in it. The Sheet's next answer replaces it. */
export function setMicHere(on: boolean): void {
  saveAnswer(keyNow(), { on, by: 'teacher', at: Date.now() });
  tellAll();
}

interface Ask {
  key: string;
  at: number;
  answered: boolean;
}
let tried: Ask | null = null;

/**
 * Asks the Sheet about the code on this device. Call it when the title screen shows, when the device comes back online and
 * after a code is saved or removed. It asks again after 10 minutes, or after 30 seconds when there was no answer; now = true
 * asks at once. Returns true when the Sheet answered.
 */
export async function checkMic(now = false, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  tellAll(); // the code may have changed
  const code = getStudentCode();
  if (!code) return false;
  if (!now && tried && tried.key === code && Date.now() - tried.at < (tried.answered ? ASK_AGAIN_MS : RETRY_MS)) return false;
  const address = sendAddressFor(loadReportStore(), code);
  if (!address) return false;
  const mine: Ask = { key: code, at: Date.now(), answered: false };
  tried = mine;
  try {
    const fits = allFits().map((f) => f.key).join(',');
    const res = await fetchImpl(`${address}?mic=${encodeURIComponent(code)}${fits ? `&fits=${encodeURIComponent(fits)}` : ''}`, {
      redirect: 'follow',
      cache: 'no-store',
      signal: AbortSignal.timeout(WAIT_MS),
    });
    const reply = JSON.parse(await res.text());
    // A Sheet with the older script answers without "mic": that is no answer, and nothing changes.
    if (!reply || reply.ok !== true || reply.code !== code || (reply.mic !== 'on' && reply.mic !== 'off')) return false;
    mine.answered = true;
    saveAnswer(code, { on: reply.mic === 'on', by: 'sheet', at: Date.now() });
    if (reply.fits && typeof reply.fits === 'object') setFitStates(code, reply.fits); // S-603
    tellAll();
    return true;
  } catch {
    return false; // offline, blocked or slow: the last answer stays
  }
}

let started = false;
/** Call once when the game loads. */
export function startMicCheck(): void {
  if (started || typeof window === 'undefined') return;
  started = true;
  window.addEventListener('online', () => void checkMic());
}

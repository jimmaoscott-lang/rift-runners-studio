// S-605 (Claude, Jan 1, 2027): can this computer save? Copy this file exactly into src/lib/saveCheck.ts.
// The game keeps progress, the student code and the waiting reports in the browser. When the browser blocks that, or is full,
// the game still plays, so the student must be told. One warning at the start, or the first time a save fails.
// It cannot tell that a Chromebook erases everything at sign-out: saving works there until the student signs out.

const TEST_KEY = 'rift_runners_save_test';

let broken = false;
const listeners = new Set<() => void>();

function mark(): void {
  if (broken) return;
  broken = true;
  listeners.forEach((fn) => fn());
}

/** Writes, reads and removes one small entry. Call once when the game loads. */
export function checkSaving(): void {
  try {
    const v = String(Date.now());
    localStorage.setItem(TEST_KEY, v);
    const back = localStorage.getItem(TEST_KEY);
    localStorage.removeItem(TEST_KEY);
    if (back !== v) mark();
  } catch {
    mark();
  }
}

/** A real save of the game failed (storage full or blocked). */
export function noteSaveFailed(): void {
  mark();
}

export function savingIsBroken(): boolean {
  return broken;
}

/** For React's useSyncExternalStore. */
export function onSavingChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

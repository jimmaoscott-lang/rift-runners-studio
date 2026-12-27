// S-473 (Claude, Dec 26, 2026; Mr. Scott's decision): "Start fresh on this device", Builder Mode only.
// Erases everything this game has saved in this browser, so the next screen is what a brand new student sees.
// Every save key of the game starts with KEY_START. Anything another page saved is left alone. A web page cannot clear
// the browser's own history. Never call this from a student screen.

const KEY_START = 'rift_runners_';

/** Exact screen text. */
export const FRESH_TEXT = {
  title: 'Start fresh on this device',
  line: 'Erases everything the game saved in this browser, then opens the title screen the way a new student sees it.',
  button: 'Start fresh',
  ask: 'Erase progress, settings, the student code, shop items, voice fits, Rift Scan, Seal reads and Lab runs on this device? You cannot undo this.',
  yes: 'Erase and start fresh',
  no: 'Keep everything',
} as const;

/** One more line in the confirm box when records have not reached the teacher's Sheet. Empty when none are waiting. */
export function unsentLine(waiting: number): string {
  if (waiting <= 0) return '';
  return waiting === 1
    ? '1 record has not been sent to the Sheet. It will be lost.'
    : `${waiting} records have not been sent to the Sheet. They will be lost.`;
}

/** The game's save keys in this browser now. */
export function gameSaveKeys(store: Storage = window.localStorage): string[] {
  const out: string[] = [];
  for (let i = 0; i < store.length; i++) {
    const k = store.key(i);
    if (k && k.startsWith(KEY_START)) out.push(k);
  }
  return out;
}

/** Erases the game's saves. Returns how many keys were erased. */
export function eraseGameSaves(store: Storage = window.localStorage): number {
  const keys = gameSaveKeys(store);
  keys.forEach((k) => store.removeItem(k));
  return keys.length;
}

/** Erases the saves, blocks any late save from this page, then loads the game again. */
export function startFresh(): void {
  try {
    // A record still being sent could save itself again before the page reloads.
    Storage.prototype.setItem = () => {};
    eraseGameSaves();
  } catch {
    // storage blocked: nothing was saved
  }
  window.location.reload();
}

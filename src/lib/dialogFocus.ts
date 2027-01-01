// S-606 (Claude, Jan 1, 2027): keyboard focus for every window of the game. Copy this file exactly into src/lib/dialogFocus.ts.
// When a window opens (role dialog or alertdialog with aria-modal), focus moves into it, Tab and Shift+Tab stay inside it, and
// closing it puts focus back where it was. The windows themselves need no change, and nothing here changes how they look.

const WINDOW = '[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"]';
const STOPS = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface Open {
  box: HTMLElement;
  /** What had focus before the window opened. */
  from: HTMLElement | null;
}

const open: Open[] = [];
let lastOutside: HTMLElement | null = null;

const shown = (el: HTMLElement): boolean => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
const stopsIn = (box: HTMLElement): HTMLElement[] => Array.from(box.querySelectorAll<HTMLElement>(STOPS)).filter(shown);

function focusBox(box: HTMLElement): void {
  if (box.contains(document.activeElement)) return; // the window chose its own first stop
  if (!box.hasAttribute('tabindex')) box.setAttribute('tabindex', '-1');
  box.style.outline = 'none'; // the window is not a button: no ring around all of it
  box.focus({ preventScroll: true });
}

function look(): void {
  const now = Array.from(document.querySelectorAll<HTMLElement>(WINDOW));
  let back: HTMLElement | null = null;
  for (let i = open.length - 1; i >= 0; i--) {
    if (!now.includes(open[i].box)) back = open.splice(i, 1)[0].from;
  }
  for (const box of now) {
    if (open.some((o) => o.box === box)) continue;
    const active = document.activeElement as HTMLElement | null;
    open.push({ box, from: active && active !== document.body && !box.contains(active) ? active : lastOutside });
    focusBox(box);
    back = null;
  }
  if (!back) return;
  const top = open[open.length - 1]?.box;
  if (back.isConnected && shown(back) && (!top || top.contains(back))) back.focus({ preventScroll: true });
  else if (top) focusBox(top);
}

function onKey(ev: KeyboardEvent): void {
  if (ev.key !== 'Tab') return;
  const top = open[open.length - 1]?.box;
  if (!top || !top.isConnected) return;
  const stops = stopsIn(top);
  const active = document.activeElement as HTMLElement | null;
  if (!stops.length) {
    ev.preventDefault();
    return;
  }
  const inside = Boolean(active && top.contains(active));
  if (ev.shiftKey ? !inside || active === stops[0] || active === top : !inside || active === stops[stops.length - 1]) {
    ev.preventDefault();
    (ev.shiftKey ? stops[stops.length - 1] : stops[0]).focus();
  }
}

let started = false;
/** Call once when the game loads. */
export function startDialogFocus(): void {
  if (started || typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
  started = true;
  document.addEventListener('focusin', (ev) => {
    const el = ev.target as HTMLElement | null;
    if (el && !open.some((o) => o.box.contains(el))) lastOutside = el;
  });
  document.addEventListener('keydown', onKey, true);
  new MutationObserver((list) => {
    if (list.some((m) => m.addedNodes.length || m.removedNodes.length)) look();
  }).observe(document.body, { childList: true, subtree: true });
  look();
}

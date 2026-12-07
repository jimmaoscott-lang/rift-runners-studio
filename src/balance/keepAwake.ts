// Keeps a long Lab run alive (Lab only, S-113).
// startKeepAwake() holds a Web Lock (Chrome does not freeze or discard a tab that holds one)
// and asks for a screen wake lock (the screen does not dim). Call release() when the run ends,
// stops or fails. Both are optional browser features: when one is missing or refused,
// everything carries on silently. Nothing here touches any Lab number.

export interface KeepAwakeHandle {
  release: () => void;
}

interface WakeSentinelLike {
  released?: boolean;
  release: () => Promise<void>;
}

interface NavigatorLike {
  locks?: {
    request: (
      name: string,
      options: { mode: 'shared' },
      callback: () => Promise<void>
    ) => Promise<unknown>;
  };
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeSentinelLike>;
  };
}

export const KEEP_AWAKE_LOCK_NAME = 'rift-lab-run';

export function startKeepAwake(): KeepAwakeHandle {
  let released = false;
  let asking = false;
  let endWebLock: (() => void) | null = null;
  let sentinel: WakeSentinelLike | null = null;
  const nav: NavigatorLike =
    typeof navigator === 'undefined' ? {} : (navigator as unknown as NavigatorLike);

  // 1. Web Lock. The lock is held until the promise below is resolved. Shared mode,
  //    so two Lab tabs never wait for each other.
  try {
    if (nav.locks && typeof nav.locks.request === 'function') {
      const held = new Promise<void>((resolve) => {
        endWebLock = resolve;
      });
      nav.locks.request(KEEP_AWAKE_LOCK_NAME, { mode: 'shared' }, () => held).catch(() => {
        // Refused: carry on without it.
      });
    }
  } catch {
    // Not supported: carry on.
  }

  // 2. Screen wake lock. The browser drops it when the tab is hidden, so ask again
  //    whenever the tab becomes visible while the run is still going.
  const askForWakeLock = async (): Promise<void> => {
    if (released || asking) return;
    if (sentinel && !sentinel.released) return;
    if (!nav.wakeLock || typeof nav.wakeLock.request !== 'function') return;
    asking = true;
    try {
      const next = await nav.wakeLock.request('screen');
      if (released) {
        next.release().catch(() => {});
      } else {
        sentinel = next;
      }
    } catch {
      // Refused (battery saver, hidden tab, no permission): carry on.
    } finally {
      asking = false;
    }
  };

  const onVisibilityChange = (): void => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      void askForWakeLock();
    }
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibilityChange);
  }
  void askForWakeLock();

  return {
    release: () => {
      if (released) return;
      released = true;
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
      if (endWebLock) endWebLock();
      const current = sentinel;
      sentinel = null;
      if (current && !current.released) {
        try {
          current.release().catch(() => {});
        } catch {
          // Already released.
        }
      }
    },
  };
}

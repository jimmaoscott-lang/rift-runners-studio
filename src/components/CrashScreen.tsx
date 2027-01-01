// S-604 (Claude, Jan 1, 2027): what shows when the game breaks, in place of a blank page. Copy this file exactly into
// src/components/CrashScreen.tsx. It uses nothing from the game but sound and speech, which it only turns off.
import React from 'react';
import { sound } from '../lib/audio';
import { speech } from '../lib/speech';

const COUNT_KEY = 'rift_runners_crashes';
const SOON_MS = 3 * 60_000;

/** True when the game also broke a moment ago: reloading did not help. */
function brokeAgain(): boolean {
  try {
    const last = Number(sessionStorage.getItem(COUNT_KEY)) || 0;
    sessionStorage.setItem(COUNT_KEY, String(Date.now()));
    return Date.now() - last < SOON_MS;
  } catch {
    return false;
  }
}

/** Spanish shows when the student has Spanish captions on. Read straight from the save, because the game itself is down. */
function wantsSpanish(): boolean {
  try {
    return JSON.parse(localStorage.getItem('rift_runners_gemini_w1l1_v1') || '{}')?.settings?.spanishCaptions === true;
  } catch {
    return false;
  }
}

interface State {
  message: string | null;
  again: boolean;
}

export class CrashScreen extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { message: null, again: false };

  static getDerivedStateFromError(err: unknown): Partial<State> {
    return { message: String((err as Error)?.message || err || 'unknown').slice(0, 120) };
  }

  componentDidCatch(err: unknown): void {
    console.error('The game stopped', err);
    this.setState({ again: brokeAgain() });
    try {
      sound.stopSpeaking();
      sound.setMusic(null);
      speech.stop();
      speech.releaseMicStream();
    } catch {
      // the sound part may be what broke
    }
  }

  render(): React.ReactNode {
    if (this.state.message === null) return this.props.children;
    const es = wantsSpanish();
    return (
      <div className="fixed inset-0 z-[200] flex items-center justify-center overflow-y-auto bg-[#0b0e18] p-4 text-slate-100">
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="crash-title"
          data-testid="crash-screen"
          className="w-full max-w-lg space-y-4 rounded-2xl border-2 border-amber-400/60 bg-[#0e1526] p-6 font-reading"
        >
          <h1 id="crash-title" className="text-2xl font-bold text-white">
            The game stopped.
          </h1>
          {es && <p className="text-lg text-cyan-200">El juego se detuvo.</p>}
          <p className="text-lg leading-relaxed">
            {this.state.again
              ? 'It stopped again. Tell your teacher, and show this screen.'
              : 'You did nothing wrong. Press the button to open it again. The levels you have won are still here.'}
          </p>
          {es && (
            <p className="text-base leading-relaxed text-cyan-200">
              {this.state.again
                ? 'Se detuvo otra vez. Avisa a tu maestro o maestra y muéstrale esta pantalla.'
                : 'No hiciste nada malo. Presiona el botón para abrirlo de nuevo. Los niveles que ganaste siguen aquí.'}
            </p>
          )}
          <button
            type="button"
            autoFocus
            onClick={() => window.location.reload()}
            className="min-h-[52px] w-full cursor-pointer rounded-xl bg-cyan-400 px-5 py-3 text-lg font-bold text-slate-950 hover:bg-cyan-300"
          >
            Open the game again{es ? ' (Abrir de nuevo)' : ''}
          </button>
          <p className="break-words text-xs text-slate-400">For the teacher: {this.state.message}</p>
        </div>
      </div>
    );
  }
}

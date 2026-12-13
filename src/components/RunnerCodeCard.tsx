import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Volume2 } from 'lucide-react';
import { sound } from '../lib/audio';
import { setStudentCode, skipCodeQuestion } from '../lib/teacherReport';

interface RunnerCodeCardProps {
  spanishCaptions: boolean;
  onDone: () => void;
}

const CODE_ASK_EN = 'Type the code your teacher gave you.';
const CODE_ASK_ES = 'Escribe el código que te dio tu maestro.';
const CODE_WRONG_EN =
  'That code does not match. Check each letter and number, then try again.';
const CODE_WRONG_ES =
  'Ese código no coincide. Revisa cada letra y número, y vuelve a intentarlo.';

export const RunnerCodeCard: React.FC<RunnerCodeCardProps> = ({
  spanishCaptions,
  onDone,
}) => {
  const [text, setText] = useState('');
  const [error, setError] = useState(false);
  const [savedCode, setSavedCode] = useState<string | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const handleSave = (ev?: React.FormEvent) => {
    if (ev) ev.preventDefault();
    if (savedCode) return;
    const saved = setStudentCode(text);
    if (saved) {
      sound.stopSpeaking();
      sound.sfx('select');
      setError(false);
      setSavedCode(saved);
      closeTimerRef.current = window.setTimeout(() => {
        closeTimerRef.current = null;
        onDone();
      }, 2000);
    } else {
      sound.sfx('tap');
      setError(true);
      void sound.speakUI('report.codeWrong', CODE_WRONG_EN);
    }
  };

  const handleSkip = () => {
    if (savedCode) return;
    sound.stopSpeaking();
    sound.sfx('tap');
    skipCodeQuestion();
    onDone();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="runner-code-title"
        className="w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-2xl border-2 border-cyan-400/55 bg-[#0e1526] p-6 sm:p-7 text-slate-100 shadow-2xl font-reading"
      >
        <h2
          id="runner-code-title"
          className="text-2xl sm:text-[1.75rem] font-extrabold leading-tight text-white"
        >
          Runner code
        </h2>

        <div className="mt-4 flex items-start justify-between gap-3 rounded-xl border border-slate-700/80 bg-[#131c33] p-4">
          <div className="min-w-0 space-y-1.5">
            <p className="text-lg sm:text-xl font-bold leading-snug text-white">
              {CODE_ASK_EN}
            </p>
            {spanishCaptions && (
              <p className="text-base sm:text-lg font-medium leading-snug text-cyan-200">
                {CODE_ASK_ES}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              void sound.speakUI('report.codeAsk', CODE_ASK_EN);
            }}
            aria-label="Read aloud"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-cyan-400/65 bg-[#18223d] text-cyan-200 transition-colors hover:border-cyan-300 hover:bg-cyan-500/20 hover:text-white cursor-pointer"
          >
            <Volume2 className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div>
            <input
              type="text"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (error) setError(false);
              }}
              disabled={savedCode !== null}
              autoComplete="off"
              spellCheck={false}
              autoCapitalize="characters"
              maxLength={9}
              placeholder="Code"
              aria-label="Runner code"
              autoFocus
              className="w-full rounded-xl border-2 border-slate-600 bg-[#0b1122] px-4 py-3.5 text-center font-reading text-2xl sm:text-3xl font-extrabold uppercase tracking-[0.18em] text-white placeholder:normal-case placeholder:tracking-normal placeholder:font-semibold placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none disabled:opacity-60"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start justify-between gap-3 rounded-xl border border-rose-400/60 bg-rose-950/40 p-3.5"
            >
              <div className="min-w-0 space-y-1">
                <p className="text-sm sm:text-base font-bold leading-snug text-rose-100">
                  {CODE_WRONG_EN}
                </p>
                {spanishCaptions && (
                  <p className="text-sm font-medium leading-snug text-rose-200">
                    {CODE_WRONG_ES}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  void sound.speakUI('report.codeWrong', CODE_WRONG_EN);
                }}
                aria-label="Read message aloud"
                className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg border border-rose-400/60 bg-rose-950/60 text-rose-100 transition-colors hover:border-rose-300 hover:text-white cursor-pointer"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>
          )}

          {savedCode && (
            <div
              role="status"
              className="flex items-center justify-center gap-2.5 rounded-xl border border-emerald-400/60 bg-emerald-950/40 px-4 py-3.5 text-emerald-200"
            >
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />
              <span className="text-lg font-extrabold tracking-wide">
                Code saved: {savedCode}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            <button
              type="submit"
              disabled={savedCode !== null}
              className="flex min-h-[64px] flex-col items-center justify-center rounded-xl bg-emerald-400 px-5 py-3 text-center text-slate-950 transition-colors hover:bg-emerald-300 disabled:opacity-60 cursor-pointer"
            >
              <span className="text-lg font-extrabold leading-tight">
                Save code
              </span>
              {spanishCaptions && (
                <span className="mt-1 text-sm font-semibold leading-tight text-slate-900">
                  Guardar código
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleSkip}
              disabled={savedCode !== null}
              className="flex min-h-[64px] flex-col items-center justify-center rounded-xl border-2 border-slate-600 bg-[#18223d] px-5 py-3 text-center text-white transition-colors hover:border-cyan-400 hover:bg-[#1e2b4d] disabled:opacity-60 cursor-pointer"
            >
              <span className="text-lg font-extrabold leading-tight">
                I don&apos;t have a code
              </span>
              {spanishCaptions && (
                <span className="mt-1 text-sm font-medium leading-tight text-slate-200">
                  No tengo código
                </span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

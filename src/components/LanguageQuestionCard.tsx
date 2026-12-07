import React, { useEffect } from 'react';
import { Volume2, X } from 'lucide-react';
import { sound } from '../lib/audio';
import { LANGUAGE_QUESTION_TEXT } from '../lib/languageQuestion';

interface LanguageQuestionCardProps {
  onAnswer: (wantsSpanish: boolean | null) => void;
}

export const LanguageQuestionCard: React.FC<LanguageQuestionCardProps> = ({
  onAnswer,
}) => {
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        sound.stopSpeaking();
        sound.sfx('tap');
        onAnswer(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onAnswer]);

  const handleClose = () => {
    sound.stopSpeaking();
    sound.sfx('tap');
    onAnswer(null);
  };

  const handleYes = () => {
    sound.stopSpeaking();
    sound.sfx('select');
    onAnswer(true);
  };

  const handleNo = () => {
    sound.stopSpeaking();
    sound.sfx('tap');
    onAnswer(false);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="language-question-en"
        className="w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-2xl border-2 border-cyan-400/55 bg-[#0e1526] p-6 sm:p-7 text-slate-100 shadow-2xl font-reading"
      >
        <div className="flex items-start justify-end">
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-200 transition-colors hover:border-cyan-400 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-2 space-y-4">
          {/* English question row */}
          <div className="flex items-start justify-between gap-3 rounded-xl border border-slate-700/80 bg-[#131c33] p-4">
            <h2
              id="language-question-en"
              className="text-2xl sm:text-[1.75rem] font-bold leading-snug text-white"
            >
              {LANGUAGE_QUESTION_TEXT.en}
            </h2>
            <button
              type="button"
              onClick={() => {
                sound.speakUI('lang.ask', LANGUAGE_QUESTION_TEXT.en);
              }}
              aria-label="Read question aloud in English"
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-cyan-400/65 bg-[#18223d] text-cyan-200 transition-colors hover:border-cyan-300 hover:bg-cyan-500/20 hover:text-white cursor-pointer"
            >
              <Volume2 className="h-5 w-5" />
            </button>
          </div>

          {/* Spanish question row */}
          <div className="flex items-start justify-between gap-3 rounded-xl border border-slate-700/70 bg-[#131c33]/85 p-4">
            <p className="text-lg sm:text-xl font-medium leading-snug text-cyan-200">
              {LANGUAGE_QUESTION_TEXT.es}
            </p>
            <button
              type="button"
              onClick={() => {
                sound.speakUI('lang.ask', LANGUAGE_QUESTION_TEXT.es, 'es');
              }}
              aria-label="Escuchar pregunta en español"
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-cyan-400/65 bg-[#18223d] text-cyan-200 transition-colors hover:border-cyan-300 hover:bg-cyan-500/20 hover:text-white cursor-pointer"
            >
              <Volume2 className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <button
            type="button"
            onClick={handleYes}
            className="flex min-h-[68px] flex-col items-center justify-center rounded-xl bg-emerald-400 px-5 py-3 text-center text-slate-950 transition-colors hover:bg-emerald-300 cursor-pointer"
          >
            <span className="text-lg font-extrabold leading-tight">
              {LANGUAGE_QUESTION_TEXT.yes}
            </span>
            <span className="mt-1 text-sm font-semibold leading-tight text-slate-900">
              {LANGUAGE_QUESTION_TEXT.yesEs}
            </span>
          </button>

          <button
            type="button"
            onClick={handleNo}
            className="flex min-h-[68px] flex-col items-center justify-center rounded-xl border-2 border-slate-600 bg-[#18223d] px-5 py-3 text-center text-white transition-colors hover:border-cyan-400 hover:bg-[#1e2b4d] cursor-pointer"
          >
            <span className="text-lg font-extrabold leading-tight">
              {LANGUAGE_QUESTION_TEXT.no}
            </span>
            <span className="mt-1 text-sm font-medium leading-tight text-slate-200">
              {LANGUAGE_QUESTION_TEXT.noEs}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

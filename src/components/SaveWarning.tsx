// S-605 (Claude, Jan 1, 2027): the warning when this computer cannot save. Copy this file exactly into src/components/SaveWarning.tsx.
import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { checkSaving, onSavingChange, savingIsBroken } from '../lib/saveCheck';

/** show: only on the title screen, when no other card is open. */
export const SaveWarning: React.FC<{ show: boolean; spanishCaptions: boolean }> = ({ show, spanishCaptions }) => {
  const broken = useSyncExternalStore(onSavingChange, savingIsBroken);
  const [read, setRead] = useState(false);
  useEffect(() => {
    checkSaving();
  }, []);
  if (!broken || read || !show) return null;
  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/85 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="save-warning-title"
        data-testid="save-warning"
        className="w-full max-w-lg space-y-3 rounded-2xl border-2 border-amber-400/60 bg-[#0e1526] p-6 font-reading text-slate-100"
      >
        <h2 id="save-warning-title" className="text-2xl font-bold text-white">
          This computer cannot save your game.
        </h2>
        {spanishCaptions && <p className="text-lg text-cyan-200">Esta computadora no puede guardar tu juego.</p>}
        <p className="text-lg leading-relaxed">
          You can still play. But your levels will not be here next time, and your teacher will not see your work. Tell your teacher before you start.
        </p>
        {spanishCaptions && (
          <p className="text-base leading-relaxed text-cyan-200">
            Puedes jugar, pero tus niveles no estarán aquí la próxima vez y tu maestro o maestra no verá tu trabajo. Avísale antes de empezar.
          </p>
        )}
        <button
          type="button"
          autoFocus
          onClick={() => setRead(true)}
          className="min-h-[48px] w-full cursor-pointer rounded-xl bg-cyan-400 px-5 py-2.5 text-lg font-bold text-slate-950 hover:bg-cyan-300"
        >
          Play anyway{spanishCaptions ? ' (Jugar de todos modos)' : ''}
        </button>
        <p className="text-xs text-slate-400">For the teacher: the browser is blocking saved data for this site, or its storage is full.</p>
      </div>
    </div>
  );
};

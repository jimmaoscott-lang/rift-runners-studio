// S-473 (Claude, Dec 26, 2026): the "Start fresh on this device" box. SettingsModal shows it in Builder Mode only.
import React, { useState } from 'react';
import { sound } from '../lib/audio';
import { pendingCount } from '../lib/teacherReport';
import { FRESH_TEXT, startFresh, unsentLine } from '../lib/startFresh';

export const StartFreshPanel: React.FC = () => {
  const [asking, setAsking] = useState(false);
  const unsent = asking ? unsentLine(pendingCount()) : '';
  return (
    <div className="space-y-2.5 rounded-xl border border-amber-400/35 bg-slate-900/75 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-amber-200">{FRESH_TEXT.title}</div>
          <p className="mt-0.5 text-[11px] text-slate-300">{FRESH_TEXT.line}</p>
        </div>
        {!asking && (
          <button
            type="button"
            onClick={() => {
              sound.sfx('tap');
              setAsking(true);
            }}
            className="rounded-lg border border-amber-400/75 bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-400/25 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            {FRESH_TEXT.button}
          </button>
        )}
      </div>
      {asking && (
        <div className="space-y-2.5 rounded-lg border border-rose-400/60 bg-rose-950/35 px-3 py-2.5">
          <p className="text-xs font-semibold text-rose-100">{FRESH_TEXT.ask}</p>
          {unsent && <p className="text-xs font-extrabold text-amber-200">{unsent}</p>}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                sound.sfx('tap');
                setAsking(false);
              }}
              className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-100 hover:border-slate-400 cursor-pointer whitespace-nowrap"
            >
              {FRESH_TEXT.no}
            </button>
            <button
              type="button"
              onClick={startFresh}
              className="rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-rose-400 cursor-pointer whitespace-nowrap"
            >
              {FRESH_TEXT.yes}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

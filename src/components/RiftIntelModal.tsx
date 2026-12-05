import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Volume2, X } from 'lucide-react';
import { CREATURES, CreatureType, LevelConfig } from '../data/level1';
import {
  getCreatureIntel,
  getIntelAudioMode,
  getLevelCreatureOrder,
  getLevelWorldNumber,
} from '../data/intel';
import { drawCreaturePortrait } from '../game/CanvasBattleEngine';
import { GameSpriteBank, loadGameSprites } from '../game/sprites';
import { sound } from '../lib/audio';

interface RiftIntelModalProps {
  level: LevelConfig;
  spanishCaptions: boolean;
  readIntelAloud?: boolean;
  initialCreature?: CreatureType | null;
  closeOnBack?: boolean;
  onClose: () => void;
}

function cleanWordForSpeech(token: string): string {
  return token.replace(/^[^a-zA-Z0-9']+|[^a-zA-Z0-9']+$/g, '');
}

export const CreaturePortraitCanvas: React.FC<{
  type: CreatureType;
  size: number;
  sprites: GameSpriteBank | null;
}> = ({ type, size, sprites }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);
    drawCreaturePortrait(ctx, type, size, sprites);
    ctx.restore();
  }, [type, size, sprites]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      aria-hidden="true"
      className="block shrink-0"
    />
  );
};

const TappableCardText: React.FC<{
  text: string;
  allowWordTap: boolean;
  onTapWord: (word: string, tokenKey: string) => void;
  activeTokenKey: string | null;
  sectionId: string;
}> = ({ text, allowWordTap, onTapWord, activeTokenKey, sectionId }) => {
  if (!allowWordTap) {
    return (
      <p className="font-reading text-lg sm:text-xl leading-relaxed text-white">
        {text}
      </p>
    );
  }

  const tokens = text.split(/\s+/).filter(Boolean);
  return (
    <p className="font-reading text-lg sm:text-xl leading-relaxed text-white flex flex-wrap gap-x-1.5 gap-y-1">
      {tokens.map((token, idx) => {
        const clean = cleanWordForSpeech(token);
        const tokenKey = `${sectionId}-${idx}`;
        const isActive = activeTokenKey === tokenKey;
        if (!clean) {
          return <span key={tokenKey}>{token}</span>;
        }
        return (
          <button
            key={tokenKey}
            type="button"
            onClick={() => onTapWord(clean, tokenKey)}
            className={`inline rounded-md px-1 py-0.5 -mx-0.5 text-left transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-rose-300 ${
              isActive
                ? 'bg-rose-400/35 text-rose-50'
                : 'hover:bg-rose-400/20 hover:text-rose-100 active:bg-rose-400/35'
            }`}
          >
            {token}
          </button>
        );
      })}
    </p>
  );
};

export const RiftIntelModal: React.FC<RiftIntelModalProps> = ({
  level,
  spanishCaptions,
  readIntelAloud = false,
  initialCreature = null,
  closeOnBack = false,
  onClose,
}) => {
  const [selectedCreature, setSelectedCreature] = useState<CreatureType | null>(
    initialCreature ?? null
  );
  const [sprites, setSprites] = useState<GameSpriteBank | null>(null);
  const [activeTokenKey, setActiveTokenKey] = useState<string | null>(null);
  const [readingAll, setReadingAll] = useState(false);

  useEffect(() => {
    setSelectedCreature(initialCreature ?? null);
    setActiveTokenKey(null);
    setReadingAll(false);
  }, [initialCreature]);

  const creatureIds = useMemo(() => getLevelCreatureOrder(level), [level]);
  const worldNumber = useMemo(() => getLevelWorldNumber(level), [level]);
  const audioMode = useMemo(
    () => (readIntelAloud ? 'full' : getIntelAudioMode(worldNumber)),
    [readIntelAloud, worldNumber]
  );

  useEffect(() => {
    let alive = true;
    loadGameSprites()
      .then((bank) => {
        if (alive) setSprites(bank);
      })
      .catch(() => {
        // Fallback circle renders cleanly if sprites fail
      });
    return () => {
      alive = false;
      sound.stopSpeaking();
    };
  }, []);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        sound.stopSpeaking();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleClose = () => {
    sound.stopSpeaking();
    onClose();
  };

  const handleBack = () => {
    sound.stopSpeaking();
    sound.sfx('tap');
    setActiveTokenKey(null);
    setReadingAll(false);
    if (closeOnBack) {
      onClose();
      return;
    }
    setSelectedCreature(null);
  };

  const handleOpenCreature = (id: CreatureType) => {
    sound.stopSpeaking();
    sound.sfx('tap');
    setActiveTokenKey(null);
    setReadingAll(false);
    setSelectedCreature(id);
  };

  const selectedConfig = selectedCreature ? CREATURES[selectedCreature] : null;
  const selectedEntry = useMemo(
    () => (selectedCreature ? getCreatureIntel(selectedCreature) : null),
    [selectedCreature]
  );

  const handleTapWord = (cleanWord: string, tokenKey: string) => {
    setReadingAll(false);
    setActiveTokenKey(tokenKey);
    sound
      .speakWord(cleanWord, 'en')
      .finally(() => {
        setActiveTokenKey((cur) => (cur === tokenKey ? null : cur));
      });
  };

  const handleReadAll = () => {
    if (!selectedCreature || !selectedConfig || !selectedEntry) return;
    setActiveTokenKey(null);
    setReadingAll(true);
    const fullText = `${selectedConfig.name}. ${selectedEntry.does} ${selectedEntry.beats}`;
    sound
      .speakUI(`intel-${selectedCreature}`, fullText, 'en')
      .finally(() => {
        setReadingAll(false);
      });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Rift Intel"
        className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-2xl border-2 border-rose-400/75 bg-[#151030] p-5 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {selectedCreature === null ? (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-rose-300">
                  RIFT INTEL
                </div>
                <h2 className="mt-0.5 font-display text-xl font-extrabold text-white">
                  Creatures in This Level
                </h2>
                <p className="mt-1 text-xs text-slate-300">
                  Tap a creature to read its card.
                </p>
                {spanishCaptions && (
                  <p className="mt-0.5 text-xs text-cyan-200/90">
                    Toca una criatura para leer su tarjeta.
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close Rift Intel"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {creatureIds.map((id) => {
                const cfg = CREATURES[id];
                if (!cfg) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleOpenCreature(id)}
                    className={`relative flex flex-col items-center justify-center gap-2 rounded-xl border-2 p-3 text-center transition-all cursor-pointer ${
                      cfg.isBoss
                        ? 'border-amber-400/75 bg-[#201438] text-white hover:border-amber-300 hover:bg-[#2a1a4a]'
                        : 'border-rose-400/45 bg-[#1b143b] text-white hover:border-rose-300 hover:bg-[#251b50]'
                    }`}
                  >
                    {cfg.isBoss && (
                      <span className="absolute right-2 top-2 rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-slate-950 shadow">
                        BOSS
                      </span>
                    )}
                    <div className="flex h-[76px] w-[76px] items-center justify-center rounded-xl border border-rose-400/20 bg-[#0c091d]">
                      <CreaturePortraitCanvas type={id} size={72} sprites={sprites} />
                    </div>
                    <span className="font-reading text-sm font-bold leading-tight text-white">
                      {cfg.name}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-purple-500/30 pt-3">
              <span className="text-xs text-slate-400">
                {level.name}
              </span>
              <button
                type="button"
                onClick={handleClose}
                className="rounded-xl border border-slate-600 bg-slate-900 px-4 py-2 text-xs font-extrabold text-slate-100 hover:border-rose-400 hover:text-white cursor-pointer shrink-0"
              >
                Close
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/60 bg-rose-950/50 px-3 py-1.5 text-xs font-extrabold text-rose-100 hover:border-rose-300 hover:bg-rose-500/25 hover:text-white cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-rose-300">
                  RIFT INTEL
                </span>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close Rift Intel"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-col sm:flex-row items-center gap-4 rounded-2xl border border-rose-400/35 bg-[#100b26] p-4">
              <div className="flex h-[148px] w-[148px] shrink-0 items-center justify-center rounded-2xl border border-rose-400/30 bg-[#090616]">
                <CreaturePortraitCanvas type={selectedCreature} size={140} sprites={sprites} />
              </div>

              <div className="flex flex-col items-center sm:items-start text-center sm:text-left min-w-0 flex-1">
                {selectedConfig?.isBoss && (
                  <span className="mb-1.5 inline-block rounded bg-amber-400 px-2 py-0.5 text-xs font-black uppercase tracking-wider text-slate-950">
                    BOSS
                  </span>
                )}
                <h2 className="font-reading text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                  {selectedConfig?.name || selectedCreature}
                </h2>

                {audioMode === 'full' && selectedEntry && (
                  <button
                    type="button"
                    onClick={handleReadAll}
                    className={`mt-3 inline-flex items-center gap-2 rounded-xl border-2 px-4 py-2 text-sm font-extrabold transition-colors cursor-pointer ${
                      readingAll
                        ? 'border-rose-300 bg-rose-500/35 text-white'
                        : 'border-rose-400/80 bg-rose-950/65 text-rose-100 hover:border-rose-300 hover:bg-rose-500/25 hover:text-white'
                    }`}
                  >
                    <Volume2 className="h-4 w-4 text-rose-200" />
                    Read all
                  </button>
                )}

                {selectedEntry && audioMode !== 'none' && (
                  <p className="mt-2 text-xs text-slate-300">
                    Tap any word below to hear it.
                  </p>
                )}
              </div>
            </div>

            {selectedEntry ? (
              <div className="mt-4 space-y-3.5">
                <section className="rounded-xl border border-purple-500/35 bg-[#1b1540] p-4">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-300 mb-1.5">
                    What it does
                  </h3>
                  <TappableCardText
                    text={selectedEntry.does}
                    allowWordTap={audioMode !== 'none'}
                    onTapWord={handleTapWord}
                    activeTokenKey={activeTokenKey}
                    sectionId="does"
                  />
                  {spanishCaptions && (
                    <p className="mt-2 text-sm sm:text-base leading-relaxed text-cyan-200/90">
                      {selectedEntry.esDoes}
                    </p>
                  )}
                </section>

                <section className="rounded-xl border border-emerald-400/35 bg-[#142038] p-4">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-300 mb-1.5">
                    What beats it
                  </h3>
                  <TappableCardText
                    text={selectedEntry.beats}
                    allowWordTap={audioMode !== 'none'}
                    onTapWord={handleTapWord}
                    activeTokenKey={activeTokenKey}
                    sectionId="beats"
                  />
                  {spanishCaptions && (
                    <p className="mt-2 text-sm sm:text-base leading-relaxed text-cyan-200/90">
                      {selectedEntry.esBeats}
                    </p>
                  )}
                </section>
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-purple-500/35 bg-[#1b1540] p-5 text-center">
                <p className="font-reading text-lg text-slate-200">
                  Intel coming soon.
                </p>
              </div>
            )}

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-purple-500/30 pt-3">
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-900 px-4 py-2 text-xs font-extrabold text-slate-100 hover:border-rose-400 hover:text-white cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="rounded-xl border border-slate-600 bg-slate-900 px-4 py-2 text-xs font-extrabold text-slate-100 hover:border-rose-400 hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

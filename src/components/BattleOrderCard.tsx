import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Gem, ScrollText, Volume2 } from 'lucide-react';
import {
  BattleOrder,
  battleOrderAllowsSecondTry,
  battleOrderChoices,
  battleOrderPay,
  battleOrderTokens,
  BattleOrderResult,
} from '../data/battleOrders';
import { DifficultyId, LevelConfig } from '../data/level1';
import { sound } from '../lib/audio';
import { GameSettings } from '../lib/metrics';
import { logBattleOrder } from '../lib/teacherReport'; // S-574

interface BattleOrderCardProps {
  level: LevelConfig;
  order: BattleOrder;
  difficulty: DifficultyId;
  speakMode: boolean;
  spanishCaptions: boolean;
  textSize: GameSettings['textSize'];
  onPay: (amount: number) => void;
  onClose: () => void;
}

interface OrderOutcome {
  kind: BattleOrderResult;
  amount: number;
  needsAck: boolean;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function splitTrailingMarks(text: string): { marks: string; rest: string } | null {
  if (!text || /^[\s0-9]/.test(text)) return null;
  const spaceIdx = text.search(/\s/);
  if (spaceIdx === -1) return { marks: text, rest: '' };
  return { marks: text.slice(0, spaceIdx), rest: text.slice(spaceIdx) };
}

export const BattleOrderCard: React.FC<BattleOrderCardProps> = ({
  level,
  order,
  difficulty,
  speakMode,
  spanishCaptions,
  textSize,
  onPay,
  onClose,
}) => {
  const [step, setStep] = useState<'read' | 'check' | 'done'>('read');
  const [activeTokenIdx, setActiveTokenIdx] = useState<number | null>(null);
  const [playingAll, setPlayingAll] = useState(false);
  const [missedChoices, setMissedChoices] = useState<string[]>([]);
  const [tryAgainMsg, setTryAgainMsg] = useState(false);
  const [outcome, setOutcome] = useState<OrderOutcome | null>(null);

  const seqRef = useRef(0);
  const paidRef = useRef(false);
  const closedRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);

  const tokens = useMemo(() => battleOrderTokens(order), [order]);
  const choices = useMemo(() => battleOrderChoices(order), [order]);

  const stopAudio = useCallback(() => {
    seqRef.current += 1;
    setPlayingAll(false);
    setActiveTokenIdx(null);
    sound.stopSpeaking();
  }, []);

  const finishClose = useCallback(() => {
    if (closedRef.current) return;
    closedRef.current = true;
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    stopAudio();
    onClose();
  }, [onClose, stopAudio]);

  useEffect(() => {
    return () => {
      seqRef.current += 1;
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      sound.stopSpeaking();
    };
  }, []);

  const handleTapWord = useCallback(
    (word: string, idx: number | null) => {
      const mySeq = ++seqRef.current;
      setPlayingAll(false);
      setActiveTokenIdx(idx);
      void sound.speakWord(word).finally(() => {
        if (seqRef.current === mySeq) {
          setActiveTokenIdx(null);
        }
      });
    },
    []
  );

  const handleHearOrder = useCallback(async () => {
    if (playingAll) {
      stopAudio();
      return;
    }
    const mySeq = ++seqRef.current;
    setPlayingAll(true);
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (!tok.word) continue;
      if (seqRef.current !== mySeq) return;
      setActiveTokenIdx(i);
      await sound.speakWord(tok.word);
      if (seqRef.current !== mySeq) return;
      await sleep(75);
    }
    if (seqRef.current === mySeq) {
      setPlayingAll(false);
      setActiveTokenIdx(null);
    }
  }, [playingAll, stopAudio, tokens]);

  const handleReady = useCallback(() => {
    stopAudio();
    sound.sfx('tap');
    setStep('check');
  }, [stopAudio]);

  const handlePickChoice = useCallback(
    (choice: string) => {
      if (step !== 'check' || missedChoices.includes(choice)) return;
      stopAudio();

      if (choice === order.key) {
        const kind: BattleOrderResult = missedChoices.length > 0 ? 'second' : 'first';
        const amount = battleOrderPay(level, speakMode, kind);
        if (!paidRef.current) {
          paidRef.current = true;
          logBattleOrder(kind);
          onPay(amount);
        }
        sound.sfx('select');
        setTryAgainMsg(false);
        setOutcome({ kind, amount, needsAck: false });
        setStep('done');
        closeTimerRef.current = window.setTimeout(() => {
          finishClose();
        }, 1150);
        return;
      }

      if (battleOrderAllowsSecondTry(difficulty) && missedChoices.length === 0) {
        sound.sfx('soft');
        setMissedChoices([choice]);
        setTryAgainMsg(true);
        return;
      }

      const amount = battleOrderPay(level, speakMode, 'miss');
      if (!paidRef.current) {
        paidRef.current = true;
        logBattleOrder('miss');
        onPay(amount);
      }
      sound.sfx('soft');
      setMissedChoices((prev) => [...prev, choice]);
      setTryAgainMsg(false);
      setOutcome({ kind: 'miss', amount, needsAck: true });
      setStep('done');
    },
    [difficulty, finishClose, level, missedChoices, onPay, order.key, speakMode, step, stopAudio]
  );

  const orderTextSize =
    textSize === 'xlarge'
      ? 'text-2xl leading-relaxed'
      : textSize === 'large'
      ? 'text-[22px] leading-relaxed'
      : 'text-xl leading-relaxed';

  const choiceTextSize =
    textSize === 'xlarge'
      ? 'text-xl'
      : textSize === 'large'
      ? 'text-lg'
      : 'text-lg';

  return (
    <section
      data-testid="battle-order-card"
      aria-label="Battle Order"
      className="absolute inset-0 z-30 flex h-full w-full flex-col overflow-y-auto border-l-2 border-amber-400/85 bg-[#151030] p-3 text-slate-100 shadow-[inset_0_0_24px_rgba(251,191,36,0.14)] select-none"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 shrink-0 border-b border-amber-400/30 pb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-amber-400/70 bg-amber-500/20 text-amber-300">
            <ScrollText className="h-4 w-4" />
          </div>
          <h2 className="font-display text-sm font-extrabold tracking-wider text-amber-200 uppercase truncate">
            Battle Order
          </h2>
        </div>

        {step === 'read' && (
          <button
            type="button"
            data-testid="battle-order-hear-all"
            onClick={() => void handleHearOrder()}
            aria-label={playingAll ? 'Stop reading order' : 'Hear order'}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer shrink-0 ${
              playingAll
                ? 'border-cyan-300 bg-cyan-500/25 text-cyan-100'
                : 'border-cyan-400/60 bg-[#231b4a] text-cyan-200 hover:border-cyan-300 hover:text-white'
            }`}
          >
            <Volume2 className="h-3.5 w-3.5 shrink-0" />
            <span>{playingAll ? 'Stop' : 'Hear'}</span>
          </button>
        )}
      </div>

      {/* Order Card */}
      <div className="mt-3 rounded-2xl border-2 border-amber-400/55 bg-[#1d1642] px-3.5 py-4 shadow-inner shrink-0">
        <p className={`font-reading font-bold text-white break-words ${orderTextSize}`}>
          {tokens.map((tok, idx) => {
            if (tok.word === null) {
              const prevTok = idx > 0 ? tokens[idx - 1] : null;
              if (prevTok && prevTok.word !== null && splitTrailingMarks(tok.text)) {
                return null;
              }
              return <span key={idx}>{tok.text}</span>;
            }

            const nextTok = tokens[idx + 1];
            const trailing =
              nextTok && nextTok.word === null ? splitTrailingMarks(nextTok.text) : null;

            let wordNode: React.ReactNode;
            if (step === 'check' && tok.hidden) {
              wordNode = (
                <span
                  data-testid="battle-order-blank"
                  aria-label="missing word"
                  className="mx-0.5 inline-flex min-w-[4.5rem] items-center justify-center rounded-lg border-2 border-dashed border-amber-300 bg-amber-400/15 px-2 py-0.5 align-baseline text-amber-200 tracking-widest"
                >
                  _____
                </span>
              );
            } else if (step === 'done' && tok.hidden) {
              const hit = outcome && outcome.kind !== 'miss';
              wordNode = (
                <button
                  type="button"
                  onClick={() => handleTapWord(tok.word!, idx)}
                  className={`mx-0.5 inline rounded-lg border-2 px-1.5 py-0.5 transition-colors cursor-pointer ${
                    hit
                      ? 'border-emerald-300 bg-emerald-500/25 text-emerald-100'
                      : 'border-amber-300 bg-amber-500/25 text-amber-100'
                  }`}
                >
                  {tok.text}
                </button>
              );
            } else {
              const isActive = activeTokenIdx === idx;
              wordNode = (
                <button
                  type="button"
                  onClick={() => handleTapWord(tok.word!, idx)}
                  className={`inline rounded-md px-0.5 py-0.5 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-300 ${
                    isActive
                      ? 'bg-cyan-400/35 text-cyan-100 ring-1 ring-cyan-300'
                      : 'hover:bg-cyan-400/20 hover:text-cyan-100'
                  }`}
                >
                  {tok.text}
                </button>
              );
            }

            if (trailing) {
              return (
                <React.Fragment key={idx}>
                  <span className="whitespace-nowrap">
                    {wordNode}
                    {trailing.marks}
                  </span>
                  {trailing.rest ? <span>{trailing.rest}</span> : null}
                </React.Fragment>
              );
            }

            return <React.Fragment key={idx}>{wordNode}</React.Fragment>;
          })}
        </p>

        {step === 'read' && (
          <div className="mt-2.5 border-t border-purple-400/20 pt-2 text-[11px] font-medium text-purple-200/80">
            <div>Tap any word to hear it.</div>
            {spanishCaptions && (
              <div className="mt-0.5 text-cyan-200/90">
                Toca cualquier palabra para oírla.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Step 1: Read */}
      {step === 'read' && (
        <div className="mt-3 flex flex-1 flex-col justify-between gap-3">
          <div className="rounded-xl border border-purple-400/35 bg-[#1b143c] px-3 py-2.5 text-sm font-semibold text-purple-100 leading-snug">
            <div className="font-reading">Read the order. Then tap Ready.</div>
            {spanishCaptions && (
              <div className="mt-1 font-reading text-xs font-medium text-cyan-200/90">
                Lee la orden. Luego toca Listo.
              </div>
            )}
          </div>

          <button
            type="button"
            data-testid="battle-order-ready"
            onClick={handleReady}
            className="min-h-[48px] w-full rounded-xl border-2 border-amber-300 bg-gradient-to-b from-amber-400 to-amber-500 px-4 py-2.5 font-display text-base font-extrabold tracking-wide text-slate-950 shadow-lg hover:brightness-110 active:scale-[0.99] cursor-pointer"
          >
            Ready
          </button>
        </div>
      )}

      {/* Step 2: Check */}
      {step === 'check' && (
        <div className="mt-3 flex flex-1 flex-col gap-2.5">
          <div className="rounded-xl border border-purple-400/35 bg-[#1b143c] px-3 py-2 text-sm font-semibold text-purple-100 leading-snug shrink-0">
            <div className="font-reading">Tap the missing word.</div>
            {spanishCaptions && (
              <div className="mt-0.5 font-reading text-xs font-medium text-cyan-200/90">
                Toca la palabra que falta.
              </div>
            )}
          </div>

          {tryAgainMsg && (
            <div
              role="status"
              data-testid="battle-order-try-again"
              className="rounded-xl border-2 border-amber-400/80 bg-amber-500/20 px-3 py-2 text-sm font-bold text-amber-100 shrink-0"
            >
              <div className="font-reading">Try again</div>
              {spanishCaptions && (
                <div className="mt-0.5 font-reading text-xs font-medium text-cyan-200/90">
                  Intenta otra vez.
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col gap-2">
            {choices.map((word) => {
              const isMissed = missedChoices.includes(word);
              return (
                <div key={word} className="flex items-stretch gap-2">
                  <button
                    type="button"
                    data-testid={`battle-order-choice-${word}`}
                    disabled={isMissed}
                    onClick={() => handlePickChoice(word)}
                    className={`flex-1 min-h-[46px] rounded-xl border-2 px-3.5 py-2 text-left font-reading font-bold transition-all ${choiceTextSize} ${
                      isMissed
                        ? 'border-rose-400/55 bg-rose-950/40 text-rose-200/60 line-through cursor-not-allowed'
                        : 'border-purple-400/75 bg-[#241c4e] text-white hover:border-cyan-300 hover:bg-[#2d2361] active:scale-[0.99] cursor-pointer'
                    }`}
                  >
                    {word}
                  </button>
                  <button
                    type="button"
                    aria-label={`Hear ${word}`}
                    onClick={() => handleTapWord(word, null)}
                    className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl border-2 border-cyan-400/55 bg-[#201846] text-cyan-200 hover:border-cyan-300 hover:bg-[#2a205c] hover:text-white cursor-pointer"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Done / Payout */}
      {step === 'done' && outcome && (
        <div className="mt-3 flex flex-1 flex-col justify-between gap-3">
          <div
            role="status"
            data-testid="battle-order-pay"
            className={`flex items-center gap-2.5 rounded-xl border-2 px-3.5 py-3 ${
              outcome.kind === 'miss'
                ? 'border-amber-400/75 bg-amber-500/18 text-amber-100'
                : 'border-emerald-400/80 bg-emerald-500/20 text-emerald-100'
            }`}
          >
            {outcome.kind === 'miss' ? (
              <Gem className="h-5 w-5 shrink-0 text-amber-300" />
            ) : (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />
            )}
            <div className="font-reading text-base font-extrabold">
              +{outcome.amount} Battle order
            </div>
          </div>

          {outcome.needsAck ? (
            <button
              type="button"
              data-testid="battle-order-got-it"
              onClick={finishClose}
              className="min-h-[46px] w-full rounded-xl border-2 border-cyan-300 bg-gradient-to-b from-cyan-400 to-cyan-500 px-4 py-2.5 font-display text-base font-extrabold tracking-wide text-slate-950 shadow-lg hover:brightness-110 active:scale-[0.99] cursor-pointer"
            >
              Got it
            </button>
          ) : (
            <button
              type="button"
              onClick={finishClose}
              className="min-h-[44px] w-full rounded-xl border border-emerald-400/60 bg-emerald-500/20 px-4 py-2 font-display text-sm font-bold text-emerald-100 hover:bg-emerald-500/30 cursor-pointer"
            >
              Continue
            </button>
          )}
        </div>
      )}
    </section>
  );
};

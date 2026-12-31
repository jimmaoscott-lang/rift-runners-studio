import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Compass, Gem, Volume2 } from 'lucide-react';
import {
  battleOrderAllowsSecondTry,
  BattleOrderResult,
} from '../data/battleOrders';
import { CREATURES, CreatureType, DifficultyId, LevelConfig } from '../data/level1';
import { SCOUT_QUESTION, ScoutReport } from '../data/scoutReports';
import { GameSpriteBank, loadGameSprites, SPRITE_URLS, SpriteKey } from '../game/sprites';
import { assetUrl } from '../lib/assetUrl';
import { sound } from '../lib/audio';
import { GameSettings } from '../lib/metrics';
import {
  markScoutDareSeen,
  SCOUT_BONUS_TEXT,
  scoutBonusAct,
  scoutBonusOn,
  scoutBonusRecord,
  ScoutBonusResult,
  scoutBonusStart,
  scoutChoices,
  scoutDareSeen,
  scoutHideBonus,
  scoutQuestionPay,
  scoutReadPay,
  scoutReportVisible,
  scoutTokens,
} from '../lib/scoutReport';
import { logScoutCard } from '../lib/teacherReport';

interface ScoutReportCardProps {
  level: LevelConfig;
  report: ScoutReport;
  difficulty: DifficultyId;
  speakMode: boolean;
  spanishCaptions: boolean;
  textSize: GameSettings['textSize'];
  onPay: (amount: number) => void;
  onClose: () => void;
}

interface ScoutOutcome {
  kind: BattleOrderResult;
  readAmount: number;
  questionAmount: number;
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

export const ScoutReportCard: React.FC<ScoutReportCardProps> = ({
  level,
  report,
  difficulty,
  speakMode,
  spanishCaptions,
  textSize,
  onPay,
  onClose,
}) => {
  // S-302: 'choose' is the bonus step (Keep the report or Hide the report), W6-L2 on.
  const [step, setStep] = useState<'read' | 'choose' | 'question' | 'done'>('read');
  const bonusOn = scoutBonusOn(level);
  const [bonus, setBonus] = useState(scoutBonusStart);
  const bonusRef = useRef(bonus);
  const [showDare] = useState(() => bonusOn && !scoutDareSeen());
  const hideBonus = scoutHideBonus(level, speakMode);
  const [activeTokenIdx, setActiveTokenIdx] = useState<number | null>(null);
  const [playingAll, setPlayingAll] = useState(false);
  const [activeQuestionTokenIdx, setActiveQuestionTokenIdx] = useState<number | null>(null);
  const [playingQuestion, setPlayingQuestion] = useState(false);
  const [missedChoices, setMissedChoices] = useState<string[]>([]);
  const [tryAgainMsg, setTryAgainMsg] = useState(false);
  const [outcome, setOutcome] = useState<ScoutOutcome | null>(null);
  const [spriteBank, setSpriteBank] = useState<GameSpriteBank | null>(null);

  const seqRef = useRef(0);
  const questionSeqRef = useRef(0);
  const readPaidRef = useRef(false);
  const readAmountRef = useRef(0);
  const questionPaidRef = useRef(false);
  const closedRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);

  const tokens = useMemo(() => scoutTokens(report.text), [report.text]);
  const dareTokens = useMemo(() => scoutTokens(SCOUT_BONUS_TEXT.dare), []);
  // S-292: a report may carry its own question (World 6 on). Every word of it can be tapped to hear it.
  const questionText = report.question ?? SCOUT_QUESTION;
  const questionTokens = useMemo(() => scoutTokens(questionText), [questionText]);
  const choices = useMemo(() => scoutChoices(report), [report]);

  // S-464: fetch every word's clip when the card opens, so Hear and a tap do not wait on the network word by word.
  useEffect(() => {
    void sound.preloadWords([...tokens, ...questionTokens].map((t) => t.word || '').filter(Boolean));
  }, [tokens, questionTokens]);

  useEffect(() => {
    let mounted = true;
    loadGameSprites()
      .then((bank) => {
        if (mounted) setSpriteBank(bank);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const stopAudio = useCallback(() => {
    seqRef.current += 1;
    setPlayingAll(false);
    setPlayingQuestion(false);
    setActiveTokenIdx(null);
    setActiveQuestionTokenIdx(null);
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

  const handleTapWord = useCallback((word: string, idx: number | null) => {
    const mySeq = ++seqRef.current;
    setPlayingAll(false);
    setActiveTokenIdx(idx);
    void sound.speakWord(word).finally(() => {
      if (seqRef.current === mySeq) {
        setActiveTokenIdx(null);
      }
    });
  }, []);

  const handleHearAll = useCallback(async () => {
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

  // S-462: reads the question's words in order (never the three choices), lighting up each word as it plays.
  const handleHearQuestion = useCallback(async () => {
    if (playingQuestion) {
      stopAudio();
      return;
    }
    const mySeq = ++seqRef.current;
    questionSeqRef.current = mySeq;
    setPlayingAll(false);
    setActiveTokenIdx(null);
    setPlayingQuestion(true);
    try {
      for (let i = 0; i < questionTokens.length; i++) {
        const tok = questionTokens[i];
        if (!tok.word) continue;
        if (seqRef.current !== mySeq) return;
        setActiveQuestionTokenIdx(i);
        await sound.speakWord(tok.word);
        if (seqRef.current !== mySeq) return;
        await sleep(75);
      }
    } finally {
      if (questionSeqRef.current === mySeq) {
        setPlayingQuestion(false);
        setActiveQuestionTokenIdx(null);
      }
    }
  }, [playingQuestion, questionTokens, stopAudio]);

  // S-302: one step of the bonus card. Pays what the step pays and moves the card on.
  const bonusStep = useCallback(
    (action: Parameters<typeof scoutBonusAct>[5]) => {
      const r = scoutBonusAct(level, speakMode, difficulty, report.answer, bonusRef.current, action);
      if (r.state === bonusRef.current) return null;
      bonusRef.current = r.state;
      setBonus(r.state);
      if (r.pay > 0) onPay(r.pay);
      return r;
    },
    [difficulty, level, onPay, report.answer, speakMode]
  );

  const handleReady = useCallback(() => {
    if (step !== 'read') return;
    stopAudio();
    sound.sfx('tap');
    if (bonusOn) {
      const r = bonusStep({ type: 'ready' });
      if (r) {
        readAmountRef.current = r.pay;
        readPaidRef.current = true;
        if (showDare) markScoutDareSeen();
        setStep('choose');
      }
      return;
    }
    if (!readPaidRef.current) {
      readPaidRef.current = true;
      const amt = scoutReadPay(level, speakMode);
      readAmountRef.current = amt;
      onPay(amt);
    }
    setStep('question');
  }, [bonusOn, bonusStep, level, onPay, showDare, speakMode, step, stopAudio]);

  const handleKeepOrHide = useCallback(
    (hide: boolean) => {
      if (step !== 'choose') return;
      stopAudio();
      sound.sfx('tap');
      if (bonusStep({ type: hide ? 'hide' : 'keep' })) setStep('question');
    },
    [bonusStep, step, stopAudio]
  );

  const handleHearDirections = useCallback(() => {
    stopAudio();
    void sound.speakUI(SCOUT_BONUS_TEXT.dareAudioId, SCOUT_BONUS_TEXT.dare);
  }, [stopAudio]);

  const handlePickChoice = useCallback(
    (choice: string) => {
      if (step !== 'question' || missedChoices.includes(choice)) return;
      stopAudio();

      if (bonusOn) {
        const r = bonusStep({ type: 'pick', choice });
        if (!r) return;
        if (r.state.phase !== 'done') {
          // A first miss: crossed out; a hidden report comes back ("Look back"), Expert's report showing says Try again.
          sound.sfx('soft');
          setMissedChoices(r.state.missed);
          setTryAgainMsg(!r.state.hidden);
          return;
        }
        const res = r.state.result as ScoutBonusResult;
        const kind: BattleOrderResult = res === 'miss' ? 'miss' : res === 'show' || res === 'hide' ? 'first' : 'second';
        questionPaidRef.current = true;
        const rec = scoutBonusRecord(r.state);
        if (rec) logScoutCard(rec);
        sound.sfx(kind === 'miss' ? 'soft' : 'select');
        setMissedChoices(r.state.missed);
        setTryAgainMsg(false);
        setOutcome({ kind, readAmount: readAmountRef.current, questionAmount: r.pay });
        setStep('done');
        if (kind !== 'miss') {
          closeTimerRef.current = window.setTimeout(() => {
            finishClose();
          }, 3000);
        }
        return;
      }

      if (choice === report.answer) {
        const kind: BattleOrderResult = missedChoices.length > 0 ? 'second' : 'first';
        const qAmount = scoutQuestionPay(level, speakMode, kind);
        if (!questionPaidRef.current) {
          questionPaidRef.current = true;
          onPay(qAmount);
        }
        sound.sfx('select');
        setTryAgainMsg(false);
        setOutcome({
          kind,
          readAmount: readAmountRef.current,
          questionAmount: qAmount,
        });
        setStep('done');
        closeTimerRef.current = window.setTimeout(() => {
          finishClose();
        }, 3000);
        return;
      }

      if (battleOrderAllowsSecondTry(difficulty) && missedChoices.length === 0) {
        sound.sfx('soft');
        setMissedChoices([choice]);
        setTryAgainMsg(true);
        return;
      }

      const qAmount = scoutQuestionPay(level, speakMode, 'miss');
      if (!questionPaidRef.current) {
        questionPaidRef.current = true;
        onPay(qAmount);
      }
      sound.sfx('soft');
      setMissedChoices((prev) => [...prev, choice]);
      setTryAgainMsg(false);
      setOutcome({
        kind: 'miss',
        readAmount: readAmountRef.current,
        questionAmount: qAmount,
      });
      setStep('done');
    },
    [bonusOn, bonusStep, difficulty, finishClose, level, missedChoices, onPay, report.answer, speakMode, step, stopAudio]
  );

  const isLookBackQuestion = bonus.lookBack && step === 'question';
  const isChooseStep = step === 'choose';

  const reportTextSize = isLookBackQuestion
    ? textSize === 'xlarge'
      ? 'text-base leading-snug'
      : textSize === 'large'
      ? 'text-[15px] leading-snug'
      : 'text-sm leading-snug'
    : textSize === 'xlarge'
    ? 'text-2xl leading-relaxed'
    : textSize === 'large'
    ? 'text-[22px] leading-relaxed'
    : 'text-xl leading-relaxed';

  const choiceTextSize = isLookBackQuestion
    ? textSize === 'xlarge'
      ? 'text-lg'
      : 'text-base'
    : textSize === 'xlarge'
    ? 'text-xl'
    : textSize === 'large'
    ? 'text-lg'
    : 'text-lg';

  const totalEarned = outcome ? outcome.readAmount + outcome.questionAmount : 0;

  return (
    <section
      data-testid="scout-report-card"
      aria-label="Scout Report"
      className={`absolute inset-0 z-30 flex h-full w-full flex-col overflow-x-hidden overflow-y-auto border-l-2 bg-[#0e1a2b] text-slate-100 select-none ${
        bonus.lookBack
          ? 'border-amber-300/85 shadow-[inset_0_0_24px_rgba(251,191,36,0.14)]'
          : 'border-teal-400/85 shadow-[inset_0_0_24px_rgba(45,212,191,0.16)]'
      } ${isLookBackQuestion ? 'p-2.5' : 'p-3'}`}
    >
      {/* Header */}
      <div
        className={`flex items-center justify-between gap-2 shrink-0 border-b ${
          bonus.lookBack ? 'border-amber-300/35' : 'border-teal-400/35'
        } ${isLookBackQuestion ? 'pb-1.5' : 'pb-2'}`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <div
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
              bonus.lookBack
                ? 'border-amber-300/75 bg-amber-500/20 text-amber-200'
                : 'border-teal-300/75 bg-teal-500/20 text-teal-200'
            }`}
          >
            <Compass className="h-4 w-4" />
          </div>
          <h2
            className={`font-display text-sm font-extrabold tracking-wider uppercase truncate ${
              bonus.lookBack ? 'text-amber-200' : 'text-teal-200'
            }`}
          >
            Scout Report
          </h2>
        </div>

        {(step === 'read' || step === 'question') && (!bonusOn || scoutReportVisible(bonus)) && (
          <button
            type="button"
            data-testid="scout-report-hear-all"
            onClick={() => {
              if (playingQuestion) {
                setPlayingQuestion(false);
                setActiveQuestionTokenIdx(null);
              }
              void handleHearAll();
            }}
            aria-label={playingAll ? 'Stop reading report' : 'Hear report'}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer shrink-0 ${
              playingAll
                ? 'border-cyan-300 bg-cyan-500/25 text-cyan-100'
                : bonus.lookBack
                ? 'border-amber-300/65 bg-[#251e13] text-amber-200 hover:border-amber-200 hover:text-white'
                : 'border-teal-400/65 bg-[#15283d] text-teal-200 hover:border-cyan-300 hover:text-white'
            }`}
          >
            <Volume2 className="h-3.5 w-3.5 shrink-0" />
            <span>{playingAll ? 'Stop' : 'Hear'}</span>
          </button>
        )}
      </div>

      {/* Report Text Card (S-302: hidden after Hide the report until a miss brings it back as Look back) */}
      {(!bonusOn || scoutReportVisible(bonus)) && (
        <div
          data-testid="scout-report-text"
          data-look-back={bonus.lookBack ? 'true' : undefined}
          className={`rounded-2xl border-2 shadow-inner ${
            isLookBackQuestion
              ? 'mt-1.5 min-h-[64px] flex-1 overflow-y-auto px-3 py-2 border-amber-300/80 bg-[#251e13] shadow-[inset_0_0_16px_rgba(251,191,36,0.12)]'
              : isChooseStep
              ? 'mt-2.5 max-h-[185px] overflow-y-auto shrink-0 px-3.5 py-3 border-teal-400/60 bg-[#132438]'
              : bonus.lookBack
              ? 'mt-2.5 shrink-0 px-3.5 py-3 border-amber-300/80 bg-[#251e13] shadow-[inset_0_0_16px_rgba(251,191,36,0.12)]'
              : 'mt-3 shrink-0 px-3.5 py-3.5 border-teal-400/60 bg-[#132438]'
          }`}
        >
          {bonus.lookBack && (
            <div
              data-testid="scout-report-look-back"
              className="mb-1.5 flex flex-wrap items-baseline gap-x-2 border-b border-amber-300/25 pb-1 font-display text-xs font-extrabold tracking-wide text-amber-200 uppercase"
            >
              <span>{SCOUT_BONUS_TEXT.lookBack}</span>
              {spanishCaptions && (
                <span className="font-reading text-[11px] font-medium normal-case tracking-normal text-amber-100/85">
                  {SCOUT_BONUS_TEXT.lookBackEs}
                </span>
              )}
            </div>
          )}
          <p className={`font-reading font-bold break-words ${bonus.lookBack ? 'text-amber-50' : 'text-white'} ${reportTextSize}`}>
            {tokens.map((tok, idx) => {
              if (tok.word === null) {
                const prevTok = idx > 0 ? tokens[idx - 1] : null;
                if (prevTok && prevTok.word !== null && splitTrailingMarks(tok.text)) {
                  return null;
                }
                return <span key={idx}>{tok.text}</span>;
              }
              const isActive = activeTokenIdx === idx;
              const nextTok = tokens[idx + 1];
              const trailing =
                nextTok && nextTok.word === null ? splitTrailingMarks(nextTok.text) : null;
              const wordNode = (
                <button
                  type="button"
                  onClick={() => {
                    if (playingQuestion) {
                      setPlayingQuestion(false);
                      setActiveQuestionTokenIdx(null);
                    }
                    handleTapWord(tok.word!, idx);
                  }}
                  className={`inline rounded-md px-0.5 py-0.5 transition-colors cursor-pointer focus:outline-none focus:ring-2 ${
                    bonus.lookBack
                      ? isActive
                        ? 'bg-amber-400/35 text-amber-50 ring-1 ring-amber-300 focus:ring-amber-300'
                        : 'hover:bg-amber-400/20 hover:text-amber-100 focus:ring-amber-300'
                      : isActive
                      ? 'bg-teal-400/35 text-cyan-100 ring-1 ring-teal-300 focus:ring-cyan-300'
                      : 'hover:bg-teal-400/20 hover:text-cyan-100 focus:ring-cyan-300'
                  }`}
                >
                  {tok.text}
                </button>
              );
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
            <div
              data-testid="scout-report-tap-hint"
              className="mt-2.5 border-t border-teal-400/30 pt-2 font-reading text-sm font-bold text-teal-100 leading-snug"
            >
              <div className="flex items-center gap-1.5">
                <Volume2 className="h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
                <span>Tap any word to hear it.</span>
              </div>
              {spanishCaptions && (
                <div lang="es" className="mt-0.5 pl-[22px] text-sm font-bold text-cyan-200 leading-snug">
                  Toca cualquier palabra para oírla.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Step 1: Read */}
      {step === 'read' && (
        <div className="mt-3 flex flex-1 flex-col justify-between gap-3">
          <div className="rounded-xl border border-teal-400/35 bg-[#122234] px-3 py-2.5 text-sm font-semibold text-teal-100 leading-snug">
            <div className="font-reading">Read the report. Then tap Ready.</div>
            {spanishCaptions && (
              <div className="mt-1 font-reading text-xs font-medium text-cyan-200/90">
                Lee el informe. Luego toca Ready.
              </div>
            )}
          </div>

          <button
            type="button"
            data-testid="scout-report-ready"
            onClick={handleReady}
            className="min-h-[48px] w-full rounded-xl border-2 border-teal-300 bg-gradient-to-b from-teal-400 to-cyan-500 px-4 py-2.5 font-display text-base font-extrabold tracking-wide text-slate-950 shadow-lg hover:brightness-110 active:scale-[0.99] cursor-pointer"
          >
            Ready
          </button>
        </div>
      )}

      {/* S-302 / S-310: Keep the report or hide it for a bonus */}
      {step === 'choose' && (
        <div className="mt-2.5 flex flex-1 flex-col justify-between gap-2.5" data-testid="scout-report-choose">
          {showDare ? (
            <div className="rounded-xl border border-amber-300/45 bg-[#162336] px-3 py-2.5 text-sm font-semibold text-slate-100 leading-snug shadow-inner">
              <div className="flex items-start gap-2.5">
                <button
                  type="button"
                  data-testid="scout-report-directions"
                  onClick={handleHearDirections}
                  aria-label="Hear the directions"
                  className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-300/65 bg-amber-400/15 text-amber-200 hover:border-amber-200 hover:bg-amber-400/25 hover:text-white transition-colors cursor-pointer"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
                <div data-testid="scout-report-dare" className="font-reading text-amber-50/95">
                  {dareTokens.map((tok, idx) => {
                    if (tok.word === null) {
                      const prevTok = idx > 0 ? dareTokens[idx - 1] : null;
                      if (prevTok && prevTok.word !== null && splitTrailingMarks(tok.text)) {
                        return null;
                      }
                      return <span key={idx}>{tok.text}</span>;
                    }
                    const nextTok = dareTokens[idx + 1];
                    const trailing =
                      nextTok && nextTok.word === null ? splitTrailingMarks(nextTok.text) : null;
                    const wordNode = (
                      <button
                        type="button"
                        onClick={() => handleTapWord(tok.word!, null)}
                        className="inline rounded-md px-0.5 transition-colors cursor-pointer hover:bg-amber-400/20 hover:text-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-300"
                      >
                        {tok.text}
                      </button>
                    );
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
                  {spanishCaptions && (
                    <div className="mt-1 text-xs font-medium text-cyan-200/90">{SCOUT_BONUS_TEXT.dareEs}</div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-end">
              <button
                type="button"
                data-testid="scout-report-directions"
                onClick={handleHearDirections}
                aria-label="Hear the directions"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-300/60 bg-[#162336] text-amber-200 hover:border-amber-200 hover:bg-amber-400/20 hover:text-white transition-colors cursor-pointer"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>
          )}
          <div className="flex flex-col gap-2 shrink-0">
            <button
              type="button"
              data-testid="scout-report-keep"
              onClick={() => handleKeepOrHide(false)}
              className="min-h-[46px] w-full rounded-xl border-2 border-teal-400/70 bg-[#142a40] px-4 py-2 font-reading text-base font-bold text-teal-50 hover:border-cyan-300 hover:bg-[#1a3752] active:scale-[0.99] transition-all cursor-pointer"
            >
              <div>{SCOUT_BONUS_TEXT.keep}</div>
              {spanishCaptions && <div className="text-xs font-medium text-cyan-200/90">{SCOUT_BONUS_TEXT.keepEs}</div>}
            </button>
            <button
              type="button"
              data-testid="scout-report-hide"
              onClick={() => handleKeepOrHide(true)}
              className="min-h-[50px] w-full rounded-xl border-2 border-amber-200 bg-gradient-to-b from-amber-300 to-amber-500 px-4 py-2.5 font-reading text-base font-extrabold text-slate-950 shadow-[0_4px_14px_rgba(245,158,11,0.28)] hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer"
            >
              <div className="inline-flex items-center justify-center gap-1.5">
                <Gem className="h-4 w-4 shrink-0 text-amber-950" aria-hidden="true" />
                <span>{SCOUT_BONUS_TEXT.hide(hideBonus)}</span>
              </div>
              {spanishCaptions && (
                <div className="mt-0.5 text-xs font-semibold text-slate-900/85">{SCOUT_BONUS_TEXT.hideEs(hideBonus)}</div>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Question */}
      {step === 'question' && (
        <div className={`flex flex-col ${isLookBackQuestion ? 'mt-1.5 shrink-0 gap-1.5' : 'mt-3 flex-1 gap-2.5'}`}>
          <div
            className={`rounded-xl border border-teal-400/40 bg-[#122234] px-3 text-sm font-semibold text-teal-100 leading-snug shrink-0 ${
              isLookBackQuestion ? 'py-1.5' : 'py-2'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="font-reading" data-testid="scout-report-question">
                  {questionTokens.map((tok, idx) => {
                    if (tok.word === null) {
                      const prevTok = idx > 0 ? questionTokens[idx - 1] : null;
                      if (prevTok && prevTok.word !== null && splitTrailingMarks(tok.text)) {
                        return null;
                      }
                      return <span key={idx}>{tok.text}</span>;
                    }
                    const isActive = activeQuestionTokenIdx === idx;
                    const nextTok = questionTokens[idx + 1];
                    const trailing =
                      nextTok && nextTok.word === null ? splitTrailingMarks(nextTok.text) : null;
                    const wordNode = (
                      <button
                        type="button"
                        onClick={() => {
                          if (playingQuestion) {
                            setPlayingQuestion(false);
                            setActiveQuestionTokenIdx(null);
                          }
                          handleTapWord(tok.word!, null);
                        }}
                        className={`inline rounded-md px-0.5 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-300 ${
                          isActive
                            ? 'bg-teal-400/35 text-cyan-100 ring-1 ring-teal-300'
                            : 'hover:bg-teal-400/20 hover:text-cyan-100'
                        }`}
                      >
                        {tok.text}
                      </button>
                    );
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
                </div>
                {spanishCaptions && (
                  <div lang="es" className="mt-0.5 font-reading text-xs font-medium text-cyan-200/90">
                    {report.questionEs ?? '¿Qué va a venir primero?'}
                  </div>
                )}
              </div>

              <button
                type="button"
                data-testid="scout-report-hear-question"
                onClick={() => void handleHearQuestion()}
                aria-label="Hear the question"
                aria-pressed={playingQuestion}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                  playingQuestion
                    ? 'border-cyan-300 bg-cyan-500/25 text-cyan-100'
                    : 'border-teal-400/65 bg-[#15283d] text-teal-200 hover:border-cyan-300 hover:text-white'
                }`}
              >
                <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{playingQuestion ? 'Stop' : 'Hear'}</span>
              </button>
            </div>

            <div
              data-testid="scout-report-question-tap-hint"
              className={`border-t border-teal-400/25 font-reading text-sm font-bold text-teal-100 leading-snug ${
                isLookBackQuestion ? 'mt-1 pt-1' : 'mt-1.5 pt-1.5'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <Volume2 className="h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
                <span>Tap any word to hear it.</span>
              </div>
              {spanishCaptions && (
                <div lang="es" className="mt-0.5 pl-[22px] text-sm font-bold text-cyan-200 leading-snug">
                  Toca cualquier palabra para oírla.
                </div>
              )}
            </div>
          </div>

          {bonus.lookBack && bonus.phase === 'question' && (
            <div
              role="status"
              data-testid="scout-report-one-more"
              className="rounded-xl border border-amber-300/75 bg-amber-500/15 px-3 py-1.5 text-xs font-extrabold text-amber-100 shrink-0"
            >
              <div className="font-reading">{SCOUT_BONUS_TEXT.oneMore}</div>
              {spanishCaptions && (
                <div className="mt-0.5 font-reading text-[11px] font-medium text-amber-100/85">{SCOUT_BONUS_TEXT.oneMoreEs}</div>
              )}
            </div>
          )}

          {tryAgainMsg && (
            <div
              role="status"
              data-testid="scout-report-try-again"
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

          <div className={`flex flex-col shrink-0 ${isLookBackQuestion ? 'gap-1.5' : 'gap-2'}`}>
            {choices.map((word) => {
              const isMissed = missedChoices.includes(word);
              return (
                <div key={word} className="flex items-stretch gap-2">
                  <button
                    type="button"
                    data-testid={`scout-report-choice-${word}`}
                    disabled={isMissed}
                    onClick={() => handlePickChoice(word)}
                    className={`flex-1 rounded-xl border-2 px-3.5 text-left font-reading font-bold transition-all ${choiceTextSize} ${
                      isLookBackQuestion ? 'min-h-[42px] py-1.5' : 'min-h-[46px] py-2'
                    } ${
                      isMissed
                        ? 'border-rose-400/45 bg-[#1a1824]/80 text-slate-400 line-through decoration-rose-300/85 decoration-2 opacity-75 cursor-not-allowed'
                        : 'border-teal-400/75 bg-[#173049] text-white hover:border-cyan-300 hover:bg-[#1e3d5c] active:scale-[0.99] cursor-pointer'
                    }`}
                  >
                    {word}
                  </button>
                  <button
                    type="button"
                    aria-label={`Hear ${word}`}
                    onClick={() => {
                      if (playingQuestion) {
                        setPlayingQuestion(false);
                        setActiveQuestionTokenIdx(null);
                      }
                      handleTapWord(word, null);
                    }}
                    className={`flex shrink-0 items-center justify-center rounded-xl border-2 border-cyan-400/55 bg-[#14293f] text-cyan-200 hover:border-cyan-300 hover:bg-[#1c3854] hover:text-white cursor-pointer ${
                      isLookBackQuestion ? 'h-[42px] w-[42px]' : 'h-[46px] w-[46px]'
                    } ${isMissed ? 'opacity-65' : ''}`}
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 3: Done (payout + creature pictures in wave order) */}
      {step === 'done' && outcome && (
        <div className="mt-3 flex flex-1 flex-col justify-between gap-3">
          <div className="flex flex-col gap-2.5">
            <div
              role="status"
              data-testid="scout-report-pay"
              className={`flex items-center gap-2.5 rounded-xl border-2 px-3 py-2.5 ${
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
              <div className="min-w-0">
                <div className="font-reading text-base font-extrabold leading-tight">
                  +{totalEarned} Scout report
                </div>
                {outcome.kind === 'miss' && (
                  <div className="mt-0.5 font-reading text-xs font-semibold text-amber-100/90">
                    {report.question ? 'Answer' : 'First up'}: <span className="underline">{report.answer}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Creature pictures in report.named order, left to right */}
            <div
              data-testid="scout-report-creatures"
              className="rounded-xl border border-teal-400/40 bg-[#122234] p-2.5"
            >
              <div className="mb-2 flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-teal-200/90">
                <span>Wave order</span>
                {spanishCaptions && (
                  <span className="normal-case font-medium text-cyan-200/90">
                    Orden de la oleada
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {report.named.map((creatureId, idx) => {
                  const key = creatureId as SpriteKey;
                  const spriteUrl =
                    spriteBank?.sprites[key]?.dataUrl ||
                    (SPRITE_URLS[key] ? assetUrl(SPRITE_URLS[key]) : '');
                  const name = CREATURES[creatureId as CreatureType]?.name || creatureId;
                  return (
                    <div
                      key={`${creatureId}-${idx}`}
                      data-creature-id={creatureId}
                      title={name}
                      className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border p-1 ${
                        idx === 0
                          ? 'border-teal-300 bg-[#17364f]'
                          : 'border-teal-500/35 bg-[#0c1826]'
                      }`}
                    >
                      <span className="absolute left-1 top-0.5 text-[9px] font-extrabold leading-none text-teal-200/90">
                        {idx + 1}
                      </span>
                      {spriteUrl ? (
                        <img
                          src={spriteUrl}
                          alt={name}
                          className="h-9 w-9 object-contain"
                        />
                      ) : (
                        <span className="text-[10px] font-bold text-slate-300 truncate">
                          {name}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="sticky bottom-0 z-10 -mx-3 -mb-3 shrink-0 border-t border-teal-400/25 bg-[#0e1a2b] px-3 pt-2.5 pb-3">
            <button
              type="button"
              data-testid="scout-report-got-it"
              onClick={finishClose}
              className="min-h-[46px] w-full rounded-xl border-2 border-teal-300 bg-gradient-to-b from-teal-400 to-cyan-500 px-4 py-2.5 font-display text-base font-extrabold tracking-wide text-slate-950 shadow-lg hover:brightness-110 active:scale-[0.99] cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

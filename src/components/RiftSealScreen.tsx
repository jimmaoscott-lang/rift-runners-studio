import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, Gem, Mic, RotateCcw, Volume2 } from 'lucide-react';
import { LevelConfig } from '../data/level1';
import {
  RiftSealPassage,
  SealCheck,
  sealCheckChoices,
  sealCheckSet,
  SealLength,
  sealPay,
  sealReadResult,
  SealResult,
  sealSentences,
  sealTapSetResult,
  sealTokens,
} from '../data/riftSeal';
import { sound } from '../lib/audio';
import {
  canReadSealAloud,
  recordSealRead,
  SealReader,
  SealReadFailure,
  SealReadOutcome,
  SealReadResult,
  SealWordMark,
  startSealRead,
} from '../lib/sealReading';
import { logSealRead } from '../lib/teacherReport';

interface RiftSealScreenProps {
  level: LevelConfig;
  seal: RiftSealPassage;
  length: SealLength;
  spanishCaptions: boolean;
  onPayOnce: (amount: number) => boolean;
  onRecordMissed: (missed: string[]) => void;
  onBack: () => void;
  onContinue: () => void;
}

type SealStage =
  | 'ready'
  | 'aloud-starting'
  | 'aloud-recording'
  | 'aloud-checking'
  | 'aloud-result'
  | 'aloud-fallback'
  | 'tap-check'
  | 'tap-result';

interface AloudSummary {
  wordsRight: number;
  wordsTotal: number;
  sentences: SealWordMark[][];
  result: SealResult;
  speed: SealReadOutcome;
  paidAmount: number | null;
}

interface TapCheckState {
  checks: SealCheck[];
  index: number;
  choices: string[];
  picked: string | null;
  rightCount: number;
}

interface TapOutcome {
  right: number;
  total: number;
  result: SealResult;
  paidAmount: number | null;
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

function fallbackLines(why: SealReadFailure): { en: string; es: string; allowRetryAloud: boolean } | null {
  if (why === 'mic-blocked' || why === 'no-mic') {
    return {
      en: 'The microphone is not on. Read the Seal, then tap Done.',
      es: 'El micrófono no está encendido. Lee el Sello y luego toca Done.',
      allowRetryAloud: false,
    };
  }
  if (why === 'offline' || why === 'busy' || why === 'checker') {
    return {
      en: 'The checker is not answering. Read the Seal, then tap Done.',
      es: 'El verificador no responde. Lee el Sello y luego toca Done.',
      allowRetryAloud: false,
    };
  }
  if (why === 'quiet') {
    return {
      en: 'I did not hear a voice. Try again, or read it and tap Done.',
      es: 'No escuché una voz. Intenta otra vez, o léelo y toca Done.',
      allowRetryAloud: true,
    };
  }
  return null;
}

export const RiftSealScreen: React.FC<RiftSealScreenProps> = ({
  level,
  seal,
  length,
  spanishCaptions,
  onPayOnce,
  onRecordMissed,
  onBack,
  onContinue,
}) => {
  const sentences = useMemo(() => sealSentences(seal, length), [seal, length]);
  const sentenceTokens = useMemo(() => sentences.map((s) => sealTokens(s)), [sentences]);
  const canAloud = canReadSealAloud();

  const [stage, setStage] = useState<SealStage>('ready');
  const [activeSentenceIdx, setActiveSentenceIdx] = useState<number>(0);
  const [micLevel, setMicLevel] = useState<number>(0);
  const [aloudSummary, setAloudSummary] = useState<AloudSummary | null>(null);
  const [showAloudScore, setShowAloudScore] = useState(false);
  const [fallbackWhy, setFallbackWhy] = useState<SealReadFailure | null>(null);
  const [tapCheck, setTapCheck] = useState<TapCheckState | null>(null);
  const [tapOutcome, setTapOutcome] = useState<TapOutcome | null>(null);

  const [playingAll, setPlayingAll] = useState(false);
  const [speakingWordKey, setSpeakingWordKey] = useState<string | null>(null);

  const audioSeqRef = useRef(0);
  const readerRef = useRef<SealReader | null>(null);
  const mountedRef = useRef(true);
  const closingRef = useRef(false);

  const stopAudio = useCallback(() => {
    audioSeqRef.current += 1;
    setPlayingAll(false);
    setSpeakingWordKey(null);
    sound.stopSpeaking();
  }, []);

  const stopReader = useCallback(() => {
    const reader = readerRef.current;
    readerRef.current = null;
    if (reader) {
      reader.stop();
    }
    setMicLevel(0);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      closingRef.current = true;
      audioSeqRef.current += 1;
      sound.stopSpeaking();
      const reader = readerRef.current;
      readerRef.current = null;
      if (reader) {
        reader.stop();
      }
    };
  }, []);

  const handleCloseBack = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    stopAudio();
    stopReader();
    sound.sfx('tap');
    onBack();
  }, [onBack, stopAudio, stopReader]);

  const handleContinueClick = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    stopAudio();
    stopReader();
    sound.sfx('select');
    onContinue();
  }, [onContinue, stopAudio, stopReader]);

  const isRecordingMic = stage === 'aloud-starting' || stage === 'aloud-recording' || stage === 'aloud-checking';

  const handleTapWord = useCallback(
    (word: string, key: string | null) => {
      if (isRecordingMic) return;
      const mySeq = ++audioSeqRef.current;
      setPlayingAll(false);
      setSpeakingWordKey(key);
      void sound.speakWord(word).finally(() => {
        if (mountedRef.current && audioSeqRef.current === mySeq) {
          setSpeakingWordKey(null);
        }
      });
    },
    [isRecordingMic]
  );

  const handleHearPassage = useCallback(async () => {
    if (isRecordingMic) return;
    if (playingAll) {
      stopAudio();
      return;
    }
    const mySeq = ++audioSeqRef.current;
    setPlayingAll(true);
    for (let sIdx = 0; sIdx < sentenceTokens.length; sIdx++) {
      const toks = sentenceTokens[sIdx];
      for (let tIdx = 0; tIdx < toks.length; tIdx++) {
        const tok = toks[tIdx];
        if (!tok.word) continue;
        if (!mountedRef.current || audioSeqRef.current !== mySeq) return;
        setSpeakingWordKey(`${sIdx}-${tIdx}`);
        await sound.speakWord(tok.word);
        if (!mountedRef.current || audioSeqRef.current !== mySeq) return;
        await sleep(65);
      }
      if (sIdx < sentenceTokens.length - 1) {
        await sleep(160);
      }
    }
    if (mountedRef.current && audioSeqRef.current === mySeq) {
      setPlayingAll(false);
      setSpeakingWordKey(null);
    }
  }, [isRecordingMic, playingAll, sentenceTokens, stopAudio]);

  const handleStartReadAloud = useCallback(() => {
    stopAudio();
    stopReader();
    sound.sfx('tap');
    setFallbackWhy(null);
    setShowAloudScore(false);
    setActiveSentenceIdx(0);
    setMicLevel(0);
    setStage('aloud-starting');

    const reader = startSealRead(sentences, {
      onSentence: (index) => {
        if (!mountedRef.current || closingRef.current) return;
        setActiveSentenceIdx(index);
        setStage('aloud-recording');
      },
      onChecking: () => {
        if (!mountedRef.current || closingRef.current) return;
        setMicLevel(0);
        setStage('aloud-checking');
      },
      onLevel: (rms) => {
        if (!mountedRef.current || closingRef.current) return;
        setMicLevel(Math.min(1, Math.max(0, rms * 5.5)));
      },
      onDone: (r: SealReadResult) => {
        readerRef.current = null;
        if (!mountedRef.current || closingRef.current) return;
        setMicLevel(0);

        if (!r.ok) {
          if (r.why === 'stopped' || r.why === 'tap-only') {
            setFallbackWhy(null);
            setStage('ready');
            return;
          }
          setFallbackWhy(r.why);
          setStage('aloud-fallback');
          return;
        }

        const result = sealReadResult(r.wordsRight, r.wordsTotal);
        const speed = recordSealRead(seal.id, length, r);
        logSealRead({ passage: seal.id, length, mode: 'aloud', right: r.wordsRight, total: r.wordsTotal, wcpm: r.wcpm, missed: r.missed, cold: speed.isFirst }); // S-217, S-265
        const amount = sealPay(level, true, result);
        const paidNow = onPayOnce(amount);
        if (r.missed.length > 0) {
          onRecordMissed(r.missed);
        }
        setShowAloudScore(false);
        setAloudSummary({
          wordsRight: r.wordsRight,
          wordsTotal: r.wordsTotal,
          sentences: r.sentences,
          result,
          speed,
          paidAmount: paidNow ? amount : null,
        });
        setStage('aloud-result');
      },
    }, { phrase: true }); // S-510: keep the first word, as a phrase card does
    readerRef.current = reader;
  }, [length, level, onPayOnce, onRecordMissed, seal.id, sentences, stopAudio, stopReader]);

  const handleShowAloudScore = useCallback(() => {
    if (!aloudSummary || showAloudScore) return;
    sound.sfx(aloudSummary.result === 'full' ? 'select' : 'soft');
    setShowAloudScore(true);
  }, [aloudSummary, showAloudScore]);

  const handleNextSentence = useCallback(() => {
    sound.sfx('tap');
    readerRef.current?.next();
  }, []);

  const handleEnterTapCheck = useCallback(() => {
    stopAudio();
    stopReader();
    sound.sfx('tap');
    const checks = sealCheckSet(seal, length);
    if (checks.length === 0) return;
    const choices = sealCheckChoices(checks[0]);
    setTapCheck({ checks, index: 0, choices, picked: null, rightCount: 0 });
    setTapOutcome(null);
    setStage('tap-check');
  }, [length, seal, stopAudio, stopReader]);

  const handlePickTapChoice = useCallback(
    (choice: string) => {
      if (stage !== 'tap-check' || !tapCheck || tapCheck.picked !== null) return;
      stopAudio();
      const current = tapCheck.checks[tapCheck.index];
      if (!current) return;
      const firstPickRight = choice === current.key;
      sound.sfx(firstPickRight ? 'select' : 'soft');
      setTapCheck((prev) => {
        if (!prev || prev.picked !== null) return prev;
        return {
          ...prev,
          picked: choice,
          rightCount: prev.rightCount + (firstPickRight ? 1 : 0),
        };
      });
    },
    [stage, stopAudio, tapCheck]
  );

  const handleNextTapCheck = useCallback(() => {
    if (stage !== 'tap-check' || !tapCheck || tapCheck.picked === null) return;
    stopAudio();
    const nextIndex = tapCheck.index + 1;
    if (nextIndex < tapCheck.checks.length) {
      sound.sfx('tap');
      const nextChoices = sealCheckChoices(tapCheck.checks[nextIndex]);
      setTapCheck({
        ...tapCheck,
        index: nextIndex,
        choices: nextChoices,
        picked: null,
      });
      return;
    }

    const total = tapCheck.checks.length;
    const right = tapCheck.rightCount;
    const result = sealTapSetResult(right, total);
    logSealRead({ passage: seal.id, length, mode: 'tap', right, total, wcpm: null }); // S-217, S-299
    const amount = sealPay(level, false, result);
    const paidNow = onPayOnce(amount);
    sound.sfx(result === 'full' ? 'select' : 'soft');
    setTapOutcome({
      right,
      total,
      result,
      paidAmount: paidNow ? amount : null,
    });
    setStage('tap-result');
  }, [length, level, onPayOnce, seal.id, stage, stopAudio, tapCheck]);

  const currentTapCheck = tapCheck ? tapCheck.checks[tapCheck.index] ?? null : null;

  const checkSentenceTokens = useMemo(() => {
    if (!currentTapCheck) return [];
    const sentenceText = sentences[currentTapCheck.sentence] ?? sentences[0] ?? '';
    return sealTokens(sentenceText, currentTapCheck.key);
  }, [currentTapCheck, sentences]);

  const showWholePassage =
    stage === 'ready' ||
    stage === 'aloud-starting' ||
    stage === 'aloud-recording' ||
    stage === 'aloud-checking' ||
    stage === 'aloud-result' ||
    stage === 'aloud-fallback';

  // S-524: the text has its own scroll box, as in the Rift Scan. "More below" shows while there is more to read under the edge.
  const textBoxRef = useRef<HTMLDivElement | null>(null);
  const [moreBelow, setMoreBelow] = useState(false);
  const checkMore = useCallback(() => {
    const box = textBoxRef.current;
    setMoreBelow(Boolean(box) && box!.scrollHeight - box!.scrollTop - box!.clientHeight > 6);
  }, []);
  useEffect(() => {
    checkMore();
    const raf = window.requestAnimationFrame(checkMore);
    window.addEventListener('resize', checkMore);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', checkMore);
    };
  }, [stage, checkMore]);
  // S-524: the sentence to read comes into view, with the next one under it.
  useEffect(() => {
    const box = textBoxRef.current;
    if (!box || stage !== 'aloud-recording') return;
    const el = box.querySelector<HTMLElement>(`[data-testid="rift-seal-sentence-${activeSentenceIdx}"]`);
    if (el) box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight * 0.3;
    checkMore();
  }, [stage, activeSentenceIdx, checkMore]);

  const fallbackInfo = fallbackWhy ? fallbackLines(fallbackWhy) : null;
  const isLastSentence = activeSentenceIdx >= sentences.length - 1;

  return (
    <div
      data-testid="rift-seal-screen"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rift-seal-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#080c18]/92 p-3 sm:p-4 select-none"
    >
      <div className="flex w-full max-w-4xl max-h-[calc(100dvh-24px)] flex-col justify-between overflow-y-auto rounded-2xl border border-cyan-400/40 bg-[#10162b] px-5 py-4 sm:px-7 sm:py-5 text-slate-100 shadow-2xl">
        {/* Top bar: Title + Hear passage + Back */}
        <header className="flex items-center justify-between gap-4 border-b border-slate-700/70 pb-3 shrink-0">
          <div className="flex items-baseline gap-3 min-w-0">
            <span className="font-display text-sm font-bold tracking-wider text-cyan-300 uppercase whitespace-nowrap shrink-0">
              Rift Seal
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <h2
              id="rift-seal-heading"
              className="font-display text-lg sm:text-xl font-bold text-white truncate"
            >
              {seal.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {showWholePassage && !isRecordingMic && (
              <button
                type="button"
                data-testid="rift-seal-hear-all"
                onClick={() => void handleHearPassage()}
                aria-label={playingAll ? 'Stop hearing passage' : 'Hear passage'}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                  playingAll
                    ? 'border-cyan-300 bg-cyan-500/25 text-cyan-100'
                    : 'border-cyan-400/50 bg-[#182240] text-cyan-200 hover:border-cyan-300 hover:text-white'
                }`}
              >
                <Volume2 className="h-4 w-4 shrink-0" />
                <span>{playingAll ? 'Stop' : 'Hear passage'}</span>
              </button>
            )}

            <button
              type="button"
              data-testid="rift-seal-back"
              onClick={handleCloseBack}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-600/80 bg-[#171f36] px-3.5 py-2 text-sm font-semibold text-slate-200 hover:border-slate-400 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span>Back</span>
            </button>
          </div>
        </header>

        {/* Main reading area */}
        <main className={`my-3.5 flex-1 flex flex-col justify-center ${showWholePassage ? 'min-h-[190px]' : ''}`}>
          {showWholePassage && (
            <div ref={textBoxRef} onScroll={checkMore} data-testid="rift-seal-text" className="min-h-0 overflow-y-auto rounded-xl border border-slate-700/80 bg-[#161e38] px-5 py-3.5 sm:px-6 sm:py-4 space-y-1.5">
              {sentenceTokens.map((toks, sIdx) => {
                const isLit = stage === 'aloud-recording' && sIdx === activeSentenceIdx;
                const isDim = stage === 'aloud-recording' && sIdx !== activeSentenceIdx;
                const marks =
                  stage === 'aloud-result' && showAloudScore ? aloudSummary?.sentences[sIdx] : undefined;
                let wordCounter = 0;

                return (
                  <p
                    key={sIdx}
                    data-testid={`rift-seal-sentence-${sIdx}`}
                    className={`font-reading text-[24px] xl:text-[26px] font-semibold leading-[1.42] rounded-lg px-2.5 py-1 transition-opacity duration-150 ${
                      isLit
                        ? 'bg-cyan-500/15 ring-1 ring-cyan-300/60 text-white opacity-100'
                        : isDim
                        ? 'text-slate-300 opacity-30'
                        : 'text-white opacity-100'
                    }`}
                  >
                    {toks.map((tok, tIdx) => {
                      if (tok.word === null) {
                        const prevTok = tIdx > 0 ? toks[tIdx - 1] : null;
                        if (prevTok && prevTok.word !== null && splitTrailingMarks(tok.text)) {
                          return null;
                        }
                        return <span key={tIdx}>{tok.text}</span>;
                      }

                      const currentWordIdx = wordCounter++;
                      const wordMark = marks?.[currentWordIdx];
                      const isMissed = stage === 'aloud-result' && showAloudScore && wordMark && !wordMark.ok;
                      const key = `${sIdx}-${tIdx}`;
                      const isSpeaking = speakingWordKey === key;
                      const nextTok = toks[tIdx + 1];
                      const trailing =
                        nextTok && nextTok.word === null ? splitTrailingMarks(nextTok.text) : null;

                      const wordNode = isRecordingMic ? (
                        <span className="inline px-0.5">{tok.text}</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleTapWord(tok.word!, key)}
                          className={`inline rounded-md px-1 py-0.5 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                            isSpeaking
                              ? 'bg-cyan-400/35 text-cyan-100 ring-1 ring-cyan-300'
                              : isMissed
                              ? 'text-amber-300 underline decoration-amber-300 decoration-2 underline-offset-4 hover:bg-amber-400/20'
                              : 'text-white hover:bg-cyan-400/20 hover:text-cyan-100'
                          }`}
                        >
                          {tok.text}
                        </button>
                      );

                      if (trailing) {
                        return (
                          <React.Fragment key={tIdx}>
                            <span className="whitespace-nowrap">
                              {wordNode}
                              {trailing.marks}
                            </span>
                            {trailing.rest ? <span>{trailing.rest}</span> : null}
                          </React.Fragment>
                        );
                      }

                      return <React.Fragment key={tIdx}>{wordNode}</React.Fragment>;
                    })}
                  </p>
                );
              })}
              {moreBelow && (
                <div className="pointer-events-none sticky -bottom-3.5 sm:-bottom-4 inset-x-0 !-mt-10 flex h-10 items-end justify-center bg-gradient-to-t from-[#161e38] via-[#161e38]/90 to-transparent pb-1 select-none" data-testid="rift-seal-more">
                  <span className="text-sm font-bold tracking-wide text-cyan-200">More below ↓</span>
                </div>
              )}
            </div>
          )}

          {/* Tap path: missing word checks (S-299: all checks one at a time in reading order) */}
          {(stage === 'tap-check' || stage === 'tap-result') && tapCheck && currentTapCheck && (
            <div className="space-y-4">
              {stage === 'tap-check' && (
                <div>
                  <p
                    data-testid="rift-seal-question-counter"
                    className="font-reading font-tabular text-sm font-bold tracking-wide text-cyan-200 uppercase"
                  >
                    Question {tapCheck.index + 1} of {tapCheck.checks.length}
                  </p>
                  {spanishCaptions && (
                    <p className="mt-0.5 font-reading font-tabular text-xs text-cyan-200/90">
                      Pregunta {tapCheck.index + 1} de {tapCheck.checks.length}
                    </p>
                  )}
                </div>
              )}

              <div className="rounded-xl border border-slate-700/80 bg-[#161e38] px-6 py-5">
                <p
                  data-testid="rift-seal-check-sentence"
                  className="font-reading text-[24px] xl:text-[26px] font-semibold leading-[1.5] text-white"
                >
                  {checkSentenceTokens.map((tok, tIdx) => {
                    if (tok.word === null) {
                      const prevTok = tIdx > 0 ? checkSentenceTokens[tIdx - 1] : null;
                      if (prevTok && prevTok.word !== null && splitTrailingMarks(tok.text)) {
                        return null;
                      }
                      return <span key={tIdx}>{tok.text}</span>;
                    }

                    const nextTok = checkSentenceTokens[tIdx + 1];
                    const trailing =
                      nextTok && nextTok.word === null ? splitTrailingMarks(nextTok.text) : null;

                    let wordNode: React.ReactNode;
                    if (stage === 'tap-check' && tapCheck.picked === null && tok.hidden) {
                      wordNode = (
                        <span
                          data-testid="rift-seal-blank"
                          aria-label="missing word"
                          className="mx-1 inline-flex min-w-[5.5rem] items-center justify-center rounded-lg border-2 border-dashed border-amber-300 bg-amber-400/15 px-3 py-0.5 align-baseline text-amber-200 tracking-widest"
                        >
                          _____
                        </span>
                      );
                    } else if (tok.hidden && tapCheck.picked !== null) {
                      const pickedRight = tapCheck.picked === currentTapCheck.key;
                      wordNode = (
                        <button
                          type="button"
                          data-testid="rift-seal-filled-word"
                          onClick={() => handleTapWord(tok.word!, `check-${tIdx}`)}
                          className={`mx-1 inline-flex items-center gap-1 rounded-lg border-2 px-2 py-0.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                            pickedRight
                              ? 'border-emerald-300 bg-emerald-500/20 text-emerald-100'
                              : 'border-amber-300 bg-amber-500/20 text-amber-100'
                          }`}
                        >
                          {pickedRight && (
                            <CheckCircle2
                              aria-hidden="true"
                              className="h-5 w-5 shrink-0 text-emerald-300"
                            />
                          )}
                          <span>{tok.text}</span>
                        </button>
                      );
                    } else {
                      const key = `check-${tIdx}`;
                      const isSpeaking = speakingWordKey === key;
                      wordNode = (
                        <button
                          type="button"
                          onClick={() => handleTapWord(tok.word!, key)}
                          className={`inline rounded-md px-1 py-0.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                            isSpeaking
                              ? 'bg-cyan-400/35 text-cyan-100 ring-1 ring-cyan-300'
                              : 'text-white hover:bg-cyan-400/20 hover:text-cyan-100'
                          }`}
                        >
                          {tok.text}
                        </button>
                      );
                    }

                    if (trailing) {
                      return (
                        <React.Fragment key={tIdx}>
                          <span className="whitespace-nowrap">
                            {wordNode}
                            {trailing.marks}
                          </span>
                          {trailing.rest ? <span>{trailing.rest}</span> : null}
                        </React.Fragment>
                      );
                    }

                    return <React.Fragment key={tIdx}>{wordNode}</React.Fragment>;
                  })}
                </p>
              </div>

              {stage === 'tap-check' && (
                <div className="space-y-3">
                  <div>
                    <p className="font-reading text-base font-semibold text-slate-100">
                      Tap the missing word.
                    </p>
                    {spanishCaptions && (
                      <p className="mt-0.5 font-reading text-sm text-cyan-200/90">
                        Toca la palabra que falta.
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {tapCheck.choices.map((choice) => {
                      const locked = tapCheck.picked !== null;
                      const isCorrectChoice = locked && choice === currentTapCheck.key;
                      const pickedRight = locked && tapCheck.picked === currentTapCheck.key;
                      return (
                        <div key={choice} className="flex items-stretch gap-2">
                          <button
                            type="button"
                            disabled={locked}
                            data-testid={`rift-seal-choice-${choice}`}
                            onClick={() => handlePickTapChoice(choice)}
                            className={`flex-1 min-h-[52px] rounded-xl border px-4 py-2.5 text-left font-reading text-xl font-bold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                              !locked
                                ? 'border-cyan-400/50 bg-[#1a2342] text-white hover:border-cyan-300 hover:bg-[#222f58] cursor-pointer'
                                : isCorrectChoice && pickedRight
                                ? 'border-emerald-300 bg-emerald-500/20 text-emerald-100 cursor-default'
                                : isCorrectChoice
                                ? 'border-amber-300 bg-amber-500/20 text-amber-100 cursor-default'
                                : 'border-slate-700/80 bg-[#141b33] text-slate-400 cursor-default'
                            }`}
                          >
                            {choice}
                          </button>
                          <button
                            type="button"
                            aria-label={`Hear ${choice}`}
                            onClick={() => handleTapWord(choice, null)}
                            className="flex h-[52px] w-[48px] shrink-0 items-center justify-center rounded-xl border border-slate-600/80 bg-[#161e38] text-cyan-200 hover:border-cyan-300 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                          >
                            <Volume2 className="h-4 w-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>

        {/* Bottom action / feedback bar */}
        <footer className="border-t border-slate-700/70 pt-3.5 shrink-0">
          {/* Ready state */}
          {stage === 'ready' && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                {canAloud ? (
                  <>
                    <p className="font-reading text-sm font-medium text-slate-300">
                      Tap any word to hear it, or read the passage aloud.
                    </p>
                    {spanishCaptions && (
                      <p className="mt-0.5 font-reading text-xs text-cyan-200/90">
                        Toca cualquier palabra para oírla, o lee el pasaje en voz alta.
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <p className="font-reading text-base font-semibold text-white">
                      Read the Seal. Then tap Done.
                    </p>
                    {spanishCaptions && (
                      <p className="mt-0.5 font-reading text-sm text-cyan-200/90">
                        Lee el Sello. Luego toca Done.
                      </p>
                    )}
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {canAloud ? (
                  <>
                    <button
                      type="button"
                      data-testid="rift-seal-read-aloud"
                      onClick={handleStartReadAloud}
                      className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-cyan-400 px-5 py-2.5 font-reading text-base font-bold text-slate-950 hover:bg-cyan-300 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <Mic className="h-4 w-4 shrink-0" />
                      <span>Read it aloud</span>
                    </button>
                    <button
                      type="button"
                      data-testid="rift-seal-done"
                      onClick={handleEnterTapCheck}
                      className="inline-flex min-h-[46px] items-center rounded-xl border border-slate-500/80 bg-[#182240] px-4 py-2.5 font-reading text-sm font-semibold text-slate-100 hover:border-cyan-300 hover:text-white active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                    >
                      Read it, then tap Done
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    data-testid="rift-seal-done"
                    onClick={handleEnterTapCheck}
                    className="inline-flex min-h-[46px] items-center rounded-xl bg-amber-400 px-6 py-2.5 font-reading text-base font-bold text-slate-950 hover:bg-amber-300 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    Done
                  </button>
                )}
              </div>
            </div>
          )}

          {/* S-599: the tap opens the mic. Get ready shows until the mic is really on. */}
          {stage === 'aloud-starting' && (
            <div data-testid="rift-seal-get-ready" role="status" className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-amber-200">
                <Mic className="h-5 w-5 shrink-0" />
                <div>
                  <p className="font-reading text-base font-semibold">Get ready. The mic is opening.</p>
                  {spanishCaptions && (
                    <p className="font-reading text-sm text-cyan-200/90">Prepárate. El micrófono se está abriendo.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Active sentence recording */}
          {stage === 'aloud-recording' && (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center gap-3">
                  <Mic className="h-4 w-4 text-cyan-300 shrink-0" />
                  <p className="font-reading text-base font-semibold text-white">
                    {activeSentenceIdx === 0 ? 'Read the lit sentence now. Then tap Next.' : 'Read the lit sentence. Then tap Next.'}
                  </p>
                </div>
                {spanishCaptions && (
                  <p className="font-reading text-sm text-cyan-200/90">
                    {activeSentenceIdx === 0 ? 'Lee ahora la oración iluminada. Luego toca Next.' : 'Lee la oración iluminada. Luego toca Next.'}
                  </p>
                )}
                <div className="flex items-center gap-3 pt-0.5">
                  <span className="font-tabular text-xs font-medium text-slate-400">
                    Sentence {activeSentenceIdx + 1} of {sentences.length}
                  </span>
                  <div
                    aria-hidden="true"
                    className="h-2 w-36 overflow-hidden rounded-full bg-slate-800"
                  >
                    <div
                      className="h-full w-full origin-left bg-cyan-400 transition-transform duration-75"
                      style={{ transform: `scaleX(${Math.max(0.04, micLevel)})` }}
                    />
                  </div>
                </div>
              </div>

              <button
                type="button"
                data-testid="rift-seal-next"
                onClick={handleNextSentence}
                className="inline-flex min-h-[48px] min-w-[132px] items-center justify-center rounded-xl bg-amber-400 px-6 py-2.5 font-reading text-base font-bold text-slate-950 hover:bg-amber-300 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {isLastSentence ? 'Finish' : 'Next'}
              </button>
            </div>
          )}

          {/* Checking read */}
          {stage === 'aloud-checking' && (
            <div className="flex items-center justify-between gap-4 py-1">
              <p className="font-reading text-base font-semibold text-cyan-200">
                Checking your read...
              </p>
            </div>
          )}

          {/* Read aloud result (S-298: private until the student taps Show my score) */}
          {stage === 'aloud-result' && aloudSummary && (
            <div className="flex flex-wrap items-end justify-between gap-4">
              {!showAloudScore ? (
                <div className="min-w-0 flex-1 space-y-0.5 self-center">
                  <h3
                    data-testid="rift-seal-closed-heading"
                    className="font-reading text-lg font-bold text-white"
                  >
                    Seal closed
                  </h3>
                  {spanishCaptions && (
                    <p className="font-reading text-xs text-cyan-200/90">Sello cerrado</p>
                  )}
                </div>
              ) : (
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-reading text-base font-bold text-white">
                    <span data-testid="rift-seal-words-right" className="font-tabular">
                      Words right: {aloudSummary.wordsRight} of {aloudSummary.wordsTotal}
                    </span>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span data-testid="rift-seal-speed" className="font-tabular text-cyan-100">
                      {aloudSummary.speed.isFirst
                        ? `First read: ${aloudSummary.speed.baseline.wcpm} words a minute`
                        : `First read: ${aloudSummary.speed.baseline.wcpm}. This read: ${aloudSummary.speed.last.wcpm} (${
                            aloudSummary.speed.change >= 0
                              ? `+${aloudSummary.speed.change}`
                              : `${aloudSummary.speed.change}`
                          })`}
                    </span>
                    {aloudSummary.speed.isBest && !aloudSummary.speed.isFirst && (
                      <>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                        <span className="font-semibold text-emerald-300">New personal best!</span>
                      </>
                    )}
                  </div>

                  {spanishCaptions && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-reading text-xs text-cyan-200/90">
                      <span className="font-tabular">
                        Palabras correctas: {aloudSummary.wordsRight} / {aloudSummary.wordsTotal}
                      </span>
                      <span aria-hidden="true" className="text-slate-600">
                        ·
                      </span>
                      <span className="font-tabular">
                        {aloudSummary.speed.isFirst
                          ? `Primera lectura: ${aloudSummary.speed.baseline.wcpm}`
                          : `Primera lectura: ${aloudSummary.speed.baseline.wcpm}. Esta lectura: ${aloudSummary.speed.last.wcpm} (${
                              aloudSummary.speed.change >= 0
                                ? `+${aloudSummary.speed.change}`
                                : `${aloudSummary.speed.change}`
                            })`}
                      </span>
                      {aloudSummary.speed.isBest && !aloudSummary.speed.isFirst && (
                        <>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span className="font-semibold text-emerald-300">¡Nuevo récord personal!</span>
                        </>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-sm">
                    {aloudSummary.paidAmount !== null ? (
                      <span
                        data-testid="rift-seal-pay"
                        className="inline-flex items-center gap-1.5 font-reading font-bold text-emerald-300"
                      >
                        <Gem className="h-4 w-4 shrink-0" />
                        +{aloudSummary.paidAmount} Rift Seal
                      </span>
                    ) : (
                      <span
                        data-testid="rift-seal-pay"
                        className="font-reading font-medium text-slate-300"
                      >
                        Practice read. No crystals.
                      </span>
                    )}

                    {aloudSummary.result === 'help' && (
                      <>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                        <span className="font-reading font-medium text-amber-200">
                          Tap the amber words to hear them. Then read it again.
                        </span>
                      </>
                    )}
                  </div>

                  {aloudSummary.result === 'help' && spanishCaptions && (
                    <p className="font-reading text-xs text-cyan-200/90">
                      Toca las palabras en ámbar para oírlas. Luego léelo otra vez.
                    </p>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {!showAloudScore && (
                  <button
                    type="button"
                    data-testid="rift-seal-show-score"
                    onClick={handleShowAloudScore}
                    className="inline-flex min-h-[46px] flex-col items-center justify-center rounded-xl border border-cyan-400/70 bg-cyan-500/20 px-4 py-2 font-reading text-sm font-bold text-cyan-100 hover:border-cyan-300 hover:bg-cyan-500/30 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                  >
                    <span>Show my score</span>
                    {spanishCaptions && (
                      <span className="text-[11px] font-medium text-cyan-200/90 leading-tight">
                        Ver mi resultado
                      </span>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  data-testid="rift-seal-read-again"
                  onClick={handleStartReadAloud}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-500/80 bg-[#182240] px-4 py-2.5 font-reading text-sm font-semibold text-slate-100 hover:border-cyan-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  <RotateCcw className="h-4 w-4 shrink-0" />
                  <span>Read it again</span>
                </button>
                <button
                  type="button"
                  data-testid="rift-seal-continue"
                  onClick={handleContinueClick}
                  className="inline-flex min-h-[46px] items-center rounded-xl bg-emerald-400 px-6 py-2.5 font-reading text-base font-bold text-slate-950 hover:bg-emerald-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  Continue
                </button>
              </div>
            </div>
          )}

          {/* Read aloud fallback (mic blocked / offline / busy / quiet) */}
          {stage === 'aloud-fallback' && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                {fallbackInfo && (
                  <>
                    <p
                      role="status"
                      data-testid="rift-seal-fallback-msg"
                      className="font-reading text-base font-semibold text-amber-200"
                    >
                      {fallbackInfo.en}
                    </p>
                    {spanishCaptions && (
                      <p className="mt-0.5 font-reading text-sm text-cyan-200/90">
                        {fallbackInfo.es}
                      </p>
                    )}
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {fallbackInfo?.allowRetryAloud && (
                  <button
                    type="button"
                    data-testid="rift-seal-read-aloud"
                    onClick={handleStartReadAloud}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-cyan-400/70 bg-[#182240] px-4 py-2.5 font-reading text-sm font-bold text-cyan-100 hover:border-cyan-300 hover:text-white transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                  >
                    <Mic className="h-4 w-4 shrink-0" />
                    <span>Read it aloud</span>
                  </button>
                )}
                <button
                  type="button"
                  data-testid="rift-seal-done"
                  onClick={handleEnterTapCheck}
                  className="inline-flex min-h-[46px] items-center rounded-xl bg-amber-400 px-6 py-2.5 font-reading text-base font-bold text-slate-950 hover:bg-amber-300 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  Done
                </button>
              </div>
            </div>
          )}

          {/* Tap check footer hint & Next / See result button */}
          {stage === 'tap-check' && tapCheck && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-400">
                Tap any word or speaker button to hear it.
              </span>
              {tapCheck.picked !== null && (
                <button
                  type="button"
                  data-testid="rift-seal-tap-next"
                  onClick={handleNextTapCheck}
                  className="inline-flex min-h-[46px] flex-col items-center justify-center rounded-xl bg-amber-400 px-6 py-2 font-reading text-base font-bold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <span>
                    {tapCheck.index < tapCheck.checks.length - 1 ? 'Next' : 'See result'}
                  </span>
                  {spanishCaptions && (
                    <span className="text-[11px] font-semibold text-slate-900/90 leading-tight">
                      {tapCheck.index < tapCheck.checks.length - 1 ? 'Siguiente' : 'Ver resultado'}
                    </span>
                  )}
                </button>
              )}
            </div>
          )}

          {/* Tap result */}
          {stage === 'tap-result' && tapOutcome && (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span
                    data-testid="rift-seal-tap-score"
                    className="font-reading font-tabular text-lg font-bold text-white"
                  >
                    {tapOutcome.right} of {tapOutcome.total} right
                  </span>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <div
                    role="status"
                    data-testid="rift-seal-pay"
                    className={`inline-flex items-center gap-2 font-reading text-lg font-bold ${
                      tapOutcome.result === 'full' ? 'text-emerald-300' : 'text-amber-200'
                    }`}
                  >
                    {tapOutcome.result === 'full' ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />
                    ) : (
                      <Gem className="h-5 w-5 shrink-0 text-amber-300" />
                    )}
                    <span>
                      {tapOutcome.paidAmount !== null
                        ? `+${tapOutcome.paidAmount} Rift Seal`
                        : 'Practice read. No crystals.'}
                    </span>
                  </div>
                </div>
                {spanishCaptions && (
                  <p className="font-reading font-tabular text-xs text-cyan-200/90">
                    {tapOutcome.right} de {tapOutcome.total} correctas
                  </p>
                )}
              </div>

              <button
                type="button"
                data-testid="rift-seal-continue"
                onClick={handleContinueClick}
                className="inline-flex min-h-[46px] items-center rounded-xl bg-emerald-400 px-6 py-2.5 font-reading text-base font-bold text-slate-950 hover:bg-emerald-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                Continue
              </button>
            </div>
          )}
        </footer>
      </div>
    </div>
  );
};

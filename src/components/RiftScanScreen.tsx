import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Mic, Volume2 } from 'lucide-react';
import type { PatternKey } from '../data/level1';
import { sealTokens } from '../data/riftSeal';
import { sound } from '../lib/audio';
import type { StoredProgress } from '../lib/metrics';
import {
  answerQuestion,
  answerWord,
  cancelTeacherScan,
  createScanFor,
  scanPartInfo,
  currentPassage,
  currentQuestion,
  currentWord,
  finishRiftScan,
  listenOutcome,
  markHeard,
  passageRead,
  questionChoices,
  SCAN_TEXT,
  scanProgress,
  ScanState,
  wordChoices,
} from '../lib/riftScan';
import {
  canReadSealAloud,
  SealReader,
  SealReadResult,
  startSealRead,
} from '../lib/sealReading';
import { speech } from '../lib/speech';
import type { CheckerId } from '../lib/teacherReport';

interface RiftScanScreenProps {
  reason: string;
  levelDifficultyStars: StoredProgress['levelDifficultyStars'];
  /** S-261: battles played (progress.wins + progress.losses), saved with each baseline part. */
  battlesPlayed: number;
  spanishCaptions: boolean;
  teacherMode: boolean;
  onComplete: () => void;
  onTeacherEnd: () => void;
}

type StoryStage = 'ready' | 'starting' | 'recording' | 'checking';

interface RenderChunk {
  word: string | null;
  wordText: string;
  trailingPunct: string;
  afterText: string;
}

function buildRenderChunks(tokens: ReturnType<typeof sealTokens>): RenderChunk[] {
  const chunks: RenderChunk[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok.word !== null) {
      let trailingPunct = '';
      let afterText = '';
      const next = tokens[i + 1];
      if (next && next.word === null) {
        const match = next.text.match(/^([.,?!:]+)(.*)$/);
        if (match) {
          trailingPunct = match[1];
          afterText = match[2];
          i += 1;
        }
      }
      chunks.push({
        word: tok.word,
        wordText: tok.text,
        trailingPunct,
        afterText,
      });
    } else {
      chunks.push({
        word: null,
        wordText: tok.text,
        trailingPunct: '',
        afterText: '',
      });
    }
  }
  return chunks;
}

function speakPhraseByWords(text: string): void {
  const words = text.toLowerCase().match(/[a-z]+/g) || [];
  if (words.length === 0) return;
  const steps: Array<{ word?: string; pause?: number }> = [];
  words.forEach((w, idx) => {
    if (idx > 0) steps.push({ pause: 35 });
    steps.push({ word: w });
  });
  void sound.speakSequence(steps);
}

export const RiftScanScreen: React.FC<RiftScanScreenProps> = ({
  reason,
  levelDifficultyStars,
  battlesPlayed,
  spanishCaptions,
  teacherMode,
  onComplete,
  onTeacherEnd,
}) => {
  const [started, setStarted] = useState(false);
  const [scan, setScan] = useState<ScanState>(() => createScanFor(reason));

  // Word check state
  const [forceTapForWord, setForceTapForWord] = useState(false);
  // S-340: how many times the mic gave no usable answer on this word. At 2 the tap choices show.
  const againCountRef = useRef(0);
  // S-573: the mic is cold for the first spoken word of a part and can cut its start off. A first word that does not
  // match gets one free redo, so a right reading is never counted wrong because of the mic.
  const coldMicRef = useRef(true);
  const [selectedWordChoiceIdx, setSelectedWordChoiceIdx] = useState<number | null>(null);
  const [wordListening, setWordListening] = useState(false);
  const [wordMicLevel, setWordMicLevel] = useState(0);
  const [againNotice, setAgainNotice] = useState(false);
  const [gotItActive, setGotItActive] = useState(false);

  // Story state
  const [storyForceTap, setStoryForceTap] = useState(false);
  const [storyMicFailed, setStoryMicFailed] = useState(false);
  const [storyStage, setStoryStage] = useState<StoryStage>('ready');
  const [activeSentenceIdx, setActiveSentenceIdx] = useState(0);
  const [storyMicLevel, setStoryMicLevel] = useState(0);
  const [storyHasMoreBelow, setStoryHasMoreBelow] = useState(false);

  // Question state
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);

  // Word highlight when tapping words in story or questions
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);

  const mountedRef = useRef(true);
  const finishedRef = useRef(false);
  const gotItTimerRef = useRef<number | null>(null);
  const readerRef = useRef<SealReader | null>(null);
  const speakSeqRef = useRef(0);
  const storyBoxRef = useRef<HTMLDivElement | null>(null);
  const sentenceRefs = useRef<Array<HTMLParagraphElement | null>>([]);

  const stopReader = useCallback(() => {
    const reader = readerRef.current;
    readerRef.current = null;
    if (reader) {
      reader.stop();
    }
    setStoryMicLevel(0);
  }, []);

  const clearGotItTimer = useCallback(() => {
    if (gotItTimerRef.current !== null) {
      window.clearTimeout(gotItTimerRef.current);
      gotItTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearGotItTimer();
      const reader = readerRef.current;
      readerRef.current = null;
      if (reader) {
        reader.stop();
      }
      sound.stopSpeaking();
      sound.duck(0);
    };
  }, [clearGotItTimer]);

  // As soon as phase reaches "done", save and queue the scan record once (before any button press).
  useEffect(() => {
    if (started && scan.phase === 'done' && !finishedRef.current) {
      finishedRef.current = true;
      finishRiftScan(scan, levelDifficultyStars, new Date(), battlesPlayed);
    }
  }, [started, scan, levelDifficultyStars, battlesPlayed]);

  // Reset per-word UI state when advancing to a new word.
  useEffect(() => {
    setForceTapForWord(false);
    againCountRef.current = 0;
    setSelectedWordChoiceIdx(null);
    setAgainNotice(false);
    setWordMicLevel(0);
  }, [scan.wordIndex, scan.phase]);

  // Reset per-story UI state when entering a new story.
  useEffect(() => {
    if (scan.phase === 'read') {
      stopReader();
      setStoryForceTap(false);
      setStoryMicFailed(false);
      setStoryStage('ready');
      setActiveSentenceIdx(0);
      setStoryMicLevel(0);
      sentenceRefs.current = [];
      if (storyBoxRef.current) {
        storyBoxRef.current.scrollTop = 0;
      }
    }
  }, [scan.passageIndex, scan.phase, stopReader]);

  // Reset per-question UI state when advancing to a new question.
  useEffect(() => {
    setSelectedAnswer(null);
  }, [scan.passageIndex, scan.questionIndex, scan.phase]);

  const word = currentWord(scan);
  const passage = currentPassage(scan);
  const question = currentQuestion(scan);

  const wordTapChoices = useMemo(() => {
    if (scan.phase !== 'words' || !word) return [];
    return wordChoices(word);
  }, [scan.phase, scan.wordIndex, word]);

  const passageSentenceChunks = useMemo(() => {
    if (!passage) return [];
    return passage.sentences.map((s) => buildRenderChunks(sealTokens(s)));
  }, [passage]);

  const questionTextChunks = useMemo(() => {
    if (!question) return [];
    return buildRenderChunks(sealTokens(question.q));
  }, [question]);

  const shuffledQuestionChoices = useMemo(() => {
    if (scan.phase !== 'questions' || !question) return [];
    return questionChoices(question);
  }, [scan.phase, scan.passageIndex, scan.questionIndex, question]);

  const progressPct = started ? Math.round(scanProgress(scan) * 100) : 0;

  const scheduleGotItAdvance = useCallback(
    (advance: () => void) => {
      clearGotItTimer();
      setGotItActive(true);
      gotItTimerRef.current = window.setTimeout(() => {
        gotItTimerRef.current = null;
        if (!mountedRef.current) return;
        setGotItActive(false);
        advance();
      }, 800);
    },
    [clearGotItTimer]
  );

  const handleTapStoryOrQuestionWord = useCallback((w: string, key: string) => {
    const seq = ++speakSeqRef.current;
    setSpeakingKey(key);
    void sound.speakWord(w).finally(() => {
      if (mountedRef.current && speakSeqRef.current === seq) {
        setSpeakingKey(null);
      }
    });
  }, []);

  const handleStartScan = () => {
    sound.stopSpeaking();
    sound.sfx('select');
    setScan(createScanFor(reason));
    setStarted(true);
  };

  const handleTeacherEndClick = () => {
    cancelTeacherScan();
    clearGotItTimer();
    stopReader();
    sound.stopSpeaking();
    sound.duck(0);
    sound.sfx('tap');
    onTeacherEnd();
  };

  // Word check: speaker on current word
  const handleHearCurrentWord = () => {
    if (!word || wordListening || gotItActive) return;
    setScan((prev) => markHeard(prev));
    void sound.speakWord(word.entry.w);
  };

  // Word check: mic path
  const canUseMicForWord =
    scan.phase === 'words' &&
    word !== null &&
    !forceTapForWord &&
    speech.usable() &&
    !speech.isTapOnly() &&
    speech.canCheck(word.entry);

  const handleListenWord = async () => {
    if (!word || gotItActive) return;
    if (wordListening) {
      speech.submitNow();
      return;
    }
    sound.stopSpeaking();
    setAgainNotice(false);
    setWordListening(true);
    setWordMicLevel(0);
    sound.duck(2);
    try {
      const result = await speech.listen(
        {
          ...word.entry,
          pattern: word.pattern as PatternKey,
        },
        {
          approvedFitsOnly: true, // S-602: a fit the student saved does not count here until a teacher approves it
          onLevel: (lvl) => {
            if (mountedRef.current) setWordMicLevel(lvl);
          },
        }
      );
      if (!mountedRef.current) return;
      const out = listenOutcome(result.outcome);
      const coldMiss = coldMicRef.current && out === 'wrong';
      if (out === 'right' || out === 'wrong') coldMicRef.current = false;
      if (coldMiss) {
        sound.sfx('tap');
        setAgainNotice(true);
      } else if (out === 'right' || out === 'wrong') {
        const checker: CheckerId =
          result.engine === 'azure'
            ? 'azure'
            : result.engine === 'chrome'
            ? 'chrome'
            : 'tap';
        sound.sfx('tap');
        scheduleGotItAdvance(() => {
          setScan((prev) =>
            answerWord(prev, {
              right: out === 'right',
              how: 'said',
              checker,
            })
          );
        });
      } else if (out === 'again') {
        sound.sfx('tap');
        againCountRef.current += 1;
        if (againCountRef.current >= 2) {
          // S-340: speech is never required. After two tries with no usable answer, show the tap choices.
          setForceTapForWord(true);
        } else {
          setAgainNotice(true);
        }
      } else {
        setForceTapForWord(true);
      }
    } finally {
      sound.duck(0);
      if (mountedRef.current) {
        setWordListening(false);
        setWordMicLevel(0);
      }
    }
  };

  // Word check: tap path
  const handleSelectWordChoice = (idx: number) => {
    if (gotItActive || idx < 0 || idx >= wordTapChoices.length) return;
    setSelectedWordChoiceIdx(idx);
    sound.sfx('tap');
    void sound.speakWord(wordTapChoices[idx]);
  };

  const handleSubmitWordTap = () => {
    if (!word || gotItActive || selectedWordChoiceIdx === null) return;
    const picked = wordTapChoices[selectedWordChoiceIdx];
    if (!picked) return;
    sound.stopSpeaking();
    sound.sfx('tap');
    scheduleGotItAdvance(() => {
      setScan((prev) =>
        answerWord(prev, {
          right: picked === word.entry.w,
          how: 'tap',
          checker: 'tap',
          picked,
        })
      );
    });
  };

  // Stories: aloud vs tap path
  const useAloudStory = scan.phase === 'read' && !storyForceTap && canReadSealAloud();

  const updateStoryMoreBelow = useCallback(() => {
    const box = storyBoxRef.current;
    if (!box) {
      setStoryHasMoreBelow(false);
      return;
    }
    setStoryHasMoreBelow(box.scrollHeight - box.scrollTop - box.clientHeight > 4);
  }, []);

  // Recalculate "More below" when the passage changes, layout shifts, or window resizes.
  useEffect(() => {
    if (!started || scan.phase !== 'read' || !passage) {
      setStoryHasMoreBelow(false);
      return;
    }
    updateStoryMoreBelow();
    const raf = window.requestAnimationFrame(updateStoryMoreBelow);
    window.addEventListener('resize', updateStoryMoreBelow);
    const box = storyBoxRef.current;
    let ro: ResizeObserver | null = null;
    if (box && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateStoryMoreBelow);
      ro.observe(box);
    }
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', updateStoryMoreBelow);
      ro?.disconnect();
    };
  }, [started, scan.phase, scan.passageIndex, passage, storyMicFailed, useAloudStory, storyStage, updateStoryMoreBelow]);

  // Keep the lit sentence visible inside the story box on the read-aloud path.
  useEffect(() => {
    if (!started || scan.phase !== 'read' || !useAloudStory || storyStage !== 'recording') {
      return;
    }
    const box = storyBoxRef.current;
    const el = sentenceRefs.current[activeSentenceIdx];
    if (!box || !el) return;
    const boxRect = box.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const topPad = 8;
    const bottomPad = 44;
    if (elRect.top < boxRect.top + topPad) {
      box.scrollTop += elRect.top - boxRect.top - topPad;
    } else if (elRect.bottom > boxRect.bottom - bottomPad) {
      box.scrollTop += elRect.bottom - boxRect.bottom + bottomPad;
    }
    updateStoryMoreBelow();
  }, [started, scan.phase, scan.passageIndex, useAloudStory, storyStage, activeSentenceIdx, updateStoryMoreBelow]);

  const handleStartStoryAloud = () => {
    if (!passage || storyStage !== 'ready') return;
    sound.stopSpeaking();
    stopReader();
    sound.sfx('tap');
    setActiveSentenceIdx(0);
    setStoryMicLevel(0);
    setStoryStage('starting');

    const reader = startSealRead(passage.sentences, {
      onSentence: (index) => {
        if (!mountedRef.current) return;
        setActiveSentenceIdx(index);
        setStoryStage('recording');
      },
      onChecking: () => {
        if (!mountedRef.current) return;
        setStoryMicLevel(0);
        setStoryStage('checking');
      },
      onLevel: (rms) => {
        if (!mountedRef.current) return;
        setStoryMicLevel(Math.min(1, Math.max(0, rms * 5.5)));
      },
      onDone: (res: SealReadResult) => {
        readerRef.current = null;
        if (!mountedRef.current) return;
        setStoryMicLevel(0);
        if (res.ok) {
          sound.sfx('tap');
          setStoryStage('ready');
          setScan((prev) =>
            passageRead(prev, {
              mode: 'aloud',
              right: res.wordsRight,
              total: res.wordsTotal,
              wcpm: res.wcpm,
            })
          );
          return;
        }
        if (res.why === 'stopped') {
          setStoryStage('ready');
          return;
        }
        // Any failure reason other than "stopped": show micFailed and switch this story to tap path.
        setStoryStage('ready');
        setStoryMicFailed(true);
        setStoryForceTap(true);
      },
    }, { phrase: true }); // S-510: keep the first word, as a phrase card does
    readerRef.current = reader;
  };

  const handleStoryNextSentence = () => {
    if (storyStage !== 'recording') return;
    sound.sfx('tap');
    readerRef.current?.next();
  };

  const handleStoryTapDone = () => {
    if (!passage) return;
    sound.stopSpeaking();
    stopReader();
    sound.sfx('tap');
    setScan((prev) => passageRead(prev, { mode: 'tap' }));
  };

  // Questions: submit answer
  const handleSubmitQuestion = () => {
    if (!question || gotItActive || selectedAnswer === null) return;
    const picked = selectedAnswer;
    sound.stopSpeaking();
    sound.sfx('tap');
    scheduleGotItAdvance(() => {
      setScan((prev) => answerQuestion(prev, picked));
    });
  };

  // S-261: a baseline part has its own intro and done lines.
  const part = scanPartInfo(scan);
  const introEn = part ? SCAN_TEXT.partIntro[part.part - 1] : reason === 'start' ? SCAN_TEXT.intro : SCAN_TEXT.introAgain;
  const introEs = part ? SCAN_TEXT.partIntroEs[part.part - 1] : reason === 'start' ? SCAN_TEXT.introEs : SCAN_TEXT.introAgainEs;
  const introAudioId = part ? `scan.part${part.part}of${part.of}` : reason === 'start' ? 'scan.intro' : 'scan.introAgain';
  const partMidway = Boolean(part && !part.last);
  const doneTitle = part && !part.last ? SCAN_TEXT.partDoneTitle[part.part - 1] : SCAN_TEXT.doneTitle;
  const doneLine = partMidway ? SCAN_TEXT.partDoneLine : SCAN_TEXT.doneLine;
  const doneLineEs = partMidway ? SCAN_TEXT.partDoneLineEs : SCAN_TEXT.doneLineEs;
  const doneAudioId = partMidway ? 'scan.partDone' : 'scan.doneLine';

  return (
    <div
      data-testid="rift-scan-screen"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#080c18]/95 p-3 sm:p-4 select-none"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rift-scan-title"
        className={`flex w-full max-w-3xl max-h-[94dvh] flex-col rounded-2xl border-2 border-cyan-400/55 bg-[#0e1526] p-5 sm:p-7 text-slate-100 shadow-2xl font-reading ${
          started && scan.phase === 'read' ? 'overflow-hidden' : 'overflow-y-auto'
        }`}
      >
        {/* Top bar: quiet progress bar + Teacher Mode End button */}
        <div className="flex shrink-0 items-center justify-between gap-4 pb-3">
          <div className="min-w-0 flex-1">
            <div
              role="progressbar"
              aria-label="Scan progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPct}
              className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800/90 border border-slate-700/70"
            >
              <div
                className="h-full rounded-full bg-cyan-400 transition-[width] duration-300"
                style={{ width: `${Math.max(0, Math.min(100, progressPct))}%` }}
              />
            </div>
          </div>

          {teacherMode && (
            <button
              type="button"
              onClick={handleTeacherEndClick}
              className="shrink-0 rounded-lg border border-amber-400/60 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              End scan (teacher)
            </button>
          )}
        </div>

        {/* INTRO */}
        {!started && (
          <div className="mt-2 space-y-5">
            <h2
              id="rift-scan-title"
              className="text-2xl sm:text-3xl font-extrabold leading-tight text-white"
            >
              {SCAN_TEXT.title}
            </h2>

            <div className="flex items-start justify-between gap-3 rounded-xl border border-slate-700/80 bg-[#131c33] p-4 sm:p-5">
              <div className="min-w-0 space-y-2">
                <p className="text-lg sm:text-xl font-bold leading-snug text-white">
                  {introEn}
                </p>
                {spanishCaptions && (
                  <p className="text-base sm:text-lg font-medium leading-snug text-cyan-200">
                    {introEs}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => void sound.speakUI(introAudioId, introEn)}
                aria-label="Read aloud"
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-cyan-400/65 bg-[#18223d] text-cyan-200 transition-colors hover:border-cyan-300 hover:bg-cyan-500/20 hover:text-white cursor-pointer"
              >
                <Volume2 className="h-5 w-5" />
              </button>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={handleStartScan}
                className="min-h-[54px] min-w-[160px] rounded-xl bg-emerald-400 px-8 py-3 text-lg font-extrabold text-slate-950 transition-colors hover:bg-emerald-300 cursor-pointer"
              >
                {SCAN_TEXT.start}
              </button>
            </div>
          </div>
        )}

        {/* PHASE 1: WORD CHECK */}
        {started && scan.phase === 'words' && word && (
          <div className="mt-2 space-y-4">
            <h2
              id="rift-scan-title"
              className="text-xl sm:text-2xl font-extrabold text-cyan-300"
            >
              {SCAN_TEXT.wordsHeading}
            </h2>

            {/* Instruction line */}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-700/75 bg-[#131c33] px-4 py-3">
              <p className="text-base sm:text-lg font-bold text-white">
                {canUseMicForWord ? SCAN_TEXT.wordsLineSay : SCAN_TEXT.wordsLineTap}
              </p>
              <button
                type="button"
                disabled={wordListening || gotItActive}
                onClick={() =>
                  void sound.speakUI(
                    canUseMicForWord ? 'scan.wordsSay' : 'scan.wordsTap',
                    canUseMicForWord ? SCAN_TEXT.wordsLineSay : SCAN_TEXT.wordsLineTap
                  )
                }
                aria-label="Read directions aloud"
                className="flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-xl border border-cyan-400/65 bg-[#18223d] text-cyan-200 transition-colors hover:border-cyan-300 hover:bg-cyan-500/20 hover:text-white disabled:opacity-50 cursor-pointer"
              >
                <Volume2 className="h-5 w-5" />
              </button>
            </div>

            {/* Big target word + speaker */}
            <div className="flex items-center justify-center gap-4 rounded-2xl border-2 border-cyan-400/45 bg-[#121b33] px-5 py-6 sm:py-7">
              <span
                data-testid="scan-word"
                className="font-reading text-5xl sm:text-6xl font-extrabold tracking-wide text-white"
              >
                {word.entry.w}
              </span>
              <button
                type="button"
                disabled={wordListening || gotItActive}
                onClick={handleHearCurrentWord}
                aria-label="Hear word"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-cyan-400/65 bg-[#1a2646] text-cyan-200 transition-colors hover:border-cyan-300 hover:bg-cyan-500/20 hover:text-white disabled:opacity-50 cursor-pointer"
              >
                <Volume2 className="h-6 w-6" />
              </button>
            </div>

            {/* Made-up note */}
            <div className="flex items-start justify-between gap-3 rounded-xl border border-slate-800 bg-[#11182c] px-4 py-2.5">
              <div className="min-w-0 space-y-0.5">
                <p className="text-sm font-medium text-slate-200">
                  {SCAN_TEXT.madeUpNote}
                </p>
                {spanishCaptions && (
                  <p className="text-sm font-medium text-cyan-200">
                    {SCAN_TEXT.madeUpNoteEs}
                  </p>
                )}
              </div>
              <button
                type="button"
                disabled={wordListening || gotItActive}
                onClick={() =>
                  void sound.speakUI('scan.madeUp', SCAN_TEXT.madeUpNote)
                }
                aria-label="Read note aloud"
                className="flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-[#18223d] text-cyan-200 transition-colors hover:border-cyan-300 hover:text-white disabled:opacity-50 cursor-pointer"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>

            {/* Got it pause banner */}
            {gotItActive ? (
              <div
                role="status"
                className="flex min-h-[112px] items-center justify-center rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-5 py-4"
              >
                <span className="text-2xl font-extrabold text-cyan-100">
                  {SCAN_TEXT.gotIt}
                </span>
              </div>
            ) : canUseMicForWord ? (
              <div className="space-y-3 pt-1">
                {againNotice && (
                  <div
                    role="status"
                    className="flex items-center justify-between gap-3 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2.5"
                  >
                    <p className="text-sm sm:text-base font-bold text-amber-100">
                      {SCAN_TEXT.again}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        void sound.speakUI('scan.again', SCAN_TEXT.again)
                      }
                      aria-label="Read message aloud"
                      className="flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-lg border border-amber-400/60 bg-amber-950/50 text-amber-100 hover:text-white cursor-pointer"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  data-testid="scan-mic-button"
                  onClick={() => void handleListenWord()}
                  className={`flex min-h-[60px] w-full items-center justify-center gap-3 rounded-xl px-6 py-3.5 text-lg font-extrabold transition-colors cursor-pointer ${
                    wordListening
                      ? 'bg-rose-500 text-white hover:bg-rose-400'
                      : 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
                  }`}
                >
                  <Mic className="h-5 w-5 shrink-0" />
                  <span>{wordListening ? SCAN_TEXT.next : SCAN_TEXT.wordsLineSay}</span>
                </button>

                {wordListening && (
                  <div
                    aria-hidden="true"
                    className="h-2 w-full overflow-hidden rounded-full bg-slate-800"
                  >
                    <div
                      className="h-full w-full origin-left bg-amber-400 transition-transform duration-75"
                      style={{ transform: `scaleX(${Math.max(0.05, wordMicLevel)})` }}
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-3 gap-2.5">
                  {wordTapChoices.map((choice, idx) => {
                    const selected = selectedWordChoiceIdx === idx;
                    return (
                      <button
                        key={`${scan.wordIndex}-${idx}`}
                        type="button"
                        data-testid={`scan-sound-${idx + 1}`}
                        data-choice={choice}
                        aria-label={`Sound ${idx + 1}`}
                        onClick={() => handleSelectWordChoice(idx)}
                        className={`flex min-h-[58px] items-center justify-center gap-2 rounded-xl border-2 px-3 py-3 text-base font-extrabold transition-colors cursor-pointer ${
                          selected
                            ? 'border-cyan-300 bg-cyan-500/25 text-white'
                            : 'border-slate-600 bg-[#18223d] text-slate-100 hover:border-cyan-400'
                        }`}
                      >
                        <Volume2 className="h-5 w-5 text-cyan-300 shrink-0" />
                        <span>Sound {idx + 1}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={selectedWordChoiceIdx === null}
                  onClick={handleSubmitWordTap}
                  className={`flex min-h-[54px] w-full items-center justify-center rounded-xl px-6 py-3 text-lg font-extrabold transition-colors ${
                    selectedWordChoiceIdx !== null
                      ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {SCAN_TEXT.next}
                </button>
              </div>
            )}
          </div>
        )}

        {/* PHASE 2: STORY */}
        {started && scan.phase === 'read' && passage && (
          <div className="mt-2 flex min-h-0 flex-1 flex-col gap-3 sm:gap-4 overflow-hidden">
            <h2
              id="rift-scan-title"
              className="shrink-0 text-xl sm:text-2xl font-extrabold text-cyan-300"
            >
              {SCAN_TEXT.storyHeading}
            </h2>

            {storyMicFailed && (
              <div
                role="status"
                className="flex shrink-0 items-center justify-between gap-3 rounded-xl border border-amber-400/55 bg-amber-500/15 px-4 py-2.5"
              >
                <p className="text-sm sm:text-base font-bold text-amber-100">
                  {SCAN_TEXT.micFailed}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    void sound.speakUI('scan.micFailed', SCAN_TEXT.micFailed)
                  }
                  aria-label="Read message aloud"
                  className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg border border-amber-400/60 bg-amber-950/50 text-amber-100 hover:text-white cursor-pointer"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="flex shrink-0 items-center justify-between gap-3 rounded-xl border border-slate-700/75 bg-[#131c33] px-4 py-2.5 sm:py-3">
              <p className="text-base sm:text-lg font-bold text-white">
                {useAloudStory ? SCAN_TEXT.storyLineSay : SCAN_TEXT.storyLineTap}
              </p>
              <button
                type="button"
                disabled={storyStage === 'recording' || storyStage === 'starting'}
                onClick={() =>
                  void sound.speakUI(
                    useAloudStory ? 'scan.storySay' : 'scan.storyTap',
                    useAloudStory ? SCAN_TEXT.storyLineSay : SCAN_TEXT.storyLineTap
                  )
                }
                aria-label="Read directions aloud"
                className="flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-xl border border-cyan-400/65 bg-[#18223d] text-cyan-200 transition-colors hover:border-cyan-300 hover:bg-cyan-500/20 hover:text-white disabled:opacity-50 cursor-pointer"
              >
                <Volume2 className="h-5 w-5" />
              </button>
            </div>

            {/* Passage sentences: only this box scrolls if the story does not fit */}
            <div
              ref={storyBoxRef}
              data-testid="scan-story-box"
              onScroll={updateStoryMoreBelow}
              className="scan-story-scroll relative min-h-0 flex-1 overflow-y-auto rounded-xl border border-slate-700/80 bg-[#141d35]"
            >
              <div className="px-5 py-4 space-y-2">
                {passageSentenceChunks.map((chunks, sIdx) => {
                  const isLit =
                    useAloudStory &&
                    storyStage === 'recording' &&
                    sIdx === activeSentenceIdx;
                  const isDim =
                    useAloudStory &&
                    storyStage === 'recording' &&
                    sIdx !== activeSentenceIdx;
                  return (
                    <p
                      key={sIdx}
                      ref={(el) => {
                        sentenceRefs.current[sIdx] = el;
                      }}
                      data-testid={`scan-sentence-${sIdx}`}
                      className={`font-reading text-xl sm:text-2xl font-semibold leading-relaxed rounded-lg px-2.5 py-1 transition-opacity duration-150 ${
                        isLit
                          ? 'bg-cyan-500/15 ring-1 ring-cyan-300/60 text-white opacity-100'
                          : isDim
                          ? 'text-slate-300 opacity-30'
                          : 'text-white opacity-100'
                      }`}
                    >
                      {chunks.map((chunk, cIdx) => {
                        if (chunk.word === null) {
                          return <React.Fragment key={cIdx}>{chunk.wordText}</React.Fragment>;
                        }
                        const key = `s-${sIdx}-${cIdx}`;
                        const active = speakingKey === key;
                        const wordBtn = (
                          <button
                            type="button"
                            onClick={() => handleTapStoryOrQuestionWord(chunk.word!, key)}
                            className={`m-0 inline align-baseline rounded border-0 px-0 py-0.5 transition-colors cursor-pointer ${
                              active
                                ? 'bg-cyan-400/35 text-cyan-100 ring-1 ring-cyan-300'
                                : 'text-white hover:bg-cyan-400/20 hover:text-cyan-100'
                            }`}
                          >
                            {chunk.wordText}
                          </button>
                        );
                        if (chunk.trailingPunct) {
                          return (
                            <React.Fragment key={cIdx}>
                              <span className="whitespace-nowrap">
                                {wordBtn}
                                <span>{chunk.trailingPunct}</span>
                              </span>
                              {chunk.afterText}
                            </React.Fragment>
                          );
                        }
                        return <React.Fragment key={cIdx}>{wordBtn}</React.Fragment>;
                      })}
                    </p>
                  );
                })}
              </div>

              {storyHasMoreBelow && (
                <div
                  data-testid="scan-story-more"
                  className="pointer-events-none sticky bottom-0 inset-x-0 -mt-12 flex h-12 items-end justify-center bg-gradient-to-t from-[#141d35] via-[#141d35]/90 to-transparent pb-1.5 select-none"
                >
                  <span className="text-sm font-bold tracking-wide text-cyan-200 drop-shadow-[0_1px_2px_rgba(8,12,24,0.95)]">
                    More below ↓
                  </span>
                </div>
              )}
            </div>

            {/* Action bar: always pinned at the bottom of the card */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 pt-1">
              {useAloudStory && storyStage === 'recording' ? (
                <div className="flex items-center gap-3">
                  <div
                    aria-hidden="true"
                    className="h-2.5 w-44 overflow-hidden rounded-full bg-slate-800"
                  >
                    <div
                      className="h-full w-full origin-left bg-cyan-400 transition-transform duration-75"
                      style={{ transform: `scaleX(${Math.max(0.05, storyMicLevel)})` }}
                    />
                  </div>
                  {activeSentenceIdx === 0 && (
                    <p className="text-base font-bold text-white">
                      Read now.
                      {spanishCaptions && <span className="ml-2 text-sm font-medium text-cyan-200">Lee ahora.</span>}
                    </p>
                  )}
                </div>
              ) : useAloudStory && storyStage === 'starting' ? (
                <p data-testid="scan-story-get-ready" role="status" className="text-base font-bold text-amber-200">
                  Get ready. The mic is opening.
                  {spanishCaptions && (
                    <span className="block text-sm font-medium text-cyan-200">Prepárate. El micrófono se está abriendo.</span>
                  )}
                </p>
              ) : (
                <div />
              )}

              {useAloudStory ? (
                storyStage === 'ready' ? (
                  <button
                    type="button"
                    data-testid="scan-story-start"
                    onClick={handleStartStoryAloud}
                    className="inline-flex min-h-[52px] min-w-[160px] items-center justify-center gap-2 rounded-xl bg-cyan-400 px-6 py-3 text-lg font-extrabold text-slate-950 hover:bg-cyan-300 transition-colors cursor-pointer"
                  >
                    <Mic className="h-5 w-5 shrink-0" />
                    <span>{SCAN_TEXT.start}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="scan-story-next"
                    disabled={storyStage !== 'recording'}
                    onClick={handleStoryNextSentence}
                    className="inline-flex min-h-[52px] min-w-[160px] items-center justify-center rounded-xl bg-emerald-400 px-6 py-3 text-lg font-extrabold text-slate-950 hover:bg-emerald-300 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {SCAN_TEXT.next}
                  </button>
                )
              ) : (
                <button
                  type="button"
                  data-testid="scan-story-done"
                  onClick={handleStoryTapDone}
                  className="inline-flex min-h-[52px] min-w-[160px] items-center justify-center rounded-xl bg-emerald-400 px-6 py-3 text-lg font-extrabold text-slate-950 hover:bg-emerald-300 transition-colors cursor-pointer"
                >
                  {SCAN_TEXT.done}
                </button>
              )}
            </div>
          </div>
        )}

        {/* PHASE 3: QUESTIONS (story is hidden) */}
        {started && scan.phase === 'questions' && question && (
          <div className="mt-2 space-y-4">
            <h2
              id="rift-scan-title"
              className="text-xl sm:text-2xl font-extrabold text-cyan-300"
            >
              {SCAN_TEXT.questionHeading}
            </h2>

            {/* Question box: every word tappable + speaker for whole question */}
            <div className="flex items-start justify-between gap-3 rounded-xl border border-slate-700/80 bg-[#141d35] p-4 sm:p-5">
              <p className="font-reading text-xl sm:text-2xl font-bold leading-snug text-white">
                {questionTextChunks.map((chunk, cIdx) => {
                  if (chunk.word === null) {
                    return <React.Fragment key={cIdx}>{chunk.wordText}</React.Fragment>;
                  }
                  const key = `q-${cIdx}`;
                  const active = speakingKey === key;
                  const wordBtn = (
                    <button
                      type="button"
                      disabled={gotItActive}
                      onClick={() => handleTapStoryOrQuestionWord(chunk.word!, key)}
                      className={`m-0 inline align-baseline rounded border-0 px-0 py-0.5 transition-colors cursor-pointer ${
                        active
                          ? 'bg-cyan-400/35 text-cyan-100 ring-1 ring-cyan-300'
                          : 'text-white hover:bg-cyan-400/20 hover:text-cyan-100'
                      }`}
                    >
                      {chunk.wordText}
                    </button>
                  );
                  if (chunk.trailingPunct) {
                    return (
                      <React.Fragment key={cIdx}>
                        <span className="whitespace-nowrap">
                          {wordBtn}
                          <span>{chunk.trailingPunct}</span>
                        </span>
                        {chunk.afterText}
                      </React.Fragment>
                    );
                  }
                  return <React.Fragment key={cIdx}>{wordBtn}</React.Fragment>;
                })}
              </p>
              <button
                type="button"
                disabled={gotItActive}
                onClick={() => speakPhraseByWords(question.q)}
                aria-label="Read question aloud"
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-cyan-400/65 bg-[#18223d] text-cyan-200 transition-colors hover:border-cyan-300 hover:bg-cyan-500/20 hover:text-white disabled:opacity-50 cursor-pointer"
              >
                <Volume2 className="h-5 w-5" />
              </button>
            </div>

            {gotItActive ? (
              <div
                role="status"
                className="flex min-h-[150px] items-center justify-center rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-5 py-4"
              >
                <span className="text-2xl font-extrabold text-cyan-100">
                  {SCAN_TEXT.gotIt}
                </span>
              </div>
            ) : (
              <div className="space-y-3">
                {shuffledQuestionChoices.map((choice, idx) => {
                  const selected = selectedAnswer === choice;
                  return (
                    <div
                      key={`${scan.passageIndex}-${scan.questionIndex}-${idx}`}
                      className="flex items-stretch gap-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          sound.sfx('tap');
                          setSelectedAnswer(choice);
                        }}
                        className={`min-h-[56px] flex-1 rounded-xl border-2 px-4 py-3 text-left font-reading text-lg sm:text-xl font-bold transition-colors cursor-pointer ${
                          selected
                            ? 'border-cyan-300 bg-cyan-500/25 text-white'
                            : 'border-slate-600 bg-[#18223d] text-slate-100 hover:border-cyan-400'
                        }`}
                      >
                        {choice}
                      </button>
                      <button
                        type="button"
                        onClick={() => speakPhraseByWords(choice)}
                        aria-label={`Read answer ${choice}`}
                        className="flex min-h-[56px] w-[54px] shrink-0 items-center justify-center rounded-xl border border-slate-600 bg-[#141d35] text-cyan-200 transition-colors hover:border-cyan-300 hover:text-white cursor-pointer"
                      >
                        <Volume2 className="h-5 w-5" />
                      </button>
                    </div>
                  );
                })}

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    disabled={selectedAnswer === null}
                    onClick={handleSubmitQuestion}
                    className={`min-h-[54px] min-w-[160px] rounded-xl px-8 py-3 text-lg font-extrabold transition-colors ${
                      selectedAnswer !== null
                        ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {SCAN_TEXT.next}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* PHASE 4: DONE */}
        {started && scan.phase === 'done' && (
          <div className="mt-2 space-y-5">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-8 w-8 shrink-0 text-emerald-300" />
              <h2
                id="rift-scan-title"
                className="text-2xl sm:text-3xl font-extrabold text-white"
              >
                {doneTitle}
              </h2>
            </div>

            <div className="flex items-start justify-between gap-3 rounded-xl border border-emerald-400/45 bg-emerald-950/25 p-4 sm:p-5">
              <div className="min-w-0 space-y-1.5">
                <p className="text-lg sm:text-xl font-bold leading-snug text-white">
                  {doneLine}
                </p>
                {spanishCaptions && (
                  <p className="text-base sm:text-lg font-medium leading-snug text-cyan-200">
                    {doneLineEs}
                  </p>
                )}
                {part && (
                  <p data-testid="scan-cogs-line" className="text-base sm:text-lg font-bold leading-snug text-amber-200">
                    {SCAN_TEXT.cogsLine}
                    {spanishCaptions && <span className="block font-medium text-cyan-200">{SCAN_TEXT.cogsLineEs}</span>}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  void sound
                    .speakUI(doneAudioId, doneLine)
                    .then(() => (part ? sound.speakUI('scan.cogs', SCAN_TEXT.cogsLine) : undefined))
                }
                aria-label="Read aloud"
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-emerald-400/60 bg-[#18223d] text-emerald-200 transition-colors hover:border-emerald-300 hover:text-white cursor-pointer"
              >
                <Volume2 className="h-5 w-5" />
              </button>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => {
                  sound.stopSpeaking();
                  sound.sfx('select');
                  onComplete();
                }}
                className="min-h-[54px] min-w-[160px] rounded-xl bg-emerald-400 px-8 py-3 text-lg font-extrabold text-slate-950 transition-colors hover:bg-emerald-300 cursor-pointer"
              >
                Continue
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

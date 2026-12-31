import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Mic, Sparkles, Volume2 } from 'lucide-react';
import { READ_AGAIN } from '../data/passages';
import { LOOK_BACK, STORY_SO_FAR } from '../data/stories';
import { sound } from '../lib/audio';
import { checkPassage, PASSAGE_QUIET_MS, passageTokens, type PassageScore } from '../lib/passageCard';
import { PhraseQuiet } from '../lib/phraseCard';
import { canReadSealAloud, sealWcpm, startSealRead, type SealReader } from '../lib/sealReading';
import { STORY_FREE_WORDS, STORY_HOLD_MS, storyClip, type StoryResult, type StoryTurn } from '../lib/storyCard';

// S-522 (Claude, Dec 29): the story card in the Rune Forge. One part of a story, read once, then one question about what it means.
// With the mic: read it aloud, one sentence at a time, and a missed word turns amber. By tap: read it and tap Done. The question is the
// same on both paths. The student may look back at the story at any time, and a wrong answer takes no crystals away. Nothing plays
// unasked, no clock shows, and pay never depends on speed.
// AI Studio may change how it looks. The rules, the words and the order of the steps are Claude's.

interface StoryCardProps {
  turn: StoryTurn;
  lockLabel: string;
  disabled: boolean;
  heat: boolean;
  micAllowed: boolean;
  speakFirst: number;
  textSize: string;
  spanishRules: boolean;
  /** The crystals for the four words of the part (without the answer). */
  payFor: (r: { mode: 'speak' | 'tap'; tries: number; usedHelp: boolean; revealed: boolean }) => number;
  /** The crystals for a right first answer. */
  answerPay: number;
  onBusy: (busy: boolean) => void;
  onFeedback: (line: string) => void;
  onDetail: (line: string) => void;
  /** A reading that was not right yet, or a fast wrong answer. */
  onWrong: () => void;
  /** The question is answered: pay the part and count it. The card stays up to show the answer and its clue. */
  onRead: (r: StoryResult) => void;
  /** Put the next word on the Forge. */
  onNext: () => void;
}

type Stage = 'start' | 'read' | 'question' | 'look' | 'done';

// When a new step of the card shows, its big button waits this long, so a tap meant for the step before does nothing (S-521).
const TAP_GUARD_MS = 900;
const WORD_GAP_MS = 75;

function mix<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const StoryCard: React.FC<StoryCardProps> = ({
  turn,
  lockLabel,
  disabled,
  heat,
  micAllowed,
  speakFirst,
  textSize,
  spanishRules,
  payFor,
  answerPay,
  onBusy,
  onFeedback,
  onDetail,
  onWrong,
  onRead,
  onNext,
}) => {
  const { story, part, n, last, startsOver } = turn;
  const sentences = useMemo(() => part.sentences.map(passageTokens), [part]);
  const ask = useMemo(() => part.question.split(' '), [part]); // "..." is where the answer goes
  const choices = useMemo(() => mix([part.answer, ...part.others]), [part]);
  const [stage, setStage] = useState<Stage>(startsOver ? 'start' : 'read');
  const [readyFor, setReadyFor] = useState<Stage | null>(null);
  const ready = readyFor === stage; // false from the very moment the stage changes
  const [phase, setPhase] = useState<'idle' | 'opening' | 'reading' | 'checking'>('idle');
  const [at, setAt] = useState(0);
  const [level, setLevel] = useState(0);
  const [tries, setTries] = useState(0);
  const [speakTries, setSpeakTries] = useState(0);
  const [noScore, setNoScore] = useState(0);
  const [heardWords, setHeardWords] = useState<string[]>([]);
  const [heardAll, setHeardAll] = useState(false);
  const [revealed, setRevealed] = useState(false); // two readings aloud were not right: the part pays the shown rate
  const [missed, setMissed] = useState<string[]>([]);
  const [passed, setPassed] = useState(false); // the mic heard a right read
  const [selected, setSelected] = useState<number | null>(null);
  const [out, setOut] = useState<number[]>([]);
  const [shown, setShown] = useState(false); // the answer was given
  const [asking, setAsking] = useState(-1); // the word of the question that plays now
  const [fresh, setFresh] = useState(true);
  const readerRef = useRef<SealReader | null>(null);
  const doneRef = useRef(false);
  const goneRef = useRef(false);
  const scoreRef = useRef<StoryResult['score']>(null);
  const firstRef = useRef<PassageScore | null>(null);
  const missedWordsRef = useRef<string[]>([]);
  const askSeqRef = useRef(0);

  const canMic = micAllowed && canReadSealAloud();
  const listening = phase !== 'idle';
  const tapOpen = !canMic || revealed || speakTries >= speakFirst;
  const usedHelp = heardAll || heardWords.length > STORY_FREE_WORDS;
  const off = disabled || heat;

  useEffect(() => {
    onFeedback(
      startsOver
        ? 'The story starts over.'
        : canMic
        ? 'Read this part of the story aloud, one sentence at a time.'
        : 'Read this part of the story. Then tap Done.'
    );
    onDetail('');
    const t = window.setTimeout(() => setFresh(false), STORY_HOLD_MS);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setReadyFor(null);
    const t = window.setTimeout(() => setReadyFor(stage), TAP_GUARD_MS);
    return () => window.clearTimeout(t);
  }, [stage]);

  // A Battle Order or a scout report never covers a part in the middle of a read or its question.
  const busy = stage !== 'done' && (fresh || listening || tries > 0 || stage === 'question' || stage === 'look');
  useEffect(() => {
    onBusy(busy);
  }, [busy, onBusy]);

  const quietNow = () => {
    askSeqRef.current += 1;
    setAsking(-1);
    sound.stopSpeaking();
  };

  // Leaving the card (or the battle) lets go of the mic and gives the game its sound back.
  useEffect(() => {
    goneRef.current = false;
    return () => {
      goneRef.current = true;
      askSeqRef.current += 1;
      if (readerRef.current) {
        readerRef.current.stop();
        readerRef.current = null;
        sound.duck(0);
      }
      onBusy(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const start = () => {
    if (off || !ready || stage !== 'start') return;
    quietNow();
    sound.sfx('tap');
    setStage('read');
    onFeedback(canMic ? 'Read this part of the story aloud, one sentence at a time.' : 'Read this part of the story. Then tap Done.');
  };

  const next = () => {
    if (!ready || stage !== 'done') return;
    quietNow(); // a slow clip of this card never plays over the next word
    onNext();
  };

  const hearWord = (w: string) => {
    if (disabled || listening) return;
    askSeqRef.current += 1;
    setAsking(-1);
    if (stage === 'read' && !heardWords.includes(w)) setHeardWords((h) => [...h, w]);
    void sound.speakWord(w);
  };

  const hearPart = () => {
    if (disabled || listening || stage === 'start' || stage === 'question') return;
    quietNow();
    if (stage === 'read') setHeardAll(true);
    sound.sfx('tap');
    void sound.speakUI(storyClip(part.id), part.sentences.join(' '));
  };

  // Free: it is not the part the student reads now.
  const hearLast = () => {
    if (disabled || listening || !last) return;
    quietNow();
    sound.sfx('tap');
    void sound.speakUI(storyClip(last.id), last.sentences.join(' '));
  };

  const hearLine = (id: string, line: string) => {
    if (listening) return;
    quietNow();
    void sound.speakUI(id, line);
  };

  // Free: hearing the question never costs a student anything. Its words play in order, never the three choices.
  const hearQuestion = async () => {
    if (disabled || stage !== 'question') return;
    if (asking >= 0) {
      quietNow();
      return;
    }
    quietNow();
    const seq = askSeqRef.current;
    for (let i = 0; i < ask.length; i++) {
      const w = ask[i].toLowerCase().replace(/[^a-z]/g, '');
      if (!w) continue;
      setAsking(i);
      await sound.speakWord(w);
      if (askSeqRef.current !== seq) return;
      await new Promise((ok) => window.setTimeout(ok, WORD_GAP_MS));
      if (askSeqRef.current !== seq) return;
    }
    setAsking(-1);
  };

  const toQuestion = () => {
    setMissed([]);
    setStage('question');
    onFeedback('What does the story tell you? Pick the best word. Then tap Forge.');
  };

  const readAloud = () => {
    if (off || !ready || !canMic || stage !== 'read') return;
    if (phase === 'reading') {
      readerRef.current?.next();
      return;
    }
    if (listening) return;
    quietNow();
    sound.duck(2);
    setPhase('opening');
    setAt(0);
    setLevel(0);
    onFeedback('Get ready. The mic is opening.'); // S-599: the tap opens the mic; the card never does
    const quiet = new PhraseQuiet(PASSAGE_QUIET_MS);
    readerRef.current = startSealRead(
      [...part.sentences],
      {
        onSentence: (i) => {
          quiet.nextSentence();
          setAt(i);
          setPhase('reading');
          onFeedback(i === 0 ? 'Read the lit sentence now. Then tap the button.' : 'Read the lit sentence. Then tap the button.');
        },
        onLevel: (rms) => {
          setLevel(Math.min(1, rms * 9));
          if (quiet.hear(rms, performance.now())) readerRef.current?.next();
        },
        onChecking: () => {
          setPhase('checking');
          onFeedback('Checking...');
        },
        onDone: (res) => {
          readerRef.current = null;
          if (goneRef.current) return;
          sound.duck(0);
          setPhase('idle');
          setLevel(0);
          if (res.ok === false) {
            onDetail(`story: ${res.why}`);
            const gone = res.why === 'mic-blocked' || res.why === 'no-mic' || res.why === 'tap-only' || res.why === 'busy';
            if (gone || noScore >= 1) {
              setSpeakTries(speakFirst);
              onFeedback('The mic could not check that one. Read this part. Then tap Done.');
            } else {
              setNoScore((k) => k + 1);
              onFeedback(res.why === 'quiet' ? 'The mic caught no words. Press the button and read this part.' : 'The checker missed that one. Press the button and read it again.');
            }
            return;
          }
          const got = checkPassage(res.sentences);
          onDetail(`story: ${got.right} of ${got.total}${got.missedWords.length ? `, missed ${got.missedWords.join(' ')}` : ''}`);
          if (!got.pass && got.unheard.length > 0 && got.unheard.length < part.sentences.length && noScore < 1) {
            // A whole sentence is missing: the button was tapped too soon, or two sentences were read as one. It is not a miss.
            setNoScore((k) => k + 1);
            onFeedback('One sentence was not heard. Read the lit sentence, tap the button, and then read the next one.');
            return;
          }
          const score: PassageScore = { right: got.right, total: got.total, wcpm: sealWcpm(got.right, res.ms) };
          if (!firstRef.current) firstRef.current = score;
          if (got.pass) {
            scoreRef.current = { first: firstRef.current, last: score };
            setPassed(true);
            sound.sfx('hit');
            toQuestion();
            return;
          }
          setMissed(got.missed);
          for (const w of got.missedWords) if (!missedWordsRef.current.includes(w)) missedWordsRef.current.push(w);
          const k = tries + 1;
          setTries(k);
          setSpeakTries((t) => t + 1);
          sound.sfx('soft');
          onWrong();
          if (k === 1) onFeedback('Look at the amber words. Tap one to hear it. Then read this part again.');
          else {
            setRevealed(true);
            onFeedback('Tap the speaker to hear this part. Then read it again, or tap Done.');
          }
        },
      },
      { phrase: true }
    );
  };

  const doneReading = () => {
    if (off || !ready || listening || !tapOpen || stage !== 'read') return;
    quietNow();
    sound.sfx('tap');
    toQuestion();
  };

  const lookBack = () => {
    if (off || stage !== 'question') return;
    quietNow();
    sound.sfx('tap');
    setStage('look');
    onFeedback('Look for the clue in the story. Then go back to the question.');
  };

  const backToQuestion = () => {
    if (off || stage !== 'look') return;
    quietNow();
    sound.sfx('tap');
    setStage('question');
    onFeedback('Pick the best word. Then tap Forge.');
  };

  const pick = (i: number) => {
    if (off || stage !== 'question' || shown || out.includes(i)) return;
    quietNow();
    setSelected(i);
    sound.sfx('tap');
    void sound.speakWord(choices[i]);
  };

  const finish = (answerRight: boolean) => {
    if (doneRef.current) return;
    doneRef.current = true;
    quietNow();
    setStage('done');
    onRead({ mode: passed ? 'speak' : 'tap', tries, usedHelp, revealed, answerRight, score: scoreRef.current, missedWords: [...missedWordsRef.current] });
  };

  const forge = () => {
    if (off || !ready || stage !== 'question' || selected === null) return;
    if (choices[selected] === part.answer) {
      finish(out.length === 0);
      return;
    }
    const gone = [...out, selected];
    setOut(gone);
    sound.sfx('soft');
    onWrong();
    if (gone.length === 1) {
      setSelected(null);
      setStage('look');
      onFeedback('That word does not fit the story. The lit sentence is a clue. Read it, then go back to the question.');
    } else {
      setShown(true);
      setSelected(choices.indexOf(part.answer));
      onFeedback('Here is the word that fits. Hear it, then tap Forge.');
      void sound.speakWord(part.answer);
    }
  };

  // The same keys as a word: 1, 2, 3, F, M and H. D is Done, B looks back.
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (off) return;
      if (ev.target instanceof HTMLInputElement || ev.target instanceof HTMLTextAreaElement) return;
      const k = ev.key.toLowerCase();
      if (stage === 'start') {
        if (k === 'f' || k === 'm' || k === 'd') start();
      } else if (stage === 'done') {
        if (k === 'f' || k === 'm') next();
        else if (k === 'h') hearPart();
      } else if (stage === 'look') {
        if (k === 'b' || k === 'd') backToQuestion();
        else if (k === 'h') hearPart();
      } else if (stage === 'question') {
        if (['1', '2', '3'].includes(k)) pick(Number(k) - 1);
        else if (k === 'f') forge();
        else if (k === 'b') lookBack();
        else if (k === 'h') void hearQuestion();
      } else if (k === 'd') doneReading();
      else if (k === 'm') readAloud();
      else if (k === 'h') hearPart();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const big = textSize === 'xlarge' ? 'text-[22px]' : 'text-[18px]';
  const lit = (s: number) => (stage === 'look' && out.length > 0 && s === part.clue - 1) || (phase === 'reading' && at === s);

  const wordButton = (key: string, shownAs: string, word: string, extra = '') => (
    <button
      key={key}
      type="button"
      data-story-word={extra ? 'missed' : 'ok'}
      onClick={() => hearWord(word)}
      title="Tap to hear this word"
      className={`cursor-pointer rounded px-[2.5px] font-reading ${big} font-semibold leading-snug ${extra || 'text-white hover:text-cyan-200'}`}
    >
      {shownAs}
    </button>
  );
  const AMBER = 'bg-amber-500/25 text-amber-200 underline decoration-amber-400 underline-offset-4';

  const filled = shown || stage === 'done' ? part.answer : selected !== null ? choices[selected] : null;
  const questionLine = (
    <div className="mt-1" data-story-question="true">
      {ask.map((tok, i) => {
        if (tok.startsWith('...'))
          return (
            <span key={i} data-story-blank="true" className={`px-[2.5px] font-reading ${big} font-bold leading-snug text-amber-200`}>
              {filled ?? '_____'}
              {i === ask.length - 1 ? '.' : ''}
            </span>
          );
        return (
          <span key={i} className={asking === i ? 'rounded bg-cyan-400/25' : ''}>
            {wordButton(`q${i}`, tok, tok.toLowerCase().replace(/[^a-z]/g, ''))}
          </span>
        );
      })}
    </div>
  );

  const lineButton = (l: { id: string; line: string; es: string }) => (
    <button
      type="button"
      data-story-line={l.id}
      onClick={() => hearLine(l.id, l.line)}
      className="mt-1 inline-flex cursor-pointer items-start gap-1.5 text-left text-xs font-semibold leading-snug text-purple-100 hover:text-white"
    >
      <Volume2 className="mt-0.5 h-3 w-3 shrink-0 text-cyan-300" />
      <span>
        {l.line}
        {spanishRules && <span className="block font-normal text-cyan-200/95">{l.es}</span>}
      </span>
    </button>
  );

  return (
    <div data-story-card={part.id} data-story-part={n} data-story-stage={stage} className="mt-2">
      <div className={`rounded-2xl border-2 bg-[#1c1540] px-2.5 py-2 shadow-inner ${stage === 'start' ? 'border-amber-300' : 'border-cyan-400/60'}`}>
        <div className="flex w-full items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[11px] font-bold text-cyan-200">
              <BookOpen className="h-3 w-3 shrink-0" />
              <span className="truncate" data-story-count="true">
                {story.title} · Part {n} of {story.parts.length}
              </span>
            </div>
            <div className="truncate text-[13px] font-extrabold leading-tight text-white" title={`Counts toward ${lockLabel}`}>
              {part.title.split(' ').map((w, i) => (
                <button key={i} type="button" onClick={() => !listening && !disabled && void sound.speakWord(w.toLowerCase())} title="Tap to hear this word" className="cursor-pointer pr-1 hover:text-cyan-200">
                  {w}
                </button>
              ))}
            </div>
          </div>
          {stage !== 'start' && (
            <button
              type="button"
              data-story-hear="true"
              onClick={() => (stage === 'question' ? void hearQuestion() : hearPart())}
              title={stage === 'question' ? 'Hear the question' : stage === 'read' ? 'Hear this part. You still get crystals.' : 'Hear this part'}
              aria-label={stage === 'question' ? 'Hear the question' : 'Hear this part'}
              className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-purple-400/60 bg-[#2a2159] text-cyan-300 hover:border-cyan-300 hover:text-white"
            >
              <Volume2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {stage === 'start' && (
          <div className="py-2 text-center" data-story-again="true">
            <div className="text-2xl font-extrabold leading-tight text-amber-200">{READ_AGAIN.title}</div>
            <div className="mt-0.5 text-[13px] font-bold text-white">
              You read the whole story. Now it starts over.
              {spanishRules && <span className="block font-normal text-cyan-200/95">Leíste toda la historia. Ahora empieza otra vez.</span>}
            </div>
            {lineButton(READ_AGAIN)}
          </div>
        )}

        {/* Before the text: think back to the last part. Free, because it is not the part the student reads now. */}
        {stage === 'read' && last && (
          <button
            type="button"
            data-story-last={last.id}
            onClick={hearLast}
            className="mt-1 flex cursor-pointer items-center gap-1.5 rounded-md border border-purple-400/50 bg-[#2a2159] px-1.5 py-0.5 text-left text-[11px] font-bold text-purple-100 hover:border-cyan-300"
          >
            <Volume2 className="h-3 w-3 shrink-0 text-cyan-300" />
            <span>Hear the last part: {last.title}</span>
          </button>
        )}

        {(stage === 'read' || stage === 'look') && (
          <div className="mt-1" data-story-text="true">
            {sentences.map((toks, s) => (
              <span
                key={s}
                data-story-sentence={lit(s) ? 'lit' : 'plain'}
                className={`box-decoration-clone rounded ${lit(s) ? 'bg-cyan-400/25' : ''}`}
              >
                {toks.map((tok, i) => wordButton(`${s}-${i}`, tok.shown, tok.word, missed.includes(`${s}:${i}`) ? AMBER : ''))}{' '}
              </span>
            ))}
          </div>
        )}
        {(stage === 'question' || stage === 'done') && questionLine}

        {stage === 'question' && !shown && lineButton(LOOK_BACK)}

        {stage === 'done' && (
          <div className="mt-1.5 rounded-lg bg-emerald-500/15 px-2 py-1.5" data-story-clue="true">
            <div className="text-[11px] font-bold text-emerald-200">
              The clue in the story{spanishRules && <span className="font-normal text-cyan-200/95"> · La pista de la historia</span>}
            </div>
            <div>{sentences[part.clue - 1].map((tok, i) => wordButton(`c${i}`, tok.shown, tok.word))}</div>
          </div>
        )}
      </div>

      {stage === 'start' && (
        <button
          type="button"
          data-story-go="true"
          disabled={off || !ready}
          onClick={start}
          className={`mt-2 w-full rounded-xl border-2 border-cyan-300 bg-cyan-700 px-3 py-2.5 text-sm font-extrabold text-white ${
            off || !ready ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-cyan-600'
          }`}
        >
          Start the story
        </button>
      )}

      {stage === 'read' && canMic && (
        <button
          type="button"
          disabled={off || !ready || phase === 'opening' || phase === 'checking'}
          onClick={readAloud}
          data-story-mic={phase}
          className={`mt-2 flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 px-3 py-2.5 text-sm font-extrabold tracking-wide shadow-lg transition-colors ${
            phase === 'opening' ? 'border-amber-300 bg-slate-700 text-amber-100' : listening ? 'border-rose-300 bg-rose-600 text-white' : 'border-emerald-300/80 bg-emerald-600 text-white hover:bg-emerald-500'
          } ${off || !ready ? 'cursor-not-allowed opacity-50' : ''}`}
        >
          <span className="flex items-center gap-2">
            <Mic className="h-4 w-4" />
            <span>
              {phase === 'reading'
                ? at < sentences.length - 1
                  ? `NEXT SENTENCE (${at + 1} OF ${sentences.length})`
                  : 'DONE READING'
                : phase === 'checking'
                ? 'CHECKING...'
                : phase === 'opening'
                ? 'GET READY...'
                : 'READ IT ALOUD'}
            </span>
            {!listening && <span className="font-tabular text-xs text-cyan-200">+{payFor({ mode: 'speak', tries, usedHelp, revealed })}</span>}
          </span>
          {listening && phase !== 'opening' && (
            <span className="mt-1.5 block h-1.5 w-full overflow-hidden rounded-full bg-rose-950/70">
              <span className="block h-full bg-amber-300" style={{ width: `${Math.max(6, Math.round(level * 100))}%` }} />
            </span>
          )}
        </button>
      )}

      {stage === 'read' && tapOpen && (
        <button
          type="button"
          data-story-done="true"
          disabled={off || !ready || listening}
          onClick={doneReading}
          className={`mt-2 w-full rounded-xl px-3 py-2.5 text-sm font-extrabold transition-colors ${
            !off && ready && !listening ? 'cursor-pointer bg-amber-400 text-slate-950 hover:bg-amber-300' : 'cursor-not-allowed bg-[#251d4a] text-purple-300/50'
          }`}
        >
          Done
        </button>
      )}

      {/* Under the button, so the button stays on a small screen with the largest text. */}
      {stage === 'read' && last && <div className="px-1">{lineButton(STORY_SO_FAR)}</div>}

      {stage === 'look' && (
        <button
          type="button"
          data-story-back="true"
          disabled={off}
          onClick={backToQuestion}
          className={`mt-2 w-full rounded-xl bg-amber-400 px-3 py-2.5 text-sm font-extrabold text-slate-950 ${off ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-amber-300'}`}
        >
          Back to the question
        </button>
      )}

      {stage === 'question' && (
        <div className="mt-2 space-y-2">
          <div className="grid grid-cols-3 gap-1.5">
            {choices.map((c, i) => (
              <button
                key={c}
                type="button"
                data-story-choice={c}
                disabled={off || (out.includes(i) && !shown)}
                onClick={() => (shown ? void sound.speakWord(c) : pick(i))}
                className={`min-w-0 break-words rounded-xl border-2 px-0.5 py-2 font-reading text-[15px] font-bold leading-tight transition-colors ${
                  shown && c === part.answer
                    ? 'cursor-pointer border-emerald-400 bg-emerald-500/20 text-emerald-100'
                    : out.includes(i)
                    ? 'cursor-not-allowed border-purple-900/50 bg-[#100c24] text-slate-600'
                    : selected === i
                    ? 'cursor-pointer border-cyan-300 bg-cyan-500/25 text-white'
                    : 'cursor-pointer border-purple-500/50 bg-[#211947] text-slate-100 hover:border-cyan-300/70'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <button
            type="button"
            data-story-forge="true"
            disabled={off || !ready || selected === null}
            onClick={forge}
            className={`flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-extrabold transition-colors ${
              selected !== null && !off && ready ? 'cursor-pointer bg-amber-400 text-slate-950 hover:bg-amber-300' : 'cursor-not-allowed bg-[#251d4a] text-purple-300/50'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>Forge</span>
            <span className="font-tabular text-xs">
              +{payFor({ mode: passed ? 'speak' : 'tap', tries, usedHelp, revealed }) + (out.length === 0 ? answerPay : 0)}
            </span>
          </button>
          {!shown && (
            <button
              type="button"
              data-story-look="true"
              disabled={off}
              onClick={lookBack}
              className="w-full cursor-pointer rounded-lg border border-purple-400/50 bg-[#2a2159] px-3 py-1.5 text-xs font-bold text-purple-100 hover:border-cyan-300"
            >
              Look back at the story
            </button>
          )}
        </div>
      )}

      {stage === 'done' && (
        <button
          type="button"
          data-story-next="true"
          disabled={disabled || !ready}
          onClick={next}
          className={`mt-2 w-full rounded-xl bg-amber-400 px-3 py-2.5 text-sm font-extrabold text-slate-950 ${ready ? 'cursor-pointer hover:bg-amber-300' : 'cursor-not-allowed opacity-50'}`}
        >
          Next word
        </button>
      )}
    </div>
  );
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, Sparkles, Volume2 } from 'lucide-react';
import { MARK_LINES, type SentenceMark } from '../data/phrases';
import { PASSAGE_READ_LINES, READ_AGAIN } from '../data/passages';
import { sound } from '../lib/audio';
import {
  checkPassage,
  PASSAGE_FREE_WORDS,
  PASSAGE_HOLD_MS,
  PASSAGE_QUIET_MS,
  PASSAGE_READS,
  passageClip,
  passageGainLine,
  passageMarks,
  passagePace,
  passageTokens,
  type PassageRead,
  type PassageScore,
  type PassageTurn,
} from '../lib/passageCard';
import { PhraseQuiet } from '../lib/phraseCard';
import { canReadSealAloud, sealWcpm, startSealRead, type SealReader } from '../lib/sealReading';

// S-501 (Claude, Dec 27): the passage card in the Rune Forge. Three sentences, read three times in a battle. With the mic: read it
// aloud, one sentence at a time, and a missed word turns amber. By tap: read it, tap Done, and one sentence comes back with a word
// missing. Nothing plays unasked, no clock shows, and pay never depends on speed.
// AI Studio may change how it looks. The rules, the words and the order of the steps are Claude's.

export interface PassageResult {
  mode: 'speak' | 'tap';
  tries: number;
  usedHelp: boolean;
  revealed: boolean;
  /** Null for a tap read. */
  score: PassageRead;
  /** The words missed on the way, in small letters. */
  missedWords: string[];
}

interface PassageCardProps {
  turn: PassageTurn;
  lockLabel: string;
  disabled: boolean;
  heat: boolean;
  micAllowed: boolean;
  speakFirst: number;
  textSize: string;
  spanishRules: boolean;
  payFor: (r: { mode: 'speak' | 'tap'; tries: number; usedHelp: boolean; revealed: boolean }) => number;
  onBusy: (busy: boolean) => void;
  onFeedback: (line: string) => void;
  onDetail: (line: string) => void;
  onWrong: () => void;
  /** The read is right: pay and count it. The card may stay up for a moment to show the student's gain. */
  onRead: (r: PassageResult) => void;
  /** Put the next word on the Forge. */
  onNext: () => void;
}

const MARK_CHIPS: Record<SentenceMark, string> = { comma: ',', question: '?', exclamation: '!', quote: '" "' };
const READ_NAMES = ['First read', 'Second read', 'Third read'];
// S-521: when a new part of the card shows, its big button waits this long, so a tap meant for the last word does nothing.
const TAP_GUARD_MS = 900;

function mix<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const PassageCard: React.FC<PassageCardProps> = ({
  turn,
  lockLabel,
  disabled,
  heat,
  micAllowed,
  speakFirst,
  textSize,
  spanishRules,
  payFor,
  onBusy,
  onFeedback,
  onDetail,
  onWrong,
  onRead,
  onNext,
}) => {
  const { passage, read, before } = turn;
  const sentences = useMemo(() => passage.sentences.map(passageTokens), [passage]);
  const marks = useMemo(() => passageMarks(passage.sentences), [passage]);
  const question = passage.questions[read - 1];
  const choices = useMemo(() => mix([question.answer, ...question.others]), [question]);
  // The answer opens its sentence: the choices get a capital letter too.
  const capital = sentences[question.sentence - 1][0].word === question.answer;
  // S-521: the second and third reads open on 'start' ("Read it again"), with the passage put away until the student starts the read.
  const [stage, setStage] = useState<'start' | 'read' | 'question' | 'done'>(read > 1 ? 'start' : 'read');
  const [readyFor, setReadyFor] = useState<string | null>(null);
  const ready = readyFor === stage; // false from the very moment the stage changes
  const [phase, setPhase] = useState<'idle' | 'opening' | 'reading' | 'checking'>('idle');
  const [at, setAt] = useState(0);
  const [level, setLevel] = useState(0);
  const [tries, setTries] = useState(0);
  const [speakTries, setSpeakTries] = useState(0);
  const [noScore, setNoScore] = useState(0);
  const [heardWords, setHeardWords] = useState<string[]>([]);
  const [heardAll, setHeardAll] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [shown, setShown] = useState(false); // the answer was given
  const [missed, setMissed] = useState<string[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [out, setOut] = useState<number[]>([]);
  const [open, setOpen] = useState<SentenceMark | 'again' | null>(null);
  const [fresh, setFresh] = useState(true);
  const [showPace, setShowPace] = useState(false);
  const [mine, setMine] = useState<PassageRead>(null);
  const readerRef = useRef<SealReader | null>(null);
  const doneRef = useRef(false);
  const goneRef = useRef(false);
  const firstRef = useRef<PassageScore | null>(null);
  const missedWordsRef = useRef<string[]>([]);

  const canMic = micAllowed && canReadSealAloud();
  const listening = phase !== 'idle';
  const tapOpen = !canMic || revealed || speakTries >= speakFirst;
  const usedHelp = heardAll || heardWords.length > PASSAGE_FREE_WORDS;
  const off = disabled || heat;
  const doneName = read > 1 ? 'I read it again' : 'Done'; // S-521

  useEffect(() => {
    onFeedback(
      read > 1
        ? 'The same passage is back. Read it again.'
        : canMic
        ? 'Read the passage aloud, one sentence at a time.'
        : 'Read the whole passage. Then tap Done.'
    );
    onDetail('');
    const t = window.setTimeout(() => setFresh(false), PASSAGE_HOLD_MS);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // S-521: see TAP_GUARD_MS.
  useEffect(() => {
    setReadyFor(null);
    const t = window.setTimeout(() => setReadyFor(stage), TAP_GUARD_MS);
    return () => window.clearTimeout(t);
  }, [stage]);

  // A Battle Order or a scout report never covers a passage in the middle of a read.
  const busy = stage !== 'done' && (fresh || listening || tries > 0 || stage === 'question');
  useEffect(() => {
    onBusy(busy);
  }, [busy, onBusy]);

  // Leaving the card (or the battle) lets go of the mic and gives the game its sound back.
  useEffect(() => {
    goneRef.current = false;
    return () => {
      goneRef.current = true;
      if (readerRef.current) {
        readerRef.current.stop();
        readerRef.current = null;
        sound.duck(0);
      }
      onBusy(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // S-521: the student starts the second or third read.
  const start = () => {
    if (off || !ready || stage !== 'start') return;
    sound.stopSpeaking();
    sound.sfx('tap');
    setStage('read');
    onFeedback(canMic ? 'Read the passage aloud again, one sentence at a time.' : `Read the whole passage again. Then tap ${doneName}.`);
  };

  const next = () => {
    if (stage === 'done' && !ready) return; // S-521
    sound.stopSpeaking(); // a slow clip of this card never plays over the next word
    onNext();
  };

  const finish = (mode: 'speak' | 'tap', last: PassageScore | null) => {
    if (doneRef.current) return;
    doneRef.current = true;
    sound.stopSpeaking();
    const score: PassageRead = mode === 'speak' && last ? { first: firstRef.current || last, last } : null;
    onRead({ mode, tries, usedHelp, revealed, score, missedWords: [...missedWordsRef.current] });
    if (passageGainLine(before, score)) {
      setMine(score);
      setMissed([]);
      setOpen(null);
      setStage('done');
      return;
    }
    next();
  };

  const hearWord = (w: string) => {
    if (disabled || listening) return;
    if (stage === 'read' && !heardWords.includes(w)) setHeardWords((h) => [...h, w]);
    void sound.speakWord(w);
  };

  const hearPassage = () => {
    if (disabled || listening || stage === 'question' || stage === 'start') return;
    if (stage === 'read') setHeardAll(true);
    sound.sfx('tap');
    void sound.speakUI(passageClip(passage.id), passage.sentences.join(' '));
  };

  const hearLine = (id: string, line: string) => {
    if (!listening) void sound.speakUI(id, line);
  };

  const readAloud = () => {
    if (off || !ready || !canMic || stage !== 'read') return;
    if (phase === 'reading') {
      readerRef.current?.next();
      return;
    }
    if (listening) return;
    sound.stopSpeaking();
    sound.duck(2);
    setPhase('opening');
    setAt(0);
    setLevel(0);
    onFeedback('Get ready. The mic is opening.'); // S-599: the tap opens the mic; the card never does
    const quiet = new PhraseQuiet(PASSAGE_QUIET_MS);
    readerRef.current = startSealRead(
      [...passage.sentences],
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
            onDetail(`passage: ${res.why}`);
            const gone = res.why === 'mic-blocked' || res.why === 'no-mic' || res.why === 'tap-only' || res.why === 'busy';
            if (gone || noScore >= 1) {
              setSpeakTries(speakFirst);
              onFeedback(`The mic could not check that one. Read the passage. Then tap ${doneName}.`);
            } else {
              setNoScore((n) => n + 1);
              onFeedback(res.why === 'quiet' ? 'The mic caught no words. Press the button and read the passage.' : 'The checker missed that one. Press the button and read it again.');
            }
            return;
          }
          const got = checkPassage(res.sentences);
          onDetail(`passage: ${got.right} of ${got.total}${got.missedWords.length ? `, missed ${got.missedWords.join(' ')}` : ''}`);
          if (!got.pass && got.unheard.length > 0 && got.unheard.length < 3 && noScore < 1) {
            // A whole sentence is missing: the button was tapped too soon, or two sentences were read as one. It is not a miss.
            setNoScore((n) => n + 1);
            onFeedback('One sentence was not heard. Read the lit sentence, tap the button, and then read the next one.');
            return;
          }
          const score: PassageScore = { right: got.right, total: got.total, wcpm: sealWcpm(got.right, res.ms) };
          if (!firstRef.current) firstRef.current = score;
          setMissed(got.missed);
          if (got.pass) {
            finish('speak', score);
            return;
          }
          for (const w of got.missedWords) if (!missedWordsRef.current.includes(w)) missedWordsRef.current.push(w);
          const n = tries + 1;
          setTries(n);
          setSpeakTries((k) => k + 1);
          sound.sfx('soft');
          onWrong();
          if (n === 1) onFeedback('Look at the amber words. Tap one to hear it. Then read the passage again.');
          else {
            setRevealed(true);
            onFeedback(`Tap the speaker to hear the passage. Then read it again, or tap ${doneName}.`);
          }
        },
      },
      { phrase: true }
    );
  };

  const ask = () => {
    if (off || !ready || listening || !tapOpen || stage !== 'read') return;
    sound.stopSpeaking();
    sound.sfx('tap');
    setMissed([]);
    setSelected(null);
    setOpen(null);
    setStage('question');
    onFeedback('Which word was in the passage? Pick it. Then tap Forge.');
  };

  const back = () => {
    if (off || stage !== 'question') return;
    sound.stopSpeaking();
    setSelected(null);
    setStage('read');
    onFeedback(canMic ? `Read the passage again. Then tap ${doneName}.` : `Read the whole passage. Then tap ${doneName}.`);
  };

  const pick = (i: number) => {
    if (off || stage !== 'question' || out.includes(i)) return;
    setSelected(i);
    sound.sfx('tap');
    void sound.speakWord(choices[i]);
  };

  const forge = () => {
    if (off || stage !== 'question' || selected === null) return;
    if (choices[selected] === question.answer) {
      finish('tap', null);
      return;
    }
    if (!missedWordsRef.current.includes(question.answer)) missedWordsRef.current.push(question.answer);
    setOut((o) => [...o, selected]);
    const n = tries + 1;
    setTries(n);
    sound.sfx('soft');
    onWrong();
    if (n === 1) {
      setSelected(null);
      setStage('read');
      onFeedback(`That word was not in it. Read the passage again. Then tap ${doneName}.`);
    } else {
      setRevealed(true);
      setShown(true);
      setSelected(choices.indexOf(question.answer));
      onFeedback('Here is the word from the passage. Hear it, then tap Forge.');
      void sound.speakWord(question.answer);
    }
  };

  // The same keys as a word: 1, 2, 3, F, M and H. D is Done.
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (off) return;
      if (ev.target instanceof HTMLInputElement || ev.target instanceof HTMLTextAreaElement) return;
      const k = ev.key.toLowerCase();
      if (stage === 'start') {
        if (k === 'f' || k === 'm' || k === 'd') start();
        return;
      }
      if (stage === 'done') {
        if (k === 'f' || k === 'm') next();
        else if (k === 'h') hearPassage();
        return;
      }
      if (['1', '2', '3'].includes(k)) pick(Number(k) - 1);
      else if (k === 'f') forge();
      else if (k === 'd') ask();
      else if (k === 'm') readAloud();
      else if (k === 'h') hearPassage();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const big = textSize === 'xlarge' ? 'text-[23px]' : 'text-[19px]';
  const show = (w: string) => (capital ? w.charAt(0).toUpperCase() + w.slice(1) : w);
  const line = PASSAGE_READ_LINES[read - 1];
  const more = open === 'again' ? READ_AGAIN : open ? MARK_LINES[open][0] : null;
  const gain = stage === 'done' ? passageGainLine(before, mine) : null;
  const pace = stage === 'done' && read === PASSAGE_READS ? passagePace([...before, mine]) : [];
  const pay = (mode: 'speak' | 'tap') => payFor({ mode, tries, usedHelp, revealed });

  const wordButton = (s: number, i: number, tok: { shown: string; word: string }) => {
    const bad = missed.includes(`${s}:${i}`);
    return (
      <button
        key={`${s}-${i}`}
        type="button"
        data-passage-word={bad ? 'missed' : 'ok'}
        onClick={() => hearWord(tok.word)}
        title="Tap to hear this word"
        className={`cursor-pointer rounded px-[3px] font-reading ${big} font-semibold leading-snug ${
          bad ? 'bg-amber-500/25 text-amber-200 underline decoration-amber-400 underline-offset-4' : 'text-white hover:text-cyan-200'
        }`}
      >
        {tok.shown}
      </button>
    );
  };

  return (
    <div data-passage-card={passage.id} data-passage-read={read} data-passage-stage={stage} className="mt-2">
      <div className={`rounded-2xl border-2 bg-[#1c1540] px-2.5 py-2 shadow-inner ${stage === 'start' ? 'border-amber-300' : 'border-cyan-400/60'}`}>
        <div className="flex w-full items-center justify-between gap-2">
          {/* S-521: which read this is. A done read has a check mark. */}
          <div className="flex h-7 min-w-0 items-center gap-1" data-passage-steps={`${read}${stage === 'done' ? ' done' : ''}`}>
            {READ_NAMES.map((name, i) => {
              const n = i + 1;
              const did = n < read || (n === read && stage === 'done');
              return (
                <span
                  key={name}
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-extrabold leading-none ${
                    did ? 'border-emerald-300 bg-emerald-600 text-white' : n === read ? 'border-amber-300 bg-amber-400 text-slate-950' : 'border-purple-400/50 text-purple-200'
                  }`}
                >
                  {did ? '✓' : n}
                </span>
              );
            })}
            <span className="ml-0.5 shrink-0 text-[13px] font-extrabold text-white">
              Read {read} of {PASSAGE_READS}
              {stage === 'done' && ' is done'}
            </span>
            <span className="truncate text-[11px] font-bold text-cyan-200">· {lockLabel}</span>
          </div>
          {stage !== 'question' && stage !== 'start' && (
            <button
              type="button"
              onClick={hearPassage}
              title="Hear the passage. You still get crystals."
              aria-label="Hear the passage"
              className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-purple-400/60 bg-[#2a2159] text-cyan-300 hover:border-cyan-300 hover:text-white"
            >
              <Volume2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {stage === 'start' ? (
          <div className="py-2 text-center" data-passage-start="true">
            <div className="text-2xl font-extrabold leading-tight text-amber-200">{READ_AGAIN.title}</div>
            <div className="mt-0.5 text-[13px] font-bold text-white">
              Same passage{spanishRules && <span className="font-normal text-cyan-200/95"> · El mismo texto</span>}
            </div>
          </div>
        ) : stage !== 'question' ? (
          <div className="mt-1" data-passage-text="true">
            {sentences.map((toks, s) => (
              <span
                key={s}
                data-passage-sentence={phase === 'reading' && at === s ? 'lit' : 'plain'}
                className={`box-decoration-clone rounded ${phase === 'reading' && at === s ? 'bg-cyan-400/25' : ''}`}
              >
                {toks.map((tok, i) => wordButton(s, i, tok))}{' '}
              </span>
            ))}
          </div>
        ) : (
          <div className="mt-1" data-passage-question="true">
            {sentences[question.sentence - 1].map((tok, i) =>
              tok.word === question.answer ? (
                <span key={i} data-passage-blank="true" className={`px-[3px] font-reading ${big} font-semibold leading-snug text-amber-200`}>
                  {shown || selected !== null
                    ? tok.shown.replace(/[A-Za-z]+/, show(shown ? question.answer : choices[selected as number]))
                    : tok.shown.replace(/[A-Za-z]+/, '_____')}
                </span>
              ) : (
                wordButton(question.sentence - 1, i, tok)
              )
            )}
          </div>
        )}

        {(stage === 'read' || stage === 'start') && (
          <>
            <button
              type="button"
              data-passage-line={line.id}
              onClick={() => hearLine(line.id, line.line)}
              className="mt-1 inline-flex cursor-pointer items-start gap-1.5 text-left text-xs font-semibold leading-snug text-purple-100 hover:text-white"
            >
              <Volume2 className="mt-0.5 h-3 w-3 shrink-0 text-cyan-300" />
              <span>
                {line.line}
                {spanishRules && <span className="block font-normal text-cyan-200/95">{line.es}</span>}
              </span>
            </button>
            <div className="mt-1 flex flex-wrap items-center gap-1">
              {stage === 'read' && marks.map((m) => (
                <button
                  key={m}
                  type="button"
                  data-passage-mark={m}
                  aria-label={`What this mark means: ${m}`}
                  onClick={() => setOpen(open === m ? null : m)}
                  className={`h-6 min-w-[28px] cursor-pointer rounded-md border px-1.5 font-reading text-sm font-bold leading-none ${
                    open === m ? 'border-cyan-300 bg-cyan-500/25 text-white' : 'border-purple-400/50 bg-[#2a2159] text-purple-100 hover:border-cyan-300'
                  }`}
                >
                  {MARK_CHIPS[m]}
                </button>
              ))}
              {read > 1 && (
                <button
                  type="button"
                  data-passage-mark="again"
                  onClick={() => setOpen(open === 'again' ? null : 'again')}
                  className={`h-6 cursor-pointer rounded-md border px-1.5 text-[11px] font-bold ${
                    open === 'again' ? 'border-cyan-300 bg-cyan-500/25 text-white' : 'border-purple-400/50 bg-[#2a2159] text-purple-100 hover:border-cyan-300'
                  }`}
                >
                  Why read it again?
                </button>
              )}
            </div>
            {more && (
              <button
                type="button"
                data-passage-more={more.id}
                onClick={() => hearLine(more.id, more.line)}
                className="mt-1 inline-flex cursor-pointer items-start gap-1.5 text-left text-[11px] leading-snug text-purple-100/95 hover:text-white"
              >
                <Volume2 className="mt-0.5 h-3 w-3 shrink-0 text-cyan-300" />
                <span>
                  {open === 'again' && <span className="block font-bold text-white">{READ_AGAIN.title}</span>}
                  {more.line}
                  {spanishRules && <span className="block text-cyan-200/95">{more.es}</span>}
                </span>
              </button>
            )}
          </>
        )}

        {stage === 'done' && (
          <div className="mt-1.5 text-[13px] font-bold leading-snug text-white" data-passage-left="true">
            {read < PASSAGE_READS ? 'You will read it one more time soon.' : 'You did all 3 reads.'}
            {spanishRules && (
              <span className="block text-xs font-normal text-cyan-200/95">{read < PASSAGE_READS ? 'Pronto lo leerás una vez más.' : 'Hiciste las 3 lecturas.'}</span>
            )}
          </div>
        )}
        {gain && (
          <div className="mt-1.5 rounded-lg bg-emerald-500/15 px-2 py-1.5 text-[13px] font-semibold leading-snug text-emerald-100" data-passage-gain="true">
            {gain.line}
            {spanishRules && <span className="block text-xs font-normal text-cyan-200/95">{gain.es}</span>}
          </div>
        )}
        {pace.length > 0 && !showPace && (
          <button
            type="button"
            data-passage-pace="closed"
            onClick={() => setShowPace(true)}
            className="mt-1.5 cursor-pointer rounded-md border border-purple-400/50 bg-[#2a2159] px-2 py-1 text-xs font-bold text-purple-100 hover:border-cyan-300"
          >
            See my pace
          </button>
        )}
        {pace.length > 0 && showPace && (
          <div className="mt-1.5" data-passage-pace="open">
            <div className="grid grid-cols-3 gap-1">
              {pace.map((r) => (
                <div key={r.read} className="rounded-md bg-[#2a2159] px-1 py-1 text-center">
                  <div className="text-[10px] font-semibold text-purple-200">{READ_NAMES[r.read - 1]}</div>
                  <div className="font-tabular text-lg font-extrabold leading-tight text-white">{r.wcpm}</div>
                </div>
              ))}
            </div>
            <div className="mt-0.5 text-center text-[11px] text-purple-200">
              words right in a minute{spanishRules && <span className="text-cyan-200/95"> · palabras correctas por minuto</span>}
            </div>
          </div>
        )}
      </div>

      {stage === 'start' && (
        <button
          type="button"
          data-passage-go="true"
          disabled={off || !ready}
          onClick={start}
          className={`mt-2 w-full rounded-xl border-2 border-cyan-300 bg-cyan-700 px-3 py-2.5 text-sm font-extrabold text-white ${
            off || !ready ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-cyan-600'
          }`}
        >
          Start read {read}
        </button>
      )}

      {stage === 'read' && canMic && (
        <button
          type="button"
          disabled={off || !ready || phase === 'opening' || phase === 'checking'}
          onClick={readAloud}
          data-passage-mic={phase}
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
                : read > 1
                ? 'READ IT ALOUD AGAIN'
                : 'READ IT ALOUD'}
            </span>
            {!listening && <span className="font-tabular text-xs text-cyan-200">+{pay('speak')}</span>}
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
          data-passage-ask="true"
          disabled={off || !ready || listening}
          onClick={ask}
          className={`mt-2 w-full rounded-xl px-3 py-2.5 text-sm font-extrabold transition-colors ${
            !off && ready && !listening ? 'cursor-pointer bg-amber-400 text-slate-950 hover:bg-amber-300' : 'cursor-not-allowed bg-[#251d4a] text-purple-300/50'
          }`}
        >
          {doneName}
        </button>
      )}

      {stage === 'question' && (
        <div className="mt-2 space-y-2">
          <div className="grid grid-cols-3 gap-1.5">
            {choices.map((c, i) => (
              <button
                key={c}
                type="button"
                data-passage-choice={c}
                disabled={off || out.includes(i)}
                onClick={() => pick(i)}
                className={`min-w-0 break-words rounded-xl border-2 px-0.5 py-2 font-reading text-[13px] font-bold leading-tight transition-colors ${
                  out.includes(i)
                    ? 'cursor-not-allowed border-purple-900/50 bg-[#100c24] text-slate-600'
                    : shown && c === question.answer
                    ? 'cursor-pointer border-emerald-400 bg-emerald-500/20 text-emerald-100'
                    : selected === i
                    ? 'cursor-pointer border-cyan-300 bg-cyan-500/25 text-white'
                    : 'cursor-pointer border-purple-500/50 bg-[#211947] text-slate-100 hover:border-cyan-300/70'
                }`}
              >
                {show(c)}
              </button>
            ))}
          </div>
          <button
            type="button"
            data-passage-forge="true"
            disabled={off || selected === null}
            onClick={forge}
            className={`flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-extrabold transition-colors ${
              selected !== null && !off ? 'cursor-pointer bg-amber-400 text-slate-950 hover:bg-amber-300' : 'cursor-not-allowed bg-[#251d4a] text-purple-300/50'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>Forge</span>
            <span className="font-tabular text-xs">+{pay('tap')}</span>
          </button>
          {!shown && (
            <button
              type="button"
              data-passage-back="true"
              disabled={off}
              onClick={back}
              className="w-full cursor-pointer rounded-lg border border-purple-400/50 bg-[#2a2159] px-3 py-1.5 text-xs font-bold text-purple-100 hover:border-cyan-300"
            >
              Look back at the passage
            </button>
          )}
        </div>
      )}

      {stage === 'done' && (
        <button
          type="button"
          data-passage-next="true"
          disabled={disabled || !ready}
          onClick={next}
          className={`mt-2 w-full rounded-xl bg-amber-400 px-3 py-2.5 text-sm font-extrabold text-slate-950 ${
            ready ? 'cursor-pointer hover:bg-amber-300' : 'cursor-not-allowed opacity-50'
          }`}
        >
          Next word
        </button>
      )}
    </div>
  );
};

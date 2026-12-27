import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Mic, Sparkles, Volume2 } from 'lucide-react';
import type { PhraseEntry } from '../data/phrases';
import { MARK_LINES, PHRASE_LINE, PHRASE_LINE_ES } from '../data/phrases';
import { sound } from '../lib/audio';
import { phraseClip, phraseMisses, PhraseQuiet, phraseTokens, phraseWords } from '../lib/phraseCard';
import { canReadSealAloud, startSealRead, type SealReader } from '../lib/sealReading';
import { speech } from '../lib/speech';

// S-449 (Claude, Dec 25): the phrase card in the Rune Forge. The student reads a phrase of 3 to 5 words. With the mic: read it aloud,
// and a missed word turns amber. By tap: read it, hear three phrases, pick the match. No timer and no speed number, ever.
// S-479 (Claude, Dec 27): an entry with a mark is a sentence card. It shows the capital letter and the marks and the line for its mark.
// The mic checks the words and never the marks. After a right read aloud the recorded sentence plays once, so the student hears what
// the mark sounds like; one tap goes on. By tap the choices already play it.
// AI Studio may change how it looks. The rules, the words and the order of the steps are Claude's.

export interface PhraseResult {
  mode: 'speak' | 'tap';
  tries: number;
  usedHelp: boolean;
  revealed: boolean;
}

interface PhraseCardProps {
  phrase: PhraseEntry;
  lockLabel: string;
  disabled: boolean;
  heat: boolean;
  /** The Forge may use the mic right now (speaking is on and the checker is up). */
  micAllowed: boolean;
  /** Spoken tries before the sound choices show (the Forge's own setting). */
  speakFirst: number;
  textSize: string;
  spanishRules: boolean;
  payFor: (r: PhraseResult) => number;
  onBusy: (busy: boolean) => void;
  onFeedback: (line: string) => void;
  onDetail: (line: string) => void;
  onHelp: () => void;
  onWrong: () => void;
  onDone: (r: PhraseResult) => void;
}

function mix<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const PhraseCard: React.FC<PhraseCardProps> = ({
  phrase,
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
  onHelp,
  onWrong,
  onDone,
}) => {
  const words = useMemo(() => phraseWords(phrase.text), [phrase.text]);
  const shown = useMemo(() => (phrase.mark ? phraseTokens(phrase.text) : words), [phrase, words]); // S-479
  const noun = phrase.mark ? 'sentence' : 'phrase'; // S-479
  const lines = phrase.mark ? MARK_LINES[phrase.mark] : [{ id: 'rule.phrase.v1', line: PHRASE_LINE, es: PHRASE_LINE_ES }]; // S-479
  const choices = useMemo(() => mix([phrase.text, ...phrase.others]), [phrase]);
  const [tries, setTries] = useState(0);
  const [speakTries, setSpeakTries] = useState(0);
  const [noScore, setNoScore] = useState(0);
  const [usedHelp, setUsedHelp] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [missed, setMissed] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [out, setOut] = useState<number[]>([]);
  const [phase, setPhase] = useState<'idle' | 'opening' | 'reading' | 'checking' | 'model'>('idle'); // S-479: model, the recorded sentence plays
  const [level, setLevel] = useState(0);
  const readerRef = useRef<SealReader | null>(null);
  const doneRef = useRef(false);
  const modelRef = useRef(false); // S-479

  const canMic = micAllowed && canReadSealAloud();
  const listening = phase !== 'idle';
  const hideChoices = canMic && !revealed && speakTries < speakFirst;

  useEffect(() => {
    onFeedback(canMic ? `Read the whole ${noun} aloud.` : `Read the ${noun}. Tap each number to hear a ${noun}, and pick the match.`);
    onDetail('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phrase.id]);

  useEffect(() => {
    onBusy(listening || tries > 0);
  }, [listening, tries, onBusy]);

  // S-463: the mic is opened when the card shows, so it is ready before SAY IT is pressed and no first word is lost.
  useEffect(() => {
    if (canMic) speech.prepareMic();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phrase.id, canMic]);

  // S-492: the recorded sentence is fetched while the student reads, so it starts at once after a right read.
  useEffect(() => {
    if (phrase.mark) void sound.preloadWords([phraseClip(phrase.text)]);
  }, [phrase]);

  // Leaving the card (or the battle) lets go of the mic and gives the game its sound back.
  useEffect(
    () => () => {
      doneRef.current = true;
      if (readerRef.current) {
        readerRef.current.stop();
        readerRef.current = null;
        sound.duck(0);
      }
      if (modelRef.current) sound.stopSpeaking(); // S-479
      onBusy(false);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const finish = useCallback(
    (mode: 'speak' | 'tap') => {
      if (doneRef.current) return;
      doneRef.current = true;
      sound.stopSpeaking(); // S-492: a slow clip of this card never plays over the next word
      onDone({ mode, tries, usedHelp, revealed });
    },
    [onDone, revealed, tries, usedHelp]
  );

  // S-479: the sentence was read right on the mic. Its recorded clip plays once, then the card is done. No clip: done at once.
  const hearModel = () => {
    const clip = phraseClip(phrase.text);
    if (!phrase.mark || !sound.hasWordClip(clip)) {
      finish('speak');
      return;
    }
    const goOn = () => {
      modelRef.current = false;
      finish('speak');
    };
    modelRef.current = true;
    setPhase('model');
    onFeedback('Right! Now hear how the marks sound.');
    void Promise.race([sound.speakWord(clip), new Promise((r) => window.setTimeout(r, 6000))]).then(goOn, goOn);
  };

  const showAnswer = () => {
    setRevealed(true);
    setSelected(choices.indexOf(phrase.text));
    onFeedback(canMic ? `Listen to the ${noun}, then say it or tap Forge.` : `Listen to the ${noun}, then tap Forge.`);
    void sound.speakWord(phraseClip(phrase.text));
  };

  const hearWord = (w: string) => {
    if (disabled || listening) return;
    setUsedHelp(true);
    onHelp();
    void sound.speakWord(w);
  };

  const hearPhrase = () => {
    if (disabled || listening) return;
    setUsedHelp(true);
    onHelp();
    sound.sfx('tap');
    void sound.speakWord(phraseClip(phrase.text));
  };

  const sayIt = () => {
    if (disabled || heat || !canMic) return;
    if (phase === 'reading') {
      readerRef.current?.next();
      return;
    }
    if (phase === 'model') {
      // S-479: a tap skips the rest of the recorded sentence.
      modelRef.current = false;
      sound.stopSpeaking();
      finish('speak');
      return;
    }
    if (listening) return;
    sound.stopSpeaking();
    sound.duck(2);
    setPhase('opening');
    setLevel(0);
    onFeedback('Wait. The mic is opening.');
    const quiet = new PhraseQuiet();
    readerRef.current = startSealRead([phrase.text], {
      onSentence: () => {
        setPhase('reading');
        onFeedback(`Read the whole ${noun}. Tap the button when you are done.`);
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
        if (doneRef.current) return;
        sound.duck(0);
        setPhase('idle');
        setLevel(0);
        if (res.ok === false) {
          onDetail(`phrase: ${res.why}`);
          const gone = res.why === 'mic-blocked' || res.why === 'no-mic' || res.why === 'tap-only' || res.why === 'busy';
          if (gone || noScore >= 1) {
            setSpeakTries(speakFirst);
            onFeedback('The mic could not check that one. Use the sound choices below.');
          } else {
            setNoScore((n) => n + 1);
            onFeedback(res.why === 'quiet' ? `The mic caught no words. Press SAY IT and read the ${noun}.` : 'The checker missed that one. Press SAY IT and read it again.');
          }
          return;
        }
        const marks = res.sentences[0] || [];
        const miss = phraseMisses(marks);
        onDetail(`phrase: ${marks.map((m) => m.w + (m.ok ? '' : m.skipped ? ' (skipped)' : ' (missed)')).join(' ')}`);
        setMissed(miss);
        if (miss.length === 0) {
          hearModel(); // S-479
          return;
        }
        const next = tries + 1;
        setTries(next);
        setSpeakTries((n) => n + 1);
        sound.sfx('soft');
        onWrong();
        if (next === 1) onFeedback(`Look at the amber words. Then read the whole ${noun} again.`);
        else showAnswer();
      },
    }, { phrase: true });
  };

  const pick = (i: number) => {
    if (disabled || heat || listening || out.includes(i)) return;
    setSelected(i);
    sound.sfx('tap');
    void sound.speakWord(phraseClip(choices[i]));
  };

  const forge = () => {
    if (disabled || heat || listening || selected === null) return;
    if (choices[selected] === phrase.text) {
      finish('tap');
      return;
    }
    // The one word that is different is the word to look at again.
    const said = phraseWords(choices[selected]);
    setMissed(words.map((w, i) => (said[i] === w ? -1 : i)).filter((i) => i >= 0));
    setOut((o) => [...o, selected]);
    setSelected(null);
    const next = tries + 1;
    setTries(next);
    sound.sfx('soft');
    onWrong();
    if (next === 1) onFeedback(`One word was different. Look at the amber word and read the ${noun} again.`);
    else showAnswer();
  };

  // The same keys as a word: 1, 2, 3, F, M and H.
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (disabled || heat) return;
      if (ev.target instanceof HTMLInputElement || ev.target instanceof HTMLTextAreaElement) return;
      const k = ev.key.toLowerCase();
      if (['1', '2', '3'].includes(k)) {
        if (!hideChoices) pick(Number(k) - 1);
      } else if (k === 'f') {
        if (!hideChoices) forge();
      } else if (k === 'm') sayIt();
      else if (k === 'h') hearPhrase();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const big = textSize === 'xlarge' ? 'text-3xl' : 'text-2xl';
  const off = disabled || heat;

  return (
    <div data-phrase-card="true" className="mt-2">
      <div className="flex flex-col items-center rounded-2xl border-2 border-cyan-400/60 bg-[#1c1540] px-3 py-2.5 shadow-inner">
        <div className="flex w-full items-center justify-between gap-2">
          <div className="truncate text-[11px] font-bold text-cyan-200">{phrase.mark ? 'Sentence' : 'Phrase'} · {lockLabel}</div>
          <button
            type="button"
            onClick={hearPhrase}
            title={`Hear the ${noun}. You still get crystals.`}
            aria-label={`Hear the ${noun}`}
            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-purple-400/60 bg-[#2a2159] text-cyan-300 hover:border-cyan-300 hover:text-white"
          >
            <Volume2 className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="mt-1.5 flex flex-wrap items-baseline justify-center gap-x-1 gap-y-0.5">
          {words.map((w, i) => (
            <button
              key={`${w}-${i}`}
              type="button"
              data-phrase-word={missed.includes(i) ? 'missed' : 'ok'}
              onClick={() => hearWord(w)}
              title="Tap to hear this word"
              className={`cursor-pointer rounded-lg px-1 font-reading ${big} font-bold leading-snug ${
                missed.includes(i) ? 'bg-amber-500/25 text-amber-200 underline decoration-amber-400 underline-offset-4' : 'text-white hover:text-cyan-200'
              }`}
            >
              {shown[i] ?? w}
            </button>
          ))}
        </div>
        {lines.map((l) => (
          <button
            key={l.id}
            type="button"
            data-phrase-line={l.id}
            disabled={phase === 'model'}
            onClick={() => void sound.speakUI(l.id, l.line)}
            className="mt-1.5 inline-flex cursor-pointer items-start gap-1.5 text-left text-[11px] leading-snug text-purple-100/90 hover:text-white"
          >
            <Volume2 className="mt-0.5 h-3 w-3 shrink-0 text-cyan-300" />
            <span>
              {l.line}
              {spanishRules && <span className="block text-cyan-200/95">{l.es}</span>}
            </span>
          </button>
        ))}
      </div>

      {canMic && (
        <button
          type="button"
          disabled={off || phase === 'opening' || phase === 'checking'}
          onClick={sayIt}
          data-phrase-mic={phase}
          className={`mt-2 flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 px-3 py-2.5 text-sm font-extrabold tracking-wide shadow-lg transition-colors ${
            phase === 'model' ? 'border-cyan-300 bg-cyan-700 text-white' : listening ? 'border-rose-300 bg-rose-600 text-white' : 'border-emerald-300/80 bg-emerald-600 text-white hover:bg-emerald-500'
          } ${off ? 'cursor-not-allowed opacity-50' : ''}`}
        >
          <span className="flex items-center gap-2">
            <Mic className="h-4 w-4" />
            <span>{phase === 'reading' ? 'READ IT (TAP WHEN DONE)' : phase === 'checking' ? 'CHECKING...' : phase === 'opening' ? 'WAIT...' : phase === 'model' ? 'LISTEN (TAP TO GO ON)' : 'SAY IT'}</span>
            {!listening && <span className="font-tabular text-xs text-cyan-200">+{payFor({ mode: 'speak', tries, usedHelp, revealed })}</span>}
          </span>
          {listening && phase !== 'model' && (
            <span className="mt-1.5 block h-1.5 w-full overflow-hidden rounded-full bg-rose-950/70">
              <span className="block h-full bg-amber-300" style={{ width: `${Math.max(6, Math.round(level * 100))}%` }} />
            </span>
          )}
        </button>
      )}

      {!hideChoices && (
        <div className="mt-2 space-y-2">
          <div className="grid grid-cols-3 gap-1.5">
            {choices.map((c, i) => (
              <button
                key={c}
                type="button"
                data-phrase-choice={i + 1}
                disabled={off || listening || out.includes(i)}
                onClick={() => pick(i)}
                aria-label={`${phrase.mark ? 'Sentence' : 'Phrase'} ${i + 1}`}
                className={`flex items-center justify-center gap-1.5 rounded-xl border-2 py-2 transition-colors ${
                  out.includes(i)
                    ? 'cursor-not-allowed border-purple-900/50 bg-[#100c24] text-slate-600'
                    : revealed && c === phrase.text
                    ? 'cursor-pointer border-emerald-400 bg-emerald-500/20 text-emerald-100'
                    : selected === i
                    ? 'cursor-pointer border-cyan-300 bg-cyan-500/25 text-white'
                    : 'cursor-pointer border-purple-500/50 bg-[#211947] text-slate-100 hover:border-cyan-300/70'
                }`}
              >
                <Volume2 className="h-4 w-4 text-cyan-300" />
                <span className="font-tabular text-sm font-bold">{i + 1}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            data-phrase-forge="true"
            disabled={off || listening || selected === null}
            onClick={forge}
            className={`flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-extrabold transition-colors ${
              selected !== null && !off && !listening ? 'cursor-pointer bg-amber-400 text-slate-950 hover:bg-amber-300' : 'cursor-not-allowed bg-[#251d4a] text-purple-300/50'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>Forge</span>
            <span className="font-tabular text-xs">+{payFor({ mode: 'tap', tries, usedHelp, revealed })}</span>
          </button>
        </div>
      )}
    </div>
  );
};

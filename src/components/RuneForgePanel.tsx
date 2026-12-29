import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  AudioLines,
  Flame,
  FlaskConical,
  Languages,
  Mic,
  SlidersHorizontal,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  FORGE_CONFIG,
  getPatternRule,
  LevelConfig,
  PatternKey,
  WordEntry,
} from '../data/level1';
import { readingPayScale } from '../data/battleOrders';
import { getWordGloss } from '../data/ellSpanish';
import { isMultiPartPattern, isSilentETile, isSyllablePattern, sound, tileSoundKey } from '../lib/audio';
import { ComebackQueue, focusCandidates, lockKeyFor, usesComeback } from '../lib/lockRule';
import { countActiveEllSupports, GameSettings } from '../lib/metrics';
import { speech } from '../lib/speech';
import { TapCheck, tapCheckChoices } from '../lib/tapCheck';
import { endingOf, isEndingPattern } from '../data/endingWords'; // S-368
import { isPrefixPattern, PREFIX_CARD } from '../data/prefixWords'; // S-395
import { isPartPattern, partOf, rootCardOf } from '../data/partWords'; // S-415, S-430
import { isLatinPattern, latinCardOf } from '../data/latinWords'; // S-447
import { isGreekPattern, greekCardOf } from '../data/greekWords'; // S-465
import { PHRASE_BANKS, type PhraseEntry } from '../data/phrases'; // S-449
import { PHRASE_WORDS, phraseClip, PhraseDeck } from '../lib/phraseCard'; // S-449, S-479
import { PhraseCard, type PhraseResult } from './PhraseCard'; // S-449
import { PASSAGE_BANKS, type PassageEntry } from '../data/passages'; // S-501
import { PASSAGE_READS, PASSAGE_WORDS, passageClip, PassageDeck, type PassageTurn } from '../lib/passageCard'; // S-501
import { recordSealRead } from '../lib/sealReading'; // S-501
import { PassageCard, type PassageResult } from './PassageCard'; // S-501
import { STORIES, type StoryPart } from '../data/stories'; // S-522
import { loadStoryPlace, nextStoryPlace, saveStoryPlace, STORY_WORDS, storyClip, StoryDeck, storyReads, type StoryResult, type StoryTurn } from '../lib/storyCard'; // S-522
import { StoryCard } from './StoryCard'; // S-522
import { QuickVoiceCheckModal } from './QuickVoiceCheckModal';
import { SoundRuleModal } from './SoundRuleModal';
import { logForgedWord, logHeardWord, logWrongPick, logSealRead } from '../lib/teacherReport';

export interface ForgeStats {
  forged: number;
  firstTry: number;
  crystals: number;
  help: number;
  misses: number;
  runes: number;
  runeFirst: number;
  practice: string[];
  slowBlendUsed?: number;
  meaningTapped?: number;
  voiceFitMatches?: number;
  spanishFitMatches?: number; // S-130
  tapChecks?: number;
  tapCheckRight?: number;
}

// S-128: the line shown when a tap check opens.
export const TAP_CHECK_LINE = 'The mic could not tell those sounds apart. Tap the sound that matches the word, then press Forge.';

interface RecentForgeItem {
  word: string;
  how: string;
  amount: number;
  /** S-501: a passage. Its first words show, and a tap plays the whole passage. */
  passage?: PassageEntry;
  /** S-522: a part of a story. Its title shows, and a tap plays the whole part. */
  story?: StoryPart;
}

export interface PlacementForgeGuide {
  stageNum: number;
  stageTotal: number;
  stageLabel: string;
  wordNum: number;
  wordTotal: number;
  forcedWord: WordEntry | null;
  settled: boolean;
  settledLevelLabel?: string;
  practicePool?: WordEntry[];
}

interface RuneForgePanelProps {
  level: LevelConfig;
  settings: GameSettings;
  unlockedPatterns?: PatternKey[];
  /** S-195: misses in each open lock's current window, so the Forge leans toward the weakest lock. */
  lockMisses?: Partial<Record<PatternKey, number>>;
  placementGuide?: PlacementForgeGuide | null;
  disabled: boolean;
  azureStatus: 'checking' | 'azure' | 'chrome' | 'off';
  tutorialHighlight?: boolean;
  lastWordWarning?: {
    title: string;
    body: string;
    urgent?: boolean;
  } | null;
  teacherMode?: boolean;
  onPay: (amount: number) => void;
  onWordForged: (pattern: PatternKey, firstTryClean: boolean, stats: ForgeStats) => void;
  onMegaForge: () => void;
  onRuleHold: (hold: boolean) => void;
  onWordBusy?: (busy: boolean) => void;
  /** S-449: words left before the next wave, read at the moment a card is picked. */
  wordsLeft?: () => number; // S-433: a try is under way on this word
  onOpenEll: () => void;
}

function getWordPattern(entry: WordEntry, fallback: PatternKey): PatternKey {
  if (entry.pattern) return entry.pattern;
  const m = entry.w.match(/[aeiou]/);
  return (m ? m[0] : fallback) as PatternKey;
}

function hintSoundName(entry: WordEntry, pat: string): string {
  if (pat === 'floss' || pat === 'blend3' || pat.endsWith('_end')) {
    const tile = entry.tiles && typeof entry.targetTileIdx === 'number' ? entry.tiles[entry.targetTileIdx] : undefined;
    return tile || getPatternRule(pat as PatternKey).shortLabel || pat;
  }
  return pat;
}

function hintSoundPhrase(entry: WordEntry, pat: string): string {
  if (isEndingPattern(pat)) return 'base word and its ending'; // S-368
  if (isPrefixPattern(pat) || isLatinPattern(pat)) return 'prefix and its base'; // S-395, S-447
  if (isGreekPattern(pat)) return 'parts of the word'; // S-465
  if (isPartPattern(pat)) return pat === 'roots' ? 'root of the word' : 'ending of the word'; // S-415
  if (isSyllablePattern(pat)) return 'split between the parts'; // S-287
  if (pat === 'soft_c') return 'soft c';
  if (pat === 'soft_g') return 'soft g';
  if (pat === 'long_closed') return 'long vowel';
  if (/^[aeiou]_e$/.test(pat) || pat === 'u_e_oo') return 'silent e';
  return pat.length > 1 ? `"${hintSoundName(entry, pat)}" sound` : 'vowel sound';
}

// S-430: a Shifting Sands mic miss that sits before a heard ending or root. The card stays closed; this line shows.
export function firstPartLine(word: string, tileKnown: boolean): string {
  const got = partOf(word)?.end ? 'ending' : 'root';
  return `You got the ${got}. Check ${tileKnown ? 'this part' : 'the first part'}, then read the word again.`;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const RuneForgePanel: React.FC<RuneForgePanelProps> = ({
  level,
  settings,
  unlockedPatterns = [],
  lockMisses = {},
  placementGuide = null,
  disabled,
  azureStatus,
  tutorialHighlight = false,
  lastWordWarning = null,
  teacherMode = false,
  onPay,
  onWordForged,
  onMegaForge,
  onRuleHold,
  onWordBusy,
  wordsLeft,
  onOpenEll,
}) => {
  const [cur, setCur] = useState<WordEntry>(() => placementGuide?.forcedWord || level.realWords[0]);
  // S-449: the phrase on the card, or null for a single word. cur is then the word of the level inside the phrase.
  const [phrase, setPhrase] = useState<PhraseEntry | null>(null);
  const [phraseBusy, setPhraseBusy] = useState(false);
  const phraseDeckRef = useRef(new PhraseDeck());
  // S-501: the passage on the card, or null. cur is then the word that names the passage's Rift Lock.
  const [passage, setPassage] = useState<PassageTurn | null>(null);
  const passageDeckRef = useRef(new PassageDeck());
  const passageLoggedRef = useRef<{ id: string; tap: boolean } | null>(null);
  const passagePaidRef = useRef<PassageTurn | null>(null); // each read pays once
  // S-522: the part of the story on the card, or null. cur is then the word that names the part's Rift Lock.
  const [story, setStory] = useState<StoryTurn | null>(null);
  const storyDeckRef = useRef(new StoryDeck());
  const storyPaidRef = useRef<StoryTurn | null>(null); // each part pays once
  const wordsLeftRef = useRef(wordsLeft);
  wordsLeftRef.current = wordsLeft;
  const [choices, setChoices] = useState<string[]>([]);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [eliminated, setEliminated] = useState<number[]>([]);
  const [shakeIdx, setShakeIdx] = useState<number | null>(null);
  const [tries, setTries] = useState(0);
  const [speakTries, setSpeakTries] = useState(0);
  // S-341: spoken tries on this word that the checker could not score (nothing heard, or a checker error).
  const noScoreRef = useRef(0);
  const [usedHelp, setUsedHelp] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [showTiles, setShowTiles] = useState(false);
  const [showMeaning, setShowMeaning] = useState(false);
  const [blendTileIdx, setBlendTileIdx] = useState<number | null>(null);
  const [checkTileIdx, setCheckTileIdx] = useState<number | null>(null); // S-430: the tile the mic missed
  const [listening, setListening] = useState(false);
  // S-346: when the word changes or the Forge closes while the mic is open, the listen is cancelled
  // and its result is dropped, so game sound comes back and the old word is never scored.
  const curWordRef = useRef(cur.w);
  curWordRef.current = cur.w;
  const micOpenRef = useRef(false);
  useEffect(() => {
    return () => {
      if (micOpenRef.current) {
        micOpenRef.current = false;
        speech.stop();
        sound.duck(0);
      }
    };
  }, [cur.w]);
  const [micReady, setMicReady] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [scoreDetail, setScoreDetail] = useState<string>('');
  const [streak, setStreak] = useState(0);
  const [recent, setRecent] = useState<RecentForgeItem[]>([]);
  const tapOnlyMode = settings.tapOnlyMode === true;
  const [feedback, setFeedback] = useState<string>(
    tapOnlyMode
      ? 'Read the word. Tap the sound that matches it, then press Forge.'
      : 'Read the word. Say it into the mic or tap each sound to pick the match.'
  );
  const [feedbackTone, setFeedbackTone] = useState<'default' | 'success' | 'amber'>('default');
  const [heatLeft, setHeatLeft] = useState(0);
  const [ruleModal, setRuleModal] = useState<{
    word: string;
    pattern: PatternKey;
    vowelSound?: string;
    tiles?: string[];
    targetTileIdx?: number;
    full: boolean;
  } | null>(null);
  const [voiceCheckModal, setVoiceCheckModal] = useState<{
    pattern: PatternKey;
    word?: string;
  } | null>(null);
  const [voiceCheckOffer, setVoiceCheckOffer] = useState<{
    pattern: PatternKey;
    word?: string;
  } | null>(null);
  const [sessionShowChoices, setSessionShowChoices] = useState(false);
  const [graceVersion, setGraceVersion] = useState(0);
  const [tapCheck, setTapCheck] = useState<TapCheck | null>(null);
  // S-433: the mic is open, a Sound check is up, or this word has been missed and is not forged yet. A Battle Order or a
  // scout report waits for this to end, so it never covers a word in the middle of a try.
  // S-492: a word that has been up for 0.7 seconds is being read, so a card waits for it too (at most 12 seconds). Right after a
  // word is forged the next one is brand new, and that is when a waiting card opens.
  const [reading, setReading] = useState(false);
  useEffect(() => {
    setReading(false);
    const on = window.setTimeout(() => setReading(true), 700);
    const off = window.setTimeout(() => setReading(false), 12000);
    return () => {
      window.clearTimeout(on);
      window.clearTimeout(off);
    };
  }, [cur, phrase, passage, story]);
  const wordBusy = listening || tapCheck !== null || tries > 0 || phraseBusy || reading; // S-449, S-492
  useEffect(() => {
    onWordBusy?.(wordBusy);
  }, [wordBusy, onWordBusy]);
  useEffect(() => () => onWordBusy?.(false), [onWordBusy]);

  const statsRef = useRef<ForgeStats>({
    forged: 0,
    firstTry: 0,
    crystals: 0,
    help: 0,
    misses: 0,
    runes: 0,
    runeFirst: 0,
    practice: [],
    slowBlendUsed: 0,
    meaningTapped: 0,
    voiceFitMatches: 0,
    spanishFitMatches: 0,
    tapChecks: 0,
    tapCheckRight: 0,
  });
  const recentWordsRef = useRef<string[]>([]);
  const fastGuessesRef = useRef<number[]>([]);
  const overheatsRef = useRef(0);
  const shownAtRef = useRef(performance.now());
  const ruleSeenRef = useRef<Record<string, boolean>>({});
  const practiceQueueRef = useRef<WordEntry[]>([]);
  const lastCheckerRef = useRef<'azure' | 'chrome'>('azure'); // S-217: the checker of the last read aloud
  const spokenMissCountRef = useRef<Record<string, number>>({});
  const voiceCheckOfferedRef = useRef<Set<string>>(new Set());
  const unlockedPatternsRef = useRef<PatternKey[]>(unlockedPatterns);
  unlockedPatternsRef.current = unlockedPatterns;
  const lockMissesRef = useRef<Partial<Record<PatternKey, number>>>(lockMisses);
  lockMissesRef.current = lockMisses;
  const comebackRef = useRef(new ComebackQueue());
  const difficultyRef = useRef(settings.difficulty);
  difficultyRef.current = settings.difficulty;
  const placementGuideRef = useRef<PlacementForgeGuide | null>(placementGuide);
  placementGuideRef.current = placementGuide;

  const loadWordEntry = useCallback((next: WordEntry) => {
    recentWordsRef.current = [next.w, ...recentWordsRef.current].slice(0, 6);
    comebackRef.current.noteShown();
    setCur(next);
    setPhrase(null); // S-449
    setPassage(null); // S-501
    setStory(null); // S-522
    setChoices(shuffle([next.w, next.options[0], next.options[1]]));
    setTapCheck(null);
    setSelectedIdx(null);
    setEliminated([]);
    setShakeIdx(null);
    setTries(0);
    setSpeakTries(0);
    noScoreRef.current = 0;
    setUsedHelp(false);
    setRevealed(false);
    setShowTiles(false);
    setShowMeaning(false);
    setBlendTileIdx(null);
    setCheckTileIdx(null); // S-430
    shownAtRef.current = performance.now();
  }, []);

  const pickNextWord = useCallback(() => {
    const pg = placementGuideRef.current;
    if (pg && !pg.settled && pg.forcedWord) {
      loadWordEntry(pg.forcedWord);
      return;
    }

    let next: WordEntry;
    const comeback = !pg && usesComeback(difficultyRef.current) ? comebackRef.current.takeDue() : null;
    if (comeback) {
      // S-195: a missed word comes back 3 words later (Easy and Normal).
      next = comeback;
    } else if (!pg && STORIES[level.id] && storyDeckRef.current.due(wordsLeftRef.current?.())) {
      // S-522: the next part of the level's story. The parts come in order, so they do not lean toward the open locks.
      const turn = storyDeckRef.current.take(STORIES[level.id]);
      loadWordEntry(level.realWords.find((w) => w.w === turn.part.word) || level.realWords[0]);
      setStory(turn);
      return;
    } else if (!pg && PASSAGE_BANKS[level.id] && passageDeckRef.current.due(wordsLeftRef.current?.())) {
      // S-501: about 1 card in 4 is a read of a passage. A new passage leans toward the open locks the way a word does.
      const entryOf = (p: PassageEntry) => level.realWords.find((w) => w.w === p.word);
      const turn = passageDeckRef.current.take(
        PASSAGE_BANKS[level.id].filter((p) => entryOf(p)),
        (list) => {
          const keep = focusCandidates(
            list.map((p) => entryOf(p)!),
            unlockedPatternsRef.current,
            lockMissesRef.current,
            level.vowels.length,
            difficultyRef.current,
            (w) => lockKeyFor(getWordPattern(w, level.vowels[0]), level.lockGroups),
            Math.random
          );
          return list.filter((p) => keep.some((w) => w.w === p.word));
        }
      )!;
      loadWordEntry(entryOf(turn.passage)!);
      setPassage(turn);
      return;
    } else if (!pg && PHRASE_BANKS[level.id] && phraseDeckRef.current.due() && wordsLeftRef.current?.() !== PHRASE_WORDS) {
      // S-449: about 1 card in 4 is a phrase. With two words left before a wave it waits, so the last-word warning always shows. It leans toward the open locks the way a word does.
      const entryOf = (p: PhraseEntry) => level.realWords.find((w) => w.w === p.word);
      const picked = phraseDeckRef.current.take(
        PHRASE_BANKS[level.id].filter((p) => entryOf(p)),
        (list) => {
          const keep = focusCandidates(
            list.map((p) => entryOf(p)!),
            unlockedPatternsRef.current,
            lockMissesRef.current,
            level.vowels.length,
            difficultyRef.current,
            (w) => lockKeyFor(getWordPattern(w, level.vowels[0]), level.lockGroups),
            Math.random
          );
          return list.filter((p) => keep.some((w) => w.w === p.word));
        }
      )!;
      loadWordEntry(entryOf(picked)!);
      setPhrase(picked);
      return;
    } else if (pg && pg.settled && pg.practicePool && pg.practicePool.length > 0) {
      const fresh = pg.practicePool.filter((w) => !recentWordsRef.current.includes(w.w));
      const candidates = fresh.length ? fresh : pg.practicePool;
      next = candidates[Math.floor(Math.random() * candidates.length)];
    } else if (
      !usesComeback(difficultyRef.current) &&
      practiceQueueRef.current.length > 0 &&
      Math.random() < 0.35
    ) {
      next = practiceQueueRef.current.shift()!;
    } else {
      const wantRune = Math.random() < level.runeRate;
      const pool = wantRune ? level.runes : level.realWords;
      const fresh = pool.filter((w) => !recentWordsRef.current.includes(w.w));
      let candidates = fresh.length ? fresh : pool;

      // S-195: focus words on the open locks (src/lib/lockRule.ts). Easy and Normal: from the first word,
      // leaning toward the lock with the most recent misses. Hard and Expert: 75% once a lock has closed.
      candidates = focusCandidates(
        candidates,
        unlockedPatternsRef.current,
        lockMissesRef.current,
        level.vowels.length,
        difficultyRef.current,
        (w) => lockKeyFor(getWordPattern(w, level.vowels[0]), level.lockGroups),
        Math.random
      );

      next = candidates[Math.floor(Math.random() * candidates.length)];
    }

    phraseDeckRef.current.noteWord(); // S-449
    passageDeckRef.current.noteWord(); // S-501
    storyDeckRef.current.noteWord(); // S-522
    loadWordEntry(next);
  }, [level, loadWordEntry]);

  useEffect(() => {
    recentWordsRef.current = [];
    practiceQueueRef.current = [];
    comebackRef.current.clear();
    phraseDeckRef.current.reset(); // S-449
    passageDeckRef.current.reset(); // S-501
    storyDeckRef.current.reset(); // S-522
    passageLoggedRef.current = null;
    spokenMissCountRef.current = {};
    voiceCheckOfferedRef.current.clear();
    setVoiceCheckOffer(null);
    setSessionShowChoices(false);
    setFeedbackTone('default');
    pickNextWord();
  }, [pickNextWord]);

  // Keep Basic Training locked strictly to the active diagnostic probe word,
  // and switch cleanly to confidence-zone practice once placement settles.
  useEffect(() => {
    if (!placementGuide) return;
    if (!placementGuide.settled && placementGuide.forcedWord) {
      loadWordEntry(placementGuide.forcedWord);
    } else if (placementGuide.settled) {
      pickNextWord();
    }
  }, [
    placementGuide?.stageNum,
    placementGuide?.wordNum,
    placementGuide?.settled,
    placementGuide?.forcedWord?.w,
    loadWordEntry,
    pickNextWord,
  ]);

  // Overheat countdown timer
  useEffect(() => {
    if (heatLeft <= 0) return;
    const t = window.setInterval(() => {
      setHeatLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [heatLeft]);

  // If a teacher turns Tap only mode on while a battle is open, clear any leftover mic state and text.
  const lastTapOnlyRef = useRef(tapOnlyMode);
  useEffect(() => {
    if (lastTapOnlyRef.current === tapOnlyMode) return;
    lastTapOnlyRef.current = tapOnlyMode;
    if (tapOnlyMode) {
      setListening(false);
      setMicReady(false);
      setMicLevel(0);
      setScoreDetail('');
      setFeedbackTone('default');
      setFeedback('Read the word. Tap the sound that matches it, then press Forge.');
    }
  }, [tapOnlyMode]);

  const liveEngine = azureStatus === 'checking' ? 'checking' : speech.engine();

  const canUseMic = useMemo(() => {
    if (azureStatus === 'off' || liveEngine === 'off') return false;
    return speech.canCheck(cur, settings.speakRunes);
  }, [azureStatus, liveEngine, cur, settings.speakRunes]);

  const activePattern = getWordPattern(cur, level.vowels[0]);
  const activePatternHasGrace = useMemo(
    () => speech.getPatternGrace(activePattern),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activePattern, graceVersion]
  );
  const activeVoiceProfile = useMemo(
    () => speech.getVoiceProfile(activePattern),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activePattern, graceVersion]
  );
  const activeWordOverride = useMemo(
    () => speech.getWordVoiceOverride(cur.w),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cur.w, graceVersion]
  );
  const hasActiveVoiceFit = activePatternHasGrace || Boolean(activeWordOverride);

  const hideTapChoices =
    canUseMic && !revealed && !sessionShowChoices && !tapCheck && speakTries < settings.speakFirst;

  const calcPayout = useCallback(
    (
      mode: 'tap' | 'speak',
      override?: { tries: number; usedHelp: boolean; revealed: boolean }
    ) => {
      const effTries = override ? override.tries : tries;
      const effHelp = override ? override.usedHelp : usedHelp;
      const effRevealed = override ? override.revealed : revealed;
      // S-163: World 4 rule. Reading pay rises 15% a world from World 4 (1 in Worlds 1 to 3), like the Balance Lab.
      const scale = readingPayScale(level);
      if (effRevealed) return Math.round(FORGE_CONFIG.shown * scale);
      const base =
        cur.kind === 'rune'
          ? FORGE_CONFIG.rune
          : mode === 'speak'
          ? FORGE_CONFIG.speak
          : FORGE_CONFIG.real;
      if (effTries > 0 || effHelp) {
        const refBase = cur.kind === 'rune' ? FORGE_CONFIG.rune : FORGE_CONFIG.real;
        const share =
          settings.difficulty === 'expert' && effTries === 1 && !effHelp
            ? FORGE_CONFIG.expertSecondShare
            : FORGE_CONFIG.helpShare;
        return Math.round(Math.round(refBase * share) * scale);
      }
      return Math.round(base * scale);
    },
    [cur.kind, level, revealed, settings.difficulty, tries, usedHelp]
  );

  const currentPayout = (mode: 'tap' | 'speak') => calcPayout(mode);

  const triggerOverheatIfSpamming = () => {
    const now = performance.now();
    if (now - shownAtRef.current < FORGE_CONFIG.fastGuessMs) {
      fastGuessesRef.current.push(now);
      fastGuessesRef.current = fastGuessesRef.current.filter((ts) => now - ts < 9000);
      if (fastGuessesRef.current.length >= 2) {
        fastGuessesRef.current = [];
        overheatsRef.current += 1;
        const secs =
          overheatsRef.current === 1 ? FORGE_CONFIG.cooldownFirst : FORGE_CONFIG.cooldownLater;
        setHeatLeft(secs);
        setFeedback('The forge is overheating. Slow down and read each word.');
        sound.speakUI('forge.overheat', 'The forge is overheating. Read each one.');
      }
    }
  };

  const completeForge = useCallback(
    (
      mode: 'tap' | 'speak',
      usedVoiceFit = false,
      override?: { tries: number; usedHelp: boolean; revealed: boolean }
    ) => {
      const effTries = override ? override.tries : tries;
      const effHelp = override ? override.usedHelp : usedHelp;
      const effRevealed = override ? override.revealed : revealed;
      const firstClean = effTries === 0 && !effHelp && !effRevealed;
      let amount = calcPayout(mode, override);
      let mega = false;
      const nextStreak = firstClean ? streak + 1 : 0;

      if (nextStreak >= FORGE_CONFIG.megaPips) {
        mega = true;
        amount += FORGE_CONFIG.mega;
        setStreak(0);
      } else {
        setStreak(nextStreak);
      }

      const st = statsRef.current;
      st.forged += 1;
      st.crystals += amount;
      if (firstClean) st.firstTry += 1;
      if (effHelp) st.help += 1;
      if (usedVoiceFit) st.voiceFitMatches = (st.voiceFitMatches || 0) + 1;
      if (cur.kind === 'rune') {
        st.runes += 1;
        if (firstClean) st.runeFirst += 1;
      }
      if (!firstClean && !st.practice.includes(cur.w)) {
        st.practice.push(cur.w);
      }
      if (effRevealed) {
        practiceQueueRef.current.push(cur);
      }
      if (!firstClean && usesComeback(settings.difficulty)) {
        comebackRef.current.addMiss(cur);
      }

      const howLabel = effRevealed
        ? 'shown'
        : mode === 'speak' && firstClean
        ? 'said it, first try'
        : cur.kind === 'rune' && firstClean
        ? 'rune, first try'
        : effHelp
        ? 'heard it first'
        : effTries > 0
        ? 'second try'
        : 'first try';

      setRecent((prev) => [{ word: cur.w, how: howLabel, amount }, ...prev].slice(0, 4));
      onPay(amount);

      const pattern = getWordPattern(cur, level.vowels[0]);
      // S-217: the teacher report log (which checker scored the word: the speech worker, Chrome, or a tap)
      logForgedWord({
        w: cur.w,
        pattern,
        kind: cur.kind,
        firstTry: firstClean,
        checker: mode === 'tap' ? 'tap' : lastCheckerRef.current,
      });
      onWordForged(pattern, firstClean, { ...st, practice: [...st.practice] });
      setFeedbackTone('default');

      if (mega) {
        setFeedback(`Mega Forge! Radiant light blasts every rift creature (+${FORGE_CONFIG.mega} crystals).`);
        sound.speakUI('forge.mega', 'Mega Forge! Light blasts the rift creatures.');
        onMegaForge();
      } else if (effRevealed) {
        sound.sfx('select');
        setFeedback("Forged. You'll see this word again soon.");
      } else if (effTries > 0) {
        sound.sfx('select');
        const expertHalf = settings.difficulty === 'expert' && effTries === 1 && !effHelp;
        setFeedback(
          expertHalf
            ? usedVoiceFit
              ? 'Second try, and it landed (matched your voice profile). Half crystals.'
              : 'Second try, and it landed. Half crystals.'
            : usedVoiceFit
            ? 'Second try, and it landed (matched your voice profile).'
            : 'Second try, and it landed.'
        );
      } else if (effHelp) {
        sound.sfx('select');
        setFeedback('Forged. Using the speaker is a smart move.');
      } else {
        sound.sfx('hit');
        if (usedVoiceFit) {
          setFeedback('Clean read (matched your voice profile).');
        } else {
          const lines = ['Clean read.', 'Forged.', 'Sharp.', 'Locked in.'];
          setFeedback(lines[st.forged % lines.length]);
        }
      }

      // During active Basic Training tiers, the parent updates placementGuide.forcedWord immediately
      if (!placementGuideRef.current || placementGuideRef.current.settled) {
        pickNextWord();
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      calcPayout,
      cur,
      onMegaForge,
      onPay,
      onWordForged,
      pickNextWord,
      revealed,
      settings.difficulty,
      streak,
      tries,
      usedHelp,
    ]
  );

  // S-449: a phrase is done. It pays like two words of the same result, counts as two reads toward its word's lock and as two
  // pips of the Mega Forge streak.
  const phrasePay = (r: PhraseResult) => PHRASE_WORDS * calcPayout(r.mode, r);
  const completePhrase = (r: PhraseResult) => {
    if (!phrase) return;
    const clean = r.tries === 0 && !r.usedHelp && !r.revealed;
    let amount = phrasePay(r);
    const pips = clean ? streak + PHRASE_WORDS : 0;
    const mega = pips >= FORGE_CONFIG.megaPips;
    if (mega) amount += FORGE_CONFIG.mega;
    setStreak(mega ? pips - FORGE_CONFIG.megaPips : pips);
    const st = statsRef.current;
    st.forged += PHRASE_WORDS;
    st.crystals += amount;
    st.misses += r.tries;
    if (clean) st.firstTry += PHRASE_WORDS;
    if (r.usedHelp) st.help += 1;
    if (!clean && !st.practice.includes(cur.w)) st.practice.push(cur.w);
    setRecent((prev) =>
      [{ word: phrase.text, how: r.revealed ? 'shown' : r.usedHelp ? 'heard it first' : r.tries > 0 ? 'second try' : 'first try', amount }, ...prev].slice(0, 4)
    );
    onPay(amount);
    const pattern = getWordPattern(cur, level.vowels[0]);
    logForgedWord({ w: cur.w, pattern, kind: 'real', firstTry: clean, checker: r.mode === 'tap' ? 'tap' : 'azure' });
    for (let i = 0; i < PHRASE_WORDS; i++) onWordForged(pattern, clean, { ...st, practice: [...st.practice] });
    setFeedbackTone('default');
    if (mega) {
      setFeedback(`Mega Forge! Radiant light blasts every rift creature (+${FORGE_CONFIG.mega} crystals).`);
      sound.speakUI('forge.mega', 'Mega Forge! Light blasts the rift creatures.');
      onMegaForge();
    } else {
      sound.sfx(clean ? 'hit' : 'select');
      const noun = phrase.mark ? 'sentence' : 'phrase'; // S-479
      setFeedback(clean ? `Smooth. That ${noun} counts as two words.` : r.revealed ? 'Forged. You will see it again.' : `Forged. That ${noun} counts as two words.`);
    }
    pickNextWord();
  };

  // S-501: one read of a passage is right. It pays like three words of the same result, counts as three reads toward its lock and as
  // three pips of the Mega Forge streak. The card asks for the next word itself, because it can stay up to show the student's gain.
  const passagePay = (r: { mode: 'speak' | 'tap'; tries: number; usedHelp: boolean; revealed: boolean }) => PASSAGE_WORDS * calcPayout(r.mode, r);
  const completePassage = (r: PassageResult) => {
    if (!passage || passagePaidRef.current === passage) return;
    passagePaidRef.current = passage;
    const p = passage.passage;
    passageDeckRef.current.done(r.score);
    const clean = r.tries === 0 && !r.usedHelp && !r.revealed;
    let amount = passagePay(r);
    const pips = clean ? streak + PASSAGE_WORDS : 0;
    const mega = pips >= FORGE_CONFIG.megaPips;
    if (mega) amount += FORGE_CONFIG.mega;
    setStreak(mega ? pips - FORGE_CONFIG.megaPips : pips);
    const st = statsRef.current;
    st.forged += PASSAGE_WORDS;
    st.crystals += amount;
    st.misses += r.tries;
    if (clean) st.firstTry += PASSAGE_WORDS;
    if (r.usedHelp) st.help += 1;
    // Only words the student really missed go on the practice list, and only words of this level.
    for (const w of r.missedWords) if (level.realWords.some((e) => e.w === w) && !st.practice.includes(w)) st.practice.push(w);
    setRecent((prev) =>
      [
        { word: `${p.sentences[0].split(' ').slice(0, 4).join(' ')}...`, how: r.revealed ? 'shown' : r.usedHelp ? 'heard it first' : r.tries > 0 ? 'second try' : 'first try', amount, passage: p },
        ...prev,
      ].slice(0, 4)
    );
    onPay(amount);
    const pattern = getWordPattern(cur, level.vowels[0]);
    const logWord = r.missedWords[0] || cur.w;
    if (r.usedHelp) logHeardWord(logWord);
    logForgedWord({ w: logWord, pattern, kind: 'real', firstTry: r.tries === 0, checker: r.mode === 'tap' ? 'tap' : 'azure' });
    // Saved like a Rift Seal read. A record holds one passage: the first one of the battle (a first read aloud beats a tap read).
    const tap = r.mode === 'tap';
    const speed = r.score ? recordSealRead(p.id, 'passage', { wcpm: r.score.first.wcpm, wordsRight: r.score.first.right, wordsTotal: r.score.first.total }) : null;
    const was = passageLoggedRef.current;
    if (!was || was.id === p.id || (was.tap && !tap)) {
      passageLoggedRef.current = { id: p.id, tap };
      logSealRead(
        r.score
          ? { passage: p.id, length: 'passage', mode: 'aloud', right: r.score.first.right, total: r.score.first.total, wcpm: r.score.first.wcpm, missed: r.missedWords, cold: speed?.isFirst === true }
          : { passage: p.id, length: 'passage', mode: 'tap', right: r.tries === 0 ? 1 : 0, total: 1, wcpm: null }
      );
    }
    for (let i = 0; i < PASSAGE_WORDS; i++) onWordForged(pattern, clean, { ...st, practice: [...st.practice] });
    setFeedbackTone('default');
    if (mega) {
      setFeedback(`Mega Forge! Radiant light blasts every rift creature (+${FORGE_CONFIG.mega} crystals).`);
      sound.speakUI('forge.mega', 'Mega Forge! Light blasts the rift creatures.');
      onMegaForge();
    } else {
      sound.sfx(clean ? 'hit' : 'select');
      const again = passage.read < PASSAGE_READS ? ' You will read it again soon.' : ''; // S-521
      setFeedback(`${clean ? 'Smooth.' : 'Forged.'} That read counts as three words.${again}`);
    }
  };

  // S-522: one part of the story is read and its question is answered. The part pays like four words of the same result, and a right
  // first answer like one more word read right. It counts as four or five reads (storyReads), so crystals a word stay the same as ever.
  const storyPay = (r: { mode: 'speak' | 'tap'; tries: number; usedHelp: boolean; revealed: boolean }) => STORY_WORDS * calcPayout(r.mode, r);
  const storyAnswerPay = calcPayout(canUseMic ? 'speak' : 'tap', { tries: 0, usedHelp: false, revealed: false });
  const completeStory = (r: StoryResult) => {
    if (!story || storyPaidRef.current === story) return;
    storyPaidRef.current = story;
    const p = story.part;
    saveStoryPlace(story.story, nextStoryPlace(story.story, loadStoryPlace(story.story)));
    const reads = storyReads(r);
    const clean = reads[0];
    let amount = storyPay(r) + (r.answerRight ? storyAnswerPay : 0);
    const pips = clean ? streak + reads.length : 0;
    const mega = pips >= FORGE_CONFIG.megaPips;
    if (mega) amount += FORGE_CONFIG.mega;
    setStreak(mega ? pips - FORGE_CONFIG.megaPips : pips);
    const st = statsRef.current;
    st.forged += reads.length;
    st.crystals += amount;
    st.misses += r.tries;
    st.firstTry += reads.filter(Boolean).length;
    if (r.usedHelp) st.help += 1;
    // Only words the student really missed go on the practice list, and only words of this level.
    for (const w of r.missedWords) if (level.realWords.some((e) => e.w === w) && !st.practice.includes(w)) st.practice.push(w);
    setRecent((prev) =>
      [
        { word: p.title, how: r.revealed ? 'shown' : r.usedHelp ? 'heard it first' : r.tries > 0 ? 'second try' : 'first try', amount, story: p },
        ...prev,
      ].slice(0, 4)
    );
    onPay(amount);
    const pattern = getWordPattern(cur, level.vowels[0]);
    const logWord = r.missedWords[0] || cur.w;
    if (r.usedHelp) logHeardWord(logWord);
    logForgedWord({ w: logWord, pattern, kind: 'real', firstTry: r.tries === 0, checker: r.mode === 'tap' ? 'tap' : 'azure' });
    // Saved like a Rift Seal read. A record holds one part: the first one of the battle (a first read aloud beats a tap answer).
    const tap = !r.score;
    const speed = r.score ? recordSealRead(p.id, 'passage', { wcpm: r.score.first.wcpm, wordsRight: r.score.first.right, wordsTotal: r.score.first.total }) : null;
    const was = passageLoggedRef.current;
    if (!was || (was.tap && !tap)) {
      passageLoggedRef.current = { id: p.id, tap };
      logSealRead(
        r.score
          ? { passage: p.id, length: 'passage', mode: 'aloud', right: r.score.first.right, total: r.score.first.total, wcpm: r.score.first.wcpm, missed: r.missedWords, cold: speed?.isFirst === true }
          : { passage: p.id, length: 'passage', mode: 'tap', right: r.answerRight ? 1 : 0, total: 1, wcpm: null }
      );
    }
    for (const ok of reads) onWordForged(pattern, ok, { ...st, practice: [...st.practice] });
    setFeedbackTone('default');
    const end = story.n === story.story.parts.length ? ' That was the last part of the story.' : ' The story goes on soon.';
    if (mega) {
      setFeedback(`Mega Forge! Radiant light blasts every rift creature (+${FORGE_CONFIG.mega} crystals).${end}`);
      sound.speakUI('forge.mega', 'Mega Forge! Light blasts the rift creatures.');
      onMegaForge();
    } else {
      sound.sfx(r.answerRight ? 'hit' : 'select');
      setFeedback(`${r.answerRight ? 'Right. That part counts as five words.' : 'Forged. That part counts as four words.'}${end}`);
    }
  };

  const playtestMode: 'speak' | 'tap' = canUseMic ? 'speak' : 'tap';
  const playtestPayouts = {
    first: calcPayout(playtestMode, { tries: 0, usedHelp: false, revealed: false }),
    second: calcPayout(playtestMode, { tries: 1, usedHelp: false, revealed: false }),
    missed2: calcPayout(playtestMode, { tries: 2, usedHelp: false, revealed: true }),
  };

  const handlePlaytestWord = (outcome: 'first' | 'second' | 'missed2') => {
    if (disabled || listening) return;
    if (story) {
      completeStory({ mode: playtestMode, tries: outcome === 'first' ? 0 : outcome === 'second' ? 1 : 2, usedHelp: false, revealed: outcome === 'missed2', answerRight: outcome === 'first', score: null, missedWords: [] }); // S-522
      pickNextWord();
      return;
    }
    if (passage) {
      completePassage({ mode: playtestMode, tries: outcome === 'first' ? 0 : outcome === 'second' ? 1 : 2, usedHelp: false, revealed: outcome === 'missed2', score: null, missedWords: [] }); // S-501
      pickNextWord();
      return;
    }
    if (phrase) {
      completePhrase({ mode: playtestMode, tries: outcome === 'first' ? 0 : outcome === 'second' ? 1 : 2, usedHelp: false, revealed: outcome === 'missed2' }); // S-449
      return;
    }
    if (outcome === 'second') {
      statsRef.current.misses += Math.max(0, 1 - tries);
      completeForge(playtestMode, false, { tries: 1, usedHelp: false, revealed: false });
      return;
    }
    if (outcome === 'missed2') {
      statsRef.current.misses += Math.max(0, 2 - tries);
      completeForge(playtestMode, false, { tries: 2, usedHelp: false, revealed: true });
      return;
    }
    completeForge(playtestMode, false, { tries: 0, usedHelp: false, revealed: false });
  };

  const handleHearWord = () => {
    if (disabled || listening) return;
    setUsedHelp(true);
    logHeardWord(cur.w); // S-217
    setBlendTileIdx(null);
    sound.sfx('tap');
    sound.speakWord(cur.w);
  };

  const handleHearWordSlow = () => {
    if (disabled || listening) return;
    setUsedHelp(true);
    logHeardWord(cur.w); // S-217
    setShowTiles(true);
    statsRef.current.slowBlendUsed = (statsRef.current.slowBlendUsed || 0) + 1;
    sound.sfx('tap');
    void sound.speakWordSlow(
      cur.w,
      cur.tiles,
      setBlendTileIdx,
      cur.vowelSound,
      getWordPattern(cur, level.vowels[0]),
      cur.targetTileIdx
    );
  };

  const handlePickSound = (idx: number) => {
    if (disabled || heatLeft > 0 || listening || eliminated.includes(idx) || idx >= choices.length) return;
    if (feedbackTone !== 'default') {
      setFeedbackTone('default');
      setFeedback(
        tapOnlyMode
          ? 'Read the word. Tap the sound that matches it, then press Forge.'
          : 'Read the word. Say it into the mic or tap each sound to pick the match.'
      );
    }
    setSelectedIdx(idx);
    sound.sfx('tap');
    sound.speakWord(choices[idx]);
  };

  const openRuleForCurrent = (forceFull = false) => {
    const lockPat = getWordPattern(cur, level.vowels[0]);
    // S-368: the ending's own card first. Once that has been seen, a word that doubles a letter or drops an e shows that card.
    // S-415: a root word shows the card for its own root once the roots card has been seen.
    const spelling = isEndingPattern(lockPat) ? endingOf(cur.w)?.rule : lockPat === 'roots' ? rootCardOf(cur.w) : isLatinPattern(lockPat) ? latinCardOf(cur.w) : isGreekPattern(lockPat) ? greekCardOf(cur.w) : undefined; // S-447: im- that means not, n to m
    // S-395: a prefix word shows the card that says what a prefix is once, before its own card.
    const firstPrefix = isPrefixPattern(lockPat) && !ruleSeenRef.current[PREFIX_CARD];
    const p: PatternKey = firstPrefix ? PREFIX_CARD : spelling && ruleSeenRef.current[lockPat] ? spelling : lockPat;
    const isFull = forceFull || !ruleSeenRef.current[p];
    ruleSeenRef.current[p] = true;
    onRuleHold(true);
    setRuleModal({
      word: cur.w,
      pattern: p,
      vowelSound: cur.vowelSound,
      tiles: cur.tiles,
      targetTileIdx: cur.targetTileIdx,
      full: isFull,
    });
  };

  const handleForgeTap = () => {
    if (disabled || heatLeft > 0 || listening || selectedIdx === null) return;
    setFeedbackTone('default');
    const picked = choices[selectedIdx];
    if (tapCheck) {
      handleTapCheckAnswer(picked);
      return;
    }
    if (picked === cur.w) {
      completeForge('tap');
      return;
    }

    // Wrong choice: never lose crystals, teach with Sound Rule on first miss
    logWrongPick(cur.w, picked); // S-217
    const nextTries = tries + 1;
    setTries(nextTries);
    statsRef.current.misses += 1;
    setEliminated((prev) => [...prev, selectedIdx]);
    setSelectedIdx(null);
    setShakeIdx(selectedIdx);
    window.setTimeout(() => setShakeIdx(null), 350);
    sound.sfx('soft');
    triggerOverheatIfSpamming();

    if (nextTries === 1) {
      setShowTiles(true);
      const pat = getWordPattern(cur, level.vowels[0]);
      setFeedback(`Look at the ${hintSoundPhrase(cur, pat)}, then try again.`);
      openRuleForCurrent(false);
    } else {
      setRevealed(true);
      setShowTiles(true);
      const correctIdx = choices.indexOf(cur.w);
      setSelectedIdx(correctIdx);
      setFeedback('Here it is. Listen, then tap Forge.');
      sound.speakWord(cur.w);
    }
  };

  // S-128: the student answers a tap check. Right counts as this try read aloud (first try pays
  // like a first-try spoken read). Wrong is a normal miss, and the word's own three choices come back.
  const handleTapCheckAnswer = (picked: string) => {
    setTapCheck(null);
    if (picked === cur.w) {
      statsRef.current.tapCheckRight = (statsRef.current.tapCheckRight || 0) + 1;
      completeForge('speak', false);
      return;
    }
    logWrongPick(cur.w, picked); // S-217
    const nextTries = tries + 1;
    setTries(nextTries);
    setSpeakTries((n) => n + 1);
    statsRef.current.misses += 1;
    const normal = shuffle([cur.w, cur.options[0], cur.options[1]]);
    setChoices(normal);
    setEliminated([]);
    setSelectedIdx(null);
    sound.sfx('soft');
    triggerOverheatIfSpamming();
    const pat = getWordPattern(cur, level.vowels[0]);
    if (nextTries === 1) {
      setShowTiles(true);
      setFeedback(`Look at the ${hintSoundPhrase(cur, pat)}, then try again.`);
      openRuleForCurrent(false);
    } else {
      setRevealed(true);
      setShowTiles(true);
      setSelectedIdx(normal.indexOf(cur.w));
      setFeedback('Here it is. Listen, then tap Forge.');
      sound.speakWord(cur.w);
    }
  };

  const openVoiceCheck = (pat: PatternKey, word?: string) => {
    sound.stopSpeaking();
    speech.stop();
    onRuleHold(true);
    setVoiceCheckModal({ pattern: pat, word });
  };

  const handleSpeak = async () => {
    if (disabled || heatLeft > 0 || !canUseMic || tapCheck) return;
    if (listening) {
      // Clicking again while listening submits right away for fast readers
      speech.submitNow();
      return;
    }
    const pat = getWordPattern(cur, level.vowels[0]);
    sound.stopSpeaking();
    sound.duck(2);
    setCheckTileIdx(null); // S-432: the lit tile is for the try before; a Sound check on this try must not keep it
    setListening(true);
    onWordBusy?.(true); // S-492: told at once, so a card that is due in this same moment waits and never covers an open mic
    setMicReady(false);
    setMicLevel(0);
    setFeedbackTone('default');
    setFeedback('Opening mic...');
    const startedWord = cur.w; // S-346
    micOpenRef.current = true;

    const res = await speech.listen(
      { ...cur, pattern: pat },
      {
        // S-276: with locks by sound, every spelling in a group is taught on this level.
        taughtPatterns: [...level.vowels, ...Object.keys(level.lockGroups || {})],
        onReady: () => {
          setMicReady(true);
          setFeedback('Speak now... tap again when done.');
        },
        onLevel: (lvl) => setMicLevel(lvl),
      }
    );
    sound.duck(0);
    setListening(false);
    setMicReady(false);
    setMicLevel(0);
    micOpenRef.current = false;
    // S-346: the word changed while the mic was open. Drop this result.
    if (curWordRef.current !== startedWord) return;
    if (res.engine === 'azure' || res.engine === 'chrome') lastCheckerRef.current = res.engine; // S-217

    // A teacher turned Tap only mode on while the mic was open: drop the result, show the tap text.
    if (speech.isTapOnly()) {
      setScoreDetail('');
      setFeedback('Read the word. Tap the sound that matches it, then press Forge.');
      return;
    }

    const detailLine = res.heard
      ? `Heard "${res.heard}" · ${res.engine}: ${res.note}`
      : `${res.engine}: ${res.note}`;
    setScoreDetail(detailLine);

    if (res.outcome === 'match') {
      if (res.diagnostic?.usedSpanishFit) {
        statsRef.current.spanishFitMatches = (statsRef.current.spanishFitMatches || 0) + 1; // S-130
      }
      completeForge('speak', Boolean(res.diagnostic?.usedProfile));
      return;
    }

    // S-128: speech could not tell an accent from a decoding slip. Ask with two sound choices.
    if (res.outcome === 'tapcheck' && res.tapCheck) {
      statsRef.current.tapChecks = (statsRef.current.tapChecks || 0) + 1;
      setTapCheck(res.tapCheck);
      setChoices(shuffle(tapCheckChoices(res.tapCheck, cur.options, (w) => sound.hasWordClip(w))));
      setEliminated([]);
      setSelectedIdx(null);
      setFeedback(TAP_CHECK_LINE);
      sound.speakUI('forge.tapCheck', TAP_CHECK_LINE);
      return;
    }

    // S-341: speech is never required. When the mic cannot score this word, the sound choices show.
    if (res.outcome === 'down') {
      setSpeakTries(settings.speakFirst);
      setFeedback(res.reason || 'Microphone unavailable. Tap mode works for every word.');
      return;
    }

    if (res.outcome === 'switch') {
      setSpeakTries(settings.speakFirst);
      setFeedback('Speak mode could not check this word right now. Use the sound choices below.');
      return;
    }

    if (res.outcome === 'again' || res.outcome === 'nothing') {
      noScoreRef.current += 1;
      if (noScoreRef.current >= 2) {
        setSpeakTries(settings.speakFirst);
        setFeedback(
          res.outcome === 'again'
            ? 'The checker missed that one again. Use the sound choices below, or press the mic to try again.'
            : 'The mic caught no word. Use the sound choices below, or press SAY IT to try again.'
        );
        return;
      }
      setFeedback(
        res.outcome === 'again'
          ? 'The checker missed that one. Press the mic and say it again.'
          : 'The mic caught no word. Press SAY IT and read it clearly.'
      );
      return;
    }

    const nextTries = tries + 1;
    setTries(nextTries);
    setSpeakTries((s) => s + 1);
    statsRef.current.misses += 1;
    sound.sfx('soft');

    // Cumulative genuine spoken misses for this sound in the current level (real words only; runes and consonant swaps never open Voice Check)
    // S-432: the mic heard the ending and placed the slip before it, so it hears this voice. That miss is a reading slip and
    // does not count toward the mic check.
    if (cur.kind !== 'rune' && res.diagnostic?.kind !== 'consonant' && !(isPartPattern(pat) && res.diagnostic?.firstPart)) {
      const nextPatMisses = (spokenMissCountRef.current[pat] || 0) + 1;
      spokenMissCountRef.current[pat] = nextPatMisses;

      const shouldAutoOpenVoiceCheck =
        nextPatMisses >= 3 && !voiceCheckOfferedRef.current.has(pat);

      if (nextPatMisses >= 3) {
        setVoiceCheckOffer({ pattern: pat, word: cur.w });
      }

      if (shouldAutoOpenVoiceCheck) {
        voiceCheckOfferedRef.current.add(pat);
        setShowTiles(true);
        if (nextTries >= 2) {
          setRevealed(true);
          const correctIdx = choices.indexOf(cur.w);
          if (correctIdx >= 0) setSelectedIdx(correctIdx);
        }
        setFeedback(
          `Let's run a quick mic check on ${getPatternRule(pat).label} so Speak Mode fits your voice.`
        );
        openVoiceCheck(pat, cur.w);
        return;
      }
    }

    // S-430: the ending (or the root) was heard and the miss sits before it. Its card would teach what the student just did
    // right, so the card stays closed: the line says so, and the missed tile lights up and plays its sound.
    const firstPart = isPartPattern(pat) && cur.kind !== 'rune' ? res.diagnostic?.firstPart : undefined;
    if (nextTries === 1 && firstPart) {
      const tileArr = cur.tiles || [];
      const t = typeof firstPart.tile === 'number' && firstPart.tile >= 0 && firstPart.tile < tileArr.length ? firstPart.tile : null;
      setShowTiles(true);
      setCheckTileIdx(t);
      setFeedback(firstPartLine(cur.w, t !== null));
      if (t !== null) {
        void sound.speakPhoneme(tileSoundKey(tileArr, t, { pattern: String(pat), vowelSound: cur.vowelSound, targetTileIdx: cur.targetTileIdx }));
      }
    } else if (nextTries === 1) {
      setShowTiles(true);
      setFeedback(`Let's check the ${hintSoundPhrase(cur, pat)}, then read it again.`);
      openRuleForCurrent(false);
    } else {
      setCheckTileIdx(null); // S-430
      setRevealed(true);
      setShowTiles(true);
      const correctIdx = choices.indexOf(cur.w);
      if (correctIdx >= 0) setSelectedIdx(correctIdx);
      setFeedback(
        tapOnlyMode ? 'Listen to the word, then tap Forge.' : 'Listen to the word, then say it or tap Forge.'
      );
      sound.speakWord(cur.w);
    }
  };

  // Keyboard shortcuts (1, 2, 3, F, M, H)
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (disabled || ruleModal || voiceCheckModal || heatLeft > 0 || phrase || passage || story) return; // S-449, S-501, S-522: these cards have their own keys
      if (ev.target instanceof HTMLInputElement || ev.target instanceof HTMLTextAreaElement) return;
      if (ev.key === '1' || ev.key === '2' || ev.key === '3') {
        if (!hideTapChoices) handlePickSound(Number(ev.key) - 1);
      } else if (ev.key === 'f' || ev.key === 'F') {
        if (!hideTapChoices && selectedIdx !== null) handleForgeTap();
      } else if (ev.key === 'm' || ev.key === 'M') {
        if (canUseMic && !listening) handleSpeak();
      } else if (ev.key === 'h' || ev.key === 'H') {
        handleHearWord();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const textScaleClass =
    settings.textSize === 'xlarge'
      ? 'text-5xl'
      : settings.textSize === 'large'
      ? 'text-4xl'
      : 'text-4xl';

  return (
    <>
      <aside
        data-tut="forge"
        className={`flex h-full w-[316px] xl:w-[344px] shrink-0 flex-col overflow-y-auto border-l-2 bg-[#151030] p-3 text-slate-100 select-none ${
          tutorialHighlight
            ? 'border-amber-300 shadow-[inset_0_0_24px_rgba(251,191,36,0.22)]'
            : 'border-purple-500/60'
        }`}
      >
        {/* Header, Español Button & Streak */}
        <div className="flex items-center justify-between gap-1.5 shrink-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => sound.speakUI('forge.title', 'Rune Forge')}
              aria-label="Hear Rune Forge"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-purple-400/60 bg-[#251d4d] text-cyan-300 hover:border-cyan-300 cursor-pointer"
            >
              <Volume2 className="h-3.5 w-3.5" />
            </button>
            <h2 className="font-display text-sm font-extrabold tracking-wider text-purple-100 uppercase truncate">
              Rune Forge
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {(() => {
              const ellCount = countActiveEllSupports(settings);
              return (
                <button
                  type="button"
                  disabled={listening}
                  onClick={() => {
                    sound.stopSpeaking();
                    sound.sfx('tap');
                    onOpenEll();
                  }}
                  title="Spanish help"
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                    ellCount > 0
                      ? 'border-emerald-400/75 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30'
                      : 'border-cyan-400/50 bg-[#231b4a] text-cyan-200 hover:border-cyan-300 hover:text-white'
                  }`}
                >
                  <Languages className="h-3 w-3 shrink-0" />
                  <span>Español</span>
                </button>
              );
            })()}

            <div className="flex items-center gap-1 rounded-full border border-amber-400/70 bg-[#271b48] px-2 py-0.5 font-tabular text-xs font-extrabold text-amber-300">
              <Flame className="h-3.5 w-3.5 text-amber-400 fill-amber-400/40" />
              <span>x{streak}</span>
            </div>
          </div>
        </div>

        {/* Mega Forge Progress Pips */}
        <div className="mt-2 shrink-0">
          <div className="flex gap-1">
            {Array.from({ length: FORGE_CONFIG.megaPips }).map((_, idx) => (
              <div
                key={idx}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  idx < streak ? 'bg-amber-400' : 'bg-[#2c2254]'
                }`}
              />
            ))}
          </div>
          <p className="mt-1 text-[11px] text-purple-200/80">
            {FORGE_CONFIG.megaPips - streak} more for Mega Forge (+{FORGE_CONFIG.mega})
          </p>
        </div>

        {/* Last-Word Build Warning right above the word so students never miss it */}
        {lastWordWarning && (
          <div
            role="status"
            className={`mt-2 flex items-start gap-2 rounded-xl border-2 px-2.5 py-2 shrink-0 ${
              lastWordWarning.urgent
                ? 'border-amber-300 bg-amber-500/25 text-amber-50 animate-tutorial-pulse'
                : 'border-amber-400/85 bg-amber-500/18 text-amber-100'
            }`}
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <div className="min-w-0 leading-snug">
              <div className="text-xs font-extrabold text-amber-200">
                {lastWordWarning.title}
              </div>
              <div className="mt-0.5 text-[11px] text-amber-100/90">
                {lastWordWarning.body}
              </div>
              {settings.spanishCaptions && (
                <div className="mt-0.5 text-[10px] font-medium text-cyan-200/95">
                  Construye o mejora torres antes de la siguiente palabra.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Basic Training Tier Progress Line */}
        {placementGuide && (
          <div className="mt-2 rounded-xl border border-emerald-400/45 bg-emerald-950/35 px-2.5 py-1.5 text-[11px] leading-snug shrink-0">
            {placementGuide.settled ? (
              <div className="font-semibold text-emerald-200">
                Starting Level Ready:{' '}
                <span className="text-white">{placementGuide.settledLevelLabel}</span>
                <span className="text-emerald-300/80"> · Finish the Graduation Wave</span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-1 text-emerald-100">
                <span className="font-bold text-emerald-300">
                  Tier {placementGuide.stageNum}/{placementGuide.stageTotal}: {placementGuide.stageLabel}
                </span>
                <span className="font-tabular font-extrabold text-cyan-200">
                  Word {placementGuide.wordNum} of {placementGuide.wordTotal}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Target Word Box + SAY IT + Sound Choices + Forge wrapped for spotlight tutorial Step 6 */}
        <div data-tut="forge-controls" className="shrink-0">
        {story ? (
          <StoryCard
            key={`${story.part.id}-${story.startsOver}`}
            turn={story}
            lockLabel={level.lockNames?.[lockKeyFor(getWordPattern(cur, level.vowels[0]), level.lockGroups)]?.shortLabel || getPatternRule(getWordPattern(cur, level.vowels[0])).label}
            disabled={disabled || ruleModal !== null || voiceCheckModal !== null}
            heat={heatLeft > 0}
            micAllowed={canUseMic}
            speakFirst={settings.speakFirst}
            textSize={settings.textSize}
            spanishRules={settings.spanishRules}
            payFor={storyPay}
            answerPay={storyAnswerPay}
            onBusy={setPhraseBusy}
            onFeedback={(line) => {
              setFeedbackTone('default');
              setFeedback(line);
            }}
            onDetail={setScoreDetail}
            onWrong={triggerOverheatIfSpamming}
            onRead={completeStory}
            onNext={pickNextWord}
          />
        ) : passage ? (
          <PassageCard
            key={`${passage.passage.id}-${passage.read}`}
            turn={passage}
            lockLabel={level.lockNames?.[lockKeyFor(getWordPattern(cur, level.vowels[0]), level.lockGroups)]?.shortLabel || getPatternRule(getWordPattern(cur, level.vowels[0])).label}
            disabled={disabled || ruleModal !== null || voiceCheckModal !== null}
            heat={heatLeft > 0}
            micAllowed={canUseMic}
            speakFirst={settings.speakFirst}
            textSize={settings.textSize}
            spanishRules={settings.spanishRules}
            payFor={passagePay}
            onBusy={setPhraseBusy}
            onFeedback={(line) => {
              setFeedbackTone('default');
              setFeedback(line);
            }}
            onDetail={setScoreDetail}
            onWrong={triggerOverheatIfSpamming}
            onRead={completePassage}
            onNext={pickNextWord}
          />
        ) : phrase ? (
          <PhraseCard
            key={phrase.id}
            phrase={phrase}
            lockLabel={getPatternRule(getWordPattern(cur, level.vowels[0])).label}
            disabled={disabled || ruleModal !== null || voiceCheckModal !== null}
            heat={heatLeft > 0}
            micAllowed={canUseMic}
            speakFirst={settings.speakFirst}
            textSize={settings.textSize}
            spanishRules={settings.spanishRules}
            payFor={phrasePay}
            onBusy={setPhraseBusy}
            onFeedback={(line) => {
              setFeedbackTone('default');
              setFeedback(line);
            }}
            onDetail={setScoreDetail}
            onHelp={() => logHeardWord(cur.w)}
            onWrong={triggerOverheatIfSpamming}
            onDone={completePhrase}
          />
        ) : (
          <>
        {/* Target Word Box (Zero Timers, Compact & Crisp) */}
        <div className="mt-2 flex flex-col items-center justify-center rounded-2xl border-2 border-purple-400/60 bg-[#1c1540] px-3 py-2.5 shadow-inner shrink-0">
          <div className="flex w-full items-center justify-between gap-2">
            <div className="text-[11px] font-bold text-amber-300 truncate">
              {cur.kind === 'rune'
                ? `Rune (+${Math.round(FORGE_CONFIG.rune * readingPayScale(level))})`
                : getPatternRule(getWordPattern(cur, level.vowels[0])).label}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {settings.slowBlendAudio && (
                <button
                  type="button"
                  onClick={handleHearWordSlow}
                  title="Slow Blend: hear each sound clearly, then the whole word."
                  aria-label="Hear slow sound blend"
                  className={`flex h-7 items-center justify-center gap-1 rounded-lg border px-2 text-[10px] font-bold transition-colors cursor-pointer ${
                    blendTileIdx !== null
                      ? 'border-cyan-300 bg-cyan-500/30 text-white'
                      : 'border-emerald-400/60 bg-emerald-950/55 text-emerald-200 hover:border-cyan-300 hover:text-white'
                  }`}
                >
                  <AudioLines className="h-3.5 w-3.5" />
                  <span>Slow</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleHearWord}
                title="Hear the word. You still get crystals."
                aria-label="Hear the word"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-purple-400/60 bg-[#2a2159] text-cyan-300 hover:border-cyan-300 hover:text-white cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {showTiles ? (
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              {(() => {
                const tileArr = cur.tiles || cur.w.split('');
                const curPat = String(getWordPattern(cur, level.vowels[0]));
                // S-287: syllable tiles. No tile is the target; the split mark sits before tile targetTileIdx.
                const syllableTiles = isSyllablePattern(curPat);
                return tileArr.map((tile, idx) => {
                  const isTarget = !syllableTiles && idx === (cur.targetTileIdx ?? 1);
                  const isSilentE = isSilentETile(tileArr, idx, curPat);
                  const isBlendingNow = blendTileIdx === idx;
                  const isCheckTile = checkTileIdx === idx; // S-430: the tile the mic missed
                  return (
                    <React.Fragment key={idx}>
                    {/* S-326: a long word (fan | tas | tic) has a split mark before every part after the first. */}
                    {syllableTiles && (idx === (cur.targetTileIdx ?? 1) || (idx > 0 && isMultiPartPattern(curPat))) && (
                      <span
                        aria-hidden="true"
                        data-split-mark="true"
                        className="h-12 w-1 rounded-full bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.7)]"
                      />
                    )}
                    <button
                      type="button"
                      data-check-tile={isCheckTile ? 'true' : undefined}
                      onClick={() =>
                        sound.speakPhoneme(
                          tileSoundKey(tileArr, idx, {
                            pattern: curPat,
                            vowelSound: cur.vowelSound,
                            targetTileIdx: cur.targetTileIdx,
                          })
                        )
                      }
                      title={
                        syllableTiles
                          ? 'Tap to hear this part'
                          : isSilentE
                          ? 'Silent e makes the vowel say its long name'
                          : 'Tap to hear this sound'
                      }
                      className={`flex h-12 min-w-12 px-2 items-center justify-center rounded-xl border-2 font-reading text-2xl sm:text-3xl font-bold transition-transform cursor-pointer ${
                        isBlendingNow
                          ? 'scale-105 border-cyan-300 bg-cyan-400/30 text-white shadow-[0_0_12px_rgba(34,211,238,0.55)]'
                          : isCheckTile
                          ? 'border-amber-400 bg-amber-500/20 text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.55)]'
                          : isSilentE
                          ? 'border-dashed border-amber-400/75 bg-amber-500/10 text-amber-200/80'
                          : isTarget
                          ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                          : 'border-purple-400/60 bg-[#130e2b] text-white'
                      }`}
                    >
                      {tile}
                    </button>
                    </React.Fragment>
                  );
                });
              })()}
            </div>
          ) : (
            <div className={`mt-1.5 font-reading ${textScaleClass} font-bold tracking-wider text-white leading-tight`}>
              {cur.w}
            </div>
          )}

          {/* Optional Spanish Support & Tap-for-Meaning Gloss */}
          {settings.spanish && cur.kind === 'rune' && (
            <div className="mt-2 text-[11px] font-medium text-cyan-200/85">
              Runa mágica · palabra inventada
            </div>
          )}
          {settings.spanish && cur.kind !== 'rune' && (() => {
            const gloss = getWordGloss(cur.w, cur.es, cur.cognate);
            if (!gloss) return null;
            return (
              <div className="mt-2 flex w-full flex-col items-center">
                <button
                  type="button"
                  onClick={() => {
                    statsRef.current.meaningTapped = (statsRef.current.meaningTapped || 0) + 1;
                    sound.speakWord(gloss.es, 'es');
                    if (gloss.enDef) setShowMeaning((prev) => !prev);
                  }}
                  title={
                    gloss.enDef
                      ? 'Tap to hear in Spanish and show plain-English meaning'
                      : 'Tap to hear in Spanish'
                  }
                  className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-lg px-2 py-0.5 text-xs text-cyan-200 hover:bg-cyan-500/10 hover:text-white transition-colors cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                  <span className="font-semibold">{gloss.es}</span>
                  {gloss.cognate && <span className="text-[11px] text-amber-300">(cognate)</span>}
                  {gloss.enDef && (
                    <span className="text-[10px] font-semibold text-cyan-300/85 underline decoration-cyan-400/50 underline-offset-2">
                      {showMeaning ? 'Hide' : 'Meaning'}
                    </span>
                  )}
                </button>
                {showMeaning && gloss.enDef && (
                  <div className="mt-1.5 w-full rounded-lg border border-cyan-400/35 bg-[#120e2c]/95 px-2.5 py-1.5 text-center text-[11px] leading-snug text-cyan-100">
                    {gloss.enDef}
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* Speak Mode Button with Live Mic Level Meter */}
        {canUseMic && (
          <button
            type="button"
            disabled={disabled || heatLeft > 0 || Boolean(tapCheck)}
            onClick={handleSpeak}
            className={`relative mt-2 flex w-full shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl border-2 px-3 py-2.5 text-sm font-extrabold tracking-wide transition-colors cursor-pointer shadow-lg ${
              listening
                ? 'border-rose-300 bg-rose-600 text-white'
                : tapCheck
                ? 'border-slate-600/60 bg-slate-700/60 text-slate-300/70'
                : 'border-emerald-300/80 bg-emerald-600 text-white hover:bg-emerald-500'
            } ${disabled || heatLeft > 0 || tapCheck ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <div className="relative z-10 flex items-center justify-center gap-2">
              <Mic className="h-4 w-4" />
              <span>
                {listening ? (micReady ? 'SPEAK NOW (TAP TO SEND)' : 'STARTING MIC...') : 'SAY IT'}
              </span>
              {!listening && (
                <span className="font-tabular text-xs text-cyan-200">+{currentPayout('speak')}</span>
              )}
            </div>
            {listening && (
              <div className="relative z-10 mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-rose-950/70">
                <div
                  className="h-full bg-amber-300 transition-[width] duration-75"
                  style={{ width: `${Math.max(6, Math.round(micLevel * 100))}%` }}
                />
              </div>
            )}
          </button>
        )}

        {/* Voice Verification Engine Note */}
        {!tapOnlyMode && (
        <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-purple-200/75 shrink-0">
          <span>
            {liveEngine === 'azure'
              ? 'Voice check: Azure sound scoring'
              : liveEngine === 'chrome'
              ? 'Voice check: Browser speech (Chrome)'
              : liveEngine === 'checking'
              ? 'Voice check: Connecting...'
              : 'Tap mode active'}
          </span>
          {canUseMic && hasActiveVoiceFit ? (
            <button
              type="button"
              disabled={disabled || listening}
              onClick={() => openVoiceCheck(activePattern, cur.w)}
              className="text-emerald-300 hover:text-emerald-200 font-semibold cursor-pointer disabled:opacity-50"
              title="Speak Mode is adapted for your voice. Click to review."
            >
              {activeWordOverride
                ? 'Word voice fit on'
                : activeVoiceProfile?.mode === 'accommodation'
                ? 'Voice fit on'
                : activeVoiceProfile
                ? 'Voice adapted'
                : 'Mic grace on'}
            </button>
          ) : canUseMic && settings.spanishL1Voice ? (
            <button
              type="button"
              disabled={disabled || listening}
              onClick={onOpenEll}
              className="text-emerald-300 hover:text-emerald-200 font-semibold cursor-pointer disabled:opacity-50"
              title="Spanish voice fit is on. Click to change it."
            >
              Spanish fit
            </button>
          ) : hideTapChoices ? (
            <span className="text-cyan-300">
              Choices in {settings.speakFirst - speakTries}
            </span>
          ) : null}
        </div>
        )}

        {/* Tap Mode: 3 Sound Choices + Forge Button */}
        {!hideTapChoices && (
          <div className="mt-2 space-y-2 shrink-0">
            {tapCheck && (
              <div className="text-[11px] font-bold tracking-wide text-cyan-200">
                Sound check
              </div>
            )}
            <div className={`grid ${choices.length === 2 ? 'grid-cols-2' : 'grid-cols-3'} gap-1.5`}>
              {choices.map((ch, idx) => {
                const isSelected = selectedIdx === idx;
                const isElim = eliminated.includes(idx);
                const isCorrectGlow = revealed && ch === cur.w;
                return (
                  <button
                    key={`${cur.w}-${idx}`}
                    type="button"
                    disabled={disabled || heatLeft > 0 || isElim}
                    onClick={() => handlePickSound(idx)}
                    aria-label={`Sound ${idx + 1}`}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border-2 py-2 transition-colors cursor-pointer ${
                      shakeIdx === idx ? 'animate-shake' : ''
                    } ${
                      isElim
                        ? 'border-purple-900/50 bg-[#100c24] text-slate-600 cursor-not-allowed'
                        : isCorrectGlow
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                        : isSelected
                        ? 'border-cyan-300 bg-cyan-500/25 text-white'
                        : 'border-purple-500/50 bg-[#211947] text-slate-100 hover:border-cyan-300/70'
                    }`}
                  >
                    <Volume2 className="h-4 w-4 text-cyan-300" />
                    <span className="font-tabular text-sm font-bold">{idx + 1}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={disabled || heatLeft > 0 || selectedIdx === null}
              onClick={handleForgeTap}
              className={`flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-extrabold transition-colors ${
                selectedIdx !== null && heatLeft === 0 && !disabled
                  ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                  : 'bg-[#251d4a] text-purple-300/50 cursor-not-allowed'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              <span>Forge</span>
              <span className="font-tabular text-xs">+{currentPayout(tapCheck ? 'speak' : 'tap')}</span>
            </button>
          </div>
        )}
          </>
        )}
        </div>

        {/* Overheat Warning */}
        {heatLeft > 0 && (
          <div className="mt-2 rounded-xl border border-amber-400/60 bg-amber-500/15 px-3 py-1.5 text-center text-xs font-bold text-amber-200 shrink-0">
            Forge cooling down: {heatLeft}s
          </div>
        )}

        {/* Feedback Line + Live Azure Phoneme Score Detail */}
        <div
          className={`mt-2 rounded-xl border px-2.5 py-2 text-[11px] leading-snug shrink-0 ${
            feedbackTone === 'success'
              ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-100'
              : feedbackTone === 'amber'
              ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
              : 'border-purple-500/40 bg-[#1c153d] text-purple-100'
          }`}
        >
          <div>{feedback}</div>
          {scoreDetail && teacherMode && (
            <div className="mt-1 font-tabular text-[10px] text-cyan-200/85 break-words">
              {scoreDetail}
            </div>
          )}
        </div>

        {/* Adaptive Quick Sound Check CTA (appears after 3 cumulative spoken misses on a sound in this level) */}
        {voiceCheckOffer && canUseMic && (
          <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-cyan-400/50 bg-cyan-500/12 px-2.5 py-2 shrink-0">
            <div className="min-w-0 text-[11px] leading-snug text-cyan-100">
              Mic trouble with{' '}
              <span className="font-bold text-amber-200">
                {getPatternRule(voiceCheckOffer.pattern).label}
              </span>
              ?
            </div>
            <button
              type="button"
              disabled={disabled || listening}
              onClick={() => openVoiceCheck(voiceCheckOffer.pattern, voiceCheckOffer.word)}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-cyan-400 px-2.5 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-cyan-300 cursor-pointer disabled:opacity-50"
            >
              <SlidersHorizontal className="h-3 w-3" />
              <span>Sound Check</span>
            </button>
          </div>
        )}

        {/* Recent Forged Words (all tappable to hear) */}
        <div className="mt-2 pt-2 border-t border-purple-500/40">
          <div className="text-[10px] font-semibold text-purple-200/70 mb-1">
            Recent forged words (tap to hear)
          </div>
          {recent.length === 0 ? (
            <p className="text-[11px] text-purple-300/50">Your forged words show up here.</p>
          ) : (
            <div className="space-y-0.5">
              {recent.map((r, i) => (
                <div
                  key={`${r.word}-${i}`}
                  className="flex items-center justify-between text-[11px] text-purple-100"
                >
                  <button
                    type="button"
                    onClick={() => (r.story ? sound.speakUI(storyClip(r.story.id), r.story.sentences.join(' ')) : r.passage ? sound.speakUI(passageClip(r.passage.id), r.passage.sentences.join(' ')) : sound.speakWord(/\s/.test(r.word) ? phraseClip(r.word) : r.word))} // S-479: a sentence plays its own clip. S-501: a passage too. S-522: a part of a story too
                    className="font-reading font-extrabold text-amber-300 hover:text-cyan-300 cursor-pointer"
                  >
                    {r.word}
                  </button>
                  <span className="text-purple-200/75">{r.how}</span>
                  <span className="font-tabular font-bold text-cyan-300">+{r.amount}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Playtest One-Word Buttons (Teacher Mode only) */}
        {teacherMode && (
          <div className="mt-2 pt-2 border-t border-purple-500/35 shrink-0">
            <div className="flex items-center justify-between text-[10px] font-bold text-purple-200/75 mb-1.5">
              <span className="inline-flex items-center gap-1">
                <FlaskConical className="h-3 w-3 text-cyan-300" />
                <span>Playtest · one word per press</span>
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                disabled={disabled || listening}
                onClick={() => handlePlaytestWord('first')}
                title={`Play this word as 1st try: +${playtestPayouts.first} crystals`}
                className="flex flex-col items-center rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-1.5 py-1.5 text-center transition-colors hover:border-emerald-300 hover:bg-emerald-500/25 disabled:opacity-40 cursor-pointer"
              >
                <span className="text-[11px] font-extrabold text-emerald-200 leading-tight whitespace-nowrap">
                  1st try
                </span>
                <span className="font-tabular text-[11px] font-black text-cyan-200">
                  +{playtestPayouts.first}
                </span>
              </button>
              <button
                type="button"
                disabled={disabled || listening}
                onClick={() => handlePlaytestWord('second')}
                title={`Play this word as 2nd try: +${playtestPayouts.second} crystals`}
                className="flex flex-col items-center rounded-xl border border-sky-400/50 bg-sky-500/15 px-1.5 py-1.5 text-center transition-colors hover:border-sky-300 hover:bg-sky-500/25 disabled:opacity-40 cursor-pointer"
              >
                <span className="text-[11px] font-extrabold text-sky-200 leading-tight whitespace-nowrap">
                  2nd try
                </span>
                <span className="font-tabular text-[11px] font-black text-cyan-200">
                  +{playtestPayouts.second}
                </span>
              </button>
              <button
                type="button"
                disabled={disabled || listening}
                onClick={() => handlePlaytestWord('missed2')}
                title={`Play this word as 2 misses: +${playtestPayouts.missed2} crystals`}
                className="flex flex-col items-center rounded-xl border border-amber-400/50 bg-amber-500/15 px-1.5 py-1.5 text-center transition-colors hover:border-amber-300 hover:bg-amber-500/25 disabled:opacity-40 cursor-pointer"
              >
                <span className="text-[11px] font-extrabold text-amber-200 leading-tight whitespace-nowrap">
                  2 misses
                </span>
                <span className="font-tabular text-[11px] font-black text-cyan-200">
                  +{playtestPayouts.missed2}
                </span>
              </button>
            </div>
          </div>
        )}
      </aside>

      {ruleModal && (
        <SoundRuleModal
          word={ruleModal.word}
          pattern={ruleModal.pattern}
          vowelSound={ruleModal.vowelSound}
          tiles={ruleModal.tiles}
          targetTileIdx={ruleModal.targetTileIdx}
          fullRule={ruleModal.full}
          showSpanishRule={settings.spanishRules}
          onExpandFull={() => setRuleModal((prev) => (prev ? { ...prev, full: true } : null))}
          onClose={() => {
            setRuleModal(null);
            onRuleHold(false);
          }}
        />
      )}

      {voiceCheckModal && (
        <QuickVoiceCheckModal
          pattern={voiceCheckModal.pattern}
          missedWord={voiceCheckModal.word}
          source="forge"
          onGraceChange={() => setGraceVersion((v) => v + 1)}
          onSwitchToTap={() => {
            setSessionShowChoices(true);
            setVoiceCheckModal(null);
            setVoiceCheckOffer(null);
            setFeedbackTone('default');
            setFeedback(
              tapOnlyMode
                ? 'Listen & Pick choices are open below.'
                : 'Listen & Pick choices are open below. You can still use SAY IT anytime.'
            );
            onRuleHold(false);
          }}
          onClose={(passedOrCalibrated) => {
            const word = cur.w || voiceCheckModal.word || 'the word';
            if (passedOrCalibrated) {
              spokenMissCountRef.current[voiceCheckModal.pattern] = 0;
              setVoiceCheckOffer((prev) =>
                prev && prev.pattern === voiceCheckModal.pattern ? null : prev
              );
              setFeedbackTone('success');
              setFeedback(`Voice check done. Your voice is saved. Now say ${word} again.`);
            } else {
              setFeedbackTone('amber');
              setFeedback(`Voice check closed. Say ${word} again, or use Listen & Pick.`);
            }
            setGraceVersion((v) => v + 1);
            setVoiceCheckModal(null);
            onRuleHold(false);
          }}
        />
      )}
    </>
  );
};

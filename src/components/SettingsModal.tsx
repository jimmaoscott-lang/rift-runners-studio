import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ClipboardCopy,
  KeyRound,
  Languages,
  Lock,
  Mic,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import {
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  getPatternRule,
  LevelConfig,
  LevelId,
  LEVEL_ORDER,
  LEVELS,
  PatternKey,
} from '../data/level1';
import { SEAL_LENGTHS } from '../data/riftSeal';
import { sound } from '../lib/audio';
import {
  DIFFICULTY_TEXT,
  difficultyForLevel,
  isExpertOpen,
} from '../lib/difficultyRules';
import {
  buildAccommodationSnapshot,
  BUILDER_CODE,
  clampDialValue,
  countActiveEllSupports,
  DifficultyDialRow,
  DifficultyDials,
  formatDifficultyDialsTable,
  formatOverallTeacherNote,
  GameSettings,
  PatternLockStatus,
  StoredProgress,
} from '../lib/metrics';
import { PatternVoiceProfile, speech, WordVoiceOverride } from '../lib/speech';
import { SHOP_TEXT } from '../lib/shop';
import {
  checkTeacherCodeChange,
  TEACHER_CODE_SUCCESS_MESSAGE,
  unlockResult,
  usesStartingCode,
} from '../lib/teacherCode';
import { checkMic, micAnswer, setMicHere } from '../lib/micPermission'; // S-600
import {
  requestTeacherScan,
  scanDue,
  scanDueLabel,
  baselinePartsDone,
  skipDueScan,
} from '../lib/riftScan';
import { StartFreshPanel } from './StartFreshPanel';
import {
  copyReportText,
  getStudentCode,
  loadReportStore,
  reportStatus,
  sendPending,
  setReportPaused,
  setStudentCode,
  setTestAddress,
} from '../lib/teacherReport';
import { QuickVoiceCheckModal } from './QuickVoiceCheckModal';

interface SettingsModalProps {
  level: LevelConfig;
  locks: PatternLockStatus[];
  progress: StoredProgress;
  settings: GameSettings;
  /** S-600: the student has no mic (Tap only mode, or the teacher's Sheet has not said yes). */
  noMic: boolean;
  azureStatus: 'checking' | 'azure' | 'chrome' | 'off';
  teacherMode: boolean;
  builderMode: boolean;
  inBattle?: boolean;
  difficultyDials: DifficultyDials;
  onEnterTeacherMode: () => void;
  onEnterBuilderMode: () => void;
  onExitTeacherMode: () => void;
  onChangeDifficultyDials: (next: DifficultyDials) => void;
  onResetDifficultyDials: () => void;
  onChange: (next: GameSettings) => void;
  onClearActiveLocks: () => void;
  onClearAllLocks: () => void;
  onClearPlacement?: () => void;
  onSelectStartingLevel: (levelId: LevelId) => void;
  onReplayTutorial: () => void;
  onOpenEll: () => void;
  onOpenBalanceLab?: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  level,
  locks,
  progress,
  settings,
  noMic,
  azureStatus,
  teacherMode,
  builderMode,
  inBattle = false,
  difficultyDials,
  onEnterTeacherMode,
  onEnterBuilderMode,
  onExitTeacherMode,
  onChangeDifficultyDials,
  onResetDifficultyDials,
  onChange,
  onClearActiveLocks,
  onClearAllLocks,
  onClearPlacement,
  onSelectStartingLevel,
  onReplayTutorial,
  onOpenEll,
  onOpenBalanceLab,
  onClose,
}) => {
  const ellActiveCount = countActiveEllSupports(settings);
  const [copiedProgress, setCopiedProgress] = useState(false);
  const [copiedDials, setCopiedDials] = useState(false);
  const [dialDrafts, setDialDrafts] = useState<Record<string, string>>({});
  const [micTesting, setMicTesting] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micTestWord, setMicTestWord] = useState<string>(() => level.runes[0]?.w || 'sun');
  const [micMessage, setMicMessage] = useState<string>('');
  const [locksNote, setLocksNote] = useState<string>('');
  const [voiceCheckPattern, setVoiceCheckPattern] = useState<PatternKey | null>(null);
  const [graceList, setGraceList] = useState<string[]>(() => speech.getAllPatternGrace());
  const [voiceProfiles, setVoiceProfiles] = useState<PatternVoiceProfile[]>(() =>
    speech.getAllVoiceProfiles()
  );
  const [wordOverrides, setWordOverrides] = useState<WordVoiceOverride[]>(() =>
    speech.getAllWordVoiceOverrides()
  );
  const [lastMicMiss, setLastMicMiss] = useState<{
    word: string;
    heard: string;
    heardIpa?: string;
  } | null>(null);
  const tapOnlyMode = settings.tapOnlyMode === true;
  const [showTeacherPrompt, setShowTeacherPrompt] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState('');
  const [currentCodeInput, setCurrentCodeInput] = useState('');
  const [newCodeInput, setNewCodeInput] = useState('');
  const [newCodeAgainInput, setNewCodeAgainInput] = useState('');
  const [showCodes, setShowCodes] = useState(false);
  const [changeCodeMsg, setChangeCodeMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // S-218: student & teacher report state
  const [repStatus, setRepStatus] = useState(() => reportStatus());
  const [studentCode, setStudentCodeState] = useState<string | null>(() => getStudentCode());
  const [studentReportCopied, setStudentReportCopied] = useState(false);
  const [studentReportFallback, setStudentReportFallback] = useState<string | null>(null);
  const [teacherStudentCodeInput, setTeacherStudentCodeInput] = useState('');
  const [teacherStudentCodeMsg, setTeacherStudentCodeMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [confirmRemoveStudentCode, setConfirmRemoveStudentCode] = useState(false);
  const [sendingReport, setSendingReport] = useState(false);
  const [sendReportMsg, setSendReportMsg] = useState('');
  const [teacherReportCopied, setTeacherReportCopied] = useState(false);
  const [teacherReportFallback, setTeacherReportFallback] = useState<string | null>(null);
  const [testAddrInput, setTestAddrInput] = useState('');
  const [testAddrMsg, setTestAddrMsg] = useState<{ ok: boolean; text: string } | null>(null);
  // S-220: Teacher report Rift Scan status & controls
  const battlesPlayed = progress.wins + (progress.losses || 0);
  const [scanDueReason, setScanDueReason] = useState<string | null>(() =>
    scanDue(progress.levelDifficultyStars, battlesPlayed)
  );
  const [scansOnDevice, setScansOnDevice] = useState<number>(() => loadReportStore().scans);
  const [confirmSkipScan, setConfirmSkipScan] = useState(false);
  const [scanActionMsg, setScanActionMsg] = useState('');
  const [micCheckMsg, setMicCheckMsg] = useState(''); // S-600

  const refreshReport = () => {
    setStudentCodeState(getStudentCode());
    setRepStatus(reportStatus());
    setScanDueReason(scanDue(progress.levelDifficultyStars, battlesPlayed));
    setScansOnDevice(loadReportStore().scans);
  };

  // Whenever Teacher Mode turns on or off, the code form starts empty again.
  useEffect(() => {
    setCurrentCodeInput('');
    setNewCodeInput('');
    setNewCodeAgainInput('');
    setShowCodes(false);
    setChangeCodeMsg(null);
    setConfirmRemoveStudentCode(false);
    setConfirmSkipScan(false);
    setScanActionMsg('');
    refreshReport();
  }, [teacherMode]);

  // S-225: Keep Teacher report counts live when Resume sending drains queued records in the background.
  useEffect(() => {
    if (!teacherMode || repStatus.paused || repStatus.waiting === 0) return;
    const id = window.setInterval(() => {
      setRepStatus(reportStatus());
      setScansOnDevice(loadReportStore().scans);
    }, 800);
    return () => window.clearInterval(id);
  }, [teacherMode, repStatus.paused, repStatus.waiting]);

  const refreshVoiceAdaptations = () => {
    setGraceList(speech.getAllPatternGrace());
    setVoiceProfiles(speech.getAllVoiceProfiles());
    setWordOverrides(speech.getAllWordVoiceOverrides());
  };

  const currentSnapshot = useMemo(
    () => buildAccommodationSnapshot(settings, voiceProfiles, wordOverrides),
    [settings, voiceProfiles, wordOverrides]
  );

  const recentBattles = useMemo(() => [...progress.battles].slice(-5).reverse(), [progress.battles]);

  const handleCopyProgressNote = async () => {
    const text = formatOverallTeacherNote({
      progress,
      activeLevelLabel: `${level.worldName}, Level ${level.num}: ${level.name}`,
      locks,
      snapshot: currentSnapshot,
      levelNameLookup: (id) => {
        if (id === 'placement') return 'Runner Basic Training (Placement)';
        if (!id || !LEVELS[id]) return 'Level 1: Thornwood Edge';
        return `Lv ${LEVELS[id].num}: ${LEVELS[id].name}`;
      },
    });
    sound.sfx('tap');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedProgress(true);
    window.setTimeout(() => setCopiedProgress(false), 2400);
  };

  const handleCopyReport = async (target: 'student' | 'teacher') => {
    const text = copyReportText();
    sound.sfx('tap');
    let copied = false;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch {
        copied = false;
      }
    }
    if (copied) {
      if (target === 'student') {
        setStudentReportFallback(null);
        setStudentReportCopied(true);
      } else {
        setTeacherReportFallback(null);
        setTeacherReportCopied(true);
      }
      void sound.speakUI(
        'report.copied',
        'Report copied. Paste it where your teacher asked.'
      );
    } else {
      if (target === 'student') {
        setStudentReportCopied(false);
        setStudentReportFallback(text);
      } else {
        setTeacherReportCopied(false);
        setTeacherReportFallback(text);
      }
    }
  };

  const handleSendPendingNow = async () => {
    if (sendingReport || repStatus.paused) return;
    sound.sfx('tap');
    setSendingReport(true);
    setSendReportMsg('');
    try {
      const res = await sendPending();
      refreshReport();
      const base = `Sent ${res.sent}. Waiting ${res.left}.`;
      setSendReportMsg(res.error ? `${base} ${res.error}` : base);
    } finally {
      setSendingReport(false);
    }
  };

  const handleToggleReportPause = () => {
    sound.sfx('tap');
    const nextPaused = !repStatus.paused;
    setReportPaused(nextPaused);
    const nextStatus = reportStatus();
    refreshReport();
    if (!nextPaused && nextStatus.waiting > 0) {
      setSendReportMsg('Resumed. Sending what is waiting.');
    } else {
      setSendReportMsg('');
    }
  };

  const update = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    const next = { ...settings, [key]: value };
    onChange(next);
  };

  const runMicTest = async (wordToTest = micTestWord) => {
    if (micTesting) {
      speech.submitNow();
      return;
    }
    const allLevels = Object.values(LEVELS);
    const allRunes = allLevels.flatMap((lv) => lv.runes);
    const allReal = allLevels.flatMap((lv) => lv.realWords);
    const runeEntry = allRunes.find((r) => r.w === wordToTest);
    const realEntry = allReal.find((r) => r.w === wordToTest);
    const matchedEntry = runeEntry || realEntry;

    setMicTestWord(wordToTest);
    setMicTesting(true);
    setMicLevel(0);
    setLastMicMiss(null);
    setMicMessage(`Listening... Say "${wordToTest}" out loud.`);
    sound.duck(2);
    const res = await speech.listen(
      {
        w: wordToTest,
        kind: runeEntry ? 'rune' : 'real',
        pattern: matchedEntry?.pattern,
        azureRef: runeEntry?.azureRef,
        sayAlso: matchedEntry?.sayAlso || (wordToTest === 'sun' ? ['son'] : undefined),
      },
      {
        onLevel: (lvl) => setMicLevel(lvl),
      }
    );
    sound.duck(0);
    setMicTesting(false);
    setMicLevel(0);
    if (speech.isTapOnly()) {
      // A teacher turned Tap only mode on while the test was running: drop the result.
      setMicMessage('');
      return;
    }
    if (res.outcome === 'match') {
      sound.sfx('hit');
      setLastMicMiss(null);
      setMicMessage(
        `PASS on "${wordToTest}" (${res.engine}). Heard "${res.heard || wordToTest}" · ${res.note}`
      );
    } else if (res.outcome === 'down') {
      setMicMessage(res.reason || 'Microphone blocked or unavailable. Tap mode still works.');
    } else if (res.outcome === 'nothing') {
      setMicMessage(`No word heard for "${wordToTest}". Speak right after pressing Test.`);
    } else {
      if (res.outcome === 'miss' && res.heard) {
        setLastMicMiss({
          word: wordToTest,
          heard: res.heard,
          heardIpa: res.diagnostic?.observed?.heardIpa,
        });
      }
      setMicMessage(
        `MISS on "${wordToTest}" (${res.engine}). Heard "${res.heard || 'other'}" · ${res.note}`
      );
    }
  };

  const handleSaveTesterWordFit = () => {
    if (!lastMicMiss) return;
    sound.sfx('select');
    const saved = speech.saveWordVoiceOverride(
      lastMicMiss.word,
      lastMicMiss.heard,
      lastMicMiss.heardIpa
    );
    refreshVoiceAdaptations();
    if (saved) {
      setMicMessage(
        `Saved to voice profile: "${lastMicMiss.heard}" now counts as correct for "${lastMicMiss.word}". Press Test "${lastMicMiss.word}" again to verify.`
      );
    }
    setLastMicMiss(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-2xl border border-slate-700 bg-[#0e1526] p-5 shadow-2xl text-slate-100"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h2 id="settings-title" className="font-display text-lg md:text-xl font-bold text-white">
            Settings
          </h2>
          <button
            type="button"
            onClick={() => {
              sound.stopSpeaking();
              onClose();
            }}
            aria-label="Close settings"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:border-cyan-400 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-5">
          {/* 1. Reading */}
          <section data-testid="settings-reading" className="space-y-4">
            <h3 className="text-base font-semibold text-cyan-300">Reading</h3>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-white">Reading Font</div>
                <div className="text-sm text-slate-300">
                  Changes the letters in words, captions and menus.
                </div>
              </div>
              <div className="flex gap-1 rounded-lg bg-slate-900 p-1 border border-slate-800">
                {(['lexend', 'dyslexic'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => update('font', f)}
                    className={`rounded-md px-3.5 py-1.5 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      settings.font === f
                        ? 'bg-cyan-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {f === 'lexend' ? 'Lexend' : 'OpenDyslexic'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-white">Text Size</div>
                <div className="text-sm text-slate-300">
                  Makes the words you read bigger: Rune Forge words, battle orders and scout reports.
                </div>
              </div>
              <div className="flex gap-1 rounded-lg bg-slate-900 p-1 border border-slate-800">
                {(
                  [
                    ['normal', 'Normal'],
                    ['large', 'Large'],
                    ['xlarge', 'Extra Large'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => update('textSize', val)}
                    className={`rounded-md px-3 py-1.5 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      settings.textSize === val
                        ? 'bg-cyan-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-white">Spanish help (Ayuda en español)</div>
                <div className="text-sm text-slate-300">
                  Spanish voice fit, Slow Blend, word meanings, Spanish sound tips and Spanish captions.
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.sfx('tap');
                  onOpenEll();
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  ellActiveCount > 0
                    ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30'
                    : 'border-cyan-400/60 bg-cyan-500/15 text-cyan-100 hover:bg-cyan-500/25'
                }`}
              >
                <Languages className="h-4 w-4" />
                <span>
                  {ellActiveCount > 0 ? `Español (${ellActiveCount} active)` : 'Open Español Menu'}
                </span>
              </button>
            </div>
          </section>

          {/* 2. Battle */}
          <section data-testid="settings-battle" className="space-y-4 pt-4 border-t border-slate-800">
            <h3 className="text-base font-semibold text-cyan-300">Battle</h3>

            {(() => {
              const expertOpen = isExpertOpen(
                progress.levelDifficultyStars,
                level.id,
                teacherMode
              );
              const currentDiffId = inBattle
                ? settings.difficulty || 'normal'
                : difficultyForLevel(
                    settings.difficulty,
                    progress.levelDifficultyStars,
                    level.id,
                    teacherMode
                  );
              const currentRank = DIFFICULTY_ORDER.indexOf(currentDiffId);
              return (
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-white">Difficulty</div>
                    <div className="text-sm text-slate-300">
                      {(DIFFICULTIES[currentDiffId] || DIFFICULTIES.normal).desc}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <div className="flex gap-1 rounded-lg bg-slate-900 p-1 border border-slate-800">
                      {DIFFICULTY_ORDER.map((diffId) => {
                        const d = DIFFICULTIES[diffId];
                        const active = currentDiffId === diffId;
                        const aboveInBattle =
                          inBattle && DIFFICULTY_ORDER.indexOf(diffId) > currentRank;
                        const expertLocked = diffId === 'expert' && !expertOpen;
                        const isDisabled = aboveInBattle || expertLocked;
                        const activeStyle =
                          diffId === 'easy'
                            ? 'bg-emerald-400 text-slate-950'
                            : diffId === 'normal'
                            ? 'bg-cyan-400 text-slate-950'
                            : diffId === 'hard'
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-rose-400 text-slate-950';
                        return (
                          <button
                            key={diffId}
                            type="button"
                            disabled={isDisabled}
                            title={
                              expertLocked
                                ? DIFFICULTY_TEXT.expertLocked
                                : aboveInBattle
                                ? DIFFICULTY_TEXT.battleOnlyDown
                                : d.desc
                            }
                            onClick={() => {
                              if (isDisabled) return;
                              update('difficulty', diffId);
                            }}
                            className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-sm font-bold transition-colors whitespace-nowrap ${
                              active
                                ? `${activeStyle} cursor-pointer`
                                : isDisabled
                                ? 'opacity-45 cursor-not-allowed text-slate-500'
                                : 'text-slate-300 hover:text-white cursor-pointer'
                            }`}
                          >
                            {expertLocked && <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                            {d.label}
                          </button>
                        );
                      })}
                    </div>
                    {inBattle && (
                      <div className="font-reading text-sm text-amber-300/90 text-right">
                        {DIFFICULTY_TEXT.battleOnlyDown}
                      </div>
                    )}
                    {!expertOpen && (
                      <div className="font-reading text-sm text-slate-300 text-right">
                        {DIFFICULTY_TEXT.expertLocked}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-white">Half Speed</div>
                <div className="text-sm text-slate-300">
                  Battles start at half speed, with calmer effects.
                </div>
              </div>
              <button
                type="button"
                onClick={() => update('focusMode', !settings.focusMode)}
                className={`rounded-lg px-4 py-2 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  settings.focusMode
                    ? 'bg-cyan-500 text-slate-950'
                    : 'border border-slate-700 bg-slate-900 text-slate-300'
                }`}
              >
                {settings.focusMode ? 'On' : 'Off'}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-white">Less Motion</div>
                <div className="text-sm text-slate-300">
                  Keeps cutscenes and battle effects steady.
                </div>
              </div>
              <button
                type="button"
                onClick={() => update('reducedMotion', !settings.reducedMotion)}
                className={`rounded-lg px-4 py-2 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  settings.reducedMotion
                    ? 'bg-cyan-500 text-slate-950'
                    : 'border border-slate-700 bg-slate-900 text-slate-300'
                }`}
              >
                {settings.reducedMotion ? 'On' : 'Off'}
              </button>
            </div>
          </section>

          {/* 3. Sound */}
          <section data-testid="settings-sound" className="space-y-3 pt-4 border-t border-slate-800">
            <h3 className="text-base font-semibold text-cyan-300">Sound</h3>
            {(
              [
                ['voiceVol', 'Voice and words'],
                ['musicVol', 'Background sound'],
                ['effectsVol', 'Battle effects'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="flex items-center gap-4">
                <Volume2 className="h-4 w-4 text-slate-300 shrink-0" />
                <span className="w-40 text-sm text-slate-200">{label}</span>
                <input
                  type="range"
                  min={0}
                  max={10}
                  value={settings[key]}
                  onChange={(e) => update(key, Number(e.target.value))}
                  className="flex-1 accent-cyan-400"
                />
                <span className="w-7 text-right font-tabular text-sm text-slate-300">
                  {settings[key]}
                </span>
              </div>
            ))}
          </section>

          {/* 4. Microphone (hidden whenever Tap only mode is on, for students and teachers alike) */}
          {!noMic && (
            <section data-testid="settings-mic" className="space-y-3 pt-4 border-t border-slate-800">
              <h3 className="text-base font-semibold text-cyan-300">Microphone</h3>

              <p className="text-sm text-slate-300">
                {azureStatus === 'azure' || azureStatus === 'chrome'
                  ? 'Mic check: ready'
                  : azureStatus === 'checking'
                  ? 'Mic check: getting ready'
                  : 'Mic check: off. Tap mode still works.'}
              </p>

              <div className="rounded-xl border border-cyan-500/35 bg-[#121a30] p-4 space-y-3">
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                    <SlidersHorizontal className="h-4 w-4 text-cyan-300" />
                    <span>Check a sound</span>
                  </div>
                  <p className="mt-0.5 text-sm text-slate-300">
                    Pick a sound and say it to see if the mic hears you. You can save a voice fit for your accent or speech.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {level.vowels.map((pat) => {
                    const rule = getPatternRule(pat);
                    const vp = speech.getVoiceProfile(pat);
                    const hasGrace = speech.getPatternGrace(pat);
                    return (
                      <button
                        key={pat}
                        type="button"
                        disabled={micTesting}
                        onClick={() => {
                          sound.sfx('tap');
                          setVoiceCheckPattern(pat);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                          hasGrace
                            ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/25'
                            : 'border-cyan-400/50 bg-cyan-500/10 text-cyan-100 hover:bg-cyan-500/25'
                        }`}
                      >
                        {hasGrace && <ShieldCheck className="h-4 w-4 text-emerald-300" />}
                        <span>Check {rule.label}</span>
                        {vp || hasGrace ? (
                          !teacherMode ? (
                            <span className="text-sm font-semibold text-emerald-300">
                              (Voice fit on)
                            </span>
                          ) : vp?.mode === 'accommodation' ? (
                            <span className="text-sm font-semibold text-emerald-300">
                              (Voice fit)
                            </span>
                          ) : vp ? (
                            <span className="text-sm font-semibold text-emerald-300">
                              (Adapted · {vp.targetFloor})
                            </span>
                          ) : (
                            <span className="text-sm font-semibold text-emerald-300">(Grace on)</span>
                          )
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* 5. Help */}
          <section data-testid="settings-help" className="space-y-4 pt-4 border-t border-slate-800">
            <h3 className="text-base font-semibold text-cyan-300">Help</h3>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-white">Replay the tutorial</div>
                <div className="text-sm text-slate-300">
                  Play World 1, Level 1 again with the step-by-step guide.
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.sfx('select');
                  onReplayTutorial();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/70 bg-amber-400/15 px-3.5 py-2 text-sm font-bold text-amber-200 hover:bg-amber-400/25 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Replay tutorial</span>
              </button>
            </div>

            {studentCode && (
              <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
                <div className="text-sm font-bold text-cyan-300">My report</div>
                <div className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-3.5 space-y-2.5 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-slate-200">
                      My runner code:{' '}
                      <strong className="font-reading tracking-wide text-white">
                        {studentCode}
                      </strong>
                    </div>
                    {repStatus.waiting > 0 && (
                      <button
                        type="button"
                        onClick={() => handleCopyReport('student')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/60 bg-emerald-500/15 px-3.5 py-2 text-sm font-bold text-emerald-100 hover:bg-emerald-500/25 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <ClipboardCopy className="h-4 w-4" />
                        <span>Copy my report</span>
                      </button>
                    )}
                  </div>

                  {repStatus.waiting > 0 && (
                    <div className="font-tabular text-sm text-slate-300">
                      Reports waiting to send:{' '}
                      <strong className="text-white">{repStatus.waiting}</strong>
                    </div>
                  )}

                  {studentReportCopied && (
                    <p className="text-sm font-semibold text-emerald-300">
                      Report copied. Paste it where your teacher asked.
                    </p>
                  )}

                  {studentReportFallback !== null && (
                    <div className="space-y-1.5">
                      <p className="text-sm font-semibold text-amber-200">
                        Select and copy this report for your teacher:
                      </p>
                      <textarea
                        readOnly
                        rows={5}
                        value={studentReportFallback}
                        onFocus={(e) => e.currentTarget.select()}
                        onClick={(e) => e.currentTarget.select()}
                        aria-label="My report text"
                        className="w-full rounded-lg border border-slate-700 bg-[#0b1122] p-2.5 font-mono text-sm text-slate-200 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Teacher block (only in Teacher Mode) */}
          {teacherMode && (
            <section
              data-testid="settings-teacher"
              className="space-y-5 rounded-xl border border-amber-400/50 bg-amber-950/20 p-4"
            >
              {/* Mode header & Turn off */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-amber-200">
                  <KeyRound className="h-4 w-4 text-amber-300" />
                  <span>{builderMode ? 'Builder Mode on' : 'Teacher Mode on'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sound.sfx('tap');
                    onExitTeacherMode();
                    setShowTeacherPrompt(false);
                    setCodeInput('');
                    setCodeError('');
                    setCurrentCodeInput('');
                    setNewCodeInput('');
                    setNewCodeAgainInput('');
                    setShowCodes(false);
                    setChangeCodeMsg(null);
                    setDialDrafts({});
                  }}
                  className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Turn off
                </button>
              </div>

              {/* Group 1: Class setup */}
              <div className="space-y-3 pt-3 border-t border-amber-400/25">
                <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Class setup
                </div>

                {/* Tap only mode (no microphone) */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-slate-900/60 p-3">
                  <div className="min-w-0 max-w-xl">
                    <div className="text-sm font-semibold text-white">Tap only mode (no microphone)</div>
                    <div className="text-xs text-slate-300">
                      On: no speak buttons, no microphone and no calls to the speech worker or Azure. Reading works by tapping. This is the setting for Stage 1 school approval.
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Tap only mode (no microphone)"
                    onClick={() => {
                      const next = !tapOnlyMode;
                      sound.sfx('select');
                      if (next) {
                        setMicTesting(false);
                        setMicLevel(0);
                        setMicMessage('');
                        setLastMicMiss(null);
                      }
                      update('tapOnlyMode', next);
                    }}
                    className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      tapOnlyMode
                        ? 'bg-cyan-500 text-slate-950'
                        : 'border border-slate-700 bg-slate-900 text-slate-300'
                    }`}
                  >
                    {tapOnlyMode ? 'On' : 'Off'}
                  </button>
                </div>

                {/* S-600: the mic for the student code on this computer */}
                {!tapOnlyMode && (
                  <div data-testid="setting-mic-permission" className="space-y-2.5 rounded-xl border border-amber-400/30 bg-slate-900/60 p-3">
                    <div className="text-sm font-semibold text-white">
                      Microphone for {studentCode || 'a student with no code'}: {noMic ? 'Off' : 'On'}
                    </div>
                    <div className="text-xs text-slate-300">
                      The mic is off until your Sheet says yes. Tick Mic on beside the code on the Roster tab after a parent signs. If this computer cannot reach the Sheet, allow the mic here. The Sheet&apos;s next answer replaces what you set here.
                    </div>
                    <div className="text-xs text-slate-400" role="status">
                      {(() => {
                        if (micCheckMsg) return micCheckMsg;
                        const a = micAnswer();
                        if (!a) return 'No answer from the Sheet yet.';
                        return `${a.by === 'sheet' ? 'Your Sheet said' : 'Set on this computer:'} ${a.on ? 'on' : 'off'}, ${new Date(a.at).toLocaleString()}.`;
                      })()}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {studentCode && (
                        <button
                          type="button"
                          onClick={() => {
                            sound.sfx('select');
                            setMicCheckMsg('Asking the Sheet...');
                            void checkMic(true).then((ok) =>
                              setMicCheckMsg(ok ? '' : 'The Sheet did not answer. The mic stays as it was. The Sheet may need the newest script.')
                            );
                          }}
                          className="rounded-lg border border-slate-600 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-amber-400 hover:text-white cursor-pointer"
                        >
                          Check the Sheet now
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          sound.sfx('select');
                          setMicCheckMsg('');
                          setMicHere(noMic);
                        }}
                        className="rounded-lg border border-slate-600 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-amber-400 hover:text-white cursor-pointer"
                      >
                        {noMic ? 'Allow the mic on this computer' : 'Turn the mic off on this computer'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Chrome backup checker */}
                {!tapOnlyMode && (
                  <div
                    data-testid="setting-chrome-backup"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-slate-900/60 p-3"
                  >
                    <div className="min-w-0 max-w-xl">
                      <div className="text-sm font-semibold text-white">Chrome backup checker</div>
                      <div className="text-xs text-slate-300">
                        On: if the speech scorer is busy or down, Chrome&apos;s own speech engine checks the word. Chrome sends that audio to Google. Off (the default): no audio goes to Google, and the student taps instead.
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label="Chrome backup checker"
                      onClick={() => {
                        sound.sfx('select');
                        update('chromeBackup', !(settings.chromeBackup === true));
                      }}
                      className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        settings.chromeBackup === true
                          ? 'bg-cyan-500 text-slate-950'
                          : 'border border-slate-700 bg-slate-900 text-slate-300'
                      }`}
                    >
                      {settings.chromeBackup === true ? 'On' : 'Off'}
                    </button>
                  </div>
                )}

                {/* Speak First Tries */}
                {!tapOnlyMode && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-slate-900/60 p-3">
                    <div>
                      <div className="text-sm font-semibold text-white">Speak First Tries</div>
                      <div className="text-xs text-slate-300">
                        Number of voice tries before tap choices appear (0 shows both right away).
                      </div>
                    </div>
                    <div className="flex gap-1 rounded-lg bg-slate-900 p-1 border border-slate-800">
                      {[0, 1, 2, 3].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => update('speakFirst', n)}
                          className={`rounded-md px-3 py-1.5 font-tabular text-xs font-bold transition-colors cursor-pointer ${
                            settings.speakFirst === n
                              ? 'bg-cyan-500 text-slate-950'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Spoken Runes */}
                {!tapOnlyMode && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-slate-900/60 p-3">
                    <div>
                      <div className="text-sm font-semibold text-white">Spoken Runes</div>
                      <div className="text-xs text-slate-300">
                        Allow reading made-up runes aloud when Azure is online.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => update('speakRunes', !settings.speakRunes)}
                      className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        settings.speakRunes
                          ? 'bg-cyan-500 text-slate-950'
                          : 'border border-slate-700 bg-slate-900 text-slate-300'
                      }`}
                    >
                      {settings.speakRunes ? 'On' : 'Off'}
                    </button>
                  </div>
                )}

                {/* Rift Seal length */}
                <div
                  data-testid="setting-seal-length"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-slate-900/60 p-3"
                >
                  <div className="min-w-0 max-w-xl">
                    <div className="text-sm font-semibold text-white">Rift Seal length</div>
                    <div className="text-xs text-slate-300">
                      Short is about half the words. The pay is the same.
                    </div>
                  </div>
                  <div className="flex gap-1 rounded-lg bg-slate-900 p-1 border border-slate-800">
                    {SEAL_LENGTHS.map((len) => {
                      const active = (settings.sealLength || 'normal') === len;
                      const label = len === 'short' ? 'Short' : len === 'long' ? 'Long' : 'Normal';
                      return (
                        <button
                          key={len}
                          type="button"
                          data-testid={`seal-length-${len}`}
                          onClick={() => {
                            sound.sfx('tap');
                            update('sealLength', len);
                          }}
                          className={`rounded-md px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-cyan-500 text-slate-950'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Read intel cards aloud */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-slate-900/60 p-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-white">Read intel cards aloud</div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      For students with read-aloud on their IEP or EB plan. Intel cards keep Read all and tap-a-word in every world.
                    </p>
                    {settings.spanishCaptions && (
                      <p className="text-xs text-cyan-200/90 mt-1">
                        Para estudiantes con lectura en voz alta en su IEP o plan EB. Las tarjetas de Intel mantienen Leer todo y tocar una palabra en todos los mundos.
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(settings.readIntelAloud)}
                    aria-label="Read intel cards aloud"
                    onClick={() => update('readIntelAloud', !settings.readIntelAloud)}
                    className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      settings.readIntelAloud
                        ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                        : 'border border-slate-600 bg-slate-900 text-slate-200 hover:border-amber-400 hover:text-white'
                    }`}
                  >
                    {settings.readIntelAloud ? 'On' : 'Off'}
                  </button>
                </div>

                {/* Skin shop */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-slate-900/60 p-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-white">{SHOP_TEXT.teacherSetting}</div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Show the Skins button on the title screen. Cogs still save while it is off.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.skinShop !== false}
                    aria-label={SHOP_TEXT.teacherSetting}
                    onClick={() => {
                      sound.sfx('tap');
                      update('skinShop', !(settings.skinShop !== false));
                    }}
                    className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      settings.skinShop !== false
                        ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                        : 'border border-slate-600 bg-slate-900 text-slate-200 hover:border-amber-400 hover:text-white'
                    }`}
                  >
                    {settings.skinShop !== false ? 'On' : 'Off'}
                  </button>
                </div>

                {/* Teacher Level Access */}
                <div className="space-y-3 rounded-xl border border-amber-400/30 bg-slate-900/60 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-amber-200">Teacher Level Access</div>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Open every level up to a chosen starting level, or open all shipped levels at once.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => update('unlockAllLevels', !settings.unlockAllLevels)}
                      className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        settings.unlockAllLevels
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                          : 'border border-slate-600 bg-slate-900 text-slate-200 hover:border-amber-400 hover:text-white'
                      }`}
                    >
                      {settings.unlockAllLevels ? 'All Levels Open: On' : 'Unlock All Levels: Off'}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-amber-400/20 pt-3">
                    <div className="min-w-0 flex-1">
                      <label htmlFor="teacher-starting-level" className="text-xs font-bold text-white">
                        Starting level
                      </label>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Opens every level up to and including the chosen level. Picking an earlier level never locks a level that is already open.
                      </p>
                    </div>
                    <select
                      id="teacher-starting-level"
                      value={progress.teacherStartLevel || 'w1-l1'}
                      onChange={(e) => {
                        sound.sfx('tap');
                        onSelectStartingLevel(e.target.value as LevelId);
                      }}
                      className="rounded-lg border border-amber-400/50 bg-slate-900 px-3 py-2 text-xs font-bold text-white focus:border-amber-300 focus:outline-none cursor-pointer"
                    >
                      {LEVEL_ORDER.map((lvId) => {
                        const lv = LEVELS[lvId];
                        return (
                          <option key={lvId} value={lvId}>
                            {lv.worldName}, Level {lv.num}: {lv.name}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {progress.placement && onClearPlacement && (() => {
                    const recLv = LEVELS[progress.placement.recommendedLevelId] || LEVELS['w1-l1'];
                    return (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-400/20 pt-2.5 text-xs">
                        <div className="text-slate-300">
                          <span className="font-semibold text-amber-200">Saved earlier placement: </span>
                          <span>
                            {recLv.worldName}, Level {recLv.num}: {recLv.name}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onClearPlacement();
                            setLocksNote('Saved placement cleared.');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-amber-400 hover:text-white cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Reset Placement
                        </button>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Group 2: Reports */}
              <div className="space-y-3 pt-3 border-t border-amber-400/25">
                <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Reports
                </div>

                {/* Teacher report */}
                <div className="rounded-xl border border-amber-400/30 bg-slate-900/60 p-4 space-y-4 text-xs">
                  <div className="text-sm font-semibold text-amber-200">Teacher report</div>

                  {/* Student code row */}
                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold text-slate-200">
                      Student code:{' '}
                      <strong className="font-reading tracking-wide text-white">
                        {studentCode || 'None'}
                      </strong>
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const saved = setStudentCode(teacherStudentCodeInput);
                        if (saved) {
                          sound.sfx('select');
                          setTeacherStudentCodeInput('');
                          setConfirmRemoveStudentCode(false);
                          setTeacherStudentCodeMsg({ ok: true, text: `Code saved: ${saved}` });
                          refreshReport();
                          setMicCheckMsg('');
                          void checkMic(true); // S-600: the new code brings its own answer
                        } else {
                          sound.sfx('tap');
                          const wrongMsg =
                            'That code does not match. Check each letter and number, then try again.';
                          setTeacherStudentCodeMsg({ ok: false, text: wrongMsg });
                          void sound.speakUI('report.codeWrong', wrongMsg);
                        }
                      }}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <input
                        type="text"
                        value={teacherStudentCodeInput}
                        onChange={(e) => {
                          setTeacherStudentCodeInput(e.target.value);
                          if (teacherStudentCodeMsg) setTeacherStudentCodeMsg(null);
                        }}
                        autoComplete="off"
                        spellCheck={false}
                        autoCapitalize="characters"
                        maxLength={9}
                        placeholder="Code"
                        aria-label="Student code"
                        className="w-40 rounded-lg border border-slate-700 bg-[#0b1122] px-3 py-2 font-reading text-xs font-extrabold uppercase tracking-wider text-white placeholder:normal-case placeholder:tracking-normal placeholder:font-medium placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Save code
                      </button>
                      {studentCode && !confirmRemoveStudentCode && (
                        <button
                          type="button"
                          onClick={() => {
                            sound.sfx('tap');
                            setConfirmRemoveStudentCode(true);
                            setTeacherStudentCodeMsg(null);
                          }}
                          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-amber-400 hover:text-amber-200 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Remove code from this device
                        </button>
                      )}
                    </form>

                    {confirmRemoveStudentCode && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-400/50 bg-amber-950/35 px-3 py-2.5">
                        <span className="text-xs font-semibold text-amber-100">
                          Remove the code? Records already waiting still send.
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              sound.sfx('tap');
                              setStudentCode(null);
                              setConfirmRemoveStudentCode(false);
                              setTeacherStudentCodeMsg({
                                ok: true,
                                text: 'Code removed from this device.',
                              });
                              refreshReport();
                              setMicCheckMsg('');
                              void checkMic(true); // S-600
                            }}
                            className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer whitespace-nowrap"
                          >
                            Remove code
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              sound.sfx('tap');
                              setConfirmRemoveStudentCode(false);
                            }}
                            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:text-white cursor-pointer whitespace-nowrap"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {teacherStudentCodeMsg && (
                      <p
                        className={`text-xs font-semibold ${
                          teacherStudentCodeMsg.ok ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {teacherStudentCodeMsg.text}
                      </p>
                    )}
                  </div>

                  {/* Status summary */}
                  <div className="space-y-1.5 border-t border-amber-400/20 pt-3 font-tabular text-slate-200">
                    <div>
                      Waiting to send: <strong className="text-white">{repStatus.waiting}</strong>
                    </div>
                    <div>
                      Last sent:{' '}
                      <strong className="text-white">
                        {repStatus.lastOk > 0
                          ? new Date(repStatus.lastOk).toLocaleString()
                          : 'Never'}
                      </strong>
                    </div>
                    <div>
                      Last problem:{' '}
                      <strong className={repStatus.lastError ? 'text-amber-300' : 'text-white'}>
                        {repStatus.lastError || 'None'}
                      </strong>
                    </div>
                    <div>
                      Sending to:{' '}
                      <strong className="text-white">
                        {repStatus.address === 'teacher'
                          ? 'Teacher Sheet'
                          : repStatus.address === 'test'
                          ? 'Test address'
                          : 'No address yet'}
                      </strong>
                    </div>
                    <div>
                      Sending:{' '}
                      <strong className={repStatus.paused ? 'text-amber-300' : 'text-white'}>
                        {repStatus.paused ? 'Paused' : 'On'}
                      </strong>
                    </div>
                    <div>
                      Device: <strong className="text-white">{repStatus.dev}</strong>
                    </div>
                  </div>

                  {/* Send now, Pause/Resume & Copy report actions */}
                  <div className="space-y-2 border-t border-amber-400/20 pt-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={sendingReport || repStatus.paused}
                        onClick={handleSendPendingNow}
                        className="rounded-lg border border-amber-400/70 bg-amber-500/20 px-3.5 py-2 text-xs font-bold text-amber-100 hover:bg-amber-500/30 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {sendingReport ? 'Sending...' : 'Send now'}
                      </button>
                      <button
                        type="button"
                        onClick={handleToggleReportPause}
                        className={
                          repStatus.paused
                            ? 'rounded-lg border border-amber-400/70 bg-amber-500/20 px-3.5 py-2 text-xs font-bold text-amber-100 hover:bg-amber-500/30 hover:text-white transition-colors cursor-pointer whitespace-nowrap'
                            : 'rounded-lg border border-slate-500/80 bg-slate-800/60 px-3.5 py-2 text-xs font-bold text-slate-200 hover:border-slate-300 hover:bg-slate-700/70 hover:text-white transition-colors cursor-pointer whitespace-nowrap'
                        }
                      >
                        {repStatus.paused ? 'Resume sending' : 'Pause sending'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyReport('teacher')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-100 hover:border-amber-400 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <ClipboardCopy className="h-3.5 w-3.5" />
                        <span>Copy report</span>
                      </button>
                    </div>

                    {repStatus.paused && (
                      <p className="text-xs font-medium text-amber-200">
                        Paused. New records wait on this device and are not sent. Copy report still works.
                      </p>
                    )}

                    {sendReportMsg && (
                      <p className="text-xs font-semibold text-cyan-200 break-words">
                        {sendReportMsg}
                      </p>
                    )}

                    {teacherReportCopied && (
                      <p className="text-xs font-semibold text-emerald-300">
                        Report copied. Paste it where your teacher asked.
                      </p>
                    )}

                    {teacherReportFallback !== null && (
                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold text-amber-200">
                          Clipboard is blocked here. Select and copy the report below:
                        </p>
                        <textarea
                          readOnly
                          rows={5}
                          value={teacherReportFallback}
                          onFocus={(e) => e.currentTarget.select()}
                          onClick={(e) => e.currentTarget.select()}
                          aria-label="Report text"
                          className="w-full rounded-lg border border-slate-700 bg-[#0b1122] p-2.5 font-mono text-[11px] text-slate-200 focus:border-amber-400 focus:outline-none"
                        />
                      </div>
                    )}
                  </div>

                  {/* S-220: Rift Scan rows (shown when a student code is saved) */}
                  {studentCode && (
                    <div className="space-y-2.5 border-t border-amber-400/20 pt-3">
                      <div className="space-y-1 font-tabular text-slate-200">
                        <div>
                          Rift Scan due:{' '}
                          <strong className="text-white">
                            {scanDueReason ? scanDueLabel(progress.levelDifficultyStars, battlesPlayed) : 'No'}
                          </strong>
                        </div>
                        <div>
                          Baseline parts done:{' '}
                          <strong className="text-white">{baselinePartsDone()} of 3</strong>
                        </div>
                        <div>
                          Scans on this device:{' '}
                          <strong className="text-white">{scansOnDevice}</strong>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            sound.sfx('select');
                            requestTeacherScan();
                            setConfirmSkipScan(false);
                            setScanActionMsg(
                              'Rift Scan queued. Close Settings on the title screen to start it.'
                            );
                            refreshReport();
                          }}
                          className="rounded-lg border border-amber-400/70 bg-amber-500/20 px-3.5 py-2 text-xs font-bold text-amber-100 hover:bg-amber-500/30 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Start a Rift Scan
                        </button>

                        {!confirmSkipScan && (
                          <button
                            type="button"
                            disabled={!scanDueReason}
                            onClick={() => {
                              sound.sfx('tap');
                              setConfirmSkipScan(true);
                              setScanActionMsg('');
                            }}
                            className="rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-amber-400 hover:text-amber-200 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Skip the scan that is due
                          </button>
                        )}
                      </div>

                      {confirmSkipScan && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-400/50 bg-amber-950/35 px-3 py-2.5">
                          <span className="text-xs font-semibold text-amber-100">
                            Skip the scan on this device? No record is made.
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                sound.sfx('tap');
                                skipDueScan(progress.levelDifficultyStars);
                                setConfirmSkipScan(false);
                                setScanActionMsg('Scan skipped on this device.');
                                refreshReport();
                              }}
                              className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer whitespace-nowrap"
                            >
                              Skip scan
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                sound.sfx('tap');
                                setConfirmSkipScan(false);
                              }}
                              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:text-white cursor-pointer whitespace-nowrap"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}

                      {scanActionMsg && (
                        <p className="text-xs font-semibold text-cyan-200">{scanActionMsg}</p>
                      )}
                    </div>
                  )}

                  {/* Test address (this device only) */}
                  <div className="space-y-2 border-t border-amber-400/20 pt-3">
                    <label
                      htmlFor="teacher-test-address-input"
                      className="block text-xs font-semibold text-slate-200"
                    >
                      Test address (this device only)
                    </label>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const saved = setTestAddress(testAddrInput);
                        refreshReport();
                        if (saved) {
                          sound.sfx('select');
                          setTestAddrInput(saved);
                          setTestAddrMsg({ ok: true, text: 'Test address saved.' });
                        } else {
                          sound.sfx('tap');
                          setTestAddrMsg({
                            ok: false,
                            text: 'That is not an Apps Script web app address. It starts with https://script.google.com/ and ends with /exec.',
                          });
                        }
                      }}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <input
                        id="teacher-test-address-input"
                        type="text"
                        inputMode="url"
                        value={testAddrInput}
                        onChange={(e) => {
                          setTestAddrInput(e.target.value);
                          if (testAddrMsg) setTestAddrMsg(null);
                        }}
                        autoComplete="off"
                        spellCheck={false}
                        placeholder="https://script.google.com/.../exec"
                        className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-[#0b1122] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.sfx('tap');
                          setTestAddress('');
                          setTestAddrInput('');
                          setTestAddrMsg({ ok: true, text: 'Test address cleared.' });
                          refreshReport();
                        }}
                        className="rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-amber-400 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Clear
                      </button>
                    </form>
                    <p className="text-[11px] text-slate-400">
                      For testing. Leave empty to use the teacher&apos;s Sheet.
                    </p>
                    {testAddrMsg && (
                      <p
                        className={`text-xs font-semibold ${
                          testAddrMsg.ok ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {testAddrMsg.text}
                      </p>
                    )}
                  </div>
                </div>

                {/* Teacher Progress & Support Snapshot */}
                <div className="rounded-xl border border-amber-400/30 bg-slate-900/60 p-4 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-amber-200">
                        Teacher Progress &amp; Support Snapshot
                      </div>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Copy a ready-to-paste summary of supports and recent reading sessions for IEP, ARD or LPAC notes.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyProgressNote}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        copiedProgress
                          ? 'border-amber-300 bg-amber-400 text-slate-950'
                          : 'border-amber-400/60 bg-amber-500/15 text-amber-100 hover:bg-amber-500/25 hover:text-white'
                      }`}
                    >
                      {copiedProgress ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Copied Summary</span>
                        </>
                      ) : (
                        <>
                          <ClipboardCopy className="h-3.5 w-3.5" />
                          <span>Copy Progress Note</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="space-y-2 border-t border-amber-400/20 pt-3">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-tabular text-slate-200">
                      <span>
                        All-time words: <strong className="text-white">{progress.totalForged}</strong>
                      </span>
                      <span>
                        Wins: <strong className="text-amber-200">{progress.wins}</strong>
                      </span>
                      <span>
                        Spanish help on:{' '}
                        <strong className="text-cyan-200">{currentSnapshot.ellSupports.length} of 5</strong>
                      </span>
                    </div>

                    <div className="text-slate-300 leading-snug">
                      <span className="font-semibold text-amber-200">Active supports: </span>
                      {currentSnapshot.ellSupports.length > 0 ||
                      currentSnapshot.readingSupports.length > 0 ||
                      currentSnapshot.voiceAdaptations.length > 0
                        ? [
                            ...currentSnapshot.ellSupports,
                            ...currentSnapshot.readingSupports,
                            ...currentSnapshot.voiceAdaptations,
                          ].join(', ')
                        : 'Standard settings (no accommodations active)'}
                    </div>

                    {recentBattles.length > 0 ? (
                      <div className="pt-2 border-t border-amber-400/20 space-y-1.5">
                        <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                          Recent Sessions (Last {recentBattles.length})
                        </div>
                        {recentBattles.map((b, idx) => {
                          const lvName =
                            b.levelId === 'placement'
                              ? 'Runner Basic Training'
                              : b.levelId && LEVELS[b.levelId]
                              ? `Lv ${LEVELS[b.levelId].num}: ${LEVELS[b.levelId].name}`
                              : 'Lv 1: Thornwood Edge';
                          const pct = b.words > 0 ? Math.round((b.firstTry / b.words) * 100) : 0;
                          const ellCount = b.accommodations?.ellSupports.length ?? 0;
                          const vfCount = b.accommodations?.voiceAdaptations.length ?? 0;
                          const bDate = new Date(b.ts).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          });
                          return (
                            <div
                              key={`${b.ts}-${idx}`}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/90 bg-[#0d1424] px-2.5 py-1.5 text-[11px]"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="font-tabular text-slate-400 shrink-0">{bDate}</span>
                                <span className="font-semibold text-white truncate">{lvName}</span>
                                <span
                                  className={`font-bold shrink-0 ${
                                    b.win ? 'text-emerald-300' : 'text-amber-300'
                                  }`}
                                >
                                  {b.win ? `Win (${b.stars}*)` : 'Attempt'}
                                </span>
                              </div>
                              <div className="flex items-center gap-2.5 font-tabular text-slate-300 shrink-0">
                                <span>
                                  {b.words}w ({pct}%)
                                </span>
                                <span className="text-cyan-200">
                                  {ellCount > 0
                                    ? `Spanish help: ${ellCount}`
                                    : vfCount > 0
                                    ? `Voice fit: ${vfCount}`
                                    : 'Standard'}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="pt-1 text-[11px] text-slate-400">
                        Completed battles will appear here with the supports used.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Group 3: Testing */}
              <div className="space-y-3 pt-3 border-t border-amber-400/25">
                <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Testing
                </div>

                {/* Testing Tools: Rift Locks */}
                <div className="space-y-2.5 rounded-xl border border-amber-400/30 bg-slate-900/60 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-amber-200">Testing Tools: Rift Locks</div>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Reset saved Rift Locks to 0 so you can test full wave difficulty from scratch.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 font-tabular text-xs font-bold text-slate-200">
                      {locks.map((lk) => (
                        <span key={lk.vowel} className={lk.done ? 'text-emerald-300' : 'text-slate-300'}>
                          {lk.label}: {lk.recentCorrect}/{lk.need}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onClearActiveLocks();
                        setLocksNote(`Level ${level.num} locks cleared to 0.`);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/70 bg-amber-500/20 px-3.5 py-2 text-xs font-bold text-amber-100 hover:bg-amber-500/35 hover:text-white cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Clear Level {level.num} Locks
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClearAllLocks();
                        setLocksNote('All Rift Locks across all levels cleared to 0.');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-amber-400 hover:text-white cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Clear All Locks
                    </button>
                  </div>
                  {locksNote && <p className="text-xs font-medium text-amber-200">{locksNote}</p>}
                </div>

                {noMic ? (
                  <p className="text-xs text-slate-300">
                    Microphone settings are hidden while the mic is off.
                  </p>
                ) : (
                  <>
                    {/* Mic tester */}
                    <div className="rounded-xl border border-amber-400/30 bg-slate-900/60 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold text-amber-200">
                            Microphone and made-up rune tester
                          </div>
                          <div className="text-xs text-slate-300 mt-0.5">
                            Pick any word or nonsense rune below, then click Test and read it aloud to see live Azure scoring.
                          </div>
                          <div className="text-xs text-slate-400 mt-1">
                            Engine:{' '}
                            {azureStatus === 'azure'
                              ? 'Azure Pronunciation Assessment (Connected)'
                              : azureStatus === 'chrome'
                              ? 'Browser Speech Backup'
                              : 'Tap Mode Only'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => runMicTest(micTestWord)}
                          className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
                            micTesting
                              ? 'border-rose-400 bg-rose-600 text-white'
                              : 'border-amber-400/60 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30'
                          }`}
                        >
                          <Mic className="h-3.5 w-3.5" />
                          {micTesting ? `Listening (${micTestWord})... Tap to send` : `Test "${micTestWord}"`}
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {(() => {
                          const pickedReal: string[] = [];
                          for (const v of level.vowels) {
                            const found = level.realWords.find(
                              (rw) => (rw.pattern === v || rw.w.includes(v)) && !pickedReal.includes(rw.w)
                            );
                            if (found && pickedReal.length < 4) pickedReal.push(found.w);
                          }
                          for (const rw of level.realWords) {
                            if (pickedReal.length >= 4) break;
                            if (!pickedReal.includes(rw.w)) pickedReal.push(rw.w);
                          }
                          const testWords = Array.from(
                            new Set([...pickedReal, ...level.runes.map((r) => r.w)])
                          );
                          return testWords.map((w) => {
                            const isRune = level.runes.some((r) => r.w === w);
                            const active = micTestWord === w;
                            return (
                              <button
                                key={w}
                                type="button"
                                disabled={micTesting}
                                onClick={() => setMicTestWord(w)}
                                className={`rounded-lg border px-2.5 py-1 font-reading text-xs font-bold transition-colors cursor-pointer ${
                                  active
                                    ? 'border-amber-300 bg-amber-400 text-slate-950'
                                    : isRune
                                    ? 'border-amber-400/45 bg-amber-500/10 text-amber-200 hover:border-amber-300'
                                    : 'border-slate-700 bg-slate-800/80 text-slate-200 hover:border-amber-400'
                                }`}
                              >
                                {w}
                              </button>
                            );
                          });
                        })()}
                      </div>

                      {micTesting && (
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full bg-amber-400 transition-[width] duration-75"
                            style={{ width: `${Math.max(6, Math.round(micLevel * 100))}%` }}
                          />
                        </div>
                      )}

                      {micMessage && (
                        <p className="font-tabular text-xs text-cyan-200 break-words">{micMessage}</p>
                      )}

                      {lastMicMiss && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-400/45 bg-amber-500/12 px-3 py-2">
                          <span className="text-xs text-amber-100">
                            Accent or speech difference? Save how you say &ldquo;{lastMicMiss.word}&rdquo;.
                          </span>
                          <button
                            type="button"
                            onClick={handleSaveTesterWordFit}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            Save &ldquo;{lastMicMiss.heard}&rdquo; for &ldquo;{lastMicMiss.word}&rdquo;
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Saved voice fits list with Reset All Voice Fits */}
                    {(graceList.length > 0 || voiceProfiles.length > 0 || wordOverrides.length > 0) && (
                      <div className="rounded-xl border border-amber-400/30 bg-slate-900/60 p-3.5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-200">
                            <ShieldCheck className="h-3.5 w-3.5 text-amber-300" />
                            <span>Saved Voice Adaptations (Active Across Levels)</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              sound.sfx('tap');
                              speech.clearAllPatternGrace();
                              refreshVoiceAdaptations();
                            }}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-600 bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-amber-400 hover:text-white cursor-pointer"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Reset All Voice Fits
                          </button>
                        </div>
                        {(voiceProfiles.length > 0 || wordOverrides.length > 0) && (
                          <div className="space-y-1.5">
                            {voiceProfiles.map((vp) => (
                              <div
                                key={`vp-${vp.pattern}`}
                                className="flex items-center justify-between gap-2 rounded-lg border border-slate-700/80 bg-[#0e1729] px-2.5 py-1.5 text-xs"
                              >
                                <div className="min-w-0 text-slate-200">
                                  <span className="font-bold text-amber-200">
                                    {getPatternRule(vp.pattern as PatternKey).label}
                                  </span>
                                  <span className="text-slate-400"> · </span>
                                  <span className="text-slate-300">
                                    {vp.labelNote
                                      ? vp.labelNote
                                      : vp.mode === 'accommodation'
                                      ? `Speech fit (accepts ${vp.allowedHeard?.join(', ') || 'custom pronunciation'})`
                                      : `Calibrated floor ${vp.targetFloor}`}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    sound.sfx('tap');
                                    speech.setPatternGrace(vp.pattern, false);
                                    refreshVoiceAdaptations();
                                  }}
                                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] font-semibold text-slate-300 hover:border-amber-400 hover:text-amber-200 cursor-pointer"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  Remove
                                </button>
                              </div>
                            ))}
                            {wordOverrides.map((wo) => (
                              <div
                                key={`wo-${wo.word}`}
                                className="flex items-center justify-between gap-2 rounded-lg border border-slate-700/80 bg-[#0e1729] px-2.5 py-1.5 text-xs"
                              >
                                <div className="min-w-0 text-slate-200">
                                  <span className="font-reading font-bold text-amber-200">
                                    &ldquo;{wo.word}&rdquo;
                                  </span>
                                  <span className="text-slate-400"> · </span>
                                  <span className="text-slate-300">
                                    counts {wo.acceptedHeard.map((h) => `"${h}"`).join(', ')} as correct
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    sound.sfx('tap');
                                    speech.removeWordVoiceOverride(wo.word);
                                    refreshVoiceAdaptations();
                                  }}
                                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] font-semibold text-slate-300 hover:border-amber-400 hover:text-amber-200 cursor-pointer"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  Remove
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}

                {/* S-473: Builder Mode only. */}
                {builderMode && <StartFreshPanel />}

                {/* Builder-only Difficulty Dials */}
                {builderMode && (
                  <div className="space-y-3 rounded-xl border border-amber-400/35 bg-slate-900/75 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-amber-200">Difficulty dials</div>
                        <p className="mt-0.5 text-[11px] text-slate-300">
                          Multiplies on top of each difficulty preset for live testing. Resets on page reload.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {onOpenBalanceLab && (
                          <button
                            type="button"
                            onClick={() => {
                              sound.sfx('tap');
                              onClose();
                              onOpenBalanceLab();
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/75 bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-400/25 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Open Balance Lab
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            const text = formatDifficultyDialsTable(difficultyDials);
                            sound.sfx('tap');
                            try {
                              await navigator.clipboard.writeText(text);
                            } catch {
                              const ta = document.createElement('textarea');
                              ta.value = text;
                              ta.style.position = 'fixed';
                              ta.style.opacity = '0';
                              document.body.appendChild(ta);
                              ta.select();
                              document.execCommand('copy');
                              document.body.removeChild(ta);
                            }
                            setCopiedDials(true);
                            window.setTimeout(() => setCopiedDials(false), 2200);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {copiedDials ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-300" />
                              Copied
                            </>
                          ) : (
                            <>
                              <ClipboardCopy className="h-3.5 w-3.5" />
                              Copy dial values
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sound.sfx('tap');
                            setDialDrafts({});
                            onResetDifficultyDials();
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-amber-400/70 hover:text-amber-200 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Reset to default
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-800 text-[11px] font-bold text-slate-300">
                            <th className="py-1.5 pr-2">Difficulty</th>
                            <th className="px-1.5 py-1.5">Creature health %</th>
                            <th className="px-1.5 py-1.5">Creature speed %</th>
                            <th className="px-1.5 py-1.5">Number of creatures %</th>
                            <th className="pl-1.5 py-1.5">Extra words between waves</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {DIFFICULTY_ORDER.map((diffId) => {
                            const diffInfo = DIFFICULTIES[diffId];
                            const row = difficultyDials[diffId];
                            const fields: Array<{
                              key: keyof DifficultyDialRow;
                              label: string;
                              min: number;
                              max: number;
                            }> = [
                              { key: 'healthPct', label: 'Creature health %', min: 25, max: 300 },
                              { key: 'speedPct', label: 'Creature speed %', min: 50, max: 200 },
                              { key: 'countPct', label: 'Number of creatures %', min: 25, max: 300 },
                              { key: 'extraWords', label: 'Extra words between waves', min: -5, max: 10 },
                            ];
                            return (
                              <tr key={diffId}>
                                <td className="py-2 pr-2 font-bold text-white whitespace-nowrap">
                                  {diffInfo.label}
                                </td>
                                {fields.map((field) => {
                                  const draftKey = `${diffId}:${field.key}`;
                                  const displayVal =
                                    draftKey in dialDrafts ? dialDrafts[draftKey] : String(row[field.key]);
                                  return (
                                    <td key={field.key} className="px-1.5 py-2">
                                      <input
                                        type="number"
                                        min={field.min}
                                        max={field.max}
                                        step={1}
                                        aria-label={`${diffInfo.label} ${field.label}`}
                                        value={displayVal}
                                        onChange={(e) => {
                                          const raw = e.target.value;
                                          setDialDrafts((prev) => ({ ...prev, [draftKey]: raw }));
                                          const trimmed = raw.trim();
                                          if (trimmed === '' || trimmed === '-') return;
                                          const parsed = Number(trimmed);
                                          if (!Number.isFinite(parsed)) return;
                                          const clamped = clampDialValue(field.key, parsed);
                                          onChangeDifficultyDials({
                                            ...difficultyDials,
                                            [diffId]: {
                                              ...difficultyDials[diffId],
                                              [field.key]: clamped,
                                            },
                                          });
                                        }}
                                        onBlur={() => {
                                          setDialDrafts((prev) => {
                                            if (!(draftKey in prev)) return prev;
                                            const next = { ...prev };
                                            delete next[draftKey];
                                            return next;
                                          });
                                        }}
                                        className="w-20 rounded-lg border border-slate-700 bg-[#0b1122] px-2 py-1.5 font-tabular text-xs font-bold text-white focus:border-amber-400 focus:outline-none"
                                      />
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              {/* Change teacher code form (last inside teacher block) */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const result = checkTeacherCodeChange(
                    settings.teacherCode,
                    currentCodeInput,
                    newCodeInput,
                    newCodeAgainInput
                  );
                  if (!result.ok) {
                    setChangeCodeMsg({ ok: false, text: result.message });
                    return;
                  }
                  sound.sfx('select');
                  update('teacherCode', result.code);
                  setCurrentCodeInput('');
                  setNewCodeInput('');
                  setNewCodeAgainInput('');
                  setShowCodes(false);
                  setChangeCodeMsg({ ok: true, text: TEACHER_CODE_SUCCESS_MESSAGE });
                }}
                className="space-y-2 pt-3 border-t border-amber-400/25"
              >
                <div className="text-xs font-semibold text-amber-100">Teacher code</div>
                {usesStartingCode(settings.teacherCode) && (
                  <p className="text-xs font-semibold text-amber-300">
                    This device still uses the starting teacher code. It is published in the game&apos;s public source, so students could find it. Choose your own code below.
                  </p>
                )}
                <div className="space-y-2">
                  <div>
                    <label
                      htmlFor="current-teacher-code-input"
                      className="block text-xs font-semibold text-amber-100"
                    >
                      Current teacher code
                    </label>
                    <input
                      id="current-teacher-code-input"
                      type={showCodes ? 'text' : 'password'}
                      value={currentCodeInput}
                      onChange={(e) => setCurrentCodeInput(e.target.value)}
                      maxLength={20}
                      autoComplete="off"
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="new-teacher-code-input"
                      className="block text-xs font-semibold text-amber-100"
                    >
                      New teacher code
                    </label>
                    <input
                      id="new-teacher-code-input"
                      type={showCodes ? 'text' : 'password'}
                      value={newCodeInput}
                      onChange={(e) => setNewCodeInput(e.target.value)}
                      maxLength={20}
                      placeholder="4 to 20 letters or numbers"
                      autoComplete="off"
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="new-teacher-code-again-input"
                      className="block text-xs font-semibold text-amber-100"
                    >
                      Type the new code again
                    </label>
                    <input
                      id="new-teacher-code-again-input"
                      type={showCodes ? 'text' : 'password'}
                      value={newCodeAgainInput}
                      onChange={(e) => setNewCodeAgainInput(e.target.value)}
                      maxLength={20}
                      autoComplete="off"
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showCodes}
                    onChange={(e) => setShowCodes(e.target.checked)}
                    className="h-4 w-4 cursor-pointer"
                  />
                  <span>Show codes</span>
                </label>
                <button
                  type="submit"
                  className="rounded-lg border border-amber-400/70 bg-amber-500/20 px-3.5 py-2 text-xs font-bold text-amber-100 hover:bg-amber-500/30 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  Change code
                </button>
                <p className="text-[11px] text-slate-400">
                  Letters and numbers only, 4 to 20 characters. Capital letters count.
                </p>
                {changeCodeMsg && (
                  <p
                    className={`text-xs font-semibold ${
                      changeCodeMsg.ok ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {changeCodeMsg.text}
                  </p>
                )}
                <p className="text-[11px] leading-relaxed text-slate-400">
                  If you forget the code, there is no reset inside the game, so students cannot use one either. The only way back in is to clear this site&apos;s data in Chrome (Settings, Privacy and security, Site settings, View permissions and data stored across sites). That erases this device&apos;s saved progress and puts the starting code back. This lock keeps students out of teacher tools during normal play. It is not a security system.
                </p>
              </form>
            </section>
          )}

          {/* Teacher code entry form (just above bottom bar when Teacher Tools clicked) */}
          {!teacherMode && showTeacherPrompt && (
            <section className="pt-4 border-t border-slate-800">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const outcome = unlockResult(settings.teacherCode, codeInput, BUILDER_CODE);
                  if (outcome === 'builder') {
                    sound.sfx('select');
                    setCodeInput('');
                    setCodeError('');
                    setShowTeacherPrompt(false);
                    onEnterBuilderMode();
                  } else if (outcome === 'teacher') {
                    sound.sfx('select');
                    setCodeInput('');
                    setCodeError('');
                    setShowTeacherPrompt(false);
                    onEnterTeacherMode();
                  } else {
                    sound.sfx('tap');
                    setCodeError('That code did not work.');
                  }
                }}
                className="space-y-2.5 rounded-xl border border-slate-700 bg-slate-900/80 p-4"
              >
                <label
                  htmlFor="teacher-code-input"
                  className="flex items-center gap-1.5 text-sm font-bold text-slate-200"
                >
                  <Lock className="h-4 w-4 text-amber-300" />
                  <span>Enter teacher code</span>
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    id="teacher-code-input"
                    type="password"
                    value={codeInput}
                    onChange={(e) => {
                      setCodeInput(e.target.value);
                      if (codeError) setCodeError('');
                    }}
                    placeholder="Teacher code"
                    autoComplete="off"
                    autoFocus
                    className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-[#0b1122] px-3 py-2 text-sm font-semibold text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-amber-400 px-3.5 py-2 text-sm font-extrabold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Unlock
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.sfx('tap');
                      setShowTeacherPrompt(false);
                      setCodeInput('');
                      setCodeError('');
                    }}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Cancel
                  </button>
                </div>
                {codeError && <p className="text-sm font-semibold text-rose-300">{codeError}</p>}
              </form>
            </section>
          )}
        </div>

        <div className="mt-6 flex items-center justify-between gap-3 pt-4 border-t border-slate-800">
          {!teacherMode ? (
            <button
              type="button"
              onClick={() => {
                sound.sfx('tap');
                setShowTeacherPrompt((prev) => !prev);
                setCodeError('');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm font-semibold text-slate-300 hover:border-amber-400/70 hover:text-amber-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Lock className="h-4 w-4" />
              <span>Teacher Tools</span>
            </button>
          ) : (
            <span className="text-sm font-semibold text-amber-300">
              {builderMode ? 'Builder Mode on' : 'Teacher Mode on'}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-cyan-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-300 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>

      {voiceCheckPattern && (
        <QuickVoiceCheckModal
          pattern={voiceCheckPattern}
          source="settings"
          onGraceChange={refreshVoiceAdaptations}
          onClose={() => {
            refreshVoiceAdaptations();
            setVoiceCheckPattern(null);
          }}
        />
      )}
    </div>
  );
};

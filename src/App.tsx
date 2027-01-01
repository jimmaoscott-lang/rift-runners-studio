import React, { lazy, Suspense, useCallback, useEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore } from 'react';
import { Gauge, Gem, ScanEye, ScrollText, SlidersHorizontal, Volume2, X } from 'lucide-react';
import {
  ALL_DEFENDER_ORDER,
  CutsceneId,
  DEFENDERS,
  DefenderType,
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  DifficultyId,
  FORGE_CONFIG,
  getLevelWaves,
  HeroPowerId,
  LevelConfig,
  LevelId,
  LEVELS,
  PatternKey,
} from './data/level1';
import { SPANISH_DEFENDERS } from './data/ellSpanish';
import { groupLoadout } from './data/loadoutGroups';
import {
  advancePlacementRun,
  buildPlacementReport,
  createInitialPlacementRun,
  getLevelConfigById,
  getPlacementNextWord,
  PLACEMENT_STAGES,
  PLACEMENT_TIER_BONUS,
  PlacementRunState,
} from './data/placement';
import { BattleEngine, BattleSnapshot } from './game/CanvasBattleEngine';
import { loadGameSprites } from './game/sprites';
import { sound } from './lib/audio';
import {
  applyTeacherStartingLevel,
  buildAccommodationSnapshot,
  clearPatternLocks,
  countActiveEllSupports,
  createDefaultDifficultyDials,
  DifficultyDials,
  formatCombatTrackingDebugPayload,
  GameSettings,
  getAllTimeDefenderTotal,
  getPatternLocks,
  getWordsBetweenWaves,
  loadProgress,
  mergeWeaponCounts,
  PlacementReport,
  recordPatternRead,
  saveProgress,
  StoredProgress,
} from './lib/metrics';
import { lockRuleFor } from './lib/lockRule';
import { speech } from './lib/speech';
import { TUTORIAL_STEPS } from './data/tutorial';
import { BattleHUD, WaveBannerInfo } from './components/BattleHUD';
import { BattleOrderCard } from './components/BattleOrderCard';
import { ScoutReportCard } from './components/ScoutReportCard';
import { newScoutRun, nextGapCard, ScoutRun } from './lib/scoutReport';
import { ScoutReport } from './data/scoutReports';
import { RiftSealScreen } from './components/RiftSealScreen';
import {
  BattleOrder,
  BattleOrderRun,
  newBattleOrderRun,
  readingPayScale,
} from './data/battleOrders';
import { getRiftSeal } from './data/riftSeal';
import { CutscenePlayer } from './components/CutscenePlayer';
import { getCutsceneScript } from './data/cutsceneScripts';
import { IntroVideoPlayer } from './components/IntroVideoPlayer';
import { EllSupportModal } from './components/EllSupportModal';
import { LanguageQuestionCard } from './components/LanguageQuestionCard';
import { applyLanguageAnswer, shouldAskLanguage } from './lib/languageQuestion';
import {
  finishBattleShop,
  loadShop,
  startShopOnLoad,
  towerSkinPicture,
} from './lib/shop';
import {
  battleDifficultyChange,
  difficultyForLevel,
  DIFFICULTY_TEXT,
  loweredToast,
  stepDownDifficulty,
} from './lib/difficultyRules';
import {
  CRYSTALS_FULL_MESSAGE,
  CRYSTALS_FULL_MESSAGE_ES,
  ForgeCrystalState,
  forgeCrystalState,
  forgeWordPay,
  NOTHING_TO_BUY_LINE,
  NOTHING_TO_BUY_LINE_ES,
} from './lib/crystalLimit';
const BalanceLabScreen = lazy(() =>
  import('./components/BalanceLabScreen').then((m) => ({
    default: m.BalanceLabScreen,
  }))
);
import { BattleEndData, ResultsScreen } from './components/ResultsScreen';
import {
  ForgeStats,
  PlacementForgeGuide,
  RuneForgePanel,
} from './components/RuneForgePanel';
import { SettingsModal } from './components/SettingsModal';
import { SkinShopModal } from './components/SkinShopModal';
import { RiftIntelModal } from './components/RiftIntelModal';
import { SpotlightTutorial } from './components/SpotlightTutorial';
import { TitleScreen } from './components/TitleScreen';
import { LevelReportOverlay } from './components/LevelReportOverlay';
import { RiftScanScreen } from './components/RiftScanScreen';
import { RunnerCodeCard } from './components/RunnerCodeCard';
import { SaveWarning } from './components/SaveWarning'; // S-605
import { startDialogFocus } from './lib/dialogFocus'; // S-606
import type { SkinId } from './data/skins';
import { scanDue } from './lib/riftScan';
import { checkMic, micAllowed, onMicChange, startMicCheck } from './lib/micPermission'; // S-600
import {
  cancelBattleLog,
  codeQuestionAnswered,
  finishBattleLog,
  startBattleLog,
  startReportSender,
} from './lib/teacherReport';

type SceneMode = 'title' | 'intro' | 'cutscene' | 'battle' | 'report' | 'results';

interface AppState {
  scene: SceneMode;
  activeLevelId: LevelId;
  activeCutscene: CutsceneId;
  cutsceneReturnTo: 'battle' | 'results' | 'title';
  reportReturnTo: 'cutscene' | 'results';
  introReturnTo: 'battle' | 'title';
  battleKey: number;
  lastResult: BattleEndData | null;
  lastForgeStats: ForgeStats;
  settingsOpen: boolean;
}

type AppAction =
  | { type: 'SELECT_LEVEL'; levelId: LevelId }
  | { type: 'PLAY_INTRO'; levelId?: LevelId; returnTo: 'battle' | 'title' }
  | { type: 'INTRO_DONE' }
  | { type: 'START_WITH_OPENING' }
  | { type: 'START_LEVEL_WITH_OPENING'; levelId: LevelId }
  | { type: 'START_DIRECT_BATTLE' }
  | { type: 'START_LEVEL_DIRECT'; levelId: LevelId }
  | { type: 'PREVIEW_CUTSCENE'; id: CutsceneId; returnTo: 'title' | 'results' }
  | { type: 'CUTSCENE_DONE' }
  | { type: 'BATTLE_FINISHED'; result: BattleEndData; forgeStats: ForgeStats; skipReport?: boolean }
  | { type: 'REPORT_TO_CUTSCENE' }
  | { type: 'OPEN_REPORT_FROM_RESULTS' }
  | { type: 'RETURN_TITLE'; levelId?: LevelId }
  | { type: 'SET_SETTINGS_OPEN'; open: boolean };

const EMPTY_FORGE_STATS: ForgeStats = {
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
};

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SELECT_LEVEL':
      return {
        ...state,
        activeLevelId: action.levelId,
      };
    case 'PLAY_INTRO':
      return {
        ...state,
        activeLevelId: action.levelId ?? state.activeLevelId,
        scene: 'intro',
        introReturnTo: action.returnTo,
        settingsOpen: false,
      };
    case 'INTRO_DONE':
      if (state.introReturnTo === 'battle') {
        return {
          ...state,
          scene: 'battle',
          battleKey: state.battleKey + 1,
          lastForgeStats: { ...EMPTY_FORGE_STATS, practice: [] },
        };
      }
      return {
        ...state,
        scene: 'title',
      };
    case 'START_WITH_OPENING':
      return {
        ...state,
        scene: 'cutscene',
        activeCutscene: 'opening',
        cutsceneReturnTo: 'battle',
        battleKey: state.battleKey + 1,
        lastResult: state.lastResult
          ? { ...state.lastResult, frozenBattlefieldUrl: null }
          : null,
        lastForgeStats: { ...EMPTY_FORGE_STATS, practice: [] },
      };
    case 'START_LEVEL_WITH_OPENING':
      return {
        ...state,
        activeLevelId: action.levelId,
        scene: 'cutscene',
        activeCutscene: 'opening',
        cutsceneReturnTo: 'battle',
        battleKey: state.battleKey + 1,
        lastResult: state.lastResult
          ? { ...state.lastResult, frozenBattlefieldUrl: null }
          : null,
        lastForgeStats: { ...EMPTY_FORGE_STATS, practice: [] },
      };
    case 'START_DIRECT_BATTLE':
      return {
        ...state,
        scene: 'battle',
        battleKey: state.battleKey + 1,
        lastResult: state.lastResult
          ? { ...state.lastResult, frozenBattlefieldUrl: null }
          : null,
        lastForgeStats: { ...EMPTY_FORGE_STATS, practice: [] },
      };
    case 'START_LEVEL_DIRECT':
      return {
        ...state,
        activeLevelId: action.levelId,
        scene: 'battle',
        settingsOpen: false,
        battleKey: state.battleKey + 1,
        lastResult: state.lastResult
          ? { ...state.lastResult, frozenBattlefieldUrl: null }
          : null,
        lastForgeStats: { ...EMPTY_FORGE_STATS, practice: [] },
      };
    case 'PREVIEW_CUTSCENE':
      return {
        ...state,
        scene: 'cutscene',
        activeCutscene: action.id,
        cutsceneReturnTo: action.returnTo,
      };
    case 'CUTSCENE_DONE':
      return {
        ...state,
        scene: state.cutsceneReturnTo,
      };
    case 'BATTLE_FINISHED':
      if (action.skipReport) {
        return {
          ...state,
          scene: 'cutscene',
          activeCutscene: action.result.win ? 'victory' : 'defeat',
          cutsceneReturnTo: 'results',
          reportReturnTo: 'results',
          lastResult: action.result,
          lastForgeStats: action.forgeStats,
        };
      }
      return {
        ...state,
        scene: 'report',
        reportReturnTo: 'cutscene',
        lastResult: action.result,
        lastForgeStats: action.forgeStats,
      };
    case 'REPORT_TO_CUTSCENE':
      if (state.reportReturnTo === 'results') {
        return {
          ...state,
          scene: 'results',
        };
      }
      return {
        ...state,
        scene: 'cutscene',
        activeCutscene: state.lastResult?.win ? 'victory' : 'defeat',
        cutsceneReturnTo: 'results',
      };
    case 'OPEN_REPORT_FROM_RESULTS':
      return {
        ...state,
        scene: 'report',
        reportReturnTo: 'results',
      };
    case 'RETURN_TITLE':
      return {
        ...state,
        scene: 'title',
        lastResult: state.lastResult
          ? { ...state.lastResult, frozenBattlefieldUrl: null }
          : null,
        activeLevelId:
          action.levelId && action.levelId !== 'placement'
            ? action.levelId
            : state.activeLevelId === 'placement'
            ? 'w1-l1'
            : state.activeLevelId,
      };
    case 'SET_SETTINGS_OPEN':
      return {
        ...state,
        settingsOpen: action.open,
      };
    default:
      return state;
  }
}

function makeInitialSnapshot(
  level: LevelConfig,
  difficulty: DifficultyId = 'normal',
  dials?: DifficultyDials
): BattleSnapshot {
  return {
    phase: 'build',
    crystals: level.startCrystals,
    anchor: level.anchor,
    anchorMax: level.anchor,
    wave: 0,
    totalWaves: getLevelWaves(level, difficulty).length,
    finalWave: false,
    locksReady: false,
    milestoneStars: 0,
    victoryReady: false,
    bonusActive: false,
    bonusWave: 0,
    bonusTotal: level.bonusSurgeWaves,
    wordsUntilWave: getWordsBetweenWaves(level.waveEvery, difficulty, dials),
    creaturesAlive: 0,
    defendersCount: 0,
    spikeCount: 0,
    upgradedCount: 0,
    kills: 0,
    shards: 0,
    waveKillCrystals: 0,
    waveKillCap: 40,
    powers: { rally: 0, meteor: 0, freeze: 0 },
    rallyActive: false,
    freezeActive: false,
    buildSel: null,
    selectedDef: null,
    paused: false,
    speed: 1,
    difficulty,
    cameraPreset: 'tactical',
    labels: [],
  };
}

// S-540: the one-time crystal gauge tip (clip tip.killCap.v1). No number, so one recording fits every world.
const KILL_CAP_TIP = 'When the crystal gauge is full, kills stop paying until the next wave. Read words in the Forge to earn more.';
const KILL_CAP_TIP_ES = 'Cuando el medidor de cristales está lleno, las bajas dejan de pagar hasta la próxima oleada. Lee palabras en la Forja para ganar más.';

export default function App() {
  const [state, dispatch] = useReducer(appReducer, {
    scene: 'title',
    activeLevelId: 'w1-l1',
    activeCutscene: 'opening',
    cutsceneReturnTo: 'battle',
    reportReturnTo: 'cutscene',
    introReturnTo: 'battle',
    battleKey: 1,
    lastResult: null,
    lastForgeStats: { ...EMPTY_FORGE_STATS, practice: [] },
    settingsOpen: false,
  });

  const activeLevel = getLevelConfigById(state.activeLevelId);
  // S-228: the words of the active cutscene (the level's own pictures, the scripts' text). A boss level's victory has no beats.
  const activeCutsceneScript = getCutsceneScript(activeLevel, state.activeCutscene);
  const BOSS_VICTORY_VIDEOS: Partial<Record<string, string>> = {
    'w1-l5': '/assets/video/w1-boss-victory.mp4',
    'w2-l5': '/assets/video/w2-boss-victory.mp4',
    'w3-l6': '/assets/video/w3-boss-victory.mp4',
    'w4-l5': '/assets/video/w4-boss-victory.mp4',
    'w5-l5': '/assets/video/w5-boss-victory.mp4',
    'w6-l5': '/assets/video/w6-boss-victory.mp4',
    'w7-l5': '/assets/video/w7-boss-victory.mp4',
    'w8-l5': '/assets/video/w8-boss-victory.mp4',
  };
  const bossVictoryVideoPath =
    state.scene === 'cutscene' && state.activeCutscene === 'victory'
      ? BOSS_VICTORY_VIDEOS[state.activeLevelId] ?? null
      : null;
  const skipEmptyCutscene =
    state.scene === 'cutscene' &&
    activeCutsceneScript.beats.length === 0 &&
    !bossVictoryVideoPath;
  const [progress, setProgress] = useState<StoredProgress>(() => loadProgress());
  const [azureStatus, setAzureStatus] = useState<'checking' | 'azure' | 'chrome' | 'off'>(
    progress.settings.tapOnlyMode === true || !micAllowed() ? 'off' : 'checking'
  );
  const [snap, setSnap] = useState<BattleSnapshot>(() => makeInitialSnapshot(LEVELS['w1-l1']));
  const [toast, setToast] = useState<string>('');
  const [customVideos, setCustomVideos] = useState<Partial<Record<string, string>>>({});
  const [defenderThumbs, setDefenderThumbs] = useState<Partial<Record<DefenderType, string>>>({});

  // Level 1 Spotlight Tutorial & Fly-in Wave Announcements
  const [tutorialIdx, setTutorialIdx] = useState<number | null>(null);
  const [forgedCount, setForgedCount] = useState(0);
  const [waveBanner, setWaveBanner] = useState<WaveBannerInfo | null>(null);
  const [lockBonusFlash, setLockBonusFlash] = useState<{
    patterns: PatternKey[];
    amount: number;
  } | null>(null);
  const [showHalfSpeedTip, setShowHalfSpeedTip] = useState(false);
  const [killCapTipOpen, setKillCapTipOpen] = useState(false);
  const [killCapTipDue, setKillCapTipDue] = useState(false); // S-540: the tip waits for its turn
  const [ellOpen, setEllOpen] = useState(false);
  const [loadoutOpen, setLoadoutOpen] = useState(false);
  const [intelOpen, setIntelOpen] = useState(false);
  const [recentDefenders, setRecentDefenders] = useState<DefenderType[]>([]);
  const [placementRun, setPlacementRun] = useState<PlacementRunState | null>(null);
  const [lastPlacementReport, setLastPlacementReport] = useState<PlacementReport | null>(null);
  const [teacherMode, setTeacherMode] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [runnerCodeAnswered, setRunnerCodeAnswered] = useState<boolean>(() =>
    codeQuestionAnswered()
  );
  const [activeScanReason, setActiveScanReason] = useState<string | null>(null);
  const [teacherTryAny, setTeacherTryAny] = useState(false);
  const [teacherTriedEquipped, setTeacherTriedEquipped] = useState<
    Partial<Record<DefenderType, SkinId | null>>
  >({});
  // S-172: the difficulty of the battle on screen (null outside a battle). It only goes down, so it is also the
  // lowest difficulty used, and the win is saved under it.
  const battleDiffRef = useRef<DifficultyId | null>(null);
  const [builderMode, setBuilderMode] = useState(false);
  const [balanceLabOpen, setBalanceLabOpen] = useState(false);
  const [difficultyDials, setDifficultyDials] = useState<DifficultyDials>(() =>
    createDefaultDifficultyDials()
  );

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BattleEngine | null>(null);
  // S-148: crystal limit. Set on every render below; read by handlePayCrystals.
  const forgeCrystalStateRef = useRef<ForgeCrystalState>('open');
  const forgeStatsRef = useRef<ForgeStats>({ ...EMPTY_FORGE_STATS, practice: [] });
  const placementRunRef = useRef<PlacementRunState | null>(null);
  const replayTutorialRequestedRef = useRef<boolean>(false);
  const tutorialBaselineRef = useRef<{ forged: number; defenders: number; spikes: number }>({
    forged: 0,
    defenders: 0,
    spikes: 0,
  });
  const toastTimerRef = useRef<number>(0);
  const bannerTimerRef = useRef<number>(0);
  const lockFlashTimerRef = useRef<number>(0);
  const bannerIdRef = useRef<number>(1);
  const [victoryFadeOut, setVictoryFadeOut] = useState(false);
  const [victoryCutsceneFadeIn, setVictoryCutsceneFadeIn] = useState(false);
  useEffect(() => {
    if (!skipEmptyCutscene) return;
    setVictoryCutsceneFadeIn(false);
    dispatch({ type: 'CUTSCENE_DONE' });
  }, [skipEmptyCutscene]);
  const victoryFinishingRef = useRef(false);
  const victoryFadeTimerRef = useRef<number | null>(null);
  const prevWaveRef = useRef<number>(0);
  // S-232: the newest snapshot the running battle sent. The wave banner ignores any snapshot that is not this one,
  // so numbers left over from the last attempt never trigger a banner on a restart.
  const engineSnapRef = useRef<BattleSnapshot | null>(null);
  const pendingKillCapTipRef = useRef<number | null>(null); // the wave the cap filled in, while the tutorial runs
  const [activeOrder, setActiveOrder] = useState<{
    order: BattleOrder;
    beforeWave: number;
  } | null>(null);
  // S-433: the Forge has a try under way. A Battle Order or scout report waits for it.
  const [forgeWordBusy, setForgeWordBusy] = useState(false);
  const battleOrderRunRef = useRef<BattleOrderRun>(newBattleOrderRun());
  // S-250: the scout report card (some gaps between waves, World 5 on).
  const [activeScout, setActiveScout] = useState<{ report: ScoutReport; beforeWave: number } | null>(null);
  const scoutRunRef = useRef<ScoutRun>(newScoutRun());
  const [sealOpen, setSealOpen] = useState(false);
  const sealPaidRef = useRef<boolean>(false);
  const sealWasPausedRef = useRef<boolean>(false);
  const progressRef = useRef<StoredProgress>(progress);
  progressRef.current = progress;

  // S-213: skin shop back pay and rare feats from saved wins, once when the game loads (src/lib/shop.ts).
  useEffect(() => {
    startShopOnLoad(progressRef.current.levelDifficultyStars);
  }, []);

  // S-217: the teacher report sender: sends waiting records now, when the device comes back online, and on retries.
  useEffect(() => {
    startReportSender();
    startMicCheck(); // S-600
    startDialogFocus(); // S-606
  }, []);
  const difficultyDialsRef = useRef<DifficultyDials>(difficultyDials);
  difficultyDialsRef.current = difficultyDials;
  const teacherModeRef = useRef<boolean>(teacherMode);
  teacherModeRef.current = teacherMode;
  const teacherTryAnyRef = useRef<boolean>(teacherTryAny);
  teacherTryAnyRef.current = teacherTryAny;
  const teacherTriedEquippedRef = useRef<Partial<Record<DefenderType, SkinId | null>>>(
    teacherTriedEquipped
  );
  teacherTriedEquippedRef.current = teacherTriedEquipped;

  const settings = progress.settings;
  // S-600: no mic when Tap only mode is on, or when the teacher's Sheet has not said yes for this student's code.
  const micOk = useSyncExternalStore(onMicChange, micAllowed);
  const noMic = settings.tapOnlyMode === true || !micOk;
  const playSettings = useMemo(() => ({ ...settings, tapOnlyMode: noMic }), [settings, noMic]); // for the Forge only; never saved
  const languageQuestionOpen =
    state.scene === 'title' && shouldAskLanguage(progress.settings);
  const runnerCodeCardOpen =
    state.scene === 'title' &&
    !languageQuestionOpen &&
    !runnerCodeAnswered &&
    !codeQuestionAnswered();

  // S-600: ask the teacher's Sheet about the mic when the title screen shows and after the code card closes.
  useEffect(() => {
    if (state.scene === 'title' && !runnerCodeCardOpen) void checkMic();
  }, [state.scene, runnerCodeCardOpen]);

  // S-220: Check whether a Rift Scan is due whenever the title screen shows
  // (after the Spanish question, runner code card, a battle, or Settings closing).
  useEffect(() => {
    if (
      state.scene === 'title' &&
      !languageQuestionOpen &&
      !runnerCodeCardOpen &&
      !state.settingsOpen
    ) {
      const due = scanDue(progress.levelDifficultyStars, progress.wins + (progress.losses || 0));
      setActiveScanReason(due);
    } else if (state.scene !== 'title') {
      setActiveScanReason(null);
    }
  }, [
    state.scene,
    languageQuestionOpen,
    runnerCodeCardOpen,
    state.settingsOpen,
    progress.levelDifficultyStars,
    progress.wins,
    progress.losses,
  ]);

  const handleSealRift = useCallback(() => {
    if (victoryFinishingRef.current) return;
    const engine = engineRef.current;
    if (!engine) return;
    victoryFinishingRef.current = true;
    setVictoryFadeOut(false);
    setVictoryCutsceneFadeIn(false);
    engine.acceptVictoryAndFinish();
  }, []);

  const handleTurnOffTeacherAndBuilderMode = useCallback(() => {
    setTeacherMode(false);
    setBuilderMode(false);
    setBalanceLabOpen(false);
    setTeacherTryAny(false);
    setTeacherTriedEquipped({});
  }, []);

  useEffect(() => {
    engineRef.current?.setDifficultyDials(difficultyDials);
  }, [difficultyDials]);

  useEffect(() => {
    speech.setSpanishL1Mode(Boolean(settings.spanishL1Voice));
  }, [settings.spanishL1Voice]);

  const openEllModal = useCallback(() => {
    if (state.scene === 'battle') {
      engineRef.current?.setExternalHold(true);
    }
    setEllOpen(true);
  }, [state.scene]);

  const closeEllModal = useCallback(() => {
    setEllOpen(false);
    if (
      state.scene === 'battle' &&
      !state.settingsOpen &&
      !loadoutOpen &&
      !intelOpen &&
      !balanceLabOpen &&
      !killCapTipOpen
    ) {
      engineRef.current?.setExternalHold(false);
    }
  }, [state.scene, state.settingsOpen, loadoutOpen, intelOpen, balanceLabOpen, killCapTipOpen]);

  const openBalanceLab = useCallback(() => {
    if (!builderMode) return;
    if (state.scene === 'battle') {
      engineRef.current?.setExternalHold(true);
    }
    setBalanceLabOpen(true);
  }, [builderMode, state.scene]);

  const closeBalanceLab = useCallback(() => {
    setBalanceLabOpen(false);
    if (
      state.scene === 'battle' &&
      !state.settingsOpen &&
      !ellOpen &&
      !loadoutOpen &&
      !intelOpen &&
      !killCapTipOpen
    ) {
      engineRef.current?.setExternalHold(false);
    }
  }, [state.scene, state.settingsOpen, ellOpen, loadoutOpen, intelOpen, killCapTipOpen]);

  const openLoadoutModal = useCallback(() => {
    sound.sfx('tap');
    if (state.scene === 'battle') {
      engineRef.current?.setExternalHold(true);
    }
    setLoadoutOpen(true);
  }, [state.scene]);

  const closeLoadoutModal = useCallback(() => {
    setLoadoutOpen(false);
    if (
      state.scene === 'battle' &&
      !state.settingsOpen &&
      !ellOpen &&
      !intelOpen &&
      !balanceLabOpen &&
      !killCapTipOpen
    ) {
      engineRef.current?.setExternalHold(false);
    }
  }, [state.scene, state.settingsOpen, ellOpen, intelOpen, balanceLabOpen, killCapTipOpen]);

  const openIntelModal = useCallback(() => {
    sound.sfx('tap');
    if (state.scene === 'battle') {
      engineRef.current?.setExternalHold(true);
    }
    setIntelOpen(true);
  }, [state.scene]);

  const closeIntelModal = useCallback(() => {
    sound.stopSpeaking();
    setIntelOpen(false);
    if (
      state.scene === 'battle' &&
      !state.settingsOpen &&
      !ellOpen &&
      !loadoutOpen &&
      !balanceLabOpen &&
      !killCapTipOpen
    ) {
      engineRef.current?.setExternalHold(false);
    }
  }, [state.scene, state.settingsOpen, ellOpen, loadoutOpen, balanceLabOpen, killCapTipOpen]);

  const handleDismissKillCapTip = useCallback(() => {
    sound.stopSpeaking();
    sound.sfx('tap');
    setKillCapTipOpen(false);
    pendingKillCapTipRef.current = null;
    setProgress((prev) => {
      if (prev.seenKillCapTip) return prev;
      const updated: StoredProgress = { ...prev, seenKillCapTip: true };
      progressRef.current = updated;
      saveProgress(updated);
      return updated;
    });
    if (
      state.scene === 'battle' &&
      !state.settingsOpen &&
      !ellOpen &&
      !loadoutOpen &&
      !intelOpen &&
      !balanceLabOpen
    ) {
      engineRef.current?.setExternalHold(false);
    }
  }, [state.scene, state.settingsOpen, ellOpen, loadoutOpen, intelOpen, balanceLabOpen]);

  useEffect(() => {
    if (state.scene !== 'battle' && intelOpen) {
      sound.stopSpeaking();
      setIntelOpen(false);
    }
    if (state.scene !== 'battle') {
      if (killCapTipOpen) {
        sound.stopSpeaking();
        setKillCapTipOpen(false);
      }
      pendingKillCapTipRef.current = null;
      setKillCapTipDue(false);
    }
  }, [state.scene, intelOpen, killCapTipOpen]);

  useEffect(() => {
    pendingKillCapTipRef.current = null;
    setKillCapTipDue(false);
    setKillCapTipOpen(false);
  }, [state.battleKey]);

  // One-time Kill Crystal Cap tip: due the first time the wave kill cap fills
  // (deferred to the start of the next wave if the Level 1 spotlight tutorial is active).
  useEffect(() => {
    if (state.scene !== 'battle') return;
    if (progress.seenKillCapTip || killCapTipOpen || killCapTipDue) return;
    if (snap.phase === 'victory' || snap.phase === 'done' || snap.phase === 'milestone') return;

    const cap = Math.max(0, Math.round(snap.waveKillCap));
    const earned = Math.max(0, Math.round(snap.waveKillCrystals));

    if (pendingKillCapTipRef.current !== null) {
      if (tutorialIdx === null && snap.wave > pendingKillCapTipRef.current) {
        pendingKillCapTipRef.current = null;
        setKillCapTipDue(true);
      }
      return;
    }

    if (cap > 0 && earned >= cap) {
      if (tutorialIdx !== null) {
        pendingKillCapTipRef.current = snap.wave;
        return;
      }
      setKillCapTipDue(true);
    }
  }, [
    state.scene,
    progress.seenKillCapTip,
    killCapTipOpen,
    killCapTipDue,
    snap.phase,
    snap.wave,
    snap.waveKillCap,
    snap.waveKillCrystals,
    tutorialIdx,
  ]);

  // S-540: the tip takes its turn. It opens (and holds the battle) only when no voice has spoken for 0.4 seconds, the mic
  // is closed, no card or window is open and nothing else holds the battle. It never opens on a word in the middle of a try:
  // like a battle order it waits for that word to be forged, at most 12 seconds, and then has 2.5 seconds to take its turn.
  const forgeWordBusyRef = useRef(false);
  const forgeWordDoneAtRef = useRef(0);
  useEffect(() => {
    forgeWordBusyRef.current = forgeWordBusy;
    if (!forgeWordBusy) forgeWordDoneAtRef.current = performance.now();
  }, [forgeWordBusy]);
  const killCapTipBlocked =
    state.scene !== 'battle' ||
    state.settingsOpen ||
    ellOpen ||
    loadoutOpen ||
    intelOpen ||
    balanceLabOpen ||
    sealOpen ||
    Boolean(activeOrder) ||
    Boolean(activeScout) ||
    tutorialIdx !== null ||
    snap.paused ||
    snap.phase === 'victory' ||
    snap.phase === 'done' ||
    snap.phase === 'milestone';
  useEffect(() => {
    if (!killCapTipDue || killCapTipBlocked) return;
    let quiet = 0;
    const timer = window.setInterval(() => {
      const midWord = forgeWordBusyRef.current && performance.now() - forgeWordDoneAtRef.current > 2500;
      quiet = midWord || sound.isSpeaking() || sound.isMicOpen() || engineRef.current?.isHeld() ? 0 : quiet + 1;
      if (quiet < 4) return; // the gap after a forged word is 0.7 seconds
      window.clearInterval(timer);
      setKillCapTipDue(false);
      setKillCapTipOpen(true);
      engineRef.current?.setExternalHold(true);
      sound.sfx('select');
      void sound.speakLine('tip.killCap.v1', KILL_CAP_TIP);
    }, 100);
    return () => window.clearInterval(timer);
  }, [killCapTipDue, killCapTipBlocked]);

  // Track most-recently-used defenders so the bottom bar always shows the 6 most recent weapons
  // and Loadout holds all the others ready for one-tap selection.
  useEffect(() => {
    const unlocked = activeLevel.defenders;
    setRecentDefenders((prev) => {
      const validPrev = prev.filter((id) => unlocked.includes(id));
      const newlyUnlocked = [...unlocked].reverse().filter((id) => !validPrev.includes(id));
      return [...newlyUnlocked, ...validPrev];
    });
  }, [activeLevel]);

  const handleSelectQuickPick = useCallback(
    (id: DefenderType) => {
      const selecting = snap.buildSel !== id;
      engineRef.current?.selectBuild(id);
      if (selecting) {
        setRecentDefenders((prev) => [id, ...prev.filter((d) => d !== id)]);
      }
    },
    [snap.buildSel]
  );

  const handleSelectFromLoadout = useCallback(
    (id: DefenderType) => {
      setRecentDefenders((prev) => [id, ...prev.filter((d) => d !== id)]);
      setLoadoutOpen(false);
      if (
        state.scene === 'battle' &&
        !state.settingsOpen &&
        !ellOpen &&
        !intelOpen &&
        !balanceLabOpen &&
        !killCapTipOpen
      ) {
        engineRef.current?.setExternalHold(false);
      }
      if (snap.buildSel !== id) {
        engineRef.current?.selectBuild(id);
      } else {
        sound.sfx('tap');
      }
    },
    [balanceLabOpen, ellOpen, intelOpen, killCapTipOpen, snap.buildSel, state.scene, state.settingsOpen]
  );

  const quickPickIds =
    activeLevel.defenders.length > 6
      ? recentDefenders.filter((id) => activeLevel.defenders.includes(id)).slice(0, 6)
      : activeLevel.defenders;

  // S-148: 'full' closes the Forge (mic and tap); 'noPay' keeps it open with words paying 0.
  const forgeCrystal: ForgeCrystalState =
    state.scene === 'battle'
      ? forgeCrystalState(snap.crystals, () => engineRef.current?.hasAnythingToBuy() ?? true)
      : 'open';
  forgeCrystalStateRef.current = forgeCrystal;

  const visibleDefenders =
    activeLevel.defenders.length > 6 && quickPickIds.length > 0
      ? activeLevel.defenders.filter((id) => quickPickIds.includes(id))
      : activeLevel.defenders;

  const otherDefenders =
    activeLevel.defenders.length > 6
      ? activeLevel.defenders.filter((id) => !visibleDefenders.includes(id))
      : [];

  // S-195: the lock rule depends on the difficulty (src/lib/lockRule.ts).
  const lockRule = lockRuleFor(activeLevel, settings.difficulty);
  const locks = getPatternLocks(
    progress,
    activeLevel.vowels,
    lockRule.window,
    lockRule.need,
    activeLevel.id
  );

  const triggerWaveBanner = useCallback(
    (title: string, subtitle: string, accent: 'cyan' | 'magenta' | 'amber') => {
      clearTimeout(bannerTimerRef.current);
      bannerIdRef.current += 1;
      setWaveBanner({ id: bannerIdRef.current, title, subtitle, accent });
      bannerTimerRef.current = window.setTimeout(() => {
        setWaveBanner(null);
      }, 3000);
    },
    []
  );

  const lastMusicVolRef = useRef<number>(settings.musicVol > 0 ? settings.musicVol : 5);
  useEffect(() => {
    if (settings.musicVol > 0) {
      lastMusicVolRef.current = settings.musicVol;
    }
  }, [settings.musicVol]);

  const handleToggleMusicMute = useCallback(() => {
    sound.sfx('tap');
    const cur = progressRef.current.settings;
    const nextVol = cur.musicVol > 0 ? 0 : Math.max(1, lastMusicVolRef.current || 5);
    const updated = { ...cur, musicVol: nextVol };
    const nextProg: StoredProgress = { ...progressRef.current, settings: updated };
    progressRef.current = nextProg;
    setProgress(nextProg);
    saveProgress(nextProg);
  }, []);

  // Sync fonts, reduced motion, and volumes
  useEffect(() => {
    document.documentElement.style.setProperty(
      '--reading-font',
      settings.font === 'dyslexic'
        ? "'OpenDyslexic', 'Lexend', sans-serif"
        : "'Lexend', system-ui, sans-serif"
    );
    document.body.classList.toggle('reduced-motion', settings.reducedMotion);
    sound.setVolumes({
      voice: settings.voiceVol,
      music: settings.musicVol,
      effects: settings.effectsVol,
    });
    sound.setWardenVoice(settings.wardenVoice);
    if (engineRef.current) {
      engineRef.current.setFocusMode(settings.focusMode);
      engineRef.current.setReducedMotion(settings.reducedMotion);
      engineRef.current.setDifficulty(settings.difficulty || 'normal');
    }
  }, [settings]);

  useEffect(() => {
    if (state.scene === 'title') {
      sound.setMusic('calm');
    }
  }, [state.scene]);

  // Preload cutout sprites, audio manifests, and Azure voice verification once on startup
  useEffect(() => {
    sound.init();
    speech.setTapOnly(noMic);
    speech.setChromeBackup(settings.chromeBackup === true);
    if (noMic) {
      setAzureStatus('off');
    } else {
      void speech.wakeAzure(() => setAzureStatus(speech.azureOnline ? 'azure' : speech.engine())); // S-601
    }
    loadGameSprites()
      .then((bank) => {
        const thumbs: Partial<Record<DefenderType, string>> = {};
        for (const id of ALL_DEFENDER_ORDER) {
          if (bank.sprites[id]) {
            thumbs[id] = bank.sprites[id].dataUrl;
          }
        }
        setDefenderThumbs(thumbs);
      })
      .catch(() => {
        // Fallback thumbnails handled cleanly
      });
  }, []);

  // Tap only mode (Stage 1) turned on or off by the teacher while the game is open. No reload needed.
  // S-339: follow the Chrome backup switch as soon as a teacher changes it
  useEffect(() => {
    speech.setChromeBackup(settings.chromeBackup === true);
  }, [settings.chromeBackup]);

  const lastTapOnlyRef = useRef(noMic);
  useEffect(() => {
    const nowOn = noMic; // S-600
    if (nowOn === lastTapOnlyRef.current) return; // first run, or nothing changed: the startup effect owns it
    lastTapOnlyRef.current = nowOn;
    if (nowOn) {
      speech.setTapOnly(true);
      setAzureStatus('off');
    } else {
      speech.setTapOnly(false);
      setAzureStatus('checking');
      void speech.wakeAzure(() => setAzureStatus(speech.azureOnline ? 'azure' : speech.engine())); // S-601
    }
  }, [noMic]);

  const showToast = useCallback((msg: string, speakId?: string) => {
    setToast(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 4800);
    if (speakId) {
      sound.speakUI(speakId, msg);
    }
  }, []);

  // Mount / unmount the Painted 2.5D BattleEngine when entering/leaving battle scene
  useEffect(() => {
    if (state.scene !== 'battle' || !canvasMountRef.current) return;

    const lv = getLevelConfigById(state.activeLevelId);
    // S-172: a battle starts on the chosen difficulty, or on Hard where this level's Expert is still locked.
    const chosenDiff: DifficultyId = settings.difficulty || 'normal';
    const battleDiff: DifficultyId = lv.isPlacement
      ? chosenDiff
      : difficultyForLevel(chosenDiff, progressRef.current.levelDifficultyStars, lv.id, teacherMode);
    battleDiffRef.current = battleDiff;
    if (battleDiff !== chosenDiff) {
      setProgress((prev) => {
        const updated: StoredProgress = { ...prev, settings: { ...prev.settings, difficulty: battleDiff } };
        saveProgress(updated);
        return updated;
      });
    }
    forgeStatsRef.current = { ...EMPTY_FORGE_STATS, practice: [] };
    battleOrderRunRef.current = newBattleOrderRun();
    setActiveOrder(null);
    scoutRunRef.current = newScoutRun();
    setActiveScout(null);
    sealPaidRef.current = false;
    setSealOpen(false);
    setSnap(makeInitialSnapshot(lv, battleDiff, difficultyDialsRef.current));
    setForgedCount(0);
    setShowHalfSpeedTip(false);

    const shouldRunTutorial =
      lv.id === 'w1-l1' &&
      (replayTutorialRequestedRef.current || !progressRef.current.tutorialDone);
    replayTutorialRequestedRef.current = false;
    tutorialBaselineRef.current = { forged: 0, defenders: 0, spikes: 0 };
    setTutorialIdx(shouldRunTutorial ? 0 : null);
    if (victoryFadeTimerRef.current !== null) {
      window.clearTimeout(victoryFadeTimerRef.current);
      victoryFadeTimerRef.current = null;
    }
    victoryFinishingRef.current = false;
    setVictoryFadeOut(false);
    setVictoryCutsceneFadeIn(false);

    prevWaveRef.current = 0;
    engineSnapRef.current = null; // S-232
    setToast('');
    if (battleDiff !== chosenDiff) showToast(DIFFICULTY_TEXT.startedOnHard);
    sound.setMusic('calm');

    if (lv.isPlacement) {
      cancelBattleLog(); // S-217: Basic Training makes no level record
      const initRun = createInitialPlacementRun();
      placementRunRef.current = initRun;
      setPlacementRun(initRun);
      setLastPlacementReport(null);
    } else {
      startBattleLog(lv.id, battleDiff); // S-217: the teacher report log for this battle
      placementRunRef.current = null;
      setPlacementRun(null);
      const resetProgress = clearPatternLocks(progressRef.current, undefined, lv.id);
      progressRef.current = resetProgress;
      setProgress(resetProgress);
    }

    // Fly-in level start announcement (skipped while spotlight tutorial opens cleanly on Step 1)
    if (!shouldRunTutorial) {
      triggerWaveBanner(
        lv.isPlacement ? 'RUNNER BASIC TRAINING' : `LEVEL ${lv.num}: ${lv.name.toUpperCase()}`,
        lv.isPlacement ? 'Clear skill tiers to open your starting level' : lv.wordsSummary,
        'cyan'
      );
    }

    // S-215: load equipped tower skins once when the battle starts (never changes mid-battle).
    const battleSkinUrls: Partial<Record<DefenderType, string>> = {};
    {
      const baseShop = loadShop();
      const tryAnyActive = teacherModeRef.current && teacherTryAnyRef.current;
      const battleShop = (() => {
        if (!tryAnyActive) return baseShop;
        const entries = Object.entries(teacherTriedEquippedRef.current) as Array<
          [DefenderType, SkinId | null | undefined]
        >;
        if (entries.length === 0) return baseShop;
        const equipped = { ...baseShop.equipped };
        for (const [tower, id] of entries) {
          if (id === null) delete equipped[tower];
          else if (id) equipped[tower] = id;
        }
        return { ...baseShop, equipped };
      })();
      const shopOn = progressRef.current.settings.skinShop !== false;
      for (const towerType of Object.keys(DEFENDERS) as DefenderType[]) {
        const pic = towerSkinPicture(battleShop, towerType, {
          shopOn,
          teacherTryAny: tryAnyActive,
        });
        if (pic) battleSkinUrls[towerType] = pic;
      }
    }

    const engine = new BattleEngine(canvasMountRef.current, lv, {
      onSnapshot: (nextSnap) => {
        engineSnapRef.current = nextSnap; // S-232
        setSnap(nextSnap);
      },
      onToast: (msg, speakId) => showToast(msg, speakId),
      onBattleEnd: (res) => {
        const curProg = progressRef.current;
        // S-172: the win counts for the lowest difficulty used in this battle.
        const countedDifficulty: DifficultyId = battleDiffRef.current || curProg.settings.difficulty || 'normal';
        const previewLosses = (curProg.losses || 0) + (res.win ? 0 : 1);
        const triggerTip =
          !lv.isPlacement &&
          !res.win &&
          previewLosses >= 2 &&
          !curProg.seenHalfSpeedTip &&
          !curProg.settings.focusMode;
        setShowHalfSpeedTip(triggerTip);

        const finalPlacementReport =
          lv.isPlacement && placementRunRef.current
            ? buildPlacementReport(placementRunRef.current)
            : null;
        if (finalPlacementReport) {
          setLastPlacementReport(finalPlacementReport);
        }

        const levelCombatStats = res.combatStats || {
          killsByWeapon: {},
          supportByWeapon: {},
          leakedByCreature: {},
        };
        const nextAllTimeWeaponTotals = mergeWeaponCounts(curProg.weaponTotals, levelCombatStats);

        setProgress((prev) => {
          const prevLevelStars = prev.levelStars?.[lv.id] ?? 0;
          const prevLevelWins = prev.levelWins?.[lv.id] ?? 0;
          const prevLevelDiffStars = prev.levelDifficultyStars || {};
          const battleDifficulty = countedDifficulty;
          const nextLevelDifficultyStars =
            res.win && !lv.isPlacement
              ? {
                  ...prevLevelDiffStars,
                  [lv.id]: {
                    ...(prevLevelDiffStars[lv.id] || {}),
                    [battleDifficulty]: Math.max(
                      prevLevelDiffStars[lv.id]?.[battleDifficulty] ?? 0,
                      Math.max(1, Math.min(3, Math.round(res.stars || 1)))
                    ),
                  },
                }
              : prevLevelDiffStars;
          const nextLosses = (prev.losses || 0) + (res.win ? 0 : 1);
          const updated: StoredProgress = {
            ...prev,
            bestStars: lv.isPlacement ? prev.bestStars : Math.max(prev.bestStars, res.stars),
            wins: prev.wins + (res.win && !lv.isPlacement ? 1 : 0),
            losses: lv.isPlacement ? prev.losses || 0 : nextLosses,
            seenHalfSpeedTip: prev.seenHalfSpeedTip || triggerTip,
            placement: finalPlacementReport ?? prev.placement ?? null,
            levelStars: lv.isPlacement
              ? prev.levelStars
              : {
                  ...prev.levelStars,
                  [lv.id]: Math.max(prevLevelStars, res.stars),
                },
            levelWins: lv.isPlacement
              ? prev.levelWins
              : {
                  ...prev.levelWins,
                  [lv.id]: prevLevelWins + (res.win ? 1 : 0),
                },
            levelDifficultyStars: nextLevelDifficultyStars,
            weaponTotals: mergeWeaponCounts(prev.weaponTotals, levelCombatStats),
            battles: [
              ...prev.battles,
              {
                ts: Date.now(),
                levelId: lv.id,
                win: res.win,
                stars: res.stars,
                words: forgeStatsRef.current.forged,
                firstTry: forgeStatsRef.current.firstTry,
                waves: res.waves,
                anchor: res.anchor,
                accommodations: buildAccommodationSnapshot(
                  prev.settings,
                  {
                    slowBlendUsed: forgeStatsRef.current.slowBlendUsed,
                    meaningTapped: forgeStatsRef.current.meaningTapped,
                    voiceFitMatches: forgeStatsRef.current.voiceFitMatches,
                    spanishFitMatches: forgeStatsRef.current.spanishFitMatches,
                    tapChecks: forgeStatsRef.current.tapChecks,
                    tapCheckRight: forgeStatsRef.current.tapCheckRight,
                    helpUsed: forgeStatsRef.current.help,
                  }
                ),
                combat: levelCombatStats,
              },
            ].slice(-20),
          };
          saveProgress(updated);
          return updated;
        });

        console.log(
          '[Rift Runners] End-of-level combat counts:',
          formatCombatTrackingDebugPayload({
            levelId: lv.id,
            levelName: lv.name,
            win: res.win,
            levelStats: levelCombatStats,
            allTimeTotals: nextAllTimeWeaponTotals,
          })
        );

        // S-213: skin shop cogs and words read, once per battle end, outside setProgress (src/lib/shop.ts).
        {
          const prevWins = curProg.levelDifficultyStars || {};
          const winsAfter =
            res.win && !lv.isPlacement
              ? {
                  ...prevWins,
                  [lv.id]: {
                    ...(prevWins[lv.id] || {}),
                    [countedDifficulty]: Math.max(1, prevWins[lv.id]?.[countedDifficulty] ?? 0),
                  },
                }
              : prevWins;
          finishBattleShop(
            {
              levelId: lv.id,
              difficulty: countedDifficulty,
              win: res.win,
              words: forgeStatsRef.current.forged,
              firstTry: forgeStatsRef.current.firstTry,
            },
            winsAfter
          );
        }

        // S-217: the teacher report record for this level (src/lib/teacherReport.ts). Kept and sent only
        // when this device has a student code.
        if (!lv.isPlacement) {
          finishBattleLog({
            difficulty: countedDifficulty,
            win: res.win,
            stars: res.stars,
            waves: res.waves,
            anchor: res.anchor,
            words: forgeStatsRef.current.forged,
            firstTry: forgeStatsRef.current.firstTry,
            runes: forgeStatsRef.current.runes,
            runeFirst: forgeStatsRef.current.runeFirst,
            supports: buildAccommodationSnapshot(
              curProg.settings,
            ),
            use: {
              slowBlendUsed: forgeStatsRef.current.slowBlendUsed,
              meaningTapped: forgeStatsRef.current.meaningTapped,
              voiceFitMatches: forgeStatsRef.current.voiceFitMatches,
              spanishFitMatches: forgeStatsRef.current.spanishFitMatches,
              tapChecks: forgeStatsRef.current.tapChecks,
              tapCheckRight: forgeStatsRef.current.tapCheckRight,
            },
            leaked: levelCombatStats.leakedByCreature, // S-574
            towers: res.towerCounts,
          });
        }

        sound.stopSpeaking();
        speech.stop();

        const skipReport = curProg.settings.showLevelReport === false;
        if (skipReport && res.win) {
          const calm =
            curProg.settings.reducedMotion ||
            curProg.settings.focusMode ||
            (typeof window !== 'undefined' &&
              Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
          setVictoryCutsceneFadeIn(!calm);
        }

        dispatch({
          type: 'BATTLE_FINISHED',
          result: res,
          forgeStats: { ...forgeStatsRef.current, practice: [...forgeStatsRef.current.practice] },
          skipReport,
        });
      },
    }, battleDiff, difficultyDialsRef.current, battleSkinUrls);
    engine.setFocusMode(settings.focusMode);
    engine.setReducedMotion(settings.reducedMotion);
    engine.setDifficulty(battleDiff);
    engine.setDifficultyDials(difficultyDialsRef.current);
    if (settings.focusMode) {
      engine.setSpeed(0.5, true);
    }
    if (lv.isPlacement) {
      engine.setLocksReady(false);
    } else {
      const startRule = lockRuleFor(lv, battleDiff);
      const initialLocks = getPatternLocks(
        progressRef.current,
        lv.vowels,
        startRule.window,
        startRule.need,
        lv.id
      );
      engine.setLocksReady(initialLocks.every((l) => l.done));
    }
    engine.setTutorialFreeze(shouldRunTutorial);
    engineRef.current = engine;

    return () => {
      if (victoryFadeTimerRef.current !== null) {
        window.clearTimeout(victoryFadeTimerRef.current);
        victoryFadeTimerRef.current = null;
      }
      victoryFinishingRef.current = false;
      setVictoryFadeOut(false);
      engine.dispose();
      engineRef.current = null;
      battleDiffRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.scene, state.battleKey, state.activeLevelId]);

  // Trigger dramatic fly-in & dissolve Wave Announcement whenever a wave launches
  useEffect(() => {
    if (state.scene !== 'battle') return;
    // S-232: skip the leftover snapshot from the last attempt (it is not the new battle's snapshot).
    if (snap !== engineSnapRef.current) return;
    if (snap.wave > prevWaveRef.current) {
      prevWaveRef.current = snap.wave;
      if (snap.bonusActive) {
        triggerWaveBanner(
          `BONUS WAVE ${snap.bonusWave} OF ${snap.bonusTotal}`,
          'Bonus Surge! Test your strongest defenders.',
          'cyan'
        );
      } else if (snap.finalWave) {
        triggerWaveBanner('FINAL WAVE', `Hold the line to seal ${activeLevel.name}!`, 'amber');
      } else {
        triggerWaveBanner(
          `WAVE ${snap.wave}`,
          snap.wave === 1 ? `${activeLevel.enemiesSummary} incoming!` : 'Hold the Anchor!',
          'magenta'
        );
      }
    }
  }, [
    snap,
    snap.wave,
    snap.finalWave,
    snap.bonusActive,
    snap.bonusWave,
    snap.bonusTotal,
    state.scene,
    activeLevel.name,
    activeLevel.enemiesSummary,
    triggerWaveBanner,
  ]);

  // S-146: open a Battle Order between waves on levels with an order bank (crystals only, never pauses battle)
  useEffect(() => {
    if (state.scene !== 'battle' || snap.phase === 'done' || snap.phase === 'victory') {
      if (activeOrder) setActiveOrder(null);
      if (activeScout) setActiveScout(null);
      if (sealOpen) setSealOpen(false);
      return;
    }
    if (activeOrder || activeScout) return;
    if (forgeWordBusy) return; // S-433: wait for the word in the Forge to finish
    const next = nextGapCard(activeLevel, snap, battleOrderRunRef.current, scoutRunRef.current);
    if (next?.kind === 'order') {
      setActiveOrder({ order: next.order, beforeWave: next.beforeWave });
    } else if (next?.kind === 'scout') {
      setActiveScout({ report: next.report, beforeWave: next.beforeWave });
    }
  }, [
    state.scene,
    activeLevel,
    snap.phase,
    snap.wave,
    snap.difficulty,
    snap.bonusActive,
    activeOrder,
    activeScout,
    forgeWordBusy,
    sealOpen,
  ]);

  const completeTutorial = useCallback(() => {
    setTutorialIdx(null);
    engineRef.current?.setTutorialFreeze(false);
    if (!progressRef.current.tutorialDone) {
      const updated: StoredProgress = {
        ...progressRef.current,
        tutorialDone: true,
      };
      progressRef.current = updated;
      saveProgress(updated);
      setProgress(updated);
    }
  }, []);

  const advanceTutorialTo = useCallback(
    (nextIdx: number) => {
      if (nextIdx >= TUTORIAL_STEPS.length) {
        completeTutorial();
        return;
      }
      tutorialBaselineRef.current = {
        forged: forgeStatsRef.current.forged,
        defenders: snap.defendersCount,
        spikes: snap.spikeCount,
      };
      setTutorialIdx(nextIdx);
    },
    [completeTutorial, snap.defendersCount, snap.spikeCount]
  );

  // Interactive Level 1 Spotlight Tutorial auto-advancement based on real player actions
  useEffect(() => {
    if (state.scene !== 'battle' || tutorialIdx === null) return;
    const step = TUTORIAL_STEPS[tutorialIdx];
    if (!step) {
      completeTutorial();
      return;
    }

    if (step.advance === 'wordForged' && forgedCount > tutorialBaselineRef.current.forged) {
      advanceTutorialTo(tutorialIdx + 1);
    } else if (step.advance === 'archerSelected' && snap.buildSel === 'archer') {
      advanceTutorialTo(tutorialIdx + 1);
    } else if (step.advance === 'defenderPlaced') {
      if (snap.defendersCount > tutorialBaselineRef.current.defenders) {
        advanceTutorialTo(tutorialIdx + 1);
      } else if (snap.buildSel !== 'archer') {
        const archerStepIdx = TUTORIAL_STEPS.findIndex((s) => s.advance === 'archerSelected');
        if (archerStepIdx >= 0) {
          advanceTutorialTo(archerStepIdx);
        }
      }
    } else if (
      step.advance === 'spikePlacedOrNext' &&
      snap.spikeCount > tutorialBaselineRef.current.spikes
    ) {
      advanceTutorialTo(tutorialIdx + 1);
    } else if (step.advance === 'waveSent' && snap.wave >= 1) {
      completeTutorial();
    }
  }, [
    state.scene,
    tutorialIdx,
    forgedCount,
    snap.buildSel,
    snap.defendersCount,
    snap.spikeCount,
    snap.wave,
    advanceTutorialTo,
    completeTutorial,
  ]);

  const activeSeal = getRiftSeal(activeLevel);

  const handleOpenSeal = useCallback(() => {
    if (!activeSeal) return;
    sound.sfx('select');
    sound.stopSpeaking();
    sealWasPausedRef.current = snap.paused;
    engineRef.current?.setPaused(true);
    setSealOpen(true);
  }, [activeSeal, snap.paused]);

  const handleCloseSealBack = useCallback(() => {
    setSealOpen(false);
    engineRef.current?.setPaused(sealWasPausedRef.current);
  }, []);

  const handleContinueSeal = useCallback(() => {
    engineRef.current?.completeRiftSeal();
    setSealOpen(false);
    engineRef.current?.setPaused(sealWasPausedRef.current);
  }, []);

  // S-606: Escape closes Settings on the title screen too, but not from under a window that is open on top of it.
  useEffect(() => {
    if (state.scene === 'battle' || !state.settingsOpen) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && !document.getElementById('quick-voice-check-title')) dispatch({ type: 'SET_SETTINGS_OPEN', open: false });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state.scene, state.settingsOpen]);

  // Global keyboard shortcuts during battle (Escape, P, S)
  useEffect(() => {
    if (state.scene !== 'battle') return;
    const onKey = (ev: KeyboardEvent) => {
      if (state.settingsOpen) {
        if (ev.key === 'Escape' && !document.getElementById('quick-voice-check-title')) dispatch({ type: 'SET_SETTINGS_OPEN', open: false });
        return;
      }
      if (sealOpen) {
        if (ev.key === 'Escape') handleCloseSealBack();
        return;
      }
      if (loadoutOpen) {
        if (ev.key === 'Escape') closeLoadoutModal();
        return;
      }
      if (intelOpen) {
        if (ev.key === 'Escape') closeIntelModal();
        return;
      }
      if (tutorialIdx !== null) return;
      // S-350: no battle shortcut with Ctrl, Alt or the search key held (Ctrl+S is the browser's), or behind a card.
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (ellOpen || killCapTipOpen || activeOrder || activeScout) return;
      if (ev.key === 'Escape') {
        if (snap.buildSel || snap.selectedDef) {
          engineRef.current?.clearSelection();
        } else {
          engineRef.current?.setPaused(!snap.paused);
        }
      } else if (ev.key === 'p' || ev.key === 'P') {
        engineRef.current?.setPaused(!snap.paused);
      } else if (ev.key === 's' || ev.key === 'S') {
        engineRef.current?.callWave();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    state.scene,
    state.settingsOpen,
    sealOpen,
    handleCloseSealBack,
    loadoutOpen,
    closeLoadoutModal,
    intelOpen,
    closeIntelModal,
    tutorialIdx,
    ellOpen,
    killCapTipOpen,
    activeOrder,
    activeScout,
    snap.buildSel,
    snap.selectedDef,
    snap.paused,
  ]);

  const handleSettingsChange = (next: GameSettings) => {
    // S-172: in a battle, Settings can lower the difficulty but never raise it.
    const inBattle = battleDiffRef.current;
    if (inBattle) {
      const asked: DifficultyId = next.difficulty || 'normal';
      const kept = battleDifficultyChange(inBattle, asked);
      if (kept !== asked) showToast(DIFFICULTY_TEXT.battleOnlyDown);
      battleDiffRef.current = kept;
      next = { ...next, difficulty: kept };
    }
    setProgress((prev) => {
      const updated = { ...prev, settings: next };
      saveProgress(updated);
      return updated;
    });
  };

  const handleChangeDifficulty = useCallback((asked: DifficultyId) => {
    // S-172: in a battle the difficulty only goes down.
    const inBattle = battleDiffRef.current;
    const diff = inBattle ? battleDifficultyChange(inBattle, asked) : asked;
    if (inBattle) battleDiffRef.current = diff;
    setProgress((prev) => {
      const updated: StoredProgress = {
        ...prev,
        settings: { ...prev.settings, difficulty: diff },
      };
      saveProgress(updated);
      return updated;
    });
    engineRef.current?.setDifficulty(diff);
  }, []);

  // S-172: the battle button steps the difficulty down one (Expert, Hard, Normal, Easy) and stops at Easy.
  const handleCycleDifficulty = useCallback(() => {
    sound.sfx('tap');
    const cur: DifficultyId = battleDiffRef.current || settings.difficulty || 'normal';
    const nextDiff = stepDownDifficulty(cur);
    if (!nextDiff) {
      showToast(DIFFICULTY_TEXT.lowest);
      return;
    }
    handleChangeDifficulty(nextDiff);
    showToast(loweredToast(DIFFICULTIES[nextDiff].label, DIFFICULTIES[nextDiff].desc));
  }, [handleChangeDifficulty, settings.difficulty, showToast]);

  const handlePayCrystals = useCallback((amount: number) => {
    const pay = forgeWordPay(amount, forgeCrystalStateRef.current);
    if (pay > 0) engineRef.current?.grantCrystals(pay);
  }, []);

  const handlePaySealOnce = useCallback(
    (amount: number): boolean => {
      if (sealPaidRef.current) return false;
      sealPaidRef.current = true;
      handlePayCrystals(amount);
      return true;
    },
    [handlePayCrystals]
  );

  const handleRecordSealMissed = useCallback((missed: string[]) => {
    for (const w of missed) {
      if (!forgeStatsRef.current.practice.includes(w)) {
        forgeStatsRef.current.practice.push(w);
      }
    }
  }, []);

  // S-163: payScale = the level's reading pay scale (World 4 rule), so the flash shows what the engine pays.
  const flashLockBonus = useCallback((patterns: PatternKey[], payScale = 1) => {
    if (patterns.length === 0) return;
    window.clearTimeout(lockFlashTimerRef.current);
    setLockBonusFlash({
      patterns,
      amount: patterns.length * Math.round(FORGE_CONFIG.lockBonus * payScale),
    });
    lockFlashTimerRef.current = window.setTimeout(() => setLockBonusFlash(null), 2600);
  }, []);

  const persistPlacementSnapshot = useCallback((run: PlacementRunState): PlacementReport => {
    const report = buildPlacementReport(run);
    const updated: StoredProgress = {
      ...progressRef.current,
      placement: report,
    };
    progressRef.current = updated;
    saveProgress(updated);
    setProgress(updated);
    return report;
  }, []);

  const handleClearPlacement = useCallback(() => {
    sound.sfx('tap');
    const updated: StoredProgress = {
      ...progressRef.current,
      placement: null,
    };
    progressRef.current = updated;
    saveProgress(updated);
    setProgress(updated);
    setLastPlacementReport(null);
    showToast('Saved placement cleared.');
  }, [showToast]);

  const handleSelectStartingLevel = useCallback(
    (levelId: LevelId) => {
      const updated = applyTeacherStartingLevel(progressRef.current, levelId);
      progressRef.current = updated;
      setProgress(updated);
      const lv = LEVELS[levelId];
      if (lv) {
        showToast(`Levels open through ${lv.worldName}, Level ${lv.num}: ${lv.name}.`);
      }
    },
    [showToast]
  );

  const handleReplayTutorial = useCallback(() => {
    sound.stopSpeaking();
    speech.stop();
    replayTutorialRequestedRef.current = true;
    dispatch({ type: 'START_LEVEL_DIRECT', levelId: 'w1-l1' });
  }, []);

  const handleStartLevel = useCallback(
    (withOpeningCutscene: boolean) => {
      if (activeScanReason) return;
      const targetId = activeLevel.isPlacement ? 'w1-l1' : activeLevel.id;
      if (targetId === 'w1-l1' && !progressRef.current.introSeen) {
        dispatch({ type: 'PLAY_INTRO', levelId: 'w1-l1', returnTo: 'battle' });
        return;
      }
      if (withOpeningCutscene) {
        dispatch({ type: 'START_WITH_OPENING' });
      } else {
        dispatch({ type: 'START_DIRECT_BATTLE' });
      }
    },
    [activeLevel.id, activeLevel.isPlacement, activeScanReason]
  );

  const handleIntroComplete = useCallback(() => {
    if (!progressRef.current.introSeen) {
      const updated: StoredProgress = {
        ...progressRef.current,
        introSeen: true,
      };
      progressRef.current = updated;
      saveProgress(updated);
      setProgress(updated);
    }
    dispatch({ type: 'INTRO_DONE' });
  }, []);

  const handleWordForged = useCallback(
    (pattern: PatternKey, firstTryClean: boolean, stats: ForgeStats) => {
      forgeStatsRef.current = stats;
      setForgedCount(stats.forged);
      const prev = progressRef.current;

      if (activeLevel.isPlacement && placementRunRef.current) {
        const nextProg = recordPatternRead(
          prev,
          pattern,
          firstTryClean,
          activeLevel.id,
          activeLevel.mastery
        );
        progressRef.current = nextProg;
        setProgress(nextProg);

        const outcome = advancePlacementRun(placementRunRef.current, firstTryClean);
        placementRunRef.current = outcome.next;
        setPlacementRun(outcome.next);

        if (outcome.justClearedStage) {
          engineRef.current?.triggerPlacementTierClear(
            outcome.justClearedStage.label,
            outcome.justClearedStage.nextOpenedLabel,
            PLACEMENT_TIER_BONUS
          );
          persistPlacementSnapshot(outcome.next);
        }

        if (outcome.justSettled) {
          const report = persistPlacementSnapshot(outcome.next);
          setLastPlacementReport(report);
          const recLv = LEVELS[report.recommendedLevelId] || LEVELS['w1-l1'];
          const recLabel = `${recLv.worldName}, Level ${recLv.num}: ${recLv.name}`;
          engineRef.current?.setLocksReady(true);
          showToast(
            report.allMastered
              ? 'All 8 tiers mastered! Clear this Final Wave to complete Basic Training.'
              : `Starting level ready: ${recLabel}! Clear the Final Wave to finish Basic Training.`
          );
          triggerWaveBanner(
            report.allMastered ? 'ALL TIERS CLEARED!' : 'STARTING LEVEL READY',
            `${recLabel} · Clear the Graduation Wave`,
            'amber'
          );
        }

        engineRef.current?.onWordRead(outcome.next.settled, []);
        return;
      }

      const readRule = lockRuleFor(activeLevel, prev.settings.difficulty);
      const prevLocks = getPatternLocks(
        prev,
        activeLevel.vowels,
        readRule.window,
        readRule.need,
        activeLevel.id
      );
      const next = recordPatternRead(
        prev,
        pattern,
        firstTryClean,
        activeLevel.id,
        readRule,
        activeLevel.lockGroups
      );
      const nextLocks = getPatternLocks(
        next,
        activeLevel.vowels,
        readRule.window,
        readRule.need,
        activeLevel.id
      );
      const newlyLocked = nextLocks.filter(
        (nl) => nl.done && !prevLocks.find((pl) => pl.vowel === nl.vowel)?.done
      );
      progressRef.current = next;
      setProgress(next);
      if (newlyLocked.length > 0) {
        flashLockBonus(newlyLocked.map((lk) => lk.vowel), readingPayScale(activeLevel));
      }
      engineRef.current?.onWordRead(
        nextLocks.every((l) => l.done),
        newlyLocked.map((lk) => ({ vowel: lk.vowel, label: lk.label }))
      );
    },
    [activeLevel, flashLockBonus, persistPlacementSnapshot, showToast, triggerWaveBanner]
  );

  const handleClearLocks = useCallback(
    (all = false, singlePattern?: PatternKey) => {
      sound.sfx('tap');
      setProgress((prev) => {
        const next = all
          ? clearPatternLocks(prev)
          : clearPatternLocks(
              prev,
              singlePattern ? [singlePattern] : activeLevel.vowels,
              activeLevel.id
            );
        engineRef.current?.setLocksReady(false, singlePattern ? [singlePattern] : undefined);
        return next;
      });
      showToast(
        all
          ? 'All Rift Locks across all levels cleared to 0.'
          : singlePattern
          ? `Level ${activeLevel.num} "${singlePattern}" lock cleared to 0.`
          : `Level ${activeLevel.num} Rift Locks cleared to 0.`
      );
    },
    [activeLevel, showToast]
  );

  const handleMegaForge = useCallback(() => {
    engineRef.current?.triggerMegaBlast();
  }, []);

  const handleRuleHold = useCallback((hold: boolean) => {
    engineRef.current?.setExternalHold(hold);
  }, []);

  const handleUploadCustomVideo = (id: CutsceneId, url: string) => {
    const key = `${activeLevel.id}:${id}`;
    setCustomVideos((prev) => ({ ...prev, [key]: url }));
  };

  const activeTutorialStep =
    state.scene === 'battle' && tutorialIdx !== null ? TUTORIAL_STEPS[tutorialIdx] || null : null;

  const canAdvanceTutorialNext = activeTutorialStep
    ? activeTutorialStep.advance === 'next' ||
      (activeTutorialStep.advance === 'spikePlacedOrNext' &&
        snap.crystals < DEFENDERS.spike.cost) ||
      (activeTutorialStep.advance === 'popupThenNext' && snap.selectedDef !== null)
    : false;

  const isLastWordBeforeWave =
    tutorialIdx === null &&
    (snap.phase === 'build' || snap.phase === 'between') &&
    snap.wordsUntilWave === 1;

  const lastWordWarning = isLastWordBeforeWave
    ? (() => {
        const nextIsFinal =
          !snap.bonusActive && snap.locksReady && snap.wave + 1 >= activeLevel.minWaves;
        if (snap.defendersCount === 0) {
          return {
            title: 'Build defenders before this word!',
            body: 'Your next word guess starts Wave 1 right away. Place towers first.',
            urgent: true,
          };
        }
        if (snap.bonusActive) {
          return {
            title: `Build before Bonus Wave ${snap.bonusWave + 1}!`,
            body: 'Guessing this last word launches the wave right away. Spend crystals first.',
            urgent: false,
          };
        }
        if (nextIsFinal) {
          return {
            title: 'Build before the Final Wave!',
            body: 'Guessing this last word launches the Final Wave right away. Upgrade towers first.',
            urgent: true,
          };
        }
        return {
          title: `Build before Wave ${snap.wave + 1}!`,
          body: 'Guessing this last word launches the wave right away. Place or upgrade towers first.',
          urgent: snap.crystals >= 40,
        };
      })()
    : null;

  const placementGuide: PlacementForgeGuide | null =
    activeLevel.isPlacement && placementRun
      ? (() => {
          const activeStage =
            PLACEMENT_STAGES[placementRun.stageIdx] ||
            PLACEMENT_STAGES[PLACEMENT_STAGES.length - 1];
          const recLv = LEVELS[placementRun.recommendedLevelId] || LEVELS['w1-l1'];
          return {
            stageNum: placementRun.stageIdx + 1,
            stageTotal: PLACEMENT_STAGES.length,
            stageLabel: activeStage.label,
            wordNum: Math.min(placementRun.wordIdx + 1, activeStage.probeWords.length),
            wordTotal: activeStage.probeWords.length,
            forcedWord: getPlacementNextWord(placementRun),
            settled: placementRun.settled,
            settledLevelLabel: `${recLv.worldName}, Level ${recLv.num}: ${recLv.name}`,
            practicePool: [...recLv.realWords, ...recLv.runes],
          };
        })()
      : null;

  return (
    <div className="fixed inset-0 h-[100dvh] w-full overflow-hidden bg-[#120d26] font-reading text-slate-100">
      {state.scene === 'title' && (
        <TitleScreen
          activeLevel={activeLevel.isPlacement ? LEVELS['w1-l1'] : activeLevel}
          progress={progress}
          locks={locks}
          azureStatus={azureStatus}
          teacherMode={teacherMode}
          builderMode={builderMode}
          onTurnOffTeacherMode={handleTurnOffTeacherAndBuilderMode}
          onSelectLevel={(levelId) => dispatch({ type: 'SELECT_LEVEL', levelId })}
          onChangeDifficulty={handleChangeDifficulty}
          onStartWithCutscene={() => handleStartLevel(true)}
          onStartDirect={() => handleStartLevel(false)}
          onOpenCutscene={(id) => dispatch({ type: 'PREVIEW_CUTSCENE', id, returnTo: 'title' })}
          onWatchIntro={() => dispatch({ type: 'PLAY_INTRO', returnTo: 'title' })}
          onOpenSettings={() => dispatch({ type: 'SET_SETTINGS_OPEN', open: true })}
          musicMuted={settings.musicVol <= 0}
          onToggleMusicMute={handleToggleMusicMute}
          onOpenShop={() => setShopOpen(true)}
          onOpenEll={openEllModal}
          onOpenBalanceLab={builderMode ? openBalanceLab : undefined}
          onClearLocks={(pattern) => handleClearLocks(false, pattern)}
        />
      )}

      {languageQuestionOpen && (
        <LanguageQuestionCard
          onAnswer={(wantsSpanish) =>
            handleSettingsChange(applyLanguageAnswer(progress.settings, wantsSpanish))
          }
        />
      )}

      {/* S-605: first of all the cards, so nobody types a code that cannot be kept */}
      <SaveWarning show={state.scene === 'title'} spanishCaptions={settings.spanishCaptions} />

      {runnerCodeCardOpen && (
        <RunnerCodeCard
          spanishCaptions={settings.spanishCaptions}
          onDone={() => setRunnerCodeAnswered(true)}
        />
      )}

      {state.scene === 'title' &&
        !languageQuestionOpen &&
        !runnerCodeCardOpen &&
        !state.settingsOpen &&
        activeScanReason && (
          <RiftScanScreen
            reason={activeScanReason}
            levelDifficultyStars={progress.levelDifficultyStars}
            battlesPlayed={progress.wins + (progress.losses || 0)}
            spanishCaptions={settings.spanishCaptions}
            teacherMode={teacherMode}
            onComplete={() => setActiveScanReason(null)}
            onTeacherEnd={() => setActiveScanReason(null)}
          />
        )}

      {state.scene === 'intro' && <IntroVideoPlayer onComplete={handleIntroComplete} />}

      {state.scene === 'cutscene' && bossVictoryVideoPath && (
        <IntroVideoPlayer
          src={bossVictoryVideoPath}
          errorText="The victory scene could not be loaded right now."
          spanishCaptions={settings.spanishCaptions}
          onComplete={() => {
            setVictoryCutsceneFadeIn(false);
            dispatch({ type: 'CUTSCENE_DONE' });
          }}
        />
      )}

      {state.scene === 'cutscene' && !bossVictoryVideoPath && !skipEmptyCutscene && (
        <CutscenePlayer
          script={activeCutsceneScript}
          wardenVoice={settings.wardenVoice}
          customVideoUrl={customVideos[`${activeLevel.id}:${state.activeCutscene}`] || null}
          reducedMotion={settings.reducedMotion}
          fadeInFromBlack={
            state.activeCutscene === 'victory' &&
            victoryCutsceneFadeIn &&
            !settings.reducedMotion &&
            !settings.focusMode
          }
          spanishCaptions={settings.spanishCaptions}
          teacherMode={teacherMode}
          onComplete={() => {
            setVictoryCutsceneFadeIn(false);
            dispatch({ type: 'CUTSCENE_DONE' });
          }}
          onOpenEll={openEllModal}
          onUploadCustomVideo={teacherMode ? handleUploadCustomVideo : undefined}
        />
      )}

      {state.scene === 'battle' && (
        <div className="flex h-full w-full flex-col overflow-hidden bg-[#120d26]">
          {/* Upper Area: Painted 2.5D Battlefield + Right-Docked Rune Forge */}
          <div className="flex flex-1 min-h-0 overflow-hidden">
            <div
              className={`relative flex-1 min-w-0 h-full overflow-hidden ${
                activeLevel.worldId === 'w2'
                  ? 'bg-[#1c1210]'
                  : activeLevel.worldId === 'w3'
                  ? 'bg-[#0e1c2b]'
                  : activeLevel.worldId === 'w4'
                  ? 'bg-[#0b252b]'
                  : activeLevel.worldId === 'training'
                  ? 'bg-[#163322]'
                  : 'bg-[#1b3a22]'
              }`}
            >
              <div ref={canvasMountRef} className="h-full w-full" />
              <BattleHUD
                level={activeLevel}
                snap={snap}
                locks={locks}
                placementRun={placementRun}
                toast={toast}
                waveBanner={waveBanner}
                tutorialActive={tutorialIdx !== null}
                lockBonusFlash={lockBonusFlash}
                spanishCaptions={settings.spanishCaptions}
                reducedMotion={settings.reducedMotion}
                focusMode={settings.focusMode}
                sealingOut={victoryFadeOut}
                teacherMode={teacherMode}
                builderMode={builderMode}
                onTurnOffTeacherMode={handleTurnOffTeacherAndBuilderMode}
                onClearLocks={(pattern) => handleClearLocks(false, pattern)}
                onUpgrade={(spec) => engineRef.current?.upgradeSelected(spec)}
                onSetTargetMode={(mode) => engineRef.current?.setSelectedTargetMode(mode)}
                onSell={() => engineRef.current?.sellSelected()}
                onClosePopup={() => engineRef.current?.clearSelection()}
                onCastPower={(id: HeroPowerId) => engineRef.current?.castHeroPower(id)}
                onStartWave={() => engineRef.current?.callWave()}
                onSealRift={handleSealRift}
                onStartBonusSurge={() => engineRef.current?.startBonusSurge()}
                onTogglePause={() => engineRef.current?.setPaused(!snap.paused)}
                onToggleSpeed={() => {
                  const nextSpeed = snap.speed === 1 ? 2 : snap.speed === 2 ? 0.5 : 1;
                  engineRef.current?.setSpeed(nextSpeed);
                }}
                onCycleDifficulty={handleCycleDifficulty}
                musicMuted={settings.musicVol <= 0}
                onToggleMusicMute={handleToggleMusicMute}
                onOpenSettings={() => {
                  engineRef.current?.setExternalHold(true);
                  dispatch({ type: 'SET_SETTINGS_OPEN', open: true });
                }}
                onExitToTitle={() => {
                  if (victoryFadeTimerRef.current !== null) {
                    window.clearTimeout(victoryFadeTimerRef.current);
                    victoryFadeTimerRef.current = null;
                  }
                  victoryFinishingRef.current = false;
                  setVictoryFadeOut(false);
                  setVictoryCutsceneFadeIn(false);
                  sound.stopSpeaking();
                  speech.stop();
                  speech.releaseMicStream();
                  setTutorialIdx(null);
                  dispatch({
                    type: 'RETURN_TITLE',
                    levelId: activeLevel.isPlacement
                      ? progressRef.current.placement?.recommendedLevelId || 'w1-l1'
                      : undefined,
                  });
                }}
              />
            </div>

            {/* Right-Docked Rune Forge Panel (Always zero timers, compact & scrollable) */}
            <div className="relative flex h-full w-[316px] xl:w-[344px] shrink-0 flex-col">
              {forgeCrystal === 'noPay' && (
                <div
                  key="forge-no-pay"
                  role="status"
                  data-testid="crystals-no-pay-bar"
                  className="shrink-0 border-l-2 border-b border-cyan-400/55 bg-[#1b1540] px-3 py-1.5 text-center font-reading text-xs font-semibold leading-snug text-cyan-100 select-none"
                >
                  <div>{NOTHING_TO_BUY_LINE}</div>
                  {settings.spanishCaptions && (
                    <div className="mt-0.5 text-[11px] font-medium text-cyan-200/90">
                      {NOTHING_TO_BUY_LINE_ES}
                    </div>
                  )}
                </div>
              )}
              <div key="forge-host" className="relative flex flex-1 min-h-0">
                <RuneForgePanel
                  key={`${activeLevel.id}-${state.battleKey}`}
                  level={activeLevel}
                  settings={playSettings}
                  unlockedPatterns={locks.filter((l) => !l.done).map((l) => l.vowel)}
                  lockMisses={Object.fromEntries(
                    locks.filter((l) => !l.done).map((l) => [l.vowel, l.recentCount - l.recentCorrect])
                  )}
                  placementGuide={placementGuide}
                  disabled={
                    snap.phase === 'done' ||
                    snap.phase === 'milestone' ||
                    snap.phase === 'victory' ||
                    activeOrder !== null ||
                    activeScout !== null ||
                    sealOpen ||
                    Boolean(snap.sealDue && activeSeal) ||
                    forgeCrystal === 'full'
                  }
                  azureStatus={azureStatus}
                  lastWordWarning={lastWordWarning}
                  teacherMode={teacherMode}
                  onPay={handlePayCrystals}
                  onWordForged={handleWordForged}
                  onMegaForge={handleMegaForge}
                  onRuleHold={handleRuleHold}
                  onWordBusy={setForgeWordBusy}
                  wordsLeft={() => engineRef.current?.wordsLeft() ?? 0}
                  onOpenEll={openEllModal}
                />
              </div>
              {forgeCrystal === 'full' && (
                <button
                  type="button"
                  data-testid="crystals-full-card"
                  aria-label={CRYSTALS_FULL_MESSAGE}
                  onClick={() => {
                    sound.sfx('tap');
                    void sound.speakNarration('crystals-full', CRYSTALS_FULL_MESSAGE);
                  }}
                  className="absolute inset-0 z-20 flex h-full w-full flex-col items-center justify-center overflow-y-auto border-l-2 border-amber-400/90 bg-[#151030]/98 p-6 text-center text-white shadow-[inset_0_0_32px_rgba(251,191,36,0.18)] hover:bg-[#1a143c] active:brightness-110 transition-colors cursor-pointer select-none"
                >
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-amber-300/80 bg-amber-500/20 text-amber-300 shadow-lg">
                    <Volume2 className="h-8 w-8" />
                  </div>
                  <p className="mt-5 font-reading text-[24px] font-extrabold leading-snug text-white">
                    {CRYSTALS_FULL_MESSAGE}
                  </p>
                  {settings.spanishCaptions && (
                    <p className="mt-3 font-reading text-base font-semibold leading-snug text-cyan-200/95">
                      {CRYSTALS_FULL_MESSAGE_ES}
                    </p>
                  )}
                </button>
              )}
              {activeOrder && (
                <BattleOrderCard
                  key={`${state.battleKey}-${activeOrder.beforeWave}-${activeOrder.order.id}`}
                  level={activeLevel}
                  order={activeOrder.order}
                  difficulty={snap.difficulty}
                  speakMode={
                    !settings.tapOnlyMode &&
                    !speech.isTapOnly() &&
                    azureStatus !== 'off' &&
                    speech.engine() !== 'off'
                  }
                  spanishCaptions={settings.spanishCaptions}
                  textSize={settings.textSize}
                  onPay={handlePayCrystals}
                  onClose={() => setActiveOrder(null)}
                />
              )}
              {activeScout && (
                <ScoutReportCard
                  key={`${state.battleKey}-scout-${activeScout.beforeWave}-${activeScout.report.id}`}
                  level={activeLevel}
                  report={activeScout.report}
                  difficulty={snap.difficulty}
                  speakMode={
                    !settings.tapOnlyMode &&
                    !speech.isTapOnly() &&
                    azureStatus !== 'off' &&
                    speech.engine() !== 'off'
                  }
                  spanishCaptions={settings.spanishCaptions}
                  textSize={settings.textSize}
                  onPay={handlePayCrystals}
                  onClose={() => setActiveScout(null)}
                />
              )}
              {snap.sealDue && activeSeal && !activeOrder && !activeScout && !sealOpen && (
                <section
                  data-testid="rift-seal-offer-card"
                  aria-label="Rift Seal"
                  className="absolute inset-0 z-30 flex h-full w-full flex-col justify-between overflow-y-auto border-l-2 border-cyan-400/85 bg-[#151030] p-3.5 text-slate-100 shadow-[inset_0_0_24px_rgba(34,211,238,0.16)] select-none"
                >
                  <div>
                    <div className="flex items-center gap-2 border-b border-cyan-400/30 pb-2.5">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-cyan-400/70 bg-cyan-500/20 text-cyan-200">
                        <ScrollText className="h-4 w-4" />
                      </div>
                      <h2 className="font-display text-sm font-extrabold tracking-wider text-cyan-200 uppercase">
                        Rift Seal
                      </h2>
                    </div>

                    <button
                      type="button"
                      data-testid="rift-seal-offer-speak"
                      onClick={() => {
                        sound.sfx('tap');
                        void sound.speakNarration(
                          'rift-seal-offer',
                          'Your locks are full. Read the Rift Seal to bring the Final Wave.'
                        );
                      }}
                      className="mt-3.5 w-full rounded-2xl border border-cyan-400/50 bg-[#1d1642] px-3.5 py-4 text-left hover:border-cyan-300 hover:bg-[#241c52] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                    >
                      <div className="flex items-start gap-2.5">
                        <Volume2 className="mt-1 h-5 w-5 shrink-0 text-cyan-300" />
                        <div className="min-w-0">
                          <p className="font-reading text-lg font-bold leading-snug text-white">
                            Your locks are full. Read the Rift Seal to bring the Final Wave.
                          </p>
                          {settings.spanishCaptions && (
                            <p className="mt-2 font-reading text-sm font-medium leading-snug text-cyan-200/90">
                              Tus candados están llenos. Lee el Sello de la Grieta para traer la Oleada Final.
                            </p>
                          )}
                        </div>
                      </div>
                    </button>
                  </div>

                  <button
                    type="button"
                    data-testid="rift-seal-open"
                    onClick={handleOpenSeal}
                    className="mt-4 min-h-[48px] w-full rounded-xl bg-cyan-400 px-4 py-2.5 font-reading text-base font-extrabold text-slate-950 shadow-lg hover:bg-cyan-300 active:scale-[0.99] transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    Read the Rift Seal
                  </button>
                </section>
              )}
            </div>
          </div>

          {/* Compact Bottom Defender Bar (sleek horizontal cards so nothing clips on shorter screens) */}
          <footer
            className={`shrink-0 border-t-2 px-2 xl:px-3 py-1.5 select-none transition-colors ${
              isLastWordBeforeWave
                ? 'border-amber-400 bg-[#1f1636]'
                : 'border-purple-500/55 bg-[#120d26]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 xl:gap-3">
              <div className="flex flex-1 min-w-0 items-stretch gap-1.5 xl:gap-2">
                <div data-tut="defender-bar" className="flex flex-1 min-w-0 items-stretch gap-1 xl:gap-1.5 2xl:gap-2 overflow-x-auto">
                  {visibleDefenders.map((id) => {
                    const def = DEFENDERS[id];
                    const active = snap.buildSel === id;
                    const canAfford = snap.crystals >= def.cost;
                    const thumb = defenderThumbs[id];
                    const allTimeTotal = getAllTimeDefenderTotal(progress.weaponTotals, id);

                    return (
                      <button
                        key={id}
                        type="button"
                        data-tut={id === 'archer' ? 'def-archer' : id === 'spike' ? 'def-spike' : undefined}
                        onClick={() => handleSelectQuickPick(id)}
                        title={
                          settings.spanishCaptions
                            ? `${def.name}: ${def.desc} | ${SPANISH_DEFENDERS[id].nameEs}: ${SPANISH_DEFENDERS[id].descEs}`
                            : `${def.name}: ${def.desc}`
                        }
                        className={`group flex min-w-0 flex-1 basis-0 max-w-[230px] items-center gap-1 2xl:gap-2 rounded-xl border-2 px-1.5 2xl:px-2.5 py-1 transition-all cursor-pointer ${
                          active
                            ? 'border-cyan-300 bg-[#2a2060] shadow-[0_0_14px_rgba(56,224,255,0.45)]'
                            : canAfford
                            ? 'border-purple-400/55 bg-[#1b153b] hover:border-cyan-300/80 hover:bg-[#241c4f]'
                            : 'border-purple-900/60 bg-[#130f2b] opacity-65 hover:opacity-85'
                        }`}
                      >
                        <div className="flex h-7 w-7 xl:h-9 xl:w-9 shrink-0 items-center justify-center">
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={def.name}
                              className="h-7 w-7 xl:h-9 xl:w-9 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)] group-hover:scale-105 transition-transform"
                            />
                          ) : (
                            <div className="h-6 w-6 xl:h-8 xl:w-8 rounded-lg bg-purple-900/60" />
                          )}
                        </div>
                        <div className="flex min-w-0 flex-col items-start text-left leading-[1.15]">
                          <span className="text-[11px] xl:text-xs font-bold text-white">
                            {def.name}
                          </span>
                          {settings.spanishCaptions && (
                            <span className="text-[9px] xl:text-[10px] font-medium text-cyan-200/85">
                              {SPANISH_DEFENDERS[id].nameEs}
                            </span>
                          )}
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-tabular text-[11px] leading-none">
                            <span className="inline-flex items-center gap-0.5 font-extrabold text-cyan-300">
                              <Gem className="h-3 w-3 text-cyan-300 fill-cyan-300/30" />
                              {def.cost}
                            </span>
                            <span className="font-bold text-amber-200/95 whitespace-nowrap">
                              Total {allTimeTotal}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
                {otherDefenders.length > 0 && (
                  <button
                    type="button"
                    onClick={openLoadoutModal}
                    title="Pick from your other unlocked defenders"
                    className="flex shrink-0 self-stretch flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-amber-400/75 bg-amber-950/55 px-2 xl:px-2.5 py-1 xl:py-1.5 text-amber-200 hover:border-amber-300 hover:bg-amber-500/25 hover:text-white transition-colors cursor-pointer"
                  >
                    <SlidersHorizontal className="h-4 w-4 text-amber-300" />
                    <span className="text-[11px] font-extrabold whitespace-nowrap leading-none">
                      Loadout
                    </span>
                    <span className="font-tabular text-[10px] font-bold text-amber-300/90 leading-none">
                      +{otherDefenders.length} more
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  data-tut="intel-button"
                  onClick={openIntelModal}
                  title="See the creatures in this level"
                  className="flex shrink-0 min-w-[54px] xl:min-w-[66px] self-stretch flex-col items-center justify-center gap-1 rounded-xl border-2 border-rose-400/75 bg-rose-950/55 px-2 xl:px-2.5 py-1 xl:py-1.5 text-rose-200 hover:border-rose-300 hover:bg-rose-500/25 hover:text-white transition-colors cursor-pointer"
                >
                  <ScanEye className="h-4 w-4 text-rose-300" />
                  <span className="text-[11px] font-extrabold whitespace-nowrap leading-none">
                    Intel
                  </span>
                </button>
              </div>

              {/* Clean placement guidance on the right side of the bottom bar */}
              <div className="hidden min-[1800px]:flex flex-col items-end text-right text-xs text-purple-200/80 pr-1 shrink-0">
                <span className={`font-bold ${isLastWordBeforeWave && !snap.buildSel ? 'text-amber-300' : 'text-white'}`}>
                  {snap.buildSel
                    ? `Placing ${DEFENDERS[snap.buildSel].name}`
                    : isLastWordBeforeWave
                    ? 'Build before your next word!'
                    : 'Tap a defender to place'}
                </span>
                <span className={`text-[11px] ${isLastWordBeforeWave && !snap.buildSel ? 'text-amber-200/90' : 'text-purple-300/80'}`}>
                  {snap.buildSel
                    ? DEFENDERS[snap.buildSel].kind === 'tower'
                      ? 'Click any open ground beside the trail (right-click to cancel)'
                      : 'Click anywhere along the trail (right-click to cancel)'
                    : isLastWordBeforeWave
                    ? 'The wave launches right after your next word guess'
                    : 'Tap any placed defender to upgrade or sell'}
                </span>
                {settings.spanishCaptions && (
                  <span className="text-[10px] font-medium text-cyan-200/90">
                    {snap.buildSel
                      ? DEFENDERS[snap.buildSel].kind === 'tower'
                        ? `Colocando ${SPANISH_DEFENDERS[snap.buildSel].nameEs} en terreno abierto`
                        : `Colocando ${SPANISH_DEFENDERS[snap.buildSel].nameEs} sobre el sendero`
                      : isLastWordBeforeWave
                      ? 'La oleada inicia con la siguiente palabra'
                      : 'Toca un defensor colocado para mejorarlo o venderlo'}
                  </span>
                )}
              </div>
            </div>
          </footer>
          {activeTutorialStep && tutorialIdx !== null && (
            <SpotlightTutorial
              step={activeTutorialStep}
              stepIndex={tutorialIdx}
              totalSteps={TUTORIAL_STEPS.length}
              engineRef={engineRef}
              spanishCaptions={settings.spanishCaptions}
              tapOnly={noMic}
              buildSel={snap.buildSel}
              hasSelectedDef={snap.selectedDef !== null}
              canAdvanceNext={canAdvanceTutorialNext}
              onNext={() => {
                if (
                  activeTutorialStep.advance === 'popupThenNext' ||
                  activeTutorialStep.advance === 'spikePlacedOrNext'
                ) {
                  engineRef.current?.clearSelection();
                }
                advanceTutorialTo(tutorialIdx + 1);
              }}
              onSkipStep={() => {
                advanceTutorialTo(tutorialIdx + 1);
              }}
              onSkipTutorial={completeTutorial}
            />
          )}
          {victoryFadeOut && (
            <div
              aria-hidden="true"
              className="pointer-events-auto fixed inset-0 z-[60] bg-black animate-victory-fade-out"
            />
          )}
        </div>
      )}

      {state.scene === 'report' && state.lastResult && (
        <LevelReportOverlay
          level={activeLevel}
          difficulty={settings.difficulty || 'normal'}
          result={state.lastResult}
          forgeStats={state.lastForgeStats}
          progress={progress}
          locks={locks}
          placementReport={activeLevel.isPlacement ? lastPlacementReport || progress.placement : null}
          defenderThumbs={defenderThumbs}
          spanishCaptions={settings.spanishCaptions}
          readIntelAloud={Boolean(settings.readIntelAloud)}
          onNext={() => {
            sound.stopSpeaking();
            if (state.reportReturnTo === 'cutscene') {
              const calm =
                settings.reducedMotion ||
                settings.focusMode ||
                (typeof window !== 'undefined' &&
                  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
              setVictoryCutsceneFadeIn(Boolean(state.lastResult?.win && !calm));
            }
            dispatch({ type: 'REPORT_TO_CUTSCENE' });
          }}
          onHideReport={() => {
            sound.stopSpeaking();
            setProgress((prev) => {
              const updated: StoredProgress = {
                ...prev,
                settings: { ...prev.settings, showLevelReport: false },
              };
              progressRef.current = updated;
              saveProgress(updated);
              return updated;
            });
            if (state.reportReturnTo === 'cutscene') {
              const calm =
                settings.reducedMotion ||
                settings.focusMode ||
                (typeof window !== 'undefined' &&
                  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
              setVictoryCutsceneFadeIn(Boolean(state.lastResult?.win && !calm));
            }
            dispatch({ type: 'REPORT_TO_CUTSCENE' });
          }}
          onMap={() => {
            sound.stopSpeaking();
            setShowHalfSpeedTip(false);
            dispatch({
              type: 'RETURN_TITLE',
              levelId: activeLevel.isPlacement
                ? (lastPlacementReport || progress.placement)?.recommendedLevelId || 'w1-l1'
                : undefined,
            });
          }}
          onPlayAgain={() => {
            sound.stopSpeaking();
            setShowHalfSpeedTip(false);
            if (activeLevel.isPlacement) {
              dispatch({ type: 'START_LEVEL_WITH_OPENING', levelId: 'placement' });
            } else {
              dispatch({ type: 'START_DIRECT_BATTLE' });
            }
          }}
        />
      )}

      {state.scene === 'results' && state.lastResult && (
        <ResultsScreen
          teacherMode={teacherMode}
          level={activeLevel}
          result={state.lastResult}
          forgeStats={state.lastForgeStats}
          progress={progress}
          locks={locks}
          placementReport={activeLevel.isPlacement ? lastPlacementReport || progress.placement : null}
          showHalfSpeedTip={showHalfSpeedTip}
          showLevelReportButton={settings.showLevelReport === false}
          onShowLevelReport={() => {
            sound.sfx('tap');
            setProgress((prev) => {
              const updated: StoredProgress = {
                ...prev,
                settings: { ...prev.settings, showLevelReport: true },
              };
              progressRef.current = updated;
              saveProgress(updated);
              return updated;
            });
            dispatch({ type: 'OPEN_REPORT_FROM_RESULTS' });
          }}
          onDismissHalfSpeedTip={() => setShowHalfSpeedTip(false)}
          onOpenSettings={() => dispatch({ type: 'SET_SETTINGS_OPEN', open: true })}
          onGoToRecommended={(levelId) => {
            setShowHalfSpeedTip(false);
            dispatch({ type: 'START_LEVEL_WITH_OPENING', levelId });
          }}
          onNextLevel={
            activeLevel.nextLevelId && !LEVELS[activeLevel.nextLevelId]?.comingSoon
              ? () => {
                  setShowHalfSpeedTip(false);
                  // S-261: a Rift Scan part is due: go to the title screen (it runs there), with the next level picked.
                  const p = progressRef.current;
                  if (scanDue(p.levelDifficultyStars, p.wins + (p.losses || 0))) {
                    dispatch({ type: 'RETURN_TITLE', levelId: activeLevel.nextLevelId! });
                    return;
                  }
                  dispatch({
                    type: 'START_LEVEL_WITH_OPENING',
                    levelId: activeLevel.nextLevelId!,
                  });
                }
              : undefined
          }
          onPlayAgain={() => {
            setShowHalfSpeedTip(false);
            if (activeLevel.isPlacement) {
              dispatch({ type: 'START_LEVEL_WITH_OPENING', levelId: 'placement' });
            } else {
              dispatch({ type: 'START_DIRECT_BATTLE' });
            }
          }}
          onReplayCutscene={() =>
            dispatch({
              type: 'PREVIEW_CUTSCENE',
              id: state.lastResult!.win ? 'victory' : 'defeat',
              returnTo: 'results',
            })
          }
          onReturnTitle={() => {
            setShowHalfSpeedTip(false);
            dispatch({
              type: 'RETURN_TITLE',
              levelId: activeLevel.isPlacement
                ? (lastPlacementReport || progress.placement)?.recommendedLevelId || 'w1-l1'
                : undefined,
            });
          }}
        />
      )}

      {state.settingsOpen && (
        <SettingsModal
          level={activeLevel}
          locks={locks}
          progress={progress}
          settings={settings}
          noMic={noMic}
          azureStatus={azureStatus}
          teacherMode={teacherMode}
          builderMode={builderMode}
          inBattle={state.scene === 'battle'}
          difficultyDials={difficultyDials}
          onEnterTeacherMode={() => {
            setTeacherMode(true);
            setBuilderMode(false);
          }}
          onEnterBuilderMode={() => {
            setTeacherMode(true);
            setBuilderMode(true);
          }}
          onExitTeacherMode={handleTurnOffTeacherAndBuilderMode}
          onChangeDifficultyDials={setDifficultyDials}
          onResetDifficultyDials={() => setDifficultyDials(createDefaultDifficultyDials())}
          onChange={handleSettingsChange}
          onClearActiveLocks={() => handleClearLocks(false)}
          onClearAllLocks={() => handleClearLocks(true)}
          onClearPlacement={handleClearPlacement}
          onSelectStartingLevel={handleSelectStartingLevel}
          onReplayTutorial={handleReplayTutorial}
          onOpenEll={openEllModal}
          onOpenBalanceLab={builderMode ? openBalanceLab : undefined}
          onClose={() => {
            dispatch({ type: 'SET_SETTINGS_OPEN', open: false });
            if (
              state.scene === 'battle' &&
              !ellOpen &&
              !loadoutOpen &&
              !intelOpen &&
              !balanceLabOpen &&
              !killCapTipOpen
            ) {
              engineRef.current?.setExternalHold(false);
            }
          }}
        />
      )}

      {builderMode && balanceLabOpen && (
        <Suspense fallback={null}>
          <BalanceLabScreen
            defaultLevelId={activeLevel.isPlacement ? 'w1-l1' : activeLevel.id}
            difficultyDials={difficultyDials}
            onClose={closeBalanceLab}
          />
        </Suspense>
      )}

      {shopOpen && settings.skinShop !== false && (
        <SkinShopModal
          progress={progress}
          teacherMode={teacherMode}
          teacherTryAny={teacherTryAny}
          teacherTriedEquipped={teacherTriedEquipped}
          onToggleTeacherTryAny={(next) => {
            setTeacherTryAny(next);
            if (!next) setTeacherTriedEquipped({});
          }}
          onChangeTeacherTried={(tower, id) => {
            setTeacherTriedEquipped((prev) => ({
              ...prev,
              [tower]: id,
            }));
          }}
          onClose={() => setShopOpen(false)}
        />
      )}

      {ellOpen && (
        <EllSupportModal
          noMic={noMic}
          settings={settings}
          onChange={handleSettingsChange}
          onClose={closeEllModal}
        />
      )}

      {loadoutOpen && otherDefenders.length > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          onClick={closeLoadoutModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Loadout"
            className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-2xl border-2 border-amber-400/75 bg-[#151030] p-5 text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  Loadout ({otherDefenders.length} Ready)
                </div>
                <h2 className="mt-0.5 font-display text-xl font-extrabold text-white">
                  Pick a Defender to Place
                </h2>
                <p className="mt-1 text-xs text-slate-300">
                  Tap any defender below to select it right away. It moves onto your bottom quick-pick bar automatically.
                </p>
                {settings.spanishCaptions && (
                  <p className="mt-0.5 text-xs text-cyan-200/90">
                    Toca cualquier defensor para seleccionarlo al instante. Pasará automáticamente a tu barra rápida inferior.
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={closeLoadoutModal}
                aria-label="Close Loadout"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-5">
              {groupLoadout(otherDefenders).map(({ group, ids }) => (
                <section key={`${group.id}-${group.name}`}>
                  <div className="mb-2.5 border-b border-purple-500/35 pb-1.5">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <h3 className="font-reading text-base font-bold leading-snug text-amber-200">
                        {group.name}
                      </h3>
                      {group.hint && (
                        <span className="font-reading text-xs leading-snug text-slate-300">
                          {group.hint}
                        </span>
                      )}
                    </div>
                    {settings.spanishCaptions && (
                      <p lang="es" className="mt-0.5 font-reading text-xs leading-snug text-cyan-200/90">
                        <span className="font-bold text-cyan-100">{group.nameEs}</span>
                        {group.hintEs ? `: ${group.hintEs}` : ''}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {ids.map((id) => {
                      const def = DEFENDERS[id];
                      const esDef = SPANISH_DEFENDERS[id];
                      const canAfford = snap.crystals >= def.cost;
                      const thumb = defenderThumbs[id];
                      const allTimeTotal = getAllTimeDefenderTotal(progress.weaponTotals, id);

                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => handleSelectFromLoadout(id)}
                          className={`flex items-start gap-3 rounded-xl border-2 p-2.5 text-left transition-all cursor-pointer ${
                            canAfford
                              ? 'border-cyan-400/75 bg-[#1b1642] text-white hover:border-amber-300 hover:bg-[#241d58]'
                              : 'border-purple-500/45 bg-[#120e2b] text-slate-200 opacity-80 hover:opacity-100 hover:border-amber-300/75'
                          }`}
                        >
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#0c091d] border border-purple-500/30">
                            {thumb ? (
                              <img src={thumb} alt={def.name} className="h-10 w-10 object-contain" />
                            ) : (
                              <div className="h-8 w-8 rounded bg-purple-900/60" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-extrabold text-white truncate">
                                {def.name}
                              </span>
                              <span className="inline-flex items-center rounded-md bg-cyan-400 px-2 py-0.5 text-[10px] font-extrabold text-slate-950 shrink-0">
                                Select
                              </span>
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] font-bold">
                              <span className="inline-flex items-center gap-0.5 font-tabular text-cyan-300">
                                <Gem className="h-3 w-3 fill-cyan-300/30" />
                                {def.cost}
                              </span>
                              <span className="text-slate-400">·</span>
                              <span className="text-purple-200/85">
                                {def.kind === 'tower' ? 'Open ground' : 'On trail'}
                              </span>
                              <span className="text-slate-400">·</span>
                              <span className="font-tabular text-amber-200">
                                Total {allTimeTotal}
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] leading-snug text-slate-300">{def.desc}</p>
                            {settings.spanishCaptions && esDef && (
                              <p className="mt-0.5 text-[10px] leading-snug text-cyan-200/90">
                                <span className="font-bold text-cyan-100">{esDef.nameEs}:</span>{' '}
                                {esDef.descEs}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-purple-500/30 pt-3">
              <span className="text-xs text-slate-400">
                Your bottom bar always keeps your 6 most recent defenders.
              </span>
              <button
                type="button"
                onClick={closeLoadoutModal}
                className="rounded-xl border border-slate-600 bg-slate-900 px-4 py-2 text-xs font-extrabold text-slate-100 hover:border-cyan-400 hover:text-white cursor-pointer shrink-0"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {intelOpen && state.scene === 'battle' && (
        <RiftIntelModal
          level={activeLevel}
          spanishCaptions={settings.spanishCaptions}
          readIntelAloud={Boolean(settings.readIntelAloud)}
          onClose={closeIntelModal}
        />
      )}

      {sealOpen && activeSeal && state.scene === 'battle' && (
        <RiftSealScreen
          level={activeLevel}
          seal={activeSeal}
          length={settings.sealLength}
          spanishCaptions={settings.spanishCaptions}
          onPayOnce={handlePaySealOnce}
          onRecordMissed={handleRecordSealMissed}
          onBack={handleCloseSealBack}
          onContinue={handleContinueSeal}
        />
      )}

      {killCapTipOpen && state.scene === 'battle' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Kill crystal cap tip"
          data-testid="kill-cap-tip"
          className="fixed inset-0 z-[65] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border-2 border-amber-400/80 bg-[#151030] p-6 text-slate-100 shadow-2xl font-reading">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/60 bg-amber-500/15">
                <Gauge className="h-5 w-5 text-amber-300" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-base sm:text-lg font-bold leading-snug text-white">
                  {KILL_CAP_TIP}
                </p>
                {countActiveEllSupports(settings) > 0 && (
                  <p className="mt-2 text-sm sm:text-base font-medium leading-snug text-cyan-200/90">
                    {KILL_CAP_TIP_ES}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3 pt-4 border-t border-purple-500/35">
              <button
                type="button"
                data-testid="kill-cap-tip-speak"
                aria-label="Read tip aloud"
                onClick={() => {
                  sound.sfx('tap');
                  void sound.speakLine('tip.killCap.v1', KILL_CAP_TIP);
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-cyan-400/65 bg-cyan-500/15 px-4 py-2 text-sm font-bold text-cyan-100 hover:bg-cyan-500/25 cursor-pointer"
              >
                <Volume2 className="h-4 w-4 text-cyan-300" />
                <span>Hear tip</span>
              </button>
              <button
                type="button"
                data-testid="kill-cap-tip-ok"
                onClick={handleDismissKillCapTip}
                className="inline-flex min-h-[44px] min-w-[96px] items-center justify-center rounded-xl bg-amber-400 px-6 py-2 text-sm font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer shadow-lg"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

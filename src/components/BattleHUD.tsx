import React, { useEffect, useId, useState } from 'react';
import {
  Check,
  Crosshair,
  FastForward,
  Flame,
  Gem,
  Lock,
  Music,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Shield,
  Snowflake,
  Sparkles,
  Square,
  Star,
  Trash2,
  TrendingUp,
  Volume2,
  X,
} from 'lucide-react';
import {
  SPANISH_DEFENDERS,
  SPANISH_HERO_POWERS,
} from '../data/ellSpanish';
import {
  DEFENDERS,
  DIFFICULTIES,
  FORGE_CONFIG,
  getPatternRule,
  HERO_POWER_ORDER,
  HERO_POWERS,
  HeroPowerId,
  LevelConfig,
  PatternKey,
  specOpensLabel,
} from '../data/level1';
import { PLACEMENT_STAGES, PlacementRunState } from '../data/placement';
import { BattleSnapshot, TargetPriority } from '../game/CanvasBattleEngine';
import { sound } from '../lib/audio';
import { DIFFICULTY_TEXT } from '../lib/difficultyRules';
import { getDefenderTrackingKind, PatternLockStatus } from '../lib/metrics';

export interface WaveBannerInfo {
  id: number;
  title: string;
  subtitle: string;
  accent: 'cyan' | 'magenta' | 'amber';
}

interface BattleHUDProps {
  level: LevelConfig;
  snap: BattleSnapshot;
  locks: PatternLockStatus[];
  placementRun?: PlacementRunState | null;
  toast: string;
  waveBanner: WaveBannerInfo | null;
  tutorialActive?: boolean;
  lockBonusFlash?: { patterns: PatternKey[]; amount: number } | null;
  spanishCaptions?: boolean;
  reducedMotion?: boolean;
  focusMode?: boolean;
  sealingOut?: boolean;
  teacherMode?: boolean;
  builderMode?: boolean;
  onTurnOffTeacherMode?: () => void;
  onClearLocks: (pattern?: PatternKey) => void;
  onUpgrade: (spec?: 'a' | 'b') => void;
  onSetTargetMode: (mode: TargetPriority) => void;
  onSell: () => void;
  onClosePopup: () => void;
  onCastPower: (id: HeroPowerId) => void;
  onStartWave: () => void;
  onSealRift: () => void;
  onStartBonusSurge: () => void;
  onTogglePause: () => void;
  onToggleSpeed: () => void;
  onCycleDifficulty: () => void;
  musicMuted?: boolean;
  onToggleMusicMute?: () => void;
  onOpenSettings: () => void;
  onExitToTitle: () => void;
}

const LOCK_STYLE_PALETTE = [
  {
    icon: 'text-amber-300',
    filled: 'border-amber-200 bg-amber-400',
    btn: 'border-amber-400/70 bg-amber-500/15 text-amber-300 hover:bg-amber-500/30',
  },
  {
    icon: 'text-emerald-300',
    filled: 'border-emerald-200 bg-emerald-400',
    btn: 'border-emerald-400/70 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/30',
  },
  {
    icon: 'text-purple-300',
    filled: 'border-fuchsia-200 bg-purple-400',
    btn: 'border-purple-400/70 bg-purple-500/15 text-purple-200 hover:bg-purple-500/30',
  },
  {
    icon: 'text-orange-300',
    filled: 'border-orange-200 bg-orange-400',
    btn: 'border-orange-400/70 bg-orange-500/15 text-orange-300 hover:bg-orange-500/30',
  },
  {
    icon: 'text-cyan-300',
    filled: 'border-cyan-200 bg-cyan-400',
    btn: 'border-cyan-400/70 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/30',
  },
];

const VOWEL_LOCK_STYLES: Record<string, { icon: string; filled: string; btn: string }> = {
  a: LOCK_STYLE_PALETTE[0],
  e: LOCK_STYLE_PALETTE[1],
  i: LOCK_STYLE_PALETTE[2],
  o: LOCK_STYLE_PALETTE[3],
  u: LOCK_STYLE_PALETTE[4],
  a_e: LOCK_STYLE_PALETTE[4],
  i_e: LOCK_STYLE_PALETTE[2],
  o_e: LOCK_STYLE_PALETTE[3],
  u_e: LOCK_STYLE_PALETTE[1],
  e_e: LOCK_STYLE_PALETTE[0],
  sh: LOCK_STYLE_PALETTE[3],
  ch: LOCK_STYLE_PALETTE[4],
  th: LOCK_STYLE_PALETTE[0],
  wh: LOCK_STYLE_PALETTE[4],
  ck: LOCK_STYLE_PALETTE[2],
  bl: LOCK_STYLE_PALETTE[4],
  cl: LOCK_STYLE_PALETTE[0],
  fr: LOCK_STYLE_PALETTE[3],
  gr: LOCK_STYLE_PALETTE[1],
  sp: LOCK_STYLE_PALETTE[4],
  st: LOCK_STYLE_PALETTE[3],
  nd: LOCK_STYLE_PALETTE[1],
  mp: LOCK_STYLE_PALETTE[2],
  ng: LOCK_STYLE_PALETTE[2],
  nk: LOCK_STYLE_PALETTE[0],
  tch: LOCK_STYLE_PALETTE[4],
  floss: LOCK_STYLE_PALETTE[3],
  soft_c: LOCK_STYLE_PALETTE[1],
  soft_g: LOCK_STYLE_PALETTE[3],
  blend3: LOCK_STYLE_PALETTE[0],
  long_closed: LOCK_STYLE_PALETTE[2],
  ee: LOCK_STYLE_PALETTE[0],
  ea: LOCK_STYLE_PALETTE[1],
  ai: LOCK_STYLE_PALETTE[3],
  ay: LOCK_STYLE_PALETTE[4],
  igh: LOCK_STYLE_PALETTE[1],
  oa: LOCK_STYLE_PALETTE[2],
  ow: LOCK_STYLE_PALETTE[3],
  ou: LOCK_STYLE_PALETTE[4],
  oi: LOCK_STYLE_PALETTE[1],
  oy: LOCK_STYLE_PALETTE[2],
  aw: LOCK_STYLE_PALETTE[3],
  au: LOCK_STYLE_PALETTE[4],
  oo: LOCK_STYLE_PALETTE[1],
  ew: LOCK_STYLE_PALETTE[2],
  ue: LOCK_STYLE_PALETTE[3],
  ar: LOCK_STYLE_PALETTE[0],
  or: LOCK_STYLE_PALETTE[4],
  er: LOCK_STYLE_PALETTE[0],
  ir: LOCK_STYLE_PALETTE[1],
  ur: LOCK_STYLE_PALETTE[2],
  ore: LOCK_STYLE_PALETTE[0],
  oar: LOCK_STYLE_PALETTE[1],
  w_rule: LOCK_STYLE_PALETTE[3],
  air: LOCK_STYLE_PALETTE[0],
  are: LOCK_STYLE_PALETTE[1],
  ear: LOCK_STYLE_PALETTE[2],
  eer: LOCK_STYLE_PALETTE[3],
  compound: LOCK_STYLE_PALETTE[1], // S-287
  vccv: LOCK_STYLE_PALETTE[3], // S-287
  open: LOCK_STYLE_PALETTE[0], // S-302
  flex: LOCK_STYLE_PALETTE[2], // S-302
  y_i: LOCK_STYLE_PALETTE[4], // S-302
  y_e: LOCK_STYLE_PALETTE[1], // S-302
  cle: LOCK_STYLE_PALETTE[2], // S-312
  vcccv: LOCK_STYLE_PALETTE[0], // S-312
  multi3: LOCK_STYLE_PALETTE[2], // S-326
  v_v: LOCK_STYLE_PALETTE[1], // S-326
  s_es: LOCK_STYLE_PALETTE[1], // S-368
  ed: LOCK_STYLE_PALETTE[4], // S-368
  ing: LOCK_STYLE_PALETTE[2], // S-368
  er_est: LOCK_STYLE_PALETTE[1], // S-381
  ly: LOCK_STYLE_PALETTE[4], // S-381
  ful_less: LOCK_STYLE_PALETTE[2], // S-381
  ness_ment: LOCK_STYLE_PALETTE[0], // S-381
  un: LOCK_STYLE_PALETTE[1], // S-395
  re: LOCK_STYLE_PALETTE[4], // S-395
  pre: LOCK_STYLE_PALETTE[2], // S-395
  dis_mis: LOCK_STYLE_PALETTE[0], // S-395
  tion_sion: LOCK_STYLE_PALETTE[1], // S-415
  ture: LOCK_STYLE_PALETTE[4], // S-415
  able: LOCK_STYLE_PALETTE[2], // S-415
  roots: LOCK_STYLE_PALETTE[0], // S-415
  con_com: LOCK_STYLE_PALETTE[1], // S-447
  in_im: LOCK_STYLE_PALETTE[4], // S-447
  ex_sub: LOCK_STYLE_PALETTE[2], // S-447
  inter_trans: LOCK_STYLE_PALETTE[0], // S-447
  tele_auto: LOCK_STYLE_PALETTE[1], // S-465
  photo_micro: LOCK_STYLE_PALETTE[4], // S-465
  bio_geo: LOCK_STYLE_PALETTE[2], // S-465
  graph_meter: LOCK_STYLE_PALETTE[0], // S-465
};

function getLockStyle(pattern: PatternKey, index: number) {
  return VOWEL_LOCK_STYLES[pattern] || LOCK_STYLE_PALETTE[index % LOCK_STYLE_PALETTE.length];
}

function KillCrystalGauge({
  earned,
  cap,
  calm,
}: {
  earned: number;
  cap: number;
  calm: boolean;
}) {
  const gradId = useId();
  const safeCap = Math.max(1, Math.round(cap));
  const shown = Math.max(0, Math.min(safeCap, Math.round(earned)));
  const ratio = Math.max(0, Math.min(1, shown / safeCap));
  const isFull = shown >= safeCap;

  const radius = 36;
  const arcLen = Math.PI * radius;
  const dashOffset = arcLen * (1 - ratio);
  const needleDeg = -90 + ratio * 180;

  const visibleLabel = isFull ? 'Read to earn more!' : `Kill crystals ${shown}/${safeCap}`;

  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <button
      type="button"
      data-testid="kill-crystal-gauge"
      aria-label={visibleLabel}
      title="Tap to hear"
      onClick={() => {
        sound.sfx('tap');
        // S-540: recorded lines. The numbers are on the gauge, so the voice does not read them.
        void (isFull
          ? sound.speakLine('hud.killFull.v1', 'Read to earn more!')
          : sound.speakLine('hud.killCrystals.v1', 'Kill crystals'));
      }}
      className={`pointer-events-auto absolute bottom-[66px] left-2 z-20 flex w-[110px] flex-col items-center rounded-xl border-2 px-2 pb-1.5 pt-1.5 text-center shadow-xl cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
        calm ? '' : 'transition-colors duration-200'
      } ${
        isFull
          ? 'border-amber-400/90 bg-[#28160c]/95 shadow-[0_0_18px_rgba(251,191,36,0.38)] hover:border-amber-300'
          : 'border-purple-500/75 bg-[#161030]/94 hover:border-cyan-300/80'
      }`}
    >
      <Volume2
        aria-hidden="true"
        className={`absolute right-1.5 top-1.5 h-3 w-3 ${
          isFull ? 'text-amber-300/90' : 'text-cyan-300/75'
        }`}
      />
      <svg
        viewBox="0 0 100 56"
        className="h-[46px] w-[86px] overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${gradId}-fill`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={isFull ? '#f59e0b' : '#22d3ee'} />
            <stop offset="100%" stopColor={isFull ? '#fb923c' : '#818cf8'} />
          </linearGradient>
        </defs>

        {ticks.map((t) => {
          const angle = Math.PI * (1 - t);
          const x1 = 50 + Math.cos(angle) * 41;
          const y1 = 50 - Math.sin(angle) * 41;
          const x2 = 50 + Math.cos(angle) * 45;
          const y2 = 50 - Math.sin(angle) * 45;
          return (
            <line
              key={t}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={isFull ? 'rgba(253, 224, 71, 0.55)' : 'rgba(148, 163, 184, 0.45)'}
              strokeWidth={t === 0 || t === 0.5 || t === 1 ? '1.8' : '1.2'}
              strokeLinecap="round"
            />
          );
        })}

        <path
          d="M 14 50 A 36 36 0 0 1 86 50"
          fill="none"
          stroke="rgba(15, 23, 42, 0.9)"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M 14 50 A 36 36 0 0 1 86 50"
          fill="none"
          stroke={isFull ? 'rgba(251, 191, 36, 0.22)' : 'rgba(148, 163, 184, 0.22)'}
          strokeWidth="6"
          strokeLinecap="round"
        />

        <path
          d="M 14 50 A 36 36 0 0 1 86 50"
          fill="none"
          stroke={`url(#${gradId}-fill)`}
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeDasharray={arcLen}
          strokeDashoffset={dashOffset}
          className={`${calm ? '' : 'transition-[stroke-dashoffset] duration-200 ease-out'} ${
            isFull
              ? 'drop-shadow-[0_0_5px_rgba(251,191,36,0.75)]'
              : 'drop-shadow-[0_0_4px_rgba(34,211,238,0.45)]'
          }`}
        />

        <g
          transform={`rotate(${needleDeg} 50 50)`}
          className={calm ? '' : 'transition-transform duration-200 ease-out'}
        >
          <polygon
            points="48.2,50 50,18 51.8,50"
            fill={isFull ? '#fef08a' : '#e0f2fe'}
          />
        </g>

        <circle
          cx="50"
          cy="50"
          r="5"
          fill="#0f172a"
          stroke={isFull ? '#fbbf24' : '#38bdf8'}
          strokeWidth="2"
        />
        <circle cx="50" cy="50" r="2" fill={isFull ? '#fef08a' : '#7dd3fc'} />
      </svg>

      <div className="mt-0.5 w-full font-reading leading-[1.15]">
        {isFull ? (
          <span className="block text-[12px] font-extrabold text-amber-200">
            Read to earn more!
          </span>
        ) : (
          <span className="block text-[12px] font-bold text-white">
            Kill crystals{' '}
            <span className="block font-tabular text-[14px] font-extrabold text-cyan-200">
              {shown}/{safeCap}
            </span>
          </span>
        )}
      </div>
    </button>
  );
}

const TARGET_PRIORITY_OPTIONS: Array<{ id: TargetPriority; label: string; labelEs: string }> = [
  { id: 'first', label: 'First', labelEs: 'Primero' },
  { id: 'last', label: 'Last', labelEs: 'Último' },
  { id: 'strong', label: 'Strong', labelEs: 'Fuerte' },
];

const VictoryStarRow: React.FC<{
  stars: number;
  calmMotion: boolean;
  sizeClass?: string;
}> = ({ stars, calmMotion, sizeClass = 'h-11 w-11' }) => {
  const [revealed, setRevealed] = useState<number>(() => (calmMotion ? stars : 0));

  useEffect(() => {
    if (calmMotion) {
      setRevealed(stars);
      return;
    }
    setRevealed(0);
    const timers: number[] = [];
    for (let k = 1; k <= stars; k++) {
      const t = window.setTimeout(() => {
        setRevealed(k);
        sound.sfx('tap');
      }, 200 + (k - 1) * 450);
      timers.push(t);
    }
    return () => {
      for (const t of timers) window.clearTimeout(t);
    };
  }, [stars, calmMotion]);

  return (
    <div className="flex items-center justify-center gap-2.5">
      {[1, 2, 3].map((n) => {
        const earned = n <= stars && n <= revealed;
        return (
          <Star
            key={n}
            className={`${sizeClass} ${
              earned
                ? `fill-amber-400 text-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.55)]${
                    calmMotion ? '' : ' animate-star-pop'
                  }`
                : 'text-slate-700'
            }`}
          />
        );
      })}
    </div>
  );
};

export const BattleHUD: React.FC<BattleHUDProps> = ({
  level,
  snap,
  locks,
  placementRun = null,
  toast,
  waveBanner,
  tutorialActive = false,
  lockBonusFlash = null,
  spanishCaptions = false,
  reducedMotion = false,
  focusMode = false,
  sealingOut = false,
  teacherMode = false,
  builderMode = false,
  onTurnOffTeacherMode,
  onClearLocks,
  onUpgrade,
  onSetTargetMode,
  onSell,
  onClosePopup,
  onCastPower,
  onStartWave,
  onSealRift,
  onStartBonusSurge,
  onTogglePause,
  onToggleSpeed,
  onCycleDifficulty,
  musicMuted = false,
  onToggleMusicMute,
  onOpenSettings,
  onExitToTitle,
}) => {
  const calmMotion = Boolean(
    reducedMotion ||
      focusMode ||
      (typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
  const victoryLocked =
    snap.phase === 'victory' || snap.phase === 'milestone' || snap.phase === 'done';
  const selectedDefCfg = snap.selectedDef ? DEFENDERS[snap.selectedDef.type] : null;
  const nextUpCost =
    snap.selectedDef && selectedDefCfg && snap.selectedDef.level < 3
      ? selectedDefCfg.up[snap.selectedDef.level - 1]
      : null;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden select-none">
      {/* Top HUD Column: Top Bar + Toast flowing cleanly below with zero overlap */}
      <div className="pointer-events-none absolute inset-x-2 top-2 z-20 flex flex-col gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1.5">
          <div className="flex flex-wrap items-center gap-1 min-w-0">
            {/* Crystals */}
            <div
              data-tut="crystals"
              title="Rune Crystals"
              className="flex h-8 items-center gap-1 rounded-xl border-2 border-purple-400/65 bg-[#171232]/94 px-1.5 min-[1200px]:px-2 font-tabular text-xs min-[1200px]:text-sm font-extrabold text-white shadow-md shrink-0"
            >
              <Gem className="h-3.5 w-3.5 text-cyan-300 fill-cyan-300/30 shrink-0" />
              <span>{snap.crystals}</span>
            </div>

            {/* Hero Powers moved cleanly onto the single top bar */}
            <div
              data-tut="hero-powers"
              className="flex items-center gap-1 rounded-xl shrink-0"
            >
              {HERO_POWER_ORDER.map((pid) => {
                const p = HERO_POWERS[pid];
                const cur = snap.powers[pid];
                const ready = cur >= p.charge;
                const pct = Math.min(100, Math.round((cur / p.charge) * 100));
                const Icon = pid === 'rally' ? Sparkles : pid === 'meteor' ? Flame : Snowflake;
                const shortLabel = pid === 'freeze' ? 'Freeze' : p.name;
                const borderCol =
                  pid === 'rally'
                    ? 'border-amber-400/75'
                    : pid === 'meteor'
                    ? 'border-orange-400/75'
                    : 'border-cyan-400/75';
                const barCol =
                  pid === 'rally'
                    ? 'bg-amber-400'
                    : pid === 'meteor'
                    ? 'bg-orange-400'
                    : 'bg-cyan-400';

                return (
                  <button
                    key={pid}
                    type="button"
                    disabled={!ready || victoryLocked}
                    onClick={() => onCastPower(pid)}
                    aria-label={`${p.name} (${ready ? 'GO!' : `${cur}/${p.charge}`})`}
                    title={
                      spanishCaptions
                        ? `${p.name}: ${p.desc} (${cur}/${p.charge}) | ${SPANISH_HERO_POWERS[pid].nameEs}: ${SPANISH_HERO_POWERS[pid].descEs}`
                        : `${p.name}: ${p.desc} (${cur}/${p.charge})`
                    }
                    className={`flex h-8 min-w-8 flex-col justify-center rounded-xl border-2 px-1.5 transition-all shadow-md shrink-0 ${
                      ready && !victoryLocked
                        ? `${borderCol} bg-[#2b1d5e]/96 text-white hover:brightness-115 cursor-pointer ring-2 ring-amber-300/70`
                        : `${borderCol} bg-[#171232]/90 text-slate-200 opacity-90 cursor-not-allowed`
                    }`}
                  >
                    <div className="flex items-center gap-1 text-[10px] min-[1200px]:text-[11px] font-bold leading-none whitespace-nowrap">
                      <Icon
                        className={`h-3 w-3 shrink-0 ${
                          pid === 'rally'
                            ? 'text-amber-300'
                            : pid === 'meteor'
                            ? 'text-orange-300'
                            : 'text-cyan-300'
                        }`}
                      />
                      <span className="hidden min-[1200px]:inline">{shortLabel}</span>
                      <span className="font-tabular text-[10px] text-purple-200/90">
                        {ready ? 'GO!' : `${cur}/${p.charge}`}
                      </span>
                    </div>
                    <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-900/90">
                      <div className={`h-full ${barCol} transition-[width]`} style={{ width: `${pct}%` }} />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Next Wave Countdown / Send Now Button / Bonus Surge Status */}
            {(() => {
              const nextIsFinal =
                !snap.bonusActive && snap.locksReady && snap.wave + 1 >= level.minWaves;
              const isLastWord = snap.wordsUntilWave === 1;
              const wordsText = `${snap.wordsUntilWave} ${snap.wordsUntilWave === 1 ? 'word' : 'words'}`;
              const isBetween = snap.phase === 'build' || snap.phase === 'between';
              const nextWaveNum = snap.wave + 1;
              const totalWaves = Math.max(snap.totalWaves, isBetween ? nextWaveNum : snap.wave);
              if (isBetween) {
                return (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      data-tut="wave-button"
                      onClick={onStartWave}
                      title={
                        isLastWord
                          ? 'Your next word guess launches the wave! Build first or click to launch now.'
                          : 'Click to launch the next wave now'
                      }
                      className={`flex h-8 min-w-8 items-center gap-1 min-[1200px]:gap-1.5 rounded-xl border-2 px-2 min-[1200px]:px-2.5 font-tabular text-[11px] min-[1200px]:text-xs font-bold shadow-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isLastWord
                          ? 'border-amber-300 bg-[#3a2210]/95 text-amber-100 hover:border-amber-200 hover:bg-[#4c2c13] animate-tutorial-pulse'
                          : snap.bonusActive
                          ? 'border-cyan-400/80 bg-[#122645]/95 text-cyan-100 hover:border-cyan-300 hover:bg-[#19355d]'
                          : nextIsFinal
                          ? 'border-amber-400 bg-[#3a2210]/95 text-amber-100 hover:border-amber-300 hover:bg-[#4c2c13]'
                          : 'border-purple-400/70 bg-[#1c1440]/94 text-purple-100 hover:border-cyan-300 hover:bg-[#261c54]'
                      }`}
                    >
                      <span className="text-[11px] opacity-95">
                        {snap.bonusActive ? (
                          `Bonus ${snap.bonusWave + 1} of ${snap.bonusTotal} · ${wordsText}`
                        ) : nextIsFinal ? (
                          `Final Wave · ${wordsText}`
                        ) : isLastWord ? (
                          <>
                            Build first! Wave {nextWaveNum}
                            <span className="min-[1200px]:hidden">/</span>
                            <span className="hidden min-[1200px]:inline"> of </span>
                            {totalWaves} · {wordsText}
                          </>
                        ) : (
                          `Wave ${nextWaveNum} of ${totalWaves} · ${wordsText}`
                        )}
                      </span>
                      <span
                        className={`font-extrabold ${
                          nextIsFinal || isLastWord ? 'text-amber-300' : 'text-cyan-300'
                        }`}
                      >
                        Send now
                      </span>
                    </button>
                    {snap.bonusActive && (
                      <button
                        type="button"
                        onClick={onSealRift}
                        title="Finish level now (your win and stars are already saved)"
                        className="flex h-8 min-w-8 items-center gap-1 rounded-xl border-2 border-emerald-400/75 bg-emerald-950/85 px-2 min-[1200px]:px-2.5 text-xs font-extrabold text-emerald-200 hover:bg-emerald-900/90 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Finish
                      </button>
                    )}
                  </div>
                );
              }
              return (
                <div className="flex items-center gap-1 shrink-0">
                  <div
                    className={`flex h-8 items-center gap-1 min-[1200px]:gap-1.5 rounded-xl border-2 px-2 min-[1200px]:px-2.5 font-tabular text-[11px] min-[1200px]:text-xs font-bold shadow-md whitespace-nowrap shrink-0 ${
                      snap.bonusActive
                        ? 'border-cyan-400/80 bg-[#122645]/95 text-cyan-100'
                        : snap.finalWave
                        ? 'border-amber-400 bg-[#3a2210]/95 text-amber-200'
                        : 'border-fuchsia-400/75 bg-[#25113d]/94 text-fuchsia-100'
                    }`}
                  >
                    <span>
                      {snap.bonusActive
                        ? `Bonus ${snap.bonusWave} of ${snap.bonusTotal}`
                        : snap.finalWave
                        ? 'Final Wave'
                        : `Wave ${snap.wave} of ${totalWaves}`}
                    </span>
                    <span className="opacity-60">·</span>
                    <span>{snap.creaturesAlive} left</span>
                    {!snap.finalWave && !(snap.bonusActive && snap.bonusWave >= snap.bonusTotal) && (
                      <>
                        <span className="opacity-60">·</span>
                        <span className={snap.wordsUntilWave === 0 ? 'text-amber-300 font-extrabold' : 'text-cyan-200'}>
                          {snap.bonusActive ? (
                            <>
                              <span className="hidden min-[1200px]:inline">
                                Bonus {snap.bonusWave + 1} of {snap.bonusTotal} ·{' '}
                              </span>
                              {wordsText}
                            </>
                          ) : nextIsFinal ? (
                            `Final Wave · ${wordsText}`
                          ) : (
                            `Wave ${nextWaveNum} · ${wordsText}`
                          )}
                        </span>
                      </>
                    )}
                  </div>
                  {snap.bonusActive && snap.phase !== 'victory' && snap.phase !== 'done' && (
                    <button
                      type="button"
                      disabled={sealingOut}
                      onClick={onSealRift}
                      title="Finish level now (your win and stars are already saved)"
                      className="flex h-8 min-w-8 items-center gap-1 rounded-xl border-2 border-emerald-400/75 bg-emerald-950/85 px-2 min-[1200px]:px-2.5 text-xs font-extrabold text-emerald-200 hover:bg-emerald-900/90 hover:text-white disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Finish
                    </button>
                  )}
                </div>
              );
            })()}
          </div>

          {/* Right-aligned Utility Controls */}
          <div className="ml-auto flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onTogglePause}
              aria-label={snap.paused ? 'Resume' : 'Pause'}
              title={snap.paused ? 'Resume (P)' : 'Pause (P)'}
              className={`flex h-8 w-8 items-center justify-center rounded-xl border-2 shadow-md transition-colors cursor-pointer shrink-0 ${
                snap.paused
                  ? 'border-cyan-300 bg-cyan-500 text-slate-950'
                  : 'border-purple-400/60 bg-[#171232]/92 text-white hover:border-cyan-300'
              }`}
            >
              {snap.paused ? <Play className="h-3.5 w-3.5 fill-current" /> : <Pause className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={onCycleDifficulty}
              title={`Difficulty: ${DIFFICULTIES[snap.difficulty].label}. ${DIFFICULTIES[snap.difficulty].desc} Press to lower it. ${DIFFICULTY_TEXT.battleOnlyDown}`}
              className={`inline-flex h-8 min-w-8 items-center justify-center rounded-xl border-2 px-1.5 min-[1200px]:px-2 text-[11px] min-[1200px]:text-xs font-extrabold shadow-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                snap.difficulty === 'easy'
                  ? 'border-emerald-400/60 bg-emerald-950/75 text-emerald-200/80 opacity-65 hover:border-emerald-300/80'
                  : snap.difficulty === 'normal'
                  ? 'border-cyan-400/70 bg-[#132440]/92 text-cyan-200 hover:border-cyan-300'
                  : snap.difficulty === 'hard'
                  ? 'border-amber-400/80 bg-amber-950/80 text-amber-200 hover:border-amber-300'
                  : 'border-rose-400/85 bg-rose-950/85 text-rose-200 hover:border-rose-300'
              }`}
            >
              {DIFFICULTIES[snap.difficulty].shortLabel}
            </button>

            <button
              type="button"
              onClick={onToggleSpeed}
              title={
                snap.speed === 0.5
                  ? 'Battle speed: 0.5x (Half Speed). Click to switch to 1x.'
                  : snap.speed === 2
                  ? 'Battle speed: 2x (Fast). Click to switch to 0.5x.'
                  : 'Battle speed: 1x (Normal). Click to cycle 2x / 0.5x.'
              }
              className={`inline-flex h-8 min-w-8 items-center justify-center gap-0.5 rounded-xl border-2 px-1.5 min-[1200px]:px-2 font-tabular text-[11px] min-[1200px]:text-xs font-extrabold shadow-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                snap.speed === 2
                  ? 'border-amber-200 bg-amber-400 text-slate-950'
                  : snap.speed === 0.5
                  ? 'border-cyan-200 bg-cyan-400 text-slate-950'
                  : 'border-purple-400/60 bg-[#171232]/92 text-amber-200 hover:border-amber-300'
              }`}
            >
              <FastForward className="h-3 w-3 shrink-0" />
              <span>{snap.speed}x</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open Settings"
              title="Settings"
              className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-purple-400/60 bg-[#171232]/92 text-slate-200 hover:border-cyan-300 hover:text-white shadow-md cursor-pointer shrink-0"
            >
              <Settings className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={onExitToTitle}
              aria-label="Stop Game and Return to Title"
              title="Stop game and return to title"
              className="inline-flex h-8 min-w-8 items-center justify-center gap-1 rounded-xl border-2 border-rose-400/75 bg-[#2a1228]/95 px-2 min-[1200px]:px-2.5 text-[11px] min-[1200px]:text-xs font-extrabold text-rose-100 hover:border-rose-300 hover:bg-rose-500/30 hover:text-white shadow-md cursor-pointer whitespace-nowrap shrink-0"
            >
              <Square className="h-3 w-3 fill-current shrink-0" />
              <span>Stop</span>
            </button>
          </div>

          {/* Teacher / Builder Mode Badge (sits inline on wide screens, wraps cleanly without overlapping on compact screens) */}
          {teacherMode && (
            <div className="flex h-8 items-center overflow-hidden rounded-xl bg-amber-950/90 ring-2 ring-inset ring-amber-400/85 text-[11px] font-bold text-amber-200 shadow-md whitespace-nowrap shrink-0">
              <span className="px-2">{builderMode ? 'Builder Mode on' : 'Teacher Mode on'}</span>
              {onTurnOffTeacherMode && (
                <button
                  type="button"
                  onClick={() => {
                    sound.sfx('tap');
                    onTurnOffTeacherMode();
                  }}
                  className="flex h-8 min-w-8 items-center justify-center bg-amber-400 px-2 text-[10px] font-extrabold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Turn off
                </button>
              )}
            </div>
          )}
        </div>

        {/* Subtle Toast Banner (hidden while spotlight tutorial or defender popover is open so they never stack) */}
        {toast && !tutorialActive && !snap.selectedDef && (
          <div className="pointer-events-auto mx-auto hidden md:flex max-w-md items-center gap-2 rounded-xl border border-cyan-400/50 bg-[#14102e]/92 px-3 py-1 text-xs font-medium text-cyan-100 shadow-lg">
            <button
              type="button"
              onClick={() => sound.speakNarration('hud-toast', toast)}
              className="text-cyan-300 hover:text-white cursor-pointer shrink-0"
              aria-label="Hear message"
            >
              <Volume2 className="h-3.5 w-3.5" />
            </button>
            <span className="truncate">{toast}</span>
          </div>
        )}
      </div>

      {/* Fly-In & Dissolve Wave / Level Start Announcement */}
      {waveBanner && (
        <div
          key={waveBanner.id}
          className="pointer-events-none absolute left-1/2 top-[34%] z-30 animate-wave-announce"
        >
          <div
            className={`rounded-2xl border-2 px-8 py-3.5 text-center shadow-[0_12px_40px_rgba(0,0,0,0.65)] ${
              waveBanner.accent === 'magenta'
                ? 'border-fuchsia-300 bg-[#210f3d]/94'
                : waveBanner.accent === 'amber'
                ? 'border-amber-300 bg-[#2b1a0c]/94'
                : 'border-cyan-300 bg-[#12193b]/94'
            }`}
          >
            <div className="font-display text-2xl sm:text-3xl font-extrabold tracking-widest text-white drop-shadow">
              {waveBanner.title}
            </div>
            <div
              className={`mt-1 text-xs sm:text-sm font-bold ${
                waveBanner.accent === 'magenta'
                  ? 'text-fuchsia-200'
                  : waveBanner.accent === 'amber'
                  ? 'text-amber-200'
                  : 'text-cyan-200'
              }`}
            >
              {waveBanner.subtitle}
            </div>
          </div>
        </div>
      )}

      {/* Paused Banner (Rune Forge stays open!) */}
      {snap.paused && (
        <div className="pointer-events-auto absolute left-1/2 top-28 z-20 flex -translate-x-1/2 items-center gap-4 rounded-xl border-2 border-cyan-400/80 bg-[#151030]/96 px-5 py-2.5 shadow-2xl">
          <span className="text-xs sm:text-sm font-bold text-white">
            Battle paused. The Rune Forge stays open.
          </span>
          <button
            type="button"
            onClick={onTogglePause}
            className="rounded-lg bg-cyan-400 px-3 py-1 text-xs font-extrabold text-slate-950 hover:bg-cyan-300 cursor-pointer whitespace-nowrap"
          >
            Resume
          </button>
        </div>
      )}

      {/* Left-Side Kill Crystal Speedometer Gauge */}
      {snap.waveKillCap > 0 && (
        <KillCrystalGauge
          earned={snap.waveKillCrystals}
          cap={snap.waveKillCap}
          calm={Boolean(reducedMotion || focusMode)}
        />
      )}

      {/* Compact Bottom-Left Bar: Placement Skill Ladder in Basic Training, or Rift Locks in Campaign */}
      {level.isPlacement && placementRun ? (
        <div
          data-tut="locks"
          className="pointer-events-auto absolute bottom-2 left-2 z-20 flex max-w-[calc(100%-16px)] items-center gap-1.5 overflow-x-auto rounded-xl border-2 border-emerald-400/70 bg-[#121a2d]/95 px-2.5 py-1.5 shadow-xl transition-all"
        >
          <div className="flex flex-col items-center justify-center gap-0.5 pr-1.5 border-r border-emerald-500/35 text-[9px] font-extrabold tracking-wider text-emerald-200 uppercase shrink-0">
            <Sparkles className="h-3 w-3 text-emerald-300" />
            <span>Tiers</span>
          </div>
          <div className="flex items-center gap-1">
            {PLACEMENT_STAGES.map((st, idx) => {
              const res = placementRun.stageResults[idx];
              const isCurrent = !placementRun.settled && idx === placementRun.stageIdx;
              const isPassed = res?.status === 'passed';
              const isPlacedHere = res?.status === 'placed_here';
              return (
                <div
                  key={st.id}
                  title={`${st.label}${isPassed ? ' (Cleared)' : isPlacedHere ? ' (Starting skill)' : isCurrent ? ` (Testing: ${placementRun.wordIdx}/${st.probeWords.length})` : ''}`}
                  className={`flex items-center gap-1 rounded-lg border px-1.5 py-1 text-[10px] font-bold whitespace-nowrap transition-colors ${
                    isPassed
                      ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-100'
                      : isPlacedHere
                      ? 'border-amber-400/80 bg-amber-500/20 text-amber-100'
                      : isCurrent
                      ? 'border-cyan-300 bg-cyan-500/25 text-white shadow-[0_0_10px_rgba(56,224,255,0.35)]'
                      : 'border-slate-700/80 bg-[#0d1222]/85 text-slate-400'
                  }`}
                >
                  {isPassed && <Check className="h-2.5 w-2.5 text-emerald-300 shrink-0" />}
                  <span>{st.shortLabel}</span>
                  {isCurrent && (
                    <span className="font-tabular text-cyan-200">
                      {placementRun.wordIdx}/{st.probeWords.length}
                    </span>
                  )}
                  {isPlacedHere && <span className="text-amber-300">Start</span>}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div
          data-tut="locks"
          className={`pointer-events-auto absolute bottom-2 left-2 z-20 flex items-center gap-2 rounded-xl border-2 bg-[#161030]/94 px-2.5 py-1.5 shadow-xl transition-all ${
            lockBonusFlash
              ? 'border-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.55)]'
              : 'border-purple-500/75'
          }`}
        >
          {lockBonusFlash && (
            <div className="pointer-events-none absolute -top-8 left-2 flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-400 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-950 shadow-[0_0_18px_rgba(251,191,36,0.75)] animate-bounce">
              <Gem className="h-3.5 w-3.5 text-slate-950 fill-cyan-300" />
              <span>Lock Sealed! +{lockBonusFlash.amount} Crystals</span>
            </div>
          )}
          {teacherMode ? (
            <button
              type="button"
              onClick={() => onClearLocks()}
              title={`Seal each Rift Lock for +${FORGE_CONFIG.lockBonus} bonus crystals. Click to clear all Level ${level.num} Rift Locks.`}
              className="flex flex-col items-center justify-center gap-0.5 pr-1.5 border-r border-purple-500/40 text-[9px] font-extrabold tracking-wider text-purple-200 uppercase hover:text-rose-200 cursor-pointer transition-colors shrink-0"
            >
              <Lock className="h-3 w-3 text-cyan-300" />
              <span>Locks</span>
            </button>
          ) : (
            <div
              title={`Seal each Rift Lock for +${FORGE_CONFIG.lockBonus} bonus crystals.`}
              className="flex flex-col items-center justify-center gap-0.5 pr-1.5 border-r border-purple-500/40 text-[9px] font-extrabold tracking-wider text-purple-200 uppercase shrink-0"
            >
              <Lock className="h-3 w-3 text-cyan-300" />
              <span>Locks</span>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            {locks.map((lk, idx) => {
              const st = getLockStyle(lk.vowel, idx);
              const fillCount = lk.done ? lk.need : Math.min(lk.need, lk.recentCorrect);
              const shortTag = level.lockNames?.[lk.vowel]?.shortLabel || getPatternRule(lk.vowel).shortLabel || lk.vowel; // S-478
              const justSealed = Boolean(lockBonusFlash?.patterns.includes(lk.vowel));
              const statusContent = (
                <>
                  <div className="flex items-center gap-0.5 font-tabular text-[10px] font-extrabold leading-none text-slate-200 group-hover:text-rose-200">
                    {lk.done ? (
                      <>
                        <Lock className={`h-2.5 w-2.5 ${st.icon} group-hover:text-rose-300`} />
                        <span className={st.icon}>Done</span>
                      </>
                    ) : (
                      <span>
                        {fillCount}/{lk.need}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-[2px]">
                    {Array.from({ length: lk.need }).map((_, i) => (
                      <div
                        key={i}
                        className={`h-1.5 ${lk.need > 6 ? 'w-1' : 'w-1.5'} rounded-[1px] border ${
                          i < fillCount ? st.filled : 'border-purple-700/80 bg-[#0d0920]'
                        }`}
                      />
                    ))}
                  </div>
                </>
              );
              return (
                <div
                  key={lk.vowel}
                  className={`flex items-center gap-1 rounded-lg border px-1.5 py-1 transition-all ${
                    justSealed
                      ? 'border-amber-300 bg-amber-400/20 shadow-[0_0_14px_rgba(251,191,36,0.55)]'
                      : 'border-purple-500/35 bg-[#0e0a22]/85'
                  }`}
                >
                  {/* Tappable pattern label to hear the phoneme */}
                  <button
                    type="button"
                    onClick={() => sound.speakPhoneme(shortTag)}
                    title={`Tap to hear ${lk.label}`}
                    className={`flex h-5 min-w-5 px-1 text-[11px] items-center justify-center rounded-md border font-reading font-extrabold transition-colors cursor-pointer ${st.btn}`}
                  >
                    {shortTag}
                  </button>

                  {/* Status + compact horizontal pip bar (clickable to clear in Teacher Mode only) */}
                  {teacherMode ? (
                    <button
                      type="button"
                      onClick={() => onClearLocks(lk.vowel)}
                      title={
                        lk.done
                          ? `${lk.label} locked (+${FORGE_CONFIG.lockBonus} crystals awarded)! Click to clear only this lock on Level ${level.num}`
                          : `${lk.label}: ${fillCount}/${lk.need} (+${FORGE_CONFIG.lockBonus} crystals when locked). Click to clear on Level ${level.num}`
                      }
                      className="group flex flex-col items-start gap-0.5 rounded px-0.5 hover:bg-rose-500/20 cursor-pointer transition-colors"
                    >
                      {statusContent}
                    </button>
                  ) : (
                    <div
                      title={
                        lk.done
                          ? `${lk.label} locked (+${FORGE_CONFIG.lockBonus} crystals awarded)`
                          : `${lk.label}: ${fillCount}/${lk.need} (+${FORGE_CONFIG.lockBonus} crystals when locked)`
                      }
                      className="flex flex-col items-start gap-0.5 rounded px-0.5"
                    >
                      {statusContent}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Testing utility: one-click Clear Level Locks reset (Teacher Mode only) */}
          {teacherMode && (
            <button
              type="button"
              onClick={() => onClearLocks()}
              title={`Reset only Level ${level.num} Rift Locks to 0`}
              className="inline-flex h-7 items-center justify-center gap-1 rounded-lg border border-rose-400/55 bg-rose-950/55 px-2 text-[10px] font-bold text-rose-200 hover:border-rose-300 hover:bg-rose-500/25 hover:text-white cursor-pointer shrink-0"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Clear</span>
            </button>
          )}
        </div>
      )}

      {/* Compact Bottom-Right Background Music Mute Toggle */}
      {onToggleMusicMute && (
        <button
          type="button"
          onClick={onToggleMusicMute}
          aria-label={musicMuted ? 'Unmute background music' : 'Mute background music'}
          title={musicMuted ? 'Background music muted (click to unmute)' : 'Mute background music'}
          className={`pointer-events-auto absolute bottom-2 right-2 z-20 flex h-8 w-8 items-center justify-center rounded-xl border-2 shadow-xl transition-colors cursor-pointer ${
            musicMuted
              ? 'border-slate-500/75 bg-[#141024]/94 text-slate-400 hover:border-cyan-300 hover:text-white'
              : 'border-cyan-400/75 bg-[#161030]/94 text-cyan-200 hover:border-cyan-300 hover:text-white'
          }`}
        >
          <Music className="h-3.5 w-3.5" />
          {musicMuted && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute h-[2px] w-5 -rotate-45 rounded-full bg-rose-400"
            />
          )}
        </button>
      )}

      {/* Placed Defender Upgrade / Specialty / Sell Popover (kept safely inside battlefield viewport) */}
      {snap.selectedDef && selectedDefCfg && (() => {
        const isSpecialtyPicker = snap.selectedDef.level === 3 && !snap.selectedDef.spec;
        const placeBelow = snap.selectedDef.screenY < 290;
        const sideRight = snap.selectedDef.screenX < 380;
        const popoverStyle: React.CSSProperties = isSpecialtyPicker
          ? {
              left: `clamp(152px, ${Math.round(
                snap.selectedDef.screenX + (sideRight ? 175 : -175)
              )}px, calc(100% - 152px))`,
              top: '50%',
            }
          : {
              left: `clamp(142px, ${Math.round(snap.selectedDef.screenX)}px, calc(100% - 142px))`,
              top: placeBelow
                ? `clamp(52px, ${Math.round(snap.selectedDef.screenY + 26)}px, calc(100% - 255px))`
                : `clamp(255px, ${Math.round(snap.selectedDef.screenY - 22)}px, calc(100% - 14px))`,
            };
        return (
          <div
            data-tut="defender-popup"
            style={popoverStyle}
            className={`pointer-events-auto absolute z-40 ${
              isSpecialtyPicker ? 'w-72 -translate-y-1/2 max-h-[calc(100%-84px)]' : 'w-64 max-h-[calc(100%-64px)]'
            } -translate-x-1/2 ${
              !isSpecialtyPicker && !placeBelow ? '-translate-y-full' : ''
            } overflow-y-auto rounded-2xl border-2 border-cyan-400/85 bg-[#151030]/98 p-2.5 shadow-2xl text-slate-100`}
          >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-sm font-extrabold text-white">
                {snap.selectedDef.spec
                  ? selectedDefCfg.spec[snap.selectedDef.spec].name
                  : selectedDefCfg.name}
              </div>
              <div className="text-xs font-semibold text-cyan-300">
                {snap.selectedDef.spec ? 'Specialty Mastered' : `Level ${snap.selectedDef.level} of 3`}
              </div>
              {(() => {
                const trackKind = getDefenderTrackingKind(snap.selectedDef.type);
                const label =
                  trackKind === 'slowed' ? 'Slow' : trackKind === 'held' ? 'Stop' : 'Kills';
                const count =
                  trackKind === 'kills'
                    ? snap.selectedDef.kills
                    : snap.selectedDef.supportCount;
                return (
                  <div className="mt-0.5 font-tabular text-xs font-extrabold text-amber-300">
                    {label} {count}
                  </div>
                );
              })()}
              {spanishCaptions && (() => {
                const esDef = SPANISH_DEFENDERS[snap.selectedDef.type];
                const esTitle = snap.selectedDef.spec
                  ? esDef.spec[snap.selectedDef.spec].nameEs
                  : esDef.nameEs;
                const esDesc = snap.selectedDef.spec
                  ? esDef.spec[snap.selectedDef.spec].descEs
                  : esDef.descEs;
                return (
                  <div className="mt-0.5 text-[10px] leading-snug text-cyan-200/90">
                    <span className="font-bold text-cyan-100">{esTitle}:</span> {esDesc}
                  </div>
                );
              })()}
            </div>
            <button
              type="button"
              onClick={onClosePopup}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {['archer', 'lens', 'ember', 'tesla', 'rail', 'acid', 'foam', 'flak', 'flame', 'harpoon', 'laser', 'mortar', 'cryo', 'rocket', 'prism', 'plasma', 'drone', 'radar', 'missile', 'orbital', 'arclance', 'gammaray', 'ion', 'phasesniper', 'photon', 'photonspire', 'starfall', 'nova', 'fortress'].includes(snap.selectedDef.type) && (
            <div className="mt-2 rounded-xl border border-cyan-500/30 bg-slate-950/70 p-1.5">
              <div className="mb-1 flex items-center justify-between px-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                <span className="inline-flex items-center gap-1 text-cyan-200">
                  <Crosshair className="h-3 w-3 text-cyan-400" />
                  Target
                </span>
                {spanishCaptions && (
                  <span className="font-semibold normal-case tracking-normal text-cyan-300/90">
                    Objetivo
                  </span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-1">
                {TARGET_PRIORITY_OPTIONS.map((opt) => {
                  const active = snap.selectedDef!.targetMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSetTargetMode(opt.id)}
                      className={`rounded-lg px-1.5 py-1 text-center text-[11px] font-extrabold transition-colors cursor-pointer ${
                        active
                          ? 'bg-cyan-400 text-slate-950 shadow-[0_0_12px_rgba(56,224,255,0.45)]'
                          : 'bg-slate-900/90 text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <div>{opt.label}</div>
                      {spanishCaptions && (
                        <div
                          className={`text-[9px] font-semibold leading-tight ${
                            active ? 'text-slate-900/85' : 'text-cyan-300/80'
                          }`}
                        >
                          {opt.labelEs}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-2 space-y-1.5">
            {nextUpCost !== null && (
              <button
                type="button"
                disabled={snap.crystals < nextUpCost}
                onClick={() => onUpgrade()}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-extrabold transition-colors ${
                  snap.crystals >= nextUpCost
                    ? 'bg-cyan-400 text-slate-950 hover:bg-cyan-300 cursor-pointer'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <TrendingUp className="h-3.5 w-3.5" />
                  Upgrade to Lv {snap.selectedDef.level + 1}
                </span>
                <span className="font-tabular">{nextUpCost}</span>
              </button>
            )}

            {isSpecialtyPicker && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-amber-300">Pick a specialty:</div>
                {(['a', 'b'] as const).map((spKey) => {
                  const sp = selectedDefCfg.spec[spKey];
                  // S-144 reward rule: a locked specialty shows "Opens in World 4" and cannot be picked (look: AI Studio may restyle).
                  const opens = specOpensLabel(level, snap.selectedDef!.type, spKey);
                  const afford = !opens && snap.crystals >= sp.cost;
                  return (
                    <button
                      key={spKey}
                      type="button"
                      disabled={!afford}
                      onClick={() => onUpgrade(spKey)}
                      className={`w-full rounded-xl border p-2 text-left transition-colors ${
                        afford
                          ? 'border-amber-400/70 bg-amber-500/15 hover:bg-amber-500/25 cursor-pointer'
                          : 'border-slate-800 bg-slate-900/60 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-white">
                        <span>{sp.name}</span>
                        <span className="font-tabular text-amber-300">{opens ?? sp.cost}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-300 leading-snug">{sp.desc}</p>
                      {spanishCaptions && (
                        <p className="mt-0.5 text-[10px] text-cyan-200/90 leading-snug">
                          <span className="font-semibold text-cyan-100">
                            {SPANISH_DEFENDERS[snap.selectedDef!.type].spec[spKey].nameEs}:
                          </span>{' '}
                          {SPANISH_DEFENDERS[snap.selectedDef!.type].spec[spKey].descEs}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={onSell}
              className="flex w-full items-center justify-between rounded-xl border border-rose-500/50 bg-rose-500/12 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/22 cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Trash2 className="h-3.5 w-3.5" />
                Sell Defender
              </span>
              <span className="font-tabular">+{Math.round(snap.selectedDef.spent * 0.7)}</span>
            </button>
          </div>
        </div>
        );
      })()}

      {/* Victory Milestone Choice Overlay (Banked win + optional +3 Bonus Surge Waves) */}
      {snap.phase === 'milestone' && (
        <div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-[#070a14]/75 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-2xl border-2 border-cyan-400/80 bg-[#120d26]/98 p-6 text-center shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
            <VictoryStarRow
              stars={snap.milestoneStars}
              calmMotion={calmMotion}
              sizeClass="h-9 w-9"
            />

            <div className="mt-2.5 text-xs font-bold uppercase tracking-wider text-cyan-300">
              Level {level.num}: {level.name}
            </div>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-white">
              Rift Sealed!
            </h2>
            <p className="mt-2 font-reading text-sm text-slate-200 leading-relaxed">
              Your win and stars are locked in. Seal the Rift to finish now, or test your towers
              against {snap.bonusTotal} tougher bonus waves for extra reading practice.
            </p>
            {spanishCaptions && (
              <p className="mt-1.5 font-reading text-xs text-cyan-200/95 leading-relaxed">
                Tu victoria y tus estrellas ya están guardadas. Sella la grieta para terminar o
                prueba {snap.bonusTotal} oleadas extra para seguir practicando.
              </p>
            )}

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                disabled={sealingOut}
                onClick={onSealRift}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-3 text-sm font-extrabold text-slate-950 hover:bg-cyan-300 disabled:opacity-60 transition-colors cursor-pointer disabled:cursor-default"
              >
                <Shield className="h-4 w-4" />
                Seal the Rift & Finish Level
              </button>

              {snap.bonusTotal > 0 && (
                <button
                  type="button"
                  disabled={sealingOut}
                  onClick={onStartBonusSurge}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-amber-400/75 bg-amber-500/15 px-4 py-2.5 text-sm font-extrabold text-amber-200 hover:bg-amber-500/25 hover:text-white disabled:opacity-60 transition-colors cursor-pointer disabled:cursor-default"
                >
                  <Flame className="h-4 w-4 text-amber-300" />
                  Bonus Surge: Survive +{snap.bonusTotal} Waves
                </button>
              )}
            </div>

            {snap.bonusTotal > 0 && (
              <p className="mt-3 text-[11px] text-slate-400">
                Your victory and stars stay saved even if the Anchor falls during Bonus Surge.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Victory Finish Celebration Panel (Final Wave without Bonus Surge, or Bonus Surge cleared) */}
      {snap.phase === 'victory' && snap.victoryReady && (
        <div
          data-testid="victory-panel"
          className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-[#070a14]/75 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-md rounded-2xl border-2 border-cyan-400/80 bg-[#120d26]/98 p-6 text-center shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
            <VictoryStarRow
              stars={snap.milestoneStars}
              calmMotion={calmMotion}
              sizeClass="h-11 w-11"
            />

            <div className="mt-3 text-xs font-bold uppercase tracking-wider text-cyan-300">
              Level {level.num}: {level.name}
            </div>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-white">
              Rift Sealed!
            </h2>
            {spanishCaptions && (
              <div className="mt-1 font-display text-base font-bold text-cyan-200">
                ¡Grieta sellada!
              </div>
            )}

            <div className="mt-6">
              <button
                type="button"
                disabled={sealingOut}
                onClick={onSealRift}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3.5 text-base font-extrabold text-slate-950 hover:bg-cyan-300 disabled:opacity-60 transition-colors cursor-pointer disabled:cursor-default"
              >
                {spanishCaptions ? 'Continue · Continuar' : 'Continue'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

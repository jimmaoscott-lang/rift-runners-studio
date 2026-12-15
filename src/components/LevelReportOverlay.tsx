import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronRight,
  Cog,
  EyeOff,
  Flame,
  Map as MapIcon,
  RotateCcw,
  Sparkles,
  Star,
  Volume2,
} from 'lucide-react';
import {
  CREATURES,
  CreatureType,
  DEFENDERS,
  DefenderType,
  DIFFICULTIES,
  DifficultyId,
  LevelConfig,
  LEVELS,
} from '../data/level1';
import { GameSpriteBank, loadGameSprites } from '../game/sprites';
import { sound } from '../lib/audio';
import {
  computeThenAndNow,
  getDefenderTrackingKind,
  PatternLockStatus,
  PlacementReport,
  StoredProgress,
  WeaponSourceId,
  WeaponTrackingKind,
} from '../lib/metrics';
import { cogLine, lastBattleShopResult, rareBannerText } from '../lib/shop';
import { BattleEndData } from './ResultsScreen';
import { CreaturePortraitCanvas, RiftIntelModal } from './RiftIntelModal';
import { ForgeStats } from './RuneForgePanel';

interface LevelReportOverlayProps {
  level: LevelConfig;
  difficulty: DifficultyId;
  result: BattleEndData;
  forgeStats: ForgeStats;
  progress: StoredProgress;
  locks: PatternLockStatus[];
  placementReport?: PlacementReport | null;
  defenderThumbs: Partial<Record<DefenderType, string>>;
  spanishCaptions: boolean;
  readIntelAloud: boolean;
  onNext: () => void;
  onMap: () => void;
  onPlayAgain: () => void;
  onHideReport: () => void;
}

interface WeaponReportRow {
  id: WeaponSourceId;
  name: string;
  count: number;
  kind: WeaponTrackingKind;
}

interface LeakedCreatureRow {
  type: CreatureType;
  name: string;
  count: number;
}

const TRACKING_LABEL: Record<WeaponTrackingKind, string> = {
  kills: 'Kills',
  slowed: 'Slow',
  held: 'Stop',
};

function getWeaponName(id: WeaponSourceId): string {
  if (id === 'meteor') return 'Meteor';
  if (id === 'megaForge') return 'Mega Forge';
  return DEFENDERS[id]?.name || id;
}

function getWeaponTrackingKind(id: WeaponSourceId): WeaponTrackingKind {
  if (id === 'meteor' || id === 'megaForge') return 'kills';
  return getDefenderTrackingKind(id);
}

export const LevelReportOverlay: React.FC<LevelReportOverlayProps> = ({
  level,
  difficulty,
  result,
  forgeStats,
  progress,
  locks,
  placementReport = null,
  defenderThumbs,
  spanishCaptions,
  readIntelAloud,
  onNext,
  onMap,
  onPlayAgain,
  onHideReport,
}) => {
  const [sprites, setSprites] = useState<GameSpriteBank | null>(null);
  const [intelCreature, setIntelCreature] = useState<CreatureType | null>(null);

  // Never play narrator audio on the Level Report screen
  useEffect(() => {
    sound.stopSpeaking();
    return () => {
      sound.stopSpeaking();
    };
  }, []);

  useEffect(() => {
    let alive = true;
    loadGameSprites()
      .then((bank) => {
        if (alive) setSprites(bank);
      })
      .catch(() => {
        // Fallback portrait circles handle missing sprites cleanly
      });
    return () => {
      alive = false;
    };
  }, []);

  const weaponRows = useMemo<WeaponReportRow[]>(() => {
    const killsMap = result.combatStats?.killsByWeapon || {};
    const supportMap = result.combatStats?.supportByWeapon || {};
    const byId = new Map<WeaponSourceId, WeaponReportRow>();

    for (const [rawId, rawCount] of Object.entries(killsMap)) {
      const count = Number(rawCount) || 0;
      if (count <= 0) continue;
      const id = rawId as WeaponSourceId;
      byId.set(id, {
        id,
        name: getWeaponName(id),
        count,
        kind: 'kills',
      });
    }

    for (const [rawId, rawCount] of Object.entries(supportMap)) {
      const count = Number(rawCount) || 0;
      if (count <= 0) continue;
      const id = rawId as DefenderType;
      byId.set(id, {
        id,
        name: getWeaponName(id),
        count,
        kind: getWeaponTrackingKind(id),
      });
    }

    // Include placed defenders that did not yet score (e.g., placed late before a loss)
    for (const defId of result.placedDefenders || []) {
      if (!byId.has(defId)) {
        byId.set(defId, {
          id: defId,
          name: getWeaponName(defId),
          count: 0,
          kind: getWeaponTrackingKind(defId),
        });
      }
    }

    return Array.from(byId.values()).sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name)
    );
  }, [result.combatStats, result.placedDefenders]);

  const leakedRows = useMemo<LeakedCreatureRow[]>(() => {
    const leakedMap = result.combatStats?.leakedByCreature || {};
    const rows: LeakedCreatureRow[] = [];
    for (const [rawType, rawCount] of Object.entries(leakedMap)) {
      const count = Number(rawCount) || 0;
      if (count <= 0) continue;
      const type = rawType as CreatureType;
      rows.push({
        type,
        name: CREATURES[type]?.name || type,
        count,
      });
    }
    return rows.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [result.combatStats]);

  const hasLeaks = leakedRows.length > 0;
  const growth = useMemo(() => computeThenAndNow(progress, level.vowels), [progress, level.vowels]);
  const firstTryPct =
    forgeStats.forged > 0 ? Math.round((forgeStats.firstTry / forgeStats.forged) * 100) : 0;

  const isPlacementResult = Boolean(level.isPlacement && placementReport);
  const recommendedLevel = placementReport ? LEVELS[placementReport.recommendedLevelId] : null;
  const recommendedLabel = recommendedLevel
    ? `Level ${recommendedLevel.num}: ${recommendedLevel.name}`
    : 'Level 1';

  const difficultyLabel = DIFFICULTIES[difficulty]?.label || 'Normal';
  const metaLine = level.isPlacement
    ? `Basic Training · ${difficultyLabel}`
    : `${level.worldName} · Level ${level.num}: ${level.name} · ${difficultyLabel}`;
  const shopOn = progress.settings.skinShop !== false;
  const shopResult = shopOn ? lastBattleShopResult() : null;
  const awardLine = shopResult?.award ? cogLine(shopResult.award) : '';
  const rareBanners = shopResult?.banners || [];

  const biomeFallbackBg =
    level.worldId === 'w2'
      ? 'bg-[#1c1210]'
      : level.worldId === 'w3'
      ? 'bg-[#0e1c2b]'
      : level.worldId === 'w4'
      ? 'bg-[#0b252b]'
      : level.worldId === 'w5'
      ? 'bg-[#1f1614]'
      : 'bg-[#13291b]';

  return (
    <div
      data-testid="level-report"
      className={`relative flex h-full w-full flex-col overflow-hidden ${biomeFallbackBg} text-slate-100`}
    >
      {/* Frozen battlefield still image with all placed towers */}
      {result.frozenBattlefieldUrl && (
        <img
          src={result.frozenBattlefieldUrl}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover select-none"
        />
      )}

      {/* Single ~70% dark see-through scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#060913]/70"
      />

      {/* Solid report cards layered cleanly on top */}
      <div className="relative z-10 flex h-full w-full flex-col">
        <div className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-4 py-4 sm:px-6 sm:py-6">
          <div className="my-auto flex w-full max-w-4xl flex-col gap-4">
          {/* Header Banner Card (Solid) */}
          <header className="rounded-2xl border border-slate-700 bg-[#0f172a] px-5 py-4 shadow-2xl">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h1
                    className={`font-display text-3xl sm:text-4xl font-extrabold tracking-tight leading-none ${
                      result.win ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {result.win ? 'You win!' : 'Try again!'}
                  </h1>

                  {result.win && !level.isPlacement && (
                    <div className="flex items-center gap-1" aria-label={`${result.stars} stars`}>
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`h-7 w-7 ${
                            n <= result.stars
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
                <div className="mt-2 font-reading text-sm sm:text-base font-semibold text-slate-200">
                  {metaLine}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  sound.sfx('tap');
                  onHideReport();
                }}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl border-2 border-slate-400 bg-[#1c2848] px-4 py-2.5 font-display text-sm sm:text-base font-extrabold text-white shadow-lg transition-colors hover:border-amber-300 hover:bg-[#253661] cursor-pointer whitespace-nowrap"
              >
                <EyeOff className="h-5 w-5 text-amber-300 shrink-0" />
                <span>Hide report</span>
              </button>
            </div>
          </header>

          {/* S-215: Cogs earned line and rare skin banner(s), hidden when Skin shop is off */}
          {awardLine && (
            <div
              data-testid="battle-cog-line"
              className="flex items-center justify-between gap-3 rounded-2xl border border-amber-400/55 bg-[#17130d] px-5 py-3 shadow-xl"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <Cog className="h-5 w-5 shrink-0 text-amber-400" aria-hidden="true" />
                <span className="font-reading text-base font-bold text-amber-100 tabular-nums">
                  {awardLine}
                </span>
              </div>
              <button
                type="button"
                onClick={() => sound.speakUI('report-cogs', awardLine, 'en')}
                aria-label={`Read ${awardLine} aloud`}
                title="Read aloud"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-400/45 bg-slate-900/90 text-amber-200 transition-colors hover:border-amber-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 cursor-pointer"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {rareBanners.map((skinId) => {
            const bannerText = rareBannerText(skinId);
            return (
              <div
                key={skinId}
                data-testid={`rare-banner-${skinId}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-violet-400/65 bg-[#191230] px-5 py-3.5 shadow-xl"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Sparkles className="h-5 w-5 shrink-0 text-violet-300" aria-hidden="true" />
                  <span className="font-reading text-base font-bold text-violet-100">
                    {bannerText}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => sound.speakUI(`report-rare-${skinId}`, bannerText, 'en')}
                  aria-label={`Read ${bannerText} aloud`}
                  title="Read aloud"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-violet-400/50 bg-slate-900/90 text-violet-200 transition-colors hover:border-violet-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 cursor-pointer"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            );
          })}

          {/* Main Combat Report Cards: Left "This level", Right "Got past" (only when leaks > 0) */}
          <div
            className={`grid gap-4 ${
              hasLeaks ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {/* Left Card: This level */}
            <section className="flex flex-col rounded-2xl border border-slate-700 bg-[#0f172a] p-4 sm:p-5 shadow-2xl">
              <h2 className="font-display text-lg font-extrabold text-cyan-300">
                This level
              </h2>

              {weaponRows.length === 0 ? (
                <div className="mt-3 rounded-xl border border-slate-800 bg-[#162038] px-4 py-5 text-center font-reading text-base font-bold text-slate-400">
                  None
                </div>
              ) : (
                <div
                  className={`mt-3 grid gap-2.5 ${
                    !hasLeaks && weaponRows.length >= 4
                      ? 'grid-cols-1 sm:grid-cols-2'
                      : 'grid-cols-1'
                  }`}
                >
                  {weaponRows.map((row) => {
                    const thumb =
                      row.id !== 'meteor' && row.id !== 'megaForge'
                        ? defenderThumbs[row.id]
                        : undefined;
                    const labelColor =
                      row.kind === 'slowed'
                        ? 'text-sky-300'
                        : row.kind === 'held'
                        ? 'text-amber-300'
                        : 'text-cyan-300';

                    return (
                      <div
                        key={row.id}
                        className="flex items-center gap-3 rounded-xl border border-slate-700/80 bg-[#162038] px-3 py-2.5"
                      >
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-[#0b1122]">
                          {thumb ? (
                            <img
                              src={thumb}
                              alt=""
                              aria-hidden="true"
                              className="h-9 w-9 object-contain"
                            />
                          ) : row.id === 'meteor' ? (
                            <Flame className="h-6 w-6 text-orange-400" />
                          ) : row.id === 'megaForge' ? (
                            <Sparkles className="h-6 w-6 text-cyan-300" />
                          ) : (
                            <div className="h-7 w-7 rounded bg-slate-700" />
                          )}
                        </div>

                        <span className="min-w-0 flex-1 truncate font-reading text-sm font-bold text-slate-200">
                          {row.name}
                        </span>

                        <div className="flex items-baseline gap-1.5 shrink-0">
                          <span className="font-tabular text-2xl sm:text-3xl font-extrabold leading-none text-white">
                            {row.count}
                          </span>
                          <span
                            className={`text-xs font-extrabold uppercase tracking-wide ${labelColor}`}
                          >
                            {TRACKING_LABEL[row.kind]}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Right Card: Got past (ONLY if at least one creature reached the anchor) */}
            {hasLeaks && (
              <section className="flex flex-col rounded-2xl border border-rose-500/50 bg-[#0f172a] p-4 sm:p-5 shadow-2xl">
                <h2 className="font-display text-lg font-extrabold text-rose-300">
                  Got past
                </h2>

                <div className="mt-3 flex flex-col gap-2.5">
                  {leakedRows.map((row) => (
                    <button
                      key={row.type}
                      type="button"
                      onClick={() => {
                        sound.sfx('tap');
                        setIntelCreature(row.type);
                      }}
                      className="flex w-full items-center gap-3 rounded-xl border border-rose-500/40 bg-[#1a152e] px-3 py-2.5 text-left transition-colors hover:border-rose-300 hover:bg-[#251d42] cursor-pointer"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-rose-500/30 bg-[#0c091c]">
                        <CreaturePortraitCanvas
                          type={row.type}
                          size={42}
                          sprites={sprites}
                        />
                      </div>

                      <span className="min-w-0 flex-1 truncate font-reading text-sm font-bold text-white">
                        {row.name}
                      </span>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-tabular text-2xl sm:text-3xl font-extrabold leading-none text-rose-300">
                          {row.count}
                        </span>
                        <ChevronRight className="h-4 w-4 text-rose-300/80" />
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Existing Mastery Summary Card (Solid, short words only, no sentences) */}
          <section className="rounded-2xl border border-slate-700 bg-[#0f172a] p-4 sm:p-5 shadow-2xl">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-lg font-extrabold text-emerald-300">
                Mastery
              </h2>
              <div className="flex flex-wrap items-center gap-3 font-tabular text-xs sm:text-sm font-bold text-slate-300">
                <span>Words {forgeStats.forged}</span>
                <span className="text-slate-600">·</span>
                <span className="text-cyan-300">First try {firstTryPct}%</span>
              </div>
            </div>

            {isPlacementResult && placementReport ? (
              <div className="mt-3 space-y-2.5">
                <div className="font-reading text-sm font-bold text-emerald-300">
                  Start: {recommendedLabel}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {placementReport.stages
                    .filter((st) => st.status !== 'not_tested')
                    .map((st) => (
                      <div
                        key={st.stageId}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-700/80 bg-[#162038] px-3 py-2 text-xs sm:text-sm"
                      >
                        <span className="font-bold text-slate-100 truncate">{st.label}</span>
                        <div className="flex items-center gap-2 font-tabular shrink-0">
                          <span className="font-bold text-slate-200">
                            {st.correct}/{st.total}
                          </span>
                          <span
                            className={`font-extrabold ${
                              st.passed ? 'text-emerald-300' : 'text-amber-300'
                            }`}
                          >
                            {st.passed ? 'Done' : 'Start'}
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {growth.rows.map((row) => {
                  const lk = locks.find((l) => l.vowel === row.vowel);
                  return (
                    <div
                      key={row.vowel}
                      className="flex flex-col justify-between gap-1.5 rounded-xl border border-slate-700/80 bg-[#162038] px-3.5 py-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-reading text-sm font-bold text-white truncate">
                          {row.label}
                        </span>
                        {lk && (
                          <span
                            className={`inline-flex items-center gap-1 font-tabular text-xs font-extrabold shrink-0 ${
                              lk.done ? 'text-emerald-300' : 'text-slate-300'
                            }`}
                          >
                            {lk.done && <Check className="h-3.5 w-3.5" />}
                            {lk.recentCorrect}/{lk.need}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 font-tabular text-xs text-slate-300">
                        {row.thenPct !== null ? (
                          <>
                            <span>Then {row.thenPct}%</span>
                            <span className="text-slate-600">·</span>
                            <span className="font-bold text-cyan-300">
                              Now {row.nowPct}%
                            </span>
                          </>
                        ) : (
                          <span className="font-bold text-cyan-300">
                            Now {row.nowPct}%
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
          </div>
        </div>

        {/* Bottom Action Buttons */}
        <footer className="shrink-0 border-t border-slate-700 bg-[#0b1020] px-4 py-3">
          <div className="flex flex-wrap items-center justify-center gap-3">
            {result.win ? (
              <button
                type="button"
                onClick={() => {
                  sound.sfx('tap');
                  onNext();
                }}
                className="inline-flex min-w-[180px] items-center justify-center gap-2 rounded-xl bg-cyan-400 px-8 py-3.5 font-display text-lg font-extrabold text-slate-950 shadow-xl transition-colors hover:bg-cyan-300 cursor-pointer"
              >
                <span>Next</span>
                <ArrowRight className="h-5 w-5" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    sound.sfx('tap');
                    onMap();
                  }}
                  className="inline-flex min-w-[150px] items-center justify-center gap-2 rounded-xl border border-slate-600 bg-[#0f172a] px-6 py-3.5 font-display text-lg font-extrabold text-white shadow-xl transition-colors hover:border-cyan-400 hover:bg-[#172340] cursor-pointer"
                >
                  <MapIcon className="h-5 w-5 text-cyan-300" />
                  <span>Map</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.sfx('tap');
                    onPlayAgain();
                  }}
                  className="inline-flex min-w-[180px] items-center justify-center gap-2 rounded-xl bg-cyan-400 px-7 py-3.5 font-display text-lg font-extrabold text-slate-950 shadow-xl transition-colors hover:bg-cyan-300 cursor-pointer"
                >
                  <RotateCcw className="h-5 w-5" />
                  <span>Play again</span>
                </button>
              </>
            )}
          </div>
        </footer>
      </div>

      {/* Existing creature intel card opened when tapping a "Got past" row */}
      {intelCreature && (
        <RiftIntelModal
          level={level}
          spanishCaptions={spanishCaptions}
          readIntelAloud={readIntelAloud}
          initialCreature={intelCreature}
          closeOnBack
          onClose={() => {
            sound.stopSpeaking();
            setIntelCreature(null);
          }}
        />
      )}
    </div>
  );
};

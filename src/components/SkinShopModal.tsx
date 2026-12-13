import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Cog, Shield, Volume2, X } from 'lucide-react';
import { DEFENDERS, DefenderType } from '../data/level1';
import { RARE_FEATS, SkinDef, SkinId } from '../data/skins';
import { SPRITE_URLS } from '../game/sprites';
import { assetUrl } from '../lib/assetUrl';
import { sound } from '../lib/audio';
import { getUnlockedLevelIds, StoredProgress } from '../lib/metrics';
import {
  buyQuestion,
  buySkin,
  cardButton,
  cardButtonText,
  cardSpeech,
  equipSkin,
  featProgress,
  loadShop,
  priceText,
  saveShop,
  SHOP_TEXT,
  ShopState,
  shopTowers,
  skinsForTower,
} from '../lib/shop';

const cutoutCache = new Map<string, string>();
const cutoutPending = new Map<string, Promise<string>>();

function cutoutPureWhiteToDataUrl(resolvedUrl: string): Promise<string> {
  const cached = cutoutCache.get(resolvedUrl);
  if (cached) return Promise.resolve(cached);
  const inflight = cutoutPending.get(resolvedUrl);
  if (inflight) return inflight;

  const job = new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxDim = 256;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const w = Math.max(1, Math.round((img.naturalWidth || maxDim) * scale));
        const h = Math.max(1, Math.round((img.naturalHeight || maxDim) * scale));

        const work = document.createElement('canvas');
        work.width = w;
        work.height = h;
        const ctx = work.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(resolvedUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);

        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;
        const total = w * h;
        const bgMask = new Uint8Array(total);
        const visited = new Uint8Array(total);
        const queue = new Int32Array(total);
        let qHead = 0;
        let qTail = 0;

        const isNearWhite = (idx: number): boolean => {
          const o = idx * 4;
          const r = data[o];
          const g = data[o + 1];
          const b = data[o + 2];
          const minC = Math.min(r, g, b);
          const maxC = Math.max(r, g, b);
          return minC >= 220 && maxC - minC <= 28;
        };

        const enqueue = (idx: number) => {
          if (visited[idx]) return;
          visited[idx] = 1;
          if (isNearWhite(idx)) {
            bgMask[idx] = 1;
            queue[qTail++] = idx;
          }
        };

        for (let x = 0; x < w; x++) {
          enqueue(x);
          enqueue((h - 1) * w + x);
        }
        for (let y = 0; y < h; y++) {
          enqueue(y * w);
          enqueue(y * w + (w - 1));
        }

        while (qHead < qTail) {
          const idx = queue[qHead++];
          const x = idx % w;
          const y = (idx - x) / w;
          if (x > 0) enqueue(idx - 1);
          if (x < w - 1) enqueue(idx + 1);
          if (y > 0) enqueue(idx - w);
          if (y < h - 1) enqueue(idx + w);
        }

        for (let i = 0; i < total; i++) {
          if (bgMask[i]) data[i * 4 + 3] = 0;
        }

        for (let pass = 0; pass < 2; pass++) {
          for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
              const idx = y * w + x;
              if (bgMask[idx]) continue;
              const o = idx * 4;
              if (data[o + 3] === 0) continue;
              const touchesBg =
                bgMask[idx - 1] || bgMask[idx + 1] || bgMask[idx - w] || bgMask[idx + w];
              if (!touchesBg) continue;
              const r = data[o];
              const g = data[o + 1];
              const b = data[o + 2];
              const minC = Math.min(r, g, b);
              const maxC = Math.max(r, g, b);
              const lum = (r + g + b) / 3;
              if (lum > 185 && maxC - minC < 36) {
                const factor = Math.max(0, Math.min(1, (242 - lum) / 68));
                data[o + 3] = Math.round(data[o + 3] * factor);
                data[o] = Math.max(0, Math.round(r * 0.72));
                data[o + 1] = Math.max(0, Math.round(g * 0.72));
                data[o + 2] = Math.max(0, Math.round(b * 0.74));
                if (data[o + 3] < 24) {
                  data[o + 3] = 0;
                  bgMask[idx] = 1;
                }
              } else if (minC > 140 && pass === 0) {
                data[o] = Math.round(r * 0.9);
                data[o + 1] = Math.round(g * 0.9);
                data[o + 2] = Math.round(b * 0.9);
              }
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);

        let minX = w;
        let minY = h;
        let maxX = 0;
        let maxY = 0;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            if (data[(y * w + x) * 4 + 3] > 20) {
              if (x < minX) minX = x;
              if (y < minY) minY = y;
              if (x > maxX) maxX = x;
              if (y > maxY) maxY = y;
            }
          }
        }

        let outCanvas = work;
        if (maxX > minX && maxY > minY) {
          const pad = 2;
          const sx = Math.max(0, minX - pad);
          const sy = Math.max(0, minY - pad);
          const sw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
          const sh = Math.min(h - sy, maxY - minY + 1 + pad * 2);
          const trimmed = document.createElement('canvas');
          trimmed.width = sw;
          trimmed.height = sh;
          const tctx = trimmed.getContext('2d');
          if (tctx) {
            tctx.drawImage(work, sx, sy, sw, sh, 0, 0, sw, sh);
            outCanvas = trimmed;
          }
        }

        const outUrl = outCanvas.toDataURL('image/png');
        cutoutCache.set(resolvedUrl, outUrl);
        resolve(outUrl);
      } catch {
        resolve(resolvedUrl);
      }
    };
    img.onerror = () => resolve(resolvedUrl);
    img.src = resolvedUrl;
  }).finally(() => {
    cutoutPending.delete(resolvedUrl);
  });

  cutoutPending.set(resolvedUrl, job);
  return job;
}

const ArmorySpriteImage: React.FC<{
  src: string;
  alt: string;
  sizeClass?: string;
  reducedMotion?: boolean;
}> = ({ src, alt, sizeClass = 'h-32 w-32', reducedMotion = false }) => {
  const resolved = useMemo(() => assetUrl(src), [src]);
  const [displaySrc, setDisplaySrc] = useState<string>(() => cutoutCache.get(resolved) || resolved);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    const cached = cutoutCache.get(resolved);
    if (cached) {
      setDisplaySrc(cached);
      return;
    }
    setDisplaySrc(resolved);
    let alive = true;
    cutoutPureWhiteToDataUrl(resolved).then((url) => {
      if (alive) setDisplaySrc(url);
    });
    return () => {
      alive = false;
    };
  }, [resolved]);

  if (failed) {
    return (
      <div
        className={`${sizeClass} flex flex-col items-center justify-center rounded-lg border border-slate-700/70 bg-slate-900/80 text-slate-400`}
        aria-label={alt}
      >
        <Shield className="h-10 w-10 text-slate-500" />
      </div>
    );
  }

  return (
    <img
      src={displaySrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.65)] ${
        reducedMotion ? '' : 'transition-transform duration-150 ease-out group-hover:scale-[1.04]'
      }`}
    />
  );
};

interface SkinShopModalProps {
  progress: StoredProgress;
  teacherMode: boolean;
  teacherTryAny: boolean;
  teacherTriedEquipped: Partial<Record<DefenderType, SkinId>>;
  onToggleTeacherTryAny: (next: boolean) => void;
  onChangeTeacherTried: (tower: DefenderType, id: SkinId | null) => void;
  onClose: () => void;
}

function loadInitialShopState(
  teacherMode: boolean,
  teacherTryAny: boolean,
  teacherTriedEquipped: Partial<Record<DefenderType, SkinId>>
): ShopState {
  const base = loadShop();
  if (!teacherMode || !teacherTryAny) return base;
  const entries = Object.entries(teacherTriedEquipped) as Array<[DefenderType, SkinId | undefined]>;
  if (entries.length === 0) return base;
  const equipped = { ...base.equipped };
  for (const [tower, id] of entries) {
    if (id) equipped[tower] = id;
  }
  return { ...base, equipped };
}

export const SkinShopModal: React.FC<SkinShopModalProps> = ({
  progress,
  teacherMode,
  teacherTryAny,
  teacherTriedEquipped,
  onToggleTeacherTryAny,
  onChangeTeacherTried,
  onClose,
}) => {
  const [shop, setShop] = useState<ShopState>(() =>
    loadInitialShopState(teacherMode, teacherTryAny, teacherTriedEquipped)
  );
  const [pendingBuy, setPendingBuy] = useState<SkinDef | null>(null);
  const [speakingCardKey, setSpeakingCardKey] = useState<string | null>(null);

  const reducedMotion = Boolean(progress.settings.reducedMotion);
  const unlockedIds = useMemo(() => getUnlockedLevelIds(progress), [progress]);
  const towers = useMemo(() => shopTowers(unlockedIds), [unlockedIds]);
  const effectiveTryAny = teacherMode && teacherTryAny;

  useEffect(() => {
    return () => {
      sound.stopSpeaking();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        if (pendingBuy) {
          sound.sfx('tap');
          setPendingBuy(null);
          return;
        }
        sound.stopSpeaking();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingBuy, onClose]);

  const handleClose = () => {
    sound.stopSpeaking();
    sound.sfx('tap');
    onClose();
  };

  const handleReadCard = (cardKey: string, skin: SkinDef | null) => {
    const line = cardSpeech(skin, shop, progress.levelDifficultyStars);
    setSpeakingCardKey(cardKey);
    sound
      .speakUI(`skin-${cardKey}`, line, 'en')
      .finally(() => {
        setSpeakingCardKey((cur) => (cur === cardKey ? null : cur));
      });
  };

  const handleEquip = (tower: DefenderType, skin: SkinDef | null) => {
    const targetId = skin ? skin.id : null;
    const next = equipSkin(shop, tower, targetId, effectiveTryAny);
    if (!next) return;
    sound.sfx('select');
    saveShop(next);
    setShop(next);
    if (effectiveTryAny) {
      if (targetId && !next.owned.includes(targetId)) {
        onChangeTeacherTried(tower, targetId);
      } else {
        onChangeTeacherTried(tower, null);
      }
    }
  };

  const handleConfirmBuy = () => {
    if (!pendingBuy) return;
    const next = buySkin(shop, pendingBuy.id);
    if (!next) {
      setPendingBuy(null);
      return;
    }
    sound.sfx('select');
    saveShop(next);
    setShop(next);
    setPendingBuy(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col overflow-x-hidden bg-[#070b14]/96 font-reading text-slate-100 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="skin-shop-title"
    >
      <div className="mx-auto flex h-full w-full max-w-6xl flex-col px-4 py-4 sm:px-6 sm:py-5">
        {/* Top Armory Bar */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm font-bold text-slate-100 transition-colors hover:border-cyan-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Back</span>
            </button>
            <h1
              id="skin-shop-title"
              className="font-reading text-2xl sm:text-3xl font-bold tracking-tight text-white whitespace-nowrap"
            >
              {SHOP_TEXT.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {teacherMode && (
              <div className="inline-flex min-h-[44px] items-center gap-2.5 rounded-lg border border-amber-400/50 bg-amber-950/35 px-3.5 py-1.5">
                <span className="text-sm font-bold text-amber-100 whitespace-nowrap">
                  {SHOP_TEXT.tryAny}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={effectiveTryAny}
                  aria-label={SHOP_TEXT.tryAny}
                  onClick={() => {
                    sound.sfx('tap');
                    const nextTry = !effectiveTryAny;
                    onToggleTeacherTryAny(nextTry);
                    if (!nextTry) {
                      setShop(loadShop());
                    }
                  }}
                  className={`inline-flex min-h-[32px] min-w-[56px] items-center justify-center rounded-md px-3 py-1 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 cursor-pointer whitespace-nowrap ${
                    effectiveTryAny
                      ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                      : 'border border-slate-600 bg-slate-900 text-slate-200 hover:border-amber-300 hover:text-white'
                  }`}
                >
                  {effectiveTryAny ? 'On' : 'Off'}
                </button>
              </div>
            )}

            <div
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-amber-500/45 bg-[#15120c] px-4 py-2 text-base font-bold text-amber-300 whitespace-nowrap shrink-0"
              aria-label={`${shop.cogs} cogs`}
              data-testid="shop-cogs-balance"
            >
              <Cog className="h-5 w-5 text-amber-400 shrink-0" aria-hidden="true" />
              <span className="tabular-nums text-white">{shop.cogs}</span>
              <span className="text-sm font-semibold text-amber-200">cogs</span>
            </div>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close Skins"
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 transition-colors hover:border-cyan-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 cursor-pointer shrink-0"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Scrollable Armory Vault */}
        <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden py-5 pr-1">
          <div className="space-y-8">
            {towers.map((tower) => {
              const defender = DEFENDERS[tower];
              const towerSkins = skinsForTower(tower);
              const cards: Array<{ key: string; skin: SkinDef | null; picture: string }> = [
                {
                  key: `${tower}-standard`,
                  skin: null,
                  picture: SPRITE_URLS[tower],
                },
                ...towerSkins.map((skin) => ({
                  key: skin.id,
                  skin,
                  picture: skin.picture || SPRITE_URLS[tower],
                })),
              ];

              return (
                <section key={tower} aria-labelledby={`shop-section-${tower}`}>
                  <div className="mb-4 flex items-center gap-4">
                    <h2
                      id={`shop-section-${tower}`}
                      className="font-reading text-xl font-bold text-white whitespace-nowrap"
                    >
                      {defender.name}
                    </h2>
                    <div className="h-px flex-1 bg-slate-800" aria-hidden="true" />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {cards.map(({ key, skin, picture }) => {
                      const btn = cardButton(shop, tower, skin, effectiveTryAny);
                      const btnLabel = cardButtonText(btn);
                      const isRare = Boolean(skin && skin.price == null);
                      const feat = skin?.feat ? RARE_FEATS[skin.feat] : null;
                      const prog = skin ? featProgress(skin, shop, progress.levelDifficultyStars) : null;
                      const isEquipped = btn.kind === 'in_use';
                      const isSpeaking = speakingCardKey === key;
                      const cardName = skin ? skin.name : SHOP_TEXT.standard;
                      const progressPct =
                        prog && prog.of > 0 ? Math.min(100, Math.round((prog.done / prog.of) * 100)) : 0;

                      return (
                        <article
                          key={key}
                          data-testid={`skin-card-${key}`}
                          className={`group flex flex-col rounded-xl border p-4 transition-colors ${
                            isEquipped
                              ? 'border-emerald-400/75 bg-[#0f1d22]'
                              : isRare
                              ? 'border-violet-400/45 bg-[#121326]'
                              : 'border-slate-700/80 bg-[#101726]'
                          }`}
                        >
                          {/* Specimen Chamber with 128px Sprite & Speaker Affordance */}
                          <div className="relative flex h-40 w-full items-center justify-center rounded-lg border border-slate-800/90 bg-[radial-gradient(circle_at_50%_62%,rgba(56,189,248,0.12),rgba(8,12,23,0.96)_74%)] px-3">
                            <ArmorySpriteImage
                              src={picture}
                              alt={`${defender.name} ${cardName}`}
                              sizeClass="h-32 w-32"
                              reducedMotion={reducedMotion}
                            />
                            <button
                              type="button"
                              onClick={() => handleReadCard(key, skin)}
                              aria-label={`Read ${cardName} aloud`}
                              title="Read aloud"
                              className={`absolute right-2 top-2 flex h-10 w-10 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 cursor-pointer ${
                                isSpeaking
                                  ? 'border-cyan-300 bg-cyan-500/30 text-white'
                                  : 'border-slate-700/90 bg-slate-900/90 text-slate-200 hover:border-cyan-400 hover:text-white'
                              }`}
                            >
                              <Volume2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>

                          {/* Card Info */}
                          <div className="mt-3.5 flex flex-1 flex-col">
                            <h3 className="font-reading text-lg font-bold leading-snug text-white">
                              {cardName}
                            </h3>

                            {skin && (
                              <div className="mt-1 flex items-center gap-1.5 text-sm font-bold">
                                {skin.price != null ? (
                                  <>
                                    <Cog className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
                                    <span className="tabular-nums text-amber-200">
                                      {priceText(skin)}
                                    </span>
                                  </>
                                ) : (
                                  <span className="text-violet-300">{priceText(skin)}</span>
                                )}
                              </div>
                            )}

                            {feat && (
                              <div className="mt-2.5 space-y-1.5 text-sm leading-snug">
                                <p className="text-slate-200">{feat.text}</p>
                                {prog && (
                                  <div className="space-y-1 pt-0.5">
                                    <p className="tabular-nums font-semibold text-violet-200">
                                      {prog.text}
                                    </p>
                                    <div
                                      className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800"
                                      aria-hidden="true"
                                    >
                                      <div
                                        className={`h-full rounded-full ${
                                          prog.complete ? 'bg-emerald-400' : 'bg-violet-400'
                                        }`}
                                        style={{ width: `${progressPct}%` }}
                                      />
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Single Action Button driven by cardButton() */}
                            <div className="mt-auto pt-4">
                              {btn.kind === 'buy' && skin && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    sound.sfx('tap');
                                    setPendingBuy(skin);
                                  }}
                                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 cursor-pointer whitespace-nowrap"
                                >
                                  <span>{btnLabel}</span>
                                </button>
                              )}

                              {btn.kind === 'use' && (
                                <button
                                  type="button"
                                  onClick={() => handleEquip(tower, skin)}
                                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-cyan-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 cursor-pointer whitespace-nowrap"
                                >
                                  <span>{btnLabel}</span>
                                </button>
                              )}

                              {btn.kind === 'in_use' && (
                                <button
                                  type="button"
                                  aria-disabled="true"
                                  onClick={() => {}}
                                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-emerald-400/75 bg-emerald-500/20 px-4 py-2.5 text-sm font-bold text-emerald-100 cursor-default whitespace-nowrap"
                                >
                                  <Check className="h-4 w-4 text-emerald-300 shrink-0" aria-hidden="true" />
                                  <span>{btnLabel}</span>
                                </button>
                              )}

                              {btn.kind === 'short' && (
                                <button
                                  type="button"
                                  disabled
                                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-slate-700 bg-slate-900/70 px-4 py-2.5 text-sm font-semibold text-slate-400 opacity-65 cursor-not-allowed whitespace-nowrap"
                                >
                                  {btnLabel}
                                </button>
                              )}

                              {btn.kind === 'rare_locked' && (
                                <button
                                  type="button"
                                  aria-disabled="true"
                                  onClick={() => {}}
                                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-violet-400/45 bg-violet-950/35 px-4 py-2.5 text-sm font-bold text-violet-200 cursor-default whitespace-nowrap"
                                >
                                  {btnLabel}
                                </button>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })}

            <p className="border-t border-slate-800/90 pt-5 text-base font-medium text-slate-300">
              {SHOP_TEXT.moreSoon}
            </p>
          </div>
        </main>
      </div>

      {/* Buy Confirmation Modal */}
      {pendingBuy && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => {
            sound.sfx('tap');
            setPendingBuy(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="skin-buy-question"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl border border-amber-400/65 bg-[#0e1526] p-6 text-center shadow-2xl"
          >
            <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-lg border border-slate-800 bg-[#090d18]">
              <ArmorySpriteImage
                src={pendingBuy.picture || SPRITE_URLS[pendingBuy.tower]}
                alt={pendingBuy.name}
                sizeClass="h-28 w-28"
                reducedMotion={reducedMotion}
              />
            </div>

            <h2
              id="skin-buy-question"
              className="mt-4 font-reading text-xl font-bold text-white leading-snug"
            >
              {buyQuestion(pendingBuy)}
            </h2>

            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleConfirmBuy}
                className="inline-flex min-h-[44px] min-w-[112px] items-center justify-center rounded-lg bg-amber-400 px-5 py-2.5 text-base font-bold text-slate-950 transition-colors hover:bg-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 cursor-pointer whitespace-nowrap"
              >
                {SHOP_TEXT.yes}
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.sfx('tap');
                  setPendingBuy(null);
                }}
                className="inline-flex min-h-[44px] min-w-[112px] items-center justify-center rounded-lg border border-slate-600 bg-slate-900 px-5 py-2.5 text-base font-bold text-slate-100 transition-colors hover:border-cyan-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 cursor-pointer whitespace-nowrap"
              >
                {SHOP_TEXT.no}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

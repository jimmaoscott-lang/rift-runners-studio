import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { ChevronRight, Volume2 } from 'lucide-react';
import { DefenderType } from '../data/level1';
import { TutorialStep, TutorialTargetSpec } from '../data/tutorial';
import { BattleEngine, getTutorialTargetRect } from '../game/CanvasBattleEngine';
import { sound } from '../lib/audio';

interface SpotlightRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface SpotlightTutorialProps {
  step: TutorialStep;
  stepIndex: number;
  totalSteps: number;
  engineRef: React.RefObject<BattleEngine | null>;
  spanishCaptions: boolean;
  tapOnly: boolean;
  buildSel: DefenderType | null;
  hasSelectedDef: boolean;
  canAdvanceNext: boolean;
  onNext: () => void;
  onSkipStep: () => void;
  onSkipTutorial: () => void;
}

const CUTOUT_PAD = 12;
const CUTOUT_RADIUS = 16;
const CARD_GAP = 16;
const VIEW_MARGIN = 12;

function measureTargetSpec(
  spec: TutorialTargetSpec,
  engine: BattleEngine | null
): SpotlightRect | null {
  if (spec.kind === 'dom') {
    const el = document.querySelector(`[data-tut="${spec.target}"]`);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return null;
    return { x: r.left, y: r.top, width: r.width, height: r.height };
  }
  const r = getTutorialTargetRect(engine, spec.target);
  if (!r || r.width <= 0 || r.height <= 0) return null;
  return { x: r.left, y: r.top, width: r.width, height: r.height };
}

function unionRects(a: SpotlightRect, b: SpotlightRect): SpotlightRect {
  const left = Math.min(a.x, b.x);
  const top = Math.min(a.y, b.y);
  const right = Math.max(a.x + a.width, b.x + b.width);
  const bottom = Math.max(a.y + a.height, b.y + b.height);
  return { x: left, y: top, width: right - left, height: bottom - top };
}

function clampCutout(raw: SpotlightRect, vw: number, vh: number): SpotlightRect {
  const left = Math.max(4, raw.x - CUTOUT_PAD);
  const top = Math.max(4, raw.y - CUTOUT_PAD);
  const right = Math.min(vw - 4, raw.x + raw.width + CUTOUT_PAD);
  const bottom = Math.min(vh - 4, raw.y + raw.height + CUTOUT_PAD);
  return {
    x: left,
    y: top,
    width: Math.max(24, right - left),
    height: Math.max(24, bottom - top),
  };
}

function overlapArea(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): number {
  const ox = Math.max(0, Math.min(ax + aw, bx + bw) - Math.max(ax, bx));
  const oy = Math.max(0, Math.min(ay + ah, by + bh) - Math.max(ay, by));
  return ox * oy;
}

function computeCardPosition(
  cutout: SpotlightRect,
  cardW: number,
  cardH: number,
  vw: number,
  vh: number
): { left: number; top: number } {
  const skipZone = { x: vw - 172, y: 0, w: 172, h: 60 };
  const cx = cutout.x + cutout.width / 2;
  const cy = cutout.y + cutout.height / 2;

  const clampX = (x: number) => Math.max(VIEW_MARGIN, Math.min(vw - cardW - VIEW_MARGIN, x));
  const clampY = (y: number) => Math.max(VIEW_MARGIN, Math.min(vh - cardH - VIEW_MARGIN, y));

  const candidates: Array<{ left: number; top: number; space: number }> = [
    // Right of cutout
    {
      left: clampX(cutout.x + cutout.width + CARD_GAP),
      top: clampY(cy - cardH / 2),
      space: vw - (cutout.x + cutout.width + CARD_GAP) - cardW,
    },
    // Left of cutout
    {
      left: clampX(cutout.x - CARD_GAP - cardW),
      top: clampY(cy - cardH / 2),
      space: cutout.x - CARD_GAP - cardW,
    },
    // Below cutout
    {
      left: clampX(cx - cardW / 2),
      top: clampY(cutout.y + cutout.height + CARD_GAP),
      space: vh - (cutout.y + cutout.height + CARD_GAP) - cardH,
    },
    // Above cutout
    {
      left: clampX(cx - cardW / 2),
      top: clampY(cutout.y - CARD_GAP - cardH),
      space: cutout.y - CARD_GAP - cardH,
    },
  ];

  // If the card sits below/above and collides with the top-right skip button, nudge left or down
  const adjusted = candidates.map((c) => {
    let { left, top } = c;
    if (overlapArea(left, top, cardW, cardH, skipZone.x, skipZone.y, skipZone.w, skipZone.h) > 0) {
      const nudgedDown = clampY(skipZone.h + 8);
      if (
        overlapArea(
          left,
          nudgedDown,
          cardW,
          cardH,
          cutout.x,
          cutout.y,
          cutout.width,
          cutout.height
        ) === 0
      ) {
        top = nudgedDown;
      } else {
        left = clampX(skipZone.x - cardW - 12);
      }
    }
    const cutOverlap = overlapArea(
      left,
      top,
      cardW,
      cardH,
      cutout.x,
      cutout.y,
      cutout.width,
      cutout.height
    );
    const skipOverlap = overlapArea(
      left,
      top,
      cardW,
      cardH,
      skipZone.x,
      skipZone.y,
      skipZone.w,
      skipZone.h
    );
    return { left, top, space: c.space, cutOverlap, skipOverlap };
  });

  adjusted.sort((a, b) => {
    if (a.cutOverlap !== b.cutOverlap) return a.cutOverlap - b.cutOverlap;
    if (a.skipOverlap !== b.skipOverlap) return a.skipOverlap - b.skipOverlap;
    return b.space - a.space;
  });

  return { left: Math.round(adjusted[0].left), top: Math.round(adjusted[0].top) };
}

export const SpotlightTutorial: React.FC<SpotlightTutorialProps> = ({
  step,
  stepIndex,
  totalSteps,
  engineRef,
  spanishCaptions,
  tapOnly,
  buildSel,
  hasSelectedDef,
  canAdvanceNext,
  onNext,
  onSkipStep,
  onSkipTutorial,
}) => {
  const maskId = useId();
  const [cutout, setCutout] = useState<SpotlightRect | null>(null);
  const [viewport, setViewport] = useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 1366,
    h: typeof window !== 'undefined' ? window.innerHeight : 768,
  });
  const [confirmSkip, setConfirmSkip] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [cardSize, setCardSize] = useState<{ w: number; h: number }>({ w: 348, h: 170 });

  const skipStepRef = useRef(onSkipStep);
  skipStepRef.current = onSkipStep;

  // In Tap only mode a step with its own tap only text is silent: no clip and no computer voice.
  const silentStep = tapOnly && Boolean(step.tapOnlyEn);
  const shownEn = silentStep ? (step.tapOnlyEn as string) : step.en;
  const shownEs = silentStep ? step.tapOnlyEs || step.es : step.es;

  // Speak the step text aloud whenever the step changes
  useEffect(() => {
    if (silentStep) return;
    void sound.speakNarration(step.audioId, step.en);
  }, [step.id, step.audioId, step.en, silentStep]);

  // Measure target rect on every animation frame so resizes and dynamic popups stay locked on target
  useEffect(() => {
    let rafId = 0;
    let missingFrames = 0;
    let skipped = false;

    const tick = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setViewport((prev) => (prev.w === vw && prev.h === vh ? prev : { w: vw, h: vh }));

      const engine = engineRef.current;
      let raw: SpotlightRect | null = null;

      if (step.advance === 'spikePlacedOrNext' && step.secondaryTarget && buildSel === 'spike') {
        raw = measureTargetSpec(step.secondaryTarget, engine);
      } else if (step.advance === 'popupThenNext' && step.secondaryTarget && hasSelectedDef) {
        const archerRect = measureTargetSpec(step.primaryTarget, engine);
        const popupRect = measureTargetSpec(step.secondaryTarget, engine);
        if (archerRect && popupRect) {
          raw = unionRects(archerRect, popupRect);
        } else {
          raw = popupRect || archerRect;
        }
      } else {
        raw = measureTargetSpec(step.primaryTarget, engine);
      }

      if (raw) {
        missingFrames = 0;
        const clamped = clampCutout(raw, vw, vh);
        setCutout((prev) => {
          if (
            prev &&
            Math.abs(prev.x - clamped.x) < 1 &&
            Math.abs(prev.y - clamped.y) < 1 &&
            Math.abs(prev.width - clamped.width) < 1 &&
            Math.abs(prev.height - clamped.height) < 1
          ) {
            return prev;
          }
          return clamped;
        });
      } else {
        missingFrames += 1;
        if (missingFrames >= 22 && !skipped) {
          skipped = true;
          skipStepRef.current();
          return;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [step, engineRef, buildSel, hasSelectedDef]);

  useLayoutEffect(() => {
    if (!cardRef.current) return;
    const r = cardRef.current.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      setCardSize((prev) =>
        Math.abs(prev.w - r.width) < 2 && Math.abs(prev.h - r.height) < 2
          ? prev
          : { w: r.width, h: r.height }
      );
    }
  }, [step.id, spanishCaptions, canAdvanceNext, viewport.w, viewport.h]);

  const blockOutside = (e: React.SyntheticEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const cardPos = cutout
    ? computeCardPosition(cutout, cardSize.w, cardSize.h, viewport.w, viewport.h)
    : {
        left: Math.round((viewport.w - cardSize.w) / 2),
        top: Math.round((viewport.h - cardSize.h) / 2),
      };

  const actionHint =
    step.advance === 'wordForged'
      ? 'Read or forge 1 word to continue'
      : step.advance === 'archerSelected'
      ? 'Tap Archer Tower to continue'
      : step.advance === 'defenderPlaced'
      ? 'Tap open ground to place your Archer Tower'
      : step.advance === 'spikePlacedOrNext' && !canAdvanceNext
      ? buildSel === 'spike'
        ? 'Tap the highlighted trail to place Spike Pit'
        : 'Tap Spike Pit to continue'
      : step.advance === 'popupThenNext' && !canAdvanceNext
      ? 'Tap your Archer Tower to open its menu'
      : step.advance === 'waveSent'
      ? 'Tap Send now to launch Wave 1'
      : null;

  return (
    <>
      {/* 72% black dim layer with crisp rounded cutout (pointer-events-none so cutout receives clicks) */}
      <svg
        className="pointer-events-none fixed inset-0 z-[45] h-full w-full"
        width={viewport.w}
        height={viewport.h}
        aria-hidden="true"
      >
        <defs>
          <mask id={maskId}>
            <rect x={0} y={0} width={viewport.w} height={viewport.h} fill="white" />
            {cutout && (
              <rect
                x={cutout.x}
                y={cutout.y}
                width={cutout.width}
                height={cutout.height}
                rx={CUTOUT_RADIUS}
                ry={CUTOUT_RADIUS}
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          x={0}
          y={0}
          width={viewport.w}
          height={viewport.h}
          fill="rgba(0, 0, 0, 0.72)"
          mask={`url(#${maskId})`}
        />
      </svg>

      {/* 4 click-blocking shields around the cutout so dimmed regions ignore all clicks */}
      {cutout ? (
        <>
          <div
            onClick={blockOutside}
            onPointerDown={blockOutside}
            onMouseDown={blockOutside}
            onContextMenu={blockOutside}
            className="fixed left-0 top-0 right-0 z-[45]"
            style={{ height: Math.max(0, cutout.y) }}
          />
          <div
            onClick={blockOutside}
            onPointerDown={blockOutside}
            onMouseDown={blockOutside}
            onContextMenu={blockOutside}
            className="fixed left-0 right-0 bottom-0 z-[45]"
            style={{ top: Math.min(viewport.h, cutout.y + cutout.height) }}
          />
          <div
            onClick={blockOutside}
            onPointerDown={blockOutside}
            onMouseDown={blockOutside}
            onContextMenu={blockOutside}
            className="fixed left-0 z-[45]"
            style={{
              top: cutout.y,
              height: cutout.height,
              width: Math.max(0, cutout.x),
            }}
          />
          <div
            onClick={blockOutside}
            onPointerDown={blockOutside}
            onMouseDown={blockOutside}
            onContextMenu={blockOutside}
            className="fixed right-0 z-[45]"
            style={{
              top: cutout.y,
              height: cutout.height,
              left: Math.min(viewport.w, cutout.x + cutout.width),
            }}
          />
        </>
      ) : (
        <div
          onClick={blockOutside}
          onPointerDown={blockOutside}
          onMouseDown={blockOutside}
          onContextMenu={blockOutside}
          className="fixed inset-0 z-[45]"
        />
      )}

      {/* Soft pulsing amber glow ring around the spotlighted cutout */}
      {cutout && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[45] rounded-2xl border-2 border-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.75)] animate-tutorial-pulse"
          style={{
            left: cutout.x,
            top: cutout.y,
            width: cutout.width,
            height: cutout.height,
          }}
        />
      )}

      {/* Tutorial Step Card positioned beside the cutout */}
      <div
        ref={cardRef}
        role="dialog"
        aria-live="polite"
        aria-label={`Tutorial step ${stepIndex + 1} of ${totalSteps}`}
        style={{ left: cardPos.left, top: cardPos.top }}
        className="fixed z-[46] w-[min(360px,calc(100vw-24px))] rounded-2xl border-2 border-amber-300/90 bg-[#151030]/98 p-4 text-slate-100 shadow-[0_14px_40px_rgba(0,0,0,0.75)] select-none"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-tabular text-xs font-extrabold uppercase tracking-wider text-amber-300">
            Step {stepIndex + 1} of {totalSteps}
          </span>
          <button
            type="button"
            onClick={() => {
              sound.sfx('tap');
              if (!silentStep) void sound.speakNarration(step.audioId, step.en);
            }}
            aria-label="Hear this step again"
            title="Hear this step again"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-amber-300/70 bg-amber-400/15 text-amber-200 hover:bg-amber-400/25 hover:text-white transition-colors cursor-pointer"
          >
            <Volume2 className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 font-reading text-[15px] sm:text-base font-bold leading-snug text-white">
          {shownEn}
        </p>

        {spanishCaptions && (
          <div className="mt-2.5 flex items-start gap-2 border-t border-amber-300/25 pt-2 text-xs font-medium leading-snug text-cyan-200">
            <button
              type="button"
              onClick={() => {
                sound.sfx('tap');
                if (!silentStep) void sound.speakFallback(step.es, 'es-MX');
              }}
              aria-label="Escuchar este paso en español"
              title="Escuchar este paso en español"
              className="mt-0.5 text-cyan-300 hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <Volume2 className="h-3.5 w-3.5" />
            </button>
            <span>{shownEs}</span>
          </div>
        )}

        <div className="mt-3.5 flex items-center justify-between gap-2">
          {actionHint ? (
            <span className="text-xs font-semibold text-amber-200/90">{actionHint}</span>
          ) : (
            <span />
          )}
          {canAdvanceNext && (
            <button
              type="button"
              onClick={() => {
                sound.sfx('tap');
                onNext();
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-amber-400 px-4 py-2 text-sm font-extrabold text-slate-950 hover:bg-amber-300 transition-colors shadow-md cursor-pointer whitespace-nowrap"
            >
              <span>
                {stepIndex === totalSteps - 1
                  ? spanishCaptions
                    ? 'Entendido'
                    : 'Got it'
                  : 'Next'}
              </span>
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Top-right Skip tutorial button */}
      <button
        type="button"
        onClick={() => {
          sound.sfx('tap');
          setConfirmSkip(true);
        }}
        className="fixed right-3 top-3 z-[47] rounded-xl border border-purple-400/70 bg-[#171232]/95 px-3 py-2 text-xs font-bold text-purple-100 hover:border-amber-300 hover:text-white shadow-lg transition-colors cursor-pointer whitespace-nowrap"
      >
        Skip tutorial
      </button>

      {/* In-game Yes/No confirmation modal for Skip tutorial */}
      {confirmSkip && (
        <div
          className="fixed inset-0 z-[48] flex items-center justify-center bg-black/75 p-4"
          onClick={() => setConfirmSkip(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="skip-tutorial-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border-2 border-amber-300/80 bg-[#151030] p-5 text-slate-100 shadow-2xl"
          >
            <h3 id="skip-tutorial-title" className="font-display text-lg font-extrabold text-white">
              Skip the tutorial?
            </h3>
            <p className="mt-2 font-reading text-sm text-slate-300 leading-relaxed">
              You can replay the Level 1 tutorial anytime from Settings.
            </p>
            {spanishCaptions && (
              <p className="mt-1.5 text-xs text-cyan-200/90">
                ¿Saltar el tutorial? Puedes volver a verlo cuando quieras en Configuración.
              </p>
            )}
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  sound.sfx('tap');
                  setConfirmSkip(false);
                }}
                className="rounded-xl border border-slate-600 bg-slate-900 px-4 py-2 text-xs font-bold text-slate-100 hover:border-cyan-400 hover:text-white transition-colors cursor-pointer"
              >
                No, keep going
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.sfx('tap');
                  sound.stopSpeaking();
                  setConfirmSkip(false);
                  onSkipTutorial();
                }}
                className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer"
              >
                Yes, skip
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

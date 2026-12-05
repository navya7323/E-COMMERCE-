import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Rotate3d, Sparkles } from 'lucide-react';
import { inferFlavorTheme, SculpturalCakeArt } from './PatisserieArt';
import { Magic360Image, useMagic360Spin } from './Magic360Stage';
import { useTranslations } from '@/store/useLocaleStore';

interface TurntableViewerProps {
  frames?: string[];
  fallbackImage?: string | null;
  productName: string;
  slugOrFlavor: string;
}

/**
 * Interactive 360° Product Turntable matching DESIGN.md Sections 10, 14 & 15:
 * - Horizontal pointer/touch drag scrubs rotation with inertia
 * - ArrowLeft / ArrowRight keyboard rotation
 * - Double-click ("Double click to see the magic") triggers a smooth 360° cake spin + gold sparkles & pins
 */
export function TurntableViewer({
  frames = [],
  fallbackImage,
  productName,
  slugOrFlavor,
}: TurntableViewerProps) {
  const { t } = useTranslations();
  const {
    angle,
    normalizedAngle,
    isSpinning,
    setAngleImmediate,
    triggerSpin,
    startCoast,
    stopAnimations,
  } = useMagic360Spin(0);
  const [magicOpen, setMagicOpen] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const draggingRef = useRef(false);
  const didDragRef = useRef(false);
  const downXRef = useRef(0);
  const lastXRef = useRef(0);
  const velocityRef = useRef(0);

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
    }
  }, []);

  function handleMagicTrigger() {
    setMagicOpen((prev) => (isSpinning ? true : !prev));
    triggerSpin(1050, 360);
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    draggingRef.current = true;
    didDragRef.current = false;
    downXRef.current = e.clientX;
    lastXRef.current = e.clientX;
    velocityRef.current = 0;
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    const totalMoved = Math.abs(e.clientX - downXRef.current);
    if (!didDragRef.current && totalMoved > 4) {
      didDragRef.current = true;
      stopAnimations();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
    }
    if (!didDragRef.current) return;

    const dx = e.clientX - lastXRef.current;
    lastXRef.current = e.clientX;
    velocityRef.current = dx * 0.65;
    setAngleImmediate((prev) => prev + dx * 0.8);
  }

  function onPointerUp(e: PointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (didDragRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      if (!prefersReducedMotion && Math.abs(velocityRef.current) > 0.4) {
        startCoast(velocityRef.current);
      }
    }
    didDragRef.current = false;
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stopAnimations();
      setAngleImmediate((prev) => prev - 15);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stopAnimations();
      setAngleImmediate((prev) => prev + 15);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleMagicTrigger();
    }
  }

  const uniqueFrames = frames.filter((u): u is string => Boolean(u && u.trim().length > 0));
  const primaryImageUrl = uniqueFrames[0] ?? fallbackImage ?? null;
  const reverseImageUrl = uniqueFrames[1] ?? primaryImageUrl;
  const theme = inferFlavorTheme(slugOrFlavor);

  return (
    <div className="relative flex flex-col items-center">
      {/* Top-Left Script Prompt */}
      <div className="self-start mb-1 flex items-center gap-2" aria-hidden="true">
        <span className="script-annotation text-[var(--text-espresso-secondary)]">
          {isTouchDevice ? t.featured.swipeHint : t.featured.doubleClickHint}
        </span>
        <svg viewBox="0 0 48 28" className="w-10 h-6 text-[var(--text-espresso-muted)]">
          <path
            d="M4,6 Q28,2 40,22"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeDasharray="2 2"
          />
          <path d="M35,19 L40,23 L43,17" fill="none" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </div>

      {/* Interactive Stage */}
      <div
        role="slider"
        tabIndex={0}
        aria-label={`Interactive 360 degree turntable for ${productName}. Double click or press Enter to rotate 360 degrees, or use left and right arrow keys.`}
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={normalizedAngle}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onDoubleClick={handleMagicTrigger}
        onKeyDown={onKeyDown}
        title="Double-click or drag to rotate 360°"
        className="relative w-full max-w-[380px] cursor-grab active:cursor-grabbing select-none rounded-3xl p-2"
      >
        {primaryImageUrl ? (
          <Magic360Image
            frontSrc={primaryImageUrl}
            backSrc={reverseImageUrl}
            alt={productName}
            angle={angle}
            isMagicActive={magicOpen || isSpinning}
          />
        ) : (
          <div
            className="will-change-transform"
            style={{
              transform: `perspective(1100px) rotateY(${angle}deg) scale(${magicOpen || isSpinning ? 1.04 : 1})`,
            }}
          >
            <SculpturalCakeArt
              theme={theme}
              rotationDeg={normalizedAngle}
              showMagicSparkles={magicOpen || isSpinning}
              className="w-full"
            />
          </div>
        )}

        {/* Double-Click Quick-Spec Callout Pins */}
        {(magicOpen || isSpinning) && (
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)] px-3 py-1 text-[10px] font-semibold">
              <Sparkles className="h-3 w-3 text-[var(--accent-gold-warm)]" /> 360° Studio View
            </span>
            <span className="rounded-full bg-[var(--bg-surface-card-light)] border border-[var(--border-light-subtle)] px-3 py-1 text-[10px] font-semibold">
              Artisanal Hand-Crafted
            </span>
          </div>
        )}
      </div>

      {/* Curved <- 360° -> Arc Indicator & One-Tap Magic Spin */}
      <div className="mt-2 flex flex-col items-center select-none">
        <svg
          viewBox="0 0 220 34"
          className="w-48 h-8 text-[var(--text-espresso-muted)]"
          aria-hidden="true"
        >
          <path d="M20,8 Q110,32 200,8" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <path d="M26,4 L18,8 L24,14" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <path d="M194,4 L202,8 L196,14" fill="none" stroke="currentColor" strokeWidth="1.2" />
        </svg>
        <button
          type="button"
          onClick={handleMagicTrigger}
          className="-mt-4 inline-flex items-center gap-1.5 rounded-full border border-[var(--border-light-subtle)] bg-[var(--bg-cream-primary)] px-3 py-0.5 text-[11px] font-semibold tracking-[0.08em] text-[var(--text-espresso-primary)] hover:border-[var(--accent-gold-warm)] hover:bg-white transition-colors"
          title="Click or double-click the cake for 360° rotation"
        >
          <Rotate3d className={`h-3 w-3 text-[var(--accent-gold-warm)] ${isSpinning ? 'animate-spin' : ''}`} />
          <span>360° ({isSpinning && normalizedAngle === 0 ? 360 : normalizedAngle}°)</span>
        </button>
      </div>
    </div>
  );
}

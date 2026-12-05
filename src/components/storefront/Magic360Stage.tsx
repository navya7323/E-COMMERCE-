import { useCallback, useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function useMagic360Spin(initialAngle = 0) {
  const [angle, setAngle] = useState(initialAngle);
  const [isSpinning, setIsSpinning] = useState(false);
  const angleRef = useRef(initialAngle);
  const spinRafRef = useRef<number | null>(null);
  const coastRafRef = useRef<number | null>(null);

  const stopAnimations = useCallback(() => {
    if (spinRafRef.current !== null) {
      cancelAnimationFrame(spinRafRef.current);
      spinRafRef.current = null;
    }
    if (coastRafRef.current !== null) {
      cancelAnimationFrame(coastRafRef.current);
      coastRafRef.current = null;
    }
    setIsSpinning(false);
  }, []);

  useEffect(() => {
    return () => {
      stopAnimations();
    };
  }, [stopAnimations]);

  const setAngleImmediate = useCallback((nextOrUpdater: number | ((prev: number) => number)) => {
    const next =
      typeof nextOrUpdater === 'function' ? nextOrUpdater(angleRef.current) : nextOrUpdater;
    angleRef.current = next;
    setAngle(next);
  }, []);

  const triggerSpin = useCallback(
    (durationMs = 1050, degrees = 360) => {
      stopAnimations();
      const startAngle = angleRef.current;
      const startTime = performance.now();
      setIsSpinning(true);

      const frame = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / durationMs);
        const eased = easeInOutCubic(progress);
        const next = startAngle + degrees * eased;
        angleRef.current = next;
        setAngle(next);

        if (progress < 1) {
          spinRafRef.current = requestAnimationFrame(frame);
        } else {
          spinRafRef.current = null;
          setIsSpinning(false);
        }
      };

      spinRafRef.current = requestAnimationFrame(frame);
    },
    [stopAnimations],
  );

  const startCoast = useCallback((initialVelocity: number) => {
    if (coastRafRef.current !== null) {
      cancelAnimationFrame(coastRafRef.current);
      coastRafRef.current = null;
    }
    let velocity = initialVelocity;

    const step = () => {
      if (Math.abs(velocity) < 0.2) {
        coastRafRef.current = null;
        return;
      }
      const next = angleRef.current + velocity;
      angleRef.current = next;
      setAngle(next);
      velocity *= 0.92;
      coastRafRef.current = requestAnimationFrame(step);
    };

    coastRafRef.current = requestAnimationFrame(step);
  }, []);

  const normalizedAngle = ((Math.round(angle) % 360) + 360) % 360;

  return {
    angle,
    normalizedAngle,
    isSpinning,
    setAngleImmediate,
    triggerSpin,
    startCoast,
    stopAnimations,
  };
}

interface Magic360ImageProps {
  frontSrc: string;
  backSrc?: string | null;
  alt: string;
  angle: number;
  isMagicActive?: boolean;
  imgClassName?: string;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
}

/**
 * Renders any cake photo on a true 360° 3D turntable stage so horizontal drag,
 * arrow keys, and double-click 360° magic spins smoothly rotate every cake photo
 * around its vertical pedestal axis without mirroring or disappearing edge-on.
 */
export function Magic360Image({
  frontSrc,
  backSrc,
  alt,
  angle,
  isMagicActive = false,
  imgClassName = 'w-full h-auto max-h-[340px] rounded-2xl object-contain mx-auto drop-shadow-[0_22px_30px_rgba(35,20,14,0.16)]',
  loading,
  fetchPriority,
}: Magic360ImageProps) {
  return (
    <div
      className="relative w-full flex items-center justify-center"
      style={{ perspective: '1100px' }}
    >
      {isMagicActive && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20">
          <Sparkles className="absolute top-1 right-4 h-5 w-5 text-[var(--accent-gold-warm)] animate-pulse drop-shadow-sm" />
          <Sparkles className="absolute bottom-2 left-4 h-4 w-4 text-[var(--accent-gold-warm)] animate-bounce" />
        </div>
      )}

      <div
        className="relative w-full flex items-center justify-center will-change-transform"
        style={{
          transformStyle: 'preserve-3d',
          transform: `rotateY(${angle}deg) scale(${isMagicActive ? 1.04 : 1})`,
        }}
      >
        {/* Front Face (0°–90° and 270°–360°) */}
        <div
          className="w-full flex items-center justify-center"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
        >
          <img
            src={frontSrc}
            alt={alt}
            loading={loading}
            fetchPriority={fetchPriority}
            draggable={false}
            className={imgClassName}
          />
        </div>

        {/* Reverse Face (90°–270°) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center"
          style={{
            transform: 'rotateY(180deg)',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
        >
          <img
            src={backSrc || frontSrc}
            alt=""
            loading={loading}
            draggable={false}
            className={imgClassName}
          />
        </div>
      </div>
    </div>
  );
}

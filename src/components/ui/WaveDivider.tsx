import type { CSSProperties } from 'react';

export interface WaveDividerProps {
  /** Background color of the outgoing section above the divider */
  fromColor: string;
  /** Background color of the incoming section below the divider */
  toColor: string;
  /** Slope direction of the organic S-curve */
  direction?: 'left-down' | 'right-down';
  /** Mirror horizontally */
  flip?: boolean;
  /** Optional desktop height override in px (default 72px desktop, 36px mobile via CSS) */
  className?: string;
}

/**
 * Organic full-width SVG S-curve wave transition matching DESIGN.md Sections 4 & 14.
 * Uses -1px vertical overlap and preserveAspectRatio="none" to prevent subpixel seams.
 */
export function WaveDivider({
  fromColor,
  toColor,
  direction = 'left-down',
  flip = false,
  className = '',
}: WaveDividerProps) {
  const path =
    direction === 'left-down'
      ? 'M0,18 C320,96 780,-14 1440,54 L1440,100 L0,100 Z'
      : 'M0,58 C460,-10 980,96 1440,18 L1440,100 L0,100 Z';

  const containerStyle: CSSProperties = {
    backgroundColor: fromColor,
    marginTop: '-1px',
    marginBottom: '-1px',
  };

  return (
    <div
      aria-hidden="true"
      className={`relative w-full overflow-hidden leading-none select-none ${className}`}
      style={containerStyle}
    >
      <svg
        viewBox="0 0 1440 100"
        preserveAspectRatio="none"
        className={`block w-full h-[36px] md:h-[68px] xl:h-[82px] ${flip ? '-scale-x-100' : ''}`}
      >
        <path d={path} fill={toColor} />
      </svg>
    </div>
  );
}

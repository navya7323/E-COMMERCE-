import type { CSSProperties } from 'react';

export type CakeFlavorTheme = 'chocolate' | 'vanilla' | 'strawberry' | 'red-velvet';

const FLAVOR_PALETTES: Record<
  CakeFlavorTheme,
  { sponge: string; frosting: string; drip: string; garnish: string; accent: string }
> = {
  chocolate: {
    sponge: '#3B1E14',
    frosting: '#5C3120',
    drip: '#26110A',
    garnish: '#C89B6E',
    accent: '#4A2517',
  },
  vanilla: {
    sponge: '#F3DFC1',
    frosting: '#FFF9F2',
    drip: '#EAD4B4',
    garnish: '#C89B6E',
    accent: '#D8B98D',
  },
  strawberry: {
    sponge: '#F2C6CC',
    frosting: '#F9E6E8',
    drip: '#B85D66',
    garnish: '#8F3943',
    accent: '#D97B84',
  },
  'red-velvet': {
    sponge: '#7A1F28',
    frosting: '#FAF3EB',
    drip: '#9E2A35',
    garnish: '#C89B6E',
    accent: '#5E151C',
  },
};

export function inferFlavorTheme(slugOrTags: string | string[]): CakeFlavorTheme {
  const joined = Array.isArray(slugOrTags) ? slugOrTags.join(' ').toLowerCase() : slugOrTags.toLowerCase();
  if (joined.includes('vanilla')) return 'vanilla';
  if (joined.includes('strawberry') || joined.includes('berry')) return 'strawberry';
  if (joined.includes('red-velvet') || joined.includes('red velvet') || joined.includes('velvet')) return 'red-velvet';
  return 'chocolate';
}

/**
 * High-detail studio-lit pedestal cake illustration used when product image URLs are not yet uploaded.
 */
export function SculpturalCakeArt({
  theme = 'chocolate',
  rotationDeg = 0,
  showMagicSparkles = false,
  className = '',
}: {
  theme?: CakeFlavorTheme;
  rotationDeg?: number;
  showMagicSparkles?: boolean;
  className?: string;
}) {
  const p = FLAVOR_PALETTES[theme];
  const shiftX = Math.sin((rotationDeg * Math.PI) / 180) * 14;

  return (
    <div className={`relative select-none ${className}`}>
      {/* Grounded ambient occlusion shadow */}
      <div
        aria-hidden="true"
        className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[78%] h-8 rounded-full pointer-events-none"
        style={{ background: 'var(--shadow-pedestal-ambient)' }}
      />

      <svg
        viewBox="0 0 420 380"
        className="w-full h-auto drop-shadow-[0_24px_32px_rgba(35,20,14,0.14)]"
        role="img"
        aria-label={`${theme} artisanal cake on marble pedestal`}
      >
        <defs>
          <linearGradient id={`frost-${theme}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={p.accent} />
            <stop offset="38%" stopColor={p.frosting} />
            <stop offset="100%" stopColor={p.sponge} />
          </linearGradient>
          <linearGradient id={`marble-${theme}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#E6DDD4" />
            <stop offset="50%" stopColor="#FAF6F2" />
            <stop offset="100%" stopColor="#D6C9BD" />
          </linearGradient>
        </defs>

        {/* Marble Pedestal Base */}
        <ellipse cx="210" cy="340" rx="72" ry="14" fill={`url(#marble-${theme})`} />
        <path d="M185,292 C192,312 190,328 168,338 L252,338 C230,328 228,312 235,292 Z" fill={`url(#marble-${theme})`} />
        <ellipse cx="210" cy="288" rx="152" ry="22" fill="#EDE5DC" stroke="#D2C3B5" strokeWidth="1.5" />
        <ellipse cx="210" cy="285" rx="146" ry="18" fill="#FBF8F4" />

        {/* Cake Body */}
        <path
          d="M98,136 L98,266 C98,284 322,284 322,266 L322,136 Z"
          fill={`url(#frost-${theme})`}
        />
        <ellipse cx="210" cy="136" rx="112" ry="22" fill={p.frosting} />

        {/* Crumb / Nut Skirt at Base */}
        <g fill={p.drip} opacity="0.88">
          <circle cx="122" cy="272" r="4" />
          <circle cx="145" cy="276" r="5" />
          <circle cx="174" cy="279" r="3.5" />
          <circle cx="206" cy="280" r="4.5" />
          <circle cx="238" cy="278" r="4" />
          <circle cx="268" cy="275" r="5" />
          <circle cx="294" cy="271" r="3.5" />
        </g>

        {/* Silky Ganache Drip (shifts subtly with 360° turntable angle) */}
        <g transform={`translate(${shiftX * 0.45}, 0)`}>
          <ellipse cx="210" cy="136" rx="112" ry="21" fill={p.drip} />
          <path
            d="M102,138 C102,185 118,185 118,150 C126,154 132,208 143,208 C154,208 153,156 164,158 C172,160 174,230 186,230 C198,230 198,162 210,162 C222,162 224,218 236,218 C248,218 248,160 258,158 C268,156 270,198 281,198 C292,198 292,152 302,150 C310,148 318,176 318,142 Z"
            fill={p.drip}
          />
        </g>

        {/* Piped Rosettes & Chocolate Curls Crown */}
        <g transform={`translate(${shiftX * 0.7}, 0)`}>
          <ellipse cx="152" cy="126" rx="22" ry="14" fill={p.frosting} stroke={p.drip} strokeWidth="1" />
          <ellipse cx="210" cy="120" rx="26" ry="16" fill={p.frosting} stroke={p.drip} strokeWidth="1" />
          <ellipse cx="268" cy="126" rx="22" ry="14" fill={p.frosting} stroke={p.drip} strokeWidth="1" />
          <polygon points="184,112 206,72 222,114" fill={p.drip} stroke={p.garnish} strokeWidth="1.2" />
          <polygon points="214,114 238,78 250,116" fill={p.sponge} stroke={p.garnish} strokeWidth="1" />
          <polygon points="154,116 170,86 186,118" fill={p.sponge} stroke={p.garnish} strokeWidth="1" />
          {/* Gold leaf flecks */}
          <circle cx="195" cy="108" r="2.5" fill={p.garnish} />
          <circle cx="228" cy="104" r="2" fill={p.garnish} />
          <circle cx="176" cy="124" r="2.2" fill={p.garnish} />
        </g>

        {/* Double-Click Magic Sparkle Overlay */}
        {showMagicSparkles && (
          <g fill="#C89B6E">
            <circle cx="84" cy="96" r="3.5" opacity="0.9" />
            <circle cx="332" cy="88" r="4" opacity="0.9" />
            <circle cx="352" cy="166" r="2.5" opacity="0.8" />
            <circle cx="68" cy="178" r="3" opacity="0.8" />
            <path d="M210,44 L214,56 L226,60 L214,64 L210,76 L206,64 L194,60 L206,56 Z" opacity="0.95" />
          </g>
        )}
      </svg>
    </div>
  );
}

/**
 * 4-stage sequential assembly artwork ("The Cake Comes Alive").
 */
export function AssemblyStageArt({ stage }: { stage: 1 | 2 | 3 | 4 }) {
  return (
    <svg viewBox="0 0 220 180" className="w-full max-w-[180px] h-auto mx-auto" aria-hidden="true">
      {/* Wooden Pedestal */}
      <ellipse cx="110" cy="156" rx="40" ry="7" fill="#4A2A1D" />
      <rect x="98" y="136" width="24" height="20" rx="4" fill="#5A3323" />
      <ellipse cx="110" cy="134" rx="76" ry="12" fill="#6F412D" />
      <ellipse cx="110" cy="131" rx="72" ry="9" fill="#8A543B" />

      {/* Stage 1+: Sponge Base */}
      <path d="M52,96 L52,126 C52,134 168,134 168,126 L168,96 Z" fill="#9E623B" />
      <ellipse cx="110" cy="96" rx="58" ry="10" fill="#B5754A" />

      {/* Stage 2+: Whipped Cream */}
      {stage >= 2 && (
        <>
          <path d="M50,80 L50,124 C50,133 170,133 170,124 L170,80 Z" fill="#F8F1EA" />
          <ellipse cx="110" cy="80" rx="60" ry="11" fill="#FFFDFB" />
        </>
      )}

      {/* Stage 3+: Silky Ganache Pour */}
      {stage >= 3 && (
        <>
          <ellipse cx="110" cy="80" rx="60" ry="11" fill="#2A140C" />
          <path
            d="M52,82 C52,102 64,102 64,88 C74,88 76,112 86,112 C96,112 96,90 108,90 C120,90 122,115 134,115 C146,115 146,88 156,88 C164,88 168,104 168,84 Z"
            fill="#2A140C"
          />
          {stage === 3 && <path d="M104,20 L116,20 L113,78 L107,78 Z" fill="#3B1D12" />}
        </>
      )}

      {/* Stage 4: Final Decoration */}
      {stage === 4 && (
        <g>
          <ellipse cx="86" cy="74" rx="12" ry="7" fill="#522B1B" />
          <ellipse cx="110" cy="71" rx="14" ry="8" fill="#522B1B" />
          <ellipse cx="134" cy="74" rx="12" ry="7" fill="#522B1B" />
          <polygon points="98,66 110,44 120,66" fill="#24110A" stroke="#C89B6E" strokeWidth="1" />
          <circle cx="110" cy="60" r="2" fill="#C89B6E" />
        </g>
      )}
    </svg>
  );
}

/**
 * Straight-on 0° macro cross-section cake slice for "THE CAKE DNA" interactive layer map.
 */
export function CakeDnaSliceArt({
  activeLayerIndex,
  onHoverLayer,
}: {
  activeLayerIndex: number | null;
  onHoverLayer: (index: number | null) => void;
}) {
  const layerStyle = (idx: number): CSSProperties => ({
    filter: activeLayerIndex === idx ? 'brightness(1.12)' : 'brightness(1)',
    transition: 'all 250ms cubic-bezier(0.22, 1, 0.36, 1)',
    cursor: 'pointer',
  });

  return (
    <svg
      viewBox="0 0 360 320"
      className="w-full max-w-[340px] h-auto mx-auto drop-shadow-[0_18px_28px_rgba(35,20,14,0.14)]"
      role="img"
      aria-label="Cross-section of layered chocolate cake slice"
    >
      {/* Ground Shadow */}
      <ellipse cx="180" cy="276" rx="130" ry="18" fill="rgba(35,20,14,0.12)" />

      {/* Layer 4 (index 3): Chocolate Crunch Base */}
      <g
        style={layerStyle(3)}
        onMouseEnter={() => onHoverLayer(3)}
        onMouseLeave={() => onHoverLayer(null)}
      >
        <polygon points="56,226 304,226 286,258 74,258" fill="#2A150D" />
        <rect x="64" y="232" width="230" height="16" rx="3" fill="#3A1E13" />
        <circle cx="110" cy="242" r="3" fill="#C89B6E" />
        <circle cx="176" cy="240" r="3.5" fill="#C89B6E" />
        <circle cx="242" cy="243" r="3" fill="#C89B6E" />
      </g>

      {/* Layer 3 (index 2): Cocoa Sponge */}
      <g
        style={layerStyle(2)}
        onMouseEnter={() => onHoverLayer(2)}
        onMouseLeave={() => onHoverLayer(null)}
      >
        <polygon points="58,176 302,176 304,226 56,226" fill="#4D281B" />
        <line x1="72" y1="196" x2="288" y2="196" stroke="#361A10" strokeWidth="2" strokeDasharray="4 6" />
      </g>

      {/* Layer 2 (index 1): Whipped Cream */}
      <g
        style={layerStyle(1)}
        onMouseEnter={() => onHoverLayer(1)}
        onMouseLeave={() => onHoverLayer(null)}
      >
        <polygon points="62,134 298,134 302,176 58,176" fill="#FAF4ED" />
        <line x1="70" y1="154" x2="292" y2="154" stroke="#EADFD3" strokeWidth="2" />
      </g>

      {/* Layer 1 (index 0): Belgian Chocolate Ganache + Curls */}
      <g
        style={layerStyle(0)}
        onMouseEnter={() => onHoverLayer(0)}
        onMouseLeave={() => onHoverLayer(null)}
      >
        <polygon points="66,92 294,92 298,134 62,134" fill="#27120B" />
        <polygon points="108,92 128,58 148,92" fill="#3B1C11" stroke="#C89B6E" strokeWidth="1" />
        <polygon points="164,92 186,52 208,92" fill="#231009" stroke="#C89B6E" strokeWidth="1" />
        <polygon points="218,92 238,62 258,92" fill="#3B1C11" stroke="#C89B6E" strokeWidth="1" />
      </g>
    </svg>
  );
}

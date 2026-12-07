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

export type BespokeSizeId = '500g' | '1kg' | '1.5kg' | '2kg-2tier' | '3kg-2tier' | '4.5kg-3tier';
export type BespokeShapeId = 'round' | 'heart' | 'square' | 'hexagon';
export type BespokeSpongeId =
  | 'belgian-cocoa'
  | 'madagascar-vanilla'
  | 'red-velvet'
  | 'almond-berry'
  | 'hazelnut-espresso'
  | 'pistachio-cardamom'
  | 'biscoff-spice'
  | 'lemon-blueberry';
export type BespokeFillingId =
  | 'dark-ganache'
  | 'salted-caramel'
  | 'strawberry-compote'
  | 'mascarpone'
  | 'ferrero-praline'
  | 'raspberry-rose'
  | 'biscoff-cream'
  | 'mango-passion';
export type BespokeFinishId =
  | 'truffle-drip'
  | 'swiss-buttercream'
  | 'floral-botanical'
  | 'edible-photo'
  | 'ombre-macaron'
  | 'velvet-mirror'
  | 'rustic-berries'
  | 'ferrero-gold';

const SPONGE_COLORS: Record<BespokeSpongeId, { main: string; crumb: string; speck?: string }> = {
  'belgian-cocoa': { main: '#4A2517', crumb: '#2E140B' },
  'madagascar-vanilla': { main: '#F4DFC0', crumb: '#DEC095' },
  'red-velvet': { main: '#8A1C26', crumb: '#631018' },
  'almond-berry': { main: '#EAC6C0', crumb: '#C97B84', speck: '#9E3446' },
  'hazelnut-espresso': { main: '#5D3B28', crumb: '#3C2316', speck: '#24120A' },
  'pistachio-cardamom': { main: '#A8BE89', crumb: '#7E995F', speck: '#58703E' },
  'biscoff-spice': { main: '#B8743B', crumb: '#8F5322', speck: '#693914' },
  'lemon-blueberry': { main: '#F6E394', crumb: '#DFC55F', speck: '#4A4E8C' },
};

const FILLING_COLORS: Record<BespokeFillingId, { fill: string; highlight: string }> = {
  'dark-ganache': { fill: '#26110A', highlight: '#522C1D' },
  'salted-caramel': { fill: '#C87D32', highlight: '#E5A65B' },
  'strawberry-compote': { fill: '#B83A4B', highlight: '#DE6A78' },
  mascarpone: { fill: '#FFF9F2', highlight: '#EADFD2' },
  'ferrero-praline': { fill: '#6C3A1F', highlight: '#C89B6E' },
  'raspberry-rose': { fill: '#C84B6E', highlight: '#F090AC' },
  'biscoff-cream': { fill: '#D48A46', highlight: '#F0B67D' },
  'mango-passion': { fill: '#F2A922', highlight: '#FFD166' },
};

const FINISH_STYLES: Record<
  BespokeFinishId,
  {
    coatLeft: string;
    coatMid: string;
    coatRight: string;
    topColor: string;
    borderColor: string;
  }
> = {
  'truffle-drip': {
    coatLeft: '#4A2517',
    coatMid: '#5E3221',
    coatRight: '#3B1C11',
    topColor: '#26110A',
    borderColor: '#26110A',
  },
  'swiss-buttercream': {
    coatLeft: '#EFE4D6',
    coatMid: '#FFFBF6',
    coatRight: '#E3D3BF',
    topColor: '#FFF9F0',
    borderColor: '#E5C9A8',
  },
  'floral-botanical': {
    coatLeft: '#F7E7E6',
    coatMid: '#FFF8F6',
    coatRight: '#EBD3D1',
    topColor: '#FBF1EF',
    borderColor: '#C89B6E',
  },
  'edible-photo': {
    coatLeft: '#402218',
    coatMid: '#FBF6EE',
    coatRight: '#E6D6C4',
    topColor: '#FFF9F2',
    borderColor: '#C89B6E',
  },
  'ombre-macaron': {
    coatLeft: '#D67B88',
    coatMid: '#F7D8DC',
    coatRight: '#C46473',
    topColor: '#FCEEEF',
    borderColor: '#E2A2AC',
  },
  'velvet-mirror': {
    coatLeft: '#5B1620',
    coatMid: '#8C2332',
    coatRight: '#420E16',
    topColor: '#731A27',
    borderColor: '#D4AF37',
  },
  'rustic-berries': {
    coatLeft: '#F4EDE4',
    coatMid: '#FCF9F5',
    coatRight: '#E9DDD0',
    topColor: '#FAF5EE',
    borderColor: '#9E3446',
  },
  'ferrero-gold': {
    coatLeft: '#3E2014',
    coatMid: '#59301F',
    coatRight: '#2D160D',
    topColor: '#361A0E',
    borderColor: '#D4AF37',
  },
};

function CakeTierBlock({
  cx,
  bottomY,
  rx,
  height,
  shapeId,
  spongeId,
  fillingId,
  finishId,
  showTopDecor,
  photoUrl,
  isGrand,
}: {
  cx: number;
  bottomY: number;
  rx: number;
  height: number;
  shapeId: BespokeShapeId;
  spongeId: BespokeSpongeId;
  fillingId: BespokeFillingId;
  finishId: BespokeFinishId;
  showTopDecor: boolean;
  photoUrl?: string;
  isGrand?: boolean;
}) {
  const topY = bottomY - height;
  const ry = Math.max(11, Math.round(rx * 0.2));
  const sponge = SPONGE_COLORS[spongeId];
  const filling = FILLING_COLORS[fillingId];
  const finish = FINISH_STYLES[finishId];

  const leftX = cx - rx;
  const rightX = cx + rx;

  const cutStart = shapeId === 'square' ? cx + rx * 0.1 : cx + rx * 0.14;
  const cutEnd = shapeId === 'square' ? cx + rx * 0.68 : cx + rx * 0.7;
  const layerH = height / 5;
  const gradId = `tier-coat-${finishId}-${shapeId}-${Math.round(rx)}-${Math.round(topY)}`;

  const isSemiNaked = finishId === 'rustic-berries';

  // Shape-specific cylinder & top surface geometry
  const renderTierBody = () => {
    if (shapeId === 'square') {
      const topPeakY = topY - ry * 0.9;
      const topBaseY = topY + ry * 0.9;
      const botBaseY = bottomY + ry * 0.9;
      return (
        <g>
          {/* Left isometric face */}
          <polygon
            points={`${leftX},${topY} ${cx},${topBaseY} ${cx},${botBaseY} ${leftX},${bottomY}`}
            fill={finish.coatLeft}
          />
          {/* Right isometric face */}
          <polygon
            points={`${cx},${topBaseY} ${rightX},${topY} ${rightX},${bottomY} ${cx},${botBaseY}`}
            fill={finish.coatRight}
          />
          {/* Top square diamond */}
          <polygon
            points={`${cx},${topPeakY} ${rightX},${topY} ${cx},${topBaseY} ${leftX},${topY}`}
            fill={finish.topColor}
            stroke={finish.borderColor}
            strokeWidth="0.8"
          />
        </g>
      );
    }

    if (shapeId === 'hexagon') {
      const f1 = cx - rx * 0.5;
      const f2 = cx + rx * 0.5;
      const frontTopY = topY + ry * 0.85;
      const backTopY = topY - ry * 0.85;
      const frontBotY = bottomY + ry * 0.85;
      return (
        <g>
          {/* Left facet */}
          <polygon
            points={`${leftX},${topY} ${f1},${frontTopY} ${f1},${frontBotY} ${leftX},${bottomY}`}
            fill={finish.coatLeft}
          />
          {/* Center facet */}
          <polygon
            points={`${f1},${frontTopY} ${f2},${frontTopY} ${f2},${frontBotY} ${f1},${frontBotY}`}
            fill={finish.coatMid}
          />
          {/* Right facet */}
          <polygon
            points={`${f2},${frontTopY} ${rightX},${topY} ${rightX},${bottomY} ${f2},${frontBotY}`}
            fill={finish.coatRight}
          />
          {/* Top Hexagon */}
          <polygon
            points={`${f1},${backTopY} ${f2},${backTopY} ${rightX},${topY} ${f2},${frontTopY} ${f1},${frontTopY} ${leftX},${topY}`}
            fill={finish.topColor}
            stroke={finish.borderColor}
            strokeWidth="0.8"
          />
        </g>
      );
    }

    if (shapeId === 'heart') {
      const lobeW = rx * 0.5;
      const topFrontY = topY + ry * 1.15;
      const botFrontY = bottomY + ry * 1.15;
      return (
        <g>
          {/* Sculpted Heart Side Contour with center crease */}
          <path
            d={`M${leftX},${topY} L${leftX},${bottomY} Q${cx - rx * 0.45},${bottomY + ry * 0.65} ${cx},${botFrontY} Q${cx + rx * 0.45},${bottomY + ry * 0.65} ${rightX},${bottomY} L${rightX},${topY} Z`}
            fill={`url(#${gradId})`}
          />
          {/* Subtle front point highlight */}
          <line
            x1={cx}
            y1={topFrontY}
            x2={cx}
            y2={botFrontY}
            stroke={finish.coatLeft}
            strokeWidth="1.5"
            opacity="0.45"
          />
          {/* Top Heart Surface */}
          <path
            d={`M${cx},${topY - ry * 0.35}
                C${cx - lobeW * 0.35},${topY - ry * 1.35} ${leftX},${topY - ry * 0.95} ${leftX},${topY}
                C${leftX},${topY + ry * 0.55} ${cx - rx * 0.4},${topY + ry * 0.85} ${cx},${topFrontY}
                C${cx + rx * 0.4},${topY + ry * 0.85} ${rightX},${topY + ry * 0.55} ${rightX},${topY}
                C${rightX},${topY - ry * 0.95} ${cx + lobeW * 0.35},${topY - ry * 1.35} ${cx},${topY - ry * 0.35} Z`}
            fill={finish.topColor}
            stroke={finish.borderColor}
            strokeWidth="0.9"
          />
        </g>
      );
    }

    // Default: Round
    return (
      <g>
        <path
          d={`M${leftX},${topY} L${leftX},${bottomY} A${rx} ${ry} 0 0 0 ${rightX},${bottomY} L${rightX},${topY} Z`}
          fill={`url(#${gradId})`}
        />
        <ellipse cx={cx} cy={topY} rx={rx} ry={ry} fill={finish.topColor} />
      </g>
    );
  };

  return (
    <g>
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={finish.coatLeft} />
          <stop offset="45%" stopColor={finish.coatMid} />
          <stop offset="100%" stopColor={finish.coatRight} />
        </linearGradient>
      </defs>

      {renderTierBody()}

      {/* Semi-naked rustic cream reveals subtle sponge bands across entire tier */}
      {isSemiNaked && (
        <g opacity="0.42">
          <rect
            x={leftX + 6}
            y={topY + height * 0.24}
            width={rx * 2 - 12}
            height={height * 0.14}
            rx={3}
            fill={sponge.main}
          />
          <rect
            x={leftX + 6}
            y={topY + height * 0.58}
            width={rx * 2 - 12}
            height={height * 0.14}
            rx={3}
            fill={sponge.main}
          />
        </g>
      )}

      {/* Horizontal Buttercream Piping Ribbons when Swiss Buttercream or Grand */}
      {(finishId === 'swiss-buttercream' || isGrand) && shapeId === 'round' && (
        <g opacity="0.55" stroke={finish.borderColor} strokeWidth="2" fill="none">
          <path d={`M${leftX},${topY + height * 0.35} A${rx} ${ry * 0.7} 0 0 0 ${rightX},${topY + height * 0.35}`} />
          <path d={`M${leftX},${topY + height * 0.68} A${rx} ${ry * 0.7} 0 0 0 ${rightX},${topY + height * 0.68}`} />
        </g>
      )}

      {/* Glossy Mirror Glaze Sheen */}
      {finishId === 'velvet-mirror' && (
        <path
          d={`M${leftX + rx * 0.18},${topY + 14} Q${leftX + rx * 0.28},${topY + height * 0.5} ${leftX + rx * 0.2},${bottomY - 14}`}
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="6"
          strokeLinecap="round"
          fill="none"
        />
      )}

      {/* Exposed Layered Sponge & Filling Slice Window */}
      <g>
        <rect
          x={cutStart}
          y={topY + 12}
          width={cutEnd - cutStart}
          height={Math.max(24, height - 16)}
          rx={4}
          fill={sponge.main}
          stroke={finish.borderColor}
          strokeWidth="1.2"
        />
        <rect
          x={cutStart + 1}
          y={topY + 13}
          width={cutEnd - cutStart - 2}
          height={layerH * 1.05}
          fill={sponge.main}
        />
        <rect
          x={cutStart + 1}
          y={topY + 13 + layerH * 1.05}
          width={cutEnd - cutStart - 2}
          height={Math.max(5, layerH * 0.6)}
          fill={filling.fill}
        />
        <line
          x1={cutStart + 3}
          y1={topY + 15 + layerH * 1.05}
          x2={cutEnd - 3}
          y2={topY + 15 + layerH * 1.05}
          stroke={filling.highlight}
          strokeWidth="1.4"
        />
        <rect
          x={cutStart + 1}
          y={topY + 13 + layerH * 1.65}
          width={cutEnd - cutStart - 2}
          height={layerH * 1.05}
          fill={sponge.main}
        />
        <rect
          x={cutStart + 1}
          y={topY + 13 + layerH * 2.7}
          width={cutEnd - cutStart - 2}
          height={Math.max(5, layerH * 0.6)}
          fill={filling.fill}
        />
        <rect
          x={cutStart + 1}
          y={topY + 13 + layerH * 3.3}
          width={cutEnd - cutStart - 2}
          height={Math.max(6, height - 16 - layerH * 3.3)}
          fill={sponge.crumb}
        />
        {sponge.speck && (
          <g fill={sponge.speck}>
            <circle cx={cutStart + 8} cy={topY + 20} r="1.5" />
            <circle cx={cutEnd - 10} cy={topY + 24} r="1.5" />
            <circle cx={cutStart + 14} cy={topY + height * 0.56} r="1.5" />
            <circle cx={cutEnd - 12} cy={topY + height * 0.62} r="1.5" />
          </g>
        )}
      </g>

      {/* Drip overlay for Truffle Drip or Ferrero Gold on Round/Heart/Square/Hex */}
      {(finishId === 'truffle-drip' || finishId === 'ferrero-gold') && (
        <path
          d={`M${leftX + 4},${topY + 6}
            C${leftX + 5},${topY + 34} ${leftX + rx * 0.2},${topY + 34} ${leftX + rx * 0.22},${topY + 14}
            C${leftX + rx * 0.3},${topY + 16} ${leftX + rx * 0.34},${topY + 44} ${leftX + rx * 0.44},${topY + 44}
            C${leftX + rx * 0.54},${topY + 44} ${leftX + rx * 0.56},${topY + 16} ${leftX + rx * 0.68},${topY + 18}
            C${leftX + rx * 0.8},${topY + 20} ${cx - 8},${topY + 48} ${cx + 2},${topY + 48}
            C${cx + 14},${topY + 48} ${cx + 16},${topY + 18} ${cx + rx * 0.35},${topY + 20}
            C${cx + rx * 0.5},${topY + 22} ${rightX - 18},${topY + 36} ${rightX - 10},${topY + 32}
            C${rightX - 4},${topY + 28} ${rightX - 3},${topY + 10} ${rightX - 2},${topY + 6} Z`}
          fill={finishId === 'ferrero-gold' ? '#361A0E' : '#26110A'}
          opacity="0.92"
        />
      )}

      {/* Botanical Blooms & Gold Leaf side detail */}
      {finishId === 'floral-botanical' && (
        <g>
          <ellipse cx={leftX + rx * 0.34} cy={topY + height * 0.58} rx="9" ry="4.5" transform={`rotate(-28 ${leftX + rx * 0.34} ${topY + height * 0.58})`} fill="#7A9173" />
          <ellipse cx={leftX + rx * 0.5} cy={topY + height * 0.65} rx="8" ry="4" transform={`rotate(22 ${leftX + rx * 0.5} ${topY + height * 0.65})`} fill="#8FA887" />
          <circle cx={leftX + rx * 0.42} cy={topY + height * 0.58} r="7.5" fill="#D98A92" />
          <circle cx={leftX + rx * 0.42} cy={topY + height * 0.58} r="2.8" fill="#C89B6E" />
          <polygon points={`${cx - 24},${topY + height * 0.38} ${cx - 16},${topY + height * 0.33} ${cx - 12},${topY + height * 0.42}`} fill="#D4AF37" />
        </g>
      )}

      {/* Base Pearl / Piping Border */}
      <g
        fill={finishId === 'swiss-buttercream' ? '#FFFDF9' : finish.borderColor}
        stroke={finishId === 'swiss-buttercream' ? '#D9C3AC' : 'none'}
        strokeWidth="0.9"
        opacity="0.92"
      >
        {Array.from({ length: 9 }).map((_, idx) => {
          const t = (idx + 0.5) / 9;
          const bx = leftX + 10 + t * (rx * 2 - 20);
          const yOffset =
            shapeId === 'square' || shapeId === 'heart'
              ? (1 - Math.abs(t - 0.5) * 2) * ry * 0.9
              : Math.sin(t * Math.PI) * ry * 0.72;
          const by = bottomY + yOffset;
          return <circle key={idx} cx={bx} cy={by} r={finishId === 'swiss-buttercream' ? 5 : 3.4} />;
        })}
      </g>

      {/* Top Crown / Medallion Decor on Highest Tier */}
      {showTopDecor && (
        <g>
          {finishId === 'truffle-drip' && (
            <g>
              <ellipse cx={cx - rx * 0.38} cy={topY - 6} rx="13" ry="8" fill="#5C3120" stroke="#26110A" strokeWidth="1" />
              <ellipse cx={cx} cy={topY - 10} rx="16" ry="9" fill="#5C3120" stroke="#26110A" strokeWidth="1" />
              <ellipse cx={cx + rx * 0.38} cy={topY - 6} rx="13" ry="8" fill="#5C3120" stroke="#26110A" strokeWidth="1" />
              <polygon points={`${cx - 16},${topY - 14} ${cx},${topY - 44} ${cx + 12},${topY - 14}`} fill="#26110A" stroke="#C89B6E" strokeWidth="1.2" />
              <polygon points={`${cx + 6},${topY - 12} ${cx + 22},${topY - 38} ${cx + 30},${topY - 10}`} fill="#4A2517" stroke="#C89B6E" strokeWidth="1" />
            </g>
          )}

          {finishId === 'swiss-buttercream' && (
            <g>
              {[-0.46, -0.23, 0, 0.23, 0.46].map((offset, idx) => (
                <g key={idx}>
                  <ellipse cx={cx + rx * offset} cy={topY - 7} rx="13" ry="8" fill="#FFFDF9" stroke="#D8B98D" strokeWidth="1.1" />
                  <circle cx={cx + rx * offset} cy={topY - 9} r="2.5" fill={filling.fill} />
                </g>
              ))}
            </g>
          )}

          {finishId === 'floral-botanical' && (
            <g>
              <ellipse cx={cx - 26} cy={topY - 6} rx="11" ry="4.5" transform={`rotate(-18 ${cx - 26} ${topY - 6})`} fill="#7A9173" />
              <ellipse cx={cx + 26} cy={topY - 6} rx="11" ry="4.5" transform={`rotate(18 ${cx + 26} ${topY - 6})`} fill="#7A9173" />
              <circle cx={cx - 15} cy={topY - 11} r="9" fill="#E6A4AB" stroke="#C89B6E" strokeWidth="1" />
              <circle cx={cx + 15} cy={topY - 11} r="9" fill="#E6A4AB" stroke="#C89B6E" strokeWidth="1" />
              <circle cx={cx} cy={topY - 15} r="12" fill="#C85A69" stroke="#C89B6E" strokeWidth="1.2" />
              <circle cx={cx} cy={topY - 15} r="3.8" fill="#D4AF37" />
            </g>
          )}

          {finishId === 'ombre-macaron' && (
            <g>
              {/* Pastel French Macarons on Top */}
              {[-0.3, 0, 0.3].map((off, idx) => {
                const mx = cx + rx * off;
                const my = topY - 10 - (idx === 1 ? 4 : 0);
                const macColor = idx === 0 ? '#E89DA8' : idx === 1 ? '#F7E1D7' : '#C89B6E';
                return (
                  <g key={idx}>
                    <ellipse cx={mx} cy={my + 4} rx="12" ry="5" fill={macColor} />
                    <rect x={mx - 11} y={my} width="22" height="4" rx="2" fill="#FFFDF9" />
                    <ellipse cx={mx} cy={my} rx="12" ry="5" fill={macColor} stroke="#D9A7B0" strokeWidth="0.8" />
                  </g>
                );
              })}
            </g>
          )}

          {finishId === 'velvet-mirror' && (
            <g>
              <ellipse cx={cx} cy={topY - 6} rx={rx * 0.42} ry="10" fill="none" stroke="#D4AF37" strokeWidth="2" />
              <polygon points={`${cx - 10},${topY - 10} ${cx},${topY - 36} ${cx + 10},${topY - 10}`} fill="#D4AF37" />
              <circle cx={cx} cy={topY - 18} r="4" fill="#8C2332" stroke="#D4AF37" strokeWidth="1" />
            </g>
          )}

          {finishId === 'rustic-berries' && (
            <g>
              {/* Fresh Strawberries & Blueberries */}
              <path d={`M${cx - 22},${topY - 4} Q${cx - 14},${topY - 24} ${cx - 6},${topY - 4} Z`} fill="#C42B3E" />
              <path d={`M${cx - 4},${topY - 6} Q${cx + 4},${topY - 28} ${cx + 12},${topY - 6} Z`} fill="#B52234" />
              <circle cx={cx + 22} cy={topY - 7} r="6" fill="#3B4275" />
              <circle cx={cx - 32} cy={topY - 6} r="5.5" fill="#464E8A" />
              <ellipse cx={cx + 6} cy={topY - 22} rx="6" ry="3" fill="#6D8C54" />
            </g>
          )}

          {finishId === 'ferrero-gold' && (
            <g>
              {[-0.32, 0, 0.32].map((off, idx) => (
                <g key={idx}>
                  <circle cx={cx + rx * off} cy={topY - 10 - (idx === 1 ? 4 : 0)} r="10" fill="#D4AF37" stroke="#8C6223" strokeWidth="1" />
                  <circle cx={cx + rx * off - 3} cy={topY - 12 - (idx === 1 ? 4 : 0)} r="3" fill="#6C3A1F" />
                </g>
              ))}
              <polygon points={`${cx - 18},${topY - 18} ${cx - 6},${topY - 42} ${cx + 2},${topY - 18}`} fill="#C87D32" opacity="0.88" stroke="#F7D27A" strokeWidth="1" />
            </g>
          )}

          {finishId === 'edible-photo' && (
            <g>
              <defs>
                <clipPath id="edible-photo-clip">
                  <ellipse cx={cx} cy={topY - 2} rx={Math.min(52, rx * 0.58)} ry={Math.min(22, ry * 0.85)} />
                </clipPath>
              </defs>
              <ellipse
                cx={cx}
                cy={topY - 2}
                rx={Math.min(56, rx * 0.62)}
                ry={Math.min(24, ry * 0.92)}
                fill="#FFFFFF"
                stroke="#C89B6E"
                strokeWidth="2.5"
              />
              {photoUrl ? (
                <image
                  href={photoUrl}
                  x={cx - Math.min(52, rx * 0.58)}
                  y={topY - 2 - Math.min(22, ry * 0.85)}
                  width={Math.min(104, rx * 1.16)}
                  height={Math.min(44, ry * 1.7)}
                  preserveAspectRatio="xMidYMid slice"
                  clipPath="url(#edible-photo-clip)"
                />
              ) : (
                <g>
                  <ellipse cx={cx} cy={topY - 2} rx={Math.min(46, rx * 0.52)} ry={Math.min(16, ry * 0.7)} fill="#F4ECE4" />
                  <text x={cx} y={topY + 2} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#6E4736">
                    PHOTO PRINT
                  </text>
                </g>
              )}
            </g>
          )}
        </g>
      )}
    </g>
  );
}

/**
 * Dynamic Bespoke Cake Preview reflecting selected Size/Tiers (1, 2, 3 tier),
 * Shape (Round, Heart, Square, Hexagon), Sponge, Filling, Finish, and Photo.
 */
export function BespokeCakePreview({
  sizeId,
  shapeId = 'round',
  spongeId,
  fillingId,
  finishId,
  photoUrl,
  className = '',
}: {
  sizeId: BespokeSizeId;
  shapeId?: BespokeShapeId;
  spongeId: BespokeSpongeId;
  fillingId: BespokeFillingId;
  finishId: BespokeFinishId;
  photoUrl?: string;
  className?: string;
}) {
  const isThreeTier = sizeId === '4.5kg-3tier';
  const isTwoTier = sizeId === '2kg-2tier' || sizeId === '3kg-2tier';
  const isGrand = sizeId === '3kg-2tier' || isThreeTier;
  const isTall = sizeId === '1.5kg';
  const isPetite = sizeId === '500g';

  const bottomRx = isThreeTier ? 136 : isGrand ? 130 : isTwoTier ? 118 : isPetite ? 86 : isTall ? 100 : 108;
  const bottomHeight = isThreeTier ? 84 : isGrand ? 100 : isTwoTier ? 90 : isTall ? 138 : isPetite ? 88 : 106;

  const midRx = isThreeTier ? 100 : isGrand ? 84 : 74;
  const midHeight = isThreeTier ? 72 : isGrand ? 80 : 72;

  const topRx = 66;
  const topHeight = 62;

  const baseBottomY = 336;
  const midBottomY = baseBottomY - bottomHeight + 6;
  const topBottomY = midBottomY - midHeight + 6;

  return (
    <div className={`relative select-none ${className}`}>
      <div
        aria-hidden="true"
        className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[82%] h-8 rounded-full pointer-events-none"
        style={{ background: 'var(--shadow-pedestal-ambient)' }}
      />
      <svg
        viewBox="0 0 420 435"
        className="w-full h-auto drop-shadow-[0_24px_32px_rgba(35,20,14,0.14)]"
        role="img"
        aria-label={`Custom ${sizeId} ${shapeId} cake preview with ${spongeId} sponge, ${fillingId} filling, and ${finishId} finish`}
      >
        <defs>
          <linearGradient id="bespoke-marble" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#E6DDD4" />
            <stop offset="50%" stopColor="#FAF6F2" />
            <stop offset="100%" stopColor="#D6C9BD" />
          </linearGradient>
        </defs>

        {/* Marble Pedestal */}
        <ellipse cx="210" cy="404" rx="76" ry="14" fill="url(#bespoke-marble)" />
        <path d="M185,356 C192,376 190,392 168,402 L252,402 C230,392 228,376 235,356 Z" fill="url(#bespoke-marble)" />
        <ellipse cx="210" cy="352" rx={Math.max(136, bottomRx + 28)} ry="22" fill="#EDE5DC" stroke="#D2C3B5" strokeWidth="1.5" />
        <ellipse cx="210" cy="349" rx={Math.max(130, bottomRx + 22)} ry="18" fill="#FBF8F4" />

        {/* Tier 1 (Base / Single) */}
        <CakeTierBlock
          cx={210}
          bottomY={baseBottomY}
          rx={bottomRx}
          height={bottomHeight}
          shapeId={shapeId}
          spongeId={spongeId}
          fillingId={fillingId}
          finishId={finishId}
          showTopDecor={!isTwoTier && !isThreeTier}
          photoUrl={photoUrl}
          isGrand={isGrand}
        />

        {/* Tier 2 (for 2-Tier & 3-Tier) */}
        {(isTwoTier || isThreeTier) && (
          <CakeTierBlock
            cx={210}
            bottomY={midBottomY}
            rx={midRx}
            height={midHeight}
            shapeId={shapeId}
            spongeId={spongeId}
            fillingId={fillingId}
            finishId={finishId}
            showTopDecor={!isThreeTier}
            photoUrl={photoUrl}
            isGrand={isGrand}
          />
        )}

        {/* Tier 3 (Royal 3-Tier) */}
        {isThreeTier && (
          <CakeTierBlock
            cx={210}
            bottomY={topBottomY}
            rx={topRx}
            height={topHeight}
            shapeId={shapeId}
            spongeId={spongeId}
            fillingId={fillingId}
            finishId={finishId}
            showTopDecor
            photoUrl={photoUrl}
            isGrand={isGrand}
          />
        )}
      </svg>
    </div>
  );
}

import type { SceneArtKind } from '../types';

/**
 * Procedural layered SVG atmospheric backdrop tailored to each theme's sceneArt.
 * Adds genuine architectural/environmental art richness to every generated UI.
 */
export function SceneBackdropSvg({
  art,
  accent,
  secondary,
}: {
  art: SceneArtKind;
  accent: string;
  secondary: string;
}) {
  const baseStyle: React.CSSProperties = {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    opacity: 0.24,
    overflow: 'hidden',
  };

  if (art === 'sports-court') {
    return (
      <svg viewBox="0 0 800 140" preserveAspectRatio="none" style={baseStyle} fill="none">
        {/* Court perspective lines & volleyball net mesh */}
        <line x1="0" y1="115" x2="800" y2="115" stroke={accent} strokeWidth="1.5" />
        <line x1="120" y1="140" x2="260" y2="45" stroke={accent} strokeWidth="1" strokeOpacity="0.65" />
        <line x1="680" y1="140" x2="540" y2="45" stroke={accent} strokeWidth="1" strokeOpacity="0.65" />
        <rect x="240" y="24" width="320" height="44" stroke={accent} strokeWidth="1.2" strokeOpacity="0.55" />
        {Array.from({ length: 12 }).map((_, i) => (
          <line key={i} x1={266 + i * 24} y1="24" x2={266 + i * 24} y2="68" stroke={accent} strokeWidth="0.7" strokeOpacity="0.35" />
        ))}
        <circle cx="670" cy="48" r="26" stroke={secondary} strokeWidth="1.5" strokeOpacity="0.65" />
        <path d="M647 38 C665 44, 675 56, 692 58" stroke={secondary} strokeWidth="1" strokeOpacity="0.6" />
        <path d="M652 64 C664 48, 676 38, 686 28" stroke={secondary} strokeWidth="1" strokeOpacity="0.6" />
      </svg>
    );
  }

  if (art === 'palace-pavilion') {
    return (
      <svg viewBox="0 0 800 140" preserveAspectRatio="none" style={baseStyle} fill="none">
        {/* Curved imperial upturned eaves & hanging palace lanterns */}
        <path d="M460 72 Q580 30 700 72 L730 62 Q580 12 430 62 Z" stroke={accent} strokeWidth="1.4" fill={accent} fillOpacity="0.14" />
        <path d="M510 72 L510 135 M650 72 L650 135 M580 54 L580 135" stroke={accent} strokeWidth="1.1" strokeOpacity="0.55" />
        <circle cx="710" cy="86" r="11" stroke={secondary} strokeWidth="1.3" fill={secondary} fillOpacity="0.22" />
        <line x1="710" y1="68" x2="710" y2="75" stroke={accent} strokeWidth="1.2" />
        <line x1="710" y1="97" x2="710" y2="115" stroke={secondary} strokeWidth="1.2" />
        <path d="M40 120 Q160 80 280 120 T520 120" stroke={accent} strokeWidth="0.9" strokeOpacity="0.4" />
      </svg>
    );
  }

  if (art === 'bistro-kitchen') {
    return (
      <svg viewBox="0 0 800 140" preserveAspectRatio="none" style={baseStyle} fill="none">
        {/* Warm steaming bowl, awning scallops & hanging lamp */}
        {Array.from({ length: 10 }).map((_, i) => (
          <path
            key={i}
            d={`M${i * 80} 0 Q${i * 80 + 40} 26 ${(i + 1) * 80} 0`}
            stroke={accent}
            strokeWidth="1.1"
            fill={accent}
            fillOpacity="0.12"
          />
        ))}
        <path d="M610 102 C610 122, 690 122, 690 102 Z" stroke={accent} strokeWidth="1.5" fill={accent} fillOpacity="0.18" />
        <path d="M632 92 Q626 76 636 62 M650 90 Q644 72 654 56 M668 92 Q662 76 672 62" stroke={secondary} strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }

  if (art === 'cyber-skyline') {
    return (
      <svg viewBox="0 0 800 140" preserveAspectRatio="none" style={baseStyle} fill="none">
        <path
          d="M0 140 V95 H48 V60 H92 V105 H140 V42 H195 V110 H260 V75 H310 V140 M470 140 V68 H520 V28 H575 V82 H630 V48 H695 V95 H745 V55 H800 V140"
          stroke={accent}
          strokeWidth="1.2"
          fill={accent}
          fillOpacity="0.1"
        />
        <line x1="0" y1="126" x2="800" y2="126" stroke={secondary} strokeWidth="1" strokeDasharray="8 6" />
        <rect x="536" y="42" width="24" height="6" fill={secondary} fillOpacity="0.6" />
        <rect x="646" y="62" width="30" height="5" fill={accent} fillOpacity="0.6" />
      </svg>
    );
  }

  if (art === 'victorian-fog') {
    return (
      <svg viewBox="0 0 800 140" preserveAspectRatio="none" style={baseStyle} fill="none">
        <path d="M630 140 V44 L650 18 L670 44 V140" stroke={accent} strokeWidth="1.3" fill={accent} fillOpacity="0.12" />
        <circle cx="650" cy="64" r="12" stroke={secondary} strokeWidth="1.3" />
        <line x1="650" y1="64" x2="650" y2="56" stroke={secondary} strokeWidth="1.3" />
        <line x1="650" y1="64" x2="657" y2="66" stroke={secondary} strokeWidth="1.3" />
        <path d="M0 112 Q200 84 400 108 T800 102" stroke={accent} strokeWidth="1" strokeOpacity="0.5" />
      </svg>
    );
  }

  if (art === 'campus-sakura') {
    return (
      <svg viewBox="0 0 800 140" preserveAspectRatio="none" style={baseStyle} fill="none">
        <path d="M520 0 Q600 44 760 28" stroke={accent} strokeWidth="1.5" />
        {[
          [570, 32], [618, 46], [665, 36], [710, 56], [748, 28], [640, 82], [700, 96],
        ].map(([cx, cy], idx) => (
          <g key={idx} transform={`translate(${cx},${cy}) rotate(${idx * 25})`}>
            <ellipse cx="0" cy="-4" rx="4" ry="7" fill={idx % 2 === 0 ? accent : secondary} fillOpacity="0.55" />
            <ellipse cx="4" cy="2" rx="4" ry="7" transform="rotate(72)" fill={accent} fillOpacity="0.4" />
          </g>
        ))}
      </svg>
    );
  }

  if (art === 'xianxia-peaks') {
    return (
      <svg viewBox="0 0 800 140" preserveAspectRatio="none" style={baseStyle} fill="none">
        <path d="M0 140 L110 64 L210 110 L340 42 L470 118 L610 34 L725 96 L800 58 V140 Z" fill={accent} fillOpacity="0.14" stroke={accent} strokeWidth="1.2" />
        <circle cx="678" cy="36" r="18" stroke={secondary} strokeWidth="1.2" fill={secondary} fillOpacity="0.18" />
        <path d="M60 118 Q220 96 380 114 T740 108" stroke={accent} strokeWidth="0.9" strokeOpacity="0.55" />
      </svg>
    );
  }

  if (art === 'urban-night') {
    return (
      <svg viewBox="0 0 800 140" preserveAspectRatio="none" style={baseStyle} fill="none">
        <path d="M480 140 V52 H535 V140 M555 140 V26 H625 V140 M645 140 V64 H715 V140 M730 140 V42 H790 V140" stroke={accent} strokeWidth="1.2" fill={accent} fillOpacity="0.12" />
        <line x1="0" y1="120" x2="800" y2="120" stroke={secondary} strokeWidth="1" strokeOpacity="0.45" />
      </svg>
    );
  }

  // procedural-wave / wasteland / fantasy-citadel
  return (
    <svg viewBox="0 0 800 140" preserveAspectRatio="none" style={baseStyle} fill="none">
      <path d="M0 104 Q160 56 320 96 T640 82 T800 104 V140 H0 Z" fill={accent} fillOpacity="0.14" />
      <path d="M0 122 Q200 78 400 116 T800 94" stroke={secondary} strokeWidth="1.2" strokeOpacity="0.6" />
      <circle cx="700" cy="42" r="22" stroke={accent} strokeWidth="1" strokeDasharray="4 4" />
    </svg>
  );
}

/**
 * Stylized character portrait badge — renders real avatar URL if supplied in JSON,
 * otherwise generates a bespoke layered heraldic portrait emblem harmonizing with theme.
 */
export function CharacterPortrait({
  name,
  glyph,
  avatarUrl,
  accent,
  secondary,
  size = 34,
  square = false,
}: {
  name: string;
  glyph?: string;
  avatarUrl?: string;
  accent: string;
  secondary: string;
  size?: number;
  square?: boolean;
}) {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        style={{
          width: size,
          height: size,
          borderRadius: square ? 6 : '50%',
          objectFit: 'cover',
          border: `1.5px solid ${accent}`,
          flexShrink: 0,
        }}
      />
    );
  }

  const label = (glyph || name || '角').slice(0, 1);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      style={{ flexShrink: 0, borderRadius: square ? 6 : '50%', overflow: 'hidden' }}
    >
      <defs>
        <linearGradient id={`pgrad_${label.charCodeAt(0)}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.32" />
          <stop offset="100%" stopColor={secondary} stopOpacity="0.18" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx={square ? 6 : 20} fill={`url(#pgrad_${label.charCodeAt(0)})`} />
      {/* Subtle stylized bust silhouette behind initial */}
      <circle cx="20" cy="14" r="6" fill={accent} fillOpacity="0.22" />
      <path d="M9 36 C9 26, 31 26, 31 36" fill={accent} fillOpacity="0.22" />
      <rect
        x="1.5"
        y="1.5"
        width="37"
        height="37"
        rx={square ? 5 : 18.5}
        fill="none"
        stroke={accent}
        strokeWidth="1.5"
      />
      <text
        x="20"
        y="25"
        textAnchor="middle"
        fontSize="15"
        fontWeight="700"
        fill={accent}
      >
        {label}
      </text>
    </svg>
  );
}

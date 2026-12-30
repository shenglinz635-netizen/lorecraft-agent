import type { OrnamentStyle } from '../types';

export function CornerOrnaments({
  style,
  color,
}: {
  style: OrnamentStyle;
  color: string;
}) {
  if (style === 'minimal-hairline') return null;

  const renderCorner = (pos: 'tl' | 'tr' | 'bl' | 'br') => {
    const transforms: Record<typeof pos, string> = {
      tl: '',
      tr: 'scale(-1, 1)',
      bl: 'scale(1, -1)',
      br: 'scale(-1, -1)',
    };
    const posStyle: React.CSSProperties = {
      position: 'absolute',
      pointerEvents: 'none',
      width: 24,
      height: 24,
      opacity: 0.78,
      transform: transforms[pos],
      top: pos.startsWith('t') ? 4 : undefined,
      bottom: pos.startsWith('b') ? 4 : undefined,
      left: pos.endsWith('l') ? 4 : undefined,
      right: pos.endsWith('r') ? 4 : undefined,
    };

    if (style === 'cyber-brackets') {
      return (
        <svg key={pos} viewBox="0 0 24 24" style={posStyle} fill="none">
          <path d="M1 14V1H14" stroke={color} strokeWidth="2" />
          <path d="M5 9V5H9" stroke={color} strokeWidth="1" strokeOpacity="0.6" />
        </svg>
      );
    }
    if (style === 'victorian-filigree') {
      return (
        <svg key={pos} viewBox="0 0 24 24" style={posStyle} fill="none">
          <path d="M2 16V4C2 2.9 2.9 2 4 2H16" stroke={color} strokeWidth="1.4" />
          <path d="M5 11C5 7.5 7.5 5 11 5" stroke={color} strokeWidth="1.1" strokeOpacity="0.7" />
          <rect x="4.5" y="4.5" width="3" height="3" transform="rotate(45 6 6)" fill={color} />
        </svg>
      );
    }
    if (style === 'rune-diamond') {
      return (
        <svg key={pos} viewBox="0 0 24 24" style={posStyle} fill="none">
          <path d="M2 15L2 2L15 2" stroke={color} strokeWidth="1.5" />
          <polygon points="7,3 11,7 7,11 3,7" stroke={color} strokeWidth="1" fill="none" />
        </svg>
      );
    }
    if (style === 'sakura-petal') {
      return (
        <svg key={pos} viewBox="0 0 24 24" style={posStyle} fill="none">
          <path d="M3 12C3 6 6 3 12 3" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="5.5" cy="5.5" r="2" fill={color} fillOpacity="0.55" />
        </svg>
      );
    }
    // cloud-scroll (Eastern)
    return (
      <svg key={pos} viewBox="0 0 24 24" style={posStyle} fill="none">
        <path d="M2 18V2H18" stroke={color} strokeWidth="1.5" />
        <path d="M6 14V6H14" stroke={color} strokeWidth="1" strokeOpacity="0.65" />
        <path d="M6 10H10V6" stroke={color} strokeWidth="1" strokeOpacity="0.5" />
      </svg>
    );
  };

  return (
    <>
      {renderCorner('tl')}
      {renderCorner('tr')}
      {renderCorner('bl')}
      {renderCorner('br')}
    </>
  );
}

export function OrnamentalDivider({
  style,
  color,
}: {
  style: OrnamentStyle;
  color: string;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', opacity: 0.72 }}>
      <div style={{ flex: 1, height: 1, background: `linear-gradient(90deg, transparent, ${color})` }} />
      {style === 'cyber-brackets' ? (
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color, letterSpacing: '0.18em' }}>/// HUD ///</span>
      ) : style === 'victorian-filigree' ? (
        <span style={{ fontSize: 11, color }}>❖</span>
      ) : style === 'sakura-petal' ? (
        <span style={{ fontSize: 11, color }}>✿</span>
      ) : (
        <span style={{ fontSize: 10, color }}>◆</span>
      )}
      <div style={{ flex: 1, height: 1, background: `linear-gradient(90deg, ${color}, transparent)` }} />
    </div>
  );
}

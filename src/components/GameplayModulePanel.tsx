import { Award, ChefHat, Crown, Layers, ShieldAlert, Trophy } from 'lucide-react';
import type { GameplayModuleData, UISpec } from '../types';

export function GameplayModulePanel({
  module,
  spec,
  isMobile,
  highlighted,
}: {
  module: GameplayModuleData;
  spec: UISpec;
  isMobile: boolean;
  highlighted: boolean;
}) {
  if (!module.visible) return null;

  const { palette: p, radius, fontMono, fontDisplay } = spec.theme;
  const accent = module.accentColor || p.accent;
  const bg = module.bgOverride || p.surface;

  const HeaderIcon =
    module.kind === 'scoreboard-roster'
      ? Trophy
      : module.kind === 'hierarchy-ladder'
        ? Crown
        : module.kind === 'ledger-menu'
          ? ChefHat
          : module.kind === 'cyber-matrix'
            ? ShieldAlert
            : module.kind === 'cultivation-realm'
              ? Award
              : Layers;

  return (
    <section
      className={highlighted ? 'slot-highlight-ring' : ''}
      style={{
        padding: isMobile ? '10px 12px' : '11px 16px',
        background: bg,
        borderBottom: `1px solid ${p.border}`,
        flexShrink: 0,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          marginBottom: 8,
        }}
      >
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <HeaderIcon size={13} color={accent} style={{ flexShrink: 0 }} />
          <span
            style={{
              fontSize: 11.5,
              fontWeight: 700,
              color: accent,
              letterSpacing: '0.04em',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {module.title}
          </span>
        </div>
        {!isMobile && (
          <span style={{ fontSize: 10.5, color: p.textMuted }}>{module.subtitle}</span>
        )}
      </div>

      {/* 1. SPORTS: SCOREBOARD + ROSTER */}
      {module.kind === 'scoreboard-roster' && module.scoreboard && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr auto 1fr',
              alignItems: 'center',
              gap: 10,
              padding: '8px 12px',
              borderRadius: radius,
              background: p.surfaceElevated,
              border: `1px solid ${accent}55`,
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 11, color: p.textMuted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {module.scoreboard.homeName}
              </div>
              <div
                className="tabular-nums"
                style={{ fontSize: 22, fontWeight: 800, fontFamily: fontMono, color: accent }}
              >
                {module.scoreboard.homeScore}
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div
                style={{
                  fontSize: 10.5,
                  fontFamily: fontMono,
                  padding: '2px 8px',
                  borderRadius: 999,
                  background: p.accentSoft,
                  color: accent,
                  border: `1px solid ${p.border}`,
                  whiteSpace: 'nowrap',
                }}
              >
                {module.scoreboard.periodLabel}
              </div>
              <div style={{ fontSize: 10, color: p.textMuted, marginTop: 2 }}>VS</div>
            </div>
            <div style={{ textAlign: 'right', minWidth: 0 }}>
              <div style={{ fontSize: 11, color: p.textMuted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {module.scoreboard.awayName}
              </div>
              <div
                className="tabular-nums"
                style={{ fontSize: 22, fontWeight: 800, fontFamily: fontMono, color: p.accentSecondary }}
              >
                {module.scoreboard.awayScore}
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? 'repeat(2, minmax(0, 1fr))' : 'repeat(4, minmax(0, 1fr))',
              gap: 6,
            }}
          >
            {module.scoreboard.roster.slice(0, 4).map((r, i) => (
              <div
                key={i}
                style={{
                  padding: '6px 8px',
                  borderRadius: radius,
                  background: p.surfaceElevated,
                  border: `1px solid ${p.border}`,
                  minWidth: 0,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 4, fontSize: 11.5 }}>
                  <strong style={{ color: p.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {r.name}
                  </strong>
                  <span style={{ fontSize: 10, fontFamily: fontMono, color: accent, flexShrink: 0 }}>
                    {r.pos}
                  </span>
                </div>
                <div style={{ marginTop: 4, height: 4, borderRadius: 999, background: 'rgba(128,128,128,0.2)', overflow: 'hidden' }}>
                  <div style={{ width: `${Math.min(100, Math.max(5, r.stamina))}%`, height: '100%', background: r.stamina > 75 ? p.success : accent }} />
                </div>
                <div style={{ marginTop: 3, fontSize: 10, color: p.textMuted, display: 'flex', justifyContent: 'space-between' }}>
                  <span>{r.form}</span>
                  <span className="tabular-nums" style={{ fontFamily: fontMono }}>{r.stamina}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. PALACE: HIERARCHY RANK LADDER + FACTIONS */}
      {module.kind === 'hierarchy-ladder' && module.ladder && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, alignItems: 'center' }}>
            {module.ladder.ranks.map((rk, idx) => {
              const isCurrent = idx === module.ladder!.currentRankIndex;
              const passed = idx < module.ladder!.currentRankIndex;
              return (
                <div
                  key={rk}
                  style={{
                    flex: isMobile ? '0 0 auto' : '1 1 0',
                    textAlign: 'center',
                    padding: '4px 7px',
                    borderRadius: radius,
                    fontSize: 11,
                    fontFamily: fontDisplay,
                    fontWeight: isCurrent ? 700 : 500,
                    background: isCurrent ? accent : passed ? p.accentSoft : p.surfaceElevated,
                    color: isCurrent ? '#fff' : passed ? accent : p.textMuted,
                    border: `1px solid ${isCurrent ? accent : p.border}`,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {isCurrent ? `★ ${rk}` : rk}
                </div>
              );
            })}
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, minmax(0, 1fr))',
              gap: 6,
            }}
          >
            {module.ladder.factions.map((f, i) => (
              <div
                key={i}
                style={{
                  padding: '6px 9px',
                  borderRadius: radius,
                  background: p.surfaceElevated,
                  border: `1px solid ${p.border}`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
                  <span style={{ fontWeight: 600, color: p.text }}>{f.name}</span>
                  <span style={{ fontSize: 10.5, color: p.accentSecondary }}>{f.stance}</span>
                </div>
                <div style={{ marginTop: 4, height: 4, borderRadius: 999, background: 'rgba(128,128,128,0.2)', overflow: 'hidden' }}>
                  <div style={{ width: `${f.power}%`, height: '100%', background: accent }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. MANAGEMENT: CASHFLOW LEDGER + MENU BOARD */}
      {module.kind === 'ledger-menu' && module.ledger && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? 'repeat(2, minmax(0, 1fr))' : 'repeat(4, minmax(0, 1fr))',
              gap: 6,
            }}
          >
            {[
              { label: '今日营收', val: `¥${module.ledger.revenue.toLocaleString()}`, col: p.success },
              { label: '食材成本', val: `¥${module.ledger.expense.toLocaleString()}`, col: p.danger },
              { label: module.ledger.cashFlowLabel, val: `¥${(module.ledger.revenue - module.ledger.expense).toLocaleString()}`, col: accent },
              { label: '食客评分', val: `★ ${module.ledger.rating.toFixed(1)} / 5.0`, col: p.accentSecondary },
            ].map((k, idx) => (
              <div
                key={idx}
                style={{
                  padding: '6px 9px',
                  borderRadius: radius,
                  background: p.surfaceElevated,
                  border: `1px solid ${p.border}`,
                }}
              >
                <div style={{ fontSize: 10.5, color: p.textMuted }}>{k.label}</div>
                <div className="tabular-nums" style={{ fontSize: 13.5, fontWeight: 700, fontFamily: fontMono, color: k.col, marginTop: 2 }}>
                  {k.val}
                </div>
              </div>
            ))}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? 'repeat(2, minmax(0, 1fr))' : 'repeat(4, minmax(0, 1fr))',
              gap: 6,
            }}
          >
            {module.ledger.menu.map((m, idx) => (
              <div
                key={idx}
                style={{
                  padding: '6px 8px',
                  borderRadius: radius,
                  background: p.surfaceElevated,
                  border: `1px solid ${p.border}`,
                  minWidth: 0,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 4, fontSize: 11.5 }}>
                  <span style={{ fontWeight: 600, color: p.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {m.name}
                  </span>
                  <span style={{ fontFamily: fontMono, color: accent, fontWeight: 700, flexShrink: 0 }}>
                    {m.price}
                  </span>
                </div>
                <div style={{ marginTop: 3, display: 'flex', justifyContent: 'space-between', fontSize: 10, color: p.textMuted }}>
                  <span>{m.tag}</span>
                  <span className="tabular-nums" style={{ fontFamily: fontMono }}>余 {m.stock} 份</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. GENERAL / CULTIVATION / CYBER / CLUE / CUSTOM CARDS */}
      {module.cards && module.cards.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr' : `repeat(${Math.min(3, module.cards.length)}, minmax(0, 1fr))`,
            gap: 7,
          }}
        >
          {module.cards.map((c, idx) => (
            <div
              key={idx}
              style={{
                padding: '7px 10px',
                borderRadius: radius,
                background: p.surfaceElevated,
                border: `1px solid ${p.border}`,
                minWidth: 0,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 10.5, color: p.textMuted }}>{c.label}</span>
                {c.badge && (
                  <span
                    style={{
                      fontSize: 10,
                      fontFamily: fontMono,
                      padding: '1px 6px',
                      borderRadius: 999,
                      background: p.accentSoft,
                      color: accent,
                      flexShrink: 0,
                    }}
                  >
                    {c.badge}
                  </span>
                )}
              </div>
              <div
                style={{
                  marginTop: 3,
                  fontSize: 12,
                  fontWeight: 600,
                  color: p.text,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
                title={c.value}
              >
                {c.value}
              </div>
              {typeof c.progress === 'number' && (
                <div style={{ marginTop: 5, height: 4, borderRadius: 999, background: 'rgba(128,128,128,0.2)', overflow: 'hidden' }}>
                  <div style={{ width: `${Math.min(100, Math.max(0, c.progress))}%`, height: '100%', background: accent }} />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

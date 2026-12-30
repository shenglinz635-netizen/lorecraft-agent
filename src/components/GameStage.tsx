import { useState } from 'react';
import {
  Backpack,
  ChevronDown,
  ChevronUp,
  Clock,
  Cloud,
  Coins,
  Cpu,
  Crown,
  Eye,
  Flame,
  Heart,
  MapPin,
  ScrollText,
  Send,
  Shield,
  Skull,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import type { DialogueEntry, SlotKey, StatItem, UISpec } from '../types';
import { GameplayModulePanel } from './GameplayModulePanel';
import { CornerOrnaments, OrnamentalDivider } from './Ornaments';
import { CharacterPortrait, SceneBackdropSvg } from './ThemeArt';

interface GameStageProps {
  spec: UISpec;
  isMobile: boolean;
  highlightSlots?: SlotKey[];
  onPlayerAction: (text: string) => void;
  onChangeSideTab: (tab: 'inventory' | 'npcs' | 'quests') => void;
}

function StatIcon({ name, color }: { name: string; color: string }) {
  const props = { size: 13, color, style: { flexShrink: 0 } };
  switch (name) {
    case 'heart':
      return <Heart {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'skull':
      return <Skull {...props} />;
    case 'crown':
      return <Crown {...props} />;
    case 'cpu':
      return <Cpu {...props} />;
    case 'zap':
      return <Zap {...props} />;
    case 'shield':
      return <Shield {...props} />;
    case 'coins':
      return <Coins {...props} />;
    case 'eye':
      return <Eye {...props} />;
    case 'users':
      return <Users {...props} />;
    default:
      return <Sparkles {...props} />;
  }
}

function formatCompactNumber(v: number): string {
  if (Math.abs(v) >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (Math.abs(v) >= 100_000) return `${(v / 1_000).toFixed(0)}K`;
  return v.toLocaleString();
}

function StatCard({
  stat,
  visualStyle,
  spec,
}: {
  stat: StatItem;
  visualStyle: UISpec['slots']['statusPanel']['style'];
  spec: UISpec;
}) {
  const { palette, radius, fontMono } = spec.theme;
  const pct = Math.max(0, Math.min(100, Math.round((stat.value / Math.max(1, stat.max)) * 100)));
  const isOverflow = stat.value > stat.max;
  const isCritical = pct <= 15 && !/心魔|过载|通缉|嫌疑|辐射|危机/.test(stat.label);
  const showIcons = spec.slots.statusPanel.showIcons;
  const showNumbers = spec.slots.statusPanel.showNumbers;

  if (visualStyle === 'pill') {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          padding: '6px 10px',
          borderRadius: 999,
          background: palette.surfaceElevated,
          border: `1px solid ${isCritical ? palette.danger : palette.border}`,
          minWidth: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
          {showIcons && <StatIcon name={stat.icon} color={stat.color} />}
          <span
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: palette.text,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
            title={stat.label}
          >
            {stat.label}
          </span>
        </div>
        {showNumbers && (
          <span
            className={`tabular-nums ${isCritical ? 'crit-pulse' : ''}`}
            style={{
              fontFamily: fontMono,
              fontSize: 11.5,
              fontWeight: 700,
              color: isOverflow ? palette.accent : stat.color,
              flexShrink: 0,
            }}
          >
            {formatCompactNumber(stat.value)}
            {stat.unit ?? ''}
          </span>
        )}
      </div>
    );
  }

  if (visualStyle === 'gauge') {
    const r = 15;
    const circ = 2 * Math.PI * r;
    const dash = circ * (pct / 100);
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '7px 9px',
          borderRadius: radius,
          background: palette.surfaceElevated,
          border: `1px solid ${palette.border}`,
          minWidth: 0,
        }}
      >
        <svg width="38" height="38" viewBox="0 0 38 38" style={{ flexShrink: 0 }}>
          <circle cx="19" cy="19" r={r} fill="none" stroke="rgba(128,128,128,0.22)" strokeWidth="3.5" />
          <circle
            cx="19"
            cy="19"
            r={r}
            fill="none"
            stroke={stat.color}
            strokeWidth="3.5"
            strokeDasharray={`${dash} ${circ}`}
            strokeLinecap="round"
            transform="rotate(-90 19 19)"
          />
          <text
            x="19"
            y="22"
            textAnchor="middle"
            fontSize="9"
            fontFamily={fontMono}
            fill={palette.text}
            fontWeight="700"
          >
            {pct}%
          </text>
        </svg>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div
            style={{
              fontSize: 11.5,
              fontWeight: 600,
              color: palette.text,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
            title={stat.label}
          >
            {stat.label}
          </div>
          {showNumbers && (
            <div
              className="tabular-nums"
              style={{
                fontFamily: fontMono,
                fontSize: 11,
                color: palette.textMuted,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {formatCompactNumber(stat.value)}/{formatCompactNumber(stat.max)}
              {stat.unit ?? ''}
            </div>
          )}
        </div>
      </div>
    );
  }

  const segments = 10;
  const filledSegs = Math.round((pct / 100) * segments);

  return (
    <div
      style={{
        padding: '8px 10px',
        borderRadius: radius,
        background: palette.surfaceElevated,
        border: `1px solid ${isCritical ? palette.danger : palette.border}`,
        minWidth: 0,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          marginBottom: 6,
          minWidth: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
          {showIcons && <StatIcon name={stat.icon} color={stat.color} />}
          <span
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: palette.text,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
            title={stat.label}
          >
            {stat.label}
          </span>
        </div>
        {showNumbers && (
          <span
            className={`tabular-nums ${isCritical ? 'crit-pulse' : ''}`}
            style={{
              fontFamily: fontMono,
              fontSize: 11,
              color: isOverflow ? palette.accent : isCritical ? palette.danger : palette.textMuted,
              flexShrink: 0,
              whiteSpace: 'nowrap',
            }}
            title={`${stat.value} / ${stat.max}${stat.unit ?? ''}`}
          >
            {formatCompactNumber(stat.value)}/{formatCompactNumber(stat.max)}
            {stat.unit ?? ''}
            {isOverflow ? ' ↑' : ''}
          </span>
        )}
      </div>

      {visualStyle === 'segmented' ? (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${segments}, 1fr)`, gap: 2.5 }}>
          {Array.from({ length: segments }).map((_, idx) => (
            <div
              key={idx}
              style={{
                height: 6,
                borderRadius: 2,
                background: idx < filledSegs ? stat.color : 'rgba(128,128,128,0.18)',
                boxShadow:
                  idx < filledSegs && spec.theme.glowStrength > 0.4
                    ? `0 0 6px ${stat.color}66`
                    : undefined,
                transition: 'background 0.2s ease',
              }}
            />
          ))}
        </div>
      ) : (
        <div
          style={{
            height: 6,
            borderRadius: 999,
            background: 'rgba(128,128,128,0.18)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${pct}%`,
              height: '100%',
              borderRadius: 999,
              background: `linear-gradient(90deg, ${stat.color}cc, ${stat.color})`,
              boxShadow:
                spec.theme.glowStrength > 0.4 ? `0 0 8px ${stat.color}88` : undefined,
              transition: 'width 0.25s ease',
            }}
          />
        </div>
      )}
    </div>
  );
}

export function GameStage({
  spec,
  isMobile,
  highlightSlots = [],
  onPlayerAction,
  onChangeSideTab,
}: GameStageProps) {
  const [inputVal, setInputVal] = useState('');
  const [mobileHudOpen, setMobileHudOpen] = useState(false);

  const { theme, layout, slots } = spec;
  const p = theme.palette;
  const pad = layout.compactDensity ? 10 : isMobile ? 12 : 16;

  const isHit = (slot: SlotKey) => highlightSlots.includes(slot);
  const visibleStats = slots.statusPanel.stats.filter((s) => s.visible);

  const handleSend = () => {
    const t = inputVal.trim();
    if (!t) return;
    onPlayerAction(t);
    setInputVal('');
  };

  // ---- SLOT: HEADER (with Procedural Scene Backdrop SVG) ----
  const headerSlot = (
    <header
      className={isHit('slots.header') ? 'slot-highlight-ring' : ''}
      style={{
        position: 'relative',
        padding: isMobile ? '12px 14px' : layout.compactDensity ? '12px 18px' : '16px 22px',
        background: slots.header.bgOverride || p.bgSecondary,
        borderBottom: `1px solid ${slots.header.borderAccent || p.borderStrong}`,
        flexShrink: 0,
        overflow: 'hidden',
      }}
    >
      {slots.header.showSceneArt && (
        <SceneBackdropSvg art={theme.sceneArt} accent={p.accent} secondary={p.accentSecondary} />
      )}
      {slots.header.showOrnament && (
        <CornerOrnaments style={theme.ornament} color={slots.header.borderAccent || p.accent} />
      )}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          minWidth: 0,
        }}
      >
        <div style={{ minWidth: 0, flex: '1 1 180px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <h1
              style={{
                margin: 0,
                fontFamily: theme.fontDisplay,
                fontSize: isMobile ? Math.min(18, slots.header.titleSize) : slots.header.titleSize,
                fontWeight: 700,
                letterSpacing: '0.03em',
                color: slots.header.titleColor || p.accent,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
              title={slots.header.title}
            >
              {slots.header.title}
            </h1>
            {!isMobile && (
              <span
                style={{
                  fontSize: 11,
                  fontFamily: theme.fontMono,
                  padding: '2px 8px',
                  borderRadius: 999,
                  background: p.accentSoft,
                  color: p.accent,
                  border: `1px solid ${p.border}`,
                  flexShrink: 0,
                }}
              >
                {slots.header.chapter}
              </span>
            )}
          </div>
          <div
            style={{
              marginTop: 3,
              fontSize: 11.5,
              color: p.textMuted,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
            title={slots.header.subtitle}
          >
            {slots.header.subtitle}
          </div>
        </div>

        {slots.header.showBadges && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 10px',
              borderRadius: theme.radius,
              background: p.surfaceElevated,
              border: `1px solid ${p.border}`,
              fontSize: 11.5,
              color: p.text,
              maxWidth: '100%',
              minWidth: 0,
            }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: p.success,
                flexShrink: 0,
              }}
            />
            <span
              style={{
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
              title={slots.header.badgeText}
            >
              {slots.header.badgeText}
            </span>
          </div>
        )}
      </div>

      {slots.header.showLocationMeta && (
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            marginTop: 8,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: isMobile ? 8 : 14,
            fontSize: 11.5,
            color: p.textMuted,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minWidth: 0, maxWidth: '100%' }}>
            <MapPin size={12} color={p.accent} style={{ flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={slots.header.location}>
              {slots.header.location}
            </span>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minWidth: 0 }}>
            <Clock size={12} color={p.accentSecondary} style={{ flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{slots.header.timeText}</span>
          </span>
          {!isMobile && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minWidth: 0 }}>
              <Cloud size={12} color={p.textMuted} style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{slots.header.weatherText}</span>
            </span>
          )}
        </div>
      )}
    </header>
  );

  // ---- SLOT: STATUS PANEL ----
  const statusCols = isMobile
    ? 2
    : layout.mode === 'split-sidebar'
      ? 1
      : slots.statusPanel.columns;

  const statusPanelSlot = layout.showStatusPanel ? (
    <section
      className={isHit('slots.statusPanel') ? 'slot-highlight-ring' : ''}
      style={{
        padding: pad,
        background: slots.statusPanel.bgOverride || p.surface,
        borderBottom: `1px solid ${slots.statusPanel.borderColor || p.border}`,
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
          minWidth: 0,
        }}
      >
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: p.accent,
            fontFamily: theme.fontMono,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {slots.statusPanel.title}
        </span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, justifyContent: 'flex-end', minWidth: 0 }}>
          {slots.statusPanel.statusTags.slice(0, isMobile ? 2 : 5).map((tag, i) => (
            <span
              key={i}
              style={{
                fontSize: 10.5,
                padding: '1px 7px',
                borderRadius: 999,
                background: p.accentSoft,
                color: p.text,
                border: `1px solid ${p.border}`,
                maxWidth: 110,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
              title={tag}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${statusCols}, minmax(0, 1fr))`,
          gap: 8,
        }}
      >
        {visibleStats.map((stat) => (
          <StatCard key={stat.id} stat={stat} visualStyle={slots.statusPanel.style} spec={spec} />
        ))}
      </div>
    </section>
  ) : null;

  // ---- SLOT: GAMEPLAY MODULE ----
  const gameplayModuleSlot =
    layout.showGameplayModule && slots.gameplayModule.visible ? (
      <GameplayModulePanel
        module={slots.gameplayModule}
        spec={spec}
        isMobile={isMobile || layout.mode === 'split-sidebar'}
        highlighted={isHit('slots.gameplayModule')}
      />
    ) : null;

  // ---- SLOT: SIDE WIDGETS ----
  const rarityColor: Record<string, string> = {
    common: p.textMuted,
    rare: '#38bdf8',
    epic: '#a855f7',
    legendary: '#f59e0b',
  };
  const sideAccent = slots.sideWidgets.accentColor || p.accent;

  const sideWidgetsSlot = layout.showSideWidgets ? (
    <aside
      className={isHit('slots.sideWidgets') ? 'slot-highlight-ring' : ''}
      style={{
        padding: pad,
        background: slots.sideWidgets.bgOverride || p.surface,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        minWidth: 0,
      }}
    >
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 5 }}>
        {(
          [
            ['inventory', slots.sideWidgets.inventoryTitle, Backpack],
            ['npcs', slots.sideWidgets.npcsTitle, Users],
            ['quests', slots.sideWidgets.questsTitle, ScrollText],
          ] as const
        ).map(([key, label, Icon]) => {
          const active = slots.sideWidgets.activeTab === key;
          return (
            <button
              key={key}
              onClick={() => onChangeSideTab(key)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                padding: '6px 6px',
                borderRadius: theme.radius,
                border: `1px solid ${active ? sideAccent : p.border}`,
                background: active ? p.accentSoft : p.surfaceElevated,
                color: active ? sideAccent : p.textMuted,
                fontSize: 11.5,
                fontWeight: active ? 700 : 500,
                cursor: 'pointer',
                minWidth: 0,
              }}
            >
              <Icon size={12} style={{ flexShrink: 0 }} />
              <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {label}
              </span>
            </button>
          );
        })}
      </div>

      {slots.sideWidgets.activeTab === 'inventory' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          {slots.sideWidgets.inventory.length === 0 && (
            <div style={{ fontSize: 11.5, color: p.textMuted, padding: '8px 4px' }}>
              作品 JSON 暂未定义物品栏数据。
            </div>
          )}
          {slots.sideWidgets.inventory.map((item) => (
            <div
              key={item.id}
              style={{
                padding: '8px 10px',
                borderRadius: theme.radius,
                background: p.surfaceElevated,
                border: `1px solid ${p.border}`,
                borderLeft: `3px solid ${rarityColor[item.rarity] ?? sideAccent}`,
                minWidth: 0,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <span
                  style={{
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: p.text,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {item.name}
                </span>
                <span
                  className="tabular-nums"
                  style={{
                    fontFamily: theme.fontMono,
                    fontSize: 11,
                    color: rarityColor[item.rarity],
                    flexShrink: 0,
                  }}
                >
                  ×{item.qty}
                </span>
              </div>
              <div style={{ fontSize: 11, color: p.textMuted, marginTop: 3, lineHeight: 1.45 }}>
                {item.desc}
              </div>
            </div>
          ))}
        </div>
      )}

      {slots.sideWidgets.activeTab === 'npcs' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          {slots.sideWidgets.npcs.length === 0 && (
            <div style={{ fontSize: 11.5, color: p.textMuted, padding: '8px 4px' }}>
              作品 JSON 暂未定义人物关系数据。
            </div>
          )}
          {slots.sideWidgets.npcs.map((npc) => {
            const pct = Math.max(0, Math.min(100, Math.round((npc.affinity + 100) / 2)));
            const barColor = npc.affinity >= 40 ? p.success : npc.affinity < 0 ? p.danger : sideAccent;
            return (
              <div
                key={npc.id}
                style={{
                  padding: '8px 10px',
                  borderRadius: theme.radius,
                  background: p.surfaceElevated,
                  border: `1px solid ${p.border}`,
                  display: 'flex',
                  gap: 9,
                  alignItems: 'center',
                  minWidth: 0,
                }}
              >
                <CharacterPortrait
                  name={npc.name}
                  glyph={npc.avatarGlyph}
                  avatarUrl={npc.avatarUrl}
                  accent={barColor}
                  secondary={p.accentSecondary}
                  size={34}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                    <span style={{ fontSize: 12.5, fontWeight: 600, color: p.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {npc.name}
                    </span>
                    <span className="tabular-nums" style={{ fontSize: 11, fontFamily: theme.fontMono, color: barColor, flexShrink: 0 }}>
                      {npc.affinity >= 0 ? `+${npc.affinity}` : npc.affinity}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: p.textMuted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {npc.title} · {npc.mood}
                  </div>
                  <div style={{ marginTop: 4, height: 4, borderRadius: 999, background: 'rgba(128,128,128,0.2)', overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: barColor }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {slots.sideWidgets.activeTab === 'quests' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          {slots.sideWidgets.quests.length === 0 && (
            <div style={{ fontSize: 11.5, color: p.textMuted, padding: '8px 4px' }}>
              作品 JSON 暂未定义目标/任务数据。
            </div>
          )}
          {slots.sideWidgets.quests.map((q) => (
            <div
              key={q.id}
              style={{
                padding: '8px 10px',
                borderRadius: theme.radius,
                background: p.surfaceElevated,
                border: `1px solid ${p.border}`,
              }}
            >
              <div style={{ fontSize: 12.5, fontWeight: 600, color: p.text, lineHeight: 1.4 }}>{q.title}</div>
              <div style={{ marginTop: 4, fontSize: 11, fontFamily: theme.fontMono, color: sideAccent }}>
                ▸ {q.progress}
              </div>
            </div>
          ))}
        </div>
      )}
    </aside>
  ) : null;

  // ---- SLOT: DIALOGUE STAGE ----
  const ds = slots.dialogueStage;
  const renderEntry = (entry: DialogueEntry) => {
    const baseTextStyle: React.CSSProperties = {
      fontSize: isMobile ? Math.min(15, ds.fontSize) : ds.fontSize,
      lineHeight: ds.lineHeight,
      color: p.text,
      wordBreak: 'break-word',
      whiteSpace: 'pre-wrap',
    };

    if (entry.role === 'narrator' || entry.role === 'system') {
      const accentBar = ds.narratorAccent || (entry.role === 'system' ? p.accentSecondary : p.accent);
      return (
        <div
          key={entry.id}
          style={{
            padding: '10px 14px',
            borderRadius: ds.bubbleRadius,
            borderLeft: `3px solid ${accentBar}`,
            background: p.accentSoft,
            fontFamily: entry.role === 'system' ? theme.fontMono : theme.fontBody,
            ...baseTextStyle,
            fontSize: entry.role === 'system' ? Math.max(12, ds.fontSize - 1.5) : baseTextStyle.fontSize,
          }}
        >
          {entry.text}
        </div>
      );
    }

    if (entry.role === 'player') {
      return (
        <div
          key={entry.id}
          style={{
            alignSelf: ds.style === 'terminal-feed' ? 'stretch' : 'flex-end',
            maxWidth: ds.style === 'terminal-feed' ? '100%' : '86%',
            padding: '10px 14px',
            borderRadius: ds.bubbleRadius,
            background: ds.playerBgOverride || p.playerBubble,
            border: `1px solid ${p.borderStrong}`,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginBottom: 4, fontSize: 11, color: p.accent, fontFamily: theme.fontMono }}>
            <span>▸ {entry.speaker || '你'}</span>
            {ds.showTimestamps && <span style={{ color: p.textMuted }}>{entry.timestamp}</span>}
          </div>
          <div style={baseTextStyle}>{entry.text}</div>
        </div>
      );
    }

    const npcBg = ds.npcBgOverride || p.npcBubble;
    const isTerminal = ds.style === 'terminal-feed';
    const isScroll = ds.style === 'script-scroll';
    const matchedNpc = slots.sideWidgets.npcs.find((n) => n.name === entry.speaker);

    return (
      <div
        key={entry.id}
        style={{
          position: 'relative',
          padding: isMobile ? '11px 12px' : '13px 16px',
          borderRadius: ds.bubbleRadius,
          background: npcBg,
          border: isTerminal ? `1px solid ${p.borderStrong}` : `1px solid ${p.border}`,
          borderTop: ds.style === 'rpg-frame' ? `2px solid ${p.accent}` : undefined,
          borderLeft: isScroll ? `4px double ${p.accent}` : undefined,
          boxShadow: theme.glowStrength > 0.4 ? `0 4px 18px rgba(0,0,0,0.28)` : '0 2px 8px rgba(0,0,0,0.06)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            marginBottom: 7,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            {ds.showSpeakerAvatar && (
              <CharacterPortrait
                name={entry.speaker || '角'}
                glyph={(entry.speaker || '角').slice(0, 1)}
                avatarUrl={matchedNpc?.avatarUrl}
                accent={p.accent}
                secondary={p.accentSecondary}
                size={30}
                square={isTerminal}
              />
            )}
            <span
              style={{
                fontFamily: isTerminal ? theme.fontMono : theme.fontDisplay,
                fontWeight: 700,
                fontSize: 13.5,
                color: p.accent,
              }}
            >
              {isTerminal ? `[${entry.speaker || 'NPC'}]` : entry.speaker || '角色'}
            </span>
            {entry.speakerTitle && (
              <span style={{ fontSize: 11.5, color: p.textMuted }}>{entry.speakerTitle}</span>
            )}
            {ds.showEmotionBadge && entry.emotion && (
              <span
                style={{
                  fontSize: 10.5,
                  padding: '1px 7px',
                  borderRadius: 999,
                  background: p.accentSoft,
                  color: p.accentSecondary,
                  border: `1px solid ${p.border}`,
                }}
              >
                {entry.emotion}
              </span>
            )}
          </div>
          {ds.showTimestamps && (
            <span style={{ fontSize: 11, fontFamily: theme.fontMono, color: p.textMuted }}>
              {entry.timestamp}
            </span>
          )}
        </div>

        <div style={baseTextStyle}>{entry.text}</div>

        {entry.statDelta && entry.statDelta.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 9 }}>
            {entry.statDelta.map((d, idx) => (
              <span
                key={idx}
                style={{
                  fontSize: 11,
                  fontFamily: theme.fontMono,
                  padding: '2px 8px',
                  borderRadius: 999,
                  background: p.surfaceElevated,
                  border: `1px solid ${p.border}`,
                  color: d.includes('-') ? p.danger : p.success,
                }}
              >
                {d}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  };

  const dialogueStageSlot = (
    <main
      className={isHit('slots.dialogueStage') ? 'slot-highlight-ring' : ''}
      style={{
        flex: 1,
        overflowY: 'auto',
        padding: pad,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        minWidth: 0,
      }}
    >
      <OrnamentalDivider style={theme.ornament} color={p.borderStrong} />
      {ds.entries.map(renderEntry)}
    </main>
  );

  // ---- SLOT: ACTION BAR ----
  const ab = slots.actionBar;
  const choiceAccent = ab.choiceAccent || p.accent;
  const actionBarSlot = (
    <footer
      className={isHit('slots.actionBar') ? 'slot-highlight-ring' : ''}
      style={{
        padding: isMobile ? '10px 12px 12px' : '12px 16px',
        background: p.bgSecondary,
        borderTop: `1px solid ${p.borderStrong}`,
        display: 'flex',
        flexDirection: 'column',
        gap: 9,
        flexShrink: 0,
      }}
    >
      {layout.showQuickChoices && ab.quickChoices.length > 0 && (
        <div
          style={
            ab.choiceLayout === 'pills'
              ? { display: 'flex', flexWrap: 'wrap', gap: 6 }
              : {
                  display: 'grid',
                  gridTemplateColumns:
                    isMobile || ab.choiceLayout === 'stack'
                      ? '1fr'
                      : 'repeat(2, minmax(0, 1fr))',
                  gap: 7,
                }
          }
        >
          {ab.quickChoices.map((c, idx) => (
            <button
              key={idx}
              onClick={() => onPlayerAction(c)}
              style={{
                textAlign: 'left',
                padding: ab.choiceLayout === 'pills' ? '6px 12px' : '8px 11px',
                borderRadius: ab.choiceLayout === 'pills' ? 999 : theme.radius,
                border: `1px solid ${p.border}`,
                background: p.surfaceElevated,
                color: p.text,
                fontSize: 12,
                lineHeight: 1.4,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 6,
                minWidth: 0,
              }}
            >
              <span style={{ color: choiceAccent, fontFamily: theme.fontMono, fontWeight: 700, flexShrink: 0 }}>
                {idx + 1}.
              </span>
              <span style={{ wordBreak: 'break-word' }}>{c}</span>
            </button>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder={ab.placeholder}
          style={{
            flex: 1,
            minWidth: 0,
            padding: '9px 12px',
            borderRadius: theme.radius,
            border: `1px solid ${p.borderStrong}`,
            background: p.surface,
            color: p.text,
            fontSize: 13,
            fontFamily: theme.fontBody,
            outline: 'none',
          }}
        />
        <button
          onClick={handleSend}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            padding: '9px 14px',
            borderRadius: theme.radius,
            border: 'none',
            background: ab.sendBgOverride || p.accent,
            color: '#fff',
            fontWeight: 700,
            fontSize: 12.5,
            fontFamily: theme.fontMono,
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          <Send size={13} />
          <span>{ab.sendLabel}</span>
        </button>
      </div>
    </footer>
  );

  // ---- RESPONSIVE LAYOUT COMPOSITION ----
  const isSplitDesktop = !isMobile && layout.mode === 'split-sidebar';
  const isBottomDock = !isMobile && layout.mode === 'bottom-dock';
  const isNovel = layout.mode === 'novel-immersive';

  return (
    <div
      className={`tex-${theme.texture} ${isHit('theme') || isHit('layout') ? 'slot-highlight-ring' : ''}`}
      style={{
        width: '100%',
        height: '100%',
        backgroundColor: p.bg,
        color: p.text,
        fontFamily: theme.fontBody,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {headerSlot}

      {isMobile ? (
        <>
          {(layout.showStatusPanel || layout.showGameplayModule || layout.showSideWidgets) && !isNovel && (
            <div style={{ borderBottom: `1px solid ${p.border}`, background: p.surface, flexShrink: 0 }}>
              <button
                onClick={() => setMobileHudOpen((v) => !v)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
                  background: 'transparent',
                  border: 'none',
                  color: p.accent,
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0, overflow: 'hidden' }}>
                  <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {slots.statusPanel.title}
                  </span>
                  <span style={{ fontFamily: theme.fontMono, fontSize: 11, color: p.textMuted, flexShrink: 0 }}>
                    ({visibleStats.slice(0, 2).map((s) => `${s.label.slice(0, 2)} ${formatCompactNumber(s.value)}`).join(' · ')})
                  </span>
                </span>
                {mobileHudOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>
              {mobileHudOpen && (
                <div style={{ maxHeight: 340, overflowY: 'auto' }}>
                  {statusPanelSlot}
                  {gameplayModuleSlot}
                  {sideWidgetsSlot}
                </div>
              )}
            </div>
          )}
          {dialogueStageSlot}
          {actionBarSlot}
        </>
      ) : isSplitDesktop ? (
        <div style={{ flex: 1, display: 'flex', minHeight: 0, overflow: 'hidden' }}>
          <div
            style={{
              width: layout.sidebarWidth,
              flexShrink: 0,
              borderRight: `1px solid ${p.borderStrong}`,
              background: p.bgSecondary,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {statusPanelSlot}
            {gameplayModuleSlot}
            {sideWidgetsSlot}
          </div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            {dialogueStageSlot}
            {actionBarSlot}
          </div>
        </div>
      ) : isNovel ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, maxWidth: 820, width: '100%', margin: '0 auto' }}>
          {dialogueStageSlot}
          {actionBarSlot}
        </div>
      ) : isBottomDock ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          {gameplayModuleSlot}
          <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              {dialogueStageSlot}
            </div>
            {layout.showSideWidgets && (
              <div style={{ width: 276, flexShrink: 0, borderLeft: `1px solid ${p.border}`, overflowY: 'auto' }}>
                {sideWidgetsSlot}
              </div>
            )}
          </div>
          {statusPanelSlot}
          {actionBarSlot}
        </div>
      ) : (
        /* Default: top-hud */
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          {statusPanelSlot}
          {gameplayModuleSlot}
          <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              {dialogueStageSlot}
              {actionBarSlot}
            </div>
            {layout.showSideWidgets && (
              <div
                style={{
                  width: 276,
                  flexShrink: 0,
                  borderLeft: `1px solid ${p.border}`,
                  background: p.bgSecondary,
                  overflowY: 'auto',
                }}
              >
                {sideWidgetsSlot}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

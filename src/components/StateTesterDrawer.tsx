import { AlertTriangle, RotateCcw, Sliders, X } from 'lucide-react';
import type { UISpec } from '../types';

interface StateTesterDrawerProps {
  spec: UISpec;
  docked?: boolean;
  onUpdateStat: (statId: string, value: number) => void;
  onStressTest: () => void;
  onResetValues: () => void;
  onClose: () => void;
}

/**
 * Non-blocking docked side column on desktop (never occludes any status bar card!)
 * and full-width scrollable panel on narrow 390x844 mobile viewports.
 */
export function StateTesterDrawer({
  spec,
  docked = true,
  onUpdateStat,
  onStressTest,
  onResetValues,
  onClose,
}: StateTesterDrawerProps) {
  return (
    <aside
      style={
        docked
          ? {
              width: 296,
              flexShrink: 0,
              background: 'var(--studio-panel)',
              borderLeft: '1px solid var(--studio-border)',
              display: 'flex',
              flexDirection: 'column',
              minHeight: 0,
              overflow: 'hidden',
            }
          : {
              width: '100%',
              height: '100%',
              background: 'var(--studio-panel)',
              display: 'flex',
              flexDirection: 'column',
              minHeight: 0,
              overflow: 'hidden',
            }
      }
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          background: 'var(--studio-panel-2)',
          borderBottom: '1px solid var(--studio-border)',
          fontSize: 12.5,
          fontWeight: 700,
          flexShrink: 0,
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Sliders size={14} color="#38bdf8" />
          状态栏数据实时压测
        </span>
        <button
          onClick={onClose}
          style={{ background: 'transparent', border: 'none', color: 'var(--studio-muted)', cursor: 'pointer' }}
          title="关闭压测栏"
        >
          <X size={15} />
        </button>
      </div>

      <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto', flex: 1 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="studio-btn primary" style={{ flex: 1 }} onClick={onStressTest}>
            <AlertTriangle size={13} />
            极端溢出压测
          </button>
          <button className="studio-btn" onClick={onResetValues}>
            <RotateCcw size={13} />
            恢复初始
          </button>
        </div>

        <div style={{ fontSize: 11.5, color: 'var(--studio-muted)', lineHeight: 1.55 }}>
          侧栏停靠无遮挡：拖动滑块或注入极端值（0%、超上限溢出、超长地名、5 个状态标签），实时核对所有状态卡不破版。
        </div>

        {spec.slots.statusPanel.stats.map((s) => (
          <div key={s.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
              <span>{s.label}</span>
              <span className="tabular-nums" style={{ fontFamily: 'var(--font-mono)', color: s.color }}>
                {s.value} / {s.max}
                {s.unit ?? ''}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={Math.round(s.max * 1.4)}
              value={Math.min(Math.round(s.max * 1.4), Math.max(0, s.value))}
              onChange={(e) => onUpdateStat(s.id, Number(e.target.value))}
              style={{ width: '100%', accentColor: s.color }}
            />
          </div>
        ))}
      </div>
    </aside>
  );
}

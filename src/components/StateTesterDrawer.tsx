import { AlertTriangle, RotateCcw, Sliders, X } from 'lucide-react';
import type { UISpec } from '../types';

interface StateTesterDrawerProps {
  spec: UISpec;
  onUpdateStat: (statId: string, value: number) => void;
  onStressTest: () => void;
  onResetValues: () => void;
  onClose: () => void;
}

export function StateTesterDrawer({
  spec,
  onUpdateStat,
  onStressTest,
  onResetValues,
  onClose,
}: StateTesterDrawerProps) {
  return (
    <div
      style={{
        position: 'absolute',
        top: 56,
        right: 16,
        width: 320,
        maxWidth: 'calc(100% - 32px)',
        background: 'var(--studio-panel)',
        border: '1px solid var(--studio-border)',
        borderRadius: 12,
        boxShadow: '0 16px 40px rgba(0,0,0,0.55)',
        zIndex: 40,
        overflow: 'hidden',
      }}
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
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Sliders size={14} color="#38bdf8" />
          状态栏数据实时压测（防破版验证）
        </span>
        <button
          onClick={onClose}
          style={{ background: 'transparent', border: 'none', color: 'var(--studio-muted)', cursor: 'pointer' }}
        >
          <X size={15} />
        </button>
      </div>

      <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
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

        <div style={{ fontSize: 11, color: 'var(--studio-muted)', lineHeight: 1.5 }}>
          拖动滑块或注入极端值（0%、超上限溢出、超长地名、多状态标签），验证桌面与 390×844 手机端绝不破版：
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
    </div>
  );
}

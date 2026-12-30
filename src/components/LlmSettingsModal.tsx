import { KeyRound, X } from 'lucide-react';
import type { LlmConfig } from '../types';

interface LlmSettingsModalProps {
  config: LlmConfig;
  onChange: (next: LlmConfig) => void;
  onClose: () => void;
}

export function LlmSettingsModal({ config, onChange, onClose }: LlmSettingsModalProps) {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.65)',
        backdropFilter: 'blur(4px)',
        display: 'grid',
        placeItems: 'center',
        zIndex: 60,
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: 460,
          maxWidth: '100%',
          background: 'var(--studio-panel)',
          border: '1px solid var(--studio-border)',
          borderRadius: 14,
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            padding: '13px 16px',
            background: 'var(--studio-panel-2)',
            borderBottom: '1px solid var(--studio-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 14 }}>
            <KeyRound size={15} color="#a78bfa" />
            LLM API 配置（可选增强）
          </span>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--studio-muted)', cursor: 'pointer' }}>
            <X size={16} />
          </button>
        </div>

        <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12.5 }}>
          <p style={{ margin: 0, color: 'var(--studio-muted)', lineHeight: 1.55 }}>
            不填写 API Key 也可直接使用内置的<strong>确定性槽位补丁引擎</strong>完成全部解析、换题与多轮局部修改。
            如需接入任意 OpenAI 兼容模型（DeepSeek / OpenAI / 硅基流动 / OpenRouter）处理自由语义局部修补，可在此配置（仅保存在浏览器本地）：
          </p>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) => onChange({ ...config, enabled: e.target.checked })}
            />
            <span>启用远程 LLM JSON-Patch 局部修补模式（失败自动回退本地引擎）</span>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <span style={{ color: 'var(--studio-muted)' }}>API Base URL</span>
            <input
              value={config.baseUrl}
              onChange={(e) => onChange({ ...config, baseUrl: e.target.value })}
              placeholder="https://api.deepseek.com/v1"
              style={{
                padding: '8px 10px',
                borderRadius: 8,
                border: '1px solid var(--studio-border)',
                background: 'var(--studio-bg)',
                color: 'var(--studio-text)',
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
              }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <span style={{ color: 'var(--studio-muted)' }}>Model</span>
            <input
              value={config.model}
              onChange={(e) => onChange({ ...config, model: e.target.value })}
              placeholder="deepseek-chat / gpt-4o-mini"
              style={{
                padding: '8px 10px',
                borderRadius: 8,
                border: '1px solid var(--studio-border)',
                background: 'var(--studio-bg)',
                color: 'var(--studio-text)',
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
              }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <span style={{ color: 'var(--studio-muted)' }}>API Key</span>
            <input
              type="password"
              value={config.apiKey}
              onChange={(e) => onChange({ ...config, apiKey: e.target.value })}
              placeholder="sk-..."
              style={{
                padding: '8px 10px',
                borderRadius: 8,
                border: '1px solid var(--studio-border)',
                background: 'var(--studio-bg)',
                color: 'var(--studio-text)',
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
              }}
            />
          </label>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
            <button className="studio-btn primary" onClick={onClose}>
              保存并关闭
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

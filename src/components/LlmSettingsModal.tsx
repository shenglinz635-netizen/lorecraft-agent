import { Globe, KeyRound, X } from 'lucide-react';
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
        background: 'rgba(0,0,0,0.68)',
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
          width: 480,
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
            LLM 全链路设计 & 局部修补配置
          </span>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--studio-muted)', cursor: 'pointer' }}>
            <X size={16} />
          </button>
        </div>

        <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12.5 }}>
          <p style={{ margin: 0, color: 'var(--studio-muted)', lineHeight: 1.55 }}>
            接入大模型后，AI 将同时驱动：
            <strong>① 作品 JSON 深度分析、玩法模块设计与 3 套原创主题生成</strong> +
            <strong>② 多轮自由语句局部 JSON-Patch 精准修补</strong>（异常时无缝回退本地 12 题材动态引擎）。
          </p>

          <div
            style={{
              padding: 10,
              borderRadius: 9,
              background: 'var(--studio-panel-2)',
              border: '1px solid var(--studio-border)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600, color: '#38bdf8' }}>
              <Globe size={13} />
              方式一：后端限流代理地址（推荐 · 甲方免填 Key，Key 不暴露前端）
            </span>
            <input
              value={config.proxyUrl}
              onChange={(e) => onChange({ ...config, proxyUrl: e.target.value })}
              placeholder="https://your-worker.workers.dev/api/llm (可由 VITE_LLM_PROXY_URL 预设)"
              style={{
                padding: '8px 10px',
                borderRadius: 8,
                border: '1px solid var(--studio-border)',
                background: 'var(--studio-bg)',
                color: 'var(--studio-text)',
                fontFamily: 'var(--font-mono)',
                fontSize: 11.5,
              }}
            />
          </div>

          <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--studio-muted)', marginTop: 2 }}>
            方式二：直连任意 OpenAI 兼容 API（仅存浏览器内存，不落盘不上传）
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) => onChange({ ...config, enabled: e.target.checked })}
            />
            <span>启用直连 OpenAI / DeepSeek / 硅基流动 / OpenRouter API</span>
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
              placeholder="deepseek-chat / gpt-4o-mini / claude-3-5-sonnet"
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

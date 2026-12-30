import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Columns2,
  Download,
  Eye,
  FileJson,
  History,
  KeyRound,
  Layers,
  Loader2,
  MessageSquareCode,
  Monitor,
  Palette,
  Redo2,
  RotateCcw,
  Send,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Undo2,
  Upload,
} from 'lucide-react';
import { PRESET_WORKS } from './data/presets';
import { analyzeWorkJson, buildInitialUISpec } from './engine/analyzer';
import { exportStandaloneHtml } from './engine/exporter';
import {
  analyzeAndDesignWork,
  executeAgentPatch,
  hasActiveLlmEndpoint,
} from './engine/llmBridge';
import { applyThemeSwitch, revertSinglePatchStep } from './engine/patchEngine';
import { getThemeById, THEME_LIBRARY } from './engine/themes';
import { GameStage } from './components/GameStage';
import { LlmSettingsModal } from './components/LlmSettingsModal';
import { StateTesterDrawer } from './components/StateTesterDrawer';
import type { HistoryNode, LlmConfig, PatchAudit, SlotKey, UISpec, WorkAnalysis } from './types';

interface ChatMessage {
  id: string;
  role: 'user' | 'agent';
  text: string;
  audit?: PatchAudit;
}

const SLOT_LABELS: Record<SlotKey, string> = {
  theme: '全局主题',
  layout: '整体布局',
  'slots.header': '顶部标题栏',
  'slots.statusPanel': '状态栏',
  'slots.gameplayModule': '专属玩法模块',
  'slots.sideWidgets': '侧边档案栏',
  'slots.dialogueStage': '主对话舞台',
  'slots.actionBar': '底部交互区',
};

function formatTime(): string {
  return new Date().toTimeString().slice(0, 8);
}

function initFromJson(rawJson: string): {
  analysis: WorkAnalysis;
  spec: UISpec;
} {
  const res = analyzeWorkJson(rawJson);
  if (!res.ok) {
    throw new Error(res.error);
  }
  const theme = res.analysis.recommendedThemes[0] ?? getThemeById(res.analysis.recommendedThemeIds[0]);
  return {
    analysis: res.analysis,
    spec: buildInitialUISpec(res.analysis, theme),
  };
}

function isWarmGoldColor(hex: string): boolean {
  const h = hex.toLowerCase();
  return h.includes('d4af') || h.includes('eab3') || h.includes('f59e') || h.includes('fbbf');
}

const DEFAULT_PROXY_URL =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_LLM_PROXY_URL ?? '';

export default function App() {
  const initialJson = JSON.stringify(PRESET_WORKS[0].json, null, 2);
  const boot = useMemo(() => initFromJson(initialJson), []);

  // Track real browser width so directly resizing Chrome DevTools to 390x844 works flawlessly!
  const [windowWidth, setWindowWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280,
  );
  useEffect(() => {
    const onResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const isNarrowViewport = windowWidth <= 860;

  const [leftTab, setLeftTab] = useState<'work' | 'agent' | 'history'>('work');
  const [mobileScreen, setMobileScreen] = useState<'preview' | 'work' | 'agent' | 'history' | 'stress'>('preview');
  const [jsonInput, setJsonInput] = useState(initialJson);
  const [jsonError, setJsonError] = useState('');
  const [analysis, setAnalysis] = useState<WorkAnalysis>(boot.analysis);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showAllThemes, setShowAllThemes] = useState(false);

  // History stack for LIFO Undo/Redo + Selective Single-Step Revert (Step 7)
  const [history, setHistory] = useState<HistoryNode[]>([
    {
      id: 'init_0',
      label: `初始生成 · ${boot.spec.theme.name}`,
      timestamp: formatTime(),
      spec: boot.spec,
    },
  ]);
  const [historyIdx, setHistoryIdx] = useState(0);

  const currentNode = history[historyIdx];
  const currentSpec = currentNode.spec;
  const prevSpec = historyIdx > 0 ? history[historyIdx - 1].spec : null;

  // Viewport & visual verification controls
  const [viewportMode, setViewportMode] = useState<'desktop' | 'mobile' | 'compare'>('desktop');
  const [highlightModified, setHighlightModified] = useState(false);
  const [showStressDrawer, setShowStressDrawer] = useState(false);
  const [showLlmModal, setShowLlmModal] = useState(false);
  const [llmConfig, setLlmConfig] = useState<LlmConfig>({
    enabled: false,
    proxyUrl: DEFAULT_PROXY_URL,
    baseUrl: 'https://api.deepseek.com/v1',
    apiKey: '',
    model: 'deepseek-chat',
  });

  // Agent conversation log
  const [chatInput, setChatInput] = useState('');
  const [isPatching, setIsPatching] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'agent',
      text: `已完成《${boot.analysis.title}》世界观与玩法拆解（${boot.analysis.genreLabel}），已生成专属玩法模块与初始界面。\n你可以直接发出局部修改指令（支持否定句如「不要顶部装饰纹样」「不要分段条，换回普通进度条」），系统采用 8 槽位隔离补丁架构，每次仅改动目标槽位并输出哈希审计，且支持历史时间线中「仅撤回任意单步」。`,
    },
  ]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Dynamic quick edit chips — automatically picks a contrasting title color (never gold -> gold!)
  const quickEditPrompts = useMemo(() => {
    const activeTitleColor = currentSpec.slots.header.titleColor || currentSpec.theme.palette.accent;
    const titleColorPrompt = isWarmGoldColor(activeTitleColor)
      ? '把标题改成绯红色'
      : '把标题改成鎏金色';
    return [
      '把状态栏移到左侧边栏',
      titleColorPrompt,
      '把对话字体改成 17px',
      '不要分段条，换回普通进度条',
      '不要顶部装饰纹样',
      '把发送按钮改成「破局落子」',
      '把快捷选项改成单列竖排',
      '隐藏专属玩法模块',
      '把气泡圆角改成 20px',
      '切换到人物关系页',
      '恢复顶部状态栏布局',
    ];
  }, [currentSpec.slots.header.titleColor, currentSpec.theme.palette.accent]);

  const pushHistory = (nextSpec: UISpec, label: string, audit?: PatchAudit) => {
    const truncated = history.slice(0, historyIdx + 1);
    const node: HistoryNode = {
      id: `h_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      label,
      timestamp: formatTime(),
      spec: nextSpec,
      audit,
    };
    const nextHist = [...truncated, node];
    setHistory(nextHist);
    setHistoryIdx(nextHist.length - 1);
  };

  // Step 1 & Step 9: Analyze any preset or arbitrary unseen JSON (LLM Design Engine + 12-Domain Procedural Engine)
  const handleAnalyzeJson = async (rawText = jsonInput) => {
    setIsAnalyzing(true);
    const res = await analyzeAndDesignWork(rawText, llmConfig);
    setIsAnalyzing(false);
    if (!res.ok) {
      setJsonError(res.error);
      return;
    }
    setJsonError('');
    setAnalysis(res.analysis);
    const theme = res.analysis.recommendedThemes[0] ?? getThemeById(res.analysis.recommendedThemeIds[0]);
    const spec = buildInitialUISpec(res.analysis, theme);
    const initNode: HistoryNode = {
      id: `init_${Date.now()}`,
      label: `导入作品 · ${res.analysis.title} (${theme.name.split('·')[0].trim()})`,
      timestamp: formatTime(),
      spec,
    };
    setHistory([initNode]);
    setHistoryIdx(0);
    setShowAllThemes(false);
    if (isNarrowViewport) setMobileScreen('preview');
    setMessages([
      {
        id: `sys_${Date.now()}`,
        role: 'agent',
        text: `已解析作品《${res.analysis.title}》（识别题材：${res.analysis.genreLabel}，引擎：${
          res.analysis.analysisEngine === 'llm-design-engine' ? 'LLM 原创设计引擎' : 'JSON 实提动态引擎'
        }），已生成模块「${res.analysis.gameplayModule.title}」、${res.analysis.stats.length} 项核心状态与 3 套定制主题方向。${
          res.analysis.validationWarnings?.length
            ? `\n⚠ 校验提示：${res.analysis.validationWarnings.join('；')}`
            : ''
        }`,
      },
    ]);
  };

  const handleLoadPreset = (presetIdx: number) => {
    const formatted = JSON.stringify(PRESET_WORKS[presetIdx].json, null, 2);
    setJsonInput(formatted);
    void handleAnalyzeJson(formatted);
  };

  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      setJsonInput(text);
      void handleAnalyzeJson(text);
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  // Step 3: Switch complete theme direction
  const handleSelectTheme = (themeId: string) => {
    const theme = getThemeById(themeId, analysis.recommendedThemes);
    const { nextSpec, audit } = applyThemeSwitch(currentSpec, theme);
    pushHistory(nextSpec, `切换主题 · ${theme.name.split('·')[0].trim()}`, audit);
    setMessages((prev) => [
      ...prev,
      {
        id: `th_${Date.now()}`,
        role: 'agent',
        text: audit.explanation,
        audit,
      },
    ]);
  };

  // Step 5 & Step 6: Multi-turn local-only patch instruction
  const handleSendAgentInstruction = async (rawText?: string) => {
    const instruction = (rawText ?? chatInput).trim();
    if (!instruction || isPatching) return;
    setChatInput('');
    setIsPatching(true);
    setLeftTab('agent');

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: instruction,
    };
    setMessages((prev) => [...prev, userMsg]);

    const { nextSpec, audit } = await executeAgentPatch(
      currentSpec,
      instruction,
      llmConfig,
      analysis.recommendedThemes,
    );
    if (audit.operations.length > 0) {
      const shortSlot =
        audit.modifiedSlots.length === 1
          ? SLOT_LABELS[audit.modifiedSlots[0]]
          : `${audit.modifiedSlots.length} 处改动`;
      pushHistory(nextSpec, `局部修改 [${shortSlot}] · ${instruction.slice(0, 14)}`, audit);
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `a_${Date.now()}`,
        role: 'agent',
        text: audit.explanation,
        audit,
      },
    ]);
    setIsPatching(false);
  };

  // Step 7: Standard LIFO Undo/Redo + Selective Single-Step Revert!
  const canUndo = historyIdx > 0;
  const canRedo = historyIdx < history.length - 1;
  const handleUndo = () => {
    if (canUndo) setHistoryIdx(historyIdx - 1);
  };
  const handleRedo = () => {
    if (canRedo) setHistoryIdx(historyIdx + 1);
  };

  const handleRevertSingleStep = (targetIdx: number) => {
    const res = revertSinglePatchStep(currentSpec, history, targetIdx, historyIdx);
    if (!res) return;
    if (res.audit.operations.length > 0) {
      const truncated = history
        .slice(0, historyIdx + 1)
        .map((n, i) => (i === targetIdx ? { ...n, reverted: true } : n));
      const node: HistoryNode = {
        id: `rev_${Date.now()}`,
        label: `独立撤回步 #${targetIdx + 1}`,
        timestamp: formatTime(),
        spec: res.nextSpec,
        audit: res.audit,
      };
      const nextHist = [...truncated, node];
      setHistory(nextHist);
      setHistoryIdx(nextHist.length - 1);
    }
    setMessages((prev) => [
      ...prev,
      {
        id: `rev_m_${Date.now()}`,
        role: 'agent',
        text: res.audit.explanation,
        audit: res.audit,
      },
    ]);
    setLeftTab('agent');
  };

  // Step 4: Live state bar stress testing
  const handleUpdateStat = (statId: string, value: number) => {
    const nextStats = currentSpec.slots.statusPanel.stats.map((s) =>
      s.id === statId ? { ...s, value } : s,
    );
    const updated: UISpec = {
      ...currentSpec,
      slots: {
        ...currentSpec.slots,
        statusPanel: {
          ...currentSpec.slots.statusPanel,
          stats: nextStats,
        },
      },
    };
    setHistory((prev) => prev.map((n, i) => (i === historyIdx ? { ...n, spec: updated } : n)));
  };

  const handleStressTest = () => {
    const stressedStats = currentSpec.slots.statusPanel.stats.map((s, i) => ({
      ...s,
      value: i === 0 ? 5 : i === 1 ? Math.round(s.max * 1.35) : i === 2 ? 0 : 9876543,
    }));
    const updated: UISpec = {
      ...currentSpec,
      slots: {
        ...currentSpec.slots,
        header: {
          ...currentSpec.slots.header,
          location: '超长地名溢出极限防破版测试·第九重天外天深渊体育馆御膳房总坛',
        },
        statusPanel: {
          ...currentSpec.slots.statusPanel,
          stats: stressedStats,
          statusTags: ['极度危急', '数值溢出压测', '超长状态标签测试文本', '状态锁定', '满载警报'],
        },
      },
    };
    pushHistory(updated, '状态栏极端数据压测');
  };

  const handleResetValues = () => {
    const fresh = buildInitialUISpec(analysis, currentSpec.theme);
    const updated: UISpec = {
      ...currentSpec,
      slots: {
        ...currentSpec.slots,
        header: {
          ...currentSpec.slots.header,
          location: fresh.slots.header.location,
        },
        statusPanel: {
          ...currentSpec.slots.statusPanel,
          stats: fresh.slots.statusPanel.stats,
          statusTags: fresh.slots.statusPanel.statusTags,
        },
      },
    };
    pushHistory(updated, '恢复初始状态数值');
  };

  // Playable interactive dialogue simulation
  const handlePlayerAction = (text: string) => {
    const turn = currentSpec.slots.dialogueStage.entries.length + 1;
    const primaryNpc = currentSpec.slots.sideWidgets.npcs[0];
    const firstStat = currentSpec.slots.statusPanel.stats[0];
    const secondStat = currentSpec.slots.statusPanel.stats[1];
    const delta = firstStat ? -4 : 0;

    const nextStats = currentSpec.slots.statusPanel.stats.map((s, idx) =>
      idx === 0
        ? { ...s, value: Math.max(0, s.value + delta) }
        : idx === 1
          ? { ...s, value: Math.min(s.max, s.value + 5) }
          : s,
    );

    const npcReply = primaryNpc
      ? `「你选择了『${text.slice(0, 26)}』……局势随之产生变化，状态面板与专属玩法模块已同步更新。」`
      : `行动「${text.slice(0, 26)}」已执行，环境与状态数值产生连锁变化。`;

    const nextEntries = [
      ...currentSpec.slots.dialogueStage.entries,
      {
        id: `p_${Date.now()}`,
        role: 'player' as const,
        speaker: analysis.protagonistName,
        text,
        timestamp: `回合 ${turn}`,
      },
      {
        id: `n_${Date.now() + 1}`,
        role: 'npc' as const,
        speaker: primaryNpc?.name ?? '剧情回应',
        speakerTitle: primaryNpc?.title,
        emotion: '神色微动',
        text: npcReply,
        timestamp: `回合 ${turn + 1}`,
        statDelta: [
          firstStat ? `${firstStat.label} ${delta}` : '剧情推进',
          secondStat ? `${secondStat.label} +5` : '进度 +1',
        ],
      },
    ];

    const updated: UISpec = {
      ...currentSpec,
      slots: {
        ...currentSpec.slots,
        statusPanel: { ...currentSpec.slots.statusPanel, stats: nextStats },
        dialogueStage: { ...currentSpec.slots.dialogueStage, entries: nextEntries },
      },
    };
    setHistory((prev) => prev.map((n, i) => (i === historyIdx ? { ...n, spec: updated } : n)));
  };

  const handleChangeSideTab = (tab: 'inventory' | 'npcs' | 'quests') => {
    const updated: UISpec = {
      ...currentSpec,
      slots: {
        ...currentSpec.slots,
        sideWidgets: { ...currentSpec.slots.sideWidgets, activeTab: tab },
      },
    };
    setHistory((prev) => prev.map((n, i) => (i === historyIdx ? { ...n, spec: updated } : n)));
  };

  const handleExportHtml = () => {
    const html = exportStandaloneHtml(currentSpec);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentSpec.slots.header.title.replace(/[^\w\u4e00-\u9fa5-]+/g, '_')}_ui.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const recommendedThemes = analysis.recommendedThemes;
  const allUniqueThemes = useMemo(() => {
    const seen = new Set(recommendedThemes.map((t) => t.id));
    return [...recommendedThemes, ...THEME_LIBRARY.filter((t) => !seen.has(t.id))];
  }, [recommendedThemes]);
  const displayedThemes = showAllThemes ? allUniqueThemes : recommendedThemes;
  const activeModifiedSlots = highlightModified ? (currentNode.audit?.modifiedSlots ?? []) : [];
  const llmActive = hasActiveLlmEndpoint(llmConfig);

  // ---- REUSABLE STUDIO PANELS (shared between Desktop Sidebar & Native 390x844 Mobile Screens) ----
  const workPanelContent = (
    <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--studio-muted)', marginBottom: 7 }}>
          内置不同题材样例（点击切换，也可下方粘贴任意全新题材）
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {PRESET_WORKS.map((pw, idx) => {
            const active =
              analysis.title ===
              (pw.json.data ? (pw.json.data as Record<string, string>).name : (pw.json.title as string));
            return (
              <button
                key={pw.id}
                className={`studio-btn ${active ? 'active' : ''}`}
                style={{ justifyContent: 'space-between', width: '100%', padding: '8px 10px' }}
                onClick={() => handleLoadPreset(idx)}
              >
                <span style={{ fontWeight: 600 }}>{pw.label}</span>
                <span style={{ fontSize: 10.5, color: 'var(--studio-accent-2)' }}>{pw.genreBadge}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--studio-muted)' }}>
            输入任意作品 JSON（排球/宫斗/食堂/酒馆 v2 均可）
          </span>
          <button
            className="studio-btn"
            style={{ padding: '3px 8px', fontSize: 11 }}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={11} />
            导入
          </button>
          <input ref={fileInputRef} type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={handleUploadFile} />
        </div>
        <textarea
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          style={{
            width: '100%',
            height: 122,
            padding: 10,
            borderRadius: 8,
            border: '1px solid var(--studio-border)',
            background: 'var(--studio-bg)',
            color: '#cbd5e1',
            fontFamily: 'var(--font-mono)',
            fontSize: 11,
            lineHeight: 1.45,
            resize: 'vertical',
            outline: 'none',
          }}
        />
        {jsonError && (
          <div style={{ marginTop: 5, fontSize: 11.5, color: 'var(--studio-red)' }}>{jsonError}</div>
        )}
        <button
          className="studio-btn primary"
          style={{ width: '100%', marginTop: 7, padding: '8px 12px' }}
          disabled={isAnalyzing}
          onClick={() => void handleAnalyzeJson(jsonInput)}
        >
          {isAnalyzing ? <Loader2 size={13} className="crit-pulse" /> : <Sparkles size={13} />}
          {isAnalyzing ? '正在分析玩法并生成定制主题...' : '解析作品 JSON 并生成主题方向'}
        </button>
      </div>

      {/* Worldview & Gameplay Module Summary */}
      <div
        style={{
          padding: 11,
          borderRadius: 10,
          background: 'var(--studio-panel-2)',
          border: '1px solid var(--studio-border)',
          fontSize: 12,
          lineHeight: 1.55,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5, gap: 6 }}>
          <strong style={{ color: '#a78bfa' }}>Agent 世界观与玩法拆解</strong>
          <span style={{ fontSize: 10.5, fontFamily: 'var(--font-mono)', color: '#38bdf8' }}>
            {analysis.genreLabel}
          </span>
        </div>
        <div style={{ color: 'var(--studio-muted)', fontSize: 11.5 }}>{analysis.worldviewSummary}</div>
        <div style={{ marginTop: 6, fontSize: 11, color: '#34d399', fontFamily: 'var(--font-mono)' }}>
          ▸ 专属模块：{analysis.gameplayModule.title}
        </div>
        <div style={{ marginTop: 7, display: 'flex', flexWrap: 'wrap', gap: 5, fontSize: 10.5, fontFamily: 'var(--font-mono)' }}>
          <span className="studio-btn" style={{ padding: '2px 7px', cursor: 'default' }}>状态 {analysis.stats.length}</span>
          <span className="studio-btn" style={{ padding: '2px 7px', cursor: 'default' }}>物品 {analysis.inventory.length}</span>
          <span className="studio-btn" style={{ padding: '2px 7px', cursor: 'default' }}>人物 {analysis.npcs.length}</span>
          <span className="studio-btn" style={{ padding: '2px 7px', cursor: 'default' }}>
            {analysis.analysisEngine === 'llm-design-engine' ? 'LLM 生成' : '动态拆解'}
          </span>
        </div>
      </div>

      {/* Theme Directions Picker */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 700 }}>
            <Palette size={13} color="#a78bfa" />
            {showAllThemes ? `全部 ${allUniqueThemes.length} 套主题库` : '为本作品定制的 3 套主题方向'}
          </span>
          <button
            onClick={() => setShowAllThemes((v) => !v)}
            style={{ background: 'transparent', border: 'none', color: '#38bdf8', fontSize: 11, cursor: 'pointer' }}
          >
            {showAllThemes ? '仅看推荐 3 套' : '展开全部主题'}
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {displayedThemes.map((t) => {
            const selected = currentSpec.theme.id === t.id;
            return (
              <button
                key={t.id}
                onClick={() => handleSelectTheme(t.id)}
                style={{
                  textAlign: 'left',
                  padding: 10,
                  borderRadius: 10,
                  border: `1px solid ${selected ? '#a78bfa' : 'var(--studio-border)'}`,
                  background: selected ? 'rgba(139, 92, 246, 0.14)' : 'var(--studio-panel-2)',
                  color: 'var(--studio-text)',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <strong style={{ fontSize: 12.5 }}>
                    {t.name}
                    {t.isProcedural && (
                      <span style={{ marginLeft: 5, fontSize: 9.5, color: '#34d399', fontFamily: 'var(--font-mono)' }}>
                        定制生成
                      </span>
                    )}
                  </strong>
                  <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                    {[t.palette.bg, t.palette.accent, t.palette.accentSecondary].map((c, i) => (
                      <span
                        key={i}
                        style={{
                          width: 12,
                          height: 12,
                          borderRadius: '50%',
                          background: c,
                          border: '1px solid rgba(255,255,255,0.28)',
                        }}
                      />
                    ))}
                  </div>
                </div>
                <div style={{ fontSize: 11, color: '#38bdf8', marginTop: 2 }}>{t.subtitle}</div>
                <div style={{ fontSize: 11, color: 'var(--studio-muted)', marginTop: 3, lineHeight: 1.4 }}>
                  {t.tagline}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  const agentPanelContent = (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div
        style={{
          padding: '8px 10px',
          borderBottom: '1px solid var(--studio-border)',
          display: 'flex',
          flexWrap: 'wrap',
          gap: 5,
          background: 'rgba(22, 28, 44, 0.5)',
        }}
      >
        {quickEditPrompts.map((q) => (
          <button
            key={q}
            onClick={() => void handleSendAgentInstruction(q)}
            style={{
              fontSize: 11,
              padding: '3px 8px',
              borderRadius: 999,
              border: '1px solid var(--studio-border)',
              background: 'var(--studio-bg)',
              color: '#cbd5e1',
              cursor: 'pointer',
            }}
          >
            {q}
          </button>
        ))}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {messages.map((m) => (
          <div
            key={m.id}
            style={{
              alignSelf: m.role === 'user' ? 'flex-end' : 'stretch',
              maxWidth: m.role === 'user' ? '88%' : '100%',
              padding: '9px 11px',
              borderRadius: 10,
              background: m.role === 'user' ? 'rgba(124, 58, 237, 0.25)' : 'var(--studio-panel-2)',
              border: `1px solid ${m.role === 'user' ? 'rgba(167, 139, 250, 0.45)' : 'var(--studio-border)'}`,
              fontSize: 12,
              lineHeight: 1.55,
              whiteSpace: 'pre-wrap',
            }}
          >
            <div>{m.text}</div>

            {m.audit && (m.audit.validationWarnings?.length || m.audit.skippedConflicts?.length) ? (
              <div
                style={{
                  marginTop: 7,
                  padding: '6px 8px',
                  borderRadius: 7,
                  background: 'rgba(245, 158, 11, 0.12)',
                  border: '1px solid rgba(245, 158, 11, 0.38)',
                  color: '#fcd34d',
                  fontSize: 11,
                  lineHeight: 1.45,
                }}
              >
                {(m.audit.skippedConflicts ?? []).map((c, idx) => (
                  <div key={`c_${idx}`}>⚠ 冲突保留：{c}</div>
                ))}
                {(m.audit.validationWarnings ?? []).map((w, idx) => (
                  <div key={`w_${idx}`}>⚠ 校验丢弃：{w}</div>
                ))}
              </div>
            ) : null}

            {m.audit && m.audit.operations.length > 0 && (
              <div
                style={{
                  marginTop: 8,
                  padding: 8,
                  borderRadius: 8,
                  background: 'var(--studio-bg)',
                  border: '1px solid var(--studio-border)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: 10.5,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#34d399', marginBottom: 5, gap: 6 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <CheckCircle2 size={12} />
                    仅改动 {m.audit.modifiedSlots.length} 个槽位 · 其余 {m.audit.untouchedSlots.length} 个零变化
                  </span>
                  <span style={{ color: 'var(--studio-muted)' }}>{m.audit.engine}</span>
                </div>
                {m.audit.operations.map((op, i) => (
                  <div key={i} style={{ color: '#38bdf8', marginBottom: 2 }}>
                    ▸ [{SLOT_LABELS[op.slot]}] {op.summary}
                  </div>
                ))}
                <div style={{ marginTop: 5, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {m.audit.untouchedSlots.map((s) => (
                    <span
                      key={s}
                      style={{
                        padding: '1px 5px',
                        borderRadius: 4,
                        background: 'rgba(16, 185, 129, 0.08)',
                        color: '#8a97b2',
                        border: '1px solid rgba(16, 185, 129, 0.2)',
                      }}
                      title={`Hash 保持不变: ${m.audit!.slotHashesAfter[s]}`}
                    >
                      ✓ {SLOT_LABELS[s]} #{m.audit!.slotHashesAfter[s].slice(0, 4)}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div
        style={{
          padding: 10,
          borderTop: '1px solid var(--studio-border)',
          display: 'flex',
          gap: 6,
        }}
      >
        <input
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void handleSendAgentInstruction()}
          placeholder="输入局部修改，支持否定句如：不要圆角 / 别用金色改成冰蓝..."
          style={{
            flex: 1,
            minWidth: 0,
            padding: '8px 10px',
            borderRadius: 8,
            border: '1px solid var(--studio-border)',
            background: 'var(--studio-bg)',
            color: 'var(--studio-text)',
            fontSize: 12.5,
            outline: 'none',
          }}
        />
        <button
          className="studio-btn primary"
          disabled={isPatching}
          onClick={() => void handleSendAgentInstruction()}
        >
          <Send size={13} />
        </button>
      </div>
    </div>
  );

  const historyPanelContent = (
    <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 7 }}>
      <div style={{ fontSize: 11.5, color: 'var(--studio-muted)', lineHeight: 1.5, marginBottom: 4 }}>
        支持<strong>按时间线顺序撤回</strong>，更支持对历史中<strong>任意中间单步点击「仅撤回此步」</strong>（保留后续其他局部修改不变）：
      </div>
      {history.map((node, idx) => {
        const isCur = idx === historyIdx;
        const canSelectiveRevert =
          idx > 0 && idx <= historyIdx && Boolean(node.audit?.operations.length) && !node.reverted && node.audit?.engine !== 'selective-revert';
        return (
          <div
            key={node.id}
            style={{
              padding: '9px 11px',
              borderRadius: 9,
              border: `1px solid ${isCur ? '#a78bfa' : 'var(--studio-border)'}`,
              background: isCur ? 'rgba(139, 92, 246, 0.16)' : 'var(--studio-panel-2)',
              opacity: idx > historyIdx ? 0.52 : 1,
            }}
          >
            <div
              onClick={() => setHistoryIdx(idx)}
              style={{ cursor: 'pointer' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontFamily: 'var(--font-mono)', color: isCur ? '#a78bfa' : 'var(--studio-muted)' }}>
                <span>#{idx + 1} {isCur ? '● 当前状态' : node.reverted ? '↺ 已独立撤回' : ''}</span>
                <span>{node.timestamp}</span>
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 600, marginTop: 3, textDecoration: node.reverted ? 'line-through' : 'none' }}>
                {node.label}
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 5, gap: 6 }}>
              <span style={{ fontSize: 10.5, color: '#34d399', fontFamily: 'var(--font-mono)' }}>
                {node.audit ? `改动：${node.audit.modifiedSlots.map((s) => SLOT_LABELS[s]).join(', ') || '无'}` : '初始基准'}
              </span>
              {canSelectiveRevert && (
                <button
                  className="studio-btn"
                  style={{ padding: '2px 7px', fontSize: 10.5 }}
                  onClick={() => handleRevertSingleStep(idx)}
                  title="仅撤回这一步的修改，保留后续其他槽位的所有修改"
                >
                  <RotateCcw size={11} />
                  仅撤回此步
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  // ================= NATIVE MOBILE LAYOUT (when actual browser viewport <= 860px, e.g. 390x844) =================
  if (isNarrowViewport) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100dvh', width: '100%', overflow: 'hidden' }}>
        <header
          style={{
            height: 46,
            padding: '0 10px',
            background: 'var(--studio-panel)',
            borderBottom: '1px solid var(--studio-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
            <div
              style={{
                width: 26,
                height: 26,
                borderRadius: 7,
                background: 'linear-gradient(135deg, #8b5cf6, #38bdf8)',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 800,
                fontSize: 11.5,
                color: '#fff',
                flexShrink: 0,
              }}
            >
              LC
            </div>
            <span style={{ fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              LoreCraft
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <button className="studio-btn" style={{ padding: '4px 7px' }} onClick={handleUndo} disabled={!canUndo} title="撤回">
              <Undo2 size={13} />
            </button>
            <button className="studio-btn" style={{ padding: '4px 7px' }} onClick={handleRedo} disabled={!canRedo} title="重做">
              <Redo2 size={13} />
            </button>
            <button className="studio-btn" style={{ padding: '4px 7px' }} onClick={() => setShowLlmModal(true)} title="API">
              <KeyRound size={13} />
            </button>
            <button className="studio-btn primary" style={{ padding: '4px 8px', fontSize: 11 }} onClick={handleExportHtml}>
              <Download size={12} />
              导出
            </button>
          </div>
        </header>

        <div style={{ flex: 1, minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          {mobileScreen === 'preview' && (
            <GameStage
              spec={currentSpec}
              isMobile={true}
              highlightSlots={activeModifiedSlots}
              onPlayerAction={handlePlayerAction}
              onChangeSideTab={handleChangeSideTab}
            />
          )}
          {mobileScreen === 'work' && workPanelContent}
          {mobileScreen === 'agent' && agentPanelContent}
          {mobileScreen === 'history' && historyPanelContent}
          {mobileScreen === 'stress' && (
            <StateTesterDrawer
              spec={currentSpec}
              docked={false}
              onUpdateStat={handleUpdateStat}
              onStressTest={handleStressTest}
              onResetValues={handleResetValues}
              onClose={() => setMobileScreen('preview')}
            />
          )}
        </div>

        <nav
          style={{
            height: 54,
            background: 'var(--studio-panel)',
            borderTop: '1px solid var(--studio-border)',
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 1fr)',
            flexShrink: 0,
          }}
        >
          {(
            [
              ['preview', '预览', Eye],
              ['work', '作品', FileJson],
              ['agent', '修改', MessageSquareCode],
              ['history', `历史${history.length}`, History],
              ['stress', '压测', Sliders],
            ] as const
          ).map(([key, label, Icon]) => {
            const active = mobileScreen === key;
            return (
              <button
                key={key}
                onClick={() => setMobileScreen(key)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: active ? '#a78bfa' : 'var(--studio-muted)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                  fontSize: 10.5,
                  fontWeight: active ? 700 : 500,
                  cursor: 'pointer',
                }}
              >
                <Icon size={16} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {showLlmModal && (
          <LlmSettingsModal
            config={llmConfig}
            onChange={setLlmConfig}
            onClose={() => setShowLlmModal(false)}
          />
        )}
      </div>
    );
  }

  // ================= FULL DESKTOP STUDIO LAYOUT =================
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
      <header
        style={{
          height: 52,
          padding: '0 14px',
          background: 'var(--studio-panel)',
          borderBottom: '1px solid var(--studio-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              background: 'linear-gradient(135deg, #8b5cf6, #38bdf8)',
              display: 'grid',
              placeItems: 'center',
              fontWeight: 800,
              fontSize: 13,
              color: '#fff',
              flexShrink: 0,
            }}
          >
            LC
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>
              LoreCraft Studio
              <span
                style={{
                  marginLeft: 8,
                  fontSize: 10.5,
                  fontFamily: 'var(--font-mono)',
                  padding: '2px 7px',
                  borderRadius: 999,
                  background: 'rgba(16, 185, 129, 0.14)',
                  color: '#34d399',
                  border: '1px solid rgba(16, 185, 129, 0.35)',
                }}
              >
                8 槽位隔离 · 全题材动态引擎
              </span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            className={`studio-btn ${viewportMode === 'desktop' ? 'active' : ''}`}
            onClick={() => setViewportMode('desktop')}
          >
            <Monitor size={13} />
            桌面端
          </button>
          <button
            className={`studio-btn ${viewportMode === 'mobile' ? 'active' : ''}`}
            onClick={() => setViewportMode('mobile')}
          >
            <Smartphone size={13} />
            390×844 手机
          </button>
          <button
            className={`studio-btn ${viewportMode === 'compare' ? 'active' : ''}`}
            onClick={() => setViewportMode('compare')}
            disabled={!prevSpec}
            title="与上一步并排对比，核对未修改部分是否像素级不变"
          >
            <Columns2 size={13} />
            前后对比
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button className="studio-btn" onClick={handleUndo} disabled={!canUndo} title="撤回上一步修改">
            <Undo2 size={13} />
            撤回
          </button>
          <button className="studio-btn" onClick={handleRedo} disabled={!canRedo} title="重做">
            <Redo2 size={13} />
          </button>
          <span
            className="tabular-nums"
            style={{
              fontSize: 11,
              fontFamily: 'var(--font-mono)',
              color: 'var(--studio-muted)',
              padding: '0 4px',
            }}
          >
            步 {historyIdx + 1}/{history.length}
          </span>
          <button
            className={`studio-btn ${showStressDrawer ? 'active' : ''}`}
            onClick={() => setShowStressDrawer((v) => !v)}
          >
            <Sliders size={13} />
            数据压测
          </button>
          <button
            className={`studio-btn ${highlightModified ? 'active' : ''}`}
            onClick={() => setHighlightModified((v) => !v)}
            title="在画布上虚线框出本次局部修改命中的槽位"
          >
            <ShieldCheck size={13} />
            槽位边界
          </button>
          <button className="studio-btn" onClick={() => setShowLlmModal(true)}>
            <KeyRound size={13} />
            {llmActive ? (llmConfig.proxyUrl ? '代理已连' : 'LLM 已接') : 'API'}
          </button>
          <button className="studio-btn primary" onClick={handleExportHtml}>
            <Download size={13} />
            导出 HTML
          </button>
        </div>
      </header>

      <div style={{ flex: 1, display: 'flex', minHeight: 0, position: 'relative', overflow: 'hidden' }}>
        {/* LEFT AGENT & CONFIG PANEL */}
        <aside
          style={{
            width: 376,
            flexShrink: 0,
            background: 'var(--studio-panel)',
            borderRight: '1px solid var(--studio-border)',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              padding: 8,
              gap: 6,
              borderBottom: '1px solid var(--studio-border)',
              background: 'var(--studio-panel-2)',
            }}
          >
            <button
              className={`studio-btn ${leftTab === 'work' ? 'active' : ''}`}
              onClick={() => setLeftTab('work')}
            >
              <FileJson size={13} />
              作品与主题
            </button>
            <button
              className={`studio-btn ${leftTab === 'agent' ? 'active' : ''}`}
              onClick={() => setLeftTab('agent')}
            >
              <MessageSquareCode size={13} />
              局部修改
            </button>
            <button
              className={`studio-btn ${leftTab === 'history' ? 'active' : ''}`}
              onClick={() => setLeftTab('history')}
            >
              <History size={13} />
              历史 ({history.length})
            </button>
          </div>

          {leftTab === 'work' && workPanelContent}
          {leftTab === 'agent' && agentPanelContent}
          {leftTab === 'history' && historyPanelContent}
        </aside>

        {/* CENTER LIVE PREVIEW CANVAS */}
        <section
          style={{
            flex: 1,
            minWidth: 0,
            background: '#05070b',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: viewportMode === 'desktop' ? 14 : 18,
            overflow: 'auto',
          }}
        >
          {viewportMode === 'mobile' ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <div style={{ fontSize: 11.5, fontFamily: 'var(--font-mono)', color: 'var(--studio-muted)' }}>
                iPhone 14 / 15 精准视口：390 × 844 px（亦可直接把浏览器窗口切至 390×844）
              </div>
              <div
                style={{
                  width: 390,
                  height: 844,
                  maxHeight: 'calc(100vh - 108px)',
                  borderRadius: 34,
                  border: '6px solid #262e42',
                  boxShadow: '0 24px 60px rgba(0,0,0,0.75)',
                  overflow: 'hidden',
                  background: '#000',
                  flexShrink: 0,
                }}
              >
                <GameStage
                  spec={currentSpec}
                  isMobile={true}
                  highlightSlots={activeModifiedSlots}
                  onPlayerAction={handlePlayerAction}
                  onChangeSideTab={handleChangeSideTab}
                />
              </div>
            </div>
          ) : viewportMode === 'compare' && prevSpec ? (
            <div style={{ width: '100%', height: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--studio-border)' }}>
                <div style={{ padding: '7px 12px', background: 'var(--studio-panel-2)', fontSize: 11.5, fontFamily: 'var(--font-mono)', color: 'var(--studio-muted)', borderBottom: '1px solid var(--studio-border)' }}>
                  BEFORE · 步 #{historyIdx} ({history[historyIdx - 1].label})
                </div>
                <div style={{ flex: 1, minHeight: 0 }}>
                  <GameStage
                    spec={prevSpec}
                    isMobile={true}
                    onPlayerAction={() => {}}
                    onChangeSideTab={() => {}}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0, borderRadius: 12, overflow: 'hidden', border: '1px solid #8b5cf6' }}>
                <div style={{ padding: '7px 12px', background: 'rgba(139, 92, 246, 0.16)', fontSize: 11.5, fontFamily: 'var(--font-mono)', color: '#c4b5fd', borderBottom: '1px solid var(--studio-border)', display: 'flex', justifyContent: 'space-between' }}>
                  <span>AFTER · 步 #{historyIdx + 1} ({currentNode.label})</span>
                  <span style={{ color: '#34d399' }}>
                    <Layers size={12} style={{ verticalAlign: -2, marginRight: 4 }} />
                    {currentNode.audit
                      ? `仅变动 ${currentNode.audit.modifiedSlots.length} 槽位`
                      : '当前版本'}
                  </span>
                </div>
                <div style={{ flex: 1, minHeight: 0 }}>
                  <GameStage
                    spec={currentSpec}
                    isMobile={true}
                    highlightSlots={activeModifiedSlots}
                    onPlayerAction={handlePlayerAction}
                    onChangeSideTab={handleChangeSideTab}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div
              style={{
                width: '100%',
                height: '100%',
                maxWidth: 1180,
                borderRadius: 14,
                overflow: 'hidden',
                border: '1px solid var(--studio-border)',
                boxShadow: '0 20px 55px rgba(0,0,0,0.6)',
              }}
            >
              <GameStage
                spec={currentSpec}
                isMobile={false}
                highlightSlots={activeModifiedSlots}
                onPlayerAction={handlePlayerAction}
                onChangeSideTab={handleChangeSideTab}
              />
            </div>
          )}
        </section>

        {/* NON-BLOCKING DOCKED RIGHT STATE STRESS TESTER (Step 4 — zero occlusion!) */}
        {showStressDrawer && (
          <StateTesterDrawer
            spec={currentSpec}
            docked={true}
            onUpdateStat={handleUpdateStat}
            onStressTest={handleStressTest}
            onResetValues={handleResetValues}
            onClose={() => setShowStressDrawer(false)}
          />
        )}
      </div>

      {showLlmModal && (
        <LlmSettingsModal
          config={llmConfig}
          onChange={setLlmConfig}
          onClose={() => setShowLlmModal(false)}
        />
      )}
    </div>
  );
}

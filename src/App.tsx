import { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Columns2,
  Download,
  FileJson,
  History,
  KeyRound,
  Layers,
  MessageSquareCode,
  Monitor,
  Palette,
  Redo2,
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
import { executeAgentPatch } from './engine/llmBridge';
import { applyThemeSwitch } from './engine/patchEngine';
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
  'slots.sideWidgets': '侧边档案栏',
  'slots.dialogueStage': '主对话舞台',
  'slots.actionBar': '底部交互区',
};

const QUICK_EDIT_PROMPTS = [
  '把状态栏移到左侧边栏',
  '把标题改成金色',
  '把对话字体改成 17px',
  '把状态栏改成环形仪表盘',
  '把发送按钮改成「落子破局」',
  '隐藏顶部装饰纹样',
  '把快捷选项改成单列竖排',
  '把气泡圆角改成 20px',
  '切换到人物关系页',
  '恢复顶部状态栏布局',
];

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
  const theme = getThemeById(res.analysis.recommendedThemeIds[0]);
  return {
    analysis: res.analysis,
    spec: buildInitialUISpec(res.analysis, theme),
  };
}

export default function App() {
  const initialJson = JSON.stringify(PRESET_WORKS[0].json, null, 2);
  const boot = useMemo(() => initFromJson(initialJson), []);

  const [leftTab, setLeftTab] = useState<'work' | 'agent' | 'history'>('work');
  const [jsonInput, setJsonInput] = useState(initialJson);
  const [jsonError, setJsonError] = useState('');
  const [analysis, setAnalysis] = useState<WorkAnalysis>(boot.analysis);
  const [showAllThemes, setShowAllThemes] = useState(false);

  // History stack for precise Undo / Redo (Step 7)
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
      text: `已完成《${boot.analysis.title}》世界观与玩法分析（${boot.analysis.genreLabel}），并生成初始界面。\n你可以直接在下方发出局部修改指令（例如「把标题改成金色」「把状态栏移到左侧边栏」「把对话字体改成 17px」），系统采用槽位隔离补丁架构，每次仅修改目标槽位并输出哈希一致性审计。`,
    },
  ]);

  const fileInputRef = useRef<HTMLInputElement>(null);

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

  // Step 1 & Step 9: Analyze any preset or arbitrary unseen JSON
  const handleAnalyzeJson = (rawText = jsonInput) => {
    const res = analyzeWorkJson(rawText);
    if (!res.ok) {
      setJsonError(res.error);
      return;
    }
    setJsonError('');
    setAnalysis(res.analysis);
    const theme = getThemeById(res.analysis.recommendedThemeIds[0]);
    const spec = buildInitialUISpec(res.analysis, theme);
    const initNode: HistoryNode = {
      id: `init_${Date.now()}`,
      label: `导入作品 · ${res.analysis.title} (${theme.name.split('·')[0].trim()})`,
      timestamp: formatTime(),
      spec,
    };
    setHistory([initNode]);
    setHistoryIdx(0);
    setMessages([
      {
        id: `sys_${Date.now()}`,
        role: 'agent',
        text: `已解析作品《${res.analysis.title}》（识别题材：${res.analysis.genreLabel}，共提取 ${res.analysis.stats.length} 项核心状态、${res.analysis.inventory.length} 件物品、${res.analysis.npcs.length} 位人物），推荐 3 套专属主题方向并已生成首选界面。`,
      },
    ]);
  };

  const handleLoadPreset = (presetIdx: number) => {
    const formatted = JSON.stringify(PRESET_WORKS[presetIdx].json, null, 2);
    setJsonInput(formatted);
    handleAnalyzeJson(formatted);
  };

  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      setJsonInput(text);
      handleAnalyzeJson(text);
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  // Step 3: Switch complete theme direction
  const handleSelectTheme = (themeId: string) => {
    const theme = getThemeById(themeId);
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

    const { nextSpec, audit } = await executeAgentPatch(currentSpec, instruction, llmConfig);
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

  // Step 7: Undo / Redo
  const canUndo = historyIdx > 0;
  const canRedo = historyIdx < history.length - 1;
  const handleUndo = () => {
    if (canUndo) setHistoryIdx(historyIdx - 1);
  };
  const handleRedo = () => {
    if (canRedo) setHistoryIdx(historyIdx + 1);
  };

  // Step 4: Live state bar stress testing (directly updates statusPanel slot data)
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
          location: '九霄太虚无尽星海·第九重天外天秘境深渊入口（超长地名防溢出压测）',
        },
        statusPanel: {
          ...currentSpec.slots.statusPanel,
          stats: stressedStats,
          statusTags: ['极度危急', '数值溢出压测', '超长状态标签测试文本', '雷劫锁定', '灵脉枯竭'],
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

  // Playable interactive dialogue simulation inside generated UI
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
      ? `「你选择了『${text.slice(0, 26)}』……局势随之产生了微妙偏转，状态栏与线索记录已同步更新。」`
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
          secondStat ? `${secondStat.label} +5` : '因果 +1',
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

  const recommendedThemes = analysis.recommendedThemeIds.map((id) => getThemeById(id));
  const displayedThemes = showAllThemes ? THEME_LIBRARY : recommendedThemes;
  const activeModifiedSlots = highlightModified ? (currentNode.audit?.modifiedSlots ?? []) : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
      {/* ================= TOP STUDIO TOOLBAR ================= */}
      <header
        style={{
          height: 52,
          padding: '0 16px',
          background: 'var(--studio-panel)',
          borderBottom: '1px solid var(--studio-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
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
                槽位隔离局部补丁引擎
              </span>
            </div>
          </div>
        </div>

        {/* Center: Viewport Switcher (Desktop / 390x844 Mobile / Before-After Compare) */}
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

        {/* Right: Undo/Redo, Stress Test, Highlight, LLM, Export */}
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
            {llmConfig.enabled && llmConfig.apiKey ? 'LLM 已接' : 'API'}
          </button>
          <button className="studio-btn primary" onClick={handleExportHtml}>
            <Download size={13} />
            导出 HTML
          </button>
        </div>
      </header>

      {/* ================= MAIN WORKSPACE ================= */}
      <div style={{ flex: 1, display: 'flex', minHeight: 0, position: 'relative' }}>
        {/* LEFT AGENT & CONFIG PANEL */}
        <aside
          style={{
            width: 390,
            flexShrink: 0,
            background: 'var(--studio-panel)',
            borderRight: '1px solid var(--studio-border)',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
          }}
        >
          {/* Left Panel Tabs */}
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

          {/* TAB 1: WORK JSON & THEME DIRECTIONS */}
          {leftTab === 'work' && (
            <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Built-in Showcase Works */}
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--studio-muted)', marginBottom: 7 }}>
                  内置不同题材作品样例（点击切换测试）
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {PRESET_WORKS.map((pw, idx) => {
                    const active = analysis.title === (pw.json.data ? (pw.json.data as Record<string, string>).name : (pw.json.title as string));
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

              {/* Arbitrary JSON Editor + Upload */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--studio-muted)' }}>
                    输入任意作品 JSON（支持酒馆 v2 / 自定义 RPG）
                  </span>
                  <button className="studio-btn" style={{ padding: '3px 8px', fontSize: 11 }} onClick={() => fileInputRef.current?.click()}>
                    <Upload size={11} />
                    导入文件
                  </button>
                  <input ref={fileInputRef} type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={handleUploadFile} />
                </div>
                <textarea
                  value={jsonInput}
                  onChange={(e) => setJsonInput(e.target.value)}
                  style={{
                    width: '100%',
                    height: 130,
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
                  onClick={() => handleAnalyzeJson(jsonInput)}
                >
                  <Sparkles size={13} />
                  解析作品 JSON 并生成主题方向
                </button>
              </div>

              {/* Worldview Analysis Summary Card */}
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
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                  <strong style={{ color: '#a78bfa' }}>Agent 世界观与玩法拆解</strong>
                  <span style={{ fontSize: 10.5, fontFamily: 'var(--font-mono)', color: '#38bdf8' }}>
                    {analysis.genreLabel}
                  </span>
                </div>
                <div style={{ color: 'var(--studio-muted)', fontSize: 11.5 }}>{analysis.worldviewSummary}</div>
                <div style={{ marginTop: 7, display: 'flex', flexWrap: 'wrap', gap: 5, fontSize: 10.5, fontFamily: 'var(--font-mono)' }}>
                  <span className="studio-btn" style={{ padding: '2px 7px', cursor: 'default' }}>状态 {analysis.stats.length}</span>
                  <span className="studio-btn" style={{ padding: '2px 7px', cursor: 'default' }}>物品 {analysis.inventory.length}</span>
                  <span className="studio-btn" style={{ padding: '2px 7px', cursor: 'default' }}>人物 {analysis.npcs.length}</span>
                  <span className="studio-btn" style={{ padding: '2px 7px', cursor: 'default' }}>字段 {analysis.rawFieldCount}</span>
                </div>
              </div>

              {/* Theme Directions Picker (Step 1 & Step 3) */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 700 }}>
                    <Palette size={13} color="#a78bfa" />
                    {showAllThemes ? '全部 9 套精选主题' : '为本作品推荐的 3 套主题方向'}
                  </span>
                  <button
                    onClick={() => setShowAllThemes((v) => !v)}
                    style={{ background: 'transparent', border: 'none', color: '#38bdf8', fontSize: 11, cursor: 'pointer' }}
                  >
                    {showAllThemes ? '仅看推荐 3 套' : '展开全部 9 套'}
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
                          <strong style={{ fontSize: 12.5 }}>{t.name}</strong>
                          <div style={{ display: 'flex', gap: 4 }}>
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
          )}

          {/* TAB 2: MULTI-TURN LOCAL PATCH AGENT CHAT (Steps 5 & 6) */}
          {leftTab === 'agent' && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
              {/* Quick Local Edit Chips */}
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
                {QUICK_EDIT_PROMPTS.map((q) => (
                  <button
                    key={q}
                    onClick={() => handleSendAgentInstruction(q)}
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

              {/* Conversation & Patch Audit Stream */}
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

                    {/* Slot Isolation Diff Audit Card */}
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
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: '#34d399', marginBottom: 5 }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <CheckCircle2 size={12} />
                            仅改动 {m.audit.modifiedSlots.length} 个槽位 · 其余 {m.audit.untouchedSlots.length} 个槽位零变化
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

              {/* Agent Composer */}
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
                  onKeyDown={(e) => e.key === 'Enter' && handleSendAgentInstruction()}
                  placeholder="输入局部修改指令，如：把标题改成金色..."
                  style={{
                    flex: 1,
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
                  onClick={() => handleSendAgentInstruction()}
                >
                  <Send size={13} />
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: UNDO / REDO HISTORY TIMELINE (Step 7) */}
          {leftTab === 'history' && (
            <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 7 }}>
              <div style={{ fontSize: 11.5, color: 'var(--studio-muted)', marginBottom: 4 }}>
                点击任意历史节点可即时跳转，或使用顶栏「撤回 / 重做」精确回滚任意局部修改：
              </div>
              {history.map((node, idx) => {
                const isCur = idx === historyIdx;
                return (
                  <button
                    key={node.id}
                    onClick={() => setHistoryIdx(idx)}
                    style={{
                      textAlign: 'left',
                      padding: '9px 11px',
                      borderRadius: 9,
                      border: `1px solid ${isCur ? '#a78bfa' : 'var(--studio-border)'}`,
                      background: isCur ? 'rgba(139, 92, 246, 0.16)' : 'var(--studio-panel-2)',
                      color: 'var(--studio-text)',
                      cursor: 'pointer',
                      opacity: idx > historyIdx ? 0.52 : 1,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontFamily: 'var(--font-mono)', color: isCur ? '#a78bfa' : 'var(--studio-muted)' }}>
                      <span>#{idx + 1} {isCur ? '● 当前状态' : ''}</span>
                      <span>{node.timestamp}</span>
                    </div>
                    <div style={{ fontSize: 12.5, fontWeight: 600, marginTop: 3 }}>{node.label}</div>
                    {node.audit && (
                      <div style={{ fontSize: 10.5, color: '#34d399', marginTop: 3, fontFamily: 'var(--font-mono)' }}>
                        改动：{node.audit.modifiedSlots.map((s) => SLOT_LABELS[s]).join(', ') || '无'}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* RIGHT LIVE PREVIEW CANVAS */}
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
            /* Exact 390x844 iPhone Frame (Step 8) */
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <div style={{ fontSize: 11.5, fontFamily: 'var(--font-mono)', color: 'var(--studio-muted)' }}>
                iPhone 14 / 15 精准视口：390 × 844 px（防破版 / 可折叠状态抽屉）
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
            /* Side-by-Side Before vs After Visual Diff (Steps 3 & 6) */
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
            /* Full Desktop Canvas */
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

        {/* FLOATING STATE STRESS TESTER DRAWER (Step 4) */}
        {showStressDrawer && (
          <StateTesterDrawer
            spec={currentSpec}
            onUpdateStat={handleUpdateStat}
            onStressTest={handleStressTest}
            onResetValues={handleResetValues}
            onClose={() => setShowStressDrawer(false)}
          />
        )}
      </div>

      {/* OPTIONAL LLM API MODAL */}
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

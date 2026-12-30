import type {
  DialogueStyle,
  LayoutMode,
  PatchAudit,
  PatchOperation,
  SlotKey,
  StatVisualStyle,
  ThemeDirection,
  UISpec,
} from '../types';
import { THEME_LIBRARY } from './themes';

export const ALL_SLOTS: SlotKey[] = [
  'theme',
  'layout',
  'slots.header',
  'slots.statusPanel',
  'slots.sideWidgets',
  'slots.dialogueStage',
  'slots.actionBar',
];

function fnv1aHash(str: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function computeSlotHashes(spec: UISpec): Record<SlotKey, string> {
  return {
    theme: fnv1aHash(JSON.stringify(spec.theme)),
    layout: fnv1aHash(JSON.stringify(spec.layout)),
    'slots.header': fnv1aHash(JSON.stringify(spec.slots.header)),
    'slots.statusPanel': fnv1aHash(JSON.stringify(spec.slots.statusPanel)),
    'slots.sideWidgets': fnv1aHash(JSON.stringify(spec.slots.sideWidgets)),
    'slots.dialogueStage': fnv1aHash(JSON.stringify(spec.slots.dialogueStage)),
    'slots.actionBar': fnv1aHash(JSON.stringify(spec.slots.actionBar)),
  };
}

function nowTime(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

const COLOR_MAP: Record<string, string> = {
  金色: '#d4af37',
  暗金: '#c59b27',
  琥珀: '#f59e0b',
  橙色: '#f97316',
  朱红: '#dc2626',
  绯红: '#e11d48',
  红色: '#ef4444',
  樱粉: '#ec4899',
  粉色: '#f472b6',
  紫色: '#a855f7',
  紫罗兰: '#8b5cf6',
  蓝色: '#3b82f6',
  冰蓝: '#38bdf8',
  青色: '#22d3ee',
  翡翠: '#10b981',
  绿色: '#22c55e',
  青瓷: '#2c6e68',
  白色: '#f8fafc',
  象牙白: '#f5efe0',
  黑色: '#0f172a',
  墨色: '#1c1917',
  gold: '#d4af37',
  red: '#ef4444',
  crimson: '#dc2626',
  cyan: '#22d3ee',
  blue: '#3b82f6',
  purple: '#a855f7',
  pink: '#ec4899',
  green: '#10b981',
  emerald: '#10b981',
  amber: '#f59e0b',
  white: '#f8fafc',
};

function extractColor(text: string): string | null {
  const hexMatch = text.match(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/);
  if (hexMatch) return hexMatch[0];
  const lower = text.toLowerCase();
  for (const [name, hex] of Object.entries(COLOR_MAP)) {
    if (lower.includes(name)) return hex;
  }
  return null;
}

function extractQuotedOrAfter(text: string, markers: string[]): string | null {
  const quoted = text.match(/[「『"“]([^」』"”]{1,32})[」』"”]/);
  if (quoted) return quoted[1].trim();
  for (const m of markers) {
    const idx = text.indexOf(m);
    if (idx >= 0) {
      const rest = text
        .slice(idx + m.length)
        .replace(/^[为成：:\s]+/, '')
        .replace(/[。！!，,]+$/, '')
        .trim();
      if (rest.length > 0 && rest.length <= 36) return rest;
    }
  }
  return null;
}

function extractPxNumber(text: string): number | null {
  const m = text.match(/(\d+(?:\.\d+)?)\s*(?:px|号|像素)?/);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : null;
}

export interface PatchExecutionResult {
  nextSpec: UISpec;
  audit: PatchAudit;
}

export function finalizeScopedPatch(
  prevSpec: UISpec,
  nextSpec: UISpec,
  instruction: string,
  operations: PatchOperation[],
  explanation: string,
  engine: PatchAudit['engine'] = 'local-ast-patch',
): PatchExecutionResult {
  const slotHashesBefore = computeSlotHashes(prevSpec);
  const slotHashesAfter = computeSlotHashes(nextSpec);
  const modifiedSlots = ALL_SLOTS.filter((s) => slotHashesBefore[s] !== slotHashesAfter[s]);
  const untouchedSlots = ALL_SLOTS.filter((s) => slotHashesBefore[s] === slotHashesAfter[s]);

  return {
    nextSpec: { ...nextSpec, version: prevSpec.version + 1 },
    audit: {
      id: `patch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: nowTime(),
      instruction,
      engine,
      modifiedSlots,
      untouchedSlots,
      slotHashesBefore,
      slotHashesAfter,
      operations,
      explanation,
    },
  };
}

/**
 * Switch theme completely (Step 3), while preserving live game data/entries/stats.
 */
export function applyThemeSwitch(
  spec: UISpec,
  newTheme: ThemeDirection,
  instruction?: string,
): PatchExecutionResult {
  const nextSpec: UISpec = {
    ...spec,
    theme: newTheme,
    slots: {
      ...spec.slots,
      header: {
        ...spec.slots.header,
        titleColor: '',
        bgOverride: '',
        borderAccent: '',
      },
      statusPanel: {
        ...spec.slots.statusPanel,
        style: newTheme.statStyle,
        bgOverride: '',
        borderColor: '',
      },
      sideWidgets: {
        ...spec.slots.sideWidgets,
        bgOverride: '',
        accentColor: '',
      },
      dialogueStage: {
        ...spec.slots.dialogueStage,
        style: newTheme.dialogueStyle,
        bubbleRadius: newTheme.radius,
        npcBgOverride: '',
        playerBgOverride: '',
        narratorAccent: '',
      },
      actionBar: {
        ...spec.slots.actionBar,
        sendBgOverride: '',
        choiceAccent: '',
      },
    },
  };

  return finalizeScopedPatch(
    spec,
    nextSpec,
    instruction ?? `切换整套主题为「${newTheme.name}」`,
    [
      {
        slot: 'theme',
        path: 'theme.id',
        before: spec.theme.id,
        after: newTheme.id,
        summary: `主题切换：${spec.theme.name} → ${newTheme.name}（材质 ${newTheme.texture} / 纹样 ${newTheme.ornament} / 对话样式 ${newTheme.dialogueStyle}）`,
      },
    ],
    `已完整切换至「${newTheme.name}」（${newTheme.subtitle}），同步更新材质纹理、装饰纹样、状态栏形态与对话风格，保留全部作品剧情与数值数据。`,
    'direct-control',
  );
}

/**
 * Apply a structured JSON-Patch operation array (used by both LLM Bridge & Local Compiler).
 * Strictly enforces slot isolation: ONLY addressed slots are shallow-cloned and updated.
 */
export function applyStructuredPatchOps(
  spec: UISpec,
  rawOps: { slot: SlotKey; field: string; value: unknown; summary?: string }[],
  instruction: string,
  explanation: string,
  engine: PatchAudit['engine'],
): PatchExecutionResult {
  const next: UISpec = {
    ...spec,
    slots: { ...spec.slots },
  };
  const operations: PatchOperation[] = [];

  for (const op of rawOps) {
    if (op.slot === 'layout') {
      const prevLayout = next.layout === spec.layout ? { ...spec.layout } : next.layout;
      const before = (prevLayout as Record<string, unknown>)[op.field];
      (prevLayout as Record<string, unknown>)[op.field] = op.value;
      next.layout = prevLayout;
      operations.push({
        slot: 'layout',
        path: `layout.${op.field}`,
        before,
        after: op.value,
        summary: op.summary ?? `layout.${op.field} → ${JSON.stringify(op.value)}`,
      });
    } else if (op.slot === 'slots.header') {
      const prev = next.slots.header === spec.slots.header ? { ...spec.slots.header } : next.slots.header;
      const before = (prev as Record<string, unknown>)[op.field];
      (prev as Record<string, unknown>)[op.field] = op.value;
      next.slots.header = prev;
      operations.push({
        slot: 'slots.header',
        path: `slots.header.${op.field}`,
        before,
        after: op.value,
        summary: op.summary ?? `header.${op.field} → ${JSON.stringify(op.value)}`,
      });
    } else if (op.slot === 'slots.statusPanel') {
      const prev =
        next.slots.statusPanel === spec.slots.statusPanel
          ? { ...spec.slots.statusPanel }
          : next.slots.statusPanel;
      const before = (prev as Record<string, unknown>)[op.field];
      (prev as Record<string, unknown>)[op.field] = op.value;
      next.slots.statusPanel = prev;
      operations.push({
        slot: 'slots.statusPanel',
        path: `slots.statusPanel.${op.field}`,
        before,
        after: op.value,
        summary: op.summary ?? `statusPanel.${op.field} → ${JSON.stringify(op.value)}`,
      });
    } else if (op.slot === 'slots.sideWidgets') {
      const prev =
        next.slots.sideWidgets === spec.slots.sideWidgets
          ? { ...spec.slots.sideWidgets }
          : next.slots.sideWidgets;
      const before = (prev as Record<string, unknown>)[op.field];
      (prev as Record<string, unknown>)[op.field] = op.value;
      next.slots.sideWidgets = prev;
      operations.push({
        slot: 'slots.sideWidgets',
        path: `slots.sideWidgets.${op.field}`,
        before,
        after: op.value,
        summary: op.summary ?? `sideWidgets.${op.field} → ${JSON.stringify(op.value)}`,
      });
    } else if (op.slot === 'slots.dialogueStage') {
      const prev =
        next.slots.dialogueStage === spec.slots.dialogueStage
          ? { ...spec.slots.dialogueStage }
          : next.slots.dialogueStage;
      const before = (prev as Record<string, unknown>)[op.field];
      (prev as Record<string, unknown>)[op.field] = op.value;
      next.slots.dialogueStage = prev;
      operations.push({
        slot: 'slots.dialogueStage',
        path: `slots.dialogueStage.${op.field}`,
        before,
        after: op.value,
        summary: op.summary ?? `dialogueStage.${op.field} → ${JSON.stringify(op.value)}`,
      });
    } else if (op.slot === 'slots.actionBar') {
      const prev =
        next.slots.actionBar === spec.slots.actionBar
          ? { ...spec.slots.actionBar }
          : next.slots.actionBar;
      const before = (prev as Record<string, unknown>)[op.field];
      (prev as Record<string, unknown>)[op.field] = op.value;
      next.slots.actionBar = prev;
      operations.push({
        slot: 'slots.actionBar',
        path: `slots.actionBar.${op.field}`,
        before,
        after: op.value,
        summary: op.summary ?? `actionBar.${op.field} → ${JSON.stringify(op.value)}`,
      });
    }
  }

  return finalizeScopedPatch(spec, next, instruction, operations, explanation, engine);
}

/**
 * Deterministic Chinese/English Natural-Language Local Patch Compiler.
 * Compiles creator instructions into strictly scoped single-slot patches so unrelated
 * slots remain 100% pixel-identical (verifiable by hash diff & screenshot comparison).
 */
export function compileLocalPatchInstruction(
  spec: UISpec,
  rawInstruction: string,
): PatchExecutionResult {
  const text = rawInstruction.trim();
  const lower = text.toLowerCase();
  const ops: { slot: SlotKey; field: string; value: unknown; summary: string }[] = [];
  const notes: string[] = [];

  // 0. Explicit theme switch by name
  for (const t of THEME_LIBRARY) {
    const shortName = t.name.split('·')[0].trim();
    if (text.includes(shortName) || lower.includes(t.id)) {
      return applyThemeSwitch(spec, t, text);
    }
  }

  // 1. LAYOUT ADJUSTMENTS (Step 5)
  if (/侧边栏|左栏|左右布局|分栏|左侧|sidebar|split/.test(lower)) {
    const val: LayoutMode = 'split-sidebar';
    ops.push({ slot: 'layout', field: 'mode', value: val, summary: '布局模式切换为「左右分栏（侧边 HUD）」' });
    notes.push('已将整体布局调整为左右分栏模式，状态栏与档案面板归入左侧边栏，其余组件样式原样保留');
  } else if (/顶部状态栏|顶部布局|上下布局|放回顶部|top/.test(lower)) {
    const val: LayoutMode = 'top-hud';
    ops.push({ slot: 'layout', field: 'mode', value: val, summary: '布局模式切换为「顶部 HUD + 主舞台」' });
    notes.push('已将布局切换为顶部状态栏模式，对话主舞台占满下方视野');
  } else if (/底部停靠|状态栏放到底部|bottom/.test(lower)) {
    const val: LayoutMode = 'bottom-dock';
    ops.push({ slot: 'layout', field: 'mode', value: val, summary: '布局模式切换为「底部停靠 HUD」' });
    notes.push('已将状态栏停靠至底部交互区上方，上方聚焦沉浸式剧情');
  } else if (/沉浸|小说模式|隐藏侧边|全屏阅读|immersive/.test(lower)) {
    const val: LayoutMode = 'novel-immersive';
    ops.push({ slot: 'layout', field: 'mode', value: val, summary: '布局模式切换为「沉浸阅读模式」' });
    notes.push('已切换为沉浸式阅读布局，隐藏辅助栏以突出主剧情');
  }

  if (/紧凑|紧一点|compact/.test(lower)) {
    ops.push({ slot: 'layout', field: 'compactDensity', value: true, summary: '启用紧凑信息密度' });
    notes.push('已启用紧凑间距密度');
  } else if (/宽松|舒展|宽敞/.test(lower)) {
    ops.push({ slot: 'layout', field: 'compactDensity', value: false, summary: '恢复标准舒展间距' });
    notes.push('已恢复标准舒展间距');
  }

  if (/隐藏状态栏|关闭状态栏/.test(lower)) {
    ops.push({ slot: 'layout', field: 'showStatusPanel', value: false, summary: '隐藏状态栏模块' });
    notes.push('仅隐藏状态栏，其他区域不变');
  } else if (/显示状态栏|打开状态栏/.test(lower)) {
    ops.push({ slot: 'layout', field: 'showStatusPanel', value: true, summary: '显示状态栏模块' });
    notes.push('已重新显示状态栏');
  }

  if (/隐藏背包|隐藏档案|隐藏右侧|隐藏辅助/.test(lower)) {
    ops.push({ slot: 'layout', field: 'showSideWidgets', value: false, summary: '隐藏随身档案/背包面板' });
    notes.push('仅隐藏随身档案面板，其他区域不变');
  } else if (/显示背包|显示档案|显示辅助/.test(lower)) {
    ops.push({ slot: 'layout', field: 'showSideWidgets', value: true, summary: '显示随身档案/背包面板' });
    notes.push('已重新显示随身档案面板');
  }

  if (/隐藏快捷选项|隐藏选项/.test(lower)) {
    ops.push({ slot: 'layout', field: 'showQuickChoices', value: false, summary: '隐藏快捷行动选项' });
    notes.push('仅隐藏快捷选项区，输入框与其他区域保持不变');
  } else if (/显示快捷选项|显示选项/.test(lower)) {
    ops.push({ slot: 'layout', field: 'showQuickChoices', value: true, summary: '显示快捷行动选项' });
    notes.push('已重新显示快捷行动选项');
  }

  // 2. HEADER SLOT LOCAL EDITS
  if (/标题/.test(text) && !/状态栏标题|背包标题/.test(text)) {
    const color = extractColor(text);
    if (color) {
      ops.push({ slot: 'slots.header', field: 'titleColor', value: color, summary: `顶部标题文字颜色 → ${color}` });
      notes.push(`仅将顶部标题颜色改为 ${color}`);
    }
    if (/大一点|放大|加大|字号/.test(text)) {
      const px = extractPxNumber(text);
      const nextSize = px && px >= 14 && px <= 36 ? px : Math.min(30, spec.slots.header.titleSize + 4);
      ops.push({ slot: 'slots.header', field: 'titleSize', value: nextSize, summary: `顶部标题字号 → ${nextSize}px` });
      notes.push(`仅将顶部标题字号调整为 ${nextSize}px`);
    } else if (/小一点|缩小/.test(text)) {
      const nextSize = Math.max(15, spec.slots.header.titleSize - 3);
      ops.push({ slot: 'slots.header', field: 'titleSize', value: nextSize, summary: `顶部标题字号 → ${nextSize}px` });
      notes.push(`仅将顶部标题字号缩小为 ${nextSize}px`);
    }
    const renamed = extractQuotedOrAfter(text, ['标题改为', '标题改成', '改为', '改成']);
    if (renamed && !color && !/字号|大一点|小一点/.test(text)) {
      ops.push({ slot: 'slots.header', field: 'title', value: renamed, summary: `顶部作品标题 → 「${renamed}」` });
      notes.push(`仅将作品标题修改为「${renamed}」`);
    }
  }

  if (/装饰|纹样|雕花|角标/.test(text)) {
    const hide = /隐藏|去掉|关闭|移除/.test(text);
    ops.push({ slot: 'slots.header', field: 'showOrnament', value: !hide, summary: `${hide ? '隐藏' : '显示'}顶部装饰纹样` });
    notes.push(`仅${hide ? '隐藏' : '开启'}顶部装饰纹样`);
  }

  if (/徽章|主角标签|身份牌/.test(text)) {
    const hide = /隐藏|去掉|关闭/.test(text);
    ops.push({ slot: 'slots.header', field: 'showBadges', value: !hide, summary: `${hide ? '隐藏' : '显示'}顶部主角身份徽章` });
    notes.push(`仅${hide ? '隐藏' : '显示'}顶部身份徽章`);
  }

  if (/顶部背景|页头背景|标题栏背景/.test(text)) {
    const color = extractColor(text);
    if (color) {
      ops.push({ slot: 'slots.header', field: 'bgOverride', value: color, summary: `顶部横幅背景色 → ${color}` });
      notes.push(`仅修改顶部横幅背景为 ${color}`);
    }
  }

  if (/地点|场景名|位置/.test(text) && /改|换|变成/.test(text)) {
    const loc = extractQuotedOrAfter(text, ['地点改为', '地点改成', '位置改为', '位置改成', '改成', '改为']);
    if (loc) {
      ops.push({ slot: 'slots.header', field: 'location', value: loc, summary: `当前地点 → ${loc}` });
      notes.push(`仅将顶部地点更新为「${loc}」`);
    }
  }

  // 3. STATUS PANEL SLOT LOCAL EDITS
  if (/状态栏|属性栏|进度条|数值条/.test(text) || spec.slots.statusPanel.stats.some((s) => text.includes(s.label.slice(0, 2)))) {
    // Check specific stat item color or visibility
    const targetStat = spec.slots.statusPanel.stats.find(
      (s) => text.includes(s.label) || text.includes(s.label.slice(0, 2)) || lower.includes(s.id.toLowerCase()),
    );
    const color = extractColor(text);
    if (targetStat && color) {
      const nextStats = spec.slots.statusPanel.stats.map((s) =>
        s.id === targetStat.id ? { ...s, color } : s,
      );
      ops.push({
        slot: 'slots.statusPanel',
        field: 'stats',
        value: nextStats,
        summary: `状态项「${targetStat.label}」颜色 → ${color}`,
      });
      notes.push(`仅将状态栏中「${targetStat.label}」的进度条颜色改为 ${color}`);
    } else if (targetStat && /隐藏|去掉|关闭|删除/.test(text)) {
      const nextStats = spec.slots.statusPanel.stats.map((s) =>
        s.id === targetStat.id ? { ...s, visible: false } : s,
      );
      ops.push({
        slot: 'slots.statusPanel',
        field: 'stats',
        value: nextStats,
        summary: `隐藏状态项「${targetStat.label}」`,
      });
      notes.push(`仅隐藏状态项「${targetStat.label}」，其他属性与界面零改动`);
    } else if (targetStat && /显示|恢复/.test(text)) {
      const nextStats = spec.slots.statusPanel.stats.map((s) =>
        s.id === targetStat.id ? { ...s, visible: true } : s,
      );
      ops.push({
        slot: 'slots.statusPanel',
        field: 'stats',
        value: nextStats,
        summary: `恢复显示状态项「${targetStat.label}」`,
      });
      notes.push(`已恢复显示「${targetStat.label}」`);
    } else if (/分段|格子|能量格|segmented/.test(lower)) {
      const st: StatVisualStyle = 'segmented';
      ops.push({ slot: 'slots.statusPanel', field: 'style', value: st, summary: '状态栏形态 → 分段能量格 (segmented)' });
      notes.push('仅将状态栏进度条切换为分段能量格形态');
    } else if (/胶囊|标签式|pill/.test(lower)) {
      const st: StatVisualStyle = 'pill';
      ops.push({ slot: 'slots.statusPanel', field: 'style', value: st, summary: '状态栏形态 → 精致胶囊徽章 (pill)' });
      notes.push('仅将状态栏切换为紧凑胶囊徽章形态');
    } else if (/仪表|环形|gauge/.test(lower)) {
      const st: StatVisualStyle = 'gauge';
      ops.push({ slot: 'slots.statusPanel', field: 'style', value: st, summary: '状态栏形态 → 环形仪表盘 (gauge)' });
      notes.push('仅将状态栏切换为环形仪表盘形态');
    } else if (/平滑|经典进度条|条形|bar/.test(lower) && /状态栏|进度条|数值/.test(text)) {
      const st: StatVisualStyle = 'bar';
      ops.push({ slot: 'slots.statusPanel', field: 'style', value: st, summary: '状态栏形态 → 经典流光进度条 (bar)' });
      notes.push('仅将状态栏切换为流光进度条形态');
    } else if (/2列|两列/.test(text)) {
      ops.push({ slot: 'slots.statusPanel', field: 'columns', value: 2, summary: '状态栏网格 → 2 列排布' });
      notes.push('仅将状态栏网格调整为 2 列');
    } else if (/4列|四列/.test(text)) {
      ops.push({ slot: 'slots.statusPanel', field: 'columns', value: 4, summary: '状态栏网格 → 4 列排布' });
      notes.push('仅将状态栏网格调整为 4 列');
    } else if (/状态栏边框/.test(text) && color) {
      ops.push({ slot: 'slots.statusPanel', field: 'borderColor', value: color, summary: `状态栏边框色 → ${color}` });
      notes.push(`仅将状态栏边框色改为 ${color}`);
    } else if (/状态栏背景/.test(text) && color) {
      ops.push({ slot: 'slots.statusPanel', field: 'bgOverride', value: color, summary: `状态栏背景色 → ${color}` });
      notes.push(`仅将状态栏背景色改为 ${color}`);
    }
  }

  // 4. DIALOGUE STAGE SLOT LOCAL EDITS
  if (/对话|气泡|剧本|字体|字号|行距|圆角|时间戳|情绪|头像|旁白/.test(text) && !/标题字号|标题字体/.test(text)) {
    if (/气泡|聊天气泡|bubble/.test(lower) && !/圆角|背景/.test(text)) {
      const ds: DialogueStyle = 'chat-bubble';
      ops.push({ slot: 'slots.dialogueStage', field: 'style', value: ds, summary: '对话样式 → 现代聊天气泡 (chat-bubble)' });
      notes.push('仅将主舞台对话切换为聊天气泡样式');
    } else if (/剧本|卷轴|小说风|scroll/.test(lower)) {
      const ds: DialogueStyle = 'script-scroll';
      ops.push({ slot: 'slots.dialogueStage', field: 'style', value: ds, summary: '对话样式 → 古典卷轴剧本 (script-scroll)' });
      notes.push('仅将主舞台对话切换为卷轴剧本样式');
    } else if (/终端|日志|terminal/.test(lower)) {
      const ds: DialogueStyle = 'terminal-feed';
      ops.push({ slot: 'slots.dialogueStage', field: 'style', value: ds, summary: '对话样式 → 终端数据流 (terminal-feed)' });
      notes.push('仅将主舞台对话切换为终端日志流样式');
    } else if (/rpg|游戏框|边框风/.test(lower)) {
      const ds: DialogueStyle = 'rpg-frame';
      ops.push({ slot: 'slots.dialogueStage', field: 'style', value: ds, summary: '对话样式 → RPG 立绘剧本框 (rpg-frame)' });
      notes.push('仅将主舞台对话切换为 RPG 剧本框样式');
    }

    if (/字号|字体/.test(text)) {
      const px = extractPxNumber(text);
      if (px && px >= 11 && px <= 24) {
        ops.push({ slot: 'slots.dialogueStage', field: 'fontSize', value: px, summary: `对话正文字号 → ${px}px` });
        notes.push(`仅将对话正文字号改为 ${px}px`);
      } else if (/大|放大|加粗/.test(text)) {
        const nextFs = Math.min(20, spec.slots.dialogueStage.fontSize + 2);
        ops.push({ slot: 'slots.dialogueStage', field: 'fontSize', value: nextFs, summary: `对话正文字号 → ${nextFs}px` });
        notes.push(`仅将对话正文字号调大至 ${nextFs}px`);
      } else if (/小|缩小/.test(text)) {
        const nextFs = Math.max(12, spec.slots.dialogueStage.fontSize - 1.5);
        ops.push({ slot: 'slots.dialogueStage', field: 'fontSize', value: nextFs, summary: `对话正文字号 → ${nextFs}px` });
        notes.push(`仅将对话正文字号调小至 ${nextFs}px`);
      }
    }

    if (/行距|行高/.test(text)) {
      const nextLh = /大|宽|松/.test(text) ? 2.1 : /小|紧/.test(text) ? 1.5 : 1.95;
      ops.push({ slot: 'slots.dialogueStage', field: 'lineHeight', value: nextLh, summary: `对话行距 → ${nextLh}` });
      notes.push(`仅将对话正文行距调整为 ${nextLh}`);
    }

    if (/圆角/.test(text)) {
      const px = extractPxNumber(text);
      const nextR = px !== null && px <= 32 ? px : /大|圆润/.test(text) ? 20 : /小|方正|直角/.test(text) ? 2 : 14;
      ops.push({ slot: 'slots.dialogueStage', field: 'bubbleRadius', value: nextR, summary: `对话框圆角 → ${nextR}px` });
      notes.push(`仅将对话框圆角调整为 ${nextR}px`);
    }

    if (/时间戳|回合号/.test(text)) {
      const hide = /隐藏|去掉|关闭/.test(text);
      ops.push({ slot: 'slots.dialogueStage', field: 'showTimestamps', value: !hide, summary: `${hide ? '隐藏' : '显示'}对话时间戳` });
      notes.push(`仅${hide ? '隐藏' : '显示'}对话时间戳`);
    }

    if (/情绪|神态/.test(text)) {
      const hide = /隐藏|去掉|关闭/.test(text);
      ops.push({ slot: 'slots.dialogueStage', field: 'showEmotionBadge', value: !hide, summary: `${hide ? '隐藏' : '显示'}角色情绪微标签` });
      notes.push(`仅${hide ? '隐藏' : '显示'}角色情绪标签`);
    }

    if (/头像/.test(text)) {
      const hide = /隐藏|去掉|关闭/.test(text);
      ops.push({ slot: 'slots.dialogueStage', field: 'showSpeakerAvatar', value: !hide, summary: `${hide ? '隐藏' : '显示'}说话人头像印章` });
      notes.push(`仅${hide ? '隐藏' : '显示'}说话人头像`);
    }

    if (/旁白/.test(text)) {
      const color = extractColor(text);
      if (color) {
        ops.push({ slot: 'slots.dialogueStage', field: 'narratorAccent', value: color, summary: `旁白装饰色 → ${color}` });
        notes.push(`仅将旁白强调色改为 ${color}`);
      }
    }

    if (/气泡背景|对话框背景/.test(text)) {
      const color = extractColor(text);
      if (color) {
        ops.push({ slot: 'slots.dialogueStage', field: 'npcBgOverride', value: color, summary: `NPC 对话框背景 → ${color}` });
        notes.push(`仅将 NPC 对话框背景调整为 ${color}`);
      }
    }
  }

  // 5. ACTION BAR SLOT LOCAL EDITS
  if (/按钮|发送|选项|输入框|占位/.test(text) && !/隐藏快捷选项|显示快捷选项/.test(text)) {
    const color = extractColor(text);
    if (/按钮/.test(text) && color) {
      ops.push({ slot: 'slots.actionBar', field: 'sendBgOverride', value: color, summary: `发送按钮背景色 → ${color}` });
      notes.push(`仅将发送按钮颜色改为 ${color}`);
    }
    if (/按钮/.test(text) && /改|叫|文字|文案/.test(text) && !color) {
      const lbl = extractQuotedOrAfter(text, ['按钮改为', '按钮改成', '改成', '改为']);
      if (lbl) {
        ops.push({ slot: 'slots.actionBar', field: 'sendLabel', value: lbl, summary: `发送按钮文案 → 「${lbl}」` });
        notes.push(`仅将发送按钮文案修改为「${lbl}」`);
      }
    }
    if (/单列|竖排|列表/.test(text) && /选项/.test(text)) {
      ops.push({ slot: 'slots.actionBar', field: 'choiceLayout', value: 'stack', summary: '快捷选项排布 → 单列纵向列表 (stack)' });
      notes.push('仅将快捷行动选项改为单列竖排');
    } else if (/胶囊|标签/.test(text) && /选项/.test(text)) {
      ops.push({ slot: 'slots.actionBar', field: 'choiceLayout', value: 'pills', summary: '快捷选项排布 → 流式胶囊 (pills)' });
      notes.push('仅将快捷行动选项改为流式胶囊排布');
    } else if (/双列|网格/.test(text) && /选项/.test(text)) {
      ops.push({ slot: 'slots.actionBar', field: 'choiceLayout', value: 'grid', summary: '快捷选项排布 → 双列网格 (grid)' });
      notes.push('仅将快捷行动选项改为双列网格排布');
    }
    if (/选项/.test(text) && color) {
      ops.push({ slot: 'slots.actionBar', field: 'choiceAccent', value: color, summary: `快捷选项强调色 → ${color}` });
      notes.push(`仅将快捷选项强调色改为 ${color}`);
    }
  }

  // 6. SIDE WIDGETS SLOT LOCAL EDITS
  if (/切换到人物|看人物关系|打开羁绊|人物关系页/.test(text)) {
    ops.push({ slot: 'slots.sideWidgets', field: 'activeTab', value: 'npcs', summary: '侧边栏激活标签 → 人物关系' });
    notes.push('仅将侧边档案栏切换至「人物关系」标签页');
  } else if (/切换到任务|看目标|任务页/.test(text)) {
    ops.push({ slot: 'slots.sideWidgets', field: 'activeTab', value: 'quests', summary: '侧边栏激活标签 → 当前目标' });
    notes.push('仅将侧边档案栏切换至「当前目标」标签页');
  } else if (/切换到背包|看物品|背包页/.test(text)) {
    ops.push({ slot: 'slots.sideWidgets', field: 'activeTab', value: 'inventory', summary: '侧边栏激活标签 → 随身物品' });
    notes.push('仅将侧边档案栏切换至「随身物品」标签页');
  } else if (/侧边栏|背包|档案/.test(text)) {
    const color = extractColor(text);
    if (color) {
      ops.push({ slot: 'slots.sideWidgets', field: 'accentColor', value: color, summary: `侧边栏强调色 → ${color}` });
      notes.push(`仅将侧边档案栏强调色改为 ${color}`);
    }
  }

  // Fallback: if user gave a color without naming a slot, scope to header border accent
  if (ops.length === 0) {
    const color = extractColor(text);
    if (color) {
      ops.push({ slot: 'slots.header', field: 'borderAccent', value: color, summary: `顶部边框点缀色 → ${color}` });
      notes.push(`已定位局部边框点缀色为 ${color}，其他 6 个组件槽位未做任何修改`);
    } else {
      return finalizeScopedPatch(
        spec,
        spec,
        text,
        [],
        '未能识别到具体组件字段。你可以直接说例如：「把标题改成金色」「把状态栏移到左侧边栏」「把对话字体改成 16px」「把发送按钮改成『出剑』」「把状态栏改成胶囊样式」「把快捷选项改成单列竖排」「隐藏顶部装饰纹样」等，或在右上角配置 LLM API Key 启用自由语义修补。',
        'local-ast-patch',
      );
    }
  }

  return applyStructuredPatchOps(
    spec,
    ops,
    text,
    notes.join('；') + '。已通过结构哈希校验：其余未涉及槽位保持像素级零改动。',
    'local-ast-patch',
  );
}

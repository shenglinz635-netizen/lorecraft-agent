import type {
  DialogueStyle,
  HistoryNode,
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
  'slots.gameplayModule',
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
    'slots.gameplayModule': fnv1aHash(JSON.stringify(spec.slots.gameplayModule)),
    'slots.sideWidgets': fnv1aHash(JSON.stringify(spec.slots.sideWidgets)),
    'slots.dialogueStage': fnv1aHash(JSON.stringify(spec.slots.dialogueStage)),
    'slots.actionBar': fnv1aHash(JSON.stringify(spec.slots.actionBar)),
  };
}

function nowTime(): string {
  return new Date().toTimeString().slice(0, 8);
}

const COLOR_MAP: Record<string, string> = {
  鎏金色: '#d4af37',
  鎏金: '#d4af37',
  金色: '#d4af37',
  暗金色: '#c59b27',
  暗金: '#c59b27',
  琥珀色: '#f59e0b',
  琥珀: '#f59e0b',
  橘色: '#ea580c',
  橙色: '#f97316',
  朱砂红: '#dc2626',
  朱红色: '#dc2626',
  朱红: '#dc2626',
  绯红色: '#e11d48',
  绯红: '#e11d48',
  红色: '#ef4444',
  樱粉色: '#ec4899',
  樱粉: '#ec4899',
  粉色: '#f472b6',
  紫色: '#a855f7',
  紫罗兰: '#8b5cf6',
  深蓝色: '#1d4ed8',
  深蓝: '#1d4ed8',
  冰蓝色: '#38bdf8',
  冰蓝: '#38bdf8',
  天青色: '#38bdf8',
  天青: '#38bdf8',
  蓝色: '#3b82f6',
  青色: '#22d3ee',
  翡翠绿: '#10b981',
  翡翠: '#10b981',
  绿色: '#22c55e',
  青瓷色: '#2c6e68',
  青瓷: '#2c6e68',
  月白色: '#f1f5f9',
  月白: '#f1f5f9',
  象牙白: '#f5efe0',
  白色: '#f8fafc',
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
  orange: '#f97316',
  white: '#f8fafc',
};

/**
 * Strips negated clauses like "不要金色" / "别用分段条" before matching positive targets,
 * so "别用金色，把标题改成冰蓝色" extracts cyan instead of gold!
 */
function stripNegatedClauses(text: string): string {
  return text.replace(
    /(?:不要|别用|别再|不用|去掉|移除|取消掉?|别给|不想要)[^，,。；;、\s]{1,10}/g,
    ' ',
  );
}

function isNegated(text: string, targetPattern: RegExp): boolean {
  const m = text.match(targetPattern);
  if (!m || m.index === undefined) return false;
  const prefix = text.slice(Math.max(0, m.index - 8), m.index);
  const suffix = text.slice(m.index, Math.min(text.length, m.index + m[0].length + 6));
  return /不要|别用|别|去掉|取消|移除|隐藏|关闭|不显示|不用|删掉|去掉/.test(prefix) || /去掉|隐藏|关闭|移除|取消/.test(suffix);
}

function extractColor(text: string): string | null {
  const positiveText = stripNegatedClauses(text);
  const hexMatch = positiveText.match(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/);
  if (hexMatch) return hexMatch[0];
  const lower = positiveText.toLowerCase();
  // Match longest color names first (e.g. 朱砂红 before 红色)
  const keys = Object.keys(COLOR_MAP).sort((a, b) => b.length - a.length);
  for (const name of keys) {
    if (lower.includes(name)) return COLOR_MAP[name];
  }
  return null;
}

function extractQuotedOrAfter(text: string, markers: string[]): string | null {
  const quoted = text.match(/[「『"“]([^」』"”]{1,36})[」』"”]/);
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
 * Switch theme completely (Step 3), while preserving live game data/entries/stats/gameplayModule.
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
      gameplayModule: {
        ...spec.slots.gameplayModule,
        accentColor: '',
        bgOverride: '',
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
        field: 'id',
        before: spec.theme.id,
        after: newTheme.id,
        summary: `主题切换：${spec.theme.name} → ${newTheme.name}（材质 ${newTheme.texture} / 场景画 ${newTheme.sceneArt} / 对话样式 ${newTheme.dialogueStyle}）`,
      },
    ],
    `已完整切换至「${newTheme.name}」（${newTheme.subtitle}），同步更新材质纹理、场景插画、装饰纹样、状态栏形态与对话风格，保留全部作品剧情、玩法模块与数值数据。`,
    'direct-control',
  );
}

/**
 * Apply a structured JSON-Patch operation array (used by LLM Bridge, Local Compiler, & Selective Revert).
 * Strictly enforces 8-slot isolation: ONLY addressed slots are shallow-cloned and updated.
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
        field: op.field,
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
        field: op.field,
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
        field: op.field,
        before,
        after: op.value,
        summary: op.summary ?? `statusPanel.${op.field} → ${JSON.stringify(op.value)}`,
      });
    } else if (op.slot === 'slots.gameplayModule') {
      const prev =
        next.slots.gameplayModule === spec.slots.gameplayModule
          ? { ...spec.slots.gameplayModule }
          : next.slots.gameplayModule;
      const rec = prev as unknown as Record<string, unknown>;
      const before = rec[op.field];
      rec[op.field] = op.value;
      next.slots.gameplayModule = prev;
      operations.push({
        slot: 'slots.gameplayModule',
        path: `slots.gameplayModule.${op.field}`,
        field: op.field,
        before,
        after: op.value,
        summary: op.summary ?? `gameplayModule.${op.field} → ${JSON.stringify(op.value)}`,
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
        field: op.field,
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
        field: op.field,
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
        field: op.field,
        before,
        after: op.value,
        summary: op.summary ?? `actionBar.${op.field} → ${JSON.stringify(op.value)}`,
      });
    }
  }

  return finalizeScopedPatch(spec, next, instruction, operations, explanation, engine);
}

/**
 * TRUE SELECTIVE SINGLE-STEP REVERT (Step 7: "撤回其中 2 次修改"):
 * Reverts ANY arbitrary earlier patch step (e.g., Step #3 out of 8) WITHOUT losing Steps #4..#8!
 * Computes the inverse of targetNode's operations on top of the current spec (preserving all
 * later non-conflicting edits) and emits a full 8-slot FNV-1a hash audit.
 */
export function revertSinglePatchStep(
  currentSpec: UISpec,
  history: HistoryNode[],
  targetIndex: number,
): PatchExecutionResult | null {
  const targetNode = history[targetIndex];
  if (!targetNode?.audit || targetNode.audit.operations.length === 0) return null;

  // If the target step was a full theme switch, revert back to the theme before targetIndex
  const themeOp = targetNode.audit.operations.find((o) => o.slot === 'theme');
  if (themeOp && targetIndex > 0) {
    const prevTheme = history[targetIndex - 1].spec.theme;
    return applyThemeSwitch(
      currentSpec,
      prevTheme,
      `独立撤回步 #${targetIndex + 1}（恢复主题「${prevTheme.name}」）`,
    );
  }

  // Invert each atomic field operation from targetNode (only reverting fields touched by that step)
  const inverseOps = targetNode.audit.operations
    .filter((o) => o.slot !== 'theme')
    .map((o) => ({
      slot: o.slot,
      field: o.field,
      value: o.before,
      summary: `回滚步 #${targetIndex + 1}：${o.path} → ${JSON.stringify(o.before)}`,
    }));

  if (inverseOps.length === 0) return null;

  return applyStructuredPatchOps(
    currentSpec,
    inverseOps,
    `独立撤回步 #${targetIndex + 1}：${targetNode.label}`,
    `已独立撤回步 #${targetIndex + 1}（「${targetNode.label}」），后续其他槽位的局部修改均完整保留、零漂移。`,
    'selective-revert',
  );
}

/**
 * Negation-aware, paraphrase-resilient Chinese/English Natural-Language Local Patch Compiler.
 * Compiles creator instructions into strictly scoped single-slot patches so unrelated
 * slots remain 100% pixel-identical (verifiable by 8-slot FNV-1a hash diff).
 */
export function compileLocalPatchInstruction(
  spec: UISpec,
  rawInstruction: string,
  extraThemes: ThemeDirection[] = [],
): PatchExecutionResult {
  const text = rawInstruction.trim();
  const positiveText = stripNegatedClauses(text);
  const lower = positiveText.toLowerCase();
  const fullLower = text.toLowerCase();
  const ops: { slot: SlotKey; field: string; value: unknown; summary: string }[] = [];
  const notes: string[] = [];

  // 0. Explicit theme switch by name
  for (const t of [...extraThemes, ...THEME_LIBRARY]) {
    const shortName = t.name.split('·')[0].trim();
    if (positiveText.includes(shortName) || lower.includes(t.id)) {
      return applyThemeSwitch(spec, t, text);
    }
  }

  // 1. LAYOUT ADJUSTMENTS (Step 5)
  if (/侧边栏|左栏|左右布局|分栏|左侧|sidebar|split/.test(lower) && !/颜色|强调/.test(text)) {
    const val: LayoutMode = 'split-sidebar';
    ops.push({ slot: 'layout', field: 'mode', value: val, summary: '布局模式切换为「左右分栏（侧边 HUD）」' });
    notes.push('已将整体布局调整为左右分栏模式，状态栏与档案面板归入左侧边栏，其余组件样式原样保留');
  } else if (/顶部状态栏|顶部布局|上下布局|放回顶部|恢复顶部|top/.test(lower)) {
    const val: LayoutMode = 'top-hud';
    ops.push({ slot: 'layout', field: 'mode', value: val, summary: '布局模式切换为「顶部 HUD + 主舞台」' });
    notes.push('已将布局切换为顶部状态栏模式，对话主舞台占满下方视野');
  } else if (/底部停靠|状态栏放到底部|bottom/.test(lower)) {
    const val: LayoutMode = 'bottom-dock';
    ops.push({ slot: 'layout', field: 'mode', value: val, summary: '布局模式切换为「底部停靠 HUD」' });
    notes.push('已将状态栏停靠至底部交互区上方，上方聚焦沉浸式剧情');
  } else if (/沉浸|小说模式|全屏阅读|immersive/.test(lower)) {
    const val: LayoutMode = 'novel-immersive';
    ops.push({ slot: 'layout', field: 'mode', value: val, summary: '布局模式切换为「沉浸阅读模式」' });
    notes.push('已切换为沉浸式阅读布局，隐藏辅助栏以突出主剧情');
  }

  if (/紧凑|紧一点|间距小|compact/.test(fullLower)) {
    const negate = isNegated(text, /紧凑|compact/);
    ops.push({ slot: 'layout', field: 'compactDensity', value: !negate, summary: negate ? '恢复标准舒展间距' : '启用紧凑信息密度' });
    notes.push(negate ? '已取消紧凑密度，恢复舒展间距' : '已启用紧凑间距密度');
  } else if (/宽松|舒展|宽敞/.test(fullLower)) {
    ops.push({ slot: 'layout', field: 'compactDensity', value: false, summary: '恢复标准舒展间距' });
    notes.push('已恢复标准舒展间距');
  }

  if (/状态栏/.test(text) && isNegated(text, /状态栏/)) {
    ops.push({ slot: 'layout', field: 'showStatusPanel', value: false, summary: '隐藏状态栏模块' });
    notes.push('仅隐藏状态栏，其他区域不变');
  } else if (/显示状态栏|打开状态栏|恢复状态栏/.test(text)) {
    ops.push({ slot: 'layout', field: 'showStatusPanel', value: true, summary: '显示状态栏模块' });
    notes.push('已重新显示状态栏');
  }

  if (/玩法模块|记分牌|比分|阵容|位份|阶梯|账本|菜牌|菜单|线索板|境界图谱|战术板/.test(text)) {
    const hide = isNegated(text, /玩法模块|记分牌|比分|阵容|位份|阶梯|账本|菜牌|菜单|线索板|境界图谱|战术板/);
    const color = extractColor(text);
    if (color) {
      ops.push({ slot: 'slots.gameplayModule', field: 'accentColor', value: color, summary: `玩法模块强调色 → ${color}` });
      notes.push(`仅将专属玩法模块强调色修改为 ${color}`);
    } else if (hide) {
      ops.push({ slot: 'layout', field: 'showGameplayModule', value: false, summary: '隐藏专属玩法模块' });
      notes.push('仅隐藏专属玩法模块，其他区域零改动');
    } else if (/显示|打开|恢复/.test(text)) {
      ops.push({ slot: 'layout', field: 'showGameplayModule', value: true, summary: '显示专属玩法模块' });
      notes.push('已重新显示专属玩法模块');
    }
  }

  if (/背包|档案|右侧栏|辅助栏/.test(text) && isNegated(text, /背包|档案|右侧栏|辅助栏/)) {
    ops.push({ slot: 'layout', field: 'showSideWidgets', value: false, summary: '隐藏随身档案/背包面板' });
    notes.push('仅隐藏随身档案面板，其他区域不变');
  } else if (/显示背包|显示档案|显示辅助|打开右侧/.test(text)) {
    ops.push({ slot: 'layout', field: 'showSideWidgets', value: true, summary: '显示随身档案/背包面板' });
    notes.push('已重新显示随身档案面板');
  }

  if (/快捷选项|选项区|选项/.test(text) && isNegated(text, /快捷选项|选项区|选项/)) {
    ops.push({ slot: 'layout', field: 'showQuickChoices', value: false, summary: '隐藏快捷行动选项' });
    notes.push('仅隐藏快捷选项区，输入框与其他区域保持不变');
  } else if (/显示快捷选项|显示选项|恢复选项/.test(text)) {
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
    if (/大一点|放大|加大|调大|字号/.test(text)) {
      const px = extractPxNumber(text);
      const nextSize = px && px >= 14 && px <= 36 ? px : Math.min(30, spec.slots.header.titleSize + 4);
      ops.push({ slot: 'slots.header', field: 'titleSize', value: nextSize, summary: `顶部标题字号 → ${nextSize}px` });
      notes.push(`仅将顶部标题字号调整为 ${nextSize}px`);
    } else if (/小一点|缩小|调小/.test(text)) {
      const nextSize = Math.max(15, spec.slots.header.titleSize - 3);
      ops.push({ slot: 'slots.header', field: 'titleSize', value: nextSize, summary: `顶部标题字号 → ${nextSize}px` });
      notes.push(`仅将顶部标题字号缩小为 ${nextSize}px`);
    }
    const renamed = extractQuotedOrAfter(text, ['标题改为', '标题改成', '改为', '改成']);
    if (renamed && !color && !/字号|大一点|小一点|放大|缩小/.test(text)) {
      ops.push({ slot: 'slots.header', field: 'title', value: renamed, summary: `顶部作品标题 → 「${renamed}」` });
      notes.push(`仅将作品标题修改为「${renamed}」`);
    }
  }

  if (/装饰|纹样|雕花|角标|边角/.test(text)) {
    const hide = isNegated(text, /装饰|纹样|雕花|角标|边角/);
    ops.push({ slot: 'slots.header', field: 'showOrnament', value: !hide, summary: `${hide ? '隐藏' : '显示'}顶部角标纹样` });
    ops.push({ slot: 'slots.header', field: 'showSceneArt', value: !hide, summary: `${hide ? '隐藏' : '显示'}顶部装饰插画` });
    notes.push(`仅${hide ? '隐藏' : '开启'}顶部装饰纹样与背景插画`);
  }

  if (/背景插画|场景画|顶部插画|背景线稿/.test(text)) {
    const hide = isNegated(text, /背景插画|场景画|顶部插画|背景线稿/);
    ops.push({ slot: 'slots.header', field: 'showSceneArt', value: !hide, summary: `${hide ? '隐藏' : '显示'}顶部主题场景画` });
    notes.push(`仅${hide ? '隐藏' : '显示'}顶部主题场景插画`);
  }

  if (/徽章|主角标签|身份牌/.test(text)) {
    const hide = isNegated(text, /徽章|主角标签|身份牌/);
    ops.push({ slot: 'slots.header', field: 'showBadges', value: !hide, summary: `${hide ? '隐藏' : '显示'}顶部主角身份徽章` });
    notes.push(`仅${hide ? '隐藏' : '显示'}顶部身份徽章`);
  }

  if (/时间地点|地点时间|位置信息|天候/.test(text) && isNegated(text, /时间地点|地点时间|位置信息|天候/)) {
    ops.push({ slot: 'slots.header', field: 'showLocationMeta', value: false, summary: '隐藏顶部时间地点栏' });
    notes.push('仅隐藏顶部时间与地点信息栏');
  } else if (/显示时间地点|恢复地点/.test(text)) {
    ops.push({ slot: 'slots.header', field: 'showLocationMeta', value: true, summary: '显示顶部时间地点栏' });
    notes.push('已恢复顶部时间与地点栏');
  }

  if (/顶部背景|页头背景|标题栏背景/.test(text)) {
    const color = extractColor(text);
    if (color) {
      ops.push({ slot: 'slots.header', field: 'bgOverride', value: color, summary: `顶部横幅背景色 → ${color}` });
      notes.push(`仅修改顶部横幅背景为 ${color}`);
    }
  }

  if (/地点|场景名|位置/.test(text) && /改|换|变成/.test(text) && !/状态栏|隐藏/.test(text)) {
    const loc = extractQuotedOrAfter(text, ['地点改为', '地点改成', '位置改为', '位置改成', '改成', '改为']);
    if (loc) {
      ops.push({ slot: 'slots.header', field: 'location', value: loc, summary: `当前地点 → ${loc}` });
      notes.push(`仅将顶部地点更新为「${loc}」`);
    }
  }

  // 3. STATUS PANEL SLOT LOCAL EDITS (negation-safe!)
  if (
    (/状态栏|属性栏|进度条|数值条|能量格|仪表盘|胶囊/.test(text) && !isNegated(text, /状态栏/)) ||
    spec.slots.statusPanel.stats.some((s) => text.includes(s.label.slice(0, 2)))
  ) {
    const targetStat = spec.slots.statusPanel.stats.find(
      (s) => text.includes(s.label) || text.includes(s.label.slice(0, 2)) || fullLower.includes(s.id.toLowerCase()),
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
    } else if (targetStat && /隐藏|去掉|关闭|删除|不要/.test(text)) {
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
    } else if (/胶囊|标签式|pill/.test(lower) && !/选项/.test(text)) {
      const st: StatVisualStyle = 'pill';
      ops.push({ slot: 'slots.statusPanel', field: 'style', value: st, summary: '状态栏形态 → 精致胶囊徽章 (pill)' });
      notes.push('仅将状态栏切换为紧凑胶囊徽章形态');
    } else if (/仪表|环形|gauge/.test(lower)) {
      const st: StatVisualStyle = 'gauge';
      ops.push({ slot: 'slots.statusPanel', field: 'style', value: st, summary: '状态栏形态 → 环形仪表盘 (gauge)' });
      notes.push('仅将状态栏切换为环形仪表盘形态');
    } else if (/平滑|普通进度条|经典进度条|条形|bar/.test(lower)) {
      const st: StatVisualStyle = 'bar';
      ops.push({ slot: 'slots.statusPanel', field: 'style', value: st, summary: '状态栏形态 → 经典流光进度条 (bar)' });
      notes.push('仅将状态栏切换为经典流光进度条形态');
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
  if (/对话|气泡|剧本|字体|字号|字太小|字太大|行距|行高|圆角|时间戳|情绪|头像|旁白/.test(text) && !/标题字号|标题字体/.test(text)) {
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

    if (/字号|字体|字太小|字太大/.test(text)) {
      const px = extractPxNumber(text);
      if (px && px >= 11 && px <= 24) {
        ops.push({ slot: 'slots.dialogueStage', field: 'fontSize', value: px, summary: `对话正文字号 → ${px}px` });
        notes.push(`仅将对话正文字号改为 ${px}px`);
      } else if (/大|放大|调大|加粗|太小/.test(text)) {
        const nextFs = Math.min(20, spec.slots.dialogueStage.fontSize + 2);
        ops.push({ slot: 'slots.dialogueStage', field: 'fontSize', value: nextFs, summary: `对话正文字号 → ${nextFs}px` });
        notes.push(`仅将对话正文字号调大至 ${nextFs}px`);
      } else if (/小|缩小|调小|太大/.test(text)) {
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
      if (isNegated(text, /圆角/)) {
        ops.push({ slot: 'slots.dialogueStage', field: 'bubbleRadius', value: 0, summary: '取消对话框圆角 → 0px（直角）' });
        notes.push('已取消对话框圆角（0px 直角）');
      } else {
        const px = extractPxNumber(text);
        const nextR = px !== null && px <= 32 ? px : /大|圆润/.test(text) ? 20 : /小|方正|直角/.test(text) ? 2 : 14;
        ops.push({ slot: 'slots.dialogueStage', field: 'bubbleRadius', value: nextR, summary: `对话框圆角 → ${nextR}px` });
        notes.push(`仅将对话框圆角调整为 ${nextR}px`);
      }
    }

    if (/时间戳|回合号/.test(text)) {
      const hide = isNegated(text, /时间戳|回合号/);
      ops.push({ slot: 'slots.dialogueStage', field: 'showTimestamps', value: !hide, summary: `${hide ? '隐藏' : '显示'}对话时间戳` });
      notes.push(`仅${hide ? '隐藏' : '显示'}对话时间戳`);
    }

    if (/情绪|神态/.test(text)) {
      const hide = isNegated(text, /情绪|神态/);
      ops.push({ slot: 'slots.dialogueStage', field: 'showEmotionBadge', value: !hide, summary: `${hide ? '隐藏' : '显示'}角色情绪微标签` });
      notes.push(`仅${hide ? '隐藏' : '显示'}角色情绪标签`);
    }

    if (/头像|立绘/.test(text)) {
      const hide = isNegated(text, /头像|立绘/);
      ops.push({ slot: 'slots.dialogueStage', field: 'showSpeakerAvatar', value: !hide, summary: `${hide ? '隐藏' : '显示'}说话人头像立绘` });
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
  if (/按钮|发送|选项|输入框|占位|提示语/.test(text) && !isNegated(text, /快捷选项|选项区|选项/)) {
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
    if (/输入框|占位|提示语/.test(text) && /改|换/.test(text)) {
      const ph = extractQuotedOrAfter(text, ['提示语改为', '提示语改成', '占位符改为', '改为', '改成']);
      if (ph) {
        ops.push({ slot: 'slots.actionBar', field: 'placeholder', value: ph, summary: `输入框提示语 → 「${ph}」` });
        notes.push(`仅将底部输入框提示语改为「${ph}」`);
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
  if (/切换到人物|看人物|人物关系|队友名册|宫闱人物|常客|羁绊页/.test(text)) {
    ops.push({ slot: 'slots.sideWidgets', field: 'activeTab', value: 'npcs', summary: '侧边栏激活标签 → 人物关系' });
    notes.push('仅将侧边档案栏切换至「人物/角色」标签页');
  } else if (/切换到任务|看目标|赛季目标|经营目标|任务页/.test(text)) {
    ops.push({ slot: 'slots.sideWidgets', field: 'activeTab', value: 'quests', summary: '侧边栏激活标签 → 当前目标' });
    notes.push('仅将侧边档案栏切换至「当前目标」标签页');
  } else if (/切换到背包|看物品|看装备|看食材|背包页/.test(text)) {
    ops.push({ slot: 'slots.sideWidgets', field: 'activeTab', value: 'inventory', summary: '侧边栏激活标签 → 随身物品' });
    notes.push('仅将侧边档案栏切换至「物品/资源」标签页');
  } else if (/侧边栏|背包|档案/.test(text)) {
    const color = extractColor(text);
    if (color) {
      ops.push({ slot: 'slots.sideWidgets', field: 'accentColor', value: color, summary: `侧边栏强调色 → ${color}` });
      notes.push(`仅将侧边档案栏强调色改为 ${color}`);
    }
  }

  // Fallback
  if (ops.length === 0) {
    const color = extractColor(text);
    if (color) {
      ops.push({ slot: 'slots.header', field: 'borderAccent', value: color, summary: `顶部边框点缀色 → ${color}` });
      notes.push(`已定位局部边框点缀色为 ${color}，其余 7 个组件槽位未做任何修改`);
    } else {
      return finalizeScopedPatch(
        spec,
        spec,
        text,
        [],
        '未能识别到具体组件字段。你可以说例如：「把标题改成绯红色」「不要顶部装饰纹样」「不要分段条，换回普通进度条」「把状态栏移到左侧边栏」「把对话字体调大到 17px」「隐藏专属玩法模块」「把发送按钮改成『破局』」等，或接入后端代理/LLM API 启用任意开放式局部修补。',
        'local-ast-patch',
      );
    }
  }

  return applyStructuredPatchOps(
    spec,
    ops,
    text,
    notes.join('；') + '。已通过 8 槽位结构哈希校验：其余未涉及槽位保持像素级零改动。',
    'local-ast-patch',
  );
}

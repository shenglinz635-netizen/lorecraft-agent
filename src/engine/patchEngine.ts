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
 * Strips negated choice clauses like "别用金色" / "不要分段条" before positive extraction,
 * while NEVER stripping verb-negation phrases like "不要隐藏..." which are handled by
 * `resolveVisibilityIntent`.
 */
function stripNegatedPreferenceClauses(text: string): string {
  return text.replace(
    /(?:不要用|别再用|别用|不用|不要使用|别使用|不要选|别选|不要换成|不要)(?!隐藏|去掉|移除|删除|删掉|关闭|取消)[^，,。；;、\s]{1,10}/g,
    ' ',
  );
}

export type VisibilityIntent = 'show' | 'hide' | 'ambiguous' | 'none';

/**
 * Verb-scoped Chinese negation resolver:
 * - "不要隐藏 X" / "别去掉 X" / "不要关闭 X" / "别移除 X" -> DOUBLE NEGATION => 'show' (keep visible!)
 * - "不要显示 X" / "不显示 X" / "别打开 X" -> NEGATED SHOW => 'hide'
 * - "隐藏 X" / "去掉 X" / "关闭 X" / "不要 X" (noun without hide verb) -> 'hide'
 * - "显示 X" / "开启 X" / "保留 X" / "恢复 X" -> 'show'
 * - Conflicting / uncertain phrasing ("要不要隐藏 X", "不确定隐藏还是显示 X") -> 'ambiguous' (refuse to mutate & ask!)
 */
export function resolveVisibilityIntent(text: string, targetPattern: RegExp): VisibilityIntent {
  const m = text.match(targetPattern);
  if (!m || m.index === undefined) return 'none';

  // Extract the local clause around the target
  const clauseStart = Math.max(0, text.lastIndexOf('，', m.index), text.lastIndexOf(',', m.index), text.lastIndexOf('；', m.index));
  const nextComma = text.indexOf('，', m.index + m[0].length);
  const clauseEnd = nextComma >= 0 ? nextComma : text.length;
  const clause = text.slice(clauseStart, clauseEnd).trim();

  // Uncertainty / rhetorical ambiguity -> do NOT guess!
  if (/要不要|是否|不确定|拿不准|还是|或者|可能要/.test(clause)) {
    return 'ambiguous';
  }

  // 1. Double negation acting on a HIDE verb -> KEEP VISIBLE ('show')
  if (/(?:不要|别再?|不用|不必|千万别|请勿|切勿|不能|不可)\s*(?:把[^\s，,]{1,12})?(?:隐藏|去掉|移除|删除|删掉|关闭|取消|藏起)/.test(clause)) {
    return 'show';
  }

  // 2. Negation acting on a SHOW verb -> HIDE ('hide')
  if (/(?:不要|别再?|不|不用|请勿)\s*(?:把[^\s，,]{1,12})?(?:显示|展示|开启|打开|保留|露出|出现)/.test(clause)) {
    return 'hide';
  }

  // 3. Direct HIDE verb or direct "不要 + noun" (no verb between 不要 and noun) -> HIDE
  const beforeTarget = clause.slice(0, Math.max(0, clause.search(targetPattern)));
  const afterTarget = clause.slice(Math.max(0, clause.search(targetPattern)));

  const hasDirectHide =
    /(?:隐藏|去掉|移除|删除|删掉|关闭|取消掉?)/.test(beforeTarget) ||
    /(?:隐藏|去掉|移除|删除|删掉|关闭|取消掉?)/.test(afterTarget) ||
    /(?:不要|别要|别用|不用)\s*(?:这个|那个|顶部的?|左侧的?|底部的?)?$/.test(beforeTarget.trim());

  const hasDirectShow =
    /(?:显示|展示|开启|打开|保留|保持显示|恢复|加上)/.test(beforeTarget) ||
    /(?:保持显示|保留|显示出来|打开|恢复)/.test(afterTarget);

  if (hasDirectHide && hasDirectShow) return 'ambiguous';
  if (hasDirectHide) return 'hide';
  if (hasDirectShow) return 'show';
  return 'none';
}

function extractColor(text: string): string | null {
  const positiveText = stripNegatedPreferenceClauses(text);
  const hexMatch = positiveText.match(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/);
  if (hexMatch) return hexMatch[0];
  const lower = positiveText.toLowerCase();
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
  extra?: {
    needsClarification?: boolean;
    validationWarnings?: string[];
    skippedConflicts?: string[];
  },
): PatchExecutionResult {
  const slotHashesBefore = computeSlotHashes(prevSpec);
  const slotHashesAfter = computeSlotHashes(nextSpec);
  const modifiedSlots = ALL_SLOTS.filter((s) => slotHashesBefore[s] !== slotHashesAfter[s]);
  const untouchedSlots = ALL_SLOTS.filter((s) => slotHashesBefore[s] === slotHashesAfter[s]);

  return {
    nextSpec: operations.length > 0 ? { ...nextSpec, version: prevSpec.version + 1 } : prevSpec,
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
      needsClarification: extra?.needsClarification,
      validationWarnings: extra?.validationWarnings,
      skippedConflicts: extra?.skippedConflicts,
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
  extra?: {
    validationWarnings?: string[];
    skippedConflicts?: string[];
  },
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

  return finalizeScopedPatch(spec, next, instruction, operations, explanation, engine, extra);
}

/**
 * CONFLICT-SAFE SELECTIVE SINGLE-STEP REVERT (Step 7):
 * Reverts ANY earlier step `targetIndex` while scanning all later active steps `(targetIndex, activeEndIndex]`.
 * If the exact same `(slot, field)` was modified again in a later active step, we PRESERVE the later value
 * (never clobber newer user edits!) and return an explicit conflict notice to the user.
 */
export function revertSinglePatchStep(
  currentSpec: UISpec,
  history: HistoryNode[],
  targetIndex: number,
  activeEndIndex = history.length - 1,
): PatchExecutionResult | null {
  const targetNode = history[targetIndex];
  if (!targetNode?.audit || targetNode.audit.operations.length === 0) return null;

  // Map every (slot::field) modified in later active (non-reverted) steps
  const laterModified = new Map<string, { stepNum: number; label: string; value: unknown }>();
  for (let j = targetIndex + 1; j <= activeEndIndex; j++) {
    const later = history[j];
    if (!later || later.reverted || !later.audit) continue;
    for (const op of later.audit.operations) {
      laterModified.set(`${op.slot}::${op.field}`, {
        stepNum: j + 1,
        label: later.label,
        value: op.after,
      });
    }
  }

  // Handle theme-switch step
  const themeOp = targetNode.audit.operations.find((o) => o.slot === 'theme');
  if (themeOp && targetIndex > 0) {
    const laterTheme = laterModified.get('theme::id');
    if (laterTheme) {
      const msg = `字段「theme.id」已在后续步 #${laterTheme.stepNum}（${laterTheme.label}）中被再次切换，已保留后续主题未覆盖。`;
      return finalizeScopedPatch(
        currentSpec,
        currentSpec,
        `独立撤回步 #${targetIndex + 1}：${targetNode.label}`,
        [],
        msg,
        'selective-revert',
        { skippedConflicts: [msg] },
      );
    }
    const prevTheme = history[targetIndex - 1].spec.theme;
    return applyThemeSwitch(
      currentSpec,
      prevTheme,
      `独立撤回步 #${targetIndex + 1}（恢复主题「${prevTheme.name}」）`,
    );
  }

  const inverseOps: { slot: SlotKey; field: string; value: unknown; summary: string }[] = [];
  const skippedConflicts: string[] = [];

  for (const op of targetNode.audit.operations) {
    if (op.slot === 'theme') continue;
    const key = `${op.slot}::${op.field}`;
    const conflict = laterModified.get(key);
    if (conflict) {
      skippedConflicts.push(
        `字段「${op.path}」已在后续步 #${conflict.stepNum}（${conflict.label}）中再次修改，已保留后续值 ${JSON.stringify(conflict.value)} 未覆盖`,
      );
    } else {
      inverseOps.push({
        slot: op.slot,
        field: op.field,
        value: op.before,
        summary: `回滚步 #${targetIndex + 1}：${op.path} → ${JSON.stringify(op.before)}`,
      });
    }
  }

  if (inverseOps.length === 0) {
    return finalizeScopedPatch(
      currentSpec,
      currentSpec,
      `独立撤回步 #${targetIndex + 1}：${targetNode.label}`,
      [],
      `未覆盖任何字段：${skippedConflicts.join('；')}。`,
      'selective-revert',
      { skippedConflicts },
    );
  }

  const conflictSuffix =
    skippedConflicts.length > 0 ? `；冲突提示：${skippedConflicts.join('；')}` : '';

  return applyStructuredPatchOps(
    currentSpec,
    inverseOps,
    `独立撤回步 #${targetIndex + 1}：${targetNode.label}`,
    `已独立撤回步 #${targetIndex + 1}（「${targetNode.label}」），其余未涉及槽位保持零漂移${conflictSuffix}。`,
    'selective-revert',
    { skippedConflicts: skippedConflicts.length > 0 ? skippedConflicts : undefined },
  );
}

/**
 * Verb-scoped negation-aware, ambiguity-safe Chinese/English Local Patch Compiler.
 * If intent is uncertain or ambiguous, makes ZERO mutations and asks a clarifying question.
 */
export function compileLocalPatchInstruction(
  spec: UISpec,
  rawInstruction: string,
  extraThemes: ThemeDirection[] = [],
): PatchExecutionResult {
  const text = rawInstruction.trim();
  const positiveText = stripNegatedPreferenceClauses(text);
  const lower = positiveText.toLowerCase();
  const fullLower = text.toLowerCase();
  const ops: { slot: SlotKey; field: string; value: unknown; summary: string }[] = [];
  const notes: string[] = [];

  const askClarification = (question: string) =>
    finalizeScopedPatch(spec, spec, text, [], question, 'local-ast-patch', {
      needsClarification: true,
    });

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
    notes.push('已将整体布局调整为左右分栏模式，其余组件样式原样保留');
  } else if (/顶部状态栏|顶部布局|上下布局|放回顶部|恢复顶部|top/.test(lower)) {
    const val: LayoutMode = 'top-hud';
    ops.push({ slot: 'layout', field: 'mode', value: val, summary: '布局模式切换为「顶部 HUD + 主舞台」' });
    notes.push('已将布局切换为顶部状态栏模式');
  } else if (/底部停靠|状态栏放到底部|bottom/.test(lower)) {
    const val: LayoutMode = 'bottom-dock';
    ops.push({ slot: 'layout', field: 'mode', value: val, summary: '布局模式切换为「底部停靠 HUD」' });
    notes.push('已将状态栏停靠至底部交互区上方');
  } else if (/沉浸|小说模式|全屏阅读|immersive/.test(lower)) {
    const val: LayoutMode = 'novel-immersive';
    ops.push({ slot: 'layout', field: 'mode', value: val, summary: '布局模式切换为「沉浸阅读模式」' });
    notes.push('已切换为沉浸式阅读布局');
  }

  if (/紧凑|紧一点|compact/.test(fullLower)) {
    const negCompact = /(?:不要|别|取消|不用)紧凑/.test(text);
    ops.push({ slot: 'layout', field: 'compactDensity', value: !negCompact, summary: negCompact ? '恢复标准舒展间距' : '启用紧凑信息密度' });
    notes.push(negCompact ? '已取消紧凑密度，恢复舒展间距' : '已启用紧凑间距密度');
  } else if (/宽松|舒展|宽敞/.test(fullLower)) {
    ops.push({ slot: 'layout', field: 'compactDensity', value: false, summary: '恢复标准舒展间距' });
    notes.push('已恢复标准舒展间距');
  }

  // Visibility toggles via verb-scoped resolver (handles double negation like "不要隐藏状态栏" -> KEEP VISIBLE!)
  const statusVis = resolveVisibilityIntent(text, /状态栏/);
  if (statusVis === 'ambiguous') {
    return askClarification('未做改动：关于「状态栏」的显示/隐藏意图不够明确，请问您是希望保留显示还是隐藏状态栏？');
  }
  if (statusVis === 'hide') {
    ops.push({ slot: 'layout', field: 'showStatusPanel', value: false, summary: '隐藏状态栏模块' });
    notes.push('仅隐藏状态栏，其他区域不变');
  } else if (statusVis === 'show') {
    ops.push({ slot: 'layout', field: 'showStatusPanel', value: true, summary: '保持/显示状态栏模块' });
    notes.push('已保持状态栏显示');
  }

  const moduleVis = resolveVisibilityIntent(text, /玩法模块|记分牌|比分|阵容|位份|阶梯|账本|菜牌|菜单|线索板|境界图谱|战术板|信息看板/);
  if (/玩法模块|记分牌|比分|阵容|位份|阶梯|账本|菜牌|菜单|线索板|境界图谱|战术板|信息看板/.test(text)) {
    const color = extractColor(text);
    if (color) {
      ops.push({ slot: 'slots.gameplayModule', field: 'accentColor', value: color, summary: `玩法模块强调色 → ${color}` });
      notes.push(`仅将专属玩法模块强调色修改为 ${color}`);
    } else if (moduleVis === 'ambiguous') {
      return askClarification('未做改动：关于「玩法模块」的显示/隐藏意图不明确，请确认要显示还是隐藏？');
    } else if (moduleVis === 'hide') {
      ops.push({ slot: 'layout', field: 'showGameplayModule', value: false, summary: '隐藏专属玩法模块' });
      notes.push('仅隐藏专属玩法模块，其他区域零改动');
    } else if (moduleVis === 'show') {
      ops.push({ slot: 'layout', field: 'showGameplayModule', value: true, summary: '保持/显示专属玩法模块' });
      notes.push('已保持专属玩法模块显示');
    }
  }

  const sideVis = resolveVisibilityIntent(text, /背包|档案|右侧栏|辅助栏/);
  if (sideVis === 'ambiguous') {
    return askClarification('未做改动：关于「侧边档案/背包栏」的显示意图不明确，请确认要显示还是隐藏？');
  }
  if (sideVis === 'hide') {
    ops.push({ slot: 'layout', field: 'showSideWidgets', value: false, summary: '隐藏随身档案/背包面板' });
    notes.push('仅隐藏随身档案面板，其他区域不变');
  } else if (sideVis === 'show') {
    ops.push({ slot: 'layout', field: 'showSideWidgets', value: true, summary: '保持/显示随身档案/背包面板' });
    notes.push('已保持随身档案面板显示');
  }

  const choiceVis = resolveVisibilityIntent(text, /快捷选项|选项区/);
  if (choiceVis === 'ambiguous') {
    return askClarification('未做改动：关于「快捷选项」的显示意图不明确，请确认要显示还是隐藏？');
  }
  if (choiceVis === 'hide') {
    ops.push({ slot: 'layout', field: 'showQuickChoices', value: false, summary: '隐藏快捷行动选项' });
    notes.push('仅隐藏快捷选项区，输入框与其他区域保持不变');
  } else if (choiceVis === 'show') {
    ops.push({ slot: 'layout', field: 'showQuickChoices', value: true, summary: '保持/显示快捷行动选项' });
    notes.push('已保持快捷行动选项显示');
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
      const nextSize = px && px >= 14 && px <= 34 ? px : Math.min(30, spec.slots.header.titleSize + 4);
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

  const ornamentVis = resolveVisibilityIntent(text, /装饰|纹样|雕花|角标|边角/);
  if (ornamentVis === 'ambiguous') {
    return askClarification('未做改动：请问您希望保留显示还是隐藏「顶部装饰纹样」？');
  }
  if (ornamentVis === 'hide') {
    ops.push({ slot: 'slots.header', field: 'showOrnament', value: false, summary: '隐藏顶部角标纹样' });
    ops.push({ slot: 'slots.header', field: 'showSceneArt', value: false, summary: '隐藏顶部装饰插画' });
    notes.push('仅隐藏顶部装饰纹样与背景插画');
  } else if (ornamentVis === 'show') {
    ops.push({ slot: 'slots.header', field: 'showOrnament', value: true, summary: '保持/显示顶部角标纹样' });
    ops.push({ slot: 'slots.header', field: 'showSceneArt', value: true, summary: '保持/显示顶部装饰插画' });
    notes.push('已保持顶部装饰纹样与背景插画显示');
  }

  const artVis = resolveVisibilityIntent(text, /背景插画|场景画|顶部插画|背景线稿/);
  if (artVis === 'hide') {
    ops.push({ slot: 'slots.header', field: 'showSceneArt', value: false, summary: '隐藏顶部主题场景画' });
    notes.push('仅隐藏顶部主题场景插画');
  } else if (artVis === 'show') {
    ops.push({ slot: 'slots.header', field: 'showSceneArt', value: true, summary: '保持/显示顶部主题场景画' });
    notes.push('已保持顶部主题场景插画显示');
  }

  const badgeVis = resolveVisibilityIntent(text, /徽章|主角标签|身份牌/);
  if (badgeVis === 'hide') {
    ops.push({ slot: 'slots.header', field: 'showBadges', value: false, summary: '隐藏顶部主角身份徽章' });
    notes.push('仅隐藏顶部身份徽章');
  } else if (badgeVis === 'show') {
    ops.push({ slot: 'slots.header', field: 'showBadges', value: true, summary: '保持/显示顶部主角身份徽章' });
    notes.push('已保持顶部身份徽章显示');
  }

  const metaVis = resolveVisibilityIntent(text, /时间地点|地点时间|位置信息|天候/);
  if (metaVis === 'hide') {
    ops.push({ slot: 'slots.header', field: 'showLocationMeta', value: false, summary: '隐藏顶部时间地点栏' });
    notes.push('仅隐藏顶部时间与地点信息栏');
  } else if (metaVis === 'show') {
    ops.push({ slot: 'slots.header', field: 'showLocationMeta', value: true, summary: '保持/显示顶部时间地点栏' });
    notes.push('已保持顶部时间与地点信息栏显示');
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

  // 3. STATUS PANEL SLOT LOCAL EDITS
  if (
    (/状态栏|属性栏|进度条|数值条|能量格|仪表盘|胶囊|分段/.test(text) && statusVis === 'none') ||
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
    } else if (targetStat) {
      const statVis = resolveVisibilityIntent(text, new RegExp(targetStat.label.slice(0, 2).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
      if (statVis === 'hide') {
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
      } else if (statVis === 'show') {
        const nextStats = spec.slots.statusPanel.stats.map((s) =>
          s.id === targetStat.id ? { ...s, visible: true } : s,
        );
        ops.push({
          slot: 'slots.statusPanel',
          field: 'stats',
          value: nextStats,
          summary: `保持/显示状态项「${targetStat.label}」`,
        });
        notes.push(`已保持「${targetStat.label}」显示`);
      }
    }

    if (ops.length === 0) {
      if (/分段|格子|能量格|segmented/.test(lower)) {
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
      } else if (/平滑|普通进度条|经典进度条|条形|进度条|bar/.test(lower) && /换|改|用|切/.test(text)) {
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
  }

  // 4. DIALOGUE STAGE SLOT LOCAL EDITS
  if (/对话|气泡|剧本|字体|字号|字太小|字太大|行距|行高|圆角|时间戳|情绪|头像|立绘|旁白/.test(text) && !/标题字号|标题字体/.test(text)) {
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
      const radiusVis = resolveVisibilityIntent(text, /圆角/);
      if (radiusVis === 'hide') {
        ops.push({ slot: 'slots.dialogueStage', field: 'bubbleRadius', value: 0, summary: '取消对话框圆角 → 0px（直角）' });
        notes.push('已取消对话框圆角（0px 直角）');
      } else if (radiusVis === 'show' && extractPxNumber(text) === null) {
        ops.push({ slot: 'slots.dialogueStage', field: 'bubbleRadius', value: Math.max(8, spec.theme.radius), summary: `保留对话框圆角 → ${Math.max(8, spec.theme.radius)}px` });
        notes.push('已保留对话框圆角');
      } else {
        const px = extractPxNumber(text);
        const nextR = px !== null && px <= 32 ? px : /大|圆润/.test(text) ? 20 : /小|方正|直角/.test(text) ? 2 : 14;
        ops.push({ slot: 'slots.dialogueStage', field: 'bubbleRadius', value: nextR, summary: `对话框圆角 → ${nextR}px` });
        notes.push(`仅将对话框圆角调整为 ${nextR}px`);
      }
    }

    const tsVis = resolveVisibilityIntent(text, /时间戳|回合号/);
    if (tsVis === 'hide') {
      ops.push({ slot: 'slots.dialogueStage', field: 'showTimestamps', value: false, summary: '隐藏对话时间戳' });
      notes.push('仅隐藏对话时间戳');
    } else if (tsVis === 'show') {
      ops.push({ slot: 'slots.dialogueStage', field: 'showTimestamps', value: true, summary: '保持/显示对话时间戳' });
      notes.push('已保持对话时间戳显示');
    }

    const emoVis = resolveVisibilityIntent(text, /情绪|神态/);
    if (emoVis === 'hide') {
      ops.push({ slot: 'slots.dialogueStage', field: 'showEmotionBadge', value: false, summary: '隐藏角色情绪微标签' });
      notes.push('仅隐藏角色情绪标签');
    } else if (emoVis === 'show') {
      ops.push({ slot: 'slots.dialogueStage', field: 'showEmotionBadge', value: true, summary: '保持/显示角色情绪微标签' });
      notes.push('已保持角色情绪标签显示');
    }

    const avaVis = resolveVisibilityIntent(text, /头像|立绘/);
    if (avaVis === 'hide') {
      ops.push({ slot: 'slots.dialogueStage', field: 'showSpeakerAvatar', value: false, summary: '隐藏说话人头像立绘' });
      notes.push('仅隐藏说话人头像');
    } else if (avaVis === 'show') {
      ops.push({ slot: 'slots.dialogueStage', field: 'showSpeakerAvatar', value: true, summary: '保持/显示说话人头像立绘' });
      notes.push('已保持说话人头像显示');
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
  if (/按钮|发送|选项|输入框|占位|提示语/.test(text) && choiceVis === 'none') {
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
  } else if (/侧边栏|背包|档案/.test(text) && sideVis === 'none') {
    const color = extractColor(text);
    if (color) {
      ops.push({ slot: 'slots.sideWidgets', field: 'accentColor', value: color, summary: `侧边栏强调色 → ${color}` });
      notes.push(`仅将侧边档案栏强调色改为 ${color}`);
    }
  }

  // STRICT AMBIGUITY GUARD: Never guess or paint a random slot if intent isn't concrete!
  if (ops.length === 0) {
    return askClarification(
      `未做任何改动：指令「${text}」目标槽位或具体参数不够明确。请问您具体想修改哪一部分（例如顶部标题颜色、状态栏样式、对话字号、玩法模块显示状态或整体布局）以及目标值是什么？`,
    );
  }

  return applyStructuredPatchOps(
    spec,
    ops,
    text,
    notes.join('；') + '。已通过 8 槽位结构哈希校验：其余未涉及槽位保持像素级零改动。',
    'local-ast-patch',
  );
}

import type {
  DialogueStyle,
  GameplayModuleData,
  GameplayModuleKind,
  OrnamentStyle,
  SceneArtKind,
  SlotKey,
  StatItem,
  StatVisualStyle,
  SurfaceTexture,
  ThemeDirection,
} from '../types';

export interface ValidatedPatchOp {
  slot: SlotKey;
  field: string;
  value: unknown;
  summary?: string;
}

export interface ValidationOutcome<T> {
  value: T;
  warnings: string[];
}

const LAYOUT_MODES = new Set(['top-hud', 'split-sidebar', 'bottom-dock', 'novel-immersive']);
const STAT_STYLES = new Set<StatVisualStyle>(['bar', 'segmented', 'pill', 'gauge']);
const DIALOGUE_STYLES = new Set<DialogueStyle>(['rpg-frame', 'chat-bubble', 'script-scroll', 'terminal-feed']);
const CHOICE_LAYOUTS = new Set(['grid', 'stack', 'pills']);
const SIDE_TABS = new Set(['inventory', 'npcs', 'quests']);
const SURFACE_TEXTURES = new Set<SurfaceTexture>([
  'gilded-obsidian',
  'ink-wash',
  'cyber-crt',
  'parchment',
  'velvet-gothic',
  'frosted-aurora',
  'tactical-grid',
  'crimson-lacquer',
  'celadon-silk',
  'sports-court',
  'imperial-brocade',
  'bistro-warm',
  'urban-slate',
]);
const ORNAMENT_STYLES = new Set<OrnamentStyle>([
  'cloud-scroll',
  'cyber-brackets',
  'victorian-filigree',
  'rune-diamond',
  'sakura-petal',
  'minimal-hairline',
]);
const SCENE_ARTS = new Set<SceneArtKind>([
  'xianxia-peaks',
  'cyber-skyline',
  'victorian-fog',
  'sports-court',
  'palace-pavilion',
  'bistro-kitchen',
  'campus-sakura',
  'wasteland-horizon',
  'urban-night',
  'fantasy-citadel',
  'procedural-wave',
]);
const GAMEPLAY_KINDS = new Set<GameplayModuleKind>([
  'scoreboard-roster',
  'hierarchy-ladder',
  'ledger-menu',
  'cultivation-realm',
  'cyber-matrix',
  'clue-board',
  'relationship-web',
  'custom-tracker',
]);

const CSS_COLOR_RE =
  /^(?:#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)|hsla?\(\s*\d{1,3}\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\))$/;

export function isValidCssColor(v: unknown, allowEmpty = false): v is string {
  if (typeof v !== 'string') return false;
  const trimmed = v.trim();
  if (allowEmpty && trimmed === '') return true;
  return CSS_COLOR_RE.test(trimmed);
}

function isNonEmptyString(v: unknown, maxLen = 120): v is string {
  return typeof v === 'string' && v.trim().length > 0 && v.trim().length <= maxLen;
}

function isNumberInRange(v: unknown, min: number, max: number): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
}

type FieldValidator = (v: unknown) => { ok: true; value: unknown } | { ok: false; reason: string };

const SLOT_FIELD_SCHEMA: Record<Exclude<SlotKey, 'theme'>, Record<string, FieldValidator>> = {
  layout: {
    mode: (v) =>
      typeof v === 'string' && LAYOUT_MODES.has(v)
        ? { ok: true, value: v }
        : { ok: false, reason: `layout.mode 必须在 ${[...LAYOUT_MODES].join('/')} 中` },
    sidebarWidth: (v) =>
      isNumberInRange(v, 220, 420)
        ? { ok: true, value: Math.round(v) }
        : { ok: false, reason: 'layout.sidebarWidth 须为 220..420 的数字' },
    compactDensity: (v) =>
      typeof v === 'boolean' ? { ok: true, value: v } : { ok: false, reason: 'layout.compactDensity 须为布尔值' },
    showStatusPanel: (v) =>
      typeof v === 'boolean' ? { ok: true, value: v } : { ok: false, reason: 'layout.showStatusPanel 须为布尔值' },
    showGameplayModule: (v) =>
      typeof v === 'boolean' ? { ok: true, value: v } : { ok: false, reason: 'layout.showGameplayModule 须为布尔值' },
    showSideWidgets: (v) =>
      typeof v === 'boolean' ? { ok: true, value: v } : { ok: false, reason: 'layout.showSideWidgets 须为布尔值' },
    showQuickChoices: (v) =>
      typeof v === 'boolean' ? { ok: true, value: v } : { ok: false, reason: 'layout.showQuickChoices 须为布尔值' },
  },
  'slots.header': {
    title: (v) =>
      isNonEmptyString(v, 60) ? { ok: true, value: v.trim() } : { ok: false, reason: 'header.title 须为 1..60 字字符串' },
    subtitle: (v) =>
      isNonEmptyString(v, 100) ? { ok: true, value: v.trim() } : { ok: false, reason: 'header.subtitle 须为 1..100 字字符串' },
    location: (v) =>
      isNonEmptyString(v, 80) ? { ok: true, value: v.trim() } : { ok: false, reason: 'header.location 须为 1..80 字字符串' },
    timeText: (v) =>
      isNonEmptyString(v, 50) ? { ok: true, value: v.trim() } : { ok: false, reason: 'header.timeText 须为 1..50 字字符串' },
    weatherText: (v) =>
      isNonEmptyString(v, 50) ? { ok: true, value: v.trim() } : { ok: false, reason: 'header.weatherText 须为 1..50 字字符串' },
    titleColor: (v) =>
      isValidCssColor(v, true) ? { ok: true, value: v.trim() } : { ok: false, reason: 'header.titleColor 须为合法 CSS 颜色（#hex/rgb/hsl）' },
    titleSize: (v) =>
      isNumberInRange(v, 14, 34) ? { ok: true, value: v } : { ok: false, reason: 'header.titleSize 须在 14..34 之间' },
    showOrnament: (v) =>
      typeof v === 'boolean' ? { ok: true, value: v } : { ok: false, reason: 'header.showOrnament 须为布尔值' },
    showSceneArt: (v) =>
      typeof v === 'boolean' ? { ok: true, value: v } : { ok: false, reason: 'header.showSceneArt 须为布尔值' },
    showBadges: (v) =>
      typeof v === 'boolean' ? { ok: true, value: v } : { ok: false, reason: 'header.showBadges 须为布尔值' },
    showLocationMeta: (v) =>
      typeof v === 'boolean' ? { ok: true, value: v } : { ok: false, reason: 'header.showLocationMeta 须为布尔值' },
    bgOverride: (v) =>
      isValidCssColor(v, true) ? { ok: true, value: v.trim() } : { ok: false, reason: 'header.bgOverride 须为合法 CSS 颜色' },
    borderAccent: (v) =>
      isValidCssColor(v, true) ? { ok: true, value: v.trim() } : { ok: false, reason: 'header.borderAccent 须为合法 CSS 颜色' },
  },
  'slots.statusPanel': {
    title: (v) =>
      isNonEmptyString(v, 40) ? { ok: true, value: v.trim() } : { ok: false, reason: 'statusPanel.title 须为 1..40 字字符串' },
    style: (v) =>
      typeof v === 'string' && STAT_STYLES.has(v as StatVisualStyle)
        ? { ok: true, value: v }
        : { ok: false, reason: `statusPanel.style 必须在 ${[...STAT_STYLES].join('/')} 中` },
    columns: (v) =>
      v === 1 || v === 2 || v === 3 || v === 4
        ? { ok: true, value: v }
        : { ok: false, reason: 'statusPanel.columns 须为 1/2/3/4' },
    showIcons: (v) =>
      typeof v === 'boolean' ? { ok: true, value: v } : { ok: false, reason: 'statusPanel.showIcons 须为布尔值' },
    showNumbers: (v) =>
      typeof v === 'boolean' ? { ok: true, value: v } : { ok: false, reason: 'statusPanel.showNumbers 须为布尔值' },
    bgOverride: (v) =>
      isValidCssColor(v, true) ? { ok: true, value: v.trim() } : { ok: false, reason: 'statusPanel.bgOverride 须为合法 CSS 颜色' },
    borderColor: (v) =>
      isValidCssColor(v, true) ? { ok: true, value: v.trim() } : { ok: false, reason: 'statusPanel.borderColor 须为合法 CSS 颜色' },
  },
  'slots.gameplayModule': {
    title: (v) =>
      isNonEmptyString(v, 50) ? { ok: true, value: v.trim() } : { ok: false, reason: 'gameplayModule.title 须为 1..50 字字符串' },
    subtitle: (v) =>
      isNonEmptyString(v, 80) ? { ok: true, value: v.trim() } : { ok: false, reason: 'gameplayModule.subtitle 须为 1..80 字字符串' },
    visible: (v) =>
      typeof v === 'boolean' ? { ok: true, value: v } : { ok: false, reason: 'gameplayModule.visible 须为布尔值' },
    accentColor: (v) =>
      isValidCssColor(v, true) ? { ok: true, value: v.trim() } : { ok: false, reason: 'gameplayModule.accentColor 须为合法 CSS 颜色' },
    bgOverride: (v) =>
      isValidCssColor(v, true) ? { ok: true, value: v.trim() } : { ok: false, reason: 'gameplayModule.bgOverride 须为合法 CSS 颜色' },
  },
  'slots.sideWidgets': {
    activeTab: (v) =>
      typeof v === 'string' && SIDE_TABS.has(v)
        ? { ok: true, value: v }
        : { ok: false, reason: 'sideWidgets.activeTab 须为 inventory/npcs/quests' },
    accentColor: (v) =>
      isValidCssColor(v, true) ? { ok: true, value: v.trim() } : { ok: false, reason: 'sideWidgets.accentColor 须为合法 CSS 颜色' },
    bgOverride: (v) =>
      isValidCssColor(v, true) ? { ok: true, value: v.trim() } : { ok: false, reason: 'sideWidgets.bgOverride 须为合法 CSS 颜色' },
  },
  'slots.dialogueStage': {
    style: (v) =>
      typeof v === 'string' && DIALOGUE_STYLES.has(v as DialogueStyle)
        ? { ok: true, value: v }
        : { ok: false, reason: `dialogueStage.style 必须在 ${[...DIALOGUE_STYLES].join('/')} 中` },
    fontSize: (v) =>
      isNumberInRange(v, 11, 24) ? { ok: true, value: v } : { ok: false, reason: 'dialogueStage.fontSize 须在 11..24 之间' },
    lineHeight: (v) =>
      isNumberInRange(v, 1.3, 2.4) ? { ok: true, value: v } : { ok: false, reason: 'dialogueStage.lineHeight 须在 1.3..2.4 之间' },
    bubbleRadius: (v) =>
      isNumberInRange(v, 0, 32) ? { ok: true, value: Math.round(v) } : { ok: false, reason: 'dialogueStage.bubbleRadius 须在 0..32 之间' },
    showTimestamps: (v) =>
      typeof v === 'boolean' ? { ok: true, value: v } : { ok: false, reason: 'dialogueStage.showTimestamps 须为布尔值' },
    showEmotionBadge: (v) =>
      typeof v === 'boolean' ? { ok: true, value: v } : { ok: false, reason: 'dialogueStage.showEmotionBadge 须为布尔值' },
    showSpeakerAvatar: (v) =>
      typeof v === 'boolean' ? { ok: true, value: v } : { ok: false, reason: 'dialogueStage.showSpeakerAvatar 须为布尔值' },
    npcBgOverride: (v) =>
      isValidCssColor(v, true) ? { ok: true, value: v.trim() } : { ok: false, reason: 'dialogueStage.npcBgOverride 须为合法 CSS 颜色' },
    playerBgOverride: (v) =>
      isValidCssColor(v, true) ? { ok: true, value: v.trim() } : { ok: false, reason: 'dialogueStage.playerBgOverride 须为合法 CSS 颜色' },
    narratorAccent: (v) =>
      isValidCssColor(v, true) ? { ok: true, value: v.trim() } : { ok: false, reason: 'dialogueStage.narratorAccent 须为合法 CSS 颜色' },
  },
  'slots.actionBar': {
    placeholder: (v) =>
      isNonEmptyString(v, 80) ? { ok: true, value: v.trim() } : { ok: false, reason: 'actionBar.placeholder 须为 1..80 字字符串' },
    sendLabel: (v) =>
      isNonEmptyString(v, 16) ? { ok: true, value: v.trim() } : { ok: false, reason: 'actionBar.sendLabel 须为 1..16 字字符串' },
    sendBgOverride: (v) =>
      isValidCssColor(v, true) ? { ok: true, value: v.trim() } : { ok: false, reason: 'actionBar.sendBgOverride 须为合法 CSS 颜色' },
    choiceLayout: (v) =>
      typeof v === 'string' && CHOICE_LAYOUTS.has(v)
        ? { ok: true, value: v }
        : { ok: false, reason: 'actionBar.choiceLayout 须为 grid/stack/pills' },
    choiceAccent: (v) =>
      isValidCssColor(v, true) ? { ok: true, value: v.trim() } : { ok: false, reason: 'actionBar.choiceAccent 须为合法 CSS 颜色' },
  },
};

/**
 * Strictly validates LLM-returned patch operations against per-slot field whitelists,
 * value types, enums, and numeric ranges. Invalid ops are dropped and reported in `warnings`.
 */
export function validateLlmPatchOps(rawOps: unknown): ValidationOutcome<ValidatedPatchOp[]> {
  const warnings: string[] = [];
  const valid: ValidatedPatchOp[] = [];

  if (!Array.isArray(rawOps)) {
    warnings.push('LLM 返回的 ops 不是数组，已丢弃');
    return { value: [], warnings };
  }

  for (let i = 0; i < rawOps.length; i++) {
    const item = rawOps[i] as Record<string, unknown> | null;
    if (!item || typeof item !== 'object') {
      warnings.push(`ops[${i}] 格式非法，已丢弃`);
      continue;
    }
    const slot = item.slot as Exclude<SlotKey, 'theme'>;
    const field = item.field;
    if (typeof slot !== 'string' || !(slot in SLOT_FIELD_SCHEMA)) {
      warnings.push(`ops[${i}] 槽位「${String(slot)}」不在白名单内，已丢弃`);
      continue;
    }
    if (typeof field !== 'string' || !(field in SLOT_FIELD_SCHEMA[slot])) {
      warnings.push(`ops[${i}] 字段「${slot}.${String(field)}」不在白名单内，已丢弃`);
      continue;
    }
    const check = SLOT_FIELD_SCHEMA[slot][field](item.value);
    if (!check.ok) {
      warnings.push(`ops[${i}] 校验失败（${check.reason}），已丢弃`);
      continue;
    }
    valid.push({
      slot,
      field,
      value: check.value,
      summary: typeof item.summary === 'string' && item.summary.trim() ? item.summary.trim().slice(0, 80) : undefined,
    });
  }

  return { value: valid, warnings };
}

/**
 * Strictly validates LLM-returned Stage-1 Design payload (stats, themes, gameplayModule, slotTitles).
 * Every invalid field/item is dropped with an explicit warning message for the user.
 */
export function validateLlmDesignPayload(
  raw: unknown,
  fallbackTheme: ThemeDirection,
): ValidationOutcome<{
  genreLabel?: string;
  worldviewSummary?: string;
  gameplayLoop?: string;
  location?: string;
  timeText?: string;
  weatherText?: string;
  chapterText?: string;
  statusTags?: string[];
  stats?: StatItem[];
  quickChoices?: string[];
  slotTitles?: {
    statusTitle?: string;
    inventoryTitle?: string;
    npcsTitle?: string;
    questsTitle?: string;
    inputPlaceholder?: string;
    sendLabel?: string;
  };
  gameplayModule?: GameplayModuleData;
  themes?: ThemeDirection[];
}> {
  const warnings: string[] = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { value: {}, warnings: ['LLM 设计响应不是有效 JSON 对象，已回退本地解析'] };
  }
  const obj = raw as Record<string, unknown>;
  const out: {
    genreLabel?: string;
    worldviewSummary?: string;
    gameplayLoop?: string;
    location?: string;
    timeText?: string;
    weatherText?: string;
    chapterText?: string;
    statusTags?: string[];
    stats?: StatItem[];
    quickChoices?: string[];
    slotTitles?: {
      statusTitle?: string;
      inventoryTitle?: string;
      npcsTitle?: string;
      questsTitle?: string;
      inputPlaceholder?: string;
      sendLabel?: string;
    };
    gameplayModule?: GameplayModuleData;
    themes?: ThemeDirection[];
  } = {};

  const checkStr = (key: string, maxLen: number): string | undefined => {
    if (obj[key] === undefined) return undefined;
    if (isNonEmptyString(obj[key], maxLen)) return (obj[key] as string).trim();
    warnings.push(`字段 ${key} 类型或长度越界（上限 ${maxLen} 字），已丢弃`);
    return undefined;
  };

  out.genreLabel = checkStr('genreLabel', 40);
  out.worldviewSummary = checkStr('worldviewSummary', 280);
  out.gameplayLoop = checkStr('gameplayLoop', 240);
  out.location = checkStr('location', 60);
  out.timeText = checkStr('timeText', 40);
  out.weatherText = checkStr('weatherText', 40);
  out.chapterText = checkStr('chapterText', 40);

  if (obj.statusTags !== undefined) {
    if (Array.isArray(obj.statusTags)) {
      const validTags = obj.statusTags
        .filter((t) => isNonEmptyString(t, 24))
        .map((t) => (t as string).trim())
        .slice(0, 5);
      if (validTags.length < obj.statusTags.length) {
        warnings.push('部分 statusTags 格式不合格，已丢弃');
      }
      if (validTags.length > 0) out.statusTags = validTags;
    } else {
      warnings.push('statusTags 不是数组，已丢弃');
    }
  }

  if (obj.quickChoices !== undefined) {
    if (Array.isArray(obj.quickChoices)) {
      const validChoices = obj.quickChoices
        .filter((c) => isNonEmptyString(c, 80))
        .map((c) => (c as string).trim())
        .slice(0, 4);
      if (validChoices.length > 0) out.quickChoices = validChoices;
      else warnings.push('quickChoices 无有效选项，已丢弃');
    } else {
      warnings.push('quickChoices 不是数组，已丢弃');
    }
  }

  // Validate stats array
  if (obj.stats !== undefined) {
    if (Array.isArray(obj.stats)) {
      const validStats: StatItem[] = [];
      obj.stats.slice(0, 6).forEach((s, idx) => {
        if (!s || typeof s !== 'object') {
          warnings.push(`stats[${idx}] 不是对象，已丢弃`);
          return;
        }
        const st = s as Record<string, unknown>;
        if (!isNonEmptyString(st.label, 24)) {
          warnings.push(`stats[${idx}].label 无效，已丢弃`);
          return;
        }
        if (!isNumberInRange(st.value, -1_000_000, 100_000_000) || !isNumberInRange(st.max, 1, 100_000_000)) {
          warnings.push(`stats[${idx}]「${st.label}」数值或上限越界，已丢弃`);
          return;
        }
        const color = isValidCssColor(st.color) ? (st.color as string).trim() : fallbackTheme.palette.accent;
        if (st.color !== undefined && !isValidCssColor(st.color)) {
          warnings.push(`stats[${idx}].color 非法，已回退主题强调色`);
        }
        validStats.push({
          id: isNonEmptyString(st.id, 30) ? (st.id as string).trim() : `llm_stat_${idx}`,
          label: (st.label as string).trim(),
          value: st.value,
          max: st.max,
          unit: typeof st.unit === 'string' ? st.unit.trim().slice(0, 8) : '',
          color,
          icon: typeof st.icon === 'string' ? st.icon.trim().slice(0, 16) : 'sparkles',
          kind: 'bar',
          visible: true,
        });
      });
      if (validStats.length > 0) out.stats = validStats;
    } else {
      warnings.push('stats 不是数组，已丢弃');
    }
  }

  // Validate gameplayModule
  if (obj.gameplayModule !== undefined) {
    if (obj.gameplayModule && typeof obj.gameplayModule === 'object' && !Array.isArray(obj.gameplayModule)) {
      const gm = obj.gameplayModule as Record<string, unknown>;
      if (!GAMEPLAY_KINDS.has(gm.kind as GameplayModuleKind)) {
        warnings.push(`gameplayModule.kind「${String(gm.kind)}」不在白名单内，已丢弃`);
      } else if (!isNonEmptyString(gm.title, 48)) {
        warnings.push('gameplayModule.title 无效，已丢弃');
      } else {
        const cleanMod: GameplayModuleData = {
          kind: gm.kind as GameplayModuleKind,
          title: (gm.title as string).trim(),
          subtitle: isNonEmptyString(gm.subtitle, 80) ? (gm.subtitle as string).trim() : '由大模型按作品设定生成',
          visible: true,
          accentColor: isValidCssColor(gm.accentColor, true) ? (gm.accentColor as string).trim() : '',
          bgOverride: isValidCssColor(gm.bgOverride, true) ? (gm.bgOverride as string).trim() : '',
        };
        if (gm.kind === 'scoreboard-roster' && gm.scoreboard && typeof gm.scoreboard === 'object') {
          const sb = gm.scoreboard as Record<string, unknown>;
          if (isNonEmptyString(sb.homeName, 30) && isNonEmptyString(sb.awayName, 30) && isNumberInRange(sb.homeScore, 0, 9999) && isNumberInRange(sb.awayScore, 0, 9999)) {
            const roster = Array.isArray(sb.roster)
              ? sb.roster
                  .filter((r) => r && typeof r === 'object' && isNonEmptyString((r as Record<string, unknown>).name, 24))
                  .slice(0, 6)
                  .map((r) => {
                    const rr = r as Record<string, unknown>;
                    return {
                      name: String(rr.name).trim(),
                      pos: isNonEmptyString(rr.pos, 16) ? String(rr.pos).trim() : '主力',
                      stamina: isNumberInRange(rr.stamina, 0, 100) ? rr.stamina : 80,
                      form: isNonEmptyString(rr.form, 16) ? String(rr.form).trim() : '良好',
                    };
                  })
              : [];
            cleanMod.scoreboard = {
              homeName: (sb.homeName as string).trim(),
              homeScore: sb.homeScore,
              awayName: (sb.awayName as string).trim(),
              awayScore: sb.awayScore,
              periodLabel: isNonEmptyString(sb.periodLabel, 30) ? (sb.periodLabel as string).trim() : '进行中',
              roster,
            };
          } else {
            warnings.push('gameplayModule.scoreboard 缺少合法队名或比分范围，已丢弃该子字段');
          }
        } else if (gm.kind === 'hierarchy-ladder' && gm.ladder && typeof gm.ladder === 'object') {
          const ld = gm.ladder as Record<string, unknown>;
          const ranks = Array.isArray(ld.ranks)
            ? ld.ranks.filter((r) => isNonEmptyString(r, 16)).map((r) => String(r).trim()).slice(0, 8)
            : [];
          if (ranks.length >= 2) {
            const curIdx = isNumberInRange(ld.currentRankIndex, 0, ranks.length - 1) ? Math.floor(ld.currentRankIndex) : 0;
            const factions = Array.isArray(ld.factions)
              ? ld.factions
                  .filter((f) => f && typeof f === 'object' && isNonEmptyString((f as Record<string, unknown>).name, 28))
                  .slice(0, 4)
                  .map((f) => {
                    const ff = f as Record<string, unknown>;
                    return {
                      name: String(ff.name).trim(),
                      power: isNumberInRange(ff.power, 0, 100) ? ff.power : 50,
                      stance: isNonEmptyString(ff.stance, 16) ? String(ff.stance).trim() : '观望',
                    };
                  })
              : [];
            cleanMod.ladder = { currentRankIndex: curIdx, ranks, factions };
          } else {
            warnings.push('gameplayModule.ladder.ranks 少于 2 级，已丢弃');
          }
        } else if (gm.kind === 'ledger-menu' && gm.ledger && typeof gm.ledger === 'object') {
          const lg = gm.ledger as Record<string, unknown>;
          if (isNumberInRange(lg.revenue, 0, 100_000_000) && isNumberInRange(lg.expense, 0, 100_000_000)) {
            const menu = Array.isArray(lg.menu)
              ? lg.menu
                  .filter((m) => m && typeof m === 'object' && isNonEmptyString((m as Record<string, unknown>).name, 28))
                  .slice(0, 6)
                  .map((m) => {
                    const mm = m as Record<string, unknown>;
                    return {
                      name: String(mm.name).trim(),
                      price: isNonEmptyString(mm.price, 16) ? String(mm.price).trim() : '待定',
                      stock: isNumberInRange(mm.stock, 0, 99999) ? mm.stock : 10,
                      tag: isNonEmptyString(mm.tag, 16) ? String(mm.tag).trim() : '供应中',
                    };
                  })
              : [];
            cleanMod.ledger = {
              cashFlowLabel: isNonEmptyString(lg.cashFlowLabel, 20) ? (lg.cashFlowLabel as string).trim() : '净利',
              revenue: lg.revenue,
              expense: lg.expense,
              rating: isNumberInRange(lg.rating, 0, 5) ? lg.rating : 4.5,
              menu,
            };
          } else {
            warnings.push('gameplayModule.ledger 营收/支出越界，已丢弃');
          }
        } else if (Array.isArray(gm.cards)) {
          cleanMod.cards = gm.cards
            .filter((c) => c && typeof c === 'object' && isNonEmptyString((c as Record<string, unknown>).label, 28) && isNonEmptyString((c as Record<string, unknown>).value, 60))
            .slice(0, 6)
            .map((c) => {
              const cc = c as Record<string, unknown>;
              return {
                label: String(cc.label).trim(),
                value: String(cc.value).trim(),
                badge: isNonEmptyString(cc.badge, 18) ? String(cc.badge).trim() : undefined,
                progress: isNumberInRange(cc.progress, 0, 100) ? cc.progress : undefined,
              };
            });
        }
        out.gameplayModule = cleanMod;
      }
    } else {
      warnings.push('gameplayModule 格式非法，已丢弃');
    }
  }

  // Validate themes array
  if (obj.themes !== undefined) {
    if (Array.isArray(obj.themes)) {
      const validThemes: ThemeDirection[] = [];
      obj.themes.slice(0, 3).forEach((t, idx) => {
        if (!t || typeof t !== 'object') {
          warnings.push(`themes[${idx}] 格式非法，已丢弃`);
          return;
        }
        const th = t as Record<string, unknown>;
        if (!isNonEmptyString(th.name, 40)) {
          warnings.push(`themes[${idx}].name 无效，已丢弃`);
          return;
        }
        const pal = th.palette as Record<string, unknown> | undefined;
        if (!pal || typeof pal !== 'object' || !isValidCssColor(pal.bg) || !isValidCssColor(pal.text) || !isValidCssColor(pal.accent)) {
          warnings.push(`themes[${idx}]「${th.name}」核心色板(bg/text/accent)非法，已丢弃`);
          return;
        }

        const mergedPalette = { ...fallbackTheme.palette };
        (Object.keys(mergedPalette) as (keyof ThemeDirection['palette'])[]).forEach((pk) => {
          if (pal[pk] !== undefined) {
            if (isValidCssColor(pal[pk])) {
              mergedPalette[pk] = (pal[pk] as string).trim();
            } else {
              warnings.push(`themes[${idx}].palette.${pk} 不是合法 CSS 颜色，已丢弃该色值`);
            }
          }
        });

        const texture = SURFACE_TEXTURES.has(th.texture as SurfaceTexture)
          ? (th.texture as SurfaceTexture)
          : (warnings.push(`themes[${idx}].texture 不在白名单，已回退默认纹理`), fallbackTheme.texture);
        const ornament = ORNAMENT_STYLES.has(th.ornament as OrnamentStyle)
          ? (th.ornament as OrnamentStyle)
          : (warnings.push(`themes[${idx}].ornament 不在白名单，已回退默认纹样`), fallbackTheme.ornament);
        const sceneArt = SCENE_ARTS.has(th.sceneArt as SceneArtKind)
          ? (th.sceneArt as SceneArtKind)
          : (warnings.push(`themes[${idx}].sceneArt 不在白名单，已回退默认场景画`), fallbackTheme.sceneArt);
        const dialogueStyle = DIALOGUE_STYLES.has(th.dialogueStyle as DialogueStyle)
          ? (th.dialogueStyle as DialogueStyle)
          : (warnings.push(`themes[${idx}].dialogueStyle 不在白名单，已回退`), fallbackTheme.dialogueStyle);
        const statStyle = STAT_STYLES.has(th.statStyle as StatVisualStyle)
          ? (th.statStyle as StatVisualStyle)
          : (warnings.push(`themes[${idx}].statStyle 不在白名单，已回退`), fallbackTheme.statStyle);

        let radius = fallbackTheme.radius;
        if (th.radius !== undefined) {
          if (isNumberInRange(th.radius, 0, 28)) radius = Math.round(th.radius);
          else warnings.push(`themes[${idx}].radius 越界（须 0..28），已丢弃`);
        }

        let glowStrength = fallbackTheme.glowStrength;
        if (th.glowStrength !== undefined) {
          if (isNumberInRange(th.glowStrength, 0, 1)) glowStrength = th.glowStrength;
          else warnings.push(`themes[${idx}].glowStrength 越界（须 0..1），已丢弃`);
        }

        validThemes.push({
          id: isNonEmptyString(th.id, 40) ? (th.id as string).trim() : `llm-theme-${idx}`,
          name: (th.name as string).trim(),
          subtitle: isNonEmptyString(th.subtitle, 60) ? (th.subtitle as string).trim() : 'LLM 定制主题',
          tagline: isNonEmptyString(th.tagline, 100) ? (th.tagline as string).trim() : '由大模型根据作品内容实时生成',
          genreFit: fallbackTheme.genreFit,
          texture,
          ornament,
          sceneArt,
          dialogueStyle,
          statStyle,
          fontDisplay: fallbackTheme.fontDisplay,
          fontBody: fallbackTheme.fontBody,
          fontMono: fallbackTheme.fontMono,
          isProcedural: true,
          palette: mergedPalette,
          radius,
          glowStrength,
        });
      });
      if (validThemes.length > 0) out.themes = validThemes;
    } else {
      warnings.push('themes 不是数组，已丢弃');
    }
  }

  return { value: out, warnings };
}

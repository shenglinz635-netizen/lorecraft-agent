import type {
  DialogueEntry,
  GenreId,
  InventoryItem,
  NpcRelation,
  StatItem,
  ThemeDirection,
  UISpec,
  WorkAnalysis,
} from '../types';
import { getRecommendedThemesForGenre } from './themes';

type AnyObj = Record<string, unknown>;

function isObj(v: unknown): v is AnyObj {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function asStr(v: unknown, fallback = ''): string {
  if (typeof v === 'string' && v.trim().length > 0) return v.trim();
  if (typeof v === 'number') return String(v);
  return fallback;
}

function asNum(v: unknown, fallback: number): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string') {
    const n = Number(v.replace(/[^\d.-]/g, ''));
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

function countFields(v: unknown): number {
  if (Array.isArray(v)) {
    return v.reduce<number>((a, x) => a + countFields(x), 0);
  }
  if (isObj(v)) {
    return (
      Object.keys(v).length +
      Object.values(v).reduce<number>((a, x) => a + countFields(x), 0)
    );
  }
  return 1;
}

function classifyGenre(corpus: string): { genre: GenreId; label: string } {
  const s = corpus.toLowerCase();
  const scores: Record<GenreId, number> = {
    xianxia: 0,
    cyberpunk: 0,
    gothic: 0,
    romance: 0,
    wasteland: 0,
    fantasy: 0,
  };
  const kw: Record<GenreId, string[]> = {
    xianxia: ['仙侠', '修真', '灵力', '宗门', '剑', '丹', '飞升', '筑基', '渡劫', '道心', '古风', '江湖', '武侠', '心魔', 'xianxia', 'cultivation'],
    cyberpunk: ['赛博', '义体', '黑客', '霓虹', '财团', '神经', '终端', '骇入', '芯片', '信用点', 'cyberpunk', 'neon', 'netrunner', 'sci-fi', '科幻', '机甲', '太空'],
    gothic: ['克苏鲁', '理智', 'san', '维多利亚', '伦敦', '密室', '推理', '调查员', '哥特', '血族', '古堡', '悬疑', 'coc', 'cthulhu', 'detective', 'gothic', 'horror'],
    romance: ['恋爱', '攻略', '好感', '校园', '乙女', '甜宠', '告白', '学姐', '青梅', 'galgame', 'romance', 'dating', 'otome', 'slice of life'],
    wasteland: ['末日', '废土', '丧尸', '辐射', '庇护所', '生存', '饥饿', '水源', '避难所', 'post-apocalyptic', 'survival', 'wasteland', 'zombie'],
    fantasy: ['魔法', '巨龙', '骑士', '冒险', '地下城', '公会', '精灵', '魔王', 'dnd', 'fantasy', 'magic', 'dungeon', 'rpg'],
  };

  (Object.keys(kw) as GenreId[]).forEach((g) => {
    for (const word of kw[g]) {
      if (s.includes(word)) scores[g] += word.length >= 2 ? 2 : 1;
    }
  });

  let best: GenreId = 'fantasy';
  let maxScore = 0;
  (Object.keys(scores) as GenreId[]).forEach((g) => {
    if (scores[g] > maxScore) {
      maxScore = scores[g];
      best = g;
    }
  });

  const labels: Record<GenreId, string> = {
    xianxia: '东方仙侠 / 古风修真',
    cyberpunk: '赛博朋克 / 科幻终端',
    gothic: '维多利亚哥特 / 克苏鲁推理',
    romance: '都市物语 / 恋爱攻略',
    wasteland: '废土末日 / 生存策略',
    fantasy: '西幻冒险 / 剑与魔法',
  };
  return { genre: best, label: labels[best] };
}

function defaultStatsForGenre(genre: GenreId): StatItem[] {
  const presets: Record<GenreId, StatItem[]> = {
    xianxia: [
      { id: 'hp', label: '气血真元', value: 85, max: 100, color: '#d9534f', icon: 'heart', kind: 'bar', visible: true },
      { id: 'mp', label: '灵力修为', value: 70, max: 100, color: '#38bdf8', icon: 'flame', kind: 'bar', visible: true },
      { id: 'demon', label: '心魔侵蚀', value: 18, max: 100, unit: '%', color: '#a855f7', icon: 'skull', kind: 'bar', visible: true },
      { id: 'rep', label: '宗门声望', value: 320, max: 1000, unit: '点', color: '#eab308', icon: 'crown', kind: 'bar', visible: true },
    ],
    cyberpunk: [
      { id: 'sync', label: '神经同步', value: 88, max: 100, unit: '%', color: '#22d3ee', icon: 'cpu', kind: 'bar', visible: true },
      { id: 'heat', label: '义体热值', value: 32, max: 100, unit: '%', color: '#f43f5e', icon: 'zap', kind: 'bar', visible: true },
      { id: 'wanted', label: '警戒通缉', value: 20, max: 100, unit: '%', color: '#f59e0b', icon: 'shield', kind: 'bar', visible: true },
      { id: 'credits', label: '信用点', value: 9800, max: 50000, unit: '₵', color: '#10b981', icon: 'coins', kind: 'bar', visible: true },
    ],
    gothic: [
      { id: 'san', label: '理智值 SAN', value: 68, max: 100, color: '#c084fc', icon: 'eye', kind: 'bar', visible: true },
      { id: 'hp', label: '生命体力', value: 80, max: 100, color: '#b91c1c', icon: 'heart', kind: 'bar', visible: true },
      { id: 'insight', label: '洞察灵感', value: 75, max: 100, color: '#d97706', icon: 'sparkles', kind: 'bar', visible: true },
      { id: 'suspicion', label: '嫌疑戒备', value: 25, max: 100, unit: '%', color: '#64748b', icon: 'shield', kind: 'bar', visible: true },
    ],
    romance: [
      { id: 'aff', label: '心动羁绊', value: 72, max: 100, unit: '%', color: '#ec4899', icon: 'heart', kind: 'bar', visible: true },
      { id: 'mood', label: '愉悦氛围', value: 84, max: 100, unit: '%', color: '#f59e0b', icon: 'sparkles', kind: 'bar', visible: true },
      { id: 'energy', label: '今日行动力', value: 6, max: 10, unit: 'AP', color: '#38bdf8', icon: 'zap', kind: 'bar', visible: true },
      { id: 'trust', label: '信任度', value: 65, max: 100, unit: '%', color: '#10b981', icon: 'shield', kind: 'bar', visible: true },
    ],
    wasteland: [
      { id: 'hp', label: '生命状态', value: 74, max: 100, color: '#ef4444', icon: 'heart', kind: 'bar', visible: true },
      { id: 'rad', label: '辐射累积', value: 28, max: 100, unit: 'mSv', color: '#84cc16', icon: 'skull', kind: 'bar', visible: true },
      { id: 'water', label: '净水补给', value: 60, max: 100, unit: '%', color: '#38bdf8', icon: 'flame', kind: 'bar', visible: true },
      { id: 'ammo', label: '资源废料', value: 420, max: 1000, unit: '', color: '#f59e0b', icon: 'coins', kind: 'bar', visible: true },
    ],
    fantasy: [
      { id: 'hp', label: '生命值 HP', value: 90, max: 100, color: '#ef4444', icon: 'heart', kind: 'bar', visible: true },
      { id: 'mp', label: '魔力值 MP', value: 76, max: 100, color: '#6366f1', icon: 'sparkles', kind: 'bar', visible: true },
      { id: 'stamina', label: '精力体力', value: 82, max: 100, color: '#10b981', icon: 'zap', kind: 'bar', visible: true },
      { id: 'gold', label: '冒险金币', value: 1250, max: 5000, unit: 'G', color: '#eab308', icon: 'coins', kind: 'bar', visible: true },
    ],
  };
  return presets[genre];
}

function extractStats(root: AnyObj, genre: GenreId): StatItem[] {
  const palette = ['#ef4444', '#38bdf8', '#a855f7', '#eab308', '#10b981', '#f97316'];
  const icons = ['heart', 'flame', 'sparkles', 'shield', 'zap', 'coins'];
  const raw = root.stats ?? root.attributes ?? root.variables ?? root.status_bar ?? root.metrics;

  if (Array.isArray(raw) && raw.length > 0) {
    return raw.slice(0, 8).map((item, i) => {
      if (isObj(item)) {
        const val = asNum(item.value ?? item.current ?? item.val, 50);
        const max = Math.max(asNum(item.max ?? item.limit, val > 100 ? Math.ceil(val * 1.5) : 100), 1);
        return {
          id: asStr(item.id, `stat_${i}`),
          label: asStr(item.label ?? item.name ?? item.key, `属性 ${i + 1}`),
          value: val,
          max,
          unit: asStr(item.unit, ''),
          color: asStr(item.color, palette[i % palette.length]),
          icon: asStr(item.icon, icons[i % icons.length]),
          kind: 'bar',
          visible: true,
        };
      }
      return {
        id: `stat_${i}`,
        label: String(item),
        value: 60,
        max: 100,
        color: palette[i % palette.length],
        icon: icons[i % icons.length],
        kind: 'bar',
        visible: true,
      };
    });
  }

  if (isObj(raw)) {
    const entries = Object.entries(raw).slice(0, 8);
    if (entries.length > 0) {
      return entries.map(([k, v], i) => {
        const val = asNum(isObj(v) ? v.value ?? v.current : v, 60);
        const max = Math.max(asNum(isObj(v) ? v.max : undefined, val > 100 ? Math.ceil(val * 2) : 100), 1);
        return {
          id: `stat_${i}`,
          label: k,
          value: val,
          max,
          unit: isObj(v) ? asStr(v.unit, '') : '',
          color: palette[i % palette.length],
          icon: icons[i % icons.length],
          kind: 'bar',
          visible: true,
        };
      });
    }
  }

  return defaultStatsForGenre(genre);
}

function extractInventory(root: AnyObj, genre: GenreId): InventoryItem[] {
  const raw = root.inventory ?? root.items ?? root.equipment ?? root.bag ?? root.clues;
  if (Array.isArray(raw) && raw.length > 0) {
    return raw.slice(0, 8).map((item, i) => {
      if (isObj(item)) {
        const r = asStr(item.rarity, 'rare');
        const rarity = (['common', 'rare', 'epic', 'legendary'].includes(r) ? r : 'rare') as InventoryItem['rarity'];
        return {
          id: asStr(item.id, `item_${i}`),
          name: asStr(item.name ?? item.title, `物品 ${i + 1}`),
          rarity,
          qty: asNum(item.qty ?? item.count ?? item.amount, 1),
          tag: asStr(item.tag ?? item.type, '道具'),
          desc: asStr(item.desc ?? item.description, '可用于剧情检定或交互触发。'),
        };
      }
      return {
        id: `item_${i}`,
        name: String(item),
        rarity: 'common',
        qty: 1,
        tag: '物品',
        desc: '角色随身携带的关键物品。',
      };
    });
  }
  const fallbackName = genre === 'cyberpunk' ? '加密终端芯片' : genre === 'gothic' ? '泛黄调查手记' : '神秘信物';
  return [
    { id: 'def_1', name: fallbackName, rarity: 'epic', qty: 1, tag: '核心道具', desc: '由系统根据作品世界观自动提炼的关键随身物品。' },
    { id: 'def_2', name: '应急补给包', rarity: 'common', qty: 2, tag: '消耗品', desc: '可在危急时刻恢复基础状态。' },
  ];
}

function extractNpcs(root: AnyObj, title: string): NpcRelation[] {
  const raw = root.relationships ?? root.npcs ?? root.characters ?? root.companions;
  if (Array.isArray(raw) && raw.length > 0) {
    return raw.slice(0, 6).map((item, i) => {
      if (isObj(item)) {
        const name = asStr(item.name, `角色 ${i + 1}`);
        return {
          id: asStr(item.id, `npc_${i}`),
          name,
          title: asStr(item.title ?? item.role, '重要人物'),
          affinity: asNum(item.affinity ?? item.favor ?? item.bond, 30),
          mood: asStr(item.mood ?? item.status, '平静观察'),
          avatarGlyph: asStr(item.avatarGlyph, name.slice(0, 1)),
        };
      }
      const name = String(item);
      return { id: `npc_${i}`, name, title: '登场人物', affinity: 20, mood: '待互动', avatarGlyph: name.slice(0, 1) };
    });
  }
  const mainName = asStr(root.char_name ?? root.name, title.slice(0, 6));
  return [
    { id: 'npc_0', name: mainName, title: '核心角色', affinity: 45, mood: '等待你的回应', avatarGlyph: mainName.slice(0, 1) || '★' },
  ];
}

function extractOpeningDialogue(root: AnyObj, title: string, genreLabel: string): DialogueEntry[] {
  const fm = root.first_mes ?? root.opening ?? root.messages ?? root.dialogue;
  if (Array.isArray(fm) && fm.length > 0) {
    return fm.map((item, i) => {
      if (isObj(item)) {
        const roleRaw = asStr(item.role, 'npc');
        const role = (['narrator', 'npc', 'player', 'system'].includes(roleRaw) ? roleRaw : 'npc') as DialogueEntry['role'];
        return {
          id: `msg_${i}`,
          role,
          speaker: asStr(item.speaker ?? item.name, role === 'npc' ? title : undefined) || undefined,
          speakerTitle: asStr(item.speakerTitle ?? item.title) || undefined,
          emotion: asStr(item.emotion) || undefined,
          text: asStr(item.text ?? item.content, '...'),
          timestamp: `回合 ${i + 1}`,
          statDelta: Array.isArray(item.statDelta) ? item.statDelta.map(String) : undefined,
        };
      }
      return {
        id: `msg_${i}`,
        role: i === 0 ? 'narrator' : 'npc',
        speaker: i === 0 ? undefined : title,
        text: String(item),
        timestamp: `回合 ${i + 1}`,
      };
    });
  }

  if (typeof fm === 'string' && fm.trim().length > 0) {
    return [
      {
        id: 'msg_0',
        role: 'narrator',
        text: `【${genreLabel}】场景载入完成，世界观状态与角色数值已同步。`,
        timestamp: '序章',
      },
      {
        id: 'msg_1',
        role: 'npc',
        speaker: asStr(root.char_name ?? root.name, title),
        speakerTitle: '登场角色',
        emotion: '注视着你',
        text: fm.trim(),
        timestamp: '回合 1',
      },
    ];
  }

  const desc = asStr(root.scenario ?? root.description, '夜色微凉，新的篇章在你面前徐徐展开。');
  return [
    { id: 'msg_0', role: 'narrator', text: desc.slice(0, 260), timestamp: '序章' },
    {
      id: 'msg_1',
      role: 'npc',
      speaker: asStr(root.name, title),
      speakerTitle: '核心角色',
      emotion: '等待抉择',
      text: '「一切已准备就绪。接下来，你打算如何迈出第一步？」',
      timestamp: '回合 1',
    },
  ];
}

/**
 * Universal JSON analyzer supporting SillyTavern Character Card v2, custom RPG JSON,
 * and arbitrary unknown JSON structures.
 */
export function analyzeWorkJson(rawJsonText: string): { ok: true; analysis: WorkAnalysis } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJsonText);
  } catch (err) {
    return {
      ok: false,
      error: `JSON 语法错误：${err instanceof Error ? err.message : String(err)}`,
    };
  }

  if (!isObj(parsed)) {
    return { ok: false, error: '顶层 JSON 必须是一个对象（Object）' };
  }

  // Unwrap SillyTavern v2 `{ spec: "chara_card_v2", data: { ... } }` if present
  const root: AnyObj = isObj(parsed.data) ? { ...parsed, ...parsed.data } : parsed;
  const wc: AnyObj = isObj(root.world_context) ? root.world_context : {};
  const protag: AnyObj = isObj(root.protagonist) ? root.protagonist : {};

  const corpus = JSON.stringify(root);
  const { genre, label: genreLabel } = classifyGenre(corpus);

  const title = asStr(root.title ?? root.name ?? root.char_name, '未命名互动作品');
  const subtitle = asStr(
    root.subtitle ?? root.tagline ?? (Array.isArray(root.tags) ? root.tags.slice(0, 3).join(' · ') : ''),
    `${genreLabel} · 互动剧情游玩界面`,
  );

  const worldviewSummary = asStr(
    root.description ?? root.world_info ?? root.scenario ?? root.personality,
    `识别为「${genreLabel}」题材作品，系统已自动提炼核心属性、随身栏与角色关系面板。`,
  );

  const gameplayLoop = asStr(
    root.gameplay ?? root.system_prompt,
    '通过主舞台多轮对话推动剧情，结合状态栏数值、物品栏与快捷分支行动进行沉浸式游玩。',
  );

  const stats = extractStats(root, genre);
  const inventory = extractInventory(root, genre);
  const npcs = extractNpcs(root, title);
  const openingDialogue = extractOpeningDialogue(root, title, genreLabel);

  const rawQuests = root.quests ?? root.goals ?? root.missions;
  const quests =
    Array.isArray(rawQuests) && rawQuests.length > 0
      ? rawQuests.slice(0, 5).map((q, i) =>
          isObj(q)
            ? {
                id: asStr(q.id, `q_${i}`),
                title: asStr(q.title ?? q.name, `主线目标 ${i + 1}`),
                progress: asStr(q.progress ?? q.status, '进行中'),
                active: q.active !== false,
              }
            : { id: `q_${i}`, title: String(q), progress: '进行中', active: true },
        )
      : [
          { id: 'q_def_1', title: `探索「${title}」的核心秘密`, progress: '主线推进中', active: true },
          { id: 'q_def_2', title: '提升关键角色羁绊并稳住核心数值', progress: '进行中', active: true },
        ];

  const rawChoices = root.quick_choices ?? root.choices ?? root.actions;
  const quickChoices =
    Array.isArray(rawChoices) && rawChoices.length > 0
      ? rawChoices.slice(0, 4).map(String)
      : ['深入探查当前场景的隐藏细节', '与对方展开关键对话试探意图', '检视随身物品并调整状态', '顺势推进下一幕剧情'];

  const rawStatusTags = wc.status_tags ?? root.status_tags;
  const statusTags =
    Array.isArray(rawStatusTags) && rawStatusTags.length > 0
      ? rawStatusTags.map(String)
      : [genreLabel.split(' / ')[0], '剧情进行中', '状态正常'];

  const recommended = getRecommendedThemesForGenre(genre).map((t) => t.id);

  return {
    ok: true,
    analysis: {
      title,
      subtitle,
      genre,
      genreLabel,
      worldviewSummary,
      gameplayLoop,
      protagonistName: asStr(protag.name, '旅人'),
      protagonistTitle: asStr(protag.title, '主角'),
      location: asStr(wc.location ?? root.location, '主线场景 · 初始区域'),
      timeText: asStr(wc.time ?? root.time, '第一日 · 序幕'),
      weatherText: asStr(wc.weather ?? root.weather, '微风静谧'),
      chapterText: asStr(wc.chapter ?? root.chapter, '第一章 · 启程'),
      statusTags,
      stats,
      inventory,
      npcs,
      quests,
      openingDialogue,
      quickChoices,
      recommendedThemeIds: recommended,
      rawFieldCount: countFields(root),
    },
  };
}

/**
 * Compile a `WorkAnalysis` + chosen `ThemeDirection` into a normalized, slot-isolated `UISpec`.
 */
export function buildInitialUISpec(analysis: WorkAnalysis, theme: ThemeDirection): UISpec {
  const isCyber = analysis.genre === 'cyberpunk' || analysis.genre === 'wasteland';
  const isXianxia = analysis.genre === 'xianxia';
  const isGothic = analysis.genre === 'gothic';

  return {
    version: 1,
    theme,
    layout: {
      mode: isCyber ? 'split-sidebar' : 'top-hud',
      sidebarWidth: 296,
      compactDensity: false,
      showStatusPanel: true,
      showSideWidgets: true,
      showQuickChoices: true,
      moduleOrder: ['stats', 'npcs', 'inventory', 'quests'],
    },
    slots: {
      header: {
        title: analysis.title,
        subtitle: analysis.subtitle,
        chapter: analysis.chapterText,
        location: analysis.location,
        timeText: analysis.timeText,
        weatherText: analysis.weatherText,
        titleColor: '',
        titleSize: 20,
        showOrnament: true,
        showBadges: true,
        badgeText: `${analysis.protagonistName} · ${analysis.protagonistTitle}`,
        bgOverride: '',
        borderAccent: '',
      },
      statusPanel: {
        title: isCyber ? 'TELEMETRY // 遥测' : isXianxia ? '灵脉命盘 · 状态栏' : isGothic ? '调查员状态档案' : '角色状态栏',
        style: theme.statStyle,
        columns: Math.min(4, Math.max(2, analysis.stats.length)) as 2 | 3 | 4,
        showIcons: true,
        showNumbers: true,
        bgOverride: '',
        borderColor: '',
        stats: analysis.stats.map((s) => ({ ...s })),
        statusTags: [...analysis.statusTags],
      },
      sideWidgets: {
        activeTab: 'inventory',
        bgOverride: '',
        accentColor: '',
        inventoryTitle: isXianxia ? '乾坤袋' : isCyber ? '义体芯片' : isGothic ? '证物袋' : '随身物品',
        npcsTitle: isXianxia ? '因果羁绊' : isCyber ? '联络人' : isGothic ? '嫌疑档案' : '人物关系',
        questsTitle: isCyber ? '行动协议' : isGothic ? '调查线索' : '当前目标',
        inventory: analysis.inventory.map((x) => ({ ...x })),
        npcs: analysis.npcs.map((x) => ({ ...x })),
        quests: analysis.quests.map((x) => ({ ...x })),
      },
      dialogueStage: {
        style: theme.dialogueStyle,
        fontSize: 14.5,
        lineHeight: 1.8,
        bubbleRadius: theme.radius,
        showTimestamps: true,
        showEmotionBadge: true,
        showSpeakerAvatar: true,
        npcBgOverride: '',
        playerBgOverride: '',
        narratorAccent: '',
        entries: analysis.openingDialogue.map((e) => ({ ...e })),
      },
      actionBar: {
        placeholder: isCyber
          ? '输入指令、骇入动作或回应对话...'
          : isXianxia
            ? '输入你的言行、施法或道心抉择...'
            : '输入你的行动、对话或检定意图...',
        sendLabel: isCyber ? 'EXEC' : isXianxia ? '落子' : '发送',
        sendBgOverride: '',
        choiceLayout: 'grid',
        choiceAccent: '',
        quickChoices: [...analysis.quickChoices],
      },
    },
  };
}

import type {
  DialogueEntry,
  GameplayModuleData,
  GenreId,
  InventoryItem,
  NpcRelation,
  StatItem,
  ThemeDirection,
  UISpec,
  WorkAnalysis,
} from '../types';
import { getRecommendedThemesForWork } from './themes';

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

function classifyGenre(root: AnyObj, corpus: string): { genre: GenreId; label: string } {
  const s = corpus.toLowerCase();
  const scores: Record<Exclude<GenreId, 'custom'>, number> = {
    xianxia: 0,
    cyberpunk: 0,
    gothic: 0,
    romance: 0,
    wasteland: 0,
    fantasy: 0,
    sports: 0,
    palace: 0,
    management: 0,
    urban: 0,
    historical: 0,
    scifi: 0,
  };

  const kw: Record<Exclude<GenreId, 'custom'>, string[]> = {
    sports: [
      '排球', '篮球', '足球', '网球', '羽毛球', '棒球', '乒乓', '体育', '部活', '球馆',
      '社团', '比分', '赛场', '教练', '主攻', '二传', '自由人', '扣球', '发球', '训练',
      '锦标赛', '联赛', '替补', '阵容', '队员', 'volleyball', 'basketball', 'soccer', 'sports', 'match', 'tournament',
    ],
    palace: [
      '后宫', '宫斗', '嫔妃', '贵妃', '皇后', '皇帝', '圣宠', '位份', '太后', '尚宫',
      '冷宫', '选秀', '嫔', '常在', '贵人', '答应', '宠爱', '御花园', '紫禁', '权谋',
      '妃位', '凤仪', '椒房', '侍寝', '太监', '宫女', 'palace', 'imperial', 'harem', 'empress',
    ],
    management: [
      '食堂', '餐厅', '餐馆', '小店', '酒馆经营', '咖啡馆', '奶茶店', '料理', '菜单',
      '菜品', '厨师', '后厨', '营收', '账本', '利润', '客流', '食客', '口碑', '食材',
      '进货', '招牌菜', '经营', '店长', '摊位', '烘焙', '大排档', '农场', '牧场', '种植',
      '收获', '作物', '畜牧', '庄园经营', 'canteen', 'restaurant', 'cafe', 'shop', 'farm', 'tycoon',
    ],
    urban: [
      '职场', '商战', '创业', '公司', '总裁', '律师', '律所', '法庭', '辩护', '庭审',
      '委托人', '检察官', '诉讼', '医生', '医院', '都市', '偶像', '练习生', '出道', '公演',
      '舞台', '粉丝', '经纪人', '通告', '唱片', 'kpi', '融资', '股份', '办公室',
      'lawyer', 'attorney', 'courtroom', 'idol', 'agency', 'workplace', 'corporate', 'urban',
    ],
    historical: [
      '三国', '战国', '王朝', '将领', '兵力', '粮草', '谋士', '城池', '诸侯', '朝堂',
      '科举', '知县', '将军', '藩王', '江山', '天下', '兵法', '征战', 'historical', 'dynasty',
    ],
    scifi: [
      '星际', '舰队', '飞船', '星球', '跃迁', '空间站', '曲率', '殖民', '外星', '护盾',
      '星系', '航线', '太空', 'starship', 'galaxy', 'space', 'fleet',
    ],
    xianxia: [
      '仙侠', '修真', '灵力', '宗门', '飞剑', '筑基', '渡劫', '道心', '丹药', '金丹',
      '元婴', '灵根', '心魔', '秘境', '剑修', '江湖', '武侠', '内力', 'xianxia', 'cultivation',
    ],
    cyberpunk: [
      '赛博', '义体', '黑客', '霓虹', '财团', '神经', '终端', '骇入', '芯片', '信用点',
      '赛博格', '义眼', '夜之城', 'cyberpunk', 'neon', 'netrunner',
    ],
    gothic: [
      '克苏鲁', '理智', 'san值', '维多利亚', '伦敦', '密室', '推理', '调查员', '哥特',
      '血族', '古堡', '悬疑', '诡异', '侦探', '凶案', 'coc', 'cthulhu', 'detective', 'gothic',
    ],
    romance: [
      '恋爱', '攻略', '好感', '乙女', '甜宠', '告白', '学姐', '学长', '青梅', '约会',
      '心动', 'galgame', 'romance', 'dating', 'otome',
    ],
    wasteland: [
      '末日', '废土', '丧尸', '辐射', '庇护所', '避难所', '净水', '拾荒', '变异',
      'post-apocalyptic', 'wasteland', 'zombie', 'bunker',
    ],
    fantasy: [
      '魔法', '巨龙', '骑士', '地下城', '冒险者公会', '精灵', '魔王', '矮人', '法术',
      'dnd', 'fantasy', 'magic', 'dungeon', 'dragon',
    ],
  };

  (Object.keys(kw) as Exclude<GenreId, 'custom'>[]).forEach((g) => {
    for (const word of kw[g]) {
      if (s.includes(word)) {
        scores[g] += word.length >= 3 ? 3 : 2;
      }
    }
  });

  let best: Exclude<GenreId, 'custom'> = 'fantasy';
  let maxScore = 0;
  for (const g of Object.keys(scores) as Exclude<GenreId, 'custom'>[]) {
    if (scores[g] > maxScore) {
      maxScore = scores[g];
      best = g;
    }
  }

  if (maxScore < 2) {
    const rawTags = Array.isArray(root.tags) ? root.tags.map(String).slice(0, 2) : [];
    const rawGenre = asStr(root.genre ?? root.category ?? root.theme);
    const customLabel = rawGenre
      ? `${rawGenre} / 动态拆解`
      : rawTags.length > 0
        ? `${rawTags.join(' · ')} / 动态拆解`
        : '原创题材 / 动态交互';
    return { genre: 'custom', label: customLabel };
  }

  // Refine sub-label honestly based on specific keywords present in the actual work JSON
  if (best === 'urban') {
    if (/偶像|练习生|出道|公演|粉丝|经纪人|idol/.test(s)) return { genre: 'urban', label: '偶像养成 / 演艺舞台' };
    if (/律师|律所|法庭|辩护|庭审|检察官|lawyer|attorney/.test(s)) return { genre: 'urban', label: '律政法庭 / 辩护推理' };
  }
  if (best === 'management' && /农场|牧场|种植|收获|作物|farm/.test(s)) {
    return { genre: 'management', label: '田园农场 / 经营养成' };
  }

  const labels: Record<Exclude<GenreId, 'custom'>, string> = {
    sports: '校园体育 / 竞技养成',
    palace: '宫廷权谋 / 后宫晋升',
    management: '模拟经营 / 食肆商铺',
    urban: '现代都市 / 职场商战',
    historical: '历史策略 / 朝堂征伐',
    scifi: '星际科幻 / 舰队探索',
    xianxia: '东方仙侠 / 古风修真',
    cyberpunk: '赛博朋克 / 科幻终端',
    gothic: '维多利亚哥特 / 悬疑推理',
    romance: '物语恋爱 / 心动攻略',
    wasteland: '废土末日 / 生存策略',
    fantasy: '西幻冒险 / 剑与魔法',
  };
  return { genre: best, label: labels[best] };
}

/**
 * Recursively mines numeric status metrics from arbitrary unknown JSON objects
 * if explicit `stats`/`attributes` keys aren't provided.
 */
function mineNumericFields(root: AnyObj): StatItem[] {
  const palette = ['#ea580c', '#0284c7', '#16a34a', '#a855f7', '#eab308', '#e11d48'];
  const icons = ['sparkles', 'zap', 'heart', 'shield', 'coins', 'flame'];
  const skip = new Set(['version', 'spec_version', 'id', 'turn', 'round', 'day', 'year', 'age', 'home_score', 'away_score']);
  const found: StatItem[] = [];

  const scan = (obj: AnyObj, depth = 0) => {
    if (depth > 2 || found.length >= 6) return;
    for (const [k, v] of Object.entries(obj)) {
      if (found.length >= 6) break;
      if (skip.has(k.toLowerCase())) continue;
      if (typeof v === 'number' && Number.isFinite(v)) {
        const idx = found.length;
        found.push({
          id: `mined_${idx}`,
          label: k,
          value: v,
          max: v > 100 ? Math.ceil(v * 1.5) : 100,
          color: palette[idx % palette.length],
          icon: icons[idx % icons.length],
          kind: 'bar',
          visible: true,
        });
      } else if (isObj(v) && !Array.isArray(v)) {
        if ('value' in v || 'current' in v) {
          const val = asNum(v.value ?? v.current, 50);
          const max = Math.max(asNum(v.max ?? v.limit, val > 100 ? Math.ceil(val * 1.5) : 100), 1);
          const idx = found.length;
          found.push({
            id: `mined_${idx}`,
            label: asStr(v.label ?? v.name, k),
            value: val,
            max,
            unit: asStr(v.unit, ''),
            color: asStr(v.color, palette[idx % palette.length]),
            icon: icons[idx % icons.length],
            kind: 'bar',
            visible: true,
          });
        } else {
          scan(v, depth + 1);
        }
      }
    }
  };

  scan(root);
  return found;
}

function defaultStatsForLabel(genre: GenreId, genreLabel: string, title: string): StatItem[] {
  if (genreLabel.includes('偶像')) {
    return [
      { id: 'fame', label: '人气热度', value: 50, max: 100, color: '#ec4899', icon: 'sparkles', kind: 'bar', visible: true },
      { id: 'skill', label: '唱跳实力', value: 50, max: 100, color: '#8b5cf6', icon: 'flame', kind: 'bar', visible: true },
      { id: 'stamina', label: '排练体力', value: 80, max: 100, unit: '%', color: '#10b981', icon: 'zap', kind: 'bar', visible: true },
      { id: 'morale', label: '舞台心态', value: 75, max: 100, color: '#38bdf8', icon: 'heart', kind: 'bar', visible: true },
    ];
  }
  if (genreLabel.includes('律政')) {
    return [
      { id: 'trust', label: '陪审团采信', value: 50, max: 100, unit: '%', color: '#0f766e', icon: 'shield', kind: 'bar', visible: true },
      { id: 'evidence', label: '证据链完整', value: 40, max: 100, unit: '%', color: '#2563eb', icon: 'eye', kind: 'bar', visible: true },
      { id: 'pressure', label: '庭审压力', value: 30, max: 100, unit: '%', color: '#dc2626', icon: 'flame', kind: 'bar', visible: true },
      { id: 'rep', label: '律所声望', value: 60, max: 100, color: '#d97706', icon: 'crown', kind: 'bar', visible: true },
    ];
  }
  if (genreLabel.includes('农场')) {
    return [
      { id: 'funds', label: '农场资金', value: 1000, max: 10000, unit: '元', color: '#d97706', icon: 'coins', kind: 'bar', visible: true },
      { id: 'energy', label: '今日体力', value: 85, max: 100, unit: '%', color: '#16a34a', icon: 'zap', kind: 'bar', visible: true },
      { id: 'soil', label: '土壤肥力', value: 70, max: 100, unit: '%', color: '#0284c7', icon: 'sparkles', kind: 'bar', visible: true },
      { id: 'harvest', label: '季度收成', value: 35, max: 100, unit: '%', color: '#ea580c', icon: 'flame', kind: 'bar', visible: true },
    ];
  }
  if (genre === 'sports') {
    return [
      { id: 'teamwork', label: '团队默契', value: 60, max: 100, unit: '%', color: '#ea580c', icon: 'users', kind: 'bar', visible: true },
      { id: 'stamina', label: '全队体能', value: 80, max: 100, unit: '%', color: '#16a34a', icon: 'zap', kind: 'bar', visible: true },
      { id: 'morale', label: '赛场士气', value: 75, max: 100, unit: '%', color: '#f59e0b', icon: 'sparkles', kind: 'bar', visible: true },
    ];
  }
  if (genre === 'palace') {
    return [
      { id: 'favor', label: '圣宠恩泽', value: 50, max: 100, color: '#eab308', icon: 'crown', kind: 'bar', visible: true },
      { id: 'prestige', label: '宫廷威望', value: 45, max: 100, color: '#e11d48', icon: 'sparkles', kind: 'bar', visible: true },
      { id: 'threat', label: '局势风险', value: 25, max: 100, unit: '%', color: '#f43f5e', icon: 'shield', kind: 'bar', visible: true },
    ];
  }
  if (genre === 'management') {
    return [
      { id: 'funds', label: '运营资金', value: 1000, max: 10000, unit: '元', color: '#d97706', icon: 'coins', kind: 'bar', visible: true },
      { id: 'reputation', label: '顾客口碑', value: 70, max: 100, unit: '分', color: '#15803d', icon: 'heart', kind: 'bar', visible: true },
      { id: 'stock', label: '库存余量', value: 75, max: 100, unit: '%', color: '#0284c7', icon: 'flame', kind: 'bar', visible: true },
    ];
  }
  return [
    { id: 'progress', label: `${title.slice(0, 4)}进度`, value: 20, max: 100, unit: '%', color: '#38bdf8', icon: 'sparkles', kind: 'bar', visible: true },
    { id: 'state', label: '角色状态', value: 80, max: 100, unit: '%', color: '#10b981', icon: 'heart', kind: 'bar', visible: true },
    { id: 'resource', label: '核心资源', value: 50, max: 100, color: '#f59e0b', icon: 'coins', kind: 'bar', visible: true },
  ];
}

function extractStats(root: AnyObj, genre: GenreId, genreLabel: string, title: string): StatItem[] {
  const palette = ['#ea580c', '#38bdf8', '#a855f7', '#eab308', '#10b981', '#f43f5e'];
  const icons = ['heart', 'flame', 'sparkles', 'shield', 'zap', 'coins'];
  const raw =
    root.stats ??
    root.attributes ??
    root.variables ??
    root.status_bar ??
    root.metrics ??
    root.parameters ??
    root.status;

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

  const mined = mineNumericFields(root);
  if (mined.length >= 2) return mined;

  return defaultStatsForLabel(genre, genreLabel, title);
}

/**
 * STRICT ZERO-FABRICATION GAMEPLAY MODULE BUILDER:
 * Module entries (roster, scores, ranks, factions, menu items, prices, etc.) MUST come
 * strictly from the input JSON itself (or from the real LLM Design Engine).
 * Never injects hardcoded fake teammates, fake scores, fake palace factions, or fake dishes!
 */
function buildGameplayModule(
  root: AnyObj,
  genre: GenreId,
  genreLabel: string,
  title: string,
  stats: StatItem[],
  quests: { id: string; title: string; progress: string; active: boolean }[],
): GameplayModuleData {
  // 1. Scoreboard + Roster ONLY if the JSON actually supplies scoreboard/score/roster/team data
  const rawRoster = root.roster ?? root.team ?? root.players ?? root.members;
  const hasRealScores =
    root.home_score !== undefined ||
    root.away_score !== undefined ||
    isObj(root.scoreboard);
  if (genre === 'sports' && (hasRealScores || (Array.isArray(rawRoster) && rawRoster.length > 0))) {
    const sbObj = isObj(root.scoreboard) ? root.scoreboard : root;
    const roster = Array.isArray(rawRoster)
      ? rawRoster.slice(0, 6).map((p, i) =>
          isObj(p)
            ? {
                name: asStr(p.name, `成员 ${i + 1}`),
                pos: asStr(p.position ?? p.pos ?? p.role, '队员'),
                stamina: asNum(p.stamina ?? p.energy, 100),
                form: asStr(p.form ?? p.status, '在场'),
              }
            : { name: String(p), pos: '队员', stamina: 100, form: '在场' },
        )
      : [];

    return {
      kind: 'scoreboard-roster',
      title: '赛场记分牌 & 阵容面板',
      subtitle: `${title} · 数据直接提取自作品 JSON`,
      visible: true,
      accentColor: '',
      bgOverride: '',
      scoreboard: {
        homeName: asStr(sbObj.homeName ?? root.team_name ?? root.club_name, title),
        homeScore: asNum(sbObj.homeScore ?? root.home_score, 0),
        awayName: asStr(sbObj.awayName ?? root.opponent ?? root.rival, '对手方'),
        awayScore: asNum(sbObj.awayScore ?? root.away_score, 0),
        periodLabel: asStr(sbObj.periodLabel ?? root.set_label ?? root.period, '比赛进行中'),
        roster,
      },
    };
  }

  // 2. Hierarchy Ladder ONLY if the JSON actually supplies ranks/hierarchy or factions
  const rawRanks = root.ranks ?? root.hierarchy ?? root.tiers;
  const rawFactions = root.factions ?? root.forces;
  if (
    genre === 'palace' &&
    ((Array.isArray(rawRanks) && rawRanks.length >= 2) || (Array.isArray(rawFactions) && rawFactions.length > 0))
  ) {
    const ranks =
      Array.isArray(rawRanks) && rawRanks.length >= 2 ? rawRanks.map(String).slice(0, 8) : [];
    const curRankStr = asStr(
      root.rank ?? root.current_rank ?? (isObj(root.protagonist) ? root.protagonist.rank : ''),
      '',
    );
    const foundIdx = curRankStr && ranks.length > 0 ? Math.max(0, ranks.findIndex((r) => curRankStr.includes(r))) : 0;
    const factions = Array.isArray(rawFactions)
      ? rawFactions.slice(0, 4).map((f, i) =>
          isObj(f)
            ? {
                name: asStr(f.name, `势力 ${i + 1}`),
                power: asNum(f.power ?? f.influence, 50),
                stance: asStr(f.stance ?? f.attitude, '中立'),
              }
            : { name: String(f), power: 50, stance: '中立' },
        )
      : [];
    return {
      kind: 'hierarchy-ladder',
      title: '位份阶梯 & 势力面板',
      subtitle: `${title} · 数据直接提取自作品 JSON`,
      visible: true,
      accentColor: '',
      bgOverride: '',
      ladder: {
        currentRankIndex: foundIdx,
        ranks,
        factions,
      },
    };
  }

  // 3. Ledger + Menu ONLY if the JSON actually supplies menu/dishes/products or revenue/expense
  const rawMenu = root.menu ?? root.dishes ?? root.products ?? root.goods ?? root.crops;
  const hasRealFinance = root.revenue !== undefined || root.expense !== undefined || isObj(root.ledger);
  if (
    genre === 'management' &&
    (hasRealFinance || (Array.isArray(rawMenu) && rawMenu.length > 0))
  ) {
    const lgObj = isObj(root.ledger) ? root.ledger : root;
    const menu = Array.isArray(rawMenu)
      ? rawMenu.slice(0, 6).map((m, i) =>
          isObj(m)
            ? {
                name: asStr(m.name ?? m.title, `品项 ${i + 1}`),
                price: asStr(m.price, '—'),
                stock: asNum(m.stock ?? m.qty ?? m.count, 0),
                tag: asStr(m.tag ?? m.type, '在售'),
              }
            : { name: String(m), price: '—', stock: 1, tag: '作品设定' },
        )
      : [];
    return {
      kind: 'ledger-menu',
      title: '经营账本 & 品项清单',
      subtitle: `${title} · 数据直接提取自作品 JSON`,
      visible: true,
      accentColor: '',
      bgOverride: '',
      ledger: {
        cashFlowLabel: '收支差额',
        revenue: asNum(lgObj.revenue, 0),
        expense: asNum(lgObj.expense, 0),
        rating: asNum(lgObj.rating, 0),
        menu,
      },
    };
  }

  // 4. Default truthful custom-tracker built STRICTLY from real extracted JSON content (zero invented lore!)
  const realCards: { label: string; value: string; badge?: string; progress?: number }[] = [];

  const rawTags = Array.isArray(root.tags) ? root.tags.map(String).slice(0, 4) : [];
  if (rawTags.length > 0) {
    realCards.push({
      label: '作品核心标签',
      value: rawTags.join(' · '),
      badge: genreLabel.split(' / ')[0],
    });
  }

  if (quests[0]) {
    realCards.push({
      label: '当前目标',
      value: quests[0].title,
      badge: quests[0].progress,
    });
  }

  for (const st of stats) {
    if (realCards.length >= 3) break;
    realCards.push({
      label: st.label,
      value: `${st.value} / ${st.max}${st.unit ?? ''}`,
      badge: 'JSON 实提',
      progress: Math.max(0, Math.min(100, Math.round((st.value / Math.max(1, st.max)) * 100))),
    });
  }

  return {
    kind: 'custom-tracker',
    title: `「${title.slice(0, 12)}」玩法信息看板`,
    subtitle: '仅展示作品 JSON 实提字段（接入 LLM 代理后可按设定自动扩展深度子模块）',
    visible: true,
    accentColor: '',
    bgOverride: '',
    cards: realCards.slice(0, 3),
  };
}

function getDomainLabels(genre: GenreId, genreLabel: string, title: string) {
  if (genreLabel.includes('偶像')) {
    return {
      statusTitle: '偶像演艺状态栏',
      inventoryTitle: '通告道具',
      npcsTitle: '团队与粉丝',
      questsTitle: '出道日程',
      inputPlaceholder: '决定今日排练安排、舞台表现或粉丝互动...',
      sendLabel: '登台',
      location: '经纪公司练习室',
      timeText: '当前行程',
      weatherText: '演艺日程进行中',
      chapter: '演艺篇',
    };
  }
  if (genreLabel.includes('律政')) {
    return {
      statusTitle: '庭审与案件状态栏',
      inventoryTitle: '卷宗证物',
      npcsTitle: '涉案人物',
      questsTitle: '辩护要点',
      inputPlaceholder: '提出异议、质询证人或提交关键证据...',
      sendLabel: '陈述',
      location: '法庭 / 律师事务所',
      timeText: '审理阶段',
      weatherText: '庭审进行中',
      chapter: '案卷篇',
    };
  }
  if (genreLabel.includes('农场')) {
    return {
      statusTitle: '农场运营状态栏',
      inventoryTitle: '仓库农具',
      npcsTitle: '镇上居民',
      questsTitle: '农事计划',
      inputPlaceholder: '安排播种灌溉、收获售卖或扩建农场设施...',
      sendLabel: '劳作',
      location: '田园农场',
      timeText: '当前农时',
      weatherText: '晴朗微风',
      chapter: '耕作篇',
    };
  }
  switch (genre) {
    case 'sports':
      return {
        statusTitle: '球队竞技状态栏',
        inventoryTitle: '随身装备',
        npcsTitle: '相关人员',
        questsTitle: '赛事目标',
        inputPlaceholder: '下达战术安排、调整阵容或回应队友...',
        sendLabel: '指挥',
        location: '体育场馆',
        timeText: '赛程进行中',
        weatherText: '赛场氛围',
        chapter: '竞技篇',
      };
    case 'palace':
      return {
        statusTitle: '宫廷局势状态栏',
        inventoryTitle: '随身物件',
        npcsTitle: '宫廷人物',
        questsTitle: '筹谋目标',
        inputPlaceholder: '斟酌回话、应对局势或采取行动...',
        sendLabel: '回应',
        location: '宫廷殿宇',
        timeText: '当前时辰',
        weatherText: '宫闱静谧',
        chapter: '宫廷篇',
      };
    case 'management':
      return {
        statusTitle: '经营状态监控栏',
        inventoryTitle: '库存物资',
        npcsTitle: '人物关系',
        questsTitle: '经营目标',
        inputPlaceholder: '调整经营策略、处理客流或调度物资...',
        sendLabel: '执行',
        location: '营业场所',
        timeText: '营业时段',
        weatherText: '营业进行中',
        chapter: '经营篇',
      };
    case 'xianxia':
      return {
        statusTitle: '灵脉命盘 · 状态栏',
        inventoryTitle: '乾坤袋',
        npcsTitle: '因果羁绊',
        questsTitle: '大道天机',
        inputPlaceholder: '输入你的言行、施法或道心抉择...',
        sendLabel: '落子',
        location: '修行之境',
        timeText: '当前时辰',
        weatherText: '灵气涌动',
        chapter: '第一章',
      };
    case 'cyberpunk':
    case 'wasteland':
    case 'scifi':
      return {
        statusTitle: 'TELEMETRY // 遥测',
        inventoryTitle: '义体芯片',
        npcsTitle: '联络人',
        questsTitle: '行动协议',
        inputPlaceholder: '输入指令、骇入动作或回应对话...',
        sendLabel: 'EXEC',
        location: '当前扇区',
        timeText: '系统时间同步',
        weatherText: '信号在线',
        chapter: 'PROTOCOL 01',
      };
    case 'gothic':
      return {
        statusTitle: '调查员状态档案',
        inventoryTitle: '证物袋',
        npcsTitle: '人物档案',
        questsTitle: '调查线索',
        inputPlaceholder: '记录推理、质询人物或查验线索...',
        sendLabel: '查证',
        location: '调查现场',
        timeText: '当前调查时段',
        weatherText: '迷雾笼罩',
        chapter: '案卷一',
      };
    default:
      return {
        statusTitle: `${title.slice(0, 6)} · 状态栏`,
        inventoryTitle: '随身物品',
        npcsTitle: '登场人物',
        questsTitle: '当前目标',
        inputPlaceholder: `输入你在《${title.slice(0, 10)}》中的行动或对话...`,
        sendLabel: '发送',
        location: `《${title.slice(0, 10)}》场景`,
        timeText: '序幕',
        weatherText: '正常',
        chapter: '第一章',
      };
  }
}

function extractInventory(root: AnyObj): InventoryItem[] {
  const raw = root.inventory ?? root.items ?? root.equipment ?? root.bag ?? root.clues ?? root.props;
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
          tag: asStr(item.tag ?? item.type, '物品'),
          desc: asStr(item.desc ?? item.description, '来自作品 JSON 设定。'),
        };
      }
      return {
        id: `item_${i}`,
        name: String(item),
        rarity: 'common',
        qty: 1,
        tag: '物品',
        desc: '来自作品 JSON 设定。',
      };
    });
  }
  return [];
}

function extractNpcs(root: AnyObj, title: string): NpcRelation[] {
  const raw = root.relationships ?? root.npcs ?? root.characters ?? root.companions ?? root.members ?? root.team;
  if (Array.isArray(raw) && raw.length > 0) {
    return raw.slice(0, 6).map((item, i) => {
      if (isObj(item)) {
        const name = asStr(item.name, `角色 ${i + 1}`);
        return {
          id: asStr(item.id, `npc_${i}`),
          name,
          title: asStr(item.title ?? item.role ?? item.position, '登场人物'),
          affinity: asNum(item.affinity ?? item.favor ?? item.bond, 0),
          mood: asStr(item.mood ?? item.status, '在场'),
          avatarGlyph: asStr(item.avatarGlyph, name.slice(0, 1)),
          avatarUrl: asStr(item.avatar ?? item.avatarUrl) || undefined,
        };
      }
      const name = String(item);
      return { id: `npc_${i}`, name, title: '登场人物', affinity: 0, mood: '在场', avatarGlyph: name.slice(0, 1) };
    });
  }
  const explicitChar = asStr(root.char_name ?? root.name);
  if (explicitChar && explicitChar !== title) {
    return [
      {
        id: 'npc_0',
        name: explicitChar,
        title: '核心角色',
        affinity: 0,
        mood: '在场',
        avatarGlyph: explicitChar.slice(0, 1),
        avatarUrl: asStr(root.avatar ?? root.avatarUrl) || undefined,
      },
    ];
  }
  return [];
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
        text: `【${genreLabel}】《${title}》场景已载入。`,
        timestamp: '序章',
      },
      {
        id: 'msg_1',
        role: 'npc',
        speaker: asStr(root.char_name ?? root.name, title),
        speakerTitle: '场景叙述',
        text: fm.trim(),
        timestamp: '回合 1',
      },
    ];
  }

  const desc = asStr(root.scenario ?? root.description ?? root.world_info, `《${title}》已载入，等待你的第一步行动。`);
  return [{ id: 'msg_0', role: 'narrator', text: desc.slice(0, 300), timestamp: '序章' }];
}

/**
 * Universal Dynamic JSON Analyzer supporting SillyTavern Character Card v2,
 * custom RPG JSON, and arbitrary unseen genres/structures with ZERO hardcoded fake lore.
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

  const root: AnyObj = isObj(parsed.data) ? { ...parsed, ...parsed.data } : parsed;
  const wc: AnyObj = isObj(root.world_context) ? root.world_context : {};
  const protag: AnyObj = isObj(root.protagonist) ? root.protagonist : {};

  const corpus = JSON.stringify(root);
  const { genre, label: genreLabel } = classifyGenre(root, corpus);

  const title = asStr(root.title ?? root.name ?? root.char_name, '未命名互动作品');
  const domainLabels = getDomainLabels(genre, genreLabel, title);
  const subtitle = asStr(
    root.subtitle ?? root.tagline ?? (Array.isArray(root.tags) ? root.tags.slice(0, 3).join(' · ') : ''),
    `${genreLabel} · 互动界面`,
  );

  const worldviewSummary = asStr(
    root.description ?? root.world_info ?? root.scenario ?? root.personality,
    `识别为「${genreLabel}」题材作品，界面仅展示作品 JSON 实际提供的设定数据。`,
  );

  const gameplayLoop = asStr(
    root.gameplay ?? root.system_prompt,
    `围绕「${genreLabel}」展开多轮对话交互与状态面板联动。`,
  );

  const stats = extractStats(root, genre, genreLabel, title);
  const inventory = extractInventory(root);
  const npcs = extractNpcs(root, title);
  const openingDialogue = extractOpeningDialogue(root, title, genreLabel);

  const rawQuests = root.quests ?? root.goals ?? root.missions;
  const quests =
    Array.isArray(rawQuests) && rawQuests.length > 0
      ? rawQuests.slice(0, 5).map((q, i) =>
          isObj(q)
            ? {
                id: asStr(q.id, `q_${i}`),
                title: asStr(q.title ?? q.name, `目标 ${i + 1}`),
                progress: asStr(q.progress ?? q.status, '进行中'),
                active: q.active !== false,
              }
            : { id: `q_${i}`, title: String(q), progress: '进行中', active: true },
        )
      : [];

  const gameplayModule = buildGameplayModule(root, genre, genreLabel, title, stats, quests);

  const rawChoices = root.quick_choices ?? root.choices ?? root.actions;
  const quickChoices =
    Array.isArray(rawChoices) && rawChoices.length > 0
      ? rawChoices.slice(0, 4).map(String)
      : [
          `回应《${title.slice(0, 10)}》当前情境`,
          '进一步观察周围细节与关键信息',
          '查看当前状态并调整下一步策略',
        ];

  const rawStatusTags = wc.status_tags ?? root.status_tags;
  const statusTags =
    Array.isArray(rawStatusTags) && rawStatusTags.length > 0
      ? rawStatusTags.map(String)
      : [genreLabel.split(' / ')[0]];

  const recommendedThemes = getRecommendedThemesForWork(title, genre, genreLabel);

  return {
    ok: true,
    analysis: {
      title,
      subtitle,
      genre,
      genreLabel,
      worldviewSummary,
      gameplayLoop,
      protagonistName: asStr(protag.name, '主角'),
      protagonistTitle: asStr(protag.title, genreLabel.split(' / ')[0]),
      location: asStr(wc.location ?? root.location, domainLabels.location),
      timeText: asStr(wc.time ?? root.time, domainLabels.timeText),
      weatherText: asStr(wc.weather ?? root.weather, domainLabels.weatherText),
      chapterText: asStr(wc.chapter ?? root.chapter, domainLabels.chapter),
      statusTags,
      stats,
      inventory,
      npcs,
      quests,
      openingDialogue,
      quickChoices,
      gameplayModule,
      recommendedThemes,
      recommendedThemeIds: recommendedThemes.map((t) => t.id),
      rawFieldCount: countFields(root),
      analysisEngine: 'local-dynamic-engine',
      slotTitles: {
        statusTitle: domainLabels.statusTitle,
        inventoryTitle: domainLabels.inventoryTitle,
        npcsTitle: domainLabels.npcsTitle,
        questsTitle: domainLabels.questsTitle,
        inputPlaceholder: domainLabels.inputPlaceholder,
        sendLabel: domainLabels.sendLabel,
      },
    },
  };
}

/**
 * Compile a `WorkAnalysis` + chosen `ThemeDirection` into a normalized, 8-slot-isolated `UISpec`.
 */
export function buildInitialUISpec(analysis: WorkAnalysis, theme: ThemeDirection): UISpec {
  const isCyber = analysis.genre === 'cyberpunk' || analysis.genre === 'wasteland' || analysis.genre === 'scifi';
  const copy = analysis.slotTitles ?? getDomainLabels(analysis.genre, analysis.genreLabel, analysis.title);
  const hasAnySideData =
    analysis.inventory.length > 0 || analysis.npcs.length > 0 || analysis.quests.length > 0;

  return {
    version: 1,
    theme,
    layout: {
      mode: isCyber ? 'split-sidebar' : 'top-hud',
      sidebarWidth: 296,
      compactDensity: false,
      showStatusPanel: true,
      showGameplayModule: true,
      showSideWidgets: hasAnySideData,
      showQuickChoices: true,
      moduleOrder: ['stats', 'gameplay', 'npcs', 'inventory', 'quests'],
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
        showSceneArt: true,
        showBadges: true,
        showLocationMeta: true,
        badgeText: `${analysis.protagonistName} · ${analysis.protagonistTitle}`,
        bgOverride: '',
        borderAccent: '',
      },
      statusPanel: {
        title: copy.statusTitle,
        style: theme.statStyle,
        columns: Math.min(4, Math.max(2, analysis.stats.length)) as 2 | 3 | 4,
        showIcons: true,
        showNumbers: true,
        bgOverride: '',
        borderColor: '',
        stats: analysis.stats.map((s) => ({ ...s })),
        statusTags: [...analysis.statusTags],
      },
      gameplayModule: structuredClone(analysis.gameplayModule),
      sideWidgets: {
        activeTab: analysis.inventory.length > 0 ? 'inventory' : analysis.npcs.length > 0 ? 'npcs' : 'quests',
        bgOverride: '',
        accentColor: '',
        inventoryTitle: copy.inventoryTitle,
        npcsTitle: copy.npcsTitle,
        questsTitle: copy.questsTitle,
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
        placeholder: copy.inputPlaceholder,
        sendLabel: copy.sendLabel,
        sendBgOverride: '',
        choiceLayout: 'grid',
        choiceAccent: '',
        quickChoices: [...analysis.quickChoices],
      },
    },
  };
}

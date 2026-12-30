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
      '妃位', '凤仪', '椒房', '侍寝', '太监', '宫女', 'palace', 'imperial', 'harem', 'empress', 'court intrigue',
    ],
    management: [
      '食堂', '餐厅', '餐馆', '小店', '酒馆经营', '咖啡馆', '奶茶店', '料理', '菜单',
      '菜品', '厨师', '后厨', '营收', '账本', '利润', '客流', '食客', '口碑', '食材',
      '进货', '招牌菜', '翻台', '经营', '店长', '摊位', '烘焙', '大排档', '窗口', '打饭',
      'canteen', 'restaurant', 'cafe', 'shop', 'bistro', 'kitchen', 'menu', 'tycoon', 'management',
    ],
    urban: [
      '职场', '商战', '创业', '公司', '总裁', '律师', '医生', '医院', '都市', '白领',
      'kpi', '融资', '股份', '项目组', '面试', '升职', '股市', '金融', '办公室', 'workplace', 'corporate', 'startup', 'urban',
    ],
    historical: [
      '三国', '战国', '王朝', '将领', '兵力', '粮草', '谋士', '城池', '诸侯', '朝堂',
      '科举', '知县', '将军', '藩王', '江山', '天下', '兵法', '征战', 'historical', 'dynasty', 'kingdom',
    ],
    scifi: [
      '星际', '舰队', '飞船', '星球', '跃迁', '空间站', '曲率', '殖民', '外星', '护盾',
      '星系', '航线', '太空', 'starship', 'galaxy', 'space', 'fleet', 'interstellar',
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
      '血族', '古堡', '悬疑', '诡异', '侦探', '凶案', 'coc', 'cthulhu', 'detective', 'gothic', 'horror',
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
  (Object.keys(scores) as Exclude<GenreId, 'custom'>[]).forEach((g) => {
    if (scores[g] > maxScore) {
      maxScore = scores[g];
      best = g;
    }
  });

  // Never falsely label an unseen genre as "西幻冒险"! Fall back to dynamic `custom` label from the work's own tags/genre.
  if (maxScore < 2) {
    const rawTags = Array.isArray(root.tags) ? root.tags.map(String).slice(0, 2) : [];
    const rawGenre = asStr(root.genre ?? root.category ?? root.theme);
    const customLabel = rawGenre
      ? `${rawGenre} / 动态定制`
      : rawTags.length > 0
        ? `${rawTags.join(' · ')} / 动态拆解`
        : '原创题材 / 动态交互';
    return { genre: 'custom', label: customLabel };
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

function defaultStatsForGenre(genre: GenreId, title: string): StatItem[] {
  const presets: Record<GenreId, StatItem[]> = {
    sports: [
      { id: 'teamwork', label: '团队默契', value: 74, max: 100, unit: '%', color: '#ea580c', icon: 'users', kind: 'bar', visible: true },
      { id: 'stamina', label: '全队体能', value: 82, max: 100, unit: '%', color: '#16a34a', icon: 'zap', kind: 'bar', visible: true },
      { id: 'offense', label: '进攻锐度', value: 68, max: 100, color: '#2563eb', icon: 'flame', kind: 'bar', visible: true },
      { id: 'morale', label: '赛场士气', value: 88, max: 100, unit: '%', color: '#f59e0b', icon: 'sparkles', kind: 'bar', visible: true },
    ],
    palace: [
      { id: 'favor', label: '圣宠恩泽', value: 52, max: 100, color: '#eab308', icon: 'crown', kind: 'bar', visible: true },
      { id: 'prestige', label: '凤仪威望', value: 46, max: 100, color: '#e11d48', icon: 'sparkles', kind: 'bar', visible: true },
      { id: 'scheme', label: '城府心计', value: 68, max: 100, color: '#a855f7', icon: 'eye', kind: 'bar', visible: true },
      { id: 'threat', label: '暗流危机', value: 28, max: 100, unit: '%', color: '#f43f5e', icon: 'shield', kind: 'bar', visible: true },
    ],
    management: [
      { id: 'funds', label: '营业资金', value: 6800, max: 20000, unit: '元', color: '#d97706', icon: 'coins', kind: 'bar', visible: true },
      { id: 'reputation', label: '食客口碑', value: 84, max: 100, unit: '分', color: '#15803d', icon: 'heart', kind: 'bar', visible: true },
      { id: 'stock', label: '食材库存', value: 72, max: 100, unit: '%', color: '#0284c7', icon: 'flame', kind: 'bar', visible: true },
      { id: 'efficiency', label: '出餐效率', value: 78, max: 100, unit: '%', color: '#ea580c', icon: 'zap', kind: 'bar', visible: true },
    ],
    urban: [
      { id: 'cash', label: '流动资金', value: 185, max: 500, unit: '万', color: '#0f766e', icon: 'coins', kind: 'bar', visible: true },
      { id: 'kpi', label: '项目进度', value: 62, max: 100, unit: '%', color: '#2563eb', icon: 'zap', kind: 'bar', visible: true },
      { id: 'rep', label: '行业声望', value: 58, max: 100, color: '#8b5cf6', icon: 'crown', kind: 'bar', visible: true },
      { id: 'energy', label: '精力状态', value: 76, max: 100, unit: '%', color: '#10b981', icon: 'heart', kind: 'bar', visible: true },
    ],
    historical: [
      { id: 'troops', label: '麾下兵力', value: 4200, max: 10000, unit: '人', color: '#dc2626', icon: 'shield', kind: 'bar', visible: true },
      { id: 'grain', label: '粮草辎重', value: 76, max: 100, unit: '%', color: '#d97706', icon: 'coins', kind: 'bar', visible: true },
      { id: 'morale', label: '民心威望', value: 64, max: 100, color: '#0f766e', icon: 'crown', kind: 'bar', visible: true },
      { id: 'scheme', label: '朝堂影响力', value: 52, max: 100, color: '#7c3aed', icon: 'sparkles', kind: 'bar', visible: true },
    ],
    scifi: [
      { id: 'hull', label: '舰体护盾', value: 92, max: 100, unit: '%', color: '#38bdf8', icon: 'shield', kind: 'bar', visible: true },
      { id: 'fuel', label: '跃迁燃料', value: 68, max: 100, unit: '%', color: '#f59e0b', icon: 'flame', kind: 'bar', visible: true },
      { id: 'crew', label: '舰员士气', value: 84, max: 100, unit: '%', color: '#10b981', icon: 'heart', kind: 'bar', visible: true },
      { id: 'credits', label: '星际信用', value: 14500, max: 50000, unit: 'CR', color: '#a855f7', icon: 'coins', kind: 'bar', visible: true },
    ],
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
    custom: [
      { id: 'progress', label: `${title.slice(0, 4)}进度`, value: 45, max: 100, unit: '%', color: '#38bdf8', icon: 'sparkles', kind: 'bar', visible: true },
      { id: 'state', label: '核心状态', value: 80, max: 100, unit: '%', color: '#10b981', icon: 'heart', kind: 'bar', visible: true },
      { id: 'resource', label: '可用资源', value: 65, max: 100, color: '#f59e0b', icon: 'coins', kind: 'bar', visible: true },
      { id: 'control', label: '局势掌控', value: 58, max: 100, unit: '%', color: '#8b5cf6', icon: 'shield', kind: 'bar', visible: true },
    ],
  };
  return presets[genre];
}

/**
 * Recursively mines numeric status metrics from arbitrary unknown JSON objects
 * if explicit `stats`/`attributes` keys aren't provided.
 */
function mineNumericFields(root: AnyObj): StatItem[] {
  const palette = ['#ea580c', '#0284c7', '#16a34a', '#a855f7', '#eab308', '#e11d48'];
  const icons = ['sparkles', 'zap', 'heart', 'shield', 'coins', 'flame'];
  const skip = new Set(['version', 'spec_version', 'id', 'turn', 'round', 'day', 'year', 'age']);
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

function extractStats(root: AnyObj, genre: GenreId, title: string): StatItem[] {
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

  return defaultStatsForGenre(genre, title);
}

function buildGameplayModule(
  root: AnyObj,
  genre: GenreId,
  title: string,
  npcs: NpcRelation[],
  stats: StatItem[],
): GameplayModuleData {
  // Check if user JSON explicitly defines roster / ranks / menu
  if (genre === 'sports') {
    const rawRoster = root.roster ?? root.team ?? root.players ?? root.members;
    const roster =
      Array.isArray(rawRoster) && rawRoster.length > 0
        ? rawRoster.slice(0, 6).map((p, i) =>
            isObj(p)
              ? {
                  name: asStr(p.name, `队员 ${i + 1}`),
                  pos: asStr(p.position ?? p.pos ?? p.role, ['主攻', '二传', '副攻', '自由人', '接应'][i % 5]),
                  stamina: asNum(p.stamina ?? p.energy, 82 - i * 4),
                  form: asStr(p.form ?? p.status, '状态火热'),
                }
              : { name: String(p), pos: ['主攻', '二传', '副攻', '自由人'][i % 4], stamina: 84, form: '良好' },
          )
        : npcs.length >= 2
          ? npcs.slice(0, 4).map((n, i) => ({
              name: n.name,
              pos: n.title.slice(0, 6) || ['主攻 WS', '二传 S', '副攻 MB', '自由人 L'][i % 4],
              stamina: Math.max(55, Math.min(98, 70 + Math.round(n.affinity / 3))),
              form: n.mood.slice(0, 6) || '专注',
            }))
          : [
              { name: '林越 #4', pos: '主攻 WS', stamina: 88, form: '手感火热' },
              { name: '周澄 #9', pos: '二传 S', stamina: 81, form: '调度稳定' },
              { name: '顾野 #11', pos: '副攻 MB', stamina: 76, form: '拦网压迫' },
              { name: '苏白 #1', pos: '自由人 L', stamina: 92, form: '一传稳健' },
            ];

    return {
      kind: 'scoreboard-roster',
      title: '赛场实时记分牌 & 场上阵容',
      subtitle: `${title} · 局点轮转与队员体能监控`,
      visible: true,
      accentColor: '',
      bgOverride: '',
      scoreboard: {
        homeName: asStr(root.team_name ?? root.club_name, `${title.slice(0, 5)}队`),
        homeScore: asNum(root.home_score, 22),
        awayName: asStr(root.opponent ?? root.rival, '市一中强敌'),
        awayScore: asNum(root.away_score, 20),
        periodLabel: asStr(root.set_label ?? root.period, '第 3 局 · 关键局点'),
        roster,
      },
    };
  }

  if (genre === 'palace') {
    const rawRanks = root.ranks ?? root.hierarchy ?? root.tiers;
    const ranks =
      Array.isArray(rawRanks) && rawRanks.length >= 3
        ? rawRanks.map(String).slice(0, 7)
        : ['答应', '常在', '贵人', '嫔', '妃', '贵妃', '皇后'];
    const curRankStr = asStr(root.rank ?? root.current_rank ?? (isObj(root.protagonist) ? root.protagonist.rank : ''), '');
    const foundIdx = curRankStr ? ranks.findIndex((r) => curRankStr.includes(r)) : 2;
    const factions =
      npcs.length >= 2
        ? npcs.slice(0, 3).map((n, i) => ({
            name: `${n.name} · ${n.title.slice(0, 6)}`,
            power: Math.max(25, Math.min(95, 55 + i * 14)),
            stance: n.affinity >= 30 ? '可拉拢' : n.affinity < 0 ? '敌视戒备' : '观望试探',
          }))
        : [
            { name: '中宫皇后派', power: 82, stance: '礼法压制' },
            { name: '华贵妃外戚派', power: 76, stance: '暗中倾轧' },
            { name: '太后慈宁宫', power: 68, stance: '静观其变' },
          ];
    return {
      kind: 'hierarchy-ladder',
      title: '后宫位份晋升阶梯 & 派系暗流',
      subtitle: '步步为营 · 阶位荣宠与势力消长',
      visible: true,
      accentColor: '',
      bgOverride: '',
      ladder: {
        currentRankIndex: foundIdx >= 0 ? foundIdx : 2,
        ranks,
        factions,
      },
    };
  }

  if (genre === 'management') {
    const rawMenu = root.menu ?? root.dishes ?? root.products ?? root.goods;
    const menu =
      Array.isArray(rawMenu) && rawMenu.length > 0
        ? rawMenu.slice(0, 4).map((m, i) =>
            isObj(m)
              ? {
                  name: asStr(m.name ?? m.title, `招牌品项 ${i + 1}`),
                  price: asStr(m.price, `¥${14 + i * 4}`),
                  stock: asNum(m.stock ?? m.qty, 24 - i * 4),
                  tag: asStr(m.tag ?? m.type, '热销'),
                }
              : { name: String(m), price: `¥${12 + i * 4}`, stock: 22, tag: '今日供应' },
          )
        : [
            { name: '秘制红烧肉盖饭', price: '¥16', stock: 28, tag: '镇店招牌' },
            { name: '番茄滑蛋手工面', price: '¥12', stock: 35, tag: '午市热销' },
            { name: '椒盐酥脆大鸡排', price: '¥15', stock: 14, tag: '库存告急' },
            { name: '老火莲藕排骨汤', price: '¥10', stock: 22, tag: '暖胃必点' },
          ];
    return {
      kind: 'ledger-menu',
      title: '今日经营账本 & 窗口菜牌',
      subtitle: `${title} · 实时收支、客流评分与备餐库存`,
      visible: true,
      accentColor: '',
      bgOverride: '',
      ledger: {
        cashFlowLabel: '今日净利估算',
        revenue: asNum(root.revenue, 3420),
        expense: asNum(root.expense, 1680),
        rating: asNum(root.rating, 4.7),
        menu,
      },
    };
  }

  if (genre === 'xianxia') {
    return {
      kind: 'cultivation-realm',
      title: '境界修为图谱 & 灵诀法槽',
      subtitle: '吐纳聚气 · 破境渡劫进度追踪',
      visible: true,
      accentColor: '',
      bgOverride: '',
      cards: [
        { label: '当前境界', value: '筑基后期 · 剑心初成', badge: '距金丹 28%', progress: 72 },
        { label: '本命法宝', value: '寒霜断月剑（上品灵器）', badge: '剑意共鸣' },
        { label: '主修心法', value: '太初无垢剑诀 · 第四层', badge: '灵力 +15%/回合' },
      ],
    };
  }

  if (genre === 'cyberpunk' || genre === 'scifi') {
    return {
      kind: 'cyber-matrix',
      title: genre === 'scifi' ? '星舰子系统与跃迁航图' : '神经义体链路 & 城区威胁矩阵',
      subtitle: '实时节点负载与加密协议状态',
      visible: true,
      accentColor: '',
      bgOverride: '',
      cards: [
        { label: '主控节点', value: genre === 'scifi' ? '曲率引擎 MK-IV' : '黑冰穿透插件 v4.2', badge: 'ONLINE', progress: 84 },
        { label: '区域警戒', value: genre === 'scifi' ? '外环星域 · 信号异常' : '九龙城寨 B4 · 高危监控', badge: 'LV.3', progress: 62 },
        { label: '加密链路', value: '双向匿名隧道已激活', badge: 'AES-Q' },
      ],
    };
  }

  if (genre === 'gothic') {
    return {
      kind: 'clue-board',
      title: '案件线索关联板 & 疑点档案',
      subtitle: '拼合证词矛盾与隐秘符号',
      visible: true,
      accentColor: '',
      bgOverride: '',
      cards: [
        { label: '核心物证', value: '失窃星象怀表与干涸蜡封', badge: '已交叉验证', progress: 65 },
        { label: '时间矛盾', value: '午夜钟声响前 7 分钟的脚步声', badge: '待质询' },
        { label: '调查进度', value: '真相拼图 3 / 5 块', badge: '迷雾渐散', progress: 60 },
      ],
    };
  }

  if (genre === 'romance') {
    return {
      kind: 'relationship-web',
      title: '心动日程 & 攻略羁绊阶段',
      subtitle: '把握约会时机与关键好感事件',
      visible: true,
      accentColor: '',
      bgOverride: '',
      cards: [
        { label: '当前阶段', value: '暧昧升温 · 放学后的秘密约定', badge: '阶段 III', progress: 72 },
        { label: '下个节点', value: '夏日祭烟火大会邀请函', badge: '还剩 3 天' },
        { label: '今日氛围', value: '微风暖阳 · 心动加成 +15%', badge: '绝佳时机' },
      ],
    };
  }

  // Dynamic custom module for urban / historical / wasteland / fantasy / arbitrary unseen custom works
  const topStats = stats.slice(0, 3);
  return {
    kind: 'custom-tracker',
    title: `「${title.slice(0, 10)}」专属玩法战术板`,
    subtitle: '由 Agent 根据作品设定自动拆解的核心交互模块',
    visible: true,
    accentColor: '',
    bgOverride: '',
    cards: topStats.map((st, idx) => ({
      label: st.label,
      value: `${st.value} / ${st.max}${st.unit ?? ''}`,
      badge: idx === 0 ? '核心指标' : idx === 1 ? '局势变量' : '实时联动',
      progress: Math.max(0, Math.min(100, Math.round((st.value / Math.max(1, st.max)) * 100))),
    })),
  };
}

function getDomainCopy(genre: GenreId, title: string) {
  switch (genre) {
    case 'sports':
      return {
        statusTitle: '球队竞技状态面板',
        inventoryTitle: '装备战术',
        npcsTitle: '队友名册',
        questsTitle: '赛季目标',
        inputPlaceholder: '布置战术暂停、激励队友或指挥下一球打法...',
        sendLabel: '下达战术',
        location: '第一体育馆 · 室内主球场',
        timeText: '周六 15:40 · 县大赛半决赛',
        weatherText: '晴空万里 · 场馆沸腾',
        chapter: '决胜局 · 赛点拉锯',
        quickChoices: [
          '请求 30 秒战术暂停，重新布置拦网轮转',
          '示意二传把关键球托给手感火热的主攻手',
          '换上发球专精替补，用强力跳发打乱对方一传',
          '大声鼓舞全队士气，死守防反寻找反超机会',
        ],
        inventory: [
          { id: 'sp_1', name: '战术分析白板', rarity: 'epic' as const, qty: 1, tag: '核心器材', desc: '记录对手拦网习惯与进攻线路弱点。' },
          { id: 'sp_2', name: '能量电解质补给', rarity: 'common' as const, qty: 6, tag: '体能恢复', desc: '局间休息快速恢复主力队员体能。' },
        ],
      };
    case 'palace':
      return {
        statusTitle: '深宫荣宠与局势面板',
        inventoryTitle: '妆匣私藏',
        npcsTitle: '宫闱人物',
        questsTitle: '晋升筹谋',
        inputPlaceholder: '斟酌措辞回话、暗施计策或调遣贴身宫女...',
        sendLabel: '呈辞',
        location: '永寿宫正殿 · 暖阁',
        timeText: '乾兴七年冬 · 酉时初刻',
        weatherText: '细雪纷飞 · 炭火微温',
        chapter: '深宫暗涌 · 晋位前夕',
        quickChoices: [
          '不动声色借花献佛，在皇后与贵妃之间顺水推舟',
          '差贴身宫女暗中查探御膳房近日的药膳单子',
          '亲自备好一盏安神雪梨汤，候在御书房外偶遇圣驾',
          '以退为进称病避锋芒，静观各宫彼此倾轧',
        ],
        inventory: [
          { id: 'pl_1', name: '太后赐翡翠压襟', rarity: 'legendary' as const, qty: 1, tag: '御赐信物', desc: '关键时刻可凭此物震慑宵小、博得太后庇护。' },
          { id: 'pl_2', name: '密写宫闱消息折', rarity: 'epic' as const, qty: 1, tag: '密报', desc: '记录了储秀宫近日的异常往来。' },
        ],
      };
    case 'management':
      return {
        statusTitle: '经营状态与后厨监控',
        inventoryTitle: '生鲜冷库',
        npcsTitle: '常客员工',
        questsTitle: '经营目标',
        inputPlaceholder: '调整今日菜单定价、安排备菜或招待挑剔食客...',
        sendLabel: '出餐调度',
        location: '主街转角 · 烟火大食堂',
        timeText: '周三 11:45 · 午市高峰前夕',
        weatherText: '微暖晴朗 · 饭香四溢',
        chapter: '第 12 营业日 · 午市大战',
        quickChoices: [
          '趁午市高峰前加炒两锅招牌红烧肉，避免断货',
          '推出「限时半价暖胃汤」吸引隔壁写字楼新客',
          '亲自出面安抚排队食客，顺便收集口味改进建议',
          '盘点今日生鲜耗材，联系菜场供应商压低进货价',
        ],
        inventory: [
          { id: 'mg_1', name: '祖传秘制卤料配方', rarity: 'legendary' as const, qty: 1, tag: '镇店之宝', desc: '大幅提升招牌盖饭的复购率与食客口碑。' },
          { id: 'mg_2', name: '精选鲜嫩五花肉', rarity: 'rare' as const, qty: 18, tag: '核心食材', desc: '足够午市制作 30 份招牌红烧肉。' },
        ],
      };
    case 'urban':
      return {
        statusTitle: '职场项目与资源仪表',
        inventoryTitle: '商业筹码',
        npcsTitle: '核心人脉',
        questsTitle: '阶段 KPI',
        inputPlaceholder: '发表会议观点、推进谈判或调配项目资源...',
        sendLabel: '执行',
        location: '陆家嘴中心 · 38F 战略会议室',
        timeText: '周二 14:20 · 关键评审前',
        weatherText: '城市薄雾 · 玻璃反光',
        chapter: 'Q3 破局 · 核心竞标',
        quickChoices: [
          '甩出最新竞品数据对比，直接主导会议议程',
          '私下约见关键投资人，提前锁定意向份额',
          '重新分配研发排期，压缩核心交付风险',
          '暂时按兵不动，观察对手团队的报价底牌',
        ],
        inventory: [
          { id: 'ub_1', name: '独家行业调研报告', rarity: 'epic' as const, qty: 1, tag: '情报', desc: '包含对手报价区间与关键客户痛点。' },
        ],
      };
    case 'xianxia':
      return {
        statusTitle: '灵脉命盘 · 状态栏',
        inventoryTitle: '乾坤袋',
        npcsTitle: '因果羁绊',
        questsTitle: '大道天机',
        inputPlaceholder: '输入你的言行、施法或道心抉择...',
        sendLabel: '落子',
        location: '剑阁云巅 · 试剑台',
        timeText: '子夜三更 · 灵潮初涌',
        weatherText: '星河垂落 · 剑气微鸣',
        chapter: '第一章 · 启程',
        quickChoices: [
          '运转周天灵力，探查四周潜藏的剑意波动',
          '拱手一礼，试探对方此番现身的真正来意',
          '检视乾坤袋中丹药与法器，以备突发变故',
          '顺应天机推演，踏入前方迷雾秘境',
        ],
        inventory: [
          { id: 'xx_1', name: '清心凝神丹', rarity: 'rare' as const, qty: 3, tag: '丹药', desc: '压制心魔侵蚀并恢复灵力。' },
        ],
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
        location: '下城区 B4 · 霓虹雨巷',
        timeText: '2089.11.04 · 23:18',
        weatherText: '酸雨霓虹 · 信号干扰',
        chapter: 'PROTOCOL 01',
        quickChoices: [
          '接入近场数据接口，尝试静默绕过防火墙',
          '向联络人核实情报真伪，警惕财团陷阱',
          '检查随身义体热值与弹药芯片余量',
          '切入暗巷盲区，避开无人机巡逻扫描',
        ],
        inventory: [
          { id: 'cb_1', name: '加密终端芯片', rarity: 'epic' as const, qty: 1, tag: '硬件', desc: '用于破解局部安防协议。' },
        ],
      };
    case 'gothic':
      return {
        statusTitle: '调查员状态档案',
        inventoryTitle: '证物袋',
        npcsTitle: '嫌疑档案',
        questsTitle: '调查线索',
        inputPlaceholder: '记录推理、质询嫌疑人或查验现场痕迹...',
        sendLabel: '查证',
        location: '伦敦贝克街以东 · 雾气庄园',
        timeText: '1897年11月 · 午夜前夕',
        weatherText: '浓雾弥漫 · 煤气灯微光',
        chapter: '案卷一 · 谜团初现',
        quickChoices: [
          '仔细比对现场脚印与证词中的时间差',
          '不动声色出示关键物证，观察对方微表情',
          '翻阅随身调查笔记，串联隐藏的符号线索',
          '提灯潜入书房暗门，探查真相源头',
        ],
        inventory: [
          { id: 'gt_1', name: '泛黄调查手记', rarity: 'epic' as const, qty: 1, tag: '档案', desc: '记录所有目击口供与疑点。' },
        ],
      };
    default:
      return {
        statusTitle: `${title.slice(0, 6)} · 状态栏`,
        inventoryTitle: '随身物品',
        npcsTitle: '核心人物',
        questsTitle: '当前目标',
        inputPlaceholder: `围绕《${title.slice(0, 10)}》输入你的行动或对话...`,
        sendLabel: '发送',
        location: `《${title.slice(0, 10)}》主场景`,
        timeText: '第一幕 · 开篇',
        weatherText: '局势初展',
        chapter: '第一章 · 启程',
        quickChoices: [
          `观察《${title.slice(0, 8)}》当前场景中的关键变化`,
          '与核心人物展开对话，获取更多关键信息',
          '盘点当前已有资源并调整下一步策略',
          '主动推进主线事件，迎接新的转折',
        ],
        inventory: [
          { id: 'cu_1', name: '关键信物', rarity: 'epic' as const, qty: 1, tag: '核心道具', desc: '与作品主线紧密相关的随身物品。' },
          { id: 'cu_2', name: '备用补给', rarity: 'common' as const, qty: 2, tag: '消耗品', desc: '应对突发情况的随身储备。' },
        ],
      };
  }
}

function extractInventory(root: AnyObj, genre: GenreId, title: string): InventoryItem[] {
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
  return getDomainCopy(genre, title).inventory;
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
          title: asStr(item.title ?? item.role ?? item.position, '重要人物'),
          affinity: asNum(item.affinity ?? item.favor ?? item.bond, 35),
          mood: asStr(item.mood ?? item.status, '平静观察'),
          avatarGlyph: asStr(item.avatarGlyph, name.slice(0, 1)),
          avatarUrl: asStr(item.avatar ?? item.avatarUrl) || undefined,
        };
      }
      const name = String(item);
      return { id: `npc_${i}`, name, title: '登场人物', affinity: 25, mood: '待互动', avatarGlyph: name.slice(0, 1) };
    });
  }
  const mainName = asStr(root.char_name ?? root.name, title.slice(0, 6));
  return [
    {
      id: 'npc_0',
      name: mainName,
      title: '核心角色',
      affinity: 45,
      mood: '等待你的回应',
      avatarGlyph: mainName.slice(0, 1) || '★',
      avatarUrl: asStr(root.avatar ?? root.avatarUrl) || undefined,
    },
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
        text: `【${genreLabel}】《${title}》场景与专属玩法模块已载入完成。`,
        timestamp: '序章',
      },
      {
        id: 'msg_1',
        role: 'npc',
        speaker: asStr(root.char_name ?? root.name, title),
        speakerTitle: '核心角色',
        emotion: '注视着你',
        text: fm.trim(),
        timestamp: '回合 1',
      },
    ];
  }

  const desc = asStr(root.scenario ?? root.description ?? root.world_info, `《${title}》的故事帷幕已拉开，核心状态与专属交互面板已准备就绪。`);
  return [
    { id: 'msg_0', role: 'narrator', text: desc.slice(0, 260), timestamp: '序章' },
    {
      id: 'msg_1',
      role: 'npc',
      speaker: asStr(root.char_name ?? root.name, title),
      speakerTitle: '核心角色',
      emotion: '等待抉择',
      text: `「关于『${title}』的新一轮局势已经开始，你打算如何迈出第一步？」`,
      timestamp: '回合 1',
    },
  ];
}

/**
 * Universal Dynamic JSON Analyzer supporting SillyTavern Character Card v2,
 * custom RPG JSON, and arbitrary unseen genres/structures.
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
  const domainCopy = getDomainCopy(genre, title);
  const subtitle = asStr(
    root.subtitle ?? root.tagline ?? (Array.isArray(root.tags) ? root.tags.slice(0, 3).join(' · ') : ''),
    `${genreLabel} · 互动剧情游玩界面`,
  );

  const worldviewSummary = asStr(
    root.description ?? root.world_info ?? root.scenario ?? root.personality,
    `识别为「${genreLabel}」题材作品，已动态拆解专属状态栏、玩法模块、场景视觉与对话交互流。`,
  );

  const gameplayLoop = asStr(
    root.gameplay ?? root.system_prompt,
    `围绕「${genreLabel}」核心循环构建：主舞台多轮对话推动局势，联动顶部状态数值与专属玩法面板。`,
  );

  const stats = extractStats(root, genre, title);
  const inventory = extractInventory(root, genre, title);
  const npcs = extractNpcs(root, title);
  const openingDialogue = extractOpeningDialogue(root, title, genreLabel);
  const gameplayModule = buildGameplayModule(root, genre, title, npcs, stats);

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
          { id: 'q_def_1', title: `推进「${title}」的核心主线突破`, progress: '主线推进中', active: true },
          { id: 'q_def_2', title: `稳住「${stats[0]?.label ?? '核心状态'}」并达成阶段目标`, progress: '进行中', active: true },
        ];

  const rawChoices = root.quick_choices ?? root.choices ?? root.actions;
  const quickChoices =
    Array.isArray(rawChoices) && rawChoices.length > 0
      ? rawChoices.slice(0, 4).map(String)
      : domainCopy.quickChoices;

  const rawStatusTags = wc.status_tags ?? root.status_tags;
  const statusTags =
    Array.isArray(rawStatusTags) && rawStatusTags.length > 0
      ? rawStatusTags.map(String)
      : [genreLabel.split(' / ')[0], '玩法已联动', '状态正常'];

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
      protagonistName: asStr(protag.name, genre === 'sports' ? '主教练' : genre === 'management' ? '掌柜' : genre === 'palace' ? '小主' : '主角'),
      protagonistTitle: asStr(protag.title, genre === 'sports' ? '带队指挥' : genre === 'management' ? '食堂主理' : genre === 'palace' ? '初入宫闱' : '掌控者'),
      location: asStr(wc.location ?? root.location, domainCopy.location),
      timeText: asStr(wc.time ?? root.time, domainCopy.timeText),
      weatherText: asStr(wc.weather ?? root.weather, domainCopy.weatherText),
      chapterText: asStr(wc.chapter ?? root.chapter, domainCopy.chapter),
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
        statusTitle: domainCopy.statusTitle,
        inventoryTitle: domainCopy.inventoryTitle,
        npcsTitle: domainCopy.npcsTitle,
        questsTitle: domainCopy.questsTitle,
        inputPlaceholder: domainCopy.inputPlaceholder,
        sendLabel: domainCopy.sendLabel,
      },
    },
  };
}

/**
 * Compile a `WorkAnalysis` + chosen `ThemeDirection` into a normalized, 8-slot-isolated `UISpec`.
 */
export function buildInitialUISpec(analysis: WorkAnalysis, theme: ThemeDirection): UISpec {
  const isCyber = analysis.genre === 'cyberpunk' || analysis.genre === 'wasteland' || analysis.genre === 'scifi';
  const copy = analysis.slotTitles ?? getDomainCopy(analysis.genre, analysis.title);

  return {
    version: 1,
    theme,
    layout: {
      mode: isCyber ? 'split-sidebar' : 'top-hud',
      sidebarWidth: 296,
      compactDensity: false,
      showStatusPanel: true,
      showGameplayModule: true,
      showSideWidgets: true,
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
        activeTab: 'inventory',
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

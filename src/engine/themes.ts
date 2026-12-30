import type {
  DialogueStyle,
  GenreId,
  OrnamentStyle,
  SceneArtKind,
  StatVisualStyle,
  SurfaceTexture,
  ThemeDirection,
} from '../types';

export const THEME_LIBRARY: ThemeDirection[] = [
  // ---- XIANXIA / EASTERN ----
  {
    id: 'xianxia-gilded-obsidian',
    name: '玄金古卷 · 暗金剑阁',
    subtitle: '黑曜宣纸 × 鎏金云纹 × 篆印卷轴',
    tagline: '沉稳厚重的玄幻修真质感，金箔边框与暗纹宣纸衬托剑意庄严',
    genreFit: ['xianxia', 'fantasy', 'historical'],
    texture: 'gilded-obsidian',
    ornament: 'cloud-scroll',
    sceneArt: 'xianxia-peaks',
    dialogueStyle: 'rpg-frame',
    statStyle: 'segmented',
    fontDisplay: '"Noto Serif SC", "Cinzel", Georgia, serif',
    fontBody: '"Noto Serif SC", "Noto Sans SC", serif',
    fontMono: '"JetBrains Mono", Consolas, monospace',
    palette: {
      bg: '#0c0b09',
      bgSecondary: '#15120e',
      surface: 'rgba(24, 20, 15, 0.92)',
      surfaceElevated: 'rgba(34, 28, 20, 0.95)',
      border: 'rgba(212, 175, 55, 0.28)',
      borderStrong: 'rgba(212, 175, 55, 0.62)',
      text: '#f3ead8',
      textMuted: '#a89a82',
      accent: '#d4af37',
      accentSoft: 'rgba(212, 175, 55, 0.14)',
      accentSecondary: '#c84b31',
      danger: '#dc2626',
      success: '#10b981',
      playerBubble: 'rgba(212, 175, 55, 0.13)',
      npcBubble: 'rgba(28, 23, 17, 0.95)',
    },
    radius: 6,
    glowStrength: 0.45,
  },
  {
    id: 'xianxia-celadon-ink',
    name: '青瓷水墨 · 烟雨山河',
    subtitle: '宣纸素绢 × 远山青黛 × 朱砂印章',
    tagline: '高雅明朗的宋代美学亮色界面，留白通透，阅读长剧情极度舒适',
    genreFit: ['xianxia', 'historical', 'palace'],
    texture: 'celadon-silk',
    ornament: 'cloud-scroll',
    sceneArt: 'xianxia-peaks',
    dialogueStyle: 'script-scroll',
    statStyle: 'bar',
    fontDisplay: '"Noto Serif SC", Georgia, serif',
    fontBody: '"Noto Serif SC", "Noto Sans SC", serif',
    fontMono: '"JetBrains Mono", Consolas, monospace',
    palette: {
      bg: '#efeadd',
      bgSecondary: '#e5dfd0',
      surface: 'rgba(250, 247, 239, 0.94)',
      surfaceElevated: '#fffdf8',
      border: 'rgba(46, 89, 85, 0.22)',
      borderStrong: 'rgba(46, 89, 85, 0.55)',
      text: '#232826',
      textMuted: '#5f6c68',
      accent: '#2c6e68',
      accentSoft: 'rgba(44, 110, 104, 0.11)',
      accentSecondary: '#b83b32',
      danger: '#c0392b',
      success: '#2d7a5e',
      playerBubble: 'rgba(44, 110, 104, 0.10)',
      npcBubble: 'rgba(255, 253, 248, 0.96)',
    },
    radius: 8,
    glowStrength: 0.15,
  },
  {
    id: 'xianxia-crimson-lacquer',
    name: '赤霄丹霞 · 秘境朱漆',
    subtitle: '朱漆宫墙 × 琥珀流光 × 灵符棱框',
    tagline: '浓郁炙热的古风张力，朱砂赤金对比凸显渡劫斗法与朝堂交锋气势',
    genreFit: ['xianxia', 'palace', 'historical'],
    texture: 'crimson-lacquer',
    ornament: 'rune-diamond',
    sceneArt: 'palace-pavilion',
    dialogueStyle: 'rpg-frame',
    statStyle: 'pill',
    fontDisplay: '"Noto Serif SC", "Cinzel", serif',
    fontBody: '"Noto Sans SC", sans-serif',
    fontMono: '"JetBrains Mono", Consolas, monospace',
    palette: {
      bg: '#16090b',
      bgSecondary: '#220e12',
      surface: 'rgba(34, 14, 18, 0.92)',
      surfaceElevated: 'rgba(48, 20, 25, 0.96)',
      border: 'rgba(245, 158, 11, 0.28)',
      borderStrong: 'rgba(239, 68, 68, 0.65)',
      text: '#fdeee8',
      textMuted: '#c2999b',
      accent: '#f59e0b',
      accentSoft: 'rgba(245, 158, 11, 0.15)',
      accentSecondary: '#ef4444',
      danger: '#f87171',
      success: '#34d399',
      playerBubble: 'rgba(239, 68, 68, 0.16)',
      npcBubble: 'rgba(40, 16, 21, 0.95)',
    },
    radius: 10,
    glowStrength: 0.6,
  },

  // ---- SPORTS / CAMPUS ATHLETICS ----
  {
    id: 'sports-court-sunset',
    name: '橘阳球馆 · 热血木地板',
    subtitle: '体育馆暖光 × 球场标线 × 活力计分板',
    tagline: '明快燃向的校园体育竞技界面，暖橘与深海军蓝还原球场汗水与高光时刻',
    genreFit: ['sports'],
    texture: 'sports-court',
    ornament: 'minimal-hairline',
    sceneArt: 'sports-court',
    dialogueStyle: 'chat-bubble',
    statStyle: 'segmented',
    fontDisplay: '"Noto Sans SC", system-ui, sans-serif',
    fontBody: '"Noto Sans SC", system-ui, sans-serif',
    fontMono: '"JetBrains Mono", Consolas, monospace',
    palette: {
      bg: '#f7f3eb',
      bgSecondary: '#ede5d5',
      surface: 'rgba(255, 253, 249, 0.94)',
      surfaceElevated: '#ffffff',
      border: 'rgba(234, 88, 12, 0.24)',
      borderStrong: 'rgba(30, 58, 138, 0.55)',
      text: '#1c2434',
      textMuted: '#5a667d',
      accent: '#ea580c',
      accentSoft: 'rgba(234, 88, 12, 0.11)',
      accentSecondary: '#1d4ed8',
      danger: '#dc2626',
      success: '#16a34a',
      playerBubble: 'rgba(234, 88, 12, 0.11)',
      npcBubble: '#ffffff',
    },
    radius: 12,
    glowStrength: 0.2,
  },
  {
    id: 'sports-tactical-navy',
    name: '绀青赛场 · 教练战术板',
    subtitle: '深蓝场馆 × 荧光青白 × 专业数据面板',
    tagline: '高对比竞技战术室风格，比分、轮转站位与体能曲线一目了然',
    genreFit: ['sports', 'urban'],
    texture: 'tactical-grid',
    ornament: 'cyber-brackets',
    sceneArt: 'sports-court',
    dialogueStyle: 'rpg-frame',
    statStyle: 'bar',
    fontDisplay: '"Noto Sans SC", "JetBrains Mono", sans-serif',
    fontBody: '"Noto Sans SC", sans-serif',
    fontMono: '"JetBrains Mono", Consolas, monospace',
    palette: {
      bg: '#0a1628',
      bgSecondary: '#10203a',
      surface: 'rgba(16, 33, 60, 0.92)',
      surfaceElevated: 'rgba(22, 44, 78, 0.96)',
      border: 'rgba(56, 189, 248, 0.28)',
      borderStrong: 'rgba(249, 115, 22, 0.65)',
      text: '#f0f7ff',
      textMuted: '#94b2d4',
      accent: '#f97316',
      accentSoft: 'rgba(249, 115, 22, 0.15)',
      accentSecondary: '#38bdf8',
      danger: '#ef4444',
      success: '#22c55e',
      playerBubble: 'rgba(249, 115, 22, 0.16)',
      npcBubble: 'rgba(18, 36, 66, 0.95)',
    },
    radius: 8,
    glowStrength: 0.45,
  },

  // ---- IMPERIAL PALACE / HAREM COURT ----
  {
    id: 'palace-imperial-gold',
    name: '朱墙凤仪 · 宫廷织锦',
    subtitle: '宫墙绛红 × 鎏金织锦 × 琉璃飞檐',
    tagline: '雍容华贵的清宫/古风后宫权谋界面，位份阶梯与派系暗流尽收眼底',
    genreFit: ['palace', 'historical'],
    texture: 'imperial-brocade',
    ornament: 'cloud-scroll',
    sceneArt: 'palace-pavilion',
    dialogueStyle: 'script-scroll',
    statStyle: 'bar',
    fontDisplay: '"Noto Serif SC", Georgia, serif',
    fontBody: '"Noto Serif SC", "Noto Sans SC", serif',
    fontMono: '"JetBrains Mono", Consolas, monospace',
    palette: {
      bg: '#1c0c10',
      bgSecondary: '#2a1117',
      surface: 'rgba(42, 17, 23, 0.93)',
      surfaceElevated: 'rgba(56, 23, 31, 0.96)',
      border: 'rgba(234, 179, 8, 0.30)',
      borderStrong: 'rgba(234, 179, 8, 0.68)',
      text: '#fdf2e9',
      textMuted: '#cba6a8',
      accent: '#eab308',
      accentSoft: 'rgba(234, 179, 8, 0.14)',
      accentSecondary: '#e11d48',
      danger: '#f43f5e',
      success: '#10b981',
      playerBubble: 'rgba(234, 179, 8, 0.13)',
      npcBubble: 'rgba(48, 20, 27, 0.96)',
    },
    radius: 8,
    glowStrength: 0.35,
  },
  {
    id: 'palace-jade-silk',
    name: '翠玉长信 · 宫廷素锦',
    subtitle: '月白绫罗 × 翡翠玉佩 × 朱批印记',
    tagline: '清丽雅致的亮色宫廷手卷风格，暗藏机锋的工笔质感',
    genreFit: ['palace', 'xianxia'],
    texture: 'celadon-silk',
    ornament: 'victorian-filigree',
    sceneArt: 'palace-pavilion',
    dialogueStyle: 'script-scroll',
    statStyle: 'pill',
    fontDisplay: '"Noto Serif SC", serif',
    fontBody: '"Noto Serif SC", serif',
    fontMono: '"JetBrains Mono", Consolas, monospace',
    palette: {
      bg: '#f4efe6',
      bgSecondary: '#eae1d2',
      surface: 'rgba(253, 250, 244, 0.95)',
      surfaceElevated: '#fffdf9',
      border: 'rgba(153, 27, 27, 0.22)',
      borderStrong: 'rgba(153, 27, 27, 0.52)',
      text: '#291f1d',
      textMuted: '#735e59',
      accent: '#991b1b',
      accentSoft: 'rgba(153, 27, 27, 0.10)',
      accentSecondary: '#0f766e',
      danger: '#dc2626',
      success: '#0f766e',
      playerBubble: 'rgba(153, 27, 27, 0.09)',
      npcBubble: '#fffdf9',
    },
    radius: 10,
    glowStrength: 0.1,
  },

  // ---- MANAGEMENT / BISTRO / CANTEEN ----
  {
    id: 'management-warm-bistro',
    name: '烟火食肆 · 暖木手账',
    subtitle: '暖橡木纹 × 焦糖看板 × 账本菜牌',
    tagline: '治愈温馨的食堂与小店经营界面，收支账本、今日菜牌与口碑星级一目了然',
    genreFit: ['management'],
    texture: 'bistro-warm',
    ornament: 'minimal-hairline',
    sceneArt: 'bistro-kitchen',
    dialogueStyle: 'chat-bubble',
    statStyle: 'bar',
    fontDisplay: '"Noto Serif SC", "Noto Sans SC", serif',
    fontBody: '"Noto Sans SC", sans-serif',
    fontMono: '"JetBrains Mono", Consolas, monospace',
    palette: {
      bg: '#fbf5ec',
      bgSecondary: '#f3e7d4',
      surface: 'rgba(255, 252, 246, 0.95)',
      surfaceElevated: '#ffffff',
      border: 'rgba(180, 83, 9, 0.24)',
      borderStrong: 'rgba(180, 83, 9, 0.56)',
      text: '#2e2116',
      textMuted: '#7c624c',
      accent: '#c2410c',
      accentSoft: 'rgba(194, 65, 12, 0.10)',
      accentSecondary: '#15803d',
      danger: '#dc2626',
      success: '#15803d',
      playerBubble: 'rgba(194, 65, 12, 0.10)',
      npcBubble: '#ffffff',
    },
    radius: 14,
    glowStrength: 0.1,
  },
  {
    id: 'management-night-izakaya',
    name: '深夜食堂 · 暖灯炭火',
    subtitle: '深胡桃木 × 暖橘灯笼 × 手写水牌',
    tagline: '温暖沉浸的夜间经营氛围，木质暗底配琥珀暖光凸显烟火人情味',
    genreFit: ['management', 'urban'],
    texture: 'bistro-warm',
    ornament: 'cloud-scroll',
    sceneArt: 'bistro-kitchen',
    dialogueStyle: 'rpg-frame',
    statStyle: 'segmented',
    fontDisplay: '"Noto Serif SC", serif',
    fontBody: '"Noto Sans SC", sans-serif',
    fontMono: '"JetBrains Mono", Consolas, monospace',
    palette: {
      bg: '#17120e',
      bgSecondary: '#221a14',
      surface: 'rgba(34, 26, 20, 0.93)',
      surfaceElevated: 'rgba(46, 35, 27, 0.96)',
      border: 'rgba(245, 158, 11, 0.28)',
      borderStrong: 'rgba(245, 158, 11, 0.62)',
      text: '#f7ece0',
      textMuted: '#b59e88',
      accent: '#f59e0b',
      accentSoft: 'rgba(245, 158, 11, 0.15)',
      accentSecondary: '#22c55e',
      danger: '#ef4444',
      success: '#22c55e',
      playerBubble: 'rgba(245, 158, 11, 0.14)',
      npcBubble: 'rgba(40, 30, 23, 0.96)',
    },
    radius: 10,
    glowStrength: 0.35,
  },

  // ---- CYBERPUNK / SCI-FI ----
  {
    id: 'cyber-neon-kowloon',
    name: '新九龙霓虹 · 全息雨夜',
    subtitle: 'CRT 扫描线 × 电光青粉 × 义眼 HUD',
    tagline: '高饱和霓虹终端与硬核切角装甲，还原 2089 赛博都市黑客视野',
    genreFit: ['cyberpunk', 'scifi', 'wasteland'],
    texture: 'cyber-crt',
    ornament: 'cyber-brackets',
    sceneArt: 'cyber-skyline',
    dialogueStyle: 'terminal-feed',
    statStyle: 'segmented',
    fontDisplay: '"JetBrains Mono", "Noto Sans SC", monospace',
    fontBody: '"Noto Sans SC", system-ui, sans-serif',
    fontMono: '"JetBrains Mono", Consolas, monospace',
    palette: {
      bg: '#060913',
      bgSecondary: '#0c1222',
      surface: 'rgba(12, 19, 36, 0.9)',
      surfaceElevated: 'rgba(18, 28, 52, 0.95)',
      border: 'rgba(34, 211, 238, 0.3)',
      borderStrong: 'rgba(34, 211, 238, 0.78)',
      text: '#e6f7ff',
      textMuted: '#7ea1bf',
      accent: '#22d3ee',
      accentSoft: 'rgba(34, 211, 238, 0.14)',
      accentSecondary: '#f43f5e',
      danger: '#fb7185',
      success: '#34d399',
      playerBubble: 'rgba(34, 211, 238, 0.14)',
      npcBubble: 'rgba(15, 23, 42, 0.95)',
    },
    radius: 4,
    glowStrength: 0.85,
  },
  {
    id: 'cyber-tactical-amber',
    name: '荒坂战术 · 黑金军工终端',
    subtitle: '战术网格 × 琥珀荧光 × 军用数据流',
    tagline: '冷峻克制的军工级单色琥珀 HUD，情报密度高、专业感极强',
    genreFit: ['cyberpunk', 'wasteland', 'scifi'],
    texture: 'tactical-grid',
    ornament: 'cyber-brackets',
    sceneArt: 'wasteland-horizon',
    dialogueStyle: 'terminal-feed',
    statStyle: 'bar',
    fontDisplay: '"JetBrains Mono", monospace',
    fontBody: '"Noto Sans SC", sans-serif',
    fontMono: '"JetBrains Mono", Consolas, monospace',
    palette: {
      bg: '#0b0c0a',
      bgSecondary: '#141612',
      surface: 'rgba(20, 22, 18, 0.93)',
      surfaceElevated: 'rgba(29, 32, 26, 0.96)',
      border: 'rgba(245, 158, 11, 0.28)',
      borderStrong: 'rgba(245, 158, 11, 0.72)',
      text: '#f5efe0',
      textMuted: '#9a9684',
      accent: '#fbbf24',
      accentSoft: 'rgba(251, 191, 36, 0.13)',
      accentSecondary: '#84cc16',
      danger: '#ef4444',
      success: '#84cc16',
      playerBubble: 'rgba(251, 191, 36, 0.12)',
      npcBubble: 'rgba(24, 26, 21, 0.96)',
    },
    radius: 3,
    glowStrength: 0.4,
  },
  {
    id: 'cyber-frosted-aurora',
    name: '冰蓝神经玻璃 · 未来极简',
    subtitle: '毛玻璃折射 × 极光渐变 × 轻盈浮层',
    tagline: '洁净通透的未来科幻玻璃拟态，适合轻量 AI 交互与都市职场叙事',
    genreFit: ['cyberpunk', 'scifi', 'urban'],
    texture: 'frosted-aurora',
    ornament: 'minimal-hairline',
    sceneArt: 'urban-night',
    dialogueStyle: 'chat-bubble',
    statStyle: 'pill',
    fontDisplay: '"Noto Sans SC", system-ui, sans-serif',
    fontBody: '"Noto Sans SC", system-ui, sans-serif',
    fontMono: '"JetBrains Mono", Consolas, monospace',
    palette: {
      bg: '#0b1020',
      bgSecondary: '#111936',
      surface: 'rgba(22, 33, 64, 0.72)',
      surfaceElevated: 'rgba(30, 44, 84, 0.84)',
      border: 'rgba(148, 163, 255, 0.26)',
      borderStrong: 'rgba(129, 140, 248, 0.65)',
      text: '#eef2ff',
      textMuted: '#9aa8d6',
      accent: '#818cf8',
      accentSoft: 'rgba(129, 140, 248, 0.16)',
      accentSecondary: '#38bdf8',
      danger: '#fb7185',
      success: '#34d399',
      playerBubble: 'rgba(99, 102, 241, 0.22)',
      npcBubble: 'rgba(25, 36, 70, 0.82)',
    },
    radius: 16,
    glowStrength: 0.55,
  },

  // ---- GOTHIC / CTHULHU / MYSTERY ----
  {
    id: 'gothic-victorian-parchment',
    name: '雾都铜版 · 羊皮档案',
    subtitle: '旧羊皮纸 × 维多利亚雕花 × 蜡封手记',
    tagline: '19 世纪伦敦侦探档案簿视觉，泛黄纸纹配深褐铜版线条，沉浸感极强',
    genreFit: ['gothic', 'historical', 'fantasy'],
    texture: 'parchment',
    ornament: 'victorian-filigree',
    sceneArt: 'victorian-fog',
    dialogueStyle: 'script-scroll',
    statStyle: 'bar',
    fontDisplay: '"Cinzel", "Noto Serif SC", Georgia, serif',
    fontBody: '"Noto Serif SC", Georgia, serif',
    fontMono: '"JetBrains Mono", Consolas, monospace',
    palette: {
      bg: '#ede1cc',
      bgSecondary: '#e2d2b5',
      surface: 'rgba(247, 238, 220, 0.94)',
      surfaceElevated: '#fbf4e6',
      border: 'rgba(92, 61, 38, 0.28)',
      borderStrong: 'rgba(122, 46, 46, 0.62)',
      text: '#2c1e14',
      textMuted: '#6d5542',
      accent: '#8b2635',
      accentSoft: 'rgba(139, 38, 53, 0.11)',
      accentSecondary: '#a16207',
      danger: '#991b1b',
      success: '#166534',
      playerBubble: 'rgba(139, 38, 53, 0.09)',
      npcBubble: 'rgba(251, 244, 230, 0.96)',
    },
    radius: 6,
    glowStrength: 0.1,
  },
  {
    id: 'gothic-velvet-manor',
    name: '绯红丝绒 · 暗夜秘室',
    subtitle: '深紫黑曜 × 维多利亚金丝 × 烛光质感',
    tagline: '神秘华丽的哥特暗色系，深紫绒面配暗金边饰，专为克苏鲁与悬疑而生',
    genreFit: ['gothic', 'fantasy'],
    texture: 'velvet-gothic',
    ornament: 'victorian-filigree',
    sceneArt: 'victorian-fog',
    dialogueStyle: 'rpg-frame',
    statStyle: 'segmented',
    fontDisplay: '"Cinzel", "Noto Serif SC", serif',
    fontBody: '"Noto Serif SC", serif',
    fontMono: '"JetBrains Mono", Consolas, monospace',
    palette: {
      bg: '#0e0a14',
      bgSecondary: '#181122',
      surface: 'rgba(25, 18, 36, 0.93)',
      surfaceElevated: 'rgba(35, 25, 50, 0.96)',
      border: 'rgba(192, 132, 252, 0.26)',
      borderStrong: 'rgba(217, 119, 6, 0.58)',
      text: '#f3eaf8',
      textMuted: '#a693b8',
      accent: '#c084fc',
      accentSoft: 'rgba(192, 132, 252, 0.14)',
      accentSecondary: '#d97706',
      danger: '#e11d48',
      success: '#34d399',
      playerBubble: 'rgba(192, 132, 252, 0.15)',
      npcBubble: 'rgba(28, 20, 41, 0.95)',
    },
    radius: 8,
    glowStrength: 0.5,
  },

  // ---- ROMANCE / CAMPUS ----
  {
    id: 'romance-sakura-journal',
    name: '樱落手账 · 轻奢物语',
    subtitle: '柔和绢纸 × 樱粉鎏金 × 气泡互动',
    tagline: '清透温柔的日系视觉小说与攻略手账风格，好感度条与对话气泡细腻精致',
    genreFit: ['romance', 'sports'],
    texture: 'ink-wash',
    ornament: 'sakura-petal',
    sceneArt: 'campus-sakura',
    dialogueStyle: 'chat-bubble',
    statStyle: 'pill',
    fontDisplay: '"Noto Serif SC", sans-serif',
    fontBody: '"Noto Sans SC", sans-serif',
    fontMono: '"JetBrains Mono", Consolas, monospace',
    palette: {
      bg: '#fdf6f8',
      bgSecondary: '#f8e9ee',
      surface: 'rgba(255, 255, 255, 0.92)',
      surfaceElevated: '#ffffff',
      border: 'rgba(219, 112, 147, 0.25)',
      borderStrong: 'rgba(219, 112, 147, 0.6)',
      text: '#38222c',
      textMuted: '#886574',
      accent: '#db2777',
      accentSoft: 'rgba(219, 39, 119, 0.10)',
      accentSecondary: '#f59e0b',
      danger: '#e11d48',
      success: '#10b981',
      playerBubble: 'rgba(219, 39, 119, 0.10)',
      npcBubble: '#ffffff',
    },
    radius: 18,
    glowStrength: 0.2,
  },

  // ---- URBAN / MODERN WORKPLACE ----
  {
    id: 'urban-slate-editorial',
    name: '都市摩登 · 杂志刊印',
    subtitle: '高级灰调 × 翡翠点缀 × 现代网格',
    tagline: '精致克制的现代都市与商战视觉，信息层次清晰、商务节奏感强',
    genreFit: ['urban', 'management'],
    texture: 'urban-slate',
    ornament: 'minimal-hairline',
    sceneArt: 'urban-night',
    dialogueStyle: 'chat-bubble',
    statStyle: 'bar',
    fontDisplay: '"Noto Sans SC", system-ui, sans-serif',
    fontBody: '"Noto Sans SC", system-ui, sans-serif',
    fontMono: '"JetBrains Mono", Consolas, monospace',
    palette: {
      bg: '#f4f6f9',
      bgSecondary: '#e8edf4',
      surface: 'rgba(255, 255, 255, 0.95)',
      surfaceElevated: '#ffffff',
      border: 'rgba(30, 41, 59, 0.16)',
      borderStrong: 'rgba(15, 118, 110, 0.52)',
      text: '#0f172a',
      textMuted: '#64748b',
      accent: '#0f766e',
      accentSoft: 'rgba(15, 118, 110, 0.10)',
      accentSecondary: '#2563eb',
      danger: '#dc2626',
      success: '#059669',
      playerBubble: 'rgba(15, 118, 110, 0.10)',
      npcBubble: '#ffffff',
    },
    radius: 10,
    glowStrength: 0.1,
  },
];

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const lig = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lig - c / 2;
  let r = 0, g = 0, b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Synthesizes a brand-new bespoke procedural theme derived from any unseen work's
 * title, genre, and content mood so no two unseen works collapse into the same look.
 */
export function synthesizeBespokeTheme(
  title: string,
  genre: GenreId,
  genreLabel: string,
  variant: 'light' | 'dark' | 'vibrant',
): ThemeDirection {
  const seed = hashSeed(`${title}|${genre}|${variant}`);
  const baseHue =
    genre === 'sports'
      ? 24 + (seed % 24)
      : genre === 'palace'
        ? 348 + (seed % 20)
        : genre === 'management'
          ? 30 + (seed % 26)
          : genre === 'urban'
            ? 195 + (seed % 32)
            : genre === 'historical'
              ? 36 + (seed % 18)
              : genre === 'scifi'
                ? 185 + (seed % 45)
                : (seed % 360);
  const compHue = (baseHue + 145 + (seed % 40)) % 360;

  const isLight = variant === 'light';
  const accent = hslToHex(baseHue, variant === 'vibrant' ? 84 : 68, isLight ? 40 : 58);
  const accentSecondary = hslToHex(compHue, 68, isLight ? 42 : 58);
  const bg = isLight ? hslToHex(baseHue, 26, 95) : hslToHex(baseHue, 24, variant === 'vibrant' ? 8 : 10);
  const bgSecondary = isLight ? hslToHex(baseHue, 24, 90) : hslToHex(baseHue, 24, 14);
  const surface = isLight ? 'rgba(255, 255, 255, 0.93)' : 'rgba(22, 26, 36, 0.90)';
  const surfaceElevated = isLight ? '#ffffff' : 'rgba(30, 36, 49, 0.95)';
  const text = isLight ? hslToHex(baseHue, 22, 14) : hslToHex(baseHue, 16, 94);
  const textMuted = isLight ? hslToHex(baseHue, 14, 42) : hslToHex(baseHue, 14, 66);

  const sceneArtMap: Record<GenreId, SceneArtKind> = {
    sports: 'sports-court',
    palace: 'palace-pavilion',
    management: 'bistro-kitchen',
    xianxia: 'xianxia-peaks',
    cyberpunk: 'cyber-skyline',
    gothic: 'victorian-fog',
    romance: 'campus-sakura',
    wasteland: 'wasteland-horizon',
    urban: 'urban-night',
    historical: 'palace-pavilion',
    scifi: 'cyber-skyline',
    fantasy: 'fantasy-citadel',
    custom: 'procedural-wave',
  };

  const textureMap: Record<GenreId, SurfaceTexture> = {
    sports: 'sports-court',
    palace: 'imperial-brocade',
    management: 'bistro-warm',
    xianxia: 'celadon-silk',
    cyberpunk: 'cyber-crt',
    gothic: 'parchment',
    romance: 'ink-wash',
    wasteland: 'tactical-grid',
    urban: 'urban-slate',
    historical: 'parchment',
    scifi: 'frosted-aurora',
    fantasy: 'gilded-obsidian',
    custom: isLight ? 'urban-slate' : 'frosted-aurora',
  };

  const ornamentMap: Record<GenreId, OrnamentStyle> = {
    sports: 'minimal-hairline',
    palace: 'cloud-scroll',
    management: 'minimal-hairline',
    xianxia: 'cloud-scroll',
    cyberpunk: 'cyber-brackets',
    gothic: 'victorian-filigree',
    romance: 'sakura-petal',
    wasteland: 'cyber-brackets',
    urban: 'minimal-hairline',
    historical: 'cloud-scroll',
    scifi: 'cyber-brackets',
    fantasy: 'rune-diamond',
    custom: 'minimal-hairline',
  };

  const dialogueStyle: DialogueStyle =
    variant === 'light' ? 'chat-bubble' : variant === 'vibrant' ? 'rpg-frame' : 'script-scroll';
  const statStyle: StatVisualStyle =
    variant === 'light' ? 'bar' : variant === 'vibrant' ? 'segmented' : 'pill';

  const variantTitle =
    variant === 'light' ? '明朗手账版' : variant === 'vibrant' ? '高燃主题版' : '沉浸典藏版';

  const shortTitle = title.slice(0, 8);
  return {
    id: `proc-${genre}-${variant}-${seed.toString(36).slice(0, 5)}`,
    name: `「${shortTitle}」定制 · ${variantTitle}`,
    subtitle: `${genreLabel.split(' / ')[0]}专属配色 × 动态场景画 × 定制模块`,
    tagline: `根据《${title}》世界观与核心玩法实时生成的独立配色、场景画与排版方案`,
    genreFit: [genre],
    texture: textureMap[genre],
    ornament: ornamentMap[genre],
    sceneArt: sceneArtMap[genre],
    dialogueStyle,
    statStyle,
    isProcedural: true,
    fontDisplay:
      genre === 'palace' || genre === 'xianxia' || genre === 'historical'
        ? '"Noto Serif SC", Georgia, serif'
        : '"Noto Sans SC", system-ui, sans-serif',
    fontBody:
      genre === 'palace' || genre === 'xianxia'
        ? '"Noto Serif SC", "Noto Sans SC", serif'
        : '"Noto Sans SC", system-ui, sans-serif',
    fontMono: '"JetBrains Mono", Consolas, monospace',
    palette: {
      bg,
      bgSecondary,
      surface,
      surfaceElevated,
      border: `${accent}44`,
      borderStrong: `${accent}99`,
      text,
      textMuted,
      accent,
      accentSoft: `${accent}1e`,
      accentSecondary,
      danger: '#e11d48',
      success: '#10b981',
      playerBubble: `${accent}1c`,
      npcBubble: isLight ? '#ffffff' : 'rgba(26, 31, 44, 0.94)',
    },
    radius: isLight ? 14 : variant === 'vibrant' ? 8 : 10,
    glowStrength: isLight ? 0.14 : variant === 'vibrant' ? 0.55 : 0.35,
  };
}

export function getThemeById(id: string, customThemes: ThemeDirection[] = []): ThemeDirection {
  const fromCustom = customThemes.find((t) => t.id === id);
  if (fromCustom) return fromCustom;
  return THEME_LIBRARY.find((t) => t.id === id) ?? THEME_LIBRARY[0];
}

export function getRecommendedThemesForWork(
  title: string,
  genre: GenreId,
  genreLabel: string,
): ThemeDirection[] {
  const primary = THEME_LIBRARY.filter((t) => t.genreFit[0] === genre);
  const secondary = THEME_LIBRARY.filter(
    (t) => t.genreFit[0] !== genre && t.genreFit.includes(genre),
  );

  // For unseen/custom genres (or genres with <3 curated themes), synthesize brand-new bespoke themes!
  if (genre === 'custom' || primary.length === 0) {
    return [
      synthesizeBespokeTheme(title, genre, genreLabel, 'light'),
      synthesizeBespokeTheme(title, genre, genreLabel, 'vibrant'),
      synthesizeBespokeTheme(title, genre, genreLabel, 'dark'),
    ];
  }

  // Always include 1 bespoke procedural theme tailored to this exact work alongside top curated matches!
  const curated = [...primary, ...secondary].slice(0, 2);
  const bespoke = synthesizeBespokeTheme(
    title,
    genre,
    genreLabel,
    curated[0]?.palette.bg.startsWith('#f') || curated[0]?.palette.bg.startsWith('#e')
      ? 'vibrant'
      : 'light',
  );
  return [...curated, bespoke].slice(0, 3);
}

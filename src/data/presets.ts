export interface PresetWork {
  id: string;
  label: string;
  genreBadge: string;
  json: Record<string, unknown>;
}

export const PRESET_WORKS: PresetWork[] = [
  {
    id: 'xianxia',
    label: '《九霄问道·太初劫》',
    genreBadge: '国风仙侠 RPG',
    json: {
      spec: 'chara_card_v2',
      data: {
        name: '九霄问道·太初劫',
        subtitle: '玄天宗外门试炼 · 因果轮回互动修真',
        tags: ['仙侠', '修真', '古风', '宗门经营', '数值养成'],
        creator: '太虚阁',
        protagonist: { name: '沈清川', title: '炼气九层 · 剑阁外门' },
        world_context: {
          chapter: '第三卷 · 剑冢雷劫',
          location: '青云剑崖 · 洗剑池畔',
          time: '申时三刻 · 残阳如血',
          weather: '灵雾微涌 · 隐有雷声',
          status_tags: ['剑心通明', '灵气充盈', '因果未明'],
        },
        description:
          '千年大劫将至，九霄灵脉渐枯。玩家作为身负残缺太初剑骨的外门弟子，在宗门倾轧、妖界异动与红尘因果之间抉择问道。每一次对话、炼丹、斗法都会牵动修为、心魔与同门羁绊。',
        gameplay:
          '以古风章节式对话推进剧情，结合【灵力 / 气血 / 心魔 / 宗门声望】实时数值判定与法宝检定；提供多分支道心抉择。',
        stats: [
          { id: 'hp', label: '气血真元', value: 86, max: 100, unit: '', color: '#d9534f', icon: 'heart' },
          { id: 'mp', label: '丹田灵力', value: 72, max: 100, unit: '', color: '#38bdf8', icon: 'flame' },
          { id: 'demon', label: '心魔侵蚀', value: 24, max: 100, unit: '%', color: '#a855f7', icon: 'skull' },
          { id: 'rep', label: '宗门声望', value: 480, max: 1000, unit: '点', color: '#eab308', icon: 'crown' },
        ],
        inventory: [
          { id: 'i1', name: '太初残剑·断尘', rarity: 'legendary', qty: 1, tag: '本命法宝', desc: '剑脊铭刻上古太初篆文，雷劫中隐隐鸣颤。' },
          { id: 'i2', name: '清心凝神丹', rarity: 'rare', qty: 3, tag: '灵丹', desc: '服之可压制心魔 20 点，恢复灵力。' },
          { id: 'i3', name: '剑阁密令玉简', rarity: 'epic', qty: 1, tag: '信物', desc: '大长老亲赐，可开启洗剑池下层禁制。' },
        ],
        relationships: [
          { id: 'n1', name: '顾晚舟', title: '剑阁首徒 · 师姐', affinity: 68, mood: '凝重关切', avatarGlyph: '剑' },
          { id: 'n2', name: '玄冥长老', title: '执法堂首座', affinity: -15, mood: '审视猜忌', avatarGlyph: '执' },
          { id: 'n3', name: '白璃', title: '妖族青丘遗孤', affinity: 42, mood: '若即若离', avatarGlyph: '狐' },
        ],
        quests: [
          { id: 'q1', title: '探查洗剑池底异动源头', progress: '2/3 线索', active: true },
          { id: 'q2', title: '三日内筑基突破，压制太初反噬', progress: '灵力 72%', active: true },
        ],
        first_mes: [
          {
            role: 'narrator',
            text: '暮色压低青云峰巅，洗剑池水面无风起涟。池心那柄尘封三百年的玄铁断碑忽发一声清越剑鸣，震得你腰间断尘剑微微发烫。',
          },
          {
            role: 'npc',
            speaker: '顾晚舟',
            speakerTitle: '剑阁首徒',
            emotion: '神色微凛',
            text: '「清川，别再往前踏半步了。执法堂刚封了后山禁制，玄冥长老怀疑三日前盗走护山阵眼的正是外门之人——你此刻来洗剑池，是要借池中剑意压制心魔，还是另有所图？」',
            statDelta: ['心魔 +3%', '顾晚舟好感 +2'],
          },
        ],
        quick_choices: [
          '坦然亮出剑阁密令，请师姐同查池底阵眼',
          '运转太初剑诀感应剑鸣，探寻残剑异动根源',
          '按兵不动，试探执法堂封山的真正意图',
          '服用一枚清心凝神丹，先行稳固丹田灵力',
        ],
      },
    },
  },
  {
    id: 'cyberpunk',
    label: '《新九龙·2089 神经漫游》',
    genreBadge: '赛博朋克侦探',
    json: {
      title: '新九龙·2089 神经漫游',
      subtitle: '霓虹雨夜 · 黑客潜入与义体追凶',
      tags: ['赛博朋克', '科幻', '黑客', '侦探', '终端交互'],
      protagonist: { name: 'K-09 / 陆沉', title: '独立义体侦探 · 义眼 Mk.IV' },
      world_context: {
        chapter: 'CASE 07 // 幽灵协议',
        location: '九龙城寨 B4 层 · 黑市义体诊所',
        time: '23:42 CST · 酸雨预警',
        weather: '全息广告干扰 · 信号 82%',
        status_tags: ['神经连接活跃', '加密信道 TLS-9', '低通缉'],
      },
      description:
        '2089 年的新九龙垂直巨构都市，三大财团垄断记忆备份网络。你接下一份匿名委托，追踪一名在意识上传瞬间“自我擦除”的顶级架构师。每一次骇入都会推高义体过载与财团通缉。',
      gameplay:
        '采用赛博终端 HUD 与高对比霓虹对话流，实时监控【神经同步 / 义体过载 / 信用点 / 通缉度】，支持暗网线索检定与义体模块调用。',
      stats: [
        { id: 'sync', label: '神经同步率', value: 91, max: 100, unit: '%', color: '#22d3ee', icon: 'cpu' },
        { id: 'heat', label: '义体过载热值', value: 38, max: 100, unit: '%', color: '#f43f5e', icon: 'zap' },
        { id: 'wanted', label: '财团通缉度', value: 25, max: 100, unit: '%', color: '#f59e0b', icon: 'shield' },
        { id: 'credits', label: '加密信用点', value: 14250, max: 50000, unit: '₵', color: '#10b981', icon: 'coins' },
      ],
      inventory: [
        { id: 'c1', name: '零日破冰器 v4.8', rarity: 'epic', qty: 1, tag: '黑客程序', desc: '绕过白塔安保三级防火墙，过载 +15%。' },
        { id: 'c2', name: '液氮神经冷却剂', rarity: 'rare', qty: 2, tag: '消耗品', desc: '瞬间降低义体过载热值 30%。' },
        { id: 'c3', name: '残损记忆芯片 #77A', rarity: 'legendary', qty: 1, tag: '核心证物', desc: '内含一段被量子锁加密的 14 秒影像。' },
      ],
      relationships: [
        { id: 'cn1', name: '林汐 (Vesper)', title: '地下义体医生', affinity: 55, mood: '警惕但合作', avatarGlyph: 'V' },
        { id: 'cn2', name: '苍穹安保·零号', title: '财团清道夫', affinity: -72, mood: '信号追踪中', avatarGlyph: 'Ω' },
      ],
      quests: [
        { id: 'cq1', title: '解密记忆芯片 #77A 的最后 14 秒', progress: '需高算力节点', active: true },
        { id: 'cq2', title: '在追踪无人机到达前离开 B4 层', progress: '倒计时 08:00', active: true },
      ],
      first_mes: [
        {
          role: 'system',
          text: '[NET-SCAN] 检测到 3 组加密频段靠近诊所外廊 // 建议开启电磁静默模式。',
        },
        {
          role: 'npc',
          speaker: '林汐 (Vesper)',
          speakerTitle: '地下义体医生',
          emotion: '手指轻敲手术台',
          text: '「陆沉，你带回来的这块 #77A 芯片根本不是普通民用备份——底层固件签着苍穹财团首席架构师的私钥。你要我现在接神经桥硬解，还是先花 2,000 信用点买条伪装跳板？」',
          statDelta: ['过载热值 +4%', '获得暗网坐标'],
        },
      ],
      quick_choices: [
        '直接挂载零日破冰器，强行读取芯片底层日志',
        '支付 2,000 信用点，启用离线隔离跳板安全解码',
        '开启电磁静默，先扫描走廊外的安保信号源',
        '追问林汐为何能一眼认出架构师私钥',
      ],
    },
  },
  {
    id: 'gothic',
    label: '《雾都回响·1897》',
    genreBadge: '维多利亚克苏鲁推理',
    json: {
      title: '雾都回响·1897',
      subtitle: '伦敦贝克街以东 · 密室失踪与不可名状档案',
      tags: ['克苏鲁', '推理', '维多利亚', '哥特', '跑团', 'COC'],
      protagonist: { name: '亚瑟·布莱克伍德', title: '前苏格兰场顾问 · 档案调查员' },
      world_context: {
        chapter: '档案 IV · 泰晤士钟楼之夜',
        location: '黑鸦公馆 · 藏书室壁炉旁',
        time: '1897年11月14日 · 22:15',
        weather: '浓雾锁城 · 煤气灯微暗',
        status_tags: ['理智稳定', '持有搜查令', '暗流涌动'],
      },
      description:
        '1897 年冬，伦敦皇家天文学会会长在反锁的钟楼顶层离奇失踪，案发现场只留下一本浸满海水的拉丁文星图。作为调查员，你需在理智崩塌之前拼凑证词与禁忌真相。',
      gameplay:
        '古典羊皮纸档案与维多利亚铜版画风格，聚焦【理智值 SAN / 体力 / 洞察灵感 / 怀疑度】跑团式检定，证物与人物供词联动推理。',
      stats: [
        { id: 'san', label: '理智值 (SAN)', value: 64, max: 100, unit: '', color: '#c084fc', icon: 'eye' },
        { id: 'hp', label: '调查员体力', value: 78, max: 100, unit: '', color: '#b91c1c', icon: 'heart' },
        { id: 'insight', label: '洞察灵感', value: 85, max: 100, unit: '', color: '#d97706', icon: 'sparkles' },
        { id: 'suspicion', label: '公馆戒备', value: 30, max: 100, unit: '%', color: '#64748b', icon: 'shield' },
      ],
      inventory: [
        { id: 'g1', name: '浸水拉丁文星图', rarity: 'legendary', qty: 1, tag: '核心证物', desc: '页角绘有不属太阳系的双月潮汐刻度。' },
        { id: 'g2', name: '黄铜怀表与放大镜', rarity: 'common', qty: 1, tag: '调查工具', desc: '侦查检定 +10%。' },
        { id: 'g3', name: '镇静嗅盐瓶', rarity: 'rare', qty: 2, tag: '补给', desc: '遭遇异常低语时可稳住 12 点 SAN。' },
      ],
      relationships: [
        { id: 'gn1', name: '伊芙琳·哈洛夫人', title: '公馆女主人', affinity: 22, mood: '克制而不安', avatarGlyph: 'E' },
        { id: 'gn2', name: '雷蒙德管家', title: '服侍三十年的老仆', affinity: -10, mood: '隐瞒关键细节', avatarGlyph: 'R' },
      ],
      quests: [
        { id: 'gq1', title: '核对昨晚 11 点钟声停摆时的不在场证明', progress: '已询问 1/3 人', active: true },
        { id: 'gq2', title: '破译星图夹页中的盲文暗记', progress: '待检定', active: true },
      ],
      first_mes: [
        {
          role: 'narrator',
          text: '壁炉炭火噼啪作响，窗外泰晤士河的浓雾紧贴着彩绘玻璃。那本摆在胡桃木桌上的星图散发着一股不属于伦敦冬夜的咸腥海风气息。',
        },
        {
          role: 'npc',
          speaker: '伊芙琳·哈洛夫人',
          speakerTitle: '黑鸦公馆女主人',
          emotion: '轻攥丝绸手帕',
          text: '「布莱克伍德先生，我丈夫临终前最后一周总在深夜听见钟楼齿轮里传出合唱声……请务必告诉我，他在失踪前托人寄给您的信封里，究竟写了什么？」',
          statDelta: ['理智值 -2', '线索更新'],
        },
      ],
      quick_choices: [
        '【洞察检定】观察哈洛夫人手帕上的墨迹与神情破绽',
        '取出浸水星图，当面询问双月刻度的来历',
        '借口检查壁炉烟道，暗中搜查藏书室暗格',
        '询问雷蒙德管家昨晚钟声停摆的精确时刻',
      ],
    },
  },
];

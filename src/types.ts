export type GenreId =
  | 'xianxia'
  | 'cyberpunk'
  | 'gothic'
  | 'romance'
  | 'wasteland'
  | 'fantasy'
  | 'sports'
  | 'palace'
  | 'management'
  | 'urban'
  | 'historical'
  | 'scifi'
  | 'custom';

export type LayoutMode = 'top-hud' | 'split-sidebar' | 'bottom-dock' | 'novel-immersive';
export type DialogueStyle = 'rpg-frame' | 'chat-bubble' | 'script-scroll' | 'terminal-feed';
export type OrnamentStyle =
  | 'cloud-scroll'
  | 'cyber-brackets'
  | 'victorian-filigree'
  | 'rune-diamond'
  | 'sakura-petal'
  | 'minimal-hairline';

export type SurfaceTexture =
  | 'gilded-obsidian'
  | 'ink-wash'
  | 'cyber-crt'
  | 'parchment'
  | 'velvet-gothic'
  | 'frosted-aurora'
  | 'tactical-grid'
  | 'crimson-lacquer'
  | 'celadon-silk'
  | 'sports-court'
  | 'imperial-brocade'
  | 'bistro-warm'
  | 'urban-slate';

export type SceneArtKind =
  | 'xianxia-peaks'
  | 'cyber-skyline'
  | 'victorian-fog'
  | 'sports-court'
  | 'palace-pavilion'
  | 'bistro-kitchen'
  | 'campus-sakura'
  | 'wasteland-horizon'
  | 'urban-night'
  | 'fantasy-citadel'
  | 'procedural-wave';

export type StatVisualStyle = 'bar' | 'segmented' | 'pill' | 'gauge';

export type GameplayModuleKind =
  | 'scoreboard-roster'
  | 'hierarchy-ladder'
  | 'ledger-menu'
  | 'cultivation-realm'
  | 'cyber-matrix'
  | 'clue-board'
  | 'relationship-web'
  | 'custom-tracker';

export interface StatItem {
  id: string;
  label: string;
  value: number;
  max: number;
  unit?: string;
  color: string;
  icon: string;
  kind: 'bar' | 'numeric';
  visible: boolean;
  description?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  qty: number;
  tag: string;
  desc: string;
}

export interface NpcRelation {
  id: string;
  name: string;
  title: string;
  affinity: number; // -100 to 100
  mood: string;
  avatarGlyph: string;
  avatarUrl?: string;
}

export interface DialogueEntry {
  id: string;
  role: 'narrator' | 'npc' | 'player' | 'system';
  speaker?: string;
  speakerTitle?: string;
  emotion?: string;
  text: string;
  timestamp: string;
  statDelta?: string[];
}

export interface GameplayModuleData {
  kind: GameplayModuleKind;
  title: string;
  subtitle: string;
  visible: boolean;
  accentColor: string;
  bgOverride: string;
  scoreboard?: {
    homeName: string;
    homeScore: number;
    awayName: string;
    awayScore: number;
    periodLabel: string;
    roster: { name: string; pos: string; stamina: number; form: string }[];
  };
  ladder?: {
    currentRankIndex: number;
    ranks: string[];
    factions: { name: string; power: number; stance: string }[];
  };
  ledger?: {
    cashFlowLabel: string;
    revenue: number;
    expense: number;
    rating: number;
    menu: { name: string; price: string; stock: number; tag: string }[];
  };
  cards?: { label: string; value: string; badge?: string; progress?: number }[];
}

export interface ThemeDirection {
  id: string;
  name: string;
  subtitle: string;
  tagline: string;
  genreFit: GenreId[];
  texture: SurfaceTexture;
  ornament: OrnamentStyle;
  sceneArt: SceneArtKind;
  dialogueStyle: DialogueStyle;
  statStyle: StatVisualStyle;
  fontDisplay: string;
  fontBody: string;
  fontMono: string;
  isProcedural?: boolean;
  palette: {
    bg: string;
    bgSecondary: string;
    surface: string;
    surfaceElevated: string;
    border: string;
    borderStrong: string;
    text: string;
    textMuted: string;
    accent: string;
    accentSoft: string;
    accentSecondary: string;
    danger: string;
    success: string;
    playerBubble: string;
    npcBubble: string;
  };
  radius: number; // px
  glowStrength: number; // 0..1
}

export interface WorkAnalysis {
  title: string;
  subtitle: string;
  genre: GenreId;
  genreLabel: string;
  worldviewSummary: string;
  gameplayLoop: string;
  protagonistName: string;
  protagonistTitle: string;
  location: string;
  timeText: string;
  weatherText: string;
  chapterText: string;
  statusTags: string[];
  stats: StatItem[];
  inventory: InventoryItem[];
  npcs: NpcRelation[];
  quests: { id: string; title: string; progress: string; active: boolean }[];
  openingDialogue: DialogueEntry[];
  quickChoices: string[];
  gameplayModule: GameplayModuleData;
  recommendedThemes: ThemeDirection[];
  recommendedThemeIds: string[];
  rawFieldCount: number;
  analysisEngine: 'local-dynamic-engine' | 'llm-design-engine';
  validationWarnings?: string[];
  slotTitles?: {
    statusTitle: string;
    inventoryTitle: string;
    npcsTitle: string;
    questsTitle: string;
    inputPlaceholder: string;
    sendLabel: string;
  };
}

/**
 * Strictly isolated 8-slot component specification.
 * Local edits modify ONLY the target slot object, leaving all sibling slot references
 * and structural hashes bit-identical.
 */
export interface UISpec {
  version: number;
  theme: ThemeDirection;
  layout: {
    mode: LayoutMode;
    sidebarWidth: number;
    compactDensity: boolean;
    showStatusPanel: boolean;
    showGameplayModule: boolean;
    showSideWidgets: boolean;
    showQuickChoices: boolean;
    moduleOrder: ('stats' | 'gameplay' | 'npcs' | 'inventory' | 'quests')[];
  };
  slots: {
    header: {
      title: string;
      subtitle: string;
      chapter: string;
      location: string;
      timeText: string;
      weatherText: string;
      titleColor: string;
      titleSize: number;
      showOrnament: boolean;
      showSceneArt: boolean;
      showBadges: boolean;
      showLocationMeta: boolean;
      badgeText: string;
      bgOverride: string;
      borderAccent: string;
    };
    statusPanel: {
      title: string;
      style: StatVisualStyle;
      columns: 1 | 2 | 3 | 4;
      showIcons: boolean;
      showNumbers: boolean;
      bgOverride: string;
      borderColor: string;
      stats: StatItem[];
      statusTags: string[];
    };
    gameplayModule: GameplayModuleData;
    sideWidgets: {
      activeTab: 'inventory' | 'npcs' | 'quests';
      bgOverride: string;
      accentColor: string;
      inventoryTitle: string;
      npcsTitle: string;
      questsTitle: string;
      inventory: InventoryItem[];
      npcs: NpcRelation[];
      quests: { id: string; title: string; progress: string; active: boolean }[];
    };
    dialogueStage: {
      style: DialogueStyle;
      fontSize: number;
      lineHeight: number;
      bubbleRadius: number;
      showTimestamps: boolean;
      showEmotionBadge: boolean;
      showSpeakerAvatar: boolean;
      npcBgOverride: string;
      playerBgOverride: string;
      narratorAccent: string;
      entries: DialogueEntry[];
    };
    actionBar: {
      placeholder: string;
      sendLabel: string;
      sendBgOverride: string;
      choiceLayout: 'grid' | 'stack' | 'pills';
      choiceAccent: string;
      quickChoices: string[];
    };
  };
}

export type SlotKey =
  | 'theme'
  | 'layout'
  | 'slots.header'
  | 'slots.statusPanel'
  | 'slots.gameplayModule'
  | 'slots.sideWidgets'
  | 'slots.dialogueStage'
  | 'slots.actionBar';

export interface PatchOperation {
  slot: SlotKey;
  path: string;
  field: string;
  before: unknown;
  after: unknown;
  summary: string;
}

export interface PatchAudit {
  id: string;
  timestamp: string;
  instruction: string;
  engine: 'local-ast-patch' | 'llm-json-patch' | 'direct-control' | 'selective-revert';
  modifiedSlots: SlotKey[];
  untouchedSlots: SlotKey[];
  slotHashesBefore: Record<SlotKey, string>;
  slotHashesAfter: Record<SlotKey, string>;
  operations: PatchOperation[];
  explanation: string;
  needsClarification?: boolean;
  validationWarnings?: string[];
  skippedConflicts?: string[];
}

export interface HistoryNode {
  id: string;
  label: string;
  timestamp: string;
  spec: UISpec;
  audit?: PatchAudit;
  reverted?: boolean;
}

export interface LlmConfig {
  enabled: boolean;
  proxyUrl: string;
  baseUrl: string;
  apiKey: string;
  model: string;
}

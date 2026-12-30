export type GenreId =
  | 'xianxia'
  | 'cyberpunk'
  | 'gothic'
  | 'romance'
  | 'wasteland'
  | 'fantasy';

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
  | 'celadon-silk';
export type StatVisualStyle = 'bar' | 'segmented' | 'pill' | 'gauge';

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

export interface ThemeDirection {
  id: string;
  name: string;
  subtitle: string;
  tagline: string;
  genreFit: GenreId[];
  texture: SurfaceTexture;
  ornament: OrnamentStyle;
  dialogueStyle: DialogueStyle;
  statStyle: StatVisualStyle;
  fontDisplay: string;
  fontBody: string;
  fontMono: string;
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
  recommendedThemeIds: string[];
  rawFieldCount: number;
}

/**
 * Strictly isolated component-slot specification.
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
    showSideWidgets: boolean;
    showQuickChoices: boolean;
    moduleOrder: ('stats' | 'npcs' | 'inventory' | 'quests')[];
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
      showBadges: boolean;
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
  | 'slots.sideWidgets'
  | 'slots.dialogueStage'
  | 'slots.actionBar';

export interface PatchOperation {
  slot: SlotKey;
  path: string;
  before: unknown;
  after: unknown;
  summary: string;
}

export interface PatchAudit {
  id: string;
  timestamp: string;
  instruction: string;
  engine: 'local-ast-patch' | 'llm-json-patch' | 'direct-control';
  modifiedSlots: SlotKey[];
  untouchedSlots: SlotKey[];
  slotHashesBefore: Record<SlotKey, string>;
  slotHashesAfter: Record<SlotKey, string>;
  operations: PatchOperation[];
  explanation: string;
}

export interface HistoryNode {
  id: string;
  label: string;
  timestamp: string;
  spec: UISpec;
  audit?: PatchAudit;
}

export interface LlmConfig {
  enabled: boolean;
  baseUrl: string;
  apiKey: string;
  model: string;
}

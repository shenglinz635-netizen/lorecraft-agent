import type {
  GameplayModuleData,
  LlmConfig,
  SlotKey,
  ThemeDirection,
  UISpec,
  WorkAnalysis,
} from '../types';
import { analyzeWorkJson } from './analyzer';
import {
  applyStructuredPatchOps,
  compileLocalPatchInstruction,
  type PatchExecutionResult,
} from './patchEngine';

const ALLOWED_SLOTS = new Set<SlotKey>([
  'layout',
  'slots.header',
  'slots.statusPanel',
  'slots.gameplayModule',
  'slots.sideWidgets',
  'slots.dialogueStage',
  'slots.actionBar',
]);

const DESIGN_SYSTEM_PROMPT = `You are a Senior Game UI Art Director & Interactive Fiction Systems Architect.
Given ANY raw work JSON (e.g., volleyball club training, imperial harem intrigue, canteen management, cyberpunk noir, xianxia, etc.), analyze its worldview, core gameplay loop, and design:
1. Accurate genreLabel (in Chinese), worldviewSummary, gameplayLoop
2. 4 authentic domain-specific status metrics (NEVER use generic HP/MP/Gold unless it's an RPG!)
3. A domain-specific gameplayModule matching the exact gameplay:
   - Sports/competition -> kind: "scoreboard-roster" with scoreboard { homeName, homeScore, awayName, awayScore, periodLabel, roster: [{name,pos,stamina,form}] }
   - Palace/hierarchy -> kind: "hierarchy-ladder" with ladder { currentRankIndex, ranks: [...], factions: [{name,power,stance}] }
   - Shop/canteen/restaurant -> kind: "ledger-menu" with ledger { cashFlowLabel, revenue, expense, rating, menu: [{name,price,stock,tag}] }
   - Anything else -> kind: "custom-tracker" with cards: [{label, value, badge, progress}]
4. 4 domain-authentic quickChoices, domain-authentic slotTitles, and 3 DISTINCT brand-new ThemeDirections with high-contrast harmonious color palettes (bg, bgSecondary, surface, surfaceElevated, border, borderStrong, text, textMuted, accent, accentSoft, accentSecondary, danger, success, playerBubble, npcBubble).

Return ONLY valid JSON with shape:
{
  "genreLabel": "string",
  "worldviewSummary": "string",
  "gameplayLoop": "string",
  "location": "string",
  "timeText": "string",
  "weatherText": "string",
  "chapterText": "string",
  "statusTags": ["string"],
  "stats": [{ "id":"s1","label":"string","value":75,"max":100,"unit":"%","color":"#ea580c","icon":"flame","kind":"bar","visible":true }],
  "quickChoices": ["string","string","string","string"],
  "slotTitles": { "statusTitle":"string","inventoryTitle":"string","npcsTitle":"string","questsTitle":"string","inputPlaceholder":"string","sendLabel":"string" },
  "gameplayModule": { "kind":"...", "title":"...", "subtitle":"...", "visible":true, "accentColor":"", "bgOverride":"", ... },
  "themes": [ { "id":"llm-1","name":"...","subtitle":"...","tagline":"...","texture":"sports-court|imperial-brocade|bistro-warm|urban-slate|gilded-obsidian|celadon-silk|cyber-crt|parchment|frosted-aurora","ornament":"cloud-scroll|cyber-brackets|victorian-filigree|rune-diamond|sakura-petal|minimal-hairline","sceneArt":"sports-court|palace-pavilion|bistro-kitchen|xianxia-peaks|cyber-skyline|victorian-fog|campus-sakura|urban-night|procedural-wave","dialogueStyle":"rpg-frame|chat-bubble|script-scroll|terminal-feed","statStyle":"bar|segmented|pill|gauge","radius":10,"glowStrength":0.25,"palette":{...} } ]
}
No markdown fences.`;

const PATCH_SYSTEM_PROMPT = `You are a precision UI Patch Compiler for an interactive AI fiction / SillyTavern game UI studio.
Given the current 8-slot UISpec summary and a user's local modification request (pay close attention to Chinese negations like 不要/别/去掉/取消!), output ONLY a JSON object with this exact shape:
{
  "explanation": "Concise Chinese explanation of what single slot/field was changed",
  "ops": [
    { "slot": "slots.header", "field": "titleColor", "value": "#38bdf8", "summary": "顶部标题颜色 → #38bdf8" }
  ]
}
STRICT RULES:
1. Only emit operations for the exact fields the user asked to change. NEVER touch unrelated slots!
2. Allowed slots and fields:
   - "layout": mode ("top-hud"|"split-sidebar"|"bottom-dock"|"novel-immersive"), compactDensity (bool), showStatusPanel (bool), showGameplayModule (bool), showSideWidgets (bool), showQuickChoices (bool)
   - "slots.header": title (string), subtitle (string), location (string), timeText (string), weatherText (string), titleColor (css color), titleSize (14..32), showOrnament (bool), showSceneArt (bool), showBadges (bool), showLocationMeta (bool), bgOverride (css color), borderAccent (css color)
   - "slots.statusPanel": title (string), style ("bar"|"segmented"|"pill"|"gauge"), columns (2|3|4), showIcons (bool), showNumbers (bool), bgOverride (css color), borderColor (css color)
   - "slots.gameplayModule": title (string), visible (bool), accentColor (css color), bgOverride (css color)
   - "slots.sideWidgets": activeTab ("inventory"|"npcs"|"quests"), accentColor (css color), bgOverride (css color)
   - "slots.dialogueStage": style ("rpg-frame"|"chat-bubble"|"script-scroll"|"terminal-feed"), fontSize (12..22), lineHeight (1.4..2.3), bubbleRadius (0..28), showTimestamps (bool), showEmotionBadge (bool), showSpeakerAvatar (bool), npcBgOverride (css color), playerBgOverride (css color), narratorAccent (css color)
   - "slots.actionBar": placeholder (string), sendLabel (string), sendBgOverride (css color), choiceLayout ("grid"|"stack"|"pills"), choiceAccent (css color)
Return valid JSON only, no markdown fences.`;

export function hasActiveLlmEndpoint(llm: LlmConfig): boolean {
  const proxy = llm.proxyUrl.trim();
  const direct = llm.enabled && llm.apiKey.trim().length > 0;
  return proxy.length > 0 || direct;
}

async function callLlmCompletion(
  llm: LlmConfig,
  systemPrompt: string,
  userPrompt: string,
  temperature = 0.2,
  maxTokens = 2200,
): Promise<string | null> {
  const proxy = llm.proxyUrl.trim();
  const useProxy = proxy.length > 0;

  if (!useProxy && (!llm.enabled || !llm.apiKey.trim())) {
    return null;
  }

  const endpoint = useProxy
    ? proxy
    : `${llm.baseUrl.replace(/\/+$/, '')}/chat/completions`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (!useProxy) {
    headers.Authorization = `Bearer ${llm.apiKey.trim()}`;
  }

  const resp = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: llm.model || 'deepseek-chat',
      temperature,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!resp.ok) return null;

  const data = (await resp.json()) as {
    choices?: { message?: { content?: string } }[];
    content?: string;
  };
  const content = data.choices?.[0]?.message?.content ?? data.content ?? '';
  return content.trim() || null;
}

function stripJsonFences(raw: string): string {
  return raw.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
}

/**
 * Stage 1: Full LLM Work Analysis, Gameplay Module Architecture & Bespoke Theme Synthesis.
 * Falls back cleanly to our upgraded 12-domain + procedural dynamic analyzer when offline / no endpoint.
 */
export async function analyzeAndDesignWork(
  rawJsonText: string,
  llm: LlmConfig,
): Promise<{ ok: true; analysis: WorkAnalysis } | { ok: false; error: string }> {
  const baseRes = analyzeWorkJson(rawJsonText);
  if (!baseRes.ok) return baseRes;

  if (!hasActiveLlmEndpoint(llm)) {
    return baseRes;
  }

  try {
    const content = await callLlmCompletion(
      llm,
      DESIGN_SYSTEM_PROMPT,
      `Work JSON:\n${rawJsonText.slice(0, 6000)}`,
      0.55,
      2400,
    );
    if (!content) return baseRes;

    const parsed = JSON.parse(stripJsonFences(content)) as Partial<{
      genreLabel: string;
      worldviewSummary: string;
      gameplayLoop: string;
      location: string;
      timeText: string;
      weatherText: string;
      chapterText: string;
      statusTags: string[];
      stats: WorkAnalysis['stats'];
      quickChoices: string[];
      slotTitles: WorkAnalysis['slotTitles'];
      gameplayModule: GameplayModuleData;
      themes: Partial<ThemeDirection>[];
    }>;

    const base = baseRes.analysis;
    const validThemes: ThemeDirection[] = (parsed.themes ?? [])
      .filter((t): t is Partial<ThemeDirection> & { palette: ThemeDirection['palette'] } =>
        Boolean(t && t.name && t.palette && t.palette.bg && t.palette.text && t.palette.accent),
      )
      .slice(0, 3)
      .map((t, idx) => ({
        id: t.id || `llm-theme-${Date.now()}-${idx}`,
        name: t.name!,
        subtitle: t.subtitle || 'LLM 定制主题',
        tagline: t.tagline || '由大模型根据作品内容实时生成的原创视觉方案',
        genreFit: [base.genre],
        texture: t.texture || base.recommendedThemes[0].texture,
        ornament: t.ornament || base.recommendedThemes[0].ornament,
        sceneArt: t.sceneArt || base.recommendedThemes[0].sceneArt,
        dialogueStyle: t.dialogueStyle || 'chat-bubble',
        statStyle: t.statStyle || 'bar',
        fontDisplay: t.fontDisplay || '"Noto Serif SC", "Noto Sans SC", serif',
        fontBody: t.fontBody || '"Noto Sans SC", sans-serif',
        fontMono: '"JetBrains Mono", Consolas, monospace',
        isProcedural: true,
        palette: {
          ...base.recommendedThemes[0].palette,
          ...t.palette,
        },
        radius: typeof t.radius === 'number' ? t.radius : 10,
        glowStrength: typeof t.glowStrength === 'number' ? t.glowStrength : 0.25,
      }));

    const finalThemes = validThemes.length >= 2 ? validThemes : base.recommendedThemes;

    return {
      ok: true,
      analysis: {
        ...base,
        genreLabel: parsed.genreLabel || base.genreLabel,
        worldviewSummary: parsed.worldviewSummary || base.worldviewSummary,
        gameplayLoop: parsed.gameplayLoop || base.gameplayLoop,
        location: parsed.location || base.location,
        timeText: parsed.timeText || base.timeText,
        weatherText: parsed.weatherText || base.weatherText,
        chapterText: parsed.chapterText || base.chapterText,
        statusTags:
          Array.isArray(parsed.statusTags) && parsed.statusTags.length > 0
            ? parsed.statusTags.slice(0, 5)
            : base.statusTags,
        stats:
          Array.isArray(parsed.stats) && parsed.stats.length >= 2
            ? parsed.stats.slice(0, 6).map((s, i) => ({
                ...s,
                id: s.id || `llm_stat_${i}`,
                kind: 'bar',
                visible: true,
              }))
            : base.stats,
        quickChoices:
          Array.isArray(parsed.quickChoices) && parsed.quickChoices.length >= 2
            ? parsed.quickChoices.slice(0, 4)
            : base.quickChoices,
        slotTitles: parsed.slotTitles ? { ...base.slotTitles!, ...parsed.slotTitles } : base.slotTitles,
        gameplayModule:
          parsed.gameplayModule && parsed.gameplayModule.title
            ? {
                ...base.gameplayModule,
                ...parsed.gameplayModule,
                visible: true,
              }
            : base.gameplayModule,
        recommendedThemes: finalThemes,
        recommendedThemeIds: finalThemes.map((t) => t.id),
        analysisEngine: 'llm-design-engine',
      },
    };
  } catch {
    return baseRes;
  }
}

/**
 * Stage 2: Dual-engine multi-turn local patch runner.
 * Calls Proxy/LLM JSON-Patch when configured; falls back seamlessly to negation-aware Local Compiler.
 */
export async function executeAgentPatch(
  spec: UISpec,
  instruction: string,
  llm: LlmConfig,
  extraThemes: ThemeDirection[] = [],
): Promise<PatchExecutionResult> {
  if (!hasActiveLlmEndpoint(llm)) {
    return compileLocalPatchInstruction(spec, instruction, extraThemes);
  }

  try {
    const compactSpec = {
      layout: spec.layout,
      header: {
        title: spec.slots.header.title,
        titleColor: spec.slots.header.titleColor || spec.theme.palette.accent,
        titleSize: spec.slots.header.titleSize,
        showOrnament: spec.slots.header.showOrnament,
        showSceneArt: spec.slots.header.showSceneArt,
        showLocationMeta: spec.slots.header.showLocationMeta,
      },
      statusPanel: {
        style: spec.slots.statusPanel.style,
        columns: spec.slots.statusPanel.columns,
        statLabels: spec.slots.statusPanel.stats.map((s) => s.label),
      },
      gameplayModule: {
        kind: spec.slots.gameplayModule.kind,
        title: spec.slots.gameplayModule.title,
        visible: spec.slots.gameplayModule.visible,
      },
      dialogueStage: {
        style: spec.slots.dialogueStage.style,
        fontSize: spec.slots.dialogueStage.fontSize,
        bubbleRadius: spec.slots.dialogueStage.bubbleRadius,
        showTimestamps: spec.slots.dialogueStage.showTimestamps,
      },
      actionBar: {
        placeholder: spec.slots.actionBar.placeholder,
        sendLabel: spec.slots.actionBar.sendLabel,
        choiceLayout: spec.slots.actionBar.choiceLayout,
      },
    };

    const content = await callLlmCompletion(
      llm,
      PATCH_SYSTEM_PROMPT,
      `Current Spec:\n${JSON.stringify(compactSpec)}\n\nInstruction:\n${instruction}`,
      0.1,
      900,
    );
    if (!content) {
      return compileLocalPatchInstruction(spec, instruction, extraThemes);
    }

    const parsed = JSON.parse(stripJsonFences(content)) as {
      explanation?: string;
      ops?: { slot: SlotKey; field: string; value: unknown; summary?: string }[];
    };

    const validOps = (parsed.ops ?? []).filter(
      (o) => ALLOWED_SLOTS.has(o.slot) && typeof o.field === 'string',
    );
    if (validOps.length === 0) {
      return compileLocalPatchInstruction(spec, instruction, extraThemes);
    }

    return applyStructuredPatchOps(
      spec,
      validOps,
      instruction,
      parsed.explanation || '已通过 LLM JSON-Patch 精准修改目标槽位，其余 7 个槽位零改动。',
      'llm-json-patch',
    );
  } catch {
    return compileLocalPatchInstruction(spec, instruction, extraThemes);
  }
}

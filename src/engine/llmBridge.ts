import type { LlmConfig, ThemeDirection, UISpec, WorkAnalysis } from '../types';
import { analyzeWorkJson } from './analyzer';
import {
  applyStructuredPatchOps,
  compileLocalPatchInstruction,
  finalizeScopedPatch,
  type PatchExecutionResult,
} from './patchEngine';
import { validateLlmDesignPayload, validateLlmPatchOps } from './validator';

const DESIGN_SYSTEM_PROMPT = `You are a Senior Game UI Art Director & Interactive Fiction Systems Architect.
Given ANY raw work JSON (e.g., idol agency, courtroom lawyer, farm sim, volleyball, palace intrigue, canteen, etc.), analyze its worldview, core gameplay loop, and design:
1. Accurate genreLabel (in Chinese), worldviewSummary, gameplayLoop
2. 4 authentic domain-specific status metrics derived from the work's theme (NEVER use HP/MP/Gold unless it's an RPG)
3. A domain-specific gameplayModule matching the exact gameplay:
   - Sports/competition -> kind: "scoreboard-roster" with scoreboard { homeName, homeScore, awayName, awayScore, periodLabel, roster: [{name,pos,stamina,form}] }
   - Palace/hierarchy -> kind: "hierarchy-ladder" with ladder { currentRankIndex, ranks: [...], factions: [{name,power,stance}] }
   - Shop/canteen/farm/restaurant -> kind: "ledger-menu" with ledger { cashFlowLabel, revenue, expense, rating, menu: [{name,price,stock,tag}] }
   - Idol/lawyer/other -> kind: "custom-tracker" with cards: [{label, value, badge, progress}]
4. 4 domain-authentic quickChoices, slotTitles, and 3 DISTINCT brand-new ThemeDirections with valid #hex/rgba palettes.

Return ONLY valid JSON without markdown fences.`;

const PATCH_SYSTEM_PROMPT = `You are a precision UI Patch Compiler for an interactive AI fiction game UI studio.
Given the current 8-slot UISpec summary and a user's local modification request (pay strict attention to Chinese verb negation such as "不要隐藏X" = keep visible; if the request is ambiguous, return empty ops [] and ask a clarifying question in explanation!), output ONLY a JSON object:
{
  "explanation": "Concise Chinese explanation (or clarifying question if ops is empty)",
  "ops": [
    { "slot": "slots.header", "field": "titleColor", "value": "#38bdf8", "summary": "顶部标题颜色 → #38bdf8" }
  ]
}
STRICT WHITELIST:
- "layout": mode ("top-hud"|"split-sidebar"|"bottom-dock"|"novel-immersive"), sidebarWidth (220..420), compactDensity (bool), showStatusPanel (bool), showGameplayModule (bool), showSideWidgets (bool), showQuickChoices (bool)
- "slots.header": title (string), subtitle (string), location (string), timeText (string), weatherText (string), titleColor (css color), titleSize (14..34), showOrnament (bool), showSceneArt (bool), showBadges (bool), showLocationMeta (bool), bgOverride (css color), borderAccent (css color)
- "slots.statusPanel": title (string), style ("bar"|"segmented"|"pill"|"gauge"), columns (1..4), showIcons (bool), showNumbers (bool), bgOverride (css color), borderColor (css color)
- "slots.gameplayModule": title (string), subtitle (string), visible (bool), accentColor (css color), bgOverride (css color)
- "slots.sideWidgets": activeTab ("inventory"|"npcs"|"quests"), accentColor (css color), bgOverride (css color)
- "slots.dialogueStage": style ("rpg-frame"|"chat-bubble"|"script-scroll"|"terminal-feed"), fontSize (11..24), lineHeight (1.3..2.4), bubbleRadius (0..32), showTimestamps (bool), showEmotionBadge (bool), showSpeakerAvatar (bool), npcBgOverride (css color), playerBgOverride (css color), narratorAccent (css color)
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
 * Stage 1: Full LLM Work Analysis, Gameplay Module Architecture & Bespoke Theme Synthesis
 * with strict whitelist/type/range validation on EVERY field returned by the LLM.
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

    const rawParsed = JSON.parse(stripJsonFences(content));
    const base = baseRes.analysis;
    const { value: validated, warnings } = validateLlmDesignPayload(
      rawParsed,
      base.recommendedThemes[0],
    );

    const finalThemes =
      validated.themes && validated.themes.length >= 2
        ? validated.themes
        : base.recommendedThemes;

    return {
      ok: true,
      analysis: {
        ...base,
        genreLabel: validated.genreLabel || base.genreLabel,
        worldviewSummary: validated.worldviewSummary || base.worldviewSummary,
        gameplayLoop: validated.gameplayLoop || base.gameplayLoop,
        location: validated.location || base.location,
        timeText: validated.timeText || base.timeText,
        weatherText: validated.weatherText || base.weatherText,
        chapterText: validated.chapterText || base.chapterText,
        statusTags: validated.statusTags ?? base.statusTags,
        stats: validated.stats ?? base.stats,
        quickChoices: validated.quickChoices ?? base.quickChoices,
        slotTitles: validated.slotTitles
          ? { ...base.slotTitles!, ...validated.slotTitles }
          : base.slotTitles,
        gameplayModule: validated.gameplayModule ?? base.gameplayModule,
        recommendedThemes: finalThemes,
        recommendedThemeIds: finalThemes.map((t) => t.id),
        analysisEngine: 'llm-design-engine',
        validationWarnings: warnings.length > 0 ? warnings : undefined,
      },
    };
  } catch (err) {
    return {
      ok: true,
      analysis: {
        ...baseRes.analysis,
        validationWarnings: [`LLM 设计响应解析异常（${err instanceof Error ? err.message : String(err)}），已自动回退本地实提引擎`],
      },
    };
  }
}

/**
 * Stage 2: Dual-engine multi-turn local patch runner with strict whitelist/type/range validation.
 * Any invalid LLM op is dropped and explicitly reported in `audit.validationWarnings`.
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
      ops?: unknown;
    };

    const { value: validOps, warnings } = validateLlmPatchOps(parsed.ops);

    if (validOps.length === 0) {
      if (warnings.length > 0) {
        return finalizeScopedPatch(
          spec,
          spec,
          instruction,
          [],
          `LLM 返回的修改操作均未通过白名单/类型/范围校验，已全部丢弃（界面零改动）：${warnings.join('；')}。`,
          'llm-json-patch',
          { validationWarnings: warnings, needsClarification: true },
        );
      }
      return finalizeScopedPatch(
        spec,
        spec,
        instruction,
        [],
        parsed.explanation || '未做改动：指令意图不够明确，请补充具体要修改的组件和目标值。',
        'llm-json-patch',
        { needsClarification: true },
      );
    }

    const warnNote =
      warnings.length > 0 ? `（已校验并丢弃 ${warnings.length} 项不合格字段：${warnings.join('；')}）` : '';

    return applyStructuredPatchOps(
      spec,
      validOps,
      instruction,
      (parsed.explanation || '已通过 LLM JSON-Patch 精准修改目标槽位。') + warnNote,
      'llm-json-patch',
      { validationWarnings: warnings.length > 0 ? warnings : undefined },
    );
  } catch {
    return compileLocalPatchInstruction(spec, instruction, extraThemes);
  }
}

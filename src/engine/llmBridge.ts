import type { LlmConfig, SlotKey, UISpec } from '../types';
import {
  applyStructuredPatchOps,
  compileLocalPatchInstruction,
  type PatchExecutionResult,
} from './patchEngine';

const ALLOWED_SLOTS = new Set<SlotKey>([
  'layout',
  'slots.header',
  'slots.statusPanel',
  'slots.sideWidgets',
  'slots.dialogueStage',
  'slots.actionBar',
]);

const SYSTEM_PROMPT = `You are a precision UI Patch Compiler for an interactive AI fiction / SillyTavern game UI studio.
Given the current UISpec summary and a user's local modification request, output ONLY a JSON object with this exact shape:
{
  "explanation": "Concise Chinese explanation of what single slot/field was changed",
  "ops": [
    { "slot": "slots.header", "field": "titleColor", "value": "#d4af37", "summary": "顶部标题颜色 → #d4af37" }
  ]
}
STRICT RULES:
1. Only emit operations for the exact fields the user asked to change. NEVER touch unrelated slots!
2. Allowed slots and fields:
   - "layout": mode ("top-hud"|"split-sidebar"|"bottom-dock"|"novel-immersive"), compactDensity (bool), showStatusPanel (bool), showSideWidgets (bool), showQuickChoices (bool)
   - "slots.header": title (string), subtitle (string), location (string), timeText (string), weatherText (string), titleColor (css color), titleSize (14..32), showOrnament (bool), showBadges (bool), bgOverride (css color), borderAccent (css color)
   - "slots.statusPanel": title (string), style ("bar"|"segmented"|"pill"|"gauge"), columns (2|3|4), showIcons (bool), showNumbers (bool), bgOverride (css color), borderColor (css color)
   - "slots.sideWidgets": activeTab ("inventory"|"npcs"|"quests"), accentColor (css color), bgOverride (css color)
   - "slots.dialogueStage": style ("rpg-frame"|"chat-bubble"|"script-scroll"|"terminal-feed"), fontSize (12..22), lineHeight (1.4..2.3), bubbleRadius (0..28), showTimestamps (bool), showEmotionBadge (bool), showSpeakerAvatar (bool), npcBgOverride (css color), playerBgOverride (css color), narratorAccent (css color)
   - "slots.actionBar": placeholder (string), sendLabel (string), sendBgOverride (css color), choiceLayout ("grid"|"stack"|"pills"), choiceAccent (css color)
Return valid JSON only, no markdown fences.`;

/**
 * Dual-engine patch runner:
 * - If the user configured an OpenAI-compatible API key, calls the LLM in strict JSON-Patch mode
 *   and validates every slot/field before applying.
 * - Otherwise (or on network fallback), runs our deterministic local AST-Slot Patch Compiler.
 */
export async function executeAgentPatch(
  spec: UISpec,
  instruction: string,
  llm: LlmConfig,
): Promise<PatchExecutionResult> {
  if (!llm.enabled || !llm.apiKey.trim()) {
    return compileLocalPatchInstruction(spec, instruction);
  }

  try {
    const url = llm.baseUrl.replace(/\/+$/, '') + '/chat/completions';
    const compactSpec = {
      layout: spec.layout,
      header: {
        title: spec.slots.header.title,
        titleColor: spec.slots.header.titleColor,
        titleSize: spec.slots.header.titleSize,
        showOrnament: spec.slots.header.showOrnament,
      },
      statusPanel: {
        style: spec.slots.statusPanel.style,
        columns: spec.slots.statusPanel.columns,
        statLabels: spec.slots.statusPanel.stats.map((s) => s.label),
      },
      dialogueStage: {
        style: spec.slots.dialogueStage.style,
        fontSize: spec.slots.dialogueStage.fontSize,
        bubbleRadius: spec.slots.dialogueStage.bubbleRadius,
      },
      actionBar: {
        sendLabel: spec.slots.actionBar.sendLabel,
        choiceLayout: spec.slots.actionBar.choiceLayout,
      },
    };

    const resp = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${llm.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: llm.model || 'gpt-4o-mini',
        temperature: 0.1,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          {
            role: 'user',
            content: `Current Spec:\n${JSON.stringify(compactSpec)}\n\nInstruction:\n${instruction}`,
          },
        ],
      }),
    });

    if (!resp.ok) {
      return compileLocalPatchInstruction(spec, instruction);
    }

    const data = (await resp.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data.choices?.[0]?.message?.content ?? '';
    const cleaned = content.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
    const parsed = JSON.parse(cleaned) as {
      explanation?: string;
      ops?: { slot: SlotKey; field: string; value: unknown; summary?: string }[];
    };

    const validOps = (parsed.ops ?? []).filter(
      (o) => ALLOWED_SLOTS.has(o.slot) && typeof o.field === 'string',
    );
    if (validOps.length === 0) {
      return compileLocalPatchInstruction(spec, instruction);
    }

    return applyStructuredPatchOps(
      spec,
      validOps,
      instruction,
      parsed.explanation || '已通过 LLM JSON-Patch 精准修改目标槽位。',
      'llm-json-patch',
    );
  } catch {
    return compileLocalPatchInstruction(spec, instruction);
  }
}

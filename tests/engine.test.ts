import { describe, expect, it } from 'vitest';
import { analyzeWorkJson, buildInitialUISpec } from '../src/engine/analyzer';
import {
  compileLocalPatchInstruction,
  resolveVisibilityIntent,
  revertSinglePatchStep,
} from '../src/engine/patchEngine';
import { validateLlmDesignPayload, validateLlmPatchOps } from '../src/engine/validator';
import { THEME_LIBRARY } from '../src/engine/themes';
import type { HistoryNode } from '../src/types';

function makeInitialSpec(jsonObj: Record<string, unknown>) {
  const res = analyzeWorkJson(JSON.stringify(jsonObj));
  if (!res.ok) throw new Error(res.error);
  const theme = res.analysis.recommendedThemes[0];
  return {
    analysis: res.analysis,
    spec: buildInitialUISpec(res.analysis, theme),
  };
}

describe('1. Verb-level negation, double negation, and ambiguity refusal', () => {
  it('treats "不要隐藏顶部装饰纹样" as KEEP VISIBLE (double negation on hide verb)', () => {
    const { spec } = makeInitialSpec({ title: '测试作品', description: '剧情简介' });
    // Even if currently hidden or shown, "不要隐藏" MUST keep it visible (true), never hide it!
    const hiddenSpec = {
      ...spec,
      slots: {
        ...spec.slots,
        header: { ...spec.slots.header, showOrnament: false, showSceneArt: false },
      },
    };
    expect(resolveVisibilityIntent('不要隐藏顶部装饰纹样', /装饰|纹样/)).toBe('show');

    const r = compileLocalPatchInstruction(hiddenSpec, '不要隐藏顶部装饰纹样');
    expect(r.nextSpec.slots.header.showOrnament).toBe(true);
    expect(r.nextSpec.slots.header.showSceneArt).toBe(true);
    expect(r.audit.modifiedSlots).toEqual(['slots.header']);
    expect(r.audit.untouchedSlots.length).toBe(7);
  });

  it('treats "不要隐藏状态栏" as KEEP VISIBLE and "不要显示状态栏" as HIDE', () => {
    expect(resolveVisibilityIntent('不要隐藏状态栏', /状态栏/)).toBe('show');
    expect(resolveVisibilityIntent('别去掉状态栏', /状态栏/)).toBe('show');
    expect(resolveVisibilityIntent('不要显示状态栏', /状态栏/)).toBe('hide');
    expect(resolveVisibilityIntent('隐藏状态栏', /状态栏/)).toBe('hide');
  });

  it('handles negated old preference + positive target ("别用金色，把标题改成冰蓝色" & "不要分段条，换回普通进度条")', () => {
    const { spec } = makeInitialSpec({ title: '测试作品', description: '仙侠修真灵力剑阁' });

    const r1 = compileLocalPatchInstruction(spec, '别用金色，把标题改成冰蓝色');
    expect(r1.nextSpec.slots.header.titleColor).toBe('#38bdf8');
    expect(r1.audit.modifiedSlots).toEqual(['slots.header']);
    expect(r1.audit.untouchedSlots.length).toBe(7);

    const r2 = compileLocalPatchInstruction(r1.nextSpec, '不要分段条，换回普通进度条');
    expect(r2.nextSpec.slots.statusPanel.style).toBe('bar');
    expect(r2.audit.modifiedSlots).toEqual(['slots.statusPanel']);
    expect(r2.audit.untouchedSlots.length).toBe(7);
  });

  it('refuses to mutate and asks a clarifying question when instruction is ambiguous', () => {
    const { spec } = makeInitialSpec({ title: '测试作品', description: '测试' });

    const r1 = compileLocalPatchInstruction(spec, '把界面改高级一点');
    expect(r1.audit.operations).toHaveLength(0);
    expect(r1.audit.needsClarification).toBe(true);
    expect(r1.nextSpec).toBe(spec);

    const r2 = compileLocalPatchInstruction(spec, '要不要隐藏状态栏？');
    expect(r2.audit.operations).toHaveLength(0);
    expect(r2.audit.needsClarification).toBe(true);
    expect(r2.nextSpec).toBe(spec);

    const r3 = compileLocalPatchInstruction(spec, '换个蓝色');
    expect(r3.audit.operations).toHaveLength(0);
    expect(r3.audit.needsClarification).toBe(true);
  });
});

describe('2. Zero hardcoded fake lore in analyzer & unseen genres (idol, lawyer, farm)', () => {
  it('never injects fake volleyball teammates, palace factions, or canteen dishes when absent from JSON', () => {
    const vb = makeInitialSpec({
      title: '青叶排球部',
      description: '高中排球部备战联赛的日常训练。',
    });
    const vbStr = JSON.stringify(vb.spec);
    expect(vb.analysis.genreLabel).toContain('体育');
    expect(vbStr).not.toContain('林越');
    expect(vbStr).not.toContain('市一中强敌');
    expect(vb.spec.slots.gameplayModule.kind).toBe('custom-tracker');

    const palace = makeInitialSpec({
      title: '深宫锦书',
      description: '后宫权谋与位份晋升。',
    });
    const palaceStr = JSON.stringify(palace.spec);
    expect(palace.analysis.genreLabel).toContain('宫廷');
    expect(palaceStr).not.toContain('华贵妃');
    expect(palaceStr).not.toContain('慈宁宫');

    const canteen = makeInitialSpec({
      title: '巷口大食堂',
      description: '老街社区食堂经营与口碑管理。',
    });
    const canteenStr = JSON.stringify(canteen.spec);
    expect(canteen.analysis.genreLabel).toContain('经营');
    expect(canteenStr).not.toContain('秘制红烧肉');
    expect(canteenStr).not.toContain('3420');
  });

  it('uses real module data strictly when supplied inside the work JSON', () => {
    const vbWithData = makeInitialSpec({
      title: '海城排球社',
      description: '排球联赛决胜局',
      home_score: 18,
      away_score: 17,
      opponent: '北岭高中',
      roster: [{ name: '陈锋', pos: '主攻', stamina: 91 }],
    });
    expect(vbWithData.spec.slots.gameplayModule.kind).toBe('scoreboard-roster');
    expect(vbWithData.spec.slots.gameplayModule.scoreboard?.homeScore).toBe(18);
    expect(vbWithData.spec.slots.gameplayModule.scoreboard?.awayName).toBe('北岭高中');
    expect(vbWithData.spec.slots.gameplayModule.scoreboard?.roster[0].name).toBe('陈锋');
  });

  it('accurately classifies unseen idol, lawyer, and farm works with domain-relevant stats', () => {
    const idol = makeInitialSpec({
      title: '星光练习生·出道倒计时',
      description: '带领新人偶像组合排练公演、经营粉丝口碑并冲击年度舞台。',
    });
    expect(idol.analysis.genreLabel).toContain('偶像');
    expect(idol.analysis.stats.map((s) => s.label).join(',')).toContain('人气');

    const lawyer = makeInitialSpec({
      title: '白夜辩护·刑事庭审录',
      description: '作为刑事辩护律师在法庭质询证人、补全证据链并说服陪审团。',
    });
    expect(lawyer.analysis.genreLabel).toContain('律政');
    expect(lawyer.analysis.stats.map((s) => s.label).join(',')).toContain('证据');

    const farm = makeInitialSpec({
      title: '清溪物语·四季农场',
      description: '打理荒废的田园农场，播种作物、改良土壤并靠收获经营庄园。',
    });
    expect(farm.analysis.genreLabel).toContain('农场');
    expect(farm.analysis.stats.map((s) => s.label).join(',')).toContain('农场资金');
  });
});

describe('3. Conflict-safe selective single-step revert', () => {
  it('preserves later value and notifies user when reverting an earlier edit on the same field', () => {
    const { spec: s0 } = makeInitialSpec({ title: '律政测试', description: '法庭辩护' });
    const step1 = compileLocalPatchInstruction(s0, '把标题改成冰蓝色'); // titleColor -> #38bdf8
    const step2 = compileLocalPatchInstruction(step1.nextSpec, '把对话字体改成 17px'); // fontSize -> 17
    const step3 = compileLocalPatchInstruction(step2.nextSpec, '把标题改成绯红色'); // titleColor -> #e11d48

    const history: HistoryNode[] = [
      { id: '0', label: '初始', timestamp: '00:00:00', spec: s0 },
      { id: '1', label: '改冰蓝', timestamp: '00:00:01', spec: step1.nextSpec, audit: step1.audit },
      { id: '2', label: '改17px', timestamp: '00:00:02', spec: step2.nextSpec, audit: step2.audit },
      { id: '3', label: '改绯红', timestamp: '00:00:03', spec: step3.nextSpec, audit: step3.audit },
    ];

    // Reverting step #1 (titleColor -> #38bdf8) MUST NOT overwrite step #3's #e11d48!
    const conflictRevert = revertSinglePatchStep(step3.nextSpec, history, 1, 3);
    expect(conflictRevert).not.toBeNull();
    expect(conflictRevert!.nextSpec.slots.header.titleColor).toBe('#e11d48');
    expect(conflictRevert!.audit.operations).toHaveLength(0);
    expect(conflictRevert!.audit.skippedConflicts?.length).toBeGreaterThan(0);

    // Reverting step #2 (fontSize -> 17) has no later conflict -> cleanly reverts fontSize while keeping #e11d48!
    const cleanRevert = revertSinglePatchStep(step3.nextSpec, history, 2, 3);
    expect(cleanRevert).not.toBeNull();
    expect(cleanRevert!.nextSpec.slots.dialogueStage.fontSize).toBe(14.5);
    expect(cleanRevert!.nextSpec.slots.header.titleColor).toBe('#e11d48');
  });
});

describe('4. Strict LLM whitelist, type, and range validation', () => {
  it('drops non-whitelisted slots/fields, wrong types, out-of-range numbers, and invalid CSS colors', () => {
    const { value, warnings } = validateLlmPatchOps([
      { slot: 'slots.header', field: 'titleColor', value: '#38bdf8', summary: '合法色' },
      { slot: 'slots.header', field: 'titleSize', value: 999 }, // out of range
      { slot: 'slots.header', field: 'titleColor', value: 'javascript:alert(1)' }, // invalid color
      { slot: 'slots.header', field: 'showOrnament', value: 'yes' }, // wrong type
      { slot: 'slots.header', field: 'evilInjectedField', value: 123 }, // not whitelisted
      { slot: 'slots.nonexistent', field: 'x', value: 1 }, // invalid slot
      { slot: 'slots.dialogueStage', field: 'fontSize', value: 18 }, // valid
    ]);

    expect(value).toHaveLength(2);
    expect(value[0]).toMatchObject({ slot: 'slots.header', field: 'titleColor', value: '#38bdf8' });
    expect(value[1]).toMatchObject({ slot: 'slots.dialogueStage', field: 'fontSize', value: 18 });
    expect(warnings.length).toBe(5);
  });

  it('validates Stage-1 LLM design payload and drops out-of-range/invalid fields with warnings', () => {
    const { value, warnings } = validateLlmDesignPayload(
      {
        genreLabel: '偶像养成 / 舞台出道',
        stats: [
          { id: 'fame', label: '人气', value: 60, max: 100, color: '#ec4899' },
          { id: 'bad', label: '非法项', value: 10, max: 0 }, // max < 1 -> dropped
        ],
        themes: [
          {
            id: 't1',
            name: '霓虹舞台',
            texture: 'invalid-tex', // dropped to fallback with warning
            radius: 500, // out of range -> dropped with warning
            palette: { bg: '#0b1020', text: '#ffffff', accent: '#ec4899' },
          },
          {
            id: 't2',
            name: '坏色板主题',
            palette: { bg: 'not-a-color', text: '#fff', accent: '#000' }, // whole theme dropped
          },
        ],
      },
      THEME_LIBRARY[0],
    );

    expect(value.genreLabel).toBe('偶像养成 / 舞台出道');
    expect(value.stats).toHaveLength(1);
    expect(value.themes).toHaveLength(1);
    expect(value.themes![0].radius).toBe(THEME_LIBRARY[0].radius);
    expect(warnings.length).toBeGreaterThanOrEqual(4);
  });
});

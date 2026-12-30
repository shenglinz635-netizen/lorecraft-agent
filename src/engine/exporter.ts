import type { UISpec } from '../types';

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderGameplayModuleHtml(spec: UISpec): string {
  const m = spec.slots.gameplayModule;
  if (!spec.layout.showGameplayModule || !m.visible) return '';
  const p = spec.theme.palette;
  const accent = m.accentColor || p.accent;

  let inner = '';
  if (m.kind === 'scoreboard-roster' && m.scoreboard) {
    const sb = m.scoreboard;
    const rosterHtml = sb.roster
      .map(
        (r) => `<div class="gm-card">
          <div class="gm-row"><strong>${esc(r.name)}</strong><span class="mono" style="color:${esc(accent)}">${esc(r.pos)}</span></div>
          <div class="track"><div class="fill" style="width:${Math.min(100, r.stamina)}%;background:${esc(accent)}"></div></div>
          <div class="gm-sub"><span>${esc(r.form)}</span><span class="mono">${r.stamina}%</span></div>
        </div>`,
      )
      .join('');
    inner = `<div class="scoreboard">
        <div><div class="muted">${esc(sb.homeName)}</div><div class="score mono" style="color:${esc(accent)}">${sb.homeScore}</div></div>
        <div class="period mono">${esc(sb.periodLabel)}</div>
        <div style="text-align:right"><div class="muted">${esc(sb.awayName)}</div><div class="score mono">${sb.awayScore}</div></div>
      </div>
      <div class="gm-grid">${rosterHtml}</div>`;
  } else if (m.kind === 'hierarchy-ladder' && m.ladder) {
    const ranks = m.ladder.ranks
      .map(
        (rk, idx) =>
          `<span class="rank ${idx === m.ladder!.currentRankIndex ? 'cur' : ''}">${idx === m.ladder!.currentRankIndex ? '★ ' : ''}${esc(rk)}</span>`,
      )
      .join('');
    const factions = m.ladder.factions
      .map(
        (f) => `<div class="gm-card">
          <div class="gm-row"><strong>${esc(f.name)}</strong><span class="muted">${esc(f.stance)}</span></div>
          <div class="track"><div class="fill" style="width:${f.power}%;background:${esc(accent)}"></div></div>
        </div>`,
      )
      .join('');
    inner = `<div class="ranks">${ranks}</div><div class="gm-grid">${factions}</div>`;
  } else if (m.kind === 'ledger-menu' && m.ledger) {
    const lg = m.ledger;
    const net = lg.revenue - lg.expense;
    const menuHtml = lg.menu
      .map(
        (item) => `<div class="gm-card">
          <div class="gm-row"><strong>${esc(item.name)}</strong><span class="mono" style="color:${esc(accent)}">${esc(item.price)}</span></div>
          <div class="gm-sub"><span>${esc(item.tag)}</span><span class="mono">余 ${item.stock} 份</span></div>
        </div>`,
      )
      .join('');
    inner = `<div class="gm-grid">
        <div class="gm-card"><div class="muted">今日营收</div><div class="kpi mono">¥${lg.revenue.toLocaleString()}</div></div>
        <div class="gm-card"><div class="muted">食材成本</div><div class="kpi mono">¥${lg.expense.toLocaleString()}</div></div>
        <div class="gm-card"><div class="muted">${esc(lg.cashFlowLabel)}</div><div class="kpi mono" style="color:${esc(accent)}">¥${net.toLocaleString()}</div></div>
        <div class="gm-card"><div class="muted">食客评分</div><div class="kpi mono">★ ${lg.rating.toFixed(1)}</div></div>
      </div>
      <div class="gm-grid" style="margin-top:8px">${menuHtml}</div>`;
  } else if (m.cards && m.cards.length > 0) {
    inner = `<div class="gm-grid">${m.cards
      .map(
        (c) => `<div class="gm-card">
          <div class="gm-row"><span class="muted">${esc(c.label)}</span>${c.badge ? `<span class="badge mono">${esc(c.badge)}</span>` : ''}</div>
          <div style="font-weight:600;margin-top:4px">${esc(c.value)}</div>
          ${typeof c.progress === 'number' ? `<div class="track" style="margin-top:6px"><div class="fill" style="width:${c.progress}%;background:${esc(accent)}"></div></div>` : ''}
        </div>`,
      )
      .join('')}</div>`;
  }

  return `<section class="gameplay" style="background:${esc(m.bgOverride || p.surface)}">
    <div class="gm-hdr"><strong style="color:${esc(accent)}">${esc(m.title)}</strong><span class="muted">${esc(m.subtitle)}</span></div>
    ${inner}
  </section>`;
}

/**
 * Full-fidelity standalone responsive HTML exporter (includes Gameplay Module,
 * interactive Side Widgets tabs, theme textures, and 390x844 mobile adaptation).
 */
export function exportStandaloneHtml(spec: UISpec): string {
  const { theme, slots, layout } = spec;
  const p = theme.palette;

  const statsHtml = layout.showStatusPanel
    ? `<section class="stats">${slots.statusPanel.stats
        .filter((s) => s.visible)
        .map((s) => {
          const pct = Math.max(0, Math.min(100, Math.round((s.value / Math.max(1, s.max)) * 100)));
          return `<div class="stat">
            <div class="stat-top"><span>${esc(s.label)}</span><span class="mono">${s.value}/${s.max}${esc(s.unit ?? '')}</span></div>
            <div class="track"><div class="fill" style="width:${pct}%;background:${esc(s.color)}"></div></div>
          </div>`;
        })
        .join('\n')}</section>`
    : '';

  const gameplayHtml = renderGameplayModuleHtml(spec);

  const msgsHtml = slots.dialogueStage.entries
    .map((m) => {
      const cls = m.role === 'player' ? 'msg player' : m.role === 'narrator' || m.role === 'system' ? 'msg narrator' : 'msg npc';
      const head = m.speaker
        ? `<div class="speaker">${esc(m.speaker)}${m.speakerTitle ? ` <span class="muted">· ${esc(m.speakerTitle)}</span>` : ''}${m.emotion ? ` <span class="badge">${esc(m.emotion)}</span>` : ''}</div>`
        : '';
      return `<div class="${cls}">${head}<div class="body">${esc(m.text)}</div></div>`;
    })
    .join('\n');

  const invHtml = slots.sideWidgets.inventory
    .map(
      (i) =>
        `<div class="side-item"><div class="gm-row"><strong>${esc(i.name)}</strong><span class="mono">×${i.qty}</span></div><div class="muted" style="margin-top:3px">${esc(i.desc)}</div></div>`,
    )
    .join('');

  const npcsHtml = slots.sideWidgets.npcs
    .map(
      (n) =>
        `<div class="side-item"><div class="gm-row"><strong>${esc(n.name)}</strong><span class="mono">${n.affinity >= 0 ? '+' : ''}${n.affinity}</span></div><div class="muted">${esc(n.title)} · ${esc(n.mood)}</div></div>`,
    )
    .join('');

  const questsHtml = slots.sideWidgets.quests
    .map(
      (q) =>
        `<div class="side-item"><strong>${esc(q.title)}</strong><div class="mono" style="margin-top:4px;color:${esc(p.accent)}">▸ ${esc(q.progress)}</div></div>`,
    )
    .join('');

  const choicesHtml = layout.showQuickChoices
    ? `<div class="choices">${slots.actionBar.quickChoices
        .map((c, idx) => `<button class="choice" onclick="sendChoice(this.dataset.txt)" data-txt="${esc(c)}"><span class="mono" style="color:${esc(slots.actionBar.choiceAccent || p.accent)}">${idx + 1}.</span> ${esc(c)}</button>`)
        .join('\n')}</div>`
    : '';

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(slots.header.title)} — Generated by LoreCraft Studio</title>
<style>
  * { box-sizing: border-box; }
  body { margin:0; background:${p.bg}; color:${p.text}; font-family:${theme.fontBody}; min-height:100vh; padding:14px; }
  .shell { max-width:1040px; margin:0 auto; background:${p.surface}; border:1px solid ${p.borderStrong}; border-radius:${theme.radius}px; overflow:hidden; box-shadow:0 18px 50px rgba(0,0,0,0.35); }
  .hdr { padding:18px 20px; border-bottom:1px solid ${slots.header.borderAccent || p.borderStrong}; background:${slots.header.bgOverride || p.bgSecondary}; }
  .hdr h1 { margin:0; font-family:${theme.fontDisplay}; font-size:${slots.header.titleSize}px; color:${slots.header.titleColor || p.accent}; }
  .hdr .sub { margin-top:4px; font-size:12px; color:${p.textMuted}; }
  .hdr .meta { margin-top:8px; font-size:12px; color:${p.textMuted}; display:flex; flex-wrap:wrap; gap:12px; }
  .stats { display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:10px; padding:14px 20px; border-bottom:1px solid ${p.border}; }
  .stat { background:${p.surfaceElevated}; border:1px solid ${p.border}; border-radius:${theme.radius}px; padding:8px 10px; }
  .stat-top { display:flex; justify-content:space-between; font-size:12px; margin-bottom:6px; gap:6px; }
  .mono { font-family:${theme.fontMono}; font-variant-numeric:tabular-nums; }
  .muted { color:${p.textMuted}; font-size:11.5px; }
  .badge { font-size:10.5px; padding:1px 7px; border-radius:999px; background:${p.accentSoft}; color:${p.accent}; border:1px solid ${p.border}; }
  .track { height:6px; background:rgba(128,128,128,0.2); border-radius:999px; overflow:hidden; }
  .fill { height:100%; border-radius:999px; }
  .gameplay { padding:12px 20px; border-bottom:1px solid ${p.border}; }
  .gm-hdr { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:8px; font-size:12px; }
  .gm-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:8px; }
  .gm-card { padding:8px 10px; border-radius:${theme.radius}px; background:${p.surfaceElevated}; border:1px solid ${p.border}; font-size:12px; }
  .gm-row { display:flex; justify-content:space-between; align-items:center; gap:6px; }
  .gm-sub { display:flex; justify-content:space-between; margin-top:4px; font-size:10.5px; color:${p.textMuted}; }
  .scoreboard { display:grid; grid-template-columns:1fr auto 1fr; align-items:center; gap:10px; padding:10px 14px; border-radius:${theme.radius}px; background:${p.surfaceElevated}; border:1px solid ${p.borderStrong}; margin-bottom:8px; }
  .score { font-size:24px; font-weight:800; }
  .period { padding:3px 10px; border-radius:999px; background:${p.accentSoft}; color:${p.accent}; font-size:11px; }
  .ranks { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:8px; }
  .rank { padding:4px 10px; border-radius:${theme.radius}px; font-size:11.5px; background:${p.surfaceElevated}; border:1px solid ${p.border}; color:${p.textMuted}; }
  .rank.cur { background:${p.accent}; color:#fff; font-weight:700; border-color:${p.accent}; }
  .kpi { font-size:15px; font-weight:700; margin-top:3px; }
  .workspace { display:grid; grid-template-columns:${layout.showSideWidgets ? '1fr 270px' : '1fr'}; }
  .stage { padding:18px 20px; display:flex; flex-direction:column; gap:12px; min-height:280px; }
  .side { border-left:1px solid ${p.border}; padding:14px; background:${p.bgSecondary}; display:flex; flex-direction:column; gap:8px; }
  .side-tabs { display:grid; grid-template-columns:repeat(3,1fr); gap:5px; }
  .side-tab { padding:6px 4px; border-radius:${theme.radius}px; border:1px solid ${p.border}; background:${p.surfaceElevated}; color:${p.textMuted}; font-size:11.5px; cursor:pointer; }
  .side-tab.active { border-color:${p.accent}; color:${p.accent}; background:${p.accentSoft}; font-weight:700; }
  .side-item { padding:8px 10px; border-radius:${theme.radius}px; background:${p.surfaceElevated}; border:1px solid ${p.border}; font-size:12px; }
  .msg { padding:12px 14px; border-radius:${slots.dialogueStage.bubbleRadius}px; font-size:${slots.dialogueStage.fontSize}px; line-height:${slots.dialogueStage.lineHeight}; border:1px solid ${p.border}; background:${slots.dialogueStage.npcBgOverride || p.npcBubble}; word-break:break-word; }
  .msg.narrator { border-left:3px solid ${slots.dialogueStage.narratorAccent || p.accent}; background:${p.accentSoft}; }
  .msg.player { background:${slots.dialogueStage.playerBgOverride || p.playerBubble}; margin-left:auto; max-width:85%; }
  .speaker { font-weight:700; color:${p.accent}; margin-bottom:4px; font-size:13px; }
  .actions { padding:14px 20px; border-top:1px solid ${p.borderStrong}; background:${p.bgSecondary}; display:flex; flex-direction:column; gap:10px; }
  .choices { display:grid; grid-template-columns:${slots.actionBar.choiceLayout === 'stack' ? '1fr' : 'repeat(auto-fit,minmax(220px,1fr))'}; gap:8px; }
  .choice { text-align:left; padding:9px 12px; border-radius:${theme.radius}px; border:1px solid ${p.border}; background:${p.surfaceElevated}; color:${p.text}; cursor:pointer; font-size:12.5px; }
  .choice:hover { border-color:${p.accent}; }
  .composer { display:flex; gap:8px; }
  .composer input { flex:1; min-width:0; padding:10px 12px; border-radius:${theme.radius}px; border:1px solid ${p.borderStrong}; background:${p.surface}; color:${p.text}; }
  .composer button { padding:10px 16px; border-radius:${theme.radius}px; border:none; background:${slots.actionBar.sendBgOverride || p.accent}; color:#fff; font-weight:700; cursor:pointer; flex-shrink:0; }
  @media (max-width: 720px) {
    body { padding:0; }
    .shell { border-radius:0; border:none; }
    .workspace { grid-template-columns:1fr; }
    .side { border-left:none; border-top:1px solid ${p.border}; }
    .stats { grid-template-columns:repeat(2,minmax(0,1fr)); padding:10px 12px; }
  }
</style>
</head>
<body>
  <div class="shell">
    <header class="hdr">
      <h1>${esc(slots.header.title)}</h1>
      <div class="sub">${esc(slots.header.subtitle)}</div>
      ${slots.header.showLocationMeta ? `<div class="meta"><span>${esc(slots.header.chapter)}</span><span>📍 ${esc(slots.header.location)}</span><span>🕒 ${esc(slots.header.timeText)}</span></div>` : ''}
    </header>
    ${statsHtml}
    ${gameplayHtml}
    <div class="workspace">
      <div style="display:flex;flex-direction:column;min-width:0">
        <main class="stage" id="stage">${msgsHtml}</main>
        <footer class="actions">
          ${choicesHtml}
          <div class="composer">
            <input id="inp" placeholder="${esc(slots.actionBar.placeholder)}" onkeydown="if(event.key==='Enter')sendInput()" />
            <button onclick="sendInput()">${esc(slots.actionBar.sendLabel)}</button>
          </div>
        </footer>
      </div>
      ${
        layout.showSideWidgets
          ? `<aside class="side">
              <div class="side-tabs">
                <button class="side-tab active" onclick="showTab('inv',this)">${esc(slots.sideWidgets.inventoryTitle)}</button>
                <button class="side-tab" onclick="showTab('npc',this)">${esc(slots.sideWidgets.npcsTitle)}</button>
                <button class="side-tab" onclick="showTab('qst',this)">${esc(slots.sideWidgets.questsTitle)}</button>
              </div>
              <div id="tab-inv">${invHtml}</div>
              <div id="tab-npc" style="display:none">${npcsHtml}</div>
              <div id="tab-qst" style="display:none">${questsHtml}</div>
            </aside>`
          : ''
      }
    </div>
  </div>
  <script>
    function showTab(id, btn){
      ['inv','npc','qst'].forEach(k=>{ const el=document.getElementById('tab-'+k); if(el) el.style.display=k===id?'flex':'none'; if(el){el.style.flexDirection='column'; el.style.gap='7px';} });
      document.querySelectorAll('.side-tab').forEach(b=>b.classList.remove('active'));
      if(btn) btn.classList.add('active');
    }
    showTab('inv', document.querySelector('.side-tab'));
    function appendPlayer(t){ if(!t) return; const d=document.createElement('div'); d.className='msg player'; d.textContent=t; document.getElementById('stage').appendChild(d); d.scrollIntoView({behavior:'smooth'}); }
    function sendChoice(t){ appendPlayer(t); }
    function sendInput(){ const i=document.getElementById('inp'); appendPlayer(i.value.trim()); i.value=''; }
  </script>
</body>
</html>`;
}

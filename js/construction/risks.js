/* =========================================================
   VizionIQ for Construction · Risk & Intervention Center (route c-risks)
   register       risk register: likelihood × impact matrix, live score against the score at
                  identification, and the register table (owner, trend, events, mitigations, residual)
   interventions  board by status (Proposed → Verified) with overdue and escalated flags;
                  status buttons change state through VQ.cxs, so the forecast moves everywhere
   outcomes       what the completed and verified work achieved: recovered days and ₹, outcome
                  measures, before/after closure evidence and recorded approvals
   Also defines VQ.cxEsc (escalation flags, shared with event.js) and VQ.do.escalate.
   ========================================================= */
(() => {
  const D = VQ.cx, U = VQ.cxu, UI = VQ.UI, I = VQ.I, esc = VQ.esc;
  const S = () => VQ.cxs;

  /* ---------- escalation flags (persisted; cleared by VQ.cxs.reset) ---------- */
  const ESC_KEY = 'cx.esc';
  VQ.cxEsc = {
    all: () => VQ.store.get(ESC_KEY, {}),
    is: id => !!VQ.store.get(ESC_KEY, {})[id],
    /* who an action escalates to: the owner's manager for its kind, then the Project Director */
    to: i => {
      const UP = { Safety: 'SH-HSE', Quality: 'SH-PMC', Materials: 'SH-PD', Equipment: 'SH-PD', Schedule: 'SH-PD', Workforce: 'SH-PD', Engineering: 'SH-PMC' };
      const up = UP[i.kind] || 'SH-PD';
      return up === i.owner ? 'SH-PD' : up;
    },
  };
  const reset0 = VQ.cxs.reset;
  VQ.cxs.reset = () => { VQ.store.set(ESC_KEY, {}); reset0(); };
  /* escalate|INT → flags the action and notifies the next level (the notification itself is outside this demo) */
  VQ.do.escalate = id => {
    const i = S().int(id); if (!i) return;
    const all = VQ.cxEsc.all(), to = VQ.cxEsc.to(i);
    all[id] = { t: S().now(), to };
    VQ.store.set(ESC_KEY, all);
    VQ.toast(`${id} escalated to the ${S().who(to)} (demo)`);
    VQ.render(true);
  };

  /* ---------- styles (prefix cxr-) ---------- */
  if (!document.getElementById('css-cxr')) {
    const s = document.createElement('style'); s.id = 'css-cxr';
    s.textContent = `
.cxr-mx { display: grid; grid-template-columns: 26px repeat(5, minmax(0, 1fr)); grid-template-rows: repeat(5, minmax(58px, auto)) 22px; gap: 3px; }
.cxr-mx .ax { font-size: 11px; color: var(--text-2); font-weight: 700; display: grid; place-items: center; }
.cxr-mx .cell { border-radius: 6px; padding: 4px; display: flex; flex-wrap: wrap; align-content: flex-start; gap: 3px; min-width: 0; }
.cxr-mx .cell.b1 { background: #e7f6ec; } .cxr-mx .cell.b2 { background: #fff4d6; } .cxr-mx .cell.b3 { background: #fde3d2; } .cxr-mx .cell.b4 { background: #f9d3d2; }
.cxr-mx .cell .sc { font-size: 9.5px; color: rgba(30,40,60,.45); font-weight: 700; width: 100%; line-height: 1; }
.cxr-dot { display: inline-flex; align-items: center; height: 20px; padding: 0 6px; border-radius: 10px; font-size: 10.5px; font-weight: 800; color: #fff; cursor: pointer;
  background: var(--navy-600, #0d3170); white-space: nowrap; }
.cxr-dot.crit { background: var(--crit); } .cxr-dot.warn { background: #c77f00; } .cxr-dot.good { background: var(--good); }
.cxr-dot.ghost { background: transparent; color: var(--text-2); border: 1px dashed var(--axis); font-weight: 600; }
.cxr-mxl { display: flex; justify-content: space-between; font-size: 11px; color: var(--text-2); margin-top: 6px; gap: 10px; flex-wrap: wrap; }
.cxr-mxl i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 4px; vertical-align: -1px; }
.cxr-bars .r { display: grid; grid-template-columns: 52px minmax(0, 1fr) 70px; gap: 10px; align-items: center; padding: 5px 0; border-bottom: 1px solid var(--line-2); }
.cxr-bars .r:last-child { border-bottom: 0; } .cxr-bars .r > a { font-weight: 700; font-size: 12px; }
.cxr-bars .trk { position: relative; height: 14px; background: var(--line-2); border-radius: 4px; }
.cxr-bars .trk i { position: absolute; top: 0; bottom: 0; left: 0; border-radius: 4px; }
.cxr-bars .trk i.base { background: #d5dbe5; } .cxr-bars .trk i.live { top: 3px; bottom: 3px; }
.cxr-bars .trk b { position: absolute; top: -3px; bottom: -3px; width: 2px; background: var(--ink); border-radius: 1px; }
.cxr-bars .v { font-size: 12px; text-align: right; color: var(--text-2); white-space: nowrap; } .cxr-bars .v b { color: var(--ink); }
.cxr-legend { display: flex; gap: 14px; flex-wrap: wrap; font-size: 11.5px; color: var(--text-2); margin-top: 8px; }
.cxr-legend i { display: inline-block; width: 14px; height: 8px; border-radius: 2px; margin-right: 5px; vertical-align: 0; }
.cxr-tbl .tbl td { vertical-align: top; } .cxr-tbl .cx-chips { max-width: 240px; }
.cxr-tbl .sc { display: flex; align-items: center; gap: 8px; } .cxr-tbl .sc .small { white-space: nowrap; } .cxr-tbl .sc .cx-score { width: 30px; height: 30px; font-size: 13px; }
.cxr-board { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; align-items: start; margin-bottom: 12px; }
.cxr-colh { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-radius: 8px; background: var(--card); border: 1px solid var(--line); margin-bottom: 8px;
  font-weight: 700; font-size: 13px; color: var(--ink); }
.cxr-colh .n { margin-left: auto; font-size: 12px; color: var(--text-2); font-weight: 700; }
.cxr-colh i.d { width: 9px; height: 9px; border-radius: 50%; flex: none; }
.cxr-card { background: var(--card); border: 1px solid var(--line); border-radius: 9px; padding: 10px 11px; margin-bottom: 8px; box-shadow: var(--shadow); cursor: pointer; }
.cxr-card:hover { border-color: var(--blue); }
.cxr-card.od { border-left: 3px solid var(--crit); } .cxr-card.esc { border-left: 3px solid #8a3ffc; }
.cxr-card .t { font-size: 12.5px; font-weight: 700; color: var(--ink); line-height: 1.3; }
.cxr-card .m { font-size: 11.5px; color: var(--text-2); margin-top: 4px; line-height: 1.4; }
.cxr-card .fl { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 6px; } .cxr-card .fl .pill { font-size: 10.5px; }
.cxr-card .acts { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 8px; } .cxr-card .acts .btn.sm { height: 24px; padding: 0 8px; font-size: 11.5px; min-width: 0; }
.cxr-empty { border: 1px dashed var(--line); border-radius: 9px; padding: 14px 10px; font-size: 12px; color: var(--muted); text-align: center; }
.cxr-ba { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; } .cxr-ba .cam { aspect-ratio: 16 / 10; }
.cxr-ph { border: 1.5px dashed var(--axis); border-radius: 9px; display: grid; place-items: center; text-align: center; font-size: 12px; color: var(--text-2);
  aspect-ratio: 16 / 10; padding: 10px; background: var(--line-2); }
.cxr-big { font-size: 26px; font-weight: 800; color: var(--ink); line-height: 1.1; } .cxr-big small { font-size: 13px; color: var(--text-2); font-weight: 600; }
.cxr-rec { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.cxr-rec > div { border: 1px solid var(--line-2); border-radius: 9px; padding: 10px 12px; min-width: 0; }
.cxr-rec .k { font-size: 11.5px; color: var(--text-2); font-weight: 600; margin-bottom: 4px; } .cxr-rec .s { font-size: 11.5px; color: var(--text-2); margin-top: 4px; }
@media (max-width: 1180px) { .cxr-board { grid-template-columns: repeat(3, minmax(0, 1fr)); } .cxr-rec { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
`;
    document.head.appendChild(s);
  }

  /* ---------- shared bits ---------- */
  const STATUS_COL = { Proposed: 'var(--muted)', Assigned: 'var(--info, #1565d8)', 'In progress': 'var(--warn)', Completed: 'var(--violet, #6a4fd0)', Verified: 'var(--good)' };
  const VERB = (to, from) => to === 'Assigned' ? 'Assign' : to === 'In progress' ? (from === 'Completed' ? 'Reopen' : 'Start') : to === 'Completed' ? 'Complete'
    : to === 'Verified' ? 'Verify' : to === 'Proposed' ? 'Reopen' : 'Reject';
  /* buttons for the legal next statuses; Verified with missing evidence/approval opens the card instead */
  const statusBtns = i => {
    const miss = S().missing(i.id);
    return S().next(i.id).map(st => {
      const fwd = st !== 'Rejected' && S().FLOW.indexOf(st) > S().FLOW.indexOf(i.status);
      const blocked = st === 'Verified' && miss.length;
      return `<button class="btn sm ${fwd ? 'primary' : 'ghost'}" ${blocked ? `data-do="int|${i.id}" data-tip="${esc('Still needed: ' + miss.join(', '))}"` : `data-do="status|${i.id}|${st}"`}>${VERB(st, i.status)}</button>`;
    }).join('');
  };
  const flags = i => {
    const f = [];
    if (S().overdue(i.id)) f.push(UI.pill('Overdue', 'high', 'clock'));
    if (VQ.cxEsc.is(i.id)) f.push(UI.pill('Escalated to ' + S().who(VQ.cxEsc.all()[i.id].to), 'violet', 'mega'));
    if (i.needsApprovalBy && !i.approvedBy && ['In progress', 'Completed'].includes(i.status)) f.push(UI.pill('Awaiting ' + S().who(i.needsApprovalBy), 'medium', 'shield'));
    return f;
  };
  const level = n => n >= 15 ? 'High' : n >= 8 ? 'Medium' : 'Low';
  const band = n => n >= 15 ? 'b4' : n >= 10 ? 'b3' : n >= 5 ? 'b2' : 'b1';

  /* register filters: category group and live level */
  const GROUPS = { all: null, sched: ['Schedule', 'Commercial'], supply: ['Supply chain', 'Materials', 'Equipment', 'Workforce'], safety: ['Safety'], quality: ['Quality', 'Engineering'] };
  const risksFiltered = () => {
    const g = GROUPS[VQ.state.rgrp || 'all'], lv = VQ.state.rlvl || 'all';
    return D.risks.filter(r => (!g || g.includes(r.cat)) && (lv === 'all' || S().riskScore(r.id).level === lv))
      .sort((a, b) => S().riskScore(b.id).score - S().riskScore(a.id).score || b.score - a.score);
  };

  /* ---------- register ---------- */
  const matrix = list => {
    const cells = {};
    list.forEach(r => { const s = S().riskScore(r.id), L = Math.round(s.L), Im = Math.round(s.I); (cells[`${L}-${Im}`] = cells[`${L}-${Im}`] || []).push({ r, s }); });
    let g = '';
    for (let L = 5; L >= 1; L--) {
      g += `<div class="ax">${L}</div>`;
      for (let Im = 1; Im <= 5; Im++) {
        const here = cells[`${L}-${Im}`] || [];
        g += `<div class="cell ${band(L * Im)}" data-tip="Likelihood ${L} × impact ${Im} = ${L * Im} (${level(L * Im)})"><span class="sc">${L * Im}</span>${here.map(({ r, s }) =>
          `<a class="cxr-dot ${s.tone}" data-do="ent|${r.id}" data-tip="${esc(`<b>${r.id} · ${r.title}</b><br>Now ${s.L} × ${s.I} = ${s.score} · at identification ${r.L} × ${r.I} = ${r.score}<br>${s.active} of ${s.total} mitigations in effect`)}">${r.id.replace('R-', 'R')}</a>`).join('')}</div>`;
      }
    }
    g += '<div></div>' + [1, 2, 3, 4, 5].map(n => `<div class="ax">${n}</div>`).join('');
    return `<div class="cxr-mx">${g}</div>
      <div class="cxr-mxl"><span>Likelihood ↑ (1 rare – 5 almost certain) · Impact → (1 minor – 5 severe)</span>
      <span><i style="background:#f9d3d2"></i>High ≥ 15 <i style="background:#fde3d2;margin-left:8px"></i>10–14 <i style="background:#fff4d6;margin-left:8px"></i>5–9 <i style="background:#e7f6ec;margin-left:8px"></i>&lt; 5</span></div>`;
  };
  const movement = list => `<div class="cxr-bars">${list.map(r => {
    const s = S().riskScore(r.id), col = s.tone === 'crit' ? 'var(--crit)' : s.tone === 'warn' ? 'var(--warn)' : 'var(--good)';
    return `<div class="r"><a data-do="ent|${r.id}">${r.id}</a><div class="trk" data-tip="${esc(`${r.title}<br>At identification ${r.score} · now ${s.score} · residual target ${s.residual}`)}">
      <i class="base" style="width:${r.score * 4}%"></i><i class="live" style="width:${s.score * 4}%;background:${col}"></i><b style="left:${s.residual * 4}%"></b></div>
      <div class="v"><b>${s.score}</b> of ${r.score}</div></div>`; }).join('')}</div>
    <div class="cxr-legend"><span><i style="background:#d5dbe5"></i>Score at identification</span><span><i style="background:var(--crit)"></i>Live score</span>
      <span><i style="background:var(--ink);width:2px;height:12px"></i>Residual target</span></div>`;
  const registerTable = list => UI.table([
    { k: 'id', label: 'Risk', fmt: (v, r) => `<a class="b" data-do="ent|${r.id}">${r.id}</a> <span class="ink">${esc(r.title)}</span>${r.text ? `<div class="small t2" style="margin-top:2px">${esc(r.text)}</div>` : ''}` },
    { k: 'cat', label: 'Category' },
    { k: 'owner', label: 'Owner', fmt: v => U.chip(v, { label: S().who(v) }) },
    { k: 'score', label: 'Score now', fmt: (v, r) => { const s = S().riskScore(r.id);
      return `<div class="sc"><span class="cx-score ${s.tone}">${s.score}</span><span class="small t2" data-tip="Likelihood ${s.L} × impact ${s.I} now">${s.L} × ${s.I}<br>was ${r.score}</span></div>`; } },
    { k: 'trend', label: 'Trend', fmt: v => v === 'up' ? `<span style="color:var(--crit-ink)" data-tip="Rising over the last 4 weeks">${I('up')}</span>`
      : v === 'down' ? `<span style="color:var(--good-ink)" data-tip="Falling">${I('down')}</span>` : '<span class="t2" data-tip="Steady">Steady</span>' },
    { k: 'events', label: 'Linked events', fmt: (v, r) => (r.events || []).length ? U.chips(r.events.map(e => e), { short: 1 }) : '<span class="t2">None open</span>' },
    { k: 'mit', label: 'Mitigations', fmt: (v, r) => { const s = S().riskScore(r.id);
      return `<div class="small"><b class="ink">${s.active} of ${s.total}</b> in effect</div><div class="cx-chips" style="margin-top:4px">${r.mitigatedBy.map(id => { const i = S().int(id);
        return `<a class="cx-chip" style="--c:${STATUS_COL[i.status] || 'var(--muted)'}" data-do="int|${id}" data-tip="${esc(`${i.title}<br>${i.status} · ${S().who(i.owner)}`)}">${I('flag')}<span>${id}</span></a>`; }).join('')}</div>`; } },
    { k: 'res', label: 'Residual', r: 1, fmt: (v, r) => `<b class="ink">${r.residual.L * r.residual.I}</b><div class="small t2">${r.residual.L} × ${r.residual.I}</div>` },
  ], list.map(r => ({ ...r })));

  const registerView = () => {
    const list = risksFiltered(), all = D.risks.map(r => S().riskScore(r.id));
    const cnt = lv => all.filter(s => s.level === lv).length;
    const moved = D.risks.filter(r => S().riskScore(r.id).score < r.score).length;
    return `<div class="grid g-2-1" style="grid-template-columns:minmax(0,1.15fr) minmax(0,1fr)">
        ${UI.card('Likelihood × impact, live', matrix(list), { icon: 'grid', right: `<span class="small t2">${list.length} of ${D.risks.length} risks shown</span>` })}
        ${UI.card('Score now against the score at identification', movement(list)
          + `<div class="card-note mt">${cnt('High')} high, ${cnt('Medium')} medium and ${cnt('Low')} low across the register. ${moved} risk${moved === 1 ? ' has' : 's have'} come down because a mitigation is in progress or done; a score moves part-way to its residual target for each mitigation in effect.</div>`,
          { icon: 'gauge' })}
      </div>
      ${UI.card('Risk register', `<div class="cxr-tbl">${registerTable(list)}</div>`, { icon: 'file', cls: 'mb',
        right: `<a data-go="c-risks/interventions">Interventions ${I('chev')}</a>` })}`;
  };

  /* ---------- interventions board ---------- */
  const INT_FILTERS = [['all', 'All'], ['recovery', 'L12 recovery'], ['Safety', 'Safety'], ['Quality', 'Quality'], ['flag', 'Overdue or escalated']];
  const intsFiltered = () => {
    const f = VQ.state.ikind || 'all';
    return S().ints().filter(i => f === 'all' || (f === 'recovery' ? i.recoversDays > 0 : f === 'flag' ? S().overdue(i.id) || VQ.cxEsc.is(i.id) : i.kind === f));
  };
  const boardCard = i => {
    const od = S().overdue(i.id), es = VQ.cxEsc.is(i.id);
    const evs = i.eventIds.length ? i.eventIds.map(e => `<a data-go="c-event/${e}/act">${e}</a>`).join(', ') : i.riskIds.join(', ');
    return `<div class="cxr-card ${od ? 'od' : ''} ${es ? 'esc' : ''}" data-do="int|${i.id}">
      <div class="row" style="gap:6px;align-items:flex-start"><span class="li-ic tone-${i.status === 'Verified' ? 'good' : 'info'}" style="flex:none;width:24px;height:24px">${I(U.KIND_ICON[i.kind] || 'flag')}</span>
        <div class="t">${esc(i.title)}</div></div>
      <div class="m">${i.id} · ${esc(S().who(i.owner))}<br><span class="${od ? 'cx-od' : ''}">Due ${D.fmtDT(i.due)}</span> · ${evs}</div>
      ${i.recoversDays || i.costLakh ? `<div class="m">${i.recoversDays ? `Recovers ${i.recoversDays} d${S().isActive(i) ? ' (counted)' : ''}` : ''}${i.recoversDays && i.costLakh ? ' · ' : ''}${i.costLakh ? U.amount(i.costLakh / 100) + ' est.' : ''}</div>` : ''}
      ${flags(i).length ? `<div class="fl">${flags(i).join('')}</div>` : ''}
      ${S().next(i.id).length ? `<div class="acts">${statusBtns(i)}${!['Completed', 'Verified', 'Rejected'].includes(i.status) && !es ? `<button class="btn sm ghost" data-do="escalate|${i.id}">Escalate</button>` : ''}</div>` : ''}
    </div>`;
  };
  const interventionsView = () => {
    const list = intsFiltered(), k = S().kpis(), f = S().forecast();
    const cols = S().FLOW.map(st => {
      const here = list.filter(i => i.status === st).sort((a, b) => (S().overdue(b.id) - S().overdue(a.id)) || a.due.localeCompare(b.due));
      return `<div><div class="cxr-colh"><i class="d" style="background:${STATUS_COL[st]}"></i>${st}<span class="n">${here.length}</span></div>
        ${here.map(boardCard).join('') || `<div class="cxr-empty">No ${VQ.state.ikind && VQ.state.ikind !== 'all' ? 'matching ' : ''}actions ${st === 'Verified' ? 'verified yet' : 'here'}</div>`}</div>`;
    }).join('');
    const rej = list.filter(i => i.status === 'Rejected');
    return UI.kpis([
      { icon: 'flag', bg: 'bg-info', value: k.interventions.open, label: 'Open interventions', tip: 'Not yet verified or rejected' },
      { icon: 'clock', bg: 'bg-crit', value: k.interventions.overdue, label: 'Overdue', delta: { text: `${Object.keys(VQ.cxEsc.all()).length} escalated` } },
      { icon: 'shield', bg: 'bg-warn', value: k.interventions.awaitingApproval, label: 'Awaiting a recorded approval' },
      { icon: 'shieldcheck', bg: 'bg-good', value: k.interventions.verified, label: 'Verified' },
      { icon: 'cal', bg: 'bg-serious', value: `${f.recovered} of ${D.l12.recoverCap}`, unit: 'days', label: 'L12 days recovered', go: 'c-risks/outcomes',
        delta: { text: `completion ${D.fmtDate(f.completion, 'y')}` } },
    ], 'g5')
      + `<div class="cxr-board">${cols}</div>`
      + (rej.length ? UI.card('Rejected', rej.map(i => U.intRow(i.id)).join(''), { icon: 'ban', cls: 'mb' }) : '')
      + `<div class="card-note mb">Recovery actions count toward the L12 forecast once they are In progress. Safety and quality actions need a closure photo, and where marked an approval recorded for the authorised role, before Verified. Click a card for its owner, due date, closure photo and history.</div>`;
  };

  /* ---------- outcomes ---------- */
  const closureFrame = i => {
    if (!i.closureEvidence) return `<div class="cxr-ph"><div>${I('clip')}<br>No closure photo yet<br><a data-do="evidence|${i.id}">Attach one</a></div></div>`;
    return U.frame(i.closureEvidence.file, [], { label: 'Closure photo', time: i.closureEvidence.t, live: false });
  };
  const beforeFrame = i => {
    const ev = i.eventIds.length ? D.event(i.eventIds[0]) : null;
    if (ev) return U.evidence(ev, 0, { label: `${ev.id} · before`, live: false, topRight: '' });
    return `<div class="cxr-ph"><div>${I('eye')}<br>Raised from a risk review<br>(${i.riskIds.join(', ')}), no detection frame</div></div>`;
  };
  const outcomesView = () => {
    const f = S().forecast(), A = D.recovery.find(o => o.id === 'A'), Cc = D.recovery.find(o => o.id === 'C');
    const savedCr = Math.round((A.exposureCr - f.exposureCr) * 100) / 100;
    const rec = S().ints(i => i.recoversDays > 0);
    const wf = VQ.Viz.waterfall({ h: 220, unit: 'days', start: { label: 'No|action', value: D.l12.slipDays, tone: 'crit' },
      items: rec.map(i => ({ label: i.id, value: S().isActive(i) ? -i.recoversDays : 0, tone: 'good', note: `${i.title} · ${i.status}` })),
      total: { label: 'Live|forecast', value: f.slipDays }, fmt: v => (v ? `${v} d` : '–'), yTitle: 'L12 critical-path days' });
    const closed = S().ints({ status: ['Completed', 'Verified'] }).sort((a, b) => (a.status === 'Verified') - (b.status === 'Verified'));
    const outs = D.outcomes.map(o => ({ o, v: S().outcome(o.id) }));
    const order = { Verified: 0, 'Target met': 1, Improving: 2, Pending: 3 };
    outs.sort((a, b) => order[a.v.status] - order[b.v.status]);
    return `${UI.card('Schedule and cost recovered on the L12 slab', `<div class="cxr-rec">
        <div><div class="k">Critical-path days recovered</div><div class="cxr-big">${f.recovered} <small>of ${D.l12.recoverCap} possible</small></div>
          <div class="s">${f.slipDays} days of L12 slip left; ${D.l12.slipDays} if nothing changes</div></div>
        <div><div class="k">Forecast completion</div><div class="cxr-big">${D.fmtDate(f.completion, 'y')}</div>
          <div class="s">${D.fmtDate(A.completion, 'y')} if nothing changes · baseline ${D.fmtDate(f.baseline, 'y')}</div></div>
        <div><div class="k">Prolongation exposure avoided</div><div class="cxr-big">${U.money(savedCr, 'Estimated')}</div>
          <div class="s">Exposure now ${U.amount(f.exposureCr)} against ${U.amount(A.exposureCr)}</div></div>
        <div><div class="k">Cost of the actions counted</div><div class="cxr-big">${U.money(f.actionCostCr, 'Estimated')}</div>
          <div class="s">Option C in full: ${U.amount(Cc.actionCostCr)} for ${Cc.recoversDays} days</div></div>
      </div><div class="grid g-2-1 mt" style="margin-bottom:0"><div>${wf}</div><div>${rec.map(i => `<div class="row between" style="padding:5px 0;border-bottom:1px solid var(--line-2);gap:8px">
        <a class="small b" data-do="int|${i.id}" style="min-width:0">${i.id} · ${esc(i.title)}</a>${U.statusPill(i.status)}</div>`).join('')}
        <div class="card-note mt">Days count once an action is In progress (cap ${D.l12.recoverCap}). Exposure is ₹${D.project.delayLakhPerDay} lakh per critical-path day.</div></div></div>`,
        { icon: 'trend', cls: 'mb', right: `<a data-go="c-commercial/recovery">Recovery scenarios ${I('chev')}</a>` })}
      <div class="grid g-5-3">
        ${UI.card(`Completed and verified work · ${closed.length}`, closed.length ? closed.map(i => {
          const ap = i.approvedBy ? `<div class="note-ap small" style="color:var(--good-ink);margin-top:6px">${I('shieldcheck')} Approval recorded: ${esc(S().who(i.approvedBy.role))} · ${esc(i.approvedBy.t)}${i.approvedBy.note ? ' · ' + esc(i.approvedBy.note) : ''}</div>`
            : i.needsApprovalBy ? `<div class="small" style="color:var(--warn-ink);margin-top:6px">Awaiting the ${esc(S().who(i.needsApprovalBy))}’s approval (recorded by the app, not given by it)</div>` : '';
          return `<div style="padding:10px 0;border-bottom:1px solid var(--line-2)"><div class="row between" style="gap:8px;align-items:flex-start">
              <div style="min-width:0"><a class="b" data-do="int|${i.id}">${i.id} · ${esc(i.title)}</a><div class="small t2">${esc(S().who(i.owner))} · ${i.eventIds.join(', ') || i.riskIds.join(', ')}</div></div>
              <div class="row" style="gap:6px;flex:none">${U.statusPill(i.status)}${S().next(i.id).includes('Verified') ? statusBtns(i) : ''}</div></div>
            <div class="cxr-ba mt">${beforeFrame(i)}${closureFrame(i)}</div>${ap}
            ${i.outcomeIds.map(o => U.outcomeRow(o)).join('')}</div>`; }).join('')
          : `<div class="card-note">Nothing completed yet. Mark an action Completed on the <a data-go="c-risks/interventions">board</a> to see its evidence here.</div>`, { icon: 'checkc' })}
        ${UI.card('Outcome measures', outs.map(({ o }) => U.outcomeRow(o.id)).join(''), { icon: 'crosshair', right: `<span class="small t2">${outs.filter(x => x.v.met).length} of ${outs.length} at target</span>` })}
      </div>`;
  };

  VQ.screen('c-risks', {
    ws: 'construction',
    title: 'Risk &amp; Intervention Center',
    sub: ctx => ctx.vid === 'register' ? `${D.risks.length} project risks scored live from the state of their mitigations`
      : ctx.vid === 'interventions' ? `${S().ints().length} interventions across ${D.events.length} events and the risk register · status changes update the forecast everywhere`
        : 'What the completed and verified actions changed',
    crumbs: [['Project Command', 'c-home'], ['Risks &amp; Actions']],
    tabs: [['register', 'Risk register'], ['interventions', 'Interventions'], ['outcomes', 'Outcomes']],
    headRight: () => `<button class="btn ghost sm" data-do="reset">${I('refresh')}Reset demo state</button>`,
    views: {
      register: { render: registerView,
        filters: () => UI.seg('rgrp', [['all', 'All'], ['sched', 'Schedule & cost'], ['supply', 'Supply & plant'], ['safety', 'Safety'], ['quality', 'Quality & design']], VQ.state.rgrp || 'all')
          + UI.seg('rlvl', [['all', 'Any level'], ['High', 'High'], ['Medium', 'Medium'], ['Low', 'Low']], VQ.state.rlvl || 'all') },
      interventions: { render: interventionsView, filters: () => UI.seg('ikind', INT_FILTERS, VQ.state.ikind || 'all') },
      outcomes: { render: outcomesView },
    },
  });
})();

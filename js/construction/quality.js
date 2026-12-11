/* =========================================================
   VizionIQ for Construction · Quality (c-quality)
   overview     inspection pass rate, hold points, NCRs, rework cost, the L12 rebar deviation, latest visual flags
   inspections  ITP hold points and approver roles, the live ITP-STR-07 pre-pour checklist, inspection history
   ncr          NCR register: cause, contractor, rework cost, schedule impact, closure verification
   Live state (interventions, approvals) comes from VQ.cxs; the app records approvals, it never gives them.
   ========================================================= */
(() => {
  const { UI, C, I, esc } = VQ;
  const D = VQ.cx, U = VQ.cxu, S = () => VQ.cxs;

  if (!document.getElementById('css-ql')) {
    const s = document.createElement('style'); s.id = 'css-ql';
    s.textContent = `
.ql-opt { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.ql-opt > div { border: 1px solid var(--line); border-radius: 9px; padding: 10px 12px; }
.ql-opt > div.now { border-color: var(--good); background: var(--good-bg); } .ql-opt > div.miss { border-color: var(--crit); background: var(--crit-bg); }
.ql-opt h4 { margin: 0 0 6px; font-size: 12px; text-transform: uppercase; letter-spacing: .4px; color: var(--text-2); }
.ql-opt .big { font-size: 20px; font-weight: 800; color: var(--ink); } .ql-opt p { margin: 6px 0 0; font-size: 12px; color: var(--text); line-height: 1.4; }
.ql-rule { display: flex; gap: 10px; align-items: flex-start; margin: 12px 0 4px; padding: 9px 11px; border-radius: 8px; background: var(--blue-50); font-size: 12.5px; line-height: 1.45; }
.ql-rule .ic { width: 18px; height: 18px; color: var(--blue); flex: none; margin-top: 1px; }
.ql-frames { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.ql-cap { font-size: 12px; color: var(--text-2); margin-top: 5px; line-height: 1.4; } .ql-cap b { color: var(--ink); }
.ql-chk { display: grid; grid-template-columns: 26px minmax(0, 1fr) auto; gap: 10px; align-items: start; padding: 9px 0; border-bottom: 1px solid var(--line-2); }
.ql-chk:last-child { border-bottom: 0; }
.ql-chk > .ic { width: 22px; height: 22px; padding: 3px; border-radius: 50%; box-sizing: border-box; color: #fff; background: var(--c); }
.ql-chk b { color: var(--ink); font-size: 13px; } .ql-chk .s { font-size: 12px; color: var(--text-2); margin-top: 3px; }
.ql-chk .cx-chips { margin-top: 5px; }
.ql-head { display: flex; align-items: center; gap: 14px; margin-bottom: 8px; } .ql-head .grow { min-width: 0; }
.ql-head .big { font-size: 22px; font-weight: 800; color: var(--ink); }
.ql-close { display: flex; gap: 8px; align-items: center; min-width: 0; } .ql-close img { width: 54px; height: 38px; object-fit: cover; border-radius: 5px; flex: none; background: #cfd8e6; }
.ql-close span { font-size: 12px; line-height: 1.35; }
.ql-gal { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.ql-facts { display: grid; grid-template-columns: 92px minmax(0, 1fr); gap: 8px 10px; font-size: 12.5px; margin-top: 12px; align-items: start; }
.ql-facts > b { font-size: 11.5px; color: var(--text-2); font-weight: 600; padding-top: 3px; } .ql-facts > div { min-width: 0; line-height: 1.5; }
.ql-note { font-size: 12px; color: var(--text-2); margin-top: 10px; line-height: 1.45; }
.ql-stat { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.ql-stat .cx-amt { font-size: 22px; }
.cam-box.fx-r span { left: auto; right: -2px; }
.cam-box.fx-in span { top: 8px; bottom: auto; left: 8px; margin: 0; }
`;
    document.head.appendChild(s);
  }

  /* detection labels stay inside the frame (same rule as the safety screen) */
  const fitLabels = html => html.replace(/<div class="cam-box ([^"]*)" style="left:([\d.]+)%;top:([\d.]+)%;width:([\d.]+)%;height:([\d.]+)%">/g,
    (m, cls, x, y, w, h) => {
      [x, y, w, h] = [x, y, w, h].map(Number);
      const add = [];
      if (h > 55) add.push('fx-in'); else if (y < 24) add.push('cx-lbl-below');
      if (x + w > 72 && h <= 55) add.push('fx-r');
      return `<div class="cam-box ${cls.replace('cx-lbl-below', '')} ${add.join(' ')}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%">`;
    });
  const goEv = id => `c-event/${id}`;
  const who = id => (D.stakeholder(id) || {}).name || id;
  const at = (i, st) => S().FLOW.indexOf(i.status) >= S().FLOW.indexOf(st);
  const loc = (bid, level) => `${D.bld(bid).name} · ${D.levelLabel(bid, level)}`;

  /* ---------- quality inspections (hold points and inspections, not safety or plant checks) ---------- */
  const Q_KINDS = ['Hold point', 'Inspection'];
  const qIns = D.inspections.filter(i => Q_KINDS.includes(i.kind));
  const qDone = qIns.filter(i => i.result === 'Pass' || i.result === 'Fail');
  const passRate = Math.round(qDone.filter(i => i.result === 'Pass').length / qDone.length * 100);

  /* ---------- NCR register detail kept by QA/QC. Move to VQ.cx.ncrs (cause, impact, closure) when data.js carries them ---------- */
  const ev9 = D.event('EV-09');
  const NCR_INFO = {
    'NCR-031': { type: 'Concrete surface', cause: ev9.causes[0].text, impact: ev9.impacts[1].text, img: 'cx-honeycomb.jpg',
      pending: 'Engineer review, repair to MS-REP-02, then a closure photo' },
    'NCR-032': { type: 'Fire-stopping', cause: 'Riser penetrations sealed with expanding foam instead of the rated sealant system.',
      impact: 'Holds the L11 riser close-up; no critical-path effect.', img: 'cx-mep.jpg', pending: 'Rated sealant fitted and photographed at each penetration' },
    'NCR-030': { type: 'Waterproofing', cause: 'Membrane lap cut short at a pile-cap edge: 60 mm against 100 mm.', impact: '1 day on the B2 raft at grid P4.',
      closure: { img: 'cx-basement.jpg', text: 'Re-lapped, 48-hour flood test passed', by: 'SH-QA' } },
    'NCR-029': { type: 'Dimensional tolerance', cause: 'Bracket line set out from the wrong datum on L12.', impact: '2 days on the Tower A east facade, since recovered.',
      closure: { img: 'cx-facade.jpg', text: 'Brackets re-set; survey within ±3 mm', by: 'SH-QA' } },
    'NCR-028': { type: 'Reinforcement', cause: 'Cover blocks at 1.5 m centres instead of 1 m.', impact: 'None; corrected before the pour.',
      closure: { img: 'cx-rebar-closeup.jpg', text: 'Blocks added; cover check now part of ITP-STR-07', by: 'SH-QA' } },
    'NCR-027': { type: 'Blockwork', cause: 'Wall ties missing every third course on two panels.', impact: 'None.',
      closure: { img: 'cx-blockwork.jpg', text: 'Two panels rebuilt with ties', by: 'SH-QA' } },
    'NCR-026': { type: 'Dimensional tolerance', cause: 'Column shutter not braced at the top before the pour.', impact: '1 day on Tower C L5 columns.',
      closure: { img: 'cx-column-cage.jpg', text: 'Accepted by the engineer with a 25 mm plaster correction', by: 'SH-EOR' } },
  };
  /* findings that are not NCRs but belong in "by type" */
  const OTHER_FINDINGS = [
    { id: 'DV-01', type: 'Reinforcement', open: true, cost: D.get('COST-RESPACE').amountCr * 100 },
    { id: 'DF-03', type: 'Cracks', open: D.get('DF-03').status !== 'Closed', cost: null },
  ];

  const lakhOf = n => n.costLakh || 0;
  const closedNcrs = D.ncrs.filter(n => n.status === 'Closed'), openNcrs = D.ncrs.filter(n => n.status !== 'Closed');
  const confirmedLakh = Math.round(closedNcrs.reduce((a, n) => a + lakhOf(n), 0) * 10) / 10;
  const estimatedLakh = Math.round((openNcrs.reduce((a, n) => a + lakhOf(n), 0) + D.get('COST-RESPACE').amountCr * 100) * 10) / 10;
  const firstRaised = D.ncrs.map(n => n.raised).sort()[0];

  /* ---------- the ITP-STR-07 pre-pour checklist: every line reads live state ---------- */
  const STATE = { done: ['check', 'var(--good)', 'Cleared'], work: ['clock', 'var(--warn)', 'In progress'], open: ['alert', 'var(--crit)', 'Open'],
    wait: ['box', 'var(--muted)', 'Waiting'], na: ['minus', 'var(--line)', 'Not needed'] };
  const checklist = () => {
    const i10 = S().int('INT-10'), i11 = S().int('INT-11'), i08 = S().int('INT-08'), i06 = S().int('INT-06'), i27 = S().int('INT-27');
    const po = D.pos.find(p => p.id === 'PO-214'), rfi119 = D.rfis.find(r => r.id === 'RFI-119'), rfi116 = D.rfis.find(r => r.id === 'RFI-116');
    const split = S().isActive(i06);
    const top = D.bimObjects.find(b => b.id === 'BIM-B12-SLAB');
    return [
      { t: 'Formwork, props and soffit levels', refs: ['S-B-TYP-020'], st: 'done', s: 'Checked with Apex before the bottom mat went down.' },
      { t: 'Bottom mat and cover blocks', refs: ['S-B-12-041', 'INT-27'], st: 'done', s: `Cover-block spacing checked; the check was added after NCR-028 (${i27.status.toLowerCase()}).` },
      { t: 'Core sleeves and embeds', refs: ['RFI-116'], st: rfi116.status === 'Closed' ? 'done' : 'open', s: `Positions as answered in RFI-116, closed ${D.fmtDate(rfi116.closed)}.` },
      { t: 'Top mat, bay B2–C3: T16 @ 150 c/c (Rev C)', refs: ['S-B-12-042', 'EV-03', 'INT-10'],
        st: at(i10, 'Completed') ? 'done' : at(i10, 'In progress') ? 'work' : 'open',
        s: at(i10, 'Completed') ? 'Re-spaced to Rev C.' : at(i10, 'In progress') ? 'Re-spacing under way.' : 'Camera estimate ≈190 c/c on 4 bars; tape check not yet done.' },
      { t: 'Tape-check record with photo, bay B2–C3', refs: ['INT-10'], st: i10.closureEvidence ? 'done' : at(i10, 'In progress') ? 'work' : 'open',
        s: i10.closureEvidence ? `Photo attached ${i10.closureEvidence.t}.` : 'Needs a photo of the tape across the bars.' },
      { t: 'Superseded Rev B copy removed from the workfront box', refs: ['S-B-12-042'], st: at(i10, 'Completed') ? 'done' : 'open',
        s: D.drawings.find(d => d.id === 'S-B-12-042').superseded },
      { t: split ? 'Top mat, north segment (rows 1–3)' : 'Top mat, remaining bays', refs: ['ACT-B12-SLAB', 'PO-214'], st: split ? (at(i10, 'Completed') ? 'done' : 'work') : 'wait',
        s: split ? 'Two-segment pour: the north segment needs only bay B2–C3 cleared.' : `${top.siteState}. Waits for ${po.alloc[0].t} t of PO-214 steel.` },
      { t: 'Edge protection complete on L12', refs: ['HSE-B12-EP', 'INT-08'], st: at(i08, 'Completed') ? 'done' : at(i08, 'In progress') ? 'work' : 'open',
        s: at(i08, 'Completed') ? 'Guardrail reinstated and tagged.' : 'The 6 m gap at C1–D1 is still open (EV-02).' },
      { t: 'Construction joint along grid line 4', refs: ['RFI-119', 'INT-06'], st: !split ? 'na' : rfi119.status === 'Closed' ? 'done' : 'open',
        s: split ? `RFI-119 is ${rfi119.status.toLowerCase()}; answer due ${D.fmtDate(rfi119.due)}.` : 'Only needed if the slab is poured in two segments (INT-06).' },
      { t: 'Release to pour', refs: ['SH-EOR', 'INT-11'], st: i11.approvedBy ? 'done' : 'open',
        s: i11.approvedBy ? `Release by the ${S().who(i11.approvedBy.role)} recorded ${i11.approvedBy.t}.` : `Given only by the ${who('SH-EOR')}.` },
    ];
  };
  const checkRow = c => {
    const [icon, col, label] = STATE[c.st];
    return `<div class="ql-chk">${`<span class="ic" style="--c:${col}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${VQ.ICONS[icon]}</svg></span>`}
      <div><b>${esc(c.t)}</b><div class="s">${esc(c.s)}</div>${U.chips(c.refs, { short: 1 })}</div>
      ${UI.pill(label, c.st === 'done' ? 'good' : c.st === 'work' ? 'warn' : c.st === 'open' ? 'high' : 'gray')}</div>`;
  };
  /* hold-point status: ITP-STR-07 follows the checklist and the recorded release */
  const holdStatus = ins => {
    if (ins.id !== 'ITP-STR-07') return ins.result === 'Pass' ? ['Released', 'good'] : ins.result === 'Pending' ? ['Pending', 'warn'] : [ins.result, 'high'];
    const list = checklist(), open = list.filter(c => c.st !== 'done' && c.st !== 'na').length;
    return S().int('INT-11').approvedBy ? ['Release recorded', 'good'] : [`Pending · ${open} open`, 'warn'];
  };

  /* ---------- overview ---------- */
  function overview() {
    const k = S().kpis(), ev3 = D.event('EV-03'), i10 = S().int('INT-10');
    const kpis = UI.kpis([
      { icon: 'checkc', bg: 'bg-good', value: passRate, unit: '%', label: 'Inspections passed first time',
        delta: { text: `${qDone.filter(i => i.result === 'Pass').length} of ${qDone.length} since ${D.fmtDate(qDone.map(i => i.done).sort()[0])}` }, go: 'c-quality/inspections' },
      { icon: 'shieldcheck', bg: 'bg-warn', value: k.quality.holdPointsPending, label: 'Hold points pending', delta: { text: 'ITP-STR-07 is the L12 pour' }, go: 'c-quality/inspections' },
      { icon: 'octagon', bg: 'bg-crit', value: k.quality.openNcrs, label: 'Open NCRs', delta: { text: `${D.project.quality.closed30} closed in 30 days` }, go: 'c-quality/ncr' },
      { icon: 'rupee', bg: 'bg-navy', value: U.lakh(confirmedLakh), label: `Rework cost confirmed since ${D.fmtDate(firstRaised)}`,
        delta: { text: `plus ${U.lakh(estimatedLakh)} estimated on open items` }, go: 'c-quality/ncr' },
      { icon: 'ruler', bg: 'bg-info', value: k.quality.open, label: 'Open quality events', delta: { text: D.events.filter(e => e.domain === 'Quality' && S().isOpen(e.id)).map(e => e.id).join(' · ') } },
    ], 'g5 compact');

    const respace = D.get('COST-RESPACE'), strengthen = D.get('COST-STRENGTHEN');
    const missDays = (ev3.impacts[1].title.match(/~(\d+) days/) || [])[1];
    const deviation = UI.card(`Rebar spacing before the L12 pour · ${ev3.id}`,
      /* shorter box labels than the event record so the two labels in the close-up do not cross */
      `<div class="ql-frames">${fitLabels(U.frame(ev3.evidence[0].file, [['wide', '≈190 c/c · 4 bars', 'warn'], ['ok', '150 c/c', 'info']],
          { label: ev3.source.id, time: ev3.evidence[0].t, liveText: 'REC', status: 'ok', topRight: `${ev3.conf}% confidence`, foot: ev3.where, go: goEv(ev3.id) }))}
        ${fitLabels(U.evidence(ev3, 1, { go: goEv(ev3.id), foot: 'North workfront' }))}</div>
      <div class="ql-cap"><b>${esc(ev3.evidence[0].caption)}</b> ${esc(ev3.caveat)}</div>
      <div class="ql-facts"><b>Drawing</b><div>${U.chip('S-B-12-042')} ${esc(D.drawings.find(d => d.id === 'S-B-12-042').spec)}; ${esc(ev3.causes[0].text)}</div>
        <b>Hold point</b><div>${U.chip('ITP-STR-07', { short: 1 })} pre-pour inspection, ${D.fmtDT(D.inspections.find(i => i.id === 'ITP-STR-07').scheduled, 'w')}</div>
        <b>Responsible</b>${U.chips(ev3.responsible)}
        <b>Schedule</b><div>${esc(ev3.impacts[0].text)}</div></div>`,
      { icon: 'ruler', right: U.sevPill(ev3.sev) });
    const decide = UI.card('Catch it now or after the pour', `<div class="ql-opt">
        <div class="now"><h4>Before the pour</h4><div class="big">${U.money(respace.amountCr, respace.basis)}</div>
          <p>0 days on the critical path. ${esc(ev3.impacts[0].text.split('. ')[0])}.</p></div>
        <div class="miss"><h4>If it is missed</h4><div class="big">${U.money(strengthen.amountCr, strengthen.basis)}</div>
          <p>About ${missDays} days. ${esc(ev3.impacts[1].text)}</p></div></div>
      <div class="ql-rule">${I('info')}<div>Camera checks support inspection; they do not replace it. Approval to pour is given only by the
        ${esc(who('SH-EOR'))}. VizionIQ records that approval.</div></div>
      ${['INT-10', 'INT-11'].map(id => U.intRow(id)).join('')}`,
      { icon: 'shieldcheck', right: U.statusPill(S().eventStatus(ev3.id)) });

    /* latest visual flags beyond EV-03 */
    const ev9 = D.event('EV-09'), df3 = D.get('DF-03');
    const tiles = `<div class="ql-frames"><div>${fitLabels(U.evidence(ev9, 0, { go: goEv(ev9.id), foot: ev9.where }))}
        <div class="ql-cap"><b>${ev9.id} · ${esc(ev9.short)}</b> · ${D.fmtDT(ev9.detectedAt)} · ${U.statusPill(S().eventStatus(ev9.id))}<br>${esc(ev9.summary.split('. ')[0])}.</div></div>
      <div>${fitLabels(U.frame(df3.img, [['crack', 'Crack', 'info']], { label: 'Record photo', live: false, foot: 'Tower A · L5', time: '03 Nov', do: `ent|${df3.id}` }))}
        <div class="ql-cap"><b>${df3.id} · Shrinkage crack</b> · ${UI.pill('Closed', 'good', 'check')}<br>${esc(df3.note)}</div></div></div>`;
    const latest = UI.card('Latest visual observations', tiles, { icon: 'eye' });

    /* defects and NCRs by type */
    const items = [...D.ncrs.map(n => ({ type: NCR_INFO[n.id].type, open: n.status !== 'Closed', cost: lakhOf(n), conf: n.status === 'Closed' })),
      ...OTHER_FINDINGS.map(f => ({ type: f.type, open: f.open, cost: f.cost || 0, conf: false }))];
    const types = [...new Set(items.map(x => x.type))].map(t => {
      const l = items.filter(x => x.type === t);
      return { t, open: l.filter(x => x.open).length, closed: l.filter(x => !x.open).length,
        conf: l.filter(x => x.conf).reduce((a, x) => a + x.cost, 0), est: l.filter(x => !x.conf).reduce((a, x) => a + x.cost, 0) };
    }).sort((a, b) => b.open + b.closed - a.open - a.closed || b.open - a.open);
    const byType = UI.table([
      { k: 't', label: 'Type', fmt: v => `<b class="ink">${esc(v)}</b>` },
      { k: 'open', label: 'Open', r: 1, fmt: v => v ? `<b style="color:var(--crit-ink)">${v}</b>` : '0' },
      { k: 'closed', label: 'Closed', r: 1 },
      { k: 'conf', label: 'Rework cost', r: 1, fmt: (v, r) => [v ? U.money(v / 100, 'Confirmed') : '', r.est ? U.money(r.est / 100, 'Estimated') : ''].filter(Boolean).join('<br>') || '–' },
    ], types);

    /* 8 weeks: camera quality flags and NCRs raised */
    const flags = D.obsByWeek(o => o.cat === 'quality');
    const raised = D.obsWeeks.map(w => D.ncrs.filter(n => n.raised >= w && n.raised < D.addDays(w, 7)).length);
    const trend = C.bars({ labels: D.obsWeeks.map(w => D.fmtDate(w)), h: 200, yMax: Math.max(4, ...flags, ...raised), series: [{ name: 'Camera quality flags', data: flags }, { name: 'NCRs raised', data: raised }] });
    const acts = S().ints(i => i.kind === 'Quality' && !['Rejected'].includes(i.status)).sort((a, b) => a.due < b.due ? -1 : 1);

    return kpis + `<div class="grid g-5-3">${deviation}${decide}</div>`
      + `<div class="grid g-5-3">${latest}${UI.card('Defects and NCRs by type', byType + `<div class="ql-note">NCRs since ${D.fmtDate(firstRaised)} plus open deviations and defects. Confirmed is certified rework; Estimated is the forecast for open items.</div>`, { icon: 'octagon' })}</div>`
      + `<div class="grid g2">${UI.card('Camera quality flags and NCRs raised per week', trend, { icon: 'bars' })}
        ${UI.card('Quality actions', acts.map(i => U.intRow(i, { actions: false })).join(''), { icon: 'flag', right: `<span>${acts.length}</span>` })}</div>`;
  }

  /* ---------- inspections ---------- */
  function inspections() {
    const list = checklist(), cleared = list.filter(c => c.st === 'done').length, needed = list.filter(c => c.st !== 'na').length;
    const ins = D.inspections.find(i => i.id === 'ITP-STR-07'), hs = holdStatus(ins);
    const head = `<div class="ql-head"><div class="big">${cleared} of ${needed}</div><div class="grow">${C.meter(cleared / needed * 100, cleared === needed ? '' : 'warn')}
      <div class="small t2" style="margin-top:4px">items cleared · joint inspection ${D.fmtDT(ins.scheduled, 'w')} · ${esc(ins.note)}</div></div>${UI.pill(hs[0], hs[1])}</div>`;
    const chk = UI.card(`${ins.id} · L12 pre-pour checklist`, head + list.map(checkRow).join('')
      + `<div class="mt">${['INT-10', 'INT-11'].map(id => U.intRow(id)).join('')}</div>`,
      { icon: 'clipboard', right: `<a data-go="${goEv('EV-03')}">EV-03</a>` });

    const holds = D.inspections.filter(i => i.holdPoint).sort((a, b) => (a.scheduled || a.done) < (b.scheduled || b.done) ? 1 : -1);
    const holdRows = holds.map(h => {
      const st = holdStatus(h);
      return `<div class="cx-row"><div class="li-ic tone-${st[1] === 'good' ? 'good' : 'warn'}">${I('shieldcheck')}</div>
        <div class="li-body"><div class="li-title" data-do="ent|${h.id}">${esc(h.title)}</div>
        <div class="li-sub">${h.id} · ${h.done ? 'released ' + D.fmtDT(h.done) : 'scheduled ' + D.fmtDT(h.scheduled)}</div>
        <div class="li-sub">Inspected by ${esc(S().who(h.by))} · approver: <b data-tip="${esc(who(h.approver))}">${esc(S().who(h.approver))}</b></div></div>
        <div class="li-meta">${UI.pill(st[0], st[1])}</div></div>`;
    }).join('');

    const hist = D.inspections.filter(i => i.done).sort((a, b) => a.done < b.done ? 1 : -1);
    const histTable = UI.table([
      { k: 'done', label: 'Done', fmt: v => D.fmtDT(v) },
      { k: 'title', label: 'Inspection', fmt: (v, r) => `<b class="ink">${esc(v)}</b><div class="small t2">${r.id} · ${esc(r.kind)}</div>` },
      { k: 'by', label: 'By', fmt: v => esc(S().who(v)) },
      { k: 'spec', label: 'Against', fmt: (v, r) => esc([r.drawing, v].filter(Boolean).join(' · ') || '–') },
      { k: 'result', label: 'Result', fmt: (v, r) => UI.pill(v, v === 'Pass' ? 'good' : 'high') + (r.ncr ? ` <a data-go="ent:${r.ncr}">${r.ncr}</a>` : '') },
    ], hist.map(h => ({ ...h, go: `ent:${h.id}` })));
    const upcoming = D.inspections.filter(i => !i.done).sort((a, b) => a.scheduled < b.scheduled ? -1 : 1);
    const upTable = UI.table([
      { k: 'scheduled', label: 'Due', fmt: v => `<span style="white-space:nowrap">${D.fmtDT(v)}</span>` },
      { k: 'title', label: 'Inspection', fmt: (v, r) => `<b class="ink">${esc(v)}</b><div class="small t2">${r.id}</div>` },
      { k: 'result', label: 'Status', fmt: (v, r) => UI.pill(r.id === 'ITP-STR-07' ? holdStatus(r)[0] : v, v === 'On hold' ? 'high' : 'warn') },
    ], upcoming.map(h => ({ ...h, go: `ent:${h.id}` })));

    return `<div class="grid g-5-3">${chk}<div>${UI.card('Hold points', holdRows, { icon: 'shieldcheck' })}
        ${UI.card('Coming up', upTable, { icon: 'cal' })}</div></div>`
      + UI.card('Inspection history', histTable, { icon: 'clock', right: `<span>Pass rate on quality inspections ${passRate}%</span>` });
  }

  /* ---------- NCRs and rework ---------- */
  function ncr() {
    const i10 = S().int('INT-10'), strengthen = D.get('COST-STRENGTHEN');
    const avoided = at(i10, 'Completed');
    const costCard = UI.card('Rework cost', `<div class="ql-stat"><div>${U.money(confirmedLakh / 100, 'Confirmed')}<div class="small t2">${closedNcrs.length} closed NCRs, certified</div></div>
        <div>${U.money(estimatedLakh / 100, 'Estimated')}<div class="small t2">${openNcrs.length} open NCRs and the B2–C3 re-spacing</div></div></div>
      <div class="ql-note">${avoided ? `Bay B2–C3 is re-spaced before the pour, so the ${U.amount(strengthen.amountCr)} post-pour strengthening is avoided.`
        : `If bay B2–C3 is poured as it is, post-pour investigation and strengthening is estimated at ${U.amount(strengthen.amountCr)}.`}</div>`, { icon: 'rupee' });

    const cons = [...new Set(D.ncrs.map(n => n.contractor))].map(id => ({ id, l: D.ncrs.filter(n => n.contractor === id) }))
      .map(r => ({ ...r, v: r.l.reduce((a, n) => a + lakhOf(n), 0) })).sort((a, b) => b.v - a.v);
    const conCard = UI.card('Rework cost by contractor', C.hbars({ unit: 'lakh', items: cons.map(r => ({ label: D.org(r.id).short, value: r.v,
      text: U.lakh(r.v), go: `ent:${r.id}`, note: `${r.l.length} NCR${r.l.length > 1 ? 's' : ''} · ${r.l.filter(n => n.status !== 'Closed').length} open` })) }), { icon: 'factory' });

    const months = [['2026-10', 'Oct'], ['2026-11', 'Nov'], ['2026-12', 'Dec']];
    const monthly = C.bars({ labels: months.map(m => m[1] + ' 2026'), h: 160, valueLabels: 1, yMax: 6, series: [
      { name: 'Raised', data: months.map(m => D.ncrs.filter(n => n.raised.startsWith(m[0])).length) },
      { name: 'Closed', data: months.map(m => D.ncrs.filter(n => n.closed && n.closed.startsWith(m[0])).length) }] });

    const rows = D.ncrs.slice().sort((a, b) => (a.status === 'Closed') - (b.status === 'Closed') || (a.raised < b.raised ? 1 : -1)).map(n => ({ ...n, go: `ent:${n.id}` }));
    const table = UI.table([
      { k: 'id', label: 'NCR', fmt: (v, r) => `<b class="ink">${v}</b> · ${esc(r.title)}<div class="small t2">${esc(loc(r.bid, r.level))} · raised ${D.fmtDate(r.raised)}</div>` },
      { k: 'contractor', label: 'Contractor', fmt: v => esc(D.org(v).short) },
      { k: 'cause', label: 'Cause', fmt: (_, r) => `<span class="small">${esc(NCR_INFO[r.id].cause)}</span>` },
      { k: 'costLakh', label: 'Rework cost', fmt: (v, r) => U.money(v / 100, r.status === 'Closed' ? 'Confirmed' : 'Estimated') },
      { k: 'impact', label: 'Schedule impact', fmt: (_, r) => `<span class="small">${esc(NCR_INFO[r.id].impact)}</span>` },
      { k: 'status', label: 'Status', fmt: v => UI.pill(v, v === 'Closed' ? 'good' : 'high') },
      { k: 'closed', label: 'Closure verification', fmt: (v, r) => {
        const c = NCR_INFO[r.id].closure;
        if (!c) return `<span class="small t2">Pending: ${esc(NCR_INFO[r.id].pending)}</span>`;
        return `<div class="ql-close">${U.thumb(c.img, r.title)}<span>${esc(c.text)}<br><span class="t2">${esc(S().who(c.by))} · ${D.fmtDate(v)}</span></span></div>`;
      } },
    ], rows);

    const gal = closedNcrs.filter(n => NCR_INFO[n.id].closure).slice(0, 4).map(n => {
      const c = NCR_INFO[n.id].closure;
      return `<div>${UI.cam({ img: c.img, label: n.id, live: false, foot: loc(n.bid, n.level), time: D.fmtDate(n.closed) })}
        <div class="ql-cap"><b>${esc(n.title)}</b><br>${esc(c.text)}</div></div>`;
    }).join('');

    return `<div class="grid g3">${costCard}${conCard}${UI.card('NCRs raised and closed', monthly, { icon: 'bars' })}</div>`
      + UI.card('NCR register', table, { icon: 'octagon', right: `<span>${openNcrs.length} open · ${closedNcrs.length} closed</span>` })
      + UI.card('Closure verification photos', `<div class="ql-gal">${gal}</div>`, { icon: 'checkc' });
  }

  VQ.screen('c-quality', {
    ws: 'construction', title: 'Quality', sub: 'Skyline Business Park · inspections, hold points, NCRs and rework',
    tabs: [['overview', 'Overview'], ['inspections', 'Inspections &amp; hold points'], ['ncr', 'NCRs &amp; rework']],
    views: { overview: { render: overview }, inspections: { render: inspections }, ncr: { render: ncr } },
  });
})();

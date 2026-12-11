/* =========================================================
   VizionIQ for Construction · Schedule & Commercial (c-commercial)
   schedule  where the completion slip comes from, the critical path to handover, the project programme, milestones
   evm       earned value (PV / EV / AC, EAC), SPI and CPI, variance by building and package, cost of delay and rework,
             contractor performance. Certified cost is labelled Confirmed; exposure and EAC are labelled Estimated.
   recovery  options A / B / C side by side, the interventions behind them with live status, and "Adopt option C",
             which moves the interventions to In progress so the forecast changes on every screen.
   Every number comes from VQ.cx (data) or VQ.cxs (live forecast); nothing is retyped here.
   ========================================================= */
(() => {
  const D = VQ.cx, S = VQ.cxs, U = VQ.cxu, UI = VQ.UI, I = VQ.I, esc = VQ.esc;
  const fd = (iso, s) => D.fmtDate(iso, s);
  const sd = n => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)} d`;
  const r1 = v => Math.round(v * 10) / 10;
  const r2 = v => Math.round(v * 100) / 100;
  /* signed crore with a real minus sign: −₹26.5 cr */
  const scr = (v, dp) => `${v < 0 ? '−' : ''}${U.cr(Math.abs(v), dp ?? 1)}`;

  if (!document.getElementById('css-cm')) {
    const s = document.createElement('style'); s.id = 'css-cm';
    s.textContent = `
.cm-head { display: flex; align-items: baseline; gap: 14px; flex-wrap: wrap; margin-bottom: 4px; }
.cm-head .big { font-size: 26px; font-weight: 800; color: var(--ink); line-height: 1.1; }
.cm-head .late { color: var(--crit-ink); font-weight: 700; font-size: 13px; }
.cm-head .muted { font-size: 12.5px; }
.cm-sub { font-size: 12.5px; color: var(--text-2); margin-bottom: 8px; display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.cm-fc { display: inline-flex; align-items: center; gap: 8px; padding: 6px 12px; border-radius: 9px; background: var(--card); border: 1px solid var(--line); font-size: 12.5px; }
.cm-fc b { color: var(--ink); } .cm-fc .ic { width: 16px; height: 16px; color: var(--blue); } .cm-fc .late { color: var(--crit-ink); font-weight: 700; }
/* critical path stepper */
.cm-cp { position: relative; padding-left: 18px; }
.cm-cp::before { content: ""; position: absolute; left: 5px; top: 8px; bottom: 8px; width: 2px; background: var(--crit); opacity: .35; }
.cm-cp .st { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: 10px; align-items: center; padding: 6px 0; border-bottom: 1px solid var(--line-2); cursor: pointer; }
.cm-cp .st:last-child { border-bottom: 0; } .cm-cp .st:hover .nm { color: var(--blue); }
.cm-cp .st::before { content: ""; position: absolute; left: -17px; top: calc(50% - 5px); width: 10px; height: 10px; border-radius: 50%; background: #fff; border: 2.5px solid var(--crit); box-sizing: border-box; }
.cm-cp .st.done::before { background: var(--good); border-color: var(--good); } .cm-cp .st.now::before { background: var(--crit); }
.cm-cp .nm { font-size: 12.5px; font-weight: 600; color: var(--ink); min-width: 0; } .cm-cp .nm small { display: block; font-weight: 500; color: var(--text-2); font-size: 11.5px; }
.cm-cp .dt { font-size: 12px; color: var(--text-2); white-space: nowrap; text-align: right; } .cm-cp .dt b { color: var(--ink); }
.cm-var { font-size: 12px; font-weight: 700; white-space: nowrap; min-width: 44px; text-align: right; }
.cm-var.bad { color: var(--crit-ink); } .cm-var.warn { color: var(--warn-ink); } .cm-var.ok { color: var(--good-ink); }
/* diverging schedule-variance bars */
.cm-div { display: grid; grid-template-columns: minmax(0, 1fr) 84px 44px; gap: 10px; align-items: center; padding: 7px 0; border-bottom: 1px solid var(--line-2); font-size: 12.5px; }
.cm-div:last-child { border-bottom: 0; } .cm-div .nm { font-weight: 600; color: var(--ink); } .cm-div .nm small { display: block; color: var(--text-2); font-weight: 500; font-size: 11.5px; }
.cm-div .trk { position: relative; height: 14px; grid-column: 1 / -1; order: 9; } .cm-div .trk::before { content: ""; position: absolute; left: 50%; top: -3px; bottom: -3px; width: 1px; background: var(--axis); }
.cm-div .trk i { position: absolute; top: 0; height: 14px; border-radius: 3px; }
.cm-div .v { text-align: right; font-weight: 700; color: var(--ink); white-space: nowrap; } .cm-div .s { text-align: right; color: var(--text-2); }
.cm-div.hd { font-size: 11px; color: var(--text-2); text-transform: uppercase; letter-spacing: .4px; font-weight: 700; padding-top: 0; }
.cm-div.hd .trk { display: none; }
/* cost lines */
.cm-cost { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px; align-items: center; padding: 8px 0; border-bottom: 1px solid var(--line-2); }
.cm-cost:last-child { border-bottom: 0; } .cm-cost b { font-size: 12.5px; color: var(--ink); font-weight: 600; } .cm-cost span.s { display: block; font-size: 11.5px; color: var(--text-2); }
.cm-cost.avoid b { color: var(--good-ink); }
.cm-sec { font-size: 11px; font-weight: 700; letter-spacing: .5px; text-transform: uppercase; color: var(--text-2); margin: 12px 0 2px; }
.cm-sec:first-child { margin-top: 0; }
/* recovery options */
.cm-opt { display: flex; flex-direction: column; gap: 10px; }
.cm-opt.rec { border: 2px solid var(--good); }
.cm-opt.live { box-shadow: 0 0 0 3px var(--blue-100); }
.cm-opt .oh { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.cm-opt .oh .k { width: 30px; height: 30px; border-radius: 8px; display: grid; place-items: center; font-weight: 800; color: #fff; background: var(--navy-700, #0d3170); flex: none; }
.cm-opt.rec .oh .k { background: var(--good); }
.cm-opt .oh h3 { margin: 0; font-size: 15px; color: var(--ink); flex: 1; min-width: 0; }
.cm-opt p { margin: 0; font-size: 12.5px; color: var(--text); line-height: 1.45; min-height: 36px; }
.cm-stats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.cm-stats > div { border: 1px solid var(--line); border-radius: 8px; padding: 7px 9px; min-width: 0; }
.cm-stats .l { font-size: 11px; color: var(--text-2); } .cm-stats .v { font-size: 15px; font-weight: 800; color: var(--ink); line-height: 1.25; white-space: nowrap; }
.cm-stats .v.bad { color: var(--crit-ink); } .cm-stats .v.ok { color: var(--good-ink); }
.cm-stats .cx-amt { font-size: 14px; }
.cm-ints { display: flex; flex-direction: column; gap: 4px; }
.cm-ints a { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; align-items: center; font-size: 12px; color: var(--ink); padding: 3px 0; cursor: pointer; }
.cm-ints a span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .cm-ints a:hover span { color: var(--blue); }
.cm-ints .pill { font-size: 10.5px; }
.cm-opt .foot { margin-top: auto; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12px; color: var(--text-2); }
.cm-opt .foot .btn[disabled] { opacity: .6; cursor: default; }
.cm-note { display: flex; gap: 10px; align-items: flex-start; font-size: 12.5px; color: var(--text); line-height: 1.45; }
.cm-note .ic { width: 18px; height: 18px; color: var(--warn-ink); flex: none; margin-top: 1px; }
.cm-grp { font-size: 11px; font-weight: 700; letter-spacing: .5px; text-transform: uppercase; color: var(--text-2); margin: 10px 0 0; }
.cm-grp:first-child { margin-top: 0; }
`;
    document.head.appendChild(s);
  }

  /* ---------- shared numbers ---------- */
  const actName = id => (D.activities.find(a => a.id === id) || {}).name || id;
  const varCls = v => v > 5 ? 'bad' : v > 0 ? 'warn' : 'ok';
  const optionName = id => id === 'A' ? 'if nothing changes' : id === 'custom' ? 'with the interventions now in progress' : `with option ${id}`;

  /* forecast chip shown at the top right of every tab */
  const headRight = () => {
    const f = S.forecast();
    return `<span class="cm-fc" data-tip="Live forecast from the status of the recovery interventions">${I('cal')}Forecast completion <b>${fd(f.completion, 'y')}</b>` +
      `<span class="late">${sd(D.days(f.baseline, f.completion))}</span><span class="muted">${optionName(f.option)}</span></span>`;
  };

  /* critical-path chain (Tower B L12 → handover) with the L14–L18 slabs folded into one step */
  const chain = () => {
    const ids = ['ACT-B12-SLAB', 'ACT-B13-COL', 'ACT-B13-SLAB', 'ACT-B18-SLAB', 'ACT-B-ROOF', 'ACT-B-FCD', 'ACT-B-FIN', 'ACT-TC', 'ACT-HO'];
    return ids.map(id => {
      const a = D.activities.find(x => x.id === id), fc = S.actFc(id);
      const name = id === 'ACT-B18-SLAB' ? 'Tower B L14–L18 slabs' : id === 'ACT-B-ROOF' ? 'Tower B roof and topping out' : a.name;
      return { id, name, a, blFinish: a.blFinish, fcFinish: fc.fcFinish, fcStart: fc.fcStart, v: D.days(a.blFinish, fc.fcFinish) };
    });
  };

  /* =========================================================
     schedule
     ========================================================= */
  function schedule() {
    const f = S.forecast(), l = S.l12();
    const ps = D.project.priorSlip;

    /* where the slip comes from (days) */
    const wf = VQ.Viz.waterfall({
      h: 290, unit: 'days', fmt: v => `${v} d`,
      items: [
        ...ps.map((p, k) => ({ label: ['Monsoon|Aug–Sep', 'Facade unit|lead time'][k] || p.title, value: p.days, note: `${p.title}: ${p.text}`, color: 'var(--serious)' })),
        { label: 'Tower B|L12 slab', value: D.l12.slipDays, note: 'If nothing changes: rebar, TC-02, crew, rain', do: 'event|EV-01' },
        { label: 'Recovery|in progress', value: -f.recovered, note: `${f.recovered} of ${D.l12.recoverCap} recoverable days are counted (interventions In progress or later)` },
      ],
      total: { label: 'Forecast|slip', value: f.totalSlipDays },
      upLabel: 'Adds days', downLabel: 'Recovered', totalLegend: 'Forecast slip vs baseline',
    });
    const headline = `<div class="cm-head"><span class="big">${fd(f.completion, 'wy')}</span><span class="late">${sd(f.totalSlipDays)} vs baseline ${fd(f.baseline, 'y')}</span></div>
      <div class="cm-sub"><span>Forecast ${optionName(f.option)}.</span><span>L12 exposure ${U.money(f.exposureCr, 'Estimated')}</span>
      <span class="muted">${f.slipDays} critical-path days × ${U.lakh(D.project.delayLakhPerDay, 0)} a day</span></div>`;

    /* critical path list */
    const cp = chain();
    const cpHtml = `<div class="cm-cp">${cp.map(c => `<div class="st ${c.a.status === 'Complete' ? 'done' : c.id === 'ACT-B12-SLAB' ? 'now' : ''}" data-do="ent|${c.id === 'ACT-B18-SLAB' ? 'ACT-B14-SLAB' : c.id}"
        data-tip="${esc(`Baseline finish ${fd(c.blFinish, 'y')} · forecast ${fd(c.fcFinish, 'y')}`)}">
        <div class="nm">${esc(c.name)}<small>${c.id === 'ACT-B12-SLAB' ? `${c.a.pct}% complete · ${l.northPour ? `north segment ${fd(l.northPour, 'w')}, ` : ''}full pour ${fd(l.pourDate, 'w')}` : `Baseline finish ${fd(c.blFinish)}`}</small></div>
        <div class="dt"><b>${fd(c.fcFinish, c.fcFinish.slice(0, 4) === '2026' ? '' : 'y')}</b></div><div class="cm-var ${varCls(c.v)}">${sd(c.v)}</div></div>`).join('')}</div>`;

    /* programme gantt */
    /* long-running packages that started before the window are drawn from the window's left edge */
    const FROM = '2026-11-16', clampD = d => d && d < FROM ? FROM : d;
    const row = (id, group, o) => {
      const a = D.activities.find(x => x.id === id), fc = S.actFc(id);
      return { id, name: a.name, group, blStart: clampD(a.blStart), blFinish: a.blFinish, fcStart: clampD(fc.fcStart), fcFinish: fc.fcFinish, pct: a.pct,
        critical: a.critical, status: a.status === 'Complete' ? 'done' : a.status, note: a.note, do: `ent|${id}`, ...o };
    };
    const rows = [
      row('ACT-B11-SLAB', 'Tower B frame'), row('ACT-B12-SLAB', 'Tower B frame'), row('ACT-B13-COL', 'Tower B frame'), row('ACT-B13-SLAB', 'Tower B frame'),
      ...[14, 15, 16, 17, 18].map(n => row(`ACT-B${n}-SLAB`, 'Tower B frame', { name: `Tower B L${n} slab` })),
      row('ACT-B-ROOF', 'Tower B frame', { name: 'Tower B roof and topping out' }),
      row('ACT-B-FCD', 'Envelope and fit-out'), row('ACT-B-FIN', 'Envelope and fit-out', { name: 'Tower B MEP final fix and finishes' }),
      row('ACT-A-FCD', 'Envelope and fit-out'), row('ACT-A-FIN', 'Envelope and fit-out'), row('ACT-C-FRAME', 'Envelope and fit-out'),
      row('ACT-TC', 'Completion'), row('ACT-HO', 'Completion', { name: 'Snagging, OC and handover' }),
    ];
    const inRows = new Set(rows.map(r => r.id));
    const links = rows.flatMap(r => (D.activities.find(a => a.id === r.id).preds || []).filter(p => inRows.has(p)).map(p => [p, r.id]));
    const msStatus = m => { if (m.status === 'Achieved') return 'done'; const v = D.days(m.bl, S.msFc(m.id)); return v > 5 ? 'risk' : v > 0 ? 'watch' : ''; };
    const gantt = VQ.Viz.gantt({
      rows, links, today: D.now.date, range: { from: FROM, to: '2027-08-08' }, labelW: 230, labelTitle: 'Activity · live forecast',
      milestones: D.milestones.filter(m => m.status !== 'Achieved').map(m => ({ name: m.name, date: S.msFc(m.id), baseline: m.bl, status: msStatus(m), do: `ent|${m.id}` })),
    });

    /* milestone table */
    const msRows = D.milestones.map(m => {
      const fc = m.status === 'Achieved' ? m.actual : S.msFc(m.id), v = D.days(m.bl, fc);
      const st = m.status === 'Achieved' ? 'Achieved' : v > 5 ? 'At risk' : v > 0 ? 'Watch' : 'On track';
      return { m, fc, v, st };
    });
    const msTable = UI.table([
      { k: 'name', label: 'Milestone', fmt: (v, r) => `<a data-do="ent|${r.m.id}">${esc(r.m.name)}</a>${r.m.critical ? ' ' + UI.pill('Critical path', 'crit') : ''}` },
      { k: 'bl', label: 'Baseline', fmt: (v, r) => fd(r.m.bl, 'y') },
      { k: 'fc', label: 'Forecast', fmt: (v, r) => `<b>${fd(r.fc, 'y')}</b>${r.m.status === 'Achieved' ? ' <span class="muted">actual</span>' : ''}` },
      { k: 'v', label: 'Variance', r: 1, fmt: (v, r) => `<span class="cm-var ${varCls(r.v)}">${sd(r.v)}</span>` },
      { k: 'st', label: 'Status', fmt: (v, r) => UI.pill(r.st, r.st === 'Achieved' || r.st === 'On track' ? 'good' : r.st === 'Watch' ? 'medium' : 'high') },
    ], msRows);

    /* late work off the critical path */
    const late = D.activities.filter(a => !a.critical && a.status !== 'Complete' && a.fcFinish && D.days(a.blFinish, a.fcFinish) > 0)
      .map(a => ({ a, v: D.days(a.blFinish, a.fcFinish) })).sort((p, q) => q.v - p.v).slice(0, 7);
    const lateHtml = late.map(({ a, v }) => `<div class="cm-cost"><div><b><a data-do="ent|${a.id}">${esc(a.name)}</a></b>
      <span class="s">${esc(a.status)} · ${a.pct}% · forecast finish ${fd(a.fcFinish, 'y')}${a.note ? ' · ' + esc(a.note) : ''}</span></div><span class="cm-var ${varCls(v)}">${sd(v)}</span></div>`).join('');

    return `<div class="grid g-5-3">
        ${UI.card('Completion forecast · where the slip comes from', headline + wf, { icon: 'cal', right: `<a data-go="c-commercial/recovery">Recovery options</a>` })}
        ${UI.card('Critical path · Tower B L12 to handover', cpHtml, { icon: 'route', right: `<a data-go="c-progress/sequence">Sequence</a>` })}
      </div>
      ${UI.card('Project programme · Tower B frame, envelope and handover', gantt, { icon: 'gantt', right: '<span class="muted">Master programme Rev 7 · P6 sync 11 Dec 06:00</span>' })}
      <div class="grid g-2-1 mt">
        ${UI.card('Milestones · baseline vs live forecast', msTable, { icon: 'diamond' })}
        ${UI.card('Late but off the critical path', lateHtml, { icon: 'clock' })}
      </div>`;
  }

  /* =========================================================
     evm
     ========================================================= */
  /* earned value of a building or package from its planned and actual % */
  const ev = (budget, pct) => r2(budget * pct / 100);

  function evm() {
    const E = D.evmNow, R = D.evm.rows, now = D.evm.nowIdx, f = S.forecast();
    const kpis = UI.kpis([
      { icon: 'trend', bg: E.spi < .95 ? 'bg-crit' : 'bg-warn', value: E.spi.toFixed(2), label: 'SPI · schedule performance', delta: { text: `EV ÷ PV · ${U.cr(Math.abs(E.sv), 1)} behind plan`, good: false } },
      { icon: 'rupee', bg: E.cpi < .95 ? 'bg-crit' : 'bg-warn', value: E.cpi.toFixed(3), label: 'CPI · cost performance', delta: { text: `EV ÷ AC · ${U.cr(Math.abs(E.cv), 1)} over on work done`, good: false } },
      { icon: 'bars', bg: 'bg-info', value: U.cr(E.ev, 1), label: 'Earned value (EV)', delta: { text: `${D.project.actual}% of BAC ${U.cr(E.bac)}` } },
      { icon: 'checkc', bg: 'bg-good', value: U.cr(E.ac, 1), label: 'Actual cost · Confirmed', tip: 'Certified cost to date: interim payment certificates 1–21', delta: { text: 'Certified by Vantage PMC' } },
      { icon: 'gauge', bg: 'bg-serious', value: U.cr(E.eac, 1), label: 'EAC · Estimated', tip: 'BAC ÷ CPI to date', delta: { text: `${U.cr(Math.abs(E.vac), 1)} over BAC if CPI holds`, good: false } },
    ], 'g5');

    const chart = VQ.Viz.evm({
      h: 280, labels: D.evm.labels, today: now, todayLabel: 'Today · 11 Dec', bac: E.bac, eac: E.eac,
      pv: R.map(r => r.pv), ev: R.map(r => r.ev ?? null), ac: R.map(r => r.ac ?? null),
      evf: R.map((r, i) => i === now ? r.ev : r.evF ?? null), acf: R.map((r, i) => i === now ? r.ac : r.acF ?? null),
      readout: { spi: E.spi, cpi: E.cpi, label: 'to 11 Dec' },
    });

    const pos = `<div class="cm-sec">Confirmed</div>
      ${UI.kv([
        ['rupee', 'BAC · approved budget', `<b>${U.cr(E.bac)}</b>`],
        ['checkc', 'AC · certified to date', U.money(E.ac, 'Confirmed')],
        ['file', 'Last certificate · IPC 21 (Nov)', U.money(D.costs.find(c => c.id === 'COST-IPC21').amountCr, 'Confirmed')],
      ])}
      <div class="cm-sec">Measured from progress</div>
      ${UI.kv([
        ['bars', 'PV · planned value', `${U.cr(E.pv, 1)} <span class="muted">(${D.project.planned}%)</span>`],
        ['bars', 'EV · earned value', `${U.cr(E.ev, 1)} <span class="muted">(${D.project.actual}%)</span>`],
        ['trend', 'SV · EV − PV', `<span class="up-bad">${scr(E.sv)}</span>`],
        ['trend', 'CV · EV − AC', `<span class="up-bad">${scr(E.cv)}</span>`],
      ])}
      <div class="cm-sec">Estimated</div>
      ${UI.kv([
        ['gauge', 'EAC · BAC ÷ CPI', U.money(E.eac, 'Estimated')],
        ['gauge', 'ETC · EAC − AC', U.money(E.etc, 'Estimated')],
        ['alert', 'VAC · overrun at completion', U.money(Math.abs(E.vac), 'Estimated')],
      ])}`;

    /* schedule variance by building (EV − PV), diverging around zero */
    const bRows = D.buildings.map(b => ({ b, ev: ev(b.budgetCr, b.actual), pv: ev(b.budgetCr, b.planned) })).map(x => ({ ...x, sv: r1(x.ev - x.pv), spi: x.ev / x.pv }));
    const maxSv = Math.max(...bRows.map(x => Math.abs(x.sv)));
    const divRow = x => {
      const w = Math.abs(x.sv) / maxSv * 50;
      return `<div class="cm-div" data-do="ent|${x.b.id}" style="cursor:pointer" data-tip="${esc(`${x.b.name}: EV ${U.cr(x.ev, 1)} vs PV ${U.cr(x.pv, 1)}`)}">
        <div class="nm">${esc(x.b.name)}<small>${x.b.actual}% vs ${x.b.planned}% planned · ${U.cr(x.b.budgetCr)}</small></div>
        <div class="trk"><i style="${x.sv < 0 ? `right:50%;width:${w}%;background:var(--crit)` : `left:50%;width:${w}%;background:var(--good)`}"></i></div>
        <div class="v">${x.sv > 0 ? '+' : ''}${scr(x.sv)}</div><div class="s">${x.spi.toFixed(2)}</div></div>`;
    };
    const svBuild = `<div class="cm-div hd"><div>Building</div><div class="trk"></div><div class="v">SV</div><div class="s">SPI</div></div>${bRows.map(divRow).join('')}
      <div class="cm-div" style="border-top:1px solid var(--line)"><div class="nm">Project</div><div class="v">${scr(E.sv)}</div><div class="s">${E.spi.toFixed(2)}</div></div>`;

    /* package table, grouped by building */
    const pkRows = [];
    D.buildings.forEach(b => {
      const pk = D.packages.filter(p => p.bid === b.bid);
      pk.forEach(p => pkRows.push({ id: p.id, name: p.kind, b, budget: p.budgetCr, pl: p.plannedPct, ac: p.pct, ev: ev(p.budgetCr, p.pct), pv: ev(p.budgetCr, p.plannedPct) }));
      const t = pk.reduce((s, p) => ({ ev: s.ev + ev(p.budgetCr, p.pct), pv: s.pv + ev(p.budgetCr, p.plannedPct) }), { ev: 0, pv: 0 });
      pkRows.push({ total: true, name: `${b.name} total`, b, budget: b.budgetCr, pl: b.planned, ac: b.actual, ev: r2(t.ev), pv: r2(t.pv) });
    });
    const money1 = v => scr(r1(v));
    const pkTable = UI.table([
      { k: 'name', label: 'Package', fmt: (v, r) => r.total ? `<b>${esc(v)}</b>` : `<a data-do="ent|${r.id}">${esc(r.b.name)} · ${esc(v)}</a>` },
      { k: 'budget', label: 'Budget', r: 1, fmt: v => U.cr(v) },
      { k: 'pl', label: 'Planned', r: 1, fmt: v => `${r1(v)}%` },
      { k: 'ac', label: 'Actual', r: 1, fmt: v => `${r1(v)}%` },
      { k: 'ev', label: 'EV', r: 1, fmt: v => money1(v) },
      { k: 'sv', label: 'SV (EV − PV)', r: 1, fmt: (v, r) => { const sv = r1(r.ev - r.pv); return `<span class="${sv < -0.05 ? 'up-bad' : sv > 0.05 ? 'up-good' : 'muted'}">${sv > 0 ? '+' : ''}${money1(sv)}</span>`; } },
      { k: 'spi', label: 'SPI', r: 1, fmt: (v, r) => r.pv ? (r.ev / r.pv).toFixed(2) : '–' },
    ], pkRows);

    /* cost of delay and rework */
    const cost = id => D.costs.find(c => c.id === id);
    const line = (title, sub, amount, basis, cls) => `<div class="cm-cost ${cls || ''}"><div><b>${title}</b><span class="s">${sub}</span></div>${U.money(amount, basis)}</div>`;
    const prior = cost('COST-PRIOR');
    const delayHtml = `<div class="cm-sec">Prolongation · critical-path delay</div>
      ${line(esc(prior.title), `${D.project.priorSlipDays} days × ${U.lakh(D.project.delayLakhPerDay, 0)} · monsoon and Tower A facade lead time`, prior.amountCr, 'Estimated')}
      ${line('Prolongation exposure, Tower B L12 slip', `<a data-do="event|EV-01">EV-01</a> · ${f.slipDays} days × ${U.lakh(D.project.delayLakhPerDay, 0)} · ${optionName(f.option)}`, f.exposureCr, 'Estimated')}
      ${line('Recovery actions now in progress', f.actionCostCr ? `${S.l12().ints.join(', ')}` : 'None adopted yet · see Recovery scenarios', f.actionCostCr, 'Estimated')}
      <div class="cm-sec">Rework</div>
      ${line(esc(cost('COST-RESPACE').title), '<a data-do="event|EV-03">EV-03</a> · done while waiting for steel, adds 0 days', cost('COST-RESPACE').amountCr, 'Estimated')}
      ${line(esc(cost('COST-HONEY').title), '<a data-do="event|EV-09">EV-09</a> · engineer review, repair, 3-day cure', cost('COST-HONEY').amountCr, 'Estimated')}
      ${line(esc(cost('COST-STRENGTHEN').title), 'Avoided if bay B2–C3 is re-spaced before the pour (hold point ITP-STR-07)', cost('COST-STRENGTHEN').amountCr, 'Estimated', 'avoid')}
      <div class="cm-sec">Equipment</div>
      ${line('TC-02 repair (WO-87)', esc(cost('COST-TC02').note), cost('COST-TC02').amountCr, 'Confirmed')}`;
    const perDay = `<div class="cm-head"><span class="big">${U.lakh(D.project.delayLakhPerDay, 0)}</span><span class="muted">per critical-path day</span></div>` +
      VQ.C.hbars({ unit: 'lakh a day', max: Math.max(...D.project.delaySplit.map(x => x[1])),
        items: D.project.delaySplit.map(([label, v]) => ({ label, value: v, text: U.lakh(v, 0), color: 'var(--serious)' })) });

    /* contractor performance */
    const ncrs = D.ncrs;
    const cRows = D.contractors.filter(c => c.type !== 'Supplier').map(c => {
      const pk = D.packages.filter(p => p.contractors.includes(c.id));
      const evc = pk.reduce((s, p) => s + ev(p.budgetCr, p.pct), 0), pvc = pk.reduce((s, p) => s + ev(p.budgetCr, p.plannedPct), 0);
      const evs = D.events.filter(e => (e.contractors || []).includes(c.id) && S.isOpen(e.id));
      const nc = ncrs.filter(n => n.contractor === c.id);
      return { c, pk, spi: pvc ? evc / pvc : null, evs, nc, open: nc.filter(n => n.status === 'Open').length, rework: nc.reduce((s, n) => s + (n.costLakh || 0), 0) };
    });
    const cTable = UI.table([
      { k: 'c', label: 'Contractor', fmt: (v, r) => `<a data-do="ent|${r.c.id}">${esc(r.c.name)}</a><div class="muted" style="font-size:11.5px">${esc(r.c.role)}</div>` },
      { k: 'pk', label: 'Packages', r: 1, fmt: (v, r) => r.pk.length || '–' },
      { k: 'spi', label: 'SPI', r: 1, fmt: v => v == null ? '<span class="muted">–</span>' : `<b class="${v < .95 ? 'up-bad' : v < 1 ? '' : 'up-good'}">${v.toFixed(2)}</b>` },
      { k: 'evs', label: 'Open events', r: 1, fmt: (v, r) => r.evs.length ? `<span data-tip="${esc(r.evs.map(e => e.id + ' · ' + e.short).join('<br>'))}">${r.evs.length}</span>` : '0' },
      { k: 'nc', label: 'NCRs (open)', r: 1, fmt: (v, r) => `${r.nc.length}${r.open ? ` <span class="up-bad">(${r.open})</span>` : ''}` },
      { k: 'rework', label: 'Rework logged', r: 1, fmt: v => v ? U.amount(v / 100) : '–' },
    ], cRows.sort((a, b) => (a.spi ?? 2) - (b.spi ?? 2)));
    const sup = [...D.suppliers].filter(s => s.otif != null).sort((a, b) => a.otif - b.otif);
    const supHtml = VQ.C.hbars({ unit: '% on time in full', max: 100,
      items: sup.map(s => ({ label: s.short, value: s.otif, text: `${s.otif}%`, color: s.otif < 85 ? 'var(--crit)' : s.otif < 92 ? 'var(--warn)' : 'var(--good)', note: s.role })) });

    return `${kpis}
      <div class="grid g-2-1">
        ${UI.card('Earned value · Mar 2025 to forecast completion', chart, { icon: 'trend', right: '<span class="muted">₹ cr, cumulative</span>' })}
        ${UI.card('Cost position to 11 Dec', pos, { icon: 'rupee' })}
      </div>
      <div class="grid g-1-2">
        ${UI.card('Schedule variance by building', svBuild + `<p class="muted" style="font-size:12px;margin:10px 0 0">SV = earned value − planned value. Tower B carries ${Math.round(bRows.find(x => x.b.bid === 'B').sv / E.sv * 100)}% of the project's schedule variance.</p>`, { icon: 'building' })}
        ${UI.card('Earned value by work package', pkTable, { icon: 'clipboard' })}
      </div>
      <div class="grid g-2-1">
        ${UI.card('Cost of delay and rework exposure', delayHtml, { icon: 'alert' })}
        ${UI.card('What one critical-path day costs', perDay + `<p class="muted" style="font-size:12px;margin:10px 0 0">Prolongation rate used for every exposure figure. Estimated from the site cost report, not certified.</p>`, { icon: 'clock' })}
      </div>
      <div class="grid g-2-1">
        ${UI.card('Contractor performance', cTable, { icon: 'factory', right: '<span class="muted">SPI from the packages each contractor works on</span>' })}
        ${UI.card('Supplier delivery · on time in full', supHtml + `<p class="muted" style="font-size:12px;margin:10px 0 0">SteelCo is the only approved Fe550D source for Tower B (R-02).</p>`, { icon: 'truck' })}
      </div>`;
  }

  /* =========================================================
     recovery
     ========================================================= */
  /* Tower B levels cast after L11 (L12 … L18 and the roof) by each week end, for a given slip */
  const FRAME = ['ACT-B12-SLAB', 'ACT-B13-SLAB', 'ACT-B14-SLAB', 'ACT-B15-SLAB', 'ACT-B16-SLAB', 'ACT-B17-SLAB', 'ACT-B18-SLAB', 'ACT-B-ROOF'];
  const frameCurve = (weeks, slip, l12Date) => {
    const dates = FRAME.map(id => id === 'ACT-B12-SLAB' ? l12Date : D.addDays(D.activities.find(a => a.id === id).blFinish, slip));
    return weeks.map(w => dates.filter(d => d <= w).length);
  };

  function recovery() {
    const f = S.forecast(), A = D.recovery[0];
    const live = f.option;

    const optCard = o => {
      const ints = o.ints.map(id => S.int(id));
      const allActive = ints.length && ints.every(i => S.isActive(i));
      const isLive = live === o.id;
      const net = r2(A.exposureCr - o.exposureCr - o.actionCostCr);
      const stat = (l, v, cls) => `<div><div class="l">${l}</div><div class="v ${cls || ''}">${v}</div></div>`;
      const intList = ints.length ? `<div class="cm-ints">${ints.map(i => `<a data-do="int|${i.id}"><span>${i.id} · ${esc(i.title)}</span>${U.statusPill(i.status)}</a>`).join('')}</div>`
        : `<div class="cm-ints"><span class="muted" style="font-size:12px">No interventions. SteelCo ETA ${fd(D.pos.find(p => p.id === 'PO-214').eta, 'w')} ${D.fmtTime(D.pos.find(p => p.id === 'PO-214').eta)}; TC-02 back after WO-87.</span>
          ${UI.kv([['crane', 'Tower B topped out', fd(D.addDays('2027-01-26', o.slipDays), 'y')], ['building', 'Tower B weathertight', fd(D.addDays('2027-04-15', o.slipDays + D.project.priorSlipDays), 'y')],
            ['rupee', 'Each further day', U.money(D.delayCr, 'Estimated')]])}</div>`;
      let foot;
      if (o.id === 'A') foot = isLive ? `${UI.pill('Live forecast', 'info')}<span>No recovery intervention is in progress yet.</span>` : '<span>Comparison only: what happens if no option is adopted.</span>';
      else if (allActive) foot = `${UI.pill(isLive ? 'Adopted · live forecast' : 'Included in the live plan', 'good', 'check')}<span>All ${ints.length} interventions are In progress or later.</span>`;
      else foot = `<button class="btn ${o.recommended ? 'primary' : ''}" data-do="option|${o.id}">${I('check')}Adopt option ${o.id}</button>
        <span>Moves ${ints.filter(i => !S.isActive(i)).length} intervention${ints.filter(i => !S.isActive(i)).length === 1 ? '' : 's'} to In progress</span>`;
      return `<div class="card cm-opt ${o.recommended ? 'rec' : ''} ${isLive ? 'live' : ''}">
        <div class="oh"><span class="k">${o.id}</span><h3>${esc(o.label)}</h3>${o.recommended ? UI.pill('Recommended', 'good') : ''}</div>
        <p>${esc(o.text)}</p>
        <div class="cm-stats">
          ${stat(o.northPour ? 'L12 pour · north / south' : 'L12 pour', o.northPour ? `${fd(o.northPour)} / ${fd(o.pourDate)}` : fd(o.pourDate, 'w'), o.northPour ? '' : 'bad')}
          ${stat('Critical-path slip', `${sd(o.slipDays)}${o.recoversDays ? ` <span class="muted" style="font-size:12px;font-weight:600">(${o.recoversDays} recovered)</span>` : ''}`, o.slipDays > 5 ? 'bad' : '')}
          ${stat('Completion', fd(o.completion, 'y'), o.id === 'A' ? 'bad' : '')}
          ${stat('Delay exposure', U.money(o.exposureCr, 'Estimated'))}
          ${stat('Action cost', U.money(o.actionCostCr, 'Estimated'))}
          ${stat('Net benefit vs A', o.id === 'A' ? '<span class="muted">–</span>' : U.money(net, 'Estimated'), net > 0 ? 'ok' : '')}
        </div>
        ${intList}
        <div class="foot">${foot}</div>
      </div>`;
    };

    /* if nothing changes vs with the recommended actions: Tower B frame curve */
    const day0 = '2026-12-07'; /* daily points, Mon 07 Dec to 13 Feb, so a 3-day difference is visible */
    const weeks = Array.from({ length: 69 }, (_, i) => D.addDays(day0, i));
    const C = D.recovery.find(o => o.recommended);
    const curve = VQ.Viz.scurve({
      h: 250, labels: weeks.map(w => fd(w)), unit: 'levels', yMax: 8, yTicks: 4,
      planned: frameCurve(weeks, 0, D.l12.baselinePour),
      forecast: frameCurve(weeks, A.slipDays, A.pourDate),
      recovery: frameCurve(weeks, C.slipDays, C.pourDate),
      names: { planned: 'Baseline', forecast: 'If nothing changes (A)', recovery: 'With the recommended actions (C)' },
      asOf: D.days(day0, D.now.date), asOfLabel: 'Today', endLabels: false,
    });
    const topA = D.addDays('2027-01-26', A.slipDays), topC = D.addDays('2027-01-26', C.slipDays);
    const curveNote = `<p class="muted" style="font-size:12px;margin:8px 0 0">Tower B levels cast after L11 (L12 to roof), by day. Topping out: baseline ${fd('2027-01-26')},
      ${fd(topA)} if nothing changes, ${fd(topC)} with option C. Live forecast: ${fd(f.toppingOut)}.</p>`;

    const bars = VQ.C.bars({
      h: 220, stacked: true, unit: '₹ cr', yMax: 4, labels: D.recovery.map(o => `Option ${o.id}`),
      series: [
        { name: 'Delay exposure (Estimated)', data: D.recovery.map(o => o.exposureCr), color: 'var(--serious)' },
        { name: 'Action cost (Estimated)', data: D.recovery.map(o => o.actionCostCr), color: 'var(--s7)' },
      ],
    });
    const best = D.recovery.slice(1).reduce((b, o) => (A.exposureCr - o.exposureCr - o.actionCostCr) > (A.exposureCr - b.exposureCr - b.actionCostCr) ? o : b);
    const barsNote = `<p class="muted" style="font-size:12px;margin:8px 0 0">Option ${best.id} costs ${U.amount(best.actionCostCr)} and cuts the exposure by ${U.amount(r2(A.exposureCr - best.exposureCr))}:
      a net ${U.amount(r2(A.exposureCr - best.exposureCr - best.actionCostCr))} better than doing nothing.</p>`;

    /* interventions with live status and their next legal steps */
    const bIds = D.recovery.find(o => o.id === 'B').ints, cOnly = C.ints.filter(id => !bIds.includes(id));
    const intsHtml = `<div class="cm-grp">In options B and C</div>${bIds.map(id => U.intRow(id)).join('')}
      <div class="cm-grp">Added in option C</div>${cOnly.map(id => U.intRow(id)).join('')}`;

    const caveat = `<div class="cm-note">${I('info')}<div>Days count once an intervention is In progress, capped at ${D.l12.recoverCap}.
      All options assume ${D.l12.cyclePlan}-day slab cycles from L13. The recent cycle is ${D.l12.cycleActual} days; if that continues, topping out moves about
      ${(D.l12.cycleActual - D.l12.cyclePlan) * 6} more days (<a data-do="ent|R-16">R-16</a>), which none of these options addresses.</div></div>`;

    return `<div class="grid g3">${D.recovery.map(optCard).join('')}</div>
      <div class="grid g-2-1">
        ${UI.card('If nothing changes vs with the recommended actions · Tower B frame', curve + curveNote, { icon: 'trend' })}
        ${UI.card('Exposure and action cost by option', bars + barsNote, { icon: 'rupee' })}
      </div>
      <div class="grid g-2-1">
        ${UI.card('Recovery interventions · live status', intsHtml, { icon: 'flag', right: '<a data-go="c-risks/interventions">All interventions</a>' })}
        ${UI.card('What the forecast assumes', caveat + `<div class="mt">${UI.kv([
          ['cal', 'Live L12 pour', `${f.l12.northPour ? `North ${fd(f.l12.northPour, 'w')} · ` : ''}${fd(f.l12.pourDate, 'w')}`],
          ['route', 'Live critical-path slip', `${sd(f.slipDays)} L12 + ${f.priorSlipDays} d earlier`],
          ['flag', 'Live completion', `<b>${fd(f.completion, 'y')}</b>`],
          ['alert', 'Live L12 exposure', U.money(f.exposureCr, 'Estimated')],
        ])}</div>`, { icon: 'info' })}
      </div>`;
  }

  VQ.screen('c-commercial', {
    ws: 'construction', title: 'Schedule & Commercial', sub: 'Skyline Business Park · master programme, earned value and recovery options',
    crumbs: [['Skyline Business Park', 'c-home'], ['Schedule & Commercial']],
    headRight,
    tabs: [['schedule', 'Schedule'], ['evm', 'Earned value'], ['recovery', 'Recovery scenarios']],
    views: {
      schedule: { render: schedule },
      evm: { render: evm },
      recovery: { render: recovery },
    },
  });
})();

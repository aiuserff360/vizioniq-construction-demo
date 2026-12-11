/* =========================================================
   VizionIQ for Construction · Workforce (c-workforce)
   overview      Deployment: planned vs actual by building, contractor and crew, 14-day trend,
                 crew counts on the site plan, the Tower B L12 rebar crew (EV-08).
   productivity  Productivity & constraints: activity rates against plan, idle time by reason,
                 shortages by trade, contractor performance, and the crew constraint in the L12 delay
                 with the crew-transfer intervention (INT-03) that changes the live forecast.
   Aggregate indicators only: crews and headcounts from attendance, never individual workers.
   ========================================================= */
(() => {
  const D = VQ.cx, U = VQ.cxu, UI = VQ.UI, C = VQ.C, I = VQ.I, esc = VQ.esc;
  const S = () => VQ.cxs;

  if (!document.getElementById('css-wfc')) {
    const s = document.createElement('style'); s.id = 'css-wfc';
    s.textContent = `
.wfc-cmp { display: grid; grid-template-columns: minmax(118px, 36%) 1fr 84px; gap: 10px; align-items: center; padding: 6px 0; font-size: 12px; }
.wfc-cmp.click { cursor: pointer; border-radius: 6px; } .wfc-cmp.click:hover { background: var(--blue-50); }
.wfc-cmp .lab { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--text); font-weight: 600; }
.wfc-cmp .lab small { display: block; overflow: hidden; text-overflow: ellipsis; font-weight: 500; color: var(--muted); font-size: 11px; }
.wfc-track { position: relative; height: 12px; background: var(--line-2); border-radius: 6px; }
.wfc-track i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 6px; background: var(--s1); }
.wfc-track i.short { background: var(--warn); }
.wfc-track b { position: absolute; top: -3px; bottom: -3px; width: 2px; background: var(--ink); border-radius: 1px; }
.wfc-cmp .val { text-align: right; font-variant-numeric: tabular-nums; color: var(--ink); font-weight: 700; white-space: nowrap; }
.wfc-cmp .val span { color: var(--muted); font-weight: 500; }
.wfc-key { display: flex; flex-wrap: wrap; gap: 14px; font-size: 11.5px; color: var(--text-2); margin: 2px 0 8px; }
.wfc-key i { display: inline-block; width: 14px; height: 8px; border-radius: 4px; margin-right: 5px; vertical-align: middle; }
.wfc-key i.mk { width: 2px; height: 12px; border-radius: 1px; background: var(--ink); }
.wfc-tbl td .wfc-mini { display: flex; align-items: center; gap: 8px; min-width: 120px; } .wfc-tbl td .wfc-mini .meter { flex: 1; }
.wfc-tbl td small { color: var(--muted); display: block; font-size: 11px; }
.wfc-tbl td .wfc-note { color: var(--good-ink); font-weight: 600; font-size: 11px; display: block; }
.wfc-idle { display: grid; grid-template-columns: 28px 1fr auto; gap: 10px; align-items: center; padding: 8px 0; border-bottom: 1px solid var(--line-2); }
.wfc-idle:last-child { border-bottom: 0; }
.wfc-idle .sw { width: 12px; height: 12px; border-radius: 3px; margin: 0 auto; }
.wfc-idle b { font-size: 13px; color: var(--ink); display: block; } .wfc-idle span { font-size: 12px; color: var(--text-2); }
.wfc-idle em { font-style: normal; font-weight: 800; font-size: 15px; color: var(--ink); text-align: right; white-space: nowrap; }
.wfc-idle em small { font-weight: 500; font-size: 11px; color: var(--muted); display: block; }
.wfc-fc { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin: 10px 0 4px; }
.wfc-fc > div { border: 1px solid var(--line); border-radius: 8px; padding: 9px 11px; }
.wfc-fc .k { font-size: 11px; color: var(--text-2); font-weight: 600; } .wfc-fc .v { font-size: 17px; font-weight: 800; color: var(--ink); margin-top: 2px; }
.wfc-fc .s { font-size: 11px; color: var(--muted); margin-top: 1px; } .wfc-fc .v.good { color: var(--good-ink); }
.wfc-sel { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 6px; font-size: 12px; color: var(--text-2); }
`;
    document.head.appendChild(s);
  }

  const BLD = ['A', 'B', 'C', 'P'];
  const ZONE = { A: 'twA', B: 'twB', C: 'twC', P: 'podium' };
  const bld = bid => D.buildings.find(b => b.bid === bid);
  const bName = bid => bid === 'P' ? 'Podium & infra' : bld(bid).name;
  const pct = (a, p) => p ? Math.round(a / p * 100) : 0;
  const crew = id => D.crews.find(c => c.id === id);
  const RF = crew('CREW-B12-RF'), CRF = crew('CREW-C-RF');
  const shortOrg = id => (D.org(id) || {}).short || id;
  const idx = iso => D.days14.indexOf(iso);
  const RAIN_I = idx('2026-12-08');

  /* filter by building, set from the site plan or the building rows */
  VQ.do.wfcBld = bid => VQ.set('wfcB', bid === 'all' ? null : bid);
  const curB = () => VQ.state.wfcB || null;

  /* actual vs planned bar row: fill = actual, marker = planned */
  const cmpRow = (label, sub, a, p, max, attr) => {
    const short = a < p * 0.95;
    return `<div class="wfc-cmp ${attr ? 'click' : ''}" ${attr || ''} data-tip="<b>${esc(label)}</b><br>${VQ.fmt(a)} on site · ${VQ.fmt(p)} planned (${pct(a, p)}%)">
      <div class="lab">${esc(label)}${sub ? `<small>${esc(sub)}</small>` : ''}</div>
      <div class="wfc-track"><i class="${short ? 'short' : ''}" style="width:${a / max * 100}%"></i><b style="left:calc(${p / max * 100}% - 1px)"></b></div>
      <div class="val">${VQ.fmt(a)} <span>/ ${VQ.fmt(p)}</span></div></div>`;
  };
  const cmpKey = `<div class="wfc-key"><span><i style="background:var(--s1)"></i>On site, at or near plan</span><span><i style="background:var(--warn)"></i>Below 95% of plan</span><span><i class="mk"></i>Planned</span></div>`;

  /* live L12 effect of the crew transfer: INT-03 moves 8 fixers from Tower C L10 to the L12 crew */
  const transferOn = () => S().isActive('INT-03');

  /* =========================================================
     OVERVIEW · Deployment
     ========================================================= */
  function overview() {
    const W = D.workforce, k = S().kpis().workforce, b = curB();
    const crewsBelow = D.crews.filter(c => c.actual < c.planned * 0.95);
    const kpis = UI.kpis([
      { icon: 'users', bg: 'bg-info', value: VQ.fmt(W.actual), unit: `of ${VQ.fmt(W.planned)}`, label: 'On site today, all contractors',
        delta: { text: `${pct(W.actual, W.planned)}% of plan · ${VQ.fmt(W.planned - W.actual)} short`, good: false } },
      { icon: 'building', bg: 'bg-warn', value: VQ.fmt(k.towerB.actual), unit: `of ${VQ.fmt(k.towerB.planned)}`, label: 'Tower B',
        delta: { text: `${pct(k.towerB.actual, k.towerB.planned)}% of plan, lowest of the four`, good: false } },
      { icon: 'hardhat', bg: k.rebarCrew.actual < k.rebarCrew.planned ? 'bg-crit' : 'bg-good', value: k.rebarCrew.actual, unit: `of ${k.rebarCrew.planned}`,
        label: `Rebar fixers, ${RF.id}`, go: 'c-event/EV-08/overview',
        delta: transferOn() ? { text: '8 fixers transferring from Tower C (INT-03)', good: true } : { text: 'third day below plan (EV-08)', good: false } },
      { icon: 'alert', bg: 'bg-serious', value: crewsBelow.length, unit: `of ${D.crews.length}`, label: 'Crews below 95% of plan',
        delta: { text: `${crewsBelow.filter(c => c.bid === 'B').length} of them on Tower B` } },
    ]);

    /* site plan: crew totals per building, click to filter the page */
    const crews = {};
    BLD.forEach(bid => { const w = bld(bid).workforce; crews[ZONE[bid]] = { n: w.actual, plan: w.planned, do: `wfcBld|${bid}` }; });
    const map = VQ.Site.render({ layer: 'workforce', h: 380, crews, focus: null, note: 'Headcount by building from gate attendance, 09:00 · click a building to filter' });

    const maxB = Math.max(...D.buildings.map(x => x.workforce.planned)) * 1.05;
    const byB = BLD.map(bid => { const w = bld(bid).workforce;
      return cmpRow(bName(bid), `${D.crews.filter(c => c.bid === bid).length} crews`, w.actual, w.planned, maxB, `data-do="wfcBld|${b === bid ? 'all' : bid}"`); }).join('');
    const towerBNote = UI.insight('alert', 'warn', `Tower B is ${VQ.fmt(bld('B').workforce.planned - bld('B').workforce.actual)} short`,
      `${RF.id} has ${RF.actual} of ${RF.planned} fixers and the L13 column-cage crew ${crew('CREW-B13-COL').actual} of ${crew('CREW-B13-COL').planned}. ` +
      `Both feed the L12 slab and the L13 columns on the critical path.`, 'c-workforce/productivity');

    /* contractors with crews on site */
    const cons = D.contractors.filter(c => c.headcount && c.headcount.planned > 0).sort((a, c) => c.headcount.planned - a.headcount.planned);
    const maxC = Math.max(...cons.map(c => c.headcount.planned)) * 1.05;
    const byC = cons.map(c => cmpRow(c.short, c.role, c.headcount.actual, c.headcount.planned, maxC, `data-do="ent|${c.id}"`)).join('');

    /* 14-day trend for the project or the selected building */
    const ws = D.workforceSeries, ser = b ? ws.byBuilding[b] : { planned: ws.planned, actual: ws.actual };
    const yMax = Math.ceil(Math.max(...ser.planned) * 1.12 / 50) * 50;
    const trend = C.line({ labels: ws.labels, h: 250, unit: 'people', yMax,
      series: [{ name: 'Planned', data: ser.planned, dash: true }, { name: 'On site', data: ser.actual, area: true }],
      band: { from: RAIN_I - 0.5, to: RAIN_I + 0.5, label: 'Rain 31 mm' } });
    const seg = UI.seg('wfcB', [['', 'Project'], ...BLD.map(x => [x, x === 'P' ? 'Podium' : 'Tower ' + x])], b || '');
    const last = ser.actual.length - 1;
    const trendNote = `<div class="card-note mt">Sundays (29 Nov, 06 Dec) are planned at about 55%. On ${D.fmtDate('2026-12-08', 'w')} rain kept ` +
      `${VQ.fmt(ser.planned[RAIN_I] - ser.actual[RAIN_I])} of ${VQ.fmt(ser.planned[RAIN_I])} away. Today: ${VQ.fmt(ser.actual[last])} of ${VQ.fmt(ser.planned[last])} ` +
      `(${pct(ser.actual[last], ser.planned[last])}%).</div>`;

    /* crew availability (aggregate counts per crew) */
    const list = D.crews.filter(c => !b || c.bid === b).slice().sort((x, y) => (x.actual / x.planned) - (y.actual / y.planned));
    const note = c => c.id === RF.id && transferOn() ? '<span class="wfc-note">+8 fixers from CREW-C-RF from 12 Dec 07:00 (INT-03)</span>'
      : c.id === CRF.id && transferOn() ? '<span class="wfc-note">8 fixers lent to Tower B L12 for 6 days (INT-03)</span>' : c.note ? `<small>${esc(c.note)}</small>` : '';
    const rows = list.map(c => { const p = pct(c.actual, c.planned), tone = p < 80 ? 'crit' : p < 95 ? 'warn' : '';
      return `<tr class="click" data-do="ent|${c.id}"><td><b class="ink">${c.id}</b><small>${esc(c.name)}</small>${note(c)}</td><td>${esc(shortOrg(c.contractor))}</td>
        <td>${esc(c.trade)}</td><td class="r">${c.actual} / ${c.planned}</td><td><div class="wfc-mini">${C.meter(p, tone)}<span class="num">${p}%</span></div></td></tr>`; }).join('');
    const table = `<div class="tbl-wrap" style="max-height:420px;overflow-y:auto"><table class="tbl wfc-tbl"><thead><tr><th>Crew</th><th>Contractor</th><th>Trade</th>
      <th class="r">On site / plan</th><th>Availability</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    const filt = `<div class="wfc-sel"><span>${b ? `${list.length} crews on ${esc(bName(b))}` : `All ${list.length} crews, lowest availability first`}</span>
      ${b ? `<button class="btn sm ghost" data-do="wfcBld|all">Show all buildings</button>` : ''}</div>`;

    /* EV-08: the L12 rebar crew, 14 days */
    const rc = ws.rebarCrewB12;
    const rcChart = C.line({ labels: ws.labels, h: 170, unit: 'fixers', yMax: 40, xTicks: 5,
      series: [{ name: 'Planned', data: rc.planned, dash: true }, { name: 'Badged in', data: rc.actual, area: true }],
      band: { from: rc.actual.length - 3, to: rc.actual.length - 1, label: `${RF.actual} of ${RF.planned}` } });
    const ev8 = UI.card(`Rebar crew ${RF.id}`, U.eventRow('EV-08') + rcChart +
      `<div class="card-note mt">Badged in at Gate 1 (biometric attendance). ${RF.planned - RF.actual} fixers short on 09, 10 and 11 Dec: ` +
      `5 left after the November wage cycle, 3 on leave until 14 Dec.</div>` + U.intRow('INT-03'), { icon: 'hardhat', right: `<a data-do="event|EV-08">Investigation</a>` });

    return kpis +
      `<div class="grid g-2-1">${UI.card('Where the workforce is', map, { icon: 'map', right: b ? `<a data-do="wfcBld|all">Clear filter: ${esc(bName(b))}</a>` : '' })}
        ${UI.card('Planned vs on site by building', cmpKey + byB + towerBNote, { icon: 'building' })}</div>` +
      `<div class="grid g-2-1">${UI.card(`14-day attendance · ${b ? esc(bName(b)) : 'project'}`, `<div class="row between mb">${seg}</div>` + trend + trendNote, { icon: 'trend' })}
        ${UI.card('By contractor', cmpKey + byC, { icon: 'factory' })}</div>` +
      `<div class="grid g-2-1">${UI.card('Crew availability', filt + table, { icon: 'users' })}${ev8}</div>`;
  }

  /* =========================================================
     PRODUCTIVITY · rates, idle time, shortages, contractors, L12 constraint
     Activity rates come from the daily quantity reports (quantity placed ÷ crew-days attended).
     Planned rates are the look-ahead labour norms; the L12 top mat at ~70% of plan is from EV-08.
     ========================================================= */
  const RATES = [
    /* [activity, crew, what, unit, plan rate, actual rate, constraint {kind, id, text}] */
    { act: 'ACT-B12-SLAB', crew: 'CREW-B12-RF', what: 'L12 top mat rebar fixing', unit: 't / fixer-day', plan: 0.18, actual: 0.126,
      why: { id: 'EV-04', text: 'T16 bars short; crew below strength' } },
    { act: 'ACT-B13-COL', crew: 'CREW-B13-COL', what: 'L13 column cages (Yard 1 prefab)', unit: 't / fixer-day', plan: 0.16, actual: 0.12,
      why: { id: 'EV-05', text: 'Cages wait for a crane lift' } },
    { act: 'ACT-B12-SLAB', crew: 'CREW-B12-FW', what: 'L12 formwork shifting to L13', unit: 'm² / carpenter-day', plan: 9.0, actual: 6.1,
      why: { id: 'EV-05', text: 'South-bay panels need TC-02' } },
    { act: 'ACT-B-BLK', crew: 'CREW-B-BLK', what: 'Tower B blockwork L1–L11', unit: 'm² / mason-day', plan: 7.5, actual: 6.6,
      why: { id: 'EV-14', text: 'PH-B on reduced loads' } },
    { act: 'ACT-C10-SLAB', crew: 'CREW-C-RF', what: 'Tower C L10 bottom mat fixing', unit: 't / fixer-day', plan: 0.18, actual: 0.18, why: null },
    { act: 'ACT-C10-SLAB', crew: 'CREW-C-FW', what: 'Tower C L10 formwork', unit: 'm² / carpenter-day', plan: 9.0, actual: 9.3, why: null },
    { act: 'ACT-A-FCD', crew: 'CREW-A-FCD', what: 'Tower A facade units installed', unit: 'units / crew-day', plan: 8, actual: 6.5,
      why: { id: 'MAT-FCD', text: 'Batch 7 arrived two days late' } },
    { act: 'ACT-A14-FIN', crew: 'CREW-A-FIN', what: 'Tower A L14 flooring', unit: 'm² / crew-day', plan: 42, actual: 39, why: { id: 'EV-12', text: 'Stair core blocked by debris' } },
  ];

  /* idle crew-hours a day on the Tower B frame crews (rebar, column cage, formwork), from the lift log,
     stores issue log and hold-point register. Index = D.days14 (28 Nov – 11 Dec). TC-02 stopped 09 Dec 14:10. */
  const IDLE = [
    { key: 'crane', name: 'Waiting for crane', color: 'var(--s1)', go: 'event|EV-05', ref: 'EV-05',
      data: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 38, 96, 104], text: 'Lifts down to 14 a day through TC-01 reach only' },
    { key: 'material', name: 'Waiting for material', color: 'var(--s2)', go: 'event|EV-04', ref: 'EV-04',
      data: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12, 26, 44, 52], text: 'T16 bars for the top mat; PO-214 balance due 07 Dec' },
    { key: 'inspection', name: 'Waiting for inspection', color: 'var(--s3)', go: 'ent|ITP-STR-07', ref: 'ITP-STR-07',
      data: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 10], text: 'Bay B2–C3 re-spacing before hold point ITP-STR-07' },
    { key: 'rain', name: 'Rain', color: 'var(--s4)', go: 'event|EV-01|cause', ref: 'EV-01',
      data: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 124, 46, 0, 0], text: '31 mm on 8 Dec, 7 mm on 9 Dec on the open deck' },
  ];

  /* rate as a % of plan for Tower B frame crews and the Tower C rebar crew, last 14 days */
  const IDX = {
    B: [96, 92, 98, 97, 99, 95, 97, 96, 90, 94, 41, 58, 61, 70],
    C: [98, 95, 100, 99, 101, 97, 99, 98, 94, 100, 62, 92, 99, 100],
  };

  /* contractor productivity index (activity rates weighted by crew-days; contractors without measured rates are reported at their QS figure) */
  const CON_IDX = { 'SC-IRON': 79, 'SC-APEX': 86, 'SC-GLZ': 81, 'SC-STN': 93, 'CO-MER': 92, 'SC-KIN': 95, 'SC-SAFE': 100, 'SC-CRW': 64 };
  const CON_NOTE = { 'SC-CRW': 'TC-02 down since 09 Dec', 'SC-IRON': 'L12 crew 22 of 30', 'SC-APEX': 'Formwork shifting blocked', 'SC-GLZ': 'Batch 7 late' };

  function productivity() {
    /* activity rates */
    const rateRows = RATES.map(r => {
      const p = Math.round(r.actual / r.plan * 100), tone = p < 80 ? 'crit' : p < 95 ? 'warn' : '';
      const c = crew(r.crew);
      return `<tr class="click" data-do="ent|${r.crew}"><td><b class="ink">${esc(r.what)}</b><small>${r.crew} · ${esc(shortOrg(c.contractor))} · ${c.actual} of ${c.planned} on site</small></td>
        <td class="r">${r.plan} <small>${esc(r.unit)}</small></td><td class="r"><b class="ink">${r.actual}</b></td>
        <td><div class="wfc-mini">${C.meter(Math.min(p, 100), tone)}<span class="num">${p}%</span></div></td>
        <td>${r.why ? `${U.chip(r.why.id, { short: true })}<small>${esc(r.why.text)}</small>` : '<span class="t2">No constraint</span>'}</td></tr>`;
    }).join('');
    const rates = UI.card('Activity productivity, planned vs actual (rate per crew-day, last 3 working days)',
      `<div class="tbl-wrap"><table class="tbl wfc-tbl"><thead><tr><th>Activity</th><th class="r">Plan</th><th class="r">Actual</th><th>% of plan</th><th>Main constraint</th></tr></thead>
      <tbody>${rateRows}</tbody></table></div>`, { icon: 'gauge' });

    /* idle time */
    const idleChart = C.bars({ labels: D.workforceSeries.labels, stacked: true, h: 210, unit: 'crew-h',
      series: IDLE.map(s => ({ name: s.name, data: s.data, color: s.color })) });
    const last3 = s => s.data.slice(-3).reduce((a, v) => a + v, 0);
    const idleRows = IDLE.map(s => `<div class="wfc-idle"><i class="sw" style="background:${s.color}"></i>
      <div><b>${esc(s.name)}</b><span>${esc(s.text)} · ${U.chip(s.ref, { short: true })}</span></div>
      <em>${VQ.fmt(last3(s))}<small>crew-h, 3 days</small></em></div>`).join('');
    const today = IDLE.reduce((a, s) => a + s.data[s.data.length - 1], 0), frame = ['CREW-B12-RF', 'CREW-B12-FW', 'CREW-B13-COL'].reduce((a, id) => a + crew(id).actual, 0);
    const idle = `<div class="grid g-2-1">${UI.card('Idle time on the Tower B frame crews, by reason', idleChart +
      `<div class="card-note mt">Rebar, column-cage and formwork crews (${frame} people today). Today ${VQ.fmt(today)} crew-hours idle, ` +
      `${Math.round(today / (frame * 8) * 100)}% of the shift. Waiting for the crane started when TC-02 stopped at 14:10 on 09 Dec.</div>`, { icon: 'clock' })}
      ${UI.card('Where the hours went', idleRows, { icon: 'pulse' })}</div>`;

    /* productivity trend */
    const trend = C.line({ labels: D.workforceSeries.labels, h: 260, unit: '% of plan', yMin: 0, yMax: 120,
      series: [{ name: 'Tower B frame crews', data: IDX.B }, { name: 'Tower C rebar crew', data: IDX.C }],
      limit: { v: 100, label: 'Plan rate' }, band: { from: RAIN_I - 0.5, to: RAIN_I + 0.5, label: 'Rain' } });
    const trendCard = UI.card('Productivity trend, rate as % of plan', trend +
      `<div class="card-note mt">Tower C recovered the day after the rain. Tower B did not: the crane and the steel both ran out in the same week.</div>`, { icon: 'trend' });

    /* shortages by trade */
    const trades = {};
    D.crews.forEach(c => { const t = trades[c.trade] || (trades[c.trade] = { gap: 0, planned: 0, crews: [] }); t.gap += c.planned - c.actual; t.planned += c.planned; if (c.actual < c.planned) t.crews.push(c.id); });
    const tItems = Object.entries(trades).filter(([, t]) => t.gap > 0).sort((a, b) => b[1].gap - a[1].gap)
      .map(([k, t]) => ({ label: k, value: t.gap, text: `${t.gap} short`, color: k === 'Rebar' ? 'var(--crit)' : 'var(--warn)',
        note: `${t.crews.length} crews below plan · ${pct(t.planned - t.gap, t.planned)}% of ${t.planned} planned` }));
    const shortCard = UI.card('Shortages by trade (people below plan today)', C.hbars({ items: tItems, unit: 'people' }) +
      `<div class="card-note mt">Rebar is the only shortage on the critical path: ${RF.planned - RF.actual} on ${RF.id} and ` +
      `${crew('CREW-B13-COL').planned - crew('CREW-B13-COL').actual} on the L13 column-cage crew.</div>`, { icon: 'users' });

    /* contractor performance */
    const cons = D.contractors.filter(c => c.headcount && c.headcount.planned > 0).sort((a, c) => (CON_IDX[a.id] || 100) - (CON_IDX[c.id] || 100));
    const conRows = cons.map(c => {
      const att = pct(c.headcount.actual, c.headcount.planned), pi = CON_IDX[c.id] ?? 100;
      const evs = D.events.filter(e => (e.contractors || []).includes(c.id) && S().isOpen(e.id)).length;
      return `<tr class="click" data-do="ent|${c.id}"><td><b class="ink">${esc(c.short)}</b><small>${esc(c.role)}</small></td>
        <td class="r">${VQ.fmt(c.headcount.actual)} / ${VQ.fmt(c.headcount.planned)}</td>
        <td><div class="wfc-mini">${C.meter(att, att < 90 ? 'warn' : '')}<span class="num">${att}%</span></div></td>
        <td><div class="wfc-mini">${C.meter(pi, pi < 80 ? 'crit' : pi < 95 ? 'warn' : '')}<span class="num">${pi}</span></div></td>
        <td class="r">${evs || '<span class="t2">0</span>'}</td><td class="t2">${esc(CON_NOTE[c.id] || '')}</td></tr>`;
    }).join('');
    const conCard = UI.card('Contractor performance this week', `<div class="tbl-wrap"><table class="tbl wfc-tbl"><thead><tr><th>Contractor</th><th class="r">On site / plan</th>
      <th>Attendance</th><th>Productivity index</th><th class="r">Open events</th><th>Note</th></tr></thead><tbody>${conRows}</tbody></table></div>
      <div class="card-note mt">Productivity index: measured output ÷ planned output at today's headcount, 100 = on plan. Craneworks is measured on lifts delivered.</div>`, { icon: 'factory' });

    /* workforce constraint in the L12 delay, with the transfer intervention and its live effect */
    const ev1 = D.event('EV-01'), f = S().forecast(), A = D.recovery.find(r => r.id === 'A');
    const factors = UI.factors(ev1.causes.map(c => ({ title: c.title, text: c.text, pct: c.weight })));
    const fixers = S().outcome('OUT-07').value;
    const better = f.slipDays < A.slipDays;
    const fc = `<div class="wfc-fc">
      <div><div class="k">Fixers on ${RF.id}</div><div class="v ${fixers >= RF.planned ? 'good' : ''}">${fixers} of ${RF.planned}</div><div class="s">${transferOn() ? 'with the Tower C transfer' : 'today, no transfer'}</div></div>
      <div><div class="k">L12 slip on the critical path</div><div class="v ${better ? 'good' : ''}">${f.slipDays} days</div><div class="s">pour ${D.fmtDate(f.l12.pourDate, 'w')}${better ? ` · ${A.slipDays} days if nothing changes` : ' · no recovery action under way'}</div></div>
      <div><div class="k">Forecast completion</div><div class="v ${better ? 'good' : ''}">${D.fmtDate(f.completion, 'y')}</div><div class="s">${U.money(f.exposureCr, 'Estimated')}</div><div class="s">${better ? `was ${D.fmtDate(A.completion, 'y')}, ${U.amount(A.exposureCr)}` : 'delay exposure if nothing changes'}</div></div></div>`;
    const l12 = UI.card('Workforce constraints in the Tower B L12 delay', `<div class="grid g2" style="margin:0">
        <div><div class="card-note mb">Contributing factors to the L12 slip, weights out of 100. The crew shortage is the third largest.</div>${factors}</div>
        <div>${fc}${U.intRow('INT-03')}${U.intRow('INT-16')}
          <div class="card-note mt">Moving 8 fixers recovers 1 critical-path day once it is in progress; Tower C L10 has about 8 days of float and loses 1.
          <a data-go="c-commercial/recovery">Compare recovery options</a></div></div></div>`, { icon: 'link', right: `<a data-do="event|EV-01|cause">L12 root cause</a>` });

    return l12 + `<div class="grid g-2-1">${rates}${shortCard}</div>` + idle + `<div class="grid g-2-1">${conCard}${trendCard}</div>`;
  }

  VQ.screen('c-workforce', {
    ws: 'construction', title: 'Workforce',
    sub: () => `Skyline Business Park · ${VQ.fmt(D.workforce.actual)} on site of ${VQ.fmt(D.workforce.planned)} planned · gate attendance ${D.now.day}, 09:00`,
    tabs: [['overview', 'Deployment'], ['productivity', 'Productivity & constraints']],
    views: {
      overview: { render: overview },
      productivity: { render: productivity },
    },
  });
})();

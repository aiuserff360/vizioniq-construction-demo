/* =========================================================
   VizionIQ for Construction · Materials (c-materials)
   inventory   stock against the next 14 days by work package, days of cover, consumption, wastage
   deliveries  planned vs actual deliveries, PO-214 (scenario 4), dependent work, options and the live forecast
   logistics   site plan logistics layer, today's gate log, what is stored where, storage observations
   Stock, POs and deliveries come from VQ.cx; the forecast is live from VQ.cxs.
   ========================================================= */
(() => {
  const D = VQ.cx, U = VQ.cxu, UI = VQ.UI, C = VQ.C, V = VQ.Viz, I = VQ.I, esc = VQ.esc;
  const S = () => VQ.cxs;

  if (!document.getElementById('css-mat')) {
    const s = document.createElement('style'); s.id = 'css-mat';
    s.textContent = `
.mat-grp { display: flex; align-items: center; gap: 8px; padding: 12px 0 4px; font-size: 11px; font-weight: 700; letter-spacing: .4px; text-transform: uppercase; color: var(--text-2); }
.mat-grp:first-child { padding-top: 0; } .mat-grp .ic { width: 14px; height: 14px; color: var(--blue); } .mat-grp em { font-style: normal; font-weight: 500; text-transform: none; letter-spacing: 0; color: var(--muted); }
.mat-row { display: grid; grid-template-columns: minmax(0, 1fr) 128px 150px 66px 74px; gap: 10px; align-items: center; padding: 6px 0; border-bottom: 1px solid var(--line-2); font-size: 12.5px; }
.mat-row.head { font-size: 11px; color: var(--muted); font-weight: 600; border-bottom: 1px solid var(--line); padding-top: 0; }
.mat-row .q { text-align: right; font-variant-numeric: tabular-nums; color: var(--ink); white-space: nowrap; } .mat-row .q small { color: var(--muted); font-size: 11px; }
.mat-row .cov { text-align: right; font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
.mat-row .cov.crit { color: var(--crit-ink); } .mat-row .cov.warn { color: var(--warn-ink); } .mat-row .cov.good { color: var(--good-ink); } .mat-row .cov.muted { color: var(--muted); font-weight: 500; }
.mat-row > :last-child { text-align: right; }
.mat-load { display: flex; height: 26px; border-radius: 6px; overflow: hidden; gap: 2px; margin: 10px 0 4px; }
.mat-load div { display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; color: #fff; white-space: nowrap; min-width: 0; overflow: hidden; }
.mat-load .ok { background: var(--good); } .mat-load .out { background: repeating-linear-gradient(135deg, var(--crit-bg) 0 6px, #fff 6px 12px); color: var(--crit-ink); border: 1.5px dashed var(--crit); border-radius: 0 6px 6px 0; }
.mat-fct { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.mat-fct th, .mat-fct td { padding: 7px 8px; border-bottom: 1px solid var(--line-2); text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
.mat-fct th:first-child { text-align: left; font-weight: 600; color: var(--text-2); } .mat-fct thead th { font-size: 11px; color: var(--text-2); font-weight: 700; white-space: normal; vertical-align: bottom; }
.mat-fct td { color: var(--ink); font-weight: 700; } .mat-fct .live { background: var(--blue-50); } .mat-fct thead th.live { color: var(--blue); border-radius: 6px 6px 0 0; }
.mat-fct .cx-amt { margin-left: 4px; }
.mat-fc { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.mat-fc > div { border: 1px solid var(--line); border-radius: 9px; padding: 10px 12px; min-width: 0; }
.mat-fc > div.live { border-color: var(--blue); background: var(--blue-50); } .mat-fc > div.rec { border-style: dashed; }
.mat-fc h5 { margin: 0 0 6px; font-size: 11px; letter-spacing: .4px; text-transform: uppercase; color: var(--text-2); }
.mat-fc .kv { grid-template-columns: auto 1fr; } .mat-fc .kv .v { text-align: right; font-weight: 700; color: var(--ink); }
.mat-opt { border: 1px solid var(--line); border-radius: 9px; padding: 10px 12px 2px; margin-top: 10px; }
.mat-opt > b { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--ink); } .mat-opt > b .ic { width: 15px; height: 15px; color: var(--blue); }
.mat-opt > p { margin: 3px 0 0; font-size: 12px; color: var(--text-2); }
.mat-yard { padding: 8px 0; border-bottom: 1px solid var(--line-2); } .mat-yard:last-child { border-bottom: 0; }
.mat-yard > b { display: flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--ink); margin-bottom: 5px; } .mat-yard > b .ic { width: 14px; height: 14px; color: var(--blue); }
.mat-yard .cx-chips .cx-chip { font-weight: 500; }
.mat-waste { display: grid; grid-template-columns: minmax(0, 1fr) 140px 92px; gap: 10px; align-items: center; padding: 7px 0; border-bottom: 1px solid var(--line-2); font-size: 12.5px; }
.mat-waste:last-child { border-bottom: 0; } .mat-waste .li-sub { margin-top: 1px; }
.mat-waste .w { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; } .mat-waste .w b { color: var(--ink); } .mat-waste .w b.over { color: var(--crit-ink); }
.mat-wbar { position: relative; height: 8px; background: var(--line-2); border-radius: 4px; }
.mat-wbar i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 4px; background: var(--good); } .mat-wbar i.over { background: var(--crit); }
.mat-wbar em { position: absolute; top: -3px; bottom: -3px; width: 2px; background: var(--ink); }
.mat-split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px; align-items: start; }
.mat-sub { font-size: 11px; font-weight: 700; letter-spacing: .4px; text-transform: uppercase; color: var(--text-2); margin: 14px 0 4px; }
`;
    document.head.appendChild(s);
  }

  /* ---------- shared lookups ---------- */
  const mat = id => D.materials.find(m => m.id === id);
  const po = id => D.pos.find(p => p.id === id);
  const P214 = po('PO-214');
  const org = id => D.org(id) || {};
  const short = id => org(id).short || D.orgName(id);
  const optA = D.recovery.find(r => r.id === 'A'), optC = D.recovery.find(r => r.id === 'C');
  /* short display names for charts and chips */
  const SHORT = { 'MAT-REBAR': 'Rebar', 'MAT-RMC-M40': 'RMC M40', 'MAT-CEMENT': 'Cement', 'MAT-AAC': 'AAC blocks', 'MAT-FCD': 'Facade units',
    'MAT-FORM': 'Aluminium formwork', 'MAT-GUARD': 'Guardrail panels', 'MAT-INSUL': 'Pipe insulation', 'MAT-DUCT': 'GI ductwork', 'MAT-CABLE': 'LV cable drums', 'MAT-HSD': 'Diesel' };
  const sname = id => SHORT[id] || D.name(id);
  const n1 = v => Math.round(v * 10) / 10;
  const date = iso => D.fmtDate(iso, 'w');

  /* work packages the stock is grouped by (material ids from VQ.cx.materials) */
  const PKG = [
    { label: 'Rebar', icon: 'rebar', mats: ['MAT-REBAR'], use: 'Tower B L12–L13 and Tower C L10 frames' },
    { label: 'Ready-mix concrete', icon: 'slab', mats: ['MAT-RMC-M40'], use: 'called off per pour' },
    { label: 'Formwork and edge protection', icon: 'scaffold', mats: ['MAT-FORM', 'MAT-GUARD'], use: 'reusable sets', reusable: true },
    { label: 'Blockwork', icon: 'building', mats: ['MAT-AAC', 'MAT-CEMENT'], use: 'Tower B L1–L11 infill' },
    { label: 'Glazing', icon: 'layers', mats: ['MAT-FCD'], use: 'Tower A unitised facade' },
    { label: 'MEP', icon: 'zap', mats: ['MAT-DUCT', 'MAT-CABLE', 'MAT-INSUL'], use: 'Towers A–C and B1 plant room' },
    { label: 'Plant fuel', icon: 'drop', mats: ['MAT-HSD'], use: 'DG sets, cranes and plant' },
  ];
  const REUSABLE = ['MAT-FORM', 'MAT-GUARD'];
  /* days of cover = stock on site ÷ average daily requirement over the next 14 days */
  const cover = m => m.onSite == null || REUSABLE.includes(m.id) ? null : n1(m.onSite / (m.need14 / 14));
  const coverTone = d => d == null ? 'muted' : d < 3 ? 'crit' : d < 10 ? 'warn' : 'good';
  const MAT_TONE = { Critical: 'crit', Watch: 'warn', OK: 'good', Booked: 'info' };
  const DLV_TONE = { 'On time': 'good', Late: 'warn', Overdue: 'crit', Due: 'info', Option: 'violet', 'Re-planned': 'gray' };

  /* ---------- consumption: daily issues from store over the 14-day window ----------
     Basis: planned use = 14-day requirement ÷ 14 (Sundays ~30%), actual issues vary around it (seeded), rebar issues fall to what
     the yard can supply from 08 Dec. Closing stock is walked back from today's count with the receipts in VQ.cx.deliveries,
     so the last point always equals the stock on site. */
  const TREND = { 'MAT-REBAR': 11, 'MAT-CEMENT': 23, 'MAT-AAC': 31, 'MAT-FCD': 47 };
  const consumption = id => {
    const m = mat(id), rnd = VQ.rng(TREND[id]), days = D.days14, per = m.need14 / 14;
    const sunday = d => new Date(d + 'T00:00:00Z').getUTCDay() === 0;
    const planned = days.map(d => n1(sunday(d) ? per * 0.3 : per));
    const issued = days.map((d, i) => {
      let f = sunday(d) ? 0.3 : d === '2026-12-08' ? 0.5 : 0.82 + rnd() * 0.2;
      if (id === 'MAT-REBAR' && i >= 10 && !sunday(d)) f = 0.55 + rnd() * 0.1; /* stock-limited once PO-214 load 3 missed */
      return id === 'MAT-REBAR' ? n1(per * f) : Math.round(per * f);
    });
    const received = days.map(d => D.deliveries.filter(x => x.material === id && x.actual && x.actual.slice(0, 10) === d).reduce((s, x) => s + x.qty, 0));
    const stock = Array(days.length);
    stock[days.length - 1] = m.onSite;
    for (let i = days.length - 1; i > 0; i--) stock[i - 1] = n1(stock[i] + issued[i] - received[i]);
    return { planned, issued, received, stock, unit: m.unit };
  };

  /* ---------- wastage, month to date ----------
     Basis: store reconciliation (issued quantity against the quantity placed per BOQ measurement), 01–11 Dec.
     Allowances are the contract wastage allowances in the BOQ. */
  const WASTE = [
    { id: 'MAT-REBAR', pct: 2.6, allow: 3.0, note: 'Cut-and-bend offcuts in Yard 1; short lengths now used for chairs and links.' },
    { id: 'MAT-RMC-M40', pct: 1.9, allow: 2.0, note: 'Returned concrete from the Tower C L9 pour, 3.5 m³.' },
    { id: 'MAT-CEMENT', pct: 2.9, allow: 2.0, note: 'Includes about 120 bags at risk on bare ground in Yard 2.', ev: 'EV-13' },
    { id: 'MAT-AAC', pct: 4.4, allow: 5.0, note: 'Breakage at the hoist landings; rose after loads moved from TC-02 to PH-B.', ev: 'EV-14' },
    { id: 'MAT-FCD', pct: 0.7, allow: 0.5, note: 'One unit with a cracked spandrel panel from batch 6, back to Glazetech.' },
  ];

  /* =========================================================
     INVENTORY
     ========================================================= */
  const stockTable = () => {
    let h = `<div class="mat-row head"><span>Material</span><span>Share of 14-day need</span><span class="q">On site / need</span><span class="cov">Cover</span><span>Status</span></div>`;
    PKG.forEach(p => {
      h += `<div class="mat-grp">${I(p.icon)}${p.label}<em>· ${p.use}</em></div>`;
      p.mats.forEach(id => {
        const m = mat(id), d = cover(m);
        const pct = m.onSite == null ? 0 : Math.round(m.onSite / m.need14 * 100);
        const qty = m.onSite == null
          ? `${VQ.fmt(po('PO-198').outstanding)} <small>m³ left on PO-198</small>`
          : `${VQ.fmt(m.onSite)} <small>/ ${VQ.fmt(m.need14)} ${esc(m.unit)}</small>`;
        const cov = m.onSite == null ? 'Per pour' : REUSABLE.includes(id) ? 'Reusable' : `${d} d`;
        h += `<div class="mat-row"><span>${U.chip(id)}</span>
          <span data-tip="${m.onSite == null ? 'Called off per pour from Prime RMC' : `${pct}% of the next 14 days on site`}">${m.onSite == null ? `<span class="small t2">${VQ.fmt(m.need14)} m³ booked, 14 d</span>` : C.meter(pct, pct < 30 ? 'crit' : pct < 70 ? 'warn' : '')}</span>
          <span class="q">${qty}</span><span class="cov ${m.onSite == null || REUSABLE.includes(id) ? 'muted' : coverTone(d)}">${cov}</span>
          <span>${UI.pill(m.status, MAT_TONE[m.status] || 'gray')}</span></div>`;
      });
    });
    return h;
  };

  const coverBars = () => {
    const items = D.materials.filter(m => cover(m) != null).sort((a, b) => cover(a) - cover(b)).map(m => ({
      label: sname(m.id), value: cover(m), text: `${cover(m)} d`,
      color: `var(--${coverTone(cover(m)) === 'crit' ? 'crit' : coverTone(cover(m)) === 'warn' ? 'warn' : 'good'})`, go: `ent:${m.id}`,
      note: `${VQ.fmt(m.onSite)} ${m.unit} on site · ${VQ.fmt(m.need14)} ${m.unit} needed in 14 days`,
    }));
    return C.hbars({ items, max: 21, unit: 'days' });
  };

  const trendCard = () => {
    const key = TREND[VQ.state.matTrend] ? VQ.state.matTrend : 'MAT-REBAR', m = mat(key), t = consumption(key);
    const tot = a => n1(a.reduce((s, v) => s + v, 0));
    const seg = UI.seg('matTrend', Object.keys(TREND).map(id => [id, sname(id).split(' ')[0]]), key);
    const chart = C.line({ labels: D.workforceSeries.labels, h: 210, unit: m.unit, series: [
      { name: 'Planned use', data: t.planned, dash: true, color: 'var(--axis)' },
      { name: 'Issued from store', data: t.issued, color: 'var(--s1)' },
      { name: 'Closing stock', data: t.stock, color: 'var(--s3)', area: true },
    ] });
    const note = `14 days: ${VQ.fmt(tot(t.issued))} ${m.unit} issued against ${VQ.fmt(tot(t.planned))} ${m.unit} planned; ${VQ.fmt(tot(t.received))} ${m.unit} received.`
      + (key === 'MAT-REBAR' ? ' Issues have been limited by stock since 08 Dec.' : '');
    return UI.card('Consumption, last 14 days', `${chart}<div class="card-note mt">${note}</div>`, { icon: 'trend', right: seg });
  };

  const wasteCard = () => {
    const rows = WASTE.map(w => {
      const m = mat(w.id), over = w.pct > w.allow, scale = 6;
      return `<div class="mat-waste"><div><div class="li-title">${U.link(w.id, esc(m.name.split(',')[0]))}</div><div class="li-sub">${esc(w.note)}${w.ev ? ` <a data-go="c-event/${w.ev}/overview">${w.ev}</a>` : ''}</div></div>
        <div class="mat-wbar" data-tip="${w.pct}% wasted · allowance ${w.allow}%"><i class="${over ? 'over' : ''}" style="width:${w.pct / scale * 100}%"></i><em style="left:${w.allow / scale * 100}%"></em></div>
        <div class="w"><b class="${over ? 'over' : ''}">${w.pct}%</b> <span class="muted">/ ${w.allow}%</span></div></div>`;
    }).join('');
    return UI.card('Wastage, month to date', `${rows}<div class="card-note mt">Bar: wasted share of issued quantity. Black tick: contract allowance. Store reconciliation, 01–11 Dec.</div>`, { icon: 'gauge' });
  };

  const constraintsCard = () => {
    const rb = mat('MAT-REBAR'), ins = mat('MAT-INSUL');
    const rows = [
      UI.insight('rebar', 'crit', `Rebar: ${cover(rb)} days of cover`, `${VQ.fmt(rb.onSite)} t on site against ${VQ.fmt(rb.need14)} t needed in 14 days. ${esc(rb.note)} PO-214 is ${VQ.fmt(P214.outstanding)} t short.`, 'c-materials/deliveries'),
      UI.insight('flame', 'serious', 'Insulation stored inside a hot-work zone', `${VQ.fmt(ins.onSite)} rolls in the B1 plant room, about 4 m from welding (EV-07).`, 'c-event/EV-07/overview'),
      UI.insight('box', 'warn', 'Cement on bare ground in Yard 2', 'About 120 bags from the 10 Dec delivery, uncovered (EV-13).', 'c-materials/logistics'),
      UI.insight('layers', 'warn', 'Facade batch 7 arrived two days late', `${esc(po('PO-161').note)} ${VQ.fmt(po('PO-161').outstanding)} units still to come on PO-161.`, 'ent:PO-161'),
    ];
    return UI.card('Materials holding up work', `<div class="col" style="gap:8px">${rows.join('')}</div>`, { icon: 'alert' });
  };

  const inventory = () => `
    <div class="grid g-2-1">
      ${UI.card('Stock against the next 14 days, by work package', stockTable(), { icon: 'box', right: `<span class="small t2">Yard counts 11 Dec 07:00</span>` })}
      <div class="col" style="gap:12px">
        ${UI.card('Days of cover', `${coverBars()}<div class="card-note mt">Stock on site ÷ average daily need over the next 14 days. Red under 3 days, amber under 10.</div>`, { icon: 'clock' })}
        ${constraintsCard()}
      </div>
    </div>
    <div class="grid g2">${trendCard()}${wasteCard()}</div>`;

  /* =========================================================
     DELIVERIES
     ========================================================= */
  /* the L12 pour delivery (DLV-19) moves with the live pour date */
  const liveEta = d => d.id === 'DLV-19' ? `${S().l12().pourDate}T${D.fmtTime(d.eta)}` : d.eta;

  const deliveryChart = () => {
    const ds = D.deliverySeries;
    const tot = a => a.reduce((s, v) => s + v, 0);
    const chart = C.bars({ labels: ds.labels, h: 210, yMax: 4, unit: 'deliveries', series: [
      { name: 'Planned', data: ds.planned, color: '#a9bfe0' },
      { name: 'Received on time', data: ds.onTime, color: 'var(--good)' },
      { name: 'Received late', data: ds.late, color: 'var(--warn)' },
    ] });
    const open = D.deliveries.filter(d => ['Overdue', 'Re-planned'].includes(d.status));
    const list = UI.list(open.map(d => ({ icon: 'truck', tone: d.status === 'Overdue' ? 'crit' : 'info', title: `${d.id} · ${esc(d.name)}`,
      sub: `Planned ${D.fmtDT(d.planned)} · now ${D.fmtDT(liveEta(d))}${d.note ? ' · ' + esc(d.note) : ''}`, pill: UI.pill(d.status, DLV_TONE[d.status]), go: `ent:${d.id}` })));
    return UI.card('Planned vs received deliveries, last 14 days', `${chart}<div class="card-note mt">${tot(ds.planned)} planned, ${tot(ds.onTime)} received on time, ${tot(ds.late)} late.</div>`
      + `<div class="mat-sub">Not received</div>${list}`, { icon: 'truck' });
  };

  const po214Card = () => {
    const ev = D.event('EV-04'), sup = org(P214.supplier);
    const loads = D.deliveries.filter(d => d.po === 'PO-214');
    const got = loads.filter(d => d.actual), miss = loads.filter(d => !d.actual);
    const bar = `<div class="mat-load">${got.map(d => `<div class="ok" style="flex:${d.qty}" data-tip="${esc(`${d.id} · ${d.qty} t received ${D.fmtDT(d.actual)}`)}">${d.qty} t · ${D.fmtDate(d.actual)}</div>`).join('')}`
      + miss.map(d => `<div class="out" style="flex:${d.qty}" data-tip="${esc(`${d.id} · ${d.qty} t due ${D.fmtDT(d.planned)}, ETA ${D.fmtDT(d.eta)}`)}">${d.qty} t outstanding · ETA ${D.fmtDT(d.eta)}</div>`).join('') + '</div>';
    const stats = UI.statRow([[`${P214.qty} t`, 'Ordered'], [`${P214.delivered} t`, 'Delivered'], [`${P214.outstanding} t`, 'Outstanding', 'crit'], [`${P214.daysLate} days`, 'Past due date', 'crit']]);
    const facts = UI.kv([
      ['', 'Supplier', `${U.chip(P214.supplier)} <span class="small t2">OTIF ${sup.otif}%</span>`],
      ['', 'Material', U.chip('MAT-REBAR')],
      ['', 'Due', D.fmtDate(P214.due, 'wy')],
      ['', 'Revised ETA', `<b>${D.fmtDT(P214.eta, 'w')}</b> <span class="small t2">· ${esc(P214.etaReason)}</span>`],
      ['', 'Value', U.money(P214.valueLakh / 100, 'Confirmed')],
    ]);
    return UI.card('PO-214 · Fe550D rebar from SteelCo', `${stats}${bar}
      <div class="mat-split mt"><div>${facts}<div class="mat-sub">History</div>${UI.vtimeline(ev.timeline)}</div>
      <div>${U.evidence(ev, 1)}<div class="card-note mt">${esc(ev.evidence[1].caption)}</div></div></div>`,
    { icon: 'rupee', right: `<a data-go="c-event/EV-04/overview">EV-04 investigation</a>` });
  };

  /* dependency graph: PO-214 → allocations → activities → milestones (live forecast dates) */
  const impactDag = () => {
    const l = S().l12(), metroOn = S().isActive('INT-04');
    const alloc = Object.fromEntries(P214.alloc.map(a => [a.act, a]));
    const actSub = id => { const f = S().actFc(id); return f && f.fcStart ? `Forecast ${date(f.fcStart)} – ${date(f.fcFinish)}` : ''; };
    const msNode = (id, label, tone) => { const m = D.milestones.find(x => x.id === id), fc = S().msFc(id), late = D.days(m.bl, fc);
      return { id, label, icon: 'diamond', tone: late > 0 ? tone : 'good', sub: `Baseline ${date(m.bl)} · forecast ${date(fc)}${late > 0 ? ` (+${late} d)` : ''}`, do: `ent|${id}` }; };
    const nodes = [
      { id: 'PO-214', label: `PO-214 · ${P214.outstanding} t outstanding`, sub: `SteelCo · ETA ${D.fmtDT(P214.eta)}`, icon: 'truck', tone: 'crit', do: 'ent|PO-214' },
      { id: 'PO-221', label: 'PO-221 · MetroSteel 10 t', sub: metroOn ? 'Raised · on site 12 Dec 07:00' : 'Option (INT-04)', icon: 'truck', tone: metroOn ? 'good' : 'gray', do: 'ent|PO-221', layer: 0 },
      { id: 'ACT-B12-SLAB', label: `L12 slab top mat · ${alloc['ACT-B12-SLAB'].t} t`, sub: `Pour ${date(l.pourDate)}${l.northPour ? ` · north ${date(l.northPour)}` : ''}`, icon: 'slab', tone: 'crit', do: 'ent|ACT-B12-SLAB' },
      { id: 'ACT-B13-COL', label: `L13 columns · ${alloc['ACT-B13-COL'].t} t`, sub: actSub('ACT-B13-COL'), icon: 'rebar', tone: 'warn', do: 'ent|ACT-B13-COL' },
      { id: 'ACT-C10-SLAB', label: `Tower C L10 bottom mat · ${alloc['ACT-C10-SLAB'].t} t`, sub: 'About 8 days of float', icon: 'rebar', tone: 'good', do: 'ent|ACT-C10-SLAB' },
      msNode('MS-B12', 'Tower B L12 slab cast', 'crit'),
      msNode('MS-B-TOP', 'Tower B topped out', 'crit'),
      msNode('MS-C-TOP', 'Tower C topped out', 'warn'),
      msNode('MS-HANDOVER', 'Handover', 'crit'),
    ];
    const edges = [
      { from: 'PO-214', to: 'ACT-B12-SLAB', label: `${alloc['ACT-B12-SLAB'].t} t` }, { from: 'PO-214', to: 'ACT-B13-COL', label: `${alloc['ACT-B13-COL'].t} t` },
      { from: 'PO-214', to: 'ACT-C10-SLAB', label: `${alloc['ACT-C10-SLAB'].t} t` },
      { from: 'PO-221', to: 'ACT-B12-SLAB', label: 'north segment', dash: !metroOn, tone: metroOn ? 'good' : null },
      { from: 'PO-221', to: 'ACT-B13-COL', dash: !metroOn, tone: metroOn ? 'good' : null },
      { from: 'ACT-B12-SLAB', to: 'MS-B12' }, { from: 'MS-B12', to: 'MS-B-TOP', label: 'frame cycle' }, { from: 'ACT-B13-COL', to: 'MS-B-TOP' },
      { from: 'ACT-C10-SLAB', to: 'MS-C-TOP' }, { from: 'MS-B-TOP', to: 'MS-HANDOVER', label: 'facade, fit-out' },
    ];
    const dag = V.dag({ nodes, edges, highlight: ['PO-214', 'ACT-B12-SLAB', 'MS-B12', 'MS-B-TOP', 'MS-HANDOVER'], highlightLabel: 'Critical path', nodeW: 200 });
    return UI.card('Work that depends on the PO-214 balance', `${dag}<div class="card-note mt">Dates follow the live forecast: they move when the interventions below start. Click a node for details.</div>`,
      { icon: 'net', right: `<a data-go="c-event/EV-04/impact">Impact analysis</a>` });
  };

  /* forecast comparison: "if nothing changes" (option A), live state, recommended option C */
  const forecastCard = () => {
    const f = S().forecast(), l = f.l12;
    const cols = [
      { h: 'If nothing changes', pour: optA.pourDate, slip: optA.slipDays, done: optA.completion, exp: optA.exposureCr, cost: optA.actionCostCr },
      { h: 'With actions started', pour: l.pourDate, slip: f.slipDays, done: f.completion, exp: f.exposureCr, cost: f.actionCostCr, live: true },
      { h: `Option ${optC.id} (recommended)`, pour: optC.pourDate, slip: optC.slipDays, done: optC.completion, exp: optC.exposureCr, cost: optC.actionCostCr },
    ];
    const row = (label, fn) => `<tr><th>${label}</th>${cols.map(c => `<td class="${c.live ? 'live' : ''}">${fn(c)}</td>`).join('')}</tr>`;
    const avail = S().outcome('OUT-05');
    const tbl = `<table class="mat-fct"><thead><tr><th></th>${cols.map(c => `<th class="${c.live ? 'live' : ''}">${c.h}</th>`).join('')}</tr></thead><tbody>
      ${row('L12 pour', c => date(c.pour))}${row('L12 delay', c => `${c.slip} days`)}${row('Completion', c => D.fmtDate(c.done, 'y'))}
      ${row(`Exposure ${U.basis('Estimated')}`, c => U.amount(c.exp))}${row(`Action cost ${U.basis('Estimated')}`, c => c.cost ? U.amount(c.cost) : '–')}</tbody></table>`;
    return UI.card('Forecast', `${tbl}
      <div class="row between mt"><span class="small t2">Rebar available for the dependent work: <b class="ink">${avail.value} of ${P214.outstanding} t</b> · ${f.recovered} of ${D.l12.recoverCap} recoverable days in effect</span>
      ${f.option === optC.id ? UI.pill(`Option ${optC.id} in effect`, 'good', 'check') : `<button class="btn sm primary" data-do="option|${optC.id}">${I('play')}Start option ${optC.id}</button>`}</div>`,
    { icon: 'cal', right: `<a data-go="c-commercial/recovery">All recovery scenarios</a>` });
  };

  const optionsCard = () => {
    const ev = D.event('EV-04');
    const icons = ['clock', 'truck', 'slab'];
    const opts = ev.options.map((o, k) => `<div class="mat-opt"><b>${I(icons[k] || 'flag')}${esc(o.title)}</b><p>${esc(o.text)}</p>${o.ints.map(id => U.intRow(id)).join('')}</div>`).join('');
    return UI.card('Options for the 18 t gap', `${opts}<div class="mat-opt"><b>${I('rebar')}Allocate what arrives</b><p>Steel goes to the critical path first.</p>${U.intRow('INT-12')}</div>`,
      { icon: 'flag', right: `<a data-go="c-risks/interventions">All interventions</a>` });
  };

  const supplierCard = () => {
    const ids = [...new Set(D.pos.map(p => p.supplier))];
    const inWin = d => d.planned >= D.days14[0] && d.planned.slice(0, 10) <= D.now.date && d.status !== 'Option';
    const rows = ids.map(id => {
      const ds = D.deliveries.filter(d => d.supplier === id && inWin(d));
      const onTime = ds.filter(d => d.status === 'On time').length, late = ds.filter(d => d.status === 'Late').length, over = ds.filter(d => d.status === 'Overdue').length;
      const pos = D.pos.filter(p => p.supplier === id && !['Delivered', 'Draft'].includes(p.status));
      return { id, name: short(id), n: ds.length, onTime, late, over, otif: org(id).otif, pos, go: `ent:${id}` };
    }).filter(r => r.n || r.pos.length).sort((a, b) => (b.late + b.over * 2) - (a.late + a.over * 2) || b.n - a.n);
    return UI.card('Supplier performance', UI.table([
      { k: 'name', label: 'Supplier', fmt: (v, r) => `<b class="ink">${esc(v)}</b>` },
      { k: 'n', label: 'Planned, 14 d', r: true },
      { k: 'onTime', label: 'On time', r: true },
      { k: 'late', label: 'Late', r: true, fmt: v => v ? `<b style="color:var(--warn-ink)">${v}</b>` : '0' },
      { k: 'over', label: 'Not received', r: true, fmt: v => v ? `<b style="color:var(--crit-ink)">${v}</b>` : '0' },
      { k: 'otif', label: 'OTIF record', r: true, fmt: v => v == null ? '<span class="muted">n/a</span>' : `<span style="color:var(--${v < 85 ? 'crit-ink' : v < 92 ? 'warn-ink' : 'good-ink'});font-weight:700">${v}%</span>` },
      { k: 'pos', label: 'Open POs', fmt: v => v.map(p => p.id).join(', ') || '—' },
    ], rows), { icon: 'factory' });
  };

  const poRegister = () => UI.card('Purchase orders', UI.table([
    { k: 'id', label: 'PO', fmt: v => `<b class="ink" style="white-space:nowrap">${v}</b>` },
    { k: 'supplier', label: 'Supplier', fmt: v => esc(short(v)) },
    { k: 'desc', label: 'Scope', fmt: v => `<span class="small">${esc(v)}</span>` },
    { k: 'qty', label: 'Received / ordered', r: true, fmt: (v, r) => `${VQ.fmt(r.delivered)} / ${VQ.fmt(v)} ${esc(r.unit)}` },
    { k: 'due', label: 'Due', r: true, fmt: v => D.fmtDate(v.slice(0, 10)) },
    { k: 'status', label: 'Status', fmt: v => UI.pill(v, { Late: 'crit', Open: 'info', Delivered: 'good', Draft: 'violet', 'In fabrication': 'gray' }[v] || 'gray') },
  ], D.pos.map(p => ({ ...p, go: `ent:${p.id}` }))), { icon: 'file' });

  const deliveries = () => `
    <div class="grid g-2-1">${po214Card()}${deliveryChart()}</div>
    ${impactDag()}
    <div class="grid g2"><div class="col" style="gap:12px">${forecastCard()}${supplierCard()}</div>${optionsCard()}</div>
    ${poRegister()}`;

  /* =========================================================
     LOGISTICS · YARDS & GATES
     ========================================================= */
  /* today's gate movements that are not PO deliveries (from the Gate 1 / Gate 2 ANPR log) */
  const NON_PO = [
    { t: '06:50', gate: 'Gate 1', dir: 'In', veh: 'Water tanker, 12 kL', load: 'Curing water for the Tower C L9 slab', to: 'Tower C' },
    { t: '07:05', gate: 'Gate 2', dir: 'Out', veh: 'Skip lorry', load: 'Mixed debris from the Tower A chute', to: 'Licensed C&D facility', ref: 'EV-12' },
    { t: '07:40', gate: 'Gate 2', dir: 'In', veh: 'Craneworks service van', load: 'Tools and seals for the TC-02 motor change', to: 'Tower B', ref: 'WO-87' },
    { t: '08:55', gate: 'Gate 2', dir: 'Out', veh: 'Flatbed (Glazetech)', load: 'Empty after facade batch 7', to: 'Off site' },
  ];
  const gateLog = () => {
    const today = D.now.date;
    const fromData = D.deliveries.filter(d => (d.actual || d.planned).slice(0, 10) === today).map(d => ({
      t: D.fmtTime(d.actual || d.planned), gate: d.gate === 'gate1' ? 'Gate 1' : 'Gate 2', dir: 'In', veh: `${short(d.supplier)} delivery`,
      load: `${VQ.fmt(d.qty)} ${d.unit} · ${po(d.po) ? po(d.po).desc : d.name}`, to: d.material && mat(d.material) ? (VQ.Site.Z[mat(d.material).zone] || {}).name || '' : '', ref: d.id,
      status: d.actual ? (d.status === 'Late' ? 'Received late' : 'Received') : 'Expected', tone: d.actual ? (d.status === 'Late' ? 'warn' : 'good') : 'info' }));
    const rows = fromData.concat(NON_PO.map(r => ({ ...r, status: 'Logged', tone: 'gray' }))).sort((a, b) => a.t < b.t ? -1 : 1);
    return UI.table([
      { k: 't', label: 'Time', fmt: v => `<b class="ink num">${v}</b>` },
      { k: 'gate', label: 'Gate', fmt: (v, r) => `${v} · ${r.dir}` },
      { k: 'veh', label: 'Vehicle', fmt: v => esc(v) },
      { k: 'load', label: 'Load', fmt: v => `<span class="small">${esc(v)}</span>` },
      { k: 'to', label: 'To', fmt: v => `<span class="small t2">${esc(v)}</span>` },
      { k: 'ref', label: 'Ref.', fmt: v => v ? U.chip(v, { short: true }) : '' },
      { k: 'status', label: 'Status', fmt: (v, r) => UI.pill(v, r.tone) },
    ], rows);
  };
  const zoneName = k => (VQ.Site.Z[k] || {}).long || k;

  const nextDay = () => {
    const end = D.addDays(D.now.date, 1) + 'T23:59';
    const list = D.deliveries.filter(d => !d.actual && (d.eta || d.planned) > D.now.iso && (d.eta || d.planned) <= end)
      .sort((a, b) => (a.eta || a.planned) < (b.eta || b.planned) ? -1 : 1);
    return UI.list(list.map(d => ({ icon: 'truck', tone: DLV_TONE[d.status] === 'crit' ? 'crit' : 'info', title: `${D.fmtDT(d.eta || d.planned, 'w')} · ${esc(d.name)}`,
      sub: `${esc(short(d.supplier))} · ${d.gate === 'gate1' ? 'Gate 1' : 'Gate 2'}${d.note ? ' · ' + esc(d.note) : ''}`, pill: UI.pill(d.status, DLV_TONE[d.status] || 'gray'), go: `ent:${d.id}` })));
  };

  const sitePlan = () => {
    const rb = mat('MAT-REBAR'), cem = mat('MAT-CEMENT');
    const b7 = D.deliveries.find(d => d.id === 'DLV-13'), gr = D.deliveries.find(d => d.id === 'DLV-16');
    const pins = [
      { type: 'material', zone: 'yard1', dx: -40, dy: -6, tone: 'crit', do: 'ent|MAT-REBAR', tip: `<b>Yard 1 · rebar</b><br>${rb.onSite} t on site · ${cover(rb)} days of cover`,
        callout: { title: `Yard 1 · rebar ${rb.onSite} t`, lines: [`L12 top mat needs ${P214.alloc[0].t} t`, `PO-214: ${P214.outstanding} t, ETA ${D.fmtDT(P214.eta)}`], icon: 'rebar', below: true } },
      { type: 'alert', zone: 'yard2', dx: 40, dy: -18, tone: 'warn', icon: 'box', do: 'event|EV-13', tip: `<b>EV-13</b> · ${esc(D.event('EV-13').title)}<br>${VQ.fmt(cem.onSite)} bags in Yard 2` },
      { type: 'truck', zone: 'gate2', dx: -10, dy: -6, tone: 'good', do: `ent|${b7.id}`, tip: `<b>${b7.name}</b><br>In at ${D.fmtTime(b7.actual)} · ${esc(b7.note)}` },
      { type: 'truck', zone: 'gate2', dx: 34, dy: -6, tone: 'info', do: `ent|${gr.id}`, tip: `<b>${gr.name}</b><br>Expected ${D.fmtTime(gr.planned)} · ${esc(gr.note)}` },
      { type: 'alert', zone: 'podium', dx: -40, dy: 40, tone: 'serious', icon: 'flame', do: 'event|EV-07', tip: `<b>EV-07</b> · insulation stored in the B1 hot-work zone` },
    ];
    return VQ.Site.render({ layer: 'logistics', h: 440, pins, note: 'Haul road is one-way, clockwise · Gate 2 for all deliveries except transit mixers for Tower C' });
  };

  const yardsCard = () => {
    const ZONES = ['yard1', 'yard2', 'rmc', 'podium', 'power'];
    const rows = ZONES.map(k => {
      const ms = D.materials.filter(m => m.zone === k);
      if (!ms.length) return '';
      const evs = D.events.filter(e => e.loc && e.loc.site === k && e.domain === 'Materials');
      return `<div class="mat-yard"><b>${I('mappin')}${esc(zoneName(k))}${evs.map(e => ' ' + U.sevPill(e.sev)).join('')}</b>
        <div class="cx-chips">${ms.map(m => U.chip(m.id, { label: `${sname(m.id)} · ${m.onSite == null ? 'on call' : VQ.fmt(m.onSite) + ' ' + m.unit}` })).join('')}</div></div>`;
    }).join('');
    return UI.card('What is stored where', `${rows}<div class="card-note mt">Last storage audit: ${U.link('INS-STO-Y2', 'INS-STO-Y2')}, ${D.fmtDate(D.inspections.find(i => i.id === 'INS-STO-Y2').done.slice(0, 10))}, passed.</div>`, { icon: 'box' });
  };

  const storageCard = () => {
    const ev = D.event('EV-13');
    const frame = U.frame('cx-cement-bags.jpg', [['bags', '≈120 bags on bare ground', 'warn cx-lbl-below']], { label: 'CAM-YARD2', time: '10 Dec 17:30', topRight: `${ev.conf}% confidence`, liveText: 'REC', status: 'ok', do: 'event|EV-13|evidence' });
    const req = ev.requirement.text;
    return UI.card('Storage condition', `<div class="mat-split"><div>${frame}<div class="card-note mt">${esc(VQ.cxMedia['cx-cement-bags.jpg'] ? 'Detection frame: ' + VQ.cxMedia['cx-cement-bags.jpg'].desc.toLowerCase() + '.' : '')}</div></div>
      <div>${U.eventRow('EV-13')}<div class="small t2" style="margin:6px 0 4px">${esc(req)}</div>${U.intRow('INT-21')}
      <div class="mat-sub">Also in storage</div>${U.eventRow('EV-07')}${U.intRow('INT-15')}</div></div>`, { icon: 'eye', right: '<a data-do="ent|OUT-14">Outcome OUT-14</a>' });
  };

  const logistics = () => `
    <div class="grid g-2-1"><div class="col" style="gap:12px">${UI.card('Site logistics', sitePlan(), { icon: 'route' })}${storageCard()}</div>
      <div class="col" style="gap:12px">${UI.card('Expected in the next 24 hours', nextDay(), { icon: 'clock' })}${yardsCard()}</div></div>
    ${UI.card(`Gate log · ${D.fmtDate(D.now.date, 'w')}`, gateLog(), { icon: 'truck', right: `<span class="small t2">ANPR at Gate 1 and Gate 2, matched to POs · ${D.fmtTime(D.now.iso)}</span>` })}`;

  VQ.screen('c-materials', {
    ws: 'construction', title: 'Materials',
    sub: () => { const k = S().kpis().materials; return `${k.critical} critical material · ${k.latePOs} late purchase orders · PO-214 ${k.po214.outstanding} t outstanding`; },
    tabs: [['inventory', 'Inventory'], ['deliveries', 'Deliveries'], ['logistics', 'Yards & gates']],
    views: { inventory: { render: inventory }, deliveries: { render: deliveries }, logistics: { render: logistics } },
  });
})();

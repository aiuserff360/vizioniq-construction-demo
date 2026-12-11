/* =========================================================
   VizionIQ for Construction · Project Command Center (route c-home, one view: main)
   Skyline Business Park on one page: the live site plan with its layers beside the event feed,
   one KPI strip, the five connected scenarios, then building progress, milestones, equipment,
   critical materials and safety/quality indicators.
   Every number is read from VQ.cx (facts) or VQ.cxs (live state), so a status change made
   anywhere in the app moves the forecast, exposure and counts shown here.
   ========================================================= */
(() => {
  const { UI, C, I, esc } = VQ;
  const D = VQ.cx, S = VQ.cxs, U = VQ.cxu;

  /* ---------- screen CSS (prefix hm-) ---------- */
  if (!document.getElementById('css-hm')) {
    const s = document.createElement('style'); s.id = 'css-hm';
    s.textContent = `
.hm .card-h { flex-wrap: wrap; row-gap: 8px; }
.hm .hm-map .card-h { padding: 12px 14px 0; margin-bottom: 10px; }
.hm .hm-map .seg button { padding: 0 10px; }
/* event feed */
.hm-feed { overflow-y: auto; margin: 0 -6px; padding: 0 6px; }
.hm-ev { display: grid; grid-template-columns: 84px minmax(0, 1fr) auto; gap: 10px; align-items: center; padding: 8px 6px; border-bottom: 1px solid var(--line-2);
  cursor: pointer; border-radius: 7px; }
.hm-ev:hover { background: var(--blue-50); }
.hm-ev:last-child { border-bottom: 0; }
.hm-ev .th { position: relative; width: 84px; height: 56px; border-radius: 6px; overflow: hidden; background: #cfd8e6; }
.hm-ev .th img { width: 100%; height: 100%; object-fit: cover; display: block; }
.hm-ev .th::after { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: var(--sev); }
.hm-ev .th .ic { position: absolute; right: 4px; bottom: 4px; width: 20px; height: 20px; padding: 3px; border-radius: 5px; background: var(--sev); color: #fff; box-sizing: border-box; }
.hm-ev .t { font-weight: 700; color: var(--ink); font-size: 12.5px; line-height: 1.3; }
.hm-ev .s { font-size: 11.5px; color: var(--text-2); margin-top: 2px; line-height: 1.3; }
.hm-ev .m { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; font-size: 11.5px; color: var(--text-2); white-space: nowrap; }
.hm-ev .m b { color: var(--ink); font-variant-numeric: tabular-nums; }
.hm-filter { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 600; color: var(--blue-600); background: var(--blue-50); border-radius: 12px;
  padding: 2px 6px 2px 10px; cursor: pointer; }
.hm-filter .ic { width: 13px; height: 13px; }
/* scenario launcher */
.hm-scn { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; }
.hm-scn > div { border: 1px solid var(--line); border-radius: 9px; overflow: hidden; cursor: pointer; display: flex; flex-direction: column; background: var(--card); min-width: 0; }
.hm-scn > div:hover { border-color: var(--blue); box-shadow: 0 2px 10px rgba(11,37,89,.08); }
.hm-scn .ph { position: relative; aspect-ratio: 16 / 7; background: #cfd8e6; }
.hm-scn .ph img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.hm-scn .ph span { position: absolute; left: 8px; top: 8px; background: rgba(9,22,48,.78); color: #fff; font-size: 11px; font-weight: 700; border-radius: 4px; padding: 2px 7px; }
.hm-scn .bd { padding: 9px 11px 11px; display: flex; flex-direction: column; gap: 4px; flex: 1; }
.hm-scn .bd b { color: var(--ink); font-size: 13px; line-height: 1.3; }
.hm-scn .bd .k { font-size: 12px; color: var(--text); line-height: 1.35; }
.hm-scn .bd .f { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-top: auto; padding-top: 6px; font-size: 11.5px; color: var(--blue-600); font-weight: 600; }
.hm-scn .bd .f .ic { width: 14px; height: 14px; }
/* building progress rows */
.hm-bld { display: grid; gap: 12px; align-content: start; }
.hm-bld > div { cursor: pointer; border-radius: 7px; padding: 4px 6px; margin: 0 -6px; }
.hm-bld > div:hover { background: var(--blue-50); }
.hm-bld .r1 { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; font-size: 12.5px; }
.hm-bld .r1 b { color: var(--ink); } .hm-bld .r1 span { color: var(--text-2); font-size: 11.5px; white-space: nowrap; }
.hm-bld .r2 { font-size: 11.5px; color: var(--text-2); margin-top: 3px; line-height: 1.3; }
.hm-bar { position: relative; height: 10px; background: var(--line-2); border-radius: 5px; margin-top: 5px; }
.hm-bar i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 5px; background: var(--blue); }
.hm-bar i.behind { background: var(--warn); }
.hm-bar em { position: absolute; top: -3px; bottom: -3px; width: 2px; background: var(--ink); border-radius: 1px; }
/* compact rows (milestones, equipment, materials) */
.hm-rows > div { display: grid; align-items: center; gap: 8px; padding: 7px 0; border-bottom: 1px solid var(--line-2); font-size: 12.5px; cursor: pointer; }
.hm-rows > div:last-child { border-bottom: 0; }
.hm-rows > div:hover { background: var(--blue-50); }
.hm-rows b { color: var(--ink); font-weight: 600; }
.hm-rows .sub { font-size: 11.5px; color: var(--text-2); }
.hm-rows .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.hm-ms > div { grid-template-columns: minmax(0, 1fr) 82px 82px 54px; }
.hm-ms .hd { cursor: default; font-size: 11px; color: var(--muted); font-weight: 600; text-transform: uppercase; letter-spacing: .4px; padding-top: 0; }
.hm-ms .hd:hover { background: none; }
.hm-eq > div { grid-template-columns: 54px minmax(0, 1fr) 72px 34px; }
.hm-late { font-weight: 700; } .hm-late.bad { color: var(--crit-ink); } .hm-late.ok { color: var(--good-ink); } .hm-late.watch { color: var(--warn-ink); }
.hm-po { border: 1px solid var(--line); border-radius: 9px; padding: 10px 12px; cursor: pointer; }
.hm-po:hover { border-color: var(--blue); }
.hm-po .stack { display: flex; height: 12px; border-radius: 6px; overflow: hidden; margin: 8px 0 4px; background: var(--line-2); }
.hm-po .stack i { display: block; height: 100%; }
.hm-alloc > div { grid-template-columns: minmax(0, 1fr) 44px; }
.hm-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.hm-stats > div { background: var(--blue-50); border-radius: 8px; padding: 8px 10px; cursor: pointer; min-width: 0; }
.hm-stats > div:hover { background: var(--blue-100); }
.hm-stats .v { font-size: 20px; font-weight: 800; color: var(--ink); line-height: 1.1; }
.hm-stats .v.crit { color: var(--crit-ink); } .hm-stats .v.warn { color: var(--warn-ink); }
.hm-stats .l { font-size: 11.5px; color: var(--text-2); line-height: 1.25; margin-top: 2px; }
@media (max-width: 1180px) { .hm-scn { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
`;
    document.head.appendChild(s);
  }

  /* ---------- small helpers ---------- */
  const SEV_VAR = { critical: 'var(--crit)', high: 'var(--serious)', medium: 'var(--warn)', low: 'var(--muted)' };
  const pct1 = v => `${Math.round(v * 10) / 10}%`;
  /* today's detections show the time only; older ones the date and time */
  const when = iso => iso.slice(0, 10) === D.now.date ? D.fmtTime(iso) : D.fmtDT(iso);
  /* '08 Dec' this year, '30 Jun 2027' otherwise */
  const shortDate = iso => iso.slice(0, 4) === D.now.date.slice(0, 4) ? D.fmtDate(iso) : D.fmtDate(iso, 'y');
  const lateText = d => d > 0 ? `+${d} d` : d < 0 ? `${d} d` : 'on plan';
  const lateTone = d => d > 7 ? 'bad' : d > 0 ? 'watch' : 'ok';
  const zoneName = k => (VQ.Site.Z[k] || {}).long || (D.zones.find(z => z.key === k) || {}).name || k;

  /* ---------- site plan pins ---------- */
  /* alert pins: one per open event, spread in a row inside the event's site zone; equipment events sit on the machine */
  const alertPins = evs => {
    const byZone = {};
    evs.forEach(e => { const k = e.loc.equip && VQ.Site.POINTS[e.loc.equip] ? '@' + e.loc.equip : e.loc.site; (byZone[k] = byZone[k] || []).push(e); });
    const pins = [];
    Object.entries(byZone).forEach(([k, list]) => list.forEach((e, i) => {
      const spread = (i - (list.length - 1) / 2) * 28;
      const base = k[0] === '@' ? { point: k.slice(1), dx: spread + 20, dy: 4 } : { zone: k, dx: spread, dy: VQ.Site.Z[k] && VQ.Site.Z[k].tower ? 22 : 0 };
      const pin = { type: 'alert', ...base, tone: e.sev, icon: D.domainIcon[e.domain] || 'alert', go: `c-event/${e.id}/overview`, pulse: e.sev === 'critical',
        tip: `<b>${esc(e.id)} · ${esc(e.short)}</b><br>${esc(e.where)} · ${when(e.detectedAt)}<br>${esc(S.eventStatus(e.id))}` };
      if (e.sev === 'critical') pin.callout = { title: `${e.id} · ${e.short}`, lines: [`${e.where} · ${when(e.detectedAt)}${e.conf ? ` · ${e.conf}%` : ''}`], icon: D.domainIcon[e.domain], tone: 'crit', dx: 150, below: true };
      pins.push(pin);
    }));
    return pins;
  };
  /* the cameras whose frames back today's events, placed by hand so they clear the alert row and zone names */
  const CAM_SPOTS = {
    'CAM-B12N': { zone: 'twB', dx: -60, dy: -62, dir: 160, range: 60 }, 'CAM-C9': { zone: 'twC', dx: 70, dy: -50 },
    'CAM-C8': { zone: 'twC', dx: -70, dy: 58 }, 'CAM-A14': { zone: 'twA', dx: -70, dy: -50 },
    'CAM-A16': { zone: 'twA', dx: 74, dy: -50 }, 'CAM-RAMP': { zone: 'ramp', dx: -44, dy: 0 },
    'CAM-B1-PLANT': { zone: 'podium', dx: 120, dy: -10 }, 'CAM-YARD1': { zone: 'yard1', dx: 80, dy: -38 },
    'CAM-YARD2': { zone: 'yard2', dx: -62, dy: -38 }, 'CAM-GATE2': { zone: 'gate2', dx: -78, dy: -10 },
  };
  const cameraPins = () => Object.entries(CAM_SPOTS).map(([id, p]) => {
    const c = D.get(id);
    return { type: 'camera', ...p, tone: c.status === 'online' ? 'navy' : 'gray', do: `ent|${id}`, tip: `<b>${esc(id)}</b> · ${esc(c.name)}` };
  });
  const cranePins = () => ['TC-01', 'TC-02', 'TC-03'].map(id => {
    const e = D.equipment.find(x => x.id === id), down = e.status === 'Down' && !['Completed', 'Verified'].includes(S.int('INT-13').status);
    return { type: 'crane', point: id, dy: -18, tone: down ? 'crit' : 'good', do: `ent|${id}`, small: true,
      tip: `<b>${esc(e.name)}</b><br>${down ? `Down since ${D.fmtDT(e.downSince)} · part ETA ${D.fmtDT(e.partEta)}` : `${e.util}% utilised`}` };
  });

  /* map layers: [key, label] → site-plan options */
  const LAYERS = [['alerts', 'Alerts'], ['progress', 'Progress'], ['equipment', 'Equipment'], ['workforce', 'Workforce'], ['logistics', 'Logistics']];
  const mapOptions = (layer, evs) => {
    const crit = evs.filter(e => e.sev === 'critical');
    const zoneClick = k => `data-set="hz=${k}"`;
    const base = { h: 470, click: zoneClick, ctlLeft: 1, note: false };
    if (layer === 'progress') return { ...base, layer: 'progress', pins: alertPins(crit) };
    if (layer === 'equipment') return { ...base, layer: 'equipment', mc50: S.isActive('INT-05') };
    if (layer === 'workforce') {
      const crews = {};
      D.buildings.forEach(b => { crews[b.zone] = { n: b.workforce.actual, plan: b.workforce.planned, go: 'c-workforce/overview' }; });
      return { ...base, layer: 'workforce', crews };
    }
    if (layer === 'logistics') {
      const po = D.pos.find(p => p.id === 'PO-214'), rebar = D.materials.find(m => m.id === 'MAT-REBAR');
      return { ...base, layer: 'logistics', pins: [
        { type: 'truck', zone: 'gate2', dy: -6, tone: 'warn', go: 'c-materials/deliveries',
          tip: `<b>PO-214 · ${esc(D.name(po.supplier))}</b><br>${po.outstanding} t outstanding · ETA ${D.fmtDT(po.eta)}`,
          callout: { title: `PO-214 · ${po.outstanding} t due`, lines: [`ETA ${D.fmtDT(po.eta, 'w')}`], icon: 'truck', tone: 'dark', dx: -60 } },
        { type: 'material', zone: 'yard1', dx: -40, tone: rebar.status === 'Critical' ? 'crit' : 'good', go: 'c-materials/inventory',
          tip: `<b>${esc(rebar.name)}</b><br>${rebar.onSite} ${rebar.unit} on site · ${rebar.need14} ${rebar.unit} needed in 14 days` },
      ] };
    }
    return { ...base, pins: [...cameraPins(), ...cranePins(), ...alertPins(evs)], legend: 'site' };
  };

  /* ---------- cards ---------- */
  const kpiStrip = k => {
    const f = k.forecast, slip = f.totalSlipDays;
    return UI.kpis([
      { icon: 'trend', bg: k.progress.gap < 0 ? 'bg-warn' : 'bg-good', value: pct1(k.progress.actual), label: 'Physical progress, actual',
        delta: { text: `plan ${pct1(k.progress.planned)} · ${k.progress.gap > 0 ? '+' : ''}${k.progress.gap} pts`, good: k.progress.gap >= 0 }, go: 'c-progress/overview',
        tip: 'Budget-weighted across Towers A, B, C and the podium' },
      { icon: 'cal', bg: slip > 0 ? 'bg-crit' : 'bg-good', value: D.fmtDate(f.completion, 'y'), label: 'Forecast completion',
        delta: { value: `+${slip} days`, text: `vs ${D.fmtDate(f.baseline, 'y')} baseline`, good: slip <= 0 }, go: 'c-commercial/schedule',
        tip: `${f.priorSlipDays} days of earlier slip plus ${f.slipDays} days from the Tower B L12 slab` },
      { icon: 'rupee', bg: 'bg-serious', value: U.amount(f.exposureCr), label: 'Estimated exposure',
        delta: { text: `${f.slipDays} critical-path days × ${U.lakh(D.project.delayLakhPerDay, 0)}/day · Estimated` }, go: 'c-commercial/recovery',
        tip: 'Forecast prolongation cost, not certified' },
      { icon: 'users', bg: k.workforce.pct < 95 ? 'bg-warn' : 'bg-good', value: VQ.fmt(k.workforce.onSite), label: 'Workforce on site',
        delta: { text: `of ${VQ.fmt(k.workforce.planned)} planned · ${k.workforce.pct}%`, good: k.workforce.pct >= 95 }, go: 'c-workforce/overview' },
      { icon: 'alert', bg: 'bg-crit', value: k.events.critical + k.events.high, label: 'Open critical and high events',
        delta: { value: `${k.events.critical} critical`, text: `· ${k.events.high} high · ${k.events.total} open in all`, good: false }, go: 'c-risks/register' },
    ], 'g5');
  };

  const mapCard = (layer, evs) => {
    return `<div class="card flush hm-map"><div class="card-h"><h3>Site plan</h3><div class="right">${UI.seg('hl', LAYERS, layer)}</div></div>`
      + VQ.Site.render(mapOptions(layer, evs)) + `</div>`;
  };

  const feedRow = e => {
    const st = S.eventStatus(e.id), ev0 = e.evidence && e.evidence[0];
    return `<div class="hm-ev" data-go="c-event/${e.id}/overview" style="--sev:${SEV_VAR[e.sev]}">
      <div class="th">${ev0 ? U.thumb(ev0.file, e.short) : ''}${I(D.domainIcon[e.domain] || 'alert')}</div>
      <div style="min-width:0"><div class="t">${esc(e.title)}</div>
        <div class="s">${e.id} · ${esc(e.where)}</div>
        <div class="s">${esc(e.source.label)}${e.conf ? ` · <b class="ink">${e.conf}%</b> confidence` : ''}</div></div>
      <div class="m"><b>${when(e.detectedAt)}</b>${U.sevPill(e.sev)}${U.statusPill(st)}</div></div>`;
  };
  const feedCard = (evs, hz) => {
    const shown = hz && hz !== 'all' ? evs.filter(e => e.loc.site === hz || (hz === 'podium' && e.loc.site === 'ramp')) : evs;
    const filter = hz && hz !== 'all' ? `<span class="hm-filter" data-set="hz=all" data-tip="Show every zone">${esc(zoneName(hz))}${I('x')}</span>` : '';
    const body = shown.length ? `<div class="hm-feed" style="max-height:${filter ? 418 : 432}px">${shown.map(feedRow).join('')}</div>`
      : `<p class="t2 small" style="margin:6px 0 0">No open events in ${esc(zoneName(hz))}. Its cameras and sensors are reporting normally.</p>`;
    return UI.card(`Live intelligence feed`, body, { right: `${filter}<span class="small t2">${shown.length} open</span>${UI.viewAll('c-risks/register')}` });
  };

  /* the five connected scenarios, each opening its first journey screen */
  const scenarios = () => {
    const l12 = S.l12(), po = D.pos.find(p => p.id === 'PO-214'), tc = D.equipment.find(e => e.id === 'TC-02'), k = S.kpis();
    const ev = id => D.event(id);
    const rows = [
      { n: 1, ev: 'EV-01', title: 'Schedule delay', img: 'cx-tower-b.jpg', go: 'c-event/EV-01/overview',
        text: `L12 slab pour forecast ${D.fmtDate(l12.pourDate, 'w')}, ${l12.slipDays} days after the ${D.fmtDate(l12.baseline)} baseline.` },
      { n: 2, ev: 'EV-02', title: 'Work at height', img: 'cx-slab-edge.jpg', go: 'c-event/EV-02/evidence',
        text: `${ev('EV-02').short}, ${ev('EV-02').where}. Detected ${when(ev('EV-02').detectedAt)}, ${ev('EV-02').conf}% confidence.` },
      { n: 3, ev: 'EV-03', title: 'Rebar spacing deviation', img: 'cx-rebar-closeup.jpg', go: 'c-event/EV-03/evidence',
        text: `Top mat in bay ${ev('EV-03').loc.bay} wider than drawing (visual estimate, ${ev('EV-03').conf}%). Hold point before the pour.` },
      { n: 4, ev: 'EV-04', title: 'Rebar supply', img: 'cx-steel-truck.jpg', go: 'c-materials/deliveries',
        text: `PO-214: ${po.outstanding} t outstanding, ${po.daysLate} days late. SteelCo ETA ${D.fmtDT(po.eta, 'w')}.` },
      { n: 5, ev: 'EV-05', title: 'Crane downtime', img: 'cx-crane-slew.jpg', go: 'c-equipment/crane',
        text: `TC-02 down since ${D.fmtDT(tc.downSince, 'w')}. Tower B lifts at ${k.equipment.liftsB.now} of ${k.equipment.liftsB.plan} a day.` },
    ];
    return UI.card('Five connected scenarios on Tower B Level 12', `<div class="hm-scn">${rows.map(r => `<div data-go="${r.go}">
        <div class="ph">${U.thumb(r.img, r.title)}<span>${r.n} · ${r.ev}</span></div>
        <div class="bd"><b>${r.title}</b><div class="k">${esc(r.text)}</div>
          <div class="f">${U.statusPill(S.eventStatus(r.ev))}<span>Open ${I('arrow')}</span></div></div></div>`).join('')}</div>`,
    { icon: 'link', right: `<span class="small t2">One slab, one data set: each scenario feeds the same forecast</span>` });
  };

  const buildingCard = sel => {
    const layer = VQ.state.stk || 'structure';
    const stack = VQ.Bim.stack({ h: 330, layer, current: { B: 12, C: 10 }, highlight: { bid: sel.bid, level: sel.level }, legendBelow: true,
      click: (bid, lv) => `data-go="sel:bid=${bid},level=${lv}@c-site/floor"` });
    const rows = D.buildings.map(b => {
      const behind = b.planned - b.actual > 3;
      return `<div data-go="sel:bid=${b.bid}@c-site/building" data-tip="Open ${esc(b.name)} in the Site Explorer">
        <div class="r1"><b>${esc(b.name)}</b><span><b class="ink">${b.actual}%</b> · plan ${b.planned}%</span></div>
        <div class="hm-bar"><i class="${behind ? 'behind' : ''}" style="width:${b.actual}%"></i><em style="left:calc(${b.planned}% - 1px)"></em></div>
        <div class="r2">${esc(b.stage)}</div></div>`;
    }).join('');
    const seg = UI.seg('stk', [['structure', 'Structure'], ['mep', 'MEP'], ['facade', 'Facade'], ['finishes', 'Finishes']], layer);
    return UI.card('Building progress', `<div class="grid" style="grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);margin:0;gap:18px">${stack}<div class="hm-bld">${rows}
      <div class="card-note" style="cursor:default;padding:0;margin:0">Bar: actual. Black tick: planned to date. Click a level cell to open its floor plan.</div></div></div>`,
    { right: `${seg}${UI.viewAll('c-progress/towers')}` });
  };

  const milestoneCard = k => {
    const rows = k.milestones.map(m => `<div data-do="ent|${m.id}"><div style="min-width:0"><b>${esc(m.name)}</b></div>
      <div class="num sub">${shortDate(m.bl)}</div><div class="num">${shortDate(m.fc)}</div><div class="num hm-late ${lateTone(m.late)}">${lateText(m.late)}</div></div>`).join('');
    const done = D.milestones.filter(m => m.status === 'Achieved');
    return UI.card('Milestone outlook', `<div class="hm-rows hm-ms"><div class="hd"><div>Milestone</div><div class="num">Baseline</div><div class="num">Forecast</div><div class="num">Late</div></div>${rows}</div>
      <div class="card-note mt">${done.map(m => `${esc(m.name)} on ${D.fmtDate(m.actual, 'y')}`).join('; ')}. Forecasts follow the live L12 recovery: ${S.forecast().recovered} of ${D.l12.slipDays} days recovered so far.</div>
      <div class="small b ink" style="margin:12px 0 4px">Slip already in the completion forecast · ${D.project.priorSlipDays} days</div>
      <div class="hm-rows">${D.project.priorSlip.map(x => `<div style="grid-template-columns:minmax(0,1fr) 44px;cursor:default"><div><b>${esc(x.title)}</b><div class="sub">${esc(x.text)}</div></div>
        <div class="num"><b>${x.days} d</b></div></div>`).join('')}</div>`,
    { right: UI.viewAll('c-progress/sequence') });
  };

  const EQ_TONE = { Working: 'good', Down: 'crit', Restricted: 'warn', Standby: 'gray', 'On call': 'gray' };
  const equipmentCard = k => {
    const ids = ['TC-01', 'TC-02', 'TC-03', 'PH-A', 'PH-B', 'PH-C', 'CP-01', 'CP-02', 'MC-50'];
    const tcFixed = ['Completed', 'Verified'].includes(S.int('INT-13').status);
    const rows = ids.map(id => {
      const e = D.equipment.find(x => x.id === id);
      const status = id === 'TC-02' && tcFixed ? 'Working' : id === 'MC-50' && S.isActive('INT-05') ? 'Mobilising' : e.status;
      const note = id === 'TC-02' && !tcFixed ? `${e.fault.split(' (')[0]} · part ETA ${D.fmtDT(e.partEta)}` : e.note ? e.note.split('. ')[0] : e.capacity;
      return `<div data-do="ent|${id}"><b>${id}</b><div style="min-width:0"><div class="sub" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis" data-tip="${esc(e.name)}">${esc(note)}</div></div>
        <div>${UI.pill(status, EQ_TONE[status] || 'info')}</div><div class="num sub">${e.util}%</div></div>`;
    }).join('');
    return UI.card('Crane and equipment availability', `<div class="hm-stats" style="margin-bottom:6px">
        <div data-go="c-equipment/fleet"><div class="v ${k.equipment.cranesUp < k.equipment.cranes ? 'crit' : ''}">${k.equipment.cranesUp} of ${k.equipment.cranes}</div><div class="l">Tower cranes working</div></div>
        <div data-go="c-equipment/crane"><div class="v ${k.equipment.liftsB.now < k.equipment.liftsB.plan ? 'warn' : ''}">${k.equipment.liftsB.now} / ${k.equipment.liftsB.plan}</div><div class="l">Tower B lifts a day, now / plan</div></div>
        <div data-go="c-equipment/maintenance"><div class="v">${D.workOrders.filter(w => !/^Closed/.test(w.status)).length}</div><div class="l">Open work orders</div></div></div>
      <div class="hm-rows hm-eq">${rows}</div>`, { right: UI.viewAll('c-equipment/fleet') });
  };

  const materialsCard = k => {
    const po = D.pos.find(p => p.id === 'PO-214'), avail = k.materials.po214.available;
    const delivered = po.delivered, alt = S.int('INT-04');
    const watch = D.materials.filter(m => ['Critical', 'Watch'].includes(m.status) && m.id !== 'MAT-REBAR');
    return UI.card('Critical materials', `<div class="hm-po" data-go="c-materials/deliveries">
        <div class="row between" style="gap:8px"><b class="ink">PO-214 · Fe550D rebar · ${esc(D.name(po.supplier))}</b>${UI.pill(po.status, 'high')}</div>
        <div class="stack" data-tip="${delivered} t delivered · ${po.outstanding} t outstanding"><i style="width:${delivered / po.qty * 100}%;background:var(--blue)"></i>
          <i style="width:${po.outstanding / po.qty * 100}%;background:repeating-linear-gradient(45deg,var(--crit) 0 3px,#f6b6b3 3px 6px)"></i></div>
        <div class="row between small t2"><span><b class="ink">${delivered} t</b> of ${po.qty} t delivered</span><span><b class="ink">${po.outstanding} t</b> due ${D.fmtDate(po.due)}, ETA ${D.fmtDT(po.eta)}</span></div>
      </div>
      <div class="hm-rows hm-alloc mt">${po.alloc.map(a => `<div data-do="ent|${a.act}"><span>${esc(a.what)}</span><span class="num"><b>${a.t} t</b></span></div>`).join('')}</div>
      <div class="card-note mt">${esc(alt.title)}: ${U.statusPill(alt.status)}${avail ? ` · ${avail} t now available to the L12 top mat` : ''}</div>
      ${watch.length ? `<div class="hm-rows" style="margin-top:6px">${watch.map(m => `<div data-do="ent|${m.id}" style="grid-template-columns:minmax(0,1fr) auto"><span>${esc(m.name)}</span>${UI.pill(m.status, 'medium')}</div>`).join('')}</div>` : ''}`,
    { right: UI.viewAll('c-materials/inventory') });
  };

  const safetyQualityCard = k => {
    const weekly = D.obsByWeek(o => o.domain === 'Safety');
    const labels = D.obsWeeks.map(w => D.fmtDate(w));
    const stat = (v, l, go, tone) => `<div data-go="${go}"><div class="v ${tone || ''}">${v}</div><div class="l">${l}</div></div>`;
    return UI.card('Safety and quality', `<div class="hm-stats">
        ${stat(k.safety.critical, 'Critical safety event open', 'c-event/EV-02/overview', k.safety.critical ? 'crit' : '')}
        ${stat(k.safety.open, 'Open safety events', 'c-safety/events', k.safety.open ? 'warn' : '')}
        ${stat(k.safety.obs7d, 'Safety observations, 7 days', 'c-safety/overview')}
        ${stat(k.quality.holdPointsPending, 'Hold points pending', 'c-quality/inspections', k.quality.holdPointsPending ? 'warn' : '')}
        ${stat(k.quality.openNcrs, 'Open NCRs', 'c-quality/ncr', k.quality.openNcrs ? 'warn' : '')}
        ${stat(k.quality.open, 'Open quality events', 'c-quality/overview')}</div>
      <div class="small b ink" style="margin:12px 0 2px">Safety observations closed per week</div>
      ${C.bars({ labels, h: 120, unit: 'observations', series: [{ name: 'Safety observations', data: weekly, color: 'var(--serious)' }] })}`,
    { right: UI.viewAll('c-safety/overview') });
  };

  VQ.screen('c-home', {
    ws: 'construction',
    title: 'Project Command Center',
    sub: () => `${esc(D.project.name)} · ${esc(D.project.locality)}, ${esc(D.project.city)} · ${esc(D.project.client)} · BAC ${U.cr(D.project.bacCr)}`,
    headRight: () => { const c = D.camStats;
      return `<span class="row small t2" style="gap:6px"><i class="dot" style="background:var(--good)"></i>${c.online} of ${c.total} cameras live · drone survey ${D.fmtDate(c.droneLast, 'w')} · ${D.now.weather.cond}, ${D.now.weather.tempC}°C</span>`
        + UI.btn('Open Site Explorer', { icon: 'mappin', go: 'c-site/site' }); },
    views: { main: { render: () => {
      const k = S.kpis(), evs = S.activeEvents(), sel = S.sel();
      const layer = VQ.state.hl || 'alerts', hz = VQ.state.hz;
      return `<div class="hm">${kpiStrip(k)}
        <div class="grid g-5-3">${mapCard(layer, evs)}${feedCard(evs, hz)}</div>
        ${scenarios()}
        <div class="grid g-5-3 mt">${buildingCard(sel)}${milestoneCard(k)}</div>
        <div class="grid g3">${equipmentCard(k)}${materialsCard(k)}${safetyQualityCard(k)}</div></div>`;
    } } },
  });
})();

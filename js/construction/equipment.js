/* =========================================================
   VizionIQ for Construction · Equipment (c-equipment)
   fleet        every machine on the site plan, its status, availability, utilisation and idle time
                over the last 14 days, and when its next service or examination falls due.
   crane        Scenario 5: TC-02 down since 09 Dec 14:10. Downtime timeline, Tower B lifts per day,
                crane reach, the work it holds up (dependency graph) and the two alternative lift
                sources, whose status changes move the live forecast.
   maintenance  work orders, statutory examinations and load-test certificates, service intervals,
                and the equipment-related safety events (EV-06, EV-14).
   Equipment records are about machines, not the people operating them.
   ========================================================= */
(() => {
  const D = VQ.cx, U = VQ.cxu, UI = VQ.UI, C = VQ.C, I = VQ.I, esc = VQ.esc;
  const S = () => VQ.cxs;

  if (!document.getElementById('css-eq')) {
    const s = document.createElement('style'); s.id = 'css-eq';
    s.textContent = `
.eq-col { display: grid; gap: 12px; align-content: start; } .eq-col > .card { margin: 0; }
.eq-status { display: grid; grid-template-columns: 1fr; gap: 0; }
.eq-st { display: grid; grid-template-columns: 12px 1fr auto; gap: 10px; align-items: start; padding: 8px 0; border-bottom: 1px solid var(--line-2); }
.eq-st:last-child { border-bottom: 0; }
.eq-st > i { width: 10px; height: 10px; border-radius: 50%; margin-top: 4px; }
.eq-st b { font-size: 13px; color: var(--ink); } .eq-st em { font-style: normal; font-weight: 800; font-size: 15px; color: var(--ink); }
.eq-st .cx-chips { margin-top: 5px; }
.eq-id { font-weight: 700; color: var(--ink); white-space: nowrap; } .eq-id small { display: block; font-weight: 500; color: var(--muted); font-size: 11px; white-space: normal; }
.eq-util { display: flex; align-items: center; gap: 8px; white-space: nowrap; } .eq-util b { min-width: 34px; text-align: right; font-variant-numeric: tabular-nums; }
.eq-due { white-space: nowrap; } .eq-due small { display: block; color: var(--muted); font-size: 11px; white-space: normal; }
.eq-due.over { color: var(--crit-ink); font-weight: 700; } .eq-due.soon { color: var(--warn-ink); font-weight: 700; }
.eq-head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 10px; }
.eq-head h4 { margin: 0; font-size: 16px; color: var(--ink); } .eq-head .grow { flex: 1; }
.eq-facts { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-bottom: 6px; }
.eq-facts > div { border: 1px solid var(--line); border-radius: 8px; padding: 8px 10px; min-width: 0; }
.eq-facts .k { font-size: 11px; color: var(--text-2); text-transform: uppercase; letter-spacing: .3px; font-weight: 600; }
.eq-facts .v { font-size: 15px; font-weight: 800; color: var(--ink); margin-top: 2px; } .eq-facts .v.crit { color: var(--crit-ink); }
.eq-facts .s { font-size: 11.5px; color: var(--text-2); margin-top: 1px; }
.eq-strip svg text { font-size: 11px; fill: var(--text-2); } .eq-strip svg text.t { font-weight: 700; fill: var(--ink); }
.eq-strip svg text.d { font-size: 10px; fill: var(--muted); }
.eq-cap { display: flex; height: 26px; border-radius: 6px; overflow: hidden; background: var(--line-2); margin: 6px 0 6px; }
.eq-cap > div { display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; color: #fff; white-space: nowrap; overflow: hidden; min-width: 0; }
.eq-cap .base { background: var(--s1); } .eq-cap .night { background: var(--violet); } .eq-cap .mc { background: var(--teal, #0f8f86); }
.eq-cap .tc02 { background: var(--good); }
.eq-cap .gap { background: repeating-linear-gradient(135deg, var(--crit-bg), var(--crit-bg) 5px, #fff 5px, #fff 10px); color: var(--crit-ink); }
.eq-cap .opt { opacity: .35; }
.eq-capkey { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 11.5px; color: var(--text-2); }
.eq-capkey i { display: inline-block; width: 12px; height: 8px; border-radius: 2px; margin-right: 5px; vertical-align: middle; }
.eq-opt { border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px 4px; margin-bottom: 10px; }
.eq-opt.on { border-color: var(--good); background: linear-gradient(0deg, #fff, var(--good-bg)); }
.eq-opt .top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.eq-opt .top b { font-size: 13.5px; color: var(--ink); } .eq-opt .top .grow { flex: 1; }
.eq-opt p { margin: 4px 0 0; font-size: 12px; color: var(--text-2); line-height: 1.45; }
.eq-opt .eff { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0 0; }
.eq-opt .cx-row { border-top: 1px solid var(--line-2); margin-top: 8px; }
.eq-key { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 11.5px; color: var(--text-2); margin-top: 8px; }
.eq-key i { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 5px; vertical-align: middle; }
.eq-key i.ring { background: none !important; border: 1.5px dashed var(--muted); width: 10px; height: 10px; }
.eq-cause { display: grid; grid-template-columns: minmax(0, 1fr) 120px 36px; gap: 10px; align-items: center; padding: 4px 0; font-size: 12px; }
.eq-cause b { color: var(--ink); font-weight: 600; } .eq-cause em { font-style: normal; text-align: right; font-weight: 700; color: var(--ink); }
.eq-due-list .cx-row { padding: 6px 0; align-items: center; } .eq-due-list time { flex: none; width: 92px; font-weight: 700; color: var(--ink); font-size: 12px; }
.eq-fc { display: grid; grid-template-columns: minmax(150px, 1fr) auto auto; gap: 0 16px; font-size: 12.5px; }
.eq-fc > div { padding: 7px 0; border-bottom: 1px solid var(--line-2); } .eq-fc > div:nth-last-child(-n+3) { border-bottom: 0; }
.eq-fc .h { font-size: 11px; color: var(--text-2); text-transform: uppercase; letter-spacing: .3px; font-weight: 600; padding-top: 0; }
.eq-fc .r { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; } .eq-fc .live { font-weight: 800; color: var(--ink); }
.eq-fc .live.better { color: var(--good-ink); }
.eq-svc { display: grid; grid-template-columns: 74px 1fr 92px; gap: 10px; align-items: center; padding: 6px 0; font-size: 12px; cursor: pointer; }
.eq-svc:hover b { color: var(--blue); } .eq-svc b { color: var(--ink); } .eq-svc em { font-style: normal; text-align: right; color: var(--text-2); white-space: nowrap; }
.eq-svc em.over { color: var(--crit-ink); font-weight: 700; }
.eq-frames { display: grid; grid-template-columns: 1fr; gap: 10px; }
.eq-cap-note { font-size: 11.5px; color: var(--text-2); margin-top: 4px; }
`;
    document.head.appendChild(s);
  }

  /* ---------- shared lookups ---------- */
  const eq = id => D.equipment.find(e => e.id === id);
  const TC02 = eq('TC-02'), TC01 = eq('TC-01'), MC50 = eq('MC-50');
  const DONE = ['Completed', 'Verified'];
  const active = id => S().isActive(id);
  const done = id => DONE.includes(S().int(id).status);
  const zoneName = e => e.id === 'MC-50' && !active('INT-05') ? 'Not on site (Craneworks yard)' : ((VQ.Site.Z[e.zone] || {}).long || e.zone);
  const KIND_ICON = { 'Tower crane': 'crane', 'Mobile crane': 'crane', 'Concrete pump': 'pump', Hoist: 'hoist', Excavator: 'excavator',
    Telehandler: 'truck', Forklift: 'truck' };
  const SHIFT_H = 10; /* day shift 08:00–18:00, Mon–Sat */
  const sunday = i => new Date(D.days14[i] + 'T00:00:00Z').getUTCDay() === 0;
  const hoursBetween = (a, b) => Math.round((D.days(a, b) * 24 + (+b.slice(11, 13) + +b.slice(14, 16) / 60) - (+a.slice(11, 13) + +a.slice(14, 16) / 60)) * 10) / 10;
  const downHours = () => Math.round(hoursBetween(TC02.downSince, D.now.iso));

  /* live status: the repair, the PH-B load-cell check and the MC-50 hire are interventions, so the status follows them */
  const liveStatus = e => {
    if (e.id === 'TC-02') return done('INT-13') ? 'Working' : 'Down';
    if (e.id === 'PH-B') return done('INT-22') ? 'Working' : 'Restricted';
    if (e.id === 'MC-50') return active('INT-05') ? 'Mobilised' : 'On call';
    return e.status;
  };
  const ST_TONE = { Working: 'good', Down: 'crit', Restricted: 'warn', Standby: 'gray', 'On call': 'gray', Mobilised: 'violet' };
  const ST_COLOR = { good: 'var(--good)', crit: 'var(--crit)', warn: 'var(--warn)', gray: 'var(--muted)', violet: 'var(--violet)' };
  const stPill = e => { const st = liveStatus(e); return UI.pill(st, ST_TONE[st] || 'gray'); };

  /* availability over the 14 days: share of clock hours the machine was fit to work. Only TC-02 lost time to a breakdown */
  const availability = e => {
    if (e.id === 'MC-50') return null;
    if (e.id === 'TC-02' && !done('INT-13')) return Math.round((14 * 24 - downHours()) / (14 * 24) * 100);
    return 100;
  };
  /* idle time: day-shift hours the machine was available but not working, averaged over working days (Mon–Sat, not down) */
  const idleSeries = e => e.utilSeries.map((u, i) => {
    if (sunday(i)) return null;
    if (e.id === 'TC-02' && i >= 12) return null; /* down all day on 10 and 11 Dec */
    return Math.round(SHIFT_H * (1 - u / 100) * 10) / 10;
  });
  const avg = arr => { const v = arr.filter(x => x != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 : null; };
  const avgUtil = e => avg(e.utilSeries.filter((_, i) => !sunday(i)));

  /* maintenance register: service intervals, statutory thorough examinations and load-test certificates.
     data.js holds the work orders and the inspections the scenario uses; the routine register entries live here.
     svc: hours run since the last service and the interval; exam: next thorough examination; cert: load-test certificate valid to. */
  const MAINT = {
    'TC-01': { svc: [412, 500], svcDue: '2026-12-19', exam: '2027-03-02', cert: ['LT-TC01-0926', '2027-09-01'] },
    'TC-02': { svc: [596, 500], svcDue: '2026-11-21', exam: 'INS-TC02-TE', cert: ['LT-TC02-0926', '2027-09-13'], wo: 'WO-79',
      note: 'WO-79 500-hour service deferred 18 days; overdue when the motor failed. Thorough examination required after the repair.' },
    'TC-03': { svc: [338, 500], svcDue: '2026-12-23', exam: '2027-02-10', cert: ['LT-TC03-0826', '2027-08-09'] },
    'CP-01': { svc: [180, 250], svcDue: '2026-12-21', exam: '2027-01-08', cert: null, note: 'Boom inspection held by Prime RMC.' },
    'CP-02': { svc: [96, 250], svcDue: '2027-01-12', exam: '2026-12-15', cert: null, note: 'Delivery-line pressure test before the L12 pour.' },
    'PH-A': { svc: [140, 250], svcDue: '2026-12-26', exam: '2027-01-20', cert: ['LT-PHA-0726', '2027-07-19'] },
    'PH-B': { svc: [188, 250], svcDue: '2026-12-20', exam: 'INS-PHB-WK', cert: ['LT-PHB-0726', '2027-07-19'], wo: 'WO-85',
      note: 'Load cell to be checked under WO-85 after the overload trip.' },
    'PH-C': { svc: [122, 250], svcDue: '2026-12-29', exam: '2027-01-20', cert: ['LT-PHC-0826', '2027-08-02'] },
    'EX-07': { svc: [42, 500], svcDue: '2027-01-10', exam: null, cert: null, wo: 'WO-83' },
    'MC-50': { svc: null, svcDue: null, exam: null, cert: ['Craneworks LT-MC50-1026', '2027-10-04'], note: 'Certificate checked at the gate on mobilisation.' },
    'TH-01': { svc: [210, 250], svcDue: '2026-12-28', exam: '2027-02-02', cert: ['LT-TH01-0226', '2027-02-01'] },
    'FL-01': { svc: [150, 250], svcDue: '2027-01-05', exam: '2027-03-15', cert: null },
    'FL-02': { svc: [236, 250], svcDue: '2026-12-16', exam: '2027-03-15', cert: null },
  };
  const examOf = e => { const m = MAINT[e.id] || {}; return m.exam && D.get(m.exam) ? D.get(m.exam) : null; };
  /* next due item for the fleet table: the nearest of service and examination */
  const nextDue = e => {
    const m = MAINT[e.id] || {};
    if (e.id === 'TC-02' && !done('INT-13')) return { cls: 'over', text: 'Service overdue', sub: `WO-79 · since ${D.fmtDate(m.svcDue)}` };
    const ins = examOf(e);
    const items = [];
    if (m.svcDue) items.push({ d: m.svcDue, what: `${m.svc[1]}-hour service` });
    if (ins && ins.result !== 'Pass') items.push({ d: (ins.scheduled || '').slice(0, 10), what: ins.title });
    else if (ins) items.push({ d: D.addDays(ins.done.slice(0, 10), 7), what: 'Weekly hoist check' });
    else if (m.exam) items.push({ d: m.exam, what: e.kind === 'Concrete pump' && e.id === 'CP-02' ? 'Line pressure test' : 'Thorough examination' });
    if (!items.length) return { cls: '', text: e.id === 'MC-50' ? 'On mobilisation' : '–', sub: e.id === 'MC-50' ? 'Certificate check' : '' };
    items.sort((a, b) => a.d < b.d ? -1 : 1);
    const n = D.days(D.now.date, items[0].d);
    return { cls: n < 0 ? 'over' : n <= 7 ? 'soon' : '', text: n < 0 ? `${-n} d overdue` : n === 0 ? 'Today' : `${D.fmtDate(items[0].d)} · ${n} d`, sub: items[0].what };
  };

  /* equipment layer statuses for the site plan, following the live state */
  const equipMap = o => {
    o = o || {};
    const m = {};
    D.equipment.filter(e => VQ.Site.POINTS[e.id]).forEach(e => {
      const st = liveStatus(e), tone = ST_TONE[st] || 'gray';
      m[e.id] = { tone, label: `${st}${e.util ? ` · ${e.util}% utilised today` : ''}` };
    });
    if (!done('INT-13')) {
      m['TC-02'].pulse = true;
      m['TC-02'].label = `Down since ${D.fmtDT(TC02.downSince)} · ${downHours()} h`;
      if (o.callout !== false) m['TC-02'].callout = { title: `TC-02 down · ${downHours()} h`, lines: [`${TC02.wo} · motor ETA ${D.fmtDT(TC02.partEta)}`], icon: 'wrench' };
    }
    m['MC-50'].show = o.mc50 || active('INT-05');
    if (active('INT-02')) m['TC-01'].label = 'Working · night shift lifts for Tower B north (INT-02)';
    return m;
  };

  /* =========================================================
     FLEET
     ========================================================= */
  const fleetStatus = () => {
    const groups = {};
    D.equipment.forEach(e => { const st = liveStatus(e); (groups[st] = groups[st] || []).push(e.id); });
    const order = ['Down', 'Restricted', 'Working', 'Mobilised', 'Standby', 'On call'];
    return `<div class="eq-status">${order.filter(k => groups[k]).map(k => `<div class="eq-st"><i style="background:${ST_COLOR[ST_TONE[k]]}"></i>
      <div><b>${k}</b>${U.chips(groups[k], { short: 1 })}</div><em>${groups[k].length}</em></div>`).join('')}</div>`;
  };

  const fleetTable = () => {
    const rows = D.equipment.map(e => {
      const util = liveStatus(e) === 'Down' ? 0 : e.util, av = availability(e), idle = avg(idleSeries(e)), due = nextDue(e);
      return {
        go: `ent:${e.id}`,
        id: `<div class="row" style="gap:8px"><span class="li-ic tone-${ST_TONE[liveStatus(e)] === 'crit' ? 'crit' : 'info'}" style="flex:none">${I(KIND_ICON[e.kind] || 'gear')}</span>`
          + `<div class="eq-id">${e.id}<small>${esc(e.kind)} · ${esc(e.capacity)}</small></div></div>`,
        loc: esc(zoneName(e)),
        st: stPill(e) + (e.id === 'TC-02' && !done('INT-13') ? `<div class="small t2" style="margin-top:3px">${downHours()} h · ${TC02.wo}</div>` : ''),
        av: av == null ? '<span class="muted">On call</span>' : `<b class="${av < 95 ? 'cx-od' : ''}">${av}%</b>`,
        util: e.id === 'MC-50' && !active('INT-05') ? '<span class="muted">Not hired</span>'
          : `<div class="eq-util"><b>${util}%</b>${C.spark(e.utilSeries, liveStatus(e) === 'Down' ? 'var(--crit)' : 'var(--s1)', 78, 22)}</div>`,
        idle: e.kind === 'Concrete pump' ? '<span class="muted">Per pour</span>' : idle == null || e.id === 'MC-50' ? '<span class="muted">–</span>' : `${idle} h`,
        due: `<div class="eq-due ${due.cls}">${due.text}${due.sub ? `<small>${esc(due.sub)}</small>` : ''}</div>`,
      };
    });
    return UI.table([
      { k: 'id', label: 'Equipment' }, { k: 'loc', label: 'Location' }, { k: 'st', label: 'Status' }, { k: 'av', label: 'Availability, 14 d', r: true },
      { k: 'util', label: 'Utilisation today · 14 d' }, { k: 'idle', label: 'Idle per day', r: true }, { k: 'due', label: 'Maintenance due' },
    ], rows);
  };

  const GROUPS = {
    cranes: { label: 'Tower cranes', ids: ['TC-01', 'TC-02', 'TC-03'] },
    hoists: { label: 'Hoists', ids: ['PH-A', 'PH-B', 'PH-C'] },
    plant: { label: 'Pumps & plant', ids: ['CP-01', 'EX-07', 'TH-01', 'FL-01', 'FL-02'] },
  };
  const utilChart = () => {
    const g = GROUPS[VQ.state.eqGroup] ? VQ.state.eqGroup : 'cranes';
    const series = GROUPS[g].ids.map(id => ({ name: id, data: eq(id).utilSeries }));
    return C.line({ labels: D.workforceSeries.labels, series, h: 262, unit: '%', yMax: 100, band: g === 'cranes' ? { from: 11, to: 13, label: 'TC-02 fault' } : null });
  };

  const idleBars = () => {
    const items = D.equipment.filter(e => e.id !== 'MC-50' && e.kind !== 'Concrete pump')
      .map(e => ({ label: e.id, value: avg(idleSeries(e)) || 0, go: `ent:${e.id}`, color: e.kind === 'Tower crane' ? 'var(--s1)' : 'var(--s3)',
        note: e.id === 'TC-02' ? 'Working days before the fault only' : `${avgUtil(e)}% average utilisation, Mon–Sat` }))
      .sort((a, b) => b.value - a.value);
    return C.hbars({ items: items.map(i => ({ ...i, text: `${i.value} h` })), max: SHIFT_H, unit: 'h a day' });
  };

  const fleet = () => {
    const down = D.equipment.filter(e => liveStatus(e) === 'Down').length;
    const lifts = S().outcome('OUT-01').value;
    const site = VQ.Site.render({ layer: 'equipment', h: 500, equip: equipMap(), note: 'Dashed circles are jib radii · click a machine for its record' });
    const right = UI.card('Fleet status', fleetStatus()
      + `<div class="card-note mt">${D.equipment.length} machines on the register: ${D.equipment.filter(e => e.status !== 'On call').length} on site, MC-50 on call from Craneworks.</div>`,
    { icon: 'crane' })
      + UI.insight('crane', down ? 'crit' : 'good', down ? `Tower B is lifting ${lifts} of ${TC02.liftsPlan} planned loads a day` : 'All tower cranes working',
        down ? `TC-02 has been down ${downHours()} h. Lifts go through TC-01's reach over the north half only.` : `TC-02 returned to service; Tower B back to ${lifts} lifts a day.`,
        'c-equipment/crane');
    return `<div class="grid g-2-1">${UI.card('Equipment on site', site, { icon: 'map', right: '<a data-go="c-site/site">Site Explorer</a>' })}<div class="eq-col">${right}</div></div>`
      + UI.card('Equipment register', fleetTable(), { icon: 'clipboard', right: '<span class="small t2">Availability over 14 days · idle = available day-shift hours not working</span>' })
      + `<div class="grid g-2-1 mt">${UI.card('Utilisation, last 14 days', utilChart(), { icon: 'trend',
        right: UI.seg('eqGroup', Object.entries(GROUPS).map(([k, g]) => [k, g.label]), GROUPS[VQ.state.eqGroup] ? VQ.state.eqGroup : 'cranes') })}`
      + UI.card('Idle time per working day', idleBars() + `<div class="card-note mt">Average over Mon–Sat, ${SHIFT_H}-hour day shift. Pumps are left out: they are called off per pour.</div>`,
        { icon: 'clock' }) + '</div>';
  };

  /* =========================================================
     CRANE TC-02
     ========================================================= */
  /* downtime timeline: fault → work order → motor dispatched → now → motor ETA → examination → return to service */
  const downStrip = () => {
    const wo = D.workOrders.find(w => w.id === TC02.wo), exam = D.get('INS-TC02-TE'), rep = S().int('INT-13');
    const dispatched = '2026-12-10T10:15'; /* INT-13 history: motor dispatched from Chennai */
    const marks = [
      { t: TC02.downSince, a: 'Fault SLW-HYD-12', b: '09 Dec 14:10 · crane isolated', tone: 'var(--crit)' },
      { t: wo.opened, a: `${wo.id} opened`, b: `${D.fmtDT(wo.opened)} · Craneworks`, tone: 'var(--ink)' },
      { t: dispatched, a: 'Motor dispatched', b: `${D.fmtDT(dispatched)} · Chennai depot`, tone: 'var(--ink)' },
      { t: D.now.iso, a: `Now · ${downHours()} h down`, b: D.fmtDT(D.now.iso), tone: 'var(--crit)', now: true },
      { t: TC02.partEta, a: 'Motor on site', b: `ETA ${D.fmtDT(TC02.partEta)}`, tone: 'var(--warn)' },
      { t: exam.scheduled, a: 'Thorough examination', b: `${exam.id} · ${D.fmtTime(exam.scheduled)}`, tone: 'var(--warn)' },
      { t: rep.due, a: 'Return to service', b: `${rep.id} target ${D.fmtDT(rep.due)}`, tone: done('INT-13') ? 'var(--good)' : 'var(--warn)' },
    ];
    const T0 = '2026-12-09T08:00', T1 = '2026-12-13T00:00', span = hoursBetween(T0, T1);
    const id = VQ.mount(el => {
      const W = Math.max(420, el.clientWidth), H = 208, mid = 108, pl = 10, pr = 10;
      const X = iso => pl + (W - pl - pr) * hoursBetween(T0, iso) / span;
      let g = '';
      /* day bands */
      for (let d = 0; d < 4; d++) {
        const day = D.addDays('2026-12-09', d), x0 = X(day + 'T00:00') < pl ? pl : X(day + 'T00:00'), x1 = X(D.addDays(day, 1) + 'T00:00');
        if (d) g += `<line x1="${X(day + 'T00:00')}" x2="${X(day + 'T00:00')}" y1="4" y2="${H - 2}" stroke="var(--grid)"/>`;
        g += `<text class="d" x="${(x0 + Math.min(x1, W - pr)) / 2}" y="12" text-anchor="middle">${D.fmtDate(day, 'w')}</text>`;
      }
      const xf = X(TC02.downSince), xn = X(D.now.iso), xr = X(rep.due);
      g += `<rect x="${pl}" y="${mid - 3}" width="${xf - pl}" height="6" rx="3" fill="var(--line)"/>`;
      g += `<rect x="${xf}" y="${mid - 7}" width="${xn - xf}" height="14" fill="var(--crit)" opacity=".85" data-tip="Down ${downHours()} h so far"/>`;
      g += `<defs><pattern id="eq-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">`
        + `<rect width="6" height="6" fill="var(--warn-bg)"/><line x1="0" y1="0" x2="0" y2="6" stroke="var(--warn)" stroke-width="2.4"/></pattern></defs>`;
      g += `<rect x="${xn}" y="${mid - 7}" width="${xr - xn}" height="14" fill="${done('INT-13') ? 'var(--good)' : 'url(#eq-hatch)'}" `
        + `data-tip="${done('INT-13') ? 'Repair completed' : 'Expected until return to service'}"/>`;
      g += `<rect x="${xr}" y="${mid - 3}" width="${Math.max(0, W - pr - xr)}" height="6" rx="3" fill="var(--good-bg)"/>`;
      /* labels: greedy placement into four tiers (two above, two below) so no two labels collide */
      const tiers = [mid - 30, mid + 50, mid - 66, mid + 84], used = tiers.map(() => []);
      marks.forEach(m => {
        const x = X(m.t), w = Math.max(m.a.length * 6.6, m.b.length * 5.9) + 6;
        let lx = VQ.clamp(x - w / 2, 2, W - w - 2);
        let k = tiers.findIndex((_, i) => !used[i].some(([a, b]) => lx < b + 6 && lx + w > a - 6));
        if (k < 0) k = 0;
        used[k].push([lx, lx + w]);
        const ty = tiers[k], above = ty < mid;
        g += `<line x1="${x}" x2="${x}" y1="${above ? ty + 18 : mid + 9}" y2="${above ? mid - 9 : ty - 13}" stroke="${m.tone}" stroke-width="1.2" opacity=".7"/>`;
        g += `<circle cx="${x}" cy="${mid}" r="${m.now ? 6 : 4.5}" fill="#fff" stroke="${m.tone}" stroke-width="2.4"/>`;
        g += `<text class="t" x="${lx}" y="${ty}" style="fill:${m.tone === 'var(--ink)' ? 'var(--ink)' : m.tone}">${esc(m.a)}</text>`;
        g += `<text x="${lx}" y="${ty + 13}">${esc(m.b)}</text>`;
      });
      el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${g}</svg>`;
    });
    return `<div class="chart eq-strip" data-m="${id}" style="min-height:208px"></div>`;
  };

  /* Tower B lift capacity today: TC-01 reach, plus the alternatives that are in effect, against the 36 planned */
  const liftCapacity = () => {
    const plan = TC02.liftsPlan, R = D.liftsB.restore;
    if (done('INT-13')) {
      return `<div class="eq-cap"><div class="tc02" style="width:100%">TC-02 back in service · ${plan} lifts a day</div></div>`;
    }
    const segs = [
      { cls: 'base', n: TC02.liftsNow, label: `TC-01 reach ${TC02.liftsNow}`, on: true },
      { cls: 'night', n: R.nightShiftTC01, label: `Night shift +${R.nightShiftTC01}`, on: active('INT-02') },
      { cls: 'mc', n: R.mc50, label: `MC-50 +${R.mc50}`, on: active('INT-05') },
    ];
    const got = segs.filter(s => s.on).reduce((a, s) => a + s.n, 0), gap = Math.max(0, plan - got);
    /* proposed sources are drawn faded after the gap so the bar still reads as "what we have now" */
    const on = segs.filter(s => s.on), off = segs.filter(s => !s.on);
    const bar = on.map(s => `<div class="${s.cls}" style="width:${s.n / plan * 100}%" data-tip="${esc(s.label)} lifts a day">${s.label}</div>`).join('')
      + (gap ? `<div class="gap" style="width:${gap / plan * 100}%" data-tip="Shortfall against the lift plan">Short ${gap}</div>` : '');
    return `<div class="eq-cap">${bar}</div>
      <div class="eq-capkey"><span><i style="background:var(--s1)"></i>TC-01 reach, day shift</span>
      <span><i style="background:var(--violet)"></i>TC-01 night shift ${active('INT-02') ? '(in effect)' : '(proposed)'}</span>
      <span><i style="background:var(--teal, #0f8f86)"></i>MC-50 ${active('INT-05') ? '(in effect)' : '(proposed)'}</span></div>
      ${off.length ? `<div class="eq-cap-note">Not yet in effect: ${off.map(s => s.label).join(', ')} lifts a day.</div>` : ''}`;
  };

  const liftChart = () => C.line({
    labels: D.workforceSeries.labels, h: 236, unit: 'lifts', yMax: 40,
    series: [{ name: 'Planned', data: D.liftsB.planned, dash: true }, { name: 'Actual', data: D.liftsB.actual, area: true }],
    band: { from: 11, to: 13, label: 'TC-02 down' },
  });

  const impactDag = () => {
    const l = S().l12(), f = S().forecast();
    const nodes = [
      { id: 'TC-02', label: done('INT-13') ? 'TC-02 repaired' : 'TC-02 down', sub: `${TC02.wo} · ${done('INT-13') ? 'returned to service' : downHours() + ' h'}`,
        icon: 'crane', tone: done('INT-13') ? 'good' : 'crit', do: 'ent|TC-02' },
      { id: 'i-rebar', label: 'L12 rebar lifts', sub: `${S().outcome('OUT-01').value} of ${TC02.liftsPlan} lifts a day`, icon: 'rebar',
        tone: S().outcome('OUT-01').value >= TC02.liftsPlan ? 'good' : 'crit', do: 'ent|ACT-B12-SLAB' },
      { id: 'i-form', label: 'L12 formwork to L13', sub: 'South-bay sets cannot be lifted', icon: 'slab', tone: 'warn', do: 'ent|ACT-B13-SLAB' },
      { id: 'i-cage', label: 'L13 column cages', sub: 'Waiting in Yard 1', icon: 'rebar', tone: 'warn', do: 'ent|ACT-B13-COL' },
      { id: 'i-mep', label: 'Tower B MEP risers', sub: 'Material moved to hoist PH-B', icon: 'hoist', tone: 'warn', do: 'ent|PH-B' },
      { id: 'EV-14', label: 'PH-B overload trip', sub: 'EV-14 · 07:55 today', icon: 'alert', tone: 'warn', do: 'event|EV-14' },
      { id: 'MS-B12', label: 'L12 slab cast', sub: `Forecast ${D.fmtDate(l.pourDate, 'w')} · plan ${D.fmtDate(l.baseline)}`, icon: 'diamond', tone: 'crit', do: 'ent|MS-B12' },
      { id: 'MS-B-TOP', label: 'Tower B topped out', sub: `Forecast ${D.fmtDate(S().msFc('MS-B-TOP'), 'y')}`, icon: 'diamond', tone: 'crit', do: 'ent|MS-B-TOP' },
      { id: 'MS-HANDOVER', label: 'Handover', sub: `Forecast ${D.fmtDate(f.completion, 'y')}`, icon: 'flag', tone: 'crit', do: 'ent|MS-HANDOVER' },
    ];
    const edges = [
      { from: 'TC-02', to: 'i-rebar', label: 'lifts' }, { from: 'TC-02', to: 'i-form' }, { from: 'TC-02', to: 'i-cage' }, { from: 'TC-02', to: 'i-mep' },
      { from: 'i-mep', to: 'EV-14', label: 'overload' }, { from: 'i-rebar', to: 'MS-B12', label: 'top mat' }, { from: 'MS-B12', to: 'MS-B-TOP' },
      { from: 'i-form', to: 'MS-B-TOP' }, { from: 'i-cage', to: 'MS-B-TOP' }, { from: 'MS-B-TOP', to: 'MS-HANDOVER' },
    ];
    return VQ.Viz.dag({ nodes, edges, nodeW: 196 });
  };

  /* alternative lift sources and the repair, each a real intervention */
  const OPTIONS = [
    { int: 'INT-02', title: 'TC-01 night-shift lifts', adds: D.liftsB.restore.nightShiftTC01, icon: 'moon',
      text: 'TC-01 works a night shift for 6 nights on the north half of Tower B. Needs a night lift plan, lighting and the suspended-load controls in HZ-07.' },
    { int: 'INT-05', title: 'MC-50 mobile crane, 3 days', adds: D.liftsB.restore.mc50, icon: 'crane',
      text: `MC-50 sets up on the staging pad north of Tower B and lifts to the north face. ₹${MC50.hireLakhPerDay} lakh a day; Craneworks mobilises within 12 hours.` },
    { int: 'INT-13', title: `Repair TC-02 (${TC02.wo})`, adds: null, icon: 'wrench',
      text: `Fit the new slewing motor (ETA ${D.fmtDT(TC02.partEta)}), test, then thorough examination INS-TC02-TE before return to service.` },
  ];
  const optionCard = o => {
    const i = S().int(o.int), on = S().isActive(o.int);
    const eff = [
      o.adds ? UI.pill(`+${o.adds} lifts a day`, 'info') : UI.pill(`Back to ${TC02.liftsPlan} lifts a day on completion`, 'info'),
      i.recoversDays ? UI.pill(`Recovers ${i.recoversDays} day on the critical path`, 'good') : '',
    ].join('');
    return `<div class="eq-opt ${on ? 'on' : ''}"><div class="top"><span style="color:var(--blue);display:inline-flex">${I(o.icon)}</span><b>${o.title}</b>`
      + `</div><div class="eff">${eff}</div><p>${esc(o.text)}</p>${U.intRow(o.int)}</div>`;
  };

  const forecastBox = () => {
    const A = D.recovery.find(r => r.id === 'A'), f = S().forecast(), l = S().l12();
    const row = (k, a, b, better) => `<div>${k}</div><div class="r t2">${a}</div><div class="r live ${better ? 'better' : ''}">${b}</div>`;
    return `<div class="eq-fc"><div class="h">&nbsp;</div><div class="h r">If nothing changes</div><div class="h r">Live forecast</div>`
      + row('Tower B lifts a day', `${TC02.liftsNow}`, `${S().outcome('OUT-01').value}`, S().outcome('OUT-01').value > TC02.liftsNow)
      + row('L12 full pour', D.fmtDate(A.pourDate, 'w'), D.fmtDate(l.pourDate, 'w'), l.pourDate < A.pourDate)
      + row('L12 days on the critical path', `${A.slipDays}`, `${f.slipDays}`, f.slipDays < A.slipDays)
      + row('Forecast completion', D.fmtDate(A.completion, 'y'), D.fmtDate(f.completion, 'y'), f.completion < A.completion)
      + row('Delay exposure', U.money(A.exposureCr, 'Estimated'), U.money(f.exposureCr, 'Estimated'), f.exposureCr < A.exposureCr)
      + row('Cost of actions in effect', '–', f.actionCostCr ? U.money(f.actionCostCr, 'Estimated') : '–', false)
      + `</div><div class="card-note mt">The forecast counts every recovery action that is In progress or later, from any screen. `
      + `Crane actions are two of the six in recovery option C.</div>`
      + `<div class="row wrap mt"><button class="btn sm" data-go="c-commercial/recovery">${I('rupee')}Recovery scenarios</button>`
      + `<button class="btn sm ghost" data-do="event|EV-05|act">${I('flag')}EV-05 intervention</button></div>`
      + `<div class="mt">${UI.insight('alert', 'warn', 'Extra lifts bring their own hazard', `${esc(D.name('HZ-07'))}. `
        + 'The night lift plan and the MC-50 lift plan both need exclusion zones under the load path on the north workfront.')}</div>`
      + `<div class="cx-chips mt">${U.chip('HZ-07', { short: 1 })}${U.chip('WF-B12-N', { short: 1 })}${U.chip('SPEC-LFT-01', { short: 1 })}</div>`;
  };

  const crane = () => {
    const rep = S().int('INT-13'), isDown = !done('INT-13');
    const lost = D.liftsB.planned.slice(11).reduce((a, v) => a + v, 0) - D.liftsB.actual.slice(11).reduce((a, v) => a + v, 0);
    const share = (D.event('EV-01').causes.find(c => c.ids.includes('TC-02')) || {}).weight;
    const head = `<div class="eq-head"><span class="li-ic tone-${isDown ? 'crit' : 'good'}">${I('crane')}</span><h4>${esc(TC02.name)}</h4>`
      + stPill(TC02) + U.chip('EV-05', { short: 1 }) + U.chip(TC02.wo, { short: 1 }) + `<span class="grow"></span>`
      + `<span class="small t2">${esc(TC02.capacity)} · ${esc(D.orgName(TC02.owner))}</span></div>`;
    const facts = `<div class="eq-facts">
      <div><div class="k">Down since</div><div class="v ${isDown ? 'crit' : ''}">${D.fmtDT(TC02.downSince)}</div>
        <div class="s">${isDown ? `${downHours()} h so far` : 'Returned to service'}</div></div>
      <div><div class="k">Fault</div><div class="v" style="font-size:13px">Slewing-drive hydraulic motor</div><div class="s">Code SLW-HYD-12</div></div>
      <div><div class="k">Replacement motor</div><div class="v">${D.fmtDT(TC02.partEta)}</div><div class="s">${esc(D.workOrders.find(w => w.id === TC02.wo).status)}</div></div>
      <div><div class="k">Repair ${rep.id}</div><div class="v">${D.fmtDT(rep.due)}</div><div class="s">${esc(rep.status)} · ${esc(S().who(rep.owner))}</div></div></div>`;
    /* probable causes from the EV-05 investigation */
    const causes = D.event('EV-05').causes.map(c => `<div class="eq-cause" data-tip="${esc(c.text)}"><b>${esc(c.title)}</b>`
      + `${C.meter(c.weight, c.weight >= 40 ? 'crit' : c.weight >= 20 ? 'warn' : '')}<em>${c.weight}%</em></div>`).join('');
    const below = `<div class="grid g2 mt" style="margin-bottom:0"><div><b class="small ink">Probable cause</b>${causes}`
      + `<div class="card-note">Weights are a probable-cause estimate, not an investigation finding.</div></div>`
      + `<div><b class="small ink">What it has cost so far</b>${UI.kv([
        ['bars', 'Lifts short of plan', `${lost} lifts, 09–11 Dec`],
        ['cal', 'Share of the L12 delay', `${share} of 100 (EV-01 causes)`],
        ['alert', 'Knock-on event', `${U.chip('EV-14', { short: 1 })} PH-B overload`],
      ])}</div></div>`;
    /* the reference photo shows a slewing drive; the frame says so rather than claiming it is TC-02's motor */
    const frames = `<div class="eq-frames">${U.frame('cx-crane-slew.jpg', [['slew', 'Slewing drive', 'crit']],
      { live: false, time: '09 Dec 16:30', foot: 'Craneworks inspection photo', do: 'event|EV-05|evidence' })}
      ${U.frame('cx-tower-crane.jpg', [['crane', 'TC-02 parked · jib free to weathervane', 'warn']],
      { label: 'CAM-TC01H', liveText: 'REC', status: 'ok', time: '11 Dec 08:00', foot: 'Seen from the TC-01 hook camera', do: 'event|EV-05|evidence' })}</div>`;
    const reach = VQ.Site.render({ layer: 'equipment', h: 380, focus: 'twB', focusPad: 130, mc50: true, legend: false, note: false,
      equip: equipMap({ mc50: true, callout: false }) });
    const key = `<div class="eq-key"><span><i style="background:var(--good)"></i>Running</span><span><i style="background:var(--warn)"></i>Restricted</span>
      <span><i style="background:var(--crit)"></i>Down</span><span><i style="background:var(--violet)"></i>MC-50 pad and radius</span>
      <span><i class="ring"></i>Jib radius</span></div><div class="card-note">TC-01's radius covers the north half of Tower B (rows 1–3). `
      + `${done('INT-13') ? 'TC-02 covers the whole tower again.' : 'With TC-02 down, every Tower B lift lands inside it or from the MC-50 pad.'}</div>`;

    return `<div class="grid g-2-1">${UI.card('TC-02 downtime', head + facts + downStrip() + below, { icon: 'clock' })}`
      + UI.card('Evidence', frames + `<div class="mt">${U.eventRow('EV-05')}</div>`, { icon: 'camera' }) + '</div>'
      + `<div class="grid g2">${UI.card('Tower B crane lifts per day', liftChart()
        + `<div class="row between mt"><b class="small ink">Lift capacity today, against ${TC02.liftsPlan} planned</b>`
        + `<span class="small t2">Live: ${S().outcome('OUT-01').value} lifts a day</span></div>` + liftCapacity(), { icon: 'bars' })}`
      + UI.card('Crane reach over Tower B', reach + key, { icon: 'map', right: '<a data-go="c-site/site">Site plan</a>' }) + '</div>'
      + UI.card('Work held up by TC-02', impactDag() + `<div class="card-note mt">Click a box for the activity, milestone or event. Dates follow the live forecast.</div>`,
        { icon: 'net', right: '<a data-do="event|EV-05|impact">EV-05 impact</a>' })
      + `<div class="grid g2 mt">${UI.card('Alternatives and repair', OPTIONS.map(optionCard).join(''), { icon: 'flag' })}`
      + UI.card('Effect on the forecast', forecastBox(), { icon: 'trend' }) + '</div>';
  };

  /* =========================================================
     MAINTENANCE
     ========================================================= */
  const woTable = () => UI.table([
    { k: 'id', label: 'Work order' }, { k: 'eq', label: 'Equipment' }, { k: 'what', label: 'Work' }, { k: 'opened', label: 'Opened' }, { k: 'st', label: 'Status' },
  ], D.workOrders.map(w => {
    const tone = /closed/i.test(w.status) ? 'good' : /deferred/i.test(w.status) ? 'crit' : /awaiting/i.test(w.status) ? 'warn' : 'info';
    return { go: `ent:${w.id}`, id: `<b class="ink">${w.id}</b>`, eq: w.equip, what: esc(w.name.split(' · ')[1] || w.name),
      opened: D.fmtDT(w.opened), st: UI.pill(w.status, tone) };
  }));

  /* statutory register: thorough examinations and load-test certificates for the lifting equipment */
  const examTable = () => {
    const lifting = D.equipment.filter(e => ['Tower crane', 'Hoist', 'Mobile crane', 'Telehandler'].includes(e.kind));
    return UI.table([
      { k: 'id', label: 'Equipment' }, { k: 'exam', label: 'Thorough examination' }, { k: 'cert', label: 'Load-test certificate' },
    ], lifting.map(e => {
      const m = MAINT[e.id] || {}, ins = examOf(e);
      let exam;
      if (ins) {
        const when = ins.result === 'Pass' ? `Passed ${D.fmtDT(ins.done)}` : `${ins.result} · ${D.fmtDT(ins.scheduled)}`;
        exam = `<a data-do="ent|${ins.id}">${esc(ins.id)}</a><div class="small t2">${when}</div>`;
      } else if (m.exam) {
        const n = D.days(D.now.date, m.exam);
        exam = `Due ${D.fmtDate(m.exam, 'y')}<div class="small ${n <= 30 ? 'cx-od' : 't2'}">${n} days</div>`;
      } else exam = '<span class="muted">At mobilisation</span>';
      const cert = m.cert ? `${esc(m.cert[0])}<div class="small t2">Valid to ${D.fmtDate(m.cert[1], 'y')}</div>` : '<span class="muted">–</span>';
      return { go: `ent:${e.id}`, id: `<b class="ink">${e.id}</b><div class="small t2">${esc(e.kind)}</div>`, exam, cert };
    }));
  };

  const serviceMeters = () => D.equipment.filter(e => (MAINT[e.id] || {}).svc).map(e => {
    const [h, every] = MAINT[e.id].svc, pct = Math.round(h / every * 100), over = h > every;
    return `<div class="eq-svc" data-do="ent|${e.id}" data-tip="${esc(`${h} h run since the last service · interval ${every} h`)}"><b>${e.id}</b>`
      + `${C.meter(Math.min(100, pct), over ? 'crit' : pct >= 85 ? 'warn' : '')}<em class="${over ? 'over' : ''}">${h} / ${every} h</em></div>`;
  }).join('');

  /* everything falling due in the next 21 days: services, examinations and the scheduled inspections */
  const dueList = () => {
    const to = D.addDays(D.now.date, 21), items = [];
    D.equipment.forEach(e => {
      const m = MAINT[e.id] || {};
      if (m.svcDue && m.svcDue >= D.now.date && m.svcDue <= to) items.push({ d: m.svcDue, id: e.id, what: `${m.svc[1]}-hour service` });
      if (m.exam && !D.get(m.exam) && m.exam <= to) items.push({ d: m.exam, id: e.id, what: e.id === 'CP-02' ? 'Delivery-line pressure test' : 'Thorough examination' });
    });
    D.inspections.filter(x => x.equip && x.result === 'Pending').forEach(x => items.push({ d: x.scheduled, id: x.id, what: x.title.replace(x.equip + ' ', ''), ins: x.id }));
    const phb = D.get('INS-PHB-WK');
    items.push({ d: D.addDays(phb.done.slice(0, 10), 7), id: 'PH-B', what: 'Weekly hoist check' });
    items.sort((a, b) => a.d < b.d ? -1 : 1);
    return `<div class="eq-due-list">${items.map(x => `<div class="cx-row"><time>${D.fmtDate(x.d.slice(0, 10), 'w')}</time>`
      + `<div class="li-body"><div class="li-title" data-do="ent|${x.ins || x.id}">${x.id} · ${esc(x.what)}</div></div></div>`).join('')}</div>`;
  };

  const maintenance = () => {
    const ev06 = D.event('EV-06');
    const tc02note = MAINT['TC-02'].note, phbnote = MAINT['PH-B'].note;
    return `<div class="grid g2">${UI.card('Work orders', woTable()
      + `<div class="card-note mt">${esc(tc02note)}</div>`
      + `<h4 class="small t2" style="margin:14px 0 2px;text-transform:uppercase;letter-spacing:.4px">Due in the next 3 weeks</h4>${dueList()}`,
    { icon: 'wrench', right: `<span class="small t2">${D.workOrders.filter(w => !/closed/i.test(w.status)).length} open</span>` })}`
      + `<div class="eq-col">${UI.card('Statutory examinations and certificates', examTable() + `<div class="card-note mt">${esc(phbnote)}</div>`, { icon: 'shieldcheck' })}`
      + UI.card('Hours since last service', serviceMeters() + '<div class="card-note mt">Run hours from machine telemetry and hour meters.</div>', { icon: 'gauge' })
      + '</div></div>'
      + `<div class="grid g-2-1">${UI.card('Equipment-related safety events',
        `<div class="grid g2" style="margin:0">${U.evidence(ev06, 0, { do: 'event|EV-06|evidence' })}`
        + U.frame('cx-hoist.jpg', [['hoist', 'PH-B · tripped 07:55', 'warn']], { label: 'CAM-HOIST-B', liveText: 'REC', status: 'ok', time: '11 Dec 07:56',
          topRight: 'Load cell 2,180 kg', do: 'event|EV-14|evidence' }) + '</div>'
        + `<div class="mt">${['EV-05', 'EV-06', 'EV-14'].map(id => U.eventRow(id)).join('')}</div>`
        + `<h4 class="small t2" style="margin:12px 0 2px;text-transform:uppercase;letter-spacing:.4px">Actions</h4>`
        + ['INT-14', 'INT-22'].map(id => U.intRow(id)).join(''), { icon: 'helmet', right: '<a data-go="c-safety/events">Safety observations</a>' })}`
      + UI.card('Preventive actions', U.intRow('INT-24') + U.intRow('INT-13')
        + `<div class="card-note mt">INT-24 answers the second-ranked cause of the TC-02 failure: the deferred 500-hour service.</div>`, { icon: 'flag' }) + '</div>';
  };

  VQ.screen('c-equipment', {
    ws: 'construction', title: 'Equipment',
    sub: () => `${D.equipment.length} machines · ${done('INT-13') ? 'all tower cranes working' : `TC-02 down since ${D.fmtDT(TC02.downSince)}`}`,
    tabs: [['fleet', 'Fleet'], ['crane', 'Crane TC-02 impact'], ['maintenance', 'Maintenance']],
    views: {
      fleet: { render: fleet },
      crane: { render: crane },
      maintenance: { render: maintenance },
    },
  });
})();

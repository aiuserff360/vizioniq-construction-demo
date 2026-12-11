/* =========================================================
   VizionIQ for Construction · Safety (c-safety)
   overview     safety performance, site-plan risk layer, latest detections, most-violated requirements
   events       observations and safety events with filters (type, severity, status), each → c-event/ID
   performance  contractor × week heat grid, buildings and work zones, leading indicators
   Counts come from VQ.cx.observations / VQ.cx.events and live status from VQ.cxs.
   ========================================================= */
(() => {
  const { UI, C, I, esc } = VQ;
  const D = VQ.cx, U = VQ.cxu, S = () => VQ.cxs;

  if (!document.getElementById('css-sf')) {
    const s = document.createElement('style'); s.id = 'css-sf';
    s.textContent = `
.sf-alert { display: flex; align-items: center; gap: 12px; background: var(--crit-bg); border-radius: 10px; padding: 10px 14px; margin-bottom: 12px; cursor: pointer; }
.sf-alert > .ic { width: 22px; height: 22px; color: var(--crit); flex: none; }
.sf-alert b { color: var(--crit-ink); } .sf-alert p { margin: 2px 0 0; font-size: 12.5px; color: var(--text); }
.sf-frames { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.sf-frames .cam { aspect-ratio: 16 / 10; }
.sf-cap { font-size: 12px; color: var(--text-2); margin-top: 5px; line-height: 1.4; } .sf-cap b { color: var(--ink); }
.sf-filters { display: flex; flex-wrap: wrap; gap: 8px 18px; align-items: center; margin-bottom: 12px; }
.sf-filters > div { display: flex; align-items: center; gap: 8px; } .sf-filters label { font-size: 11px; font-weight: 700; letter-spacing: .4px; text-transform: uppercase; color: var(--text-2); }
.sf-filters .seg button { white-space: nowrap; }
.sf-row { display: grid; grid-template-columns: 132px minmax(0, 1fr) auto; gap: 14px; padding: 12px 4px; border-bottom: 1px solid var(--line-2); cursor: pointer; }
.sf-row:last-child { border-bottom: 0; } .sf-row:hover { background: var(--blue-50); }
.sf-thumb { position: relative; width: 132px; height: 88px; border-radius: 7px; overflow: hidden; background: #cfd8e6; }
.sf-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.sf-thumb i { position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: var(--c); }
.sf-thumb span { position: absolute; left: 6px; bottom: 5px; font-size: 10px; font-weight: 700; color: #fff; background: rgba(8,20,45,.72); border-radius: 4px; padding: 1px 5px; }
.sf-t { font-weight: 700; color: var(--ink); font-size: 14px; line-height: 1.3; }
.sf-m { font-size: 12px; color: var(--text-2); margin: 3px 0 7px; }
.sf-kv { display: grid; grid-template-columns: 96px minmax(0, 1fr); gap: 5px 10px; font-size: 12.5px; align-items: start; }
.sf-kv > b { padding-top: 3px; }
.sf-kv > b { font-size: 11px; color: var(--text-2); font-weight: 600; }
.sf-kv .sf-int { display: flex; align-items: center; gap: 8px; min-width: 0; } .sf-kv .sf-int a { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sf-side { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
.sf-empty { padding: 26px 8px; text-align: center; color: var(--text-2); font-size: 13px; }
.sf-lead { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.sf-lead td, .sf-lead th { padding: 8px 6px; border-bottom: 1px solid var(--line-2); text-align: left; }
.sf-lead th { font-size: 11px; color: var(--text-2); font-weight: 600; white-space: nowrap; } .sf-lead td.r, .sf-lead th.r { text-align: right; font-variant-numeric: tabular-nums; }
.sf-lead tr:last-child td { border-bottom: 0; } .sf-lead b { color: var(--ink); }
.sf-note { font-size: 12px; color: var(--text-2); margin-top: 10px; line-height: 1.45; }
.sf-facts { display: grid; grid-template-columns: 92px minmax(0, 1fr); gap: 7px 10px; font-size: 12.5px; margin-top: 12px; align-items: start; }
.sf-facts > b { font-size: 11.5px; color: var(--text-2); font-weight: 600; padding-top: 2px; } .sf-facts > div { min-width: 0; overflow-wrap: anywhere; }
.sf-facts .cx-chips { flex-direction: column; align-items: flex-start; }
/* detection labels: right-aligned near the right edge, inside very large boxes */
.cam-box.fx-r span { left: auto; right: -2px; }
.cam-box.fx-in span { top: 8px; bottom: auto; left: 8px; margin: 0; }
`;
    document.head.appendChild(s);
  }

  /* ---------- observation types (PLAN brief) mapped to the detection categories in VQ.cx.obsCats ----------
     'restricted' has no camera category in data.js yet; its weekly counts below are a stop-gap until
     VQ.cx.obsCats carries a 'restricted' entry (reported to the orchestrator). */
  const RESTRICTED_WEEKLY = [2, 1, 2, 1, 1, 2, 1, 1];
  const TYPES = [
    { k: 'height', label: 'Work at height', icon: 'up', cats: ['edge', 'tieoff'], spec: 'HSE-WAH-04' },
    { k: 'ppe', label: 'PPE', icon: 'helmet', cats: ['ppe'], spec: 'HSE-PPE-01' },
    { k: 'restricted', label: 'Restricted zone', icon: 'barrier', cats: ['restricted'], weekly: RESTRICTED_WEEKLY },
    { k: 'plant', label: 'Machinery–person proximity', icon: 'excavator', cats: ['exclusion'], spec: 'HSE-PLT-03' },
    { k: 'handling', label: 'Material handling and storage', icon: 'box', cats: ['storage'], spec: 'SPEC-STO-01' },
    { k: 'housekeeping', label: 'Housekeeping', icon: 'cone', cats: ['housekeeping'], spec: 'HSE-HK-05' },
    { k: 'fire', label: 'Fire and electrical', icon: 'flame', cats: ['hotwork'], spec: 'HSE-HW-02' },
  ];
  const typeOfCat = cat => TYPES.find(t => t.cats.includes(cat));
  const SAFETY_CATS = TYPES.flatMap(t => t.cats);
  /* 8 weeks of detections (19 Oct – 11 Dec) that belong to a safety type */
  const W0 = D.obsWeeks[0];
  const inWindow = o => o.at >= W0 && SAFETY_CATS.includes(o.cat) && o.status !== 'Compliant';
  const OBS8 = D.observations.filter(inWindow);
  const weekly = t => t.weekly || D.obsByWeek(o => inWindow(o) && t.cats.includes(o.cat));
  const total = t => weekly(t).reduce((a, b) => a + b, 0);
  const wkLabel = w => D.fmtDate(w);

  /* the events this screen covers: every Safety event, plus the hoist overload (a lifting hazard, HZ-06) */
  const SAFETY_EVENTS = D.events.filter(e => e.domain === 'Safety' || e.id === 'EV-14');
  const evType = ev => {
    const o = D.observations.find(x => x.eventId === ev.id && typeOfCat(x.cat));
    return o ? typeOfCat(o.cat) : TYPES.find(t => t.k === 'handling');
  };
  const goEv = id => `c-event/${id}`;
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  const firstInt = ev => S().ints({ event: ev.id }).filter(i => !['Verified', 'Rejected'].includes(i.status))[0] || S().ints({ event: ev.id })[0];
  const camOf = id => D.get(id) || {};
  /* keep detection labels inside the frame: right-align them near the right edge, put them inside very large boxes,
     and under the box when it starts near the top (where the camera chips sit) */
  const fitLabels = html => html.replace(/<div class="cam-box ([^"]*)" style="left:([\d.]+)%;top:([\d.]+)%;width:([\d.]+)%;height:([\d.]+)%">/g,
    (m, cls, x, y, w, h) => {
      [x, y, w, h] = [x, y, w, h].map(Number);
      const add = [];
      if (h > 55) add.push('fx-in'); else if (y < 24) add.push('cx-lbl-below');
      if (x + w > 72 && h <= 55) add.push('fx-r');
      return `<div class="cam-box ${cls.replace('cx-lbl-below', '')} ${add.join(' ')}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%">`;
    });
  const frame = (ev, k, o) => fitLabels(U.evidence(ev, k, o));
  /* the detection behind an event, for a specific caption */
  const obsOf = ev => D.observations.filter(o => o.eventId === ev.id).sort((a, b) => a.at < b.at ? 1 : -1)[0];
  const bName = bid => bid ? D.bld(bid).name : 'Yards';

  /* ---------- hand-kept HSE register figures (not detections). Move to VQ.cx.project.hse when data.js carries them ---------- */
  const HSE = {
    lastLti: '2026-08-19',                               /* last lost-time injury: hand injury, Tower A formwork strike */
    toolbox: { planned: [42, 42, 42, 42, 42, 42, 42, 30], held: [41, 40, 38, 42, 39, 40, 37, 26] },
    permits: { issued: [58, 61, 57, 63, 60, 66, 64, 47], failedAudits: [1, 0, 2, 1, 1, 2, 1, 1] },
    hseScore: [80, 83, 81, 84, 82, 84, null, null],      /* the last weeks come from VQ.cx.inspections */
  };
  const hseW49 = D.inspections.find(i => i.id === 'INS-HSE-W49');
  if (hseW49) HSE.hseScore[6] = hseW49.score;
  const failedThisWeek = D.inspections.filter(i => i.kind === 'Safety inspection' && i.result === 'Fail' && i.done >= D.obsWeeks[7]).length;
  if (failedThisWeek) HSE.permits.failedAudits[7] = failedThisWeek;

  /* ---------- pieces ---------- */
  const alertStrip = () => {
    const ev = SAFETY_EVENTS.find(e => e.sev === 'critical' && S().isOpen(e.id));
    if (!ev) return '';
    return `<div class="sf-alert" data-go="${goEv(ev.id)}">${I('alert')}<div class="grow"><b>${ev.id} · ${esc(ev.title)} · ${esc(ev.where)}</b>
      <p>${esc(ev.summary)}</p></div>${U.statusPill(S().eventStatus(ev.id))}${UI.btn('Open ' + ev.id, { sm: 1, primary: 1, go: goEv(ev.id) })}</div>`;
  };

  /* site-plan zone for an observation or event */
  const zoneOf = x => {
    if (x.loc && x.loc.site) return x.loc.site;
    if (x.locId === 'WF-P-RAMP') return 'ramp';
    if (x.locId === 'Z-yard1') return 'yard1';
    if (x.locId === 'Z-yard2') return 'yard2';
    return { A: 'twA', B: 'twB', C: 'twC', P: 'podium' }[x.bid] || null;
  };
  /* risk heat 0–1 per zone: 8-week detections, plus a step for each open event by severity */
  const riskHeat = () => {
    const n = {};
    OBS8.forEach(o => { const z = zoneOf(o); if (z) n[z] = (n[z] || 0) + 1; });
    const max = Math.max(...Object.values(n));
    const heat = Object.fromEntries(Object.entries(n).map(([z, v]) => [z, v / max * 0.55]));
    const step = { critical: 0.45, high: 0.3, medium: 0.15, low: 0.08 };
    SAFETY_EVENTS.filter(e => S().isOpen(e.id)).forEach(e => { const z = zoneOf(e); heat[z] = Math.min(1, (heat[z] || 0) + step[e.sev]); });
    return heat;
  };
  /* one pin per safety event; nudged apart where two share a building */
  const PIN_AT = { 'EV-02': { zone: 'twB', dy: -4 }, 'EV-14': { point: 'PH-B', dy: -18 }, 'EV-06': { point: 'EX-07', dx: 22, dy: -14 },
    'EV-07': { x: 655, y: 240 }, 'EV-11': { zone: 'twC', dy: -30 }, 'EV-12': { zone: 'twA', dx: 30, dy: 10 } };
  const sitePins = () => SAFETY_EVENTS.map(ev => {
    const open = S().isOpen(ev.id);
    return {
      type: 'alert', ...(PIN_AT[ev.id] || { zone: zoneOf(ev) }), tone: !open ? 'good' : ev.sev === 'low' ? 'info' : U.sevTone(ev.sev), icon: evType(ev).icon,
      go: goEv(ev.id), pulse: open && ev.sev === 'critical', sel: open && ev.sev === 'critical',
      tip: `<b>${ev.id} · ${esc(ev.title)}</b><br>${esc(ev.where)} · ${D.fmtDT(ev.detectedAt)}<br>${S().eventStatus(ev.id)}`,
    };
  });

  const evidenceTile = ev => {
    const o = obsOf(ev);
    return `<div>${frame(ev, 0, { go: goEv(ev.id), foot: ev.where })}
      <div class="sf-cap"><b>${ev.id} · ${esc(ev.short)}</b> · ${D.fmtDT(ev.detectedAt)} · ${U.statusPill(S().eventStatus(ev.id))}<br>${esc(o ? o.label : ev.title)}</div></div>`;
  };

  /* requirements ranked by 8-week detections */
  const requirementRows = () => TYPES.filter(t => t.spec).map(t => {
    const sp = D.get(t.spec), obs = OBS8.filter(o => t.cats.includes(o.cat));
    const by = {}; obs.forEach(o => { if (o.contractor) by[o.contractor] = (by[o.contractor] || 0) + 1; });
    const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0];
    const open = SAFETY_EVENTS.filter(e => S().isOpen(e.id) && (e.requirement.ids.includes(t.spec)));
    const last = obs.map(o => o.at).sort().pop();
    return { t, sp, n: obs.length, top, open, last, go: `ent:${t.spec}` };
  }).sort((a, b) => b.n - a.n);

  /* ---------- views ---------- */
  function overview() {
    const k = S().kpis(), ltiDays = D.days(HSE.lastLti, D.now.date), sf = D.project.safety;
    const ev2 = D.event('EV-02'), open = SAFETY_EVENTS.filter(e => S().isOpen(e.id));
    const kpis = UI.kpis([
      { icon: 'shieldcheck', bg: 'bg-good', value: ltiDays, unit: 'days', label: 'Since the last lost-time injury', delta: { text: `Last LTI ${D.fmtDate(HSE.lastLti, 'y')}` } },
      { icon: 'gauge', bg: 'bg-info', value: sf.ltifr.toFixed(2), label: 'LTIFR per million hours', delta: { text: `${sf.manhoursM} M hours worked to date` } },
      { icon: 'eye', bg: 'bg-warn', value: sf.nearMiss30, label: 'Near misses and unsafe acts, 30 days', delta: { text: `${k.safety.obs7d} in the last 7 days` }, go: 'c-safety/events' },
      { icon: 'alert', bg: 'bg-crit', value: open.length, label: 'Open safety events', delta: { text: `${open.filter(e => e.sev === 'critical').length} critical · ${open.filter(e => e.sev === 'high').length} high` }, go: 'c-safety/events' },
      { icon: 'flag', bg: 'bg-navy', value: S().ints({ kind: 'Safety', open: true }).length, label: 'Safety actions not yet verified',
        delta: { text: `${S().ints(i => i.kind === 'Safety' && S().overdue(i.id)).length} overdue` }, go: 'c-risks/interventions' },
    ], 'g5 compact');

    const map = UI.card('Site plan · safety risk and open events', VQ.Site.render({ h: 520, layer: 'risk', risk: riskHeat(), pins: sitePins() }),
      { icon: 'map', cls: 'flush', right: `<a data-go="c-site/site">Site Explorer</a>` });
    const ints2 = S().ints({ event: 'EV-02' });
    const latest = UI.card(`Latest critical detection · ${ev2.id}`, frame(ev2, 0, { go: goEv(ev2.id), foot: ev2.where })
      + `<div class="sf-facts"><b>Detected</b><div>${D.fmtDT(ev2.detectedAt)} · ${esc(ev2.source.label)}</div>
        <b>Requirement</b><div>${esc(ev2.requirement.text)}</div>
        <b>Responsible</b>${U.chips(ev2.responsible)}</div>
      <div class="mt">${ints2.map(i => U.intRow(i, { actions: false })).join('')}</div>`,
      { icon: 'helmet', right: U.sevPill(ev2.sev) });

    const others = SAFETY_EVENTS.filter(e => e.id !== 'EV-02' && e.evidence.length && e.domain === 'Safety')
      .sort((a, b) => b.detectedAt < a.detectedAt ? -1 : 1).slice(0, 4);
    const frames = UI.card('Latest observations from site cameras', `<div class="sf-frames">${others.map(evidenceTile).join('')}</div>`,
      { icon: 'video', right: `<a data-go="c-safety/events">All observations</a>` });

    const byType = TYPES.map(t => ({ t, n: total(t) })).sort((a, b) => b.n - a.n);
    const all8 = byType.reduce((a, r) => a + r.n, 0);
    const typeCard = UI.card(`Observations by type · ${wkLabel(W0)} – ${D.fmtDate(D.now.date)}`,
      C.hbars({ items: byType.map(r => ({ label: r.t.label, value: r.n, icon: r.t.icon, color: r.t.k === byType[0].t.k ? 'var(--serious)' : 'var(--s1)',
        go: 'c-safety/events', note: `${Math.round(r.n / all8 * 100)}% of ${all8} in 8 weeks` })) })
      + `<div class="mt">${C.bars({ labels: D.obsWeeks.map(wkLabel), h: 130, valueLabels: 1, legend: false,
        series: [{ name: 'Detections', data: D.obsWeeks.map((w, i) => TYPES.reduce((a, t) => a + weekly(t)[i], 0)) }] })}</div>`
      + `<div class="sf-note">${all8} detections in 8 weeks, by week above. ${byType[0].t.label} leads with ${byType[0].n}; work at height is ${total(TYPES[0])}, ` +
        `the type behind today’s critical event.</div>`,
      { icon: 'bars' });

    const reqs = requirementRows();
    const reqTable = UI.table([
      { k: 'sp', label: 'Requirement', fmt: (v, r) => `<b class="ink">${v.id}</b> · ${esc(v.title)}<div class="small t2">${esc(v.text)}</div>` },
      { k: 'n', label: 'Detections, 8 weeks', r: 1, fmt: v => `<b class="ink">${v}</b>` },
      { k: 'top', label: 'Most often', fmt: v => v ? `${esc(D.org(v[0]).short)} · ${v[1]}` : '–' },
      { k: 'open', label: 'Open events now', fmt: v => v.length ? v.map(e => `<a data-go="${goEv(e.id)}">${e.id}</a>`).join(', ') : '<span class="t2">None</span>' },
      { k: 'last', label: 'Last seen', fmt: v => v ? D.fmtDT(v) : '–' },
    ], reqs);
    return alertStrip() + kpis
      + `<div class="grid g-2-1">${map}${latest}</div>`
      + `<div class="grid g-5-3">${frames}${typeCard}</div>`
      + UI.card('Most-violated requirements', reqTable, { icon: 'book' });
  }

  /* ---------- observations list ---------- */
  const SEV = ['critical', 'high', 'medium', 'low'];
  const filterBar = st => `<div class="sf-filters">
    <div><label>Type</label>${UI.seg('sft', [['all', 'All'], ...TYPES.filter(t => t.k !== 'restricted').map(t => [t.k, t.label.replace(' and lifting', '')])], st.sft)}</div>
    <div><label>Severity</label>${UI.seg('sfs', [['all', 'All'], ...SEV.map(s => [s, s[0].toUpperCase() + s.slice(1)])], st.sfs)}</div>
    <div><label>Status</label>${UI.seg('sfx', [['open', 'Open'], ['closed', 'Closed, 14 days'], ['all', 'All']], st.sfx)}</div></div>`;

  const eventRow = ev => {
    const t = evType(ev), i = firstInt(ev), f = ev.evidence[0], col = `var(--${U.sevTone(ev.sev)})`;
    const req = ev.requirement.ids[0];
    return `<div class="sf-row" data-go="${goEv(ev.id)}">
      <div class="sf-thumb">${U.thumb(f.file, ev.title)}<i style="--c:${col}"></i><span>${ev.conf ? ev.conf + '% · ' : ''}${D.fmtTime(ev.detectedAt)}</span></div>
      <div style="min-width:0"><div class="sf-t">${esc(ev.title)}</div>
        <div class="sf-m">${ev.id} · ${esc(t.label)} · ${esc(ev.where)} · ${D.fmtDT(ev.detectedAt)} · ${esc(ev.source.label)}</div>
        <div class="sf-kv"><b>Requirement</b><div>${U.chip(req, { short: 1 })} ${esc(cap(ev.requirement.text.replace(/^[A-Z0-9-]+: /, '')))}</div>
          <b>Responsible</b>${U.chips(ev.responsible)}
          <b>Intervention</b><div class="sf-int">${i ? `<a data-do="int|${i.id}">${esc(i.title)}</a>${U.statusPill(i.status)}` : '<span class="t2">None proposed</span>'}</div></div></div>
      <div class="sf-side">${U.sevPill(ev.sev)}${U.statusPill(S().eventStatus(ev.id))}</div></div>`;
  };
  const obsRow = o => {
    const t = typeOfCat(o.cat), cam = camOf(o.cam), col = `var(--${U.sevTone(o.sev)})`, sp = t.spec ? D.get(t.spec) : null;
    const loc = o.bid ? `${bName(o.bid)} · ${D.levelLabel(o.bid, o.level)}` : D.name(o.locId);
    const who = D.org(o.contractor);
    return `<div class="sf-row" data-go="ent:${o.id}">
      <div class="sf-thumb">${U.thumb(cam.img || 'cx-cctv.jpg', o.label)}<i style="--c:${col}"></i><span>${o.conf}% · ${D.fmtTime(o.at)}</span></div>
      <div style="min-width:0"><div class="sf-t">${esc(o.label)}</div>
        <div class="sf-m">${o.id} · ${esc(t.label)} · ${esc(loc)} · ${D.fmtDT(o.at)} · ${esc(o.cam)}</div>
        <div class="sf-kv"><b>Requirement</b><div>${sp ? `${U.chip(sp.id, { short: 1 })} ${esc(sp.title)}` : '–'}</div>
          <b>Responsible</b><div>${who ? U.chip(who.id) : '–'}</div>
          <b>Closed</b><div>Corrected on the spot, closed ${D.fmtDT(o.closedAt)}</div></div></div>
      <div class="sf-side">${U.sevPill(o.sev)}${UI.pill('Closed', 'good', 'check')}</div></div>`;
  };

  function events() {
    const st = { sft: VQ.state.sft || 'all', sfs: VQ.state.sfs || 'all', sfx: VQ.state.sfx || 'open' };
    const okType = t => st.sft === 'all' || t.k === st.sft, okSev = s => st.sfs === 'all' || s === st.sfs;
    const evs = SAFETY_EVENTS.filter(e => okType(evType(e)) && okSev(e.sev) && (st.sfx === 'all' || (st.sfx === 'open') === S().isOpen(e.id)))
      .sort((a, b) => D.sevOrder[a.sev] - D.sevOrder[b.sev] || (a.detectedAt < b.detectedAt ? 1 : -1));
    const since = D.addDays(D.now.date, -14);
    const obs = st.sfx === 'open' ? [] : D.observations.filter(o => o.status === 'Closed' && o.at >= since && typeOfCat(o.cat) && okType(typeOfCat(o.cat)) && okSev(o.sev))
      .sort((a, b) => a.at < b.at ? 1 : -1);
    const rows = evs.map(eventRow).join('') + obs.map(obsRow).join('');
    const head = `${evs.length} event${evs.length === 1 ? '' : 's'}${obs.length ? ` · ${obs.length} closed observation${obs.length === 1 ? '' : 's'}` : ''}`;
    const list = UI.card('Observations and safety events', rows || `<div class="sf-empty">Nothing matches these filters. Try Status: All.</div>`,
      { icon: 'eye', right: `<span>${head}</span>` });

    const today = D.observations.filter(o => o.at.startsWith(D.now.date) && typeOfCat(o.cat)).sort((a, b) => a.at < b.at ? -1 : 1);
    const tl = UI.vtimeline(today.map(o => ({ t: D.fmtTime(o.at), tone: o.sev === 'critical' || (o.eventId && D.event(o.eventId).sev === 'critical') ? 'crit' : '',
      text: `<a data-go="${o.eventId ? goEv(o.eventId) : 'ent:' + o.id}">${esc(o.label)}</a>`, who: `${o.cam}${o.conf ? ' · ' + o.conf + '%' : ''}${o.eventId ? ' · ' + o.eventId : ''}` })));
    const acts = S().ints(i => i.kind === 'Safety' && !['Verified', 'Rejected'].includes(i.status)).sort((a, b) => a.due < b.due ? -1 : 1);
    return filterBar(st) + `<div class="grid g-3-1">${list}<div>
      ${UI.card(`Today’s safety detections · ${D.fmtDate(D.now.date, 'w')}`, tl, { icon: 'clock' })}
      ${UI.card('Open safety actions', acts.map(i => U.intRow(i, { actions: false })).join(''), { icon: 'flag', right: `<span>${acts.length}</span>` })}</div></div>`;
  }

  /* ---------- performance ---------- */
  function performance() {
    const cons = [...new Set(OBS8.map(o => o.contractor).filter(Boolean))];
    const workers = id => D.crews.filter(c => c.contractor === id).reduce((a, c) => a + c.actual, 0);
    const rows = cons.map(id => {
      const w = D.obsWeeks.map(wk => OBS8.filter(o => o.contractor === id && o.at >= wk && o.at < D.addDays(wk, 7)).length);
      const n = w.reduce((a, b) => a + b, 0), staff = workers(id);
      const first4 = w.slice(0, 4).reduce((a, b) => a + b, 0), last4 = w.slice(4).reduce((a, b) => a + b, 0);
      const openEv = SAFETY_EVENTS.filter(e => S().isOpen(e.id) && e.contractors.includes(id));
      return { id, w, n, staff, rate: staff ? Math.round(n / staff * 1000) / 10 : null, first4, last4, openEv };
    }).sort((a, b) => b.n - a.n);
    const heat = VQ.Viz.heatgrid({
      rows: rows.map(r => ({ label: D.org(r.id).short, sub: `${VQ.fmt(r.staff)} on site`, go: `ent:${r.id}` })), cellH: 50,
      cols: D.obsWeeks.map(wkLabel), values: rows.map(r => r.w), unit: 'detections',
      scale: { type: 'seq', min: 0, unit: '' }, legendTitle: 'Safety detections per week', colHighlight: 7,
    });
    const conTable = UI.table([
      { k: 'id', label: 'Contractor', fmt: v => `<b class="ink">${esc(D.org(v).name)}</b><div class="small t2">${esc(D.org(v).role)}</div>` },
      { k: 'staff', label: 'On site', r: 1, fmt: v => VQ.fmt(v) },
      { k: 'n', label: '8 weeks', r: 1, fmt: v => `<b class="ink">${v}</b>` },
      { k: 'rate', label: 'Per 100 workers', r: 1, fmt: v => v == null ? '–' : v.toFixed(1) },
      { k: 'last4', label: 'Last 4 wk vs first 4', r: 1, fmt: (v, r) => `${v} vs ${r.first4} ${v < r.first4 ? I('down') : v > r.first4 ? I('up') : ''}` },
      { k: 'openEv', label: 'Open events', fmt: v => v.length ? v.map(e => `<a data-go="${goEv(e.id)}">${e.id}</a>`).join(', ') : '<span class="t2">None</span>' },
    ], rows.map(r => ({ ...r, go: `ent:${r.id}` })));

    /* by building, stacked by type */
    const blds = ['A', 'B', 'C', 'P', null];
    const shown = TYPES.filter(t => !t.weekly && total(t) > 0);
    const bSeries = shown.map(t => ({ name: t.label, data: blds.map(b => OBS8.filter(o => t.cats.includes(o.cat) && (o.bid || null) === b).length) }));
    const bMax = Math.max(...blds.map((_, i) => bSeries.reduce((a, s2) => a + s2.data[i], 0)));
    const byBld = C.bars({ labels: blds.map(bName), stacked: 1, h: 240, valueLabels: 1, yMax: Math.ceil(bMax / 10) * 10 + 10, series: bSeries });

    /* by work zone: level or yard */
    const zones = {};
    OBS8.forEach(o => { zones[o.locId] = zones[o.locId] || []; zones[o.locId].push(o); });
    const zoneRows = Object.entries(zones).map(([loc, list]) => {
      const byT = {}; list.forEach(o => { const t = typeOfCat(o.cat).label; byT[t] = (byT[t] || 0) + 1; });
      const top = Object.entries(byT).sort((a, b) => b[1] - a[1])[0];
      return { loc, n: list.length, top, open: SAFETY_EVENTS.filter(e => S().isOpen(e.id) && D.chain(e.id).includes(loc)), go: `ent:${loc}` };
    }).sort((a, b) => b.n - a.n).slice(0, 8);
    const zoneTable = UI.table([
      { k: 'loc', label: 'Work zone', fmt: v => `<b class="ink">${esc(D.name(v))}</b>` },
      { k: 'n', label: '8 weeks', r: 1 },
      { k: 'top', label: 'Most common', fmt: v => `${esc(v[0])} · ${v[1]}` },
      { k: 'open', label: 'Open now', fmt: v => v.length ? v.map(e => `<a data-go="${goEv(e.id)}">${e.id}</a>`).join(', ') : '<span class="t2">–</span>' },
    ], zoneRows);

    /* leading indicators */
    const sum = a => a.reduce((x, y) => x + (y || 0), 0);
    const tbPct = HSE.toolbox.held.map((h, i) => Math.round(h / HSE.toolbox.planned[i] * 100));
    const closedFast = D.obsWeeks.map(wk => {
      const l = OBS8.filter(o => o.closedAt && o.at >= wk && o.at < D.addDays(wk, 7));
      return l.length ? Math.round(l.filter(o => parseInt(o.closedAt.slice(11, 13)) - parseInt(o.at.slice(11, 13)) <= 2).length / l.length * 100) : null;
    });
    const scores = HSE.hseScore.filter(v => v != null);
    const lead = [
      ['Toolbox talks held, % of planned', tbPct, `${tbPct[7]}%`, `${Math.round(sum(HSE.toolbox.held) / sum(HSE.toolbox.planned) * 100)}%`, '100%', 'users'],
      ['Work permits issued', HSE.permits.issued, VQ.fmt(HSE.permits.issued[7]), Math.round(sum(HSE.permits.issued) / 8), '–', 'file'],
      ['Permit audits failed', HSE.permits.failedAudits, HSE.permits.failedAudits[7], (sum(HSE.permits.failedAudits) / 8).toFixed(1), '0', 'octagon'],
      ['Weekly HSE inspection score', scores, scores[scores.length - 1], Math.round(sum(scores) / scores.length), '85', 'checkc'],
      ['Detections closed within 2 hours, %', closedFast.map(v => v || 0), `${closedFast[7] ?? '–'}%`, `${Math.round(sum(closedFast) / closedFast.filter(v => v != null).length)}%`, '90%', 'clock'],
    ];
    const leadTable = `<table class="sf-lead"><thead><tr><th>Indicator</th><th>8 weeks</th><th class="r">This week</th><th class="r">Average</th><th class="r">Target</th></tr></thead><tbody>
      ${lead.map(r => `<tr><td><span class="row" style="gap:7px">${I(r[5])}<b>${r[0]}</b></span></td><td>${C.spark(r[1], 'var(--s1)', 96, 24)}</td>
        <td class="r"><b>${r[2]}</b></td><td class="r">${r[3]}</td><td class="r">${r[4]}</td></tr>`).join('')}</tbody></table>
      <div class="sf-note">This week runs Mon ${D.fmtDate(D.obsWeeks[7])} to today. The failed permit audit is ${failedThisWeek ? `<a data-go="ent:INS-HW-B1">INS-HW-B1</a>, the B1 hot-work permit behind EV-07` : 'logged in the HSE register'}.</div>`;

    return `<div class="grid g-5-3">${UI.card('Safety detections by contractor and week', heat, { icon: 'grid', right: `<span>${OBS8.length} detections · 8 weeks</span>` })}
        ${UI.card('Leading indicators', leadTable, { icon: 'trend' })}</div>`
      + UI.card('Contractors · detections against people on site', conTable, { icon: 'factory' })
      + `<div class="grid g2">${UI.card('By building · 8 weeks', byBld, { icon: 'building' })}${UI.card('Work zones with the most detections', zoneTable, { icon: 'mappin' })}</div>`;
  }

  VQ.screen('c-safety', {
    ws: 'construction', title: 'Safety', sub: 'Skyline Business Park · camera detections, safety events and HSE performance',
    tabs: [['overview', 'Overview'], ['events', 'Observations'], ['performance', 'Contractors &amp; zones']],
    views: { overview: { render: overview }, events: { render: events }, performance: { render: performance } },
  });
})();

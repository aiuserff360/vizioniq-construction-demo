/* =========================================================
   VizionIQ for Construction · Spatial Site Explorer (route c-site)
   Navigation follows the physical hierarchy: Project → Building → Floor → Zone → Workfront →
   Activity → Observation. The selection is the persisted one in VQ.cxs (sel/select, VQ.do.sel),
   so every other screen that opens "the selected floor" lands on the same place.
   Views: site (site plan + selected zone), building (BIM-style tower + level list),
   floor (floor plan + drill column with camera evidence), history (as-of week replay).
   ========================================================= */
(() => {
  const { UI, C, I, esc } = VQ;
  const D = VQ.cx, S = VQ.cxs, U = VQ.cxu;
  const Z = VQ.Site.Z;

  /* ---------- screen CSS (prefix se-) ---------- */
  if (!document.getElementById('css-se')) {
    const s = document.createElement('style'); s.id = 'css-se';
    s.textContent = `
.se .card-h { flex-wrap: wrap; row-gap: 8px; }
/* drill path: Project → … → Observation */
.se-path { display: flex; align-items: stretch; gap: 0; background: var(--card); border: 1px solid var(--line); border-radius: 10px; margin-bottom: 12px; overflow: hidden; }
.se-path > div { flex: 1 1 0; min-width: 0; padding: 8px 12px 8px 18px; position: relative; cursor: pointer; }
.se-path > div:first-child { padding-left: 12px; }
.se-path > div:not(:last-child)::after { content: ""; position: absolute; right: -9px; top: 50%; width: 16px; height: 16px; transform: translateY(-50%) rotate(45deg);
  border-top: 1px solid var(--line); border-right: 1px solid var(--line); background: inherit; z-index: 1; }
.se-path > div:hover { background: var(--blue-50); }
.se-path > div.on { background: var(--blue-50); }
.se-path > div.off { cursor: default; } .se-path > div.off:hover { background: var(--card); }
.se-path .k { display: flex; align-items: center; gap: 5px; font-size: 10.5px; font-weight: 700; letter-spacing: .4px; text-transform: uppercase; color: var(--muted); }
.se-path .k .ic { width: 13px; height: 13px; }
.se-path .v { font-size: 12.5px; font-weight: 700; color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 1px; }
.se-path .off .v { color: var(--muted); font-weight: 500; }
/* side column blocks */
.se-col { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.se-col .card { margin: 0; }
.se-h4 { display: flex; align-items: center; gap: 6px; font-size: 11px; letter-spacing: .5px; text-transform: uppercase; color: var(--text-2); font-weight: 700; margin: 0 0 6px; }
.se-h4 .ic { width: 14px; height: 14px; color: var(--blue); }
.se-kv { display: grid; grid-template-columns: 108px minmax(0, 1fr); gap: 5px 10px; font-size: 12.5px; }
.se-kv > span { color: var(--text-2); } .se-kv > b { color: var(--ink); font-weight: 600; min-width: 0; }
.se-bar { position: relative; height: 9px; background: var(--line-2); border-radius: 5px; }
.se-bar i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 5px; background: var(--blue); }
.se-bar i.behind { background: var(--warn); }
.se-bar em { position: absolute; top: -3px; bottom: -3px; width: 2px; background: var(--ink); }
.se-pick { display: flex; flex-direction: column; gap: 4px; }
.se-pick > div { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; align-items: center; padding: 7px 9px; border: 1px solid var(--line); border-radius: 8px; cursor: pointer; font-size: 12.5px; }
.se-pick > div:hover { border-color: var(--blue); }
.se-pick > div.on { border-color: var(--blue); background: var(--blue-50); box-shadow: inset 3px 0 0 var(--blue); }
.se-pick b { color: var(--ink); } .se-pick .sub { font-size: 11.5px; color: var(--text-2); margin-top: 1px; }
.se-btns { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
/* level list */
.se-lv { max-height: 520px; overflow-y: auto; margin: 0 -4px; padding: 0 4px; }
.se-lv > div { display: grid; grid-template-columns: 40px minmax(0, 1fr) repeat(4, 34px) 30px; gap: 6px; align-items: center; padding: 5px 4px; border-bottom: 1px solid var(--line-2);
  font-size: 12px; cursor: pointer; border-radius: 5px; }
.se-lv > div:hover { background: var(--blue-50); }
.se-lv > div.on { background: var(--blue-100); }
.se-lv > div.hd { cursor: default; font-size: 10.5px; font-weight: 700; color: var(--muted); text-transform: uppercase; letter-spacing: .3px; position: sticky; top: 0; background: var(--card); z-index: 1; }
.se-lv > div.hd:hover { background: var(--card); }
.se-lv b { color: var(--ink); }
.se-lv .c { height: 14px; border-radius: 3px; font-size: 9.5px; font-weight: 700; text-align: center; line-height: 14px; color: var(--ink); }
.se-lv .n { text-align: center; }
.se-lv .n span { display: inline-block; min-width: 18px; height: 18px; line-height: 18px; border-radius: 9px; font-size: 11px; font-weight: 700; color: #fff; }
/* observation list */
.se-obs > div { display: grid; grid-template-columns: 26px minmax(0, 1fr) auto; gap: 8px; align-items: start; padding: 7px 6px; border-radius: 7px; cursor: pointer; font-size: 12px; }
.se-obs > div:hover { background: var(--blue-50); }
.se-obs > div.on { background: var(--blue-50); box-shadow: inset 3px 0 0 var(--blue); }
.se-obs .li-ic { width: 26px; height: 26px; } .se-obs .li-ic .ic { width: 15px; height: 15px; }
.se-obs b { color: var(--ink); font-weight: 600; line-height: 1.3; display: block; }
.se-obs .sub { color: var(--text-2); font-size: 11.5px; margin-top: 1px; }
.se-obs .t { color: var(--text-2); white-space: nowrap; font-variant-numeric: tabular-nums; }
/* history */
.se-weeks { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 4px; }
.se-weeks > button { border: 1px solid var(--line); border-radius: 7px; padding: 6px 4px; text-align: center; background: var(--card); cursor: pointer; min-width: 0; }
.se-weeks > button:hover { border-color: var(--blue); }
.se-weeks > button.on { border-color: var(--blue); background: var(--blue); color: #fff; }
.se-weeks > button b { display: block; font-size: 12px; color: inherit; }
.se-weeks > button span { display: block; font-size: 10.5px; opacity: .8; margin-top: 1px; }
.se-weeks > button:not(.on) b { color: var(--ink); } .se-weeks > button:not(.on) span { color: var(--text-2); }
.se-range { width: 100%; margin: 10px 0 0; accent-color: var(--blue); }
.se-photo { position: relative; border-radius: 9px; overflow: hidden; aspect-ratio: 16 / 9; background: #cfd8e6; }
.se-photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.se-photo span { position: absolute; left: 8px; bottom: 8px; background: rgba(9,22,48,.78); color: #fff; font-size: 11px; font-weight: 600; border-radius: 4px; padding: 3px 8px; }
.se-tbl { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.se-tbl th { text-align: right; font-size: 10.5px; color: var(--muted); text-transform: uppercase; letter-spacing: .3px; font-weight: 700; padding: 4px 6px; }
.se-tbl th:first-child, .se-tbl td:first-child { text-align: left; }
.se-tbl td { text-align: right; padding: 6px; border-top: 1px solid var(--line-2); font-variant-numeric: tabular-nums; }
.se-tbl tr.click { cursor: pointer; } .se-tbl tr.click:hover td { background: var(--blue-50); }
.se-evf .cam-box:nth-child(2):not(:last-of-type) span { bottom: auto; top: 100%; margin: 3px 0 0; }
.se-early .vz text.dl[style*="fill"] { display: none; }
.se-cats { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
`;
    document.head.appendChild(s);
  }

  /* ---------- helpers ---------- */
  const SEV_TONE = { critical: 'crit', high: 'serious', medium: 'warn', low: 'info' };
  const SEV_W = { critical: 1, high: 0.7, medium: 0.4, low: 0.15 };
  const DONE = ['Completed', 'Verified'];
  const FZ_NAME = { N: 'North', S: 'South', E: 'East', W: 'West', Core: 'Core' };
  const FZ_GRID = { N: 'A–F × 1–3', S: 'A–F × 5–7', E: 'E–F × 4', W: 'A–B × 4', Core: 'C–D × 4–5' };
  const when = iso => iso.slice(0, 10) === D.now.date ? D.fmtTime(iso) : D.fmtDT(iso);
  const bld = bid => D.bld(bid) || D.bld('B');
  const lvl = (bid, n) => D.level(bid, n);
  /* level whose slab is being formed today (null when the frame is topped out) */
  const formingLevel = bid => { const r = (D._levels[bid] || []).find(l => l.structure > 0 && l.structure < 100); return r ? r.n : null; };
  const evsAtLevel = (bid, n) => D.events.filter(e => e.loc.bid === bid && e.loc.level === n);
  const siteZoneOf = sel => sel.site || bld(sel.bid).zone;

  /* select attributes: one place that writes the selection, so every click keeps the chain consistent */
  const selDo = patch => `data-do="sel|${Object.entries(patch).map(([k, v]) => `${k}=${v ?? ''}`).join(',')}"`;
  const selGo = (patch, route) => `data-go="sel:${Object.entries(patch).filter(([, v]) => v != null && v !== '').map(([k, v]) => `${k}=${v}`).join(',')}@${route}"`;

  /* the workfront and activity that the current selection points at */
  const wfOf = sel => (sel.wf && D.workfronts.find(w => w.id === sel.wf)) || null;
  const wfsAt = (bid, n, z) => D.workfronts.filter(w => w.bid === bid && w.level === n && (!z || w.z === z));
  const actOf = wf => wf && wf.activity ? D.activities.find(a => a.id === wf.activity) : null;
  /* observations behind a workfront (newest first); falls back to the level's observations */
  const obsFor = (sel, wf) => {
    const list = wf ? D.observations.filter(o => o.locId === wf.id) : [];
    const lv = D.levelId(sel.bid, sel.level);
    const at = list.length ? list : D.observations.filter(o => o.locId === lv || (o.bid === sel.bid && o.level === sel.level && o.eventId));
    return at.slice().sort((a, b) => a.at < b.at ? 1 : -1);
  };
  const focusObs = (sel, list) => list.find(o => o.id === sel.focus) || list.find(o => o.eventId && S.isOpen(o.eventId)) || list[0] || null;

  /* ---------- drill path bar (shared by every view) ---------- */
  const pathBar = (sel, vid) => {
    const b = bld(sel.bid), lv = lvl(sel.bid, sel.level), wf = wfOf(sel), act = actOf(wf);
    const ob = focusObs(sel, obsFor(sel, wf));
    const step = (k, icon, v, attr, on) => `<div class="${v ? '' : 'off'} ${on ? 'on' : ''}" ${v ? attr : ''}><div class="k">${I(icon)}${k}</div><div class="v" ${v ? `data-tip="${esc(v)}"` : ''}>${v ? esc(v) : 'Not selected'}</div></div>`;
    return `<div class="se-path">
      ${step('Project', 'briefcase', D.project.name, 'data-go="c-site/site"', vid === 'site')}
      ${step('Building', 'building', b.name, 'data-go="c-site/building"', vid === 'building')}
      ${step('Floor', 'slab', lv ? `${lv.label} · ${lv.status}` : '', 'data-go="c-site/floor"', vid === 'floor' && !sel.zone)}
      ${step('Zone', 'mappin', sel.zone ? `${FZ_NAME[sel.zone]} · ${FZ_GRID[sel.zone]}` : '', 'data-go="c-site/floor"', vid === 'floor' && sel.zone && !wf)}
      ${step('Workfront', 'hardhat', wf ? wf.id : '', 'data-go="c-site/floor"', vid === 'floor' && !!wf)}
      ${step('Activity', 'gantt', act ? `${act.id} · ${act.pct}%` : '', act ? `data-do="ent|${act.id}"` : '')}
      ${step('Observation', 'eye', ob ? `${ob.id} · ${when(ob.at)}` : '', ob ? `data-do="ent|${ob.id}"` : '')}</div>`;
  };

  /* ======================= view: site ======================= */
  const SITE_LAYERS = [['alerts', 'Alerts'], ['progress', 'Progress'], ['risk', 'Risk'], ['equipment', 'Equipment'], ['workforce', 'Workforce'], ['logistics', 'Logistics'], ['cameras', 'Cameras']];
  const ZONE_BID = { twA: 'A', twB: 'B', twC: 'C', podium: 'P', ramp: 'P' };
  const zoneClick = k => ZONE_BID[k] ? selDo({ site: k, bid: ZONE_BID[k] }) : selDo({ site: k });
  /* open events by site zone (an event on a machine counts where the machine stands) */
  const evZone = e => e.loc.site;
  const sitePins = (layer, evs) => {
    if (!['alerts', 'progress', 'risk'].includes(layer)) return [];
    const by = {};
    evs.forEach(e => { (by[evZone(e)] = by[evZone(e)] || []).push(e); });
    const pins = [];
    Object.entries(by).forEach(([k, list]) => list.forEach((e, i) => {
      if (layer !== 'alerts' && e.sev !== 'critical' && e.sev !== 'high') return;
      pins.push({ type: 'alert', zone: k, dx: (i - (list.length - 1) / 2) * 28, dy: Z[k] && Z[k].tower ? 22 : 0, tone: SEV_TONE[e.sev],
        icon: D.domainIcon[e.domain] || 'alert', go: `c-event/${e.id}/overview`, pulse: e.sev === 'critical',
        tip: `<b>${esc(e.id)} · ${esc(e.short)}</b><br>${esc(e.where)} · ${when(e.detectedAt)}<br>${esc(S.eventStatus(e.id))}` });
    }));
    return pins;
  };
  const siteOptions = (layer, sel, evs) => {
    const k = siteZoneOf(sel), r = (Z[k] || Z.twB).rect, pad = 6;
    const ring = { pts: [[r[0] - pad, r[1] - pad], [r[0] + r[2] + pad, r[1] - pad], [r[0] + r[2] + pad, r[1] + r[3] + pad], [r[0] - pad, r[1] + r[3] + pad], [r[0] - pad, r[1] - pad]], tone: 'info' };
    const o = { h: 540, click: zoneClick, ctlLeft: 1, note: false, paths: Z[k] && !Z[k].road ? [ring] : [], pins: sitePins(layer, evs) };
    if (layer === 'alerts') o.legend = 'site';
    else if (layer === 'cameras') { o.layer = 'cameras'; o.pins = []; }
    else o.layer = layer;
    if (layer === 'risk') {
      o.risk = {};
      evs.forEach(e => { const z = evZone(e); o.risk[z] = Math.min(1, (o.risk[z] || 0) + SEV_W[e.sev] * 0.6); });
    }
    if (layer === 'workforce') { o.crews = {}; D.buildings.forEach(b => { o.crews[b.zone] = { n: b.workforce.actual, plan: b.workforce.planned, do: `sel|site=${b.zone},bid=${b.bid}` }; }); }
    if (layer === 'equipment') o.mc50 = S.isActive('INT-05');
    return o;
  };

  /* selected zone panel: a building, or a yard / gate / utility zone */
  const zonePanel = (sel, evs) => {
    const k = siteZoneOf(sel), zEnt = D.zones.find(z => z.key === k), bid = ZONE_BID[k] && k !== 'ramp' ? ZONE_BID[k] : null;
    const here = evs.filter(e => evZone(e) === k);
    const cams = D.cameras.filter(c => c.zone === k);
    const evList = here.length ? here.map(e => U.eventRow(e)).join('') : `<p class="small t2" style="margin:4px 0">No open events in this zone.</p>`;
    let body;
    if (bid) {
      const b = bld(bid), behind = b.planned - b.actual > 3, fl = formingLevel(bid), wfs = D.workfronts.filter(w => w.bid === bid);
      body = `<div class="se-photo" style="aspect-ratio:16/6">${U.thumb(b.img, b.name)}<span>${esc(b.name)} · ${esc(b.levelsLabel)}</span></div>
        <div class="row between mt small"><b class="ink">${b.actual}% complete</b><span class="t2">plan ${b.planned}%</span></div>
        <div class="se-bar" style="margin:5px 0 10px"><i class="${behind ? 'behind' : ''}" style="width:${b.actual}%"></i><em style="left:calc(${b.planned}% - 1px)"></em></div>
        <div class="se-kv"><span>Stage</span><b>${esc(b.stage)}</b>
          <span>Workforce</span><b>${VQ.fmt(b.workforce.actual)} on site of ${VQ.fmt(b.workforce.planned)} planned</b>
          ${b.crane ? `<span>Crane / hoist</span><b>${U.chip(b.crane, { short: 1 })} ${b.hoist ? U.chip(b.hoist, { short: 1 }) : ''}</b>` : ''}
          <span>Workfronts</span><b>${wfs.length} active</b><span>Cameras</span><b>${cams.length} in this zone</b></div>
        <div class="se-btns">${UI.btn(`Open ${b.name} model`, { sm: 1, primary: 1, icon: 'building', go: 'c-site/building' })}
          ${fl != null || sel.level != null ? `<button class="btn sm" ${selGo({ bid, level: sel.bid === bid && sel.level != null ? sel.level : fl ?? b.lo }, 'c-site/floor')}>${I('slab')}Floor plan ${D.levelLabel(bid, sel.bid === bid && sel.level != null ? sel.level : fl ?? b.lo)}</button>` : ''}</div>`;
    } else {
      const eq = D.equipment.filter(e => e.zone === k), mats = D.materials.filter(m => m.zone === k);
      const cam = cams.find(c => c.status === 'online' && c.img);
      body = `${cam ? `<div style="margin-bottom:10px">${U.frame(cam.img, [], { label: cam.id, live: true, status: 'ok', foot: esc(cam.name), do: `ent|${cam.id}` })}</div>` : ''}<div class="se-kv"><span>Zone</span><b>${esc(zEnt ? zEnt.note : '')}</b>
        ${eq.length ? `<span>Equipment</span><b>${U.chips(eq.map(e => e.id), { short: 1 })}</b>` : ''}
        ${mats.length ? `<span>Materials</span><b>${U.chips(mats.map(m => m.id))}</b>` : ''}
        <span>Cameras</span><b>${cams.length ? U.chips(cams.map(c => c.id), { short: 1 }) : 'None listed for this zone'}</b></div>
        <div class="se-btns">${zEnt ? `<button class="btn sm" data-do="ent|${zEnt.id}">${I('info')}Zone details</button>` : ''}
          ${['yard1', 'yard2', 'gate1', 'gate2', 'haul', 'rmc'].includes(k) ? UI.btn('Yards and gates', { sm: 1, icon: 'box', go: 'c-materials/logistics' }) : ''}</div>`;
    }
    const crumbId = bid ? bld(bid).id : zEnt ? zEnt.id : 'SITE-SBP';
    return UI.card(esc((Z[k] || {}).long || (zEnt || {}).name || k), `${U.crumb(crumbId)}<div class="mt">${body}</div>
      <div class="se-h4" style="margin-top:14px">${I('alert')}Open events here <span class="muted">· ${here.length}</span></div>${evList}`,
    { icon: 'mappin', right: '<span class="small t2">Selected zone</span>' });
  };

  /* every zone with its open events, as a quick index next to the plan */
  const zoneIndex = (sel, evs) => {
    const keys = ['twA', 'twB', 'twC', 'podium', 'ramp', 'yard1', 'yard2', 'gate2'];
    const k0 = siteZoneOf(sel);
    return UI.card('Open events by zone', `<div class="se-pick" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr))">${keys.map(k => {
      const list = evs.filter(e => evZone(e) === k), top = list[0];
      return `<div class="${k === k0 ? 'on' : ''}" ${zoneClick(k)}><div><b>${esc(Z[k].long)}</b><div class="sub">${top ? esc(top.short) + (list.length > 1 ? ` and ${list.length - 1} more` : '') : 'No open events'}</div></div>
        <div>${top ? U.sevPill(top.sev) : UI.pill('Clear', 'good')}</div></div>`;
    }).join('')}</div>`, { icon: 'layers' });
  };

  const siteView = sel => {
    const layer = VQ.state.sl || 'alerts', evs = S.activeEvents();
    const map = `<div class="card flush"><div class="card-h" style="padding:12px 14px 0;margin-bottom:10px"><h3>Site plan</h3><div class="right">${UI.seg('sl', SITE_LAYERS, layer)}</div></div>`
      + VQ.Site.render(siteOptions(layer, sel, evs)) + `</div>`;
    return `<div class="grid g-5-3" style="align-items:start"><div class="se-col">${map}${zoneIndex(sel, evs)}</div><div class="se-col">${zonePanel(sel, evs)}</div></div>`;
  };

  /* guardrail reinstated (INT-08) and bay re-spaced (INT-10) remove the gap and the bay from the plans */
  const tc08Done = () => DONE.includes(S.int('INT-08').status);
  const tc10Done = () => DONE.includes(S.int('INT-10').status);

  /* ======================= view: building ======================= */
  const B_LAYERS = [['structure', 'Structure'], ['mep', 'MEP'], ['facade', 'Facade'], ['finishes', 'Finishes'], ['risk', 'Risk']];
  /* risk per level: open events weighted by severity, plus a little for closed observations in the last 8 weeks */
  const levelRisk = bid => {
    const out = {};
    D._levels[bid].forEach(l => {
      const ev = evsAtLevel(bid, l.n).filter(e => S.isOpen(e.id)).reduce((s, e) => s + SEV_W[e.sev], 0);
      const obs = D.observations.filter(o => o.bid === bid && o.level === l.n && o.status === 'Closed').length;
      out[l.n] = Math.min(1, ev * 0.6 + obs * 0.04);
    });
    return out;
  };
  const towerPins = (bid, cur) => {
    const pins = [];
    D.events.filter(e => e.loc.bid === bid && e.loc.level != null && S.isOpen(e.id)).sort((a, b) => D.sevOrder[a.sev] - D.sevOrder[b.sev]).forEach(e => {
      if (pins.some(p => p.level === e.loc.level)) return; /* one tag per level: the most severe (events are severity-ordered below) */
      pins.push({ level: e.loc.level, zone: e.loc.z || 'S', tone: SEV_TONE[e.sev], icon: D.domainIcon[e.domain], label: `${e.id} · ${e.short}`,
        sub: `${D.levelLabel(bid, e.loc.level)}${e.loc.z ? ' · ' + FZ_NAME[e.loc.z] : ''} · ${when(e.detectedAt)}`, go: `c-event/${e.id}/overview` });
    });
    return pins.sort((a, b) => b.level - a.level).slice(0, 4).map(p => ({ ...p, level: p.level === cur ? cur : p.level }));
  };
  const levelList = (bid, sel, layer) => {
    const rows = D.levels(bid).slice().reverse();
    const cell = (k, v) => { const fill = VQ.Bim.color(k, v); return `<div class="c" style="background:${fill || '#f2f5f9'};${fill ? '' : 'border:1px dashed #dfe5ee'}" data-tip="${k.toUpperCase()} ${v}%">${v ? v : ''}</div>`; };
    const open = n => evsAtLevel(bid, n).filter(e => S.isOpen(e.id));
    return `<div class="se-lv"><div class="hd"><div>Level</div><div>Status</div><div class="n">Str</div><div class="n">MEP</div><div class="n">Fac</div><div class="n">Fin</div><div class="n">Ev</div></div>
      ${rows.map(l => { const ev = open(l.n), top = ev.sort((a, b) => D.sevOrder[a.sev] - D.sevOrder[b.sev])[0];
        return `<div class="${l.n === sel.level && bid === sel.bid ? 'on' : ''}" ${selGo({ bid, level: l.n }, 'c-site/floor')} data-tip="${esc(`${l.name}: ${l.status}${l.actualOn ? ' · slab poured ' + D.fmtDate(l.actualOn, 'y') : ''}`)}">
          <b>${l.label}</b><div class="small t2" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(l.status)}</div>
          ${cell('structure', l.structure)}${cell('mep', l.mep)}${cell('facade', l.facade)}${cell('finishes', l.finishes)}
          <div class="n">${top ? `<span style="background:var(--${SEV_TONE[top.sev]})">${ev.length}</span>` : ''}</div></div>`; }).join('')}</div>`;
    void layer;
  };
  const buildingView = sel => {
    const bid = sel.bid === 'P' ? 'P' : sel.bid, b = bld(bid), layer = VQ.state.bl || 'structure';
    const bseg = `<div class="seg">${D.buildings.map(x => `<button class="${x.bid === bid ? 'on' : ''}" ${selDo({ bid: x.bid, site: x.zone })}>${esc(x.bid === 'P' ? 'Podium' : x.name)}</button>`).join('')}</div>`;
    const cur = formingLevel(bid), tc02Down = !DONE.includes(S.int('INT-13').status);
    let fig;
    if (bid === 'P') {
      /* the podium is three levels under the towers: the level stack reads better than a one-storey model */
      fig = VQ.Bim.stack({ h: 200, layer: layer === 'risk' ? 'risk' : layer, buildings: [{ id: 'P', name: 'Podium & basements', levels: [-2, -1, 0] }],
        values: layer === 'risk' ? { P: levelRisk('P') } : undefined, click: (x, n) => selGo({ bid: 'P', level: n }, 'c-site/floor') })
        + `<div class="se-photo mt" style="aspect-ratio:16/6">${U.thumb(b.img, b.name)}<span>${esc(b.name)} · ${esc(b.levelsLabel)}</span></div>`;
    } else {
      fig = VQ.Bim.tower({ bid, h: 600, layer, current: cur ?? undefined, highlight: sel.bid === bid ? sel.level : undefined,
        values: layer === 'risk' ? levelRisk(bid) : undefined, pins: towerPins(bid, cur),
        cranes: bid === 'B' ? [{ id: 'TC-02', side: 'S', tone: tc02Down ? 'crit' : 'good' }] : undefined,
        edgeGap: bid === 'B' && !tc08Done() ? { side: 'N', from: 'C', to: 'D' } : undefined, bay: bid === 'B' && !tc10Done() ? D.event('EV-03').loc.bay : undefined,
        sub: `${b.levelsLabel} · ${b.actual}% complete, plan ${b.planned}%`, click: n => selGo({ bid, level: n }, 'c-site/floor') });
    }
    const wfs = D.workfronts.filter(w => w.bid === bid);
    const side = UI.card(`${esc(b.name)} levels`, `<div class="se-kv" style="margin-bottom:10px"><span>Stage</span><b>${esc(b.stage)}</b>
        <span>Progress</span><b>${b.actual}% actual · ${b.planned}% planned</b><span>Workforce</span><b>${VQ.fmt(b.workforce.actual)} of ${VQ.fmt(b.workforce.planned)}</b>
        <span>Workfronts</span><b>${wfs.map(w => `<a ${w.level != null ? selGo({ bid, level: w.level, zone: w.z || '', wf: w.id }, 'c-site/floor') : `data-do="ent|${w.id}"`}>${esc(w.id)}</a>`).join(' · ')}</b></div>
      ${levelList(bid, sel, layer)}<div class="card-note mt">Click a level to open its floor plan. Cells show % complete by package; Ev counts open events.</div>`, { icon: 'slab' });
    return `<div class="grid g-5-3"><div class="card"><div class="card-h"><h3>BIM view</h3><div class="right">${bseg}${UI.seg('bl', B_LAYERS, layer)}</div></div>${fig}
      <div class="card-note">${bid === 'P' ? 'Click a level for its floor plan; the level list marks the selected one.'
        : `${cur != null ? `${D.levelLabel(bid, cur)} slab is being formed. ` : ''}The outlined level is the selected one. Event tags open the investigation.`}</div></div>${side}</div>`;
  };

  /* ======================= view: floor ======================= */
  /* event positions on the floor grid (x 0–5 = A–F, y 0–6 = rows 1–7) */
  const EV_POS = { 'EV-02': { x: 2.5, y: 0.35 }, 'EV-03': { x: 1.5, y: 1.35 }, 'EV-08': { x: 4.5, y: 0.55 }, 'EV-01': { x: 2.5, y: 5.1 }, 'EV-09': { x: 1.6, y: 5.5 },
    'EV-10': { x: 4.2, y: 3 }, 'EV-11': { x: 3.6, y: 1.1 }, 'EV-12': { x: 2.8, y: 3.25 }, 'EV-06': { x: 0.7, y: 5.5 }, 'EV-07': { x: 4.2, y: 3.2 } };
  const ZC = { N: [2.5, 1], S: [2.5, 5], E: [4, 3], W: [1, 3], Core: [2.5, 3] };

  const floorPlan = (sel, evs) => {
    const bid = sel.bid, n = sel.level, isB12 = bid === 'B' && n === 12, wf = wfOf(sel);
    const zoneWf = z => (wfsAt(bid, n, z)[0] || {}).id || '';
    /* data dir: 0 = east, 90 = south; the floor plan counts 0 = north. A camera north of the slab is drawn on the slab edge,
       west of the gap leader, so it does not sit under the grid bubbles */
    const camAt = fp => fp.y < 0 ? { x: Math.abs(fp.x - 2.5) < 0.8 ? 1.7 : fp.x, y: 0.08 } : { x: fp.x, y: fp.y };
    const cams = D.cameras.filter(c => c.bid === bid && c.level === n && c.fp).map(c => ({ ...camAt(c.fp), dir: (c.fp.dir + 90) % 360, range: 1.6,
      label: c.id, do: `ent|${c.id}`, tone: c.status === 'online' ? 'navy' : 'gray', tip: `<b>${esc(c.id)}</b> · ${esc(c.name)}` }));
    const obsSel = focusObs(sel, obsFor(sel, wf));
    const pins = evs.map((e, i) => {
      const p = EV_POS[e.id] || { x: (ZC[e.loc.z] || ZC.Core)[0] + i * 0.3, y: (ZC[e.loc.z] || ZC.Core)[1] };
      const ob = D.observations.filter(o => o.eventId === e.id).sort((a, b) => a.at < b.at ? 1 : -1)[0];
      const open = S.isOpen(e.id);
      return { ...p, tone: open ? SEV_TONE[e.sev] : 'good', icon: open ? D.domainIcon[e.domain] : 'check', sel: obsSel && ob && obsSel.id === ob.id,
        do: ob ? `sel|focus=${ob.id}${e.loc.wf ? ',wf=' + e.loc.wf + ',zone=' + (e.loc.z || '') : ''}` : `event|${e.id}`,
        tip: `<b>${esc(e.id)} · ${esc(e.short)}</b><br>${esc(S.eventStatus(e.id))} · ${when(e.detectedAt)}<br>Click to show its camera evidence` };
    });
    const o = { bid, level: n, h: 560, zones: true, zone: sel.zone || undefined, zoneClick: z => selDo({ zone: z, wf: zoneWf(z) }),
      workfronts: wfsAt(bid, n).filter(w => w.z).map(w => ({ zone: w.z, label: w.id, sub: w.status, tone: w.id === sel.wf ? 'info' : 'gray', do: `sel|zone=${w.z},wf=${w.id}` })),
      cameras: cams, pins, title: `${bld(bid).name} ${D.levelLabel(bid, n)} · floor plan`, sub: `Grid A–F × 1–7 · ${lvl(bid, n) ? lvl(bid, n).status : ''}` };
    if (bid === 'B') o.craneReach = { label: 'TC-01 reach' };
    if (isB12 && !tc08Done()) {
      const e2 = D.event('EV-02');
      o.edgeGap = { side: 'N', from: 'C', to: 'D', label: 'Guardrail gap · 6 m', sub: `${e2.id} · ${when(e2.detectedAt)} · ${e2.conf}%`, go: 'c-event/EV-02/evidence', legend: 'Guardrail gap (EV-02)' };
    }
    if (isB12 && !tc10Done()) {
      const e3 = D.event('EV-03');
      o.bay = e3.loc.bay; o.bayLabel = `Bay ${e3.loc.bay} · spacing check`; o.baySub = 'Visual estimate · hold point ITP-STR-07'; o.bayGo = 'c-event/EV-03/evidence';
    }
    if (bid === 'P' && n === -1 && S.isOpen('EV-06')) o.hazards = [{ bays: 'A6–B7', label: 'EX-07 swing radius', tone: 'warn', go: 'c-event/EV-06/overview' }];
    return VQ.Bim.floor(o);
  };

  /* evidence frame for an observation: the event frame taken at that time, else the event's lead frame */
  const obsFrame = ob => {
    if (!ob) return '';
    const t = D.fmtDT(ob.at);
    let f = null, ev = ob.eventId ? D.event(ob.eventId) : null;
    D.events.forEach(e => (e.evidence || []).forEach(x => { if (!f && x.cam === ob.cam && x.t.startsWith(t)) { f = x; ev = ev || e; } }));
    if (!f && ev) f = ev.evidence.find(x => x.cam === ob.cam) || ev.evidence[0];
    if (!f) return '';
    const cam = D.get(f.cam);
    return U.frame(f.file, f.boxes, { label: f.cam || 'Reference', time: f.t, live: !!cam && cam.kind !== 'drone', liveText: 'REC', status: 'ok',
      topRight: ob.conf ? `${ob.conf}% confidence` : '', foot: esc(f.caption || ''), go: ev ? `c-event/${ev.id}/evidence` : null });
  };

  const drillColumn = (sel, evs) => {
    const bid = sel.bid, n = sel.level, wf = wfOf(sel), act = actOf(wf), lv = lvl(bid, n);
    const zEvs = z => evs.filter(e => e.loc.z === z && S.isOpen(e.id)).length;
    /* zone */
    const zoneSeg = `<div class="seg" style="display:flex">${Object.keys(FZ_NAME).map(z => `<button class="${sel.zone === z ? 'on' : ''}" style="flex:1" ${selDo({ zone: z, wf: (wfsAt(bid, n, z)[0] || {}).id || '' })}>${FZ_NAME[z]}${zEvs(z) ? ` (${zEvs(z)})` : ''}</button>`).join('')}</div>`;
    const zoneTxt = sel.zone ? `<div class="small t2 mt">${FZ_NAME[sel.zone]} zone · grid ${FZ_GRID[sel.zone]} · ${wfsAt(bid, n, sel.zone).length} workfront${wfsAt(bid, n, sel.zone).length === 1 ? '' : 's'} · ${zEvs(sel.zone)} open event${zEvs(sel.zone) === 1 ? '' : 's'}</div>` : `<div class="small t2 mt">Pick a zone on the plan or here.</div>`;
    /* workfronts on this level */
    const wfs = wfsAt(bid, n);
    const wfBlock = wfs.length ? `<div class="se-pick">${wfs.map(w => `<div class="${w.id === sel.wf ? 'on' : ''}" ${selDo({ zone: w.z || '', wf: w.id })}>
        <div style="min-width:0"><b>${esc(w.id)}</b><div class="sub">${esc(w.name)} · ${esc(w.status)}</div></div>${w.crane ? UI.pill(w.crane, w.crane === 'TC-02' && !DONE.includes(S.int('INT-13').status) ? 'high' : 'info') : ''}</div>`).join('')}</div>
        ${wf ? `<div class="small t2 mt">${esc(wf.note || '')}${D.crews.filter(c => c.wf === wf.id).map(c => ` Crew ${U.chip(c.id, { short: 1 })} ${c.actual} of ${c.planned}.`).join('')}</div>` : ''}`
      : `<p class="small t2" style="margin:0">No active workfront on ${lv ? lv.label : 'this level'}. Structure ${lv ? lv.structure : 0}%, MEP ${lv ? lv.mep : 0}%, finishes ${lv ? lv.finishes : 0}%.</p>`;
    /* activity */
    let actBlock = '';
    if (act) {
      const fc = S.actFc(act.id), late = D.days(act.blFinish, fc.fcFinish);
      actBlock = `<div class="row between" style="gap:8px"><a data-do="ent|${act.id}" class="b">${esc(act.id)} · ${esc(act.name)}</a>${act.critical ? UI.pill('Critical path', 'high') : ''}</div>
        <div class="row" style="gap:8px;margin:6px 0"><div class="grow">${C.meter(act.pct, act.status === 'Delayed' ? 'warn' : '')}</div><b class="ink small">${act.pct}%</b></div>
        <div class="se-kv"><span>Baseline finish</span><b>${D.fmtDate(act.blFinish, 'w')}</b><span>Forecast finish</span><b class="${late > 0 ? 'up-bad' : ''}">${D.fmtDate(fc.fcFinish, 'w')}${late > 0 ? ` · +${late} d` : ''}</b>
          <span>Status</span><b>${esc(act.status)}</b></div>
        <div class="se-btns"><button class="btn sm" data-go="c-progress/sequence">${I('gantt')}Sequence and critical path</button></div>`;
    }
    /* observations */
    const list = obsFor(sel, wf), ob = focusObs(sel, list);
    const tagged = wf && list.some(o => o.locId === wf.id);
    const obsNote = wf && list.length && !tagged ? `<div class="small t2" style="margin-bottom:6px">Nothing is tagged to ${esc(wf.id)} yet; these are the observations on ${esc(lv ? lv.label : '')}.</div>` : '';
    const obsBlock = list.length ? `${obsNote}<div class="se-obs">${list.slice(0, 6).map(o => {
      const tone = o.status === 'Compliant' ? 'good' : o.eventId && S.isOpen(o.eventId) ? SEV_TONE[o.sev] || 'info' : 'info';
      return `<div class="${ob && o.id === ob.id ? 'on' : ''}" ${selDo({ focus: o.id })}><div class="li-ic tone-${tone}">${I(o.status === 'Compliant' ? 'check' : D.domainIcon[o.domain] || 'eye')}</div>
        <div style="min-width:0"><b>${esc(o.label)}</b><div class="sub">${o.id} · ${esc(o.cam)}${o.conf ? ` · ${o.conf}%` : ''}${o.eventId ? ` · ${o.eventId}` : ` · ${esc(o.status)}`}</div></div><div class="t">${when(o.at)}</div></div>`;
    }).join('')}</div>
      ${ob ? `<div class="mt se-evf">${obsFrame(ob)}</div><div class="se-btns">${ob.eventId ? UI.btn(`Open ${ob.eventId} investigation`, { sm: 1, primary: 1, icon: 'arrow', go: `c-event/${ob.eventId}/evidence` }) : ''}
        <button class="btn sm" data-do="ent|${ob.id}">${I('info')}Observation record</button></div>` : ''}`
      : `<p class="small t2" style="margin:0">No camera observations recorded on this level in the last 8 weeks.</p>`;
    const block = (icon, title, body) => `<div class="card"><div class="se-h4">${I(icon)}${title}</div>${body}</div>`;
    return `<div class="se-col">${block('mappin', 'Zone', zoneSeg + zoneTxt)}${block('hardhat', 'Workfront', wfBlock)}${act ? block('gantt', 'Activity', actBlock) : ''}${block('eye', 'Observations and camera evidence', obsBlock)}</div>`;
  };

  const floorView = sel => {
    const bid = sel.bid, b = bld(bid);
    const n = sel.level != null && lvl(bid, sel.level) ? sel.level : formingLevel(bid) ?? b.lo;
    if (n !== sel.level) S.select({ level: n }, true);
    const s2 = { ...sel, level: n };
    const evs = evsAtLevel(bid, n);
    const lvSel = `<div class="row" style="gap:6px"><button class="btn sm ghost" ${n > b.lo ? selDo({ level: n - 1 }) : 'disabled'} aria-label="Level below">${I('down')}</button>
      <b class="ink">${D.levelLabel(bid, n)}</b><button class="btn sm ghost" ${n < b.hi ? selDo({ level: n + 1 }) : 'disabled'} aria-label="Level above">${I('up')}</button></div>`;
    const bseg = `<div class="seg">${D.buildings.map(x => `<button class="${x.bid === bid ? 'on' : ''}" ${selDo({ bid: x.bid, site: x.zone })}>${esc(x.bid === 'P' ? 'Podium' : x.name)}</button>`).join('')}</div>`;
    const openEv = evs.filter(e => S.isOpen(e.id));
    const camFrames = D.cameras.filter(c => c.bid === bid && c.level === n && c.img).slice(0, 3);
    const camStrip = camFrames.length ? UI.card('Cameras on this level', `<div class="grid g${Math.max(2, camFrames.length)}" style="margin:0;gap:10px">${camFrames.map(c => {
      const ev = D.events.find(e => (e.evidence || []).some(x => x.cam === c.id && x.file === c.img)), f = ev && ev.evidence.find(x => x.cam === c.id && x.file === c.img);
      return U.frame(c.img, f && S.isOpen(ev.id) ? f.boxes.slice(0, 1) : [], { label: c.id, time: f ? f.t : '', live: c.status === 'online', status: 'ok', foot: esc(c.mount || c.name), do: `ent|${c.id}`,
        topRight: f && ev.conf && S.isOpen(ev.id) ? `${ev.conf}% confidence` : '' });
    }).join('')}</div>`, { icon: 'camera' }) : '';
    return `<div class="grid g-5-3"><div><div class="card" style="margin-bottom:12px"><div class="card-h"><h3>${esc(b.name)} · ${D.levelLabel(bid, n)} floor plan</h3><div class="right">${bseg}${lvSel}</div></div>
      ${floorPlan(s2, evs)}<div class="card-note">${openEv.length ? `${openEv.length} open event${openEv.length === 1 ? '' : 's'} on this level. Click a pin for its camera evidence, a zone or workfront to drill down.` : 'No open events on this level. Click a zone or workfront to drill down.'}</div></div>${camStrip}</div>
      ${drillColumn(s2, evs)}</div>`;
  };

  /* ======================= view: history ======================= */
  const HIST_IMG = ['cx-drone-survey.jpg', 'cx-site-aerial.jpg']; /* aerial survey frames; data.js lists two product shots of the drone itself */
  const historyView = () => {
    const i = S.asOf(), p = D.progressAt(i), h = D.history[i], prev = i > 0 ? D.history[i - 1] : null;
    const photo = /^drone-/.test(h.photo) ? HIST_IMG[i % 2] : h.photo;
    const weeks = `<div class="se-weeks">${D.weeks.map((w, k) => `<button class="${k === i ? 'on' : ''}" data-do="asof|${k}"><b>${D.fmtDate(w)}</b><span>${D.progressSeries.project.actual[k]}%</span></button>`).join('')}</div>
      <input class="se-range" type="range" min="0" max="${D.weeks.length - 1}" value="${i}" aria-label="As-of week" onchange="VQ.cxs.setAsOf(this.value)">`;
    const scrub = UI.card(`As of ${esc(p.label)}`, weeks, { icon: 'clock',
      right: `<span class="small t2">Project <b class="ink">${p.project.actual}%</b> actual · ${p.project.planned}% planned</span>${i !== D.now.weekIdx ? `<button class="btn sm" data-do="asof|${D.now.weekIdx}">${I('refresh')}Back to today</button>` : ''}` });
    /* building progress replay */
    const values = {}, current = {};
    D.buildings.forEach(b => { values[b.bid] = {}; D.levels(b.bid, i).forEach(l => { values[b.bid][l.n] = l.structure; });
      const top = p.buildings[b.bid].topSlab; if (b.bid !== 'P' && top != null && top < b.hi) current[b.bid] = top + 1; });
    const stack = VQ.Bim.stack({ h: 340, layer: 'structure', values, current, asOf: p.label, legendBelow: true, click: (bid, n) => selGo({ bid, level: n }, 'c-site/floor') });
    const curve = VQ.Viz.scurve({ labels: D.progressSeries.labels, planned: D.progressSeries.project.planned, actual: D.progressSeries.project.actual.slice(0, i + 1),
      asOf: i, asOfLabel: D.fmtDate(D.weeks[i]), h: 200, yMin: 50, yMax: 70, names: { planned: 'Planned', actual: 'Actual' } });
    /* the curve's gap label sits left of the as-of line and would run into the y-axis on the first weeks; the header carries the gap there */
    const replay = UI.card('Building progress replay', `<div class="grid ${i < 4 ? 'se-early' : ''}" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr);margin:0;gap:16px">${stack}
      <div><div class="small b ink" style="margin-bottom:4px">Project progress, budget-weighted</div>${curve}</div></div>`, { icon: 'building' });
    /* drone survey for the week */
    const rows = D.buildings.map(b => { const a = h.progress[b.bid], pl = p.buildings[b.bid].planned, d = prev ? Math.round((a - prev.progress[b.bid]) * 10) / 10 : null;
      return `<tr class="click" ${selGo({ bid: b.bid }, 'c-site/building')}><td><b class="ink">${esc(b.name)}</b></td><td>${a}%</td><td>${pl}%</td>
        <td class="${a - pl < -3 ? 'up-bad' : ''}">${a - pl > 0 ? '+' : ''}${Math.round((a - pl) * 10) / 10}</td><td>${d != null ? `+${d}` : ''}</td></tr>`; }).join('');
    const survey = UI.card('Weekly drone survey', `<div class="se-photo">${U.thumb(photo, h.source)}<span>${esc(h.source)} · ${D.fmtDate(h.date, 'w')}</span></div>
      <ul style="margin:10px 0 8px;padding-left:18px;font-size:12.5px;line-height:1.5">${h.notes.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <table class="se-tbl"><thead><tr><th>Building</th><th>Actual</th><th>Plan</th><th>Gap</th><th>In week</th></tr></thead><tbody>${rows}</tbody></table>`, { icon: 'drone' });
    /* historical observations that week */
    const end = D.addDays(h.date, 7);
    const obs = D.observations.filter(o => o.at >= h.date && o.at < end).sort((a, b) => a.at < b.at ? 1 : -1);
    const cats = {};
    const catOf = o => (D.obsCats[o.cat] || {}).label || `${o.domain} record`;
    obs.forEach(o => { cats[catOf(o)] = (cats[catOf(o)] || 0) + 1; });
    const first = D.observations.reduce((m, o) => o.at < m ? o.at : m, '9999');
    const obsBody = obs.length ? `<div class="se-cats">${Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([l, c]) => UI.pill(`${l} · ${c}`, 'gray')).join('')}</div>
      <div class="se-obs" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 12px">${obs.slice(0, 10).map(o => `<div data-do="ent|${o.id}">
        <div class="li-ic tone-${o.eventId ? SEV_TONE[o.sev] || 'info' : o.status === 'Compliant' ? 'good' : 'info'}">${I(D.domainIcon[o.domain] || 'eye')}</div>
        <div style="min-width:0"><b>${esc(o.label)}</b><div class="sub">${o.bid ? esc(bld(o.bid).name) + ' ' + D.levelLabel(o.bid, o.level) : esc(D.name(o.locId))} · ${esc(o.cam)}${o.contractor ? ' · ' + esc(D.name(o.contractor)) : ''}</div></div>
        <div class="t">${D.fmtDT(o.at)}<div class="sub">${esc(o.status)}</div></div></div>`).join('')}</div>
      ${obs.length > 10 ? `<div class="card-note mt">${obs.length - 10} more this week. ${UI.viewAll('c-safety/events')}</div>` : ''}`
      : `<p class="small t2" style="margin:0">Camera analytics history in this demo starts the week of ${D.fmtDate(first.slice(0, 10), 'y')}. Pick a later week to see that week’s observations.</p>`;
    const obsCard = UI.card(`Observations, week of ${D.fmtDate(h.date)}`, obsBody, { icon: 'eye', right: `<span class="small t2">${obs.length} recorded</span>` });
    return `${scrub}<div class="grid g-5-3">${replay}${survey}</div>${obsCard}`;
  };

  VQ.screen('c-site', {
    ws: 'construction',
    title: 'Site Explorer',
    sub: () => `${esc(D.project.name)} · ${esc(D.site.area)} · navigate building, floor, zone, workfront, activity and observation`,
    tabs: [['site', 'Site plan'], ['building', 'Building'], ['floor', 'Floor & workfront'], ['history', 'Site history']],
    views: {
      site: { render: ctx => `<div class="se">${pathBar(S.sel(), ctx.vid)}${siteView(S.sel())}</div>` },
      building: { render: ctx => `<div class="se">${pathBar(S.sel(), ctx.vid)}${buildingView(S.sel())}</div>` },
      floor: { render: ctx => { const html = floorView(S.sel()); return `<div class="se">${pathBar(S.sel(), ctx.vid)}${html}</div>`; } },
      history: { render: ctx => `<div class="se">${pathBar(S.sel(), ctx.vid)}${historyView()}</div>` },
    },
  });
})();

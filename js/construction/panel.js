/* =========================================================
   VizionIQ for Construction · shared UI helpers (VQ.cxu) and the right-hand side panel (VQ.cxp)
   VQ.cxu: ₹ formatting, Confirmed/Estimated badges, severity and status pills, entity chips,
           event/risk/intervention/outcome rows, camera frames with media boxes, location crumbs,
           the lifecycle strip. All return HTML strings.
   VQ.cxp: entity card for any id, and the intervention card (assign, status, closure photo,
           approval, history). Every action goes through VQ.cxs and re-renders app-wide.
   ========================================================= */

/* icons used by the ontology classes (24px stroke set) */
Object.assign(VQ.ICONS, {
  org: '<path d="M3 21V9l6-4v16M9 21V3l8 4v14M17 21V11l4 2v8M1 21h22M12 8h2M12 12h2M12 16h2"/>',
  briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2M2 13h20"/>',
  clipboard: '<rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 4V2h6v2M9 10h6M9 14h6M9 18h4"/>',
  gantt: '<path d="M3 4v16h18"/><path d="M7 7h6M10 11h7M8 15h5"/>',
  diamond: '<path d="M12 2 22 12 12 22 2 12z"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
});

VQ.cxu = (() => {
  const D = VQ.cx, I = VQ.I, esc = VQ.esc, U = {};
  const S = () => VQ.cxs;

  if (!document.getElementById('css-cxp')) {
    const s = document.createElement('style'); s.id = 'css-cxp';
    s.textContent = `
/* entity chips and class badges */
.cx-chip { display: inline-flex; align-items: center; gap: 5px; max-width: 100%; padding: 2px 8px 2px 5px; border-radius: 12px; background: var(--line-2);
  color: var(--ink); font-size: 12px; font-weight: 600; cursor: pointer; border: 1px solid transparent; vertical-align: middle; line-height: 1.5; }
.cx-chip:hover { border-color: var(--c, var(--blue)); text-decoration: none; background: #fff; }
.cx-chip .ic { width: 13px; height: 13px; color: var(--c, var(--blue)); }
.cx-chip span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cx-chips { display: flex; flex-wrap: wrap; gap: 5px; min-width: 0; } .cx-chips .cx-chip { max-width: 100%; }
.cx-cls { display: inline-flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700; letter-spacing: .3px; text-transform: uppercase; color: var(--c); }
.cx-cls .ic { width: 15px; height: 15px; padding: 3px; box-sizing: content-box; border-radius: 6px; background: var(--c); color: #fff; }
/* money with its basis */
.cx-amt { display: inline-flex; align-items: baseline; gap: 6px; font-weight: 700; color: var(--ink); white-space: nowrap; }
.cx-amt i { font-style: normal; font-size: 10px; font-weight: 700; letter-spacing: .3px; text-transform: uppercase; padding: 1px 6px; border-radius: 4px; }
.cx-amt.conf i { background: var(--good-bg); color: var(--good-ink); }
.cx-amt.est { color: var(--serious-ink); } .cx-amt.est i { background: transparent; color: var(--serious-ink); border: 1px dashed var(--serious); }
/* location crumb */
.cx-crumb { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 4px; font-size: 12px; color: var(--text-2); }
.cx-crumb a { color: var(--text-2); font-weight: 600; } .cx-crumb a:hover { color: var(--blue); } .cx-crumb a.last { color: var(--ink); }
.cx-crumb .ic { width: 12px; height: 12px; color: var(--muted); }
/* lifecycle strip */
.cx-life { display: flex; gap: 3px; } .cx-life span { flex: 1 1 auto; text-align: center; font-size: 10px; font-weight: 600; color: var(--muted); letter-spacing: -.1px;
  padding: 15px 0 0; position: relative; white-space: nowrap; }
.cx-life span::before { content: ""; position: absolute; top: 4px; left: 0; right: 0; height: 5px; border-radius: 3px; background: var(--line); }
.cx-life span.done { color: var(--text-2); } .cx-life span.done::before { background: var(--blue); }
.cx-life span.now { color: var(--good-ink); font-weight: 800; } .cx-life span.now::before { background: var(--good); box-shadow: 0 0 0 3px var(--good-bg); }
/* intervention status stepper */
.cx-steps { display: flex; gap: 0; margin: 4px 0 2px; } .cx-steps div { flex: 1 1 0; position: relative; padding-top: 20px; font-size: 11px; color: var(--muted); text-align: center; }
.cx-steps div::before { content: ""; position: absolute; top: 6px; left: 0; right: 0; height: 2px; background: var(--line); }
.cx-steps div:first-child::before { left: 50%; } .cx-steps div:last-child::before { right: 50%; }
.cx-steps div i { position: absolute; top: 0; left: calc(50% - 7px); width: 14px; height: 14px; border-radius: 50%; background: #fff; border: 3px solid var(--line); box-sizing: border-box; z-index: 1; }
.cx-steps div.done { color: var(--text-2); } .cx-steps div.done::before { background: var(--blue); } .cx-steps div.done i { border-color: var(--blue); background: var(--blue); }
.cx-steps div.now { color: var(--ink); font-weight: 700; } .cx-steps div.now i { border-color: var(--good); background: var(--good); box-shadow: 0 0 0 4px var(--good-bg); }
.cx-steps.rej div { opacity: .45; }
/* rows */
.cx-row { display: flex; gap: 10px; align-items: flex-start; padding: 9px 0; border-bottom: 1px solid var(--line-2); min-width: 0; }
.cx-row:last-child { border-bottom: 0; } .cx-row .li-body { min-width: 0; }
.cx-row .li-title { cursor: pointer; } .cx-row .li-title:hover { color: var(--blue); }
.cx-row .acts { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px; } .cx-row .acts .btn.sm { min-width: 0; height: 24px; padding: 0 8px; font-size: 11.5px; }
.cx-score { flex: none; width: 34px; height: 34px; border-radius: 8px; display: grid; place-items: center; font-weight: 800; font-size: 14px; color: #fff; }
.cx-score.crit { background: var(--crit); } .cx-score.warn { background: var(--warn); color: #3d2a00; } .cx-score.good { background: var(--good); }
.cx-od { color: var(--crit-ink); font-weight: 700; }
/* frames: label under the box when the box is near the top of the frame */
.cam-box.cx-lbl-below span { bottom: auto; top: 100%; margin: 3px 0 0; }
.cam[data-do] { cursor: pointer; }
/* side panel */
.cxp-top { display: flex; align-items: center; gap: 10px; min-height: 32px; padding-right: 40px; }
.cxp-back { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 600; }
.cxp h2 { font-size: 19px; line-height: 1.25; margin: 6px 0 4px; }
.cxp .cxp-sub { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-bottom: 10px; font-size: 12px; color: var(--text-2); }
.cxp section { margin-top: 16px; } .cxp section > h4 { font-size: 11px; letter-spacing: .5px; text-transform: uppercase; color: var(--text-2); margin: 0 0 6px;
  display: flex; align-items: center; gap: 6px; } .cxp section > h4 .n { color: var(--muted); font-weight: 600; }
.cxp p.lead { margin: 6px 0 0; font-size: 13px; line-height: 1.5; color: var(--text); }
.cxp .kv { grid-template-columns: minmax(118px, auto) 1fr; } .cxp .kv .k { font-size: 12px; } .cxp .kv .v { font-size: 12.5px; min-width: 0; }
.cxp .btns { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
.cxp .btn.sm { min-width: 0; }
.cxp .btn[disabled] { opacity: .45; pointer-events: none; }
.cxp .rel { display: grid; grid-template-columns: 118px minmax(0, 1fr); gap: 6px 10px; padding: 7px 0; border-bottom: 1px solid var(--line-2); align-items: start; }
.cxp .rel:last-child { border-bottom: 0; } .cxp .rel > b { font-size: 11.5px; color: var(--text-2); font-weight: 600; padding-top: 3px; }
.cxp .more { font-size: 11.5px; color: var(--muted); align-self: center; }
.cxp .note { font-size: 12px; color: var(--text-2); background: var(--blue-50); border-radius: 7px; padding: 8px 10px; margin-top: 8px; }
.cxp .note.warn { background: var(--warn-bg); color: var(--warn-ink); } .cxp .note.good { background: var(--good-bg); color: var(--good-ink); }
.cxp .form { display: grid; grid-template-columns: 1fr 140px auto; gap: 6px; align-items: center; }
.cxp select, .cxp input[type=date] { height: 32px; border: 1px solid var(--line); border-radius: 7px; padding: 0 8px; font: inherit; font-size: 12.5px; color: var(--ink); background: #fff; min-width: 0; }
.cx-thumbs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; } .cx-thumbs.lib { max-height: 168px; overflow-y: auto; padding-right: 2px; }
.cx-thumbs button { position: relative; padding: 0; border-radius: 6px; overflow: hidden; aspect-ratio: 4 / 3; background: #cfd8e6; outline: 2px solid transparent; outline-offset: -2px; }
.cx-thumbs button:hover { outline-color: var(--sky); } .cx-thumbs button.on { outline: 3px solid var(--good); }
.cx-thumbs img { width: 100%; height: 100%; object-fit: cover; display: block; }
.cx-thumbs button span { position: absolute; left: 0; right: 0; bottom: 0; font-size: 9.5px; color: #fff; background: linear-gradient(transparent, rgba(5,15,35,.8)); padding: 8px 4px 2px; text-align: left;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cxp .photo { display: grid; grid-template-columns: 112px 1fr; gap: 10px; align-items: center; } .cxp .photo img { width: 112px; height: 76px; object-fit: cover; border-radius: 6px; background: #cfd8e6; }
.cxp .steps-list { margin: 0; padding: 0; list-style: none; } .cxp .steps-list li { display: grid; grid-template-columns: 1fr 64px 34px; gap: 8px; align-items: center; font-size: 12px; padding: 3px 0; }
.cxp .steps-list li b { font-weight: 600; color: var(--ink); } .cxp .steps-list li em { font-style: normal; text-align: right; color: var(--text-2); font-variant-numeric: tabular-nums; }
.cxp .cause { display: grid; grid-template-columns: 1fr 90px 34px; gap: 8px; align-items: center; padding: 5px 0; font-size: 12px; }
.cxp .cause b { color: var(--ink); } .cxp .cause em { font-style: normal; text-align: right; font-weight: 700; color: var(--ink); }
.cxp .usebars { display: flex; align-items: flex-end; gap: 3px; height: 40px; } .cxp .usebars i { flex: 1; background: var(--blue); border-radius: 2px 2px 0 0; min-height: 2px; }
.cxp .usebars i.z { background: var(--crit); opacity: .5; }
.cxp .cam { margin-top: 4px; }
`;
    document.head.appendChild(s);
  }

  /* ---------- money ---------- */
  /* cr(3.78) → '₹3.78 cr' (input in crore) · lakh(2.6) → '₹2.6 lakh' (input in lakh) · inr(rupees) picks the unit */
  U.cr = (v, dp) => { dp = dp ?? (Number.isInteger(+v) ? 0 : 2); return `₹${(+v).toLocaleString('en-IN', { minimumFractionDigits: dp, maximumFractionDigits: dp })} cr`; };
  const round = (v, dp) => { const f = 10 ** dp; return Math.round((+v + Math.sign(v) * 1e-9) * f) / f; };
  U.lakh = (v, dp) => `₹${round(v, dp ?? 1).toLocaleString('en-IN', { maximumFractionDigits: dp ?? 1 })} lakh`;
  U.inr = r => r >= 1e7 ? U.cr(r / 1e7) : r >= 1e5 ? U.lakh(r / 1e5) : `₹${VQ.fmt(Math.round(r))}`;
  /* crore value shown in crore when ≥ 1 cr, in lakh when ≥ 1 lakh, else in rupees (0.0035 → '₹35,000') */
  U.amount = cr => Math.abs(cr) >= 1 ? U.cr(cr) : Math.abs(cr) >= 0.01 ? U.lakh(cr * 100) : `₹${VQ.fmt(Math.round(cr * 1e7))}`;
  /* money(cr, 'Confirmed'|'Estimated') → amount with a basis badge; styles differ so they are never confused */
  U.money = (cr, basis) => `<span class="cx-amt ${basis === 'Confirmed' ? 'conf' : 'est'}" data-tip="${basis === 'Confirmed' ? 'Certified or committed' : 'Forecast exposure, not certified'}">${U.amount(cr)}<i>${basis}</i></span>`;
  U.basis = basis => `<span class="cx-amt ${basis === 'Confirmed' ? 'conf' : 'est'}"><i>${basis}</i></span>`;

  /* ---------- pills ---------- */
  U.SEV = { critical: 'solid-crit', high: 'high', medium: 'medium', low: 'low' };
  U.sevTone = sev => ({ critical: 'crit', high: 'serious', medium: 'warn', low: 'good' })[sev] || 'info';
  U.sevPill = sev => VQ.UI.pill(sev[0].toUpperCase() + sev.slice(1), U.SEV[sev]);
  const STATUS_TONE = { Proposed: 'gray', Assigned: 'info', 'In progress': 'warn', Completed: 'violet', Verified: 'good', Rejected: 'gray',
    Open: 'serious', 'Action assigned': 'info', Resolved: 'violet' };
  U.statusPill = status => VQ.UI.pill(status, STATUS_TONE[status] || 'gray', status === 'Verified' ? 'check' : null);
  U.riskPill = rid => { const r = S().riskScore(rid); return VQ.UI.pill(`${r.level} · ${r.score}`, r.tone === 'crit' ? 'high' : r.tone === 'warn' ? 'medium' : 'low'); };
  U.KIND_ICON = { Safety: 'helmet', Quality: 'ruler', Schedule: 'cal', Materials: 'box', Equipment: 'crane', Workforce: 'users', Engineering: 'layers' };

  /* ---------- entities ---------- */
  U.classBadge = type => { const c = D.ontology.classes[type] || {}; return `<span class="cx-cls" style="--c:${c.color}">${I(c.icon)}${c.label || type}</span>`; };
  /* chip(id, {label, short}) → clickable pill that opens the entity panel */
  U.chip = (id, o) => {
    o = o || {}; const e = D.get(id); if (!e) return `<span class="cx-chip">${esc(id)}</span>`;
    const c = D.ontology.classes[e.type] || {};
    const label = o.label || (o.short ? e.id : D.name(e.id));
    return `<a class="cx-chip" style="--c:${c.color}" data-do="ent|${e.id}" data-tip="${esc(c.label)} · ${esc(e.id)}">${I(c.icon)}<span>${esc(label)}</span></a>`;
  };
  U.chips = (ids, o) => `<div class="cx-chips">${ids.filter(Boolean).map(id => U.chip(id, o)).join('')}</div>`;
  U.link = (id, text) => `<a data-do="ent|${(D.get(id) || {}).id || id}">${text || esc(D.name(id))}</a>`;
  /* qty(v, unit) → '100%' for percent, '10 t' otherwise */
  U.qty = (v, unit) => unit === '%' ? `${v}%` : `${v} ${unit || ''}`.trim();
  U.when = iso => iso ? (iso.includes('T') ? D.fmtDT(iso) : D.fmtDate(iso, 'y')) : '';

  /* crumb(id) → Project › Building › Level › Zone › Workfront, each opening its panel */
  U.crumb = id => {
    const ids = D.chain(id).filter(x => D.get(x).type !== 'Site');
    const lab = x => { const e = D.get(x);
      return e.type === 'Project' ? e.name : e.type === 'Floor' ? e.label : e.type === 'Zone' && e.kind === 'floor' ? ({ N: 'North', S: 'South', E: 'East', W: 'West', Core: 'Core' })[e.z]
        : e.type === 'Workfront' ? e.id : e.name; };
    return `<div class="cx-crumb">${I('mappin')}${ids.map((x, k) => (k ? I('chev') : '') + `<a class="${k === ids.length - 1 ? 'last' : ''}" data-do="ent|${x}" data-tip="${esc(D.name(x))}">${esc(lab(x))}</a>`).join('')}</div>`;
  };

  /* lifecycle(evId) → Observe … Verify, with the event's current step marked */
  U.lifecycle = evId => { const at = S().stage(evId);
    return `<div class="cx-life">${S().LIFECYCLE.map((l, k) => `<span class="${k < at ? 'done' : k === at ? 'now' : ''}" data-tip="${l}">${l}</span>`).join('')}</div>`; };

  /* stepper(status) → Proposed → … → Verified with the current status marked */
  U.stepper = status => { const k = S().FLOW.indexOf(status);
    return `<div class="cx-steps ${status === 'Rejected' ? 'rej' : ''}">${S().FLOW.map((f, j) => `<div class="${j < k ? 'done' : j === k ? 'now' : ''}"><i></i>${f}</div>`).join('')}</div>`; };

  /* ---------- camera frames ---------- */
  /* frame(file, [[boxKey, label, tone], …], camOpts) → VQ.UI.cam with boxes looked up in VQ.cxMedia[file].boxes.
     boxKey 'a|b' uses a, or b if the photo has no a. camOpts go to VQ.UI.cam (label, time, foot, live, status, liveText, topRight, cls, go, set, tip),
     plus camOpts.do → data-do on the frame. Boxes in the top 14% get their label underneath. */
  U.frame = (file, boxes, o) => {
    o = o || {}; const m = (VQ.cxMedia || {})[file] || {}, B = m.boxes || {};
    const bx = (boxes || []).map(([key, label, tone]) => {
      const k = String(key).split('|').find(x => B[x]); if (!k) return null;
      const b = B[k]; return { x: b.x, y: b.y, w: b.w, h: b.h, label, tone: `${tone || ''}${b.y < 14 ? ' cx-lbl-below' : ''}` };
    }).filter(Boolean);
    let html = VQ.UI.cam({ alt: m.desc || o.label, ...o, img: file, boxes: bx });
    if (o.do) html = html.replace('<div class="cam', `<div data-do="${esc(o.do)}" class="cam`);
    return html;
  };
  /* evidence(ev, k, camOpts) → the event's k-th evidence frame with its camera and time */
  U.evidence = (ev, k, o) => {
    const f = ev.evidence[k || 0]; if (!f) return '';
    const cam = f.cam ? D.get(f.cam) : null;
    return U.frame(f.file, f.boxes, { label: cam ? cam.id : f.by || 'Reference', time: f.t, live: !!cam && cam.kind !== 'drone' && f.t.includes(':'),
      liveText: 'REC', status: 'ok', topRight: ev.conf && k === 0 ? `${ev.conf}% confidence` : '', ...o });
  };

  /* ---------- rows ---------- */
  /* eventRow(ev, {panel:true}) → row that opens the investigation (or the panel with panel:true) */
  U.eventRow = (ev, o) => {
    o = o || {}; ev = typeof ev === 'string' ? D.event(ev) : ev; const st = S().eventStatus(ev.id);
    const open = o.panel ? `data-do="ent|${ev.id}"` : `data-do="event|${ev.id}"`;
    return `<div class="cx-row"><div class="li-ic tone-${U.sevTone(ev.sev)}">${I(D.domainIcon[ev.domain] || 'alert')}</div>
      <div class="li-body"><div class="li-title" ${open}>${esc(ev.title)}</div><div class="li-sub">${ev.id} · ${esc(ev.where)} · ${D.fmtDT(ev.detectedAt)}</div></div>
      <div class="li-meta">${U.sevPill(ev.sev)}${U.statusPill(st)}</div></div>`;
  };
  /* riskRow(r) → live score square, title, owner, mitigations in effect */
  U.riskRow = r => {
    r = typeof r === 'string' ? D.risk(r) : r; const s = S().riskScore(r.id);
    const trend = r.trend === 'up' ? I('up') : r.trend === 'down' ? I('down') : '';
    return `<div class="cx-row"><div class="cx-score ${s.tone}" data-tip="Likelihood ${s.L} × impact ${s.I} (was ${r.score})">${s.score}</div>
      <div class="li-body"><div class="li-title" data-do="ent|${r.id}">${esc(r.title)}</div><div class="li-sub">${r.id} · ${esc(r.cat)} · ${esc(S().who(r.owner))}</div>
      <div class="li-sub">${s.active} of ${s.total} mitigations in effect ${trend}</div></div></div>`;
  };
  /* intRow(i, {actions:true}) → live status, owner, due and buttons for the next legal statuses */
  U.intRow = (i, o) => {
    o = { actions: true, ...(o || {}) }; i = typeof i === 'string' ? S().int(i) : S().int(i.id);
    const od = S().overdue(i.id);
    const nx = S().next(i.id), miss = S().missing(i.id);
    const btn = st => { const blocked = st === 'Verified' && miss.length; const fwd = st !== 'Rejected' && S().FLOW.indexOf(st) > S().FLOW.indexOf(i.status);
      return `<button class="btn sm ${fwd ? 'primary' : 'ghost'}" ${blocked ? `data-do="int|${i.id}" data-tip="${esc('Still needed: ' + miss.join(', '))}"` : `data-do="status|${i.id}|${st}"`}>${st === 'Proposed' ? 'Reopen' : st === 'In progress' && i.status === 'Completed' ? 'Reopen' : st === 'Assigned' ? 'Assign' : st === 'In progress' ? 'Start' : st === 'Completed' ? 'Complete' : st === 'Verified' ? 'Verify' : 'Reject'}</button>`; };
    const acts = o.actions && nx.length ? `<div class="acts">${nx.map(btn).join('')}<button class="btn sm ghost" data-do="int|${i.id}">Details</button></div>` : '';
    return `<div class="cx-row"><div class="li-ic tone-${i.status === 'Verified' ? 'good' : 'info'}">${I(U.KIND_ICON[i.kind] || 'flag')}</div>
      <div class="li-body"><div class="li-title" data-do="int|${i.id}">${esc(i.title)}</div>
      <div class="li-sub">${i.id} · ${esc(S().who(i.owner))} · <span class="${od ? 'cx-od' : ''}">due ${D.fmtDT(i.due)}${od ? ' · overdue' : ''}</span>${i.recoversDays ? ` · recovers ${i.recoversDays} d` : ''}</div>${acts}</div>
      <div class="li-meta">${U.statusPill(i.status)}${i.costLakh ? `<span>${U.amount(i.costLakh / 100)}</span>` : ''}</div></div>`;
  };
  /* outcomeRow(id) → metric, live value against target, status */
  U.outcomeRow = oid => {
    const o = D.outcomes.find(x => x.id === oid), v = S().outcome(oid);
    const tone = v.status === 'Verified' ? 'good' : v.met ? '' : v.pct > 0 ? 'warn' : 'crit';
    return `<div class="cx-row"><div class="li-ic tone-${v.status === 'Verified' ? 'good' : 'info'}">${I('crosshair')}</div>
      <div class="li-body"><div class="li-title" data-do="ent|${o.id}">${esc(o.title)}</div><div class="li-sub">${esc(o.metric)}: <b>${esc(U.qty(v.value, o.unit))}</b> · target ${esc(U.qty(o.target, o.unit))}</div>
      <div style="margin-top:5px">${VQ.C.meter(v.pct, tone)}</div></div><div class="li-meta">${U.statusPill(v.status === 'Target met' ? 'Completed' : v.status === 'Verified' ? 'Verified' : v.status === 'Improving' ? 'In progress' : 'Proposed').replace(/>(Completed|In progress|Proposed)</, `>${v.status}<`)}</div></div>`;
  };
  /* thumb(file, alt, dropParent) → <img>; a missing file hides itself (or removes its parent button with dropParent) */
  U.thumb = (file, alt, drop) => `<img src="${D.img(file)}" alt="${esc(alt || file)}" loading="lazy" onerror="${drop ? 'this.parentNode.remove()' : "this.style.visibility='hidden'"}">`;
  return U;
})();

/* =========================================================
   VQ.cxp · side panel
   ========================================================= */
VQ.cxp = (() => {
  const D = VQ.cx, U = VQ.cxu, I = VQ.I, esc = VQ.esc, P = {};
  const S = () => VQ.cxs;
  let stack = [];

  /* open(id, {at:'evidence'}) → entity card, or the intervention card for INT-… ids. Keeps a back stack while the panel stays open */
  P.open = (id, o) => {
    const e = D.get(id); if (!e) { VQ.toast('Not found: ' + id); return; }
    if (!VQ.side.isOpen) stack = [];
    if (stack[stack.length - 1] !== e.id) stack.push(e.id);
    draw(e.id, false, o || {});
  };
  P.back = () => { if (stack.length > 1) { stack.pop(); draw(stack[stack.length - 1], false, {}); } };
  P.html = id => { const e = D.get(id); return e.type === 'Intervention' ? P.intervention(id) : P.entity(id); };
  const draw = (id, keep, o) => {
    const el = document.getElementById('side'), top = el ? el.scrollTop : 0;
    VQ.side.open(`<div class="cxp">${P.html(id)}</div>`, { key: id, refresh: () => draw(id, true, {}) });
    if (keep && el) el.scrollTop = top;
    if (o.at && el) { const t = el.querySelector(`[data-sec="${o.at}"]`); if (t) el.scrollTop = t.offsetTop - 12; }
  };
  VQ.do.cxpback = () => P.back();

  /* ---------- shared pieces ---------- */
  const head = (e, sub) => `<div class="cxp-top">${stack.length > 1 ? `<a class="cxp-back" data-do="cxpback">${I('chevl')}Back</a>` : ''}${U.classBadge(e.type)}<span class="muted">${esc(e.id)}</span></div>
    <h2>${esc(D.name(e.id))}</h2>${sub ? `<div class="cxp-sub">${sub}</div>` : ''}`;
  const sec = (title, body, n, key) => body ? `<section ${key ? `data-sec="${key}"` : ''}><h4>${title}${n != null ? ` <span class="n">${n}</span>` : ''}</h4>${body}</section>` : '';
  const kv = rows => VQ.UI.kv(rows.filter(r => r && r[2] !== undefined && r[2] !== null && r[2] !== ''));
  const pct = (a, p) => `${a}%${p != null ? ` <span class="muted">vs ${p}% planned</span>` : ''}`;
  const stakeholderName = id => { const s = D.stakeholder(id); return s ? U.chip(id, { label: s.short }) : esc(id); };

  /* relations grouped by how they read from this entity */
  const relations = id => {
    const groups = {};
    D.links(id).forEach(l => { if (!l.ent) return; (groups[l.label] = groups[l.label] || []).push(l.id); });
    const keys = Object.keys(groups).sort((a, b) => groups[b].length - groups[a].length);
    if (!keys.length) return '';
    const MAX = 10;
    return sec('Relations', keys.map(k => {
      const ids = [...new Set(groups[k])];
      /* observations are many; show the newest first */
      ids.sort((a, b) => { const A = D.get(a), B = D.get(b); return A.type === 'Floor' && B.type === 'Floor' ? B.n - A.n : (B.at || '').localeCompare(A.at || ''); });
      return `<div class="rel"><b>${esc(k)}</b><div class="cx-chips">${ids.slice(0, MAX).map(x => U.chip(x)).join('')}${ids.length > MAX ? `<span class="more">and ${ids.length - MAX} more</span>` : ''}</div></div>`;
    }).join(''), D.links(id).length);
  };

  /* linked events, risks and interventions with live status */
  const linked = (e, skip) => {
    skip = skip || {};
    const r = D.related(e.id);
    let evs = r.events, rks = r.risks, ins = r.interventions;
    if (e.type === 'Risk') ins = e.mitigatedBy.map(id => D.get(id));
    /* places also list what happens inside them: events located there, and their risks and interventions */
    if (['Building', 'Floor', 'Zone', 'Workfront'].includes(e.type)) {
      const here = D.eventsAt(e.id), uniq = a => [...new Map(a.map(x => [x.id, x])).values()];
      evs = uniq(evs.concat(here));
      rks = uniq(rks.concat(here.flatMap(x => x.risks.map(D.risk))));
      ins = uniq(ins.concat(here.flatMap(x => x.interventions.map(D.get))));
    } else if (!['Project', 'Site', 'Enterprise', 'Stakeholder', 'Risk', 'Outcome'].includes(e.type)) {
      /* things involved in an event also list that event's interventions */
      ins = [...new Map(ins.concat(evs.flatMap(x => x.interventions.map(D.get))).map(x => [x.id, x])).values()];
    }
    evs = evs.slice().sort((a, b) => (S().isOpen(b.id) - S().isOpen(a.id)) || D.sevOrder[a.sev] - D.sevOrder[b.sev]);
    rks = rks.slice().sort((a, b) => S().riskScore(b.id).score - S().riskScore(a.id).score);
    const done = i => ['Verified', 'Rejected'].includes(S().int(i.id).status);
    ins = ins.slice().sort((a, b) => done(a) - done(b));
    const MAX = 6, more = (n, what) => n > MAX ? `<div class="cx-crumb" style="padding-top:6px">and ${n - MAX} more ${what}</div>` : '';
    return (skip.events ? '' : sec('Events', evs.slice(0, MAX).map(x => U.eventRow(x, { panel: true })).join('') + more(evs.length, 'events'), evs.length || null))
      + (skip.risks ? '' : sec('Risks', rks.slice(0, MAX).map(x => U.riskRow(x)).join('') + more(rks.length, 'risks'), rks.length || null))
      + (skip.ints ? '' : sec('Interventions', ins.slice(0, MAX).map(x => U.intRow(x.id)).join('') + more(ins.length, 'interventions'), ins.length || null));
  };

  /* buttons: investigation, knowledge graph, site */
  const buttons = (e, extra) => {
    const b = [];
    if (e.type === 'Event') b.push(`<button class="btn sm primary" data-do="event|${e.id}">${I('arrow')}Open investigation</button>`);
    (extra || []).forEach(x => b.push(x));
    b.push(`<button class="btn sm" data-do="graph|${e.id}">${I('net')}Show in knowledge graph</button>`);
    if (D.locOf(e.id) && !['Project', 'Enterprise'].includes(e.type)) b.push(`<button class="btn sm ghost" data-do="site|${e.id}">${I('mappin')}Show on site</button>`);
    return `<div class="btns">${b.join('')}</div>`;
  };

  /* small 14-day bar strip (utilisation, attendance) */
  const bars = (vals, max) => `<div class="usebars" data-tip="${esc(D.days14.map((d, k) => `${D.fmtDate(d)}: ${vals[k]}`).slice(-7).join('<br>'))}">${vals.map(v => `<i class="${v === 0 ? 'z' : ''}" style="height:${Math.max(4, v / (max || 100) * 100)}%"></i>`).join('')}</div>
    <div class="cx-crumb" style="justify-content:space-between;margin-top:3px"><span>${D.fmtDate(D.days14[0])}</span><span>${D.fmtDate(D.days14[13])}</span></div>`;

  /* ---------- entity card: facts per class ---------- */
  const FACTS = {
    Enterprise: e => kv([['briefcase', 'Projects', D.portfolio.length], ['rupee', 'Portfolio BAC', U.cr(D.portfolioTotals.bacCr, 0)],
      ['trend', 'Progress', pct(D.portfolioTotals.actual, D.portfolioTotals.planned)], ['users', 'On site today', VQ.fmt(D.portfolioTotals.workforce)]]),
    Project: e => kv([['mappin', 'Location', `${esc(e.locality ? e.locality + ', ' : '')}${esc(e.city)}`], ['building', 'Type', esc(e.kind)], ['user', 'Client', esc(e.client)],
      ['rupee', 'Budget (BAC)', U.money(e.bacCr, 'Confirmed')], ['trend', 'Progress', pct(e.actual, e.planned)], ['gauge', 'SPI / CPI', `${e.spi} / ${e.cpi}`],
      ['cal', 'Baseline', D.fmtDate(e.baseline, 'y')], ['clock', 'Forecast', e.id === 'PRJ-SBP' ? D.fmtDate(S().forecast().completion, 'y') : D.fmtDate(e.forecast, 'y')],
      ['users', 'On site today', `${VQ.fmt(e.workforce.onSite)} of ${VQ.fmt(e.workforce.planned)}`], ['flag', 'Health', esc(e.health)]])
      + (e.summary ? `<p class="lead">${esc(e.summary)}</p>` : ''),
    Site: e => kv([['map', 'Area', e.area], ['mappin', 'Address', esc(e.address)], ['camera', 'Cameras online', `${D.camStats.online} of ${D.camStats.total}`],
      ['users', 'On site today', `${VQ.fmt(D.workforce.actual)} of ${VQ.fmt(D.workforce.planned)}`]]),
    Building: e => kv([['slab', 'Levels', e.levelsLabel], ['rupee', 'Budget', U.money(e.budgetCr, 'Confirmed')], ['trend', 'Progress', pct(e.actual, e.planned)],
      ['layers', 'Stage', esc(e.stage)], ['users', 'On site today', `${e.workforce.actual} of ${e.workforce.planned}`],
      ['crane', 'Crane and hoist', [e.crane, e.hoist].filter(Boolean).map(x => U.chip(x, { short: 1 })).join(' ') || '—'],
      ['user', 'Manager', stakeholderName(e.manager)], ['alert', 'Open events here', D.eventsAt(e.id).filter(x => S().isOpen(x.id)).length]]),
    Floor: e => kv([['building', 'Building', U.chip(e.parent)], ['flag', 'Status', esc(e.status)],
      ['slab', 'Structure', `${e.structure}%`], ['pipe', 'MEP', `${e.mep}%`], ['layers', 'Facade', `${e.facade}%`], ['hex', 'Finishes', `${e.finishes}%`],
      ['cal', 'Baseline slab', D.fmtDate(e.plannedBy, 'y')], ['check', 'Poured', e.actualOn ? D.fmtDate(e.actualOn, 'y') : 'Not yet']]),
    Zone: e => kv([['mappin', 'Kind', e.kind === 'site' ? 'Site-plan zone' : 'Floor zone'], ['grid', 'Grid', e.grid], ['info', 'Note', esc(e.note)],
      ['alert', 'Open events here', D.eventsAt(e.id).filter(x => S().isOpen(x.id)).length]]),
    Workfront: e => kv([['grid', 'Grid', e.grid], ['flag', 'Status', esc(e.status)], ['gantt', 'Activity', e.activity ? U.chip(e.activity) : ''],
      ['crane', 'Crane', e.crane ? U.chip(e.crane, { short: 1 }) : ''],
      ['users', 'Crews', D.crews.filter(c => c.wf === e.id).map(c => U.chip(c.id, { label: `${c.id} · ${c.actual}/${c.planned}` })).join(' ')],
      ['camera', 'Cameras', D.cameras.filter(c => c.loc === e.id).map(c => U.chip(c.id, { short: 1 })).join(' ')]]) + (e.note ? `<p class="lead">${esc(e.note)}</p>` : ''),
    WorkPackage: e => kv([['building', 'Building', U.chip('BLD-' + e.bid)], ['rupee', 'Budget', U.money(e.budgetCr, 'Confirmed')], ['trend', 'Progress', pct(e.pct, e.plannedPct)],
      ['factory', 'Contractors', e.contractors.map(c => U.chip(c)).join(' ')]]),
    Activity: e => {
      const fc = S().actFc(e.id), late = fc.fcFinish ? D.days(e.blFinish, fc.fcFinish) : 0;
      const steps = e.steps ? `<ul class="steps-list" style="margin-top:8px">${e.steps.map(s => `<li><b>${esc(s.name)}</b>${VQ.C.meter(s.pct, s.pct === 100 ? 'good' : s.pct ? 'warn' : '')}<em>${s.pct}%</em></li>`).join('')}</ul>` : '';
      return kv([['clipboard', 'Package', U.chip(e.pkg)], ['flag', 'Status', `${esc(e.status)}${e.critical ? ' · <b style="color:var(--crit-ink)">critical path</b>' : ''}`],
        ['cal', 'Baseline', `${D.fmtDate(e.blStart)} – ${D.fmtDate(e.blFinish, 'y')}`],
        ['clock', 'Forecast', fc.fcFinish ? `${D.fmtDate(fc.fcStart)} – ${D.fmtDate(fc.fcFinish, 'y')}${late > 0 ? ` <span class="cx-od">+${late} d</span>` : ''}` : ''],
        ['trend', 'Complete', `${e.pct}%`], ['link', 'Predecessors', e.preds.map(p => U.chip(p, { short: 1 })).join(' ')]]) + steps + (e.note ? `<p class="lead">${esc(e.note)}</p>` : '');
    },
    Milestone: e => { const fc = S().msFc(e.id), late = D.days(e.bl, fc);
      return kv([['cal', 'Baseline', D.fmtDate(e.bl, 'y')], ['clock', e.actual ? 'Achieved' : 'Forecast', D.fmtDate(e.actual || fc, 'y')],
        ['trend', 'Variance', late > 0 ? `<span class="cx-od">${late} days late</span>` : late < 0 ? `${-late} days early` : 'On baseline'], ['flag', 'Status', esc(e.status)],
        ['gantt', 'Driven by', U.chip(e.activity)]]); },
    Schedule: e => kv([['cal', 'Kind', e.kind], ['clock', 'Data date', D.fmtDate(e.dataDate, 'y')], ['db', 'Source', esc(e.source)],
      ['gantt', 'Activities', D.links(e.id).filter(l => l.ent && l.ent.type === 'Activity').length]]),
    Contractor: e => orgFacts(e), Subcontractor: e => orgFacts(e), Supplier: e => orgFacts(e),
    Workforce: e => kv([['factory', 'Contractor', U.chip(e.contractor)], ['wrench', 'Trade', e.trade], ['users', 'Today', `<b>${e.actual}</b> of ${e.planned} planned`],
      ['hardhat', 'Workfront', e.wf ? U.chip(e.wf) : U.chip('BLD-' + e.bid)]]) + (e.note ? `<p class="lead">${esc(e.note)}</p>` : '')
      + (e.id === 'CREW-B12-RF' ? sec('Attendance, 14 days', bars(D.workforceSeries.rebarCrewB12.actual, 30)) : ''),
    Equipment: e => kv([['crane', 'Kind', e.kind], ['flag', 'Status', `<b style="color:var(--${e.status === 'Down' ? 'crit-ink' : e.status === 'Working' ? 'good-ink' : 'warn-ink'})">${esc(e.status)}</b>`],
      ['gauge', 'Utilisation today', `${e.util}%`], ['info', 'Capacity', esc(e.capacity)], ['factory', 'Owner', U.chip(e.owner)],
      ['alert', 'Fault', esc(e.fault)], ['clock', 'Down since', e.downSince ? `${D.fmtDT(e.downSince)} (${e.downHours} h)` : ''],
      ['wrench', 'Work order', e.wo ? U.chip(e.wo, { short: 1 }) : ''], ['truck', 'Part ETA', e.partEta ? D.fmtDT(e.partEta) : ''],
      ['bars', 'Lifts a day', e.liftsPlan ? `${S().outcome('OUT-01').value} now · ${e.liftsPlan} planned` : e.liftsToday],
      ['rupee', 'Hire rate', e.hireLakhPerDay ? U.lakh(e.hireLakhPerDay) + ' a day' : '']])
      + (e.note ? `<p class="lead">${esc(e.note)}</p>` : '') + sec('Utilisation, 14 days', bars(e.utilSeries, 100)),
    Material: e => kv([['box', 'On site', e.onSite == null ? 'Called off per pour' : `${VQ.fmt(e.onSite)} ${e.unit}`], ['cal', 'Needed, next 14 days', `${VQ.fmt(e.need14)} ${e.unit}`],
      ['flag', 'Status', esc(e.status)], ['truck', 'Supplier', U.chip(e.supplier)], ['mappin', 'Stored at', U.chip(e.parent)],
      ['layers', 'Stock by size', e.stock ? e.stock.map(([d, t]) => `${d} ${t} t`).join(' · ') : '']]) + (e.note ? `<p class="lead">${esc(e.note)}</p>` : ''),
    Cost: e => e.kind === 'Purchase order' ? poFacts(e) : kv([['rupee', 'Amount', e.live ? U.money(S().forecast().exposureCr, e.basis) : U.money(e.amountCr, e.basis)],
      ['tag', 'Category', e.category], ['info', 'Note', esc(e.note)], ['clock', 'Unit', e.unit]])
      + (e.avoided ? '<div class="note good">Avoided if the deviation is caught before the pour.</div>' : ''),
    Dependency: e => depFacts(e),
    Drawing: e => kv([['file', 'Title', esc(e.title)], ['layers', 'Discipline', e.disc], ['tag', 'Revision', `Rev ${e.rev} · ${D.fmtDate(e.revDate, 'y')}`], ['flag', 'Status', e.status]])
      + (e.superseded ? `<div class="note warn">${esc(e.superseded)}</div>` : '')
      + sec('Revisions', VQ.UI.vtimeline(e.revisions.slice().reverse().map(r => ({ t: `Rev ${r.rev}`, text: `${D.fmtDate(r.date, 'y')} · ${esc(r.note)}`, tone: r.rev === e.rev ? 'good' : '' }))), e.revisions.length),
    BIMObject: e => kv([['hex', 'IFC class', e.ifc], ['file', 'Drawing', U.chip(e.drawing, { short: 1 })], ['layers', 'Model', esc(e.modelState)], ['eye', 'Site', esc(e.siteState)]]),
    Specification: e => kv([['book', 'Kind', e.kind], ['tag', 'Clause', e.clause], ['link', 'Reference', esc(e.ref)]]) + `<p class="lead">${esc(e.text)}</p>`,
    Camera: e => (e.status === 'offline' ? '' : `<div style="margin:6px 0 10px">${U.frame(e.img, [], { label: e.id, live: true, status: 'ok', liveText: 'LIVE', time: D.now.time })}</div>`)
      + kv([['camera', 'Kind', ({ fixed: 'Fixed', ptz: 'PTZ', crane: 'Crane-mounted', drone: 'Drone survey' })[e.kind]],
        ['flag', 'Status', e.status === 'offline' ? `<span class="cx-od">Offline since ${D.fmtDT(e.offlineSince)}</span> · ${esc(e.offlineWhy)}` : 'Online'],
        ['crane', 'Mount', esc(e.mount)], ['cal', 'Last flight', e.lastFlown ? D.fmtDate(e.lastFlown, 'w') : ''],
        ['cpu', 'Analytics', (e.analytics || []).join(' · ')], ['eye', 'Observations, 8 weeks', D.observations.filter(o => o.cam === e.id).length]]) + (e.note ? `<p class="lead">${esc(e.note)}</p>` : ''),
    Sensor: e => kv([['wifi', 'Kind', e.kind], ['gauge', 'Reading', `<b>${esc(e.reading)}</b>`], ['alert', 'Limit', esc(e.limit || e.target)],
      ['flag', 'Status', e.status === 'alarm' ? '<span class="cx-od">Alarm</span>' : 'Online']])
      + (e.series && e.series.length === 14 ? sec('Rain, 14 days (mm)', bars(e.series, 31)) : ''),
    Observation: e => { const c = D.get(e.cam);
      return (c && c.type === 'Camera' && c.img ? `<div style="margin:6px 0 10px">${U.frame(c.img, [], { label: c.id, live: false, time: D.fmtDT(e.at) })}</div>` : '')
        + kv([['tag', 'Category', esc((D.obsCats[e.cat] || {}).label || e.cat)], ['clock', 'Seen', D.fmtDT(e.at, 'y')], ['camera', 'By', U.chip(e.cam, { short: 1 })],
          ['gauge', 'Confidence', e.conf ? e.conf + '%' : ''], ['flag', 'Status', esc(e.status) + (e.closedAt ? ` · closed ${D.fmtTime(e.closedAt)}` : '')],
          ['factory', 'Contractor', e.contractor ? U.chip(e.contractor) : ''], ['alert', 'Event', e.eventId ? U.chip(e.eventId, { short: 1 }) : '']]); },
    Inspection: e => kv([['checkc', 'Kind', e.kind], ['flag', 'Result', `<b style="color:var(--${e.result === 'Pass' ? 'good-ink' : e.result === 'Fail' ? 'crit-ink' : 'warn-ink'})">${esc(e.result)}</b>`],
      ['cal', e.done ? 'Done' : 'Scheduled', D.fmtDT(e.done || e.scheduled)], ['user', 'Inspected by', e.by ? stakeholderName(e.by) : ''],
      ['shieldcheck', 'Released by', e.approver ? stakeholderName(e.approver) : ''], ['gauge', 'Score', e.score ? e.score + '%' : '']])
      + (e.holdPoint ? '<div class="note">Hold point: the pour is released only by the Engineer of Record’s representative. The app records that release; it does not give it.</div>' : '')
      + (e.note ? `<p class="lead">${esc(e.note)}</p>` : ''),
    Deviation: e => kv([['clock', 'Raised', e.raised ? D.fmtDT(e.raised, 'y') : ''], ['flag', 'Status', esc(e.status)], ['factory', 'Contractor', e.contractor ? U.chip(e.contractor) : ''],
      ['book', 'Against', e.spec ? U.chip(e.spec, { short: 1 }) : e.from ? U.chip(e.from, { short: 1 }) : ''], ['rupee', 'Cost', e.costLakh ? U.money(e.costLakh / 100, 'Estimated') : ''],
      ['check', 'Closed', e.closed ? D.fmtDate(e.closed, 'y') : '']]) + (e.note ? `<p class="lead">${esc(e.note)}</p>` : ''),
    Hazard: e => findingFacts(e), Defect: e => findingFacts(e),
    Risk: e => { const s = S().riskScore(e.id);
      return kv([['gauge', 'Score now', `<b>${s.score}</b> (${s.level}) · likelihood ${s.L} × impact ${s.I}`], ['clock', 'Before mitigation', `${e.score} · ${e.L} × ${e.I}`],
        ['shieldcheck', 'Residual target', `${e.residual.L * e.residual.I} · ${e.residual.L} × ${e.residual.I}`], ['tag', 'Category', e.cat],
        ['user', 'Owner', stakeholderName(e.owner)], ['trend', 'Trend', e.trend === 'up' ? 'Rising' : e.trend === 'down' ? 'Falling' : 'Steady'],
        ['flag', 'Mitigations in effect', `${s.active} of ${s.total}`]]) + (e.text ? `<p class="lead">${esc(e.text)}</p>` : ''); },
    Outcome: e => { const v = S().outcome(e.id);
      return kv([['crosshair', 'Measure', esc(e.metric)], ['clock', 'Started at', esc(U.qty(e.base, e.unit))], ['flag', 'Target', esc(U.qty(e.target, e.unit))],
        ['gauge', 'Now', `<b>${esc(U.qty(v.value, e.unit))}</b>`], ['checkc', 'Status', U.statusPill(v.status === 'Target met' ? 'Completed' : v.status === 'Improving' ? 'In progress' : v.status === 'Verified' ? 'Verified' : 'Proposed').replace(/>(Completed|In progress|Proposed)</, `>${v.status}<`)],
        ['eye', 'Verified by', e.verifiedBy ? U.chip(e.verifiedBy, { short: 1 }) : '']])
        + `<div style="margin-top:8px">${VQ.C.meter(v.pct, v.met ? 'good' : v.pct ? 'warn' : '')}</div>` + (e.note ? `<p class="lead">${esc(e.note)}</p>` : '')
        + sec('Interventions', e.ints.map(id => U.intRow(id)).join(''), e.ints.length); },
    Stakeholder: e => { const own = S().ints({ owner: e.id });
      return kv([['org', 'Organisation', D.get(e.org) ? U.chip(e.org) : esc(D.orgName(e.org))], ['shieldcheck', 'Approves', esc(e.approves)],
        ['flag', 'Interventions owned', `${own.filter(i => !['Verified', 'Rejected'].includes(i.status)).length} open · ${own.length} total`],
        ['alert', 'Responsible for events', D.events.filter(x => x.responsible.includes(e.id)).length]])
        + sec('Interventions owned', own.map(i => U.intRow(i)).join(''), own.length || null); },
  };
  const orgFacts = e => kv([['tag', 'Role', esc(e.role)], ['info', 'Scope', esc(e.scope)], ['mappin', 'Based in', esc(e.city)],
    ['users', 'On site today', e.headcount && e.headcount.planned ? `${e.headcount.actual} of ${e.headcount.planned}` : ''], ['truck', 'On time in full, 90 days', e.otif ? e.otif + '%' : ''],
    ['rupee', 'Open purchase orders', D.pos.filter(p => p.supplier === e.id && !['Delivered'].includes(p.status)).map(p => U.chip(p.id, { short: 1 })).join(' ')],
    ['alert', 'Responsible for events', D.events.filter(x => x.contractors.includes(e.id)).length]]);
  const poFacts = e => kv([['truck', 'Supplier', U.chip(e.supplier)], ['box', 'Material', U.chip(e.material)],
    ['layers', 'Quantity', `${VQ.fmt(e.qty)} ${e.unit} ordered · ${VQ.fmt(e.delivered)} delivered · <b>${VQ.fmt(e.outstanding)} outstanding</b>`],
    ['rupee', 'Rate', `${U.inr(e.rate)} per ${e.unit === 't' ? 't' : e.unit.replace(/s$/, '')}${e.premium ? ` (₹${VQ.fmt(e.premium)}/t premium)` : ''}`],
    ['rupee', 'Value', U.money(e.valueLakh / 100, e.status === 'Draft' ? 'Estimated' : 'Confirmed')], ['cal', 'Due', U.when(e.due)],
    ['clock', 'Revised ETA', e.eta ? `<b>${D.fmtDT(e.eta)}</b>${e.etaReason ? ' · ' + esc(e.etaReason) : ''}` : ''], ['flag', 'Status', esc(e.status)]])
    + (e.alloc ? sec('Waiting for this steel', `<ul class="steps-list">${e.alloc.map(a => `<li><b>${U.link(a.act, esc(a.what))}</b>${VQ.C.meter(a.t / e.outstanding * 100, 'warn')}<em>${a.t} t</em></li>`).join('')}</ul>`) : '')
    + (e.note ? `<p class="lead">${esc(e.note)}</p>` : '')
    + sec('Deliveries', D.deliveries.filter(d => d.po === e.id).map(d => `<div class="cx-row"><div class="li-body"><div class="li-title" data-do="ent|${d.id}">${d.id} · ${VQ.fmt(d.qty)} ${d.unit}</div>
      <div class="li-sub">Planned ${D.fmtDT(d.planned)}${d.actual ? ` · arrived ${D.fmtDT(d.actual)}` : d.eta ? ` · ETA ${D.fmtDT(d.eta)}` : ''}</div></div><div class="li-meta">${VQ.UI.pill(d.status, d.status === 'On time' ? 'good' : d.status === 'Overdue' || d.status === 'Late' ? 'high' : 'gray')}</div></div>`).join(''));
  const depFacts = e => {
    if (e.kind === 'Delivery') return kv([['rupee', 'Order', U.chip(e.po, { short: 1 })], ['layers', 'Quantity', `${VQ.fmt(e.qty)} ${e.unit || ''}`], ['cal', 'Planned', D.fmtDT(e.planned, 'y')],
      ['check', 'Arrived', e.actual ? D.fmtDT(e.actual, 'y') : e.eta ? `Not yet · ETA ${D.fmtDT(e.eta)}` : 'Not yet'], ['flag', 'Status', esc(e.status)],
      ['mappin', 'Gate', U.chip('Z-' + e.gate)]]) + (e.note ? `<p class="lead">${esc(e.note)}</p>` : '');
    if (e.kind === 'RFI') return kv([['file', 'Drawing', U.chip(e.drawing, { short: 1 })], ['flag', 'Status', esc(e.status)], ['clock', 'Raised', D.fmtDate(e.raised, 'y')],
      ['cal', 'Answer due', D.fmtDate(e.due, 'y')], ['user', 'Raised by', stakeholderName(e.by)], ['user', 'Answer from', stakeholderName(e.to)],
      ['check', 'Closed', e.closed ? D.fmtDate(e.closed, 'y') : ''], ['alert', 'Impact', esc(e.impact)]]) + (e.question ? `<p class="lead">${esc(e.question)}</p>` : '');
    if (e.kind === 'Work order') return kv([['crane', 'Equipment', U.chip(e.equip, { short: 1 })], ['clock', 'Opened', D.fmtDT(e.opened, 'y')], ['flag', 'Status', esc(e.status)],
      ['truck', 'Part ETA', e.partEta ? D.fmtDT(e.partEta) : ''], ['factory', 'By', U.chip(e.by)]]) + (e.note ? `<p class="lead">${esc(e.note)}</p>` : '');
    return kv([['gantt', 'Needed by', U.chip(e.from)], ['link', 'Depends on', U.chip(e.on)], ['flag', 'Status', esc(e.status)], ['layers', 'Quantity', e.qty ? e.qty + ' t' : ''],
      ['clock', 'ETA', e.eta ? D.fmtDT(e.eta) : '']]);
  };
  const findingFacts = e => (e.img ? `<div style="margin:6px 0 10px">${U.frame(e.img, [], { live: false, label: e.id })}</div>` : '')
    + kv([['flag', 'Status', esc(e.status)], ['alert', 'Event', e.event ? U.chip(e.event, { short: 1 }) : ''], ['book', 'Requirement', e.spec ? U.chip(e.spec, { short: 1 }) : ''],
      ['crane', 'Equipment', e.equip ? U.chip(e.equip, { short: 1 }) : ''], ['flag', 'Created by', e.ints ? e.ints.map(i => U.chip(i, { short: 1 })).join(' ') : '']])
    + (e.note ? `<p class="lead">${esc(e.note)}</p>` : '');

  /* ---------- event card ---------- */
  const eventCard = e => {
    const st = S().eventStatus(e.id);
    return head(e, `${U.sevPill(e.sev)}${U.statusPill(st)}<span>${esc(e.domain)} · detected ${D.fmtDT(e.detectedAt)}</span>`)
      + U.crumb(e.id)
      + `<div style="margin-top:10px">${U.evidence(e, 0, { do: `event|${e.id}|evidence` })}</div>`
      + `<p class="lead">${esc(e.summary)}</p>${e.caveat ? `<div class="note warn">${esc(e.caveat)}</div>` : ''}`
      + sec('Where it is', U.lifecycle(e.id))
      + buttons(e)
      + sec('Facts', kv([['eye', 'Source', esc(e.source.label)], ['gauge', 'Confidence', e.conf ? e.conf + '%' : ''], ['gantt', 'Activity', U.chip(e.activity)],
        ['book', 'Requirement', `${esc(e.requirement.text)}<div class="cx-chips" style="margin-top:4px">${e.requirement.ids.map(x => U.chip(x, { short: 1 })).join('')}</div>`],
        ['user', 'Responsible', e.responsible.map(stakeholderName).join(' ')], ['factory', 'Contractors', e.contractors.map(c => U.chip(c)).join(' ')]]))
      + sec('Probable causes', e.causes.map(c => `<div class="cause" data-tip="${esc(c.text)}"><b>${esc(c.title)}</b>${VQ.C.meter(c.weight, c.weight >= 40 ? 'crit' : c.weight >= 20 ? 'warn' : '')}<em>${c.weight}%</em></div>`).join('')
        + '<div class="cx-crumb" style="margin-top:4px">Weights are a probable-cause estimate, not an investigation finding.</div>')
      + sec('Interventions', e.interventions.map(id => U.intRow(id)).join(''), e.interventions.length)
      + linked(e, { ints: true })
      + relations(e.id);
  };

  /* ---------- entity card ---------- */
  P.entity = id => {
    const e = D.get(id);
    if (e.type === 'Event') return eventCard(e);
    const subs = [];
    if (e.type === 'Risk') subs.push(U.riskPill(e.id));
    const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
    const KIND = { crew: 'Crew', site: 'Site-plan zone', floor: 'Floor zone', fixed: 'Fixed camera', ptz: 'PTZ camera', crane: 'Crane-mounted camera', drone: 'Drone survey' };
    if (e.kind) subs.push(`<span>${esc(KIND[e.kind] || cap(String(e.kind)))}</span>`);
    if (e.status && typeof e.status === 'string' && !['Event'].includes(e.type)) subs.push(VQ.UI.pill(cap(e.status), /Down|Late|Overdue|Fail|Delayed|Critical|alarm|Blocked|At risk/.test(e.status) ? 'high'
      : /Working|Pass|Complete|Achieved|On time|OK|Closed|Online|online|Delivered/.test(e.status) ? 'good' : 'gray'));
    const crumb = D.locOf(e.id) && !['Project', 'Enterprise', 'Site'].includes(e.type) ? U.crumb(e.id) : '';
    const facts = (FACTS[e.type] || (() => ''))(e);
    const extra = [];
    if (e.type === 'Cost' && e.kind === 'Purchase order') extra.push(`<button class="btn sm primary" data-go="c-materials/deliveries">${I('truck')}Deliveries</button>`);
    if (e.type === 'Equipment') extra.push(`<button class="btn sm primary" data-go="c-equipment/${e.id === 'TC-02' ? 'crane' : 'fleet'}">${I('crane')}Equipment</button>`);
    if (e.type === 'Risk') extra.push(`<button class="btn sm primary" data-go="c-risks/register">${I('gauge')}Risk register</button>`);
    if (e.type === 'Project' && e.key && e.key !== 'sbp') extra.push(`<button class="btn sm primary" data-go="c-project/${e.key}/overview">${I('arrow')}Project profile</button>`);
    return head(e, subs.join('')) + crumb + `<div style="margin-top:8px">${facts}</div>` + buttons(e, extra) + linked(e) + relations(e.id);
  };

  /* ---------- intervention card ---------- */
  /* media library for closure photos: suggested files first (the event's own evidence and the usual closure shots) */
  const CLOSURE = { Safety: ['cx-guardrail.jpg', 'cx-harness.jpg', 'cx-scaffold.jpg'], Quality: ['cx-inspection.jpg', 'cx-rebar-closeup.jpg', 'cx-column-cage.jpg'],
    Equipment: ['cx-tower-crane.jpg', 'cx-hoist.jpg', 'cx-crane-slew.jpg'], Materials: ['cx-rebar-stock.jpg', 'cx-material-yard.jpg', 'cx-steel-truck.jpg'],
    Schedule: ['cx-concrete-pour.jpg', 'cx-rebar-slab.jpg'], Workforce: ['cx-rebar-crew.jpg'], Engineering: ['cx-mep.jpg', 'cx-drawing.jpg'] };
  const library = () => { const keys = Object.keys(VQ.cxMedia || {}).filter(k => /^cx-/.test(k)); return keys.length ? keys
    : ['cx-guardrail.jpg', 'cx-harness.jpg', 'cx-inspection.jpg', 'cx-rebar-closeup.jpg', 'cx-tower-crane.jpg', 'cx-hoist.jpg', 'cx-rebar-stock.jpg', 'cx-material-yard.jpg',
      'cx-concrete-pour.jpg', 'cx-rebar-crew.jpg', 'cx-mep.jpg', 'cx-housekeeping.jpg', 'cx-cement-bags.jpg', 'cx-ppe.jpg', 'cx-hot-work.jpg', 'cx-excavator.jpg']; };
  const thumbBtn = (i, f) => `<button class="${i.closureEvidence && i.closureEvidence.file === f ? 'on' : ''}" data-do="evidence|${i.id}|${f}" data-tip="${esc(((VQ.cxMedia || {})[f] || {}).desc || f)}">${U.thumb(f, f, true)}<span>${esc(f.replace(/^cx-|\.jpg$/g, ''))}</span></button>`;

  P.intervention = id => {
    const i = S().int(id), e = D.get(id), nx = S().next(id), miss = S().missing(id), od = S().overdue(id);
    const verbs = { Assigned: 'Assign', 'In progress': i.status === 'Completed' ? 'Reopen' : 'Start work', Completed: 'Mark completed', Verified: 'Verify', Rejected: 'Reject', Proposed: 'Reopen' };
    const actions = nx.map(s => { const fwd = s !== 'Rejected' && S().FLOW.indexOf(s) > S().FLOW.indexOf(i.status); const blocked = s === 'Verified' && miss.length;
      return `<button class="btn sm ${fwd ? 'primary' : 'ghost'}" ${blocked ? 'disabled' : `data-do="status|${id}|${s}"`}>${fwd ? I(s === 'Verified' ? 'shieldcheck' : 'check') : ''}${verbs[s]}</button>`; }).join('');
    const sugg = [...new Set(i.eventIds.flatMap(x => D.event(x).evidence.map(f => f.file)).concat(CLOSURE[i.kind] || []))].filter(f => /^cx-/.test(f)).slice(0, 8);
    const rest = library().filter(f => !sugg.includes(f));
    const ap = i.needsApprovalBy ? D.stakeholder(i.needsApprovalBy) : null;
    const ownerOpts = D.stakeholders.map(s => `<option value="${s.id}" ${s.id === i.owner ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
    const closed = ['Verified', 'Rejected'].includes(i.status);
    const recovery = i.recoversDays ? (() => { const f = S().forecast(); return `<div class="note ${S().isActive(i) ? 'good' : ''}">Recovers ${i.recoversDays} critical-path day${i.recoversDays > 1 ? 's' : ''} once in progress.
      Live forecast: completion <b>${D.fmtDate(f.completion, 'y')}</b>, L12 exposure ${U.money(f.exposureCr, 'Estimated')} (${f.recovered} of ${D.l12.recoverCap} days recovered).</div>`; })() : '';
    return head(e, `${U.statusPill(i.status)}<span>${esc(i.kind)}</span>${od ? '<span class="cx-od">Overdue</span>' : ''}`)
      + `<p class="lead">${esc(i.text || '')}</p>`
      + sec('Status', U.stepper(i.status) + (actions ? `<div class="btns">${actions}</div>` : '')
        + (miss.length && nx.includes('Verified') ? `<div class="note warn">Before Verified: ${esc(miss.join(' · '))}</div>` : '') + recovery)
      + sec('Facts', kv([['user', 'Owner', stakeholderName(i.owner)], ['cal', 'Due', `<span class="${od ? 'cx-od' : ''}">${D.fmtDT(i.due, 'w')}</span>`],
        ['alert', 'Events', i.eventIds.map(x => `${U.chip(x, { label: `${x} · ${S().eventStatus(x)}` })}`).join(' ')],
        ['gauge', 'Risks', i.riskIds.map(x => U.chip(x, { label: `${x} · ${S().riskScore(x).score}` })).join(' ')],
        ['trend', 'Critical path', i.recoversDays ? `Recovers ${i.recoversDays} day${i.recoversDays > 1 ? 's' : ''}` : ''],
        ['rupee', 'Cost', i.costLakh ? U.money(i.costLakh / 100, 'Estimated') : ''], ['cone', 'Creates hazard', (i.hazards || []).map(h => U.chip(h)).join(' ')],
        ['crosshair', 'Outcomes', i.outcomeIds.map(o => U.chip(o, { label: `${D.name(o)} · ${U.qty(S().outcome(o).value, D.get(o).unit)}` })).join(' ')]]))
      + (closed ? '' : sec('Assign', `<div class="form"><select id="cxp-owner-${id}" aria-label="Owner">${ownerOpts}</select>
          <input type="date" id="cxp-due-${id}" value="${i.due.slice(0, 10)}" min="2026-12-11" aria-label="Due date"><button class="btn sm primary" data-do="assign|${id}">Assign</button></div>`))
      + sec('Closure photo', (i.closureEvidence ? `<div class="photo">${U.thumb(i.closureEvidence.file)}<div><b>${esc(i.closureEvidence.file)}</b><div class="cx-crumb">Attached ${esc(i.closureEvidence.t)}</div></div></div>`
        : `<div class="cx-crumb">${i.needsEvidence ? 'Required before Verified.' : 'Optional.'} Pick a photo from the evidence library.</div>`)
        + (i.status === 'Verified' ? '' : `<div class="cx-thumbs" style="margin-top:8px">${sugg.map(f => thumbBtn(i, f)).join('')}</div>`
          + (rest.length ? `<div class="cx-crumb" style="margin:8px 0 4px">Library</div><div class="cx-thumbs lib">${rest.map(f => thumbBtn(i, f)).join('')}</div>` : '')), null, 'evidence')
      + (ap ? sec('Approval', i.approvedBy
        ? `<div class="note good">${I('shieldcheck')} Approved by ${esc(D.stakeholder(i.approvedBy.role).short)} · ${esc(i.approvedBy.t)} (demo record)${i.approvedBy.note ? ` · ${esc(i.approvedBy.note)}` : ''}</div>`
        : `<div class="cx-crumb" style="display:block">Authorised role: <b style="color:var(--ink)">${esc(ap.name)}</b>. The app records this role’s approval; it does not give it.</div>
          <div class="btns"><button class="btn sm ${['In progress', 'Completed'].includes(i.status) ? 'primary' : ''}" ${['In progress', 'Completed'].includes(i.status) ? `data-do="approve|${id}"` : 'disabled'}>${I('shieldcheck')}Record approval by ${esc(ap.short)}</button></div>
          ${['In progress', 'Completed'].includes(i.status) ? '' : '<div class="cx-crumb" style="margin-top:4px">Available once the work is in progress or completed.</div>'}`, null, 'approval') : '')
      + sec('History', VQ.UI.vtimeline(i.history.slice().reverse().map(h => ({ t: h.t, text: esc(h.text), who: esc(S().who(h.who)), tone: /Verified|Approval/.test(h.text) ? 'good' : '' }))), i.history.length)
      + `<div class="btns">${i.eventIds[0] ? `<button class="btn sm" data-do="event|${i.eventIds[0]}|act">${I('arrow')}Open ${i.eventIds[0]}</button>` : ''}<button class="btn sm ghost" data-do="graph|${id}">${I('net')}Show in knowledge graph</button></div>`
      + relations(id);
  };
  return P;
})();

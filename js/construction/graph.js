/* =========================================================
   VizionIQ for Construction · Knowledge graph (route c-graph)
   explore  — the neighbourhood of one focus entity drawn from VQ.cx.edges (VQ.Viz.kgraph),
              its relations grouped by type, and "Explain the connection" (paths via VQ.cx.path).
   ontology — the 34 classes grouped, instance counts, the 13 relations with example triples,
              and a class-level diagram of how one class connects to the others.
   Focus lives in VQ.cxs.sel().focus (persisted); depth, class filters and the open question
   live in VQ.state (reset when the route changes).
   ========================================================= */
(() => {
  const D = VQ.cx, U = VQ.cxu, UI = VQ.UI, I = VQ.I, esc = VQ.esc;
  const S = () => VQ.cxs;
  const O = D.ontology;

  /* ---------- screen CSS (prefix kgx-) ---------- */
  if (!document.getElementById('css-kgx')) {
    const s = document.createElement('style'); s.id = 'css-kgx';
    s.textContent = `
.kgx-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; margin-bottom: 14px; }
.kgx-bar .lbl { font-size: 11px; font-weight: 700; letter-spacing: .3px; text-transform: uppercase; color: var(--muted); }
.kgx-entry { display: flex; flex-wrap: wrap; gap: 6px; }
.kgx-entry button { display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 16px; border: 1px solid var(--line); background: var(--card);
  font-size: 12px; font-weight: 600; color: var(--text); cursor: pointer; }
.kgx-entry button .ic { width: 13px; height: 13px; color: var(--c); }
.kgx-entry button:hover { border-color: var(--c); }
.kgx-entry button.on { background: var(--c); border-color: var(--c); color: #fff; } .kgx-entry button.on .ic { color: #fff; }
.kgx-search { position: relative; margin-bottom: 12px; }
.kgx-search input { width: 100%; box-sizing: border-box; padding: 7px 10px 7px 32px; border: 1px solid var(--line); border-radius: 8px; font: inherit; font-size: 13px; background: var(--card); color: var(--ink); }
.kgx-search input:focus { outline: none; border-color: var(--blue); box-shadow: 0 0 0 3px var(--blue-100); }
.kgx-search > .ic { position: absolute; left: 10px; top: 9px; width: 15px; height: 15px; color: var(--muted); }
.kgx-sugg { position: absolute; z-index: 20; top: calc(100% + 4px); left: 0; right: 0; background: var(--card); border: 1px solid var(--line); border-radius: 10px;
  box-shadow: 0 10px 30px rgba(7,20,48,.16); max-height: 320px; overflow-y: auto; display: none; }
.kgx-sugg.show { display: block; }
.kgx-sugg a { display: flex; align-items: center; gap: 8px; padding: 7px 10px; font-size: 12.5px; color: var(--ink); cursor: pointer; border-bottom: 1px solid var(--line-2); }
.kgx-sugg a:hover, .kgx-sugg a.on { background: var(--blue-100); text-decoration: none; }
.kgx-sugg a .ic { width: 14px; height: 14px; color: var(--c); flex: none; }
.kgx-sugg a span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; }
.kgx-sugg a em { font-style: normal; font-size: 11px; color: var(--muted); }
.kgx-sugg .none { padding: 10px; font-size: 12px; color: var(--text-2); }
.kgx-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; margin-bottom: 8px; }
.kgx-cls { display: flex; flex-wrap: wrap; gap: 5px; }
.kgx-cls button { display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px 3px 6px; border-radius: 12px; border: 1px solid var(--line); background: var(--card);
  font-size: 11.5px; font-weight: 600; color: var(--text); cursor: pointer; }
.kgx-cls button i { width: 9px; height: 9px; border-radius: 50%; background: var(--c); }
.kgx-cls button.off { color: var(--muted); background: var(--line-2); text-decoration: line-through; } .kgx-cls button.off i { background: var(--line); }
.kgx-cls button em { font-style: normal; color: var(--muted); font-weight: 500; }
.kgx-leg { display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 11.5px; color: var(--text); margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--line-2); }
.kgx-leg span { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; }
.kgx-leg i { width: 9px; height: 9px; border-radius: 50%; background: var(--c); }
.kgx-leg em { font-style: normal; color: var(--muted); }
.kgx-main { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 16px; align-items: start; }
.kgx-focus .cx-cls { margin-bottom: 6px; }
.kgx-focus h3.nm { font-size: 16px; line-height: 1.3; margin: 2px 0 4px; color: var(--ink); }
.kgx-focus .idl { font-size: 12px; color: var(--muted); margin-bottom: 8px; }
.kgx-focus .btns { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0 4px; }
.kgx-rels { max-height: 470px; overflow-y: auto; margin: 0 -4px; padding: 0 4px; }
.kgx-rel { padding: 8px 0; border-top: 1px solid var(--line-2); }
.kgx-rel h4 { font-size: 11px; font-weight: 700; letter-spacing: .3px; text-transform: uppercase; color: var(--text-2); margin: 0 0 6px; display: flex; gap: 6px; }
.kgx-rel h4 em { font-style: normal; color: var(--muted); font-weight: 600; }
.kgx-rel .it { display: flex; align-items: center; gap: 6px; min-width: 0; margin: 3px 0; }
.kgx-rel .it .cx-chip { min-width: 0; flex: 0 1 auto; }
.kgx-rel .it .go { flex: none; width: 22px; height: 22px; border-radius: 50%; display: inline-grid; place-items: center; color: var(--blue); cursor: pointer; border: 1px solid transparent; }
.kgx-rel .it .go:hover { border-color: var(--blue); background: var(--blue-100); }
.kgx-rel .it .go .ic { width: 12px; height: 12px; }
.kgx-qs { display: flex; flex-wrap: wrap; gap: 6px; }
.kgx-qs button { padding: 7px 11px; border-radius: 9px; border: 1px solid var(--line); background: var(--card); font: inherit; font-size: 12.5px; font-weight: 600;
  color: var(--ink); cursor: pointer; display: inline-flex; gap: 7px; align-items: center; }
.kgx-qs button .ic { width: 14px; height: 14px; color: var(--blue); flex: none; }
.kgx-qs button:hover { border-color: var(--blue); }
.kgx-qs button.on { border-color: var(--blue); background: var(--blue-100); }
.kgx-pick { display: flex; flex-wrap: wrap; gap: 6px 8px; align-items: center; margin-top: 10px; font-size: 12px; color: var(--text-2); }
.kgx-pick select { font: inherit; font-size: 12.5px; padding: 5px 6px; border: 1px solid var(--line); border-radius: 7px; background: var(--card); color: var(--ink); max-width: 300px; }
.kgx-res { margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--line-2); }
.kgx-ans { font-size: 13.5px; color: var(--text); margin: 0 0 10px; line-height: 1.5; }
.kgx-ans b { color: var(--ink); }
.kgx-steps { margin: 10px 0 0; padding: 0; list-style: none; counter-reset: s; }
.kgx-steps li { counter-increment: s; display: flex; gap: 10px; align-items: baseline; padding: 6px 0; border-top: 1px solid var(--line-2); font-size: 12.5px; color: var(--text); }
.kgx-steps li::before { content: counter(s); flex: none; width: 18px; height: 18px; border-radius: 50%; background: var(--line-2); color: var(--text-2); font-size: 10.5px; font-weight: 700;
  display: inline-grid; place-items: center; }
.kgx-steps li .rel { font-weight: 700; color: var(--blue); }
.kgx-alt { margin-top: 10px; font-size: 12px; color: var(--text-2); }
/* ontology */
.kgx-groups { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin-bottom: 16px; }
.kgx-grp h3 { font-size: 13px; display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin: 0 0 8px; }
.kgx-grp h3 em { font-style: normal; font-weight: 600; font-size: 11.5px; color: var(--muted); }
.kgx-grp .k { display: flex; align-items: center; gap: 8px; padding: 5px 6px; margin: 0 -6px; border-radius: 7px; cursor: pointer; font-size: 12.5px; color: var(--text); }
.kgx-grp .k:hover { background: var(--line-2); }
.kgx-grp .k.on { background: var(--blue-100); color: var(--ink); font-weight: 700; }
.kgx-grp .k i { width: 22px; height: 22px; border-radius: 6px; background: var(--c); display: inline-grid; place-items: center; color: #fff; flex: none; }
.kgx-grp .k i .ic { width: 13px; height: 13px; } .kgx-grp .k i .ic svg { stroke-width: 2.4; }
.kgx-grp .k span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kgx-grp .k b { font-weight: 600; color: var(--text-2); font-variant-numeric: tabular-nums; font-size: 12px; }
.kgx-cdesc { display: flex; flex-wrap: wrap; gap: 8px 18px; align-items: center; margin-bottom: 8px; font-size: 12.5px; color: var(--text-2); }
.kgx-trip { font-size: 12px; color: var(--text); line-height: 1.5; }
.kgx-trip .r { color: var(--blue); font-weight: 700; padding: 0 3px; }
.kgx-pair { font-size: 11.5px; color: var(--text-2); }
.kgx-note { font-size: 12px; color: var(--text-2); margin-top: 8px; }
@media (max-width: 1100px) { .kgx-main { grid-template-columns: minmax(0, 1fr); } .kgx-groups { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
`;
    document.head.appendChild(s);
  }

  /* ---------- ontology groups: data groups → the names used on this screen ---------- */
  const GROUPS = [
    ['Organisation', 'Organisation', 'Who owns, delivers and answers for the work'],
    ['Spatial', 'Place', 'Where things are: site, buildings, floors, zones, workfronts'],
    ['Schedule', 'Work', 'What is being built and when: packages, activities, milestones'],
    ['Resources', 'Resources', 'Crews, plant, materials and the suppliers behind them'],
    ['Engineering', 'Engineering', 'What the work must match: drawings, specifications, BIM'],
    ['Sensing', 'Sensing', 'How the site is seen: cameras, sensors, detections, inspections'],
    ['Findings', 'Intelligence', 'What the platform concludes: events, deviations, hazards, risks'],
    ['Response', 'Action', 'What is done about it and how it is checked: interventions, outcomes, cost'],
  ];
  const groupName = g => (GROUPS.find(x => x[0] === g) || [g, g])[1];
  const classesOf = g => Object.keys(O.classes).filter(t => O.classes[t].group === g);
  const count = t => D.byType(t).length;

  /* kgraph draws at most this many entities two hops out */
  const MAX2 = 44;

  /* entry points named in the brief; every one is an id in VQ.cx */
  const ENTRY = ['EV-01', 'EV-02', 'EV-03', 'EV-04', 'EV-05', 'LV-B12', 'PO-214', 'TC-02', 'MS-B12'];

  /* short label for a node: events by their short title, floors with the tower name */
  const label = id => {
    const e = D.get(id); if (!e) return id;
    if (e.type === 'Event') return `${e.id} · ${e.short || e.title}`;
    if (e.type === 'Floor') return D.name(id);
    if (e.type === 'Stakeholder') return e.short || e.name;
    if (['Intervention', 'Risk', 'Outcome', 'Hazard', 'Defect'].includes(e.type)) return `${e.id} · ${e.name || e.title}`;
    return D.name(id);
  };
  const entryLabel = id => {
    const e = D.get(id);
    return e.type === 'Event' ? e.id : e.type === 'Floor' ? D.name(id) : e.type === 'Milestone' ? `${e.id} (L12 slab cast)` : id;
  };
  const sub = id => { const e = D.get(id), c = O.classes[e.type]; return `${c.label} · ${e.id}`; };

  /* ---------- explain the connection: preset questions as walks through named waypoints ---------- */
  const QUESTIONS = [
    { q: 'How does PO-214 affect milestone MS-B12?', walks: [['EV-04', 'PO-214', 'MAT-REBAR', 'ACT-B12-SLAB', 'MS-B12', 'COST-L12']],
      answer: () => { const f = S().forecast(), l = S().l12();
        return `The late steel on <b>PO-214</b> is the rebar the L12 slab consumes. The slab activity holds milestone <b>MS-B12</b>, now forecast for <b>${D.fmtDate(l.pourDate, 'w')}</b> against a baseline of ${D.fmtDate(l.baseline, 'w')}. Each critical-path day costs ${U.amount(D.delayCr)}, so the slip carries ${U.money(f.exposureCr, 'Estimated')}.`; } },
    { q: 'Who is responsible for the unprotected edge?', walks: [['CAM-B12N', 'OBS-EV02', 'EV-02', 'SC-SAFE', 'SH-SAFE'], ['EV-02', 'SC-APEX', 'SH-APEX'], ['EV-02', 'HSE-WAH-04']],
      answer: () => { const e = D.event('EV-02');
        return `CAM-B12N raised the detection at ${D.fmtTime(e.detectedAt)} (${e.conf}% confidence). The event deviates from <b>HSE-WAH-04</b>. <b>SafeEdge Scaffolding &amp; Access</b> answers for the edge protection and <b>Apex Structures</b> for the workfront; their named roles are below. Event status: <b>${S().eventStatus('EV-02')}</b>.`; } },
    { q: 'What verifies the rebar fix?', walks: [['EV-03', 'INT-10', 'OUT-04', 'ITP-STR-07', 'SH-EOR'], ['EV-03', 'INT-11', 'ITP-STR-07']],
      answer: () => { const a = S().int('INT-10'), b = S().int('INT-11');
        return `Re-spacing bay B2–C3 (<b>INT-10</b>, ${a.status.toLowerCase()}) and the tape check (<b>INT-11</b>, ${b.status.toLowerCase()}) both close through hold point <b>ITP-STR-07</b>. The hold point is released only by the <b>Engineer of Record’s representative</b>; the platform records that approval, it does not give it.`; } },
    { q: 'Why does the TC-02 fault hold up the L12 pour?', walks: [['EV-05', 'TC-02', 'ACT-B12-SLAB', 'MS-B12'], ['TC-02', 'WO-87']],
      answer: () => { const k = S().kpis().equipment.liftsB;
        return `The L12 slab activity requires TC-02 for rebar and formwork lifts. With the crane down, Tower B gets ${k.now} lifts a day against ${k.plan} planned. TC-02 returns when work order <b>WO-87</b> closes.`; } },
    { q: 'How does the short rebar crew reach the slab and its quality?', walks: [['EV-08', 'CREW-B12-RF', 'ACT-B12-SLAB', 'MS-B12'], ['EV-08', 'EV-03']],
      answer: () => { const r = S().kpis().workforce.rebarCrew;
        return `Crew CREW-B12-RF is assigned to the L12 slab with ${r.actual} of ${r.planned} fixers. The shortfall slows the top mat (and the milestone with it) and is linked to the spacing deviation in <b>EV-03</b>.`; } },
  ];

  /* walk the waypoints with VQ.cx.path; each leg keeps the stored edge direction for its sentence */
  const walk = pts => {
    const ids = [pts[0]], steps = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p = D.path(pts[i], pts[i + 1]); if (!p) return null;
      p.ids.slice(1).forEach(x => ids.push(x));
      p.edges.forEach((e, k) => steps.push({ from: p.ids[k], to: p.ids[k + 1], edge: e }));
    }
    return { ids, steps };
  };
  /* sentence for one stored triple: "MAT-REBAR depends on PO-214" */
  const sentence = ([a, rel, b]) => `${U.link(a, esc(label(a)))} <span class="rel">${esc(rel)}</span> ${U.link(b, esc(label(b)))}`;
  /* relation as read along the walk (from → to) */
  const relAlong = st => st.edge[0] === st.from ? st.edge[1] : O.inverse[st.edge[1]];

  /* a set of walks → VQ.Viz.dag (layered left → right in walk order) */
  const pathDag = walks => {
    const nodes = new Map(), edges = new Map();
    walks.forEach(w => {
      w.ids.forEach(id => { if (!nodes.has(id)) { const e = D.get(id), c = O.classes[e.type];
        nodes.set(id, { id, label: label(id), sub: c.label, type: e.type, do: `ent|${id}`, tone: e.type === 'Event' && e.sev === 'critical' ? 'crit' : null }); } });
      w.steps.forEach(st => { const k = st.from + '>' + st.to; if (!edges.has(k)) edges.set(k, { from: st.from, to: st.to, label: relAlong(st) }); });
    });
    return VQ.Viz.dag({ nodes: [...nodes.values()], edges: [...edges.values()], types: O.classes, nodeW: 180, minNodeW: 132, minGapX: 36, legend: false });
  };

  /* entities offered in the custom from/to pickers */
  const PICK = ['EV-01', 'EV-02', 'EV-03', 'EV-04', 'EV-05', 'EV-06', 'EV-07', 'EV-08', 'EV-09', 'EV-10', 'LV-B12', 'WF-B12-N', 'ACT-B12-SLAB', 'ACT-B13-COL',
    'MS-B12', 'MS-B-TOP', 'MS-HANDOVER', 'PO-214', 'MAT-REBAR', 'SUP-STEELCO', 'TC-02', 'TC-01', 'MC-50', 'CREW-B12-RF', 'CAM-B12N', 'ITP-STR-07', 'S-B-12-042',
    'HSE-WAH-04', 'SC-SAFE', 'SC-APEX', 'SC-IRON', 'SH-EOR', 'R-01', 'R-02', 'INT-04', 'INT-05', 'INT-10', 'COST-L12'].filter(id => D.get(id));
  const options = cur => {
    const by = {};
    PICK.forEach(id => { const g = O.classes[D.get(id).type].label; (by[g] = by[g] || []).push(id); });
    return Object.entries(by).map(([g, ids]) => `<optgroup label="${esc(g)}">${ids.map(id => `<option value="${id}" ${id === cur ? 'selected' : ''}>${esc(clipText(label(id), 60))}</option>`).join('')}</optgroup>`).join('');
  };
  const clipText = (t, n) => t.length > n ? t.slice(0, n - 1) + '…' : t;

  /* ---------- search inside the graph ---------- */
  const INDEX = Object.values(D.all).map(e => ({ id: e.id, type: e.type, text: `${e.id} ${D.name(e.id)} ${e.short || ''}`.toLowerCase() }));
  VQ.cxGraph = {
    suggest(q) {
      const box = document.getElementById('kgx-sugg'); if (!box) return;
      const t = q.trim().toLowerCase();
      if (!t) { box.classList.remove('show'); return; }
      const words = t.split(/\s+/);
      const hits = INDEX.filter(x => words.every(w => x.text.includes(w)))
        .sort((a, b) => (b.id.toLowerCase().startsWith(t) - a.id.toLowerCase().startsWith(t)) || D.links(b.id).length - D.links(a.id).length).slice(0, 12);
      box.innerHTML = hits.map((x, i) => { const c = O.classes[x.type];
        return `<a class="${i === 0 ? 'on' : ''}" style="--c:${c.color}" data-do="sel|focus=${x.id}">${I(c.icon)}<span>${esc(label(x.id))}</span><em>${esc(c.label)}</em></a>`; }).join('')
        || '<div class="none">No entity matches. Try an id such as PO-214 or a word such as crane.</div>';
      box.classList.add('show');
    },
    key(e) {
      if (e.key === 'Enter') { const a = document.querySelector('#kgx-sugg a'); if (a) a.click(); }
      if (e.key === 'Escape') { e.target.value = ''; VQ.cxGraph.suggest(''); }
    },
  };

  /* ---------- explore ---------- */
  const focusId = () => { const f = S().sel().focus; return D.get(f) ? D.get(f).id : 'EV-01'; };
  const offGroups = () => (VQ.state.kgOff || '').split(',').filter(Boolean);
  /* the open question: an index into QUESTIONS, or 'c' for the custom from/to pair */
  const question = () => { const q = VQ.state.kgQ; return q === 'c' ? 'c' : QUESTIONS[+q] ? +q : 0; };
  const toggleGroup = g => { const off = new Set(offGroups()); off.has(g) ? off.delete(g) : off.add(g); return [...off].join(','); };

  const entryBar = f => `<div class="kgx-bar"><span class="lbl">Start from</span><div class="kgx-entry">${ENTRY.map(id => { const c = O.classes[D.get(id).type];
    return `<button class="${id === f ? 'on' : ''}" style="--c:${c.color}" data-do="sel|focus=${id}" data-tip="${esc(label(id))}">${I(c.icon)}${esc(entryLabel(id))}</button>`; }).join('')}</div></div>`;
  const searchBox = () => `<div class="kgx-search">${I('search')}<input id="kgx-q" placeholder="Find any entity: id, name, crane, drawing…" autocomplete="off"
    oninput="VQ.cxGraph.suggest(this.value)" onkeydown="VQ.cxGraph.key(event)"><div class="kgx-sugg" id="kgx-sugg"></div></div>`;

  /* neighbourhood nodes and edges for kgraph (two hops; kgraph cuts to the chosen depth) */
  const graphData = f => {
    const nb = D.neighbors(f, 2);
    const nodes = nb.nodes.map(n => ({ id: n.id, label: label(n.id), type: D.get(n.id).type, sub: sub(n.id) }));
    return { nodes, edges: nb.edges.map(([a, rel, b]) => ({ from: a, rel, to: b })), depthOf: new Map(nb.nodes.map(n => [n.id, n.depth])) };
  };

  const relationsList = f => {
    const groups = new Map();
    D.links(f).forEach(l => { if (!l.ent) return; const k = l.label; if (!groups.has(k)) groups.set(k, []); if (!groups.get(k).some(x => x.id === l.id)) groups.get(k).push(l); });
    const order = [...groups.keys()].sort((a, b) => groups.get(b).length - groups.get(a).length);
    return order.map(k => `<div class="kgx-rel"><h4>${esc(k)} <em>${groups.get(k).length}</em></h4>${groups.get(k).map(l =>
      `<div class="it">${U.chip(l.id, { label: label(l.id) })}<a class="go" data-do="sel|focus=${l.id}" data-tip="Centre the graph on ${esc(l.id)}">${I('crosshair')}</a></div>`).join('')}</div>`).join('');
  };

  const focusCard = f => {
    const e = D.get(f), links = D.links(f), types = new Set(links.map(l => l.ent && l.ent.type));
    const btns = [`<button class="btn sm primary" data-do="ent|${f}">${I('info')}Details</button>`];
    if (e.type === 'Event') btns.push(`<button class="btn sm" data-do="event|${f}">${I('arrow')}Open investigation</button>`);
    if (D.locOf(f)) btns.push(`<button class="btn sm ghost" data-do="site|${f}">${I('mappin')}Show on site</button>`);
    return UI.card('', `<div class="kgx-focus">${U.classBadge(e.type)}<h3 class="nm">${esc(D.name(f))}</h3>
      <div class="idl">${esc(f)} · ${links.length} relations to ${types.size} classes</div>${D.locOf(f) ? U.crumb(f) : ''}
      <div class="btns">${btns.join('')}</div></div><div class="kgx-rels">${relationsList(f)}</div>`);
  };

  const explainCard = () => {
    const qi = question();
    const custom = qi === 'c';
    const from = VQ.state.kgFrom || 'TC-02', to = VQ.state.kgTo || 'COST-L12';
    let body;
    if (custom) {
      const p = D.path(from, to);
      if (!p) body = `<p class="kgx-ans">No connection between ${esc(label(from))} and ${esc(label(to))} in the graph.</p>`;
      else {
        const w = { ids: p.ids, steps: p.edges.map((e, k) => ({ from: p.ids[k], to: p.ids[k + 1], edge: e })) };
        body = `<p class="kgx-ans">Shortest connection: <b>${p.edges.length} step${p.edges.length === 1 ? '' : 's'}</b> from ${U.link(from, esc(label(from)))} to ${U.link(to, esc(label(to)))}.</p>
          ${pathDag([w])}<ol class="kgx-steps">${p.edges.map(e => `<li><span>${sentence(e)}</span></li>`).join('')}</ol>`;
      }
    } else {
      const Q = QUESTIONS[qi], walks = Q.walks.map(walk).filter(Boolean);
      const triples = []; const seen = new Set();
      walks.forEach(w => w.steps.forEach(st => { const k = st.edge.join('|'); if (!seen.has(k)) { seen.add(k); triples.push(st.edge); } }));
      const first = Q.walks[0], direct = D.path(first[0], first[first.length - 1]);
      body = `<p class="kgx-ans">${Q.answer()}</p>${pathDag(walks)}<ol class="kgx-steps">${triples.map(e => `<li><span>${sentence(e)}</span></li>`).join('')}</ol>`
        + (direct && direct.edges.length < walks[0].steps.length ? `<div class="kgx-alt">Shortest link in the graph: ${direct.edges.map(sentence).join(' · ')}. The walk above follows the work instead.</div>` : '');
    }
    const qs = QUESTIONS.map((q, i) => `<button class="${i === qi ? 'on' : ''}" data-set="kgQ=${i}">${I('route')}<span>${esc(q.q)}</span></button>`).join('');
    const pick = `<div class="kgx-pick"><span>Or pick two entities: from</span><select onchange="VQ.state.kgQ='c';VQ.set('kgFrom',this.value)">${options(from)}</select>
      <span>to</span><select onchange="VQ.state.kgQ='c';VQ.set('kgTo',this.value)">${options(to)}</select><button class="btn sm ${custom ? 'primary' : ''}" data-set="kgQ=c">${I('route')}Find the connection</button></div>`;
    return UI.card('Explain the connection', `<div class="kgx-qs">${qs}</div>${pick}<div class="kgx-res">${body}</div>`,
      { icon: 'route', right: '<span class="small t2">Paths are walked on the live graph with VQ.cx.path</span>' });
  };

  const explore = () => {
    const f = focusId(), depth = VQ.state.kgDepth === '2' ? 2 : 1, off = offGroups();
    const g = graphData(f);
    const hiddenTypes = new Set(off.flatMap(classesOf));
    const shown = Object.keys(O.classes).filter(t => !hiddenTypes.has(t));
    /* class-group filter chips with how many entities of the group sit within the chosen depth */
    const inDepth = g.nodes.filter(n => g.depthOf.get(n.id) <= depth && n.id !== f);
    const chips = GROUPS.map(([k, name]) => { const n = inDepth.filter(x => O.classes[x.type].group === k).length; if (!n) return '';
      const c = O.classes[classesOf(k)[0]].color;
      return `<button class="${off.includes(k) ? 'off' : ''}" style="--c:${c}" data-set="kgOff=${toggleGroup(k)}" data-tip="${esc(GROUPS.find(x => x[0] === k)[2])}">
        <i></i>${esc(name)} <em>${n}</em></button>`; }).join('');
    const qi = question(), walkIds = qi !== 'c' && QUESTIONS[qi] ? (walk(QUESTIONS[qi].walks[0]) || {}).ids : null;
    const graph = VQ.Viz.kgraph({
      nodes: g.nodes, edges: g.edges, focus: f, depth, types: O.classes, h: 560, max2: MAX2,
      filterTypes: off.length ? shown : null, typeOrder: GROUPS.flatMap(([k]) => classesOf(k)),
      refocus: k => `data-do="sel|focus=${esc(k)}"`, legend: false, path: walkIds && walkIds.includes(f) ? walkIds : null,
    });
    /* kgraph draws at most max2 entities two hops out; say how many it left out */
    const far = inDepth.filter(n => g.depthOf.get(n.id) === 2 && !hiddenTypes.has(n.type)).length;
    const extra = depth === 2 && far > MAX2 ? `<span class="t2">${far - MAX2} more entities two hops out are not drawn; centre on a neighbour to reach them</span>` : '';
    /* class legend under the graph: the classes actually drawn, with counts */
    /* counts follow kgraph's own cut: two-hop entities ranked by degree, then data order, first MAX2 kept */
    const deg = new Map(); g.edges.forEach(e => { deg.set(e.from, (deg.get(e.from) || 0) + 1); deg.set(e.to, (deg.get(e.to) || 0) + 1); });
    const idx = new Map(g.nodes.map((n, i) => [n.id, i]));
    const ring2 = inDepth.filter(n => g.depthOf.get(n.id) === 2 && !hiddenTypes.has(n.type))
      .sort((a, b) => (deg.get(b.id) || 0) - (deg.get(a.id) || 0) || idx.get(a.id) - idx.get(b.id)).slice(0, MAX2);
    const drawn = new Map();
    inDepth.filter(n => g.depthOf.get(n.id) === 1).concat(ring2).forEach(n => { if (!hiddenTypes.has(n.type)) drawn.set(n.type, (drawn.get(n.type) || 0) + 1); });
    const legendHtml = `<div class="kgx-leg">${GROUPS.flatMap(([k]) => classesOf(k)).filter(t => drawn.has(t)).map(t =>
      `<span style="--c:${O.classes[t].color}"><i></i>${esc(O.classes[t].label)} <em>${drawn.get(t)}</em></span>`).join('')}${extra}</div>`;
    const tools = `<div class="kgx-tools">${UI.seg('kgDepth', [['1', '1 hop'], ['2', '2 hops']], String(depth))}<div class="kgx-cls">${chips}</div></div>`;
    return entryBar(f)
      + `<div class="kgx-main">${UI.card(`Around ${esc(label(f))}`, tools + graph + legendHtml, { icon: 'net' })}<div>${searchBox()}${focusCard(f)}</div></div>`
      + explainCard();
  };

  /* ---------- ontology ---------- */
  /* class-level edges: [fromType, rel, toType, count] over the whole graph */
  const CLASS_EDGES = (() => {
    const m = new Map();
    D.edges.forEach(([a, rel, b]) => { const ta = D.get(a).type, tb = D.get(b).type, k = `${ta}|${rel}|${tb}`; m.set(k, (m.get(k) || 0) + 1); });
    return [...m].map(([k, n]) => { const [from, rel, to] = k.split('|'); return { from, rel, to, n }; });
  })();
  /* an example triple per relation, preferring the five scenarios */
  const SCEN = ['EV-01', 'EV-02', 'EV-03', 'EV-04', 'EV-05', 'PO-214', 'TC-02', 'ACT-B12-SLAB', 'MS-B12', 'MAT-REBAR', 'INT-10', 'ITP-STR-07', 'CAM-B12N', 'OBS-EV02', 'WF-B12-N', 'SC-SAFE'];
  const example = rel => {
    const all = D.edges.filter(e => e[1] === rel);
    const score = e => (SCEN.includes(e[0]) ? 2 : 0) + (SCEN.includes(e[2]) ? 2 : 0);
    return all.slice().sort((x, y) => score(y) - score(x))[0];
  };

  const classPanel = t => {
    const c = O.classes[t], outs = CLASS_EDGES.filter(x => x.from === t && x.to !== t), ins = CLASS_EDGES.filter(x => x.to === t && x.from !== t);
    const self = CLASS_EDGES.filter(x => x.from === t && x.to === t);
    /* one node per neighbouring class and side; its relations are joined on the edge label */
    const side = (rows, key) => {
      const m = new Map();
      rows.forEach(x => { const k = x[key]; if (!m.has(k)) m.set(k, { cls: k, rels: [], n: 0 }); const g = m.get(k); g.rels.push(x.rel); g.n += x.n; });
      return [...m.values()].sort((p, q) => q.n - p.n);
    };
    const sIn = side(ins, 'from'), sOut = side(outs, 'to');
    const ti = sIn.slice(0, 8), to = sOut.slice(0, 8);
    const nodes = [{ id: 'c:' + t, label: c.label, sub: `${count(t)} in this project`, type: t, layer: 1 }];
    const edges = [];
    ti.forEach(x => { const id = 'i:' + x.cls; nodes.push({ id, label: O.classes[x.cls].label, sub: `${x.n} edges · ${count(x.cls)} instances`, type: x.cls, layer: 0, do: `kgcls|${x.cls}` });
      edges.push({ from: id, to: 'c:' + t, label: x.rels.join(', ') }); });
    to.forEach(x => { const id = 'o:' + x.cls; nodes.push({ id, label: O.classes[x.cls].label, sub: `${x.n} edges · ${count(x.cls)} instances`, type: x.cls, layer: 2, do: `kgcls|${x.cls}` });
      edges.push({ from: 'c:' + t, to: id, label: x.rels.join(', ') }); });
    const more = sIn.length - ti.length + sOut.length - to.length;
    const inst = D.byType(t).sort((a, b) => D.links(b.id).length - D.links(a.id).length).slice(0, 10);
    const diagram = nodes.length > 1 ? VQ.Viz.dag({ nodes, edges, types: O.classes, nodeW: 210, legend: false, gapY: 12, maxGapX: 260 })
      : '<p class="t2">No edges connect this class to another class yet.</p>';
    return UI.card(`How ${esc(c.label)} connects`, `<div class="kgx-cdesc">${U.classBadge(t)}<span>${esc(groupName(c.group))} group</span><span>${count(t)} instances</span>
        <span>${ins.reduce((a, x) => a + x.n, 0) + outs.reduce((a, x) => a + x.n, 0) + self.reduce((a, x) => a + x.n, 0)} edges</span></div>
      ${diagram}
      <div class="kgx-note">Left: classes that point to ${esc(c.label)}. Right: classes it points to. Edge labels name the relations; each card gives the edge count. Click a class to centre the diagram on it.${more > 0 ? ` ${more} classes with fewer edges are not drawn.` : ''}${self.length ? ` Also ${self.map(x => `${x.rel} another ${c.label.toLowerCase()} (${x.n})`).join(', ')}.` : ''}</div>
      <div class="kgx-cdesc" style="margin-top:12px"><span>Most connected instances</span></div>${U.chips(inst.map(e => e.id), { short: false })}
      <div class="row wrap" style="gap:8px;margin-top:10px">${inst[0] ? `<button class="btn sm" data-do="graph|${inst[0].id}">${I('net')}Explore ${esc(inst[0].id)} in the graph</button>` : ''}</div>`,
    { icon: 'hex' });
  };

  const ontology = () => {
    const cur = O.classes[VQ.state.kgCls] ? VQ.state.kgCls : 'Event';
    const groups = GROUPS.map(([k, name, desc]) => { const cls = classesOf(k);
      return `<div class="card kgx-grp"><h3>${esc(name)}<em>${cls.reduce((a, t) => a + count(t), 0)} entities</em></h3><div class="small t2" style="margin:-4px 0 8px">${esc(desc)}</div>
        ${cls.map(t => { const c = O.classes[t];
          return `<div class="k ${t === cur ? 'on' : ''}" style="--c:${c.color}" data-set="kgCls=${t}" data-tip="${esc(c.label)}: ${count(t)} in this project">
            <i>${I(c.icon)}</i><span>${esc(c.label)}</span><b>${VQ.fmt(count(t))}</b></div>`; }).join('')}</div>`; }).join('');
    const relRows = O.relations.map(rel => {
      const pairs = CLASS_EDGES.filter(x => x.rel === rel).sort((a, b) => b.n - a.n);
      const ex = example(rel);
      return { rel, inv: O.inverse[rel], n: pairs.reduce((a, x) => a + x.n, 0), pairs, ex };
    });
    const table = UI.table([
      { k: 'rel', label: 'Relation', fmt: (v, r) => `<b class="ink">${esc(v)}</b><div class="kgx-pair">reads back as “${esc(r.inv)}”</div>` },
      { k: 'n', label: 'Edges', r: true, fmt: v => VQ.fmt(v) },
      { k: 'pairs', label: 'Most common class pairs', fmt: v => `<div class="kgx-pair">${v.slice(0, 3).map(p => `${esc(O.classes[p.from].label)} → ${esc(O.classes[p.to].label)} (${p.n})`).join('<br>')}</div>` },
      { k: 'ex', label: 'Example from this project', fmt: v => v ? `<div class="kgx-trip">${U.link(v[0], esc(label(v[0])))}<span class="r">${esc(v[1])}</span>${U.link(v[2], esc(label(v[2])))}</div>` : '' },
    ], relRows);
    const total = Object.keys(D.all).length;
    return `<div class="kgx-groups">${groups}</div>
      ${classPanel(cur)}
        ${UI.card('The 13 relations', table + `<div class="kgx-note">${VQ.fmt(D.edges.length)} edges join ${VQ.fmt(total)} entities. Every edge is stored once, in the direction shown; the reverse reading is derived.</div>`, { icon: 'link' })}`;
  };

  /* clicking a class card in the class diagram re-centres the diagram on that class */
  VQ.do.kgcls = t => VQ.set('kgCls', t);

  VQ.screen('c-graph', {
    ws: 'construction',
    title: 'Knowledge graph',
    sub: () => `${VQ.fmt(Object.keys(D.all).length)} entities of ${Object.keys(O.classes).length} classes, joined by ${VQ.fmt(D.edges.length)} edges of ${O.relations.length} relation types`,
    tabs: [['explore', 'Explore'], ['ontology', 'Ontology']],
    views: {
      explore: { render: explore },
      ontology: { render: ontology },
    },
  });
})();

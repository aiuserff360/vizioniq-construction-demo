/* =========================================================
   VizionIQ for Construction · live state (VQ.cxs)
   Interventions move through Proposed → Assigned → In progress → Completed → Verified (or Rejected).
   Everything else here is derived from that state and never stored: event status, counts, the L12 slip,
   the project forecast and exposure, risk scores, outcomes and the Project Command Center KPIs.
   Also holds the persisted selection (building/level/zone/workfront/focus) and the as-of week.
   Persisted with VQ.store under 'cx.state'. Every change re-renders the screen and the side panel.
   ========================================================= */
VQ.cxs = (() => {
  const D = VQ.cx, S = {}, KEY = 'cx.state', VERSION = 3;
  const FLOW = ['Proposed', 'Assigned', 'In progress', 'Completed', 'Verified'];
  const STATUSES = FLOW.concat('Rejected');
  const ACTIVE = ['In progress', 'Completed', 'Verified']; /* counts toward recovery, risk mitigation and outcomes */
  const DONE = ['Completed', 'Verified'];
  const NEXT = { Proposed: ['Assigned', 'Rejected'], Assigned: ['In progress', 'Rejected'], 'In progress': ['Completed'], Completed: ['Verified', 'In progress'], Verified: [], Rejected: ['Proposed'] };
  const MUTABLE = ['owner', 'due', 'status', 'closureEvidence', 'approvedBy', 'history'];
  const DEFAULT_LEVEL = { A: 14, B: 12, C: 9, P: -1 };
  S.FLOW = FLOW; S.STATUSES = STATUSES; S.ACTIVE = ACTIVE;
  S.LIFECYCLE = ['Observe', 'Understand', 'Detect', 'Investigate', 'Anticipate', 'Recommend', 'Intervene', 'Verify'];

  /* ---------- persistence ---------- */
  const clone = v => JSON.parse(JSON.stringify(v));
  const seed = () => ({
    v: VERSION, clock: 0, log: [],
    ints: Object.fromEntries(D.interventions.map(i => [i.id, clone(Object.fromEntries(MUTABLE.map(k => [k, i[k]])))])),
    sel: { bid: 'B', level: 12, zone: 'N', wf: 'WF-B12-N', site: 'twB', focus: 'EV-01' },
    asOf: D.now.weekIdx,
  });
  const load = () => {
    const s = VQ.store.get(KEY, null);
    if (!s || s.v !== VERSION || !s.ints || D.interventions.some(i => !s.ints[i.id])) return seed();
    return s;
  };
  let st = load();
  const save = () => VQ.store.set(KEY, st);

  /* demo clock: the demo moment is 09:20; each recorded action moves it on two minutes */
  S.now = () => { const m = 9 * 60 + 20 + st.clock * 2; return `${D.fmtDate(D.now.date)} ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  const stamp = () => { st.clock++; return S.now(); };
  const ACTOR = 'SH-PD'; /* the signed-in demo role */
  const shortOf = id => { const s = D.stakeholder(id); return s ? s.short : id === 'VizionIQ' ? 'VizionIQ' : id; };
  S.who = shortOf;

  /* bell count = open critical + high events; refresh the screen (and the side panel through VQ.render) */
  S.updateBell = () => { const el = document.getElementById('bell-n'); if (el) { const c = S.counts(); el.textContent = c.critical + c.high || ''; } };
  const changed = () => { save(); S.updateBell(); if (VQ.render && document.getElementById('main')) VQ.render(true); };
  const record = (id, text, who) => { const t = stamp(); st.ints[id].history.push({ t, who: who || ACTOR, text }); st.log.unshift({ t, id, text, who: who || ACTOR }); st.log = st.log.slice(0, 60); };

  /* ---------- interventions ---------- */
  /* int(id) → the seed intervention merged with its live state (a copy: change it through the actions below) */
  S.int = id => { const base = D.interventions.find(i => i.id === id); return base ? { ...base, ...clone(st.ints[id]) } : null; };
  /* ints(filter) → filter is a function, or {event, risk, status (string|array), kind, owner, open:true (not Verified/Rejected), recovery:true} */
  S.ints = f => {
    const all = D.interventions.map(i => S.int(i.id));
    if (!f) return all;
    if (typeof f === 'function') return all.filter(f);
    const st2 = f.status ? [].concat(f.status) : null;
    return all.filter(i => (!f.event || i.eventIds.includes(f.event)) && (!f.risk || i.riskIds.includes(f.risk)) && (!st2 || st2.includes(i.status))
      && (!f.kind || i.kind === f.kind) && (!f.owner || i.owner === f.owner) && (!f.open || !['Verified', 'Rejected'].includes(i.status))
      && (!f.recovery || i.recoversDays > 0));
  };
  S.isActive = i => ACTIVE.includes((typeof i === 'string' ? S.int(i) : i).status);
  /* next(id) → statuses the intervention may move to now */
  S.next = id => { const i = S.int(id); return i ? NEXT[i.status].slice() : []; };
  /* missing(id) → what still blocks Verified: e.g. ['Closure photo', 'Approval: Site Safety Officer'] */
  S.missing = id => {
    const i = S.int(id), m = [];
    if (!i) return m;
    if (i.needsEvidence && !i.closureEvidence) m.push('Closure photo');
    if (i.needsApprovalBy && !i.approvedBy) m.push('Approval: ' + shortOf(i.needsApprovalBy));
    return m;
  };
  S.overdue = id => { const i = S.int(id); return !!i && !['Completed', 'Verified', 'Rejected'].includes(i.status) && i.due < D.now.iso; };

  /* setStatus(id, status, note) → {ok, reason}. Enforces the flow and the Verified requirements */
  S.setStatus = (id, status, note) => {
    const i = S.int(id);
    if (!i) return { ok: false, reason: 'Unknown intervention ' + id };
    if (!NEXT[i.status].includes(status)) return { ok: false, reason: `${i.status} cannot move to ${status}` };
    if (status === 'Verified') { const m = S.missing(id); if (m.length) return { ok: false, reason: 'Still needed: ' + m.join(', ') }; }
    st.ints[id].status = status;
    record(id, `Status: ${status}${note ? ' · ' + note : ''}`);
    changed();
    return { ok: true };
  };
  /* assign(id, ownerId, due) → {ok, reason}. due: 'YYYY-MM-DD' or ISO datetime. A Proposed intervention becomes Assigned */
  S.assign = (id, ownerId, due) => {
    const i = S.int(id);
    if (!i) return { ok: false, reason: 'Unknown intervention ' + id };
    if (ownerId && !D.stakeholder(ownerId)) return { ok: false, reason: 'Unknown stakeholder ' + ownerId };
    if (['Verified', 'Rejected'].includes(i.status)) return { ok: false, reason: `A ${i.status.toLowerCase()} intervention cannot be reassigned` };
    if (ownerId) st.ints[id].owner = ownerId;
    if (due) st.ints[id].due = due.length === 10 ? due + 'T17:00' : due;
    if (st.ints[id].status === 'Proposed') st.ints[id].status = 'Assigned';
    record(id, `Assigned to ${shortOf(st.ints[id].owner)}, due ${D.fmtDT(st.ints[id].due)}`);
    changed();
    return { ok: true };
  };
  /* approve(id, roleId, note) → {ok, reason}. Records the authorised role's approval; the app never approves on its own */
  S.approve = (id, roleId, note) => {
    const i = S.int(id);
    if (!i) return { ok: false, reason: 'Unknown intervention ' + id };
    if (!i.needsApprovalBy) return { ok: false, reason: 'No approval needed' };
    roleId = roleId || i.needsApprovalBy;
    if (roleId !== i.needsApprovalBy) return { ok: false, reason: `Only the ${shortOf(i.needsApprovalBy)} can approve this` };
    if (!['In progress', 'Completed'].includes(i.status)) return { ok: false, reason: 'Approval is recorded once the work is in progress or completed' };
    const t = stamp();
    st.ints[id].approvedBy = { role: roleId, t, note: note || '' };
    st.ints[id].history.push({ t, who: roleId, text: `Approval recorded${note ? ' · ' + note : ''} (demo record)` });
    st.log.unshift({ t, id, text: 'Approval recorded', who: roleId });
    changed();
    return { ok: true };
  };
  /* evidence(id, file) → attaches a closure photo from the media library */
  S.evidence = (id, file) => {
    const i = S.int(id);
    if (!i || !file) return { ok: false, reason: 'Pick a photo' };
    st.ints[id].closureEvidence = { file, t: S.now() };
    record(id, `Closure photo attached: ${file}`);
    changed();
    return { ok: true };
  };
  /* applyOption('B'|'C') → moves the option's interventions to In progress (assigning them first where needed) */
  S.applyOption = optId => {
    const o = D.recovery.find(r => r.id === optId); if (!o) return { ok: false };
    o.ints.forEach(id => {
      const s = st.ints[id];
      if (s.status === 'Proposed' || s.status === 'Rejected') { s.status = 'Assigned'; record(id, `Assigned to ${shortOf(s.owner)} (recovery option ${optId})`); }
      if (s.status === 'Assigned') { s.status = 'In progress'; record(id, `Status: In progress (recovery option ${optId})`); }
    });
    changed();
    return { ok: true };
  };
  S.log = () => st.log.slice();

  /* ---------- derived: events ---------- */
  /* eventStatus(id) → 'Open' | 'Action assigned' | 'In progress' | 'Resolved' | 'Verified' (from its interventions) */
  S.eventStatus = evId => {
    const list = S.ints({ event: evId }).filter(i => i.status !== 'Rejected');
    if (!list.length) return 'Open';
    if (list.every(i => i.status === 'Verified')) return 'Verified';
    if (list.every(i => DONE.includes(i.status))) return 'Resolved';
    if (list.some(i => ACTIVE.includes(i.status))) return 'In progress';
    if (list.some(i => i.status === 'Assigned')) return 'Action assigned';
    return 'Open';
  };
  /* stage(id) → index into LIFECYCLE of the step the event is at now (8 = all done) */
  S.stage = evId => ({ Open: 5, 'Action assigned': 6, 'In progress': 6, Resolved: 7, Verified: 8 })[S.eventStatus(evId)];
  S.isOpen = evId => !['Resolved', 'Verified'].includes(S.eventStatus(evId));
  /* activeEvents() → unresolved events, most severe first, newest first within a severity */
  S.activeEvents = () => D.events.filter(e => S.isOpen(e.id))
    .sort((a, b) => D.sevOrder[a.sev] - D.sevOrder[b.sev] || (a.detectedAt < b.detectedAt ? 1 : -1));
  S.counts = () => {
    const c = { critical: 0, high: 0, medium: 0, low: 0, total: 0 };
    S.activeEvents().forEach(e => { c[e.sev]++; c.total++; });
    return c;
  };

  /* ---------- derived: L12 slip and the project forecast ---------- */
  const recoveryActive = () => S.ints(i => i.recoversDays > 0 && ACTIVE.includes(i.status));
  /* l12() → {recovered, slipDays, pourDate, northPour, baseline, doNothing, ints:[ids]} */
  S.l12 = () => {
    const act = recoveryActive();
    const recovered = Math.min(D.l12.recoverCap, act.reduce((s, i) => s + i.recoversDays, 0));
    const gain = Math.min(D.l12.pourGainCap, act.reduce((s, i) => s + (i.pourDays || 0), 0));
    return { recovered, slipDays: D.l12.slipDays - recovered, pourDate: D.addDays(D.l12.doNothingPour, -gain),
      northPour: act.some(i => i.northPour) ? D.l12.northPour : null, baseline: D.l12.baselinePour, doNothing: D.l12.doNothingPour, ints: act.map(i => i.id) };
  };
  /* forecast() → {completion, slipDays (L12 days on the critical path), priorSlipDays, totalSlipDays, exposureCr, actionCostCr, recovered, option, baseline, toppingOut} */
  S.forecast = () => {
    const l = S.l12(), act = recoveryActive();
    const ids = act.map(i => i.id).sort().join();
    const option = !act.length ? 'A' : D.recovery.find(o => o.ints.slice().sort().join() === ids)?.id || 'custom';
    return {
      baseline: D.project.baseline, completion: D.addDays(D.project.baseline, D.project.priorSlipDays + l.slipDays),
      slipDays: l.slipDays, priorSlipDays: D.project.priorSlipDays, totalSlipDays: D.project.priorSlipDays + l.slipDays,
      exposureCr: Math.round(l.slipDays * D.delayCr * 100) / 100, actionCostCr: Math.round(act.reduce((s, i) => s + i.costLakh, 0)) / 100,
      recovered: l.recovered, option, toppingOut: D.addDays('2027-01-26', l.slipDays), l12: l,
    };
  };
  /* actFc(id) / msFc(id) → live forecast {fcStart, fcFinish} / ISO date for activities and milestones on the Tower B chain */
  S.actFc = id => {
    const a = D.activities.find(x => x.id === id); if (!a) return null;
    if (!a.chain) return { fcStart: a.fcStart, fcFinish: a.fcFinish };
    const l = S.l12();
    if (a.chain === 'l12') return { fcStart: a.fcStart, fcFinish: l.pourDate };
    const [s, f] = D.chainShift(a.chain, l.slipDays);
    let fcStart = D.addDays(a.blStart, s);
    const fcFinish = D.addDays(a.blFinish, f);
    /* L13 columns need the L12 deck (the north segment, when the pour is split) */
    if (a.id === 'ACT-B13-COL') { const deck = D.addDays(l.northPour || l.pourDate, 1); if (fcStart < deck) fcStart = deck; }
    return { fcStart, fcFinish: fcFinish < fcStart ? fcStart : fcFinish };
  };
  S.msFc = id => {
    const m = D.milestones.find(x => x.id === id); if (!m) return null;
    const l = S.l12();
    if (m.chain === 'l12') return l.pourDate;
    if (m.chain === 'frame') return D.addDays(m.bl, l.slipDays);
    if (m.chain === 'facadeEnd' || m.chain === 'tail') return D.addDays(m.bl, l.slipDays + D.project.priorSlipDays);
    return m.fc;
  };

  /* ---------- derived: risks and outcomes ---------- */
  /* riskScore(id) → {score, L, I, base, residual, level:'High'|'Medium'|'Low', tone, active, total}. Each active mitigation moves L and I part-way to the residual */
  S.riskScore = rid => {
    const r = D.risk(rid); if (!r) return null;
    const total = r.mitigatedBy.length, active = r.mitigatedBy.filter(id => S.isActive(id)).length, f = total ? active / total : 0;
    const L = Math.round((r.L - (r.L - r.residual.L) * f) * 10) / 10, I = Math.round((r.I - (r.I - r.residual.I) * f) * 10) / 10;
    const score = Math.round(L * I);
    const level = score >= 15 ? 'High' : score >= 8 ? 'Medium' : 'Low';
    return { score, L, I, base: r.score, residual: r.residual.L * r.residual.I, level, tone: level === 'High' ? 'crit' : level === 'Medium' ? 'warn' : 'good', active, total };
  };
  /* outcome(id) → {value, base, target, unit, status:'Pending'|'Improving'|'Target met'|'Verified', pct (0–100 toward target)} */
  S.outcome = oid => {
    const o = D.outcomes.find(x => x.id === oid); if (!o) return null;
    let value = o.base;
    if (o.live === 'l12') value = S.l12().slipDays;
    o.steps.forEach(s => {
      const i = S.int(s.int); const reached = FLOW.indexOf(i.status) >= FLOW.indexOf(s.at);
      if (!reached) return;
      if (s.set != null) value = o.lowerIsBetter ? Math.min(value, s.set) : Math.max(value, s.set);
      if (s.add != null) value = value + s.add;
    });
    if (o.cap != null) value = Math.min(value, o.cap);
    value = Math.round(value * 10) / 10;
    const span = o.target - o.base, pct = span ? VQ.clamp(Math.round((value - o.base) / span * 100), 0, 100) : 100;
    const met = o.lowerIsBetter ? value <= o.target : value >= o.target;
    const ints = o.ints.map(id => S.int(id));
    const status = met && ints.length && ints.every(i => i.status === 'Verified') ? 'Verified' : met ? 'Target met' : pct > 0 ? 'Improving' : 'Pending';
    return { id: o.id, value, base: o.base, target: o.target, unit: o.unit, status, pct, met };
  };

  /* ---------- Project Command Center numbers ---------- */
  S.kpis = () => {
    const c = S.counts(), f = S.forecast(), all = S.ints(), ev = S.activeEvents();
    const byStatus = Object.fromEntries(STATUSES.map(s => [s, all.filter(i => i.status === s).length]));
    const risks = D.risks.map(r => ({ id: r.id, ...S.riskScore(r.id) }));
    const cranes = D.equipment.filter(e => e.kind === 'Tower crane');
    const tc02 = S.int('INT-13');
    return {
      now: D.now,
      progress: { actual: D.project.actual, planned: D.project.planned, gap: Math.round((D.project.actual - D.project.planned) * 10) / 10,
        byBuilding: Object.fromEntries(D.buildings.map(b => [b.bid, { actual: b.actual, planned: b.planned }])) },
      evm: { ...D.evmNow }, spi: D.evmNow.spi, cpi: D.evmNow.cpi,
      forecast: f, l12: f.l12,
      events: c, bell: c.critical + c.high,
      safety: { open: ev.filter(e => e.domain === 'Safety').length, critical: c.critical,
        obs7d: D.observations.filter(o => o.domain === 'Safety' && o.at >= D.addDays(D.now.date, -7)).length },
      quality: { openNcrs: D.ncrs.filter(n => n.status === 'Open').length, holdPointsPending: D.inspections.filter(i => i.holdPoint && i.result === 'Pending').length,
        open: ev.filter(e => e.domain === 'Quality').length },
      workforce: { onSite: D.workforce.actual, planned: D.workforce.planned, pct: Math.round(D.workforce.actual / D.workforce.planned * 100),
        towerB: { ...D.bld('B').workforce }, rebarCrew: { actual: S.outcome('OUT-07').value, planned: D.crews.find(x => x.id === 'CREW-B12-RF').planned } },
      equipment: { cranes: cranes.length, cranesUp: cranes.filter(e => e.status === 'Working').length + (DONE.includes(tc02.status) ? 1 : 0),
        down: DONE.includes(tc02.status) ? [] : ['TC-02'], liftsB: { plan: D.equipment.find(e => e.id === 'TC-02').liftsPlan, now: S.outcome('OUT-01').value } },
      materials: { critical: D.materials.filter(m => m.status === 'Critical').length, latePOs: D.pos.filter(p => p.status === 'Late').length,
        po214: { outstanding: D.pos.find(p => p.id === 'PO-214').outstanding, eta: D.pos.find(p => p.id === 'PO-214').eta, available: S.outcome('OUT-05').value } },
      cameras: { online: D.camStats.online, total: D.camStats.total },
      interventions: { total: all.length, open: all.filter(i => !['Verified', 'Rejected'].includes(i.status)).length, byStatus,
        overdue: all.filter(i => S.overdue(i.id)).length, awaitingApproval: all.filter(i => i.needsApprovalBy && !i.approvedBy && ['In progress', 'Completed'].includes(i.status)).length,
        verified: byStatus.Verified },
      risks: { total: risks.length, high: risks.filter(r => r.level === 'High').length, medium: risks.filter(r => r.level === 'Medium').length,
        top: risks.sort((a, b) => b.score - a.score).slice(0, 5) },
      milestones: D.milestones.filter(m => m.status !== 'Achieved').map(m => ({ id: m.id, name: m.name, bl: m.bl, fc: S.msFc(m.id), late: D.days(m.bl, S.msFc(m.id)) })),
      rfis: { open: D.rfis.filter(r => r.status === 'Open').length },
    };
  };

  /* ---------- selection and as-of ---------- */
  S.sel = () => ({ ...st.sel });
  /* select(patch, silent) → merges {bid, level, zone, wf, site, focus}. Changing the building resets level (to its working level), zone and workfront and moves site to its footprint zone;
     changing the level resets zone and workfront, unless the patch sets them. */
  S.select = (patch, silent) => {
    const p = { ...patch }, s = st.sel;
    if (p.level != null) p.level = +p.level;
    if (p.bid && p.bid !== s.bid) { if (p.level == null) p.level = DEFAULT_LEVEL[p.bid]; if (!('site' in p) && D.bld(p.bid)) p.site = D.bld(p.bid).zone; if (!('zone' in p)) p.zone = null; if (!('wf' in p)) p.wf = null; }
    if (p.level != null && p.level !== s.level) { if (!('zone' in p)) p.zone = null; if (!('wf' in p)) p.wf = null; }
    st.sel = { ...s, ...p };
    save();
    if (!silent) VQ.render(true);
  };
  /* selectEntity(id) → selection follows the entity's location and focuses it in the graph */
  S.selectEntity = (id, silent) => S.select({ ...D.selOf(id), focus: (D.get(id) || {}).id || id }, silent);
  S.asOf = () => st.asOf;
  S.setAsOf = i => { st.asOf = VQ.clamp(+i, 0, D.weeks.length - 1); save(); VQ.render(true); };
  S.reset = () => { st = seed(); save(); S.updateBell(); VQ.render(true); VQ.toast('Demo state reset to 11 Dec 09:20'); };

  /* ---------- VQ.do handlers (data-do="name|arg|arg") ---------- */
  const fail = r => { if (r && !r.ok) VQ.toast(r.reason); return r; };
  Object.assign(VQ.do, {
    ent: id => VQ.cxp.open(id),
    int: id => VQ.cxp.open(id),
    /* assign|INT → reads the owner/due fields of the open intervention panel if present, else opens the panel */
    assign: (id, el) => {
      const o = document.getElementById('cxp-owner-' + id), d = document.getElementById('cxp-due-' + id);
      if (!o) { VQ.cxp.open(id); return; }
      const r = fail(S.assign(id, o.value, d && d.value));
      if (r.ok) VQ.toast(`${id} assigned to ${shortOf(o.value)}`);
    },
    status: (id, status) => { const r = fail(S.setStatus(id, status)); if (r.ok) VQ.toast(`${id} · ${status}`); else if (VQ.side.last !== id) VQ.cxp.open(id); },
    approve: id => { const i = S.int(id); const r = fail(S.approve(id, i && i.needsApprovalBy)); if (r.ok) VQ.toast(`Approval by ${shortOf(i.needsApprovalBy)} recorded`); },
    /* evidence|INT|file attaches; evidence|INT opens the panel at the photo picker */
    evidence: (id, file) => {
      if (typeof file !== 'string') { VQ.cxp.open(id, { at: 'evidence' }); return; }
      const r = fail(S.evidence(id, file)); if (r.ok) VQ.toast('Closure photo attached');
    },
    /* sel|bid=B,level=12 */
    sel: arg => { const p = {}; String(arg).split(',').forEach(kv => { const [k, v] = kv.split('='); p[k] = v === '' || v === 'null' ? null : v; }); S.select(p); },
    asof: i => S.setAsOf(i),
    reset: () => S.reset(),
    option: id => { S.applyOption(id); VQ.toast(`Recovery option ${id}: interventions moved to In progress`); },
    /* navigation helpers used by the panel */
    graph: id => { S.selectEntity(id, true); VQ.side.close(); VQ.go('c-graph/explore'); },
    site: id => { S.selectEntity(id, true); VQ.side.close(); VQ.go(D.selOf(id).level != null || D.selOf(id).wf ? 'c-site/floor' : 'c-site/site'); },
    event: (id, tab) => { VQ.side.close(); VQ.go(`c-event/${id}/${typeof tab === 'string' ? tab : 'overview'}`); },
  });

  /* ---------- navigation keys: 'ent:ID' opens the panel, 'ent:ID@route' goes there and opens it, 'sel:k=v,k=v@route' selects then goes ---------- */
  const go0 = VQ.go;
  VQ.go = key => {
    if (key && /^(ent|sel):/.test(key)) {
      const [head, route] = key.split('@');
      if (head.startsWith('sel:')) { const p = {}; head.slice(4).split(',').forEach(kv => { const [k, v] = kv.split('='); p[k] = v; }); S.select(p, true); }
      if (route) go0(route); else if (head.startsWith('sel:')) VQ.render(true);
      if (head.startsWith('ent:')) VQ.cxp.open(head.slice(4));
      return;
    }
    go0(key);
  };

  /* ---------- search (header search box) ---------- */
  VQ.searchExtra.construction = [() => {
    const out = [], add = (icon, label, more, kind, go) => out.push({ icon, label, more, kind, go });
    D.events.forEach(e => add(D.domainIcon[e.domain] || 'alert', `${e.id} · ${e.title}`, `${e.where} · ${S.eventStatus(e.id)}`, 'Event', `c-event/${e.id}/overview`));
    D.buildings.forEach(b => add('building', b.name, `${b.levelsLabel} · ${b.actual}% complete`, 'Building', `sel:bid=${b.bid}@c-site/building`));
    ['B', 'A', 'C', 'P'].flatMap(bid => D._levels[bid]).forEach(l => add('slab', l.name, l.status, 'Level', `sel:bid=${l.bid},level=${l.n}@c-site/floor`));
    D.workfronts.forEach(w => add('hardhat', w.name, w.status, 'Workfront', `ent:${w.id}@c-site/${w.level != null ? 'floor' : 'site'}`));
    D.zones.forEach(z => add('mappin', z.name, z.note, 'Site zone', `ent:${z.id}@c-site/site`));
    D.activities.forEach(a => add('gantt', `${a.id} · ${a.name}`, `${a.status} · ${a.pct}%`, 'Activity', `ent:${a.id}@c-progress/sequence`));
    D.milestones.forEach(m => add('diamond', m.name, `Baseline ${D.fmtDate(m.bl, 'y')}`, 'Milestone', `ent:${m.id}@c-progress/sequence`));
    D.equipment.forEach(e => add('crane', e.id, `${e.name} · ${e.status}`, 'Equipment', `ent:${e.id}@c-equipment/${e.id === 'TC-02' ? 'crane' : 'fleet'}`));
    D.materials.forEach(m => add('box', m.name, `${m.status} · ${m.onSite == null ? 'on call' : VQ.fmt(m.onSite) + ' ' + m.unit + ' on site'}`, 'Material', `ent:${m.id}@c-materials/inventory`));
    D.pos.forEach(p => add('rupee', p.id, `${p.desc} · ${p.status}`, 'Purchase order', `ent:${p.id}@c-materials/deliveries`));
    D.drawings.forEach(d => add('file', `${d.id} Rev ${d.rev}`, d.title, 'Drawing', `ent:${d.id}@c-engineering/drawings`));
    D.rfis.forEach(r => add('link', r.id, `${r.title} · ${r.status}`, 'RFI', `ent:${r.id}@c-engineering/rfi`));
    D.contractors.forEach(c => add('factory', c.name, c.role, 'Contractor', `ent:${c.id}@c-workforce/overview`));
    D.suppliers.filter(s => s.id !== 'SUP-PRMC').forEach(s => add('truck', s.name, s.role, 'Supplier', `ent:${s.id}@c-materials/deliveries`));
    D.crews.forEach(c => add('users', c.id, `${c.name} · ${c.actual} of ${c.planned}`, 'Crew', `ent:${c.id}@c-workforce/overview`));
    D.cameras.forEach(c => add('camera', c.id, `${c.name} · ${c.status}`, 'Camera', `ent:${c.id}@c-site/site`));
    D.inspections.forEach(i => add('checkc', i.id, `${i.title} · ${i.result}`, 'Inspection', `ent:${i.id}@c-quality/inspections`));
    D.ncrs.forEach(n => add('ruler', n.id, `${n.title} · ${n.status}`, 'NCR', `ent:${n.id}@c-quality/ncr`));
    D.risks.forEach(r => add('gauge', `${r.id} · ${r.title}`, `Score ${S.riskScore(r.id).score} · ${r.cat}`, 'Risk', `ent:${r.id}@c-risks/register`));
    S.ints().forEach(i => add('flag', `${i.id} · ${i.title}`, `${i.status} · ${shortOf(i.owner)}`, 'Intervention', `ent:${i.id}@c-risks/interventions`));
    D.portfolio.filter(p => p.key !== 'sbp').forEach(p => add('briefcase', p.name, `${p.city} · ${p.stage}`, 'Project', `c-project/${p.key}/overview`));
    return out;
  }];

  /* first paint of the bell count (the shell renders before this file's data is used) */
  if (document.readyState !== 'loading') setTimeout(S.updateBell, 0); else document.addEventListener('DOMContentLoaded', () => setTimeout(S.updateBell, 0));
  return S;
})();

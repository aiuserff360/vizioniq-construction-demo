/* =========================================================
   VizionIQ for Construction · Construction Progress Intelligence (c-progress)
   overview  project S-curve, buildings planned vs actual, work-package progress, probable causes of delay
   towers    all buildings' levels as a heatmap (VQ.Bim.stack) + the selected tower's level table (planned by / actual on)
   sequence  Tower B programme with critical-path links, the look-ahead with constraint tags, the critical-path dependency graph
   evidence  drone and camera evidence of completed vs pending work, observed vs scheduled, as-of week replay
   Progress numbers come from VQ.cx (levels, packages, progressSeries, evm); the live Tower B dates from VQ.cxs.
   ========================================================= */
(() => {
  const D = VQ.cx, S = VQ.cxs, U = VQ.cxu, UI = VQ.UI, I = VQ.I, esc = VQ.esc;
  const fd = (iso, s) => D.fmtDate(iso, s);
  const r1 = v => Math.round(v * 10) / 10;
  const sp = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${r1(Math.abs(v))}`;
  const sd = n => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)} d`;
  const act = id => D.activities.find(a => a.id === id);

  if (!document.getElementById('css-pg')) {
    const s = document.createElement('style'); s.id = 'css-pg';
    s.textContent = `
/* buildings planned vs actual */
.pg-b { display: grid; grid-template-columns: minmax(0, 1fr) 64px; gap: 4px 12px; padding: 9px 0; border-bottom: 1px solid var(--line-2); cursor: pointer; }
.pg-b:last-of-type { border-bottom: 0; } .pg-b:hover .nm { color: var(--blue); }
.pg-b .nm { font-weight: 700; color: var(--ink); font-size: 13px; } .pg-b .st { font-size: 11.5px; color: var(--text-2); grid-column: 1 / -1; margin-top: -2px; }
.pg-b .gap { text-align: right; font-weight: 800; font-size: 13px; } .pg-b .gap.bad { color: var(--crit-ink); } .pg-b .gap.ok { color: var(--good-ink); }
.pg-trk { grid-column: 1 / -1; position: relative; height: 12px; border-radius: 6px; background: var(--line-2); }
.pg-trk i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 6px; background: var(--s1); }
.pg-trk b { position: absolute; top: -4px; bottom: -4px; width: 3px; border-radius: 2px; background: var(--ink); }
.pg-trk span { position: absolute; top: -1px; font-size: 10.5px; font-weight: 700; color: #fff; padding-left: 6px; }
.pg-key { display: flex; gap: 14px; font-size: 11.5px; color: var(--text-2); margin-bottom: 4px; } .pg-key i { display: inline-block; width: 14px; height: 8px; border-radius: 3px; background: var(--s1); margin-right: 5px; }
.pg-key i.m { width: 3px; height: 12px; background: var(--ink); vertical-align: -2px; }
/* package matrix */
.pg-wp { display: grid; grid-template-columns: 190px repeat(4, minmax(0, 1fr)); gap: 6px; }
.pg-wp .h { font-size: 11px; font-weight: 700; color: var(--text-2); text-transform: uppercase; letter-spacing: .4px; padding: 0 4px; }
.pg-wp .b { display: flex; flex-direction: column; justify-content: center; font-weight: 700; color: var(--ink); font-size: 13px; }
.pg-wp .b small { font-weight: 500; color: var(--text-2); font-size: 11.5px; }
.pg-wp .c { border-radius: 8px; padding: 8px 10px; cursor: pointer; border: 1px solid var(--line); background: var(--card); min-width: 0; }
.pg-wp .c:hover { border-color: var(--blue); }
.pg-wp .c .v { display: flex; align-items: baseline; gap: 6px; } .pg-wp .c .v b { font-size: 16px; color: var(--ink); } .pg-wp .c .v span { font-size: 11.5px; color: var(--text-2); }
.pg-wp .c .d { font-size: 11.5px; font-weight: 700; margin-left: auto; } .pg-wp .c .d.bad { color: var(--crit-ink); } .pg-wp .c .d.warn { color: var(--warn-ink); } .pg-wp .c .d.ok { color: var(--good-ink); }
.pg-wp .c .meter { margin-top: 6px; } .pg-wp .c .nmk { font-size: 11px; color: var(--text-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pg-wp .c.bad { background: #fff7f6; border-color: #f3c9c6; } .pg-wp .c.none { background: var(--bg); cursor: default; color: var(--muted); font-size: 12px; display: grid; place-items: center; }
/* causes */
.pg-cause { display: grid; grid-template-columns: 48px minmax(0, 1fr); gap: 10px; padding: 9px 0; border-bottom: 1px solid var(--line-2); }
.pg-cause:last-child { border-bottom: 0; }
.pg-cause .w { font-size: 17px; font-weight: 800; color: var(--crit-ink); text-align: right; line-height: 1.1; }
.pg-cause b { color: var(--ink); font-size: 13px; } .pg-cause p { margin: 2px 0 5px; font-size: 12px; color: var(--text); line-height: 1.4; }
.pg-cause .meter { margin: 4px 0 6px; }
/* tower selector and level table */
.pg-tsel { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 10px; }
.pg-tsel button { border: 1px solid var(--line); background: var(--card); border-radius: 8px; padding: 6px 10px; font: inherit; font-size: 12.5px; font-weight: 600; color: var(--ink); cursor: pointer; }
.pg-tsel button.on { background: var(--blue); border-color: var(--blue); color: #fff; } .pg-tsel button small { font-weight: 500; opacity: .8; margin-left: 4px; }
.pg-lv { max-height: 540px; overflow-y: auto; }
.pg-lv table { width: 100%; border-collapse: collapse; font-size: 12px; }
.pg-lv th { position: sticky; top: 0; background: var(--bg); text-align: left; font-size: 11px; color: var(--text-2); font-weight: 700; padding: 6px; z-index: 1; }
.pg-lv th.r, .pg-lv td.r { text-align: right; }
.pg-lv td { padding: 5px 6px; border-bottom: 1px solid var(--line-2); white-space: nowrap; }
.pg-lv tr.click { cursor: pointer; } .pg-lv tr.click:hover td { background: var(--blue-50, #f2f7fe); }
.pg-lv tr.pg-on td { background: var(--blue-100) !important; font-weight: 700; }
.pg-lv .late { color: var(--crit-ink); font-weight: 700; }
.pg-pc { display: inline-block; min-width: 34px; text-align: right; } .pg-pc.z { color: var(--muted); }
/* constraint log */
.pg-con { display: grid; grid-template-columns: 26px minmax(0, 1fr) auto; gap: 10px; align-items: center; padding: 8px 0; border-bottom: 1px solid var(--line-2); }
.pg-con:last-child { border-bottom: 0; }
.pg-cons { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 28px; } .pg-cons .pg-con:nth-last-child(2) { border-bottom: 0; }
.pg-con .tg { width: 26px; height: 26px; border-radius: 7px; display: grid; place-items: center; background: var(--c); color: #fff; } .pg-con .tg .ic { width: 15px; height: 15px; }
.pg-con b { font-size: 12.5px; color: var(--ink); } .pg-con span.s { display: block; font-size: 11.5px; color: var(--text-2); }
.pg-con .r { display: flex; flex-direction: column; align-items: flex-end; gap: 3px; }
/* as-of week picker */
.pg-weeks { display: flex; gap: 4px; flex-wrap: wrap; align-items: center; }
.pg-weeks button { border: 1px solid var(--line); background: var(--card); border-radius: 7px; padding: 5px 8px; font: inherit; font-size: 12px; color: var(--text); cursor: pointer; min-width: 54px; }
.pg-weeks button.on { background: var(--navy-700, #0d3170); border-color: var(--navy-700, #0d3170); color: #fff; font-weight: 700; }
.pg-weeks button.now { font-weight: 700; } .pg-weeks .nav { min-width: 0; padding: 5px 7px; display: inline-grid; place-items: center; }
.pg-weeks .nav .ic { width: 14px; height: 14px; }
.pg-notes { margin: 10px 0 0; padding: 0; list-style: none; font-size: 12.5px; } .pg-notes li { display: flex; gap: 8px; padding: 3px 0; }
.pg-notes li .ic { width: 15px; height: 15px; color: var(--blue); flex: none; margin-top: 1px; }
.pg-frames { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.pg-frames .cam { aspect-ratio: 4 / 3; }
.pg-cap { font-size: 12px; color: var(--text); margin-top: 6px; line-height: 1.4; } .pg-cap b { color: var(--ink); }
`;
    document.head.appendChild(s);
  }

  /* =========================================================
     overview
     ========================================================= */
  function overview() {
    const R = D.evm.rows, now = D.evm.nowIdx, bac = D.project.bacCr;
    const pct = v => v == null ? null : r1(v / bac * 100);
    const curve = VQ.Viz.scurve({
      h: 380, labels: D.evm.labels, asOf: now, asOfLabel: 'Today · 11 Dec',
      planned: R.map(r => pct(r.pv)), actual: R.map(r => pct(r.ev)),
      forecast: R.map((r, i) => i === now ? pct(r.ev) : i > now ? pct(r.evF) : null),
      names: { planned: 'Planned (baseline Rev 7)', actual: 'Actual (earned)', forecast: 'Forecast (Estimated)' },
    });
    const f = S.forecast();
    const curveNote = `<p class="muted" style="font-size:12px;margin:8px 0 0">Budget-weighted progress of the four buildings. ${D.project.actual}% complete against ${D.project.planned}% planned;
      the forecast reaches 100% in ${fd(f.completion, 'm')} against a baseline of ${fd(D.project.baseline, 'm')}.</p>`;

    /* buildings: actual bar with the planned marker */
    const bRows = D.buildings.map(b => {
      const gap = r1(b.actual - b.planned);
      return `<div class="pg-b" data-go="sel:bid=${b.bid}@c-progress/towers" data-tip="${esc(`${b.name}: ${b.actual}% actual vs ${b.planned}% planned · budget ${U.cr(b.budgetCr)}`)}">
        <div class="nm">${esc(b.name)} <span class="muted" style="font-weight:500;font-size:12px">${esc(b.levelsLabel)}</span></div>
        <div class="gap ${gap < 0 ? 'bad' : 'ok'}">${sp(gap)} pts</div>
        <div class="pg-trk"><i style="width:${b.actual}%;background:${gap < -3 ? 'var(--crit)' : gap < 0 ? 'var(--warn)' : 'var(--good)'}"></i><span>${b.actual}%</span><b style="left:calc(${b.planned}% - 1px)"></b></div>
        <div class="st">${esc(b.stage)}</div></div>`;
    }).join('');
    /* gap to plan over 12 weeks */
    const PSr = D.progressSeries;
    const gapChart = VQ.C.line({
      h: 150, labels: PSr.labels, yMin: -10, yMax: 2, yTicks: 3, unit: 'pts',
      series: D.buildings.map((b, k) => ({ name: b.name.replace(' & infrastructure', ''), data: PSr[b.bid].actual.map((v, i) => r1(v - PSr[b.bid].planned[i])),
        color: ['var(--s1)', 'var(--crit)', 'var(--s3)', 'var(--s4)'][k] })),
    });

    /* work-package matrix (structure / MEP / facade / finishes; the podium's infrastructure package sits in the facade column) */
    const KINDS = ['Structure', 'MEP', 'Facade', 'Finishes'];
    const cell = p => {
      if (!p) return '<div class="c none">No facade package</div>';
      const g = r1(p.pct - p.plannedPct), tone = g <= -5 ? 'bad' : g < 0 ? 'warn' : 'ok';
      return `<div class="c ${g <= -5 ? 'bad' : ''}" data-do="ent|${p.id}" data-tip="${esc(`${p.name}: ${r1(p.pct)}% vs ${r1(p.plannedPct)}% planned · budget ${U.cr(p.budgetCr)}`)}">
        <div class="v"><b>${r1(p.pct)}%</b><span>of ${r1(p.plannedPct)}%</span><span class="d ${tone}">${g === 0 ? 'on plan' : sp(g) + ' pts'}</span></div>
        ${VQ.C.meter(p.pct, g <= -5 ? 'crit' : g < 0 ? 'warn' : 'good')}
        <div class="nmk">${esc(p.kind)} · ${esc(p.contractors.map(c => (D.org(c) || {}).short || c).join(', '))}</div></div>`;
    };
    const wp = `<div class="pg-wp"><div></div>${KINDS.map(k => `<div class="h">${k}</div>`).join('')}
      ${D.buildings.map(b => {
        const pk = D.packages.filter(p => p.bid === b.bid);
        const by = k => pk.find(p => p.kind === k || (k === 'MEP' && p.kind.startsWith('MEP')) || (k === 'Facade' && p.kind === 'Infrastructure'));
        return `<div class="b">${esc(b.name)}<small>${b.actual}% vs ${b.planned}% · ${U.cr(b.budgetCr)}</small></div>${KINDS.map(k => cell(by(k))).join('')}`;
      }).join('')}</div>`;

    /* probable causes of the Tower B delay, each tied to its event */
    const ev1 = D.event('EV-01');
    const causes = ev1.causes.map(c => {
      const evIds = c.ids.filter(id => /^EV-/.test(id));
      const links = evIds.map(id => `<a data-do="event|${id}">${id}</a> ${U.statusPill(S.eventStatus(id))}`).join(' ');
      const other = c.ids.filter(id => !/^EV-/.test(id) && D.get(id)).slice(0, 2);
      return `<div class="pg-cause"><div class="w">${c.weight}%</div><div><b>${esc(c.title)}</b>${VQ.C.meter(c.weight * 2, c.weight >= 30 ? 'crit' : 'warn')}
        <p>${esc(c.text)}</p><div class="row wrap" style="gap:6px">${links}${U.chips(other)}</div></div></div>`;
    }).join('');
    const otherEv = ['EV-10', 'EV-09', 'EV-14'].map(id => U.eventRow(id)).join('');

    return `<div class="grid g-2-1">
        ${UI.card('Project S-curve · planned, actual and forecast', curve + curveNote, { icon: 'trend', right: `<a data-go="c-progress/evidence">Replay by week</a>` })}
        ${UI.card('Buildings · actual vs planned', `<div class="pg-key"><span><i></i>Actual</span><span><i class="m"></i>Planned today</span></div>${bRows}
          <div class="cm-sec" style="font-size:11px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:var(--text-2);margin:12px 0 4px">Gap to plan, last 12 weeks (pts)</div>${gapChart}`, { icon: 'building' })}
      </div>
      ${UI.card('Work-package progress · actual of planned today', wp, { icon: 'clipboard', right: '<span class="muted">Budget-weighted; click a package for its contractors and activities</span>' })}
      <div class="grid g2 mt">
        ${UI.card('Potential causes of the Tower B delay', `<p class="muted" style="font-size:12px;margin:0 0 4px">Probable causes of the L12 slip (<a data-do="event|EV-01">EV-01</a>), weighted by their share of the lost days. Probable, not a finding.</p>${causes}`, { icon: 'alert', right: `<a data-do="event|EV-01|cause">Root cause</a>` })}
        ${UI.card('Other events holding back progress', otherEv + `<div class="mt">${UI.insight('cal', 'blue', 'Tower C is ahead', `Tower C is ${sp(r1(D.bld('C').actual - D.bld('C').planned))} pts against plan; its L10 slab has about 8 days of float, which is why option B can borrow 8 fixers from it.`, 'c-commercial/recovery')}</div>`, { icon: 'flag' })}
      </div>`;
  }

  /* =========================================================
     towers
     ========================================================= */
  const LAYERS = [['structure', 'Structure'], ['mep', 'MEP'], ['facade', 'Facade'], ['finishes', 'Finishes'], ['status', 'Status']];
  const layerOf = () => LAYERS.some(l => l[0] === VQ.state.pl) ? VQ.state.pl : 'structure';
  /* level under construction per tower (structure between 0 and 100) */
  const current = () => Object.fromEntries(D.buildings.map(b => [b.bid, ((D.levels(b.bid) || []).find(l => l.structure > 0 && l.structure < 100) || {}).n]).filter(x => x[1] != null));

  function towers() {
    const sel = S.sel(), bid = sel.bid && D.bld(sel.bid) ? sel.bid : 'B', b = D.bld(bid);
    const rows = D.levels(bid);
    const lvN = rows.some(l => l.n === sel.level) ? sel.level : rows[rows.length - 1].n;
    const lv = D.level(bid, lvN);
    const layer = layerOf();
    const stack = VQ.Bim.stack({ h: 560, layer, current: current(), highlight: { bid, level: lvN },
      click: (b2, n) => `data-do="sel|bid=${b2},level=${n}" style="cursor:pointer"`, title: `All buildings · ${LAYERS.find(l => l[0] === layer)[1]}` });

    const tsel = `<div class="pg-tsel">${D.buildings.map(x => `<button class="${x.bid === bid ? 'on' : ''}" data-do="sel|bid=${x.bid}">${esc(x.name.replace(' & infrastructure', ''))}<small>${x.actual}%</small></button>`).join('')}</div>`;
    const pc = v => `<span class="pg-pc ${v ? '' : 'z'}">${v ? v + '%' : '–'}</span>`;
    const late = l => l.plannedBy && (l.actualOn ? l.actualOn > l.plannedBy : l.plannedBy < D.now.date);
    const table = `<div class="pg-lv"><table><thead><tr><th>Level</th><th>Status</th><th class="r">Str.</th><th class="r">MEP</th><th class="r">Fac.</th><th class="r">Fin.</th>
      <th>Slab planned by</th><th>Slab cast on</th></tr></thead><tbody>${rows.slice().reverse().map(l => `<tr class="click ${l.n === lvN ? 'pg-on' : ''}" data-do="sel|level=${l.n}">
        <td><b>${esc(l.label)}</b></td><td>${esc(l.status)}</td><td class="r">${pc(l.structure)}</td><td class="r">${pc(l.mep)}</td><td class="r">${pc(l.facade)}</td><td class="r">${pc(l.finishes)}</td>
        <td>${l.plannedBy ? fd(l.plannedBy, 'y') : '–'}</td>
        <td class="${late(l) ? 'late' : ''}">${l.actualOn ? fd(l.actualOn, 'y') : l.plannedBy && l.plannedBy < D.now.date ? `Not cast · ${D.days(l.plannedBy, D.now.date)} d late` : '–'}</td></tr>`).join('')}</tbody></table></div>`;

    /* selected level */
    const evs = D.eventsAt(lv.id);
    const acts = D.activities.filter(a => a.bid === bid && a.level === lvN);
    const detail = UI.kv([
      ['slab', 'Level', `<b>${esc(lv.name)}</b> · ${esc(lv.status)}`],
      ['cal', 'Slab planned by', lv.plannedBy ? fd(lv.plannedBy, 'wy') : '–'],
      ['checkc', 'Slab cast on', lv.actualOn ? fd(lv.actualOn, 'wy') : bid === 'B' && lvN === 12 ? `Forecast ${fd(S.l12().pourDate, 'w')} (live)` : 'Not yet'],
      ['layers', 'Packages', `Structure ${lv.structure}% · MEP ${lv.mep}% · facade ${lv.facade}% · finishes ${lv.finishes}%`],
    ]) + (acts.length ? `<div class="cm-sec" style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-2);margin:10px 0 2px">Activities</div>${acts.map(a => {
      const fc = S.actFc(a.id);
      return `<div class="pg-con" style="grid-template-columns:minmax(0,1fr) auto"><div><b><a data-do="ent|${a.id}">${esc(a.name)}</a></b><span class="s">${esc(a.status)} · ${a.pct}% · forecast finish ${fd(fc.fcFinish, 'y')}</span></div>
        <span class="${D.days(a.blFinish, fc.fcFinish) > 0 ? 'up-bad' : 'up-good'}">${sd(D.days(a.blFinish, fc.fcFinish))}</span></div>`;
    }).join('')}` : '')
      + (evs.length ? `<div class="cm-sec" style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-2);margin:10px 0 2px">Events on this level</div>${evs.map(e => U.eventRow(e)).join('')}` : '<p class="muted" style="font-size:12px">No open events on this level.</p>')
      + `<div class="row wrap mt">${UI.btn('Open floor plan', { sm: 1, go: `sel:bid=${bid},level=${lvN}@c-site/floor`, icon: 'map' })}${UI.btn('Building view', { sm: 1, ghost: 1, go: `sel:bid=${bid}@c-site/building`, icon: 'building' })}</div>`;

    return `<div class="grid g-1-2">
        ${UI.card('Buildings and levels', stack, { icon: 'layers', right: '<span class="muted">Click a level</span>' })}
        <div class="col">
          ${UI.card(`${esc(b.name)} · levels`, tsel + table, { icon: 'building', right: `<span class="muted">${b.actual}% vs ${b.planned}% planned</span>` })}
        </div>
      </div>
      ${UI.card(`Selected · ${esc(lv.name)}`, detail, { icon: 'slab' })}`;
  }

  /* =========================================================
     sequence
     ========================================================= */
  const isAct = id => S.isActive(id);
  const done = id => ['Completed', 'Verified'].includes(S.int(id).status);

  function sequence() {
    const l = S.l12(), f = S.forecast();
    const FROM = '2026-11-02', clampD = d => d && d < FROM ? FROM : d;
    const row = (id, group, o) => {
      const a = act(id), fc = S.actFc(id);
      return { id, name: a.name, group, blStart: clampD(a.blStart), blFinish: a.blFinish, fcStart: clampD(fc.fcStart), fcFinish: fc.fcFinish, pct: a.pct,
        critical: a.critical, status: a.status === 'Complete' ? 'done' : a.status, note: a.note, do: `ent|${id}`, ...o };
    };
    const rows = [
      row('ACT-B10-SLAB', 'Frame'), row('ACT-B11-SLAB', 'Frame'), row('ACT-B12-SLAB', 'Frame', { name: 'Tower B L12 slab (live forecast)' }),
      row('ACT-B13-COL', 'Frame', { name: 'L13 column cages and core walls' }), row('ACT-B13-SLAB', 'Frame', { name: 'L13 slab' }),
      ...[14, 15, 16, 17, 18].map(n => row(`ACT-B${n}-SLAB`, 'Frame', { name: `L${n} frame and slab` })),
      row('ACT-B-ROOF', 'Frame', { name: 'Roof slab and topping out' }),
      row('ACT-B-FCD', 'Envelope and services', { name: 'Unitised facade' }), row('ACT-B-MEPL', 'Envelope and services', { name: 'MEP rough-in L1–L9' }),
      row('ACT-B-BLK', 'Envelope and services', { name: 'Blockwork L1–L11' }), row('ACT-B-FIN', 'Envelope and services', { name: 'MEP final fix and finishes' }),
    ];
    const ids = new Set(rows.map(r => r.id));
    const links = rows.flatMap(r => act(r.id).preds.filter(p => ids.has(p)).map(p => [p, r.id]));
    const msSt = m => { const v = D.days(m.bl, S.msFc(m.id)); return v > 5 ? 'risk' : v > 0 ? 'watch' : ''; };
    const gantt = VQ.Viz.gantt({
      rows, links, today: D.now.date, range: { from: FROM, to: '2027-06-10' }, labelW: 220, selected: 'ACT-B12-SLAB', labelTitle: 'Tower B activity',
      milestones: ['MS-B12', 'MS-B-TOP', 'MS-B-WT'].map(id => { const m = D.milestones.find(x => x.id === id); return { name: m.name, date: S.msFc(id), baseline: m.bl, status: msSt(m), do: `ent|${id}` }; }),
    });

    /* look-ahead: this week plus three. Flags clear from the live intervention status */
    const mat = { k: 'material', ok: isAct('INT-04'), note: isAct('INT-04') ? 'MetroSteel 10 t on 12 Dec 07:00' : `PO-214: 18 t outstanding (EV-04)` };
    const crane = { k: 'crane', ok: done('INT-13') || isAct('INT-05'), note: isAct('INT-05') ? 'MC-50 on the north side for 3 days' : 'TC-02 down; 14 of 36 lifts via TC-01 (EV-05)' };
    const crew = { k: 'crew', ok: isAct('INT-03') || isAct('INT-16'), note: isAct('INT-03') ? '8 fixers moved from Tower C' : 'Rebar crew 22 of 30 (EV-08)' };
    const insp = { k: 'inspection', ok: done('INT-11'), note: 'Hold point ITP-STR-07 after the B2–C3 re-spacing (EV-03)' };
    const wx = { k: 'weather', ok: true, note: 'Dry forecast to 14 Dec after 38 mm on 8–9 Dec' };
    const c13 = S.actFc('ACT-B13-COL'), s13 = S.actFc('ACT-B13-SLAB'), s14 = S.actFc('ACT-B14-SLAB');
    const l12Items = l.northPour ? [
      { id: 'INT-10', name: 'Re-space top mat B2–C3', start: '2026-12-11', finish: '2026-12-12', flags: [insp], do: 'int|INT-10' },
      { id: 'ACT-B12-SLAB', name: 'Pour L12 north segment', start: l.northPour, finish: l.northPour, critical: true, flags: [mat, insp, wx], do: 'ent|ACT-B12-SLAB' },
      { id: 'ACT-B12-SLAB', name: 'Top mat south, pour south', start: D.addDays(l.northPour, 1), finish: l.pourDate, flags: [mat, crew], do: 'ent|ACT-B12-SLAB' },
    ] : [
      { id: 'INT-10', name: 'Re-space top mat B2–C3', start: '2026-12-11', finish: '2026-12-12', flags: [insp], do: 'int|INT-10' },
      { id: 'ACT-B12-SLAB', name: 'Top mat, all bays', start: '2026-12-11', finish: D.addDays(l.pourDate, -1), critical: true, flags: [mat, crane, crew], do: 'ent|ACT-B12-SLAB' },
      { id: 'ACT-B12-SLAB', name: 'Pour L12 (210 m³)', start: l.pourDate, finish: l.pourDate, critical: true, flags: [insp, wx], do: 'ent|ACT-B12-SLAB' },
    ];
    const la = VQ.Viz.lookahead({
      start: '2026-12-07', days: 28, today: D.now.date, laneTitle: 'Workfront',
      weekLabel: (w, a, b) => w === 0 ? `This week · ${VQ.Viz.date.fmt(a)} – ${VQ.Viz.date.fmt(b)}` : `Look-ahead week ${w} · ${VQ.Viz.date.fmt(a)} – ${VQ.Viz.date.fmt(b)}`,
      lanes: [
        { label: 'Tower B L12', sub: 'WF-B12-N and south bays', do: 'ent|WF-B12-N', items: l12Items },
        { label: 'Tower B L13', sub: 'Columns, core, slab', items: [
          { id: 'ACT-B13-COL', name: 'Column cages and core walls', start: c13.fcStart, finish: c13.fcFinish, critical: true, flags: [{ ...mat, note: '5 t of the PO-214 balance' }, crane], do: 'ent|ACT-B13-COL' },
          { id: 'ACT-B13-SLAB', name: 'L13 slab', start: D.addDays(c13.fcFinish, 1) > s13.fcStart ? D.addDays(c13.fcFinish, 1) : s13.fcStart, finish: s13.fcFinish, critical: true, flags: [crane], do: 'ent|ACT-B13-SLAB' }] },
        { label: 'Tower B L14', sub: 'Frame and slab', items: [{ id: 'ACT-B14-SLAB', name: 'L14 frame and slab', start: s14.fcStart, finish: s14.fcFinish, critical: true, flags: [crew], do: 'ent|ACT-B14-SLAB' }] },
        { label: 'Tower C L10', sub: 'WF-C10', do: 'ent|WF-C10', items: [{ id: 'ACT-C10-SLAB', name: 'L10 frame and slab', start: act('ACT-C10-SLAB').fcStart, finish: act('ACT-C10-SLAB').fcFinish,
          flags: [{ ...mat, ok: false, note: '2 t of the PO-214 balance; about 8 days of float' }, ...(isAct('INT-03') ? [{ k: 'crew', ok: false, note: '8 fixers lent to Tower B L12' }] : [])], do: 'ent|ACT-C10-SLAB' },
          { id: 'ACT-C8-REP', name: 'C-07 repair (L8)', start: act('ACT-C8-REP').fcStart, finish: act('ACT-C8-REP').fcFinish, flags: [{ k: 'inspection', ok: false, note: 'Engineer review of NCR-031 (EV-09)' }], do: 'ent|ACT-C8-REP' }] },
        { label: 'Tower A L16', sub: 'Ceiling services', items: [{ id: 'ACT-A16-MEP', name: 'L16 ceiling services', start: act('ACT-A16-MEP').fcStart, finish: act('ACT-A16-MEP').fcFinish,
          flags: [{ k: 'design', ok: done('INT-18'), note: 'RFI-118 sleeve clash with beam B-16-07 (EV-10)' }], do: 'ent|ACT-A16-MEP' }] },
        { label: 'Podium', sub: 'Basement ramp', items: [{ id: 'ACT-P-RAMP', name: 'Ramp utilities trench', start: act('ACT-P-RAMP').fcStart, finish: act('ACT-P-RAMP').fcFinish,
          flags: [{ k: 'access', ok: isAct('INT-14'), note: 'EX-07 swing-radius barrier and banksman (EV-06)' }], do: 'ent|ACT-P-RAMP' }] },
      ],
    });

    /* constraint log, each tied to its event */
    const con = [
      ['material', 'Rebar · PO-214 balance', `18 t outstanding; SteelCo ETA 12 Dec 18:00${isAct('INT-04') ? '; MetroSteel 10 t in progress' : ''}`, 'EV-04'],
      ['crane', 'Lifting · TC-02 down', `Motor ETA 12 Dec 10:00; ${isAct('INT-05') ? 'MC-50 adding 10 lifts a day' : 'TC-01 covering 14 of 36 lifts'}`, 'EV-05'],
      ['crew', 'Rebar crew short', `CREW-B12-RF at ${S.kpis().workforce.rebarCrew.actual} of ${S.kpis().workforce.rebarCrew.planned} fixers`, 'EV-08'],
      ['inspection', 'Hold point ITP-STR-07', 'Bay B2–C3 top mat to be re-spaced and released by the Engineer of Record’s representative', 'EV-03'],
      ['design', 'RFI-118 · sleeve clash', 'Tower A L16 ceiling close-up waits for the answer', 'EV-10'],
    ];
    const FL = VQ.Viz.FLAGS;
    const conHtml = con.map(([k, title, text, ev]) => `<div class="pg-con"><span class="tg" style="--c:${FL[k].color}">${I(FL[k].icon)}</span>
      <div><b>${title}</b><span class="s">${esc(text)}</span></div><div class="r"><a data-do="event|${ev}">${ev}</a>${U.statusPill(S.eventStatus(ev))}</div></div>`).join('')
      + `<div class="pg-con"><span class="tg" style="--c:${FL.weather.color}">${I('rain')}</span><div><b>Weather</b><span class="s">31 mm on 8 Dec and 7 mm on 9 Dec cost 1.5 shifts; dry to 14 Dec</span></div>
        <div class="r">${UI.pill('Cleared', 'good', 'check')}</div></div>`;

    /* critical-path dependency graph */
    const types = {
      Material: { label: 'Material', color: 'var(--s2)', icon: 'box' }, Equipment: { label: 'Equipment', color: 'var(--s7)', icon: 'crane' },
      Crew: { label: 'Crew', color: 'var(--s1)', icon: 'users' }, Inspection: { label: 'Inspection', color: 'var(--s3)', icon: 'shieldcheck' },
      Activity: { label: 'Activity', color: 'var(--crit)', icon: 'gantt' }, Milestone: { label: 'Milestone', color: 'var(--violet)', icon: 'diamond' },
    };
    const fcF = id => fd(S.actFc(id).fcFinish);
    const nodes = [
      { id: 'PO-214', label: 'PO-214 rebar', sub: isAct('INT-04') ? '18 t late · 10 t alternate' : '18 t outstanding', type: 'Material', do: 'ent|PO-214', layer: 0 },
      { id: 'TC-02', label: 'TC-02 crane', sub: done('INT-13') ? 'Back in service' : 'Down since 09 Dec', type: 'Equipment', do: 'ent|TC-02', layer: 0 },
      { id: 'CREW-B12-RF', label: 'Rebar crew', sub: `${S.kpis().workforce.rebarCrew.actual} of ${S.kpis().workforce.rebarCrew.planned} fixers`, type: 'Crew', do: 'ent|CREW-B12-RF', layer: 0 },
      { id: 'ITP-STR-07', label: 'ITP-STR-07', sub: done('INT-11') ? 'Hold point released' : 'Re-space B2–C3', type: 'Inspection', do: 'ent|ITP-STR-07', layer: 1 },
      { id: 'ACT-B12-SLAB', label: 'L12 pour', sub: l.northPour ? `${fd(l.northPour)} / ${fd(l.pourDate)}` : `Forecast ${fd(l.pourDate)}`, type: 'Activity', do: 'ent|ACT-B12-SLAB', layer: 2 },
      { id: 'ACT-B13-COL', label: 'L13 columns', sub: `Finish ${fcF('ACT-B13-COL')}`, type: 'Activity', do: 'ent|ACT-B13-COL', layer: 3 },
      { id: 'ACT-B18-SLAB', label: 'L13–L18 slabs', sub: `To ${fcF('ACT-B18-SLAB')}`, type: 'Activity', do: 'ent|ACT-B13-SLAB', layer: 4 },
      { id: 'MS-B-TOP', label: 'Topped out', sub: fd(S.msFc('MS-B-TOP'), 'y'), type: 'Milestone', do: 'ent|MS-B-TOP', layer: 5 },
      { id: 'MS-HANDOVER', label: 'Handover', sub: fd(f.completion, 'y'), type: 'Milestone', do: 'ent|MS-HANDOVER', layer: 6,
        tip: `Facade, finishes and commissioning; weathertight ${fd(S.msFc('MS-B-WT'), 'y')}; carries the earlier ${D.project.priorSlipDays}-day slip` },
    ];
    const edges = [
      { from: 'PO-214', to: 'ITP-STR-07', label: '11 t top mat' }, { from: 'CREW-B12-RF', to: 'ITP-STR-07', label: 'fixing' },
      { from: 'ITP-STR-07', to: 'ACT-B12-SLAB', label: 'release' }, { from: 'TC-02', to: 'ACT-B12-SLAB', label: '36 lifts/day' },
      { from: 'PO-214', to: 'ACT-B13-COL', label: '5 t' }, { from: 'ACT-B12-SLAB', to: 'ACT-B13-COL', label: 'deck' },
      { from: 'ACT-B13-COL', to: 'ACT-B18-SLAB' }, { from: 'ACT-B18-SLAB', to: 'MS-B-TOP' }, { from: 'MS-B-TOP', to: 'MS-HANDOVER', label: 'facade, fit-out' },
    ];
    /* the chain from the L12 pour onwards is the critical path; inputs keep their neutral arrows */
    edges.forEach(e => { if (['ACT-B12-SLAB', 'ACT-B13-COL', 'ACT-B18-SLAB', 'MS-B-TOP'].includes(e.from) || e.to === 'ACT-B12-SLAB') e.tone = 'crit'; });
    const dag = VQ.Viz.dag({ nodes, edges, types, nodeW: 160 });

    return `${UI.card('Tower B programme · critical path, live forecast', gantt, { icon: 'gantt', right: `<span class="muted">L12 pour ${l.northPour ? `north ${fd(l.northPour, 'w')}, ` : ''}${fd(l.pourDate, 'w')} · topping out ${fd(f.toppingOut, 'y')}</span>` })}
      <div class="mt">${UI.card('Look-ahead · this week and the next three', la, { icon: 'cal', right: '<span class="muted">From the Thu 10 Dec coordination meeting</span>' })}</div>
      <div class="mt">${UI.card('Constraints to clear', `<div class="pg-cons">${conHtml}</div>`, { icon: 'flag', right: `<a data-go="c-commercial/recovery">Recovery options</a>` })}</div>
      <div class="mt"></div>
      ${UI.card('Critical-path dependencies · what L12 waits for and what waits for L12', dag, { icon: 'net', right: `<a data-go="c-graph/explore">Knowledge graph</a>` })}`;
  }

  /* =========================================================
     evidence
     ========================================================= */
  const FRAMES = [
    { file: 'cx-concrete-pour.jpg', box: ['pour', 'Slab pour', ''], cam: 'CAM-TC03J', t: '07 Dec 14:20', state: 'Completed', act: 'ACT-C9-SLAB',
      text: 'Tower C L9 slab poured 07 Dec, a day ahead of the baseline.' },
    { file: 'cx-rebar-slab.jpg', box: ['bay', 'North bays · top mat partly fixed', 'warn'], cam: 'CAM-B12N', t: '11 Dec 08:30', state: 'Pending', act: 'ACT-B12-SLAB',
      text: 'Tower B L12: bottom mat done, top mat about a third fixed; waits for PO-214 steel.' },
    { file: 'cx-facade.jpg', box: ['panel', 'Panels going in', 'info'], cam: 'DR-1', t: '07 Dec 10:30', state: 'In progress', act: 'ACT-A-FCD',
      text: 'Tower A facade closed to L14; L15–L18 part-installed, L19–L21 still open.' },
    { file: 'cx-mep.jpg', box: ['services', '', 'warn'], cam: 'CAM-A16', t: '11 Dec 07:50', state: 'On hold', act: 'ACT-A16-MEP',
      text: 'Tower A L16 ceiling services stopped at the sleeve clash (RFI-118).' },
  ];

  function evidence() {
    const i = S.asOf(), nowI = D.now.weekIdx, P = D.progressAt(i), H = D.history[i];
    const weekBtns = `<div class="pg-weeks"><button class="nav" data-do="asof|${Math.max(0, i - 1)}" ${i === 0 ? 'disabled' : ''} aria-label="Previous week">${I('chevl')}</button>
      ${D.weeks.map((w, k) => `<button class="${k === i ? 'on' : ''} ${k === nowI ? 'now' : ''}" data-do="asof|${k}">${k === nowI ? 'This week' : fd(w)}</button>`).join('')}
      <button class="nav" data-do="asof|${Math.min(nowI, i + 1)}" ${i === nowI ? 'disabled' : ''} aria-label="Next week">${I('chev')}</button></div>`;

    const drone = UI.cam({ img: H.photo, label: 'DR-1 · reality-capture survey', live: false, time: fd(H.date, 'w'), foot: H.label, topRight: `Project ${H.progress.project}%`,
      alt: 'Drone survey of the site' });
    const notes = `<ul class="pg-notes">${H.notes.map(n => `<li>${I('checkc')}<span>${esc(n)}</span></li>`).join('')}</ul>`;

    /* frames as of the selected week */
    const values = {}, cur = {};
    D.buildings.forEach(b => {
      values[b.bid] = Object.fromEntries(D.levels(b.bid, i).map(l => [l.n, l.structure]));
      const t = P.buildings[b.bid].topSlab;
      if (b.bid !== 'A' && b.bid !== 'P' && t != null && t < b.hi) cur[b.bid] = t + 1;
    });
    const stack = VQ.Bim.stack({ h: 400, layer: 'structure', values, current: cur, title: 'Frames · slabs cast', sub: `As of ${P.label}` });

    /* replayed S-curve */
    const PS = D.progressSeries;
    const curve = VQ.Viz.scurve({ h: 220, labels: PS.labels, planned: PS.project.planned, actual: PS.project.actual.map((v, k) => k <= i ? v : null),
      asOf: i, asOfLabel: P.label, yMin: 50, yMax: 70, names: { planned: 'Scheduled', actual: 'Observed (drone survey)' } });

    /* observed vs scheduled by building for the selected week */
    const bTable = UI.table([
      { k: 'name', label: 'Building' },
      { k: 'pl', label: 'Scheduled', r: 1, fmt: v => `${v}%` },
      { k: 'ac', label: 'Observed', r: 1, fmt: v => `<b>${v}%</b>` },
      { k: 'gap', label: 'Gap', r: 1, fmt: v => `<span class="${v < 0 ? 'up-bad' : 'up-good'}">${sp(v)} pts</span>` },
      { k: 'top', label: 'Top slab cast', r: 1 },
    ], D.buildings.map(b => { const x = P.buildings[b.bid]; return { name: b.name, pl: x.planned, ac: x.actual, gap: r1(x.actual - x.planned),
      top: x.topSlab == null ? '–' : D.levelLabel(b.bid, x.topSlab), go: `sel:bid=${b.bid}@c-progress/towers` }; }));

    /* observed vs scheduled per activity, today */
    const srcOf = a => ({ 'ACT-B12-SLAB': 'CAM-B12N', 'ACT-A16-MEP': 'CAM-A16', 'ACT-C10-SLAB': 'CAM-TC03J', 'ACT-P-RAMP': 'CAM-RAMP', 'ACT-P-B1MEP': 'CAM-B1-PLANT' })[a.id] || 'DR-1';
    const sched = a => { const span = D.days(a.blStart, a.blFinish) + 1, el = D.days(a.blStart, D.now.date) + 1; return Math.round(VQ.clamp(el / span, 0, 1) * 100); };
    const live = D.activities.filter(a => ['In progress', 'Delayed', 'On hold'].includes(a.status))
      .map(a => ({ a, s: sched(a), o: a.pct, gap: a.pct - sched(a) })).sort((p, q) => p.gap - q.gap);
    const aTable = UI.table([
      { k: 'a', label: 'Activity', fmt: (v, r) => `<a data-do="ent|${r.a.id}">${esc(r.a.name)}</a>` },
      { k: 'src', label: 'Observed by', fmt: (v, r) => U.chip(srcOf(r.a), { short: 1 }) },
      { k: 's', label: 'Scheduled', r: 1, fmt: v => `${v}%` },
      { k: 'o', label: 'Observed', r: 1, fmt: v => `<b>${v}%</b>` },
      { k: 'gap', label: 'Gap', r: 1, fmt: v => `<span class="${v < -5 ? 'up-bad' : v < 0 ? '' : 'up-good'}">${sp(v)} pts</span>` },
      { k: 'st', label: 'Status', fmt: (v, r) => UI.pill(r.a.status, r.a.status === 'Delayed' ? 'high' : r.a.status === 'On hold' ? 'medium' : 'info') },
    ], live);

    const frames = `<div class="pg-frames">${FRAMES.map(fr => `<div>${U.frame(fr.file, [fr.box], { label: fr.cam, time: fr.t, live: false, do: `ent|${fr.act}`,
        topRight: fr.state })}<div class="pg-cap"><b>${esc(fr.state)}.</b> ${esc(fr.text)}</div></div>`).join('')}</div>`;

    return `${UI.card('As of', weekBtns, { icon: 'clock', right: `<span class="muted">${i === nowI ? 'Showing today' : `Replaying ${esc(P.label)}`}</span>` })}
      <div class="grid g2">
        ${UI.card(`Weekly drone survey · ${esc(H.label)}`, drone + notes, { icon: 'drone', right: `<span class="muted">${esc(H.source)}</span>` })}
        ${UI.card('Frames as surveyed', stack, { icon: 'layers' })}
      </div>
      <div class="grid g2">
        ${UI.card('Observed vs scheduled · project', curve, { icon: 'trend' })}
        ${UI.card(`Observed vs scheduled by building · ${esc(P.label)}`, bTable, { icon: 'building' })}
      </div>
      ${UI.card('Completed and pending work · latest frames', frames, { icon: 'camera', right: '<span class="muted">Click a frame for the activity</span>' })}
      <div class="mt">${UI.card('Observed vs scheduled per activity · today', aTable + `<p class="muted" style="font-size:12px;margin:8px 0 0">Scheduled % is straight-line between the baseline start and finish; observed % is from the camera or the Monday drone survey.</p>`, { icon: 'eye' })}</div>`;
  }

  VQ.screen('c-progress', {
    ws: 'construction', title: 'Construction Progress', sub: 'Skyline Business Park · progress against the master programme, by building, level and activity',
    crumbs: [['Skyline Business Park', 'c-home'], ['Construction Progress']],
    tabs: [['overview', 'Overview'], ['towers', 'Buildings & floors'], ['sequence', 'Sequence & critical path'], ['evidence', 'Visual progress']],
    views: {
      overview: { render: overview },
      towers: { render: towers, filters: () => UI.seg('pl', LAYERS, layerOf()) },
      sequence: { render: sequence },
      evidence: { render: evidence },
    },
  });
})();

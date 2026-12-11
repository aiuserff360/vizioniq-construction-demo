/* =========================================================
   VizionIQ for Construction · Reports (route c-reports)
   main      — report templates (audience, cadence); "Generate" builds a real preview in the #ov
               overlay from live VQ.cx / VQ.cxs data, with a print stylesheet scoped to the
               preview; recent reports; today's draft summary.
   analytics — trends as charts: detections per week by domain, safety leading and lagging
               indicators, productivity, CPI/SPI, close-out times, detection review.
   ========================================================= */
(() => {
  const D = VQ.cx, U = VQ.cxu, UI = VQ.UI, C = VQ.C, I = VQ.I, esc = VQ.esc;
  const S = () => VQ.cxs;
  const sum = a => a.reduce((x, y) => x + y, 0);
  const r1 = v => Math.round(v * 10) / 10;
  const median = a => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

  /* ---------- screen CSS (prefix rp-) ---------- */
  if (!document.getElementById('css-rp')) {
    const s = document.createElement('style'); s.id = 'css-rp';
    s.textContent = `
.rp-tpl { display: flex; flex-direction: column; gap: 10px; }
.rp-tpl .hd { display: flex; gap: 11px; align-items: flex-start; }
.rp-tpl h3 { font-size: 14.5px; margin: 0; }
.rp-tpl .desc { font-size: 12.5px; color: var(--text-2); margin-top: 3px; line-height: 1.45; }
.rp-tpl .meta { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 4px 10px; font-size: 12px; color: var(--text-2); flex: 1; align-content: start; }
.rp-tpl .meta b { color: var(--ink); font-weight: 600; }
.rp-tpl .meta .ic { width: 13px; height: 13px; color: var(--muted); }
.rp-tpl .meta span { display: inline-flex; align-items: center; gap: 5px; }
.rp-bul { display: flex; gap: 10px; align-items: flex-start; padding: 8px 0; border-bottom: 1px solid var(--line-2); font-size: 13px; line-height: 1.45; color: var(--text); }
.rp-bul:last-child { border-bottom: 0; }
.rp-bul .li-ic { width: 26px; height: 26px; flex: none; }
.rp-bul b { color: var(--ink); }
.rp-lag { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--line-2); }
.rp-lag div { font-size: 11.5px; color: var(--text-2); } .rp-lag b { display: block; font-size: 18px; color: var(--ink); font-weight: 800; }
.rp-sub { font-size: 12px; color: var(--text-2); margin: -2px 0 10px; }
/* report preview document */
#ov-box:has(.rp-doc) { width: min(940px, 100%); padding: 0; overflow: hidden; }
.rp-bar { display: flex; align-items: center; gap: 8px; padding: 12px 18px; background: var(--line-2); border-bottom: 1px solid var(--line); }
.rp-bar .t { font-size: 13px; font-weight: 700; color: var(--ink); flex: 1; display: flex; align-items: center; gap: 8px; }
.rp-bar .t .ic { width: 16px; height: 16px; color: var(--blue); }
.rp-doc { padding: 26px 34px 30px; color: var(--text); font-size: 13px; line-height: 1.5; }
.rp-doc header { display: flex; justify-content: space-between; gap: 20px; border-bottom: 2px solid var(--ink); padding-bottom: 12px; margin-bottom: 16px; }
.rp-doc header .org { font-size: 11px; font-weight: 700; letter-spacing: .4px; text-transform: uppercase; color: var(--text-2); }
.rp-doc header h1 { font-size: 22px; margin: 4px 0 2px; color: var(--ink); }
.rp-doc header .per { font-size: 13px; color: var(--text-2); }
.rp-doc header .rt { text-align: right; font-size: 11.5px; color: var(--text-2); line-height: 1.6; white-space: nowrap; }
.rp-doc h2 { font-size: 14px; color: var(--ink); margin: 20px 0 8px; padding-bottom: 4px; border-bottom: 1px solid var(--line); display: flex; align-items: center; gap: 8px; }
.rp-doc h2 .ic { width: 15px; height: 15px; color: var(--blue); }
.rp-doc p { margin: 0 0 8px; }
.rp-heads { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.rp-heads div { border: 1px solid var(--line); border-radius: 8px; padding: 9px 11px; }
.rp-heads b { display: block; font-size: 20px; font-weight: 800; color: var(--ink); line-height: 1.2; }
.rp-heads b.crit { color: var(--crit-ink); } .rp-heads b.warn { color: var(--serious-ink); } .rp-heads b.good { color: var(--good-ink); }
.rp-heads span { font-size: 11.5px; color: var(--text-2); }
.rp-two { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 18px; }
.rp-doc .tbl { font-size: 12px; } .rp-doc .tbl td, .rp-doc .tbl th { padding: 6px 8px; }
.rp-doc .note { font-size: 11.5px; color: var(--text-2); margin-top: 6px; }
.rp-doc footer { margin-top: 22px; padding-top: 10px; border-top: 1px solid var(--line); font-size: 11px; color: var(--muted); display: flex; justify-content: space-between; }
@media print {
  body.rp-print > *:not(#ov) { display: none !important; }
  body.rp-print { background: #fff !important; overflow: visible !important; height: auto !important; }
  body.rp-print #ov { position: static !important; display: block !important; background: none !important; padding: 0 !important; overflow: visible !important; }
  body.rp-print #ov-box { width: auto !important; box-shadow: none !important; border-radius: 0 !important; overflow: visible !important; }
  body.rp-print .rp-bar { display: none !important; }
  body.rp-print .rp-doc { padding: 0 !important; }
  body.rp-print .rp-doc svg { max-width: 100%; height: auto; }
  body.rp-print .rp-doc h2, body.rp-print .rp-doc .tbl tr, body.rp-print .rp-heads { break-inside: avoid; }
  @page { size: A4; margin: 14mm; }
}
`;
    document.head.appendChild(s);
  }

  /* ---------- shared derived numbers ---------- */
  const W = () => ({ K: S().kpis(), f: S().forecast(), l: S().l12() });
  const LAST = D.workforceSeries.days.length - 1;
  const wfToday = bid => ({ planned: D.workforceSeries.byBuilding[bid].planned[LAST], actual: D.workforceSeries.byBuilding[bid].actual[LAST] });
  /* budget-weighted project progress for week i of progressSeries */
  const BUDGET = Object.fromEntries(D.buildings.map(b => [b.bid, b.budgetCr]));
  const projAt = (i, k) => r1(sum(D.buildings.map(b => D.progressSeries[b.bid][k][i] * BUDGET[b.bid])) / sum(Object.values(BUDGET)));
  const NW = D.progressSeries.labels.length;
  const projPlanned = D.progressSeries.labels.map((_, i) => projAt(i, 'planned'));
  const projActual = D.progressSeries.labels.map((_, i) => projAt(i, 'actual'));
  const gainOf = arr => arr.slice(1).map((v, i) => r1(v - arr[i]));
  const evmRows = D.evm.rows.filter(r => !r.fc);
  const hoursBetween = (a, b) => D.days(a, b) * 24 + (+D.fmtTime(b).slice(0, 2) + D.fmtTime(b).slice(3) / 60) - (+D.fmtTime(a).slice(0, 2) + D.fmtTime(a).slice(3) / 60);
  const weekOf = o => D.obsWeeks.findIndex(w => o.at >= w && o.at < D.addDays(w, 7));
  const WEEK_LABELS = D.obsWeeks.map(w => D.fmtDate(w));
  /* vision detections: camera-sourced observations that carry a confidence. Review outcome is the
     observation's own `review` field when the dataset has one; otherwise a detection that was closed
     or linked to an event counts as confirmed and one tagged "Compliant" as dismissed. */
  const vision = () => D.observations.filter(o => o.conf != null && (D.get(o.cam) || {}).type === 'Camera');
  const reviewOf = o => o.review || (o.status === 'Compliant' ? 'Dismissed' : 'Confirmed');
  /* signed crore: −₹15.2 cr */
  const scr = (v, dp) => (v < 0 ? '−' : '') + U.cr(Math.abs(v), dp);

  /* ---------- small document helpers ---------- */
  const heads = rows => `<div class="rp-heads">${rows.map(([v, l, t]) => `<div><b class="${t || ''}">${v}</b><span>${l}</span></div>`).join('')}</div>`;
  const h2 = (icon, t) => `<h2>${I(icon)}${t}</h2>`;
  const evTable = evs => evs.length ? UI.table([
    { k: 'id', label: 'Event', fmt: (v, e) => `<b class="ink">${v}</b> ${esc(e.title)}` },
    { k: 'where', label: 'Where' },
    { k: 'sev', label: 'Severity', fmt: v => U.sevPill(v) },
    { k: 'st', label: 'Status', fmt: v => U.statusPill(v) },
  ], evs.map(e => ({ ...e, st: S().eventStatus(e.id), go: `c-event/${e.id}/overview` }))) : '<p class="note">None in this period.</p>';
  const intTable = ints => ints.length ? UI.table([
    { k: 'id', label: 'Intervention', fmt: (v, i) => `<b class="ink">${v}</b> ${esc(i.title)}` },
    { k: 'owner', label: 'Owner', fmt: v => esc(S().who(v)) },
    { k: 'due', label: 'Due', fmt: v => `<span style="white-space:nowrap">${D.fmtDT(v)}</span>` },
    { k: 'status', label: 'Status', fmt: v => U.statusPill(v) },
  ], ints) : '<p class="note">None.</p>';

  /* ---------- report templates ---------- */
  const TPL = {
    daily: { icon: 'cal', tone: 'info', name: 'Daily site report', audience: 'Site team and contractors’ site managers', cadence: 'Every working day, 18:00',
      desc: 'Workforce on site, plant status, weather, events raised in the last 24 hours, actions due and deliveries expected.' },
    weekly: { icon: 'trend', tone: 'violet', name: 'Weekly progress report', audience: 'Project Director, PMC and client representative', cadence: 'Mondays, 10:00, after the drone survey',
      desc: 'Progress by building against plan, the week’s gain, milestone forecast and the slab cycle on the critical path.' },
    safety: { icon: 'helmet', tone: 'crit', name: 'Safety report', audience: 'HSE Manager, contractor safety officers', cadence: 'Weekly, Fridays 16:00',
      desc: 'Open safety events, detections by type and week, corrective actions and the lagging indicators.' },
    quality: { icon: 'ruler', tone: 'serious', name: 'Quality & NCR report', audience: 'QA/QC Manager, PMC structural lead', cadence: 'Weekly, Thursdays 16:00',
      desc: 'NCRs open and closed, hold points awaiting release, inspection results and the rebar deviation before the L12 pour.' },
    commercial: { icon: 'rupee', tone: 'good', name: 'Commercial / EVM report', audience: 'Commercial Manager, client cost consultant', cadence: 'Monthly, with the interim payment certificate',
      desc: 'Earned value, CPI and SPI, certified cost against estimate at completion, and delay exposure under the chosen recovery.' },
    executive: { icon: 'briefcase', tone: 'navy', name: 'Executive summary', audience: 'Skyline Realty board, Meridian leadership', cadence: 'Fortnightly, Fridays',
      desc: 'One page: progress, completion forecast, money at risk, the top risks and the decisions needed this week.' },
  };

  /* each builder returns { period, body } built from live data at the moment of generation */
  const BUILD = {
    daily() {
      const { K } = W(), since = D.addDays(D.now.iso, -1);
      const evs = D.events.filter(e => e.detectedAt >= since).sort((a, b) => D.sevOrder[a.sev] - D.sevOrder[b.sev]);
      const dueBy = D.addDays(D.now.date, 1) + 'T23:59';
      const ints = S().ints(i => !['Verified', 'Rejected', 'Completed'].includes(i.status) && i.due <= dueBy).sort((a, b) => a.due < b.due ? -1 : 1);
      const dlv = D.deliveries.filter(d => (d.planned || '').slice(0, 10) >= D.now.date && (d.planned || '').slice(0, 10) <= D.addDays(D.now.date, 1));
      const notWorking = D.equipment.filter(e => e.status !== 'Working');
      const wx = D.weather.filter(w => !w.fc).slice(-4);
      const wfRows = D.buildings.map(b => { const w = wfToday(b.bid); return { name: b.name, planned: w.planned, actual: w.actual, pct: Math.round(w.actual / w.planned * 100) }; });
      wfRows.push({ name: 'Site total', planned: sum(wfRows.map(r => r.planned)), actual: sum(wfRows.map(r => r.actual)), pct: K.workforce.pct, total: true });
      return {
        period: `${D.fmtDate(D.now.date, 'wy')} · as of ${S().now().split(' ').pop()}`,
        body: heads([[VQ.fmt(K.workforce.onSite), `on site of ${VQ.fmt(K.workforce.planned)} planned`, K.workforce.pct < 95 ? 'warn' : ''],
          [`${K.equipment.cranesUp} of ${K.equipment.cranes}`, 'tower cranes working', K.equipment.down.length ? 'warn' : 'good'],
          [evs.length, 'events raised in the last 24 h', evs.some(e => e.sev === 'critical') ? 'crit' : ''],
          [ints.length, 'actions due today or tomorrow']])
          + h2('cloud', 'Weather') + `<p>Now: ${esc(D.now.weather.cond)}, ${D.now.weather.tempC}°C, wind ${D.now.weather.windKmh} km/h ${D.now.weather.windDir}. Last four days: ${wx.map(w => `${esc(w.label)} ${w.rainMm} mm${w.lostShifts ? ` (${w.lostShifts} shift${w.lostShifts === 1 ? '' : 's'} lost)` : ''}`).join(' · ')}.</p>`
          + `<div class="rp-two"><div>${h2('users', 'Workforce today')}${UI.table([{ k: 'name', label: 'Building' }, { k: 'actual', label: 'On site', r: true, fmt: v => VQ.fmt(v) },
            { k: 'planned', label: 'Planned', r: true, fmt: v => VQ.fmt(v) }, { k: 'pct', label: 'Attendance', r: true, fmt: v => v + '%' }], wfRows)}
            <p class="note">Rebar crew CREW-B12-RF: ${K.workforce.rebarCrew.actual} of ${K.workforce.rebarCrew.planned} fixers.</p></div>
            <div>${h2('trend', 'Workers on site, last 14 days')}${C.line({ labels: D.workforceSeries.labels, series: [{ name: 'Planned', data: D.workforceSeries.planned, dash: 1, color: 'var(--axis)' }, { name: 'On site', data: D.workforceSeries.actual }], h: 170, unit: 'workers' })}</div></div>`
          + h2('crane', 'Plant not fully available') + UI.table([{ k: 'id', label: 'Plant', fmt: (v, e) => `<b class="ink">${v}</b> ${esc(e.kind)}` }, { k: 'status', label: 'Status' },
            { k: 'note', label: 'Note', fmt: (v, e) => esc(e.id === 'TC-02' ? `Slewing-drive fault since 09 Dec 14:10; part due 12 Dec 10:00 (WO-87). Tower B lifts ${K.equipment.liftsB.now} a day against ${K.equipment.liftsB.plan}.` : e.note || e.statusNote || '') }], notWorking)
          + h2('alert', 'Events raised in the last 24 hours') + evTable(evs)
          + h2('flag', 'Actions due by end of tomorrow') + intTable(ints)
          + h2('truck', 'Deliveries expected today and tomorrow') + UI.table([{ k: 'name', label: 'Delivery', fmt: (v, d) => `<b class="ink">${esc(v)}</b>${d.note ? `<div class="note">${esc(d.note)}</div>` : ''}` },
            { k: 'planned', label: 'Planned', fmt: v => `<span style="white-space:nowrap">${D.fmtDT(v)}</span>` }, { k: 'gate', label: 'Gate', fmt: v => v === 'gate2' ? 'Gate 2' : 'Gate 1' }, { k: 'status', label: 'Status' }], dlv),
      };
    },
    weekly() {
      const { K, f, l } = W(), i = NW - 1;
      const rows = D.buildings.map(b => { const p = D.progressSeries[b.bid]; return { name: b.name, actual: p.actual[i], planned: p.planned[i], gap: r1(p.actual[i] - p.planned[i]),
        gain: r1(p.actual[i] - p.actual[i - 1]), pgain: r1(p.planned[i] - p.planned[i - 1]) }; });
      const hist = D.history[D.history.length - 1];
      return {
        period: `${hist.label} (drone survey ${D.fmtDate(hist.date, 'w')})`,
        body: heads([[`${K.progress.actual}%`, `complete against ${K.progress.planned}% planned`, K.progress.gap < 0 ? 'warn' : 'good'],
          [`+${r1(projActual[i] - projActual[i - 1])} pts`, `gained this week (plan +${r1(projPlanned[i] - projPlanned[i - 1])})`],
          [K.spi.toFixed(3), 'schedule performance index (SPI)', K.spi < 1 ? 'warn' : 'good'],
          [D.fmtDate(f.completion, 'y'), `forecast completion, ${f.slipDays + f.priorSlipDays} days after baseline`, 'crit']])
          + h2('building', 'Progress by building') + UI.table([{ k: 'name', label: 'Building' }, { k: 'actual', label: 'Actual', r: true, fmt: v => v + '%' },
            { k: 'planned', label: 'Planned', r: true, fmt: v => v + '%' }, { k: 'gap', label: 'Gap', r: true, fmt: v => `<b style="color:var(--${v < 0 ? 'crit-ink' : 'good-ink'})">${v > 0 ? '+' : ''}${v}</b>` },
            { k: 'gain', label: 'This week', r: true, fmt: (v, r) => `+${v} <span class="note">(plan +${r.pgain})</span>` }], rows)
          + h2('trend', 'Project progress, last 12 weeks (budget-weighted, %)') + C.line({ labels: D.progressSeries.labels, series: [{ name: 'Planned', data: projPlanned, dash: 1, color: 'var(--axis)' }, { name: 'Actual', data: projActual }], h: 180, yMin: 50, yMax: 70, unit: '%' })
          + h2('cal', 'Critical path: Tower B L12 slab') + `<p>Baseline pour ${D.fmtDate(l.baseline, 'w')}. Forecast pour <b>${D.fmtDate(l.pourDate, 'w')}</b>, ${l.slipDays} days late${l.recovered ? ` after ${l.recovered} days recovered by actions in progress` : ' if nothing changes'}. Slab cycle planned 7 days; recent cycles 9.5 days.</p>
            <p>${hist.notes.map(esc).join(' ')}</p>`
          + h2('flag', 'Milestones') + UI.table([{ k: 'name', label: 'Milestone' }, { k: 'bl', label: 'Baseline', fmt: v => D.fmtDate(v, 'y') }, { k: 'fc', label: 'Forecast', fmt: v => D.fmtDate(v, 'y') },
            { k: 'late', label: 'Variance', r: true, fmt: v => `<b style="color:var(--${v > 0 ? 'crit-ink' : 'good-ink'})">${v > 0 ? '+' + v + ' d' : v < 0 ? v + ' d' : 'on time'}</b>` }], K.milestones),
      };
    },
    safety() {
      const { K } = W(), evs = S().activeEvents().filter(e => e.domain === 'Safety');
      const cats = Object.entries(D.obsCats).filter(([, c]) => c.domain === 'Safety');
      const ints = S().ints({ kind: 'Safety' }).filter(i => i.eventIds.length);
      const sp = D.project.safety;
      return {
        period: `Week of ${D.fmtDate(D.obsWeeks[D.obsWeeks.length - 1], 'y')} · to ${D.fmtDate(D.now.date, 'w')}`,
        body: heads([[evs.length, 'open safety events', evs.length ? 'warn' : 'good'], [K.safety.critical, 'critical', K.safety.critical ? 'crit' : 'good'],
          [K.safety.obs7d, 'safety detections, last 7 days'], [sp.ltifr, `LTIFR over ${sp.manhoursM} M man-hours`]])
          + h2('alert', 'Open safety events') + evTable(evs)
          + h2('bars', 'Safety detections by type, per week') + C.bars({ labels: WEEK_LABELS, stacked: true, h: 190,
            series: cats.map(([k, c]) => ({ name: c.label, data: D.obsByWeek(o => o.cat === k) })) })
          + `<p class="note">Detections are camera observations reviewed and closed by the safety team; the last week runs to ${D.fmtDate(D.now.date)}.</p>`
          + h2('flag', 'Corrective actions on today’s safety events') + intTable(ints)
          + h2('shield', 'Lagging indicators') + `<p>LTIFR <b>${sp.ltifr}</b> per million man-hours over ${sp.manhoursM} M man-hours worked. ${sp.nearMiss30} near misses and unsafe conditions recorded in the last 30 days.</p>`,
      };
    },
    quality() {
      const evs = S().activeEvents().filter(e => e.domain === 'Quality');
      const ncrs = D.ncrs.slice().sort((a, b) => a.raised < b.raised ? 1 : -1);
      const hps = D.inspections.filter(i => i.kind === 'Hold point' || i.kind === 'Inspection');
      const i10 = S().int('INT-10'), i11 = S().int('INT-11'), ev3 = D.event('EV-03');
      const eor = D.stakeholder('SH-EOR');
      return {
        period: `Week to ${D.fmtDate(D.now.date, 'wy')}`,
        body: heads([[D.ncrs.filter(n => n.status === 'Open').length, 'NCRs open', 'warn'], [D.project.quality.closed30, 'NCRs closed in 30 days', 'good'],
          [D.inspections.filter(i => i.holdPoint && i.result === 'Pending').length, 'hold points awaiting release'], [evs.length, 'open quality events', evs.length ? 'warn' : '']])
          + h2('ruler', 'Before the L12 pour: rebar spacing, bay B2–C3') + `<p>${esc(ev3.summary || ev3.title)}</p>
            <p>Re-spacing (INT-10): <b>${i10.status}</b>. Tape check and hold point (INT-11): <b>${i11.status}</b>. ${i11.approvedBy ? `Approval recorded for ${esc(eor.short)} at ${esc(i11.approvedBy.t)}.` : `Release needs ${esc(eor.name)}; no approval recorded yet.`}
            Re-spacing now costs ${U.money(D.get('COST-RESPACE').amountCr, 'Estimated')}; if missed, post-pour work is estimated at ${U.money(D.get('COST-STRENGTHEN').amountCr, 'Estimated')}.</p>`
          + h2('alert', 'Open quality events') + evTable(evs)
          + h2('file', 'Non-conformance reports') + UI.table([{ k: 'id', label: 'NCR', fmt: (v, n) => `<b class="ink">${v}</b> ${esc(n.title)}` }, { k: 'raised', label: 'Raised', fmt: v => D.fmtDate(v, 'y') },
            { k: 'closed', label: 'Closed', fmt: v => v ? D.fmtDate(v, 'y') : '—' }, { k: 'days', label: 'Days open', r: true },
            { k: 'status', label: 'Status', fmt: v => UI.pill(v, v === 'Open' ? 'serious' : 'good') }], ncrs.map(n => ({ ...n, days: D.days(n.raised.slice(0, 10), n.closed || D.now.date) })))
          + h2('checkc', 'Inspections and hold points') + UI.table([{ k: 'id', label: 'Inspection', fmt: (v, i) => `<b class="ink">${v}</b> ${esc(i.title)}` }, { k: 'kind', label: 'Type' },
            { k: 'result', label: 'Result', fmt: v => UI.pill(v, v === 'Pass' ? 'good' : v === 'Fail' ? 'high' : 'gray') }], hps),
      };
    },
    commercial() {
      const { K, f } = W(), e = K.evm, ev12 = evmRows.slice(-12);
      const recov = S().ints({ recovery: true });
      return {
        period: `Data to ${D.fmtDate(D.now.date, 'y')} (IPC 21 certified for Nov 2026)`,
        body: heads([[e.cpi.toFixed(3), 'cost performance index (CPI)', e.cpi < 1 ? 'warn' : 'good'], [e.spi.toFixed(3), 'schedule performance index (SPI)', e.spi < 1 ? 'warn' : 'good'],
          [U.cr(e.ac), 'actual cost, certified'], [U.cr(e.eac, 1), 'estimate at completion', 'warn']])
          + h2('rupee', 'Earned value') + UI.table([{ k: 'k', label: 'Measure' }, { k: 'v', label: 'Value', r: true }, { k: 'b', label: 'Basis', fmt: v => U.basis(v) }], [
            { k: 'Budget at completion (BAC)', v: U.cr(e.bac), b: 'Confirmed' }, { k: 'Planned value to date (PV)', v: U.cr(e.pv), b: 'Confirmed' },
            { k: 'Earned value to date (EV)', v: U.cr(e.ev), b: 'Confirmed' }, { k: 'Actual cost to date (AC, certified)', v: U.cr(e.ac), b: 'Confirmed' },
            { k: 'Cost variance (EV − AC)', v: scr(e.cv, 1), b: 'Confirmed' }, { k: 'Schedule variance (EV − PV)', v: scr(e.sv, 1), b: 'Confirmed' },
            { k: 'Estimate at completion (BAC ÷ CPI)', v: U.cr(e.eac, 1), b: 'Estimated' }, { k: 'Variance at completion', v: scr(e.vac, 1), b: 'Estimated' }])
          + h2('trend', 'PV, EV and AC, last 12 months (₹ cr, cumulative)') + C.line({ labels: ev12.map(r => r.label), h: 190, unit: '₹ cr', yMin: Math.floor(Math.min(...ev12.map(r => r.ev)) / 100) * 100,
            series: [{ name: 'Planned value (PV)', data: ev12.map(r => r.pv), dash: 1, color: 'var(--axis)' }, { name: 'Earned value (EV)', data: ev12.map(r => r.ev) }, { name: 'Actual cost (AC)', data: ev12.map(r => r.ac), color: 'var(--s3)' }] })
          + h2('clock', 'Delay exposure') + `<p>Earlier slip of ${f.priorSlipDays} days carries ${U.money(D.get('COST-PRIOR').amountCr, 'Estimated')}. The L12 slip is ${f.slipDays} days under recovery option ${f.option}, an exposure of ${U.money(f.exposureCr, 'Estimated')} at ${U.amount(D.delayCr)} per critical-path day, ${f.actionCostCr ? `with action cost ${U.money(f.actionCostCr, 'Estimated')}` : 'with no recovery action started yet'}. Forecast completion ${D.fmtDate(f.completion, 'y')} against ${D.fmtDate(f.baseline, 'y')}.</p>`
          + h2('flag', 'Recovery actions') + UI.table([{ k: 'id', label: 'Intervention', fmt: (v, i) => `<b class="ink">${v}</b> ${esc(i.title)}` }, { k: 'recoversDays', label: 'Recovers', r: true, fmt: v => v + ' d' },
            { k: 'costLakh', label: 'Cost', r: true, fmt: v => v ? U.amount(v / 100) : '—' }, { k: 'status', label: 'Status', fmt: v => U.statusPill(v) }], recov),
      };
    },
    executive() {
      const { K, f, l } = W();
      const decide = S().ints(i => i.status === 'Proposed' && (i.recoversDays > 0 || (i.eventIds || []).some(id => ['critical', 'high'].includes((D.event(id) || {}).sev))))
        .sort((a, b) => (b.recoversDays || 0) - (a.recoversDays || 0)).slice(0, 6);
      const top = S().activeEvents().slice(0, 5);
      const opt = D.recovery.find(o => o.id === 'C');
      return {
        period: `Fortnight to ${D.fmtDate(D.now.date, 'wy')}`,
        body: heads([[`${K.progress.actual}%`, `complete, ${Math.abs(K.progress.gap)} pts ${K.progress.gap < 0 ? 'behind' : 'ahead of'} plan`, K.progress.gap < 0 ? 'warn' : 'good'],
          [D.fmtDate(f.completion, 'y'), `forecast completion (baseline ${D.fmtDate(f.baseline, 'y')})`, 'crit'],
          [U.amount(f.exposureCr + D.get('COST-PRIOR').amountCr), `estimated delay exposure, all ${f.priorSlipDays + f.slipDays} days of slip`, 'warn'], [`${K.events.critical} / ${K.events.high}`, 'critical / high events open', K.events.critical ? 'crit' : '']])
          + h2('info', 'Position') + `<p>${esc(D.project.summary)} The Tower B L12 slab is forecast for ${D.fmtDate(l.pourDate, 'w')}, ${l.slipDays} days after the ${D.fmtDate(l.baseline, 'w')} baseline,
            which moves practical completion to ${D.fmtDate(f.completion, 'y')}. Cost performance is ${K.cpi.toFixed(3)} and schedule performance ${K.spi.toFixed(3)}.</p>
            <p>Recommended: option C (${esc(opt.label)}). It recovers ${opt.recoversDays} days for ${U.money(opt.actionCostCr, 'Estimated')} of action cost. Currently in effect: option ${f.option}, ${f.recovered} days recovered.</p>`
          + `<div class="rp-two"><div>${h2('trend', 'Project progress, % (budget-weighted)')}${C.line({ labels: D.progressSeries.labels, series: [{ name: 'Planned', data: projPlanned, dash: 1, color: 'var(--axis)' }, { name: 'Actual', data: projActual }], h: 170, yMin: 50, yMax: 70, unit: '%' })}</div>
            <div>${h2('gauge', 'Top risks')}${UI.table([{ k: 'title', label: 'Risk', fmt: (v, r) => `<b class="ink">${r.id}</b> ${esc(v)}` }, { k: 'sc', label: 'Score', r: true }],
              K.risks.top.map(t => ({ ...D.risk(t.id), sc: `${t.score} (${t.level})` })))}</div></div>`
          + h2('alert', 'Most severe open events') + evTable(top)
          + h2('flag', 'Decisions needed this week') + intTable(decide),
      };
    },
  };

  /* ---------- the preview overlay ---------- */
  const openReport = key => {
    const t = TPL[key]; if (!t) return;
    const r = BUILD[key]();
    const box = document.getElementById('ov-box');
    box.innerHTML = `<div class="rp-bar"><span class="t">${I('file')}Preview · ${esc(t.name)}</span>
        <button class="btn sm primary" onclick="VQ.cxReports.print()">${I('download')}Print or save as PDF</button>
        <button class="btn sm" data-act="${esc(t.name)} sent to ${esc(t.audience)} (demo)" data-done="Sent">${I('mega')}Send</button>
        <button class="btn sm ghost" onclick="VQ.closeOv()">${I('x')}Close</button></div>
      <article class="rp-doc"><header><div><div class="org">VizionIQ for Construction · ${esc(D.project.name)}, ${esc(D.project.locality)}</div><h1>${esc(t.name)}</h1><div class="per">${esc(r.period)}</div></div>
        <div class="rt">Prepared for: ${esc(t.audience)}<br>Cadence: ${esc(t.cadence)}<br>Generated ${esc(S().now())} by ${esc(S().who('SH-PD'))}</div></header>
        ${r.body}
        <footer><span>Built from live project data in VizionIQ at ${esc(S().now())}. Money marked Estimated is forecast exposure, not certified cost.</span><span>${esc(D.project.client)} · ${esc(D.orgName('CO-MER'))}</span></footer></article>`;
    document.getElementById('ov').classList.add('show');
    /* draw the preview's charts now, then detach them from the page's mount list so a later page
       re-render (which resets VQ._mounts) cannot redraw them with another chart's function */
    box.querySelectorAll('[data-m]').forEach(el => { const fn = VQ._mounts[+el.dataset.m]; if (fn) fn(el); el.removeAttribute('data-m'); });
    box.parentNode.scrollTop = 0;
  };
  VQ.cxReports = {
    open: openReport,
    print() {
      document.body.classList.add('rp-print');
      const done = () => { document.body.classList.remove('rp-print'); window.removeEventListener('afterprint', done); };
      window.addEventListener('afterprint', done);
      window.print();
      setTimeout(done, 1000);
    },
  };
  VQ.do.report = key => openReport(key);

  /* ---------- main view ---------- */
  /* issues already sent, newest first; each opens the current edition of its template */
  const RECENT = [
    ['daily', 'Daily site report', D.addDays(D.now.date, -1), `${D.fmtDate(D.addDays(D.now.date, -1))} · 18:05`, 'SH-CM-B'],
    ['safety', 'Safety report', D.addDays(D.now.date, -7), `${D.fmtDate(D.addDays(D.now.date, -7))} · 16:00`, 'SH-HSE'],
    ['daily', 'Daily site report', D.addDays(D.now.date, -2), `${D.fmtDate(D.addDays(D.now.date, -2))} · 18:02`, 'SH-CM-B'],
    ['quality', 'Quality & NCR report', D.addDays(D.now.date, -1), `${D.fmtDate(D.addDays(D.now.date, -1))} · 16:00`, 'SH-QA'],
    ['weekly', 'Weekly progress report', D.obsWeeks[D.obsWeeks.length - 1], `${D.fmtDate(D.obsWeeks[D.obsWeeks.length - 1])} · 10:20`, 'SH-PLN'],
    ['executive', 'Executive summary', D.addDays(D.now.date, -14), `${D.fmtDate(D.addDays(D.now.date, -14))} · 17:30`, 'SH-PD'],
    ['commercial', 'Commercial / EVM report', '2026-12-03', '03 Dec · 15:40', 'SH-QS'],
  ].map(([key, name, period, at, by]) => ({ key, name, period, at, by })).sort((a, b) => a.period < b.period ? 1 : -1);

  const draftBullets = () => {
    const { K, f, l } = W();
    const due = S().ints(i => !['Verified', 'Rejected', 'Completed'].includes(i.status) && i.due.slice(0, 10) === D.now.date);
    const po = K.materials.po214;
    return [
      ['alert', 'crit', `<b>${K.events.total} events open</b>: ${K.events.critical} critical, ${K.events.high} high, ${K.events.medium} medium, ${K.events.low} low. EV-02 (unprotected edge, Tower B L12 north) is ${S().eventStatus('EV-02').toLowerCase()}.`, 'c-risks/register'],
      ['cal', 'serious', `<b>L12 slab pour forecast ${D.fmtDate(l.pourDate, 'w')}</b>, ${l.slipDays} days after baseline. Completion ${D.fmtDate(f.completion, 'y')}; exposure ${U.amount(f.exposureCr)} (estimated).`, 'c-commercial/recovery'],
      ['ruler', 'warn', `<b>Bay B2–C3 re-spacing</b> (INT-10) is ${S().int('INT-10').status.toLowerCase()}; hold point ITP-STR-07 is still pending release by the Engineer of Record’s representative.`, 'c-event/EV-03/act'],
      ['box', 'info', `<b>PO-214:</b> ${po.outstanding} t outstanding, SteelCo ETA ${D.fmtDT(po.eta)}.`, 'c-materials/deliveries'],
      ['crane', 'info', `<b>TC-02 down</b>: Tower B gets ${K.equipment.liftsB.now} lifts a day against ${K.equipment.liftsB.plan}. Slewing motor due 12 Dec 10:00 (WO-87).`, 'c-equipment/crane'],
      ['users', 'info', `<b>${VQ.fmt(K.workforce.onSite)} workers on site</b> of ${VQ.fmt(K.workforce.planned)} planned (${K.workforce.pct}%). Rebar crew ${K.workforce.rebarCrew.actual} of ${K.workforce.rebarCrew.planned}.`, 'c-workforce/overview'],
      ['flag', 'good', `<b>${due.length} actions due today</b>, ${K.interventions.overdue} overdue, ${K.interventions.awaitingApproval} awaiting an authorised approval.`, 'c-risks/interventions'],
    ];
  };

  const main = () => {
    const nextIssue = { daily: `Today 18:00`, weekly: `Mon ${D.fmtDate(D.addDays(D.now.date, 3))}`, safety: 'Today 16:00', quality: `Thu ${D.fmtDate(D.addDays(D.now.date, 6))}`,
      commercial: '05 Jan 2027', executive: 'Today 17:30' };
    const tpls = Object.entries(TPL).map(([k, t]) => `<div class="card rp-tpl"><div class="hd"><div class="li-ic tone-${t.tone === 'navy' ? 'info' : t.tone}">${I(t.icon)}</div>
        <div style="min-width:0"><h3>${esc(t.name)}</h3><div class="desc">${esc(t.desc)}</div></div></div>
        <div class="meta"><span>${I('users')}Audience</span><b>${esc(t.audience)}</b><span>${I('clock')}Cadence</span><b>${esc(t.cadence)}</b><span>${I('cal')}Next issue</span><b>${esc(nextIssue[k])}</b></div>
        <div class="row" style="gap:8px"><button class="btn sm primary" data-do="report|${k}">${I('play')}Generate</button></div></div>`).join('');
    const recent = UI.table([
      { k: 'name', label: 'Report', fmt: v => `<span class="row" style="gap:8px">${I('file')}<b class="ink">${esc(v)}</b></span>` },
      { k: 'period', label: 'Period', fmt: v => D.fmtDate(v, 'y') }, { k: 'at', label: 'Issued' }, { k: 'by', label: 'Issued by', fmt: v => esc(S().who(v)) },
      { k: 'key', label: '', r: true, fmt: v => `<button class="btn sm ghost" data-do="report|${v}">Current edition</button>` },
    ], RECENT);
    const bullets = draftBullets().map(([icon, tone, text, go]) => `<div class="rp-bul"><div class="li-ic tone-${tone}">${I(icon)}</div><div style="flex:1">${text}</div>
      <a data-go="${go}" data-tip="Open the source screen">${I('chev')}</a></div>`).join('');
    return `<div class="grid g3">${tpls}</div>
      <div class="grid" style="grid-template-columns:minmax(0,3fr) minmax(0,2fr);align-items:start">
        ${UI.card('Recent reports', recent + '<div class="rp-sub" style="margin:10px 0 0">Past issues are archived as sent. “Current edition” rebuilds the same report from today’s data.</div>', { icon: 'file' })}
        ${UI.card('Today’s summary (draft)', `<div class="rp-sub">${esc(D.project.name)} · ${esc(D.now.day)} · as of ${esc(S().now().split(' ').pop())}. Issued with the daily site report at 18:00.</div>${bullets}
          <div class="row wrap" style="gap:8px;margin-top:12px"><button class="btn primary" data-do="report|daily">${I('play')}Generate the daily report now</button></div>`, { icon: 'note' })}
      </div>`;
  };

  /* ---------- analytics view ---------- */
  const analytics = () => {
    const K = S().kpis();
    /* 1 · detections per week by domain */
    const domains = ['Safety', 'Quality', 'Materials'];
    const domSeries = domains.map(d => ({ name: d, data: D.obsByWeek(o => o.domain === d) }));
    domSeries.push({ name: 'Other (plant, progress, workforce, weather)', data: D.obsByWeek(o => !domains.includes(o.domain)) });
    const totalW = D.obsWeeks.map((_, i) => sum(domSeries.map(s => s.data[i])));

    /* 2 · safety leading indicators: high-severity vs other safety detections; lagging to date */
    const highS = D.obsByWeek(o => o.domain === 'Safety' && ['high', 'critical'].includes(o.sev)), otherS = D.obsByWeek(o => o.domain === 'Safety' && !['high', 'critical'].includes(o.sev));
    const sp = D.project.safety;

    /* 3 · productivity: weekly progress gained vs planned (budget-weighted points) and attendance */
    const gainA = gainOf(projActual), gainP = gainOf(projPlanned), gl = D.progressSeries.labels.slice(1);
    const att = D.workforceSeries.actual.map((a, i) => Math.round(a / D.workforceSeries.planned[i] * 1000) / 10);

    /* 4 · CPI / SPI by month */
    const ev = evmRows.slice(-12);
    /* plotted × 100 so the axis reads in whole points: 97.3 = ₹97.3 earned per ₹100 spent (CPI) or planned (SPI) */
    const cpi = ev.map(r => r1(r.ev / r.ac * 100)), spi = ev.map(r => r1(r.ev / r.pv * 100));

    /* 5 · close-out time: hours from detection to close, median per week, by severity */
    const closed = D.observations.filter(o => o.status === 'Closed' && o.closedAt);
    const medBy = sevs => D.obsWeeks.map((_, w) => { const m = median(closed.filter(o => weekOf(o) === w && sevs.includes(o.sev)).map(o => hoursBetween(o.at, o.closedAt))); return m == null ? null : r1(m); });
    const ncrDays = D.ncrs.filter(n => n.closed).map(n => ({ label: n.id, value: D.days(n.raised.slice(0, 10), n.closed), note: n.title }));
    const bs = K.interventions.byStatus;

    /* 6 · detection review */
    const vis = vision(), conf = vis.filter(o => reviewOf(o) === 'Confirmed');
    const share = vis.length ? Math.round(conf.length / vis.length * 1000) / 10 : 0;
    const bands = [[80, 84], [85, 89], [90, 94], [95, 100]];
    const byBand = k => bands.map(([a, b]) => vis.filter(o => o.conf >= a && o.conf <= b && reviewOf(o) === k).length);
    const catShare = Object.entries(D.obsCats).map(([k, c]) => { const v = vis.filter(o => o.cat === k), n = v.filter(o => reviewOf(o) === 'Confirmed').length;
      return { label: c.label, value: v.length ? Math.round(n / v.length * 100) : 0, text: `${n} of ${v.length}`, note: `${v.length} camera detections` }; }).filter(x => x.note !== '0 camera detections');

    return `<div class="grid g2" style="align-items:start">
      ${UI.card('Detections per week by domain', `<div class="rp-sub">Camera and sensor observations raised each week, ${WEEK_LABELS[0]} to ${D.fmtDate(D.now.date)}. ${sum(totalW)} in total; the last week is part-week.</div>`
        + C.bars({ labels: WEEK_LABELS, series: domSeries, stacked: true, h: 220, yMax: Math.ceil(Math.max(...totalW) / 10) * 10, unit: 'detections' }), { icon: 'bars' })}
      ${UI.card('Safety: leading and lagging indicators', `<div class="rp-sub">Leading: safety detections per week, high severity (edge, tie-off, swing radius, hot work) against the rest.</div>`
        + C.bars({ labels: WEEK_LABELS, series: [{ name: 'High severity', data: highS, color: 'var(--crit)' }, { name: 'Medium and low', data: otherS, color: 'var(--warn)' }], stacked: true, h: 180, yMax: Math.ceil(Math.max(...highS.map((v, i) => v + otherS[i])) / 4) * 4, unit: 'detections' })
        + `<div class="rp-lag"><div><b>${sp.ltifr}</b>LTIFR per million man-hours</div><div><b>${sp.manhoursM} M</b>man-hours worked to date</div><div><b>${sp.nearMiss30}</b>near misses and unsafe conditions, 30 days</div></div>`, { icon: 'helmet' })}
      ${UI.card('Productivity: progress earned per week', `<div class="rp-sub">Budget-weighted project progress gained each week, in percentage points, against the plan.</div>`
        + C.bars({ labels: gl, series: [{ name: 'Planned gain', data: gainP, color: 'var(--axis)' }, { name: 'Earned', data: gainA }], h: 190, unit: 'pts' })
        + `<div class="rp-sub" style="margin-top:12px">Attendance, last 14 days: workers on site as a share of the plan (Sundays run a reduced plan).</div>`
        + C.line({ labels: D.workforceSeries.labels, series: [{ name: 'Attendance', data: att, area: true }], h: 140, yMin: 80, yMax: 100, unit: '%', limit: { v: 95, label: '95% target' } }), { icon: 'users' })}
      ${UI.card('Cost and schedule performance by month', `<div class="rp-sub">CPI = EV ÷ AC and SPI = EV ÷ PV, cumulative, ${ev[0].label} to ${ev[ev.length - 1].label}. Plotted × 100: 97.3 means ₹97.3 of work earned per ₹100 spent (CPI) or planned (SPI). Latest: CPI ${K.cpi.toFixed(3)}, SPI ${K.spi.toFixed(3)}.</div>`
        + C.line({ labels: ev.map(r => r.label), series: [{ name: 'CPI × 100 (cost)', data: cpi }, { name: 'SPI × 100 (schedule)', data: spi, color: 'var(--s3)' }], h: 220, yMin: 90, yMax: 102, endLabels: true, limit: { v: 100, label: '100 = on plan' } }), { icon: 'rupee' })}
      ${UI.card('Close-out time', `<div class="rp-sub">Hours from detection to close-out on site, median per week.</div>`
        + C.line({ labels: WEEK_LABELS, series: [{ name: 'High severity', data: medBy(['high', 'critical']), color: 'var(--crit)' }, { name: 'Medium and low', data: medBy(['medium', 'low']), color: 'var(--warn)' }], h: 170, yMax: 6, unit: 'h' })
        + `<div class="rp-two" style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:12px"><div><div class="rp-sub">Closed NCRs: days from raised to closed</div>${C.hbars({ items: ncrDays, unit: 'days' })}</div>
          <div><div class="rp-sub">Interventions by status (live)</div>${C.hbars({ items: S().FLOW.concat('Rejected').map(s => ({ label: s, value: bs[s] || 0, color: s === 'Verified' ? 'var(--good)' : s === 'Proposed' ? 'var(--axis)' : 'var(--s1)', go: 'c-risks/interventions' })) })}</div></div>`, { icon: 'clock' })}
      ${UI.card('Detection review', `<div class="rp-sub"><b class="ink">${conf.length} of ${vis.length}</b> camera detections were confirmed on review (${share}%). Confidence is the model score at detection.</div>`
        + C.bars({ labels: bands.map(([a, b]) => `${a}–${b}%`), series: [{ name: 'Confirmed', data: byBand('Confirmed'), color: 'var(--good)' }, { name: 'Dismissed', data: byBand('Dismissed'), color: 'var(--crit)' }], stacked: true, h: 160, yMax: Math.ceil(Math.max(...bands.map((_, i) => byBand('Confirmed')[i] + byBand('Dismissed')[i])) / 20) * 20, unit: 'detections' })
        + `<div class="rp-sub" style="margin-top:12px">Confirmed share by detection type</div>${C.hbars({ items: catShare, max: 100, unit: '%' })}`, { icon: 'eye' })}
    </div>`;
  };

  VQ.screen('c-reports', {
    ws: 'construction',
    title: 'Reports',
    sub: 'Scheduled reports for the site, the PMC, the client and the board, built from the same live project data.',
    tabs: [['main', 'Reports'], ['analytics', 'Analytics']],
    views: {
      main: { render: main },
      analytics: { title: 'Reports · Analytics', render: analytics },
    },
  });
})();

/* =========================================================
   VizionIQ for Construction · event investigation (route c-event/<EV-id>/<tab>)
   One event followed through six tabs, the way the refinery follows one alert:
     overview  what happened, where, who is responsible, what is recommended
     evidence  frames side by side, frame strip, observation history, sensor and system data
     cause     causal chain with timestamps, weighted probable causes, conditions at the time
     impact    downstream dependency graph, schedule effect (live forecast for the L12 events),
               cost exposure (Confirmed vs Estimated), affected activities
     act       the event's interventions with live status; buttons change state through VQ.cxs
     verify    before/after closure evidence, recorded approvals, outcome measures, checklist
   Everything is read from VQ.cx (event fields) and VQ.cxs (live state). DETAIL adds the extra
   depth for the five connected scenario events EV-01…EV-05; SYS lists the sensor and system
   records behind every event.
   ========================================================= */
(() => {
  const D = VQ.cx, U = VQ.cxu, UI = VQ.UI, I = VQ.I, esc = VQ.esc, C = VQ.C;
  const S = () => VQ.cxs;

  /* ---------- styles (prefix cxe-) ---------- */
  if (!document.getElementById('css-cxe')) {
    const s = document.createElement('style'); s.id = 'css-cxe';
    s.textContent = `
.cxe-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 10px; }
.cxe-top .nav { display: flex; align-items: center; gap: 12px; font-size: 13px; color: var(--text-2); }
.cxe-top .nav a { display: inline-flex; align-items: center; gap: 2px; } .cxe-top .nav .off { color: var(--muted); }
.cxe-top .btns { display: flex; gap: 6px; flex-wrap: wrap; }
.inc-head .big-ic.serious { color: var(--serious); }
.inc-head .meta .cx-crumb { font-size: 13px; }
.cxe-banner { margin-left: auto; max-width: 470px; }
.cxe-banner.high { background: var(--serious-bg); color: var(--serious-ink); } .cxe-banner.high .ic { color: var(--serious); }
.cxe-banner.high .d { border-color: rgba(200,90,30,.3); }
.cxe-life { background: var(--card); border: 1px solid var(--line); border-radius: var(--radius); padding: 8px 14px 10px; margin-bottom: 12px; display: flex; gap: 16px; align-items: center; }
.cxe-life > b { font-size: 11px; text-transform: uppercase; letter-spacing: .5px; color: var(--text-2); white-space: nowrap; }
.cxe-life .cx-life { flex: 1; }
.cxe-strip { display: grid; gap: 8px; margin-top: 10px; }
.cxe-strip .cam { cursor: pointer; aspect-ratio: 16 / 10; } .cxe-strip .cam.on { outline: 2.5px solid var(--blue); outline-offset: -2px; }
.cxe-cap { font-size: 12px; color: var(--text-2); margin-top: 6px; line-height: 1.45; } .cxe-cap b { color: var(--ink); }
.cxe-caveat { display: flex; gap: 8px; align-items: flex-start; background: var(--warn-bg); color: var(--warn-ink); border-radius: 8px; padding: 8px 10px; font-size: 12.5px; margin-top: 10px; }
.cxe-caveat .ic { width: 16px; height: 16px; flex: none; margin-top: 1px; }
.cxe-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.cxe-pair .cam { aspect-ratio: 16 / 10; }
.cxe-raw .cam-box { display: none; }
.cxe-int { border: 1px solid var(--line); border-radius: 10px; padding: 12px 14px; background: var(--card); min-width: 0; }
.cxe-int.od { border-left: 3px solid var(--crit); } .cxe-int.esc { border-left: 3px solid #8a3ffc; }
.cxe-int .hd { display: flex; gap: 10px; align-items: flex-start; } .cxe-int .hd .li-ic { flex: none; }
.cxe-int .hd .t { font-weight: 700; color: var(--ink); font-size: 13.5px; line-height: 1.3; cursor: pointer; } .cxe-int .hd .t:hover { color: var(--blue); }
.cxe-int .hd .s { font-size: 12px; color: var(--text-2); margin-top: 2px; }
.cxe-int .hd .p { margin-left: auto; display: flex; flex-direction: column; align-items: flex-end; gap: 4px; flex: none; }
.cxe-int .tx { font-size: 12.5px; color: var(--text); margin: 8px 0 4px; line-height: 1.45; }
.cxe-int .kvs { display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: 12px; color: var(--text-2); margin-top: 6px; } .cxe-int .kvs b { color: var(--ink); font-weight: 600; }
.cxe-int .acts { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; } .cxe-int .acts .btn.sm { min-width: 0; }
.cxe-int .fx { margin-top: 8px; font-size: 12px; background: var(--blue-50); border-radius: 7px; padding: 7px 10px; color: var(--text); }
.cxe-int .fx.on { background: var(--good-bg); color: var(--good-ink); }
.cxe-ints { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.cxe-cmp { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.cxe-cmp th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: .4px; color: var(--text-2); padding: 6px 8px; border-bottom: 1px solid var(--line); }
.cxe-cmp td { padding: 8px; border-bottom: 1px solid var(--line-2); color: var(--ink); vertical-align: top; } .cxe-cmp td:first-child { color: var(--text-2); }
.cxe-cmp th.now, .cxe-cmp td.now { background: var(--blue-50); font-weight: 700; } .cxe-cmp td.bad { color: var(--crit-ink); }
.cxe-chk { display: flex; gap: 10px; align-items: flex-start; padding: 7px 0; border-bottom: 1px solid var(--line-2); font-size: 12.5px; }
.cxe-chk:last-child { border-bottom: 0; }
.cxe-chk .bx { flex: none; width: 18px; height: 18px; border-radius: 5px; display: grid; place-items: center; border: 1.5px solid var(--axis); margin-top: 1px; }
.cxe-chk .bx.ok { background: var(--good); border-color: var(--good); color: #fff; } .cxe-chk .bx .ic { width: 12px; height: 12px; }
.cxe-chk .tx { flex: 1; min-width: 0; color: var(--ink); } .cxe-chk .tx span { display: block; color: var(--text-2); font-size: 12px; }
.cxe-chk .btn.sm { flex: none; min-width: 0; }
.cxe-ph { border: 1.5px dashed var(--axis); border-radius: 9px; background: var(--line-2); aspect-ratio: 16 / 10; display: flex; flex-direction: column;
  align-items: center; justify-content: center; gap: 8px; text-align: center; padding: 12px; font-size: 12.5px; color: var(--text-2); }
.cxe-ph .opts { display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; }
.cxe-ph .opts button { padding: 0; width: 84px; border-radius: 6px; overflow: hidden; border: 2px solid transparent; background: #cfd8e6; position: relative; aspect-ratio: 4 / 3; }
.cxe-ph .opts button:hover { border-color: var(--blue); } .cxe-ph .opts img { width: 100%; height: 100%; object-fit: cover; display: block; }
.cxe-ph .opts span { position: absolute; left: 0; right: 0; bottom: 0; font-size: 9.5px; color: #fff; background: linear-gradient(transparent, rgba(5,15,35,.85)); padding: 6px 3px 2px; }
.cxe-esc { display: grid; gap: 6px; font-size: 12.5px; }
.cxe-esc .st { border: 1px solid var(--line); border-radius: 8px; padding: 6px 10px; background: var(--card); } .cxe-esc .st b { display: block; color: var(--ink); }
.cxe-esc .st span { font-size: 11px; color: var(--text-2); } .cxe-esc .ic { width: 16px; height: 16px; color: var(--axis); }
.cxe-imp { display: flex; gap: 10px; align-items: flex-start; padding: 8px 0; border-bottom: 1px solid var(--line-2); } .cxe-imp:last-child { border-bottom: 0; }
.cxe-imp .li-ic { flex: none; } .cxe-imp b { display: block; color: var(--ink); font-size: 13px; } .cxe-imp span { font-size: 12px; color: var(--text-2); }
.cxe-pts { margin-top: 8px; font-size: 12px; } .cxe-pts > b { display: block; color: var(--text-2); font-size: 11px; text-transform: uppercase; letter-spacing: .4px; margin-bottom: 4px; }
.cxe-pts > div { display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 8px; align-items: center; padding: 3px 0; } .cxe-pts > div > span { color: var(--ink); font-weight: 600; }
.cxe-tl { display: grid; gap: 12px; position: relative; padding-top: 6px; }
.cxe-tl::before { content: ""; position: absolute; left: 6px; right: 6px; top: 12px; height: 2px; background: var(--blue); }
.cxe-tl > div { position: relative; padding-top: 18px; font-size: 12px; color: var(--text-2); line-height: 1.4; min-width: 0; }
.cxe-tl > div::before { content: ""; position: absolute; left: 0; top: 0; width: 12px; height: 12px; border-radius: 50%; background: #fff; border: 3px solid var(--blue); box-sizing: border-box; }
.cxe-tl > div.crit::before { border-color: var(--crit); } .cxe-tl > div.good::before { border-color: var(--good); }
.cxe-tl > div b { display: block; color: var(--ink); font-size: 12.5px; }
.cxe-det .kv { grid-template-columns: 104px minmax(0, 1fr); } .cxe-det .kv .v { min-width: 0; } .cxe-det .cx-chip { max-width: 100%; }
.cxe-why { font-size: 12px; color: var(--text-2); margin-top: 4px; }
@media (max-width: 1180px) { .cxe-ints { grid-template-columns: minmax(0, 1fr); } }
`;
    document.head.appendChild(s);
  }

  /* ---------- small helpers ---------- */
  const ev0 = id => D.event(id);
  const P214 = D.pos.find(p => p.id === 'PO-214');
  const TC02 = D.get('TC-02');
  const RF = D.crews.find(c => c.id === 'CREW-B12-RF');
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const tab = (ev, t, label) => `<a data-go="c-event/${ev.id}/${t}">${label} ${I('chev')}</a>`;
  const ints = ev => ev.interventions.map(id => S().int(id));
  const RECOVERY = ev => ints(ev).some(i => i.recoversDays > 0);
  const wxOn = date => D.weather.find(w => w.date === date);
  /* 'DD Mon HH:MM' or '07:41' → sortable number (today if no date) */
  const MON = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };
  const tkey = t => { const m = /(\d\d) (\w{3})(?: (\d\d):(\d\d))?/.exec(t || ''); if (m) return MON[m[2]] * 1e6 + +m[1] * 1e4 + (m[3] ? +m[3] * 100 + +m[4] : 0);
    const h = /^(\d\d):(\d\d)/.exec(t || ''); return h ? 12 * 1e6 + 11 * 1e4 + +h[1] * 100 + +h[2] : 0; };
  const sevCls = sev => sev === 'critical' ? '' : sev === 'high' ? 'serious' : sev;
  const VERB = (to, from) => to === 'Assigned' ? 'Assign' : to === 'In progress' ? (from === 'Completed' ? 'Reopen' : 'Start work') : to === 'Completed' ? 'Mark completed'
    : to === 'Verified' ? 'Verify' : to === 'Proposed' ? 'Reopen' : 'Reject';
  const statusBtns = i => {
    const miss = S().missing(i.id);
    return S().next(i.id).map(st => {
      const fwd = st !== 'Rejected' && S().FLOW.indexOf(st) > S().FLOW.indexOf(i.status), blocked = st === 'Verified' && miss.length;
      return `<button class="btn sm ${fwd ? 'primary' : 'ghost'}" ${blocked ? `data-do="int|${i.id}" data-tip="${esc('Still needed: ' + miss.join(', '))}"` : `data-do="status|${i.id}|${st}"`}>${fwd ? I(st === 'Verified' ? 'shieldcheck' : 'check') : ''}${VERB(st, i.status)}</button>`;
    }).join('');
  };

  /* ---------- extra depth for the five connected scenario events ---------- */
  const l12a = D.activities.find(a => a.id === 'ACT-B12-SLAB');
  const DETAIL = {
    'EV-01': {
      chain: [
        { k: `${D.fmtDate(P214.due)} 17:00`, title: 'PO-214 balance missed', text: `${P214.outstanding} t of Fe550D not delivered; ${P214.alloc[0].t} t of it is the L12 top mat.` },
        { k: '08–09 Dec', title: 'Rain on the open deck', text: '31 mm and 7 mm; 1.5 shifts lost on L12.' },
        { k: '09 Dec 14:10', title: 'TC-02 stops', text: `Tower B lifts fall from ${TC02.liftsPlan} to ${TC02.liftsNow} a day.` },
        { k: '09–11 Dec', title: 'Top mat stalls at ≈35%', text: `${RF.actual} of ${RF.planned} fixers, little steel and few lifts.`, cls: 'root' },
        { k: '11 Dec 06:00', title: `Pour ${D.fmtDate(D.l12.doNothingPour, 'w')}`, text: `${D.l12.slipDays} days after the ${D.fmtDate(D.l12.baselinePour)} baseline if nothing changes.`, cls: 'out' },
      ],
      conditions: [
        ['gantt', 'L12 progress', l12a.steps.map(s => `${esc(s.name)} ${s.pct}%`).join(' · ')],
        ['crane', 'Lifting', `TC-02 down since 09 Dec 14:10; ${TC02.liftsNow} lifts a day through TC-01's reach (plan ${TC02.liftsPlan})`],
        ['box', 'Steel on site', `About 2.4 t of T16 in Yard 1 against ${P214.alloc[0].t} t needed for the top mat`],
        ['users', 'Rebar crew', `${RF.actual} of ${RF.planned} fixers on CREW-B12-RF for the third day`],
        ['clock', 'Slab cycle', `${D.l12.cycleActual} days on recent floors against a ${D.l12.cyclePlan}-day plan`],
      ],
      graph: [['EV-04', 'EV-01', 'contributes to'], ['EV-05', 'EV-01', 'contributes to'], ['EV-08', 'EV-01', 'contributes to'], ['EV-01', 'ACT-B12-SLAB', 'delays'],
        ['ACT-B12-SLAB', 'ACT-B13-COL', 'L13 needs the deck'], ['ACT-B13-COL', 'ACT-B13-SLAB', ''], ['ACT-B13-SLAB', 'MS-B-TOP', '6 more cycles'], ['MS-B-TOP', 'ACT-B-FCD', ''],
        ['ACT-B-FCD', 'MS-HANDOVER', ''], ['ACT-B12-SLAB', 'COST-L12', 'prolongation'], ['EV-04', 'ACT-C10-SLAB', `${P214.alloc[2].t} t`]],
      prevent: ['Hold 5 days of rebar buffer on site for the frame floors (INT-25 adds a second approved source).',
        'Restore the 500-hour service on the critical-path crane and keep a spare slewing motor (INT-24).',
        'Track fixer strength daily against the look-ahead and trigger relief at two days short (INT-16).'],
    },
    'EV-02': {
      chain: [
        { k: '10 Dec 17:05', title: 'Edge tagged complete', text: 'INS-EP-B12: guardrail on the full L12 perimeter.' },
        { k: '07:41', title: 'Three panels removed', text: 'At C1–D1, to land rebar from TC-01.', cls: 'root' },
        { k: '07:41–08:52', title: 'Not put back', text: 'No permit or owner for a temporary removal.' },
        { k: '08:52', title: 'Gap and two workers detected', text: 'CAM-B12N, 94% confidence; no tie-off visible.' },
        { k: '08:58', title: 'Stop work at the edge', text: 'Crew behind a 2 m barricade at 09:02.', cls: 'out' },
      ],
      conditions: [['cloud', 'Wind at TC-01', `${D.get('SEN-WIND-TC01').reading} from the ${D.now.weather.windDir}`],
        ['crane', 'Crane activity', 'TC-01 landing rebar bundles on the north bays between 07:30 and 08:40'],
        ['ruler', 'Height', 'L12 deck about 43 m above ground'], ['users', 'On the north workfront', `Rebar crew ${RF.actual} fixers; edge-bar fixing along grid line 1`]],
      graph: [['EV-02', 'HZ-01', 'creates'], ['EV-02', 'ACT-B12-SLAB', 'pauses edge work'], ['EV-02', 'HSE-WAH-04', 'breaches'], ['HZ-01', 'R-05', 'raises']],
      prevent: ['Fit a hinged landing gate at the crane landing so no panel is removed (part of INT-08).',
        'Make panel removal a permit item with a named owner for putting it back.', 'Install lifeline anchors before the top mat, not after the pour (INT-09).'],
    },
    'EV-03': {
      chain: [
        { k: '18 Nov', title: 'Rev C issued', text: 'Bay B2–C3 tightened from 200 to 150 mm centres.' },
        { k: '18 Nov – 10 Dec', title: 'Rev B copy stays in the box', text: 'Workfront box and bar schedule still on Rev B.', cls: 'root' },
        { k: '10 Dec', title: 'Top mat set out', text: `${RF.actual} of ${RF.planned} fixers working to catch up.` },
        { k: '08:31', title: 'Spacing ≈190 c/c flagged', text: 'CAM-B12N, 81% confidence, 4 bars; visual estimate.' },
        { k: 'ITP-STR-07', title: 'Hold point cannot release', text: 'Tape check and re-spacing before the pour.', cls: 'out' },
      ],
      conditions: [['file', 'Drawing in force', 'S-B-12-042 Rev C (18 Nov); Rev B superseded'], ['clipboard', 'Hold point', 'ITP-STR-07 pre-pour inspection: pending'],
        ['users', 'Rebar crew', `${RF.actual} of ${RF.planned} fixers, top mat about a third fixed`], ['eye', 'Camera view', 'CAM-B12N jib cam, about 30 m above the deck; bar diameter used as the scale']],
      graph: [['EV-03', 'DV-01', 'records'], ['DV-01', 'ITP-STR-07', 'holds'], ['ITP-STR-07', 'ACT-B12-SLAB', 'releases the pour'], ['EV-03', 'COST-RESPACE', 'now'],
        ['EV-03', 'COST-STRENGTHEN', 'if missed'], ['ACT-B12-SLAB', 'MS-B12', '']],
      prevent: ['Withdraw superseded drawings from every workfront box on issue of a revision, with a signed transmittal.',
        'Add an intermediate spacing check per bay before the full mat is tied (INT-27 already adds spacing to ITP-STR-07).',
        'Re-issue bar-bending schedules with every structural revision.'],
    },
    'EV-04': {
      chain: [
        { k: '20 Nov', title: 'PO split into three loads', text: 'Largest load last; no buffer stock on site.' },
        { k: '01 & 04 Dec', title: 'Loads 1 and 2 arrive', text: `${P214.delivered} t received on time.` },
        { k: `${D.fmtDate(P214.due)} 17:00`, title: 'Load 3 missed', text: 'No trailer on the Hosur Road corridor.', cls: 'root' },
        { k: '10 Dec', title: 'Escalated to SteelCo', text: `Revised ETA ${D.fmtDT(P214.eta)}.` },
        { k: 'Today', title: `${P214.outstanding} t blocks three activities`, text: P214.alloc.map(a => `${a.what} ${a.t} t`).join(', ') + '.', cls: 'out' },
      ],
      conditions: [['truck', 'Corridor', 'Hosur Road freight congestion reported by SteelCo since 05 Dec'], ['box', 'Yard 1 stock', 'T16 about 2.4 t; T12 and T20 enough for the week'],
        ['cal', 'Delivery window', 'Gate 2 open for heavy vehicles 22:00–06:00 and 10:00–16:00'], ['org', 'Alternate source', 'MetroSteel approved for Tower B this week']],
      graph: [['EV-04', 'PO-214', 'tracks'], ['PO-214', 'ACT-B12-SLAB', `${P214.alloc[0].t} t`], ['PO-214', 'ACT-B13-COL', `${P214.alloc[1].t} t`],
        ['PO-214', 'ACT-C10-SLAB', `${P214.alloc[2].t} t`], ['ACT-B12-SLAB', 'EV-01', 'delays'], ['ACT-B12-SLAB', 'MS-B12', ''], ['EV-01', 'COST-L12', '']],
      prevent: ['Hold a 5-day rebar buffer for frame floors.', 'Keep a second approved Fe550D source on a 48-hour call-off (INT-25).',
        'Escalate a missed delivery the same day, not by phone three days later.'],
    },
    'EV-05': {
      chain: [
        { k: '21 Nov', title: '500-hour service deferred', text: 'WO-79 pushed 18 days to keep the slab cycle.' },
        { k: 'Oct – Dec', title: 'High duty cycle', text: 'About 22% more lifts than planned for six weeks.' },
        { k: '09 Dec 14:10', title: 'Slewing motor fails', text: 'Code SLW-HYD-12: seal wear, pressure loss under load.', cls: 'root' },
        { k: '09 Dec 14:40', title: 'WO-87 opened', text: `Motor due ${D.fmtDT(TC02.partEta)}.` },
        { k: 'Now', title: `${TC02.liftsNow} of ${TC02.liftsPlan} lifts a day`, text: 'Only the north half, through TC-01.', cls: 'out' },
      ],
      conditions: [['cloud', 'Wind at TC-02', `${D.get('SEN-WIND-TC02').reading}; within the 72 km/h in-service limit`],
        ['gauge', 'Utilisation before the fault', `${TC02.utilSeries.slice(0, 11).reduce((a, b) => a + b, 0) / 11 | 0}% average over 11 days`],
        ['wrench', 'Service record', 'Last 500-hour service 18 days overdue (WO-79)'], ['crane', 'Other cranes', 'TC-01 at 82%, TC-03 at 76%']],
      graph: [['EV-05', 'TC-02', 'stops'], ['TC-02', 'ACT-B12-SLAB', 'rebar lifts'], ['TC-02', 'ACT-B13-COL', 'cage lifts'], ['TC-02', 'ACT-B-MEPL', 'riser material'],
        ['TC-02', 'EV-14', 'loads moved to PH-B'], ['ACT-B12-SLAB', 'EV-01', ''], ['TC-02', 'WO-87', 'repair']],
      prevent: ['No service deferrals on a critical-path crane (INT-24).', 'Spare slewing motor at the Craneworks Bengaluru depot.',
        'Weekly oil sample and pressure trend from telemetry, with an alert on a falling holding pressure.'],
    },
  };

  /* ---------- sensor and system records behind each event: [source, reading, when, verdict] ---------- */
  const SYS = {
    'EV-01': [['Primavera P6 sync', `L12 forecast pour ${D.fmtDate(D.l12.doNothingPour, 'w')}; ${D.l12.slipDays} days late`, '11 Dec 06:00', 'agrees'],
      ['Drone DR-1 progress survey', 'Top mat about 35% fixed; south bays bare', '07 Dec 10:30', 'agrees'],
      ['Crane lift log, Tower B', `${D.liftsB.actual[13]} lifts yesterday against ${D.liftsB.planned[13]} planned`, '10 Dec', 'agrees'],
      ['PO-214 tracking', `${P214.delivered} of ${P214.qty} t delivered; ETA ${D.fmtDT(P214.eta)}`, '10 Dec', 'agrees'],
      ['Biometric attendance, Gate 1', `${RF.actual} of ${RF.planned} fixers on CREW-B12-RF`, '11 Dec 08:00', 'agrees'],
      ['Rain gauge SEN-RAIN-01', '31 mm on 8 Dec, 7 mm on 9 Dec; 0 mm today', '11 Dec 09:00', 'context']],
    'EV-02': [['CAM-B12N vision model', '6 m gap; 2 people within 2 m; no harness line', '08:52:14', 'agrees'],
      ['Inspection INS-EP-B12', 'L12 perimeter guardrail tagged complete', '10 Dec 17:05', 'context'],
      ['TC-01 lift log', 'Rebar bundle landed at C1–D1', '07:41', 'agrees'],
      ['Access control, Tower B hoist', '41 people badged onto L12', '08:50', 'context'],
      ['Wind SEN-WIND-TC01', D.get('SEN-WIND-TC01').reading, '08:50', 'context']],
    'EV-03': [['CAM-B12N vision model', '≈190 c/c on 4 bars, bay B2–C3 (81%)', '08:31:40', 'agrees'],
      ['Drawing register', 'S-B-12-042 current revision C, issued 18 Nov', '18 Nov', 'agrees'],
      ['Yard 1 bar-bending schedule', 'Bay B2–C3 bar count matches Rev B', '11 Dec 08:40', 'agrees'],
      ['Hold point ITP-STR-07', 'Pending; tape check assigned 08:44', '08:44', 'pending']],
    'EV-04': [['PO-214 tracking', `${P214.qty} t ordered, ${P214.delivered} t delivered, ${P214.outstanding} t outstanding`, '11 Dec 07:00', 'agrees'],
      ['Gate 2 ANPR', 'No SteelCo vehicle since 04 Dec 10:15', `${D.fmtDate(P214.due)} 17:00`, 'agrees'],
      ['Yard 1 stock count (CAM-YARD1)', 'T16 about 2.4 t', '11 Dec 07:00', 'agrees'],
      ['SteelCo dispatch notice', `ETA ${D.fmtDT(P214.eta)}; truck availability`, '10 Dec 16:20', 'context']],
    'EV-05': [['TC-02 telemetry', 'Fault SLW-HYD-12; slewing motor pressure lost under load; crane isolated', '09 Dec 14:10', 'agrees'],
      ['Work order WO-87', `Motor dispatched from Chennai; ETA ${D.fmtDT(TC02.partEta)}`, '10 Dec 10:15', 'context'],
      ['Craneworks inspection', 'Oil at the motor housing seal', '09 Dec 16:30', 'agrees'],
      ['TC-02 utilisation', '0% for 43 hours', '11 Dec 09:00', 'agrees'], ['Oil sample', 'Sent to the lab; result due 14 Dec', '10 Dec', 'pending']],
    'EV-06': [['CAM-RAMP vision model', 'Person inside the swing radius of EX-07 (89%)', '08:05:22', 'agrees'],
      ['EX-07 telematics', 'Slewing at 08:05; stopped 08:07', '08:07', 'agrees'], ['Site radio log', 'Operator stopped by the podium supervisor', '08:07', 'context'],
      ['Barrier register', 'Ramp crossing moved east on Rev C; old gap open', '02 Dec', 'agrees']],
    'EV-07': [['CAM-B1-PLANT vision model', 'Hot work, no fire watch; insulation ≈4 m away (87%)', '07:48:10', 'agrees'],
      ['Permit to work', 'Hot-work permit issued 07:30 with the fire-watch field blank', '07:30', 'agrees'],
      ['Permit audit INS-HW-B1', 'Failed', '08:10', 'agrees'], ['Delivery record', 'Nitrile insulation, 09 Dec, parked in the plant room', '09 Dec', 'context']],
    'EV-08': [['Biometric attendance, Gate 1', `${RF.actual} of ${RF.planned} fixers on 09, 10 and 11 Dec`, '11 Dec 08:00', 'agrees'],
      ['Ironclad manpower return', '5 left after the November wage cycle; 3 on leave to 14 Dec', '10 Dec', 'agrees'],
      ['Top-mat progress (drone + camera)', 'Fixing rate about 70% of plan', '11 Dec 08:15', 'agrees']],
    'EV-09': [['CAM-C8 vision model', 'Honeycombing ≈0.3 m² near the beam junction (86%)', '10 Dec 16:20', 'agrees'],
      ['Pour record C-07', 'Cast 25 Nov; single 40 mm poker for a 3.2 m lift', '25 Nov', 'context'], ['NCR register', 'NCR-031 raised', '10 Dec 17:05', 'agrees']],
    'EV-10': [['Laser scan vs model', 'Sleeve SL-16-14 inside the bottom-reinforcement zone of B-16-07', '10 Dec 11:05', 'agrees'],
      ['Drawing register', 'M-A-16-210 Rev D uses the Rev A beam depth', '10 Dec', 'agrees'], ['RFI log', 'RFI-118 open with the Engineer of Record’s representative', '10 Dec 11:20', 'pending']],
    'EV-11': [['CAM-C9 vision model', 'Two people without hard hats (92%)', '08:40:05', 'agrees'], ['Induction register', 'Both inducted 10 Dec', '10 Dec', 'context'],
      ['TC-03 lift log', 'Props lifted over the L9 deck', '08:30–08:50', 'context']],
    'EV-12': [['CAM-A14 vision model', 'Debris across the stair landing; ≈0.5 m clear (88%)', '07:15', 'agrees'],
      ['Shift handover log', 'No end-of-shift sign-off for the night partition crew', '06:00', 'agrees'], ['Debris chute', 'Stops at L12 this week', '07 Dec', 'context']],
    'EV-13': [['CAM-YARD2 vision model', '≈120 bags on bare ground, uncovered (90%)', '10 Dec 17:30', 'agrees'],
      ['Gate 1 delivery record', 'DLV-14: 600 bags OPC 53 at 16:45', '10 Dec 16:45', 'agrees'], ['Weather forecast', 'Dry 12–14 Dec; dew overnight', '11 Dec 06:00', 'context']],
    'EV-14': [['Load cell SEN-LC-PHB', '2,180 kg against SWL 2,000 kg; trip', '07:55', 'agrees'], ['Work order WO-85', 'Load-cell check opened; hoist restricted', '08:05', 'context'],
      ['PH-B utilisation', `${D.get('PH-B').utilSeries[12]}% on 10 Dec, up from about 62%`, '10 Dec', 'agrees']],
  };
  const verdict = v => v === 'agrees' ? UI.pill('Agrees', 'good') : v === 'pending' ? UI.pill('Pending', 'gray') : UI.pill('Context', 'info');

  /* ---------- location: the tower floor plan for events on a level, else the site plan ---------- */
  const camOf = id => { const c = D.get(id); return c && c.fp ? { ...c.fp, label: c.id, do: `ent|${c.id}`, tip: c.name } : null; };
  const FLOOR = {
    'EV-01': ev => ({ workfronts: [{ zone: 'N', label: 'WF-B12-N · top mat ≈35%', tone: 'warn', do: 'ent|WF-B12-N' }], zoneFill: { S: 'crit' },
      craneReach: { label: 'TC-01 reach' }, cameras: [camOf('CAM-B12N')],
      pins: [{ grid: 'B4', dy: 18, icon: 'gantt', tone: 'crit', label: `South bays: waiting for ${P214.alloc[0].t} t`, do: 'ent|ACT-B12-SLAB' }] }),
    'EV-02': ev => ({ edgeGap: { side: 'N', from: 'C', to: 'D', label: 'Guardrail gap · 6 m', sub: 'C1–D1 · two workers inside 2 m', do: `ent|${ev.id}` },
      hazards: [{ bays: 'C1–D2', tone: 'crit' }], cameras: [camOf('CAM-B12N')], workfronts: [{ zone: 'N', tone: 'info', label: '' }] }),
    'EV-03': ev => ({ bay: 'B2–C3', bayLabel: 'Bay B2–C3 · ≈190 c/c', baySub: 'Rev C: T16 @ 150 c/c', cameras: [camOf('CAM-B12N')], zone: 'N' }),
    'EV-08': ev => ({ workfronts: [{ zone: 'N', label: `CREW-B12-RF · ${RF.actual} of ${RF.planned}`, tone: 'warn', do: 'ent|CREW-B12-RF' }], cameras: [camOf('CAM-B12N')] }),
    'EV-09': ev => ({ zone: 'S', cameras: [camOf('CAM-C8')], pins: [{ grid: 'C6', icon: 'ruler', tone: 'warn', label: 'Column C-07', sub: 'Honeycombing ≈0.3 m²', sel: true, do: `ent|${ev.id}` }] }),
    'EV-10': ev => ({ zone: 'E', cameras: [camOf('CAM-A16')], pins: [{ grid: 'E3', dx: 10, icon: 'layers', tone: 'warn', label: 'Beam B-16-07', sub: 'Sleeve SL-16-14', sel: true, do: `ent|${ev.id}` }] }),
    'EV-11': ev => ({ zone: 'N', cameras: [camOf('CAM-C9')], pins: [{ grid: 'C2', icon: 'helmet', tone: 'warn', label: 'Two workers, no hard hat', sel: true, do: `ent|${ev.id}` }] }),
    'EV-12': ev => ({ zone: 'Core', cameras: [camOf('CAM-A14')], hazards: [{ zone: 'Core', tone: 'warn', label: 'Stair landing ≈0.5 m clear' }] }),
  };
  const locationView = (ev, h) => {
    const L = ev.loc;
    if (FLOOR[ev.id] && L.level != null && ['A', 'B', 'C'].includes(L.bid)) {
      const o = FLOOR[ev.id](ev);
      o.cameras = (o.cameras || []).filter(Boolean);
      return VQ.Bim.floor({ bid: L.bid, level: L.level, h: h || 380, title: `${D.bld(L.bid).name} · L${L.level} · floor plan`, sub: `${ev.where} · grid A–F × 1–7`, ...o });
    }
    const tone = U.sevTone(ev.sev);
    const pin = L.equip && VQ.Site.POINTS[L.equip] ? { type: 'crane', point: L.equip, icon: L.equip.startsWith('PH') ? 'hoist' : L.equip.startsWith('EX') ? 'excavator' : 'crane' }
      : { type: 'alert', zone: L.site, icon: D.domainIcon[ev.domain] };
    const pins = [{ ...pin, tone, sel: true, do: `ent|${ev.id}`, tip: `${ev.id} · ${ev.title}`, callout: { title: `${ev.id} · ${ev.short}`, lines: [ev.where] } }];
    const cam = ev.source.kind === 'camera' ? D.get(ev.source.id) : null;
    if (cam && cam.zone && cam.zone !== L.site) pins.push({ type: 'camera', zone: cam.zone, dx: 24, dy: 14, tone: 'navy', do: `ent|${cam.id}`, tip: cam.name });
    if (ev.id === 'EV-05') pins.push({ type: 'crane', point: 'TC-01', tone: 'good', do: 'ent|TC-01', tip: 'TC-01 · covering the Tower B north half' },
      { type: 'crane', point: 'MC-50', tone: 'info', small: true, do: 'ent|MC-50', tip: 'MC-50 staging spot (option)' });
    if (ev.id === 'EV-04') pins.push({ type: 'material', zone: 'yard1', tone: 'warn', do: 'ent|MAT-REBAR', tip: 'Yard 1 · T16 about 2.4 t' });
    return VQ.Site.render({ h: h || 380, highlight: L.site, focus: ['gate2', 'yard2', 'ramp'].includes(L.site) ? null : L.site, pins });
  };

  /* ---------- evidence frames ---------- */
  /* flip a box label below its box when it would sit on another box's label (labels sit above a box, or below it in the top 14%) */
  const unclash = f => {
    const M = (VQ.cxMedia[f.file] || {}).boxes || {}, placed = [];
    return { ...f, boxes: f.boxes.map(([key, label, tone]) => {
      const b = M[String(key).split('|').find(x => M[x])]; if (!b) return [key, label, tone];
      let below = b.y < 17, y = below ? b.y + b.h : b.y - 5;
      const lw = Math.min(70, label.length * 1.4); /* label width in % of a ~450 px frame */
      const inOther = yy => Object.keys(M).some(k2 => { const o = M[k2]; return o !== b && f.boxes.some(x => String(x[0]).split('|').includes(k2))
        && b.x < o.x + o.w && o.x < b.x + lw && yy < o.y + o.h && o.y < yy + 5; });
      if (!below && (inOther(y) || placed.some(p => Math.abs(p.y - y) < 6 && p.x < b.x + lw && b.x < p.x + lw))) { below = true; y = b.y + b.h; }
      placed.push({ x: b.x, y });
      return [key, label, `${tone || ''}${below ? ' cx-lbl-below' : ''}`];
    }) };
  };
  const frameOf = (ev, k, o) => {
    const f = ev.evidence[k];
    if (f.boxes.length) ev = { ...ev, evidence: ev.evidence.map((x, j) => j === k ? unclash(x) : x) };
    return U.evidence(ev, k, { foot: esc(ev.where), topRight: ev.conf && k === 0 ? `${ev.conf}% confidence` : '', ...(o || {}) });
  };
  const caption = (ev, k) => { const f = ev.evidence[k]; const cam = f.cam ? D.get(f.cam) : null;
    return `<div class="cxe-cap"><b>${esc(cam ? cam.id : f.by || 'Reference')} · ${esc(f.t)}.</b> ${esc(f.caption)}</div>`; };
  const measured = ev => ev.caveat || ev.evidence.some(f => f.boxes.some(b => /≈/.test(b[1])));
  const caveat = ev => measured(ev) ? `<div class="cxe-caveat">${I('info')}<span>${esc(ev.caveat || 'Sizes and distances marked ≈ are visual estimates from the frame; confirm them on site.')}</span></div>` : '';

  /* ---------- intervention card (act tab) ---------- */
  const intCard = (i, ev) => {
    const od = S().overdue(i.id), es = VQ.cxEsc && VQ.cxEsc.is(i.id), f = S().forecast();
    const fx = i.recoversDays ? `<div class="fx ${S().isActive(i) ? 'on' : ''}">${S().isActive(i)
      ? `${I('check')} Counted: recovers ${i.recoversDays} critical-path day${i.recoversDays > 1 ? 's' : ''}${i.pourDays ? ` and brings the full pour ${i.pourDays} day forward` : ''}. Live completion ${D.fmtDate(f.completion, 'y')}.`
      : `Recovers ${i.recoversDays} day${i.recoversDays > 1 ? 's' : ''} once started: completion would move to ${D.fmtDate(D.addDays(f.completion, -Math.min(i.recoversDays, D.l12.recoverCap - f.recovered)), 'y')}, exposure down ${U.amount(Math.min(i.recoversDays, D.l12.recoverCap - f.recovered) * D.delayCr)}.`}</div>` : '';
    return `<div class="cxe-int ${od ? 'od' : ''} ${es ? 'esc' : ''}">
      <div class="hd"><span class="li-ic tone-${i.status === 'Verified' ? 'good' : 'info'}">${I(U.KIND_ICON[i.kind] || 'flag')}</span>
        <div style="min-width:0"><div class="t" data-do="int|${i.id}">${esc(i.title)}</div><div class="s">${i.id} · ${esc(i.kind)}</div></div>
        <div class="p">${U.statusPill(i.status)}${od ? UI.pill('Overdue', 'high', 'clock') : ''}${es ? UI.pill('Escalated', 'violet', 'mega') : ''}</div></div>
      <div class="tx">${esc(i.text || '')}</div>${U.stepper(i.status)}
      <div class="kvs"><span>Owner <b>${esc(S().who(i.owner))}</b></span><span>Due <b class="${od ? 'cx-od' : ''}">${D.fmtDT(i.due, 'w')}</b></span>
        ${i.costLakh ? `<span>Cost ${U.money(i.costLakh / 100, 'Estimated')}</span>` : ''}${i.needsApprovalBy ? `<span>Approval <b>${esc(S().who(i.needsApprovalBy))}</b></span>` : ''}</div>
      ${fx}
      <div class="acts">${statusBtns(i)}${['Verified', 'Rejected'].includes(i.status) ? '' : `<button class="btn sm ghost" data-do="int|${i.id}">${I('user')}Owner</button>`}
        ${!['Completed', 'Verified', 'Rejected'].includes(i.status) && !es ? `<button class="btn sm ghost" data-do="escalate|${i.id}">${I('mega')}Escalate</button>` : ''}</div></div>`;
  };

  /* ---------- live forecast comparison for the L12 events ---------- */
  const forecastTable = () => {
    const f = S().forecast(), A = D.recovery.find(o => o.id === 'A'), Cc = D.recovery.find(o => o.id === 'C'), l = f.l12;
    const row = (k, a, n, c, bad) => `<tr><td>${k}</td><td class="${bad ? 'bad' : ''}">${a}</td><td class="now">${n}</td><td>${c}</td></tr>`;
    return `<table class="cxe-cmp"><thead><tr><th></th><th>If nothing changes</th><th class="now">Live forecast</th><th>With the recommended actions</th></tr></thead><tbody>
      ${row('L12 pour', D.fmtDate(A.pourDate, 'w'), `${D.fmtDate(l.pourDate, 'w')}${l.northPour ? `<div class="small t2">North segment ${D.fmtDate(l.northPour, 'w')}</div>` : ''}`,
        `${D.fmtDate(Cc.pourDate, 'w')}<div class="small t2">North segment ${D.fmtDate(Cc.northPour, 'w')}</div>`, 1)}
      ${row('Critical-path slip from L12', `${A.slipDays} days`, `${f.slipDays} days`, `${Cc.slipDays} days`, 1)}
      ${row('Tower B topped out', D.fmtDate(D.addDays('2027-01-26', A.slipDays), 'y'), D.fmtDate(f.toppingOut, 'y'), D.fmtDate(D.addDays('2027-01-26', Cc.slipDays), 'y'))}
      ${row('Project completion', D.fmtDate(A.completion, 'y'), D.fmtDate(f.completion, 'y'), D.fmtDate(Cc.completion, 'y'), 1)}
      ${row('Prolongation exposure', U.money(A.exposureCr, 'Estimated'), U.money(f.exposureCr, 'Estimated'), U.money(Cc.exposureCr, 'Estimated'))}
      ${row('Cost of the actions', '—', U.money(f.actionCostCr, 'Estimated'), U.money(Cc.actionCostCr, 'Estimated'))}
      </tbody></table>
      <div class="card-note mt">Completion includes ${D.project.priorSlipDays} days of earlier slip (monsoon and Tower A facade lead time) against the ${D.fmtDate(D.project.baseline, 'y')} baseline.
      Exposure is ₹${D.project.delayLakhPerDay} lakh per critical-path day. The live column follows the status of the recovery actions.</div>`;
  };
  const recoveryWaterfall = h => {
    const f = S().forecast(), rec = S().ints(i => i.recoversDays > 0);
    return VQ.Viz.waterfall({ h: h || 210, unit: 'days', start: { label: 'No|action', value: D.l12.slipDays, tone: 'crit' },
      items: rec.map(i => ({ label: i.id, value: S().isActive(i) ? -i.recoversDays : 0, tone: 'good', note: `${i.title} · ${i.status}` })),
      total: { label: 'Live|forecast', value: f.slipDays }, fmt: v => (v ? `${v} d` : '–'), yTitle: 'L12 slip (days)' });
  };

  /* ---------- impact dependency graph ---------- */
  const nodeOf = id => {
    const e = D.get(id); if (!e) return null;
    let sub = '';
    if (e.type === 'Activity') { const fc = S().actFc(id); sub = fc && fc.fcFinish ? `Finish ${D.fmtDate(fc.fcFinish)} (base ${D.fmtDate(e.blFinish)})` : e.status; }
    else if (e.type === 'Milestone') { const fc = S().msFc(id); sub = `${D.fmtDate(fc, 'y')} · base ${D.fmtDate(e.bl)}`; }
    else if (e.type === 'Event') sub = `${e.where} · ${S().eventStatus(id)}`;
    else if (e.kind === 'Purchase order') sub = `${e.status} · ${e.outstanding} t outstanding`;
    else if (e.type === 'Cost') sub = `${e.live ? U.amount(S().forecast().exposureCr) : U.amount(e.amountCr)} · ${e.basis}`;
    else if (e.type === 'Risk') sub = `Score ${S().riskScore(id).score}`;
    else if (e.type === 'Equipment') sub = e.status || e.kind;
    else sub = (D.ontology.classes[e.type] || {}).label || e.type;
    const late = (e.type === 'Activity' && e.critical && e.status !== 'Complete') || (e.type === 'Milestone' && e.critical);
    const label = e.type === 'Event' ? `${e.id} · ${e.short}` : e.type === 'Activity' || e.type === 'Milestone' ? e.name : D.name(id);
    return { id, label, sub, type: e.type, tone: e.type === 'Event' && ['critical', 'high'].includes(e.sev) || late ? 'crit' : null, do: `ent|${id}` };
  };
  const graphEdges = ev => {
    if (DETAIL[ev.id] && DETAIL[ev.id].graph) return DETAIL[ev.id].graph;
    const out = [];
    ev.impacts.forEach(im => { const t = im.ids.find(x => D.get(x) && x !== ev.id); if (t) out.push([ev.id, t, im.kind]); });
    if (ev.activity && !out.some(e => e[1] === ev.activity)) out.push([ev.id, ev.activity, 'affects']);
    (ev.risks || []).forEach(r => out.push([ev.id, r, 'raises']));
    ev.linked.forEach(l => out.push([ev.id, l, 'linked']));
    return out;
  };
  const impactGraph = ev => {
    const edges = graphEdges(ev), ids = [...new Set(edges.flatMap(e => [e[0], e[1]]))];
    const nodes = ids.map(nodeOf).filter(Boolean);
    const H = Math.max(240, Math.min(460, Math.max(...Object.values(edges.reduce((m, e) => { m[e[1]] = (m[e[1]] || 0) + 1; return m; }, {}))) * 70 + 160));
    /* highlight the event and everything downstream of it */
    const down = new Set([ev.id]); let grew = true;
    while (grew) { grew = false; edges.forEach(([a, b]) => { if (down.has(a) && !down.has(b)) { down.add(b); grew = true; } }); }
    return VQ.Viz.dag({ nodes, edges: edges.map(e => ({ from: e[0], to: e[1], label: e[2] || '' })), types: D.ontology.classes, highlight: [...down],
      highlightLabel: `Downstream of ${ev.id}`, h: H, nodeW: 190, minNodeW: 108, minGapX: 26 });
  };

  /* ---------- costs for an event: Confirmed vs Estimated ---------- */
  const costRows = ev => {
    const rows = [];
    if (['EV-01', 'EV-04', 'EV-05', 'EV-08'].includes(ev.id)) {
      const f = S().forecast();
      rows.push({ what: 'Prolongation exposure from the L12 slip', note: `${f.slipDays} critical-path days × ₹${D.project.delayLakhPerDay} lakh (live)`, cr: f.exposureCr, basis: 'Estimated' });
    }
    const ids = new Set(ev.impacts.flatMap(im => im.ids).filter(id => /^COST-/.test(id) && id !== 'COST-L12'));
    ints(ev).forEach(i => { if (i.cost) ids.add(i.cost); });
    if (ev.id === 'EV-05') ids.add('COST-TC02');
    ids.forEach(id => { const c = D.get(id); if (c) rows.push({ what: c.title, note: c.note || (c.avoided ? 'Avoided if caught before the pour' : c.category), cr: c.amountCr, basis: c.basis }); });
    return rows;
  };

  /* =========================================================
     tabs
     ========================================================= */
  const overview = ({ item: ev }) => {
    const n = ev.evidence.length, top = ev.causes.slice().sort((a, b) => b.weight - a.weight);
    const list = ints(ev), rec = RECOVERY(ev);
    const facts = UI.kv([
      ['alert', 'Domain', `${esc(ev.domain)} · ${U.sevPill(ev.sev)}`],
      ['clock', 'Detected', `${D.fmtDT(ev.detectedAt, 'w')}`],
      ['eye', 'Source', esc(ev.source.label) + (ev.conf ? ` · <b class="ink">${ev.conf}%</b> confidence` : '')],
      ['gantt', 'Activity', U.chip(ev.activity)],
      ['book', 'Requirement', `${esc(ev.requirement.text)}<div style="margin-top:4px">${U.chips(ev.requirement.ids, { short: 1 })}</div>`],
      ['user', 'Responsible', ev.responsible.map(id => U.chip(id, { label: S().who(id) })).join(' ')],
      ['factory', 'Contractors', U.chips(ev.contractors)],
      ['gauge', 'Linked risks', ev.risks.map(r => U.chip(r, { label: `${r} · ${S().riskScore(r).score}` })).join(' ')],
    ]);
    const snap = rec ? UI.card('If nothing changes, and with the actions', forecastTable(), { icon: 'trend', right: tab(ev, 'impact', 'Impact') })
      : UI.card('What it affects', ev.impacts.map(im => `<div class="cxe-imp"><span class="li-ic tone-${im.kind === 'safety' ? 'crit' : im.kind === 'cost' ? 'serious' : 'info'}">${I(
        im.kind === 'safety' ? 'helmet' : im.kind === 'cost' ? 'rupee' : im.kind === 'quality' ? 'ruler' : im.kind === 'compliance' ? 'book' : 'gantt')}</span>
        <div><b>${esc(im.title)}</b><span>${esc(im.text)}</span>${im.basis ? ` ${U.basis(im.basis)}` : ''}</div></div>`).join(''), { icon: 'net', right: tab(ev, 'impact', 'Impact') });
    const linked = ev.linked.map(id => U.eventRow(id)).join('');
    return `<div class="grid g-3-2-2">
        <div class="col">${frameOf(ev, 0, { do: `event|${ev.id}|evidence` })}
          ${n > 1 ? `<div class="cxe-strip" style="grid-template-columns:repeat(${Math.max(n - 1, 2)},minmax(0,1fr))">${ev.evidence.slice(1).map((f, k) => frameOf(ev, k + 1, { live: false, topRight: '', foot: '', set: null, go: null, do: null, label: f.cam || 'Reference' })
            .replace('<div class="cam', `<div data-go="c-event/${ev.id}/evidence" class="cam`)).join('')}</div>` : ''}
          ${caption(ev, 0)}</div>
        <div class="card flush">${locationView(ev, 400)}</div>
        ${UI.card('Event details', `<div class="cxe-det">${facts}</div>`, { icon: 'file' })}
      </div>
      <div class="grid g3">
        ${UI.card('What happened', `<p style="margin:0;font-size:13px;line-height:1.55">${esc(ev.summary)}</p>${caveat(ev)}`, { icon: 'eye', right: tab(ev, 'evidence', 'Evidence') })}
        ${UI.card('Probable cause', UI.factors(top.slice(0, 3).map(c => ({ title: c.title, text: c.text, pct: c.weight })))
          + `<div class="card-note mt">Probable causes for the investigation to confirm, not findings.</div>`, { icon: 'sparkles', right: tab(ev, 'cause', 'Root cause') })}
        ${UI.card(`Recommended actions · ${list.length}`, list.slice(0, 4).map(i => U.intRow(i.id, { actions: false })).join('')
          + (list.length > 4 ? `<div class="card-note" style="padding-top:8px">${list.length - 4} more on the ${tab(ev, 'act', 'Intervention tab')}</div>` : ''), { icon: 'flag', right: tab(ev, 'act', 'Intervention') })}
      </div>
      <div class="grid g2">
        ${snap}
        ${UI.card('Linked events and risks', (linked || '<div class="card-note" style="padding:6px 0">No other open event shares a cause with this one.</div>')
          + ev.risks.map(r => U.riskRow(r)).join(''), { icon: 'link', right: `<a data-do="graph|${ev.id}">Knowledge graph ${I('chev')}</a>` })}
      </div>
      ${UI.card('Event timeline', `<div class="cxe-tl" style="grid-template-columns:repeat(${ev.timeline.length},minmax(0,1fr))">${ev.timeline.map(t => `<div class="${t.tone || ''}"><b>${esc(t.t)}</b>${esc(t.text)}</div>`).join('')}</div>`, { icon: 'clock', cls: 'mb' })}`;
  };

  const evidence = ({ item: ev }) => {
    const n = ev.evidence.length, sel = VQ.clamp(+(VQ.state.frame ?? 0) || 0, 0, n - 1);
    const other = n > 1 ? (sel === 0 ? 1 : 0) : null;
    const right = other != null ? `<div>${frameOf(ev, other, { live: false, label: `${(D.get(ev.evidence[other].cam) || {}).id || 'Reference'} · compare` })}${caption(ev, other)}</div>`
      : `<div class="cxe-raw">${frameOf(ev, 0, { live: false, topRight: 'No overlay', label: `${(D.get(ev.evidence[0].cam) || {}).id || 'Frame'} · raw` })}
          <div class="cxe-cap"><b>Raw frame.</b> The same image without the model's boxes, to check what is actually visible.</div></div>`;
    const saw = ev.evidence.flatMap((f, k) => f.boxes.filter(b => { const m = (VQ.cxMedia[f.file] || {}).boxes || {}; return String(b[0]).split('|').some(x => m[x]); })
      .map(b => ({ d: b[1], f: `${(D.get(f.cam) || {}).id || f.by || 'Reference'} · ${f.t}`, c: k === 0 && ev.conf ? `${ev.conf}%` : ev.conf ? 'Reference' : 'Annotation', tone: b[2] })));
    const obs = (ev.obs || []).map(id => D.get(id)).filter(Boolean).sort((a, b) => a.at < b.at ? 1 : -1);
    const log = ev.timeline.map(t => ({ t: t.t, text: esc(t.text), who: 'Event record', tone: t.tone === 'crit' ? 'crit' : t.tone === 'good' ? 'good' : '' }))
      .concat(ints(ev).flatMap(i => i.history.filter(h => !/^Recommended/.test(h.text)).map(h => ({ t: h.t, text: `<b>${i.id}</b> · ${esc(h.text)}`, who: esc(S().who(h.who)), tone: /Verified|Approval/.test(h.text) ? 'good' : '' }))))
      .concat(Object.entries(ints(ev).reduce((m, i) => { const h = i.history.find(x => /^Recommended/.test(x.text)); if (h) (m[h.t] = m[h.t] || []).push(i.id); return m; }, {}))
        .map(([t, ids]) => ({ t, text: `${ids.length > 1 ? `${ids.length} actions recommended` : 'Action recommended'}: ${ids.join(', ')}`, who: 'VizionIQ', tone: '' })))
      .sort((a, b) => tkey(b.t) - tkey(a.t));
    return `${UI.card(`Evidence · frame ${sel + 1} of ${n}`, `<div class="cxe-pair"><div>${frameOf(ev, sel)}${caption(ev, sel)}</div>${right}</div>
        ${n > 2 ? `<div class="cxe-strip" style="grid-template-columns:repeat(${Math.max(n, 4)},minmax(0,1fr))">${ev.evidence.map((f, k) =>
          U.frame(f.file, [], { live: false, label: (D.get(f.cam) || {}).id || 'Ref', time: f.t, set: `frame=${k}`, on: k === sel })).join('')}</div>` : ''}
        ${caveat(ev)}`,
        { icon: 'video', cls: 'mb', right: `<button class="btn sm ghost" data-act="Evidence pack for ${ev.id} exported: frames, detections, system records and log (demo)">${I('download')}Export evidence pack</button>` })}
      <div class="grid g-5-3"><div class="col">
        ${saw.length ? UI.card('What the model marked', UI.table([{ k: 'd', label: 'Detection', fmt: (v, r) => `<b class="ink">${esc(v)}</b>` }, { k: 'f', label: 'Frame' },
          { k: 'c', label: 'Confidence', r: 1, fmt: (v, r) => r.tone === 'crit' || r.tone === 'warn' ? `<b class="ink">${v}</b>` : v }], saw), { icon: 'eye' }) : ''}
        ${UI.card('Sensor and system data', UI.table([{ k: 0, label: 'Source', fmt: v => `<b class="ink">${esc(v)}</b>` }, { k: 1, label: 'Reading' }, { k: 2, label: 'When' },
          { k: 3, label: 'Verdict', fmt: verdict }], SYS[ev.id] || [])
          + `<div class="card-note mt"><b class="ink">${(SYS[ev.id] || []).filter(r => r[3] === 'agrees').length} of ${(SYS[ev.id] || []).length} records agree</b> with the detection. Context rows explain conditions; pending rows are still open.</div>`, { icon: 'db' })}
        ${obs.length ? UI.card('Observation history', UI.list(obs.map(o => ({ icon: o.status === 'Compliant' ? 'checkc' : D.domainIcon[o.domain] || 'eye', tone: o.status === 'Compliant' ? 'good' : o.sev === 'high' ? 'crit' : 'info',
          title: esc(o.label), sub: `${o.id} · ${D.fmtDT(o.at)} · ${o.cam}${o.conf ? ` · ${o.conf}%` : ''}`, pill: UI.pill(o.status, o.status === 'Compliant' ? 'good' : 'gray') }))), { icon: 'layers' }) : ''}
      </div><div class="col">
        ${UI.card('Detection and action log', UI.vtimeline(log), { icon: 'clock' })}
      </div></div>`;
  };

  const cause = ({ item: ev }) => {
    const top = ev.causes.slice().sort((a, b) => b.weight - a.weight), x = DETAIL[ev.id] || {};
    const tl = ev.timeline;
    const chain = x.chain || [
      { k: 'Contributing', title: top[1] ? top[1].title : 'Conditions', text: top[1] ? top[1].text : '' },
      { k: 'Probable cause', title: top[0].title, text: top[0].text, cls: 'root' },
      ...tl.filter(t => t.tone !== 'good').slice(0, 2).map(t => ({ k: t.t, title: t.tone === 'crit' ? 'Detected' : 'Response', text: t.text })),
      { k: 'Consequence', title: ev.impacts[0].title, text: ev.impacts[0].text, cls: 'out' },
    ];
    const wx = wxOn(ev.detectedAt.slice(0, 10));
    const cond = [['clock', 'Detected', D.fmtDT(ev.detectedAt, 'w')],
      ['cloud', 'Weather', wx ? `${wx.cond}, ${wx.tMax}°C, ${wx.rainMm} mm rain, wind ${wx.windKmh} km/h` : 'Not recorded'],
      ['gantt', 'Activity', (() => { const a = D.get(ev.activity); return a ? `${esc(a.name)} · ${a.status} · ${a.pct}% complete` : ''; })()]]
      .concat(x.conditions || []).filter(r => r[2]);
    const obsCat = (ev.obs || []).map(id => D.get(id)).find(o => o && D.obsCats[o.cat]);
    let hist;
    if (obsCat) {
      const c = D.obsCats[obsCat.cat], weeks = D.obsWeeks.map(w => D.fmtDate(w)).concat('This week'), data = c.weekly.concat(1);
      hist = UI.card(`${c.label}: detections per week`, C.bars({ h: 170, labels: weeks, series: [{ name: 'Detections', data }], unit: 'detections', yMax: Math.max(4, Math.max(...data) + 1) })
        + `<div class="card-note">${data.reduce((a, b) => a + b, 0)} across ${c.bids.map(b => b === 'Y' ? 'the yards' : b === 'P' ? 'the podium' : 'Tower ' + b).join(', ')} in nine weeks, this one included.</div>`, { icon: 'bars' });
    } else if (ev.id === 'EV-01' || ev.id === 'EV-05') {
      hist = UI.card('Tower B crane lifts per day', C.line({ h: 170, labels: D.days14.map(d => D.fmtDate(d)), series: [{ name: 'Planned', data: D.liftsB.planned, dash: 1 }, { name: 'Actual', data: D.liftsB.actual }], yMax: 40, yTicks: 4 })
        + `<div class="card-note">${TC02.liftsNow} a day since TC-02 stopped on 09 Dec; Sundays and the 8 Dec rain are the earlier dips.</div>`, { icon: 'crane' });
    } else if (ev.id === 'EV-14' || ev.id === 'EV-04') {
      const e = ev.id === 'EV-14' ? D.get('PH-B') : null;
      hist = e ? UI.card('PH-B utilisation, 14 days', C.bars({ h: 170, labels: D.days14.map(d => D.fmtDate(d)), series: [{ name: 'Utilisation', data: e.utilSeries }], unit: '%' })
        + '<div class="card-note">Load on PH-B rose once TC-02 stopped on 09 Dec and crane loads moved to the hoist.</div>', { icon: 'hoist' })
        : UI.card('PO-214 loads', C.bars({ h: 170, labels: ['Load 1 · 01 Dec', 'Load 2 · 04 Dec', 'Load 3 · 07 Dec'], series: [{ name: 'Planned', data: [12, 12, 18] }, { name: 'Received', data: [12, 12, 0] }], unit: 't' })
          + `<div class="card-note">The largest load was scheduled last, with no buffer on site.</div>`, { icon: 'truck' });
    } else {
      hist = UI.card('Event timeline', UI.vtimeline(ev.timeline.map(t => ({ t: t.t, text: esc(t.text), tone: t.tone === 'crit' ? 'crit' : '' }))), { icon: 'clock' });
    }
    const prevent = x.prevent || ints(ev).map(i => i.text).filter(Boolean).slice(0, 3);
    return `${UI.insight('sparkles', 'violet', `Probable cause (${top[0].weight}%): ${top[0].title}`, `${esc(top[0].text)} This is a probable cause for the investigation to confirm, not a finding.`)}
      ${UI.card('Causal chain', UI.chain(chain.map(c => ({ k: esc(c.k), title: esc(c.title), text: esc(c.text), cls: c.cls }))), { icon: 'net', cls: 'mt mb',
        right: ev.conf ? `<span class="small">Detection confidence <b class="ink">${ev.conf}%</b></span>` : `<span class="small t2">${esc(ev.source.label)}</span>` })}
      <div class="grid g2">
        ${UI.card('Contributing factors', UI.factors(top.map(c => ({ title: c.title, text: c.text, pct: c.weight })))
          + `<div class="card-note mt">Weights are the model's estimate of each factor's share; they add to 100.</div>
          <div class="cxe-pts"><b>What points to each</b>${top.map(c => `<div><span>${esc(c.title)}</span>${U.chips(c.ids, { short: 1 })}</div>`).join('')}</div>`, { icon: 'bars' })}
        ${UI.card('Conditions at the time', UI.kv(cond), { icon: 'cloud' })}
      </div>
      <div class="grid g2">
        ${hist}
        ${UI.card('What would stop it happening again', UI.steps(prevent.map(esc)), { icon: 'shieldcheck', right: tab(ev, 'act', 'Intervention') })}
      </div>`;
  };

  const impact = ({ item: ev }) => {
    const rec = RECOVERY(ev), costs = costRows(ev);
    const actIds = [...new Set([ev.activity].concat(ev.impacts.flatMap(im => im.ids)).filter(id => (D.get(id) || {}).type === 'Activity'))];
    const acts = actIds.map(id => { const a = D.get(id), fc = S().actFc(id) || {}; return { id, a, fc, slip: fc.fcFinish && a.blFinish ? D.days(a.blFinish, fc.fcFinish) : 0 }; });
    const schedule = rec
      ? UI.card('Schedule: if nothing changes, and with the recommended actions', forecastTable() + `<div class="mt">${recoveryWaterfall(200)}</div>`, { icon: 'cal', right: `<a data-go="c-commercial/recovery">Recovery scenarios ${I('chev')}</a>` })
      : UI.card('Schedule effect', ev.impacts.filter(im => ['schedule', 'work'].includes(im.kind)).map(im => `<div class="cxe-imp"><span class="li-ic tone-info">${I('gantt')}</span><div><b>${esc(im.title)}</b><span>${esc(im.text)}</span></div></div>`).join('')
        || `<div class="cxe-imp"><span class="li-ic tone-good">${I('checkc')}</span><div><b>No schedule effect</b><span>${esc(D.get(ev.activity).name)} keeps its forecast finish of ${D.fmtDate((S().actFc(ev.activity) || {}).fcFinish, 'w')}.</span></div></div>`, { icon: 'cal' });
    const costCard = costs.length
      ? UI.card('Cost', UI.table([{ k: 'what', label: 'Item', fmt: (v, r) => `<b class="ink">${esc(v)}</b><div class="small t2">${esc(r.note || '')}</div>` },
        { k: 'cr', label: 'Amount', r: 1, fmt: (v, r) => U.money(v, r.basis) }], costs)
        + `<div class="card-note mt"><b class="ink">Confirmed</b> is certified or committed. <b class="ink">Estimated</b> is forecast exposure, not certified.</div>`, { icon: 'rupee' })
      : UI.card('Safety and compliance exposure', ev.impacts.map(im => `<div class="cxe-imp"><span class="li-ic tone-${im.kind === 'safety' ? 'crit' : 'warn'}">${I(im.kind === 'safety' ? 'helmet' : 'book')}</span><div><b>${esc(im.title)}</b><span>${esc(im.text)}</span></div></div>`).join('')
        + `<div class="card-note mt">No cost is booked against this event. Its weight is in the risk score of ${ev.risks.join(', ')}.</div>`, { icon: 'shield' });
    return `${UI.card('Downstream dependencies', impactGraph(ev) + '<div class="card-note">Click any node for its record. Red-edged nodes are on the critical path or carry a high-severity event.</div>', { icon: 'net', cls: 'mb', right: `<a data-do="graph|${ev.id}">Knowledge graph ${I('chev')}</a>` })}
      <div class="grid g-5-3">${schedule}<div class="col">${costCard}
        ${UI.card('Affected activities', UI.table([{ k: 'id', label: 'Activity', fmt: (v, r) => `<a class="b" data-do="ent|${v}">${esc(r.a.name)}</a><div class="small t2">${v}${r.a.critical ? ' · critical path' : ''}</div>` },
          { k: 'st', label: 'Status', fmt: (v, r) => `${esc(r.a.status)} · ${r.a.pct}%` },
          { k: 'fin', label: 'Finish', r: 1, fmt: (v, r) => `${D.fmtDate(r.fc.fcFinish || r.a.blFinish)}${r.slip > 0 ? `<div class="small cx-od">+${r.slip} d on baseline</div>` : '<div class="small t2">on baseline</div>'}` }],
          acts), { icon: 'gantt' })}</div></div>`;
  };

  const act = ({ item: ev }) => {
    const list = ints(ev), rec = RECOVERY(ev), f = S().forecast();
    const allC = D.recovery.find(o => o.id === 'C').ints.every(id => S().isActive(id));
    const up = list.length ? VQ.cxEsc.to(list[0]) : 'SH-PD';
    const SLA = { critical: '30 minutes', high: '4 hours', medium: '1 working day', low: '3 working days' }[ev.sev];
    const overdue = list.filter(i => S().overdue(i.id)), escd = list.filter(i => VQ.cxEsc.is(i.id));
    return `${rec ? UI.card('How these actions move the forecast', `<div class="grid g-5-3" style="margin:0"><div>${forecastTable()}</div><div>${recoveryWaterfall(220)}
        <div class="row wrap mt" style="gap:8px">${allC ? UI.pill('Option C actions all under way', 'good', 'check')
          : `<button class="btn sm primary" data-do="option|C">${I('play')}Start the recommended option C actions</button>`}<span class="small t2">${f.recovered} of ${D.l12.recoverCap} days recovered now</span></div></div></div>`,
        { icon: 'trend', cls: 'mb' }) : ''}
      <div class="grid g-3-1"><div>
        ${UI.card(`Interventions for ${ev.id} · ${list.filter(i => ['Completed', 'Verified'].includes(i.status)).length} of ${list.length} done`,
          `<div class="cxe-ints">${list.map(i => intCard(i, ev)).join('')}</div>`, { icon: 'flag', right: `<a data-go="c-risks/interventions">All interventions ${I('chev')}</a>` })}
      </div><div class="col">
        ${UI.card('Escalation', `<div class="cxe-esc"><div class="st"><span>1 · Action owner</span><b>${esc(S().who(list[0] ? list[0].owner : ev.responsible[0]))}</b></div>
          <div class="st"><span>2 · If overdue</span><b>${esc(S().who(up))}</b></div>${up !== 'SH-PD' ? `<div class="st"><span>3 · Then</span><b>Project Director</b></div>` : ''}</div>
          <div class="card-note mt">A ${ev.sev} event escalates when an action is overdue by ${SLA}. ${overdue.length ? `<b class="cx-od">${overdue.length} overdue now:</b> ${overdue.map(i => i.id).join(', ')}.` : 'Nothing is overdue now.'}
          ${escd.length ? ` Escalated: ${escd.map(i => `${i.id} to the ${esc(S().who(VQ.cxEsc.all()[i.id].to))} at ${esc(VQ.cxEsc.all()[i.id].t.slice(-5))}`).join('; ')}.` : ''}</div>`, { icon: 'mega' })}
        ${UI.card('Responsible', ev.responsible.map(id => { const s = D.stakeholder(id); return `<div class="cxe-imp"><span class="li-ic tone-info">${I('user')}</span><div><b>${U.link(id, esc(s.name))}</b>
          <span>${list.filter(i => i.owner === id).length} action${list.filter(i => i.owner === id).length === 1 ? '' : 's'} owned${s.approves ? ` · approves: ${esc(s.approves.toLowerCase())}` : ''}</span></div></div>`; }).join('')
          + `<div class="mt">${U.chips(ev.contractors)}</div>`, { icon: 'users' })}
        ${UI.card('Requirement', `<div style="font-size:12.5px">${esc(ev.requirement.text)}</div><div class="mt">${U.chips(ev.requirement.ids, { short: 1 })}</div>`, { icon: 'book' })}
      </div></div>`;
  };

  /* closure photo suggestions per kind (the event's own frames come first in the side panel) */
  const AFTER = { Safety: ['cx-guardrail.jpg', 'cx-harness.jpg', 'cx-scaffold.jpg'], Quality: ['cx-inspection.jpg', 'cx-rebar-closeup.jpg'], Equipment: ['cx-tower-crane.jpg', 'cx-hoist.jpg'],
    Materials: ['cx-rebar-stock.jpg', 'cx-material-yard.jpg'], Schedule: ['cx-concrete-pour.jpg', 'cx-rebar-slab.jpg'], Workforce: ['cx-rebar-crew.jpg'], Engineering: ['cx-mep.jpg', 'cx-drawing.jpg'] };
  const AFTER_BOX = { 'cx-guardrail.jpg': [['rail', 'Guardrail reinstated', '']], 'cx-harness.jpg': [['worker', 'Tied off', ''], ['anchor', 'Anchor', '']], 'cx-inspection.jpg': [['measure', 'Tape check', '']],
    'cx-tower-crane.jpg': [['crane', 'Back in service', '']], 'cx-concrete-pour.jpg': [['pour', 'Pour', '']] };
  const verify = ({ item: ev }) => {
    const list = ints(ev), st = S().eventStatus(ev.id);
    const PRIMARY = { 'EV-01': 'INT-06', 'EV-02': 'INT-08', 'EV-03': 'INT-10', 'EV-04': 'INT-01', 'EV-05': 'INT-13' };
    const main = list.find(i => i.id === PRIMARY[ev.id]) || list.find(i => i.needsEvidence && i.status !== 'Rejected') || list.find(i => i.needsApprovalBy) || list[0];
    const sug = [...new Set((AFTER[main.kind] || []).concat(ev.evidence.map(f => f.file)))].filter(fl => VQ.cxMedia[fl]).slice(0, 3);
    const after = main.closureEvidence
      ? `${U.frame(main.closureEvidence.file, AFTER_BOX[main.closureEvidence.file] || [], { label: 'After · closure photo', time: main.closureEvidence.t, live: false, topRight: main.id })}
         <div class="cxe-cap"><b>${main.id} · attached ${esc(main.closureEvidence.t)}.</b> ${esc((VQ.cxMedia[main.closureEvidence.file] || {}).desc || '')}</div>`
      : `<div class="cxe-ph"><div>${I('clip')}</div><div><b class="ink">No closure photo for ${main.id} yet.</b><br>Attach one to close the loop:</div>
          <div class="opts">${sug.map(fl => `<button data-do="evidence|${main.id}|${fl}" data-tip="${esc((VQ.cxMedia[fl] || {}).desc || fl)}">${U.thumb(fl, fl, true)}<span>${esc(fl.replace(/^cx-|\.jpg$/g, ''))}</span></button>`).join('')}</div>
          <a data-do="evidence|${main.id}">Open the evidence library</a></div>`;
    const checks = list.filter(i => i.status !== 'Rejected').map(i => {
      const miss = S().missing(i.id), done = ['Completed', 'Verified'].includes(i.status), outs = i.outcomeIds.map(o => S().outcome(o));
      const row = (ok, title, sub, btn) => `<div class="cxe-chk"><span class="bx ${ok ? 'ok' : ''}">${ok ? I('check') : ''}</span><div class="tx">${title}${sub ? `<span>${sub}</span>` : ''}</div>${!ok && btn ? btn : ''}</div>`;
      const rows = [row(done, 'Work completed', `${i.status} · ${esc(S().who(i.owner))}`, S().next(i.id).filter(x => x !== 'Rejected').map(x => `<button class="btn sm" data-do="status|${i.id}|${x}">${VERB(x, i.status)}</button>`)[0])];
      if (i.needsEvidence) rows.push(row(!!i.closureEvidence, 'Closure photo attached', i.closureEvidence ? `${esc(i.closureEvidence.file)} · ${esc(i.closureEvidence.t)}` : 'Required before Verified',
        `<button class="btn sm" data-do="evidence|${i.id}">Attach</button>`));
      if (i.needsApprovalBy) {
        const can = ['In progress', 'Completed'].includes(i.status);
        rows.push(row(!!i.approvedBy, `Approval recorded: ${esc(D.stakeholder(i.needsApprovalBy).name)}`,
          i.approvedBy ? `${esc(i.approvedBy.t)}${i.approvedBy.note ? ' · ' + esc(i.approvedBy.note) : ''} (demo record)` : can ? 'The app records the approval; only this role can give it.' : 'Can be recorded once the work is in progress or completed.',
          can ? `<button class="btn sm" data-do="approve|${i.id}">${I('shieldcheck')}Record approval</button>` : ''));
      }
      if (outs.length) rows.push(row(outs.every(o => o.met), 'Outcome at target', outs.map(o => `${esc(D.name(o.id))}: ${esc(U.qty(o.value, o.unit))} of ${esc(U.qty(o.target, o.unit))}`).join(' · ')));
      const canV = S().next(i.id).includes('Verified') && !miss.length;
      return `<div style="padding:8px 0 4px;border-bottom:1px solid var(--line)"><div class="row between" style="gap:8px"><a class="b" data-do="int|${i.id}" style="min-width:0">${i.id} · ${esc(i.title)}</a>
        <span class="row" style="gap:6px;flex:none">${U.statusPill(i.status)}${canV ? `<button class="btn sm primary" data-do="status|${i.id}|Verified">${I('shieldcheck')}Verify</button>` : ''}</span></div>${rows.join('')}</div>`;
    }).join('');
    const total = list.filter(i => i.status !== 'Rejected').length, ver = list.filter(i => i.status === 'Verified').length;
    const approvals = list.filter(i => i.needsApprovalBy);
    const isEor = approvals.some(i => i.needsApprovalBy === 'SH-EOR');
    return `${UI.insight(st === 'Verified' ? 'shieldcheck' : 'clipboard', st === 'Verified' ? 'good' : 'blue', `Verification: ${ver} of ${total} actions verified · event status ${st}`,
        st === 'Verified' ? 'Every action is verified with its evidence and recorded approvals. The event is closed.'
          : `An action is verified once it is completed${list.some(i => i.needsEvidence) ? ', has a closure photo' : ''}${approvals.length ? ' and the authorised role’s approval is recorded' : ''}. The event closes when all of them are.`)}
      <div class="grid g-5-3 mt"><div class="col">
        ${UI.card('Before and after', `<div class="cxe-pair"><div>${frameOf(ev, 0, { label: 'Before · ' + ((D.get(ev.evidence[0].cam) || {}).id || 'reference'), live: false })}${caption(ev, 0)}</div><div>${after}</div></div>`,
          { icon: 'eye', right: main.closureEvidence ? `<a data-do="evidence|${main.id}">Change photo</a>` : '' })}
        ${UI.card('Verification checklist', checks, { icon: 'clipboard' })}
      </div><div class="col">
        ${approvals.length ? UI.card(isEor ? 'Approval to pour and structural acceptance' : 'Approval by the authorised role', [...new Set(approvals.map(i => i.needsApprovalBy))].map(role => {
          const r = D.stakeholder(role), mine = approvals.filter(i => i.needsApprovalBy === role), got = mine.filter(i => i.approvedBy);
          return `<div class="cxe-imp"><span class="li-ic tone-${got.length === mine.length ? 'good' : 'warn'}">${I('shieldcheck')}</span><div><b>${esc(r.name)}</b>
            <span>${r.approves ? `Approves ${esc(r.approves.toLowerCase())}. ` : ''}${mine.map(i => `${i.id}: ${i.approvedBy ? `recorded ${esc(i.approvedBy.t)}` : 'not recorded yet'}`).join(' · ')}</span></div></div>`; }).join('')
          + `<div class="card-note mt">VizionIQ records the approval of the authorised role; it never gives it${isEor ? '. The L12 pour waits for the Engineer of Record’s representative to release hold point ITP-STR-07' : ''}.</div>`, { icon: 'shield' }) : ''}
        ${UI.card('Outcome measures', (ev.outcomes || []).map(o => U.outcomeRow(o)).join('') || '<div class="card-note">No outcome measure is set for this event.</div>', { icon: 'crosshair' })}
      </div></div>`;
  };

  /* =========================================================
     screen
     ========================================================= */
  VQ.screen('c-event', {
    ws: 'construction', rail: 'c-risks', fallback: 'c-risks/register', param: id => ev0(id),
    title: ctx => `${ctx.item.id} · ${esc(ctx.item.title)}`,
    crumbs: ctx => [['Project Command', 'c-home'], ['Risks &amp; Actions', 'c-risks/register'], [`${ctx.item.id} · ${esc(ctx.item.short)}`]],
    tabs: [['overview', 'Overview'], ['evidence', 'Evidence'], ['cause', 'Root cause'], ['impact', 'Impact'], ['act', 'Intervention'], ['verify', 'Verification']],
    head: ({ item: ev, vid }) => {
      const list = D.events, k = list.indexOf(ev), prev = list[k - 1], next = list[k + 1];
      const st = S().eventStatus(ev.id), its = ints(ev), done = its.filter(i => ['Completed', 'Verified'].includes(i.status)).length;
      const od = its.filter(i => S().overdue(i.id)).length;
      const bcls = ev.sev === 'critical' ? '' : ev.sev === 'high' ? 'high' : ev.sev;
      return `<div class="cxe-top"><a data-go="c-risks/register" class="row ink b" style="gap:4px">${I('chevl')}Risk &amp; Intervention Center</a>
          <div class="nav">${prev ? `<a data-go="c-event/${prev.id}/${vid}">${I('chevl')}${prev.id}</a>` : '<span class="off">Previous</span>'}<span>|</span><b class="ink">${k + 1} of ${list.length}</b><span>|</span>
            ${next ? `<a data-go="c-event/${next.id}/${vid}">${next.id}${I('chev')}</a>` : '<span class="off">Next</span>'}</div>
          <div class="btns"><button class="btn ghost sm" data-do="site|${ev.id}">${I('mappin')}Show on site</button><button class="btn ghost sm" data-do="graph|${ev.id}">${I('net')}Knowledge graph</button>
            <button class="btn primary sm" data-go="c-event/${ev.id}/act">${I('flag')}Actions</button></div></div>
        <div class="inc-head"><span class="big-ic ${sevCls(ev.sev)}">${I(D.domainIcon[ev.domain] || 'alert')}</span>
          <div style="min-width:0;flex:1 1 460px"><h1>${esc(ev.title)} ${U.statusPill(st)}</h1>
            <div class="meta">${U.crumb(ev.id)}<i></i><span>Detected ${D.fmtDT(ev.detectedAt, 'w')}</span><i></i><span>${esc(ev.source.label)}</span></div></div>
          <div class="banner cxe-banner ${bcls}">${I('alert')}<div><div class="k">Severity</div><div class="v">${cap(ev.sev)}</div></div>
            <div class="d">${done} of ${its.length} actions done${od ? ` · <b>${od} overdue</b>` : ''}<br>${ev.conf ? `${ev.conf}% detection confidence` : esc(ev.domain) + ' event'} · ${esc(ev.id)}</div></div></div>
        <div class="cxe-life"><b>Lifecycle</b>${U.lifecycle(ev.id)}</div>`;
    },
    views: { overview: { render: overview }, evidence: { render: evidence }, cause: { render: cause }, impact: { render: impact }, act: { render: act }, verify: { render: verify } },
  });
})();

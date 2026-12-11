/* =========================================================
   VizionIQ for Construction · data (VQ.cx)
   One synthetic project, Skyline Business Park, held the way a construction-intelligence platform
   holds it: buildings → levels → floor zones → workfronts; work packages and schedule activities;
   contractors, crews, equipment and materials; drawings, specifications and BIM objects; cameras,
   sensors and observations; events, risks, interventions and outcomes; and a knowledge graph
   (edges) that ties every entity to one of the 34 ontology classes.
   Plain data and pure helpers, no DOM. Live state (intervention status, forecast) is in state.js.
   Fixed facts come from PLAN.md §1; derived numbers are computed here, never retyped.
   ========================================================= */
VQ.cx = (() => {
  const D = {};

  /* ---------- 1. dates: ISO strings ('2026-12-11' or '2026-12-11T09:20'), arithmetic in UTC ---------- */
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const pad = n => String(n).padStart(2, '0');
  const split = iso => { const [d, t] = String(iso).split('T'); const [y, m, dd] = d.split('-').map(Number); return { y, m, d: dd, t: t || '' }; };
  const msOf = iso => { const p = split(iso); return Date.UTC(p.y, p.m - 1, p.d); };
  const isoDay = t => { const x = new Date(t); return `${x.getUTCFullYear()}-${pad(x.getUTCMonth() + 1)}-${pad(x.getUTCDate())}`; };
  D.addDays = (iso, n) => { const p = split(iso); return isoDay(msOf(iso) + n * 864e5) + (p.t ? 'T' + p.t : ''); };
  D.days = (a, b) => Math.round((msOf(b) - msOf(a)) / 864e5);
  /* styles: default '17 Dec' · 'y' '17 Dec 2026' · 'w' 'Thu 17 Dec' · 'wy' 'Thu 17 Dec 2026' · 'm' 'Dec 2026' · 'ms' 'Dec 26' */
  D.fmtDate = (iso, style) => {
    if (!iso) return '';
    const p = split(iso), wd = WD[new Date(msOf(iso)).getUTCDay()], dm = `${pad(p.d)} ${MON[p.m - 1]}`;
    if (style === 'y') return `${dm} ${p.y}`;
    if (style === 'w') return `${wd} ${dm}`;
    if (style === 'wy') return `${wd} ${dm} ${p.y}`;
    if (style === 'm') return `${MON[p.m - 1]} ${p.y}`;
    if (style === 'ms') return `${MON[p.m - 1]} ${String(p.y).slice(2)}`;
    return dm;
  };
  D.fmtTime = iso => split(iso).t.slice(0, 5);
  D.fmtDT = (iso, style) => `${D.fmtDate(iso, style)} ${D.fmtTime(iso)}`.trim();
  D.img = file => `assets/img/${file}`;

  D.now = {
    iso: '2026-12-11T09:20', date: '2026-12-11', day: 'Fri, 11 Dec 2026', time: '09:20 AM', weekIdx: 11,
    weather: { cond: 'Partly cloudy', icon: 'cloud', tempC: 24, windKmh: 9, windDir: 'E' },
  };

  /* ---------- 2. ontology: 34 classes, 13 relations ---------- */
  const cls = (label, icon, color, group) => ({ label, icon, color, group });
  D.ontology = {
    classes: {
      Enterprise: cls('Enterprise', 'org', '#0d3170', 'Organisation'),
      Project: cls('Project', 'briefcase', '#1565d8', 'Organisation'),
      Site: cls('Construction Site', 'map', '#2a78d6', 'Spatial'),
      Building: cls('Building', 'building', '#12428f', 'Spatial'),
      Floor: cls('Floor', 'slab', '#3f7fd9', 'Spatial'),
      Zone: cls('Zone', 'mappin', '#5b9bea', 'Spatial'),
      Workfront: cls('Workfront', 'hardhat', '#0a84c6', 'Spatial'),
      WorkPackage: cls('Work Package', 'clipboard', '#6a4fd0', 'Schedule'),
      Activity: cls('Construction Activity', 'gantt', '#7d5fe0', 'Schedule'),
      Milestone: cls('Milestone', 'diamond', '#9b59b6', 'Schedule'),
      Schedule: cls('Schedule', 'cal', '#4a3aa7', 'Schedule'),
      Dependency: cls('Dependency', 'link', '#8e7cc3', 'Schedule'),
      Contractor: cls('Contractor', 'factory', '#0f7c8c', 'Organisation'),
      Subcontractor: cls('Subcontractor', 'wrench', '#1b9aaa', 'Organisation'),
      Workforce: cls('Workforce', 'users', '#2bb3a3', 'Resources'),
      Equipment: cls('Equipment', 'crane', '#d97b00', 'Resources'),
      Material: cls('Material', 'box', '#b8860b', 'Resources'),
      Supplier: cls('Supplier', 'truck', '#a0661c', 'Resources'),
      Drawing: cls('Engineering Drawing', 'file', '#3949ab', 'Engineering'),
      BIMObject: cls('BIM Object', 'hex', '#5c6bc0', 'Engineering'),
      Specification: cls('Specification', 'book', '#283593', 'Engineering'),
      Camera: cls('Camera', 'camera', '#00838f', 'Sensing'),
      Sensor: cls('Sensor', 'wifi', '#0097a7', 'Sensing'),
      Observation: cls('Observation', 'eye', '#26a69a', 'Sensing'),
      Inspection: cls('Inspection', 'checkc', '#00897b', 'Sensing'),
      Event: cls('Event', 'alert', '#d8342f', 'Findings'),
      Deviation: cls('Deviation', 'ruler', '#ec6a2c', 'Findings'),
      Hazard: cls('Hazard', 'cone', '#c62828', 'Findings'),
      Defect: cls('Defect', 'octagon', '#ad1457', 'Findings'),
      Risk: cls('Risk', 'gauge', '#e65100', 'Findings'),
      Cost: cls('Cost', 'rupee', '#2e7d32', 'Response'),
      Intervention: cls('Intervention', 'flag', '#1baf7a', 'Response'),
      Stakeholder: cls('Responsible Stakeholder', 'user', '#4a5d7e', 'Organisation'),
      Outcome: cls('Outcome', 'crosshair', '#0ca30c', 'Response'),
    },
    relations: ['belongs to', 'located within', 'assigned to', 'responsible for', 'depends on', 'requires', 'consumes', 'observed by',
      'deviates from', 'contributes to', 'impacts', 'mitigated by', 'verified by'],
    /* how an edge reads from its target's side */
    inverse: {
      'belongs to': 'has', 'located within': 'contains', 'assigned to': 'has assigned', 'responsible for': 'responsibility of',
      'depends on': 'needed by', requires: 'required by', consumes: 'consumed by', 'observed by': 'observes',
      'deviates from': 'deviated from by', 'contributes to': 'contributed to by', impacts: 'impacted by', 'mitigated by': 'mitigates',
      'verified by': 'verifies',
    },
  };

  /* ---------- 3. enterprise, project, site, site-plan zones ---------- */
  D.enterprise = { id: 'ENT-MER', type: 'Enterprise', name: 'Meridian Infra Projects · building portfolio', short: 'Meridian portfolio', hq: 'Bengaluru' };

  D.project = {
    id: 'PRJ-SBP', key: 'sbp', type: 'Project', name: 'Skyline Business Park', city: 'Bengaluru', locality: 'Whitefield',
    kind: 'Grade-A office campus · 3 towers on a shared podium', client: 'Skyline Realty Developers', contractor: 'CO-MER',
    pmc: 'Vantage Project Consultants', start: '2025-03-02', baseline: '2027-06-30', bacCr: 860, parent: 'ENT-MER',
    /* critical-path prolongation cost and the slip already carried in the forecast (PLAN §1) */
    delayLakhPerDay: 42,
    delaySplit: [['Site overheads and supervision', 16], ['Crane and hoist hire', 9], ['PMC and consultants', 5], ['Material and labour escalation', 12]],
    priorSlipDays: 12,
    priorSlip: [
      { days: 5, title: 'Monsoon, Aug–Sep 2026', text: 'Rain lost installation days on the Tower A facade and pushed the facade crew’s move to Tower B.' },
      { days: 7, title: 'Tower A facade unit lead time', text: 'Glazetech’s unit fabrication slot for Tower B moved back after the Tower A units arrived late.' },
    ],
    img: 'cx-hero.jpg',
  };
  D.delayCr = D.project.delayLakhPerDay / 100; /* ₹0.42 cr per critical-path day */

  D.site = { id: 'SITE-SBP', type: 'Site', name: 'Skyline Business Park site', area: '6.2 ha', parent: 'PRJ-SBP', img: 'cx-site-aerial.jpg',
    address: 'ITPL Main Road, Whitefield, Bengaluru' };

  /* site-plan zones: keys are VQ.Site.Z keys (PLAN §9) */
  D.zones = [
    ['twA', 'Tower A footprint', 'North-west'], ['twB', 'Tower B footprint', 'North-centre'], ['twC', 'Tower C footprint', 'North-east'],
    ['podium', 'Podium and basements B1–B2', 'Under all three towers'], ['ramp', 'Basement ramp', 'South of the podium'],
    ['gate1', 'Gate 1 · main entry', 'South-west'], ['gate2', 'Gate 2 · logistics', 'South-east'],
    ['yard1', 'Yard 1 · rebar and steel', 'Cut-and-bend yard'], ['yard2', 'Yard 2 · cement, blocks, formwork', 'Covered store and laydown'],
    ['rmc', 'RMC unloading and pump bay', 'Concrete pump CP-01 stands here'], ['office', 'Site offices', 'Meridian, PMC and client offices'],
    ['welfare', 'Labour welfare block', 'Canteen, first aid, rest area'], ['power', 'DG sets and substation', '2 × 1,010 kVA DG, 11 kV substation'],
    ['stp', 'STP and utilities trench', 'Sewage treatment plant'], ['haul', 'Haul road', 'Gate 2 to the yards and pump bay'],
  ].map(([key, name, note]) => ({ id: 'Z-' + key, type: 'Zone', kind: 'site', key, name, note, parent: 'SITE-SBP' }));

  /* ---------- 4. buildings, levels, floor zones, workfronts ---------- */
  D.buildings = [
    { id: 'BLD-A', bid: 'A', type: 'Building', name: 'Tower A', levelsLabel: 'G+21', lo: 0, hi: 21, budgetCr: 300, actual: 81, planned: 83, zone: 'twA',
      stage: 'Structure topped out 14 Oct 2026; MEP, facade and finishes', crane: 'TC-01', hoist: 'PH-A', img: 'cx-tower-a.jpg', manager: 'SH-CM-A' },
    { id: 'BLD-B', bid: 'B', type: 'Building', name: 'Tower B', levelsLabel: 'G+18', lo: 0, hi: 18, budgetCr: 250, actual: 54, planned: 62, zone: 'twB',
      stage: 'RCC frame: L11 slab poured 26 Nov; L12 slab in progress', crane: 'TC-02', hoist: 'PH-B', img: 'cx-tower-b.jpg', manager: 'SH-CM-B' },
    { id: 'BLD-C', bid: 'C', type: 'Building', name: 'Tower C', levelsLabel: 'G+16', lo: 0, hi: 16, budgetCr: 220, actual: 49, planned: 48, zone: 'twC',
      stage: 'RCC frame: L9 slab poured 07 Dec; slightly ahead', crane: 'TC-03', hoist: 'PH-C', img: 'cx-tower-c.jpg', manager: 'SH-CM-C' },
    { id: 'BLD-P', bid: 'P', type: 'Building', name: 'Podium & infrastructure', levelsLabel: 'B2–L0', lo: -2, hi: 0, budgetCr: 90, actual: 71, planned: 74,
      zone: 'podium', stage: 'Basement structure complete; MEP, STP, substation, roads', crane: null, hoist: null, img: 'cx-basement.jpg', manager: 'SH-CM-P' },
  ];
  D.buildings.forEach(b => { b.parent = 'SITE-SBP'; });
  D.bld = bid => D.buildings.find(b => b.bid === bid);

  /* project progress is the budget-weighted mean of the buildings (rounded to 0.1) */
  const wmean = (rows, k) => Math.round(rows.reduce((s, b) => s + b.budgetCr * b[k], 0) / rows.reduce((s, b) => s + b.budgetCr, 0) * 10) / 10;
  D.project.actual = wmean(D.buildings, 'actual');
  D.project.planned = wmean(D.buildings, 'planned');

  D.levelId = (bid, n) => bid === 'P' ? (n < 0 ? 'LV-PB' + (-n) : 'LV-P' + n) : `LV-${bid}${n}`;
  D.levelLabel = (bid, n) => bid === 'P' ? (n < 0 ? 'B' + (-n) : 'L0') : 'L' + n;

  /* slab pour dates (actual) and baseline dates per level. Tower B ran up to 12 days ahead of the baseline
     in October; 9.5-day cycles since L8 (plan: 7) used that buffer, and L12 is now 3 days late. */
  const POURS = {
    A: { actual: n => D.addDays('2026-10-05', -9 * (21 - n)), baseline: n => D.addDays('2026-09-22', -8 * (21 - n)) },
    B: {
      actual: { 0: '2026-08-10', 1: '2026-08-24', 2: '2026-09-07', 3: '2026-09-15', 4: '2026-09-22', 5: '2026-10-01', 6: '2026-10-10',
        7: '2026-10-19', 8: '2026-10-29', 9: '2026-11-07', 10: '2026-11-17', 11: '2026-11-26' },
      baseline: n => n >= 8 ? D.addDays('2026-12-08', 7 * (n - 12)) : D.addDays('2026-11-10', -10 * (8 - n)),
    },
    C: {
      actual: { 0: '2026-09-05', 1: '2026-09-17', 2: '2026-09-28', 3: '2026-10-08', 4: '2026-10-18', 5: '2026-10-28', 6: '2026-11-07',
        7: '2026-11-17', 8: '2026-11-27', 9: '2026-12-07' },
      baseline: n => D.addDays('2026-12-08', 10 * (n - 9)),
    },
    P: { actual: { '-2': '2026-02-14', '-1': '2026-04-06', 0: '2026-06-12' }, baseline: n => ({ '-2': '2026-02-20', '-1': '2026-04-10', 0: '2026-06-05' })[n] },
  };
  const pourActual = (bid, n) => { const a = POURS[bid].actual; return typeof a === 'function' ? a(n) : (a[n] || null); };

  /* per-level package completion (structure, MEP, facade, finishes) as of today */
  const LEVEL_PCT = {
    A: n => ({ structure: 100, mep: n <= 10 ? 90 : n <= 15 ? 70 : n <= 18 ? 50 : 30,
      facade: n <= 14 ? 100 : n === 15 ? 80 : n === 16 ? 60 : n === 17 ? 40 : n === 18 ? 20 : 0,
      finishes: n <= 6 ? 85 : n <= 10 ? 70 : n <= 14 ? 50 : 20 }),
    B: n => ({ structure: n <= 11 ? 100 : n === 12 ? 62 : 0, mep: n <= 3 ? 60 : n <= 7 ? 45 : n <= 11 ? 15 : 0, facade: 0,
      finishes: n <= 4 ? 70 : n <= 8 ? 40 : n <= 11 ? 10 : 0 }),
    C: n => ({ structure: n <= 9 ? 100 : n === 10 ? 25 : 0, mep: n <= 3 ? 40 : n <= 6 ? 15 : 0, facade: 0, finishes: n <= 3 ? 30 : 0 }),
    P: n => ({ structure: 100, mep: n === -2 ? 70 : n === -1 ? 55 : 40, facade: 0, finishes: n === -2 ? 50 : n === -1 ? 45 : 40 }),
  };
  const levelStatus = (bid, n, p) => {
    if (bid === 'B' && n === 12) return 'Delayed';
    if (p.structure > 0 && p.structure < 100) return 'Frame in progress';
    if (p.structure === 0) return 'Not started';
    return p.finishes >= 80 ? 'Fit-out advanced' : p.mep > 0 || p.finishes > 0 ? 'Fit-out' : 'Frame complete';
  };
  D._levels = {};
  D.buildings.forEach(b => {
    const rows = [];
    for (let n = b.lo; n <= b.hi; n++) {
      const p = LEVEL_PCT[b.bid](n);
      rows.push({ id: D.levelId(b.bid, n), type: 'Floor', bid: b.bid, n, label: D.levelLabel(b.bid, n), name: `${b.name} ${D.levelLabel(b.bid, n)}`,
        parent: b.id, status: levelStatus(b.bid, n, p), ...p, plannedBy: POURS[b.bid].baseline(n) || null, actualOn: p.structure === 100 ? pourActual(b.bid, n) : null });
    }
    D._levels[b.bid] = rows;
  });
  D.level = (bid, n) => (D._levels[bid] || []).find(l => l.n === +n);

  /* floor zones (PLAN §1 grid: columns A–F west→east, rows 1–7 north→south) on the levels with live work */
  const FZ_GRID = { N: 'A–F × 1–3', S: 'A–F × 5–7', E: 'E–F × 4', W: 'A–B × 4', Core: 'C–D × 4–5' };
  const FZ_NAME = { N: 'North', S: 'South', E: 'East', W: 'West', Core: 'Core' };
  D.floorZones = [];
  [['B', 10], ['B', 11], ['B', 12], ['B', 13], ['C', 8], ['C', 9], ['C', 10], ['A', 14], ['A', 16], ['P', -1], ['P', 0]].forEach(([bid, n]) => {
    Object.keys(FZ_GRID).forEach(z => D.floorZones.push({
      id: D.levelId(bid, n).replace('LV-', 'FZ-') + '-' + z, type: 'Zone', kind: 'floor', bid, level: n, z, grid: FZ_GRID[z],
      name: `${D.bld(bid).name} ${D.levelLabel(bid, n)} · ${FZ_NAME[z]}`, parent: D.levelId(bid, n),
    }));
  });
  D.fzId = (bid, n, z) => D.levelId(bid, n).replace('LV-', 'FZ-') + '-' + z;

  const wf = (id, name, bid, level, z, parent, o) => ({ id, type: 'Workfront', name, bid, level, z, parent, ...o });
  D.workfronts = [
    wf('WF-B12-N', 'Tower B L12 north workfront', 'B', 12, 'N', 'FZ-B12-N', { grid: 'A–F × 1–3', activity: 'ACT-B12-SLAB', crane: 'TC-01',
      status: 'Edge work stopped 08:58', note: 'Top-mat fixing along grid line 1. Within TC-01’s reach.' }),
    wf('WF-B12-S', 'Tower B L12 south workfront', 'B', 12, 'S', 'FZ-B12-S', { grid: 'A–F × 5–7', activity: 'ACT-B12-SLAB', crane: 'TC-02',
      status: 'Waiting for steel and lifts', note: 'Bottom mat complete; top mat not started. Served by TC-02, which is down.' }),
    wf('WF-B13-COL', 'Tower B L13 columns and core', 'B', 13, 'Core', 'FZ-B13-Core', { activity: 'ACT-B13-COL', crane: 'TC-02',
      status: 'Cages prefabricated in Yard 1', note: 'Starts on the L12 deck once the slab is poured.' }),
    wf('WF-B-LOW', 'Tower B L1–L9 MEP and blockwork', 'B', null, null, 'BLD-B', { activity: 'ACT-B-MEPL', status: 'Working',
      note: 'Riser material moves by hoist PH-B while TC-02 is down.' }),
    wf('WF-C9-DECK', 'Tower C L9 deck', 'C', 9, 'N', 'FZ-C9-N', { activity: 'ACT-C10-SLAB', crane: 'TC-03', status: 'Curing; L10 props going up',
      note: 'Maturity sensors in the slab; stripping when the estimate passes 28 MPa.' }),
    wf('WF-C10', 'Tower C L10 slab', 'C', 10, 'Core', 'FZ-C10-Core', { activity: 'ACT-C10-SLAB', crane: 'TC-03', status: 'Formwork 30%' }),
    wf('WF-C8-COL', 'Tower C L8 columns', 'C', 8, 'S', 'FZ-C8-S', { activity: 'ACT-C8-REP', crane: 'TC-03', status: 'Repair pending (NCR-031)' }),
    wf('WF-A14-FIN', 'Tower A L14 finishes', 'A', 14, 'Core', 'FZ-A14-Core', { activity: 'ACT-A14-FIN', status: 'Working' }),
    wf('WF-A16-MEP', 'Tower A L16 ceiling services', 'A', 16, 'E', 'FZ-A16-E', { activity: 'ACT-A16-MEP', status: 'On hold at beam B-16-07' }),
    wf('WF-A-FCD', 'Tower A facade L15–L21', 'A', null, null, 'BLD-A', { activity: 'ACT-A-FCD', crane: 'TC-01', status: 'Working' }),
    wf('WF-P-RAMP', 'Basement ramp utilities trench', 'P', -1, null, 'Z-ramp', { activity: 'ACT-P-RAMP', status: 'Trenching with EX-07' }),
    wf('WF-P-B1', 'B1 plant room MEP', 'P', -1, 'E', 'FZ-PB1-E', { activity: 'ACT-P-B1MEP', status: 'Hot work suspended 08:10' }),
    wf('WF-P-EXT', 'Roads, STP and substation', 'P', 0, null, 'Z-stp', { activity: 'ACT-P-STP', status: 'Working' }),
    wf('WF-Y1-BBS', 'Rebar cut-and-bend yard', null, null, null, 'Z-yard1', { activity: 'ACT-B12-SLAB', status: 'Short of T16 bars' }),
  ];

  /* ---------- 5. work packages: budget-weighted completion rolls up to each building (checked) ---------- */
  const wp = (id, bid, kind, budgetCr, pct, plannedPct, contractors) => ({ id, type: 'WorkPackage', bid, kind, name: `${D.bld(bid).name} · ${kind}`,
    budgetCr, pct, plannedPct, contractors, parent: 'BLD-' + bid });
  D.packages = [
    wp('WP-A-STR', 'A', 'Structure', 105, 100, 100, ['CO-MER']), wp('WP-A-MEP', 'A', 'MEP', 75, 72, 74, ['SC-KIN']),
    wp('WP-A-FCD', 'A', 'Facade', 60, 75, 80, ['SC-GLZ']), wp('WP-A-FIN', 'A', 'Finishes', 60, 65, 67.5, ['SC-STN']),
    wp('WP-B-STR', 'B', 'Structure', 110, 85, 86, ['SC-APEX', 'SC-IRON']), wp('WP-B-MEP', 'B', 'MEP', 60, 40, 55, ['SC-KIN']),
    wp('WP-B-FCD', 'B', 'Facade', 40, 5, 20, ['SC-GLZ']), wp('WP-B-FIN', 'B', 'Finishes', 40, 38.75, 48.5, ['CO-MER']),
    wp('WP-C-STR', 'C', 'Structure', 100, 72, 70, ['SC-APEX', 'SC-IRON']), wp('WP-C-MEP', 'C', 'MEP', 50, 42.2, 41.8, ['SC-KIN']),
    wp('WP-C-FCD', 'C', 'Facade', 35, 12, 12, ['SC-GLZ']), wp('WP-C-FIN', 'C', 'Finishes', 35, 30, 30, ['CO-MER']),
    wp('WP-P-STR', 'P', 'Structure', 40, 100, 100, ['CO-MER']), wp('WP-P-MEP', 'P', 'MEP and utilities', 25, 52, 56, ['SC-KIN']),
    wp('WP-P-INF', 'P', 'Infrastructure', 15, 42, 50, ['CO-MER']), wp('WP-P-FIN', 'P', 'Finishes', 10, 46, 51, ['CO-MER']),
  ];

  /* ---------- 6. schedule: activities, milestones, master programme ---------- */
  D.schedule = [
    { id: 'SCH-MASTER', type: 'Schedule', name: 'Master programme Rev 7', kind: 'Baseline programme', baselineSet: '2025-03-02', dataDate: '2026-12-11',
      source: 'Primavera P6, synced 11 Dec 06:00', parent: 'PRJ-SBP' },
    { id: 'SCH-LA3W', type: 'Schedule', name: '3-week look-ahead, 14 Dec – 03 Jan', kind: 'Look-ahead', dataDate: '2026-12-11',
      source: 'Weekly coordination meeting, Thu 10 Dec', parent: 'SCH-MASTER' },
  ];

  /* L12 scenario constants (PLAN §1). The live values (with interventions) are computed in state.js */
  D.l12 = {
    act: 'ACT-B12-SLAB', baselinePour: '2026-12-08', doNothingPour: '2026-12-17', slipDays: 9, cyclePlan: 7, cycleActual: 9.5,
    northPour: '2026-12-13', recoverCap: 6, pourGainCap: 2,
  };
  /* chain: frame = moves with the L12 slip; facade = start moves with L12, finish also carries the 12 earlier days; tail = both */
  const act = (id, name, bid, level, pkg, bl, fc, pct, preds, o) => ({ id, type: 'Activity', name, bid, level, pkg, blStart: bl[0], blFinish: bl[1],
    fcStart: fc ? fc[0] : null, fcFinish: fc ? fc[1] : null, pct, preds: preds || [], critical: false, parent: pkg, ...o });
  D.activities = [
    act('ACT-B10-SLAB', 'Tower B L10 frame and slab', 'B', 10, 'WP-B-STR', ['2026-11-18', '2026-11-24'], ['2026-11-08', '2026-11-17'], 100, [], { status: 'Complete' }),
    act('ACT-B11-SLAB', 'Tower B L11 frame and slab', 'B', 11, 'WP-B-STR', ['2026-11-25', '2026-12-01'], ['2026-11-18', '2026-11-26'], 100, ['ACT-B10-SLAB'], { status: 'Complete' }),
    act('ACT-B12-SLAB', 'Tower B L12 slab', 'B', 12, 'WP-B-STR', ['2026-12-02', '2026-12-08'], ['2026-11-27', '2026-12-17'], 62, ['ACT-B11-SLAB'], {
      status: 'Delayed', critical: true, chain: 'l12', wf: 'WF-B12-N', crew: 'CREW-B12-RF', drawing: 'S-B-12-042', holdPoint: 'ITP-STR-07',
      steps: [
        { name: 'Columns and core walls', pct: 100, done: '2026-11-30' }, { name: 'Formwork and props', pct: 100, done: '2026-12-04' },
        { name: 'Bottom mat', pct: 100, done: '2026-12-07' }, { name: 'Embeds and sleeves', pct: 80 },
        { name: 'Top mat (needs 11 t from PO-214)', pct: 35 }, { name: 'Pre-pour hold point ITP-STR-07', pct: 0 }, { name: 'Pour (210 m³ M40)', pct: 0 },
      ] }),
    act('ACT-B13-COL', 'Tower B L13 column cages and core walls', 'B', 13, 'WP-B-STR', ['2026-12-09', '2026-12-11'], null, 0, ['ACT-B12-SLAB'],
      { status: 'Not started', critical: true, chain: 'frame', wf: 'WF-B13-COL', crew: 'CREW-B13-COL', drawing: 'S-B-13-050' }),
    act('ACT-B13-SLAB', 'Tower B L13 slab', 'B', 13, 'WP-B-STR', ['2026-12-12', '2026-12-15'], null, 0, ['ACT-B13-COL'], { status: 'Not started', critical: true, chain: 'frame' }),
  ];
  [14, 15, 16, 17, 18].forEach(n => {
    const s = D.addDays('2026-12-16', 7 * (n - 14));
    D.activities.push(act(`ACT-B${n}-SLAB`, `Tower B L${n} frame and slab`, 'B', n, 'WP-B-STR', [s, D.addDays(s, 6)], null, 0,
      [n === 14 ? 'ACT-B13-SLAB' : `ACT-B${n - 1}-SLAB`], { status: 'Not started', critical: true, chain: 'frame' }));
  });
  D.activities.push(
    act('ACT-B-ROOF', 'Tower B roof slab, lift machine room, topping out', 'B', 18, 'WP-B-STR', ['2027-01-20', '2027-01-26'], null, 0, ['ACT-B18-SLAB'],
      { status: 'Not started', critical: true, chain: 'frame' }),
    act('ACT-B-FCD', 'Tower B unitised facade', 'B', null, 'WP-B-FCD', ['2027-01-27', '2027-04-15'], null, 0, ['ACT-B-ROOF'],
      { status: 'Not started', critical: true, chain: 'facade', note: 'Forecast carries 12 days from unit batches arriving later (monsoon, Tower A lead time).' }),
    act('ACT-B-FIN', 'Tower B upper floors: MEP final fix and finishes', 'B', null, 'WP-B-FIN', ['2027-04-16', '2027-05-31'], null, 0, ['ACT-B-FCD'],
      { status: 'Not started', critical: true, chain: 'tail' }),
    act('ACT-TC', 'Testing and commissioning, all buildings', null, null, 'WP-P-MEP', ['2027-06-01', '2027-06-20'], null, 0, ['ACT-B-FIN'],
      { status: 'Not started', critical: true, chain: 'tail' }),
    act('ACT-HO', 'Snagging, occupancy certificate and handover', null, null, 'WP-P-FIN', ['2027-06-21', '2027-06-30'], null, 0, ['ACT-TC'],
      { status: 'Not started', critical: true, chain: 'tail' }),
    act('ACT-B-MEPL', 'Tower B MEP rough-in L1–L9', 'B', null, 'WP-B-MEP', ['2026-10-01', '2027-02-28'], ['2026-10-06', '2027-03-15'], 40, [], { status: 'In progress', wf: 'WF-B-LOW' }),
    act('ACT-B-BLK', 'Tower B blockwork L1–L11', 'B', null, 'WP-B-FIN', ['2026-10-15', '2027-01-31'], ['2026-10-20', '2027-02-10'], 45, [], { status: 'In progress', wf: 'WF-B-LOW' }),
    act('ACT-A-ROOF', 'Tower A roof slab and topping out', 'A', 21, 'WP-A-STR', ['2026-09-24', '2026-09-30'], ['2026-10-06', '2026-10-14'], 100, [], { status: 'Complete' }),
    act('ACT-A-FCD', 'Tower A unitised facade', 'A', null, 'WP-A-FCD', ['2026-07-01', '2027-01-15'], ['2026-07-06', '2027-01-22'], 75, [], { status: 'In progress', wf: 'WF-A-FCD' }),
    act('ACT-A-MEP', 'Tower A MEP rough-in and risers', 'A', null, 'WP-A-MEP', ['2026-06-01', '2027-02-28'], ['2026-06-01', '2027-03-05'], 72, [], { status: 'In progress' }),
    act('ACT-A16-MEP', 'Tower A L16 ceiling services', 'A', 16, 'WP-A-MEP', ['2026-12-07', '2026-12-18'], ['2026-12-07', '2026-12-23'], 40, [], { status: 'On hold', wf: 'WF-A16-MEP' }),
    act('ACT-A-FIN', 'Tower A finishes L1–L21', 'A', null, 'WP-A-FIN', ['2026-09-01', '2027-04-30'], ['2026-09-08', '2027-05-06'], 65, [], { status: 'In progress' }),
    act('ACT-A14-FIN', 'Tower A L14 flooring and partitions', 'A', 14, 'WP-A-FIN', ['2026-11-30', '2026-12-19'], ['2026-11-30', '2026-12-21'], 50, [], { status: 'In progress', wf: 'WF-A14-FIN' }),
    act('ACT-C9-SLAB', 'Tower C L9 frame and slab', 'C', 9, 'WP-C-STR', ['2026-11-29', '2026-12-08'], ['2026-11-28', '2026-12-07'], 100, [], { status: 'Complete' }),
    act('ACT-C10-SLAB', 'Tower C L10 frame and slab', 'C', 10, 'WP-C-STR', ['2026-12-09', '2026-12-18'], ['2026-12-08', '2026-12-17'], 25, ['ACT-C9-SLAB'],
      { status: 'In progress', wf: 'WF-C10', note: 'Bottom mat needs 2 t from PO-214; about 8 days of float.' }),
    act('ACT-C8-REP', 'Tower C column C-07 repair (NCR-031)', 'C', 8, 'WP-C-STR', ['2026-12-11', '2026-12-14'], ['2026-12-11', '2026-12-14'], 0, [], { status: 'Not started', wf: 'WF-C8-COL' }),
    act('ACT-C-FRAME', 'Tower C frame L11–L16 and roof', 'C', null, 'WP-C-STR', ['2026-12-19', '2027-02-26'], ['2026-12-18', '2027-02-25'], 0, ['ACT-C10-SLAB'], { status: 'Not started' }),
    act('ACT-C-MEP', 'Tower C MEP rough-in L1–L6', 'C', null, 'WP-C-MEP', ['2026-11-01', '2027-03-31'], ['2026-11-01', '2027-03-31'], 30, [], { status: 'In progress' }),
    act('ACT-P-B1MEP', 'B1 plant room: chillers, pumps, fire', 'P', -1, 'WP-P-MEP', ['2026-10-01', '2027-01-31'], ['2026-10-05', '2027-02-10'], 55, [], { status: 'In progress', wf: 'WF-P-B1' }),
    act('ACT-P-RAMP', 'Basement ramp utilities trench', 'P', -1, 'WP-P-INF', ['2026-11-23', '2026-12-18'], ['2026-11-25', '2026-12-20'], 60, [], { status: 'In progress', wf: 'WF-P-RAMP' }),
    act('ACT-P-SUB', 'Substation and DG yard', 'P', 0, 'WP-P-INF', ['2026-10-15', '2027-02-28'], ['2026-10-20', '2027-03-05'], 45, [], { status: 'In progress' }),
    act('ACT-P-STP', 'STP and storm-water drains', 'P', 0, 'WP-P-INF', ['2026-11-01', '2027-03-31'], ['2026-11-04', '2027-04-06'], 40, [], { status: 'In progress', wf: 'WF-P-EXT' }),
    act('ACT-P-ROAD', 'Internal roads and hardscape', 'P', 0, 'WP-P-INF', ['2026-12-01', '2027-05-31'], ['2026-12-03', '2027-06-05'], 8, [], { status: 'In progress' }),
  );
  /* "if nothing changes" forecast for the chained activities (state.js recomputes these live) */
  D.chainShift = (chain, slip) => chain === 'frame' ? [slip, slip] : chain === 'facade' ? [slip, slip + D.project.priorSlipDays]
    : chain === 'tail' ? [slip + D.project.priorSlipDays, slip + D.project.priorSlipDays] : [0, 0];
  D.activities.forEach(a => {
    if (a.chain && a.chain !== 'l12') { const [s, f] = D.chainShift(a.chain, D.l12.slipDays); a.fcStart = D.addDays(a.blStart, s); a.fcFinish = D.addDays(a.blFinish, f); }
  });
  /* L13 columns need the L12 deck: they cannot start before the day after the pour */
  const b13 = D.activities.find(a => a.id === 'ACT-B13-COL');
  if (b13.fcStart <= D.l12.doNothingPour) b13.fcStart = D.addDays(D.l12.doNothingPour, 1);

  const ms = (id, name, bl, fc, o) => ({ id, type: 'Milestone', name, bl, fc, parent: 'SCH-MASTER', ...o });
  D.milestones = [
    ms('MS-A-TOP', 'Tower A topped out', '2026-09-30', '2026-10-14', { actual: '2026-10-14', status: 'Achieved', bid: 'A', activity: 'ACT-A-ROOF' }),
    ms('MS-B12', 'Tower B L12 slab cast', D.l12.baselinePour, D.l12.doNothingPour, { status: 'At risk', bid: 'B', activity: 'ACT-B12-SLAB', critical: true, chain: 'l12' }),
    ms('MS-A-FCD', 'Tower A facade closed', '2027-01-15', '2027-01-22', { status: 'Watch', bid: 'A', activity: 'ACT-A-FCD' }),
    ms('MS-B-TOP', 'Tower B topped out', '2027-01-26', null, { status: 'At risk', bid: 'B', activity: 'ACT-B-ROOF', critical: true, chain: 'frame' }),
    ms('MS-C-TOP', 'Tower C topped out', '2027-02-26', '2027-02-25', { status: 'On track', bid: 'C', activity: 'ACT-C-FRAME' }),
    ms('MS-P-SUB', 'Substation energised', '2027-02-28', '2027-03-05', { status: 'Watch', bid: 'P', activity: 'ACT-P-SUB' }),
    ms('MS-B-WT', 'Tower B weathertight', '2027-04-15', null, { status: 'At risk', bid: 'B', activity: 'ACT-B-FCD', critical: true, chain: 'facadeEnd' }),
    ms('MS-HANDOVER', 'Practical completion and handover', D.project.baseline, null, { status: 'At risk', activity: 'ACT-HO', critical: true, chain: 'tail' }),
  ];
  D.milestones.forEach(m => {
    if (m.chain === 'frame') m.fc = D.addDays(m.bl, D.l12.slipDays);
    if (m.chain === 'facadeEnd' || m.chain === 'tail') m.fc = D.addDays(m.bl, D.l12.slipDays + D.project.priorSlipDays);
  });

  /* ---------- 7. organisations: contractors, suppliers, responsible stakeholders (roles, never named people) ---------- */
  const org = (id, type, name, short, role, scope, o) => ({ id, type, name, short, role, scope, parent: 'PRJ-SBP', ...o });
  D.contractors = [
    org('CO-MER', 'Contractor', 'Meridian Infra Projects', 'Meridian', 'Main contractor', 'Overall delivery, civil works, blockwork, logistics and site safety'),
    org('SC-APEX', 'Subcontractor', 'Apex Structures', 'Apex', 'RCC frame, Towers B and C', 'Formwork, concreting and workfront supervision'),
    org('SC-IRON', 'Subcontractor', 'Ironclad Rebar Works', 'Ironclad', 'Rebar fixing', 'Cut-and-bend yard and rebar fixing on all frames'),
    org('SC-KIN', 'Subcontractor', 'Kinetic MEP Services', 'Kinetic', 'MEP', 'HVAC, electrical, plumbing and fire protection'),
    org('SC-GLZ', 'Subcontractor', 'Glazetech Facades', 'Glazetech', 'Unitised facade', 'Tower A facade now; Towers B and C next'),
    org('SC-SAFE', 'Subcontractor', 'SafeEdge Scaffolding & Access', 'SafeEdge', 'Edge protection and scaffold', 'Guardrails, netting and access scaffold'),
    org('SC-CRW', 'Subcontractor', 'Craneworks Rentals', 'Craneworks', 'Cranes and operators', 'Tower cranes TC-01 to TC-03, MC-50 on call, operators and riggers'),
    org('SC-STN', 'Subcontractor', 'Stonecraft Finishes', 'Stonecraft', 'Finishes, Tower A', 'Flooring, partitions, ceilings and painting'),
    org('SUP-PRMC', 'Supplier', 'Prime RMC', 'Prime RMC', 'Ready-mix concrete supply and pumping', 'M40 and M30 RMC from the Hoskote batching plant', { city: 'Hoskote', otif: 96 }),
  ];
  D.suppliers = [
    org('SUP-STEELCO', 'Supplier', 'SteelCo Distributors', 'SteelCo', 'Rebar supplier (PO-214)', 'Fe550D TMT rebar', { city: 'Hosur', otif: 78 }),
    org('SUP-METRO', 'Supplier', 'MetroSteel Traders', 'MetroSteel', 'Alternate rebar supplier', 'Fe550D TMT rebar, stock in Peenya', { city: 'Bengaluru', otif: 91 }),
    D.contractors.find(c => c.id === 'SUP-PRMC'),
    org('SUP-KAVERI', 'Supplier', 'Kaveri Cement Agencies', 'Kaveri', 'Cement supplier', 'OPC 53 grade cement in 50 kg bags', { city: 'Bengaluru', otif: 94 }),
    org('SUP-DECCAN', 'Supplier', 'Deccan AAC Blocks', 'Deccan AAC', 'Block supplier', 'AAC blocks 600 × 200 × 200', { city: 'Tumakuru', otif: 88 }),
  ];
  D.org = id => D.contractors.find(c => c.id === id) || D.suppliers.find(s => s.id === id);

  const sh = (id, name, short, orgId, o) => ({ id, type: 'Stakeholder', name, short, org: orgId, parent: 'PRJ-SBP', ...o });
  D.stakeholders = [
    sh('SH-PD', 'Project Director (Meridian)', 'Project Director', 'CO-MER'),
    sh('SH-PLN', 'Planning Manager (Meridian)', 'Planning Manager', 'CO-MER'),
    sh('SH-CM-A', 'Tower A Construction Manager (Meridian)', 'Tower A CM', 'CO-MER'),
    sh('SH-CM-B', 'Tower B Construction Manager (Meridian)', 'Tower B CM', 'CO-MER'),
    sh('SH-CM-C', 'Tower C Construction Manager (Meridian)', 'Tower C CM', 'CO-MER'),
    sh('SH-CM-P', 'Podium & Infrastructure Manager (Meridian)', 'Podium Manager', 'CO-MER'),
    sh('SH-HSE', 'HSE Manager (Meridian)', 'HSE Manager', 'CO-MER'),
    sh('SH-SO', 'Site Safety Officer (Meridian HSE)', 'Site Safety Officer', 'CO-MER', { approves: 'Safety closure (verification photo + sign-off)' }),
    sh('SH-QA', 'QA/QC Manager (Meridian)', 'QA/QC Manager', 'CO-MER'),
    sh('SH-EOR', 'Engineer of Record’s representative (Vantage PMC structural lead)', 'Engineer of Record’s rep.', 'PMC',
      { approves: 'Structural acceptance and approval to pour' }),
    sh('SH-PMC', 'PMC Project Manager (Vantage)', 'PMC Project Manager', 'PMC'),
    sh('SH-PROC', 'Procurement Manager (Meridian)', 'Procurement Manager', 'CO-MER'),
    sh('SH-PLANT', 'Plant & Equipment Manager (Meridian)', 'Plant & Equipment Manager', 'CO-MER', { approves: 'Return to service after thorough examination' }),
    sh('SH-LOG', 'Logistics & Stores Lead (Meridian)', 'Logistics Lead', 'CO-MER'),
    sh('SH-MEP', 'MEP & BIM Coordinator (Meridian)', 'MEP & BIM Coordinator', 'CO-MER'),
    sh('SH-QS', 'Commercial Manager (Meridian)', 'Commercial Manager', 'CO-MER'),
    sh('SH-APEX', 'Workfront Supervisor, Tower B north (Apex Structures)', 'Apex Workfront Supervisor', 'SC-APEX'),
    sh('SH-SAFE', 'Edge-Protection Supervisor (SafeEdge)', 'SafeEdge Supervisor', 'SC-SAFE'),
    sh('SH-IRON', 'Rebar Foreman (Ironclad)', 'Ironclad Foreman', 'SC-IRON'),
    sh('SH-CRW', 'Crane Service Engineer (Craneworks)', 'Craneworks Service Engineer', 'SC-CRW'),
    sh('SH-KIN', 'MEP Site Engineer (Kinetic MEP)', 'Kinetic Site Engineer', 'SC-KIN'),
    sh('SH-STN', 'Finishes Supervisor (Stonecraft)', 'Stonecraft Supervisor', 'SC-STN'),
    sh('SH-GLZ', 'Facade Package Manager (Glazetech)', 'Glazetech Package Manager', 'SC-GLZ'),
    sh('SH-CLIENT', 'Client Representative (Skyline Realty)', 'Client Representative', 'CLIENT'),
  ];
  D.orgName = id => id === 'PMC' ? 'Vantage Project Consultants' : id === 'CLIENT' ? 'Skyline Realty Developers' : (D.org(id) || {}).name || id;

  /* ---------- 8. workforce: crews (aggregate counts only); they sum to 1,146 on site vs 1,240 planned ---------- */
  const crew = (id, name, contractor, bid, trade, actual, planned, o) => ({ id, type: 'Workforce', kind: 'crew', name, contractor, bid, trade, actual, planned, ...o });
  D.crews = [
    crew('CREW-A-FCD', 'Facade installers, Tower A', 'SC-GLZ', 'A', 'Facade', 72, 80, { wf: 'WF-A-FCD' }),
    crew('CREW-A-MEP', 'MEP crews, Tower A', 'SC-KIN', 'A', 'MEP', 118, 124, { wf: 'WF-A16-MEP' }),
    crew('CREW-A-FIN', 'Finishes crews, Tower A', 'SC-STN', 'A', 'Finishes', 104, 116, { wf: 'WF-A14-FIN' }),
    crew('CREW-A-EDGE', 'Edge protection, Tower A', 'SC-SAFE', 'A', 'Access', 10, 10),
    crew('CREW-A-LIFT', 'Crane and hoist operators, Tower A', 'SC-CRW', 'A', 'Lifting', 8, 8),
    crew('CREW-A-MER', 'Supervision and general labour, Tower A', 'CO-MER', 'A', 'General', 40, 42),
    crew('CREW-B12-FW', 'Formwork crew, Tower B L12', 'SC-APEX', 'B', 'Formwork', 64, 68, { wf: 'WF-B12-S' }),
    crew('CREW-B12-CON', 'Concrete crew, Tower B', 'SC-APEX', 'B', 'Concrete', 28, 30, { wf: 'WF-B12-S' }),
    crew('CREW-B12-RF', 'Rebar crew, Tower B L12', 'SC-IRON', 'B', 'Rebar', 22, 30, { wf: 'WF-B12-N', note: '22 of 30 fixers for the third day running' }),
    crew('CREW-B13-COL', 'Column-cage crew, Tower B L13', 'SC-IRON', 'B', 'Rebar', 18, 24, { wf: 'WF-B13-COL' }),
    crew('CREW-B-MEP', 'MEP crews, Tower B L1–L9', 'SC-KIN', 'B', 'MEP', 96, 110, { wf: 'WF-B-LOW' }),
    crew('CREW-B-BLK', 'Blockwork crews, Tower B', 'CO-MER', 'B', 'Blockwork', 74, 80, { wf: 'WF-B-LOW' }),
    crew('CREW-B-EDGE', 'Edge protection, Tower B', 'SC-SAFE', 'B', 'Access', 18, 18, { wf: 'WF-B12-N' }),
    crew('CREW-B-LIFT', 'Crane and hoist operators, Tower B', 'SC-CRW', 'B', 'Lifting', 12, 14),
    crew('CREW-B-MER', 'Supervision and general labour, Tower B', 'CO-MER', 'B', 'General', 56, 56),
    crew('CREW-C-FW', 'Formwork crew, Tower C', 'SC-APEX', 'C', 'Formwork', 70, 70, { wf: 'WF-C10' }),
    crew('CREW-C-CON', 'Concrete crew, Tower C', 'SC-APEX', 'C', 'Concrete', 26, 26, { wf: 'WF-C9-DECK' }),
    crew('CREW-C-RF', 'Rebar crew, Tower C', 'SC-IRON', 'C', 'Rebar', 40, 40, { wf: 'WF-C10', note: 'Source of the 8 fixers in recovery option B' }),
    crew('CREW-C-MEP', 'MEP crews, Tower C', 'SC-KIN', 'C', 'MEP', 62, 64),
    crew('CREW-C-EDGE', 'Edge protection, Tower C', 'SC-SAFE', 'C', 'Access', 14, 14),
    crew('CREW-C-LIFT', 'Crane and hoist operators, Tower C', 'SC-CRW', 'C', 'Lifting', 8, 8),
    crew('CREW-C-MER', 'Supervision and general labour, Tower C', 'CO-MER', 'C', 'General', 46, 48),
    crew('CREW-P-MEP', 'MEP crews, podium and plant rooms', 'SC-KIN', 'P', 'MEP', 54, 60, { wf: 'WF-P-B1' }),
    crew('CREW-P-CIV', 'Civil crews, ramp, roads and STP', 'CO-MER', 'P', 'Civil', 58, 68, { wf: 'WF-P-RAMP' }),
    crew('CREW-P-LOG', 'Logistics, stores and security', 'CO-MER', 'P', 'Logistics', 28, 32),
  ];
  /* roll crews up to buildings, contractors and the project */
  D.buildings.forEach(b => { const cs = D.crews.filter(c => c.bid === b.bid); b.workforce = { actual: cs.reduce((s, c) => s + c.actual, 0), planned: cs.reduce((s, c) => s + c.planned, 0) }; });
  [...D.contractors].forEach(c => { const cs = D.crews.filter(x => x.contractor === c.id); c.headcount = { actual: cs.reduce((s, x) => s + x.actual, 0), planned: cs.reduce((s, x) => s + x.planned, 0) }; });
  D.workforce = { actual: D.crews.reduce((s, c) => s + c.actual, 0), planned: D.crews.reduce((s, c) => s + c.planned, 0) };

  /* 14 days of attendance, 28 Nov – 11 Dec (Sundays run at about 55%; rain on 8 Dec) */
  D.days14 = Array.from({ length: 14 }, (_, i) => D.addDays('2026-11-28', i));
  const SUNDAY = d => new Date(msOf(d)).getUTCDay() === 0;
  D.workforceSeries = (() => {
    const rnd = VQ.rng(41), out = { labels: D.days14.map(d => D.fmtDate(d)), days: D.days14, byBuilding: {} };
    D.buildings.forEach(b => {
      const planned = D.days14.map(d => Math.round(b.workforce.planned * (SUNDAY(d) ? 0.55 : 1)));
      const actual = D.days14.map((d, i) => {
        if (i === 13) return b.workforce.actual;
        const base = d === '2026-12-08' ? 0.8 : b.bid === 'B' && i >= 11 ? 0.9 : 0.93 + rnd() * 0.04;
        return Math.round(planned[i] * base);
      });
      out.byBuilding[b.bid] = { planned, actual };
    });
    out.planned = D.days14.map((_, i) => D.buildings.reduce((s, b) => s + out.byBuilding[b.bid].planned[i], 0));
    out.actual = D.days14.map((_, i) => D.buildings.reduce((s, b) => s + out.byBuilding[b.bid].actual[i], 0));
    out.rebarCrewB12 = { planned: D.days14.map(d => SUNDAY(d) ? 16 : 30), actual: [29, 16, 28, 29, 28, 27, 28, 26, 15, 27, 18, 22, 22, 22] };
    return out;
  })();

  /* ---------- 9. equipment (utilisation series = same 14 days) ---------- */
  const eq = (id, kind, name, zone, util, series, o) => ({ id, type: 'Equipment', kind, name, zone, util, utilSeries: series, parent: 'Z-' + zone, ...o });
  D.equipment = [
    eq('TC-01', 'Tower crane', 'TC-01 luffing-jib tower crane', 'twA', 82, [80, 52, 84, 83, 85, 81, 84, 82, 50, 86, 58, 79, 88, 82], {
      status: 'Working', owner: 'SC-CRW', capacity: '12 t max · 50 m radius', serves: ['A', 'B'], img: 'cx-tower-crane.jpg', liftsToday: 41,
      note: 'Serves Tower A and reaches over the north half of Tower B. Day shift only today.' }),
    eq('TC-02', 'Tower crane', 'TC-02 hammerhead tower crane', 'twB', 0, [86, 48, 88, 87, 90, 86, 89, 88, 52, 91, 60, 52, 0, 0], {
      status: 'Down', owner: 'SC-CRW', capacity: '10 t max · 55 m radius', serves: ['B'], img: 'cx-crane-slew.jpg', downSince: '2026-12-09T14:10',
      fault: 'Slewing-drive hydraulic motor fault (code SLW-HYD-12)', wo: 'WO-87', partEta: '2026-12-12T10:00', downHours: 43,
      liftsPlan: 36, liftsNow: 14, note: 'Tower B lifts now go through TC-01’s reach over the north half only.' }),
    eq('TC-03', 'Tower crane', 'TC-03 hammerhead tower crane', 'twC', 76, [74, 45, 77, 76, 78, 75, 77, 74, 44, 79, 55, 76, 78, 76], {
      status: 'Working', owner: 'SC-CRW', capacity: '8 t max · 50 m radius', serves: ['C'], img: 'cx-tower-crane.jpg', liftsToday: 33 }),
    eq('CP-01', 'Concrete pump', 'CP-01 truck-mounted boom pump, 42 m', 'rmc', 12, [18, 0, 22, 15, 20, 24, 18, 16, 0, 92, 0, 20, 26, 12], {
      status: 'Working', owner: 'SUP-PRMC', capacity: '42 m boom · 140 m³/h', img: 'cx-concrete-pump.jpg' }),
    eq('CP-02', 'Concrete pump', 'CP-02 static line pump, Tower B', 'twB', 0, [0, 0, 8, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0, 0], {
      status: 'Standby', owner: 'SUP-PRMC', capacity: '90 m³/h · line to L12', serves: ['B'], img: 'cx-concrete-pour.jpg', note: 'Booked for the L12 pour.' }),
    eq('PH-A', 'Hoist', 'PH-A passenger-material hoist, Tower A', 'twA', 71, [70, 40, 72, 71, 73, 70, 72, 71, 38, 74, 52, 70, 72, 71], {
      status: 'Working', owner: 'CO-MER', capacity: 'SWL 2,000 kg', serves: ['A'], img: 'cx-hoist.jpg' }),
    eq('PH-B', 'Hoist', 'PH-B passenger-material hoist, Tower B', 'twB', 64, [62, 34, 63, 61, 64, 62, 63, 60, 33, 66, 48, 74, 79, 64], {
      status: 'Restricted', owner: 'CO-MER', capacity: 'SWL 2,000 kg', serves: ['B'], img: 'cx-hoist.jpg', sensor: 'SEN-LC-PHB',
      note: 'Tripped on overload at 07:55; running at reduced loads until the load cell is checked (WO-85).' }),
    eq('PH-C', 'Hoist', 'PH-C passenger-material hoist, Tower C', 'twC', 58, [56, 30, 58, 57, 59, 56, 58, 57, 31, 60, 44, 57, 59, 58], {
      status: 'Working', owner: 'CO-MER', capacity: 'SWL 2,000 kg', serves: ['C'], img: 'cx-hoist.jpg' }),
    eq('EX-07', 'Excavator', 'EX-07 20 t excavator', 'ramp', 66, [60, 0, 64, 66, 62, 68, 65, 63, 0, 67, 20, 40, 70, 66], {
      status: 'Working', owner: 'CO-MER', capacity: '20 t · 0.9 m³ bucket', img: 'cx-excavator.jpg', note: 'Utilities trench at the basement ramp.' }),
    eq('MC-50', 'Mobile crane', 'MC-50 50 t mobile crane (on call)', 'twB', 0, Array(14).fill(0), {
      status: 'On call', owner: 'SC-CRW', capacity: '50 t · staging spot north of Tower B', hireLakhPerDay: 2.4, img: 'cx-mobile-crane.jpg',
      note: 'Not on site. Craneworks can mobilise within 12 hours.' }),
    eq('TH-01', 'Telehandler', 'TH-01 telehandler, 17 m', 'yard1', 61, [58, 30, 60, 62, 59, 61, 63, 60, 28, 64, 40, 58, 63, 61], {
      status: 'Working', owner: 'CO-MER', capacity: '4 t · 17 m reach', img: 'cx-material-yard.jpg' }),
    eq('FL-01', 'Forklift', 'FL-01 forklift, 3 t', 'yard2', 55, [52, 25, 55, 54, 56, 53, 55, 57, 24, 58, 35, 52, 56, 55], {
      status: 'Working', owner: 'CO-MER', capacity: '3 t', img: 'cx-material-yard.jpg' }),
    eq('FL-02', 'Forklift', 'FL-02 forklift, 3 t', 'gate2', 48, [45, 20, 47, 46, 49, 45, 48, 46, 22, 50, 30, 44, 49, 48], {
      status: 'Working', owner: 'CO-MER', capacity: '3 t', img: 'cx-material-yard.jpg' }),
  ];
  /* Tower B crane lifts per day (TC-02 plus TC-01's reach), 36 planned */
  D.liftsB = { planned: D.days14.map(d => SUNDAY(d) ? 20 : 36), actual: [34, 18, 35, 36, 37, 34, 36, 35, 16, 36, 22, 24, 14, 14],
    restore: { nightShiftTC01: 12, mc50: 10 } };
  D.workOrders = [
    { id: 'WO-87', type: 'Dependency', kind: 'Work order', name: 'WO-87 · TC-02 slewing-drive hydraulic motor', equip: 'TC-02', opened: '2026-12-09T14:40',
      status: 'Awaiting part', partEta: '2026-12-12T10:00', by: 'SC-CRW', note: 'Replacement motor dispatched from the Chennai depot; fit, test and load test ~8 h.' },
    { id: 'WO-85', type: 'Dependency', kind: 'Work order', name: 'WO-85 · PH-B load-cell check after overload trip', equip: 'PH-B', opened: '2026-12-11T08:05',
      status: 'Open', by: 'CO-MER' },
    { id: 'WO-79', type: 'Dependency', kind: 'Work order', name: 'WO-79 · TC-02 500-hour service', equip: 'TC-02', opened: '2026-11-21T09:00',
      status: 'Deferred 18 days', by: 'SC-CRW', note: 'Deferred to keep the slab cycle; overdue when the motor failed.' },
    { id: 'WO-83', type: 'Dependency', kind: 'Work order', name: 'WO-83 · EX-07 500-hour service', equip: 'EX-07', opened: '2026-12-03T08:00',
      status: 'Closed 04 Dec', by: 'CO-MER' },
  ];

  /* ---------- 10. materials, purchase orders, deliveries ---------- */
  const mat = (id, name, unit, onSite, need14, status, supplier, zone, o) => ({ id, type: 'Material', name, unit, onSite, need14, status, supplier, zone, parent: 'Z-' + zone, ...o });
  D.materials = [
    mat('MAT-REBAR', 'Fe550D TMT rebar (T8–T32)', 't', 6.4, 46, 'Critical', 'SUP-STEELCO', 'yard1', { alt: 'SUP-METRO', img: 'cx-rebar-stock.jpg',
      stock: [['T10', 1.8], ['T12', 2.2], ['T16', 2.4]], note: 'T16 stock is 2.4 t; the L12 top mat alone needs 11 t.' }),
    mat('MAT-RMC-M40', 'Ready-mix concrete M40', 'm³', null, 520, 'Booked', 'SUP-PRMC', 'rmc', { img: 'cx-concrete-pour.jpg',
      note: 'Called off per pour: L12 slab 210 m³, Tower C L10 160 m³, L13 columns and slab 150 m³.' }),
    mat('MAT-CEMENT', 'OPC 53 grade cement, 50 kg bags', 'bags', 1850, 2600, 'OK', 'SUP-KAVERI', 'yard2', { img: 'cx-cement-bags.jpg',
      note: 'About 120 bags from the 10 Dec delivery are on bare ground (EV-13).' }),
    mat('MAT-AAC', 'AAC blocks 600 × 200 × 200', 'nos', 14200, 22000, 'Watch', 'SUP-DECCAN', 'yard2', { img: 'cx-blockwork.jpg' }),
    mat('MAT-FCD', 'Unitised curtain-wall units, Tower A', 'units', 96, 120, 'Watch', 'SC-GLZ', 'yard2', { img: 'cx-facade.jpg',
      note: 'Batch 7 (L19–L21) arrived two days late on 11 Dec.' }),
    mat('MAT-FORM', 'Aluminium formwork and props', 'sets', 2, 2, 'OK', 'SC-APEX', 'yard2', { img: 'cx-formwork.jpg', note: 'One set on L12, one being cleaned for L13.' }),
    mat('MAT-GUARD', 'Edge-protection guardrail panels, 2.4 m', 'panels', 38, 24, 'OK', 'SC-SAFE', 'yard2', { img: 'cx-guardrail.jpg',
      note: 'Three panels close the 6 m gap on L12 north.' }),
    mat('MAT-INSUL', 'Nitrile-rubber pipe insulation rolls', 'rolls', 60, 60, 'Watch', 'SC-KIN', 'podium', { img: 'cx-hot-work.jpg',
      note: 'Stored in the B1 plant room, inside the hot-work clearance (EV-07).' }),
    mat('MAT-DUCT', 'GI ductwork sections', 'nos', 340, 280, 'OK', 'SC-KIN', 'yard2', { img: 'cx-mep.jpg' }),
    mat('MAT-CABLE', 'LV power cable drums', 'drums', 14, 10, 'OK', 'SC-KIN', 'yard2', { img: 'cx-electrical.jpg' }),
    mat('MAT-HSD', 'Diesel for DG sets and plant', 'L', 6200, 9000, 'OK', 'CO-MER', 'power', { img: 'cx-material-yard.jpg' }),
  ];

  const po = (id, supplier, material, desc, qty, delivered, unit, rate, due, status, o) => ({ id, type: 'Cost', kind: 'Purchase order', name: `${id} · ${desc}`,
    desc, supplier, material, qty, delivered, outstanding: Math.round((qty - delivered) * 10) / 10, unit, rate, valueLakh: Math.round(qty * rate / 1e3) / 100,
    due, status, basis: 'Confirmed', parent: 'PRJ-SBP', ...o });
  D.pos = [
    po('PO-214', 'SUP-STEELCO', 'MAT-REBAR', 'Fe550D rebar for Tower B L12–L13 and Tower C L10', 42, 24, 't', 62500, '2026-12-07', 'Late', {
      eta: '2026-12-12T18:00', etaReason: 'Truck availability on the Hosur Road corridor', daysLate: D.days('2026-12-07', D.now.date),
      alloc: [{ act: 'ACT-B12-SLAB', t: 11, what: 'Tower B L12 slab top mat' }, { act: 'ACT-B13-COL', t: 5, what: 'Tower B L13 columns' },
        { act: 'ACT-C10-SLAB', t: 2, what: 'Tower C L10 slab bottom mat' }] }),
    po('PO-221', 'SUP-METRO', 'MAT-REBAR', 'Alternate Fe550D rebar, 10 t (option)', 10, 0, 't', 68500, '2026-12-12T07:00', 'Draft', {
      premium: 6000, note: 'Raised only if INT-04 goes ahead: ₹6,000/t over the PO-214 rate.' }),
    po('PO-198', 'SUP-PRMC', 'MAT-RMC-M40', 'M40 ready-mix concrete, frame works', 4800, 3950, 'm³', 6400, '2027-02-28', 'Open'),
    po('PO-205', 'SUP-KAVERI', 'MAT-CEMENT', 'OPC 53 cement', 4000, 2400, 'bags', 410, '2027-01-31', 'Open'),
    po('PO-188', 'SUP-DECCAN', 'MAT-AAC', 'AAC blocks', 60000, 41000, 'nos', 62, '2027-01-31', 'Open'),
    po('PO-161', 'SC-GLZ', 'MAT-FCD', 'Tower A facade units L15–L21', 168, 144, 'units', 182000, '2026-12-09', 'Late', { note: 'Batch 7 delivered 11 Dec, two days late.' }),
    po('PO-176', 'SC-GLZ', 'MAT-FCD', 'Tower B facade units, batch 1 (L1–L6)', 220, 0, 'units', 176000, '2027-02-01', 'In fabrication', {
      note: 'Fabrication slot moved back after the Tower A lead-time delay.' }),
    po('PO-209', 'SC-SAFE', 'MAT-GUARD', 'Guardrail panel hire extension', 120, 100, 'panels', 1800, '2026-12-11', 'Open'),
    po('PO-212', 'SC-KIN', 'MAT-INSUL', 'Pipe insulation for B1 plant room', 60, 60, 'rolls', 3400, '2026-12-08', 'Delivered'),
  ];

  const dlv = (n, poId, qty, planned, actual, status, o) => {
    const p = D.pos.find(x => x.id === poId) || {};
    return { id: 'DLV-' + pad(n), type: 'Dependency', kind: 'Delivery', po: poId, supplier: p.supplier, material: p.material, qty, unit: p.unit,
      planned, actual, status, gate: 'gate2', name: `${poId} · ${VQ.fmt(qty)} ${p.unit || ''}`.trim(), ...o };
  };
  D.deliveries = [
    dlv(1, 'PO-205', 400, '2026-11-28T10:00', '2026-11-28T10:40', 'On time'),
    dlv(2, 'PO-188', 4000, '2026-11-28T14:00', '2026-11-28T15:10', 'On time'),
    dlv(3, 'PO-198', 38, '2026-11-30T08:00', '2026-11-30T08:20', 'On time', { note: 'Tower B L12 columns' }),
    dlv(4, 'PO-214', 12, '2026-12-01T09:00', '2026-12-01T11:30', 'On time'),
    dlv(5, 'PO-161', 24, '2026-12-02T09:00', '2026-12-03T16:00', 'Late', { note: 'Batch 6' }),
    dlv(6, 'PO-188', 4000, '2026-12-03T10:00', '2026-12-03T11:05', 'On time'),
    dlv(7, 'PO-214', 12, '2026-12-04T09:00', '2026-12-04T10:15', 'On time'),
    dlv(8, 'PO-205', 400, '2026-12-05T10:00', '2026-12-05T10:30', 'On time'),
    dlv(9, 'PO-198', 182, '2026-12-07T06:00', '2026-12-07T06:10', 'On time', { note: 'Tower C L9 slab, 26 transit mixers', gate: 'gate1' }),
    dlv(10, 'PO-214', 18, '2026-12-07T09:00', null, 'Overdue', { eta: '2026-12-12T18:00', note: 'Balance of PO-214. SteelCo cites truck availability on Hosur Road.' }),
    dlv(11, 'PO-212', 60, '2026-12-08T10:00', '2026-12-09T11:00', 'Late', { note: 'Held by rain' }),
    dlv(12, 'PO-188', 4000, '2026-12-08T14:00', '2026-12-09T09:40', 'Late', { note: 'Held by rain' }),
    dlv(13, 'PO-161', 24, '2026-12-09T09:00', '2026-12-11T08:30', 'Late', { note: 'Batch 7' }),
    dlv(14, 'PO-205', 600, '2026-12-10T15:00', '2026-12-10T16:45', 'On time', { note: 'About 120 bags left on bare ground in Yard 2 (EV-13)' }),
    dlv(15, 'PO-198', 26, '2026-12-10T08:00', '2026-12-10T08:15', 'On time', { note: 'Tower C L10 columns', gate: 'gate1' }),
    dlv(16, 'PO-209', 20, '2026-12-11T11:00', null, 'Due', { note: 'Spare guardrail panels for L12' }),
    dlv(17, 'PO-221', 10, '2026-12-12T07:00', null, 'Option', { note: 'MetroSteel alternate, only if INT-04 goes ahead' }),
    dlv(18, 'PO-188', 4000, '2026-12-12T10:00', null, 'Due'),
    dlv(19, 'PO-198', 210, '2026-12-08T05:30', null, 'Re-planned', { eta: D.l12.doNothingPour + 'T05:30', note: 'Tower B L12 slab pour, moved with the slab', gate: 'gate1' }),
    dlv(20, 'PO-205', 400, '2026-12-14T10:00', null, 'Due'),
  ];
  D.deliveries.push({ id: 'DLV-21', type: 'Dependency', kind: 'Delivery', po: 'WO-87', supplier: 'SC-CRW', material: null, qty: 1, unit: 'motor',
    planned: '2026-12-12T10:00', actual: null, status: 'Due', gate: 'gate2', name: 'WO-87 · TC-02 slewing motor' });
  /* daily planned vs actual deliveries for the 14-day window */
  D.deliverySeries = {
    labels: D.days14.map(d => D.fmtDate(d)),
    planned: D.days14.map(d => D.deliveries.filter(x => x.planned.slice(0, 10) === d && x.status !== 'Option').length),
    onTime: D.days14.map(d => D.deliveries.filter(x => x.actual && x.actual.slice(0, 10) === d && x.status === 'On time').length),
    late: D.days14.map(d => D.deliveries.filter(x => x.actual && x.actual.slice(0, 10) === d && x.status === 'Late').length),
  };

  /* ---------- 11. engineering: drawings with revisions, specifications, BIM objects, RFIs ---------- */
  const dwg = (id, title, disc, bid, level, rev, revisions, o) => ({ id, type: 'Drawing', no: id, name: `${id} Rev ${rev}`, title, disc, bid, level, rev,
    revDate: revisions[revisions.length - 1][1], status: 'For construction', revisions: revisions.map(([r, date, note]) => ({ rev: r, date, note })),
    parent: bid ? (level != null ? D.levelId(bid, level) : 'BLD-' + bid) : 'SITE-SBP', ...o });
  D.drawings = [
    dwg('S-B-12-042', 'Tower B L12 slab reinforcement, top mat', 'Structural', 'B', 12, 'C', [
      ['A', '2026-09-02', 'Issued for construction. T16 at 200 mm centres typical.'],
      ['B', '2026-10-21', 'Openings at bays B2–C3 for MEP shafts; trimmer bars added.'],
      ['C', '2026-11-18', 'Bay B2–C3 top mat tightened to T16 at 150 mm centres for the plant loads above.']],
      { pkg: 'WP-B-STR', spec: 'T16 @ 150 c/c in bay B2–C3', superseded: 'Rev B (T16 @ 200 c/c) still pinned in the workfront box on 11 Dec' }),
    dwg('S-B-12-041', 'Tower B L12 slab reinforcement, bottom mat', 'Structural', 'B', 12, 'B', [
      ['A', '2026-09-02', 'Issued for construction.'], ['B', '2026-10-21', 'Trimmer bars at the B2–C3 openings.']], { pkg: 'WP-B-STR' }),
    dwg('S-B-13-050', 'Tower B L13 columns and core walls', 'Structural', 'B', 13, 'B', [
      ['A', '2026-09-10', 'Issued for construction.'], ['B', '2026-11-25', 'Column C-B4 cage lap length revised.']], { pkg: 'WP-B-STR' }),
    dwg('S-B-TYP-020', 'Tower B typical slab formwork and propping', 'Temporary works', 'B', null, 'A', [['A', '2026-07-15', 'Issued for construction.']], { pkg: 'WP-B-STR' }),
    dwg('HSE-B12-EP', 'Tower B L12 edge-protection layout', 'HSE', 'B', 12, 'A', [['A', '2026-11-27', 'Guardrail runs on grid lines 1, 7, A and F; landing gates at C1–D1.']],
      { pkg: 'WP-B-STR' }),
    dwg('S-A-16-031', 'Tower A L16 beams, including B-16-07', 'Structural', 'A', 16, 'B', [
      ['A', '2026-05-12', 'Issued for construction.'], ['B', '2026-06-30', 'Beam B-16-07 deepened to 750 mm.']], { pkg: 'WP-A-STR' }),
    dwg('M-A-16-210', 'Tower A L16 HVAC and services coordination', 'MEP', 'A', 16, 'D', [
      ['A', '2026-07-20', 'First coordinated issue.'], ['B', '2026-08-28', 'Chilled-water risers moved.'], ['C', '2026-10-09', 'Cable trays rerouted.'],
      ['D', '2026-11-30', 'Sleeve schedule updated; still on beam depth from S-A-16-031 Rev A.']], { pkg: 'WP-A-MEP' }),
    dwg('F-A-EL-301', 'Tower A facade, east elevation', 'Facade', 'A', null, 'E', [
      ['C', '2026-06-02', 'Unit types F1–F4.'], ['D', '2026-08-14', 'Bracket line at L12 revised (NCR-029).'], ['E', '2026-10-30', 'Top-floor louvre units.']],
      { pkg: 'WP-A-FCD' }),
    dwg('S-C-08-020', 'Tower C L8 columns C-01 to C-12', 'Structural', 'C', 8, 'A', [['A', '2026-08-18', 'Issued for construction.']], { pkg: 'WP-C-STR' }),
    dwg('S-C-10-045', 'Tower C L10 slab reinforcement', 'Structural', 'C', 10, 'B', [
      ['A', '2026-09-22', 'Issued for construction.'], ['B', '2026-12-02', 'Opening at grid D5 added (RFI-117).']], { pkg: 'WP-C-STR' }),
    dwg('C-P-RAMP-07', 'Basement ramp utilities trench', 'Civil', 'P', -1, 'C', [
      ['A', '2026-08-04', 'Issued for construction.'], ['B', '2026-10-12', 'Storm-water line regraded.'], ['C', '2026-11-20', 'Pedestrian crossing moved east.']],
      { pkg: 'WP-P-INF' }),
    dwg('M-P-B1-410', 'B1 plant room mechanical layout', 'MEP', 'P', -1, 'C', [
      ['A', '2026-07-01', 'Issued for construction.'], ['B', '2026-09-15', 'Chiller CH-2 moved 1.2 m.'], ['C', '2026-11-12', 'Pipe supports detailed.']],
      { pkg: 'WP-P-MEP' }),
    dwg('L-SITE-001', 'Site logistics plan: cranes, gates, yards', 'Logistics', null, null, 'F', [
      ['E', '2026-09-01', 'TC-03 erected; Yard 2 extended.'], ['F', '2026-11-02', 'MC-50 staging spot north of Tower B; haul road one-way loop.']]),
  ];

  const spec = (id, title, kind, text, o) => ({ id, type: 'Specification', name: `${id} · ${title}`, title, kind, text, parent: 'PRJ-SBP', ...o });
  D.specs = [
    spec('HSE-WAH-04', 'Work at height', 'Site procedure', 'Edge protection on all open slab edges; 100% tie-off within 2 m of an unprotected edge.',
      { clause: '4.2 and 4.5', ref: 'BOCW Central Rules 1998, rule 40' }),
    spec('HSE-HW-02', 'Hot work permits', 'Site procedure', 'Named fire watch for the whole job and 30 minutes after; no combustibles within 11 m; extinguisher at the point of work.',
      { clause: '3.1–3.4' }),
    spec('HSE-PLT-03', 'Plant and people segregation', 'Site procedure', 'Exclusion zone of the slewing radius plus 1 m around working excavators; banksman for every move near people.',
      { clause: '2.3' }),
    spec('HSE-PPE-01', 'Personal protective equipment', 'Site procedure', 'Hard hat, safety shoes and high-visibility vest everywhere past the gate; harness on decks and at edges.'),
    spec('HSE-HK-05', 'Housekeeping and escape routes', 'Site procedure', 'Stairs and escape routes kept clear to 1 m width at all times; debris cleared at the end of every shift.'),
    spec('SPEC-RF-02', 'Reinforcement', 'Technical specification', 'Fe550D to IS 1786; spacing tolerance ±10 mm; bar schedule and spacing to the current drawing revision.',
      { ref: 'IS 2502, IS 456 cl. 26.3' }),
    spec('SPEC-CON-03', 'Concrete and repairs', 'Technical specification', 'M40 for slabs and columns; honeycombing over 50 mm deep repaired only to method statement MS-REP-02 after engineer review.',
      { ref: 'IS 456' }),
    spec('SPEC-STO-01', 'Material storage', 'Technical specification', 'Cement on pallets at least 150 mm above ground, covered, stacks of no more than 10 bags; first in, first out.',
      { ref: 'IS 4082' }),
    spec('SPEC-LFT-01', 'Lifting operations and hoists', 'Site procedure', 'Lift plan per crane; hoist loads never above the posted SWL; overload trips reported and the hoist checked before reuse.'),
    spec('ITP-STR', 'Inspection and test plan, RCC frame', 'Inspection and test plan', 'Hold points: ITP-STR-05 column cages, ITP-STR-07 pre-pour slab, ITP-STR-09 post-strip. No pour without the Engineer of Record’s representative releasing the hold point.'),
  ];

  const bim = (id, ifc, name, bid, level, o) => ({ id, type: 'BIMObject', ifc, name, bid, level, parent: level != null ? D.levelId(bid, level) : 'BLD-' + bid, ...o });
  D.bimObjects = [
    bim('BIM-B12-SLAB', 'IfcSlab', 'Tower B L12 slab, 1,240 m²', 'B', 12, { drawing: 'S-B-12-042', modelState: 'Planned cast 08 Dec', siteState: 'Formwork and bottom mat; top mat 35%' }),
    bim('BIM-B12-B2C3', 'IfcReinforcingMesh', 'L12 top mat, bay B2–C3', 'B', 12, { drawing: 'S-B-12-042', modelState: 'T16 @ 150 c/c', siteState: '≈190 c/c on 4 bars (visual estimate)' }),
    bim('BIM-B12-EDGE', 'IfcRailing', 'L12 north edge guardrail, grid line 1', 'B', 12, { drawing: 'HSE-B12-EP', modelState: 'Continuous, 104 m perimeter', siteState: '6 m gap at C1–D1' }),
    bim('BIM-B13-COLS', 'IfcColumn', 'Tower B L13 columns (24)', 'B', 13, { drawing: 'S-B-13-050', modelState: 'Planned 09–11 Dec', siteState: 'Cages in Yard 1' }),
    bim('BIM-A16-B0607', 'IfcBeam', 'Beam B-16-07, 750 mm deep', 'A', 16, { drawing: 'S-A-16-031', modelState: 'As Rev B', siteState: 'As built' }),
    bim('BIM-A16-SL14', 'IfcFlowSegment', 'Sleeve SL-16-14, 150 mm', 'A', 16, { drawing: 'M-A-16-210', modelState: 'Below beam soffit', siteState: 'Through beam web, in the bottom-bar zone' }),
    bim('BIM-C8-C07', 'IfcColumn', 'Column C-07, Tower C L8', 'C', 8, { drawing: 'S-C-08-020', modelState: 'Cast 25 Nov', siteState: 'Honeycombing ~0.3 m²' }),
    bim('BIM-C10-SLAB', 'IfcSlab', 'Tower C L10 slab', 'C', 10, { drawing: 'S-C-10-045', modelState: 'Planned cast 18 Dec', siteState: 'Formwork 30%' }),
    bim('BIM-A-CW15', 'IfcCurtainWall', 'Tower A facade, L15', 'A', 15, { drawing: 'F-A-EL-301', modelState: 'Complete', siteState: '80% installed' }),
    bim('BIM-P-CH1', 'IfcChiller', 'Chiller CH-1, B1 plant room', 'P', -1, { drawing: 'M-P-B1-410', modelState: 'Installed', siteState: 'Installed; pipework in progress' }),
  ];

  const rfi = (id, title, bid, level, drawing, raised, due, status, o) => ({ id, type: 'Dependency', kind: 'RFI', name: `${id} · ${title}`, title, bid, level, drawing,
    raised, due, status, parent: drawing, ...o });
  D.rfis = [
    rfi('RFI-114', 'Tower C L6 column starter bars clash with conduit', 'C', 6, 'S-C-08-020', '2026-10-28', '2026-10-31', 'Closed', { by: 'SH-CM-C', to: 'SH-EOR', closed: '2026-10-30' }),
    rfi('RFI-115', 'Tower A L12 facade bracket embed position', 'A', 12, 'F-A-EL-301', '2026-11-04', '2026-11-07', 'Closed', { by: 'SH-GLZ', to: 'SH-EOR', closed: '2026-11-06' }),
    rfi('RFI-116', 'Tower B L12 sleeve positions at the core', 'B', 12, 'S-B-12-041', '2026-11-24', '2026-11-28', 'Closed', { by: 'SH-MEP', to: 'SH-EOR', closed: '2026-11-30' }),
    rfi('RFI-117', 'Tower C L10 slab opening at grid D5', 'C', 10, 'S-C-10-045', '2026-11-27', '2026-12-02', 'Closed', { by: 'SH-CM-C', to: 'SH-EOR', closed: '2026-12-02' }),
    rfi('RFI-118', 'MEP sleeve SL-16-14 clashes with beam B-16-07', 'A', 16, 'S-A-16-031', '2026-12-10', '2026-12-12', 'Open', { by: 'SH-MEP', to: 'SH-EOR',
      question: 'Sleeve SL-16-14 (150 mm) sits in the bottom-reinforcement zone of beam B-16-07. Confirm a new position or a reinforced opening.',
      impact: 'Holds the L16 ceiling close-up on the east side.' }),
    rfi('RFI-119', 'Tower B L12 construction joint for a two-segment pour', 'B', 12, 'S-B-12-042', '2026-12-11', '2026-12-12', 'Draft', { by: 'SH-PLN', to: 'SH-EOR',
      question: 'Confirm a vertical construction joint along grid line 4 so the north segment (rows 1–3) can be poured first.',
      impact: 'Needed for recovery intervention INT-06.' }),
    rfi('RFI-120', 'Tower B L13 facade bracket embeds', 'B', 13, 'S-B-13-050', '2026-12-09', '2026-12-16', 'Open', { by: 'SH-GLZ', to: 'SH-EOR' }),
  ];

  /* ---------- 12. sensing: cameras (48 on site, the ones the demo uses are listed), sensors ---------- */
  D.camStats = { total: 48, fixed: 36, ptz: 8, crane: 4, online: 46, drone: 'DR-1', droneLast: '2026-12-07' };
  /* fp: position on the floor grid for floor-plan views (x 0–5 = columns A–F, y 0–6 = rows 1–7), dir = viewing angle in degrees (0 = east, 90 = south) */
  const cam = (id, kind, name, zone, o) => ({ id, type: 'Camera', kind, name, zone, status: 'online', parent: o.loc || 'Z-' + zone, ...o });
  D.cameras = [
    cam('CAM-B12N', 'crane', 'Tower B north jib cam (on TC-01)', 'twB', { bid: 'B', level: 12, z: 'N', loc: 'WF-B12-N', mount: 'TC-01 jib', fp: { x: 2.5, y: -0.8, dir: 90 },
      img: 'cx-slab-edge.jpg', analytics: ['Edge protection', 'PPE and tie-off', 'Rebar spacing (visual)', 'Progress'] }),
    cam('CAM-B12S', 'fixed', 'Tower B L12 south deck', 'twB', { bid: 'B', level: 12, z: 'S', loc: 'FZ-B12-S', mount: 'Core wall', fp: { x: 2.5, y: 4, dir: 90 },
      img: 'cx-formwork.jpg', analytics: ['Edge protection', 'PPE'] }),
    cam('CAM-TC01H', 'crane', 'TC-01 hook cam', 'twA', { mount: 'TC-01 hook block', img: 'cx-tower-crane.jpg', analytics: ['Load under hook', 'Exclusion zone'] }),
    cam('CAM-TC02J', 'crane', 'TC-02 jib cam', 'twB', { mount: 'TC-02 jib', img: 'cx-crane-slew.jpg', status: 'offline', offlineSince: '2026-12-09T14:10',
      offlineWhy: 'Crane power isolated for WO-87' }),
    cam('CAM-TC03J', 'crane', 'TC-03 jib cam over Tower C', 'twC', { bid: 'C', level: 9, mount: 'TC-03 jib', img: 'cx-tower-c.jpg', analytics: ['Edge protection', 'PPE'] }),
    cam('CAM-C9', 'ptz', 'Tower C L9 deck PTZ', 'twC', { bid: 'C', level: 9, z: 'N', loc: 'WF-C9-DECK', fp: { x: 5.2, y: 2, dir: 180 }, img: 'cx-ppe.jpg', analytics: ['PPE', 'Edge protection'] }),
    cam('CAM-C8', 'fixed', 'Tower C L8 south', 'twC', { bid: 'C', level: 8, z: 'S', loc: 'WF-C8-COL', fp: { x: 3, y: 6.3, dir: 270 }, img: 'cx-honeycomb.jpg', analytics: ['Concrete surface'] }),
    cam('CAM-A14', 'fixed', 'Tower A L14 stair core', 'twA', { bid: 'A', level: 14, z: 'Core', loc: 'FZ-A14-Core', fp: { x: 2.5, y: 3.6, dir: 90 }, img: 'cx-housekeeping.jpg',
      analytics: ['Housekeeping', 'Escape routes'] }),
    cam('CAM-A16', 'fixed', 'Tower A L16 east', 'twA', { bid: 'A', level: 16, z: 'E', loc: 'WF-A16-MEP', fp: { x: 5, y: 3.5, dir: 180 }, img: 'cx-mep.jpg', analytics: ['Progress', 'Model vs site'] }),
    cam('CAM-RAMP', 'ptz', 'Basement ramp PTZ', 'ramp', { bid: 'P', level: -1, loc: 'WF-P-RAMP', img: 'cx-excavator.jpg', analytics: ['Plant–person proximity', 'PPE'] }),
    cam('CAM-B1-PLANT', 'fixed', 'B1 plant room', 'podium', { bid: 'P', level: -1, z: 'E', loc: 'WF-P-B1', img: 'cx-hot-work.jpg', analytics: ['Hot work', 'Fire watch', 'PPE'] }),
    cam('CAM-GATE2', 'fixed', 'Gate 2 ANPR', 'gate2', { img: 'cx-site-gate.jpg', analytics: ['Number plates', 'Delivery match'] }),
    cam('CAM-GATE1', 'fixed', 'Gate 1 entry', 'gate1', { img: 'cx-site-gate.jpg', analytics: ['Headcount', 'PPE at entry'] }),
    cam('CAM-YARD1', 'ptz', 'Yard 1 rebar yard PTZ', 'yard1', { img: 'cx-rebar-stock.jpg', analytics: ['Stock count', 'Storage'] }),
    cam('CAM-YARD2', 'fixed', 'Yard 2 store and laydown', 'yard2', { img: 'cx-cement-bags.jpg', analytics: ['Storage', 'Housekeeping'] }),
    cam('CAM-HOIST-B', 'fixed', 'Hoist PH-B ground landing', 'twB', { bid: 'B', img: 'cx-hoist.jpg', analytics: ['Load count', 'Queue'] }),
    cam('CAM-P-STP', 'fixed', 'STP and utilities trench', 'stp', { img: 'cx-basement.jpg', status: 'offline', offlineSince: '2026-12-10T22:40',
      offlineWhy: 'Network switch fault; ticket with IT' }),
    cam('DR-1', 'drone', 'Drone DR-1 weekly reality-capture survey', 'office', { img: 'cx-drone-survey.jpg', lastFlown: '2026-12-07',
      analytics: ['Orthophoto', 'Point cloud', 'Progress vs model'], note: 'Flown every Monday; last flight Mon 07 Dec, 1,140 images.' }),
  ];

  const sen = (id, kind, name, zone, reading, o) => ({ id, type: 'Sensor', kind, name, zone, reading, status: 'online', parent: o && o.equip || 'Z-' + zone, ...o });
  D.sensors = [
    sen('SEN-RAIN-01', 'rain', 'Rain gauge, site office roof', 'office', '0 mm today', { series: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 31, 7, 0, 0], unit: 'mm/day' }),
    sen('SEN-WIND-TC01', 'wind', 'Anemometer, TC-01 jib', 'twA', '14 km/h', { equip: 'TC-01', limit: '72 km/h stop limit' }),
    sen('SEN-WIND-TC02', 'wind', 'Anemometer, TC-02 jib', 'twB', '15 km/h', { equip: 'TC-02', limit: '72 km/h stop limit' }),
    sen('SEN-WIND-TC03', 'wind', 'Anemometer, TC-03 jib', 'twC', '13 km/h', { equip: 'TC-03', limit: '72 km/h stop limit' }),
    sen('SEN-TC02-TEL', 'telemetry', 'TC-02 crane telemetry', 'twB', 'Fault SLW-HYD-12 · isolated', { equip: 'TC-02', status: 'alarm' }),
    sen('SEN-LC-PHA', 'load', 'Load cell, hoist PH-A', 'twA', '1,420 kg last trip', { equip: 'PH-A', limit: 'SWL 2,000 kg' }),
    sen('SEN-LC-PHB', 'load', 'Load cell, hoist PH-B', 'twB', '2,180 kg at 07:55 (trip)', { equip: 'PH-B', limit: 'SWL 2,000 kg', status: 'alarm' }),
    sen('SEN-LC-PHC', 'load', 'Load cell, hoist PH-C', 'twC', '1,650 kg last trip', { equip: 'PH-C', limit: 'SWL 2,000 kg' }),
    sen('SEN-ATT-G1', 'access', 'Biometric attendance turnstiles, Gate 1', 'gate1', `${VQ.fmt(D.workforce.actual)} on site`),
  ];
  /* concrete maturity sensors in Tower C L9 slab (poured 07 Dec): strength estimate in MPa */
  ['N', 'S', 'E', 'W'].forEach((z, i) => D.sensors.push(sen(`SEN-MAT-C9-${i + 1}`, 'maturity', `Maturity sensor ${i + 1}, Tower C L9 ${FZ_NAME[z].toLowerCase()} bay`, 'twC',
    `${[24.6, 23.8, 25.1, 24.2][i]} MPa est.`, { bid: 'C', level: 9, z, parent: D.fzId('C', 9, z), target: '28 MPa to strip soffit props', series: [[8.1, 15.2, 19.8, 22.7, 24.6], [7.8, 14.6, 19.1, 22.0, 23.8], [8.4, 15.7, 20.3, 23.3, 25.1], [8.0, 15.0, 19.6, 22.4, 24.2]][i] })));

  /* ---------- 13. observations: raw detections. 8 weeks of closed history (so trends exist) + the ones behind today's events ---------- */
  D.obsWeeks = Array.from({ length: 8 }, (_, i) => D.addDays('2026-10-19', 7 * i)); /* Mondays, 19 Oct – 07 Dec */
  D.obsCats = {
    edge: { label: 'Edge protection gap', domain: 'Safety', sev: 'high', bids: ['B', 'C'], contractors: ['SC-SAFE', 'SC-APEX'], weekly: [3, 2, 3, 4, 3, 5, 4, 2] },
    tieoff: { label: 'No tie-off within 2 m of an edge', domain: 'Safety', sev: 'high', bids: ['B', 'C'], contractors: ['SC-APEX', 'SC-IRON'], weekly: [2, 2, 1, 2, 2, 3, 2, 1] },
    ppe: { label: 'Hard hat or vest missing', domain: 'Safety', sev: 'medium', bids: ['A', 'B', 'C', 'P'], contractors: ['SC-APEX', 'SC-KIN', 'SC-STN', 'CO-MER', 'SC-IRON'],
      weekly: [9, 8, 8, 7, 6, 6, 5, 3] },
    exclusion: { label: 'Person inside plant swing radius', domain: 'Safety', sev: 'high', bids: ['P'], contractors: ['CO-MER'], weekly: [2, 3, 2, 2, 3, 2, 3, 1] },
    hotwork: { label: 'Hot work without fire watch', domain: 'Safety', sev: 'high', bids: ['P', 'A'], contractors: ['SC-KIN'], weekly: [1, 1, 2, 1, 1, 2, 1, 1] },
    housekeeping: { label: 'Housekeeping or blocked access', domain: 'Safety', sev: 'medium', bids: ['A', 'B', 'C'], contractors: ['SC-STN', 'CO-MER', 'SC-APEX'],
      weekly: [6, 7, 5, 6, 5, 6, 4, 4] },
    storage: { label: 'Material stored off-standard', domain: 'Materials', sev: 'low', bids: ['Y'], contractors: ['CO-MER'], weekly: [3, 2, 3, 2, 2, 3, 2, 1] },
    quality: { label: 'Visual quality flag (rebar or concrete)', domain: 'Quality', sev: 'medium', bids: ['B', 'C'], contractors: ['SC-IRON', 'SC-APEX'], weekly: [2, 1, 2, 2, 1, 2, 3, 1] },
  };
  const OBS_CAMS = { A: ['CAM-A14', 'CAM-A16'], B: ['CAM-B12N', 'CAM-B12S'], C: ['CAM-C9', 'CAM-TC03J', 'CAM-C8'], P: ['CAM-RAMP', 'CAM-B1-PLANT'], Y: ['CAM-YARD1', 'CAM-YARD2'] };
  /* the working deck of a frame on a given date = one above the last slab poured by then */
  const deckOn = (bid, date) => { const rows = D._levels[bid].filter(l => (pourActual(bid, l.n) || '9999') <= date); return rows.length ? Math.min(rows[rows.length - 1].n + 1, D.bld(bid).hi) : 0; };
  D.observations = [];
  (() => {
    const rnd = VQ.rng(1211); let seq = 1;
    Object.entries(D.obsCats).forEach(([cat, c]) => c.weekly.forEach((count, w) => {
      for (let k = 0; k < count; k++) {
        const day = D.addDays(D.obsWeeks[w], Math.floor(rnd() * (w === 7 ? 4 : 6)));
        const at = `${day}T${pad(7 + Math.floor(rnd() * 10))}:${pad(Math.floor(rnd() * 60))}`;
        const bid = c.bids[Math.floor(rnd() * c.bids.length)];
        const level = bid === 'Y' ? null : bid === 'P' ? -1 : bid === 'A' ? 10 + Math.floor(rnd() * 11)
          : ['edge', 'tieoff', 'quality'].includes(cat) ? deckOn(bid, day) : Math.max(1, deckOn(bid, day) - Math.floor(rnd() * 6));
        const locId = bid === 'Y' ? (rnd() < 0.5 ? 'Z-yard1' : 'Z-yard2') : D.levelId(bid, level);
        const camList = OBS_CAMS[bid];
        D.observations.push({ id: 'OBS-' + String(seq++).padStart(4, '0'), type: 'Observation', at, cat, domain: c.domain, label: c.label, sev: c.sev,
          bid: bid === 'Y' ? null : bid, level, locId, parent: locId, cam: camList[Math.floor(rnd() * camList.length)], conf: 80 + Math.floor(rnd() * 17),
          contractor: c.contractors[Math.floor(rnd() * c.contractors.length)], status: 'Closed',
          closedAt: D.addDays(at, 0).replace(/T(\d\d)/, (m, h) => 'T' + pad(Math.min(19, +h + 1 + Math.floor(rnd() * 4)))) });
      }
    }));
    D.observations.sort((a, b) => a.at < b.at ? -1 : 1);
    /* review outcome of each closed vision detection: a reviewer confirmed it or dismissed it as a false positive.
       Dismissals are more likely at lower confidence. Separate seed so the other generated values do not shift. */
    const rv = VQ.rng(4401);
    D.observations.forEach(o => { const pFalse = o.conf >= 92 ? 0.04 : o.conf >= 86 ? 0.09 : 0.17; o.review = rv() < pFalse ? 'Dismissed' : 'Confirmed'; });
  })();
  const obs = (id, at, cat, label, cam, locId, o) => ({ id, type: 'Observation', at, cat, domain: (D.obsCats[cat] || {}).domain || o.domain, label, cam, locId,
    parent: locId, sev: (D.obsCats[cat] || {}).sev || 'medium', status: 'Linked to event', ...o });
  D.observations.push(
    obs('OBS-EV01', '2026-12-07T10:30', 'progress', 'Drone survey: L12 top mat about 35% fixed, south bays bare', 'DR-1', 'LV-B12', { domain: 'Progress', bid: 'B', level: 12, eventId: 'EV-01' }),
    obs('OBS-RAIN-1208', '2026-12-08T18:00', 'weather', 'Rain 31 mm; about 1 shift lost on open decks', 'SEN-RAIN-01', 'Z-office', { domain: 'Weather', sev: 'low', eventId: 'EV-01' }),
    obs('OBS-RAIN-1209', '2026-12-09T18:00', 'weather', 'Rain 7 mm; about half a shift lost', 'SEN-RAIN-01', 'Z-office', { domain: 'Weather', sev: 'low', eventId: 'EV-01' }),
    obs('OBS-EP-1210', '2026-12-10T17:05', 'edge', 'L12 north guardrail tagged complete at end of shift', 'CAM-B12N', 'WF-B12-N', { bid: 'B', level: 12, status: 'Compliant', sev: 'low',
      contractor: 'SC-SAFE' }),
    obs('OBS-EV02-A', '2026-12-11T07:41', 'edge', 'Three guardrail panels removed at C1–D1 for a rebar landing from TC-01', 'CAM-B12N', 'WF-B12-N',
      { bid: 'B', level: 12, conf: 90, contractor: 'SC-APEX', eventId: 'EV-02' }),
    obs('OBS-EV02', '2026-12-11T08:52', 'edge', '6 m guardrail gap; two workers within 2 m of the edge; no tie-off visible', 'CAM-B12N', 'WF-B12-N',
      { bid: 'B', level: 12, conf: 94, contractor: 'SC-SAFE', eventId: 'EV-02' }),
    obs('OBS-EV03', '2026-12-11T08:31', 'quality', 'Top-mat spacing ≈190 c/c on 4 bars, bay B2–C3 (visual estimate)', 'CAM-B12N', 'WF-B12-N',
      { bid: 'B', level: 12, conf: 81, contractor: 'SC-IRON', eventId: 'EV-03' }),
    obs('OBS-EV04', '2026-12-07T17:00', 'delivery', 'No PO-214 vehicle matched at Gate 2 by the due date', 'CAM-GATE2', 'Z-gate2', { domain: 'Materials', sev: 'high', eventId: 'EV-04' }),
    obs('OBS-EV05', '2026-12-09T14:10', 'equipment', 'TC-02 fault SLW-HYD-12; slewing stopped, crane isolated', 'SEN-TC02-TEL', 'Z-twB', { domain: 'Equipment', sev: 'high', eventId: 'EV-05' }),
    obs('OBS-EV06', '2026-12-11T08:05', 'exclusion', 'Person inside EX-07 swing radius; no banksman visible', 'CAM-RAMP', 'WF-P-RAMP', { bid: 'P', level: -1, conf: 89, contractor: 'CO-MER', eventId: 'EV-06' }),
    obs('OBS-EV07', '2026-12-11T07:48', 'hotwork', 'Welding with no fire watch; insulation rolls about 4 m away', 'CAM-B1-PLANT', 'WF-P-B1', { bid: 'P', level: -1, conf: 87, contractor: 'SC-KIN', eventId: 'EV-07' }),
    obs('OBS-EV08', '2026-12-11T08:00', 'attendance', 'CREW-B12-RF: 22 of 30 fixers badged in', 'SEN-ATT-G1', 'WF-B12-N', { domain: 'Workforce', sev: 'medium', contractor: 'SC-IRON', eventId: 'EV-08' }),
    obs('OBS-EV09', '2026-12-10T16:20', 'quality', 'Honeycombing on column C-07, about 0.3 m²', 'CAM-C8', 'WF-C8-COL', { bid: 'C', level: 8, conf: 86, contractor: 'SC-APEX', eventId: 'EV-09' }),
    obs('OBS-EV10', '2026-12-10T11:05', 'model', 'Site scan: sleeve SL-16-14 through the web of beam B-16-07', 'CAM-A16', 'WF-A16-MEP', { domain: 'Engineering', bid: 'A', level: 16, contractor: 'SC-KIN', eventId: 'EV-10' }),
    obs('OBS-EV11', '2026-12-11T08:40', 'ppe', 'Two workers without hard hats near the L10 props', 'CAM-C9', 'WF-C9-DECK', { bid: 'C', level: 9, conf: 92, contractor: 'SC-APEX', eventId: 'EV-11' }),
    obs('OBS-EV12', '2026-12-11T07:15', 'housekeeping', 'Debris narrows the L14 stair landing to about 0.5 m', 'CAM-A14', 'FZ-A14-Core', { bid: 'A', level: 14, conf: 88, contractor: 'SC-STN', eventId: 'EV-12' }),
    obs('OBS-EV13', '2026-12-10T17:30', 'storage', 'About 120 cement bags on bare ground, uncovered', 'CAM-YARD2', 'Z-yard2', { conf: 90, contractor: 'CO-MER', eventId: 'EV-13' }),
    obs('OBS-EV14', '2026-12-11T07:55', 'equipment', 'PH-B overload trip: 2,180 kg against SWL 2,000 kg', 'SEN-LC-PHB', 'Z-twB', { domain: 'Equipment', sev: 'low', contractor: 'CO-MER', eventId: 'EV-14' }),
  );

  /* ---------- 14. inspections and hold points, NCRs ---------- */
  const ins = (id, title, kind, o) => ({ id, type: 'Inspection', title, name: `${id} · ${title}`, kind, parent: o.bid ? (o.level != null ? D.levelId(o.bid, o.level) : 'BLD-' + o.bid) : 'SITE-SBP', ...o });
  D.inspections = [
    ins('ITP-STR-07', 'Pre-pour hold point, Tower B L12 slab', 'Hold point', { bid: 'B', level: 12, activity: 'ACT-B12-SLAB', spec: 'ITP-STR', drawing: 'S-B-12-042',
      scheduled: '2026-12-12T16:00', result: 'Pending', holdPoint: true, by: 'SH-QA', approver: 'SH-EOR',
      note: 'Bay B2–C3 must be re-spaced and tape-checked before release. North segment first if INT-06 goes ahead.' }),
    ins('ITP-STR-07-B11', 'Pre-pour hold point, Tower B L11 slab', 'Hold point', { bid: 'B', level: 11, spec: 'ITP-STR', done: '2026-11-25T16:30', result: 'Pass', holdPoint: true, by: 'SH-QA', approver: 'SH-EOR' }),
    ins('ITP-STR-07-C9', 'Pre-pour hold point, Tower C L9 slab', 'Hold point', { bid: 'C', level: 9, spec: 'ITP-STR', done: '2026-12-06T15:40', result: 'Pass', holdPoint: true, by: 'SH-QA', approver: 'SH-EOR' }),
    ins('ITP-STR-05-B13', 'Column-cage hold point, Tower B L13', 'Hold point', { bid: 'B', level: 13, activity: 'ACT-B13-COL', spec: 'ITP-STR', drawing: 'S-B-13-050',
      scheduled: '2026-12-18T10:00', result: 'Pending', holdPoint: true, by: 'SH-QA', approver: 'SH-EOR' }),
    ins('ITP-STR-09-C8', 'Post-strip inspection, Tower C L8 columns', 'Inspection', { bid: 'C', level: 8, activity: 'ACT-C8-REP', spec: 'ITP-STR', drawing: 'S-C-08-020',
      done: '2026-12-10T16:20', result: 'Fail', ncr: 'NCR-031', by: 'SH-QA' }),
    ins('ITP-MEP-12-A16', 'Above-ceiling services inspection, Tower A L16', 'Inspection', { bid: 'A', level: 16, activity: 'ACT-A16-MEP', drawing: 'M-A-16-210',
      scheduled: '2026-12-18T11:00', result: 'On hold', by: 'SH-MEP', note: 'Waiting for the RFI-118 answer.' }),
    ins('ITP-FCD-03-A15', 'Facade unit installation check, Tower A L15', 'Inspection', { bid: 'A', level: 15, activity: 'ACT-A-FCD', drawing: 'F-A-EL-301',
      done: '2026-12-09T15:00', result: 'Pass', by: 'SH-QA' }),
    ins('INS-EP-B12', 'Edge-protection tag inspection, Tower B L12', 'Safety inspection', { bid: 'B', level: 12, spec: 'HSE-WAH-04', drawing: 'HSE-B12-EP',
      done: '2026-12-10T17:05', result: 'Pass', by: 'SH-SAFE', note: 'Tagged complete at end of shift; panels at C1–D1 removed at 07:41 on 11 Dec.' }),
    ins('INS-HSE-W49', 'Weekly HSE inspection, week 49', 'Safety inspection', { done: '2026-12-05T11:00', result: 'Pass', score: 86, by: 'SH-HSE', spec: 'HSE-PPE-01' }),
    ins('INS-HW-B1', 'Hot-work permit audit, B1 plant room', 'Safety inspection', { bid: 'P', level: -1, spec: 'HSE-HW-02', done: '2026-12-11T08:10', result: 'Fail', by: 'SH-SO' }),
    ins('INS-TC02-TE', 'TC-02 thorough examination after repair', 'Statutory examination', { equip: 'TC-02', spec: 'SPEC-LFT-01', scheduled: '2026-12-12T16:00',
      result: 'Pending', by: 'SH-PLANT' }),
    ins('INS-PHB-WK', 'Hoist PH-B weekly check', 'Equipment inspection', { equip: 'PH-B', spec: 'SPEC-LFT-01', done: '2026-12-07T08:00', result: 'Pass', by: 'SH-PLANT' }),
    ins('INS-STO-Y2', 'Material storage audit, Yard 2', 'Audit', { spec: 'SPEC-STO-01', done: '2026-12-04T15:00', result: 'Pass', by: 'SH-LOG' }),
  ];

  const ncr = (id, title, bid, level, raised, status, o) => ({ id, type: 'Deviation', kind: 'NCR', title, name: `${id} · ${title}`, bid, level, raised, status,
    parent: D.levelId(bid, level), ...o });
  D.ncrs = [
    ncr('NCR-031', 'Honeycombing on column C-07 after stripping', 'C', 8, '2026-12-10T17:05', 'Open', { contractor: 'SC-APEX', spec: 'SPEC-CON-03', costLakh: 0.8, event: 'EV-09' }),
    ncr('NCR-032', 'Fire-stopping incomplete at riser penetrations, Tower A L11', 'A', 11, '2026-12-08T12:30', 'Open', { contractor: 'SC-KIN', spec: 'HSE-HW-02', costLakh: 0.6 }),
    ncr('NCR-030', 'Podium B2 waterproofing lap short at grid P4', 'P', -2, '2026-11-18T11:00', 'Closed', { closed: '2026-11-28', contractor: 'CO-MER', costLakh: 1.4 }),
    ncr('NCR-029', 'Tower A facade bracket line out of tolerance at L12', 'A', 12, '2026-11-03T15:20', 'Closed', { closed: '2026-11-20', contractor: 'SC-GLZ', costLakh: 2.1 }),
    ncr('NCR-028', 'Tower B L9 cover blocks spaced too far apart', 'B', 9, '2026-11-05T09:40', 'Closed', { closed: '2026-11-06', contractor: 'SC-IRON', costLakh: 0.3 }),
    ncr('NCR-027', 'Tower A L6 blockwork bond and wall ties', 'A', 6, '2026-10-21T14:00', 'Closed', { closed: '2026-11-02', contractor: 'CO-MER', costLakh: 0.9 }),
    ncr('NCR-026', 'Tower C L5 column out of plumb by 14 mm', 'C', 5, '2026-10-30T10:15', 'Closed', { closed: '2026-11-12', contractor: 'SC-APEX', costLakh: 1.1 }),
  ];

  /* ---------- 15. findings: hazards, defects, deviations (each tied to an event or an intervention) ---------- */
  const fnd = (id, type, name, locId, o) => ({ id, type, name, locId, parent: locId, status: 'Open', ...o });
  D.hazards = [
    fnd('HZ-01', 'Hazard', 'Fall from height at the open L12 north edge', 'WF-B12-N', { event: 'EV-02', spec: 'HSE-WAH-04', sev: 'critical' }),
    fnd('HZ-02', 'Hazard', 'Plant–person contact in the EX-07 swing radius', 'WF-P-RAMP', { event: 'EV-06', spec: 'HSE-PLT-03', sev: 'high', equip: 'EX-07' }),
    fnd('HZ-03', 'Hazard', 'Fire from hot work near combustible insulation', 'WF-P-B1', { event: 'EV-07', spec: 'HSE-HW-02', sev: 'high' }),
    fnd('HZ-04', 'Hazard', 'Head injury from falling objects, Tower C L9 deck', 'WF-C9-DECK', { event: 'EV-11', spec: 'HSE-PPE-01', sev: 'medium' }),
    fnd('HZ-05', 'Hazard', 'Blocked escape route, Tower A L14 stair core', 'FZ-A14-Core', { event: 'EV-12', spec: 'HSE-HK-05', sev: 'medium' }),
    fnd('HZ-06', 'Hazard', 'Hoist overload on PH-B', 'Z-twB', { event: 'EV-14', spec: 'SPEC-LFT-01', sev: 'low', equip: 'PH-B' }),
    fnd('HZ-07', 'Hazard', 'Suspended loads over the north workfront during extra lifts', 'WF-B12-N', { event: null, sev: 'high', ints: ['INT-02', 'INT-05'],
      status: 'Planned control', note: 'Created by the recovery lifts: needs a lift plan and an exclusion zone under the load path.' }),
  ];
  D.defects = [
    fnd('DF-01', 'Defect', 'Honeycombing on column C-07, about 0.3 m²', 'WF-C8-COL', { event: 'EV-09', bim: 'BIM-C8-C07', ncr: 'NCR-031', img: 'cx-honeycomb.jpg' }),
    fnd('DF-02', 'Defect', 'TC-02 slewing-drive hydraulic motor failure', 'Z-twB', { event: 'EV-05', equip: 'TC-02', img: 'cx-crane-slew.jpg' }),
    fnd('DF-03', 'Defect', 'Hairline shrinkage crack, Tower A L5 slab', 'LV-A5', { event: null, status: 'Closed', img: 'cx-crack.jpg', note: 'Epoxy-injected 03 Nov; no movement since.' }),
  ];
  D.deviations = [
    fnd('DV-01', 'Deviation', 'Top-mat spacing ≈190 c/c against 150 c/c, bay B2–C3', 'WF-B12-N', { event: 'EV-03', from: 'S-B-12-042', bim: 'BIM-B12-B2C3' }),
    fnd('DV-02', 'Deviation', 'L12 slab 3 days behind the baseline pour', 'LV-B12', { event: 'EV-01', from: 'SCH-MASTER' }),
    fnd('DV-03', 'Deviation', `PO-214 balance ${D.pos[0].daysLate} days past due`, 'Z-gate2', { event: 'EV-04', from: 'PO-214' }),
    fnd('DV-04', 'Deviation', 'Rebar crew 22 against 30 planned', 'WF-B12-N', { event: 'EV-08', from: 'SCH-LA3W' }),
    fnd('DV-05', 'Deviation', 'Sleeve SL-16-14 through beam B-16-07, against the coordinated drawing', 'WF-A16-MEP', { event: 'EV-10', from: 'M-A-16-210', bim: 'BIM-A16-SL14' }),
    fnd('DV-06', 'Deviation', 'Cement on bare ground, against the storage specification', 'Z-yard2', { event: 'EV-13', from: 'SPEC-STO-01' }),
  ];

  /* ---------- 16. events: the 14 active events, each with a full investigation ----------
     evidence boxes are [mediaBoxKey, label, tone]; 'a|b' means "use box a, or b if the photo has no a" (PLAN §9).
     causes are probable causes with weights that sum to 100; the event screens must call them probable, not findings. */
  const P214 = D.pos.find(p => p.id === 'PO-214');
  const TC02 = D.equipment.find(e => e.id === 'TC-02');
  const RF = D.crews.find(c => c.id === 'CREW-B12-RF');
  const fmtL = n => VQ.fmt(n);
  const slipCr = Math.round(D.l12.slipDays * D.delayCr * 100) / 100;
  const ev = o => ({ type: 'Event', status0: 'Open', ...o, parent: o.locId });
  D.events = [
    ev({ id: 'EV-01', domain: 'Schedule', sev: 'high', title: `Tower B L12 slab 3 days behind (pour ${D.l12.slipDays} days late if nothing changes)`,
      short: 'L12 slab delay', where: 'Tower B · L12', loc: { site: 'twB', bid: 'B', level: 12 }, locId: 'LV-B12',
      detectedAt: '2026-12-11T06:00', source: { kind: 'system', id: 'SCH-MASTER', label: 'Schedule sync (P6) + drone progress survey' }, conf: null,
      activity: 'ACT-B12-SLAB', requirement: { ids: ['SCH-MASTER', 'MS-B12'], text: `Master programme Rev 7: L12 slab cast by ${D.fmtDate(D.l12.baselinePour, 'w')} on a ${D.l12.cyclePlan}-day slab cycle.` },
      responsible: ['SH-CM-B', 'SH-PLN'], contractors: ['SC-APEX', 'SC-IRON'],
      summary: `The L12 slab was due to be poured on ${D.fmtDate(D.l12.baselinePour, 'w')}. Formwork and the bottom mat are complete; the top mat is about a third fixed. ` +
        `${P214.outstanding} t of PO-214 rebar has not arrived, TC-02 is down and the rebar crew is short. If nothing changes the pour moves to ${D.fmtDate(D.l12.doNothingPour, 'w')}, ` +
        'and every later Tower B slab, topping out and handover move with it.',
      evidence: [
        { file: 'cx-tower-b.jpg', boxes: [['top', 'L12 deck · top mat ≈35%', 'warn'], ['crane', 'TC-02 · down since 09 Dec', 'crit']], cam: 'DR-1', t: '07 Dec 10:30',
          caption: 'Drone survey, Mon 07 Dec: L12 formwork and bottom mat in place, top mat started on the north bays only.' },
        { file: 'cx-rebar-slab.jpg', boxes: [['bay', 'North bays · top mat partly fixed', 'warn']], cam: 'CAM-B12N', t: '11 Dec 08:30', caption: 'L12 north workfront this morning.' },
        { file: 'cx-rebar-stock.jpg', boxes: [['stock', 'T16 stock · 2.4 t', 'warn']], cam: 'CAM-YARD1', t: '11 Dec 07:00', caption: 'Yard 1: T16 bars left for the top mat.' },
      ],
      causes: [
        { title: 'Rebar shortage · PO-214', weight: 42, ids: ['EV-04', 'PO-214', 'MAT-REBAR'],
          text: `${P214.outstanding} t of Fe550D outstanding since ${D.fmtDate(P214.due)}; the L12 top mat needs ${P214.alloc[0].t} t of it.` },
        { title: 'TC-02 downtime', weight: 24, ids: ['EV-05', 'TC-02'],
          text: `Tower B lifts down from ${TC02.liftsPlan} to ${TC02.liftsNow} a day since 09 Dec 14:10; rebar bundles and formwork wait for TC-01.` },
        { title: `Rebar crew at ${RF.actual} of ${RF.planned}`, weight: 21, ids: ['EV-08', 'CREW-B12-RF'],
          text: `Ironclad has fielded ${RF.actual} fixers for three days; top-mat fixing runs at about 70% of plan.` },
        { title: 'Rain on 8–9 Dec', weight: 13, ids: ['OBS-RAIN-1208', 'OBS-RAIN-1209', 'SEN-RAIN-01'], text: '31 mm on 8 Dec and 7 mm on 9 Dec cost 1.5 shifts on the open deck.' },
      ],
      impacts: [
        { kind: 'schedule', title: `L12 pour ${D.fmtDate(D.l12.doNothingPour, 'w')}`, text: `${D.l12.slipDays} days after the baseline of ${D.fmtDate(D.l12.baselinePour, 'w')}.`, ids: ['ACT-B12-SLAB', 'MS-B12'] },
        { kind: 'schedule', title: 'Tower B topping out moves', text: 'Every later slab cycle moves by the same days; the forecast assumes 7-day cycles from L13.', ids: ['MS-B-TOP', 'ACT-B13-SLAB'] },
        { kind: 'schedule', title: 'Project completion moves', text: `${D.project.priorSlipDays} days of earlier slip plus the L12 days, against the ${D.fmtDate(D.project.baseline, 'y')} baseline.`, ids: ['MS-HANDOVER'] },
        { kind: 'cost', title: `₹${slipCr.toFixed(2)} cr estimated exposure`, text: `${D.l12.slipDays} critical-path days × ₹${D.project.delayLakhPerDay} lakh a day of prolongation.`, ids: ['COST-L12'], basis: 'Estimated' },
        { kind: 'work', title: 'Tower C L10 waits for the same steel', text: `${P214.alloc[2].t} t of the PO-214 balance is for the Tower C L10 bottom mat (about 8 days of float).`, ids: ['ACT-C10-SLAB'] },
      ],
      linked: ['EV-04', 'EV-05', 'EV-08', 'EV-03'], risks: ['R-01', 'R-11', 'R-16'], findings: ['DV-02'], obs: ['OBS-EV01', 'OBS-RAIN-1208', 'OBS-RAIN-1209'],
      timeline: [
        { t: '26 Nov', text: 'L11 slab poured, 5 days ahead of baseline.' }, { t: '07 Dec 17:00', text: 'PO-214 balance not delivered on the due date.', tone: 'crit' },
        { t: '08–09 Dec', text: 'Rain: 1.5 shifts lost on the deck.' }, { t: '09 Dec 14:10', text: 'TC-02 stops with a slewing-drive fault.', tone: 'crit' },
        { t: '11 Dec 06:00', text: 'Schedule sync flags L12 three days behind; forecast pour 17 Dec.' }],
    }),
    ev({ id: 'EV-02', domain: 'Safety', sev: 'critical', title: 'Unprotected slab edge, north workfront', short: 'Unprotected edge',
      where: 'Tower B · L12 · North', loc: { site: 'twB', bid: 'B', level: 12, z: 'N', wf: 'WF-B12-N', bay: 'C1–D1' }, locId: 'WF-B12-N',
      detectedAt: '2026-12-11T08:52', source: { kind: 'camera', id: 'CAM-B12N', label: 'CAM-B12N · jib cam on TC-01' }, conf: 94,
      activity: 'ACT-B12-SLAB', requirement: { ids: ['HSE-WAH-04', 'HSE-B12-EP'], text: 'HSE-WAH-04: edge protection on all open slab edges; 100% tie-off within 2 m of an unprotected edge.' },
      responsible: ['SH-SAFE', 'SH-APEX'], contractors: ['SC-SAFE', 'SC-APEX'],
      summary: 'CAM-B12N shows a 6 m gap in the guardrail on the north slab edge of L12, between grid C1 and D1, with two workers within 2 m of the edge and no harness tie-off visible. ' +
        'L12 is about 43 m above ground.',
      evidence: [
        { file: 'cx-slab-edge.jpg', boxes: [['edge', 'Guardrail gap · 6 m', 'crit'], ['worker', 'Worker < 2 m from edge · no tie-off', 'crit']], cam: 'CAM-B12N', t: '11 Dec 08:52:14',
          caption: 'Detection frame. Two workers fixing edge bars inside the gap.' },
        { file: 'cx-guardrail.jpg', boxes: [['rail', 'Guardrail in place · tagged 17:05', '']], cam: 'CAM-B12N', t: '10 Dec 17:05',
          caption: 'Reference: the same run tagged complete at the end of the last shift.' },
      ],
      causes: [
        { title: 'Panels removed for a crane landing', weight: 46, ids: ['OBS-EV02-A', 'TC-01'], text: 'Three panels at C1–D1 were taken out at 07:41 to land rebar from TC-01 and not put back.' },
        { title: 'No control on temporary removal', weight: 24, ids: ['HSE-WAH-04', 'SC-SAFE'], text: 'No permit or sign-off is needed to remove a panel, so nobody owned putting it back.' },
        { title: 'Edge bars being fixed at the gap', weight: 18, ids: ['CREW-B12-RF'], text: 'The crew was fixing top-mat edge bars along grid line 1, right at the opening.' },
        { title: 'No anchor points on L12', weight: 12, ids: ['WF-B12-N'], text: 'Lifeline anchors for L12 were planned after the pour, so tie-off was not possible.' },
      ],
      impacts: [
        { kind: 'safety', title: 'Potential fatal fall', text: 'A fall from L12 is about 43 m. Two people were exposed for at least 70 minutes.', ids: ['HZ-01'] },
        { kind: 'work', title: 'North-edge fixing paused', text: 'Stop work at the edge pauses edge-bar fixing for about 2 hours; no critical-path effect if the rail is back by 12:00.', ids: ['ACT-B12-SLAB'] },
        { kind: 'compliance', title: 'Procedure breach', text: 'HSE-WAH-04 clauses 4.2 and 4.5; reportable in the weekly client HSE return.', ids: ['HSE-WAH-04'] },
      ],
      linked: ['EV-01', 'EV-11'], risks: ['R-05'], findings: ['HZ-01'], obs: ['OBS-EP-1210', 'OBS-EV02-A', 'OBS-EV02'], outcomes: ['OUT-02', 'OUT-03'],
      timeline: [
        { t: '10 Dec 17:05', text: 'Guardrail tagged complete (INS-EP-B12).', tone: 'good' }, { t: '07:41', text: 'Three panels removed at C1–D1 for a TC-01 rebar landing.' },
        { t: '08:52', text: 'CAM-B12N detects the 6 m gap and two workers at the edge.', tone: 'crit' },
        { t: '08:58', text: 'Stop-work instruction to the north edge.' }, { t: '09:02', text: 'Crew behind a 2 m barricade.' }],
    }),
    ev({ id: 'EV-03', domain: 'Quality', sev: 'high', title: 'Top-mat rebar spacing exceeds drawing, bay B2–C3', short: 'Rebar spacing',
      where: 'Tower B · L12 · Bay B2–C3', loc: { site: 'twB', bid: 'B', level: 12, z: 'N', wf: 'WF-B12-N', bay: 'B2–C3' }, locId: 'WF-B12-N',
      detectedAt: '2026-12-11T08:31', source: { kind: 'camera', id: 'CAM-B12N', label: 'CAM-B12N · jib cam on TC-01' }, conf: 81,
      caveat: 'Visual estimate, field tape check required.', activity: 'ACT-B12-SLAB',
      requirement: { ids: ['S-B-12-042', 'SPEC-RF-02', 'ITP-STR-07'], text: 'Drawing S-B-12-042 Rev C: T16 at 150 mm centres in bay B2–C3 (tolerance ±10 mm). Hold point ITP-STR-07 before the pour.' },
      responsible: ['SH-QA', 'SH-IRON', 'SH-EOR'], contractors: ['SC-IRON'],
      summary: 'In bay B2–C3 of the north workfront the top-mat bars look about 190 mm apart on 4 bars. Drawing S-B-12-042 Rev C specifies T16 at 150 mm centres. ' +
        'This is a visual estimate from CAM-B12N; a tape check on the deck is needed.',
      evidence: [
        { file: 'cx-rebar-closeup.jpg', boxes: [['wide', '≈190 c/c · 4 bars (visual estimate)', 'warn'], ['ok', '150 c/c', 'info']], cam: 'CAM-B12N', t: '11 Dec 08:31:40',
          caption: 'Spacing estimated from the bar diameter in frame. Not a measurement.' },
        { file: 'cx-rebar-slab.jpg', boxes: [['bay', 'Bay B2–C3', 'warn']], cam: 'CAM-B12N', t: '11 Dec 08:31', caption: 'Where the bay sits on the north workfront.' },
        { file: 'cx-drawing.jpg', boxes: [], cam: null, t: 'Rev C · 18 Nov', caption: 'S-B-12-042 Rev C tightened bay B2–C3 from 200 to 150 mm centres.' },
      ],
      causes: [
        { title: 'Bars set out from superseded Rev B', weight: 45, ids: ['S-B-12-042'], text: 'Rev C (18 Nov) changed the bay to 150 c/c; a Rev B copy (200 c/c) was still in the workfront box.' },
        { title: 'Bar schedule not updated', weight: 20, ids: ['WF-Y1-BBS'], text: 'The bay B2–C3 bar-bending schedule in Yard 1 still shows the Rev B bar count.' },
        { title: 'Short crew, time pressure', weight: 20, ids: ['EV-08', 'CREW-B12-RF'], text: `${RF.actual} of ${RF.planned} fixers trying to catch up on the top mat.` },
        { title: 'No intermediate check', weight: 15, ids: ['ITP-STR-07'], text: 'The first formal check is the pre-pour hold point, after the whole mat is tied.' },
      ],
      impacts: [
        { kind: 'quality', title: 'Catch it now: ₹2.6 lakh, 0 days', text: 'Re-space before the pour while waiting for steel. Adds nothing to the critical path.', ids: ['INT-10', 'COST-RESPACE'], basis: 'Estimated' },
        { kind: 'quality', title: 'If missed: ~₹48 lakh and ~12 days', text: 'Post-pour investigation, cores and strengthening of the bay.', ids: ['COST-STRENGTHEN'], basis: 'Estimated' },
        { kind: 'work', title: 'Hold point cannot release', text: 'ITP-STR-07 needs the tape check and re-spacing; approval to pour is the Engineer of Record’s representative’s.', ids: ['ITP-STR-07'] },
      ],
      linked: ['EV-01', 'EV-08'], risks: ['R-06'], findings: ['DV-01'], obs: ['OBS-EV03'], outcomes: ['OUT-04'],
      timeline: [
        { t: '18 Nov', text: 'S-B-12-042 Rev C issued: bay B2–C3 to T16 @ 150 c/c.' }, { t: '10 Dec', text: 'Top mat started on the north bays.' },
        { t: '08:31', text: 'CAM-B12N flags spacing ≈190 c/c on 4 bars (81%).', tone: 'crit' }, { t: '08:44', text: 'QA/QC assigns a tape check.' }],
    }),
    ev({ id: 'EV-04', domain: 'Materials', sev: 'high', title: `PO-214 rebar: ${P214.outstanding} t outstanding, ${P214.daysLate} days late`, short: 'PO-214 late',
      where: 'Gate 2 / Rebar yard', loc: { site: 'gate2' }, locId: 'Z-gate2',
      detectedAt: '2026-12-07T17:00', source: { kind: 'system', id: 'CAM-GATE2', label: 'PO tracking + Gate 2 ANPR' }, conf: null, activity: 'ACT-B12-SLAB',
      requirement: { ids: ['PO-214'], text: `PO-214: ${P214.qty} t Fe550D due ${D.fmtDate(P214.due, 'y')}.` }, responsible: ['SH-PROC', 'SH-LOG'], contractors: ['SUP-STEELCO'],
      summary: `PO-214 with SteelCo Distributors: ${P214.qty} t of Fe550D ordered, ${P214.delivered} t delivered, ${P214.outstanding} t outstanding since the ${D.fmtDate(P214.due)} due date. ` +
        `SteelCo's revised ETA is ${D.fmtDT(P214.eta)}, citing truck availability on the Hosur Road corridor.`,
      evidence: [
        { file: 'cx-rebar-stock.jpg', boxes: [['stock', 'T16 stock · 2.4 t', 'warn']], cam: 'CAM-YARD1', t: '11 Dec 07:00', caption: 'Yard count this morning.' },
        { file: 'cx-steel-truck.jpg', boxes: [['load', 'Last PO-214 load · 04 Dec', 'info']], cam: 'CAM-GATE2', t: '04 Dec 10:15', caption: 'The second 12 t load, the last one received.' },
        { file: 'cx-site-gate.jpg', boxes: [['truck|gate', 'No PO-214 vehicle since 04 Dec', 'warn']], cam: 'CAM-GATE2', t: '07 Dec 17:00', caption: 'ANPR at Gate 2 on the due date.' },
      ],
      causes: [
        { title: 'Trucks on the Hosur Road corridor', weight: 50, ids: ['SUP-STEELCO'], text: 'SteelCo could not get a trailer for the last 18 t; the corridor is congested.' },
        { title: 'Split dispatch, no buffer', weight: 25, ids: ['PO-214'], text: 'The PO was split into three loads with the largest last, and no site buffer stock.' },
        { title: 'No alternate pre-approved', weight: 15, ids: ['SUP-METRO'], text: 'MetroSteel was not on the approved list for Tower B until this week.' },
        { title: 'Late escalation', weight: 10, ids: ['SH-PROC'], text: 'The miss on 07 Dec was chased by phone; escalation started on 10 Dec.' },
      ],
      impacts: P214.alloc.map(a => ({ kind: 'work', title: `${a.what}: ${a.t} t`, text: 'Cannot finish until the steel arrives.', ids: [a.act] })).concat([
        { kind: 'schedule', title: 'Largest share of the L12 delay', text: 'Weighted 42 of 100 in the L12 delay causes.', ids: ['EV-01'] }]),
      linked: ['EV-01'], risks: ['R-02', 'R-01'], findings: ['DV-03'], obs: ['OBS-EV04'], outcomes: ['OUT-05'],
      options: [
        { title: 'Wait for SteelCo', text: `ETA ${D.fmtDT(P214.eta)}. No extra cost.`, ints: ['INT-01'] },
        { title: 'MetroSteel 10 t', text: 'On site 12 Dec 07:00 at ₹6,000/t over the PO rate.', ints: ['INT-04'] },
        { title: 'Resequence L12 into two pours', text: 'North segment first with the steel on hand.', ints: ['INT-06'] },
      ],
      timeline: [
        { t: '01 Dec', text: 'Load 1: 12 t received.', tone: 'good' }, { t: '04 Dec', text: 'Load 2: 12 t received.', tone: 'good' },
        { t: '07 Dec 17:00', text: 'Load 3 (18 t) missed the due date.', tone: 'crit' }, { t: '10 Dec', text: 'Escalated to SteelCo; revised ETA 12 Dec 18:00.' }],
    }),
    ev({ id: 'EV-05', domain: 'Equipment', sev: 'high', title: 'TC-02 down: slewing-drive hydraulic fault', short: 'TC-02 down',
      where: 'Tower B · crane TC-02', loc: { site: 'twB', bid: 'B', equip: 'TC-02' }, locId: 'Z-twB',
      detectedAt: TC02.downSince, source: { kind: 'sensor', id: 'SEN-TC02-TEL', label: 'TC-02 telemetry (fault SLW-HYD-12)' }, conf: null, activity: 'ACT-B12-SLAB',
      requirement: { ids: ['SPEC-LFT-01', 'L-SITE-001'], text: `Lift plan: ${TC02.liftsPlan} lifts a day on Tower B for the slab cycle.` },
      responsible: ['SH-PLANT', 'SH-CRW'], contractors: ['SC-CRW'],
      summary: `TC-02 stopped at 09 Dec 14:10 with a slewing-drive hydraulic motor fault (code SLW-HYD-12). Craneworks opened WO-87; the replacement motor is due ${D.fmtDT(TC02.partEta)}. ` +
        `Tower B lifts are down from ${TC02.liftsPlan} a day to ${TC02.liftsNow}, all through TC-01's reach over the north half.`,
      evidence: [
        { file: 'cx-crane-slew.jpg', boxes: [['slew', 'Slewing drive · fault reported', 'crit']], cam: null, by: 'Craneworks inspection photo', t: '09 Dec 16:30',
          caption: 'Oil at the motor housing seal, photographed by the Craneworks engineer.' },
        { file: 'cx-tower-crane.jpg', boxes: [['crane', 'TC-02 · parked, jib free to weathervane', 'warn']], cam: 'CAM-TC01H', t: '11 Dec 08:00', caption: 'TC-02 seen from the TC-01 hook cam.' },
      ],
      causes: [
        { title: 'Motor seal wear, internal leakage', weight: 55, ids: ['DF-02'], text: 'Oil at the housing and pressure loss under load point to worn motor seals.' },
        { title: 'Overdue 500-hour service', weight: 25, ids: ['WO-79'], text: 'The service was deferred 18 days to keep the slab cycle.' },
        { title: 'High duty cycle', weight: 12, ids: ['TC-02'], text: 'About 22% more lifts than planned over the last six weeks.' },
        { title: 'Oil contamination', weight: 8, ids: ['TC-02'], text: 'To be confirmed by the oil sample sent on 10 Dec.' },
      ],
      impacts: [
        { kind: 'work', title: `L12 rebar lifts: ${TC02.liftsNow} a day, plan ${TC02.liftsPlan}`, text: 'Only bundles within TC-01’s reach (north half) can be landed.', ids: ['ACT-B12-SLAB', 'TC-01'] },
        { kind: 'work', title: 'L12 formwork shifting', text: 'South-bay formwork cannot be lifted to L13.', ids: ['ACT-B13-SLAB'] },
        { kind: 'work', title: 'L13 column cages', text: 'Prefabricated cages wait in Yard 1.', ids: ['ACT-B13-COL'] },
        { kind: 'work', title: 'Tower B MEP riser material', text: 'Moved to hoist PH-B, which tripped on overload this morning.', ids: ['EV-14', 'PH-B'] },
      ],
      linked: ['EV-01', 'EV-14'], risks: ['R-03', 'R-01'], findings: ['DF-02'], obs: ['OBS-EV05'], outcomes: ['OUT-01'],
      options: [
        { title: 'TC-01 night-shift lifts', text: '+12 lifts a day to the north half.', ints: ['INT-02'] },
        { title: 'MC-50 mobile crane, 3 days', text: '+10 lifts a day from the staging spot north of Tower B; ₹2.4 lakh a day.', ints: ['INT-05'] },
        { title: 'Repair TC-02 (WO-87)', text: `Motor due ${D.fmtDT(TC02.partEta)}; fit, test, examination.`, ints: ['INT-13'] },
      ],
      timeline: [
        { t: '21 Nov', text: 'WO-79 500-hour service deferred.' }, { t: '09 Dec 14:10', text: 'Fault SLW-HYD-12; crane isolated.', tone: 'crit' },
        { t: '09 Dec 14:40', text: 'WO-87 opened with Craneworks.' }, { t: '10 Dec', text: 'Motor dispatched from Chennai; ETA 12 Dec 10:00.' }],
    }),
    ev({ id: 'EV-06', domain: 'Safety', sev: 'high', title: 'Person inside excavator swing radius, basement ramp', short: 'Swing radius',
      where: 'Podium · basement ramp', loc: { site: 'ramp', bid: 'P', level: -1, wf: 'WF-P-RAMP', equip: 'EX-07' }, locId: 'WF-P-RAMP',
      detectedAt: '2026-12-11T08:05', source: { kind: 'camera', id: 'CAM-RAMP', label: 'CAM-RAMP · PTZ' }, conf: 89, activity: 'ACT-P-RAMP',
      requirement: { ids: ['HSE-PLT-03'], text: 'HSE-PLT-03: exclusion zone of the slewing radius plus 1 m; banksman for every move near people.' },
      responsible: ['SH-CM-P', 'SH-SO'], contractors: ['CO-MER'],
      summary: 'At 08:05 CAM-RAMP saw a person walk inside the slewing radius of excavator EX-07 while it was trenching at the basement ramp. No banksman was visible and the barrier at the ramp crossing was open.',
      evidence: [{ file: 'cx-excavator.jpg', boxes: [['machine', 'EX-07 · slewing', 'warn'], ['person|zone', 'Person inside swing radius', 'crit']], cam: 'CAM-RAMP', t: '11 Dec 08:05:22',
        caption: 'Detection frame at the ramp crossing.' }],
      causes: [
        { title: 'No hard barrier at the crossing', weight: 45, ids: ['C-P-RAMP-07'], text: 'The pedestrian crossing moved east on Rev C; the old gap in the barrier is still open.' },
        { title: 'Banksman away', weight: 30, ids: ['CREW-P-CIV'], text: 'The banksman was helping unload pipes at the trench end.' },
        { title: 'Shortcut to B1', weight: 25, ids: ['WF-P-B1'], text: 'The ramp is the quickest way to the B1 plant room from the welfare block.' },
      ],
      impacts: [{ kind: 'safety', title: 'Struck-by or crush injury', text: 'EX-07 counterweight swings within 1 m of the walkway edge.', ids: ['HZ-02'] },
        { kind: 'work', title: 'Trenching paused 25 minutes', text: 'No schedule effect; the trench has float.', ids: ['ACT-P-RAMP'] }],
      linked: [], risks: ['R-09'], findings: ['HZ-02'], obs: ['OBS-EV06'], outcomes: ['OUT-09'],
      timeline: [{ t: '08:05', text: 'CAM-RAMP detects a person in the swing radius.', tone: 'crit' }, { t: '08:07', text: 'Operator stopped by radio.' }, { t: '08:30', text: 'Trenching resumed with a banksman.' }],
    }),
    ev({ id: 'EV-07', domain: 'Safety', sev: 'high', title: 'Hot work without fire watch near stored insulation', short: 'Hot work',
      where: 'Podium · B1 plant room', loc: { site: 'podium', bid: 'P', level: -1, z: 'E', wf: 'WF-P-B1' }, locId: 'WF-P-B1',
      detectedAt: '2026-12-11T07:48', source: { kind: 'camera', id: 'CAM-B1-PLANT', label: 'CAM-B1-PLANT · fixed' }, conf: 87, activity: 'ACT-P-B1MEP',
      requirement: { ids: ['HSE-HW-02'], text: 'HSE-HW-02: named fire watch; no combustibles within 11 m; extinguisher at the point of work.' },
      responsible: ['SH-KIN', 'SH-HSE'], contractors: ['SC-KIN'],
      summary: 'Welding on a chilled-water pipe support in the B1 plant room started at 07:48 without a fire watch. Rolls of nitrile-rubber insulation were stacked about 4 m away, inside the 11 m clearance in HSE-HW-02.',
      evidence: [
        { file: 'cx-hot-work.jpg', boxes: [['sparks', 'Hot work · no fire watch', 'crit'], ['nearby', 'Insulation rolls ≈4 m away', 'warn']], cam: 'CAM-B1-PLANT', t: '11 Dec 07:48:10',
          caption: 'Detection frame.' },
        { file: 'cx-electrical.jpg', boxes: [['board', 'Welding set supply board', 'info']], cam: 'CAM-B1-PLANT', t: '11 Dec 07:50', caption: 'Temporary board feeding the welding set.' },
      ],
      causes: [
        { title: 'Permit without a named fire watch', weight: 40, ids: ['HSE-HW-02', 'SC-KIN'], text: 'The permit was signed with the fire-watch field blank.' },
        { title: 'Insulation stored in the plant room', weight: 35, ids: ['MAT-INSUL'], text: 'Delivered on 09 Dec for pipe lagging and parked next to the job.' },
        { title: 'Extinguisher not at the job', weight: 25, ids: ['WF-P-B1'], text: 'The nearest extinguisher was at the stair, about 20 m away.' },
      ],
      impacts: [{ kind: 'safety', title: 'Fire in an enclosed basement', text: 'Nitrile insulation burns with dense smoke; one escape stair from this end of B1.', ids: ['HZ-03'] },
        { kind: 'work', title: 'Hot work suspended', text: 'Pipe supports in B1 wait for a reissued permit; about half a day.', ids: ['ACT-P-B1MEP'] }],
      linked: [], risks: ['R-08'], findings: ['HZ-03'], obs: ['OBS-EV07'], outcomes: ['OUT-08'],
      timeline: [{ t: '07:30', text: 'Hot-work permit issued, fire-watch field blank.' }, { t: '07:48', text: 'CAM-B1-PLANT detects welding without a fire watch.', tone: 'crit' },
        { t: '08:10', text: 'Hot work suspended; permit audit failed (INS-HW-B1).' }],
    }),
    ev({ id: 'EV-08', domain: 'Workforce', sev: 'medium', title: `Rebar crew at ${RF.actual} of ${RF.planned} for third day`, short: 'Rebar crew short',
      where: 'Tower B · L12', loc: { site: 'twB', bid: 'B', level: 12, z: 'N', wf: 'WF-B12-N' }, locId: 'WF-B12-N',
      detectedAt: '2026-12-11T08:00', source: { kind: 'sensor', id: 'SEN-ATT-G1', label: 'Biometric attendance, Gate 1' }, conf: null, activity: 'ACT-B12-SLAB',
      requirement: { ids: ['SCH-LA3W'], text: `Look-ahead labour plan: ${RF.planned} fixers on CREW-B12-RF through the L12 and L13 cycles.` },
      responsible: ['SH-IRON', 'SH-CM-B'], contractors: ['SC-IRON'],
      summary: `Biometric attendance at Gate 1 shows ${RF.actual} of ${RF.planned} planned fixers for CREW-B12-RF on 09, 10 and 11 Dec. The top-mat fixing rate is about 70% of plan.`,
      evidence: [{ file: 'cx-rebar-crew.jpg', boxes: [['crew', `${RF.actual} of ${RF.planned} fixers on L12`, 'warn']], cam: 'CAM-B12N', t: '11 Dec 08:15', caption: 'Rebar crew on the north bays.' }],
      causes: [
        { title: 'Fixers left after the wage cycle', weight: 45, ids: ['SC-IRON'], text: 'Ironclad reports 5 fixers moved to a higher-paying site after the November wage cycle.' },
        { title: 'Leave', weight: 30, ids: ['CREW-B12-RF'], text: '3 fixers on leave until 14 Dec.' },
        { title: 'No relief crew', weight: 25, ids: ['CREW-C-RF'], text: 'Tower C’s crew is fully loaded on the L10 slab.' },
      ],
      impacts: [{ kind: 'schedule', title: 'Top mat at ~70% of plan rate', text: 'Weighted 21 of 100 in the L12 delay causes.', ids: ['EV-01'] },
        { kind: 'quality', title: 'Time pressure on the top mat', text: 'A contributing factor in the bay B2–C3 spacing deviation.', ids: ['EV-03'] }],
      linked: ['EV-01', 'EV-03'], risks: ['R-04', 'R-16'], findings: ['DV-04'], obs: ['OBS-EV08'], outcomes: ['OUT-07'],
      timeline: [{ t: '09 Dec', text: `${RF.actual} of ${RF.planned} badged in.` }, { t: '10 Dec', text: `${RF.actual} of ${RF.planned} badged in.` },
        { t: '11 Dec 08:00', text: 'Third day below plan; event raised.', tone: 'crit' }],
    }),
    ev({ id: 'EV-09', domain: 'Quality', sev: 'medium', title: 'Honeycombing on column C-07 after stripping', short: 'Honeycombing',
      where: 'Tower C · L8', loc: { site: 'twC', bid: 'C', level: 8, z: 'S', wf: 'WF-C8-COL' }, locId: 'WF-C8-COL',
      detectedAt: '2026-12-10T16:20', source: { kind: 'camera', id: 'CAM-C8', label: 'CAM-C8 · fixed' }, conf: 86, activity: 'ACT-C8-REP',
      requirement: { ids: ['SPEC-CON-03', 'S-C-08-020'], text: 'SPEC-CON-03: honeycombing over 50 mm deep repaired only to MS-REP-02 after engineer review.' },
      responsible: ['SH-QA', 'SH-EOR'], contractors: ['SC-APEX'],
      summary: 'After stripping on 10 Dec, column C-07 on Tower C L8 shows honeycombing over about 0.3 m² near the beam junction, with coarse aggregate exposed. Raised as NCR-031.',
      evidence: [
        { file: 'cx-honeycomb.jpg', boxes: [['defect', 'Honeycombing ≈0.3 m²', 'warn']], cam: 'CAM-C8', t: '10 Dec 16:20', caption: 'After stripping.' },
        { file: 'cx-column-cage.jpg', boxes: [['cage', 'Congested bars at the beam junction', 'info']], cam: 'CAM-TC03J', t: '24 Nov 11:10', caption: 'Before the pour: the C-07 cage.' },
      ],
      causes: [
        { title: 'Congested reinforcement', weight: 40, ids: ['S-C-08-020'], text: 'Beam and column bars meet at the junction with under 25 mm clear gap.' },
        { title: 'Poor vibration in the lift', weight: 35, ids: ['CREW-C-CON'], text: 'Single 40 mm poker used for a 3.2 m lift.' },
        { title: 'Grout loss at a formwork joint', weight: 25, ids: ['MAT-FORM'], text: 'A gap at the shutter joint on the south face.' },
      ],
      impacts: [{ kind: 'quality', title: 'Repair to MS-REP-02', text: 'Engineer review, break out, bonding agent, micro-concrete. ₹0.8 lakh.', ids: ['NCR-031', 'COST-HONEY'], basis: 'Estimated' },
        { kind: 'work', title: 'L9 props stay until repair', text: 'No critical-path effect; Tower C has float.', ids: ['ACT-C10-SLAB'] }],
      linked: [], risks: ['R-12'], findings: ['DF-01'], obs: ['OBS-EV09'], outcomes: ['OUT-10'],
      timeline: [{ t: '25 Nov', text: 'C-07 cast.' }, { t: '10 Dec 16:20', text: 'Honeycombing detected after stripping.', tone: 'crit' }, { t: '10 Dec 17:05', text: 'NCR-031 raised.' }],
    }),
    ev({ id: 'EV-10', domain: 'Engineering', sev: 'medium', title: 'MEP sleeve clash with beam B-16-07 (RFI-118)', short: 'Sleeve clash',
      where: 'Tower A · L16', loc: { site: 'twA', bid: 'A', level: 16, z: 'E', wf: 'WF-A16-MEP' }, locId: 'WF-A16-MEP',
      detectedAt: '2026-12-10T11:05', source: { kind: 'camera', id: 'CAM-A16', label: 'Site scan vs model (CAM-A16 + laser scan)' }, conf: null, activity: 'ACT-A16-MEP',
      requirement: { ids: ['M-A-16-210', 'S-A-16-031'], text: 'Coordinated services drawing M-A-16-210 Rev D; beam B-16-07 per S-A-16-031 Rev B.' },
      responsible: ['SH-MEP', 'SH-EOR'], contractors: ['SC-KIN'],
      summary: 'The site scan of Tower A L16 shows a 150 mm MEP sleeve set through beam B-16-07 inside the bottom-reinforcement zone. RFI-118 asks the structural engineer to confirm a new position.',
      evidence: [
        { file: 'cx-mep.jpg', boxes: [['services', 'Sleeve run at beam B-16-07', 'warn']], cam: 'CAM-A16', t: '10 Dec 11:05', caption: 'L16 east ceiling zone.' },
        { file: 'cx-drawing.jpg', boxes: [], cam: null, t: 'Rev D vs Rev B', caption: 'M-A-16-210 Rev D still uses the beam depth from S-A-16-031 Rev A.' },
      ],
      causes: [
        { title: 'Shop drawing on the old beam depth', weight: 50, ids: ['M-A-16-210', 'S-A-16-031'], text: 'Beam B-16-07 was deepened to 750 mm in Rev B; the sleeve schedule was not updated.' },
        { title: 'Clash run skipped small sleeves', weight: 30, ids: ['BIM-A16-SL14'], text: 'The weekly clash run excludes sleeves under 150 mm.' },
        { title: 'Sleeve set before services check', weight: 20, ids: ['ITP-MEP-12-A16'], text: 'The sleeve went in ahead of the above-ceiling inspection.' },
      ],
      impacts: [{ kind: 'work', title: 'L16 east ceiling on hold', text: 'Ceiling close-up waits for RFI-118; about 5 days of float left.', ids: ['ACT-A16-MEP'] },
        { kind: 'quality', title: 'Beam capacity check', text: 'If the sleeve cannot move, the beam needs a reinforced opening detail.', ids: ['BIM-A16-B0607'] }],
      linked: [], risks: ['R-10'], findings: ['DV-05'], obs: ['OBS-EV10'], outcomes: ['OUT-11'],
      timeline: [{ t: '10 Dec 11:05', text: 'Scan vs model flags the clash.', tone: 'crit' }, { t: '10 Dec 11:20', text: 'RFI-118 raised to the Engineer of Record’s representative.' }],
    }),
    ev({ id: 'EV-11', domain: 'Safety', sev: 'medium', title: 'Hard hat missing, two workers', short: 'PPE',
      where: 'Tower C · L9 deck', loc: { site: 'twC', bid: 'C', level: 9, z: 'N', wf: 'WF-C9-DECK' }, locId: 'WF-C9-DECK',
      detectedAt: '2026-12-11T08:40', source: { kind: 'camera', id: 'CAM-C9', label: 'CAM-C9 · PTZ' }, conf: 92, activity: 'ACT-C10-SLAB',
      requirement: { ids: ['HSE-PPE-01'], text: 'HSE-PPE-01: hard hat everywhere past the gate.' }, responsible: ['SH-CM-C', 'SH-SO'], contractors: ['SC-APEX'],
      summary: 'CAM-C9 detected two workers without hard hats on the Tower C L9 deck at 08:40, near the L10 formwork props.',
      evidence: [{ file: 'cx-ppe.jpg', boxes: [['worker1', 'No hard hat', 'warn'], ['worker2', 'No hard hat', 'warn']], cam: 'CAM-C9', t: '11 Dec 08:40:05', caption: 'Detection frame.' }],
      causes: [
        { title: 'Helmets off during a break', weight: 40, ids: ['CREW-C-CON'], text: 'Tea break on the deck; helmets left on the props.' },
        { title: 'New starters', weight: 35, ids: ['SC-APEX'], text: 'Both were inducted yesterday.' },
        { title: 'Supervisor on L10 formwork', weight: 25, ids: ['WF-C10'], text: 'The deck supervisor was up on the L10 formwork.' },
      ],
      impacts: [{ kind: 'safety', title: 'Head injury from falling objects', text: 'Props and formwork are being lifted overhead by TC-03.', ids: ['HZ-04'] }],
      linked: ['EV-02'], risks: ['R-05'], findings: ['HZ-04'], obs: ['OBS-EV11'], outcomes: ['OUT-12'],
      timeline: [{ t: '08:40', text: 'CAM-C9 detects two workers without hard hats.', tone: 'crit' }, { t: '08:46', text: 'Corrected on the spot by the Tower C supervisor.' }],
    }),
    ev({ id: 'EV-12', domain: 'Safety', sev: 'medium', title: 'Debris blocking stair core', short: 'Housekeeping',
      where: 'Tower A · L14', loc: { site: 'twA', bid: 'A', level: 14, z: 'Core', wf: 'WF-A14-FIN' }, locId: 'FZ-A14-Core',
      detectedAt: '2026-12-11T07:15', source: { kind: 'camera', id: 'CAM-A14', label: 'CAM-A14 · fixed' }, conf: 88, activity: 'ACT-A14-FIN',
      requirement: { ids: ['HSE-HK-05'], text: 'HSE-HK-05: stairs and escape routes clear to 1 m at all times.' }, responsible: ['SH-CM-A', 'SH-STN'], contractors: ['SC-STN'],
      summary: 'Formwork offcuts and blockwork debris block the Tower A L14 stair-core landing; the escape route is narrowed to about 0.5 m.',
      evidence: [{ file: 'cx-housekeeping.jpg', boxes: [['debris', 'Debris across the landing', 'warn']], cam: 'CAM-A14', t: '11 Dec 07:15', caption: 'Detection frame.' }],
      causes: [
        { title: 'No end-of-shift clean-up', weight: 55, ids: ['SC-STN'], text: 'The night partition crew left offcuts on the landing.' },
        { title: 'Chute not reaching L14', weight: 45, ids: ['WF-A14-FIN'], text: 'The debris chute stops at L12 this week.' },
      ],
      impacts: [{ kind: 'safety', title: 'Escape route narrowed', text: 'About 0.5 m clear against the required 1 m.', ids: ['HZ-05'] }],
      linked: [], risks: ['R-15'], findings: ['HZ-05'], obs: ['OBS-EV12'], outcomes: ['OUT-13'],
      timeline: [{ t: '07:15', text: 'CAM-A14 flags the landing.', tone: 'crit' }, { t: '08:30', text: 'Stonecraft supervisor notified.' }],
    }),
    ev({ id: 'EV-13', domain: 'Materials', sev: 'low', title: 'Cement bags on bare ground, no cover', short: 'Cement storage',
      where: 'Yard 2', loc: { site: 'yard2' }, locId: 'Z-yard2',
      detectedAt: '2026-12-10T17:30', source: { kind: 'camera', id: 'CAM-YARD2', label: 'CAM-YARD2 · fixed' }, conf: 90, activity: 'ACT-B-BLK',
      requirement: { ids: ['SPEC-STO-01'], text: 'SPEC-STO-01: cement on pallets at least 150 mm above ground, covered, stacks of no more than 10 bags.' },
      responsible: ['SH-LOG'], contractors: ['CO-MER', 'SUP-KAVERI'],
      summary: 'About 120 bags of OPC 53 cement from the 10 Dec delivery are stacked on bare ground in Yard 2 without a cover. No rain is forecast, but dew and ground moisture will start hydration.',
      evidence: [{ file: 'cx-cement-bags.jpg', boxes: [['bags', '≈120 bags on bare ground, uncovered', 'warn']], cam: 'CAM-YARD2', t: '10 Dec 17:30', caption: 'Detection frame.' }],
      causes: [{ title: 'Pallets all in use', weight: 60, ids: ['Z-yard2'], text: 'The covered store was full after the 10 Dec delivery.' },
        { title: 'Late delivery, end of shift', weight: 40, ids: ['DLV-14'], text: 'The truck arrived at 16:45, after the stores crew had stood down.' }],
      impacts: [{ kind: 'cost', title: 'Up to ₹0.5 lakh of cement at risk', text: '120 bags × ₹410.', ids: ['MAT-CEMENT'], basis: 'Estimated' }],
      linked: [], risks: ['R-14'], findings: ['DV-06'], obs: ['OBS-EV13'], outcomes: ['OUT-14'],
      timeline: [{ t: '10 Dec 16:45', text: '600 bags delivered.' }, { t: '10 Dec 17:30', text: 'CAM-YARD2 flags bags on bare ground.', tone: 'crit' }],
    }),
    ev({ id: 'EV-14', domain: 'Equipment', sev: 'low', title: 'Hoist PH-B overload trip', short: 'PH-B overload',
      where: 'Tower B · hoist PH-B', loc: { site: 'twB', bid: 'B', equip: 'PH-B' }, locId: 'Z-twB',
      detectedAt: '2026-12-11T07:55', source: { kind: 'sensor', id: 'SEN-LC-PHB', label: 'Load cell, hoist PH-B' }, conf: null, activity: 'ACT-B-BLK',
      requirement: { ids: ['SPEC-LFT-01'], text: 'SPEC-LFT-01: hoist loads never above the posted SWL of 2,000 kg.' }, responsible: ['SH-PLANT', 'SH-CM-B'], contractors: ['CO-MER'],
      summary: 'Hoist PH-B tripped on overload at 07:55: the load cell read 2,180 kg against a safe working load of 2,000 kg. The car carried AAC blocks moved off crane lifts while TC-02 is down.',
      evidence: [
        { file: 'cx-hoist.jpg', boxes: [['hoist', 'PH-B · tripped 07:55', 'warn']], cam: 'CAM-HOIST-B', t: '11 Dec 07:56', caption: 'Ground landing after the trip.' },
        { file: 'cx-blockwork.jpg', boxes: [], cam: null, t: 'Load', caption: 'The load: AAC block pallets diverted from crane lifts.' },
      ],
      causes: [{ title: 'Crane loads moved to the hoist', weight: 50, ids: ['EV-05', 'TC-02'], text: 'With TC-02 down, block pallets go up by hoist.' },
        { title: 'Pallet weight not posted', weight: 30, ids: ['MAT-AAC'], text: 'Wet blocks after the rain weigh about 10% more.' },
        { title: 'No load check at the landing', weight: 20, ids: ['CREW-B-LIFT'], text: 'The hoist attendant was covering two landings.' }],
      impacts: [{ kind: 'work', title: 'PH-B restricted', text: 'Running at reduced loads until WO-85 checks the load cell.', ids: ['PH-B', 'WO-85'] }],
      linked: ['EV-05'], risks: ['R-13'], findings: ['HZ-06'], obs: ['OBS-EV14'], outcomes: ['OUT-15'],
      timeline: [{ t: '07:55', text: 'Overload trip at 2,180 kg.', tone: 'crit' }, { t: '08:05', text: 'WO-85 opened; hoist restricted.' }],
    }),
  ];
  D.sevOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  D.domainIcon = { Schedule: 'cal', Safety: 'helmet', Quality: 'ruler', Materials: 'box', Equipment: 'crane', Workforce: 'users', Engineering: 'layers' };

  /* ---------- 17. risks (likelihood × impact, 1–5 each). mitigatedBy is derived from interventions below ---------- */
  const risk = (id, title, cat, L, I, owner, trend, residual, o) => ({ id, type: 'Risk', title, name: title, cat, L, I, score: L * I, owner, trend,
    residual: { L: residual[0], I: residual[1] }, parent: 'PRJ-SBP', ...o });
  D.risks = [
    risk('R-01', 'Tower B frame misses the topping-out date', 'Schedule', 4, 5, 'SH-PLN', 'up', [2, 4], { events: ['EV-01', 'EV-04', 'EV-05', 'EV-08'],
      activities: ['ACT-B12-SLAB', 'ACT-B-ROOF'], text: 'Tower B is the critical path; every slab-cycle day moves topping out and handover.' }),
    risk('R-02', 'Rebar supply interruption for L13–L18 (single supplier)', 'Supply chain', 4, 4, 'SH-PROC', 'up', [2, 3], { events: ['EV-04'],
      activities: ['ACT-B13-SLAB'], text: 'SteelCo is the only approved Fe550D source for Tower B and has missed one due date.' }),
    risk('R-03', 'Tower B lifting capacity short (TC-02 reliability)', 'Equipment', 4, 4, 'SH-PLANT', 'up', [2, 3], { events: ['EV-05', 'EV-14'],
      activities: ['ACT-B12-SLAB', 'ACT-B13-COL'], text: 'One crane per tower; TC-02 has no backup and its service is overdue.' }),
    risk('R-04', 'Rebar crew shortfall stretches the slab cycle', 'Workforce', 4, 3, 'SH-CM-B', 'up', [2, 3], { events: ['EV-08'], activities: ['ACT-B12-SLAB'] }),
    risk('R-05', 'Fall from height or falling objects on open decks, Towers B and C', 'Safety', 3, 5, 'SH-HSE', 'up', [1, 5], { events: ['EV-02', 'EV-11'],
      text: 'Edge-protection gaps have risen from 3 to 5 a week since October.' }),
    risk('R-06', 'Structural non-conformance cast into the L12 slab', 'Quality', 3, 5, 'SH-QA', 'up', [1, 5], { events: ['EV-03'], activities: ['ACT-B12-SLAB'] }),
    risk('R-07', 'Tower B facade units slip further', 'Supply chain', 3, 4, 'SH-PROC', 'flat', [2, 4], { events: [], activities: ['ACT-B-FCD'],
      text: 'Batch 1 is already 7 days later than planned; a further slip lands straight on the critical path.' }),
    risk('R-08', 'Fire during hot work in the basement plant room', 'Safety', 2, 5, 'SH-HSE', 'up', [1, 5], { events: ['EV-07'] }),
    risk('R-09', 'Plant–person contact at the basement ramp', 'Safety', 3, 5, 'SH-CM-P', 'flat', [1, 5], { events: ['EV-06'] }),
    risk('R-10', 'MEP clashes delay Tower A ceiling close-up', 'Engineering', 3, 3, 'SH-MEP', 'flat', [2, 2], { events: ['EV-10'], activities: ['ACT-A16-MEP'] }),
    risk('R-11', `Prolongation cost overrun at ₹${D.project.delayLakhPerDay} lakh a day`, 'Commercial', 4, 4, 'SH-QS', 'up', [2, 4], { events: ['EV-01'],
      text: 'Every critical-path day costs site overheads, crane and hoist hire, PMC fees and escalation.' }),
    risk('R-12', 'Honeycombing recurs on Tower C columns', 'Quality', 3, 3, 'SH-QA', 'flat', [2, 2], { events: ['EV-09'] }),
    risk('R-13', 'Vertical transport breakdown on Tower B (hoist overload)', 'Equipment', 2, 3, 'SH-PLANT', 'up', [1, 3], { events: ['EV-14'] }),
    risk('R-14', 'Cement damaged in storage', 'Materials', 2, 2, 'SH-LOG', 'flat', [1, 2], { events: ['EV-13'] }),
    risk('R-15', 'Blocked escape routes during finishes', 'Safety', 3, 3, 'SH-CM-A', 'flat', [1, 3], { events: ['EV-12'] }),
    risk('R-16', `Slab cycle stays above ${D.l12.cyclePlan} days for L13–L18`, 'Schedule', 3, 4, 'SH-CM-B', 'up', [2, 3], { events: ['EV-08', 'EV-05'],
      activities: ['ACT-B13-SLAB', 'ACT-B18-SLAB'],
      text: `Not in the forecast, which assumes ${D.l12.cyclePlan}-day cycles from L13. At ${D.l12.cycleActual} days, topping out moves about ${(D.l12.cycleActual - D.l12.cyclePlan) * 6} more days.` }),
  ];

  /* ---------- 18. dependencies ---------- */
  const dep = (id, kind, title, from, on, o) => ({ id, type: 'Dependency', kind, name: `${id} · ${title}`, title, from, on, parent: from, ...o });
  D.dependencies = [
    dep('DEP-01', 'Material', `L12 top mat needs ${P214.alloc[0].t} t from PO-214`, 'ACT-B12-SLAB', 'PO-214', { qty: P214.alloc[0].t, status: 'Blocked' }),
    dep('DEP-02', 'Material', `L13 column cages need ${P214.alloc[1].t} t from PO-214`, 'ACT-B13-COL', 'PO-214', { qty: P214.alloc[1].t, status: 'Blocked' }),
    dep('DEP-03', 'Material', `Tower C L10 bottom mat needs ${P214.alloc[2].t} t from PO-214`, 'ACT-C10-SLAB', 'PO-214', { qty: P214.alloc[2].t, status: 'At risk' }),
    dep('DEP-04', 'Inspection', 'L12 pour needs hold point ITP-STR-07 released', 'ACT-B12-SLAB', 'ITP-STR-07', { status: 'Open' }),
    dep('DEP-05', 'Equipment', `L12 lifts need ${TC02.liftsPlan} crane lifts a day`, 'ACT-B12-SLAB', 'TC-02', { status: 'Blocked' }),
    dep('DEP-06', 'Equipment', 'TC-02 return needs the WO-87 motor', 'TC-02', 'WO-87', { status: 'Waiting', eta: TC02.partEta }),
    dep('DEP-07', 'Design', 'Tower A L16 ceiling close-up needs the RFI-118 answer', 'ACT-A16-MEP', 'RFI-118', { status: 'Open' }),
    dep('DEP-08', 'Sequence', 'Tower B facade starts after topping out', 'ACT-B-FCD', 'MS-B-TOP', { status: 'Planned' }),
    dep('DEP-09', 'Material', 'Tower B facade needs unit batch 1 (PO-176)', 'ACT-B-FCD', 'PO-176', { status: 'At risk' }),
    dep('DEP-10', 'Material', 'L12 pour needs 210 m³ of M40 and pump CP-02', 'ACT-B12-SLAB', 'PO-198', { status: 'Booked' }),
    dep('DEP-11', 'Design', 'Two-segment pour needs the construction joint confirmed (RFI-119)', 'ACT-B12-SLAB', 'RFI-119', { status: 'Draft' }),
  ];

  /* ---------- 19. costs: Confirmed (certified) vs Estimated (forecast exposure) ---------- */
  const cost = (id, title, amountCr, basis, category, o) => ({ id, type: 'Cost', title, name: title, amountCr, basis, category, parent: 'PRJ-SBP', ...o });
  const BAC = D.project.bacCr;
  const PV = Math.round(D.project.planned / 100 * BAC * 100) / 100, EV = Math.round(D.project.actual / 100 * BAC * 100) / 100;
  const AC = Math.round(EV / 0.973 * 100) / 100;
  D.evmNow = { bac: BAC, pv: PV, ev: EV, ac: AC, cpi: Math.round(EV / AC * 1000) / 1000, spi: Math.round(EV / PV * 1000) / 1000 };
  D.evmNow.eac = Math.round(BAC / (EV / AC) * 10) / 10;
  D.evmNow.vac = Math.round((BAC - D.evmNow.eac) * 10) / 10;
  D.evmNow.cv = Math.round((EV - AC) * 10) / 10;
  D.evmNow.sv = Math.round((EV - PV) * 10) / 10;
  D.evmNow.etc = Math.round((D.evmNow.eac - AC) * 10) / 10;
  D.costs = [
    cost('COST-AC', 'Certified cost to date (AC)', AC, 'Confirmed', 'Earned value', { note: 'Interim payment certificates 1–21, certified by Vantage PMC.' }),
    cost('COST-IPC21', 'Interim payment certificate 21 (Nov 2026)', 31.6, 'Confirmed', 'Payments'),
    cost('COST-EAC', 'Estimate at completion (EAC = BAC ÷ CPI)', D.evmNow.eac, 'Estimated', 'Earned value'),
    cost('COST-PRIOR', `Prolongation exposure, earlier ${D.project.priorSlipDays}-day slip`, Math.round(D.project.priorSlipDays * D.delayCr * 100) / 100, 'Estimated', 'Prolongation'),
    cost('COST-L12', 'Prolongation exposure, L12 slip', slipCr, 'Estimated', 'Prolongation', { live: true, note: 'Live value: slip days × ₹0.42 cr; see VQ.cxs.forecast().' }),
    cost('COST-DAY', 'Critical-path delay cost per day', D.delayCr, 'Estimated', 'Prolongation', { unit: 'per day' }),
    cost('COST-RESPACE', 'Re-space top mat B2–C3 before the pour', 0.026, 'Estimated', 'Quality'),
    cost('COST-STRENGTHEN', 'Post-pour investigation and strengthening if missed', 0.48, 'Estimated', 'Quality', { avoided: true }),
    cost('COST-HONEY', 'Column C-07 repair (NCR-031)', 0.008, 'Estimated', 'Quality'),
    cost('COST-EXPEDITE', 'PO-214 expediting and night unloading', 0.015, 'Estimated', 'Recovery'),
    cost('COST-NIGHT', 'TC-01 night-shift lifts, 6 nights', 0.048, 'Estimated', 'Recovery'),
    cost('COST-FIXERS', 'Fixer transfer allowance and overtime', 0.027, 'Estimated', 'Recovery'),
    cost('COST-METRO', 'MetroSteel premium, 10 t × ₹6,000', 0.006, 'Estimated', 'Recovery'),
    cost('COST-MC50', `MC-50 hire, 3 days × ₹${D.equipment.find(e => e.id === 'MC-50').hireLakhPerDay} lakh`, 0.072, 'Estimated', 'Recovery'),
    cost('COST-SEGMENT', 'Construction joint and extra pump mobilisation', 0.012, 'Estimated', 'Recovery'),
    cost('COST-TC02', 'TC-02 repair (WO-87), borne by Craneworks under the rental agreement', 0, 'Confirmed', 'Equipment',
      { note: 'Downtime credit of ₹1.1 lakh a day claimed against the December hire invoice.' }),
  ];

  /* ---------- 20. interventions (seed state; state.js persists changes) ----------
     status flow: Proposed → Assigned → In progress → Completed → Verified (or Rejected).
     recoversDays: critical-path days recovered once In progress or later (cap 6). pourDays: days gained on the full L12 pour (cap 2).
     costLakh: estimated cost in ₹ lakh. needsApprovalBy: stakeholder (role) whose approval must be recorded before Verified.
     needsEvidence: a closure photo is required before Verified. */
  const H = (t, who, text) => ({ t, who, text });
  const int = (id, title, kind, owner, due, status, eventIds, riskIds, o) => ({ id, type: 'Intervention', title, name: title, kind, owner, due, status,
    eventIds, riskIds, recoversDays: 0, pourDays: 0, costLakh: 0, needsApprovalBy: null, needsEvidence: false, closureEvidence: null, approvedBy: null, outcomeIds: [],
    history: [H('11 Dec 06:10', 'VizionIQ', 'Recommended')], parent: eventIds[0] || riskIds[0], ...o });
  D.interventions = [
    int('INT-01', 'Expedite the PO-214 balance with SteelCo', 'Materials', 'SH-PROC', '2026-12-12T18:00', 'Assigned', ['EV-04', 'EV-01'], ['R-01', 'R-02'], {
      text: 'Hold SteelCo to 12 Dec 18:00 with a Gate 2 night-unloading slot and our own trailer from Hosur as backup.', recoversDays: 1, pourDays: 1, costLakh: 1.5,
      option: 'B', cost: 'COST-EXPEDITE', outcomeIds: ['OUT-05', 'OUT-06'],
      history: [H('11 Dec 06:10', 'VizionIQ', 'Recommended'), H('11 Dec 07:30', 'SH-PLN', 'Assigned to the Procurement Manager, due 12 Dec 18:00')] }),
    int('INT-02', 'TC-01 night-shift lifts for the Tower B north half', 'Equipment', 'SH-PLANT', '2026-12-11T19:00', 'Proposed', ['EV-05', 'EV-01'], ['R-01', 'R-03', 'R-11'], {
      text: `Run TC-01 on a night shift for 6 nights to land rebar and formwork on the north half of Tower B: +${D.liftsB.restore.nightShiftTC01} lifts a day. Needs a night lift plan and lighting.`,
      recoversDays: 1, pourDays: 1, costLakh: 4.8, option: 'B', cost: 'COST-NIGHT', outcomeIds: ['OUT-01', 'OUT-06'], hazards: ['HZ-07'] }),
    int('INT-03', 'Move 8 rebar fixers from Tower C to the L12 crew', 'Workforce', 'SH-CM-B', '2026-12-12T07:00', 'Proposed', ['EV-08', 'EV-01'], ['R-01', 'R-04', 'R-16'], {
      text: 'Transfer 8 fixers from CREW-C-RF to CREW-B12-RF for 6 days. Tower C L10 has about 8 days of float and loses 1.', recoversDays: 1, costLakh: 2.7,
      option: 'B', cost: 'COST-FIXERS', outcomeIds: ['OUT-07', 'OUT-06'] }),
    int('INT-04', 'Order 10 t from MetroSteel for 12 Dec 07:00', 'Materials', 'SH-PROC', '2026-12-11T12:00', 'Proposed', ['EV-04', 'EV-01'], ['R-01', 'R-02'], {
      text: 'Raise PO-221 with MetroSteel: 10 t of Fe550D on site 12 Dec 07:00 at ₹6,000/t over the PO-214 rate. Goes to the north segment and the L13 columns.',
      recoversDays: 1, costLakh: 0.6, option: 'C', cost: 'COST-METRO', outcomeIds: ['OUT-05', 'OUT-06'] }),
    int('INT-05', 'Bring in the MC-50 mobile crane for 3 days', 'Equipment', 'SH-PLANT', '2026-12-12T07:00', 'Proposed', ['EV-05', 'EV-01'], ['R-01', 'R-03', 'R-11'], {
      text: `Mobilise MC-50 to the staging spot north of Tower B for 3 days: +${D.liftsB.restore.mc50} lifts a day on the north side. ₹2.4 lakh a day.`,
      recoversDays: 1, costLakh: 7.2, option: 'C', cost: 'COST-MC50', outcomeIds: ['OUT-01', 'OUT-06'], hazards: ['HZ-07'] }),
    int('INT-06', 'Pour L12 in two segments, north bay first', 'Schedule', 'SH-PLN', '2026-12-13T06:00', 'Proposed', ['EV-01'], ['R-01', 'R-11'], {
      text: 'Pour the north segment (rows 1–3) on 13 Dec once bay B2–C3 is re-spaced and ITP-STR-07 is released the day before; pour the south segment when PO-214 lands. ' +
        'Needs the construction joint along grid line 4 confirmed (RFI-119).', recoversDays: 1, costLakh: 1.2, northPour: D.l12.northPour, option: 'C',
      cost: 'COST-SEGMENT', needsApprovalBy: 'SH-EOR', outcomeIds: ['OUT-06'] }),
    int('INT-07', 'Stop work at the L12 north edge and barricade 2 m back', 'Safety', 'SH-APEX', '2026-12-11T09:30', 'In progress', ['EV-02'], ['R-05'], {
      text: 'Withdraw everyone from within 2 m of the north edge until the guardrail is back.', needsApprovalBy: 'SH-SO', needsEvidence: true, outcomeIds: ['OUT-03'],
      history: [H('11 Dec 08:52', 'VizionIQ', 'Recommended on detection'), H('11 Dec 08:58', 'SH-HSE', 'Stop-work instruction issued by radio'),
        H('11 Dec 09:02', 'SH-APEX', 'Crew behind a 2 m barricade; marked In progress')] }),
    int('INT-08', 'Reinstate guardrail panels across the 6 m gap and inspect the whole L12 edge', 'Safety', 'SH-SAFE', '2026-12-11T12:00', 'Assigned', ['EV-02'], ['R-05'], {
      text: 'Refit three 2.4 m panels at C1–D1, tag the full 104 m perimeter, and add a landing gate so panels are not removed for crane landings again.',
      costLakh: 0.35, needsApprovalBy: 'SH-SO', needsEvidence: true, outcomeIds: ['OUT-02'],
      history: [H('11 Dec 08:52', 'VizionIQ', 'Recommended on detection'), H('11 Dec 09:05', 'SH-HSE', 'Assigned to the SafeEdge supervisor, due 12:00')] }),
    int('INT-09', 'Toolbox talk on HSE-WAH-04 tie-off for the north workfront', 'Safety', 'SH-HSE', '2026-12-11T13:00', 'Proposed', ['EV-02'], ['R-05'], {
      text: 'Brief the rebar and formwork crews on the 2 m tie-off rule and the new landing gate; install a temporary lifeline on L12.', needsEvidence: true,
      outcomeIds: ['OUT-03'] }),
    int('INT-10', 'Tape-check and re-space the top mat in bay B2–C3', 'Quality', 'SH-IRON', '2026-12-12T17:00', 'Assigned', ['EV-03'], ['R-06'], {
      text: 'Measure bay B2–C3 with a tape against S-B-12-042 Rev C; re-space to T16 at 150 mm centres; replace the Rev B copy in the workfront box.',
      costLakh: 2.6, cost: 'COST-RESPACE', needsApprovalBy: 'SH-EOR', needsEvidence: true, outcomeIds: ['OUT-04'],
      history: [H('11 Dec 08:31', 'VizionIQ', 'Recommended on detection'), H('11 Dec 08:44', 'SH-QA', 'Assigned to the Ironclad foreman: tape check first')] }),
    int('INT-11', 'Release hold point ITP-STR-07 for the L12 north segment', 'Quality', 'SH-QA', '2026-12-12T16:00', 'Proposed', ['EV-03'], ['R-06'], {
      text: 'Joint inspection of the north segment with the Engineer of Record’s representative after the re-spacing. Approval to pour is theirs; the app records it.',
      needsApprovalBy: 'SH-EOR', needsEvidence: true, outcomeIds: ['OUT-04'] }),
    int('INT-12', 'Allocate the PO-214 balance: L12 top mat, then L13 columns, then Tower C L10', 'Materials', 'SH-PLN', '2026-12-12T12:00', 'Proposed', ['EV-04', 'EV-01'],
      ['R-01', 'R-02'], { text: `Issue the first ${P214.alloc[0].t} t to L12, ${P214.alloc[1].t} t to L13 columns, the last ${P214.alloc[2].t} t to Tower C L10, which has float.`,
      outcomeIds: ['OUT-05'] }),
    int('INT-13', 'Repair TC-02: fit the new slewing motor, test, thorough examination', 'Equipment', 'SH-CRW', '2026-12-12T18:00', 'In progress', ['EV-05'], ['R-03'], {
      text: `Motor ETA ${D.fmtDT(TC02.partEta)}; about 8 hours to fit and test; thorough examination INS-TC02-TE before return to service.`, needsApprovalBy: 'SH-PLANT',
      needsEvidence: true, outcomeIds: ['OUT-01'], history: [H('09 Dec 14:40', 'SH-PLANT', 'WO-87 opened with Craneworks'), H('10 Dec 10:15', 'SH-CRW', 'Motor dispatched from Chennai')] }),
    int('INT-14', 'Hard barrier and banksman for the EX-07 swing radius', 'Safety', 'SH-CM-P', '2026-12-11T12:00', 'Assigned', ['EV-06'], ['R-09'], {
      text: 'Close the old barrier gap at the ramp crossing, post a banksman for every slew near the walkway, sign the B1 route through the podium.',
      needsApprovalBy: 'SH-SO', needsEvidence: true, outcomeIds: ['OUT-09'] }),
    int('INT-15', 'Reissue the B1 hot-work permit with a fire watch; move the insulation 11 m clear', 'Safety', 'SH-KIN', '2026-12-11T11:00', 'In progress', ['EV-07'], ['R-08'], {
      text: 'Name a fire watch on the permit, move the insulation rolls out of the 11 m radius, put an extinguisher at the job.', needsApprovalBy: 'SH-SO', needsEvidence: true,
      outcomeIds: ['OUT-08'], history: [H('11 Dec 07:48', 'VizionIQ', 'Recommended on detection'), H('11 Dec 08:10', 'SH-SO', 'Hot work suspended; Kinetic moving the insulation')] }),
    int('INT-16', 'Ironclad to mobilise 8 more fixers from its Hosur yard', 'Workforce', 'SH-IRON', '2026-12-14T07:00', 'Proposed', ['EV-08'], ['R-04', 'R-16'], {
      text: 'Bring the L12/L13 crew back to 30 for the rest of the frame so the cycle can return to 7 days.', outcomeIds: ['OUT-07'] }),
    int('INT-17', 'Repair column C-07 to MS-REP-02 after engineer review (NCR-031)', 'Quality', 'SH-QA', '2026-12-14T17:00', 'Assigned', ['EV-09'], ['R-12'], {
      text: 'Engineer review of depth, break out loose concrete, bonding agent, micro-concrete, cure 3 days.', costLakh: 0.8, cost: 'COST-HONEY', needsApprovalBy: 'SH-EOR',
      needsEvidence: true, outcomeIds: ['OUT-10'] }),
    int('INT-18', 'Close RFI-118: relocate sleeve SL-16-14 clear of the bottom bars', 'Engineering', 'SH-MEP', '2026-12-12T17:00', 'In progress', ['EV-10'], ['R-10'], {
      text: 'Move the sleeve 300 mm up, inside the web zone the engineer allows, and update M-A-16-210 to Rev E.', needsApprovalBy: 'SH-EOR', needsEvidence: true,
      outcomeIds: ['OUT-11'] }),
    int('INT-19', 'PPE stop-and-correct and a daily PPE check on the Tower C L9 deck', 'Safety', 'SH-CM-C', '2026-12-11T17:00', 'In progress', ['EV-11'], ['R-05'], {
      text: 'Corrected on the spot; add a PPE check at each tea break for the next week.', needsEvidence: true, outcomeIds: ['OUT-12'] }),
    int('INT-20', 'Clear the Tower A L14 stair core and extend the debris chute', 'Safety', 'SH-STN', '2026-12-11T13:00', 'Assigned', ['EV-12'], ['R-15'], {
      text: 'Clear the landing now; extend the chute to L16; end-of-shift sign-off for the night crew.', needsEvidence: true, outcomeIds: ['OUT-13'] }),
    int('INT-21', 'Move the cement onto pallets under cover in Yard 2', 'Materials', 'SH-LOG', '2026-12-11T12:00', 'In progress', ['EV-13'], ['R-14'], {
      text: 'Stack on pallets at least 150 mm up, cover with tarpaulin, use these bags first.', needsEvidence: true, outcomeIds: ['OUT-14'] }),
    int('INT-22', 'Check the PH-B load cell and re-brief hoist loading to the 2,000 kg SWL', 'Equipment', 'SH-PLANT', '2026-12-11T16:00', 'Assigned', ['EV-14'], ['R-13'], {
      text: 'WO-85 load-cell check; post pallet weights at the landing; second attendant while TC-02 is down.', needsApprovalBy: 'SH-PLANT', needsEvidence: true,
      outcomeIds: ['OUT-15'] }),
    int('INT-23', 'Lock Tower B facade unit batches with Glazetech', 'Materials', 'SH-PROC', '2026-12-18T17:00', 'Proposed', [], ['R-07'], {
      text: 'Agree fabrication dates for batches 1–4 and a weekly progress photo from the factory.' }),
    int('INT-24', 'TC-02 preventive maintenance: restore the 500-hour service, hold a spare motor', 'Equipment', 'SH-PLANT', '2026-12-20T17:00', 'Proposed', [], ['R-03', 'R-16'], {
      text: 'No further service deferrals on the critical-path crane; Craneworks to keep a spare slewing motor at its Bengaluru depot.' }),
    int('INT-25', 'Framework agreement with MetroSteel for L13–L18 rebar', 'Materials', 'SH-PROC', '2026-12-23T17:00', 'Proposed', [], ['R-02'], {
      text: 'A second approved source for Fe550D with a 48-hour call-off.' }),
    int('INT-26', 'Tower B L10 north guardrail reinstated after a landing gap', 'Safety', 'SH-SAFE', '2026-11-19T12:00', 'Verified', [], ['R-05'], {
      text: 'Earlier gap of the same kind on L10.', needsApprovalBy: 'SH-SO', needsEvidence: true, outcomeIds: ['OUT-16'],
      closureEvidence: { file: 'cx-guardrail.jpg', t: '19 Nov 11:40' }, approvedBy: { role: 'SH-SO', t: '19 Nov 12:05', note: 'Edge tagged complete' },
      history: [H('19 Nov 09:10', 'VizionIQ', 'Recommended on detection'), H('19 Nov 11:40', 'SH-SAFE', 'Completed; photo attached'),
        H('19 Nov 12:05', 'SH-SO', 'Approved and verified')] }),
    int('INT-27', 'Cover-block and spacing check added to ITP-STR-07 after NCR-028', 'Quality', 'SH-QA', '2026-11-12T17:00', 'Verified', [], ['R-06'], {
      text: 'The pre-pour checklist now includes cover blocks and bar spacing per bay.', needsApprovalBy: 'SH-EOR', needsEvidence: true, outcomeIds: ['OUT-17'],
      closureEvidence: { file: 'cx-inspection.jpg', t: '12 Nov 15:00' }, approvedBy: { role: 'SH-EOR', t: '12 Nov 16:20', note: 'Checklist revision accepted' },
      history: [H('06 Nov 10:00', 'SH-QA', 'Raised after NCR-028'), H('12 Nov 15:00', 'SH-QA', 'Completed; checklist revised'), H('12 Nov 16:20', 'SH-EOR', 'Approved and verified')] }),
  ];
  /* derive the reverse links so every list agrees */
  D.events.forEach(e => {
    e.interventions = D.interventions.filter(i => i.eventIds.includes(e.id)).map(i => i.id);
    e.outcomes = [...new Set([...(e.outcomes || []), ...D.interventions.filter(i => i.eventIds.includes(e.id)).flatMap(i => i.outcomeIds)])];
  });
  D.risks.forEach(r => { r.mitigatedBy = D.interventions.filter(i => i.riskIds.includes(r.id)).map(i => i.id); });

  /* ---------- 21. outcomes: what "verified" measures. value steps up as interventions reach a status ---------- */
  const out = (id, title, metric, base, target, unit, steps, o) => ({ id, type: 'Outcome', title, name: title, metric, base, target, unit, steps, parent: 'PRJ-SBP', ...o });
  D.outcomes = [
    out('OUT-01', 'Tower B lifts per day restored', 'Crane lifts a day on Tower B', TC02.liftsNow, TC02.liftsPlan, 'lifts/day',
      [{ int: 'INT-02', at: 'In progress', add: D.liftsB.restore.nightShiftTC01 }, { int: 'INT-05', at: 'In progress', add: D.liftsB.restore.mc50 },
        { int: 'INT-13', at: 'Completed', set: TC02.liftsPlan }], { verifiedBy: 'CAM-TC01H', cap: TC02.liftsPlan }),
    out('OUT-02', 'L12 edge protection 100%', 'Guarded length of the L12 perimeter', 94, 100, '%', [{ int: 'INT-08', at: 'Completed', set: 100 }], { verifiedBy: 'CAM-B12N' }),
    out('OUT-03', '100% tie-off within 2 m of an open edge', 'Workers tied off near open edges (camera sample)', 0, 100, '%',
      [{ int: 'INT-07', at: 'In progress', set: 100 }, { int: 'INT-09', at: 'Completed', set: 100 }], { verifiedBy: 'CAM-B12N', note: 'Nobody within 2 m while the barricade is up.' }),
    out('OUT-04', 'Top mat B2–C3 at 150 c/c, hold point released', 'Bars measured within ±10 mm of 150 c/c', 0, 100, '%',
      [{ int: 'INT-10', at: 'Completed', set: 100 }], { verifiedBy: 'ITP-STR-07' }),
    out('OUT-05', 'Rebar available for the dependent work', 'Tonnes on site for L12, L13 and Tower C L10', 0, P214.outstanding, 't',
      [{ int: 'INT-04', at: 'In progress', add: 10 }, { int: 'INT-01', at: 'Completed', set: P214.outstanding }], { verifiedBy: 'CAM-YARD1', cap: P214.outstanding }),
    out('OUT-06', 'L12 critical-path slip held', 'Critical-path days lost to L12', D.l12.slipDays, D.l12.slipDays - D.l12.recoverCap, 'days', [],
      { live: 'l12', verifiedBy: 'SCH-MASTER', lowerIsBetter: true }),
    out('OUT-07', 'Rebar crew back to strength', 'Fixers on CREW-B12-RF', RF.actual, RF.planned, 'fixers',
      [{ int: 'INT-03', at: 'In progress', add: 8 }, { int: 'INT-16', at: 'Completed', set: RF.planned }], { verifiedBy: 'SEN-ATT-G1', cap: RF.planned }),
    out('OUT-08', 'Hot-work permits with a named fire watch', 'Active B1 hot-work permits that comply', 0, 100, '%', [{ int: 'INT-15', at: 'Completed', set: 100 }], { verifiedBy: 'CAM-B1-PLANT' }),
    out('OUT-09', 'No people inside the EX-07 swing radius', 'Intrusions in the last 7 days', 3, 0, 'intrusions', [{ int: 'INT-14', at: 'Completed', set: 0 }],
      { verifiedBy: 'CAM-RAMP', lowerIsBetter: true }),
    out('OUT-10', 'Column C-07 repair accepted', 'Repair accepted by the engineer', 0, 100, '%', [{ int: 'INT-17', at: 'Completed', set: 100 }], { verifiedBy: 'CAM-C8' }),
    out('OUT-11', 'RFI-118 closed, sleeve relocated', 'Clash resolved in model and on site', 0, 100, '%', [{ int: 'INT-18', at: 'Completed', set: 100 }], { verifiedBy: 'CAM-A16' }),
    out('OUT-12', 'PPE compliance on the Tower C L9 deck', 'People seen with hard hats (camera sample)', 91, 98, '%', [{ int: 'INT-19', at: 'In progress', set: 96 },
      { int: 'INT-19', at: 'Completed', set: 99 }], { verifiedBy: 'CAM-C9' }),
    out('OUT-13', 'Tower A L14 stair core clear to 1 m', 'Clear width of the stair landing', 0.5, 1, 'm', [{ int: 'INT-20', at: 'Completed', set: 1.2 }], { verifiedBy: 'CAM-A14' }),
    out('OUT-14', 'Cement stored off the ground and covered', 'Bags stored to SPEC-STO-01', 84, 100, '%', [{ int: 'INT-21', at: 'Completed', set: 100 }], { verifiedBy: 'CAM-YARD2' }),
    out('OUT-15', 'No PH-B overload trips', 'Overload trips in the last 7 days', 1, 0, 'trips', [{ int: 'INT-22', at: 'Completed', set: 0 }], { verifiedBy: 'SEN-LC-PHB', lowerIsBetter: true }),
    out('OUT-16', 'Tower B L10 edge protection 100%', 'Guarded length of the L10 perimeter', 95, 100, '%', [{ int: 'INT-26', at: 'Completed', set: 100 }], { verifiedBy: 'CAM-B12S' }),
    out('OUT-17', 'Cover blocks checked at every pre-pour hold point', 'Hold points with the new checklist', 0, 100, '%', [{ int: 'INT-27', at: 'Completed', set: 100 }], { verifiedBy: 'ITP-STR-07' }),
  ];
  D.outcomes.forEach(o => { o.ints = [...new Set(o.steps.map(s => s.int).concat(D.interventions.filter(i => i.outcomeIds.includes(o.id)).map(i => i.id)))]; });

  /* ---------- 22. earned value, monthly Mar 2025 → Dec 2026 (to date) + forecast to Jul 2027 (₹ cr, cumulative) ----------
     PV follows the baseline S-curve; EV = PV × SPI(t); AC = EV ÷ CPI(t). The Dec 2026 point is "to 11 Dec" and equals evmNow. */
  D.evm = (() => {
    const pvFrac = [0.010, 0.025, 0.045, 0.070, 0.095, 0.125, 0.155, 0.190, 0.225, 0.262, 0.300, 0.338, 0.377, 0.416, 0.455, 0.493, 0.530, 0.566, 0.600,
      0.630, 0.652, D.project.planned / 100, 0.735, 0.795, 0.850, 0.900, 0.950, 1, 1];
    const NOW_I = 21, END_I = pvFrac.length - 1; /* index 21 = Dec 2026, 28 = Jul 2027 */
    const r1 = v => Math.round(v * 10) / 10;
    const rows = pvFrac.map((f, i) => {
      const y = 2025 + Math.floor((2 + i) / 12), m = (2 + i) % 12;
      const iso = `${y}-${pad(m + 1)}-01`;
      const row = { m: iso.slice(0, 7), label: D.fmtDate(iso, 'ms'), pv: r1(f * BAC), fc: i > NOW_I };
      if (i <= NOW_I) {
        const spi = i === NOW_I ? EV / PV : 1 - (1 - EV / PV) * Math.pow(i / NOW_I, 1.6);
        const cpi = 1 - 0.027 * Math.pow(i / NOW_I, 1.2);
        row.ev = i === NOW_I ? EV : r1(f * BAC * spi);
        row.ac = i === NOW_I ? AC : r1(row.ev / cpi);
      } else {
        /* forecast: EV reaches BAC at forecast completion (Jul 2027); AC at the CPI to date reaches EAC */
        const k = Math.pow((i - NOW_I) / (END_I - NOW_I), 1.1);
        row.evF = r1(EV + (BAC - EV) * k);
        row.acF = r1(row.evF / D.evmNow.cpi);
      }
      return row;
    });
    rows[NOW_I].label = 'Dec 26';
    rows[NOW_I].note = 'to 11 Dec';
    return { rows, nowIdx: NOW_I, labels: rows.map(r => r.label) };
  })();

  /* ---------- 23. weekly progress, 12 weeks (the as-of slider replays these) ---------- */
  D.weeks = Array.from({ length: 12 }, (_, i) => D.addDays('2026-09-21', 7 * i)); /* Mondays 21 Sep – 07 Dec; index 11 = this week */
  D.progressSeries = {
    labels: D.weeks.map(w => D.fmtDate(w)),
    A: { planned: [72.0, 73.2, 74.3, 75.3, 76.3, 77.3, 78.3, 79.2, 80.1, 81.0, 82.0, 83.0], actual: [70.5, 71.6, 72.6, 73.9, 74.9, 75.8, 76.6, 77.5, 78.4, 79.3, 80.2, 81.0] },
    B: { planned: [49.0, 50.2, 51.4, 52.6, 53.8, 55.0, 56.2, 57.4, 58.6, 59.8, 61.0, 62.0], actual: [45.5, 46.3, 47.0, 47.9, 48.8, 49.6, 50.5, 51.3, 52.1, 52.9, 53.6, 54.0] },
    C: { planned: [37.0, 38.0, 39.0, 40.0, 41.0, 42.0, 43.0, 44.0, 45.0, 46.0, 47.0, 48.0], actual: [36.0, 37.1, 38.2, 39.3, 40.4, 41.4, 42.5, 43.6, 44.7, 46.0, 47.6, 49.0] },
    P: { planned: [64.0, 64.9, 65.8, 66.7, 67.6, 68.5, 69.4, 70.3, 71.2, 72.1, 73.0, 74.0], actual: [62.5, 63.3, 64.1, 64.9, 65.7, 66.5, 67.3, 68.0, 68.8, 69.6, 70.3, 71.0] },
  };
  D.progressSeries.project = {
    planned: D.weeks.map((_, i) => wmean(D.buildings.map(b => ({ budgetCr: b.budgetCr, v: D.progressSeries[b.bid].planned[i] })), 'v')),
    actual: D.weeks.map((_, i) => wmean(D.buildings.map(b => ({ budgetCr: b.budgetCr, v: D.progressSeries[b.bid].actual[i] })), 'v')),
  };
  /* progress as of week i: buildings, project, top slab poured by the end of that week */
  D.progressAt = i => {
    i = VQ.clamp(i == null ? D.now.weekIdx : +i, 0, D.weeks.length - 1);
    const end = i === D.now.weekIdx ? D.now.date : D.addDays(D.weeks[i], 6);
    const buildings = {};
    D.buildings.forEach(b => {
      const done = D._levels[b.bid].filter(l => (pourActual(b.bid, l.n) || '9999') <= end);
      buildings[b.bid] = { actual: D.progressSeries[b.bid].actual[i], planned: D.progressSeries[b.bid].planned[i], topSlab: done.length ? done[done.length - 1].n : null };
    });
    return { i, week: D.weeks[i], end, label: i === D.now.weekIdx ? `Today, ${D.fmtDate(D.now.date)}` : `Week of ${D.fmtDate(D.weeks[i])}`, buildings,
      project: { actual: D.progressSeries.project.actual[i], planned: D.progressSeries.project.planned[i] } };
  };
  /* level rows as of week i: frames show only slabs poured by then; fit-out scales with the building's progress */
  D.levels = (bid, i) => {
    const rows = D._levels[bid] || [];
    if (i == null || +i >= D.now.weekIdx) return rows;
    const p = D.progressAt(i), ratio = p.buildings[bid].actual / D.bld(bid).actual;
    return rows.map(l => {
      const poured = l.actualOn && l.actualOn <= p.end, next = p.buildings[bid].topSlab != null && l.n === p.buildings[bid].topSlab + 1;
      const structure = l.structure === 100 && poured ? 100 : next && bid !== 'A' ? 50 : l.structure === 100 && bid === 'P' ? 100 : 0;
      const sc = v => Math.round(v * Math.min(1, ratio) * (structure === 100 ? 1 : 0));
      return { ...l, structure, mep: sc(l.mep), facade: sc(l.facade), finishes: sc(l.finishes), actualOn: poured ? l.actualOn : null,
        status: structure === 100 ? 'Frame complete' : structure > 0 ? 'Frame in progress' : 'Not started' };
    });
  };

  /* weekly site snapshots for Site history */
  const HIST_NOTES = [
    ['Tower B L4 slab poured 22 Sep.', 'Monsoon: 3 rain days.'], ['Tower B L5 poured 01 Oct.', 'Tower C L2 poured 28 Sep.'], ['Tower B L6 poured 10 Oct.', 'Tower C L3 poured 08 Oct.'],
    ['Tower A topped out 14 Oct.', 'Tower C L4 poured 18 Oct.'], ['Tower B L7 poured 19 Oct.', 'Tower A facade reaches L10.'], ['Tower B L8 poured 29 Oct.', 'Tower C L5 poured 28 Oct.'],
    ['Tower B L9 poured 07 Nov.', 'Tower C L6 poured 07 Nov.'], ['Tower A facade L12 bracket NCR-029 closed.', 'Basement ramp trench started.'],
    ['Tower B L10 poured 17 Nov.', 'Tower C L7 poured 17 Nov.'], ['Tower B L11 poured 26 Nov.', 'Tower C L8 poured 27 Nov.'],
    ['PO-214 load 2 received 04 Dec.', 'L12 bottom mat complete.'], ['Tower C L9 poured 07 Dec.', 'Rain 8–9 Dec; PO-214 balance late; TC-02 down 09 Dec.'],
  ];
  const HIST_PHOTOS = ['cx-drone-survey.jpg', 'cx-site-aerial.jpg', 'cx-tower-c.jpg', 'cx-tower-b.jpg'];
  D.history = D.weeks.map((w, i) => ({ i, date: w, label: `Week of ${D.fmtDate(w)}`, photo: HIST_PHOTOS[i % HIST_PHOTOS.length], source: 'Drone DR-1 survey (Monday)',
    progress: { A: D.progressSeries.A.actual[i], B: D.progressSeries.B.actual[i], C: D.progressSeries.C.actual[i], P: D.progressSeries.P.actual[i],
      project: D.progressSeries.project.actual[i] }, notes: HIST_NOTES[i] }));

  /* ---------- 24. recovery options (Schedule & Commercial). Numbers derive from the interventions ---------- */
  D.recovery = [
    { id: 'A', label: 'Do nothing', ints: [], text: 'Wait for SteelCo and TC-02; pour L12 when the steel and the crane are back.' },
    { id: 'B', label: 'Expedite, share TC-01, move fixers', ints: ['INT-01', 'INT-02', 'INT-03'],
      text: 'Expedite the PO-214 balance, run TC-01 on a night shift for the north half, move 8 fixers from Tower C.' },
    { id: 'C', label: 'B + MetroSteel, MC-50, two-segment pour', ints: ['INT-01', 'INT-02', 'INT-03', 'INT-04', 'INT-05', 'INT-06'], recommended: true,
      text: 'Option B, plus 10 t from MetroSteel, the MC-50 mobile crane for 3 days and pouring L12 in two segments, north bay first.' },
  ];
  D.recovery.forEach(o => {
    const ints = o.ints.map(id => D.interventions.find(i => i.id === id));
    o.recoversDays = Math.min(D.l12.recoverCap, ints.reduce((s, i) => s + i.recoversDays, 0));
    o.slipDays = D.l12.slipDays - o.recoversDays;
    o.completion = D.addDays(D.project.baseline, D.project.priorSlipDays + o.slipDays);
    o.exposureCr = Math.round(o.slipDays * D.delayCr * 100) / 100;
    o.actionCostCr = Math.round(ints.reduce((s, i) => s + i.costLakh, 0)) / 100;
    o.pourDate = D.addDays(D.l12.doNothingPour, -Math.min(D.l12.pourGainCap, ints.reduce((s, i) => s + i.pourDays, 0)));
    o.northPour = ints.some(i => i.northPour) ? D.l12.northPour : null;
  });

  /* ---------- 25. weather, 10 days (05–14 Dec; 12–14 Dec are forecasts) ---------- */
  const wx = (date, cond, icon, hi, lo, rain, wind, lost, fc) => ({ date, label: D.fmtDate(date, 'w'), cond, icon, tMax: hi, tMin: lo, rainMm: rain, windKmh: wind, lostShifts: lost, fc: !!fc });
  D.weather = [
    wx('2026-12-05', 'Sunny', 'sun', 28, 17, 0, 8, 0), wx('2026-12-06', 'Sunny', 'sun', 28, 16, 0, 7, 0), wx('2026-12-07', 'Partly cloudy', 'cloud', 27, 17, 0, 10, 0),
    wx('2026-12-08', 'Heavy rain', 'rain', 22, 18, 31, 18, 1), wx('2026-12-09', 'Showers', 'rain', 23, 18, 7, 14, 0.5), wx('2026-12-10', 'Cloudy', 'cloud', 25, 17, 0, 11, 0),
    wx('2026-12-11', 'Partly cloudy', 'cloud', 26, 16, 0, 9, 0), wx('2026-12-12', 'Sunny', 'sun', 27, 16, 0, 10, 0, 1),
    wx('2026-12-13', 'Sunny', 'sun', 27, 15, 0, 12, 0, 1), wx('2026-12-14', 'Partly cloudy', 'cloud', 26, 16, 0, 11, 0, 1),
  ];
  D.weather.forEach(w => { w.windDir = w.date === D.now.date ? D.now.weather.windDir : 'E'; });

  /* ---------- 26. enterprise portfolio: 4 projects, each with real content ---------- */
  const prj = o => ({ type: 'Project', parent: 'ENT-MER', ...o, spi: Math.round(o.actual / o.planned * 1000) / 1000 });
  D.portfolio = [
    prj({ id: 'PRJ-SBP', key: 'sbp', name: 'Skyline Business Park', city: 'Bengaluru', kind: 'Office campus, 3 towers', bacCr: BAC, actual: D.project.actual,
      planned: D.project.planned, stage: 'Frame + MEP', health: 'Attention', cpi: D.evmNow.cpi, baseline: D.project.baseline, live: true,
      workforce: { onSite: D.workforce.actual, planned: D.workforce.planned }, img: 'cx-hero.jpg', client: D.project.client, go: 'c-home' }),
    prj({ id: 'PRJ-HPO', key: 'hpo', name: 'Harbour Point Offices', city: 'Chennai', kind: '2-tower office', bacCr: 540, actual: 76, planned: 78, stage: 'Facade + finishes',
      health: 'Watch', cpi: 0.988, baseline: '2027-03-31', forecast: '2027-04-18', client: 'Coromandel Estates', img: 'cx-facade.jpg',
      workforce: { onSite: 812, planned: 860 },
      summary: 'Both towers are topped out. Facade on Tower 2 is 3 weeks behind after a glass shipment was held at Chennai port; finishes follow the facade floor by floor.',
      risks: [{ title: 'Glass shipment for Tower 2 facade held at port', score: 16, owner: 'Procurement Manager' },
        { title: 'Chiller delivery for the central plant', score: 12, owner: 'MEP Manager' }, { title: 'North-east monsoon rain on external works', score: 9, owner: 'Planning Manager' }],
      milestones: [{ name: 'Tower 1 topped out', bl: '2026-05-15', fc: '2026-05-12', status: 'Achieved' }, { name: 'Tower 2 topped out', bl: '2026-07-31', fc: '2026-08-06', status: 'Achieved' },
        { name: 'Tower 1 facade closed', bl: '2026-12-15', fc: '2026-12-22', status: 'Watch' }, { name: 'Tower 2 facade closed', bl: '2027-01-31', fc: '2027-02-21', status: 'At risk' },
        { name: 'Central plant commissioned', bl: '2027-02-28', fc: '2027-03-10', status: 'Watch' }, { name: 'Handover', bl: '2027-03-31', fc: '2027-04-18', status: 'At risk' }],
      progress6: { labels: ['Jul 26', 'Aug 26', 'Sep 26', 'Oct 26', 'Nov 26', 'Dec 26'], planned: [56, 61, 66, 70, 74, 78], actual: [55, 60, 64, 68, 72, 76] },
      safety: { ltifr: 0.21, nearMiss30: 34, manhoursM: 3.8 }, quality: { openNcrs: 6, closed30: 9 } }),
    prj({ id: 'PRJ-CTC', key: 'ctc', name: 'Cedar Tech Campus', city: 'Hyderabad', kind: 'IT campus, 4 blocks', bacCr: 720, actual: 41, planned: 40, stage: 'Frame',
      health: 'On track', cpi: 1.004, baseline: '2028-01-31', forecast: '2028-01-24', client: 'Cedar Technology Parks', img: 'cx-tower-c.jpg',
      workforce: { onSite: 1388, planned: 1350 },
      summary: 'Blocks 1 and 2 are on level 9 of 14; blocks 3 and 4 on level 4. Post-tensioned slabs are running a 6-day cycle against a 7-day plan.',
      risks: [{ title: 'Post-tensioning crew shared with another site', score: 12, owner: 'Block 3–4 Manager' },
        { title: 'Labour camp capacity as headcount peaks', score: 9, owner: 'HR & Welfare Lead' }, { title: 'Summer heat on concreting from March', score: 8, owner: 'QA/QC Manager' }],
      milestones: [{ name: 'Raft complete, all blocks', bl: '2026-04-30', fc: '2026-04-26', status: 'Achieved' }, { name: 'Block 1 topped out', bl: '2027-02-15', fc: '2027-02-08', status: 'On track' },
        { name: 'Block 2 topped out', bl: '2027-03-15', fc: '2027-03-10', status: 'On track' }, { name: 'Block 3–4 topped out', bl: '2027-06-30', fc: '2027-06-28', status: 'On track' },
        { name: 'Handover', bl: '2028-01-31', fc: '2028-01-24', status: 'On track' }],
      progress6: { labels: ['Jul 26', 'Aug 26', 'Sep 26', 'Oct 26', 'Nov 26', 'Dec 26'], planned: [24, 27, 30, 33, 37, 40], actual: [24, 27, 31, 34, 38, 41] },
      safety: { ltifr: 0.12, nearMiss30: 51, manhoursM: 5.2 }, quality: { openNcrs: 3, closed30: 11 } }),
    prj({ id: 'PRJ-RVR', key: 'rvr', name: 'Riverside Residences', city: 'Pune', kind: 'Residential, 5 towers', bacCr: 610, actual: 88, planned: 87, stage: 'Finishes + handover',
      health: 'On track', cpi: 1.012, baseline: '2027-02-28', forecast: '2027-02-21', client: 'Riverside Homes', img: 'cx-blockwork.jpg',
      workforce: { onSite: 640, planned: 655 },
      summary: 'Towers 1–3 are handing over to buyers; towers 4–5 are in final finishes. Snag closure is the pace-setter: 1,240 snags logged, 86% closed.',
      risks: [{ title: 'Snag closure rate for towers 4–5', score: 12, owner: 'Handover Manager' },
        { title: 'Occupancy certificate for towers 4–5', score: 10, owner: 'Project Director' }, { title: 'Lift commissioning slots with the OEM', score: 8, owner: 'MEP Manager' }],
      milestones: [{ name: 'Towers 1–3 handed over', bl: '2026-11-30', fc: '2026-11-26', status: 'Achieved' }, { name: 'Tower 4 finishes complete', bl: '2026-12-31', fc: '2026-12-28', status: 'On track' },
        { name: 'Tower 5 finishes complete', bl: '2027-01-20', fc: '2027-01-18', status: 'On track' }, { name: 'Occupancy certificate, towers 4–5', bl: '2027-02-10', fc: '2027-02-08', status: 'Watch' },
        { name: 'Final handover', bl: '2027-02-28', fc: '2027-02-21', status: 'On track' }],
      progress6: { labels: ['Jul 26', 'Aug 26', 'Sep 26', 'Oct 26', 'Nov 26', 'Dec 26'], planned: [72, 75, 78, 81, 84, 87], actual: [72, 75, 79, 82, 85, 88] },
      safety: { ltifr: 0.09, nearMiss30: 22, manhoursM: 4.4 }, quality: { openNcrs: 4, closed30: 15 } }),
  ];
  D.projectByKey = key => D.portfolio.find(p => p.key === key);
  D.portfolioTotals = (() => {
    const P = D.portfolio, bac = P.reduce((s, p) => s + p.bacCr, 0);
    const w = k => Math.round(P.reduce((s, p) => s + p.bacCr * p[k], 0) / bac * 10) / 10;
    return { projects: P.length, bacCr: bac, actual: w('actual'), planned: w('planned'),
      workforce: P.reduce((s, p) => s + p.workforce.onSite, 0), workforcePlanned: P.reduce((s, p) => s + p.workforce.planned, 0) };
  })();

  /* Skyline's own portfolio row is the project object itself, with portfolio-level fields added */
  Object.assign(D.project, D.portfolio[0], {
    forecast: D.recovery[0].completion,
    risks: D.risks.slice().sort((a, b) => b.score - a.score).slice(0, 3).map(r => ({ id: r.id, title: r.title, score: r.score, owner: (D.stakeholders.find(s => s.id === r.owner) || {}).short })),
    milestones: D.milestones.map(m => ({ id: m.id, name: m.name, bl: m.bl, fc: m.fc, status: m.status })),
    progress6: { labels: D.evm.rows.slice(16, 22).map(r => r.label), planned: D.evm.rows.slice(16, 22).map(r => Math.round(r.pv / BAC * 1000) / 10),
      actual: D.evm.rows.slice(16, 22).map(r => Math.round(r.ev / BAC * 1000) / 10) },
    safety: { ltifr: 0.16, nearMiss30: 0, manhoursM: 4.1 }, quality: { openNcrs: D.ncrs.filter(n => n.status === 'Open').length, closed30: 0 },
    summary: 'Tower A is topped out and in facade and fit-out. Tower B is the critical path: its L12 slab is late on steel, a crane and a short rebar crew. Tower C is slightly ahead.',
  });
  D.portfolio[0] = D.project;
  const since30 = D.addDays(D.now.date, -30);
  D.project.safety.nearMiss30 = D.observations.filter(o => o.domain === 'Safety' && o.at >= since30).length;
  D.project.quality.closed30 = D.ncrs.filter(n => n.closed && n.closed >= since30).length;

  /* display names for collections that carry a title or label instead */
  D.events.forEach(e => { e.name = e.title; });
  D.observations.forEach(o => { o.name = o.label; });

  /* ---------- 27. entity index ---------- */
  D.COLLECTIONS = ['buildings', 'zones', 'floorZones', 'workfronts', 'packages', 'activities', 'milestones', 'schedule', 'contractors', 'suppliers', 'stakeholders',
    'crews', 'equipment', 'workOrders', 'materials', 'pos', 'deliveries', 'drawings', 'specs', 'bimObjects', 'rfis', 'cameras', 'sensors', 'observations',
    'inspections', 'ncrs', 'events', 'hazards', 'defects', 'deviations', 'risks', 'dependencies', 'costs', 'interventions', 'outcomes', 'portfolio'];
  D.all = {};
  D.dupes = [];
  const put = e => { if (D.all[e.id] && D.all[e.id] !== e) D.dupes.push(e.id); D.all[e.id] = e; };
  [D.enterprise, D.project, D.site].forEach(put);
  Object.values(D._levels).forEach(rows => rows.forEach(put));
  D.COLLECTIONS.forEach(k => D[k].forEach(put));
  const ALIAS = { A: 'BLD-A', B: 'BLD-B', C: 'BLD-C', P: 'BLD-P', sbp: 'PRJ-SBP', hpo: 'PRJ-HPO', ctc: 'PRJ-CTC', rvr: 'PRJ-RVR' };
  D.get = id => D.all[id] || D.all[ALIAS[id]] || null;
  D.byType = type => Object.values(D.all).filter(e => e.type === type);
  D.name = id => { const e = D.get(id); return e ? e.name || e.title || e.id : String(id || ''); };
  D.cls = id => { const e = D.get(id); return e ? D.ontology.classes[e.type] : null; };
  D.event = id => D.events.find(e => e.id === id);
  D.risk = id => D.risks.find(r => r.id === id);
  D.stakeholder = id => D.stakeholders.find(s => s.id === id);

  /* ---------- 28. knowledge graph edges [fromId, relation, toId] ---------- */
  D.edges = (() => {
    const E = [], seen = new Set();
    const add = (a, rel, b) => { if (!a || !b || a === b) return; const k = a + '|' + rel + '|' + b; if (seen.has(k)) return; seen.add(k); E.push([a, rel, b]); };
    const isSpatial = id => ['Site', 'Building', 'Floor', 'Zone', 'Workfront'].includes((D.get(id) || {}).type);

    /* organisation and space */
    add('PRJ-SBP', 'belongs to', 'ENT-MER');
    D.portfolio.filter(p => p.id !== 'PRJ-SBP').forEach(p => add(p.id, 'belongs to', 'ENT-MER'));
    add('SITE-SBP', 'belongs to', 'PRJ-SBP');
    D.zones.forEach(z => add(z.id, 'located within', 'SITE-SBP'));
    D.buildings.forEach(b => { add(b.id, 'located within', 'SITE-SBP'); add(b.id, 'located within', 'Z-' + b.zone); add(b.manager, 'responsible for', b.id); });
    Object.values(D._levels).forEach(rows => rows.forEach(l => add(l.id, 'belongs to', l.parent)));
    D.floorZones.forEach(z => add(z.id, 'located within', z.parent));
    D.workfronts.forEach(w => add(w.id, 'located within', w.parent));
    add('CO-MER', 'assigned to', 'PRJ-SBP');
    D.contractors.filter(c => c.id !== 'CO-MER').forEach(c => add(c.id, 'assigned to', 'CO-MER'));
    D.suppliers.forEach(s => add(s.id, 'assigned to', 'PRJ-SBP'));
    D.stakeholders.forEach(s => add(s.id, 'belongs to', D.get(s.org) ? s.org : 'PRJ-SBP'));

    /* schedule */
    D.schedule.forEach(s => add(s.id, 'belongs to', s.parent));
    D.packages.forEach(p => { add(p.id, 'belongs to', p.parent); p.contractors.forEach(c => add(c, 'assigned to', p.id)); });
    D.activities.forEach(a => {
      add(a.id, 'belongs to', a.pkg);
      if (a.critical || (a.fcStart && a.fcStart <= '2027-01-03' && a.fcFinish >= D.now.date)) add(a.id, 'belongs to', a.critical ? 'SCH-MASTER' : 'SCH-LA3W');
      a.preds.forEach(p => add(a.id, 'depends on', p));
      if (a.wf) add(a.id, 'located within', a.wf); else if (a.level != null && a.bid) add(a.id, 'located within', D.levelId(a.bid, a.level));
      if (a.crew) add(a.crew, 'assigned to', a.id);
      if (a.drawing) add(a.id, 'requires', a.drawing);
      if (a.holdPoint) add(a.id, 'verified by', a.holdPoint);
    });
    D.milestones.forEach(m => { add(m.id, 'belongs to', 'SCH-MASTER'); add(m.id, 'depends on', m.activity); });
    [['ACT-B12-SLAB', 'TC-02'], ['ACT-B12-SLAB', 'TC-01'], ['ACT-B12-SLAB', 'CP-02'], ['ACT-B13-COL', 'TC-02'], ['ACT-B13-SLAB', 'TC-02'], ['ACT-C10-SLAB', 'TC-03'],
      ['ACT-A-FCD', 'TC-01'], ['ACT-P-RAMP', 'EX-07'], ['ACT-B-BLK', 'PH-B'], ['ACT-B-MEPL', 'PH-B'], ['ACT-A14-FIN', 'PH-A'], ['ACT-C10-SLAB', 'CP-01']]
      .forEach(([a, e]) => add(a, 'requires', e));
    [['ACT-B12-SLAB', 'MAT-REBAR'], ['ACT-B12-SLAB', 'MAT-RMC-M40'], ['ACT-B13-COL', 'MAT-REBAR'], ['ACT-C10-SLAB', 'MAT-REBAR'], ['ACT-C10-SLAB', 'MAT-RMC-M40'],
      ['ACT-B-BLK', 'MAT-AAC'], ['ACT-B-BLK', 'MAT-CEMENT'], ['ACT-A-FCD', 'MAT-FCD'], ['ACT-B-FCD', 'MAT-FCD'], ['ACT-P-B1MEP', 'MAT-INSUL'], ['ACT-B-MEPL', 'MAT-DUCT'],
      ['ACT-B-MEPL', 'MAT-CABLE'], ['ACT-B12-SLAB', 'MAT-FORM'], ['ACT-P-SUB', 'MAT-HSD']].forEach(([a, m]) => add(a, 'consumes', m));
    D.dependencies.forEach(d => { add(d.from, 'depends on', d.id); add(d.id, 'depends on', d.on); });

    /* resources */
    D.crews.forEach(c => { add(c.id, 'belongs to', c.contractor); add(c.id, 'assigned to', c.wf || 'BLD-' + c.bid); });
    D.equipment.forEach(e => { add(e.id, 'located within', e.parent); add(e.id, 'belongs to', e.owner); (e.serves || []).forEach(b => add(e.id, 'assigned to', 'BLD-' + b));
      add('SH-PLANT', 'responsible for', e.id); });
    D.workOrders.forEach(w => add(w.id, 'belongs to', w.equip));
    add('TC-02', 'depends on', 'WO-87');
    D.materials.forEach(m => {
      add(m.id, 'located within', m.parent);
      const pos = D.pos.filter(p => p.material === m.id && p.status !== 'Draft');
      if (pos.length) pos.forEach(p => add(m.id, 'depends on', p.id)); else add(m.id, 'depends on', m.supplier);
    });
    D.pos.forEach(p => { add(p.id, 'assigned to', p.supplier); add('SH-PROC', 'responsible for', p.id); });
    D.deliveries.forEach(d => { add(d.id, 'belongs to', d.po); add(d.id, 'located within', 'Z-' + d.gate); if (d.actual && d.gate === 'gate2') add(d.id, 'observed by', 'CAM-GATE2'); });
    add('SH-LOG', 'responsible for', 'Z-yard1'); add('SH-LOG', 'responsible for', 'Z-yard2');

    /* engineering */
    D.drawings.forEach(d => { add(d.id, 'belongs to', d.parent); if (d.pkg) add(d.id, 'belongs to', d.pkg); });
    D.specs.forEach(s => add(s.id, 'belongs to', 'PRJ-SBP'));
    D.bimObjects.forEach(b => { add(b.id, 'located within', b.parent); add(b.id, 'belongs to', b.drawing); });
    D.rfis.forEach(r => { add(r.id, 'impacts', r.drawing); add(r.by, 'responsible for', r.id); add(r.id, 'assigned to', r.to); });

    /* sensing */
    D.cameras.forEach(c => { add(c.id, 'located within', c.parent); const crane = (c.mount || '').match(/TC-0\d/); if (crane) add(c.id, 'belongs to', crane[0]); });
    D.sensors.forEach(s => add(s.id, isSpatial(s.parent) ? 'located within' : 'belongs to', s.parent));
    D.observations.forEach(o => {
      add(o.id, 'observed by', o.cam); add(o.id, 'located within', o.locId);
      if (o.eventId) { add(o.id, 'contributes to', o.eventId); if (o.contractor) add(o.contractor, 'responsible for', o.id); }
    });
    D.inspections.forEach(i => {
      add(i.id, 'located within', i.parent); if (i.activity) add(i.activity, 'verified by', i.id); if (i.equip) add(i.equip, 'verified by', i.id);
      if (i.spec) add(i.id, 'requires', i.spec); if (i.drawing) add(i.id, 'requires', i.drawing); if (i.by) add(i.by, 'responsible for', i.id);
      if (i.approver) add(i.id, 'verified by', i.approver); if (i.ncr) add(i.ncr, 'belongs to', i.id);
    });
    D.ncrs.forEach(n => { add(n.id, 'located within', n.parent); if (n.spec) add(n.id, 'deviates from', n.spec); add(n.contractor, 'responsible for', n.id);
      if (n.event) add(n.id, 'contributes to', n.event); });

    /* findings */
    [...D.hazards, ...D.defects, ...D.deviations].forEach(f => {
      add(f.id, 'located within', f.locId); if (f.event) add(f.id, 'contributes to', f.event);
      if (f.from) add(f.id, 'deviates from', f.from); if (f.bim) add(f.id, 'belongs to', f.bim); if (f.equip) add(f.id, 'belongs to', f.equip);
      if (f.ncr) add(f.ncr, 'belongs to', f.id); (f.ints || []).forEach(i => add(i, 'contributes to', f.id));
    });
    add('HZ-07', 'contributes to', 'R-05');
    add('DF-03', 'belongs to', 'BLD-A');

    /* events: location, sensing, activity, requirement, responsibility, causes, impacts, findings, risks, interventions */
    D.events.forEach(e => {
      add(e.id, 'located within', e.locId);
      if (e.loc.equip) add(e.id, 'impacts', e.loc.equip);
      if (['camera', 'sensor'].includes(e.source.kind) || D.get(e.source.id) && ['Camera', 'Sensor'].includes(D.get(e.source.id).type)) add(e.id, 'observed by', e.source.id);
      e.evidence.forEach(f => { if (f.cam) add(e.id, 'observed by', f.cam); });
      add(e.id, 'impacts', e.activity);
      e.requirement.ids.forEach(r => add(e.id, 'deviates from', r));
      e.responsible.forEach(s => add(s, 'responsible for', e.id));
      e.contractors.forEach(c => add(c, 'responsible for', e.id));
      e.causes.forEach(c => c.ids.forEach(id => { if (id !== e.id && !id.startsWith('INT-')) add(id, 'contributes to', e.id); }));
      e.impacts.forEach(im => (im.ids || []).forEach(id => { if (!id.startsWith('INT-') && id !== e.id) add(e.id, 'impacts', id); }));
      e.findings.forEach(f => add(f, 'contributes to', e.id));
      e.risks.forEach(r => add(e.id, 'contributes to', r));
      e.interventions.forEach(i => add(e.id, 'mitigated by', i));
      (e.obs || []).forEach(o => add(o, 'contributes to', e.id));
      e.outcomes.forEach(o => add(e.id, 'verified by', o));
    });
    add('EV-03', 'impacts', 'EV-01');
    add('MS-B12', 'impacts', 'COST-L12');
    add('MS-HANDOVER', 'impacts', 'COST-PRIOR');

    /* risks, interventions, outcomes, costs */
    D.risks.forEach(r => { add(r.owner, 'responsible for', r.id); (r.activities || []).forEach(a => add(r.id, 'impacts', a)); r.mitigatedBy.forEach(i => add(r.id, 'mitigated by', i)); });
    D.interventions.forEach(i => {
      add(i.id, 'assigned to', i.owner);
      i.outcomeIds.forEach(o => add(i.id, 'verified by', o));
      if (i.needsApprovalBy) add(i.id, 'verified by', i.needsApprovalBy);
      if (i.cost) add(i.id, 'consumes', i.cost);
    });
    [['INT-01', 'impacts', 'PO-214'], ['INT-02', 'requires', 'TC-01'], ['INT-03', 'requires', 'CREW-C-RF'], ['INT-03', 'impacts', 'CREW-B12-RF'],
      ['INT-04', 'depends on', 'PO-221'], ['INT-05', 'requires', 'MC-50'], ['INT-06', 'depends on', 'RFI-119'], ['INT-06', 'depends on', 'ITP-STR-07'],
      ['INT-08', 'consumes', 'MAT-GUARD'], ['INT-10', 'impacts', 'BIM-B12-B2C3'], ['INT-11', 'verified by', 'ITP-STR-07'], ['INT-12', 'impacts', 'PO-214'],
      ['INT-13', 'depends on', 'WO-87'], ['INT-13', 'verified by', 'INS-TC02-TE'], ['INT-14', 'impacts', 'EX-07'], ['INT-15', 'impacts', 'MAT-INSUL'],
      ['INT-17', 'impacts', 'BIM-C8-C07'], ['INT-18', 'impacts', 'RFI-118'], ['INT-22', 'depends on', 'WO-85'], ['INT-23', 'impacts', 'PO-176'],
      ['INT-24', 'impacts', 'TC-02'], ['INT-25', 'impacts', 'SUP-METRO'], ['INT-26', 'impacts', 'LV-B10'], ['INT-27', 'impacts', 'ITP-STR']].forEach(([a, r, b]) => add(a, r, b));
    D.outcomes.forEach(o => { const v = D.get(o.verifiedBy); add(o.id, v && ['Camera', 'Sensor'].includes(v.type) ? 'observed by' : 'verified by', o.verifiedBy); });
    D.costs.forEach(c => add(c.id, 'belongs to', 'PRJ-SBP'));
    add('COST-TC02', 'belongs to', 'TC-02');
    add('PO-221', 'assigned to', 'SUP-METRO');
    return E;
  })();

  /* adjacency for fast lookups */
  D._adj = {};
  D.edges.forEach(([a, rel, b]) => {
    (D._adj[a] = D._adj[a] || []).push({ rel, dir: 'out', id: b });
    (D._adj[b] = D._adj[b] || []).push({ rel, dir: 'in', id: a });
  });

  /* ---------- 29. graph and location helpers ---------- */
  /* links(id) → [{rel, dir:'out'|'in', id, ent, label}] where label reads from id's side ('contributes to' / 'contributed to by') */
  D.links = id => (D._adj[(D.get(id) || {}).id || id] || []).map(l => ({ ...l, ent: D.get(l.id), label: l.dir === 'out' ? l.rel : D.ontology.inverse[l.rel] }));
  /* neighbors(id, depth=1) → { nodes:[{id, depth}], edges:[[a, rel, b]] } (undirected walk, edges between reached nodes only) */
  D.neighbors = (id, depth) => {
    depth = depth == null ? 1 : depth; id = (D.get(id) || {}).id || id;
    const dist = { [id]: 0 }, q = [id];
    while (q.length) { const x = q.shift(); if (dist[x] >= depth) continue; (D._adj[x] || []).forEach(l => { if (dist[l.id] == null) { dist[l.id] = dist[x] + 1; q.push(l.id); } }); }
    const nodes = Object.keys(dist).map(k => ({ id: k, depth: dist[k] }));
    return { nodes, edges: D.edges.filter(([a, , b]) => dist[a] != null && dist[b] != null) };
  };
  /* path(from, to) → { ids:[...], edges:[[a, rel, b], ...] } shortest undirected path, or null */
  D.path = (from, to) => {
    from = (D.get(from) || {}).id || from; to = (D.get(to) || {}).id || to;
    const prev = { [from]: null }, q = [from];
    while (q.length) { const x = q.shift(); if (x === to) break; (D._adj[x] || []).forEach(l => { if (!(l.id in prev)) { prev[l.id] = { x, l }; q.push(l.id); } }); }
    if (!(to in prev)) return null;
    const ids = [to], edges = [];
    for (let c = to; prev[c]; c = prev[c].x) { const { x, l } = prev[c]; ids.unshift(x); edges.unshift(l.dir === 'out' ? [x, l.rel, c] : [c, l.rel, x]); }
    return { ids, edges };
  };
  const SPATIAL = ['Project', 'Site', 'Building', 'Floor', 'Zone', 'Workfront'];
  /* the nearest spatial entity for any id (itself if spatial) */
  D.locOf = id => {
    const e = D.get(id); if (!e) return null;
    if (SPATIAL.includes(e.type)) return e.id;
    const cand = e.locId || (e.loc && e.loc.wf) || e.wf || e.parent;
    if (cand && cand !== e.id) return D.locOf(cand);
    const l = D.links(e.id).find(x => x.dir === 'out' && x.rel === 'located within'); return l ? D.locOf(l.id) : null;
  };
  /* chain(id) → spatial ids from the project down to the entity's location: ['PRJ-SBP','SITE-SBP','BLD-B','LV-B12','FZ-B12-N','WF-B12-N'] */
  D.chain = id => {
    const out = []; let c = D.locOf(id), guard = 0;
    while (c && guard++ < 12) { out.unshift(c); const e = D.get(c); if (!e || e.type === 'Project') break; c = e.parent; }
    return out;
  };
  /* selection patch for VQ.cxs.select(): {bid, level, zone, wf} from an entity's location */
  D.selOf = id => {
    const s = {}; D.chain(id).forEach(cid => { const e = D.get(cid);
      if (e.type === 'Building') s.bid = e.bid;
      if (e.type === 'Floor') { s.bid = e.bid; s.level = e.n; }
      if (e.type === 'Zone' && e.kind === 'floor') { s.bid = e.bid; s.level = e.level; s.zone = e.z; }
      if (e.type === 'Zone' && e.kind === 'site') s.site = e.key;
      if (e.type === 'Workfront') { s.wf = e.id; if (e.bid) s.bid = e.bid; if (e.level != null) s.level = e.level; if (e.z) s.zone = e.z; } });
    const e = D.get(id); if (e && e.bid && !s.bid) s.bid = e.bid; if (e && e.level != null && s.level == null && typeof e.level === 'number') s.level = e.level;
    return s;
  };
  /* events whose location is the given location or inside it */
  D.eventsAt = locId => D.events.filter(e => D.chain(e.id).includes((D.get(locId) || {}).id || locId));
  /* events, risks and interventions one hop from an entity (for panels) */
  D.related = id => {
    const ids = new Set(D.links(id).map(l => l.id));
    const evs = D.events.filter(e => ids.has(e.id) || e.id === id), rks = D.risks.filter(r => ids.has(r.id)), ins = D.interventions.filter(i => ids.has(i.id));
    return { events: evs.filter(e => e.id !== id), risks: rks, interventions: ins };
  };
  D.obsByWeek = filter => D.obsWeeks.map(w => D.observations.filter(o => o.at >= w && o.at < D.addDays(w, 7) && (!filter || filter(o))).length);

  /* ---------- 30. invariants: VQ.cx.check() returns [] when the dataset is consistent ---------- */
  D.check = () => {
    const F = [], ok = (cond, msg) => { if (!cond) F.push(msg); }, near = (a, b, tol) => Math.abs(a - b) <= (tol || 0.05);
    const sum = (rows, k) => rows.reduce((s, r) => s + r[k], 0);
    ok(!D.dupes.length, 'duplicate ids: ' + D.dupes.join(', '));
    /* ontology */
    const C = Object.keys(D.ontology.classes);
    ok(C.length === 34, `ontology has ${C.length} classes, expected 34`);
    ok(D.ontology.relations.length === 13, 'ontology must have 13 relations');
    Object.values(D.all).forEach(e => ok(C.includes(e.type), `${e.id}: unknown type ${e.type}`));
    C.forEach(c => ok(D.byType(c).length > 0, `class ${c} has no entities`));
    /* buildings, packages, project progress */
    ok(sum(D.buildings, 'budgetCr') === D.project.bacCr, 'building budgets do not sum to BAC');
    D.buildings.forEach(b => {
      const ps = D.packages.filter(p => p.bid === b.bid);
      ok(sum(ps, 'budgetCr') === b.budgetCr, `${b.name}: package budgets ≠ building budget`);
      ok(near(ps.reduce((s, p) => s + p.budgetCr * p.pct, 0) / b.budgetCr, b.actual), `${b.name}: package-weighted actual ≠ ${b.actual}`);
      ok(near(ps.reduce((s, p) => s + p.budgetCr * p.plannedPct, 0) / b.budgetCr, b.planned), `${b.name}: package-weighted planned ≠ ${b.planned}`);
      ok(D.progressSeries[b.bid].actual[11] === b.actual && D.progressSeries[b.bid].planned[11] === b.planned, `${b.name}: progress series end ≠ today`);
    });
    ok(D.project.actual === 63.9 && D.project.planned === 67, `project progress ${D.project.actual}/${D.project.planned}, expected 63.9/67`);
    /* EVM */
    const V = D.evmNow;
    ok(near(V.pv, D.project.planned / 100 * V.bac, 0.01) && near(V.ev, D.project.actual / 100 * V.bac, 0.01), 'EVM PV/EV ≠ % × BAC');
    ok(near(V.ac, V.ev / 0.973, 0.01) && near(V.cpi, 0.973, 0.001) && near(V.spi, V.ev / V.pv, 0.001) && near(V.eac, V.bac / (V.ev / V.ac), 0.1), 'EVM formulas');
    const nowRow = D.evm.rows[D.evm.nowIdx];
    ok(nowRow.pv === Math.round(V.pv * 10) / 10 && nowRow.ev === V.ev && nowRow.ac === V.ac, 'EVM series today ≠ evmNow');
    ok(D.evm.rows[D.evm.rows.length - 1].acF === Math.round(V.bac / V.cpi * 10) / 10, 'EVM forecast AC does not reach EAC');
    /* workforce */
    ok(D.workforce.actual === 1146 && D.workforce.planned === 1240, `workforce ${D.workforce.actual}/${D.workforce.planned}, expected 1146/1240`);
    const B = D.bld('B').workforce; ok(B.actual === 388 && B.planned === 430, `Tower B workforce ${B.actual}/${B.planned}`);
    ok(RF.actual === 22 && RF.planned === 30, 'CREW-B12-RF must be 22 of 30');
    ok(D.workforceSeries.actual[13] === D.workforce.actual && D.workforceSeries.planned[13] === D.workforce.planned, 'workforce series end ≠ today');
    D.crews.forEach(c => ok(D.get(c.contractor), `${c.id}: unknown contractor`));
    /* equipment and materials */
    ok(TC02.util === 0 && TC02.downHours === D.days('2026-12-09', '2026-12-11') * 24 - 14 + 9, 'TC-02 downtime hours');
    ok(D.equipment.find(e => e.id === 'TC-01').util === 82 && D.equipment.find(e => e.id === 'TC-03').util === 76, 'crane utilisation');
    D.equipment.forEach(e => ok(e.utilSeries.length === 14 && e.utilSeries[13] === e.util, `${e.id}: utilisation series`));
    ok(P214.qty === 42 && P214.delivered === 24 && P214.outstanding === 18, 'PO-214 quantities');
    ok(P214.alloc.reduce((s, a) => s + a.t, 0) === P214.outstanding, 'PO-214 dependent work ≠ outstanding');
    ok(D.liftsB.restore.nightShiftTC01 + D.liftsB.restore.mc50 + TC02.liftsNow === TC02.liftsPlan, 'Tower B lifts do not add back to plan');
    /* cameras */
    const S = D.camStats; ok(S.fixed + S.ptz + S.crane === S.total && S.total === 48 && S.online === 46, 'camera counts');
    ok(D.cameras.filter(c => c.kind === 'crane').length === S.crane, 'crane cams modelled ≠ 4');
    ok(D.cameras.filter(c => c.status === 'offline').length === S.total - S.online, 'offline cameras ≠ total − online');
    /* events */
    const n = s => D.events.filter(e => e.sev === s).length;
    ok(D.events.length === 14 && n('critical') === 1 && n('high') === 6 && n('medium') === 5 && n('low') === 2, 'event counts must be 1/6/5/2');
    D.events.forEach(e => {
      ok(sum(e.causes, 'weight') === 100, `${e.id}: cause weights sum to ${sum(e.causes, 'weight')}`);
      ok(e.evidence.length > 0 && e.evidence.every(f => f.file), `${e.id}: evidence`);
      ok(e.interventions.length > 0, `${e.id}: no interventions`);
      ok(D.get(e.locId), `${e.id}: unknown location ${e.locId}`);
      ok(D.get(e.activity), `${e.id}: unknown activity`);
      e.requirement.ids.forEach(r => ok(D.get(r), `${e.id}: unknown requirement ${r}`));
      [...e.responsible, ...e.contractors, ...e.risks, ...e.findings, ...e.linked, ...(e.obs || []), ...e.outcomes].forEach(x => ok(D.get(x), `${e.id}: unknown ref ${x}`));
      e.causes.concat(e.impacts).forEach(c => (c.ids || []).forEach(x => ok(D.get(x), `${e.id}: unknown cause/impact ref ${x}`)));
      e.evidence.forEach(f => { if (f.cam) ok(D.get(f.cam), `${e.id}: unknown evidence camera ${f.cam}`); });
      ok(e.findings.length > 0, `${e.id}: no hazard, defect or deviation`);
      ok(e.risks.length > 0, `${e.id}: no risk`);
      const cams = D.links(e.id).filter(l => l.rel === 'observed by' && l.dir === 'out');
      ok(cams.length > 0, `${e.id}: not connected to a camera or sensor`);
      ok(e.conf == null || e.source.kind === 'camera', `${e.id}: confidence on a non-vision event`);
    });
    ok(sum(D.event('EV-01').causes, 'weight') === 100 && D.event('EV-01').causes.map(c => c.weight).join() === '42,24,21,13', 'EV-01 weights must be 42/24/21/13');
    /* risks */
    ok(D.risks.length >= 10, 'fewer than 10 risks');
    D.risks.forEach(r => { ok(D.get(r.owner), `${r.id}: unknown owner`); ok(r.score === r.L * r.I, `${r.id}: score`); (r.events || []).forEach(x => ok(D.get(x), `${r.id}: unknown event ${x}`)); });
    /* interventions */
    ok(D.interventions.length >= 20, 'fewer than 20 interventions');
    const STAT = ['Proposed', 'Assigned', 'In progress', 'Completed', 'Verified', 'Rejected'];
    D.interventions.forEach(i => {
      ok(STAT.includes(i.status), `${i.id}: bad status`);
      ok(D.stakeholder(i.owner), `${i.id}: unknown owner ${i.owner}`);
      ok(!i.needsApprovalBy || D.stakeholder(i.needsApprovalBy), `${i.id}: unknown approver`);
      ok(i.eventIds.length + i.riskIds.length > 0, `${i.id}: references no event or risk`);
      i.eventIds.forEach(x => ok(D.event(x), `${i.id}: unknown event ${x}`)); i.riskIds.forEach(x => ok(D.risk(x), `${i.id}: unknown risk ${x}`));
      i.outcomeIds.forEach(x => ok(D.get(x), `${i.id}: unknown outcome ${x}`));
      ok(!['Verified'].includes(i.status) || !i.needsApprovalBy || i.approvedBy, `${i.id}: verified without approval`);
    });
    ['Schedule', 'Safety', 'Quality', 'Materials', 'Equipment'].forEach(k => ok(D.interventions.some(i => i.kind === k), `no ${k} interventions`));
    /* recovery and forecast (PLAN §1) */
    const [A, Bo, Co] = D.recovery;
    ok(A.completion === '2027-07-21' && A.exposureCr === 3.78, `option A ${A.completion} ₹${A.exposureCr} cr`);
    ok(Bo.recoversDays === 3 && Bo.completion === '2027-07-18' && Bo.exposureCr === 2.52 && Bo.actionCostCr === 0.09, 'option B numbers');
    ok(Co.recoversDays === 6 && Co.completion === '2027-07-15' && Co.exposureCr === 1.26 && Co.actionCostCr === 0.18, 'option C numbers');
    ok(D.addDays(D.l12.baselinePour, D.l12.slipDays) === D.l12.doNothingPour, 'L12 pour dates');
    ok(D.milestones.find(m => m.id === 'MS-HANDOVER').fc === '2027-07-21', 'handover forecast');
    ok(D.interventions.filter(i => i.recoversDays && ['In progress', 'Completed', 'Verified'].includes(i.status)).length === 0, 'seed must start with no recovery in progress');
    /* outcomes */
    D.outcomes.forEach(o => { o.steps.forEach(s => ok(D.get(s.int), `${o.id}: unknown intervention ${s.int}`)); ok(!o.verifiedBy || D.get(o.verifiedBy), `${o.id}: unknown verifier`); });
    /* graph */
    D.edges.forEach(([a, r, b]) => { ok(D.get(a), `edge from unknown ${a}`); ok(D.get(b), `edge to unknown ${b}`); ok(D.ontology.relations.includes(r), `unknown relation ${r}`); });
    ok(D.edges.length >= 300, `only ${D.edges.length} edges`);
    D.events.forEach(e => ok(D._adj[e.id] && D._adj[e.id].length >= 8, `${e.id}: too few edges`));
    const chain = ['EV-04', 'PO-214', 'MAT-REBAR', 'ACT-B12-SLAB', 'MS-B12', 'COST-L12'];
    chain.slice(1).forEach((id, k) => ok(D.path(chain[k], id) && D.path(chain[k], id).ids.length === 2, `scenario chain broken at ${chain[k]} → ${id}`));
    /* parents and portfolio */
    Object.values(D.all).forEach(e => { if (e.parent) ok(D.get(e.parent), `${e.id}: unknown parent ${e.parent}`); });
    ok(D.portfolio.length === 4 && D.portfolioTotals.bacCr === 2730, 'portfolio totals');
    D.portfolio.forEach(p => ok(p.risks && p.risks.length >= 3 && p.milestones.length >= 4 && p.progress6.actual.length === 6 && p.safety && p.quality, `${p.id}: incomplete profile`));
    return F;
  };
  /* media check (warnings, not failures): evidence boxes that the media library does not have yet */
  D.checkMedia = () => {
    const W = [], M = VQ.cxMedia || {};
    D.events.forEach(e => e.evidence.forEach(f => {
      const m = M[f.file]; if (!m) { W.push(`${e.id}: no media entry for ${f.file}`); return; }
      f.boxes.forEach(([k]) => { if (!k.split('|').some(x => m.boxes && m.boxes[x])) W.push(`${e.id}: ${f.file} has no box '${k}'`); });
    }));
    return W;
  };

  return D;
})();

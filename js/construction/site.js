/* =========================================================
   VizionIQ for Construction · spatial components (SPATIAL agent)

   VQ.Site  Skyline Business Park site plan. Same calling convention as the refinery
            VQ.Site.render: a mounted SVG plot plan with zoom controls, focus, highlight,
            filter, pins with callouts, paths, legends and a map note. World 1000 x 600,
            north up. Layers: progress, risk, equipment, workforce, logistics, cameras.
   VQ.Bim   BIM-style views of the towers:
            tower(o)  axonometric level stack of one tower
            floor(o)  architectural floor plan of one level (grid A–F x 1–7)
            stack(o)  all buildings side by side as a level heatmap

   Every component returns an HTML string; the SVG is drawn when the screen mounts so it
   fits the width of its card (VQ.mount, same as VQ.C charts).
   Click conventions: pins and cells take `go` (data-go route) or `do` (data-do action);
   functions such as o.click(level) return a ready attribute string, e.g. 'data-do="sel|level=12"'.
   ========================================================= */

/* ---------- icons this file draws with (added only when the shared set lacks them) ---------- */
(() => {
  const add = {
    crane: '<path d="M6 21V4M6 4h15M6 4l-3 4h3M6 9l5-5M18 4v6M16 10h4M3 21h6"/><path d="M6 13l4-4M6 17l4-4"/>',
    camera: '<path d="M2 8h13v8H2zM15 11l6-3v8l-6-3M5 16v5"/>',
    excavator: '<path d="M2 20h13M3 20v-3h10v3M5 17v-4h5l2 4M11 13l5-8 5 4-3 4M18 13v3"/>',
    hoist: '<path d="M5 2v20M19 2v20M5 5h14M8 9h8v8H8zM8 13h8"/>',
    mixer: '<path d="M2 17V9h5l2 3M9 12a5 4 0 0 1 9-3l3 4-10 4zM2 17h20"/><circle cx="6" cy="19" r="2"/><circle cx="17" cy="19" r="2"/>',
    pump: '<rect x="3" y="9" width="11" height="9" rx="1.5"/><path d="M14 12h4a3 3 0 0 1 3 3v4M6 9V6h5v3M3 21h13"/>',
  };
  Object.keys(add).forEach(k => { if (!VQ.ICONS[k]) VQ.ICONS[k] = add[k]; });
})();

/* =========================================================
   VQ.Site · the site plan
   ========================================================= */
VQ.Site = (() => {
  const esc = VQ.esc;
  const TONE = { crit: '#d8342f', warn: '#f5a300', serious: '#ec6a2c', good: '#12a150', info: '#1565d8', violet: '#6a4fd0',
    navy: '#0d3170', gray: '#7d8aa0', teal: '#0f8f86' };
  /* severity and status words screens tend to pass instead of tone keys */
  const ALIAS = { critical: 'crit', high: 'serious', medium: 'warn', low: 'info', ok: 'good', running: 'good', down: 'crit',
    watch: 'warn', standby: 'gray', idle: 'gray' };
  const tone = t => (t && t[0] === '#') ? t : TONE[ALIAS[t] || t] || TONE.navy;

  /* palette of the drafting style (matches the refinery plot plan) */
  const C = { ground: '#dfe6da', site: '#eef1f4', block: '#dde4ee', blockLine: '#b4c0d2', tower: '#d3dbe7', towerLine: '#8f9db3',
    core: '#b3bfd0', detail: '#c9d3e2', detailLine: '#97a6bd', road: '#fff', roadDash: '#cfd6df', hoarding: '#8a5cd6',
    ink: '#23324f', muted: '#66738c', steel: '#b39a86', steelLine: '#8c7563' };

  /* ---------- zones: key -> { name, long, rect [x, y, w, h], group } ---------- */
  const Z = {
    podium: { name: 'Podium', long: 'Podium · basements B1–B2', rect: [70, 70, 860, 230], group: 'structures', bid: 'P', label: 'bl', anchor: [652, 190] },
    twA: { name: 'Tower A', long: 'Tower A · G+21', rect: [95, 95, 200, 175], group: 'structures', bid: 'A', tower: 1 },
    twB: { name: 'Tower B', long: 'Tower B · G+18', rect: [400, 95, 200, 175], group: 'structures', bid: 'B', tower: 1 },
    twC: { name: 'Tower C', long: 'Tower C · G+16', rect: [705, 105, 190, 160], group: 'structures', bid: 'C', tower: 1 },
    ramp: { name: 'Ramp', long: 'Basement ramp', rect: [305, 278, 62, 52], group: 'structures', label: 'below' },
    welfare: { name: 'Welfare', tiny: 'Welfare', long: 'Labour welfare block', rect: [70, 356, 120, 116], group: 'facilities' },
    yard2: { name: 'Yard 2', tiny: 'Y2', long: 'Yard 2 · cement, blocks, formwork', rect: [204, 356, 166, 116], group: 'logistics' },
    rmc: { name: 'RMC bay', tiny: 'RMC', long: 'RMC unloading & pump bay', rect: [384, 356, 122, 116], group: 'logistics' },
    yard1: { name: 'Yard 1 · rebar', tiny: 'Yard 1', long: 'Yard 1 · rebar & steel', rect: [520, 356, 216, 116], group: 'logistics' },
    stp: { name: 'STP', long: 'STP & utilities trench', rect: [750, 356, 70, 116], group: 'utilities' },
    power: { name: 'DG & substation', tiny: 'DG / sub', long: 'DG sets & substation', rect: [834, 356, 98, 116], group: 'utilities' },
    gate1: { name: 'Gate 1', long: 'Gate 1 · main entry', rect: [72, 522, 100, 53], group: 'logistics', label: 'left' },
    office: { name: 'Site offices', tiny: 'Offices', long: 'Site offices', rect: [190, 510, 170, 56], group: 'facilities' },
    gate2: { name: 'Gate 2', long: 'Gate 2 · logistics', rect: [800, 522, 110, 53], group: 'logistics', label: 'left' },
    /* the haul road is a loop, not a block: rect is its bounding box, anchor is where its pins and label sit */
    haul: { name: 'Haul road', long: 'Haul road (one-way loop)', rect: [50, 338, 900, 152], group: 'logistics', road: 1, anchor: [950, 414] },
  };
  const ZONE_ORDER = ['podium', 'twA', 'twB', 'twC', 'ramp', 'welfare', 'yard2', 'rmc', 'yard1', 'stp', 'power', 'gate1', 'office', 'gate2'];
  const center = k => {
    const z = Z[k] || Z.twB;
    if (z.anchor) return z.anchor.slice();
    const r = z.rect; return [r[0] + r[2] / 2, r[1] + r[3] / 2];
  };

  /* ---------- point features (positions owned here, referenced by id) ---------- */
  const POINTS = {
    'TC-01': { x: 345, y: 160, kind: 'crane', zone: 'twA', label: 'TC-01', radius: 205, jib: -8, name: 'TC-01 · luffing jib, 12 t' },
    'TC-02': { x: 468, y: 286, kind: 'crane', zone: 'twB', label: 'TC-02', radius: 150, jib: -96, name: 'TC-02 · Tower B crane' },
    'TC-03': { x: 790, y: 280, kind: 'crane', zone: 'twC', label: 'TC-03', radius: 140, jib: -62, name: 'TC-03 · Tower C crane' },
    'PH-A': { x: 262, y: 278, kind: 'hoist', zone: 'twA', label: 'PH-A', name: 'Hoist PH-A' },
    'PH-B': { x: 548, y: 278, kind: 'hoist', zone: 'twB', label: 'PH-B', name: 'Hoist PH-B' },
    'PH-C': { x: 858, y: 273, kind: 'hoist', zone: 'twC', label: 'PH-C', name: 'Hoist PH-C' },
    'CP-01': { x: 455, y: 428, kind: 'pump', zone: 'rmc', label: 'CP-01', name: 'CP-01 · truck-mounted pump, 42 m boom' },
    'CP-02': { x: 590, y: 290, kind: 'pump', zone: 'twB', label: 'CP-02', name: 'CP-02 · static line pump' },
    'EX-07': { x: 336, y: 318, kind: 'excavator', zone: 'ramp', label: 'EX-07', name: 'EX-07 · excavator' },
    'MC-50': { x: 500, y: 48, kind: 'mobile', zone: 'twB', label: 'MC-50 pad', radius: 120, name: 'MC-50 staging pad (50 t mobile crane)' },
    /* camera mounts used by the scenario */
    'CAM-B12N': { x: 470, y: 118, kind: 'camera', zone: 'twB', label: 'CAM-B12N', dir: 160, name: 'CAM-B12N · jib camera over the Tower B north workfront' },
  };
  const point = id => POINTS[id] ? [POINTS[id].x, POINTS[id].y] : null;
  const EQUIP_ICON = { crane: 'crane', hoist: 'hoist', pump: 'pump', excavator: 'excavator', mobile: 'crane', camera: 'camera' };

  /* tower grid inside a footprint: A–F west to east, 1–7 north to south */
  const towerGrid = r => ({
    x: i => r[0] + 8 + (r[2] - 16) * i / 5,
    y: j => r[1] + 8 + (r[3] - 16) * j / 6,
  });

  /* ---------- roads ---------- */
  const ROAD = { n: 338, s: 490, w: 50, e: 950 };
  const ROADS = [
    `M${ROAD.w},${ROAD.n} H${ROAD.e} V${ROAD.s} H${ROAD.w} Z`, /* haul road loop */
    `M147,${ROAD.s} V575`, /* Gate 1 stub */
    `M885,${ROAD.s} V575`, /* Gate 2 stub */
  ];
  const ACCESS = `M${ROAD.w},${ROAD.n} V48 H455`; /* temporary north access track to the MC-50 pad */

  /* ---------- logistics routes (drawn by the logistics layer) ---------- */
  const ROUTES = [
    { key: 'steel', label: 'Steel · Gate 2 → Yard 1', tone: 'serious', pts: [[879, 572], [879, 495], [640, 495], [640, 476]] },
    { key: 'rmc', label: 'Transit mixers · Gate 2 → RMC', tone: 'info', pts: [[891, 572], [891, 485], [445, 485], [445, 476]] },
    { key: 'lift', label: 'Crane lifts · Yard 1 → Tower B', tone: 'violet', pts: [[600, 362], [560, 250], [520, 182]], dash: 'dot' },
    { key: 'yard2', label: 'Telehandler · Yard 2 → hoists', tone: 'teal', pts: [[300, 352], [300, 343], [870, 343], [866, 290]] },
    { key: 'yard2a', label: '', tone: 'teal', pts: [[262, 352], [262, 292]] },
    { key: 'crew', label: 'Walkway · Gate 1 → towers', tone: 'gray', pts: [[150, 556], [150, 502], [197, 502], [197, 350], [222, 300]], dash: 'dot' },
  ];

  /* ---------- small drawing helpers ---------- */
  const R = (x, y, w, h, fill, stroke, sw, extra) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke || 'none'}" stroke-width="${sw || 0}" ${extra || ''}/>`;
  const L = (x1, y1, x2, y2, stroke, sw, extra) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${sw}" ${extra || ''}/>`;
  const T = (x, y, txt, size, o) => {
    o = o || {};
    const halo = o.halo === false ? '' : `paint-order:stroke;stroke:${o.haloColor || '#fff'};stroke-width:${o.halo || size * 0.3}px;stroke-linejoin:round;`;
    return `<text x="${x}" y="${y}" text-anchor="${o.anchor || 'middle'}" ${o.rotate ? `transform="rotate(${o.rotate} ${x} ${y})"` : ''}`
      + ` style="font-size:${size}px;font-weight:${o.weight || 700};fill:${o.fill || C.ink};${halo}">${esc(txt)}</text>`;
  };
  /* rough text width for Inter at a given size (labels are short, this is close enough for layout) */
  const tw = (txt, size, weight) => String(txt).length * size * (weight >= 700 ? 0.6 : 0.56);
  const boxHit = (a, b) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];
  /* move a box [x, y, w, h] up or down until it clears every obstacle box; returns the box */
  const place = (b, obstacles, s) => {
    for (let i = 0; i < 6; i++) {
      const hit = obstacles.find(o => boxHit(b, o));
      if (!hit) break;
      b[1] = b[1] + b[3] / 2 >= hit[1] + hit[3] / 2 ? hit[1] + hit[3] + s : hit[1] - b[3] - s;
    }
    return b;
  };

  /* ---------- the base plan: ground, roads, zones, point features, labels ---------- */
  function plan(ctx) {
    const { s, f, o, boxes } = ctx;
    const hl = [].concat(o.highlight || []);
    const dim = k => o.filter && o.filter !== 'all' && Z[k].group !== o.filter;
    let g = `<rect x="-400" y="-400" width="1800" height="1400" fill="${C.ground}"/>`;
    g += `<rect x="25" y="25" width="950" height="550" fill="${C.site}"/>`;

    /* roads: white carriageway, dashed centre line */
    g += `<path d="${ACCESS}" stroke="#f7f8fa" stroke-width="10" fill="none" stroke-linejoin="round"/>`
      + `<path d="${ACCESS}" stroke="${C.roadDash}" stroke-width="${f(1)}" fill="none" stroke-dasharray="${f(3)} ${f(4)}"/>`;
    ROADS.forEach(d => {
      g += `<path d="${d}" stroke="${C.road}" stroke-width="14" fill="none" stroke-linejoin="round"/>`
        + `<path d="${d}" stroke="${C.roadDash}" stroke-width="${f(1)}" fill="none" stroke-dasharray="${f(8)} ${f(8)}"/>`;
    });

    /* south strip decoration: parking stalls and wheel wash (not zones, no pins) */
    for (let i = 0; i < 12; i++) g += L(392 + i * 14, 512, 392 + i * 14, 532, '#cfd6df', f(1));
    g += L(392, 532, 546, 532, '#cfd6df', f(1)) + T(469, 548, 'Parking', f(9), { weight: 600, fill: C.muted });
    g += R(712, 516, 40, 30, '#e4e9f0', '#b4c0d2', f(1), 'rx="3"');
    for (let i = 0; i < 4; i++) g += L(718 + i * 9, 520, 718 + i * 9, 542, '#b9c6d8', f(1.4));
    g += T(732, 560, 'Wheel wash', f(9), { weight: 600, fill: C.muted });

    /* zones */
    ZONE_ORDER.forEach(k => {
      const z = Z[k], [x, y, w, h] = z.rect, hot = hl.includes(k), op = dim(k) ? 0.35 : 1;
      g += `<g opacity="${op}">`;
      if (k === 'podium') {
        g += R(x, y, w, h, '#e6ebf2', hot ? TONE.crit : '#8191aa', f(hot ? 2.4 : 1.3), `rx="4" stroke-dasharray="${f(7)} ${f(4)}"`);
      } else {
        const fill = hot ? '#fde7e6' : z.tower ? C.tower : C.block;
        g += R(x, y, w, h, fill, hot ? TONE.crit : z.tower ? C.towerLine : C.blockLine, f(hot ? 2.4 : 1.2), `rx="${z.tower ? 2 : 5}"`);
      }
      g += detail(k, z, ctx);
      g += `</g>`;
    });

    /* utilities trench: STP north to the podium, dashed */
    g += `<path d="M785,356 V305 M785,330 H700" stroke="#b08a5a" stroke-width="${f(1.4)}" fill="none" stroke-dasharray="${f(5)} ${f(3)}" opacity=".8"/>`;

    /* site boundary / hoarding */
    g += `<rect x="25" y="25" width="950" height="550" fill="none" stroke="${C.hoarding}" stroke-width="${f(2.2)}" stroke-dasharray="${f(9)} ${f(5)}"/>`;

    /* zone labels on top, white halo; every label box is recorded so pins can move clear of it.
       Built before the point features so their small labels can avoid the zone names too. */
    let labels = '';
    ZONE_ORDER.concat(['haul']).forEach(k => {
      if (dim(k) || o.labels === false) return;
      const z = Z[k], [x, y, w, h] = z.rect;
      /* longest name that fits the block; if none fits, the shortest at a smaller size */
      const names = (o.longNames ? [z.long, z.name, z.tiny] : [z.name, z.tiny]).filter(Boolean);
      let size = f(11), txt = names[0];
      if (!z.road && z.label !== 'bl') {
        txt = names.find(n => tw(n, size, 700) <= w - 6);
        if (!txt) { txt = names[names.length - 1]; size = Math.max(f(8.5), +((w - 6) / (txt.length * 0.6)).toFixed(2)); }
      }
      const wpx = tw(txt, size, 700);
      let lx = x + w / 2, ly = y + 15 * s, anchor = 'middle', rot = 0;
      if (z.label === 'bl') { lx = x + 10 * s; ly = y + h - 7 * s; anchor = 'start'; }
      if (z.label === 'below') { ly = y + h - 6 * s; }
      if (z.label === 'left') { lx = x + 7 * s; anchor = 'start'; }
      if (k === 'haul') { lx = ROAD.e + 3.5 * s; ly = 414; rot = -90; }
      if (o.view && anchor === 'middle' && !rot && (lx - wpx / 2 < o.view[0] || lx + wpx / 2 > o.view[0] + o.view[2])) return;
      labels += T(lx, ly, txt, size, { anchor, rotate: rot, halo: f(3) });
      const bx = anchor === 'start' ? lx : lx - wpx / 2;
      boxes.push(rot ? [lx - 8 * s, ly - wpx / 2, 12 * s, wpx] : [bx - 2 * s, ly - size * 0.9, wpx + 4 * s, size * 1.2]);
    });

    /* point features: crane radii first, then bases and small plant, then their labels */
    g += pointFeatures(ctx) + labels;
    return g;
  }

  /* per-zone drafting detail (world units, line weights scaled to the screen) */
  function detail(k, z, ctx) {
    const { f } = ctx, [x, y, w, h] = z.rect;
    let g = '';
    if (z.tower) {
      const gr = towerGrid(z.rect);
      g += R(x + 4, y + 4, w - 8, h - 8, 'none', '#aab7ca', f(0.8), `stroke-dasharray="${f(3)} ${f(2)}"`); /* slab edge */
      for (let i = 0; i <= 5; i++) g += L(gr.x(i), y + 4, gr.x(i), y + h - 4, '#bfcadb', f(0.7));
      for (let j = 0; j <= 6; j++) g += L(x + 4, gr.y(j), x + w - 4, gr.y(j), '#bfcadb', f(0.7));
      for (let i = 0; i <= 5; i++) for (let j = 0; j <= 6; j++) {
        if ((i === 2 || i === 3) && (j === 3 || j === 4)) continue; /* core walls replace these columns */
        g += R(gr.x(i) - 2.2, gr.y(j) - 2.2, 4.4, 4.4, '#8f9db3');
      }
      const cx0 = gr.x(2), cy0 = gr.y(3), cw = gr.x(3) - cx0, ch = gr.y(4) - cy0;
      g += R(cx0, cy0, cw, ch, C.core, '#7d8aa0', f(1.1));
      for (let i = 1; i < 5; i++) g += L(cx0 + cw * i / 5, cy0, cx0 + cw * i / 5 - 6, cy0 + ch, '#9aa8bd', f(0.7));
    } else if (k === 'yard1') {
      /* rebar bundles in rows, bending shed on the east side */
      for (let row = 0; row < 5; row++) for (let c = 0; c < 2; c++) {
        const bx = x + 12 + c * 72, by = y + 30 + row * 16;
        g += R(bx, by, 62, 6, C.steel, C.steelLine, f(0.7), 'rx="1.5"');
        g += L(bx + 14, by - 1, bx + 14, by + 7, '#f3efe9', f(1)) + L(bx + 46, by - 1, bx + 46, by + 7, '#f3efe9', f(1));
      }
      g += R(x + w - 62, y + 28, 52, 78, '#e4e9f0', C.detailLine, f(1), `rx="3" stroke-dasharray="${f(4)} ${f(3)}"`);
      g += L(x + w - 54, y + 60, x + w - 18, y + 60, '#97a6bd', f(2.2)) + `<circle cx="${x + w - 36}" cy="${y + 60}" r="6" fill="none" stroke="#97a6bd" stroke-width="${f(1.2)}"/>`;
    } else if (k === 'yard2') {
      /* cement under cover, block pallets, formwork stacks */
      g += R(x + 10, y + 26, 50, 40, '#e4e9f0', C.detailLine, f(1), 'rx="2"');
      for (let i = 0; i < 5; i++) g += L(x + 10, y + 30 + i * 8, x + 60, y + 30 + i * 8, '#c9d3e2', f(0.8));
      for (let row = 0; row < 3; row++) for (let c = 0; c < 4; c++) g += R(x + 70 + c * 13, y + 28 + row * 13, 10, 10, C.detail, C.detailLine, f(0.7), 'rx="1"');
      for (let i = 0; i < 4; i++) g += R(x + 12 + i * 3, y + 78 + i * 7, 54, 5, '#d6cbb8', '#b3a58b', f(0.6));
      for (let row = 0; row < 2; row++) for (let c = 0; c < 6; c++) g += R(x + 72 + c * 13, y + 76 + row * 14, 10, 10, C.detail, C.detailLine, f(0.7), 'rx="1"');
    } else if (k === 'rmc') {
      /* two truck bays with hatched unloading strip */
      for (let i = 0; i < 2; i++) {
        g += R(x + 14 + i * 50, y + 28, 36, 78, 'none', '#aab7ca', f(1), `stroke-dasharray="${f(4)} ${f(3)}"`);
        for (let j = 0; j < 4; j++) g += L(x + 16 + i * 50, y + 92 + j * 3.5, x + 48 + i * 50, y + 92 + j * 3.5, '#c9d3e2', f(0.7));
      }
    } else if (k === 'office' || k === 'welfare') {
      const n = k === 'office' ? 4 : 3, bw = (w - 20 - (n - 1) * 6) / n;
      for (let i = 0; i < n; i++) g += R(x + 10 + i * (bw + 6), y + (k === 'office' ? 22 : 26), bw, k === 'office' ? 26 : 34, C.detail, C.detailLine, f(0.8), 'rx="2"');
      if (k === 'welfare') g += R(x + 10, y + 70, w - 20, 36, '#e4e9f0', C.detailLine, f(0.8), 'rx="3"');
    } else if (k === 'power') {
      for (let i = 0; i < 2; i++) {
        g += R(x + 10 + i * 40, y + 30, 32, 20, C.detail, C.detailLine, f(0.8), 'rx="2"');
        for (let j = 0; j < 4; j++) g += L(x + 14 + i * 40 + j * 6, y + 33, x + 14 + i * 40 + j * 6, y + 47, '#aab7ca', f(0.8));
      }
      g += R(x + 18, y + 66, 46, 36, '#e4e9f0', C.detailLine, f(0.8), 'rx="2"');
      g += `<path d="M${x + 30},${y + 84} l5,-7 l5,14 l5,-14 l5,7" fill="none" stroke="#97a6bd" stroke-width="${f(1.2)}"/>`;
    } else if (k === 'stp') {
      g += `<circle cx="${x + 22}" cy="${y + 48}" r="13" fill="${C.detail}" stroke="${C.detailLine}" stroke-width="${f(1)}"/>`;
      g += `<circle cx="${x + 50}" cy="${y + 48}" r="10" fill="${C.detail}" stroke="${C.detailLine}" stroke-width="${f(1)}"/>`;
      g += R(x + 10, y + 74, 50, 26, C.detail, C.detailLine, f(0.8), 'rx="2"');
    } else if (k === 'gate1' || k === 'gate2') {
      const gx = k === 'gate1' ? 147 : 885;
      g += R(gx - 40, y + 26, 16, 14, C.detail, C.detailLine, f(0.8), 'rx="2"'); /* guard cabin */
      g += L(gx - 18, y + 40, gx + 4, y + 40, TONE.serious, f(2)); /* boom barrier */
      g += L(gx - 24, 575, gx - 8, 562, '#7d8aa0', f(1.6)) + L(gx + 24, 575, gx + 8, 562, '#7d8aa0', f(1.6)); /* gate leaves */
    } else if (k === 'ramp') {
      g += L(x + 4, y, x + 4, y + h, '#97a6bd', f(1.6)) + L(x + w - 4, y, x + w - 4, y + h, '#97a6bd', f(1.6));
      for (let i = 0; i < 3; i++) {
        const yy = y + 10 + i * 9;
        g += `<path d="M${x + 16},${yy + 6} L${x + w / 2},${yy} L${x + w - 16},${yy + 6}" fill="none" stroke="#97a6bd" stroke-width="${f(1.2)}"/>`;
      }
    }
    return g;
  }

  /* cranes, hoists, pumps, excavator, MC-50 pad. Status tones come from the equipment layer when it is on. */
  function pointFeatures(ctx) {
    const { s, f, o, boxes } = ctx, eq = ctx.equip || {}, on = o.layer === 'equipment';
    const dim = id => o.filter && o.filter !== 'all' && o.filter !== 'structures' && o.filter !== 'equipment' && POINTS[id].kind !== 'pump';
    let rad = '', base = '', lab = '';
    Object.entries(POINTS).forEach(([id, p]) => {
      const st = eq[id], col = st ? tone(st.tone) : '#6f7f99', op = dim(id) ? 0.35 : 1;
      if (p.kind === 'crane') {
        const a = p.jib * Math.PI / 180, jx = p.x + Math.cos(a) * p.radius, jy = p.y + Math.sin(a) * p.radius;
        const cxp = p.x - Math.cos(a) * p.radius * 0.22, cyp = p.y - Math.sin(a) * p.radius * 0.22;
        rad += `<g opacity="${op}"><circle cx="${p.x}" cy="${p.y}" r="${p.radius}" fill="${on && st ? col : 'none'}" fill-opacity="${on && st ? 0.05 : 0}"`
          + ` stroke="${on && st ? col : '#8a98b0'}" stroke-width="${f(on ? 1.4 : 1.1)}" stroke-dasharray="${f(6)} ${f(5)}" opacity="${on ? 0.9 : 0.75}"/></g>`;
        base += `<g opacity="${op}">${L(cxp, cyp, jx, jy, on && st ? col : '#5d6d88', f(1.8), 'stroke-linecap="round"')}`
          + `${R(cxp - 4, cyp - 4, 8, 8, on && st ? col : '#5d6d88', '', 0, `transform="rotate(${p.jib} ${cxp} ${cyp})"`)}`
          + `<circle cx="${jx}" cy="${jy}" r="${f(2.4)}" fill="${on && st ? col : '#5d6d88'}"/>`
          + `${R(p.x - 6, p.y - 6, 12, 12, '#fff', on && st ? col : '#3d4b66', f(1.6))}${L(p.x - 6, p.y - 6, p.x + 6, p.y + 6, on && st ? col : '#3d4b66', f(1.1))}`
          + `${L(p.x + 6, p.y - 6, p.x - 6, p.y + 6, on && st ? col : '#3d4b66', f(1.1))}</g>`;
      } else if (p.kind === 'mobile') {
        const show = on || o.mc50;
        base += R(p.x - 42, p.y - 14, 84, 28, show ? '#f4f0ff' : 'none', show ? TONE.violet : '#a3adc0', f(1.1), `rx="3" stroke-dasharray="${f(4)} ${f(3)}" opacity="${op}"`);
        if (o.mc50) rad += `<circle cx="${p.x}" cy="${p.y}" r="${p.radius}" fill="${TONE.violet}" fill-opacity=".05" stroke="${TONE.violet}" stroke-width="${f(1.3)}" stroke-dasharray="${f(6)} ${f(5)}"/>`;
      } else if (p.kind === 'hoist') {
        base += `<g opacity="${op}">${R(p.x - 4.5, p.y - 4.5, 9, 9, '#fff', on && st ? col : '#5d6d88', f(1.3))}${L(p.x - 4.5, p.y, p.x + 4.5, p.y, on && st ? col : '#5d6d88', f(1))}</g>`;
      } else if (p.kind === 'pump') {
        base += `<g opacity="${op}"><circle cx="${p.x}" cy="${p.y}" r="4.5" fill="#fff" stroke="${on && st ? col : '#5d6d88'}" stroke-width="${f(1.3)}"/></g>`;
      } else if (p.kind === 'excavator') {
        base += `<g opacity="${op}">${R(p.x - 5, p.y - 4, 10, 8, '#fff', on && st ? col : '#5d6d88', f(1.2), 'rx="1.5"')}${L(p.x + 5, p.y, p.x + 12, p.y - 7, on && st ? col : '#5d6d88', f(1.4))}</g>`;
      }
      /* labels: cranes always, everything else when the equipment layer is on */
      const showLabel = p.kind === 'crane' || (on && p.kind !== 'camera') || (p.kind === 'mobile' && o.mc50);
      if (showLabel && !dim(id)) {
        const size = f(p.kind === 'crane' ? 9.5 : 9), lx = p.kind === 'mobile' ? p.x : p.x + 9 * s + (p.kind === 'crane' ? 3 : 0);
        let ly = p.kind === 'mobile' ? p.y + 3.5 * s : p.y + (p.kind === 'crane' ? 13 * s : 3.5 * s);
        const anchor = p.kind === 'mobile' ? 'middle' : 'start';
        const wpx = tw(p.label, size, 700);
        const b = place([anchor === 'middle' ? lx - wpx / 2 : lx, ly - 8.5 * s, wpx, 11 * s], boxes, s);
        ly += b[1] - (ly - 8.5 * s);
        boxes.push(b);
        lab += T(lx, ly, p.label, size, { anchor, weight: 700, fill: p.kind === 'mobile' ? TONE.violet : '#3d4b66', halo: f(2.6) });
      }
    });
    return rad + base + lab;
  }

  /* ---------- layer data (options first, then VQ.cx if it is loaded) ---------- */
  const BID_ZONE = { A: 'twA', B: 'twB', C: 'twC', P: 'podium' };
  function progressData(o) {
    const out = {};
    const put = (k, v) => {
      if (v == null) return;
      if (typeof v === 'number') out[k] = { actual: v };
      else if (Array.isArray(v)) out[k] = { actual: v[0], planned: v[1] };
      else out[k] = { actual: v.actual ?? v.pct ?? v.progress, planned: v.planned ?? v.plan };
    };
    if (o.progress) Object.entries(o.progress).forEach(([k, v]) => put(Z[k] ? k : BID_ZONE[k], v));
    else if (VQ.cx && Array.isArray(VQ.cx.buildings)) VQ.cx.buildings.forEach(b => put(BID_ZONE[b.id] || b.zone, b));
    return out;
  }
  function equipData(o) {
    const out = {};
    const norm = v => typeof v === 'string' ? { tone: v } : v || {};
    if (o.equip) Object.entries(o.equip).forEach(([id, v]) => { out[id] = norm(v); });
    else if (VQ.cx && Array.isArray(VQ.cx.equipment)) {
      VQ.cx.equipment.forEach(e => {
        if (!POINTS[e.id]) return;
        const st = String(e.status || e.state || '').toLowerCase();
        const t = /down|fault|breakdown/.test(st) ? 'crit' : /trip|watch|attention/.test(st) ? 'warn' : /standby|on.?call|idle|off/.test(st) ? 'gray' : 'good';
        out[e.id] = { tone: t, label: e.status };
      });
    }
    return out;
  }

  /* ---------- layers ---------- */
  function layerProgress(ctx) {
    const { s, f, o, uid, boxes } = ctx, P = progressData(o);
    let g = '';
    /* podium: fill only the parts not covered by the towers */
    const tw3 = ['twA', 'twB', 'twC'].map(k => { const [x, y, w, h] = Z[k].rect; return `M${x},${y}h${w}v${h}h${-w}Z`; }).join('');
    const pr = Z.podium.rect;
    g += `<defs><clipPath id="${uid}-pod"><path clip-rule="evenodd" d="M${pr[0]},${pr[1]}h${pr[2]}v${pr[3]}h${-pr[2]}Z${tw3}"/></clipPath></defs>`;
    ['podium', 'twA', 'twB', 'twC'].forEach(k => {
      const v = P[k]; if (!v || v.actual == null) return;
      const [x, y, w, h] = Z[k].rect, a = VQ.clamp(v.actual, 0, 100), behind = v.planned != null && v.planned - a > 3;
      const col = behind ? TONE.warn : TONE.info, fh = h * a / 100;
      g += `<g ${k === 'podium' ? `clip-path="url(#${uid}-pod)"` : ''}>${R(x, y + h - fh, w, fh, col, '', 0, `fill-opacity="${k === 'podium' ? 0.1 : 0.26}"`)}`;
      if (v.planned != null) {
        const py = y + h - h * VQ.clamp(v.planned, 0, 100) / 100;
        g += L(x, py, x + w, py, C.ink, f(1.3), `stroke-dasharray="${f(5)} ${f(3)}" opacity=".7"`);
      }
      g += `</g>`;
      /* % chip */
      const txt = `${Math.round(a * 10) / 10}%`, sub = v.planned != null ? ` · plan ${Math.round(v.planned * 10) / 10}%` : '';
      const size = f(10.5), wpx = tw(txt, size, 800) + tw(sub, f(9.5), 500) + 14 * s, hpx = 17 * s;
      const cx = k === 'podium' ? Z.podium.anchor[0] : x + w / 2;
      const cy = place([cx - wpx / 2, (k === 'podium' ? Z.podium.anchor[1] : y + 33 * s) - hpx / 2, wpx, hpx], boxes, s)[1] + hpx / 2;
      g += `<g>${R(cx - wpx / 2, cy - hpx / 2, wpx, hpx, '#fff', behind ? TONE.warn : '#c5cfdf', f(1), `rx="${f(8)}"`)}`
        + `<text x="${cx - wpx / 2 + 7 * s}" y="${cy + 3.6 * s}" style="font-size:${size}px;font-weight:800;fill:${behind ? '#8a5a00' : C.ink}">${txt}`
        + `<tspan style="font-size:${f(9.5)}px;font-weight:500;fill:${C.muted}">${sub}</tspan></text></g>`;
      boxes.push([cx - wpx / 2, cy - hpx / 2, wpx, hpx]);
    });
    return g;
  }

  function layerRisk(ctx) {
    const { f, o, uid } = ctx, risk = o.risk || {};
    const stops = [['lo', TONE.warn], ['mid', TONE.serious], ['hi', TONE.crit]];
    let g = `<defs>${stops.map(([k, c]) => `<radialGradient id="${uid}-rk-${k}"><stop offset="0" stop-color="${c}" stop-opacity=".75"/>`
      + `<stop offset=".55" stop-color="${c}" stop-opacity=".32"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')}</defs>`;
    Object.entries(risk).forEach(([k, v]) => {
      if (!Z[k] || v == null) return;
      v = v > 1 ? v / 100 : v;
      if (v <= 0) return;
      const [x, y, w, h] = Z[k].rect, [cx, cy] = center(k), band = v >= 0.65 ? 'hi' : v >= 0.35 ? 'mid' : 'lo';
      const rx = Math.min(w, 240) * (0.55 + v * 0.35), ry = Math.min(h, 200) * (0.6 + v * 0.35);
      g += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${uid}-rk-${band})" opacity="${0.45 + v * 0.55}" style="pointer-events:none"/>`;
      if (!Z[k].road) g += R(x, y, w, h, 'none', tone(band === 'hi' ? 'crit' : band === 'mid' ? 'serious' : 'warn'), f(1.6), `rx="4" opacity="${0.35 + v * 0.5}"`);
    });
    return g;
  }

  function layerLogistics(ctx) {
    const { f, o, uid } = ctx, routes = o.routes || ROUTES;
    const tones = [...new Set(routes.map(r => r.tone || 'info'))];
    let g = `<defs>${tones.map(t => `<marker id="${uid}-ah-${t}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto">`
      + `<path d="M0,0L10,5L0,10z" fill="${tone(t)}"/></marker>`).join('')}</defs>`;
    /* one-way circulation chevrons on the haul road (clockwise) */
    const chev = (x, y, ang) => `<path d="M-4,-4 L1,0 L-4,4" transform="translate(${x},${y}) rotate(${ang})" fill="none" stroke="#9aa8bd" stroke-width="${f(1.4)}"/>`;
    [[200, ROAD.n, 0], [700, ROAD.n, 0], [ROAD.e, 420, 90], [300, ROAD.s, 180], [720, ROAD.s, 180], [ROAD.w, 420, -90]].forEach(c => { g += chev(...c); });
    routes.forEach(rt => {
      const col = tone(rt.tone), pts = rt.pts.map(p => p.join(',')).join(' ');
      const dash = rt.dash === 'dot' ? `${f(1.5)} ${f(4)}` : `${f(7)} ${f(4)}`;
      g += `<polyline points="${pts}" fill="none" stroke="#fff" stroke-width="${f(5)}" stroke-linejoin="round" opacity=".85"/>`;
      g += `<polyline points="${pts}" fill="none" stroke="${col}" stroke-width="${f(2.4)}" stroke-dasharray="${dash}" stroke-linecap="round"`
        + ` stroke-linejoin="round" marker-end="url(#${uid}-ah-${rt.tone || 'info'})" ${rt.tip ? `data-tip="${esc(rt.tip)}"` : ''}/>`;
    });
    return g;
  }

  function layerWorkforce(ctx) {
    const { s, f, o, boxes } = ctx, crews = o.crews || {};
    let g = '';
    Object.entries(crews).forEach(([k, v]) => {
      if (!Z[k] || v == null) return;
      const n = typeof v === 'number' ? v : Array.isArray(v) ? v[0] : v.n ?? v.count;
      const plan = Array.isArray(v) ? v[1] : typeof v === 'object' ? v.plan : null;
      const short = plan != null && n < plan * 0.95, col = short ? TONE.warn : TONE.teal;
      const [cx, cy0] = center(k);
      const txt = VQ.fmt(n), sub = plan != null ? ` / ${VQ.fmt(plan)}` : '';
      const wpx = 26 * s + tw(txt, f(11), 800) + tw(sub, f(9.5), 500) + 8 * s, hpx = 20 * s;
      const cy = place([cx - wpx / 2, (Z[k].tower ? cy0 + 34 * s : cy0 + 8 * s) - hpx / 2, wpx, hpx], boxes, s)[1] + hpx / 2;
      const tip = `<b>${esc(Z[k].long || Z[k].name)}</b><br>${txt} on site${plan != null ? ` · ${VQ.fmt(plan)} planned` : ''}`;
      g += `<g data-tip="${esc(tip)}" ${v.do ? `data-do="${v.do}"` : v.go ? `data-go="${v.go}"` : ''} style="cursor:${v.do || v.go ? 'pointer' : 'default'}">`
        + `${R(cx - wpx / 2, cy - hpx / 2, wpx, hpx, '#fff', col, f(1.4), `rx="${f(10)}" style="filter:drop-shadow(0 ${f(1)}px ${f(2)}px rgba(11,37,89,.18))"`)}`
        + `<circle cx="${cx - wpx / 2 + 10 * s}" cy="${cy}" r="${f(7)}" fill="${col}"/>${VQ.iconG('users', cx - wpx / 2 + 10 * s, cy, 9 * s, '#fff', 2.4)}`
        + `<text x="${cx - wpx / 2 + 21 * s}" y="${cy + 3.8 * s}" style="font-size:${f(11)}px;font-weight:800;fill:${C.ink}">${txt}`
        + `<tspan style="font-size:${f(9.5)}px;font-weight:500;fill:${C.muted}">${sub}</tspan></text></g>`;
      boxes.push([cx - wpx / 2, cy - hpx / 2, wpx, hpx]);
    });
    return g;
  }

  /* equipment layer: status-coloured markers on every point feature that has a status */
  function equipmentPins(ctx) {
    const { o } = ctx, eq = ctx.equip;
    return Object.entries(eq).filter(([id]) => POINTS[id] && POINTS[id].kind !== 'camera').map(([id, st]) => {
      const p = POINTS[id];
      if (p.kind === 'mobile' && !o.mc50 && !st.show) return null;
      const off = p.kind === 'crane' ? [0, -16] : p.kind === 'mobile' ? [-66, 0] : [0, -13];
      return { type: p.kind === 'crane' || p.kind === 'mobile' ? 'crane' : 'equipment', x: p.x + off[0], y: p.y + off[1], icon: EQUIP_ICON[p.kind],
        tone: st.tone || 'good', do: st.do || (st.go ? null : `ent|${id}`), go: st.go, small: p.kind !== 'crane',
        tip: `<b>${esc(p.name)}</b>${st.label ? `<br>${esc(st.label)}` : ''}`, sel: st.sel, pulse: st.pulse, callout: st.callout,
        nudge: p.kind !== 'mobile' };
    }).filter(Boolean);
  }

  /* camera pins from VQ.cx.cameras when the cameras layer is on and the screen passed none */
  function dataCameraPins() {
    if (!VQ.cx || !Array.isArray(VQ.cx.cameras)) return [];
    return VQ.cx.cameras.filter(c => c.zone && Z[c.zone] || POINTS[c.id] || c.point).map(c => ({
      type: 'camera', point: POINTS[c.id] ? c.id : c.point, zone: c.zone, dx: c.dx, dy: c.dy, dir: c.dir, tone: c.online === false ? 'gray' : 'navy',
      do: `ent|${c.id}`, tip: `<b>${esc(c.id)}</b>${c.name ? ' · ' + esc(c.name) : ''}`,
    }));
  }

  /* ---------- legends ---------- */
  const sw = (bg, o) => `<i style="background:${bg};${o || ''}"></i>`;
  const dot = c => `<i class="rd" style="background:${c}"></i>`;
  const sq = c => `<i class="rd" style="background:${c};border-radius:3px"></i>`;
  const ring = c => `<i class="rd" style="background:none;border:1.5px dashed ${c};width:12px;height:12px"></i>`;
  const dashLine = (c, dotted) => `<i style="background:none;height:0;border-top:2.5px ${dotted ? 'dotted' : 'dashed'} ${c}"></i>`;
  const LEGENDS = {
    site: `<span>${ring('#8a98b0')}Crane jib radius</span><span>${sq(TONE.crit)}Alert</span><span>${dot(TONE.navy)}Camera</span>`
      + `<span>${dashLine('#8191aa')}Podium over basements</span><span>${dashLine(C.hoarding)}Site hoarding</span>`,
    progress: `<b>Progress by building</b><span>${sw(TONE.info, 'opacity:.45;height:10px;width:16px')}Built share, on plan</span>`
      + `<span>${sw(TONE.warn, 'opacity:.6;height:10px;width:16px')}More than 3 pts behind plan</span><span>${dashLine(C.ink)}Planned to date</span>`,
    risk: `<b>Risk heat</b><span>${dot(TONE.warn)}Watch</span><span>${dot(TONE.serious)}Elevated</span><span>${dot(TONE.crit)}High</span>`,
    equipment: `<b>Equipment status</b><span>${dot(TONE.good)}Running</span><span>${dot(TONE.warn)}Watch / trip</span><span>${dot(TONE.crit)}Down</span>`
      + `<span>${dot(TONE.gray)}Standby / on call</span><span>${ring('#8a98b0')}Jib radius</span>`,
    workforce: `<b>Workforce on site</b><span>${dot(TONE.teal)}At or near plan</span><span>${dot(TONE.warn)}Below plan (&lt; 95%)</span>`
      + `<span><i style="background:none;width:auto;height:auto;font-weight:700;color:${C.ink}">n / p</i>on site / planned</span>`,
    logistics: () => `<b>Logistics</b>${ROUTES.filter(r => r.label).map(r => `<span>${dashLine(tone(r.tone), r.dash === 'dot')}${esc(r.label)}</span>`).join('')}`,
    cameras: `<b>Cameras</b><span>${dot(TONE.navy)}Online</span><span>${dot(TONE.gray)}Offline</span>`
      + `<span>${sw(TONE.info, 'opacity:.25;height:10px;width:16px;border-radius:2px')}Field of view</span>`,
  };
  const legendHtml = (o) => {
    if (o.legend === false) return '';
    let L0 = o.legend || o.layer;
    if (!L0) return '';
    if (L0 === 'logistics' && o.routes) return `<b>Logistics</b>${o.routes.filter(r => r.label).map(r => `<span>${dashLine(tone(r.tone), r.dash === 'dot')}${esc(r.label)}</span>`).join('')}`;
    const v = LEGENDS[L0];
    return typeof v === 'function' ? v() : v || L0;
  };

  /* ---------- pins ---------- */
  const PIN_R = { alert: 12, crane: 11, truck: 11, material: 10, equipment: 10, camera: 9.5, crew: 10, drone: 12 };
  function pinSvg(p, c, ctx) {
    const { s, f } = ctx, col = tone(p.tone), attrs = pinAttrs(p);
    const r = (p.sel ? 1.2 : 1) * (p.small ? 0.85 : 1) * (PIN_R[p.type] || 10) * s;
    let g = '', top = c[1] - r;
    const halo = (p.sel || p.pulse) ? `<circle cx="${c[0]}" cy="${c[1]}" r="${r * 2.1}" fill="${col}" opacity=".2"/>` : '';
    if (p.type === 'alert') {
      g = `<g ${attrs}>${halo}<circle cx="${c[0]}" cy="${c[1]}" r="${r + 2 * s}" fill="#fff"/><circle cx="${c[0]}" cy="${c[1]}" r="${r}" fill="${col}"/>`
        + `${VQ.iconG(p.icon || 'alert', c[0], c[1], r * 1.25, '#fff', 2.3)}</g>`;
    } else if (p.type === 'crane' || p.type === 'material' || p.type === 'truck' || p.type === 'drone') {
      const w = (p.type === 'truck' || p.type === 'drone' ? 2.6 : 2) * r, h = 2 * r;
      const icon = p.icon || { crane: 'crane', material: 'box', truck: 'truck', drone: 'drone' }[p.type];
      g = `<g ${attrs}>${halo}<rect x="${c[0] - w / 2}" y="${c[1] - h / 2}" width="${w}" height="${h}" rx="${f(5)}" fill="${col}" stroke="#fff" stroke-width="${f(1.8)}"/>`
        + `${VQ.iconG(icon, c[0], c[1], r * 1.3, '#fff', 2.2)}</g>`;
    } else if (p.type === 'crew') {
      const txt = String(p.count ?? ''), w = 2 * r + tw(txt, f(10.5), 800) + 6 * s, h = 2 * r;
      g = `<g ${attrs}>${halo}<rect x="${c[0] - w / 2}" y="${c[1] - h / 2}" width="${w}" height="${h}" rx="${r}" fill="#fff" stroke="${col}" stroke-width="${f(1.6)}"/>`
        + `<circle cx="${c[0] - w / 2 + r}" cy="${c[1]}" r="${r - 2 * s}" fill="${col}"/>${VQ.iconG('users', c[0] - w / 2 + r, c[1], r * 1.05, '#fff', 2.4)}`
        + `<text x="${c[0] - w / 2 + 2 * r + 2 * s}" y="${c[1] + 3.8 * s}" style="font-size:${f(10.5)}px;font-weight:800;fill:${C.ink}">${esc(txt)}</text></g>`;
    } else {
      const icon = p.icon || (p.type === 'camera' ? 'camera' : p.type === 'equipment' ? 'wrench' : 'mappin');
      g = `<g ${attrs}>${halo}<circle cx="${c[0]}" cy="${c[1]}" r="${r}" fill="${col}" stroke="#fff" stroke-width="${f(1.8)}"/>`
        + `${VQ.iconG(icon, c[0], c[1], r * 1.15, '#fff', 2.3)}</g>`;
    }
    return { g, top, r };
  }
  const pinAttrs = p => `class="pin ${p.sel ? 'sel' : ''}" ${p.go ? `data-go="${p.go}"` : ''} ${p.do ? `data-do="${p.do}"` : ''} ${p.tip ? `data-tip="${esc(p.tip)}"` : ''}`;
  const pinBox = (p, c, s) => {
    const r = (p.sel ? 1.2 : 1) * (PIN_R[p.type] || 10) * s, wide = p.type === 'truck' || p.type === 'drone' ? 1.3 : p.type === 'crew' ? 1.9 : 1;
    return [c[0] - r * wide - 2 * s, c[1] - r - 2 * s, 2 * r * wide + 4 * s, 2 * r + 4 * s];
  };

  /* camera view cone: dir in degrees (0 = north, clockwise), range in world units */
  function cone(p, c, ctx) {
    const { f } = ctx, dir = (p.dir ?? 180) - 90, fov = p.fov || 60, rng = p.range || 70, col = tone(p.coneTone || 'info');
    const a0 = (dir - fov / 2) * Math.PI / 180, a1 = (dir + fov / 2) * Math.PI / 180;
    const x0 = c[0] + Math.cos(a0) * rng, y0 = c[1] + Math.sin(a0) * rng, x1 = c[0] + Math.cos(a1) * rng, y1 = c[1] + Math.sin(a1) * rng;
    return `<path d="M${c[0]},${c[1]} L${x0.toFixed(1)},${y0.toFixed(1)} A${rng},${rng} 0 0 1 ${x1.toFixed(1)},${y1.toFixed(1)} Z" fill="${col}" fill-opacity=".16"`
      + ` stroke="${col}" stroke-opacity=".55" stroke-width="${f(1)}" style="pointer-events:none"/>`;
  }

  function callout(p, c, top, ctx) {
    const { s, f, view } = ctx, co = p.callout, col = tone(p.tone);
    const lines = [co.title, ...(co.lines || [])];
    const w = (Math.max(...lines.map(l => String(l).length)) * 6.4 + (co.icon ? 40 : 20)) * s, h = (lines.length * 14.5 + 12) * s;
    /* candidate spots: asked side first, then shifted right / left, then the other side.
       The first one inside the view that covers no zone label wins. */
    const sides = co.below ? [-1, 1] : [1, -1], shifts = co.dx != null ? [co.dx] : [0, w / s / 2 + 16, -(w / s / 2 + 16)];
    let up = sides[0], bx, by, best = null;
    for (const sd of sides) {
      for (const dx of shifts) {
        const cbx = VQ.clamp(c[0] - w / 2 + dx * s, view[0] + 6 * s, view[0] + view[2] - w - 6 * s);
        const cby = sd > 0 ? top - h - (co.gap || 12) * s : c[1] + (co.gap || 18) * s;
        const inView = cby > view[1] + 2 * s && cby + h < view[1] + view[3] - 2 * s;
        const clear = !ctx.boxes.some(b => boxHit([cbx, cby, w, h], b));
        if (!best && inView) best = [sd, cbx, cby];
        if (inView && clear) { best = [sd, cbx, cby]; break; }
      }
      if (best && !ctx.boxes.some(b => boxHit([best[1], best[2], w, h], b))) break;
    }
    if (!best) best = [sides[0], VQ.clamp(c[0] - w / 2, view[0] + 6 * s, view[0] + view[2] - w - 6 * s), sides[0] > 0 ? top - h - 12 * s : c[1] + 18 * s];
    [up, bx, by] = best;
    const fill = co.tone === 'dark' ? '#16233f' : co.tone === 'crit' ? '#b5211c' : '#fff', ink = fill === '#fff' ? '#0b2559' : '#fff';
    const attrs = p.go ? `data-go="${p.go}" style="cursor:pointer"` : p.do ? `data-do="${p.do}" style="cursor:pointer"` : '';
    return `<g ${attrs}><line x1="${c[0]}" y1="${up > 0 ? top : c[1] + 10 * s}" x2="${VQ.clamp(c[0], bx + 8 * s, bx + w - 8 * s)}" y2="${up > 0 ? by + h : by}"`
      + ` stroke="${fill === '#fff' ? '#7d8aa0' : fill}" stroke-width="${f(1.6)}"/>`
      + `<rect x="${bx}" y="${by}" width="${w}" height="${h}" rx="${f(6)}" fill="${fill}" stroke="${fill === '#fff' ? '#d5dde9' : fill}" stroke-width="${f(1.4)}"`
      + ` style="filter:drop-shadow(0 ${f(1.5)}px ${f(3)}px rgba(11,37,89,.18))"/>`
      + (co.icon ? `<rect x="${bx + 7 * s}" y="${by + 8 * s}" width="${f(22)}" height="${f(22)}" rx="${f(5)}" fill="${tone(co.iconTone || p.tone) || col}"/>`
        + VQ.iconG(co.icon, bx + 18 * s, by + 19 * s, 14 * s, '#fff', 2.3) : '')
      + lines.map((l, i) => `<text x="${bx + (co.icon ? 36 : 10) * s}" y="${by + (17 + i * 14.5) * s}" style="font-size:${f(i ? 10.8 : 11.5)}px;font-weight:${i ? 500 : 700};fill:${ink}">${esc(l)}</text>`).join('')
      + `</g>`;
  }

  /* where a pin sits: x/y, a point id (p.point or p.at), a zone key + dx/dy */
  const at = p => {
    if (p.x != null) return [p.x, p.y];
    const id = p.point || p.at;
    const base = id && POINTS[id] ? point(id) : center(p.zone || 'twB');
    return [base[0] + (p.dx || 0), base[1] + (p.dy || 0)];
  };

  /* move pins off label boxes and off each other (the refinery let pins cover zone names) */
  function nudge(list, obstacles, s) {
    const placed = [];
    list.forEach(item => {
      let c = item.c.slice();
      if (item.p.nudge !== false) {
        for (let i = 0; i < 8; i++) {
          const b = pinBox(item.p, c, s);
          const hit = obstacles.find(o => boxHit(b, o));
          if (hit) {
            const mid = hit[1] + hit[3] / 2;
            c[1] = c[1] >= mid ? hit[1] + hit[3] + (b[3] / 2) + 1 * s : hit[1] - (b[3] / 2) - 1 * s;
            continue;
          }
          const near = placed.find(q => boxHit(b, q));
          if (near) { c[0] = near[0] + near[2] + b[2] / 2 + 1 * s; continue; }
          break;
        }
      }
      item.c = c;
      placed.push(pinBox(item.p, c, s));
    });
  }

  /* ---------- render ---------- */
  const VIEW = [12, 12, 976, 632]; /* whole site, with room under the hoarding for a bottom legend */
  let seq = 0;

  function render(o) {
    o = o || {};
    const H0 = o.h || 340, uid = 'st' + (++seq);
    const id = VQ.mount(el => draw(el, o, H0, uid));
    return `<div class="map cx-map" data-m="${id}" style="min-height:${H0}px;background:${C.ground}"></div>`;
  }

  function draw(el, o, H0, uid) {
    const W = Math.max(260, el.clientWidth), H = Math.max(H0, el.clientHeight);
    if (!el._z) el._z = { k: 1, focus: o.focus || null };
    let [x0, y0, vw, vh] = VIEW;
    if (el._z.focus && Z[el._z.focus]) {
      const [x, y, w, h] = Z[el._z.focus].rect, pad = o.focusPad || 60;
      x0 = x - pad; y0 = y - pad; vw = w + pad * 2; vh = h + pad * 2;
    }
    if (el._z.k !== 1) { const cx = x0 + vw / 2, cy = y0 + vh / 2; vw /= el._z.k; vh /= el._z.k; x0 = cx - vw / 2; y0 = cy - vh / 2; }
    const ar = W / H;
    const fit = v => {
      let [a, b, c, d] = v;
      if (c / d < ar) { const n = d * ar; a -= (n - c) / 2; c = n; } else { const n = c / ar; b -= (n - d) / 2; d = n; }
      return [a, b, c, d];
    };
    let fitted = fit([x0, y0, vw, vh]);
    /* whole-site view: keep the hoarding clear of the legend strip (its height is measured after the first draw) */
    const legPx = el._legH || 0;
    if (legPx && !el._z.focus && el._z.k === 1) {
      let v = [x0, y0, vw, vh];
      for (let i = 0; i < 4; i++) {
        const sc = fitted[2] / W, py = (575 - fitted[1]) / sc, lim = H - legPx - 14;
        if (py <= lim) break;
        v = [v[0], v[1], v[2], v[3] + (py - lim) * sc * 1.15];
        fitted = fit(v);
      }
    }
    [x0, y0, vw, vh] = fitted;
    const s = vw / W, f = n => +(n * s).toFixed(2);
    const ctx = { s, f, o: { ...o, view: [x0, y0, vw, vh] }, uid, boxes: [], view: [x0, y0, vw, vh], equip: o.layer === 'equipment' ? equipData(o) : {} };

    let g = plan(ctx);
    /* clickable zones (below layers and pins) */
    if (o.click) ZONE_ORDER.forEach(k => {
      const attr = o.click(k); if (!attr) return;
      const [x, y, w, h] = Z[k].rect;
      g += `<rect class="cx-zone-hit" x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#fff" fill-opacity="0" ${attr} data-tip="${esc(Z[k].long || Z[k].name)}"/>`;
    });

    if (o.layer === 'progress') g += layerProgress(ctx);
    if (o.layer === 'risk') g += layerRisk(ctx);
    if (o.layer === 'logistics') g += layerLogistics(ctx);
    if (o.layer === 'workforce') g += layerWorkforce(ctx);
    (o.paths || []).forEach(pa => {
      const col = tone(pa.tone || 'info');
      g += `<polyline points="${pa.pts.map(q => q.join(',')).join(' ')}" fill="none" stroke="${col}" stroke-width="${f(1.8)}" stroke-dasharray="${f(6)} ${f(5)}" opacity=".85"/>`;
    });

    /* pins: filter, add layer pins, nudge clear of labels, draw (selected last), then callouts */
    let pins = (o.pins || []).filter(p => !(o.filter && o.filter !== 'all' && p.group && p.group !== o.filter));
    if (o.layer === 'equipment') pins = equipmentPins(ctx).concat(pins);
    if (o.layer === 'cameras' && !pins.some(p => p.type === 'camera')) pins = dataCameraPins().concat(pins);
    const items = pins.map(p => ({ p, c: at(p) })).sort((a, b) => (a.p.sel ? 1 : 0) - (b.p.sel ? 1 : 0));
    nudge(items, ctx.boxes, s);
    let cones = '', body = '', calls = '';
    items.forEach(({ p, c }) => {
      if (p.type === 'camera' && (p.cone || p.dir != null || o.layer === 'cameras')) cones += cone(p, c, ctx);
      const r = pinSvg(p, c, ctx);
      body += r.g;
      if (p.callout) calls += callout(p, c, r.top, ctx);
    });
    g += cones + body + calls;

    /* north arrow */
    const nx = o.ctl === false || o.ctlLeft ? 30 : 66;
    g += `<g transform="translate(${x0 + vw - nx * s},${y0 + 40 * s})"><path d="M0,${-16 * s} L${7 * s},${8 * s} L0,${3 * s} L${-7 * s},${8 * s}Z" fill="${C.ink}"/>`
      + `<text y="${-20 * s}" text-anchor="middle" style="font-size:${f(10)}px;font-weight:700;fill:${C.ink}">N</text></g>`;

    const leg = legendHtml(o);
    el.innerHTML = `<svg viewBox="${x0} ${y0} ${vw} ${vh}" preserveAspectRatio="xMidYMid meet" style="height:100%">${g}</svg>`
      + (o.ctl === false ? '' : `<div class="map-ctl" ${o.ctlLeft ? 'style="right:auto;left:10px"' : ''}><button data-z="in" aria-label="Zoom in">${VQ.I('plus')}</button>`
        + `<button data-z="out" aria-label="Zoom out">${VQ.I('minus')}</button><button data-z="reset" aria-label="Whole site">${VQ.I('layers')}</button></div>`)
      + (leg ? `<div class="map-legend ${o.legendCol ? '' : 'row'}">${leg}</div>` : '')
      + (o.note === false || (leg && W < 760) ? '' : `<div class="map-note">${o.note || 'Schematic site plan · north up · approx. 300 × 180 m'}</div>`);
    el.querySelectorAll('[data-z]').forEach(b => b.onclick = ev => {
      ev.stopPropagation();
      const z = b.dataset.z;
      if (z === 'reset') { el._z.k = 1; el._z.focus = null; } else el._z.k = VQ.clamp(el._z.k * (z === 'in' ? 1.5 : 1 / 1.5), 0.8, 5);
      draw(el, o, H0, uid);
    });
    /* second pass once the legend height is known */
    const lg = el.querySelector('.map-legend'), lh = lg ? lg.offsetHeight : 0;
    if (Math.abs(lh - legPx) > 3 && !el._legPass) { el._legH = lh; el._legPass = 1; draw(el, o, H0, uid); el._legPass = 0; }
  }

  return { render, Z, TONE, POINTS, ROUTES, center, point, tone, LEGENDS };
})();

/* =========================================================
   VQ.Bim · BIM-style tower, floor plan and level-stack views
   Shared conventions:
   - layer: 'structure' | 'mep' | 'facade' | 'finishes' (values 0..100 % complete),
            'status' (values are words: Complete, In progress, Behind, Blocked/Hold, Not started),
            'risk' (values 0..1 or 0..100)
   - values: { levelNumber: value }, basements as negative numbers (-1 = B1, -2 = B2)
   - click: function returning an attribute string, e.g. lvl => `data-do="sel|level=${lvl}"`
   ========================================================= */
VQ.Bim = (() => {
  const esc = VQ.esc, TONE = VQ.Site.TONE, tone = VQ.Site.tone;
  let seq = 0;

  /* ---------- colour scales ---------- */
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const LAYERS = {
    structure: { label: 'Structure', hue: '#1d5fc4' },
    mep: { label: 'MEP', hue: '#0f8f86' },
    facade: { label: 'Facade', hue: '#2689c9' },
    finishes: { label: 'Finishes', hue: '#6a4fd0' },
    status: { label: 'Status' },
    risk: { label: 'Risk' },
  };
  const GHOST = '#f2f5f9', CONCRETE = '#dfe4eb', INK = '#0b2559', MUTED = '#66738c';
  const STATUS = {
    complete: { label: 'Complete', short: 'Done', fill: '#a8d5b5', ink: '#006300', dot: TONE.good },
    progress: { label: 'In progress', short: 'Active', fill: '#94bbef', ink: '#0f56c0', dot: TONE.info },
    behind: { label: 'Behind plan', short: 'Behind', fill: '#f6cd78', ink: '#8a5a00', dot: TONE.warn },
    blocked: { label: 'Blocked / hold', short: 'Hold', fill: '#ee9a96', ink: '#a81f1b', dot: TONE.crit },
    planned: { label: 'Not started', short: 'Planned', fill: GHOST, ink: '#8290a8', dot: '#c5cfdf' },
  };
  const statusKey = v => {
    const t = String(v ?? '').toLowerCase();
    if (/^(complete|completed|done|built|verified|topped)/.test(t)) return 'complete';
    if (/hold|block|stop/.test(t)) return 'blocked';
    if (/behind|late|delay|slip|risk/.test(t)) return 'behind';
    if (/progress|active|ongoing|current|pour/.test(t)) return 'progress';
    return 'planned';
  };
  /* fill for a value on a layer; null = nothing done yet (drawn as ghost) */
  function color(layer, v) {
    if (v == null || v === '') return null;
    if (layer === 'status') { const k = statusKey(v); return k === 'planned' ? null : STATUS[k].fill; }
    let n = +v;
    if (isNaN(n)) return null;
    if (layer === 'risk') {
      n = n > 1 ? n / 100 : n;
      if (n <= 0) return '#e9eef5';
      return n < 0.5 ? mix('#fdf0cf', '#f5a300', n / 0.5) : mix('#f5a300', '#d8342f', (n - 0.5) / 0.5);
    }
    if (n <= 0) return null;
    return mix('#ffffff', (LAYERS[layer] || LAYERS.structure).hue, 0.14 + 0.58 * Math.min(n, 100) / 100);
  }
  const valText = (layer, v) => {
    if (v == null || v === '') return '';
    if (layer === 'status') return STATUS[statusKey(v)].label;
    if (layer === 'risk') return String(Math.round(+v > 1 ? +v : +v * 100));
    return Math.round(+v) + '%';
  };
  const valInk = (layer, v) => {
    if (layer === 'status') return STATUS[statusKey(v)].ink;
    if (layer === 'risk') return (+v > 1 ? +v / 100 : +v) >= 0.5 ? '#a81f1b' : '#8a5a00';
    return +v >= 100 ? MUTED : (LAYERS[layer] || LAYERS.structure).hue;
  };
  const lvLabel = n => n < 0 ? 'B' + (-n) : 'L' + n;

  /* ---------- legend (HTML, shared by the three views) ---------- */
  function legend(layer, o) {
    o = o || {};
    let h = o.title ? `<h5>${esc(o.title)}</h5>` : '';
    if (o.sub) h += `<div class="sub">${esc(o.sub)}</div>`;
    if (layer === 'status') {
      h += `<div class="grp"><b>Status</b>${Object.values(STATUS).map(st => `<span class="it"><i class="sw" style="background:${st.fill}"></i>${st.label}</span>`).join('')}</div>`;
    } else if (layer === 'risk') {
      h += `<div class="grp ramp-w"><b>Risk score</b><div class="ramp" style="background:linear-gradient(90deg,${color('risk', 0.05)},${color('risk', 0.5)},${color('risk', 1)})"></div>`
        + `<div class="ramp-l"><span>Low</span><span>High</span></div></div>`;
    } else if (layer) {
      const L0 = LAYERS[layer] || LAYERS.structure;
      h += `<div class="grp ramp-w"><b>${esc(L0.label)} · % complete</b><div class="ramp" style="background:linear-gradient(90deg,${color(layer, 1)},${color(layer, 100)})"></div>`
        + `<div class="ramp-l"><span>1%</span><span>50%</span><span>100%</span></div></div>`
        + `<span class="it"><i class="sw" style="background:${GHOST};border-style:dashed"></i>Not started</span>`;
    }
    if (o.items && o.items.length) h += `<div class="grp">${o.items.map(i => `<span class="it">${i[0]}${esc(i[1])}</span>`).join('')}</div>`;
    return h;
  }
  const swatch = (bg, extra) => `<i class="sw" style="background:${bg};${extra || ''}"></i>`;
  const lineSw = (c, style) => `<i class="ln" style="border-top-color:${c};border-top-style:${style || 'solid'}"></i>`;
  const dotSw = c => `<i class="dt" style="background:${c}"></i>`;

  /* figure + legend layout: legend in a side column when the card is wide enough, else a strip below */
  function frame(el, H, legendHtml, o, drawSvg, preferBelow) {
    const W = Math.max(240, el.clientWidth);
    const side = !!legendHtml && !(o.legendBelow ?? (preferBelow && preferBelow(W))) && W >= 560;
    const figW = side ? W - 190 : W;
    el.classList.toggle('below', !side);
    el.innerHTML = `<div class="bim-fig" style="height:${H}px">${drawSvg(figW, H)}</div>` + (legendHtml && o.legend !== false ? `<div class="bim-leg">${legendHtml}</div>` : '');
  }

  const P2 = p => p[0].toFixed(1) + ',' + p[1].toFixed(1);
  const poly = (pts, attrs) => `<polygon points="${pts.map(P2).join(' ')}" ${attrs || ''}/>`;
  const line = (a, b, attrs) => `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" ${attrs || ''}/>`;
  const text = (x, y, t, size, o) => {
    o = o || {};
    return `<text x="${x.toFixed ? x.toFixed(1) : x}" y="${y.toFixed ? y.toFixed(1) : y}" text-anchor="${o.anchor || 'start'}" ${o.cls ? `class="${o.cls}"` : ''}`
      + ` ${o.rotate != null ? `transform="rotate(${o.rotate} ${x} ${y})"` : ''}`
      + ` style="font-size:${size}px;font-weight:${o.weight || 600};fill:${o.fill || INK};`
      + (o.halo ? `paint-order:stroke;stroke:#fff;stroke-width:${o.halo}px;stroke-linejoin:round;` : '')
      + (o.ls ? `letter-spacing:${o.ls}px;` : '') + `">${esc(t)}</text>`;
  };
  const attrOf = (p) => `${p.go ? `data-go="${p.go}"` : ''} ${p.do ? `data-do="${p.do}"` : ''} ${p.tip ? `data-tip="${esc(p.tip)}"` : ''}`;

  /* tower defaults (geometry only; progress comes from options or VQ.cx) */
  const TOWERS = {
    A: { name: 'Tower A', levels: 22, cranes: [{ id: 'TC-01', side: 'S', luffing: true }] },
    B: { name: 'Tower B', levels: 19, cranes: [{ id: 'TC-02', side: 'S' }] },
    C: { name: 'Tower C', levels: 17, cranes: [{ id: 'TC-03', side: 'S' }] },
    P: { name: 'Podium', levels: 1 },
  };
  /* level values from VQ.cx.levels(bid) when a screen passes none */
  function dataValues(bid, layer) {
    const out = {};
    try {
      const rows = VQ.cx && typeof VQ.cx.levels === 'function' ? VQ.cx.levels(bid) : [];
      (rows || []).forEach(r => {
        const v = layer === 'status' ? r.status : r[layer] ?? r[layer + 'Pct'] ?? r[layer + '%'];
        if (v != null) out[r.n] = v;
      });
    } catch (e) { /* data not loaded yet */ }
    return out;
  }
  /* grid helpers shared by tower and floor: 'B2' -> [1, 1]; 'B2–C3' -> [1, 1, 2, 2] (grid units) */
  const COLS = 'ABCDEF';
  const gridPt = s => { const m = /^([A-F])\s*([1-7])$/i.exec(String(s).trim()); return m ? [COLS.indexOf(m[1].toUpperCase()), +m[2] - 1] : null; };
  const gridRect = s => {
    const parts = String(s).split(/\s*[–—-]\s*/);
    const a = gridPt(parts[0]), b = gridPt(parts[1] || parts[0]);
    if (!a || !b) return null;
    return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])];
  };
  /* floor zones in grid units [x0, y0, x1, y1]; the core zone includes the lift lobby C–D x 3–4 */
  const FZ = {
    N: { name: 'North zone', r: [0, 0, 5, 2] },
    W: { name: 'West zone', r: [0, 2, 2, 4] },
    Core: { name: 'Core', r: [2, 2, 3, 4] },
    E: { name: 'East zone', r: [3, 2, 5, 4] },
    S: { name: 'South zone', r: [0, 4, 5, 6] },
  };

  /* =========================================================
     tower(o) · axonometric level stack, seen from the south-west
     ========================================================= */
  function tower(o) {
    o = o || {};
    /* with pin tags the model needs the width, so the legend moves below unless the card is wide */
    const H0 = o.h || 460, id = VQ.mount(el => frame(el, H0, towerLegend(o), o, (W, H) => towerSvg(o, W, H, id), W => (o.pins || []).length > 0 && W < 900));
    return `<div class="bim cx-bim-tower" data-m="${id}" style="min-height:${H0}px"></div>`;
  }
  function towerLegend(o) {
    const bid = o.bid || 'B', T0 = TOWERS[bid] || TOWERS.B, layer = o.layer || 'structure', levels = o.levels || T0.levels;
    const items = [];
    if (o.current != null) items.push([swatch('#ead7ae', 'background-image:repeating-linear-gradient(45deg,#a0623a55 0 1px,transparent 1px 4px)'), `L${o.current} under construction`]);
    if (o.current != null) items.push([swatch('#fff', 'border:1px dashed #9fb0c8'), 'Not yet built']);
    if (o.highlight != null) items.push([swatch('#fff', `border:2px solid ${INK}`), `Selected · ${lvLabel(o.highlight)}`]);
    if (o.edgeGap) items.push([lineSw(TONE.good), 'Edge protection'], [lineSw(TONE.crit, 'dashed'), 'Guardrail gap']);
    if (o.bay) items.push([swatch('#fde7e6', `border:1.5px solid ${TONE.crit}`), `Bay ${o.bay}`]);
    const sub = o.sub || `L0–L${levels - 1}${o.asOf ? ' · as of ' + o.asOf : ''}`;
    return legend(layer, { title: o.title || `${T0.name} · ${(LAYERS[layer] || LAYERS.structure).label}`, sub, items });
  }

  function towerSvg(o, FW, H, mid) {
    const bid = o.bid || 'B', T0 = TOWERS[bid] || TOWERS.B, layer = o.layer || 'structure';
    const levels = o.levels || T0.levels;
    const vals = o.values || dataValues(bid, layer);
    const c = o.current != null && o.current < levels ? o.current : null; /* level whose slab is being formed */
    const built = c ?? levels;
    const uid = 'bt' + mid;

    /* geometry in drawing units: footprint A–F (east) x 1–7 (north), storey height exaggerated a little
       so every level stays legible (a BIM viewer look, not a survey) */
    const WU = 36, DV = 40, SH = 4.6, BAYU = WU / 5, BAYV = DV / 6;
    const pins = o.pins || [];
    const tagText = p => Math.max((p.label || '').length * 6.1, (p.sub || '').length * 5.4) + 18;
    const labW = 72, tagW = pins.length ? Math.min(220, Math.max(...pins.map(tagText)) + 26) : 34, padT = 14, padB = 40;
    const craneTop = built + 3.2;
    const topZ = Math.max(levels, craneTop + 1.8);
    const k = Math.min((FW - labW - tagW - 10) / ((WU + DV + 14) * 0.866), (H - padT - padB) / ((WU + DV) * 0.5 + topZ * SH + 4));
    const cx = k * 0.866, sy = k * 0.5, zh = k * SH;
    const left = Math.max(4, (FW - (labW + (WU + DV + 14) * cx + tagW)) / 2);
    const ox = left + labW + DV * cx + 4, oy = H - padB;
    const P = (u, v, z) => [ox + (u - v) * cx, oy - (u + v) * sy - z * zh];
    const click = n => o.click ? o.click(n) : '';
    const valOf = n => vals[n] ?? vals[lvLabel(n)];
    let g = '';

    /* ground and podium plinth */
    g += poly([P(-8, -12, 0), P(WU + 12, -12, 0), P(WU + 12, DV + 8, 0), P(-8, DV + 8, 0)], `fill="#eef1f5" stroke="#dde3ec"`);
    g += poly([P(-3, -4, 0), P(WU + 4, -4, 0), P(WU + 4, DV + 3, 0), P(-3, DV + 3, 0)], `fill="#e3e8ef" stroke="#cdd5e0"`);

    /* built storeys, bottom up (painter's order) */
    for (let n = 0; n < built; n++) {
      const v = valOf(n), base = color(layer, v) || CONCRETE;
      const south = [P(0, 0, n), P(WU, 0, n), P(WU, 0, n + 1), P(0, 0, n + 1)];
      const west = [P(0, 0, n), P(0, DV, n), P(0, DV, n + 1), P(0, 0, n + 1)];
      const colInk = mix(base, '#0b2559', 0.28);
      let cols = '';
      for (let i = 1; i <= 5; i++) cols += line(P(i * BAYU, 0, n + 0.16), P(i * BAYU, 0, n + 1), `stroke="${colInk}" stroke-width="1"`);
      for (let j = 1; j <= 6; j++) cols += line(P(0, j * BAYV, n + 0.16), P(0, j * BAYV, n + 1), `stroke="${mix(base, '#0b2559', 0.34)}" stroke-width="1"`);
      const slab = `<polyline points="${[P(0, DV, n + 0.08), P(0, 0, n + 0.08), P(WU, 0, n + 0.08)].map(P2).join(' ')}" fill="none" stroke="#7f8ca2" stroke-width="${Math.max(1.2, zh * 0.16).toFixed(1)}"/>`;
      const tip = `<b>${T0.name} · ${lvLabel(n)}</b><br>${(LAYERS[layer] || LAYERS.structure).label}: ${valText(layer, v) || 'no data'}`;
      g += `<g class="bim-lv" ${click(n)} data-tip="${esc(tip)}">`
        + poly(west, `class="face" fill="${mix(base, '#0b2559', 0.1)}" stroke="${mix(base, '#0b2559', 0.2)}" stroke-width=".6"`)
        + poly(south, `class="face" fill="${base}" stroke="${mix(base, '#0b2559', 0.2)}" stroke-width=".6"`)
        + cols + slab + `</g>`;
    }

    /* top: the deck under construction, or the roof when the frame is topped out */
    if (c != null) {
      const deck = [P(0, 0, c), P(WU, 0, c), P(WU, DV, c), P(0, DV, c)];
      const vC = valOf(c);
      const tip = `<b>${T0.name} · ${lvLabel(c)} · slab in progress</b><br>${(LAYERS[layer] || LAYERS.structure).label}: ${valText(layer, vC) || 'no data'}`;
      let d = `<g class="bim-lv" ${click(c)} data-tip="${esc(tip)}">`;
      /* formwork edge strip on the two visible faces */
      d += poly([P(0, 0, c - 0.14), P(WU, 0, c - 0.14), P(WU, 0, c), P(0, 0, c)], `class="face" fill="#d9c08e" stroke="#b08f55" stroke-width=".6"`);
      d += poly([P(0, 0, c - 0.14), P(0, DV, c - 0.14), P(0, DV, c), P(0, 0, c)], `class="face" fill="#c9ae7b" stroke="#b08f55" stroke-width=".6"`);
      d += poly(deck, `class="face" fill="#ecdcb6" stroke="#b08f55" stroke-width="1"`);
      /* rebar mat: bars both ways */
      for (let u = 1.5; u < WU; u += 1.5) d += line(P(u, 0.6, c), P(u, DV - 0.6, c), `stroke="#9a5b36" stroke-opacity=".38" stroke-width=".6"`);
      for (let v = 1.5; v < DV; v += 1.5) d += line(P(0.6, v, c), P(WU - 0.6, v, c), `stroke="#9a5b36" stroke-opacity=".38" stroke-width=".6"`);
      /* bay on hold, hatched */
      if (o.bay) {
        const r = gridRect(o.bay);
        if (r) {
          const u0 = r[0] * BAYU, u1 = r[2] * BAYU, v1 = DV - r[1] * BAYV, v0 = DV - r[3] * BAYV;
          d += poly([P(u0, v0, c), P(u1, v0, c), P(u1, v1, c), P(u0, v1, c)], `fill="${TONE.crit}" fill-opacity=".22" stroke="${TONE.crit}" stroke-width="1.4"`);
        }
      }
      /* starter bars at the columns */
      for (let i = 0; i <= 5; i++) for (let j = 0; j <= 6; j++) {
        if ((i === 2 || i === 3) && (j === 3 || j === 4)) continue;
        const p = P(i * BAYU, DV - j * BAYV, c);
        d += line(p, [p[0], p[1] - zh * 0.38], `stroke="#7a3f1f" stroke-width="1.3"`);
      }
      d += `</g>`;
      g += d;
      g += coreBox(P, 2 * BAYU, 3 * BAYU, DV - 4 * BAYV, DV - 3 * BAYV, c, c + 1.6, zh);
      if (o.edgeGap) g += edgeRail(P, o.edgeGap, c, WU, DV, BAYU, BAYV);
    } else {
      const z = levels;
      g += poly([P(0, 0, z), P(WU, 0, z), P(WU, DV, z), P(0, DV, z)], `fill="#e7ebf1" stroke="#9aa6b8" stroke-width="1"`);
      g += poly([P(1, 1, z), P(WU - 1, 1, z), P(WU - 1, DV - 1, z), P(1, DV - 1, z)], `fill="none" stroke="#c3ccd8" stroke-width="1"`); /* parapet */
      g += coreBox(P, 2 * BAYU, 3 * BAYU, DV - 4 * BAYV, DV - 3 * BAYV, z, z + 0.9, zh);
      g += coreBox(P, 0.6 * BAYU, 1.5 * BAYU, DV - 2 * BAYV, DV - 1.2 * BAYV, z, z + 0.45, zh); /* rooftop plant */
    }

    /* not yet built: ghost wireframe, still clickable */
    if (c != null) {
      for (let n = c; n < levels; n++) {
        const south = [P(0, 0, n), P(WU, 0, n), P(WU, 0, n + 1), P(0, 0, n + 1)];
        const west = [P(0, 0, n), P(0, DV, n), P(0, DV, n + 1), P(0, 0, n + 1)];
        const tip = `<b>${T0.name} · ${lvLabel(n)}</b><br>${n === c ? 'Slab in progress' : 'Not yet built'}`;
        g += `<g class="bim-lv" ${click(n)} data-tip="${esc(tip)}">${poly(west, 'class="ghost" fill="#fff" fill-opacity=".001"')}${poly(south, 'class="ghost" fill="#fff" fill-opacity=".001"')}`
          + `${poly([P(0, 0, n + 1), P(WU, 0, n + 1), P(WU, DV, n + 1), P(0, DV, n + 1)], 'fill="none" stroke="#b8c3d4" stroke-width=".8" stroke-dasharray="3 3"')}</g>`;
      }
      [[0, 0], [WU, 0], [0, DV], [WU, DV]].forEach(([u, v]) => { g += line(P(u, v, c), P(u, v, levels), `stroke="#b8c3d4" stroke-width=".8" stroke-dasharray="3 3"`); });
    }

    /* highlight outline for the selected level */
    if (o.highlight != null && o.highlight >= 0 && o.highlight < levels) {
      const n = o.highlight, top = n === c ? n : n + 1, bot = n === c ? n - 0.14 : n;
      g += `<polyline points="${[P(0, DV, bot), P(0, 0, bot), P(WU, 0, bot), P(WU, 0, top), P(WU, DV, top), P(0, DV, top), P(0, DV, bot)].map(P2).join(' ')}"`
        + ` fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" style="pointer-events:none"/>`;
      g += line(P(0, 0, top), P(WU, 0, top), `stroke="${INK}" stroke-width="2.2" style="pointer-events:none"`)
        + line(P(0, 0, top), P(0, DV, top), `stroke="${INK}" stroke-width="2.2" style="pointer-events:none"`);
    }

    /* cranes */
    const cranes = [].concat(o.cranes || o.crane || T0.cranes || []).map(cr => ({ ...(T0.cranes || []).find(d => d.id === cr.id), ...cr }));
    const occupied = [];
    cranes.forEach(cr => { g += craneSvg(P, cr, { WU, DV, zt: craneTop, deck: c ?? levels, zh, occupied, FW }); });

    /* level labels down the left side, ticked against the north-west corner */
    const colR = P(0, DV, 0)[0] - 12, gapMin = 10.5;
    /* which levels get a label: important ones first (selected, current, pinned, top, ground), then every level
       that still has room (labels closer than gapMin px are skipped) */
    const prio = n => n === o.highlight ? 0 : n === c ? 1 : pins.some(p => p.level === n) ? 2 : n === levels - 1 || n === 0 ? 3 : 4 + (n % 2);
    const yOf = n => P(0, DV, n + 0.5)[1] + 3.5, keepY = [];
    const shown = [...Array(levels).keys()].sort((a, b) => prio(a) - prio(b) || a - b).filter(n => {
      if (keepY.some(y => Math.abs(y - yOf(n)) < gapMin)) return false;
      keepY.push(yOf(n)); return true;
    }).sort((a, b) => a - b);
    let labs = '';
    shown.forEach(n => {
      const y = yOf(n), v = valOf(n), hl = n === o.highlight;
      /* the value is printed where it changes (top of each run), on the current level and on the selected one */
      const above = valOf(n + 1), runTop = n === levels - 1 || valText(layer, above) !== valText(layer, v) || n + 1 === c;
      const showVal = hl || n === c || runTop || layer === 'risk';
      const forming = n === c && v == null && (layer === 'structure' || layer === 'status');
      const vt = forming ? 'forming' : showVal ? valText(layer, v) : '', vInk = forming ? '#9a5b36' : v == null ? MUTED : valInk(layer, v);
      labs += `<g class="bim-lv" ${click(n)}>`;
      if (hl) labs += `<rect x="${(colR - 66).toFixed(1)}" y="${(y - 11).toFixed(1)}" width="70" height="15" rx="7.5" fill="${INK}"/>`;
      labs += text(colR - 60, y, lvLabel(n), 10, { weight: 700, fill: hl ? '#fff' : n === c ? '#7a3f1f' : INK, cls: 'lvl-t' });
      labs += text(colR, y, layer === 'status' && vt ? STATUS[statusKey(v)].short : vt, 9.5, { anchor: 'end', weight: 600, fill: hl ? '#cfe0ff' : vInk });
      labs += `</g>` + line([colR + 3, y - 3.5], [colR + 9, y - 3.5], `stroke="#c5cfdf" stroke-width="1"`);
    });
    g += labs;

    /* face names along the base, north arrow */
    const sMid = P(WU / 2, 0, 0), wMid = P(0, DV / 2, 0);
    g += text(sMid[0] + 8, sMid[1] + 20, 'SOUTH FACE', 9, { anchor: 'middle', fill: '#8a97ab', weight: 700, rotate: -30, ls: 0.8 });
    g += text(wMid[0] - 8, wMid[1] + 20, 'WEST FACE', 9, { anchor: 'middle', fill: '#8a97ab', weight: 700, rotate: 30, ls: 0.8 });
    const na = [left + 34, H - 10], nd = [-0.866 * 18, -0.5 * 18];
    g += `<g>${line(na, [na[0] - nd[0] * 0.1, na[1] - nd[1] * 0.1])}<path d="M${na[0]},${na[1]} l${nd[0].toFixed(1)},${nd[1].toFixed(1)}" stroke="${INK}" stroke-width="1.6" marker-end="url(#${uid}-ah)"/>`
      + text(na[0] + nd[0] - 4, na[1] + nd[1] - 4, 'N', 10, { anchor: 'middle', weight: 800 }) + `</g>`;

    /* pins with tags in the right gutter */
    const tagX = Math.min(P(WU + 4, 0, 0)[0] + 22, FW - tagW + 22);
    g += towerPins(P, pins, { c, WU, DV, BAYU, BAYV, zh, occupied, tagX, FW });

    const defs = `<defs><marker id="${uid}-ah" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0L10,5L0,10z" fill="${INK}"/></marker></defs>`;
    return `<svg width="${FW}" height="${H}" viewBox="0 0 ${FW} ${H}">${defs}${g}</svg>`;
  }

  /* a concrete box (core, plant) between plan bounds u0..u1, v0..v1 and heights z0..z1 */
  function coreBox(P, u0, u1, v0, v1, z0, z1) {
    return poly([P(u0, v0, z0), P(u0, v1, z0), P(u0, v1, z1), P(u0, v0, z1)], 'fill="#b9c2cf" stroke="#8793a7" stroke-width=".8"')
      + poly([P(u0, v0, z0), P(u1, v0, z0), P(u1, v0, z1), P(u0, v0, z1)], 'fill="#ccd3dd" stroke="#8793a7" stroke-width=".8"')
      + poly([P(u0, v0, z1), P(u1, v0, z1), P(u1, v1, z1), P(u0, v1, z1)], 'fill="#dde2ea" stroke="#8793a7" stroke-width=".8"');
  }

  /* guardrail around the deck at handrail height, with the gap drawn red */
  function edgeRail(P, gap, c, WU, DV, BAYU, BAYV) {
    const z = c + 0.28, col = TONE.good;
    const corners = [[0, 0], [WU, 0], [WU, DV], [0, DV], [0, 0]];
    let g = `<polyline points="${corners.map(([u, v]) => P2(P(u, v, z))).join(' ')}" fill="none" stroke="${col}" stroke-width="1.4" opacity=".9"/>`;
    for (let u = 0; u <= WU; u += BAYU / 2) g += line(P(u, 0, c), P(u, 0, z), `stroke="${col}" stroke-width=".8"`);
    for (let v = 0; v <= DV; v += BAYV / 2) g += line(P(0, v, c), P(0, v, z), `stroke="${col}" stroke-width=".8"`);
    /* gap segment */
    const side = gap.side || 'N';
    let a, b;
    if (side === 'N' || side === 'S') {
      const v = side === 'N' ? DV : 0;
      a = [COLS.indexOf(gap.from || 'B') * BAYU, v]; b = [COLS.indexOf(gap.to || 'C') * BAYU, v];
    } else {
      const u = side === 'W' ? 0 : WU;
      a = [u, DV - ((+gap.from || 1) - 1) * BAYV]; b = [u, DV - ((+gap.to || 2) - 1) * BAYV];
    }
    g += line(P(a[0], a[1], z), P(b[0], b[1], z), `stroke="#fff" stroke-width="3"`);
    g += line(P(a[0], a[1], z), P(b[0], b[1], z), `stroke="${TONE.crit}" stroke-width="2.2" stroke-dasharray="4 3"`);
    return g;
  }

  /* tower crane silhouette: lattice mast, jib (hammerhead or luffing), counter-jib, cab, hook */
  function craneSvg(P, cr, k) {
    const { WU, DV, zt, deck, zh, occupied, FW } = k;
    const down = cr.tone === 'crit' || cr.tone === 'down';
    const body = down ? '#a9b2c1' : '#d99a00', dark = down ? '#7d889b' : '#9c6f00';
    const side = cr.side || 'S';
    const bu = side === 'W' ? -7 : WU * 0.6, bv = side === 'W' ? DV * 0.62 : -7;
    const dir = side === 'W' ? [1, 0] : [0, 1]; /* jib points over the building */
    const at = (d, z) => P(bu + dir[0] * d, bv + dir[1] * d, z);
    const base = P(bu, bv, 0), top = P(bu, bv, zt), mw = Math.max(4, zh * 0.42);
    let g = '';
    /* mast */
    g += `<rect x="${(base[0] - mw / 2).toFixed(1)}" y="${top[1].toFixed(1)}" width="${mw.toFixed(1)}" height="${(base[1] - top[1]).toFixed(1)}" fill="none" stroke="${body}" stroke-width="1.1"/>`;
    let zz = '';
    for (let y = base[1], i = 0; y > top[1]; y -= mw * 1.1, i++) zz += `${(base[0] + (i % 2 ? mw / 2 : -mw / 2)).toFixed(1)},${y.toFixed(1)} `;
    g += `<polyline points="${zz}" fill="none" stroke="${body}" stroke-width=".8"/>`;
    g += `<rect x="${(base[0] - mw).toFixed(1)}" y="${(base[1] - 2).toFixed(1)}" width="${(mw * 2).toFixed(1)}" height="4" fill="${dark}"/>`;
    /* jib */
    const reach = side === 'W' ? WU + 10 : DV + 4, cj = 13;
    const j0 = top, j1 = cr.luffing ? at(reach * 0.78, zt + 5.5) : at(reach, zt), apex = P(bu, bv, zt + 1.7), c1 = at(-cj, zt);
    const j0b = [j0[0], j0[1] - zh * 0.32];
    g += line(j0, j1, `stroke="${body}" stroke-width="1.6"`) + line(j0b, j1, `stroke="${body}" stroke-width="1"`);
    for (let t = 0.08; t < 0.95; t += 0.09) {
      const a = [j0[0] + (j1[0] - j0[0]) * t, j0[1] + (j1[1] - j0[1]) * t], b = [j0b[0] + (j1[0] - j0b[0]) * (t + 0.045), j0b[1] + (j1[1] - j0b[1]) * (t + 0.045)];
      g += line(a, b, `stroke="${body}" stroke-width=".7"`);
    }
    g += line(j0, c1, `stroke="${body}" stroke-width="1.6"`);
    g += line(apex, top, `stroke="${body}" stroke-width="1.4"`) + line(apex, [j0[0] + (j1[0] - j0[0]) * 0.62, j0[1] + (j1[1] - j0[1]) * 0.62 - zh * 0.3], `stroke="${body}" stroke-width=".7"`);
    g += line(apex, c1, `stroke="${body}" stroke-width=".7"`);
    g += `<rect x="${(c1[0] - 5).toFixed(1)}" y="${(c1[1] - 1).toFixed(1)}" width="10" height="${Math.max(5, zh * 0.5).toFixed(1)}" rx="1" fill="${dark}"/>`; /* counterweight */
    g += `<rect x="${(top[0] + mw / 2).toFixed(1)}" y="${(top[1] + 1).toFixed(1)}" width="${Math.max(5, mw).toFixed(1)}"` /* cab */
      + ` height="${Math.max(4, zh * 0.38).toFixed(1)}" rx="1" fill="${body}" stroke="${dark}" stroke-width=".6"/>`;
    /* trolley and hook (a crane that is down carries no load) */
    if (!down) {
      const tp = [j0[0] + (j1[0] - j0[0]) * 0.55, j0[1] + (j1[1] - j0[1]) * 0.55], hk = at(reach * 0.55, deck + 1.2);
      g += `<rect x="${(tp[0] - 3).toFixed(1)}" y="${(tp[1] - 1).toFixed(1)}" width="6" height="3" fill="${dark}"/>` + line(tp, [tp[0], hk[1]], `stroke="#5d6d88" stroke-width=".7"`);
      g += `<path d="M${tp[0].toFixed(1)},${hk[1].toFixed(1)} q3,0 3,3 q0,3 -3,3" fill="none" stroke="#3d4b66" stroke-width="1.1"/>`;
    }
    /* label tag at the apex */
    const label = cr.label || cr.id, col = cr.tone ? tone(cr.tone) : '#3d4b66', w = label.length * 6 + 16;
    let tx = Math.min(apex[0] + 10, FW - w - 4), ty = apex[1] - 10;
    g += `<g ${attrOf(cr)} style="${cr.do || cr.go ? 'cursor:pointer' : ''}"><rect x="${tx.toFixed(1)}" y="${(ty - 9).toFixed(1)}" width="${w}" height="17" rx="8.5" fill="#fff" stroke="${col}" stroke-width="1.2"/>`
      + `<circle cx="${(tx + 8).toFixed(1)}" cy="${(ty - 0.5).toFixed(1)}" r="3" fill="${col}"/>` + text(tx + 14, ty + 3.2, label, 10, { weight: 700, fill: INK }) + `</g>`;
    occupied.push([tx, ty - 9, w, 17]);
    return g;
  }

  /* pins on the tower: on the deck for the level under construction, else on the south or west face */
  function towerPins(P, pins, k) {
    const { c, WU, DV, BAYU, BAYV, zh, occupied, tagX } = k;
    let g = '', tags = '';
    const used = occupied.slice();
    pins.forEach(p => {
      const n = p.level, z = p.zone || 'S';
      let pt;
      if (n === c) {
        const uv = { N: [WU * 0.5, DV * 0.86], S: [WU * 0.5, DV * 0.14], E: [WU * 0.86, DV * 0.5], W: [WU * 0.14, DV * 0.5], Core: [2.5 * BAYU, DV - 3.5 * BAYV] }[z] || [WU / 2, DV / 2];
        if (p.grid) { const gp = gridRect(p.grid); if (gp) { uv[0] = (gp[0] + gp[2]) / 2 * BAYU; uv[1] = DV - (gp[1] + gp[3]) / 2 * BAYV; } }
        pt = P(uv[0], uv[1], c);
      } else if (z === 'W' || z === 'N') pt = P(0, DV * (z === 'N' ? 0.85 : 0.5), n + 0.5);
      else pt = P(z === 'E' ? WU * 0.85 : WU * 0.5, 0, n + 0.5);
      const col = tone(p.tone), r = 8.5;
      /* tag position: right gutter, pushed down until it clears the crane label and earlier tags */
      const label = p.label || lvLabel(n), sub = p.sub || '', w = Math.max(label.length * 6.1, sub.length * 5.4) + 18, h = sub ? 30 : 18;
      let ty = pt[1] - h / 2;
      for (let i = 0; i < 8; i++) {
        const hit = used.find(b => tagX < b[0] + b[2] && tagX + w > b[0] && ty < b[1] + b[3] + 3 && ty + h + 3 > b[1]);
        if (!hit) break;
        ty = hit[1] + hit[3] + 4;
      }
      used.push([tagX, ty, w, h]);
      const ly = ty + h / 2;
      g += `<polyline points="${P2(pt)} ${(tagX - 10).toFixed(1)},${ly.toFixed(1)} ${tagX.toFixed(1)},${ly.toFixed(1)}" fill="none" stroke="${col}" stroke-width="1.1"/>`;
      tags += `<g class="bim-pin ${p.sel ? 'sel' : ''}" ${attrOf(p)}>`
        + `<circle cx="${pt[0].toFixed(1)}" cy="${pt[1].toFixed(1)}" r="${r + 2}" fill="#fff"/><circle cx="${pt[0].toFixed(1)}" cy="${pt[1].toFixed(1)}" r="${r}" fill="${col}"/>`
        + VQ.iconG(p.icon || 'alert', pt[0], pt[1], r * 1.2, '#fff', 2.4)
        + `<rect x="${tagX.toFixed(1)}" y="${ty.toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="4" fill="#fff" stroke="#d5dde9" style="filter:drop-shadow(0 1px 2px rgba(11,37,89,.12))"/>`
        + `<rect x="${tagX.toFixed(1)}" y="${ty.toFixed(1)}" width="3" height="${h}" rx="1.5" fill="${col}"/>`
        + text(tagX + 9, ty + 12.5, label, 10.5, { weight: 700 }) + (sub ? text(tagX + 9, ty + 25, sub, 9.5, { weight: 500, fill: MUTED }) : '')
        + `</g>`;
    });
    void zh;
    return g + tags;
  }

  /* =========================================================
     floor(o) · architectural plan of one level (grid A–F x 1–7, north up)
     ========================================================= */
  function floor(o) {
    o = o || {};
    const H0 = o.h || 440, id = VQ.mount(el => frame(el, H0, floorLegend(o), o, (W, H) => floorSvg(o, W, H, id)));
    return `<div class="bim cx-bim-floor" data-m="${id}" style="min-height:${H0}px"></div>`;
  }
  function floorLegend(o) {
    const items = [];
    if (o.edge !== false) items.push([lineSw(TONE.good), 'Edge protection']);
    if (o.edgeGap) items.push([lineSw(TONE.crit, 'dashed'), o.edgeGap.legend || 'Gap in edge protection']);
    (o.workfronts || []).forEach(w => items.push([swatch(mix('#ffffff', tone(w.tone || 'info'), 0.18), `border:1.5px dashed ${tone(w.tone || 'info')}`), w.legend || w.label || 'Workfront']));
    if (o.bay) items.push([swatch('#fff', `background-image:repeating-linear-gradient(45deg,${TONE.crit}88 0 1.5px,transparent 1.5px 4px);border:1.5px solid ${TONE.crit}`), o.bayLegend || `Bay ${o.bay}`]);
    if ((o.hazards || []).length) items.push([swatch('#fff', `background-image:repeating-linear-gradient(-45deg,${TONE.warn}aa 0 1.5px,transparent 1.5px 4px);border:1px solid ${TONE.warn}`), 'Hazard zone']);
    if (o.craneReach) items.push([lineSw('#d99a00', 'dashed'), (o.craneReach.label || 'TC-01 reach')]);
    if ((o.cameras || []).length) items.push([swatch(TONE.info + '33', `border:1px solid ${TONE.info}88`), 'Camera field of view']);
    if (o.zoneFill || o.zone) items.push([swatch(TONE.info + '22', `border:1px solid ${TONE.info}`), 'Selected zone']);
    const lvl = o.level != null ? ` · ${lvLabel(o.level)}` : '';
    const T0 = TOWERS[o.bid || 'B'] || TOWERS.B;
    return legend(o.layer || null, { title: o.title || `${T0.name}${lvl} · floor plan`, sub: o.sub || 'Grid A–F × 1–7 · bays 8.4 m', items });
  }

  function floorSvg(o, FW, H, mid) {
    const uid = 'bf' + mid, e = 0.22; /* slab edge sits 0.22 bay outside the outer grid lines */
    const gapSide = o.edgeGap && o.edgeGap.label !== '' ? (o.edgeGap.side || 'N') : null;
    const mL = 40, mT = gapSide === 'N' ? 72 : 38, mR = 18, mB = gapSide === 'S' ? 64 : 30;
    const b = Math.min((FW - mL - mR) / (5 + 2 * e), (H - mT - mB) / (6 + 2 * e));
    const left = Math.max(0, (FW - (mL + mR + (5 + 2 * e) * b)) / 2) + mL;
    const X = gx => left + (e + gx) * b, Y = gy => mT + (e + gy) * b;
    const rectG = (r, attrs) => `<rect x="${X(r[0]).toFixed(1)}" y="${Y(r[1]).toFixed(1)}" width="${((r[2] - r[0]) * b).toFixed(1)}" height="${((r[3] - r[1]) * b).toFixed(1)}" ${attrs || ''}/>`;
    /* pin/camera coordinates: 'B2' grid point, {x, y} in grid units, or '50%' of the slab */
    const pos = (x, y, grid) => {
      if (grid) { const r = gridRect(grid); if (r) return [X((r[0] + r[2]) / 2), Y((r[1] + r[3]) / 2)]; }
      const cvt = (v, n, F) => typeof v === 'string' && v.endsWith('%') ? F(-e) + (parseFloat(v) / 100) * (n + 2 * e) * b : F(+v);
      return [cvt(x, 5, X), cvt(y, 6, Y)];
    };
    const lab = [];  /* label boxes, used to keep pin tags apart */
    let g = `<defs>`
      + `<pattern id="${uid}-hc" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">`
      + `<rect width="6" height="6" fill="${TONE.crit}" fill-opacity=".08"/><line x1="0" y1="0" x2="0" y2="6" stroke="${TONE.crit}" stroke-width="2" stroke-opacity=".55"/></pattern>`
      + `<pattern id="${uid}-hw" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">`
      + `<rect width="7" height="7" fill="${TONE.warn}" fill-opacity=".08"/><line x1="0" y1="0" x2="0" y2="7" stroke="${TONE.warn}" stroke-width="2" stroke-opacity=".6"/></pattern>`
      + `<clipPath id="${uid}-slab"><rect x="${X(-e)}" y="${Y(-e)}" width="${(5 + 2 * e) * b}" height="${(6 + 2 * e) * b}"/></clipPath></defs>`;

    /* slab */
    g += `<rect x="${X(-e)}" y="${Y(-e)}" width="${((5 + 2 * e) * b).toFixed(1)}" height="${((6 + 2 * e) * b).toFixed(1)}" fill="#f4f6f9" stroke="#3d4b66" stroke-width="1.6"/>`;

    /* zones: shaded on demand, clickable when o.zoneClick is given */
    const zoneNames = [];
    const zoneKeys = o.zones === true || o.zoneClick ? Object.keys(FZ) : Array.isArray(o.zones) ? o.zones : [];
    const fills = o.zoneFill || {};
    Object.keys(FZ).forEach(k => {
      const z = FZ[k], sel = o.zone === k, f = fills[k];
      const show = zoneKeys.includes(k) || sel || f != null;
      if (!show) return;
      const fc = f != null ? (typeof f === 'number' ? color(o.layer || 'risk', f) || GHOST : tone(f)) : sel ? TONE.info : '#ffffff';
      const op = f != null ? (typeof f === 'number' ? 0.85 : 0.16) : sel ? 0.12 : 0;
      const attr = o.zoneClick ? o.zoneClick(k) : '';
      g += rectG(z.r, `class="bim-zone" fill="${fc}" fill-opacity="${op}" stroke="${sel ? TONE.info : '#9fb0c8'}" stroke-width="${sel ? 2 : 1}" stroke-dasharray="${sel ? '' : '5 4'}" ${attr} data-tip="${esc(z.name)}"`);
      if (o.zoneLabels !== false) {
        const zl = z.name.replace(' zone', '').toUpperCase(), zv = typeof f === 'number' && o.layer ? valText(o.layer, f) : '';
        zoneNames.push(text(X(z.r[0]) + 7, Y(z.r[1]) + 15, zl, 9.5, { weight: 700, fill: sel ? TONE.info : '#5d6d88', halo: 3, ls: 0.5 }));
        if (zv) zoneNames.push(text(X(z.r[0]) + 7, Y(z.r[1]) + 31, zv, 13, { weight: 800, fill: INK, halo: 3 }));
      }
    });

    /* hazards, bay on hold, workfronts */
    (o.hazards || []).forEach(hz => {
      const r = hz.zone && FZ[hz.zone] ? FZ[hz.zone].r : gridRect(hz.bays || hz.rect || '');
      if (!r) return;
      g += `<g ${attrOf(hz)}>${rectG(r, `fill="url(#${uid}-hw)" stroke="${tone(hz.tone || 'warn')}" stroke-width="1.4" stroke-dasharray="4 3"`)}</g>`;
      if (hz.label) lab.push(tag(FW, X(r[0]) + 4, Y(r[3]) - 22, hz.label, tone(hz.tone || 'warn'), lab));
    });
    if (o.bay) {
      const r = gridRect(o.bay);
      if (r) {
        g += `<g ${o.bayDo ? `data-do="${o.bayDo}"` : ''} ${o.bayGo ? `data-go="${o.bayGo}"` : ''}>${rectG(r, `fill="url(#${uid}-hc)" stroke="${TONE.crit}" stroke-width="2"`)}</g>`;
        lab.push(tag(FW, X(r[2]) + 6, Y(r[1]) + 4, o.bayLabel || `Bay ${o.bay}`, TONE.crit, lab, o.baySub));
      }
    }
    (o.workfronts || []).forEach(w => {
      const r = w.zone && FZ[w.zone] ? FZ[w.zone].r : gridRect(w.bays || '');
      if (!r) return;
      const col = tone(w.tone || 'info');
      g += `<g ${attrOf(w)}>${rectG(r, `fill="${col}" fill-opacity=".07" stroke="${col}" stroke-width="1.8" stroke-dasharray="7 4"`)}</g>`;
      if (w.label) lab.push(tag(FW, X(r[0]) + 6, Y(r[3]) - 24, w.label, col, lab, w.sub));
    });

    /* grid lines (chain lines) and bubbles */
    for (let i = 0; i <= 5; i++) {
      g += line([X(i), Y(-e) - 8], [X(i), Y(6 + e) + 6], `stroke="#9aa9c0" stroke-width=".8" stroke-dasharray="10 3 2 3"`);
      g += `<circle cx="${X(i)}" cy="${Y(-e) - 18}" r="9.5" fill="#fff" stroke="#5d6d88" stroke-width="1"/>` + text(X(i), Y(-e) - 14.3, COLS[i], 10.5, { anchor: 'middle', weight: 700 });
    }
    for (let j = 0; j <= 6; j++) {
      g += line([X(-e) - 8, Y(j)], [X(5 + e) + 6, Y(j)], `stroke="#9aa9c0" stroke-width=".8" stroke-dasharray="10 3 2 3"`);
      g += `<circle cx="${X(-e) - 18}" cy="${Y(j)}" r="9.5" fill="#fff" stroke="#5d6d88" stroke-width="1"/>` + text(X(-e) - 18, Y(j) + 3.7, String(j + 1), 10.5, { anchor: 'middle', weight: 700 });
    }

    /* core: walls, three lift shafts, stair */
    const cx0 = X(2), cy0 = Y(3), cw = b, chh = b, wt = Math.max(3, b * 0.05);
    g += `<rect x="${cx0}" y="${cy0}" width="${cw}" height="${chh}" fill="#d5dbe4" stroke="#3d4b66" stroke-width="${wt.toFixed(1)}"/>`;
    const lw = (cw - wt * 2) / 3;
    for (let i = 0; i < 3; i++) {
      const lx = cx0 + wt + i * lw, ly = cy0 + wt, lh = chh * 0.46;
      g += `<rect x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" width="${(lw - 2).toFixed(1)}" height="${lh.toFixed(1)}" fill="#fff" stroke="#5d6d88" stroke-width="1"/>`
        + line([lx, ly], [lx + lw - 2, ly + lh], 'stroke="#9aa9c0" stroke-width=".8"') + line([lx + lw - 2, ly], [lx, ly + lh], 'stroke="#9aa9c0" stroke-width=".8"');
    }
    const sx = cx0 + wt, sy0 = cy0 + chh * 0.56, sw = cw - wt * 2, sh = chh * 0.44 - wt;
    g += `<rect x="${sx.toFixed(1)}" y="${sy0.toFixed(1)}" width="${sw.toFixed(1)}" height="${sh.toFixed(1)}" fill="#fff" stroke="#5d6d88" stroke-width="1"/>`;
    for (let i = 1; i < 9; i++) g += line([sx + sw * i / 9, sy0], [sx + sw * i / 9, sy0 + sh], 'stroke="#aab7ca" stroke-width=".8"');
    g += line([sx + 3, sy0 + sh / 2], [sx + sw - 6, sy0 + sh / 2], `stroke="#5d6d88" stroke-width="1" marker-end="url(#${uid}-ar)"`);
    g += `<defs><marker id="${uid}-ar" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0L10,5L0,10z" fill="#5d6d88"/></marker></defs>`;

    /* columns */
    const cs = Math.max(5, b * 0.11);
    for (let i = 0; i <= 5; i++) for (let j = 0; j <= 6; j++) {
      if ((i === 2 || i === 3) && (j === 3 || j === 4)) continue;
      g += `<rect x="${(X(i) - cs / 2).toFixed(1)}" y="${(Y(j) - cs / 2).toFixed(1)}" width="${cs.toFixed(1)}" height="${cs.toFixed(1)}" fill="#3d4b66"/>`;
    }

    /* crane reach arc (clipped to the slab) */
    if (o.craneReach) {
      /* default: TC-01 stands north-west of Tower B; its radius covers the north half and the west bays */
      const cr = o.craneReach === true ? {} : o.craneReach, ccx = X(cr.x ?? -3), ccy = Y(cr.y ?? -3), rr = (cr.r ?? 9.5) * b;
      g += `<g clip-path="url(#${uid}-slab)" style="pointer-events:none"><circle cx="${ccx}" cy="${ccy}" r="${rr}" fill="#d99a00" fill-opacity=".035" stroke="#d99a00" stroke-width="1.6" stroke-dasharray="8 5"/></g>`;
      /* label at the middle of the part of the arc that lies on the slab */
      const inSlab = [];
      for (let a = -90; a <= 180; a += 3) {
        const px = ccx + Math.cos(a * Math.PI / 180) * rr, py = ccy + Math.sin(a * Math.PI / 180) * rr;
        if (px > X(-e) + 8 && px < X(5 + e) - 8 && py > Y(-e) + 8 && py < Y(6 + e) - 8) inSlab.push([px, py]);
      }
      if (inSlab.length) {
        const [px, py] = inSlab[Math.floor(inSlab.length / 2)], txt = cr.label || 'TC-01 reach';
        g += text(px + 6, py - 6, txt, 10, { weight: 700, fill: '#9c6f00', halo: 3 });
        lab.push([px + 4, py - 18, txt.length * 6.2, 16]);
      }
    }

    /* edge protection with the gap */
    if (o.edge !== false) {
      const ins = 0.07, x0 = X(-e + ins), y0 = Y(-e + ins), x1 = X(5 + e - ins), y1 = Y(6 + e - ins);
      g += `<rect x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${(x1 - x0).toFixed(1)}" height="${(y1 - y0).toFixed(1)}" fill="none" stroke="${TONE.good}" stroke-width="2"/>`;
      /* guardrail posts */
      const post = (px, py) => `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="1.8" fill="${TONE.good}"/>`;
      for (let i = 0; i <= 10; i++) { const px = x0 + (x1 - x0) * i / 10; g += post(px, y0) + post(px, y1); }
      for (let j = 0; j <= 12; j++) { const py = y0 + (y1 - y0) * j / 12; g += post(x0, py) + post(x1, py); }
      if (o.edgeGap) {
        const gp = o.edgeGap, side = gp.side || 'N';
        let a, c2;
        if (side === 'N' || side === 'S') {
          const yy = side === 'N' ? y0 : y1;
          a = [X(COLS.indexOf(gp.from || 'B')), yy]; c2 = [X(COLS.indexOf(gp.to || 'C')), yy];
        } else {
          const xx = side === 'W' ? x0 : x1;
          a = [xx, Y((+gp.from || 1) - 1)]; c2 = [xx, Y((+gp.to || 2) - 1)];
        }
        g += `<g ${attrOf(gp)}>` + line(a, c2, `stroke="#f4f6f9" stroke-width="5"`) + line(a, c2, `stroke="${TONE.crit}" stroke-width="3" stroke-dasharray="6 4"`);
        [a, c2].forEach(p => { g += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.5" fill="#fff" stroke="${TONE.crit}" stroke-width="2"/>`; });
        g += `</g>`;
        const mx = (a[0] + c2[0]) / 2, my = (a[1] + c2[1]) / 2, th = gp.sub ? 30 : 18;
        if (side === 'N' || side === 'S') {
          /* outside the slab, beyond the grid bubbles, with a leader to the gap */
          const ty = side === 'N' ? Y(-e) - 30 - th - 6 : Y(6 + e) + 34;
          g += line([mx, side === 'N' ? my - 4 : my + 4], [mx, side === 'N' ? ty + th : ty], `stroke="${TONE.crit}" stroke-width="1.2"`);
          lab.push(tag(FW, mx - 20, ty, gp.label || 'Guardrail gap', TONE.crit, lab, gp.sub, attrOf(gp)));
        } else {
          lab.push(tag(FW, side === 'W' ? mx + 9 : mx - 150, my - 9, gp.label || 'Guardrail gap', TONE.crit, lab, gp.sub, attrOf(gp)));
        }
      }
    }

    /* cameras: field of view, then the camera */
    (o.cameras || []).forEach(cm => {
      const p = pos(cm.x, cm.y, cm.grid), dir = (cm.dir ?? 180) - 90, fov = cm.fov || 70, rng = (cm.range || 2.4) * b, col = tone(cm.coneTone || 'info');
      const a0 = (dir - fov / 2) * Math.PI / 180, a1 = (dir + fov / 2) * Math.PI / 180;
      g += `<path d="M${p[0].toFixed(1)},${p[1].toFixed(1)} L${(p[0] + Math.cos(a0) * rng).toFixed(1)},${(p[1] + Math.sin(a0) * rng).toFixed(1)}`
        + ` A${rng.toFixed(1)},${rng.toFixed(1)} 0 0 1 ${(p[0] + Math.cos(a1) * rng).toFixed(1)},${(p[1] + Math.sin(a1) * rng).toFixed(1)} Z"`
        + ` fill="${col}" fill-opacity=".14" stroke="${col}" stroke-opacity=".6" stroke-width="1" style="pointer-events:none"/>`;
    });
    (o.cameras || []).forEach(cm => {
      const p = pos(cm.x, cm.y, cm.grid), col = tone(cm.tone || 'navy');
      g += `<g class="bim-pin" ${attrOf(cm)}><rect x="${(p[0] - 10).toFixed(1)}" y="${(p[1] - 9).toFixed(1)}" width="20" height="18" rx="5" fill="${col}" stroke="#fff" stroke-width="1.6"/>`
        + VQ.iconG('camera', p[0], p[1], 13, '#fff', 2.3) + `</g>`;
      if (cm.label) {
        const lw = cm.label.length * 6.2, right = p[0] + 14 + lw < FW - 4, tx = right ? p[0] + 14 : p[0] - 14, ty = p[1] - 4;
        g += text(tx, ty + 8, cm.label, 10, { weight: 700, fill: col, halo: 3, anchor: right ? 'start' : 'end' });
        lab.push([right ? tx - 2 : tx - lw, ty - 4, lw, 15]);
      }
    });

    /* observation pins with tags */
    let pinG = '';
    (o.pins || []).forEach(p => {
      const c0 = pos(p.x, p.y, p.grid), c = [c0[0] + (p.dx || 0), c0[1] + (p.dy || 0)], col = tone(p.tone), r = p.sel ? 12 : 10.5;
      pinG += `<g class="bim-pin ${p.sel ? 'sel' : ''}" ${attrOf(p)}>`
        + (p.sel || p.pulse ? `<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${r * 1.9}" fill="${col}" opacity=".18"/>` : '')
        + `<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${r + 2}" fill="#fff"/><circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${r}" fill="${col}"/>`
        + VQ.iconG(p.icon || 'alert', c[0], c[1], r * 1.2, '#fff', 2.4) + `</g>`;
      if (p.label) {
        const w = p.label.length * 6 + 14, right = c[0] + r + 8 + w < FW - 4;
        lab.push(tag(FW, right ? c[0] + r + 6 : c[0] - r - 6 - w, c[1] - 9, p.label, col, lab, p.sub, attrOf(p)));
      }
    });

    /* zone names, pins, then the tags collected above, so nothing covers them */
    g += zoneNames.join('') + pinG + lab.filter(t => t.svg).map(t => t.svg).join('');

    /* north arrow and scale bar */
    const nx = FW - 18, ny = 22;
    g += `<path d="M${nx},${ny - 12} l6,16 l-6,-4 l-6,4z" fill="${INK}"/>` + text(nx, ny - 15, 'N', 10, { anchor: 'middle', weight: 800 });
    const sbx = X(-e), sby = Y(6 + e) + 20, m10 = b * (10 / 8.4);
    g += `<rect x="${sbx}" y="${sby}" width="${(m10 / 2).toFixed(1)}" height="4" fill="${INK}"/>`
      + `<rect x="${(sbx + m10 / 2).toFixed(1)}" y="${sby}" width="${(m10 / 2).toFixed(1)}" height="4" fill="#fff" stroke="${INK}" stroke-width=".8"/>`
      + text(sbx + m10 + 6, sby + 5, '10 m', 9.5, { fill: MUTED });
    return `<svg width="${FW}" height="${H}" viewBox="0 0 ${FW} ${H}">${g}</svg>`;
  }

  /* label tag (white box, tone bar) placed at x, y and pushed down past earlier tags; returns its box + svg */
  function tag(FW, x, y, label, col, placed, sub, attrs) {
    const w = Math.max(label.length * 6.1, (sub || '').length * 5.4) + 16, h = sub ? 30 : 18;
    x = VQ.clamp(x, 4, FW - w - 4);
    for (let i = 0; i < 6; i++) {
      const hit = placed.find(b => x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] + 2 && y + h + 2 > b[1]);
      if (!hit) break;
      y = hit[1] + hit[3] + 3;
    }
    const box = [x, y, w, h];
    box.svg = `<g ${attrs || ''}><rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="4" fill="#fff" stroke="#d5dde9" style="filter:drop-shadow(0 1px 2px rgba(11,37,89,.12))"/>`
      + `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="3" height="${h}" rx="1.5" fill="${col}"/>`
      + text(x + 9, y + 12.5, label, 10.5, { weight: 700 }) + (sub ? text(x + 9, y + 25, sub, 9.5, { weight: 500, fill: MUTED }) : '') + `</g>`;
    return box;
  }

  /* =========================================================
     stack(o) · all buildings side by side, one cell per level
     ========================================================= */
  const STACK_DEF = [
    { id: 'A', name: 'Tower A', levels: [...Array(22).keys()] },
    { id: 'B', name: 'Tower B', levels: [...Array(19).keys()] },
    { id: 'C', name: 'Tower C', levels: [...Array(17).keys()] },
    { id: 'P', name: 'Podium', levels: [-2, -1, 0] },
  ];
  function stack(o) {
    o = o || {};
    const H0 = o.h || 380, layer = o.layer || 'structure';
    const items = [];
    if (o.current) items.push([swatch('#ead7ae', `border:2px solid ${INK};background-image:repeating-linear-gradient(45deg,#a0623a55 0 1px,transparent 1px 4px)`), 'Level under construction']);
    if (o.highlight) items.push([swatch('#fff', `border:2px solid ${TONE.crit}`), `Selected · ${o.highlight.bid ? 'Tower ' + o.highlight.bid + ' ' : ''}${lvLabel(o.highlight.level)}`]);
    const leg = legend(layer, { title: o.title || `All buildings · ${(LAYERS[layer] || LAYERS.structure).label}`, sub: o.sub || (o.asOf ? 'As of ' + o.asOf : ''), items });
    const id = VQ.mount(el => frame(el, H0, leg, o, (W, H) => stackSvg(o, W, H)));
    return `<div class="bim cx-bim-stack" data-m="${id}" style="min-height:${H0}px"></div>`;
  }
  function stackSvg(o, FW, H) {
    const layer = o.layer || 'structure', defs = o.buildings || STACK_DEF, vals = o.values || {};
    const top = Math.max(...defs.flatMap(d => d.levels)), bot = Math.min(...defs.flatMap(d => d.levels));
    const rows = top - bot + 1, headH = 34, footH = o.foot ? 22 : 8, axW = 34;
    const ch = Math.min(22, (H - headH - footH) / rows), gap = 10;
    const cw = Math.min(120, (FW - axW - gap * (defs.length - 1) - 6) / defs.length);
    const x0 = axW + Math.max(0, (FW - axW - (cw * defs.length + gap * (defs.length - 1))) / 2 - axW / 2);
    const rowY = lv => headH + (top - lv) * ch;
    const groundY = rowY(0) + ch;
    let g = '';
    /* row axis */
    const every = ch < 11 ? 2 : 1;
    for (let lv = bot; lv <= top; lv++) {
      if ((lv - bot) % every && lv !== 0) continue;
      g += text(x0 - 8, rowY(lv) + ch / 2 + 3.4, lvLabel(lv), 9.5, { anchor: 'end', weight: 600, fill: MUTED });
    }
    defs.forEach((d, i) => {
      const cx = x0 + i * (cw + gap), dv = vals[d.id] || (o.values ? {} : dataValues(d.id, layer)), cur = o.current && o.current[d.id];
      g += text(cx + cw / 2, 15, d.name, 11.5, { anchor: 'middle', weight: 700 });
      const lo = Math.min(...d.levels), hi = Math.max(...d.levels);
      g += text(cx + cw / 2, 28, `${lvLabel(lo)}–${lvLabel(hi)}`, 9.5, { anchor: 'middle', weight: 500, fill: MUTED });
      d.levels.forEach(lv => {
        const v = dv[lv] ?? dv[lvLabel(lv)], fill = color(layer, v), y = rowY(lv);
        const isCur = cur === lv, hl = o.highlight && o.highlight.bid === d.id && o.highlight.level === lv;
        const attr = o.click ? o.click(d.id, lv) : '';
        const tip = `<b>${d.name} · ${lvLabel(lv)}</b><br>${(LAYERS[layer] || LAYERS.structure).label}: ${valText(layer, v) || 'not started'}${isCur ? '<br>Slab in progress' : ''}`;
        g += `<g ${attr} data-tip="${esc(tip)}">`
          + `<rect class="bim-cell" x="${cx.toFixed(1)}" y="${(y + 1).toFixed(1)}" width="${cw.toFixed(1)}" height="${(ch - 2).toFixed(1)}" rx="2"`
          + ` fill="${isCur && !fill ? '#ead7ae' : fill || GHOST}" stroke="${fill ? 'none' : '#dfe5ee'}" stroke-width="1" ${fill ? '' : 'stroke-dasharray="3 2"'}/>`;
        if (isCur) {
          for (let k = 0; k < cw; k += 5) g += line([cx + k, y + ch - 1], [Math.min(cx + k + ch - 2, cx + cw), y + 1], 'stroke="#a0623a" stroke-opacity=".35" stroke-width="1"');
        }
        if (o.cellText !== false && ch >= 12 && cw >= 54 && v != null && layer !== 'status' && !(layer !== 'risk' && +v >= 100) && +v > 0) {
          g += text(cx + cw / 2, y + ch / 2 + 3.4, valText(layer, v), 9.5, { anchor: 'middle', weight: 700, fill: (layer === 'risk' ? (+v > 1 ? +v / 100 : +v) : +v / 100) > 0.62 ? '#fff' : INK });
        }
        g += `</g>`;
        const ring = (d, col, w) => `<rect x="${(cx - d).toFixed(1)}" y="${(y - d + 1).toFixed(1)}" width="${(cw + 2 * d).toFixed(1)}" height="${(ch + 2 * d - 2).toFixed(1)}"`
          + ` rx="${2 + d / 2}" fill="none" stroke="${col}" stroke-width="${w}" style="pointer-events:none"/>`;
        if (isCur) g += ring(1, INK, 2);
        if (hl) g += ring(2.5, TONE.crit, 2.2);
      });
      if (o.foot && o.foot[d.id] != null) g += text(cx + cw / 2, H - 6, String(o.foot[d.id]), 10.5, { anchor: 'middle', weight: 700, fill: INK });
    });
    /* ground line between L0 and the basements */
    if (bot < 0) {
      g += line([x0 - 30, groundY], [x0 + defs.length * (cw + gap) - gap + 4, groundY], `stroke="#5d6d88" stroke-width="1.2"`);
    }
    return `<svg width="${FW}" height="${H}" viewBox="0 0 ${FW} ${H}">${g}</svg>`;
  }

  return { tower, floor, stack, color, legend, LAYERS, STATUS, statusKey, gridRect, FLOOR_ZONES: FZ, TOWERS };
})();

/* =========================================================
   VizionIQ for Construction · Engineering (c-engineering)
   bim       model vs site for Tower B L12: tower and floor views, designed vs installed objects, pours planned vs actual
   drawings  drawing register with revisions, and a sheet viewer for S-B-12-042 Rev C with the site observation overlaid
   rfi       RFI log with age, the RFI-118 sleeve clash with a section and plan sketch, design constraints on the schedule
   ========================================================= */
(() => {
  const { UI, C, I, esc } = VQ;
  const D = VQ.cx, U = VQ.cxu, S = () => VQ.cxs;

  if (!document.getElementById('css-eng')) {
    const s = document.createElement('style'); s.id = 'css-eng';
    s.textContent = `
.eg-sheet { width: 100%; height: auto; display: block; background: #fbfcfe; border: 1px solid var(--line); border-radius: 6px; }
.eg-sheet text { font-family: Inter, sans-serif; fill: #23324f; }
.eg-sheet .click { cursor: pointer; } .eg-sheet .click:hover rect.hl { stroke-width: 2.4; }
.eg-cap { font-size: 12px; color: var(--text-2); margin-top: 8px; line-height: 1.45; } .eg-cap b { color: var(--ink); }
.eg-issue { display: flex; gap: 10px; padding: 9px 11px; border-radius: 8px; background: var(--warn-bg); margin-top: 10px; font-size: 12.5px; line-height: 1.45; }
.eg-issue .ic { width: 18px; height: 18px; color: var(--warn-ink); flex: none; margin-top: 1px; } .eg-issue b { color: var(--warn-ink); }
.eg-q { font-size: 13px; line-height: 1.5; color: var(--text); margin: 0 0 10px; }
.eg-two { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 12px; align-items: start; }
.eg-sk { width: 100%; height: auto; display: block; border: 1px solid var(--line); border-radius: 6px; background: #fbfcfe; }
.eg-sk text { font-family: Inter, sans-serif; }
.eg-con { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 12px; padding: 10px 0; border-bottom: 1px solid var(--line-2); }
.eg-con:last-child { border-bottom: 0; } .eg-con b { color: var(--ink); font-size: 13px; } .eg-con .s { font-size: 12px; color: var(--text-2); }
.eg-con .bar { grid-column: 1 / -1; position: relative; height: 16px; margin-top: 4px; }
.eg-con .bar i { position: absolute; top: 8px; height: 3px; background: var(--line); left: 0; right: 0; border-radius: 2px; }
.eg-con .bar em { position: absolute; top: 3px; width: 2px; height: 13px; border-radius: 1px; }
.cam-box.fx-r span { left: auto; right: -2px; }
.cam-box.fx-in span { top: 10px; bottom: auto; left: 8px; margin: 0; }
.eg-con .when { grid-column: 1 / -1; font-size: 11.5px; color: var(--text-2); } .eg-con .when b { font-size: 11.5px; }
.eg-legend { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 12px; color: var(--text-2); margin-top: 8px; }
.eg-legend i { display: inline-block; width: 16px; height: 0; border-top: 2px solid; vertical-align: middle; margin-right: 6px; }
`;
    document.head.appendChild(s);
  }

  const goEv = id => `c-event/${id}`;
  /* detection labels stay inside the frame (same rule as the safety and quality screens) */
  const fitLabels = html => html.replace(/<div class="cam-box ([^"]*)" style="left:([\d.]+)%;top:([\d.]+)%;width:([\d.]+)%;height:([\d.]+)%">/g,
    (m, cls, x, y, w, h) => {
      [x, y, w, h] = [x, y, w, h].map(Number);
      const add = [];
      if (h > 55) add.push('fx-in'); else if (y < 24) add.push('cx-lbl-below');
      if (x + w > 72 && h <= 55) add.push('fx-r');
      return `<div class="cam-box ${cls.replace('cx-lbl-below', '')} ${add.join(' ')}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%">`;
    });
  const bimOf = id => D.bimObjects.find(b => b.id === id);
  const dwgOf = id => D.drawings.find(d => d.id === id);
  const num = (s, re) => +((String(s).match(re) || [])[1] || 0);

  /* ---------- model vs site status per BIM object: from the findings that point at it ---------- */
  const STATUS_TONE = { Deviation: 'high', 'Behind plan': 'medium', 'In progress': 'info', 'As designed': 'good' };
  const bimStatus = b => {
    const finding = [...D.deviations, ...D.defects].find(f => f.bim === b.id && f.status !== 'Closed');
    if (finding || b.id === 'BIM-B12-EDGE') return 'Deviation';
    if (/Planned/.test(b.modelState)) return 'Behind plan';
    if (/%/.test(b.siteState) || /in progress/i.test(b.siteState)) return 'In progress';
    return 'As designed';
  };
  const bimEvent = b => ({ 'BIM-B12-B2C3': 'EV-03', 'BIM-B12-EDGE': 'EV-02', 'BIM-B12-SLAB': 'EV-01', 'BIM-A16-SL14': 'EV-10', 'BIM-A16-B0607': 'EV-10', 'BIM-C8-C07': 'EV-09' })[b.id];

  /* ---------- BIM: model vs site ---------- */
  function bim() {
    const slab = bimOf('BIM-B12-SLAB'), edge = bimOf('BIM-B12-EDGE'), bay = bimOf('BIM-B12-B2C3');
    const l12 = S().l12();
    const tower = VQ.Bim.tower({ bid: 'B', layer: 'structure', current: 12, highlight: 12, h: 470, edgeGap: { side: 'N', from: 'C', to: 'D' }, bay: 'B2–C3',
      title: 'Tower B · model vs site', sub: `As of ${D.fmtDate(D.now.date)} · L12 deck under construction`,
      pins: [{ level: 12, zone: 'N', grid: 'B2–C3', label: 'Bay B2–C3 spacing', sub: 'model 150 · site ≈190 c/c', tone: 'warn', icon: 'ruler', go: goEv('EV-03') },
        { level: 12, zone: 'N', grid: 'C1–D1', label: 'Guardrail gap 6 m', sub: 'model: continuous rail', tone: 'crit', icon: 'alert', go: goEv('EV-02') }] });
    const floor = VQ.Bim.floor({ bid: 'B', level: 12, h: 470, bay: 'B2–C3', bayLabel: 'Bay B2–C3 · top mat', baySub: `model ${bay.modelState} · site ≈190`, bayGo: goEv('EV-03'),
      edgeGap: { side: 'N', from: 'C', to: 'D', label: 'Guardrail gap · 6 m', sub: 'model: continuous rail', go: goEv('EV-02') },
      workfronts: [{ zone: 'N', legend: 'WF-B12-N · north workfront', tone: 'info', do: 'ent|WF-B12-N' }],
      title: 'Tower B L12 · floor plan, model vs site', sub: 'Grid A–F × 1–7 · bays 8.4 m' });

    /* designed vs installed, every BIM object on the project */
    const rows = D.bimObjects.slice().sort((a, b) => (a.bid + a.level < b.bid + b.level ? -1 : 1)).map(b => ({ ...b, st: bimStatus(b), ev: bimEvent(b), go: `ent:${b.id}` }))
      .sort((a, b) => Object.keys(STATUS_TONE).indexOf(a.st) - Object.keys(STATUS_TONE).indexOf(b.st));
    const table = UI.table([
      { k: 'name', label: 'Model object', fmt: (v, r) => `<b class="ink">${esc(v)}</b><div class="small t2">${r.id} · ${r.ifc}</div>` },
      { k: 'modelState', label: 'Designed (model)', fmt: v => esc(v) },
      { k: 'siteState', label: 'Installed (site)', fmt: v => esc(v) },
      { k: 'drawing', label: 'Drawing', fmt: v => `${esc(v)} Rev ${dwgOf(v).rev}` },
      { k: 'st', label: 'Status', fmt: (v, r) => UI.pill(v, STATUS_TONE[v]) + (r.ev ? `<div class="small" style="margin-top:3px"><a data-go="${goEv(r.ev)}">${r.ev}</a></div>` : '') },
    ], rows);

    /* L12 physical vs planned by element; the numbers are read from the model/site records */
    const topPct = num(slab.siteState, /top mat (\d+)%/), perim = num(edge.modelState, /(\d+) m perimeter/), gap = num(edge.siteState, /(\d+) m gap/);
    const els = [
      { label: 'Formwork and props', v: 100 }, { label: 'Bottom mat (S-B-12-041)', v: 100 },
      { label: 'Top mat (S-B-12-042)', v: topPct, note: `${D.pos.find(p => p.id === 'PO-214').alloc[0].t} t of PO-214 steel still due` },
      { label: 'Top mat, bay B2–C3 to Rev C', v: S().FLOW.indexOf(S().int('INT-10').status) >= 3 ? 100 : 0, note: 'Re-spacing is INT-10', go: goEv('EV-03') },
      { label: 'Edge protection', v: Math.round((perim - gap) / perim * 100), note: `${gap} m open of ${perim} m`, go: goEv('EV-02') },
    ];
    const elCard = UI.card('L12 elements · installed against what should be in place by now', C.hbars({ unit: '%', max: 100,
      items: els.map(e => ({ label: e.label, value: Math.max(e.v, 0.5), text: `${e.v}%`, note: e.note, go: e.go, color: e.v >= 100 ? 'var(--good)' : e.v >= 60 ? 'var(--warn)' : 'var(--crit)' })) })
      + `<div class="eg-cap">Planned: every element 100% by the baseline pour on ${D.fmtDate(D.l12.baselinePour, 'w')}. Forecast pour now ${D.fmtDate(l12.pourDate, 'w')}.</div>`, { icon: 'slab' });

    /* slab pours, planned vs actual, L6 to L13 (L12 and L13 forecast live from the interventions) */
    const lv = D.levels('B').filter(l => l.n >= 6 && l.n <= 13);
    const fc = { 12: l12.pourDate, 13: (S().actFc('ACT-B13-SLAB') || {}).fcFinish };
    const pourRows = lv.map((l, k) => {
      const actual = l.actualOn || fc[l.n], prev = k ? (lv[k - 1].actualOn || fc[lv[k - 1].n]) : null;
      return { lv: l, planned: l.plannedBy, actual, isFc: !l.actualOn, var: actual ? D.days(l.plannedBy, actual) : null, cycle: prev && actual ? D.days(prev, actual) : null, go: `ent:${l.id}` };
    });
    const pours = UI.table([
      { k: 'lv', label: 'Slab', fmt: v => `<b class="ink">${v.label}</b>` },
      { k: 'planned', label: 'Planned pour', fmt: v => D.fmtDate(v, 'w') },
      { k: 'actual', label: 'Actual or forecast', fmt: (v, r) => v ? `${D.fmtDate(v, 'w')}${r.isFc ? ' <span class="small t2">forecast</span>' : ''}` : '–' },
      { k: 'var', label: 'Against plan', r: 1, fmt: v => v == null ? '–' : `<b style="color:var(--${v > 0 ? 'crit-ink' : 'good-ink'})">${v > 0 ? '+' + v + ' days' : v === 0 ? 'on plan' : -v + ' days early'}</b>` },
      { k: 'cycle', label: 'Cycle', r: 1, fmt: v => v == null ? '–' : `${v} days` },
    ], pourRows);

    return `<div class="grid g2">${UI.card('Tower B · designed vs built', tower, { icon: 'building', cls: 'flush' })}${UI.card('L12 · model vs site', floor, { icon: 'grid', cls: 'flush' })}</div>`
      + `<div class="grid g-5-3">${UI.card('Model objects · designed vs installed', table, { icon: 'hex', right: `<span>${D.bimObjects.length} objects tracked</span>` })}
        <div>${elCard}${UI.card('Tower B slab pours · planned vs actual', pours, { icon: 'cal' })}</div></div>`;
  }

  /* ---------- the drawing sheet: S-B-12-042 Rev C, north part of the L12 top mat ---------- */
  function sheet(showSite) {
    const d = dwgOf('S-B-12-042'), ev = D.event('EV-03'), o3 = D.observations.find(o => o.id === 'OBS-EV03');
    const X0 = 96, Y0 = 96, B = 112;                         /* grid origin and bay size in sheet units */
    const COLS = ['A', 'B', 'C', 'D', 'E', 'F'], ROWS = 4;  /* rows 1–4 shown: the north part of the slab */
    const gx = i => X0 + i * B, gy = j => Y0 + j * B;
    const t = (x, y, s, size, o) => `<text x="${x}" y="${y}" style="font-size:${size || 11}px;font-weight:${(o && o.w) || 500};fill:${(o && o.fill) || '#23324f'}" ${o && o.anchor ? `text-anchor="${o.anchor}"` : ''}>${esc(s)}</text>`;
    let g = '';
    /* sheet border and frame */
    g += `<rect x="8" y="8" width="984" height="624" fill="#fff" stroke="#23324f" stroke-width="1.6"/><rect x="16" y="16" width="968" height="608" fill="none" stroke="#23324f" stroke-width=".6"/>`;
    /* slab outline, with a break line south of row 4 */
    const sx0 = gx(0) - 22, sx1 = gx(5) + 22, sy0 = gy(0) - 22, sy1 = gy(3) + 70;
    g += `<path d="M${sx0},${sy1} V${sy0} H${sx1} V${sy1}" fill="#f6f8fb" stroke="#23324f" stroke-width="2"/>`;
    g += `<path d="M${sx0},${sy1} H${(sx0 + sx1) / 2 - 12} l6,-10 l12,20 l6,-10 H${sx1}" fill="none" stroke="#23324f" stroke-width="1"/>`;
    /* typical top mat T16 @ 200: light lines both ways */
    for (let x = sx0 + 10; x < sx1 - 4; x += 16) g += `<line x1="${x}" y1="${sy0 + 6}" x2="${x}" y2="${sy1 - 14}" stroke="#c9d5e6" stroke-width=".6"/>`;
    for (let y = sy0 + 10; y < sy1 - 14; y += 16) g += `<line x1="${sx0 + 6}" y1="${y}" x2="${sx1 - 6}" y2="${y}" stroke="#c9d5e6" stroke-width=".6"/>`;
    /* bay B2–C3 (Rev C): T16 @ 150, drawn denser and darker */
    const bx0 = gx(1), bx1 = gx(2), by0 = gy(1), by1 = gy(2);
    g += `<rect x="${bx0}" y="${by0}" width="${B}" height="${B}" fill="#fff"/>`;
    for (let x = bx0 + 5; x < bx1; x += 9.5) g += `<line x1="${x}" y1="${by0 + 2}" x2="${x}" y2="${by1 - 2}" stroke="#1d4f9a" stroke-width="1"/>`;
    for (let y = by0 + 5; y < by1; y += 9.5) g += `<line x1="${bx0 + 2}" y1="${y}" x2="${bx1 - 2}" y2="${y}" stroke="#1d4f9a" stroke-width="1"/>`;
    /* Rev B openings for the MEP shafts, with trimmer bars */
    g += `<rect x="${bx0 + 66}" y="${by0 + 14}" width="32" height="24" fill="#fff" stroke="#23324f" stroke-width="1.2"/>`
      + `<path d="M${bx0 + 66},${by0 + 14} l32,24 M${bx0 + 98},${by0 + 14} l-32,24" stroke="#23324f" stroke-width=".8"/>`
      + `<line x1="${bx0 + 60}" y1="${by0 + 10}" x2="${bx0 + 60}" y2="${by0 + 44}" stroke="#1d4f9a" stroke-width="2.2"/><line x1="${bx0 + 104}" y1="${by0 + 10}" x2="${bx0 + 104}" y2="${by0 + 44}" stroke="#1d4f9a" stroke-width="2.2"/>`;
    /* revision cloud around the bay: scallops along the rectangle */
    const pad = 9, cx0 = bx0 - pad, cy0 = by0 - pad, cx1 = bx1 + pad, cy1 = by1 + pad, sc = 13;
    const scallops = (x0, y0, x1, y1) => { const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(len / sc)); let p = '';
      for (let k = 1; k <= n; k++) p += ` A${sc / 2 + 1},${sc / 2 + 1} 0 0 1 ${(x0 + (x1 - x0) * k / n).toFixed(1)},${(y0 + (y1 - y0) * k / n).toFixed(1)}`; return p; };
    g += `<path d="M${cx0},${cy0}${scallops(cx0, cy0, cx1, cy0)}${scallops(cx1, cy0, cx1, cy1)}${scallops(cx1, cy1, cx0, cy1)}${scallops(cx0, cy1, cx0, cy0)}" fill="none" stroke="#d8342f" stroke-width="1.6"/>`;
    g += `<path d="M${cx1 + 6},${cy0 - 4} l11,-19 l11,19 z" fill="#fff" stroke="#d8342f" stroke-width="1.4"/>` + t(cx1 + 17, cy0 - 7.5, d.rev, 11, { w: 800, fill: '#d8342f', anchor: 'middle' });
    /* bar callouts */
    g += `<line x1="${bx1 - 20}" y1="${by1 - 20}" x2="${gx(2) + 40}" y2="${gy(2) + 50}" stroke="#1d4f9a" stroke-width="1"/>`
      + `<rect x="${gx(2) + 40}" y="${gy(2) + 42}" width="178" height="30" rx="3" fill="#fff" stroke="#1d4f9a"/>`
      + t(gx(2) + 48, gy(2) + 55, 'T16 @ 150 c/c T1 & T2', 11, { w: 700, fill: '#1d4f9a' }) + t(gx(2) + 48, gy(2) + 67, 'Bay B2–C3 · Rev C, 18 Nov', 9.5, { fill: '#52607a' });
    g += `<rect x="${gx(3) + 26}" y="${gy(0) + 32}" width="150" height="30" rx="3" fill="#fff" stroke="#7d8aa0"/>`
      + t(gx(3) + 34, gy(0) + 45, 'T16 @ 200 c/c T1 & T2', 11, { w: 700 }) + t(gx(3) + 34, gy(0) + 57, 'Typical, all other bays', 9.5, { fill: '#52607a' });
    /* columns and core */
    for (let i = 0; i <= 5; i++) for (let j = 0; j < ROWS; j++) {
      if ((i === 2 || i === 3) && j === 3) continue;
      g += `<rect x="${gx(i) - 7}" y="${gy(j) - 7}" width="14" height="14" fill="#23324f"/>`;
    }
    g += `<rect x="${gx(2)}" y="${gy(3)}" width="${B}" height="${sy1 - gy(3) - 2}" fill="#e3e8f0" stroke="#23324f" stroke-width="2.4"/>` + t(gx(2) + B / 2, gy(3) + 34, 'CORE', 10, { w: 700, anchor: 'middle', fill: '#52607a' });
    /* grid lines and bubbles */
    for (let i = 0; i <= 5; i++) g += `<line x1="${gx(i)}" y1="${Y0 - 58}" x2="${gx(i)}" y2="${sy1 + 6}" stroke="#7d8aa0" stroke-width=".7" stroke-dasharray="14 4 2 4"/>`
      + `<circle cx="${gx(i)}" cy="${Y0 - 66}" r="12" fill="#fff" stroke="#23324f"/>` + t(gx(i), Y0 - 62, COLS[i], 12, { w: 700, anchor: 'middle' });
    for (let j = 0; j < ROWS; j++) g += `<line x1="${X0 - 58}" y1="${gy(j)}" x2="${sx1 + 6}" y2="${gy(j)}" stroke="#7d8aa0" stroke-width=".7" stroke-dasharray="14 4 2 4"/>`
      + `<circle cx="${X0 - 66}" cy="${gy(j)}" r="12" fill="#fff" stroke="#23324f"/>` + t(X0 - 66, gy(j) + 4, String(j + 1), 12, { w: 700, anchor: 'middle' });
    /* site overlay: the 4 bars the camera measured at about 190 c/c */
    if (showSite) {
      const ox = bx0 + 8;
      let ov = '';
      for (let k = 0; k < 4; k++) ov += `<line x1="${ox + k * 12}" y1="${by0 + 50}" x2="${ox + k * 12}" y2="${by1 - 6}" stroke="#d8342f" stroke-width="2.4" stroke-dasharray="5 3"/>`;
      ov += `<rect class="hl" x="${ox - 5}" y="${by0 + 46}" width="46" height="${by1 - by0 - 48}" fill="#d8342f" fill-opacity=".08" stroke="#d8342f" stroke-width="1.4"/>`;
      /* label below the break line, clear of the grid and the columns */
      const lx = gx(0) - 30, ly = sy1 + 12;
      ov += `<polyline points="${ox + 18},${by1 - 4} ${ox + 18},${by1 + 14} ${lx + 120},${ly}" fill="none" stroke="#d8342f" stroke-width="1"/>`;
      ov += `<rect x="${lx}" y="${ly}" width="250" height="40" rx="4" fill="#d8342f"/>`
        + t(lx + 8, ly + 16, `Site ${D.fmtDT(o3.at)}: ≈190 c/c on 4 bars`, 11, { w: 700, fill: '#fff' })
        + t(lx + 8, ly + 31, `${ev.id} · CAM-B12N · ${o3.conf}% · visual estimate`, 9.5, { fill: '#fff' });
      g += `<g class="click" data-go="${goEv(ev.id)}">${ov}</g>`;
    }
    /* north arrow and scale */
    g += `<path d="M${sx1 + 50},${Y0 - 70} l8,22 l-8,-6 l-8,6z" fill="#23324f"/>` + t(sx1 + 50, Y0 - 74, 'N', 10, { w: 800, anchor: 'middle' });
    g += `<rect x="${sx0}" y="606" width="40" height="5" fill="#23324f"/><rect x="${sx0 + 40}" y="606" width="40" height="5" fill="#fff" stroke="#23324f" stroke-width=".8"/>`
      + t(sx0 + 88, 612, '0 · 4 m · 8 m   PART PLAN, ROWS 1–4 · TOP MAT', 9.5, { fill: '#52607a' });
    /* title block and revision table (right strip) */
    const tx = 770, tw = 206;
    g += `<rect x="${tx}" y="24" width="${tw}" height="592" fill="#fff" stroke="#23324f" stroke-width="1"/>`;
    g += t(tx + 10, 44, 'REVISIONS', 10, { w: 800 }) + `<line x1="${tx}" y1="52" x2="${tx + tw}" y2="52" stroke="#23324f" stroke-width=".6"/>`;
    d.revisions.slice().reverse().forEach((r, k) => {
      const y = 70 + k * 46, cur = r.rev === d.rev;
      g += t(tx + 10, y, r.rev, 12, { w: 800, fill: cur ? '#d8342f' : '#23324f' }) + t(tx + 30, y, D.fmtDate(r.date, 'y'), 10, { w: 600 });
      const words = r.note.split(' '), lines = ['']; words.forEach(w => { if ((lines[lines.length - 1] + ' ' + w).length > 34) lines.push(w); else lines[lines.length - 1] += (lines[lines.length - 1] ? ' ' : '') + w; });
      lines.slice(0, 2).forEach((l, i) => { g += t(tx + 30, y + 13 + i * 11, l + (i === 1 && lines.length > 2 ? '…' : ''), 9, { fill: '#52607a' }); });
      g += `<line x1="${tx}" y1="${y + 30}" x2="${tx + tw}" y2="${y + 30}" stroke="#c5cfdf" stroke-width=".6"/>`;
    });
    g += t(tx + 10, 236, 'NOTES', 10, { w: 800 });
    ['Fe550D to IS 1786. Cover 25 mm top.', 'Tolerance ±10 mm (SPEC-RF-02).', 'Pre-pour hold point ITP-STR-07.', 'Do not scale. Read with S-B-12-041.']
      .forEach((n, k) => { g += t(tx + 10, 254 + k * 14, `${k + 1}. ${n}`, 9.5, { fill: '#3d4b66' }); });
    const tb = [['PROJECT', 'Skyline Business Park, Whitefield'], ['CLIENT', D.orgName('CLIENT')], ['MAIN CONTRACTOR', D.org('CO-MER').name], ['PMC', D.orgName('PMC')],
      ['TITLE', d.title], ['STATUS', d.status]];
    let y = 330;
    g += `<line x1="${tx}" y1="${y - 14}" x2="${tx + tw}" y2="${y - 14}" stroke="#23324f" stroke-width="1"/>`;
    tb.forEach(([k, v]) => {
      g += t(tx + 10, y, k, 8.5, { w: 700, fill: '#7d8aa0' });
      const parts = v.length > 32 ? [v.slice(0, v.lastIndexOf(' ', 32)), v.slice(v.lastIndexOf(' ', 32) + 1)] : [v];
      parts.forEach((p, i) => { g += t(tx + 10, y + 13 + i * 12, p, 10.5, { w: 600 }); });
      y += 22 + parts.length * 12;
    });
    g += `<line x1="${tx}" y1="${y - 4}" x2="${tx + tw}" y2="${y - 4}" stroke="#23324f" stroke-width="1"/>`;
    g += t(tx + 10, y + 12, 'DRAWING NO.', 8.5, { w: 700, fill: '#7d8aa0' }) + t(tx + 10, y + 34, d.no, 18, { w: 800 });
    g += t(tx + tw - 44, y + 12, 'REV', 8.5, { w: 700, fill: '#7d8aa0' }) + t(tx + tw - 44, y + 36, d.rev, 22, { w: 800, fill: '#d8342f' });
    g += t(tx + 10, y + 56, `SCALE 1:100 @ A1 · ${D.fmtDate(d.revDate, 'y')}`, 9.5, { fill: '#52607a' });
    return `<svg class="eg-sheet" viewBox="0 0 1000 640" role="img" aria-label="${esc(d.no)} Rev ${d.rev} drawing sheet">${g}</svg>`;
  }

  function drawings() {
    const d = dwgOf('S-B-12-042'), ev = D.event('EV-03');
    const showSite = (VQ.state.dov || 'on') === 'on';
    const viewer = UI.card(`${d.no} Rev ${d.rev} · ${esc(d.title)}`, sheet(showSite)
      + `<div class="eg-legend"><span><i style="border-color:#1d4f9a"></i>Rev C bars, bay B2–C3</span><span><i style="border-color:#9db0cc"></i>Typical bars</span>
        <span><i style="border-color:#d8342f"></i>Revision cloud</span>${showSite ? '<span><i style="border-color:#d8342f;border-top-style:dashed"></i>Site observation (click for EV-03)</span>' : ''}</div>`,
      { icon: 'file', right: UI.seg('dov', [['on', 'Site overlay'], ['off', 'Drawing only']], showSite ? 'on' : 'off') });

    const revs = UI.vtimeline(d.revisions.slice().reverse().map(r => ({ t: `Rev ${r.rev} · ${D.fmtDate(r.date, 'y')}`, text: esc(r.note), tone: r.rev === d.rev ? 'crit' : '' })));
    const side = UI.card('Revision control', revs
      + `<div class="eg-issue">${I('alert')}<div><b>Superseded copy on site.</b> ${esc(d.superseded)}. Rev C changed bay B2–C3 to 150 c/c on ${D.fmtDate(d.revDate)}; setting out from the old copy is the probable cause of EV-03.</div></div>
      <div class="mt">${S().ints({ event: ev.id }).map(i => U.intRow(i, { actions: false })).join('')}</div>
      <div class="row wrap mt" style="gap:8px">${UI.btn('Open EV-03', { sm: 1, primary: 1, go: goEv(ev.id) })}${UI.btn('Open hold point', { sm: 1, go: 'c-quality/inspections' })}</div>`,
      { icon: 'clock' });

    /* register: every drawing with its current revision; issues read from the revision notes */
    const issue = r => r.superseded ? 'Superseded copy on site' : /still/i.test(r.revisions[r.revisions.length - 1].note) ? 'Based on a superseded revision' : '';
    const linked = r => D.rfis.filter(x => x.drawing === r.id && x.status !== 'Closed').map(x => x.id)
      .concat(D.events.filter(e => e.requirement.ids.includes(r.id)).map(e => e.id));
    const rows = D.drawings.map(r => ({ ...r, iss: issue(r), lk: linked(r), go: `ent:${r.id}` }))
      .sort((a, b) => (b.iss ? 1 : 0) - (a.iss ? 1 : 0) || (a.revDate < b.revDate ? 1 : -1));
    const reg = UI.table([
      { k: 'no', label: 'Drawing', fmt: (v, r) => `<b class="ink">${v}</b><div class="small t2">${esc(r.title)}</div>` },
      { k: 'disc', label: 'Discipline' },
      { k: 'rev', label: 'Rev', fmt: (v, r) => `<b class="ink">${v}</b> <span class="small t2">of ${r.revisions.length} issued</span>` },
      { k: 'revDate', label: 'Issued', fmt: v => D.fmtDate(v, 'y') },
      { k: 'status', label: 'Approval status', fmt: v => UI.pill(v, 'good') },
      { k: 'iss', label: 'Site check', fmt: v => v ? UI.pill(v, 'high') : '<span class="t2">Current revision in use</span>' },
      { k: 'lk', label: 'Open items', fmt: v => v.length ? v.map(x => x.startsWith('EV') ? `<a data-go="${goEv(x)}">${x}</a>` : `<a data-go="ent:${x}">${x}</a>`).join(', ') : '–' },
    ], rows);
    return `<div class="grid g-3-1">${viewer}${side}</div>` + UI.card('Drawing register', reg, { icon: 'file', right: `<span>${D.drawings.length} drawings · current revisions</span>` });
  }

  /* ---------- RFIs ---------- */
  /* section and plan of beam B-16-07 with sleeve SL-16-14 as built and the two ways RFI-118 can close */
  const clashSketch = () => {
    const t = (x, y, s, size, o) => `<text x="${x}" y="${y}" style="font-size:${size}px;font-weight:${(o && o.w) || 500};fill:${(o && o.fill) || '#23324f'}" ${o && o.anchor ? `text-anchor="${o.anchor}"` : ''}>${esc(s)}</text>`;
    let g = '';
    /* section: slab 150 on a 300 × 750 beam, scale 0.3 px/mm */
    const bx = 52, by = 50, bw = 90, bh = 225, slab = 45;
    g += t(14, 24, 'SECTION · B-16-07', 12, { w: 800 });
    g += `<rect x="14" y="${by}" width="160" height="${slab}" fill="#e9edf3" stroke="#23324f" stroke-width="1.3"/>`
      + `<rect x="${bx}" y="${by + slab}" width="${bw}" height="${bh - slab}" fill="#e9edf3" stroke="#23324f" stroke-width="1.3"/>`
      + `<rect x="${bx + 8}" y="${by + 8}" width="${bw - 16}" height="${bh - 16}" fill="none" stroke="#1d4f9a" stroke-width="1"/>`;
    [0, 1, 2, 3].forEach(k => { g += `<circle cx="${bx + 16 + k * 19.5}" cy="${by + bh - 17}" r="5" fill="#1d4f9a"/>`; });
    [0, 3].forEach(k => { g += `<circle cx="${bx + 16 + k * 19.5}" cy="${by + 17}" r="4" fill="#1d4f9a"/>`; });
    /* bottom-bar zone and the sleeve as built */
    g += `<rect x="${bx + 2}" y="${by + bh - 48}" width="${bw - 4}" height="46" fill="#d8342f" fill-opacity=".1"/>`;
    g += `<circle cx="${bx + bw / 2}" cy="${by + bh - 34}" r="22" fill="#fff" fill-opacity=".6" stroke="#d8342f" stroke-width="2"/>`;
    /* option 1: mid-depth */
    g += `<circle cx="${bx + bw / 2}" cy="${by + slab + (bh - slab) / 2 - 10}" r="22" fill="none" stroke="#12a150" stroke-width="2" stroke-dasharray="5 3"/>`;
    /* depth dimension */
    g += `<line x1="${bx + bw + 16}" y1="${by}" x2="${bx + bw + 16}" y2="${by + bh}" stroke="#52607a"/><line x1="${bx + bw + 11}" y1="${by}" x2="${bx + bw + 21}" y2="${by}" stroke="#52607a"/>`
      + `<line x1="${bx + bw + 11}" y1="${by + bh}" x2="${bx + bw + 21}" y2="${by + bh}" stroke="#52607a"/>` + t(bx + bw + 22, by + bh / 2 + 4, '750', 11.5, { w: 700, fill: '#52607a' });
    /* labels, right of the section */
    g += `<line x1="${bx + bw / 2 + 22}" y1="${by + bh - 34}" x2="200" y2="${by + bh - 22}" stroke="#d8342f"/>`
      + t(204, by + bh - 26, 'SL-16-14 as built (150 mm)', 12.5, { w: 700, fill: '#d8342f' }) + t(204, by + bh - 10, 'inside the bottom-bar zone', 11, { fill: '#a81f1b' });
    g += `<line x1="${bx + bw / 2 + 22}" y1="${by + slab + (bh - slab) / 2 - 10}" x2="200" y2="${by + 120}" stroke="#12a150"/>`
      + t(204, by + 116, 'Option 1: move to mid-depth', 12.5, { w: 700, fill: '#0b7a3b' }) + t(204, by + 132, 'clear of top and bottom bars', 11, { fill: '#0b7a3b' });
    g += t(204, by + 160, 'Option 2: reinforced opening', 12.5, { w: 700, fill: '#23324f' }) + t(204, by + 176, 'detail from the structural engineer', 11, { fill: '#52607a' });
    g += t(204, by + 30, `Beam deepened to 750 mm in`, 12, { fill: '#52607a' }) + t(204, by + 43, `S-A-16-031 Rev ${dwgOf('S-A-16-031').rev}; the sleeve schedule`, 12, { fill: '#52607a' })
      + t(204, by + 56, `in M-A-16-210 Rev ${dwgOf('M-A-16-210').rev} used Rev A.`, 12, { fill: '#52607a' });
    return `<svg class="eg-sk" viewBox="0 0 470 300" role="img" aria-label="Section through beam B-16-07 with sleeve SL-16-14">${g}</svg>`;
  };

  function rfi() {
    const today = D.now.date;
    const rows = D.rfis.slice().sort((a, b) => (a.status === 'Closed') - (b.status === 'Closed') || (a.raised < b.raised ? 1 : -1)).map(r => {
      const age = D.days(r.raised, r.closed || today), left = D.days(today, r.due);
      return { ...r, age, left, go: `ent:${r.id}` };
    });
    const STT = { Open: 'warn', Draft: 'gray', Closed: 'good' };
    const log = UI.table([
      { k: 'id', label: 'RFI', fmt: (v, r) => `<b class="ink">${v}</b> · ${esc(r.title)}<div class="small t2">${D.bld(r.bid).name} · ${D.levelLabel(r.bid, r.level)} · ${r.drawing}</div>` },
      { k: 'by', label: 'From → to', fmt: (v, r) => `<span class="small">${esc(S().who(v))} → ${esc(S().who(r.to))}</span>` },
      { k: 'raised', label: 'Raised', fmt: v => D.fmtDate(v) },
      { k: 'due', label: 'Answer due', fmt: (v, r) => r.status === 'Closed' ? `<span class="t2">closed ${D.fmtDate(r.closed)}</span>` : `${D.fmtDate(v)}${r.left <= 1 ? ` <b style="color:var(--crit-ink)">· ${r.left <= 0 ? 'today' : 'tomorrow'}</b>` : ''}` },
      { k: 'age', label: 'Age', r: 1, fmt: (v, r) => `${v} day${v === 1 ? '' : 's'}${r.status === 'Closed' ? ' to close' : ''}` },
      { k: 'status', label: 'Status', fmt: v => UI.pill(v, STT[v] || 'gray') },
    ], rows);
    const open = D.rfis.filter(r => r.status !== 'Closed'), closed = D.rfis.filter(r => r.status === 'Closed');
    const avgClose = Math.round(closed.reduce((a, r) => a + D.days(r.raised, r.closed), 0) / closed.length * 10) / 10;

    const r118 = D.rfis.find(r => r.id === 'RFI-118'), ev10 = D.event('EV-10');
    const detail = UI.card(`${r118.id} · ${esc(r118.title)}`, `<p class="eg-q"><b>Question.</b> ${esc(r118.question)} <b>Impact.</b> ${esc(r118.impact)}</p>
      <div class="eg-two">${clashSketch()}<div>${fitLabels(U.evidence(ev10, 0, { go: goEv(ev10.id), foot: ev10.where }))}
        <div class="eg-cap"><b>${ev10.id}</b> · ${esc(ev10.summary.split('. ')[0])}.</div></div></div>
      <div class="mt">${S().ints({ event: ev10.id }).map(i => U.intRow(i)).join('')}</div>`,
      { icon: 'layers', right: UI.pill(`${r118.status} · due ${D.fmtDate(r118.due)}`, 'warn') });

    /* design constraints: when each open RFI must be answered for the work it holds */
    const l12 = S().l12(), b13 = S().actFc('ACT-B13-SLAB') || {}, a16 = D.activities.find(a => a.id === 'ACT-A16-MEP');
    const floatA16 = num(ev10.impacts[0].text, /about (\d+) days of float/);
    const cons = [
      { rfi: 'RFI-119', work: 'L12 north-segment pour (INT-06)', needBy: D.addDays(l12.northPour || D.l12.northPour, -1), go: 'ent:INT-06',
        note: l12.northPour ? 'Two-segment pour is in the plan; the joint must be confirmed the day before.' : 'Only needed if the two-segment pour (INT-06) goes ahead.' },
      { rfi: 'RFI-118', work: `${a16.name} close-up`, needBy: D.addDays(today, floatA16), go: goEv('EV-10'), note: `${a16.status}; about ${floatA16} days of float left.` },
      { rfi: 'RFI-120', work: 'Tower B L13 slab pour (embeds cast in)', needBy: D.addDays(b13.fcFinish || today, -2), go: 'ent:ACT-B13-SLAB',
        note: `L13 pour forecast ${D.fmtDate(b13.fcFinish, 'w')}; embeds fixed two days before.` },
    ].map(c => ({ ...c, r: D.rfis.find(x => x.id === c.rfi) })).map(c => ({ ...c, margin: D.days(c.r.due, c.needBy) }));
    const span = Math.max(...cons.map(c => D.days(today, c.needBy))) + 2;
    const pos = d => `${VQ.clamp(D.days(today, d) / span * 100, 0, 100)}%`;
    const conHtml = cons.map(c => `<div class="eg-con"><div><b>${c.rfi} → ${esc(c.work)}</b><div class="s">${esc(c.note)}</div></div>
        ${UI.pill(c.margin < 0 ? `${-c.margin} days late` : c.margin === 0 ? 'No margin' : `${c.margin} day${c.margin === 1 ? '' : 's'} margin`, c.margin <= 0 ? 'high' : c.margin <= 2 ? 'medium' : 'good')}
        <div class="bar" data-go="${c.go}" style="cursor:pointer"><i></i>
          <em style="left:0;background:var(--ink)" data-tip="Today, ${D.fmtDate(today)}"></em>
          <em style="left:${pos(c.r.due)};background:var(--warn)" data-tip="Answer due ${D.fmtDate(c.r.due)}"></em>
          <em style="left:${pos(c.needBy)};background:var(--crit)" data-tip="Needed by ${D.fmtDate(c.needBy)}"></em></div>
        <div class="when"><b style="color:var(--ink)">Today</b> ${D.fmtDate(today)} · <b style="color:var(--warn-ink)">answer due</b> ${D.fmtDate(c.r.due, 'w')} ·
          <b style="color:var(--crit-ink)">needed by</b> ${D.fmtDate(c.needBy, 'w')}</div></div>`).join('');

    return UI.kpis([
      { icon: 'file', bg: 'bg-warn', value: open.length, label: 'RFIs open or in draft', delta: { text: open.map(r => r.id).join(' · ') } },
      { icon: 'clock', bg: 'bg-info', value: avgClose, unit: 'days', label: 'Average time to answer', delta: { text: `${closed.length} closed since ${D.fmtDate(closed.map(r => r.raised).sort()[0])}` } },
      { icon: 'alert', bg: 'bg-crit', value: open.filter(r => D.days(today, r.due) <= 1).length, label: 'Answers due within a day', delta: { text: 'Engineer of Record’s rep.' } },
    ], 'g3 compact')
      + `<div class="grid g-5-3">${detail}${UI.card('Design constraints on the schedule', conHtml, { icon: 'gantt' })}</div>`
      + UI.card('RFI log', log, { icon: 'file', right: `<span>${D.rfis.length} RFIs · ${open.length} not closed</span>` });
  }

  VQ.screen('c-engineering', {
    ws: 'construction', title: 'Engineering', sub: 'Skyline Business Park · model vs site, drawings and revisions, RFIs',
    tabs: [['bim', 'Model vs site'], ['drawings', 'Drawings &amp; revisions'], ['rfi', 'RFIs &amp; approvals']],
    views: { bim: { render: bim }, drawings: { render: drawings }, rfi: { render: rfi } },
  });
})();

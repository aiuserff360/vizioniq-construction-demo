/* =========================================================
   VizionIQ for Construction · visual analytics (VQ.Viz)
   gantt · scurve · evm · dag · kgraph · waterfall · heatgrid · lookahead · gauge · flow
   Same rules as VQ.C (charts.js): every function returns an HTML string; anything that needs
   its real width registers a draw function with VQ.mount and is drawn at mount time.
   SVG only, one y-axis, 2px lines, hairline grid, a legend for 2+ series, hover readouts through
   data-tip / VQ.tip, colours from the CSS variables. Styles live in css/cx-viz.css (prefix vz-).
   Clickable parts take {go:'route'} or {do:'name|arg'} (see attrs()) and route through core.js.
   ========================================================= */
VQ.Viz = (() => {
  const esc = VQ.esc;
  const TONE = {
    crit: 'var(--crit)', high: 'var(--crit)', warn: 'var(--warn)', medium: 'var(--warn)', serious: 'var(--serious)',
    good: 'var(--good)', low: 'var(--good)', info: 'var(--info)', blue: 'var(--s1)', violet: 'var(--violet)',
    gray: 'var(--muted)', navy: 'var(--vz-ref)',
  };
  const toneC = (t, fallback) => TONE[t] || t || fallback || 'var(--s1)';
  let uid = 0; /* unique ids for SVG markers/patterns across every draw */

  /* ---------- dates: 'YYYY-MM-DD' <-> day numbers (UTC, so no timezone drift) ---------- */
  const DAY = 864e5;
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dn = s => {
    if (s == null || s === '') return null;
    if (typeof s === 'number') return s;
    if (s instanceof Date) return Math.floor(s.getTime() / DAY);
    const [y, m, d] = String(s).slice(0, 10).split('-').map(Number);
    return Math.round(Date.UTC(y, m - 1, d) / DAY);
  };
  const dd = n => new Date(n * DAY);
  const pad2 = v => String(v).padStart(2, '0');
  /* fd(n) '08 Dec' · fd(n, true) '08 Dec 2026' */
  const fd = (n, yr) => { const d = dd(n); return `${pad2(d.getUTCDate())} ${MON[d.getUTCMonth()]}${yr ? ' ' + d.getUTCFullYear() : ''}`; };
  const wday = n => dd(n).getUTCDay();

  /* ---------- numbers, text, attributes ---------- */
  const nice = max => {
    if (max <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(max))), f = max / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  };
  /* axis maximum that is a whole number of nice steps (keeps charts from wasting half their height) */
  const niceMax = (v, n) => { n = n || 4; const step = nice(v / n); return Math.ceil(v / step - 1e-9) * step; };
  const tf = v => v == null || isNaN(v) ? '–' : Math.abs(v) >= 1000 ? VQ.fmt(Math.round(v)) : (Math.round(v * 10) / 10).toString();
  const sgn = (v, unit) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${tf(Math.abs(v))}${unit ? ' ' + unit : ''}`;
  /* click attributes for anything with {go} or {do} (or a raw attr string) */
  const attrs = r => !r ? '' : r.go ? `data-go="${esc(r.go)}"` : r.do ? `data-do="${esc(r.do)}"` : r.attr || '';
  const clickable = r => !!(r && (r.go || r.do || r.attr));
  /* tooltip attribute: html is escaped once here and decoded by the browser into dataset.tip */
  const tip = html => `data-tip="${esc(html)}"`;
  const tipRow = (color, value, label) => `<div class='tr'><i style='background:${color}'></i><b>${value}</b><span>${esc(label)}</span></div>`;

  /* text width with the page font, used to clip labels and keep them from colliding */
  let mctx = null;
  const measure = (t, size, weight) => {
    mctx = mctx || document.createElement('canvas').getContext('2d');
    mctx.font = `${weight || 400} ${size || 11}px Inter, system-ui, -apple-system, "Segoe UI", sans-serif`;
    return mctx.measureText(String(t ?? '')).width;
  };
  const clip = (t, maxW, size, weight) => {
    t = String(t ?? '');
    if (measure(t, size, weight) <= maxW) return t;
    let lo = 0, hi = t.length;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (measure(t.slice(0, m) + '…', size, weight) <= maxW) lo = m; else hi = m - 1; }
    return lo ? t.slice(0, lo).trimEnd() + '…' : '';
  };
  /* up to two lines: break at the last space that fits, clip the rest */
  const wrap2 = (t, maxW, size, weight) => {
    t = String(t ?? '');
    if (measure(t, size, weight) <= maxW) return [t];
    const words = t.split(' ');
    let a = '';
    for (let i = 0; i < words.length; i++) {
      const next = a ? a + ' ' + words[i] : words[i];
      if (measure(next, size, weight) > maxW) {
        if (!a) return [clip(t, maxW, size, weight)];
        return [a, clip(words.slice(i).join(' '), maxW, size, weight)];
      }
      a = next;
    }
    return [a];
  };
  /* axis-aligned box overlap with a margin */
  const hit = (a, b, m) => { m = m || 0; return a.x < b.x + b.w + m && a.x + a.w + m > b.x && a.y < b.y + b.h + m && a.y + a.h + m > b.y; };
  const width = (el, min) => Math.max(min || 240, el.clientWidth || el.parentNode?.clientWidth || 800);

  /* legend. kind: line | dash | bar | thin | diamond | hdiamond | vline | band | dot | hatch */
  const legend = (items, force) => (items.length < 2 && !force) ? '' :
    `<div class="legend vz-legend">${items.map(i =>
      `<span ${i.tip ? tip(i.tip) : ''}><i class="vz-k ${i.kind || 'line'}" style="--c:${i.color || 'var(--s1)'}"></i>${esc(i.name)}</span>`).join('')}</div>`;

  /* svg snippets */
  const halo = 'paint-order="stroke" stroke="var(--card)" stroke-width="3" stroke-linejoin="round"';
  const arrowDef = (mid, color) => `<marker id="${mid}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7"` +
    ` markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0,1L10,5L0,9z" fill="${color}"/></marker>`;
  const diamond = (x, y, r, fill, stroke, extra) =>
    `<path d="M${x},${y - r}L${x + r},${y}L${x},${y + r}L${x - r},${y}Z" fill="${fill}" stroke="${stroke || 'var(--card)'}" stroke-width="1.5" ${extra || ''}/>`;
  const rrect = (x, y, w, h, r, fill, extra) =>
    `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(0, w).toFixed(1)}" height="${h}" rx="${r}" fill="${fill}" ${extra || ''}/>`;

  /* time axis ticks for a day range: chooses days, weeks, months or quarters by pixels per day */
  function timeTicks(from, to, ppd) {
    const major = [], minor = [];
    const d0 = dd(from);
    if (ppd * 7 >= 30) {
      /* minor: Mondays; major: month starts */
      for (let n = from; n <= to; n++) { if (wday(n) === 1) minor.push({ n, label: ppd * 7 >= 50 ? fd(n) : pad2(dd(n).getUTCDate()) }); }
      for (let y = d0.getUTCFullYear(), m = d0.getUTCMonth(); ; m++) {
        const n = Math.round(Date.UTC(y, m, 1) / DAY); if (n > to) break;
        const dt = dd(n); major.push({ n: Math.max(n, from), label: `${MON[dt.getUTCMonth()]} ${dt.getUTCFullYear()}` });
      }
    } else if (ppd * 30 >= 26) {
      for (let y = d0.getUTCFullYear(), m = d0.getUTCMonth(); ; m++) {
        const n = Math.round(Date.UTC(y, m, 1) / DAY); if (n > to) break;
        const dt = dd(n);
        if (n >= from) minor.push({ n, label: ppd * 30 >= 44 ? `${MON[dt.getUTCMonth()]} ${String(dt.getUTCFullYear()).slice(2)}` : MON[dt.getUTCMonth()] });
        if (dt.getUTCMonth() === 0 || !major.length) major.push({ n: Math.max(n, from), label: String(dt.getUTCFullYear()) });
      }
    } else {
      for (let y = d0.getUTCFullYear(), m = d0.getUTCMonth() - d0.getUTCMonth() % 3; ; m += 3) {
        const n = Math.round(Date.UTC(y, m, 1) / DAY); if (n > to) break;
        const dt = dd(n);
        if (n >= from) minor.push({ n, label: 'Q' + (Math.floor(dt.getUTCMonth() / 3) + 1) });
        if (dt.getUTCMonth() === 0 || !major.length) major.push({ n: Math.max(n, from), label: String(dt.getUTCFullYear()) });
      }
    }
    return { major, minor };
  }

  /* =========================================================
     1. GANTT
     ========================================================= */
  function gantt(o) {
    const rowH = o.rowH || 26, grpH = o.groupH || 24, axisH = 40, footH = 22;
    const ms = o.milestones || [];
    const msH = ms.length ? 42 : 0;
    /* display list: group header rows are inserted where the group changes */
    const list = []; let cur = null;
    o.rows.forEach(r => {
      if (r.group && (!cur || r.group !== cur.name)) { cur = { hdr: true, name: r.group, kids: [] }; list.push(cur); }
      if (r.group) cur.kids.push(r);
      list.push({ r });
    });
    const H = axisH + msH + list.reduce((a, l) => a + (l.hdr ? grpH : rowH), 0) + footH + 4;
    const today = dn(o.today);

    const id = VQ.mount(el => {
      const W = width(el, o.minW || 480);
      const showVar = o.variance !== false;
      const labelW = o.labelW || VQ.clamp(Math.round(W * .24), 150, 290);
      const varW = showVar ? 50 : 0;
      const x0 = labelW + varW + 10, x1 = W - 16;
      /* date range */
      let from, to;
      if (o.range) { from = dn(o.range.from); to = dn(o.range.to); }
      else {
        const all = [];
        o.rows.forEach(r => [r.blStart, r.blFinish, r.fcStart, r.fcFinish].forEach(v => { if (v) all.push(dn(v)); }));
        ms.forEach(m => { all.push(dn(m.date)); if (m.baseline) all.push(dn(m.baseline)); });
        if (today != null) all.push(today);
        from = Math.min(...all); to = Math.max(...all) + 1;
        const padD = Math.max(2, Math.round((to - from) * .03)); from -= padD; to += padD;
      }
      const ppd = (x1 - x0) / Math.max(1, to - from);
      const X = n => x0 + (n - from) * ppd;
      const top = axisH + msH, bottom = H - footH - 4;
      const mk = 'vz' + (++uid);
      let g = `<defs>${arrowDef(mk + 'g', 'var(--text-2)')}${arrowDef(mk + 'r', 'var(--crit)')}
        <pattern id="${mk}h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="2" height="5" fill="var(--crit)" opacity=".35"/></pattern></defs>`;

      /* header backgrounds and column titles */
      g += `<rect x="0" y="0" width="${W}" height="${axisH}" fill="var(--bg)"/>`;
      g += `<text class="vz-colh" x="10" y="${axisH - 10}">${esc(o.labelTitle || 'Activity')}</text>`;
      if (showVar) g += `<text class="vz-colh" x="${labelW + varW - 4}" y="${axisH - 10}" text-anchor="end" ${tip('Forecast finish minus baseline finish, in calendar days')}>Var.</text>`;

      /* Sundays shaded when days are wide enough to see */
      if (ppd >= 8) {
        for (let n = Math.ceil(from); n < to; n++) {
          if (wday(n) === 0) g += `<rect x="${X(n)}" y="${axisH}" width="${ppd}" height="${bottom - axisH}" fill="var(--line-2)" opacity=".7"/>`;
        }
      }

      /* time axis: two tiers + hairline grid through the rows */
      const tk = timeTicks(from, to, ppd);
      tk.minor.forEach(t => {
        const x = X(t.n);
        if (x < x0 - .5 || x > x1) return;
        g += `<line x1="${x}" x2="${x}" y1="${20}" y2="${bottom}" stroke="var(--grid)"/>`;
        g += `<text class="vz-ax" x="${x + 4}" y="${axisH - 9}">${esc(t.label)}</text>`;
      });
      tk.major.forEach((t, i) => {
        const x = X(t.n), next = tk.major[i + 1] ? X(tk.major[i + 1].n) : x1;
        if (i) g += `<line x1="${x}" x2="${x}" y1="0" y2="20" stroke="var(--axis)"/>`;
        /* 'Jan 2027' → 'Jan' → clipped, so a short last month never shows a stub */
        const room = next - x - 8;
        const lab = measure(t.label, 11, 700) <= room ? t.label : clip(t.label.split(' ')[0], room, 11, 700);
        if (lab) g += `<text class="vz-ax2" x="${x + 4}" y="14">${esc(lab)}</text>`;
      });
      g += `<line x1="0" x2="${W}" y1="${axisH}" y2="${axisH}" stroke="var(--axis)"/>`;
      g += `<line x1="${x0 - 6}" x2="${x0 - 6}" y1="0" y2="${bottom}" stroke="var(--line)"/>`;

      /* milestone band: diamonds on one line; each label goes beside its diamond if free,
         else on the second line under it, else clipped to the free gap (full text in the tooltip) */
      if (msH) {
        const my = axisH + 13, my2 = axisH + 31, taken = [];
        g += `<rect x="0" y="${axisH}" width="${W}" height="${msH}" fill="var(--card)"/>`;
        g += `<line x1="0" x2="${W}" y1="${axisH + msH}" y2="${axisH + msH}" stroke="var(--line)"/>`;
        g += `<text class="vz-grp" x="10" y="${axisH + msH / 2 + 4}">MILESTONES</text>`;
        const sorted = ms.map(m => ({ ...m, n: dn(m.date), b: m.baseline ? dn(m.baseline) : null })).sort((a, b) => a.n - b.n);
        /* obstacles: every diamond and every baseline → forecast connector */
        sorted.forEach(m => {
          taken.push({ x: X(m.n + .5) - 8, y: my - 8, w: 16, h: 16 });
          if (m.b != null && m.b !== m.n) {
            const a = X(Math.min(m.b, m.n) + .5), b = X(Math.max(m.b, m.n) + .5);
            taken.push({ x: a - 6, y: my - 6, w: b - a + 12, h: 12 });
          }
        });
        const isLate = m => m.status === 'late' || m.status === 'risk' || m.status === 'crit';
        /* labels are placed late-first so the milestone that matters always gets its name */
        const labs = new Map();
        [...sorted].sort((p, q) => isLate(q) - isLate(p) || p.n - q.n).forEach(m => {
          const x = X(m.n + .5);
          const full = m.short || m.name, wT = measure(full, 11, 600);
          const free = bx => bx.x >= x0 - 2 && bx.x + bx.w <= W - 4 && !taken.some(t => hit(t, bx, 3));
          const cands = [
            { x: x + 11, y: my - 7, w: wT, h: 14, ly: my },
            { x: x - 11 - wT, y: my - 7, w: wT, h: 14, ly: my },
            { x: x - 6, y: my2 - 7, w: wT, h: 14, ly: my2 },
            { x: x + 6 - wT, y: my2 - 7, w: wT, h: 14, ly: my2 },
          ];
          let lab = cands.find(free);
          if (lab) lab = { ...lab, t: full };
          else {
            /* squeeze onto line two between its neighbours */
            const line2 = taken.filter(t => t.y < my2 + 7 && t.y + t.h > my2 - 7);
            const from = Math.max(x - 6, ...line2.filter(t => t.x < x).map(t => t.x + t.w + 8));
            const stop = Math.min(W - 4, ...line2.filter(t => t.x >= from).map(t => t.x - 8));
            const t = from < x + 24 ? clip(full, stop - from, 11, 600) : '';
            if (t) lab = { x: from, y: my2 - 7, w: measure(t, 11, 600), h: 14, ly: my2, t };
          }
          if (lab) { taken.push(lab); labs.set(m, lab); }
        });
        let msBase = '', msTop = '';
        sorted.forEach(m => {
          const x = X(m.n + .5), late = isLate(m);
          const fill = m.status === 'done' ? 'var(--good)' : late ? 'var(--crit)' : m.status === 'watch' ? 'var(--warn)' : 'var(--vz-ref)';
          if (o.milestoneLines) g += `<line x1="${x}" x2="${x}" y1="${axisH + msH}" y2="${bottom}" stroke="${fill}" stroke-dasharray="2 3" opacity=".45"/>`;
          const slip = m.b != null ? m.n - m.b : 0;
          const tp = `<div class='th'>Milestone</div><b>${esc(m.name)}</b><br>Forecast ${fd(m.n, true)}` +
            (m.b != null ? `<br>Baseline ${fd(m.b, true)} · ${sgn(slip, 'd')}` : '');
          /* baselines go in a lower layer so a forecast diamond is never hidden under another baseline */
          if (m.b != null && m.b !== m.n) {
            const bx = X(m.b + .5);
            msBase += `<g ${tip(tp)}><line x1="${bx}" x2="${x}" y1="${my}" y2="${my}" stroke="${fill}" stroke-width="1.2" stroke-dasharray="3 2"/>` +
              `${diamond(bx, my, 5, 'var(--card)', 'var(--text-2)')}</g>`;
          }
          msTop += `<g class="vz-ms ${clickable(m) ? 'click' : ''}" ${attrs(m)} ${tip(tp)}>${diamond(x, my, 7, fill)}`;
          const lab = labs.get(m);
          if (lab) msTop += `<text class="vz-msl" x="${lab.x}" y="${lab.ly + 4}" ${halo} ${late ? 'style="fill:var(--crit-ink)"' : ''}>${esc(lab.t)}</text>`;
          msTop += '</g>';
        });
        g += msBase + msTop;
      }

      /* rows */
      const pos = {}; let y = top, rowsSvg = '';
      list.forEach(l => {
        if (l.hdr) {
          const s = Math.min(...l.kids.map(r => dn(r.fcStart || r.blStart))), f = Math.max(...l.kids.map(r => dn(r.fcFinish || r.blFinish))) + 1;
          rowsSvg += `<g class="vz-grph"><rect x="0" y="${y}" width="${W}" height="${grpH}" fill="var(--bg)"/>`;
          rowsSvg += `<text class="vz-grp" x="10" y="${y + grpH / 2 + 4}">${esc(clip(String(l.name).toUpperCase(), labelW + varW - 16, 10.5, 700))}</text>`;
          /* summary bracket spanning the group's forecast window */
          const sx = X(s), fx = X(f), cy = y + grpH / 2;
          rowsSvg += `<path d="M${sx},${cy - 3}H${fx}V${cy + 5}L${fx - 5},${cy + 1}H${sx + 5}L${sx},${cy + 5}Z" fill="var(--vz-ref)" opacity=".85"/></g>`;
          y += grpH; return;
        }
        const r = l.r;
        const bs = dn(r.blStart), bf = dn(r.blFinish), fs = dn(r.fcStart || r.blStart), ff = dn(r.fcFinish || r.blFinish);
        const crit = !!r.critical;
        const done = r.status === 'done' || r.pct >= 100;
        const color = r.tone ? toneC(r.tone) : crit ? 'var(--crit)' : 'var(--s1)';
        const tint = r.tone ? 'var(--card)' : crit ? 'var(--crit-bg)' : 'var(--blue-100)';
        const vari = (bf != null && ff != null) ? ff - bf : null;
        const isMs = r.milestone || (fs === ff && r.milestone !== false && r.blStart === r.blFinish);
        const tp = `<div class='th'>${esc(r.id || '')}${r.group ? ' · ' + esc(r.group) : ''}</div><b>${esc(r.name)}</b>` +
          (bs != null ? `<br>Baseline ${fd(bs)} → ${fd(bf)}` : '') + `<br>Forecast ${fd(fs)} → ${fd(ff)}` +
          (vari != null ? ` · <b>${sgn(vari, 'd')}</b>` : '') + (r.pct != null ? `<br>${tf(r.pct)}% complete` : '') +
          (r.status ? ` · ${esc(r.status)}` : '') + (crit ? '<br>On the critical path' : '') + (r.note ? `<br>${esc(r.note)}` : '');
        rowsSvg += `<g class="vz-row ${clickable(r) ? 'click' : ''} ${o.selected && o.selected === r.id ? 'sel' : ''}" ${attrs(r)} ${tip(tp)}>`;
        rowsSvg += `<rect class="vz-bg" x="0" y="${y}" width="${W}" height="${rowH}"/>`;
        rowsSvg += `<line x1="0" x2="${W}" y1="${y + rowH}" y2="${y + rowH}" stroke="var(--line-2)"/>`;
        if (crit) rowsSvg += `<rect x="0" y="${y + 4}" width="3" height="${rowH - 8}" rx="1.5" fill="var(--crit)"/>`;
        const nm = clip(r.name, labelW - 22, 12, crit ? 600 : 500);
        rowsSvg += `<text class="vz-rl ${crit ? 'crit' : ''}" x="12" y="${y + rowH / 2 + 4}">${esc(nm)}</text>`;
        if (showVar && vari != null) {
          const vc = vari > 0 ? (crit ? 'var(--crit-ink)' : 'var(--warn-ink)') : vari < 0 ? 'var(--good-ink)' : 'var(--muted)';
          rowsSvg += `<text class="vz-var" x="${labelW + varW - 4}" y="${y + rowH / 2 + 4}" text-anchor="end" style="fill:${vc}">${vari === 0 ? '0 d' : sgn(vari, 'd')}</text>`;
        }
        const by = y + 5, bh = rowH - 15;
        if (isMs) {
          if (bs != null && bs !== fs) rowsSvg += diamond(X(bs + .5), y + rowH / 2, 5, 'var(--card)', 'var(--text-2)');
          rowsSvg += diamond(X(fs + .5), y + rowH / 2, 7, color);
          pos[r.id] = { s: X(fs + .5) - 7, f: X(fs + .5) + 7, y: y + rowH / 2, top: y + rowH / 2 - 7, bot: y + rowH / 2 + 7, crit };
        } else {
          /* baseline: thin grey bar under the forecast bar */
          if (bs != null) rowsSvg += rrect(X(bs), y + rowH - 8, X(bf + 1) - X(bs), 3.5, 1.5, 'var(--axis)');
          /* slip beyond baseline finish is hatched so the late portion reads at a glance */
          const bw = Math.max(3, X(ff + 1) - X(fs));
          rowsSvg += rrect(X(fs), by, bw, bh, 3, tint, `stroke="${color}" stroke-width="1"`);
          if (r.pct > 0) rowsSvg += rrect(X(fs), by, Math.max(3, bw * Math.min(100, r.pct) / 100), bh, 3, color);
          if (vari > 0 && bf != null && !done) {
            const hx = Math.max(X(fs), X(bf + 1));
            rowsSvg += `<rect x="${hx}" y="${by}" width="${Math.max(0, X(ff + 1) - hx)}" height="${bh}" fill="url(#${mk}h)" pointer-events="none"/>`;
          }
          pos[r.id] = { s: X(fs), f: X(fs) + bw, y: by + bh / 2, top: by, bot: by + bh, crit };
        }
        rowsSvg += '</g>';
        y += rowH;
      });
      g += rowsSvg;

      /* finish-to-start dependency connectors */
      (o.links || []).forEach(([a, b]) => {
        const A = pos[a], B = pos[b];
        if (!A || !B) return;
        const red = A.crit && B.crit, col = red ? 'var(--crit)' : 'var(--text-2)';
        const down = B.y > A.y;
        let d;
        if (B.s >= A.f + 2) {
          /* successor starts after: run right, then drop onto the top (or bottom) of its bar */
          const xe = Math.max(A.f + 6, B.s + 5);
          d = `M${A.f},${A.y}H${xe}V${down ? B.top - 1 : B.bot + 1}`;
        } else {
          /* overlapping dates: elbow around through the gap between rows */
          const mid = down ? B.top - 4 : B.bot + 4;
          d = `M${A.f},${A.y}h6V${mid}H${B.s - 8}V${B.y}H${B.s - 1}`;
        }
        g += `<path class="vz-link ${red ? 'crit' : ''}" d="${d}" fill="none" stroke="${col}" stroke-width="${red ? 1.6 : 1.1}"` +
          ` opacity="${red ? .95 : .7}" marker-end="url(#${mk}${red ? 'r' : 'g'})"/>`;
      });

      /* today line with its label in the footer (keeps the axis labels clear) */
      if (today != null && today >= from && today <= to) {
        const tx = X(today + (o.todayFrac ?? .4));
        const lab = o.todayLabel || `Today · ${fd(today)}`;
        const lw = measure(lab, 10.5, 700) + 14;
        const lx = VQ.clamp(tx - lw / 2, x0, x1 - lw);
        g += `<line x1="${tx}" x2="${tx}" y1="${axisH}" y2="${bottom + 4}" stroke="var(--crit)" stroke-width="1.5"/>`;
        g += `<rect x="${lx}" y="${bottom + 4}" width="${lw}" height="17" rx="8.5" fill="var(--crit)"/>`;
        g += `<text class="vz-today" x="${lx + lw / 2}" y="${bottom + 16}" text-anchor="middle">${esc(lab)}</text>`;
      }
      el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${g}</svg>`;
    });

    const anyCrit = o.rows.some(r => r.critical);
    const leg = [
      { name: 'Complete', kind: 'bar', color: 'var(--s1)', tip: 'The solid part of a bar is work complete' },
      { name: 'Remaining (forecast)', kind: 'tint', color: 'var(--s1)', tip: 'The tinted part of a bar is forecast work still to do' },
      anyCrit && { name: 'Critical path', kind: 'bar', color: 'var(--crit)' },
      { name: 'Baseline', kind: 'thin', color: 'var(--axis)' },
      anyCrit && { name: 'Late vs baseline', kind: 'hatch', color: 'var(--crit)' },
      (o.links || []).length && { name: 'Finish-to-start link', kind: 'arrow', color: 'var(--text-2)' },
      (ms.length || o.rows.some(r => r.milestone)) && { name: 'Milestone', kind: 'diamond', color: 'var(--vz-ref)' },
      today != null && { name: 'Today', kind: 'vline', color: 'var(--crit)' },
    ].filter(Boolean);
    const chart = `<div class="vz-scroll"><div class="chart vz-gantt" data-m="${id}" style="min-height:${H}px"></div></div>`;
    return `<div class="vz">${o.legend === false ? '' : legend(leg)}${chart}</div>`;
  }

  /* =========================================================
     2. S-CURVE (cumulative %)
     ========================================================= */
  function scurve(o) {
    const N = o.names || {};
    const series = [
      { k: 'planned', name: N.planned || 'Planned (baseline)', color: o.colors?.planned || 'var(--s1)' },
      { k: 'actual', name: N.actual || 'Actual', color: o.colors?.actual || 'var(--s2)' },
      { k: 'forecast', name: N.forecast || 'Forecast if nothing changes', color: o.colors?.forecast || 'var(--s2)', dash: true },
      { k: 'recovery', name: N.recovery || 'Forecast with recovery actions', color: o.colors?.recovery || 'var(--s3)', dash: true },
    ].filter(s => o[s.k]).map(s => ({ ...s, data: o[s.k] }));
    const H = o.h || 240, n = o.labels.length;

    const id = VQ.mount(el => {
      const W = width(el, 300);
      const yMin = o.yMin ?? 0, yMax = o.yMax ?? 100;
      const pl = 40, pr = o.endLabels === false ? 14 : 44, pt = 14, pb = 24;
      const X = i => pl + (W - pl - pr) * (n === 1 ? .5 : i / (n - 1));
      const Y = v => pt + (H - pt - pb) * (1 - (v - yMin) / (yMax - yMin));
      const unit = o.unit ?? '%';
      let g = '';
      for (let i = 0; i <= (o.yTicks || 4); i++) {
        const t = yMin + (yMax - yMin) * i / (o.yTicks || 4);
        g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(--grid)"/>`;
        g += `<text x="${pl - 7}" y="${Y(t) + 3.5}" text-anchor="end">${tf(t)}${unit === '%' ? '%' : ''}</text>`;
      }
      const every = Math.ceil(n / Math.max(2, Math.floor((W - pl - pr) / 64)));
      o.labels.forEach((l, i) => { if (i % every === 0) g += `<text x="${X(i)}" y="${H - 6}" text-anchor="middle">${esc(l)}</text>`; });
      /* recovery range band (between lo and hi curves) */
      if (o.band) {
        const pts = []; o.band.hi.forEach((v, i) => { if (v != null) pts.push([X(i), Y(v)]); });
        const lo = []; o.band.lo.forEach((v, i) => { if (v != null) lo.push([X(i), Y(v)]); });
        if (pts.length && lo.length) {
          const d = 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(',')).join('L') + 'L' + lo.reverse().map(p => p.map(v => v.toFixed(1)).join(',')).join('L') + 'Z';
          g += `<path d="${d}" fill="${o.band.color || 'var(--s3)'}" opacity=".13" ${tip(esc(o.band.label || 'Recovery range'))}/>`;
        }
      }
      /* as-of shading: everything after the as-of point is a forecast */
      if (o.asOf != null && o.asOf < n - 1) {
        g += `<rect x="${X(o.asOf)}" y="${pt}" width="${X(n - 1) - X(o.asOf)}" height="${H - pt - pb}" fill="var(--line-2)" opacity=".55"/>`;
      }
      series.forEach(s => {
        const pts = s.data.map((v, i) => v == null ? null : [X(i), Y(v)]).filter(Boolean);
        if (!pts.length) return;
        const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
        if (s.k === 'actual') g += `<path d="${d}L${pts[pts.length - 1][0]},${Y(yMin)}L${pts[0][0]},${Y(yMin)}Z" fill="${s.color}" opacity=".08"/>`;
        g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" ${s.dash ? 'stroke-dasharray="5 4"' : ''}/>`;
      });
      /* end labels, nudged apart so they never overlap */
      if (o.endLabels !== false) {
        const ends = series.map(s => {
          const i = s.data.map((v, k) => v == null ? -1 : k).filter(k => k >= 0).pop();
          return i == null ? null : { s, i, y: Y(s.data[i]), v: s.data[i] };
        }).filter(Boolean);
        ends.filter(e => e.i === n - 1).sort((a, b) => a.y - b.y)
          .forEach((e, k, arr) => { e.ly = k && e.y - arr[k - 1].ly < 13 ? arr[k - 1].ly + 13 : e.y; });
        ends.forEach(e => {
          g += `<circle cx="${X(e.i)}" cy="${e.y}" r="3.5" fill="${e.s.color}" stroke="var(--card)" stroke-width="1.5"/>`;
          if (e.ly != null) g += `<text class="dl" x="${X(e.i) + 7}" y="${e.ly + 4}" style="fill:${e.s.color}">${tf(e.v)}${unit === '%' ? '%' : ''}</text>`;
        });
      }
      /* as-of marker: vertical line, label, and the planned-vs-actual gap */
      if (o.asOf != null) {
        const ax = X(o.asOf);
        const pv = o.planned?.[o.asOf], av = o.actual?.[o.asOf];
        g += `<line x1="${ax}" x2="${ax}" y1="${pt}" y2="${H - pb}" stroke="var(--ink)" stroke-width="1.2" opacity=".6"/>`;
        const lab = o.asOfLabel || `As of ${o.labels[o.asOf]}`;
        const right = o.asOf < n * .62;
        g += `<text class="dl" x="${ax + (right ? 6 : -6)}" y="${pt + 10}" text-anchor="${right ? 'start' : 'end'}" ${halo}>${esc(lab)}</text>`;
        if (pv != null && av != null) {
          const gap = av - pv;
          g += `<line x1="${ax}" x2="${ax}" y1="${Y(pv)}" y2="${Y(av)}" stroke="${gap < 0 ? 'var(--crit)' : 'var(--good)'}" stroke-width="3" opacity=".8"/>`;
          g += `<circle cx="${ax}" cy="${Y(pv)}" r="4" fill="var(--card)" stroke="${series[0].color}" stroke-width="2"/>`;
          g += `<circle cx="${ax}" cy="${Y(av)}" r="4.5" fill="var(--card)" stroke="var(--crit)" stroke-width="2.5"/>`;
          const gl = `${sgn(gap, unit === '%' ? 'pts' : unit)} vs plan`;
          const gc = gap < 0 ? 'var(--crit-ink)' : 'var(--good-ink)';
          g += `<text class="dl" x="${ax - 8}" y="${Math.min(Y(pv), Y(av)) - 10}" text-anchor="end" style="fill:${gc}" ${halo}>${esc(gl)}</text>`;
        }
      }
      g += hoverLayer(series, pt, H - pb);
      el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" data-hover="1">${g}` +
        `<rect x="${pl}" y="${pt}" width="${W - pl - pr}" height="${H - pt - pb}" fill="transparent" data-hover="1"/></svg>`;
      crosshair(el.firstChild, W, n, X, Y, series, i => o.labels[i], v => tf(v) + (unit === '%' ? '%' : ' ' + unit), o.asOf);
    });
    const leg = series.map(s => ({ name: s.name, color: s.color, kind: s.dash ? 'dash' : 'line' }));
    if (o.band) leg.push({ name: o.band.label || 'Recovery range', kind: 'band', color: o.band.color || 'var(--s3)' });
    return `<div class="vz">${o.legend === false ? '' : legend(leg)}<div class="chart" data-m="${id}" style="min-height:${H}px"></div></div>`;
  }

  /* hidden crosshair group shown by crosshair() on hover */
  const hoverLayer = (series, y0, y1) => `<g class="xh" style="display:none"><line y1="${y0}" y2="${y1}" stroke="var(--axis)"/>` +
    series.map(s => `<circle r="4" fill="${s.color}" stroke="#fff" stroke-width="2"/>`).join('') + '</g>';

  /* shared hover crosshair for line-type charts (s-curve, evm) */
  function crosshair(svg, W, n, X, Y, series, labelOf, fmtV, asOf) {
    const xh = svg.querySelector('.xh'), dots = xh.querySelectorAll('circle'), ln = xh.querySelector('line');
    svg.onmousemove = e => {
      const r = svg.getBoundingClientRect(), k = r.width / W || 1;
      const step = (X(1) - X(0)) || 1;
      const i = VQ.clamp(Math.round(((e.clientX - r.left) / k - X(0)) / step), 0, n - 1);
      xh.style.display = ''; ln.setAttribute('x1', X(i)); ln.setAttribute('x2', X(i));
      series.forEach((s, j) => {
        const v = s.data[i];
        dots[j].style.display = v == null ? 'none' : '';
        if (v != null) { dots[j].setAttribute('cx', X(i)); dots[j].setAttribute('cy', Y(v)); }
      });
      const head = `<div class="th">${esc(labelOf(i))}${asOf != null ? (i <= asOf ? ' · recorded' : ' · forecast (Estimated)') : ''}</div>`;
      VQ.tip.show(head + series.filter(s => s.data[i] != null).map(s =>
        `<div class="tr"><i style="background:${s.color}"></i><b>${esc(fmtV(s.data[i]))}</b><span>${esc(s.name)}</span></div>`).join(''), e.clientX, e.clientY);
    };
    svg.onmouseleave = () => { xh.style.display = 'none'; VQ.tip.hide(); };
  }

  /* =========================================================
     3. EARNED VALUE (PV / EV / AC + EAC forecast)
     ========================================================= */
  function evm(o) {
    const H = o.h || 260, n = o.labels.length, unit = o.unit || '₹ cr';
    const series = [
      { k: 'pv', name: 'PV · planned value', color: 'var(--s1)' },
      { k: 'ev', name: 'EV · earned value', color: 'var(--s3)' },
      { k: 'ac', name: 'AC · actual cost (Confirmed, certified)', color: 'var(--s2)', confirmed: true },
      { k: 'evf', name: 'EV forecast (Estimated)', color: 'var(--s3)', dash: true, est: true },
      { k: 'acf', name: 'Cost forecast to EAC (Estimated)', color: 'var(--s2)', dash: true, est: true },
    ].filter(s => o[s.k]).map(s => ({ ...s, data: o[s.k] }));

    const id = VQ.mount(el => {
      const W = width(el, 320);
      const all = series.flatMap(s => s.data.filter(v => v != null)).concat([o.bac || 0, o.eac || 0]);
      const yMax = o.yMax ?? niceMax(Math.max(...all) * 1.04);
      const pl = 12 + Math.max(26, tf(yMax).length * 6.4) + 14, pr = 92, pt = 20, pb = 24;
      const X = i => pl + (W - pl - pr) * (i / Math.max(1, n - 1));
      const Y = v => pt + (H - pt - pb) * (1 - v / yMax);
      let g = '';
      for (let i = 0; i <= 4; i++) {
        const t = yMax * i / 4;
        g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(--grid)"/><text x="${pl - 7}" y="${Y(t) + 3.5}" text-anchor="end">${tf(t)}</text>`;
      }
      g += `<text class="ttl" transform="translate(11,${(H - pb + pt) / 2}) rotate(-90)" text-anchor="middle">${esc(unit)}</text>`;
      const every = Math.ceil(n / Math.max(2, Math.floor((W - pl - pr) / 58)));
      o.labels.forEach((l, i) => {
        if (i % every === 0 || i === n - 1 && (n - 1) % every > every / 2) g += `<text x="${X(i)}" y="${H - 6}" text-anchor="middle">${esc(l)}</text>`;
      });
      /* estimated region after today */
      if (o.today != null) {
        const tx = X(o.today);
        g += `<rect x="${tx}" y="${pt}" width="${X(n - 1) - tx}" height="${H - pt - pb}" fill="url(#vzest${id})"/>`;
        g += `<defs><pattern id="vzest${id}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">` +
          `<rect width="7" height="7" fill="var(--line-2)" opacity=".6"/><rect width="1.4" height="7" fill="var(--axis)" opacity=".35"/></pattern></defs>`;
        g += `<line x1="${tx}" x2="${tx}" y1="${pt - 6}" y2="${H - pb}" stroke="var(--ink)" stroke-width="1.2" opacity=".6"/>`;
        g += `<text class="vz-zone" x="${tx - 6}" y="${pt - 7}" text-anchor="end">CONFIRMED</text><text class="vz-zone est" x="${tx + 6}" y="${pt - 7}">ESTIMATED</text>`;
        g += `<text class="dl" x="${tx + 6}" y="${H - pb - 6}" ${halo}>${esc(o.todayLabel || 'Today')}</text>`;
      }
      /* BAC reference */
      if (o.bac) g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(o.bac)}" y2="${Y(o.bac)}" stroke="var(--vz-ref)" stroke-dasharray="2 3" stroke-width="1.2"/>`;
      series.forEach(s => {
        const pts = s.data.map((v, i) => v == null ? null : [X(i), Y(v)]).filter(Boolean);
        if (!pts.length) return;
        const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
        g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" ${s.dash ? 'stroke-dasharray="5 4"' : ''}/>`;
      });
      /* right-hand labels: BAC and EAC, nudged apart */
      const tags = [];
      if (o.bac) tags.push({ y: Y(o.bac), t: `BAC ${tf(o.bac)}`, c: 'var(--vz-ref)' });
      if (o.eac) tags.push({ y: Y(o.eac), t: `EAC ${tf(o.eac)}`, sub: 'Estimated', c: 'var(--s2)' });
      tags.sort((a, b) => a.y - b.y).forEach((t, k, arr) => { t.ly = k && t.y - arr[k - 1].ly < 26 ? arr[k - 1].ly + 26 : t.y; });
      tags.forEach(t => {
        g += `<circle cx="${X(n - 1)}" cy="${t.y}" r="3.5" fill="${t.c}" stroke="var(--card)" stroke-width="1.5"/>`;
        g += `<text class="dl" x="${W - pr + 8}" y="${t.ly + 1}" style="fill:${t.c}">${esc(t.t)}</text>`;
        g += `<text x="${W - pr + 8}" y="${t.ly + 13}">${esc(t.sub || unit)}</text>`;
      });
      /* today readout: SPI / CPI at the as-of month */
      if (o.readout) {
        const items = [['SPI', o.readout.spi], ['CPI', o.readout.cpi]].filter(r => r[1] != null);
        const rx = pl + 10, ry = pt + 8;
        let x = rx + 8, parts = '';
        items.forEach(([k, v]) => {
          const c = v < .95 ? 'var(--crit-ink)' : v < 1 ? 'var(--warn-ink)' : 'var(--good-ink)';
          parts += `<text class="vz-rk" x="${x}" y="${ry + 14}">${k}</text>`; x += measure(k, 11, 600) + 5;
          parts += `<text class="vz-ro" x="${x}" y="${ry + 14}" style="fill:${c}">${v.toFixed(2)}</text>`; x += measure(v.toFixed(2), 12, 800) + 14;
        });
        const lbl = o.readout.label || 'At ' + (o.todayLabel || 'today');
        const bw = x - rx - 6 + measure(lbl, 10.5) + 8;
        g += `<rect x="${rx}" y="${ry}" width="${bw}" height="22" rx="6" fill="var(--card)" stroke="var(--line)"/>${parts}`;
        g += `<text x="${x - 4}" y="${ry + 14}">${esc(lbl)}</text>`;
      }
      g += hoverLayer(series, pt, H - pb);
      el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" data-hover="1">${g}` +
        `<rect x="${pl}" y="${pt}" width="${W - pl - pr}" height="${H - pt - pb}" fill="transparent" data-hover="1"/></svg>`;
      const money = v => unit === '₹ cr' ? `₹${tf(v)} cr` : `${tf(v)} ${unit}`;
      crosshair(el.firstChild, W, n, X, Y, series, i => o.labels[i], money, o.today);
    });
    const leg = series.map(s => ({ name: s.name, color: s.color, kind: s.dash ? 'dash' : 'line' }));
    if (o.today != null) leg.push({ name: 'Estimated period', kind: 'hatch', color: 'var(--axis)' });
    if (o.bac) leg.push({ name: 'BAC', kind: 'dash', color: 'var(--vz-ref)' });
    return `<div class="vz">${o.legend === false ? '' : legend(leg)}<div class="chart" data-m="${id}" style="min-height:${H}px"></div></div>`;
  }

  /* =========================================================
     4. DEPENDENCY DAG (left → right layers)
     ========================================================= */
  function dag(o) {
    const nodeW0 = o.nodeW || 178, nodeH = o.nodeH || (o.nodes.some(n => n.sub) ? 62 : 46), gapY = o.gapY ?? 18, padX = 14, padY = 14;
    const byId = new Map(o.nodes.map(n => [n.id, n]));
    const edges = (o.edges || []).filter(e => byId.has(e.from) && byId.has(e.to) && e.from !== e.to);

    /* --- layering: longest path from the sources (cycle-safe) --- */
    const preds = new Map(o.nodes.map(n => [n.id, []])), succs = new Map(o.nodes.map(n => [n.id, []]));
    edges.forEach(e => { preds.get(e.to).push(e.from); succs.get(e.from).push(e.to); });
    const layer = new Map(), visiting = new Set();
    const L = id => {
      if (layer.has(id)) return layer.get(id);
      const nd = byId.get(id);
      if (nd.layer != null) { layer.set(id, nd.layer); return nd.layer; }
      if (visiting.has(id)) return 0;
      visiting.add(id);
      const v = Math.max(-1, ...preds.get(id).map(L)) + 1;
      visiting.delete(id); layer.set(id, v); return v;
    };
    o.nodes.forEach(n => L(n.id));
    const nL = Math.max(...layer.values()) + 1;

    /* --- dummy nodes so long edges route around real nodes --- */
    const V = new Map(); /* id -> {id, layer, h, real} */
    o.nodes.forEach(n => V.set(n.id, { id: n.id, layer: layer.get(n.id), h: nodeH, real: true }));
    const chains = edges.map((e, k) => {
      const a = layer.get(e.from), b = layer.get(e.to);
      const ids = [e.from];
      if (b > a + 1) for (let l = a + 1; l < b; l++) { const did = `_d${k}_${l}`; V.set(did, { id: did, layer: l, h: 8, real: false }); ids.push(did); }
      ids.push(e.to);
      return ids;
    });
    const up = new Map([...V.keys()].map(k => [k, []])), dn2 = new Map([...V.keys()].map(k => [k, []]));
    chains.forEach(c => {
      for (let i = 0; i < c.length - 1; i++) {
        const a = V.get(c[i]), b = V.get(c[i + 1]);
        if (b.layer > a.layer) { dn2.get(a.id).push(b.id); up.get(b.id).push(a.id); }
      }
    });
    const layers = Array.from({ length: nL }, () => []);
    o.nodes.forEach(n => layers[layer.get(n.id)].push(n.id));
    [...V.values()].filter(v => !v.real).forEach(v => layers[v.layer].push(v.id));

    /* --- crossing reduction: barycentre sweeps down and up --- */
    const idx = new Map();
    const reindex = () => layers.forEach(l => l.forEach((id, i) => idx.set(id, i)));
    reindex();
    for (let it = 0; it < 12; it++) {
      const sweep = (li, nb) => {
        const bc = new Map(layers[li].map(id => { const ns = nb.get(id); return [id, ns.length ? ns.reduce((a, x) => a + idx.get(x), 0) / ns.length : idx.get(id)]; }));
        layers[li].sort((a, b) => bc.get(a) - bc.get(b) || idx.get(a) - idx.get(b));
        layers[li].forEach((id, i) => idx.set(id, i));
      };
      if (it % 2 === 0) for (let li = 1; li < nL; li++) sweep(li, up);
      else for (let li = nL - 2; li >= 0; li--) sweep(li, dn2);
    }

    /* --- vertical placement: pull nodes toward neighbours, keep order and spacing --- */
    const Yc = new Map();
    layers.forEach(l => {
      let y = 0;
      l.forEach(id => { const h = V.get(id).h; Yc.set(id, y + h / 2); y += h + gapY; });
      const off = (y - gapY) / 2;
      l.forEach(id => Yc.set(id, Yc.get(id) - off));
    });
    const place = (l, desired) => {
      /* one pass top-down enforces the minimum spacing in the fixed order */
      const y = l.map((id, i) => desired[i]);
      for (let i = 1; i < l.length; i++) { const min = y[i - 1] + (V.get(l[i - 1]).h + V.get(l[i]).h) / 2 + gapY; if (y[i] < min) y[i] = min; }
      /* re-centre on the desired mean so the layer does not drift */
      const shift = desired.reduce((a, v) => a + v, 0) / l.length - y.reduce((a, v) => a + v, 0) / l.length;
      l.forEach((id, i) => Yc.set(id, y[i] + shift));
    };
    for (let it = 0; it < 8; it++) {
      const fwd = it % 2 === 0;
      const order = fwd ? layers.map((_, i) => i) : layers.map((_, i) => nL - 1 - i);
      order.forEach(li => {
        const l = layers[li], nb = fwd ? up : dn2;
        const desired = l.map(id => {
          const ns = nb.get(id).concat(it > 3 ? (fwd ? dn2 : up).get(id) : []);
          return ns.length ? ns.reduce((a, x) => a + Yc.get(x), 0) / ns.length : Yc.get(id);
        });
        place(l, desired);
      });
    }
    let minY = Infinity, maxY = -Infinity;
    V.forEach(v => { minY = Math.min(minY, Yc.get(v.id) - v.h / 2); maxY = Math.max(maxY, Yc.get(v.id) + v.h / 2); });
    const H = Math.ceil(maxY - minY + padY * 2 + 4);
    V.forEach(v => Yc.set(v.id, Yc.get(v.id) - minY + padY));

    const id = VQ.mount(el => {
      const avail = width(el, 300);
      const minGap = o.minGapX || 44;
      /* narrow card: shrink the cards (down to 124px, labels wrap) before scrolling sideways */
      const nodeW = Math.max(Math.min(nodeW0, Math.floor((avail - padX * 2 - (nL - 1) * minGap) / nL)), o.minNodeW || 124);
      const gapX = nL > 1 ? VQ.clamp((avail - padX * 2 - nL * nodeW) / (nL - 1), minGap, o.maxGapX || 200) : 0;
      const Wt = nL * nodeW + (nL - 1) * gapX + padX * 2;
      const W = Math.max(Wt, avail), ox = (W - Wt) / 2 + padX;
      const XL = l => ox + l * (nodeW + gapX);
      const hl = new Set(o.highlight || []);
      const hlOn = hl.size > 0;
      const mk = 'vz' + (++uid);
      const color = n => n.color || o.types?.[n.type]?.color || (n.tone ? toneC(n.tone) : 'var(--s1)');
      let ge = '', gl = '', gn = '';
      const boxes = [];
      o.nodes.forEach(n => boxes.push({ x: XL(layer.get(n.id)), y: Yc.get(n.id) - nodeH / 2, w: nodeW, h: nodeH }));

      /* edges: smooth S-curves through dummy points, arrow at the target */
      edges.forEach((e, k) => {
        const c = chains[k];
        const pts = c.map((vid, i) => {
          const v = V.get(vid), x = XL(v.layer);
          if (i === 0) return [x + nodeW, Yc.get(vid)];
          if (i === c.length - 1) return [x - 2, Yc.get(vid)];
          return [x + nodeW / 2, Yc.get(vid)];
        });
        /* dummies are points in the middle of a column; extend straight through the column width */
        let d = `M${pts[0][0]},${pts[0][1]}`;
        for (let i = 1; i < pts.length; i++) {
          const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
          const inner = i < pts.length - 1;
          const tx = inner ? bx - nodeW / 2 : bx;
          const mx = (ax + tx) / 2;
          d += `C${mx},${ay} ${mx},${by} ${tx},${by}`;
          if (inner) d += `H${bx + nodeW / 2}`;
          pts[i].enter = tx;
        }
        const on = hlOn && hl.has(e.from) && hl.has(e.to);
        const dim = hlOn && !on;
        const col = on ? (o.highlightColor || 'var(--crit)') : e.tone ? toneC(e.tone) : 'var(--axis)';
        const marker = `url(#${mk}${on ? 'h' : e.tone ? e.tone : 'n'})`;
        ge += `<path class="vz-de ${on ? 'on' : ''} ${dim ? 'dim' : ''}" d="${d}" fill="none" stroke="${col}" stroke-width="${on ? 2.4 : 1.5}"` +
          ` marker-end="${marker}" ${e.dash ? 'stroke-dasharray="4 3"' : ''}/>`;
        /* edge label: midpoint of the first segment, else other points; skipped if it would collide */
        if (e.label) {
          const fs = 10, tw = measure(e.label, fs, 600) + 6;
          const seg0 = pts[0], seg1 = pts[1];
          const cands = [.5, .3, .7].map(t => {
            /* point on the cubic with horizontal tangents */
            const x0 = seg0[0], y0 = seg0[1], x1 = seg1.enter ?? seg1[0], y1 = seg1[1], mx = (x0 + x1) / 2;
            const u = 1 - t;
            return [u * u * u * x0 + 3 * u * u * t * mx + 3 * u * t * t * mx + t * t * t * x1, u * u * u * y0 + 3 * u * u * t * y0 + 3 * u * t * t * y1 + t * t * t * y1];
          });
          const pick = cands.map(([x, y]) => ({ x: x - tw / 2, y: y - 7, w: tw, h: 13 })).find(b => !boxes.some(o2 => hit(o2, b, 1)));
          if (pick) {
            boxes.push(pick);
            gl += `<g class="vz-del ${dim ? 'dim' : ''}"><rect x="${pick.x}" y="${pick.y}" width="${pick.w}" height="${pick.h}" rx="3" fill="var(--card)" stroke="${on ? col : 'var(--line)'}"/>` +
              `<text x="${pick.x + pick.w / 2}" y="${pick.y + 9.5}" text-anchor="middle" ${on ? `style="fill:${col}"` : ''}>${esc(e.label)}</text></g>`;
          }
        }
      });

      /* nodes: rounded cards with class icon, label and sub-line */
      o.nodes.forEach(n => {
        const x = XL(layer.get(n.id)), y = Yc.get(n.id) - nodeH / 2, c = color(n);
        const on = hl.has(n.id), dim = hlOn && !on;
        const crit = n.tone === 'crit' || n.tone === 'high';
        const t = o.types?.[n.type];
        const tp = `<div class='th'>${esc(t?.label || n.type || '')}</div><b>${esc(n.label)}</b>${n.sub ? '<br>' + esc(n.sub) : ''}${n.tip ? '<br>' + esc(n.tip) : ''}`;
        gn += `<g class="vz-dn ${clickable(n) ? 'click' : ''} ${on ? 'on' : ''} ${dim ? 'dim' : ''}" ${attrs(n)} ${tip(tp)}>`;
        const stroke = crit ? 'var(--crit)' : on ? c : 'var(--line)';
        gn += `<rect x="${x}" y="${y}" width="${nodeW}" height="${nodeH}" rx="8" fill="${crit ? 'var(--crit-bg)' : 'var(--card)'}"` +
          ` stroke="${stroke}" stroke-width="${on ? 2 : 1.2}"/>`;
        gn += `<rect x="${x}" y="${y + 6}" width="3.5" height="${nodeH - 12}" rx="1.75" fill="${c}"/>`;
        gn += `<circle cx="${x + 24}" cy="${y + nodeH / 2}" r="13" fill="${c}"/>${VQ.iconG(n.icon || t?.icon || 'hex', x + 24, y + nodeH / 2, 15, '#fff', 2.2)}`;
        const tw = nodeW - 50;
        /* label up to two lines; the sub-line may also take two lines when the label needs only one */
        const lines = wrap2(n.label, tw, 12, 700);
        const subs = !n.sub ? [] : lines.length === 1 && nodeH >= 56 ? wrap2(n.sub, tw, 10.5, 500) : [clip(n.sub, tw, 10.5, 500)];
        const blockH = lines.length * 14 + subs.length * 13;
        let ty = y + nodeH / 2 - blockH / 2 + 11;
        lines.forEach(t => { gn += `<text class="vz-dnl" x="${x + 44}" y="${ty}">${esc(t)}</text>`; ty += 14; });
        ty -= 1;
        subs.forEach(t => { gn += `<text class="vz-dns ${crit ? 'crit' : ''}" x="${x + 44}" y="${ty}">${esc(t)}</text>`; ty += 13; });
        gn += '</g>';
      });
      const defs = `<defs>${arrowDef(mk + 'n', 'var(--axis)')}${arrowDef(mk + 'h', o.highlightColor || 'var(--crit)')}` +
        `${Object.keys(TONE).map(t => arrowDef(mk + t, TONE[t])).join('')}</defs>`;
      el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" class="${hlOn ? 'vz-hl' : ''}">${defs}${ge}${gl}${gn}</svg>`;
    });
    const typesPresent = [...new Set(o.nodes.map(n => n.type).filter(Boolean))];
    const leg = o.types && o.legend !== false
      ? typesPresent.filter(t => o.types[t]).map(t => ({ name: o.types[t].label || t, kind: 'dot', color: o.types[t].color }))
      : [];
    if (o.highlight && o.highlightLabel) leg.push({ name: o.highlightLabel, kind: 'line', color: o.highlightColor || 'var(--crit)' });
    return `<div class="vz">${legend(leg)}<div class="vz-scroll"><div class="chart vz-dag" data-m="${id}" style="min-height:${H}px"></div></div></div>`;
  }

  /* =========================================================
     5. KNOWLEDGE GRAPH EXPLORER (focus + 1–2 hop rings)
     ========================================================= */
  const TAU = Math.PI * 2;
  const normA = (a, base) => { while (a < base) a += TAU; while (a >= base + TAU) a -= TAU; return a; };
  const circMean = list => { let s = 0, c = 0; list.forEach(a => { s += Math.sin(a); c += Math.cos(a); }); return Math.atan2(s, c); };
  /* push sorted angles apart to at least gap (circular), keeping their order */
  const relaxCircle = (a, gap) => {
    const n = a.length; if (n < 2) return a;
    gap = Math.min(gap, TAU / n * .985);
    for (let it = 0; it < 400; it++) {
      let moved = false;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        let d = a[j] - a[i]; if (j === 0) d += TAU;
        if (d < gap - 1e-4) { const p = (gap - d) / 2; a[i] -= p; a[j] += p; moved = true; }
      }
      if (!moved) break;
    }
    return a;
  };

  function kgraph(o) {
    const H = o.h || 600;
    const id = VQ.mount(el => drawKgraph(el, o, H));
    return `<div class="vz"><div class="vz-kg chart" data-m="${id}" style="min-height:${H + 34}px"></div></div>`;
  }

  function drawKgraph(el, o, H) {
    const W = width(el, 300);
    const byId = new Map(o.nodes.map(n => [n.id, n]));
    const show = n => n && (n.id === o.focus || !o.filterTypes || !o.filterTypes.length || o.filterTypes.includes(n.type));
    const E = (o.edges || []).map(e => Array.isArray(e) ? { from: e[0], rel: e[1], to: e[2] } : e)
      .filter(e => e.from !== e.to && show(byId.get(e.from)) && show(byId.get(e.to)));
    /* degree over the whole graph so node sizes do not change when you refocus */
    const deg = new Map();
    (o.edges || []).forEach(e => { const a = e.from ?? e[0], b = e.to ?? e[2]; deg.set(a, (deg.get(a) || 0) + 1); deg.set(b, (deg.get(b) || 0) + 1); });
    const adj = new Map();
    E.forEach(e => { [[e.from, e.to], [e.to, e.from]].forEach(([a, b]) => { if (!adj.has(a)) adj.set(a, new Set()); adj.get(a).add(b); }); });
    if (!byId.has(o.focus)) { el.innerHTML = `<div class="vz-empty">No entity selected.</div>`; return; }

    /* --- neighbourhood by BFS --- */
    const depth = o.depth === 1 ? 1 : 2;
    const hop = new Map([[o.focus, 0]]); let frontier = [o.focus];
    for (let d = 1; d <= depth; d++) {
      const next = [];
      frontier.forEach(a => (adj.get(a) || []).forEach(b => { if (!hop.has(b)) { hop.set(b, d); next.push(b); } }));
      frontier = next;
    }
    /* type order: as the classes first appear in the data (stable, deterministic) */
    const typeOrder = o.typeOrder || [...new Set(o.nodes.map(n => n.type))];
    const tRank = t => { const i = typeOrder.indexOf(t); return i < 0 ? 99 : i; };
    const dataIdx = new Map(o.nodes.map((n, i) => [n.id, i]));
    let ring1 = [...hop].filter(([, h]) => h === 1).map(([k]) => k).sort((a, b) => tRank(byId.get(a).type) - tRank(byId.get(b).type) || dataIdx.get(a) - dataIdx.get(b));
    let ring2 = [...hop].filter(([, h]) => h === 2).map(([k]) => k);
    const max2 = o.max2 || 40;
    let hidden2 = 0;
    if (ring2.length > max2) {
      ring2.sort((a, b) => (deg.get(b) || 0) - (deg.get(a) || 0) || dataIdx.get(a) - dataIdx.get(b));
      hidden2 = ring2.length - max2; ring2 = ring2.slice(0, max2);
    }
    const vis = new Set([o.focus, ...ring1, ...ring2]);
    const VE = E.filter(e => vis.has(e.from) && vis.has(e.to));
    const nbr = new Map([...vis].map(k => [k, new Set()]));
    VE.forEach(e => { nbr.get(e.from).add(e.to); nbr.get(e.to).add(e.from); });

    /* --- radial layout on ellipses --- */
    const cx = W / 2, cy = H / 2;
    const ax = W / 2 - Math.min(150, W * .13), ay = H / 2 - 46;
    const r1f = ring2.length ? .5 : .78;
    /* ring 1 is always evenly spaced; only its order changes. Ring 2 follows its ring-1 neighbours
       (circular barycentre), then ring 1 is re-ordered toward its children. Three rounds, no randomness. */
    const n1 = Math.max(1, ring1.length);
    const A0 = -Math.PI / 2 + Math.PI / n1;
    const base = A0 - Math.PI / n1;
    const ang = new Map();
    const spread1 = () => ring1.forEach((k, i) => ang.set(k, A0 + TAU * i / n1));
    spread1();
    for (let rep = 0; rep < 3; rep++) {
      const b2 = ring2.map(k => ({ k, a: normA(circMean([...nbr.get(k)].filter(x => hop.get(x) === 1).map(x => ang.get(x))), base) }));
      b2.sort((p, q) => p.a - q.a || dataIdx.get(p.k) - dataIdx.get(q.k));
      const want = b2.map(p => p.a);
      const a2 = relaxCircle([...want], ring2.length > 8 ? TAU / ring2.length * .8 : .42);
      const drift = circMean(a2.map((a, i) => a - want[i]));
      a2.forEach((a, i) => { a2[i] = a - drift; });
      b2.forEach((p, i) => ang.set(p.k, a2[i]));
      if (rep === 2 || !ring2.length) break;
      const b1 = ring1.map(k => {
        const kids = [...nbr.get(k)].filter(x => hop.get(x) === 2).map(x => ang.get(x));
        const own = ang.get(k);
        return { k, a: normA(kids.length ? circMean([own, ...kids]) : own, base), own };
      });
      b1.sort((p, q) => p.a - q.a || p.own - q.own);
      ring1 = b1.map(p => p.k);
      spread1();
    }
    const R = n => n.id === o.focus ? 24 : VQ.clamp(9 + 2.3 * Math.sqrt(deg.get(n.id) || 1), 11, 19);
    const P = new Map();
    P.set(o.focus, { x: cx, y: cy, r: 24, a: 0 });
    ring1.forEach(k => { const a = ang.get(k); P.set(k, { x: cx + ax * r1f * Math.cos(a), y: cy + ay * r1f * Math.sin(a), r: R(byId.get(k)), a }); });
    /* ring 2: alternate two radii when crowded so labels get room */
    const crowded = ring2.length > 14;
    [...ring2].sort((p, q) => ang.get(p) - ang.get(q)).forEach((k, i) => {
      const a = ang.get(k), f = crowded && i % 2 ? .84 : 1;
      P.set(k, { x: cx + ax * f * Math.cos(a), y: cy + ay * f * Math.sin(a), r: R(byId.get(k)), a });
    });

    /* --- node labels: greedy, collision-free; truncated, then hover-only as a last resort --- */
    const boxes = [];
    vis.forEach(k => { const p = P.get(k); boxes.push({ x: p.x - p.r, y: p.y - p.r, w: p.r * 2, h: p.r * 2, node: k }); });
    const labels = new Map();
    const order = [o.focus, ...ring1, ...[...ring2].sort((a, b) => (deg.get(b) || 0) - (deg.get(a) || 0))];
    order.forEach(k => {
      const n = byId.get(k), p = P.get(k), isF = k === o.focus;
      const fs = isF ? 13 : 11, fw = isF ? 700 : 600;
      const full = n.label || k;
      const ux = Math.cos(p.a), uy = Math.sin(p.a);
      const mk = (t, pos) => {
        const w = measure(t, fs, fw), h = fs + 3, gapF = isF ? 6 : 0;
        if (pos === 'r') return { x: p.x + p.r + 5, y: p.y - h / 2, w, h, a: 'start' };
        if (pos === 'l') return { x: p.x - p.r - 5 - w, y: p.y - h / 2, w, h, a: 'end' };
        if (pos === 'b') return { x: p.x - w / 2, y: p.y + p.r + 3 + gapF, w, h, a: 'middle' };
        return { x: p.x - w / 2, y: p.y - p.r - 3 - h - gapF, w, h, a: 'middle' };
      };
      const side = Math.abs(ux) > .45 ? (ux > 0 ? 'r' : 'l') : (uy > 0 ? 'b' : 't');
      /* outward side first, then the other free sides */
      const prefs = isF ? ['b', 't', 'r', 'l']
        : side === 'r' || side === 'l' ? [side, 'b', 't', side === 'r' ? 'l' : 'r']
          : [side, ux >= 0 ? 'r' : 'l', ux >= 0 ? 'l' : 'r', side === 'b' ? 't' : 'b'];
      const texts = [...new Set([clip(full, isF ? 240 : hop.get(k) === 2 ? 168 : 150, fs, fw), clip(full, 120, fs, fw), clip(full, 84, fs, fw)])];
      let placed = null;
      for (const t of texts) {
        for (const pos of prefs) {
          const b = mk(t, pos);
          if (b.x < 4 || b.x + b.w > W - 4 || b.y < 4 || b.y + b.h > H - 4) continue;
          if (boxes.some(q => q.node !== k && hit(q, b, 2))) continue;
          placed = { ...b, t }; break;
        }
        if (placed) break;
      }
      if (placed) { boxes.push(placed); labels.set(k, placed); }
    });

    /* --- edges: curves trimmed to the circles, arrow at the target --- */
    const mkId = 'vz' + (++uid);
    const pairSeen = new Map();
    const hlSet = new Set(o.path || []);
    const pathEdge = e => {
      const p = o.path || [];
      for (let i = 0; i < p.length - 1; i++) {
        if ((p[i] === e.from && p[i + 1] === e.to) || (p[i] === e.to && p[i + 1] === e.from)) return true;
      }
      return false;
    };
    let ge = '', gr = '';
    const relBoxes = [];
    VE.forEach((e, k) => {
      const A = P.get(e.from), B = P.get(e.to);
      const key = [e.from, e.to].sort().join('|');
      const dup = pairSeen.get(key) || 0; pairSeen.set(key, dup + 1);
      const isF = e.from === o.focus || e.to === o.focus;
      const ha = hop.get(e.from), hb = hop.get(e.to);
      const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1;
      let bend;
      if (isF) bend = dup ? 18 * dup : 0;
      else if (ha === hb) {
        /* same ring: bulge outward (or inward when they are far apart) so it does not cut through the centre */
        const ox = mx - cx, oy = my - cy, ol = Math.hypot(ox, oy) || 1;
        const s = len > Math.min(ax, ay) * 1.1 ? -.18 : .32;
        const qx = mx + ox / ol * len * s, qy = my + oy / ol * len * s;
        bend = { qx, qy };
      } else bend = (k % 2 ? 1 : -1) * Math.min(26, len * .1) + dup * 16;
      const q = typeof bend === 'number' ? { qx: mx - dy / len * bend, qy: my + dx / len * bend } : bend;
      /* trim endpoints at the circle edge using the curve tangent */
      const t0 = Math.hypot(q.qx - A.x, q.qy - A.y) || 1, t1 = Math.hypot(B.x - q.qx, B.y - q.qy) || 1;
      const sx = A.x + (q.qx - A.x) / t0 * (A.r + 1), sy = A.y + (q.qy - A.y) / t0 * (A.r + 1);
      const ex = B.x - (B.x - q.qx) / t1 * (B.r + 3), ey = B.y - (B.y - q.qy) / t1 * (B.r + 3);
      const onPath = pathEdge(e);
      const cls = `kg-e ${isF ? 'f' : ''} ${onPath ? 'p' : ''}`;
      const f1 = v => v.toFixed(1);
      ge += `<path class="${cls}" data-a="${esc(e.from)}" data-b="${esc(e.to)}" d="M${f1(sx)},${f1(sy)}Q${f1(q.qx)},${f1(q.qy)} ${f1(ex)},${f1(ey)}"` +
        ` marker-end="url(#${mkId}${onPath ? 'p' : isF ? 'f' : 'n'})"/>`;
      /* relation label: shown for focus / path edges when it fits, otherwise on hover */
      const rel = e.rel || '';
      if (!rel) return;
      const tw = measure(rel, 10, 500) + 6, th = 13;
      const at = t => { const u = 1 - t; return [u * u * sx + 2 * u * t * q.qx + t * t * ex, u * u * sy + 2 * u * t * q.qy + t * t * ey]; };
      let pick = null;
      if (isF || onPath) {
        for (const t of [.55, .42, .68, .32]) {
          const [lx, ly] = at(t), b = { x: lx - tw / 2, y: ly - th / 2, w: tw, h: th };
          if (!boxes.some(z => hit(z, b, 1)) && !relBoxes.some(z => hit(z, b, 1))) { pick = b; break; }
        }
      }
      const [lx, ly] = at(.5);
      const b = pick || { x: lx - tw / 2, y: ly - th / 2, w: tw, h: th };
      if (pick) relBoxes.push(pick);
      gr += `<g class="kg-r ${pick ? 'show' : ''}" data-a="${esc(e.from)}" data-b="${esc(e.to)}">` +
        `<rect x="${b.x.toFixed(1)}" y="${b.y.toFixed(1)}" width="${b.w.toFixed(1)}" height="${th}" rx="3"/>` +
        `<text x="${(b.x + b.w / 2).toFixed(1)}" y="${(b.y + 9.6).toFixed(1)}" text-anchor="middle">${esc(rel)}</text></g>`;
    });

    /* --- nodes --- */
    const typeInfo = t => (o.types && o.types[t]) || {};
    const colorOf = n => n.color || typeInfo(n.type).color || 'var(--s1)';
    let gn = '', gb = '';
    const refocusDirect = !o.onNode && o.refocus;
    [...vis].sort((a, b) => hop.get(b) - hop.get(a)).forEach(k => {
      const n = byId.get(k), p = P.get(k), isF = k === o.focus, c = colorOf(n);
      const lab = labels.get(k);
      const links = (adj.get(k) || new Set()).size;
      const tp = `<div class='th'>${esc(typeInfo(n.type).label || n.type || '')}</div><b>${esc(n.label || k)}</b>` +
        `${n.sub ? '<br>' + esc(n.sub) : ''}<br>${links} connection${links === 1 ? '' : 's'}` +
        (isF ? '' : `${o.onNode ? '<br>Click for details' : ''}${o.refocus ? (o.onNode ? ' · double-click to centre' : '<br>Click to centre the graph here') : ''}`);
      const act = o.onNode ? o.onNode(k) : refocusDirect && !isF ? o.refocus(k) : '';
      const cls = `kg-n ${isF ? 'focus' : ''} ${hlSet.has(k) ? 'p' : ''} ${o.selected === k ? 'sel' : ''} ${act ? 'click' : ''}`;
      gn += `<g class="${cls}" data-id="${esc(k)}" ${act} ${tip(tp)}>`;
      if (isF) gn += `<circle cx="${p.x}" cy="${p.y}" r="${p.r + 7}" fill="${c}" opacity=".16"/>`;
      gn += `<circle class="kg-c" cx="${p.x}" cy="${p.y}" r="${p.r}" fill="${c}"/>`;
      gn += VQ.iconG(n.icon || typeInfo(n.type).icon || 'hex', p.x, p.y, p.r * (isF ? .95 : 1.05), '#fff', isF ? 2 : 2.3);
      if (lab && isF) {
        gn += `<rect class="kg-fp" x="${(lab.x - 7).toFixed(1)}" y="${(lab.y - 2).toFixed(1)}" width="${(lab.w + 14).toFixed(1)}"` +
          ` height="${lab.h + 5}" rx="${(lab.h + 5) / 2}"/>`;
      }
      if (lab) {
        const lx = lab.a === 'start' ? lab.x : lab.a === 'end' ? lab.x + lab.w : lab.x + lab.w / 2;
        gn += `<text class="kg-l ${isF ? 'f' : ''}" x="${lx.toFixed(1)}" y="${(lab.y + lab.h - 4).toFixed(1)}" text-anchor="${lab.a}">${esc(lab.t)}</text>`;
      }
      else gn += `<text class="kg-l hov" x="${p.x}" y="${p.y + p.r + 12}" text-anchor="middle">${esc(n.label || k)}</text>`;
      gn += '</g>';
      /* re-centre button, shown on hover (kept outside the node so its click does not open the panel) */
      if (!isF && o.onNode && o.refocus) {
        const bx = p.x + p.r * .78, by = p.y - p.r * .78;
        gb += `<g class="kg-fb" data-for="${esc(k)}" ${o.refocus(k)} ${tip('Centre the graph on ' + esc(n.label || k))}>` +
          `<circle cx="${bx}" cy="${by}" r="9"/>${VQ.iconG('crosshair', bx, by, 12, 'var(--blue)', 2.4)}</g>`;
      }
    });
    const defs = `<defs>${arrowDef(mkId + 'n', 'var(--axis)')}${arrowDef(mkId + 'f', 'var(--text-2)')}` +
      `${arrowDef(mkId + 'p', 'var(--crit)')}${arrowDef(mkId + 'o', 'var(--blue)')}</defs>`;

    /* --- legend of the classes on screen --- */
    const counts = new Map();
    vis.forEach(k => { const t = byId.get(k).type; counts.set(t, (counts.get(t) || 0) + 1); });
    const legRows = [...counts].sort((a, b) => tRank(a[0]) - tRank(b[0])).map(([t, c]) => {
      const n0 = [...vis].map(k => byId.get(k)).find(n => n.type === t);
      const ta = o.onType ? o.onType(t) : '';
      const ic = VQ.I(n0.icon || typeInfo(t).icon || 'hex');
      return `<span class="${ta ? 'click' : ''}" ${ta} data-type="${esc(t)}"><i style="background:${colorOf(n0)}">${ic}</i>` +
        `${esc(typeInfo(t).label || t)}<em>${c}</em></span>`;
    }).join('');
    const legendHtml = o.legend === false ? '' : `<div class="kg-leg">${legRows}${hidden2 ? `<span class="kg-more">+${hidden2} more at 2 hops</span>` : ''}</div>`;
    const hintText = (o.onNode ? 'Click a node for details' : 'Click a node to centre on it') +
      (o.onNode && o.refocus ? ' · double-click to centre' : '') + ' · drag to pan';
    const hint = o.hint === false ? '' : `<div class="kg-hint">${VQ.I('info')}${hintText}</div>`;
    const ctl = `<div class="map-ctl kg-ctl"><button data-z="in" aria-label="Zoom in">${VQ.I('plus')}</button>` +
      `<button data-z="out" aria-label="Zoom out">${VQ.I('minus')}</button><button data-z="fit" aria-label="Reset view">${VQ.I('expand')}</button></div>`;

    const top = legendHtml || hint ? `<div class="kg-top">${legendHtml}${hint}</div>` : '';
    const layers = `<g class="kg-vp"><g class="kg-es">${ge}</g><g class="kg-rs">${gr}</g><g class="kg-ns">${gn}</g><g class="kg-fbs">${gb}</g></g>`;
    el.innerHTML = `${top}<div class="kg-stage" style="height:${H}px"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" class="kg-svg">` +
      `<rect class="kg-bg" width="${W}" height="${H}" fill="transparent"/>${defs}${layers}</svg>${ctl}</div>`;

    /* --- interaction: neighbourhood highlight, re-centre button, pan / zoom --- */
    const svg = el.querySelector('svg.kg-svg'), vp = svg.querySelector('.kg-vp');
    let hideT = null, curFb = null;
    const setHover = k => {
      svg.classList.toggle('hov', !!k);
      svg.querySelectorAll('.kg-n.on, .kg-e.on, .kg-r.on').forEach(x => x.classList.remove('on'));
      if (!k) return;
      const keep = new Set([k, ...(nbr.get(k) || [])]);
      svg.querySelectorAll('.kg-n').forEach(x => { if (keep.has(x.dataset.id)) x.classList.add('on'); });
      svg.querySelectorAll('.kg-e, .kg-r').forEach(x => { if (x.dataset.a === k || x.dataset.b === k) x.classList.add('on'); });
    };
    const showFb = k => {
      clearTimeout(hideT);
      if (curFb && curFb.dataset.for !== k) curFb.classList.remove('show');
      curFb = k ? svg.querySelector(`.kg-fb[data-for="${CSS.escape(k)}"]`) : null;
      if (curFb) curFb.classList.add('show');
    };
    svg.addEventListener('mouseover', e => {
      const n = e.target.closest('.kg-n'), fb = e.target.closest('.kg-fb');
      if (fb) { clearTimeout(hideT); return; }
      if (n) { setHover(n.dataset.id); showFb(n.dataset.id); }
    });
    svg.addEventListener('mouseout', e => {
      const n = e.target.closest('.kg-n, .kg-fb');
      if (!n || (e.relatedTarget && n.contains(e.relatedTarget))) return;
      clearTimeout(hideT);
      hideT = setTimeout(() => { setHover(null); if (curFb) curFb.classList.remove('show'); curFb = null; }, 260);
    });
    svg.addEventListener('dblclick', e => {
      const n = e.target.closest('.kg-n'); if (!n) return;
      const fb = svg.querySelector(`.kg-fb[data-for="${CSS.escape(n.dataset.id)}"]`);
      if (fb) fb.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    let s = 1, tx = 0, ty = 0;
    const apply = () => vp.setAttribute('transform', `translate(${tx.toFixed(1)},${ty.toFixed(1)}) scale(${s.toFixed(3)})`);
    const zoomAt = (f, px, py) => { const ns = VQ.clamp(s * f, .5, 3); f = ns / s; tx = px - (px - tx) * f; ty = py - (py - ty) * f; s = ns; apply(); };
    el.querySelector('.kg-ctl').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      e.stopPropagation();
      if (b.dataset.z === 'in') zoomAt(1.25, W / 2, H / 2); else if (b.dataset.z === 'out') zoomAt(.8, W / 2, H / 2); else { s = 1; tx = 0; ty = 0; apply(); }
    });
    /* pan: window listeners exist only while a drag is in progress (no leak across re-renders) */
    svg.addEventListener('mousedown', e => {
      if (e.button !== 0 || e.target.closest('.kg-n, .kg-fb, .kg-r')) return;
      const start = { x: e.clientX, y: e.clientY, tx, ty };
      const k = svg.getBoundingClientRect().width / W || 1;
      const move = ev => { tx = start.tx + (ev.clientX - start.x) / k; ty = start.ty + (ev.clientY - start.y) / k; apply(); };
      const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); svg.classList.remove('drag'); };
      svg.classList.add('drag');
      window.addEventListener('mousemove', move);
      window.addEventListener('mouseup', up);
      e.preventDefault();
    });
  }

  /* =========================================================
     6. WATERFALL (contributions to a total)
     ========================================================= */
  function waterfall(o) {
    const H = o.h || 230, unit = o.unit || '';
    const fmt = o.fmt || (v => tf(v));
    const id = VQ.mount(el => {
      const W = width(el, 280);
      /* steps: optional start bar, contributions, total bar */
      const steps = []; let acc = 0;
      if (o.start) { steps.push({ ...o.start, kind: 'total', a: 0, b: o.start.value }); acc = o.start.value; }
      o.items.forEach(it => { steps.push({ ...it, kind: 'step', a: acc, b: acc + it.value }); acc += it.value; });
      const total = o.total?.value ?? acc;
      if (o.total !== false) steps.push({ label: o.total?.label || 'Total', ...o.total, kind: 'total', a: 0, b: total });
      const vals = steps.flatMap(s => [s.a, s.b]);
      const yMax = o.yMax ?? niceMax(Math.max(...vals) * 1.06), yMin = Math.min(0, ...vals);
      const pl = 12 + Math.max(22, tf(yMax).length * 6.4), pr = 8, pt = 18, pb = 36;
      const n = steps.length, band = (W - pl - pr) / n, bw = Math.min(46, band * .62);
      const Y = v => pt + (H - pt - pb) * (1 - (v - yMin) / (yMax - yMin));
      let g = '';
      for (let i = 0; i <= 4; i++) {
        const t = yMin + (yMax - yMin) * i / 4;
        g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(t)}" y2="${Y(t)}" stroke="var(--grid)"/>`;
        g += `<text x="${pl - 7}" y="${Y(t) + 3.5}" text-anchor="end">${tf(t)}</text>`;
      }
      if (o.yTitle) g += `<text class="ttl" x="${pl}" y="9">${esc(o.yTitle)}</text>`;
      steps.forEach((s, i) => {
        const cx = pl + band * (i + .5), x = cx - bw / 2;
        const lo = Math.min(s.a, s.b), hi = Math.max(s.a, s.b);
        const pos = s.b >= s.a;
        const c = s.color || (s.tone ? toneC(s.tone) : s.kind === 'total' ? 'var(--vz-ref)' : pos ? (o.upColor || 'var(--crit)') : (o.downColor || 'var(--good)'));
        const valTxt = s.kind === 'total' ? fmt(s.b) : (s.value > 0 ? '+' : s.value < 0 ? '−' : '') + fmt(Math.abs(s.value));
        const tp = `<b>${esc(String(s.label).replace(/\|/g, ' '))}</b><br>${valTxt}${unit ? ' ' + esc(unit) : ''}${s.note ? '<br>' + esc(s.note) : ''}`;
        g += `<g class="vz-wf ${clickable(s) ? 'click' : ''}" ${attrs(s)} ${tip(tp)}>`;
        g += `<rect x="${pl + band * i}" y="${pt}" width="${band}" height="${H - pt - pb}" fill="transparent"/>`;
        g += rrect(x, Y(hi), bw, Math.max(1.5, Y(lo) - Y(hi)), 3, c, s.est ? `fill-opacity=".55" stroke="${c}" stroke-dasharray="3 2"` : '');
        const vl = s.kind === 'total' ? fmt(s.b) : (s.value > 0 ? '+' : s.value < 0 ? '−' : '') + fmt(Math.abs(s.value));
        g += `<text class="dl" x="${cx}" y="${Y(hi) - 5}" text-anchor="middle">${esc(vl)}</text>`;
        const lblStyle = s.kind === 'total' ? 'style="fill:var(--ink);font-weight:600"' : '';
        String(s.label).split('|').forEach((p, k) => {
          g += `<text x="${cx}" y="${H - pb + 14 + k * 12}" text-anchor="middle" ${lblStyle}>${esc(clip(p, band - 4, 10.5))}</text>`;
        });
        g += '</g>';
        /* connector to the next step */
        if (i < n - 1) {
          const nx = pl + band * (i + 1.5) - bw / 2;
          g += `<line x1="${x + bw}" x2="${nx}" y1="${Y(s.b)}" y2="${Y(s.b)}" stroke="var(--text-2)" stroke-dasharray="2 2" opacity=".6"/>`;
        }
      });
      g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--axis)"/>`;
      el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${g}</svg>`;
    });
    const leg = o.legendItems || [
      o.items.some(i => i.value > 0) && { name: o.upLabel || 'Adds', kind: 'bar', color: o.upColor || 'var(--crit)' },
      o.items.some(i => i.value < 0) && { name: o.downLabel || 'Recovers', kind: 'bar', color: o.downColor || 'var(--good)' },
      o.total !== false && {
        name: (o.totalLegend || (o.start ? `${o.start.label} → ${o.total?.label || 'Total'}` : o.total?.label || 'Total')).replace(/\|/g, ' '),
        kind: 'bar', color: 'var(--vz-ref)',
      },
    ].filter(Boolean);
    return `<div class="vz">${o.legend === false ? '' : legend(leg)}<div class="chart" data-m="${id}" style="min-height:${H}px"></div></div>`;
  }

  /* =========================================================
     7. HEAT GRID (rows × cols)
     ========================================================= */
  const RAG = ['#e0605b', '#f2915f', '#f7c35c', '#a6d38e', '#55b871'];
  const lum = hex => {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return 1;
    const v = parseInt(m[1], 16);
    return (.299 * (v >> 16) + .587 * ((v >> 8) & 255) + .114 * (v & 255)) / 255;
  };
  const SEQ = ['#e8f1fd', '#cde2fb', '#9ec5f4', '#6da7ec', '#3987e5', '#256abf', '#184f95', '#0d366b'];

  function heatgrid(o) {
    const rows = o.rows.map(r => typeof r === 'string' ? { label: r } : r);
    const cellH = o.cellH || 30, headH = 22;
    const H = headH + rows.length * (cellH + 3) + 2;
    const sc = o.scale || { type: 'seq' };
    const all = o.values.flat().filter(v => v != null);
    /* colour + legend from the scale */
    let colorOf, legItems = [];
    if (typeof o.color === 'function') colorOf = o.color;
    else if (sc.type === 'rag') {
      const st = sc.stops; /* 4 ascending cut points -> 5 bins */
      const pal = sc.invert ? [...RAG].reverse() : RAG;
      colorOf = v => pal[st.filter(t => v >= t).length];
      const u = sc.unit || '';
      legItems = pal.map((c, i) => ({ c, t: i === 0 ? `< ${st[0]}${u}` : i === 4 ? `≥ ${st[3]}${u}` : `${st[i - 1]}–${st[i]}${u}` }));
    } else {
      const mn = sc.min ?? Math.min(...all), mx = sc.max ?? Math.max(...all);
      colorOf = v => SEQ[VQ.clamp(Math.floor((v - mn) / ((mx - mn) || 1) * 8), 0, 7)];
      legItems = [{ c: SEQ[0], t: tf(mn) + (sc.unit || '') }, { c: SEQ[3] }, { c: SEQ[5] }, { c: SEQ[7], t: tf(mx) + (sc.unit || '') }];
    }
    const id = VQ.mount(el => {
      const W = width(el, 260);
      const labW = o.labelW || Math.min(W * .34, Math.max(...rows.map(r => measure(r.label, 12, 600))) + 18);
      const nC = o.cols.length, cw = (W - labW) / nC;
      const fmt = o.fmt || (v => tf(v));
      const showV = o.showValues ?? cw >= 30;
      let g = '';
      const every = Math.max(1, Math.ceil(46 / cw));
      o.cols.forEach((c, j) => {
        if (j % every) return;
        g += `<text class="vz-hh ${o.colHighlight === j ? 'on' : ''}" x="${labW + cw * (j + .5)}" y="14" text-anchor="middle">${esc(clip(c, cw * every - 4, 10.5, 600))}</text>`;
      });
      rows.forEach((r, i) => {
        const y = headH + i * (cellH + 3);
        g += `<g ${attrs(r)} class="${clickable(r) ? 'click' : ''}"><text class="vz-hrl" x="0" y="${y + cellH / 2 + (r.sub ? -1 : 4)}">${esc(clip(r.label, labW - 10, 12, 600))}</text>`;
        if (r.sub) g += `<text x="0" y="${y + cellH / 2 + 11}">${esc(clip(r.sub, labW - 10, 10))}</text>`;
        g += '</g>';
        o.values[i].forEach((v, j) => {
          const x = labW + cw * j + 1.5, w = cw - 3;
          const cell = o.cell ? o.cell(i, j, v) || {} : {};
          if (v == null) {
            const nt = `<b>${esc(r.label)}</b> · ${esc(o.cols[j])}<br>${esc(o.nullText || 'No data')}`;
            g += `<rect x="${x}" y="${y}" width="${w}" height="${cellH}" rx="3" fill="var(--line-2)" ${tip(nt)}/>`;
            return;
          }
          const fill = colorOf(v);
          const hl = (o.highlight || []).some(([a, b]) => a === i && b === j);
          const tp = `<div class='th'>${esc(r.label)} · ${esc(o.cols[j])}</div><b>${esc(fmt(v))}${o.unit ? ' ' + esc(o.unit) : ''}</b>${cell.note ? '<br>' + esc(cell.note) : ''}`;
          const cc = cell.attr || cell.go || cell.do ? 'click' : '';
          g += `<g class="vz-hc ${cc}" ${attrs(cell)} ${tip(tp)}>`;
          g += `<rect x="${x}" y="${y}" width="${w}" height="${cellH}" rx="3" fill="${fill}" ${hl ? 'stroke="var(--ink)" stroke-width="2"' : ''}/>`;
          if (showV) {
            const tc = lum(fill) < .55 ? '#fff' : 'var(--ink)';
            g += `<text x="${x + w / 2}" y="${y + cellH / 2 + 4}" text-anchor="middle" class="vz-hv" style="fill:${tc}">${esc(clip(fmt(v), w - 4, 11, 600))}</text>`;
          }
          g += '</g>';
        });
      });
      el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${g}</svg>`;
    });
    const leg = o.legend === false || !legItems.length ? '' :
      `<div class="vz-scale">${o.legendTitle ? `<b>${esc(o.legendTitle)}</b>` : ''}` +
      legItems.map(l => `<span><i style="background:${l.c}"></i>${l.t ? esc(l.t) : ''}</span>`).join('') +
      (o.nullText ? `<span><i style="background:var(--line-2)"></i>${esc(o.nullText)}</span>` : '') + '</div>';
    return `<div class="vz">${leg}<div class="chart vz-heat" data-m="${id}" style="min-height:${H}px"></div></div>`;
  }

  /* =========================================================
     8. THREE-WEEK LOOK-AHEAD BOARD (HTML grid)
     ========================================================= */
  const FLAGS = {
    material: { label: 'Material', icon: 'box', color: 'var(--s2)' },
    crane: { label: 'Crane / lifting', icon: 'crane', color: 'var(--s7)' },
    crew: { label: 'Crew', icon: 'users', color: 'var(--s1)' },
    weather: { label: 'Weather', icon: 'rain', color: 'var(--s4)' },
    inspection: { label: 'Inspection / hold point', icon: 'shieldcheck', color: 'var(--s3)' },
    design: { label: 'Design / RFI', icon: 'file', color: 'var(--s5)' },
    access: { label: 'Access / permit', icon: 'barrier', color: 'var(--s8)' },
  };

  function lookahead(o) {
    const start = dn(o.start), days = o.days || 21, today = dn(o.today);
    const end = start + days;
    const nonWork = o.nonWork || [0]; /* Sundays */
    const flagsUsed = new Set();
    let html = `<div class="vz-la" style="--days:${days}">`;
    /* header: week bands then day cells */
    html += `<div class="vz-la-corner">${esc(o.laneTitle || 'Workfront')}</div><div class="vz-la-weeks">`;
    for (let w = 0; w < days; w += 7) {
      const a = start + w, b = Math.min(end, a + 7) - 1;
      const wl = o.weekLabel ? o.weekLabel(w / 7, a, b) : `Week ${w / 7 + 1} · ${fd(a)} – ${fd(b)}`;
      html += `<div style="grid-column:${w + 1} / span ${Math.min(7, days - w)}">${esc(wl)}</div>`;
    }
    html += `</div><div class="vz-la-corner sub"></div><div class="vz-la-days">`;
    for (let i = 0; i < days; i++) {
      const n = start + i, isT = n === today, off = nonWork.includes(wday(n));
      html += `<div class="${isT ? 'today' : ''} ${off ? 'off' : ''} ${n < today ? 'past' : ''}">` +
        `<span>${WD[wday(n)].slice(0, 2)}</span><b>${dd(n).getUTCDate()}</b></div>`;
    }
    html += '</div>';
    /* lanes */
    o.lanes.forEach(lane => {
      /* pack items into stacked rows (greedy by start date) */
      const items = lane.items
        .map(it => ({ ...it, s: Math.max(start, dn(it.start)), f: Math.min(end - 1, dn(it.finish || it.start)) }))
        .filter(it => it.f >= start && it.s < end)
        .sort((a, b) => a.s - b.s);
      /* an item too short for its name keeps a small block and writes the name (and flags) after it;
         the reserved days are part of the packing so nothing overlaps (colW = estimated px per day) */
      const colW = o.colW || 44;
      items.forEach(it => {
        it.flagList = (it.flags || []).map(f => typeof f === 'string' ? { k: f } : f);
        const need = measure(it.name, 11, 600) + it.flagList.length * 19 + 20;
        const span = it.f - it.s + 1;
        it.short = need > span * colW;
        it.rEnd = it.short ? Math.min(end - 1, it.f + Math.ceil((need - 6) / colW)) : it.f;
      });
      const rowsEnd = [];
      items.forEach(it => { let r = rowsEnd.findIndex(e => e < it.s); if (r < 0) { r = rowsEnd.length; rowsEnd.push(0); } rowsEnd[r] = it.rEnd; it.row = r; });
      const nRows = Math.max(1, rowsEnd.length);
      html += `<div class="vz-la-lab ${clickable(lane) ? 'click' : ''}" ${attrs(lane)}><b>${esc(lane.label)}</b>${lane.sub ? `<span>${esc(lane.sub)}</span>` : ''}</div>`;
      html += `<div class="vz-la-track" style="grid-template-rows:repeat(${nRows}, 30px)"><div class="vz-la-cols">`;
      for (let i = 0; i < days; i++) { const n = start + i; html += `<i class="${n === today ? 'today' : ''} ${nonWork.includes(wday(n)) ? 'off' : ''}"></i>`; }
      html += '</div>';
      items.forEach(it => {
        const flags = it.flagList;
        flags.forEach(f => flagsUsed.add(f.k));
        const open = flags.filter(f => !f.ok).length;
        const tone = it.tone || (it.status === 'done' ? 'done' : it.critical ? 'crit' : open ? 'warn' : '');
        const cut = dn(it.start) < start ? ' cut-l' : '';
        const tp = `<div class='th'>${esc(it.id || '')}${lane.label ? ' · ' + esc(lane.label) : ''}</div><b>${esc(it.name)}</b>` +
          `<br>${fd(dn(it.start))} → ${fd(dn(it.finish || it.start))}` +
          (it.crew ? `<br>${esc(it.crew)}` : '') + (it.critical ? '<br>On the critical path' : '') +
          flags.map(f => `<br><span style='color:${f.ok ? '#8fe39a' : '#ffd27a'}'>${f.ok ? 'Cleared' : 'Open'}</span>` +
            ` · ${esc((FLAGS[f.k] || {}).label || f.k)}${f.note ? ': ' + esc(f.note) : ''}`).join('');
        const tags = `<span class="fl">${flags.map(f => {
          const F = FLAGS[f.k] || { icon: 'flag', color: 'var(--muted)' };
          return `<i class="${f.ok ? 'ok' : ''}" style="--c:${F.color}">${VQ.I(f.ok ? 'check' : F.icon)}</i>`;
        }).join('')}</span>`;
        const cls = `${clickable(it) ? 'click' : ''}`;
        const row = `grid-row:${it.row + 1}`;
        if (it.short) {
          html += `<div class="vz-la-bar short ${tone}${cut} ${cls}" style="grid-column:${it.s - start + 1} / ${it.f - start + 2};${row}" ${attrs(it)} ${tip(tp)}></div>`;
          if (it.rEnd > it.f) {
            html += `<div class="vz-la-out ${cls}" style="grid-column:${it.f - start + 2} / ${it.rEnd - start + 2};${row}" ${attrs(it)} ${tip(tp)}>` +
              `<span class="nm">${esc(it.name)}</span>${tags}</div>`;
          }
        } else {
          html += `<div class="vz-la-bar ${tone}${cut} ${cls}" style="grid-column:${it.s - start + 1} / ${it.f - start + 2};${row}" ${attrs(it)} ${tip(tp)}>` +
            `<span class="nm">${esc(it.name)}</span>${tags}</div>`;
        }
      });
      html += '</div>';
    });
    html += '</div>';
    const flagLeg = [...flagsUsed].map(k => {
      const F = FLAGS[k] || { label: k, icon: 'flag', color: 'var(--muted)' };
      return `<span><i class="vz-tag" style="--c:${F.color}">${VQ.I(F.icon)}</i>${esc(F.label)}</span>`;
    }).join('');
    const barLeg = [['var(--crit)', 'Critical path'], ['var(--warn)', 'Open constraint'], ['var(--s1)', 'Ready']]
      .map(([c, t]) => `<span><i class="vz-k bar" style="--c:${c}"></i>${t}</span>`).join('');
    const legendHtml = o.legend === false ? '' : `<div class="legend vz-legend vz-la-leg"><span class="lbl">Constraints</span>${flagLeg}` +
      `<span><i class="vz-tag ok">${VQ.I('check')}</i>Cleared</span><span class="sep"></span>${barLeg}</div>`;
    return `<div class="vz">${legendHtml}<div class="vz-scroll">${html}</div></div>`;
  }

  /* =========================================================
     9. GAUGE (semicircle: value, target, bands)
     ========================================================= */
  function gauge(o) {
    const w = o.size || 200, h = Math.round(w * .62), cx = w / 2, cy = w / 2 - 2, r = w / 2 - 14, th = o.thick || 14;
    const min = o.min ?? 0, max = o.max ?? 100;
    const A = v => Math.PI * (1 - (VQ.clamp(v, min, max) - min) / (max - min)); /* left = min */
    const pt = (a, rr) => [cx + rr * Math.cos(a), cy - rr * Math.sin(a)];
    const arc = (v0, v1, rr) => {
      const [x0, y0] = pt(A(v0), rr), [x1, y1] = pt(A(v1), rr);
      return `M${x0.toFixed(2)},${y0.toFixed(2)}A${rr},${rr} 0 0 1 ${x1.toFixed(2)},${y1.toFixed(2)}`;
    };
    const fmt = o.fmt || (v => tf(v));
    const bands = o.bands || [];
    const bandOf = v => bands.find(b => v <= b.to) || bands[bands.length - 1];
    const vc = o.color || (bands.length ? toneC(bandOf(o.value).tone, bandOf(o.value).color) : 'var(--s1)');
    let g = `<path d="${arc(min, max, r)}" fill="none" stroke="var(--line-2)" stroke-width="${th}" stroke-linecap="butt"/>`;
    /* band ring outside the track */
    let prev = min;
    bands.forEach(b => {
      const bt = `${esc(b.label || '')} ${fmt(prev)}–${fmt(b.to)}${o.unit ? ' ' + esc(o.unit) : ''}`;
      g += `<path d="${arc(prev, b.to, r + th / 2 + 4)}" fill="none" stroke="${toneC(b.tone, b.color)}" stroke-width="4" ${tip(bt)}/>`;
      prev = b.to;
    });
    g += `<path d="${arc(min, o.value, r)}" fill="none" stroke="${vc}" stroke-width="${th}" stroke-linecap="butt"/>`;
    if (o.target != null) {
      const a = A(o.target), [x0, y0] = pt(a, r - th / 2 - 3), [x1, y1] = pt(a, r + th / 2 + 7), [lx, ly] = pt(a, r + th / 2 + 15);
      g += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="var(--ink)" stroke-width="2.2"/>`;
      const anchor = a > Math.PI * .55 ? 'end' : a < Math.PI * .45 ? 'start' : 'middle';
      g += `<text x="${lx}" y="${ly + 3}" text-anchor="${anchor}" class="vz-gt">${esc(o.targetLabel || 'Target ' + fmt(o.target))}</text>`;
    }
    g += `<text x="${cx}" y="${cy - 6}" text-anchor="middle" class="vz-gv" style="fill:${o.valueColor || 'var(--ink)'}">${esc(fmt(o.value))}` +
      `<tspan class="vz-gu">${o.unit ? ' ' + esc(o.unit) : ''}</tspan></text>`;
    if (o.label) g += `<text x="${cx}" y="${cy + 12}" text-anchor="middle" class="vz-gl">${esc(o.label)}</text>`;
    g += `<text x="${cx - r}" y="${cy + 16}" text-anchor="middle">${esc(fmt(min))}</text><text x="${cx + r}" y="${cy + 16}" text-anchor="middle">${esc(fmt(max))}</text>`;
    const svg = `<svg width="${w}" height="${h + 6}" viewBox="0 -12 ${w} ${h + 6}">${g}</svg>`;
    return `<div class="chart vz-gauge ${clickable(o) ? 'click' : ''}" ${attrs(o)} ${o.tip ? tip(o.tip) : ''}>${svg}</div>`;
  }

  /* =========================================================
     10. FLOW (sankey-lite: supplier → yard → workfront)
     ========================================================= */
  function flow(o) {
    const H = o.h || 260, unit = o.unit || '';
    const id = VQ.mount(el => {
      const W = width(el, 360);
      const byId = new Map(o.nodes.map(n => [n.id, { ...n, in: 0, out: 0, ins: [], outs: [] }]));
      const links = o.links.filter(l => byId.has(l.from) && byId.has(l.to));
      links.forEach(l => { byId.get(l.from).out += l.value; byId.get(l.to).in += l.value; byId.get(l.from).outs.push(l); byId.get(l.to).ins.push(l); });
      /* columns: explicit col, else longest path */
      const col = new Map();
      const C = id => {
        if (col.has(id)) return col.get(id);
        const n = byId.get(id);
        const c = n.col ?? (n.ins.length ? Math.max(...n.ins.map(l => C(l.from))) + 1 : 0);
        col.set(id, c); return c;
      };
      byId.forEach((_, k) => C(k));
      const nCol = Math.max(...col.values()) + 1;
      const cols = Array.from({ length: nCol }, () => []);
      byId.forEach((n, k) => { n.v = Math.max(n.in, n.out); cols[col.get(k)].push(n); });
      const gap = 14, pt = 8, pb = 8, nw = 12;
      const k = Math.min(...cols.map(c => (H - pt - pb - gap * (c.length - 1)) / c.reduce((a, n) => a + n.v, 0)));
      const labW = o.labelW || 172;
      const x0 = labW, x1 = W - labW - nw;
      const XC = c => nCol === 1 ? x0 : x0 + (x1 - x0) * c / (nCol - 1);
      cols.forEach(c => {
        const tot = c.reduce((a, n) => a + n.v * k, 0) + gap * (c.length - 1);
        let y = pt + (H - pt - pb - tot) / 2;
        c.forEach(n => { n.x = XC(col.get(n.id)); n.y = y; n.h = Math.max(2, n.v * k); y += n.h + gap; n.oy = n.y; n.iy = n.y; });
      });
      /* order link attachments by the other end's position to avoid crossings */
      byId.forEach(n => { n.outs.sort((a, b) => byId.get(a.to).y - byId.get(b.to).y); n.ins.sort((a, b) => byId.get(a.from).y - byId.get(b.from).y); });
      let gl = '', gn = '';
      byId.forEach(n => n.outs.forEach(l => {
        const a = n, b = byId.get(l.to), w = l.value * k;
        const ya = a.oy, yb = b.iy; a.oy += w; b.iy += w;
        const xa = a.x + nw, xb = b.x, mx = (xa + xb) / 2;
        const c = l.color || (l.tone ? toneC(l.tone) : a.color || toneC(a.tone, 'var(--s1)'));
        const d = `M${xa},${ya}C${mx},${ya} ${mx},${yb} ${xb},${yb}V${yb + w}C${mx},${yb + w} ${mx},${ya + w} ${xa},${ya + w}Z`;
        const lt = `<b>${esc(a.label)} → ${esc(b.label)}</b><br>${tf(l.value)}${unit ? ' ' + esc(unit) : ''}` +
          `${l.est ? ' · Estimated' : ''}${l.label ? '<br>' + esc(l.label) : ''}`;
        gl += `<path class="vz-fl ${l.est ? 'est' : ''} ${clickable(l) ? 'click' : ''}" ${attrs(l)} d="${d}" fill="${c}"` +
          ` ${l.est ? `stroke="${c}" stroke-dasharray="4 3"` : ''} ${tip(lt)}/>`;
      }));
      /* side labels (two lines, ~26px) are nudged apart within each column so small nodes stay readable */
      cols.forEach(c => {
        let prev = -Infinity;
        c.forEach(n => { n.ly = Math.max(n.y + n.h / 2, prev + 26); prev = n.ly; });
        let over = prev - (H - 4);
        for (let i = c.length - 1; i >= 0 && over > 0; i--) { c[i].ly -= over; if (i && c[i].ly - c[i - 1].ly < 26) over = c[i - 1].ly - (c[i].ly - 26); else over = 0; }
      });
      byId.forEach(n => {
        const c = n.color || toneC(n.tone, 'var(--vz-ref)');
        const last = col.get(n.id) === nCol - 1;
        const tx = last ? n.x + nw + 8 : n.x - 8;
        const lw = labW - 14;
        const nt = `<b>${esc(n.label)}</b><br>${tf(n.v)}${unit ? ' ' + esc(unit) : ''}${n.note ? '<br>' + esc(n.note) : ''}`;
        gn += `<g class="${clickable(n) ? 'click' : ''}" ${attrs(n)} ${tip(nt)}>`;
        gn += rrect(n.x, n.y, nw, n.h, 2, c);
        if (col.get(n.id) > 0 && !last) {
          /* middle columns: label above the bar to keep both sides clear for links */
          gn += `<text class="vz-fnl" x="${n.x + nw / 2}" y="${n.y - 4}" text-anchor="middle" ${halo}>${esc(clip(n.label, 140, 11.5, 600))}</text>`;
        } else {
          gn += `<text class="vz-fnl" x="${tx}" y="${n.ly - 2}" text-anchor="${last ? 'start' : 'end'}">${esc(clip(n.label, lw, 11.5, 600))}</text>`;
          gn += `<text x="${tx}" y="${n.ly + 11}" text-anchor="${last ? 'start' : 'end'}">${esc(clip(n.sub || tf(n.v) + (unit ? ' ' + unit : ''), lw, 10.5))}</text>`;
        }
        gn += '</g>';
      });
      el.innerHTML = `<svg width="${W}" height="${H + 26}" viewBox="0 -14 ${W} ${H + 26}">${gl}${gn}</svg>`;
    });
    return `<div class="vz">${o.legendItems ? legend(o.legendItems) : ''}<div class="chart vz-flow" data-m="${id}" style="min-height:${H + 26}px"></div></div>`;
  }

  return { gantt, scurve, evm, dag, kgraph, waterfall, heatgrid, lookahead, gauge, flow, legend, FLAGS, date: { n: dn, fmt: fd }, measure, clip };
})();

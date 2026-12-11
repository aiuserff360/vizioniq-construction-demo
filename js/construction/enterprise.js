/* =========================================================
   VizionIQ for Construction · Enterprise Command Center
   c-portfolio      overview  project cards, SPI × CPI matrix, portfolio risks, milestones in the next 60 days
                    compare   side-by-side table, variance and safety/quality charts, prioritisation with the reason
   c-project/:id    hpo · ctc · rvr (sbp goes to the Project Command Center)
                    overview  KPIs, progress series, stage, workforce, safety, quality
                    schedule  milestones baseline vs forecast
                    risks     top risks with owners and mitigations
   Skyline's numbers are live (VQ.cxs forecast and risk scores); the other projects come from VQ.cx.portfolio.
   ========================================================= */
(() => {
  const D = VQ.cx, S = VQ.cxs, U = VQ.cxu, UI = VQ.UI, I = VQ.I, esc = VQ.esc;
  const fd = (iso, s) => D.fmtDate(iso, s);
  const r1 = v => Math.round(v * 10) / 10;
  const r2 = v => Math.round(v * 100) / 100;
  const sd = n => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)} d`;
  const scr = v => `${v < 0 ? '−' : v > 0 ? '+' : ''}${U.cr(Math.abs(r1(v)), 1)}`;

  if (!document.getElementById('css-en')) {
    const s = document.createElement('style'); s.id = 'css-en';
    s.textContent = `
.en-cards { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 12px; }
@media (max-width: 1180px) { .en-cards { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.en-pc { padding: 0; overflow: hidden; cursor: pointer; display: flex; flex-direction: column; }
.en-pc:hover { box-shadow: 0 0 0 2px var(--blue); }
.en-pc .ph { height: 128px; background-size: cover; background-position: center; position: relative; }
.en-pc .ph::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(6, 20, 48, 0) 40%, rgba(6, 20, 48, .78)); }
.en-pc .ph .t { position: absolute; left: 12px; right: 12px; bottom: 9px; z-index: 1; color: #fff; }
.en-pc .ph .t b { display: block; font-size: 15px; } .en-pc .ph .t span { font-size: 11.5px; opacity: .92; }
.en-pc .ph .hp { position: absolute; top: 9px; right: 9px; z-index: 1; }
.en-pc .bd { padding: 11px 13px 13px; display: flex; flex-direction: column; gap: 9px; flex: 1; }
.en-pc .stg { font-size: 12px; color: var(--text-2); display: flex; justify-content: space-between; gap: 6px; }
.en-pc .stg b { color: var(--ink); }
.en-prog { position: relative; height: 10px; border-radius: 5px; background: var(--line-2); }
.en-prog i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 5px; }
.en-prog b { position: absolute; top: -3px; bottom: -3px; width: 3px; border-radius: 2px; background: var(--ink); }
.en-pc .pl { display: flex; justify-content: space-between; font-size: 12px; color: var(--text-2); margin-top: -4px; } .en-pc .pl b { color: var(--ink); }
.en-mini { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 10px; font-size: 12px; }
.en-mini .l { color: var(--text-2); font-size: 11px; } .en-mini .v { font-weight: 700; color: var(--ink); white-space: nowrap; }
.en-mini .v.bad { color: var(--crit-ink); } .en-mini .v.ok { color: var(--good-ink); }
.en-mini .cx-amt { font-size: 12px; }
.en-pc .go { margin-top: auto; font-size: 12px; font-weight: 600; color: var(--blue); display: flex; align-items: center; gap: 4px; }
.en-pc .go .ic { width: 14px; height: 14px; }
.en-mx svg text { font-size: 11px; fill: var(--text-2); }
.en-mx .q { font-size: 10.5px; font-weight: 700; letter-spacing: .3px; text-transform: uppercase; }
.en-mx .lb { font-size: 12px; font-weight: 700; fill: var(--ink); } .en-mx .ls { font-size: 10.5px; fill: var(--text-2); }
.en-mx .bb { cursor: pointer; } .en-mx .bb:hover circle { stroke-width: 3; }
.en-row { display: grid; grid-template-columns: 36px minmax(0, 1fr) auto; gap: 10px; align-items: center; padding: 8px 0; border-bottom: 1px solid var(--line-2); }
.en-row:last-child { border-bottom: 0; } .en-row.click { cursor: pointer; } .en-row.click:hover .tt { color: var(--blue); }
.en-row .tt { font-size: 12.5px; font-weight: 700; color: var(--ink); } .en-row .ss { font-size: 11.5px; color: var(--text-2); }
.en-date { width: 36px; text-align: center; line-height: 1.05; } .en-date b { display: block; font-size: 15px; color: var(--ink); } .en-date span { font-size: 10px; color: var(--text-2); text-transform: uppercase; }
.en-rank { display: grid; grid-template-columns: 34px minmax(0, 1fr) auto; gap: 12px; align-items: flex-start; padding: 11px 0; border-bottom: 1px solid var(--line-2); cursor: pointer; }
.en-rank:last-child { border-bottom: 0; } .en-rank:hover .tt { color: var(--blue); }
.en-rank .n { width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; font-weight: 800; color: #fff; background: var(--navy-700, #0d3170); }
.en-rank .n.p1 { background: var(--crit); } .en-rank .n.p2 { background: var(--serious); }
.en-rank .tt { font-weight: 700; color: var(--ink); font-size: 13.5px; } .en-rank ul { margin: 4px 0 0; padding-left: 16px; font-size: 12px; color: var(--text); line-height: 1.5; }
.en-rank .sc { text-align: right; font-size: 11px; color: var(--text-2); } .en-rank .sc b { display: block; font-size: 18px; color: var(--ink); }
.en-div { display: grid; grid-template-columns: 150px minmax(0, 1fr) 74px; gap: 10px; align-items: center; padding: 7px 0; font-size: 12.5px; cursor: pointer; }
.en-div .nm { font-weight: 600; color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.en-div .trk { position: relative; height: 16px; } .en-div .trk::before { content: ""; position: absolute; left: 50%; top: -3px; bottom: -3px; width: 1px; background: var(--axis); }
.en-div .trk i { position: absolute; top: 0; height: 16px; border-radius: 3px; }
.en-div .v { text-align: right; font-weight: 700; white-space: nowrap; }
.en-hero { display: grid; grid-template-columns: 340px minmax(0, 1fr); gap: 16px; align-items: stretch; }
.en-hero .ph { border-radius: 10px; background-size: cover; background-position: center; min-height: 200px; }
.en-hero p { margin: 0 0 10px; font-size: 13px; line-height: 1.55; color: var(--text); }
.en-stat { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.en-stat > div { border: 1px solid var(--line); border-radius: 9px; padding: 10px 12px; }
.en-stat .l { font-size: 11.5px; color: var(--text-2); } .en-stat .v { font-size: 20px; font-weight: 800; color: var(--ink); line-height: 1.2; } .en-stat .s { font-size: 11.5px; color: var(--text-2); }
.en-mit { font-size: 12px; color: var(--text); line-height: 1.45; margin-top: 3px; } .en-mit b { color: var(--ink); }
`;
    document.head.appendChild(s);
  }

  /* ---------- one normalised row per project (Skyline live) ---------- */
  const HEALTH_TONE = { Attention: 'high', Watch: 'medium', 'On track': 'good' };
  const row = p => {
    const live = p.key === 'sbp';
    const f = live ? S.forecast() : null;
    const forecast = live ? f.completion : p.forecast;
    const risks = live ? D.risks.map(r => ({ id: r.id, title: r.title, owner: S.who(r.owner), score: S.riskScore(r.id).score })).sort((a, b) => b.score - a.score)
      : p.risks.map(r => ({ ...r }));
    const eac = r1(p.bacCr / p.cpi);
    return {
      p, key: p.key, live, name: p.name, img: p.img, bac: p.bacCr, actual: p.actual, planned: p.planned, gap: r1(p.actual - p.planned),
      spi: p.spi, cpi: p.cpi, baseline: p.baseline, forecast, slip: D.days(p.baseline, forecast), eac, cvEac: r1(eac - p.bacCr),
      exposureCr: live ? f.exposureCr : null, risks, high: risks.filter(r => r.score >= 15).length,
      critEvents: live ? S.counts().critical : 0, ws: p.workforce, safety: p.safety, quality: p.quality,
      go: live ? 'c-home' : `c-project/${p.key}/overview`,
    };
  };
  const rows = () => D.portfolio.map(row);

  /* ---------- prioritisation: a transparent score with the reasons that produced it ---------- */
  const priority = r => {
    const parts = [
      [Math.max(0, r.slip) * 1.5, r.slip > 0 ? `Handover forecast ${sd(r.slip)} against ${fd(r.baseline, 'y')}` : null],
      [Math.max(0, (1 - r.spi) * 300), r.spi < 1 ? `SPI ${r.spi.toFixed(2)}: ${Math.abs(r.gap)} pts behind plan` : null],
      [Math.max(0, (1 - r.cpi) * 400), r.cpi < 1 ? `CPI ${r.cpi.toFixed(3)}: EAC ${scr(r.cvEac)} over BAC (Estimated)` : null],
      [r.high * 6, r.high ? `${r.high} high risk${r.high > 1 ? 's' : ''} (score 15 or more)` : null],
      [r.critEvents * 8, r.critEvents ? `${r.critEvents} critical safety event open` : null],
      [r.quality.openNcrs * 0.8, r.quality.openNcrs >= 5 ? `${r.quality.openNcrs} open NCRs` : null],
    ];
    const score = Math.round(parts.reduce((s, x) => s + x[0], 0));
    return { score, reasons: parts.filter(x => x[1] && x[0] > 0).sort((a, b) => b[0] - a[0]).map(x => x[1]) };
  };

  /* ---------- SPI × CPI matrix (bubble = BAC) ---------- */
  const matrix = list => {
    const id = VQ.mount(el => {
      const W = Math.max(340, el.clientWidth), H = 360, pl = 46, pr = 18, pt = 14, pb = 38;
      const x0 = 0.92, x1 = 1.06, y0 = 0.96, y1 = 1.03;
      const X = v => pl + (W - pl - pr) * (v - x0) / (x1 - x0), Y = v => pt + (H - pt - pb) * (1 - (v - y0) / (y1 - y0));
      const maxB = Math.max(...list.map(r => r.bac));
      let g = '';
      /* quadrants: below 1.0 on both axes is behind plan and over cost */
      g += `<rect x="${pl}" y="${Y(1)}" width="${X(1) - pl}" height="${Y(y0) - Y(1)}" fill="var(--crit)" opacity=".07"/>`;
      g += `<rect x="${X(1)}" y="${pt}" width="${W - pr - X(1)}" height="${Y(1) - pt}" fill="var(--good)" opacity=".07"/>`;
      for (let v = x0; v <= x1 + 1e-9; v += 0.02) g += `<line x1="${X(v)}" x2="${X(v)}" y1="${pt}" y2="${H - pb}" stroke="var(--grid)"/><text x="${X(v)}" y="${H - pb + 15}" text-anchor="middle">${v.toFixed(2)}</text>`;
      for (let v = y0; v <= y1 + 1e-9; v += 0.01) g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--grid)"/><text x="${pl - 6}" y="${Y(v) + 4}" text-anchor="end">${v.toFixed(2)}</text>`;
      g += `<line x1="${X(1)}" x2="${X(1)}" y1="${pt}" y2="${H - pb}" stroke="var(--axis)" stroke-width="1.4"/><line x1="${pl}" x2="${W - pr}" y1="${Y(1)}" y2="${Y(1)}" stroke="var(--axis)" stroke-width="1.4"/>`;
      g += `<text x="${(pl + W - pr) / 2}" y="${H - 4}" text-anchor="middle">SPI · schedule performance (EV ÷ PV)</text>`;
      g += `<text transform="translate(11,${(pt + H - pb) / 2}) rotate(-90)" text-anchor="middle">CPI · cost performance</text>`;
      g += `<text class="q" x="${pl + 8}" y="${H - pb - 8}" style="fill:var(--crit-ink)">Behind plan, over cost</text>`;
      g += `<text class="q" x="${W - pr - 8}" y="${pt + 14}" text-anchor="end" style="fill:var(--good-ink)">Ahead, under cost</text>`;
      /* labels go right, left, below or above the bubble, whichever is clear of every bubble and earlier label */
      const bubbles = list.map(r => ({ r, cx: X(r.spi), cy: Y(r.cpi), rad: 10 + 18 * Math.sqrt(r.bac / maxB) }));
      const taken = bubbles.map(b => ({ x: b.cx - b.rad, y: b.cy - b.rad, w: b.rad * 2, h: b.rad * 2, own: b.r }));
      const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
      const place = b => {
        const w = Math.max(VQ.Viz.measure(b.r.name, 12, 700), VQ.Viz.measure(`${U.cr(b.r.bac)} · ${b.r.p.city}`, 10.5)) + 4, h = 28;
        const c = [[b.cx + b.rad + 6, b.cy - 14, 'start'], [b.cx - b.rad - 6 - w, b.cy - 14, 'end'], [b.cx - w / 2, b.cy + b.rad + 4, 'middle'], [b.cx - w / 2, b.cy - b.rad - 4 - h, 'middle']]
          .map(([x, y, a]) => ({ x, y, w, h, a }));
        const ok = c.find(q => q.x >= pl && q.x + q.w <= W - pr && q.y >= pt && q.y + q.h <= H - pb && !taken.some(t => t.own !== b.r && hit(q, t))) || c[0];
        taken.push({ ...ok, own: null });
        return ok;
      };
      bubbles.sort((a, b) => b.r.bac - a.r.bac).forEach(bb => {
        const r = bb.r, cx = bb.cx, cy = bb.cy, rad = bb.rad;
        const col = r.p.health === 'Attention' ? 'var(--crit)' : r.p.health === 'Watch' ? 'var(--warn)' : 'var(--good)';
        const lp = place(bb), anc = lp.a;
        const tx = anc === 'start' ? lp.x : anc === 'end' ? lp.x + lp.w : lp.x + lp.w / 2;
        const ty = lp.y + 12;
        const tip = `<b>${esc(r.name)}</b><br>SPI ${r.spi.toFixed(3)} · CPI ${r.cpi.toFixed(3)}<br>BAC ${U.cr(r.bac)} · ${esc(r.p.health)}`;
        g += `<g class="bb" data-go="${r.go}" data-tip="${esc(tip)}"><circle cx="${cx}" cy="${cy}" r="${rad}" fill="${col}" fill-opacity=".22" stroke="${col}" stroke-width="2"/>` +
          `<circle cx="${cx}" cy="${cy}" r="3" fill="${col}"/>` +
          `<text class="lb" x="${tx}" y="${ty}" text-anchor="${anc}">${esc(r.name)}</text><text class="ls" x="${tx}" y="${ty + 14}" text-anchor="${anc}">${U.cr(r.bac)} · ${esc(r.p.city)}</text></g>`;
      });
      el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${g}</svg>`;
    });
    return `<div class="en-mx chart" data-m="${id}" style="min-height:360px"></div>`;
  };

  /* diverging bars around zero (schedule days, cost) */
  const diverge = (items, fmt) => {
    const max = Math.max(1, ...items.map(i => Math.abs(i.v)));
    return items.map(i => `<div class="en-div" data-go="${i.go}" data-tip="${esc(i.tip || '')}"><div class="nm">${esc(i.label)}</div>
      <div class="trk"><i style="${i.v > 0 ? `left:50%;width:${i.v / max * 50}%;background:var(--crit)` : `right:50%;width:${-i.v / max * 50}%;background:var(--good)`}"></i></div>
      <div class="v ${i.v > 0 ? 'up-bad' : 'up-good'}">${fmt(i.v)}</div></div>`).join('');
  };

  /* =========================================================
     c-portfolio · overview
     ========================================================= */
  function overview() {
    const R = rows(), T = D.portfolioTotals;
    const atRisk = R.filter(r => r.slip > 0);
    const highRisks = R.reduce((s, r) => s + r.high, 0);
    const kpis = UI.kpis([
      { icon: 'briefcase', bg: 'bg-info', value: T.projects, label: 'Projects', delta: { text: `${U.cr(T.bacCr)} total BAC` } },
      { icon: 'trend', bg: T.actual < T.planned ? 'bg-warn' : 'bg-good', value: `${T.actual}%`, label: 'Portfolio progress (BAC-weighted)', delta: { text: `vs ${T.planned}% planned`, good: T.actual >= T.planned } },
      { icon: 'cal', bg: atRisk.length ? 'bg-crit' : 'bg-good', value: atRisk.length, label: 'Projects forecast late', delta: { text: atRisk.map(r => `${r.name.split(' ')[0]} ${sd(r.slip)}`).join(' · ') || 'none' } },
      { icon: 'alert', bg: 'bg-serious', value: highRisks, label: 'High risks (score 15+)', delta: { text: R.filter(r => r.high).map(r => `${r.name.split(' ')[0]} ${r.high}`).join(' · ') } },
      { icon: 'users', bg: 'bg-info', value: VQ.fmt(T.workforce), label: 'Workforce on site today', delta: { text: `of ${VQ.fmt(T.workforcePlanned)} planned`, good: T.workforce >= T.workforcePlanned } },
    ], 'g5');

    const card = r => {
      const gapTone = r.gap <= -3 ? 'var(--crit)' : r.gap < 0 ? 'var(--warn)' : 'var(--good)';
      return `<div class="card en-pc" data-go="${r.go}">
        <div class="ph" style="background-image:url(${D.img(r.img)})"><span class="hp">${UI.pill(r.p.health, HEALTH_TONE[r.p.health] === 'good' ? 'solid-good' : HEALTH_TONE[r.p.health] === 'high' ? 'solid-crit' : 'medium')}</span>
          <div class="t"><b>${esc(r.name)}</b><span>${esc(r.p.city)} · ${esc(r.p.kind)}</span></div></div>
        <div class="bd">
          <div class="stg"><span>Stage <b>${esc(r.p.stage)}</b></span><span>${U.cr(r.bac)}</span></div>
          <div class="en-prog" data-tip="${esc(`${r.actual}% actual vs ${r.planned}% planned`)}"><i style="width:${r.actual}%;background:${gapTone}"></i><b style="left:calc(${r.planned}% - 1px)"></b></div>
          <div class="pl"><span>Actual <b>${r.actual}%</b> · planned ${r.planned}%</span><span class="${r.gap < 0 ? 'up-bad' : 'up-good'}">${r.gap > 0 ? '+' : ''}${r.gap} pts</span></div>
          <div class="en-mini">
            <div><div class="l">Forecast completion</div><div class="v ${r.slip > 0 ? 'bad' : 'ok'}">${fd(r.forecast, 'y')}</div></div>
            <div data-tip="Baseline ${fd(r.baseline, 'y')}"><div class="l">Slip vs baseline</div><div class="v ${r.slip > 0 ? 'bad' : 'ok'}">${sd(r.slip)}</div></div>
            <div><div class="l">${r.live ? 'Delay exposure (L12)' : 'EAC − BAC'}</div><div class="v">${r.live ? U.money(r.exposureCr, 'Estimated') : `<span class="cx-amt est">${scr(r.cvEac)}<i>Estimated</i></span>`}</div></div>
            <div><div class="l">High risks · SPI / CPI</div><div class="v ${r.high ? 'bad' : ''}">${r.high} · ${r.spi.toFixed(2)} / ${r.cpi.toFixed(2)}</div></div>
          </div>
          <div class="go">${r.live ? 'Open the Project Command Center' : 'Open project profile'}${I('arrow')}</div>
        </div></div>`;
    };

    /* portfolio risks, highest first */
    const pr = R.flatMap(r => r.risks.slice(0, 3).map(k => ({ ...k, r }))).filter(k => k.score >= 12).sort((a, b) => b.score - a.score).slice(0, 7);
    const riskHtml = pr.map(k => `<div class="en-row click" ${k.r.live ? `data-do="ent|${k.id}"` : `data-go="c-project/${k.key || k.r.key}/risks"`}>
      <div class="cx-score ${k.score >= 15 ? 'crit' : 'warn'}">${k.score}</div><div><div class="tt">${esc(k.title)}</div><div class="ss">${esc(k.r.name)} · ${esc(k.owner)}</div></div>
      ${UI.pill(k.r.p.city, 'gray')}</div>`).join('');

    /* milestones in the next 60 days */
    const until = D.addDays(D.now.date, 60);
    const ms = R.flatMap(r => {
      const list = r.live ? D.milestones.filter(m => m.status !== 'Achieved').map(m => ({ name: m.name, bl: m.bl, fc: S.msFc(m.id), id: m.id }))
        : r.p.milestones.filter(m => m.status !== 'Achieved').map(m => ({ ...m }));
      return list.map(m => ({ ...m, r }));
    }).filter(m => m.fc >= D.now.date && m.fc <= until).sort((a, b) => a.fc < b.fc ? -1 : 1);
    const msHtml = ms.map(m => { const v = D.days(m.bl, m.fc);
      return `<div class="en-row click" ${m.id ? `data-do="ent|${m.id}"` : `data-go="c-project/${m.r.key}/schedule"`}>
        <div class="en-date"><b>${fd(m.fc).slice(0, 2)}</b><span>${fd(m.fc).slice(3)}</span></div>
        <div><div class="tt">${esc(m.name)}</div><div class="ss">${esc(m.r.name)} · baseline ${fd(m.bl, 'y')}</div></div>
        ${UI.pill(sd(v), v > 5 ? 'high' : v > 0 ? 'medium' : 'good')}</div>`; }).join('');

    return `${kpis}<div class="en-cards">${R.map(card).join('')}</div>
      <div class="grid g-5-3">
        ${UI.card('Where to look first · SPI × CPI, bubble size = budget', matrix(R), { icon: 'crosshair', right: '<a data-go="c-portfolio/compare">Compare and prioritise</a>' })}
        ${UI.card('Portfolio risks · score 12 and above', riskHtml, { icon: 'alert' })}
      </div>
      ${UI.card(`Milestones in the next 60 days · to ${fd(until, 'y')}`, msHtml, { icon: 'diamond' })}`;
  }

  /* =========================================================
     c-portfolio · compare
     ========================================================= */
  function compare() {
    const R = rows();
    const table = UI.table([
      { k: 'name', label: 'Project', fmt: (v, r) => `<a data-go="${r.go}"><b>${esc(v)}</b></a><div class="muted" style="font-size:11.5px">${esc(r.p.city)} · ${esc(r.p.stage)}</div>` },
      { k: 'bac', label: 'BAC', r: 1, fmt: v => U.cr(v) },
      { k: 'actual', label: 'Actual / plan', r: 1, fmt: (v, r) => `${v}% <span class="muted">/ ${r.planned}%</span>` },
      { k: 'spi', label: 'SPI', r: 1, fmt: v => `<b class="${v < .97 ? 'up-bad' : v < 1 ? '' : 'up-good'}">${v.toFixed(2)}</b>` },
      { k: 'cpi', label: 'CPI', r: 1, fmt: v => `<b class="${v < .98 ? 'up-bad' : v < 1 ? '' : 'up-good'}">${v.toFixed(3)}</b>` },
      { k: 'forecast', label: 'Forecast / baseline', fmt: (v, r) => `${fd(v, 'y')}<div class="muted" style="font-size:11.5px">${fd(r.baseline, 'y')} · ${sd(r.slip)}</div>` },
      { k: 'cvEac', label: 'EAC − BAC', r: 1, fmt: v => `<span class="cx-amt est">${scr(v)}<i>Est.</i></span>` },
      { k: 'ws', label: 'Workforce', r: 1, fmt: v => `${VQ.fmt(v.onSite)} <span class="muted">/ ${VQ.fmt(v.planned)}</span>` },
      { k: 'ltifr', label: 'LTIFR', r: 1, fmt: (v, r) => r.safety.ltifr.toFixed(2) },
      { k: 'nm', label: 'Near misses 30 d', r: 1, fmt: (v, r) => r.safety.nearMiss30 },
      { k: 'ncr', label: 'Open NCRs', r: 1, fmt: (v, r) => r.quality.openNcrs },
      { k: 'health', label: 'Health', fmt: (v, r) => UI.pill(r.p.health, HEALTH_TONE[r.p.health]) },
    ], R);

    const slip = diverge(R.map(r => ({ label: r.name, v: r.slip, go: r.go, tip: `Forecast ${fd(r.forecast, 'y')} vs baseline ${fd(r.baseline, 'y')}` })), sd);
    const cost = diverge(R.map(r => ({ label: r.name, v: r.cvEac, go: r.go, tip: `EAC ${U.cr(r.eac, 1)} = BAC ÷ CPI ${r.cpi.toFixed(3)} (Estimated)` })), scr);
    const short = r => r.name.split(' ')[0];
    const ltifr = VQ.C.hbars({ unit: 'per million hours', items: R.map(r => ({ label: short(r), value: r.safety.ltifr, text: r.safety.ltifr.toFixed(2), go: r.go,
      color: r.safety.ltifr >= .2 ? 'var(--crit)' : r.safety.ltifr >= .15 ? 'var(--warn)' : 'var(--good)', note: `${r.safety.manhoursM}M hours worked` })) });
    const nm = VQ.C.hbars({ unit: 'near misses reported, 30 days', items: R.map(r => ({ label: short(r), value: r.safety.nearMiss30, go: r.go, color: 'var(--s1)',
      note: `${r.ws.onSite} on site today` })) });
    const ncr = VQ.C.hbars({ unit: 'open NCRs', items: R.map(r => ({ label: short(r), value: r.quality.openNcrs, go: r.go, color: r.quality.openNcrs >= 5 ? 'var(--warn)' : 'var(--s7)',
      note: `${r.quality.closed30} closed in the last 30 days` })) });

    const ranked = R.map(r => ({ r, ...priority(r) })).sort((a, b) => b.score - a.score);
    const rankHtml = ranked.map((x, k) => `<div class="en-rank" data-go="${x.r.go}"><span class="n p${k + 1}">${k + 1}</span>
      <div><div class="tt">${esc(x.r.name)} ${UI.pill(x.r.p.health, HEALTH_TONE[x.r.p.health])}</div>
      <ul>${(x.reasons.length ? x.reasons : ['On or ahead of plan on schedule and cost; no high risks']).map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>
      <div class="sc"><b>${x.score}</b>priority</div></div>`).join('');

    return `${UI.card('Projects side by side', table, { icon: 'grid' })}
      <div class="grid g-2-1 mt">
        <div class="col">
          ${UI.card('Schedule variance · forecast vs baseline completion', slip, { icon: 'cal', right: '<span class="muted">days; red is late</span>' })}
          ${UI.card('Cost variance at completion · EAC − BAC (Estimated)', cost, { icon: 'rupee', right: '<span class="muted">₹ cr; red is over budget</span>' })}
          ${UI.card('Workforce today · on site minus planned', diverge(R.map(r => ({ label: r.name, v: -(r.ws.onSite - r.ws.planned), go: r.go,
            tip: `${VQ.fmt(r.ws.onSite)} on site of ${VQ.fmt(r.ws.planned)} planned` })), v => `${v > 0 ? '−' : v < 0 ? '+' : ''}${VQ.fmt(Math.abs(v))}`),
            { icon: 'users', right: '<span class="muted">people; red is short</span>' })}
        </div>
        ${UI.card('Prioritisation · where management attention goes first', rankHtml + `<p class="muted" style="font-size:12px;margin:10px 0 0">Score = schedule slip, SPI and CPI shortfall, high risks, critical events and open NCRs, each weighted; the bullets are the parts that scored.</p>`, { icon: 'flag' })}
      </div>
      <div class="grid g3">
        ${UI.card('Lost-time injury frequency (LTIFR)', ltifr, { icon: 'helmet' })}
        ${UI.card('Near misses reported · 30 days', nm + `<p class="muted" style="font-size:12px;margin:8px 0 0">More reports usually means better reporting, not a less safe site.</p>`, { icon: 'eye' })}
        ${UI.card('Open NCRs', ncr, { icon: 'ruler' })}
      </div>`;
  }

  /* =========================================================
     c-project/:id
     ========================================================= */
  /* mitigations for the other projects' top risks (Skyline's come from its own risk register) */
  const MITIGATIONS = {
    hpo: [
      ['Customs broker escalation and a bonded-warehouse release for the 14 held crates; air-freight two floors of glass as a stopgap.', 'In progress'],
      ['Factory acceptance test brought forward; second chiller supplier pre-qualified as a fallback.', 'In progress'],
      ['External works resequenced to covered areas first; drainage before paving.', 'Planned'],
    ],
    ctc: [
      ['Dedicated PT crew contracted from February; stressing sequence fixed a week ahead.', 'In progress'],
      ['Second labour camp block approved; occupancy reviewed weekly against the headcount plan.', 'In progress'],
      ['Night pours and ice in the mix from March; curing compound on all slabs.', 'Planned'],
    ],
    rvr: [
      ['Two extra snag teams on towers 4–5; daily close-out targets by floor.', 'In progress'],
      ['Fire NOC and lift licences filed; liaison officer tracking the OC file weekly.', 'In progress'],
      ['Commissioning slots booked with the lift OEM for January; spares on site.', 'Complete'],
    ],
  };
  const project = key => key && key !== 'sbp' ? D.projectByKey(key) : null;

  function pOverview(ctx) {
    const p = ctx.item, r = row(p);
    const kpis = UI.kpis([
      { icon: 'trend', bg: r.gap < 0 ? 'bg-warn' : 'bg-good', value: `${r.actual}%`, label: 'Complete', delta: { text: `vs ${r.planned}% planned`, good: r.gap >= 0 } },
      { icon: 'gauge', bg: r.spi < 1 ? 'bg-warn' : 'bg-good', value: r.spi.toFixed(2), label: 'SPI', delta: { text: 'EV ÷ PV' } },
      { icon: 'rupee', bg: r.cpi < 1 ? 'bg-warn' : 'bg-good', value: r.cpi.toFixed(3), label: 'CPI', delta: { text: `EAC ${U.cr(r.eac, 1)} (Estimated)` } },
      { icon: 'cal', bg: r.slip > 0 ? 'bg-crit' : 'bg-good', value: fd(r.forecast, 'y'), label: 'Forecast completion', delta: { text: `${sd(r.slip)} vs ${fd(r.baseline, 'y')}`, good: r.slip <= 0 } },
      { icon: 'users', bg: 'bg-info', value: VQ.fmt(r.ws.onSite), label: 'On site today', delta: { text: `of ${VQ.fmt(r.ws.planned)} planned`, good: r.ws.onSite >= r.ws.planned } },
    ], 'g5');
    const P6 = p.progress6;
    const curve = VQ.Viz.scurve({ h: 240, labels: P6.labels, planned: P6.planned, actual: P6.actual, asOf: P6.labels.length - 1, asOfLabel: 'Dec 26',
      ...(() => { /* axis in whole steps of 5 so the ticks read 20, 30, 40 … */
        const lo = Math.floor(Math.min(...P6.planned, ...P6.actual) / 10) * 10, step = Math.ceil((Math.max(...P6.planned, ...P6.actual) + 2 - lo) / 4 / 5) * 5;
        return { yMin: lo, yMax: lo + step * 4, yTicks: 4 }; })() });
    const done = p.milestones.filter(m => m.status === 'Achieved').length;
    const next = p.milestones.find(m => m.status !== 'Achieved');
    const hero = `<div class="en-hero"><div class="ph" style="background-image:url(${D.img(p.img)})"></div><div>
        <p>${esc(p.summary)}</p>
        ${UI.kv([['briefcase', 'Client', esc(p.client)], ['building', 'Type', esc(p.kind)], ['layers', 'Stage', `<b>${esc(p.stage)}</b> · ${done} of ${p.milestones.length} milestones achieved`],
          ['diamond', 'Next milestone', next ? `${esc(next.name)} · ${fd(next.fc, 'y')} <span class="${D.days(next.bl, next.fc) > 0 ? 'up-bad' : 'up-good'}">${sd(D.days(next.bl, next.fc))}</span>` : 'All achieved'],
          ['rupee', 'Budget at completion', U.cr(p.bacCr)]])}</div></div>`;
    const wsPct = Math.round(r.ws.onSite / r.ws.planned * 100);
    const stat = (l, v, s) => `<div><div class="l">${l}</div><div class="v">${v}</div><div class="s">${s}</div></div>`;
    return `${kpis}
      ${UI.card(esc(p.name), hero, { icon: 'briefcase' })}
      <div class="grid g-2-1 mt">
        ${UI.card('Progress · last 6 months, planned vs actual', curve, { icon: 'trend' })}
        ${UI.card('Workforce today', `<div class="en-stat" style="grid-template-columns:1fr 1fr">${stat('On site', VQ.fmt(r.ws.onSite), `of ${VQ.fmt(r.ws.planned)} planned`)}${stat('Attendance', `${wsPct}%`, r.ws.onSite >= r.ws.planned ? 'above plan' : `${VQ.fmt(r.ws.planned - r.ws.onSite)} short`)}</div>
          <div class="mt">${VQ.C.meter(Math.min(100, wsPct), wsPct >= 98 ? 'good' : wsPct >= 92 ? 'warn' : 'crit')}</div>
          <div class="cm-sec" style="font-size:11px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:var(--text-2);margin:14px 0 2px">Next milestones</div>
          ${p.milestones.filter(m => m.status !== 'Achieved').slice(0, 3).map(m => { const v = D.days(m.bl, m.fc);
            return `<div class="en-row click" data-go="c-project/${p.key}/schedule"><div class="en-date"><b>${fd(m.fc).slice(0, 2)}</b><span>${fd(m.fc, 'ms')}</span></div>
              <div><div class="tt">${esc(m.name)}</div><div class="ss">baseline ${fd(m.bl, 'y')}</div></div>${UI.pill(sd(v), v > 5 ? 'high' : v > 0 ? 'medium' : 'good')}</div>`; }).join('')}`,
          { icon: 'users' })}
      </div>
      <div class="grid g2">
        ${UI.card('Safety', `<div class="en-stat">${stat('LTIFR', p.safety.ltifr.toFixed(2), 'per million hours')}${stat('Near misses', p.safety.nearMiss30, 'reported, 30 days')}${stat('Hours worked', `${p.safety.manhoursM}M`, 'project to date')}</div>`, { icon: 'helmet' })}
        ${UI.card('Quality', `<div class="en-stat">${stat('Open NCRs', p.quality.openNcrs, 'awaiting close-out')}${stat('Closed', p.quality.closed30, 'NCRs, last 30 days')}${stat('Close-out rate', `${Math.round(p.quality.closed30 / (p.quality.closed30 + p.quality.openNcrs) * 100)}%`, 'of NCRs raised or open')}</div>`, { icon: 'ruler' })}
      </div>`;
  }

  function pSchedule(ctx) {
    const p = ctx.item;
    const st = m => m.status === 'Achieved' ? 'done' : m.status === 'At risk' ? 'risk' : m.status === 'Watch' ? 'watch' : '';
    const rowsG = p.milestones.map((m, k) => ({ id: `M${k + 1}`, name: m.name, blStart: m.bl, blFinish: m.bl, fcStart: m.fc, fcFinish: m.fc, milestone: true,
      status: m.status === 'Achieved' ? 'done' : m.status, tone: st(m) === 'risk' ? 'crit' : st(m) === 'watch' ? 'warn' : st(m) === 'done' ? 'good' : 'blue' }));
    const gantt = VQ.Viz.gantt({ rows: rowsG, today: D.now.date, labelW: 240, labelTitle: 'Milestone' });
    const table = UI.table([
      { k: 'name', label: 'Milestone', fmt: v => `<b>${esc(v)}</b>` },
      { k: 'bl', label: 'Baseline', fmt: v => fd(v, 'y') },
      { k: 'fc', label: 'Forecast / actual', fmt: v => fd(v, 'y') },
      { k: 'v', label: 'Variance', r: 1, fmt: (v, m) => { const d = D.days(m.bl, m.fc); return `<span class="${d > 0 ? 'up-bad' : 'up-good'}">${sd(d)}</span>`; } },
      { k: 'status', label: 'Status', fmt: v => UI.pill(v, v === 'Achieved' || v === 'On track' ? 'good' : v === 'Watch' ? 'medium' : 'high') },
    ], p.milestones);
    const r = row(p);
    return `${UI.card('Milestones · baseline vs forecast', gantt, { icon: 'gantt', right: `<span class="muted">Handover ${fd(r.forecast, 'y')} · ${sd(r.slip)}</span>` })}
      <div class="grid g-2-1 mt">
        ${UI.card('Milestone register', table, { icon: 'diamond' })}
        ${UI.card('What drives the forecast', `<p class="en-mit" style="font-size:12.5px;margin:0 0 10px">${esc(p.summary)}</p>
          ${UI.kv([['gauge', 'SPI', `${r.spi.toFixed(2)} · ${r.gap > 0 ? '+' : ''}${r.gap} pts vs plan`], ['cal', 'Handover', `${fd(r.forecast, 'y')} · ${sd(r.slip)}`],
            ['alert', 'Top schedule risk', `${esc(p.risks[0].title)} <span class="muted">(${p.risks[0].score})</span>`],
            ['flag', 'Mitigation', esc((MITIGATIONS[p.key] || [])[0] ? MITIGATIONS[p.key][0][0] : '–')]])}
          <div class="mt">${UI.btn('Risks and owners', { sm: 1, go: `c-project/${p.key}/risks`, icon: 'arrow' })}</div>`, { icon: 'route' })}
      </div>`;
  }

  function pRisks(ctx) {
    const p = ctx.item, M = MITIGATIONS[p.key] || [];
    const list = p.risks.map((k, i) => ({ ...k, mit: M[i] })).sort((a, b) => b.score - a.score);
    const html = list.map(k => `<div class="en-row" style="grid-template-columns:36px minmax(0,1fr) auto;align-items:flex-start">
      <div class="cx-score ${k.score >= 15 ? 'crit' : k.score >= 8 ? 'warn' : 'good'}">${k.score}</div>
      <div><div class="tt">${esc(k.title)}</div><div class="ss">Owner: ${esc(k.owner)}</div>${k.mit ? `<div class="en-mit"><b>Mitigation.</b> ${esc(k.mit[0])}</div>` : ''}</div>
      ${k.mit ? UI.pill(k.mit[1], k.mit[1] === 'Complete' ? 'good' : k.mit[1] === 'In progress' ? 'medium' : 'gray') : ''}</div>`).join('');
    const bars = VQ.C.hbars({ max: 25, unit: 'likelihood × impact (max 25)', items: list.map(k => ({ label: k.title, value: k.score, text: String(k.score),
      color: k.score >= 15 ? 'var(--crit)' : k.score >= 8 ? 'var(--warn)' : 'var(--good)', note: `Owner: ${k.owner}` })) });
    return `<div class="grid g-2-1">
        ${UI.card('Top risks · owners and mitigations', html, { icon: 'alert' })}
        ${UI.card('Risk scores', bars + `<p class="muted" style="font-size:12px;margin:10px 0 0">Scores are likelihood × impact on a 1–5 scale each; 15 or more is high.</p>`, { icon: 'gauge' })}
      </div>`;
  }

  VQ.screen('c-portfolio', {
    ws: 'construction', title: 'Enterprise Command Center', sub: () => `${esc(D.enterprise.name)} · ${D.portfolio.length} projects`,
    crumbs: [['Enterprise']],
    tabs: [['overview', 'Portfolio'], ['compare', 'Compare & prioritise']],
    views: { overview: { render: overview }, compare: { render: compare } },
  });

  /* c-project/sbp has no profile of its own: Skyline is the Project Command Center */
  let lastKey = null;
  VQ.screen('c-project', {
    ws: 'construction', rail: 'c-portfolio',
    param: key => { lastKey = key; return project(key); },
    get fallback() { return lastKey === 'sbp' ? 'c-home' : 'c-portfolio'; },
    title: ctx => esc(ctx.item.name), sub: ctx => `${esc(ctx.item.city)} · ${esc(ctx.item.kind)} · client ${esc(ctx.item.client)}`,
    crumbs: ctx => [['Enterprise', 'c-portfolio'], [esc(ctx.item.name)]],
    headRight: ctx => `${UI.pill(ctx.item.health, HEALTH_TONE[ctx.item.health])} <span class="muted" style="font-size:12.5px;margin-left:6px">${esc(ctx.item.stage)}</span>`,
    tabs: [['overview', 'Overview'], ['schedule', 'Schedule'], ['risks', 'Risks']],
    views: { overview: { render: pOverview }, schedule: { render: pSchedule }, risks: { render: pRisks } },
  });
})();

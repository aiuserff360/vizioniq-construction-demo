# VizionIQ for Construction — build plan and contract

This file is the single contract for everyone building this app. Read it fully before writing code.
Product: **VizionIQ for Construction** · tagline **From Site Visibility to Project Intelligence.** · positioning: Connected Visual and Operational Intelligence for Construction Management.

## 0. Foundations

- Base: the VizionIQ refinery demo (https://github.com/aiuserff360/vizioniq-refinery-demo, one commit `3fda979`). A read-only copy is at
  `/private/tmp/claude-501/s/478908384765/scratchpad/ref-repo/`. **Read its `js/refinery/*.js` to copy patterns.** Never modify it.
- This project: `/Users/tejussankar/Development/Work/VizionIQ-construction/`. Static site, no build step, no frameworks, no npm. Plain JS files loaded by `index.html` in order. GitHub Pages ready (`.nojekyll`).
- Engine files copied from the refinery and reused as-is: `css/styles.css`, `css/infra.css`, `js/core.js` (plus a small additive extension, §4), `js/charts.js` (VQ.C), `js/ui.js` (VQ.UI). Read them before writing a screen — they hold `VQ.screen`, `VQ.UI.card/kpis/list/table/cam/chain/factors/actions/timeline/vtimeline/insight/kv/facts/pill/seg/btn`, `VQ.C.line/bars/hbars/donut/heat/spark/meter`.
- `archive/` holds the old demo the user rejected. Do not read it for ideas, do not link to it.

### What the user rejected (never do these)
One scenario stretched over identical template pages · projects that show "available for X only" · disclaimers on every panel · no imagery · fake visuals (skewed boxes, chip rows called a graph) · Unicode-glyph icons · generic KPI-tile walls · charts whose title doesn't match what they plot · buttons that do nothing · hand-minified code.

### What the user liked in the refinery (do these)
A guided story (bottom demo bar) · evidence first: real photos with detection boxes, confidence, frame strips · one incident followed through tabs (overview → evidence → root cause → impact → response) · specific numbers that add up across screens · forecasts with "if nothing changes" vs "with the recommended actions" · one honest caveat where it matters (confidence, "probable cause, not a finding") · plain specific writing · one site plan reused with different layers · SVG icon set.

### Known refinery weaknesses to fix, not copy
Stacked slogans (keep ONE tagline) · labels overlapped by pins/callouts (nudge pins; check every map) · detection label hidden under the camera chip (keep boxes below the top 14% of a frame or put the label below the box) · KPI row on every page (use at most one KPI strip per screen, ≤5 tiles, and only where it earns its place; many screens should open with a visual instead) · toast-only buttons for core actions (interventions must change state) · desktop-only header (hide header taglines under 900px).

## 1. Demo world (fixed facts — use exactly)

Demo moment: **Fri, 11 Dec 2026 · 09:20 AM IST**. Weather now: Partly cloudy · 24°C · wind 9 km/h E. Rain: 8 Dec 31 mm, 9 Dec 7 mm (north-east monsoon tail). Currency ₹, Indian format (`VQ.fmt` uses en-IN), crore/lakh.

**Project: Skyline Business Park**, Whitefield, Bengaluru. Grade-A office campus. Client: Skyline Realty Developers. Main contractor: Meridian Infra Projects. PMC: Vantage Project Consultants. Start 02 Mar 2025. Baseline completion **30 Jun 2027**. Budget at completion (BAC) **₹860 cr**.

Buildings (budget weight → project progress is the budget-weighted mean):
| id | name | levels | budget | stage | actual | planned |
|---|---|---|---|---|---|---|
| A | Tower A | G+21 (L0–L21) | ₹300 cr | Structure topped out 14 Oct 2026; MEP, facade, finishes | 81% | 83% |
| B | Tower B | G+18 (L0–L18) | ₹250 cr | RCC frame: L11 slab poured 26 Nov; **L12 slab in progress** | 54% | 62% |
| C | Tower C | G+16 (L0–L16) | ₹220 cr | RCC frame: L9 slab poured 07 Dec; slightly ahead | 49% | 48% |
| P | Podium, basements B1–B2 & site infrastructure | B2–L0 | ₹90 cr | Basement structure complete; MEP, STP, substation, roads | 71% | 74% |
Project actual/planned = budget-weighted (compute in data.js, round to 0.1). EVM: PV = planned% × BAC, EV = actual% × BAC, AC (confirmed, certified to date) = EV ÷ 0.973; CPI = EV/AC, SPI = EV/PV, EAC = BAC ÷ CPI. Show confirmed (AC, certified) vs estimated (exposure, EAC) with distinct labels and styling everywhere.

Contractors (fictional): Meridian Infra Projects (main), Apex Structures (RCC frame Towers B & C), Ironclad Rebar Works (rebar fixing), Kinetic MEP Services, Glazetech Facades (Tower A facade), SafeEdge Scaffolding & Access (edge protection, scaffold), Craneworks Rentals (TC-01..03, MC-50), Prime RMC (ready-mix concrete), Stonecraft Finishes (Tower A finishes). Suppliers: SteelCo Distributors (rebar, PO-214), MetroSteel Traders (alternate rebar), Prime RMC.

Workforce today (aggregate only, never named individual workers): **1,146 on site vs 1,240 planned**. Tower B 388 vs 430. Rebar crew CREW-B12-RF (Ironclad) **22 of 30** fixers. Crews per tower/contractor must sum to the totals.

Equipment: TC-01 (luffing jib, 12 t, serves Tower A + reach over Tower B north half), **TC-02 (Tower B, DOWN since 09 Dec 14:10 — slewing-drive hydraulic motor fault; part ETA 12 Dec 10:00; work order WO-87)**, TC-03 (Tower C), CP-01 truck-mounted concrete pump 42 m boom, CP-02 static line pump (Tower B), PH-A/PH-B/PH-C passenger-material hoists, EX-07 excavator (basement ramp, utilities trench), MC-50 50 t mobile crane (on-call hire from Craneworks, ₹2.4 lakh/day), TH-01 telehandler, FL-01/FL-02 forklifts. Utilisation: TC-01 82%, TC-03 76%, TC-02 0% for 43 h.

Material scenario: **PO-214, SteelCo, Fe550D rebar: 42 t ordered, 24 t delivered, 18 t outstanding; due 07 Dec; revised ETA 12 Dec 18:00** (truck availability on the Hosur Road corridor). Alternate: MetroSteel can deliver 10 t on 12 Dec 07:00 at ₹6,000/t premium over PO rate.

Cameras/sensors: 48 cameras (36 fixed, 8 PTZ, 4 crane-mounted hook/jib cams) + weekly drone reality-capture survey (Drone DR-1, last flown Mon 07 Dec). 46 of 48 online. Key camera: **CAM-B12N** (crane-mounted jib cam over Tower B north workfront). Sensors: rain gauge, wind anemometer on each crane, hoist load cells, concrete maturity sensors in Tower C L9 slab.

### The five connected scenarios (all on the same data)
Tower B Level 12 slab (activity ACT-B12-SLAB). Baseline pour **Tue 08 Dec 2026**. If nothing changes, forecast pour **Thu 17 Dec** (**9 days late**). Slab cycle planned 7 days; recent actual 9.5 days.
Contributing factors (weights sum 100): rebar shortage PO-214 (42), TC-02 downtime (24), rebar crew at 22/30 (21), rain 8–9 Dec lost 1.5 shifts (13).
Project-level: 12 days of earlier slip already in the forecast (monsoon Aug–Sep + Tower A facade lead time) → baseline 30 Jun 2027 + 12 = 12 Jul 2027; plus the L12 slip (9 days if nothing changes) → **forecast completion 21 Jul 2027**. Critical-path delay cost ₹42 lakh/day (prolongation: site overheads, crane and hoist hire, PMC, escalation) → 9 days = **₹3.78 cr estimated exposure**.
Recovery options (Schedule & Commercial):
- A · Do nothing: L12 +9 days, completion 21 Jul 2027, exposure ₹3.78 cr.
- B · Expedite PO-214 balance + share TC-01 lifts on night shift + move 8 fixers from Tower C: recovers 3 days → +6, 18 Jul 2027, exposure ₹2.52 cr + action cost ₹0.09 cr.
- C · (recommended) B + MetroSteel 10 t alternate + MC-50 mobile crane for 3 days + pour L12 in two segments (north bay first): recovers 6 days → +3, 15 Jul 2027, exposure ₹1.26 cr + action cost ₹0.18 cr.
The live forecast must be DERIVED from intervention state (§4): each recovery intervention carries `recoversDays`; days recovered count once the intervention is In progress or later (cap at 6). Changing status anywhere updates the forecast, exposure and KPIs everywhere.

1. **Schedule delay (Tower B L12 slab)** — anchor event EV-01.
2. **Safety: unprotected slab edge, Tower B L12 north workfront** — EV-02, Critical. CAM-B12N frame shows a 6 m gap in the edge guardrail with two workers within 2 m of the edge, no harness tie-off visible; detected 08:52 today, 94% confidence. Requirement: site procedure HSE-WAH-04 (work at height: edge protection on all open slab edges; 100% tie-off within 2 m of an unprotected edge). Responsible: SafeEdge Scaffolding & Access (edge protection) + Apex Structures (workfront supervisor). Actions: stop work at north edge, reinstate guardrail panels, toolbox talk; closure needs a verification photo + safety officer sign-off.
3. **Quality: rebar spacing deviation before the L12 pour** — EV-03. Bay B2–C3 (north workfront) top mat: drawing **S-B-12-042 Rev C** specifies T16 @ 150 c/c; visual measurement suggests ~190 c/c on 4 bars (confidence 81%; "visual estimate, field tape check required"). Hold point ITP-STR-07 (pre-pour inspection). Catching it now: re-space before pour, ₹2.6 lakh, done while waiting for steel → **adds 0 days** to the critical path. If missed: post-pour investigation/strengthening ~₹48 lakh and ~12 days. Approval to pour is given only by the authorized structural engineer (Vantage PMC structural lead, role "Engineer of Record's representative"); the app records the approval, it never grants it.
4. **Material: PO-214 rebar delivery delayed** — EV-04. Dependent work: Tower B L12 slab top mat (11 t), Tower B L13 columns (5 t), Tower C L10 slab bottom mat (2 t) = 18 t. Options: wait (ETA 12 Dec 18:00), MetroSteel 10 t on 12 Dec 07:00, resequence L12 into two pours.
5. **Equipment: TC-02 downtime** — EV-05. Affects: L12 rebar lifts (planned 36 lifts/day on Tower B, now 14 via TC-01 reach), L12 formwork shifting, L13 column cage lifts, Tower B MEP riser material lifts. Alternatives: TC-01 night-shift lifts (+12 lifts/day), MC-50 mobile crane 3 days (+10 lifts/day north side).

Tower B floor grid (all floors): columns A–F west→east, rows 1–7 north→south. North zone = rows 1–3 (north slab edge along grid line 1), Core = C–D × 4–5 (lifts/stairs), South zone = rows 5–7, East/West = columns E–F / A–B. North workfront WF-B12-N covers A–F × 1–3 and is within TC-01's reach. The L12 two-segment option pours the north segment first (13 Dec, needs the B2–C3 re-spacing cleared at hold point ITP-STR-07 the day before) and the south segment once PO-214 lands.

### Event register (14 active; counts must be derived from data)
| id | domain | title | sev | where | detected |
|---|---|---|---|---|---|
| EV-01 | Schedule | Tower B L12 slab 3 days behind (pour 9 days late if nothing changes) | High | Tower B · L12 | 11 Dec 06:00 (schedule sync) |
| EV-02 | Safety | Unprotected slab edge, north workfront | Critical | Tower B · L12 · North | 11 Dec 08:52 |
| EV-03 | Quality | Top-mat rebar spacing exceeds drawing, bay B2–C3 | High | Tower B · L12 · Bay B2–C3 | 11 Dec 08:31 |
| EV-04 | Materials | PO-214 rebar: 18 t outstanding, 4 days late | High | Gate 2 / Rebar yard | 07 Dec 17:00 |
| EV-05 | Equipment | TC-02 down: slewing-drive hydraulic fault | High | Tower B · crane TC-02 | 09 Dec 14:10 |
| EV-06 | Safety | Person inside excavator swing radius, basement ramp | High | Podium · basement ramp | 11 Dec 08:05 |
| EV-07 | Safety | Hot work without fire watch near stored insulation | High | Podium · B1 plant room | 11 Dec 07:48 |
| EV-08 | Workforce | Rebar crew at 22 of 30 for third day | Medium | Tower B · L12 | 11 Dec 08:00 (attendance) |
| EV-09 | Quality | Honeycombing on column C-07 after stripping | Medium | Tower C · L8 | 10 Dec 16:20 |
| EV-10 | Engineering | MEP sleeve clash with beam B-16-07 (RFI-118) | Medium | Tower A · L16 | 10 Dec 11:05 |
| EV-11 | Safety | Hard hat missing, two workers | Medium | Tower C · L9 deck | 11 Dec 08:40 |
| EV-12 | Safety | Debris blocking stair core | Medium | Tower A · L14 | 11 Dec 07:15 |
| EV-13 | Materials | Cement bags on bare ground, no cover | Low | Yard 2 | 10 Dec 17:30 |
| EV-14 | Equipment | Hoist PH-B overload trip | Low | Tower B · hoist PH-B | 11 Dec 07:55 |
→ 1 critical, 6 high, 5 medium, 2 low. Each event: domain, title, sev, location chain (tower/floor/zone/workfront), detectedAt, source (camera/sensor/system), confidence (vision events only), activity, requirement/reference, responsible stakeholder(s), evidence frames (images + boxes), probable causes, downstream impacts, recommended interventions (ids), linked events, linked risks, entity ids.

### Other projects (Enterprise) — each has REAL content: a project profile screen, not a placeholder
| id | name | city | type | BAC | actual/planned | stage | health |
|---|---|---|---|---|---|---|---|
| sbp | Skyline Business Park | Bengaluru | Office campus, 3 towers | ₹860 cr | (derived) | Frame + MEP | Attention |
| hpo | Harbour Point Offices | Chennai | 2-tower office | ₹540 cr | 76 / 78 | Facade + finishes | Watch |
| ctc | Cedar Tech Campus | Hyderabad | IT campus, 4 blocks | ₹720 cr | 41 / 40 | Frame | On track |
| rvr | Riverside Residences | Pune | Residential, 5 towers | ₹610 cr | 88 / 87 | Finishes + handover | On track |
Each non-Skyline project carries: SPI/CPI, forecast completion, workforce, top 3 risks, 4–6 milestones, 6-month progress series, safety (LTIFR, near misses 30d), quality (open NCRs). Portfolio totals are derived sums/weighted means.

## 2. File layout and ownership (one owner per file — never edit a file you don't own; ask the orchestrator via your final report)

```
index.html                       orchestrator
css/styles.css, css/infra.css    engine (do not edit)
css/cx.css                       orchestrator (shell/workspace overrides, header, side panel)
css/cx-spatial.css               SPATIAL agent
css/cx-viz.css                   VIZ agent
js/core.js charts.js ui.js       engine (+ orchestrator-owned extension block in core.js)
js/workspaces.js journey.js      orchestrator
js/construction/media-a.js       IMAGES-A agent   (VQ.cxMedia entries for its images)
js/construction/media-b.js       IMAGES-B agent
js/construction/data.js          FOUNDATION agent (VQ.cx — all data + ontology + helpers)
js/construction/state.js         FOUNDATION agent (VQ.cxs — interventions, selection, as-of, derived metrics, actions)
js/construction/panel.js         FOUNDATION agent (VQ.cxp — side panel: entity card, assign/status forms; VQ.cxu shared UI helpers)
js/construction/site.js          SPATIAL agent    (VQ.Site site plan, VQ.Bim tower/floor views)
js/construction/viz.js           VIZ agent        (VQ.Viz gantt, s-curve, dependency graph, knowledge graph, evm, heat)
js/construction/<screen>.js      one SCREEN agent each (§3)
assets/img/cx-*.jpg              IMAGES agents (+ assets/CREDITS.md: IMAGES-A writes the header + its rows; IMAGES-B appends its rows in assets/CREDITS-b.md, orchestrator merges)
```
Screen-specific CSS: inject once from the screen's own JS (pattern: `if(!document.getElementById('css-x')){const s=document.createElement('style');s.id='css-x';s.textContent='...';document.head.appendChild(s)}`), prefixed with a class unique to that screen.

## 3. Routes (exact keys — the journey and rail depend on them)

| route | file | views (tab keys) |
|---|---|---|
| `c-portfolio` | enterprise.js | `overview` Portfolio · `compare` Compare & prioritise |
| `c-project/:id` (id = hpo, ctc, rvr; `sbp` → go `c-home`) | enterprise.js | `overview` · `schedule` · `risks` |
| `c-home` | home.js | `main` (Project Command Center, no tabs) |
| `c-site` | site-explorer.js | `site` Site plan · `building` Building · `floor` Floor & workfront · `history` Site history |
| `c-progress` | progress.js | `overview` · `towers` Buildings & floors · `sequence` Sequence & critical path · `evidence` Visual progress |
| `c-safety` | safety.js | `overview` · `events` Observations · `performance` Contractors & zones |
| `c-quality` | quality.js | `overview` · `inspections` Inspections & hold points · `ncr` NCRs & rework |
| `c-workforce` | workforce.js | `overview` Deployment · `productivity` Productivity & constraints |
| `c-equipment` | equipment.js | `fleet` Fleet · `crane` Crane TC-02 impact · `maintenance` Maintenance |
| `c-materials` | materials.js | `inventory` Inventory · `deliveries` Deliveries · `logistics` Yards & gates |
| `c-engineering` | engineering.js | `bim` Model vs site · `drawings` Drawings & revisions · `rfi` RFIs & approvals |
| `c-commercial` | commercial.js | `schedule` Schedule · `evm` Earned value · `recovery` Recovery scenarios |
| `c-risks` | risks.js | `register` Risk register · `interventions` Interventions · `outcomes` Outcomes |
| `c-event/:id` (EV-01…EV-14; rail highlights c-risks) | event.js | `overview` · `evidence` · `cause` Root cause · `impact` Impact · `act` Intervention · `verify` Verification |
| `c-graph` | graph.js | `explore` Explore · `ontology` Ontology |
| `c-reports` | reports.js | `main` Reports · `analytics` Analytics |

Every view must be real and complete. No "coming soon", no "available only for", no lorem.

## 4. Shared APIs (contract between agents)

### 4.1 Core extension (orchestrator, in core.js)
- `data-do="name|arg1|arg2"` → calls `VQ.do[name](arg1, arg2, el)`. FOUNDATION registers handlers in `VQ.do`. After a state change call `VQ.render(true)`.
- `VQ.side.open(html, {wide})` / `VQ.side.close()` — right-hand drawer (`#side`). Esc closes. `VQ.render` keeps it open.
- Header shows the demo moment from the workspace (`date`, `time`) and a single "Demo data" chip.

### 4.2 Data — `VQ.cx` (data.js)
Plain data + pure helpers. No DOM. Every entity has a globally unique `id` with a type prefix and a `type` matching an ontology class. Required collections (arrays unless noted):
`now`, `project`, `portfolio`, `buildings` (A,B,C,P), `levels(bid)` → per-level rows {id:'LV-B12', bid, n, label:'L12', status, structure%, mep%, facade%, finishes%, plannedBy, actualOn}, `zones` (site-plan zones, see 4.4), `floorZones` (N,S,E,W,Core per level as needed), `workfronts`, `packages` (work packages: Structure/MEP/Facade/Finishes/Infra per building), `activities` (schedule: id, name, bid, level, pkg, blStart, blFinish, fcStart, fcFinish, pct, preds[], critical, status), `milestones`, `contractors`, `crews`, `equipment`, `materials`, `suppliers`, `pos`, `deliveries`, `drawings`, `specs`, `bimObjects`, `rfis`, `cameras`, `sensors`, `observations` (raw detections incl. closed/historical ones), `inspections`, `ncrs`, `events` (§1 register), `hazards`, `defects`, `deviations`, `risks` (R-01…, ≥10), `dependencies`, `costs`, `interventions` (seed state, see 4.3), `stakeholders` (roles, not real people; e.g. "Tower B Construction Manager (Meridian)"), `outcomes`, `evm` (monthly series Mar 2025→Dec 2026 PV/EV/AC + forecast to Jul 2027), `workforceSeries` (14 days planned/actual by building), `progressSeries` (weekly planned/actual by building, 12 weeks, for the as-of slider), `history` (weekly site snapshots: date, label, progress by building, photo, notes), `recovery` (options A/B/C), `weather` (10 days).
`ontology`: `{ classes: {Project:{label,icon,color}, …all 34 classes in the brief}, relations: ['belongs to','located within','assigned to','responsible for','depends on','requires','consumes','observed by','deviates from','contributes to','impacts','mitigated by','verified by'] }`.
`edges`: array of `[fromId, relation, toId]` — the knowledge graph; must connect every event to its location, activity, contractor, evidence camera, requirement, risks and interventions; scenario chains must be walkable (EV-04 → PO-214 → MAT rebar → ACT-B12-SLAB → MS-B12 → schedule/cost).
Helpers: `get(id)`, `links(id)` → `[{rel, dir:'out'|'in', id, ent}]`, `neighbors(id, depth)`, `path(fromId, toId)` (BFS), `eventsAt(locationId)`, `byType(type)`, `name(id)`, `img(file)`.

### 4.3 State — `VQ.cxs` (state.js)
Persisted with `VQ.store` key `cx.state`. Seed comes from `VQ.cx.interventions`.
- Intervention: `{id, title, eventIds[], riskIds[], kind, owner (stakeholder id), due, status, recoversDays?, cost?, needsApprovalBy? (role), closureEvidence?, outcome?, history:[{t,who,text}]}`. Status flow: `Proposed → Assigned → In progress → Completed → Verified` (or `Rejected`). Quality interventions need `approvedBy` (authorized role) before Verified.
- `VQ.cxs.int(id)`, `.ints(filter)`, `.setStatus(id, status, note)`, `.assign(id, ownerId, due)`, `.approve(id, roleId, note)`, `.reset()`.
- Derived (always computed from state, never stored): `.eventStatus(evId)` (Open / Action assigned / In progress / Resolved / Verified), `.activeEvents()`, `.counts()` {critical,high,medium,low,total}, `.l12()` {slipDays, pourDate, recovered}, `.forecast()` {completion, slipDays, exposureCr, actionCostCr}, `.riskScore(riskId)`, `.kpis()` (every number the Project Command Center shows).
- Selection (persisted): `.sel()` → {bid:'B', level:12, zone:'N', wf:'WF-B12-N'}; `.select(patch)`.
- As-of (historical exploration): `.asOf()` → week index (default = current week); `.setAsOf(i)`. Progress/BIM/history views read progress through `VQ.cx.progressAt(i)`.
- `VQ.do` handlers (FOUNDATION): `ent|ID` (open entity panel), `assign|INT`, `status|INT|Status`, `approve|INT`, `evidence|INT` (attach closure photo from evidence library), `sel|key=value`, `asof|i`, `reset`.

### 4.4 Spatial — `VQ.Site`, `VQ.Bim` (site.js)
- `VQ.Site.render(o)` — same signature and behaviour as the refinery `VQ.Site.render` (pins: alert/camera/crane/equipment/material/person-group types, callouts, paths, focus, highlight, filter, legend, zoom controls) but drawing the Skyline site plan (world 1000×600): Tower A (NW), Tower B (N centre), Tower C (NE), podium outline over basements, Gate 1 (main, south-west), Gate 2 (logistics, south-east), Rebar yard (Yard 1), Yard 2 (cement/blocks/formwork), RMC unloading bay, site offices, labour welfare block, DG/substation, STP, haul road, crane positions with jib-radius circles (TC-01 radius reaches Tower B north half), hoists. Overlays via `o.layer`: `progress` (building fill by % complete), `risk` (zone heat), `equipment`, `workforce` (crew counts), `logistics` (delivery routes), `cameras`. Exposes `Z` (zone dict), `TONE`, `center(k)`.
- `VQ.Bim.tower(o)` — BIM-inspired isometric building: levels stacked as slabs, coloured by layer (`structure|mep|facade|finishes|status|risk`), current level highlighted, crane silhouette, clickable levels (`data-do="sel|level=12"` or `go`), as-of aware (`o.asOf`).
- `VQ.Bim.floor(o)` — floor plan: grid A–F × 1–7, core, columns, slab bays, zones N/S/E/W, workfront overlays, camera cones, observation pins (clickable), bay highlight (e.g. B2–C3), edge-protection line with gap segment, hazard zones.
- `VQ.Bim.stack(o)` — compact all-buildings floor heatmap (towers side by side, level rows coloured by a value).

### 4.5 Visual analytics — `VQ.Viz` (viz.js)
`gantt(o)` (bars baseline vs forecast, today line, critical path in red, dependency arrows, milestones diamonds, click → go/do), `scurve(o)` (planned/actual/forecast cumulative with as-of marker), `evm(o)` (PV/EV/AC + EAC band, confirmed vs estimated styling), `dag(o)` (dependency graph: left-to-right layered layout, nodes typed with icon/colour, edge labels, highlight path), `kgraph(o)` (knowledge graph: focus node + 1–2 hop neighbourhood, radial/layered layout, node colours by ontology class, edge labels on hover/always for focus edges, click node → `data-do="ent|ID"` or refocus via `data-set`), `waterfall(o)` (schedule/cost contributions), `heatgrid(o)`, `lookahead(o)` (3-week lookahead), `gauge(o)`. All SVG, drawn via `VQ.mount` like `VQ.C`, hover tooltips via `data-tip`, no external libs.

### 4.6 Media — `VQ.cxMedia` (media-a.js, media-b.js)
`VQ.cxMedia['cx-slab-edge.jpg'] = { desc, w, h, boxes: { gap:{x,y,w,h}, worker1:{…} } }` — boxes in % of the image, placed by actually looking at the image. Helper (FOUNDATION, in panel.js): `VQ.cxu.frame(file, [['gap','Guardrail gap · 6 m','crit'], …], camOpts)` → `VQ.UI.cam(...)` with boxes looked up by name.

## 5. Image slots (IMAGES agents fill each slot with a real, licence-compatible photo from Wikimedia Commons; resize ≤1280px long edge with `sips`; credit every file)
IMAGES-A: cx-hero (high-rise towers under construction with tower cranes) · cx-site-aerial (aerial of a large multi-building construction site) · cx-tower-a (tall building with facade/glazing being installed) · cx-tower-b (concrete frame mid-rise under construction, floors open) · cx-tower-c (early-stage concrete frame, lower floors) · cx-tower-crane (tower crane mid shot) · cx-crane-slew (crane slewing unit / machinery / mechanic at crane) · cx-mobile-crane · cx-concrete-pump (boom pump) · cx-concrete-pour (slab pour) · cx-excavator (excavator near workers / basement) · cx-site-gate (site entrance with trucks) · cx-steel-truck (truck carrying rebar/steel) · cx-rebar-stock (rebar bundles in a yard) · cx-material-yard · cx-cement-bags · cx-cctv (CCTV camera on a construction site) · cx-drone-survey (drone over a site or drone orthophoto) · cx-rain-site (wet site / puddles / rain) · cx-basement (basement excavation / retaining wall).
IMAGES-B: cx-slab-edge (workers near an open slab edge at height; ideally a gap in edge protection) · cx-guardrail (proper edge protection installed) · cx-harness (worker tied off in harness) · cx-ppe (workers on deck, ideally one without hard hat) · cx-rebar-slab (wide reinforcement mesh on slab deck before pour) · cx-rebar-closeup (close-up of rebar mesh spacing/ties) · cx-rebar-crew (crew fixing rebar) · cx-formwork (slab formwork with props) · cx-column-cage (column rebar cage / column formwork) · cx-honeycomb (concrete honeycombing defect) · cx-crack (concrete crack) · cx-mep (ducts/pipes/cable trays installed in ceiling) · cx-facade (curtain wall installation) · cx-blockwork (masonry/blockwork) · cx-housekeeping (debris/clutter on a floor or stair) · cx-hot-work (welding sparks) · cx-electrical (temporary distribution board / cables) · cx-hoist (construction hoist / lift on building) · cx-scaffold · cx-inspection (engineer inspecting / measuring with tape on site; faces not prominent) · cx-drawing (construction drawings on a table/site office).
Rules: prefer CC0/PD/CC BY/CC BY-SA; no watermarks; no prominent identifiable faces (workers distant or from behind); real construction photos (no illustrations, no renders). If no perfect match exists, pick the closest honest image and describe it truthfully in `desc` — screens will caption what the image actually shows.

## 6. Writing rules
- Plain, specific, construction-correct English (slab cycle, top mat, hold point, ITP, NCR, RFI, look-ahead, pour, stripping, tie-off, swing radius, SPI/CPI). Short sentences. No marketing slogans, no "revolutionize/seamless/empower/unlock", no exclamation marks.
- Numbers come from `VQ.cx`/`VQ.cxs` helpers, never retyped. If a sentence contains a number, build it from data.
- Caveats: one, where it matters. Vision detections show confidence and say "visual estimate" where measurement is implied. Quality/structural: the app records approvals by the authorized engineer; it never approves. Costs: label "Confirmed" (certified) vs "Estimated" (forecast exposure).
- Demonstration status: header chip "Demo data" + toasts end with "(demo)" only for actions that would call an external system (send, export, notify). No other disclaimers.
- Icons: only `VQ.I(name)` SVG icons (add new ones to `VQ.ICONS` in your own file if needed: `Object.assign(VQ.ICONS, {...})`). Never Unicode glyph icons.

## 7. Quality bar per screen (self-check before reporting done)
1. Load it in headless Chrome at 1440×900 and 1280×800 with the CDP driver (`/private/tmp/claude-501/s/478908384765/scratchpad/cdp.mjs`, usage in §8) — zero console errors, take screenshots, LOOK at them.
2. No overlapping text, no label under a pin, no clipped detection label, no empty card, no NaN/undefined/[object Object].
3. Every clickable thing does something real (go, open panel, change state). Click-test them.
4. Numbers match `VQ.cxs.kpis()` and the other screens.
5. At most one KPI strip; lead with the most meaningful visual.
6. Code readable: normal line lengths (<160 chars typical), comments for non-obvious logic, no minification.

## 8. Testing tool
`node /private/tmp/claude-501/s/478908384765/scratchpad/cdp.mjs '<json steps>'` with env `OUT=<dir>` for screenshots. Steps: `{"viewport":[1440,900],"goto":"file:///Users/tejussankar/Development/Work/VizionIQ-construction/index.html#c-home","wait":1500}`, `{"eval":"js expr"}`, `{"shot":"name","full":false}`, `{"key":"Escape","vk":27}`. Prints results + console errors. Use a unique PORT per agent: set env `PORT=<9400-9499>` (the driver reads `process.env.PORT`). Screenshots go in your own folder under `/private/tmp/claude-501/s/478908384765/scratchpad/shots/<agent>/`.

## 9. Shared keys (fixed — data, site plan and media must use exactly these)

### Site-plan zone keys (`VQ.Site.Z`, world 1000×600, north up)
`twA` Tower A (north-west) · `twB` Tower B (north-centre) · `twC` Tower C (north-east) · `podium` podium/basement outline under all three towers · `ramp` basement ramp · `gate1` Gate 1 main entry (south-west) · `gate2` Gate 2 logistics (south-east) · `yard1` Yard 1 rebar & steel · `yard2` Yard 2 cement, blocks, formwork · `rmc` RMC unloading & pump bay · `office` site offices · `welfare` labour welfare block · `power` DG sets & substation · `stp` STP & utilities trench · `haul` haul road (path, not a box).
Point features (positions owned by site.js, referenced by id): cranes `TC-01` (between twA and twB, jib radius reaching twB north half), `TC-02` (twB south face), `TC-03` (twC); hoists `PH-A`, `PH-B`, `PH-C` (south face of each tower); pumps `CP-01` (rmc), `CP-02` (twB); `EX-07` (ramp); `MC-50` staging spot north of twB (used by the recovery option).
Floor-plan zones per tower level: `N`, `S`, `E`, `W`, `Core` (see §1 grid).

### Media box keys (`VQ.cxMedia[file].boxes[key]`, % of image; IMAGES agents must choose photos that actually contain these)
cx-slab-edge: `edge` (unprotected edge / gap), `worker` (person nearest the edge) · cx-guardrail: `rail` · cx-harness: `worker`, `anchor` · cx-ppe: `worker1`, `worker2` (heads) · cx-rebar-slab: `bay` · cx-rebar-closeup: `wide` (wider-spaced bars), `ok` (regular spacing) · cx-rebar-crew: `crew` · cx-column-cage: `cage` · cx-honeycomb: `defect` · cx-crack: `crack` · cx-housekeeping: `debris` · cx-hot-work: `sparks`, `nearby` (material/area beside the hot work) · cx-electrical: `board` · cx-hoist: `hoist` · cx-excavator: `machine`, `person` (if a person is visible; else `zone`) · cx-crane-slew: `slew` · cx-tower-crane: `crane` · cx-mobile-crane: `crane` · cx-steel-truck: `load` · cx-rebar-stock: `stock` · cx-cement-bags: `bags` · cx-mep: `services` · cx-tower-b: `top` (top working level), `crane` (if visible) · cx-concrete-pour: `pour` · cx-site-gate: `truck` (or `gate`) · cx-formwork: `props` · cx-facade: `panel` · cx-inspection: `measure`.
Every media entry: `{ desc, w, h, boxes }` where `desc` truthfully says what the photo shows.

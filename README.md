# VizionIQ for Construction — interactive product demo

*From Site Visibility to Project Intelligence.*

This is a static, clickable demo built on one fictional project: **Skyline Business Park**, a three-tower commercial campus in Whitefield, Bengaluru.

- **Demo moment:** Fri 11 Dec 2026, 09:20.
- **Data:** every screen reads from one dataset (`js/construction/data.js`) and one state store (`js/construction/state.js`).
- **Live updates:** assigning, starting, approving or verifying an action changes the forecast everywhere, and so does adopting a recovery option.

## Run it

1. Open `index.html` in a browser. It needs no build step and no server.
2. Use the bar at the bottom to walk the guided demo:
   - **Next / Prev** moves through the stops.
   - **Map** (`M`) shows every stop.
3. To restart from a clean state, run `VQ.cxs.reset()` in the browser console. Actions you take are saved in `localStorage`, so they survive a reload until you reset.

## The guided demo (22 stops)

| Stage | Screens |
|---|---|
| Portfolio & site | Enterprise → Project Command Center → Site Explorer (site plan, Tower B L12 floor) |
| 1 · Schedule delay | EV-01 L12 slab → root cause → pour sequence → recovery options A/B/C |
| 2 · Work at height | EV-02 unprotected edge → evidence → actions → Safety |
| 3 · Rebar deviation | EV-03 spacing vs drawing → Engineering drawings → verification |
| 4 · Rebar supply | PO-214 deliveries → EV-04 impact |
| 5 · Crane downtime | TC-02 impact → EV-05 actions |
| Connect & verify | Knowledge graph → interventions board → outcomes → reports |

**Key numbers:**

- **If nothing changes:** completion 21 Jul 2027 and ₹3.78 cr prolongation exposure.
- **Option C:** completion 15 Jul 2027 and ₹1.26 cr exposure.
- **Cost of delay:** ₹42 lakh per critical-path day.

## Structure

- `js/core.js`, `charts.js`, `ui.js`, `workspaces.js`, `journey.js`: the screen engine (hash router, components, charts and guided bar), reused from the VizionIQ refinery demo.
- `js/construction/`: the dataset, state, side panel, site and BIM views, construction charts, and one file per screen.
- `css/cx*.css`: construction styles.
- `assets/img/cx-*.jpg`: photographs from Wikimedia Commons. Sources and licences are in `assets/CREDITS.md`.
- `PLAN.md`: the fixed facts and build contract for the dataset.

## Notes

All names, figures and events are fictional demo data. The photos are real but come from unrelated sites, and many are from outside India. They are used only to illustrate the kind of evidence the product would show.

/* =========================================================
   Guided walkthrough for the construction platform. Ordered as a story, not as a tour of the sidebar:
   see the portfolio and the site, then follow the five connected scenarios on Tower B Level 12,
   then show how the ontology ties them together and what gets reported.
   ========================================================= */
VQ.journey('construction', [
  { id: 'see', label: 'Portfolio & site', screens: [['c-portfolio/overview', 'Enterprise Command Center'], ['c-home/main', 'Project Command Center'], ['c-site/site', 'Site Explorer · Site plan'], ['c-site/floor', 'Site Explorer · Tower B L12']] },
  { id: 'delay', label: '1 · Schedule delay', screens: [['c-event/EV-01/overview', 'Tower B L12 slab delay'], ['c-event/EV-01/cause', 'L12 delay · Root cause'], ['c-progress/sequence', 'Sequence & critical path'], ['c-commercial/recovery', 'Recovery scenarios']] },
  { id: 'safety', label: '2 · Work at height', screens: [['c-event/EV-02/evidence', 'Unprotected edge · Evidence'], ['c-event/EV-02/act', 'Unprotected edge · Intervention'], ['c-safety/overview', 'Safety Intelligence']] },
  { id: 'quality', label: '3 · Rebar deviation', screens: [['c-event/EV-03/evidence', 'Rebar spacing · Evidence'], ['c-engineering/drawings', 'Drawing S-B-12-042 Rev C'], ['c-event/EV-03/verify', 'Rebar spacing · Hold point approval']] },
  { id: 'supply', label: '4 · Rebar supply', screens: [['c-materials/deliveries', 'Deliveries · PO-214'], ['c-event/EV-04/impact', 'PO-214 · Dependent work']] },
  { id: 'crane', label: '5 · Crane downtime', screens: [['c-equipment/crane', 'Crane TC-02 impact'], ['c-event/EV-05/act', 'TC-02 · Alternative lifts']] },
  { id: 'connect', label: 'Connect & verify', screens: [['c-graph/explore', 'Knowledge graph'], ['c-risks/interventions', 'Interventions'], ['c-risks/outcomes', 'Outcomes'], ['c-reports/main', 'Reports']] },
]);

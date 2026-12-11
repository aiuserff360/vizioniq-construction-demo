/* =========================================================
   VizionIQ demo · the construction workspace: sidebar, header text and search placeholder.
   Same engine and shell as the refinery platform; only the industry content differs.
   ========================================================= */
VQ.workspace('construction', {
  name: 'Construction Intelligence Platform', short: 'Construction', icon: 'building', home: 'c-home', alerts: 'c-risks/register',
  brandSub: 'for Construction', motto: 'From Site Visibility to Project Intelligence.', tag: '',
  claim: 'Skyline Business Park · Whitefield, Bengaluru', search: 'Search events, locations, activities, equipment…',
  hero: '', strip: '', date: 'Fri, 11 Dec 2026', time: '09:20 AM',
  rail: [
    ['grid', 'Enterprise', 'c-portfolio'],
    ['building', 'Project Command', 'c-home'],
    ['mappin', 'Site Explorer', 'c-site'],
    ['trend', 'Progress', 'c-progress'],
    ['helmet', 'Safety', 'c-safety'],
    ['ruler', 'Quality', 'c-quality'],
    ['users', 'Workforce', 'c-workforce'],
    ['crane', 'Equipment', 'c-equipment'],
    ['box', 'Materials', 'c-materials'],
    ['layers', 'Engineering', 'c-engineering'],
    ['rupee', 'Schedule & Cost', 'c-commercial'],
    ['flag', 'Risks & Actions', 'c-risks'],
    ['net', 'Knowledge Graph', 'c-graph'],
    ['file', 'Reports', 'c-reports'],
  ],
});

/* construction icons added to the shared 24px stroke set */
Object.assign(VQ.ICONS, {
  building: '<path d="M4 21V5l7-3v19M11 21V8l9 3v10M2 21h20M7 8h1M7 12h1M7 16h1M14 13h2M14 17h2"/>',
  crane: '<path d="M6 21V4M6 4h15M6 4l-3 4h3M6 9l5-5M10 4v0M18 4v6M16 10h4M3 21h6"/><path d="M6 13l4-4M6 17l4-4"/>',
  hardhat: '<path d="M3 17a9 9 0 0 1 18 0zM2 17h20v3H2zM12 8V4M9 9.5V5.5M15 9.5V5.5"/>',
  slab: '<path d="M3 9l9-4 9 4-9 4zM3 9v4l9 4 9-4V9M3 13v4l9 4 9-4v-4"/>',
  rebar: '<path d="M4 4l16 16M4 10l10 10M10 4l10 10M4 16l4 4M16 4l4 4"/>',
  truck2: '<path d="M1 5h13v11H1zM14 9h4l4 4v3h-8z"/><circle cx="5" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  scaffold: '<path d="M4 3v18M20 3v18M4 8h16M4 14h16M4 20h16M4 8l16 6M20 8L4 14"/>',
  camera: '<path d="M2 8h13v8H2zM15 11l6-3v8l-6-3M5 16v5"/>',
});

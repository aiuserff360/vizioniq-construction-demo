/* media-a.js — image metadata for the IMAGES-A slots (PLAN.md §5, §9).
 *
 * Each entry describes one photo in assets/img/: what it truthfully shows (desc), its pixel size (w, h)
 * and named detection boxes. Boxes are in percent of the image (x, y = top-left corner; w, h = size),
 * placed by looking at the resized file. Every image except cx-hero is cropped to 16:9, the aspect of the
 * default VQ.UI.cam frame, so boxes line up there without correction. Sources and licences: assets/CREDITS.md.
 */
VQ.cxMedia = VQ.cxMedia || {};

Object.assign(VQ.cxMedia, {

  /* ---------- Buildings and site overviews ---------- */

  'cx-hero.jpg': {
    desc: 'High-rise residential towers under construction with tower cranes on top, Hyderabad skyline',
    w: 1280, h: 853,
    boxes: {}
  },

  'cx-site-aerial.jpg': {
    desc: 'Elevated view over a cluster of high-rise towers under construction with tower cranes, Hyderabad Financial District',
    w: 1280, h: 720,
    boxes: {}
  },

  'cx-tower-a.jpg': {
    desc: 'Tall frame at facade stage: glazing panels being fixed to the upper floors, climbing tower crane against the building',
    w: 1280, h: 720,
    boxes: {
      facade: { x: 60, y: 40, w: 30.5, h: 60 },
      crane: { x: 21, y: 14, w: 17, h: 86 }
    }
  },

  'cx-tower-b.jpg': {
    desc: 'Open concrete frame high-rise mid-construction, floors open on all sides, tower crane on the top working level',
    w: 1280, h: 720,
    boxes: {
      top: { x: 39.5, y: 15.5, w: 16.5, h: 6.5 },
      crane: { x: 20.5, y: 2, w: 30.5, h: 15 }
    }
  },

  'cx-tower-c.jpg': {
    desc: 'Early concrete frame: lower floors with column formwork and starter bars on the top deck, tower crane mast beside it',
    w: 1280, h: 720,
    boxes: {
      top: { x: 28, y: 14, w: 47, h: 26 },
      crane: { x: 75, y: 14, w: 11.5, h: 66 }
    }
  },

  /* ---------- Cranes and plant ---------- */

  'cx-tower-crane.jpg': {
    desc: 'Hammerhead tower crane with jib and counter-jib above a building frame under construction',
    w: 1280, h: 720,
    boxes: {
      crane: { x: 6, y: 11, w: 81, h: 89 }
    }
  },

  'cx-crane-slew.jpg': {
    desc: 'Tower crane slewing drive: gearbox and pinion bolted to the slewing platform above the ring gear (electric drive)',
    w: 1280, h: 720,
    boxes: {
      slew: { x: 35, y: 14, w: 34, h: 76 },
      ring: { x: 0, y: 84, w: 37, h: 16 }
    }
  },

  'cx-mobile-crane.jpg': {
    desc: 'Truck-mounted mobile crane with luffing attachment rigged on a building site, two tower cranes behind',
    w: 1280, h: 720,
    boxes: {
      crane: { x: 17, y: 14, w: 38, h: 83 }
    }
  },

  'cx-concrete-pump.jpg': {
    desc: 'Truck-mounted concrete boom pump with the boom fully extended over a foundation pour',
    w: 1280, h: 720,
    boxes: {
      pump: { x: 58.5, y: 62.5, w: 41.5, h: 23 },
      boom: { x: 14, y: 12, w: 62, h: 66 }
    }
  },

  'cx-concrete-pour.jpg': {
    desc: 'Slab pour in progress: boom pump hose discharging onto the deck, crew spreading and levelling fresh concrete',
    w: 1280, h: 720,
    boxes: {
      pour: { x: 7, y: 40, w: 75, h: 48 }
    }
  },

  'cx-excavator.jpg': {
    desc: 'Mini excavator digging in a small urban site, a worker in hi-vis standing beside the machine within its swing radius',
    w: 1280, h: 720,
    boxes: {
      machine: { x: 18.5, y: 27, w: 64.5, h: 64 },
      person: { x: 55, y: 48.5, w: 10, h: 48 }
    }
  },

  /* ---------- Logistics and materials ---------- */

  'cx-site-gate.jpg': {
    desc: 'Site entrance in the hoarding with a delivery truck at the gate, steel frame and crawler crane behind',
    w: 1280, h: 720,
    boxes: {
      truck: { x: 42, y: 58, w: 12.5, h: 25 }
    }
  },

  'cx-steel-truck.jpg': {
    desc: 'Flatbed truck carrying prefabricated reinforcement cages for columns',
    w: 1280, h: 720,
    boxes: {
      load: { x: 17, y: 30, w: 71, h: 22 },
      truck: { x: 5, y: 30, w: 91, h: 53 }
    }
  },

  'cx-rebar-stock.jpg': {
    desc: 'Rebar bundles stored on timber pallets in an open gravel yard, a tied cage at the back',
    w: 1100, h: 618,
    boxes: {
      stock: { x: 48, y: 45, w: 51, h: 55 },
      cage: { x: 4.5, y: 14, w: 26.5, h: 39 }
    }
  },

  'cx-material-yard.jpg': {
    desc: 'Fenced storage area on a site: palletised blocks and materials beside excavators',
    w: 1280, h: 720,
    boxes: {
      stock: { x: 17, y: 39.5, w: 47.5, h: 23.5 },
      machine: { x: 0, y: 14, w: 22.7, h: 75.5 }
    }
  },

  'cx-cement-bags.jpg': {
    desc: 'Cement bags stacked high outdoors on gravel ground with no cover',
    w: 1100, h: 618,
    boxes: {
      bags: { x: 31, y: 14, w: 67, h: 85 }
    }
  },

  /* ---------- Sensing and conditions ---------- */

  'cx-cctv.jpg': {
    desc: 'Dome CCTV camera mounted on a tower crane mast, junction boxes above it',
    w: 1015, h: 571,
    boxes: {
      camera: { x: 25.5, y: 23, w: 7, h: 13 },
      mast: { x: 27, y: 14, w: 47.5, h: 86 }
    }
  },

  'cx-drone-survey.jpg': {
    desc: 'Drone aerial of a building site: timber-frame blocks, two tower cranes, material laydown and haul road',
    w: 1280, h: 720,
    boxes: {
      building: { x: 0, y: 27, w: 59, h: 58 }
    }
  },

  'cx-rain-site.jpg': {
    desc: 'Excavation flooded after heavy rain, standing water across the pit, high-rise towers around',
    w: 1280, h: 720,
    boxes: {
      water: { x: 0, y: 82, w: 87, h: 18 }
    }
  },

  'cx-basement.jpg': {
    desc: 'Deep basement excavation with retaining walls braced by steel struts, base slab reinforcement at the bottom',
    w: 1280, h: 720,
    boxes: {
      struts: { x: 5.5, y: 40, w: 83, h: 58 }
    }
  }
});

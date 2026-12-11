/* media-b.js — image metadata for the IMAGES-B photo slots (safety and quality evidence).
   Owned by the IMAGES-B agent (see PLAN.md §2 and §4.6).

   Each entry: { desc, w, h, boxes } where
   - desc  truthfully says what the photo shows (screens caption from it),
   - w, h  are the pixel size of the file in assets/img,
   - boxes are detection boxes in % of the image (x, y = top-left corner; w, h = size),
           placed by looking at the resized image. Boxes stay below the top 14% of the
           frame where the object allows it, so labels clear the camera chips.

   All files are cropped to 16:9 so boxes line up with the 16:9 camera frame (.cam uses
   object-fit: cover). Sources and licences: assets/CREDITS-b.md. */
window.VQ = window.VQ || {};
VQ.cxMedia = VQ.cxMedia || {};

Object.assign(VQ.cxMedia, {

  /* ---------- Safety: work at height, edge protection, PPE ---------- */

  'cx-slab-edge.jpg': {
    desc: 'Elevated view of a concrete deck pour: a crew works near the slab edge, where the front edge has timber posts and edge forms but no continuous guardrail',
    w: 1200, h: 675,
    boxes: {
      edge: { x: 1, y: 62, w: 58, h: 18 },      // front slab edge: posts and edge form, no top rail
      worker: { x: 7, y: 52, w: 4.5, h: 14 }    // worker standing closest to that edge
    }
  },

  'cx-guardrail.jpg': {
    desc: 'Workers fitting mesh guardrail panels along a slab edge beside wall reinforcement; edge protection in place along the front of the deck',
    w: 1280, h: 720,
    boxes: {
      rail: { x: 1, y: 70, w: 98, h: 28 }       // mesh edge-protection run along the slab edge
    }
  },

  'cx-harness.jpg': {
    desc: 'Two workers in full-body harnesses on a tower crane jib; the lower worker stands on a jib access cage with his lanyard clipped to the jib',
    w: 1280, h: 720,
    boxes: {
      worker: { x: 50, y: 46, w: 17, h: 53 },     // lower worker in harness
      anchor: { x: 64.5, y: 46.5, w: 3.5, h: 7 }  // lanyard connector clipped to the jib structure
    }
  },

  'cx-ppe.jpg': {
    desc: 'Crew in hi-vis vests on an elevated slab during a concrete pour; most wear yellow hard hats, one wears a red cap and one bent-over worker has no head protection',
    w: 1280, h: 720,
    boxes: {
      worker1: { x: 26.5, y: 20, w: 6.5, h: 12 },  // head with a red baseball cap, no hard hat
      worker2: { x: 84.5, y: 53, w: 5.5, h: 8.5 }  // bare head of the worker bent over at right
    }
  },

  /* ---------- Quality: reinforcement, formwork, concrete ---------- */

  'cx-rebar-slab.jpg': {
    desc: 'Slab deck with the reinforcement mesh fixed before the pour, fixers tying bars, edge guardrail along the front',
    w: 1100, h: 619,
    boxes: {
      bay: { x: 8, y: 46, w: 64, h: 34 }        // one slab bay of fixed top-mat reinforcement
    }
  },

  'cx-rebar-closeup.jpg': {
    desc: 'Close view of a slab reinforcement mesh on the deck formwork before the pour; bar spacing is visibly uneven in places',
    w: 1280, h: 720,
    boxes: {
      wide: { x: 27.5, y: 45, w: 8.5, h: 33 },  // bars visibly further apart than their neighbours
      ok: { x: 62, y: 22, w: 14, h: 26 }        // area with regular spacing
    }
  },

  'cx-rebar-crew.jpg': {
    desc: 'Rebar fixers in hard hats and hi-vis tying slab reinforcement on a deck',
    w: 1280, h: 720,
    boxes: {
      crew: { x: 46, y: 31, w: 53, h: 68 }      // two fixers bent over the mesh, tying bars
    }
  },

  'cx-formwork.jpg': {
    desc: 'Slab formwork and the floor above held up by steel props between concrete columns on a mid-rise frame',
    w: 1280, h: 720,
    boxes: {
      props: { x: 27, y: 28, w: 72, h: 52 }     // steel props under the slab soffit
    }
  },

  'cx-column-cage.jpg': {
    desc: 'Column reinforcement cage standing in front of wall formwork panels, with formwork crew working beside it',
    w: 1280, h: 720,
    boxes: {
      cage: { x: 28, y: 14, w: 18, h: 85 }      // vertical bars and links of the column cage
    }
  },

  'cx-honeycomb.jpg': {
    desc: 'Honeycombing on the face of a concrete ring beam: exposed coarse aggregate where the concrete did not compact',
    w: 1280, h: 719,
    boxes: {
      defect: { x: 8, y: 34, w: 72, h: 40 }     // honeycombed area on the beam face
    }
  },

  'cx-crack.jpg': {
    desc: 'Close view of a wide vertical crack running through a concrete block retaining wall',
    w: 1100, h: 619,
    boxes: {
      crack: { x: 46.5, y: 14, w: 8, h: 84 }    // the open vertical crack
    }
  },

  /* ---------- Trades and site conditions ---------- */

  'cx-mep.jpg': {
    desc: 'Building services under a concrete soffit, seen from below: insulated ductwork, green water pipes, drainage fittings and conduits on strut hangers',
    w: 1264, h: 711,
    boxes: {
      services: { x: 1, y: 15, w: 98, h: 83 }   // duct, pipe and conduit runs across the soffit
    }
  },

  'cx-facade.jpg': {
    desc: 'Facade installation on a residential block: cladding panels and windows going in from mast-climbing work platforms, blue protective sheeting on open bays',
    w: 1280, h: 720,
    boxes: {
      panel: { x: 49, y: 38, w: 24, h: 18 }     // facade bay being closed in
    }
  },

  'cx-blockwork.jpg': {
    desc: 'Interior concrete blockwork wall under construction; a mason lays the top courses from a scaffold behind it',
    w: 1280, h: 720,
    boxes: {
      wall: { x: 10, y: 35, w: 88, h: 60 }      // the new block wall
    }
  },

  'cx-housekeeping.jpg': {
    desc: 'Pile of loose materials and debris on site: bulk bags, timber, a ladder, crates and a trolley left in a heap',
    w: 1150, h: 647,
    boxes: {
      debris: { x: 2, y: 15, w: 96, h: 83 }     // heaped materials and waste
    }
  },

  'cx-hot-work.jpg': {
    desc: 'Welder in a mask joining steel sections; sparks and fume rise from the arc, welding lead and steel members beside it',
    w: 1280, h: 720,
    boxes: {
      sparks: { x: 49, y: 50, w: 15, h: 23 },   // arc and sparks
      nearby: { x: 20, y: 73, w: 60, h: 22 }    // steel members and welding lead next to the hot work
    }
  },

  'cx-electrical.jpg': {
    desc: 'Temporary site power distribution cabinet on a stand, with supply cables running from its base, beside props and wall panels',
    w: 1280, h: 720,
    boxes: {
      board: { x: 39, y: 13, w: 32, h: 75 }     // distribution cabinet
    }
  },

  'cx-hoist.jpg': {
    desc: 'Construction hoist cars on a mast beside a scaffolded building facade',
    w: 1280, h: 720,
    boxes: {
      hoist: { x: 3, y: 12, w: 66, h: 74 }      // hoist cars and landing platform
    }
  },

  'cx-scaffold.jpg': {
    desc: 'Tube-and-fitting scaffold with boarded lifts across the brick facade of a mid-rise building under construction',
    w: 1280, h: 720,
    boxes: {
      scaffold: { x: 1, y: 16, w: 98, h: 82 }   // scaffold lifts across the facade
    }
  },

  'cx-inspection.jpg': {
    desc: 'Site worker in a hard hat taking a tape measurement across the ground in heavy rain',
    w: 1100, h: 619,
    boxes: {
      measure: { x: 71, y: 30, w: 10, h: 14 }   // tape reel in hand, tape running to the left
    }
  },

  'cx-drawing.jpg': {
    desc: 'Reinforcement drawing sheet (scan): slab reinforcement plan with sections, bar marks and notes',
    w: 914, h: 515,
    boxes: {
      detail: { x: 15, y: 20, w: 43, h: 65 }    // reinforcement plan detail
    }
  }
});

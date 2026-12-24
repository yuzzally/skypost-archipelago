// SKYPOST ARCHIPELAGO - world constants and the named landmark table.
// One hook: every parcel redraws your route across a floating world that
// you cross two ways, on foot over bridges and by skiff over the cloud sea.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const ZOOM = 0.78; // world units per screen pixel, inverted
export const WORLD_W = 5400;
export const WORLD_H = 3900;
export const SEED_COUNT = 9999;
export const PARCEL_COUNT = 8;
export const DELIVERY_ORDERS = 40320; // 8! seeded parcel orders
export const STAMP_COUNT = 48;
export const UPDRAFT_COUNT = 14;

// Twelve named landmarks. x/y are world centres; rx/ry are island radii.
// kind picks the building the renderer raises on the island.
export const LANDMARKS = [
  { id: 'posthaven', name: 'Posthaven', kind: 'post', x: 760, y: 3000, rx: 430, ry: 300, hue: 96 },
  { id: 'lantern', name: 'Lantern Spire', kind: 'spire', x: 1650, y: 2550, rx: 330, ry: 240, hue: 62 },
  { id: 'mill', name: 'Windmill Reach', kind: 'mill', x: 2550, y: 3050, rx: 390, ry: 270, hue: 82 },
  { id: 'harbor', name: 'Cloud Harbor', kind: 'harbor', x: 3600, y: 2900, rx: 460, ry: 300, hue: 148 },
  { id: 'observatory', name: 'Star Observatory', kind: 'dome', x: 4600, y: 3100, rx: 360, ry: 260, hue: 122 },
  { id: 'garden', name: 'Rain Garden', kind: 'garden', x: 950, y: 1850, rx: 400, ry: 280, hue: 136 },
  { id: 'market', name: 'Kite Market', kind: 'market', x: 2050, y: 1650, rx: 450, ry: 300, hue: 88 },
  { id: 'falls', name: 'Mistfall', kind: 'falls', x: 3150, y: 1900, rx: 370, ry: 270, hue: 158 },
  { id: 'forge', name: 'Ember Forge', kind: 'forge', x: 4350, y: 1750, rx: 400, ry: 280, hue: 52 },
  { id: 'shrine', name: 'Bell Shrine', kind: 'shrine', x: 1400, y: 720, rx: 350, ry: 250, hue: 108 },
  { id: 'library', name: 'Sky Library', kind: 'library', x: 2750, y: 780, rx: 430, ry: 290, hue: 98 },
  { id: 'crown', name: 'Crown Beacon', kind: 'beacon', x: 4200, y: 680, rx: 390, ry: 270, hue: 70 },
];

// Bridges a courier can walk. The skiff ignores them and flies straight.
export const BRIDGES = [
  ['posthaven', 'lantern'], ['lantern', 'mill'], ['mill', 'harbor'],
  ['harbor', 'observatory'], ['posthaven', 'garden'], ['garden', 'market'],
  ['market', 'falls'], ['falls', 'forge'], ['garden', 'shrine'],
  ['shrine', 'library'], ['library', 'crown'], ['market', 'library'],
  ['falls', 'library'], ['forge', 'crown'], ['lantern', 'market'],
];

// What each parcel is, in the order the seeded route hands them over.
export const PARCELS = [
  'a brass compass', 'a jar of bottled dawn', 'a singing kettle',
  'a map that redraws itself', 'a box of paper kites', 'a warm moonstone',
  'a bundle of rain seeds', 'the Crown Beacon key',
];

export const PEOPLE = [
  'Mira the lampkeeper', 'Old Tam', 'Sister Wren', 'Captain Ivo',
  'Pell the gardener', 'Aunt Saffron', 'Brother Nimbus', 'Queen Alis',
];

export const CONTROLS_LINE =
  'WASD / arrows move - E enter or leave skiff - SHIFT sprint - SPACE boost - M map - click: waypoint';

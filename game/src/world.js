// Builds one seeded archipelago: jittered islands, walkable bridges,
// sky-stamps to collect, updraft rings, wandering villagers and birds.
import { LANDMARKS, BRIDGES, STAMP_COUNT, UPDRAFT_COUNT, WORLD_W, WORLD_H } from './config.js';
import { makeRng, hash2 } from './random.js';

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const islands = LANDMARKS.map((base, i) => {
    const jx = i === 0 ? 0 : rng.range(-90, 90);
    const jy = i === 0 ? 0 : rng.range(-70, 70);
    return {
      ...base,
      x: base.x + jx,
      y: base.y + jy,
      wobble: rng.range(0, Math.PI * 2),
      trees: makeTrees(rng, base),
      houses: makeHouses(rng, base),
      discovered: i === 0,
    };
  });
  const byId = Object.fromEntries(islands.map((isle) => [isle.id, isle]));
  const bridges = BRIDGES.map(([a, b]) => ({ a: byId[a], b: byId[b] }));

  const stamps = [];
  for (let i = 0; i < STAMP_COUNT; i++) {
    const onLand = i % 3 === 0;
    if (onLand) {
      const isle = islands[rng.int(0, islands.length - 1)];
      const ang = rng.range(0, Math.PI * 2);
      const r = rng.range(0.25, 0.75);
      stamps.push({ x: isle.x + Math.cos(ang) * isle.rx * r, y: isle.y + Math.sin(ang) * isle.ry * r, taken: false, sky: false });
    } else {
      stamps.push({ x: rng.range(300, WORLD_W - 300), y: rng.range(300, WORLD_H - 300), taken: false, sky: true });
    }
  }

  const updrafts = [];
  while (updrafts.length < UPDRAFT_COUNT) {
    const candidate = {
      x: rng.range(500, WORLD_W - 500),
      y: rng.range(450, WORLD_H - 450),
      r: rng.range(90, 140),
      spin: rng.range(0, 6),
    };
    const overIsland = islands.some((isle) => {
      const nx = (candidate.x - isle.x) / (isle.rx * 1.15);
      const ny = (candidate.y - isle.y) / (isle.ry * 1.15);
      return nx * nx + ny * ny <= 1;
    });
    if (!overIsland) updrafts.push(candidate);
  }

  const villagers = [];
  for (const isle of islands) {
    const count = rng.int(1, 3);
    for (let i = 0; i < count; i++) {
      villagers.push({
        isle, ang: rng.range(0, Math.PI * 2), rad: rng.range(0.3, 0.7),
        speed: rng.range(0.05, 0.14) * (rng.next() < 0.5 ? -1 : 1),
        coat: rng.int(0, 5), x: isle.x, y: isle.y,
      });
    }
  }

  const birds = [];
  for (let i = 0; i < 26; i++) {
    birds.push({ x: rng.range(0, WORLD_W), y: rng.range(0, WORLD_H), vx: rng.range(28, 60), phase: rng.range(0, 6) });
  }

  // The delivery route: every landmark but Posthaven, seeded order,
  // ending at Crown Beacon so the last parcel always crowns the run.
  const stops = rng.shuffle(islands.slice(1, -1).map((isle) => isle.id));
  const route = [...stops.slice(0, 7), 'crown'];

  return {
    seed, islands, byId, bridges, stamps, updrafts, villagers, birds, route,
    windAngle: rng.range(0, Math.PI * 2),
    windStrength: rng.range(14, 34),
  };
}

function makeTrees(rng, base) {
  const trees = [];
  const count = rng.int(9, 16);
  for (let i = 0; i < count; i++) {
    const ang = rng.range(0, Math.PI * 2);
    const r = rng.range(0.35, 0.88);
    trees.push({
      dx: Math.cos(ang) * base.rx * r,
      dy: Math.sin(ang) * base.ry * r,
      size: rng.range(0.8, 1.5),
      pine: rng.next() < 0.45,
    });
  }
  return trees;
}

function makeHouses(rng, base) {
  const houses = [];
  const count = rng.int(2, 5);
  for (let i = 0; i < count; i++) {
    const ang = rng.range(0, Math.PI * 2);
    const r = rng.range(0.42, 0.72);
    houses.push({
      dx: Math.cos(ang) * base.rx * r,
      dy: Math.sin(ang) * base.ry * r,
      w: rng.range(44, 66),
      roof: rng.int(0, 4),
    });
  }
  return houses;
}

// Is a point standing on grass (inside an island ellipse, shrunk a touch)?
export function islandAt(world, x, y) {
  for (const isle of world.islands) {
    const nx = (x - isle.x) / (isle.rx * 0.96);
    const ny = (y - isle.y) / (isle.ry * 0.96);
    if (nx * nx + ny * ny <= 1) return isle;
  }
  return null;
}

// Is a point on a bridge deck? Distance to each bridge segment.
export function onBridge(world, x, y) {
  for (const bridge of world.bridges) {
    const { a, b } = bridge;
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    const len2 = vx * vx + vy * vy;
    let t = ((x - a.x) * vx + (y - a.y) * vy) / len2;
    t = Math.max(0, Math.min(1, t));
    const px = a.x + vx * t;
    const py = a.y + vy * t;
    if (Math.hypot(x - px, y - py) < 34) return bridge;
  }
  return null;
}

export function walkable(world, x, y) {
  return islandAt(world, x, y) !== null || onBridge(world, x, y) !== null;
}

// Decoration speckle value for a world point, stable across frames.
export function speckle(x, y) {
  return hash2(Math.floor(x / 46), Math.floor(y / 46));
}

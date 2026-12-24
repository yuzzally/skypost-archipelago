// The courier and the skiff: two ways to cross the same world.
// On foot you are held to grass and bridge decks; in the skiff you fly
// anywhere over the cloud sea but can only step off above an island.
import { WORLD_W, WORLD_H } from './config.js';
import { walkable, islandAt } from './world.js';
import { clamp, dist } from './random.js';

export function createPlayer(world) {
  const home = world.byId.posthaven;
  return {
    x: home.x - 60,
    y: home.y + 40,
    vx: 0,
    vy: 0,
    facing: 1,
    walkPhase: 0,
    mode: 'foot', // 'foot' | 'skiff'
    stamina: 1,
    boostFuel: 1,
    skiff: { x: home.x + 150, y: home.y - 30, angle: -0.4 },
    hop: 0,
  };
}

export function nearSkiff(player) {
  return dist(player.x, player.y, player.skiff.x, player.skiff.y) < 95;
}

// Returns a short event string when boarding or landing happens.
export function toggleSkiff(player, world) {
  if (player.mode === 'foot') {
    if (!nearSkiff(player)) return null;
    player.mode = 'skiff';
    player.x = player.skiff.x;
    player.y = player.skiff.y;
    return 'boarded';
  }
  const isle = islandAt(world, player.x, player.y);
  if (!isle) return 'no-land';
  player.mode = 'foot';
  player.skiff.x = player.x;
  player.skiff.y = player.y;
  player.vx = 0;
  player.vy = 0;
  return 'landed';
}

export function stepPlayer(player, world, input, dt, time) {
  const axis = input.axis();
  if (player.mode === 'foot') stepOnFoot(player, world, input, axis, dt);
  else stepSkiff(player, world, input, axis, dt, time);
  player.x = clamp(player.x, 60, WORLD_W - 60);
  player.y = clamp(player.y, 60, WORLD_H - 60);
  if (player.mode === 'skiff') {
    player.skiff.x = player.x;
    player.skiff.y = player.y;
  }
}

function stepOnFoot(player, world, input, axis, dt) {
  const wantSprint = input.sprinting() && player.stamina > 0.02;
  const speed = wantSprint ? 340 : 215;
  if (wantSprint && (axis.x || axis.y)) player.stamina = clamp(player.stamina - dt * 0.32, 0, 1);
  else player.stamina = clamp(player.stamina + dt * 0.22, 0, 1);

  // Slide along island edges and bridge rails instead of sticking:
  // try the full step, then each axis alone.
  const nx = player.x + axis.x * speed * dt;
  const ny = player.y + axis.y * speed * dt;
  if (walkable(world, nx, ny)) {
    player.x = nx;
    player.y = ny;
  } else if (walkable(world, nx, player.y)) {
    player.x = nx;
  } else if (walkable(world, player.x, ny)) {
    player.y = ny;
  }
  if (axis.x !== 0) player.facing = Math.sign(axis.x);
  if (axis.x || axis.y) player.walkPhase += dt * (wantSprint ? 13 : 9);
  player.hop = Math.max(0, player.hop - dt * 3);
}

function stepSkiff(player, world, input, axis, dt, time) {
  const boosting = input.boosting() && player.boostFuel > 0.02;
  const accel = boosting ? 900 : 520;
  if (boosting) player.boostFuel = clamp(player.boostFuel - dt * 0.4, 0, 1);
  else player.boostFuel = clamp(player.boostFuel + dt * 0.16, 0, 1);

  player.vx += axis.x * accel * dt;
  player.vy += axis.y * accel * dt;

  // Wind is a real route choice: it pushes the skiff sideways, and an
  // updraft ring refunds boost fuel and lifts you into a faster lane.
  const gust = 0.6 + 0.4 * Math.sin(time * 0.35);
  player.vx += Math.cos(world.windAngle) * world.windStrength * gust * dt;
  player.vy += Math.sin(world.windAngle) * world.windStrength * gust * dt;
  for (const ring of world.updrafts) {
    if (dist(player.x, player.y, ring.x, ring.y) < ring.r) {
      player.boostFuel = clamp(player.boostFuel + dt * 0.9, 0, 1);
      player.vx *= 1 + dt * 0.55;
      player.vy *= 1 + dt * 0.55;
    }
  }

  const drag = Math.exp(-dt * 1.15);
  player.vx *= drag;
  player.vy *= drag;
  const cap = boosting ? 640 : 430;
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > cap) {
    player.vx = (player.vx / speed) * cap;
    player.vy = (player.vy / speed) * cap;
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  if (speed > 24) {
    player.skiff.angle = Math.atan2(player.vy, player.vx);
    player.facing = player.vx >= 0 ? 1 : -1;
  }
  player.walkPhase += dt * 4;
}

export function speedOf(player) {
  return Math.hypot(player.vx, player.vy);
}

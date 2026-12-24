// SKYPOST ARCHIPELAGO - game loop and state.
// Cross a floating open world on foot and by skiff, following the gold
// route that every parcel redraws. ?seed=<n> grows a fresh archipelago.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, SEED_COUNT, ZOOM } from './config.js';
import { buildWorld, islandAt } from './world.js';
import { createPlayer, stepPlayer, toggleSkiff, nearSkiff } from './player.js';
import { createQuest, stepQuest, currentTarget } from './quests.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawWorld } from './render.js';
import { drawHud } from './hud.js';
import { clamp, dist } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const startSeed = clamp(Number(params.get('seed')) || 7, 1, SEED_COUNT);
const shot = params.get('shot');

const audio = createAudio();
let game = newGame(startSeed);

const input = createInput(canvas, (sx, sy) => {
  audio.unlock();
  if (game.state === 'title') {
    startRoute();
    return;
  }
  game.waypoint = { x: game.camera.x + sx / ZOOM, y: game.camera.y + sy / ZOOM };
  burst(game.waypoint.x, game.waypoint.y, '#35c4d8', 10);
});
game.input = input;

function newGame(seed) {
  const world = buildWorld(seed);
  const player = createPlayer(world);
  return {
    seed,
    world,
    player,
    quest: createQuest(world),
    state: 'title',
    time: 0,
    elapsed: 0,
    camera: { x: 0, y: 0 },
    waypoint: null,
    mapOpen: false,
    stampsTaken: 0,
    discovered: 1,
    banner: '',
    bannerUntil: 0,
    particles: [],
    input: null,
    stepCount: 0,
  };
}

function startRoute() {
  game.state = 'playing';
  game.banner = 'First parcel aboard - follow the gold route';
  game.bannerUntil = game.time + 4;
}

function restart(seed) {
  const keepInput = game.input;
  game = newGame(seed);
  game.input = keepInput;
  game.state = 'playing';
  window.__game = game;
}

function burst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2;
    game.particles.push({
      x, y,
      vx: Math.cos(ang) * (60 + Math.random() * 90),
      vy: Math.sin(ang) * (60 + Math.random() * 90) - 40,
      life: 0.9,
      size: 3 + Math.random() * 4,
      color,
    });
  }
}

function showBanner(text, seconds = 4) {
  game.banner = text;
  game.bannerUntil = game.time + seconds;
}

function update(dt) {
  game.time += dt;
  if (input.takePress('m')) game.mapOpen = !game.mapOpen;
  if (input.takePress('p') && (game.state === 'playing' || game.state === 'paused')) {
    game.state = game.state === 'playing' ? 'paused' : 'playing';
  }
  if (input.takePress('r') && game.state !== 'title') {
    restart((game.seed % SEED_COUNT) + 1);
    return;
  }
  if (input.takePress('enter') && game.state === 'title') startRoute();
  if (game.state !== 'playing') return;

  game.elapsed += dt;
  game.stepCount += 1;

  if (input.takePress('e')) {
    audio.unlock();
    const event = toggleSkiff(game.player, game.world);
    if (event === 'boarded') {
      audio.board();
      showBanner('Skiff away - ride the wind, SPACE to boost', 3);
      burst(game.player.x, game.player.y, '#bfe6f2', 14);
    } else if (event === 'landed') {
      audio.board();
      showBanner('Boots on grass again', 2.4);
    } else if (event === 'no-land') {
      showBanner('No island below - you cannot step off here', 3);
    }
  }

  stepPlayer(game.player, game.world, input, dt, game.time);
  updateVillagersAndBirds(dt);
  collectStamps();
  discoverLandmarks();

  const questEvent = stepQuest(game.player, game.world, game.quest, game.time);
  if (questEvent === 'delivered') {
    audio.deliver();
    const target = currentTarget(game.world, game.quest);
    showBanner(`Delivered! Next parcel waits for ${target.name}`, 4.5);
    burst(game.player.x, game.player.y - 30, '#ffb703', 30);
  } else if (questEvent === 'won') {
    audio.win();
    game.state = 'won';
    burst(game.player.x, game.player.y - 40, '#ffd166', 60);
  }

  for (const particle of game.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 130 * dt;
    particle.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);

  // Camera leads the courier a little toward the target, so the route
  // and the next landmark pull the eye forward.
  const target = currentTarget(game.world, game.quest);
  let lookX = game.player.x;
  let lookY = game.player.y;
  if (target) {
    lookX += clamp((target.x - game.player.x) * 0.14, -170, 170);
    lookY += clamp((target.y - game.player.y) * 0.14, -110, 110);
  }
  const wantX = clamp(lookX - VIEW_W / ZOOM / 2, 0, WORLD_W - VIEW_W / ZOOM);
  const wantY = clamp(lookY - VIEW_H / ZOOM / 2, 0, WORLD_H - VIEW_H / ZOOM);
  const ease = 1 - Math.exp(-dt * 4.2);
  game.camera.x += (wantX - game.camera.x) * ease;
  game.camera.y += (wantY - game.camera.y) * ease;
}

function updateVillagersAndBirds(dt) {
  for (const villager of game.world.villagers) {
    villager.ang += villager.speed * dt;
    villager.x = villager.isle.x + Math.cos(villager.ang) * villager.isle.rx * 0.55;
    villager.y = villager.isle.y + Math.sin(villager.ang) * villager.isle.ry * 0.55;
  }
  for (const bird of game.world.birds) {
    bird.x += bird.vx * dt;
    bird.y += Math.sin(game.time * 0.9 + bird.phase) * 14 * dt;
    if (bird.x > WORLD_W + 60) bird.x = -60;
  }
}

function collectStamps() {
  for (const stamp of game.world.stamps) {
    if (stamp.taken) continue;
    if (stamp.sky && game.player.mode !== 'skiff') continue;
    if (dist(game.player.x, game.player.y, stamp.x, stamp.y) < 52) {
      stamp.taken = true;
      game.stampsTaken += 1;
      audio.stamp();
      burst(stamp.x, stamp.y, '#ffd166', 12);
      if (game.stampsTaken % 12 === 0) {
        showBanner(`${game.stampsTaken} sky-stamps gathered`, 3);
      }
    }
  }
}

function discoverLandmarks() {
  const isle = islandAt(game.world, game.player.x, game.player.y);
  if (isle && !isle.discovered) {
    isle.discovered = true;
    game.discovered += 1;
    audio.discover();
    showBanner(`Discovered ${isle.name} (${game.discovered} of 12)`, 3.6);
    burst(isle.x, isle.y - 60, '#7fd069', 22);
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - frame.last) / 1000 || 0.016);
  frame.last = now;
  update(dt);
  drawWorld(ctx, game);
  drawHud(ctx, game);
  requestAnimationFrame(frame);
}
frame.last = performance.now();

// Screenshot staging: real game states, posed so each frame shows the
// map, character, route, landmarks, task and both ways of crossing.
function stageShot(name) {
  game.state = 'playing';
  game.time = 12.5;
  const home = game.world.byId.posthaven;
  if (name === 'cover') {
    game.quest.index = 1;
    game.elapsed = 96;
    game.stampsTaken = 6;
    for (const isle of game.world.islands) isle.discovered = ['posthaven', 'lantern', 'garden'].includes(isle.id);
    game.discovered = 3;
    game.player.x = home.x + 225;
    game.player.y = home.y + 92;
    game.player.facing = 1;
    game.player.walkPhase = 1.2;
    game.player.skiff = { x: home.x + 92, y: home.y + 34, angle: -0.3 };
    game.banner = 'Board the skiff with E, or walk the rope bridge';
    game.bannerUntil = game.time + 30;
  } else if (name === 'skiff') {
    game.quest.index = 3;
    game.elapsed = 284;
    game.stampsTaken = 17;
    game.discovered = 6;
    for (const isle of game.world.islands.slice(0, 6)) isle.discovered = true;
    const market = game.world.byId.market;
    game.player.mode = 'skiff';
    game.player.x = market.x - 660;
    game.player.y = market.y + 350;
    game.player.vx = 330;
    game.player.vy = -120;
    game.player.skiff.angle = Math.atan2(-120, 330);
    game.player.boostFuel = 0.72;
    input.held.add(' ');
    game.banner = 'Skiff boost lit - Kite Market off the bow';
    game.bannerUntil = game.time + 30;
  } else if (name === 'map') {
    game.quest.index = 4;
    game.elapsed = 431;
    game.stampsTaken = 24;
    game.discovered = 8;
    for (const isle of game.world.islands.slice(0, 8)) isle.discovered = true;
    const falls = game.world.byId.falls;
    game.player.mode = 'skiff';
    game.player.x = falls.x - 240;
    game.player.y = falls.y + 130;
    game.player.skiff.angle = -0.4;
    game.mapOpen = true;
  } else if (name === 'finish') {
    game.quest.index = 8;
    game.quest.done = true;
    game.state = 'won';
    game.elapsed = 612;
    game.stampsTaken = 31;
    game.discovered = 12;
    for (const isle of game.world.islands) isle.discovered = true;
    const crown = game.world.byId.crown;
    game.player.x = crown.x + 30;
    game.player.y = crown.y + 80;
    game.player.skiff = { x: crown.x + 180, y: crown.y + 40, angle: 0.2 };
  }
  snapCamera();
  if (name === 'finish') game.camera.x += 300; // courier clear of the panel
}

function snapCamera() {
  const target = currentTarget(game.world, game.quest);
  let lookX = game.player.x;
  let lookY = game.player.y;
  if (target && game.state !== 'won') {
    lookX += clamp((target.x - game.player.x) * 0.14, -170, 170);
    lookY += clamp((target.y - game.player.y) * 0.14, -110, 110);
  }
  game.camera.x = clamp(lookX - VIEW_W / ZOOM / 2, 0, WORLD_W - VIEW_W / ZOOM);
  game.camera.y = clamp(lookY - VIEW_H / ZOOM / 2, 0, WORLD_H - VIEW_H / ZOOM);
}

if (shot) stageShot(shot);
else snapCamera();

window.__game = game;
window.__skypost = { newGame, stageShot, nearSkiff, toggleSkiff, stepPlayer, currentTarget };
requestAnimationFrame(frame);

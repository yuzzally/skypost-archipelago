// Rendering the floating world: cloud sea, cliff-backed islands, bridges,
// named landmarks, the gold delivery route, courier and skiff.
import { VIEW_W, VIEW_H, ZOOM } from './config.js';
import { hash2, clamp } from './random.js';
import { currentTarget } from './quests.js';

const ROOFS = ['#c8553d', '#588157', '#3d6e9e', '#8e5ea2', '#d9a441'];
const COATS = ['#c8553d', '#3d6e9e', '#588157', '#d9a441', '#8e5ea2', '#e07a5f'];

export function drawWorld(ctx, game) {
  const { camera, time } = game;
  drawSky(ctx, game);
  ctx.save();
  ctx.scale(ZOOM, ZOOM);
  ctx.translate(-camera.x, -camera.y);
  drawCloudSea(ctx, game);
  for (const bridge of game.world.bridges) drawBridge(ctx, bridge, time);
  const sorted = game.world.islands.slice().sort((a, b) => a.y - b.y);
  for (const isle of sorted) drawIsland(ctx, game, isle);
  drawRoute(ctx, game);
  for (const ring of game.world.updrafts) drawUpdraft(ctx, ring, time);
  for (const stamp of game.world.stamps) if (!stamp.taken) drawStamp(ctx, stamp, time);
  for (const villager of game.world.villagers) drawVillager(ctx, villager, time);
  drawSkiffAndCourier(ctx, game);
  drawParticles(ctx, game);
  for (const bird of game.world.birds) drawBird(ctx, bird, time);
  ctx.restore();
  drawVignette(ctx);
}

function drawSky(ctx, game) {
  const day = 0.5 + 0.5 * Math.sin(game.time * 0.01);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#7ec8e3');
  grad.addColorStop(0.55, '#bfe6f2');
  grad.addColorStop(1, '#fdf3d8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Sun with a soft halo, drifting very slowly.
  const sx = 1120 - game.camera.x * 0.02;
  const sy = 92 + day * 26;
  const halo = ctx.createRadialGradient(sx, sy, 8, sx, sy, 150);
  halo.addColorStop(0, 'rgba(255,236,170,0.95)');
  halo.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sx - 160, sy - 160, 320, 320);
  ctx.fillStyle = '#fff3b0';
  circle(ctx, sx, sy, 34);
  // Distant islets on the horizon, parallax against the camera.
  ctx.fillStyle = 'rgba(90,130,160,0.35)';
  for (let i = 0; i < 9; i++) {
    const hx = ((i * 340 - game.camera.x * 0.12) % 1500 + 1500) % 1500 - 120;
    const hy = 120 + hash2(i, 7) * 190 - game.camera.y * 0.03;
    ellipse(ctx, hx, hy, 90 + hash2(i, 3) * 70, 20);
    ctx.beginPath();
    ctx.moveTo(hx - 60, hy + 8);
    ctx.lineTo(hx + 60, hy + 8);
    ctx.lineTo(hx, hy + 74);
    ctx.closePath();
    ctx.fill();
  }
}

function drawCloudSea(ctx, game) {
  const { camera, time } = game;
  const drift = time * 9;
  const cell = 210;
  const x0 = Math.floor((camera.x - drift) / cell) - 1;
  const x1 = Math.floor((camera.x + VIEW_W / ZOOM) / cell) + 1;
  const y0 = Math.floor(camera.y / cell) - 1;
  const y1 = Math.floor((camera.y + VIEW_H / ZOOM) / cell) + 1;
  for (let gy = y0; gy <= y1; gy++) {
    for (let gx = x0; gx <= x1; gx++) {
      const h = hash2(gx, gy);
      const cx = gx * cell + drift + h * 90;
      const cy = gy * cell + hash2(gy, gx) * 80;
      ctx.fillStyle = h > 0.5 ? 'rgba(255,255,255,0.82)' : 'rgba(240,248,255,0.66)';
      ellipse(ctx, cx, cy, 120 + h * 80, 34 + h * 22);
      ellipse(ctx, cx + 70, cy + 12, 90, 26);
      ellipse(ctx, cx - 76, cy + 14, 84, 24);
    }
  }
}

function drawRoute(ctx, game) {
  const target = currentTarget(game.world, game.quest);
  const p = game.player;
  if (target) {
    dashedCurve(ctx, p.x, p.y, target.x, target.y, '#ffb703', 5, game.time);
    // Pulsing beacon over the delivery island so the eye lands on it.
    const pulse = 1 + 0.12 * Math.sin(game.time * 3.2);
    ctx.strokeStyle = 'rgba(255,183,3,0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(target.x, target.y, 128 * pulse, 84 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    const beam = ctx.createLinearGradient(0, target.y - 330, 0, target.y);
    beam.addColorStop(0, 'rgba(255,214,90,0)');
    beam.addColorStop(1, 'rgba(255,214,90,0.5)');
    ctx.fillStyle = beam;
    ctx.fillRect(target.x - 26, target.y - 330, 52, 330);
    drawFlag(ctx, target.x, target.y - 118, '#ffb703');
  }
  if (game.waypoint) {
    dashedCurve(ctx, p.x, p.y, game.waypoint.x, game.waypoint.y, '#35c4d8', 3, game.time);
    drawFlag(ctx, game.waypoint.x, game.waypoint.y - 40, '#35c4d8');
  }
}

function dashedCurve(ctx, ax, ay, bx, by, color, width, time) {
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2 - Math.min(260, Math.hypot(bx - ax, by - ay) * 0.16);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash([16, 13]);
  ctx.lineDashOffset = -time * 46;
  ctx.shadowColor = 'rgba(60,40,0,0.45)';
  ctx.shadowBlur = 4;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.quadraticCurveTo(mx, my, bx, by);
  ctx.stroke();
  ctx.restore();
}

function drawFlag(ctx, x, y, color) {
  ctx.strokeStyle = '#5b4636';
  ctx.lineWidth = 4;
  line(ctx, x, y + 44, x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 34, y + 10);
  ctx.lineTo(x, y + 21);
  ctx.closePath();
  ctx.fill();
}

function drawBridge(ctx, bridge, time) {
  const { a, b } = bridge;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const sag = Math.sin(time * 0.8 + a.x * 0.001) * 3;
  // Ropes.
  ctx.strokeStyle = 'rgba(91,70,54,0.85)';
  ctx.lineWidth = 3;
  for (const side of [-26, 26]) {
    ctx.beginPath();
    ctx.moveTo(a.x + px * side, a.y + py * side);
    ctx.quadraticCurveTo((a.x + b.x) / 2 + px * side, (a.y + b.y) / 2 + py * side + 26 + sag, b.x + px * side, b.y + py * side);
    ctx.stroke();
  }
  // Planks.
  const steps = Math.floor(len / 34);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const cx = a.x + dx * t;
    const cy = a.y + dy * t + Math.sin(t * Math.PI) * (16 + sag);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.atan2(uy, ux));
    ctx.fillStyle = i % 2 ? '#a97c50' : '#96683f';
    ctx.fillRect(-13, -27, 26, 54);
    ctx.restore();
  }
}

function drawIsland(ctx, game, isle) {
  const { time } = game;
  // Rocky underside tapering into the cloud sea.
  ctx.fillStyle = '#7a5c48';
  ctx.beginPath();
  ctx.moveTo(isle.x - isle.rx * 0.94, isle.y + 6);
  ctx.quadraticCurveTo(isle.x - isle.rx * 0.4, isle.y + isle.ry * 1.5, isle.x, isle.y + isle.ry * 1.95);
  ctx.quadraticCurveTo(isle.x + isle.rx * 0.4, isle.y + isle.ry * 1.5, isle.x + isle.rx * 0.94, isle.y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.beginPath();
  ctx.moveTo(isle.x, isle.y + isle.ry * 1.95);
  ctx.quadraticCurveTo(isle.x + isle.rx * 0.4, isle.y + isle.ry * 1.5, isle.x + isle.rx * 0.94, isle.y + 6);
  ctx.lineTo(isle.x, isle.y + 6);
  ctx.closePath();
  ctx.fill();

  // Grass top with a sunlit rim.
  const grass = ctx.createRadialGradient(
    isle.x - isle.rx * 0.3, isle.y - isle.ry * 0.4, 40, isle.x, isle.y, isle.rx);
  grass.addColorStop(0, `hsl(${isle.hue} 52% 62%)`);
  grass.addColorStop(0.75, `hsl(${isle.hue} 46% 48%)`);
  grass.addColorStop(1, `hsl(${isle.hue} 42% 38%)`);
  ctx.fillStyle = grass;
  ellipse(ctx, isle.x, isle.y, isle.rx, isle.ry);
  ctx.strokeStyle = 'rgba(255,255,230,0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(isle.x, isle.y, isle.rx - 3, isle.ry - 3, 0, Math.PI * 1.05, Math.PI * 1.75);
  ctx.stroke();

  // Flower and grass speckle, hash-stable so it never shimmers.
  for (let i = 0; i < 46; i++) {
    const h = hash2(i * 31 + Math.floor(isle.x), Math.floor(isle.y) + i * 17);
    const ang = h * Math.PI * 2;
    const r = 0.15 + hash2(i, Math.floor(isle.x)) * 0.78;
    const fx = isle.x + Math.cos(ang) * isle.rx * r;
    const fy = isle.y + Math.sin(ang) * isle.ry * r;
    ctx.fillStyle = h > 0.82 ? 'rgba(255,214,90,0.9)' : 'rgba(255,255,255,0.28)';
    circle(ctx, fx, fy, h > 0.82 ? 3.4 : 2.2);
  }

  // A pale path ring where villagers stroll.
  ctx.strokeStyle = 'rgba(240,225,190,0.5)';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.ellipse(isle.x, isle.y, isle.rx * 0.55, isle.ry * 0.55, 0, 0, Math.PI * 2);
  ctx.stroke();

  for (const house of isle.houses) drawHouse(ctx, isle.x + house.dx, isle.y + house.dy, house);
  const trees = isle.trees.slice().sort((a, b) => a.dy - b.dy);
  for (const tree of trees) drawTree(ctx, isle.x + tree.dx, isle.y + tree.dy, tree, time);
  drawLandmark(ctx, isle, time);
  drawNamePlate(ctx, isle);
}

function drawHouse(ctx, x, y, house) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ellipse(ctx, x, y + 16, house.w * 0.62, 10);
  ctx.fillStyle = '#f4ead5';
  ctx.fillRect(x - house.w / 2, y - 18, house.w, 36);
  ctx.fillStyle = ROOFS[house.roof];
  ctx.beginPath();
  ctx.moveTo(x - house.w / 2 - 7, y - 18);
  ctx.lineTo(x, y - 46);
  ctx.lineTo(x + house.w / 2 + 7, y - 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(x - 7, y - 2, 14, 20);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(x - house.w / 2 + 8, y - 10, 11, 11);
  ctx.fillRect(x + house.w / 2 - 19, y - 10, 11, 11);
}

function drawTree(ctx, x, y, tree, time) {
  const sway = Math.sin(time * 1.3 + x * 0.01) * 2.4;
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ellipse(ctx, x + 6, y + 8, 20 * tree.size, 7);
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(x - 3, y - 16 * tree.size, 6, 18 * tree.size);
  if (tree.pine) {
    ctx.fillStyle = '#2e6b4f';
    for (let i = 0; i < 3; i++) {
      const w = (30 - i * 7) * tree.size;
      const top = y - (30 + i * 17) * tree.size;
      ctx.beginPath();
      ctx.moveTo(x - w / 2 + sway, top + 24 * tree.size);
      ctx.lineTo(x + sway, top);
      ctx.lineTo(x + w / 2 + sway, top + 24 * tree.size);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#3f8f57';
    circle(ctx, x + sway, y - 34 * tree.size, 21 * tree.size);
    ctx.fillStyle = '#54a868';
    circle(ctx, x - 13 * tree.size + sway, y - 24 * tree.size, 14 * tree.size);
    circle(ctx, x + 14 * tree.size + sway, y - 25 * tree.size, 15 * tree.size);
    ctx.fillStyle = 'rgba(255,120,120,0.85)';
    circle(ctx, x + sway - 6, y - 36 * tree.size, 3);
    circle(ctx, x + sway + 9, y - 28 * tree.size, 3);
  }
}

// One unmistakable building per landmark kind, tall enough to steer by.
function drawLandmark(ctx, isle, time) {
  const x = isle.x;
  const y = isle.y;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ellipse(ctx, x, y + 34, 74, 15);
  switch (isle.kind) {
    case 'post': {
      ctx.fillStyle = '#fdf6e3';
      ctx.fillRect(x - 62, y - 44, 124, 78);
      ctx.fillStyle = '#c8553d';
      ctx.beginPath();
      ctx.moveTo(x - 74, y - 44); ctx.lineTo(x, y - 92); ctx.lineTo(x + 74, y - 44);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6b4a2f';
      ctx.fillRect(x - 14, y - 8, 28, 42);
      ctx.fillStyle = '#ffb703';
      ctx.fillRect(x - 40, y - 34, 80, 20);
      ctx.fillStyle = '#5b4636';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SKYPOST', x, y - 19);
      drawFlag(ctx, x + 52, y - 118, '#c8553d');
      break;
    }
    case 'spire': {
      ctx.fillStyle = '#e8dcc3';
      ctx.beginPath();
      ctx.moveTo(x - 30, y + 34); ctx.lineTo(x - 13, y - 118); ctx.lineTo(x + 13, y - 118); ctx.lineTo(x + 30, y + 34);
      ctx.closePath(); ctx.fill();
      const glow = ctx.createRadialGradient(x, y - 138, 4, x, y - 138, 66);
      glow.addColorStop(0, 'rgba(255,220,120,0.95)');
      glow.addColorStop(1, 'rgba(255,220,120,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 70, y - 208, 140, 140);
      ctx.fillStyle = '#ffd166';
      circle(ctx, x, y - 138, 19);
      ctx.fillStyle = '#8a6d3b';
      ctx.fillRect(x - 20, y - 122, 40, 8);
      break;
    }
    case 'mill': {
      ctx.fillStyle = '#f4ead5';
      ctx.beginPath();
      ctx.moveTo(x - 34, y + 34); ctx.lineTo(x - 20, y - 66); ctx.lineTo(x + 20, y - 66); ctx.lineTo(x + 34, y + 34);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8e5ea2';
      ctx.beginPath();
      ctx.moveTo(x - 30, y - 66); ctx.lineTo(x, y - 96); ctx.lineTo(x + 30, y - 66);
      ctx.closePath(); ctx.fill();
      ctx.save();
      ctx.translate(x, y - 78);
      ctx.rotate(time * 0.7);
      ctx.fillStyle = 'rgba(255,251,235,0.95)';
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillRect(-5, -86, 22, 80);
      }
      ctx.restore();
      ctx.fillStyle = '#6b4a2f';
      circle(ctx, x, y - 78, 8);
      break;
    }
    case 'harbor': {
      ctx.fillStyle = '#7a5c48';
      ctx.fillRect(x - 96, y + 8, 192, 16);
      for (let i = -3; i <= 3; i++) ctx.fillRect(x + i * 28 - 3, y + 20, 6, 26);
      drawMiniSkiff(ctx, x - 58, y - 16, 0.9);
      drawMiniSkiff(ctx, x + 46, y - 26, 1.1);
      ctx.fillStyle = '#3d6e9e';
      ctx.fillRect(x - 8, y - 84, 16, 92);
      drawFlag(ctx, x, y - 128, '#3d6e9e');
      break;
    }
    case 'dome': {
      ctx.fillStyle = '#dfe7ef';
      ctx.fillRect(x - 56, y - 26, 112, 60);
      ctx.fillStyle = '#5b7fa6';
      ctx.beginPath();
      ctx.arc(x, y - 26, 56, Math.PI, 0);
      ctx.closePath(); ctx.fill();
      ctx.save();
      ctx.translate(x + 18, y - 62);
      ctx.rotate(-0.6);
      ctx.fillStyle = '#33475b';
      ctx.fillRect(-8, -64, 16, 72);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(-11, -72, 22, 12);
      ctx.restore();
      ctx.fillStyle = '#fff7cc';
      for (let i = 0; i < 6; i++) circle(ctx, x - 40 + hash2(i, 9) * 80, y - 70 + hash2(i, 4) * 34, 2.4);
      break;
    }
    case 'garden': {
      for (let i = 0; i < 7; i++) {
        const gx = x - 78 + i * 26;
        ctx.strokeStyle = '#3f8f57';
        ctx.lineWidth = 4;
        line(ctx, gx, y + 28, gx, y - 26 - hash2(i, 2) * 34);
        ctx.fillStyle = ['#ef6f9c', '#ffd166', '#c77dff', '#ff8fa3'][i % 4];
        circle(ctx, gx, y - 34 - hash2(i, 2) * 34, 13);
        ctx.fillStyle = '#fff3b0';
        circle(ctx, gx, y - 34 - hash2(i, 2) * 34, 5);
      }
      ctx.fillStyle = 'rgba(120,200,240,0.75)';
      ellipse(ctx, x, y + 30, 88, 17);
      break;
    }
    case 'market': {
      for (let i = -1; i <= 1; i++) {
        const mx = x + i * 76;
        ctx.fillStyle = '#f4ead5';
        ctx.fillRect(mx - 32, y - 12, 64, 44);
        ctx.fillStyle = ROOFS[(i + 4) % ROOFS.length];
        for (let s = 0; s < 4; s++) {
          if (s % 2 === 0) ctx.fillRect(mx - 38 + s * 19, y - 34, 19, 24);
        }
        ctx.fillStyle = '#ffffff';
        for (let s = 0; s < 4; s++) {
          if (s % 2 === 1) ctx.fillRect(mx - 38 + s * 19, y - 34, 19, 24);
        }
      }
      // Kites overhead, the market's namesake.
      for (let i = 0; i < 3; i++) {
        const kx = x - 70 + i * 66 + Math.sin(time * 1.4 + i * 2) * 10;
        const ky = y - 112 - i * 16;
        ctx.fillStyle = ROOFS[i];
        ctx.beginPath();
        ctx.moveTo(kx, ky - 18); ctx.lineTo(kx + 14, ky); ctx.lineTo(kx, ky + 22); ctx.lineTo(kx - 14, ky);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(90,70,50,0.6)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(kx, ky + 22);
        ctx.quadraticCurveTo(kx + 12, ky + 48, kx - 4, ky + 74);
        ctx.stroke();
      }
      break;
    }
    case 'falls': {
      ctx.fillStyle = '#8fa3b0';
      ctx.beginPath();
      ctx.moveTo(x - 70, y + 34); ctx.lineTo(x - 34, y - 92); ctx.lineTo(x + 30, y - 92); ctx.lineTo(x + 70, y + 34);
      ctx.closePath(); ctx.fill();
      const fall = ctx.createLinearGradient(0, y - 92, 0, y + 120);
      fall.addColorStop(0, 'rgba(190,235,255,0.95)');
      fall.addColorStop(1, 'rgba(190,235,255,0.05)');
      ctx.fillStyle = fall;
      ctx.fillRect(x - 17, y - 92, 34, 214);
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const off = ((time * 130 + i * 70) % 200);
        line(ctx, x - 10 + i * 10, y - 88 + off, x - 10 + i * 10, y - 62 + off);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ellipse(ctx, x, y + 42, 62, 15);
      break;
    }
    case 'forge': {
      ctx.fillStyle = '#5d4a42';
      ctx.fillRect(x - 58, y - 30, 116, 64);
      ctx.fillStyle = '#3d2f2a';
      ctx.fillRect(x + 26, y - 96, 24, 70);
      ctx.fillStyle = 'rgba(240,240,240,0.75)';
      for (let i = 0; i < 3; i++) {
        const rise = ((time * 26 + i * 30) % 88);
        circle(ctx, x + 38 + Math.sin(time + i) * 7, y - 104 - rise, 10 + rise * 0.16);
      }
      ctx.fillStyle = '#ff8c42';
      ellipse(ctx, x - 16, y + 8, 30, 17);
      ctx.fillStyle = '#ffd166';
      ellipse(ctx, x - 16, y + 8, 16, 9);
      break;
    }
    case 'shrine': {
      ctx.fillStyle = '#c8553d';
      ctx.fillRect(x - 66, y - 76, 13, 110);
      ctx.fillRect(x + 53, y - 76, 13, 110);
      ctx.fillRect(x - 84, y - 94, 168, 15);
      ctx.fillRect(x - 70, y - 58, 140, 11);
      const sway = Math.sin(time * 1.6) * 5;
      ctx.strokeStyle = '#6b4a2f';
      ctx.lineWidth = 3;
      line(ctx, x, y - 47, x + sway, y - 20);
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.arc(x + sway, y - 8, 17, Math.PI, 0);
      ctx.lineTo(x + sway + 17, y + 8);
      ctx.lineTo(x + sway - 17, y + 8);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'library': {
      ctx.fillStyle = '#e9e2d0';
      ctx.fillRect(x - 72, y - 58, 144, 92);
      ctx.fillStyle = '#5b7fa6';
      ctx.beginPath();
      ctx.moveTo(x - 84, y - 58); ctx.lineTo(x, y - 102); ctx.lineTo(x + 84, y - 58);
      ctx.closePath(); ctx.fill();
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = '#f7f2df';
        ctx.fillRect(x - 58 + i * 26, y - 44, 13, 66);
      }
      ctx.fillStyle = '#33475b';
      ctx.fillRect(x - 13, y - 6, 26, 40);
      // A giant open book on the roof.
      ctx.fillStyle = '#fffdf4';
      ctx.beginPath();
      ctx.moveTo(x, y - 118);
      ctx.quadraticCurveTo(x - 34, y - 132, x - 52, y - 116);
      ctx.lineTo(x - 52, y - 96);
      ctx.quadraticCurveTo(x - 30, y - 108, x, y - 98);
      ctx.quadraticCurveTo(x + 30, y - 108, x + 52, y - 96);
      ctx.lineTo(x + 52, y - 116);
      ctx.quadraticCurveTo(x + 34, y - 132, x, y - 118);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'beacon': {
      ctx.fillStyle = '#e8dcc3';
      ctx.beginPath();
      ctx.moveTo(x - 34, y + 34); ctx.lineTo(x - 18, y - 104); ctx.lineTo(x + 18, y - 104); ctx.lineTo(x + 34, y + 34);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c8553d';
      ctx.fillRect(x - 27, y - 58, 54, 17);
      ctx.fillRect(x - 22, y - 96, 44, 15);
      const sweep = time * 0.9;
      ctx.fillStyle = 'rgba(255,230,150,0.28)';
      ctx.beginPath();
      ctx.moveTo(x, y - 126);
      ctx.lineTo(x + Math.cos(sweep) * 330, y - 126 + Math.sin(sweep) * 90);
      ctx.lineTo(x + Math.cos(sweep + 0.32) * 330, y - 126 + Math.sin(sweep + 0.32) * 90);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd166';
      circle(ctx, x, y - 126, 17);
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.moveTo(x - 20, y - 146); ctx.lineTo(x - 12, y - 168); ctx.lineTo(x, y - 150);
      ctx.lineTo(x + 12, y - 168); ctx.lineTo(x + 20, y - 146);
      ctx.closePath(); ctx.fill();
      break;
    }
    default:
      break;
  }
}

function drawNamePlate(ctx, isle) {
  const label = isle.discovered ? `${isle.name} ✓` : isle.name;
  ctx.font = 'bold 21px system-ui, sans-serif';
  const w = ctx.measureText(label).width + 26;
  const x = isle.x - w / 2;
  const y = isle.y + isle.ry * 0.62;
  ctx.fillStyle = 'rgba(38,44,52,0.72)';
  roundRect(ctx, x, y, w, 32, 16);
  ctx.fill();
  ctx.fillStyle = '#fff8e6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, isle.x, y + 17);
  ctx.textBaseline = 'alphabetic';
}

function drawUpdraft(ctx, ring, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 4;
  ctx.setLineDash([22, 16]);
  ctx.lineDashOffset = -time * 70;
  ctx.beginPath();
  ctx.ellipse(ring.x, ring.y, ring.r, ring.r * 0.62, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(140,220,255,0.8)';
  for (let i = 0; i < 3; i++) {
    const ang = time * 1.8 + ring.spin + (i * Math.PI * 2) / 3;
    const ax = ring.x + Math.cos(ang) * ring.r * 0.62;
    const ay = ring.y + Math.sin(ang) * ring.r * 0.4 - 16;
    ctx.beginPath();
    ctx.moveTo(ax - 11, ay + 12);
    ctx.lineTo(ax, ay - 8);
    ctx.lineTo(ax + 11, ay + 12);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStamp(ctx, stamp, time) {
  const bob = Math.sin(time * 2.6 + stamp.x * 0.01) * 5;
  ctx.save();
  ctx.translate(stamp.x, stamp.y + bob);
  ctx.rotate(Math.sin(time * 1.8 + stamp.y * 0.01) * 0.18);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ellipse(ctx, 0, 20 - bob, 17, 5);
  ctx.fillStyle = '#fff8e6';
  ctx.fillRect(-17, -13, 34, 26);
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([4, 3]);
  ctx.strokeRect(-17, -13, 34, 26);
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffb703';
  star(ctx, 0, 0, 9, 4.2);
  ctx.restore();
}

function drawVillager(ctx, villager, time) {
  const bob = Math.abs(Math.sin(time * 5 + villager.ang * 4)) * 3;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ellipse(ctx, villager.x, villager.y + 15, 13, 4.5);
  ctx.fillStyle = COATS[villager.coat];
  roundRect(ctx, villager.x - 10, villager.y - 14 - bob, 20, 27, 8);
  ctx.fill();
  ctx.fillStyle = '#f2c99a';
  circle(ctx, villager.x, villager.y - 24 - bob, 9.5);
  ctx.fillStyle = '#5b4636';
  ctx.beginPath();
  ctx.arc(villager.x, villager.y - 27 - bob, 9.5, Math.PI, 0);
  ctx.fill();
}

function drawMiniSkiff(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#8a5a36';
  ctx.beginPath();
  ctx.moveTo(-42, 8); ctx.quadraticCurveTo(0, 30, 46, 4); ctx.lineTo(34, -8); ctx.lineTo(-32, -8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4ead5';
  ctx.beginPath();
  ctx.moveTo(0, -52); ctx.lineTo(26, -8); ctx.lineTo(0, -8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 4;
  line(ctx, 0, -54, 0, -6);
  ctx.restore();
}

function drawSkiffAndCourier(ctx, game) {
  const p = game.player;
  if (p.mode === 'foot') {
    drawSkiff(ctx, p.skiff.x, p.skiff.y, p.skiff.angle, game.time, false);
    drawCourier(ctx, p, game.time, false);
  } else {
    const lift = 26 + Math.sin(game.time * 2.2) * 4;
    ctx.fillStyle = 'rgba(40,60,80,0.25)';
    ellipse(ctx, p.x + 14, p.y + 34, 58, 15);
    drawSkiff(ctx, p.x, p.y - lift, p.skiff.angle, game.time, true);
    drawCourier(ctx, { ...p, y: p.y - lift - 6 }, game.time, true);
    if (game.input.boosting() && p.boostFuel > 0.02) drawBoostFlame(ctx, p, lift);
  }
}

function drawSkiff(ctx, x, y, angle, time, flying) {
  ctx.save();
  ctx.translate(x, y + (flying ? 0 : Math.sin(time * 1.8) * 2.5));
  ctx.rotate(clamp(Math.sin(angle), -1, 1) * 0.1);
  if (Math.cos(angle) < 0) ctx.scale(-1, 1);
  // Hull.
  ctx.fillStyle = '#8a5a36';
  ctx.beginPath();
  ctx.moveTo(-58, 10);
  ctx.quadraticCurveTo(-30, 38, 22, 34);
  ctx.quadraticCurveTo(58, 30, 70, 2);
  ctx.lineTo(52, -10);
  ctx.lineTo(-44, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a97c50';
  ctx.fillRect(-46, -14, 100, 9);
  ctx.fillStyle = '#c8553d';
  ctx.fillRect(-46, 4, 104, 7);
  // Mast and striped sail.
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 5;
  line(ctx, 2, -12, 2, -84);
  ctx.fillStyle = '#fdf6e3';
  ctx.beginPath();
  ctx.moveTo(6, -82);
  ctx.quadraticCurveTo(52, -52, 40, -14);
  ctx.lineTo(6, -14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffb703';
  ctx.beginPath();
  ctx.moveTo(6, -62);
  ctx.quadraticCurveTo(38, -44, 34, -30);
  ctx.lineTo(6, -30);
  ctx.closePath();
  ctx.fill();
  // Lantern at the bow and a spinning prop at the stern.
  ctx.fillStyle = '#ffd166';
  circle(ctx, 62, -12, 7);
  ctx.save();
  ctx.translate(-60, 2);
  ctx.rotate(time * (flying ? 26 : 3));
  ctx.fillStyle = 'rgba(90,70,50,0.85)';
  ctx.fillRect(-3, -24, 6, 48);
  ctx.fillRect(-24, -3, 48, 6);
  ctx.restore();
  ctx.restore();
}

function drawBoostFlame(ctx, p, lift) {
  const back = p.skiff.angle + Math.PI;
  const fx = p.x + Math.cos(back) * 66;
  const fy = p.y - lift + Math.sin(back) * 30;
  const grad = ctx.createRadialGradient(fx, fy, 2, fx, fy, 44);
  grad.addColorStop(0, 'rgba(255,240,180,0.95)');
  grad.addColorStop(0.5, 'rgba(255,150,60,0.8)');
  grad.addColorStop(1, 'rgba(255,90,40,0)');
  ctx.fillStyle = grad;
  circle(ctx, fx, fy, 44);
}

function drawCourier(ctx, p, time, seated) {
  const bob = seated ? 0 : Math.abs(Math.sin(p.walkPhase)) * 4;
  const x = p.x;
  const y = p.y - bob;
  if (!seated) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ellipse(ctx, x, p.y + 24, 17, 6);
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(p.facing * 1.28, 1.28);
  // Legs mid-stride.
  if (!seated) {
    ctx.strokeStyle = '#33475b';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    const swing = Math.sin(p.walkPhase) * 11;
    line(ctx, 0, 8, swing, 24);
    line(ctx, 0, 8, -swing, 24);
  }
  // Coat.
  ctx.fillStyle = '#1f7a8c';
  roundRect(ctx, -13, -20, 26, 32, 9);
  ctx.fill();
  ctx.fillStyle = '#ffb703';
  ctx.fillRect(-13, 2, 26, 5);
  // Parcel backpack, the whole job in one box.
  ctx.fillStyle = '#c89b6a';
  roundRect(ctx, -24, -22, 15, 19, 3);
  ctx.fill();
  ctx.strokeStyle = '#8a5a36';
  ctx.lineWidth = 2;
  line(ctx, -24, -13, -9, -13);
  line(ctx, -16, -22, -16, -3);
  // Arm.
  ctx.strokeStyle = '#1f7a8c';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  line(ctx, 8, -12, 16, 2 + (seated ? 0 : Math.sin(p.walkPhase) * 5));
  // Head, cap and flowing scarf.
  ctx.fillStyle = '#f2c99a';
  circle(ctx, 2, -32, 12);
  ctx.fillStyle = '#c8553d';
  ctx.beginPath();
  ctx.arc(2, -36, 12.5, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  ctx.fillRect(6, -40, 17, 5);
  ctx.strokeStyle = '#ffb703';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-6, -24);
  ctx.quadraticCurveTo(-24, -20 + Math.sin(time * 6) * 4, -36, -12 + Math.sin(time * 6 + 1) * 6);
  ctx.stroke();
  ctx.fillStyle = '#263238';
  circle(ctx, 8, -32, 2.2);
  ctx.restore();
}

function drawParticles(ctx, game) {
  for (const particle of game.particles) {
    ctx.globalAlpha = clamp(particle.life, 0, 1);
    ctx.fillStyle = particle.color;
    circle(ctx, particle.x, particle.y, particle.size);
  }
  ctx.globalAlpha = 1;
}

function drawBird(ctx, bird, time) {
  const flap = Math.sin(time * 9 + bird.phase) * 6;
  ctx.strokeStyle = 'rgba(50,70,90,0.75)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(bird.x - 13, bird.y - flap);
  ctx.quadraticCurveTo(bird.x, bird.y + 4, bird.x + 13, bird.y - flap);
  ctx.stroke();
}

function drawVignette(ctx) {
  const grad = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.52, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.98);
  grad.addColorStop(0, 'rgba(20,40,60,0)');
  grad.addColorStop(1, 'rgba(20,40,60,0.20)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

export function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function line(ctx, ax, ay, bx, by) {
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function star(ctx, x, y, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(ang) * r;
    const py = y + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

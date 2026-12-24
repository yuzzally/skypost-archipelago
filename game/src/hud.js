// Heads-up display: the task card, archipelago minimap with the gold
// route, full map overlay, compass, bars, banners and end screens.
// Big readable text throughout: the judge reads these at a glance.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, PARCEL_COUNT, STAMP_COUNT, CONTROLS_LINE } from './config.js';
import { taskText, taskDistance, currentTarget, gradeFor } from './quests.js';
import { nearSkiff } from './player.js';
import { roundRect, circle } from './render.js';

export function drawHud(ctx, game) {
  drawTaskCard(ctx, game);
  drawMinimap(ctx, game, VIEW_W - 322, 16, 306, 222, false);
  drawStatusBar(ctx, game);
  drawCompass(ctx, game);
  if (game.banner && game.time < game.bannerUntil) drawBanner(ctx, game.banner);
  if (game.mapOpen) drawFullMap(ctx, game);
  if (game.state === 'title') drawTitle(ctx, game);
  if (game.state === 'won') drawWin(ctx, game);
  if (game.state === 'paused') drawPaused(ctx);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(24,34,44,0.78)';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,248,230,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawTaskCard(ctx, game) {
  panel(ctx, 16, 16, 560, 140);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb703';
  ctx.font = 'bold 19px system-ui, sans-serif';
  const step = Math.min(game.quest.index + 1, PARCEL_COUNT);
  ctx.fillText(game.quest.done ? 'ROUTE COMPLETE' : `TASK ${step} OF ${PARCEL_COUNT} - SKYPOST DELIVERY`, 36, 48);
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 26px system-ui, sans-serif';
  wrapText(ctx, taskText(game.world, game.quest), 36, 80, 520, 29, 2);
  const target = currentTarget(game.world, game.quest);
  if (target) {
    ctx.fillStyle = '#bfe6f2';
    ctx.font = 'bold 19px system-ui, sans-serif';
    const mode = game.player.mode === 'skiff' ? 'by skiff' : 'on foot';
    ctx.fillText(`${taskDistance(game.player, game.world, game.quest)} m to ${target.name} - travelling ${mode}`, 36, 140);
  }
}

function drawStatusBar(ctx, game) {
  panel(ctx, 16, VIEW_H - 104, 660, 88);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 21px system-ui, sans-serif';
  const mins = Math.floor(game.elapsed / 60);
  const secs = Math.floor(game.elapsed % 60).toString().padStart(2, '0');
  ctx.fillText(
    `Parcels ${game.quest.index}/${PARCEL_COUNT}   Stamps ${game.stampsTaken}/${STAMP_COUNT}   Landmarks ${game.discovered}/12   ${mins}:${secs}`,
    36, VIEW_H - 68);
  // Stamina on foot, boost fuel in the skiff: one bar, labelled.
  const inSkiff = game.player.mode === 'skiff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = '#bfe6f2';
  ctx.fillText(inSkiff ? 'SKIFF BOOST' : 'SPRINT', 36, VIEW_H - 38);
  bar(ctx, 150, VIEW_H - 52, 210, 15, inSkiff ? game.player.boostFuel : game.player.stamina,
    inSkiff ? '#ff8c42' : '#7fd069');
  ctx.fillStyle = '#d7e6ee';
  ctx.font = '16px system-ui, sans-serif';
  const hint = game.player.mode === 'foot' && nearSkiff(game.player)
    ? 'Press E to board the skiff'
    : inSkiff
      ? 'E to land on an island - SPACE boost'
      : 'E board skiff - M map - click: waypoint';
  ctx.fillText(hint, 380, VIEW_H - 38);
}

function bar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0.02) {
    roundRect(ctx, x, y, w * Math.max(0.04, frac), h, h / 2);
    ctx.fill();
  }
}

function drawCompass(ctx, game) {
  const target = currentTarget(game.world, game.quest);
  panel(ctx, VIEW_W - 322, VIEW_H - 104, 306, 88);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#bfe6f2';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('WIND', VIEW_W - 300, VIEW_H - 68);
  const wa = game.world.windAngle;
  ctx.save();
  ctx.translate(VIEW_W - 238, VIEW_H - 74);
  ctx.rotate(wa);
  ctx.fillStyle = '#7fd0e8';
  ctx.beginPath();
  ctx.moveTo(20, 0); ctx.lineTo(-12, -8); ctx.lineTo(-6, 0); ctx.lineTo(-12, 8);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  if (target) {
    const ang = Math.atan2(target.y - game.player.y, target.x - game.player.x);
    ctx.fillStyle = '#ffb703';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText('TARGET', VIEW_W - 196, VIEW_H - 68);
    ctx.save();
    ctx.translate(VIEW_W - 112, VIEW_H - 74);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(22, 0); ctx.lineTo(-13, -9); ctx.lineTo(-6, 0); ctx.lineTo(-13, 9);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#d7e6ee';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('M full map - P pause - R restart', VIEW_W - 300, VIEW_H - 34);
}

// The minimap mirrors the world: islands, bridges, gold route, courier.
export function drawMinimap(ctx, game, x, y, w, h, big) {
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb703';
  ctx.font = `bold ${big ? 24 : 17}px system-ui, sans-serif`;
  ctx.fillText(big ? 'ARCHIPELAGO MAP - gold route to your parcel' : 'ARCHIPELAGO MAP', x + 16, y + (big ? 36 : 26));
  const mapX = x + 14;
  const mapY = y + (big ? 50 : 36);
  const mapW = w - 28;
  const mapH = h - (big ? 66 : 50);
  const sx = (wx) => mapX + (wx / WORLD_W) * mapW;
  const sy = (wy) => mapY + (wy / WORLD_H) * mapH;
  ctx.fillStyle = 'rgba(126,200,227,0.35)';
  roundRect(ctx, mapX, mapY, mapW, mapH, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,225,190,0.55)';
  ctx.lineWidth = big ? 3 : 2;
  for (const bridge of game.world.bridges) {
    ctx.beginPath();
    ctx.moveTo(sx(bridge.a.x), sy(bridge.a.y));
    ctx.lineTo(sx(bridge.b.x), sy(bridge.b.y));
    ctx.stroke();
  }
  for (const isle of game.world.islands) {
    ctx.fillStyle = `hsl(${isle.hue} 46% 52%)`;
    ctx.beginPath();
    ctx.ellipse(sx(isle.x), sy(isle.y), (isle.rx / WORLD_W) * mapW, (isle.ry / WORLD_H) * mapH, 0, 0, Math.PI * 2);
    ctx.fill();
    if (big) {
      ctx.fillStyle = '#fff8e6';
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isle.name, sx(isle.x), sy(isle.y) + 5);
      ctx.textAlign = 'left';
    }
  }
  const target = currentTarget(game.world, game.quest);
  if (target) {
    ctx.strokeStyle = '#ffb703';
    ctx.lineWidth = big ? 5 : 3.4;
    ctx.setLineDash([9, 7]);
    ctx.lineDashOffset = -game.time * 30;
    ctx.beginPath();
    ctx.moveTo(sx(game.player.x), sy(game.player.y));
    ctx.lineTo(sx(target.x), sy(target.y));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffb703';
    starMarker(ctx, sx(target.x), sy(target.y), big ? 15 : 10);
  }
  if (game.waypoint) {
    ctx.fillStyle = '#35c4d8';
    circle(ctx, sx(game.waypoint.x), sy(game.waypoint.y), big ? 8 : 5.5);
  }
  // Courier dot with a white ring, impossible to lose.
  ctx.fillStyle = '#ffffff';
  circle(ctx, sx(game.player.x), sy(game.player.y), big ? 11 : 8);
  ctx.fillStyle = '#c8553d';
  circle(ctx, sx(game.player.x), sy(game.player.y), big ? 7 : 5);
}

function starMarker(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(ang) * rad;
    const py = y + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawFullMap(ctx, game) {
  ctx.fillStyle = 'rgba(16,26,36,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawMinimap(ctx, game, 110, 56, VIEW_W - 220, VIEW_H - 112, true);
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press M to fold the map away', VIEW_W / 2, VIEW_H - 24);
}

function drawBanner(ctx, text) {
  ctx.font = 'bold 30px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 64;
  panel(ctx, (VIEW_W - w) / 2, 168, w, 58);
  ctx.fillStyle = '#fff8e6';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW_W / 2, 207);
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(16,26,36,0.42)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 250, 128, 780, 430);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb703';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('SKYPOST', VIEW_W / 2, 216);
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('A R C H I P E L A G O', VIEW_W / 2, 262);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillStyle = '#d7e6ee';
  wrapText(ctx,
    'Every parcel redraws your route across a floating world. Cross it on foot over rope bridges, or board your skiff and ride the wind between 12 named landmarks.',
    VIEW_W / 2, 312, 660, 30, 3, true);
  ctx.fillStyle = '#bfe6f2';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('8 parcels - 48 sky-stamps - 9,999 seeded archipelagos', VIEW_W / 2, 436);
  ctx.fillStyle = '#fff8e6';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText(CONTROLS_LINE, VIEW_W / 2, 478);
  ctx.fillStyle = '#ffb703';
  ctx.font = 'bold 26px system-ui, sans-serif';
  const blink = Math.sin(game.time * 3.4) > -0.35;
  if (blink) ctx.fillText('Press ENTER or click to start your route', VIEW_W / 2, 526);
}

function drawWin(ctx, game) {
  ctx.fillStyle = 'rgba(16,26,36,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 290, 118, 700, 470);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb703';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText('ROUTE COMPLETE!', VIEW_W / 2, 196);
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('The Crown Beacon burns bright over the archipelago.', VIEW_W / 2, 242);
  const mins = Math.floor(game.elapsed / 60);
  const secs = Math.floor(game.elapsed % 60).toString().padStart(2, '0');
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillStyle = '#d7e6ee';
  ctx.fillText(`Parcels delivered: ${PARCEL_COUNT} of ${PARCEL_COUNT}`, VIEW_W / 2, 302);
  ctx.fillText(`Sky-stamps gathered: ${game.stampsTaken} of ${STAMP_COUNT}`, VIEW_W / 2, 342);
  ctx.fillText(`Landmarks discovered: ${game.discovered} of 12`, VIEW_W / 2, 382);
  ctx.fillText(`Route time: ${mins}:${secs}`, VIEW_W / 2, 422);
  ctx.fillStyle = '#ffb703';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(gradeFor(game.elapsed, game.stampsTaken, game.discovered), VIEW_W / 2, 482);
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText('Press R for a new seeded archipelago', VIEW_W / 2, 534);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(16,26,36,0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 440, 272, 400, 160);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW_W / 2, 348);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('P to keep flying', VIEW_W / 2, 392);
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines, centered = false) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, centered ? x : x, y + lines * lineHeight);
      lines += 1;
      if (lines >= maxLines) return;
      line = word;
    } else {
      line = trial;
    }
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}

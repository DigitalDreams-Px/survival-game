// render.js — every pixel of Emberfall Vale: the island, its day and night
// sky, the warden, the wolves, the fires, and the HUD in the same wood-and-
// ember art. All drawing is canvas 2D, no images.

import { CANVAS_WIDTH, CANVAS_HEIGHT, WORLD_WIDTH, WORLD_HEIGHT, DAY_FRACTION, SLOT_DEFS, CAMPFIRE_COST, TORCH_COST } from './config.js';

function skyColors(timeOfDay) {
  const night = timeOfDay >= DAY_FRACTION;
  const dusk = timeOfDay > DAY_FRACTION - 0.12 && timeOfDay < DAY_FRACTION + 0.06;
  if (night) return { top: '#0b1026', mid: '#1b2340', ground: '#2c3a2a', dark: 0.55 };
  if (dusk) return { top: '#e8824f', mid: '#f7b267', ground: '#5d7a44', dark: 0.12 };
  if (timeOfDay < 0.08) return { top: '#f2a65e', mid: '#f7cf8a', ground: '#6d8a4a', dark: 0.06 };
  return { top: '#7ec3e8', mid: '#bfe6f2', ground: '#6f9a4b', dark: 0 };
}

export function isNight(timeOfDay) {
  return timeOfDay >= DAY_FRACTION;
}

function drawSky(ctx, state) {
  const sky = skyColors(state.timeOfDay);
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  g.addColorStop(0, sky.top);
  g.addColorStop(0.55, sky.mid);
  g.addColorStop(1, sky.ground);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Sun or moon on its arc across the sky.
  const t = state.timeOfDay;
  const arcX = 120 + (t / 1) * (CANVAS_WIDTH - 240);
  const arcY = 150 - Math.sin(t * Math.PI) * 95;
  if (!isNight(t)) {
    ctx.save();
    ctx.fillStyle = '#ffd94d';
    ctx.shadowColor = '#ffdf80';
    ctx.shadowBlur = 42;
    ctx.beginPath();
    ctx.arc(arcX, Math.max(46, arcY), 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    ctx.save();
    ctx.fillStyle = '#e8ecf7';
    ctx.shadowColor = '#cdd7ff';
    ctx.shadowBlur = 30;
    ctx.beginPath();
    ctx.arc(arcX, Math.max(46, arcY), 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b9c2dd';
    ctx.beginPath();
    ctx.arc(arcX - 7, Math.max(46, arcY) - 5, 6, 0, Math.PI * 2);
    ctx.arc(arcX + 8, Math.max(46, arcY) + 7, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Stars.
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 60; i++) {
      const sx = (i * 197.3) % CANVAS_WIDTH;
      const sy = (i * 89.7) % 260;
      ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(i * 2.7 + state.animTime));
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
}

function drawGround(ctx, state) {
  const cam = state.camera;
  const sky = skyColors(state.timeOfDay);
  // Island body.
  ctx.fillStyle = sky.ground;
  ctx.beginPath();
  ctx.ellipse(WORLD_WIDTH / 2 - cam.x, WORLD_HEIGHT / 2 - cam.y, WORLD_WIDTH / 2, WORLD_HEIGHT / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Mown clearing around the spawn.
  ctx.fillStyle = 'rgba(214, 196, 130, 0.35)';
  ctx.beginPath();
  ctx.ellipse(WORLD_WIDTH / 2 - cam.x, WORLD_HEIGHT / 2 - cam.y, 260, 190, 0, 0, Math.PI * 2);
  ctx.fill();
  // Dirt patches.
  ctx.fillStyle = 'rgba(122, 90, 52, 0.5)';
  for (const [px, py, pr] of [[420, 380, 70], [1650, 1080, 90], [900, 1250, 60], [1500, 320, 55]]) {
    ctx.beginPath();
    ctx.ellipse(px - cam.x, py - cam.y, pr, pr * 0.6, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Pond.
  const pond = state.world.pond;
  ctx.fillStyle = '#3f7fa8';
  ctx.beginPath();
  ctx.ellipse(pond.x - cam.x, pond.y - cam.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.ellipse(pond.x - cam.x - 30, pond.y - cam.y - 18, pond.rx * 0.55, pond.ry * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7ec3e8';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Stillwater Pond', pond.x - cam.x, pond.y - cam.y + 4);
}

function drawGrass(ctx, state) {
  const cam = state.camera;
  ctx.strokeStyle = 'rgba(46, 110, 52, 0.9)';
  ctx.lineWidth = 2;
  for (const tuft of state.world.grass) {
    const sx = tuft.x - cam.x;
    const sy = tuft.y - cam.y;
    if (sx < -20 || sx > CANVAS_WIDTH + 20 || sy < -20 || sy > CANVAS_HEIGHT + 20) continue;
    const sway = Math.sin(state.animTime * 1.4 + tuft.phase) * 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - 3 + sway, sy - tuft.len);
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + 3 + sway, sy - tuft.len - 2);
    ctx.stroke();
  }
}

function drawTree(ctx, node, cam, animTime) {
  const sx = node.x - cam.x;
  const sy = node.y - cam.y;
  const sway = Math.sin(animTime * 0.9 + node.sway) * 3 * node.size;
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(sx - 5 * node.size, sy - 26 * node.size, 10 * node.size, 28 * node.size);
  ctx.fillStyle = node.hp < node.maxHp ? '#5d8a3c' : '#3f7a34';
  ctx.beginPath();
  ctx.arc(sx + sway, sy - 44 * node.size, 26 * node.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#548c3f';
  ctx.beginPath();
  ctx.arc(sx + sway - 14 * node.size, sy - 30 * node.size, 17 * node.size, 0, Math.PI * 2);
  ctx.arc(sx + sway + 14 * node.size, sy - 30 * node.size, 17 * node.size, 0, Math.PI * 2);
  ctx.fill();
  if (node.hp < node.maxHp) drawHpPips(ctx, sx, sy - 76 * node.size, node.hp, node.maxHp);
}

function drawStone(ctx, node, cam) {
  const sx = node.x - cam.x;
  const sy = node.y - cam.y;
  const shades = ['#9aa0a8', '#8b9098', '#aab0b8'];
  ctx.fillStyle = shades[node.shade] || shades[0];
  ctx.beginPath();
  ctx.ellipse(sx, sy - 6 * node.size, 24 * node.size, 17 * node.size, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(sx - 7 * node.size, sy - 12 * node.size, 9 * node.size, 5 * node.size, -0.4, 0, Math.PI * 2);
  ctx.fill();
  if (node.hp < node.maxHp) drawHpPips(ctx, sx, sy - 32 * node.size, node.hp, node.maxHp);
}

function drawBush(ctx, node, cam) {
  const sx = node.x - cam.x;
  const sy = node.y - cam.y;
  ctx.fillStyle = '#2f6b2f';
  ctx.beginPath();
  ctx.arc(sx - 12 * node.size, sy - 8 * node.size, 15 * node.size, 0, Math.PI * 2);
  ctx.arc(sx + 12 * node.size, sy - 8 * node.size, 15 * node.size, 0, Math.PI * 2);
  ctx.arc(sx, sy - 16 * node.size, 16 * node.size, 0, Math.PI * 2);
  ctx.fill();
  if (node.hp > 0) {
    ctx.fillStyle = '#e5486a';
    for (let i = 0; i < node.berries; i++) {
      const bx = sx + Math.cos(i * 2.4) * 15 * node.size;
      const by = sy - 10 * node.size + Math.sin(i * 2.4) * 8 * node.size;
      ctx.beginPath();
      ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawHpPips(ctx, x, y, hp, maxHp) {
  for (let i = 0; i < maxHp; i++) {
    ctx.fillStyle = i < hp ? '#ffd94d' : 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.arc(x + (i - (maxHp - 1) / 2) * 12, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCampfire(ctx, fire, cam, animTime) {
  const sx = fire.x - cam.x;
  const sy = fire.y - cam.y;
  const fl = fire.flicker || 0;
  // Warm glow.
  const glow = ctx.createRadialGradient(sx, sy - 8, 8, sx, sy - 8, 190 + fl * 12);
  glow.addColorStop(0, 'rgba(255, 170, 60, 0.5)');
  glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy - 8, 190 + fl * 12, 0, Math.PI * 2);
  ctx.fill();
  // Stone ring.
  ctx.fillStyle = '#8b9098';
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(sx + Math.cos(a) * 20, sy + Math.sin(a) * 10, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Logs.
  ctx.strokeStyle = '#5a3a1e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(sx - 12, sy + 2);
  ctx.lineTo(sx + 12, sy - 4);
  ctx.moveTo(sx + 12, sy + 2);
  ctx.lineTo(sx - 12, sy - 4);
  ctx.stroke();
  // Flame.
  const h = 26 + Math.sin(animTime * 9 + fire.x) * 5 + fl * 4;
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.moveTo(sx, sy - 6 - h);
  ctx.quadraticCurveTo(sx + 13, sy - 12, sx + 5, sy - 2);
  ctx.quadraticCurveTo(sx, sy + 4, sx - 5, sy - 2);
  ctx.quadraticCurveTo(sx - 13, sy - 12, sx, sy - 6 - h);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.moveTo(sx, sy - 4 - h * 0.55);
  ctx.quadraticCurveTo(sx + 7, sy - 8, sx, sy - 2);
  ctx.quadraticCurveTo(sx - 7, sy - 8, sx, sy - 4 - h * 0.55);
  ctx.fill();
  // Fireflies near the fire at night.
  ctx.fillStyle = '#ffe27a';
  for (let i = 0; i < 5; i++) {
    const fx = sx + Math.sin(animTime * 0.8 + i * 1.7) * 60;
    const fy = sy - 20 + Math.cos(animTime * 1.1 + i * 2.3) * 34;
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(animTime * 3 + i * 2);
    ctx.beginPath();
    ctx.arc(fx, fy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTorch(ctx, torch, cam, animTime) {
  const sx = torch.x - cam.x;
  const sy = torch.y - cam.y;
  const glow = ctx.createRadialGradient(sx, sy - 22, 4, sx, sy - 22, 110);
  glow.addColorStop(0, 'rgba(255, 205, 110, 0.45)');
  glow.addColorStop(1, 'rgba(255, 205, 110, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy - 22, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5a3a1e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(sx, sy - 20);
  ctx.stroke();
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath();
  ctx.arc(sx, sy - 24 + Math.sin(animTime * 8 + torch.x) * 1.5, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(sx, sy - 24, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, player, cam) {
  const sx = player.x - cam.x;
  const sy = player.y - cam.y;
  const bob = player.moving ? Math.sin(player.walkPhase) * 2.5 : 0;
  ctx.save();
  if (player.hurtFlash > 0) ctx.globalAlpha = 0.6 + 0.4 * Math.sin(player.hurtFlash * 40);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 16, 18, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak body (forest green, hooded warden).
  ctx.fillStyle = '#2e6b34';
  ctx.beginPath();
  ctx.moveTo(sx, sy - 26 + bob);
  ctx.quadraticCurveTo(sx + 17, sy - 14 + bob, sx + 14, sy + 14);
  ctx.lineTo(sx - 14, sy + 14);
  ctx.quadraticCurveTo(sx - 17, sy - 14 + bob, sx, sy - 26 + bob);
  ctx.fill();
  // Hood + face.
  ctx.fillStyle = '#24562a';
  ctx.beginPath();
  ctx.arc(sx, sy - 26 + bob, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(sx + player.facing * 3, sy - 25 + bob, 7, 0, Math.PI * 2);
  ctx.fill();
  // Belt + satchel.
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(sx - 13, sy + 2 + bob, 26, 4);
  ctx.fillStyle = '#a8763e';
  ctx.fillRect(sx - player.facing * 16, sy - 4 + bob, 9, 11);
  // Hatchet, raised while swinging.
  const swing = player.swingTimer > 0 ? (1 - player.swingTimer / 0.32) : 0;
  const armAngle = player.aimAngle + (player.swingTimer > 0 ? Math.sin(swing * Math.PI) * -1.4 : 0);
  const hx = sx + Math.cos(armAngle) * 24;
  const hy = sy - 6 + bob + Math.sin(armAngle) * 24;
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(sx + player.facing * 8, sy - 6 + bob);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath();
  ctx.arc(hx + Math.cos(armAngle) * 6, hy + Math.sin(armAngle) * 6, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWolf(ctx, wolf, cam, playerX) {
  const sx = wolf.x - cam.x;
  const sy = wolf.y - cam.y;
  const run = Math.sin(wolf.phase) * 3;
  ctx.save();
  if (wolf.flash > 0) ctx.globalAlpha = 0.55;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 12, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body, dark violet-grey gloom wolf.
  ctx.fillStyle = '#3a3348';
  ctx.beginPath();
  ctx.ellipse(sx, sy + run * 0.4, 24, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head + ears, facing the warden it hunts.
  const face = playerX >= wolf.x ? 1 : -1;
  ctx.beginPath();
  ctx.arc(sx + face * 22, sy - 8 + run * 0.4, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(sx + face * 16, sy - 15);
  ctx.lineTo(sx + face * 20, sy - 24);
  ctx.lineTo(sx + face * 24, sy - 15);
  ctx.fill();
  // Tail.
  ctx.strokeStyle = '#3a3348';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(sx - 22, sy - 2);
  ctx.quadraticCurveTo(sx - 34, sy - 8 + run, sx - 30, sy + 4);
  ctx.stroke();
  // Glowing violet eyes — the threat you see first at night.
  ctx.fillStyle = '#c07bff';
  ctx.shadowColor = '#c07bff';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(sx + face * 25, sy - 10 + run * 0.4, 2.5, 0, Math.PI * 2);
  ctx.arc(sx + face * 19, sy - 10 + run * 0.4, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // HP bar when hurt.
  if (wolf.hp < wolf.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(sx - 20, sy - 32, 40, 5);
    ctx.fillStyle = '#c07bff';
    ctx.fillRect(sx - 20, sy - 32, 40 * (wolf.hp / wolf.maxHp), 5);
  }
}

function drawClouds(ctx, state) {
  const cam = state.camera;
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (const c of state.world.clouds) {
    const sx = c.x - cam.x * 0.4;
    const sy = c.y - cam.y * 0.4;
    ctx.beginPath();
    ctx.ellipse(sx, sy, c.size * 0.8, c.size * 0.26, 0, 0, Math.PI * 2);
    ctx.ellipse(sx - c.size * 0.4, sy + 5, c.size * 0.45, c.size * 0.21, 0, 0, Math.PI * 2);
    ctx.ellipse(sx + c.size * 0.4, sy + 5, c.size * 0.45, c.size * 0.21, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRain(ctx, state) {
  if (!state.world.raining) return;
  const cam = state.camera;
  ctx.strokeStyle = 'rgba(180, 200, 230, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const drop of state.world.rain) {
    const sx = drop.x - cam.x;
    const sy = drop.y - cam.y;
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - 4, sy + 14);
  }
  ctx.stroke();
}

function drawNightDarkness(ctx, state) {
  const sky = skyColors(state.timeOfDay);
  if (sky.dark <= 0) return;
  // Reuse one offscreen canvas instead of allocating one every frame.
  if (!state.nightCanvas) {
    state.nightCanvas = document.createElement('canvas');
    state.nightCanvas.width = CANVAS_WIDTH;
    state.nightCanvas.height = CANVAS_HEIGHT;
  }
  const overlay = state.nightCanvas;
  const octx = overlay.getContext('2d');
  octx.globalCompositeOperation = 'source-over';
  octx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  octx.fillStyle = `rgba(6, 10, 30, ${sky.dark})`;
  octx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  octx.globalCompositeOperation = 'destination-out';
  const punch = (x, y, r) => {
    const g = octx.createRadialGradient(x, y, 10, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.7, 'rgba(0,0,0,0.85)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    octx.fillStyle = g;
    octx.beginPath();
    octx.arc(x, y, r, 0, Math.PI * 2);
    octx.fill();
  };
  const cam = state.camera;
  punch(state.player.x - cam.x, state.player.y - cam.y, 150);
  for (const c of state.world.campfires) punch(c.x - cam.x, c.y - cam.y, 230);
  for (const t of state.world.torches) punch(t.x - cam.x, t.y - cam.y, 140);
  ctx.drawImage(overlay, 0, 0);
}

function drawParticles(ctx, state) {
  const cam = state.camera;
  for (const p of state.world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - cam.x - p.size / 2, p.y - cam.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  for (const f of state.world.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - cam.x, f.y - cam.y);
  }
  ctx.globalAlpha = 1;
}

function drawAimHint(ctx, state) {
  if (state.phase !== 'playing') return;
  const cam = state.camera;
  const px = state.player.x - cam.x;
  const py = state.player.y - cam.y;
  const tx = px + Math.cos(state.player.aimAngle) * 46;
  const ty = py - 6 + Math.sin(state.player.aimAngle) * 46;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(tx, ty, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(tx, ty, 2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fill();
}

function bar(ctx, x, y, w, h, frac, fill, label, text) {
  ctx.fillStyle = 'rgba(20, 16, 10, 0.72)';
  ctx.beginPath();
  ctx.roundRect(x - 6, y - 6, w + 12, h + 26, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(0, w * Math.max(0, Math.min(1, frac))), h, 5);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y + h + 15);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w, y + h + 15);
}

export function drawHud(ctx, state) {
  const p = state.player;
  const night = isNight(state.timeOfDay);
  // Top-left: health + hunger.
  bar(ctx, 22, 20, 240, 16, p.health / 100, p.health < 30 ? '#e5484d' : '#57b25e', '❤ HEALTH', `${Math.ceil(p.health)}`);
  bar(ctx, 22, 62, 240, 16, p.hunger / 100, p.hunger < 30 ? '#e8a13c' : '#d98a2b', '🍖 HUNGER', `${Math.ceil(p.hunger)}`);
  // Top-centre: day + clock.
  ctx.fillStyle = 'rgba(20, 16, 10, 0.72)';
  ctx.beginPath();
  ctx.roundRect(CANVAS_WIDTH / 2 - 150, 12, 300, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`DAY ${state.day}  •  ${night ? '☾ NIGHT' : '☀ DAY'}`, CANVAS_WIDTH / 2, 32);
  ctx.fillStyle = '#fff';
  ctx.font = '13px Georgia, serif';
  const dayProgress = Math.round(state.timeOfDay * 100);
  ctx.fillText(night ? 'Wolves hunt after dark — stay by the fire' : `Daylight ${dayProgress}% — gather & build`, CANVAS_WIDTH / 2, 50);
  // Day progress arc.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(CANVAS_WIDTH / 2 + 132, 34, 9, -Math.PI / 2, -Math.PI / 2 + state.timeOfDay * Math.PI * 2);
  ctx.stroke();
  // Top-right: goal.
  ctx.fillStyle = 'rgba(20, 16, 10, 0.72)';
  ctx.beginPath();
  ctx.roundRect(CANVAS_WIDTH - 322, 12, 300, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`GOAL: Survive to Day ${5} dawn`, CANVAS_WIDTH - 172, 31);
  ctx.font = '12px Georgia, serif';
  ctx.fillText(`Gathered ${state.stats.gathered}  •  Built ${state.stats.built}  •  Wolves felled ${state.stats.wolvesFelled}`, CANVAS_WIDTH - 172, 48);
  // Bottom: inventory slots.
  const slotW = 92;
  const totalW = SLOT_DEFS.length * slotW + (SLOT_DEFS.length - 1) * 8;
  const startX = (CANVAS_WIDTH - totalW) / 2;
  const y = CANVAS_HEIGHT - 66;
  SLOT_DEFS.forEach((def, i) => {
    const x = startX + i * (slotW + 8);
    const selected = p.selected === i;
    ctx.fillStyle = selected ? 'rgba(255, 190, 80, 0.92)' : 'rgba(20, 16, 10, 0.72)';
    ctx.beginPath();
    ctx.roundRect(x, y, slotW, 54, 9);
    ctx.fill();
    ctx.fillStyle = selected ? '#241a08' : '#ffe9a8';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1} ${def.label}`, x + 8, y + 19);
    ctx.fillStyle = selected ? '#241a08' : '#fff';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText(String(p.inventory[def.key] ?? 0), x + 8, y + 44);
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(x + slotW - 16, y + 36, 8, 0, Math.PI * 2);
    ctx.fill();
  });
  // Build costs under the inventory.
  ctx.fillStyle = 'rgba(20, 16, 10, 0.6)';
  ctx.beginPath();
  ctx.roundRect(startX, y - 26, totalW, 20, 7);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`B campfire (${CAMPFIRE_COST.wood} wood + ${CAMPFIRE_COST.stone} stone)   •   T torch (${TORCH_COST.wood} wood)   •   E eat berries`, CANVAS_WIDTH / 2, y - 12);
  // Message toast.
  if (state.message && state.messageTimer > 0) {
    ctx.fillStyle = 'rgba(20, 16, 10, 0.8)';
    const tw = ctx.measureText(state.message).width + 36;
    ctx.beginPath();
    ctx.roundRect((CANVAS_WIDTH - tw) / 2, 70, tw, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.message, CANVAS_WIDTH / 2, 90);
  }
  // Controls hint, bottom-left.
  ctx.fillStyle = 'rgba(20, 16, 10, 0.55)';
  ctx.beginPath();
  ctx.roundRect(14, CANVAS_HEIGHT - 34, 330, 24, 7);
  ctx.fill();
  ctx.fillStyle = '#ddd';
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('WASD move  •  Click swing hatchet  •  P pause  •  M mute', 24, CANVAS_HEIGHT - 18);
}

function overlayPanel(ctx, title, lines, accent, footer) {
  ctx.fillStyle = 'rgba(8, 10, 20, 0.62)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = 'rgba(24, 20, 12, 0.94)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(CANVAS_WIDTH / 2 - 330, 110, 660, 500, 16);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.font = 'bold 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, CANVAS_WIDTH / 2, 180);
  ctx.fillStyle = '#f5ead2';
  ctx.font = '17px Georgia, serif';
  let y = 226;
  for (const line of lines) {
    ctx.fillText(line, CANVAS_WIDTH / 2, y);
    y += 30;
  }
  if (footer) {
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText(footer, CANVAS_WIDTH / 2, 556);
  }
}

export function drawOverlay(ctx, state) {
  if (state.phase === 'title') {
    overlayPanel(ctx, 'EMBERFALL VALE', [
      'A lone warden. A wild isle. Five days to dawn.',
      '',
      'Chop trees, mine stone, pick berries — then build a',
      'campfire before nightfall, when the gloom wolves hunt.',
      'Eat berries to stay fed. Rest by the fire to heal.',
      'Survive to the dawn of Day 5 and the vale is yours.',
      '',
      'WASD / Arrows — move      Mouse — aim & swing hatchet',
      'E — eat berries      1-4 — pick a pack slot',
      'B — build campfire      T — plant a torch      P — pause',
    ], '#ffb84d', 'Click or press Enter to begin');
  } else if (state.phase === 'paused') {
    overlayPanel(ctx, 'PAUSED', [
      'The vale waits for you.',
      '',
      `Day ${state.day} — ${isNight(state.timeOfDay) ? 'night' : 'daylight'} — health ${Math.ceil(state.player.health)}, hunger ${Math.ceil(state.player.hunger)}`,
      `Wood ${state.player.inventory.wood}  •  Stone ${state.player.inventory.stone}  •  Berries ${state.player.inventory.berries}`,
    ], '#bfe6f2', 'Press P or Esc to carry on');
  } else if (state.phase === 'gameover') {
    overlayPanel(ctx, 'THE VALE CLAIMS YOU', [
      `Warden Bryn fell on Day ${state.day}.`,
      '',
      `Gathered ${state.stats.gathered} resources  •  Built ${state.stats.built} fires`,
      `Wolves felled ${state.stats.wolvesFelled}`,
      '',
      'The embers fade… but the isle will be here tomorrow.',
    ], '#e5484d', 'Press R to try again');
  } else if (state.phase === 'win') {
    overlayPanel(ctx, 'DAWN OF DAY 5 — YOU SURVIVED!', [
      'Five nights of wolves, hunger and cold — and you',
      'are still standing beside your fire.',
      '',
      `Gathered ${state.stats.gathered} resources  •  Built ${state.stats.built} fires`,
      `Wolves felled ${state.stats.wolvesFelled}`,
      '',
      'Emberfall Vale is yours, Warden.',
    ], '#ffd94d', 'Press R to play again');
  }
}

export function drawScene(ctx, state) {
  const shakeX = state.player.shake > 0 ? (Math.random() - 0.5) * state.player.shake * 10 : 0;
  const shakeY = state.player.shake > 0 ? (Math.random() - 0.5) * state.player.shake * 10 : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawSky(ctx, state);
  drawGround(ctx, state);
  drawGrass(ctx, state);
  const cam = state.camera;
  const inView = (x, y) => x - cam.x > -80 && x - cam.x < CANVAS_WIDTH + 80 && y - cam.y > -120 && y - cam.y < CANVAS_HEIGHT + 80;
  // Sort drawables by y so nearer things overlap farther ones.
  const drawables = [];
  for (const n of state.world.trees) if (n.hp > 0 && inView(n.x, n.y)) drawables.push({ y: n.y, draw: () => drawTree(ctx, n, cam, state.animTime) });
  for (const n of state.world.stones) if (n.hp > 0 && inView(n.x, n.y)) drawables.push({ y: n.y, draw: () => drawStone(ctx, n, cam) });
  for (const n of state.world.bushes) if (n.hp > 0 && inView(n.x, n.y)) drawables.push({ y: n.y, draw: () => drawBush(ctx, n, cam) });
  for (const t of state.world.torches) drawables.push({ y: t.y, draw: () => drawTorch(ctx, t, cam, state.animTime) });
  for (const c of state.world.campfires) drawables.push({ y: c.y, draw: () => drawCampfire(ctx, c, cam, state.animTime) });
  for (const w of state.wolves) if (w.hp > 0) drawables.push({ y: w.y, draw: () => drawWolf(ctx, w, cam, state.player.x) });
  drawables.push({ y: state.player.y, draw: () => drawPlayer(ctx, state.player, cam) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();
  drawParticles(ctx, state);
  drawClouds(ctx, state);
  drawRain(ctx, state);
  drawAimHint(ctx, state);
  drawNightDarkness(ctx, state);
  ctx.restore();
  // Hurt vignette.
  if (state.player.hurtFlash > 0) {
    ctx.fillStyle = `rgba(200, 30, 30, ${state.player.hurtFlash * 0.45})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }
}

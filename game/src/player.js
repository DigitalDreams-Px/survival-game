// player.js — Warden Bryn, the lone survivor: movement, the hatchet swing,
// eating, and the build actions. The player is a plain data object; these
// functions are the only ones that mutate it.

import {
  PLAYER_SPEED, PLAYER_RADIUS, PLAYER_MAX_HEALTH, PLAYER_MAX_HUNGER,
  HATCHET_RANGE, HATCHET_ARC, HATCHET_SWING_SECONDS, HATCHET_DAMAGE,
  BERRY_FOOD, BERRY_HEAL, WORLD_WIDTH, WORLD_HEIGHT,
} from './config.js';
import { nearestNodeInRange, nodeDrop, nodeBreakDrop, addParticles, addFloater } from './world.js';

export function createPlayer() {
  return {
    x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2,
    vx: 0, vy: 0, facing: 1, aimAngle: -Math.PI / 2,
    health: PLAYER_MAX_HEALTH, hunger: PLAYER_MAX_HUNGER,
    swingTimer: 0, swingHitDone: false, hurtFlash: 0, shake: 0,
    selected: 2, // berries slot selected at the start
    walkPhase: 0, moving: false,
    inventory: { wood: 0, stone: 0, berries: 2, torch: 1 },
  };
}

export function clampPlayerToWorld(player) {
  player.x = Math.max(40, Math.min(WORLD_WIDTH - 40, player.x));
  player.y = Math.max(40, Math.min(WORLD_HEIGHT - 40, player.y));
}

export function updatePlayerMovement(player, input, dt) {
  let mx = 0;
  let my = 0;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  const len = Math.hypot(mx, my);
  player.moving = len > 0;
  if (len > 0) {
    mx /= len;
    my /= len;
    player.x += mx * PLAYER_SPEED * dt;
    player.y += my * PLAYER_SPEED * dt;
    player.walkPhase += dt * 11;
    if (Math.abs(mx) > 0.1) player.facing = mx > 0 ? 1 : -1;
  }
  clampPlayerToWorld(player);
  if (player.swingTimer > 0) player.swingTimer -= dt;
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
  if (player.shake > 0) player.shake -= dt * 2.2;
}

export function aimPlayerAt(player, worldX, worldY) {
  player.aimAngle = Math.atan2(worldY - player.y, worldX - player.x);
}

export function startSwing(player) {
  if (player.swingTimer > 0) return false;
  player.swingTimer = HATCHET_SWING_SECONDS;
  player.swingHitDone = false;
  return true;
}

// Resolve one hatchet swing against the nearest node or creature in the
// arc. Returns a small report the caller turns into sound and particles.
export function resolveSwing(player, world, creatures, audio) {
  if (player.swingTimer <= 0 || player.swingHitDone) return null;
  // Strike at the middle of the swing so the hit lands with the animation.
  if (player.swingTimer > HATCHET_SWING_SECONDS * 0.55) return null;
  player.swingHitDone = true;
  const node = nearestNodeInRange(world, player.x, player.y, player.aimAngle, HATCHET_RANGE + 26, HATCHET_ARC);
  if (node) {
    node.hp -= 1;
    const drops = nodeDrop(node);
    let gained = 0;
    for (const [key, n] of Object.entries(drops)) { player.inventory[key] += n; gained += n; }
    addParticles(world, node.x, node.y - 10, node.kind === 'tree' ? '#7fae4c' : node.kind === 'stone' ? '#b9bec6' : '#c94f6d', 10);
    let broke = false;
    if (node.hp <= 0) {
      broke = true;
      const bonus = nodeBreakDrop(node);
      for (const [key, n] of Object.entries(bonus)) { player.inventory[key] += n; gained += n; }
      addParticles(world, node.x, node.y - 10, '#ffe9a8', 16, 130);
      addFloater(world, node.x, node.y - 46, node.kind === 'tree' ? '+Wood' : node.kind === 'stone' ? '+Stone' : '+Berries');
      if (audio) audio.play('break');
    } else if (audio) {
      audio.play(node.kind === 'stone' ? 'mine' : 'chop');
    }
    return { type: 'node', kind: node.kind, broke, gained };
  }
  for (const wolf of creatures) {
    if (wolf.hp <= 0) continue;
    const dx = wolf.x - player.x;
    const dy = wolf.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d > HATCHET_RANGE + 30) continue;
    let diff = Math.atan2(dy, dx) - player.aimAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > HATCHET_ARC) continue;
    wolf.hp -= HATCHET_DAMAGE;
    wolf.flash = 0.25;
    wolf.x += (dx / (d || 1)) * 26;
    wolf.y += (dy / (d || 1)) * 26;
    addParticles(world, wolf.x, wolf.y, '#8a7fd6', 12, 140);
    if (audio) audio.play('hit');
    return { type: 'wolf', hp: wolf.hp };
  }
  if (audio) audio.play('swing');
  return { type: 'whiff' };
}

export function eatBerries(player, audio) {
  if (player.inventory.berries <= 0) return false;
  if (player.hunger >= PLAYER_MAX_HUNGER && player.health >= PLAYER_MAX_HEALTH) return false;
  player.inventory.berries -= 1;
  player.hunger = Math.min(PLAYER_MAX_HUNGER, player.hunger + BERRY_FOOD);
  player.health = Math.min(PLAYER_MAX_HEALTH, player.health + BERRY_HEAL);
  if (audio) audio.play('eat');
  return true;
}

export function hurtPlayer(player, amount) {
  player.health = Math.max(0, player.health - amount);
  player.hurtFlash = 0.35;
  player.shake = 0.5;
  return player.health <= 0;
}

export function healPlayer(player, amount) {
  player.health = Math.min(PLAYER_MAX_HEALTH, player.health + amount);
}

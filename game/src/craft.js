// craft.js — building and the inventory: campfires and torches, what they
// cost, and whether the warden can afford them right now.

import { CAMPFIRE_COST, TORCH_COST, CAMPFIRE_RADIUS, TORCH_RADIUS } from './config.js';
import { addParticles, addFloater } from './world.js';

export function canAfford(inventory, cost) {
  return inventory.wood >= (cost.wood || 0) && inventory.stone >= (cost.stone || 0);
}

export function payCost(inventory, cost) {
  inventory.wood -= cost.wood || 0;
  inventory.stone -= cost.stone || 0;
}

export function buildCampfire(world, player, audio) {
  if (!canAfford(player.inventory, CAMPFIRE_COST)) return { ok: false, reason: 'Need 5 wood + 3 stone' };
  if (world.campfires.some((c) => Math.hypot(c.x - player.x, c.y - player.y) < 90)) {
    return { ok: false, reason: 'Too close to another campfire' };
  }
  payCost(player.inventory, CAMPFIRE_COST);
  const fire = { x: player.x + player.facing * 44, y: player.y + 30, flicker: 0, lit: true };
  world.campfires.push(fire);
  addParticles(world, fire.x, fire.y, '#ff9a3c', 18, 120);
  addFloater(world, fire.x, fire.y - 40, 'Campfire built!', '#ffb84d');
  if (audio) audio.play('build');
  return { ok: true, fire };
}

export function placeTorch(world, player, audio) {
  if (!canAfford(player.inventory, TORCH_COST)) return { ok: false, reason: 'Need 2 wood' };
  if (player.inventory.torch <= 0) return { ok: false, reason: 'No torch in pack' };
  if (world.torches.some((t) => Math.hypot(t.x - player.x, t.y - player.y) < 70)) {
    return { ok: false, reason: 'Too close to another torch' };
  }
  payCost(player.inventory, TORCH_COST);
  player.inventory.torch -= 1;
  const torch = { x: player.x + player.facing * 40, y: player.y + 26, flicker: 0 };
  world.torches.push(torch);
  addParticles(world, torch.x, torch.y, '#ffcf6e', 10, 90);
  addFloater(world, torch.x, torch.y - 30, 'Torch planted', '#ffcf6e');
  if (audio) audio.play('build');
  return { ok: true, torch };
}

export function nearCampfire(world, player) {
  return world.campfires.some((c) => Math.hypot(c.x - player.x, c.y - player.y) < CAMPFIRE_RADIUS);
}

export function updateFires(world, dt) {
  for (const c of world.campfires) c.flicker = Math.sin(performance.now() / 90 + c.x) * 0.5 + Math.sin(performance.now() / 47) * 0.5;
  for (const t of world.torches) t.flicker = Math.sin(performance.now() / 70 + t.x * 2) * 0.5;
}

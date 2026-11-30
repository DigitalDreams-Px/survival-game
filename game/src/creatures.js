// creatures.js — the gloom wolves of Emberfall Vale. They only come out
// after dark, stalk the warden, and will not cross a campfire's light.
// Torches slow them; a hatchet drives them off.

import { WOLF_HP, WOLF_SPEED, WOLF_DAMAGE, WOLF_ATTACK_SECONDS, WORLD_WIDTH, WORLD_HEIGHT } from './config.js';
import { makeRng, range, pick } from './random.js';
import { nearestFire } from './world.js';

const WOLF_NAMES = ['Ash', 'Gloom', 'Murk', 'Shade'];

export function createWolf(x, y, rng) {
  return {
    kind: 'wolf', name: pick(rng, WOLF_NAMES),
    x, y, hp: WOLF_HP, maxHp: WOLF_HP,
    attackTimer: 0, flash: 0, howlTimer: range(rng, 1, 4),
    phase: range(rng, 0, Math.PI * 2), speedJitter: range(rng, 0.85, 1.15),
  };
}

export function spawnNightWolves(world, player, count, rng) {
  const spawned = [];
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = 520 + rng() * 220;
    const x = Math.max(50, Math.min(WORLD_WIDTH - 50, player.x + Math.cos(angle) * dist));
    const y = Math.max(50, Math.min(WORLD_HEIGHT - 50, player.y + Math.sin(angle) * dist));
    spawned.push(createWolf(x, y, rng));
  }
  return spawned;
}

export function updateWolves(wolves, player, world, dt, audio, onBite) {
  for (const wolf of wolves) {
    if (wolf.hp <= 0) continue;
    if (wolf.flash > 0) wolf.flash -= dt;
    if (wolf.attackTimer > 0) wolf.attackTimer -= dt;
    wolf.howlTimer -= dt;
    if (wolf.howlTimer <= 0) {
      wolf.howlTimer = 6 + Math.random() * 6;
      if (audio) audio.play('howl');
    }
    const dx = player.x - wolf.x;
    const dy = player.y - wolf.y;
    const dist = Math.hypot(dx, dy) || 1;
    const fireGap = nearestFire(world, wolf.x, wolf.y);
    // Firelight holds them: inside a fire's glow they pace at the edge.
    const heldByFire = fireGap < 26;
    if (!heldByFire && dist > 34) {
      const speed = WOLF_SPEED * wolf.speedJitter;
      wolf.x += (dx / dist) * speed * dt;
      wolf.y += (dy / dist) * speed * dt;
      wolf.phase += dt * 10;
    }
    if (dist < 46 && wolf.attackTimer <= 0) {
      wolf.attackTimer = WOLF_ATTACK_SECONDS;
      onBite(WOLF_DAMAGE);
      if (audio) audio.play('growl');
    }
  }
  return wolves.filter((w) => w.hp > 0);
}

export function wolvesAlive(wolves) {
  return wolves.filter((w) => w.hp > 0).length;
}

export function makeNightRng(day) {
  return makeRng(9000 + day * 131);
}

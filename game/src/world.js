// world.js — the island of Emberfall Vale: trees, stones, berry bushes,
// a pond, grass tufts, clouds and rain, all placed from a seeded RNG.
// Nodes carry hit points so chopping and mining wear them down, and every
// node knows what it drops when it breaks.

import { WORLD_WIDTH, WORLD_HEIGHT, TREE_HITS, STONE_HITS, BUSH_HITS } from './config.js';
import { makeRng, range, rangeInt, chance } from './random.js';

export function makePond(rng) {
  return {
    x: range(rng, WORLD_WIDTH * 0.55, WORLD_WIDTH * 0.8),
    y: range(rng, WORLD_HEIGHT * 0.55, WORLD_HEIGHT * 0.8),
    rx: range(rng, 150, 210),
    ry: range(rng, 95, 130),
  };
}

export function generateWorld(seed) {
  const rng = makeRng(seed);
  const pond = makePond(rng);
  const trees = [];
  const stones = [];
  const bushes = [];
  const grass = [];
  const clouds = [];

  const clearOfPond = (x, y, pad) => {
    const dx = (x - pond.x) / (pond.rx + pad);
    const dy = (y - pond.y) / (pond.ry + pad);
    return dx * dx + dy * dy > 1;
  };
  const farFromSpawn = (x, y) => {
    const dx = x - WORLD_WIDTH / 2;
    const dy = y - WORLD_HEIGHT / 2;
    return dx * dx + dy * dy > 130 * 130;
  };
  const place = (list, count, minX, maxX, minY, maxY, make) => {
    let guard = 0;
    while (list.length < count && guard++ < 4000) {
      const x = range(rng, minX, maxX);
      const y = range(rng, minY, maxY);
      if (!clearOfPond(x, y, 40) || !farFromSpawn(x, y)) continue;
      if (list.some((n) => (n.x - x) ** 2 + (n.y - y) ** 2 < 70 * 70)) continue;
      list.push(make(x, y));
    }
  };

  place(trees, 34, 60, WORLD_WIDTH - 60, 60, WORLD_HEIGHT - 60, (x, y) => ({
    kind: 'tree', x, y, hp: TREE_HITS, maxHp: TREE_HITS,
    size: range(rng, 0.85, 1.25), sway: range(rng, 0, Math.PI * 2),
  }));
  place(stones, 18, 60, WORLD_WIDTH - 60, 60, WORLD_HEIGHT - 60, (x, y) => ({
    kind: 'stone', x, y, hp: STONE_HITS, maxHp: STONE_HITS,
    size: range(rng, 0.8, 1.3), shade: rangeInt(rng, 0, 2),
  }));
  place(bushes, 16, 60, WORLD_WIDTH - 60, 60, WORLD_HEIGHT - 60, (x, y) => ({
    kind: 'bush', x, y, hp: BUSH_HITS, maxHp: BUSH_HITS,
    size: range(rng, 0.9, 1.2), berries: rangeInt(rng, 4, 7),
  }));
  for (let i = 0; i < 260; i++) {
    const x = range(rng, 40, WORLD_WIDTH - 40);
    const y = range(rng, 40, WORLD_HEIGHT - 40);
    if (!clearOfPond(x, y, 10)) continue;
    grass.push({ x, y, phase: range(rng, 0, Math.PI * 2), len: range(rng, 6, 13) });
  }
  for (let i = 0; i < 7; i++) {
    clouds.push({
      x: range(rng, 0, WORLD_WIDTH), y: range(rng, 40, 320),
      speed: range(rng, 6, 16), size: range(rng, 55, 105), puff: range(rng, 0, 10),
    });
  }
  return {
    seed, pond, trees, stones, bushes, grass, clouds,
    campfires: [], torches: [], particles: [], floaters: [], rain: [],
    raining: false, rainTimer: range(rng, 18, 40),
  };
}

export function allNodes(world) {
  return [...world.trees, ...world.stones, ...world.bushes];
}

export function nearestNodeInRange(world, x, y, aimAngle, maxDist, arc) {
  let best = null;
  let bestDist = Infinity;
  for (const node of allNodes(world)) {
    if (node.hp <= 0) continue;
    const dx = node.x - x;
    const dy = node.y - y;
    const d = Math.hypot(dx, dy);
    if (d > maxDist) continue;
    let diff = Math.atan2(dy, dx) - aimAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > arc) continue;
    if (d < bestDist) { best = node; bestDist = d; }
  }
  return best;
}

export function nodeDrop(node) {
  if (node.kind === 'tree') return { wood: 1 };
  if (node.kind === 'stone') return { stone: 1 };
  return { berries: 1 };
}

export function nodeBreakDrop(node) {
  if (node.kind === 'tree') return { wood: 2 };
  if (node.kind === 'stone') return { stone: 2 };
  return { berries: 1 };
}

export function addParticles(world, x, y, color, count, speed = 90) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    world.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30,
      life: 0.5 + Math.random() * 0.4, maxLife: 0.9, color, size: 2 + Math.random() * 3,
    });
  }
}

export function addFloater(world, x, y, text, color = '#ffe9a8') {
  world.floaters.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
}

export function updateWeather(world, dt, rng) {
  for (const c of world.clouds) {
    c.x += c.speed * dt;
    if (c.x - c.size > WORLD_WIDTH) c.x = -c.size;
  }
  world.rainTimer -= dt;
  if (world.rainTimer <= 0) {
    world.raining = !world.raining;
    world.rainTimer = world.raining ? range(rng, 8, 16) : range(rng, 20, 45);
    if (world.raining) {
      for (let i = 0; i < 90; i++) {
        world.rain.push({ x: Math.random() * WORLD_WIDTH, y: Math.random() * WORLD_HEIGHT, speed: 520 + Math.random() * 160 });
      }
    } else {
      world.rain.length = 0;
    }
  }
  if (world.raining) {
    for (const drop of world.rain) {
      drop.y += drop.speed * dt;
      drop.x -= drop.speed * 0.18 * dt;
      if (drop.y > WORLD_HEIGHT) { drop.y = -10; drop.x = Math.random() * WORLD_WIDTH; }
    }
  }
}

export function updateParticles(world, dt) {
  for (const p of world.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const f of world.floaters) {
    f.life -= dt;
    f.y -= 34 * dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);
}

export function fireLightSources(world) {
  const lights = [];
  for (const c of world.campfires) lights.push({ x: c.x, y: c.y, r: 190, flicker: c.flicker });
  for (const t of world.torches) lights.push({ x: t.x, y: t.y, r: 110, flicker: t.flicker });
  return lights;
}

export function nearestFire(world, x, y) {
  let best = Infinity;
  for (const c of world.campfires) best = Math.min(best, Math.hypot(c.x - x, c.y - y) - 190);
  for (const t of world.torches) best = Math.min(best, Math.hypot(t.x - x, t.y - y) - 110);
  return best;
}

// shots.js — deterministic staged scenes for the entry's screenshots.
// Each scene is a real render of the game's own code: ?shot=<name> presets
// the world, the warden, the fires and the wolves, then freezes the clock
// so the frame is stable. shots.json maps screenshot files to these URLs.

import { generateWorld } from './world.js';
import { createPlayer } from './player.js';
import { createWolf, makeNightRng } from './creatures.js';
import { DAY_FRACTION } from './config.js';

function findNode(world, kind, nearX, nearY) {
  const list = kind === 'tree' ? world.trees : kind === 'stone' ? world.stones : world.bushes;
  let best = null;
  let bestD = Infinity;
  for (const n of list) {
    const d = (n.x - nearX) ** 2 + (n.y - nearY) ** 2;
    if (d < bestD) { best = n; bestD = d; }
  }
  return best;
}

function placePlayerNear(state, x, y) {
  state.player.x = x;
  state.player.y = y;
  state.player.aimAngle = -Math.PI / 4;
  state.camera.x = Math.max(0, Math.min(2200 - 1280, x - 640));
  state.camera.y = Math.max(0, Math.min(1500 - 720, y - 380));
}

export function applyShot(state, name, seed) {
  state.seed = seed;
  state.world = generateWorld(seed);
  state.player = createPlayer();
  state.wolves = [];
  state.stats = { gathered: 0, built: 0, wolvesFelled: 0 };
  state.message = '';
  state.messageTimer = 0;
  state.shotName = name;
  const cx = 1100;
  const cy = 750;

  if (name === 'start') {
    // Title screen over a bright morning clearing.
    state.phase = 'title';
    state.day = 1;
    state.timeOfDay = 0.12;
    placePlayerNear(state, cx, cy);
    state.player.inventory = { wood: 3, stone: 2, berries: 4, torch: 1 };
    return true;
  }
  if (name === 'gather') {
    // Daylight: the warden mid-swing at a tree, pack already filling up.
    state.phase = 'playing';
    state.day = 1;
    state.timeOfDay = 0.25;
    const tree = findNode(state.world, 'tree', cx, cy);
    placePlayerNear(state, tree.x - 70, tree.y + 20);
    // Keep the clouds up at the top of the frame so the chopped tree reads.
    for (const c of state.world.clouds) c.y = Math.min(c.y, 130);
    state.player.aimAngle = Math.atan2(tree.y - state.player.y, tree.x - state.player.x);
    state.player.swingTimer = 0.16;
    tree.hp = 1;
    state.player.inventory = { wood: 6, stone: 4, berries: 5, torch: 2 };
    state.stats.gathered = 11;
    state.message = 'Chop! +1 Wood';
    state.messageTimer = 99;
    return true;
  }
  if (name === 'night') {
    // Night: lit campfire ringed with torches, gloom wolves closing in.
    state.phase = 'playing';
    state.day = 2;
    state.timeOfDay = DAY_FRACTION + 0.18;
    placePlayerNear(state, cx, cy);
    state.world.campfires.push({ x: cx + 40, y: cy + 60, flicker: 0.3, lit: true });
    state.world.torches.push({ x: cx - 120, y: cy + 90, flicker: 0.2 });
    state.world.torches.push({ x: cx + 200, y: cy + 40, flicker: -0.2 });
    const rng = makeNightRng(2);
    state.wolves = [
      createWolf(cx + 235, cy - 85, rng),
      createWolf(cx - 225, cy - 105, rng),
      createWolf(cx + 205, cy + 155, rng),
    ];
    state.player.inventory = { wood: 9, stone: 5, berries: 3, torch: 1 };
    state.player.health = 82;
    state.player.hunger = 61;
    state.stats.gathered = 24;
    state.stats.built = 3;
    state.message = 'Night falls — the gloom wolves are coming!';
    state.messageTimer = 99;
    return true;
  }
  if (name === 'dawn') {
    // Morning of Day 5: the warden survived, campfire still burning.
    state.phase = 'playing';
    state.day = 5;
    state.timeOfDay = 0.06;
    placePlayerNear(state, cx, cy);
    state.world.campfires.push({ x: cx + 60, y: cy + 70, flicker: 0.2, lit: true });
    state.world.campfires.push({ x: cx - 260, y: cy - 40, flicker: -0.1, lit: true });
    state.world.torches.push({ x: cx - 140, y: cy + 110, flicker: 0.1 });
    state.player.inventory = { wood: 14, stone: 8, berries: 6, torch: 2 };
    state.player.health = 94;
    state.player.hunger = 78;
    state.stats.gathered = 47;
    state.stats.built = 5;
    state.stats.wolvesFelled = 4;
    state.message = 'Dawn of Day 5 — you survived the night!';
    state.messageTimer = 99;
    return true;
  }
  return false;
}

export function shotNames() {
  return ['start', 'gather', 'night', 'dawn'];
}

// config.js — Emberfall Vale tuning constants, in one place.
// Canvas is a fixed 1280x720 stage; the world is a larger island the
// camera pans across. Times are in seconds unless noted.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const WORLD_WIDTH = 2200;
export const WORLD_HEIGHT = 1500;

export const DAY_LENGTH = 100; // seconds per full day (day + night)
export const DAY_FRACTION = 0.55; // share of the day that is daylight
export const WIN_DAY = 5; // survive to the dawn of day 5 to win

export const PLAYER_SPEED = 215;
export const PLAYER_RADIUS = 20;
export const PLAYER_MAX_HEALTH = 100;
export const PLAYER_MAX_HUNGER = 100;
export const HUNGER_DRAIN_PER_SECOND = 0.55;
export const STARVE_DAMAGE_PER_SECOND = 2.5;
export const CAMPFIRE_REGEN_PER_SECOND = 3.0;
export const CAMPFIRE_RADIUS = 190; // light / safety radius
export const TORCH_RADIUS = 110;

export const HATCHET_RANGE = 78;
export const HATCHET_ARC = 1.15; // radians either side of aim
export const HATCHET_SWING_SECONDS = 0.32;
export const HATCHET_DAMAGE = 34;

export const TREE_HITS = 3;
export const STONE_HITS = 3;
export const BUSH_HITS = 1;

export const WOOD_PER_TREE = 3;
export const STONE_PER_ROCK = 3;
export const BERRIES_PER_BUSH = 2;
export const BERRY_FOOD = 26;
export const BERRY_HEAL = 4;

export const CAMPFIRE_COST = { wood: 5, stone: 3 };
export const TORCH_COST = { wood: 2, stone: 0 };

export const WOLF_HP = 50;
export const WOLF_SPEED = 132;
export const WOLF_DAMAGE = 9;
export const WOLF_ATTACK_SECONDS = 0.9;
export const WOLVES_PER_NIGHT = 3;

export const SLOT_DEFS = [
  { key: 'wood', label: 'Wood', color: '#8a5a2b' },
  { key: 'stone', label: 'Stone', color: '#9aa0a8' },
  { key: 'berries', label: 'Berries', color: '#c94f6d' },
  { key: 'torch', label: 'Torch', color: '#f2a541' },
];

export const DAY_NAMES = ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5'];

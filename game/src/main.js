// main.js — Emberfall Vale bootstrap and game loop. Owns the game state,
// the day/night clock, hunger and health, spawning, win/lose, and the
// keyboard/mouse wiring. Rendering lives in render.js; the world, the
// warden, the wolves and crafting each live in their own module.

import { CANVAS_WIDTH, CANVAS_HEIGHT, WORLD_WIDTH, WORLD_HEIGHT, DAY_LENGTH, DAY_FRACTION, WIN_DAY, HUNGER_DRAIN_PER_SECOND, STARVE_DAMAGE_PER_SECOND, CAMPFIRE_REGEN_PER_SECOND, WOLVES_PER_NIGHT } from './config.js';
import { generateWorld, updateWeather, updateParticles, allNodes, nearestFire } from './world.js';
import { createPlayer, updatePlayerMovement, aimPlayerAt, startSwing, resolveSwing, eatBerries, hurtPlayer, healPlayer } from './player.js';
import { spawnNightWolves, updateWolves, makeNightRng, wolvesAlive } from './creatures.js';
import { buildCampfire, placeTorch, nearCampfire, updateFires } from './craft.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { drawScene, drawHud, drawOverlay, isNight } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

const audio = createAudio();
const input = createInput(canvas);

function freshState(seed) {
  return {
    seed,
    phase: 'title', // title | playing | paused | gameover | win
    day: 1,
    timeOfDay: 0.12,
    animTime: 0,
    world: generateWorld(seed),
    player: createPlayer(),
    wolves: [],
    camera: { x: 460, y: 390 },
    stats: { gathered: 0, built: 0, wolvesFelled: 0 },
    message: '',
    messageTimer: 0,
    nightSpawned: false,
    shotName: null,
    rng: null,
  };
}

let state = freshState(20261201);
state.rng = makeNightRng(1);

// A staged screenshot scene freezes the clock and skips live updates.
const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const seedParam = Number(params.get('seed') || '1');
if (shotParam) {
  const ok = applyShot(state, shotParam, Number.isFinite(seedParam) ? seedParam : 1);
  if (!ok) state.shotName = null;
}

function setMessage(text, seconds = 3) {
  state.message = text;
  state.messageTimer = seconds;
}

function updateCamera() {
  const p = state.player;
  const tx = Math.max(0, Math.min(WORLD_WIDTH - CANVAS_WIDTH, p.x - CANVAS_WIDTH / 2));
  const ty = Math.max(0, Math.min(WORLD_HEIGHT - CANVAS_HEIGHT, p.y - CANVAS_HEIGHT / 2));
  state.camera.x += (tx - state.camera.x) * 0.12;
  state.camera.y += (ty - state.camera.y) * 0.12;
}

function advanceClock(dt) {
  const before = state.timeOfDay;
  state.timeOfDay += dt / DAY_LENGTH;
  if (state.timeOfDay >= 1) {
    state.timeOfDay -= 1;
    state.day += 1;
    state.nightSpawned = false;
    state.rng = makeNightRng(state.day);
    if (state.day >= WIN_DAY) {
      state.phase = 'win';
      audio.play('win');
      setMessage('Dawn of Day 5 — you survived!', 6);
      return;
    }
    audio.play('dawn');
    setMessage(`Day ${state.day} dawns — the wolves retreat`, 4);
  }
  // Nightfall: the wolves come out.
  if (!state.nightSpawned && before < DAY_FRACTION && state.timeOfDay >= DAY_FRACTION) {
    state.nightSpawned = true;
    const pack = spawnNightWolves(state.world, state.player, WOLVES_PER_NIGHT + Math.min(2, state.day - 1), state.rng);
    state.wolves.push(...pack);
    audio.play('howl');
    setMessage('Night falls — the gloom wolves are coming!', 4);
  }
}

function updatePlaying(dt) {
  const p = state.player;
  // Aim follows the mouse (canvas pixels -> world pixels).
  aimPlayerAt(p, input.mouseX + state.camera.x, input.mouseY + state.camera.y);
  updatePlayerMovement(p, input, dt);
  if (input.mouseDown || input.consumeClick()) startSwing(p);
  // One resolution per frame: the strike lands mid-swing, so this call also
  // catches swings that started on an earlier frame.
  const swing = resolveSwing(p, state.world, state.wolves, audio);
  if (swing && swing.type === 'node') state.stats.gathered += swing.gained || 0;
  if (input.consumePress('KeyE')) {
    if (eatBerries(p, audio)) setMessage('Ate berries — hunger restored', 2);
    else setMessage('No berries to eat — pick a bush!', 2);
  }
  if (input.consumePress('KeyB')) {
    const res = buildCampfire(state.world, p, audio);
    if (res.ok) { state.stats.built += 1; setMessage('Campfire built — warmth and safety', 3); }
    else setMessage(res.reason, 2.5);
  }
  if (input.consumePress('KeyT')) {
    const res = placeTorch(state.world, p, audio);
    if (res.ok) { state.stats.built += 1; setMessage('Torch planted — its light holds the dark', 3); }
    else setMessage(res.reason, 2.5);
  }
  for (let i = 0; i < 4; i++) {
    if (input.consumePress(`Digit${i + 1}`)) p.selected = i;
  }
  if (input.consumePress('KeyM')) {
    audio.state.muted = !audio.state.muted;
    setMessage(audio.state.muted ? 'Sound off' : 'Sound on', 1.5);
  }
  if (input.consumePress('KeyP') || input.consumePress('Escape')) {
    state.phase = 'paused';
    return;
  }

  // Hunger, starvation, campfire healing.
  p.hunger = Math.max(0, p.hunger - HUNGER_DRAIN_PER_SECOND * dt);
  if (p.hunger <= 0) {
    if (hurtPlayer(p, STARVE_DAMAGE_PER_SECOND * dt)) return endGame(false);
  } else if (nearCampfire(state.world, p) && p.health < 100) {
    healPlayer(p, CAMPFIRE_REGEN_PER_SECOND * dt);
  }
  if (p.health <= 0) return endGame(false);

  // Wolves.
  const before = wolvesAlive(state.wolves);
  state.wolves = updateWolves(state.wolves, p, state.world, dt, audio, (dmg) => {
    if (hurtPlayer(p, dmg)) endGame(false);
    else audio.play('hurt');
  });
  const felled = before - wolvesAlive(state.wolves);
  if (felled > 0) {
    state.stats.wolvesFelled += felled;
    setMessage(felled > 1 ? `${felled} gloom wolves driven off!` : 'Gloom wolf driven off!', 2.5);
  }

  updateWeather(state.world, dt, state.rng);
  updateParticles(state.world, dt);
  updateFires(state.world, dt);
  advanceClock(dt);
  updateCamera();
  if (state.messageTimer > 0) state.messageTimer -= dt;
  if (nearCampfire(state.world, p)) audio.startCrackle();
  else audio.stopCrackle();
}

function endGame(won) {
  state.phase = won ? 'win' : 'gameover';
  audio.stopCrackle();
  audio.play(won ? 'win' : 'lose');
}

function restart() {
  const seed = state.seed;
  state = freshState(seed);
  state.rng = makeNightRng(1);
  state.phase = 'playing';
  setMessage('Day 1 — gather wood and stone before dark', 4);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const frozen = state.shotName !== null;
  if (!frozen) state.animTime += dt;

  if (state.phase === 'title') {
    if (input.consumePress('Enter') || input.consumeClick() || input.consumePress('Space')) {
      audio.ensure();
      state.phase = 'playing';
      setMessage('Day 1 — gather wood and stone before dark', 4);
    }
    // Idle drift behind the title so the world feels alive.
    if (!frozen) {
      state.animTime += dt * 0.2;
      updateWeather(state.world, dt * 0.2, state.rng);
    }
  } else if (state.phase === 'playing') {
    if (!frozen) updatePlaying(dt);
    else updateCamera();
  } else if (state.phase === 'paused') {
    if (input.consumePress('KeyP') || input.consumePress('Escape') || input.consumePress('Enter')) {
      state.phase = 'playing';
    }
  } else if (state.phase === 'gameover' || state.phase === 'win') {
    if (input.consumePress('KeyR') || input.consumeClick()) restart();
  }

  drawScene(ctx, state);
  drawHud(ctx, state);
  drawOverlay(ctx, state);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Test hook: the play-test driver reads window.__emberfall to assert the
// game actually changes state (wood rises, day advances, wolves spawn).
window.__emberfall = {
  get state() { return state; },
  get phase() { return state.phase; },
  get day() { return state.day; },
  get timeOfDay() { return state.timeOfDay; },
  start() { if (state.phase === 'title') { state.phase = 'playing'; } },
  restart,
};

requestAnimationFrame(frame);

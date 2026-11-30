[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/DigitalDreams-Px/survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/DigitalDreams-Px/survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

# Emberfall Vale — a survival game

A lone warden, a wild isle, five days to dawn. **Emberfall Vale** is a
complete top-down 2D survival game that runs entirely offline in a desktop
browser: chop trees, mine stone and pick berries by day, build a campfire
before nightfall, and hold off the gloom wolves that hunt after dark. Eat
to stay fed, rest by the fire to heal, and survive to the dawn of Day 5.

An entry for the [make.fun "Make the best survival game" bounty](https://make.fun/bounty/best-survival-game-20261130-2200).

## How to play

| Input | Action |
| --- | --- |
| WASD / Arrow keys | Move Warden Bryn |
| Mouse | Aim — click (or hold) to swing the hatchet |
| E | Eat berries (restores hunger and a little health) |
| 1–4 | Select an inventory slot |
| B | Build a campfire (5 wood + 3 stone) |
| T | Plant a torch (2 wood) |
| P / Esc | Pause |
| M | Mute / unmute |
| R | Restart after game over or victory |

**The loop:** gather wood, stone and berries while the sun is up — every
swing at a tree, rock or berry bush adds to your pack. A campfire costs
wood and stone, gives off light and warmth, slowly heals you while you
stand near it, and its glow is the one thing the gloom wolves will not
cross. Torches are cheaper and light a smaller patch of ground. When
night falls the wolves come out of the dark in a pack; fight them off
with the hatchet or stay inside the firelight. Hunger drains all the
time — at zero, you start starving. Survive to the dawn of Day 5 to win.

**The world:** a seeded island clearing with pine trees, boulders, berry
bushes, Stillwater Pond, drifting clouds and passing rain. A full day
takes 100 seconds; the sun arcs across the sky, dusk turns the light
amber, and at night the dark closes in except around your fires, where
fireflies gather. All sounds (chop, mine, pickup, wolf growl and howl,
fire crackle) are synthesised live with WebAudio — no audio files.

## How to run it

No build step, no network, no dependencies — just static files.

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

Then open <http://localhost:8080> in a desktop browser and click to
begin. Any static server works too (for example
`python3 -m http.server` from `game/`).

## Screenshots

The four staged scenes in `screenshots/` are real renders of the game's
own code, driven by `?shot=` URLs (see `shots.json`):

1. `1-start.jpg` — title screen over a bright morning clearing
2. `2-gather.jpg` — daylight gathering: the warden chopping a tree
3. `3-night.jpg` — night: lit campfire and torches, gloom wolves closing in
4. `4-dawn.jpg` — dawn of Day 5 with the camp still burning

## Layout

- `main.ts` — the entry program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with `buildDossier`
- `serve.ts` — tiny static server for local play-testing
- `game/index.html` — the page; everything it loads is a file under `game/`
- `game/src/config.js` — tuning constants (day length, costs, speeds)
- `game/src/random.js` — seeded RNG so the island and shots are stable
- `game/src/world.js` — island generation, nodes, weather, particles, firelight
- `game/src/player.js` — movement, hatchet swings, eating, taking damage
- `game/src/creatures.js` — gloom wolf spawning, hunting and fire avoidance
- `game/src/craft.js` — campfire and torch building, inventory costs
- `game/src/audio.js` — synthesised WebAudio sounds, no audio files
- `game/src/input.js` — keyboard and mouse state
- `game/src/render.js` — all canvas drawing: sky, island, HUD, overlays
- `game/src/shots.js` — deterministic staged scenes for the screenshots
- `game/src/main.js` — bootstrap, game loop, day/night clock, win/lose
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged

## License

MIT — see [LICENSE](LICENSE).

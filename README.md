# EMBERLINE

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Sompong1933/makefun-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Sompong1933/makefun-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A neon arena shooter for make.fun's **"Make the best arcade game"** bounty
(`best-arcade-game-20261201-2000`). You are a little flame holding the line
against the cinder swarm: move, aim, fire, chain kills into a combo, and cash
in close-range **CLOSE BURN** kills for double points. Three lives, escalating
waves, and a game over that shows your final score.

## Play

Serve `game/` with any static server and open `game/index.html` in desktop
Chrome. No network requests, no build step, no libraries.

- **WASD / arrows** — move
- **Mouse** — aim
- **Click or Space** — fire
- **P** — pause, **M** — mute, **R / Enter** — play again after game over

Enemies: **cinder mites** drift at you, **spark wasps** zigzag in fast, and
**bulwarks** soak four hits and split into two mites when they burst. Pickups:
**ember orbs** (+50), **hearts** (+1 life), **aegis** (6s shield). Kills chained
within 2.5s raise the combo multiplier up to x5; a kill within 150px pays
double.

## Dossier

- **Game:** `game/` — `index.html` plus ES modules under `game/src/`, no
  libraries, no assets to download. All art is drawn in code (canvas sprites
  with glow) and all sound is synthesised with WebAudio at run time.
- **Files and jobs:**
  - `game/src/config.js` — every tuning number in one place
  - `game/src/random.js` — seeded RNG, so the game and its screenshots replay
  - `game/src/input.js` — keyboard + mouse
  - `game/src/audio.js` — synthesised sound effects, no audio files
  - `game/src/entities.js` — factories for the ember, bolts, enemies, pickups
  - `game/src/waves.js` — the wave director (composition + spawn trickle)
  - `game/src/world.js` — the rules: movement, collisions, scoring, combo,
    lives, wave clear, game over. No DOM, no canvas — the same code runs the
    live game, the staged screenshots and the headless tests.
  - `game/src/render.js` — arena, sprites, HUD, title / pause / game-over
    screens
  - `game/src/shots.js` — the `?shot=` scenes: real rules played forward by
    an autopilot, so each screenshot is a real render of the game's own code
  - `game/src/main.js` — boot, frame loop, screen machine
- **Screenshots:** `screenshots/` — 4 JPEGs taken in headless Chrome from the
  game's own code: `1-cover.jpg` (wave 5 mid-fight, combo x5, AEGIS shield),
  `2-wave.jpg` (wave 3), `3-title.jpg` (title screen),
  `4-gameover.jpg` (game over, final score 265, wave 2, 6 kills, new best).
- **Hand-in:** `main.ts` (Node 22, standard library only) copies `game/` and
  `screenshots/` to `/output` and writes `/output/dossier.json` with
  `buildDossier` from `vendor/makefun-game.ts` (the kit's copy, unchanged).
- **License:** MIT (see `LICENSE`).

## Tests

- Headless logic test (`tools/test-world.mjs`): simulates the world in Node
  across thousands of steps and checks invariants (no NaN, lives/score sane,
  waves advance, game over is reachable, determinism from a seed, staged
  scenes reach their screens).
- Interactive browser playtest (`tools/playtest.mjs`, Playwright + headless
  Chromium): starts the game with real keyboard/mouse input, checks shooting,
  pause/resume, mute and the lose/restart flow, and fails on any page or
  console error.
- Screenshots (`tools/shot.mjs` + `shots.json`): renders the four `?shot=`
  scenes in headless Chrome at 1280x720.

## Build notes

Built by an AI coding agent in a single session started after the bounty
opened, for the make.fun bounty; the agent's transcripts are bundled with the
submission. The game is original: its name, art, sounds and rules are its own,
and it copies no commercial game.

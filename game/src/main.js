// Boot and frame loop for EMBERLINE. The world steps on a fixed 1/60s
// clock (at most 5 steps a frame, so a slow frame never spirals), the
// renderer draws every frame, and this file owns the screen machine:
// title -> play <-> pause -> over -> play.
//
// ?shot=<scene> stages a screenshot scene instead of the live game: the
// world is replayed to the staged frame, drawn once, and window.__shotReady
// is set for the screenshot tool. window.__emberline is the handle the
// headless playtest drives the game through.

import { FIELD_W, FIELD_H, BEST_KEY } from './config.js';
import { World } from './world.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { AudioSys } from './audio.js';
import { stageShot, chasePilot } from './shots.js';

const STEP = 1 / 60;
const MAX_STEPS = 5;

const canvas = document.getElementById('game');
const world = new World(1);
const renderer = new Renderer(canvas, world);
const input = new Input(canvas);
const audio = new AudioSys();

let screen = 'title';
let shotMode = null;
let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY)) || 0;
} catch {
  best = 0;
}
world.best = best;

function saveBest() {
  try {
    window.localStorage.setItem(BEST_KEY, String(world.best));
  } catch {
    // Best score is a nicety; a blocked localStorage must not break play.
  }
}

function freshSeed() {
  return (Date.now() % 2147483647) + 1;
}

function startGame() {
  world.reset(freshSeed(), best);
  screen = 'play';
  audio.ensure();
}

function toGameOver() {
  screen = 'over';
  best = world.best;
  saveBest();
}

// The handle the playtest (and curious players) drive the game through.
const handle = {
  world,
  input,
  audio,
  renderer,
  get screen() {
    return screen;
  },
  start: startGame,
};
window.__emberline = handle;
window.__shotReady = false;

input.attach();
renderer.resize();
window.addEventListener('resize', () => renderer.resize());

// Sound hooks: the world calls these, the browser answers with synth.
world.onShoot = () => audio.shoot();
world.onKill = () => audio.boom();
world.onHurt = () => audio.hurt();
world.onPickup = (kind) => {
  if (kind === 'heart') audio.heart();
  else audio.pickup();
};
world.onWaveClear = () => audio.waveHorn();
world.onGameOver = () => {
  audio.gameOver();
  // Only a real game ends the run: the title backdrop plays on its own
  // and must never flip the screen or save its score as the player's best.
  if (screen === 'play') toGameOver();
};

// ---- ?shot= staging -------------------------------------------------------
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  shotMode = shot;
  const staged = stageShot(shot, world);
  screen = staged.screen;
  best = world.best;
  renderer.resize();
  renderer.draw(screen);
  window.__shotReady = true;
}

// ---- screen machine + loop ------------------------------------------------
function controlsFromInput() {
  const mv = input.moveVector();
  const aim = renderer.toField(input.mouseX, input.mouseY);
  return {
    moveX: mv.x,
    moveY: mv.y,
    aimX: aim.x,
    aimY: aim.y,
    firing: input.firing,
  };
}

function handlePressed(pressed) {
  if (pressed.has('KeyM')) {
    audio.ensure();
    audio.setMuted(!audio.muted);
    renderer.muted = audio.muted;
  }
  if (screen === 'title') {
    if (pressed.has('Enter') || pressed.has('NumpadEnter') || pressed.has('Mouse0') || pressed.has('Space')) {
      startGame();
    }
  } else if (screen === 'play') {
    if (pressed.has('KeyP') || pressed.has('Escape')) screen = 'pause';
  } else if (screen === 'pause') {
    if (pressed.has('KeyP') || pressed.has('Escape') || pressed.has('Enter')) screen = 'play';
  } else if (screen === 'over') {
    if (pressed.has('KeyR') || pressed.has('Enter') || pressed.has('NumpadEnter')) {
      startGame();
    }
  }
}

let last = performance.now();
let acc = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (shotMode) {
    // A staged frame stays frozen for the screenshot.
    renderer.draw(screen);
    return;
  }
  const pressed = input.takePressed();
  handlePressed(pressed);
  if (screen === 'play') {
    acc += dt;
    let steps = 0;
    while (acc >= STEP && steps < MAX_STEPS) {
      world.step(STEP, controlsFromInput());
      acc -= STEP;
      steps += 1;
      if (world.over) break;
    }
    if (steps === MAX_STEPS) acc = 0;
  } else if (screen === 'title') {
    // Living backdrop: a few seconds of autopilot play behind the title.
    acc += dt;
    let steps = 0;
    while (acc >= STEP && steps < MAX_STEPS) {
      world.step(STEP, chasePilot(world));
      acc -= STEP;
      steps += 1;
      if (world.over) {
        world.reset(freshSeed(), best);
        break;
      }
    }
    if (steps === MAX_STEPS) acc = 0;
  }
  renderer.draw(screen);
}

if (!shotMode) {
  // The title backdrop starts from a fresh world so the first thing a
  // player sees is already moving.
  world.reset(freshSeed(), best);
  requestAnimationFrame(frame);
}

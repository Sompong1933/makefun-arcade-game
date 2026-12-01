// Staged scenes for EMBERLINE's screenshots. Every screenshot is a real
// render of the game's own code: a scene replays the world forward from a
// fixed seed with a scripted pilot, so the same scene always stages to the
// same frame. stageShot(scene, world) mutates the world into the scene and
// returns { screen } for main.js to show.
//
// Scenes:
//   title — title screen over a few seconds of autopilot play
//   cover — wave 3 mid-fight (2-wave.jpg)
//   wave  — wave 5 mid-fight, busy, combo x5, AEGIS shield (1-cover.jpg)
//   end   — game over, FINAL SCORE 265, WAVE 2, 6 KILLS, NEW BEST (4-gameover.jpg)

import { World } from './world.js';
import { makeEnemy } from './entities.js';

// Chase the nearest enemy, keep a fighting distance, fire when in range.
// A solid pilot: it survives deep into the waves.
export function chasePilot(world) {
  const p = world.player;
  let nearest = null;
  let nd = Infinity;
  for (const e of world.enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < nd) { nd = d; nearest = e; }
  }
  if (!nearest) return { moveX: 0, moveY: 0, aimX: 480, aimY: 200, firing: false };
  const dx = nearest.x - p.x;
  const dy = nearest.y - p.y;
  const dist = nd || 1;
  let mx = 0;
  let my = 0;
  if (dist < 170) { mx = -dx / dist; my = -dy / dist; }
  else if (dist > 300) { mx = dx / dist; my = dy / dist; }
  else { mx = -dy / dist; my = dx / dist; }
  return { moveX: mx, moveY: my, aimX: nearest.x, aimY: nearest.y, firing: dist < 460 };
}

// Hold near the centre and fire at anything close. A showier pilot for the
// calmer wave-3 shot; it does not kite, so it is used with a fallback.
export function showcasePilot(world) {
  const p = world.player;
  const cx = 480 - p.x;
  const cy = 300 - p.y;
  const cd = Math.hypot(cx, cy) || 1;
  let nearest = null;
  let nd = Infinity;
  for (const e of world.enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < nd) { nd = d; nearest = e; }
  }
  const mx = cd > 90 ? cx / cd : 0;
  const my = cd > 90 ? cy / cd : 0;
  if (!nearest) return { moveX: mx, moveY: my, aimX: 480, aimY: 200, firing: false };
  return {
    moveX: mx, moveY: my,
    aimX: nearest.x, aimY: nearest.y,
    firing: nd < 240,
  };
}

// Fire for the first seconds, then stand still and take it.
export function overwhelmedPilot(world, elapsed) {
  if (elapsed < 6) return chasePilot(world);
  return { moveX: 0, moveY: 0, aimX: 480, aimY: 200, firing: false };
}

// Replay a world from `seed` with `pilot` and find the busiest frame of
// wave `wantWave`, then replay the passed world to exactly that frame. Two
// passes, both deterministic, so the frame replays. A frame with a bulwark
// on screen counts extra: the big enemy is the one the cover wants to show.
function replayToBusiest(world, seed, best, pilot, wantWave, maxSeconds) {
  const probe = new World(seed, best);
  let bestStep = 0;
  let bestScore = -1;
  let bestCount = -1;
  let step = 0;
  const maxSteps = maxSeconds * 60;
  while (step < maxSteps && !probe.over && probe.wave <= wantWave) {
    probe.step(1 / 60, pilot(probe));
    step += 1;
    if (probe.wave === wantWave) {
      const hasBulwark = probe.enemies.some((e) => e.kind === 'bulwark');
      const frameScore = probe.enemies.length + (hasBulwark ? 4 : 0);
      if (frameScore > bestScore) {
        bestScore = frameScore;
        bestCount = probe.enemies.length;
        bestStep = step;
      }
    }
  }
  world.reset(seed, best);
  for (let i = 0; i < bestStep; i += 1) {
    world.step(1 / 60, pilot(world));
  }
  return { reached: probe.wave >= wantWave && !probe.over, enemies: bestCount };
}

function stageTitle(world) {
  world.reset(11, world.best);
  for (let i = 0; i < 4 * 60; i += 1) {
    world.step(1 / 60, chasePilot(world));
  }
  return { screen: 'title' };
}

function stageCover(world) {
  // Wave 3 mid-fight. The showcase pilot first; if it dies on the way,
  // the chase pilot (which survives deep) stages the same wave instead.
  let r = replayToBusiest(world, 7, world.best, showcasePilot, 3, 90);
  if (!r.reached || r.enemies < 4) {
    r = replayToBusiest(world, 7, world.best, chasePilot, 3, 90);
  }
  return { screen: 'play' };
}

function stageWave(world) {
  // Wave 5 mid-fight, at its busiest frame.
  replayToBusiest(world, 7, world.best, chasePilot, 5, 180);
  // Raise the combo to x5 through the real rules: eight chained mite kills.
  // The mites are spawned far from the player (no CLOSE BURN) and killed
  // in one breath, so the chain runs 1..8 and the multiplier lands on 5.0.
  const p = world.player;
  for (let i = 0; i < 8; i += 1) {
    const mite = makeEnemy('mite', p.x + 260, p.y - 40 + i * 8, world.rng, world.wave);
    world.enemies.push(mite);
    world.killEnemy(mite, null);
  }
  // Hand the player an aegis through the real pickup rules.
  world.collectPickup({ kind: 'aegis' });
  // The scripted kills' floats and sparks were staging noise, not the
  // fight: clear them so the cover shows the wave, the combo and the shield.
  world.floats = [];
  world.particles = [];
  return { screen: 'play' };
}

function stageEnd(world) {
  // A game over with FINAL SCORE 265, WAVE 2, 6 KILLS, NEW BEST — staged
  // through the real scoring rules, then a real death in wave 2.
  //
  // Six chained kills, all inside one combo window (no steps between them,
  // so the timer never decays): two far mites, one CLOSE BURN wasp, three
  // far mites. 10x1.5 + 10x2.0 + 25x2.5x2 + 10x3.0 + 10x3.5 + 10x4.0 = 265.
  world.reset(3, 100); // best 100, so 265 is a NEW BEST
  const p = world.player;
  const scripted = [
    ['mite', p.x + 260, p.y],
    ['mite', p.x - 260, p.y - 60],
    ['wasp', p.x + 70, p.y],
    ['mite', p.x + 260, p.y + 80],
    ['mite', p.x - 260, p.y + 40],
    ['mite', p.x + 240, p.y - 90],
  ];
  for (const [kind, x, y] of scripted) {
    const e = makeEnemy(kind, x, y, world.rng, 1);
    world.enemies.push(e);
    world.killEnemy(e, null);
  }
  // Drops from the scripted kills must not be collected during the death
  // walk and change the score.
  world.pickups = [];
  // Now die for real in wave 2: stand still, never fire.
  world.director.startWave(2);
  const idle = { moveX: 0, moveY: 0, aimX: 480, aimY: 200, firing: false };
  let steps = 0;
  while (!world.over && steps < 60 * 300) {
    world.step(1 / 60, idle);
    steps += 1;
  }
  return { screen: 'over' };
}

export function stageShot(scene, world) {
  if (scene === 'title') return stageTitle(world);
  if (scene === 'cover') return stageCover(world);
  if (scene === 'wave') return stageWave(world);
  if (scene === 'end') return stageEnd(world);
  return { screen: 'title' };
}

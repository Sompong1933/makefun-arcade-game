// Factories for everything that moves in EMBERLINE: the ember, its bolts,
// the three enemy kinds, particles, pickups and floating score text. These
// are plain data plus a little seeded randomness; the rules that move them
// live in world.js, and the pictures of them live in render.js.

import {
  FIELD_W, FIELD_H, PLAYER, ENEMY_KINDS, WAVE_SPEED_GROWTH,
  SPEED_JITTER_MIN, SPEED_JITTER_MAX, WAVES, PICKUPS,
} from './config.js';
import { range, chance } from './random.js';

export function makePlayer() {
  return {
    x: FIELD_W / 2,
    y: FIELD_H / 2,
    vx: 0,
    vy: 0,
    radius: PLAYER.radius,
    lives: PLAYER.startLives,
    invulnerable: 0,
    shield: 0,
    aimX: FIELD_W / 2,
    aimY: FIELD_H / 2 - 100,
    angle: -Math.PI / 2,
    fireTimer: 0,
  };
}

export function makeBullet(x, y, angle) {
  return {
    x, y,
    vx: Math.cos(angle) * PLAYER.bulletSpeed,
    vy: Math.sin(angle) * PLAYER.bulletSpeed,
    radius: PLAYER.bulletRadius,
    damage: PLAYER.bulletDamage,
    dead: false,
  };
}

export function makeEnemy(kind, x, y, rng, wave) {
  const def = ENEMY_KINDS[kind];
  const jitter = range(rng, SPEED_JITTER_MIN, SPEED_JITTER_MAX);
  const speed = def.speed * (1 + (wave - 1) * WAVE_SPEED_GROWTH) * jitter;
  return {
    kind,
    x, y,
    vx: 0, vy: 0,
    radius: def.radius,
    hp: def.hp,
    maxHp: def.hp,
    speed,
    score: def.score,
    phase: rng() * Math.PI * 2, // wobble phase, so enemies never march in step
    wobbleAmp: def.wobbleAmp,
    wobbleFreq: def.wobbleFreq,
    dead: false,
  };
}

// A spawn point on a random field edge, never too close to the player.
export function edgeSpawn(rng, player) {
  for (let tries = 0; tries < 12; tries += 1) {
    const edge = Math.floor(rng() * 4);
    let x;
    let y;
    if (edge === 0) { x = range(rng, 20, FIELD_W - 20); y = 16; }
    else if (edge === 1) { x = range(rng, 20, FIELD_W - 20); y = FIELD_H - 16; }
    else if (edge === 2) { x = 16; y = range(rng, 20, FIELD_H - 20); }
    else { x = FIELD_W - 16; y = range(rng, 20, FIELD_H - 20); }
    if (Math.hypot(x - player.x, y - player.y) >= WAVES.minSpawnDist) {
      return { x, y };
    }
  }
  // After a dozen bad rolls, take the farthest corner from the player.
  const corners = [
    { x: 24, y: 24 }, { x: FIELD_W - 24, y: 24 },
    { x: 24, y: FIELD_H - 24 }, { x: FIELD_W - 24, y: FIELD_H - 24 },
  ];
  let best = corners[0];
  let bestD = -1;
  for (const c of corners) {
    const d = Math.hypot(c.x - player.x, c.y - player.y);
    if (d > bestD) { bestD = d; best = c; }
  }
  return best;
}

// A burst of sparks flying out from (x, y). The angles come from the
// world's seeded stream so the burst replays exactly.
export function burst(rng, x, y, color, count, speed) {
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const a = rng() * Math.PI * 2;
    const s = speed * (0.4 + rng() * 0.8);
    out.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      color,
      life: 0.45 + rng() * 0.35,
      maxLife: 0.8,
      size: 2 + rng() * 3,
    });
  }
  return out;
}

export function makePickup(kind, x, y, rng) {
  const a = rng() * Math.PI * 2;
  return {
    kind, // 'orb' | 'heart' | 'aegis'
    x, y,
    vx: Math.cos(a) * PICKUPS.driftSpeed,
    vy: Math.sin(a) * PICKUPS.driftSpeed,
    radius: 12,
    life: PICKUPS.life,
    dead: false,
  };
}

// Drop rolls for a dead enemy: each pickup type rolls on its own chance.
export function rollDrops(kind, rng) {
  const table = PICKUPS.drops[kind];
  if (!table) return [];
  const out = [];
  if (chance(rng, table.orb)) out.push('orb');
  if (chance(rng, table.heart)) out.push('heart');
  if (chance(rng, table.aegis)) out.push('aegis');
  return out;
}

export function makeFloat(x, y, text, color, size) {
  return { x, y, text, color, size: size ?? 16, life: 1.1, maxLife: 1.1 };
}

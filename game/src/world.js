// The rules of EMBERLINE. World is DOM-free on purpose: the same code runs
// the live game, the staged screenshots and the headless Node tests. It owns
// the player, the enemies, the bullets, the pickups, the score, the combo,
// the lives and the wave director, and it steps them all on a fixed dt.
//
// Sound and drawing hooks are optional callbacks (onShoot, onKill, onHurt,
// onPickup, onWaveClear, onGameOver); the browser assigns them, the tests
// leave them unset.

import {
  FIELD_W, FIELD_H, PLAYER, COMBO, CLOSE_BURN_DIST, PICKUPS, HIT_SHAKE,
} from './config.js';
import { mulberry32 } from './random.js';
import {
  makePlayer, makeBullet, makeEnemy, burst, makePickup, rollDrops, makeFloat,
} from './entities.js';
import { WaveDirector } from './waves.js';
import { ENEMY_KINDS } from './config.js';

export class World {
  constructor(seed = 1) {
    this.rng = mulberry32(seed);
    this.director = new WaveDirector(this);
    this.best = 0;
    this.newBest = false;
    // Sound hooks; assigned by main.js, unset in tests.
    this.onShoot = null;
    this.onKill = null;
    this.onHurt = null;
    this.onPickup = null;
    this.onWaveClear = null;
    this.onGameOver = null;
    this.reset(seed, 0);
  }

  reset(seed = 1, best = 0) {
    this.rng = mulberry32(seed);
    this.player = makePlayer();
    this.enemies = [];
    this.bullets = [];
    this.pickups = [];
    this.particles = [];
    this.floats = [];
    this.score = 0;
    this.kills = 0;
    this.wave = 1;
    this.over = false;
    this.elapsed = 0;
    this.chain = 0;
    this.multiplier = 1;
    this.comboTimer = 0;
    this.shake = 0;
    this.best = best;
    this.newBest = false;
    this.director.startWave(1);
  }

  get banner() {
    return this.director.banner;
  }

  get hostilesLeft() {
    return this.director.remaining;
  }

  // One fixed step. controls is { moveX, moveY, aimX, aimY, firing } in
  // field coordinates, or null for a world standing still.
  step(dt, controls) {
    if (this.over) return;
    this.elapsed += dt;
    const p = this.player;

    // Timers.
    if (p.invulnerable > 0) p.invulnerable -= dt;
    if (p.shield > 0) p.shield -= dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.chain = 0;
        this.multiplier = 1;
      }
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 24);

    // Movement: accelerate toward the held direction, damp the rest.
    const mx = controls ? (controls.moveX || 0) : 0;
    const my = controls ? (controls.moveY || 0) : 0;
    p.vx += mx * PLAYER.accel * dt;
    p.vy += my * PLAYER.accel * dt;
    const damp = Math.exp(-PLAYER.damping * dt);
    p.vx *= damp;
    p.vy *= damp;
    const spd = Math.hypot(p.vx, p.vy);
    if (spd > PLAYER.speed) {
      p.vx = (p.vx / spd) * PLAYER.speed;
      p.vy = (p.vy / spd) * PLAYER.speed;
    }
    p.x = Math.min(FIELD_W - p.radius, Math.max(p.radius, p.x + p.vx * dt));
    p.y = Math.min(FIELD_H - p.radius, Math.max(p.radius, p.y + p.vy * dt));

    // Aim and fire.
    if (controls) {
      p.aimX = controls.aimX;
      p.aimY = controls.aimY;
      p.angle = Math.atan2(p.aimY - p.y, p.aimX - p.x);
    }
    p.fireTimer -= dt;
    if (controls && controls.firing && p.fireTimer <= 0) {
      p.fireTimer = PLAYER.fireInterval;
      const bx = p.x + Math.cos(p.angle) * (p.radius + 8);
      const by = p.y + Math.sin(p.angle) * (p.radius + 8);
      this.bullets.push(makeBullet(bx, by, p.angle));
      this.onShoot?.();
    }

    this.director.update(dt);
    this.stepEnemies(dt);
    this.stepBullets(dt);
    this.stepPickups(dt);
    this.stepParticles(dt);
    this.stepFloats(dt);
    this.checkPlayerHits();
  }

  stepEnemies(dt) {
    const p = this.player;
    for (const e of this.enemies) {
      if (e.dead) continue;
      e.phase += dt * e.wobbleFreq * 2;
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      // Chase the player, plus a perpendicular sine wobble.
      const wob = Math.sin(e.phase) * e.wobbleAmp;
      let vx = dx / d + (-dy / d) * wob;
      let vy = dy / d + (dx / d) * wob;
      const vl = Math.hypot(vx, vy) || 1;
      vx = (vx / vl) * e.speed;
      vy = (vy / vl) * e.speed;
      e.vx = vx;
      e.vy = vy;
      e.x += vx * dt;
      e.y += vy * dt;
    }
  }

  // Move bullets and resolve hits. Exposed on its own so a test can fire a
  // single scripted bullet at a single enemy.
  stepBullets(dt) {
    for (const b of this.bullets) {
      if (b.dead) continue;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < -20 || b.x > FIELD_W + 20 || b.y < -20 || b.y > FIELD_H + 20) {
        b.dead = true;
        continue;
      }
      for (const e of this.enemies) {
        if (e.dead) continue;
        const rr = b.radius + e.radius;
        if (Math.hypot(b.x - e.x, b.y - e.y) < rr) {
          b.dead = true;
          e.hp -= b.damage;
          if (e.hp <= 0) this.killEnemy(e, b);
          break;
        }
      }
    }
    this.bullets = this.bullets.filter((b) => !b.dead);
  }

  stepPickups(dt) {
    const p = this.player;
    for (const pk of this.pickups) {
      if (pk.dead) continue;
      pk.life -= dt;
      if (pk.life <= 0) { pk.dead = true; continue; }
      const dx = p.x - pk.x;
      const dy = p.y - pk.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < PICKUPS.magnetDist) {
        // Magnet: pulled toward the player when close.
        pk.vx = (dx / d) * 260;
        pk.vy = (dy / d) * 260;
      }
      pk.x += pk.vx * dt;
      pk.y += pk.vy * dt;
      if (d < p.radius + pk.radius) {
        pk.dead = true;
        this.collectPickup(pk);
      }
    }
    this.pickups = this.pickups.filter((pk) => !pk.dead);
  }

  stepParticles(dt) {
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.exp(-2.5 * dt);
      pt.vy *= Math.exp(-2.5 * dt);
      pt.life -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
  }

  stepFloats(dt) {
    for (const f of this.floats) {
      f.y -= 32 * dt;
      f.life -= dt;
    }
    this.floats = this.floats.filter((f) => f.life > 0);
  }

  // A kill: score it with the combo and CLOSE BURN, split a bulwark,
  // roll drops, burst particles, float the points.
  killEnemy(enemy, bullet) {
    if (enemy.dead) return;
    enemy.dead = true;
    if (this.comboTimer > 0) this.chain += 1;
    else this.chain = 1;
    this.comboTimer = COMBO.window;
    this.multiplier = Math.min(
      COMBO.maxMult,
      1 + Math.min(this.chain, COMBO.chainCap) * COMBO.step,
    );
    const p = this.player;
    const dist = Math.hypot(enemy.x - p.x, enemy.y - p.y);
    const close = dist < CLOSE_BURN_DIST;
    const gained = Math.round(enemy.score * this.multiplier * (close ? 2 : 1));
    this.score += gained;
    this.kills += 1;
    const def = ENEMY_KINDS[enemy.kind];
    this.floats.push(makeFloat(
      enemy.x, enemy.y - enemy.radius - 6,
      close ? `CLOSE BURN +${gained}` : `+${gained}`,
      close ? '#ffd23c' : '#ffffff',
      close ? 18 : 15,
    ));
    this.particles.push(...burst(this.rng, enemy.x, enemy.y, def.glow, 14, 220));
    if (enemy.kind === 'bulwark') {
      for (let i = 0; i < 2; i += 1) {
        const mite = makeEnemy('mite', enemy.x + (i === 0 ? -14 : 14), enemy.y, this.rng, this.wave);
        this.enemies.push(mite);
      }
    }
    for (const kind of rollDrops(enemy.kind, this.rng)) {
      this.pickups.push(makePickup(kind, enemy.x, enemy.y, this.rng));
    }
    const at = this.enemies.indexOf(enemy);
    if (at >= 0) this.enemies.splice(at, 1);
    this.onKill?.(enemy.kind);
    void bullet;
  }

  collectPickup(pk) {
    const p = this.player;
    if (pk.kind === 'orb') {
      this.score += PICKUPS.orbScore;
      this.floats.push(makeFloat(p.x, p.y - 26, `+${PICKUPS.orbScore}`, '#7df9ff', 16));
    } else if (pk.kind === 'heart') {
      p.lives = Math.min(PLAYER.maxLives, p.lives + 1);
      this.floats.push(makeFloat(p.x, p.y - 26, '+1 LIFE', '#ff6b9d', 16));
    } else if (pk.kind === 'aegis') {
      p.shield = PLAYER.shieldTime;
      this.floats.push(makeFloat(p.x, p.y - 26, 'AEGIS!', '#8ef7ff', 16));
    }
    this.particles.push(...burst(this.rng, p.x, p.y, '#ffffff', 8, 140));
    this.onPickup?.(pk.kind);
  }

  checkPlayerHits() {
    const p = this.player;
    if (this.over || p.invulnerable > 0) return;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const rr = e.radius + p.radius;
      if (Math.hypot(e.x - p.x, e.y - p.y) < rr) {
        if (p.shield > 0) {
          // The shield burns the enemy instead of the player.
          this.shake = Math.max(this.shake, 6);
          this.killEnemy(e, null);
          return;
        }
        p.lives -= 1;
        p.invulnerable = PLAYER.invulnerableTime;
        this.chain = 0;
        this.multiplier = 1;
        this.comboTimer = 0;
        this.shake = HIT_SHAKE;
        this.floats.push(makeFloat(p.x, p.y - 30, 'HIT!', '#ff5b5b', 20));
        this.particles.push(...burst(this.rng, p.x, p.y, '#ff5b5b', 18, 300));
        this.onHurt?.();
        if (p.lives <= 0) this.gameOver();
        return;
      }
    }
  }

  gameOver() {
    this.over = true;
    // The death burst and its HIT! float have served their purpose; clear
    // them so the game-over screen is clean, not smudged by the last hit.
    this.floats = [];
    this.particles = [];
    if (this.score > this.best) {
      this.best = this.score;
      this.newBest = true;
    }
    this.onGameOver?.();
  }
}

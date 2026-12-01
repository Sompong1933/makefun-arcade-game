// The wave director for EMBERLINE: what each wave fields, in what order,
// and the trickle that feeds them onto the field. The world owns one
// director; the director owns the spawn queue and the between-wave pause.

import { WAVES } from './config.js';
import { shuffle } from './random.js';
import { makeEnemy, edgeSpawn } from './entities.js';

// Wave n fields 6+2n mites, 2+n wasps from wave 2, floor(n/2) bulwarks
// from wave 3.
export function waveComposition(n) {
  const mites = 6 + 2 * n;
  const wasps = n >= 2 ? 2 + n : 0;
  const bulwarks = n >= 3 ? Math.floor(n / 2) : 0;
  return { mites, wasps, bulwarks, total: mites + wasps + bulwarks };
}

// The spawn order for a wave: shuffled, but the first three are always
// mites, so the wave opens gently instead of dropping a bulwark on the
// player's head.
export function buildQueue(n, rng) {
  const c = waveComposition(n);
  const queue = [];
  for (let i = 0; i < c.mites; i += 1) queue.push('mite');
  for (let i = 0; i < c.wasps; i += 1) queue.push('wasp');
  for (let i = 0; i < c.bulwarks; i += 1) queue.push('bulwark');
  shuffle(rng, queue);
  // Pull three mites to the front.
  const front = [];
  for (let i = queue.length - 1; i >= 0 && front.length < 3; i -= 1) {
    if (queue[i] === 'mite') front.push(queue.splice(i, 1)[0]);
  }
  return [...front.reverse(), ...queue];
}

export function spawnInterval(n) {
  return Math.max(
    WAVES.spawnIntervalMin,
    WAVES.spawnIntervalBase - (n - 1) * WAVES.spawnIntervalStep,
  );
}

export function spawnGroup(n) {
  return 1 + Math.floor(n / 3);
}

export class WaveDirector {
  constructor(world) {
    this.world = world;
    this.queue = [];
    this.spawnTimer = 0;
    this.intermission = 0; // >0 while the WAVE CLEAR banner is up
    this.banner = null;    // { text, t } while a banner shows
  }

  startWave(n) {
    this.world.wave = n;
    this.queue = buildQueue(n, this.world.rng);
    this.spawnTimer = 0.4; // a breath before the first enemy arrives
    this.intermission = 0;
    this.banner = null;
  }

  get remaining() {
    return this.queue.length + this.world.enemies.length;
  }

  update(dt) {
    const w = this.world;
    if (w.over) return;
    if (this.intermission > 0) {
      this.intermission -= dt;
      if (this.banner) this.banner.t -= dt;
      if (this.intermission <= 0) {
        this.banner = null;
        this.startWave(w.wave + 1);
      }
      return;
    }
    if (this.queue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = spawnInterval(w.wave);
        const group = Math.min(spawnGroup(w.wave), this.queue.length);
        for (let i = 0; i < group; i += 1) {
          const kind = this.queue.shift();
          const at = edgeSpawn(w.rng, w.player);
          w.enemies.push(makeEnemy(kind, at.x, at.y, w.rng, w.wave));
        }
      }
    } else if (w.enemies.length === 0) {
      // Wave clear: pay the bonus, raise the banner, then the next wave.
      const bonus = WAVES.clearBonus * w.wave;
      w.score += bonus;
      this.banner = { text: `WAVE ${w.wave} CLEAR +${bonus}`, t: WAVES.bannerTime };
      this.intermission = WAVES.bannerTime;
      w.onWaveClear?.(w.wave, bonus);
    }
  }
}

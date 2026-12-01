// EMBERLINE tuning: every number the game runs on lives here, in one place.
// The world, the waves and the renderer all read from this file, so a balance
// change is a one-line edit and nothing else has to know about it.

export const FIELD_W = 960;
export const FIELD_H = 600;

// The ember you play: a little flame holding the line.
export const PLAYER = {
  radius: 14,
  speed: 340,          // top speed, px/s
  accel: 2600,         // px/s^2 toward the held direction
  damping: 6.5,        // velocity decays as exp(-damping * dt)
  fireInterval: 0.14,  // seconds between ember bolts
  bulletSpeed: 640,
  bulletRadius: 4,
  bulletDamage: 1,
  startLives: 3,
  maxLives: 5,
  invulnerableTime: 2.0, // seconds of blinking safety after a hit
  shieldTime: 6,         // seconds an aegis pickup protects
};

// Combo: kills chained inside the window raise the multiplier.
export const COMBO = {
  window: 2.5,   // seconds between kills to keep the chain
  maxMult: 5,
  step: 0.5,     // each chained kill adds this to the multiplier
  chainCap: 8,   // chain stops raising the multiplier here (1 + 8*0.5 = 5)
};

// A kill closer than this to the player pays double: CLOSE BURN.
export const CLOSE_BURN_DIST = 150;

// The cinder swarm. Speeds are base values; the world scales them per wave.
export const ENEMY_KINDS = {
  mite: {
    radius: 12, hp: 1, speed: 95, score: 10,
    wobbleAmp: 0.25, wobbleFreq: 2.2, // a slight sine wobble across the chase
    color: '#ff9a3c', glow: '#ff6a00',
  },
  wasp: {
    radius: 11, hp: 1, speed: 195, score: 25,
    wobbleAmp: 0.85, wobbleFreq: 5.0, // a strong zigzag across the approach
    color: '#ffe14d', glow: '#ffb400',
  },
  bulwark: {
    radius: 26, hp: 4, speed: 44, score: 50,
    wobbleAmp: 0.1, wobbleFreq: 1.0,
    color: '#ff4d6d', glow: '#c81e4a',
  },
};

// Enemy speed grows a little every wave; each enemy also rolls its own pace.
export const WAVE_SPEED_GROWTH = 0.04; // x(1 + (wave - 1) * 0.04)
export const SPEED_JITTER_MIN = 0.9;
export const SPEED_JITTER_MAX = 1.1;

// Waves: composition and the spawn trickle.
export const WAVES = {
  clearBonus: 100,       // bonus per wave number on a clear (100 * wave)
  bannerTime: 3,         // seconds the WAVE CLEAR banner shows
  spawnIntervalBase: 1.0,
  spawnIntervalStep: 0.07,
  spawnIntervalMin: 0.35,
  minSpawnDist: 230,     // a spawn is never closer than this to the player
};

// Pickups: drift, get magnetised close to the player, fade out at the end.
export const PICKUPS = {
  magnetDist: 110,
  life: 9,          // seconds before one vanishes
  blinkBelow: 3,    // seconds of life left when it starts blinking
  driftSpeed: 26,
  // Drop chances, rolled independently per type when an enemy dies.
  drops: {
    mite:    { orb: 0,    heart: 0.02, aegis: 0.02 },
    wasp:    { orb: 0.05, heart: 0,    aegis: 0 },
    bulwark: { orb: 0.45, heart: 0.20, aegis: 0.25 },
  },
  orbScore: 50,
};

export const HIT_SHAKE = 12;   // screen shake on taking a hit
export const BEST_KEY = 'emberline-best';

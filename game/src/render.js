// Drawing for EMBERLINE: the arena, the glow sprites, the HUD and the
// title / pause / game-over screens. All art is drawn in code — canvas
// sprites pre-rendered once with a glow, no image files anywhere.
//
// The logical field is 960x600; the renderer scales it to fit the window
// and letterboxes the rest. main.js converts mouse coordinates back through
// toField().

import { FIELD_W, FIELD_H, PICKUPS } from './config.js';
import { mulberry32 } from './random.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// A glow sprite: draw `draw` centred on a square canvas with a soft halo.
function sprite(size, glow, draw) {
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  ctx.translate(size / 2, size / 2);
  ctx.shadowColor = glow;
  ctx.shadowBlur = size * 0.28;
  draw(ctx, size);
  return c;
}

function flameSprite() {
  return sprite(72, '#ff7a00', (ctx) => {
    const g = ctx.createRadialGradient(0, 4, 2, 0, 0, 26);
    g.addColorStop(0, '#fff7cc');
    g.addColorStop(0.45, '#ffb400');
    g.addColorStop(1, '#ff5a00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.bezierCurveTo(14, -8, 18, 4, 12, 14);
    ctx.bezierCurveTo(6, 22, -6, 22, -12, 14);
    ctx.bezierCurveTo(-18, 4, -14, -8, 0, -24);
    ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.ellipse(0, 6, 6, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  });
}

function miteSprite() {
  return sprite(64, '#ff6a00', (ctx) => {
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      const r = i % 2 === 0 ? 20 : 13;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe14d';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
  });
}

function waspSprite() {
  return sprite(64, '#ffb400', (ctx) => {
    ctx.fillStyle = '#ffe14d';
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2b00';
    ctx.fillRect(-8, -9, 4, 18);
    ctx.fillRect(0, -9, 4, 18);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.quadraticCurveTo(-14, -20, -22, -14);
    ctx.moveTo(4, -8);
    ctx.quadraticCurveTo(14, -20, 22, -14);
    ctx.stroke();
  });
}

function bulwarkSprite() {
  return sprite(120, '#c81e4a', (ctx) => {
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * 34;
      const y = Math.sin(a) * 34;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7a0f2e';
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff8fa8';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
  });
}

function bulletSprite() {
  return sprite(32, '#ffb400', (ctx) => {
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 12);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, '#ffd23c');
    g.addColorStop(1, 'rgba(255,106,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
  });
}

function heartSprite() {
  return sprite(56, '#ff6b9d', (ctx) => {
    ctx.fillStyle = '#ff6b9d';
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.bezierCurveTo(-16, -2, -12, -16, 0, -8);
    ctx.bezierCurveTo(12, -16, 16, -2, 0, 12);
    ctx.fill();
  });
}

function orbSprite() {
  return sprite(56, '#7df9ff', (ctx) => {
    const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, 14);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.5, '#7df9ff');
    g.addColorStop(1, '#1899c2');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
  });
}

function aegisSprite() {
  return sprite(56, '#8ef7ff', (ctx) => {
    ctx.strokeStyle = '#8ef7ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(12, -8);
    ctx.lineTo(12, 2);
    ctx.quadraticCurveTo(12, 12, 0, 16);
    ctx.quadraticCurveTo(-12, 12, -12, 2);
    ctx.lineTo(-12, -8);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#8ef7ff';
    ctx.beginPath();
    ctx.arc(0, -1, 4, 0, Math.PI * 2);
    ctx.fill();
  });
}

const SPRITES = {
  player: flameSprite,
  mite: miteSprite,
  wasp: waspSprite,
  bulwark: bulwarkSprite,
  bullet: bulletSprite,
  heart: heartSprite,
  orb: orbSprite,
  aegis: aegisSprite,
};

export class Renderer {
  constructor(canvas, world) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.world = world;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.time = 0;
    this.muted = false;
    this.dpr = 1;
    this.sprites = {};
    for (const [name, make] of Object.entries(SPRITES)) {
      this.sprites[name] = make();
    }
    // The arena backdrop: seeded stars and nebula blobs, fixed for the run.
    const rng = mulberry32(20261201);
    this.stars = [];
    for (let i = 0; i < 110; i += 1) {
      this.stars.push({
        x: rng() * FIELD_W,
        y: rng() * FIELD_H,
        r: 0.6 + rng() * 1.6,
        phase: rng() * Math.PI * 2,
        speed: 0.6 + rng() * 1.8,
      });
    }
    this.blobs = [];
    const blobColors = ['rgba(90,40,160,0.20)', 'rgba(255,90,0,0.10)', 'rgba(20,120,160,0.14)'];
    for (let i = 0; i < 5; i += 1) {
      this.blobs.push({
        x: rng() * FIELD_W,
        y: rng() * FIELD_H,
        r: 140 + rng() * 180,
        color: blobColors[i % blobColors.length],
      });
    }
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.dpr = dpr;
    this.scale = Math.min(w / FIELD_W, h / FIELD_H);
    this.offsetX = (w - FIELD_W * this.scale) / 2;
    this.offsetY = (h - FIELD_H * this.scale) / 2;
  }

  // Canvas CSS pixels -> field coordinates.
  toField(cx, cy) {
    return {
      x: (cx - this.offsetX) / this.scale,
      y: (cy - this.offsetY) / this.scale,
    };
  }

  draw(screen) {
    const ctx = this.ctx;
    const w = this.world;
    this.time += 1 / 60;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = '#07060f';
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
    const shx = w.shake > 0 ? (Math.sin(this.time * 71) * w.shake) / 2 : 0;
    const shy = w.shake > 0 ? (Math.cos(this.time * 59) * w.shake) / 2 : 0;
    ctx.save();
    ctx.translate(this.offsetX + shx * this.scale, this.offsetY + shy * this.scale);
    ctx.scale(this.scale, this.scale);
    this.drawArena(ctx);
    this.drawPickups(ctx);
    this.drawEnemies(ctx);
    this.drawBullets(ctx);
    this.drawPlayer(ctx, screen);
    this.drawParticles(ctx);
    this.drawFloats(ctx);
    this.drawHud(ctx);
    if (w.banner) this.drawBanner(ctx);
    ctx.restore();
    if (screen === 'title') this.drawTitle();
    else if (screen === 'pause') this.drawPause();
    else if (screen === 'over') this.drawGameOver();
  }

  drawArena(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD_H);
    g.addColorStop(0, '#0b0818');
    g.addColorStop(1, '#120a24');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD_W, FIELD_H);
    for (const b of this.blobs) {
      const bg = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
      bg.addColorStop(0, b.color);
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg;
      ctx.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
    }
    for (const s of this.stars) {
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.time * s.speed + s.phase));
      ctx.globalAlpha = tw;
      ctx.fillStyle = '#cfe4ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(120,140,255,0.07)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 60; x < FIELD_W; x += 60) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, FIELD_H);
    }
    for (let y = 60; y < FIELD_H; y += 60) {
      ctx.moveTo(0, y);
      ctx.lineTo(FIELD_W, y);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,150,60,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, FIELD_W - 2, FIELD_H - 2);
  }

  drawPickups(ctx) {
    for (const pk of this.world.pickups) {
      const blink = pk.life < PICKUPS.blinkBelow && Math.floor(this.time * 6) % 2 === 0;
      if (blink) continue;
      const s = this.sprites[pk.kind];
      const size = pk.radius * 2.4;
      ctx.drawImage(s, pk.x - size / 2, pk.y - size / 2, size, size);
    }
  }

  drawEnemies(ctx) {
    for (const e of this.world.enemies) {
      const s = this.sprites[e.kind];
      const size = e.radius * 2.6;
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(Math.atan2(e.vy, e.vx) + Math.PI / 2);
      ctx.drawImage(s, -size / 2, -size / 2, size, size);
      ctx.restore();
      if (e.kind === 'bulwark' && e.hp < e.maxHp) {
        const bw = 44;
        const bx = e.x - bw / 2;
        const by = e.y + e.radius + 6;
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(bx, by, bw, 5);
        ctx.fillStyle = '#ff4d6d';
        ctx.fillRect(bx, by, (bw * e.hp) / e.maxHp, 5);
      }
    }
  }

  drawBullets(ctx) {
    for (const b of this.world.bullets) {
      const s = this.sprites.bullet;
      const size = 26;
      ctx.drawImage(s, b.x - size / 2, b.y - size / 2, size, size);
    }
  }

  drawPlayer(ctx, screen) {
    const w = this.world;
    const p = w.player;
    if (w.over && screen === 'over') return; // the ember is gone
    if (p.invulnerable > 0 && Math.floor(this.time * 12) % 2 === 0) return; // blink
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle + Math.PI / 2);
    const size = 64;
    ctx.drawImage(this.sprites.player, -size / 2, -size / 2, size, size);
    ctx.restore();
    if (p.shield > 0) {
      ctx.strokeStyle = 'rgba(142,247,255,0.9)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 10, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawParticles(ctx) {
    for (const pt of this.world.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawFloats(ctx) {
    ctx.textAlign = 'center';
    for (const f of this.world.floats) {
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.font = `bold ${f.size}px "Courier New", monospace`;
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  drawHud(ctx) {
    const w = this.world;
    const p = w.player;
    ctx.textBaseline = 'alphabetic';
    // Lives: hearts top-left, with the label.
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillStyle = '#ff8fa8';
    ctx.fillText('LIVES', 18, 30);
    for (let i = 0; i < p.lives; i += 1) {
      const s = this.sprites.heart;
      ctx.drawImage(s, 70 + i * 26, 12, 26, 26);
    }
    // Score: big, top-centre, zero-padded.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9fb4ff';
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillText('SCORE', FIELD_W / 2, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px "Courier New", monospace';
    ctx.fillText(String(w.score).padStart(6, '0'), FIELD_W / 2, 58);
    // Combo under the score, with its decay bar.
    if (w.multiplier > 1) {
      ctx.fillStyle = '#ffd23c';
      ctx.font = 'bold 18px "Courier New", monospace';
      ctx.fillText(`COMBO x${w.multiplier.toFixed(1)}`, FIELD_W / 2, 84);
      const bw = 120;
      ctx.fillStyle = 'rgba(255,210,60,0.25)';
      ctx.fillRect(FIELD_W / 2 - bw / 2, 90, bw, 5);
      ctx.fillStyle = '#ffd23c';
      ctx.fillRect(FIELD_W / 2 - bw / 2, 90, bw * (w.comboTimer / 2.5), 5);
    }
    // Wave top-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#9fb4ff';
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillText('WAVE', FIELD_W - 18, 30);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px "Courier New", monospace';
    ctx.fillText(String(w.wave), FIELD_W - 18, 58);
    ctx.fillStyle = '#ff9a3c';
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillText(`${w.hostilesLeft} HOSTILES LEFT`, FIELD_W - 18, 80);
    // Best + mute state in the bottom corners.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = 'bold 12px "Courier New", monospace';
    ctx.fillText(`BEST ${w.best}`, 18, FIELD_H - 16);
    ctx.textAlign = 'right';
    ctx.fillText(this.muted ? 'MUTED — M FOR SOUND' : 'M — MUTE', FIELD_W - 18, FIELD_H - 16);
  }

  drawBanner(ctx) {
    const b = this.world.banner;
    if (!b) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, b.t);
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px "Courier New", monospace';
    ctx.fillStyle = '#ffd23c';
    ctx.shadowColor = '#ff6a00';
    ctx.shadowBlur = 18;
    ctx.fillText(b.text, FIELD_W / 2, FIELD_H / 2 - 40);
    ctx.restore();
  }

  overlay() {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = 'rgba(5,4,12,0.72)';
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
  }

  drawTitle() {
    this.overlay();
    const ctx = this.ctx;
    const cx = window.innerWidth / 2;
    ctx.textAlign = 'center';
    ctx.shadowColor = '#ff6a00';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#ffb400';
    ctx.font = 'bold 64px "Courier New", monospace';
    ctx.fillText('EMBERLINE', cx, 190);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ff8fa8';
    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.fillText('HOLD THE LINE AGAINST THE CINDER SWARM', cx, 232);
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px "Courier New", monospace';
    ctx.fillText('WASD / ARROWS — MOVE      MOUSE — AIM', cx, 300);
    ctx.fillText('CLICK / SPACE — FIRE      P — PAUSE      M — MUTE', cx, 328);
    ctx.fillStyle = '#ffd23c';
    ctx.font = 'bold 15px "Courier New", monospace';
    ctx.fillText('MITES DRIFT  ·  WASPS ZIGZAG  ·  BULWARKS SPLIT — KILL CLOSE FOR DOUBLE', cx, 372);
    const w = this.world;
    if (w.best > 0) {
      ctx.fillStyle = '#9fb4ff';
      ctx.font = 'bold 16px "Courier New", monospace';
      ctx.fillText(`BEST ${w.best}`, cx, 412);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px "Courier New", monospace';
    ctx.fillText('CLICK OR PRESS ENTER TO PLAY', cx, 470);
  }

  drawPause() {
    this.overlay();
    const ctx = this.ctx;
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px "Courier New", monospace';
    ctx.fillText('PAUSED', cx, cy - 10);
    ctx.fillStyle = '#9fb4ff';
    ctx.font = '16px "Courier New", monospace';
    ctx.fillText('P / ESC TO RESUME', cx, cy + 30);
  }

  drawGameOver() {
    this.overlay();
    const ctx = this.ctx;
    const w = this.world;
    const cx = window.innerWidth / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5b5b';
    ctx.shadowColor = '#c81e4a';
    ctx.shadowBlur = 20;
    ctx.font = 'bold 52px "Courier New", monospace';
    ctx.fillText('GAME OVER', cx, 210);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px "Courier New", monospace';
    ctx.fillText(`FINAL SCORE ${w.score}`, cx, 272);
    ctx.fillStyle = '#9fb4ff';
    ctx.font = '20px "Courier New", monospace';
    ctx.fillText(`WAVE ${w.wave}      ${w.kills} KILLS`, cx, 312);
    ctx.fillText(`BEST ${w.best}`, cx, 344);
    if (w.newBest) {
      ctx.fillStyle = '#ffd23c';
      ctx.font = 'bold 24px "Courier New", monospace';
      ctx.fillText('NEW BEST!', cx, 388);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.fillText('PRESS R OR ENTER', cx, 448);
  }
}

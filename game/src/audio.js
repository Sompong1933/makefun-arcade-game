// Synthesised sound effects for EMBERLINE. No audio files: every sound is
// built from oscillators and a short noise buffer with WebAudio at run time.
// The context is created lazily on the first user gesture (browsers block
// audio before one), everything is guarded so a missing AudioContext can
// never break the game, and M toggles mute.

export class AudioSys {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this._noise = null;
  }

  // Create the context on demand; safe to call before any gesture.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.35;
      this.master.connect(this.ctx.destination);
      const len = Math.floor(this.ctx.sampleRate * 0.25);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      this._noise = buf;
    } catch {
      this.ctx = null;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.35;
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
      }
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch { /* sound must never break the game */ }
  }

  _burst(dur, vol, filterFreq) {
    if (!this.ctx || this.muted || !this._noise) return;
    try {
      const t0 = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this._noise;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    } catch { /* sound must never break the game */ }
  }

  // One short blip per bolt; quiet on purpose, it fires a lot.
  shoot() { this._tone(880, 0.07, 'square', 0.08, 440); }

  // An enemy bursting: a low thump plus a noise pop.
  boom() {
    this._tone(180, 0.18, 'sine', 0.25, 50);
    this._burst(0.12, 0.18, 1200);
  }

  // The player taking a hit: a harsh downward saw.
  hurt() { this._tone(220, 0.3, 'sawtooth', 0.3, 55); }

  // A pickup: two rising notes.
  pickup() {
    this._tone(660, 0.09, 'sine', 0.2);
    setTimeout(() => this._tone(990, 0.12, 'sine', 0.2), 70);
  }

  // A heart: a warm major third.
  heart() {
    this._tone(523, 0.14, 'triangle', 0.25);
    setTimeout(() => this._tone(659, 0.18, 'triangle', 0.25), 90);
  }

  // The wave-clear horn: a bright rising call.
  waveHorn() {
    this._tone(392, 0.16, 'triangle', 0.25);
    setTimeout(() => this._tone(523, 0.16, 'triangle', 0.25), 130);
    setTimeout(() => this._tone(784, 0.28, 'triangle', 0.28), 260);
  }

  // Game over: three slow falling notes.
  gameOver() {
    this._tone(330, 0.3, 'triangle', 0.28, 220);
    setTimeout(() => this._tone(262, 0.3, 'triangle', 0.28, 175), 240);
    setTimeout(() => this._tone(196, 0.55, 'triangle', 0.3, 110), 480);
  }
}

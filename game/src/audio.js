// Emberfall Foundry — audio.js
// One job: small synthesized sounds, no audio files. A WebAudio helper that
// stays silent until the player first interacts, then gives paints a soft
// tick, burns a crackle, and a solved trial a little chime.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastTick = 0;
    this.crackleTimer = null;
  }

  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur, type, gain, when = 0) {
    const ctx = this.ensure();
    if (!ctx || !this.enabled) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  // A short filtered-noise burst, used for painting and crackles.
  noise(dur, gain, filterFreq) {
    const ctx = this.ensure();
    if (!ctx || !this.enabled) return;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start();
  }

  tick() {
    const now = performance.now();
    if (now - this.lastTick < 70) return;
    this.lastTick = now;
    this.noise(0.05, 0.08, 2400);
  }

  crackle() {
    this.noise(0.09, 0.12, 900);
  }

  splash() {
    this.noise(0.16, 0.1, 1200);
  }

  boom() {
    this.tone(70, 0.5, 'sine', 0.3);
    this.noise(0.4, 0.25, 300);
  }

  chime() {
    this.tone(523, 0.18, 'triangle', 0.16);
    this.tone(659, 0.18, 'triangle', 0.16, 0.12);
    this.tone(784, 0.34, 'triangle', 0.18, 0.24);
  }
}

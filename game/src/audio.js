// audio.js — pitched Web Audio synthesis. No samples, no network.
// Finds climb a pentatonic ladder with the streak; misses thud; hints
// shimmer; level clear plays a small fanfare over a soft pad.

const LADDER = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }
  toggleMute() { this.muted = !this.muted; return this.muted; }
  tone(freq, dur = 0.18, type = 'sine', vol = 0.22, delay = 0, slideTo = null) {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  click() { this.tone(740, 0.07, 'triangle', 0.12); }
  hover() { this.tone(980, 0.04, 'sine', 0.04); }
  found(streak = 0) {
    const base = LADDER[Math.min(streak, LADDER.length - 1)];
    this.tone(base, 0.22, 'sine', 0.26);
    this.tone(base * 1.5, 0.28, 'sine', 0.18, 0.05);
    this.tone(base * 2, 0.34, 'triangle', 0.1, 0.1);
  }
  miss() { this.tone(150, 0.22, 'sawtooth', 0.1, 0, 90); this.tone(75, 0.26, 'sine', 0.16); }
  hint() { [1567.98, 2093.0, 2637.02].forEach((f, i) => this.tone(f, 0.3, 'sine', 0.1, i * 0.07)); }
  tick() { this.tone(1180, 0.05, 'square', 0.05); }
  clear() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.42, 'triangle', 0.22, i * 0.11));
    this.tone(1318.51, 0.7, 'sine', 0.16, 0.48);
  }
  fail() { [392, 329.63, 261.63].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.18, i * 0.16)); }
  unlock() { this.tone(880, 0.16, 'sine', 0.16); this.tone(1318.51, 0.3, 'sine', 0.16, 0.09); }
}

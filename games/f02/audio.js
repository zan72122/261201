// Warm, storybook Web Audio API toy-orchestra & foley synthesizer
(function (global) {
  'use strict';

  const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
  const XYLOPHONE = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5];

  class ToyAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.master = null;
      this.unlocked = false;
    }

    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.42;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.unlocked = true;
      return this.ctx;
    }

    setMuted(m) {
      this.muted = !!m;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.03);
      }
    }

    tone({ freq = 523, endFreq = null, type = 'sine', duration = 0.24, gain = 0.28, delay = 0, attack = 0.012 }) {
      const ctx = this.ensure();
      if (!ctx) return;
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t + duration);
      }
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    }

    noiseBurst({ duration = 0.14, gain = 0.12, filterFreq = 1200, q = 1.2, delay = 0 }) {
      const ctx = this.ensure();
      if (!ctx) return;
      const t = ctx.currentTime + delay;
      const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.45));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(filterFreq, t);
      filt.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      src.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      src.start(t);
    }

    tap(idx = 0) {
      const f = PENTA[Math.abs(idx) % PENTA.length];
      this.tone({ freq: f, endFreq: f * 1.03, type: 'triangle', duration: 0.22, gain: 0.25 });
      this.tone({ freq: f * 2, type: 'sine', duration: 0.14, gain: 0.09, delay: 0.01 });
    }

    tasselBell() {
      this.tone({ freq: 1174.66, type: 'sine', duration: 0.45, gain: 0.24 });
      this.tone({ freq: 1567.98, type: 'sine', duration: 0.42, gain: 0.16, delay: 0.05 });
      this.tone({ freq: 2349.32, type: 'sine', duration: 0.35, gain: 0.08, delay: 0.08 });
    }

    tasselTick(ratio) {
      const f = 440 + ratio * 460;
      this.tone({ freq: f, endFreq: f * 1.08, type: 'sine', duration: 0.08, gain: 0.12 });
    }

    flip(toSideB) {
      const notes = toSideB ? [523.25, 659.25, 783.99, 1046.5, 1318.51] : [1318.51, 1046.5, 783.99, 659.25, 523.25];
      notes.forEach((f, i) => {
        this.tone({ freq: f, type: 'sine', duration: 0.36, gain: 0.18, delay: i * 0.055 });
        this.tone({ freq: f * 1.5, type: 'triangle', duration: 0.2, gain: 0.06, delay: i * 0.055 + 0.01 });
      });
      this.noiseBurst({ duration: 0.35, gain: 0.09, filterFreq: toSideB ? 900 : 1400, q: 0.8, delay: 0.04 });
      this.tone({ freq: toSideB ? 392 : 523.25, endFreq: toSideB ? 523.25 : 659.25, type: 'triangle', duration: 0.28, gain: 0.2, delay: 0.44 });
    }

    rain() {
      for (let i = 0; i < 4; i++) {
        const f = 780 + Math.random() * 680;
        this.tone({ freq: f, endFreq: f * 1.32, type: 'sine', duration: 0.11, gain: 0.14, delay: i * 0.065 });
      }
    }

    munch() {
      this.noiseBurst({ duration: 0.09, gain: 0.16, filterFreq: 1800, q: 1.5, delay: 0 });
      this.noiseBurst({ duration: 0.09, gain: 0.16, filterFreq: 2100, q: 1.5, delay: 0.13 });
      this.tone({ freq: 587.33, endFreq: 880, type: 'triangle', duration: 0.22, gain: 0.22, delay: 0.22 });
      this.tone({ freq: 1046.5, type: 'sine', duration: 0.3, gain: 0.18, delay: 0.3 });
    }

    scoop(level) {
      const f = 360 + level * 110;
      this.tone({ freq: f * 0.72, endFreq: f * 1.25, type: 'sine', duration: 0.18, gain: 0.28 });
      this.tone({ freq: f * 1.5, type: 'triangle', duration: 0.2, gain: 0.14, delay: 0.07 });
    }

    knock() {
      this.tone({ freq: 290, endFreq: 160, type: 'triangle', duration: 0.08, gain: 0.28, delay: 0 });
      this.tone({ freq: 330, endFreq: 180, type: 'triangle', duration: 0.08, gain: 0.26, delay: 0.11 });
      [1046.5, 1318.5, 1568].forEach((f, i) => {
        this.tone({ freq: f, type: 'sine', duration: 0.2, gain: 0.14, delay: 0.2 + i * 0.055 });
      });
    }

    musicBox() {
      const notes = [1046.5, 1318.51, 1567.98, 2093.0];
      notes.forEach((f, i) => {
        this.tone({ freq: f, type: 'sine', duration: 0.42, gain: 0.14, delay: i * 0.075 });
      });
    }

    boing(pitch = 1) {
      const ctx = this.ensure();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(190 * pitch, t);
      osc.frequency.exponentialRampToValueAtTime(340 * pitch, t + 0.35);
      lfo.frequency.value = 18;
      lfoGain.gain.value = 34 * pitch;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.28, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      lfo.start(t);
      osc.stop(t + 0.44);
      lfo.stop(t + 0.44);
    }

    pour() {
      for (let i = 0; i < 6; i++) {
        const f = 420 + i * 75 + Math.random() * 40;
        this.tone({ freq: f, endFreq: f * 1.28, type: 'sine', duration: 0.11, gain: 0.16, delay: i * 0.055 });
      }
    }

    flame(level) {
      const f = 660 + level * 140;
      this.noiseBurst({ duration: 0.1, gain: 0.1, filterFreq: 2400, q: 1.0 });
      this.tone({ freq: f, endFreq: f * 1.4, type: 'sine', duration: 0.25, gain: 0.2 });
    }

    bell() {
      const base = 587.33;
      this.tone({ freq: base, type: 'sine', duration: 0.9, gain: 0.24 });
      this.tone({ freq: base * 2.0, type: 'sine', duration: 0.65, gain: 0.13, delay: 0.01 });
      this.tone({ freq: base * 3.01, type: 'sine', duration: 0.45, gain: 0.07, delay: 0.015 });
    }

    trumpet() {
      this.tone({ freq: 340, endFreq: 680, type: 'triangle', duration: 0.28, gain: 0.26 });
      this.tone({ freq: 680, endFreq: 860, type: 'sine', duration: 0.2, gain: 0.18, delay: 0.14 });
      for (let i = 0; i < 3; i++) {
        this.tone({ freq: 880 + i * 180, endFreq: 1120 + i * 210, type: 'sine', duration: 0.1, gain: 0.13, delay: 0.22 + i * 0.06 });
      }
    }

    pop(level = 1) {
      const count = 2 + Math.min(3, level);
      for (let i = 0; i < count; i++) {
        const d = i * 0.07;
        const f = 320 + Math.random() * 260 + level * 60;
        this.tone({ freq: f * 0.6, endFreq: f * 1.7, type: 'sine', duration: 0.075, gain: 0.25, delay: d });
        this.noiseBurst({ duration: 0.05, gain: 0.12, filterFreq: 1900, q: 1.4, delay: d });
      }
    }

    drum() {
      this.tone({ freq: 170, endFreq: 72, type: 'sine', duration: 0.24, gain: 0.36 });
      this.tone({ freq: 260, endFreq: 120, type: 'triangle', duration: 0.12, gain: 0.18 });
      this.noiseBurst({ duration: 0.06, gain: 0.1, filterFreq: 900, q: 1.0 });
    }

    poof() {
      this.noiseBurst({ duration: 0.18, gain: 0.15, filterFreq: 1100, q: 0.7 });
      this.tone({ freq: 523.25, endFreq: 1046.5, type: 'sine', duration: 0.25, gain: 0.2, delay: 0.04 });
      this.tone({ freq: 1318.5, type: 'triangle', duration: 0.24, gain: 0.14, delay: 0.12 });
    }

    spin() {
      const notes = [587.33, 783.99, 987.77, 1174.66, 1567.98];
      notes.forEach((f, i) => {
        this.tone({ freq: f, type: 'triangle', duration: 0.16, gain: 0.14, delay: i * 0.045 });
      });
    }

    xylophone(idx) {
      const f = XYLOPHONE[Math.abs(idx) % XYLOPHONE.length];
      this.tone({ freq: f, type: 'sine', duration: 0.36, gain: 0.26 });
      this.tone({ freq: f * 3, type: 'sine', duration: 0.12, gain: 0.06 });
    }

    hopIn() {
      this.tone({ freq: 440, endFreq: 660, type: 'sine', duration: 0.15, gain: 0.24 });
      this.tone({ freq: 659.25, endFreq: 880, type: 'triangle', duration: 0.22, gain: 0.22, delay: 0.09 });
    }

    miracle() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      notes.forEach((f, i) => {
        this.tone({ freq: f, type: 'sine', duration: 0.5, gain: 0.22, delay: i * 0.07 });
        this.tone({ freq: f * 2, type: 'sine', duration: 0.3, gain: 0.08, delay: i * 0.07 + 0.02 });
      });
    }

    celebration() {
      const melody = [
        [523.25, 0.00], [659.25, 0.11], [783.99, 0.22], [1046.5, 0.34],
        [880.00, 0.50], [1046.5, 0.62], [1318.51, 0.74], [1567.98, 0.90]
      ];
      melody.forEach(([f, d]) => {
        this.tone({ freq: f, type: 'triangle', duration: 0.45, gain: 0.22, delay: d });
        this.tone({ freq: f * 2, type: 'sine', duration: 0.32, gain: 0.09, delay: d + 0.02 });
      });
    }

    worldSwitch() {
      this.noiseBurst({ duration: 0.18, gain: 0.08, filterFreq: 1300, q: 0.9 });
      this.tone({ freq: 523.25, type: 'sine', duration: 0.25, gain: 0.18, delay: 0.02 });
      this.tone({ freq: 783.99, type: 'sine', duration: 0.28, gain: 0.18, delay: 0.09 });
    }

    chargeSpark(ratio = 0.5) {
      const f = 620 + ratio * 520;
      this.tone({ freq: f, endFreq: f * 1.15, type: 'sine', duration: 0.12, gain: 0.09 });
    }

    chargeReady() {
      [783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
        this.tone({ freq: f, type: 'sine', duration: 0.34, gain: 0.18, delay: i * 0.065 });
      });
    }

    wonderLaunch() {
      // Kaleidoscope rising spin fanfare -> joyful PON! chord
      const sweep = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];
      sweep.forEach((f, i) => {
        this.tone({ freq: f, type: 'triangle', duration: 0.32, gain: 0.16, delay: i * 0.065 });
        this.tone({ freq: f * 2, type: 'sine', duration: 0.22, gain: 0.07, delay: i * 0.065 + 0.015 });
      });
      this.noiseBurst({ duration: 0.65, gain: 0.12, filterFreq: 1350, q: 0.7, delay: 0.15 });
      // Grand landing rainbow chord!
      [523.25, 659.25, 783.99, 1046.5, 1567.98].forEach((f, i) => {
        this.tone({ freq: f, type: 'sine', duration: 0.95, gain: 0.18, delay: 0.76 + i * 0.025 });
      });
    }

    wonderExit() {
      [1046.5, 783.99, 659.25, 523.25].forEach((f, i) => {
        this.tone({ freq: f, type: 'sine', duration: 0.28, gain: 0.16, delay: i * 0.055 });
      });
    }

    ribbonNote(idx = 0) {
      const f = PENTA[Math.abs(idx) % PENTA.length];
      this.tone({ freq: f, type: 'sine', duration: 0.28, gain: 0.11 });
      this.tone({ freq: f * 2, type: 'sine', duration: 0.16, gain: 0.04, delay: 0.01 });
    }

    somersault() {
      this.tone({ freq: 440, endFreq: 987.77, type: 'sine', duration: 0.22, gain: 0.22 });
      this.tone({ freq: 987.77, endFreq: 659.25, type: 'triangle', duration: 0.2, gain: 0.16, delay: 0.14 });
    }

    sunMoonBoom() {
      const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      chord.forEach((f, i) => {
        this.tone({ freq: f, type: 'triangle', duration: 0.62, gain: 0.19, delay: i * 0.04 });
        this.tone({ freq: f * 2, type: 'sine', duration: 0.36, gain: 0.07, delay: i * 0.04 + 0.02 });
      });
    }
  }

  global.ToyAudio = ToyAudio;
})(window);

// Realistic physical Web Audio API foley synthesizer (wood, glass, water, bubbles, popcorn, wind, animals)
(function (global) {
  'use strict';

  class FoleyAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.master = null;
      this.lastCollisionTime = 0;
    }

    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.45;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(m) {
      this.muted = !!m;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.45, this.ctx.currentTime, 0.03);
      }
    }

    tone({ freq = 440, endFreq = null, type = 'sine', duration = 0.14, gain = 0.2, delay = 0, attack = 0.005 }) {
      const ctx = this.ensure();
      if (!ctx) return;
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), t + duration);
      }
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    }

    noise({ duration = 0.12, gain = 0.15, filterType = 'bandpass', freq = 1200, endFreq = null, q = 1.4, delay = 0, attack = 0.008 }) {
      const ctx = this.ensure();
      if (!ctx) return;
      const t = ctx.currentTime + delay;
      const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = filterType;
      filt.frequency.setValueAtTime(freq, t);
      if (endFreq !== null) {
        filt.frequency.exponentialRampToValueAtTime(Math.max(60, endFreq), t + duration);
      }
      filt.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      src.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      src.start(t);
      src.stop(t + duration + 0.02);
    }

    canCollide() {
      const now = performance.now();
      if (now - this.lastCollisionTime < 42) return false;
      this.lastCollisionTime = now;
      return true;
    }

    woodClack(strength = 0.6) {
      if (!this.canCollide()) return;
      const s = Math.min(1, Math.max(0.15, strength));
      const base = 240 + Math.random() * 110;
      this.tone({ freq: base, endFreq: base * 0.65, type: 'triangle', duration: 0.065, gain: 0.24 * s, attack: 0.002 });
      this.noise({ duration: 0.035, gain: 0.14 * s, freq: 950, q: 2.2, attack: 0.002 });
    }

    glassClink(strength = 0.6) {
      if (!this.canCollide()) return;
      const s = Math.min(1, Math.max(0.15, strength));
      const f = 1950 + Math.random() * 750;
      this.tone({ freq: f, type: 'sine', duration: 0.14, gain: 0.14 * s, attack: 0.002 });
      this.tone({ freq: f * 1.48, type: 'sine', duration: 0.09, gain: 0.07 * s, attack: 0.002 });
    }

    metalTap() {
      this.tone({ freq: 520, endFreq: 490, type: 'triangle', duration: 0.12, gain: 0.18, attack: 0.002 });
      this.tone({ freq: 1180, type: 'sine', duration: 0.16, gain: 0.09, attack: 0.002 });
    }

    rubberBounce(strength = 0.7) {
      const s = Math.min(1, Math.max(0.2, strength));
      this.tone({ freq: 145 + Math.random() * 25, endFreq: 88, type: 'sine', duration: 0.15, gain: 0.3 * s, attack: 0.004 });
      this.tone({ freq: 240, endFreq: 160, type: 'triangle', duration: 0.07, gain: 0.12 * s, attack: 0.003 });
    }

    popcornPop(count = 1) {
      for (let i = 0; i < count; i++) {
        const d = i * (0.045 + Math.random() * 0.04);
        const f = 320 + Math.random() * 290;
        this.tone({ freq: f * 0.62, endFreq: f * 1.65, type: 'sine', duration: 0.05, gain: 0.24, delay: d, attack: 0.002 });
        this.noise({ duration: 0.032, gain: 0.18, freq: 1700 + Math.random() * 900, q: 1.5, delay: d, attack: 0.002 });
      }
    }

    lidRattle() {
      for (let i = 0; i < 4; i++) {
        this.tone({ freq: 1450 + (i % 2) * 320, type: 'sine', duration: 0.055, gain: 0.09, delay: i * 0.055, attack: 0.002 });
        this.noise({ duration: 0.03, gain: 0.07, freq: 2600, q: 2.5, delay: i * 0.055, attack: 0.002 });
      }
    }

    waterPour() {
      this.noise({ duration: 0.42, gain: 0.12, filterType: 'bandpass', freq: 1150, endFreq: 1650, q: 1.8, attack: 0.04 });
      for (let i = 0; i < 5; i++) {
        const f = 480 + i * 75 + Math.random() * 90;
        this.tone({ freq: f * 0.85, endFreq: f * 1.28, type: 'sine', duration: 0.075, gain: 0.1, delay: i * 0.06 });
      }
    }

    waterSplash(size = 0.7) {
      this.noise({ duration: 0.22, gain: 0.16 * size, filterType: 'bandpass', freq: 1350, endFreq: 680, q: 1.0, attack: 0.008 });
      this.tone({ freq: 340, endFreq: 560, type: 'sine', duration: 0.08, gain: 0.11 * size, delay: 0.02 });
    }

    soapPump() {
      this.noise({ duration: 0.11, gain: 0.14, freq: 880, endFreq: 1450, q: 1.6, attack: 0.01 });
      this.tone({ freq: 260, endFreq: 420, type: 'sine', duration: 0.09, gain: 0.14 });
    }

    bubblePop(radius = 20) {
      const f = Math.max(420, 1280 - radius * 16 + (Math.random() - 0.5) * 140);
      this.tone({ freq: f * 0.75, endFreq: f * 1.45, type: 'sine', duration: 0.048, gain: 0.19, attack: 0.002 });
    }

    spongeSquish() {
      this.noise({ duration: 0.16, gain: 0.13, freq: 920, endFreq: 1700, q: 2.0, attack: 0.02 });
    }

    duckSqueak() {
      this.tone({ freq: 860, endFreq: 1180, type: 'triangle', duration: 0.11, gain: 0.18, attack: 0.008 });
      this.tone({ freq: 1120, endFreq: 760, type: 'triangle', duration: 0.1, gain: 0.14, delay: 0.09, attack: 0.005 });
    }

    catPurr() {
      // Gentle natural cat chirp-trill ("prrrt!")
      const ctx = this.ensure();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, t);
      osc.frequency.exponentialRampToValueAtTime(520, t + 0.24);
      lfo.frequency.value = 26;
      lfoG.gain.value = 28;
      lfo.connect(lfoG);
      lfoG.connect(osc.frequency);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      lfo.start(t);
      osc.stop(t + 0.36);
      lfo.stop(t + 0.36);
    }

    birdChirp() {
      // Natural sparrow "chun-chun!"
      [0, 0.14].forEach(d => {
        this.tone({ freq: 2400, endFreq: 3350, type: 'sine', duration: 0.06, gain: 0.12, delay: d, attack: 0.004 });
        this.tone({ freq: 3250, endFreq: 2150, type: 'sine', duration: 0.055, gain: 0.1, delay: d + 0.05, attack: 0.003 });
      });
    }

    leafRustle() {
      this.noise({ duration: 0.18, gain: 0.1, filterType: 'highpass', freq: 1900, q: 0.9, attack: 0.02 });
    }

    windGust(strength = 0.7) {
      this.noise({ duration: 0.85, gain: 0.18 * strength, filterType: 'bandpass', freq: 380, endFreq: 820, q: 1.5, attack: 0.18 });
      this.noise({ duration: 0.65, gain: 0.1 * strength, filterType: 'highpass', freq: 1800, q: 0.8, delay: 0.12, attack: 0.1 });
    }

    pullChain() {
      this.tone({ freq: 2200, type: 'sine', duration: 0.045, gain: 0.12, attack: 0.002 });
      this.tone({ freq: 2850, type: 'sine', duration: 0.05, gain: 0.11, delay: 0.045, attack: 0.002 });
      this.noise({ duration: 0.04, gain: 0.09, freq: 3400, q: 2.0, delay: 0.02, attack: 0.002 });
    }

    flipWhoosh() {
      this.noise({ duration: 0.45, gain: 0.13, filterType: 'bandpass', freq: 320, endFreq: 680, q: 1.1, attack: 0.08 });
      this.tone({ freq: 190, endFreq: 270, type: 'sine', duration: 0.34, gain: 0.08, attack: 0.04 });
    }

    stageSwitch() {
      this.noise({ duration: 0.18, gain: 0.08, freq: 900, q: 1.0, attack: 0.02 });
      this.woodClack(0.45);
    }

    readyAlert() {
      this.tone({ freq: 620, endFreq: 740, type: 'sine', duration: 0.16, gain: 0.14 });
    }

    cakeRise() {
      // Soft baking steam hiss -> gentle rising pillowy swell -> crisp glass lid lift clink!
      this.noise({ duration: 0.9, gain: 0.11, filterType: 'bandpass', freq: 1400, endFreq: 2100, q: 1.5, attack: 0.15 });
      this.tone({ freq: 165, endFreq: 310, type: 'sine', duration: 0.95, gain: 0.18, delay: 0.08, attack: 0.12 });
      this.tone({ freq: 1950, type: 'sine', duration: 0.16, gain: 0.12, delay: 0.48, attack: 0.004 });
      this.tone({ freq: 245, endFreq: 210, type: 'triangle', duration: 0.24, gain: 0.18, delay: 0.92, attack: 0.02 });
    }

    cakeJiggle() {
      this.tone({ freq: 175, endFreq: 135, type: 'sine', duration: 0.18, gain: 0.22, attack: 0.008 });
      this.tone({ freq: 230, endFreq: 185, type: 'triangle', duration: 0.14, gain: 0.1, delay: 0.04 });
    }

    giantBubbleGrow() {
      // Slow resonant ascending stretchy soapy hum -> delicate release shimmer
      this.tone({ freq: 220, endFreq: 510, type: 'sine', duration: 1.15, gain: 0.16, attack: 0.14 });
      this.tone({ freq: 440, endFreq: 760, type: 'sine', duration: 0.85, gain: 0.07, delay: 0.22, attack: 0.12 });
      this.noise({ duration: 0.45, gain: 0.06, filterType: 'bandpass', freq: 1200, endFreq: 1800, q: 2.0, delay: 0.1 });
    }

    giantBubblePop() {
      // ONE deeply satisfying, crisp, resonant big wet PACHIN! + gentle droplet patter
      this.tone({ freq: 340, endFreq: 980, type: 'sine', duration: 0.075, gain: 0.34, attack: 0.002 });
      this.noise({ duration: 0.07, gain: 0.22, filterType: 'bandpass', freq: 1600, q: 1.3, attack: 0.002 });
      for (let i = 0; i < 6; i++) {
        const f = 520 + Math.random() * 480;
        this.tone({ freq: f * 0.85, endFreq: f * 1.25, type: 'sine', duration: 0.07, gain: 0.09, delay: 0.14 + i * 0.055 });
      }
    }

    sunflowerGrow() {
      // Botanical leafy stem stretch -> crisp sunlit petal unfurl -> happy sparrow chirp!
      this.noise({ duration: 0.8, gain: 0.09, filterType: 'bandpass', freq: 950, endFreq: 1750, q: 1.4, attack: 0.12 });
      this.tone({ freq: 240, endFreq: 480, type: 'triangle', duration: 0.9, gain: 0.14, delay: 0.05, attack: 0.14 });
      this.tone({ freq: 523.25, type: 'sine', duration: 0.38, gain: 0.11, delay: 0.88, attack: 0.04 });
      setTimeout(() => this.birdChirp(), 1050);
    }

    waterCanPour() {
      this.noise({ duration: 0.48, gain: 0.11, filterType: 'bandpass', freq: 1550, endFreq: 2100, q: 1.6, attack: 0.05 });
      for (let i = 0; i < 4; i++) {
        this.tone({ freq: 620 + i * 95, endFreq: 760 + i * 95, type: 'sine', duration: 0.07, gain: 0.08, delay: i * 0.07 });
      }
    }
  }

  global.FoleyAudio = FoleyAudio;
})(window);

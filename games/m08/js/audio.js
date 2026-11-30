window.HoshiBeach = window.HoshiBeach || {};

(function (HB) {
  'use strict';

  // Soft, lullaby-like procedural WebAudio soundscape (zero external audio files)
  function SoundEngine() {
    this.ctx = null;
    this.master = null;
    this.surfGain = null;
    this.surfFilter = null;
    this.foamGain = null;
    this.foamFilter = null;
    this.muted = false;
    this.unlocked = false;
    this.lastSandTick = 0;
    this.lastPourTick = 0;
    this.lastChimeTick = 0;
    this.scale = [587.33, 659.25, 739.99, 880.00, 987.77, 1174.66, 1318.51, 1479.98];
  }

  SoundEngine.prototype.unlock = function () {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      // Soft dynamics compressor + gentle master volume so nothing is ever harsh or loud
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 24;
      comp.ratio.value = 6;
      comp.attack.value = 0.01;
      comp.release.value = 0.22;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0.0001 : 0.48;
      master.connect(comp);
      comp.connect(ctx.destination);
      this.master = master;

      this._initSurfAmbience();
      this.unlocked = true;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(function () {});
      }
    } catch (_e) {
      // Audio unavailable (e.g. restricted headless environment)
    }
  };

  SoundEngine.prototype._createNoiseBuffer = function (seconds, pink) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (pink) {
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      } else {
        data[i] = white * 0.25;
      }
    }
    return buf;
  };

  SoundEngine.prototype._initSurfAmbience = function () {
    const ctx = this.ctx;
    const pinkBuf = this._createNoiseBuffer(4.0, true);

    // Deep gentle rolling wave wash
    const surfSrc = ctx.createBufferSource();
    surfSrc.buffer = pinkBuf;
    surfSrc.loop = true;

    const surfFilter = ctx.createBiquadFilter();
    surfFilter.type = 'lowpass';
    surfFilter.frequency.value = 340;
    surfFilter.Q.value = 0.7;

    const surfGain = ctx.createGain();
    surfGain.gain.value = 0.06;

    surfSrc.connect(surfFilter);
    surfFilter.connect(surfGain);
    surfGain.connect(this.master);
    surfSrc.start();

    // Soft receding seafoam fizz
    const foamSrc = ctx.createBufferSource();
    foamSrc.buffer = pinkBuf;
    foamSrc.loop = true;

    const foamFilter = ctx.createBiquadFilter();
    foamFilter.type = 'bandpass';
    foamFilter.frequency.value = 1800;
    foamFilter.Q.value = 1.2;

    const foamGain = ctx.createGain();
    foamGain.gain.value = 0.008;

    foamSrc.connect(foamFilter);
    foamFilter.connect(foamGain);
    foamGain.connect(this.master);
    foamSrc.start();

    this.surfFilter = surfFilter;
    this.surfGain = surfGain;
    this.foamFilter = foamFilter;
    this.foamGain = foamGain;
  };

  SoundEngine.prototype.setMuted = function (muted) {
    this.muted = !!muted;
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(this.muted ? 0.0001 : 0.48, now, 0.08);
    }
  };

  // Smoothly modulate ocean surf volume and timbre to match the visual waves
  SoundEngine.prototype.updateOcean = function (waveSurge, foamAmount) {
    if (!this.unlocked || !this.ctx || !this.surfGain) return;
    const now = this.ctx.currentTime;
    const targetSurf = 0.045 + waveSurge * 0.11;
    const targetFreq = 260 + waveSurge * 380;
    const targetFoam = 0.004 + foamAmount * 0.035;
    this.surfGain.gain.setTargetAtTime(targetSurf, now, 0.25);
    this.surfFilter.frequency.setTargetAtTime(targetFreq, now, 0.25);
    this.foamGain.gain.setTargetAtTime(targetFoam, now, 0.2);
  };

  // Soft crystalline chime helper
  SoundEngine.prototype._playTone = function (freq, duration, volume, type, delay) {
    if (!this.unlocked || this.muted || !this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + (delay || 0);

    const osc = ctx.createOscillator();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.04);
  };

  // Soft tactile sand drag & star-sand scooping sound (rate-limited)
  SoundEngine.prototype.playSandScoop = function (hasStarSand, colorHz) {
    if (!this.unlocked || this.muted || !this.ctx) return;
    const now = performance.now();
    if (now - this.lastSandTick < 95) return;
    this.lastSandTick = now;

    const ctx = this.ctx;
    const t0 = ctx.currentTime;

    // Gentle sandy brush grain
    const dur = 0.07;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) {
      const env = Math.sin((i / ch.length) * Math.PI);
      ch[i] = (Math.random() * 2 - 1) * env * 0.14;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = hasStarSand ? 2600 + Math.random() * 800 : 1200 + Math.random() * 500;
    flt.Q.value = 1.6;

    const g = ctx.createGain();
    g.gain.value = 0.22;
    src.connect(flt);
    flt.connect(g);
    g.connect(this.master);
    src.start(t0);

    // Subtle sparkle micro-note when scooping glowing star-sand
    if (hasStarSand) {
      const baseHz = colorHz || this.scale[Math.floor(Math.random() * this.scale.length)];
      this._playTone(baseHz * (1 + (Math.random() - 0.5) * 0.015), 0.26, 0.055, 'sine', 0);
    }
  };

  // Cascading star-sand pouring into a glass bottle
  SoundEngine.prototype.playSandPour = function (layerIndex, colorHz) {
    if (!this.unlocked || this.muted || !this.ctx) return;
    const now = performance.now();
    if (now - this.lastPourTick < 110) return;
    this.lastPourTick = now;

    const pitchScale = 0.92 + layerIndex * 0.075;
    const base = (colorHz || 659.25) * pitchScale;
    this._playTone(base, 0.36, 0.10, 'sine', 0);
    this._playTone(base * 1.5, 0.24, 0.045, 'triangle', 0.045);
    this._playTone(base * 2.0, 0.18, 0.025, 'sine', 0.09);
  };

  // Placing an empty glass bottle onto the sand
  SoundEngine.prototype.playBottlePlace = function () {
    if (!this.unlocked || this.muted || !this.ctx) return;
    this._playTone(440, 0.22, 0.11, 'sine', 0);
    this._playTone(880, 0.18, 0.045, 'triangle', 0.02);
    this._playTone(659.25, 0.28, 0.07, 'sine', 0.07);
  };

  // Popping the cork into a completed bottle + celebratory lullaby chord
  SoundEngine.prototype.playCorkPop = function (chordFreqs) {
    if (!this.unlocked || this.muted || !this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime;

    // Warm hollow wooden "plop!"
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, t0);
    osc.frequency.exponentialRampToValueAtTime(520, t0 + 0.065);
    osc.frequency.exponentialRampToValueAtTime(310, t0 + 0.13);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(0.18, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + 0.18);

    // Gentle arpeggio chime reflecting the bottle's layered colors
    const notes = (chordFreqs && chordFreqs.length) ? chordFreqs : [587.33, 739.99, 880, 1174.66];
    for (let i = 0; i < Math.min(4, notes.length); i++) {
      this._playTone(notes[i], 0.72, 0.085, 'sine', 0.11 + i * 0.085);
      this._playTone(notes[i] * 2, 0.35, 0.024, 'triangle', 0.12 + i * 0.085);
    }
  };

  // Tapping a bottle to shimmer and ring like a glass harp
  SoundEngine.prototype.playBottleTap = function (freq, glowMode) {
    if (!this.unlocked || this.muted || !this.ctx) return;
    const now = performance.now();
    if (now - this.lastChimeTick < 70) return;
    this.lastChimeTick = now;

    const f = freq || 739.99;
    this._playTone(f, 0.85, 0.11, 'sine', 0);
    this._playTone(f * 2.0, 0.55, 0.032, 'sine', 0.02);
    if (glowMode > 0) {
      this._playTone(f * 1.25, 0.6, 0.045, 'triangle', 0.08);
    }
  };

  // Shell clink / pearl / gem chime
  SoundEngine.prototype.playShellClink = function (bright) {
    if (!this.unlocked || this.muted || !this.ctx) return;
    const base = bright ? 1046.5 : 830.6;
    this._playTone(base, 0.30, 0.09, 'triangle', 0);
    this._playTone(base * 1.48, 0.22, 0.05, 'sine', 0.03);
  };

  // Character emotional voice cues (purely musical/tactile, cute & soft)
  SoundEngine.prototype.playCrabEmotion = function (emotion) {
    if (!this.unlocked || this.muted || !this.ctx) return;
    if (emotion === 'happy') {
      this._playTone(659.25, 0.16, 0.08, 'triangle', 0);
      this._playTone(880.0, 0.18, 0.08, 'triangle', 0.09);
      this._playTone(1174.66, 0.28, 0.075, 'sine', 0.18);
    } else if (emotion === 'grumpy') {
      // Playful tiny crab claw snip-snip
      this._playTone(360, 0.08, 0.09, 'triangle', 0);
      this._playTone(290, 0.09, 0.09, 'triangle', 0.10);
    } else if (emotion === 'scared') {
      this._playTone(620, 0.10, 0.07, 'sine', 0);
      this._playTone(460, 0.13, 0.07, 'sine', 0.07);
    } else if (emotion === 'shy') {
      // Soft hermit shell tuck "bloop"
      const ctx = this.ctx;
      const t0 = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, t0);
      osc.frequency.exponentialRampToValueAtTime(280, t0 + 0.12);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.09, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.15);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + 0.17);
    }
  };

  // Shooting star fairy shimmer
  SoundEngine.prototype.playShootingStar = function () {
    if (!this.unlocked || this.muted || !this.ctx) return;
    const notes = [1479.98, 1318.51, 1174.66, 987.77];
    for (let i = 0; i < notes.length; i++) {
      this._playTone(notes[i], 0.48, 0.042, 'sine', i * 0.065);
    }
  };

  // Distant moonlit whale lullaby hum
  SoundEngine.prototype.playWhaleSong = function () {
    if (!this.unlocked || this.muted || !this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(146.83, t0); // D3
    osc.frequency.exponentialRampToValueAtTime(196.0, t0 + 0.9);
    osc.frequency.exponentialRampToValueAtTime(164.81, t0 + 2.1);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(293.66, t0);
    osc2.frequency.exponentialRampToValueAtTime(392.0, t0 + 0.9);
    osc2.frequency.exponentialRampToValueAtTime(329.63, t0 + 2.1);

    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = 460;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.095, t0 + 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.4);

    osc.connect(flt);
    osc2.connect(flt);
    flt.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc2.start(t0);
    osc.stop(t0 + 2.5);
    osc2.stop(t0 + 2.5);
  };

  // Jellyfish / Moon magic shimmer
  SoundEngine.prototype.playMagicPulse = function (high) {
    if (!this.unlocked || this.muted || !this.ctx) return;
    const base = high ? 987.77 : 587.33;
    this._playTone(base, 0.75, 0.075, 'sine', 0);
    this._playTone(base * 1.25, 0.65, 0.055, 'sine', 0.09);
    this._playTone(base * 1.5, 0.85, 0.05, 'sine', 0.18);
  };

  HB.sound = new SoundEngine();
})(window.HoshiBeach);

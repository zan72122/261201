// Grounded Household Foley & Acoustic Web Audio Engine for リビングのかげえ
(function (global) {
  'use strict';

  // Warm wooden xylophone / glass wind-chime pentatonic pitches
  const PENTA = [
    196.00, 220.00, 261.63, 293.66, 329.63, // G3..E4
    392.00, 440.00, 523.25, 587.33, 659.25, // G4..E5
    783.99, 880.00, 1046.50, 1174.66, 1318.51, // G5..E6
    1567.98, 1760.00, 2093.00 // G6..C7 (crystal chimes)
  ];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.muted = false;
      this._noiseBuffer = null;
      this._lastLampTick = -1;
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();

        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 18;
        comp.ratio.value = 5;
        comp.attack.value = 0.004;
        comp.release.value = 0.14;

        this.master = this.ctx.createGain();
        this.master.gain.value = 0.56;
        this.master.connect(comp);
        comp.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    unlock() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      try {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        g.gain.value = 0.0001;
        osc.connect(g);
        g.connect(this.master);
        osc.start();
        osc.stop(ctx.currentTime + 0.01);
      } catch (_) {}
    }

    setMuted(flag) {
      this.muted = !!flag;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.56, this.ctx.currentTime, 0.02);
      }
    }

    _getNoiseBuffer(ctx) {
      if (this._noiseBuffer) return this._noiseBuffer;
      const len = Math.floor(ctx.sampleRate * 0.6);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this._noiseBuffer = buf;
      return buf;
    }

    _tone(opts) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const now = opts.time ?? ctx.currentTime;
      const dur = opts.dur ?? 0.18;
      const vol = opts.vol ?? 0.2;
      const freq = Math.max(55, Math.min(4200, opts.freq ?? 440));
      const endFreq = opts.endFreq ? Math.max(55, Math.min(4200, opts.endFreq)) : null;

      const osc = ctx.createOscillator();
      osc.type = opts.type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);

      if (opts.vibrato) {
        const lfo = ctx.createOscillator();
        const lg = ctx.createGain();
        lfo.frequency.setValueAtTime(opts.vibRate || 9, now);
        lg.gain.setValueAtTime(freq * 0.045, now);
        lfo.connect(lg);
        lg.connect(osc.frequency);
        lfo.start(now);
        lfo.stop(now + dur + 0.04);
      }

      let out = osc;
      if (opts.filterFreq) {
        const f = ctx.createBiquadFilter();
        f.type = opts.filterType || 'lowpass';
        f.frequency.setValueAtTime(opts.filterFreq, now);
        f.Q.value = opts.filterQ ?? 1.8;
        osc.connect(f);
        out = f;
      }

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + Math.min(0.012, dur * 0.15));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      out.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    }

    _noise(time, vol = 0.08, dur = 0.12, freq = 1800, Q = 1.4, type = 'bandpass') {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const src = ctx.createBufferSource();
      src.buffer = this._getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.setValueAtTime(freq, time);
      filter.Q.value = Q;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(vol, time + Math.min(0.015, dur * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(time);
      src.stop(time + dur + 0.02);
    }

    // Crisp wall-switch click-clack (room light on/off)
    playLightSwitch(isDark) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      this._noise(t, 0.20, 0.024, isDark ? 2200 : 2800, 2.2);
      this._tone({ time: t, freq: isDark ? 420 : 540, endFreq: 190, dur: 0.035, vol: 0.14, type: 'triangle' });
      this._noise(t + 0.028, 0.14, 0.02, isDark ? 1600 : 2400, 2.0);
    }

    // Warm wooden xylophone welcome chord on Play
    playStart() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      [2, 4, 5, 7, 9].forEach((idx, i) => {
        this._tone({ time: t + i * 0.065, freq: PENTA[idx], dur: 0.34, vol: 0.18, type: 'triangle' });
        this._tone({ time: t + i * 0.065, freq: PENTA[idx] * 2.98, dur: 0.06, vol: 0.05, type: 'sine' });
      });
    }

    // Soft tactile pickup on wooden table
    playGrab() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      this._tone({ time: t, freq: 240, endFreq: 310, dur: 0.055, vol: 0.11, type: 'triangle' });
      this._noise(t, 0.04, 0.035, 1100, 1.2);
    }

    // Realistic material Foley when setting down or tapping a real object
    playObjectFoley(id, mods = {}) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      const pitch = mods.pitchScale ?? 1.0;

      // Combined animal shadow-puppet? Play physical clink + playful wooden xylophone motif!
      if (id.includes('+') || id.startsWith('twin:')) {
        this._tone({ time: t, freq: 340, endFreq: 210, dur: 0.06, vol: 0.12, type: 'triangle' });
        const hash = [...id].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
        const base = 4 + (hash % 5);
        const notes = [base, base + 2, base + 4];
        notes.forEach((n, i) => {
          const f = PENTA[Math.min(PENTA.length - 1, n)] * pitch * (mods.station === 'lens' ? 0.78 : 1);
          this._tone({
            time: t + i * 0.085,
            freq: f,
            dur: 0.28,
            vol: 0.18,
            type: 'triangle',
            vibrato: mods.station === 'water',
          });
          // Wooden mallet click overtone
          this._tone({ time: t + i * 0.085, freq: f * 3.0, dur: 0.04, vol: 0.045, type: 'sine' });
        });
        if (mods.station === 'fan') this._noise(t + 0.02, 0.07, 0.22, 1600, 1.4);
        return;
      }

      // 6 Real everyday material Foley sounds
      if (id === 'teapot') {
        // Warm glazed porcelain clink + gentle ceramic ring
        this._tone({ time: t, freq: 1180 * pitch, dur: 0.14, vol: 0.14, type: 'sine' });
        this._tone({ time: t + 0.008, freq: 2120 * pitch, dur: 0.09, vol: 0.07, type: 'sine' });
        this._tone({ time: t, freq: 210, endFreq: 140, dur: 0.055, vol: 0.12, type: 'triangle' });
      } else if (id === 'can') {
        // Painted metal watering can hollow tin ping
        this._tone({ time: t, freq: 640 * pitch, dur: 0.19, vol: 0.15, type: 'triangle' });
        this._tone({ time: t, freq: 980 * pitch, dur: 0.12, vol: 0.08, type: 'sine' });
        this._noise(t, 0.05, 0.04, 2400, 2.5);
      } else if (id === 'banana') {
        // Soft ripe fruit thud on oak table
        this._tone({ time: t, freq: 185 * pitch, endFreq: 105, dur: 0.085, vol: 0.18, type: 'sine' });
        this._noise(t, 0.045, 0.04, 720, 1.0);
      } else if (id === 'boot') {
        // Hollow rubber rain-boot thump
        this._tone({ time: t, freq: 155 * pitch, endFreq: 88, dur: 0.12, vol: 0.22, type: 'triangle' });
        this._tone({ time: t + 0.03, freq: 240 * pitch, endFreq: 160, dur: 0.09, vol: 0.11, type: 'sine' });
      } else if (id === 'plant') {
        // Terracotta pot clink + crisp leaf rustle
        this._tone({ time: t, freq: 480 * pitch, dur: 0.09, vol: 0.13, type: 'triangle' });
        this._noise(t + 0.015, 0.095, 0.22, 2600, 1.1, 'bandpass');
      } else if (id === 'horn') {
        // Real wooden/brass toy horn cheerful toot!
        this._tone({
          time: t,
          freq: 392 * pitch,
          endFreq: 404 * pitch,
          dur: 0.24,
          vol: 0.14,
          type: 'sawtooth',
          filterFreq: 1350 * pitch,
          filterQ: 2.2,
          vibrato: mods.station === 'water',
        });
        this._tone({ time: t, freq: 784 * pitch, dur: 0.16, vol: 0.06, type: 'triangle' });
      }
    }

    // Subtle mechanical brass lamp slide tick
    playLampSlide(lampT) {
      const notch = Math.round(lampT * 8);
      if (notch === this._lastLampTick) return;
      this._lastLampTick = notch;
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      this._noise(t, 0.04, 0.02, 2100, 3.0);
      this._tone({ time: t, freq: 620 + notch * 38, dur: 0.045, vol: 0.055, type: 'sine' });
    }

    // 3 Real optical table stations
    playStationEnter(station) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      if (station === 'fan') {
        // Gentle tabletop fan whoosh & soft fluttering paper/leaf breeze
        this._noise(t, 0.11, 0.34, 980, 1.0, 'bandpass');
        this._tone({ time: t, freq: 140, endFreq: 185, dur: 0.28, vol: 0.07, type: 'sine' });
      } else if (station === 'lens') {
        // Clear convex glass ping + resonant warm chime
        this._tone({ time: t, freq: 1046.5, dur: 0.36, vol: 0.13, type: 'sine' });
        this._tone({ time: t + 0.02, freq: 1567.98, dur: 0.28, vol: 0.08, type: 'sine' });
      } else if (station === 'water') {
        // Realistic water bowl droplet plop & ripple shimmer!
        this._tone({ time: t, freq: 340, endFreq: 760, dur: 0.095, vol: 0.18, type: 'sine' });
        this._tone({ time: t + 0.09, freq: 480, endFreq: 920, dur: 0.09, vol: 0.13, type: 'sine' });
        this._noise(t + 0.02, 0.06, 0.16, 1900, 2.2);
      }
    }

    // Two objects combined on table -> real animal shadow-puppet discovered!
    playCombine(isNewDiscovery) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      // Realistic ceramic/wood clink as objects touch
      this._tone({ time: t, freq: 860, dur: 0.07, vol: 0.12, type: 'sine' });
      this._noise(t, 0.06, 0.03, 1800, 1.8);
      // Warm acoustic wooden xylophone discovery chime
      const seq = isNewDiscovery ? [5, 7, 9, 10, 12] : [5, 7, 9, 10];
      seq.forEach((idx, i) => {
        this._tone({ time: t + 0.08 + i * 0.065, freq: PENTA[idx], dur: 0.44, vol: 0.17, type: 'triangle' });
        this._tone({ time: t + 0.08 + i * 0.065, freq: PENTA[idx] * 2, dur: 0.22, vol: 0.06, type: 'sine' });
      });
    }

    playSplit() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      this._tone({ time: t, freq: 440, endFreq: 310, dur: 0.08, vol: 0.13, type: 'triangle' });
      this._tone({ time: t + 0.07, freq: 520, endFreq: 380, dur: 0.08, vol: 0.12, type: 'triangle' });
    }

    playDismiss() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      this._tone({ time: t, freq: 340, endFreq: 190, dur: 0.12, vol: 0.12, type: 'triangle' });
      this._noise(t, 0.05, 0.09, 1200, 1.2);
    }

    // Delicate real crystal glass suncatcher wind-chime (buildup 1..5)
    playPrismChime(level) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      const notes = [10, 11, 12, 14, 15];
      const idx = notes[Math.max(0, Math.min(4, level - 1))];
      this._tone({ time: t, freq: PENTA[idx], dur: 0.65, vol: 0.13, type: 'sine' });
      this._tone({ time: t + 0.015, freq: PENTA[idx] * 2.01, dur: 0.42, vol: 0.055, type: 'sine' });
    }

    playPrismReady() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      // Clean single pure crystal bell tone (creates a calm beat before the big change!)
      this._tone({ time: t, freq: PENTA[15], dur: 0.72, vol: 0.15, type: 'sine' });
      this._tone({ time: t + 0.02, freq: PENTA[17], dur: 0.52, vol: 0.07, type: 'sine' });
    }

    // Crisp, uncluttered, single-focus acoustic cue for each real-world change
    playSpectacleStart(themeIdx) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;

      if (themeIdx === 0) {
        // Theme 0: Crisp wall-switch CLICK! -> Dark Theater + Giant Shadows (warm single low-to-mid chord)
        this.playLightSwitch(true);
        [0, 2, 5].forEach((idx, i) => {
          this._tone({ time: t + 0.12 + i * 0.05, freq: PENTA[idx], dur: 0.95, vol: 0.14, type: 'triangle' });
        });
      } else if (themeIdx === 1) {
        // Theme 1: Single crisp Rainbow Prism Beam -> pure transparent glass harmonic
        [10, 12, 15].forEach((idx, i) => {
          this._tone({ time: t + i * 0.08, freq: PENTA[idx], dur: 0.95, vol: 0.12, type: 'sine' });
        });
      } else {
        // Theme 2: Golden Sunset Wind Gust -> one clear rushing breeze + one wind chime
        this._noise(t, 0.15, 0.85, 640, 0.75, 'bandpass');
        this._tone({ time: t + 0.18, freq: PENTA[12], dur: 0.85, vol: 0.10, type: 'sine' });
      }
    }

    // Clean single feedback when interacting during each phenomenon
    playSpectacleSpin(themeIdx) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      if (themeIdx === 0) {
        // Quiet resonant wooden tap echoing in the dark shadow theater
        this._tone({ time: t, freq: PENTA[5], dur: 0.36, vol: 0.14, type: 'triangle' });
      } else if (themeIdx === 1) {
        // One clear glass prism note as the rainbow band shifts
        this._tone({ time: t, freq: PENTA[14], dur: 0.55, vol: 0.12, type: 'sine' });
      } else {
        // Clean gust of evening wind
        this._noise(t, 0.13, 0.45, 760, 0.85, 'bandpass');
      }
    }

    playSpectacleEnd() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      this.playLightSwitch(false);
    }

    // Cozy wooden xylophone rhythm for Music-Box button
    playXylophoneBeat(step) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      const bass = [0, 2, 3, 2, 4, 2, 3, 1];
      const melody = [7, 9, 10, 9, 12, 10, 9, 7];
      if (step % 2 === 0) {
        this._tone({ time: t, freq: PENTA[bass[step % bass.length]], dur: 0.24, vol: 0.14, type: 'triangle' });
      } else {
        this._noise(t, 0.035, 0.04, 3400, 1.8);
      }
      const mf = PENTA[melody[step % melody.length]];
      this._tone({ time: t, freq: mf, dur: 0.20, vol: 0.13, type: 'triangle' });
      this._tone({ time: t, freq: mf * 2.98, dur: 0.04, vol: 0.035, type: 'sine' });
    }
  }

  global.SoundEngine = new SoundEngine();
})(window);

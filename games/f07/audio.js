(function () {
  window.Kuuki = window.Kuuki || {};

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
  const LOW_PENTA = [196.0, 220.0, 261.63, 293.66, 329.63, 392.0];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.noiseBuffer = null;
      this.muted = false;
      this.lastWindTime = 0;
      this.popStreak = 0;
      this.lastPopTime = 0;
    }

    init() {
      if (this.ctx) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.005;
      comp.release.value = 0.12;

      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.72;

      this.master.connect(comp);
      comp.connect(this.ctx.destination);

      // Build reusable soft pink-ish noise buffer (2 seconds)
      const sr = this.ctx.sampleRate;
      const len = sr * 2;
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        data[i] = (b0 + b1 + b2 + w * 0.18) * 1.4;
      }
      this.noiseBuffer = buf;
    }

    unlock() {
      this.init();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.02);
      }
      if (!this.muted) {
        this.unlock();
        this.playBubblePop(2);
      }
      return this.muted;
    }

    ready() {
      if (this.muted) return false;
      this.unlock();
      return !!(this.ctx && this.master);
    }

    pick(arr) {
      return arr[Math.floor(Math.random() * arr.length)];
    }

    // Filtered noise burst helper
    noiseBurst(t, dur, filterType, freqStart, freqEnd, q, gainPeak) {
      if (!this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = this.ctx.createBiquadFilter();
      flt.type = filterType;
      flt.Q.value = q;
      flt.frequency.setValueAtTime(freqStart, t);
      flt.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t + dur);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gainPeak, t + Math.min(0.03, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      src.connect(flt);
      flt.connect(g);
      g.connect(this.master);
      src.start(t, Math.random() * 0.8, dur + 0.05);
      src.stop(t + dur + 0.06);
    }

    // Simple melodic voice helper
    tone(t, dur, type, fStart, fEnd, gainPeak, attack = 0.015) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(fStart, t);
      if (fEnd !== fStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, fEnd), t + dur);
      }
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gainPeak, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    }

    // Air-Maker signature puffs
    playMakerPuff(airType) {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;

      if (airType === 'float') {
        // Silky airy breeze + dreamy breathy fifth
        this.noiseBurst(t, 0.32, 'bandpass', 500, 1400, 2.2, 0.24);
        const f = this.pick([523.25, 587.33, 659.25]);
        this.tone(t + 0.02, 0.36, 'sine', f * 0.96, f, 0.14, 0.04);
        this.tone(t + 0.07, 0.38, 'triangle', f * 1.5, f * 1.52, 0.08, 0.05);
      } else if (airType === 'toot') {
        // Playful brassy horn BA-DOOT!
        const base = this.pick([261.63, 293.66, 329.63, 392.0]);
        this._brassNote(t, 0.11, base * 0.85, base * 0.9, 0.2);
        this._brassNote(t + 0.09, 0.24, base * 1.02, base * 1.0, 0.24);
      } else if (airType === 'fizz') {
        // Soda fizz + rising mini-pops
        this.noiseBurst(t, 0.26, 'highpass', 2400, 5200, 1.0, 0.18);
        for (let i = 0; i < 3; i++) {
          const dt = t + i * 0.055;
          const f = 480 + i * 210 + Math.random() * 80;
          this.tone(dt, 0.09, 'sine', f * 0.7, f * 1.45, 0.15, 0.008);
        }
      } else if (airType === 'chime') {
        // Crystal twinkling celesta
        const idx = Math.floor(Math.random() * 5);
        this._chimeNote(t, PENTATONIC[idx], 0.55, 0.16);
        this._chimeNote(t + 0.08, PENTATONIC[idx + 2], 0.62, 0.14);
      } else if (airType === 'giggle') {
        // Bouncy goofy whoopee-boing + ticklish giggle chirps!
        this.tone(t, 0.13, 'triangle', 190, 340, 0.2, 0.01);
        for (let i = 0; i < 3; i++) {
          const dt = t + 0.07 + i * 0.072;
          const f = 560 + (i % 2) * 140 + i * 50;
          this.tone(dt, 0.065, 'sine', f * 0.85, f * 1.25, 0.14, 0.01);
        }
      }
    }

    _brassNote(t, dur, fStart, fEnd, peak) {
      const osc = this.ctx.createOscillator();
      const flt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(fStart, t);
      osc.frequency.exponentialRampToValueAtTime(fEnd, t + dur);

      flt.type = 'lowpass';
      flt.Q.value = 3.2;
      flt.frequency.setValueAtTime(fStart * 2.1, t);
      flt.frequency.exponentialRampToValueAtTime(fEnd * 5.2, t + dur * 0.35);
      flt.frequency.exponentialRampToValueAtTime(fEnd * 2.4, t + dur);

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.02);
      g.gain.setValueAtTime(peak * 0.85, t + dur * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(flt);
      flt.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    }

    _chimeNote(t, freq, dur, peak) {
      this.tone(t, dur, 'sine', freq, freq, peak, 0.006);
      this.tone(t, dur * 0.65, 'sine', freq * 2.0, freq * 2.0, peak * 0.42, 0.005);
      this.tone(t, dur * 0.35, 'triangle', freq * 3.01, freq * 3.0, peak * 0.16, 0.004);
    }

    playGulp(level, airType) {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      const pitchBoost = 1 + (level - 1) * 0.22;
      // Juicy suction + inflating bloop!
      this.noiseBurst(t, 0.14, 'bandpass', 420 * pitchBoost, 1300 * pitchBoost, 2.5, 0.16);
      this.tone(t, 0.17, 'sine', 210 * pitchBoost, 480 * pitchBoost, 0.24, 0.012);
      this.tone(t + 0.11, 0.16, 'triangle', 430 * pitchBoost, 620 * pitchBoost, 0.18, 0.01);

      // Subtle flavor sparkle after gulp
      setTimeout(() => this.playToyPerform([airType], level), 110);
    }

    playFlatWiggle() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      this.tone(t, 0.09, 'triangle', 165, 225, 0.15, 0.008);
      this.tone(t + 0.06, 0.09, 'triangle', 200, 155, 0.12, 0.008);
    }

    playSquishPop(airType) {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      // Balloon rubber squeak + pop out!
      this.tone(t, 0.14, 'sine', 520, 880, 0.15, 0.015);
      this.tone(t + 0.12, 0.1, 'sine', 340, 740, 0.22, 0.006);
      this.noiseBurst(t + 0.11, 0.09, 'bandpass', 900, 1900, 2.0, 0.14);
      if (airType === 'chime') {
        this._chimeNote(t + 0.14, this.pick(PENTATONIC), 0.32, 0.1);
      }
    }

    playMergePuff() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      this.tone(t, 0.18, 'sine', 360, 720, 0.18, 0.01);
      this._chimeNote(t + 0.06, 783.99, 0.35, 0.13);
      this._chimeNote(t + 0.13, 1046.5, 0.4, 0.14);
    }

    playToyPerform(airTypes, level = 1) {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      const unique = [...new Set(airTypes)];
      const big = level >= 2 ? 0.85 : 1.05; // Bigger toys sound slightly rounder/deeper!

      unique.forEach((type, idx) => {
        const dt = t + idx * 0.06;
        if (type === 'float') {
          const f = this.pick([523.25, 659.25, 783.99]) * big;
          this.tone(dt, 0.34, 'sine', f * 0.94, f * 1.06, 0.14, 0.03);
          this.noiseBurst(dt, 0.22, 'bandpass', 700, 1500, 2.4, 0.11);
        } else if (type === 'toot') {
          const f = this.pick(LOW_PENTA) * (level >= 2 ? 0.9 : 1.15);
          this._brassNote(dt, 0.22, f * 0.95, f * 1.03, 0.22);
        } else if (type === 'fizz') {
          this.noiseBurst(dt, 0.16, 'highpass', 2600, 5600, 1.2, 0.12);
          this.tone(dt, 0.09, 'sine', 520, 960, 0.15, 0.008);
          this.tone(dt + 0.06, 0.09, 'sine', 680, 1180, 0.13, 0.008);
        } else if (type === 'chime') {
          const f = this.pick(PENTATONIC);
          this._chimeNote(dt, f, 0.52, 0.15);
          if (level >= 2) {
            this._chimeNote(dt + 0.09, f * 1.25, 0.55, 0.12);
          }
        } else if (type === 'giggle') {
          const base = 440 + Math.random() * 140;
          for (let k = 0; k < 3; k++) {
            this.tone(dt + k * 0.065, 0.06, 'sine', base * (0.9 + k * 0.12), base * (1.2 + k * 0.14), 0.14, 0.008);
          }
        }
      });
    }

    playOverinflateSqueak() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      this.tone(t, 0.11, 'sine', 780, 1180, 0.13, 0.01);
      this.tone(t + 0.13, 0.11, 'sine', 920, 1340, 0.13, 0.01);
    }

    playBalloonZip(airTypes) {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      const dur = 2.05;

      // 1) Hilarious sputtering balloon reed-flutter!
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const flt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340, t);
      osc.frequency.linearRampToValueAtTime(520, t + 0.35);
      osc.frequency.linearRampToValueAtTime(240, t + 0.9);
      osc.frequency.linearRampToValueAtTime(420, t + 1.35);
      osc.frequency.exponentialRampToValueAtTime(115, t + dur);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(28, t);
      lfo.frequency.linearRampToValueAtTime(16, t + dur);
      lfoGain.gain.value = 58;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(950, t);
      flt.frequency.linearRampToValueAtTime(1500, t + 0.5);
      flt.frequency.exponentialRampToValueAtTime(420, t + dur);
      flt.Q.value = 2.4;

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.24, t + 0.04);
      g.gain.setValueAtTime(0.22, t + dur * 0.72);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(flt);
      flt.connect(g);
      g.connect(this.master);
      osc.start(t);
      lfo.start(t);
      osc.stop(t + dur + 0.05);
      lfo.stop(t + dur + 0.05);

      // 2) Air rush jet noise
      this.noiseBurst(t, dur * 0.95, 'bandpass', 1800, 620, 1.4, 0.2);

      // 3) Musical confetti bursts matching the mixed airs!
      for (let i = 0; i < 6; i++) {
        const dt = t + 0.16 + i * 0.28;
        const f = PENTATONIC[(i * 2) % PENTATONIC.length];
        if (airTypes.includes('chime') || i % 2 === 0) {
          this._chimeNote(dt, f, 0.32, 0.09);
        }
        if (airTypes.includes('toot') && i % 2 === 1) {
          this._brassNote(dt, 0.14, f * 0.5, f * 0.52, 0.12);
        }
      }
    }

    playPlop() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      this.tone(t, 0.14, 'sine', 260, 95, 0.26, 0.006);
      this.tone(t + 0.05, 0.1, 'triangle', 180, 110, 0.12, 0.005);
    }

    playBubblePop(customIdx) {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      if (t - this.lastPopTime > 1.2) {
        this.popStreak = 0;
      }
      this.lastPopTime = t;
      const idx = customIdx !== undefined ? customIdx : this.popStreak++;
      const freq = PENTATONIC[idx % PENTATONIC.length];
      this.tone(t, 0.085, 'sine', freq * 0.72, freq * 1.32, 0.18, 0.005);
      this.tone(t + 0.015, 0.14, 'sine', freq, freq * 1.02, 0.09, 0.005);
    }

    playBounceDuet(airA, airB) {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      const idx = Math.floor(Math.random() * 5);
      const f1 = PENTATONIC[idx];
      const f2 = PENTATONIC[idx + 2];
      this.tone(t, 0.16, 'sine', f1 * 0.85, f1, 0.14, 0.008);
      this.tone(t + 0.04, 0.22, 'triangle', f2 * 0.9, f2, 0.12, 0.01);
      if (airA === 'toot' || airB === 'toot') {
        this._brassNote(t, 0.14, f1 * 0.5, f1 * 0.51, 0.12);
      }
      if (airA === 'chime' || airB === 'chime') {
        this._chimeNote(t + 0.03, f2, 0.4, 0.11);
      }
    }

    playWindSwish(speed) {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      if (t - this.lastWindTime < 0.16) return;
      this.lastWindTime = t;
      const norm = Math.min(1, speed / 35);
      const f1 = 420 + norm * 700;
      const f2 = f1 + 350;
      this.noiseBurst(t, 0.22, 'bandpass', f1, f2, 3.0, 0.05 + norm * 0.09);
    }

    playWhirlReset() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      this.noiseBurst(t, 0.85, 'bandpass', 380, 1800, 1.8, 0.24);
      PENTATONIC.forEach((f, i) => {
        this._chimeNote(t + i * 0.055, f, 0.42, 0.11);
      });
    }

    playHarmonySparkle() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      chord.forEach((f, i) => {
        this._chimeNote(t + i * 0.07, f, 0.95, 0.11);
      });
    }

    playHillWake(stage) {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      const boost = 1 + (stage - 1) * 0.18;
      // Warm deep bouncy hill-boing + twinkling cue
      this.tone(t, 0.28, 'sine', 130 * boost, 260 * boost, 0.24, 0.015);
      this.tone(t + 0.06, 0.26, 'triangle', 195 * boost, 320 * boost, 0.14, 0.02);
      const note = PENTATONIC[Math.min(PENTATONIC.length - 1, stage * 2)];
      this._chimeNote(t + 0.12, note, 0.55, 0.14);
    }

    playWorldLiftoff() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      // 1) Joyful ascending breeze swoosh through the clouds
      this.noiseBurst(t, 2.2, 'bandpass', 280, 2100, 1.5, 0.24);
      // 2) Warm rising bass swell
      this.tone(t, 1.8, 'sine', 130.81, 261.63, 0.22, 0.15);
      // 3) Sparkling two-octave pentatonic ascent!
      const climb = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1318.51];
      climb.forEach((f, i) => {
        this._chimeNote(t + 0.18 + i * 0.125, f, 0.72, 0.12);
      });
      // 4) Bubble space-helmet pop-pop-pop!
      [1.35, 1.52, 1.68].forEach((dt, i) => {
        const f = 540 + i * 180;
        this.tone(t + dt, 0.11, 'sine', f * 0.75, f * 1.4, 0.16, 0.008);
      });
      // 5) Lush cosmic arrival chord!
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
        this._chimeNote(t + 1.9 + i * 0.05, f, 1.35, 0.11);
      });
    }

    playWorldDescend() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      this.noiseBurst(t, 1.7, 'bandpass', 1500, 340, 1.6, 0.2);
      const desc = [1046.5, 880.0, 783.99, 659.25, 587.33, 523.25, 392.0];
      desc.forEach((f, i) => {
        this._chimeNote(t + 0.1 + i * 0.16, f, 0.55, 0.11);
      });
    }

    playCosmicStarPing() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      const f = this.pick([783.99, 880.0, 1046.5, 1174.66, 1318.51]);
      this._chimeNote(t, f, 0.65, 0.12);
      this._chimeNote(t + 0.06, f * 1.5, 0.5, 0.06);
    }
  }

  window.Kuuki.audio = new SoundEngine();
})();

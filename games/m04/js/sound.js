(function (global) {
  'use strict';

  const Garden = (global.Garden = global.Garden || {});

  // Soft pentatonic musical box / harp frequencies (C major / F Lydian feel)
  const PENTATONIC = [
    261.63, // C4
    293.66, // D4
    329.63, // E4
    392.00, // G4
    440.00, // A4
    523.25, // C5
    587.33, // D5
    659.25, // E5
    783.99, // G5
    880.00, // A5
    1046.50 // C6
  ];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.noiseBuffer = null;
      this.unlocked = false;
      this.lastTime = {};
      this.waterGain = null;
      this.waterFilter = null;
      this.waterActiveTarget = 0;
      this.rainGain = null;
      this.rainFilter = null;
      this.rainActiveTarget = 0;
    }

    unlock() {
      if (this.unlocked && this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
        // Warm low-pass master bus + gentle compressor so sounds are always soft and round
        const masterLP = this.ctx.createBiquadFilter();
        masterLP.type = 'lowpass';
        masterLP.frequency.value = 3400;
        masterLP.Q.value = 0.5;

        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 18;
        comp.ratio.value = 4;
        comp.attack.value = 0.01;
        comp.release.value = 0.18;

        this.master = this.ctx.createGain();
        this.master.gain.value = 0.34;

        this.master.connect(masterLP);
        masterLP.connect(comp);
        comp.connect(this.ctx.destination);

        // Pre-generate 2 seconds of soft pink-ish noise
        const sr = this.ctx.sampleRate;
        const len = sr * 2;
        this.noiseBuffer = this.ctx.createBuffer(1, len, sr);
        const data = this.noiseBuffer.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + white * 0.029;
          b1 = 0.985 * b1 + white * 0.032;
          b2 = 0.950 * b2 + white * 0.048;
          data[i] = (b0 + b1 + b2 + white * 0.018) * 1.4;
        }

        this._setupContinuousLoops();
        this.unlocked = true;
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      } catch (e) {
        // Ignore if audio context cannot initialize
      }
    }

    _setupContinuousLoops() {
      if (!this.ctx || !this.noiseBuffer) return;
      // Continuous soft water trickle bed (modulated in update)
      const wSrc = this.ctx.createBufferSource();
      wSrc.buffer = this.noiseBuffer;
      wSrc.loop = true;
      this.waterFilter = this.ctx.createBiquadFilter();
      this.waterFilter.type = 'bandpass';
      this.waterFilter.frequency.value = 950;
      this.waterFilter.Q.value = 1.6;
      this.waterGain = this.ctx.createGain();
      this.waterGain.gain.value = 0.0001;
      wSrc.connect(this.waterFilter);
      this.waterFilter.connect(this.waterGain);
      this.waterGain.connect(this.master);
      wSrc.start();

      // Continuous soft sunshower rain bed
      const rSrc = this.ctx.createBufferSource();
      rSrc.buffer = this.noiseBuffer;
      rSrc.loop = true;
      this.rainFilter = this.ctx.createBiquadFilter();
      this.rainFilter.type = 'bandpass';
      this.rainFilter.frequency.value = 1300;
      this.rainFilter.Q.value = 0.8;
      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = 0.0001;
      rSrc.connect(this.rainFilter);
      this.rainFilter.connect(this.rainGain);
      this.rainGain.connect(this.master);
      rSrc.start();
    }

    _throttle(key, minGapSec) {
      if (!this.ctx || !this.unlocked || this.ctx.state !== 'running') return false;
      const now = this.ctx.currentTime;
      if (this.lastTime[key] && now - this.lastTime[key] < minGapSec) return false;
      this.lastTime[key] = now;
      return true;
    }

    setWaterPouring(intensity) {
      this.waterActiveTarget = Math.max(0, Math.min(1, intensity));
    }

    setRainLevel(intensity) {
      this.rainActiveTarget = Math.max(0, Math.min(1, intensity));
    }

    update(dt) {
      if (!this.ctx || !this.unlocked || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (this.waterGain) {
        const target = this.waterActiveTarget * 0.22;
        this.waterGain.gain.setTargetAtTime(target, now, 0.07);
        if (this.waterActiveTarget > 0.15 && Math.random() < dt * 7) {
          this.playWaterDrop(0.5 + Math.random() * 0.5);
        }
      }
      if (this.rainGain) {
        const rTarget = this.rainActiveTarget * 0.12;
        this.rainGain.gain.setTargetAtTime(rTarget, now, 0.2);
      }
    }

    playWaterDrop(size) {
      if (!this._throttle('drop', 0.07)) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const base = 340 + (1 - size) * 260 + Math.random() * 90;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.72, now + 0.075);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.09, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.1);
    }

    playSeedDrop() {
      if (!this._throttle('seed', 0.06)) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const freq = 240 + Math.random() * 140;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + 0.055);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.07);
    }

    playSoilCrumble() {
      if (!this._throttle('soil', 0.1)) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 520;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.16, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
      src.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      src.start(now, Math.random() * 1.2, 0.18);
    }

    playSprout() {
      if (!this._throttle('sprout', 0.12)) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.11);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.12, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    playBloom(pitchIndex, sizeScale) {
      if (!this._throttle('bloom', 0.14)) return;
      const now = this.ctx.currentTime;
      const baseIdx = Math.max(0, Math.min(PENTATONIC.length - 4, (pitchIndex || 3) + (sizeScale < 0.9 ? 2 : 0)));
      const notes = [PENTATONIC[baseIdx], PENTATONIC[baseIdx + 2], PENTATONIC[baseIdx + 3]];
      notes.forEach((freq, i) => {
        const t = now + i * 0.055;
        const osc = this.ctx.createOscillator();
        const over = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        over.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        over.frequency.setValueAtTime(freq * 2, t);
        const og = this.ctx.createGain();
        og.gain.value = 0.18;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.13 - i * 0.02, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
        osc.connect(g);
        over.connect(og);
        og.connect(g);
        g.connect(this.master);
        osc.start(t);
        over.start(t);
        osc.stop(t + 0.7);
        over.stop(t + 0.7);
      });
    }

    playPetalTap(pitchIndex) {
      if (!this._throttle('petal', 0.08)) return;
      const now = this.ctx.currentTime;
      const idx = ((pitchIndex || 4) + Math.floor(Math.random() * 3)) % PENTATONIC.length;
      const freq = PENTATONIC[idx];
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.01, now + 0.35);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.45);
    }

    playPollinate() {
      if (!this._throttle('pollinate', 0.25)) return;
      const now = this.ctx.currentTime;
      const freqs = [783.99, 1046.5, 1174.66];
      freqs.forEach((f, i) => {
        const t = now + i * 0.045;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.075, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
        osc.connect(g);
        g.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.4);
      });
    }

    // Bee emotional voices: 'happy', 'surprised', 'grumpy', 'nectar', 'guide'
    playBeeVoice(mood) {
      if (!this._throttle('bee_' + mood, 0.22)) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const g = this.ctx.createGain();

      if (mood === 'surprised') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(640, now + 0.11);
        osc.frequency.exponentialRampToValueAtTime(480, now + 0.18);
        lfo.frequency.value = 34;
        lfoGain.gain.value = 18;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.11, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
      } else if (mood === 'grumpy') {
        osc.type = 'sawtooth';
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.value = 520;
        osc.frequency.setValueAtTime(210, now);
        osc.frequency.linearRampToValueAtTime(165, now + 0.24);
        lfo.frequency.value = 28;
        lfoGain.gain.value = 24;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.10, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        osc.connect(filt);
        filt.connect(g);
        g.connect(this.master);
        osc.start(now);
        lfo.start(now);
        osc.stop(now + 0.3);
        lfo.stop(now + 0.3);
        return;
      } else if (mood === 'nectar') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.09);
        osc.frequency.exponentialRampToValueAtTime(370, now + 0.16);
        lfo.frequency.value = 18;
        lfoGain.gain.value = 8;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.08, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
      } else {
        // happy / guide
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(290, now);
        osc.frequency.exponentialRampToValueAtTime(440, now + 0.14);
        lfo.frequency.value = 26;
        lfoGain.gain.value = 12;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.085, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
      }

      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + 0.24);
      lfo.stop(now + 0.24);
    }

    // Guardian Bird sweet flute-like song — richness scales with bloom count!
    playBirdSong(richness, mood) {
      if (!this._throttle('bird', 0.45)) return;
      const now = this.ctx.currentTime;
      let pattern;
      if (mood === 'grumpy') {
        pattern = [
          { f1: 1180, f2: 860, dur: 0.09, gap: 0.0 },
          { f1: 1080, f2: 780, dur: 0.11, gap: 0.11 }
        ];
      } else if (richness < 6) {
        // Curious gentle 2-note chirp
        pattern = [
          { f1: 1174, f2: 1480, dur: 0.11, gap: 0.0 },
          { f1: 1318, f2: 1568, dur: 0.13, gap: 0.14 }
        ];
      } else if (richness < 14) {
        // Cheerful 4-note phrase
        pattern = [
          { f1: 1046, f2: 1318, dur: 0.10, gap: 0.0 },
          { f1: 1318, f2: 1568, dur: 0.10, gap: 0.12 },
          { f1: 1480, f2: 1318, dur: 0.09, gap: 0.24 },
          { f1: 1568, f2: 1760, dur: 0.16, gap: 0.35 }
        ];
      } else {
        // Joyful pastoral 6-note melody!
        pattern = [
          { f1: 1046, f2: 1318, dur: 0.09, gap: 0.0 },
          { f1: 1318, f2: 1568, dur: 0.09, gap: 0.10 },
          { f1: 1568, f2: 1760, dur: 0.10, gap: 0.20 },
          { f1: 1760, f2: 1568, dur: 0.08, gap: 0.32 },
          { f1: 1318, f2: 1568, dur: 0.09, gap: 0.42 },
          { f1: 1568, f2: 2093, dur: 0.20, gap: 0.53 }
        ];
      }

      pattern.forEach((n) => {
        const t = now + n.gap;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.f1, t);
        osc.frequency.exponentialRampToValueAtTime(n.f2, t + n.dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.095, t + 0.018);
        g.gain.exponentialRampToValueAtTime(0.0001, t + n.dur + 0.04);
        osc.connect(g);
        g.connect(this.master);
        osc.start(t);
        osc.stop(t + n.dur + 0.06);
      });
    }

    playBreeze() {
      if (!this._throttle('breeze', 1.8)) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(420, now);
      filt.frequency.exponentialRampToValueAtTime(860, now + 0.6);
      filt.frequency.exponentialRampToValueAtTime(380, now + 1.5);
      filt.Q.value = 1.4;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.12, now + 0.45);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.65);
      src.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      src.start(now, 0, 1.75);
    }

    playSunChime() {
      if (!this._throttle('sun', 0.5)) return;
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        const t = now + i * 0.06;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.085, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
        osc.connect(g);
        g.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.95);
      });
    }
  }

  Garden.Sound = new SoundEngine();
})(window);

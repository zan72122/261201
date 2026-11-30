(function () {
  'use strict';

  const Onsen = (window.Onsen = window.Onsen || {});

  // Soft pentatonic frequencies (C5, D5, E5, G5, A5, C6, D6, E6)
  const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
  const PIGMENT_PITCH = [
    659.25, // 0: sakura pink (E5)
    783.99, // 1: sunny yellow (G5)
    1046.5, // 2: sky blue (C6)
    587.33, // 3: lavender purple (D5)
    880.0,  // 4: fresh mint (A5)
  ];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.noiseBuf = null;
      this.ambientGain = null;
      this.stirGain = null;
      this.stirFilter = null;
      this.unlocked = false;
      this.muted = false;
      this.lastPourAt = 0;
      this.lastPopAt = 0;
      this.lastSplashAt = 0;
      this.lastVoiceAt = 0;
      this.lastStirAt = 0;
      this.activeVoices = 0;
    }

    unlock() {
      if (this.unlocked) {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.42;

        // Warm master lowpass so nothing is ever harsh or piercing
        const masterFilter = this.ctx.createBiquadFilter();
        masterFilter.type = 'lowpass';
        masterFilter.frequency.value = 4200;
        masterFilter.Q.value = 0.6;

        this.master.connect(masterFilter);
        masterFilter.connect(this.ctx.destination);

        this._buildNoiseBuffer();
        this._startAmbientWater();
        this.unlocked = true;
      } catch (_e) {
        // Silently ignore if audio unavailable in headless context
      }
    }

    _buildNoiseBuffer() {
      const sr = this.ctx.sampleRate;
      const len = sr * 2.5;
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      // Soft pink-ish filtered noise
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.996 * b0 + w * 0.055;
        b1 = 0.985 * b1 + w * 0.085;
        b2 = 0.94 * b2 + w * 0.14;
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2) * 0.55));
      }
      this.noiseBuf = buf;
    }

    _startAmbientWater() {
      if (!this.ctx || !this.noiseBuf) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 420;
      filter.Q.value = 0.9;

      // Gentle LFO breathing on water trickle
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 0.18;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 110;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();

      const gain = this.ctx.createGain();
      gain.gain.value = 0.032;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start();
      this.ambientGain = gain;

      // Continuous gentle water-stir channel (normally silent)
      const stirSrc = this.ctx.createBufferSource();
      stirSrc.buffer = this.noiseBuf;
      stirSrc.loop = true;
      const stirFilter = this.ctx.createBiquadFilter();
      stirFilter.type = 'bandpass';
      stirFilter.frequency.value = 500;
      stirFilter.Q.value = 1.4;
      const stirGain = this.ctx.createGain();
      stirGain.gain.value = 0.0001;
      stirSrc.connect(stirFilter);
      stirFilter.connect(stirGain);
      stirGain.connect(this.master);
      stirSrc.start();
      this.stirGain = stirGain;
      this.stirFilter = stirFilter;
    }

    _canPlay() {
      return !!(this.unlocked && !this.muted && this.ctx && this.ctx.state === 'running' && this.activeVoices < 14);
    }

    _trackVoice(durationSec) {
      this.activeVoices++;
      setTimeout(() => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
      }, Math.ceil(durationSec * 1000) + 40);
    }

    // Soft resonant water droplet "bloop"
    playWaterDrop(intensity = 0.7, pitchScale = 1.0) {
      if (!this._canPlay()) return;
      const now = this.ctx.currentTime;
      if (now - this.lastSplashAt < 0.06) return;
      this.lastSplashAt = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const base = (310 + Math.random() * 140) * pitchScale;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.95, now + 0.11);

      const vol = Math.min(0.2, 0.08 + intensity * 0.1);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.22);
      this._trackVoice(0.22);

      // Soft splash noise puff
      if (this.noiseBuf && intensity > 0.35) {
        const n = this.ctx.createBufferSource();
        n.buffer = this.noiseBuf;
        const f = this.ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.setValueAtTime(950, now);
        f.frequency.exponentialRampToValueAtTime(420, now + 0.16);
        f.Q.value = 1.1;
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.linearRampToValueAtTime(0.055 * intensity, now + 0.015);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        n.connect(f);
        f.connect(ng);
        ng.connect(this.master);
        n.start(now, Math.random() * 1.2, 0.2);
      }
    }

    // Sparkling crystalline granular pour for bath salts
    playPourGrain(pigmentIdx = 0) {
      if (!this._canPlay()) return;
      const now = this.ctx.currentTime;
      if (now - this.lastPourAt < 0.085) return;
      this.lastPourAt = now;

      const freq = (PIGMENT_PITCH[pigmentIdx % PIGMENT_PITCH.length] || 660) * (0.94 + Math.random() * 0.14);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.08, now + 0.14);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.065, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.21);
      this._trackVoice(0.21);

      // Delicate sandy powder rustle
      if (this.noiseBuf) {
        const n = this.ctx.createBufferSource();
        n.buffer = this.noiseBuf;
        const f = this.ctx.createBiquadFilter();
        f.type = 'highpass';
        f.frequency.value = 1800;
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.linearRampToValueAtTime(0.025, now + 0.01);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
        n.connect(f);
        f.connect(ng);
        ng.connect(this.master);
        n.start(now, Math.random() * 1.5, 0.1);
      }
    }

    // Smooth water swirl swish while dragging in pool
    updateStir(speed) {
      if (!this.unlocked || !this.stirGain || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const clamped = Math.min(1, speed / 35);
      const target = this.muted ? 0.0001 : Math.max(0.0001, clamped * 0.11);
      this.stirGain.gain.setTargetAtTime(target, now, 0.06);
      this.stirFilter.frequency.setTargetAtTime(340 + clamped * 620, now, 0.08);
      this.lastStirAt = now;
    }

    decayStir() {
      if (!this.unlocked || !this.stirGain || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (now - this.lastStirAt > 0.08) {
        this.stirGain.gain.setTargetAtTime(0.0001, now, 0.12);
      }
    }

    // Hollow soft bubble pop with gentle chime
    playBubblePop(sizeNorm = 0.5) {
      if (!this._canPlay()) return;
      const now = this.ctx.currentTime;
      if (now - this.lastPopAt < 0.05) return;
      this.lastPopAt = now;

      const note = PENTA[Math.floor(Math.random() * PENTA.length)];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const f0 = note * (0.85 + (1 - sizeNorm) * 0.35);
      osc.frequency.setValueAtTime(f0 * 0.72, now);
      osc.frequency.exponentialRampToValueAtTime(f0 * 1.25, now + 0.065);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.095, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.15);
      this._trackVoice(0.15);
    }

    // Cute soft rubber ducky squeak
    playDuckySqueak() {
      if (!this._canPlay()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(1080, now + 0.065);
      osc.frequency.exponentialRampToValueAtTime(840, now + 0.15);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.2);
      this._trackVoice(0.2);
    }

    // Warm hollow bamboo shishi-odoshi "kon!"
    playBambooClack() {
      if (!this._canPlay()) return;
      const now = this.ctx.currentTime;
      [392, 622].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.95, now + 0.24);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(idx === 0 ? 0.17 : 0.08, now + 0.007);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + (idx === 0 ? 0.28 : 0.16));

        osc.connect(gain);
        gain.connect(this.master);
        osc.start(now);
        osc.stop(now + 0.3);
      });
      this._trackVoice(0.3);
    }

    // Warm glowing lantern bell chime
    playLanternChime(idx = 0) {
      if (!this._canPlay()) return;
      const now = this.ctx.currentTime;
      const base = [659.25, 783.99, 987.77][idx % 3];
      [1, 2.01].forEach((mult, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base * mult, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(i === 0 ? 0.09 : 0.03, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + (i === 0 ? 0.9 : 0.45));

        osc.connect(gain);
        gain.connect(this.master);
        osc.start(now);
        osc.stop(now + 0.95);
      });
      this._trackVoice(0.95);
    }

    // Soft rustling leaves when tree/petals are touched
    playLeafRustle() {
      if (!this._canPlay() || !this.noiseBuf) return;
      const now = this.ctx.currentTime;
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(1600, now);
      f.frequency.exponentialRampToValueAtTime(900, now + 0.28);
      f.Q.value = 1.2;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.06, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
      n.connect(f);
      f.connect(g);
      g.connect(this.master);
      n.start(now, Math.random() * 1.1, 0.35);
      this._trackVoice(0.35);
    }

    // Expressive cute animal emotion sounds (happy, sleepy, sneeze, pout, amazed, bird, shake)
    playAnimalEmotion(emotion, species = 'capybara') {
      if (!this._canPlay()) return;
      const now = this.ctx.currentTime;
      if (now - this.lastVoiceAt < 0.14) return;
      this.lastVoiceAt = now;

      const pitchMul =
        species === 'bird' ? 1.75 :
        species === 'rabbit' ? 1.32 :
        species === 'monkey' ? 1.18 :
        species === 'penguin' ? 1.25 :
        species === 'redpanda' ? 1.12 : 0.82; // capybara warm low

      if (emotion === 'sneeze') {
        // Cute soft "a-choo!" breath + tiny squeak
        if (this.noiseBuf) {
          const n = this.ctx.createBufferSource();
          n.buffer = this.noiseBuf;
          const f = this.ctx.createBiquadFilter();
          f.type = 'bandpass';
          f.frequency.setValueAtTime(1850, now + 0.04);
          f.frequency.exponentialRampToValueAtTime(620, now + 0.22);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.11, now + 0.055);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
          n.connect(f);
          f.connect(g);
          g.connect(this.master);
          n.start(now, Math.random(), 0.26);
        }
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(420 * pitchMul, now);
        osc.frequency.exponentialRampToValueAtTime(760 * pitchMul, now + 0.06);
        osc.frequency.exponentialRampToValueAtTime(340 * pitchMul, now + 0.19);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.09, now + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now);
        osc.stop(now + 0.24);
        this._trackVoice(0.25);
        return;
      }

      if (emotion === 'pout' || emotion === 'shy') {
        // Cute soft descending "hmmph"
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(360 * pitchMul, now);
        osc.frequency.exponentialRampToValueAtTime(245 * pitchMul, now + 0.2);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.085, now + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now);
        osc.stop(now + 0.26);
        this._trackVoice(0.26);
        return;
      }

      if (emotion === 'shake') {
        // Fluttering water drops
        for (let i = 0; i < 4; i++) {
          const t = now + i * 0.055;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          const b = 380 + i * 85 + Math.random() * 60;
          osc.frequency.setValueAtTime(b, t);
          osc.frequency.exponentialRampToValueAtTime(b * 1.5, t + 0.05);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.05, t + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
          osc.connect(g);
          g.connect(this.master);
          osc.start(t);
          osc.stop(t + 0.07);
        }
        this._trackVoice(0.32);
        return;
      }

      if (emotion === 'amazed' || emotion === 'sparkle') {
        // Cheerful rising 2-note chirp
        [0, 0.09].forEach((dt, idx) => {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          const f = (idx === 0 ? 440 : 587) * pitchMul;
          osc.frequency.setValueAtTime(f, now + dt);
          osc.frequency.exponentialRampToValueAtTime(f * 1.18, now + dt + 0.11);
          g.gain.setValueAtTime(0.0001, now + dt);
          g.gain.linearRampToValueAtTime(0.085, now + dt + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, now + dt + 0.16);
          osc.connect(g);
          g.connect(this.master);
          osc.start(now + dt);
          osc.stop(now + dt + 0.18);
        });
        this._trackVoice(0.3);
        return;
      }

      // Default happy / cozy hum
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const f0 = (emotion === 'sleepy' ? 280 : 410) * pitchMul;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f0 * (emotion === 'sleepy' ? 0.88 : 1.24), now + 0.18);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.075, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.26);
      this._trackVoice(0.26);
    }

    // Dreamy harp arpeggio when discovering a magical bath blend (Sunset, Emerald, Rainbow, etc.)
    playMagicChord(kind = 'rainbow') {
      if (!this._canPlay()) return;
      const now = this.ctx.currentTime;
      const chords = {
        sunset: [523.25, 659.25, 783.99, 987.77],
        emerald: [587.33, 739.99, 880.0, 1174.66],
        sakura: [523.25, 659.25, 880.0, 1046.5],
        soda: [659.25, 783.99, 1046.5, 1318.51],
        bubble: [587.33, 783.99, 987.77, 1174.66],
        rainbow: [523.25, 659.25, 783.99, 987.77, 1174.66, 1318.51],
      };
      const notes = chords[kind] || chords.rainbow;
      notes.forEach((freq, i) => {
        const t = now + i * 0.085;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.075, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
        osc.connect(g);
        g.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.9);
      });
      this._trackVoice(1.3);
    }
  }

  Onsen.SoundEngine = SoundEngine;
})();

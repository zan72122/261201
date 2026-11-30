(function () {
  'use strict';

  const JellySea = (window.JellySea = window.JellySea || {});

  // Pentatonic scale (C major / A minor warm pastel underwater feel)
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
      this.filter = null;
      this.unlocked = false;
      this.lastPlay = Object.create(null);
      this.activeVoices = 0;
      this.maxVoices = 14;
      this.noiseBuffer = null;
      this.ambientStarted = false;
      this.waterGain = null;
      this.waterFilter = null;
      this.waterTarget = 0;
    }

    unlock() {
      if (this.unlocked && this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(function () {});
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      try {
        this.ctx = new AudioCtx();
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 18;
        comp.ratio.value = 4;
        comp.attack.value = 0.01;
        comp.release.value = 0.2;

        this.filter = this.ctx.createBiquadFilter();
        this.filter.type = 'lowpass';
        this.filter.frequency.value = 2400;
        this.filter.Q.value = 0.6;

        this.master = this.ctx.createGain();
        this.master.gain.value = 0.28;

        this.filter.connect(comp);
        comp.connect(this.master);
        this.master.connect(this.ctx.destination);

        this._buildNoiseBuffer();
        this._startAmbient();

        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(function () {});
        }
        this.unlocked = true;
      } catch (e) {
        this.unlocked = false;
      }
    }

    _buildNoiseBuffer() {
      if (!this.ctx) return;
      const sampleRate = this.ctx.sampleRate;
      const len = sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, sampleRate);
      const data = buf.getChannelData(0);
      // Soft pink-ish filtered noise
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.02) * 1.4;
      }
      this.noiseBuffer = buf;
    }

    _startAmbient() {
      if (!this.ctx || this.ambientStarted || !this.noiseBuffer) return;
      this.ambientStarted = true;

      const now = this.ctx.currentTime;

      // Very gentle underwater current wash controlled by drag speed
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      const wf = this.ctx.createBiquadFilter();
      wf.type = 'bandpass';
      wf.frequency.value = 340;
      wf.Q.value = 1.4;

      const wg = this.ctx.createGain();
      wg.gain.value = 0.008;

      src.connect(wf);
      wf.connect(wg);
      wg.connect(this.filter);
      src.start(now);

      this.waterFilter = wf;
      this.waterGain = wg;

      // Whisper-soft oceanic harmonic bed (C3 + G3)
      const freqs = [130.81, 196.00];
      for (let i = 0; i < freqs.length; i++) {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freqs[i];

        const lfo = this.ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 0.09 + i * 0.04;
        const lfoGain = this.ctx.createGain();
        lfoGain.gain.value = 0.006;

        const g = this.ctx.createGain();
        g.gain.value = 0.015;

        lfo.connect(lfoGain);
        lfoGain.connect(g.gain);
        osc.connect(g);
        g.connect(this.filter);

        osc.start(now);
        lfo.start(now);
      }
    }

    _canPlay(key, minGapMs) {
      if (!this.unlocked || !this.ctx || this.ctx.state !== 'running') return false;
      if (this.activeVoices >= this.maxVoices) return false;
      const now = performance.now();
      const prev = this.lastPlay[key] || 0;
      if (now - prev < minGapMs) return false;
      this.lastPlay[key] = now;
      return true;
    }

    _trackVoice(durationSec) {
      this.activeVoices++;
      setTimeout(() => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
      }, Math.ceil(durationSec * 1000) + 40);
    }

    // Update smooth underwater drag swoosh
    setWaterFlow(intensity) {
      if (!this.unlocked || !this.ctx || !this.waterGain || !this.waterFilter) return;
      const clamped = Math.max(0, Math.min(1, intensity));
      const now = this.ctx.currentTime;
      const targetGain = 0.008 + clamped * 0.14;
      const targetFreq = 260 + clamped * 580;
      this.waterGain.gain.setTargetAtTime(targetGain, now, 0.08);
      this.waterFilter.frequency.setTargetAtTime(targetFreq, now, 0.08);
    }

    // Soft squishy jelly bounce ("puyo~")
    playJellyBoing(sizeTier, energy) {
      if (!this._canPlay('boing', 85)) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const tier = Math.max(1, Math.min(5, sizeTier || 1));
      const baseFreq = 420 - (tier - 1) * 58 + (Math.random() - 0.5) * 32;
      const e = Math.max(0.3, Math.min(1, energy || 0.7));

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * 0.72, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.24, now + 0.075);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.92, now + 0.17);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.04, now + 0.28);

      const over = ctx.createOscillator();
      over.type = 'triangle';
      over.frequency.setValueAtTime(baseFreq * 1.5, now);
      over.frequency.exponentialRampToValueAtTime(baseFreq * 2.0, now + 0.09);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.22 * e, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

      const og = ctx.createGain();
      og.gain.setValueAtTime(0.001, now);
      og.gain.linearRampToValueAtTime(0.05 * e, now + 0.015);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      osc.connect(g);
      over.connect(og);
      g.connect(this.filter);
      og.connect(this.filter);

      osc.start(now);
      over.start(now);
      osc.stop(now + 0.36);
      over.stop(now + 0.18);
      this._trackVoice(0.36);
    }

    // Lush pentatonic merge chime + soft jelly bloop
    playMerge(newTier, mergeType) {
      if (!this._canPlay('merge', 130)) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const tier = Math.max(2, Math.min(5, newTier || 2));

      // Soft liquid bloop first
      const bloop = ctx.createOscillator();
      bloop.type = 'sine';
      const bloopStart = 220 - (tier - 2) * 24;
      bloop.frequency.setValueAtTime(bloopStart, now);
      bloop.frequency.exponentialRampToValueAtTime(bloopStart * 2.1, now + 0.14);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.001, now);
      bg.gain.linearRampToValueAtTime(0.18, now + 0.03);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      bloop.connect(bg);
      bg.connect(this.filter);
      bloop.start(now);
      bloop.stop(now + 0.24);
      this._trackVoice(0.24);

      // Warm bell/kalimba arpeggio depending on mergeType and tier
      const rootIdx = Math.max(0, Math.min(5, (6 - tier) + (mergeType === 'spin' ? 2 : mergeType === 'bounce' ? 1 : 0)));
      const notes = tier >= 4
        ? [PENTATONIC[rootIdx], PENTATONIC[rootIdx + 2], PENTATONIC[rootIdx + 4], PENTATONIC[rootIdx + 5]]
        : [PENTATONIC[rootIdx], PENTATONIC[rootIdx + 2], PENTATONIC[rootIdx + 3]];

      for (let i = 0; i < notes.length; i++) {
        const t = now + 0.04 + i * 0.075;
        const osc = ctx.createOscillator();
        osc.type = i % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(notes[i], t);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.13 - i * 0.015, t + 0.025);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.72);

        osc.connect(g);
        g.connect(this.filter);
        osc.start(t);
        osc.stop(t + 0.75);
        this._trackVoice(0.75);
      }
    }

    // Playful bubbly split ("puru-purun!")
    playSplit() {
      if (!this._canPlay('split', 140)) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;

      const freqs = [540, 680];
      for (let i = 0; i < 2; i++) {
        const t = now + i * 0.08;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freqs[i] * 0.75, t);
        osc.frequency.exponentialRampToValueAtTime(freqs[i] * 1.45, t + 0.075);
        osc.frequency.exponentialRampToValueAtTime(freqs[i] * 1.05, t + 0.16);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.19, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

        osc.connect(g);
        g.connect(this.filter);
        osc.start(t);
        osc.stop(t + 0.24);
        this._trackVoice(0.24);
      }
    }

    // Delicate bubble pop ("plip!")
    playBubble(pitchScale) {
      if (!this._canPlay('bubble', 65)) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const f = (460 + Math.random() * 260) * (pitchScale || 1);

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * 0.72, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.65, now + 0.065);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

      osc.connect(g);
      g.connect(this.filter);
      osc.start(now);
      osc.stop(now + 0.11);
      this._trackVoice(0.11);
    }

    // Character emotional reaction chirps
    playEmotion(kind) {
      if (!this._canPlay('emo_' + kind, 240)) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;

      if (kind === 'pouty') {
        // Cute soft grumpy low wobble ("buh-buh")
        for (let i = 0; i < 2; i++) {
          const t = now + i * 0.11;
          const osc = ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(210 - i * 25, t);
          osc.frequency.exponentialRampToValueAtTime(145, t + 0.09);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.12, t + 0.015);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
          osc.connect(g);
          g.connect(this.filter);
          osc.start(t);
          osc.stop(t + 0.14);
          this._trackVoice(0.14);
        }
      } else if (kind === 'surprised') {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(380, now);
        osc.frequency.exponentialRampToValueAtTime(620, now + 0.11);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.11, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(g);
        g.connect(this.filter);
        osc.start(now);
        osc.stop(now + 0.18);
        this._trackVoice(0.18);
      } else if (kind === 'happy') {
        const idx = 4 + Math.floor(Math.random() * 4);
        const notes = [PENTATONIC[idx], PENTATONIC[idx + 2]];
        for (let i = 0; i < 2; i++) {
          const t = now + i * 0.07;
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(notes[i], t);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.1, t + 0.015);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
          osc.connect(g);
          g.connect(this.filter);
          osc.start(t);
          osc.stop(t + 0.26);
          this._trackVoice(0.26);
        }
      } else if (kind === 'shy') {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(580, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.12);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.08, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(g);
        g.connect(this.filter);
        osc.start(now);
        osc.stop(now + 0.18);
        this._trackVoice(0.18);
      }
    }

    // Seaweed / Coral gentle marimba chime
    playFloraChime(index) {
      if (!this._canPlay('flora', 110)) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const note = PENTATONIC[(index || 0) % PENTATONIC.length];

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.12, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      osc.connect(g);
      g.connect(this.filter);
      osc.start(now);
      osc.stop(now + 0.48);
      this._trackVoice(0.48);
    }

    // Deep resonant gentle whale song
    playWhaleSong() {
      if (!this._canPlay('whale', 6000)) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(146.83, now);
      osc.frequency.exponentialRampToValueAtTime(196.0, now + 1.2);
      osc.frequency.exponentialRampToValueAtTime(130.81, now + 2.9);

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(293.66, now);
      osc2.frequency.exponentialRampToValueAtTime(392.0, now + 1.2);
      osc2.frequency.exponentialRampToValueAtTime(261.63, now + 2.9);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.8);
      g.gain.exponentialRampToValueAtTime(0.001, now + 3.2);

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.001, now);
      g2.gain.linearRampToValueAtTime(0.035, now + 0.9);
      g2.gain.exponentialRampToValueAtTime(0.001, now + 3.0);

      osc.connect(g);
      osc2.connect(g2);
      g.connect(this.filter);
      g2.connect(this.filter);

      osc.start(now);
      osc2.start(now);
      osc.stop(now + 3.3);
      osc2.stop(now + 3.1);
      this._trackVoice(3.3);
    }

    // Reef milestone bloom shimmer
    playBloomChord() {
      if (!this._canPlay('bloom', 1200)) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const chord = [392.0, 493.88, 587.33, 783.99, 987.77];
      for (let i = 0; i < chord.length; i++) {
        const t = now + i * 0.09;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(chord[i], t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.09, t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, t + 1.15);
        osc.connect(g);
        g.connect(this.filter);
        osc.start(t);
        osc.stop(t + 1.2);
        this._trackVoice(1.2);
      }
    }
  }

  JellySea.SoundEngine = SoundEngine;
})();

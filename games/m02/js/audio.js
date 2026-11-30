(function () {
  'use strict';

  const M02 = (window.M02 = window.M02 || {});

  // Soft pentatonic frequencies (C4 - G5) for soothing wooden/kalimba chimes
  const PENTA = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.muted = false;
      this.noiseBuf = null;
      this.lastRubSound = 0;
      this.lastSparkleSound = 0;
      this.lastDripSound = 0;
      this.lastVoiceSound = 0;
      this.rubNode = null;
      this.rubGain = null;
      this.rubFilter = null;
      this.rainGain = null;
    }

    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        try {
          this.ctx = new AC();
          this.master = this.ctx.createGain();
          this.master.gain.value = this.muted ? 0 : 0.42;

          // Gentle lowpass on master so nothing is ever harsh or piercing
          const masterLP = this.ctx.createBiquadFilter();
          masterLP.type = 'lowpass';
          masterLP.frequency.value = 4200;
          masterLP.Q.value = 0.5;

          this.master.connect(masterLP);
          masterLP.connect(this.ctx.destination);

          this._createNoiseBuffer();
          this._setupContinuousRub();
          this._setupRainAmbience();
        } catch (e) {
          this.ctx = null;
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    setMuted(flag) {
      this.muted = !!flag;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.05);
      }
    }

    _createNoiseBuffer() {
      const sr = this.ctx.sampleRate;
      const len = sr * 2;
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      // Warm pink-ish filtered noise
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        data[i] = (b0 + b1 + b2 + w * 0.12) * 0.65;
      }
      this.noiseBuf = buf;
    }

    _setupContinuousRub() {
      if (!this.ctx || !this.noiseBuf) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 700;
      filter.Q.value = 1.4;

      const gain = this.ctx.createGain();
      gain.gain.value = 0;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start();

      this.rubNode = src;
      this.rubFilter = filter;
      this.rubGain = gain;
    }

    _setupRainAmbience() {
      if (!this.ctx || !this.noiseBuf) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1350;
      filter.Q.value = 0.7;

      const gain = this.ctx.createGain();
      gain.gain.value = 0;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start();

      this.rainGain = gain;
    }

    setRainLevel(level) {
      if (!this.ctx || !this.rainGain) return;
      const target = this.muted ? 0 : M02.clamp(level, 0, 1) * 0.09;
      this.rainGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.35);
    }

    // Continuous tactile rubbing texture that evolves from rough grit -> silky -> glossy hum
    updateRub(intensity, polish, moisture, usingCloth) {
      if (!this.ctx || !this.rubGain || !this.rubFilter) return;
      const now = this.ctx.currentTime;
      const clamped = M02.clamp(intensity, 0, 1);
      if (clamped < 0.03 || this.muted) {
        this.rubGain.gain.setTargetAtTime(0, now, 0.06);
        return;
      }

      // Rough = lower gritty freq, Smooth/Glossy = airy soft silky freq, Wet = low soft squish
      let freq = M02.lerp(560, 1750, polish);
      let q = M02.lerp(1.1, 2.6, polish);
      if (usingCloth) {
        freq *= 1.18;
        q = 1.9;
      }
      if (moisture > 0.72) {
        freq = 360;
        q = 2.2;
      }
      const vol = clamped * (usingCloth ? 0.14 : 0.17) * M02.lerp(1.0, 0.65, polish);
      this.rubFilter.frequency.setTargetAtTime(freq, now, 0.05);
      this.rubFilter.Q.setTargetAtTime(q, now, 0.05);
      this.rubGain.gain.setTargetAtTime(vol, now, 0.04);

      // Gentle crystalline chime when rubbing a very glossy ball
      if (polish > 0.72 && now - this.lastSparkleSound > 0.55 && Math.random() < clamped * 0.35) {
        this.lastSparkleSound = now;
        this.playSparkle(0.35 + polish * 0.45);
      }
    }

    playSoilScoop(softness) {
      if (!this.ctx || this.muted || !this.noiseBuf) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;

      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(softness ? 1150 : 680, now);
      f.frequency.exponentialRampToValueAtTime(softness ? 1650 : 420, now + 0.16);
      f.Q.value = 1.2;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.22, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

      src.connect(f);
      f.connect(g);
      g.connect(this.master);
      src.start(now, Math.random() * 1.2, 0.22);
    }

    playMudPlop(weight) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const base = M02.lerp(175, 115, M02.clamp(weight || 0.5, 0, 1));
      osc.frequency.setValueAtTime(base * 1.35, now);
      osc.frequency.exponentialRampToValueAtTime(base * 0.68, now + 0.14);

      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.24, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.18);
    }

    playWaterDrop(pitchScale) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      if (now - this.lastDripSound < 0.07) return;
      this.lastDripSound = now;

      const p = pitchScale || M02.rand(0.88, 1.22);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420 * p, now);
      osc.frequency.exponentialRampToValueAtTime(920 * p, now + 0.085);

      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    playWaterSplash() {
      if (!this.ctx || this.muted || !this.noiseBuf) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;

      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(900, now);
      f.frequency.exponentialRampToValueAtTime(1900, now + 0.18);
      f.Q.value = 1.6;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      src.connect(f);
      f.connect(g);
      g.connect(this.master);
      src.start(now, Math.random(), 0.28);

      this.playWaterDrop(1.05);
      setTimeout(() => this.playWaterDrop(1.28), 65);
    }

    playCrack() {
      if (!this.ctx || this.muted || !this.noiseBuf) return;
      const now = this.ctx.currentTime;
      // Soft delicate ceramic-clay tick
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 1600;
      f.Q.value = 3.2;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.22, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      src.connect(f);
      f.connect(g);
      g.connect(this.master);
      src.start(now, Math.random(), 0.1);
    }

    playHeal() {
      if (!this.ctx || this.muted) return;
      const notes = [392.0, 493.88, 587.33];
      notes.forEach((freq, i) => {
        this._playBell(freq, 0.11, i * 0.075, 0.45);
      });
    }

    playSparkle(level) {
      if (!this.ctx || this.muted) return;
      const idx = Math.min(PENTA.length - 1, Math.floor(M02.rand(4, PENTA.length)));
      const freq = PENTA[idx] * (Math.random() < 0.35 ? 2 : 1);
      this._playBell(freq, 0.09 * (level || 0.8), 0, 0.38);
    }

    playStageUp(stageIndex) {
      if (!this.ctx || this.muted) return;
      const chords = [
        [261.63, 329.63],
        [329.63, 392.0, 523.25],
        [392.0, 523.25, 659.25, 783.99],
      ];
      const chord = chords[M02.clamp(stageIndex, 0, chords.length - 1)];
      chord.forEach((freq, i) => {
        this._playBell(freq, 0.13, i * 0.07, 0.65);
      });
    }

    playShelfPlace(polish, radius) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      // Warm wooden knock
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const base = M02.lerp(210, 140, M02.clamp((radius - 34) / 36, 0, 1));
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 0.55, now + 0.09);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.24, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.12);

      // Gentle chime based on luster
      const idx = Math.min(PENTA.length - 1, Math.floor(polish * (PENTA.length - 1)));
      this._playBell(PENTA[idx], 0.12 + polish * 0.06, 0.04, 0.65);
      if (polish > 0.78) {
        this._playBell(PENTA[Math.min(PENTA.length - 1, idx + 2)], 0.1, 0.12, 0.7);
      }
    }

    playShelfTap(polish, slotIndex) {
      if (!this.ctx || this.muted) return;
      const freq = PENTA[slotIndex % PENTA.length] * (polish > 0.75 ? 1.5 : 1.0);
      this._playBell(freq, 0.12, 0, 0.5);
    }

    playBrush() {
      if (!this.ctx || this.muted || !this.noiseBuf) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = 1400;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      src.connect(f);
      f.connect(g);
      g.connect(this.master);
      src.start(now, Math.random(), 0.16);
    }

    playDandelionBlow() {
      if (!this.ctx || this.muted || !this.noiseBuf) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(800, now);
      f.frequency.linearRampToValueAtTime(1600, now + 0.25);
      f.Q.value = 2.0;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      src.connect(f);
      f.connect(g);
      g.connect(this.master);
      src.start(now, 0, 0.36);
    }

    // Soft cute character emotions (ocarina / flute-like gentle chirps)
    playMoleVoice(mood) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      if (now - this.lastVoiceSound < 0.28) return;
      this.lastVoiceSound = now;

      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';

      if (mood === 'happy' || mood === 'overjoyed') {
        osc.frequency.setValueAtTime(410, now);
        osc.frequency.exponentialRampToValueAtTime(620, now + 0.09);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.19);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.13, now + 0.025);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      } else if (mood === 'amazed') {
        osc.frequency.setValueAtTime(480, now);
        osc.frequency.exponentialRampToValueAtTime(720, now + 0.14);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.12, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      } else if (mood === 'worried' || mood === 'sad') {
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(295, now + 0.22);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.11, now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      } else if (mood === 'grumpy') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(250, now);
        osc.frequency.linearRampToValueAtTime(195, now + 0.08);
        osc.frequency.linearRampToValueAtTime(280, now + 0.16);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.12, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      } else {
        // Gentle curious pip
        osc.frequency.setValueAtTime(380, now);
        osc.frequency.exponentialRampToValueAtTime(470, now + 0.09);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.09, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      }

      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.28);
    }

    playBirdChirp() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      for (let i = 0; i < 2; i++) {
        const t = now + i * 0.13;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1450 + i * 180, t);
        osc.frequency.exponentialRampToValueAtTime(2050 + i * 120, t + 0.06);
        osc.frequency.exponentialRampToValueAtTime(1600, t + 0.095);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.055, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc.connect(g);
        g.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.11);
      }
    }

    _playBell(freq, vol, delay, dur) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime + (delay || 0);
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const g = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, now);

      const g2 = this.ctx.createGain();
      g2.gain.value = 0.18;

      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur);

      osc.connect(g);
      osc2.connect(g2);
      g2.connect(g);
      g.connect(this.master);

      osc.start(now);
      osc2.start(now);
      osc.stop(now + dur + 0.02);
      osc2.stop(now + dur + 0.02);
    }
  }

  M02.SoundEngine = SoundEngine;
})();

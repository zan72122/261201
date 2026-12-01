(function (global) {
  'use strict';

  class LivingRoomAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.noiseBuf = null;
      this.enabled = true;
      this.lastSlideSound = 0;
      this.musicTimers = [];
    }

    unlock() {
      if (!this.enabled) return;
      try {
        if (!this.ctx) {
          const AC = global.AudioContext || global.webkitAudioContext;
          if (!AC) return;
          this.ctx = new AC();

          const comp = this.ctx.createDynamicsCompressor();
          comp.threshold.value = -16;
          comp.knee.value = 18;
          comp.ratio.value = 4;

          this.master = this.ctx.createGain();
          this.master.gain.value = 0.52;
          this.master.connect(comp);
          comp.connect(this.ctx.destination);
          this._buildNoise();
        }
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      } catch (_) {}
    }

    setEnabled(on) {
      this.enabled = !!on;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.enabled ? 0.52 : 0.0001, this.ctx.currentTime, 0.03);
      }
      if (!this.enabled) this.stopMusicBox();
    }

    _ready() {
      if (!this.enabled) return false;
      this.unlock();
      return !!(this.ctx && this.master);
    }

    _buildNoise() {
      const len = Math.floor(this.ctx.sampleRate * 1.2);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
    }

    _tone(freq, start, dur, type, vol, endFreq) {
      if (!this._ready()) return;
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(Math.max(40, freq), start);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + dur);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(vol, start + Math.min(0.015, dur * 0.2));
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    }

    _noise(start, dur, freq, q, vol, endFreq) {
      if (!this._ready() || !this.noiseBuf) return;
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(freq, start);
      if (endFreq) filt.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
      filt.Q.value = q || 2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(vol, start + Math.min(0.02, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      src.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      src.start(start);
      src.stop(start + dur + 0.02);
    }

    // Crisp wall light switch click ("パチッ！")
    playSwitchClick() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      this._noise(now, 0.025, 2800, 1.5, 0.34, 1400);
      this._tone(1650, now, 0.018, 'square', 0.1, 600);
      this._noise(now + 0.032, 0.02, 2100, 2.0, 0.24, 900);
    }

    // Heavy plastic flashlight button click ("カチッ！")
    playFlashlightClick(pitch) {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const p = pitch || 1;
      this._noise(now, 0.022, 2300 * p, 2.2, 0.28, 1200 * p);
      this._tone(920 * p, now, 0.025, 'triangle', 0.14, 420 * p);
    }

    // Soft fabric curtain sliding ("シャーッ")
    playCurtainSlide() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      this._noise(now, 0.65, 1100, 1.2, 0.14, 650);
      this._noise(now + 0.05, 0.55, 2200, 2.4, 0.07, 1500);
    }

    // Wooden table placement thud ("コトン")
    playWoodPlace(weight) {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const base = weight === 'light' ? 280 : 195;
      this._tone(base, now, 0.09, 'triangle', 0.24, base * 0.62);
      this._noise(now, 0.03, 950, 2.0, 0.14, 420);
    }

    // Gentle wooden table slide whisper (throttled)
    playWoodSlide() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      if (now - this.lastSlideSound < 0.11) return;
      this.lastSlideSound = now;
      this._noise(now, 0.05, 720, 2.6, 0.045, 500);
    }

    // Gentle real housecat meow ("ニャー")
    playCatMeow() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(490, now + 0.42);
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(1250, now);
      filt.frequency.exponentialRampToValueAtTime(1750, now + 0.16);
      filt.frequency.exponentialRampToValueAtTime(1100, now + 0.42);
      filt.Q.value = 3.2;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.24, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.46);
    }

    // Glass water pitcher clink & water slosh
    playGlassSplash() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      // Clear glass tink
      this._tone(1760, now, 0.28, 'sine', 0.15);
      this._tone(2640, now + 0.005, 0.16, 'sine', 0.07);
      // Soft water slosh ripples
      this._noise(now + 0.02, 0.22, 1300, 3.2, 0.12, 2400);
      this._tone(420, now + 0.06, 0.08, 'sine', 0.1, 690);
      this._tone(540, now + 0.13, 0.08, 'sine', 0.08, 820);
    }

    // Paper pinwheel fluttering spin
    playPinwheelSpin() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      for (let i = 0; i < 6; i++) {
        this._noise(now + i * 0.048, 0.045, 1600 + i * 110, 2.5, 0.095);
      }
    }

    // Real soap bubble blow & delicate wet pop
    playBubbleBlow() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      this._noise(now, 0.18, 1200, 3.5, 0.08, 2200);
      [0.05, 0.13, 0.21].forEach((off, i) => {
        const f = 480 + i * 165;
        this._tone(f, now + off, 0.065, 'sine', 0.14, f * 1.65);
      });
    }

    playBubblePop() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      this._tone(580 + Math.random() * 240, now, 0.045, 'sine', 0.15, 1280);
    }

    // Potted plant leaf rustle
    playLeafRustle() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      this._noise(now, 0.18, 2600, 1.4, 0.12, 1600);
      this._noise(now + 0.09, 0.16, 2100, 1.8, 0.08, 1300);
    }

    // Wooden rocking horse clack-clack ("コトン、コトン")
    playWoodRock() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      this._tone(240, now, 0.075, 'triangle', 0.22, 170);
      this._tone(310, now + 0.17, 0.075, 'triangle', 0.18, 210);
      this._noise(now, 0.025, 1100, 2.2, 0.1);
      this._noise(now + 0.17, 0.025, 1200, 2.2, 0.08);
    }

    // Enamel kettle lid rattle & gentle steam hiss
    playKettleSteam() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      this._tone(1180, now, 0.055, 'triangle', 0.12, 920);
      this._tone(1340, now + 0.06, 0.05, 'triangle', 0.1, 1020);
      this._noise(now + 0.04, 0.42, 3400, 2.2, 0.085, 2600);
    }

    // Umbrella opening/closing fabric whoosh + latch click
    playUmbrellaClick() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      this._noise(now, 0.18, 950, 1.5, 0.16, 2100);
      this._tone(1280, now + 0.11, 0.03, 'triangle', 0.16, 620);
    }

    // Desk fan breeze gust
    playFanBreeze() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      this._noise(now, 0.9, 680, 1.6, 0.13, 1450);
      this._noise(now + 0.2, 0.75, 1450, 1.8, 0.09, 620);
    }

    // Gentle living-room wall clock tick when sunset steps forward
    playSunsetStep(step) {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const notes = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
      const f = notes[Math.max(0, Math.min(notes.length - 1, (step || 1) - 1))];
      // Soft wooden marimba / wall chime
      this._tone(f, now, 0.32, 'sine', 0.11);
      this._tone(f * 2, now + 0.01, 0.16, 'sine', 0.04);
    }

    // Cozy acoustic wooden music-box / kalimba melody for the Night Living Room Shadow Theater!
    startMusicBox(onBeat) {
      this.stopMusicBox();
      // Warm gentle C major music box arpeggio (~14s)
      const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
      const melody = [
        5, 4, 3, 2,  3, 4, 5, 7,
        6, 5, 4, 3,  4, 5, 3, 2,
        5, 7, 8, 7,  6, 5, 4, 5,
        3, 4, 5, 7,  5, 3, 2, 5
      ];
      const bass = [
        0, -1, 2, -1,  0, -1, 3, -1,
        1, -1, 3, -1,  0, -1, 2, -1,
        0, -1, 4, -1,  2, -1, 3, -1,
        1, -1, 3, -1,  0, -1, 2, 0
      ];
      const stepMs = 420;

      melody.forEach((n, i) => {
        const tid = setTimeout(() => {
          if (this._ready()) {
            const now = this.ctx.currentTime;
            const f = scale[n];
            // Acoustic music-box tine pluck
            this._tone(f, now, 0.52, 'sine', 0.14);
            this._tone(f * 3, now, 0.11, 'sine', 0.035);
            if (bass[i] >= 0) {
              this._tone(scale[bass[i]] * 0.5, now, 0.58, 'triangle', 0.11);
            }
          }
          if (onBeat) onBeat(i);
        }, i * stepMs);
        this.musicTimers.push(tid);
      });
    }

    stopMusicBox() {
      this.musicTimers.forEach((t) => clearTimeout(t));
      this.musicTimers = [];
    }
  }

  global.RoomAudio = new LivingRoomAudio();
})(window);

(function () {
  'use strict';

  // Pentatonic frequencies (C major / warm dreamy lullaby scale)
  const SCALE = [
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
    1046.50, // C6
    1174.66, // D6
    1318.51, // E6
  ];

  const LULLABY_NOTES = [
    5, 7, 8, 7, 9, 8, 7, 5,
    6, 8, 9, 8, 10, 8, 7, 6,
  ];
  const BASS_NOTES = [130.81, 174.61, 196.00, 146.83]; // C3, F3, G3, D3

  class DreamAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.muted = false;
      this.unlocked = false;
      this.step = 0;
      this.loopTimer = null;
      this.activeDreamsCount = 0;
      this.festActive = false;
      this.skyMode = false;
      this.noiseBuffer = null;
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.72;

        // Soft limiter / compressor so overlapping sounds never clip
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 18;
        comp.ratio.value = 4;
        comp.attack.value = 0.005;
        comp.release.value = 0.15;

        this.master.connect(comp);
        comp.connect(this.ctx.destination);
        this.noiseBuffer = this._createNoiseBuffer();
      }

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }

      if (!this.unlocked) {
        this.unlocked = true;
        this._startLullaby();
      }
    }

    setMuted(muted) {
      this.muted = muted;
      if (this.master && this.ctx) {
        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setTargetAtTime(muted ? 0 : 0.72, now, 0.04);
      }
    }

    setMood(swappedCount, festActive, skyMode) {
      this.activeDreamsCount = swappedCount;
      this.festActive = festActive;
      this.skyMode = !!skyMode;
    }

    _createNoiseBuffer() {
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * 0.4);
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buf;
    }

    _startLullaby() {
      if (this.loopTimer) return;
      const tick = () => {
        if (this.ctx && this.ctx.state === 'running' && !this.muted) {
          this._playLullabyStep();
        }
        const interval = this.festActive ? 390 : 620;
        this.loopTimer = window.setTimeout(tick, interval);
      };
      this.loopTimer = window.setTimeout(tick, 400);
    }

    _playLullabyStep() {
      const now = this.ctx.currentTime;
      const idx = this.step % LULLABY_NOTES.length;

      // Soft warm pad bass every 4 steps
      if (idx % 4 === 0) {
        const bassFreq = BASS_NOTES[(idx / 4) % BASS_NOTES.length];
        this._tone(bassFreq, now, 1.8, 'sine', 0.045, 0.25);
      }

      // Music-box melody note (plays on most steps with gentle breathing pauses)
      if (this.festActive || idx % 2 === 0 || idx % 5 === 3) {
        const noteFreq = SCALE[LULLABY_NOTES[idx]];
        const vol = this.festActive ? 0.065 : 0.045;
        this._bell(noteFreq, now, 0.95, vol);
      }

      // Extra whimsical harmony sparkle when sleepers are swapped
      if (this.activeDreamsCount >= 2 && idx % 3 === 1) {
        const sparkle = SCALE[7 + ((idx + this.activeDreamsCount) % 6)];
        this._tone(sparkle, now + 0.09, 0.55, 'triangle', 0.028, 0.02);
      }

      // Festive gentle pluck arpeggio during Dream-Fest or Big Dream Sky
      if ((this.festActive || this.skyMode) && idx % 2 === 1) {
        const f = SCALE[5 + ((idx * 2) % 7)];
        this._tone(f, now + 0.06, 0.48, 'sine', this.skyMode ? 0.045 : 0.04, 0.015);
      }

      // Airy high celestial shimmer in Big Dream Sky
      if (this.skyMode && idx % 4 === 2) {
        const hi = SCALE[9 + (idx % 4)];
        this._bell(hi, now + 0.14, 0.95, 0.032);
      }

      this.step++;
    }

    _tone(freq, startTime, duration, type, volume, attack) {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      const att = attack || 0.012;
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + att);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.04);
    }

    _bell(freq, startTime, duration, volume) {
      this._tone(freq, startTime, duration, 'sine', volume, 0.008);
      this._tone(freq * 2, startTime, duration * 0.45, 'triangle', volume * 0.25, 0.005);
    }

    _slide(f0, f1, startTime, duration, type, volume) {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(f0, startTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), startTime + duration);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.03);
    }

    _softPuff(startTime, duration, centerFreq, volume) {
      if (!this.ctx || !this.master || !this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(centerFreq, startTime);
      filter.Q.value = 3.2;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(startTime);
      src.stop(startTime + duration + 0.02);
    }

    playGrab(dreamType) {
      this.unlock();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const baseMap = { tea: 440, dance: 392, yarn: 330, ocean: 494, star: 587 };
      const base = baseMap[dreamType] || 440;
      this._slide(base * 0.72, base * 1.18, now, 0.16, 'sine', 0.16);
      this._bell(base * 1.5, now + 0.04, 0.35, 0.06);
    }

    playDropBack() {
      this.unlock();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      this._slide(460, 320, now, 0.16, 'sine', 0.11);
      this._slide(320, 410, now + 0.1, 0.14, 'sine', 0.09);
    }

    playSwap(dreamType, isNewDiscovery) {
      this.unlock();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;

      // Squishy gulp-pop
      this._slide(280, 620, now, 0.11, 'sine', 0.18);
      this._slide(520, 740, now + 0.08, 0.12, 'triangle', 0.12);

      // Dream-themed playful motif
      if (dreamType === 'tea') {
        this._softPuff(now + 0.08, 0.25, 1600, 0.07);
        this._slide(680, 980, now + 0.12, 0.28, 'sine', 0.11);
        this._bell(784, now + 0.24, 0.55, 0.11);
      } else if (dreamType === 'dance') {
        // Bouncy marimba tap-tap-hop
        this._tone(523.25, now + 0.10, 0.14, 'triangle', 0.18, 0.005);
        this._tone(659.25, now + 0.21, 0.14, 'triangle', 0.18, 0.005);
        this._tone(783.99, now + 0.32, 0.28, 'triangle', 0.20, 0.005);
      } else if (dreamType === 'yarn') {
        // Warm cozy harp-purr
        this._slide(210, 260, now + 0.08, 0.22, 'triangle', 0.12);
        this._bell(523.25, now + 0.12, 0.45, 0.10);
        this._bell(659.25, now + 0.20, 0.45, 0.10);
        this._bell(880.00, now + 0.28, 0.60, 0.11);
      } else if (dreamType === 'ocean') {
        // Watery bubble-plops
        this._slide(360, 760, now + 0.10, 0.09, 'sine', 0.15);
        this._slide(480, 960, now + 0.19, 0.09, 'sine', 0.14);
        this._slide(590, 1180, now + 0.28, 0.11, 'sine', 0.13);
      } else if (dreamType === 'star') {
        // Twinkling celesta glissando
        [587.33, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          this._bell(f, now + 0.09 + i * 0.065, 0.65, 0.11);
        });
      }

      if (isNewDiscovery) {
        [659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
          this._bell(f, now + 0.36 + i * 0.075, 0.8, 0.12);
        });
      }
    }

    playTickle(sleeperId, dreamType) {
      this.unlock();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;

      // Squishy bounce
      this._slide(310, 560, now, 0.12, 'sine', 0.14);
      this._slide(540, 390, now + 0.09, 0.14, 'sine', 0.11);

      if (sleeperId === 'teapot') {
        this._softPuff(now + 0.05, 0.2, 1800, 0.06);
        this._slide(720, 890, now + 0.06, 0.18, 'sine', 0.09);
      } else if (sleeperId === 'boots') {
        this._tone(440, now + 0.06, 0.09, 'triangle', 0.15, 0.004);
        this._tone(587.33, now + 0.15, 0.12, 'triangle', 0.15, 0.004);
      } else if (sleeperId === 'cat') {
        // Cozy purr-chirp
        this._slide(240, 360, now + 0.04, 0.14, 'triangle', 0.12);
        this._slide(480, 660, now + 0.14, 0.13, 'sine', 0.10);
      } else if (sleeperId === 'fish') {
        this._slide(420, 880, now + 0.05, 0.10, 'sine', 0.14);
        this._slide(520, 1040, now + 0.14, 0.10, 'sine', 0.12);
      } else if (sleeperId === 'moon') {
        this._bell(783.99, now + 0.04, 0.55, 0.12);
        this._bell(1046.5, now + 0.13, 0.65, 0.10);
      }

      // Subtle hint of current dream flavor
      if (dreamType === 'star') {
        this._bell(1318.51, now + 0.18, 0.45, 0.07);
      }
    }

    playToyPop(comboIndex, dreamType) {
      this.unlock();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const noteIdx = 5 + (comboIndex % 8);
      const freq = SCALE[noteIdx];

      if (dreamType === 'ocean') {
        this._slide(freq * 0.65, freq * 1.45, now, 0.09, 'sine', 0.16);
      } else if (dreamType === 'dance') {
        this._tone(freq, now, 0.16, 'triangle', 0.17, 0.004);
      } else {
        this._bell(freq, now, 0.42, 0.14);
      }
    }

    playFusion() {
      this.unlock();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      // Swirling rising harp glissando
      [2, 3, 4, 5, 6, 7, 8, 9, 10, 12].forEach((sIdx, i) => {
        this._bell(SCALE[sIdx], now + i * 0.055, 0.85, 0.12);
      });
      this._slide(320, 880, now + 0.48, 0.25, 'sine', 0.15);
    }

    playResetBell() {
      this.unlock();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      [1046.5, 880.0, 783.99, 659.25, 523.25].forEach((f, i) => {
        this._bell(f, now + i * 0.085, 0.85, 0.12);
      });
    }

    playAllSwappedFanfare() {
      this.unlock();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5, 1174.66, 1318.51].forEach((f, i) => {
        this._bell(f, now + i * 0.08, 1.0, 0.12);
      });
    }

    playCurtainWhoosh() {
      this.unlock();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      this._softPuff(now, 0.28, 950, 0.05);
      this._bell(SCALE[8 + Math.floor(Math.random() * 4)], now + 0.04, 0.45, 0.06);
    }

    playOrbCharge(level) {
      this.unlock();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const idx = Math.min(11, 5 + Math.floor(level * 2));
      this._bell(SCALE[idx], now, 0.65, 0.13);
      this._bell(SCALE[Math.min(12, idx + 2)], now + 0.09, 0.75, 0.11);
    }

    playBigDreamAwaken() {
      this.unlock();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      // Soft cloud-curtain swell
      this._softPuff(now, 0.65, 720, 0.09);
      // Warm deep bass chord bloom
      this._tone(130.81, now + 0.05, 1.8, 'sine', 0.12, 0.18);
      this._tone(196.00, now + 0.12, 1.7, 'sine', 0.09, 0.18);
      // Sparkling ascending celesta harp sweep across 2 octaves!
      [0, 2, 3, 4, 5, 7, 8, 10, 12].forEach((sIdx, i) => {
        this._bell(SCALE[sIdx], now + 0.08 + i * 0.075, 1.15, 0.12);
      });
      // Friendly giant whale hello hum!
      this._slide(165, 248, now + 0.52, 0.55, 'sine', 0.14);
      this._slide(248, 220, now + 1.02, 0.35, 'triangle', 0.08);
    }

    playWhaleSong(dreamType, isTransform) {
      this.unlock();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      // Warm, cozy friendly whale hum (deep melodic sine glide)
      this._slide(175, 294, now, 0.36, 'sine', 0.16);
      this._slide(294, 246, now + 0.32, 0.32, 'sine', 0.11);
      // Playful blowhole fountain splash
      this._softPuff(now + 0.08, 0.32, 1400, 0.07);
      const notes = isTransform ? [5, 7, 8, 10, 12] : [6, 8, 10];
      notes.forEach((sIdx, i) => {
        this._bell(SCALE[sIdx], now + 0.12 + i * 0.075, 0.75, 0.12);
      });
      if (isTransform && dreamType) {
        // Add a hint of the dream's signature motif
        if (dreamType === 'dance') {
          this._tone(523.25, now + 0.45, 0.15, 'triangle', 0.16, 0.005);
          this._tone(659.25, now + 0.56, 0.22, 'triangle', 0.16, 0.005);
        } else if (dreamType === 'ocean') {
          this._slide(440, 920, now + 0.42, 0.12, 'sine', 0.14);
          this._slide(560, 1120, now + 0.54, 0.14, 'sine', 0.12);
        }
      }
    }
  }

  window.DreamAudio = new DreamAudio();
})();

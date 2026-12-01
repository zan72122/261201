(function () {
  'use strict';

  // Warm sunlit acoustic C-major pentatonic palette
  const SCALE = [
    261.63, 293.66, 329.63, 392.00, 440.00,
    523.25, 587.33, 659.25, 783.99, 880.00,
    1046.50, 1174.66, 1318.51,
  ];

  const NAP_MELODY = [5, 7, 8, 7, 6, 8, 7, 5, 4, 6, 7, 6, 5, 7, 6, 5];
  const ZOOM_MELODY = [5, 7, 8, 10, 8, 7, 9, 8, 6, 8, 9, 10, 11, 10, 8, 7];
  const BASS = [130.81, 174.61, 196.00, 146.83];

  class LivingRoomAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.muted = false;
      this.unlocked = false;
      this.step = 0;
      this.loopTimer = null;
      this.zoomiesActive = false;
      this.swappedCount = 0;
      this.noiseBuffer = null;
      this.lastBounceSound = 0;
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.72;

        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 18;
        comp.ratio.value = 4;
        comp.attack.value = 0.004;
        comp.release.value = 0.14;

        this.master.connect(comp);
        comp.connect(this.ctx.destination);
        this.noiseBuffer = this._createNoiseBuffer();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
      if (!this.unlocked) {
        this.unlocked = true;
        this._startMusic();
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

    setMood(swappedCount, zoomiesActive) {
      this.swappedCount = swappedCount;
      this.zoomiesActive = !!zoomiesActive;
    }

    _createNoiseBuffer() {
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * 0.5);
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buf;
    }

    _startMusic() {
      if (this.loopTimer) return;
      const tick = () => {
        if (this.ctx && this.ctx.state === 'running' && !this.muted) {
          this._playStep();
        }
        const interval = this.zoomiesActive ? 290 : 660;
        this.loopTimer = window.setTimeout(tick, interval);
      };
      this.loopTimer = window.setTimeout(tick, 380);
    }

    _playStep() {
      const now = this.ctx.currentTime;
      const idx = this.step % 16;

      if (idx % 4 === 0) {
        const bFreq = BASS[(idx / 4) % BASS.length];
        this._tone(bFreq, now, this.zoomiesActive ? 0.45 : 1.5, 'triangle', this.zoomiesActive ? 0.065 : 0.04, 0.02);
      }

      if (this.zoomiesActive) {
        // Cheerful wooden marimba / xylophone zoomies melody!
        const freq = SCALE[ZOOM_MELODY[idx]];
        this._woodNote(freq, now, 0.24, 0.068);
        if (idx % 2 === 1) {
          this._woodNote(freq * 0.5, now + 0.02, 0.16, 0.035);
        }
      } else {
        // Gentle sunny afternoon nap acoustic pluck
        if (idx % 2 === 0 || idx % 5 === 3) {
          const freq = SCALE[NAP_MELODY[idx]];
          this._woodNote(freq, now, 0.52, 0.042);
        }
        if (this.swappedCount >= 2 && idx % 4 === 2) {
          this._woodNote(SCALE[7 + (idx % 5)], now + 0.08, 0.36, 0.025);
        }
      }
      this.step++;
    }

    _tone(freq, startTime, duration, type, volume, attack) {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      const att = attack || 0.01;
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + att);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.03);
    }

    _woodNote(freq, startTime, duration, volume) {
      this._tone(freq, startTime, duration, 'sine', volume, 0.006);
      this._tone(freq * 3.0, startTime, duration * 0.18, 'triangle', volume * 0.22, 0.003);
    }

    _bell(freq, startTime, duration, volume) {
      this._tone(freq, startTime, duration, 'sine', volume, 0.006);
      this._tone(freq * 2.01, startTime, duration * 0.55, 'sine', volume * 0.32, 0.004);
      this._tone(freq * 3.02, startTime, duration * 0.28, 'triangle', volume * 0.12, 0.003);
    }

    _slide(f0, f1, startTime, duration, type, volume) {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(f0, startTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), startTime + duration);
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.03);
    }

    _breeze(startTime, duration, centerFreq, volume) {
      if (!this.ctx || !this.master || !this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(centerFreq, startTime);
      filter.Q.value = 1.8;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + duration * 0.28);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(startTime);
      src.stop(startTime + duration + 0.03);
    }

    playGrab() {
      this.unlock();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      this._slide(340, 560, now, 0.12, 'sine', 0.14);
    }

    playDropBack() {
      this.unlock();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      this._slide(460, 310, now, 0.13, 'sine', 0.10);
    }

    playAnimalAction(dreamType, isNewDiscovery) {
      this.unlock();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;

      if (dreamType === 'ball') {
        // Playful puppy "wan-wan!" + tennis ball boing
        this._slide(330, 520, now, 0.08, 'triangle', 0.17);
        this._slide(520, 310, now + 0.06, 0.07, 'triangle', 0.13);
        this._slide(360, 580, now + 0.16, 0.09, 'triangle', 0.17);
        this._slide(580, 340, now + 0.22, 0.08, 'triangle', 0.12);
      } else if (dreamType === 'yarn') {
        // Cozy cat "mrr-nya~"
        this._slide(420, 680, now, 0.16, 'sine', 0.14);
        this._slide(680, 490, now + 0.14, 0.22, 'triangle', 0.12);
      } else if (dreamType === 'seed') {
        // Cute tiny hamster "chuu-chuu-chuu!"
        for (let i = 0; i < 3; i++) {
          this._slide(920 + i * 80, 1280 + i * 60, now + i * 0.075, 0.055, 'sine', 0.11);
        }
      } else if (dreamType === 'wing') {
        // Bright sunny parakeet "piyo-piyo!" + wing flutter
        this._breeze(now, 0.16, 1600, 0.045);
        this._slide(1100, 1620, now + 0.03, 0.09, 'sine', 0.13);
        this._slide(1220, 1780, now + 0.14, 0.11, 'sine', 0.13);
      } else if (dreamType === 'water') {
        // Crisp goldfish splash & water droplets "plip-bloop!"
        this._slide(340, 760, now, 0.08, 'sine', 0.16);
        this._slide(480, 980, now + 0.09, 0.09, 'sine', 0.15);
        this._slide(620, 1220, now + 0.18, 0.10, 'sine', 0.12);
      }

      if (isNewDiscovery) {
        [659.25, 783.99, 1046.5].forEach((f, i) => {
          this._bell(f, now + 0.30 + i * 0.07, 0.65, 0.10);
        });
      }
    }

    playToyBounce(kind, intensity) {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (now - this.lastBounceSound < 0.045) return;
      this.lastBounceSound = now;

      const v = Math.min(1, Math.max(0.2, intensity || 0.6));
      if (kind === 'ball') {
        // Hollow rubber tennis ball bounce on hardwood!
        this._slide(240 + v * 90, 125, now, 0.085, 'sine', 0.14 * v);
        this._woodNote(390, now, 0.05, 0.05 * v);
      } else if (kind === 'yarn') {
        // Soft wool thump
        this._slide(160, 95, now, 0.07, 'sine', 0.09 * v);
      } else if (kind === 'seed') {
        // Light crisp seed tap on oak table
        this._tone(1100 + Math.random() * 250, now, 0.035, 'triangle', 0.07 * v, 0.002);
      } else if (kind === 'water') {
        // Water droplet plink
        this._slide(520, 1140, now, 0.07, 'sine', 0.11 * v);
      }
    }

    playToyBat(comboIndex, kind) {
      this.unlock();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const freq = SCALE[5 + (comboIndex % 8)];
      if (kind === 'water') {
        this._slide(freq * 0.7, freq * 1.4, now, 0.09, 'sine', 0.14);
      } else if (kind === 'wing') {
        this._breeze(now, 0.14, 1500, 0.04);
        this._woodNote(freq, now, 0.22, 0.10);
      } else {
        this._woodNote(freq, now, 0.25, 0.13);
      }
    }

    playBellChime(level) {
      this.unlock();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      // Real warm brass wall-clock chime!
      const notes = level === 1 ? [659.25] : level === 2 ? [659.25, 783.99] : [659.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        this._bell(f, now + i * 0.16, 1.15, 0.14);
      });
    }

    playSpotlightStart(eventType) {
      this.unlock();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      // Clear, unmistakable 3-note brass wall clock chime first
      [659.25, 783.99, 1046.5].forEach((f, i) => {
        this._bell(f, now + i * 0.12, 1.0, 0.13);
      });
      // Followed cleanly by ONE distinct real-world signature sound!
      if (eventType === 'wing') {
        this._breeze(now + 0.25, 0.75, 920, 0.09);
        this._slide(1180, 1740, now + 0.42, 0.12, 'sine', 0.13);
      } else if (eventType === 'water') {
        this._slide(360, 880, now + 0.3, 0.1, 'sine', 0.15);
        this._slide(520, 1140, now + 0.42, 0.12, 'sine', 0.14);
        this._bell(1318.51, now + 0.52, 1.1, 0.10);
      } else if (eventType === 'ball') {
        this._slide(340, 580, now + 0.34, 0.09, 'triangle', 0.15);
        this._slide(280, 130, now + 0.48, 0.09, 'sine', 0.14);
      } else if (eventType === 'yarn') {
        this._slide(420, 690, now + 0.34, 0.16, 'sine', 0.14);
        this._slide(690, 510, now + 0.48, 0.2, 'triangle', 0.11);
      } else if (eventType === 'seed') {
        this._slide(960, 1340, now + 0.34, 0.06, 'sine', 0.12);
        this._slide(1020, 1420, now + 0.43, 0.06, 'sine', 0.12);
        this._slide(210, 110, now + 0.54, 0.09, 'sine', 0.13);
      }
    }

    playSleepBell() {
      this.unlock();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      [880, 783.99, 659.25, 523.25].forEach((f, i) => {
        this._bell(f, now + i * 0.12, 0.95, 0.11);
      });
    }

    playCurtainBreeze() {
      this.unlock();
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      this._breeze(now, 0.35, 1100, 0.06);
    }
  }

  window.LivingRoomAudio = new LivingRoomAudio();
})();

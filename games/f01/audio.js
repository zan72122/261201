(function (global) {
  'use strict';

  const SCALES = {
    // C major pentatonic (bright wooden marimba feel)
    morning: [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00],
    // F major 9 / warm sunset harp
    sunset: [220.00, 261.63, 293.66, 349.23, 392.00, 440.00, 523.25, 587.33, 698.46, 783.99],
    // Lydian sparkly crystal prism
    prism: [293.66, 329.63, 369.99, 440.00, 493.88, 587.33, 659.25, 739.99, 880.00, 987.77],
    // Dreamy celesta lullaby
    night: [246.94, 293.66, 329.63, 369.99, 440.00, 493.88, 587.33, 659.25, 739.99, 880.00]
  };

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.enabled = true;
      this.mode = 'morning';
      this.lastSunChime = 0;
      this.lastStretchTick = 0;
      this.noiseBuffer = null;
      this.partyTimers = [];
      this.eclipseTimers = [];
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
          comp.attack.value = 0.005;
          comp.release.value = 0.15;

          this.master = this.ctx.createGain();
          this.master.gain.value = 0.48;
          this.master.connect(comp);
          comp.connect(this.ctx.destination);
          this._buildNoiseBuffer();
        }
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      } catch (_) {
        // Ignore audio init issues
      }
    }

    setEnabled(on) {
      this.enabled = !!on;
      if (this.master && this.ctx) {
        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setTargetAtTime(this.enabled ? 0.48 : 0.0001, now, 0.03);
      }
      if (!this.enabled) {
        this.stopParty();
        this.stopEclipseMusic();
      }
    }

    setMode(mode) {
      this.mode = SCALES[mode] ? mode : 'morning';
    }

    _ready() {
      if (!this.enabled) return false;
      this.unlock();
      return !!(this.ctx && this.master);
    }

    _buildNoiseBuffer() {
      if (!this.ctx) return;
      const len = Math.floor(this.ctx.sampleRate * 0.6);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }

    _note(idx) {
      const s = SCALES[this.mode] || SCALES.morning;
      return s[((idx % s.length) + s.length) % s.length];
    }

    _tone(freq, start, dur, type, vol, endFreq) {
      if (!this._ready()) return;
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(Math.max(40, freq), start);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + dur);
      }
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(vol, start + Math.min(0.02, dur * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    }

    // Playful shadow giggle — pitch responds to shadow stretch!
    // stretch ~ 0.45 (tiny squeaky) to 2.8 (long goofy bass)
    playShadowGiggle(stretch, seed) {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const pitchMult = Math.max(0.45, Math.min(1.65, 1.32 / Math.pow(Math.max(0.45, stretch), 0.65)));
      const baseNote = this._note((seed || 0) + 2) * pitchMult;
      const wave = this.mode === 'night' ? 'sine' : 'triangle';

      // Cute 3-syllable bubbly giggle ("pi-po-pi!" or "bo-bo-boo!")
      const offsets = [0, 0.075, 0.15];
      const ratios = [1.0, 1.26, 1.15];
      offsets.forEach((off, i) => {
        const f = baseNote * ratios[i];
        this._tone(f * 0.92, now + off, 0.095, wave, 0.22, f * 1.14);
        if (this.mode === 'prism') {
          this._tone(f * 1.5, now + off + 0.01, 0.11, 'sine', 0.1, f * 1.62);
        }
      });
    }

    // Soft bouncy pluck when touching an object
    playObjectBoing(seed) {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const f = this._note(seed || 0);
      this._tone(f * 0.72, now, 0.16, 'triangle', 0.24, f * 1.18);
      this._tone(f * 2, now + 0.01, 0.12, 'sine', 0.1, f * 1.9);
    }

    // Elastic taffy stretch feedback while pulling a shadow
    playStretchTick(tension) {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      if (now - this.lastStretchTick < 0.075) return;
      this.lastStretchTick = now;
      const t = Math.max(0, Math.min(1, tension));
      const f = 220 + t * 420;
      this._tone(f, now, 0.065, 'sine', 0.11 + t * 0.08, f * (1.06 + t * 0.12));
    }

    // Elastic snap back when releasing before peel
    playElasticSnap() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      this._tone(420, now, 0.14, 'triangle', 0.2, 185);
      this._tone(190, now + 0.11, 0.12, 'sine', 0.16, 310);
    }

    // Satisfying cork-POP when peeling a shadow free!
    playPeelPop() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      // Hollow cork pop
      this._tone(170, now, 0.085, 'sine', 0.42, 740);
      this._tone(340, now + 0.02, 0.07, 'triangle', 0.22, 920);
      // Tiny airy burst
      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime(1400, now);
        filt.Q.value = 2.4;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.24, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        src.connect(filt);
        filt.connect(g);
        g.connect(this.master);
        src.start(now);
        src.stop(now + 0.08);
      }
      // Cute surprised "oo-wee!" reaction from the bare object
      this._tone(520, now + 0.11, 0.14, 'sine', 0.18, 370);
      this._tone(390, now + 0.24, 0.18, 'sine', 0.16, 560);
    }

    // Sparkling shadow swap chime when attaching a shadow to an object
    playShadowSwap() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      [0, 2, 4, 5, 7].forEach((n, i) => {
        const f = this._note(n);
        this._tone(f, now + i * 0.048, 0.28, 'sine', 0.18);
        this._tone(f * 2, now + i * 0.048 + 0.01, 0.18, 'triangle', 0.08);
      });
    }

    // Adorable comic sneeze ("a-a-ACHOO!") when bare object grows a Mystery Shadow
    playSneeze() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      // Two cute rising inhale pips
      this._tone(310, now, 0.09, 'sine', 0.14, 410);
      this._tone(370, now + 0.12, 0.1, 'sine', 0.16, 520);
      // ACHOO! playful noise + downward pitch whoop
      const tAchoo = now + 0.27;
      this._tone(780, tAchoo, 0.16, 'triangle', 0.26, 260);
      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime(2400, tAchoo);
        filt.frequency.exponentialRampToValueAtTime(900, tAchoo + 0.16);
        filt.Q.value = 1.6;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, tAchoo);
        g.gain.linearRampToValueAtTime(0.24, tAchoo + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, tAchoo + 0.18);
        src.connect(filt);
        filt.connect(g);
        g.connect(this.master);
        src.start(tAchoo);
        src.stop(tAchoo + 0.2);
      }
      // Magical surprise reveal sparkle
      [4, 6, 7, 9].forEach((n, i) => {
        this._tone(this._note(n), tAchoo + 0.14 + i * 0.055, 0.34, 'sine', 0.16);
      });
    }

    // Lush blooming chord when 2+ shadows fuse!
    playFusionChord(groupSize) {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const count = Math.min(5, Math.max(2, groupSize || 2));
      const chordIdx = [0, 2, 4, 6, 8];
      for (let i = 0; i < count; i++) {
        const f = this._note(chordIdx[i]);
        const t = now + i * 0.055;
        this._tone(f, t, 0.55, 'sine', 0.16);
        this._tone(f * 1.5, t + 0.02, 0.42, 'triangle', 0.07);
      }
    }

    // Dizzy slide whistle when whipping sun fast
    playDizzySpin() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      this._tone(360, now, 0.15, 'sine', 0.14, 690);
      this._tone(690, now + 0.14, 0.16, 'sine', 0.14, 410);
    }

    // Soft shimmering sun drag chime
    playSunShimmer(normX, normY) {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      if (now - this.lastSunChime < 0.16) return;
      this.lastSunChime = now;
      const idx = Math.floor(Math.max(0, Math.min(9, normX * 7 + (1 - normY) * 3)));
      const f = this._note(idx);
      const wave = this.mode === 'night' ? 'sine' : 'triangle';
      this._tone(f * (this.mode === 'prism' ? 1.5 : 1), now, 0.24, wave, 0.09);
    }

    // Mode switch fanfare
    playModeSwitch(mode) {
      this.setMode(mode);
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const pattern = mode === 'prism'
        ? [0, 2, 4, 5, 7, 9]
        : mode === 'night'
          ? [7, 5, 4, 2]
          : mode === 'sunset'
            ? [0, 3, 5, 7]
            : [0, 2, 4, 7];
      pattern.forEach((n, i) => {
        const f = this._note(n);
        const dur = mode === 'night' ? 0.55 : 0.34;
        this._tone(f, now + i * 0.06, dur, 'sine', 0.15);
        if (mode === 'prism') {
          this._tone(f * 2, now + i * 0.06 + 0.015, 0.28, 'sine', 0.08);
        }
      });
    }

    // Toy dropped onto stage
    playToyDrop(index) {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const f = this._note((index || 0) + 1);
      this._tone(f * 1.25, now, 0.12, 'triangle', 0.2, f * 0.85);
      this._tone(f * 1.5, now + 0.1, 0.18, 'sine', 0.17, f * 1.6);
    }

    // Breeze tidy-up chime
    playBreeze() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime(500, now);
        filt.frequency.exponentialRampToValueAtTime(1900, now + 0.32);
        filt.frequency.exponentialRampToValueAtTime(700, now + 0.55);
        filt.Q.value = 3.0;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.14, now + 0.18);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        src.connect(filt);
        filt.connect(g);
        g.connect(this.master);
        src.start(now);
        src.stop(now + 0.58);
      }
      [2, 4, 5, 7, 9, 7].forEach((n, i) => {
        this._tone(this._note(n), now + 0.06 + i * 0.07, 0.36, 'sine', 0.12);
      });
    }

    // Joyful 5-second toy-box dance party tune with beat callback!
    startParty(onBeat, onEnd) {
      this.stopParty();
      const melody = [0, 2, 4, 5, 4, 2, 4, 7, 5, 4, 2, 4, 5, 7, 9, 7];
      const bass   = [0, -1, 2, -1, 0, -1, 4, -1, 2, -1, 0, -1, 4, -1, 5, 0];
      const stepMs = 290;

      melody.forEach((n, i) => {
        const tid = setTimeout(() => {
          if (this._ready()) {
            const now = this.ctx.currentTime;
            const f = this._note(n);
            this._tone(f, now, 0.24, 'triangle', 0.2);
            this._tone(f * 2, now, 0.14, 'sine', 0.08);
            if (bass[i] >= 0) {
              this._tone(this._note(bass[i]) * 0.5, now, 0.26, 'sine', 0.18);
            }
          }
          if (onBeat) onBeat(i);
        }, i * stepMs);
        this.partyTimers.push(tid);
      });

      const endTid = setTimeout(() => {
        this.partyTimers = [];
        if (onEnd) onEnd();
      }, melody.length * stepMs + 220);
      this.partyTimers.push(endTid);
    }

    stopParty() {
      this.partyTimers.forEach((t) => clearTimeout(t));
      this.partyTimers = [];
    }

    // Rising magic star chime as the 6 stars fill around the Sun (step 1..6)
    playStarCharge(step) {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const climb = [2, 3, 4, 5, 7, 9];
      const idx = climb[Math.max(0, Math.min(climb.length - 1, (step || 1) - 1))];
      const f = this._note(idx);
      this._tone(f, now, 0.28, 'sine', 0.18);
      this._tone(f * 2, now + 0.015, 0.22, 'triangle', 0.09);
      if (step >= 6) {
        this._tone(f * 1.5, now + 0.04, 0.4, 'sine', 0.14);
      }
    }

    // Theatrical awe-inspiring rainbow eclipse fanfare!
    playEclipseStart() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      // Warm velvet low bloom
      this._tone(130.81, now, 1.35, 'sine', 0.24, 196.0);
      this._tone(196.0, now + 0.08, 1.25, 'triangle', 0.14, 261.63);
      // Sparkling ascending rainbow harp glissando
      const gliss = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
      gliss.forEach((n, i) => {
        const f = SCALES.prism[n];
        const t = now + 0.08 + i * 0.068;
        this._tone(f, t, 0.55, 'sine', 0.15);
        this._tone(f * 2, t + 0.012, 0.38, 'triangle', 0.07);
      });
      // Joyful crown chord at apex
      [5, 7, 9].forEach((n) => {
        this._tone(SCALES.prism[n], now + 0.82, 0.9, 'sine', 0.14);
      });
    }

    // Joyful sparkling Eclipse Carnival music (~13s) with beat callback
    startEclipseMusic(onBeat) {
      this.stopEclipseMusic();
      const s = SCALES.prism;
      const melody = [
        4, 5, 7, 9,  7, 5, 4, 5,
        2, 4, 5, 7,  5, 4, 2, 4,
        4, 7, 9, 7,  5, 7, 9, 7,
        5, 4, 5, 7,  9, 7, 5, 9
      ];
      const bass = [
        0, -1, 2, -1,  4, -1, 2, -1,
        1, -1, 3, -1,  2, -1, 0, -1,
        0, -1, 4, -1,  2, -1, 4, -1,
        3, -1, 2, -1,  4, -1, 5, 0
      ];
      const stepMs = 390;

      melody.forEach((n, i) => {
        const tid = setTimeout(() => {
          if (this._ready()) {
            const now = this.ctx.currentTime;
            const f = s[n % s.length];
            this._tone(f, now, 0.34, 'sine', 0.15);
            this._tone(f * 2, now + 0.01, 0.22, 'triangle', 0.06);
            if (bass[i] >= 0) {
              this._tone(s[bass[i]] * 0.5, now, 0.42, 'sine', 0.16);
            }
          }
          if (onBeat) onBeat(i);
        }, i * stepMs);
        this.eclipseTimers.push(tid);
      });
    }

    stopEclipseMusic() {
      this.eclipseTimers.forEach((t) => clearTimeout(t));
      this.eclipseTimers = [];
    }

    // Big lush bouncy chord when tapping a Giant Shadow-Friend!
    playGiantBounce(seed) {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      const s = SCALES.prism;
      const root = s[(seed || 0) % 5];
      this._tone(root * 0.65, now, 0.24, 'triangle', 0.26, root * 1.12);
      this._tone(root, now + 0.04, 0.35, 'sine', 0.2);
      this._tone(root * 1.5, now + 0.08, 0.36, 'sine', 0.16);
      this._tone(root * 2.0, now + 0.12, 0.32, 'triangle', 0.09);
    }

    // Super joyful rainbow chime when two Giant Shadow-Friends high-five bump!
    playHighFiveBoom() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      [0, 2, 4, 7, 9].forEach((n, i) => {
        const f = SCALES.prism[n];
        this._tone(f, now + i * 0.038, 0.48, 'sine', 0.17);
        this._tone(f * 2, now + i * 0.038 + 0.01, 0.3, 'triangle', 0.07);
      });
    }

    // Playful airy spin chime when tapping a floating balloon-object in the sky!
    playBalloonPop() {
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      this._tone(440, now, 0.14, 'sine', 0.18, 880);
      this._tone(659.25, now + 0.07, 0.22, 'triangle', 0.14, 987.77);
    }

    // Warm grand finale chime when returning to daylight with Mystery Shadows!
    playEclipseEnd() {
      this.stopEclipseMusic();
      if (!this._ready()) return;
      const now = this.ctx.currentTime;
      [0, 2, 4, 5, 7, 9].forEach((n, i) => {
        const f = this._note(n);
        this._tone(f, now + i * 0.07, 0.62, 'sine', 0.16);
        this._tone(f * 1.5, now + i * 0.07 + 0.02, 0.45, 'triangle', 0.07);
      });
    }
  }

  global.KageAudio = new SoundEngine();
})(window);

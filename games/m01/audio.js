// Gentle, warm, organic WebAudio synthesizer for Magic Soup Cauldron
// No external audio files; strictly soft, child-friendly envelopes & rate-limited voices.
(function (global) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.unlocked = false;
      this.noiseBuffer = null;
      this.lastBubbleTime = 0;
      this.lastStirTime = 0;
      this.lastPourTime = 0;
      this.lastSparkleTime = 0;
      this.simmerGain = null;
      this.simmerFilter = null;
      this.fireGain = null;
    }

    unlock() {
      if (this.unlocked && this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.34;

        // Soft lowpass on master to guarantee no harsh piercing highs for a 5yo
        const warmth = this.ctx.createBiquadFilter();
        warmth.type = 'lowpass';
        warmth.frequency.value = 4200;
        warmth.Q.value = 0.5;
        this.master.connect(warmth);
        warmth.connect(this.ctx.destination);

        this.noiseBuffer = this._createNoiseBuffer();
        this._initAmbientBed();
        this.unlocked = true;
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      } catch (e) {
        this.unlocked = false;
      }
    }

    _createNoiseBuffer() {
      const sr = this.ctx.sampleRate;
      const len = sr * 2;
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.04 * w) / 1.04; // pink-brownish soft noise
        data[i] = last * 2.2;
      }
      return buf;
    }

    _initAmbientBed() {
      if (!this.ctx || !this.noiseBuffer) return;
      // Very subtle cozy simmering & hearth warmth bed
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      this.simmerFilter = this.ctx.createBiquadFilter();
      this.simmerFilter.type = 'bandpass';
      this.simmerFilter.frequency.value = 340;
      this.simmerFilter.Q.value = 1.4;

      this.simmerGain = this.ctx.createGain();
      this.simmerGain.gain.value = 0.035;

      src.connect(this.simmerFilter);
      this.simmerFilter.connect(this.simmerGain);
      this.simmerGain.connect(this.master);
      src.start();
    }

    updateAmbient(heat, swirlSpeed, thickness) {
      if (!this.unlocked || !this.ctx || !this.simmerGain) return;
      const now = this.ctx.currentTime;
      const targetGain = 0.02 + heat * 0.035 + Math.min(0.03, swirlSpeed * 0.015);
      const targetFreq = 260 + heat * 240 - thickness * 80 + Math.min(200, swirlSpeed * 60);
      this.simmerGain.gain.setTargetAtTime(targetGain, now, 0.25);
      this.simmerFilter.frequency.setTargetAtTime(Math.max(160, targetFreq), now, 0.25);
    }

    // Soft bubbling soup bloop
    playBubble(size = 1, pitchShift = 0, isAmbient = false) {
      if (!this.unlocked || !this.ctx) return;
      const now = this.ctx.currentTime;
      const minGap = isAmbient ? 0.28 : 0.06;
      if (now - this.lastBubbleTime < minGap) return;
      this.lastBubbleTime = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';

      const base = Math.max(170, (440 - size * 120) + pitchShift + (Math.random() - 0.5) * 70);
      const end = base * (1.55 + Math.random() * 0.35);
      const dur = 0.08 + size * 0.045;

      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(end, now + dur);

      const peak = isAmbient ? 0.045 : 0.14;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    // Plop when an ingredient drops into soup (varies by thickness and ingredient kind)
    playPlop(thickness = 0.2, kind = 'veg') {
      if (!this.unlocked || !this.ctx) return;
      const now = this.ctx.currentTime;

      // Liquid body plop
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const f0 = kind === 'cheese' ? 190 : kind === 'rainbow' ? 320 : 240 - thickness * 60;
      const f1 = f0 * 0.65;
      const f2 = f0 * 1.95;

      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f1, now + 0.05);
      osc.frequency.exponentialRampToValueAtTime(f2, now + 0.17);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.24);

      // Gentle splash puff
      if (this.noiseBuffer) {
        const ns = this.ctx.createBufferSource();
        ns.buffer = this.noiseBuffer;
        const flt = this.ctx.createBiquadFilter();
        flt.type = 'bandpass';
        flt.frequency.setValueAtTime(750 - thickness * 220, now);
        flt.Q.value = 1.6;
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(0.001, now);
        ng.gain.linearRampToValueAtTime(0.11, now + 0.02);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
        ns.connect(flt);
        flt.connect(ng);
        ng.connect(this.master);
        ns.start(now, Math.random() * 1.2, 0.22);
      }

      if (kind === 'rainbow' || kind === 'honey') {
        this.playMagicShimmer(kind === 'rainbow' ? 1.0 : 0.75);
      } else if (kind === 'spice') {
        this.playSpicePop();
      } else if (kind === 'cheese') {
        this.playCheeseStretch(0.6);
      }
    }

    // Soft tactile pickup sound (wood/leaf pop)
    playPickup(pitch = 1) {
      if (!this.unlocked || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const f = 330 * pitch;
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.38, now + 0.08);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.13, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.13);
    }

    // Stirring wooden swish & liquid swirl
    playStir(speed = 1, thickness = 0.2) {
      if (!this.unlocked || !this.ctx || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      if (now - this.lastStirTime < 0.16) return;
      this.lastStirTime = now;

      const ns = this.ctx.createBufferSource();
      ns.buffer = this.noiseBuffer;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      const baseF = 380 + Math.min(480, speed * 160) - thickness * 110;
      flt.frequency.setValueAtTime(baseF, now);
      flt.frequency.exponentialRampToValueAtTime(baseF * 1.35, now + 0.16);
      flt.Q.value = 2.0;

      const ng = this.ctx.createGain();
      const amp = Math.min(0.12, 0.04 + speed * 0.035);
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(amp, now + 0.05);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

      ns.connect(flt);
      flt.connect(ng);
      ng.connect(this.master);
      ns.start(now, Math.random() * 1.4, 0.24);

      // Subtle wooden clink / harmonic overtone
      if (Math.random() < 0.35) {
        this.playBubble(0.8 + Math.random() * 0.5, 40, true);
      }
    }

    // Melty stretchy cheese warm elastic hum
    playCheeseStretch(amount = 0.7) {
      if (!this.unlocked || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(210 + amount * 130, now + 0.28);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.08, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.35);
    }

    // Warm lively spice fizz
    playSpicePop() {
      if (!this.unlocked || !this.ctx) return;
      const now = this.ctx.currentTime;
      for (let i = 0; i < 3; i++) {
        const t = now + i * 0.065;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const f = 360 + i * 95 + Math.random() * 40;
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.07);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.11);
      }
    }

    // Liquid pouring into ceramic/wooden bowl (pitch rises as bowl fills!)
    playPour(fillRatio = 0.5) {
      if (!this.unlocked || !this.ctx) return;
      const now = this.ctx.currentTime;
      if (now - this.lastPourTime < 0.09) return;
      this.lastPourTime = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const f = 290 + fillRatio * 340 + (Math.random() - 0.5) * 45;
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.24, now + 0.08);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.075, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.12);
    }

    // Magical rainbow / stardust harp arpeggio
    playMagicShimmer(intensity = 0.9) {
      if (!this.unlocked || !this.ctx) return;
      const now = this.ctx.currentTime;
      if (now - this.lastSparkleTime < 0.14) return;
      this.lastSparkleTime = now;

      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
      const count = intensity > 0.8 ? 5 : 3;
      const startIdx = Math.floor(Math.random() * (notes.length - count + 1));
      for (let i = 0; i < count; i++) {
        const t = now + i * 0.065;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(notes[startIdx + i], t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.09 * intensity, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.46);
      }
    }

    // Lantern glass wind-chime
    playLanternChime(index = 0) {
      if (!this.unlocked || !this.ctx) return;
      const now = this.ctx.currentTime;
      const scale = [587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
      const f = scale[index % scale.length];
      [1, 2.01].forEach((mult, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f * mult, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(idx === 0 ? 0.11 : 0.035, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + (idx === 0 ? 0.75 : 0.35));
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(now);
        osc.stop(now + 0.8);
      });
    }

    // Campfire stoke crackle & warm whoosh
    playFireStoke(level = 0.7) {
      if (!this.unlocked || !this.ctx || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;

      const ns = this.ctx.createBufferSource();
      ns.buffer = this.noiseBuffer;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(220, now);
      flt.frequency.exponentialRampToValueAtTime(620 + level * 280, now + 0.15);
      flt.frequency.exponentialRampToValueAtTime(240, now + 0.45);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.18, now + 0.08);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
      ns.connect(flt);
      flt.connect(ng);
      ng.connect(this.master);
      ns.start(now, Math.random(), 0.5);

      // Gentle wood crackle pops
      for (let i = 0; i < 3; i++) {
        const t = now + 0.06 + i * 0.085 + Math.random() * 0.04;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(750 + Math.random() * 400, t);
        osc.frequency.exponentialRampToValueAtTime(160, t + 0.03);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.08, t + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.038);
        osc.connect(g);
        g.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.045);
      }
    }

    // Cauldron bronze rune resonance
    playCauldronBell() {
      if (!this.unlocked || !this.ctx) return;
      const now = this.ctx.currentTime;
      const freqs = [293.66, 440, 587.33];
      freqs.forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.09 / (i + 1), now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.85 - i * 0.15);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now);
        osc.stop(now + 0.9);
      });
    }

    // Expressive cute musical voices for animal emotions (no harsh sounds!)
    playAnimalVoice(species, emotion) {
      if (!this.unlocked || !this.ctx) return;
      const now = this.ctx.currentTime;
      const basePitch = {
        bunny: 580,
        bear: 280,
        fox: 460,
        cat: 640,
        hedgehog: 520
      }[species] || 460;

      if (emotion === 'joy' || emotion === 'sparkle') {
        // Cheerful rising 3-note chirp
        [1.0, 1.25, 1.5].forEach((m, i) => {
          const t = now + i * 0.085;
          this._softNote(basePitch * m, basePitch * m * 1.08, t, 0.14, 'triangle', 0.12);
        });
      } else if (emotion === 'satisfied') {
        // Warm cozy two-note hum ("mmm-hmm!")
        this._softNote(basePitch * 0.95, basePitch * 1.05, now, 0.22, 'sine', 0.12);
        this._softNote(basePitch * 1.12, basePitch * 1.06, now + 0.19, 0.28, 'sine', 0.11);
      } else if (emotion === 'hot') {
        // Quick playful "fuh-fuh!" blow puffs + startled chirp
        this._softNote(basePitch * 1.35, basePitch * 1.15, now, 0.09, 'triangle', 0.11);
        this._softNote(basePitch * 1.45, basePitch * 1.2, now + 0.11, 0.09, 'triangle', 0.1);
        if (this.noiseBuffer) {
          for (let i = 0; i < 2; i++) {
            const t = now + 0.22 + i * 0.16;
            const ns = this.ctx.createBufferSource();
            ns.buffer = this.noiseBuffer;
            const flt = this.ctx.createBiquadFilter();
            flt.type = 'bandpass';
            flt.frequency.value = 950;
            flt.Q.value = 2.4;
            const g = this.ctx.createGain();
            g.gain.setValueAtTime(0.001, t);
            g.gain.linearRampToValueAtTime(0.08, t + 0.03);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
            ns.connect(flt);
            flt.connect(g);
            g.connect(this.master);
            ns.start(t, Math.random(), 0.16);
          }
        }
      } else if (emotion === 'pout') {
        // Cute comedic pouty downward "hmmph!"
        this._softNote(basePitch * 0.88, basePitch * 0.64, now, 0.22, 'triangle', 0.12);
        this._softNote(basePitch * 0.72, basePitch * 0.58, now + 0.18, 0.2, 'sine', 0.1);
      } else if (emotion === 'awe') {
        // Dreamy tender shimmer + soft sigh
        this._softNote(basePitch * 1.0, basePitch * 1.33, now, 0.36, 'sine', 0.11);
        this.playMagicShimmer(0.75);
      } else if (emotion === 'surprised') {
        // Bouncy playful marimba hop
        this._softNote(basePitch * 1.05, basePitch * 1.55, now, 0.11, 'triangle', 0.13);
        this._softNote(basePitch * 1.45, basePitch * 1.25, now + 0.11, 0.12, 'sine', 0.09);
      } else {
        // Friendly greeting chirp on tap/pet
        this._softNote(basePitch * 1.0, basePitch * 1.22, now, 0.13, 'triangle', 0.11);
      }
    }

    _softNote(fStart, fEnd, startTime, dur, type, amp) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(fStart, startTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(80, fEnd), startTime + dur);
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(amp, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(startTime);
      osc.stop(startTime + dur + 0.02);
    }
  }

  global.SoundEngine = SoundEngine;
})(window);

(function (global) {
  'use strict';

  const ED = (global.EggDragon = global.EggDragon || {});

  // Pentatonic frequencies (C major / warm lullaby)
  const PENTATONIC = [
    261.63, 293.66, 329.63, 392.0, 440.0,
    523.25, 587.33, 659.25, 783.99, 880.0,
    1046.5, 1174.66,
  ];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.muted = false;
      this.unlocked = false;
      this.lastTime = {};
      this.noiseBuffer = null;
      this.breezeGain = null;
      this.breezeFilter = null;
    }

    unlock() {
      if (this.muted) return;
      try {
        if (!this.ctx) {
          const AC = global.AudioContext || global.webkitAudioContext;
          if (!AC) return;
          this.ctx = new AC();
          const comp = this.ctx.createDynamicsCompressor();
          comp.threshold.value = -16;
          comp.knee.value = 18;
          comp.ratio.value = 4;
          comp.attack.value = 0.01;
          comp.release.value = 0.2;

          const warmLP = this.ctx.createBiquadFilter();
          warmLP.type = 'lowpass';
          warmLP.frequency.value = 3400;
          warmLP.Q.value = 0.6;

          this.master = this.ctx.createGain();
          this.master.gain.value = 0.48;

          this.master.connect(warmLP);
          warmLP.connect(comp);
          comp.connect(this.ctx.destination);

          this._buildNoiseBuffer();
          this._startSoftAmbient();
        }
        if (this.ctx.state === 'suspended') {
          this.ctx.resume();
        }
        this.unlocked = true;
      } catch (_e) {
        // Audio unavailable
      }
    }

    setMuted(m) {
      this.muted = !!m;
      if (this.master && this.ctx) {
        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.48, now, 0.05);
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      if (!this.muted && !this.unlocked) {
        this.unlock();
      }
      return this.muted;
    }

    _canPlay(key, minGapMs) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return false;
      const now = performance.now();
      const prev = this.lastTime[key] || 0;
      if (now - prev < minGapMs) return false;
      this.lastTime[key] = now;
      return true;
    }

    _buildNoiseBuffer() {
      const sr = this.ctx.sampleRate;
      const len = sr * 2;
      const buf = this.ctx.createBuffer(1, len, sr);
      const out = buf.getChannelData(0);
      // Soft pink-ish filtered noise
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        out[i] = (b0 + b1 + b2 + white * 0.02) * 0.8;
      }
      this.noiseBuffer = buf;
    }

    _startSoftAmbient() {
      if (!this.noiseBuffer || !this.ctx) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 380;
      filter.Q.value = 1.2;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.014;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start();

      this.breezeFilter = filter;
      this.breezeGain = gain;
    }

    setBreezeIntensity(amount) {
      if (!this.ctx || !this.breezeGain || !this.breezeFilter) return;
      const now = this.ctx.currentTime;
      const a = Math.max(0, Math.min(1, amount));
      this.breezeGain.gain.setTargetAtTime(0.012 + a * 0.055, now, 0.35);
      this.breezeFilter.frequency.setTargetAtTime(360 + a * 420, now, 0.35);
    }

    // Soft hollow marimba knock on eggshell + delayed tiny reply from baby inside
    playEggTap(warmth) {
      if (!this._canPlay('eggTap', 110)) return;
      const now = this.ctx.currentTime;
      const baseFreq = 290 + warmth * 140 + (Math.random() - 0.5) * 18;

      this._playTone(baseFreq, now, 0.14, 'sine', 0.16, baseFreq * 0.88);
      this._playTone(baseFreq * 2.02, now, 0.06, 'triangle', 0.05, baseFreq * 1.9);

      // Baby inside knocks back gently ~150ms later
      const replyFreq = baseFreq * 1.48;
      this._playTone(replyFreq, now + 0.15, 0.12, 'sine', 0.11, replyFreq * 1.04);
    }

    // Velvet rubbing warmth + occasional soft marimba shimmer note
    playRubWarm(warmth, speed) {
      if (!this._canPlay('rub', 120)) return;
      const now = this.ctx.currentTime;
      const sp = Math.min(1, speed / 22);

      // Soft brushed velvet noise puff
      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 650 + warmth * 600;
        bp.Q.value = 1.6;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.045 * (0.4 + sp * 0.6), now + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        src.connect(bp);
        bp.connect(g);
        g.connect(this.master);
        src.start(now, Math.random() * 1.2, 0.18);
      }

      // Gentle pentatonic sparkle chime mapped to warmth
      if (Math.random() < 0.62) {
        const idx = Math.min(
          PENTATONIC.length - 1,
          Math.floor(warmth * 7) + Math.floor(Math.random() * 3)
        );
        const freq = PENTATONIC[idx];
        this._playTone(freq, now, 0.32, 'sine', 0.075, freq * 1.005);
      }
    }

    // Crisp-yet-soft eggshell crackle + warm shimmer
    playCrack(severity) {
      if (!this._canPlay('crack', 160)) return;
      const now = this.ctx.currentTime;
      if (this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.value = 1800 + severity * 500;
        hp.Q.value = 3.2;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.14, now + 0.008);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        src.connect(hp);
        hp.connect(g);
        g.connect(this.master);
        src.start(now, Math.random(), 0.1);
      }
      // Subtle porcelain overtone
      const note = PENTATONIC[6 + Math.floor(Math.random() * 4)];
      this._playTone(note, now + 0.02, 0.28, 'triangle', 0.07);
    }

    // Authentic soft water droplet bloop
    playDroplet(pitchScale) {
      if (!this._canPlay('drop', 95)) return;
      const now = this.ctx.currentTime;
      const s = pitchScale || (0.85 + Math.random() * 0.35);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420 * s, now);
      osc.frequency.exponentialRampToValueAtTime(980 * s, now + 0.09);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.07, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.12);
    }

    // Feather tucking soft swoop
    playFeatherTuck() {
      if (!this._canPlay('feather', 180)) return;
      const now = this.ctx.currentTime;
      this._playTone(392, now, 0.22, 'sine', 0.09, 523.25);
      this._playTone(587.33, now + 0.07, 0.25, 'sine', 0.07, 659.25);
    }

    // Joyful warm harp arpeggio on hatching
    playHatch() {
      if (!this._canPlay('hatch', 400)) return;
      const now = this.ctx.currentTime;
      const chord = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
      chord.forEach((f, i) => {
        const t = now + i * 0.075;
        this._playTone(f, t, 0.65, 'sine', 0.11);
        this._playTone(f * 2, t, 0.35, 'triangle', 0.03);
      });
      // Little baby dragon hello chirp
      this.playDragonVoice('joy', 1.15, 0.42);
    }

    // Dragon emotional voices: 'joy' | 'purr' | 'pout' | 'shy' | 'curious' | 'proud'
    playDragonVoice(emotion, pitchMult, delaySec) {
      const gap = emotion === 'purr' ? 240 : 180;
      if (!delaySec && !this._canPlay('voice_' + emotion, gap)) return;
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime + (delaySec || 0);
      const p = pitchMult || 1.0;

      if (emotion === 'joy' || emotion === 'excited') {
        this._playGlide(520 * p, 780 * p, now, 0.14, 'sine', 0.11);
        this._playGlide(660 * p, 980 * p, now + 0.11, 0.16, 'sine', 0.1);
      } else if (emotion === 'purr') {
        // Warm cello-like purr + soft bell
        this._playGlide(210 * p, 240 * p, now, 0.28, 'triangle', 0.085);
        this._playTone(440 * p, now + 0.05, 0.34, 'sine', 0.055);
      } else if (emotion === 'pout') {
        // Adorable grumpy little muted huff "mmu~"
        this._playGlide(390 * p, 290 * p, now, 0.19, 'triangle', 0.095);
        this._playGlide(310 * p, 255 * p, now + 0.14, 0.15, 'sine', 0.065);
      } else if (emotion === 'shy' || emotion === 'worried') {
        // Soft gentle descending whistle "fiu~"
        this._playGlide(560 * p, 420 * p, now, 0.24, 'sine', 0.08);
      } else if (emotion === 'curious') {
        // Inquisitive rising chirp "pyu?"
        this._playGlide(440 * p, 640 * p, now, 0.17, 'sine', 0.09);
      } else if (emotion === 'proud') {
        // Guardian dragon warm chordal hum
        this._playTone(261.63 * p, now, 0.55, 'sine', 0.09);
        this._playTone(329.63 * p, now + 0.06, 0.5, 'sine', 0.075);
        this._playTone(392.0 * p, now + 0.12, 0.48, 'triangle', 0.055);
      }
    }

    // Gentle non-fire dragon breath sounds
    playBreath(breathType) {
      if (!this._canPlay('breath', 160)) return;
      const now = this.ctx.currentTime;
      if (breathType === 'bubbles') {
        for (let i = 0; i < 3; i++) {
          const t = now + i * 0.07;
          const base = 460 + i * 110 + Math.random() * 60;
          this._playGlide(base, base * 1.65, t, 0.09, 'sine', 0.07);
        }
      } else if (breathType === 'petals' || breathType === 'dandelion') {
        const notes = [587.33, 659.25, 783.99];
        notes.forEach((n, i) => {
          this._playTone(n, now + i * 0.06, 0.28, 'sine', 0.06);
        });
      } else {
        // Stardust / musical motes
        const start = 5 + Math.floor(Math.random() * 3);
        for (let i = 0; i < 4; i++) {
          const f = PENTATONIC[Math.min(PENTATONIC.length - 1, start + i)];
          this._playTone(f, now + i * 0.055, 0.32, 'sine', 0.065);
        }
      }
    }

    playBloom() {
      if (!this._canPlay('bloom', 240)) return;
      const now = this.ctx.currentTime;
      this._playTone(659.25, now, 0.35, 'sine', 0.065);
      this._playTone(880.0, now + 0.08, 0.4, 'sine', 0.055);
    }

    playButterflyChime() {
      if (!this._canPlay('butterfly', 260)) return;
      const now = this.ctx.currentTime;
      const idx = 7 + Math.floor(Math.random() * 4);
      this._playTone(PENTATONIC[idx], now, 0.36, 'sine', 0.05);
    }

    _playTone(freq, startTime, duration, type, peakGain, endFreq) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration);
      }
      g.gain.setValueAtTime(0.0008, startTime);
      g.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.025, duration * 0.22));
      g.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);
      osc.connect(g);
      g.connect(this.master);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    }

    _playGlide(f1, f2, startTime, duration, type, peakGain) {
      this._playTone(f1, startTime, duration, type, peakGain, f2);
    }
  }

  ED.Audio = new SoundEngine();
})(window);

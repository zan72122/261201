(function () {
  window.Kuuki = window.Kuuki || {};

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

  class RealisticSoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.noiseBuffer = null;
      this.muted = false;
      this.lastWindTime = 0;
      this.lastChimeTime = 0;
      this.popStreak = 0;
      this.lastPopTime = 0;
    }

    init() {
      if (this.ctx) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 5;
      comp.attack.value = 0.004;
      comp.release.value = 0.14;

      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.72;
      this.master.connect(comp);
      comp.connect(this.ctx.destination);

      // Soft pink-weighted noise buffer (2.5s)
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * 2.5);
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.996 * b0 + w * 0.03;
        b1 = 0.984 * b1 + w * 0.033;
        b2 = 0.948 * b2 + w * 0.05;
        data[i] = (b0 + b1 + b2 + w * 0.2) * 1.35;
      }
      this.noiseBuffer = buf;
    }

    unlock() {
      this.init();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.02);
      }
      if (!this.muted) {
        this.unlock();
        this.playBubblePop();
      }
      return this.muted;
    }

    ready() {
      if (this.muted) return false;
      this.unlock();
      return !!(this.ctx && this.master);
    }

    pick(arr) {
      return arr[Math.floor(Math.random() * arr.length)];
    }

    noiseBurst(t, dur, filterType, fStart, fEnd, q, peak, attack = 0.02) {
      if (!this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = this.ctx.createBiquadFilter();
      flt.type = filterType;
      flt.Q.value = q;
      flt.frequency.setValueAtTime(Math.max(40, fStart), t);
      flt.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), t + dur);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + Math.min(attack, dur * 0.35));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      src.connect(flt);
      flt.connect(g);
      g.connect(this.master);
      src.start(t, Math.random() * 0.8, dur + 0.05);
      src.stop(t + dur + 0.06);
    }

    tone(t, dur, type, fStart, fEnd, peak, attack = 0.012) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(fStart, t);
      if (fEnd !== fStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, fEnd), t + dur);
      }
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    }

    // 5 Real Household Air Tools!
    playToolPuff(airType) {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;

      if (airType === 'pump') {
        // Hand pump: mechanical rubber piston "shuko-PSHH!"
        this.noiseBurst(t, 0.08, 'bandpass', 650, 1450, 2.6, 0.2, 0.01);
        this.noiseBurst(t + 0.06, 0.16, 'bandpass', 1500, 700, 1.8, 0.26, 0.015);
        this.tone(t + 0.04, 0.09, 'sine', 210, 130, 0.14, 0.008);
      } else if (airType === 'helium') {
        // Pressurized helium valve: silky bright "pssshhhh!"
        this.noiseBurst(t, 0.34, 'bandpass', 2400, 4200, 3.2, 0.22, 0.025);
        this.tone(t + 0.02, 0.32, 'sine', 780, 1180, 0.07, 0.04);
      } else if (airType === 'soap') {
        // Bubble wand: wet soapy "bloop-blip!"
        this.noiseBurst(t, 0.16, 'bandpass', 1100, 2400, 2.0, 0.12, 0.015);
        this.tone(t, 0.09, 'sine', 380, 740, 0.16, 0.008);
        this.tone(t + 0.07, 0.1, 'sine', 520, 960, 0.14, 0.008);
      } else if (airType === 'warm') {
        // Hairdryer: soft warm fan hum + smooth breeze "whoooosh!"
        this.noiseBurst(t, 0.36, 'bandpass', 380, 980, 1.4, 0.24, 0.05);
        this.tone(t, 0.34, 'triangle', 148, 172, 0.1, 0.04);
      } else if (airType === 'horn') {
        // Real rolled paper party blower / whistle: cheerful "paa-puu!"
        const base = this.pick([329.63, 392.0, 440.0, 523.25]);
        this._reedNote(t, 0.26, base * 0.94, base * 1.04, 0.2);
      }
    }

    _reedNote(t, dur, fStart, fEnd, peak) {
      const osc = this.ctx.createOscillator();
      const flt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(fStart, t);
      osc.frequency.exponentialRampToValueAtTime(fEnd, t + dur);

      flt.type = 'bandpass';
      flt.Q.value = 3.6;
      flt.frequency.setValueAtTime(fStart * 2.4, t);
      flt.frequency.exponentialRampToValueAtTime(fEnd * 3.8, t + dur * 0.4);
      flt.frequency.exponentialRampToValueAtTime(fEnd * 2.2, t + dur);

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.018);
      g.gain.setValueAtTime(peak * 0.85, t + dur * 0.72);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(flt);
      flt.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    }

    playInflate(level, kind, airType) {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      const pitch = 1 + (level - 1) * 0.22;

      if (kind === 'bag') {
        // Realistic crinkly plastic bag puffing open!
        this.noiseBurst(t, 0.18, 'highpass', 2600, 4800, 1.4, 0.18, 0.012);
        this.noiseBurst(t + 0.06, 0.14, 'bandpass', 1800, 3200, 2.2, 0.16, 0.01);
        this.tone(t, 0.14, 'sine', 190 * pitch, 340 * pitch, 0.12, 0.01);
      } else if (kind === 'kamifusen') {
        // Crisp light Japanese paper balloon "pafu-pon!"
        this.noiseBurst(t, 0.12, 'bandpass', 1200, 2400, 1.8, 0.16, 0.01);
        this.tone(t + 0.04, 0.15, 'sine', 260 * pitch, 410 * pitch, 0.2, 0.01);
      } else {
        // Taut rubber/vinyl inflation "fwoooop-bloop!"
        this.noiseBurst(t, 0.16, 'bandpass', 480 * pitch, 1400 * pitch, 2.2, 0.15, 0.015);
        this.tone(t, 0.18, 'sine', 195 * pitch, 430 * pitch, 0.22, 0.014);
        if (level >= 2) {
          // Subtle rubber stretch squeak when getting big!
          this.tone(t + 0.12, 0.09, 'sine', 760 * pitch, 980 * pitch, 0.07, 0.01);
        }
      }

      if (airType === 'horn') {
        setTimeout(() => this._reedNote(this.ctx.currentTime, 0.18, 440, 470, 0.14), 100);
      } else if (airType === 'soap') {
        setTimeout(() => this.playBubblePop(), 110);
      }
    }

    playTapObject(kind, inflated, airs) {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;

      if (!inflated) {
        // Soft flat thud / rustle on floor
        if (kind === 'bag' || kind === 'kamifusen') {
          this.noiseBurst(t, 0.1, 'highpass', 2400, 4200, 1.5, 0.14, 0.008);
        } else {
          this.tone(t, 0.09, 'triangle', 145, 110, 0.16, 0.006);
        }
        return;
      }

      if (kind === 'kamifusen') {
        // Iconic hollow paper balloon "PON!"
        this.tone(t, 0.14, 'sine', 310, 195, 0.24, 0.005);
        this.noiseBurst(t, 0.06, 'bandpass', 1800, 2600, 2.0, 0.1, 0.005);
      } else if (kind === 'bag') {
        // Crinkly floating bag "kasha!"
        this.noiseBurst(t, 0.12, 'highpass', 2800, 5200, 1.3, 0.18, 0.008);
        this.tone(t, 0.1, 'sine', 260, 320, 0.09, 0.008);
      } else if (kind === 'beachball') {
        // Bouncy glossy vinyl "boing-ponk!"
        this.tone(t, 0.16, 'sine', 240, 150, 0.26, 0.006);
        this.tone(t, 0.08, 'triangle', 480, 340, 0.1, 0.005);
      } else {
        // Rubber balloon / glove / swim ring hollow bounce "boing!"
        this.tone(t, 0.15, 'sine', 270, 175, 0.24, 0.006);
        this.tone(t + 0.02, 0.09, 'sine', 540, 620, 0.07, 0.008);
      }

      if (airs && airs.includes('horn')) {
        this._reedNote(t + 0.02, 0.18, this.pick([392, 440, 523.25]), 540, 0.15);
      }
    }

    playSquishRelease() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      // Realistic pinched balloon neck squeak + air release!
      this.tone(t, 0.15, 'sine', 640, 1120, 0.14, 0.012);
      this.noiseBurst(t + 0.08, 0.14, 'bandpass', 1100, 2200, 2.4, 0.18, 0.01);
    }

    playOverinflateSqueak() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      this.tone(t, 0.1, 'sine', 840, 1280, 0.12, 0.01);
      this.tone(t + 0.12, 0.1, 'sine', 960, 1420, 0.12, 0.01);
    }

    playBalloonZip() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      const dur = 2.0;

      // Authentic flapping rubber balloon neck "PFFFRRRRRBBBBTTTT!"
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const flt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, t);
      osc.frequency.linearRampToValueAtTime(510, t + 0.35);
      osc.frequency.linearRampToValueAtTime(220, t + 0.9);
      osc.frequency.linearRampToValueAtTime(410, t + 1.35);
      osc.frequency.exponentialRampToValueAtTime(110, t + dur);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(30, t);
      lfo.frequency.linearRampToValueAtTime(15, t + dur);
      lfoGain.gain.value = 64;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(980, t);
      flt.frequency.linearRampToValueAtTime(1600, t + 0.5);
      flt.frequency.exponentialRampToValueAtTime(400, t + dur);
      flt.Q.value = 2.3;

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.24, t + 0.04);
      g.gain.setValueAtTime(0.22, t + dur * 0.72);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(flt);
      flt.connect(g);
      g.connect(this.master);
      osc.start(t);
      lfo.start(t);
      osc.stop(t + dur + 0.05);
      lfo.stop(t + dur + 0.05);

      this.noiseBurst(t, dur * 0.95, 'bandpass', 1800, 600, 1.5, 0.2, 0.03);
    }

    playPlop() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      this.tone(t, 0.12, 'sine', 210, 90, 0.22, 0.006);
    }

    playBubblePop() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      if (t - this.lastPopTime > 1.1) this.popStreak = 0;
      this.lastPopTime = t;
      const freq = PENTATONIC[(this.popStreak++) % PENTATONIC.length];
      this.tone(t, 0.075, 'sine', freq * 0.75, freq * 1.38, 0.16, 0.004);
    }

    playBounce(soft = false) {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      this.tone(t, 0.11, 'sine', soft ? 210 : 260, soft ? 125 : 140, soft ? 0.11 : 0.18, 0.005);
    }

    // Authentic mechanical Japanese stand-fan button "KACHIK!"
    playFanClick(powerLevel) {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      // Crisp plastic-spring switch click
      this.noiseBurst(t, 0.032, 'bandpass', 1800, 900, 3.0, 0.32, 0.003);
      this.tone(t, 0.04, 'triangle', powerLevel === 2 ? 520 : powerLevel === 1 ? 420 : 280, 160, 0.22, 0.003);
      if (powerLevel === 2) {
        // Big satisfying deep motor spin-up + clean rushing fan wind!
        this.tone(t + 0.04, 1.4, 'triangle', 72, 138, 0.14, 0.18);
        this.noiseBurst(t + 0.06, 2.6, 'bandpass', 240, 880, 1.1, 0.28, 0.35);
      } else if (powerLevel === 1) {
        this.tone(t + 0.04, 0.7, 'triangle', 68, 98, 0.08, 0.12);
        this.noiseBurst(t + 0.05, 0.85, 'bandpass', 220, 480, 1.3, 0.12, 0.18);
      } else {
        // Motor winding down smoothly to quiet stillness!
        this.tone(t + 0.02, 0.65, 'triangle', 128, 52, 0.09, 0.03);
        this.noiseBurst(t + 0.02, 0.55, 'lowpass', 620, 140, 1.0, 0.12, 0.04);
      }
    }

    // Subtle continuous fan breeze pulse while fan is on HIGH (gentle, never harsh)
    playFanWindPulse() {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      this.noiseBurst(t, 1.4, 'bandpass', 380, 560, 1.1, 0.12, 0.35);
    }

    playWindSwish(speed) {
      if (!this.ready()) return;
      const t = this.ctx.currentTime;
      if (t - this.lastWindTime < 0.16) return;
      this.lastWindTime = t;
      const norm = Math.min(1, speed / 36);
      this.noiseBurst(t, 0.24, 'bandpass', 380 + norm * 650, 720 + norm * 800, 2.6, 0.06 + norm * 0.1, 0.03);
    }
  }

  window.Kuuki.audio = new RealisticSoundEngine();
})();

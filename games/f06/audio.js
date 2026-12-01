(function () {
  'use strict';

  class RealSoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.master = null;
      this.noiseBuf = null;
      this.lastDigTime = 0;
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.45;
        this.master.connect(this.ctx.destination);
        this._buildNoise();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    _buildNoise() {
      if (!this.ctx) return;
      const len = this.ctx.sampleRate * 1.4;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      // Warm pink-ish noise for realistic water, sand, and wind
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 1.6));
      }
      this.noiseBuf = buf;
    }

    setMuted(m) {
      this.muted = !!m;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.45, this.ctx.currentTime, 0.02);
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    _ready() {
      if (this.muted) return false;
      if (!this.ctx) this.unlock();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return !!this.ctx;
    }

    _tone(opts) {
      if (!this._ready()) return;
      const now = this.ctx.currentTime + (opts.delay || 0);
      const dur = opts.dur || 0.18;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = opts.type || 'sine';
      osc.frequency.setValueAtTime(opts.freq || 440, now);
      if (opts.freqEnd) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, opts.freqEnd), now + dur);
      }
      const vol = opts.vol || 0.2;
      const atk = opts.attack || 0.008;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + atk);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    }

    _noise(opts) {
      if (!this._ready() || !this.noiseBuf) return;
      const now = this.ctx.currentTime + (opts.delay || 0);
      const dur = opts.dur || 0.25;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = dur > 1.2;

      const filter = this.ctx.createBiquadFilter();
      filter.type = opts.filterType || 'bandpass';
      filter.frequency.setValueAtTime(opts.freq || 900, now);
      if (opts.freqEnd) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(60, opts.freqEnd), now + dur);
      }
      filter.Q.value = opts.Q || 1.2;

      const gain = this.ctx.createGain();
      const vol = opts.vol || 0.2;
      const atk = opts.attack || 0.015;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + atk);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(now);
      src.stop(now + dur + 0.04);
    }

    playOpenCurtain() {
      // Morning breeze + soft sparrows + warm gentle water plink
      this._noise({ freq: 650, freqEnd: 1100, dur: 0.45, vol: 0.14, Q: 0.8 });
      this.playSparrow();
      this.playWaterDrop(1.1);
    }

    playWaterDrop(pitch = 1) {
      const f = (520 + Math.random() * 180) * pitch;
      this._tone({ freq: f * 0.65, freqEnd: f * 1.85, type: 'sine', dur: 0.095, vol: 0.22, attack: 0.004 });
    }

    playSplash(intensity = 1) {
      const k = Math.max(0.5, Math.min(1.6, intensity));
      this._noise({ freq: 1200, freqEnd: 380, dur: 0.26 * k, vol: 0.28 * k, Q: 0.7 });
      this._tone({ freq: 280, freqEnd: 740, type: 'sine', dur: 0.11, vol: 0.18 * k, delay: 0.02 });
      this._tone({ freq: 420, freqEnd: 980, type: 'sine', dur: 0.09, vol: 0.14 * k, delay: 0.06 });
    }

    playPour() {
      this._noise({ freq: 1450, freqEnd: 950, dur: 0.42, vol: 0.18, Q: 1.5 });
      for (let i = 0; i < 4; i++) {
        this._tone({
          freq: 520 + i * 95,
          freqEnd: 920 + i * 130,
          type: 'sine',
          dur: 0.07,
          vol: 0.12,
          delay: i * 0.075
        });
      }
    }

    playDig() {
      const now = performance.now();
      if (now - this.lastDigTime < 75) return;
      this.lastDigTime = now;
      this._noise({ freq: 680, freqEnd: 420, dur: 0.12, vol: 0.18, Q: 1.1 });
    }

    playBubblePop(size = 1) {
      const base = Math.max(360, Math.min(980, 740 / Math.max(0.55, size)));
      this._tone({ freq: base * 0.75, freqEnd: base * 1.9, type: 'sine', dur: 0.075, vol: 0.19, attack: 0.003 });
    }

    playMarbleClink() {
      this._tone({ freq: 2350, freqEnd: 2290, type: 'sine', dur: 0.16, vol: 0.16, attack: 0.002 });
      this._tone({ freq: 3820, freqEnd: 3780, type: 'sine', dur: 0.1, vol: 0.09, attack: 0.002 });
    }

    playRubberBounce(strength = 1) {
      const s = Math.max(0.3, Math.min(1.4, strength));
      this._tone({ freq: 145, freqEnd: 290, type: 'sine', dur: 0.14, vol: 0.28 * s, attack: 0.004 });
      this._tone({ freq: 240, freqEnd: 115, type: 'triangle', dur: 0.12, vol: 0.12 * s, delay: 0.03 });
    }

    playDuckSqueak() {
      this._tone({ freq: 880, freqEnd: 1220, type: 'triangle', dur: 0.09, vol: 0.18 });
      this._tone({ freq: 1180, freqEnd: 790, type: 'triangle', dur: 0.12, vol: 0.16, delay: 0.08 });
    }

    playWoodKnock() {
      this._tone({ freq: 390, freqEnd: 190, type: 'triangle', dur: 0.07, vol: 0.24, attack: 0.003 });
      this._noise({ freq: 900, dur: 0.04, vol: 0.12, Q: 2.0 });
    }

    playSparrow() {
      this._tone({ freq: 2200, freqEnd: 2950, type: 'sine', dur: 0.08, vol: 0.12 });
      this._tone({ freq: 2650, freqEnd: 2150, type: 'sine', dur: 0.07, vol: 0.11, delay: 0.09 });
      this._tone({ freq: 2350, freqEnd: 3100, type: 'sine', dur: 0.09, vol: 0.12, delay: 0.2 });
    }

    playCatMeow() {
      this._tone({ freq: 490, freqEnd: 710, type: 'triangle', dur: 0.18, vol: 0.16 });
      this._tone({ freq: 710, freqEnd: 460, type: 'triangle', dur: 0.26, vol: 0.15, delay: 0.16 });
    }

    playFrog() {
      this._tone({ freq: 230, freqEnd: 360, type: 'triangle', dur: 0.09, vol: 0.19 });
      this._tone({ freq: 260, freqEnd: 420, type: 'triangle', dur: 0.11, vol: 0.17, delay: 0.11 });
    }

    playSoftWind() {
      this._noise({ freq: 780, freqEnd: 1250, dur: 0.34, vol: 0.14, Q: 0.9 });
    }

    playBloom() {
      [523.25, 659.25, 783.99].forEach((f, i) => {
        this._tone({ freq: f, type: 'sine', dur: 0.26, vol: 0.11, delay: i * 0.05 });
      });
    }

    playTunnelRumble() {
      this._noise({ freq: 220, freqEnd: 340, dur: 0.28, vol: 0.22, Q: 1.4 });
    }

    playTunnelLaunch(speedRatio = 1) {
      const p = Math.max(0.75, Math.min(1.5, speedRatio));
      this._noise({ freq: 950 * p, freqEnd: 420, dur: 0.22, vol: 0.25, Q: 0.9 });
      this._tone({ freq: 220 * p, freqEnd: 620 * p, type: 'sine', dur: 0.18, vol: 0.26 });
    }

    playGurgle(level = 1) {
      // Realistic rising water-pressure bubbles (ポコポコ -> ゴボゴボ!)
      const count = 2 + Math.min(3, level);
      for (let i = 0; i < count; i++) {
        const f = 260 + level * 70 + i * 85;
        this._tone({
          freq: f * 0.72,
          freqEnd: f * 1.65,
          type: 'sine',
          dur: 0.09,
          vol: 0.16 + level * 0.02,
          delay: i * 0.065
        });
      }
      this._noise({ freq: 520 + level * 140, dur: 0.2, vol: 0.12 + level * 0.02, Q: 1.3 });
    }

    playGusherStart(roomIdx = 0) {
      // Massive real water fountain eruption + shimmering mist!
      this._noise({ freq: 380, freqEnd: 1850, dur: 0.55, vol: 0.36, Q: 0.65, attack: 0.04 });
      this._noise({ freq: 1450, freqEnd: 920, dur: 1.35, vol: 0.26, Q: 0.85, delay: 0.28 });
      // Joyful sparkling splash cascade
      for (let i = 0; i < 7; i++) {
        this._tone({
          freq: 460 + i * 120,
          freqEnd: 880 + i * 165,
          type: 'sine',
          dur: 0.13,
          vol: 0.13,
          delay: 0.12 + i * 0.08
        });
      }
      if (roomIdx === 0) {
        setTimeout(() => this.playSparrow(), 420);
      } else if (roomIdx === 2) {
        setTimeout(() => this.playDuckSqueak(), 450);
      }
    }

    playDrain() {
      this._noise({ freq: 1100, freqEnd: 260, dur: 0.45, vol: 0.22, Q: 1.2 });
      this._tone({ freq: 520, freqEnd: 210, type: 'sine', dur: 0.36, vol: 0.16 });
    }

    playObjectSound(type, speed = 1) {
      switch (type) {
        case 'marble': this.playMarbleClink(); break;
        case 'ball':
        case 'pingpong': this.playRubberBounce(speed); break;
        case 'duck': this.playDuckSqueak(); break;
        case 'wateringcan':
        case 'bathcup': this.playPour(); break;
        case 'acorn':
        case 'pinecone':
        case 'scoop': this.playWoodKnock(); break;
        case 'dandelion': this.playSoftWind(); break;
        case 'cat': this.playCatMeow(); break;
        case 'sparrow': this.playSparrow(); break;
        case 'bubblebottle':
        case 'soap': this.playBubblePop(1); break;
        case 'sponge': this.playSplash(0.75); break;
        case 'bucket':
        case 'basin': this.playWoodKnock(); break;
        case 'leafboat': this.playWaterDrop(1.2); break;
        default: this.playWaterDrop(1); break;
      }
    }
  }

  window.Pokkari = window.Pokkari || {};
  window.Pokkari.audio = new RealSoundEngine();
})();

(function () {
  'use strict';

  const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.master = null;
      this.noiseBuf = null;
      this.noteStep = 0;
      this.lastStretchTime = 0;
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.42;
        this.master.connect(this.ctx.destination);
        this._buildNoise();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    _buildNoise() {
      if (!this.ctx) return;
      const len = this.ctx.sampleRate * 0.6;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuf = buf;
    }

    setMuted(m) {
      this.muted = !!m;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.02);
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    _ready() {
      if (this.muted) return false;
      if (!this.ctx) this.unlock();
      if (!this.ctx || this.ctx.state === 'suspended') {
        if (this.ctx) this.ctx.resume().catch(() => {});
      }
      return !!this.ctx;
    }

    _tone(opts) {
      if (!this._ready()) return;
      const now = this.ctx.currentTime + (opts.delay || 0);
      const dur = opts.dur || 0.25;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = opts.type || 'sine';
      osc.frequency.setValueAtTime(opts.freq || 440, now);
      if (opts.freqEnd) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, opts.freqEnd), now + dur);
      }

      const vol = opts.vol || 0.22;
      const atk = opts.attack || 0.012;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + atk);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    }

    _puff(vol = 0.14, dur = 0.18, freq = 900, delay = 0) {
      if (!this._ready() || !this.noiseBuf) return;
      const now = this.ctx.currentTime + delay;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(freq, now);
      filter.Q.value = 1.6;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(now);
      src.stop(now + dur + 0.02);
    }

    playOpenCurtain() {
      const notes = [392.0, 523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        this._tone({ freq: f, type: 'triangle', dur: 0.45, vol: 0.2, delay: i * 0.065 });
        this._tone({ freq: f * 2, type: 'sine', dur: 0.28, vol: 0.07, delay: i * 0.065 + 0.01 });
      });
    }

    playPoko(pitch = 1) {
      this._tone({
        freq: 220 * pitch,
        freqEnd: 520 * pitch,
        type: 'sine',
        dur: 0.13,
        vol: 0.28,
        attack: 0.008
      });
      this._tone({
        freq: 440 * pitch,
        freqEnd: 740 * pitch,
        type: 'triangle',
        dur: 0.09,
        vol: 0.12,
        delay: 0.02
      });
    }

    playBubblePop(size = 1) {
      const base = Math.max(320, Math.min(920, 680 / Math.max(0.55, size)));
      this._tone({
        freq: base * 0.65,
        freqEnd: base * 1.9,
        type: 'sine',
        dur: 0.11,
        vol: 0.24,
        attack: 0.005
      });
    }

    playStarChime(idx) {
      const f = PENTA[(idx != null ? idx : this.noteStep++) % PENTA.length];
      this._tone({ freq: f * 1.5, type: 'sine', dur: 0.55, vol: 0.18, attack: 0.006 });
      this._tone({ freq: f * 3.0, type: 'sine', dur: 0.3, vol: 0.06, attack: 0.005 });
    }

    playCloudPuff() {
      this._puff(0.18, 0.22, 750);
      this._tone({ freq: 240, freqEnd: 330, type: 'sine', dur: 0.19, vol: 0.22 });
    }

    playMusicNote(idx) {
      const f = PENTA[(idx != null ? idx : this.noteStep++) % PENTA.length];
      this._tone({ freq: f, type: 'triangle', dur: 0.34, vol: 0.24, attack: 0.006 });
      this._tone({ freq: f * 2, type: 'sine', dur: 0.18, vol: 0.08, attack: 0.004 });
    }

    playSlurp() {
      this._tone({
        freq: 540,
        freqEnd: 170,
        type: 'sine',
        dur: 0.22,
        vol: 0.3,
        attack: 0.01
      });
      this._tone({
        freq: 360,
        freqEnd: 140,
        type: 'triangle',
        dur: 0.18,
        vol: 0.14,
        delay: 0.04
      });
    }

    playLaunch(sizeScale = 1) {
      const p = 1 / Math.pow(Math.max(0.45, Math.min(2.0, sizeScale)), 0.72);
      this._tone({
        freq: 190 * p,
        freqEnd: 620 * p,
        type: 'sine',
        dur: 0.26,
        vol: 0.32,
        attack: 0.008
      });
      this._tone({
        freq: 523.25 * p,
        type: 'triangle',
        dur: 0.3,
        vol: 0.16,
        delay: 0.07
      });
      this._tone({
        freq: 659.25 * p,
        type: 'triangle',
        dur: 0.35,
        vol: 0.14,
        delay: 0.13
      });
    }

    playTransform(dim) {
      if (dim === 'ocean') {
        [0, 1, 2].forEach((i) => {
          this._tone({
            freq: 380 + i * 140,
            freqEnd: 680 + i * 190,
            type: 'sine',
            dur: 0.14,
            vol: 0.2,
            delay: i * 0.06
          });
        });
      } else if (dim === 'star') {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          this._tone({ freq: f * 1.5, type: 'sine', dur: 0.5, vol: 0.15, delay: i * 0.05 });
        });
      } else if (dim === 'cloud') {
        this._puff(0.2, 0.26, 650);
        [392, 493.88, 587.33].forEach((f, i) => {
          this._tone({ freq: f, type: 'sine', dur: 0.38, vol: 0.16, delay: i * 0.055 });
        });
      } else if (dim === 'music') {
        [523.25, 659.25, 783.99, 880, 1046.5].forEach((f, i) => {
          this._tone({ freq: f, type: 'triangle', dur: 0.24, vol: 0.2, delay: i * 0.045 });
        });
      }
    }

    playFusion(comboIdx = 0) {
      // Swirling upward buildup + joyous chord
      this._tone({ freq: 260, freqEnd: 880, type: 'sine', dur: 0.38, vol: 0.24 });
      const melodies = [
        [523.25, 659.25, 783.99, 1046.5, 1318.5],
        [587.33, 739.99, 880.0, 1174.66, 1318.5],
        [523.25, 783.99, 659.25, 1046.5, 1174.66],
        [659.25, 783.99, 880.0, 1046.5, 1567.98],
        [523.25, 587.33, 659.25, 783.99, 1046.5],
        [440.0, 523.25, 659.25, 880.0, 1046.5]
      ];
      const seq = melodies[comboIdx % melodies.length];
      seq.forEach((f, i) => {
        this._tone({ freq: f, type: 'triangle', dur: 0.55, vol: 0.2, delay: 0.12 + i * 0.08 });
        this._tone({ freq: f * 1.5, type: 'sine', dur: 0.35, vol: 0.07, delay: 0.14 + i * 0.08 });
      });
    }

    playPeek(kind) {
      if (kind === 'frog') {
        this._tone({ freq: 240, freqEnd: 380, type: 'triangle', dur: 0.1, vol: 0.24 });
        this._tone({ freq: 290, freqEnd: 480, type: 'triangle', dur: 0.12, vol: 0.22, delay: 0.1 });
      } else if (kind === 'bird') {
        this._tone({ freq: 1100, freqEnd: 1650, type: 'sine', dur: 0.11, vol: 0.18 });
        this._tone({ freq: 1320, freqEnd: 1760, type: 'sine', dur: 0.14, vol: 0.18, delay: 0.11 });
      } else if (kind === 'moon') {
        this.playStarChime(4);
        this.playStarChime(6);
      } else {
        this.playPoko(1.15 + Math.random() * 0.3);
      }
    }

    playToyVoice(toyType, dim, sizeScale = 1) {
      const p = 1 / Math.pow(Math.max(0.5, Math.min(1.9, sizeScale)), 0.65);

      if (dim === 'music') {
        const base = PENTA[this.noteStep++ % PENTA.length] * p;
        this._tone({ freq: base, type: 'triangle', dur: 0.36, vol: 0.24 });
        this._tone({ freq: base * 1.25, type: 'sine', dur: 0.26, vol: 0.14, delay: 0.06 });
        return;
      }

      switch (toyType) {
        case 'cat':
          this._tone({ freq: 520 * p, freqEnd: 760 * p, type: 'triangle', dur: 0.16, vol: 0.22 });
          this._tone({ freq: 760 * p, freqEnd: 470 * p, type: 'triangle', dur: 0.24, vol: 0.2, delay: 0.14 });
          break;
        case 'duck':
          this._tone({ freq: 440 * p, freqEnd: 340 * p, type: 'sawtooth', dur: 0.11, vol: 0.11 });
          this._tone({ freq: 470 * p, freqEnd: 350 * p, type: 'sawtooth', dur: 0.12, vol: 0.1, delay: 0.13 });
          break;
        case 'teapot':
          this._puff(0.16, 0.22, 1200 * p);
          this._tone({ freq: 780 * p, freqEnd: 1180 * p, type: 'sine', dur: 0.24, vol: 0.18 });
          break;
        case 'clock':
          [0, 1, 2, 3].forEach((i) => {
            this._tone({ freq: (i % 2 === 0 ? 1180 : 1480) * p, type: 'sine', dur: 0.11, vol: 0.16, delay: i * 0.05 });
          });
          break;
        case 'cake':
        case 'donut':
          this._tone({ freq: 310 * p, freqEnd: 520 * p, type: 'sine', dur: 0.16, vol: 0.26 });
          this._tone({ freq: 480 * p, freqEnd: 390 * p, type: 'sine', dur: 0.14, vol: 0.18, delay: 0.09 });
          break;
        case 'flower':
        case 'umbrella':
          this._tone({ freq: 523 * p, freqEnd: 784 * p, type: 'triangle', dur: 0.2, vol: 0.2 });
          break;
        case 'train':
          this._tone({ freq: 440 * p, type: 'triangle', dur: 0.16, vol: 0.2 });
          this._tone({ freq: 554.37 * p, type: 'triangle', dur: 0.26, vol: 0.2, delay: 0.16 });
          break;
        case 'crown':
        case 'wand':
          [523.25, 659.25, 783.99].forEach((f, i) => {
            this._tone({ freq: f * p, type: 'triangle', dur: 0.3, vol: 0.18, delay: i * 0.06 });
          });
          break;
        case 'wateringcan':
          [0, 1, 2, 3].forEach((i) => {
            this._tone({
              freq: (520 + i * 120) * p,
              freqEnd: (820 + i * 160) * p,
              type: 'sine',
              dur: 0.09,
              vol: 0.16,
              delay: i * 0.045
            });
          });
          break;
        case 'balloon':
          this._tone({ freq: 620 * p, freqEnd: 940 * p, type: 'sine', dur: 0.14, vol: 0.2 });
          break;
        default:
          this.playPoko(p);
          break;
      }

      if (dim === 'ocean') {
        this.playBubblePop(sizeScale);
      } else if (dim === 'star') {
        this.playStarChime();
      } else if (dim === 'cloud') {
        this._puff(0.14, 0.18, 820);
      }
    }

    playStretchTick(ratio) {
      if (!this._ready()) return;
      const now = performance.now();
      if (now - this.lastStretchTime < 85) return;
      this.lastStretchTime = now;
      const f = 260 + ratio * 460;
      this._tone({ freq: f, freqEnd: f * 1.08, type: 'sine', dur: 0.07, vol: 0.13 });
    }

    playTidy() {
      const notes = [1046.5, 880, 783.99, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        this._tone({ freq: f, type: 'triangle', dur: 0.28, vol: 0.18, delay: i * 0.055 });
      });
    }

    playRoomSwitch(roomIdx) {
      const chords = [
        [523.25, 659.25, 783.99],
        [587.33, 739.99, 880.0],
        [440.0, 523.25, 659.25]
      ];
      const ch = chords[roomIdx % chords.length];
      ch.forEach((f, i) => {
        this._tone({ freq: f, type: 'triangle', dur: 0.42, vol: 0.18, delay: i * 0.05 });
      });
    }

    playChargeOrb(step, maxSteps = 5) {
      const idx = Math.max(0, Math.min(PENTA.length - 1, step));
      const f = PENTA[idx];
      this._tone({ freq: f, type: 'triangle', dur: 0.28, vol: 0.22, attack: 0.008 });
      this._tone({ freq: f * 2, type: 'sine', dur: 0.22, vol: 0.1, delay: 0.03 });
      if (step >= maxSteps) {
        this._tone({ freq: f * 1.5, type: 'sine', dur: 0.42, vol: 0.16, delay: 0.07 });
      }
    }

    playHoleReadyPulse() {
      [659.25, 783.99, 1046.5].forEach((f, i) => {
        this._tone({ freq: f, type: 'triangle', dur: 0.34, vol: 0.2, delay: i * 0.065 });
      });
    }

    playWorldFlip(targetDim) {
      // Joyful expanding rubbery whoosh + radiant storybook fanfare!
      this._tone({ freq: 210, freqEnd: 880, type: 'sine', dur: 0.55, vol: 0.28, attack: 0.02 });
      this._puff(0.22, 0.42, 950, 0.05);

      const fanfares = {
        ocean: [523.25, 587.33, 659.25, 783.99, 1046.5, 1318.51],
        star: [587.33, 783.99, 880.0, 1174.66, 1318.51, 1567.98],
        cloud: [523.25, 659.25, 783.99, 880.0, 1046.5, 1174.66],
        music: [523.25, 659.25, 783.99, 1046.5, 880.0, 1318.51],
        room: [659.25, 587.33, 523.25, 659.25, 783.99, 1046.5]
      };
      const seq = fanfares[targetDim] || fanfares.ocean;
      seq.forEach((f, i) => {
        this._tone({ freq: f, type: 'triangle', dur: 0.62, vol: 0.22, delay: 0.18 + i * 0.075 });
        this._tone({ freq: f * 2, type: 'sine', dur: 0.38, vol: 0.08, delay: 0.2 + i * 0.075 });
      });
    }
  }

  window.Pokkari = window.Pokkari || {};
  window.Pokkari.audio = new SoundEngine();
})();

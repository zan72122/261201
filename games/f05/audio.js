// Web Audio procedural synthesizer & musical Foley engine for かげのへんしん
(function (global) {
  'use strict';

  // C major pentatonic frequencies across octaves for always-harmonious play
  const PENTA = [
    130.81, 146.83, 164.81, 196.00, 220.00, // C3..A3
    261.63, 293.66, 329.63, 392.00, 440.00, // C4..A4
    523.25, 587.33, 659.25, 783.99, 880.00, // C5..A5
    1046.50, 1174.66, 1318.51, 1567.98      // C6..G6
  ];

  // Signature musical motifs per object/hybrid
  const VOICE_PROFILES = {
    // 6 base objects
    teapot:  { type: 'sine',     notes: [10, 12],     dur: 0.22, slide: 1.08, airy: true },
    melon:   { type: 'triangle', notes: [7, 10],      dur: 0.14, plonk: true },
    boot:    { type: 'triangle', notes: [5, 8],       dur: 0.16, boing: true },
    cloud:   { type: 'sine',     notes: [11, 13, 15], dur: 0.34, chord: true },
    cake:    { type: 'sine',     notes: [12, 14, 15], dur: 0.20, bell: true },
    trumpet: { type: 'sawtooth', notes: [8, 10, 12],  dur: 0.18, brass: true },

    // 15 Henshin hybrids
    'melon+teapot':   { type: 'sine',     notes: [8, 10, 13],      dur: 0.22, airy: true, plonk: true },
    'boot+teapot':    { type: 'triangle', notes: [7, 10, 12, 10],  dur: 0.14, boing: true, airy: true },
    'cloud+teapot':   { type: 'sine',     notes: [6, 9, 13, 15],   dur: 0.28, slide: 1.15, airy: true },
    'cake+teapot':    { type: 'sine',     notes: [11, 13, 15, 13], dur: 0.18, bell: true },
    'teapot+trumpet': { type: 'sawtooth', notes: [6, 8, 10, 13],   dur: 0.17, brass: true, airy: true },
    'boot+melon':     { type: 'triangle', notes: [7, 9, 7, 12],    dur: 0.14, boing: true, plonk: true },
    'cloud+melon':    { type: 'sine',     notes: [10, 12, 14, 15], dur: 0.32, chord: true, slide: 1.04 },
    'cake+melon':     { type: 'sine',     notes: [12, 14, 12, 15], dur: 0.17, bell: true, slide: 1.08 },
    'melon+trumpet':  { type: 'sawtooth', notes: [5, 8, 10, 14],   dur: 0.24, brass: true, slide: 1.12 },
    'boot+cloud':     { type: 'triangle', notes: [9, 11, 13, 15],  dur: 0.16, boing: true, chord: true },
    'boot+cake':      { type: 'sine',     notes: [10, 12, 15, 14], dur: 0.16, bell: true, boing: true },
    'boot+trumpet':   { type: 'sawtooth', notes: [7, 10, 9, 12],   dur: 0.15, brass: true, boing: true },
    'cake+cloud':     { type: 'sine',     notes: [10, 12, 14, 16], dur: 0.30, chord: true, bell: true },
    'cloud+trumpet':  { type: 'sawtooth', notes: [6, 10, 12, 15],  dur: 0.22, brass: true, chord: true },
    'cake+trumpet':   { type: 'sawtooth', notes: [10, 12, 14, 15], dur: 0.16, brass: true, bell: true },
  };

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.muted = false;
      this._noiseBuffer = null;
      this._lastSunTick = -1;
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();

        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 18;
        comp.ratio.value = 6;
        comp.attack.value = 0.004;
        comp.release.value = 0.14;

        this.master = this.ctx.createGain();
        this.master.gain.value = 0.55;
        this.master.connect(comp);
        comp.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    unlock() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      try {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        g.gain.value = 0.0001;
        osc.connect(g);
        g.connect(this.master);
        osc.start();
        osc.stop(ctx.currentTime + 0.01);
      } catch (_) {}
    }

    setMuted(flag) {
      this.muted = !!flag;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.55, this.ctx.currentTime, 0.02);
      }
    }

    _getNoiseBuffer(ctx) {
      if (this._noiseBuffer) return this._noiseBuffer;
      const len = Math.floor(ctx.sampleRate * 0.4);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this._noiseBuffer = buf;
      return buf;
    }

    _playTone(opts) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const now = opts.time ?? ctx.currentTime;
      const dur = opts.dur ?? 0.2;
      const vol = opts.vol ?? 0.22;
      const freq = Math.max(55, Math.min(3600, opts.freq ?? 440));
      const endFreq = opts.endFreq ? Math.max(55, Math.min(3600, opts.endFreq)) : null;

      const osc = ctx.createOscillator();
      osc.type = opts.type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
      }

      // Optional jelly vibrato LFO
      if (opts.vibrato) {
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.setValueAtTime(11, now);
        lfoGain.gain.setValueAtTime(freq * 0.08, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        lfo.start(now);
        lfo.stop(now + dur + 0.05);
      }

      let outNode = osc;
      if (opts.filterFreq) {
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(opts.filterFreq, now);
        filter.Q.value = opts.filterQ ?? 2.0;
        osc.connect(filter);
        outNode = filter;
      }

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + Math.min(0.025, dur * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      outNode.connect(gain);
      gain.connect(this.master);

      osc.start(now);
      osc.stop(now + dur + 0.04);
    }

    _playPuff(time, vol = 0.08, dur = 0.14, freq = 1800) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const src = ctx.createBufferSource();
      src.buffer = this._getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(freq, time);
      filter.Q.value = 1.6;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(vol, time + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(time);
      src.stop(time + dur + 0.02);
    }

    playStart() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      const seq = [5, 7, 9, 10, 12, 15];
      seq.forEach((idx, i) => {
        this._playTone({
          time: t + i * 0.065,
          freq: PENTA[idx],
          dur: 0.36,
          vol: 0.20,
          type: 'triangle',
        });
        this._playTone({
          time: t + i * 0.065 + 0.015,
          freq: PENTA[idx] * 2,
          dur: 0.24,
          vol: 0.07,
          type: 'sine',
        });
      });
    }

    playGrab() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      this._playTone({
        time: t,
        freq: 330,
        endFreq: 495,
        dur: 0.09,
        vol: 0.14,
        type: 'sine',
      });
    }

    playSpawn(kind) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      this._playTone({
        time: t,
        freq: 240,
        endFreq: 520,
        dur: 0.13,
        vol: 0.18,
        type: 'sine',
      });
      this.playCreatureVoice(kind, { pitchScale: 1.05, short: true });
    }

    playSunSlide(sunT) {
      // Gentle kalimba sparkle across 7 notches along the sky arc
      const notch = Math.round(sunT * 6);
      if (notch === this._lastSunTick) return;
      this._lastSunTick = notch;
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const idx = 8 + Math.min(6, Math.abs(3 - notch) === 0 ? 6 : 6 - Math.abs(3 - notch) * 2);
      this._playTone({
        time: ctx.currentTime,
        freq: PENTA[Math.max(5, Math.min(15, idx))],
        dur: 0.22,
        vol: 0.11,
        type: 'sine',
      });
    }

    playDayNight(isNight) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      const notes = isNight ? [15, 13, 12, 10, 8] : [7, 9, 10, 12, 15];
      notes.forEach((idx, i) => {
        this._playTone({
          time: t + i * 0.07,
          freq: PENTA[idx],
          dur: 0.45,
          vol: 0.15,
          type: isNight ? 'sine' : 'triangle',
        });
      });
    }

    playPuddleEnter(puddleType) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      if (puddleType === 'wings') {
        [10, 12, 14, 15, 17].forEach((idx, i) => {
          this._playTone({
            time: t + i * 0.045,
            freq: PENTA[idx],
            dur: 0.34,
            vol: 0.14,
            type: 'sine',
          });
        });
      } else if (puddleType === 'giant') {
        this._playTone({
          time: t,
          freq: 196,
          endFreq: 98,
          dur: 0.34,
          vol: 0.26,
          type: 'sawtooth',
          filterFreq: 420,
          filterQ: 3,
        });
        this._playTone({
          time: t + 0.08,
          freq: 130.8,
          endFreq: 164.8,
          dur: 0.26,
          vol: 0.20,
          type: 'triangle',
        });
      } else if (puddleType === 'jelly') {
        this._playTone({
          time: t,
          freq: 340,
          endFreq: 540,
          dur: 0.32,
          vol: 0.19,
          type: 'sine',
          vibrato: true,
        });
        this._playTone({
          time: t + 0.1,
          freq: 520,
          endFreq: 420,
          dur: 0.28,
          vol: 0.14,
          type: 'triangle',
          vibrato: true,
        });
      }
    }

    playCreatureVoice(id, mods = {}) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;

      let baseId = id;
      let isTwin = false;
      if (id && id.startsWith('twin:')) {
        isTwin = true;
        baseId = id.slice(5);
      }

      const profile = VOICE_PROFILES[baseId] || VOICE_PROFILES.teapot;
      let pitch = mods.pitchScale ?? 1.0;
      if (mods.puddle === 'giant') pitch *= 0.62;
      if (mods.puddle === 'wings') pitch *= 1.18;

      const vibrato = mods.puddle === 'jelly';
      const notes = mods.short ? profile.notes.slice(0, 2) : profile.notes;
      const stepDur = profile.chord ? 0.04 : Math.max(0.08, profile.dur * 0.65);

      notes.forEach((idx, i) => {
        const noteTime = t + i * stepDur;
        const f = PENTA[Math.max(0, Math.min(PENTA.length - 1, idx))] * pitch;
        let endF = null;
        if (profile.boing) endF = f * (i % 2 === 0 ? 1.24 : 0.88);
        else if (profile.slide) endF = f * profile.slide;

        this._playTone({
          time: noteTime,
          freq: f,
          endFreq: endF,
          dur: profile.dur * (mods.puddle === 'giant' ? 1.3 : 1.0),
          vol: profile.brass ? 0.15 : 0.21,
          type: profile.type,
          filterFreq: profile.brass ? 1200 * pitch : undefined,
          filterQ: profile.brass ? 2.4 : undefined,
          vibrato,
        });

        // Bell or Night sparkle overtone
        if (profile.bell || mods.isNight || mods.puddle === 'wings') {
          this._playTone({
            time: noteTime + 0.015,
            freq: f * 2,
            dur: profile.dur * 1.15,
            vol: 0.09,
            type: 'sine',
            vibrato,
          });
        }

        // Twin harmony fifth
        if (isTwin) {
          this._playTone({
            time: noteTime + 0.02,
            freq: f * 1.5,
            dur: profile.dur * 1.1,
            vol: 0.13,
            type: 'triangle',
            vibrato,
          });
        }
      });

      if (profile.airy) {
        this._playPuff(t + 0.03, 0.075, 0.18, 2200 * pitch);
      }
    }

    playFusion(isNewDiscovery) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      // Rising magic sweep
      this._playTone({
        time: t,
        freq: 260,
        endFreq: 980,
        dur: 0.24,
        vol: 0.18,
        type: 'sine',
      });
      // Joyful Henshin chord burst
      const fanfare = isNewDiscovery ? [10, 12, 13, 15, 17] : [10, 12, 13, 15];
      fanfare.forEach((idx, i) => {
        this._playTone({
          time: t + 0.16 + i * 0.06,
          freq: PENTA[idx],
          dur: 0.52,
          vol: 0.19,
          type: 'triangle',
        });
        this._playTone({
          time: t + 0.17 + i * 0.06,
          freq: PENTA[idx] * 2,
          dur: 0.36,
          vol: 0.08,
          type: 'sine',
        });
      });
    }

    playSplit() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      this._playTone({ time: t,        freq: 520, endFreq: 840, dur: 0.10, vol: 0.20, type: 'sine' });
      this._playTone({ time: t + 0.09, freq: 620, endFreq: 980, dur: 0.12, vol: 0.20, type: 'sine' });
    }

    playHighFive() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      [12, 14, 15].forEach((idx, i) => {
        this._playTone({
          time: t + i * 0.04,
          freq: PENTA[idx],
          dur: 0.24,
          vol: 0.16,
          type: 'triangle',
        });
      });
    }

    playDismiss() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      this._playTone({
        time: t,
        freq: 580,
        endFreq: 260,
        dur: 0.18,
        vol: 0.15,
        type: 'sine',
      });
      this._playPuff(t + 0.02, 0.06, 0.14, 1600);
    }

    playParadeBeat(step) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      const bassPattern = [0, 3, 2, 4, 0, 3, 4, 2];
      const bassIdx = bassPattern[step % bassPattern.length];
      if (step % 2 === 0) {
        this._playTone({
          time: t,
          freq: PENTA[bassIdx],
          dur: 0.24,
          vol: 0.16,
          type: 'triangle',
        });
      } else {
        this._playPuff(t, 0.045, 0.06, 4200);
      }
      const marimbaPattern = [10, 12, 13, 12, 14, 13, 12, 10];
      this._playTone({
        time: t,
        freq: PENTA[marimbaPattern[step % marimbaPattern.length]],
        dur: 0.15,
        vol: 0.10,
        type: 'sine',
      });
    }

    playWorldCharge(level) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      const noteMap = [10, 11, 12, 13, 15];
      const idx = noteMap[Math.max(0, Math.min(4, level - 1))];
      this._playTone({
        time: t,
        freq: PENTA[idx],
        dur: 0.28,
        vol: 0.16,
        type: 'triangle',
      });
      this._playTone({
        time: t + 0.03,
        freq: PENTA[idx] * 2,
        dur: 0.24,
        vol: 0.08,
        type: 'sine',
      });
    }

    playWorldReady() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      [10, 12, 13, 15, 17, 15, 17].forEach((idx, i) => {
        this._playTone({
          time: t + i * 0.07,
          freq: PENTA[idx],
          dur: 0.22,
          vol: 0.15,
          type: 'sine',
        });
      });
    }

    playWorldAwaken(themeIdx) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      // Warm rising magic swell
      this._playTone({
        time: t,
        freq: 196,
        endFreq: 784,
        dur: 0.42,
        vol: 0.20,
        type: 'sine',
      });
      // Grand joyful storybook chord fanfare
      const chords = [
        [5, 7, 10, 12, 15, 17],
        [5, 8, 10, 13, 15, 18],
        [5, 7, 9, 12, 14, 17],
      ];
      const seq = chords[themeIdx % chords.length];
      seq.forEach((idx, i) => {
        this._playTone({
          time: t + 0.16 + i * 0.065,
          freq: PENTA[idx],
          dur: 0.85,
          vol: 0.18,
          type: i < 2 ? 'triangle' : 'sine',
        });
        this._playTone({
          time: t + 0.18 + i * 0.065,
          freq: PENTA[idx] * 2,
          dur: 0.55,
          vol: 0.07,
          type: 'sine',
        });
      });
      // Friendly giant bass thump
      this._playTone({
        time: t + 0.24,
        freq: 130.81,
        endFreq: 98,
        dur: 0.45,
        vol: 0.22,
        type: 'triangle',
      });
    }

    playGiantWorldGiggle(themeIdx) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      // Big friendly bouncy voice of the Giant Hill / Whale / Cake
      const base = themeIdx === 1 ? 146.83 : themeIdx === 2 ? 196.0 : 164.81;
      this._playTone({
        time: t,
        freq: base,
        endFreq: base * 1.45,
        dur: 0.24,
        vol: 0.24,
        type: 'triangle',
      });
      this._playTone({
        time: t + 0.11,
        freq: base * 1.5,
        endFreq: base * 1.25,
        dur: 0.26,
        vol: 0.20,
        type: 'triangle',
      });
      // Sparkling cascade on top
      [12, 14, 15, 17].forEach((idx, i) => {
        this._playTone({
          time: t + 0.04 + i * 0.045,
          freq: PENTA[idx],
          dur: 0.28,
          vol: 0.11,
          type: 'sine',
          vibrato: themeIdx === 1,
        });
      });
    }

    playWorldFinish() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const t = ctx.currentTime;
      [15, 13, 12, 10].forEach((idx, i) => {
        this._playTone({
          time: t + i * 0.08,
          freq: PENTA[idx],
          dur: 0.48,
          vol: 0.13,
          type: 'sine',
        });
      });
    }
  }

  global.SoundEngine = new SoundEngine();
})(window);

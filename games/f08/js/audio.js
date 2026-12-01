(function () {
  'use strict';

  window.TimeLens = window.TimeLens || {};

  // Warm C-major pentatonic frequencies across octaves
  const PENTA = [
    261.63, 293.66, 329.63, 392.00, 440.00,
    523.25, 587.33, 659.25, 783.99, 880.00,
    1046.50, 1174.66, 1318.51, 1567.98
  ];

  let ctx = null;
  let master = null;
  let muted = false;
  let lastCrossTime = 0;
  let lastDustTime = 0;
  let lastOverlapTime = 0;

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.005;
      comp.release.value = 0.15;

      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.72;
      master.connect(comp);
      comp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, opts) {
    const c = ensureCtx();
    if (!c || muted) return;
    const now = c.currentTime + (opts.delay || 0);
    const dur = opts.dur || 0.28;
    const vol = opts.vol || 0.16;
    const type = opts.type || 'sine';

    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (opts.freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, opts.freqEnd), now + dur);
    }

    const attack = opts.attack || 0.012;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    if (opts.filterFreq) {
      const flt = c.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(opts.filterFreq, now);
      osc.connect(flt);
      flt.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(master);

    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  const AudioEngine = {
    unlock() {
      ensureCtx();
    },

    setMuted(m) {
      muted = !!m;
      if (master && ctx) {
        master.gain.setTargetAtTime(muted ? 0 : 0.72, ctx.currentTime, 0.03);
      }
    },

    isMuted() {
      return muted;
    },

    playWelcome() {
      ensureCtx();
      const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
      notes.forEach((f, i) => {
        tone(f, { delay: i * 0.065, dur: 0.55, vol: 0.16, type: 'triangle', filterFreq: 3000 });
        tone(f * 2, { delay: i * 0.065, dur: 0.32, vol: 0.05, type: 'sine' });
      });
    },

    playPoke(timeState, entityIdx) {
      const idx = Math.abs(entityIdx || 0) % 6;
      if (timeState === 'past') {
        // Sweet high music-box / baby glockenspiel
        const base = PENTA[6 + idx];
        tone(base, { dur: 0.42, vol: 0.14, type: 'sine' });
        tone(base * 2, { dur: 0.22, vol: 0.06, type: 'sine', delay: 0.01 });
        tone(PENTA[8 + idx], { dur: 0.38, vol: 0.12, type: 'sine', delay: 0.09 });
      } else if (timeState === 'future') {
        // Dreamy celesta / starry bell
        const f1 = PENTA[4 + idx];
        const f2 = PENTA[7 + idx];
        tone(f1, { dur: 0.65, vol: 0.14, type: 'triangle', filterFreq: 2400 });
        tone(f2, { dur: 0.72, vol: 0.11, type: 'sine', delay: 0.06 });
        tone(f2 * 1.5, { dur: 0.5, vol: 0.05, type: 'sine', delay: 0.13 });
      } else if (timeState === 'silly') {
        // Playful rubbery boing / slide whistle
        const f1 = PENTA[2 + idx];
        tone(f1 * 0.85, { freqEnd: f1 * 1.9, dur: 0.18, vol: 0.15, type: 'triangle', filterFreq: 2600 });
        tone(f1 * 1.85, { freqEnd: f1 * 1.1, dur: 0.22, vol: 0.13, type: 'sine', delay: 0.13 });
      } else if (timeState === 'dream') {
        // Magical harp cascade
        for (let i = 0; i < 4; i++) {
          const f = PENTA[4 + ((idx + i) % 8)];
          tone(f, { delay: i * 0.055, dur: 0.55, vol: 0.12, type: 'sine' });
          tone(f * 2, { delay: i * 0.055, dur: 0.25, vol: 0.04, type: 'triangle' });
        }
      } else if (timeState === 'triple') {
        // Cosmic party glockenspiel sparkle!
        const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
        chord.forEach((f, i) => {
          tone(f, { delay: i * 0.04, dur: 0.5, vol: 0.13, type: 'triangle', filterFreq: 3500 });
        });
      } else {
        // Present: warm wooden marimba pluck
        const f1 = PENTA[2 + idx];
        const f2 = PENTA[4 + idx];
        tone(f1, { dur: 0.26, vol: 0.18, type: 'triangle', filterFreq: 1600 });
        tone(f2, { dur: 0.24, vol: 0.13, type: 'sine', delay: 0.075 });
      }
    },

    playLensCross(kind) {
      const now = performance.now();
      if (now - lastCrossTime < 140) return;
      lastCrossTime = now;
      if (kind === 'past') {
        tone(PENTA[8 + Math.floor(Math.random() * 4)], { dur: 0.24, vol: 0.07, type: 'sine' });
      } else if (kind === 'future') {
        tone(PENTA[5 + Math.floor(Math.random() * 5)], { dur: 0.36, vol: 0.07, type: 'triangle', filterFreq: 2200 });
      } else {
        const f = PENTA[4 + Math.floor(Math.random() * 4)];
        tone(f, { freqEnd: f * 1.35, dur: 0.14, vol: 0.07, type: 'sine' });
      }
    },

    playOverlap(isTriple) {
      const now = performance.now();
      if (now - lastOverlapTime < 420) return;
      lastOverlapTime = now;
      if (isTriple) {
        const notes = [523.25, 659.25, 783.99, 880, 1046.5, 1318.51];
        notes.forEach((f, i) => {
          tone(f, { delay: i * 0.045, dur: 0.65, vol: 0.12, type: 'triangle', filterFreq: 3600 });
        });
      } else {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, i) => {
          tone(f, { delay: i * 0.055, dur: 0.5, vol: 0.09, type: 'sine' });
        });
      }
    },

    playBubblePop(kind) {
      const base = kind === 'past' ? 660 : kind === 'future' ? 520 : 440;
      tone(base * 0.75, { freqEnd: base * 1.9, dur: 0.09, vol: 0.15, type: 'sine' });
      tone(base * 1.5, { delay: 0.04, dur: 0.22, vol: 0.08, type: 'triangle' });
    },

    playBubbleBlow() {
      for (let i = 0; i < 4; i++) {
        const f = 360 + i * 115 + Math.random() * 40;
        tone(f * 0.7, { freqEnd: f * 1.4, delay: i * 0.055, dur: 0.11, vol: 0.1, type: 'sine' });
      }
    },

    playSizeToggle(isBig) {
      if (isBig) {
        tone(320, { freqEnd: 640, dur: 0.22, vol: 0.14, type: 'triangle', filterFreq: 2000 });
      } else {
        tone(620, { freqEnd: 330, dur: 0.2, vol: 0.14, type: 'triangle', filterFreq: 2000 });
      }
    },

    playWorldSwitch() {
      const notes = [392.0, 523.25, 659.25, 783.99];
      notes.forEach((f, i) => {
        tone(f, { delay: i * 0.05, dur: 0.42, vol: 0.12, type: 'triangle', filterFreq: 2600 });
      });
    },

    playDustTinkle(xNorm) {
      const now = performance.now();
      if (now - lastDustTime < 110) return;
      lastDustTime = now;
      const idx = Math.max(0, Math.min(PENTA.length - 1, Math.floor(xNorm * PENTA.length)));
      tone(PENTA[idx], { dur: 0.26, vol: 0.055, type: 'sine' });
    },

    playSkyTap(timeState) {
      if (timeState === 'future' || timeState === 'dream' || timeState === 'triple') {
        // Shooting star bell
        tone(1318.51, { freqEnd: 783.99, dur: 0.35, vol: 0.11, type: 'sine' });
        tone(1567.98, { delay: 0.06, dur: 0.32, vol: 0.08, type: 'sine' });
      } else if (timeState === 'silly') {
        tone(440, { freqEnd: 880, dur: 0.16, vol: 0.11, type: 'triangle' });
      } else {
        const f = PENTA[5 + Math.floor(Math.random() * 5)];
        tone(f, { dur: 0.32, vol: 0.1, type: 'sine' });
      }
    },

    playOrbCharge(step) {
      // Rising pentatonic star chime as each of the 5 orb petals lights up
      const idx = Math.min(PENTA.length - 1, 5 + Math.max(0, (step || 1) - 1));
      const f = PENTA[idx];
      tone(f, { dur: 0.42, vol: 0.15, type: 'triangle', filterFreq: 3200 });
      tone(f * 2, { delay: 0.03, dur: 0.25, vol: 0.06, type: 'sine' });
    },

    playBigEventGather() {
      // Magical swirling ascent as the 3 lenses fly together
      const seq = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
      seq.forEach((f, i) => {
        tone(f, { delay: i * 0.095, dur: 0.38, vol: 0.12, type: 'triangle', filterFreq: 2800 });
      });
    },

    playBigEventBurst() {
      // Big joyful rainbow burst fanfare + cheerful 6-second toy-orchestra party melody!
      const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      chord.forEach((f, i) => {
        tone(f, { delay: i * 0.035, dur: 0.85, vol: 0.14, type: 'triangle', filterFreq: 4000 });
      });

      // Bubbly, gentle 5-year-old-friendly pentatonic parade tune (~5.6s)
      const melody = [
        [0.45, 523.25, 0.24], [0.70, 659.25, 0.24], [0.95, 783.99, 0.26], [1.22, 1046.5, 0.40],
        [1.65, 880.00, 0.24], [1.90, 783.99, 0.24], [2.15, 659.25, 0.36],
        [2.60, 587.33, 0.24], [2.85, 659.25, 0.24], [3.10, 783.99, 0.26], [3.38, 880.00, 0.38],
        [3.82, 1046.5, 0.24], [4.08, 1174.66, 0.24], [4.35, 1318.51, 0.50],
        [4.92, 1046.5, 0.26], [5.22, 783.99, 0.26], [5.52, 1046.5, 0.65]
      ];
      melody.forEach(([d, f, dur]) => {
        tone(f, { delay: d, dur: dur + 0.14, vol: 0.12, type: 'triangle', filterFreq: 2800 });
        tone(f * 0.5, { delay: d, dur: dur + 0.1, vol: 0.06, type: 'sine' });
      });
    },

    playWorldFlip() {
      // Shimmering transformation chord as the entire base world flips into a new time!
      const notes = [1046.5, 880.0, 783.99, 659.25, 523.25, 1046.5];
      notes.forEach((f, i) => {
        tone(f, { delay: i * 0.065, dur: 0.58, vol: 0.13, type: 'sine' });
      });
    }
  };

  window.TimeLens.Audio = AudioEngine;
})();

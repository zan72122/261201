(function () {
  'use strict';

  window.TimeLens = window.TimeLens || {};

  // Warm acoustic pentatonic notes
  const PENTA = [
    261.63, 293.66, 329.63, 392.00, 440.00,
    523.25, 587.33, 659.25, 783.99, 880.00,
    1046.50, 1174.66, 1318.51
  ];

  let ctx = null;
  let master = null;
  let noiseBuf = null;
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

      // Shared soft noise buffer for real wind, steam, and water splash foley
      const len = ctx.sampleRate * 2;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, opts) {
    const c = ensureCtx();
    if (!c || muted) return;
    const o = opts || {};
    const now = c.currentTime + (o.delay || 0);
    const dur = o.dur || 0.28;
    const vol = o.vol || 0.15;

    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (o.freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, o.freqEnd), now + dur);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + (o.attack || 0.012));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    if (o.filterFreq) {
      const flt = c.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(o.filterFreq, now);
      osc.connect(flt);
      flt.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(master);

    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  function playNoise(opts) {
    const c = ensureCtx();
    if (!c || !noiseBuf || muted) return;
    const o = opts || {};
    const now = c.currentTime + (o.delay || 0);
    const dur = o.dur || 0.6;
    const vol = o.vol || 0.08;

    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;

    const flt = c.createBiquadFilter();
    flt.type = o.filterType || 'bandpass';
    flt.frequency.setValueAtTime(o.freqStart || 800, now);
    if (o.freqEnd) {
      flt.frequency.exponentialRampToValueAtTime(Math.max(80, o.freqEnd), now + dur);
    }
    flt.Q.value = o.q || 1.2;

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + (o.attack || dur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(flt);
    flt.connect(gain);
    gain.connect(master);
    src.start(now);
    src.stop(now + dur + 0.05);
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
      const notes = [392.0, 523.25, 659.25, 783.99];
      notes.forEach((f, i) => {
        tone(f, { delay: i * 0.075, dur: 0.55, vol: 0.14, type: 'triangle', filterFreq: 2200 });
      });
    },

    playPoke(timeState, entityId, worldId) {
      // Grounded everyday foley + warm acoustic musical response!
      if (entityId === 'cat') {
        // Soft realistic cat meow/purr pitch contour
        tone(560, { freqEnd: 410, dur: 0.28, vol: 0.12, type: 'triangle', filterFreq: 1400 });
        tone(420, { delay: 0.12, freqEnd: 360, dur: 0.22, vol: 0.08, type: 'sine' });
      } else if (entityId === 'sparrow') {
        // Real crisp sparrow chirp-chirp!
        tone(1750, { freqEnd: 2400, dur: 0.08, vol: 0.1, type: 'sine' });
        tone(2200, { delay: 0.11, freqEnd: 1650, dur: 0.1, vol: 0.09, type: 'sine' });
      } else if (entityId === 'tree' || entityId === 'dandelion' || entityId === 'tulip') {
        // Soft rustling breeze + warm marimba note
        playNoise({ dur: 0.35, vol: 0.06, freqStart: 700, freqEnd: 1300, q: 1.5 });
        tone(PENTA[5 + (timeState === 'night' ? 2 : 0)], { dur: 0.34, vol: 0.12, type: 'triangle', filterFreq: 2000 });
      } else if (entityId === 'kettle') {
        // Gentle steam puff + warm kettle whistle!
        playNoise({ dur: 0.55, vol: 0.09, filterType: 'highpass', freqStart: 2200, freqEnd: 3200 });
        tone(1046.5, { dur: 0.42, vol: 0.07, type: 'sine', attack: 0.08 });
      } else if (entityId === 'toaster') {
        // Crisp springy toaster pop!
        tone(220, { freqEnd: 580, dur: 0.09, vol: 0.16, type: 'triangle', filterFreq: 1800 });
        tone(783.99, { delay: 0.07, dur: 0.24, vol: 0.1, type: 'sine' });
      } else if (entityId === 'glass' || entityId === 'icecream') {
        // Crisp glass clink / ice cube chime!
        tone(1318.5, { dur: 0.25, vol: 0.11, type: 'sine' });
        tone(1760, { delay: 0.04, dur: 0.22, vol: 0.06, type: 'sine' });
      } else if (entityId === 'tub' || entityId === 'shower' || entityId === 'duck' || entityId === 'soap' || entityId === 'mirror') {
        // Water splash / droplet plink / rubber duck soft squeak
        if (entityId === 'duck') {
          tone(740, { freqEnd: 920, dur: 0.11, vol: 0.12, type: 'triangle', filterFreq: 1800 });
        } else {
          playNoise({ dur: 0.32, vol: 0.08, freqStart: 900, freqEnd: 2000, q: 1.0 });
          tone(520, { freqEnd: 880, dur: 0.14, vol: 0.11, type: 'sine' });
        }
      } else {
        // Warm wooden marimba note tuned to time of day
        const idx = timeState === 'morning' ? 6 : timeState === 'evening' ? 4 : timeState === 'night' ? 7 : 5;
        tone(PENTA[idx], { dur: 0.3, vol: 0.14, type: 'triangle', filterFreq: 1900 });
        tone(PENTA[idx + 2], { delay: 0.08, dur: 0.26, vol: 0.1, type: 'sine' });
      }
    },

    playLensCross(kind) {
      const now = performance.now();
      if (now - lastCrossTime < 150) return;
      lastCrossTime = now;
      const base = kind === 'morning' ? 659.25 : kind === 'evening' ? 440 : kind === 'night' ? 523.25 : 587.33;
      tone(base, { dur: 0.22, vol: 0.06, type: 'sine' });
    },

    playOverlap() {
      const now = performance.now();
      if (now - lastOverlapTime < 450) return;
      lastOverlapTime = now;
      // Soft clockwork time-lapse double chime
      [523.25, 659.25, 783.99].forEach((f, i) => {
        tone(f, { delay: i * 0.055, dur: 0.36, vol: 0.08, type: 'sine' });
      });
    },

    playBubblePop() {
      tone(380, { freqEnd: 860, dur: 0.085, vol: 0.14, type: 'sine' });
      tone(980, { delay: 0.035, dur: 0.16, vol: 0.07, type: 'sine' });
    },

    playBubbleBlow() {
      playNoise({ dur: 0.25, vol: 0.05, freqStart: 1200, freqEnd: 2400 });
      for (let i = 0; i < 4; i++) {
        const f = 360 + i * 110;
        tone(f * 0.75, { freqEnd: f * 1.45, delay: i * 0.055, dur: 0.1, vol: 0.09, type: 'sine' });
      }
    },

    playSizeToggle(isBig) {
      tone(isBig ? 340 : 580, { freqEnd: isBig ? 580 : 340, dur: 0.18, vol: 0.12, type: 'triangle', filterFreq: 1800 });
    },

    playWorldSwitch() {
      [392.0, 523.25, 659.25].forEach((f, i) => {
        tone(f, { delay: i * 0.06, dur: 0.38, vol: 0.11, type: 'triangle', filterFreq: 2000 });
      });
    },

    playDustTinkle(xNorm) {
      const now = performance.now();
      if (now - lastDustTime < 120) return;
      lastDustTime = now;
      const idx = Math.max(0, Math.min(PENTA.length - 1, Math.floor(xNorm * PENTA.length)));
      tone(PENTA[idx], { dur: 0.22, vol: 0.045, type: 'sine' });
    },

    playSkyTap(timeState) {
      const f = timeState === 'night' ? 880 : timeState === 'evening' ? 587.33 : 659.25;
      tone(f, { dur: 0.28, vol: 0.09, type: 'sine' });
    },

    playDialStep(step) {
      // Crisp pocket-watch glass bead chime ascending 1..5
      const idx = Math.min(PENTA.length - 1, 4 + Math.max(0, (step || 1) - 1));
      tone(PENTA[idx], { dur: 0.38, vol: 0.14, type: 'triangle', filterFreq: 2600 });
      tone(PENTA[idx] * 2, { delay: 0.025, dur: 0.2, vol: 0.05, type: 'sine' });
    },

    playBigEventGather() {
      // Quiet, gentle 2-note anticipation chime ("look closely!")
      tone(523.25, { dur: 0.32, vol: 0.10, type: 'sine' });
      tone(659.25, { delay: 0.14, dur: 0.42, vol: 0.11, type: 'sine' });
    },

    playFocalEvent(eventId) {
      // ONE clean, unmistakable real-world sound per focal event (zero clutter!)
      if (eventId === 'petals' || eventId === 'dandelion') {
        // Single clear spring gust swelling and fading
        playNoise({ dur: 2.6, vol: 0.13, attack: 0.55, freqStart: 380, freqEnd: 1120, q: 1.5 });
        playNoise({ delay: 1.4, dur: 1.8, vol: 0.08, attack: 0.3, freqStart: 960, freqEnd: 420, q: 1.6 });
        tone(659.25, { delay: 2.3, dur: 0.55, vol: 0.10, type: 'triangle', filterFreq: 2000 });
        tone(783.99, { delay: 2.55, dur: 0.65, vol: 0.11, type: 'triangle', filterFreq: 2000 });
      } else if (eventId === 'toast') {
        // Quiet rhythmic toaster ticks -> crisp KA-CHUNK pop!
        tone(880, { delay: 0.15, dur: 0.04, vol: 0.07, type: 'sine' });
        tone(880, { delay: 0.65, dur: 0.04, vol: 0.07, type: 'sine' });
        tone(880, { delay: 1.15, dur: 0.04, vol: 0.08, type: 'sine' });
        // Crisp spring launch!
        tone(190, { delay: 1.55, freqEnd: 640, dur: 0.12, vol: 0.18, type: 'triangle', filterFreq: 2000 });
        tone(523.25, { delay: 1.65, dur: 0.45, vol: 0.12, type: 'sine' });
        tone(783.99, { delay: 1.80, dur: 0.55, vol: 0.12, type: 'sine' });
      } else if (eventId === 'kettle') {
        // Focused rising steam hiss & soft kettle whistle
        playNoise({ dur: 3.1, vol: 0.12, attack: 0.7, filterType: 'highpass', freqStart: 2000, freqEnd: 3200 });
        tone(987.77, { delay: 0.85, freqEnd: 1174.66, dur: 1.8, vol: 0.08, type: 'sine', attack: 0.35 });
      } else if (eventId === 'fill_tub') {
        // Running faucet water gently rising in pitch as the tub fills -> clean shutoff!
        playNoise({ dur: 2.9, vol: 0.12, attack: 0.25, filterType: 'bandpass', freqStart: 700, freqEnd: 1650, q: 1.1 });
        tone(340, { delay: 2.9, freqEnd: 240, dur: 0.08, vol: 0.10, type: 'triangle' });
        tone(659.25, { delay: 3.0, dur: 0.5, vol: 0.10, type: 'sine' });
      } else if (eventId === 'foam') {
        // Pump press + gentle rising bubbly pops as the white foam mountain swells
        tone(280, { freqEnd: 460, dur: 0.12, vol: 0.12, type: 'sine' });
        for (let i = 0; i < 6; i++) {
          const f = 360 + i * 75;
          tone(f, { delay: 0.35 + i * 0.36, freqEnd: f * 1.45, dur: 0.11, vol: 0.10, type: 'sine' });
        }
      } else if (eventId === 'fog_mirror') {
        // Soft warm steam sigh + 3 delicate water-drop plinks sliding down the glass
        playNoise({ dur: 2.0, vol: 0.08, attack: 0.5, filterType: 'bandpass', freqStart: 1400, freqEnd: 900, q: 1.2 });
        tone(1046.5, { delay: 1.85, freqEnd: 1318.5, dur: 0.12, vol: 0.09, type: 'sine' });
        tone(1174.6, { delay: 2.25, freqEnd: 1480.0, dur: 0.12, vol: 0.09, type: 'sine' });
        tone(987.77, { delay: 2.65, freqEnd: 1244.5, dur: 0.12, vol: 0.09, type: 'sine' });
      } else if (eventId === 'nightfall') {
        // Calm dusk transition -> crisp warm indoor light switch click!
        tone(587.33, { delay: 0.2, dur: 0.7, vol: 0.09, type: 'sine' });
        tone(440.00, { delay: 0.75, dur: 0.8, vol: 0.09, type: 'sine' });
        // Cozy lamp switch click
        tone(1400, { delay: 2.0, dur: 0.035, vol: 0.13, type: 'triangle' });
        tone(523.25, { delay: 2.1, dur: 0.8, vol: 0.11, type: 'sine' });
        tone(659.25, { delay: 2.25, dur: 0.8, vol: 0.09, type: 'sine' });
      } else {
        // Fresh morning sunrise chord
        [392.0, 523.25, 659.25].forEach((f, i) => {
          tone(f, { delay: 0.3 + i * 0.28, dur: 0.7, vol: 0.10, type: 'sine' });
        });
      }
    },

    playTimeShiftSettle() {
      tone(523.25, { dur: 0.45, vol: 0.08, type: 'sine' });
    }
  };

  window.TimeLens.Audio = AudioEngine;
})();

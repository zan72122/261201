// Expressive Web Audio Synthesizer for Sound-Swap Hill (おとかえっこ の おか)
// Zero external audio files — works offline and on GitHub Pages & iPad Safari.

(function () {
  const PENTATONIC = [
    261.63, // C4
    293.66, // D4
    329.63, // E4
    392.00, // G4
    440.00, // A4
    523.25, // C5
    587.33, // D5
    659.25, // E5
    783.99, // G5
  ];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.compressor = null;
      this.echoIn = null;
      this.noiseBuffer = null;
      this.unlocked = false;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();

        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -14;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 6;
        this.compressor.attack.value = 0.005;
        this.compressor.release.value = 0.12;

        this.master = this.ctx.createGain();
        this.master.gain.value = 0.82;

        this.master.connect(this.compressor);
        this.compressor.connect(this.ctx.destination);

        // Warm playful echo bus for wobble sounds & chimes
        this.echoIn = this.ctx.createGain();
        this.echoIn.gain.value = 0.45;
        const delay = this.ctx.createDelay(1.0);
        delay.delayTime.value = 0.23;
        const echoFilter = this.ctx.createBiquadFilter();
        echoFilter.type = 'lowpass';
        echoFilter.frequency.value = 1900;
        const feedback = this.ctx.createGain();
        feedback.gain.value = 0.36;

        this.echoIn.connect(delay);
        delay.connect(echoFilter);
        echoFilter.connect(feedback);
        feedback.connect(delay);
        echoFilter.connect(this.master);

        this.noiseBuffer = this._createNoiseBuffer();
      }

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }

      if (!this.unlocked && this.ctx) {
        // Silent 1-sample buffer unlock for iPad Safari
        try {
          const buf = this.ctx.createBuffer(1, 1, 22050);
          const src = this.ctx.createBufferSource();
          src.buffer = buf;
          src.connect(this.ctx.destination);
          src.start(0);
          this.unlocked = true;
        } catch (_) {}
      }
      return true;
    }

    _createNoiseBuffer() {
      const len = this.ctx.sampleRate * 1.2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buf;
    }

    _connectOut(node, sendEcho = 0) {
      node.connect(this.master);
      if (sendEcho > 0 && this.echoIn) {
        const g = this.ctx.createGain();
        g.gain.value = sendEcho;
        node.connect(g);
        g.connect(this.echoIn);
      }
    }

    _attachVibrato(osc, now, dur, rate, depth) {
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(rate, now);
      lfoGain.gain.setValueAtTime(depth, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start(now);
      lfo.stop(now + dur + 0.05);
    }

    // Play a complete sound recipe: { voices: ['meow', ...], size: 'normal'|'big'|'tiny', wobble: bool }
    playRecipe(recipe, baseNoteIndex = 2, volume = 1.0) {
      if (!this.init()) return;
      const voices = recipe.voices && recipe.voices.length ? recipe.voices : ['meow'];
      const size = recipe.size || 'normal';
      const wobble = !!recipe.wobble;

      const pitchMult = size === 'big' ? 0.56 : size === 'tiny' ? 1.62 : 1.0;
      const durMult = size === 'big' ? 1.38 : size === 'tiny' ? 0.72 : 1.0;
      const baseFreq = PENTATONIC[baseNoteIndex % PENTATONIC.length] * pitchMult;
      const gainScale = (voices.length > 1 ? 0.78 : 1.0) * volume;

      voices.forEach((voiceId, idx) => {
        const offset = idx * 0.045;
        const freq = idx === 1 ? baseFreq * 1.25 : baseFreq;
        this._playSingleVoice(voiceId, freq, durMult, wobble, gainScale, offset, size);
      });
    }

    _playSingleVoice(voiceId, baseFreq, durMult, wobble, gainScale, delayOffset, size) {
      const now = this.ctx.currentTime + delayOffset;
      const echoAmt = wobble ? 0.65 : 0.12;

      switch (voiceId) {
        case 'meow':
          this._synthMeow(now, baseFreq, durMult, wobble, gainScale, echoAmt);
          break;
        case 'whistle':
          this._synthWhistle(now, baseFreq, durMult, wobble, gainScale, echoAmt);
          break;
        case 'rain':
          this._synthRain(now, baseFreq, durMult, wobble, gainScale, echoAmt);
          break;
        case 'boing':
          this._synthBoing(now, baseFreq, durMult, wobble, gainScale, echoAmt);
          break;
        case 'harp':
          this._synthHarp(now, baseFreq, durMult, wobble, gainScale, echoAmt);
          break;
        case 'bloop':
          this._synthBloop(now, baseFreq, durMult, wobble, gainScale, echoAmt, size);
          break;
        default:
          this._synthHarp(now, baseFreq, durMult, wobble, gainScale, echoAmt);
      }
    }

    // 1. Musical Cat Meow (formant-filtered gliding voice!)
    _synthMeow(now, freq, durMult, wobble, vol, echoAmt) {
      const dur = 0.56 * durMult;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';

      const f0 = Math.max(95, freq * 0.96);
      const fPeak = Math.min(1800, freq * 1.46);
      const fEnd = Math.max(85, freq * 0.82);

      [osc1, osc2].forEach((osc, i) => {
        const mult = i === 1 ? 2.0 : 1.0;
        osc.frequency.setValueAtTime(f0 * mult, now);
        osc.frequency.exponentialRampToValueAtTime(fPeak * mult, now + dur * 0.36);
        osc.frequency.exponentialRampToValueAtTime(fEnd * mult, now + dur);
        if (wobble) {
          this._attachVibrato(osc, now, dur, 11.5, f0 * 0.14 * mult);
        } else {
          this._attachVibrato(osc, now, dur, 5.5, f0 * 0.025 * mult);
        }
      });

      const mix = this.ctx.createGain();
      const g2 = this.ctx.createGain();
      g2.gain.value = 0.35;
      osc1.connect(mix);
      osc2.connect(g2);
      g2.connect(mix);

      // Two vowel formants ("ee -> aa -> oo")
      const f1 = this.ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.Q.value = 3.2;
      f1.frequency.setValueAtTime(620, now);
      f1.frequency.exponentialRampToValueAtTime(1250, now + dur * 0.35);
      f1.frequency.exponentialRampToValueAtTime(480, now + dur);

      const f2 = this.ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.Q.value = 4.0;
      f2.frequency.setValueAtTime(1750, now);
      f2.frequency.exponentialRampToValueAtTime(2450, now + dur * 0.32);
      f2.frequency.exponentialRampToValueAtTime(1100, now + dur);

      const out = this.ctx.createGain();
      out.gain.setValueAtTime(0.0001, now);
      out.gain.linearRampToValueAtTime(0.55 * vol, now + 0.05);
      out.gain.setValueAtTime(0.52 * vol, now + dur * 0.62);
      out.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      mix.connect(f1);
      mix.connect(f2);
      f1.connect(out);
      f2.connect(out);
      this._connectOut(out, echoAmt);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + dur + 0.04);
      osc2.stop(now + dur + 0.04);
    }

    // 2. Teakettle Slide-Whistle + Steam Puff + Cork POP!
    _synthWhistle(now, freq, durMult, wobble, vol, echoAmt) {
      const dur = 0.52 * durMult;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      const fStart = Math.max(180, freq * 1.15);
      const fHigh = Math.min(2600, freq * 2.35);
      osc.frequency.setValueAtTime(fStart, now);
      osc.frequency.exponentialRampToValueAtTime(fHigh, now + dur * 0.68);
      osc.frequency.exponentialRampToValueAtTime(fHigh * 0.92, now + dur * 0.85);
      this._attachVibrato(osc, now, dur, wobble ? 14 : 7, fHigh * (wobble ? 0.11 : 0.025));

      const oscGain = this.ctx.createGain();
      oscGain.gain.setValueAtTime(0.0001, now);
      oscGain.gain.linearRampToValueAtTime(0.32 * vol, now + 0.04);
      oscGain.gain.setValueAtTime(0.28 * vol, now + dur * 0.72);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.9);
      osc.connect(oscGain);
      this._connectOut(oscGain, echoAmt);
      osc.start(now);
      osc.stop(now + dur);

      // Gentle steam puff noise
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2200, now);
      bp.frequency.exponentialRampToValueAtTime(3600, now + dur * 0.7);
      bp.Q.value = 2.5;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(0.11 * vol, now + 0.06);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.8);
      noise.connect(bp);
      bp.connect(nGain);
      this._connectOut(nGain, 0);
      noise.start(now);
      noise.stop(now + dur * 0.85);

      // Cheerful cork POP at the end!
      const popTime = now + dur * 0.76;
      const pop = this.ctx.createOscillator();
      pop.type = 'sine';
      pop.frequency.setValueAtTime(Math.max(140, freq * 0.7), popTime);
      pop.frequency.exponentialRampToValueAtTime(Math.min(2200, freq * 2.6), popTime + 0.055);
      const pGain = this.ctx.createGain();
      pGain.gain.setValueAtTime(0.0001, popTime);
      pGain.gain.linearRampToValueAtTime(0.42 * vol, popTime + 0.008);
      pGain.gain.exponentialRampToValueAtTime(0.0001, popTime + 0.075);
      pop.connect(pGain);
      this._connectOut(pGain, echoAmt * 0.6);
      pop.start(popTime);
      pop.stop(popTime + 0.09);
    }

    // 3. Raindrop Kalimba / Waterdrop Marimba Cascade
    _synthRain(now, freq, durMult, wobble, vol, echoAmt) {
      const ratios = [1, 1.25, 1.5, 2.0, 1.5];
      const step = 0.075 * durMult;

      ratios.forEach((r, i) => {
        const t = now + i * step;
        const noteFreq = Math.min(2400, Math.max(120, freq * r));
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        // Classic crisp cartoon waterdrop upward chirp!
        osc.frequency.setValueAtTime(noteFreq * 0.86, t);
        osc.frequency.exponentialRampToValueAtTime(noteFreq * 1.24, t + 0.065 * durMult);
        if (wobble) {
          this._attachVibrato(osc, t, 0.25 * durMult, 12, noteFreq * 0.12);
        }

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.32 * vol, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22 * durMult);

        osc.connect(g);
        this._connectOut(g, Math.max(echoAmt, 0.28));
        osc.start(t);
        osc.stop(t + 0.26 * durMult);
      });
    }

    // 4. Rubbery Boing-Bongo!
    _synthBoing(now, freq, durMult, wobble, vol, echoAmt) {
      const dur = 0.62 * durMult;

      // Warm wooden bongo knock
      const drum = this.ctx.createOscillator();
      drum.type = 'sine';
      drum.frequency.setValueAtTime(Math.max(85, freq * 0.72), now);
      drum.frequency.exponentialRampToValueAtTime(Math.max(55, freq * 0.42), now + 0.11);
      const dGain = this.ctx.createGain();
      dGain.gain.setValueAtTime(0.45 * vol, now);
      dGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
      drum.connect(dGain);
      this._connectOut(dGain, echoAmt * 0.3);
      drum.start(now);
      drum.stop(now + 0.15);

      // Elastic spring BOIOIOING!
      const spring = this.ctx.createOscillator();
      spring.type = 'triangle';
      const fBase = Math.max(90, freq * 0.62);
      const fTop = Math.min(1800, freq * 1.45);
      spring.frequency.setValueAtTime(fBase, now);
      spring.frequency.exponentialRampToValueAtTime(fTop, now + dur * 0.55);
      spring.frequency.exponentialRampToValueAtTime(fTop * 0.88, now + dur);

      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.setValueAtTime(wobble ? 19 : 13.5, now);
      lfoGain.gain.setValueAtTime(fTop * (wobble ? 0.32 : 0.22), now);
      lfoGain.gain.exponentialRampToValueAtTime(fTop * 0.03, now + dur);
      lfo.connect(lfoGain);
      lfoGain.connect(spring.frequency);

      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.Q.value = 2.0;
      filt.frequency.setValueAtTime(fBase * 1.6, now);
      filt.frequency.exponentialRampToValueAtTime(fTop * 2.2, now + dur * 0.5);

      const sGain = this.ctx.createGain();
      sGain.gain.setValueAtTime(0.0001, now);
      sGain.gain.linearRampToValueAtTime(0.5 * vol, now + 0.02);
      sGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      spring.connect(filt);
      filt.connect(sGain);
      this._connectOut(sGain, echoAmt);

      lfo.start(now);
      spring.start(now);
      lfo.stop(now + dur + 0.04);
      spring.stop(now + dur + 0.04);
    }

    // 5. Fairy Harp-Bloom & Warm Flute
    _synthHarp(now, freq, durMult, wobble, vol, echoAmt) {
      const chord = [1, 1.125, 1.25, 1.5, 2.0];
      const step = 0.055 * durMult;

      chord.forEach((r, i) => {
        const t = now + i * step;
        const f = Math.min(2600, Math.max(110, freq * r));
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        if (wobble) {
          this._attachVibrato(osc, t, 0.55 * durMult, 9.5, f * 0.09);
        }

        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(f * 5, t);
        lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.5 * durMult);

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.24 * vol, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.62 * durMult);

        osc.connect(lp);
        lp.connect(g);
        this._connectOut(g, Math.max(echoAmt, 0.35));
        osc.start(t);
        osc.stop(t + 0.66 * durMult);
      });
    }

    // 6. Bubble-Bloop Choir + Ducky Squeak
    _synthBloop(now, freq, durMult, wobble, vol, echoAmt) {
      const pops = [
        { dt: 0, mult: 0.85, end: 1.9 },
        { dt: 0.11 * durMult, mult: 1.05, end: 2.2 },
        { dt: 0.21 * durMult, mult: 1.3, end: 2.5 },
      ];

      pops.forEach((p) => {
        const t = now + p.dt;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        const f1 = Math.max(110, freq * p.mult);
        const f2 = Math.min(2600, freq * p.end);
        osc.frequency.setValueAtTime(f1, t);
        osc.frequency.exponentialRampToValueAtTime(f2, t + 0.095 * durMult);
        if (wobble) {
          this._attachVibrato(osc, t, 0.14 * durMult, 16, f1 * 0.16);
        }

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.36 * vol, t + 0.014);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12 * durMult);

        osc.connect(g);
        this._connectOut(g, echoAmt);
        osc.start(t);
        osc.stop(t + 0.14 * durMult);
      });

      // Tiny cheeky duck-bubble squeak overtone
      const tSq = now + 0.06 * durMult;
      const sq = this.ctx.createOscillator();
      sq.type = 'sawtooth';
      sq.frequency.setValueAtTime(Math.max(140, freq * 1.1), tSq);
      sq.frequency.exponentialRampToValueAtTime(Math.max(120, freq * 0.92), tSq + 0.16 * durMult);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = Math.min(2800, freq * 3.1);
      bp.Q.value = 5.5;
      const sGain = this.ctx.createGain();
      sGain.gain.setValueAtTime(0.0001, tSq);
      sGain.gain.linearRampToValueAtTime(0.2 * vol, tSq + 0.02);
      sGain.gain.exponentialRampToValueAtTime(0.0001, tSq + 0.18 * durMult);
      sq.connect(bp);
      bp.connect(sGain);
      this._connectOut(sGain, echoAmt * 0.5);
      sq.start(tSq);
      sq.stop(tSq + 0.2 * durMult);
    }

    // --- Interactive Micro-Sounds ---

    playGrab() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.07);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.24, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      osc.connect(g);
      this._connectOut(g, 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
    }

    playFeed() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      // Cute GULP + sparkle!
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(460, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.07);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.16);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.28, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
      osc.connect(g);
      this._connectOut(g, 0.2);
      osc.start(now);
      osc.stop(now + 0.21);
    }

    playFuse() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        const t = now + i * 0.045;
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.22, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
        osc.connect(g);
        this._connectOut(g, 0.4);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    }

    playModifier(type) {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      if (type === 'big') {
        // Deep funny tuba BWOOOMP!
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(92, now + 0.28);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 440;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.36, now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
        osc.connect(lp);
        lp.connect(g);
        this._connectOut(g, 0.2);
        osc.start(now);
        osc.stop(now + 0.36);
      } else if (type === 'tiny') {
        // Fairy chime DING-ALING!
        [1046.5, 1318.5, 1568.0].forEach((f, i) => {
          const t = now + i * 0.045;
          const osc = this.ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, t);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.22, t + 0.008);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
          osc.connect(g);
          this._connectOut(g, 0.35);
          osc.start(t);
          osc.stop(t + 0.3);
        });
      } else if (type === 'wobble') {
        // Jelly trampoline BOIOIOING!
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.28);
        this._attachVibrato(osc, now, 0.32, 18, 75);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.32, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
        osc.connect(g);
        this._connectOut(g, 0.55);
        osc.start(now);
        osc.stop(now + 0.36);
      }
    }

    playBubblePop(index = 0) {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      const f = PENTATONIC[index % PENTATONIC.length] * 1.5;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * 0.72, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.85, now + 0.06);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.28, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      osc.connect(g);
      this._connectOut(g, 0.25);
      osc.start(now);
      osc.stop(now + 0.09);
    }

    playPluck(xRatio = 0.5, high = false) {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      const idx = Math.floor(Math.max(0, Math.min(0.99, xRatio)) * PENTATONIC.length);
      const f = PENTATONIC[idx] * (high ? 2.0 : 1.0);
      const osc = this.ctx.createOscillator();
      osc.type = high ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(high ? 0.14 : 0.18, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + (high ? 0.35 : 0.24));
      osc.connect(g);
      this._connectOut(g, 0.3);
      osc.start(now);
      osc.stop(now + 0.38);
    }

    playWakeChime() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      const notes = [392.0, 440.0, 523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        const t = now + i * 0.075;
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.22, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
        osc.connect(g);
        this._connectOut(g, 0.45);
        osc.start(t);
        osc.stop(t + 0.74);
      });
    }

    playParadeFanfare() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      const melody = [523.25, 587.33, 659.25, 783.99, 659.25, 783.99, 1046.5];
      melody.forEach((f, i) => {
        const t = now + i * 0.09;
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.24, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (i === melody.length - 1 ? 0.85 : 0.25));
        osc.connect(g);
        this._connectOut(g, 0.45);
        osc.start(t);
        osc.stop(t + 0.9);
      });
    }

    playShufflePoof() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      [392, 523.25, 440, 659.25, 783.99].forEach((f, i) => {
        const t = now + i * 0.04;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 1.15, t + 0.08);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.2, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        osc.connect(g);
        this._connectOut(g, 0.3);
        osc.start(t);
        osc.stop(t + 0.18);
      });
    }

    playResetChime() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      [783.99, 659.25, 523.25, 392.0].forEach((f, i) => {
        const t = now + i * 0.06;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.18, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
        osc.connect(g);
        this._connectOut(g, 0.35);
        osc.start(t);
        osc.stop(t + 0.4);
      });
    }

    // Gentle cozy heartbeat pulse during Pinwheel-Sun Parade Jam
    playBeatPulse(step) {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      const isDownbeat = step % 2 === 0;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isDownbeat ? 150 : 280, now);
      osc.frequency.exponentialRampToValueAtTime(isDownbeat ? 68 : 190, now + 0.07);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(isDownbeat ? 0.18 : 0.09, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      osc.connect(g);
      this._connectOut(g, 0);
      osc.start(now);
      osc.stop(now + 0.11);
    }

    // Warm playful giant-hill giggle / rumble when Awakening Buds 1 & 2 bloom!
    playHillGiggle(stage = 1) {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      const notes = stage === 1
        ? [196.0, 261.63, 329.63, 392.0]
        : [261.63, 329.63, 392.0, 523.25, 659.25];
      notes.forEach((f, i) => {
        const t = now + i * 0.075;
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f * 0.92, t);
        osc.frequency.exponentialRampToValueAtTime(f * 1.06, t + 0.08);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.28, t + 0.018);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
        osc.connect(g);
        this._connectOut(g, 0.35);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    }

    // Grand storybook liftoff fanfare when the entire Hill spreads its rainbow wings & flies into the Sound Cosmos!
    playHillLiftoff() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;

      // Lush rising sub-warmth + rainbow harp sweep
      const sweep = [196.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 1046.5];
      sweep.forEach((f, i) => {
        const t = now + i * 0.072;
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.26, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (i >= sweep.length - 2 ? 1.3 : 0.48));
        osc.connect(g);
        this._connectOut(g, 0.55);
        osc.start(t);
        osc.stop(t + 1.35);
      });

      // Warm radiant cosmic chord pad underneath
      [130.81, 196.0, 261.63, 329.63].forEach((f) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + 0.18);
        osc.frequency.exponentialRampToValueAtTime(f * 1.006, now + 1.7);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now + 0.18);
        g.gain.linearRampToValueAtTime(0.16, now + 0.55);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);
        osc.connect(g);
        this._connectOut(g, 0.45);
        osc.start(now + 0.18);
        osc.stop(now + 1.95);
      });
    }

    // Colossal multi-octave choral voice when the Giant Cosmic Hill-Titan sings!
    playTitanVoice(recipe) {
      if (!this.init()) return;
      const voices = recipe.voices && recipe.voices.length ? recipe.voices : ['harp'];
      const wobble = !!recipe.wobble;
      const baseSize = recipe.size || 'normal';
      const pitchMult = baseSize === 'big' ? 0.52 : baseSize === 'tiny' ? 1.35 : 0.72;
      const durMult = baseSize === 'tiny' ? 0.95 : 1.32;

      // Play rich harmonized giant chord (root + warm fifth + sparkling octave)
      voices.forEach((vid, idx) => {
        const offset = idx * 0.06;
        this._playSingleVoice(vid, 261.63 * pitchMult, durMult, wobble, 0.75, offset, baseSize);
        this._playSingleVoice(vid, 392.00 * pitchMult, durMult * 0.95, wobble, 0.55, offset + 0.07, baseSize);
      });

      // Cosmic shimmer halo chord
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99].forEach((f, i) => {
        const t = now + 0.05 + i * 0.05;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.11, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
        osc.connect(g);
        this._connectOut(g, 0.55);
        osc.start(t);
        osc.stop(t + 0.9);
      });
    }
  }

  window.SoundEngine = SoundEngine;
})();

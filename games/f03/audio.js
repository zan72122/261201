// Realistic Acoustic Kitchen Web Audio Synthesizer (あさ の だいどころ・おとかえっこ)
// Pure Web Audio API — zero external assets, works offline and on iPad Safari & GitHub Pages.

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
      this.roomEcho = null;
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
        this.compressor.attack.value = 0.004;
        this.compressor.release.value = 0.12;

        this.master = this.ctx.createGain();
        this.master.gain.value = 0.84;

        this.master.connect(this.compressor);
        this.compressor.connect(this.ctx.destination);

        // Natural tiled-kitchen room reflection & water-bowl echo bus
        this.roomEcho = this.ctx.createGain();
        this.roomEcho.gain.value = 0.42;
        const delay = this.ctx.createDelay(1.0);
        delay.delayTime.value = 0.21;
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 2200;
        const fb = this.ctx.createGain();
        fb.gain.value = 0.34;

        this.roomEcho.connect(delay);
        delay.connect(lp);
        lp.connect(fb);
        fb.connect(delay);
        lp.connect(this.master);

        this.noiseBuffer = this._createNoiseBuffer();
      }

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }

      if (!this.unlocked && this.ctx) {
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
      const len = this.ctx.sampleRate * 1.5;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = Math.random() * 2 - 1;
      }
      return buf;
    }

    _out(node, echoAmt = 0.1) {
      node.connect(this.master);
      if (echoAmt > 0 && this.roomEcho) {
        const g = this.ctx.createGain();
        g.gain.value = echoAmt;
        node.connect(g);
        g.connect(this.roomEcho);
      }
    }

    _vibrato(osc, now, dur, rate, depth) {
      const lfo = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(rate, now);
      g.gain.setValueAtTime(depth, now);
      lfo.connect(g);
      g.connect(osc.frequency);
      lfo.start(now);
      lfo.stop(now + dur + 0.05);
    }

    // Play a real kitchen sound recipe: { voices: ['kettle', ...], size: 'normal'|'big'|'tiny', wobble: bool }
    playRecipe(recipe, noteIndex = 2, volume = 1.0) {
      if (!this.init()) return;
      const voices = recipe.voices && recipe.voices.length ? recipe.voices : ['chime'];
      const size = recipe.size || 'normal';
      const wobble = !!recipe.wobble;

      const pitchMult = size === 'big' ? 0.58 : size === 'tiny' ? 1.58 : 1.0;
      const durMult = size === 'big' ? 1.35 : size === 'tiny' ? 0.74 : 1.0;
      const baseFreq = PENTATONIC[noteIndex % PENTATONIC.length] * pitchMult;
      const vol = (voices.length > 1 ? 0.78 : 1.0) * volume;

      voices.forEach((vid, idx) => {
        const offset = idx * 0.04;
        const freq = idx === 1 ? baseFreq * 1.25 : baseFreq;
        this._playSingle(vid, freq, durMult, wobble, vol, offset);
      });
    }

    _playSingle(vid, freq, durMult, wobble, vol, offset) {
      const now = this.ctx.currentTime + offset;
      const echo = wobble ? 0.65 : 0.14;

      switch (vid) {
        case 'chime':
          this._synthWindChime(now, freq, durMult, wobble, vol, echo);
          break;
        case 'kettle':
          this._synthKettle(now, freq, durMult, wobble, vol, echo);
          break;
        case 'pot':
          this._synthPot(now, freq, durMult, wobble, vol, echo);
          break;
        case 'glass':
          this._synthWaterGlasses(now, freq, durMult, wobble, vol, echo);
          break;
        case 'faucet':
          this._synthFaucet(now, freq, durMult, wobble, vol, echo);
          break;
        case 'meow':
          this._synthCatMeow(now, freq, durMult, wobble, vol, echo);
          break;
        default:
          this._synthWindChime(now, freq, durMult, wobble, vol, echo);
      }
    }

    // 1. Glass Wind Chime (ガラスの風鈴 — authentic crystalline glass bell partials!)
    _synthWindChime(now, freq, durMult, wobble, vol, echo) {
      const fBase = Math.min(2600, Math.max(320, freq * 1.85));
      const partials = [
        { mult: 1.0, amp: 0.28, decay: 0.95 },
        { mult: 2.74, amp: 0.12, decay: 0.45 },
        { mult: 5.15, amp: 0.05, decay: 0.22 },
      ];

      // Subtle double-tinkle like a real glass clapper swinging
      [0, 0.11 * durMult].forEach((hitDt, hitIdx) => {
        const t = now + hitDt;
        const hitScale = hitIdx === 0 ? 1.0 : 0.62;
        const hitFreq = hitIdx === 0 ? fBase : fBase * 1.125;
        partials.forEach((p) => {
          const osc = this.ctx.createOscillator();
          osc.type = 'sine';
          const pf = Math.min(5800, hitFreq * p.mult);
          osc.frequency.setValueAtTime(pf, t);
          if (wobble) {
            this._vibrato(osc, t, p.decay * durMult, 11, pf * 0.06);
          }
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(p.amp * vol * hitScale, t + 0.006);
          g.gain.exponentialRampToValueAtTime(0.0001, t + p.decay * durMult);
          osc.connect(g);
          this._out(g, Math.max(echo, 0.25));
          osc.start(t);
          osc.stop(t + p.decay * durMult + 0.04);
        });
      });
    }

    // 2. Enamel Kettle Whistle + Real Boiling Steam Hiss (ホーローヤカン)
    _synthKettle(now, freq, durMult, wobble, vol, echo) {
      const dur = 0.56 * durMult;
      const fStart = Math.max(240, freq * 1.45);
      const fTop = Math.min(2400, freq * 2.15);

      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(fStart, now);
      osc.frequency.exponentialRampToValueAtTime(fTop, now + dur * 0.45);
      osc.frequency.setValueAtTime(fTop, now + dur * 0.8);
      osc.frequency.exponentialRampToValueAtTime(fTop * 0.94, now + dur);
      this._vibrato(osc, now, dur, wobble ? 13 : 6.5, fTop * (wobble ? 0.09 : 0.015));

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.28 * vol, now + 0.06);
      g.gain.setValueAtTime(0.26 * vol, now + dur * 0.72);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      this._out(g, echo);
      osc.start(now);
      osc.stop(now + dur + 0.04);

      // Realistic airy steam hiss
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400, now);
      bp.frequency.exponentialRampToValueAtTime(3900, now + dur * 0.6);
      bp.Q.value = 3.0;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(0.13 * vol, now + 0.05);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.95);
      noise.connect(bp);
      bp.connect(ng);
      this._out(ng, 0.05);
      noise.start(now);
      noise.stop(now + dur);
    }

    // 3. Stainless Stockpot & Wooden Ladle (おなべとおたま — hollow metallic boom + wooden knock!)
    _synthPot(now, freq, durMult, wobble, vol, echo) {
      const dur = 0.58 * durMult;
      const fFund = Math.max(95, freq * 0.62);

      // Hollow metallic resonant shell
      [
        { m: 1.0, a: 0.42, d: dur },
        { m: 1.58, a: 0.22, d: dur * 0.65 },
        { m: 2.32, a: 0.12, d: dur * 0.35 },
      ].forEach((p) => {
        const osc = this.ctx.createOscillator();
        osc.type = p.m === 1.0 ? 'triangle' : 'sine';
        const f = fFund * p.m;
        osc.frequency.setValueAtTime(f * 1.06, now);
        osc.frequency.exponentialRampToValueAtTime(f, now + 0.055);
        if (wobble) {
          this._vibrato(osc, now, p.d, 14, f * 0.14);
        }
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(p.a * vol, now + 0.007);
        g.gain.exponentialRampToValueAtTime(0.0001, now + p.d);
        osc.connect(g);
        this._out(g, echo);
        osc.start(now);
        osc.stop(now + p.d + 0.04);
      });

      // Crisp wooden ladle strike transient
      const knock = this.ctx.createBufferSource();
      knock.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1150;
      bp.Q.value = 4.0;
      const kg = this.ctx.createGain();
      kg.gain.setValueAtTime(0.32 * vol, now);
      kg.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
      knock.connect(bp);
      bp.connect(kg);
      this._out(kg, 0.05);
      knock.start(now);
      knock.stop(now + 0.04);
    }

    // 4. 3 Water-Filled Glass Tumblers (水の入ったグラス — crystal glass arpeggio!)
    _synthWaterGlasses(now, freq, durMult, wobble, vol, echo) {
      const ratios = [1.0, 1.25, 1.5];
      const step = 0.085 * durMult;
      ratios.forEach((r, i) => {
        const t = now + i * step;
        const f = Math.min(2800, Math.max(220, freq * 1.45 * r));
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        if (wobble) {
          this._vibrato(osc, t, 0.55 * durMult, 10.5, f * 0.075);
        }
        // Subtle 2nd glass harmonic
        const osc2 = this.ctx.createOscillator();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(Math.min(5400, f * 2.58), t);

        const g1 = this.ctx.createGain();
        g1.gain.setValueAtTime(0.0001, t);
        g1.gain.linearRampToValueAtTime(0.24 * vol, t + 0.006);
        g1.gain.exponentialRampToValueAtTime(0.0001, t + 0.62 * durMult);

        const g2 = this.ctx.createGain();
        g2.gain.setValueAtTime(0.0001, t);
        g2.gain.linearRampToValueAtTime(0.07 * vol, t + 0.004);
        g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.22 * durMult);

        osc.connect(g1);
        osc2.connect(g2);
        this._out(g1, Math.max(echo, 0.25));
        this._out(g2, 0.1);
        osc.start(t);
        osc2.start(t);
        osc.stop(t + 0.66 * durMult);
        osc2.stop(t + 0.25 * durMult);
      });
    }

    // 5. Kitchen Faucet & Soapy Sink (蛇口とシンク — real plip-plop water drops + splash!)
    _synthFaucet(now, freq, durMult, wobble, vol, echo) {
      const drops = [
        { dt: 0, m1: 0.9, m2: 1.75 },
        { dt: 0.095 * durMult, m1: 1.12, m2: 2.05 },
        { dt: 0.19 * durMult, m1: 1.35, m2: 2.35 },
      ];
      drops.forEach((d) => {
        const t = now + d.dt;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        const f1 = Math.max(140, freq * d.m1);
        const f2 = Math.min(2700, freq * d.m2);
        osc.frequency.setValueAtTime(f1, t);
        osc.frequency.exponentialRampToValueAtTime(f2, t + 0.075 * durMult);
        if (wobble) {
          this._vibrato(osc, t, 0.14 * durMult, 15, f1 * 0.14);
        }
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.32 * vol, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11 * durMult);
        osc.connect(g);
        this._out(g, Math.max(echo, 0.22));
        osc.start(t);
        osc.stop(t + 0.13 * durMult);
      });

      // Soft splashing water sheen
      const splash = this.ctx.createBufferSource();
      splash.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1600, now);
      bp.frequency.exponentialRampToValueAtTime(900, now + 0.26 * durMult);
      bp.Q.value = 1.6;
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(0.0001, now);
      sg.gain.linearRampToValueAtTime(0.12 * vol, now + 0.04);
      sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.28 * durMult);
      splash.connect(bp);
      bp.connect(sg);
      this._out(sg, 0.1);
      splash.start(now);
      splash.stop(now + 0.3 * durMult);
    }

    // 6. Real Cozy Housecat Meow (日向ぼっこ猫 — gentle natural formant meow!)
    _synthCatMeow(now, freq, durMult, wobble, vol, echo) {
      const dur = 0.54 * durMult;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';

      const f0 = Math.max(120, freq * 1.12);
      const fPeak = Math.min(1800, freq * 1.56);
      const fEnd = Math.max(105, freq * 0.94);

      [osc1, osc2].forEach((osc, idx) => {
        const mult = idx === 1 ? 2.0 : 1.0;
        osc.frequency.setValueAtTime(f0 * mult, now);
        osc.frequency.exponentialRampToValueAtTime(fPeak * mult, now + dur * 0.38);
        osc.frequency.exponentialRampToValueAtTime(fEnd * mult, now + dur);
        this._vibrato(osc, now, dur, wobble ? 12.5 : 5.2, f0 * (wobble ? 0.13 : 0.022) * mult);
      });

      const mix = this.ctx.createGain();
      const g2 = this.ctx.createGain();
      g2.gain.value = 0.3;
      osc1.connect(mix);
      osc2.connect(g2);
      g2.connect(mix);

      const f1 = this.ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.Q.value = 3.6;
      f1.frequency.setValueAtTime(640, now);
      f1.frequency.exponentialRampToValueAtTime(1280, now + dur * 0.36);
      f1.frequency.exponentialRampToValueAtTime(500, now + dur);

      const f2 = this.ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.Q.value = 4.2;
      f2.frequency.setValueAtTime(1800, now);
      f2.frequency.exponentialRampToValueAtTime(2400, now + dur * 0.34);
      f2.frequency.exponentialRampToValueAtTime(1150, now + dur);

      const out = this.ctx.createGain();
      out.gain.setValueAtTime(0.0001, now);
      out.gain.linearRampToValueAtTime(0.48 * vol, now + 0.055);
      out.gain.setValueAtTime(0.44 * vol, now + dur * 0.62);
      out.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      mix.connect(f1);
      mix.connect(f2);
      f1.connect(out);
      f2.connect(out);
      this._out(out, echo);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + dur + 0.04);
      osc2.stop(now + dur + 0.04);
    }

    // --- Real Kitchen Physical Micro-Sounds ---

    playGrab() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(720, now + 0.065);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      osc.connect(g);
      this._out(g, 0.12);
      osc.start(now);
      osc.stop(now + 0.09);
    }

    playTransfer() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      [523.25, 659.25].forEach((f, i) => {
        const t = now + i * 0.045;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.2, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        osc.connect(g);
        this._out(g, 0.22);
        osc.start(t);
        osc.stop(t + 0.2);
      });
    }

    playMerge() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        const t = now + i * 0.04;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.19, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
        osc.connect(g);
        this._out(g, 0.35);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    }

    // 3 Real Kitchen Resonators: Big Metal Pot (deep), Water Bowl (splash wobble), Tiny Cup (high porcelain ting)
    playResonator(id) {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      if (id === 'big') {
        // Deep hollow big-pot resonance BOOONG!
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(145, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.34);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.42, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
        osc.connect(g);
        this._out(g, 0.25);
        osc.start(now);
        osc.stop(now + 0.45);
      } else if (id === 'wobble') {
        // Real water bowl plosh + rippling underwater bloop!
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(540, now + 0.24);
        this._vibrato(osc, now, 0.28, 17, 65);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.28, now + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
        osc.connect(g);
        this._out(g, 0.5);
        osc.start(now);
        osc.stop(now + 0.32);
      } else if (id === 'tiny') {
        // Delicate porcelain espresso cup ting-ting!
        [1174.66, 1567.98].forEach((f, i) => {
          const t = now + i * 0.048;
          const osc = this.ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, t);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.2, t + 0.006);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
          osc.connect(g);
          this._out(g, 0.25);
          osc.start(t);
          osc.stop(t + 0.28);
        });
      }
    }

    playBubblePop(index = 0) {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      const f = PENTATONIC[index % PENTATONIC.length] * 1.65;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * 0.72, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.9, now + 0.05);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.22, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      osc.connect(g);
      this._out(g, 0.18);
      osc.start(now);
      osc.stop(now + 0.075);
    }

    playSurfaceTap(xRatio = 0.5, isTile = false) {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      const idx = Math.floor(Math.max(0, Math.min(0.99, xRatio)) * PENTATONIC.length);
      const f = PENTATONIC[idx] * (isTile ? 1.5 : 0.75);
      const osc = this.ctx.createOscillator();
      osc.type = isTile ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.85, now + 0.06);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.15, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      osc.connect(g);
      this._out(g, 0.14);
      osc.start(now);
      osc.stop(now + 0.14);
    }

    playMorningWake() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      // Crisp bright morning wind-chime welcome!
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        const t = now + i * 0.07;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.2, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
        osc.connect(g);
        this._out(g, 0.35);
        osc.start(t);
        osc.stop(t + 0.75);
      });
    }

    // Subtle clear single-note chime when the quiet halfway demo bubble drifts
    playGentleHintChime() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(783.99, now);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      osc.connect(g);
      this._out(g, 0.25);
      osc.start(now);
      osc.stop(now + 0.48);
    }

    // THE ONE CRISP BIG CHANGE SOUND:
    // Crisp wooden window latch clack -> smooth wooden sash sliding wide open -> ONE clean rushing morning breeze!
    playWindowOpenBreeze() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;

      // 1. Crisp wooden latch click ("kacha!")
      const click = this.ctx.createOscillator();
      click.type = 'triangle';
      click.frequency.setValueAtTime(420, now);
      click.frequency.exponentialRampToValueAtTime(160, now + 0.04);
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.28, now);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      click.connect(cg);
      this._out(cg, 0.06);
      click.start(now);
      click.stop(now + 0.06);

      // 2. Wooden window frame sliding open ("gara-gara-tok!")
      const slide = this.ctx.createBufferSource();
      slide.buffer = this.noiseBuffer;
      const sbp = this.ctx.createBiquadFilter();
      sbp.type = 'bandpass';
      sbp.frequency.setValueAtTime(420, now + 0.06);
      sbp.frequency.linearRampToValueAtTime(560, now + 0.42);
      sbp.Q.value = 3.2;
      const sg = this.ctx.createGain();
      sg.gain.setValueAtTime(0.0001, now + 0.06);
      sg.gain.linearRampToValueAtTime(0.22, now + 0.14);
      sg.gain.setValueAtTime(0.18, now + 0.36);
      sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
      slide.connect(sbp);
      sbp.connect(sg);
      this._out(sg, 0.08);
      slide.start(now + 0.06);
      slide.stop(now + 0.5);

      // Soft wooden stop thud when sash hits fully open
      const stop = this.ctx.createOscillator();
      stop.type = 'sine';
      stop.frequency.setValueAtTime(150, now + 0.44);
      stop.frequency.exponentialRampToValueAtTime(75, now + 0.52);
      const stg = this.ctx.createGain();
      stg.gain.setValueAtTime(0.24, now + 0.44);
      stg.gain.exponentialRampToValueAtTime(0.0001, now + 0.54);
      stop.connect(stg);
      this._out(stg, 0.05);
      stop.start(now + 0.44);
      stop.stop(now + 0.56);

      // 3. ONE clean, airy morning breeze sweeping into the sunlit kitchen
      const wind = this.ctx.createBufferSource();
      wind.buffer = this.noiseBuffer;
      const wbp = this.ctx.createBiquadFilter();
      wbp.type = 'bandpass';
      wbp.frequency.setValueAtTime(480, now + 0.38);
      wbp.frequency.exponentialRampToValueAtTime(1250, now + 0.95);
      wbp.frequency.exponentialRampToValueAtTime(580, now + 1.85);
      wbp.Q.value = 1.8;
      const wg = this.ctx.createGain();
      wg.gain.setValueAtTime(0.0001, now + 0.38);
      wg.gain.linearRampToValueAtTime(0.18, now + 0.78);
      wg.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);
      wind.connect(wbp);
      wbp.connect(wg);
      this._out(wg, 0.16);
      wind.start(now + 0.38);
      wind.stop(now + 1.95);
    }

    // Fresh single breeze when tapping the open sunlit window
    playWindGust() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      const wind = this.ctx.createBufferSource();
      wind.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(460, now);
      bp.frequency.exponentialRampToValueAtTime(1180, now + 0.38);
      bp.frequency.exponentialRampToValueAtTime(560, now + 1.05);
      bp.Q.value = 1.9;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.22);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
      wind.connect(bp);
      bp.connect(g);
      this._out(g, 0.15);
      wind.start(now);
      wind.stop(now + 1.15);
    }

    // Cozy wall clock tick-tock & soft pot bass pulse during Kitchen Ensemble
    playClockPulse(step) {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      const isDown = step % 2 === 0;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isDown ? 640 : 510, now);
      osc.frequency.exponentialRampToValueAtTime(isDown ? 280 : 220, now + 0.032);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(isDown ? 0.16 : 0.10, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      osc.connect(g);
      this._out(g, 0.06);
      osc.start(now);
      osc.stop(now + 0.055);
    }

    playShuffle() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      [392, 440, 523.25, 659.25].forEach((f, i) => {
        this._synthWaterGlasses(now + i * 0.055, f * 0.85, 0.6, false, 0.45, 0.2);
      });
    }

    playCalmReset() {
      if (!this.init()) return;
      const now = this.ctx.currentTime;
      [783.99, 659.25, 523.25, 392.0].forEach((f, i) => {
        const t = now + i * 0.065;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.16, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
        osc.connect(g);
        this._out(g, 0.25);
        osc.start(t);
        osc.stop(t + 0.4);
      });
    }
  }

  window.SoundEngine = SoundEngine;
})();

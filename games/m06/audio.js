(function () {
  'use strict';
  const M06 = (window.M06 = window.M06 || {});

  // Gentle, warm, child-friendly procedural WebAudio synthesizer.
  // Soft low-passed timbres, gentle limiter, rate limiting so nothing is ever harsh or noisy.
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.noiseBuf = null;
      this.unlocked = false;
      this.lastPlay = Object.create(null);
      this.pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
    }

    unlock() {
      if (this.unlocked && this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 18;
        comp.ratio.value = 4;
        comp.attack.value = 0.008;
        comp.release.value = 0.18;

        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 4800;
        lp.Q.value = 0.5;

        this.master = this.ctx.createGain();
        this.master.gain.value = 0.36;

        this.master.connect(lp);
        lp.connect(comp);
        comp.connect(this.ctx.destination);

        // Pre-build 1.5s soft pink-ish noise buffer
        const len = Math.floor(this.ctx.sampleRate * 1.5);
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuf.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + w * 0.029;
          b1 = 0.985 * b1 + w * 0.032;
          b2 = 0.950 * b2 + w * 0.048;
          data[i] = (b0 + b1 + b2 + w * 0.02) * 1.8;
        }

        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        this.unlocked = true;
      } catch (_) {
        // Silent fallback when WebAudio unavailable
      }
    }

    canPlay(tag, minGapMs) {
      if (!this.ctx || this.ctx.state !== 'running') return false;
      const now = performance.now();
      const prev = this.lastPlay[tag] || 0;
      if (now - prev < minGapMs) return false;
      this.lastPlay[tag] = now;
      return true;
    }

    // Soft marimba / wood tap
    woodTap(pitch = 1, vol = 0.25) {
      if (!this.canPlay('wood', 55)) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const base = 310 * pitch;
      osc.frequency.setValueAtTime(base * 1.12, t);
      osc.frequency.exponentialRampToValueAtTime(base * 0.88, t + 0.09);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.14);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.15);
    }

    // Satisfying snap-fit "kachi!" (wheel, button, patch, part lock)
    snapClick(pitch = 1) {
      if (!this.canPlay('snap', 70)) return;
      const t = this.ctx.currentTime;
      // Short wooden body + bright warm harmonic pop
      const o1 = this.ctx.createOscillator();
      const g1 = this.ctx.createGain();
      o1.type = 'triangle';
      o1.frequency.setValueAtTime(420 * pitch, t);
      o1.frequency.exponentialRampToValueAtTime(680 * pitch, t + 0.045);
      g1.gain.setValueAtTime(0.001, t);
      g1.gain.linearRampToValueAtTime(0.32, t + 0.005);
      g1.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      o1.connect(g1);
      g1.connect(this.master);
      o1.start(t);
      o1.stop(t + 0.1);

      const o2 = this.ctx.createOscillator();
      const g2 = this.ctx.createGain();
      o2.type = 'sine';
      o2.frequency.setValueAtTime(880 * pitch, t + 0.02);
      o2.frequency.exponentialRampToValueAtTime(1180 * pitch, t + 0.08);
      g2.gain.setValueAtTime(0.001, t + 0.02);
      g2.gain.linearRampToValueAtTime(0.18, t + 0.028);
      g2.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      o2.connect(g2);
      g2.connect(this.master);
      o2.start(t + 0.02);
      o2.stop(t + 0.16);
    }

    // Metallic ratchet / screw turn
    screwTurn(progress = 0.5) {
      if (!this.canPlay('screw', 90)) return;
      const t = this.ctx.currentTime;
      const freq = 520 + progress * 340;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, t);
      o.frequency.exponentialRampToValueAtTime(freq * 1.18, t + 0.04);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + 0.08);
    }

    // Fabric sewing soft brush + gentle thread pull pluck
    stitchPull(step = 0) {
      if (!this.canPlay('stitch', 95)) return;
      const t = this.ctx.currentTime;
      if (this.noiseBuf) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1600;
        bp.Q.value = 1.4;
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(0.001, t);
        ng.gain.linearRampToValueAtTime(0.13, t + 0.025);
        ng.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(this.master);
        src.start(t, Math.random() * 0.5, 0.12);
      }
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      const f = this.pentatonic[step % this.pentatonic.length] * 0.75;
      o.frequency.setValueAtTime(f, t + 0.02);
      o.frequency.exponentialRampToValueAtTime(f * 1.06, t + 0.09);
      g.gain.setValueAtTime(0.001, t + 0.02);
      g.gain.linearRampToValueAtTime(0.12, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      o.connect(g);
      g.connect(this.master);
      o.start(t + 0.02);
      o.stop(t + 0.15);
    }

    // Liquid amber oil drip / water droplet
    oilDrip(pitch = 1) {
      if (!this.canPlay('oil', 95)) return;
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(340 * pitch, t);
      o.frequency.exponentialRampToValueAtTime(760 * pitch, t + 0.085);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + 0.12);
    }

    // Thick creamy glue bloop
    glueSquish(pitch = 1) {
      if (!this.canPlay('glue', 110)) return;
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(220 * pitch, t);
      o.frequency.exponentialRampToValueAtTime(390 * pitch, t + 0.055);
      o.frequency.exponentialRampToValueAtTime(260 * pitch, t + 0.12);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.2, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + 0.15);
    }

    // Soapy sponge scrub + bubble pop
    soapBubble(pitch = 1) {
      if (!this.canPlay('bubble', 80)) return;
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      const f = (580 + Math.random() * 340) * pitch;
      o.frequency.setValueAtTime(f * 0.75, t);
      o.frequency.exponentialRampToValueAtTime(f * 1.45, t + 0.05);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + 0.07);
    }

    // Soft broom / brush sweep
    brushSweep() {
      if (!this.canPlay('brush', 110)) return;
      if (!this.noiseBuf) return;
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1200, t);
      bp.frequency.linearRampToValueAtTime(2100, t + 0.12);
      bp.Q.value = 0.9;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      src.start(t, Math.random() * 0.4, 0.18);
    }

    // Air pump whoosh + elastic rubber stretch
    pumpWhoosh(level = 0.5) {
      if (!this.canPlay('pump', 120)) return;
      const t = this.ctx.currentTime;
      if (this.noiseBuf) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(700 + level * 600, t);
        bp.frequency.linearRampToValueAtTime(1400 + level * 500, t + 0.14);
        bp.Q.value = 1.6;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.2, t + 0.025);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
        src.connect(bp);
        bp.connect(g);
        g.connect(this.master);
        src.start(t, Math.random() * 0.4, 0.19);
      }
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(190 + level * 150, t);
      o.frequency.exponentialRampToValueAtTime(280 + level * 200, t + 0.14);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + 0.17);
    }

    // Wind-up key click + music box chime
    windUp(step = 0) {
      if (!this.canPlay('wind', 110)) return;
      const t = this.ctx.currentTime;
      // Mechanical soft click
      this.woodTap(1.7 + step * 0.12, 0.12);
      // Warm celesta chime
      const f = this.pentatonic[step % this.pentatonic.length];
      this.chimeNote(f, 0.16, 0.45, 0.02);
    }

    chimeNote(freq, vol = 0.15, dur = 0.5, delay = 0) {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime + delay;
      const o = this.ctx.createOscillator();
      const o2 = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o2.type = 'triangle';
      o.frequency.setValueAtTime(freq, t);
      o2.frequency.setValueAtTime(freq * 2, t);

      const g2 = this.ctx.createGain();
      g2.gain.value = 0.16;

      g.gain.setValueAtTime(0.0008, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);

      o.connect(g);
      o2.connect(g2);
      g2.connect(g);
      g.connect(this.master);
      o.start(t);
      o2.start(t);
      o.stop(t + dur + 0.02);
      o2.stop(t + dur + 0.02);
    }

    // Warm shop brass bell when a new customer arrives
    shopBell() {
      if (!this.canPlay('bell', 600)) return;
      this.chimeNote(1046.5, 0.13, 0.65, 0);
      this.chimeNote(1318.5, 0.11, 0.75, 0.09);
      this.chimeNote(1568.0, 0.07, 0.6, 0.18);
    }

    // Gentle owl hoot ("hoo-hoo")
    owlHoot(mood = 'gentle') {
      if (!this.canPlay('owl', 450)) return;
      const t = this.ctx.currentTime;
      const notes = mood === 'happy' ? [420, 520] : mood === 'sleepy' ? [340, 300] : [390, 350];
      notes.forEach((f, idx) => {
        const start = t + idx * 0.17;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f * 0.94, start);
        o.frequency.exponentialRampToValueAtTime(f, start + 0.05);
        o.frequency.exponentialRampToValueAtTime(f * 0.96, start + 0.16);
        g.gain.setValueAtTime(0.001, start);
        g.gain.linearRampToValueAtTime(0.14, start + 0.035);
        g.gain.exponentialRampToValueAtTime(0.001, start + 0.17);
        o.connect(g);
        g.connect(this.master);
        o.start(start);
        o.stop(start + 0.19);
      });
    }

    // Playful soft bounce / wrong tool "boing-nope" (never harsh!)
    gentleBonk() {
      if (!this.canPlay('bonk', 220)) return;
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(320, t);
      o.frequency.exponentialRampToValueAtTime(210, t + 0.09);
      o.frequency.exponentialRampToValueAtTime(260, t + 0.17);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + 0.2);
    }

    // Animal customer voice (worried sigh, curious chirp, joyful cheer)
    animalVoice(emotion = 'happy', pitchBias = 1.0) {
      if (!this.canPlay('animal', 300)) return;
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      const base = 520 * pitchBias;
      if (emotion === 'worried') {
        o.frequency.setValueAtTime(base * 1.05, t);
        o.frequency.exponentialRampToValueAtTime(base * 0.78, t + 0.22);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.1, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        o.connect(g); g.connect(this.master);
        o.start(t); o.stop(t + 0.26);
      } else if (emotion === 'curious') {
        o.frequency.setValueAtTime(base * 0.9, t);
        o.frequency.exponentialRampToValueAtTime(base * 1.25, t + 0.12);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.11, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        o.connect(g); g.connect(this.master);
        o.start(t); o.stop(t + 0.16);
      } else {
        // Joyful 3-note chirp
        [1.0, 1.25, 1.5].forEach((m, i) => {
          const st = t + i * 0.08;
          const osc = this.ctx.createOscillator();
          const gn = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(base * m * 0.95, st);
          osc.frequency.exponentialRampToValueAtTime(base * m * 1.08, st + 0.07);
          gn.gain.setValueAtTime(0.001, st);
          gn.gain.linearRampToValueAtTime(0.12, st + 0.015);
          gn.gain.exponentialRampToValueAtTime(0.001, st + 0.12);
          osc.connect(gn); gn.connect(this.master);
          osc.start(st); osc.stop(st + 0.13);
        });
      }
    }

    // Toy repaired celebration melody (soft music-box arpeggio)
    repairComplete() {
      if (!this.canPlay('complete', 400)) return;
      const seq = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      seq.forEach((f, i) => {
        this.chimeNote(f, 0.15, 0.65, i * 0.085);
      });
    }

    // Toy specific playful sounds when waking up or tapped on floor
    toyPlay(kind) {
      if (!this.canPlay('toy_' + kind, 180)) return;
      const t = this.ctx.currentTime;
      if (kind === 'car') {
        // Cute two-tone honk
        [440, 554].forEach((f, i) => {
          const st = t + i * 0.11;
          const o = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          o.type = 'triangle';
          o.frequency.setValueAtTime(f, st);
          g.gain.setValueAtTime(0.001, st);
          g.gain.linearRampToValueAtTime(0.13, st + 0.015);
          g.gain.exponentialRampToValueAtTime(0.001, st + 0.1);
          o.connect(g); g.connect(this.master);
          o.start(st); o.stop(st + 0.11);
        });
      } else if (kind === 'robot') {
        // Friendly musical boop-beep
        [660, 880, 740].forEach((f, i) => {
          this.chimeNote(f, 0.1, 0.14, i * 0.07);
        });
      } else if (kind === 'musicbox') {
        const mel = [783.99, 659.25, 880, 1046.5];
        mel.forEach((f, i) => this.chimeNote(f, 0.12, 0.55, i * 0.12));
      } else if (kind === 'ball' || kind === 'bunny' || kind === 'teddy') {
        // Elastic soft boing
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(240, t);
        o.frequency.exponentialRampToValueAtTime(520, t + 0.13);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.16, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        o.connect(g); g.connect(this.master);
        o.start(t); o.stop(t + 0.17);
      } else if (kind === 'train') {
        // Soft wooden toot-toot
        [523.25, 659.25].forEach((f) => {
          const o = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          o.type = 'sine';
          o.frequency.setValueAtTime(f, t);
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.09, t + 0.03);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
          o.connect(g); g.connect(this.master);
          o.start(t); o.stop(t + 0.3);
        });
      } else if (kind === 'duck') {
        // Soft cute quack-squeak
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(620, t);
        o.frequency.exponentialRampToValueAtTime(440, t + 0.09);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.14, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        o.connect(g); g.connect(this.master);
        o.start(t); o.stop(t + 0.13);
      } else {
        this.chimeNote(this.pentatonic[Math.floor(Math.random() * this.pentatonic.length)], 0.12, 0.35);
      }
    }

    // Fairy light gentle glass sparkle
    twinkle(idx = 0) {
      if (!this.canPlay('twinkle', 65)) return;
      const f = this.pentatonic[idx % this.pentatonic.length] * 1.5;
      this.chimeNote(f, 0.09, 0.38);
    }

    // Block tumble soft wooden clatter
    blockTumble() {
      if (!this.canPlay('tumble', 180)) return;
      for (let i = 0; i < 4; i++) {
        setTimeout(() => this.woodTap(0.85 + Math.random() * 0.5, 0.14), i * 55);
      }
    }
  }

  M06.sound = new SoundEngine();
})();

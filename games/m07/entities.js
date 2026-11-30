(function () {
  'use strict';

  const JellySea = (window.JellySea = window.JellySea || {});

  // Ordered high-contrast jewel-pastel cycle: EVERY consecutive step jumps >= 62-172 deg so 1 tap is ALWAYS unmistakable!
  const PALETTES = [
    { name: 'rose',     h: 340, s: 86, l: 70 }, // 0: Vivid Sakura Rose Pink
    { name: 'gold',     h: 46,  s: 96, l: 69 }, // 1: Bright Sunshine Gold
    { name: 'sky',      h: 204, s: 88, l: 67 }, // 2: Clear Cerulean Blue
    { name: 'coral',    h: 14,  s: 92, l: 69 }, // 3: Vivid Red-Orange Coral
    { name: 'mint',     h: 152, s: 78, l: 64 }, // 4: Bright Emerald Mint
    { name: 'lavender', h: 278, s: 82, l: 71 }  // 5: Rich Royal Violet
  ];

  const ZONE_PROFILES = {
    sun:  { color: PALETTES[1], ornament: 'crown',       pattern: 'starGlitter', tentacle: 'glowTipped' },
    kelp: { color: PALETTES[4], ornament: 'starAntlers', pattern: 'marble',      tentacle: 'ribbonFrill' },
    reef: { color: PALETTES[0], ornament: 'flowerHalo',  pattern: 'heartCore',   tentacle: 'pearlTipped' },
    deep: { color: PALETTES[5], ornament: 'horns',       pattern: 'auroraBands', tentacle: 'glowTipped' }
  };

  function hsl(h, s, l, a) {
    const hh = ((h % 360) + 360) % 360;
    if (a === undefined) {
      return `hsl(${hh.toFixed(1)}, ${s.toFixed(1)}%, ${l.toFixed(1)}%)`;
    }
    return `hsla(${hh.toFixed(1)}, ${s.toFixed(1)}%, ${l.toFixed(1)}%, ${a.toFixed(3)})`;
  }

  function hueDiff(h1, h2) {
    let d = Math.abs(((h1 - h2) % 360 + 360) % 360);
    return d > 180 ? 360 - d : d;
  }

  function mixColors(c1, c2, w1) {
    const w = w1 === undefined ? 0.5 : w1;
    const w2 = 1 - w;
    const a1 = (c1.h * Math.PI) / 180;
    const a2 = (c2.h * Math.PI) / 180;
    const x = Math.cos(a1) * w + Math.cos(a2) * w2;
    const y = Math.sin(a1) * w + Math.sin(a2) * w2;
    let h = (Math.atan2(y, x) * 180) / Math.PI;
    if (h < 0) h += 360;
    if (Math.hypot(x, y) < 0.18) {
      h = (c1.h + 100) % 360;
    }
    const s = Math.max(72, Math.min(95, c1.s * w + c2.s * w2 + 5));
    const l = Math.max(63, Math.min(74, c1.l * w + c2.l * w2));
    return { h: h, s: s, l: l };
  }

  function findClosestPaletteIdx(col) {
    let bestIdx = 0;
    let bestD = 999;
    for (let i = 0; i < PALETTES.length; i++) {
      const d = hueDiff(col.h, PALETTES[i].h);
      if (d < bestD) {
        bestD = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  // Deterministic high-contrast next color along the 6-step wheel (EVERY tap visibly changes full-body hue!)
  function pickDistinctNextColor(currentColor, curIdxHint) {
    const idx = curIdxHint !== undefined && curIdxHint >= 0
      ? curIdxHint
      : findClosestPaletteIdx(currentColor);
    const nextIdx = (idx + 1) % PALETTES.length;
    const p = PALETTES[nextIdx];
    return { color: { h: p.h, s: p.s, l: p.l }, paletteIdx: nextIdx };
  }

  function colorRelation(c1, c2) {
    const d = hueDiff(c1.h, c2.h);
    if (d < 34) return 'same';
    if (d < 110) return 'harmony';
    return 'contrast';
  }

  const ORNAMENT_CYCLE = ['crown', 'horns', 'starAntlers', 'flowerHalo', 'bunnyEars', 'auroraCrest'];
  const PATTERN_CYCLE = ['marble', 'starGlitter', 'auroraBands', 'heartCore'];
  const TENTACLE_CYCLE = ['pearlTipped', 'glowTipped', 'ribbonFrill'];

  let nextJellyId = 1;

  class JellyCreature {
    constructor(opts) {
      this.id = nextJellyId++;
      this.x = opts.x;
      this.y = opts.y;
      this.vx = opts.vx || (Math.random() - 0.5) * 10;
      this.vy = opts.vy || (Math.random() - 0.5) * 6;
      this.tier = opts.tier || 1; // 1..5
      this.isElder = !!opts.isElder;
      this.mass = Math.pow(1.48, this.tier - 1);
      this.radius = this._tierRadius(this.tier, opts.scale || 1);
      this.targetRadius = this.radius;

      // Touched/awakened state & exact 3-tap split counter
      this.awakened = opts.awakened || 0;
      this.tapCount = opts.tapCount || 0; // Total taps on this jelly
      this.splitChargeTaps = opts.splitChargeTaps || 0; // 0 -> 1 -> 2 -> 3 (triggers slow mitosis split!)
      this.orbitStars = this.awakened > 0 ? Math.min(4, 1 + this.splitChargeTaps) : 0;

      const base = opts.color || PALETTES[Math.floor(Math.random() * PALETTES.length)];
      this.color = { h: base.h, s: base.s, l: base.l };
      this.paletteIdx = opts.paletteIdx !== undefined ? opts.paletteIdx : findClosestPaletteIdx(this.color);
      this.colorHistory = opts.colorHistory
        ? opts.colorHistory.slice(0, 6)
        : [{ h: base.h, s: base.s, l: base.l }];

      // Combinatorial visual traits
      this.ornament = opts.ornament || 'none';
      this.pattern = opts.pattern || 'dewdrops';
      this.tentacleStyle = opts.tentacleStyle || 'classic';
      this.mergeCount = opts.mergeCount || 0;
      this.spinGlow = opts.spinGlow || (this.awakened > 0 ? 0.5 : 0);
      this.colorFlash = 0;

      // Slow, clearly visible mitosis split animation state (0 = none, 0..1 = stretching figure-8 before parting into 2!)
      this.splitting = null; // { progress, duration, childColor, zoneKey, angle }

      // Soft-body elastic physics
      this.squash = 0;
      this.squashVel = 0;
      this.wobblePhase = Math.random() * Math.PI * 2;
      this.wobbleAmp = 0.055;
      this.tilt = 0;
      this.tiltVel = 0;
      this.breathPhase = Math.random() * Math.PI * 2;
      this.breathSpeed = this.isElder ? 1.05 : (1.42 - (this.tier - 1) * 0.10 + Math.random() * 0.2);
      this.swimCooldown = 2.0 + Math.random() * 2.8;

      // Emotion & expression state
      this.emotion = opts.emotion || (this.awakened > 0 ? 'touchedHappy' : 'calm');
      this.emotionTimer = opts.emotionTimer || 0;
      this.blinkTimer = 2 + Math.random() * 4;
      this.blinkPhase = 0;
      this.lookX = 0;
      this.lookY = 0;
      this.idleTime = Math.random() * 5;
      this.mergeCooldown = opts.mergeCooldown || 0.45;
      this.draggedBy = null;
      this.dragTargetX = this.x;
      this.dragTargetY = this.y;
      this.chargeProgress = 0;
      this.birthPop = 1;
      this.playerTouchedTimer = 0;

      // Persistent home neighborhood so every jelly stays calmly countable where it lives/splits!
      this.homeXNorm = opts.homeXNorm !== undefined ? opts.homeXNorm : null;
      this.homeYNorm = opts.homeYNorm !== undefined ? opts.homeYNorm : (0.24 + Math.random() * 0.46);

      this.blisters = [];
      this._rebuildBlisters();

      this.tentacles = [];
      this._rebuildTentacles();
    }

    _tierRadius(tier, scale) {
      // Generous, clearly visible sizes even for Tier 1 small jellies!
      const table = [0, 30, 38, 48, 66, 86];
      return (table[Math.max(1, Math.min(5, tier))] || 34) * scale;
    }

    updateScale(scale) {
      this.targetRadius = this._tierRadius(this.tier, scale);
    }

    // Guaranteed bold, unmistakable full-body color change on EVERY single tap!
    transformOnTap(zoneKey, scale, explicitColor) {
      const profile = ZONE_PROFILES[zoneKey] || ZONE_PROFILES.sun;
      const oldColor = { h: this.color.h, s: this.color.s, l: this.color.l };

      let nextColor;
      if (explicitColor) {
        nextColor = { h: explicitColor.h, s: explicitColor.s, l: explicitColor.l };
        this.paletteIdx = findClosestPaletteIdx(nextColor);
      } else {
        const picked = pickDistinctNextColor(oldColor, this.paletteIdx);
        nextColor = picked.color;
        this.paletteIdx = picked.paletteIdx;
      }

      this.colorHistory.unshift({ h: nextColor.h, s: nextColor.s, l: nextColor.l });
      if (this.colorHistory.length > 6) this.colorHistory.pop();
      this.color = nextColor;

      this.tapCount++;
      this.splitChargeTaps++;
      this.awakened = Math.min(5, this.awakened + 1);
      this.orbitStars = Math.min(4, Math.max(1, this.splitChargeTaps));
      this.spinGlow = 1.05;
      this.colorFlash = 1.0;
      this.birthPop = 0.85;

      // Visual upgrades so touched jellies immediately stand out from untouched ones
      if (this.ornament === 'none') {
        this.ornament = profile.ornament;
      } else {
        this.ornament = ORNAMENT_CYCLE[(this.tapCount + this.id) % ORNAMENT_CYCLE.length];
      }
      this.pattern = PATTERN_CYCLE[(this.tapCount + this.id) % PATTERN_CYCLE.length];
      this.tentacleStyle = TENTACLE_CYCLE[(this.tapCount + this.id) % TENTACLE_CYCLE.length];

      this._rebuildBlisters();
      this._rebuildTentacles();
      return oldColor;
    }

    _rebuildBlisters() {
      const count = 4 + Math.min(5, this.tier + (this.awakened > 0 ? 1 : 0));
      this.blisters = [];
      for (let i = 0; i < count; i++) {
        const frac = count === 1 ? 0.5 : i / (count - 1);
        const angle = -Math.PI * 0.82 + frac * Math.PI * 0.64 + (Math.random() - 0.5) * 0.14;
        const dist = 0.22 + (i % 2 === 0 ? 0.28 : 0.14) + Math.random() * 0.10;
        const rx = 0.14 + Math.random() * 0.11;
        const ry = rx * (0.62 + Math.random() * 0.20);
        const histColor = this.colorHistory[i % this.colorHistory.length] || this.color;
        this.blisters.push({
          ox: Math.cos(angle) * dist,
          oy: Math.sin(angle) * dist - 0.10,
          rx: rx,
          ry: ry,
          rot: angle + Math.PI * 0.5,
          color: { h: histColor.h, s: histColor.s, l: Math.min(86, histColor.l + 8) }
        });
      }
    }

    _rebuildTentacles() {
      const baseCount = 4 + this.tier + (this.tentacleStyle === 'ribbonFrill' ? 1 : 0);
      const count = Math.min(9, baseCount);
      const segs = this.isElder ? 9 : 7;
      this.tentacles = [];
      for (let i = 0; i < count; i++) {
        const frac = count === 1 ? 0.5 : i / (count - 1);
        const anchorX = (frac - 0.5) * 1.44;
        const lenScale = (this.isElder ? 1.15 : 0.85) + Math.sin(frac * Math.PI) * 0.48 + (Math.random() - 0.5) * 0.12;
        const histColor = this.colorHistory[i % this.colorHistory.length] || this.color;
        const pts = [];
        for (let s = 0; s < segs; s++) {
          pts.push({
            x: this.x + anchorX * this.radius,
            y: this.y + this.radius * 0.3 + s * this.radius * 0.25 * lenScale
          });
        }
        this.tentacles.push({
          anchorX: anchorX,
          lenScale: lenScale,
          phase: Math.random() * Math.PI * 2,
          widthScale: 0.80 + Math.sin(frac * Math.PI) * 0.36,
          color: { h: histColor.h, s: histColor.s, l: histColor.l },
          pts: pts
        });
      }
    }

    setEmotion(emo, duration) {
      this.emotion = emo;
      this.emotionTimer = duration || 2.5;
      if (emo !== 'sleepy') {
        this.idleTime = 0;
      }
    }

    impulseSquash(amount, wobble) {
      this.squashVel += amount;
      this.wobbleAmp = Math.min(0.32, this.wobbleAmp + (wobble || 0.15));
    }

    anchorHere(W, H) {
      this.homeXNorm = Math.max(0.08, Math.min(0.92, this.x / Math.max(1, W)));
      this.homeYNorm = Math.max(0.18, Math.min(0.76, this.y / Math.max(1, H)));
    }

    update(dt, fluid, world) {
      const W = world.width;
      const H = world.height;

      this.radius += (this.targetRadius - this.radius) * Math.min(1, dt * 6.5);
      if (this.birthPop > 0) this.birthPop = Math.max(0, this.birthPop - dt * 2.5);
      if (this.colorFlash > 0) this.colorFlash = Math.max(0, this.colorFlash - dt * 2.2);
      if (this.mergeCooldown > 0) this.mergeCooldown = Math.max(0, this.mergeCooldown - dt);
      if (this.playerTouchedTimer > 0) this.playerTouchedTimer = Math.max(0, this.playerTouchedTimer - dt);

      const minGlow = this.awakened > 0 ? Math.min(0.75, 0.42 + this.awakened * 0.08) : 0;
      if (this.spinGlow > minGlow) {
        this.spinGlow = Math.max(minGlow, this.spinGlow - dt * 0.45);
      } else {
        this.spinGlow = minGlow;
      }

      // Advance slow visible mitosis split animation!
      if (this.splitting) {
        this.splitting.progress += dt / this.splitting.duration;
        this.wobbleAmp = Math.max(this.wobbleAmp, 0.16);
        this.emotion = 'surprised';
        this.emotionTimer = 0.6;
        if (this.splitting.progress >= 1) {
          const info = this.splitting;
          this.splitting = null;
          world.completeMitosisSplit(this, info);
        }
      }

      if (this.emotionTimer > 0) {
        this.emotionTimer -= dt;
        if (this.emotionTimer <= 0) {
          this.emotion = this.awakened > 0 ? 'touchedHappy' : 'calm';
        }
      } else {
        this.idleTime += dt;
        if (this.awakened === 0 && this.idleTime > 16 + (this.id % 5) * 2 && this.emotion === 'calm' && Math.hypot(this.vx, this.vy) < 26) {
          this.emotion = 'sleepy';
        }
      }

      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        this.blinkPhase = 1;
        this.blinkTimer = 2.6 + Math.random() * 4.2;
      }
      if (this.blinkPhase > 0) {
        this.blinkPhase = Math.max(0, this.blinkPhase - dt * 6.5);
      }

      // Elastic squash-and-stretch spring
      const springK = 68 - (this.tier - 1) * 5;
      const springDamp = 5.8;
      const splitStretch = this.splitting ? Math.sin(this.splitting.progress * Math.PI) * 0.34 : 0;
      const chargeSquash = this.chargeProgress * 0.24 + (this.splitChargeTaps === 2 ? Math.sin(this.breathPhase * 2.2) * 0.06 : 0);
      const breathTarget = Math.sin(this.breathPhase) * 0.085 + chargeSquash + splitStretch;
      this.breathPhase += dt * this.breathSpeed;
      const force = (breathTarget - this.squash) * springK;
      this.squashVel = (this.squashVel + force * dt) * Math.exp(-springDamp * dt);
      this.squash = Math.max(-0.42, Math.min(0.48, this.squash + this.squashVel * dt));

      this.wobblePhase += dt * (6.8 - this.tier * 0.4);
      this.wobbleAmp = 0.045 + (this.wobbleAmp - 0.045) * Math.exp(-2.1 * dt);

      // Gentle rhythmic swimming pulse
      this.swimCooldown -= dt;
      if (this.swimCooldown <= 0 && this.draggedBy === null && !this.splitting) {
        this.swimCooldown = this.isElder ? (3.6 + Math.random() * 3.0) : (2.8 + Math.random() * 3.0);
        const speedMul = this.isElder ? 0.3 : (this.emotion === 'sleepy' ? 0.25 : 0.72);
        const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.4;
        this.vx += Math.cos(angle) * 18 * speedMul;
        this.vy += Math.sin(angle) * 16 * speedMul;
        this.squashVel += 1.0 * speedMul;
      }

      const flow = fluid.sample(this.x, this.y);
      const fluidFollow = (this.isElder ? 0.45 : 1.35) / Math.sqrt(this.mass);

      if (this.draggedBy !== null) {
        const followRate = Math.min(1, dt * 22);
        const prevX = this.x;
        const prevY = this.y;
        this.x += (this.dragTargetX - this.x) * followRate;
        this.y += (this.dragTargetY - this.y) * followRate;
        this.vx = (this.x - prevX) / Math.max(0.008, dt);
        this.vy = (this.y - prevY) / Math.max(0.008, dt);
        this.anchorHere(W, H);
      } else if (this.splitting) {
        // Hold steady gently while visually stretching into 2 jellies so player sees the split clearly!
        this.vx *= Math.exp(-5 * dt);
        this.vy *= Math.exp(-5 * dt);
        this.x += this.vx * dt;
        this.y += this.vy * dt;
      } else {
        this.vx += flow.vx * fluidFollow * dt;
        this.vy += flow.vy * fluidFollow * dt;

        // Calm home neighborhood pull keeps split twins visibly spread out & countable!
        const homePull = this.isElder ? 0.50 : 0.24;
        if (this.homeXNorm !== null) {
          this.vx += (W * this.homeXNorm - this.x) * homePull * dt;
        }
        this.vy += (H * this.homeYNorm - this.y) * homePull * dt;

        const drag = Math.exp(-1.35 * dt);
        this.vx *= drag;
        this.vy *= drag;

        const spd = Math.hypot(this.vx, this.vy);
        if (spd > 420) {
          this.vx = (this.vx / spd) * 420;
          this.vy = (this.vy / spd) * 420;
        }

        this.x += this.vx * dt;
        this.y += this.vy * dt;

        if (this.playerTouchedTimer > 0 && spd > 28 && !this.isElder) {
          this.anchorHere(W, H);
        }
      }

      const padX = this.radius * 0.92 + 16;
      const topBound = H * 0.14 + this.radius * 0.65;
      const botBound = H * 0.82 - this.radius * 0.55;

      if (this.x < padX) {
        this.x = padX;
        this.vx = Math.abs(this.vx) * 0.5 + 8;
      } else if (this.x > W - padX) {
        this.x = W - padX;
        this.vx = -Math.abs(this.vx) * 0.5 - 8;
      }
      if (this.y < topBound) {
        this.y = topBound;
        this.vy = Math.abs(this.vy) * 0.5 + 8;
      } else if (this.y > botBound) {
        this.y = botBound;
        this.vy = -Math.abs(this.vy) * 0.5 - 10;
      }

      const targetTilt = Math.max(-0.42, Math.min(0.42, this.vx * 0.0036 + Math.sin(this.breathPhase * 0.7) * 0.06));
      const tiltForce = (targetTilt - this.tilt) * 28;
      this.tiltVel = (this.tiltVel + tiltForce * dt) * Math.exp(-5.5 * dt);
      this.tilt += this.tiltVel * dt;

      const cosT = Math.cos(this.tilt);
      const sinT = Math.sin(this.tilt);
      const scaleX = 1 + this.squash * 0.40;
      const scaleY = 1 - this.squash * 0.30;

      for (let i = 0; i < this.tentacles.length; i++) {
        const tent = this.tentacles[i];
        const pts = tent.pts;
        const ax = tent.anchorX * this.radius * 0.64 * scaleX;
        const ay = this.radius * 0.24 * scaleY;
        pts[0].x = this.x + ax * cosT - ay * sinT;
        pts[0].y = this.y + ax * sinT + ay * cosT;

        const segLen = this.radius * 0.25 * tent.lenScale;
        for (let s = 1; s < pts.length; s++) {
          const prev = pts[s - 1];
          const cur = pts[s];
          const tf = fluid.sample(cur.x, cur.y);
          const wave = Math.sin(this.breathPhase * 1.4 + tent.phase - s * 0.7) * (15 + s * 3.8);
          cur.x += (tf.vx * 0.5 + wave - this.vx * 0.14) * dt;
          cur.y += (tf.vy * 0.4 + 34 + s * 4) * dt;

          const dx = cur.x - prev.x;
          const dy = cur.y - prev.y;
          const d = Math.hypot(dx, dy) || 0.001;
          cur.x = prev.x + (dx / d) * segLen;
          cur.y = prev.y + (dy / d) * segLen;
        }
      }

      if (this.emotion === 'sleepy' && Math.random() < dt * 0.65) {
        world.spawnBubble(this.x + this.radius * 0.35, this.y - this.radius * 0.45, 3 + Math.random() * 3.5, this.color);
      }
    }
  }

  function createMergedJelly(a, b, collisionType, scale) {
    const totalMass = a.mass + b.mass;
    const wA = a.mass / totalMass;
    const mixed = mixColors(a.color, b.color, 0.5);
    const rel = colorRelation(a.color, b.color);

    const hist = [mixed, { h: a.color.h, s: a.color.s, l: a.color.l }, { h: b.color.h, s: b.color.s, l: b.color.l }];
    const pool = a.colorHistory.concat(b.colorHistory);
    for (let i = 0; i < pool.length && hist.length < 6; i++) {
      const c = pool[i];
      let dup = false;
      for (let j = 0; j < hist.length; j++) {
        if (hueDiff(c.h, hist[j].h) < 16) { dup = true; break; }
      }
      if (!dup) hist.push({ h: c.h, s: c.s, l: c.l });
    }

    const maxTier = Math.max(a.tier, b.tier);
    const newTier = Math.min(5, maxTier + 1);

    let ornament = 'crown';
    let pattern = 'marble';
    let tentacleStyle = 'pearlTipped';
    if (collisionType === 'bounce') {
      ornament = rel === 'same' ? 'starAntlers' : (rel === 'contrast' ? 'horns' : 'bunnyEars');
      pattern = rel === 'contrast' ? 'auroraBands' : 'starGlitter';
    } else if (collisionType === 'spin') {
      ornament = newTier >= 4 ? 'auroraCrest' : 'flowerHalo';
      tentacleStyle = 'glowTipped';
    } else {
      ornament = rel === 'contrast' ? 'flowerHalo' : (rel === 'same' ? 'starAntlers' : 'crown');
      pattern = rel === 'contrast' ? 'auroraBands' : 'heartCore';
      tentacleStyle = 'ribbonFrill';
    }

    const child = new JellyCreature({
      x: a.x * wA + b.x * (1 - wA),
      y: a.y * wA + b.y * (1 - wA),
      vx: 0,
      vy: -14,
      tier: newTier,
      isElder: a.isElder || b.isElder,
      scale: scale,
      awakened: Math.min(5, Math.max(2, a.awakened + b.awakened + 1)),
      tapCount: Math.max(1, a.tapCount + b.tapCount),
      splitChargeTaps: 0,
      color: mixed,
      colorHistory: hist,
      ornament: ornament,
      pattern: pattern,
      tentacleStyle: tentacleStyle,
      mergeCount: a.mergeCount + b.mergeCount + 1,
      emotion: 'surprised',
      emotionTimer: 0.7,
      mergeCooldown: 1.5
    });

    child.impulseSquash(2.8, 0.25);
    child.spinGlow = 1.2;
    child.colorFlash = 1.0;
    return child;
  }

  class RibbonFish {
    constructor(x, y, color, idx) {
      this.x = x;
      this.y = y;
      this.vx = (Math.random() > 0.5 ? 1 : -1) * (25 + Math.random() * 25);
      this.vy = (Math.random() - 0.5) * 12;
      this.color = { h: color.h, s: color.s, l: color.l };
      this.size = 9 + Math.random() * 5;
      this.phase = Math.random() * Math.PI * 2;
      this.idx = idx;
      this.mood = 'swim';
      this.moodTimer = 0;
      this.celebrateTarget = null;
      this.hideTarget = null;
    }

    update(dt, fluid, world) {
      const W = world.width;
      const H = world.height;
      this.phase += dt * (6.5 + Math.hypot(this.vx, this.vy) * 0.04);

      if (this.moodTimer > 0) {
        this.moodTimer -= dt;
        if (this.moodTimer <= 0) {
          this.mood = 'swim';
          this.celebrateTarget = null;
          this.hideTarget = null;
        }
      }

      const flow = fluid.sample(this.x, this.y);

      if (this.mood === 'celebrate' && this.celebrateTarget) {
        const angle = Math.atan2(this.y - this.celebrateTarget.y, this.x - this.celebrateTarget.x) + dt * 2.2;
        const orbitR = this.celebrateTarget.radius + 32 + (this.idx % 3) * 16;
        const tx = this.celebrateTarget.x + Math.cos(angle) * orbitR;
        const ty = this.celebrateTarget.y + Math.sin(angle) * orbitR * 0.78;
        this.vx += (tx - this.x) * 3.4 * dt;
        this.vy += (ty - this.y) * 3.4 * dt;
      } else if (this.mood === 'shy' && this.hideTarget) {
        const dx = this.hideTarget.x - this.x;
        const dy = this.hideTarget.y - this.y;
        this.vx += dx * 2.8 * dt;
        this.vy += dy * 2.8 * dt;
      } else {
        let avgX = 0, avgY = 0, avgVx = 0, avgVy = 0, count = 0;
        for (let i = 0; i < world.fish.length; i++) {
          const other = world.fish[i];
          if (other === this) continue;
          const dx = other.x - this.x;
          const dy = other.y - this.y;
          const d = Math.hypot(dx, dy);
          if (d < 120 && d > 1) {
            avgX += other.x;
            avgY += other.y;
            avgVx += other.vx;
            avgVy += other.vy;
            count++;
            if (d < 28) {
              this.vx -= (dx / d) * 65 * dt;
              this.vy -= (dy / d) * 65 * dt;
            }
          }
        }
        if (count > 0) {
          this.vx += ((avgX / count - this.x) * 0.35 + (avgVx / count - this.vx) * 0.6) * dt;
          this.vy += ((avgY / count - this.y) * 0.35 + (avgVy / count - this.vy) * 0.6) * dt;
        }
        this.vx += Math.cos(world.time * 0.45 + this.idx * 1.3) * 18 * dt;
        this.vy += Math.sin(world.time * 0.62 + this.idx * 1.9) * 14 * dt;
      }

      const fMag = Math.hypot(flow.vx, flow.vy);
      if (fMag > 55 && this.mood !== 'shy') {
        this.mood = 'excited';
        this.moodTimer = Math.max(this.moodTimer, 1.2);
      }
      this.vx += flow.vx * 1.15 * dt;
      this.vy += flow.vy * 1.15 * dt;

      const spd = Math.hypot(this.vx, this.vy);
      const minSpd = this.mood === 'shy' ? 6 : 26;
      const maxSpd = this.mood === 'celebrate' ? 145 : 120;
      if (spd < minSpd && spd > 0.1) {
        this.vx = (this.vx / spd) * minSpd;
        this.vy = (this.vy / spd) * minSpd;
      } else if (spd > maxSpd) {
        this.vx = (this.vx / spd) * maxSpd;
        this.vy = (this.vy / spd) * maxSpd;
      }

      this.x += this.vx * dt;
      this.y += this.vy * dt;

      if (this.x < 24) this.vx += 140 * dt;
      if (this.x > W - 24) this.vx -= 140 * dt;
      if (this.y < H * 0.18) this.vy += 120 * dt;
      if (this.y > H * 0.80) this.vy -= 120 * dt;
    }
  }

  class SeaBunny {
    constructor(nx, ny, color) {
      this.nx = nx;
      this.ny = ny;
      this.x = 0;
      this.y = 0;
      this.vx = 0;
      this.vy = 0;
      this.color = { h: color.h, s: color.s, l: color.l };
      this.earColor = { h: (color.h + 25) % 360, s: color.s, l: color.l };
      this.emotion = 'calm';
      this.emotionTimer = 0;
      this.phase = Math.random() * Math.PI * 2;
      this.facing = nx < 0.5 ? 1 : -1;
      this.hop = 0;
      this.initialized = false;
    }

    update(dt, fluid, world) {
      const W = world.width;
      const H = world.height;
      if (!this.initialized) {
        this.x = W * this.nx;
        this.y = H * this.ny;
        this.initialized = true;
      }
      this.phase += dt * 3.8;
      if (this.hop > 0) this.hop = Math.max(0, this.hop - dt * 2.6);

      if (this.emotionTimer > 0) {
        this.emotionTimer -= dt;
        if (this.emotionTimer <= 0) this.emotion = 'calm';
      }

      const flow = fluid.sample(this.x, this.y);
      const fMag = Math.hypot(flow.vx, flow.vy);
      if (fMag > 95 && this.emotion !== 'shy') {
        this.emotion = 'surprised';
        this.emotionTimer = 1.6;
        world.audio.playEmotion('shy');
      }

      let targetX = W * this.nx + Math.sin(world.time * 0.4 + this.nx * 5) * W * 0.06;
      let targetY = H * this.ny + Math.cos(world.time * 0.55 + this.nx * 4) * H * 0.03;

      let chased = null;
      let bestDist = 160;
      for (let i = 0; i < world.droplets.length; i++) {
        const d = world.droplets[i];
        const dist = Math.hypot(d.x - this.x, d.y - this.y);
        if (dist < bestDist) {
          bestDist = dist;
          chased = d;
        }
      }
      if (chased && this.emotion !== 'shy') {
        targetX = chased.x;
        targetY = chased.y;
        if (bestDist < 24) {
          this.earColor = mixColors(this.earColor, chased.color, 0.4);
          this.emotion = 'happy';
          this.emotionTimer = 2.4;
          this.hop = 1;
          world.spawnSparkleBurst(this.x, this.y - 12, chased.color, 5);
          world.audio.playEmotion('happy');
          const idx = world.droplets.indexOf(chased);
          if (idx >= 0) world.droplets.splice(idx, 1);
        }
      }

      this.vx += ((targetX - this.x) * 1.4 + flow.vx * 0.45) * dt;
      this.vy += ((targetY - this.y) * 1.4 + flow.vy * 0.45) * dt;
      this.vx *= Math.exp(-3.2 * dt);
      this.vy *= Math.exp(-3.2 * dt);
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      if (Math.abs(this.vx) > 6) {
        this.facing = this.vx > 0 ? 1 : -1;
      }
    }
  }

  class SeaSprite {
    constructor(x, y, kind, color) {
      this.x = x;
      this.y = y;
      this.kind = kind || 'manta';
      this.color = { h: color.h, s: Math.min(88, color.s + 6), l: color.l };
      this.vx = (Math.random() > 0.5 ? 1 : -1) * 42;
      this.vy = (Math.random() - 0.5) * 16;
      this.phase = Math.random() * Math.PI * 2;
      this.size = this.kind === 'manta' ? 22 : 19;
      this.emotion = 'happy';
      this.emotionTimer = 2.4;
      this.sparkleTimer = 0;
    }

    update(dt, fluid, world) {
      const W = world.width;
      const H = world.height;
      this.phase += dt * 4.2;
      if (this.emotionTimer > 0) {
        this.emotionTimer -= dt;
        if (this.emotionTimer <= 0) this.emotion = 'calm';
      }

      const flow = fluid.sample(this.x, this.y);
      this.vx += (flow.vx * 0.9 + Math.cos(world.time * 0.42 + this.phase * 0.2) * 26) * dt;
      this.vy += (flow.vy * 0.8 + Math.sin(world.time * 0.55 + this.phase * 0.3) * 18) * dt;

      const spd = Math.hypot(this.vx, this.vy);
      if (spd < 30 && spd > 0.1) {
        this.vx = (this.vx / spd) * 30;
        this.vy = (this.vy / spd) * 30;
      } else if (spd > 135) {
        this.vx = (this.vx / spd) * 135;
        this.vy = (this.vy / spd) * 135;
      }

      this.x += this.vx * dt;
      this.y += this.vy * dt;

      if (this.x < 36) this.vx += 130 * dt;
      if (this.x > W - 36) this.vx -= 130 * dt;
      if (this.y < H * 0.18) this.vy += 120 * dt;
      if (this.y > H * 0.76) this.vy -= 120 * dt;

      this.sparkleTimer += dt;
      if (this.sparkleTimer > 0.55) {
        this.sparkleTimer = 0;
        world.spawnSparkle(this.x - this.vx * 0.18, this.y - this.vy * 0.18, this.color.h);
      }
    }
  }

  class WhaleVisitor {
    constructor(width, height) {
      this.active = false;
      this.x = -300;
      this.y = height * 0.34;
      this.dir = 1;
      this.speed = 34;
      this.scale = 1;
      this.phase = 0;
      this.cooldown = 16;
    }

    trigger(width, height) {
      if (this.active) return;
      this.active = true;
      this.dir = Math.random() > 0.4 ? 1 : -1;
      this.x = this.dir > 0 ? -width * 0.25 : width * 1.25;
      this.y = height * (0.26 + Math.random() * 0.22);
      this.speed = Math.max(28, width * 0.032);
      this.scale = Math.min(width, height) / 760;
      this.phase = 0;
    }

    update(dt, fluid, world) {
      if (!this.active) {
        this.cooldown -= dt;
        if (this.cooldown <= 0) {
          this.trigger(world.width, world.height);
          world.audio.playWhaleSong();
          this.cooldown = 32 + Math.random() * 20;
        }
        return;
      }
      this.phase += dt * 1.3;
      this.x += this.dir * this.speed * dt;
      this.y += Math.sin(this.phase * 0.8) * 6 * dt;

      fluid.addForce(this.x, this.y, this.dir * 26 * dt, Math.sin(this.phase) * 8 * dt, 120);
      if (Math.random() < dt * 4) {
        world.spawnSparkle(
          this.x - this.dir * (30 + Math.random() * 90) * this.scale,
          this.y + (Math.random() - 0.5) * 45 * this.scale,
          44
        );
      }
      if ((this.dir > 0 && this.x > world.width * 1.3) || (this.dir < 0 && this.x < -world.width * 0.3)) {
        this.active = false;
      }
    }
  }

  class JellyDroplet {
    constructor(x, y, vx, vy, color, radius) {
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;
      this.color = { h: color.h, s: color.s, l: color.l };
      this.r = radius || (5 + Math.random() * 4.5);
      this.life = 0;
      this.maxLife = 3.4 + Math.random() * 2.5;
      this.dissolveRate = 0.07 + Math.random() * 0.07;
      this.trailTimer = 0;
    }

    update(dt, fluid, world) {
      this.life += dt;
      const f = fluid.sample(this.x, this.y);
      this.vx += f.vx * 0.65 * dt;
      this.vy += (f.vy * 0.55 + 28) * dt;
      this.vx *= Math.exp(-1.15 * dt);
      this.vy *= Math.exp(-0.88 * dt);
      this.x += this.vx * dt;
      this.y += this.vy * dt;

      this.trailTimer += dt;
      if (this.trailTimer > 0.48) {
        this.trailTimer = 0;
        fluid.addDyePlume(this.x, this.y, this.color, this.r * 2.4, this.vx * 0.2, this.vy * 0.2);
      }

      const floorY = world.getSeabedY(this.x);
      if (this.y >= floorY) {
        fluid.addSeabedStain(this.x / world.width, Math.min(0.95, this.y / world.height), this.color, 0.085);
        fluid.addDyePlume(this.x, floorY, this.color, this.r * 3.6, 0, -4);
        world.nourishGarden(this.x, floorY, this.color, 1);
        return false;
      }

      this.r = Math.max(1.3, this.r - this.dissolveRate * dt * 6);
      if (this.life >= this.maxLife) {
        fluid.addDyePlume(this.x, this.y, this.color, this.r * 3.4, this.vx * 0.2, this.vy * 0.2);
        return false;
      }
      return true;
    }
  }

  class Bubble {
    constructor(x, y, radius, color) {
      this.x = x;
      this.y = y;
      this.vx = (Math.random() - 0.5) * 14;
      this.vy = -(22 + Math.random() * 26);
      this.r = radius || (4 + Math.random() * 8);
      this.color = color ? { h: color.h, s: color.s, l: Math.min(92, color.l + 8) } : { h: 198, s: 55, l: 88 };
      this.wobble = Math.random() * Math.PI * 2;
      this.life = 0;
      this.maxLife = 8 + Math.random() * 6;
    }

    update(dt, fluid, world) {
      this.life += dt;
      this.wobble += dt * 4.2;
      const f = fluid.sample(this.x, this.y);
      this.vx += (f.vx * 0.85 + Math.sin(this.wobble) * 14) * dt;
      this.vy += (f.vy * 0.65 - (24 + this.r * 1.6)) * dt;
      this.vx *= Math.exp(-2.0 * dt);
      this.vy *= Math.exp(-1.8 * dt);
      this.x += this.vx * dt;
      this.y += this.vy * dt;

      if (this.y < world.height * 0.11 || this.life >= this.maxLife) {
        if (this.r > 8) {
          world.spawnSparkle(this.x, Math.max(world.height * 0.09, this.y), 46);
        }
        return false;
      }
      return true;
    }
  }

  class FloraPatch {
    constructor(opts) {
      this.nx = opts.nx;
      this.ny = opts.ny;
      this.kind = opts.kind;
      this.hue = opts.hue;
      this.sat = opts.sat || 44;
      this.light = opts.light || 74;
      this.baseHeight = opts.height || 0.14;
      this.growth = opts.growth !== undefined ? opts.growth : 0.45;
      this.targetGrowth = this.growth;
      this.sway = 0;
      this.swayVel = 0;
      this.phase = Math.random() * Math.PI * 2;
      this.branches = opts.branches || 3;
      this.glow = 0;
      this.chimeIdx = opts.chimeIdx || 0;
    }

    update(dt, fluid, world) {
      const x = this.nx * world.width;
      const y = this.ny * world.height;
      this.growth += (this.targetGrowth - this.growth) * Math.min(1, dt * 1.6);
      if (this.glow > 0) this.glow = Math.max(0, this.glow - dt * 1.1);

      const flow = fluid.sample(x, y - this.baseHeight * world.height * 0.5);
      const targetSway = Math.max(-0.85, Math.min(0.85, flow.vx * 0.008 + Math.sin(world.time * 1.15 + this.phase) * 0.14));
      const f = (targetSway - this.sway) * 18;
      this.swayVel = (this.swayVel + f * dt) * Math.exp(-3.4 * dt);
      this.sway += this.swayVel * dt;
    }

    poke(impulse, world) {
      this.swayVel += impulse;
      this.glow = 1;
      this.targetGrowth = Math.min(1.28, this.targetGrowth + 0.09);
      world.audio.playFloraChime(this.chimeIdx);
    }
  }

  JellySea.PALETTES = PALETTES;
  JellySea.ZONE_PROFILES = ZONE_PROFILES;
  JellySea.hsl = hsl;
  JellySea.mixColors = mixColors;
  JellySea.pickDistinctNextColor = pickDistinctNextColor;
  JellySea.hueDiff = hueDiff;
  JellySea.colorRelation = colorRelation;
  JellySea.JellyCreature = JellyCreature;
  JellySea.createMergedJelly = createMergedJelly;
  JellySea.RibbonFish = RibbonFish;
  JellySea.SeaBunny = SeaBunny;
  JellySea.SeaSprite = SeaSprite;
  JellySea.WhaleVisitor = WhaleVisitor;
  JellySea.JellyDroplet = JellyDroplet;
  JellySea.Bubble = Bubble;
  JellySea.FloraPatch = FloraPatch;
})();

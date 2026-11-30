(function () {
  'use strict';

  const JellySea = (window.JellySea = window.JellySea || {});

  // Pastel watercolor palette directly inspired by assets/m07.jpg
  const PALETTES = [
    { name: 'rose',     h: 344, s: 74, l: 78 }, // Radiant Peach-Rose Pink
    { name: 'mint',     h: 152, s: 56, l: 76 }, // Luminous Seafoam Mint
    { name: 'sky',      h: 204, s: 66, l: 76 }, // Clear Periwinkle Sky Blue
    { name: 'lavender', h: 278, s: 58, l: 79 }, // Opalescent Lilac Lavender
    { name: 'gold',     h: 42,  s: 84, l: 79 }, // Sunlit Honey-Gold
    { name: 'coral',    h: 14,  s: 78, l: 78 }  // Warm Apricot-Coral
  ];

  // Four natural spatial zones (zero UI labels; drives location x order branching!)
  const ZONE_PROFILES = {
    sun:  { color: { h: 42,  s: 86, l: 79 }, ornament: 'crown',       pattern: 'starGlitter', tentacle: 'glowTipped' },
    kelp: { color: { h: 150, s: 62, l: 75 }, ornament: 'starAntlers', pattern: 'marble',      tentacle: 'ribbonFrill' },
    reef: { color: { h: 338, s: 78, l: 77 }, ornament: 'flowerHalo',  pattern: 'heartCore',   tentacle: 'pearlTipped' },
    deep: { color: { h: 268, s: 64, l: 77 }, ornament: 'horns',       pattern: 'auroraBands', tentacle: 'glowTipped' }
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
    if (Math.hypot(x, y) < 0.16) {
      h = ((c1.h + c2.h) * 0.5 + 48) % 360;
    }
    const s = Math.max(46, Math.min(86, c1.s * w + c2.s * w2 + 5));
    const l = Math.max(72, Math.min(84, c1.l * w + c2.l * w2));
    return { h: h, s: s, l: l };
  }

  function colorRelation(c1, c2) {
    const d = hueDiff(c1.h, c2.h);
    if (d < 30) return 'same';
    if (d < 105) return 'harmony';
    return 'contrast';
  }

  let nextJellyId = 1;

  class JellyCreature {
    constructor(opts) {
      this.id = nextJellyId++;
      this.x = opts.x;
      this.y = opts.y;
      this.vx = opts.vx || (Math.random() - 0.5) * 14;
      this.vy = opts.vy || (Math.random() - 0.5) * 10;
      this.tier = opts.tier || 1; // 1..5
      this.mass = Math.pow(1.52, this.tier - 1);
      this.radius = this._tierRadius(this.tier, opts.scale || 1);
      this.targetRadius = this.radius;

      // Touched/awakened state: 0 = untouched pale budding jelly, >=1 = radiant player-touched jelly!
      this.awakened = opts.awakened || 0;
      this.orbitStars = this.awakened > 0 ? Math.min(4, 1 + this.awakened) : 0;

      const base = opts.color || PALETTES[Math.floor(Math.random() * PALETTES.length)];
      this.color = { h: base.h, s: base.s, l: base.l };
      this.colorHistory = opts.colorHistory
        ? opts.colorHistory.slice(0, 6)
        : [{ h: base.h, s: base.s, l: base.l }];

      // Combinatorial visual traits
      this.ornament = opts.ornament || 'none'; // none, horns, crown, bunnyEars, starAntlers, flowerHalo, auroraCrest
      this.pattern = opts.pattern || 'dewdrops'; // dewdrops, marble, starGlitter, auroraBands, heartCore
      this.tentacleStyle = opts.tentacleStyle || 'classic'; // classic, ribbonFrill, pearlTipped, glowTipped
      this.mergeCount = opts.mergeCount || 0;
      this.spinGlow = opts.spinGlow || (this.awakened > 0 ? 0.45 : 0);

      // Soft-body elastic physics
      this.squash = 0;
      this.squashVel = 0;
      this.wobblePhase = Math.random() * Math.PI * 2;
      this.wobbleAmp = 0.06;
      this.tilt = 0;
      this.tiltVel = 0;
      this.breathPhase = Math.random() * Math.PI * 2;
      this.breathSpeed = 1.45 - (this.tier - 1) * 0.14 + Math.random() * 0.22;
      this.swimCooldown = 1.6 + Math.random() * 2.8;

      // Emotion & expression state
      this.emotion = opts.emotion || 'calm';
      this.emotionTimer = opts.emotionTimer || 0;
      this.blinkTimer = 2 + Math.random() * 4;
      this.blinkPhase = 0;
      this.lookX = 0;
      this.lookY = 0;
      this.idleTime = Math.random() * 6;
      this.pokeCount = 0;
      this.pokeResetTimer = 0;
      this.lastTapTime = 0;
      this.mergeCooldown = opts.mergeCooldown || 0.5;
      this.draggedBy = null;
      this.stretchX = 0;
      this.stretchY = 0;
      this.birthPop = 1;
      this.playerTouchedTimer = 0; // Recently pushed/swept by player wave

      // Preferred floating neighborhood (updates permanently when player moves/pushes it!)
      this.homeXNorm = opts.homeXNorm !== undefined ? opts.homeXNorm : null;
      this.homeYNorm = opts.homeYNorm !== undefined ? opts.homeYNorm : (0.24 + Math.random() * 0.46);

      this.blisters = [];
      this._rebuildBlisters();

      this.tentacles = [];
      this._rebuildTentacles();
    }

    _tierRadius(tier, scale) {
      const table = [0, 22, 33, 45, 58, 74];
      return (table[Math.max(1, Math.min(5, tier))] || 30) * scale;
    }

    updateScale(scale) {
      this.targetRadius = this._tierRadius(this.tier, scale);
    }

    // Permanent unmistakable transformation on touch/wave!
    awakenWithZone(zoneKey, scale, customColor) {
      const profile = ZONE_PROFILES[zoneKey] || ZONE_PROFILES.sun;
      const targetCol = customColor || profile.color;

      // Guarantee a bold, clearly visible color shift (>= 55 deg hue jump if already similar)
      let nextCol;
      if (hueDiff(this.color.h, targetCol.h) < 42) {
        const shifted = { h: (this.color.h + 72) % 360, s: Math.min(86, targetCol.s + 6), l: targetCol.l };
        nextCol = mixColors(this.color, shifted, 0.28);
      } else {
        nextCol = mixColors(this.color, targetCol, 0.26);
      }

      // Preserve previous hue in colorHistory so marbled bands & blisters show the evolution!
      this.colorHistory.unshift({ h: nextCol.h, s: nextCol.s, l: nextCol.l });
      if (this.colorHistory.length > 6) this.colorHistory.pop();
      this.color = nextCol;

      this.awakened = Math.min(5, this.awakened + 1);
      this.orbitStars = Math.min(4, 1 + this.awakened);
      this.spinGlow = Math.max(this.spinGlow, 0.95);
      this.birthPop = 0.85;

      // Assign unmistakable visible ornament / pattern / tentacle style if none or upgrading
      const ornaments = ['crown', 'horns', 'bunnyEars', 'starAntlers', 'flowerHalo', 'auroraCrest'];
      if (this.ornament === 'none') {
        this.ornament = profile.ornament;
      } else if (this.awakened >= 2 && this.ornament === profile.ornament) {
        this.ornament = ornaments[(ornaments.indexOf(this.ornament) + 1) % ornaments.length];
      } else {
        this.ornament = profile.ornament;
      }

      this.pattern = profile.pattern;
      this.tentacleStyle = profile.tentacle;

      // Grow visibly when first awakened from Tier 1!
      if (this.tier < 2) {
        this.tier = 2;
        this.mass = Math.pow(1.52, this.tier - 1);
        this.targetRadius = this._tierRadius(this.tier, scale);
      }

      this._rebuildBlisters();
      this._rebuildTentacles();
    }

    _rebuildBlisters() {
      const count = 4 + Math.min(5, this.tier + (this.awakened > 0 ? 1 : 0));
      this.blisters = [];
      for (let i = 0; i < count; i++) {
        const frac = count === 1 ? 0.5 : i / (count - 1);
        const angle = -Math.PI * 0.84 + frac * Math.PI * 0.68 + (Math.random() - 0.5) * 0.16;
        const dist = 0.22 + (i % 2 === 0 ? 0.30 : 0.14) + Math.random() * 0.12;
        const rx = 0.15 + Math.random() * 0.13;
        const ry = rx * (0.62 + Math.random() * 0.22);
        const histColor = this.colorHistory[i % this.colorHistory.length] || this.color;
        this.blisters.push({
          ox: Math.cos(angle) * dist,
          oy: Math.sin(angle) * dist - 0.10,
          rx: rx,
          ry: ry,
          rot: angle + Math.PI * 0.5,
          color: { h: histColor.h, s: histColor.s, l: Math.min(92, histColor.l + 5) }
        });
      }
    }

    _rebuildTentacles() {
      const baseCount = 4 + this.tier + (this.tentacleStyle === 'ribbonFrill' ? 2 : 0);
      const count = Math.min(9, baseCount);
      const segs = 7;
      this.tentacles = [];
      for (let i = 0; i < count; i++) {
        const frac = count === 1 ? 0.5 : i / (count - 1);
        const anchorX = (frac - 0.5) * 1.42;
        const lenScale = 0.85 + Math.sin(frac * Math.PI) * 0.5 + (Math.random() - 0.5) * 0.14;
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
          widthScale: 0.78 + Math.sin(frac * Math.PI) * 0.35,
          color: { h: histColor.h, s: histColor.s, l: histColor.l },
          pts: pts
        });
      }
    }

    setEmotion(emo, duration) {
      this.emotion = emo;
      this.emotionTimer = duration || 2.4;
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
      this.homeYNorm = Math.max(0.19, Math.min(0.78, this.y / Math.max(1, H)));
    }

    update(dt, fluid, world) {
      const W = world.width;
      const H = world.height;

      this.radius += (this.targetRadius - this.radius) * Math.min(1, dt * 6.5);
      if (this.birthPop > 0) this.birthPop = Math.max(0, this.birthPop - dt * 2.6);
      if (this.mergeCooldown > 0) this.mergeCooldown = Math.max(0, this.mergeCooldown - dt);
      if (this.playerTouchedTimer > 0) this.playerTouchedTimer = Math.max(0, this.playerTouchedTimer - dt);

      // Awakened jellies retain a permanent gentle luminous aura!
      const minGlow = this.awakened > 0 ? Math.min(0.72, 0.38 + this.awakened * 0.10) : 0;
      if (this.spinGlow > minGlow) {
        this.spinGlow = Math.max(minGlow, this.spinGlow - dt * 0.45);
      } else {
        this.spinGlow = minGlow;
      }

      if (this.pokeResetTimer > 0) {
        this.pokeResetTimer -= dt;
        if (this.pokeResetTimer <= 0) this.pokeCount = 0;
      }

      if (this.emotionTimer > 0) {
        this.emotionTimer -= dt;
        if (this.emotionTimer <= 0) {
          this.emotion = 'calm';
        }
      } else {
        this.idleTime += dt;
        if (this.idleTime > 15 + (this.id % 6) * 2 && this.emotion === 'calm' && Math.hypot(this.vx, this.vy) < 26) {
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
      const springK = 68 - (this.tier - 1) * 6;
      const springDamp = 6.0;
      const breathTarget = Math.sin(this.breathPhase) * 0.088;
      this.breathPhase += dt * this.breathSpeed;
      const force = (breathTarget - this.squash) * springK;
      this.squashVel = (this.squashVel + force * dt) * Math.exp(-springDamp * dt);
      this.squash = Math.max(-0.42, Math.min(0.45, this.squash + this.squashVel * dt));

      this.wobblePhase += dt * (6.8 - this.tier * 0.45);
      this.wobbleAmp = 0.045 + (this.wobbleAmp - 0.045) * Math.exp(-2.1 * dt);

      // Gentle rhythmic swimming pulse
      this.swimCooldown -= dt;
      if (this.swimCooldown <= 0 && !this.draggedBy) {
        this.swimCooldown = 2.8 + Math.random() * 3.4;
        const speedMul = this.emotion === 'sleepy' ? 0.25 : 0.85;
        const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.4;
        this.vx += Math.cos(angle) * 20 * speedMul;
        this.vy += Math.sin(angle) * 18 * speedMul;
        this.squashVel += 1.1 * speedMul;
      }

      const flow = fluid.sample(this.x, this.y);
      const fluidFollow = 1.55 / Math.sqrt(this.mass);

      if (!this.draggedBy) {
        this.vx += flow.vx * fluidFollow * dt;
        this.vy += flow.vy * fluidFollow * dt;

        // Very gentle buoyancy toward updated home neighborhood (so player moves persist!)
        if (this.homeXNorm !== null) {
          this.vx += (W * this.homeXNorm - this.x) * 0.045 * dt;
        }
        this.vy += (H * this.homeYNorm - this.y) * 0.065 * dt;

        const drag = Math.exp(-1.12 * dt);
        this.vx *= drag;
        this.vy *= drag;

        const spd = Math.hypot(this.vx, this.vy);
        if (spd > 420) {
          this.vx = (this.vx / spd) * 420;
          this.vy = (this.vy / spd) * 420;
        }

        this.x += this.vx * dt;
        this.y += this.vy * dt;

        // When carried strongly by a player wave, permanently update home neighborhood!
        if (this.playerTouchedTimer > 0 && spd > 22) {
          this.anchorHere(W, H);
        }

        this.stretchX *= Math.exp(-8 * dt);
        this.stretchY *= Math.exp(-8 * dt);
      } else {
        this.vx *= Math.exp(-4 * dt);
        this.vy *= Math.exp(-4 * dt);
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.anchorHere(W, H);
      }

      const padX = this.radius * 0.95 + 16;
      const topBound = H * 0.14 + this.radius * 0.65;
      const botBound = H * 0.84 - this.radius * 0.55;

      if (this.x < padX) {
        this.x = padX;
        this.vx = Math.abs(this.vx) * 0.65 + 10;
        this.impulseSquash(1.3, 0.1);
      } else if (this.x > W - padX) {
        this.x = W - padX;
        this.vx = -Math.abs(this.vx) * 0.65 - 10;
        this.impulseSquash(1.3, 0.1);
      }
      if (this.y < topBound) {
        this.y = topBound;
        this.vy = Math.abs(this.vy) * 0.55 + 10;
        this.impulseSquash(1.5, 0.12);
      } else if (this.y > botBound) {
        this.y = botBound;
        this.vy = -Math.abs(this.vy) * 0.55 - 12;
        this.impulseSquash(1.6, 0.12);
      }

      const targetTilt = Math.max(-0.48, Math.min(0.48, this.vx * 0.0042 + Math.sin(this.breathPhase * 0.7) * 0.07));
      const tiltForce = (targetTilt - this.tilt) * 28;
      this.tiltVel = (this.tiltVel + tiltForce * dt) * Math.exp(-5.5 * dt);
      this.tilt += this.tiltVel * dt;

      // Ribbon tentacle chain kinematics
      const cosT = Math.cos(this.tilt);
      const sinT = Math.sin(this.tilt);
      const scaleX = 1 + this.squash * 0.42;
      const scaleY = 1 - this.squash * 0.32;

      for (let i = 0; i < this.tentacles.length; i++) {
        const tent = this.tentacles[i];
        const pts = tent.pts;
        const ax = tent.anchorX * this.radius * 0.64 * scaleX;
        const ay = this.radius * 0.24 * scaleY;
        pts[0].x = this.x + ax * cosT - ay * sinT;
        pts[0].y = this.y + ax * sinT + ay * cosT;

        const segLen = this.radius * 0.26 * tent.lenScale;
        for (let s = 1; s < pts.length; s++) {
          const prev = pts[s - 1];
          const cur = pts[s];
          const tf = fluid.sample(cur.x, cur.y);
          const wave = Math.sin(this.breathPhase * 1.45 + tent.phase - s * 0.72) * (16 + s * 4);
          cur.x += (tf.vx * 0.55 + wave - this.vx * 0.12) * dt;
          cur.y += (tf.vy * 0.45 + 34 + s * 4) * dt;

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
    const mixed = mixColors(a.color, b.color, wA);
    const rel = colorRelation(a.color, b.color);

    const hist = [mixed];
    const pool = a.colorHistory.concat(b.colorHistory);
    for (let i = 0; i < pool.length && hist.length < 6; i++) {
      const c = pool[i];
      let dup = false;
      for (let j = 0; j < hist.length; j++) {
        if (hueDiff(c.h, hist[j].h) < 14) {
          dup = true;
          break;
        }
      }
      if (!dup) hist.push({ h: c.h, s: c.s, l: c.l });
    }
    if (hist.length < 2) {
      hist.push({ h: (mixed.h + 26) % 360, s: mixed.s, l: Math.min(88, mixed.l + 4) });
    }

    const maxTier = Math.max(a.tier, b.tier);
    const minTier = Math.min(a.tier, b.tier);
    let newTier = maxTier + 1;
    if (maxTier - minTier >= 2 && maxTier >= 3) {
      newTier = Math.min(5, maxTier + (Math.random() < 0.7 ? 1 : 0));
    }
    newTier = Math.min(5, newTier);

    let ornament = a.ornament !== 'none' ? a.ornament : b.ornament;
    let pattern = a.pattern !== 'dewdrops' ? a.pattern : b.pattern;
    let tentacleStyle = a.tentacleStyle !== 'classic' ? a.tentacleStyle : b.tentacleStyle;

    if (collisionType === 'bounce') {
      if (rel === 'same') ornament = 'starAntlers';
      else if (rel === 'contrast') ornament = 'horns';
      else ornament = 'bunnyEars';
      if (newTier >= 3) pattern = rel === 'contrast' ? 'auroraBands' : 'starGlitter';
    } else if (collisionType === 'spin') {
      ornament = newTier >= 4 ? 'auroraCrest' : 'flowerHalo';
      pattern = 'marble';
      tentacleStyle = 'glowTipped';
    } else if (collisionType === 'bigSwallow') {
      ornament = 'crown';
      pattern = 'heartCore';
      tentacleStyle = 'pearlTipped';
    } else {
      tentacleStyle = rel === 'same' ? 'pearlTipped' : 'ribbonFrill';
      pattern = rel === 'same' ? 'starGlitter' : (rel === 'contrast' ? 'auroraBands' : 'marble');
      if (newTier >= 4 && ornament === 'none') ornament = 'crown';
      else if (newTier >= 3 && ornament === 'none') ornament = 'flowerHalo';
    }

    const child = new JellyCreature({
      x: a.x * wA + b.x * (1 - wA),
      y: a.y * wA + b.y * (1 - wA),
      vx: (a.vx * a.mass + b.vx * b.mass) / totalMass,
      vy: (a.vy * a.mass + b.vy * b.mass) / totalMass - 18,
      tier: newTier,
      scale: scale,
      awakened: Math.min(5, Math.max(1, a.awakened + b.awakened + 1)),
      color: mixed,
      colorHistory: hist,
      ornament: ornament,
      pattern: pattern,
      tentacleStyle: tentacleStyle,
      mergeCount: a.mergeCount + b.mergeCount + 1,
      emotion: 'surprised',
      emotionTimer: 0.75,
      mergeCooldown: 1.05
    });

    child.impulseSquash(2.6, 0.24);
    child.spinGlow = collisionType === 'spin' ? 1.5 : 1.0;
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

  // Unlockable adorable storybook cast member: Glowing Baby Star-Manta / Pastel Sea-Turtle!
  class SeaSprite {
    constructor(x, y, kind, color) {
      this.x = x;
      this.y = y;
      this.kind = kind || 'manta'; // 'manta' | 'turtle'
      this.color = { h: color.h, s: Math.min(84, color.s + 6), l: color.l };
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

  class ElderReefMound {
    constructor() {
      this.growth = 0.40;
      this.targetGrowth = 0.40;
      this.pulse = 0;
      this.pulseVel = 0;
      this.tintLeft = { h: 318, s: 46, l: 82 };
      this.tintTop  = { h: 162, s: 42, l: 81 };
      this.tintLow  = { h: 176, s: 44, l: 78 };
      this.glow = 0.22;
      this.breathPhase = 0;
    }

    absorbColor(color, amount) {
      this.targetGrowth = Math.min(1.15, this.targetGrowth + (amount || 0.04));
      const pick = Math.random();
      if (pick < 0.34) this.tintLeft = mixColors(this.tintLeft, color, 0.58);
      else if (pick < 0.68) this.tintTop = mixColors(this.tintTop, color, 0.58);
      else this.tintLow = mixColors(this.tintLow, color, 0.58);
      this.glow = Math.min(1, this.glow + 0.22);
    }

    tapPulse(strength) {
      this.pulseVel += strength || 2.8;
      this.glow = Math.min(1, this.glow + 0.4);
    }

    update(dt) {
      this.breathPhase += dt * 0.95;
      this.growth += (this.targetGrowth - this.growth) * Math.min(1, dt * 1.2);
      const spring = -this.pulse * 38;
      this.pulseVel = (this.pulseVel + spring * dt) * Math.exp(-4.2 * dt);
      this.pulse += this.pulseVel * dt;
      this.glow = 0.22 + (this.glow - 0.22) * Math.exp(-0.4 * dt);
    }
  }

  JellySea.PALETTES = PALETTES;
  JellySea.ZONE_PROFILES = ZONE_PROFILES;
  JellySea.hsl = hsl;
  JellySea.mixColors = mixColors;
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
  JellySea.ElderReefMound = ElderReefMound;
})();

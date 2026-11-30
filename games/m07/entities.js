(function () {
  'use strict';

  const JellySea = (window.JellySea = window.JellySea || {});

  // Pastel watercolor palette directly inspired by assets/m07.jpg
  const PALETTES = [
    { name: 'rose',     h: 348, s: 66, l: 80 }, // Peach-rose pink
    { name: 'mint',     h: 150, s: 44, l: 79 }, // Seafoam mint
    { name: 'sky',      h: 204, s: 58, l: 78 }, // Periwinkle sky blue
    { name: 'lavender', h: 276, s: 48, l: 81 }, // Lilac lavender
    { name: 'gold',     h: 42,  s: 74, l: 81 }, // Sunlit butter-gold
    { name: 'peach',    h: 16,  s: 70, l: 80 }  // Warm coral-peach
  ];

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
    // Circular hue interpolation in vector space
    const a1 = (c1.h * Math.PI) / 180;
    const a2 = (c2.h * Math.PI) / 180;
    const x = Math.cos(a1) * w + Math.cos(a2) * w2;
    const y = Math.sin(a1) * w + Math.sin(a2) * w2;
    let h = (Math.atan2(y, x) * 180) / Math.PI;
    if (h < 0) h += 360;
    // If near-complementary (vector near 0), shift gracefully toward pearlescent lavender/gold
    if (Math.hypot(x, y) < 0.15) {
      h = ((c1.h + c2.h) * 0.5 + 45) % 360;
    }
    const s = Math.max(40, Math.min(78, c1.s * w + c2.s * w2 + 4));
    const l = Math.max(73, Math.min(85, c1.l * w + c2.l * w2));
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
      this.vx = opts.vx || (Math.random() - 0.5) * 18;
      this.vy = opts.vy || (Math.random() - 0.5) * 12;
      this.tier = opts.tier || 1; // 1..5
      this.mass = Math.pow(1.55, this.tier - 1);
      this.radius = this._tierRadius(this.tier, opts.scale || 1);
      this.targetRadius = this.radius;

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
      this.spinGlow = 0;

      // Soft-body elastic physics
      this.squash = 0; // positive = wide/flat, negative = tall/stretched
      this.squashVel = 0;
      this.wobblePhase = Math.random() * Math.PI * 2;
      this.wobbleAmp = 0.06;
      this.tilt = 0;
      this.tiltVel = 0;
      this.breathPhase = Math.random() * Math.PI * 2;
      this.breathSpeed = 1.45 - (this.tier - 1) * 0.14 + Math.random() * 0.25;
      this.swimCooldown = 1.2 + Math.random() * 2.5;

      // Emotion & expression state
      this.emotion = opts.emotion || 'calm'; // calm, curious, surprised, happy, dizzy, pouty, sleepy
      this.emotionTimer = opts.emotionTimer || 0;
      this.blinkTimer = 2 + Math.random() * 4;
      this.blinkPhase = 0;
      this.lookX = 0;
      this.lookY = 0;
      this.idleTime = Math.random() * 8;
      this.pokeCount = 0;
      this.pokeResetTimer = 0;
      this.lastTapTime = 0;
      this.mergeCooldown = opts.mergeCooldown || 0.4;
      this.draggedBy = null;
      this.stretchX = 0;
      this.stretchY = 0;
      this.birthPop = 1; // juicy pop-in animation

      // Preferred floating depth
      this.homeYNorm = opts.homeYNorm || (0.24 + Math.random() * 0.46);
      this.elderSide = this.tier >= 4 ? 0.62 + Math.random() * 0.2 : null;

      // Build organic dewdrop blisters on the jelly cap (matching assets/m07.jpg)
      this.blisters = [];
      this._rebuildBlisters();

      // Build Verlet-style trailing wavy ribbon tentacles
      this.tentacles = [];
      this._rebuildTentacles();
    }

    _tierRadius(tier, scale) {
      const table = [0, 23, 33, 44, 57, 72];
      return (table[Math.max(1, Math.min(5, tier))] || 30) * scale;
    }

    updateScale(scale) {
      this.targetRadius = this._tierRadius(this.tier, scale);
    }

    _rebuildBlisters() {
      const count = 4 + Math.min(5, this.tier + (this.mergeCount > 0 ? 1 : 0));
      this.blisters = [];
      for (let i = 0; i < count; i++) {
        // Place across dome upper surface
        const frac = count === 1 ? 0.5 : i / (count - 1);
        const angle = -Math.PI * 0.84 + frac * Math.PI * 0.68 + (Math.random() - 0.5) * 0.18;
        const dist = 0.24 + (i % 2 === 0 ? 0.34 : 0.16) + Math.random() * 0.14;
        const rx = 0.15 + Math.random() * 0.14;
        const ry = rx * (0.62 + Math.random() * 0.24);
        const histColor = this.colorHistory[i % this.colorHistory.length] || this.color;
        this.blisters.push({
          ox: Math.cos(angle) * dist,
          oy: Math.sin(angle) * dist - 0.12,
          rx: rx,
          ry: ry,
          rot: angle + Math.PI * 0.5,
          color: { h: histColor.h, s: histColor.s, l: Math.min(92, histColor.l + 6) }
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
        const lenScale = 0.85 + Math.sin(frac * Math.PI) * 0.5 + (Math.random() - 0.5) * 0.15;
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
      this.emotionTimer = duration || 2.2;
      if (emo !== 'sleepy') {
        this.idleTime = 0;
      }
    }

    impulseSquash(amount, wobble) {
      this.squashVel += amount;
      this.wobbleAmp = Math.min(0.32, this.wobbleAmp + (wobble || 0.14));
    }

    update(dt, fluid, world) {
      const W = world.width;
      const H = world.height;

      // Smooth radius growth on merge/pop-in
      this.radius += (this.targetRadius - this.radius) * Math.min(1, dt * 6);
      if (this.birthPop > 0) {
        this.birthPop = Math.max(0, this.birthPop - dt * 2.8);
      }
      if (this.mergeCooldown > 0) this.mergeCooldown = Math.max(0, this.mergeCooldown - dt);
      if (this.spinGlow > 0) this.spinGlow = Math.max(0, this.spinGlow - dt * 0.6);

      if (this.pokeResetTimer > 0) {
        this.pokeResetTimer -= dt;
        if (this.pokeResetTimer <= 0) this.pokeCount = 0;
      }

      // Emotion timer & natural sleepiness on calm idle
      if (this.emotionTimer > 0) {
        this.emotionTimer -= dt;
        if (this.emotionTimer <= 0) {
          this.emotion = 'calm';
        }
      } else {
        this.idleTime += dt;
        if (this.idleTime > 16 + (this.id % 7) * 2 && this.emotion === 'calm' && Math.hypot(this.vx, this.vy) < 28) {
          this.emotion = 'sleepy';
        }
      }

      // Natural eye blinking
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        this.blinkPhase = 1;
        this.blinkTimer = 2.6 + Math.random() * 4.2;
      }
      if (this.blinkPhase > 0) {
        this.blinkPhase = Math.max(0, this.blinkPhase - dt * 6.5);
      }

      // Elastic squash-and-stretch spring oscillator (damped jelly jiggle)
      const springK = 68 - (this.tier - 1) * 6;
      const springDamp = 6.2;
      const breathTarget = Math.sin(this.breathPhase) * 0.085;
      this.breathPhase += dt * this.breathSpeed;
      const force = (breathTarget - this.squash) * springK;
      this.squashVel = (this.squashVel + force * dt) * Math.exp(-springDamp * dt);
      this.squash = Math.max(-0.42, Math.min(0.45, this.squash + this.squashVel * dt));

      // Radial wobble decay
      this.wobblePhase += dt * (6.8 - this.tier * 0.45);
      this.wobbleAmp = 0.045 + (this.wobbleAmp - 0.045) * Math.exp(-2.1 * dt);

      // Gentle rhythmic swimming pulse when calm/happy
      this.swimCooldown -= dt;
      if (this.swimCooldown <= 0 && !this.draggedBy) {
        this.swimCooldown = 2.6 + Math.random() * 3.4;
        const speedMul = this.emotion === 'sleepy' ? 0.3 : 1.0;
        const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.4;
        this.vx += Math.cos(angle) * 24 * speedMul;
        this.vy += Math.sin(angle) * 22 * speedMul;
        this.squashVel += 1.15 * speedMul;
      }

      // Sample fluid current
      const flow = fluid.sample(this.x, this.y);
      const fluidFollow = 1.45 / Math.sqrt(this.mass);

      if (!this.draggedBy) {
        this.vx += flow.vx * fluidFollow * dt;
        this.vy += flow.vy * fluidFollow * dt;

        // Soft buoyancy toward home depth band
        const targetY = H * this.homeYNorm;
        this.vy += (targetY - this.y) * 0.14 * dt;

        // Sea Elders gently gravitate toward the scenic mid-right basin
        if (this.tier >= 4 && this.elderSide) {
          this.vx += (W * this.elderSide - this.x) * 0.05 * dt;
        }

        // Gentle drag
        const drag = Math.exp(-1.15 * dt);
        this.vx *= drag;
        this.vy *= drag;

        // Clamp max speed
        const spd = Math.hypot(this.vx, this.vy);
        if (spd > 380) {
          this.vx = (this.vx / spd) * 380;
          this.vy = (this.vy / spd) * 380;
        }

        this.x += this.vx * dt;
        this.y += this.vy * dt;

        this.stretchX *= Math.exp(-8 * dt);
        this.stretchY *= Math.exp(-8 * dt);
      } else {
        // Elastic stretch toward finger!
        this.vx *= Math.exp(-4 * dt);
        this.vy *= Math.exp(-4 * dt);
        this.x += this.vx * dt;
        this.y += this.vy * dt;
      }

      // Soft bouncing bounds keeping jellies framed beautifully inside the ocean
      const padX = this.radius * 0.95 + 14;
      const topBound = H * 0.14 + this.radius * 0.65;
      const botBound = H * 0.84 - this.radius * 0.55;

      if (this.x < padX) {
        this.x = padX;
        this.vx = Math.abs(this.vx) * 0.65 + 12;
        this.impulseSquash(1.4, 0.1);
      } else if (this.x > W - padX) {
        this.x = W - padX;
        this.vx = -Math.abs(this.vx) * 0.65 - 12;
        this.impulseSquash(1.4, 0.1);
      }
      if (this.y < topBound) {
        this.y = topBound;
        this.vy = Math.abs(this.vy) * 0.55 + 10;
        this.impulseSquash(1.6, 0.12);
      } else if (this.y > botBound) {
        this.y = botBound;
        this.vy = -Math.abs(this.vy) * 0.55 - 14;
        this.impulseSquash(1.8, 0.12);
      }

      // Tilt toward horizontal motion + gentle sway
      const targetTilt = Math.max(-0.48, Math.min(0.48, this.vx * 0.0042 + Math.sin(this.breathPhase * 0.7) * 0.07));
      const tiltForce = (targetTilt - this.tilt) * 28;
      this.tiltVel = (this.tiltVel + tiltForce * dt) * Math.exp(-5.5 * dt);
      this.tilt += this.tiltVel * dt;

      // Update ribbon tentacle chain kinematics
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
          // Tentacles drift downward + trail fluid + gentle sine ribbon wave
          cur.x += (tf.vx * 0.55 + wave - this.vx * 0.12) * dt;
          cur.y += (tf.vy * 0.45 + 34 + s * 4) * dt;

          // Distance constraint to keep graceful length
          const dx = cur.x - prev.x;
          const dy = cur.y - prev.y;
          const d = Math.hypot(dx, dy) || 0.001;
          cur.x = prev.x + (dx / d) * segLen;
          cur.y = prev.y + (dy / d) * segLen;
        }
      }

      // Sleepy bubble emission
      if (this.emotion === 'sleepy' && Math.random() < dt * 0.65) {
        world.spawnBubble(this.x + this.radius * 0.35, this.y - this.radius * 0.45, 3 + Math.random() * 3.5, this.color);
      }
    }
  }

  // Combinatorial merge resolver: target x collision style x size x color relationship!
  function createMergedJelly(a, b, collisionType, scale) {
    const totalMass = a.mass + b.mass;
    const wA = a.mass / totalMass;
    const mixed = mixColors(a.color, b.color, wA);
    const rel = colorRelation(a.color, b.color);

    // Combine color lineage history (preserving distinct ancestor hues!)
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
      hist.push({ h: (mixed.h + 22) % 360, s: mixed.s, l: Math.min(88, mixed.l + 4) });
    }

    const maxTier = Math.max(a.tier, b.tier);
    const minTier = Math.min(a.tier, b.tier);
    let newTier = maxTier + 1;
    if (maxTier - minTier >= 2 && maxTier >= 3) {
      // Big hugs tiny: stays same tier if already giant, or grows +1 up to 5
      newTier = Math.min(5, maxTier + (Math.random() < 0.65 ? 1 : 0));
    }
    newTier = Math.min(5, newTier);

    // Choose traits deterministically + rich combinatorial branching!
    let ornament = a.ornament !== 'none' ? a.ornament : b.ornament;
    let pattern = a.pattern !== 'dewdrops' ? a.pattern : b.pattern;
    let tentacleStyle = a.tentacleStyle !== 'classic' ? a.tentacleStyle : b.tentacleStyle;

    if (collisionType === 'bounce') {
      // Energetic bounce merge -> sprouts horns, antlers, or bunny ears depending on color relationship!
      if (rel === 'same') ornament = 'starAntlers';
      else if (rel === 'contrast') ornament = 'horns';
      else ornament = 'bunnyEars';
      if (newTier >= 3) pattern = rel === 'contrast' ? 'auroraBands' : 'starGlitter';
    } else if (collisionType === 'spin') {
      // Whirlpool spin merge -> luminous flower halo or aurora crest + glow tentacles!
      ornament = newTier >= 4 ? 'auroraCrest' : 'flowerHalo';
      pattern = 'marble';
      tentacleStyle = 'glowTipped';
    } else if (collisionType === 'bigSwallow') {
      // Big hugs small -> royal pearl crown + glowing heart core!
      ornament = 'crown';
      pattern = 'heartCore';
      tentacleStyle = 'pearlTipped';
    } else {
      // Gentle current merge -> extra flowing ribbon frills & watercolor marble!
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
    child.spinGlow = collisionType === 'spin' ? 1.5 : 0.85;
    return child;
  }

  // Cute schooling pastel ribbon fish (Permanent Ocean Residents!)
  class RibbonFish {
    constructor(x, y, color, idx) {
      this.x = x;
      this.y = y;
      this.vx = (Math.random() > 0.5 ? 1 : -1) * (25 + Math.random() * 25);
      this.vy = (Math.random() - 0.5) * 12;
      this.color = color;
      this.size = 9 + Math.random() * 5;
      this.phase = Math.random() * Math.PI * 2;
      this.idx = idx;
      this.mood = 'swim'; // swim, celebrate, shy, excited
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
        // Orbit playfully around newly merged big jelly!
        const angle = Math.atan2(this.y - this.celebrateTarget.y, this.x - this.celebrateTarget.x) + dt * 2.2;
        const orbitR = this.celebrateTarget.radius + 32 + (this.idx % 3) * 16;
        const tx = this.celebrateTarget.x + Math.cos(angle) * orbitR;
        const ty = this.celebrateTarget.y + Math.sin(angle) * orbitR * 0.78;
        this.vx += (tx - this.x) * 3.4 * dt;
        this.vy += (ty - this.y) * 3.4 * dt;
      } else if (this.mood === 'shy' && this.hideTarget) {
        // Dart behind nearest seaweed & peek out
        const dx = this.hideTarget.x - this.x;
        const dy = this.hideTarget.y - this.y;
        this.vx += dx * 2.8 * dt;
        this.vy += dy * 2.8 * dt;
      } else {
        // Gentle schooling with neighbors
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
        // Subtle autonomous wandering
        this.vx += Math.cos(world.time * 0.45 + this.idx * 1.3) * 18 * dt;
        this.vy += Math.sin(world.time * 0.62 + this.idx * 1.9) * 14 * dt;
      }

      // React enthusiastically to user water waves
      const fMag = Math.hypot(flow.vx, flow.vy);
      if (fMag > 55 && this.mood !== 'shy') {
        this.mood = 'excited';
        this.moodTimer = Math.max(this.moodTimer, 1.2);
      }
      this.vx += flow.vx * 1.15 * dt;
      this.vy += flow.vy * 1.15 * dt;

      // Keep lively speed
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

      // Soft screen wrap / turn back
      if (this.x < 24) this.vx += 140 * dt;
      if (this.x > W - 24) this.vx -= 140 * dt;
      if (this.y < H * 0.18) this.vy += 120 * dt;
      if (this.y > H * 0.80) this.vy -= 120 * dt;
    }
  }

  // Adorable permanent seabed/midwater resident: Pastel Dumbo Sea-Bunny!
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
      this.emotion = 'calm'; // calm, happy, shy, surprised, eating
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

      // Look for nearby falling jelly droplets to chase & nibble!
      let targetX = W * this.nx + Math.sin(world.time * 0.4 + this.nx * 5) * W * 0.06;
      let targetY = H * this.ny + Math.cos(world.time * 0.55 + this.nx * 4) * H * 0.03;

      let chased = null;
      let bestDist = 150;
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
          // Nibbled a jelly droplet! Tint ears & jump happily!
          this.earColor = mixColors(this.earColor, chased.color, 0.45);
          this.emotion = 'happy';
          this.emotionTimer = 2.4;
          this.hop = 1;
          world.spawnSparkleBurst(this.x, this.y - 12, chased.color, 4);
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

  // Periodic gentle distant Whale visitor
  class WhaleVisitor {
    constructor(width, height) {
      this.active = false;
      this.x = -300;
      this.y = height * 0.34;
      this.dir = 1;
      this.speed = 34;
      this.scale = 1;
      this.phase = 0;
      this.cooldown = 16; // First whale appears fairly soon so world feels eventful!
    }

    trigger(width, height) {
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

      // Gently stir the deep water & drop golden plankton stars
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

  // Dissolving liquid jelly droplets (liquid/melt trace mechanic!)
  class JellyDroplet {
    constructor(x, y, vx, vy, color, radius) {
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;
      this.color = { h: color.h, s: color.s, l: color.l };
      this.r = radius || (4.5 + Math.random() * 4.5);
      this.life = 0;
      this.maxLife = 3.2 + Math.random() * 2.5;
      this.dissolveRate = 0.08 + Math.random() * 0.08;
      this.trailTimer = 0;
    }

    update(dt, fluid, world) {
      this.life += dt;
      const f = fluid.sample(this.x, this.y);
      this.vx += f.vx * 0.65 * dt;
      this.vy += (f.vy * 0.55 + 24) * dt; // Gently drips downward through water
      this.vx *= Math.exp(-1.2 * dt);
      this.vy *= Math.exp(-0.9 * dt);
      this.x += this.vx * dt;
      this.y += this.vy * dt;

      // Slowly melt & shed watercolor dye plumes along its path
      this.trailTimer += dt;
      if (this.trailTimer > 0.55) {
        this.trailTimer = 0;
        fluid.addDyePlume(this.x, this.y, this.color, this.r * 2.2, this.vx * 0.2, this.vy * 0.2);
      }

      // Hit seabed hills -> soak in, stain seabed, nourish coral garden!
      const floorY = world.getSeabedY(this.x);
      if (this.y >= floorY) {
        fluid.addSeabedStain(this.x / world.width, Math.min(0.95, this.y / world.height), this.color, 0.065);
        fluid.addDyePlume(this.x, floorY, this.color, this.r * 3.4, 0, -4);
        world.nourishGarden(this.x, floorY, this.color, 1);
        return false;
      }

      this.r = Math.max(1.2, this.r - this.dissolveRate * dt * 6);
      if (this.life >= this.maxLife) {
        fluid.addDyePlume(this.x, this.y, this.color, this.r * 3.2, this.vx * 0.2, this.vy * 0.2);
        return false;
      }
      return true;
    }
  }

  // Buoyant translucent bubble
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

      // Pop gently at sunlit water surface canopy
      if (this.y < world.height * 0.11 || this.life >= this.maxLife) {
        if (this.r > 8) {
          world.spawnSparkle(this.x, Math.max(world.height * 0.09, this.y), 46);
        }
        return false;
      }
      return true;
    }
  }

  // Swaying Seaweed / Coral flora anchored to the jelly hills
  class FloraPatch {
    constructor(opts) {
      this.nx = opts.nx;
      this.ny = opts.ny;
      this.kind = opts.kind; // 'kelp' | 'coral' | 'anemone'
      this.hue = opts.hue;
      this.sat = opts.sat || 44;
      this.light = opts.light || 74;
      this.baseHeight = opts.height || 0.14;
      this.growth = opts.growth !== undefined ? opts.growth : 0.45; // Grows as player nourishes seabed!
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
      this.growth += (this.targetGrowth - this.growth) * Math.min(1, dt * 1.4);
      if (this.glow > 0) this.glow = Math.max(0, this.glow - dt * 1.2);

      const flow = fluid.sample(x, y - this.baseHeight * world.height * 0.5);
      const targetSway = Math.max(-0.85, Math.min(0.85, flow.vx * 0.008 + Math.sin(world.time * 1.15 + this.phase) * 0.14));
      const f = (targetSway - this.sway) * 18;
      this.swayVel = (this.swayVel + f * dt) * Math.exp(-3.4 * dt);
      this.sway += this.swayVel * dt;
    }

    poke(impulse, world) {
      this.swayVel += impulse;
      this.glow = 1;
      this.targetGrowth = Math.min(1.25, this.targetGrowth + 0.06);
      world.audio.playFloraChime(this.chimeIdx);
    }
  }

  // Iconic right-side Elder Jelly Reef Mound (from assets/m07.jpg)
  class ElderReefMound {
    constructor() {
      this.growth = 0.42; // Starts modestly budded, blooms into concept art glory as you play!
      this.targetGrowth = 0.42;
      this.pulse = 0;
      this.pulseVel = 0;
      this.tintLeft = { h: 318, s: 46, l: 82 };  // Pastel lavender-pink dome
      this.tintTop  = { h: 162, s: 42, l: 81 };  // Giant mint-aqua crown dome
      this.tintLow  = { h: 176, s: 44, l: 78 };  // Lower seafoam dome
      this.glow = 0.25;
      this.breathPhase = 0;
    }

    absorbColor(color, amount) {
      this.targetGrowth = Math.min(1.12, this.targetGrowth + (amount || 0.03));
      const pick = Math.random();
      if (pick < 0.34) this.tintLeft = mixColors(this.tintLeft, color, 0.78);
      else if (pick < 0.68) this.tintTop = mixColors(this.tintTop, color, 0.78);
      else this.tintLow = mixColors(this.tintLow, color, 0.78);
      this.glow = Math.min(1, this.glow + 0.16);
    }

    tapPulse(strength) {
      this.pulseVel += strength || 2.8;
      this.glow = Math.min(1, this.glow + 0.35);
    }

    update(dt) {
      this.breathPhase += dt * 0.95;
      this.growth += (this.targetGrowth - this.growth) * Math.min(1, dt * 0.9);
      const spring = -this.pulse * 38;
      this.pulseVel = (this.pulseVel + spring * dt) * Math.exp(-4.2 * dt);
      this.pulse += this.pulseVel * dt;
      this.glow = 0.22 + (this.glow - 0.22) * Math.exp(-0.45 * dt);
    }
  }

  JellySea.PALETTES = PALETTES;
  JellySea.hsl = hsl;
  JellySea.mixColors = mixColors;
  JellySea.hueDiff = hueDiff;
  JellySea.colorRelation = colorRelation;
  JellySea.JellyCreature = JellyCreature;
  JellySea.createMergedJelly = createMergedJelly;
  JellySea.RibbonFish = RibbonFish;
  JellySea.SeaBunny = SeaBunny;
  JellySea.WhaleVisitor = WhaleVisitor;
  JellySea.JellyDroplet = JellyDroplet;
  JellySea.Bubble = Bubble;
  JellySea.FloraPatch = FloraPatch;
  JellySea.ElderReefMound = ElderReefMound;
})();

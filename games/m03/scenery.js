(function () {
  'use strict';

  const Onsen = (window.Onsen = window.Onsen || {});

  const INK = '#3b2b25';
  const INK_SOFT = 'rgba(59, 43, 37, 0.72)';

  // Deterministic PRNG for organic hand-drawn rocks, leaves, moss, paper grain
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerpColor(c1, c2, t) {
    const r = Math.round(lerp(c1[0], c2[0], t));
    const g = Math.round(lerp(c1[1], c2[1], t));
    const b = Math.round(lerp(c1[2], c2[2], t));
    return `rgb(${r},${g},${b})`;
  }

  // Draw an organic storybook inked rock with moss & watercolor highlight
  function drawRock(ctx, x, y, rx, ry, rot, baseColor, shadeColor, mossAmt = 0.5, seed = 1) {
    const rand = mulberry32(seed);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    // Organic lumpy silhouette (10 points)
    const pts = [];
    const n = 10;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const radMod = 0.88 + rand() * 0.24;
      const flatBottom = Math.sin(a) > 0.3 ? 0.88 : 1.0;
      pts.push({
        x: Math.cos(a) * rx * radMod,
        y: Math.sin(a) * ry * radMod * flatBottom,
      });
    }

    function trace() {
      ctx.beginPath();
      const s0x = (pts[n - 1].x + pts[0].x) * 0.5;
      const s0y = (pts[n - 1].y + pts[0].y) * 0.5;
      ctx.moveTo(s0x, s0y);
      for (let i = 0; i < n; i++) {
        const c = pts[i];
        const nx = pts[(i + 1) % n];
        ctx.quadraticCurveTo(c.x, c.y, (c.x + nx.x) * 0.5, (c.y + nx.y) * 0.5);
      }
      ctx.closePath();
    }

    // Drop shadow
    ctx.save();
    ctx.translate(2, 5);
    trace();
    ctx.fillStyle = 'rgba(35, 28, 34, 0.24)';
    ctx.fill();
    ctx.restore();

    // Base rock fill with soft directional watercolor gradient
    trace();
    const grad = ctx.createLinearGradient(-rx * 0.5, -ry, rx * 0.5, ry);
    grad.addColorStop(0, baseColor);
    grad.addColorStop(1, shadeColor);
    ctx.fillStyle = grad;
    ctx.fill();

    // Clip interior for watercolor mottling, highlight, cracks, moss
    ctx.save();
    trace();
    ctx.clip();

    // Warm sunlit upper-left rim
    ctx.fillStyle = 'rgba(255, 240, 212, 0.28)';
    ctx.beginPath();
    ctx.ellipse(-rx * 0.25, -ry * 0.45, rx * 0.65, ry * 0.4, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Subtle darker shadow at bottom
    ctx.fillStyle = 'rgba(42, 34, 46, 0.22)';
    ctx.beginPath();
    ctx.ellipse(rx * 0.1, ry * 0.62, rx * 0.9, ry * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lush watercolor moss cap
    if (mossAmt > 0.08) {
      ctx.fillStyle = '#7b9448';
      ctx.beginPath();
      ctx.ellipse(-rx * 0.12, -ry * 0.48, rx * (0.45 + mossAmt * 0.35), ry * (0.3 + mossAmt * 0.22), -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9bb35a';
      ctx.beginPath();
      ctx.ellipse(-rx * 0.22, -ry * 0.58, rx * (0.28 + mossAmt * 0.2), ry * (0.18 + mossAmt * 0.14), -0.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle ink texture crack
    ctx.strokeStyle = 'rgba(59, 43, 37, 0.35)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.2, -ry * 0.05);
    ctx.quadraticCurveTo(rx * 0.05, ry * 0.12, rx * 0.34, ry * 0.02);
    ctx.stroke();

    ctx.restore();

    // Warm sepia-ink contour
    trace();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.restore();
  }

  // Draw cute storybook mushroom
  function drawMushroom(ctx, x, y, scale = 1, capColor = '#c8834b', tilt = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(scale, scale);

    // Stem
    ctx.fillStyle = '#f2e6cf';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.quadraticCurveTo(-6, -12, -4, -18);
    ctx.lineTo(4, -18);
    ctx.quadraticCurveTo(6, -12, 5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cap
    ctx.fillStyle = capColor;
    ctx.beginPath();
    ctx.ellipse(0, -18, 14, 9.5, 0, Math.PI, Math.PI * 2);
    ctx.quadraticCurveTo(14, -13, 0, -14);
    ctx.quadraticCurveTo(-14, -13, -14, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Spots
    ctx.fillStyle = 'rgba(255, 246, 228, 0.85)';
    ctx.beginPath();
    ctx.ellipse(-5, -21, 2.5, 1.8, -0.2, 0, Math.PI * 2);
    ctx.ellipse(4, -22, 2.2, 1.6, 0.2, 0, Math.PI * 2);
    ctx.ellipse(0.5, -17.5, 1.8, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Draw lush storybook fern frond
  function drawFern(ctx, x, y, len, angle, color = '#52783e', sway = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + sway);
    ctx.strokeStyle = INK_SOFT;
    ctx.lineWidth = 1.6;

    // Central stem
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -len * 0.14, len, -len * 0.04);
    ctx.stroke();

    // Leaflets
    const pairs = 9;
    for (let i = 1; i <= pairs; i++) {
      const t = i / (pairs + 1);
      const px = t * len;
      const py = -Math.sin(t * Math.PI) * len * 0.09;
      const w = (1 - Math.abs(t - 0.35) * 1.15) * len * 0.19;
      if (w < 3) continue;

      ctx.fillStyle = i % 2 === 0 ? color : '#6c924b';
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(px, py + dir * w * 0.55, w * 0.32, w * 0.62, dir * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(46, 36, 28, 0.55)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Draw small wildflower cluster
  function drawFlower(ctx, x, y, r, petalColor, centerColor = '#f4c855') {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = petalColor;
    ctx.strokeStyle = INK_SOFT;
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, r * 0.55, r * 0.36, a, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = centerColor;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Draw autumn maple/oak leaf
  function drawAutumnLeaf(ctx, x, y, size, rot, color = '#df7435') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-size, 0);
    ctx.quadraticCurveTo(-size * 0.35, -size * 0.65, size * 0.15, -size * 0.42);
    ctx.lineTo(size * 0.32, -size * 0.62);
    ctx.quadraticCurveTo(size * 0.68, -size * 0.25, size, 0);
    ctx.quadraticCurveTo(size * 0.68, size * 0.25, size * 0.32, size * 0.62);
    ctx.lineTo(size * 0.15, size * 0.42);
    ctx.quadraticCurveTo(-size * 0.35, size * 0.65, -size, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Central vein
    ctx.beginPath();
    ctx.moveTo(-size * 1.12, 0);
    ctx.lineTo(size * 0.78, 0);
    ctx.strokeStyle = 'rgba(59, 43, 37, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();
  }

  Onsen.drawAutumnLeaf = drawAutumnLeaf;
  Onsen.drawFlower = drawFlower;

  class Scenery {
    constructor() {
      // Interactive hanging paper lanterns (matches assets/m03.jpg positions!)
      this.lanterns = [
        { x: 148, y: 126, cordLen: 30, size: 1.08, angle: 0, vel: 0, glowBoost: 0 },
        { x: 682, y: 74,  cordLen: 22, size: 0.72, angle: 0.05, vel: 0, glowBoost: 0 },
        { x: 806, y: 52,  cordLen: 24, size: 0.84, angle: -0.04, vel: 0, glowBoost: 0 },
      ];

      // Bamboo water spout (shishi-odoshi) on back-left mossy rim
      this.spout = {
        x: 242,
        y: 296,
        tilt: 0.12,       // resting tilt upward slightly; tips down to 0.58 when pouring
        fill: 0.2,        // auto-fills slowly over ~18s, or instant tip when tapped
        pouring: 0,
        streamAlpha: 0.45,
      };

      // Tree canopy shake when tapped
      this.treeShake = 0;

      // Persistent guest towels stacked on the wooden bathhouse rack!
      this.rackTowels = [];

      // Persistent spilled bath-salt sparkles on the foreground right stones
      this.spilledGrains = [];

      // 5 wooden bath-salt mugs on the right foreground rock terrace (directly inspired by assets/m03.jpg!)
      // Ordered from left-front to right-back/edge with roomy tap/drag spacing
      this.mugs = [
        { pigmentIdx: 4, x: 672, y: 716, scale: 0.88, bounce: 0, scoopOut: false }, // Mint
        { pigmentIdx: 3, x: 774, y: 696, scale: 1.00, bounce: 0, scoopOut: false }, // Purple (matches front mug)
        { pigmentIdx: 1, x: 878, y: 666, scale: 0.96, bounce: 0, scoopOut: false }, // Yellow (matches mid mug)
        { pigmentIdx: 0, x: 980, y: 634, scale: 0.92, bounce: 0, scoopOut: false }, // Pink (matches back mug)
        { pigmentIdx: 2, x: 1080, y: 672, scale: 0.90, bounce: 0, scoopOut: false }, // Sky Blue (fizzy!)
      ];
      this._seedInitialSpills();

      // Bottom-left natural interactive props
      this.petalBasket = { x: 132, y: 650, r: 44, bounce: 0 };
      this.duckyHome   = { x: 244, y: 698, r: 34 };
      this.bubbleGourd = { x: 348, y: 714, r: 38, bounce: 0 };
      this.towelTray   = { x: 452, y: 722, r: 40, bounce: 0 };

      // Build procedural watercolor paper texture once
      this.paperCanvas = this._createPaperTexture();
      // Pre-render rocky rim data
      this._initRimRocks();
    }

    _seedInitialSpills() {
      const rand = mulberry32(421);
      // Scatter delicate sparkling bath salt grains around the wooden mugs just like assets/m03.jpg
      for (const m of this.mugs) {
        const pig = Onsen.PIGMENTS[m.pigmentIdx];
        for (let k = 0; k < 16; k++) {
          const ang = rand() * Math.PI * 2;
          const dist = 26 + rand() * 32;
          this.spilledGrains.push({
            x: m.x + Math.cos(ang) * dist,
            y: m.y + 18 + Math.sin(ang) * dist * 0.45,
            r: 1.6 + rand() * 2.1,
            color: k % 3 === 0 ? pig.light : `rgb(${pig.r},${pig.g},${pig.b})`,
          });
        }
      }
    }

    addSpillGrain(x, y, pigmentIdx) {
      if (this.spilledGrains.length > 260) this.spilledGrains.shift();
      const pig = Onsen.PIGMENTS[pigmentIdx];
      this.spilledGrains.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 10,
        r: 1.8 + Math.random() * 2.2,
        color: Math.random() < 0.35 ? pig.light : `rgb(${pig.r},${pig.g},${pig.b})`,
      });
    }

    addRackTowel(rgb) {
      if (this.rackTowels.length >= 14) {
        this.rackTowels.shift();
      }
      this.rackTowels.push({
        r: Math.round(rgb.r),
        g: Math.round(rgb.g),
        b: Math.round(rgb.b),
        pop: 1,
      });
    }

    _createPaperTexture() {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const g = c.getContext('2d');
      const img = g.createImageData(256, 256);
      const rand = mulberry32(9973);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = 236 + Math.floor((rand() - 0.5) * 26);
        img.data[i] = Math.min(255, v + 4);
        img.data[i + 1] = Math.min(255, v + 1);
        img.data[i + 2] = Math.max(0, v - 5);
        img.data[i + 3] = 26;
      }
      g.putImageData(img, 0, 0);
      return c;
    }

    _initRimRocks() {
      this.backRocks = [
        { x: 145, y: 372, rx: 46, ry: 26, rot: -0.35, c1: '#a29b92', c2: '#6e6865', moss: 0.65, seed: 11 },
        { x: 205, y: 332, rx: 52, ry: 28, rot: -0.22, c1: '#9b948b', c2: '#67615e', moss: 0.72, seed: 12 },
        { x: 290, y: 304, rx: 50, ry: 25, rot: -0.1,  c1: '#ab9f93', c2: '#736a64', moss: 0.45, seed: 13 },
        { x: 382, y: 294, rx: 48, ry: 24, rot: 0.04,  c1: '#a0988d', c2: '#6b645e', moss: 0.55, seed: 14 },
        { x: 472, y: 288, rx: 54, ry: 26, rot: -0.04, c1: '#958e86', c2: '#625d59', moss: 0.68, seed: 15 },
        { x: 568, y: 290, rx: 50, ry: 24, rot: 0.06,  c1: '#a89f94', c2: '#6f6963', moss: 0.35, seed: 16 },
        { x: 660, y: 296, rx: 48, ry: 24, rot: 0.1,   c1: '#9c938a', c2: '#68615d', moss: 0.5,  seed: 17 },
        { x: 752, y: 306, rx: 52, ry: 26, rot: 0.14,  c1: '#a49b90', c2: '#6c6560', moss: 0.42, seed: 18 },
        { x: 846, y: 322, rx: 54, ry: 26, rot: 0.2,   c1: '#999289', c2: '#66605c', moss: 0.62, seed: 19 },
        { x: 942, y: 350, rx: 54, ry: 28, rot: 0.28,  c1: '#a49c91', c2: '#6d6661', moss: 0.58, seed: 20 },
        { x: 1034, y: 388, rx: 56, ry: 30, rot: 0.35, c1: '#9a938b', c2: '#66605d', moss: 0.7,  seed: 21 },
        { x: 1098, y: 446, rx: 52, ry: 34, rot: 0.48, c1: '#948d85', c2: '#605a57', moss: 0.6,  seed: 22 },
        { x: 86,  y: 438, rx: 54, ry: 34, rot: -0.45, c1: '#9b948b', c2: '#66605d', moss: 0.65, seed: 23 },
        { x: 72,  y: 510, rx: 52, ry: 36, rot: -0.28, c1: '#a59c92', c2: '#6b6460', moss: 0.55, seed: 24 },
      ];

      this.frontRocks = [
        { x: 96,  y: 590, rx: 68, ry: 42, rot: -0.25, c1: '#9c958c', c2: '#655f5c', moss: 0.72, seed: 31 },
        { x: 162, y: 668, rx: 92, ry: 56, rot: -0.15, c1: '#958e86', c2: '#5f5a57', moss: 0.78, seed: 32 },
        { x: 308, y: 686, rx: 72, ry: 38, rot: 0.08,  c1: '#a59c91', c2: '#6b655f', moss: 0.45, seed: 33 },
        { x: 438, y: 696, rx: 78, ry: 40, rot: -0.04, c1: '#aea498', c2: '#756e67', moss: 0.32, seed: 34 },
        { x: 562, y: 704, rx: 76, ry: 38, rot: 0.04,  c1: '#a79e92', c2: '#6e6862', moss: 0.25, seed: 35 },
        { x: 1092, y: 545, rx: 58, ry: 36, rot: 0.3,  c1: '#9e978e', c2: '#68625e', moss: 0.6,  seed: 36 },
        { x: 1126, y: 722, rx: 104, ry: 60, rot: -0.18, c1: '#918a82', c2: '#5c5754', moss: 0.85, seed: 37 },
      ];
    }

    tapLantern(idx) {
      const l = this.lanterns[idx];
      if (!l) return;
      l.vel += (Math.random() < 0.5 ? -1 : 1) * 2.9;
      l.glowBoost = 1.0;
    }

    triggerSpout() {
      this.spout.pouring = 1.0;
      this.spout.fill = 0;
    }

    shakeTree() {
      this.treeShake = 1.0;
    }

    update(dt, onAutoSpoutPour) {
      // Lantern pendulum physics
      for (const l of this.lanterns) {
        const accel = -9.5 * l.angle - 1.15 * l.vel + Math.sin(performance.now() * 0.0012 + l.x) * 0.14;
        l.vel += accel * dt;
        l.angle += l.vel * dt;
        l.glowBoost = Math.max(0, l.glowBoost - dt * 0.65);
      }

      // Tree canopy shake decay
      this.treeShake = Math.max(0, this.treeShake - dt * 1.8);

      // Mug & prop gentle bounce decay
      for (const m of this.mugs) m.bounce = Math.max(0, m.bounce - dt * 4.2);
      this.petalBasket.bounce = Math.max(0, this.petalBasket.bounce - dt * 4.2);
      this.bubbleGourd.bounce = Math.max(0, this.bubbleGourd.bounce - dt * 4.2);
      this.towelTray.bounce = Math.max(0, this.towelTray.bounce - dt * 4.2);

      // Towel rack pop animation
      for (const t of this.rackTowels) {
        if (t.pop > 0) t.pop = Math.max(0, t.pop - dt * 2.5);
      }

      // Shishi-odoshi bamboo spout cycle (fills naturally every ~22s)
      if (this.spout.pouring > 0) {
        this.spout.pouring = Math.max(0, this.spout.pouring - dt * 0.52);
        const targetTilt = this.spout.pouring > 0.35 ? 0.58 : 0.05;
        this.spout.tilt += (targetTilt - this.spout.tilt) * Math.min(1, dt * 8);
      } else {
        this.spout.fill += dt * 0.045;
        const targetTilt = 0.06 + this.spout.fill * 0.14;
        this.spout.tilt += (targetTilt - this.spout.tilt) * Math.min(1, dt * 3);
        if (this.spout.fill >= 1) {
          this.spout.fill = 0;
          this.spout.pouring = 1.0;
          if (typeof onAutoSpoutPour === 'function') onAutoSpoutPour();
        }
      }
    }

    // Draw everything BEHIND the bath water (sky, mountains, lodge, towel rack, bamboo, trees, lanterns, back rim stones)
    drawBackground(ctx, time, skyPhase, bathMood) {
      const sway = Math.sin(time * 0.9) * 0.035;
      const shakeOffset = Math.sin(time * 28) * this.treeShake * 5;

      // 1. Sky backdrop (fills generous bleed area [-220..1420, -140..940] for any screen aspect ratio)
      this._drawSky(ctx, skyPhase, bathMood);

      // 2. Layered misty mountains & valley fog
      this._drawMountains(ctx, skyPhase, time);

      // 3. Soft mossy hillsides & stepping-stone footpath
      this._drawHillsAndPath(ctx, skyPhase);

      // 4. Rustic wooden bathhouse (脱衣所) & dynamic guest towel rack on right slope
      this._drawBathhouse(ctx, time, skyPhase);

      // 5. Left bamboo grove swaying in mountain breeze
      this._drawBambooGrove(ctx, time, sway);

      // 6. Upper overhanging autumn trees (left & right corners)
      this._drawAutumnTrees(ctx, time, sway, shakeOffset);

      // 7. Left wooden lantern post + all 3 glowing hanging paper lanterns
      this._drawLanternPostAndLanterns(ctx, time, skyPhase);

      // 8. Back-hillside small wildflowers, grass tufts, mushrooms
      this._drawMidgroundDetails(ctx, time, sway);

      // 9. Back & side mossy boulders ringing the hot spring
      for (const r of this.backRocks) {
        drawRock(ctx, r.x, r.y, r.rx, r.ry, r.rot, r.c1, r.c2, r.moss, r.seed);
      }

      // 10. Bamboo water spout (shishi-odoshi) on the back-left stone rim
      this._drawBambooSpout(ctx, time);
    }

    _drawSky(ctx, skyPhase, bathMood) {
      // Cycle smoothly: 0 = Warm Golden Dusk (assets/m03.jpg!), 0.38 = Lantern Twilight, 0.72 = Rose Dawn
      let topC, midC, horC, sunC;
      if (skyPhase < 0.4) {
        const u = skyPhase / 0.4;
        topC = lerpColor([118, 134, 186], [56, 68, 122], u);
        midC = lerpColor([154, 166, 204], [94, 96, 148], u);
        horC = lerpColor([236, 198, 152], [156, 128, 156], u);
        sunC = lerpColor([255, 214, 142], [220, 165, 135], u);
      } else if (skyPhase < 0.75) {
        const u = (skyPhase - 0.4) / 0.35;
        topC = lerpColor([56, 68, 122], [116, 128, 180], u);
        midC = lerpColor([94, 96, 148], [218, 168, 184], u);
        horC = lerpColor([156, 128, 156], [252, 212, 164], u);
        sunC = lerpColor([220, 165, 135], [255, 224, 162], u);
      } else {
        const u = (skyPhase - 0.75) / 0.25;
        topC = lerpColor([116, 128, 180], [118, 134, 186], u);
        midC = lerpColor([218, 168, 184], [154, 166, 204], u);
        horC = lerpColor([252, 212, 164], [236, 198, 152], u);
        sunC = lerpColor([255, 224, 162], [255, 214, 142], u);
      }

      const grad = ctx.createLinearGradient(0, -140, 0, 320);
      grad.addColorStop(0, topC);
      grad.addColorStop(0.58, midC);
      grad.addColorStop(1, horC);
      ctx.fillStyle = grad;
      ctx.fillRect(-240, -160, 1680, 520);

      // Golden atmospheric sun/dusk glow behind left bamboo grove (exact light source of assets/m03.jpg!)
      const glow = ctx.createRadialGradient(240, 115, 20, 240, 120, 340);
      glow.addColorStop(0, sunC);
      glow.addColorStop(0.45, 'rgba(255, 202, 132, 0.35)');
      glow.addColorStop(1, 'rgba(255, 202, 132, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(-160, -120, 820, 480);

      // Subtle stars during deep twilight phase
      if (skyPhase > 0.22 && skyPhase < 0.68) {
        const starAlpha = Math.sin(((skyPhase - 0.22) / 0.46) * Math.PI) * 0.75;
        const rand = mulberry32(771);
        ctx.fillStyle = `rgba(255, 250, 226, ${starAlpha.toFixed(3)})`;
        for (let i = 0; i < 24; i++) {
          const sx = 280 + rand() * 520;
          const sy = -30 + rand() * 145;
          const sr = 1.1 + rand() * 1.4;
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Subtle prismatic aurora halo in sky when Rainbow bath is active!
      if (bathMood === 'rainbow') {
        const rg = ctx.createRadialGradient(560, 120, 30, 560, 140, 400);
        rg.addColorStop(0, 'rgba(255, 215, 245, 0.16)');
        rg.addColorStop(0.5, 'rgba(175, 240, 255, 0.10)');
        rg.addColorStop(1, 'rgba(255, 240, 190, 0)');
        ctx.fillStyle = rg;
        ctx.fillRect(100, -100, 950, 400);
      }
    }

    _drawMountains(ctx, skyPhase, time) {
      const dim = skyPhase > 0.2 && skyPhase < 0.65 ? Math.sin(((skyPhase - 0.2) / 0.45) * Math.PI) * 0.32 : 0;
      const m1 = lerpColor([118, 136, 178], [66, 76, 118], dim);
      const m2 = lerpColor([92, 118, 148], [50, 66, 98], dim);
      const m3 = lerpColor([78, 114, 116], [46, 68, 82], dim);

      // Far peak (centered like assets/m03.jpg)
      ctx.fillStyle = m1;
      ctx.beginPath();
      ctx.moveTo(-220, 310);
      ctx.quadraticCurveTo(180, 170, 420, 120);
      ctx.quadraticCurveTo(545, 58, 632, 92);
      ctx.quadraticCurveTo(750, 140, 920, 125);
      ctx.lineTo(1420, 310);
      ctx.closePath();
      ctx.fill();

      // Mid misty ridge with soft tree silhouettes
      ctx.fillStyle = m2;
      ctx.beginPath();
      ctx.moveTo(-220, 320);
      ctx.quadraticCurveTo(140, 195, 365, 165);
      ctx.quadraticCurveTo(510, 198, 650, 154);
      ctx.quadraticCurveTo(840, 108, 1020, 155);
      ctx.lineTo(1420, 320);
      ctx.closePath();
      ctx.fill();

      // Valley mist band drifting gently
      const mistShift = Math.sin(time * 0.25) * 28;
      const mistGrad = ctx.createLinearGradient(0, 145, 0, 275);
      mistGrad.addColorStop(0, 'rgba(235, 240, 248, 0)');
      mistGrad.addColorStop(0.5, 'rgba(232, 238, 246, 0.48)');
      mistGrad.addColorStop(1, 'rgba(220, 230, 232, 0)');
      ctx.fillStyle = mistGrad;
      ctx.fillRect(-160 + mistShift, 140, 1520, 140);

      // Closer billowing watercolor evergreen forest canopies (soft organic lobes, not sharp triangles!)
      ctx.fillStyle = m3;
      ctx.beginPath();
      ctx.moveTo(-220, 340);
      ctx.lineTo(-220, 218);
      const canopyPuffs = [
        { x: -120, y: 210, r: 62 }, { x: -20, y: 198, r: 58 }, { x: 85, y: 204, r: 64 },
        { x: 190, y: 192, r: 58 }, { x: 295, y: 186, r: 52 }, { x: 382, y: 196, r: 44 },
        { x: 458, y: 174, r: 50 }, { x: 528, y: 188, r: 42 }, { x: 602, y: 168, r: 54 },
        { x: 688, y: 162, r: 56 }, { x: 780, y: 152, r: 60 }, { x: 878, y: 146, r: 58 },
        { x: 980, y: 154, r: 64 }, { x: 1120, y: 165, r: 72 }, { x: 1280, y: 175, r: 74 },
      ];
      for (const p of canopyPuffs) {
        ctx.arc(p.x, p.y, p.r, Math.PI, Math.PI * 2);
      }
      ctx.lineTo(1420, 340);
      ctx.closePath();
      ctx.fill();

      // Secondary warm sunlit shrub silhouette along valley floor
      ctx.fillStyle = lerpColor([102, 134, 96], [58, 78, 76], dim);
      ctx.beginPath();
      ctx.moveTo(-220, 340);
      for (let x = -160; x <= 1360; x += 68) {
        const y = 228 + Math.sin(x * 0.009) * 24 + Math.cos(x * 0.025) * 10;
        ctx.arc(x, y, 42 + (Math.abs(Math.sin(x)) * 16), Math.PI, Math.PI * 2);
      }
      ctx.lineTo(1420, 340);
      ctx.closePath();
      ctx.fill();
    }

    _drawHillsAndPath(ctx, skyPhase) {
      const dim = skyPhase > 0.2 && skyPhase < 0.65 ? Math.sin(((skyPhase - 0.2) / 0.45) * Math.PI) * 0.24 : 0;

      // Left mossy slope
      const gL = ctx.createLinearGradient(0, 200, 0, 560);
      gL.addColorStop(0, lerpColor([154, 168, 98], [98, 114, 78], dim));
      gL.addColorStop(1, lerpColor([88, 108, 62], [54, 70, 50], dim));
      ctx.fillStyle = gL;
      ctx.beginPath();
      ctx.moveTo(-240, 215);
      ctx.quadraticCurveTo(180, 205, 420, 275);
      ctx.lineTo(420, 920);
      ctx.lineTo(-240, 920);
      ctx.closePath();
      ctx.fill();

      // Right mossy hill sloping down from bathhouse
      const gR = ctx.createLinearGradient(700, 130, 700, 540);
      gR.addColorStop(0, lerpColor([148, 162, 92], [92, 108, 72], dim));
      gR.addColorStop(1, lerpColor([82, 102, 58], [52, 68, 48], dim));
      ctx.fillStyle = gR;
      ctx.beginPath();
      ctx.moveTo(410, 280);
      ctx.quadraticCurveTo(680, 205, 920, 145);
      ctx.lineTo(1440, 130);
      ctx.lineTo(1440, 920);
      ctx.lineTo(410, 920);
      ctx.closePath();
      ctx.fill();

      // Soft watercolor sunlit moss patches on left & right hills for painterly depth
      const patches = [
        { x: 155, y: 245, rx: 140, ry: 48, c: 'rgba(196, 198, 114, 0.36)' },
        { x: 315, y: 266, rx: 110, ry: 36, c: 'rgba(182, 192, 108, 0.32)' },
        { x: 765, y: 245, rx: 145, ry: 46, c: 'rgba(198, 194, 122, 0.32)' },
        { x: 1035, y: 235, rx: 135, ry: 52, c: 'rgba(138, 160, 84, 0.35)' },
        { x: 1105, y: 365, rx: 120, ry: 60, c: 'rgba(66, 90, 52, 0.34)' },
        { x: 60,   y: 380, rx: 110, ry: 56, c: 'rgba(64, 88, 52, 0.34)' },
      ];
      for (const p of patches) {
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Organic earthy mossy path curving from bathhouse down to right-back pool rim
      ctx.save();
      const pathG = ctx.createLinearGradient(960, 160, 750, 305);
      pathG.addColorStop(0, lerpColor([206, 196, 156], [148, 140, 120], dim));
      pathG.addColorStop(1, lerpColor([184, 178, 144], [134, 130, 114], dim));
      ctx.fillStyle = pathG;
      ctx.beginPath();
      ctx.moveTo(898, 160);
      ctx.bezierCurveTo(845, 186, 782, 224, 736, 298);
      ctx.lineTo(816, 308);
      ctx.bezierCurveTo(862, 250, 916, 214, 984, 176);
      ctx.closePath();
      ctx.fill();

      // Mossy tufts softening the edges of the path
      const edgeBushes = [
        { x: 874, y: 174, r: 16, c: '#7a944a' }, { x: 812, y: 208, r: 18, c: '#6e8844' },
        { x: 758, y: 256, r: 16, c: '#869e50' }, { x: 966, y: 194, r: 22, c: '#728c46' },
        { x: 912, y: 232, r: 24, c: '#668240' }, { x: 856, y: 274, r: 22, c: '#7c964c' },
      ];
      for (const b of edgeBushes) {
        ctx.fillStyle = b.c;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.arc(b.x + b.r * 0.7, b.y + 4, b.r * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }

      // Organic weathered stepping stones along the path
      const steps = [
        { x: 924, y: 178, rx: 25, ry: 9, rot: -0.18 },
        { x: 874, y: 204, rx: 28, ry: 10, rot: -0.14 },
        { x: 828, y: 232, rx: 29, ry: 11, rot: -0.1 },
        { x: 786, y: 262, rx: 30, ry: 11, rot: -0.06 },
        { x: 758, y: 290, rx: 28, ry: 11, rot: 0.04 },
      ];
      for (const s of steps) {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.fillStyle = '#c9bfb0';
        ctx.strokeStyle = INK_SOFT;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, s.rx, s.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,248,232,0.4)';
        ctx.beginPath();
        ctx.ellipse(-4, -2, s.rx * 0.55, s.ry * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    _drawBathhouse(ctx, time, skyPhase) {
      ctx.save();
      // Rustic wooden changing lodge (脱衣所) upper-right like assets/m03.jpg
      // Wooden walls
      ctx.fillStyle = '#7e5a3c';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.rect(915, -10, 260, 148);
      ctx.fill();
      ctx.stroke();

      // Vertical timber planks
      ctx.strokeStyle = 'rgba(59, 43, 37, 0.45)';
      ctx.lineWidth = 1.4;
      for (let x = 935; x < 1170; x += 22) {
        ctx.beginPath();
        ctx.moveTo(x, -10);
        ctx.lineTo(x, 138);
        ctx.stroke();
      }

      // Warm glowing shoji doorway/window inside the lodge
      const pulse = 0.88 + Math.sin(time * 2.1) * 0.07 + (skyPhase > 0.25 && skyPhase < 0.65 ? 0.18 : 0);
      const winGrad = ctx.createRadialGradient(1045, 72, 10, 1045, 72, 130);
      winGrad.addColorStop(0, `rgba(255, 224, 138, ${Math.min(1, pulse)})`);
      winGrad.addColorStop(0.6, `rgba(246, 178, 86, ${(pulse * 0.55).toFixed(2)})`);
      winGrad.addColorStop(1, 'rgba(246, 178, 86, 0)');
      ctx.fillStyle = winGrad;
      ctx.fillRect(920, -10, 250, 180);

      // Shoji frame
      ctx.fillStyle = '#ffdf92';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.fillRect(1012, 26, 74, 86);
      ctx.strokeRect(1012, 26, 74, 86);
      ctx.beginPath();
      ctx.moveTo(1049, 26); ctx.lineTo(1049, 112);
      ctx.moveTo(1012, 55); ctx.lineTo(1086, 55);
      ctx.moveTo(1012, 84); ctx.lineTo(1086, 84);
      ctx.stroke();

      // Overhanging tile/wood roof eave
      ctx.fillStyle = '#4e3c34';
      ctx.beginPath();
      ctx.moveTo(892, 24);
      ctx.lineTo(1205, 18);
      ctx.lineTo(1205, -24);
      ctx.lineTo(902, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Rustic wooden fence & veranda rail (matches assets/m03.jpg upper-right fence!)
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.fillStyle = '#8b6444';
      // Horizontal rails
      ctx.fillRect(835, 114, 240, 8);
      ctx.strokeRect(835, 114, 240, 8);
      ctx.fillRect(835, 144, 240, 8);
      ctx.strokeRect(835, 144, 240, 8);
      // Fence posts
      for (let x = 842; x <= 1068; x += 28) {
        ctx.fillStyle = '#9a714d';
        ctx.fillRect(x, 96, 10, 68);
        ctx.strokeRect(x, 96, 10, 68);
      }

      // Wooden Towel Shelf on the bathhouse veranda where guests' colored towels accumulate!
      ctx.fillStyle = '#a87d54';
      ctx.fillRect(846, 134, 198, 12);
      ctx.strokeRect(846, 134, 198, 12);
      // Shelf brackets
      ctx.fillStyle = '#7b5839';
      ctx.fillRect(858, 146, 8, 16);
      ctx.fillRect(1024, 146, 8, 16);

      // Draw accumulated color-tinted folded guest towels!
      for (let i = 0; i < this.rackTowels.length; i++) {
        const tw = this.rackTowels[i];
        const col = i % 7;
        const row = Math.floor(i / 7);
        const tx = 856 + col * 26;
        const ty = 123 - row * 12 - tw.pop * 8;
        ctx.save();
        ctx.translate(tx + 10, ty + 5);
        ctx.scale(1 + tw.pop * 0.25, 1 + tw.pop * 0.25);
        ctx.fillStyle = `rgb(${Math.round(tw.r * 0.45 + 250 * 0.55)}, ${Math.round(tw.g * 0.45 + 245 * 0.55)}, ${Math.round(tw.b * 0.45 + 240 * 0.55)})`;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(-11, -5, 22, 10, 4);
        ctx.fill();
        ctx.stroke();
        // Cute tinted stripe band
        ctx.fillStyle = `rgb(${tw.r}, ${tw.g}, ${tw.b})`;
        ctx.fillRect(-9, -1.5, 18, 3);
        ctx.restore();
      }

      ctx.restore();
    }

    _drawBambooGrove(ctx, time, sway) {
      const stalks = [
        { x: 162, w: 12, lean: 0.08, c: '#9bb367' },
        { x: 196, w: 14, lean: 0.05, c: '#8da65c' },
        { x: 234, w: 11, lean: 0.12, c: '#a4b96e' },
        { x: 268, w: 13, lean: 0.07, c: '#869e56' },
        { x: 306, w: 9,  lean: 0.14, c: '#9db167' },
      ];
      ctx.save();
      for (const s of stalks) {
        const bend = Math.sin(time * 0.8 + s.x * 0.02) * 8 + sway * 45;
        ctx.save();
        ctx.translate(s.x, 265);
        ctx.rotate(s.lean);
        ctx.fillStyle = s.c;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;

        // Segmented bamboo culm
        for (let seg = 0; seg < 6; seg++) {
          const y0 = -seg * 54;
          const y1 = y0 - 52;
          const xOff0 = bend * (seg / 6) * (seg / 6);
          const xOff1 = bend * ((seg + 1) / 6) * ((seg + 1) / 6);
          ctx.beginPath();
          ctx.moveTo(xOff0 - s.w * 0.5, y0);
          ctx.lineTo(xOff1 - s.w * 0.46, y1);
          ctx.lineTo(xOff1 + s.w * 0.46, y1);
          ctx.lineTo(xOff0 + s.w * 0.5, y0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Bamboo node ring
          ctx.beginPath();
          ctx.moveTo(xOff1 - s.w * 0.58, y1);
          ctx.lineTo(xOff1 + s.w * 0.58, y1);
          ctx.lineWidth = 2.4;
          ctx.stroke();
          ctx.lineWidth = 1.8;

          // Delicate bamboo leaf sprays sprouting from upper joints!
          if (seg >= 2 && (seg + Math.round(s.x)) % 2 === 0) {
            const side = seg % 2 === 0 ? 1 : -1;
            ctx.save();
            ctx.translate(xOff1 + side * s.w * 0.45, y1 + 4);
            for (let lf = 0; lf < 3; lf++) {
              ctx.fillStyle = lf === 1 ? '#a4ba68' : '#79934c';
              ctx.strokeStyle = INK_SOFT;
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.ellipse(side * (12 + lf * 5), -4 + lf * 7, 13, 3.6, side * (-0.35 + lf * 0.38), 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
            ctx.restore();
          }
        }
        ctx.restore();
      }
      ctx.restore();
    }

    _drawAutumnTrees(ctx, time, sway, shakeOffset) {
      ctx.save();
      // Left gnarled tree trunk & overhanging branch (exact framing of assets/m03.jpg!)
      ctx.fillStyle = '#5a4337';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-40, 290);
      ctx.quadraticCurveTo(35, 165, 58, 70);
      ctx.quadraticCurveTo(105, 42, 235, 10 + shakeOffset * 0.4);
      ctx.lineTo(245, -16 + shakeOffset * 0.4);
      ctx.quadraticCurveTo(95, 6, 30, -35);
      ctx.lineTo(-55, -35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Secondary upper-left twigs
      ctx.strokeStyle = '#523c31';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(118, 44);
      ctx.quadraticCurveTo(220, 62, 330, 96 + shakeOffset);
      ctx.moveTo(78, 86);
      ctx.quadraticCurveTo(18, 128, -25, 160);
      ctx.stroke();

      // Right dark tree trunk & branches framing upper-right corner
      ctx.fillStyle = '#543e33';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(1235, 290);
      ctx.quadraticCurveTo(1155, 145, 1110, 45);
      ctx.quadraticCurveTo(1020, 20, 880, -15 + shakeOffset * 0.4);
      ctx.lineTo(1240, -35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Upper-mid canopy branch supporting lanterns
      ctx.strokeStyle = '#523c31';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(855, -12);
      ctx.quadraticCurveTo(780, 24, 650, 42 + shakeOffset * 0.5);
      ctx.stroke();

      // Lush watercolor autumn foliage clusters (warm amber, olive, ochre, russet)
      const clusters = [
        { x: 55,  y: 12,  r: 54, c: '#7a8e4b' },
        { x: 145, y: 18,  r: 48, c: '#c9883b' },
        { x: 235, y: 8,   r: 44, c: '#869952' },
        { x: 315, y: 42,  r: 36, c: '#d9903d' },
        { x: 360, y: 82,  r: 28, c: '#e09b44' },
        { x: 18,  y: 72,  r: 42, c: '#c47435' },
        { x: 668, y: 16,  r: 42, c: '#7f934d' },
        { x: 752, y: 10,  r: 48, c: '#b88b3d' },
        { x: 838, y: 18,  r: 44, c: '#748a46' },
        { x: 1120, y: 46, r: 52, c: '#c87e38' },
        { x: 1175, y: 118, r: 44, c: '#7c904b' },
      ];
      for (let i = 0; i < clusters.length; i++) {
        const cl = clusters[i];
        const dx = Math.sin(time * 1.1 + i) * 3.5 + shakeOffset;
        const dy = Math.cos(time * 0.9 + i) * 2;
        ctx.save();
        ctx.translate(cl.x + dx, cl.y + dy);
        // Cluster of painterly leaves
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + i;
          const lx = Math.cos(a) * cl.r * 0.45;
          const ly = Math.sin(a) * cl.r * 0.32;
          ctx.fillStyle = k % 2 === 0 ? cl.c : '#dd9c43';
          ctx.strokeStyle = INK_SOFT;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(lx, ly, cl.r * 0.36, cl.r * 0.2, a * 0.6 + sway, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    _drawLanternPostAndLanterns(ctx, time, skyPhase) {
      const nightGlow = skyPhase > 0.2 && skyPhase < 0.68
        ? Math.sin(((skyPhase - 0.2) / 0.48) * Math.PI) * 0.45
        : 0;

      // Wooden post on left bank (exact match to assets/m03.jpg!)
      ctx.save();
      ctx.fillStyle = '#79553a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      // Vertical timber
      ctx.fillRect(102, 72, 13, 210);
      ctx.strokeRect(102, 72, 13, 210);
      // Crossbeam arm
      ctx.fillRect(94, 80, 74, 11);
      ctx.strokeRect(94, 80, 74, 11);
      // Diagonal wooden brace
      ctx.beginPath();
      ctx.moveTo(115, 115);
      ctx.lineTo(138, 91);
      ctx.lineTo(146, 91);
      ctx.lineTo(115, 125);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Draw all 3 swinging glowing Japanese paper lanterns (提灯)
      for (let i = 0; i < this.lanterns.length; i++) {
        const l = this.lanterns[i];
        const anchorX = l.x;
        const anchorY = l.y - l.cordLen;
        const flicker = 0.94 + Math.sin(time * 5.2 + i * 2.1) * 0.06;

        ctx.save();
        ctx.translate(anchorX, anchorY);
        ctx.rotate(l.angle);

        // Hanging cord
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, l.cordLen);
        ctx.stroke();

        ctx.translate(0, l.cordLen + 20 * l.size);
        ctx.scale(l.size, l.size);

        // Warm radiant halo
        const haloR = (68 + l.glowBoost * 45 + nightGlow * 38) * flicker;
        const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, haloR);
        halo.addColorStop(0, `rgba(255, 224, 134, ${(0.62 + l.glowBoost * 0.25 + nightGlow * 0.22).toFixed(2)})`);
        halo.addColorStop(0.45, `rgba(255, 178, 76, ${(0.26 + l.glowBoost * 0.18 + nightGlow * 0.14).toFixed(2)})`);
        halo.addColorStop(1, 'rgba(255, 165, 60, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Lantern paper body
        const bodyG = ctx.createRadialGradient(-3, -4, 3, 0, 0, 24);
        bodyG.addColorStop(0, '#fff9db');
        bodyG.addColorStop(0.55, '#ffd478');
        bodyG.addColorStop(1, '#eb9f48');
        ctx.fillStyle = bodyG;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-16, -21, 32, 42, 13);
        ctx.fill();
        ctx.stroke();

        // Horizontal bamboo ribs
        ctx.strokeStyle = 'rgba(130, 74, 36, 0.45)';
        ctx.lineWidth = 1.2;
        for (const ry of [-10, 0, 10]) {
          ctx.beginPath();
          ctx.moveTo(-15, ry);
          ctx.quadraticCurveTo(0, ry + 2.5, 15, ry);
          ctx.stroke();
        }

        // Top & bottom dark wooden caps
        ctx.fillStyle = '#4a352d';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(-11, -24, 22, 6, 2);
        ctx.roundRect(-10, 18, 20, 6, 2);
        ctx.fill();
        ctx.stroke();

        ctx.restore();
      }
    }

    _drawMidgroundDetails(ctx, time, sway) {
      // Rich layered hillside bushes, autumn shrubs & mossy slope boulders (echoes assets/m03.jpg's lush density!)
      const shrubs = [
        { x: 48,  y: 238, r: 34, c: '#5b793e' }, { x: 96,  y: 256, r: 28, c: '#7a944a' },
        { x: 252, y: 248, r: 26, c: '#6e8a45' }, { x: 318, y: 258, r: 30, c: '#5f7d41' },
        { x: 374, y: 274, r: 24, c: '#869b4e' }, { x: 642, y: 222, r: 28, c: '#698544' },
        { x: 696, y: 204, r: 24, c: '#c4863c' }, { x: 752, y: 184, r: 26, c: '#d29342' },
        { x: 825, y: 168, r: 28, c: '#6e8a46' }, { x: 1038, y: 214, r: 38, c: '#627e40' },
        { x: 1118, y: 236, r: 42, c: '#526f39' }, { x: 1146, y: 316, r: 36, c: '#708a46' },
      ];
      for (const s of shrubs) {
        ctx.fillStyle = s.c;
        ctx.strokeStyle = INK_SOFT;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.arc(s.x - s.r * 0.65, s.y + 8, s.r * 0.7, 0, Math.PI * 2);
        ctx.arc(s.x + s.r * 0.65, s.y + 7, s.r * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Scattered mossy hillside boulders (just like assets/m03.jpg's right & center-back slopes!)
      drawRock(ctx, 696, 224, 24, 15, -0.15, '#8f8984', '#5f5b5a', 0.55, 81);
      drawRock(ctx, 728, 232, 16, 11, 0.2, '#9a928a', '#66605d', 0.4, 82);
      drawRock(ctx, 1025, 294, 62, 34, 0.24, '#8d8781', '#5a5654', 0.78, 83);
      drawRock(ctx, 1110, 326, 52, 32, -0.18, '#979089', '#615c59', 0.72, 84);
      drawRock(ctx, 42, 336, 46, 28, -0.25, '#928b84', '#5e5956', 0.8, 85);

      // Cute mushrooms near left lantern post & upper-right bank (like assets/m03.jpg!)
      drawMushroom(ctx, 146, 268, 1.05, '#c78c52', -0.06);
      drawMushroom(ctx, 172, 286, 0.78, '#b87644', 0.12);
      drawMushroom(ctx, 1094, 156, 0.85, '#c4834b', -0.08);
      drawMushroom(ctx, 1120, 166, 0.62, '#d1985c', 0.1);

      // Midground grass tufts & ferns along left & right edges
      const tufts = [
        [210, 296], [285, 276], [428, 276], [516, 274], [612, 278],
        [710, 286], [898, 298], [978, 326], [1062, 360], [72, 398],
      ];
      ctx.strokeStyle = '#4c6d36';
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      for (const [gx, gy] of tufts) {
        for (let b = -2; b <= 2; b++) {
          ctx.beginPath();
          ctx.moveTo(gx + b * 3, gy);
          ctx.quadraticCurveTo(gx + b * 6 + sway * 35, gy - 12, gx + b * 9 + sway * 55, gy - 18 + Math.abs(b) * 2);
          ctx.stroke();
        }
      }

      drawFern(ctx, 10, 250, 78, -0.35, '#597f42', sway);
      drawFern(ctx, 28, 318, 76, -0.58, '#4b7038', sway * 0.8);
      drawFern(ctx, 1190, 235, 82, Math.PI + 0.4, '#567c3f', -sway);
      drawFern(ctx, 1176, 345, 80, Math.PI + 0.15, '#4a6e37', -sway);
      // Warm autumn maple cluster on right edge like assets/m03.jpg
      drawAutumnLeaf(ctx, 1152, 382, 18, -0.3 + sway, '#dd7a35');
      drawAutumnLeaf(ctx, 1172, 404, 16, 0.35 - sway, '#e5923e');
      drawAutumnLeaf(ctx, 1138, 412, 14, -0.65, '#c96832');

      // Tiny accent flowers on midground slopes
      drawFlower(ctx, 78, 295, 7, '#f7b9cb');
      drawFlower(ctx, 56, 355, 6, '#b8d3f8');
      drawFlower(ctx, 232, 282, 6, '#f9d4a6');
      drawFlower(ctx, 1142, 276, 7, '#f7bfd0');
      drawFlower(ctx, 1164, 302, 6, '#b8d2f7');
      drawFlower(ctx, 976, 250, 6, '#f8cad8');
    }

    _drawBambooSpout(ctx, time) {
      const sp = this.spout;
      ctx.save();
      ctx.translate(sp.x, sp.y);

      // Wooden Y-fork support post
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.fillStyle = '#705139';
      ctx.fillRect(-10, -4, 8, 32);
      ctx.strokeRect(-10, -4, 8, 32);

      // Tilting bamboo tube (shishi-odoshi!)
      ctx.save();
      ctx.rotate(sp.tilt);
      ctx.fillStyle = '#89a356';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.roundRect(-28, -9, 64, 16, 4);
      ctx.fill();
      ctx.stroke();

      // Bamboo joint ring
      ctx.beginPath();
      ctx.moveTo(4, -9);
      ctx.lineTo(4, 7);
      ctx.stroke();

      // Open beveled mouth
      ctx.fillStyle = '#4e5d33';
      ctx.beginPath();
      ctx.ellipse(34, -1, 4.5, 7, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Animated pouring spring water stream arcing into the pool
      const tipX = Math.cos(sp.tilt) * 35;
      const tipY = Math.sin(sp.tilt) * 35;
      const flowThick = sp.pouring > 0.15 ? 9.5 : 4.0;
      const flowAlpha = sp.pouring > 0.15 ? 0.85 : 0.52;

      ctx.save();
      ctx.strokeStyle = `rgba(210, 242, 255, ${flowAlpha})`;
      ctx.lineWidth = flowThick;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.quadraticCurveTo(tipX + 20, tipY + 12, tipX + 28, tipY + 34);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 255, 255, ${(flowAlpha * 0.85).toFixed(2)})`;
      ctx.lineWidth = flowThick * 0.42;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.quadraticCurveTo(tipX + 19, tipY + 11, tipX + 27, tipY + 33);
      ctx.stroke();

      // Splash foam droplets where stream meets water
      const spR = (sp.pouring > 0.15 ? 16 : 9) + Math.sin(time * 14) * 2.5;
      ctx.fillStyle = `rgba(235, 250, 255, ${(flowAlpha * 0.8).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(tipX + 29, tipY + 35, spR, spR * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore();
    }

    // Draw Rabbit's flat stone ledge inside the right edge of the pool (matching assets/m03.jpg!)
    drawRabbitLedge(ctx) {
      ctx.save();
      // 3 chunky flat stepping-stone blocks protruding smoothly into the right edge of the water
      const blocks = [
        { x: 902, y: 492, w: 58, h: 24, r: 0.16 },
        { x: 958, y: 506, w: 62, h: 26, r: 0.18 },
        { x: 1014, y: 518, w: 56, h: 24, r: 0.12 },
      ];
      for (const b of blocks) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.r);
        // Shadow into water
        ctx.fillStyle = 'rgba(42, 58, 94, 0.35)';
        ctx.beginPath();
        ctx.roundRect(-b.w * 0.5, -b.h * 0.2, b.w, b.h * 0.9, 8);
        ctx.fill();
        // Stone side face
        ctx.fillStyle = '#8b7f76';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.roundRect(-b.w * 0.5, -b.h * 0.45, b.w, b.h, 8);
        ctx.fill();
        ctx.stroke();
        // Warm lighter top face
        ctx.fillStyle = '#c9bdb0';
        ctx.beginPath();
        ctx.roundRect(-b.w * 0.47, -b.h * 0.52, b.w * 0.94, b.h * 0.56, 6);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    // Draw foreground stone bank, lush corner ferns/mushrooms/flowers, wooden salt mugs, and left-ledge toys
    drawForeground(ctx, time, duckyInPool, draggingState) {
      const sway = Math.sin(time * 0.95) * 0.04;

      // 1. Natural weathered stone bank on bottom-right supporting the wooden bath-salt mugs
      ctx.save();
      const terrG = ctx.createRadialGradient(840, 675, 45, 860, 715, 420);
      terrG.addColorStop(0, '#ddd0bd');
      terrG.addColorStop(0.55, '#c1b29d');
      terrG.addColorStop(1, '#8c7e70');
      ctx.fillStyle = terrG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(548, 738);
      ctx.bezierCurveTo(615, 672, 745, 646, 885, 622);
      ctx.bezierCurveTo(1005, 602, 1095, 582, 1195, 564);
      ctx.lineTo(1420, 564);
      ctx.lineTo(1420, 940);
      ctx.lineTo(500, 940);
      ctx.bezierCurveTo(508, 845, 526, 774, 548, 738);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Organic weathered flagstone cracks, warm watercolor mottling & mossy crevices on the stone bank
      ctx.save();
      ctx.clip();
      const stoneMottles = [
        { x: 645, y: 745, rx: 85, ry: 34, c: 'rgba(138, 124, 108, 0.28)' },
        { x: 845, y: 765, rx: 110, ry: 40, c: 'rgba(116, 102, 88, 0.25)' },
        { x: 750, y: 690, rx: 95, ry: 30, c: 'rgba(255, 245, 224, 0.30)' },
        { x: 970, y: 650, rx: 85, ry: 28, c: 'rgba(255, 244, 222, 0.28)' },
        { x: 565, y: 770, rx: 45, ry: 24, c: 'rgba(116, 144, 70, 0.55)' },
        { x: 1085, y: 760, rx: 68, ry: 34, c: 'rgba(104, 134, 64, 0.45)' },
      ];
      for (const sm of stoneMottles) {
        ctx.fillStyle = sm.c;
        ctx.beginPath();
        ctx.ellipse(sm.x, sm.y, sm.rx, sm.ry, -0.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(59, 43, 37, 0.28)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(645, 762); ctx.quadraticCurveTo(790, 736, 945, 782);
      ctx.moveTo(885, 628); ctx.quadraticCurveTo(935, 695, 1015, 745);
      ctx.moveTo(575, 718); ctx.quadraticCurveTo(680, 706, 775, 742);
      ctx.stroke();
      ctx.restore();
      ctx.restore();

      // 2. Front mossy boulders along bottom-left & center-front rim (including stone bridging the grass-terrace seam!)
      for (const r of this.frontRocks) {
        drawRock(ctx, r.x, r.y, r.rx, r.ry, r.rot, r.c1, r.c2, r.moss, r.seed);
      }
      drawRock(ctx, 548, 762, 54, 26, -0.14, '#9b9389', '#67615c', 0.68, 39);
      drawRock(ctx, 488, 786, 46, 22, 0.12, '#928a81', '#5f5a56', 0.72, 40);

      // 3. Spilled sparkling bath-salt granules on the right stone terrace (persistent accumulation!)
      for (let i = 0; i < this.spilledGrains.length; i++) {
        const g = this.spilledGrains[i];
        ctx.fillStyle = g.color;
        ctx.beginPath();
        ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Foreground corner ferns, mushrooms, wildflowers & fallen autumn leaves (matching assets/m03.jpg!)
      drawFern(ctx, -10, 650, 115, -0.55, '#4c7339', sway);
      drawFern(ctx, 18, 760, 128, -0.35, '#5f8746', sway * 1.1);
      drawFern(ctx, 165, 795, 108, -1.05, '#51783d', sway * 0.8);
      drawFern(ctx, 1190, 770, 118, Math.PI + 0.65, '#4b7238', -sway);

      // Cute mushrooms in bottom-left & bottom-right corners
      drawMushroom(ctx, 74, 595, 1.12, '#be7a43', -0.1);
      drawMushroom(ctx, 104, 610, 0.65, '#9d9590', 0.14);
      drawMushroom(ctx, 1158, 560, 1.05, '#c98244', 0.08);
      drawMushroom(ctx, 1134, 582, 0.68, '#b5743e', -0.12);
      drawMushroom(ctx, 1106, 744, 0.72, '#b97b4c', -0.05);

      // Colorful foreground wildflowers
      drawFlower(ctx, 64, 718, 12, '#b8d1f6');
      drawFlower(ctx, 112, 756, 10, '#f7b4c9');
      drawFlower(ctx, 198, 774, 9, '#f6c2d3');
      drawFlower(ctx, 1138, 766, 10, '#f5aac3');
      drawFlower(ctx, 1168, 738, 9, '#f8bed1');
      drawFlower(ctx, 1094, 776, 8, '#f6bfd2');

      // Decorative fallen autumn leaves resting on front stones
      drawAutumnLeaf(ctx, 276, 768, 20, -0.45, '#dd7133');
      drawAutumnLeaf(ctx, 636, 762, 18, 0.25, '#cf6932');
      drawAutumnLeaf(ctx, 560, 776, 14, -0.8, '#e3873b');

      // 5. Left foreground interactive toys (Petal Basket, Ducky Home, Bubble Gourd, Towel Tray)
      this._drawPetalBasket(ctx, time);
      if (!duckyInPool && (!draggingState || draggingState.kind !== 'ducky')) {
        // Draw rubber ducky perched cutely on its foreground stone
        Onsen.drawRubberDucky(ctx, this.duckyHome.x, this.duckyHome.y - 6, 1.0, 0, time, null);
      }
      this._drawBubbleGourd(ctx, time);
      this._drawTowelTray(ctx);

      // 6. Right foreground 5 wooden stave bath-salt mugs with wooden scoops (signature assets/m03.jpg feature!)
      // Sort back-to-front by y so perspective overlaps naturally
      const sortedMugs = [...this.mugs].sort((a, b) => a.y - b.y);
      for (const m of sortedMugs) {
        const isDraggingThis = draggingState && draggingState.kind === 'mug' && draggingState.pigmentIdx === m.pigmentIdx;
        this._drawSaltMug(ctx, m, time, isDraggingThis);
      }
    }

    _drawSaltMug(ctx, m, time, hideScoop) {
      const pig = Onsen.PIGMENTS[m.pigmentIdx];
      const sc = m.scale * (1 + m.bounce * 0.14);
      const liftY = -m.bounce * 10;

      ctx.save();
      ctx.translate(m.x, m.y + liftY);
      ctx.scale(sc, sc);

      // Soft ground shadow
      ctx.fillStyle = 'rgba(42, 30, 26, 0.30)';
      ctx.beginPath();
      ctx.ellipse(2, 34, 46, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Curved wooden mug handle on right side (exact match to assets/m03.jpg!)
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.fillStyle = '#9c6e46';
      ctx.beginPath();
      ctx.moveTo(35, -14);
      ctx.bezierCurveTo(60, -16, 62, 22, 32, 24);
      ctx.lineTo(30, 14);
      ctx.bezierCurveTo(48, 12, 46, -6, 33, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Wooden stave bucket body
      const bodyG = ctx.createLinearGradient(-40, 0, 40, 0);
      bodyG.addColorStop(0, '#8d623e');
      bodyG.addColorStop(0.35, '#bc8b5c');
      bodyG.addColorStop(0.75, '#a4754a');
      bodyG.addColorStop(1, '#795234');
      ctx.fillStyle = bodyG;
      ctx.beginPath();
      ctx.moveTo(-40, -24);
      ctx.quadraticCurveTo(-41, 24, -30, 32);
      ctx.quadraticCurveTo(0, 42, 30, 32);
      ctx.quadraticCurveTo(41, 24, 40, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Vertical wooden stave grooves
      ctx.strokeStyle = 'rgba(59, 43, 37, 0.5)';
      ctx.lineWidth = 1.4;
      for (const sx of [-24, -8, 9, 25]) {
        ctx.beginPath();
        ctx.moveTo(sx, -16);
        ctx.quadraticCurveTo(sx * 0.94, 14, sx * 0.84, 34);
        ctx.stroke();
      }

      // Rim oval (outer wood edge)
      ctx.fillStyle = '#c99c6e';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, -24, 40, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner dark wooden rim recess
      ctx.fillStyle = '#6f4c31';
      ctx.beginPath();
      ctx.ellipse(0, -24, 34, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Heaping mound of sparkling colored bath salts!
      const saltG = ctx.createRadialGradient(-6, -32, 3, 0, -24, 34);
      saltG.addColorStop(0, pig.sparkle);
      saltG.addColorStop(0.45, pig.light);
      saltG.addColorStop(1, `rgb(${pig.r}, ${pig.g}, ${pig.b})`);
      ctx.fillStyle = saltG;
      ctx.beginPath();
      ctx.moveTo(-32, -23);
      ctx.quadraticCurveTo(-18, -42, 0, -40);
      ctx.quadraticCurveTo(20, -42, 32, -23);
      ctx.quadraticCurveTo(0, -14, -32, -23);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(59, 43, 37, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Twinkling mineral salt crystals on top of the mound
      for (let k = 0; k < 10; k++) {
        const kx = -20 + ((k * 17) % 40);
        const ky = -24 - ((k * 7) % 13);
        const tw = 0.55 + 0.45 * Math.sin(time * 3.5 + k + m.pigmentIdx);
        ctx.fillStyle = `rgba(255, 255, 255, ${tw.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(kx, ky, 1.7 + (k % 2) * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cute wooden scoop tucked into the salts (unless player is currently dragging it!)
      if (!hideScoop) {
        ctx.save();
        ctx.translate(14, -34);
        ctx.rotate(0.46 + Math.sin(time * 2 + m.pigmentIdx) * 0.03);
        // Scoop bowl
        ctx.fillStyle = '#d3a572';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-9, -6, 18, 22, 5);
        ctx.fill();
        ctx.stroke();
        // Scoop handle
        ctx.fillStyle = '#c59562';
        ctx.beginPath();
        ctx.roundRect(-4.5, -34, 9, 30, 4);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    }

    _drawPetalBasket(ctx, time) {
      const b = this.petalBasket;
      const sc = 1 + b.bounce * 0.14;
      ctx.save();
      ctx.translate(b.x, b.y - b.bounce * 8);
      ctx.scale(sc, sc);

      // Shadow
      ctx.fillStyle = 'rgba(42, 30, 26, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 22, 42, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      // Woven bamboo basket bowl
      ctx.fillStyle = '#c59660';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-38, -6);
      ctx.quadraticCurveTo(-36, 22, 0, 24);
      ctx.quadraticCurveTo(36, 22, 38, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Woven criss-cross lines
      ctx.strokeStyle = 'rgba(92, 60, 34, 0.5)';
      ctx.lineWidth = 1.4;
      for (let x = -24; x <= 24; x += 12) {
        ctx.beginPath();
        ctx.moveTo(x, -4);
        ctx.lineTo(x * 0.78, 21);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-34, 6); ctx.quadraticCurveTo(0, 14, 34, 6);
      ctx.stroke();

      // Basket rim
      ctx.fillStyle = '#d9ad76';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, -6, 40, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Heaping pink sakura petals & autumn leaves inside!
      const sway = Math.sin(time * 2.2) * 0.06;
      drawAutumnLeaf(ctx, -14, -10, 13, -0.5 + sway, '#e27b38');
      drawAutumnLeaf(ctx, 14, -12, 12, 0.6 - sway, '#eb943c');
      const petals = [
        { x: -18, y: -15, r: 0.4, c: '#ffc4dc' },
        { x: -2,  y: -18, r: -0.2, c: '#ff9fc7' },
        { x: 10,  y: -15, r: 0.8, c: '#ffd4e6' },
        { x: -6,  y: -9,  r: 1.2, c: '#ffb5d4' },
        { x: 4,   y: -10, r: -0.6, c: '#ffe3ee' },
      ];
      for (const p of petals) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r + sway);
        ctx.fillStyle = p.c;
        ctx.strokeStyle = INK_SOFT;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 9, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    _drawBubbleGourd(ctx, time) {
      const g = this.bubbleGourd;
      const sc = 1 + g.bounce * 0.14;
      ctx.save();
      ctx.translate(g.x, g.y - g.bounce * 8);
      ctx.scale(sc, sc);

      // Shadow
      ctx.fillStyle = 'rgba(42, 30, 26, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 24, 30, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cute pearlescent ceramic soap bottle / gourd
      const grad = ctx.createRadialGradient(-8, -6, 3, 0, 2, 30);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.55, '#d6f2ff');
      grad.addColorStop(1, '#92c7e6');
      ctx.fillStyle = grad;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 6, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Upper bulb
      ctx.beginPath();
      ctx.arc(0, -14, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute wooden ribbon tie around waist
      ctx.strokeStyle = '#d96e8c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-11, -5);
      ctx.quadraticCurveTo(0, -1, 11, -5);
      ctx.stroke();

      // Floating iridescent preview bubbles bobbing above bottle neck
      for (let i = 0; i < 3; i++) {
        const bx = -10 + i * 10 + Math.sin(time * 2.5 + i) * 3;
        const by = -32 - i * 6 + Math.cos(time * 2.8 + i * 1.5) * 3.5;
        const br = 5.5 + (i % 2) * 2.5;
        ctx.fillStyle = 'rgba(240, 252, 255, 0.58)';
        ctx.strokeStyle = 'rgba(150, 215, 250, 0.85)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.arc(bx - br * 0.32, by - br * 0.32, br * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawTowelTray(ctx) {
      const t = this.towelTray;
      const sc = 1 + t.bounce * 0.14;
      ctx.save();
      ctx.translate(t.x, t.y - t.bounce * 8);
      ctx.scale(sc, sc);

      // Shadow
      ctx.fillStyle = 'rgba(42, 30, 26, 0.25)';
      ctx.beginPath();
      ctx.ellipse(0, 18, 38, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      // Small wooden tray
      ctx.fillStyle = '#b48658';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-36, 4, 72, 14, 5);
      ctx.fill();
      ctx.stroke();

      // Stack of 2 soft cream folded onsen towels
      for (let i = 0; i < 2; i++) {
        const ty = -6 - i * 11;
        ctx.fillStyle = i === 0 ? '#f7f0e2' : '#fffaf0';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.roundRect(-27 + i * 2, ty, 54 - i * 4, 13, 6);
        ctx.fill();
        ctx.stroke();
        // Cute pastel stripe
        ctx.fillStyle = i === 0 ? '#78b0d8' : '#e88aa6';
        ctx.fillRect(-23 + i * 2, ty + 4.5, 46 - i * 4, 3.2);
      }
      ctx.restore();
    }

    // Draw subtle watercolor paper grain overlay across entire viewport
    drawPaperOverlay(ctx, viewW, viewH) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'multiply';
      const pat = ctx.createPattern(this.paperCanvas, 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, viewW, viewH);
      }
      ctx.restore();
    }
  }

  // Reusable cute watercolor rubber ducky renderer (used both on stone ledge and floating in bath!)
  Onsen.drawRubberDucky = function drawRubberDucky(ctx, x, y, scale, rot, time, tintRGB) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(scale, scale);

    // Body
    const bodyG = ctx.createRadialGradient(-4, -4, 3, 0, 2, 22);
    bodyG.addColorStop(0, '#fff49c');
    bodyG.addColorStop(0.65, '#ffd742');
    bodyG.addColorStop(1, '#e8a820');
    ctx.fillStyle = bodyG;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.ellipse(0, 4, 18, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Soft waterline dye absorption on ducky's tummy!
    if (tintRGB && tintRGB.intensity > 0.05) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 4, 17, 11, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = `rgba(${Math.round(tintRGB.r)}, ${Math.round(tintRGB.g)}, ${Math.round(tintRGB.b)}, ${(tintRGB.intensity * 0.35).toFixed(2)})`;
      ctx.fillRect(-20, 6, 40, 12);
      ctx.restore();
    }

    // Cute wing curve
    ctx.strokeStyle = '#b97b18';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-2, 4, 8, 0.2, Math.PI - 0.3);
    ctx.stroke();

    // Tail flick
    ctx.fillStyle = '#ffda48';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-15, 0);
    ctx.lineTo(-22, -6);
    ctx.lineTo(-12, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Round head
    ctx.fillStyle = '#ffe158';
    ctx.beginPath();
    ctx.arc(10, -8, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Orange bill
    ctx.fillStyle = '#f28336';
    ctx.beginPath();
    ctx.ellipse(20, -6.5, 6, 3.6, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Expressive shiny eye
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(13, -10.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(13.8, -11.3, 0.85, 0, Math.PI * 2);
    ctx.fill();

    // Rosy cheek
    ctx.fillStyle = 'rgba(246, 134, 152, 0.55)';
    ctx.beginPath();
    ctx.ellipse(9.5, -5.5, 3, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  Onsen.Scenery = Scenery;
})();

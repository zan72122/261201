(function (global) {
  'use strict';

  const Garden = (global.Garden = global.Garden || {});
  const U = Garden.Utils;

  class World {
    constructor() {
      this.W = 1280;
      this.H = 800;
      this.time = 0;
      this.dayPhase = 0.0;
      this.windBase = 0.36;
      this.windGust = 0.0;
      this.sunPulse = 0;
      this.rainbowAlpha = 0;
      this.rainbowTarget = 0;

      this.paperPattern = null;
      this.backdropCanvas = null;
      this.furrowBaseCanvas = null;
      this.furrowPaths = [];

      this.clouds = [];
      this.raindrops = [];
      this.wetPatches = [];
      this.grassDewPatches = [];
      this.soilCrumbs = [];
      this.grassTufts = [];
      this.clovers = [];
      this.ambientMotes = [];
      this.furrows = [];
      this.plots = [];
      this.borderFlowers = [];
      this.shed = { x: 0, y: 0, scale: 1 };

      this._createPaperTexture();
    }

    _createPaperTexture() {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d');
      const img = ctx.createImageData(128, 128);
      const rand = U.mulberry32(90421);
      for (let i = 0; i < img.data.length; i += 4) {
        const n = 236 + Math.floor((rand() - 0.5) * 32);
        img.data[i] = n;
        img.data[i + 1] = n - 2;
        img.data[i + 2] = n - 7;
        img.data[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      ctx.strokeStyle = 'rgba(115, 95, 70, 0.07)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 45; i++) {
        const x = rand() * 128;
        const y = rand() * 128;
        const len = 8 + rand() * 20;
        const ang = rand() * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        ctx.stroke();
      }
      this.paperCanvas = c;
    }

    resize(W, H) {
      this.W = W;
      this.H = H;
      this.shed = {
        x: W * 0.105,
        y: H * 0.270,
        scale: Math.min(W / 1280, H / 800) * 1.0
      };

      const hadPlots = this.plots.length > 0;
      const oldPlants = hadPlots ? this.plots.map((p) => p.plant) : null;
      const oldMoisture = hadPlots ? this.plots.map((p) => p.moisture) : null;

      this._buildFurrowsAndPlots();
      if (oldPlants) {
        for (let i = 0; i < this.plots.length && i < oldPlants.length; i++) {
          this.plots[i].plant = oldPlants[i];
          this.plots[i].moisture = oldMoisture[i];
          if (this.plots[i].plant) {
            this.plots[i].plant.x = this.plots[i].x;
            this.plots[i].plant.y = this.plots[i].y;
            this.plots[i].plant.depthScale = this.plots[i].depthScale;
          }
        }
      }

      this._buildGrassAndClovers();
      this._buildBorderFlowers();
      if (this.clouds.length === 0) {
        this._initClouds();
      } else {
        this.clouds.forEach((c) => {
          c.y = U.clamp(c.ny * H, H * 0.035, H * 0.21);
        });
      }
      if (this.ambientMotes.length === 0) {
        this._initAmbientMotes();
      }

      this._bakeBackdrop();
      this._bakeFurrowsBase();
    }

    _initAmbientMotes() {
      this.ambientMotes = [];
      for (let i = 0; i < 38; i++) {
        this.ambientMotes.push({
          x: Math.random() * this.W,
          y: this.H * (0.14 + Math.random() * 0.72),
          r: 1.3 + Math.random() * 2.2,
          speedX: 5 + Math.random() * 11,
          speedY: (Math.random() - 0.5) * 6,
          phase: Math.random() * Math.PI * 2,
          gold: Math.random() > 0.25
        });
      }
    }

    _buildFurrowsAndPlots() {
      const W = this.W;
      const H = this.H;
      const specs = [
        { x0: 0.165, y0: 0.545, x1: 0.630, y1: 0.375, w0: 0.068, w1: 0.040, count: 10 },
        { x0: 0.205, y0: 0.665, x1: 0.725, y1: 0.445, w0: 0.080, w1: 0.048, count: 11 },
        { x0: 0.255, y0: 0.785, x1: 0.790, y1: 0.525, w0: 0.088, w1: 0.052, count: 11 },
        { x0: 0.465, y0: 0.855, x1: 0.835, y1: 0.625, w0: 0.088, w1: 0.054, count: 9 }
      ];

      this.furrows = [];
      this.plots = [];
      const rand = U.mulberry32(4041);
      let plotId = 0;

      specs.forEach((s, fi) => {
        const f = {
          index: fi,
          x0: s.x0 * W,
          y0: s.y0 * H,
          x1: s.x1 * W,
          y1: s.y1 * H,
          w0: s.w0 * H,
          w1: s.w1 * H,
          angle: Math.atan2((s.y1 - s.y0) * H, (s.x1 - s.x0) * W)
        };
        this.furrows.push(f);

        for (let i = 0; i < s.count; i++) {
          const t = (i + 0.55) / (s.count + 0.1);
          const jitterX = (rand() - 0.5) * W * 0.011;
          const jitterY = (rand() - 0.5) * H * 0.010;
          const px = U.lerp(f.x0, f.x1, t) + jitterX;
          const py = U.lerp(f.y0, f.y1, t) + jitterY;
          const depthScale = U.lerp(1.12 + fi * 0.05, 0.66 + fi * 0.04, t) * Math.min(W / 1280, H / 800);
          this.plots.push({
            id: plotId++,
            furrowIndex: fi,
            t,
            x: px,
            y: py,
            radius: U.lerp(f.w0, f.w1, t) * 0.66,
            depthScale,
            moisture: 0.10,
            wetVisual: 0.06,
            plant: null
          });
        }
      });
    }

    _buildGrassAndClovers() {
      const W = this.W;
      const H = this.H;
      const rand = U.mulberry32(7712);
      this.grassTufts = [];
      this.clovers = [];

      // Dense lush meadow grass blades framing the furrow seams & foreground
      for (let i = 0; i < 320; i++) {
        const x = rand() * W;
        const y = H * (0.33 + rand() * 0.66);
        const onFurrow = this.isPointOnFurrow(x, y, 0.72);
        if (onFurrow && rand() < 0.90) continue;
        const depth = U.clamp((y - H * 0.33) / (H * 0.67), 0, 1);
        const h = U.lerp(10, 32, depth) * (0.65 + rand() * 0.65) * (H / 800);
        const blades = 3 + Math.floor(rand() * 4);
        const hueShift = (rand() - 0.5) * 18;
        this.grassTufts.push({
          x,
          y,
          h,
          blades,
          phase: rand() * Math.PI * 2,
          lean: (rand() - 0.5) * 0.34,
          color: `hsl(${92 + hueShift}, ${40 + rand() * 16}%, ${32 + depth * 9 + rand() * 9}%)`
        });
      }
      this.grassTufts.sort((a, b) => a.y - b.y);

      // Cute storybook 3-leaf clovers & tiny wild buttercups around bottom-left watering can & paths (exact m04.jpg touch!)
      for (let i = 0; i < 56; i++) {
        const x = rand() * W;
        const y = H * (0.58 + rand() * 0.40);
        if (this.isPointOnFurrow(x, y, 0.95)) continue;
        this.clovers.push({
          x,
          y,
          r: (4.2 + rand() * 4.0) * (H / 800),
          rot: rand() * Math.PI * 2,
          hasTinyBloom: rand() < 0.42,
          bloomColor: U.pick(['#fff5a8', '#ffe3ec', '#d6ecff', '#fffdf2'])
        });
      }
    }

    _buildBorderFlowers() {
      const W = this.W;
      const H = this.H;
      const rand = U.mulberry32(5519);
      this.borderFlowers = [];

      // High-density botanical borders richly recreating the lush storybook tapestry of assets/m04.jpg!
      const clusters = [
        // Left lush purple lupine grove + hollyhock/cottage pinks & white daisies
        { nx: 0.014, ny: 0.49, sp: 'lupine', minBloom: 0, s: 1.18 },
        { nx: 0.036, ny: 0.54, sp: 'lupine', minBloom: 0, s: 1.28 },
        { nx: 0.062, ny: 0.56, sp: 'lupine', minBloom: 0, s: 1.32 },
        { nx: 0.090, ny: 0.52, sp: 'lupine', minBloom: 0, s: 1.24 },
        { nx: 0.118, ny: 0.49, sp: 'lupine', minBloom: 0, s: 1.16 },
        { nx: 0.145, ny: 0.46, sp: 'lupine', minBloom: 0, s: 1.04 },
        { nx: 0.172, ny: 0.44, sp: 'lupine', minBloom: 0, s: 0.94 },
        { nx: 0.025, ny: 0.62, sp: 'lupine', minBloom: 0, s: 1.20 },
        { nx: 0.056, ny: 0.63, sp: 'lupine', minBloom: 0, s: 1.14 },
        { nx: 0.088, ny: 0.59, sp: 'lupine', minBloom: 0, s: 1.08 },
        { nx: 0.118, ny: 0.56, sp: 'cornflower', minBloom: 0, s: 1.02 },
        { nx: 0.142, ny: 0.52, sp: 'cornflower', minBloom: 0, s: 0.94 },
        { nx: 0.016, ny: 0.41, sp: 'poppy', minBloom: 0, s: 0.92 },
        { nx: 0.045, ny: 0.40, sp: 'poppy', minBloom: 0, s: 0.88 },
        { nx: 0.072, ny: 0.39, sp: 'marigold', minBloom: 0, s: 0.84 },
        { nx: 0.098, ny: 0.38, sp: 'daisy', minBloom: 0, s: 0.82 },
        { nx: 0.128, ny: 0.38, sp: 'poppy', minBloom: 0, s: 0.80 },
        { nx: 0.158, ny: 0.37, sp: 'daffodil', minBloom: 0, s: 0.76 },
        { nx: 0.018, ny: 0.69, sp: 'daisy', minBloom: 0, s: 0.98 },
        { nx: 0.048, ny: 0.68, sp: 'cornflower', minBloom: 0, s: 0.95 },
        { nx: 0.082, ny: 0.67, sp: 'daisy', minBloom: 0, s: 0.92 },
        { nx: 0.015, ny: 0.77, sp: 'poppy', minBloom: 0, s: 0.90 },
        { nx: 0.032, ny: 0.84, sp: 'marigold', minBloom: 0, s: 0.92 },
        { nx: 0.018, ny: 0.91, sp: 'cornflower', minBloom: 0, s: 0.96 },
        { nx: 0.048, ny: 0.94, sp: 'daisy', minBloom: 0, s: 0.94 },
        { nx: 0.082, ny: 0.95, sp: 'poppy', minBloom: 0, s: 0.90 },
        { nx: 0.118, ny: 0.96, sp: 'cornflower', minBloom: 0, s: 0.90 },
        { nx: 0.148, ny: 0.95, sp: 'daisy', minBloom: 0, s: 0.86 },

        // Rich continuous far-back sunlit wildflower ribbon behind the furrows (exact m04.jpg mid-horizon!)
        { nx: 0.24, ny: 0.38, sp: 'lupine', minBloom: 0, s: 0.64 },
        { nx: 0.28, ny: 0.37, sp: 'poppy', minBloom: 0, s: 0.60 },
        { nx: 0.32, ny: 0.36, sp: 'daffodil', minBloom: 0, s: 0.60 },
        { nx: 0.36, ny: 0.36, sp: 'lupine', minBloom: 0, s: 0.66 },
        { nx: 0.39, ny: 0.35, sp: 'cornflower', minBloom: 0, s: 0.58 },
        { nx: 0.43, ny: 0.35, sp: 'daffodil', minBloom: 0, s: 0.62 },
        { nx: 0.47, ny: 0.34, sp: 'poppy', minBloom: 0, s: 0.62 },
        { nx: 0.51, ny: 0.34, sp: 'daisy', minBloom: 0, s: 0.58 },
        { nx: 0.55, ny: 0.35, sp: 'marigold', minBloom: 0, s: 0.60 },
        { nx: 0.59, ny: 0.35, sp: 'poppy', minBloom: 0, s: 0.62 },
        { nx: 0.63, ny: 0.36, sp: 'daffodil', minBloom: 0, s: 0.62 },
        { nx: 0.67, ny: 0.37, sp: 'marigold', minBloom: 0, s: 0.64 },
        { nx: 0.71, ny: 0.38, sp: 'poppy', minBloom: 0, s: 0.64 },
        { nx: 0.75, ny: 0.39, sp: 'daisy', minBloom: 0, s: 0.62 },
        { nx: 0.79, ny: 0.40, sp: 'daffodil', minBloom: 0, s: 0.66 },
        { nx: 0.83, ny: 0.42, sp: 'poppy', minBloom: 0, s: 0.70 },
        { nx: 0.87, ny: 0.43, sp: 'marigold', minBloom: 0, s: 0.72 },
        { nx: 0.91, ny: 0.44, sp: 'daisy', minBloom: 0, s: 0.74 },
        { nx: 0.95, ny: 0.46, sp: 'poppy', minBloom: 0, s: 0.78 },
        { nx: 0.98, ny: 0.48, sp: 'daisy', minBloom: 0, s: 0.76 },

        // Right & Bottom-Right Lush Storybook Bouquet (signature dense foreground of m04.jpg!)
        { nx: 0.845, ny: 0.52, sp: 'lupine', minBloom: 0, s: 1.04 },
        { nx: 0.880, ny: 0.54, sp: 'lupine', minBloom: 0, s: 1.14 },
        { nx: 0.916, ny: 0.56, sp: 'lupine', minBloom: 0, s: 1.20 },
        { nx: 0.952, ny: 0.58, sp: 'lupine', minBloom: 0, s: 1.24 },
        { nx: 0.982, ny: 0.62, sp: 'lupine', minBloom: 0, s: 1.18 },
        { nx: 0.818, ny: 0.62, sp: 'poppy', minBloom: 0, s: 1.14 },
        { nx: 0.860, ny: 0.65, sp: 'poppy', minBloom: 0, s: 1.22 },
        { nx: 0.905, ny: 0.67, sp: 'poppy', minBloom: 0, s: 1.26 },
        { nx: 0.948, ny: 0.69, sp: 'poppy', minBloom: 0, s: 1.22 },
        { nx: 0.982, ny: 0.72, sp: 'daisy', minBloom: 0, s: 1.16 },
        { nx: 0.768, ny: 0.71, sp: 'poppy', minBloom: 0, s: 1.22 },
        { nx: 0.812, ny: 0.74, sp: 'daffodil', minBloom: 0, s: 1.28 },
        { nx: 0.864, ny: 0.76, sp: 'daffodil', minBloom: 0, s: 1.32 },
        { nx: 0.916, ny: 0.77, sp: 'poppy', minBloom: 0, s: 1.24 },
        { nx: 0.962, ny: 0.79, sp: 'daisy', minBloom: 0, s: 1.20 },
        { nx: 0.710, ny: 0.80, sp: 'poppy', minBloom: 0, s: 1.24 },
        { nx: 0.758, ny: 0.82, sp: 'daffodil', minBloom: 0, s: 1.30 },
        { nx: 0.810, ny: 0.84, sp: 'daffodil', minBloom: 0, s: 1.28 },
        { nx: 0.864, ny: 0.85, sp: 'marigold', minBloom: 0, s: 1.32 },
        { nx: 0.918, ny: 0.86, sp: 'marigold', minBloom: 0, s: 1.32 },
        { nx: 0.968, ny: 0.88, sp: 'daisy', minBloom: 0, s: 1.24 },
        { nx: 0.592, ny: 0.91, sp: 'cornflower', minBloom: 0, s: 1.14 },
        { nx: 0.638, ny: 0.92, sp: 'cornflower', minBloom: 0, s: 1.20 },
        { nx: 0.686, ny: 0.92, sp: 'cornflower', minBloom: 0, s: 1.22 },
        { nx: 0.734, ny: 0.93, sp: 'daisy', minBloom: 0, s: 1.22 },
        { nx: 0.782, ny: 0.94, sp: 'cornflower', minBloom: 0, s: 1.22 },
        { nx: 0.832, ny: 0.95, sp: 'daisy', minBloom: 0, s: 1.24 },
        { nx: 0.884, ny: 0.95, sp: 'marigold', minBloom: 0, s: 1.34 },
        { nx: 0.936, ny: 0.96, sp: 'marigold', minBloom: 0, s: 1.32 },
        { nx: 0.982, ny: 0.96, sp: 'daisy', minBloom: 0, s: 1.20 },
        // Extra progressive blooms that unfurl as player cultivates!
        { nx: 0.662, ny: 0.86, sp: 'cornflower', minBloom: 5, s: 1.18 },
        { nx: 0.720, ny: 0.88, sp: 'poppy', minBloom: 6, s: 1.20 },
        { nx: 0.848, ny: 0.90, sp: 'daffodil', minBloom: 7, s: 1.24 },
        { nx: 0.908, ny: 0.91, sp: 'poppy', minBloom: 9, s: 1.22 }
      ];

      const baseScale = Math.min(W / 1280, H / 800);
      clusters.forEach((b, idx) => {
        const spDef = U.SPECIES[b.sp];
        const primary = U.adjustColor(spDef.color, (rand() - 0.5) * 14, (rand() - 0.5) * 8);
        this.borderFlowers.push({
          id: 'border_' + idx,
          x: b.nx * W,
          y: b.ny * H,
          species: b.sp,
          primary,
          secondary: spDef.accent,
          center: spDef.center,
          scale: b.s * baseScale,
          minBloom: b.minBloom,
          bloomProg: b.minBloom === 0 ? 1 : 0,
          phase: rand() * Math.PI * 2,
          wiggle: 0
        });
      });
      this.borderFlowers.sort((a, b) => a.y - b.y);
    }

    _initClouds() {
      const W = this.W;
      const H = this.H;
      // Layered drifting watercolor cloud bank (more clouds, varied heights & soft wisps!)
      this.clouds = [
        { x: W * 0.12, y: H * 0.080, ny: 0.080, scale: 1.18, speed: 6.8, rainTimer: 0, puff: 0, dragging: false, tint: 0 },
        { x: W * 0.34, y: H * 0.125, ny: 0.125, scale: 0.85, speed: 9.2, rainTimer: 0, puff: 0, dragging: false, tint: 1 },
        { x: W * 0.52, y: H * 0.058, ny: 0.058, scale: 1.38, speed: 5.0, rainTimer: 0, puff: 0, dragging: false, tint: 0 },
        { x: W * 0.72, y: H * 0.112, ny: 0.112, scale: 0.96, speed: 7.8, rainTimer: 0, puff: 0, dragging: false, tint: 1 },
        { x: W * 0.94, y: H * 0.072, ny: 0.072, scale: 1.05, speed: 6.2, rainTimer: 0, puff: 0, dragging: false, tint: 0 }
      ];
    }

    _traceOrganicCanopy(ctx, cx, cy, rx, ry, lobes, rand) {
      const pts = [];
      for (let i = 0; i < lobes; i++) {
        const a = (i / lobes) * Math.PI * 2;
        const rVar = 0.84 + rand() * 0.30;
        pts.push({
          x: cx + Math.cos(a) * rx * rVar,
          y: cy + Math.sin(a) * ry * rVar
        });
      }
      ctx.beginPath();
      for (let i = 0; i < lobes; i++) {
        const p0 = pts[i];
        const p1 = pts[(i + 1) % lobes];
        const mx = (p0.x + p1.x) * 0.5;
        const my = (p0.y + p1.y) * 0.5;
        const outAngle = Math.atan2(my - cy, mx - cx);
        const bulge = Math.min(rx, ry) * (0.18 + rand() * 0.12);
        const cpx = mx + Math.cos(outAngle) * bulge;
        const cpy = my + Math.sin(outAngle) * bulge;
        if (i === 0) ctx.moveTo(p0.x, p0.y);
        ctx.quadraticCurveTo(cpx, cpy, p1.x, p1.y);
      }
      ctx.closePath();
    }

    _paintOrganicTree(ctx, x, y, rx, ry, rand, sunlitSide) {
      ctx.save();
      ctx.strokeStyle = '#5c4632';
      ctx.lineWidth = Math.max(3, rx * 0.11);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y + ry * 1.45);
      ctx.quadraticCurveTo(x + (sunlitSide > 0 ? 5 : -5), y + ry * 0.6, x, y + ry * 0.05);
      ctx.stroke();

      ctx.lineWidth = Math.max(1.8, rx * 0.055);
      ctx.beginPath();
      ctx.moveTo(x, y + ry * 0.55);
      ctx.lineTo(x - rx * 0.32, y + ry * 0.18);
      ctx.moveTo(x, y + ry * 0.45);
      ctx.lineTo(x + rx * 0.28, y + ry * 0.12);
      ctx.stroke();

      this._traceOrganicCanopy(ctx, x, y, rx, ry, 12, rand);
      ctx.save();
      const grad = ctx.createRadialGradient(
        x + sunlitSide * rx * 0.35,
        y - ry * 0.35,
        rx * 0.12,
        x - sunlitSide * rx * 0.15,
        y + ry * 0.15,
        rx * 1.28
      );
      if (sunlitSide > 0) {
        grad.addColorStop(0, '#dde79c');
        grad.addColorStop(0.45, '#a2c372');
        grad.addColorStop(0.85, '#719653');
        grad.addColorStop(1, '#557840');
      } else {
        grad.addColorStop(0, '#e8eea4');
        grad.addColorStop(0.45, '#b6d27d');
        grad.addColorStop(0.85, '#82a75c');
        grad.addColorStop(1, '#5e8246');
      }
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(58, 46, 32, 0.42)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.clip();
      for (let i = 0; i < 48; i++) {
        const dx = (rand() - 0.5) * rx * 1.8;
        const dy = (rand() - 0.5) * ry * 1.7;
        const lr = (6 + rand() * 14) * (rx / 90);
        ctx.fillStyle = dy < 0 ? 'rgba(238, 245, 172, 0.30)' : 'rgba(62, 92, 44, 0.24)';
        ctx.beginPath();
        ctx.ellipse(x + dx, y + dy, lr * 1.4, lr * 0.75, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.restore();
    }

    _paintOrganicHedgerow(ctx, points, hScale, rand) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y + 18 * hScale);
      for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[i];
        const p1 = points[i + 1];
        const mx = (p0.x + p1.x) * 0.5;
        const my = (p0.y + p1.y) * 0.5 - (10 + rand() * 17) * hScale;
        ctx.quadraticCurveTo(mx, my, p1.x, p1.y);
      }
      ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y + 22 * hScale);
      ctx.closePath();

      const g = ctx.createLinearGradient(0, points[0].y - 25 * hScale, 0, points[0].y + 20 * hScale);
      g.addColorStop(0, '#bed68c');
      g.addColorStop(0.55, '#8cb167');
      g.addColorStop(1, '#668b4d');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(60, 80, 46, 0.34)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    _bakeBackdrop() {
      const W = this.W;
      const H = this.H;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const ctx = c.getContext('2d');
      const rand = U.mulberry32(31415);

      ctx.save();

      // 1. Far misty blue-sage hills
      const farGrad = ctx.createLinearGradient(0, H * 0.16, 0, H * 0.35);
      farGrad.addColorStop(0, '#c0d7c4');
      farGrad.addColorStop(1, '#98b893');
      ctx.fillStyle = farGrad;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.31);
      ctx.bezierCurveTo(W * 0.18, H * 0.18, W * 0.36, H * 0.17, W * 0.53, H * 0.23);
      ctx.bezierCurveTo(W * 0.68, H * 0.17, W * 0.85, H * 0.18, W, H * 0.24);
      ctx.lineTo(W, H * 0.42);
      ctx.lineTo(0, H * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(72, 92, 68, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // 2. Mid sunlit rolling lime-meadow hill
      const midGrad = ctx.createLinearGradient(0, H * 0.19, W, H * 0.38);
      midGrad.addColorStop(0, '#a6c680');
      midGrad.addColorStop(0.5, '#c9dc96');
      midGrad.addColorStop(1, '#e6ecae');
      ctx.fillStyle = midGrad;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.26);
      ctx.bezierCurveTo(W * 0.21, H * 0.17, W * 0.43, H * 0.22, W * 0.62, H * 0.29);
      ctx.bezierCurveTo(W * 0.78, H * 0.21, W * 0.90, H * 0.20, W, H * 0.23);
      ctx.lineTo(W, H * 0.48);
      ctx.lineTo(0, H * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(65, 86, 52, 0.26)';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Organic hedgerows along hill crests
      const hedge1 = [];
      for (let i = 0; i <= 16; i++) {
        const hx = W * (0.16 + (i / 16) * 0.38);
        const hy = H * (0.215 + Math.sin(i * 0.42) * 0.015 + i * 0.0022);
        hedge1.push({ x: hx, y: hy });
      }
      this._paintOrganicHedgerow(ctx, hedge1, H / 800, rand);

      const hedge2 = [];
      for (let i = 0; i <= 16; i++) {
        const hx = W * (0.50 + (i / 16) * 0.38);
        const hy = H * (0.275 - Math.sin((i / 16) * Math.PI) * 0.018 - (i / 16) * 0.032);
        hedge2.push({ x: hx, y: hy });
      }
      this._paintOrganicHedgerow(ctx, hedge2, H / 800, rand);

      // 3. Main sunlit hillside meadow
      const meadowGrad = ctx.createLinearGradient(W * 0.88, H * 0.28, W * 0.12, H);
      meadowGrad.addColorStop(0, '#e8eda8');
      meadowGrad.addColorStop(0.28, '#c4d986');
      meadowGrad.addColorStop(0.62, '#99b963');
      meadowGrad.addColorStop(1, '#739749');
      ctx.fillStyle = meadowGrad;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.34);
      ctx.bezierCurveTo(W * 0.30, H * 0.29, W * 0.66, H * 0.30, W, H * 0.34);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      // Soft diagonal watercolor meadow washes
      for (let i = 0; i < 32; i++) {
        const y = H * (0.35 + (i / 32) * 0.63);
        const x = rand() * W;
        const len = (140 + rand() * 280) * (W / 1280);
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(238, 244, 168, 0.20)' : 'rgba(88, 126, 52, 0.15)';
        ctx.lineWidth = (14 + rand() * 22) * (H / 800);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x - len * 0.5, y + len * 0.12);
        ctx.quadraticCurveTo(x, y - 6, x + len * 0.5, y - len * 0.12);
        ctx.stroke();
      }

      // Rich distant wildflower meadow tapestry along the mid-horizon (exact m04.jpg depth & abundance!)
      const meadowDots = ['#f27c8e', '#ffe066', '#8d72dc', '#6c98e8', '#fffef4', '#f79c38', '#f5a9bc'];
      for (let i = 0; i < 190; i++) {
        const mx = W * (0.14 + rand() * 0.84);
        const my = H * (0.315 + rand() * 0.105);
        const mr = (1.6 + rand() * 3.0) * (H / 800);
        ctx.fillStyle = meadowDots[Math.floor(rand() * meadowDots.length)];
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Dense dark botanical foliage beds anchoring left, back-ridge & bottom-right flower bouquets!
      this._paintFoliageBed(ctx, W * 0.08, H * 0.56, W * 0.14, H * 0.24, rand, 80);
      this._paintFoliageBed(ctx, W * 0.87, H * 0.80, W * 0.24, H * 0.26, rand, 110);
      this._paintFoliageBed(ctx, W * 0.62, H * 0.38, W * 0.36, H * 0.06, rand, 75);
      this._paintFoliageBed(ctx, W * 0.08, H * 0.90, W * 0.12, H * 0.09, rand, 35);

      // 4. Framing organic watercolor trees
      this._paintOrganicTree(ctx, W * 0.025, H * 0.13, W * 0.095, H * 0.125, rand, 1);
      this._paintOrganicTree(ctx, W * 0.115, H * 0.165, W * 0.075, H * 0.095, rand, 1);
      this._paintOrganicTree(ctx, W * 0.185, H * 0.215, W * 0.055, H * 0.072, rand, 1);
      this._paintOrganicTree(ctx, W * 0.03, H * 0.285, W * 0.068, H * 0.082, rand, 1);

      this._paintOrganicTree(ctx, W * 0.965, H * 0.16, W * 0.095, H * 0.125, rand, -1);
      this._paintOrganicTree(ctx, W * 0.895, H * 0.225, W * 0.072, H * 0.090, rand, -1);
      this._paintOrganicTree(ctx, W * 0.835, H * 0.260, W * 0.052, H * 0.064, rand, -1);

      // 5. Cozy Wooden Garden Shed nestled into left hillside trees
      this._paintGardenShed(ctx, this.shed.x, this.shed.y, this.shed.scale);

      ctx.restore();
      this.backdropCanvas = c;
    }

    _paintFoliageBed(ctx, cx, cy, rx, ry, rand, count) {
      ctx.save();
      const n = count || 60;
      for (let i = 0; i < n; i++) {
        const ang = rand() * Math.PI * 2;
        const rr = Math.sqrt(rand());
        const lx = cx + Math.cos(ang) * rx * rr;
        const ly = cy + Math.sin(ang) * ry * rr;
        const len = (14 + rand() * 26) * (this.H / 800);
        const rot = -Math.PI * 0.5 + (rand() - 0.5) * 1.45;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        ctx.fillStyle = rand() > 0.45 ? 'rgba(62, 108, 42, 0.62)' : 'rgba(98, 142, 60, 0.54)';
        ctx.beginPath();
        ctx.ellipse(0, -len * 0.5, len * 0.25, len * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    _paintGardenShed(ctx, x, y, s) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);

      ctx.fillStyle = 'rgba(48, 62, 34, 0.26)';
      ctx.beginPath();
      ctx.ellipse(2, 42, 46, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      const wallGrad = ctx.createLinearGradient(-32, -16, 34, 40);
      wallGrad.addColorStop(0, '#cc9f72');
      wallGrad.addColorStop(0.55, '#b68658');
      wallGrad.addColorStop(1, '#8e643e');
      ctx.fillStyle = wallGrad;
      ctx.strokeStyle = U.INK.dark;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-30, -10);
      ctx.lineTo(30, -10);
      ctx.lineTo(32, 38);
      ctx.lineTo(-32, 38);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(65, 43, 25, 0.34)';
      ctx.lineWidth = 1.1;
      for (let px = -20; px <= 20; px += 10) {
        ctx.beginPath();
        ctx.moveTo(px, -9);
        ctx.lineTo(px + (px > 0 ? 1 : -1), 37);
        ctx.stroke();
      }

      ctx.fillStyle = '#755033';
      ctx.strokeStyle = U.INK.dark;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-11, 38);
      ctx.lineTo(-11, 12);
      ctx.arc(0, 12, 11, Math.PI, 0);
      ctx.lineTo(11, 38);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f2c864';
      ctx.beginPath();
      ctx.arc(6, 22, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#523824';
      ctx.beginPath();
      ctx.arc(0, -18, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = U.INK.dark;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.strokeStyle = '#6c492d';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(8, -5);
      ctx.stroke();

      const roofGrad = ctx.createLinearGradient(0, -48, 0, -6);
      roofGrad.addColorStop(0, '#c87556');
      roofGrad.addColorStop(0.7, '#aa5b42');
      roofGrad.addColorStop(1, '#844231');
      ctx.fillStyle = roofGrad;
      ctx.strokeStyle = U.INK.dark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-42, -6);
      ctx.lineTo(0, -44);
      ctx.lineTo(42, -6);
      ctx.lineTo(35, -3);
      ctx.lineTo(0, -34);
      ctx.lineTo(-35, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#89ad5e';
      ctx.beginPath();
      ctx.ellipse(-15, -24, 9, 4, -0.65, 0, Math.PI * 2);
      ctx.ellipse(16, -22, 8, 3.5, 0.65, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#b48a5f';
      ctx.strokeStyle = U.INK.dark;
      ctx.lineWidth = 1.4;
      ctx.fillRect(36, 18, 7, 22);
      ctx.strokeRect(36, 18, 7, 22);
      ctx.fillRect(49, 20, 7, 20);
      ctx.strokeRect(49, 20, 7, 20);
      ctx.fillRect(32, 24, 28, 4.5);
      ctx.strokeRect(32, 24, 28, 4.5);

      ctx.restore();
    }

    _bakeFurrowsBase() {
      const W = this.W;
      const H = this.H;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const ctx = c.getContext('2d');
      const rand = U.mulberry32(88201);
      this.furrowPaths = [];

      this.furrows.forEach((f) => {
        const dx = f.x1 - f.x0;
        const dy = f.y1 - f.y0;
        const len = Math.sqrt(dx * dx + dy * dy);
        const nx = -dy / len;
        const ny = dx / len;

        const steps = 22;
        const topPts = [];
        const botPts = [];
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const cx = U.lerp(f.x0, f.x1, t);
          const cy = U.lerp(f.y0, f.y1, t);
          const endCap = Math.sin(Math.min(1, t * 7) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - t) * 7) * Math.PI * 0.5);
          const halfW = U.lerp(f.w0, f.w1, t) * 0.5 * (0.45 + 0.55 * endCap);
          const wobbleTop = (rand() - 0.5) * halfW * 0.24;
          const wobbleBot = (rand() - 0.5) * halfW * 0.24;
          topPts.push({ x: cx + nx * (halfW + wobbleTop), y: cy + ny * (halfW + wobbleTop) });
          botPts.push({ x: cx - nx * (halfW + wobbleBot), y: cy - ny * (halfW + wobbleBot) });
        }

        const path = new Path2D();
        topPts.forEach((p, idx) => (idx === 0 ? path.moveTo(p.x, p.y) : path.lineTo(p.x, p.y)));
        for (let i = botPts.length - 1; i >= 0; i--) path.lineTo(botPts[i].x, botPts[i].y);
        path.closePath();
        this.furrowPaths.push(path);

        ctx.save();
        ctx.save();
        ctx.translate(0, 4.5);
        ctx.fillStyle = 'rgba(40, 56, 24, 0.30)';
        ctx.fill(path);
        ctx.restore();

        // Warm lighter dry soil base so wet dark espresso soaking contrast pops unmistakably for a 5yo!
        const soilGrad = ctx.createLinearGradient(f.x0, f.y0 + f.w0 * 0.5, f.x1, f.y1 - f.w1 * 0.5);
        soilGrad.addColorStop(0, '#725138');
        soilGrad.addColorStop(0.5, '#846044');
        soilGrad.addColorStop(1, '#946e4f');
        ctx.fillStyle = soilGrad;
        ctx.fill(path);

        ctx.save();
        ctx.clip(path);

        ctx.strokeStyle = 'rgba(192, 152, 114, 0.38)';
        ctx.lineWidth = f.w0 * 0.34;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(f.x0, f.y0 - f.w0 * 0.1);
        ctx.lineTo(f.x1, f.y1 - f.w1 * 0.1);
        ctx.stroke();

        for (let i = 0; i < 145; i++) {
          const t = rand();
          const cx = U.lerp(f.x0, f.x1, t);
          const cy = U.lerp(f.y0, f.y1, t);
          const hw = U.lerp(f.w0, f.w1, t) * 0.46;
          const off = (rand() - 0.5) * 2 * hw;
          const px = cx + nx * off;
          const py = cy + ny * off;
          const r = (1.5 + rand() * 3.8) * U.lerp(1.0, 0.65, t);
          ctx.fillStyle = rand() > 0.32 ? 'rgba(64, 42, 26, 0.40)' : 'rgba(196, 162, 126, 0.44)';
          ctx.beginPath();
          ctx.ellipse(px, py, r * 1.45, r * 0.85, f.angle + (rand() - 0.5) * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        ctx.strokeStyle = 'rgba(64, 44, 28, 0.60)';
        ctx.lineWidth = 1.6;
        ctx.stroke(path);
        ctx.restore();
      });

      this.furrowBaseCanvas = c;
    }

    isPointOnFurrow(x, y, radiusFactor) {
      const rf = radiusFactor || 1.0;
      for (let i = 0; i < this.furrows.length; i++) {
        const f = this.furrows[i];
        const dx = f.x1 - f.x0;
        const dy = f.y1 - f.y0;
        const lenSq = dx * dx + dy * dy;
        const t = U.clamp(((x - f.x0) * dx + (y - f.y0) * dy) / lenSq, 0, 1);
        const px = f.x0 + dx * t;
        const py = f.y0 + dy * t;
        const hw = U.lerp(f.w0, f.w1, t) * 0.55 * rf;
        if (U.dist(x, y, px, py) <= hw) return true;
      }
      return false;
    }

    findNearestPlot(x, y, maxDist) {
      let best = null;
      let bestD = maxDist || 9999;
      for (let i = 0; i < this.plots.length; i++) {
        const p = this.plots[i];
        const d = U.dist(x, y, p.x, p.y);
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
      return best;
    }

    findNeighborPlants(plot, radius) {
      const list = [];
      for (let i = 0; i < this.plots.length; i++) {
        const p = this.plots[i];
        if (p === plot || !p.plant) continue;
        if (U.dist(plot.x, plot.y, p.x, p.y) <= radius) {
          list.push(p.plant);
        }
      }
      return list;
    }

    // Create a planting plot at the EXACT tapped (x, y) on either an empty furrow OR open meadow grass!
    createCustomPlotAt(x, y) {
      const H = this.H;
      const W = this.W;
      const onFurrow = this.isPointOnFurrow(x, y, 1.15);
      const depth = U.clamp((y - H * 0.34) / (H * 0.60), 0, 1);
      const depthScale = U.lerp(0.76, 1.16, depth) * Math.min(W / 1280, H / 800);
      let furrowIndex = -1;
      if (onFurrow) {
        let bestD = 9999;
        for (let i = 0; i < this.furrows.length; i++) {
          const f = this.furrows[i];
          const dx = f.x1 - f.x0;
          const dy = f.y1 - f.y0;
          const t = U.clamp(((x - f.x0) * dx + (y - f.y0) * dy) / (dx * dx + dy * dy), 0, 1);
          const d = U.dist(x, y, f.x0 + dx * t, f.y0 + dy * t);
          if (d < bestD) { bestD = d; furrowIndex = i; }
        }
      }
      const plot = {
        id: this.plots.length + 1000,
        furrowIndex,
        isLawnPlot: !onFurrow,
        isPlayerSpot: true,
        t: 0.5,
        x,
        y,
        radius: 30 * depthScale,
        depthScale,
        moisture: 0.10,
        wetVisual: 0.06,
        plant: null
      };
      this.plots.push(plot);
      return plot;
    }

    addWaterAt(x, y, amount, isFromRain) {
      const onSoil = this.isPointOnFurrow(x, y, 1.25);
      // Player watering creates deep, long-lasting dark wet soil patches (~3+ minutes! Still clearly dark at 60s+!)
      // Gentle rain adds only soft moisture without crowding out or masking player watering marks.
      if (!isFromRain) {
        let merged = false;
        for (let i = 0; i < this.wetPatches.length; i++) {
          const wp = this.wetPatches[i];
          if (U.dist(x, y, wp.x, wp.y) < wp.targetR * 0.78) {
            wp.targetR = Math.min(wp.maxR, wp.targetR + amount * 22);
            wp.age = 0; // Refresh 3-minute timer!
            wp.wetness = Math.min(1.6, wp.wetness + amount * 0.9);
            wp.puddle = Math.min(1.0, wp.puddle + amount * 0.55);
            merged = true;
            break;
          }
        }
        if (!merged) {
          if (this.wetPatches.length >= 120) this.wetPatches.shift();
          this.wetPatches.push({
            x,
            y,
            onSoil,
            r: 12,
            targetR: Math.max(38 * (this.H / 800), 28 + amount * 24),
            maxR: 72 * (this.H / 800),
            age: 0,
            duration: 185, // 3+ minutes total visible wetness!
            wetness: Math.max(1.15, Math.min(1.6, 1.15 + amount * 0.65)),
            puddle: Math.max(0.55, amount > 0.08 ? 0.72 : 0.55),
            rot: -0.35 + (Math.random() - 0.5) * 0.18
          });
        }
      }

      const reach = (isFromRain ? 55 : 108) * (this.H / 800);
      for (let i = 0; i < this.plots.length; i++) {
        const p = this.plots[i];
        const d = U.dist(x, y, p.x, p.y);
        if (d < reach) {
          const falloff = 1 - d / reach;
          const mult = isFromRain ? 0.25 : 1.45;
          const add = amount * falloff * mult;
          p.moisture = U.clamp(p.moisture + add, 0, 2.4);
          if (p.plant) {
            p.plant.receiveWater(add);
          }
        }
      }
    }

    spawnSoilCrumble(x, y, count) {
      const n = count || 6;
      for (let i = 0; i < n; i++) {
        if (this.soilCrumbs.length > 90) break;
        const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
        const spd = 25 + Math.random() * 55;
        this.soilCrumbs.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 8,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 15,
          groundY: y + 4 + Math.random() * 14,
          r: 2 + Math.random() * 3,
          life: 1.0,
          settled: false,
          color: Math.random() > 0.4 ? '#4d321f' : '#8a6445'
        });
      }
    }

    triggerBreeze(strength) {
      this.windGust = Math.max(this.windGust, strength || 1.25);
      Garden.Sound.playBreeze();
    }

    triggerSunPulse() {
      this.sunPulse = 1.0;
      Garden.Sound.playSunChime();
    }

    triggerSunshower(cloud) {
      const target = cloud || this.clouds[Math.floor(Math.random() * this.clouds.length)];
      if (target) {
        target.rainTimer = Math.max(target.rainTimer, 8.5);
        target.puff = 1.0;
      }
    }

    windAt(x) {
      const wave = Math.sin(this.time * 1.45 - x * 0.0042) * 0.65 + Math.sin(this.time * 2.7 - x * 0.009) * 0.35;
      const gustWave = Math.sin(this.time * 2.1 - x * 0.0055) * 0.5 + 0.5;
      return this.windBase * wave + this.windGust * (0.45 + 0.9 * gustWave);
    }

    getSunPosition() {
      return { x: this.W * 0.87, y: this.H * 0.042 };
    }

    update(dt, bloomCount) {
      this.time += dt;
      // Richer natural sunlit golden-hour & breezy brightness progression (~110s gentle loop)
      this.dayPhase = (this.dayPhase + dt / 110) % 1.0;

      this.windGust = Math.max(0, this.windGust - dt * 0.42);
      this.sunPulse = Math.max(0, this.sunPulse - dt * 0.72);

      let rainingIntensity = 0;
      for (let i = 0; i < this.clouds.length; i++) {
        const c = this.clouds[i];
        if (!c.dragging) {
          c.x += (c.speed + this.windGust * 20) * dt;
          if (c.x > this.W + 170) c.x = -170;
          if (c.x < -180) c.x = this.W + 160;
        }
        c.puff = Math.max(0, c.puff - dt * 1.6);

        if (c.rainTimer > 0) {
          c.rainTimer -= dt;
          rainingIntensity = Math.max(rainingIntensity, Math.min(1, c.rainTimer * 0.4));
          if (Math.random() < dt * 28 && this.raindrops.length < 100) {
            const rx = c.x + (Math.random() - 0.5) * 125 * c.scale;
            const ry = c.y + 18 * c.scale;
            const targetY = this.H * (0.42 + Math.random() * 0.45);
            this.raindrops.push({
              x: rx,
              y: ry,
              vx: -28 - this.windGust * 20,
              vy: 295 + Math.random() * 90,
              targetY
            });
          }
          if (c.rainTimer <= 0) {
            this.rainbowTarget = 1.0;
          }
        }
      }
      Garden.Sound.setRainLevel(rainingIntensity);

      if (this.rainbowTarget > 0) {
        this.rainbowAlpha = Math.min(1, this.rainbowAlpha + dt * 0.35);
        if (this.rainbowAlpha >= 0.99) {
          this.rainbowTarget = Math.max(0, this.rainbowTarget - dt * 0.055);
        }
      } else {
        this.rainbowAlpha = Math.max(0, this.rainbowAlpha - dt * 0.11);
      }

      for (let i = this.raindrops.length - 1; i >= 0; i--) {
        const r = this.raindrops[i];
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        if (r.y >= r.targetY) {
          this.addWaterAt(r.x, r.y, 0.14, true);
          this.raindrops.splice(i, 1);
        }
      }

      // Wet soil patches stay unmistakably DARK for 75s+, then gently dry over 3+ minutes (185s)!
      for (let i = this.wetPatches.length - 1; i >= 0; i--) {
        const wp = this.wetPatches[i];
        wp.r += (wp.targetR - wp.r) * Math.min(1, dt * 3.0);
        wp.age += dt;
        const dur = wp.duration || 185;
        if (wp.age <= 75) {
          // Hold rich dark wet look & glistening sheen clearly past the 60-second mark!
          wp.displayAlpha = 1.0 - (wp.age / 75) * 0.14;
          wp.displayPuddle = Math.max(0.32, wp.puddle * (1.0 - (wp.age / 75) * 0.45));
        } else {
          const fadeT = U.clamp((wp.age - 75) / (dur - 75), 0, 1);
          wp.displayAlpha = (1 - fadeT) * 0.86;
          wp.displayPuddle = Math.max(0, (1 - fadeT * 1.6) * 0.32);
        }
        if (wp.age >= dur) {
          this.wetPatches.splice(i, 1);
        }
      }

      for (let i = this.grassDewPatches.length - 1; i >= 0; i--) {
        this.grassDewPatches[i].life -= dt;
        if (this.grassDewPatches[i].life <= 0) this.grassDewPatches.splice(i, 1);
      }

      for (let i = 0; i < this.plots.length; i++) {
        const p = this.plots[i];
        p.moisture = Math.max(0.06, p.moisture - dt * 0.0020);
        p.wetVisual += (p.moisture - p.wetVisual) * Math.min(1, dt * 3.2);
      }

      for (let i = this.soilCrumbs.length - 1; i >= 0; i--) {
        const s = this.soilCrumbs[i];
        if (!s.settled) {
          s.vy += 260 * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          if (s.y >= s.groundY) {
            s.y = s.groundY;
            s.settled = true;
          }
        } else {
          s.life -= dt * 0.35;
          if (s.life <= 0) this.soilCrumbs.splice(i, 1);
        }
      }

      for (let i = 0; i < this.ambientMotes.length; i++) {
        const m = this.ambientMotes[i];
        m.x += (m.speedX + this.windAt(m.x) * 14) * dt;
        m.y += (m.speedY + Math.sin(this.time * 1.4 + m.phase) * 7) * dt;
        if (m.x > this.W + 20) m.x = -20;
        if (m.x < -20) m.x = this.W + 20;
        if (m.y < this.H * 0.12) m.y = this.H * 0.86;
        if (m.y > this.H * 0.90) m.y = this.H * 0.15;
      }

      for (let i = 0; i < this.borderFlowers.length; i++) {
        const b = this.borderFlowers[i];
        if (bloomCount >= b.minBloom && b.bloomProg < 1) {
          b.bloomProg = Math.min(1, b.bloomProg + dt * 0.45);
        }
        b.wiggle = Math.max(0, b.wiggle - dt * 2.2);
      }
    }

    drawSkyAndBackdrop(ctx) {
      const W = this.W;
      const H = this.H;

      // Luminous pastel watercolor sky wash (matching m04.jpg cerulean-to-warm-gold gradient + gentle light cycles)
      const goldenHour = Math.sin(this.dayPhase * Math.PI * 2 - 0.6) * 0.5 + 0.5;
      const skyTop = U.mixFloralColors(U.hexToRgb('#94c2df'), U.hexToRgb('#b4c8e6'), goldenHour * 0.38);
      const skyMid = U.mixFloralColors(U.hexToRgb('#d8e8e2'), U.hexToRgb('#fae0c0'), goldenHour * 0.45);
      const skySun = U.mixFloralColors(U.hexToRgb('#fff5c6'), U.hexToRgb('#ffe2a6'), goldenHour * 0.42);

      const skyGrad = ctx.createLinearGradient(0, 0, W * 0.92, H * 0.34);
      skyGrad.addColorStop(0, U.rgbStr(skyTop));
      skyGrad.addColorStop(0.52, U.rgbStr(skyMid));
      skyGrad.addColorStop(1, U.rgbStr(skySun));
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H * 0.40);

      this._drawClouds(ctx);

      if (this.rainbowAlpha > 0.01) {
        this._drawRainbow(ctx, this.rainbowAlpha * 0.46);
      }

      this._drawSunbeams(ctx, goldenHour);

      if (this.backdropCanvas) {
        ctx.drawImage(this.backdropCanvas, 0, 0);
      }

      this._drawCloudShadows(ctx);

      if (this.furrowBaseCanvas) {
        ctx.drawImage(this.furrowBaseCanvas, 0, 0);
      }

      this._drawWetSoil(ctx);
      this._drawSoilCrumbs(ctx);
    }

    _drawSunbeams(ctx, goldenHour) {
      const sun = this.getSunPosition();
      const pulse = 1 + Math.sin(this.time * 0.9) * 0.10 + this.sunPulse * 0.48;
      ctx.save();

      const glowR = Math.max(this.W, this.H) * (0.42 + this.sunPulse * 0.12);
      const rad = ctx.createRadialGradient(sun.x, sun.y, 14, sun.x, sun.y, glowR);
      rad.addColorStop(0, 'rgba(255, 253, 228, 0.98)');
      rad.addColorStop(0.24, `rgba(255, 238, 174, ${(0.64 + goldenHour * 0.12).toFixed(2)})`);
      rad.addColorStop(0.56, 'rgba(255, 230, 162, 0.24)');
      rad.addColorStop(1, 'rgba(255, 230, 162, 0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, this.W, this.H * 0.60);

      // Iconic bold diagonal crepuscular sunbeams from top-right (signature look of m04.jpg!)
      const rayAngles = [1.94, 2.09, 2.24, 2.38, 2.52, 2.66, 2.80, 2.94, 3.07];
      rayAngles.forEach((baseAng, idx) => {
        const sway = Math.sin(this.time * 0.34 + idx * 1.05) * 0.018;
        const ang = baseAng + sway;
        const spread = 0.042 + (idx % 2) * 0.022;
        const rayLen = this.W * (0.58 + (idx % 3) * 0.11);
        const alpha = (0.34 + (idx % 2) * 0.13) * pulse;

        const g = ctx.createLinearGradient(
          sun.x,
          sun.y,
          sun.x + Math.cos(ang) * rayLen,
          sun.y + Math.sin(ang) * rayLen
        );
        g.addColorStop(0, `rgba(255, 250, 212, ${Math.min(0.76, alpha).toFixed(3)})`);
        g.addColorStop(0.52, `rgba(255, 238, 178, ${(alpha * 0.48).toFixed(3)})`);
        g.addColorStop(1, 'rgba(255, 236, 172, 0)');

        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(sun.x, sun.y);
        ctx.lineTo(sun.x + Math.cos(ang - spread) * rayLen, sun.y + Math.sin(ang - spread) * rayLen);
        ctx.lineTo(sun.x + Math.cos(ang + spread) * rayLen, sun.y + Math.sin(ang + spread) * rayLen);
        ctx.closePath();
        ctx.fill();
      });

      ctx.restore();
    }

    _drawRainbow(ctx, alpha) {
      const cx = this.W * 0.52;
      const cy = this.H * 0.42;
      const baseR = this.W * 0.36;
      const bands = [
        'rgba(245, 132, 138, 0.54)',
        'rgba(250, 186, 118, 0.54)',
        'rgba(252, 232, 132, 0.54)',
        'rgba(154, 218, 152, 0.54)',
        'rgba(136, 194, 242, 0.54)',
        'rgba(176, 152, 232, 0.54)'
      ];
      ctx.save();
      ctx.globalAlpha = alpha;
      bands.forEach((col, i) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 8.5 * (this.H / 800);
        ctx.beginPath();
        ctx.arc(cx, cy, baseR - i * 7 * (this.H / 800), Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      });
      ctx.restore();
    }

    _drawClouds(ctx) {
      const goldenHour = Math.sin(this.dayPhase * Math.PI * 2 - 0.6) * 0.5 + 0.5;
      this.clouds.forEach((c) => {
        ctx.save();
        ctx.translate(c.x, c.y);
        const squeeze = 1 + c.puff * 0.14;
        ctx.scale(c.scale * squeeze, c.scale * (1 - c.puff * 0.08));

        const isRain = c.rainTimer > 0;
        const grad = ctx.createLinearGradient(0, -30, 0, 22);
        if (isRain) {
          grad.addColorStop(0, 'rgba(232, 240, 246, 0.92)');
          grad.addColorStop(1, 'rgba(166, 192, 212, 0.88)');
        } else if (c.tint === 1) {
          grad.addColorStop(0, `rgba(255, ${Math.round(252 - goldenHour * 10)}, ${Math.round(244 - goldenHour * 18)}, 0.82)`);
          grad.addColorStop(1, 'rgba(222, 232, 238, 0.45)');
        } else {
          grad.addColorStop(0, 'rgba(255, 254, 248, 0.90)');
          grad.addColorStop(1, 'rgba(232, 236, 232, 0.52)');
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(-64, 12);
        ctx.bezierCurveTo(-68, -6, -42, -18, -26, -12);
        ctx.bezierCurveTo(-18, -34, 16, -34, 24, -14);
        ctx.bezierCurveTo(42, -20, 66, -4, 62, 12);
        ctx.bezierCurveTo(46, 22, -48, 22, -64, 12);
        ctx.closePath();
        ctx.fill();

        // Soft sunlit top rim highlight
        if (!isRain) {
          ctx.fillStyle = 'rgba(255, 252, 232, 0.45)';
          ctx.beginPath();
          ctx.ellipse(6, -16, 28, 9, -0.05, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });
    }

    _drawCloudShadows(ctx) {
      ctx.save();
      this.clouds.forEach((c) => {
        const sx = c.x - this.W * 0.05;
        const sy = this.H * 0.48 + (c.ny - 0.07) * this.H * 2.0;
        const rx = 148 * c.scale * (this.W / 1280);
        const ry = 38 * c.scale * (this.H / 800);
        const alpha = c.rainTimer > 0 ? 0.14 : 0.06;
        const g = ctx.createRadialGradient(sx, sy, 10, sx, sy, rx);
        g.addColorStop(0, `rgba(46, 74, 54, ${alpha})`);
        g.addColorStop(1, 'rgba(46, 74, 54, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, -0.22, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    _drawWetSoil(ctx) {
      // 1. Custom lawn plots (dug little round earth mounds when player plants seeds on meadow grass!)
      ctx.save();
      for (let i = 0; i < this.plots.length; i++) {
        const p = this.plots[i];
        if (!p.isLawnPlot) continue;
        const r = p.radius;
        ctx.fillStyle = p.wetVisual > 0.25 ? '#311a0c' : '#76543a';
        ctx.strokeStyle = 'rgba(54, 34, 20, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, r * 1.15, r * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (p.wetVisual > 0.25) {
          ctx.fillStyle = `rgba(196, 236, 255, ${Math.min(0.45, (p.wetVisual - 0.25) * 0.45).toFixed(2)})`;
          ctx.beginPath();
          ctx.ellipse(p.x - r * 0.15, p.y - r * 0.08, r * 0.48, r * 0.18, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Lush dewy dark-green sheen where water fell on open meadow grass (stays visibly moist for 3+ min!)
      for (let i = 0; i < this.wetPatches.length; i++) {
        const wp = this.wetPatches[i];
        if (wp.onSoil) continue;
        const da = wp.displayAlpha !== undefined ? wp.displayAlpha : 1;
        const dp = wp.displayPuddle !== undefined ? wp.displayPuddle : wp.puddle;
        const a = U.clamp(da * 0.48, 0, 0.52);
        const g = ctx.createRadialGradient(wp.x, wp.y, wp.r * 0.1, wp.x, wp.y, wp.r);
        g.addColorStop(0, `rgba(34, 72, 28, ${a.toFixed(3)})`);
        g.addColorStop(0.7, `rgba(46, 90, 38, ${(a * 0.65).toFixed(3)})`);
        g.addColorStop(1, 'rgba(46, 90, 38, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(wp.x, wp.y, wp.r * 1.15, wp.r * 0.62, wp.rot, 0, Math.PI * 2);
        ctx.fill();
        if (dp > 0.08) {
          ctx.fillStyle = `rgba(196, 236, 255, ${(dp * 0.42).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(wp.x - wp.r * 0.08, wp.y - wp.r * 0.04, wp.r * 0.42, wp.r * 0.18, wp.rot, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      if (this.furrowPaths.length === 0) return;
      ctx.save();
      const combined = new Path2D();
      for (let i = 0; i < this.furrowPaths.length; i++) {
        combined.addPath(this.furrowPaths[i]);
      }
      ctx.clip(combined);

      // Subtle inviting tilled-soil spots on empty furrow plots so 5yo sees wide-open planting beds!
      for (let i = 0; i < this.plots.length; i++) {
        const p = this.plots[i];
        if (p.isLawnPlot || p.plant) continue;
        ctx.fillStyle = 'rgba(56, 36, 22, 0.22)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.radius * 0.56, p.radius * 0.26, -0.35, 0, Math.PI * 2);
        ctx.fill();
      }

      // Strong, unmistakable deep wet espresso darkening on watered plots!
      for (let i = 0; i < this.plots.length; i++) {
        const p = this.plots[i];
        if (p.isLawnPlot || p.wetVisual <= 0.14) continue;
        const a = U.clamp((p.wetVisual - 0.14) * 0.78, 0, 0.84);
        const r = p.radius * (1.05 + p.wetVisual * 0.38);
        const g = ctx.createRadialGradient(p.x, p.y, r * 0.1, p.x, p.y, r);
        g.addColorStop(0, `rgba(18, 8, 3, ${a.toFixed(3)})`);
        g.addColorStop(0.68, `rgba(30, 14, 6, ${(a * 0.75).toFixed(3)})`);
        g.addColorStop(1, 'rgba(30, 14, 6, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, r * 1.38, r * 0.78, -0.35, 0, Math.PI * 2);
        ctx.fill();
      }

      // Dynamic spreading dark wet soak pools + glistening sky-blue water sheen (clearly dark at 60s+ & lasts 3+ min!)
      for (let i = 0; i < this.wetPatches.length; i++) {
        const wp = this.wetPatches[i];
        if (!wp.onSoil) continue;
        const da = wp.displayAlpha !== undefined ? wp.displayAlpha : 1;
        const dp = wp.displayPuddle !== undefined ? wp.displayPuddle : wp.puddle;
        const a = U.clamp(da * 0.86, 0, 0.88);
        const g = ctx.createRadialGradient(wp.x, wp.y, wp.r * 0.12, wp.x, wp.y, wp.r);
        g.addColorStop(0, `rgba(14, 6, 2, ${a.toFixed(3)})`);
        g.addColorStop(0.65, `rgba(26, 12, 5, ${(a * 0.78).toFixed(3)})`);
        g.addColorStop(1, 'rgba(26, 12, 5, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(wp.x, wp.y, wp.r * 1.32, wp.r * 0.74, wp.rot, 0, Math.PI * 2);
        ctx.fill();

        if (dp > 0.06) {
          ctx.fillStyle = `rgba(202, 238, 255, ${(dp * 0.56).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(wp.x - wp.r * 0.1, wp.y - wp.r * 0.05, wp.r * 0.48, wp.r * 0.21, wp.rot, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(255, 255, 255, ${(dp * 0.85).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(wp.x - wp.r * 0.16, wp.y - wp.r * 0.08, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _drawSoilCrumbs(ctx) {
      if (this.soilCrumbs.length === 0) return;
      ctx.save();
      for (let i = 0; i < this.soilCrumbs.length; i++) {
        const s = this.soilCrumbs[i];
        ctx.globalAlpha = U.clamp(s.life, 0, 1);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawGrassLayer(ctx) {
      ctx.save();

      // Cute 3-leaf clovers & tiny wild meadow florets
      for (let i = 0; i < this.clovers.length; i++) {
        const cl = this.clovers[i];
        ctx.save();
        ctx.translate(cl.x, cl.y);
        ctx.rotate(cl.rot);
        ctx.fillStyle = 'rgba(72, 118, 46, 0.72)';
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * cl.r * 0.52, Math.sin(a) * cl.r * 0.52, cl.r * 0.52, 0, Math.PI * 2);
          ctx.fill();
        }
        if (cl.hasTinyBloom) {
          ctx.fillStyle = cl.bloomColor;
          ctx.beginPath();
          ctx.arc(cl.r * 0.9, -cl.r * 0.4, cl.r * 0.48, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Swaying grass blades
      ctx.lineCap = 'round';
      for (let i = 0; i < this.grassTufts.length; i++) {
        const g = this.grassTufts[i];
        const w = this.windAt(g.x);
        const sway = (w * 0.58 + Math.sin(this.time * 2.1 + g.phase) * 0.14) * g.h;
        ctx.strokeStyle = g.color;
        ctx.lineWidth = Math.max(1.2, g.h * 0.085);
        for (let b = 0; b < g.blades; b++) {
          const spread = (b - (g.blades - 1) * 0.5) * 0.36;
          const bh = g.h * (0.76 + (b % 2) * 0.26);
          const tipX = g.x + (g.lean + spread) * bh + sway;
          const tipY = g.y - bh;
          ctx.beginPath();
          ctx.moveTo(g.x + spread * 4, g.y);
          ctx.quadraticCurveTo(g.x + spread * bh * 0.4 + sway * 0.4, g.y - bh * 0.55, tipX, tipY);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    drawRainAndSunOverlay(ctx) {
      // Drifting golden sunlit pollen/dust motes across the sunlit meadow!
      ctx.save();
      for (let i = 0; i < this.ambientMotes.length; i++) {
        const m = this.ambientMotes[i];
        const tw = 0.35 + Math.sin(this.time * 3.2 + m.phase) * 0.45;
        if (tw <= 0.05) continue;
        ctx.globalAlpha = tw * 0.72;
        ctx.fillStyle = m.gold ? '#fff7c4' : '#ffffff';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (this.raindrops.length > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(214, 240, 255, 0.82)';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = 0; i < this.raindrops.length; i++) {
          const r = this.raindrops[i];
          ctx.moveTo(r.x, r.y);
          ctx.lineTo(r.x - r.vx * 0.025, r.y - r.vy * 0.025);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Dynamic breathing sunlit golden-hour atmospheric glaze & diagonal sunbeam kiss over foreground!
      const goldenHour = Math.sin(this.dayPhase * Math.PI * 2 - 0.6) * 0.5 + 0.5;
      if (goldenHour > 0.35) {
        ctx.save();
        const g = ctx.createLinearGradient(this.W, 0, 0, this.H);
        g.addColorStop(0, `rgba(255, 224, 152, ${((goldenHour - 0.35) * 0.18).toFixed(3)})`);
        g.addColorStop(0.65, `rgba(255, 198, 134, ${((goldenHour - 0.35) * 0.09).toFixed(3)})`);
        g.addColorStop(1, 'rgba(255, 198, 134, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, this.W, this.H);
        ctx.restore();
      }

      if (this.paperCanvas) {
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.globalAlpha = 0.085;
        if (!this.paperPattern) {
          this.paperPattern = ctx.createPattern(this.paperCanvas, 'repeat');
        }
        if (this.paperPattern) {
          ctx.fillStyle = this.paperPattern;
          ctx.fillRect(0, 0, this.W, this.H);
        }
        ctx.restore();
      }
    }

    hitTestCloud(x, y) {
      for (let i = this.clouds.length - 1; i >= 0; i--) {
        const c = this.clouds[i];
        if (Math.abs(x - c.x) < 66 * c.scale && Math.abs(y - c.y) < 36 * c.scale) {
          return c;
        }
      }
      return null;
    }

    hitTestSun(x, y) {
      const sun = this.getSunPosition();
      return U.dist(x, y, sun.x, sun.y) < Math.min(this.W, this.H) * 0.17;
    }
  }

  Garden.World = World;
})(window);

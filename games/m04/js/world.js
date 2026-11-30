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
      this.furrowPaths = []; // Cached Path2D for clipping liquid wet-soil strictly inside soil furrows!

      this.clouds = [];
      this.raindrops = [];
      this.wetPatches = [];
      this.grassDewPatches = [];
      this.soilCrumbs = [];
      this.grassTufts = [];
      this.furrows = [];
      this.plots = [];
      this.borderFlowers = [];
      this.shed = { x: 0, y: 0, scale: 1 };

      this._createPaperTexture();
    }

    _createPaperTexture() {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      const img = ctx.createImageData(256, 256);
      const rand = U.mulberry32(90421);
      for (let i = 0; i < img.data.length; i += 4) {
        const n = 236 + Math.floor((rand() - 0.5) * 32);
        img.data[i] = n;
        img.data[i + 1] = n - 2;
        img.data[i + 2] = n - 7;
        img.data[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      ctx.strokeStyle = 'rgba(115, 95, 70, 0.065)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 120; i++) {
        const x = rand() * 256;
        const y = rand() * 256;
        const len = 10 + rand() * 28;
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
        y: H * 0.275,
        scale: Math.min(W / 1280, H / 800) * 1.02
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

      this._buildGrassTufts();
      this._buildBorderFlowers();
      if (this.clouds.length === 0) {
        this._initClouds();
      } else {
        this.clouds.forEach((c) => {
          c.y = U.clamp(c.ny * H, H * 0.04, H * 0.20);
        });
      }

      this._bakeBackdrop();
      this._bakeFurrowsBase();
    }

    _buildFurrowsAndPlots() {
      const W = this.W;
      const H = this.H;
      // 4 diagonal raised soil furrows matching m04.jpg, cleanly framed above the bottom tool bar!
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
            radius: U.lerp(f.w0, f.w1, t) * 0.64,
            depthScale,
            moisture: 0.18,
            wetVisual: 0.12,
            plant: null
          });
        }
      });
    }

    _buildGrassTufts() {
      const W = this.W;
      const H = this.H;
      const rand = U.mulberry32(7712);
      this.grassTufts = [];

      for (let i = 0; i < 230; i++) {
        const x = rand() * W;
        const y = H * (0.34 + rand() * 0.65);
        const onFurrow = this.isPointOnFurrow(x, y, 0.72);
        if (onFurrow && rand() < 0.88) continue;
        const depth = U.clamp((y - H * 0.34) / (H * 0.66), 0, 1);
        const h = U.lerp(11, 30, depth) * (0.68 + rand() * 0.62) * (H / 800);
        const blades = 3 + Math.floor(rand() * 3);
        const hueShift = (rand() - 0.5) * 16;
        this.grassTufts.push({
          x,
          y,
          h,
          blades,
          phase: rand() * Math.PI * 2,
          lean: (rand() - 0.5) * 0.32,
          color: `hsl(${94 + hueShift}, ${38 + rand() * 14}%, ${34 + depth * 8 + rand() * 9}%)`
        });
      }
      this.grassTufts.sort((a, b) => a.y - b.y);
    }

    _buildBorderFlowers() {
      const W = this.W;
      const H = this.H;
      const rand = U.mulberry32(5519);
      this.borderFlowers = [];

      // Lush framing borders faithfully echoing the rich botanical density of assets/m04.jpg!
      const clusters = [
        // Left dense purple lupine grove + pink/white cottage wildflowers
        { nx: 0.025, ny: 0.53, sp: 'lupine', minBloom: 0, s: 1.18 },
        { nx: 0.055, ny: 0.56, sp: 'lupine', minBloom: 0, s: 1.24 },
        { nx: 0.088, ny: 0.52, sp: 'lupine', minBloom: 0, s: 1.18 },
        { nx: 0.118, ny: 0.49, sp: 'lupine', minBloom: 0, s: 1.10 },
        { nx: 0.148, ny: 0.46, sp: 'lupine', minBloom: 0, s: 0.98 },
        { nx: 0.035, ny: 0.62, sp: 'lupine', minBloom: 0, s: 1.12 },
        { nx: 0.072, ny: 0.61, sp: 'lupine', minBloom: 0, s: 1.05 },
        { nx: 0.105, ny: 0.57, sp: 'cornflower', minBloom: 0, s: 0.95 },
        { nx: 0.175, ny: 0.43, sp: 'lupine', minBloom: 3, s: 0.90 },
        { nx: 0.018, ny: 0.44, sp: 'poppy', minBloom: 0, s: 0.85 },
        { nx: 0.052, ny: 0.42, sp: 'poppy', minBloom: 0, s: 0.82 },
        { nx: 0.082, ny: 0.40, sp: 'daisy', minBloom: 0, s: 0.78 },
        { nx: 0.112, ny: 0.39, sp: 'marigold', minBloom: 0, s: 0.76 },
        { nx: 0.142, ny: 0.38, sp: 'poppy', minBloom: 2, s: 0.72 },
        { nx: 0.022, ny: 0.69, sp: 'daisy', minBloom: 0, s: 0.92 },
        { nx: 0.068, ny: 0.68, sp: 'cornflower', minBloom: 0, s: 0.90 },
        { nx: 0.018, ny: 0.82, sp: 'marigold', minBloom: 0, s: 0.88 },
        { nx: 0.042, ny: 0.89, sp: 'cornflower', minBloom: 0, s: 0.92 },
        { nx: 0.020, ny: 0.95, sp: 'poppy', minBloom: 0, s: 0.88 },
        { nx: 0.075, ny: 0.95, sp: 'daisy', minBloom: 0, s: 0.88 },
        { nx: 0.125, ny: 0.96, sp: 'cornflower', minBloom: 4, s: 0.86 },

        // Far-back sunlit meadow band (m04.jpg middle-upper rich tapestry)
        { nx: 0.36, ny: 0.37, sp: 'lupine', minBloom: 0, s: 0.56 },
        { nx: 0.40, ny: 0.36, sp: 'cornflower', minBloom: 0, s: 0.52 },
        { nx: 0.45, ny: 0.35, sp: 'daffodil', minBloom: 0, s: 0.54 },
        { nx: 0.50, ny: 0.35, sp: 'poppy', minBloom: 0, s: 0.55 },
        { nx: 0.55, ny: 0.35, sp: 'daisy', minBloom: 0, s: 0.52 },
        { nx: 0.60, ny: 0.36, sp: 'poppy', minBloom: 2, s: 0.55 },
        { nx: 0.66, ny: 0.38, sp: 'marigold', minBloom: 0, s: 0.58 },
        { nx: 0.71, ny: 0.39, sp: 'daffodil', minBloom: 0, s: 0.58 },
        { nx: 0.76, ny: 0.41, sp: 'daisy', minBloom: 0, s: 0.56 },
        { nx: 0.81, ny: 0.43, sp: 'poppy', minBloom: 0, s: 0.62 },
        { nx: 0.86, ny: 0.45, sp: 'marigold', minBloom: 0, s: 0.64 },
        { nx: 0.92, ny: 0.46, sp: 'daisy', minBloom: 0, s: 0.66 },
        { nx: 0.96, ny: 0.48, sp: 'poppy', minBloom: 0, s: 0.70 },

        // Right & Bottom-Right Lush Storybook Bouquet (signature foreground of m04.jpg!)
        { nx: 0.855, ny: 0.53, sp: 'lupine', minBloom: 0, s: 0.98 },
        { nx: 0.892, ny: 0.55, sp: 'lupine', minBloom: 0, s: 1.08 },
        { nx: 0.930, ny: 0.57, sp: 'lupine', minBloom: 0, s: 1.12 },
        { nx: 0.968, ny: 0.60, sp: 'lupine', minBloom: 0, s: 1.14 },
        { nx: 0.825, ny: 0.63, sp: 'poppy', minBloom: 0, s: 1.08 },
        { nx: 0.870, ny: 0.66, sp: 'poppy', minBloom: 0, s: 1.16 },
        { nx: 0.918, ny: 0.68, sp: 'poppy', minBloom: 0, s: 1.18 },
        { nx: 0.962, ny: 0.70, sp: 'lupine', minBloom: 0, s: 1.08 },
        { nx: 0.775, ny: 0.72, sp: 'poppy', minBloom: 0, s: 1.14 },
        { nx: 0.825, ny: 0.75, sp: 'daffodil', minBloom: 0, s: 1.20 },
        { nx: 0.880, ny: 0.77, sp: 'daffodil', minBloom: 0, s: 1.24 },
        { nx: 0.932, ny: 0.78, sp: 'marigold', minBloom: 0, s: 1.18 },
        { nx: 0.978, ny: 0.80, sp: 'daisy', minBloom: 0, s: 1.12 },
        { nx: 0.720, ny: 0.81, sp: 'poppy', minBloom: 0, s: 1.16 },
        { nx: 0.768, ny: 0.83, sp: 'daffodil', minBloom: 0, s: 1.22 },
        { nx: 0.825, ny: 0.85, sp: 'marigold', minBloom: 0, s: 1.22 },
        { nx: 0.882, ny: 0.86, sp: 'marigold', minBloom: 0, s: 1.26 },
        { nx: 0.940, ny: 0.87, sp: 'marigold', minBloom: 0, s: 1.22 },
        { nx: 0.980, ny: 0.89, sp: 'daisy', minBloom: 0, s: 1.15 },
        { nx: 0.615, ny: 0.91, sp: 'cornflower', minBloom: 0, s: 1.12 },
        { nx: 0.665, ny: 0.92, sp: 'cornflower', minBloom: 0, s: 1.16 },
        { nx: 0.718, ny: 0.93, sp: 'daisy', minBloom: 0, s: 1.16 },
        { nx: 0.772, ny: 0.94, sp: 'cornflower', minBloom: 0, s: 1.18 },
        { nx: 0.828, ny: 0.95, sp: 'daisy', minBloom: 0, s: 1.18 },
        { nx: 0.885, ny: 0.95, sp: 'marigold', minBloom: 0, s: 1.26 },
        { nx: 0.942, ny: 0.96, sp: 'poppy', minBloom: 2, s: 1.18 },
        { nx: 0.985, ny: 0.96, sp: 'daisy', minBloom: 0, s: 1.12 },
        // Extra bonus blooms that unfurl as the player's garden blossoms!
        { nx: 0.688, ny: 0.86, sp: 'cornflower', minBloom: 4, s: 1.12 },
        { nx: 0.745, ny: 0.89, sp: 'poppy', minBloom: 5, s: 1.14 },
        { nx: 0.855, ny: 0.91, sp: 'daffodil', minBloom: 6, s: 1.18 },
        { nx: 0.912, ny: 0.92, sp: 'cornflower', minBloom: 8, s: 1.14 }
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
      this.clouds = [
        { x: W * 0.14, y: H * 0.085, ny: 0.085, scale: 1.1, speed: 7.2, rainTimer: 0, puff: 0, dragging: false },
        { x: W * 0.44, y: H * 0.060, ny: 0.060, scale: 1.3, speed: 5.2, rainTimer: 0, puff: 0, dragging: false },
        { x: W * 0.66, y: H * 0.110, ny: 0.110, scale: 0.9, speed: 8.6, rainTimer: 0, puff: 0, dragging: false },
        { x: W * 0.92, y: H * 0.070, ny: 0.070, scale: 0.95, speed: 6.2, rainTimer: 0, puff: 0, dragging: false }
      ];
    }

    // Organic scalloped foliage silhouette (NO visible overlapping geometric circles!)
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
      // Textured trunk & delicate forked branches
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

      // Main scalloped watercolor canopy with soft sunlit radial gradient
      this._traceOrganicCanopy(ctx, x, y, rx, ry, 11, rand);
      ctx.save();
      const grad = ctx.createRadialGradient(
        x + sunlitSide * rx * 0.35,
        y - ry * 0.35,
        rx * 0.12,
        x - sunlitSide * rx * 0.15,
        y + ry * 0.15,
        rx * 1.25
      );
      if (sunlitSide > 0) {
        grad.addColorStop(0, '#d7e396');
        grad.addColorStop(0.45, '#9ec070');
        grad.addColorStop(0.85, '#729754');
        grad.addColorStop(1, '#587b42');
      } else {
        grad.addColorStop(0, '#e3ea9e');
        grad.addColorStop(0.45, '#b2cf7b');
        grad.addColorStop(0.85, '#82a75c');
        grad.addColorStop(1, '#618548');
      }
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(58, 46, 32, 0.44)';
      ctx.lineWidth = 1.45;
      ctx.stroke();

      // Clip inside canopy to paint painterly watercolor leaf dapples (NO stray oval strokes!)
      ctx.clip();
      for (let i = 0; i < 42; i++) {
        const dx = (rand() - 0.5) * rx * 1.8;
        const dy = (rand() - 0.5) * ry * 1.7;
        const lr = (6 + rand() * 14) * (rx / 90);
        ctx.fillStyle = dy < 0 ? 'rgba(232, 240, 165, 0.28)' : 'rgba(68, 96, 48, 0.22)';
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
        const my = (p0.y + p1.y) * 0.5 - (10 + rand() * 16) * hScale;
        ctx.quadraticCurveTo(mx, my, p1.x, p1.y);
      }
      ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y + 22 * hScale);
      ctx.closePath();

      const g = ctx.createLinearGradient(0, points[0].y - 25 * hScale, 0, points[0].y + 20 * hScale);
      g.addColorStop(0, '#b5cf86');
      g.addColorStop(0.55, '#89ae66');
      g.addColorStop(1, '#688c4e');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(62, 82, 48, 0.35)';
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

      // 1. Far misty blue-sage hill
      const farGrad = ctx.createLinearGradient(0, H * 0.17, 0, H * 0.35);
      farGrad.addColorStop(0, '#c2d8c2');
      farGrad.addColorStop(1, '#9ab993');
      ctx.fillStyle = farGrad;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.32);
      ctx.bezierCurveTo(W * 0.18, H * 0.19, W * 0.36, H * 0.18, W * 0.53, H * 0.24);
      ctx.bezierCurveTo(W * 0.68, H * 0.18, W * 0.85, H * 0.19, W, H * 0.25);
      ctx.lineTo(W, H * 0.42);
      ctx.lineTo(0, H * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(72, 92, 68, 0.24)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // 2. Mid sunlit rolling lime-meadow hill (exact graceful sweep of m04.jpg!)
      const midGrad = ctx.createLinearGradient(0, H * 0.20, W, H * 0.38);
      midGrad.addColorStop(0, '#a8c682');
      midGrad.addColorStop(0.5, '#c7da95');
      midGrad.addColorStop(1, '#e0e7a8');
      ctx.fillStyle = midGrad;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.27);
      ctx.bezierCurveTo(W * 0.21, H * 0.18, W * 0.43, H * 0.23, W * 0.62, H * 0.30);
      ctx.bezierCurveTo(W * 0.78, H * 0.22, W * 0.90, H * 0.21, W, H * 0.24);
      ctx.lineTo(W, H * 0.48);
      ctx.lineTo(0, H * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(65, 86, 52, 0.28)';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Organic scalloped distant hedgerows along the two hill crests (no circle blobs!)
      const hedge1 = [];
      for (let i = 0; i <= 14; i++) {
        const hx = W * (0.18 + (i / 14) * 0.34);
        const hy = H * (0.22 + Math.sin(i * 0.42) * 0.015 + i * 0.002);
        hedge1.push({ x: hx, y: hy });
      }
      this._paintOrganicHedgerow(ctx, hedge1, H / 800, rand);

      const hedge2 = [];
      for (let i = 0; i <= 14; i++) {
        const hx = W * (0.50 + (i / 14) * 0.36);
        const hy = H * (0.28 - Math.sin((i / 14) * Math.PI) * 0.018 - (i / 14) * 0.03);
        hedge2.push({ x: hx, y: hy });
      }
      this._paintOrganicHedgerow(ctx, hedge2, H / 800, rand);

      // 3. Main sunlit hillside meadow (sweeping diagonal golden-green wash)
      const meadowGrad = ctx.createLinearGradient(W * 0.88, H * 0.28, W * 0.12, H);
      meadowGrad.addColorStop(0, '#e3e8a4');
      meadowGrad.addColorStop(0.28, '#c1d684');
      meadowGrad.addColorStop(0.62, '#99b864');
      meadowGrad.addColorStop(1, '#75984b');
      ctx.fillStyle = meadowGrad;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.35);
      ctx.bezierCurveTo(W * 0.30, H * 0.30, W * 0.66, H * 0.31, W, H * 0.35);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();
      ctx.fill();

      // Soft painter's sweeping horizontal/diagonal brush washes across the meadow (NO circles!)
      for (let i = 0; i < 26; i++) {
        const y = H * (0.36 + (i / 26) * 0.62);
        const x = rand() * W;
        const len = (140 + rand() * 260) * (W / 1280);
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(232, 238, 158, 0.18)' : 'rgba(94, 130, 56, 0.14)';
        ctx.lineWidth = (14 + rand() * 22) * (H / 800);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x - len * 0.5, y + len * 0.12);
        ctx.quadraticCurveTo(x, y - 6, x + len * 0.5, y - len * 0.12);
        ctx.stroke();
      }

      // Lush dark botanical foliage beds anchoring the left & bottom-right flower borders (exact m04.jpg depth!)
      this._paintFoliageBed(ctx, W * 0.07, H * 0.58, W * 0.13, H * 0.22, rand);
      this._paintFoliageBed(ctx, W * 0.88, H * 0.82, W * 0.22, H * 0.25, rand);
      this._paintFoliageBed(ctx, W * 0.66, H * 0.39, W * 0.32, H * 0.06, rand);

      // 4. Left & right framing organic watercolor trees!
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

    _paintFoliageBed(ctx, cx, cy, rx, ry, rand) {
      ctx.save();
      for (let i = 0; i < 55; i++) {
        const ang = rand() * Math.PI * 2;
        const rr = Math.sqrt(rand());
        const lx = cx + Math.cos(ang) * rx * rr;
        const ly = cy + Math.sin(ang) * ry * rr;
        const len = (14 + rand() * 24) * (this.H / 800);
        const rot = -Math.PI * 0.5 + (rand() - 0.5) * 1.4;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        ctx.fillStyle = rand() > 0.45 ? 'rgba(72, 114, 48, 0.58)' : 'rgba(104, 144, 64, 0.52)';
        ctx.beginPath();
        ctx.ellipse(0, -len * 0.5, len * 0.24, len * 0.55, 0, 0, Math.PI * 2);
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

      // Cozy arched wooden door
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

      // Round attic birdhouse window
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

      // Warm terracotta-moss pitched gable roof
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

      // Mossy tufts
      ctx.fillStyle = '#89ad5e';
      ctx.beginPath();
      ctx.ellipse(-15, -24, 9, 4, -0.65, 0, Math.PI * 2);
      ctx.ellipse(16, -22, 8, 3.5, 0.65, 0, Math.PI * 2);
      ctx.fill();

      // Wooden fence beside shed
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

        // Save Path2D for clean wet-soil clipping!
        const path = new Path2D();
        topPts.forEach((p, idx) => (idx === 0 ? path.moveTo(p.x, p.y) : path.lineTo(p.x, p.y)));
        for (let i = botPts.length - 1; i >= 0; i--) path.lineTo(botPts[i].x, botPts[i].y);
        path.closePath();
        this.furrowPaths.push(path);

        ctx.save();
        // Soft grounded grass shadow beneath soil mound
        ctx.save();
        ctx.translate(0, 4.5);
        ctx.fillStyle = 'rgba(40, 56, 24, 0.30)';
        ctx.fill(path);
        ctx.restore();

        // Rich earthy watercolor soil bed
        const soilGrad = ctx.createLinearGradient(f.x0, f.y0 + f.w0 * 0.5, f.x1, f.y1 - f.w1 * 0.5);
        soilGrad.addColorStop(0, '#5a3b26');
        soilGrad.addColorStop(0.5, '#6b4931');
        soilGrad.addColorStop(1, '#7a563b');
        ctx.fillStyle = soilGrad;
        ctx.fill(path);

        ctx.save();
        ctx.clip(path);

        // Warm sunlit raised ridge highlight along furrow spine
        ctx.strokeStyle = 'rgba(164, 126, 92, 0.36)';
        ctx.lineWidth = f.w0 * 0.34;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(f.x0, f.y0 - f.w0 * 0.1);
        ctx.lineTo(f.x1, f.y1 - f.w1 * 0.1);
        ctx.stroke();

        // Rich crumbly earth clods, furrows & warm pebbles
        for (let i = 0; i < 145; i++) {
          const t = rand();
          const cx = U.lerp(f.x0, f.x1, t);
          const cy = U.lerp(f.y0, f.y1, t);
          const hw = U.lerp(f.w0, f.w1, t) * 0.46;
          const off = (rand() - 0.5) * 2 * hw;
          const px = cx + nx * off;
          const py = cy + ny * off;
          const r = (1.5 + rand() * 3.8) * U.lerp(1.0, 0.65, t);
          ctx.fillStyle = rand() > 0.30 ? 'rgba(48, 29, 17, 0.46)' : 'rgba(176, 140, 105, 0.44)';
          ctx.beginPath();
          ctx.ellipse(px, py, r * 1.45, r * 0.85, f.angle + (rand() - 0.5) * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Hand-drawn warm ink contour around mound
        ctx.strokeStyle = 'rgba(56, 36, 22, 0.62)';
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

    addWaterAt(x, y, amount) {
      const onSoil = this.isPointOnFurrow(x, y, 1.15);
      if (onSoil) {
        let merged = false;
        for (let i = 0; i < this.wetPatches.length; i++) {
          const wp = this.wetPatches[i];
          if (U.dist(x, y, wp.x, wp.y) < wp.targetR * 0.85) {
            wp.targetR = Math.min(wp.maxR, wp.targetR + amount * 16);
            wp.wetness = Math.min(1.4, wp.wetness + amount * 0.6);
            wp.puddle = Math.min(1.0, wp.puddle + amount * 0.4);
            merged = true;
            break;
          }
        }
        if (!merged && this.wetPatches.length < 70) {
          this.wetPatches.push({
            x,
            y,
            r: 5,
            targetR: 20 + amount * 16,
            maxR: 58 * (this.H / 800),
            wetness: Math.min(1.15, 0.50 + amount * 0.55),
            puddle: amount > 0.15 ? 0.42 : 0.16,
            rot: -0.35 + (Math.random() - 0.5) * 0.2
          });
        }
      } else if (this.grassDewPatches.length < 36) {
        // On grass between furrows: lush fresh dewy green shimmer instead of dark brown dirt!
        this.grassDewPatches.push({
          x,
          y,
          r: 14 + amount * 14,
          life: 6.5
        });
      }

      const reach = 105 * (this.H / 800);
      for (let i = 0; i < this.plots.length; i++) {
        const p = this.plots[i];
        const d = U.dist(x, y, p.x, p.y);
        if (d < reach) {
          const falloff = 1 - d / reach;
          const add = amount * falloff * 1.15;
          p.moisture = U.clamp(p.moisture + add, 0, 1.8);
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
          color: Math.random() > 0.4 ? '#4d321f' : '#7b583d'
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
      return { x: this.W * 0.87, y: this.H * 0.045 };
    }

    update(dt, bloomCount) {
      this.time += dt;
      this.dayPhase = (this.dayPhase + dt / 130) % 1.0;

      this.windGust = Math.max(0, this.windGust - dt * 0.42);
      this.sunPulse = Math.max(0, this.sunPulse - dt * 0.75);

      let rainingIntensity = 0;
      for (let i = 0; i < this.clouds.length; i++) {
        const c = this.clouds[i];
        if (!c.dragging) {
          c.x += (c.speed + this.windGust * 18) * dt;
          if (c.x > this.W + 150) c.x = -150;
          if (c.x < -160) c.x = this.W + 140;
        }
        c.puff = Math.max(0, c.puff - dt * 1.6);

        if (c.rainTimer > 0) {
          c.rainTimer -= dt;
          rainingIntensity = Math.max(rainingIntensity, Math.min(1, c.rainTimer * 0.4));
          if (Math.random() < dt * 26 && this.raindrops.length < 95) {
            const rx = c.x + (Math.random() - 0.5) * 120 * c.scale;
            const ry = c.y + 18 * c.scale;
            const targetY = this.H * (0.42 + Math.random() * 0.45);
            this.raindrops.push({
              x: rx,
              y: ry,
              vx: -28 - this.windGust * 20,
              vy: 290 + Math.random() * 90,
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
          this.rainbowTarget = Math.max(0, this.rainbowTarget - dt * 0.06);
        }
      } else {
        this.rainbowAlpha = Math.max(0, this.rainbowAlpha - dt * 0.12);
      }

      for (let i = this.raindrops.length - 1; i >= 0; i--) {
        const r = this.raindrops[i];
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        if (r.y >= r.targetY) {
          this.addWaterAt(r.x, r.y, 0.18);
          this.raindrops.splice(i, 1);
        }
      }

      for (let i = this.wetPatches.length - 1; i >= 0; i--) {
        const wp = this.wetPatches[i];
        wp.r += (wp.targetR - wp.r) * Math.min(1, dt * 1.9);
        wp.puddle = Math.max(0, wp.puddle - dt * 0.08);
        wp.wetness -= dt * 0.015;
        if (wp.wetness <= 0.02) {
          this.wetPatches.splice(i, 1);
        }
      }

      for (let i = this.grassDewPatches.length - 1; i >= 0; i--) {
        this.grassDewPatches[i].life -= dt;
        if (this.grassDewPatches[i].life <= 0) this.grassDewPatches.splice(i, 1);
      }

      for (let i = 0; i < this.plots.length; i++) {
        const p = this.plots[i];
        p.moisture = Math.max(0.08, p.moisture - dt * 0.0085);
        p.wetVisual += (p.moisture - p.wetVisual) * Math.min(1, dt * 2.5);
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

      // Richer storybook watercolor sky wash (pastel cerulean blue -> warm sunlit gold!)
      const goldenHour = Math.sin(this.dayPhase * Math.PI * 2 - 0.6) * 0.5 + 0.5;
      const skyTop = U.mixFloralColors(U.hexToRgb('#9cc6e0'), U.hexToRgb('#b6cbe4'), goldenHour * 0.32);
      const skyMid = U.mixFloralColors(U.hexToRgb('#dce9df'), U.hexToRgb('#f7dfc0'), goldenHour * 0.40);
      const skySun = U.mixFloralColors(U.hexToRgb('#fff4c8'), U.hexToRgb('#ffe2ac'), goldenHour * 0.40);

      const skyGrad = ctx.createLinearGradient(0, 0, W * 0.92, H * 0.34);
      skyGrad.addColorStop(0, U.rgbStr(skyTop));
      skyGrad.addColorStop(0.55, U.rgbStr(skyMid));
      skyGrad.addColorStop(1, U.rgbStr(skySun));
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H * 0.40);

      this._drawClouds(ctx);

      if (this.rainbowAlpha > 0.01) {
        this._drawRainbow(ctx, this.rainbowAlpha * 0.44);
      }

      // Radiant diagonal golden sunbeams from top-right (signature look of m04.jpg!)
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
      const pulse = 1 + Math.sin(this.time * 0.9) * 0.09 + this.sunPulse * 0.42;
      ctx.save();

      // Luminous golden sun core
      const glowR = Math.max(this.W, this.H) * (0.38 + this.sunPulse * 0.10);
      const rad = ctx.createRadialGradient(sun.x, sun.y, 14, sun.x, sun.y, glowR);
      rad.addColorStop(0, 'rgba(255, 252, 226, 0.96)');
      rad.addColorStop(0.24, `rgba(255, 236, 174, ${(0.58 + goldenHour * 0.1).toFixed(2)})`);
      rad.addColorStop(0.58, 'rgba(255, 228, 158, 0.20)');
      rad.addColorStop(1, 'rgba(255, 228, 158, 0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, this.W, this.H * 0.56);

      // Crisp luminous fan of crepuscular rays fanning across the sky & distant hills (just like m04.jpg!)
      const rayAngles = [1.96, 2.13, 2.29, 2.45, 2.61, 2.76, 2.91, 3.04];
      rayAngles.forEach((baseAng, idx) => {
        const sway = Math.sin(this.time * 0.32 + idx * 1.1) * 0.018;
        const ang = baseAng + sway;
        const spread = 0.044 + (idx % 2) * 0.022;
        const rayLen = this.W * (0.52 + (idx % 3) * 0.10);
        const alpha = (0.28 + (idx % 2) * 0.11) * pulse;

        const g = ctx.createLinearGradient(
          sun.x,
          sun.y,
          sun.x + Math.cos(ang) * rayLen,
          sun.y + Math.sin(ang) * rayLen
        );
        g.addColorStop(0, `rgba(255, 248, 206, ${Math.min(0.65, alpha).toFixed(3)})`);
        g.addColorStop(0.55, `rgba(255, 236, 174, ${(alpha * 0.45).toFixed(3)})`);
        g.addColorStop(1, 'rgba(255, 234, 168, 0)');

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
        'rgba(245, 132, 138, 0.52)',
        'rgba(250, 186, 118, 0.52)',
        'rgba(252, 232, 132, 0.52)',
        'rgba(154, 218, 152, 0.52)',
        'rgba(136, 194, 242, 0.52)',
        'rgba(176, 152, 232, 0.52)'
      ];
      ctx.save();
      ctx.globalAlpha = alpha;
      bands.forEach((col, i) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 8 * (this.H / 800);
        ctx.beginPath();
        ctx.arc(cx, cy, baseR - i * 7 * (this.H / 800), Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      });
      ctx.restore();
    }

    _drawClouds(ctx) {
      this.clouds.forEach((c) => {
        ctx.save();
        ctx.translate(c.x, c.y);
        const squeeze = 1 + c.puff * 0.14;
        ctx.scale(c.scale * squeeze, c.scale * (1 - c.puff * 0.08));

        const isRain = c.rainTimer > 0;
        const grad = ctx.createLinearGradient(0, -28, 0, 22);
        if (isRain) {
          grad.addColorStop(0, 'rgba(235, 242, 246, 0.90)');
          grad.addColorStop(1, 'rgba(176, 198, 214, 0.85)');
        } else {
          grad.addColorStop(0, 'rgba(255, 253, 246, 0.88)');
          grad.addColorStop(1, 'rgba(234, 238, 234, 0.55)');
        }

        // Soft wispy watercolor cloud silhouette
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(-58, 12);
        ctx.bezierCurveTo(-62, -6, -38, -18, -24, -12);
        ctx.bezierCurveTo(-18, -32, 14, -32, 22, -14);
        ctx.bezierCurveTo(38, -20, 60, -4, 56, 12);
        ctx.bezierCurveTo(42, 22, -44, 22, -58, 12);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
      });
    }

    _drawCloudShadows(ctx) {
      ctx.save();
      this.clouds.forEach((c) => {
        const sx = c.x - this.W * 0.05;
        const sy = this.H * 0.48 + (c.ny - 0.07) * this.H * 2.0;
        const rx = 140 * c.scale * (this.W / 1280);
        const ry = 36 * c.scale * (this.H / 800);
        const alpha = c.rainTimer > 0 ? 0.12 : 0.05;
        const g = ctx.createRadialGradient(sx, sy, 10, sx, sy, rx);
        g.addColorStop(0, `rgba(48, 74, 56, ${alpha})`);
        g.addColorStop(1, 'rgba(48, 74, 56, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, -0.22, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    _drawWetSoil(ctx) {
      // 1. Fresh dewy green sheen on watered meadow grass (NEVER muddy brown!)
      if (this.grassDewPatches.length > 0) {
        ctx.save();
        for (let i = 0; i < this.grassDewPatches.length; i++) {
          const gp = this.grassDewPatches[i];
          const a = U.clamp(gp.life * 0.05, 0, 0.22);
          ctx.fillStyle = `rgba(176, 232, 255, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(gp.x, gp.y, gp.r, gp.r * 0.5, -0.25, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 2. Deep espresso-chocolate liquid soak stains STRICTLY clipped inside the soil furrows!
      if (this.furrowPaths.length === 0) return;
      ctx.save();
      const combined = new Path2D();
      for (let i = 0; i < this.furrowPaths.length; i++) {
        combined.addPath(this.furrowPaths[i]);
      }
      ctx.clip(combined);

      for (let i = 0; i < this.plots.length; i++) {
        const p = this.plots[i];
        if (p.wetVisual <= 0.15) continue;
        const a = U.clamp((p.wetVisual - 0.15) * 0.56, 0, 0.62);
        const r = p.radius * (0.9 + p.wetVisual * 0.35);
        const g = ctx.createRadialGradient(p.x, p.y, r * 0.1, p.x, p.y, r);
        g.addColorStop(0, `rgba(28, 15, 7, ${a.toFixed(3)})`);
        g.addColorStop(0.7, `rgba(42, 24, 12, ${(a * 0.6).toFixed(3)})`);
        g.addColorStop(1, 'rgba(42, 24, 12, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, r * 1.3, r * 0.72, -0.35, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < this.wetPatches.length; i++) {
        const wp = this.wetPatches[i];
        const a = U.clamp(wp.wetness * 0.52, 0, 0.62);
        const g = ctx.createRadialGradient(wp.x, wp.y, wp.r * 0.15, wp.x, wp.y, wp.r);
        g.addColorStop(0, `rgba(24, 12, 5, ${a.toFixed(3)})`);
        g.addColorStop(0.65, `rgba(38, 20, 10, ${(a * 0.65).toFixed(3)})`);
        g.addColorStop(1, 'rgba(38, 20, 10, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(wp.x, wp.y, wp.r * 1.25, wp.r * 0.68, wp.rot, 0, Math.PI * 2);
        ctx.fill();

        // Glistening liquid puddle specular sheen on saturated soil
        if (wp.puddle > 0.08) {
          ctx.fillStyle = `rgba(206, 236, 255, ${(wp.puddle * 0.38).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(wp.x - wp.r * 0.1, wp.y - wp.r * 0.05, wp.r * 0.45, wp.r * 0.18, wp.rot, 0, Math.PI * 2);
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
      ctx.lineCap = 'round';
      for (let i = 0; i < this.grassTufts.length; i++) {
        const g = this.grassTufts[i];
        const w = this.windAt(g.x);
        const sway = (w * 0.55 + Math.sin(this.time * 2.1 + g.phase) * 0.14) * g.h;
        ctx.strokeStyle = g.color;
        ctx.lineWidth = Math.max(1.2, g.h * 0.085);
        for (let b = 0; b < g.blades; b++) {
          const spread = (b - (g.blades - 1) * 0.5) * 0.38;
          const bh = g.h * (0.78 + (b % 2) * 0.25);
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
      if (this.raindrops.length > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(214, 240, 255, 0.80)';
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

      const goldenHour = Math.sin(this.dayPhase * Math.PI * 2 - 0.6) * 0.5 + 0.5;
      if (goldenHour > 0.45) {
        ctx.save();
        ctx.fillStyle = `rgba(255, 198, 132, ${((goldenHour - 0.45) * 0.14).toFixed(3)})`;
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
        if (Math.abs(x - c.x) < 62 * c.scale && Math.abs(y - c.y) < 34 * c.scale) {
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

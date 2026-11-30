(function () {
  'use strict';

  const JellySea = (window.JellySea = window.JellySea || {});
  const hsl = JellySea.hsl;

  // Four rich luminous pastel moods faithfully anchored to assets/m07.jpg's jewel-like depth + warm sunlit glow
  const MOODS = [
    { // 0: Golden Morning Pastel (signature assets/m07.jpg look)
      sunH: 40, sunS: 96, sunL: 92,
      skyTop: [204, 54, 73],
      skyMid: [212, 48, 63],
      skyDeep: [236, 36, 54],
      rayAlpha: 0.32
    },
    { // 1: Luminous Mint-Aqua Pearl
      sunH: 46, sunS: 92, sunL: 93,
      skyTop: [188, 52, 74],
      skyMid: [200, 48, 64],
      skyDeep: [224, 38, 55],
      rayAlpha: 0.30
    },
    { // 2: Opalescent Rose-Lavender Dream
      sunH: 34, sunS: 94, sunL: 91,
      skyTop: [256, 44, 75],
      skyMid: [228, 44, 65],
      skyDeep: [262, 36, 54],
      rayAlpha: 0.32
    },
    { // 3: Bioluminescent Opal Lagoon
      sunH: 44, sunS: 92, sunL: 90,
      skyTop: [214, 52, 71],
      skyMid: [232, 44, 60],
      skyDeep: [248, 38, 50],
      rayAlpha: 0.34
    }
  ];

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpTriple(a, b, t) {
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  }

  class SeaRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.width = 1024;
      this.height = 768;
      this.dpr = 1;
      this.paperPattern = null;
      this._buildPaperPattern();
    }

    _buildPaperPattern() {
      const size = 256;
      const off = document.createElement('canvas');
      off.width = size;
      off.height = size;
      const octx = off.getContext('2d');
      const img = octx.createImageData(size, size);
      const data = img.data;
      let seed = 1337;
      function rnd() {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      }
      for (let i = 0; i < data.length; i += 4) {
        const n = 234 + Math.floor((rnd() - 0.5) * 38);
        data[i] = Math.min(255, n + 5);
        data[i + 1] = Math.min(255, n + 1);
        data[i + 2] = Math.max(0, n - 6);
        data[i + 3] = 255;
      }
      octx.putImageData(img, 0, 0);
      // Cold-press watercolor granulation & delicate paper grain
      octx.strokeStyle = 'rgba(170, 156, 144, 0.16)';
      octx.lineWidth = 1;
      for (let i = 0; i < 85; i++) {
        const x = rnd() * size;
        const y = rnd() * size;
        const len = 8 + rnd() * 24;
        const ang = rnd() * Math.PI * 2;
        octx.beginPath();
        octx.moveTo(x, y);
        octx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        octx.stroke();
      }
      this.paperPattern = this.ctx.createPattern(off, 'repeat');
    }

    resize(w, h, dpr) {
      this.width = w;
      this.height = h;
      this.dpr = dpr;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    _getMood(time) {
      const cycle = (time / 34) % MOODS.length;
      const i0 = Math.floor(cycle);
      const i1 = (i0 + 1) % MOODS.length;
      const t = cycle - i0;
      const smooth = t * t * (3 - 2 * t);
      const m0 = MOODS[i0];
      const m1 = MOODS[i1];
      return {
        sunH: lerp(m0.sunH, m1.sunH, smooth),
        sunS: lerp(m0.sunS, m1.sunS, smooth),
        sunL: lerp(m0.sunL, m1.sunL, smooth),
        skyTop: lerpTriple(m0.skyTop, m1.skyTop, smooth),
        skyMid: lerpTriple(m0.skyMid, m1.skyMid, smooth),
        skyDeep: lerpTriple(m0.skyDeep, m1.skyDeep, smooth),
        rayAlpha: lerp(m0.rayAlpha, m1.rayAlpha, smooth)
      };
    }

    render(world) {
      const ctx = this.ctx;
      const W = this.width;
      const H = this.height;
      const t = world.time;
      const mood = this._getMood(t);

      // 1. Sunlit pastel backdrop with jewel-like periwinkle depth at the edges
      this._drawBackdrop(ctx, W, H, t, mood);

      // 2. Volumetric golden god-rays radiating from top-left-center sun opening
      this._drawGodRays(ctx, W, H, t, mood);

      // 3. Distant Whale silhouette & far background misty jellies
      if (world.whale.active) {
        this._drawWhale(ctx, world.whale, W, H);
      }
      this._drawDistantJellies(ctx, world.distantJellies, W, H, t);

      // 4. Sculpted rolling translucent jelly-wave background hills
      this._drawJellyHillLayer(ctx, W, H, t, world, 0, 0.50, [210, 48, 72], [250, 38, 74], [228, 36, 56], 0.032);
      this._drawJellyHillLayer(ctx, W, H, t, world, 1, 0.59, [196, 46, 74], [274, 38, 76], [226, 38, 58], 0.038);

      // 5. Iconic right-side Elder Jelly Reef Mound (echoing assets/m07.jpg)
      this._drawElderReefMound(ctx, W, H, t, world.reef, world.gardenStage);

      // 6. Midground undulating jelly-wave hill + permanent watercolor seabed stains
      this._drawJellyHillLayer(ctx, W, H, t, world, 2, 0.69, [162, 42, 76], [34, 62, 81], [228, 36, 60], 0.042);
      this._drawSeabedStains(ctx, W, H, world.fluid.seabedStains, t);

      // 7. Back flora (wavy kelp & branching pastel coral)
      for (let i = 0; i < world.flora.length; i++) {
        if (world.flora[i].ny < 0.78) {
          this._drawFlora(ctx, world.flora[i], W, H, t);
        }
      }

      // 8. Dissolving watercolor dye plumes, silky wave current ribbons & ripples
      this._drawDyePlumes(ctx, world.fluid.dyePlumes);
      this._drawWaveRibbons(ctx, world.fluid.waveRibbons);
      this._drawRipples(ctx, world.fluid.ripples);

      // 9. Ocean Residents: Schooling pastel ribbon fish & Sea-Bunnies
      for (let i = 0; i < world.fish.length; i++) {
        this._drawFish(ctx, world.fish[i], t);
      }
      for (let i = 0; i < world.bunnies.length; i++) {
        this._drawSeaBunny(ctx, world.bunnies[i], t);
      }

      // 10. Hero Interactive Jelly Creatures (sorted by size for luminous depth layering)
      const sortedJellies = world.jellies.slice().sort(function (a, b) {
        return a.radius - b.radius;
      });
      for (let i = 0; i < sortedJellies.length; i++) {
        this._drawJelly(ctx, sortedJellies[i], t, world);
      }

      // 11. Sculpted foreground undulating jelly-wave hills + foreground flora
      this._drawJellyHillLayer(ctx, W, H, t, world, 3, 0.80, [206, 48, 72], [342, 46, 78], [234, 38, 56], 0.042);
      for (let i = 0; i < world.flora.length; i++) {
        if (world.flora[i].ny >= 0.78) {
          this._drawFlora(ctx, world.flora[i], W, H, t);
        }
      }
      this._drawJellyHillLayer(ctx, W, H, t, world, 4, 0.90, [176, 42, 72], [28, 62, 79], [224, 38, 54], 0.036);

      // 12. Dissolving liquid jelly droplets & rising iridescent bubbles
      this._drawDroplets(ctx, world.droplets);
      this._drawBubbles(ctx, world.bubbles);

      // 13. Sculpted billowing top water-surface canopy + glowing golden caustics
      this._drawSurfaceCanopy(ctx, W, H, t, mood);

      // 14. Brilliant four-point golden/white star sparkles & bokeh plankton
      this._drawSparkles(ctx, world.sparkles, t);

      // 15. Subtle cold-press watercolor paper grain overlay for authentic storybook finish
      if (this.paperPattern) {
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.globalAlpha = 0.095;
        ctx.fillStyle = this.paperPattern;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
    }

    _drawBackdrop(ctx, W, H, t, mood) {
      const sunX = W * (0.38 + Math.sin(t * 0.07) * 0.025);
      const sunY = H * 0.09;
      const maxR = Math.hypot(W, H) * 0.92;

      const bg = ctx.createRadialGradient(sunX, sunY, H * 0.03, sunX, sunY, maxR);
      bg.addColorStop(0.0, hsl(mood.sunH, mood.sunS, mood.sunL));
      bg.addColorStop(0.18, hsl(mood.sunH - 4, 78, 86));
      bg.addColorStop(0.42, hsl(mood.skyTop[0], mood.skyTop[1], mood.skyTop[2]));
      bg.addColorStop(0.72, hsl(mood.skyMid[0], mood.skyMid[1], mood.skyMid[2]));
      bg.addColorStop(1.0, hsl(mood.skyDeep[0], mood.skyDeep[1], mood.skyDeep[2]));

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
    }

    _drawGodRays(ctx, W, H, t, mood) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const originX = W * (0.37 + Math.sin(t * 0.07) * 0.025);
      const originY = H * 0.04;
      const rayCount = 11;

      for (let i = 0; i < rayCount; i++) {
        const frac = i / (rayCount - 1);
        const angle = 0.36 + frac * 1.12 + Math.sin(t * 0.25 + i * 1.1) * 0.028;
        const spread = 0.045 + (i % 3) * 0.022;
        const len = H * (0.76 + (i % 2) * 0.18);
        const shimmer = 0.65 + 0.35 * Math.sin(t * 0.72 + i * 1.6);

        const x1 = originX + Math.cos(angle - spread) * len;
        const y1 = originY + Math.sin(angle - spread) * len;
        const x2 = originX + Math.cos(angle + spread) * len;
        const y2 = originY + Math.sin(angle + spread) * len;

        const grad = ctx.createLinearGradient(originX, originY, (x1 + x2) * 0.5, (y1 + y2) * 0.5);
        grad.addColorStop(0, hsl(mood.sunH, 96, 94, mood.rayAlpha * shimmer));
        grad.addColorStop(0.5, hsl(mood.sunH + 4, 84, 88, mood.rayAlpha * 0.48 * shimmer));
        grad.addColorStop(1, hsl(mood.sunH, 70, 86, 0));

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(originX + (frac - 0.5) * W * 0.14, originY);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _drawWhale(ctx, whale, W, H) {
      ctx.save();
      ctx.translate(whale.x, whale.y);
      ctx.scale(whale.dir * whale.scale, whale.scale);

      const tailWag = Math.sin(whale.phase * 1.4) * 18;
      const bodyGrad = ctx.createLinearGradient(-140, -50, 130, 50);
      bodyGrad.addColorStop(0, 'rgba(96, 120, 174, 0.30)');
      bodyGrad.addColorStop(0.5, 'rgba(116, 140, 192, 0.25)');
      bodyGrad.addColorStop(1, 'rgba(176, 192, 224, 0.18)');

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(125, -4);
      ctx.bezierCurveTo(132, -46, 56, -58, -22, -38);
      ctx.bezierCurveTo(-84, -22, -138, -12, -172, tailWag - 4);
      ctx.bezierCurveTo(-195, tailWag - 34, -222, tailWag - 36, -214, tailWag - 6);
      ctx.bezierCurveTo(-202, tailWag + 2, -196, tailWag + 4, -212, tailWag + 24);
      ctx.bezierCurveTo(-214, tailWag + 38, -186, tailWag + 28, -168, tailWag + 8);
      ctx.bezierCurveTo(-118, 18, -42, 42, 42, 34);
      ctx.bezierCurveTo(96, 30, 122, 18, 125, -4);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 248, 224, 0.40)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(118, -14);
      ctx.bezierCurveTo(100, -48, 36, -52, -30, -34);
      ctx.stroke();

      ctx.fillStyle = 'rgba(98, 120, 172, 0.24)';
      ctx.beginPath();
      ctx.moveTo(28, 18);
      ctx.quadraticCurveTo(2, 54 + tailWag * 0.2, -34, 46 + tailWag * 0.25);
      ctx.quadraticCurveTo(-8, 24, 10, 16);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 250, 235, 0.55)';
      ctx.beginPath();
      ctx.arc(88, 2, 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawDistantJellies(ctx, list, W, H, t) {
      ctx.save();
      for (let i = 0; i < list.length; i++) {
        const d = list[i];
        const x = ((d.nx + Math.sin(t * 0.11 + d.phase) * 0.03) * W);
        const y = ((d.ny + Math.cos(t * 0.16 + d.phase) * 0.02) * H);
        const r = d.r * (Math.min(W, H) / 760);
        const pulse = 1 + Math.sin(t * 1.4 + d.phase) * 0.06;

        ctx.save();
        ctx.translate(x, y);
        ctx.globalAlpha = d.alpha;

        ctx.strokeStyle = hsl(d.hue, 48, 68, 0.72);
        ctx.lineWidth = Math.max(1.2, r * 0.14);
        ctx.lineCap = 'round';
        for (let k = -2; k <= 2; k++) {
          const tx = k * r * 0.34;
          const sway = Math.sin(t * 1.6 + d.phase + k) * r * 0.42;
          ctx.beginPath();
          ctx.moveTo(tx, r * 0.12);
          ctx.bezierCurveTo(tx + sway, r * 0.75, tx - sway * 0.8, r * 1.35, tx + sway * 0.5, r * 1.9);
          ctx.stroke();
        }

        const g = ctx.createRadialGradient(-r * 0.22, -r * 0.38, r * 0.1, 0, 0, r);
        g.addColorStop(0, hsl(48, 80, 95, 0.94));
        g.addColorStop(0.55, hsl(d.hue, 52, 80, 0.84));
        g.addColorStop(1, hsl((d.hue + 20) % 360, 44, 68, 0.7));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * pulse, r * 0.84 / pulse, 0, Math.PI, 0);
        ctx.quadraticCurveTo(r * 0.5, r * 0.26, 0, r * 0.16);
        ctx.quadraticCurveTo(-r * 0.5, r * 0.26, -r * pulse, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(92, 80, 118, 0.38)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    // Sculpted, billowing, 3D-shaded translucent jelly-wave hills (closely matching assets/m07.jpg!)
    _drawJellyHillLayer(ctx, W, H, t, world, idx, baseYNorm, hslLeft, hslRight, hslShadow, ampNorm) {
      const steps = 22;
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const nx = i / steps;
        const x = nx * W;
        // Dramatic organic rolling jelly swells (high sculpted mounds on left & right, flowing swells across center)
        const valley = Math.sin(nx * Math.PI) * (idx < 2 ? 0.06 : 0.035);
        const rightRise = idx <= 2 ? Math.pow(Math.max(0, nx - 0.42), 1.65) * 0.22 : Math.pow(Math.max(0, nx - 0.65), 1.6) * 0.12;
        const leftRise = Math.pow(Math.max(0, 0.38 - nx), 1.65) * (idx <= 2 ? 0.18 : 0.11);
        const mound = Math.sin(nx * (6.2 + idx * 1.4) + idx * 2.1) * ampNorm * 1.15;
        const wave1 = Math.sin(nx * (4.6 + idx * 0.8) + t * (0.38 + idx * 0.06) + idx * 1.9) * ampNorm;
        const wave2 = Math.cos(nx * (9.2 - idx * 0.5) - t * 0.26 + idx * 2.5) * (ampNorm * 0.48);
        const flow = world.fluid.sample(x, baseYNorm * H);
        const fluidBump = Math.max(-20, Math.min(20, flow.vy * 0.11));
        const y = (baseYNorm + valley - rightRise - leftRise + mound + wave1 + wave2) * H + fluidBump;
        pts.push({ x: x, y: y });
      }

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, H + 24);
      ctx.lineTo(pts[0].x, pts[0].y);
      for (let i = 0; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) * 0.5;
        const my = (pts[i].y + pts[i + 1].y) * 0.5;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      ctx.lineTo(W, pts[pts.length - 1].y);
      ctx.lineTo(W, H + 24);
      ctx.closePath();

      // Luminous top-lit to deeper-periwinkle vertical-diagonal translucent gradient
      const topY = baseYNorm * H - H * 0.16;
      const botY = Math.min(H, baseYNorm * H + H * 0.28);
      const grad = ctx.createLinearGradient(0, topY, W * 0.35, botY);
      grad.addColorStop(0.0, hsl(hslLeft[0], hslLeft[1], Math.min(92, hslLeft[2] + 12), 0.90));
      grad.addColorStop(0.38, hsl((hslLeft[0] + hslRight[0]) * 0.5, 48, 79, 0.88));
      grad.addColorStop(0.76, hsl(hslRight[0], hslRight[1], hslRight[2], 0.90));
      grad.addColorStop(1.0, hsl(hslShadow[0], hslShadow[1], hslShadow[2], 0.92));
      ctx.fillStyle = grad;
      ctx.fill();

      // Secondary inner fluid-fold shadow ribbon inside the jelly swell for genuine 3D thickness!
      ctx.save();
      ctx.clip();
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y + 22);
      for (let i = 0; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) * 0.5;
        const my = (pts[i].y + pts[i + 1].y) * 0.5 + 22 + Math.sin(i * 0.8 + t * 0.5 + idx) * 10;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y + 20, mx, my);
      }
      ctx.lineTo(W, pts[pts.length - 1].y + 24);
      ctx.lineTo(W, H + 24);
      ctx.lineTo(0, H + 24);
      ctx.closePath();
      const foldGrad = ctx.createLinearGradient(0, topY + 20, W, botY);
      foldGrad.addColorStop(0, hsl(hslShadow[0], hslShadow[1] + 6, hslShadow[2] + 4, 0.26));
      foldGrad.addColorStop(0.5, hsl(hslRight[0], hslRight[1] + 6, hslRight[2] - 8, 0.24));
      foldGrad.addColorStop(1, hsl(hslShadow[0], hslShadow[1] + 8, hslShadow[2], 0.32));
      ctx.fillStyle = foldGrad;
      ctx.fill();

      // Glossy milky-pearl fluid streaks curving inside the translucent jelly ridge
      for (let s = 0; s < 3; s++) {
        const startIdx = 2 + s * 6;
        if (startIdx + 3 >= pts.length) break;
        const p0 = pts[startIdx];
        const p1 = pts[startIdx + 2];
        const p2 = pts[startIdx + 3];
        ctx.strokeStyle = 'rgba(255, 253, 246, 0.44)';
        ctx.lineWidth = 7 - idx * 0.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y + 11);
        ctx.quadraticCurveTo(p1.x, p1.y + 8, p2.x, p2.y + 14);
        ctx.stroke();
      }
      ctx.restore();

      // Thick luminous milky-cream sunlit rim highlight along the wave crest
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y + 1.5);
      for (let i = 0; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) * 0.5;
        const my = (pts[i].y + pts[i + 1].y) * 0.5 + 1.5;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y + 1.5, mx, my);
      }
      ctx.lineTo(W, pts[pts.length - 1].y + 1.5);
      ctx.strokeStyle = 'rgba(255, 253, 242, 0.72)';
      ctx.lineWidth = 5.5 - idx * 0.45;
      ctx.stroke();

      // Crisp delicate hand-inked mauve-sepia storybook contour line
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 0; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) * 0.5;
        const my = (pts[i].y + pts[i + 1].y) * 0.5;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      ctx.lineTo(W, pts[pts.length - 1].y);
      ctx.strokeStyle = 'rgba(84, 72, 108, 0.48)';
      ctx.lineWidth = 1.45;
      ctx.stroke();

      // Glossy translucent jelly dewdrop beads nestled along the rolling hills
      if (idx >= 1) {
        const beadCount = 5 + idx * 2;
        for (let b = 0; b < beadCount; b++) {
          const pIdx = Math.floor(((b + 0.5) / beadCount) * (pts.length - 2)) + 1;
          const pt = pts[pIdx];
          const bx = pt.x + Math.sin(b * 3.1 + idx) * 26;
          const by = pt.y + 16 + (b % 3) * 13;
          const br = 4.5 + (b % 3) * 3.5;
          ctx.fillStyle = 'rgba(86, 74, 114, 0.14)';
          ctx.beginPath();
          ctx.ellipse(bx, by + 2.2, br * 1.25, br * 0.74, -0.18 + (b % 2) * 0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 253, 248, 0.48)';
          ctx.beginPath();
          ctx.ellipse(bx, by, br * 1.25, br * 0.72, -0.18 + (b % 2) * 0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(92, 80, 118, 0.32)';
          ctx.lineWidth = 0.9;
          ctx.stroke();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
          ctx.beginPath();
          ctx.ellipse(bx - br * 0.32, by - br * 0.2, br * 0.38, br * 0.2, -0.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    _drawSeabedStains(ctx, W, H, stains, t) {
      if (!stains.length) return;
      ctx.save();
      for (let i = 0; i < stains.length; i++) {
        const st = stains[i];
        const x = st.nx * W;
        const y = st.ny * H;
        const r = st.r * Math.min(W, H) * (1 + st.pulse * 0.18 + Math.sin(t * 1.1 + i) * 0.04);
        const grad = ctx.createRadialGradient(x, y, r * 0.08, x, y, r);
        grad.addColorStop(0, hsl(st.h, st.s + 12, Math.min(90, st.l + 3), st.strength * 0.85));
        grad.addColorStop(0.58, hsl(st.h, st.s + 4, st.l, st.strength * 0.48));
        grad.addColorStop(1, hsl(st.h, st.s, st.l, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(x, y, r * 1.4, r * 0.82, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Iconic right-side Elder Jelly Reef Mound (lush bulbous domes + curving ribbon tentacles like assets/m07.jpg!)
    _drawElderReefMound(ctx, W, H, t, reef, stage) {
      const g = reef.growth;
      const scale = (0.58 + g * 0.50) * (Math.min(W, H) / 760);
      const pulse = 1 + reef.pulse * 0.08 + Math.sin(reef.breathPhase) * 0.024;
      const cx = W * 0.72;
      const cy = H * 0.48;

      ctx.save();
      ctx.translate(cx, cy);

      if (reef.glow > 0.14 || stage >= 1) {
        const auraR = 250 * scale;
        const aura = ctx.createRadialGradient(0, -30 * scale, 10, 0, -20 * scale, auraR);
        aura.addColorStop(0, hsl(reef.tintTop.h, 76, 92, 0.30 * reef.glow + stage * 0.045));
        aura.addColorStop(0.6, hsl(reef.tintLeft.h, 62, 86, 0.15 * reef.glow));
        aura.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, -20 * scale, auraR, 0, Math.PI * 2);
        ctx.fill();
      }

      // 1) Left rose-lavender dome
      this._drawReefDome(ctx, -118 * scale, -14 * scale, 92 * scale * pulse, 84 * scale / pulse, reef.tintLeft, t, -0.18, 6);
      // 2) Top-right monumental seafoam-aqua crown dome
      this._drawReefDome(ctx, 28 * scale, -104 * scale, 114 * scale * pulse, 98 * scale / pulse, reef.tintTop, t + 1.1, 0.06, 7);
      // 3) Center-lower glowing mint-aqua dome
      this._drawReefDome(ctx, -44 * scale, 64 * scale, 82 * scale * pulse, 74 * scale / pulse, reef.tintLow, t + 2.3, -0.08, 6);

      ctx.restore();
    }

    _drawReefDome(ctx, x, y, rx, ry, col, t, tilt, tentacleCount) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tilt + Math.sin(t * 0.75 + x * 0.01) * 0.025);

      // Rich curving S-wavy translucent silk-veil tentacles melting down into the jelly hills!
      for (let i = 0; i < tentacleCount; i++) {
        const frac = tentacleCount === 1 ? 0.5 : i / (tentacleCount - 1);
        const ax = (frac - 0.5) * rx * 1.48;
        const len = ry * (2.15 + Math.sin(frac * Math.PI) * 0.95);
        const sideBend = (frac - 0.5) * rx * 0.55;
        const sway1 = Math.sin(t * 0.95 + i * 1.35) * rx * 0.24 + sideBend * 0.4;
        const sway2 = Math.cos(t * 0.75 + i * 1.8) * rx * 0.34 - sideBend * 0.25;
        const sway3 = Math.sin(t * 0.85 + i * 2.1) * rx * 0.28 + sideBend * 0.65;
        const w = rx * (0.16 + Math.sin(frac * Math.PI) * 0.06);

        const tg = ctx.createLinearGradient(ax, 0, ax + sway3, len);
        tg.addColorStop(0, hsl(col.h, col.s + 6, Math.min(92, col.l + 4), 0.90));
        tg.addColorStop(0.5, hsl((col.h + 24) % 360, col.s, col.l - 2, 0.78));
        tg.addColorStop(1, hsl((col.h + 42) % 360, col.s - 6, col.l + 4, 0.22));

        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.moveTo(ax - w * 0.52, ry * 0.08);
        ctx.bezierCurveTo(ax - w * 0.55 + sway1, len * 0.34, ax + sway2 - w * 0.36, len * 0.68, ax + sway3, len);
        ctx.bezierCurveTo(ax + sway2 + w * 0.36, len * 0.68, ax + w * 0.55 + sway1, len * 0.34, ax + w * 0.52, ry * 0.08);
        ctx.closePath();
        ctx.fill();

        // Pearl sheen thread inside tentacle
        ctx.strokeStyle = 'rgba(255, 253, 245, 0.42)';
        ctx.lineWidth = Math.max(1.2, w * 0.18);
        ctx.beginPath();
        ctx.moveTo(ax, ry * 0.14);
        ctx.bezierCurveTo(ax + sway1 * 0.9, len * 0.34, ax + sway2 * 0.9, len * 0.68, ax + sway3 * 0.92, len * 0.92);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(86, 74, 112, 0.44)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }

      // Plump hemispherical translucent reef dome path
      const dome = new Path2D();
      dome.moveTo(-rx, ry * 0.16);
      dome.bezierCurveTo(-rx * 1.06, -ry * 1.08, rx * 1.06, -ry * 1.08, rx, ry * 0.16);
      const scallops = 6;
      for (let s = scallops; s >= 1; s--) {
        const sx1 = -rx + (s / scallops) * rx * 2;
        const sx0 = -rx + ((s - 1) / scallops) * rx * 2;
        const mx = (sx0 + sx1) * 0.5;
        dome.quadraticCurveTo(mx, ry * 0.35, sx0, ry * 0.16);
      }
      dome.closePath();

      const domeGrad = ctx.createRadialGradient(-rx * 0.30, -ry * 0.48, rx * 0.08, rx * 0.1, 0, rx * 1.32);
      domeGrad.addColorStop(0.0, hsl(48, 86, 96, 0.96));
      domeGrad.addColorStop(0.32, hsl(col.h, col.s + 8, Math.min(90, col.l + 4), 0.93));
      domeGrad.addColorStop(0.74, hsl((col.h + 18) % 360, col.s + 2, col.l - 7, 0.90));
      domeGrad.addColorStop(1.0, hsl((col.h + 36) % 360, col.s - 2, col.l - 17, 0.88));
      ctx.fillStyle = domeGrad;
      ctx.fill(dome);

      // Clipped raised glossy pearl-dewdrop blisters cleanly nested on the dome
      ctx.save();
      ctx.clip(dome);
      const spots = [
        { ox: -0.36, oy: -0.34, sx: 0.25, sy: 0.17, rot: -0.28 },
        { ox: 0.06,  oy: -0.52, sx: 0.30, sy: 0.18, rot: 0.04 },
        { ox: 0.44,  oy: -0.24, sx: 0.23, sy: 0.16, rot: 0.34 },
        { ox: -0.06, oy: -0.14, sx: 0.21, sy: 0.14, rot: -0.05 },
        { ox: -0.62, oy: -0.06, sx: 0.16, sy: 0.12, rot: -0.42 },
        { ox: 0.26,  oy: 0.02,  sx: 0.15, sy: 0.11, rot: 0.2 }
      ];
      for (let i = 0; i < spots.length; i++) {
        const sp = spots[i];
        const sx = sp.ox * rx;
        const sy = sp.oy * ry;
        const srX = sp.sx * rx;
        const srY = sp.sy * ry;

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(sp.rot);

        ctx.fillStyle = 'rgba(84, 72, 114, 0.22)';
        ctx.beginPath();
        ctx.ellipse(srX * 0.06, srY * 0.30, srX * 1.04, srY * 0.98, 0, 0, Math.PI * 2);
        ctx.fill();

        const bg = ctx.createRadialGradient(-srX * 0.26, -srY * 0.3, srX * 0.05, 0, 0, srX * 1.15);
        bg.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        bg.addColorStop(0.55, hsl((col.h + i * 16) % 360, col.s + 8, 86, 0.88));
        bg.addColorStop(1, hsl(col.h, col.s + 2, col.l - 12, 0.68));
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.ellipse(0, 0, srX, srY, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(86, 74, 112, 0.40)';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.beginPath();
        ctx.ellipse(-srX * 0.26, -srY * 0.28, srX * 0.34, srY * 0.24, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      ctx.strokeStyle = 'rgba(82, 70, 108, 0.58)';
      ctx.lineWidth = 1.75;
      ctx.stroke(dome);

      ctx.restore();
    }

    // Painterly curvy wavy-edged kelp & organic branching storybook coral (echoing assets/m07.jpg!)
    _drawFlora(ctx, fl, W, H, t) {
      const x = fl.nx * W;
      const y = fl.ny * H;
      const h = fl.baseHeight * H * fl.growth;
      if (h < 8) return;

      ctx.save();
      ctx.translate(x, y);

      if (fl.kind === 'kelp') {
        for (let b = 0; b < fl.branches; b++) {
          const offset = (b - (fl.branches - 1) * 0.5) * 16;
          const bh = h * (0.72 + (b % 2) * 0.30);
          const curveDir = (b - (fl.branches - 1) * 0.5) * 0.35;
          const sway = fl.sway * bh * 0.45 + Math.sin(t * 1.3 + fl.phase + b) * 11 + curveDir * bh * 0.5;
          const segs = 7;

          const grad = ctx.createLinearGradient(offset, 0, offset + sway, -bh);
          grad.addColorStop(0, hsl(fl.hue, fl.sat + 4, fl.light - 12, 0.94));
          grad.addColorStop(0.55, hsl(fl.hue + 8, fl.sat + 8, fl.light + 2, 0.92));
          grad.addColorStop(1, hsl(fl.hue + 16, fl.sat + 12, Math.min(93, fl.light + 12 + fl.glow * 10), 0.90));

          const left = [];
          const right = [];
          for (let s = 0; s <= segs; s++) {
            const frac = s / segs;
            const sy = -bh * frac;
            const sx = offset + sway * Math.pow(frac, 1.35) + Math.sin(frac * 5.2 + t * 1.4 + b) * (7 * frac);
            const lobe = 1 + Math.sin(frac * Math.PI * 4) * 0.34;
            const halfW = (11 + fl.growth * 5) * Math.sin(Math.pow(frac, 0.65) * Math.PI * 0.92 + 0.15) * lobe;
            left.push({ x: sx - halfW, y: sy });
            right.push({ x: sx + halfW, y: sy });
          }

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(left[0].x, 6);
          for (let s = 1; s < left.length; s++) {
            const prev = left[s - 1];
            const cur = left[s];
            ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + cur.x) * 0.5, (prev.y + cur.y) * 0.5);
          }
          const tip = left[left.length - 1];
          ctx.lineTo(tip.x, tip.y);
          for (let s = right.length - 1; s >= 1; s--) {
            const cur = right[s];
            const prev = right[s - 1];
            ctx.quadraticCurveTo(cur.x, cur.y, (cur.x + prev.x) * 0.5, (cur.y + prev.y) * 0.5);
          }
          ctx.lineTo(right[0].x, 6);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = 'rgba(84, 78, 108, 0.52)';
          ctx.lineWidth = 1.3;
          ctx.stroke();

          // Soft pale central vein
          ctx.strokeStyle = 'rgba(255, 253, 240, 0.56)';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(offset, 0);
          ctx.quadraticCurveTo(offset + sway * 0.42, -bh * 0.5, tip.x, tip.y + 8);
          ctx.stroke();
        }
      } else {
        // Organic curvy branching pastel coral with rounded bulbous tips
        const count = fl.branches + 1;
        for (let b = 0; b < count; b++) {
          const frac = count === 1 ? 0.5 : b / (count - 1);
          const ang = -Math.PI * 0.5 + (frac - 0.5) * 1.15 + fl.sway * 0.22;
          const blen = h * (0.65 + Math.sin(frac * Math.PI) * 0.42);
          const tipX = Math.cos(ang) * blen + Math.sin(t * 1.1 + fl.phase + b) * 5;
          const tipY = Math.sin(ang) * blen;
          const ctrlX = tipX * 0.35 + (frac - 0.5) * 18;
          const ctrlY = tipY * 0.62;
          const subX = (ctrlX + tipX) * 0.52 + (b % 2 === 0 ? 14 : -14);
          const subY = (ctrlY + tipY) * 0.56 - 10;
          const strokeW = 9.5 * fl.growth + 3.5;

          ctx.lineCap = 'round';
          // Outer ink outline
          ctx.strokeStyle = 'rgba(92, 78, 110, 0.50)';
          ctx.lineWidth = strokeW + 2.8;
          ctx.beginPath();
          ctx.moveTo((frac - 0.5) * 12, 5);
          ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
          ctx.moveTo(ctrlX * 0.85, ctrlY * 0.85);
          ctx.quadraticCurveTo((ctrlX + subX) * 0.5, (ctrlY + subY) * 0.5, subX, subY);
          ctx.stroke();

          // Warm pastel coral body
          ctx.strokeStyle = hsl(fl.hue + b * 7, fl.sat + 12, Math.min(90, fl.light + 4 + fl.glow * 10), 0.95);
          ctx.lineWidth = strokeW;
          ctx.beginPath();
          ctx.moveTo((frac - 0.5) * 12, 5);
          ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
          ctx.moveTo(ctrlX * 0.85, ctrlY * 0.85);
          ctx.quadraticCurveTo((ctrlX + subX) * 0.5, (ctrlY + subY) * 0.5, subX, subY);
          ctx.stroke();

          // Sunlit highlight pearl tip
          ctx.fillStyle = hsl(fl.hue + 14, 74, 94, 0.9);
          ctx.beginPath();
          ctx.arc(tipX, tipY, 3.8 + fl.glow * 3.2, 0, Math.PI * 2);
          ctx.arc(subX, subY, 2.8 + fl.glow * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    _drawDyePlumes(ctx, plumes) {
      if (!plumes.length) return;
      ctx.save();
      for (let i = 0; i < plumes.length; i++) {
        const p = plumes[i];
        const grad = ctx.createRadialGradient(p.x, p.y, p.r * 0.08, p.x, p.y, p.r);
        grad.addColorStop(0, hsl(p.h, p.s + 12, Math.min(92, p.l + 4), p.alpha));
        grad.addColorStop(0.55, hsl(p.h, p.s, p.l, p.alpha * 0.55));
        grad.addColorStop(1, hsl(p.h, p.s, p.l, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawWaveRibbons(ctx, ribbons) {
      if (!ribbons.length) return;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 0; i < ribbons.length; i++) {
        const pts = ribbons[i].points;
        if (pts.length < 2) continue;
        for (let j = 1; j < pts.length; j++) {
          const p0 = pts[j - 1];
          const p1 = pts[j];
          const lifeFrac = 1 - p1.age / p1.maxAge;
          const taper = Math.sin((j / pts.length) * Math.PI);
          const alpha = Math.max(0, lifeFrac * taper * 0.56);
          if (alpha < 0.01) continue;

          ctx.strokeStyle = hsl(ribbons[i].hue, 68, 92, alpha);
          ctx.lineWidth = 4.5 + taper * 13 * lifeFrac;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();

          ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.96).toFixed(3)})`;
          ctx.lineWidth = 1.6 + taper * 2.6;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y - 2);
          ctx.lineTo(p1.x, p1.y - 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawRipples(ctx, ripples) {
      if (!ripples.length) return;
      ctx.save();
      for (let i = 0; i < ripples.length; i++) {
        const rp = ripples[i];
        const a = Math.pow(1 - rp.life / rp.maxLife, 1.5) * 0.66;
        ctx.strokeStyle = hsl(rp.h, rp.s, 95, a);
        ctx.lineWidth = 2.8 * (1 - rp.life / rp.maxLife) + 0.8;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.72, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Hero Storybook Watercolor Jelly Creature renderer (plump 3D translucent bell + clipped glossy blisters + curly silk tentacles!)
    _drawJelly(ctx, j, t, world) {
      const popScale = 1 + Math.sin(j.birthPop * Math.PI) * 0.16;
      const r = j.radius * popScale;
      const scaleX = 1 + j.squash * 0.34;
      const scaleY = 1 - j.squash * 0.26;

      ctx.save();

      // 0. Elastic drag jelly-tether visual if child is pulling this jelly
      if (j.draggedBy && (Math.abs(j.stretchX) > 4 || Math.abs(j.stretchY) > 4)) {
        ctx.save();
        ctx.strokeStyle = hsl(j.color.h, j.color.s + 10, 92, 0.58);
        ctx.lineWidth = Math.max(4, r * 0.22);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(j.x, j.y);
        ctx.lineTo(j.x + j.stretchX, j.y + j.stretchY);
        ctx.stroke();
        ctx.restore();
      }

      // 1. Soft bioluminescent aura for big merged jellies (Tier 3-5 or spin glow)
      if (j.tier >= 3 || j.spinGlow > 0.05) {
        const auraR = r * (1.85 + j.spinGlow * 0.45);
        const aura = ctx.createRadialGradient(j.x, j.y, r * 0.2, j.x, j.y, auraR);
        const aAlpha = (j.tier >= 4 ? 0.28 : j.tier === 3 ? 0.14 : 0) + j.spinGlow * 0.26;
        aura.addColorStop(0, hsl(j.color.h, 82, 94, Math.min(0.50, aAlpha)));
        aura.addColorStop(0.6, hsl((j.color.h + 36) % 360, 74, 88, Math.min(0.24, aAlpha * 0.5)));
        aura.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(j.x, j.y, auraR, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Curly Flowing Wavy Ribbon Tentacles (drawn in world coordinates from Verlet chain)
      this._drawJellyTentacles(ctx, j, r, t);

      // 3. Transform to jelly dome local coordinates
      ctx.translate(j.x, j.y);
      ctx.rotate(j.tilt);
      ctx.scale(scaleX, scaleY);

      // Build plump, round storybook jelly bell dome path
      const domePath = this._buildDomePath(r, j.wobblePhase, j.wobbleAmp);

      // Under-skirt translucent ruffled petticoat
      ctx.save();
      ctx.fillStyle = hsl((j.color.h + 14) % 360, j.color.s + 6, Math.min(93, j.color.l + 6), 0.72);
      ctx.beginPath();
      ctx.ellipse(0, r * 0.24, r * 0.88, r * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Rich 3D spherical watercolor bell gradient (sunlit cream top-left -> pastel body -> dusty-mauve bottom-right shadow!)
      const cMain = j.color;
      const cSec = j.colorHistory[1] || { h: (cMain.h + 24) % 360, s: cMain.s, l: cMain.l };
      const domeGrad = ctx.createRadialGradient(-r * 0.30, -r * 0.48, r * 0.08, r * 0.08, r * 0.06, r * 1.28);
      domeGrad.addColorStop(0.0, hsl(48, 90, 97, 0.96));
      domeGrad.addColorStop(0.26, hsl(cMain.h, cMain.s + 8, Math.min(91, cMain.l + 4), 0.92));
      domeGrad.addColorStop(0.70, hsl(cMain.h, cMain.s + 2, cMain.l - 6, 0.88));
      domeGrad.addColorStop(1.0, hsl(cSec.h, cSec.s, cSec.l - 16, 0.85));

      ctx.fillStyle = domeGrad;
      ctx.fill(domePath);

      // 4. Clipped interior: lineage patterns + raised glossy pearl dewdrop blisters (cleanly nested inside dome!)
      ctx.save();
      ctx.clip(domePath);
      this._drawJellyPattern(ctx, j, r, t);

      for (let i = 0; i < j.blisters.length; i++) {
        const bl = j.blisters[i];
        const bx = bl.ox * r * 0.92;
        const by = bl.oy * r * 0.95 - r * 0.10;
        const brx = bl.rx * r;
        const bry = bl.ry * r;

        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(bl.rot);

        // Soft mauve shadow crescent underneath blister for genuine 3D bumpiness
        ctx.fillStyle = 'rgba(84, 70, 112, 0.20)';
        ctx.beginPath();
        ctx.ellipse(brx * 0.05, bry * 0.28, brx * 1.03, bry * 0.96, 0, 0, Math.PI * 2);
        ctx.fill();

        const bg = ctx.createRadialGradient(-brx * 0.26, -bry * 0.28, brx * 0.05, 0, 0, brx * 1.15);
        bg.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
        bg.addColorStop(0.55, hsl(bl.color.h, bl.color.s + 8, Math.min(92, bl.color.l + 3), 0.86));
        bg.addColorStop(1, hsl(bl.color.h, bl.color.s + 2, bl.color.l - 10, 0.62));
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.ellipse(0, 0, brx, bry, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(88, 76, 114, 0.36)';
        ctx.lineWidth = Math.max(0.85, r * 0.025);
        ctx.stroke();

        // Crisp glossy white specular catchlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.beginPath();
        ctx.ellipse(-brx * 0.26, -bry * 0.28, brx * 0.36, bry * 0.24, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // Sunlit pearlescent crescent rim gloss along upper-left arch
      ctx.strokeStyle = 'rgba(255, 254, 246, 0.78)';
      ctx.lineWidth = Math.max(1.6, r * 0.055);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, -r * 0.02, r * 0.84, -Math.PI * 0.80, -Math.PI * 0.36);
      ctx.stroke();

      // Delicate storybook mauve-sepia ink contour outline
      ctx.strokeStyle = 'rgba(78, 66, 104, 0.64)';
      ctx.lineWidth = Math.max(1.4, r * 0.042);
      ctx.stroke(domePath);

      // 5. Combinatorial evolved ornaments
      if (j.ornament !== 'none') {
        this._drawJellyOrnament(ctx, j, r, t);
      }

      // 6. Adorable expressive storybook face
      this._drawJellyFace(ctx, j, r, t);

      ctx.restore();
    }

    // Taller, plumper, rounder storybook mushroom-bell dome matching assets/m07.jpg
    _buildDomePath(r, wobblePhase, wobbleAmp) {
      const path = new Path2D();
      const domeSegs = 18;
      const pts = [];
      for (let i = 0; i <= domeSegs; i++) {
        const a = Math.PI + (i / domeSegs) * Math.PI;
        const wob = 1 + Math.sin(a * 3 + wobblePhase) * wobbleAmp * 0.5;
        const px = Math.cos(a) * r * 1.04 * wob;
        const py = Math.sin(a) * r * 0.98 * wob + r * 0.16;
        pts.push({ x: px, y: py });
      }
      path.moveTo(pts[0].x, pts[0].y);
      for (let i = 0; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) * 0.5;
        const my = (pts[i].y + pts[i + 1].y) * 0.5;
        path.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      path.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);

      const scallops = 5;
      const rightX = pts[pts.length - 1].x;
      const leftX = pts[0].x;
      const baseY = r * 0.18;
      for (let s = scallops; s >= 1; s--) {
        const x1 = leftX + (s / scallops) * (rightX - leftX);
        const x0 = leftX + ((s - 1) / scallops) * (rightX - leftX);
        const mx = (x0 + x1) * 0.5;
        const dip = r * (0.14 + Math.sin(wobblePhase + s * 1.4) * wobbleAmp * 0.32);
        path.quadraticCurveTo(mx, baseY + dip, x0, baseY);
      }
      path.closePath();
      return path;
    }

    _drawJellyTentacles(ctx, j, r, t) {
      const style = j.tentacleStyle;
      for (let i = 0; i < j.tentacles.length; i++) {
        const tent = j.tentacles[i];
        const pts = tent.pts;
        if (pts.length < 3) continue;

        const baseW = r * (style === 'ribbonFrill' ? 0.21 : 0.155) * tent.widthScale;
        const leftPts = [];
        const rightPts = [];

        for (let s = 0; s < pts.length; s++) {
          const frac = s / (pts.length - 1);
          const p = pts[s];
          const pNext = pts[Math.min(pts.length - 1, s + 1)];
          const pPrev = pts[Math.max(0, s - 1)];
          const dx = pNext.x - pPrev.x;
          const dy = pNext.y - pPrev.y;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len;
          const ny = dx / len;
          const curlOffset = Math.sin(frac * 5.2 + tent.phase - t * 2.2) * r * 0.11 * frac;
          const ruffle = style === 'ribbonFrill' ? (1 + Math.sin(s * 1.9 - t * 4) * 0.34) : (1 + Math.sin(s * 1.3) * 0.12);
          const halfW = baseW * (1 - frac * 0.72) * ruffle;
          leftPts.push({ x: p.x + nx * (halfW + curlOffset), y: p.y + ny * (halfW + curlOffset) });
          rightPts.push({ x: p.x - nx * (halfW - curlOffset), y: p.y - ny * (halfW - curlOffset) });
        }

        const c = tent.color;
        const tip = pts[pts.length - 1];
        const grad = ctx.createLinearGradient(pts[0].x, pts[0].y, tip.x, tip.y);
        grad.addColorStop(0, hsl(c.h, c.s + 6, Math.min(92, c.l + 4), 0.90));
        grad.addColorStop(0.6, hsl((c.h + 18) % 360, c.s + 6, Math.min(91, c.l + 3), 0.82));
        grad.addColorStop(1, hsl((c.h + 32) % 360, c.s + 10, 92, style === 'glowTipped' ? 0.94 : 0.70));

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(leftPts[0].x, leftPts[0].y);
        for (let s = 1; s < leftPts.length; s++) {
          const prev = leftPts[s - 1];
          const cur = leftPts[s];
          ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + cur.x) * 0.5, (prev.y + cur.y) * 0.5);
        }
        ctx.lineTo(leftPts[leftPts.length - 1].x, leftPts[leftPts.length - 1].y);
        for (let s = rightPts.length - 1; s >= 1; s--) {
          const cur = rightPts[s];
          const prev = rightPts[s - 1];
          ctx.quadraticCurveTo(cur.x, cur.y, (cur.x + prev.x) * 0.5, (cur.y + prev.y) * 0.5);
        }
        ctx.lineTo(rightPts[0].x, rightPts[0].y);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(84, 72, 108, 0.50)';
        ctx.lineWidth = Math.max(1.05, r * 0.033);
        ctx.stroke();

        if (style === 'pearlTipped' || style === 'glowTipped') {
          ctx.fillStyle = style === 'glowTipped'
            ? hsl(48, 94, 92, 0.94)
            : hsl(c.h, 64, 94, 0.94);
          ctx.beginPath();
          ctx.arc(tip.x, tip.y, Math.max(2.8, r * 0.095), 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(88, 76, 114, 0.42)';
          ctx.lineWidth = 0.85;
          ctx.stroke();
        }
      }
    }

    _drawJellyPattern(ctx, j, r, t) {
      const hist = j.colorHistory;
      if (j.pattern === 'marble' || hist.length >= 2) {
        for (let i = 1; i < Math.min(4, hist.length); i++) {
          const c = hist[i];
          const yOff = -r * 0.40 + i * r * 0.24;
          ctx.strokeStyle = hsl(c.h, c.s + 14, Math.min(90, c.l + 1), 0.48);
          ctx.lineWidth = r * 0.24;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-r * 0.98, yOff);
          ctx.bezierCurveTo(
            -r * 0.3, yOff - r * 0.25 * Math.sin(t + i),
            r * 0.3, yOff + r * 0.25 * Math.cos(t + i),
            r * 0.98, yOff - r * 0.08
          );
          ctx.stroke();
        }
      }

      if (j.pattern === 'auroraBands') {
        for (let i = 0; i < 3; i++) {
          const c = hist[i % hist.length];
          ctx.fillStyle = hsl((c.h + i * 48) % 360, 78, 86, 0.38);
          ctx.beginPath();
          ctx.ellipse(0, -r * 0.38 + i * r * 0.24, r * 0.96, r * 0.17, -0.18, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (j.pattern === 'starGlitter') {
        for (let i = 0; i < 6; i++) {
          const ang = i * 1.15 + t * 0.35;
          const dist = r * (0.24 + (i % 3) * 0.18);
          const sx = Math.cos(ang) * dist;
          const sy = Math.sin(ang) * dist * 0.65 - r * 0.26;
          this._drawFourPointStar(ctx, sx, sy, r * 0.12, 'rgba(255, 253, 224, 0.92)');
        }
      } else if (j.pattern === 'heartCore') {
        const hr = r * (0.25 + Math.sin(t * 3.2) * 0.03);
        ctx.save();
        ctx.translate(0, -r * 0.26);
        ctx.fillStyle = hsl(346, 86, 88, 0.68);
        ctx.beginPath();
        ctx.moveTo(0, hr * 0.55);
        ctx.bezierCurveTo(-hr * 1.1, -hr * 0.15, -hr * 0.65, -hr * 1.0, 0, -hr * 0.35);
        ctx.bezierCurveTo(hr * 0.65, -hr * 1.0, hr * 1.1, -hr * 0.15, 0, hr * 0.55);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    _drawJellyOrnament(ctx, j, r, t) {
      const c = j.colorHistory[j.colorHistory.length - 1] || j.color;
      ctx.save();
      ctx.strokeStyle = 'rgba(84, 72, 108, 0.56)';
      ctx.lineWidth = Math.max(1.15, r * 0.036);

      if (j.ornament === 'horns') {
        for (let s = -1; s <= 1; s += 2) {
          ctx.fillStyle = hsl((c.h + 40) % 360, 74, 88, 0.92);
          ctx.beginPath();
          ctx.moveTo(s * r * 0.28, -r * 0.72);
          ctx.quadraticCurveTo(s * r * 0.56, -r * 1.16, s * r * 0.64, -r * 1.06);
          ctx.quadraticCurveTo(s * r * 0.54, -r * 0.74, s * r * 0.48, -r * 0.60);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else if (j.ornament === 'bunnyEars') {
        for (let s = -1; s <= 1; s += 2) {
          const wig = Math.sin(t * 2.8 + s) * 0.1;
          ctx.save();
          ctx.translate(s * r * 0.32, -r * 0.72);
          ctx.rotate(s * 0.30 + wig);
          ctx.fillStyle = hsl(c.h, c.s + 8, 87, 0.92);
          ctx.beginPath();
          ctx.ellipse(0, -r * 0.28, r * 0.14, r * 0.35, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(255, 240, 244, 0.76)';
          ctx.beginPath();
          ctx.ellipse(0, -r * 0.26, r * 0.06, r * 0.20, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (j.ornament === 'crown') {
        ctx.fillStyle = hsl(45, 90, 84, 0.95);
        ctx.beginPath();
        ctx.moveTo(-r * 0.34, -r * 0.74);
        ctx.lineTo(-r * 0.28, -r * 1.08);
        ctx.lineTo(-r * 0.1, -r * 0.88);
        ctx.lineTo(0, -r * 1.16);
        ctx.lineTo(r * 0.1, -r * 0.88);
        ctx.lineTo(r * 0.28, -r * 1.08);
        ctx.lineTo(r * 0.34, -r * 0.74);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
        ctx.beginPath();
        ctx.arc(0, -r * 1.17, r * 0.06, 0, Math.PI * 2);
        ctx.arc(-r * 0.28, -r * 1.09, r * 0.045, 0, Math.PI * 2);
        ctx.arc(r * 0.28, -r * 1.09, r * 0.045, 0, Math.PI * 2);
        ctx.fill();
      } else if (j.ornament === 'starAntlers') {
        for (let s = -1; s <= 1; s += 2) {
          ctx.strokeStyle = hsl(44, 86, 86, 0.94);
          ctx.lineWidth = Math.max(2.6, r * 0.08);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(s * r * 0.26, -r * 0.72);
          ctx.quadraticCurveTo(s * r * 0.46, -r * 1.02, s * r * 0.58, -r * 1.14);
          ctx.moveTo(s * r * 0.42, -r * 0.94);
          ctx.lineTo(s * r * 0.32, -r * 1.16);
          ctx.stroke();
          this._drawFourPointStar(ctx, s * r * 0.58, -r * 1.15, r * 0.15, 'rgba(255, 253, 224, 0.98)');
        }
      } else if (j.ornament === 'flowerHalo' || j.ornament === 'auroraCrest') {
        const petals = 5;
        for (let p = 0; p < petals; p++) {
          const frac = (p / (petals - 1)) - 0.5;
          const px = frac * r * 0.92;
          const py = -r * 0.88 + Math.abs(frac) * r * 0.25 + Math.sin(t * 2.4 + p) * r * 0.04;
          ctx.fillStyle = hsl((c.h + p * 32) % 360, 76, 88, 0.92);
          ctx.beginPath();
          ctx.arc(px, py, r * 0.11, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        if (j.ornament === 'auroraCrest') {
          this._drawFourPointStar(ctx, 0, -r * 1.14 + Math.sin(t * 2.5) * 3, r * 0.19, 'rgba(255, 254, 232, 0.98)');
        }
      }
      ctx.restore();
    }

    _drawJellyFace(ctx, j, r, t) {
      const fy = -r * 0.02;
      const eyeSpacing = r * 0.30;
      const eyeR = Math.max(2.6, r * 0.102);
      const lx = Math.max(-eyeR * 0.4, Math.min(eyeR * 0.4, j.lookX * eyeR * 0.45));
      const ly = Math.max(-eyeR * 0.35, Math.min(eyeR * 0.35, j.lookY * eyeR * 0.35));

      ctx.save();

      const cheekAlpha = j.emotion === 'happy' || j.emotion === 'pouty' ? 0.58 : 0.36;
      const cheekR = r * (j.emotion === 'pouty' ? 0.16 : 0.13);
      ctx.fillStyle = `rgba(244, 144, 166, ${cheekAlpha})`;
      ctx.beginPath();
      ctx.ellipse(-eyeSpacing * 1.38, fy + r * 0.11, cheekR * 1.2, cheekR * 0.78, 0, 0, Math.PI * 2);
      ctx.ellipse(eyeSpacing * 1.38, fy + r * 0.11, cheekR * 1.2, cheekR * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();

      const ink = '#4a3d5c';
      ctx.strokeStyle = ink;
      ctx.fillStyle = ink;
      ctx.lineWidth = Math.max(1.5, r * 0.048);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (j.emotion === 'happy') {
        for (let s = -1; s <= 1; s += 2) {
          ctx.beginPath();
          ctx.arc(s * eyeSpacing, fy + eyeR * 0.2, eyeR * 0.95, Math.PI * 1.12, Math.PI * 1.88);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(0, fy + r * 0.12, r * 0.11, 0.12 * Math.PI, 0.88 * Math.PI);
        ctx.stroke();
      } else if (j.emotion === 'dizzy') {
        for (let s = -1; s <= 1; s += 2) {
          ctx.save();
          ctx.translate(s * eyeSpacing, fy);
          ctx.rotate(t * 7 * s);
          ctx.beginPath();
          for (let a = 0; a < Math.PI * 3.5; a += 0.35) {
            const sr = (a / (Math.PI * 3.5)) * eyeR * 1.15;
            const px = Math.cos(a) * sr;
            const py = Math.sin(a) * sr;
            if (a === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();
        }
        ctx.beginPath();
        ctx.moveTo(-r * 0.1, fy + r * 0.15);
        ctx.quadraticCurveTo(-r * 0.04, fy + r * 0.1, 0, fy + r * 0.15);
        ctx.quadraticCurveTo(r * 0.04, fy + r * 0.2, r * 0.1, fy + r * 0.15);
        ctx.stroke();
      } else if (j.emotion === 'surprised') {
        for (let s = -1; s <= 1; s += 2) {
          ctx.beginPath();
          ctx.arc(s * eyeSpacing, fy, eyeR * 1.18, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(s * eyeSpacing - eyeR * 0.32, fy - eyeR * 0.32, eyeR * 0.42, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = ink;
        }
        ctx.beginPath();
        ctx.ellipse(0, fy + r * 0.15, r * 0.075, r * 0.095, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (j.emotion === 'pouty') {
        for (let s = -1; s <= 1; s += 2) {
          ctx.beginPath();
          ctx.arc(s * eyeSpacing, fy + eyeR * 0.15, eyeR * 0.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(s * eyeSpacing - eyeR * 0.22, fy - eyeR * 0.1, eyeR * 0.32, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = ink;
          ctx.beginPath();
          ctx.moveTo(s * (eyeSpacing - eyeR * 0.9), fy - eyeR * 0.75);
          ctx.lineTo(s * (eyeSpacing + eyeR * 0.9), fy - eyeR * 1.25);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(0, fy + r * 0.21, r * 0.085, Math.PI * 1.18, Math.PI * 1.82);
        ctx.stroke();
      } else if (j.emotion === 'sleepy') {
        for (let s = -1; s <= 1; s += 2) {
          ctx.beginPath();
          ctx.arc(s * eyeSpacing, fy - eyeR * 0.1, eyeR * 0.85, 0.15 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(0, fy + r * 0.14, r * 0.065, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      } else {
        const blinkClose = j.blinkPhase > 0.35;
        for (let s = -1; s <= 1; s += 2) {
          if (blinkClose) {
            ctx.beginPath();
            ctx.moveTo(s * eyeSpacing - eyeR * 0.85, fy);
            ctx.quadraticCurveTo(s * eyeSpacing, fy + eyeR * 0.45, s * eyeSpacing + eyeR * 0.85, fy);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.arc(s * eyeSpacing + lx, fy + ly, eyeR, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(s * eyeSpacing + lx - eyeR * 0.28, fy + ly - eyeR * 0.28, eyeR * 0.38, 0, Math.PI * 2);
            ctx.arc(s * eyeSpacing + lx + eyeR * 0.24, fy + ly + eyeR * 0.26, eyeR * 0.17, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = ink;
          }
        }
        if (j.emotion === 'curious') {
          ctx.beginPath();
          ctx.arc(0, fy + r * 0.15, r * 0.06, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(0, fy + r * 0.1, r * 0.095, 0.18 * Math.PI, 0.82 * Math.PI);
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    _drawFish(ctx, f, t) {
      const ang = Math.atan2(f.vy, f.vx);
      const flip = Math.cos(ang) < 0 ? -1 : 1;
      const tailWag = Math.sin(f.phase) * f.size * 0.42;

      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(ang);
      if (flip < 0) ctx.scale(1, -1);

      const s = f.size;

      ctx.fillStyle = hsl((f.color.h + 22) % 360, f.color.s + 8, 86, 0.82);
      ctx.beginPath();
      ctx.moveTo(-s * 0.75, 0);
      ctx.quadraticCurveTo(-s * 1.45, -s * 0.65 + tailWag, -s * 1.9, -s * 0.25 + tailWag);
      ctx.quadraticCurveTo(-s * 1.35, tailWag * 0.4, -s * 1.85, s * 0.45 + tailWag);
      ctx.quadraticCurveTo(-s * 1.35, s * 0.55 + tailWag * 0.5, -s * 0.75, 0);
      ctx.closePath();
      ctx.fill();

      const bg = ctx.createRadialGradient(s * 0.15, -s * 0.2, s * 0.1, 0, 0, s * 1.1);
      bg.addColorStop(0, hsl(50, 88, 96, 0.96));
      bg.addColorStop(0.45, hsl(f.color.h, f.color.s + 8, f.color.l + 4, 0.94));
      bg.addColorStop(1, hsl(f.color.h, f.color.s, f.color.l - 8, 0.88));
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(0, 0, s, s * 0.64, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(84, 72, 108, 0.54)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.fillStyle = 'rgba(244, 148, 168, 0.48)';
      ctx.beginPath();
      ctx.arc(s * 0.22, s * 0.16, s * 0.18, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#4a3f5c';
      ctx.beginPath();
      ctx.arc(s * 0.42, -s * 0.08, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s * 0.46, -s * 0.13, s * 0.065, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawSeaBunny(ctx, b, t) {
      const r = 18;
      const hopY = -Math.sin(b.hop * Math.PI) * 14;
      const flap = Math.sin(b.phase * (b.emotion === 'happy' ? 2.4 : 1.0)) * 0.35;

      ctx.save();
      ctx.translate(b.x, b.y + hopY);
      ctx.scale(b.facing, 1);

      for (let s = -1; s <= 1; s += 2) {
        ctx.save();
        ctx.translate(s * r * 0.72, -r * 0.32);
        ctx.rotate(s * (0.45 + flap));
        ctx.fillStyle = hsl(b.earColor.h, b.earColor.s + 10, b.earColor.l + 3, 0.94);
        ctx.beginPath();
        ctx.ellipse(s * r * 0.32, 0, r * 0.46, r * 0.24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(86, 74, 110, 0.54)';
        ctx.lineWidth = 1.15;
        ctx.stroke();
        ctx.restore();
      }

      const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.3, r * 0.1, 0, 0, r * 1.15);
      grad.addColorStop(0, 'rgba(255, 254, 248, 0.96)');
      grad.addColorStop(0.5, hsl(b.color.h, b.color.s + 4, b.color.l + 4, 0.94));
      grad.addColorStop(1, hsl(b.color.h, b.color.s, b.color.l - 7, 0.90));

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, -r * 0.08, r * 0.88, Math.PI, 0);
      ctx.quadraticCurveTo(r * 0.96, r * 0.65, r * 0.46, r * 0.68);
      ctx.quadraticCurveTo(0, r * 0.52, -r * 0.46, r * 0.68);
      ctx.quadraticCurveTo(-r * 0.96, r * 0.65, -r * 0.88, -r * 0.08);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(86, 74, 110, 0.58)';
      ctx.lineWidth = 1.35;
      ctx.stroke();

      ctx.fillStyle = 'rgba(244, 146, 168, 0.54)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.42, r * 0.12, 3.6, 2.3, 0, 0, Math.PI * 2);
      ctx.ellipse(r * 0.42, r * 0.12, 3.6, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#4a3d5c';
      ctx.fillStyle = '#4a3d5c';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';

      if (b.emotion === 'happy') {
        for (let s = -1; s <= 1; s += 2) {
          ctx.beginPath();
          ctx.arc(s * r * 0.28, 0, 3.2, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
        }
      } else if (b.emotion === 'surprised' || b.emotion === 'shy') {
        for (let s = -1; s <= 1; s += 2) {
          ctx.beginPath();
          ctx.arc(s * r * 0.28, -1, 3.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(s * r * 0.28 - 1, -2, 1.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#4a3d5c';
        }
        ctx.beginPath();
        ctx.arc(0, r * 0.2, 2.2, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        for (let s = -1; s <= 1; s += 2) {
          ctx.beginPath();
          ctx.arc(s * r * 0.28, -1, 2.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(s * r * 0.28 - 0.8, -1.8, 1.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#4a3d5c';
        }
        ctx.beginPath();
        ctx.arc(0, r * 0.14, 2.6, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }

      ctx.restore();
    }

    _drawDroplets(ctx, droplets) {
      if (!droplets.length) return;
      ctx.save();
      for (let i = 0; i < droplets.length; i++) {
        const d = droplets[i];
        const spd = Math.hypot(d.vx, d.vy);
        const ang = Math.atan2(d.vy, d.vx);
        const stretch = 1 + Math.min(1.15, spd * 0.008);
        const alpha = Math.max(0.18, 0.90 * (1 - d.life / d.maxLife));

        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(ang);
        ctx.fillStyle = hsl(d.color.h, d.color.s + 12, Math.min(92, d.color.l + 4), alpha);
        ctx.beginPath();
        ctx.ellipse(0, 0, d.r * stretch, d.r / Math.sqrt(stretch), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255,255,255,${(alpha * 0.88).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(-d.r * 0.22, -d.r * 0.22, d.r * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    _drawBubbles(ctx, bubbles) {
      if (!bubbles.length) return;
      ctx.save();
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        const sq = 1 + Math.sin(b.wobble) * 0.08;
        const g = ctx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.1, b.x, b.y, b.r);
        g.addColorStop(0, 'rgba(255, 255, 255, 0.86)');
        g.addColorStop(0.5, hsl(b.color.h, 66, 92, 0.24));
        g.addColorStop(0.88, hsl((b.color.h + 40) % 360, 74, 86, 0.46));
        g.addColorStop(1, 'rgba(255, 255, 255, 0.78)');

        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(b.x, b.y, b.r * sq, b.r / sq, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(116, 132, 168, 0.42)';
        ctx.lineWidth = 0.95;
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.beginPath();
        ctx.arc(b.x - b.r * 0.32, b.y - b.r * 0.32, Math.max(1.2, b.r * 0.25), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Sculpted billowing top water-surface canopy + glowing golden painterly honeycomb caustics (assets/m07.jpg!)
    _drawSurfaceCanopy(ctx, W, H, t, mood) {
      ctx.save();

      // Painterly glowing golden caustic patches across the sunlit window (x = 0.22..0.55)
      const cx = W * (0.38 + Math.sin(t * 0.08) * 0.02);
      const cy = H * 0.085;
      const cells = [
        { ox: -0.09, oy: -0.02, rx: 0.055, ry: 0.017 },
        { ox: 0.0,   oy: -0.025, rx: 0.068, ry: 0.019 },
        { ox: 0.085, oy: -0.015, rx: 0.052, ry: 0.016 },
        { ox: -0.05, oy: 0.018, rx: 0.060, ry: 0.016 },
        { ox: 0.045, oy: 0.022, rx: 0.062, ry: 0.017 },
        { ox: -0.01, oy: 0.052, rx: 0.048, ry: 0.013 },
        { ox: 0.075, oy: 0.055, rx: 0.042, ry: 0.012 }
      ];
      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        const px = cx + c.ox * W + Math.sin(t * 0.55 + i * 1.3) * 12;
        const py = cy + c.oy * H + Math.cos(t * 0.48 + i) * 4;
        const rx = c.rx * W;
        const ry = c.ry * H;
        const g = ctx.createRadialGradient(px, py, rx * 0.1, px, py, rx);
        g.addColorStop(0, hsl(mood.sunH, 96, 97, 0.55));
        g.addColorStop(0.65, hsl(mood.sunH - 4, 86, 86, 0.34));
        g.addColorStop(1, hsl(mood.sunH - 8, 72, 74, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(px, py, rx, ry, Math.sin(t * 0.3 + i) * 0.06, 0, Math.PI * 2);
        ctx.fill();
      }

      const drawCanopyFold = (pts, colA, colB, alpha) => {
        ctx.beginPath();
        ctx.moveTo(pts[0][0], -14);
        ctx.lineTo(pts[0][0], pts[0][1]);
        for (let i = 0; i < pts.length - 1; i++) {
          const p0 = pts[i];
          const p1 = pts[i + 1];
          ctx.quadraticCurveTo(p0[0], p0[1], (p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last[0], last[1]);
        ctx.lineTo(last[0], -14);
        ctx.closePath();

        const g = ctx.createLinearGradient(0, 0, W, H * 0.24);
        g.addColorStop(0, hsl(colA[0], colA[1], colA[2], alpha));
        g.addColorStop(0.5, hsl(34, 48, 88, alpha * 0.85));
        g.addColorStop(1, hsl(colB[0], colB[1], colB[2], alpha));
        ctx.fillStyle = g;
        ctx.fill();

        // Milky pearlescent underside rim + delicate storybook contour
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 0; i < pts.length - 1; i++) {
          const p0 = pts[i];
          const p1 = pts[i + 1];
          ctx.quadraticCurveTo(p0[0], p0[1], (p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5);
        }
        ctx.lineTo(last[0], last[1]);
        ctx.strokeStyle = 'rgba(255, 253, 245, 0.68)';
        ctx.lineWidth = 3.2;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(92, 80, 118, 0.44)';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      };

      const w1 = Math.sin(t * 0.52) * 11;
      const w2 = Math.cos(t * 0.45) * 12;
      const w3 = Math.sin(t * 0.60 + 1.4) * 9;

      // Sweeping deep scalloped top wave-curtain (parting dramatically around the sunlit caustic opening!)
      drawCanopyFold([
        [-20, H * 0.22 + w1],
        [W * 0.06, H * 0.14 - w2],
        [W * 0.16, H * 0.17 + w3],
        [W * 0.24, H * 0.08 - w1 * 0.5],
        [W * 0.36, H * 0.03 + w2 * 0.3],
        [W * 0.52, H * 0.05 - w1 * 0.4],
        [W * 0.64, H * 0.14 + w3],
        [W * 0.77, H * 0.12 - w2],
        [W * 0.88, H * 0.21 + w1],
        [W + 20, H * 0.18 - w3]
      ], [258, 36, 78], [206, 48, 74], 0.76);

      // Foreground billowing creamy-pearl scalloped folds
      drawCanopyFold([
        [-20, H * 0.15 - w2 * 0.7],
        [W * 0.09, H * 0.11 + w1 * 0.7],
        [W * 0.18, H * 0.12 - w3 * 0.6],
        [W * 0.28, H * 0.04 + w2 * 0.3],
        [W * 0.45, H * 0.015 - w1 * 0.2],
        [W * 0.58, H * 0.08 + w3 * 0.6],
        [W * 0.72, H * 0.15 - w1 * 0.6],
        [W * 0.85, H * 0.09 + w2 * 0.6],
        [W + 20, H * 0.14 - w1 * 0.5]
      ], [28, 44, 88], [272, 34, 84], 0.80);

      ctx.restore();
    }

    _drawFourPointStar(ctx, x, y, r, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.quadraticCurveTo(x + r * 0.14, y - r * 0.14, x + r, y);
      ctx.quadraticCurveTo(x + r * 0.14, y + r * 0.14, x, y + r);
      ctx.quadraticCurveTo(x - r * 0.14, y + r * 0.14, x - r, y);
      ctx.quadraticCurveTo(x - r * 0.14, y - r * 0.14, x, y - r);
      ctx.closePath();
      ctx.fill();
    }

    _drawSparkles(ctx, sparkles, t) {
      if (!sparkles.length) return;
      ctx.save();
      for (let i = 0; i < sparkles.length; i++) {
        const sp = sparkles[i];
        const twinkle = 0.42 + 0.58 * Math.sin(t * sp.speed + sp.phase);
        const fade = sp.temporary ? Math.max(0, 1 - sp.life / sp.maxLife) : 1;
        const a = Math.min(1, sp.alpha * twinkle * fade * 1.15);
        if (a < 0.05) continue;
        const size = sp.size * (0.78 + twinkle * 0.55);

        if (sp.isStar) {
          // Soft warm glow halo behind each 4-point star
          ctx.fillStyle = hsl(sp.hue, 92, 92, a * 0.34);
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, size * 0.72, 0, Math.PI * 2);
          ctx.fill();
          this._drawFourPointStar(ctx, sp.x, sp.y, size, hsl(sp.hue, 90, 98, a));
        } else {
          ctx.fillStyle = hsl(sp.hue, 84, 96, a * 0.92);
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, size * 0.52, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  JellySea.SeaRenderer = SeaRenderer;
})();

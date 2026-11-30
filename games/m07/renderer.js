(function () {
  'use strict';

  const JellySea = (window.JellySea = window.JellySea || {});
  const hsl = JellySea.hsl;

  const MOODS = [
    {
      sunH: 40, sunS: 96, sunL: 92,
      skyTop: [204, 54, 73],
      skyMid: [212, 48, 63],
      skyDeep: [236, 36, 54],
      rayAlpha: 0.32
    },
    {
      sunH: 46, sunS: 92, sunL: 93,
      skyTop: [188, 52, 74],
      skyMid: [200, 48, 64],
      skyDeep: [224, 38, 55],
      rayAlpha: 0.30
    },
    {
      sunH: 34, sunS: 94, sunL: 91,
      skyTop: [256, 44, 75],
      skyMid: [228, 44, 65],
      skyDeep: [262, 36, 54],
      rayAlpha: 0.32
    },
    {
      sunH: 44, sunS: 92, sunL: 90,
      skyTop: [214, 52, 71],
      skyMid: [232, 44, 60],
      skyDeep: [248, 38, 50],
      rayAlpha: 0.34
    }
  ];

  const SEA_THEMES = {
    sun: {
      sunH: 38, sunS: 98, sunL: 93,
      skyTop: [44, 64, 82],
      skyMid: [192, 48, 70],
      skyDeep: [218, 42, 58],
      rayAlpha: 0.42
    },
    kelp: {
      sunH: 54, sunS: 92, sunL: 92,
      skyTop: [164, 56, 76],
      skyMid: [182, 54, 64],
      skyDeep: [206, 48, 52],
      rayAlpha: 0.34
    },
    reef: {
      sunH: 22, sunS: 96, sunL: 91,
      skyTop: [338, 56, 80],
      skyMid: [306, 44, 69],
      skyDeep: [268, 42, 56],
      rayAlpha: 0.38
    },
    deep: {
      sunH: 48, sunS: 94, sunL: 90,
      skyTop: [252, 52, 74],
      skyMid: [242, 48, 60],
      skyDeep: [266, 46, 46],
      rayAlpha: 0.36
    }
  };

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpHue(h1, h2, t) {
    const d = ((h2 - h1 + 540) % 360) - 180;
    return (h1 + d * t + 360) % 360;
  }

  function lerpHslTriple(a, b, t) {
    return [lerpHue(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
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

    _getMood(time, seaTint) {
      const cycle = (time / 34) % MOODS.length;
      const i0 = Math.floor(cycle);
      const i1 = (i0 + 1) % MOODS.length;
      const t = cycle - i0;
      const smooth = t * t * (3 - 2 * t);
      const m0 = MOODS[i0];
      const m1 = MOODS[i1];

      let mood = {
        sunH: lerpHue(m0.sunH, m1.sunH, smooth),
        sunS: lerp(m0.sunS, m1.sunS, smooth),
        sunL: lerp(m0.sunL, m1.sunL, smooth),
        skyTop: lerpHslTriple(m0.skyTop, m1.skyTop, smooth),
        skyMid: lerpHslTriple(m0.skyMid, m1.skyMid, smooth),
        skyDeep: lerpHslTriple(m0.skyDeep, m1.skyDeep, smooth),
        rayAlpha: lerp(m0.rayAlpha, m1.rayAlpha, smooth),
        hillTintHue: null,
        hillTintMix: 0
      };

      if (seaTint && seaTint.strength > 0.01) {
        const th = SEA_THEMES[seaTint.dominantZone] || SEA_THEMES.sun;
        const mix = Math.min(0.76, seaTint.strength);
        mood.sunH = lerpHue(mood.sunH, th.sunH, mix);
        mood.sunS = lerp(mood.sunS, th.sunS, mix);
        mood.sunL = lerp(mood.sunL, th.sunL, mix);
        mood.skyTop = lerpHslTriple(mood.skyTop, th.skyTop, mix);
        mood.skyMid = lerpHslTriple(mood.skyMid, th.skyMid, mix);
        mood.skyDeep = lerpHslTriple(mood.skyDeep, th.skyDeep, mix);
        mood.rayAlpha = lerp(mood.rayAlpha, th.rayAlpha, mix);
        mood.hillTintHue = seaTint.hue;
        mood.hillTintMix = Math.min(0.68, seaTint.strength * 0.85);
      }

      return mood;
    }

    render(world) {
      const ctx = this.ctx;
      const W = this.width;
      const H = this.height;
      const t = world.time;
      const mood = this._getMood(t, world.seaTint);

      this._drawBackdrop(ctx, W, H, t, mood);
      this._drawGodRays(ctx, W, H, t, mood);

      if (world.whale.active) {
        this._drawWhale(ctx, world.whale, W, H);
      }
      this._drawDistantJellies(ctx, world.distantJellies, W, H, t);

      this._drawJellyHillLayer(ctx, W, H, t, world, mood, 0, 0.50, [210, 48, 72], [250, 38, 74], [228, 36, 56], 0.032);
      this._drawJellyHillLayer(ctx, W, H, t, world, mood, 1, 0.59, [196, 46, 74], [274, 38, 76], [226, 38, 58], 0.038);

      // Draw Giant Elder Jellies right behind the midground jelly hill so their silk tentacles weave into the ocean just like assets/m07.jpg — AND every one is a real interactive JellyCreature!
      const elderJellies = world.jellies
        .filter(function (j) { return j.isElder; })
        .sort(function (a, b) { return a.y - b.y; });
      for (let i = 0; i < elderJellies.length; i++) {
        this._drawJelly(ctx, elderJellies[i], t, world);
      }

      this._drawJellyHillLayer(ctx, W, H, t, world, mood, 2, 0.69, [162, 42, 76], [34, 62, 81], [228, 36, 60], 0.042);
      this._drawSeabedStains(ctx, W, H, world.fluid.seabedStains, t);

      for (let i = 0; i < world.flora.length; i++) {
        if (world.flora[i].ny < 0.78) {
          this._drawFlora(ctx, world.flora[i], W, H, t);
        }
      }

      this._drawDyePlumes(ctx, world.fluid.dyePlumes);
      this._drawWaveRibbons(ctx, world.fluid.waveRibbons);
      this._drawRipples(ctx, world.fluid.ripples);

      for (let i = 0; i < world.fish.length; i++) {
        this._drawFish(ctx, world.fish[i], t);
      }
      for (let i = 0; i < world.sprites.length; i++) {
        this._drawSeaSprite(ctx, world.sprites[i], t);
      }
      for (let i = 0; i < world.bunnies.length; i++) {
        this._drawSeaBunny(ctx, world.bunnies[i], t);
      }

      // Swimming Jellies (sorted back-to-front by radius, with dragged jelly always on top!)
      const swimJellies = world.jellies
        .filter(function (j) { return !j.isElder; })
        .sort(function (a, b) {
          if (a.draggedBy !== null && b.draggedBy === null) return 1;
          if (b.draggedBy !== null && a.draggedBy === null) return -1;
          return a.radius - b.radius;
        });
      for (let i = 0; i < swimJellies.length; i++) {
        this._drawJelly(ctx, swimJellies[i], t, world);
      }

      this._drawJellyHillLayer(ctx, W, H, t, world, mood, 3, 0.80, [206, 48, 72], [342, 46, 78], [234, 38, 56], 0.042);
      for (let i = 0; i < world.flora.length; i++) {
        if (world.flora[i].ny >= 0.78) {
          this._drawFlora(ctx, world.flora[i], W, H, t);
        }
      }
      this._drawJellyHillLayer(ctx, W, H, t, world, mood, 4, 0.90, [176, 42, 72], [28, 62, 79], [224, 38, 54], 0.036);

      this._drawDroplets(ctx, world.droplets);
      this._drawBubbles(ctx, world.bubbles);

      this._drawSurfaceCanopy(ctx, W, H, t, mood);
      this._drawSparkles(ctx, world.sparkles, t);

      if (this.paperPattern) {
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.globalAlpha = 0.09;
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

        ctx.strokeStyle = hsl(d.hue, 48, 68, 0.65);
        ctx.lineWidth = Math.max(1.1, r * 0.14);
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
        g.addColorStop(0, hsl(48, 80, 95, 0.90));
        g.addColorStop(0.55, hsl(d.hue, 52, 80, 0.78));
        g.addColorStop(1, hsl((d.hue + 20) % 360, 44, 68, 0.65));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * pulse, r * 0.84 / pulse, 0, Math.PI, 0);
        ctx.quadraticCurveTo(r * 0.5, r * 0.26, 0, r * 0.16);
        ctx.quadraticCurveTo(-r * 0.5, r * 0.26, -r * pulse, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    _drawJellyHillLayer(ctx, W, H, t, world, mood, idx, baseYNorm, hslLeft, hslRight, hslShadow, ampNorm) {
      const steps = 22;
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const nx = i / steps;
        const x = nx * W;
        const valley = Math.sin(nx * Math.PI) * (idx < 2 ? 0.06 : 0.035);
        const rightRise = idx <= 2 ? Math.pow(Math.max(0, nx - 0.42), 1.65) * 0.22 : Math.pow(Math.max(0, nx - 0.65), 1.6) * 0.12;
        const leftRise = Math.pow(Math.max(0, 0.38 - nx), 1.65) * (idx <= 2 ? 0.18 : 0.11);
        const mound = Math.sin(nx * (6.2 + idx * 1.4) + idx * 2.1) * ampNorm * 1.15;
        const wave1 = Math.sin(nx * (4.6 + idx * 0.8) + t * (0.38 + idx * 0.06) + idx * 1.9) * ampNorm;
        const wave2 = Math.cos(nx * (9.2 - idx * 0.5) - t * 0.26 + idx * 2.5) * (ampNorm * 0.48);
        const flow = world.fluid.sample(x, baseYNorm * H);
        const fluidBump = Math.max(-22, Math.min(22, flow.vy * 0.12));
        const y = (baseYNorm + valley - rightRise - leftRise + mound + wave1 + wave2) * H + fluidBump;
        pts.push({ x: x, y: y });
      }

      const hm = mood.hillTintMix || 0;
      const hL = hm > 0 ? lerpHue(hslLeft[0], (mood.hillTintHue + idx * 14) % 360, hm) : hslLeft[0];
      const hR = hm > 0 ? lerpHue(hslRight[0], (mood.hillTintHue + 34 + idx * 18) % 360, hm) : hslRight[0];
      const hS = hm > 0 ? lerpHue(hslShadow[0], (mood.hillTintHue + 20) % 360, hm * 0.7) : hslShadow[0];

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

      const topY = baseYNorm * H - H * 0.16;
      const botY = Math.min(H, baseYNorm * H + H * 0.28);
      const grad = ctx.createLinearGradient(0, topY, W * 0.35, botY);
      grad.addColorStop(0.0, hsl(hL, hslLeft[1] + hm * 12, Math.min(92, hslLeft[2] + 12), 0.90));
      grad.addColorStop(0.38, hsl(lerpHue(hL, hR, 0.5), 50 + hm * 10, 79, 0.88));
      grad.addColorStop(0.76, hsl(hR, hslRight[1] + hm * 12, hslRight[2], 0.90));
      grad.addColorStop(1.0, hsl(hS, hslShadow[1] + hm * 8, hslShadow[2], 0.92));
      ctx.fillStyle = grad;
      ctx.fill();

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
      foldGrad.addColorStop(0, hsl(hS, hslShadow[1] + 6, hslShadow[2] + 4, 0.26));
      foldGrad.addColorStop(0.5, hsl(hR, hslRight[1] + 6, hslRight[2] - 8, 0.24));
      foldGrad.addColorStop(1, hsl(hS, hslShadow[1] + 8, hslShadow[2], 0.32));
      ctx.fillStyle = foldGrad;
      ctx.fill();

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
        grad.addColorStop(0, hsl(st.h, st.s + 12, Math.min(90, st.l + 2), st.strength * 0.88));
        grad.addColorStop(0.58, hsl(st.h, st.s + 4, st.l, st.strength * 0.52));
        grad.addColorStop(1, hsl(st.h, st.s, st.l, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(x, y, r * 1.45, r * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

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

          ctx.strokeStyle = 'rgba(255, 253, 240, 0.56)';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(offset, 0);
          ctx.quadraticCurveTo(offset + sway * 0.42, -bh * 0.5, tip.x, tip.y + 8);
          ctx.stroke();
        }
      } else {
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
          ctx.strokeStyle = 'rgba(92, 78, 110, 0.50)';
          ctx.lineWidth = strokeW + 2.8;
          ctx.beginPath();
          ctx.moveTo((frac - 0.5) * 12, 5);
          ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
          ctx.moveTo(ctrlX * 0.85, ctrlY * 0.85);
          ctx.quadraticCurveTo((ctrlX + subX) * 0.5, (ctrlY + subY) * 0.5, subX, subY);
          ctx.stroke();

          ctx.strokeStyle = hsl(fl.hue + b * 7, fl.sat + 12, Math.min(90, fl.light + 4 + fl.glow * 10), 0.95);
          ctx.lineWidth = strokeW;
          ctx.beginPath();
          ctx.moveTo((frac - 0.5) * 12, 5);
          ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
          ctx.moveTo(ctrlX * 0.85, ctrlY * 0.85);
          ctx.quadraticCurveTo((ctrlX + subX) * 0.5, (ctrlY + subY) * 0.5, subX, subY);
          ctx.stroke();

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
          const alpha = Math.max(0, lifeFrac * taper * 0.62);
          if (alpha < 0.01) continue;

          ctx.strokeStyle = hsl(ribbons[i].hue, 74, 90, alpha);
          ctx.lineWidth = 5 + taper * 14 * lifeFrac;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();

          ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.96).toFixed(3)})`;
          ctx.lineWidth = 1.8 + taper * 2.8;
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
        const a = Math.pow(1 - rp.life / rp.maxLife, 1.45) * 0.72;
        ctx.strokeStyle = hsl(rp.h, rp.s, 95, a);
        ctx.lineWidth = 3.2 * (1 - rp.life / rp.maxLife) + 0.9;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.72, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Hero Jelly Renderer: FULL-BODY rich unmistakable color + clear untouched-vs-touched visual badge!
    _drawJelly(ctx, j, t, world) {
      const popScale = 1 + Math.sin(j.birthPop * Math.PI) * 0.18 + j.chargeProgress * 0.16;
      const r = j.radius * popScale;
      const scaleX = 1 + j.squash * 0.34;
      const scaleY = 1 - j.squash * 0.26;
      const isAwakened = j.awakened > 0;

      ctx.save();

      // 1. Permanent glowing pearlescent halo + ring around every TOUCHED jelly (and long-press / mitosis split glow!)
      if (j.splitting) {
        // Draw unmistakable slow mitosis figure-8 stretching bridge + emerging second jelly twin!
        const sp = j.splitting;
        const p = Math.min(1, sp.progress);
        const ease = p * p * (3 - 2 * p);
        const sep = ease * (j.radius * 1.75 + 24);
        const dx = Math.cos(sp.angle) * sep;
        const dy = Math.sin(sp.angle) * sep * 0.65;
        const twinX = j.x + dx;
        const twinY = j.y + dy;
        const twinR = Math.max(26, (j.isElder ? 38 : j.radius * 0.92)) * (0.45 + 0.55 * ease);

        // Glowing translucent elastic jelly-bridge stretching & thinning between the dividing twins!
        const bridgeW = Math.max(4, j.radius * 0.58 * (1 - ease * 0.78));
        const bg = ctx.createLinearGradient(j.x, j.y, twinX, twinY);
        bg.addColorStop(0, hsl(j.color.h, 90, 74, 0.85));
        bg.addColorStop(1, hsl(sp.childColor.h, 90, 74, 0.85));
        ctx.strokeStyle = bg;
        ctx.lineWidth = bridgeW;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(j.x, j.y);
        ctx.lineTo(twinX, twinY);
        ctx.stroke();

        // Emerging twin bell dome with cute wide surprised eyes!
        ctx.save();
        ctx.translate(twinX, twinY);
        const tDome = this._buildDomePath(twinR, j.wobblePhase + 1.5, 0.14);
        const tGrad = ctx.createRadialGradient(-twinR * 0.3, -twinR * 0.4, twinR * 0.05, 0, 0, twinR * 1.2);
        tGrad.addColorStop(0, hsl(sp.childColor.h, 76, 92, 0.96));
        tGrad.addColorStop(0.55, hsl(sp.childColor.h, 90, 70, 0.94));
        tGrad.addColorStop(1, hsl(sp.childColor.h, 92, 56, 0.90));
        ctx.fillStyle = tGrad;
        ctx.fill(tDome);
        ctx.strokeStyle = 'rgba(66, 52, 98, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.stroke(tDome);

        // Surprised eyes on the emerging twin
        const er = Math.max(2.6, twinR * 0.11);
        ctx.fillStyle = '#423456';
        ctx.beginPath();
        ctx.arc(-twinR * 0.28, -twinR * 0.02, er, 0, Math.PI * 2);
        ctx.arc(twinR * 0.28, -twinR * 0.02, er, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(-twinR * 0.28 - er * 0.3, -twinR * 0.02 - er * 0.3, er * 0.4, 0, Math.PI * 2);
        ctx.arc(twinR * 0.28 - er * 0.3, -twinR * 0.02 - er * 0.3, er * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#423456';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, twinR * 0.14, twinR * 0.08, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (isAwakened || j.chargeProgress > 0.05 || j.spinGlow > 0.05) {
        const pulse = 1 + Math.sin(t * 2.8 + j.id) * 0.06;
        const auraR = r * (1.76 + j.spinGlow * 0.38 + j.chargeProgress * 0.5) * pulse;
        const aura = ctx.createRadialGradient(j.x, j.y, r * 0.2, j.x, j.y, auraR);
        const aAlpha = (isAwakened ? 0.42 : 0.12) + j.spinGlow * 0.24 + j.chargeProgress * 0.38;
        aura.addColorStop(0, hsl(j.color.h, 94, 86, Math.min(0.68, aAlpha)));
        aura.addColorStop(0.58, hsl((j.color.h + 24) % 360, 86, 82, Math.min(0.36, aAlpha * 0.55)));
        aura.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(j.x, j.y, auraR, 0, Math.PI * 2);
        ctx.fill();

        if (isAwakened) {
          ctx.strokeStyle = hsl(j.color.h, 92, 95, 0.58 + Math.sin(t * 3.2 + j.id) * 0.14);
          ctx.lineWidth = Math.max(1.8, r * 0.045);
          ctx.beginPath();
          ctx.arc(j.x, j.y - r * 0.04, r * 1.24 * pulse, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // 2. Flowing wavy ribbon tentacles tinted strongly in the jelly's current color!
      this._drawJellyTentacles(ctx, j, r, t);

      // 3. Bell dome local coordinates
      ctx.translate(j.x, j.y);
      ctx.rotate(j.tilt);
      ctx.scale(scaleX, scaleY);

      const domePath = this._buildDomePath(r, j.wobblePhase, j.wobbleAmp);

      // Untouched jellies are soft misty pastel; touched jellies have RICH FULL-BODY jewel-pastel saturation!
      const cMain = {
        h: j.color.h,
        s: isAwakened ? Math.min(95, j.color.s + 12) : Math.max(32, j.color.s - 22),
        l: isAwakened ? Math.max(60, j.color.l - 4) : Math.min(86, j.color.l + 9)
      };
      const cSecRaw = j.colorHistory[1] || { h: (cMain.h + 22) % 360, s: cMain.s, l: cMain.l };
      const cSec = {
        h: cSecRaw.h,
        s: isAwakened ? Math.min(94, cSecRaw.s + 8) : Math.max(28, cSecRaw.s - 20),
        l: isAwakened ? Math.max(54, cSecRaw.l - 8) : Math.min(84, cSecRaw.l + 6)
      };

      // Under-skirt ruffled petticoat
      ctx.save();
      ctx.fillStyle = hsl(cMain.h, cMain.s, Math.min(92, cMain.l + 8), isAwakened ? 0.85 : 0.62);
      ctx.beginPath();
      ctx.ellipse(0, r * 0.24, r * 0.88, r * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Rich full-body dome gradient (kept vivid across 85%+ of dome so color changes are UNMISTAKABLE!)
      const domeGrad = ctx.createRadialGradient(-r * 0.32, -r * 0.48, r * 0.04, r * 0.06, r * 0.08, r * 1.25);
      domeGrad.addColorStop(0.0, hsl(cMain.h, Math.max(45, cMain.s - 10), Math.min(95, cMain.l + 22), 0.97));
      domeGrad.addColorStop(0.24, hsl(cMain.h, cMain.s, Math.min(86, cMain.l + 6), isAwakened ? 0.96 : 0.84));
      domeGrad.addColorStop(0.68, hsl(cMain.h, cMain.s, cMain.l - 4, isAwakened ? 0.94 : 0.80));
      domeGrad.addColorStop(1.0, hsl(cMain.h, Math.min(96, cMain.s + 4), Math.max(44, cMain.l - 16), isAwakened ? 0.92 : 0.78));

      ctx.fillStyle = domeGrad;
      ctx.fill(domePath);

      // Brief luminous flash shimmer on color change
      if (j.colorFlash > 0.02) {
        ctx.fillStyle = `rgba(255, 255, 255, ${(j.colorFlash * 0.45).toFixed(3)})`;
        ctx.fill(domePath);
      }

      // Clipped interior lineage patterns + colored pearlescent dewdrop blisters
      ctx.save();
      ctx.clip(domePath);
      this._drawJellyPattern(ctx, j, r, t, isAwakened, cSec);

      for (let i = 0; i < j.blisters.length; i++) {
        const bl = j.blisters[i];
        const bx = bl.ox * r * 0.92;
        const by = bl.oy * r * 0.95 - r * 0.10;
        const brx = bl.rx * r;
        const bry = bl.ry * r;
        // Tint blisters strongly with current color (plus subtle ancestor accent on alternating spots)
        const bCol = (i % 2 === 0 || j.colorHistory.length < 2) ? cMain : cSec;

        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(bl.rot);

        ctx.fillStyle = 'rgba(72, 56, 102, 0.22)';
        ctx.beginPath();
        ctx.ellipse(brx * 0.05, bry * 0.28, brx * 1.03, bry * 0.96, 0, 0, Math.PI * 2);
        ctx.fill();

        const bg = ctx.createRadialGradient(-brx * 0.26, -bry * 0.28, brx * 0.05, 0, 0, brx * 1.15);
        bg.addColorStop(0, hsl(bCol.h, Math.max(40, bCol.s - 10), Math.min(96, bCol.l + 24), 0.95));
        bg.addColorStop(0.55, hsl(bCol.h, bCol.s, Math.min(86, bCol.l + 8), isAwakened ? 0.92 : 0.76));
        bg.addColorStop(1, hsl(bCol.h, bCol.s, Math.max(46, bCol.l - 12), 0.72));
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.ellipse(0, 0, brx, bry, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(84, 70, 112, 0.36)';
        ctx.lineWidth = Math.max(0.85, r * 0.025);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.beginPath();
        ctx.ellipse(-brx * 0.26, -bry * 0.28, brx * 0.34, bry * 0.22, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // Pearlescent rim highlight
      ctx.strokeStyle = isAwakened ? 'rgba(255, 255, 246, 0.92)' : 'rgba(255, 254, 246, 0.65)';
      ctx.lineWidth = Math.max(1.6, r * (isAwakened ? 0.062 : 0.046));
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, -r * 0.02, r * 0.84, -Math.PI * 0.80, -Math.PI * 0.36);
      ctx.stroke();

      // Storybook contour outline
      ctx.strokeStyle = isAwakened ? 'rgba(66, 52, 98, 0.78)' : 'rgba(92, 82, 114, 0.50)';
      ctx.lineWidth = Math.max(1.35, r * (isAwakened ? 0.045 : 0.036));
      ctx.stroke(domePath);

      if (j.ornament !== 'none') {
        this._drawJellyOrnament(ctx, j, r, t);
      }

      this._drawJellyFace(ctx, j, r, t);

      ctx.restore();

      // 4. Orbiting golden four-point stars around every touched/awakened jelly!
      if (isAwakened && j.orbitStars > 0) {
        ctx.save();
        for (let s = 0; s < j.orbitStars; s++) {
          const ang = t * 1.5 + (s / j.orbitStars) * Math.PI * 2 + j.id;
          const ox = j.x + Math.cos(ang) * r * 1.30;
          const oy = j.y - r * 0.1 + Math.sin(ang) * r * 0.68;
          ctx.fillStyle = hsl(j.color.h, 92, 86, 0.5);
          ctx.beginPath();
          ctx.arc(ox, oy, 5.5, 0, Math.PI * 2);
          ctx.fill();
          this._drawFourPointStar(ctx, ox, oy, 6.2 + Math.sin(t * 4 + s) * 1.4, 'rgba(255, 254, 232, 0.98)');
        }
        ctx.restore();
      }
    }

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
      const isAwakened = j.awakened > 0;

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

        // Primary body color dominates tentacles so whole-jelly color changes read instantly!
        const c = (i % 3 === 1 && j.colorHistory.length > 1) ? tent.color : j.color;
        const cs = isAwakened ? Math.min(94, c.s + 10) : Math.max(30, c.s - 20);
        const cl = isAwakened ? Math.max(60, c.l - 2) : Math.min(86, c.l + 8);
        const tip = pts[pts.length - 1];
        const grad = ctx.createLinearGradient(pts[0].x, pts[0].y, tip.x, tip.y);
        grad.addColorStop(0, hsl(c.h, cs, Math.min(90, cl + 4), isAwakened ? 0.94 : 0.76));
        grad.addColorStop(0.6, hsl((c.h + 14) % 360, cs, cl, isAwakened ? 0.88 : 0.68));
        grad.addColorStop(1, hsl((c.h + 26) % 360, cs + 4, Math.min(92, cl + 12), style === 'glowTipped' ? 0.96 : 0.64));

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

        ctx.strokeStyle = isAwakened ? 'rgba(76, 62, 102, 0.54)' : 'rgba(94, 84, 114, 0.36)';
        ctx.lineWidth = Math.max(1.0, r * 0.03);
        ctx.stroke();

        if (style === 'pearlTipped' || style === 'glowTipped') {
          ctx.fillStyle = style === 'glowTipped'
            ? hsl(48, 96, 92, 0.96)
            : hsl(c.h, 80, 92, 0.95);
          ctx.beginPath();
          ctx.arc(tip.x, tip.y, Math.max(3.0, r * 0.095), 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(84, 70, 110, 0.44)';
          ctx.lineWidth = 0.85;
          ctx.stroke();
        }
      }
    }

    _drawJellyPattern(ctx, j, r, t, isAwakened, cSec) {
      const hist = j.colorHistory;
      if (j.pattern === 'marble' && hist.length >= 2) {
        const yOff = -r * 0.22;
        ctx.strokeStyle = hsl(cSec.h, Math.min(94, cSec.s + 10), Math.min(86, cSec.l + 4), 0.52);
        ctx.lineWidth = r * 0.20;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-r * 0.98, yOff);
        ctx.bezierCurveTo(
          -r * 0.3, yOff - r * 0.22 * Math.sin(t),
          r * 0.3, yOff + r * 0.22 * Math.cos(t),
          r * 0.98, yOff - r * 0.08
        );
        ctx.stroke();
      } else if (j.pattern === 'auroraBands') {
        for (let i = 0; i < 2; i++) {
          const c = hist[i % hist.length];
          ctx.fillStyle = hsl((c.h + 44 + i * 38) % 360, 86, 82, 0.36);
          ctx.beginPath();
          ctx.ellipse(0, -r * 0.36 + i * r * 0.28, r * 0.96, r * 0.14, -0.16, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (j.pattern === 'starGlitter') {
        for (let i = 0; i < 6; i++) {
          const ang = i * 1.15 + t * 0.35;
          const dist = r * (0.24 + (i % 3) * 0.18);
          const sx = Math.cos(ang) * dist;
          const sy = Math.sin(ang) * dist * 0.65 - r * 0.26;
          this._drawFourPointStar(ctx, sx, sy, r * 0.13, 'rgba(255, 254, 224, 0.95)');
        }
      } else if (j.pattern === 'heartCore') {
        const hr = r * (0.25 + Math.sin(t * 3.2) * 0.03);
        ctx.save();
        ctx.translate(0, -r * 0.26);
        ctx.fillStyle = hsl(346, 92, 86, 0.72);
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
      const c = j.color;
      ctx.save();
      ctx.strokeStyle = 'rgba(76, 62, 102, 0.62)';
      ctx.lineWidth = Math.max(1.2, r * 0.036);

      if (j.ornament === 'horns') {
        for (let s = -1; s <= 1; s += 2) {
          ctx.fillStyle = hsl((c.h + 44) % 360, 86, 82, 0.95);
          ctx.beginPath();
          ctx.moveTo(s * r * 0.28, -r * 0.72);
          ctx.quadraticCurveTo(s * r * 0.58, -r * 1.20, s * r * 0.66, -r * 1.08);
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
          ctx.fillStyle = hsl(c.h, Math.min(94, c.s + 6), 80, 0.95);
          ctx.beginPath();
          ctx.ellipse(0, -r * 0.28, r * 0.15, r * 0.36, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(255, 240, 244, 0.85)';
          ctx.beginPath();
          ctx.ellipse(0, -r * 0.26, r * 0.06, r * 0.20, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (j.ornament === 'crown') {
        ctx.fillStyle = hsl(46, 96, 76, 0.98);
        ctx.beginPath();
        ctx.moveTo(-r * 0.36, -r * 0.74);
        ctx.lineTo(-r * 0.30, -r * 1.12);
        ctx.lineTo(-r * 0.1, -r * 0.88);
        ctx.lineTo(0, -r * 1.20);
        ctx.lineTo(r * 0.1, -r * 0.88);
        ctx.lineTo(r * 0.30, -r * 1.12);
        ctx.lineTo(r * 0.36, -r * 0.74);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.98)';
        ctx.beginPath();
        ctx.arc(0, -r * 1.21, r * 0.065, 0, Math.PI * 2);
        ctx.arc(-r * 0.30, -r * 1.13, r * 0.048, 0, Math.PI * 2);
        ctx.arc(r * 0.30, -r * 1.13, r * 0.048, 0, Math.PI * 2);
        ctx.fill();
      } else if (j.ornament === 'starAntlers') {
        for (let s = -1; s <= 1; s += 2) {
          ctx.strokeStyle = hsl(44, 92, 80, 0.96);
          ctx.lineWidth = Math.max(2.6, r * 0.085);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(s * r * 0.26, -r * 0.72);
          ctx.quadraticCurveTo(s * r * 0.46, -r * 1.02, s * r * 0.58, -r * 1.16);
          ctx.moveTo(s * r * 0.42, -r * 0.94);
          ctx.lineTo(s * r * 0.32, -r * 1.18);
          ctx.stroke();
          this._drawFourPointStar(ctx, s * r * 0.58, -r * 1.17, r * 0.17, 'rgba(255, 254, 224, 0.98)');
        }
      } else if (j.ornament === 'flowerHalo' || j.ornament === 'auroraCrest') {
        const petals = 5;
        for (let p = 0; p < petals; p++) {
          const frac = (p / (petals - 1)) - 0.5;
          const px = frac * r * 0.94;
          const py = -r * 0.88 + Math.abs(frac) * r * 0.25 + Math.sin(t * 2.4 + p) * r * 0.04;
          ctx.fillStyle = hsl((c.h + p * 36) % 360, 86, 84, 0.96);
          ctx.beginPath();
          ctx.arc(px, py, r * 0.12, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        if (j.ornament === 'auroraCrest') {
          this._drawFourPointStar(ctx, 0, -r * 1.16 + Math.sin(t * 2.5) * 3, r * 0.21, 'rgba(255, 254, 232, 0.98)');
        }
      }
      ctx.restore();
    }

    _drawJellyFace(ctx, j, r, t) {
      const fy = -r * 0.02;
      const eyeSpacing = r * 0.30;
      const eyeR = Math.max(2.6, r * 0.105);
      const lx = Math.max(-eyeR * 0.4, Math.min(eyeR * 0.4, j.lookX * eyeR * 0.45));
      const ly = Math.max(-eyeR * 0.35, Math.min(eyeR * 0.35, j.lookY * eyeR * 0.35));

      ctx.save();

      // Rosy cheeks (brighter & larger on touched/happy/pouty jellies!)
      const isTouched = j.awakened > 0;
      const cheekAlpha = (j.emotion === 'happy' || j.emotion === 'touchedHappy' || j.emotion === 'pouty') ? 0.68 : 0.34;
      const cheekR = r * (isTouched ? 0.155 : 0.12);
      ctx.fillStyle = `rgba(246, 128, 158, ${cheekAlpha})`;
      ctx.beginPath();
      ctx.ellipse(-eyeSpacing * 1.36, fy + r * 0.11, cheekR * 1.2, cheekR * 0.78, 0, 0, Math.PI * 2);
      ctx.ellipse(eyeSpacing * 1.36, fy + r * 0.11, cheekR * 1.2, cheekR * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();

      const ink = '#423456';
      ctx.strokeStyle = ink;
      ctx.fillStyle = ink;
      ctx.lineWidth = Math.max(1.6, r * 0.052);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (j.emotion === 'happy') {
        // Joyful crescent laughing eyes (^ ◡ ^) + wide open grin!
        for (let s = -1; s <= 1; s += 2) {
          ctx.beginPath();
          ctx.arc(s * eyeSpacing, fy + eyeR * 0.22, eyeR * 1.02, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
        }
        ctx.fillStyle = '#e56f8c';
        ctx.beginPath();
        ctx.arc(0, fy + r * 0.12, r * 0.13, 0, Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (j.emotion === 'touchedHappy') {
        // Permanently delighted sparkling-eyed smile (visibly distinct from untouched 'calm'!)
        for (let s = -1; s <= 1; s += 2) {
          ctx.beginPath();
          ctx.arc(s * eyeSpacing + lx, fy + ly, eyeR * 1.12, 0, Math.PI * 2);
          ctx.fill();
          // Bright starry double catchlights
          ctx.fillStyle = '#ffffff';
          this._drawFourPointStar(ctx, s * eyeSpacing + lx - eyeR * 0.25, fy + ly - eyeR * 0.22, eyeR * 0.56, '#ffffff');
          ctx.beginPath();
          ctx.arc(s * eyeSpacing + lx + eyeR * 0.30, fy + ly + eyeR * 0.28, eyeR * 0.22, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = ink;
        }
        // Cheerful big grin
        ctx.beginPath();
        ctx.arc(0, fy + r * 0.10, r * 0.135, 0.08 * Math.PI, 0.92 * Math.PI);
        ctx.stroke();
      } else if (j.emotion === 'dizzy') {
        for (let s = -1; s <= 1; s += 2) {
          ctx.save();
          ctx.translate(s * eyeSpacing, fy);
          ctx.rotate(t * 7 * s);
          ctx.beginPath();
          for (let a = 0; a < Math.PI * 3.5; a += 0.35) {
            const sr = (a / (Math.PI * 3.5)) * eyeR * 1.18;
            const px = Math.cos(a) * sr;
            const py = Math.sin(a) * sr;
            if (a === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();
        }
        ctx.beginPath();
        ctx.moveTo(-r * 0.11, fy + r * 0.15);
        ctx.quadraticCurveTo(-r * 0.04, fy + r * 0.09, 0, fy + r * 0.15);
        ctx.quadraticCurveTo(r * 0.04, fy + r * 0.21, r * 0.11, fy + r * 0.15);
        ctx.stroke();
      } else if (j.emotion === 'surprised') {
        for (let s = -1; s <= 1; s += 2) {
          ctx.beginPath();
          ctx.arc(s * eyeSpacing, fy, eyeR * 1.24, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(s * eyeSpacing - eyeR * 0.32, fy - eyeR * 0.32, eyeR * 0.44, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = ink;
        }
        ctx.fillStyle = '#e56f8c';
        ctx.beginPath();
        ctx.ellipse(0, fy + r * 0.16, r * 0.085, r * 0.11, 0, 0, Math.PI * 2);
        ctx.fill();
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
        ctx.arc(0, fy + r * 0.22, r * 0.09, Math.PI * 1.18, Math.PI * 1.82);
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
        // Untouched calm/curious serene face
        const blinkClose = j.blinkPhase > 0.35;
        for (let s = -1; s <= 1; s += 2) {
          if (blinkClose) {
            ctx.beginPath();
            ctx.moveTo(s * eyeSpacing - eyeR * 0.85, fy);
            ctx.quadraticCurveTo(s * eyeSpacing, fy + eyeR * 0.45, s * eyeSpacing + eyeR * 0.85, fy);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.arc(s * eyeSpacing + lx, fy + ly, eyeR * 0.92, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(s * eyeSpacing + lx - eyeR * 0.26, fy + ly - eyeR * 0.26, eyeR * 0.34, 0, Math.PI * 2);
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
          ctx.arc(0, fy + r * 0.12, r * 0.07, 0.22 * Math.PI, 0.78 * Math.PI);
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

      ctx.fillStyle = hsl((f.color.h + 22) % 360, f.color.s + 8, 84, 0.84);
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

    _drawSeaSprite(ctx, sp, t) {
      const ang = Math.atan2(sp.vy, sp.vx);
      const flip = Math.cos(ang) < 0 ? -1 : 1;
      const flap = Math.sin(sp.phase) * 0.36;
      const s = sp.size;

      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(ang);
      if (flip < 0) ctx.scale(1, -1);

      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, s * 1.6);
      aura.addColorStop(0, hsl(sp.color.h, 88, 90, 0.36));
      aura.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, s * 1.6, 0, Math.PI * 2);
      ctx.fill();

      if (sp.kind === 'manta') {
        ctx.strokeStyle = hsl(sp.color.h, sp.color.s + 8, 82, 0.88);
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-s * 0.65, 0);
        ctx.quadraticCurveTo(-s * 1.4, Math.sin(sp.phase) * 8, -s * 2.1, -Math.sin(sp.phase) * 6);
        ctx.stroke();

        const wg = ctx.createRadialGradient(s * 0.15, 0, 2, 0, 0, s * 1.2);
        wg.addColorStop(0, 'rgba(255, 254, 246, 0.96)');
        wg.addColorStop(0.55, hsl(sp.color.h, sp.color.s + 10, sp.color.l + 2, 0.94));
        wg.addColorStop(1, hsl((sp.color.h + 28) % 360, sp.color.s, sp.color.l - 10, 0.90));
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.moveTo(s * 0.92, 0);
        ctx.bezierCurveTo(s * 0.35, -s * (0.95 + flap * 0.6), -s * 0.35, -s * (0.85 + flap * 0.5), -s * 0.72, 0);
        ctx.bezierCurveTo(-s * 0.35, s * (0.85 - flap * 0.5), s * 0.35, s * (0.95 - flap * 0.6), s * 0.92, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(84, 72, 108, 0.54)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
      } else {
        ctx.fillStyle = hsl((sp.color.h + 26) % 360, sp.color.s + 6, 82, 0.94);
        ctx.beginPath();
        ctx.ellipse(s * 0.15, -s * (0.58 + flap * 0.35), s * 0.44, s * 0.22, -0.45 + flap, 0, Math.PI * 2);
        ctx.ellipse(s * 0.15, s * (0.58 - flap * 0.35), s * 0.44, s * 0.22, 0.45 - flap, 0, Math.PI * 2);
        ctx.ellipse(s * 0.78, 0, s * 0.34, s * 0.26, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(84, 72, 108, 0.54)';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        const sg = ctx.createRadialGradient(-s * 0.1, -s * 0.15, 2, 0, 0, s * 0.8);
        sg.addColorStop(0, 'rgba(255, 254, 246, 0.95)');
        sg.addColorStop(0.55, hsl(sp.color.h, sp.color.s + 10, sp.color.l, 0.94));
        sg.addColorStop(1, hsl((sp.color.h + 18) % 360, sp.color.s, sp.color.l - 12, 0.90));
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.ellipse(-s * 0.04, 0, s * 0.66, s * 0.50, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        this._drawFourPointStar(ctx, -s * 0.04, 0, s * 0.24, 'rgba(255, 253, 224, 0.94)');
      }

      const ex = sp.kind === 'manta' ? s * 0.45 : s * 0.85;
      ctx.fillStyle = '#4a3d5c';
      ctx.beginPath();
      ctx.arc(ex, -s * 0.12, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(ex + 0.6, -s * 0.16, 0.9, 0, Math.PI * 2);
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

    _drawSurfaceCanopy(ctx, W, H, t, mood) {
      ctx.save();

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

      const hm = mood.hillTintMix || 0;
      const drawCanopyFold = (pts, colA, colB, alpha) => {
        const hA = hm > 0 ? lerpHue(colA[0], mood.hillTintHue, hm * 0.55) : colA[0];
        const hB = hm > 0 ? lerpHue(colB[0], (mood.hillTintHue + 36) % 360, hm * 0.55) : colB[0];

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
        g.addColorStop(0, hsl(hA, colA[1] + hm * 8, colA[2], alpha));
        g.addColorStop(0.5, hsl(mood.sunH, 48, 88, alpha * 0.85));
        g.addColorStop(1, hsl(hB, colB[1] + hm * 8, colB[2], alpha));
        ctx.fillStyle = g;
        ctx.fill();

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

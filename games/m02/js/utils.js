(function () {
  'use strict';

  const M02 = (window.M02 = window.M02 || {});

  M02.LOGICAL_W = 1440;
  M02.LOGICAL_H = 960;
  M02.OVERSCAN_X = 180;
  M02.OVERSCAN_Y = 140;

  M02.INK = '#3c281b';
  M02.INK_SOFT = 'rgba(60, 40, 27, 0.72)';

  M02.clamp = function (v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  };

  M02.lerp = function (a, b, t) {
    return a + (b - a) * t;
  };

  M02.smoothstep = function (a, b, x) {
    const t = M02.clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  M02.dist = function (x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  };

  M02.rand = function (min, max) {
    return min + Math.random() * (max - min);
  };

  M02.makeRng = function (seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  };

  M02.rgb = function (c, a) {
    const r = Math.round(M02.clamp(c.r, 0, 255));
    const g = Math.round(M02.clamp(c.g, 0, 255));
    const b = Math.round(M02.clamp(c.b, 0, 255));
    if (a === undefined) return `rgb(${r},${g},${b})`;
    return `rgba(${r},${g},${b},${a})`;
  };

  M02.mixColor = function (c1, c2, t) {
    return {
      r: M02.lerp(c1.r, c2.r, t),
      g: M02.lerp(c1.g, c2.g, t),
      b: M02.lerp(c1.b, c2.b, t),
    };
  };

  M02.shadeColor = function (c, factor) {
    if (factor >= 0) {
      return {
        r: c.r + (255 - c.r) * factor,
        g: c.g + (255 - c.g) * factor,
        b: c.b + (255 - c.b) * factor,
      };
    }
    const f = 1 + factor;
    return {
      r: c.r * f,
      g: c.g * f,
      b: c.b * f,
    };
  };

  // Vivid storybook earth & mineral pigment palette matching m02.jpg's jewel-like dorodango!
  M02.PIGMENTS = {
    cocoa: {
      id: 'cocoa',
      color: { r: 108, g: 68, b: 42 },
      deep: { r: 62, g: 36, b: 20 },
      light: { r: 156, g: 112, b: 80 },
      glossBoost: 1.08,
      drySpeed: 1.0,
    },
    terracotta: {
      id: 'terracotta',
      color: { r: 216, g: 74, b: 42 },
      deep: { r: 146, g: 38, b: 18 },
      light: { r: 246, g: 128, b: 86 },
      glossBoost: 1.15,
      drySpeed: 1.02,
    },
    ochre: {
      id: 'ochre',
      color: { r: 240, g: 186, b: 54 },
      deep: { r: 178, g: 122, b: 22 },
      light: { r: 255, g: 228, b: 118 },
      glossBoost: 1.15,
      drySpeed: 1.05,
      isFineSand: true,
    },
    cream: {
      id: 'cream',
      color: { r: 244, g: 235, b: 216 },
      deep: { r: 192, g: 178, b: 154 },
      light: { r: 255, g: 252, b: 244 },
      glossBoost: 1.12,
      drySpeed: 0.94,
    },
    sage: {
      id: 'sage',
      color: { r: 126, g: 164, b: 88 },
      deep: { r: 74, g: 104, b: 48 },
      light: { r: 178, g: 210, b: 138 },
      glossBoost: 1.1,
      drySpeed: 0.95,
    },
    plum: {
      id: 'plum',
      color: { r: 148, g: 94, b: 148 },
      deep: { r: 92, g: 50, b: 94 },
      light: { r: 198, g: 148, b: 198 },
      glossBoost: 1.16,
      drySpeed: 1.0,
    },
    slate: {
      id: 'slate',
      color: { r: 118, g: 148, b: 172 },
      deep: { r: 68, g: 94, b: 116 },
      light: { r: 176, g: 204, b: 224 },
      glossBoost: 1.2,
      drySpeed: 0.96,
    },
  };

  // Organic closed loop path (hand-drawn feel)
  M02.traceOrganicBlob = function (ctx, cx, cy, rx, ry, seed, wobble, steps) {
    const n = steps || 28;
    const w = wobble === undefined ? 0.08 : wobble;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const n1 = Math.sin(a * 3 + seed * 1.7) * 0.5;
      const n2 = Math.cos(a * 5 - seed * 2.3) * 0.32;
      const n3 = Math.sin(a * 7 + seed * 4.1) * 0.18;
      const rScale = 1 + (n1 + n2 + n3) * w;
      pts.push({
        x: cx + Math.cos(a) * rx * rScale,
        y: cy + Math.sin(a) * ry * rScale,
      });
    }
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const p0 = pts[i];
      const p1 = pts[(i + 1) % n];
      const mx = (p0.x + p1.x) * 0.5;
      const my = (p0.y + p1.y) * 0.5;
      if (i === 0) {
        const pPrev = pts[n - 1];
        ctx.moveTo((pPrev.x + p0.x) * 0.5, (pPrev.y + p0.y) * 0.5);
      }
      ctx.quadraticCurveTo(p0.x, p0.y, mx, my);
    }
    ctx.closePath();
  };

  // Draw a 4-point storybook sparkle star
  M02.drawSparkle = function (ctx, x, y, size, alpha, tint) {
    if (alpha <= 0.01 || size <= 0.5) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = M02.clamp(alpha, 0, 1);

    // Soft halo
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.6);
    g.addColorStop(0, tint || 'rgba(255, 252, 232, 0.95)');
    g.addColorStop(0.45, 'rgba(255, 245, 200, 0.35)');
    g.addColorStop(1, 'rgba(255, 245, 200, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, size * 1.6, 0, Math.PI * 2);
    ctx.fill();

    // 4-point star
    ctx.fillStyle = tint || '#fffdf2';
    ctx.beginPath();
    const inner = size * 0.22;
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? size : inner;
      const a = (i * Math.PI) / 4;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  // Draw a hand-inked storybook flower (daisy, bluebell, lavender, marigold)
  M02.drawDaisy = function (ctx, x, y, r, petalColor, centerColor, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    const petals = 9;
    ctx.strokeStyle = 'rgba(60, 40, 27, 0.65)';
    ctx.lineWidth = Math.max(0.9, r * 0.09);
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = petalColor || '#fffdf5';
      ctx.beginPath();
      ctx.ellipse(r * 0.62, 0, r * 0.44, r * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = centerColor || '#f2bc42';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 250, 210, 0.7)';
    ctx.beginPath();
    ctx.arc(-r * 0.09, -r * 0.09, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  M02.drawLeaf = function (ctx, x, y, len, wid, angle, fill1, fill2) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const g = ctx.createLinearGradient(0, -wid, len, wid);
    g.addColorStop(0, fill1 || '#6b9446');
    g.addColorStop(1, fill2 || '#a2c263');
    ctx.fillStyle = g;
    ctx.strokeStyle = 'rgba(54, 38, 24, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.42, -wid, len, 0);
    ctx.quadraticCurveTo(len * 0.42, wid, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Central vein
    ctx.strokeStyle = 'rgba(65, 86, 36, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(len * 0.08, 0);
    ctx.lineTo(len * 0.82, 0);
    ctx.stroke();
    ctx.restore();
  };

  // Point-in-polygon helper for tabletop/hit areas
  M02.pointInPoly = function (x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x, yi = poly[i].y;
      const xj = poly[j].x, yj = poly[j].y;
      const intersect =
        yi > y !== yj > y &&
        x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-6) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  };
})();

(function (global) {
  'use strict';

  const ED = (global.EggDragon = global.EggDragon || {});

  function createRng(seed) {
    let s = (seed >>> 0) || 123456789;
    return function rand() {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function dist(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function randRange(min, max, rng) {
    const r = rng ? rng() : Math.random();
    return min + r * (max - min);
  }

  function pick(arr, rng) {
    const r = rng ? rng() : Math.random();
    return arr[Math.floor(r * arr.length) % arr.length];
  }

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255,
    };
  }

  function rgbToRgba(rgb, a) {
    return `rgba(${Math.round(rgb.r)},${Math.round(rgb.g)},${Math.round(rgb.b)},${a})`;
  }

  function hexAlpha(hex, a) {
    const c = hexToRgb(hex);
    return `rgba(${c.r},${c.g},${c.b},${a})`;
  }

  function mixHex(hexA, hexB, t) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const r = Math.round(lerp(a.r, b.r, t));
    const g = Math.round(lerp(a.g, b.g, t));
    const bl = Math.round(lerp(a.b, b.b, t));
    return (
      '#' +
      ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)
    );
  }

  function createPaperCanvas(size) {
    const s = size || 256;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(s, s);
    const data = img.data;
    const rng = createRng(90210);
    for (let i = 0; i < data.length; i += 4) {
      const n = (rng() - 0.5) * 26 + (rng() - 0.5) * 14;
      const base = 242 + n;
      data[i] = clamp(base + 4, 0, 255);
      data[i + 1] = clamp(base, 0, 255);
      data[i + 2] = clamp(base - 8, 0, 255);
      data[i + 3] = 28;
    }
    ctx.putImageData(img, 0, 0);
    // Add faint organic paper fibers
    ctx.strokeStyle = 'rgba(130, 110, 82, 0.045)';
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 65; i++) {
      const x = rng() * s;
      const y = rng() * s;
      const len = 8 + rng() * 18;
      const ang = rng() * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        x + Math.cos(ang + 0.3) * len * 0.5,
        y + Math.sin(ang + 0.3) * len * 0.5,
        x + Math.cos(ang) * len,
        y + Math.sin(ang) * len
      );
      ctx.stroke();
    }
    return c;
  }

  function drawWatercolorBlob(ctx, x, y, rx, ry, color, alpha, seed) {
    const rng = createRng(seed || Math.floor(x * 13 + y * 31));
    ctx.save();
    ctx.translate(x, y);
    const steps = 12;
    const pts = [];
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const wobble = 0.82 + rng() * 0.34;
      pts.push({
        x: Math.cos(a) * rx * wobble,
        y: Math.sin(a) * ry * wobble,
      });
    }
    ctx.beginPath();
    for (let i = 0; i < steps; i++) {
      const p0 = pts[i];
      const p1 = pts[(i + 1) % steps];
      const mx = (p0.x + p1.x) * 0.5;
      const my = (p0.y + p1.y) * 0.5;
      if (i === 0) ctx.moveTo(mx, my);
      else ctx.quadraticCurveTo(p0.x, p0.y, mx, my);
    }
    ctx.closePath();
    const g = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, Math.max(rx, ry) * 1.15);
    g.addColorStop(0, hexAlpha(color, alpha * 0.85));
    g.addColorStop(0.72, hexAlpha(color, alpha));
    g.addColorStop(1, hexAlpha(color, 0));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }

  // Exquisite storybook feather matching assets/m05.jpg
  // palette: 'cream' | 'blush' | 'blue' | 'gold'
  function drawFeather(ctx, x, y, length, width, angle, palette, curve, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (alpha !== undefined) ctx.globalAlpha = alpha;

    const bend = curve || 0.14;
    const palettes = {
      cream: {
        base: '#f4e8db',
        mid: '#e5cfc2',
        tip: '#d3b2ab',
        band: '#caa49c',
        quill: '#efe4d4',
        ink: '#6a5343',
      },
      blush: {
        base: '#f6e4de',
        mid: '#e4beb9',
        tip: '#c99797',
        band: '#b98386',
        quill: '#f5e8e2',
        ink: '#6f4e4a',
      },
      blue: {
        base: '#d8e0e6',
        mid: '#97acc0',
        tip: '#5b6f84',
        band: '#485b6f',
        quill: '#e5ebf0',
        ink: '#404c5a',
      },
      gold: {
        base: '#fbf0d4',
        mid: '#ead09e',
        tip: '#d3a96b',
        band: '#be8e52',
        quill: '#fff6e0',
        ink: '#6f5534',
      },
    };
    const p = palettes[palette] || palettes.cream;

    const spineX = (t) => t * length;
    const spineY = (t) => Math.sin(t * Math.PI) * length * bend;

    // Soft base plume shape
    const grad = ctx.createLinearGradient(0, 0, length, 0);
    grad.addColorStop(0, p.base);
    grad.addColorStop(0.58, p.mid);
    grad.addColorStop(1, p.tip);

    // Draw feather vane using organic notched silhouette
    const notches = [0.34, 0.56, 0.74, 0.87];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    // Top vane
    for (let i = 1; i <= 24; i++) {
      const t = i / 24;
      let env = Math.sin(Math.pow(t, 0.72) * Math.PI);
      if (t < 0.14) env *= t / 0.14;
      for (let n = 0; n < notches.length; n++) {
        const d = Math.abs(t - notches[n]);
        if (d < 0.032) env *= 0.62 + (d / 0.032) * 0.38;
      }
      const px = spineX(t);
      const py = spineY(t) - env * width * 0.55;
      ctx.lineTo(px, py);
    }
    // Bottom vane back to base
    for (let i = 24; i >= 0; i--) {
      const t = i / 24;
      let env = Math.sin(Math.pow(t, 0.78) * Math.PI);
      if (t < 0.16) env *= t / 0.16;
      for (let n = 0; n < notches.length; n++) {
        const d = Math.abs(t - (notches[n] - 0.05));
        if (d < 0.028) env *= 0.68 + (d / 0.028) * 0.32;
      }
      const px = spineX(t);
      const py = spineY(t) + env * width * 0.48;
      ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Subtle barred markings on slate-blue / blush feathers
    ctx.save();
    ctx.clip();
    if (palette === 'blue' || palette === 'blush') {
      ctx.fillStyle = hexAlpha(p.band, palette === 'blue' ? 0.32 : 0.2);
      for (let b = 0.25; b < 0.92; b += 0.17) {
        const bx = spineX(b);
        const by = spineY(b);
        ctx.beginPath();
        ctx.ellipse(bx, by, length * 0.055, width * 0.75, 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Delicate barb lines
    ctx.strokeStyle = hexAlpha(p.ink, 0.26);
    ctx.lineWidth = 0.85;
    for (let i = 3; i <= 22; i++) {
      const t = i / 24;
      const env = Math.sin(Math.pow(t, 0.75) * Math.PI);
      const sx = spineX(t);
      const sy = spineY(t);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + length * 0.065, sy - env * width * 0.52);
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + length * 0.055, sy + env * width * 0.45);
      ctx.stroke();
    }
    ctx.restore();

    // Fine warm-sepia ink contour
    ctx.strokeStyle = hexAlpha(p.ink, 0.58);
    ctx.lineWidth = 1.15;
    ctx.stroke();

    // Fluffy down wisps near quill base
    ctx.strokeStyle = hexAlpha(p.base, 0.88);
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 6; i++) {
      const t = 0.04 + i * 0.03;
      const sx = spineX(t);
      const sy = spineY(t);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx - 4, sy - width * 0.28, sx + 5, sy - width * 0.38);
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx - 4, sy + width * 0.26, sx + 5, sy + width * 0.34);
      ctx.stroke();
    }

    // Central rachis (quill)
    ctx.beginPath();
    ctx.moveTo(-length * 0.1, 0);
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      ctx.lineTo(spineX(t), spineY(t));
    }
    ctx.strokeStyle = p.quill;
    ctx.lineWidth = Math.max(1.4, width * 0.075);
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.strokeStyle = hexAlpha(p.ink, 0.45);
    ctx.lineWidth = 0.7;
    ctx.stroke();

    ctx.restore();
  }

  function drawSparkleStar(ctx, x, y, radius, color, alpha, rotation) {
    if (alpha <= 0.01 || radius <= 0.3) return;
    ctx.save();
    ctx.translate(x, y);
    if (rotation) ctx.rotate(rotation);
    ctx.globalAlpha = clamp(alpha, 0, 1);

    // Soft outer halo
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 2.1);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.28, hexAlpha(color || '#ffd9e8', 0.85));
    g.addColorStop(0.65, hexAlpha(color || '#ffd9e8', 0.25));
    g.addColorStop(1, hexAlpha(color || '#ffd9e8', 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 2.1, 0, Math.PI * 2);
    ctx.fill();

    // 4-point crisp storybook star glint
    const inner = radius * 0.16;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? radius : inner;
      const a = (i * Math.PI) / 4;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#fffdf8';
    ctx.fill();

    ctx.restore();
  }

  function drawForgetMeNot(ctx, x, y, radius, petalColor, sway) {
    ctx.save();
    ctx.translate(x, y);
    if (sway) ctx.rotate(sway);
    const col = petalColor || '#a7c3dc';
    const edge = mixHex(col, '#51697c', 0.45);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * radius * 0.56;
      const py = Math.sin(a) * radius * 0.56;
      ctx.beginPath();
      ctx.ellipse(px, py, radius * 0.45, radius * 0.38, a, 0, Math.PI * 2);
      const g = ctx.createRadialGradient(px * 0.5, py * 0.5, 0, px, py, radius * 0.5);
      g.addColorStop(0, '#eef5fb');
      g.addColorStop(0.55, col);
      g.addColorStop(1, mixHex(col, '#7c9cb8', 0.35));
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = hexAlpha(edge, 0.52);
      ctx.lineWidth = 0.85;
      ctx.stroke();
    }
    // Warm golden center
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.26, 0, Math.PI * 2);
    ctx.fillStyle = '#f2d374';
    ctx.fill();
    ctx.strokeStyle = 'rgba(132, 98, 42, 0.55)';
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.restore();
  }

  function drawMushroom(ctx, x, y, scale, tilt) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt || 0);
    ctx.scale(scale, scale);

    // Soft ground shadow
    ctx.fillStyle = 'rgba(42, 48, 28, 0.26)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stem
    ctx.beginPath();
    ctx.moveTo(-6.5, 0);
    ctx.quadraticCurveTo(-5.5, -16, -4.5, -26);
    ctx.lineTo(4.5, -26);
    ctx.quadraticCurveTo(6, -15, 7.5, 0);
    ctx.closePath();
    const sg = ctx.createLinearGradient(-7, 0, 8, 0);
    sg.addColorStop(0, '#c6b69d');
    sg.addColorStop(0.55, '#ede2cf');
    sg.addColorStop(1, '#b6a388');
    ctx.fillStyle = sg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(84, 66, 48, 0.68)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Under-cap gills
    ctx.beginPath();
    ctx.ellipse(0, -24, 21, 6.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#a48d72';
    ctx.fill();
    ctx.strokeStyle = 'rgba(78, 60, 44, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Cap dome
    ctx.beginPath();
    ctx.moveTo(-22, -23);
    ctx.bezierCurveTo(-22, -46, 22, -46, 22, -23);
    ctx.quadraticCurveTo(0, -18, -22, -23);
    ctx.closePath();
    const cg = ctx.createRadialGradient(-6, -37, 2, 0, -31, 25);
    cg.addColorStop(0, '#f4ead8');
    cg.addColorStop(0.55, '#d7c5ac');
    cg.addColorStop(1, '#9d876d');
    ctx.fillStyle = cg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(82, 64, 46, 0.72)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Subtle speckles on cap
    ctx.fillStyle = 'rgba(255, 248, 232, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-7, -34, 3.2, 1.8, -0.3, 0, Math.PI * 2);
    ctx.ellipse(5, -36, 2.2, 1.4, 0.2, 0, Math.PI * 2);
    ctx.ellipse(10, -29, 2.5, 1.3, 0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawPinkSpirea(ctx, x, y, scale, sway, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway || 0);
    ctx.scale(scale, scale);
    const baseCol = color || '#e3abb6';
    const lightCol = mixHex(baseCol, '#fff5f7', 0.48);
    const darkCol = mixHex(baseCol, '#8b5563', 0.35);

    // Stem
    ctx.strokeStyle = '#6b774d';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-2, -18, 1, -36);
    ctx.stroke();

    // Clustered blossom puffs
    const puffs = [
      [0, -38, 6.2],
      [-7, -31, 5.8],
      [7, -30, 5.6],
      [-10, -22, 6.2],
      [0, -24, 6.8],
      [10, -21, 5.8],
      [-6, -15, 5.4],
      [6, -14, 5.2],
    ];
    for (let i = 0; i < puffs.length; i++) {
      const [px, py, r] = puffs[i];
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? baseCol : lightCol;
      ctx.fill();
      ctx.strokeStyle = hexAlpha(darkCol, 0.35);
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLeafSprig(ctx, x, y, height, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle || 0);
    const col = color || '#8ea16a';
    const dark = mixHex(col, '#3e4c2c', 0.48);

    ctx.strokeStyle = dark;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(height * 0.08, -height * 0.5, 0, -height);
    ctx.stroke();

    const pairs = 4;
    for (let i = 1; i <= pairs; i++) {
      const t = i / (pairs + 0.4);
      const sy = -height * t;
      const lr = height * (0.21 - t * 0.06);
      for (let side = -1; side <= 1; side += 2) {
        ctx.save();
        ctx.translate(0, sy);
        ctx.rotate(side * 0.65);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(side * lr * 0.5, -lr * 0.5, side * lr, -lr * 0.15);
        ctx.quadraticCurveTo(side * lr * 0.45, lr * 0.35, 0, 0);
        ctx.fillStyle = i % 2 === 0 ? col : mixHex(col, '#c7d39b', 0.25);
        ctx.fill();
        ctx.strokeStyle = hexAlpha(dark, 0.55);
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.restore();
      }
    }
    // Top tip leaf
    ctx.beginPath();
    ctx.ellipse(0, -height - 5, 4.5, 8, 0, 0, Math.PI * 2);
    ctx.fillStyle = mixHex(col, '#d5dfb0', 0.3);
    ctx.fill();
    ctx.strokeStyle = hexAlpha(dark, 0.55);
    ctx.lineWidth = 0.9;
    ctx.stroke();

    ctx.restore();
  }

  ED.Utils = {
    createRng,
    clamp,
    lerp,
    smoothstep,
    dist,
    randRange,
    pick,
    hexToRgb,
    rgbToRgba,
    hexAlpha,
    mixHex,
    createPaperCanvas,
    drawWatercolorBlob,
    drawFeather,
    drawSparkleStar,
    drawForgetMeNot,
    drawMushroom,
    drawPinkSpirea,
    drawLeafSprig,
  };
})(window);

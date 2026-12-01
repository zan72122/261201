// Storybook drawing helpers, color blending, expressive faces & wordless visual bubbles
(function (global) {
  'use strict';

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16)
    ];
  }

  function lerpColor(hexA, hexB, t) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const r = Math.round(lerp(a[0], b[0], t));
    const g = Math.round(lerp(a[1], b[1], t));
    const bl = Math.round(lerp(a[2], b[2], t));
    return `rgb(${r},${g},${bl})`;
  }

  function createPaperPattern(ctx) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    const img = g.createImageData(128, 128);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = 230 + Math.floor(Math.random() * 25);
      d[i] = n;
      d[i + 1] = n - 4;
      d[i + 2] = n - 10;
      d[i + 3] = 15;
    }
    g.putImageData(img, 0, 0);
    return ctx.createPattern(c, 'repeat');
  }

  // Soft storybook 5-point star with slightly rounded feel
  function drawStar(ctx, x, y, outerR, innerR, points = 5) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / points - Math.PI / 2;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawSparkle(ctx, x, y, size, color, alpha = 1) {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.quadraticCurveTo(x + size * 0.16, y - size * 0.16, x + size, y);
    ctx.quadraticCurveTo(x + size * 0.16, y + size * 0.16, x, y + size);
    ctx.quadraticCurveTo(x - size * 0.16, y + size * 0.16, x - size, y);
    ctx.quadraticCurveTo(x - size * 0.16, y - size * 0.16, x, y - size);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawHeart(ctx, x, y, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.35);
    ctx.bezierCurveTo(-size, -size * 0.35, -size * 0.55, -size, 0, -size * 0.35);
    ctx.bezierCurveTo(size * 0.55, -size, size, -size * 0.35, 0, size * 0.35);
    ctx.fill();
    ctx.restore();
  }

  function drawMusicalNote(ctx, x, y, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, size * 0.18);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(-size * 0.2, size * 0.3, size * 0.32, size * 0.24, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(size * 0.08, size * 0.25);
    ctx.lineTo(size * 0.08, -size * 0.55);
    ctx.quadraticCurveTo(size * 0.55, -size * 0.45, size * 0.45, -size * 0.1);
    ctx.stroke();
    ctx.restore();
  }

  // Expressive storybook face (drawn upright in current transform)
  function drawCuteFace(ctx, {
    x = 0,
    y = 0,
    scale = 1,
    mood = 'happy', // 'happy', 'giggle', 'surprised', 'sleepy', 'cool'
    blink = false,
    eyeColor = '#46385C',
    cheekColor = 'rgba(255, 138, 165, 0.55)',
    lookX = 0,
    lookY = 0
  } = {}) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Rosy cheeks
    ctx.fillStyle = cheekColor;
    ctx.beginPath();
    ctx.ellipse(-20, 6, 7.5, 4.8, 0, 0, Math.PI * 2);
    ctx.ellipse(20, 6, 7.5, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = eyeColor;
    ctx.fillStyle = eyeColor;
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';

    const lx = clamp(lookX, -2.2, 2.2);
    const ly = clamp(lookY, -1.8, 1.8);

    if (mood === 'cool') {
      // Cute star-tinted sunglasses
      ctx.fillStyle = '#362B54';
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(-24, -10, 20, 14, 6);
      ctx.roundRect(4, -10, 20, 14, 6);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-4, -4);
      ctx.lineTo(4, -4);
      ctx.stroke();
      // Lens shine
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-20, -6);
      ctx.lineTo(-14, -1);
      ctx.moveTo(8, -6);
      ctx.lineTo(14, -1);
      ctx.stroke();
    } else if (mood === 'giggle' || blink) {
      // Happy ^ ^ closed eyes
      ctx.beginPath();
      ctx.arc(-13, -1, 5.5, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(13, -1, 5.5, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (mood === 'sleepy') {
      // Soft U U eyes
      ctx.beginPath();
      ctx.arc(-13, -3, 5.2, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(13, -3, 5.2, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else {
      // Bright glossy eyes
      const r = mood === 'surprised' ? 5.2 : 4.5;
      ctx.beginPath();
      ctx.arc(-13 + lx, -3 + ly, r, 0, Math.PI * 2);
      ctx.arc(13 + lx, -3 + ly, r, 0, Math.PI * 2);
      ctx.fill();
      // Eye highlights
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-14.5 + lx, -4.8 + ly, 1.8, 0, Math.PI * 2);
      ctx.arc(11.5 + lx, -4.8 + ly, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mouth
    ctx.strokeStyle = eyeColor;
    ctx.fillStyle = '#FF758F';
    ctx.lineWidth = 2.6;
    if (mood === 'surprised') {
      ctx.beginPath();
      ctx.ellipse(0, 7, 4.5, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (mood === 'giggle') {
      ctx.beginPath();
      ctx.arc(0, 4, 7.5, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (mood === 'sleepy') {
      ctx.beginPath();
      ctx.arc(0, 6, 3.2, 0, Math.PI);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 3.5, 5.8, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Clean two-pass fluffy puff cloud/wool (zero internal crossing lines!)
  function drawFluffyCloud(ctx, w, h, fillStyle, strokeStyle, lineWidth = 4) {
    const puffs = [
      [-w * 0.30, h * 0.10, h * 0.38],
      [w * 0.30, h * 0.10, h * 0.38],
      [-w * 0.16, -h * 0.14, h * 0.42],
      [w * 0.16, -h * 0.14, h * 0.40],
      [0, h * 0.12, h * 0.42]
    ];
    // Outer outline pass (stroke enlarged puffs)
    ctx.save();
    ctx.fillStyle = strokeStyle;
    for (const [px, py, pr] of puffs) {
      ctx.beginPath();
      ctx.arc(px, py, pr + lineWidth, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.roundRect(-w * 0.36 - lineWidth, -h * 0.05, w * 0.72 + lineWidth * 2, h * 0.56 + lineWidth, h * 0.28);
    ctx.fill();

    // Inner fill pass (seamless puffy union!)
    ctx.fillStyle = fillStyle;
    for (const [px, py, pr] of puffs) {
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.roundRect(-w * 0.36, -h * 0.05, w * 0.72, h * 0.56, h * 0.26);
    ctx.fill();
    ctx.restore();
  }

  function traceFluffyCloud(ctx, w, h) {
    ctx.beginPath();
    ctx.arc(0, 0, h * 0.45, 0, Math.PI * 2);
  }

  // Wordless picture thought-bubble pointing gently toward an actor
  function drawThoughtBubble(ctx, x, y, alpha, iconType, time) {
    if (alpha <= 0.02) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    const bob = Math.sin(time * 3.2) * 4;
    ctx.translate(x, y + bob);

    // Trailing tiny bubble dots
    ctx.fillStyle = 'rgba(255, 253, 248, 0.94)';
    ctx.strokeStyle = 'rgba(130, 115, 165, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-6, 36, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-2, 26, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Main round cloud bubble
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Draw pure picture icon inside (ZERO TEXT!)
    drawHintIcon(ctx, iconType, time);
    ctx.restore();
  }

  function drawHintIcon(ctx, iconType, time) {
    const pulse = 1 + Math.sin(time * 5) * 0.08;
    ctx.save();
    ctx.scale(pulse, pulse);
    if (iconType === 'rain') {
      ctx.fillStyle = '#B8E6FF';
      ctx.strokeStyle = '#5CA8DB';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-6, -5, 7, 0, Math.PI * 2);
      ctx.arc(3, -8, 8, 0, Math.PI * 2);
      ctx.arc(10, -4, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#48CAE4';
      [-6, 1, 8].forEach((dx, i) => {
        ctx.beginPath();
        ctx.arc(dx, 7 + (i % 2) * 3, 2.8, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (iconType === 'clover') {
      ctx.fillStyle = '#FFD166';
      drawStar(ctx, 0, -2, 12, 5.5, 5);
      ctx.fill();
      ctx.strokeStyle = '#6BCB8A';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, 7);
      ctx.lineTo(0, 15);
      ctx.stroke();
    } else if (iconType === 'scoop') {
      ctx.fillStyle = '#FF9EBB';
      ctx.beginPath();
      ctx.arc(0, -6, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFE082';
      ctx.beginPath();
      ctx.arc(0, 2, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E63946';
      ctx.beginPath();
      ctx.arc(0, -14, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (iconType === 'knock') {
      ctx.fillStyle = '#C97B55';
      ctx.beginPath();
      ctx.roundRect(-8, -10, 16, 22, [8, 8, 2, 2]);
      ctx.fill();
      ctx.fillStyle = '#FFD166';
      ctx.beginPath();
      ctx.arc(4, 2, 2.6, 0, Math.PI * 2);
      ctx.fill();
      drawSparkle(ctx, -11, -11, 5, '#FFB703');
    } else if (iconType === 'ride') {
      ctx.fillStyle = '#FFD166';
      ctx.beginPath();
      ctx.arc(0, 2, 12, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.strokeStyle = '#F4A261';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = '#FF8FAB';
      ctx.beginPath();
      ctx.arc(0, -4, 6.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (iconType === 'pour') {
      ctx.fillStyle = '#FF9EBB';
      ctx.beginPath();
      ctx.arc(-4, -2, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FF758F';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(4, -3);
      ctx.quadraticCurveTo(12, -3, 12, 10);
      ctx.stroke();
    } else if (iconType === 'flame') {
      ctx.fillStyle = '#FFB703';
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.quadraticCurveTo(9, -2, 0, 8);
      ctx.quadraticCurveTo(-9, -2, 0, -14);
      ctx.fill();
      ctx.fillStyle = '#FFF3B0';
      ctx.beginPath();
      ctx.ellipse(0, 0, 3, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (iconType === 'flip') {
      ctx.strokeStyle = '#FF758F';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 10, -Math.PI * 0.8, Math.PI * 0.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(6, 5);
      ctx.lineTo(10, 9);
      ctx.lineTo(12, 2);
      ctx.stroke();
    } else if (iconType === 'pop') {
      ctx.fillStyle = '#FFF8DC';
      ctx.strokeStyle = '#F4C97A';
      ctx.lineWidth = 1.8;
      [[-5, 2], [5, 2], [0, -5], [-4, -4], [5, -3]].forEach(([px, py]) => {
        ctx.beginPath();
        ctx.arc(px, py, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    } else if (iconType === 'bunny') {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#8E7AB5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-4, -8, 3.2, 8, -0.15, 0, Math.PI * 2);
      ctx.ellipse(4, -8, 3.2, 8, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 4, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (iconType === 'music') {
      drawMusicalNote(ctx, -2, 2, 16, '#FF758F');
    } else if (iconType === 'spin') {
      ctx.strokeStyle = '#56CFE1';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 1.55);
      ctx.stroke();
      drawStar(ctx, 0, 0, 5, 2.5, 5);
      ctx.fillStyle = '#FFD166';
      ctx.fill();
    }
    ctx.restore();
  }

  function drawGlowRing(ctx, x, y, r, time, color = '#FFD166') {
    ctx.save();
    ctx.translate(x, y);
    const pulse = 1 + Math.sin(time * 7) * 0.08;
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.setLineDash([12, 10]);
    ctx.lineDashOffset = -time * 40;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(0, 0, r * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  global.DrawUtils = {
    clamp,
    lerp,
    smoothstep,
    lerpColor,
    createPaperPattern,
    drawStar,
    drawSparkle,
    drawHeart,
    drawMusicalNote,
    drawCuteFace,
    drawFluffyCloud,
    traceFluffyCloud,
    drawThoughtBubble,
    drawGlowRing
  };
})(window);

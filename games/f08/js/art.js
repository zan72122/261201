(function () {
  'use strict';

  window.TimeLens = window.TimeLens || {};

  let grainPattern = null;

  function getGrainPattern(ctx) {
    if (grainPattern) return grainPattern;
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 96;
    const g = c.getContext('2d');
    for (let i = 0; i < 420; i++) {
      const x = Math.random() * 96;
      const y = Math.random() * 96;
      g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(90,65,45,0.025)';
      g.fillRect(x, y, 2, 2);
    }
    grainPattern = ctx.createPattern(c, 'repeat');
    return grainPattern;
  }

  function drawPaperGrain(ctx, w, h) {
    const p = getGrainPattern(ctx);
    if (!p) return;
    ctx.save();
    ctx.fillStyle = p;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawStar(ctx, x, y, outerR, innerR, points, fill, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.beginPath();
    const step = Math.PI / points;
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = i * step - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSparkle(ctx, x, y, r, color, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.fillStyle = color || '#fff9d6';
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.16, -r * 0.16, r, 0);
    ctx.quadraticCurveTo(r * 0.16, r * 0.16, 0, r);
    ctx.quadraticCurveTo(-r * 0.16, r * 0.16, -r, 0);
    ctx.quadraticCurveTo(-r * 0.16, -r * 0.16, 0, -r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawHeart(ctx, x, y, size, color, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.fillStyle = color || '#ff87ab';
    ctx.beginPath();
    ctx.moveTo(0, size * 0.35);
    ctx.bezierCurveTo(-size * 0.75, -size * 0.2, -size * 0.45, -size * 0.85, 0, -size * 0.32);
    ctx.bezierCurveTo(size * 0.45, -size * 0.85, size * 0.75, -size * 0.2, 0, size * 0.35);
    ctx.fill();
    ctx.restore();
  }

  function drawNote(ctx, x, y, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color || '#ff7eb6';
    ctx.strokeStyle = color || '#ff7eb6';
    ctx.beginPath();
    ctx.ellipse(-size * 0.15, size * 0.25, size * 0.32, size * 0.23, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = Math.max(2, size * 0.14);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(size * 0.1, size * 0.2);
    ctx.lineTo(size * 0.1, -size * 0.65);
    ctx.quadraticCurveTo(size * 0.55, -size * 0.52, size * 0.48, -size * 0.18);
    ctx.stroke();
    ctx.restore();
  }

  function drawCloud(ctx, x, y, s, fill, stroke) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.arc(-28, 6, 18, Math.PI * 0.5, Math.PI * 1.5);
    ctx.arc(-10, -8, 22, Math.PI * 1.0, Math.PI * 1.9);
    ctx.arc(16, -5, 19, Math.PI * 1.1, Math.PI * 2.0);
    ctx.arc(30, 7, 16, Math.PI * 1.5, Math.PI * 0.5);
    ctx.closePath();
    ctx.fillStyle = fill || '#ffffff';
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCrown(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s || 1, s || 1);
    ctx.fillStyle = '#ffd54f';
    ctx.strokeStyle = '#c88c24';
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-18, 10);
    ctx.lineTo(-22, -10);
    ctx.lineTo(-8, 0);
    ctx.lineTo(0, -16);
    ctx.lineTo(8, 0);
    ctx.lineTo(22, -10);
    ctx.lineTo(18, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff6f9c';
    ctx.beginPath();
    ctx.arc(0, 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#70e1ff';
    ctx.beginPath();
    ctx.arc(-11, 4, 2.5, 0, Math.PI * 2);
    ctx.arc(11, 4, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPartyHat(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 7) * 0.12);
    ctx.scale(s || 1, s || 1);
    ctx.fillStyle = '#ff7ab8';
    ctx.strokeStyle = '#6b3e52';
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-16, 12);
    ctx.lineTo(0, -24);
    ctx.lineTo(16, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Stripes
    ctx.strokeStyle = '#ffe566';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(10, 0);
    ctx.moveTo(-5, -11);
    ctx.lineTo(5, -11);
    ctx.stroke();
    // Pom-pom
    ctx.fillStyle = '#7ce8ff';
    ctx.beginPath();
    ctx.arc(0, -25, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * Draws adorable storybook eyes & mouth that blink periodically
   * and subtly glance toward `opts.lookTarget` (the nearest lens!).
   */
  function drawCuteFace(ctx, x, y, opts) {
    const o = opts || {};
    const gap = o.gap != null ? o.gap : 14;
    const eyeR = o.eyeR != null ? o.eyeR : 4.2;
    const t = o.t || 0;
    const seed = o.seed || 0;
    const mood = o.mood || 'happy'; // happy, excited, sleepy, silly, starry, cute
    const poke = o.poke || 0;
    const color = o.color || '#3c2a24';

    // Periodic blink
    const blinkCycle = (t * 0.9 + seed * 1.7) % 4.3;
    const isBlinking = blinkCycle > 4.14 && poke <= 0.05 && mood !== 'starry';

    // Gaze offset toward nearest lens
    let gx = 0;
    let gy = 0;
    if (o.lookTarget && o.worldPos) {
      const dx = o.lookTarget.x - o.worldPos.x;
      const dy = o.lookTarget.y - o.worldPos.y;
      const d = Math.hypot(dx, dy) || 1;
      const maxG = eyeR * 0.35;
      gx = (dx / d) * Math.min(maxG, d * 0.01);
      gy = (dy / d) * Math.min(maxG, d * 0.01);
    }

    ctx.save();
    ctx.translate(x, y);

    // Rosy cheeks
    if (o.cheeks !== false) {
      ctx.fillStyle = o.cheekColor || 'rgba(255, 138, 165, 0.48)';
      ctx.beginPath();
      ctx.ellipse(-gap - eyeR * 0.9, eyeR * 1.35, eyeR * 1.25, eyeR * 0.78, 0, 0, Math.PI * 2);
      ctx.ellipse(gap + eyeR * 0.9, eyeR * 1.35, eyeR * 1.25, eyeR * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Eyes
    [-gap, gap].forEach((ex, i) => {
      if (mood === 'starry') {
        drawStar(ctx, ex, 0, eyeR * 1.55, eyeR * 0.65, 5, '#ffe85c', t * 2 + i);
        drawSparkle(ctx, ex, 0, eyeR * 0.75, '#ffffff', 0);
      } else if (isBlinking || mood === 'sleepy' || poke > 0.45) {
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(2, eyeR * 0.62);
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (poke > 0.45) {
          // Happy ^_^ squint when poked!
          ctx.arc(ex, eyeR * 0.3, eyeR * 1.05, Math.PI * 1.15, Math.PI * 1.85);
        } else {
          ctx.arc(ex, -eyeR * 0.2, eyeR * 0.95, Math.PI * 0.15, Math.PI * 0.85);
        }
        ctx.stroke();
      } else {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(ex + gx, gy, eyeR, 0, Math.PI * 2);
        ctx.fill();
        // Specular catchlight
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex + gx - eyeR * 0.32, gy - eyeR * 0.32, eyeR * 0.36, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Mouth
    const my = o.mouthY != null ? o.mouthY : eyeR * 1.4;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, eyeR * 0.52);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (poke > 0.15 || mood === 'excited') {
      // Open happy giggle mouth
      ctx.fillStyle = '#ff7b96';
      ctx.beginPath();
      ctx.arc(0, my, eyeR * 1.15, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (mood === 'silly') {
      // Wavy grin + cute pink tongue
      ctx.beginPath();
      ctx.arc(0, my - eyeR * 0.2, eyeR * 1.1, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = '#ff7b9c';
      ctx.beginPath();
      ctx.arc(eyeR * 0.35, my + eyeR * 0.72, eyeR * 0.62, 0, Math.PI);
      ctx.fill();
    } else if (mood === 'cat') {
      // Cute 'w' cat mouth
      ctx.beginPath();
      ctx.moveTo(-eyeR * 1.4, my);
      ctx.quadraticCurveTo(-eyeR * 0.7, my + eyeR * 0.9, 0, my + eyeR * 0.15);
      ctx.quadraticCurveTo(eyeR * 0.7, my + eyeR * 0.9, eyeR * 1.4, my);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, my - eyeR * 0.3, eyeR * 1.05, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Builds a squishy jelly-wobbling circle path for a Time-Lens or Time-Bubble.
   */
  function buildLensPath(ctx, cx, cy, r, t, seed, vx, vy) {
    const segs = 40;
    const speed = Math.min(28, Math.hypot(vx || 0, vy || 0));
    const stretch = speed * 0.0055;
    const moveAngle = speed > 0.5 ? Math.atan2(vy || 0, vx || 0) : 0;

    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const wobble =
        Math.sin(a * 3 + t * 2.6 + seed) * (r * 0.018) +
        Math.cos(a * 5 - t * 2.1 + seed * 1.7) * (r * 0.01);
      const dirCos = Math.cos(a - moveAngle);
      const squish = 1 + stretch * (dirCos * dirCos - 0.5);
      const rr = (r + wobble) * squish;
      const px = cx + Math.cos(a) * rr;
      const py = cy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  /**
   * Draws subtle inside tint/particles and the outer tactile glass frame + badge of a lens.
   */
  function drawLensInteriorTint(ctx, lens, t) {
    const { x, y, r, kind } = lens;
    ctx.save();
    if (kind === 'past') {
      // Warm honey-amber storybook vignette
      const grad = ctx.createRadialGradient(x, y, r * 0.45, x, y, r * 1.02);
      grad.addColorStop(0, 'rgba(255, 240, 200, 0.03)');
      grad.addColorStop(1, 'rgba(244, 178, 92, 0.24)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - r - 10, y - r - 10, (r + 10) * 2, (r + 10) * 2);
      // Floating warm dust motes
      for (let i = 0; i < 6; i++) {
        const ang = t * 0.45 + i * 1.05;
        const dist = r * (0.35 + (i % 3) * 0.2);
        const mx = x + Math.cos(ang) * dist;
        const my = y + Math.sin(ang * 1.3) * dist * 0.7;
        ctx.fillStyle = 'rgba(255, 246, 210, 0.7)';
        ctx.beginPath();
        ctx.arc(mx, my, 2.5 + (i % 2), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === 'future') {
      // Cool starry-mint indigo glow
      const grad = ctx.createRadialGradient(x, y, r * 0.45, x, y, r * 1.02);
      grad.addColorStop(0, 'rgba(130, 170, 255, 0.04)');
      grad.addColorStop(1, 'rgba(92, 118, 232, 0.26)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - r - 10, y - r - 10, (r + 10) * 2, (r + 10) * 2);
      for (let i = 0; i < 6; i++) {
        const ang = -t * 0.5 + i * 1.1;
        const dist = r * (0.4 + (i % 3) * 0.18);
        drawSparkle(ctx, x + Math.cos(ang) * dist, y + Math.sin(ang * 0.9) * dist, 4.5, 'rgba(215,245,255,0.85)', t);
      }
    } else if (kind === 'present') {
      // Crisp sunny sky-blue & petal glow when peeking back into Daytime Present!
      const grad = ctx.createRadialGradient(x, y, r * 0.45, x, y, r * 1.02);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.02)');
      grad.addColorStop(1, 'rgba(115, 215, 255, 0.22)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - r - 10, y - r - 10, (r + 10) * 2, (r + 10) * 2);
      for (let i = 0; i < 6; i++) {
        const ang = t * 0.55 + i * 1.05;
        const dist = r * (0.4 + (i % 3) * 0.18);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 232, 118, 0.85)' : 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.arc(x + Math.cos(ang) * dist, y + Math.sin(ang) * dist, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === 'silly') {
      // Rainbow iridescent inner sheen
      const grad = ctx.createRadialGradient(x, y, r * 0.45, x, y, r * 1.02);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.02)');
      grad.addColorStop(1, 'rgba(255, 130, 200, 0.22)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - r - 10, y - r - 10, (r + 10) * 2, (r + 10) * 2);
      const cols = ['#ff85c0', '#ffe066', '#7ce8ff', '#a8f08c'];
      for (let i = 0; i < 6; i++) {
        const ang = t * 0.9 + i * 1.05;
        const dist = r * (0.42 + (i % 2) * 0.24);
        ctx.fillStyle = cols[i % cols.length];
        ctx.beginPath();
        ctx.arc(x + Math.cos(ang) * dist, y + Math.sin(ang) * dist, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawLensFrame(ctx, lens, t, isDragged, showHint) {
    const { x, y, r, kind, seed, vx, vy } = lens;
    ctx.save();

    // Soft drop shadow
    ctx.save();
    ctx.translate(0, isDragged ? 12 : 6);
    buildLensPath(ctx, x, y, r + 3, t, seed, vx, vy);
    ctx.strokeStyle = 'rgba(54, 38, 60, 0.18)';
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.restore();

    // Gentle invite pulse before first drag
    if (showHint && kind === 'past') {
      const pulse = 1 + Math.sin(t * 4) * 0.05;
      ctx.save();
      ctx.setLineDash([12, 10]);
      ctx.lineDashOffset = -t * 28;
      ctx.strokeStyle = 'rgba(255, 224, 128, 0.92)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(x, y, (r + 18) * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Outer tactile rim
    buildLensPath(ctx, x, y, r, t, seed, vx, vy);
    let rimGrad;
    if (kind === 'past') {
      rimGrad = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      rimGrad.addColorStop(0, '#ffe38f');
      rimGrad.addColorStop(0.5, '#f2a950');
      rimGrad.addColorStop(1, '#d97d3b');
    } else if (kind === 'future') {
      rimGrad = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      rimGrad.addColorStop(0, '#9cf0ff');
      rimGrad.addColorStop(0.5, '#7c8cff');
      rimGrad.addColorStop(1, '#6353cc');
    } else if (kind === 'present') {
      rimGrad = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      rimGrad.addColorStop(0, '#ffe875');
      rimGrad.addColorStop(0.5, '#7cd8ff');
      rimGrad.addColorStop(1, '#78d97c');
    } else {
      rimGrad = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      rimGrad.addColorStop(0, '#ff88c8');
      rimGrad.addColorStop(0.35, '#ffe670');
      rimGrad.addColorStop(0.7, '#7cf2d4');
      rimGrad.addColorStop(1, '#98a6ff');
    }
    ctx.lineWidth = isDragged ? 13 : 11;
    ctx.strokeStyle = rimGrad;
    ctx.stroke();

    // Crisp white inner glass bevel
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.stroke();

    // Curved glass specular crescent (top-left)
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
    ctx.lineWidth = Math.max(4, r * 0.045);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.84, Math.PI * 1.12, Math.PI * 1.38);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, r * 0.84, Math.PI * 1.44, Math.PI * 1.48);
    ctx.stroke();
    ctx.restore();

    // Cute illustrated emblem badge at the bottom of the ring
    const bx = x;
    const by = y + r - 2;
    ctx.save();
    ctx.translate(bx, by);
    ctx.fillStyle = '#fffdf7';
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (kind === 'past') {
      // Cute golden sprout + tiny sunrise arc
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(0, 7, 9, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = '#5da84e';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 9);
      ctx.lineTo(0, -4);
      ctx.stroke();
      ctx.fillStyle = '#73c75a';
      ctx.beginPath();
      ctx.ellipse(-6, -5, 6, 3.8, -0.45, 0, Math.PI * 2);
      ctx.ellipse(6, -5, 6, 3.8, 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'future') {
      // Cute crescent moon + star
      ctx.fillStyle = '#ffd95a';
      ctx.beginPath();
      ctx.arc(-2, 0, 10, 0.25 * Math.PI, 1.75 * Math.PI);
      ctx.quadraticCurveTo(-5, 0, 5, -7);
      ctx.fill();
      drawStar(ctx, 7, -5, 5.5, 2.5, 5, '#7de7ff', t);
    } else if (kind === 'present') {
      // Cute sunny sun badge
      ctx.fillStyle = '#ffd54f';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + t * 0.6;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 11, Math.sin(a) * 11, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Cute curly spiral
      ctx.strokeStyle = '#e868b0';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < 28; i++) {
        const ang = i * 0.42 + t * 1.5;
        const rad = i * 0.42;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();

    ctx.restore();
  }

  function drawBubbleRim(ctx, b, t) {
    ctx.save();
    buildLensPath(ctx, b.x, b.y, b.r, t, b.seed, b.vx, b.vy);
    // Subtle glossy soap-bubble tint wash
    const tint =
      b.kind === 'past' ? 'rgba(255, 214, 130, 0.14)' :
      b.kind === 'future' ? 'rgba(130, 165, 255, 0.16)' :
      b.kind === 'present' ? 'rgba(135, 224, 255, 0.15)' :
      'rgba(255, 148, 220, 0.16)';
    ctx.fillStyle = tint;
    ctx.fill();

    const col =
      b.kind === 'past' ? 'rgba(242, 169, 80, 0.92)' :
      b.kind === 'future' ? 'rgba(124, 140, 255, 0.92)' :
      b.kind === 'present' ? 'rgba(105, 206, 245, 0.92)' :
      'rgba(255, 136, 200, 0.94)';
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = col;
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.stroke();

    // Shine dot
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.ellipse(b.x - b.r * 0.36, b.y - b.r * 0.34, b.r * 0.18, b.r * 0.1, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /**
   * Draws the glowing 5-star Time-Orb at top-center that charges up with every touch
   * and bursts into a full-screen Cosmic Party & World-Time Flip!
   */
  function drawTimeOrb(ctx, x, y, charge, maxCharge, t, bounce, isReady, nextKind) {
    ctx.save();
    ctx.translate(x, y);
    const scale = 1 + bounce * 0.24 + (isReady ? Math.sin(t * 9) * 0.09 : 0);
    ctx.scale(scale, scale);

    // Outer rainbow halo as it charges
    if (charge > 0 || isReady) {
      const glowR = 38 + charge * 4 + (isReady ? 14 : 0);
      const halo = ctx.createRadialGradient(0, 0, 14, 0, 0, glowR);
      halo.addColorStop(0, isReady ? 'rgba(255, 232, 128, 0.72)' : 'rgba(255, 238, 175, 0.42)');
      halo.addColorStop(0.65, isReady ? 'rgba(255, 150, 220, 0.35)' : 'rgba(170, 220, 255, 0.15)');
      halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft glass pill/medallion backing behind the 5 stars
    const orbR = 26 + charge * 1.2;
    const bg = ctx.createRadialGradient(-7, -8, 4, 0, 0, orbR);
    if (isReady) {
      bg.addColorStop(0, '#fffdf5');
      bg.addColorStop(0.55, '#ffe794');
      bg.addColorStop(1, '#ff9ed2');
    } else {
      bg.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      bg.addColorStop(0.7, 'rgba(255, 245, 224, 0.88)');
      bg.addColorStop(1, 'rgba(218, 232, 255, 0.88)');
    }
    ctx.fillStyle = bg;
    ctx.strokeStyle = isReady ? '#ff85c0' : '#ffffff';
    ctx.lineWidth = isReady ? 4.5 : 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, orbR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute miniature preview icon of the NEXT full-screen world inside the orb!
    ctx.save();
    if (nextKind === 'future') {
      ctx.fillStyle = '#5c6be0';
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe975';
      ctx.beginPath();
      ctx.arc(-1, 0, 8, 0.25 * Math.PI, 1.75 * Math.PI);
      ctx.quadraticCurveTo(-4, 0, 4, -5);
      ctx.fill();
      drawStar(ctx, 6, -4, 4, 1.8, 5, '#9cf5ff', t);
    } else if (nextKind === 'past') {
      ctx.fillStyle = '#ffdf9e';
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5da84e'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -3); ctx.stroke();
      ctx.fillStyle = '#73c75a';
      ctx.beginPath();
      ctx.ellipse(-5, -4, 5, 3, -0.45, 0, Math.PI * 2);
      ctx.ellipse(5, -4, 5, 3, 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else if (nextKind === 'silly') {
      ctx.fillStyle = '#ffd1ec';
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e868b0'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < 22; i++) {
        const a = i * 0.45 + t * 2;
        const rr = i * 0.44;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.stroke();
    } else if (nextKind === 'dream') {
      ctx.fillStyle = '#7345a8';
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
      drawStar(ctx, 0, 0, 10, 4.5, 5, '#ffe875', t * 2);
    } else {
      ctx.fillStyle = '#9be2ff';
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // 5 clear star-petals orbiting the orb (light up 1..5!)
    const starCols = ['#ff85b3', '#ffcf5c', '#8cf09a', '#7cd8ff', '#c29eff'];
    for (let i = 0; i < maxCharge; i++) {
      // Friendly arc across the bottom/sides + top crown so all 5 are crystal clear
      const ang = -Math.PI * 0.5 + (i * Math.PI * 2) / maxCharge + (isReady ? t * 2.2 : Math.sin(t * 1.4) * 0.08);
      const dist = orbR + 14;
      const sx = Math.cos(ang) * dist;
      const sy = Math.sin(ang) * dist;
      const lit = i < charge;
      if (lit) {
        drawStar(ctx, sx, sy, isReady ? 11.5 : 10, 4.6, 5, starCols[i % starCols.length], t * 1.8 + i);
        drawSparkle(ctx, sx, sy, 4.5, '#ffffff', 0);
      } else {
        // Empty pearly star socket
        ctx.save();
        ctx.translate(sx, sy);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.strokeStyle = 'rgba(130, 110, 150, 0.42)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  /**
   * Draws a dazzling rainbow shockwave ring when the full-screen Time-Wave sweeps across!
   */
  function drawTimeWaveRing(ctx, cx, cy, r, t) {
    if (r <= 1) return;
    ctx.save();
    const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    grad.addColorStop(0, '#ff85c0');
    grad.addColorStop(0.25, '#ffe866');
    grad.addColorStop(0.5, '#7cf5d4');
    grad.addColorStop(0.75, '#8cb5ff');
    grad.addColorStop(1, '#ff9ed2');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Sparkling stars riding along the expanding wave rim!
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + t * 2.5;
      drawStar(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 11, 4.8, 5, i % 2 ? '#fff7a6' : '#ffffff', t * 5 + i);
    }
    ctx.restore();
  }

  window.TimeLens.Art = {
    drawPaperGrain,
    roundRect,
    drawStar,
    drawSparkle,
    drawHeart,
    drawNote,
    drawCloud,
    drawCrown,
    drawPartyHat,
    drawCuteFace,
    buildLensPath,
    drawLensInteriorTint,
    drawLensFrame,
    drawBubbleRim,
    drawTimeOrb,
    drawTimeWaveRing
  };
})();

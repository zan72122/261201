// 6 Base Objects + 15 Henshin Hybrid Creatures + Crowned Twin Renderer
// Origin (0, 0) for every creature is bottom-center (ground contact point), extending upward to ~ -118px.
(function (global) {
  'use strict';

  const BASE_IDS = ['teapot', 'melon', 'boot', 'cloud', 'cake', 'trumpet'];

  const HYBRID_LIST = [
    { id: 'melon+teapot',   parents: ['melon', 'teapot'],   particle: 'seed-heart', accent: '#FF7A90' },
    { id: 'boot+teapot',    parents: ['boot', 'teapot'],    particle: 'sparkle',    accent: '#FF9E64' },
    { id: 'cloud+teapot',   parents: ['cloud', 'teapot'],   particle: 'bubble',     accent: '#8CE0FF' },
    { id: 'cake+teapot',    parents: ['cake', 'teapot'],    particle: 'heart',      accent: '#FF8FB8' },
    { id: 'teapot+trumpet', parents: ['teapot', 'trumpet'], particle: 'note',       accent: '#FFD04A' },
    { id: 'boot+melon',     parents: ['boot', 'melon'],     particle: 'drop',       accent: '#4AD395' },
    { id: 'cloud+melon',    parents: ['cloud', 'melon'],    particle: 'bubble',     accent: '#FF7FA0' },
    { id: 'cake+melon',     parents: ['cake', 'melon'],     particle: 'heart',      accent: '#FF6B8B' },
    { id: 'melon+trumpet',  parents: ['melon', 'trumpet'],  particle: 'note',       accent: '#56D49B' },
    { id: 'boot+cloud',     parents: ['boot', 'cloud'],     particle: 'rainbow',    accent: '#FFE066' },
    { id: 'boot+cake',      parents: ['boot', 'cake'],      particle: 'sprinkle',   accent: '#FF82A9' },
    { id: 'boot+trumpet',   parents: ['boot', 'trumpet'],   particle: 'note',       accent: '#FFC93C' },
    { id: 'cake+cloud',     parents: ['cake', 'cloud'],     particle: 'star',       accent: '#FFB7D5' },
    { id: 'cloud+trumpet',  parents: ['cloud', 'trumpet'],  particle: 'rainbow',    accent: '#7AE7C7' },
    { id: 'cake+trumpet',   parents: ['cake', 'trumpet'],   particle: 'confetti',   accent: '#FFAD5A' },
  ];

  const BASE_META = {
    teapot:  { particle: 'heart',    accent: '#FF869E' },
    melon:   { particle: 'seed',     accent: '#47C983' },
    boot:    { particle: 'drop',     accent: '#FFD347' },
    cloud:   { particle: 'bubble',   accent: '#9EE2FF' },
    cake:    { particle: 'sprinkle', accent: '#FF89B0' },
    trumpet: { particle: 'note',     accent: '#FFC738' },
  };

  function getPairId(a, b) {
    if (a === b) return 'twin:' + a;
    return [a, b].sort().join('+');
  }

  function getMeta(id) {
    if (id.startsWith('twin:')) {
      return BASE_META[id.slice(5)] || BASE_META.teapot;
    }
    if (BASE_META[id]) return BASE_META[id];
    const h = HYBRID_LIST.find((x) => x.id === id);
    return h || { particle: 'star', accent: '#FFD447' };
  }

  // ---------- Drawing Primitives ----------

  function makePalette(st) {
    const sh = !!st.isShadow;
    const night = !!st.isNight;
    const shFill = st.shadowColor || (night ? '#221C4A' : '#181430');
    const shStroke = st.shadowStroke || (night ? 'rgba(255, 224, 122, 0.72)' : 'rgba(18, 13, 38, 0.5)');
    return {
      sh,
      night,
      c(color) {
        return sh ? shFill : color;
      },
      s(color) {
        return sh ? shStroke : color;
      },
      ink: sh ? shStroke : '#3D2B4C',
    };
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawFace(ctx, x, y, st, opts = {}) {
    if (st.isShadow) {
      // In Night mode, shadows get tiny dreamy glowing starry eyes!
      if (st.isNight && !opts.noNightShadowEyes) {
        const sp = opts.spacing ?? 11;
        ctx.save();
        ctx.fillStyle = '#FFE88A';
        ctx.beginPath();
        ctx.arc(x - sp, y, 2.5, 0, Math.PI * 2);
        ctx.arc(x + sp, y, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      return;
    }

    const sp = opts.spacing ?? 11;
    const r = opts.eyeR ?? 3.6;
    const happy = (st.singing || 0) > 0.15 || (st.excited || 0) > 0.25;
    const blinkCycle = ((st.time || 0) + (st.phase || 0) * 1.7) % 4.3;
    const blinking = !happy && blinkCycle > 4.14;
    const eyeColor = st.isNight ? '#FFF1A8' : '#362344';

    ctx.save();
    // Rosy cheeks
    ctx.fillStyle = opts.cheekColor || 'rgba(255, 118, 152, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x - sp - 4.5, y + 4.5, 5.2, 3.2, 0, 0, Math.PI * 2);
    ctx.ellipse(x + sp + 4.5, y + 4.5, 5.2, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.strokeStyle = eyeColor;
    ctx.fillStyle = eyeColor;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    if (happy) {
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(x + dir * sp, y + 1, r + 0.8, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
    } else if (blinking) {
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + dir * sp - r, y);
        ctx.lineTo(x + dir * sp + r, y);
        ctx.stroke();
      }
    } else {
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(x + dir * sp, y, r, 0, Math.PI * 2);
        ctx.fill();
        // Eye sparkle
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(x + dir * sp - r * 0.32, y - r * 0.32, r * 0.36, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = eyeColor;
      }
    }

    // Mouth
    if (!opts.noMouth) {
      const my = y + (opts.mouthOffset ?? 6);
      if ((st.singing || 0) > 0.12) {
        const open = 3.2 + Math.sin((st.time || 0) * 18) * 1.4;
        ctx.fillStyle = '#FF6482';
        ctx.strokeStyle = eyeColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x, my + 1, 4.4, open, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (opts.catMouth) {
        ctx.beginPath();
        ctx.arc(x - 3.2, my, 3.2, 0, Math.PI);
        ctx.arc(x + 3.2, my, 3.2, 0, Math.PI);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(x, my - 1.5, 4.2, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawStrawberry(ctx, x, y, scale, p) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = p.c('#FF4D6D');
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.bezierCurveTo(13, -14, 14, 4, 0, 12);
    ctx.bezierCurveTo(-14, 4, -13, -14, 0, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Leaf crown
    ctx.fillStyle = p.c('#4BC67E');
    ctx.beginPath();
    ctx.ellipse(-6, -13, 6, 3, -0.35, 0, Math.PI * 2);
    ctx.ellipse(6, -13, 6, 3, 0.35, 0, Math.PI * 2);
    ctx.ellipse(0, -15, 4.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!p.sh) {
      ctx.fillStyle = '#FFE89E';
      [[-4, -4], [4, -4], [0, 1], [-3, 5], [3, 5]].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.arc(sx, sy, 1.3, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.restore();
  }

  function drawTrumpetHorn(ctx, x, y, angle, scale, p) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.fillStyle = p.c('#FFCA3A');
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 2.8;
    ctx.lineJoin = 'round';

    // Pipe & flared bell pointing right (+x)
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(26, -6);
    ctx.quadraticCurveTo(38, -10, 44, -22);
    ctx.quadraticCurveTo(48, 0, 44, 22);
    ctx.quadraticCurveTo(38, 10, 26, 6);
    ctx.lineTo(0, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!p.sh) {
      // Inner bell glow
      ctx.fillStyle = '#E8951A';
      ctx.beginPath();
      ctx.ellipse(44, 0, 4.5, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Highlight stripe
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(5, -2.5);
      ctx.lineTo(28, -3.5);
      ctx.stroke();
    }

    // Little valves
    ctx.fillStyle = p.c('#FFF3B0');
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      roundRectPath(ctx, 8 + i * 6, -12, 4, 7, 1.5);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRainBoot(ctx, x, y, scale, flipX, p, color = '#FFD447') {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale * (flipX ? -1 : 1), scale);
    ctx.fillStyle = p.c(color);
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(-16, -54);
    ctx.lineTo(14, -54);
    ctx.lineTo(14, -22);
    ctx.quadraticCurveTo(34, -20, 36, -6);
    ctx.quadraticCurveTo(36, 0, 24, 0);
    ctx.lineTo(-14, 0);
    ctx.quadraticCurveTo(-20, 0, -20, -10);
    ctx.lineTo(-18, -50);
    ctx.quadraticCurveTo(-18, -54, -16, -54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sole
    ctx.fillStyle = p.c('#FF8E53');
    roundRectPath(ctx, -20, -6, 56, 7, 3.5);
    ctx.fill();
    ctx.stroke();

    // Cuff stripe
    if (!p.sh) {
      ctx.fillStyle = '#FFFFFF';
      roundRectPath(ctx, -18, -54, 34, 8, 4);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCloudPuff(ctx, x, y, r, p, fillColor = '#FFFFFF') {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = p.c(fillColor);
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-r * 0.65, r * 0.12, r * 0.56, Math.PI * 0.5, Math.PI * 1.55);
    ctx.arc(-r * 0.22, -r * 0.36, r * 0.62, Math.PI * 0.95, Math.PI * 1.9);
    ctx.arc(r * 0.38, -r * 0.24, r * 0.58, Math.PI * 1.15, Math.PI * 0.08);
    ctx.arc(r * 0.72, r * 0.14, r * 0.50, Math.PI * 1.45, Math.PI * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawMagicalWings(ctx, x, y, st, p, span = 48) {
    const flap = Math.sin((st.time || 0) * 11 + (st.phase || 0)) * 0.36;
    ctx.save();
    ctx.translate(x, y);
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.scale(dir, 1);
      ctx.rotate(-0.22 + flap);
      ctx.fillStyle = p.c(st.isNight ? '#C8F4FF' : '#FFFDF5');
      ctx.strokeStyle = p.s('#6EC6E8');
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(4, 0);
      ctx.bezierCurveTo(span * 0.55, -span * 0.65, span * 1.15, -span * 0.45, span * 1.05, -2);
      ctx.bezierCurveTo(span * 0.95, span * 0.18, span * 0.68, span * 0.22, span * 0.52, 8);
      ctx.bezierCurveTo(span * 0.42, span * 0.26, span * 0.18, span * 0.22, 4, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // =========================================================================
  // 6 BASE OBJECT RENDERERS
  // =========================================================================

  function drawTeapot(ctx, st, p) {
    const t = st.time || 0;
    const lidBob = Math.abs(Math.sin(t * 4.5 + (st.phase || 0))) * (st.singing ? 9 : 2.5);

    ctx.lineWidth = 3.2;
    ctx.strokeStyle = p.ink;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Handle (left)
    ctx.beginPath();
    ctx.arc(-32, -36, 17, Math.PI * 0.55, Math.PI * 1.55);
    ctx.lineWidth = 8.5;
    ctx.strokeStyle = p.c('#FF7D9A');
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.ink;
    ctx.beginPath();
    ctx.arc(-32, -36, 21, Math.PI * 0.55, Math.PI * 1.55);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-32, -36, 13, Math.PI * 0.55, Math.PI * 1.55);
    ctx.stroke();

    // Spout (right)
    ctx.fillStyle = p.c('#FF8EA6');
    ctx.beginPath();
    ctx.moveTo(26, -24);
    ctx.quadraticCurveTo(46, -26, 52, -52);
    ctx.lineTo(42, -55);
    ctx.quadraticCurveTo(36, -38, 24, -40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pot Body
    ctx.fillStyle = p.c('#FF94AC');
    ctx.beginPath();
    ctx.ellipse(0, -34, 36, 31, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Flat cozy base
    ctx.fillStyle = p.c('#FF7291');
    roundRectPath(ctx, -24, -10, 48, 10, 5);
    ctx.fill();
    ctx.stroke();

    // Lid (bobs when steaming/singing)
    ctx.save();
    ctx.translate(0, -lidBob);
    ctx.fillStyle = p.c('#FFF3D6');
    ctx.beginPath();
    ctx.ellipse(0, -63, 21, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = p.c('#FFD04A');
    ctx.beginPath();
    ctx.arc(0, -73, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    if (!p.sh) {
      // Cozy polka dot accents
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(-20, -24, 5, 0, Math.PI * 2);
      ctx.arc(21, -22, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    drawFace(ctx, 0, -38, st, { spacing: 11 });
  }

  function drawMelon(ctx, st, p) {
    const t = st.time || 0;
    const tilt = Math.sin(t * 2.8 + (st.phase || 0)) * 0.06;
    ctx.save();
    ctx.rotate(tilt);
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = p.ink;

    // Round juicy watermelon body
    ctx.fillStyle = p.c('#3DC478');
    ctx.beginPath();
    ctx.arc(0, -40, 39, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!p.sh) {
      // Dark emerald wavy stripes
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, -40, 37.5, 0, Math.PI * 2);
      ctx.clip();
      ctx.strokeStyle = '#1E8B52';
      ctx.lineWidth = 6.5;
      for (const sx of [-22, -7, 8, 23]) {
        ctx.beginPath();
        ctx.moveTo(sx, -82);
        ctx.bezierCurveTo(sx - 5, -55, sx + 5, -25, sx, 4);
        ctx.stroke();
      }
      // Rosy juicy smile slice patch on belly
      ctx.fillStyle = '#FF6E8A';
      ctx.beginPath();
      ctx.arc(0, -36, 26, 0.05 * Math.PI, 0.95 * Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FFF7DF';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Little dark seeds
      ctx.fillStyle = '#3D243C';
      [[-12, -26], [12, -26], [0, -18]].forEach(([bx, by]) => {
        ctx.beginPath();
        ctx.ellipse(bx, by, 2.2, 3.3, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    // Cute curly vine stem on top
    ctx.strokeStyle = p.c('#2C9B5B');
    if (p.sh) ctx.strokeStyle = p.ink;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -78);
    ctx.bezierCurveTo(2, -92, 16, -92, 12, -82);
    ctx.stroke();

    drawFace(ctx, 0, -48, st, { spacing: 11, cheekColor: 'rgba(255, 196, 210, 0.6)' });
    ctx.restore();
  }

  function drawBootObj(ctx, st, p) {
    const t = st.time || 0;
    const hop = Math.abs(Math.sin(t * 3.8 + (st.phase || 0))) * 4;
    ctx.save();
    ctx.translate(-5, -hop);
    drawRainBoot(ctx, 0, 0, 1.38, false, p, '#FFD447');
    drawFace(ctx, 0, -44, st, { spacing: 9, eyeR: 3.4 });
    ctx.restore();
  }

  function drawCloudObj(ctx, st, p) {
    const t = st.time || 0;
    const hover = Math.sin(t * 3.1 + (st.phase || 0)) * 6;
    ctx.save();
    ctx.translate(0, -46 + hover);
    drawCloudPuff(ctx, 0, 0, 38, p, '#FFFFFF');
    if (!p.sh) {
      // Soft sky-blue underside shading
      ctx.fillStyle = 'rgba(162, 220, 255, 0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 34, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawFace(ctx, 0, 0, st, { spacing: 12 });
    ctx.restore();
  }

  function drawCakeObj(ctx, st, p) {
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = p.ink;
    ctx.lineJoin = 'round';

    // Sponge cake body
    ctx.fillStyle = p.c('#FFE8B6');
    roundRectPath(ctx, -34, -52, 68, 52, 12);
    ctx.fill();
    ctx.stroke();

    if (!p.sh) {
      // Berry jam stripe
      ctx.fillStyle = '#FF7FA0';
      ctx.fillRect(-32, -26, 64, 9);
    }

    // Scalloped whipped cream top
    ctx.fillStyle = p.c('#FFFDF8');
    ctx.beginPath();
    ctx.moveTo(-36, -42);
    ctx.quadraticCurveTo(-36, -60, -18, -60);
    ctx.lineTo(18, -60);
    ctx.quadraticCurveTo(36, -60, 36, -42);
    for (let i = 3; i >= -3; i--) {
      const cx = i * 10;
      ctx.quadraticCurveTo(cx + 5, -31, cx - 5, -40);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Big red strawberry hat
    drawStrawberry(ctx, 0, -72, 1.08, p);
    drawFace(ctx, 0, -32, st, { spacing: 12 });
  }

  function drawTrumpetObj(ctx, st, p) {
    const t = st.time || 0;
    const toot = st.singing ? Math.sin(t * 24) * 0.08 : Math.sin(t * 2.5 + (st.phase || 0)) * 0.04;
    ctx.save();
    ctx.translate(-30, -38);
    ctx.rotate(-0.14 + toot);
    drawTrumpetHorn(ctx, 0, 0, 0, 1.52, p);
    // Cute round face right on the shiny trumpet belly
    drawFace(ctx, 32, 0, st, { spacing: 8, eyeR: 3.1, noMouth: true });
    ctx.restore();
  }

  // =========================================================================
  // 15 HENSHIN HYBRID CREATURE RENDERERS
  // =========================================================================

  // 1. Melon + Teapot = すいかきゅうす・かめ (Melon-Pot Turtle)
  function drawMelonTeapot(ctx, st, p) {
    const t = st.time || 0;
    const step = Math.sin(t * 4.5 + (st.phase || 0)) * 4;
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.ink;

    // Tiny paddling feet
    ctx.fillStyle = p.c('#FF8EA6');
    ctx.beginPath();
    ctx.ellipse(-24, -6 + step * 0.4, 11, 7, -0.2, 0, Math.PI * 2);
    ctx.ellipse(22, -6 - step * 0.4, 11, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Teapot handle as curly tail (left)
    ctx.beginPath();
    ctx.arc(-38, -28, 12, Math.PI * 0.4, Math.PI * 1.65);
    ctx.lineWidth = 7;
    ctx.strokeStyle = p.c('#FF8EA6');
    ctx.stroke();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = p.ink;
    ctx.beginPath();
    ctx.arc(-38, -28, 15.5, Math.PI * 0.4, Math.PI * 1.65);
    ctx.stroke();

    // Watermelon dome shell
    ctx.fillStyle = p.c('#3DC478');
    ctx.beginPath();
    ctx.arc(-4, -14, 38, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!p.sh) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(-4, -14, 36.5, Math.PI, 0);
      ctx.closePath();
      ctx.clip();
      ctx.strokeStyle = '#1E8B52';
      ctx.lineWidth = 6;
      for (const sx of [-24, -8, 8, 22]) {
        ctx.beginPath();
        ctx.moveTo(sx, -56);
        ctx.quadraticCurveTo(sx + 4, -34, sx, -12);
        ctx.stroke();
      }
      // Rosy bottom rim
      ctx.fillStyle = '#FF6E8A';
      ctx.fillRect(-44, -22, 80, 9);
      ctx.restore();
    }

    // Teapot lid knob on top of shell
    ctx.fillStyle = p.c('#FFD04A');
    ctx.beginPath();
    ctx.arc(-4, -57, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Teapot spout curving into a friendly turtle head (right)
    ctx.fillStyle = p.c('#FF94AC');
    ctx.beginPath();
    ctx.moveTo(26, -24);
    ctx.quadraticCurveTo(46, -26, 48, -50);
    ctx.quadraticCurveTo(50, -64, 38, -62);
    ctx.quadraticCurveTo(28, -60, 30, -44);
    ctx.quadraticCurveTo(30, -34, 22, -34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawFace(ctx, 39, -51, st, { spacing: 5.5, eyeR: 2.6, mouthOffset: 4 });
  }

  // 2. Boot + Teapot = あるくポット・ダチョウ (Strutting Teapot-Ostrich)
  function drawBootTeapot(ctx, st, p) {
    const t = st.time || 0;
    const strut = Math.sin(t * 5.2 + (st.phase || 0));
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.ink;

    // Two jaunty kicking rain-boot legs
    ctx.save();
    ctx.translate(-8, -42);
    ctx.rotate(strut * 0.22);
    ctx.fillStyle = p.c('#FF94AC');
    ctx.fillRect(-4, 0, 8, 28);
    ctx.strokeRect(-4, 0, 8, 28);
    drawRainBoot(ctx, 2, 42, 0.56, false, p, '#FFD447');
    ctx.restore();

    ctx.save();
    ctx.translate(10, -42);
    ctx.rotate(-strut * 0.22);
    ctx.fillStyle = p.c('#FF94AC');
    ctx.fillRect(-4, 0, 8, 28);
    ctx.strokeRect(-4, 0, 8, 28);
    drawRainBoot(ctx, 2, 42, 0.56, false, p, '#FFD447');
    ctx.restore();

    // Teapot feathered handle-tail (left)
    ctx.fillStyle = p.c('#FFF3D6');
    ctx.beginPath();
    ctx.ellipse(-34, -64, 13, 8, -0.45, 0, Math.PI * 2);
    ctx.ellipse(-32, -55, 11, 7, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Plump teapot body
    ctx.fillStyle = p.c('#FF8EA6');
    ctx.beginPath();
    ctx.ellipse(-4, -56, 28, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tall graceful spout neck & head
    ctx.fillStyle = p.c('#FF9DB3');
    ctx.beginPath();
    ctx.moveTo(16, -62);
    ctx.quadraticCurveTo(34, -74, 30, -98);
    ctx.quadraticCurveTo(28, -110, 18, -108);
    ctx.quadraticCurveTo(10, -106, 14, -92);
    ctx.quadraticCurveTo(18, -80, 8, -74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute beak + teapot lid beret on ostrich head
    ctx.fillStyle = p.c('#FFD04A');
    ctx.beginPath();
    ctx.moveTo(28, -100);
    ctx.lineTo(44, -96);
    ctx.lineTo(29, -91);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = p.c('#FFF3D6');
    ctx.beginPath();
    ctx.ellipse(20, -110, 11, 4.5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawFace(ctx, 22, -98, st, { spacing: 5, eyeR: 2.5, noMouth: true });
  }

  // 3. Cloud + Teapot = くもポット・ぞうさん (Cloud-Steam Elephant)
  function drawCloudTeapot(ctx, st, p) {
    const t = st.time || 0;
    const hover = Math.sin(t * 2.9 + (st.phase || 0)) * 5;
    const earFlap = Math.sin(t * 4 + (st.phase || 0)) * 0.14;

    ctx.save();
    ctx.translate(0, -42 + hover);
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.ink;

    // Big floppy cloud ear (left)
    ctx.save();
    ctx.translate(-22, -8);
    ctx.rotate(earFlap);
    ctx.fillStyle = p.c('#C7ECFF');
    ctx.beginPath();
    ctx.ellipse(-16, 4, 20, 26, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Fluffy cloud elephant body
    drawCloudPuff(ctx, -4, 4, 34, p, '#FFFFFF');

    // Coral teapot spout curving UP like a joyful elephant trunk
    ctx.fillStyle = p.c('#FF8EA6');
    ctx.beginPath();
    ctx.moveTo(22, -4);
    ctx.quadraticCurveTo(46, -2, 50, -32);
    ctx.quadraticCurveTo(50, -40, 42, -40);
    ctx.quadraticCurveTo(38, -22, 22, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tiny porcelain teapot lid cap
    ctx.fillStyle = p.c('#FF94AC');
    ctx.beginPath();
    ctx.ellipse(2, -32, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = p.c('#FFD04A');
    ctx.beginPath();
    ctx.arc(2, -40, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawFace(ctx, 8, -4, st, { spacing: 9, eyeR: 3.3 });
    ctx.restore();
  }

  // 4. Cake + Teapot = おちゃかい・うさぎケーキ (Tea-Party Bunny-Cake)
  function drawCakeTeapot(ctx, st, p) {
    const t = st.time || 0;
    const hop = Math.abs(Math.sin(t * 4.4 + (st.phase || 0))) * 7;
    ctx.save();
    ctx.translate(0, -hop);
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.ink;

    // Two tall strawberry-pink bunny ears
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * 13, -72);
      ctx.rotate(dir * (0.16 + Math.sin(t * 4 + dir) * 0.08));
      ctx.fillStyle = p.c('#FF84A4');
      ctx.beginPath();
      ctx.ellipse(0, -18, 9, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!p.sh) {
        ctx.fillStyle = '#FFE4EE';
        ctx.beginPath();
        ctx.ellipse(0, -16, 4.5, 14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Teapot spout puffy tail (right)
    ctx.fillStyle = p.c('#FFFDF8');
    ctx.beginPath();
    ctx.arc(34, -18, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Lower cake skirt
    ctx.fillStyle = p.c('#FFE8B6');
    roundRectPath(ctx, -32, -44, 64, 44, 14);
    ctx.fill();
    ctx.stroke();

    // Scalloped frosting collar
    ctx.fillStyle = p.c('#FFFDF8');
    ctx.beginPath();
    ctx.arc(0, -48, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Porcelain teapot lid fascinator hat between ears
    ctx.fillStyle = p.c('#FF8EA6');
    ctx.beginPath();
    ctx.ellipse(0, -76, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = p.c('#FFD04A');
    ctx.beginPath();
    ctx.arc(0, -83, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawFace(ctx, 0, -52, st, { spacing: 10, catMouth: true });
    ctx.restore();
  }

  // 5. Teapot + Trumpet = ラッパきゅうす・きかんしゃ (Tooting Teapot-Train)
  function drawTeapotTrumpet(ctx, st, p) {
    const t = st.time || 0;
    const chug = Math.sin(t * 10 + (st.phase || 0)) * 2.2;
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.ink;

    ctx.save();
    ctx.translate(0, chug);

    // Golden trumpet smokestack chimney pointing UP!
    drawTrumpetHorn(ctx, 14, -52, -Math.PI / 2 + 0.08, 0.95, p);

    // Teapot handle cabin back (left)
    ctx.fillStyle = p.c('#FF7494');
    roundRectPath(ctx, -40, -68, 28, 52, 8);
    ctx.fill();
    ctx.stroke();
    if (!p.sh) {
      ctx.fillStyle = '#FFF5D6';
      roundRectPath(ctx, -34, -60, 16, 16, 4);
      ctx.fill();
      ctx.stroke();
    }

    // Coral teapot boiler body
    ctx.fillStyle = p.c('#FF94AC');
    roundRectPath(ctx, -20, -56, 58, 40, 16);
    ctx.fill();
    ctx.stroke();

    // Cute front nose bumper
    ctx.fillStyle = p.c('#FFD04A');
    ctx.beginPath();
    ctx.moveTo(36, -24);
    ctx.lineTo(48, -14);
    ctx.lineTo(36, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawFace(ctx, 14, -38, st, { spacing: 10, eyeR: 3.1 });
    ctx.restore();

    // Spinning golden wheels
    for (const wx of [-24, 2, 24]) {
      ctx.save();
      ctx.translate(wx, -12);
      ctx.rotate(t * 3.5);
      ctx.fillStyle = p.c('#FFD04A');
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!p.sh) {
        ctx.strokeStyle = '#3D2B4C';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-7, 0); ctx.lineTo(7, 0);
        ctx.moveTo(0, -7); ctx.lineTo(0, 7);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 6. Boot + Melon = すいかブーツ・ペンギン (Melon-Boot Penguin)
  function drawBootMelon(ctx, st, p) {
    const t = st.time || 0;
    const waddle = Math.sin(t * 5.2 + (st.phase || 0)) * 0.1;
    ctx.save();
    ctx.rotate(waddle);
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.ink;

    // Bright yellow rain-boot feet
    drawRainBoot(ctx, -16, 0, 0.56, true, p, '#FFD447');
    drawRainBoot(ctx, 16, 0, 0.56, false, p, '#FFD447');

    // Flapping green rind flippers
    const flap = Math.sin(t * 7 + (st.phase || 0)) * 0.25;
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * 28, -50);
      ctx.rotate(dir * (0.45 + flap));
      ctx.fillStyle = p.c('#29A561');
      ctx.beginPath();
      ctx.ellipse(dir * 8, 8, 9, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Plump watermelon penguin body
    ctx.fillStyle = p.c('#3DC478');
    ctx.beginPath();
    ctx.ellipse(0, -52, 31, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!p.sh) {
      // Juicy pink penguin belly
      ctx.fillStyle = '#FF7290';
      ctx.beginPath();
      ctx.ellipse(0, -44, 21, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFF7DF';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Seeds on belly
      ctx.fillStyle = '#3D243C';
      [[-8, -40], [8, -40], [0, -30]].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.ellipse(sx, sy, 2, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Cute yellow boot-beak
    ctx.fillStyle = p.c('#FFD447');
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-7, -64);
    ctx.lineTo(7, -64);
    ctx.lineTo(0, -55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawFace(ctx, 0, -72, st, { spacing: 10, noMouth: true });
    ctx.restore();
  }

  // 7. Cloud + Melon = すいかぐも・くらげ (Melon-Cloud Jellyfish)
  function drawCloudMelon(ctx, st, p) {
    const t = st.time || 0;
    const pulse = Math.sin(t * 3.4 + (st.phase || 0));
    ctx.save();
    ctx.translate(0, -54 + pulse * 7);
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.ink;

    // 4 fluffy floating cloud ribbons underneath
    for (let i = 0; i < 4; i++) {
      const rx = -24 + i * 16;
      const sway = Math.sin(t * 4 + i * 1.1) * 7;
      ctx.strokeStyle = p.c('#FFFFFF');
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rx, 4);
      ctx.quadraticCurveTo(rx + sway, 22, rx - sway * 0.6, 40);
      ctx.stroke();

      ctx.strokeStyle = p.ink;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }

    // Watermelon dome bell
    ctx.save();
    ctx.scale(1 + pulse * 0.06, 1 - pulse * 0.05);
    ctx.fillStyle = p.c('#3DC478');
    ctx.beginPath();
    ctx.arc(0, 4, 40, Math.PI, 0);
    ctx.quadraticCurveTo(40, 14, 24, 10);
    ctx.quadraticCurveTo(12, 16, 0, 10);
    ctx.quadraticCurveTo(-12, 16, -24, 10);
    ctx.quadraticCurveTo(-40, 14, -40, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!p.sh) {
      // Pink glowing rim
      ctx.fillStyle = '#FF7494';
      ctx.beginPath();
      ctx.arc(0, 2, 31, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      // Stripes on top rim
      ctx.strokeStyle = '#1E8B52';
      ctx.lineWidth = 4;
      for (const ang of [-2.4, -1.8, -1.2, -0.7]) {
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * 32, Math.sin(ang) * 32 + 2);
        ctx.lineTo(Math.cos(ang) * 39, Math.sin(ang) * 39 + 2);
        ctx.stroke();
      }
    }

    drawFace(ctx, 0, -10, st, { spacing: 11 });
    ctx.restore();
    ctx.restore();
  }

  // 8. Cake + Melon = すいかケーキ・ねこ (Melon-Cake Kitty)
  function drawCakeMelon(ctx, st, p) {
    const t = st.time || 0;
    const wag = Math.sin(t * 5 + (st.phase || 0)) * 0.25;
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.ink;

    // Whipped cream curly kitty tail
    ctx.save();
    ctx.translate(32, -20);
    ctx.rotate(wag);
    ctx.strokeStyle = p.c('#FFFDF8');
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(18, -4, 22, -28, 10, -34);
    ctx.stroke();
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.restore();

    // Watermelon wedge kitty ears!
    for (const dir of [-1, 1]) {
      ctx.fillStyle = p.c('#3DC478');
      ctx.beginPath();
      ctx.moveTo(dir * 10, -68);
      ctx.lineTo(dir * 32, -96);
      ctx.lineTo(dir * 34, -56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!p.sh) {
        ctx.fillStyle = '#FF708D';
        ctx.beginPath();
        ctx.moveTo(dir * 15, -67);
        ctx.lineTo(dir * 29, -86);
        ctx.lineTo(dir * 30, -61);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Chubby cake-and-melon kitty body
    ctx.fillStyle = p.c('#FFF8E7');
    ctx.beginPath();
    ctx.ellipse(0, -38, 37, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!p.sh) {
      // Pink frosting belly + emerald collar
      ctx.fillStyle = '#FF89A8';
      ctx.beginPath();
      ctx.ellipse(0, -24, 28, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3DC478';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, -40, 29, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      // Cute whiskers
      ctx.strokeStyle = '#3D2B4C';
      ctx.lineWidth = 2.2;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * 22, -46); ctx.lineTo(dir * 34, -49);
        ctx.moveTo(dir * 22, -41); ctx.lineTo(dir * 34, -40);
        ctx.stroke();
      }
    }

    // Strawberry crown right between ears
    drawStrawberry(ctx, 0, -79, 0.88, p);
    drawFace(ctx, 0, -48, st, { spacing: 11, catMouth: true });
  }

  // 9. Melon + Trumpet = すいかラッパ・くじら (Melon-Horn Whale)
  function drawMelonTrumpet(ctx, st, p) {
    const t = st.time || 0;
    const swim = Math.sin(t * 3.2 + (st.phase || 0)) * 6;
    const tailFlip = Math.sin(t * 5.2 + (st.phase || 0)) * 0.22;

    ctx.save();
    ctx.translate(0, -40 + swim);
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.ink;

    // Golden trumpet sticking out of blowhole!
    drawTrumpetHorn(ctx, 2, -26, -Math.PI / 2 - 0.12, 0.92, p);

    // Splashing melon tail fin (left)
    ctx.save();
    ctx.translate(-34, 4);
    ctx.rotate(tailFlip);
    ctx.fillStyle = p.c('#29A561');
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.quadraticCurveTo(-18, -22, -24, -14);
    ctx.quadraticCurveTo(-14, 0, -24, 14);
    ctx.quadraticCurveTo(-16, 22, 4, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Big cheerful watermelon whale body
    ctx.fillStyle = p.c('#3DC478');
    ctx.beginPath();
    ctx.ellipse(4, 2, 42, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!p.sh) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(4, 2, 40.5, 28.5, 0, 0, Math.PI * 2);
      ctx.clip();
      // Stripes
      ctx.strokeStyle = '#1E8B52';
      ctx.lineWidth = 6;
      for (const sx of [-18, -2, 14, 30]) {
        ctx.beginPath();
        ctx.moveTo(sx, -34);
        ctx.quadraticCurveTo(sx + 5, -8, sx, 16);
        ctx.stroke();
      }
      // Rosy whale belly
      ctx.fillStyle = '#FF7494';
      ctx.beginPath();
      ctx.ellipse(10, 22, 38, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFF7DF';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    drawFace(ctx, 20, -2, st, { spacing: 9, eyeR: 3.1 });
    ctx.restore();
  }

  // 10. Boot + Cloud = くもブーツ・ペガサス (Cloud-Boot Pegasus)
  function drawBootCloud(ctx, st, p) {
    const t = st.time || 0;
    const gallop = Math.sin(t * 6.2 + (st.phase || 0));
    const hover = Math.abs(gallop) * 6;

    ctx.save();
    ctx.translate(0, -hover);
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.ink;

    // 2 pairs of prancing yellow rain boots
    for (const [bx, phaseDir] of [[-18, 1], [14, -1]]) {
      ctx.save();
      ctx.translate(bx, -32);
      ctx.rotate(gallop * 0.25 * phaseDir);
      drawRainBoot(ctx, 0, 32, 0.48, false, p, '#FFD447');
      ctx.restore();
    }

    // Fluttering sky wings on back
    drawMagicalWings(ctx, -4, -58, st, p, 34);

    // Rainbow cloud mane puffs
    if (!p.sh) {
      const maneColors = ['#FF85A1', '#FFD166', '#72EFDD', '#A0C4FF'];
      maneColors.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(8 - i * 8, -76 + i * 5, 9, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Fluffy cloud pony body + head
    drawCloudPuff(ctx, -4, -48, 30, p, '#FFFFFF');
    ctx.fillStyle = p.c('#FFFFFF');
    ctx.beginPath();
    ctx.ellipse(22, -74, 19, 16, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute pony ears
    ctx.beginPath();
    ctx.moveTo(14, -86);
    ctx.lineTo(18, -102);
    ctx.lineTo(26, -86);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawFace(ctx, 24, -74, st, { spacing: 6.5, eyeR: 2.8 });
    ctx.restore();
  }

  // 11. Boot + Cake = ケーキブーツ・フラミンゴ (Cake-Boot Flamingo)
  function drawBootCake(ctx, st, p) {
    const t = st.time || 0;
    const sway = Math.sin(t * 3.5 + (st.phase || 0)) * 0.08;
    ctx.save();
    ctx.rotate(sway);
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.ink;

    // Tall graceful yellow boot standing leg + tucked pink leg
    ctx.fillStyle = p.c('#FF89B0');
    ctx.fillRect(-4, -52, 8, 32);
    ctx.strokeRect(-4, -52, 8, 32);
    drawRainBoot(ctx, 2, 0, 0.62, false, p, '#FFD447');

    // Frosted strawberry cake body (plump oval)
    ctx.fillStyle = p.c('#FF99BA');
    ctx.beginPath();
    ctx.ellipse(-2, -56, 30, 22, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!p.sh) {
      // Whipped cream wing scallop
      ctx.fillStyle = '#FFFDF8';
      ctx.beginPath();
      ctx.ellipse(-6, -54, 18, 11, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Graceful curved frosting neck & head
    ctx.strokeStyle = p.c('#FFFDF8');
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(16, -62);
    ctx.bezierCurveTo(32, -74, 14, -92, 22, -104);
    ctx.stroke();
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = p.c('#FF99BA');
    ctx.beginPath();
    ctx.arc(22, -104, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Flamingo beak
    ctx.fillStyle = p.c('#FFD447');
    ctx.beginPath();
    ctx.moveTo(32, -105);
    ctx.quadraticCurveTo(46, -104, 42, -94);
    ctx.lineTo(31, -98);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tiny strawberry plume on head
    drawStrawberry(ctx, 16, -118, 0.62, p);
    drawFace(ctx, 22, -104, st, { spacing: 5, eyeR: 2.4, noMouth: true });
    ctx.restore();
  }

  // 12. Boot + Trumpet = ラッパぐつ・あひる (Trumpet-Boot Duck)
  function drawBootTrumpet(ctx, st, p) {
    const t = st.time || 0;
    const march = Math.sin(t * 5.8 + (st.phase || 0));
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.ink;

    // Two marching rain-boot feet
    ctx.save();
    ctx.translate(-12, -24);
    ctx.rotate(march * 0.25);
    drawRainBoot(ctx, 0, 24, 0.54, false, p, '#FF9E43');
    ctx.restore();
    ctx.save();
    ctx.translate(10, -24);
    ctx.rotate(-march * 0.25);
    drawRainBoot(ctx, 0, 24, 0.54, false, p, '#FF9E43');
    ctx.restore();

    // Sunny-yellow duck body (shaped like a cozy rounded boot!)
    ctx.fillStyle = p.c('#FFE052');
    ctx.beginPath();
    ctx.ellipse(-6, -42, 31, 24, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Duck head
    ctx.beginPath();
    ctx.arc(10, -72, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Feather tuft on top
    ctx.beginPath();
    ctx.ellipse(4, -96, 6, 10, -0.4, 0, Math.PI * 2);
    ctx.ellipse(12, -97, 5, 9, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Golden trumpet bill! (widens slightly when quack-singing!)
    const tootScale = 0.88 + (st.singing ? Math.sin(t * 24) * 0.08 : 0);
    drawTrumpetHorn(ctx, 22, -70, 0.06, tootScale, p);

    drawFace(ctx, 10, -75, st, { spacing: 7, eyeR: 3.1, noMouth: true });
  }

  // 13. Cake + Cloud = わたあめケーキ・ひつじ (Cotton-Cake Sheep)
  function drawCakeCloud(ctx, st, p) {
    const t = st.time || 0;
    const bounce = Math.abs(Math.sin(t * 3.8 + (st.phase || 0))) * 7;
    ctx.save();
    ctx.translate(0, -bounce);
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.ink;

    // Tiny biscuit feet
    ctx.fillStyle = p.c('#E9B872');
    roundRectPath(ctx, -20, -18, 12, 18, 6);
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, 8, -18, 12, 18, 6);
    ctx.fill();
    ctx.stroke();

    // Super-fluffy whipped-cream cloud wool body
    const puffs = [
      [-26, -44, 20], [26, -44, 20],
      [-18, -64, 21], [18, -64, 21],
      [0, -70, 23], [-16, -32, 19], [16, -32, 19], [0, -46, 26],
    ];
    ctx.fillStyle = p.c('#FFFDF8');
    puffs.forEach(([px, py, pr]) => {
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    if (!p.sh) {
      ctx.fillStyle = '#FFFDF8';
      puffs.forEach(([px, py, pr]) => {
        ctx.beginPath();
        ctx.arc(px, py, pr - 1.5, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Sweet pink sponge-cake sheep face
    ctx.fillStyle = p.c('#FFCFDF');
    ctx.beginPath();
    ctx.ellipse(0, -48, 22, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Floppy pastry ears
    ctx.fillStyle = p.c('#FFB5CC');
    ctx.beginPath();
    ctx.ellipse(-25, -48, 10, 6, -0.4, 0, Math.PI * 2);
    ctx.ellipse(25, -48, 10, 6, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Strawberry beret on top
    drawStrawberry(ctx, 2, -96, 0.92, p);
    drawFace(ctx, 0, -49, st, { spacing: 9, eyeR: 3.1 });
    ctx.restore();
  }

  // 14. Cloud + Trumpet = くもラッパ・りゅう (Cloud-Trumpet Sky-Dragon)
  function drawCloudTrumpet(ctx, st, p) {
    const t = st.time || 0;
    const hover = Math.sin(t * 3.3 + (st.phase || 0)) * 7;
    ctx.save();
    ctx.translate(0, -48 + hover);
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.ink;

    // Cute wavy cloud-dragon tail (left)
    for (let i = 0; i < 3; i++) {
      const ty = Math.sin(t * 5 + i) * 5;
      ctx.fillStyle = p.c(i % 2 === 0 ? '#A8F0DC' : '#FFFFFF');
      ctx.beginPath();
      ctx.arc(-28 - i * 13, 6 + ty, 13 - i * 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Tiny mint dragon wings
    drawMagicalWings(ctx, -6, -16, st, p, 30);

    // Chubby fluffy cloud-dragon body
    drawCloudPuff(ctx, -2, 4, 30, p, '#D8FBF0');

    // Friendly round head + tiny golden horns
    ctx.fillStyle = p.c('#FFD04A');
    ctx.beginPath();
    ctx.moveTo(4, -30); ctx.lineTo(0, -46); ctx.lineTo(12, -32); ctx.closePath();
    ctx.moveTo(16, -32); ctx.lineTo(22, -46); ctx.lineTo(25, -28); ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = p.c('#B4F4E2');
    ctx.beginPath();
    ctx.arc(14, -18, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Shiny golden trumpet snout!
    drawTrumpetHorn(ctx, 26, -15, -0.05, 0.86, p);
    drawFace(ctx, 14, -22, st, { spacing: 7, eyeR: 3.1, noMouth: true });
    ctx.restore();
  }

  // 15. Cake + Trumpet = ケーキラッパ・ふくろう (Party-Cake Owl)
  function drawCakeTrumpet(ctx, st, p) {
    const t = st.time || 0;
    const bob = Math.sin(t * 4 + (st.phase || 0)) * 3;
    ctx.save();
    ctx.translate(0, bob);
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.ink;

    // Tiny orange owl toes
    ctx.fillStyle = p.c('#FF9E43');
    ctx.beginPath();
    ctx.ellipse(-14, -4, 9, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(14, -4, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Frosted scalloped owl wings
    const flap = Math.sin(t * 6 + (st.phase || 0)) * 0.16;
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * 32, -46);
      ctx.rotate(dir * (0.2 + flap));
      ctx.fillStyle = p.c('#FFFDF8');
      ctx.beginPath();
      ctx.ellipse(dir * 6, 8, 12, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Plump layered strawberry-cake owl body
    ctx.fillStyle = p.c('#FFE8B6');
    ctx.beginPath();
    ctx.ellipse(0, -44, 34, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!p.sh) {
      // Pink frosting scalloped belly feathers
      ctx.fillStyle = '#FF99B8';
      ctx.beginPath();
      ctx.ellipse(0, -30, 22, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFDF8';
      for (const [fx, fy] of [[-10, -34], [0, -34], [10, -34], [-5, -24], [5, -24]]) {
        ctx.beginPath();
        ctx.arc(fx, fy, 4.5, 0, Math.PI);
        ctx.fill();
      }
      // Big round owl eye rings
      ctx.fillStyle = '#FFFDF8';
      ctx.strokeStyle = '#3D2B4C';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(-13, -60, 12, 0, Math.PI * 2);
      ctx.arc(13, -60, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Two strawberry ear-tufts!
    drawStrawberry(ctx, -20, -84, 0.72, p);
    drawStrawberry(ctx, 20, -84, 0.72, p);

    // Big owl eyes
    drawFace(ctx, 0, -60, st, { spacing: 13, eyeR: 4.1, noMouth: true });

    // Golden trumpet beak pointing slightly down-right!
    drawTrumpetHorn(ctx, 0, -52, 0.42, 0.65, p);
    ctx.restore();
  }

  // Crowned Twin Tower (when same + same fuses!)
  function drawTwinTower(ctx, baseId, st, p) {
    const t = st.time || 0;
    const sway = Math.sin(t * 4.2 + (st.phase || 0)) * 0.08;
    const fn = RENDERERS[baseId] || drawTeapot;

    // Bottom twin
    ctx.save();
    ctx.scale(0.95, 0.9);
    fn(ctx, st, p);
    ctx.restore();

    // Top twin perched cheerfully on its head
    ctx.save();
    ctx.translate(0, -64);
    ctx.rotate(sway);
    ctx.scale(0.76, 0.76);
    fn(ctx, { ...st, phase: (st.phase || 0) + 1.2 }, p);

    // Royal golden crown on very top!
    ctx.fillStyle = p.c('#FFD447');
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-20, -86);
    ctx.lineTo(-24, -110);
    ctx.lineTo(-8, -98);
    ctx.lineTo(0, -116);
    ctx.lineTo(8, -98);
    ctx.lineTo(24, -110);
    ctx.lineTo(20, -86);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  const RENDERERS = {
    teapot: drawTeapot,
    melon: drawMelon,
    boot: drawBootObj,
    cloud: drawCloudObj,
    cake: drawCakeObj,
    trumpet: drawTrumpetObj,

    'melon+teapot': drawMelonTeapot,
    'boot+teapot': drawBootTeapot,
    'cloud+teapot': drawCloudTeapot,
    'cake+teapot': drawCakeTeapot,
    'teapot+trumpet': drawTeapotTrumpet,
    'boot+melon': drawBootMelon,
    'cloud+melon': drawCloudMelon,
    'cake+melon': drawCakeMelon,
    'melon+trumpet': drawMelonTrumpet,
    'boot+cloud': drawBootCloud,
    'boot+cake': drawBootCake,
    'boot+trumpet': drawBootTrumpet,
    'cake+cloud': drawCakeCloud,
    'cloud+trumpet': drawCloudTrumpet,
    'cake+trumpet': drawCakeTrumpet,
  };

  // Master draw entrypoint (handles puddle wings, jelly wobble, night aura, and shadow mode!)
  function drawCreature(ctx, id, state = {}) {
    const p = makePalette(state);
    const t = state.time || 0;
    const puddle = state.puddle || null;

    ctx.save();

    // Jelly puddle sinusoidal jelly-wobble!
    if (puddle === 'jelly') {
      const jx = 1 + Math.sin(t * 11 + (state.phase || 0)) * 0.13;
      const jy = 1 - Math.sin(t * 11 + (state.phase || 0)) * 0.11;
      const jSkew = Math.cos(t * 7.5 + (state.phase || 0)) * 0.14;
      ctx.transform(jx, 0, jSkew, jy, 0, 0);
    }

    // Night lantern soft glow behind real creature
    if (state.isNight && !state.isShadow) {
      const glow = ctx.createRadialGradient(0, -45, 8, 0, -45, 76);
      glow.addColorStop(0, 'rgba(255, 232, 138, 0.36)');
      glow.addColorStop(1, 'rgba(255, 232, 138, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -45, 76, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wing puddle sprouts big fluttering wings behind creature (AND its shadow!)
    if (puddle === 'wings') {
      drawMagicalWings(ctx, 0, -52, state, p, 52);
    }

    // Render the creature or twin tower
    if (id.startsWith('twin:')) {
      drawTwinTower(ctx, id.slice(5), state, p);
    } else {
      const fn = RENDERERS[id] || drawTeapot;
      fn(ctx, state, p);
    }

    // Jelly glossy bubble shimmer overlay on real creature
    if (puddle === 'jelly' && !state.isShadow) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.beginPath();
      ctx.ellipse(-12, -58, 9, 5, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // Helper to render crisp standalone icon onto a small canvas (for Toy Dock & Picture Book)
  function renderThumbnail(canvas, id, opts = {}) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = opts.width || 96;
    const h = opts.height || 96;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const scale = opts.scale || 0.62;
    const offsetY = opts.offsetY || h * 0.88;
    ctx.translate(w / 2, offsetY);
    ctx.scale(scale, scale);

    drawCreature(ctx, id, {
      time: opts.time ?? 0.6,
      phase: 0,
      isShadow: !!opts.isShadow,
      shadowColor: opts.shadowColor || '#3D315B',
      shadowStroke: opts.shadowStroke || 'rgba(61, 43, 76, 0.25)',
      isNight: false,
      singing: 0,
      excited: 0,
    });
    ctx.restore();
  }

  global.Creatures = {
    BASE_IDS,
    HYBRID_LIST,
    getPairId,
    getMeta,
    drawCreature,
    renderThumbnail,
  };
})(window);

(function () {
  'use strict';
  const M06 = (window.M06 = window.M06 || {});

  const INK = '#3b2416';
  const INK_SOFT = 'rgba(59, 36, 22, 0.55)';

  // Deterministic pseudo-random helper for organic watercolor hand-drawn look
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function inkOutline(ctx, width = 2.4, color = INK) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  // Soft layered watercolor blotch for organic warm wall/surface feel
  function washBlob(ctx, x, y, rx, ry, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    g.addColorStop(0, color);
    g.addColorStop(0.65, color);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawWoodPlank(ctx, x, y, w, h, baseColor, darkColor, lightColor, seed) {
    const rng = mulberry32(seed);
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, lightColor);
    grad.addColorStop(0.35, baseColor);
    grad.addColorStop(1, darkColor);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    // Organic wood grain lines
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.strokeStyle = 'rgba(72, 40, 18, 0.22)';
    ctx.lineWidth = 1.3;
    const rows = Math.max(3, Math.floor(h / 9));
    for (let i = 0; i < rows; i++) {
      const yy = y + (i + 0.5) * (h / rows) + (rng() - 0.5) * 3;
      ctx.beginPath();
      ctx.moveTo(x, yy);
      const segs = 6;
      for (let s = 1; s <= segs; s++) {
        const sx = x + (w * s) / segs;
        const sy = yy + Math.sin(s * 1.4 + seed + i) * (2.2 + rng() * 1.8);
        ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }
    // Soft highlight streaks
    ctx.strokeStyle = 'rgba(255, 236, 198, 0.14)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < Math.floor(rows / 2); i++) {
      const yy = y + rng() * h;
      ctx.beginPath();
      ctx.moveTo(x + rng() * w * 0.2, yy);
      ctx.lineTo(x + w * (0.55 + rng() * 0.4), yy + (rng() - 0.5) * 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  function createPaperPattern() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const rng = mulberry32(99173);
    ctx.fillStyle = 'rgba(255,248,234,0)';
    ctx.fillRect(0, 0, 256, 256);

    // Subtle warm paper tooth speckles
    for (let i = 0; i < 2400; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      const r = 0.6 + rng() * 1.5;
      const dark = rng() > 0.45;
      ctx.fillStyle = dark
        ? `rgba(110, 74, 42, ${0.02 + rng() * 0.035})`
        : `rgba(255, 250, 235, ${0.025 + rng() * 0.04})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Faint fiber strokes
    ctx.strokeStyle = 'rgba(128, 86, 48, 0.028)';
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 90; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      const a = rng() * Math.PI * 2;
      const l = 6 + rng() * 14;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      ctx.stroke();
    }
    return c;
  }

  function drawGlassButtonJar(ctx, x, y, w, h, seed, isLarge) {
    const rng = mulberry32(seed);
    ctx.save();
    // Soft shadow behind jar
    ctx.fillStyle = 'rgba(65, 38, 18, 0.2)';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.5, y + h + 2, w * 0.48, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Jar body
    roundRect(ctx, x, y + 10, w, h - 10, isLarge ? 16 : 11);
    const jg = ctx.createLinearGradient(x, y, x + w, y);
    jg.addColorStop(0, 'rgba(232, 240, 240, 0.72)');
    jg.addColorStop(0.5, 'rgba(255, 252, 242, 0.55)');
    jg.addColorStop(1, 'rgba(195, 212, 215, 0.72)');
    ctx.fillStyle = jg;
    ctx.fill();

    // Colorful buttons inside
    ctx.save();
    roundRect(ctx, x + 3, y + 14, w - 6, h - 17, isLarge ? 13 : 8);
    ctx.clip();
    const palette = ['#e45a4f', '#4e96c7', '#f0c24b', '#69b06a', '#9c6bb8', '#ec8a9f', '#eb8d44'];
    const count = isLarge ? 24 : 13;
    for (let i = 0; i < count; i++) {
      const bx = x + 10 + rng() * (w - 20);
      const by = y + h - 8 - rng() * (h - 26);
      const br = (isLarge ? 7.5 : 5.5) + rng() * 3.5;
      const col = palette[Math.floor(rng() * palette.length)];
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // Button inner rim & two tiny holes
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(bx, by, br * 0.65, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(bx - br * 0.24, by, 1.1, 0, Math.PI * 2);
      ctx.arc(bx + br * 0.24, by, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Jar outline
    roundRect(ctx, x, y + 10, w, h - 10, isLarge ? 16 : 11);
    inkOutline(ctx, 2.2);

    // Glass specular highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = isLarge ? 4.5 : 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 9, y + 22);
    ctx.lineTo(x + 9, y + h - 16);
    ctx.stroke();

    // Metal / glass lid
    roundRect(ctx, x + 5, y, w - 10, 13, 5);
    ctx.fillStyle = '#c8bca6';
    ctx.fill();
    inkOutline(ctx, 2);
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 5);
    ctx.lineTo(x + w - 8, y + 5);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function drawThreadSpool(ctx, x, y, w, h, threadColor) {
    ctx.save();
    // Wooden flanges top & bottom
    const flangeH = Math.max(7, h * 0.16);
    // Thread body
    ctx.fillStyle = threadColor;
    roundRect(ctx, x + 4, y + flangeH * 0.7, w - 8, h - flangeH * 1.4, 3);
    ctx.fill();
    // Horizontal thread windings
    ctx.strokeStyle = 'rgba(40, 20, 10, 0.22)';
    ctx.lineWidth = 1.3;
    for (let yy = y + flangeH + 3; yy < y + h - flangeH - 2; yy += 4.5) {
      ctx.beginPath();
      ctx.moveTo(x + 5, yy);
      ctx.lineTo(x + w - 5, yy);
      ctx.stroke();
    }
    // Highlight down left side of thread
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(x + 7, y + flangeH, (w - 14) * 0.3, h - flangeH * 2);
    roundRect(ctx, x + 4, y + flangeH * 0.7, w - 8, h - flangeH * 1.4, 3);
    inkOutline(ctx, 1.9);

    // Top flange
    roundRect(ctx, x, y, w, flangeH, 4);
    ctx.fillStyle = '#c98e54';
    ctx.fill();
    inkOutline(ctx, 2);

    // Bottom flange
    roundRect(ctx, x, y + h - flangeH, w, flangeH, 4);
    ctx.fillStyle = '#b4773e';
    ctx.fill();
    inkOutline(ctx, 2);
    ctx.restore();
  }

  function drawWickerBasket(ctx, x, y, w, h, seed) {
    const rng = mulberry32(seed);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + w * 0.04, y + h * 0.14);
    ctx.quadraticCurveTo(x - w * 0.02, y + h * 0.65, x + w * 0.16, y + h * 0.92);
    ctx.quadraticCurveTo(x + w * 0.5, y + h * 1.04, x + w * 0.84, y + h * 0.92);
    ctx.quadraticCurveTo(x + w * 1.02, y + h * 0.65, x + w * 0.96, y + h * 0.14);
    ctx.closePath();

    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#c89254');
    g.addColorStop(0.55, '#a87139');
    g.addColorStop(1, '#7c4e24');
    ctx.fillStyle = g;
    ctx.fill();

    // Woven wicker pattern clipped inside
    ctx.save();
    ctx.clip();
    for (let row = 0; row < 9; row++) {
      const yy = y + h * 0.16 + row * (h * 0.095);
      ctx.strokeStyle = row % 2 === 0 ? 'rgba(65, 36, 14, 0.4)' : 'rgba(245, 210, 155, 0.25)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x - 10, yy);
      ctx.quadraticCurveTo(x + w * 0.5, yy + 12, x + w + 10, yy);
      ctx.stroke();
    }
    for (let col = 0; col < 11; col++) {
      const xx = x + (col + 0.5) * (w / 11);
      ctx.strokeStyle = 'rgba(58, 32, 12, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(xx + (rng() - 0.5) * 3, y);
      ctx.quadraticCurveTo(xx + (col - 5) * 2.5, y + h * 0.55, xx + (col - 5) * 1.5, y + h);
      ctx.stroke();
    }
    ctx.restore();

    // Basket outline
    ctx.beginPath();
    ctx.moveTo(x + w * 0.04, y + h * 0.14);
    ctx.quadraticCurveTo(x - w * 0.02, y + h * 0.65, x + w * 0.16, y + h * 0.92);
    ctx.quadraticCurveTo(x + w * 0.5, y + h * 1.04, x + w * 0.84, y + h * 0.92);
    ctx.quadraticCurveTo(x + w * 1.02, y + h * 0.65, x + w * 0.96, y + h * 0.14);
    inkOutline(ctx, 2.6);

    // Braided rim
    ctx.beginPath();
    ctx.ellipse(x + w * 0.5, y + h * 0.14, w * 0.49, h * 0.12, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#ba8346';
    ctx.fill();
    inkOutline(ctx, 2.4);
    ctx.restore();
  }

  function drawGear(ctx, x, y, r, color = '#b58d58', teeth = 8, angle = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const a = (i * Math.PI) / teeth;
      const rad = i % 2 === 0 ? r : r * 0.74;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    inkOutline(ctx, 1.7);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
    ctx.fillStyle = '#5f4328';
    ctx.fill();
    inkOutline(ctx, 1.3);
    ctx.restore();
  }

  function drawPatchSwatch(ctx, x, y, w, h, rot, color1, color2, style) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    // Slightly ragged stitched fabric square
    ctx.fillStyle = color1;
    roundRect(ctx, -w / 2, -h / 2, w, h, 4);
    ctx.fill();

    ctx.save();
    roundRect(ctx, -w / 2, -h / 2, w, h, 4);
    ctx.clip();
    if (style === 'plaid') {
      ctx.fillStyle = color2;
      ctx.globalAlpha = 0.45;
      for (let xx = -w / 2 + 4; xx < w / 2; xx += 10) ctx.fillRect(xx, -h / 2, 4, h);
      for (let yy = -h / 2 + 4; yy < h / 2; yy += 10) ctx.fillRect(-w / 2, yy, w, 4);
    } else if (style === 'dots') {
      ctx.fillStyle = color2;
      for (let xx = -w / 2 + 7; xx < w / 2; xx += 11) {
        for (let yy = -h / 2 + 7; yy < h / 2; yy += 11) {
          ctx.beginPath();
          ctx.arc(xx, yy, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      ctx.strokeStyle = color2;
      ctx.lineWidth = 3;
      for (let d = -w; d < w; d += 9) {
        ctx.beginPath();
        ctx.moveTo(d, -h / 2);
        ctx.lineTo(d + h, h / 2);
        ctx.stroke();
      }
    }
    ctx.restore();

    roundRect(ctx, -w / 2, -h / 2, w, h, 4);
    inkOutline(ctx, 1.8);

    // Little edge stitches
    ctx.strokeStyle = 'rgba(255,250,235,0.75)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 3]);
    roundRect(ctx, -w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Build cached static room backdrop with generous overscan (-280..1720, -160..1120)
  // Logical artboard is 1440 x 960 (3:2), matching assets/m06.jpg composition.
  const OVERSCAN_X = 280;
  const OVERSCAN_Y = 160;
  const FULL_W = 1440 + OVERSCAN_X * 2;
  const FULL_H = 960 + OVERSCAN_Y * 2;

  function buildBackdropCache() {
    const c = document.createElement('canvas');
    c.width = FULL_W;
    c.height = FULL_H;
    const ctx = c.getContext('2d');
    ctx.translate(OVERSCAN_X, OVERSCAN_Y);

    // 1. Warm watercolor plaster wall
    const wallG = ctx.createLinearGradient(0, 0, 1440, 620);
    wallG.addColorStop(0, '#dfc092');
    wallG.addColorStop(0.38, '#edd4aa');
    wallG.addColorStop(0.68, '#f4dfb8');
    wallG.addColorStop(1, '#e6c592');
    ctx.fillStyle = wallG;
    ctx.fillRect(-OVERSCAN_X, -OVERSCAN_Y, FULL_W, 650 + OVERSCAN_Y);

    // Layered watercolor wall washes for hand-painted richness
    washBlob(ctx, 260, 260, 320, 220, '#d8ac75', 0.26);
    washBlob(ctx, 880, 230, 310, 240, '#fae5ba', 0.35);
    washBlob(ctx, 1180, 300, 340, 280, '#f7deb0', 0.28);
    washBlob(ctx, 50, 180, 210, 220, '#c6935d', 0.25);
    washBlob(ctx, 940, 160, 190, 150, '#fff2c9', 0.32);

    // Subtle right wall corner line (matching m06.jpg right wall angle near x=910)
    ctx.strokeStyle = 'rgba(130, 86, 48, 0.26)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(905, 45);
    ctx.lineTo(905, 440);
    ctx.stroke();

    // 2. Ceiling wood planks & beams
    drawWoodPlank(ctx, -OVERSCAN_X, -OVERSCAN_Y, FULL_W, 54 + OVERSCAN_Y, '#8d5b34', '#694021', '#a67045', 11);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-OVERSCAN_X, 54);
    ctx.lineTo(1440 + OVERSCAN_X, 54);
    ctx.stroke();

    // Diagonal right roof rafter & left wooden knee brace (iconic in m06.jpg!)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-10, 115);
    ctx.lineTo(95, 22);
    ctx.lineTo(138, 22);
    ctx.lineTo(35, 118);
    ctx.closePath();
    ctx.fillStyle = '#99643a';
    ctx.fill();
    inkOutline(ctx, 2.4);
    ctx.restore();

    // Horizontal upper beam on right side
    drawWoodPlank(ctx, 880, 26, 840, 36, '#966137', '#6c4222', '#b37a4b', 19);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.strokeRect(880, 26, 840, 36);

    // 3. Wooden Plank Floor (perspective warm golden oak planks)
    const floorY = 575;
    const flG = ctx.createLinearGradient(0, floorY, 0, 960 + OVERSCAN_Y);
    flG.addColorStop(0, '#b57b42');
    flG.addColorStop(0.28, '#cf9458');
    flG.addColorStop(0.7, '#ddb073');
    flG.addColorStop(1, '#c89054');
    ctx.fillStyle = flG;
    ctx.fillRect(-OVERSCAN_X, floorY, FULL_W, 960 - floorY + OVERSCAN_Y);

    // Floor watercolor washes
    washBlob(ctx, 1160, 740, 360, 180, '#f5d496', 0.36);
    washBlob(ctx, 500, 820, 340, 140, '#e3b272', 0.24);
    washBlob(ctx, 140, 690, 260, 120, '#8d572a', 0.26);

    // Receding floorboard seams
    ctx.strokeStyle = 'rgba(72, 41, 18, 0.34)';
    ctx.lineWidth = 1.8;
    for (let i = -5; i <= 16; i++) {
      const topX = i * 115 + 120;
      const botX = (topX - 720) * 1.48 + 720;
      ctx.beginPath();
      ctx.moveTo(topX, floorY);
      ctx.lineTo(botX, 960 + OVERSCAN_Y);
      ctx.stroke();
    }
    // Cross-board plank joints
    const rngF = mulberry32(4207);
    ctx.strokeStyle = 'rgba(72, 41, 18, 0.22)';
    ctx.lineWidth = 1.5;
    for (let r = 0; r < 14; r++) {
      const py = floorY + 28 + r * 30;
      const px = -120 + rngF() * 1640;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + 95 + rngF() * 50, py);
      ctx.stroke();
    }

    // Wall baseboard along right side
    drawWoodPlank(ctx, 895, 555, 820, 28, '#9b663b', '#764926', '#b88050', 22);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(895, 555, 820, 28);

    // 4. Pegboard (x: 168..685, y: 158..356)
    ctx.save();
    // Cast shadow
    ctx.fillStyle = 'rgba(72, 42, 18, 0.22)';
    roundRect(ctx, 176, 166, 514, 198, 6);
    ctx.fill();

    // Frame
    drawWoodPlank(ctx, 168, 158, 514, 198, '#be844d', '#9e6736', '#d49d66', 31);
    roundRect(ctx, 168, 158, 514, 198, 5);
    inkOutline(ctx, 2.6);

    // Inner pegboard face
    roundRect(ctx, 180, 170, 490, 174, 3);
    ctx.fillStyle = '#cf9a62';
    ctx.fill();
    inkOutline(ctx, 1.8);

    // Grid of peg holes
    ctx.fillStyle = '#4e311b';
    for (let gy = 186; gy <= 332; gy += 19) {
      for (let gx = 196; gx <= 656; gx += 20) {
        ctx.beginPath();
        ctx.arc(gx, gy, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 5. Top Wooden Shelf above Pegboard (x: 120..700, y: 124..152)
    ctx.fillStyle = 'rgba(65, 36, 16, 0.25)';
    ctx.fillRect(126, 152, 576, 12);
    drawWoodPlank(ctx, 120, 124, 580, 28, '#b97c46', '#8d5628', '#d3975e', 41);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(120, 124, 580, 28);

    // Jars of colorful buttons on the top shelf (matching m06.jpg!)
    drawGlassButtonJar(ctx, 152, 62, 62, 66, 101, false);
    drawGlassButtonJar(ctx, 222, 48, 68, 80, 102, false);
    drawGlassButtonJar(ctx, 298, 62, 62, 66, 103, false);
    drawGlassButtonJar(ctx, 368, 52, 66, 76, 104, false);
    drawGlassButtonJar(ctx, 442, 60, 62, 68, 105, false);

    // Spools on top shelf (tan, orange, purple, green)
    drawThreadSpool(ctx, 514, 78, 34, 48, '#a66b3c');
    drawThreadSpool(ctx, 554, 68, 38, 58, '#e07a3d');
    drawThreadSpool(ctx, 598, 72, 38, 54, '#8d5ea3');
    drawThreadSpool(ctx, 642, 68, 38, 58, '#5f9e59');

    // 6. Upper-Right Fabric Basket Shelf (x: 684..848, y: 158..180)
    // Little brackets
    ctx.fillStyle = '#8b572d';
    ctx.beginPath();
    ctx.moveTo(712, 180); ctx.lineTo(736, 180); ctx.lineTo(712, 214); ctx.closePath();
    ctx.moveTo(816, 180); ctx.lineTo(792, 180); ctx.lineTo(816, 214); ctx.closePath();
    ctx.fill();
    inkOutline(ctx, 2);

    // Hanging patchwork swatches pinned below shelf (just like m06.jpg!)
    drawPatchSwatch(ctx, 742, 228, 42, 40, -0.14, '#5a8ab0', '#d8e7f2', 'plaid');
    drawPatchSwatch(ctx, 722, 260, 38, 38, 0.2, '#e3964d', '#f9e3be', 'plaid');

    // Wicker fabric basket sitting on upper-right shelf
    // Overflowing fabric folds first
    ctx.save();
    ctx.fillStyle = '#5f8eb0';
    ctx.beginPath(); ctx.ellipse(736, 104, 34, 22, -0.25, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2);
    ctx.fillStyle = '#d96e59';
    ctx.beginPath(); ctx.ellipse(772, 98, 32, 20, 0.2, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2);
    ctx.fillStyle = '#ebc56c';
    ctx.beginPath(); ctx.ellipse(804, 108, 28, 18, 0.35, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2);
    ctx.restore();
    drawWickerBasket(ctx, 686, 102, 154, 62, 209);

    drawWoodPlank(ctx, 684, 158, 166, 24, '#b57842', '#8a5528', '#ce925b', 43);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.3;
    ctx.strokeRect(684, 158, 166, 24);

    // 7. Far-Left Plant Shelf (x: -40..158, y: 242..268)
    drawWoodPlank(ctx, -40, 242, 198, 24, '#b57842', '#8a5528', '#ce925b', 55);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.strokeRect(-40, 242, 198, 24);

    // Potted succulent on left shelf (matching m06.jpg!)
    ctx.save();
    const px = 64, py = 186;
    const leaves = [
      [-22, -10, -0.8, 24, 10, '#629452'],
      [22, -10, 0.8, 24, 10, '#629452'],
      [-14, -22, -0.45, 25, 11, '#79ab62'],
      [14, -22, 0.45, 25, 11, '#79ab62'],
      [0, -28, 0, 26, 12, '#8bbf6f'],
      [-28, 0, -1.2, 20, 9, '#518044'],
      [28, 0, 1.2, 20, 9, '#518044'],
    ];
    for (const [lx, ly, rot, rw, rh, col] of leaves) {
      ctx.save();
      ctx.translate(px + lx, py + ly);
      ctx.rotate(rot);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(0, 0, rh, rw * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      inkOutline(ctx, 2);
      ctx.restore();
    }
    // Terracotta pot
    ctx.beginPath();
    ctx.moveTo(px - 34, py + 4);
    ctx.lineTo(px + 34, py + 4);
    ctx.lineTo(px + 25, py + 56);
    ctx.lineTo(px - 25, py + 56);
    ctx.closePath();
    ctx.fillStyle = '#c46c43';
    ctx.fill();
    inkOutline(ctx, 2.2);
    roundRect(ctx, px - 38, py - 4, 76, 14, 4);
    ctx.fillStyle = '#d47c51';
    ctx.fill();
    inkOutline(ctx, 2.2);
    ctx.restore();

    // Small spool next to plant
    drawThreadSpool(ctx, 112, 198, 36, 44, '#a66b3c');

    // Two little hanging wooden wheel rings under left shelf
    for (const [hx, hy] of [[30, 326], [82, 314]]) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hx, 266);
      ctx.lineTo(hx, hy - 14);
      ctx.stroke();
      ctx.fillStyle = '#c58c52';
      ctx.beginPath();
      ctx.arc(hx, hy, 18, 0, Math.PI * 2);
      ctx.fill();
      inkOutline(ctx, 2);
      ctx.fillStyle = '#e5c694';
      ctx.beginPath();
      ctx.arc(hx, hy, 6, 0, Math.PI * 2);
      ctx.fill();
      inkOutline(ctx, 1.6);
    }

    // 8. Under-Workbench Shadow & Storage (before drawing workbench top)
    // Soft deep shadow under workbench
    const usg = ctx.createLinearGradient(0, 560, 0, 740);
    usg.addColorStop(0, 'rgba(54, 30, 14, 0.56)');
    usg.addColorStop(0.6, 'rgba(54, 30, 14, 0.24)');
    usg.addColorStop(1, 'rgba(54, 30, 14, 0)');
    ctx.fillStyle = usg;
    ctx.fillRect(0, 565, 1110, 175);

    // Under-table cozy wooden storage box (grounded with shadow & lid trim!)
    ctx.save();
    ctx.fillStyle = 'rgba(48, 25, 10, 0.34)';
    ctx.beginPath(); ctx.ellipse(830, 668, 86, 14, 0, 0, Math.PI * 2); ctx.fill();
    drawWoodPlank(ctx, 756, 594, 148, 72, '#945f33', '#6b401e', '#ab7140', 81);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.strokeRect(756, 594, 148, 72);
    // Cute yarn & wooden spool peeking out of box
    ctx.fillStyle = '#cf6e58';
    ctx.beginPath(); ctx.arc(792, 594, 16, Math.PI, Math.PI * 2); ctx.fill(); inkOutline(ctx, 1.8);
    ctx.fillStyle = '#6c98b5';
    ctx.beginPath(); ctx.arc(826, 594, 14, Math.PI, Math.PI * 2); ctx.fill(); inkOutline(ctx, 1.8);
    // Slatted plank divider line + rope handle
    ctx.strokeStyle = 'rgba(59, 36, 22, 0.45)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(756, 630); ctx.lineTo(904, 630); ctx.stroke();
    ctx.strokeStyle = '#52341b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(830, 616, 12, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.restore();

    // Sturdy thick wooden workbench legs
    // Back-left leg
    drawWoodPlank(ctx, 64, 575, 58, 170, '#8a552a', '#633a1a', '#a36939', 61);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.strokeRect(64, 575, 58, 170);
    // Front-left leg
    drawWoodPlank(ctx, 194, 592, 66, 200, '#a66b3a', '#7c4b23', '#be804c', 62);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(194, 592, 66, 200);
    // Front-right leg
    drawWoodPlank(ctx, 1020, 520, 62, 232, '#9c6233', '#72441f', '#b57845', 63);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(1020, 520, 62, 232);

    // Far-left under-table fabric scrap basket (matching m06.jpg bottom-left background)
    ctx.save();
    ctx.fillStyle = '#d16552';
    ctx.beginPath(); ctx.ellipse(42, 668, 42, 26, -0.2, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2);
    ctx.fillStyle = '#5c8fb2';
    ctx.beginPath(); ctx.ellipse(76, 672, 36, 22, 0.2, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2);
    ctx.fillStyle = '#e8be5a';
    ctx.beginPath(); ctx.ellipse(58, 658, 28, 18, 0, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2);
    ctx.restore();
    drawWickerBasket(ctx, -22, 674, 146, 118, 211);

    // 9. Sturdy Wooden Workbench Top (slightly angled rustic perspective like m06.jpg!)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-OVERSCAN_X, 466);
    ctx.lineTo(106, 404);
    ctx.lineTo(940, 396);
    ctx.lineTo(1126, 470);
    ctx.lineTo(1126, 514);
    ctx.lineTo(190, 610);
    ctx.lineTo(-OVERSCAN_X, 550);
    ctx.closePath();

    // Workbench top surface fill
    const wbTop = ctx.createLinearGradient(0, 396, 0, 580);
    wbTop.addColorStop(0, '#ce9457');
    wbTop.addColorStop(0.55, '#dfa869');
    wbTop.addColorStop(1, '#c38446');
    ctx.fillStyle = wbTop;
    ctx.fill();

    // Clip to top surface and draw plank grain lines
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(72, 40, 16, 0.28)';
    ctx.lineWidth = 1.8;
    for (let p = 0; p < 6; p++) {
      const ly = 420 + p * 31;
      ctx.beginPath();
      ctx.moveTo(-200, ly + 15);
      ctx.lineTo(1135, ly - 10 + p * 6);
      ctx.stroke();
    }
    // Subtle sunlit warm pool on right-center of workbench
    washBlob(ctx, 640, 468, 340, 95, '#ffefc4', 0.34);
    ctx.restore();

    // Front thick apron edge of workbench (trapezoid front lip)
    ctx.beginPath();
    ctx.moveTo(-OVERSCAN_X, 512);
    ctx.lineTo(190, 578);
    ctx.lineTo(1126, 470);
    ctx.lineTo(1126, 514);
    ctx.lineTo(190, 622);
    ctx.lineTo(-OVERSCAN_X, 556);
    ctx.closePath();
    const apronG = ctx.createLinearGradient(0, 470, 0, 622);
    apronG.addColorStop(0, '#9c6232');
    apronG.addColorStop(1, '#7a4922');
    ctx.fillStyle = apronG;
    ctx.fill();
    inkOutline(ctx, 2.6);

    // Top surface outline
    ctx.beginPath();
    ctx.moveTo(-OVERSCAN_X, 512);
    ctx.lineTo(190, 578);
    ctx.lineTo(1126, 470);
    ctx.lineTo(940, 396);
    ctx.lineTo(106, 404);
    ctx.lineTo(-OVERSCAN_X, 466);
    inkOutline(ctx, 2.8);
    ctx.restore();

    // 10. Static Workbench Clutter & Craft Details (matching m06.jpg!)
    // Open metal toolbox in rear-center behind active toy
    ctx.save();
    const tbx = 640, tby = 342;
    // Open lid
    ctx.beginPath();
    ctx.moveTo(tbx + 12, tby + 30);
    ctx.lineTo(tbx + 16, tby - 28);
    ctx.lineTo(tbx + 120, tby - 36);
    ctx.lineTo(tbx + 124, tby + 20);
    ctx.closePath();
    ctx.fillStyle = '#7e7d71';
    ctx.fill();
    inkOutline(ctx, 2.2);
    // Inside dark recess
    ctx.fillStyle = '#4e483e';
    ctx.fillRect(tbx + 18, tby + 20, 102, 22);
    // Colorful curly wire loops poking out of toolbox!
    const wireCols = ['#d94d3f', '#4e8cc0', '#589e5c', '#e6b842'];
    wireCols.forEach((wc, idx) => {
      ctx.strokeStyle = wc;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tbx + 32 + idx * 18, tby + 34);
      ctx.bezierCurveTo(tbx + 25 + idx * 16, tby - 4, tbx + 62 + idx * 14, tby + 4, tbx + 54 + idx * 18, tby + 36);
      ctx.stroke();
    });
    // Front box body
    roundRect(ctx, tbx + 10, tby + 32, 118, 56, 4);
    ctx.fillStyle = '#929182';
    ctx.fill();
    inkOutline(ctx, 2.2);
    // Brass latch
    roundRect(ctx, tbx + 60, tby + 42, 18, 12, 2);
    ctx.fillStyle = '#caa052';
    ctx.fill();
    inkOutline(ctx, 1.6);
    ctx.restore();

    // Ceramic cup with pencils/tools on far-left workbench
    ctx.save();
    const cx = 136, cy = 376;
    // Handles sticking out
    ctx.fillStyle = '#4b7eb0';
    ctx.save(); ctx.translate(cx + 12, cy - 10); ctx.rotate(-0.22);
    roundRect(ctx, -6, -34, 12, 46, 5); ctx.fill(); inkOutline(ctx, 1.8); ctx.restore();
    ctx.fillStyle = '#d99848';
    ctx.save(); ctx.translate(cx + 34, cy - 14); ctx.rotate(0.18);
    roundRect(ctx, -4, -36, 8, 48, 3); ctx.fill(); inkOutline(ctx, 1.7); ctx.restore();
    // Cup
    roundRect(ctx, cx, cy, 52, 66, 9);
    ctx.fillStyle = '#d4a66a';
    ctx.fill();
    inkOutline(ctx, 2.2);
    ctx.beginPath();
    ctx.ellipse(cx + 26, cy + 4, 26, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#996d3c';
    ctx.fill();
    inkOutline(ctx, 2);
    ctx.restore();

    // Wooden gear tray on front-left of workbench (matching m06.jpg!)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(192, 512);
    ctx.lineTo(318, 492);
    ctx.lineTo(366, 528);
    ctx.lineTo(240, 552);
    ctx.closePath();
    ctx.fillStyle = '#9c6738';
    ctx.fill();
    inkOutline(ctx, 2.2);
    ctx.beginPath();
    ctx.moveTo(204, 514);
    ctx.lineTo(314, 497);
    ctx.lineTo(352, 526);
    ctx.lineTo(242, 545);
    ctx.closePath();
    ctx.fillStyle = '#be864e';
    ctx.fill();
    inkOutline(ctx, 1.6);
    drawGear(ctx, 250, 524, 13, '#b58d52', 8, 0.2);
    drawGear(ctx, 286, 517, 11, '#a07843', 7, 0.5);
    drawGear(ctx, 316, 524, 10, '#c69e5d', 8, 0.1);
    ctx.restore();

    // Small scattered workbench bolts/washers/patches
    drawGear(ctx, 494, 522, 11, '#8c8376', 8, 0.4);
    drawGear(ctx, 646, 504, 12, '#7d756b', 8, 0.1);
    drawPatchSwatch(ctx, 384, 558, 46, 32, -0.1, '#6893b5', '#b9d4e8', 'plaid');

    // 11. Curved Wooden Train Track on Floor (right-center oval loop matching m06.jpg!)
    drawWoodenTrainTrack(ctx);

    // 12. Open Wooden Parts Crate on Bottom-Left Floor (matching m06.jpg!)
    drawBottomLeftCrate(ctx);

    // 13. Scattered charming floor details (spools, gears, patchwork swatches)
    drawGear(ctx, 560, 882, 22, '#c59254', 9, 0.2);
    drawGear(ctx, 738, 912, 20, '#b08048', 8, 0.5);
    drawPatchSwatch(ctx, 492, 914, 58, 40, -0.14, '#7094b3', '#c8dced', 'plaid');
    drawPatchSwatch(ctx, 622, 926, 54, 38, 0.12, '#e2885c', '#f8dfc2', 'plaid');
    drawPatchSwatch(ctx, 822, 906, 52, 36, -0.08, '#739bb5', '#d0e2ee', 'plaid');
    drawPatchSwatch(ctx, 916, 924, 50, 36, 0.18, '#e39660', '#fbe5c8', 'plaid');
    drawThreadSpool(ctx, 130, 906, 36, 46, '#c77a42');
    drawThreadSpool(ctx, 706, 820, 34, 42, '#629c5a');
    drawThreadSpool(ctx, 996, 898, 42, 46, '#b87141');

    // 14. Cozy Wicker Quilt Basket on Lower-Right (matching m06.jpg!)
    // Quilts draped inside (the peeking teddy is drawn dynamically so it breathes & waves!)
    ctx.save();
    drawPatchSwatch(ctx, 1236, 608, 92, 76, -0.22, '#6c98b5', '#f2e0b6', 'plaid');
    drawPatchSwatch(ctx, 1344, 624, 96, 74, 0.18, '#dc865a', '#f7dfb8', 'plaid');
    ctx.restore();
    drawWickerBasket(ctx, 1170, 616, 268, 174, 305);
    // Draped patchwork quilt hanging over front rim of basket (signature detail in m06.jpg!)
    ctx.save();
    ctx.translate(1284, 680);
    ctx.rotate(-0.08);
    const qx = -62, qy = -24;
    const cells = [
      ['#6995b2', '#d7e6f0', 'plaid'],
      ['#e5c882', '#f7ecd0', 'dots'],
      ['#d67e4f', '#f6d6be', 'plaid'],
      ['#e5c882', '#c78a4a', 'stripe'],
      ['#6995b2', '#d7e6f0', 'plaid'],
      ['#c96f4a', '#f2cfba', 'dots'],
    ];
    for (let i = 0; i < 6; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      drawPatchSwatch(ctx, qx + col * 42 + 20, qy + row * 38 + 18, 42, 38, 0, cells[i][0], cells[i][1], cells[i][2]);
    }
    ctx.restore();

    return c;
  }

  function drawWoodenTrainTrack(ctx) {
    // Track curve geometry matches sim.js train path!
    const cx = 1120, cy = 770, rx = 435, ry = 132;
    const startA = Math.PI * 0.14;
    const endA = Math.PI * 1.28;
    ctx.save();
    // Soft shadow under track
    ctx.strokeStyle = 'rgba(65, 38, 16, 0.22)';
    ctx.lineWidth = 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 5, rx, ry, 0, startA, endA);
    ctx.stroke();

    // Wooden track ribbon
    ctx.strokeStyle = '#d9ae74';
    ctx.lineWidth = 36;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, startA, endA);
    ctx.stroke();

    // Recessed rail grooves
    ctx.strokeStyle = '#9c6e3d';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx - 9, ry - 5, 0, startA, endA);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx + 9, ry + 5, 0, startA, endA);
    ctx.stroke();

    // Outer & inner wooden edges
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx - 18, ry - 10, 0, startA, endA);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx + 18, ry + 10, 0, startA, endA);
    ctx.stroke();

    // Wooden sleepers / joint notches along the curve
    for (let i = 0; i <= 30; i++) {
      const a = startA + (i / 30) * (endA - startA);
      const x1 = cx + Math.cos(a) * (rx - 18);
      const y1 = cy + Math.sin(a) * (ry - 10);
      const x2 = cx + Math.cos(a) * (rx + 18);
      const y2 = cy + Math.sin(a) * (ry + 10);
      ctx.strokeStyle = 'rgba(72, 42, 18, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBottomLeftCrate(ctx) {
    ctx.save();
    // Cast shadow
    ctx.fillStyle = 'rgba(56, 30, 12, 0.3)';
    ctx.beginPath();
    ctx.ellipse(126, 900, 108, 22, -0.05, 0, Math.PI * 2);
    ctx.fill();

    // Open wooden lid tilted back-left
    ctx.beginPath();
    ctx.moveTo(28, 796);
    ctx.lineTo(14, 728);
    ctx.lineTo(148, 692);
    ctx.lineTo(164, 760);
    ctx.closePath();
    ctx.fillStyle = '#c89258';
    ctx.fill();
    inkOutline(ctx, 2.4);

    // Inside dark box
    ctx.beginPath();
    ctx.moveTo(28, 796);
    ctx.lineTo(164, 760);
    ctx.lineTo(222, 792);
    ctx.lineTo(90, 834);
    ctx.closePath();
    ctx.fillStyle = '#5e3c1f';
    ctx.fill();
    inkOutline(ctx, 2.2);

    // Yarn ball & spools peeking out of crate
    ctx.fillStyle = '#ba7b42';
    ctx.beginPath(); ctx.arc(108, 792, 24, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2);
    ctx.strokeStyle = 'rgba(58,34,16,0.4)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(108, 792, 16, 0.3, 2.6); ctx.stroke();
    ctx.beginPath(); ctx.arc(108, 792, 10, 1.1, 4.2); ctx.stroke();
    drawGear(ctx, 166, 788, 16, '#c59958', 8, 0.3);

    // Left face of crate
    ctx.beginPath();
    ctx.moveTo(28, 796);
    ctx.lineTo(90, 834);
    ctx.lineTo(92, 912);
    ctx.lineTo(32, 872);
    ctx.closePath();
    ctx.fillStyle = '#a26a38';
    ctx.fill();
    inkOutline(ctx, 2.4);

    // Front face of crate
    ctx.beginPath();
    ctx.moveTo(90, 834);
    ctx.lineTo(222, 792);
    ctx.lineTo(218, 870);
    ctx.lineTo(92, 912);
    ctx.closePath();
    ctx.fillStyle = '#c2874c';
    ctx.fill();
    inkOutline(ctx, 2.4);

    // Metal handle on front
    ctx.strokeStyle = '#5d574c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(162, 846, 15, 0.1, Math.PI - 0.1);
    ctx.stroke();
    inkOutline(ctx, 1.5);
    ctx.restore();
  }

  // Dynamic Window Outside Scene (shifts continuously with time of day!)
  function drawWindowScene(ctx, t, dayPhase, breeze) {
    // Window opening bounds: x: 1084..1346, y: 78..406
    const wx = 1084, wy = 78, ww = 262, wh = 328;
    ctx.save();
    ctx.beginPath();
    ctx.rect(wx, wy, ww, wh);
    ctx.clip();

    // Smooth color palette interpolation across dayPhase (0..1: morning -> sunny -> golden -> sunset -> twilight -> dawn)
    const phase = ((dayPhase % 1) + 1) % 1;
    // Helper lerp color
    const lerp = (a, b, k) => a + (b - a) * k;
    const lerpRGB = (c1, c2, k) =>
      `rgb(${Math.round(lerp(c1[0], c2[0], k))},${Math.round(lerp(c1[1], c2[1], k))},${Math.round(lerp(c1[2], c2[2], k))})`;

    const stops = [
      { p: 0.0, top: [248, 224, 174], bot: [255, 244, 212], sunA: 0.85 }, // Golden morning (m06.jpg default!)
      { p: 0.30, top: [192, 224, 240], bot: [255, 245, 216], sunA: 0.92 }, // Bright sunlit day
      { p: 0.56, top: [242, 178, 134], bot: [255, 225, 168], sunA: 0.82 }, // Warm apricot sunset
      { p: 0.78, top: [72, 86, 132], bot: [145, 128, 162], sunA: 0.15 },   // Gentle storybook twilight
      { p: 1.0, top: [248, 224, 174], bot: [255, 244, 212], sunA: 0.85 },
    ];
    let s0 = stops[0], s1 = stops[1];
    for (let i = 0; i < stops.length - 1; i++) {
      if (phase >= stops[i].p && phase <= stops[i + 1].p) {
        s0 = stops[i];
        s1 = stops[i + 1];
        break;
      }
    }
    const k = (phase - s0.p) / Math.max(0.0001, s1.p - s0.p);
    const skyG = ctx.createLinearGradient(wx, wy, wx, wy + wh);
    skyG.addColorStop(0, lerpRGB(s0.top, s1.top, k));
    skyG.addColorStop(1, lerpRGB(s0.bot, s1.bot, k));
    ctx.fillStyle = skyG;
    ctx.fillRect(wx, wy, ww, wh);

    const nightAmt = Math.max(0, Math.sin((phase - 0.62) * Math.PI * 2.6)) * (phase > 0.62 && phase < 0.95 ? 1 : 0);

    // Sun or soft crescent moon arc
    const arcX = wx + 45 + ((phase * 1.15) % 1) * (ww - 90);
    const arcY = wy + 125 - Math.sin(((phase * 1.15) % 1) * Math.PI) * 78;
    if (nightAmt < 0.55) {
      const sg = ctx.createRadialGradient(arcX, arcY, 8, arcX, arcY, 62);
      sg.addColorStop(0, 'rgba(255, 252, 224, 0.95)');
      sg.addColorStop(0.4, 'rgba(255, 232, 160, 0.45)');
      sg.addColorStop(1, 'rgba(255, 232, 160, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(arcX, arcY, 62, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Twinkling stars + warm crescent moon
      ctx.fillStyle = `rgba(255, 248, 206, ${nightAmt * 0.9})`;
      for (let i = 0; i < 12; i++) {
        const sx = wx + 22 + ((i * 53) % (ww - 44));
        const sy = wy + 20 + ((i * 37) % 130);
        const r = 1.3 + Math.sin(t * 2.4 + i) * 0.7;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.5, r), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(wx + 190, wy + 68, 17, 0, Math.PI * 2);
      ctx.fillStyle = '#fff5c8';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(wx + 198, wy + 64, 15, 0, Math.PI * 2);
      ctx.fillStyle = lerpRGB(s0.top, s1.top, k);
      ctx.fill();
    }

    // Slow drifting clouds
    ctx.fillStyle = nightAmt > 0.5 ? 'rgba(205, 198, 224, 0.25)' : 'rgba(255, 250, 238, 0.65)';
    for (let i = 0; i < 3; i++) {
      const cx = wx - 40 + ((t * (5 + i * 2) + i * 105) % (ww + 95));
      const cy = wy + 48 + i * 32;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 34, 13, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 20, cy - 5, 22, 11, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 18, cy + 2, 20, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant rolling watercolor hills & soft trees (matching m06.jpg village view!)
    ctx.fillStyle = nightAmt > 0.5 ? '#657382' : '#d8c58d';
    ctx.beginPath();
    ctx.moveTo(wx, wy + wh);
    ctx.quadraticCurveTo(wx + 90, wy + 215, wx + 185, wy + 250);
    ctx.quadraticCurveTo(wx + 240, wy + 225, wx + ww, wy + 240);
    ctx.lineTo(wx + ww, wy + wh);
    ctx.closePath();
    ctx.fill();

    // Soft distant trees
    const treeCol = nightAmt > 0.5 ? '#55696c' : '#a8b779';
    for (const [tx, ty, tr] of [[wx + 42, wy + 258, 26], [wx + 150, wy + 266, 22], [wx + 236, wy + 246, 28]]) {
      ctx.fillStyle = treeCol;
      ctx.beginPath();
      ctx.arc(tx, ty, tr, 0, Math.PI * 2);
      ctx.arc(tx - 14, ty + 10, tr * 0.72, 0, Math.PI * 2);
      ctx.arc(tx + 14, ty + 8, tr * 0.68, 0, Math.PI * 2);
      ctx.fill();
    }

    // Storybook village cottages (left larger house, right cozy cottage, matching m06.jpg!)
    const drawCottage = (hx, hy, hw, hh, roofH) => {
      // Chimney & curling smoke
      ctx.fillStyle = '#c48662';
      ctx.fillRect(hx + hw * 0.7, hy - roofH * 0.78, 9, 18);
      for (let s = 0; s < 3; s++) {
        const sp = ((t * 0.35 + s * 0.33) % 1);
        ctx.fillStyle = `rgba(255, 250, 240, ${(1 - sp) * 0.45})`;
        ctx.beginPath();
        ctx.arc(hx + hw * 0.74 + Math.sin(t + s * 2) * 5 + sp * 14, hy - roofH * 0.85 - sp * 34, 4 + sp * 7, 0, Math.PI * 2);
        ctx.fill();
      }
      // Walls
      ctx.fillStyle = nightAmt > 0.5 ? '#a29590' : '#f2dfc2';
      ctx.fillRect(hx, hy, hw, hh);
      ctx.strokeStyle = 'rgba(110, 74, 48, 0.48)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(hx, hy, hw, hh);
      // Pitched roof
      ctx.beginPath();
      ctx.moveTo(hx - 8, hy + 2);
      ctx.lineTo(hx + hw * 0.5, hy - roofH);
      ctx.lineTo(hx + hw + 8, hy + 2);
      ctx.closePath();
      ctx.fillStyle = nightAmt > 0.5 ? '#8a5f58' : '#d58a58';
      ctx.fill();
      ctx.stroke();
      // Little warm glowing windows
      ctx.fillStyle = nightAmt > 0.35 ? '#ffe082' : '#d5b07c';
      ctx.fillRect(hx + hw * 0.22, hy + hh * 0.25, hw * 0.2, hh * 0.24);
      ctx.fillRect(hx + hw * 0.56, hy + hh * 0.25, hw * 0.2, hh * 0.24);
    };
    drawCottage(wx + 50, wy + 220, 74, 82, 42);
    drawCottage(wx + 162, wy + 258, 66, 62, 34);

    // Fluttering little silhouette birds or golden butterflies outside!
    for (let b = 0; b < 2; b++) {
      const bx = wx + ((t * (18 + b * 7) + b * 140) % (ww + 60)) - 30;
      const by = wy + 92 + b * 48 + Math.sin(t * 3 + b * 2) * 14;
      const wing = Math.sin(t * 11 + b * 3) * 5;
      ctx.strokeStyle = nightAmt > 0.5 ? '#f5dca4' : '#7b5539';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(bx - 7, by + wing);
      ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 4, bx + 7, by + wing);
      ctx.stroke();
    }

    ctx.restore();

    // Window wooden outer frame & 4-pane mullions
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    // Frame wood border
    ctx.strokeStyle = '#b98249';
    ctx.lineWidth = 14;
    ctx.strokeRect(wx - 4, wy - 4, ww + 8, wh + 8);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(wx - 11, wy - 11, ww + 22, wh + 22);
    ctx.strokeRect(wx + 3, wy + 3, ww - 6, wh - 6);

    // Center mullions (cross)
    ctx.fillStyle = '#c48d52';
    ctx.fillRect(wx + ww * 0.5 - 6, wy, 12, wh);
    ctx.fillRect(wx, wy + wh * 0.52 - 6, ww, 12);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(wx + ww * 0.5 - 6, wy, 12, wh);
    ctx.strokeRect(wx, wy + wh * 0.52 - 6, ww, 12);

    // Wooden windowsill
    drawWoodPlank(ctx, wx - 22, wy + wh + 6, ww + 44, 22, '#be8449', '#8e5a2c', '#d59d62', 77);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(wx - 22, wy + wh + 6, ww + 44, 22);
    ctx.restore();

    // Yellow-and-white Gingham Curtains swaying gently! (iconic in m06.jpg!)
    drawGinghamCurtain(ctx, wx - 42, wy - 20, 96, wh + 64, 1, t, breeze);
    drawGinghamCurtain(ctx, wx + ww - 54, wy - 20, 98, wh + 64, -1, t, breeze);

    // Wooden curtain rod
    ctx.save();
    roundRect(ctx, wx - 56, wy - 26, ww + 112, 12, 6);
    ctx.fillStyle = '#9c6637';
    ctx.fill();
    inkOutline(ctx, 2.2);
    // Finials
    for (const fx of [wx - 58, wx + ww + 58]) {
      ctx.beginPath();
      ctx.arc(fx, wy - 20, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#8b572c';
      ctx.fill();
      inkOutline(ctx, 2.2);
    }
    ctx.restore();
  }

  function drawGinghamCurtain(ctx, x, y, w, h, side, t, breeze) {
    const sway = Math.sin(t * 1.45 + side) * (5 + breeze * 18);
    const sway2 = Math.cos(t * 1.1 + side * 2) * (3 + breeze * 12);
    const traceCurtain = () => {
      ctx.beginPath();
      if (side > 0) {
        ctx.moveTo(x, y);
        ctx.lineTo(x + w, y);
        ctx.quadraticCurveTo(x + w * 0.86 + sway * 0.5, y + h * 0.45, x + w * 0.95 + sway, y + h);
        ctx.quadraticCurveTo(x + w * 0.45 + sway2, y + h + 8, x - 6 + sway * 0.6, y + h - 4);
        ctx.quadraticCurveTo(x - 10 + sway * 0.25, y + h * 0.5, x, y);
      } else {
        ctx.moveTo(x, y);
        ctx.lineTo(x + w, y);
        ctx.quadraticCurveTo(x + w + 8 + sway * 0.4, y + h * 0.5, x + w + 4 + sway * 0.7, y + h - 4);
        ctx.quadraticCurveTo(x + w * 0.5 + sway2, y + h + 8, x + w * 0.08 + sway, y + h);
        ctx.quadraticCurveTo(x + w * 0.18 + sway * 0.5, y + h * 0.45, x, y);
      }
      ctx.closePath();
    };

    ctx.save();
    traceCurtain();
    ctx.fillStyle = '#fdf7e3';
    ctx.fill();

    // Clip gingham check stripes inside curtain silhouette
    ctx.save();
    traceCurtain();
    ctx.clip();
    const step = 18;
    ctx.fillStyle = 'rgba(241, 212, 114, 0.52)';
    for (let xx = x - 30; xx < x + w + 40; xx += step * 2) {
      ctx.beginPath();
      ctx.moveTo(xx, y);
      ctx.quadraticCurveTo(xx + sway * 0.4, y + h * 0.5, xx + sway * 0.85, y + h + 15);
      ctx.lineTo(xx + step + sway * 0.85, y + h + 15);
      ctx.quadraticCurveTo(xx + step + sway * 0.4, y + h * 0.5, xx + step, y);
      ctx.closePath();
      ctx.fill();
    }
    for (let yy = y; yy < y + h + 20; yy += step * 2) {
      ctx.fillRect(x - 30, yy, w + 70, step);
    }
    // Soft vertical fold shadows
    const fg = ctx.createLinearGradient(x, y, x + w, y);
    fg.addColorStop(0, 'rgba(130, 92, 42, 0.22)');
    fg.addColorStop(0.28, 'rgba(255, 255, 255, 0.14)');
    fg.addColorStop(0.58, 'rgba(130, 92, 42, 0.16)');
    fg.addColorStop(0.84, 'rgba(255, 255, 255, 0.14)');
    fg.addColorStop(1, 'rgba(130, 92, 42, 0.22)');
    ctx.fillStyle = fg;
    ctx.fillRect(x - 30, y, w + 70, h + 20);
    ctx.restore();

    traceCurtain();
    inkOutline(ctx, 2.2);
    ctx.restore();
  }

  // Brass Shop Bell near top-left of window/doorframe
  function drawShopBell(ctx, x, y, swingAngle) {
    ctx.save();
    ctx.translate(x, y);
    // Wall bracket
    ctx.strokeStyle = '#6c4923';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.quadraticCurveTo(-4, -8, 0, 8);
    ctx.stroke();

    ctx.rotate(swingAngle);
    // Brass bell body
    ctx.beginPath();
    ctx.moveTo(-8, 8);
    ctx.quadraticCurveTo(-12, 24, -18, 30);
    ctx.lineTo(18, 30);
    ctx.quadraticCurveTo(12, 24, 8, 8);
    ctx.closePath();
    const bg = ctx.createLinearGradient(-16, 8, 16, 30);
    bg.addColorStop(0, '#f3d27a');
    bg.addColorStop(0.5, '#c99636');
    bg.addColorStop(1, '#8c611c');
    ctx.fillStyle = bg;
    ctx.fill();
    inkOutline(ctx, 2);

    // Clapper ball
    ctx.beginPath();
    ctx.arc(Math.sin(swingAngle * 2) * 5, 32, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#8b5e1c';
    ctx.fill();
    inkOutline(ctx, 1.5);
    ctx.restore();
  }

  // Overhead Fairy Lights + Hanging Brass Lamp + Sunbeams + Dust Motes
  function drawLightingAndAtmosphere(ctx, state) {
    const t = state.time;
    const phase = ((state.dayPhase % 1) + 1) % 1;
    const duskGlow = Math.max(0, Math.sin((phase - 0.45) * Math.PI * 1.9)) * (phase > 0.45 && phase < 0.98 ? 1 : 0);
    const cheerBoost = Math.min(1, state.repairedCount / 6);

    // 1. Soft Sunbeams pouring diagonally from window
    const sunStrength = Math.max(0.06, 0.34 - duskGlow * 0.28);
    ctx.save();
    const beamShift = Math.sin(phase * Math.PI * 2) * 70;
    const rayG = ctx.createLinearGradient(1220, 120, 620 + beamShift, 780);
    rayG.addColorStop(0, `rgba(255, 244, 198, ${sunStrength})`);
    rayG.addColorStop(0.6, `rgba(255, 232, 168, ${sunStrength * 0.45})`);
    rayG.addColorStop(1, 'rgba(255, 224, 150, 0)');
    ctx.fillStyle = rayG;
    ctx.beginPath();
    ctx.moveTo(1085, 85);
    ctx.lineTo(1345, 85);
    ctx.lineTo(1060 + beamShift, 880);
    ctx.lineTo(440 + beamShift, 760);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2. Drifting luminous dust motes in the sunbeam
    ctx.save();
    for (const m of state.dustMotes) {
      const tw = 0.45 + 0.55 * Math.sin(t * 1.8 + m.phase);
      ctx.fillStyle = `rgba(255, 248, 212, ${m.alpha * tw * (0.55 + sunStrength)})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. Ceiling Fairy Light Garlands (two graceful swoops matching m06.jpg!)
    ctx.save();
    const cordPts = [
      { x: 18, y: 12 }, { x: 100, y: 46 }, { x: 185, y: 54 }, { x: 280, y: 42 }, { x: 375, y: 20 },
      { x: 470, y: 48 }, { x: 565, y: 66 }, { x: 668, y: 62 }, { x: 765, y: 38 }, { x: 830, y: 16 },
    ];
    ctx.strokeStyle = '#3f291c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cordPts[0].x, cordPts[0].y);
    for (let i = 1; i < cordPts.length; i++) {
      const p0 = cordPts[i - 1], p1 = cordPts[i];
      ctx.quadraticCurveTo(p0.x, p0.y, (p0.x + p1.x) * 0.5, (p0.y + p1.y) * 0.5);
    }
    ctx.lineTo(cordPts[cordPts.length - 1].x, cordPts[cordPts.length - 1].y);
    ctx.stroke();

    for (let i = 1; i < cordPts.length - 1; i++) {
      const p = cordPts[i];
      const ripple = state.fairyRipple > 0 ? Math.max(0, 1 - Math.abs(state.fairyRipplePos - i) * 0.55) : 0;
      const pulse = 0.72 + 0.28 * Math.sin(t * 2.2 + i * 1.1) + cheerBoost * 0.2 + duskGlow * 0.35 + ripple * 0.8;
      // Warm halo
      const hg = ctx.createRadialGradient(p.x, p.y + 8, 2, p.x, p.y + 8, 26 + ripple * 16);
      hg.addColorStop(0, `rgba(255, 245, 184, ${Math.min(0.95, 0.65 * pulse)})`);
      hg.addColorStop(0.5, `rgba(255, 206, 102, ${Math.min(0.65, 0.28 * pulse)})`);
      hg.addColorStop(1, 'rgba(255, 196, 84, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(p.x, p.y + 8, 28 + ripple * 16, 0, Math.PI * 2);
      ctx.fill();

      // Bulb
      ctx.fillStyle = '#fff9d6';
      ctx.beginPath();
      ctx.arc(p.x, p.y + 8, 6.5, 0, Math.PI * 2);
      ctx.fill();
      inkOutline(ctx, 1.5);
    }
    ctx.restore();

    // 4. Hanging Brass Workshop Lamp (x: 942, swinging smoothly!)
    ctx.save();
    const lx = 942, ly = 14;
    ctx.translate(lx, ly);
    ctx.rotate(state.lampAngle);

    // Warm downward lamp cone (brightens at dusk!)
    const lampIntensity = 0.22 + duskGlow * 0.24 + cheerBoost * 0.06;
    const coneG = ctx.createRadialGradient(0, 124, 18, 0, 290, 340);
    coneG.addColorStop(0, `rgba(255, 244, 186, ${lampIntensity + 0.28})`);
    coneG.addColorStop(0.45, `rgba(255, 218, 128, ${lampIntensity})`);
    coneG.addColorStop(1, 'rgba(255, 205, 100, 0)');
    ctx.fillStyle = coneG;
    ctx.beginPath();
    ctx.moveTo(-45, 118);
    ctx.lineTo(45, 118);
    ctx.lineTo(290, 520);
    ctx.lineTo(-290, 520);
    ctx.closePath();
    ctx.fill();

    // Cord / chain
    ctx.strokeStyle = '#4e351c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, 62);
    ctx.stroke();

    // Glowing bulb underneath shade
    ctx.fillStyle = '#fff9d4';
    ctx.beginPath();
    ctx.arc(0, 118, 17, 0, Math.PI * 2);
    ctx.fill();
    inkOutline(ctx, 1.8);

    // Brass shade dome
    ctx.beginPath();
    ctx.moveTo(-16, 62);
    ctx.lineTo(16, 62);
    ctx.quadraticCurveTo(24, 86, 68, 108);
    ctx.quadraticCurveTo(0, 122, -68, 108);
    ctx.quadraticCurveTo(-24, 86, -16, 62);
    ctx.closePath();
    const shG = ctx.createLinearGradient(-64, 62, 64, 115);
    shG.addColorStop(0, '#9c6f26');
    shG.addColorStop(0.38, '#e3bc5c');
    shG.addColorStop(0.7, '#ba8830');
    shG.addColorStop(1, '#7c5519');
    ctx.fillStyle = shG;
    ctx.fill();
    inkOutline(ctx, 2.4);

    // Top cap
    roundRect(ctx, -14, 52, 28, 14, 5);
    ctx.fillStyle = '#b4832e';
    ctx.fill();
    inkOutline(ctx, 2);
    ctx.restore();

    // 5. Gentle evening ambient cozy tint (keeps the shop super warm, never gloomy!)
    if (duskGlow > 0.02) {
      ctx.save();
      ctx.fillStyle = `rgba(48, 36, 68, ${duskGlow * 0.22})`;
      ctx.fillRect(-OVERSCAN_X, -OVERSCAN_Y, FULL_W, FULL_H);
      ctx.restore();
    }
  }

  // Owl Shopkeeper (glasses, cozy apron, expressive face, wings, book, dream bubbles!)
  function drawOwl(ctx, owl, t, lookTarget) {
    ctx.save();
    const bob = Math.sin(t * 2.1) * 2.6 + (owl.mood === 'happy' ? Math.abs(Math.sin(t * 10)) * -10 : 0);
    const nod = owl.mood === 'dozing' ? Math.sin(t * 1.1) * 0.14 + 0.12 : owl.tilt;
    ctx.translate(owl.x, owl.y + bob);
    ctx.rotate(nod * 0.45);

    // Cozy wooden workshop perch under Owl so he sits grounded right behind the workbench!
    ctx.save();
    roundRect(ctx, -64, 72, 128, 14, 6);
    ctx.fillStyle = '#9c6637'; ctx.fill(); inkOutline(ctx, 2.2);
    // Cute little orange owl toes gripping the perch!
    ctx.fillStyle = '#df943a';
    for (const s of [-1, 1]) {
      for (const tx of [-7, 0, 7]) {
        ctx.beginPath(); ctx.ellipse(s * 20 + tx, 74, 4.2, 6, 0, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 1.4);
      }
    }
    ctx.restore();

    // Plump oval feathered body
    ctx.beginPath();
    ctx.ellipse(0, 18, 56, 66, 0, 0, Math.PI * 2);
    const bodyG = ctx.createRadialGradient(-16, -6, 10, 0, 20, 72);
    bodyG.addColorStop(0, '#b98552');
    bodyG.addColorStop(0.65, '#8f5e35');
    bodyG.addColorStop(1, '#6f4424');
    ctx.fillStyle = bodyG;
    ctx.fill();
    inkOutline(ctx, 2.5);

    // Cream scalloped belly feathers
    ctx.beginPath();
    ctx.ellipse(0, 30, 38, 46, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f2dec0';
    ctx.fill();
    ctx.strokeStyle = 'rgba(122, 78, 42, 0.4)';
    ctx.lineWidth = 1.6;
    for (let row = 0; row < 4; row++) {
      for (let col = -1; col <= 1; col++) {
        const fx = col * 16 + (row % 2) * 7 - 3;
        const fy = 10 + row * 14;
        ctx.beginPath();
        ctx.arc(fx, fy, 6, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }

    // Little craftsman leather apron!
    ctx.beginPath();
    ctx.moveTo(-26, 26);
    ctx.lineTo(26, 26);
    ctx.lineTo(32, 76);
    ctx.quadraticCurveTo(0, 82, -32, 76);
    ctx.closePath();
    ctx.fillStyle = '#a35d3b';
    ctx.fill();
    inkOutline(ctx, 2);
    // Apron pocket
    roundRect(ctx, -14, 46, 28, 16, 4);
    ctx.fillStyle = '#8b4b2d';
    ctx.fill();
    inkOutline(ctx, 1.5);

    // Wings (expressive! Pointing when guiding, flapping when happy, holding book when reading)
    const drawWing = (side) => {
      ctx.save();
      ctx.translate(side * 48, 16);
      let rot = side * 0.18 + Math.sin(t * 2 + side) * 0.04;
      if (owl.mood === 'happy') {
        rot = side * (-0.75 - Math.sin(t * 14) * 0.35);
      } else if (owl.mood === 'guiding' && side === -1) {
        // Left wing gently pointing toward the pegboard/bench tool!
        rot = 0.85 + Math.sin(t * 6) * 0.16;
      } else if (owl.mood === 'surprised') {
        rot = side * -0.55;
      }
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(side * 8, 22, 18, 38, side * -0.15, 0, Math.PI * 2);
      ctx.fillStyle = '#82532e';
      ctx.fill();
      inkOutline(ctx, 2.3);
      ctx.restore();
    };
    drawWing(-1);
    drawWing(1);

    // Cute Ear Tufts
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 22, -40);
      ctx.quadraticCurveTo(side * 44, -64, side * 46, -42);
      ctx.quadraticCurveTo(side * 42, -26, side * 32, -26);
      ctx.closePath();
      ctx.fillStyle = '#7e502d';
      ctx.fill();
      inkOutline(ctx, 2.2);
    }

    // Round Owl Head & Facial Disc
    ctx.beginPath();
    ctx.ellipse(0, -24, 44, 36, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#a47041';
    ctx.fill();
    inkOutline(ctx, 2.4);

    // Soft cream heart-shaped face mask
    ctx.beginPath();
    ctx.arc(-16, -24, 21, 0, Math.PI * 2);
    ctx.arc(16, -24, 21, 0, Math.PI * 2);
    ctx.fillStyle = '#f5e4c8';
    ctx.fill();

    // Eyes tracking lookTarget
    let lx = 0, ly = 0;
    if (lookTarget) {
      const dx = lookTarget.x - owl.x;
      const dy = lookTarget.y - (owl.y - 24);
      const d = Math.hypot(dx, dy) || 1;
      lx = (dx / d) * 3.8;
      ly = (dy / d) * 3.2;
    }

    const isBlinking = owl.blinkTimer > 0 || owl.mood === 'dozing';
    for (const side of [-1, 1]) {
      const ex = side * 16, ey = -25;
      if (isBlinking) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(ex, ey + 2, 9, owl.mood === 'happy' ? Math.PI * 1.1 : 0.15 * Math.PI, owl.mood === 'happy' ? Math.PI * 1.9 : 0.85 * Math.PI);
        ctx.stroke();
      } else if (owl.mood === 'happy') {
        // Joyful curved smiling eyes
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(ex, ey + 4, 9, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      } else {
        // Warm golden owl iris
        ctx.fillStyle = '#f2b949';
        ctx.beginPath();
        ctx.arc(ex, ey, 11.5, 0, Math.PI * 2);
        ctx.fill();
        inkOutline(ctx, 1.8);
        // Pupil
        ctx.fillStyle = '#2a1a10';
        ctx.beginPath();
        ctx.arc(ex + lx, ey + ly, owl.mood === 'surprised' ? 4.2 : 6, 0, Math.PI * 2);
        ctx.fill();
        // Specular glint
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex + lx - 2.2, ey + ly - 2.5, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Round Brass Spectacles (slips slightly down when surprised!)
    const glY = owl.mood === 'surprised' ? -21 : -25;
    ctx.strokeStyle = '#9c6e24';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-16, glY, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(16, glY, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-1, glY);
    ctx.lineTo(1, glY);
    ctx.stroke();
    // Tiny lens shine
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-16, glY, 11, -2.3, -1.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(16, glY, 11, -2.3, -1.6);
    ctx.stroke();

    // Cute golden beak
    ctx.beginPath();
    ctx.moveTo(-6, -15);
    ctx.lineTo(6, -15);
    ctx.lineTo(0, -4);
    ctx.closePath();
    ctx.fillStyle = '#e59d3c';
    ctx.fill();
    inkOutline(ctx, 1.8);

    // Warm rosy cheeks when happy
    if (owl.mood === 'happy' || owl.mood === 'guiding') {
      ctx.fillStyle = 'rgba(232, 120, 108, 0.38)';
      ctx.beginPath();
      ctx.ellipse(-28, -12, 7, 4.5, 0, 0, Math.PI * 2);
      ctx.ellipse(28, -12, 7, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tiny illustrated picture book when reading!
    if (owl.mood === 'reading') {
      ctx.save();
      ctx.translate(0, 44);
      ctx.fillStyle = '#6c8eb0';
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.lineTo(-32, -4);
      ctx.lineTo(-30, 26);
      ctx.lineTo(0, 34);
      ctx.lineTo(30, 26);
      ctx.lineTo(32, -4);
      ctx.closePath();
      ctx.fill();
      inkOutline(ctx, 2);
      ctx.fillStyle = '#fdf4df';
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.lineTo(-27, 0);
      ctx.lineTo(-26, 23);
      ctx.lineTo(0, 30);
      ctx.lineTo(26, 23);
      ctx.lineTo(27, 0);
      ctx.closePath();
      ctx.fill();
      inkOutline(ctx, 1.4);
      // Tiny gear doodle on page (no text!)
      drawGear(ctx, -13, 14, 5.5, '#d49a48', 6, t * 0.4);
      ctx.fillStyle = '#e46c5c';
      ctx.beginPath();
      ctx.arc(13, 14, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Soft floating dream bubbles with star/gear icons when dozing (zero text/Zzz!)
    if (owl.mood === 'dozing') {
      const p = (t * 0.45) % 1;
      for (let i = 0; i < 3; i++) {
        const bp = (p + i * 0.33) % 1;
        const bx = 36 + Math.sin(t * 2 + i) * 6 + bp * 26;
        const by = -48 - bp * 48;
        const br = 5 + bp * 9;
        ctx.fillStyle = `rgba(255, 251, 235, ${(1 - bp) * 0.85})`;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(110, 75, 48, ${(1 - bp) * 0.5})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        if (i === 2 && bp > 0.25) {
          drawTinyStar(ctx, bx, by, br * 0.5, `rgba(238, 186, 72, ${(1 - bp) * 0.9})`);
        }
      }
    }

    ctx.restore();
  }

  function drawTinyStar(ctx, x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * 0.45;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawTinyHeart(ctx, x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.75);
    ctx.bezierCurveTo(-r * 1.2, 0, -r * 1.1, -r * 0.95, 0, -r * 0.3);
    ctx.bezierCurveTo(r * 1.1, -r * 0.95, r * 1.2, 0, 0, r * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Expressive Animal Customers peeking warmly by the right side of the workbench!
  const CUSTOMER_PALETTES = {
    fox:      { fur: '#df7d41', belly: '#fbead2', inner: '#f3be94', scarf: '#589476', ears: 'pointy' },
    bunny:    { fur: '#efe2d2', belly: '#fff9f2', inner: '#f2b8bc', scarf: '#e07a68', ears: 'long' },
    kitten:   { fur: '#e8b96a', belly: '#fff3db', inner: '#f4c0b8', scarf: '#638db8', ears: 'cat' },
    puppy:    { fur: '#b88354', belly: '#f0d8be', inner: '#8a5d38', scarf: '#d96254', ears: 'floppy' },
    bear:     { fur: '#a67449', belly: '#e8cbab', inner: '#c9986d', scarf: '#7c9c5e', ears: 'round' },
    squirrel: { fur: '#c76e3f', belly: '#f8e6cb', inner: '#e8a87c', scarf: '#996ea8', ears: 'tuft' },
  };

  function drawCustomer(ctx, cust, t, lookTarget) {
    if (!cust || cust.alpha <= 0.01) return;
    const pal = CUSTOMER_PALETTES[cust.species] || CUSTOMER_PALETTES.kitten;
    const isCat = cust.species === 'kitten';
    ctx.save();
    ctx.globalAlpha = cust.alpha;

    const emo = cust.emotion; // worried, curious, startled, excited, overjoyed
    let bounceY = Math.sin(t * 2.5) * 2.5;
    let bodyTilt = 0;
    let shiverX = 0;
    if (emo === 'overjoyed') {
      bounceY = -Math.abs(Math.sin(t * 10.5)) * 38;
      bodyTilt = Math.sin(t * 10.5) * 0.14;
    } else if (emo === 'excited') {
      bounceY = -Math.abs(Math.sin(t * 7.5)) * 16;
      bodyTilt = Math.sin(t * 7.5) * 0.06;
    } else if (emo === 'worried') {
      bounceY = Math.sin(t * 2.2) * 1.8 + 8;
      bodyTilt = -0.07;
      shiverX = Math.sin(t * 14) * 1.2;
    } else if (emo === 'startled') {
      bounceY = -12;
      bodyTilt = 0.09;
    }

    ctx.translate(cust.x + shiverX, cust.y + bounceY);
    ctx.scale(1.12, 1.12);
    ctx.rotate(bodyTilt);

    // Joyful radiant sunburst behind customer when overjoyed!
    if (emo === 'overjoyed') {
      ctx.save();
      const rg = ctx.createRadialGradient(0, -10, 18, 0, -10, 96);
      rg.addColorStop(0, 'rgba(255, 240, 148, 0.72)');
      rg.addColorStop(0.6, 'rgba(255, 206, 128, 0.28)');
      rg.addColorStop(1, 'rgba(255, 206, 128, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(0, -10, 96, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Expressive curved Cat/Animal Tail swishing happily or drooping when worried!
    if (isCat || cust.species === 'fox' || cust.species === 'squirrel') {
      ctx.save();
      ctx.translate(34, 62);
      const tailWag = emo === 'overjoyed'
        ? Math.sin(t * 15) * 0.55 - 0.5
        : emo === 'excited'
        ? Math.sin(t * 9) * 0.35 - 0.25
        : emo === 'worried'
        ? 0.45 + Math.sin(t * 2) * 0.06
        : Math.sin(t * 3.5) * 0.2;
      ctx.rotate(tailWag);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(28, -10, 38, -42, 20, -56);
      ctx.stroke();
      ctx.strokeStyle = pal.fur;
      ctx.lineWidth = 9.5;
      ctx.stroke();
      ctx.restore();
    }

    // Body & cozy sweater/scarf
    ctx.beginPath();
    ctx.ellipse(0, 48, 44, 48, 0, 0, Math.PI * 2);
    ctx.fillStyle = pal.fur;
    ctx.fill();
    inkOutline(ctx, 2.4);

    // Belly patch
    ctx.beginPath();
    ctx.ellipse(-4, 52, 26, 32, 0, 0, Math.PI * 2);
    ctx.fillStyle = pal.belly;
    ctx.fill();

    // Cute scarf around neck
    roundRect(ctx, -32, 12, 64, 16, 8);
    ctx.fillStyle = pal.scarf;
    ctx.fill();
    inkOutline(ctx, 2);
    // Hanging scarf tail
    roundRect(ctx, 14, 20, 14, 26, 5);
    ctx.fillStyle = pal.scarf;
    ctx.fill();
    inkOutline(ctx, 1.8);

    // Ears (dramatic droop when worried -> perked wide when joyful!)
    const earDroop = emo === 'worried' ? 0.56 : emo === 'overjoyed' ? -0.26 : emo === 'excited' ? -0.15 : emo === 'startled' ? -0.35 : 0;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 24, -34);
      ctx.rotate(side * (earDroop + Math.sin(t * (emo === 'overjoyed' ? 10 : 3) + side) * 0.06));
      if (pal.ears === 'long') {
        ctx.beginPath();
        ctx.ellipse(side * 4, -24, 12, 34, side * 0.12, 0, Math.PI * 2);
        ctx.fillStyle = pal.fur; ctx.fill(); inkOutline(ctx, 2.2);
        ctx.beginPath();
        ctx.ellipse(side * 4, -22, 6, 22, side * 0.12, 0, Math.PI * 2);
        ctx.fillStyle = pal.inner; ctx.fill();
      } else if (pal.ears === 'floppy') {
        ctx.beginPath();
        ctx.ellipse(side * 12, 20, 14, 28, side * -0.25, 0, Math.PI * 2);
        ctx.fillStyle = pal.inner; ctx.fill(); inkOutline(ctx, 2.2);
      } else if (pal.ears === 'round') {
        ctx.beginPath();
        ctx.arc(side * 4, -6, 15, 0, Math.PI * 2);
        ctx.fillStyle = pal.fur; ctx.fill(); inkOutline(ctx, 2.2);
        ctx.beginPath();
        ctx.arc(side * 4, -6, 8, 0, Math.PI * 2);
        ctx.fillStyle = pal.inner; ctx.fill();
      } else {
        // Pointy cat/fox/squirrel ears (symmetric & plush!)
        ctx.beginPath();
        ctx.moveTo(-side * 12, 8);
        ctx.quadraticCurveTo(side * 4, -36, side * 14, -28);
        ctx.quadraticCurveTo(side * 22, -4, side * 14, 14);
        ctx.closePath();
        ctx.fillStyle = pal.fur; ctx.fill(); inkOutline(ctx, 2.2);
        ctx.beginPath();
        ctx.moveTo(-side * 5, 5);
        ctx.lineTo(side * 10, -18);
        ctx.lineTo(side * 10, 9);
        ctx.closePath();
        ctx.fillStyle = pal.inner; ctx.fill();
      }
      ctx.restore();
    }

    // Round storybook head
    ctx.beginPath();
    ctx.ellipse(0, -14, 42, 36, 0, 0, Math.PI * 2);
    ctx.fillStyle = pal.fur;
    ctx.fill();
    inkOutline(ctx, 2.4);

    // Cute tabby cat forehead stripes & whiskers!
    if (isCat) {
      ctx.strokeStyle = '#b97e38';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-3, -47); ctx.lineTo(-3, -38);
      ctx.moveTo(-12, -45); ctx.lineTo(-10, -37);
      ctx.moveTo(6, -45); ctx.lineTo(4, -37);
      ctx.stroke();
    }

    // Cream cheek/muzzle area
    ctx.beginPath();
    ctx.ellipse(-3, -3, 28, 19, 0, 0, Math.PI * 2);
    ctx.fillStyle = pal.belly;
    ctx.fill();

    if (isCat) {
      // Cute cat whiskers
      ctx.strokeStyle = 'rgba(72, 42, 22, 0.65)';
      ctx.lineWidth = 1.6;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-3 + s * 22, -6); ctx.lineTo(-3 + s * 40, -9);
        ctx.moveTo(-3 + s * 23, -1); ctx.lineTo(-3 + s * 41, 1);
        ctx.stroke();
      }
    }

    // Eyes tracking toy/tool
    let lx = -2, ly = 0;
    if (lookTarget) {
      const dx = lookTarget.x - cust.x;
      const dy = lookTarget.y - (cust.y - 16);
      const d = Math.hypot(dx, dy) || 1;
      lx = (dx / d) * 3;
      ly = (dy / d) * 2.5;
    }

    for (const side of [-1, 1]) {
      const ex = side * 15 - 3, ey = -18;
      if (emo === 'overjoyed') {
        // Huge ecstatic curved smiling eyes!
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(ex, ey + 4, 8.5, Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#2d1b10';
        ctx.beginPath();
        ctx.arc(ex + lx * 0.4, ey + ly * 0.4, emo === 'excited' ? 6.6 : emo === 'startled' ? 6.5 : 5.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(ex + lx * 0.4 - 1.9, ey + ly * 0.4 - 2.2, emo === 'excited' ? 2.6 : 2.1, 0, Math.PI * 2);
        ctx.fill();
        if (emo === 'excited') {
          // Sparkling extra star glint in eyes!
          ctx.beginPath();
          ctx.arc(ex + lx * 0.4 + 2, ey + ly * 0.4 + 2, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
        // Big sad puppy/kitty-eyed brows (/ \) + shimmering teardrops when worried!
        if (emo === 'worried') {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(ex - side * 8, ey - 13);
          ctx.lineTo(ex + side * 6, ey - 7);
          ctx.stroke();
          // Rolling tear droplet on cheek
          const tearFall = (t * 0.9 + (side > 0 ? 0.5 : 0)) % 1;
          ctx.fillStyle = `rgba(120, 198, 242, ${0.95 - tearFall * 0.45})`;
          ctx.beginPath();
          ctx.arc(ex + side * 4, ey + 6 + tearFall * 10, 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Little pink cat nose & BIG expressive mouth
    ctx.fillStyle = isCat ? '#df7f82' : '#3b2416';
    ctx.beginPath();
    ctx.ellipse(-3, -9, 5, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    if (emo === 'overjoyed') {
      // Big joyful open D-smile!
      ctx.fillStyle = '#e56f76';
      ctx.beginPath();
      ctx.arc(-3, -4, 11, 0.05 * Math.PI, 0.95 * Math.PI);
      ctx.closePath();
      ctx.fill();
      inkOutline(ctx, 2.1);
    } else {
      ctx.beginPath();
      if (emo === 'worried') {
        ctx.arc(-3, 3, 7, Math.PI * 1.15, Math.PI * 1.85);
      } else if (emo === 'startled') {
        ctx.arc(-3, -1, 4.8, 0, Math.PI * 2);
      } else if (emo === 'excited') {
        ctx.arc(-3, -4, 9, 0.1 * Math.PI, 0.9 * Math.PI);
      } else {
        ctx.arc(-3, -5, 5.5, 0.2 * Math.PI, 0.8 * Math.PI);
      }
      ctx.stroke();
    }

    // Warm rosy cheeks (glow bright when excited/overjoyed!)
    ctx.fillStyle = emo === 'overjoyed' ? 'rgba(242, 102, 112, 0.62)' : emo === 'excited' ? 'rgba(238, 120, 116, 0.42)' : 'rgba(238, 130, 118, 0.26)';
    ctx.beginPath();
    ctx.ellipse(-22, -6, 8, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(16, -6, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Expressive paws (clasped anxiously near mouth when worried, waving high when overjoyed!)
    const pawLift = emo === 'overjoyed'
      ? -44 - Math.sin(t * 16) * 11
      : emo === 'excited'
      ? -24 - Math.sin(t * 10) * 5
      : emo === 'worried'
      ? -18
      : emo === 'startled'
      ? -26
      : 0;
    const pawInward = emo === 'worried' ? 14 : 0;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * (28 - pawInward) - 4, 34 + pawLift);
      ctx.fillStyle = pal.fur;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12.5, 10.5, side * 0.2, 0, Math.PI * 2);
      ctx.fill();
      inkOutline(ctx, 2);
      ctx.restore();
    }

    // Floating visual emotion icons above head (zero text! Soft blue worry cloud when worried, hearts & stars when overjoyed!)
    if (emo === 'worried') {
      const wBob = Math.sin(t * 3) * 3;
      ctx.save();
      ctx.translate(22, -68 + wBob);
      ctx.fillStyle = 'rgba(155, 198, 224, 0.86)';
      ctx.beginPath();
      ctx.arc(-8, 0, 9, 0, Math.PI * 2);
      ctx.arc(3, -4, 11, 0, Math.PI * 2);
      ctx.arc(13, 1, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(72, 106, 132, 0.6)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // Tiny blue raindrop falling from worry cloud
      const dp = (t * 1.1) % 1;
      ctx.fillStyle = `rgba(110, 185, 235, ${1 - dp})`;
      ctx.beginPath();
      ctx.arc(2, 12 + dp * 12, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (emo === 'overjoyed') {
      for (let i = 0; i < 3; i++) {
        const sp = ((t * 1.5 + i * 0.33) % 1);
        const hx = -44 + i * 42 + Math.sin(t * 5 + i) * 6;
        const hy = -58 - sp * 32;
        if (i % 2 === 0) drawTinyHeart(ctx, hx, hy, 10, `rgba(238, 88, 112, ${1 - sp * 0.55})`);
        else drawTinyStar(ctx, hx, hy, 11, `rgba(250, 204, 68, ${1 - sp * 0.55})`);
      }
    }
    ctx.restore();
  }

  // Peeking Teddy Bear inside the right wicker basket (matching m06.jpg!)
  function drawBasketTeddy(ctx, t, waveTimer) {
    ctx.save();
    const bx = 1344, by = 566;
    const breath = Math.sin(t * 2.2) * 2.2;
    ctx.translate(bx, by + breath);
    if (waveTimer > 0) ctx.rotate(Math.sin(t * 14) * 0.08);

    // Ears
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#cf9658';
      ctx.beginPath(); ctx.arc(s * 24, -24, 13, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2.2);
      ctx.fillStyle = '#e8c18b';
      ctx.beginPath(); ctx.arc(s * 24, -24, 7, 0, Math.PI * 2); ctx.fill();
    }
    // Shoulders
    ctx.fillStyle = '#cf9658';
    ctx.beginPath(); ctx.ellipse(0, 28, 36, 30, 0, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2.2);
    // Head
    ctx.fillStyle = '#d69d5f';
    ctx.beginPath(); ctx.ellipse(0, -4, 32, 28, 0, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2.3);
    // Snout
    ctx.fillStyle = '#f2d9b1';
    ctx.beginPath(); ctx.ellipse(0, 4, 14, 11, 0, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 1.6);
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(0, 1, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 5, 5, 0.2 * Math.PI, 0.8 * Math.PI); inkOutline(ctx, 1.7);
    // Eyes
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(-11, -8, 3.6, 0, Math.PI * 2); ctx.arc(11, -8, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-12, -9, 1.3, 0, Math.PI * 2); ctx.arc(10, -9, 1.3, 0, Math.PI * 2); ctx.fill();
    // Waving paw!
    const pawY = waveTimer > 0 ? -12 + Math.sin(t * 18) * 9 : 18;
    ctx.fillStyle = '#cf9658';
    ctx.beginPath(); ctx.ellipse(-30, pawY, 12, 10, -0.3, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2);
    ctx.restore();
  }

  // Storybook Tool & Supply Renderer (pegboard tools + workbench bottles/sponges/parts)
  function drawTool(ctx, tool, t, isHeld, isHinted, selectedColor) {
    ctx.save();
    const bob = isHinted && !isHeld ? Math.sin(t * 7) * 5 : 0;
    const scale = isHeld ? 1.16 : isHinted ? 1.07 + Math.sin(t * 7) * 0.04 : 1.0;
    ctx.translate(tool.x, tool.y + bob);
    ctx.scale(scale, scale);

    // Gentle golden halo when Owl hints at this tool!
    if (isHinted && !isHeld) {
      const hg = ctx.createRadialGradient(0, 0, 8, 0, 0, 54);
      hg.addColorStop(0, 'rgba(255, 236, 140, 0.72)');
      hg.addColorStop(0.6, 'rgba(255, 210, 90, 0.28)');
      hg.addColorStop(1, 'rgba(255, 210, 90, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(0, 0, 54, 0, Math.PI * 2);
      ctx.fill();
    }

    // Drop shadow when held
    if (isHeld) {
      ctx.fillStyle = 'rgba(54, 30, 12, 0.22)';
      ctx.beginPath();
      ctx.ellipse(8, 22, 26, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(tool.dragTilt || -0.22);
    }

    switch (tool.id) {
      case 'wrench': {
        // Silver-blue double-ended storybook wrench
        ctx.fillStyle = '#b9c2c6';
        roundRect(ctx, -8, -44, 16, 88, 6);
        ctx.fill(); inkOutline(ctx, 2.2);
        // Top C-jaw
        ctx.beginPath();
        ctx.arc(0, -44, 18, 0.25 * Math.PI, 2.25 * Math.PI);
        ctx.fillStyle = '#c4cdd1'; ctx.fill(); inkOutline(ctx, 2.2);
        ctx.fillStyle = isHeld ? 'rgba(0,0,0,0)' : '#cf9a62';
        ctx.beginPath(); ctx.arc(0, -50, 9, 0, Math.PI * 2);
        if (!isHeld) ctx.fill();
        // Bottom jaw
        ctx.beginPath();
        ctx.arc(0, 44, 14, 0, Math.PI * 2);
        ctx.fillStyle = '#b9c2c6'; ctx.fill(); inkOutline(ctx, 2.2);
        ctx.beginPath(); ctx.arc(0, 44, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#756658'; ctx.fill();
        break;
      }
      case 'hammer': {
        // Warm wooden handle + rounded iron head
        roundRect(ctx, -7, -26, 14, 84, 5);
        ctx.fillStyle = '#cc9258'; ctx.fill(); inkOutline(ctx, 2.2);
        roundRect(ctx, -32, -46, 64, 24, 9);
        ctx.fillStyle = '#8b959a'; ctx.fill(); inkOutline(ctx, 2.3);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        roundRect(ctx, -26, -42, 52, 6, 3); ctx.fill();
        break;
      }
      case 'screwdriver': {
        // Iconic yellow wooden/acetate handle + steel shaft (matching m06.jpg!)
        roundRect(ctx, -3.5, -52, 7, 56, 2);
        ctx.fillStyle = '#c2cbcf'; ctx.fill(); inkOutline(ctx, 2);
        // Flat tip
        ctx.fillStyle = '#8d979c';
        ctx.fillRect(-5, -56, 10, 7);
        ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.strokeRect(-5, -56, 10, 7);
        // Yellow ribbed handle
        roundRect(ctx, -12, 2, 24, 52, 9);
        ctx.fillStyle = '#edc142'; ctx.fill(); inkOutline(ctx, 2.3);
        ctx.strokeStyle = 'rgba(130, 82, 16, 0.45)'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-5, 10); ctx.lineTo(-5, 46);
        ctx.moveTo(5, 10); ctx.lineTo(5, 46);
        ctx.stroke();
        break;
      }
      case 'pump': {
        // Cute mini brass-and-wood air pump!
        // T-handle
        roundRect(ctx, -22, -52, 44, 11, 5);
        ctx.fillStyle = '#c88346'; ctx.fill(); inkOutline(ctx, 2.1);
        // Plunger rod
        ctx.fillStyle = '#c4cdd1';
        ctx.fillRect(-3.5, -41, 7, 22);
        inkOutline(ctx, 1.6);
        // Brass cylinder
        roundRect(ctx, -13, -20, 26, 62, 7);
        const pg = ctx.createLinearGradient(-13, 0, 13, 0);
        pg.addColorStop(0, '#c86048');
        pg.addColorStop(0.5, '#e88268');
        pg.addColorStop(1, '#a94834');
        ctx.fillStyle = pg; ctx.fill(); inkOutline(ctx, 2.2);
        // Brass nozzle & cute curved air hose
        ctx.strokeStyle = '#5c4b42'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 42);
        ctx.quadraticCurveTo(16, 56, 26, 46);
        ctx.stroke();
        ctx.fillStyle = '#ddb252';
        ctx.beginPath(); ctx.arc(27, 45, 5.5, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 1.6);
        break;
      }
      case 'needle': {
        // Kid-safe rounded wooden/silver yarn needle + colorful thread tail!
        const col = selectedColor || '#e07a3d';
        // Flowing yarn thread curve
        ctx.strokeStyle = col;
        ctx.lineWidth = 4.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 34);
        ctx.bezierCurveTo(22, 48, -22, 62, 12, 70);
        ctx.stroke();
        // Little spool charm at bottom or eye
        // Rounded kid-safe yarn needle (blunt rounded tip, big golden eye!)
        ctx.fillStyle = '#d4dce0';
        ctx.beginPath();
        ctx.moveTo(-7, 26);
        ctx.lineTo(-5, -36);
        ctx.quadraticCurveTo(0, -52, 5, -36);
        ctx.lineTo(7, 26);
        ctx.arc(0, 26, 7, 0, Math.PI);
        ctx.closePath();
        ctx.fill();
        inkOutline(ctx, 2.1);
        // Big golden eye hole
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(0, 24, 3.2, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        inkOutline(ctx, 1.4);
        break;
      }
      case 'brush': {
        // Soft workshop bristle brush (matching right end of pegboard in m06.jpg!)
        roundRect(ctx, -8, -50, 16, 46, 7);
        ctx.fillStyle = '#c88c52'; ctx.fill(); inkOutline(ctx, 2.2);
        // Metal ferrule
        roundRect(ctx, -18, -6, 36, 12, 3);
        ctx.fillStyle = '#b4bcc0'; ctx.fill(); inkOutline(ctx, 2);
        // Fluffy soft cream bristles
        ctx.beginPath();
        ctx.moveTo(-18, 6);
        ctx.lineTo(18, 6);
        ctx.lineTo(24, 46);
        ctx.quadraticCurveTo(0, 52, -24, 46);
        ctx.closePath();
        ctx.fillStyle = '#f2dec0'; ctx.fill(); inkOutline(ctx, 2.2);
        ctx.strokeStyle = 'rgba(130, 96, 62, 0.45)'; ctx.lineWidth = 1.4;
        for (let bx = -14; bx <= 14; bx += 7) {
          ctx.beginPath(); ctx.moveTo(bx, 8); ctx.lineTo(bx * 1.2, 45); ctx.stroke();
        }
        break;
      }
      case 'oilcan': {
        // Vintage copper/brass oil can with long dripping spout!
        // Curved spout
        ctx.strokeStyle = '#c79642';
        ctx.lineWidth = 6.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(6, -16);
        ctx.quadraticCurveTo(22, -38, 36, -42);
        ctx.stroke();
        ctx.strokeStyle = INK; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(3, -18); ctx.quadraticCurveTo(20, -41, 37, -45);
        ctx.moveTo(9, -14); ctx.quadraticCurveTo(24, -35, 37, -39);
        ctx.stroke();
        // Glowing amber oil droplet hanging at tip!
        const dropPulse = 0.7 + 0.3 * Math.sin(t * 4);
        ctx.fillStyle = '#e89c28';
        ctx.beginPath();
        ctx.arc(38, -36 + dropPulse * 3, 4.5, 0, Math.PI * 2);
        ctx.fill();
        inkOutline(ctx, 1.3);
        // Handle loop
        ctx.strokeStyle = '#9e6b2a'; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.arc(-22, 6, 13, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
        // Rounded dome body
        ctx.beginPath();
        ctx.moveTo(-24, 28);
        ctx.quadraticCurveTo(-24, -18, 0, -22);
        ctx.quadraticCurveTo(24, -18, 24, 28);
        ctx.closePath();
        const og = ctx.createLinearGradient(-22, 0, 22, 0);
        og.addColorStop(0, '#b57234');
        og.addColorStop(0.45, '#e8b45c');
        og.addColorStop(1, '#965922');
        ctx.fillStyle = og; ctx.fill(); inkOutline(ctx, 2.3);
        // Amber oil drop emblem on belly
        ctx.fillStyle = '#f2ae32';
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.quadraticCurveTo(10, 10, 0, 18);
        ctx.quadraticCurveTo(-10, 10, 0, -4);
        ctx.fill(); inkOutline(ctx, 1.4);
        break;
      }
      case 'glue': {
        // Creamy white wood glue bottle (straight from m06.jpg workbench left!)
        // Tapered nozzle tip
        ctx.beginPath();
        ctx.moveTo(-6, -24); ctx.lineTo(0, -46); ctx.lineTo(6, -24); ctx.closePath();
        ctx.fillStyle = '#e08938'; ctx.fill(); inkOutline(ctx, 2);
        // Cap collar
        roundRect(ctx, -10, -26, 20, 10, 3);
        ctx.fillStyle = '#d4792d'; ctx.fill(); inkOutline(ctx, 1.8);
        // Bottle body
        roundRect(ctx, -20, -16, 40, 52, 9);
        ctx.fillStyle = '#f8f2e4'; ctx.fill(); inkOutline(ctx, 2.3);
        // Warm yellow-orange decorative label band (no text!)
        ctx.fillStyle = '#ebc05c';
        ctx.fillRect(-19, 2, 38, 22);
        inkOutline(ctx, 1.5);
        // Little white glue droplet icon on label
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.quadraticCurveTo(7, 15, 0, 20);
        ctx.quadraticCurveTo(-7, 15, 0, 6);
        ctx.fill(); inkOutline(ctx, 1.3);
        break;
      }
      case 'sponge': {
        // Little ceramic dish underneath when sitting on bench
        if (!isHeld) {
          ctx.fillStyle = '#d9e6ea';
          ctx.beginPath(); ctx.ellipse(0, 14, 34, 13, 0, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2);
          ctx.fillStyle = 'rgba(155, 214, 236, 0.55)';
          ctx.beginPath(); ctx.ellipse(0, 12, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
        }
        // Soft bubbly yellow sponge
        roundRect(ctx, -26, -14, 52, 28, 10);
        ctx.fillStyle = '#f5d262'; ctx.fill(); inkOutline(ctx, 2.2);
        // Sponge pores
        ctx.fillStyle = '#d4a334';
        for (const [px, py, pr] of [[-12, -3, 3.2], [4, -5, 2.5], [14, 3, 3.4], [-4, 6, 2.8], [-16, 6, 2]]) {
          ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
        }
        // Floating tiny soap bubbles around sponge!
        for (let b = 0; b < 3; b++) {
          const bx = -16 + b * 16;
          const by = -20 - Math.abs(Math.sin(t * 2.5 + b * 1.7)) * 8;
          ctx.fillStyle = 'rgba(225, 248, 255, 0.78)';
          ctx.beginPath(); ctx.arc(bx, by, 5 + (b % 2) * 2, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(120, 185, 212, 0.75)'; ctx.lineWidth = 1.3; ctx.stroke();
        }
        break;
      }
      case 'key': {
        // Ornate brass heart-bow wind-up key!
        ctx.fillStyle = '#e5b94c';
        // Stem
        roundRect(ctx, -4.5, -6, 9, 38, 3); ctx.fill(); inkOutline(ctx, 2);
        // Winged/heart bow at top
        ctx.beginPath();
        ctx.arc(-12, -16, 13, 0, Math.PI * 2);
        ctx.arc(12, -16, 13, 0, Math.PI * 2);
        ctx.fill(); inkOutline(ctx, 2.2);
        ctx.fillStyle = '#be864e';
        ctx.beginPath();
        ctx.arc(-12, -16, 5.5, 0, Math.PI * 2);
        ctx.arc(12, -16, 5.5, 0, Math.PI * 2);
        ctx.fill(); inkOutline(ctx, 1.5);
        break;
      }
      case 'patch': {
        const pStyle = tool.patchStyle || { c1: '#6893b5', c2: '#d7e8f5', pat: 'plaid' };
        drawPatchSwatch(ctx, 0, 0, 46, 38, 0.05, pStyle.c1, pStyle.c2, pStyle.pat);
        break;
      }
      case 'button': {
        const col = selectedColor || '#e45a4f';
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2.3);
        ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = INK;
        for (const [bx, by] of [[-5, -4], [5, -4], [-5, 4], [5, 4]]) {
          ctx.beginPath(); ctx.arc(bx, by, 2.4, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case 'wheel': {
        // Chunky rubber tire with shiny hubcap (straight from m06.jpg workbench center!)
        ctx.fillStyle = '#484543';
        ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2.5);
        // Tread highlight
        ctx.strokeStyle = '#6c6864'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 22, -2.4, -0.4); ctx.stroke();
        // Rim
        ctx.fillStyle = '#d6d2c4';
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 2);
        // Hub cap
        ctx.fillStyle = '#9aa2a6';
        ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill(); inkOutline(ctx, 1.5);
        break;
      }
    }
    ctx.restore();
  }

  M06.art = {
    INK,
    INK_SOFT,
    OVERSCAN_X,
    OVERSCAN_Y,
    FULL_W,
    FULL_H,
    roundRect,
    inkOutline,
    washBlob,
    drawWoodPlank,
    drawGear,
    drawPatchSwatch,
    drawGlassButtonJar,
    drawThreadSpool,
    drawTinyStar,
    drawTinyHeart,
    createPaperPattern,
    buildBackdropCache,
    drawWindowScene,
    drawShopBell,
    drawLightingAndAtmosphere,
    drawOwl,
    drawCustomer,
    drawBasketTeddy,
    drawTool,
  };
})();

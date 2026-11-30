window.HoshiBeach = window.HoshiBeach || {};

(function (HB) {
  'use strict';

  // Generate tileable cold-press watercolor paper grain texture
  HB.createPaperPattern = function (ctx) {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    const img = g.createImageData(size, size);
    const d = img.data;
    const rand = HB.mulberry32(8082026);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        // Soft cold-press paper tooth: combine fine grain + subtle cross-fiber waves
        const fine = (rand() - 0.5) * 34;
        const fiber = Math.sin(x * 0.24 + y * 0.05) * 7 + Math.cos(y * 0.21 - x * 0.04) * 7;
        const blotch = Math.sin(x * 0.049) * Math.cos(y * 0.049) * 10;
        const v = HB.clamp(228 + fine + fiber + blotch, 185, 255);
        d[idx] = v;
        d[idx + 1] = HB.clamp(v - 3, 180, 252);
        d[idx + 2] = HB.clamp(v - 9, 172, 248);
        d[idx + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return ctx.createPattern(c, 'repeat');
  };

  // Helper: paint soft watercolor pigment bloom
  function paintWash(g, x, y, rx, ry, colorStops, rot) {
    g.save();
    g.translate(x, y);
    if (rot) g.rotate(rot);
    g.scale(1, ry / Math.max(1, rx));
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    for (let i = 0; i < colorStops.length; i++) {
      grad.addColorStop(colorStops[i][0], colorStops[i][1]);
    }
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, rx, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  // Pre-bake rich watercolor sky, painted clouds, distant coastal hills, calm horizon sea, and base dry beach
  HB.bakeBackground = function (w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    const rand = HB.mulberry32(420808);

    // 1. Deep Watercolor Night Sky Wash (rich velvety indigo -> cobalt -> moonlit horizon like assets/m08.jpg)
    const skyGrad = g.createLinearGradient(0, 0, w * 0.25, h * 0.48);
    skyGrad.addColorStop(0.0, '#0a183d');
    skyGrad.addColorStop(0.28, '#16336d');
    skyGrad.addColorStop(0.62, '#2d5391');
    skyGrad.addColorStop(1.0, '#577db3');
    g.fillStyle = skyGrad;
    g.fillRect(0, 0, w, h * 0.56);

    // Organic wet-on-wet sky pigment blooms & watercolor granulation
    for (let i = 0; i < 36; i++) {
      const bx = rand() * w;
      const by = rand() * h * 0.42;
      const br = (0.06 + rand() * 0.16) * w;
      const dark = rand() < 0.52;
      paintWash(g, bx, by, br, br * (0.5 + rand() * 0.5), [
        [0, dark ? 'rgba(9, 22, 58, 0.26)' : 'rgba(128, 168, 224, 0.18)'],
        [0.62, dark ? 'rgba(16, 38, 86, 0.10)' : 'rgba(96, 138, 198, 0.08)'],
        [1, 'rgba(0,0,0,0)']
      ], (rand() - 0.5) * 0.9);
    }

    // Soft moonlit atmospheric glow in upper-right sky
    const moonX = w * 0.785;
    const moonY = h * 0.128;
    paintWash(g, moonX, moonY, w * 0.30, w * 0.25, [
      [0, 'rgba(255, 246, 206, 0.38)'],
      [0.34, 'rgba(192, 214, 244, 0.22)'],
      [0.70, 'rgba(112, 152, 210, 0.10)'],
      [1, 'rgba(0,0,0,0)']
    ]);

    // 2. Painterly Billowy Watercolor Clouds around moon & horizon (matching assets/m08.jpg sky depth!)
    const cloudClusters = [
      { cx: 0.62, cy: 0.20, rx: 0.15, ry: 0.065, lit: 0.72 },
      { cx: 0.87, cy: 0.23, rx: 0.16, ry: 0.075, lit: 0.82 },
      { cx: 0.75, cy: 0.27, rx: 0.19, ry: 0.070, lit: 0.66 },
      { cx: 0.50, cy: 0.29, rx: 0.16, ry: 0.055, lit: 0.44 },
      { cx: 0.20, cy: 0.22, rx: 0.18, ry: 0.065, lit: 0.28 },
      { cx: 0.94, cy: 0.14, rx: 0.12, ry: 0.060, lit: 0.52 },
      { cx: 0.36, cy: 0.31, rx: 0.14, ry: 0.050, lit: 0.35 }
    ];
    cloudClusters.forEach(function (cl) {
      for (let k = 0; k < 10; k++) {
        const px = (cl.cx + (rand() - 0.5) * cl.rx * 1.4) * w;
        const py = (cl.cy + (rand() - 0.5) * cl.ry * 1.1) * h;
        const r = (0.026 + rand() * 0.052) * w;
        paintWash(g, px, py, r, r * (0.55 + rand() * 0.34), [
          [0, 'rgba(174, 196, 230, ' + (0.15 + cl.lit * 0.16).toFixed(2) + ')'],
          [0.55, 'rgba(96, 128, 178, 0.14)'],
          [1, 'rgba(42, 68, 116, 0)']
        ]);
      }
      // Subtle moonlit silver-cream cloud rim puff nearest the moon
      if (cl.lit > 0.55) {
        paintWash(g, cl.cx * w, (cl.cy - 0.015) * h, cl.rx * 0.55 * w, cl.ry * 0.48 * h, [
          [0, 'rgba(248, 242, 224, 0.18)'],
          [1, 'rgba(248, 242, 224, 0)']
        ]);
      }
    });

    // Dense Milky-Way Starfield Sprinkle (480 crisp pinpoint stars like assets/m08.jpg!)
    for (let i = 0; i < 480; i++) {
      const sx = rand() * w;
      const sy = rand() * h * 0.385;
      const sr = 0.4 + rand() * 1.25;
      const tone = rand();
      g.fillStyle = tone < 0.28
        ? 'rgba(255, 244, 200, ' + (0.30 + rand() * 0.62).toFixed(2) + ')'
        : tone < 0.42
          ? 'rgba(182, 236, 255, ' + (0.28 + rand() * 0.58).toFixed(2) + ')'
          : 'rgba(232, 244, 255, ' + (0.24 + rand() * 0.65).toFixed(2) + ')';
      g.beginPath();
      g.arc(sx, sy, sr, 0, Math.PI * 2);
      g.fill();
    }

    // 3. Distant Calm Moonlit Ocean on the right half (y ~ 0.38 to 0.54)
    const horizonY = h * 0.382;
    const seaGrad = g.createLinearGradient(0, horizonY, 0, h * 0.58);
    seaGrad.addColorStop(0.0, '#2a4d7d');
    seaGrad.addColorStop(0.28, '#376792');
    seaGrad.addColorStop(0.70, '#24527a');
    seaGrad.addColorStop(1.0, '#1c4266');
    g.fillStyle = seaGrad;
    g.fillRect(w * 0.34, horizonY, w * 0.66, h * 0.22);

    // Watercolor horizontal sea ripples
    for (let i = 0; i < 65; i++) {
      const rx = w * (0.38 + rand() * 0.62);
      const ry = horizonY + rand() * h * 0.14;
      const rw = w * (0.025 + rand() * 0.085);
      const nearMoon = Math.max(0, 1 - Math.abs(rx / w - 0.78) * 3.8);
      g.fillStyle = nearMoon > 0.25 && rand() < 0.55
        ? 'rgba(232, 240, 248, ' + (0.12 + nearMoon * 0.22).toFixed(2) + ')'
        : 'rgba(20, 46, 78, ' + (0.12 + rand() * 0.14).toFixed(2) + ')';
      g.beginPath();
      g.ellipse(rx, ry, rw * 0.5, 1.2 + rand() * 1.8, 0, 0, Math.PI * 2);
      g.fill();
    }

    // Soft horizon mist line
    const mistGrad = g.createLinearGradient(0, horizonY - 6, 0, horizonY + 10);
    mistGrad.addColorStop(0, 'rgba(130, 166, 206, 0)');
    mistGrad.addColorStop(0.5, 'rgba(170, 202, 232, 0.36)');
    mistGrad.addColorStop(1, 'rgba(72, 112, 152, 0)');
    g.fillStyle = mistGrad;
    g.fillRect(w * 0.42, horizonY - 6, w * 0.58, 16);

    // 4. Left Coastal Dunes & Rolling Hills Silhouette (gracefully tapering into the sea horizon — zero hard vertical edge!)
    // Far misty blue-teal headland
    g.beginPath();
    g.moveTo(0, h * 0.24);
    g.bezierCurveTo(w * 0.08, h * 0.23, w * 0.14, h * 0.32, w * 0.21, h * 0.285);
    g.bezierCurveTo(w * 0.27, h * 0.26, w * 0.32, h * 0.34, w * 0.38, h * 0.332);
    g.bezierCurveTo(w * 0.43, h * 0.328, w * 0.48, h * 0.376, w * 0.555, horizonY + 2);
    g.lineTo(w * 0.555, h * 0.45);
    g.lineTo(0, h * 0.45);
    g.closePath();
    const farHillGrad = g.createLinearGradient(0, h * 0.22, 0, h * 0.43);
    farHillGrad.addColorStop(0, '#1a3654');
    farHillGrad.addColorStop(0.55, '#17314a');
    farHillGrad.addColorStop(1, '#204258');
    g.fillStyle = farHillGrad;
    g.fill();

    // Near lush coastal dune bank tapering seamlessly to zero into the beach horizon (zero vertical step!)
    g.beginPath();
    g.moveTo(0, h * 0.205);
    g.bezierCurveTo(w * 0.045, h * 0.21, w * 0.085, h * 0.268, w * 0.135, h * 0.295);
    g.bezierCurveTo(w * 0.19, h * 0.326, w * 0.27, h * 0.352, w * 0.37, h * 0.382);
    g.bezierCurveTo(w * 0.44, h * 0.402, w * 0.50, h * 0.410, w * 0.56, h * HB.beachTopY(0.56) + 2);
    g.lineTo(0, h * 0.47);
    g.closePath();
    const nearHillGrad = g.createLinearGradient(0, h * 0.20, 0, h * 0.44);
    nearHillGrad.addColorStop(0, '#132a3e');
    nearHillGrad.addColorStop(0.6, '#1f404e');
    nearHillGrad.addColorStop(1, '#315258');
    g.fillStyle = nearHillGrad;
    g.fill();

    // Painterly dark foliage shrub clusters along the left coastal bank (matching assets/m08.jpg!)
    const shrubs = [
      { cx: 0.03, cy: 0.24, r: 0.048 },
      { cx: 0.08, cy: 0.285, r: 0.042 },
      { cx: 0.145, cy: 0.325, r: 0.036 },
      { cx: 0.22, cy: 0.345, r: 0.032 },
      { cx: 0.295, cy: 0.370, r: 0.028 },
      { cx: 0.365, cy: 0.385, r: 0.022 }
    ];
    shrubs.forEach(function (sh) {
      for (let k = 0; k < 5; k++) {
        const sx = (sh.cx + (rand() - 0.5) * sh.r * 1.4) * w;
        const sy = (sh.cy + (rand() - 0.5) * sh.r * 0.8) * h;
        const sr = sh.r * (0.45 + rand() * 0.55) * w;
        paintWash(g, sx, sy, sr, sr * 0.62, [
          [0, 'rgba(18, 42, 54, 0.72)'],
          [0.7, 'rgba(26, 56, 66, 0.38)'],
          [1, 'rgba(26, 56, 66, 0)']
        ]);
      }
    });

    // Delicate ink contour on coastal ridge
    g.strokeStyle = 'rgba(18, 30, 46, 0.55)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(0, h * 0.205);
    g.bezierCurveTo(w * 0.045, h * 0.21, w * 0.085, h * 0.268, w * 0.135, h * 0.295);
    g.bezierCurveTo(w * 0.19, h * 0.326, w * 0.27, h * 0.352, w * 0.37, h * 0.382);
    g.bezierCurveTo(w * 0.44, h * 0.402, w * 0.50, h * 0.410, w * 0.56, h * HB.beachTopY(0.56) + 2);
    g.stroke();

    // 5. Diagonal Sandy Beach Base (dry warm watercolor sand from beachTopY down to bottom)
    g.beginPath();
    g.moveTo(0, h * HB.beachTopY(0));
    for (let i = 1; i <= 48; i++) {
      const nx = i / 48;
      g.lineTo(nx * w, h * HB.beachTopY(nx));
    }
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.closePath();

    const sandGrad = g.createLinearGradient(w * 0.25, h * 0.38, w * 0.72, h * 0.96);
    sandGrad.addColorStop(0.0, '#9e9285');
    sandGrad.addColorStop(0.22, '#c5b197');
    sandGrad.addColorStop(0.52, '#d8c3a5');
    sandGrad.addColorStop(0.76, '#b89f83');
    sandGrad.addColorStop(1.0, '#8d7a69');
    g.fillStyle = sandGrad;
    g.fill();

    // Watercolor sand mottling washes (warm ochre, cool moonlight shadow, soft beige)
    g.save();
    g.clip();
    for (let i = 0; i < 48; i++) {
      const sx = rand() * w;
      const sy = h * (0.38 + rand() * 0.60);
      const sr = (0.04 + rand() * 0.11) * w;
      const warm = rand() < 0.55;
      paintWash(g, sx, sy, sr, sr * 0.42, [
        [0, warm ? 'rgba(218, 184, 138, 0.16)' : 'rgba(98, 108, 132, 0.15)'],
        [1, 'rgba(0,0,0,0)']
      ], 0.24 + (rand() - 0.5) * 0.25);
    }

    // Subtle fine sand grain texture speckles
    for (let i = 0; i < 1400; i++) {
      const gx = rand() * w;
      const gy = h * (0.37 + rand() * 0.63);
      const r = 0.5 + rand() * 1.4;
      const tone = rand();
      g.fillStyle = tone < 0.42
        ? 'rgba(88, 72, 56, 0.22)'
        : tone < 0.78
          ? 'rgba(248, 236, 212, 0.24)'
          : 'rgba(138, 166, 198, 0.18)';
      g.beginPath();
      g.arc(gx, gy, r, 0, Math.PI * 2);
      g.fill();
    }

    // Small resting coastal pebbles, tiny resting shells & mossy stones along the shelf (corner-to-corner richness!)
    for (let i = 0; i < 46; i++) {
      const t = 0.04 + rand() * 0.92;
      const px = t * w;
      const py = (HB.beachTopY(t) + 0.045 + rand() * 0.18) * h;
      const prx = (2.2 + rand() * 5.6) * (w / 1200);
      const pry = prx * (0.50 + rand() * 0.28);
      g.save();
      g.translate(px, py);
      g.rotate((rand() - 0.5) * 0.6);
      g.fillStyle = 'rgba(30, 34, 48, 0.24)';
      g.beginPath();
      g.ellipse(1.4, 2.2, prx, pry, 0, 0, Math.PI * 2);
      g.fill();
      const tone = rand();
      g.fillStyle = tone < 0.38 ? '#877d74' : tone < 0.72 ? '#b4a594' : '#c8b4a0';
      g.beginPath();
      g.ellipse(0, 0, prx, pry, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(36, 41, 56, 0.45)';
      g.lineWidth = 0.9;
      g.stroke();
      g.restore();
    }

    // Small decorative coastal scallop shells & weathered twigs nestled in the corners (matching assets/m08.jpg!)
    const decoShells = [
      { nx: 0.08, ny: 0.46, r: 7.2, rot: -0.35, idx: 1 },
      { nx: 0.18, ny: 0.51, r: 6.5, rot: 0.25, idx: 0 },
      { nx: 0.35, ny: 0.56, r: 6.2, rot: -0.2, idx: 1 },
      { nx: 0.49, ny: 0.62, r: 6.6, rot: 0.3, idx: 0 },
      { nx: 0.75, ny: 0.71, r: 7.5, rot: -0.25, idx: 1 },
      { nx: 0.92, ny: 0.67, r: 8.2, rot: 0.18, idx: 1 }
    ];
    decoShells.forEach(function (ds) {
      g.save();
      g.globalAlpha = 0.85;
      HB.drawTreasure(g, HB.TREASURE_TYPES[ds.idx], ds.nx * w, ds.ny * h, ds.r * (w / 1200), ds.rot);
      g.restore();
    });
    g.restore();

    // Soft shoreline seam between distant sea and right sandy bank
    g.save();
    g.strokeStyle = 'rgba(232, 245, 255, 0.48)';
    g.lineWidth = 2.2;
    g.beginPath();
    for (let i = 24; i <= 48; i++) {
      const nx = i / 48;
      const x = nx * w;
      const y = h * HB.beachTopY(nx);
      if (i === 24) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
    g.restore();

    return c;
  };

  // Draw a soft rounded 5-pointed star-sand crystal (iconic glowing stars in assets/m08.jpg)
  HB.drawStarSandShape = function (g, x, y, outerR, rot) {
    const innerR = outerR * 0.48;
    const pts = 5;
    g.save();
    g.translate(x, y);
    g.rotate(rot || 0);
    g.beginPath();
    for (let i = 0; i < pts * 2; i++) {
      const r = (i % 2 === 0) ? outerR : innerR;
      const a = (i * Math.PI) / pts - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
    g.restore();
  };

  // Draw the classic storybook apothecary glass bottle silhouette path
  // Origin (0, 0) is bottom-center of the bottle; width = bw, total glass height = bh
  HB.traceBottleBodyPath = function (g, bw, bh, shape) {
    const hw = bw * 0.5;
    const neckHw = bw * (shape ? shape.neckW : 0.34) * 0.5;
    const shoulderY = -bh * (1 - (shape ? shape.shoulderY : 0.27));
    const neckBotY = -bh * 0.82;
    const neckTopY = -bh * 0.97;
    const bulge = bw * (shape ? shape.bulge : 0.02);

    g.beginPath();
    // Bottom curve
    g.moveTo(-hw * 0.88, -bh * 0.015);
    g.quadraticCurveTo(0, bh * 0.055, hw * 0.88, -bh * 0.015);
    // Right rounded corner & body wall
    g.quadraticCurveTo(hw + bulge, -bh * 0.05, hw + bulge, -bh * 0.14);
    g.bezierCurveTo(hw + bulge * 1.1, -bh * 0.42, hw + bulge * 0.4, shoulderY + bh * 0.12, hw * 0.94, shoulderY);
    // Right rounded shoulder to neck
    g.bezierCurveTo(hw * 0.86, shoulderY - bh * 0.10, neckHw * 1.25, neckBotY + bh * 0.05, neckHw, neckBotY);
    // Right neck up to flared lip
    g.lineTo(neckHw * 1.04, neckTopY);
    g.quadraticCurveTo(neckHw * 1.38, neckTopY - bh * 0.015, neckHw * 1.26, neckTopY - bh * 0.042);
    // Top glass rim
    g.quadraticCurveTo(0, neckTopY - bh * 0.024, -neckHw * 1.26, neckTopY - bh * 0.042);
    // Left flared lip down neck
    g.quadraticCurveTo(-neckHw * 1.38, neckTopY - bh * 0.015, -neckHw * 1.04, neckTopY);
    g.lineTo(-neckHw, neckBotY);
    // Left rounded shoulder
    g.bezierCurveTo(-neckHw * 1.25, neckBotY + bh * 0.05, -hw * 0.86, shoulderY - bh * 0.10, -hw * 0.94, shoulderY);
    // Left body wall down to base
    g.bezierCurveTo(-hw - bulge * 0.4, shoulderY + bh * 0.12, -hw - bulge * 1.1, -bh * 0.42, -hw - bulge, -bh * 0.14);
    g.quadraticCurveTo(-hw - bulge, -bh * 0.05, -hw * 0.88, -bh * 0.015);
    g.closePath();
  };

  // Inner glass chamber path for clipping sand strata cleanly inside bottle walls
  HB.traceBottleInnerPath = function (g, bw, bh, shape) {
    const pad = bw * 0.075;
    const iw = bw - pad * 2;
    const hw = iw * 0.5;
    const shoulderY = -bh * (1 - (shape ? shape.shoulderY : 0.27)) + bh * 0.02;
    const neckHw = bw * (shape ? shape.neckW : 0.34) * 0.38;
    const neckBotY = -bh * 0.81;
    const bulge = bw * (shape ? shape.bulge : 0.02) * 0.85;

    g.beginPath();
    g.moveTo(-hw * 0.88, -bh * 0.045);
    g.quadraticCurveTo(0, bh * 0.012, hw * 0.88, -bh * 0.045);
    g.quadraticCurveTo(hw + bulge, -bh * 0.075, hw + bulge, -bh * 0.15);
    g.bezierCurveTo(hw + bulge, -bh * 0.42, hw + bulge * 0.3, shoulderY + bh * 0.10, hw * 0.92, shoulderY);
    g.bezierCurveTo(hw * 0.82, shoulderY - bh * 0.09, neckHw * 1.2, neckBotY + bh * 0.04, neckHw, neckBotY);
    g.lineTo(-neckHw, neckBotY);
    g.bezierCurveTo(-neckHw * 1.2, neckBotY + bh * 0.04, -hw * 0.82, shoulderY - bh * 0.09, -hw * 0.92, shoulderY);
    g.bezierCurveTo(-hw - bulge * 0.3, shoulderY + bh * 0.10, -hw - bulge, -bh * 0.42, -hw - bulge, -bh * 0.15);
    g.quadraticCurveTo(-hw - bulge, -bh * 0.075, -hw * 0.88, -bh * 0.045);
    g.closePath();
  };

  // Draw a cute hand-painted beach treasure (scallop shell, spiral conch, star-gem, moon pearl)
  HB.drawTreasure = function (g, type, x, y, r, rot) {
    g.save();
    g.translate(x, y);
    if (rot) g.rotate(rot);

    if (type.kind === 'scallop') {
      // Fan-shaped ribbed scallop shell
      g.beginPath();
      g.moveTo(0, r * 0.65);
      g.quadraticCurveTo(-r * 0.95, r * 0.25, -r * 0.92, -r * 0.35);
      g.quadraticCurveTo(-r * 0.45, -r * 0.98, 0, -r * 0.88);
      g.quadraticCurveTo(r * 0.45, -r * 0.98, r * 0.92, -r * 0.35);
      g.quadraticCurveTo(r * 0.95, r * 0.25, 0, r * 0.65);
      g.closePath();

      const grad = g.createLinearGradient(0, -r, 0, r * 0.7);
      grad.addColorStop(0, type.fill);
      grad.addColorStop(1, type.shade);
      g.fillStyle = grad;
      g.fill();
      g.strokeStyle = HB.PALETTE.ink;
      g.lineWidth = Math.max(1.0, r * 0.11);
      g.stroke();

      // Delicate radiating shell ribs
      g.strokeStyle = type.rib;
      g.lineWidth = Math.max(0.7, r * 0.07);
      for (let a = -0.68; a <= 0.68; a += 0.34) {
        g.beginPath();
        g.moveTo(0, r * 0.55);
        g.lineTo(Math.sin(a) * r * 0.76, -Math.cos(a) * r * 0.75);
        g.stroke();
      }
    } else if (type.kind === 'conch') {
      // Cozy spiral sea-snail shell
      g.beginPath();
      g.ellipse(-r * 0.08, 0, r * 0.85, r * 0.62, -0.22, 0, Math.PI * 2);
      const grad = g.createRadialGradient(-r * 0.25, -r * 0.2, r * 0.1, 0, 0, r);
      grad.addColorStop(0, type.fill);
      grad.addColorStop(1, type.shade);
      g.fillStyle = grad;
      g.fill();
      g.strokeStyle = HB.PALETTE.ink;
      g.lineWidth = Math.max(1.0, r * 0.11);
      g.stroke();

      // Tapered spiral tip
      g.beginPath();
      g.moveTo(r * 0.45, -r * 0.4);
      g.quadraticCurveTo(r * 1.08, -r * 0.15, r * 0.82, r * 0.22);
      g.stroke();

      // Spiral swirl inside
      g.strokeStyle = type.rib;
      g.lineWidth = Math.max(0.85, r * 0.09);
      g.beginPath();
      for (let t = 0; t < 3.6; t += 0.25) {
        const sr = t * r * 0.14;
        const sx = -r * 0.15 + Math.cos(t * 2.1) * sr;
        const sy = Math.sin(t * 2.1) * sr * 0.75;
        if (t === 0) g.moveTo(sx, sy);
        else g.lineTo(sx, sy);
      }
      g.stroke();
    } else if (type.kind === 'stargem') {
      // Luminous translucent star-gem crystal
      const glow = g.createRadialGradient(0, 0, 0, 0, 0, r * 1.9);
      glow.addColorStop(0, 'rgba(155, 246, 255, 0.7)');
      glow.addColorStop(1, 'rgba(155, 246, 255, 0)');
      g.fillStyle = glow;
      g.beginPath();
      g.arc(0, 0, r * 1.9, 0, Math.PI * 2);
      g.fill();

      HB.drawStarSandShape(g, 0, 0, r * 1.05, 0);
      const grad = g.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.1, 0, 0, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.45, type.fill);
      grad.addColorStop(1, type.shade);
      g.fillStyle = grad;
      g.fill();
      g.strokeStyle = HB.PALETTE.ink;
      g.lineWidth = Math.max(0.95, r * 0.10);
      g.stroke();
    } else {
      // Iridescent moon pearl
      const glow = g.createRadialGradient(0, 0, 0, 0, 0, r * 1.7);
      glow.addColorStop(0, 'rgba(255, 250, 232, 0.65)');
      glow.addColorStop(1, 'rgba(255, 250, 232, 0)');
      g.fillStyle = glow;
      g.beginPath();
      g.arc(0, 0, r * 1.7, 0, Math.PI * 2);
      g.fill();

      const grad = g.createRadialGradient(-r * 0.28, -r * 0.3, r * 0.08, 0, 0, r * 0.82);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.55, type.fill);
      grad.addColorStop(1, type.shade);
      g.fillStyle = grad;
      g.beginPath();
      g.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = HB.PALETTE.ink;
      g.lineWidth = Math.max(0.95, r * 0.10);
      g.stroke();
    }

    g.restore();
  };
})(window.HoshiBeach);

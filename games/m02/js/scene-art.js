(function () {
  'use strict';

  const M02 = (window.M02 = window.M02 || {});

  // Shared geometric layout matching assets/m02.jpg composition (1440 x 960 logical space)
  const W = M02.LOGICAL_W;
  const H = M02.LOGICAL_H;
  const OX = M02.OVERSCAN_X;
  const OY = M02.OVERSCAN_Y;
  const FULL_W = W + OX * 2;
  const FULL_H = H + OY * 2;

  // Build 18 staggered shelf slots (9 back row + 9 front row) matching m02.jpg's iconic display!
  const shelfSlots = [];
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    shelfSlots.push({
      row: 0,
      idx: i,
      x: M02.lerp(156, 1086, t),
      y: M02.lerp(274, 198, t),
      scale: M02.lerp(0.92, 0.84, t),
    });
  }
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    shelfSlots.push({
      row: 1,
      idx: i + 9,
      x: M02.lerp(214, 1138, t),
      y: M02.lerp(308, 226, t),
      scale: M02.lerp(1.0, 0.9, t),
    });
  }

  M02.LAYOUT = {
    fullW: FULL_W,
    fullH: FULL_H,
    ox: OX,
    oy: OY,
    shelfSlots: shelfSlots,
    // Tabletop polygon (angled 3/4 rustic plank table matching m02.jpg)
    tablePoly: [
      { x: 256, y: 650 },
      { x: 924, y: 528 },
      { x: 1212, y: 696 },
      { x: 554, y: 896 },
    ],
    // Center-front work mat where the active dorodango is rolled & polished
    workSpot: { x: 698, y: 748 },
    // Interactive stations on & around the workbench
    waterBowl: { x: 454, y: 668, rx: 86, ry: 44 },
    brush: { x: 586, y: 598, r: 48 },
    cloth: { x: 576, y: 676, r: 46 },
    slipTray: { x: 546, y: 786, r: 52 },
    spoon: { x: 804, y: 778, r: 38 },
    bucket: { x: 214, y: 842, rx: 86, ry: 58 },
    wateringCan: { x: 1172, y: 446, r: 62 },
    mossTuft: { x: 1022, y: 864, r: 48 },
    micaDish: { x: 1126, y: 760, r: 42 },
    // 4 primary soil mounds on the wooden table (exact visual positions from m02.jpg!)
    mounds: [
      { id: 'cocoa', pigmentId: 'cocoa', x: 734, y: 624, rx: 80, ry: 46, h: 66, seed: 11 },
      { id: 'terracotta', pigmentId: 'terracotta', x: 886, y: 586, rx: 76, ry: 42, h: 62, seed: 23 },
      { id: 'ochre', pigmentId: 'ochre', x: 1032, y: 658, rx: 78, ry: 44, h: 62, seed: 37 },
      { id: 'cream', pigmentId: 'cream', x: 892, y: 698, rx: 72, ry: 40, h: 52, seed: 51 },
    ],
    // Interactive garden flora spots (lavender for plum tint, daisies for petal flecks, dandelions to blow)
    lavenderPatch: { x: 355, y: 465, r: 64 },
    daisyPatchRight: { x: 1326, y: 540, r: 78 },
    dandelions: [
      { x: 106, y: 752, stemX: 118, stemY: 860, r: 34 },
      { x: 232, y: 724, stemX: 222, stemY: 816, r: 28 },
    ],
    moleHome: { x: 472, y: 496 },
  };

  // --- Helper painterly drawing routines ---
  function drawWoodPlank(ctx, x1, y1, x2, y2, x3, y3, x4, y4, baseHex, darkHex, lightHex, seed) {
    const rng = M02.makeRng(seed);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.lineTo(x4, y4);
    ctx.closePath();

    const g = ctx.createLinearGradient(x1, y1, x4, y4);
    g.addColorStop(0, lightHex);
    g.addColorStop(0.55, baseHex);
    g.addColorStop(1, darkHex);
    ctx.fillStyle = g;
    ctx.fill();

    ctx.save();
    ctx.clip();
    // Subtle watercolor washes along the grain
    for (let i = 0; i < 6; i++) {
      const t = rng();
      const px = M02.lerp(x1, x2, t);
      const py = M02.lerp(y1, y2, t);
      const wg = ctx.createRadialGradient(px, py, 2, px, py, 40 + rng() * 65);
      wg.addColorStop(0, i % 2 === 0 ? 'rgba(255, 224, 170, 0.14)' : 'rgba(68, 38, 18, 0.14)');
      wg.addColorStop(1, 'rgba(68, 38, 18, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(px, py, 90, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine wood grain lines
    const grainCount = 7;
    ctx.strokeStyle = 'rgba(62, 36, 18, 0.28)';
    ctx.lineWidth = 1.1;
    for (let i = 1; i < grainCount; i++) {
      const f = i / grainCount + (rng() - 0.5) * 0.05;
      const sx = M02.lerp(x1, x4, f);
      const sy = M02.lerp(y1, y4, f);
      const ex = M02.lerp(x2, x3, f);
      const ey = M02.lerp(y2, y3, f);
      const mx = (sx + ex) * 0.5 + (rng() - 0.5) * 18;
      const my = (sy + ey) * 0.5 + (rng() - 0.5) * 7;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(mx, my, ex, ey);
      ctx.stroke();
    }

    // Occasional wood knot
    if (rng() > 0.45) {
      const kt = 0.2 + rng() * 0.6;
      const kf = 0.3 + rng() * 0.4;
      const kx = M02.lerp(M02.lerp(x1, x2, kt), M02.lerp(x4, x3, kt), kf);
      const ky = M02.lerp(M02.lerp(y1, y2, kt), M02.lerp(y4, y3, kt), kf);
      ctx.strokeStyle = 'rgba(54, 30, 14, 0.4)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 9 + rng() * 8, 3.5 + rng() * 2.5, Math.atan2(y2 - y1, x2 - x1), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Hand-drawn ink border
    ctx.strokeStyle = 'rgba(56, 36, 22, 0.85)';
    ctx.lineWidth = 2.0;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }

  function drawLavenderSpike(ctx, bx, by, h, tilt, seed) {
    const rng = M02.makeRng(seed);
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(tilt);
    ctx.strokeStyle = '#536e3b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(4, -h * 0.5, 0, -h);
    ctx.stroke();

    const buds = 7;
    for (let i = 0; i < buds; i++) {
      const t = 0.35 + (i / buds) * 0.65;
      const y = -h * t;
      const x = Math.sin(t * 2.6) * 2.5;
      const col = i % 2 === 0 ? '#9e84c6' : '#baa3dc';
      ctx.fillStyle = col;
      ctx.strokeStyle = 'rgba(56, 38, 66, 0.65)';
      ctx.lineWidth = 1;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(x + side * (4.5 - i * 0.28), y, 4.5, 3.1, side * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      if (i === buds - 1) {
        ctx.beginPath();
        ctx.ellipse(x, y - 4, 3.8, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawMushroom(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    // Ground shadow
    ctx.fillStyle = 'rgba(42, 26, 14, 0.28)';
    ctx.beginPath();
    ctx.ellipse(2, 3, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Stem
    ctx.fillStyle = '#f5ead2';
    ctx.strokeStyle = M02.INK;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-6, 2);
    ctx.quadraticCurveTo(-7, -9, -4, -15);
    ctx.lineTo(5, -15);
    ctx.quadraticCurveTo(7, -8, 6, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Red spotted cap
    const cg = ctx.createRadialGradient(-4, -22, 2, 0, -17, 17);
    cg.addColorStop(0, '#e56548');
    cg.addColorStop(1, '#b53924');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(-16, -13);
    ctx.quadraticCurveTo(-15, -30, 0, -30);
    ctx.quadraticCurveTo(16, -30, 16, -13);
    ctx.quadraticCurveTo(0, -10, -16, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cute cream dots
    ctx.fillStyle = '#fff9ea';
    for (const [dx, dy, dr] of [[-6, -21, 2.7], [5, -23, 2.3], [1, -16, 2.1], [9, -16, 1.8]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTerracottaPot(ctx, x, y, w, h) {
    ctx.save();
    ctx.translate(x, y);
    // Shadow
    ctx.fillStyle = 'rgba(45, 28, 16, 0.28)';
    ctx.beginPath();
    ctx.ellipse(4, h * 0.48, w * 0.52, h * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body
    const g = ctx.createLinearGradient(-w * 0.5, 0, w * 0.5, 0);
    g.addColorStop(0, '#d8825a');
    g.addColorStop(0.35, '#c46b44');
    g.addColorStop(1, '#8e4426');
    ctx.fillStyle = g;
    ctx.strokeStyle = M02.INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-w * 0.44, -h * 0.3);
    ctx.lineTo(w * 0.44, -h * 0.3);
    ctx.lineTo(w * 0.33, h * 0.46);
    ctx.quadraticCurveTo(0, h * 0.56, -w * 0.33, h * 0.46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Rim
    ctx.fillStyle = '#d4794f';
    ctx.beginPath();
    ctx.roundRect(-w * 0.5, -h * 0.48, w, h * 0.22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawVineCluster(ctx, x, y, count, dir, seed) {
    const rng = M02.makeRng(seed);
    ctx.save();
    ctx.strokeStyle = '#3f5f29';
    ctx.lineWidth = 2.6;
    let cx = x, cy = y;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    const pts = [{ x: cx, y: cy }];
    for (let i = 0; i < count; i++) {
      cx += dir * (16 + rng() * 22) + (rng() - 0.5) * 14;
      cy += 18 + rng() * 22;
      pts.push({ x: cx, y: cy });
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();

    // Lush layered leaves (shadow back leaves + sunlit bright top leaves)
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const baseA = dir > 0 ? -0.35 + rng() * 1.15 : Math.PI - 0.8 + rng() * 1.15;
      // Back dark leaf for rich depth
      M02.drawLeaf(ctx, p.x - 4, p.y - 2, 34 + rng() * 24, 15 + rng() * 8, baseA + 0.55, '#3b5c26', '#678c3c');
      // Main lush mid-tone leaf
      M02.drawLeaf(ctx, p.x, p.y, 32 + rng() * 24, 14 + rng() * 7, baseA, '#588234', '#a7ca60');
      // Sunlit accent leaf
      if (rng() > 0.22) {
        M02.drawLeaf(ctx, p.x + 2, p.y + 3, 24 + rng() * 20, 11 + rng() * 6, baseA - 1.05, '#729b42', '#c8dc72');
      }
    }
    ctx.restore();
  }

  function drawBushCluster(ctx, cx, cy, rx, ry, seed) {
    const rng = M02.makeRng(seed);
    ctx.save();
    for (let i = 0; i < 16; i++) {
      const a = rng() * Math.PI * 2;
      const d = Math.sqrt(rng());
      const px = cx + Math.cos(a) * rx * d;
      const py = cy + Math.sin(a) * ry * d;
      const r = 14 + rng() * 22;
      const isTop = py < cy;
      ctx.fillStyle = isTop
        ? (i % 2 === 0 ? '#7fa348' : '#96b858')
        : (i % 2 === 0 ? '#4e7130' : '#5e8439');
      ctx.strokeStyle = 'rgba(46, 36, 22, 0.42)';
      ctx.lineWidth = 1.2;
      M02.traceOrganicBlob(ctx, px, py, r, r * 0.82, seed + i * 7, 0.14, 12);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Bake all static painterly layers once at startup for crisp 60fps on iPad Pro!
  M02.createSceneArt = function () {
    const bgCanvas = document.createElement('canvas');
    bgCanvas.width = FULL_W;
    bgCanvas.height = FULL_H;
    const bg = bgCanvas.getContext('2d');
    bg.translate(OX, OY);

    // 1. RIGHT-SIDE SUNLIT GARDEN SKY & DISTANT MEADOW (matches upper-right of m02.jpg!)
    const skyGrad = bg.createLinearGradient(980, -OY, 1520, 460);
    skyGrad.addColorStop(0, '#c7e5ee');
    skyGrad.addColorStop(0.42, '#edf5df');
    skyGrad.addColorStop(0.78, '#fdf3c7');
    skyGrad.addColorStop(1, '#e0df9c');
    bg.fillStyle = skyGrad;
    bg.fillRect(-OX, -OY, FULL_W, 560 + OY);

    // Soft sunlit glow orb in upper-right meadow
    const sunOrb = bg.createRadialGradient(1320, 130, 12, 1320, 130, 320);
    sunOrb.addColorStop(0, 'rgba(255, 252, 224, 0.92)');
    sunOrb.addColorStop(0.45, 'rgba(255, 245, 194, 0.42)');
    sunOrb.addColorStop(1, 'rgba(255, 245, 194, 0)');
    bg.fillStyle = sunOrb;
    bg.fillRect(920, -OY, 720, 520 + OY);

    // Soft watercolor distant foliage puffs in the sunlit garden right
    const distRng = M02.makeRng(402);
    for (let i = 0; i < 22; i++) {
      const fx = 1040 + distRng() * 540;
      const fy = 40 + distRng() * 290;
      const fr = 40 + distRng() * 75;
      const g = bg.createRadialGradient(fx, fy, 4, fx, fy, fr);
      const col = i % 3 === 0 ? 'rgba(174, 206, 124, 0.45)' : i % 3 === 1 ? 'rgba(208, 222, 140, 0.38)' : 'rgba(136, 174, 98, 0.35)';
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(174, 206, 124, 0)');
      bg.fillStyle = g;
      bg.beginPath();
      bg.arc(fx, fy, fr, 0, Math.PI * 2);
      bg.fill();
    }

    // Far-right warm tree trunk & branches (as in m02.jpg upper-right!)
    bg.save();
    const trunkG = bg.createLinearGradient(1375, 0, 1455, 0);
    trunkG.addColorStop(0, '#c29064');
    trunkG.addColorStop(0.55, '#9d6c45');
    trunkG.addColorStop(1, '#714a2c');
    bg.fillStyle = trunkG;
    bg.strokeStyle = M02.INK;
    bg.lineWidth = 2.2;
    bg.beginPath();
    bg.moveTo(1365, -OY);
    bg.quadraticCurveTo(1388, 120, 1412, 355);
    bg.lineTo(1485, 360);
    bg.quadraticCurveTo(1445, 130, 1452, -OY);
    bg.closePath();
    bg.fill();
    bg.stroke();
    bg.restore();

    // 2. GARDEN GROUND: Lush grass mid-band blending into warm dappled sandy courtyard!
    const groundGrad = bg.createLinearGradient(0, 310, 0, H + OY);
    groundGrad.addColorStop(0, '#80a14e');
    groundGrad.addColorStop(0.24, '#9ab35d');
    groundGrad.addColorStop(0.48, '#d4bc84');
    groundGrad.addColorStop(0.75, '#e7cea0');
    groundGrad.addColorStop(1, '#d3b27e');
    bg.fillStyle = groundGrad;
    bg.fillRect(-OX, 310, FULL_W, H + OY - 310);

    // Warm sunlit patches & soft leafy ground shadows on the sandy earth
    const gRng = M02.makeRng(909);
    for (let i = 0; i < 36; i++) {
      const gx = -80 + gRng() * (W + 160);
      const gy = 390 + gRng() * (H - 320);
      const rx = 55 + gRng() * 140;
      const ry = 22 + gRng() * 55;
      const isSun = gy > 540 && gRng() > 0.35;
      const gg = bg.createRadialGradient(gx, gy, 5, gx, gy, rx);
      if (isSun) {
        gg.addColorStop(0, 'rgba(255, 241, 192, 0.42)');
        gg.addColorStop(1, 'rgba(255, 241, 192, 0)');
      } else {
        gg.addColorStop(0, 'rgba(104, 124, 58, 0.25)');
        gg.addColorStop(1, 'rgba(104, 124, 58, 0)');
      }
      bg.save();
      bg.translate(gx, gy);
      bg.scale(1, ry / rx);
      bg.fillStyle = gg;
      bg.beginPath();
      bg.arc(0, 0, rx, 0, Math.PI * 2);
      bg.fill();
      bg.restore();
    }

    // 3. RIGHT-SIDE LOW WOODEN PICKET FENCE (matching m02.jpg!)
    bg.save();
    // Crossbars
    drawWoodPlank(bg, 1052, 286, 1540, 396, 1540, 418, 1052, 306, '#b58457', '#865b36', '#d6a575', 701);
    drawWoodPlank(bg, 1052, 344, 1540, 458, 1540, 478, 1052, 364, '#a6764c', '#794f2d', '#c69566', 702);
    // Vertical picket posts
    for (let i = 0; i < 6; i++) {
      const px = 1074 + i * 74;
      const py = 250 + i * 20;
      drawWoodPlank(bg, px, py, px + 34, py + 7, px + 34, py + 158, px, py + 152, '#be8c5e', '#865a34', '#ddae7d', 710 + i);
    }
    bg.restore();

    // 4. BACK WEATHERED WOODEN SLAT WALL (Iconic warm wooden backdrop from m02.jpg!)
    // Rich leafy garden greenery behind the far-left post so no bare sky strip shows on the left
    drawBushCluster(bg, -20, 120, 120, 210, 181);
    drawBushCluster(bg, 10, 310, 95, 160, 182);

    bg.save();
    // Dark recessed shadow behind slats
    bg.fillStyle = '#4c301c';
    bg.fillRect(58, -OY, 1002, 418 + OY);

    // 7 horizontal planks
    const plankColors = [
      ['#a87449', '#7f522e', '#c69161'],
      ['#b68052', '#895b35', '#d39e6d'],
      ['#9f6d43', '#754b29', '#be895b'],
      ['#b07b4f', '#835631', '#cc9869'],
      ['#9c6a41', '#724928', '#b98558'],
      ['#a9754a', '#7d522f', '#c59061'],
      ['#96643d', '#6d4525', '#b37e52'],
    ];
    for (let i = 0; i < 7; i++) {
      const yTop = -85 + i * 68;
      const c = plankColors[i];
      drawWoodPlank(bg, 72, yTop, 1044, yTop - 16, 1044, yTop + 47, 72, yTop + 63, c[0], c[1], c[2], 120 + i);
    }
    // Left & right sturdy vertical corner posts
    drawWoodPlank(bg, 38, -OY, 96, -OY, 96, 468, 38, 468, '#97653e', '#6a4224', '#b58054', 150);
    drawWoodPlank(bg, 1018, -OY, 1068, -OY, 1068, 398, 1018, 398, '#ae794c', '#7c502d', '#d39d6c', 151);

    // Soft feathered dappled sunlight across wooden wall
    bg.save();
    bg.beginPath();
    bg.rect(40, -OY, 1030, 420 + OY);
    bg.clip();
    const beamG = bg.createLinearGradient(420, 60, 880, 220);
    beamG.addColorStop(0, 'rgba(255, 240, 180, 0)');
    beamG.addColorStop(0.35, 'rgba(255, 238, 174, 0.22)');
    beamG.addColorStop(0.55, 'rgba(255, 242, 188, 0.30)');
    beamG.addColorStop(0.8, 'rgba(255, 236, 168, 0.14)');
    beamG.addColorStop(1, 'rgba(255, 236, 168, 0)');
    bg.fillStyle = beamG;
    bg.fillRect(40, -OY, 1030, 420 + OY);
    bg.restore();
    bg.restore();

    // Lush storybook foliage & vines draping across top-left, upper wall & right canopy (matching m02.jpg!)
    drawBushCluster(bg, 45, 28, 150, 95, 211);
    drawBushCluster(bg, 260, -15, 165, 70, 212);
    drawBushCluster(bg, 1340, -5, 190, 95, 213);
    drawVineCluster(bg, 18, -20, 9, 0.55, 201);
    drawVineCluster(bg, 165, -25, 8, 1.25, 202);
    drawVineCluster(bg, 380, -30, 6, 0.85, 203);
    drawVineCluster(bg, 995, -20, 8, -0.45, 204);
    drawVineCluster(bg, 1420, -25, 8, -1.5, 205);
    drawVineCluster(bg, 1275, -35, 6, -1.0, 206);
    drawVineCluster(bg, 42, 110, 7, 0.28, 207);

    // 5. RUSTIC WOODEN DISPLAY SHELF (gently sloping upward left-to-right just like m02.jpg!)
    // Support legs & shadowed underside first
    bg.fillStyle = 'rgba(42, 26, 14, 0.34)';
    bg.beginPath();
    bg.moveTo(118, 410);
    bg.lineTo(1196, 300);
    bg.lineTo(1224, 345);
    bg.lineTo(148, 468);
    bg.closePath();
    bg.fill();

    // Left & right thick shelf support legs/brackets
    drawWoodPlank(bg, 198, 404, 244, 398, 246, 514, 200, 518, '#8a5c37', '#5d3b20', '#a9774d', 301);
    drawWoodPlank(bg, 1100, 294, 1144, 288, 1144, 416, 1100, 420, '#8c5e38', '#5f3c21', '#ab794f', 302);
    // Angled brace
    drawWoodPlank(bg, 244, 444, 326, 392, 340, 408, 244, 474, '#7d522f', '#56351c', '#9c6c45', 303);

    // Top plank surface of shelf
    drawWoodPlank(bg, 72, 316, 1152, 224, 1218, 266, 174, 388, '#c59262', '#9d6d43', '#e0b181', 310);
    // Thick front lip of shelf
    drawWoodPlank(bg, 174, 388, 1218, 266, 1218, 294, 174, 418, '#9b6b42', '#6e4727', '#ba8658', 311);
    // Thick left end-grain of shelf
    drawWoodPlank(bg, 72, 316, 174, 388, 174, 418, 72, 342, '#825532', '#5b391e', '#9c6c46', 312);

    // 6. MIDGROUND GARDEN BORDER UNDER SHELF (lush foliage beds, flowers, mushrooms, pots!)
    // Rich leafy garden bush beds framing under-shelf left, right-mid & far-right (matching m02.jpg!)
    drawBushCluster(bg, 75, 485, 140, 90, 501);
    drawBushCluster(bg, 315, 492, 130, 62, 502);
    drawBushCluster(bg, 945, 425, 115, 55, 503);
    drawBushCluster(bg, 1355, 515, 145, 95, 504);

    // Lush grass tufts behind flowers
    const grassRng = M02.makeRng(512);
    for (let i = 0; i < 120; i++) {
      const gx = -40 + grassRng() * (W + 80);
      const gy = 385 + grassRng() * 205;
      if (gx > 475 && gx < 840 && gy > 465) continue; // keep cozy stage for mole & table
      const gh = 18 + grassRng() * 34;
      bg.strokeStyle = grassRng() > 0.5 ? '#557b31' : '#7ba044';
      bg.lineWidth = 2.5;
      bg.lineCap = 'round';
      bg.beginPath();
      bg.moveTo(gx, gy);
      bg.quadraticCurveTo(gx + (grassRng() - 0.5) * 16, gy - gh * 0.6, gx + (grassRng() - 0.5) * 24, gy - gh);
      bg.stroke();
    }

    // Left potted plant + lush overflowing greenery & daisies!
    drawTerracottaPot(bg, 56, 654, 114, 108);
    for (let i = 0; i < 9; i++) {
      M02.drawLeaf(bg, 56, 608, 42 + (i % 3) * 14, 14, -Math.PI * 0.92 + i * 0.24, '#4e752f', '#98bd58');
    }
    M02.drawDaisy(bg, 34, 588, 16, '#fffdf5', '#f2bc42', 0.3);
    M02.drawDaisy(bg, 76, 582, 17, '#fffdf5', '#f2bc42', 1.1);
    M02.drawDaisy(bg, 56, 606, 15, '#fffdf5', '#f2bc42', 2.0);
    drawTerracottaPot(bg, 1006, 444, 84, 72);
    // Herb leaves inside right-mid pot
    for (let i = 0; i < 8; i++) {
      M02.drawLeaf(bg, 1006, 408, 36 + (i % 3) * 10, 12, -Math.PI * 0.88 + i * 0.25, '#557d34', '#9ec25e');
    }

    // Lavender spikes (left-mid & right)
    drawLavenderSpike(bg, 26, 475, 112, -0.18, 601);
    drawLavenderSpike(bg, 68, 495, 104, -0.05, 602);
    drawLavenderSpike(bg, 108, 520, 92, 0.12, 603);
    drawLavenderSpike(bg, 328, 488, 90, -0.14, 604);
    drawLavenderSpike(bg, 358, 474, 104, 0.04, 605);
    drawLavenderSpike(bg, 392, 488, 86, 0.18, 606);
    drawLavenderSpike(bg, 1345, 290, 84, -0.12, 607);
    drawLavenderSpike(bg, 1384, 308, 76, 0.1, 608);

    // Cute red-spotted storybook mushrooms (left under shelf, just like m02.jpg!)
    drawMushroom(bg, 302, 542, 1.05);
    drawMushroom(bg, 336, 558, 0.72);
    drawMushroom(bg, 386, 548, 0.85);
    drawMushroom(bg, 956, 466, 0.65);

    // Midground white daisies & blue forget-me-nots
    const midFlowers = [
      [140, 462, 18, '#fffdf5', '#f2bc42'],
      [96, 502, 20, '#fffdf5', '#f2bc42'],
      [182, 494, 16, '#fffdf5', '#f2bc42'],
      [226, 524, 15, '#fffdf5', '#f2bc42'],
      [152, 548, 17, '#fffdf5', '#f2bc42'],
      [332, 502, 14, '#fffdf5', '#f2bc42'],
      [372, 516, 15, '#fffdf5', '#f2bc42'],
      [422, 504, 13, '#fffdf5', '#f2bc42'],
      [272, 484, 13, '#fffdf5', '#f2bc42'],
      [918, 422, 14, '#fffdf5', '#f2bc42'],
      [954, 412, 13, '#9dc9ec', '#f5d259'],
      [1066, 404, 13, '#9dc9ec', '#f5d259'],
      [1100, 392, 12, '#fffdf5', '#f2bc42'],
      [1296, 486, 17, '#fffdf5', '#f2bc42'],
      [1342, 474, 19, '#fffdf5', '#f2bc42'],
      [1386, 498, 16, '#fffdf5', '#f2bc42'],
      [1320, 534, 18, '#fffdf5', '#f2bc42'],
      [1370, 552, 15, '#fffdf5', '#f2bc42'],
      [1262, 536, 13, '#a4c8e8', '#f5d259'],
    ];
    for (let i = 0; i < midFlowers.length; i++) {
      const [fx, fy, fr, pc, cc] = midFlowers[i];
      M02.drawDaisy(bg, fx, fy, fr, pc, cc, i * 0.7);
    }

    // Small mossy stones & cozy pebbles on the sunlit sandy floor
    const pebbles = [
      [444, 544, 14, 9, '#9ba2a0'],
      [1238, 616, 18, 11, '#a8afa9'],
      [1276, 624, 12, 8, '#8d9692'],
      [884, 888, 14, 9, '#a69d8a'],
      [410, 902, 16, 10, '#a39986'],
    ];
    for (const [px, py, rx, ry, col] of pebbles) {
      bg.fillStyle = col;
      bg.strokeStyle = M02.INK_SOFT;
      bg.lineWidth = 1.5;
      bg.beginPath();
      bg.ellipse(px, py, rx, ry, -0.1, 0, Math.PI * 2);
      bg.fill();
      bg.stroke();
    }

    // Small cute clay/sponge cubes on right sandy floor (exact charming detail from m02.jpg!)
    drawClayBlock(bg, 1258, 772, 46, 30, '#e2be79', '#be954f');
    drawClayBlock(bg, 1118, 886, 52, 34, '#e7c683', '#c29954');

    // === LAYER 3: RUSTIC WOODEN WORKBENCH (separate canvas so mole stands behind it!) ===
    const tableCanvas = document.createElement('canvas');
    tableCanvas.width = FULL_W;
    tableCanvas.height = FULL_H;
    const tb = tableCanvas.getContext('2d');
    tb.translate(OX, OY);

    // Big warm cast shadow beneath the workbench on the sandy ground
    tb.save();
    tb.fillStyle = 'rgba(54, 34, 18, 0.34)';
    tb.beginPath();
    tb.moveTo(278, 790);
    tb.lineTo(568, 956);
    tb.lineTo(1188, 766);
    tb.lineTo(940, 680);
    tb.closePath();
    tb.fill();
    tb.restore();

    // 4 Sturdy wooden legs
    drawWoodPlank(tb, 294, 694, 348, 712, 348, 822, 294, 804, '#8e5f39', '#603d21', '#ab794f', 401);
    drawWoodPlank(tb, 540, 868, 608, 876, 608, 972, 540, 964, '#9a6840', '#684325', '#b88357', 402);
    drawWoodPlank(tb, 1086, 704, 1144, 686, 1144, 818, 1086, 834, '#8c5d37', '#5f3b1f', '#ab794f', 403);

    // Under-frame apron planks (left-front & right-front)
    drawWoodPlank(tb, 256, 678, 554, 922, 554, 954, 256, 708, '#95653e', '#694426', '#b17d51', 405);
    drawWoodPlank(tb, 554, 922, 1212, 722, 1212, 750, 554, 954, '#8a5c37', '#5d3a1f', '#a6744c', 406);

    // 5 Thick angled tabletop planks (going from back-left/back-right to front-left/front-right)
    const pBL = { x: 256, y: 650 };
    const pBR = { x: 924, y: 528 };
    const pFR = { x: 1212, y: 696 };
    const pFL = { x: 554, y: 896 };
    const numPlanks = 5;
    for (let i = 0; i < numPlanks; i++) {
      const t0 = i / numPlanks;
      const t1 = (i + 1) / numPlanks;
      const a = { x: M02.lerp(pBL.x, pFL.x, t0), y: M02.lerp(pBL.y, pFL.y, t0) };
      const b = { x: M02.lerp(pBR.x, pFR.x, t0), y: M02.lerp(pBR.y, pFR.y, t0) };
      const c = { x: M02.lerp(pBR.x, pFR.x, t1), y: M02.lerp(pBR.y, pFR.y, t1) };
      const d = { x: M02.lerp(pBL.x, pFL.x, t1), y: M02.lerp(pBL.y, pFL.y, t1) };
      const base = i % 2 === 0 ? '#c99b6d' : '#be8e60';
      const dark = i % 2 === 0 ? '#9c6e44' : '#91633b';
      const light = i % 2 === 0 ? '#e3bb8d' : '#d8ae80';
      drawWoodPlank(tb, a.x, a.y, b.x, b.y, c.x, c.y, d.x, d.y, base, dark, light, 420 + i);
      // Thick left front end-thickness per plank
      drawWoodPlank(tb, a.x, a.y, d.x, d.y, d.x, d.y + 26, a.x, a.y + 26, '#9f6e44', '#724a28', '#bc895b', 440 + i);
    }
    // Right-front thick edge lip of tabletop
    drawWoodPlank(tb, pFL.x, pFL.y, pFR.x, pFR.y, pFR.x, pFR.y + 26, pFL.x, pFL.y + 26, '#96663d', '#6a4424', '#b58255', 450);

    // Subtle linen craft mat at the central active workSpot (matches the flat cloth patch on m02.jpg's table!)
    const ws = M02.LAYOUT.workSpot;
    tb.save();
    tb.translate(ws.x, ws.y + 8);
    tb.rotate(-0.18);
    M02.traceOrganicBlob(tb, 0, 0, 76, 42, 88, 0.08, 22);
    const matG = tb.createLinearGradient(-70, -35, 70, 35);
    matG.addColorStop(0, '#efe1c8');
    matG.addColorStop(1, '#d2be9e');
    tb.fillStyle = matG;
    tb.fill();
    tb.strokeStyle = 'rgba(84, 58, 36, 0.65)';
    tb.lineWidth = 1.6;
    tb.stroke();
    tb.restore();

    // === LAYER 5: FOREGROUND FRAMING FLORA (far corners so gameplay stays unobstructed!) ===
    const fgCanvas = document.createElement('canvas');
    fgCanvas.width = FULL_W;
    fgCanvas.height = FULL_H;
    const fg = fgCanvas.getContext('2d');
    fg.translate(OX, OY);

    // Bottom-left lush leaves & daisies
    M02.drawLeaf(fg, -20, 880, 120, 34, -0.5, '#598237', '#94b855');
    M02.drawLeaf(fg, 10, 940, 140, 36, -0.25, '#4c712e', '#86aa49');
    M02.drawLeaf(fg, 58, 975, 115, 28, -0.78, '#668f3f', '#a6c762');
    M02.drawDaisy(fg, 44, 712, 18, '#fffdf5', '#f2bc42', 0.2);
    M02.drawDaisy(fg, 76, 650, 15, '#fffdf5', '#f2bc42', 1.1);

    // Bottom-right lush leaves, daisies & terracotta pot edge (exact framing from m02.jpg!)
    drawTerracottaPot(fg, 1412, 692, 104, 98);
    for (let i = 0; i < 6; i++) {
      M02.drawLeaf(fg, 1406, 646, 48 + (i % 2) * 14, 15, -Math.PI * 0.9 + i * 0.28, '#537b32', '#9ac05c');
    }
    M02.drawLeaf(fg, 1345, 965, 135, 34, -2.35, '#4f7631', '#8cb24e');
    M02.drawLeaf(fg, 1425, 930, 145, 36, -2.65, '#5c8438', '#9ec25d');
    M02.drawDaisy(fg, 1362, 882, 22, '#fffdf5', '#f2bc42', 0.4);
    M02.drawDaisy(fg, 1416, 842, 19, '#fffdf5', '#f2bc42', 1.2);
    M02.drawDaisy(fg, 1236, 922, 14, '#a2b2e0', '#f5d259', 0.8);

    // === LAYER 6: SUBTLE WATERCOLOR PAPER GRAIN TILE ===
    const grainCanvas = document.createElement('canvas');
    grainCanvas.width = 192;
    grainCanvas.height = 192;
    const gr = grainCanvas.getContext('2d');
    const gData = gr.createImageData(192, 192);
    const prng = M02.makeRng(1337);
    for (let i = 0; i < gData.data.length; i += 4) {
      const v = 228 + Math.floor(prng() * 27);
      gData.data[i] = v;
      gData.data[i + 1] = v - 4;
      gData.data[i + 2] = v - 10;
      gData.data[i + 3] = 28;
    }
    gr.putImageData(gData, 0, 0);
    const paperPattern = bg.createPattern(grainCanvas, 'repeat');

    return {
      bgCanvas,
      tableCanvas,
      fgCanvas,
      paperPattern,
    };
  };

  function drawClayBlock(ctx, x, y, w, h, topCol, sideCol) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(48, 30, 16, 0.22)';
    ctx.beginPath();
    ctx.ellipse(2, h * 0.45, w * 0.62, h * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = M02.INK;
    ctx.lineWidth = 1.6;
    ctx.fillStyle = sideCol;
    ctx.beginPath();
    ctx.roundRect(-w * 0.5, -h * 0.2, w, h * 0.65, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = topCol;
    ctx.beginPath();
    ctx.roundRect(-w * 0.52, -h * 0.5, w, h * 0.52, 6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
})();

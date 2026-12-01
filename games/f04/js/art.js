(function () {
  'use strict';

  const ACTION_PALETTES = {
    ball: { main: '#d9e64c', soft: '#f4f8c4', accent: '#7ab83e', border: '#6d7a22' },
    yarn: { main: '#e25c5c', soft: '#fcd9d9', accent: '#c03c3c', border: '#872929' },
    seed: { main: '#b88b58', soft: '#f4e4cf', accent: '#5a4332', border: '#5c4128' },
    wing: { main: '#6ec4e8', soft: '#d9f3ff', accent: '#f7d860', border: '#357ea0' },
    water: { main: '#5bbbe6', soft: '#d6f4ff', accent: '#ff8a4c', border: '#2e7ba3' },
  };

  let paperCanvas = null;

  function getSubtleGrain() {
    if (paperCanvas) return paperCanvas;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    for (let i = 0; i < 650; i++) {
      const x = Math.random() * 128;
      const y = Math.random() * 128;
      g.fillStyle = i % 2 === 0 ? 'rgba(255, 250, 240, 0.032)' : 'rgba(92, 62, 34, 0.028)';
      g.fillRect(x, y, 1.4, 1.4);
    }
    paperCanvas = c;
    return c;
  }

  // =========================================================================
  // REALISTIC AFTERNOON LIVING ROOM (CONSISTENT SUNLIGHT FROM RIGHT WINDOW!)
  // =========================================================================
  function drawLivingRoom(ctx, w, h, t, state) {
    const u = state.unit;
    const floorY = h * 0.60;
    const wind = state.windStrength || 0; // 0 = calm afternoon, 1 = breezy zoomies gust!
    const curtainSwing = state.curtainSwing || 0;

    // 1. Warm Plaster Living Room Wall (brighter near right window, softer shaded left)
    const wallGrad = ctx.createLinearGradient(0, 0, w, floorY);
    wallGrad.addColorStop(0, '#dfd1bc');
    wallGrad.addColorStop(0.52, '#efe3ce');
    wallGrad.addColorStop(1, '#faf2e1');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, floorY);

    // Subtle vertical fabric-wall warmth
    ctx.fillStyle = 'rgba(255, 252, 242, 0.14)';
    for (let x = 0; x < w; x += 48) {
      ctx.fillRect(x, 0, 24, floorY);
    }

    // 2. Oak Hardwood Floor (perspective planks + wood tone gradient)
    const floorGrad = ctx.createLinearGradient(0, floorY, w, h);
    floorGrad.addColorStop(0, '#b58454');
    floorGrad.addColorStop(0.5, '#cc9c68');
    floorGrad.addColorStop(1, '#dead77');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, w, h - floorY);

    // Hardwood floor plank horizontal seams
    ctx.save();
    ctx.strokeStyle = 'rgba(112, 72, 36, 0.22)';
    ctx.lineWidth = 1.4;
    const rows = 7;
    for (let r = 1; r <= rows; r++) {
      const f = r / rows;
      const py = floorY + (h - floorY) * (f * f * 0.65 + f * 0.35);
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(w, py);
      ctx.stroke();

      // Staggered plank vertical joints
      const offset = (r % 2) * 110;
      for (let px = offset; px < w; px += 220) {
        const nextF = (r + 1) / rows;
        const nextY = r < rows ? floorY + (h - floorY) * (nextF * nextF * 0.65 + nextF * 0.35) : h;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + (px - w * 0.5) * 0.06, nextY);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Crisp cream-wood baseboard
    ctx.fillStyle = '#f3eadb';
    ctx.fillRect(0, floorY - 12, w, 13);
    ctx.fillStyle = 'rgba(120, 88, 56, 0.24)';
    ctx.fillRect(0, floorY - 12, w, 2);
    ctx.fillRect(0, floorY, w, 2);

    // 3. Large Sliding Glass Balcony Window (right side, source of real sunlight!)
    const winX = w * 0.61;
    const winY = h * 0.07;
    const winW = w * 0.335;
    const winH = floorY - winY - 4;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(winX, winY, winW, winH, 6);
    ctx.clip();

    // Real bright blue afternoon sky outside
    const outSky = ctx.createLinearGradient(winX, winY, winX, winY + winH);
    outSky.addColorStop(0, '#6bb8eb');
    outSky.addColorStop(0.55, '#b6e2f8');
    outSky.addColorStop(1, '#eef8fc');
    ctx.fillStyle = outSky;
    ctx.fillRect(winX, winY, winW, winH);

    // Warm afternoon sun glow in upper-right sky
    const sunG = ctx.createRadialGradient(winX + winW * 0.82, winY + winH * 0.16, 10, winX + winW * 0.82, winY + winH * 0.16, winW * 0.55);
    sunG.addColorStop(0, 'rgba(255, 252, 224, 0.95)');
    sunG.addColorStop(0.45, 'rgba(255, 245, 198, 0.35)');
    sunG.addColorStop(1, 'rgba(255, 245, 198, 0)');
    ctx.fillStyle = sunG;
    ctx.fillRect(winX, winY, winW, winH);

    // Soft real afternoon cumulus clouds drifting slowly outside
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let i = 0; i < 3; i++) {
      const cx = winX + ((t * (7 + wind * 14) + i * winW * 0.45) % (winW + 110)) - 45;
      const cy = winY + winH * (0.19 + i * 0.14);
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.arc(cx + 18, cy - 6, 26, 0, Math.PI * 2);
      ctx.arc(cx + 40, cy, 20, 0, Math.PI * 2);
      ctx.fill();
    }

    // Real sunlit green garden foliage & trees outside balcony railing
    const swayTree = Math.sin(t * (1.8 + wind * 4)) * (3 + wind * 9);
    ctx.fillStyle = '#5c9c58';
    ctx.beginPath();
    ctx.arc(winX + winW * 0.2 + swayTree * 0.6, winY + winH * 0.86, winW * 0.28, 0, Math.PI * 2);
    ctx.arc(winX + winW * 0.58 + swayTree, winY + winH * 0.82, winW * 0.32, 0, Math.PI * 2);
    ctx.arc(winX + winW * 0.88 + swayTree * 0.8, winY + winH * 0.88, winW * 0.24, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#80bd66';
    ctx.beginPath();
    ctx.arc(winX + winW * 0.25 + swayTree * 0.7, winY + winH * 0.88, winW * 0.22, 0, Math.PI * 2);
    ctx.arc(winX + winW * 0.65 + swayTree * 1.1, winY + winH * 0.85, winW * 0.24, 0, Math.PI * 2);
    ctx.fill();

    // Balcony railing bar
    ctx.strokeStyle = 'rgba(240, 244, 248, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(winX, winY + winH * 0.82);
    ctx.lineTo(winX + winW, winY + winH * 0.82);
    ctx.stroke();

    // Subtle glass specular reflection
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.moveTo(winX + winW * 0.12, winY);
    ctx.lineTo(winX + winW * 0.28, winY);
    ctx.lineTo(winX + winW * 0.04, winY + winH);
    ctx.lineTo(winX - winW * 0.08, winY + winH);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Window frame & center sliding glass mullion
    ctx.save();
    ctx.strokeStyle = '#d4bc9c';
    ctx.lineWidth = 10;
    ctx.strokeRect(winX, winY, winW, winH);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.strokeRect(winX + 3, winY + 3, winW - 6, winH - 6);
    // Sliding inner door frame (slides clearly open when afternoon wind gusts!)
    const slideShift = wind * 58;
    ctx.fillStyle = '#f8f5ee';
    ctx.fillRect(winX + winW * 0.5 - 4 + slideShift, winY + 3, 8, winH - 6);
    ctx.strokeStyle = '#cbb79c';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(winX + winW * 0.5 - 4 + slideShift, winY + 3, 8, winH - 6);
    ctx.restore();

    // 4. Diagonal Sunlight Patches Cast on the Oak Hardwood Floor!
    ctx.save();
    const sunAlpha = 0.22 + wind * 0.12;
    const patchGrad = ctx.createLinearGradient(winX + winW, floorY, winX - w * 0.32, h);
    patchGrad.addColorStop(0, `rgba(255, 248, 212, ${sunAlpha + 0.1})`);
    patchGrad.addColorStop(0.65, `rgba(255, 242, 194, ${sunAlpha})`);
    patchGrad.addColorStop(1, 'rgba(255, 242, 194, 0)');
    ctx.fillStyle = patchGrad;
    ctx.beginPath();
    ctx.moveTo(winX + 6, floorY);
    ctx.lineTo(winX + winW - 6, floorY);
    ctx.lineTo(winX + winW - w * 0.28, h);
    ctx.lineTo(winX - w * 0.34, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 5. Real Wooden Curtain Rod & Translucent Sheer White Curtains (billowing with wind!)
    ctx.save();
    const rodY = winY - 12;
    ctx.strokeStyle = '#8b613c';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(winX - 24, rodY);
    ctx.lineTo(winX + winW + 24, rodY);
    ctx.stroke();
    ctx.fillStyle = '#a8784e';
    ctx.beginPath();
    ctx.arc(winX - 26, rodY, 6, 0, Math.PI * 2);
    ctx.arc(winX + winW + 26, rodY, 6, 0, Math.PI * 2);
    ctx.fill();

    // Left & Right sheer white curtains (blown dramatically leftward by afternoon garden breeze!)
    const gust = wind * (105 + Math.sin(t * 5.2) * 24) + Math.sin(t * 1.4) * 7 + curtainSwing * 22;
    const drawCurtain = (anchorX, baseW, isLeft) => {
      const botY = floorY + 14;
      const flutter = Math.sin(t * (2.2 + wind * 4.5) + (isLeft ? 0 : 1.5)) * (5 + wind * 14);
      const billow = -gust - (isLeft ? 10 : 0);
      const cg = ctx.createLinearGradient(anchorX, rodY, anchorX + billow, botY);
      cg.addColorStop(0, 'rgba(255, 253, 248, 0.86)');
      cg.addColorStop(0.6, 'rgba(255, 251, 244, 0.62)');
      cg.addColorStop(1, 'rgba(248, 242, 232, 0.55)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(anchorX, rodY + 2);
      ctx.lineTo(anchorX + baseW, rodY + 2);
      ctx.bezierCurveTo(
        anchorX + baseW + billow * 0.45,
        rodY + (botY - rodY) * 0.35,
        anchorX + baseW + billow * 0.9 + flutter,
        rodY + (botY - rodY) * 0.72,
        anchorX + baseW * 0.85 + billow * 0.75 + flutter,
        botY
      );
      ctx.quadraticCurveTo(
        anchorX + baseW * 0.4 + billow * 0.65,
        botY - 6,
        anchorX + billow * 0.65 + flutter * 0.7,
        botY - 2
      );
      ctx.bezierCurveTo(
        anchorX + billow * 0.8 + flutter * 0.5,
        rodY + (botY - rodY) * 0.68,
        anchorX + billow * 0.35,
        rodY + (botY - rodY) * 0.35,
        anchorX,
        rodY + 2
      );
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(218, 206, 190, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    };
    drawCurtain(winX - 18, 44, true);
    drawCurtain(winX + winW - 28, 46, false);
    ctx.restore();

    // 6. Real Potted Ficus/Monstera Plant beside the left edge of the window
    drawPottedPlant(ctx, winX - u * 0.38, floorY + u * 0.14, u * 0.75, t, wind);

    // 7. Real Wooden Wall Chime Clock (3 Brass Bells = 60s Zoomies Build-Up!)
    drawWoodenWallClock(ctx, state.clockPos.x, state.clockPos.y, u * 0.62, state.chimeCharge, t, state.zoomiesActive);

    // 8. Real Living Room Furniture (Grounded with Directional Cast Shadows!)
    drawSideboard(ctx, state.spots.fish.x, floorY, u);
    drawSofa(ctx, state.spots.cat.x, floorY, u);
    drawWovenRug(ctx, state.spots.dog.x, state.spots.dog.y + u * 0.25, u);
    drawOakLowTable(ctx, state.spots.hamster.x, state.spots.hamster.y + u * 0.34, u, !state.hamsterInBall);
    drawBirdPerchStand(ctx, state.homeSpots.bird.x, state.homeSpots.bird.y + u * 0.24, floorY + u * 0.65, u);

    // 9. Soft Diagonal Sunbeam Shafts & Floating Sun-Motes
    ctx.save();
    const beamGrad = ctx.createLinearGradient(winX + winW, winY, winX - w * 0.28, h);
    beamGrad.addColorStop(0, `rgba(255, 250, 224, ${0.14 + wind * 0.08})`);
    beamGrad.addColorStop(0.7, `rgba(255, 246, 210, ${0.04 + wind * 0.04})`);
    beamGrad.addColorStop(1, 'rgba(255, 246, 210, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(winX + winW * 0.15, winY);
    ctx.lineTo(winX + winW, winY);
    ctx.lineTo(winX + winW - w * 0.32, h);
    ctx.lineTo(winX - w * 0.35, h);
    ctx.closePath();
    ctx.fill();

    // Real dust motes glistening in the afternoon sunbeam
    for (let i = 0; i < 16; i++) {
      const mx = winX - w * 0.18 + ((i * 87 + t * (9 + wind * 32)) % (w * 0.56));
      const my = winY + 20 + ((i * 53 + Math.sin(t * 1.1 + i) * 18) % (h * 0.72));
      const ma = 0.22 + 0.22 * Math.sin(t * 2.2 + i * 1.9);
      ctx.fillStyle = `rgba(255, 252, 228, ${ma})`;
      ctx.beginPath();
      ctx.arc(mx, my, 1.4 + (i % 2) * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPottedPlant(ctx, x, y, s, t, wind) {
    ctx.save();
    ctx.translate(x, y);
    // Floor cast shadow to lower-left
    ctx.fillStyle = 'rgba(92, 60, 32, 0.22)';
    ctx.beginPath();
    ctx.ellipse(-s * 0.35, s * 0.32, s * 0.52, s * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lush swaying green leaves
    const sway = Math.sin(t * (1.8 + wind * 4)) * (0.04 + wind * 0.14);
    const leaves = [
      { a: -0.75, len: 1.05, col: '#4e8a4e' },
      { a: -0.32, len: 1.25, col: '#5fa157' },
      { a: 0.18, len: 1.18, col: '#72b562' },
      { a: 0.65, len: 0.92, col: '#5c9c52' },
    ];
    leaves.forEach((lf, i) => {
      ctx.save();
      ctx.translate(0, -s * 0.2);
      ctx.rotate(lf.a + sway * (0.7 + i * 0.2));
      ctx.strokeStyle = '#477a42';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -s * lf.len * 0.65);
      ctx.stroke();

      ctx.fillStyle = lf.col;
      ctx.beginPath();
      ctx.ellipse(0, -s * lf.len * 0.85, s * 0.24, s * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      // Sunlit leaf vein highlight on right half
      ctx.fillStyle = 'rgba(235, 255, 198, 0.22)';
      ctx.beginPath();
      ctx.ellipse(s * 0.06, -s * lf.len * 0.85, s * 0.1, s * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Terracotta pot (sunlit right, shaded left)
    const pg = ctx.createLinearGradient(-s * 0.32, 0, s * 0.32, 0);
    pg.addColorStop(0, '#9e5338');
    pg.addColorStop(0.65, '#c7704d');
    pg.addColorStop(1, '#df8f69');
    ctx.fillStyle = pg;
    ctx.strokeStyle = '#6e3622';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-s * 0.32, -s * 0.22);
    ctx.lineTo(s * 0.32, -s * 0.22);
    ctx.lineTo(s * 0.24, s * 0.32);
    ctx.lineTo(-s * 0.24, s * 0.32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-s * 0.36, -s * 0.30, s * 0.72, s * 0.11, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawWoodenWallClock(ctx, x, y, r, charge, t, zoomiesActive) {
    const lit = Math.floor((charge || 0) + 0.001);
    ctx.save();
    ctx.translate(x, y);

    // Wall drop shadow (down-left from right window light)
    ctx.fillStyle = 'rgba(92, 66, 40, 0.16)';
    ctx.beginPath();
    ctx.arc(-6, 7, r * 1.04, 0, Math.PI * 2);
    ctx.fill();

    // 3 Brass Chime Bells hanging on cords beneath the clock (1 -> 2 -> 3 build-up!)
    for (let i = 0; i < 3; i++) {
      const bx = (i - 1) * r * 0.68;
      const cordLen = r * (i === 1 ? 1.48 : 1.32);
      const isLit = zoomiesActive || i < lit;
      const swing = zoomiesActive
        ? Math.sin(t * 7.5 + i * 1.6) * 0.32
        : isLit
        ? Math.sin(t * 3.8 + i) * 0.14
        : Math.sin(t * 0.9 + i) * 0.02;

      ctx.save();
      ctx.translate(bx, r * 0.72);
      ctx.rotate(swing);
      ctx.strokeStyle = '#8b6844';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, cordLen - r * 0.72);
      ctx.stroke();

      const by = cordLen - r * 0.72;
      if (isLit) {
        const bg = ctx.createRadialGradient(0, by, 2, 0, by, r * 0.42);
        bg.addColorStop(0, 'rgba(255, 232, 130, 0.75)');
        bg.addColorStop(1, 'rgba(255, 232, 130, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(0, by, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }

      // Real miniature brass bell
      ctx.fillStyle = isLit ? '#f4c752' : '#bba78c';
      ctx.strokeStyle = isLit ? '#8a5d1c' : '#7b6852';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-r * 0.16, by + r * 0.16);
      ctx.quadraticCurveTo(-r * 0.15, by - r * 0.12, 0, by - r * 0.14);
      ctx.quadraticCurveTo(r * 0.15, by - r * 0.12, r * 0.16, by + r * 0.16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Clapper
      ctx.fillStyle = isLit ? '#d98a2b' : '#8d7962';
      ctx.beginPath();
      ctx.arc(0, by + r * 0.19, r * 0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Wooden clock body
    const wg = ctx.createLinearGradient(-r, -r, r, r);
    wg.addColorStop(0, '#8a5a34');
    wg.addColorStop(0.55, '#b88252');
    wg.addColorStop(1, '#d9a977');
    ctx.fillStyle = wg;
    ctx.strokeStyle = '#633d1e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cream dial face
    ctx.fillStyle = '#fdf8ee';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d4c3aa';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Clean 12 wooden tick marks (zero numbers/text!)
    ctx.strokeStyle = '#6e4e32';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const inner = i % 3 === 0 ? r * 0.58 : r * 0.68;
      ctx.lineWidth = i % 3 === 0 ? 2.6 : 1.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * r * 0.76, Math.sin(a) * r * 0.76);
      ctx.stroke();
    }

    // Clock hands (speed up playfully slightly when bells ring!)
    const minAngle = -Math.PI * 0.5 + (charge / 3) * Math.PI * 2 + (zoomiesActive ? t * 1.4 : t * 0.08);
    const hrAngle = 0.8 + (charge / 3) * 0.4;
    ctx.strokeStyle = '#4a321e';
    ctx.lineCap = 'round';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(hrAngle) * r * 0.42, Math.sin(hrAngle) * r * 0.42);
    ctx.stroke();

    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(minAngle) * r * 0.62, Math.sin(minAngle) * r * 0.62);
    ctx.stroke();

    ctx.fillStyle = '#c88b3a';
    ctx.beginPath();
    ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawSideboard(ctx, cx, floorY, u) {
    const cabW = u * 1.95;
    const cabTop = floorY - u * 1.48;
    const cabH = u * 1.55;
    ctx.save();
    // Cast floor shadow to lower-left
    ctx.fillStyle = 'rgba(78, 48, 22, 0.25)';
    ctx.beginPath();
    ctx.ellipse(cx - u * 0.28, floorY + u * 0.16, cabW * 0.56, u * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wooden legs
    ctx.fillStyle = '#734b2a';
    ctx.fillRect(cx - cabW * 0.42, cabTop + cabH - 4, u * 0.13, u * 0.22);
    ctx.fillRect(cx + cabW * 0.29, cabTop + cabH - 4, u * 0.13, u * 0.22);

    // Cabinet body (lit on right, shaded left)
    const cg = ctx.createLinearGradient(cx - cabW * 0.5, cabTop, cx + cabW * 0.5, cabTop);
    cg.addColorStop(0, '#96653b');
    cg.addColorStop(0.7, '#ba8452');
    cg.addColorStop(1, '#cf9966');
    ctx.fillStyle = cg;
    ctx.strokeStyle = '#5e3b1e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(cx - cabW * 0.5, cabTop, cabW, cabH, 8);
    ctx.fill();
    ctx.stroke();

    // Top overhang plank
    ctx.fillStyle = '#d9a774';
    ctx.beginPath();
    ctx.roundRect(cx - cabW * 0.54, cabTop - 6, cabW * 1.08, 12, 5);
    ctx.fill();
    ctx.stroke();

    // Two cabinet doors + brass knobs
    ctx.strokeStyle = 'rgba(94, 59, 30, 0.45)';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(cx - cabW * 0.44, cabTop + 14, cabW * 0.41, cabH - 24);
    ctx.strokeRect(cx + cabW * 0.03, cabTop + 14, cabW * 0.41, cabH - 24);
    ctx.fillStyle = '#e8c468';
    ctx.beginPath();
    ctx.arc(cx - cabW * 0.1, cabTop + cabH * 0.5, 4.2, 0, Math.PI * 2);
    ctx.arc(cx + cabW * 0.1, cabTop + cabH * 0.5, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSofa(ctx, cx, floorY, u) {
    const sw = u * 3.1;
    const seatY = floorY - u * 0.22;
    const backTop = floorY - u * 1.46;
    ctx.save();
    // Cast floor shadow under & left of sofa
    ctx.fillStyle = 'rgba(78, 48, 22, 0.25)';
    ctx.beginPath();
    ctx.ellipse(cx - u * 0.22, floorY + u * 0.34, sw * 0.54, u * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wooden legs
    ctx.fillStyle = '#734b2a';
    ctx.fillRect(cx - sw * 0.43, floorY + u * 0.12, u * 0.13, u * 0.22);
    ctx.fillRect(cx + sw * 0.34, floorY + u * 0.12, u * 0.13, u * 0.22);

    // Backrest (warm oatmeal-linen fabric, lit on right!)
    const bg = ctx.createLinearGradient(cx - sw * 0.5, backTop, cx + sw * 0.5, seatY);
    bg.addColorStop(0, '#c2ae92');
    bg.addColorStop(0.65, '#dcd0ba');
    bg.addColorStop(1, '#ede3d1');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#7c6852';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(cx - sw * 0.46, backTop, sw * 0.92, seatY - backTop + 16, 22);
    ctx.fill();
    ctx.stroke();

    // Cozy terracotta throw pillow on left corner
    ctx.save();
    ctx.translate(cx - sw * 0.31, seatY - u * 0.34);
    ctx.rotate(-0.14);
    const pg = ctx.createLinearGradient(-26, -24, 26, 24);
    pg.addColorStop(0, '#c46c50');
    pg.addColorStop(1, '#e68c6e');
    ctx.fillStyle = pg;
    ctx.strokeStyle = '#7d3d28';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-26, -24, 52, 48, 12);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Plush seat cushions
    const sg = ctx.createLinearGradient(cx - sw * 0.48, seatY - 12, cx + sw * 0.48, seatY + u * 0.4);
    sg.addColorStop(0, '#ccb99e');
    sg.addColorStop(0.6, '#e5d9c5');
    sg.addColorStop(1, '#f5ecdc');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.roundRect(cx - sw * 0.46, seatY - 12, sw * 0.92, u * 0.44, 14);
    ctx.fill();
    ctx.stroke();

    // Armrests (left shaded, right sunlit)
    ctx.fillStyle = '#c8b498';
    ctx.beginPath();
    ctx.roundRect(cx - sw * 0.52, seatY - u * 0.52, u * 0.40, u * 0.88, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#efe5d4';
    ctx.beginPath();
    ctx.roundRect(cx + sw * 0.52 - u * 0.40, seatY - u * 0.52, u * 0.40, u * 0.88, 14);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawWovenRug(ctx, cx, cy, u) {
    ctx.save();
    ctx.fillStyle = 'rgba(92, 60, 32, 0.14)';
    ctx.beginPath();
    ctx.ellipse(cx - 5, cy + 5, u * 1.95, u * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();

    const rg = ctx.createLinearGradient(cx - u * 1.9, cy, cx + u * 1.9, cy);
    rg.addColorStop(0, '#d6ccb8');
    rg.addColorStop(0.65, '#eae2d0');
    rg.addColorStop(1, '#f7f1e3');
    ctx.fillStyle = rg;
    ctx.strokeStyle = '#9ca88e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, u * 1.92, u * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Woven sage-green inner ring
    ctx.strokeStyle = 'rgba(130, 152, 114, 0.45)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    ctx.ellipse(cx, cy, u * 1.56, u * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawOakLowTable(ctx, cx, topY, u, showParkedBall) {
    const tw = u * 2.55;
    const legH = u * 0.92;
    ctx.save();
    // Cast floor shadow shifted lower-left
    ctx.fillStyle = 'rgba(78, 48, 22, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx - u * 0.25, topY + legH + u * 0.08, tw * 0.52, u * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4 Tapered Oak Legs
    ctx.strokeStyle = '#7e522d';
    ctx.lineWidth = Math.max(7, u * 0.12);
    ctx.lineCap = 'round';
    [
      [-0.4, -0.44],
      [-0.24, -0.27],
      [0.24, 0.27],
      [0.4, 0.44],
    ].forEach(([a, b], idx) => {
      ctx.beginPath();
      ctx.moveTo(cx + tw * a, topY + (idx === 1 || idx === 2 ? 2 : 12));
      ctx.lineTo(cx + tw * b, topY + legH - (idx === 1 || idx === 2 ? 12 : 0));
      ctx.stroke();
    });

    // Oak Tabletop (warm sunlit top-right gradient)
    const tg = ctx.createLinearGradient(cx - tw * 0.5, topY, cx + tw * 0.5, topY);
    tg.addColorStop(0, '#b5804f');
    tg.addColorStop(0.6, '#d4a16c');
    tg.addColorStop(1, '#e8bc88');
    ctx.fillStyle = tg;
    ctx.strokeStyle = '#6c4422';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(cx - tw * 0.5, topY - 4, tw, u * 0.30, 14);
    ctx.fill();
    ctx.stroke();

    // Subtle tabletop shine on right side
    ctx.fillStyle = 'rgba(255, 250, 232, 0.28)';
    ctx.beginPath();
    ctx.roundRect(cx + tw * 0.04, topY, tw * 0.4, u * 0.09, 6);
    ctx.fill();

    // Cozy ceramic nesting dish with real wood shavings on table
    ctx.fillStyle = '#f2e4ce';
    ctx.strokeStyle = '#a38262';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, topY + 2, u * 0.62, u * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e5c896';
    ctx.beginPath();
    ctx.ellipse(cx, topY, u * 0.50, u * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Real transparent plastic hamster exercise ball parked right beside the dish during nap time!
    if (showParkedBall) {
      const bx = cx + tw * 0.33;
      const by = topY - u * 0.22;
      const br = u * 0.26;
      ctx.fillStyle = 'rgba(220, 244, 255, 0.34)';
      ctx.strokeStyle = 'rgba(148, 188, 212, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
      ctx.beginPath();
      ctx.ellipse(bx + br * 0.3, by - br * 0.32, br * 0.3, br * 0.14, 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBirdPerchStand(ctx, cx, perchY, baseY, u) {
    ctx.save();
    // Floor cast shadow to lower-left
    ctx.fillStyle = 'rgba(78, 48, 22, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx - u * 0.18, baseY + 6, u * 0.52, u * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Weighted round wooden stand base
    ctx.fillStyle = '#b98656';
    ctx.strokeStyle = '#6c4422';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(cx, baseY, u * 0.48, u * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Vertical natural birch pole
    const pg = ctx.createLinearGradient(cx - 5, 0, cx + 5, 0);
    pg.addColorStop(0, '#9e6f44');
    pg.addColorStop(1, '#deb080');
    ctx.fillStyle = pg;
    ctx.fillRect(cx - 5, perchY, 10, baseY - perchY);
    ctx.strokeRect(cx - 5, perchY, 10, baseY - perchY);

    // Horizontal T-perch wooden dowel
    ctx.fillStyle = '#d4a370';
    ctx.beginPath();
    ctx.roundRect(cx - u * 0.68, perchY - 5, u * 1.36, 11, 5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawSubtleGrain(ctx, w, h) {
    const g = getSubtleGrain();
    const pat = ctx.createPattern(g, 'repeat');
    if (pat) {
      ctx.save();
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  // =========================================================================
  // REALISTIC SHARED PROPS & TOYS
  // =========================================================================
  function drawTennisBall(ctx, x, y, r, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    const g = ctx.createRadialGradient(r * 0.32, -r * 0.34, r * 0.1, 0, 0, r * 1.05);
    g.addColorStop(0, '#f4fb88');
    g.addColorStop(0.55, '#cfe036');
    g.addColorStop(1, '#8ca018');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Authentic curved white rubber tennis ball seams
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 255, 245, 0.92)';
    ctx.lineWidth = Math.max(1.8, r * 0.15);
    ctx.beginPath();
    ctx.arc(-r * 0.92, 0, r * 0.85, -0.9, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.92, 0, r * 0.85, Math.PI - 0.9, Math.PI + 0.9);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = '#627214';
    ctx.lineWidth = Math.max(1.2, r * 0.1);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawYarnBall(ctx, x, y, r, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    const g = ctx.createRadialGradient(r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#f78f89');
    g.addColorStop(0.6, '#d94c4c');
    g.addColorStop(1, '#962929');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 212, 206, 0.55)';
    ctx.lineWidth = Math.max(1.5, r * 0.13);
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(i * r * 0.45, 0, r * 0.88, -1.3, 1.3);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(116, 24, 24, 0.42)';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(0, i * r * 0.5, r * 0.9, 0.2, 2.9);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = '#731e1e';
    ctx.lineWidth = Math.max(1.3, r * 0.1);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Short wiggly trailing red wool string
    ctx.strokeStyle = '#d94c4c';
    ctx.lineWidth = Math.max(2, r * 0.16);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(r * 0.7, r * 0.5);
    ctx.quadraticCurveTo(r * 1.4, r * 0.2, r * 1.55, r * 0.85);
    ctx.stroke();
    ctx.restore();
  }

  function drawSunflowerSeed(ctx, x, y, s, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.scale(s, s);
    ctx.fillStyle = '#4a3d34';
    ctx.strokeStyle = '#2d221b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.bezierCurveTo(8, -4, 8, 7, 0, 11);
    ctx.bezierCurveTo(-8, 7, -8, -4, 0, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Authentic pale cream stripes on sunflower seed shell!
    ctx.strokeStyle = '#ece2d0';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-2.8, -6);
    ctx.quadraticCurveTo(-4.5, 2, -2, 8);
    ctx.moveTo(2.8, -6);
    ctx.quadraticCurveTo(4.5, 2, 2, 8);
    ctx.stroke();
    ctx.restore();
  }

  function drawFeather(ctx, x, y, s, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.scale(s, s);
    const fg = ctx.createLinearGradient(-16, 0, 16, 0);
    fg.addColorStop(0, '#5bbbe6');
    fg.addColorStop(0.65, '#9ee0f8');
    fg.addColorStop(1, '#f7e379');
    ctx.fillStyle = fg;
    ctx.strokeStyle = '#387e9e';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-16, 2);
    ctx.quadraticCurveTo(-4, -9, 15, -3);
    ctx.quadraticCurveTo(6, 7, -16, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Central white quill shaft
    ctx.strokeStyle = '#fffdf8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-19, 3);
    ctx.quadraticCurveTo(0, 0, 14, -2);
    ctx.stroke();
    ctx.restore();
  }

  function drawWaterDrop(ctx, x, y, s, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.scale(s, s);
    const wg = ctx.createRadialGradient(3, -3, 1, 0, 2, 13);
    wg.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    wg.addColorStop(0.45, 'rgba(138, 220, 250, 0.72)');
    wg.addColorStop(1, 'rgba(66, 168, 218, 0.85)');
    ctx.fillStyle = wg;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.bezierCurveTo(10, -1, 11, 11, 0, 12);
    ctx.bezierCurveTo(-11, 11, -10, -1, 0, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawDandelionFluff(ctx, x, y, s, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.scale(s, s);
    // Tiny brown seed base
    ctx.strokeStyle = '#9c7b58';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(0, -2);
    ctx.stroke();
    // Delicate sunlit parachute rays
    ctx.strokeStyle = 'rgba(255, 253, 245, 0.92)';
    ctx.lineWidth = 1.2;
    for (let i = -3; i <= 3; i++) {
      const a = -Math.PI * 0.5 + i * 0.28;
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.lineTo(Math.cos(a) * 11, -2 + Math.sin(a) * 11);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 255, 250, 0.55)';
    ctx.beginPath();
    ctx.arc(0, -8, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawRealToy(ctx, toy) {
    ctx.save();
    if (toy.kind === 'ball') {
      drawTennisBall(ctx, toy.x, toy.y, 16 * toy.scale, toy.rot);
    } else if (toy.kind === 'yarn') {
      drawYarnBall(ctx, toy.x, toy.y, 16 * toy.scale, toy.rot);
    } else if (toy.kind === 'seed') {
      drawSunflowerSeed(ctx, toy.x, toy.y, 1.18 * toy.scale, toy.rot);
    } else if (toy.kind === 'wing') {
      drawFeather(ctx, toy.x, toy.y, 1.15 * toy.scale, toy.rot);
    } else if (toy.kind === 'water') {
      drawWaterDrop(ctx, toy.x, toy.y, 1.05 * toy.scale, toy.rot);
    } else if (toy.kind === 'fluff') {
      drawDandelionFluff(ctx, toy.x, toy.y, 1.05 * toy.scale, toy.rot);
    }
    ctx.restore();
  }

  function drawToyShadow(ctx, x, groundY, heightAbove, radius) {
    const h = Math.max(0, heightAbove);
    const shrink = Math.max(0.25, 1 - h / 340);
    const alpha = Math.max(0.05, 0.24 * shrink);
    ctx.save();
    ctx.fillStyle = `rgba(74, 46, 22, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x - h * 0.14, groundY, radius * shrink, radius * 0.34 * shrink, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // =========================================================================
  // 5 REAL LIVING-ROOM PETS (REAL ANATOMY, REAL LIGHTING, REAL BEHAVIOR!)
  // =========================================================================
  function drawPetEyes(ctx, lx, rx, y, awake, excited, eyeR) {
    const r = eyeR || 4.2;
    if (awake) {
      // Bright glossy living eyes with warm afternoon window catchlight!
      [lx, rx].forEach((ex) => {
        ctx.fillStyle = '#2d1e14';
        ctx.beginPath();
        ctx.arc(ex, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex + r * 0.32, y - r * 0.32, r * 0.38, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (excited) {
      ctx.strokeStyle = '#3b2618';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      [lx, rx].forEach((ex) => {
        ctx.beginPath();
        ctx.arc(ex, y + 1, r * 1.15, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      });
    } else {
      ctx.strokeStyle = '#3b2618';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      [lx, rx].forEach((ex) => {
        ctx.beginPath();
        ctx.arc(ex, y - 1, r * 1.1, Math.PI * 0.14, Math.PI * 0.86);
        ctx.stroke();
      });
    }
  }

  function drawActionCues(ctx, action, t, yTop, isPortrait) {
    if (isPortrait) return;
    // Subtle real-world physical cues (water droplets, floating feather, yarn wisp, seed crumbs!)
    if (action === 'water') {
      for (let i = 0; i < 3; i++) {
        const p = (t * 1.1 + i * 0.33) % 1;
        ctx.save();
        ctx.globalAlpha = 1 - p;
        drawWaterDrop(ctx, (i - 1) * 24 + Math.sin(p * 4) * 6, yTop - 10 - Math.sin(p * Math.PI) * 26, 0.55, 0);
        ctx.restore();
      }
    } else if (action === 'wing') {
      const p = (t * 0.75) % 1;
      ctx.save();
      ctx.globalAlpha = 1 - p;
      drawFeather(ctx, 28 + Math.sin(p * 5) * 10, yTop - 8 - p * 26, 0.65, Math.sin(p * 4) * 0.4);
      ctx.restore();
    } else if (action === 'seed') {
      const p = (t * 1.2) % 1;
      ctx.save();
      ctx.globalAlpha = 1 - p;
      drawSunflowerSeed(ctx, -26 - p * 12, yTop + 18 - Math.sin(p * Math.PI) * 18, 0.7, p * 4);
      ctx.restore();
    }
  }

  function drawPet(ctx, petId, action, t, scale, opts) {
    const o = opts || {};
    const awake = !!o.awake;
    const excited = !!o.excited;
    const dir = o.facingRight === false ? -1 : 1;
    const breath = o.isPortrait ? 0 : Math.sin(t * (awake ? 5.2 : 2.1) + petId.length) * (awake ? 0.04 : 0.028);

    ctx.save();
    ctx.scale(dir * (scale || 1) * (o.squishX || 1) * (1 - breath * 0.5), (scale || 1) * (o.squishY || 1) * (1 + breath));

    if (petId === 'dog') drawPuppy(ctx, action, t, awake, excited, o.isPortrait);
    else if (petId === 'cat') drawHouseCat(ctx, action, t, awake, excited, o.isPortrait);
    else if (petId === 'hamster') drawHamster(ctx, action, t, awake, excited, o.inBall, o.isPortrait);
    else if (petId === 'bird') drawParakeet(ctx, action, t, awake, excited, o.isPortrait, !!o.flying);
    else if (petId === 'fish') drawGoldfishBowl(ctx, action, t, awake, excited, o.isPortrait, !!o.leaping);

    ctx.restore();
  }

  // ---------------- 1. GOLDEN PUPPY ----------------
  function drawPuppy(ctx, action, t, awake, excited, isPortrait) {
    const running = awake || action === 'ball' || action === 'water';
    const tailSpeed = action === 'ball' || awake ? 12 : 3.2;
    const tailWag = Math.sin(t * tailSpeed) * (action === 'ball' || awake ? 0.45 : 0.14);

    // Wagging fluffy tail
    ctx.save();
    ctx.translate(-38, 4);
    ctx.rotate(-0.4 + tailWag);
    ctx.fillStyle = '#d99a4e';
    ctx.strokeStyle = '#6b421c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(-10, -8, 15, 7.5, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Back legs (kicking in sleep or sprinting!)
    const stride = running ? Math.sin(t * 14) * 10 : 0;
    ctx.fillStyle = '#c4833b';
    ctx.strokeStyle = '#6b421c';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-26 - stride * 0.5, 22, 11, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Warm golden fur body (sunlit top-right!)
    const bg = ctx.createRadialGradient(10, -14, 8, 0, 6, 48);
    bg.addColorStop(0, '#f8d294');
    bg.addColorStop(0.6, '#e2a354');
    bg.addColorStop(1, '#ba7932');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#6b421c';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(-4, 8, 38, 23, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cream chest fluff
    ctx.fillStyle = '#fbf0d9';
    ctx.beginPath();
    ctx.ellipse(24, 12, 14, 13, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Front paws (paddling / kneading / sprinting!)
    const pawMove = action === 'yarn' ? Math.sin(t * 6) * 5 : running ? Math.cos(t * 14) * 11 : 0;
    ctx.fillStyle = '#f5dfb8';
    ctx.strokeStyle = '#6b421c';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(16 + pawMove * 0.5, 24 - Math.abs(pawMove) * 0.3, 10, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(30 - pawMove * 0.5, 24 - Math.abs(pawMove) * 0.2, 10, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Puppy head
    ctx.save();
    ctx.translate(22, -10);
    const chubby = action === 'seed' ? 1.24 : 1;
    const earFlap = action === 'wing' ? Math.sin(t * 15) * 0.65 - 0.35 : Math.sin(t * 3) * 0.05;

    // Back floppy ear (flaps like a bird wing when dreaming 'wing'!)
    ctx.save();
    ctx.translate(-14, -6);
    ctx.rotate(0.25 - earFlap);
    ctx.fillStyle = '#b87630';
    ctx.strokeStyle = '#6b421c';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-6, 12, 8.5, 16, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Head sphere
    const hg = ctx.createRadialGradient(8, -10, 4, 0, 0, 26);
    hg.addColorStop(0, '#fae0ad');
    hg.addColorStop(0.7, '#e4a658');
    hg.addColorStop(1, '#c4833b');
    ctx.fillStyle = hg;
    ctx.strokeStyle = '#6b421c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 23 * chubby, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Puffed cheeks if acting like a hamster!
    if (action === 'seed') {
      ctx.fillStyle = '#fae6c2';
      ctx.beginPath();
      ctx.ellipse(-10, 8, 9, 7.5, 0, 0, Math.PI * 2);
      ctx.ellipse(14, 8, 9, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft cream muzzle + button nose
    ctx.fillStyle = '#fbf0d9';
    ctx.beginPath();
    ctx.ellipse(8, 6, 12, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3d2416';
    ctx.beginPath();
    ctx.ellipse(13, 2, 5.2, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Happy panting pink tongue when awake or dreaming ball!
    if (awake || action === 'ball') {
      ctx.fillStyle = '#eb7d88';
      ctx.beginPath();
      ctx.ellipse(10, 13, 4.5, 5.5, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Eyes
    drawPetEyes(ctx, -4, 13, -5, awake, excited, 3.8);

    // Front floppy ear
    ctx.save();
    ctx.translate(-12, -4);
    ctx.rotate(-0.18 + earFlap);
    ctx.fillStyle = '#c48136';
    ctx.strokeStyle = '#6b421c';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-3, 14, 8.5, 16, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    // Small action prop cues
    if (action === 'yarn' && !isPortrait) {
      drawYarnBall(ctx, 44, 16, 9, t * 2);
    }
    drawActionCues(ctx, action, t, -26, isPortrait);
  }

  // ---------------- 2. CALICO / TABBY HOUSE CAT ----------------
  function drawHouseCat(ctx, action, t, awake, excited, isPortrait) {
    const tailWag = action === 'ball' || awake ? Math.sin(t * 11) * 14 : Math.sin(t * 2) * 5;

    // Graceful curling cat tail
    ctx.save();
    ctx.strokeStyle = '#d98948';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-34, 8);
    ctx.quadraticCurveTo(-52, -4 + tailWag, -42, -22 + tailWag * 0.5);
    ctx.stroke();
    ctx.strokeStyle = '#693c1e';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();

    // Curled/leaping cat body (warm calico: cream + ginger + cocoa patches)
    const bg = ctx.createRadialGradient(8, -12, 8, 0, 6, 46);
    bg.addColorStop(0, '#fff7eb');
    bg.addColorStop(0.65, '#f2e0c4');
    bg.addColorStop(1, '#d8be98');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#693c1e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(-2, 6, 36, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Calico fur patches clipped inside body
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(-2, 6, 36, 22, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#e08d46';
    ctx.beginPath();
    ctx.ellipse(-18, -6, 20, 16, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6e4e3c';
    ctx.beginPath();
    ctx.ellipse(-28, 12, 15, 13, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Cleanly re-trace outer body outline!
    ctx.beginPath();
    ctx.ellipse(-2, 6, 36, 22, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Front paws (kneading / flapping like bird / sprinting!)
    const pawLift = action === 'wing' ? -10 + Math.sin(t * 14) * 7 : action === 'ball' || awake ? Math.sin(t * 13) * 8 : Math.sin(t * 4.5) * 3;
    ctx.fillStyle = '#fff6e8';
    ctx.strokeStyle = '#693c1e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(16, 22 + pawLift * 0.5, 8.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(30, 22 - pawLift * 0.5, 8.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cat head
    ctx.save();
    ctx.translate(20, -10);
    const chubby = action === 'seed' ? 1.24 : 1;

    // Pointed cat ears (ginger left, cocoa right - authentic calico!)
    [
      { x: -13, col: '#e08d46', rot: -0.25 },
      { x: 11, col: '#6e4e3c', rot: 0.22 },
    ].forEach((ear) => {
      ctx.save();
      ctx.translate(ear.x, -16);
      ctx.rotate(ear.rot);
      ctx.fillStyle = ear.col;
      ctx.strokeStyle = '#5e371d';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-8, 8);
      ctx.lineTo(0, -12);
      ctx.lineTo(9, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f2b1b8';
      ctx.beginPath();
      ctx.moveTo(-4, 6);
      ctx.lineTo(0, -5);
      ctx.lineTo(4.5, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });

    // Head silhouette
    ctx.fillStyle = '#fdf3e2';
    ctx.strokeStyle = '#693c1e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 21 * chubby, 18.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, 21 * chubby, 18.5, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#e08d46';
    ctx.beginPath();
    ctx.arc(-13, -12, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Cleanly re-trace outer head outline!
    ctx.beginPath();
    ctx.ellipse(0, 0, 21 * chubby, 18.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Whiskers
    ctx.strokeStyle = '#75543e';
    ctx.lineWidth = 1.4;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(side * 13, 3);
      ctx.lineTo(side * 27, 0);
      ctx.moveTo(side * 13, 6.5);
      ctx.lineTo(side * 26, 8.5);
      ctx.stroke();
    });

    // Cute pink triangle nose & mouth
    ctx.fillStyle = '#e895a0';
    ctx.beginPath();
    ctx.moveTo(-3, 2);
    ctx.lineTo(3, 2);
    ctx.lineTo(0, 6);
    ctx.closePath();
    ctx.fill();

    if (action === 'ball') {
      ctx.fillStyle = '#eb7d88';
      ctx.beginPath();
      ctx.ellipse(0, 10, 3.8, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    drawPetEyes(ctx, -8, 8, -3, awake, excited, 3.6);
    ctx.restore();

    if (action === 'yarn' && !isPortrait) {
      drawYarnBall(ctx, 44, 14, 9.5, t * 2.5);
    }
    drawActionCues(ctx, action, t, -26, isPortrait);
  }

  // ---------------- 3. GOLDEN SYRIAN HAMSTER ----------------
  function drawHamster(ctx, action, t, awake, excited, inBall, isPortrait) {
    ctx.save();
    const chubby = action === 'seed' ? 1.22 : 1.05;
    const scurrying = awake || action === 'ball' || action === 'water';

    // Tiny round tail
    ctx.fillStyle = '#f2cfb0';
    ctx.beginPath();
    ctx.arc(-25, 10, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Plump oval golden hamster body
    const bg = ctx.createRadialGradient(8, -10, 4, 0, 2, 30);
    bg.addColorStop(0, '#f8d6a2');
    bg.addColorStop(0.65, '#dfa462');
    bg.addColorStop(1, '#ba7d3e');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#694220';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 2, 26 * chubby, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Snowy cream belly & chubby cheeks
    ctx.fillStyle = '#fff8ec';
    ctx.beginPath();
    ctx.ellipse(8, 8, 17 * chubby, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Round pink hamster ears
    [-8, 12].forEach((ex) => {
      ctx.fillStyle = '#dfa462';
      ctx.strokeStyle = '#694220';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ex, -16, 6.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f2b1b8';
      ctx.beginPath();
      ctx.arc(ex, -16, 3.6, 0, Math.PI * 2);
      ctx.fill();
    });

    // Tiny scurrying pink paws (or outstretched flapping paws if 'wing'!)
    const pAnim = scurrying ? Math.sin(t * 18) * 5 : Math.sin(t * 7) * 2.5;
    const flapY = action === 'wing' ? -8 + Math.sin(t * 15) * 6 : 0;
    ctx.fillStyle = '#f2b5ba';
    ctx.strokeStyle = '#7c4c48';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-8 + pAnim * 0.5, 19 + flapY, 5.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(16 - pAnim * 0.5, 19 - flapY, 5.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Holding a real striped sunflower seed when dreaming 'seed'!
    if (action === 'seed') {
      drawSunflowerSeed(ctx, 15, 11, 0.72, 0.35 + Math.sin(t * 10) * 0.15);
    }

    // Tiny pink button nose & glossy dark eyes
    ctx.fillStyle = '#e58894';
    ctx.beginPath();
    ctx.arc(13, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    drawPetEyes(ctx, 1, 18, -5, awake, excited, 3.4);

    // REAL transparent plastic hamster exercise ball during Zoomies!
    if (inBall && !isPortrait) {
      const br = 36;
      const g = ctx.createRadialGradient(12, -12, 4, 0, 2, br);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.35)');
      g.addColorStop(0.65, 'rgba(204, 238, 255, 0.16)');
      g.addColorStop(1, 'rgba(155, 206, 232, 0.48)');
      ctx.fillStyle = g;
      ctx.strokeStyle = 'rgba(135, 182, 208, 0.85)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 2, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rotating ball seam & air vents so you really SEE it rolling!
      ctx.save();
      ctx.translate(0, 2);
      ctx.rotate(t * 7);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, br * 0.96, br * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
      ctx.beginPath();
      ctx.ellipse(12, -12, 10, 4.5, 0.55, 0, Math.PI * 2);
      ctx.fill();
    }

    drawActionCues(ctx, action, t, -24, isPortrait);
    ctx.restore();
  }

  // ---------------- 4. SKY-BLUE & YELLOW BUDGIE PARAKEET ----------------
  function drawParakeet(ctx, action, t, awake, excited, isPortrait, isFlying) {
    ctx.save();
    const flying = isFlying || (!isPortrait && action === 'wing' && !awake);
    const wingBeat = flying ? Math.sin(t * (isFlying ? 20 : 12)) : Math.sin(t * 2) * 0.08;

    // Long slender tail feathers
    ctx.save();
    ctx.translate(-16, 18);
    ctx.rotate(0.42 + (action === 'ball' && !isPortrait ? Math.sin(t * 12) * 0.25 : 0));
    ctx.fillStyle = '#3d8db8';
    ctx.strokeStyle = '#255775';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(-26, 10);
    ctx.lineTo(-18, 18);
    ctx.lineTo(4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Outstretched back wing ONLY when actually flying!
    if (isFlying) {
      ctx.save();
      ctx.translate(-4, -4);
      ctx.rotate(-0.6 + wingBeat * 0.75);
      ctx.fillStyle = '#5bb8e0';
      ctx.strokeStyle = '#255775';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-10, -16, 14, 24, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Gripping pink bird feet on perch (tuck up while flying!)
    if (!isFlying) {
      const step = action === 'ball' && !isPortrait ? Math.sin(t * 14) * 4 : 0;
      ctx.strokeStyle = '#d98f88';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, 20);
      ctx.lineTo(-6, 27 + step * 0.4);
      ctx.moveTo(6, 20);
      ctx.lineTo(6, 27 - step * 0.4);
      ctx.stroke();
    }

    // Plump sky-blue budgie body
    const bg = ctx.createRadialGradient(8, -6, 4, 0, 4, 28);
    bg.addColorStop(0, '#9ce2fa');
    bg.addColorStop(0.65, '#5dbbe3');
    bg.addColorStop(1, '#3b8eb8');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#255775';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 4, 20, 23, isFlying ? 0.25 : -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sunny lemon-yellow budgie head!
    const chubby = action === 'seed' ? 1.22 : 1;
    const hg = ctx.createRadialGradient(6, -18, 3, 2, -14, 18);
    hg.addColorStop(0, '#fff4a3');
    hg.addColorStop(0.75, '#f5d95e');
    hg.addColorStop(1, '#d9b53b');
    ctx.fillStyle = hg;
    ctx.strokeStyle = '#6e5716';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(4, -14, 15 * chubby, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Signature cute blue cheek spot & curved peachy beak
    ctx.fillStyle = '#4e9fd1';
    ctx.beginPath();
    ctx.arc(6, -9, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e89d58';
    ctx.strokeStyle = '#6e451e';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(15, -15);
    ctx.quadraticCurveTo(25, -13, 21, -7);
    ctx.quadraticCurveTo(15, -8, 15, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Eye (profile view)
    drawPetEyes(ctx, 10, 10, -16, awake, excited, 3.3);

    // Front folded or flapping scalloped wing
    ctx.save();
    ctx.translate(-4, 2);
    ctx.rotate(flying ? -0.35 - wingBeat * 0.85 : 0.15);
    ctx.fillStyle = '#7ed2f2';
    ctx.strokeStyle = '#255775';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(flying ? -4 : -4, flying ? -10 : 4, 11, flying ? 21 : 15, flying ? -0.4 : 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    drawActionCues(ctx, action, t, -26, isPortrait);
    ctx.restore();
  }

  // ---------------- 5. REAL GOLDFISH IN SUNLIT GLASS BOWL ----------------
  function drawGoldfishBowl(ctx, action, t, awake, excited, isPortrait, isLeaping) {
    ctx.save();
    const r = 46;

    // Back glass rim & subtle water fill
    const bg = ctx.createRadialGradient(14, -14, 6, 0, 0, r * 1.05);
    bg.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
    bg.addColorStop(0.55, 'rgba(195, 238, 252, 0.34)');
    bg.addColorStop(1, 'rgba(128, 198, 224, 0.52)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Clipped water interior, pebbles, green waterweed!
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r - 2, 0, Math.PI * 2);
    ctx.clip();

    // Water volume
    const waveY = -18 + Math.sin(t * (awake ? 6 : 2)) * (awake ? 3.5 : 1.5);
    const wg = ctx.createLinearGradient(0, waveY, 0, r);
    wg.addColorStop(0, 'rgba(165, 232, 250, 0.56)');
    wg.addColorStop(1, 'rgba(84, 178, 214, 0.62)');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(-r, waveY);
    ctx.quadraticCurveTo(0, waveY + Math.sin(t * 4) * 4, r, waveY);
    ctx.lineTo(r, r);
    ctx.lineTo(-r, r);
    ctx.closePath();
    ctx.fill();

    // Water surface meniscus shimmer
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, waveY, r * 0.85, 5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Real green aquatic plant stems swaying inside bowl
    ctx.strokeStyle = '#4e9c58';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    [-18, 16].forEach((px, i) => {
      ctx.beginPath();
      ctx.moveTo(px, r);
      ctx.quadraticCurveTo(px + Math.sin(t * 2 + i) * 6, 16, px + (i === 0 ? -4 : 5), 2);
      ctx.stroke();
    });

    // Smooth river pebbles along bowl bottom
    ['#c9b296', '#a89278', '#d9c6ab', '#8c7a66'].forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(-22 + i * 14, r - 6, 9, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // THE REAL ORANGE RYUKIN GOLDFISH (leaps playfully ONLY when spotlight hero or dreaming 'wing'!)
    const leapCycle = isLeaping || (!isPortrait && action === 'wing') ? Math.max(0, Math.sin(t * (isLeaping ? 4.2 : 3.2))) : 0;
    const fx = Math.sin(t * (isLeaping ? 3.5 : 1.3)) * 16;
    const fy = 4 - leapCycle * (isLeaping ? 34 : 24) + Math.cos(t * 2.2) * 3;
    const fDir = Math.cos(t * (isLeaping ? 3.5 : 1.3)) >= 0 ? 1 : -1;

    ctx.save();
    ctx.translate(fx, fy);
    ctx.scale(fDir, 1);
    ctx.rotate(leapCycle > 0.1 ? -0.35 * Math.cos(t * 4.2) : 0);

    // Flowing pearlescent white-and-orange veil tail
    ctx.save();
    ctx.translate(-15, 0);
    ctx.rotate(Math.sin(t * (awake || action === 'ball' ? 14 : 4.5)) * 0.25);
    ctx.fillStyle = 'rgba(255, 224, 198, 0.88)';
    ctx.strokeStyle = '#c45225';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.quadraticCurveTo(-12, -16, -20, -10);
    ctx.quadraticCurveTo(-11, 0, -20, 10);
    ctx.quadraticCurveTo(-12, 16, 2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Plump orange goldfish body
    const chubby = action === 'seed' ? 1.22 : 1;
    const fg = ctx.createRadialGradient(4, -6, 2, 0, 0, 20);
    fg.addColorStop(0, '#ffb86b');
    fg.addColorStop(0.6, '#f26a2e');
    fg.addColorStop(1, '#c94518');
    ctx.fillStyle = fg;
    ctx.strokeStyle = '#872a0c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 17 * chubby, 13.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Belly white accent & fluttering pectoral fin
    ctx.fillStyle = 'rgba(255, 245, 232, 0.72)';
    ctx.beginPath();
    ctx.ellipse(2, 6, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dorsal fin
    ctx.fillStyle = '#ff9654';
    ctx.beginPath();
    ctx.moveTo(-6, -12);
    ctx.quadraticCurveTo(2, -21, 8, -11);
    ctx.closePath();
    ctx.fill();

    drawPetEyes(ctx, 8, 8, -2, awake, excited, 2.7);
    ctx.restore();

    // Glass bowl outline, flared top neck & realistic glossy highlight!
    ctx.strokeStyle = 'rgba(138, 194, 216, 0.9)';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Bowl rim ellipse at top
    ctx.fillStyle = 'rgba(232, 248, 255, 0.55)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, -r + 5, 28, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Curved sunlight window reflection on right glass wall
    ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
    ctx.beginPath();
    ctx.ellipse(22, -12, 8, 22, -0.35, 0, Math.PI * 2);
    ctx.fill();

    drawActionCues(ctx, action, t, -r, isPortrait);
    ctx.restore();
  }

  // =========================================================================
  // NATURAL THOUGHT / NAP BUBBLE (CLEAR REAL TOY ICON INSIDE)
  // =========================================================================
  function drawThoughtBubble(ctx, x, y, r, action, t, isDragged, highlightPulse) {
    const pal = ACTION_PALETTES[action] || ACTION_PALETTES.ball;
    ctx.save();
    ctx.translate(x, y);

    const pulse = 1 + (highlightPulse || 0) * 0.14;
    ctx.scale(pulse, pulse);

    // Subtle warm shadow beneath bubble
    ctx.fillStyle = 'rgba(84, 58, 32, 0.14)';
    ctx.beginPath();
    ctx.arc(-3, 5, r * 1.02, 0, Math.PI * 2);
    ctx.fill();

    // Clean, soft storybook cotton-cloud thought bubble
    const bg = ctx.createRadialGradient(r * 0.3, -r * 0.3, r * 0.1, 0, 0, r * 1.05);
    bg.addColorStop(0, 'rgba(255, 255, 252, 0.96)');
    bg.addColorStop(0.75, pal.soft + 'ee');
    bg.addColorStop(1, pal.main + '99');
    ctx.fillStyle = bg;
    ctx.strokeStyle = isDragged ? '#ffffff' : pal.border;
    ctx.lineWidth = isDragged ? 3.5 : 2.2;

    const segs = 32;
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const wob = Math.sin(a * 4 + t * 2.2) * (isDragged ? 2.4 : 1.2);
      const px = Math.cos(a) * (r + wob);
      const py = Math.sin(a) * (r + wob);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Real toy icon inside
    const s = r / 38;
    ctx.save();
    ctx.scale(s, s);
    if (action === 'ball') {
      drawTennisBall(ctx, 0, Math.sin(t * 3.5) * 3, 18, t * 0.8);
    } else if (action === 'yarn') {
      drawYarnBall(ctx, -3, 0, 17, t * 0.6);
    } else if (action === 'seed') {
      drawSunflowerSeed(ctx, -8, 2, 1.25, -0.3 + Math.sin(t * 3) * 0.1);
      drawSunflowerSeed(ctx, 9, -2, 1.15, 0.4 - Math.sin(t * 3) * 0.1);
    } else if (action === 'wing') {
      drawFeather(ctx, 0, Math.sin(t * 2.8) * 3, 1.35, -0.25 + Math.cos(t * 2.2) * 0.15);
    } else if (action === 'water') {
      drawWaterDrop(ctx, -7, 3 + Math.sin(t * 3) * 2, 1.05, -0.15);
      drawWaterDrop(ctx, 10, -5 + Math.cos(t * 3) * 2, 0.82, 0.15);
    }
    ctx.restore();

    // Specular window sheen
    ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
    ctx.beginPath();
    ctx.ellipse(r * 0.34, -r * 0.36, r * 0.24, r * 0.12, 0.65, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawRealRainbow(ctx, w, h, alpha, t) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha * (0.85 + Math.sin(t * 2.2) * 0.12);
    const cx = w * 0.50;
    const cy = h * 0.72;
    const baseR = Math.min(w, h) * 0.44;
    const bands = [
      'rgba(248, 120, 108, 0.34)',
      'rgba(250, 178, 96, 0.34)',
      'rgba(250, 226, 112, 0.34)',
      'rgba(138, 214, 146, 0.34)',
      'rgba(116, 194, 240, 0.34)',
      'rgba(164, 148, 232, 0.30)',
    ];
    const bw = Math.max(8, baseR * 0.036);
    bands.forEach((col, i) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = bw;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, baseR - i * (bw * 0.88), Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawYarnRibbon(ctx, points) {
    if (!points || points.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Soft cast shadow directly beneath the wool ribbon
    ctx.strokeStyle = 'rgba(84, 46, 24, 0.18)';
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(points[0].x - 3, points[0].y + 5);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x - 3, points[i].y + 5);
    }
    ctx.stroke();

    // Rich crimson wool ribbon body
    ctx.strokeStyle = '#cf3e3e';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.stroke();

    // Warm sunlit wool highlight thread along top edge
    ctx.strokeStyle = 'rgba(255, 198, 192, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(points[0].x + 1, points[0].y - 1.5);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x + 1, points[i].y - 1.5);
    }
    ctx.stroke();
    ctx.restore();
  }

  window.LivingRoomArt = {
    ACTION_PALETTES: ACTION_PALETTES,
    drawLivingRoom: drawLivingRoom,
    drawSubtleGrain: drawSubtleGrain,
    drawPet: drawPet,
    drawThoughtBubble: drawThoughtBubble,
    drawRealToy: drawRealToy,
    drawToyShadow: drawToyShadow,
    drawRealRainbow: drawRealRainbow,
    drawYarnRibbon: drawYarnRibbon,
    drawYarnBall: drawYarnBall,
  };
})();

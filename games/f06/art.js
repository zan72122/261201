(function () {
  'use strict';

  const TAU = Math.PI * 2;
  const patterns = { sand: null, soil: null, wood: null };

  function getPattern(ctx, kind) {
    if (patterns[kind]) return patterns[kind];
    const off = document.createElement('canvas');
    off.width = 160;
    off.height = 160;
    const o = off.getContext('2d');

    if (kind === 'sand') {
      o.fillStyle = '#DFC394';
      o.fillRect(0, 0, 160, 160);
      for (let i = 0; i < 950; i++) {
        const x = (i * 73 + ((i * 17) % 23)) % 160;
        const y = (i * 113 + ((i * 29) % 31)) % 160;
        const r = i % 7 === 0 ? 1.8 : 1.1;
        o.fillStyle =
          i % 3 === 0 ? 'rgba(255, 248, 228, 0.45)' :
          i % 3 === 1 ? 'rgba(148, 112, 66, 0.25)' :
          'rgba(186, 148, 96, 0.28)';
        o.fillRect(x, y, r, r);
      }
    } else if (kind === 'soil') {
      o.fillStyle = '#8C6B49';
      o.fillRect(0, 0, 160, 160);
      for (let i = 0; i < 900; i++) {
        const x = (i * 67 + ((i * 19) % 29)) % 160;
        const y = (i * 97 + ((i * 31) % 37)) % 160;
        const r = i % 5 === 0 ? 2.2 : 1.3;
        o.fillStyle =
          i % 3 === 0 ? 'rgba(60, 40, 24, 0.28)' :
          i % 3 === 1 ? 'rgba(176, 142, 102, 0.26)' :
          'rgba(96, 70, 44, 0.24)';
        o.fillRect(x, y, r, r);
      }
    } else if (kind === 'wood') {
      o.fillStyle = '#B88B5D';
      o.fillRect(0, 0, 160, 160);
      for (let y = 0; y < 160; y += 3) {
        o.fillStyle = y % 6 === 0 ? 'rgba(92, 62, 34, 0.14)' : 'rgba(255, 232, 198, 0.08)';
        o.fillRect(0, y, 160, 1.5);
      }
    }

    patterns[kind] = ctx.createPattern(off, 'repeat');
    return patterns[kind];
  }

  // =========================================================
  // 3 REAL EVERYDAY STAGES (Consistent Upper-Left Warm Sunlight!)
  // =========================================================
  function drawStage(ctx, w, h, roomIdx, t, faucetFlow = 0) {
    if (roomIdx === 0) drawGardenStage(ctx, w, h, t, faucetFlow);
    else if (roomIdx === 1) drawSandboxStage(ctx, w, h, t, faucetFlow);
    else drawBathroomStage(ctx, w, h, t, faucetFlow);
  }

  function getFaucetNozzle(w, h, roomIdx) {
    if (roomIdx === 0) return { x: w * 0.115, y: h * 0.525 };
    if (roomIdx === 1) return { x: w * 0.115, y: h * 0.51 };
    return { x: w * 0.125, y: h * 0.49 };
  }

  function drawSunGlow(ctx, w, h) {
    const g = ctx.createRadialGradient(w * 0.12, h * 0.06, 10, w * 0.12, h * 0.06, w * 0.58);
    g.addColorStop(0, 'rgba(255, 250, 224, 0.55)');
    g.addColorStop(0.45, 'rgba(255, 245, 205, 0.14)');
    g.addColorStop(1, 'rgba(255, 245, 205, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h * 0.7);
  }

  function drawRealCloud(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    const g = ctx.createLinearGradient(0, -s * 0.7, 0, s * 0.45);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
    g.addColorStop(0.75, 'rgba(244, 249, 255, 0.85)');
    g.addColorStop(1, 'rgba(205, 222, 238, 0.55)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.52, 0, TAU);
    ctx.arc(-s * 0.48, s * 0.12, s * 0.38, 0, TAU);
    ctx.arc(s * 0.46, s * 0.1, s * 0.42, 0, TAU);
    ctx.arc(s * 0.86, s * 0.18, s * 0.28, 0, TAU);
    ctx.arc(-s * 0.82, s * 0.2, s * 0.26, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawGardenStage(ctx, w, h, t, faucetFlow) {
    // 1. Real afternoon blue sky
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
    sky.addColorStop(0, '#6EB4E8');
    sky.addColorStop(0.6, '#ACD8F5');
    sky.addColorStop(1, '#E6F4FA');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.58);

    drawSunGlow(ctx, w, h);
    drawRealCloud(ctx, ((t * 6 + w * 0.22) % (w + 260)) - 130, h * 0.13, 52);
    drawRealCloud(ctx, ((t * 4.5 + w * 0.68) % (w + 260)) - 130, h * 0.19, 40);

    // 2. Distant garden hedge & organic sunlit leafy foliage behind fence
    const bushY = h * 0.38;
    for (let i = 0; i < 18; i++) {
      const bx = (w / 15) * i - 30;
      const br = 36 + ((i * 19) % 28);
      const by = bushY + Math.sin(i * 2.3) * 14 - (i % 3) * 10;
      const puffs = [
        [bx - br * 0.48, by + 10, br * 0.65],
        [bx + br * 0.5, by + 8, br * 0.68],
        [bx, by, br]
      ];
      puffs.forEach(([px, py, pr]) => {
        const bg = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.35, 4, px, py, pr);
        bg.addColorStop(0, '#85C664');
        bg.addColorStop(0.6, '#4D8E42');
        bg.addColorStop(1, '#2D5828');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, TAU);
        ctx.fill();
      });
    }

    // 3. Natural Cedar Wooden Garden Fence
    const fenceTop = h * 0.36;
    const fenceBot = h * 0.56;
    const plankW = Math.max(46, Math.floor(w / 22));
    const woodPat = getPattern(ctx, 'wood');
    for (let x = 0; x < w + plankW; x += plankW) {
      const shade = ((x / plankW) % 3) * 6;
      ctx.fillStyle = woodPat || '#B88B5D';
      ctx.fillRect(x, fenceTop, plankW - 3, fenceBot - fenceTop);
      // Warm directional light from left edge of plank + soft shadow on right gap
      ctx.fillStyle = `rgba(255, 240, 210, ${0.14 - shade * 0.008})`;
      ctx.fillRect(x, fenceTop, 5, fenceBot - fenceTop);
      ctx.fillStyle = 'rgba(55, 38, 22, 0.28)';
      ctx.fillRect(x + plankW - 3, fenceTop, 3, fenceBot - fenceTop);
    }
    // Horizontal fence rail + top bevel
    ctx.fillStyle = '#C99E70';
    ctx.fillRect(0, fenceTop, w, 9);
    ctx.fillStyle = 'rgba(65, 42, 22, 0.22)';
    ctx.fillRect(0, fenceTop + 9, w, 6);
    ctx.fillRect(0, fenceBot - 16, w, 12);

    // 4. Lush sunlit backyard grass strip
    const grassY = h * 0.545;
    const dirtY = h * 0.645;
    const gg = ctx.createLinearGradient(0, grassY, 0, dirtY + 20);
    gg.addColorStop(0, '#6BAA48');
    gg.addColorStop(0.5, '#59993D');
    gg.addColorStop(1, '#447A30');
    ctx.fillStyle = gg;
    ctx.fillRect(0, grassY, w, dirtY - grassY + 24);

    // Soft fence cast shadow onto grass (falling down-right!)
    const fs = ctx.createLinearGradient(0, grassY, 0, grassY + 28);
    fs.addColorStop(0, 'rgba(26, 46, 18, 0.34)');
    fs.addColorStop(1, 'rgba(26, 46, 18, 0)');
    ctx.fillStyle = fs;
    ctx.fillRect(0, grassY, w, 28);

    // 5. Real Sunlit Garden Earth & Play-Sand Bed
    const soilPat = getPattern(ctx, 'soil');
    ctx.fillStyle = soilPat || '#8C6B49';
    ctx.fillRect(0, dirtY, w, h - dirtY);

    // Warm golden sunlight wash from upper-left across the ground
    const groundLight = ctx.createLinearGradient(0, dirtY, w * 0.85, h);
    groundLight.addColorStop(0, 'rgba(255, 236, 194, 0.34)');
    groundLight.addColorStop(0.55, 'rgba(220, 186, 138, 0.12)');
    groundLight.addColorStop(1, 'rgba(54, 38, 22, 0.26)');
    ctx.fillStyle = groundLight;
    ctx.fillRect(0, dirtY, w, h - dirtY);

    // Organic grassy edge overlapping soil
    ctx.fillStyle = '#56943B';
    for (let x = -10; x < w + 20; x += 26) {
      const tuftH = 10 + (Math.sin(x * 0.13) * 0.5 + 0.5) * 9;
      ctx.beginPath();
      ctx.moveTo(x, dirtY - 4);
      ctx.quadraticCurveTo(x + 13, dirtY + tuftH, x + 28, dirtY - 3);
      ctx.closePath();
      ctx.fill();
    }

    // 6. Real Terracotta Pot in right background
    drawTerracottaPot(ctx, w * 0.89, h * 0.56, Math.min(w, h) * 0.055);

    // 7. Real Garden Water Faucet on wooden stand (left side!)
    drawGardenFaucet(ctx, w * 0.075, h * 0.565, t, faucetFlow, 'brass');
  }

  function drawSandboxStage(ctx, w, h, t, faucetFlow) {
    // 1. Bright sunny park sky
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.52);
    sky.addColorStop(0, '#5FAEE8');
    sky.addColorStop(0.65, '#A8D8F7');
    sky.addColorStop(1, '#E9F5FC');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.55);

    drawSunGlow(ctx, w, h);
    drawRealCloud(ctx, ((t * 5 + w * 0.3) % (w + 260)) - 130, h * 0.12, 54);
    drawRealCloud(ctx, ((t * 3.8 + w * 0.78) % (w + 260)) - 130, h * 0.17, 38);

    // 2. Park lawn + distant park trees & gentle slide silhouette
    ctx.fillStyle = '#74B257';
    ctx.fillRect(0, h * 0.42, w, h * 0.18);

    // Distant park trees (clean multi-puff organic canopies!)
    [0.18, 0.34, 0.66, 0.85].forEach((tx, idx) => {
      const x = w * tx;
      const y = h * 0.33;
      ctx.fillStyle = '#7C5A3E';
      ctx.fillRect(x - 7, y + 18, 14, h * 0.14);
      const r = 44 + (idx % 2) * 12;
      const puffs = [
        [x - r * 0.55, y + 14, r * 0.65],
        [x + r * 0.55, y + 12, r * 0.68],
        [x, y, r]
      ];
      puffs.forEach(([px, py, pr]) => {
        const tg = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.3, 5, px, py, pr);
        tg.addColorStop(0, '#85C466');
        tg.addColorStop(0.7, '#4E8F43');
        tg.addColorStop(1, '#366830');
        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, TAU);
        ctx.fill();
      });
    });

    // Subtle distant park slide on right
    ctx.save();
    ctx.strokeStyle = '#66879E';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.74, h * 0.46);
    ctx.lineTo(w * 0.74, h * 0.34);
    ctx.lineTo(w * 0.78, h * 0.34);
    ctx.stroke();
    ctx.strokeStyle = '#D96B52';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(w * 0.78, h * 0.34);
    ctx.quadraticCurveTo(w * 0.81, h * 0.43, w * 0.86, h * 0.46);
    ctx.stroke();
    ctx.restore();

    // 3. Timber Sandbox Wooden Border
    const boxY = h * 0.535;
    ctx.fillStyle = '#D6AD78';
    ctx.fillRect(0, boxY, w, 24);
    ctx.fillStyle = '#E8C596';
    ctx.fillRect(0, boxY, w, 7);
    ctx.fillStyle = '#A87D4B';
    ctx.fillRect(0, boxY + 24, w, 12);

    // 4. Fine Sunlit Park Sandbox Floor
    const sandY = boxY + 34;
    const sandPat = getPattern(ctx, 'sand');
    ctx.fillStyle = sandPat || '#DFC394';
    ctx.fillRect(0, sandY, w, h - sandY);

    // Shadow cast by timber border onto sand
    const bs = ctx.createLinearGradient(0, sandY, 0, sandY + 34);
    bs.addColorStop(0, 'rgba(92, 64, 34, 0.32)');
    bs.addColorStop(1, 'rgba(92, 64, 34, 0)');
    ctx.fillStyle = bs;
    ctx.fillRect(0, sandY, w, 34);

    // Dappled tree-leaf sunlight (木漏れ日) gently swaying on the sand
    ctx.save();
    ctx.fillStyle = 'rgba(255, 252, 232, 0.24)';
    for (let i = 0; i < 8; i++) {
      const sx = w * (0.14 + i * 0.11) + Math.sin(t * 0.7 + i) * 10;
      const sy = sandY + h * (0.12 + (i % 3) * 0.1);
      ctx.beginPath();
      ctx.ellipse(sx, sy, 48 + (i % 2) * 18, 20, -0.12, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // Park water tap stand on left
    drawGardenFaucet(ctx, w * 0.075, h * 0.55, t, faucetFlow, 'park');
  }

  function drawBathroomStage(ctx, w, h, t, faucetFlow) {
    // 1. Warm Cream Ceramic Wall Tiles with soft afternoon light
    const wallH = h * 0.57;
    const wg = ctx.createLinearGradient(0, 0, w, wallH);
    wg.addColorStop(0, '#F7F5EE');
    wg.addColorStop(0.5, '#EAE8DF');
    wg.addColorStop(1, '#DADAD2');
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, w, wallH);

    // Tile grid lines
    const tile = 68;
    ctx.strokeStyle = 'rgba(155, 165, 170, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= w; x += tile) {
      ctx.moveTo(x, 0); ctx.lineTo(x, wallH);
    }
    for (let y = 0; y <= wallH; y += tile) {
      ctx.moveTo(0, y); ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Soft frosted bathroom window on upper-left casting warm diagonal sunlight
    const winX = w * 0.24;
    const winY = h * 0.12;
    const winW = Math.min(260, w * 0.24);
    const winH = h * 0.28;
    ctx.save();
    ctx.fillStyle = '#F7FBFF';
    ctx.fillRect(winX, winY, winW, winH);
    // Frosted glass soft glow
    const fg = ctx.createLinearGradient(winX, winY, winX + winW, winY + winH);
    fg.addColorStop(0, 'rgba(255, 253, 238, 0.92)');
    fg.addColorStop(1, 'rgba(205, 232, 248, 0.72)');
    ctx.fillStyle = fg;
    ctx.fillRect(winX + 6, winY + 6, winW - 12, winH - 12);
    ctx.strokeStyle = '#B8C4CC';
    ctx.lineWidth = 8;
    ctx.strokeRect(winX, winY, winW, winH);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(winX + winW * 0.5, winY);
    ctx.lineTo(winX + winW * 0.5, winY + winH);
    ctx.stroke();

    // Diagonal sunbeam slanting across tiles
    ctx.fillStyle = 'rgba(255, 252, 235, 0.18)';
    ctx.beginPath();
    ctx.moveTo(winX, winY + winH);
    ctx.lineTo(winX + winW, winY);
    ctx.lineTo(winX + winW + 240, h);
    ctx.lineTo(winX + 120, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2. Porcelain Bath Deck / Tub Rim & Glossy Wet Floor
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, wallH - 6, w, 16);
    ctx.fillStyle = 'rgba(130, 152, 165, 0.24)';
    ctx.fillRect(0, wallH + 10, w, 8);

    const floorG = ctx.createLinearGradient(0, wallH + 10, 0, h);
    floorG.addColorStop(0, '#E3EEF2');
    floorG.addColorStop(0.5, '#D2E5EC');
    floorG.addColorStop(1, '#BCD7E2');
    ctx.fillStyle = floorG;
    ctx.fillRect(0, wallH + 10, w, h - wallH);

    // Subtle floor tile lines
    ctx.strokeStyle = 'rgba(120, 150, 168, 0.24)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 84) {
      ctx.moveTo(x, wallH + 12); ctx.lineTo(x, h);
    }
    for (let y = wallH + 12; y <= h; y += 64) {
      ctx.moveTo(0, y); ctx.lineTo(w, y);
    }
    ctx.stroke();

    // 3. Shiny Chrome Bath Faucet on left wall
    drawGardenFaucet(ctx, w * 0.085, h * 0.53, t, faucetFlow, 'chrome');
  }

  function drawTerracottaPot(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    // Cast shadow to lower-right
    ctx.fillStyle = 'rgba(42, 34, 24, 0.24)';
    ctx.beginPath();
    ctx.ellipse(s * 0.25, s * 0.92, s * 0.95, s * 0.24, 0, 0, TAU);
    ctx.fill();

    // Leaves sprouting out
    ctx.fillStyle = '#4B8E42';
    ctx.beginPath();
    ctx.ellipse(-s * 0.28, -s * 0.55, s * 0.22, s * 0.52, -0.35, 0, TAU);
    ctx.ellipse(s * 0.22, -s * 0.62, s * 0.22, s * 0.55, 0.28, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#6FB55A';
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.68, s * 0.18, s * 0.5, 0, 0, TAU);
    ctx.fill();

    // Pot body with directional light gradient
    const pg = ctx.createLinearGradient(-s * 0.7, 0, s * 0.7, 0);
    pg.addColorStop(0, '#D98559');
    pg.addColorStop(0.35, '#C46C42');
    pg.addColorStop(1, '#8A4628');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(-s * 0.65, -s * 0.12);
    ctx.lineTo(s * 0.65, -s * 0.12);
    ctx.lineTo(s * 0.48, s * 0.9);
    ctx.lineTo(-s * 0.48, s * 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#CF784C';
    ctx.beginPath();
    ctx.roundRect(-s * 0.74, -s * 0.3, s * 1.48, s * 0.24, 4);
    ctx.fill();
    ctx.restore();
  }

  function drawGardenFaucet(ctx, x, y, t, faucetFlow, style) {
    ctx.save();
    ctx.translate(x, y);

    if (style !== 'chrome') {
      // Wooden or park stand post
      ctx.fillStyle = 'rgba(35, 28, 20, 0.24)';
      ctx.beginPath();
      ctx.ellipse(10, 86, 26, 9, 0, 0, TAU);
      ctx.fill();

      const pg = ctx.createLinearGradient(-16, 0, 16, 0);
      if (style === 'park') {
        pg.addColorStop(0, '#6AA6C9');
        pg.addColorStop(0.5, '#4A82A6');
        pg.addColorStop(1, '#315975');
      } else {
        pg.addColorStop(0, '#9E7752');
        pg.addColorStop(0.5, '#7C5A3B');
        pg.addColorStop(1, '#543B25');
      }
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.roundRect(-14, -64, 28, 150, 5);
      ctx.fill();
    } else {
      // Chrome wall plate
      ctx.fillStyle = '#B8C6CE';
      ctx.beginPath();
      ctx.arc(-6, -42, 16, 0, TAU);
      ctx.fill();
    }

    // Metallic pipe & curved spout
    const mg = ctx.createLinearGradient(0, -56, 0, -28);
    if (style === 'brass') {
      mg.addColorStop(0, '#E8CA7E');
      mg.addColorStop(0.5, '#BA9547');
      mg.addColorStop(1, '#785D25');
    } else {
      mg.addColorStop(0, '#FFFFFF');
      mg.addColorStop(0.45, '#C4D0D8');
      mg.addColorStop(1, '#7D8E99');
    }
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.roundRect(-6, -48, 46, 12, 5);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(30, -46, 12, 24, 5);
    ctx.fill();

    // Faucet cross handle
    ctx.fillStyle = style === 'brass' ? '#C94F42' : '#5399C6';
    ctx.beginPath();
    ctx.roundRect(0, -64, 24, 7, 3);
    ctx.fill();
    ctx.fillStyle = mg;
    ctx.fillRect(9, -58, 6, 12);

    // Subtle real water drip/stream hanging from nozzle
    const dripY = -20 + ((t * 48) % 28);
    ctx.fillStyle = 'rgba(130, 218, 248, 0.85)';
    ctx.beginPath();
    ctx.ellipse(36, dripY, 3, 5, 0, 0, TAU);
    ctx.fill();

    if (faucetFlow > 0.05) {
      ctx.strokeStyle = `rgba(175, 236, 255, ${Math.min(0.92, faucetFlow)})`;
      ctx.lineWidth = 6 * Math.min(1, faucetFlow);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(36, -22);
      ctx.quadraticCurveTo(44, 24, 38 + Math.sin(t * 16) * 3, 74);
      ctx.stroke();
    }
    ctx.restore();
  }

  // =========================================================
  // REAL SUNLIT RAINBOW + GIANT WATER GUSHER + POND / MEADOW / FOAM
  // =========================================================
  function drawRealRainbow(ctx, w, h, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha * 0.44;
    const cx = w * 0.56;
    const cy = h * 0.72;
    const baseR = Math.min(w, h) * 0.64;
    const bands = ['#FF6B6B', '#FFA94D', '#FFE066', '#69DB7C', '#4DABF7', '#5C7CFA', '#B197FC'];
    ctx.filter = 'blur(4px)';
    bands.forEach((col, i) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR - i * 9, Math.PI * 1.06, Math.PI * 1.94);
      ctx.stroke();
    });
    ctx.filter = 'none';
    ctx.restore();
  }

  function drawFloodSurface(ctx, w, h, roomIdx, floodLevel, t, ripples, originX = w * 0.35) {
    if (floodLevel <= 0.01) return;

    ctx.save();
    if (roomIdx === 2) {
      // BATHROOM: ONE crisp, sculptural snowy-white mountain of real bath foam swelling from the hole!
      const baseSurfaceY = h * (0.94 - floodLevel * 0.34);

      // Soft warm bathwater shadow right beneath the foam mound
      const wg = ctx.createLinearGradient(0, baseSurfaceY + 26, 0, h);
      wg.addColorStop(0, 'rgba(195, 226, 238, 0.55)');
      wg.addColorStop(1, 'rgba(130, 186, 210, 0.72)');
      ctx.fillStyle = wg;
      ctx.fillRect(0, baseSurfaceY + 24, w, h - baseSurfaceY);

      // Sculptural billowing snowy-white foam silhouette (tallest over the soapy hole!)
      const layers = [
        { step: 68, yOff: 26, baseR: 46, amp: 14, tint: '#DCECF4' },
        { step: 52, yOff: 6,  baseR: 36, amp: 16, tint: '#FFFFFF' }
      ];
      layers.forEach((layer, li) => {
        for (let i = -1; i <= Math.ceil(w / layer.step) + 1; i++) {
          const x = i * layer.step + Math.sin(i * 2.7 + li) * 12;
          // Natural dome peak above the source basin hole
          const distFromOrigin = Math.abs(x - originX) / (w * 0.48);
          const peakLift = Math.max(0, 1 - distFromOrigin * distFromOrigin) * 52 * floodLevel;
          const r = (layer.baseR + (Math.sin(i * 2.1 + li * 3) * 0.5 + 0.5) * layer.amp) * (0.45 + 0.55 * floodLevel);
          const bob = Math.sin(t * 1.5 + i * 0.9) * 2.2;
          const cy = baseSurfaceY + layer.yOff - peakLift + bob;
          const g = ctx.createRadialGradient(x - r * 0.34, cy - r * 0.36, 4, x, cy, r);
          g.addColorStop(0, '#FFFFFF');
          g.addColorStop(0.68, li === 1 ? 'rgba(245, 250, 254, 0.96)' : 'rgba(225, 240, 248, 0.92)');
          g.addColorStop(1, 'rgba(176, 208, 224, 0.72)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, cy, r, 0, TAU);
          ctx.fill();
        }
      });
      ctx.restore();
      return;
    }

    // PARK SANDBOX: ONE calm, crystal-clear sky-reflecting pool of water filling the dry sandbox!
    const baseSurfaceY = h * (0.94 - floodLevel * 0.27);
    ctx.beginPath();
    ctx.moveTo(0, baseSurfaceY);
    for (let x = 0; x <= w + 40; x += 40) {
      const wy = baseSurfaceY + Math.sin(x * 0.014 + t * 2.2) * 3.8 + Math.cos(x * 0.028 - t * 1.6) * 1.8;
      ctx.lineTo(x, wy);
    }
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();

    const wg = ctx.createLinearGradient(0, baseSurfaceY, 0, h);
    wg.addColorStop(0, 'rgba(135, 214, 244, 0.74)');
    wg.addColorStop(0.45, 'rgba(66, 166, 206, 0.64)');
    wg.addColorStop(1, 'rgba(38, 122, 162, 0.72)');
    ctx.fillStyle = wg;
    ctx.fill();

    // Razor-sharp white sunlit waterline
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let x = 0; x <= w + 40; x += 40) {
      const wy = baseSurfaceY + Math.sin(x * 0.014 + t * 2.2) * 3.8 + Math.cos(x * 0.028 - t * 1.6) * 1.8;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();

    // Expanding circular ripples where the user taps or objects splash
    ripples.forEach((rp) => {
      const a = Math.max(0, 1 - rp.progress);
      ctx.strokeStyle = `rgba(255, 255, 255, ${a * 0.82})`;
      ctx.lineWidth = 2.4 * a + 0.8;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.34, 0, 0, TAU);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawBloomedFlowers(ctx, flowers, t) {
    flowers.forEach((fl) => {
      const p = Math.min(1, fl.growth);
      if (p <= 0.01) return;
      const ease = 1 - Math.pow(1 - p, 3);
      const sway = Math.sin(t * 2.2 + fl.seed) * 4 * ease;
      const stemH = fl.height * ease;

      ctx.save();
      ctx.translate(fl.x, fl.y);
      // Natural stem
      ctx.strokeStyle = '#43843A';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(sway * 0.5, -stemH * 0.5, sway, -stemH);
      ctx.stroke();

      // Leaves
      if (ease > 0.35) {
        ctx.fillStyle = '#5CA34B';
        ctx.beginPath();
        ctx.ellipse(-6 + sway * 0.3, -stemH * 0.42, 8 * ease, 3.6 * ease, -0.5, 0, TAU);
        ctx.ellipse(6 + sway * 0.3, -stemH * 0.34, 8 * ease, 3.6 * ease, 0.5, 0, TAU);
        ctx.fill();
      }

      // Real flower head (tulip / daisy / dandelion)
      if (ease > 0.45) {
        const bs = (ease - 0.45) / 0.55;
        ctx.translate(sway, -stemH);
        ctx.scale(bs, bs);
        if (fl.kind === 'tulip') {
          ctx.fillStyle = fl.color;
          ctx.beginPath();
          ctx.moveTo(-10, -2);
          ctx.quadraticCurveTo(-12, -16, -4, -18);
          ctx.lineTo(0, -10);
          ctx.lineTo(4, -18);
          ctx.quadraticCurveTo(12, -16, 10, -2);
          ctx.quadraticCurveTo(0, 4, -10, -2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.beginPath();
          ctx.ellipse(-4, -9, 3, 6, -0.2, 0, TAU);
          ctx.fill();
        } else if (fl.kind === 'daisy') {
          ctx.fillStyle = '#FFFDF7';
          for (let i = 0; i < 8; i++) {
            const a = (i * TAU) / 8;
            ctx.beginPath();
            ctx.ellipse(Math.cos(a) * 8, Math.sin(a) * 8, 5.2, 2.6, a, 0, TAU);
            ctx.fill();
          }
          ctx.fillStyle = '#E8B838';
          ctx.beginPath();
          ctx.arc(0, 0, 4.5, 0, TAU);
          ctx.fill();
        } else {
          // Real golden dandelion bloom
          ctx.fillStyle = '#F2C53D';
          for (let i = 0; i < 12; i++) {
            const a = (i * TAU) / 12;
            ctx.beginPath();
            ctx.ellipse(Math.cos(a) * 6, Math.sin(a) * 6, 5, 2, a, 0, TAU);
            ctx.fill();
          }
          ctx.fillStyle = '#D99E1E';
          ctx.beginPath();
          ctx.arc(0, 0, 3.6, 0, TAU);
          ctx.fill();
        }
      }
      ctx.restore();
    });
  }

  function drawGusherFountain(ctx, gusher, w, h, t) {
    if (!gusher || gusher.power <= 0.02) return;
    const p = gusher.power; // 0..1
    const x = gusher.x;
    const baseY = gusher.y;
    const topY = baseY - (h * 0.56) * p;
    const colW = (20 + gusher.hole.r * 0.32) * p;

    ctx.save();
    // Clean vertical translucent water column with sharp sunlit silhouette
    const cg = ctx.createLinearGradient(x - colW, 0, x + colW, 0);
    cg.addColorStop(0, 'rgba(92, 188, 224, 0.84)');
    cg.addColorStop(0.28, 'rgba(244, 253, 255, 0.96)');
    cg.addColorStop(0.68, 'rgba(84, 182, 220, 0.9)');
    cg.addColorStop(1, 'rgba(42, 134, 178, 0.82)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(x - colW * 0.74, baseY);
    ctx.quadraticCurveTo(x - colW * 0.48 + Math.sin(t * 20) * 2.5, (baseY + topY) * 0.5, x - colW * 0.92, topY + 14);
    ctx.quadraticCurveTo(x, topY - 18 * p, x + colW * 0.92, topY + 14);
    ctx.quadraticCurveTo(x + colW * 0.48 + Math.cos(t * 18) * 2.5, (baseY + topY) * 0.5, x + colW * 0.74, baseY);
    ctx.closePath();
    ctx.fill();

    // Subtle crisp vertical water-flow highlight line inside column
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 4 * p;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - colW * 0.24, baseY - 12);
    ctx.lineTo(x - colW * 0.28, topY + 18);
    ctx.stroke();

    // Two clean symmetrical parabolic falling water arcs (zero clutter!)
    for (let s = -1; s <= 1; s += 2) {
      const spread = 115 * p * s;
      ctx.strokeStyle = 'rgba(220, 248, 255, 0.85)';
      ctx.lineWidth = 7 * p;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + s * colW * 0.35, topY + 12);
      ctx.quadraticCurveTo(
        x + spread * 0.68,
        topY - 26 * p + Math.sin(t * 12) * 3,
        x + spread * 1.05,
        baseY + 8
      );
      ctx.stroke();
    }

    // Crisp foaming top crown (where the red rubber ball balances!)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    for (let i = -2; i <= 2; i++) {
      const cx = x + i * colW * 0.36;
      const cy = topY + 4 + Math.sin(t * 18 + i * 1.5) * 3;
      ctx.beginPath();
      ctx.arc(cx, cy, (9 + (2 - Math.abs(i)) * 3) * p, 0, TAU);
      ctx.fill();
    }

    // Crisp foaming base collar inside the hole
    ctx.fillStyle = 'rgba(248, 254, 255, 0.92)';
    for (let i = -2; i <= 2; i++) {
      const bx = x + i * colW * 0.45 + Math.sin(t * 16 + i) * 3;
      const by = baseY + Math.cos(t * 14 + i * 2) * 2;
      ctx.beginPath();
      ctx.arc(bx, by, (10 + (2 - Math.abs(i)) * 3) * p, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // =========================================================
  // REAL PHYSICAL HOLES (3D Perspective Recessed Pit + Directional Shadow!)
  // =========================================================
  function getHoleHandlePos(hole) {
    const r = hole.r * hole.bounceScale;
    const ry = r * 0.64;
    return {
      x: hole.x + r * 0.94,
      y: hole.y + ry * 0.38
    };
  }

  function drawHole(ctx, hole, t, roomIdx, pressureInfo = null) {
    const r = hole.r * hole.bounceScale;
    const ry = r * 0.64;

    ctx.save();

    // 1. Damp wet soil/sand dark halo when water or pressure is present
    if (hole.kind === 'water' || (pressureInfo && pressureInfo.level > 0)) {
      const wetAmt = hole.kind === 'water' ? 0.35 + (pressureInfo ? pressureInfo.level * 0.08 : 0) : 0.2;
      const wg = ctx.createRadialGradient(hole.x, hole.y, r * 0.8, hole.x, hole.y, r * (1.28 + wetAmt * 0.35));
      wg.addColorStop(0, `rgba(48, 36, 22, ${roomIdx === 2 ? 0.14 : 0.34})`);
      wg.addColorStop(1, 'rgba(48, 36, 22, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.ellipse(hole.x, hole.y, r * (1.28 + wetAmt * 0.35), ry * (1.28 + wetAmt * 0.35), 0, 0, TAU);
      ctx.fill();
    }

    // 2. Displaced outer mound/rim (earth/sand berm or tiled basin lip)
    const rimGrad = ctx.createLinearGradient(hole.x - r, hole.y - ry, hole.x + r, hole.y + ry);
    if (roomIdx === 2) {
      rimGrad.addColorStop(0, '#FFFFFF');
      rimGrad.addColorStop(1, '#98B4C2');
    } else if (hole.kind === 'sand' || roomIdx === 1) {
      rimGrad.addColorStop(0, '#F0DAB0');
      rimGrad.addColorStop(0.55, '#CFA972');
      rimGrad.addColorStop(1, '#8A673D');
    } else {
      rimGrad.addColorStop(0, '#AC8963');
      rimGrad.addColorStop(0.55, '#7D5C3E');
      rimGrad.addColorStop(1, '#4C3522');
    }
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.ellipse(hole.x, hole.y + 3, r * 1.11, ry * 1.14, 0, 0, TAU);
    ctx.fill();

    // 3. Recessed Pit Interior (Clipped Ellipse)
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(hole.x, hole.y, r, ry, 0, 0, TAU);
    ctx.clip();

    if (hole.kind === 'water') {
      // Shaded earth pit walls
      ctx.fillStyle = '#3B2B1C';
      ctx.fillRect(hole.x - r, hole.y - ry, r * 2, ry * 2);

      // Rising water level inside the pit based on pressureInfo!
      const lv = pressureInfo ? pressureInfo.level / pressureInfo.max : 0.35;
      const waterTopOffset = (1 - Math.min(1, lv)) * ry * 0.34;
      const wg = ctx.createRadialGradient(
        hole.x - r * 0.2,
        hole.y - ry * 0.15 + waterTopOffset,
        r * 0.1,
        hole.x,
        hole.y + waterTopOffset,
        r * 1.05
      );
      wg.addColorStop(0, '#B5EEFF');
      wg.addColorStop(0.45, '#47ABD1');
      wg.addColorStop(1, '#1B5E82');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.ellipse(hole.x, hole.y + waterTopOffset, r * 0.98, ry * 0.96, 0, 0, TAU);
      ctx.fill();

      // Animated real water ripples inside hole
      const ripSpeed = 1.6 + lv * 2.8;
      for (let i = 0; i < 2; i++) {
        const u = ((t * ripSpeed * 0.45) + i * 0.5) % 1;
        ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - u) * 0.68})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(hole.x, hole.y + waterTopOffset * 0.7, r * (0.18 + u * 0.72), ry * (0.18 + u * 0.72), 0, 0, TAU);
        ctx.stroke();
      }

      // Sky reflection sheen on upper-left water surface
      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.beginPath();
      ctx.ellipse(hole.x - r * 0.28, hole.y - ry * 0.25 + waterTopOffset * 0.5, r * 0.32, ry * 0.16, -0.25, 0, TAU);
      ctx.fill();

      // Gurgling rising water bubbles at higher pressure!
      if (pressureInfo && pressureInfo.level >= 2) {
        const bCount = pressureInfo.level * 2;
        for (let i = 0; i < bCount; i++) {
          const bx = hole.x + Math.sin(t * 5 + i * 2.1) * r * 0.48;
          const by = hole.y + Math.cos(t * 4.2 + i * 1.7) * ry * 0.38;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.fillStyle = 'rgba(225, 250, 255, 0.4)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(bx, by, 3.5 + (i % 3) * 2.2, 0, TAU);
          ctx.fill();
          ctx.stroke();
        }
      }
    } else if (hole.kind === 'sand') {
      const sg = ctx.createRadialGradient(hole.x + r * 0.12, hole.y + ry * 0.18, r * 0.15, hole.x, hole.y, r);
      sg.addColorStop(0, '#4E3820');
      sg.addColorStop(0.55, '#997546');
      sg.addColorStop(1, '#D8B782');
      ctx.fillStyle = sg;
      ctx.fillRect(hole.x - r, hole.y - ry, r * 2, ry * 2);
      // Shaded tunnel mouth deeper in pit
      ctx.fillStyle = 'rgba(32, 22, 12, 0.55)';
      ctx.beginPath();
      ctx.ellipse(hole.x, hole.y + ry * 0.08, r * 0.45, ry * 0.42, 0, 0, TAU);
      ctx.fill();
    } else if (hole.kind === 'soil') {
      const eg = ctx.createRadialGradient(hole.x + r * 0.1, hole.y + ry * 0.15, r * 0.1, hole.x, hole.y, r);
      eg.addColorStop(0, '#2A1B10');
      eg.addColorStop(0.55, '#593D26');
      eg.addColorStop(1, '#846142');
      ctx.fillStyle = eg;
      ctx.fillRect(hole.x - r, hole.y - ry, r * 2, ry * 2);
      // Real little green sprout peeking inside moist earth!
      ctx.strokeStyle = '#5CA84A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(hole.x - r * 0.15, hole.y + ry * 0.35);
      ctx.quadraticCurveTo(hole.x - r * 0.12, hole.y, hole.x - r * 0.08, hole.y - ry * 0.15);
      ctx.stroke();
      ctx.fillStyle = '#74C45E';
      ctx.beginPath();
      ctx.ellipse(hole.x - r * 0.22, hole.y - ry * 0.18, 10, 5, -0.4, 0, TAU);
      ctx.ellipse(hole.x + r * 0.06, hole.y - ry * 0.2, 10, 5, 0.4, 0, TAU);
      ctx.fill();
    } else if (hole.kind === 'foam') {
      const fg = ctx.createRadialGradient(hole.x - r * 0.2, hole.y - ry * 0.2, 6, hole.x, hole.y, r);
      fg.addColorStop(0, '#FFFFFF');
      fg.addColorStop(0.55, '#D4F2FC');
      fg.addColorStop(1, '#79BBD4');
      ctx.fillStyle = fg;
      ctx.fillRect(hole.x - r, hole.y - ry, r * 2, ry * 2);
      for (let i = 0; i < 9; i++) {
        const a = (i * TAU) / 9 + t * 0.4;
        const fx = hole.x + Math.cos(a) * r * 0.45;
        const fy = hole.y + Math.sin(a) * ry * 0.42;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.strokeStyle = 'rgba(130, 195, 224, 0.65)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(fx, fy, 8 + (i % 3) * 4, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Realistic directional inner rim shadow (upper-left shaded, lower-right sunlit!)
    ctx.strokeStyle = 'rgba(28, 20, 12, 0.48)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(hole.x + 2, hole.y + 3, r, ry, 0, Math.PI * 0.95, Math.PI * 1.95);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 246, 220, 0.42)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(hole.x - 1, hole.y - 1, r, ry, 0, 0.05 * Math.PI, 0.92 * Math.PI);
    ctx.stroke();

    ctx.restore();

    // 4. Crisp, clear physical readiness cue when pressure is READY (5/5)!
    if (pressureInfo && pressureInfo.ready) {
      if (hole.kind === 'foam') {
        // Plump snowy white foam dome cresting cleanly over the basin rim!
        for (let i = -1; i <= 1; i++) {
          const fx = hole.x + i * r * 0.32;
          const fy = hole.y - 10 - (1 - Math.abs(i)) * 12 + Math.sin(t * 5 + i) * 2.5;
          const fr = 18 + (1 - Math.abs(i)) * 7;
          const g = ctx.createRadialGradient(fx - 5, fy - 5, 2, fx, fy, fr);
          g.addColorStop(0, '#FFFFFF');
          g.addColorStop(0.75, 'rgba(240, 248, 254, 0.95)');
          g.addColorStop(1, 'rgba(182, 214, 230, 0.72)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(fx, fy, fr, 0, TAU);
          ctx.fill();
        }
      } else {
        const jetH = 26 + Math.abs(Math.sin(t * 9)) * 22;
        ctx.strokeStyle = 'rgba(195, 244, 255, 0.92)';
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(hole.x, hole.y);
        ctx.lineTo(hole.x + Math.sin(t * 12) * 3, hole.y - jetH);
        ctx.stroke();

        const rip = (t * 0.9) % 1;
        ctx.strokeStyle = `rgba(110, 212, 245, ${(1 - rip) * 0.8})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(hole.x, hole.y, r + 6 + rip * 28, ry + 4 + rip * 18, 0, 0, TAU);
        ctx.stroke();
      }
    }

    // 5. Discreet frosted-glass 1-finger resize handle on right edge
    const hp = getHoleHandlePos(hole);
    ctx.save();
    ctx.translate(hp.x, hp.y);
    ctx.fillStyle = 'rgba(255, 253, 248, 0.88)';
    ctx.strokeStyle = 'rgba(92, 76, 58, 0.45)';
    ctx.lineWidth = 2;
    ctx.shadowColor = 'rgba(0,0,0,0.16)';
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = '#5A4A38';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-5.5, 0); ctx.lineTo(5.5, 0);
    ctx.moveTo(-2.5, -3); ctx.lineTo(-5.8, 0); ctx.lineTo(-2.5, 3);
    ctx.moveTo(2.5, -3); ctx.lineTo(5.8, 0); ctx.lineTo(2.5, 3);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  // =========================================================
  // REAL EVERYDAY OBJECTS & REAL ANIMALS (Consistent Sun Lighting & Shadows!)
  // =========================================================
  function drawObject(ctx, obj, t, lookTarget = null) {
    ctx.save();
    ctx.translate(obj.x, obj.y);

    // 1. Realistic grounded contact shadow + directional cast shadow (falling to lower-right!)
    const heightAboveFloor = Math.max(0, obj.shadowY - obj.y);
    const shadowScale = Math.max(0.38, 1 - heightAboveFloor / 360);
    ctx.save();
    ctx.translate(8 + heightAboveFloor * 0.14, heightAboveFloor + obj.baseR * 0.72);
    ctx.fillStyle = `rgba(38, 30, 22, ${0.26 * shadowScale})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, obj.baseR * 0.86 * shadowScale, obj.baseR * 0.25 * shadowScale, 0, 0, TAU);
    ctx.fill();
    // Caustic light spot inside glass marble's shadow!
    if (obj.type === 'marble') {
      ctx.fillStyle = `rgba(140, 226, 255, ${0.42 * shadowScale})`;
      ctx.beginPath();
      ctx.ellipse(4, 0, obj.baseR * 0.32 * shadowScale, obj.baseR * 0.1 * shadowScale, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    ctx.rotate(obj.angle);
    ctx.scale(obj.sx, obj.sy);

    drawObjectArt(ctx, obj, t, lookTarget);

    // Subtle wet glistening sheen when recently splashed!
    if (obj.wetTimer > 0) {
      ctx.fillStyle = `rgba(220, 248, 255, ${Math.min(0.5, obj.wetTimer * 0.25)})`;
      ctx.beginPath();
      ctx.arc(-obj.baseR * 0.25, -obj.baseR * 0.22, 4.5, 0, TAU);
      ctx.arc(obj.baseR * 0.18, -obj.baseR * 0.1, 3, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawObjectArt(ctx, obj, t, lookTarget) {
    const type = obj.type;
    switch (type) {
      case 'marble': {
        const r = 24;
        // Translucent real glass sphere
        const g = ctx.createRadialGradient(-r * 0.35, -r * 0.35, 2, 0, 0, r);
        g.addColorStop(0, '#E8FBFF');
        g.addColorStop(0.4, '#5BC2E8');
        g.addColorStop(0.82, '#1D6B99');
        g.addColorStop(1, '#124061');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TAU);
        ctx.fill();
        // Inner cat's-eye ribbon swirl
        ctx.fillStyle = 'rgba(255, 224, 130, 0.72)';
        ctx.beginPath();
        ctx.ellipse(2, 2, r * 0.62, r * 0.22, 0.45, 0, TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(130, 240, 220, 0.65)';
        ctx.beginPath();
        ctx.ellipse(-2, -1, r * 0.54, r * 0.16, 0.45, 0, TAU);
        ctx.fill();
        // Crisp sunlit specular reflection
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.38, -r * 0.38, 6.5, 3.8, -0.6, 0, TAU);
        ctx.fill();
        break;
      }

      case 'ball': {
        const r = 34;
        const g = ctx.createRadialGradient(-r * 0.35, -r * 0.35, 3, 0, 0, r);
        g.addColorStop(0, '#FF9B8E');
        g.addColorStop(0.35, '#E44D42');
        g.addColorStop(0.85, '#AA2721');
        g.addColorStop(1, '#781915');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TAU);
        ctx.fill();
        // Subtle rubber play-ball stripe
        ctx.strokeStyle = 'rgba(255, 248, 232, 0.72)';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.95, -0.45, 0.45);
        ctx.stroke();
        // Glossy sunlight highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.34, -r * 0.36, 11, 6.5, -0.55, 0, TAU);
        ctx.fill();
        break;
      }

      case 'wateringcan': {
        // Real galvanized/blue garden watering can with brass rose
        ctx.save();
        // Curved rear handle
        ctx.strokeStyle = '#2A638A';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(24, -2, 18, -Math.PI * 0.68, Math.PI * 0.55);
        ctx.stroke();
        // Long angled spout
        const sp = ctx.createLinearGradient(-46, -24, -14, 14);
        sp.addColorStop(0, '#6AB5E0');
        sp.addColorStop(1, '#2B6E99');
        ctx.fillStyle = sp;
        ctx.beginPath();
        ctx.moveTo(-22, 16);
        ctx.lineTo(-50, -14);
        ctx.lineTo(-42, -21);
        ctx.lineTo(-16, 0);
        ctx.closePath();
        ctx.fill();
        // Brass watering rose head
        const rose = ctx.createLinearGradient(-56, -26, -40, -10);
        rose.addColorStop(0, '#F5D684');
        rose.addColorStop(1, '#9E7B30');
        ctx.fillStyle = rose;
        ctx.beginPath();
        ctx.ellipse(-48, -19, 6, 11, 0.72, 0, TAU);
        ctx.fill();
        // Cylindrical body with sunlit cylindrical shading
        const bg = ctx.createLinearGradient(-26, 0, 26, 0);
        bg.addColorStop(0, '#78C2EB');
        bg.addColorStop(0.32, '#4A99C9');
        bg.addColorStop(0.8, '#2C6F9C');
        bg.addColorStop(1, '#1E5175');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.roundRect(-24, -18, 48, 46, 8);
        ctx.fill();
        // Specular metal band
        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.fillRect(-15, -16, 7, 42);
        // Top opening ellipse
        ctx.fillStyle = '#1E4C6E';
        ctx.beginPath();
        ctx.ellipse(0, -18, 22, 6, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
        break;
      }

      case 'acorn': {
        // Glossy chestnut acorn body
        const ag = ctx.createRadialGradient(-6, 4, 2, 0, 8, 22);
        ag.addColorStop(0, '#C48347');
        ag.addColorStop(0.55, '#8A4E22');
        ag.addColorStop(1, '#522C10');
        ctx.fillStyle = ag;
        ctx.beginPath();
        ctx.ellipse(0, 7, 17, 20, 0, 0, TAU);
        ctx.fill();
        // Little pointed tip
        ctx.beginPath();
        ctx.moveTo(-3, 25); ctx.lineTo(0, 30); ctx.lineTo(3, 25);
        ctx.fill();
        // Glossy sunlight reflection
        ctx.fillStyle = 'rgba(255, 240, 214, 0.48)';
        ctx.beginPath();
        ctx.ellipse(-6, 6, 4, 8, -0.2, 0, TAU);
        ctx.fill();
        // Textured woody acorn cap
        const cg = ctx.createLinearGradient(-18, -14, 18, 0);
        cg.addColorStop(0, '#9E734B');
        cg.addColorStop(1, '#5B3E24');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, -4, 19, Math.PI, 0);
        ctx.quadraticCurveTo(0, 2, -19, -4);
        ctx.fill();
        // Tiny stem
        ctx.strokeStyle = '#5B3E24';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -22); ctx.lineTo(3, -30);
        ctx.stroke();
        break;
      }

      case 'dandelion': {
        // Real dandelion seed-head puffball
        ctx.strokeStyle = '#538D40';
        ctx.lineWidth = 4.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 34);
        ctx.quadraticCurveTo(-3, 12, 0, -6);
        ctx.stroke();
        // Translucent downy seed sphere
        const dg = ctx.createRadialGradient(-5, -14, 3, 0, -10, 24);
        dg.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
        dg.addColorStop(0.65, 'rgba(244, 246, 238, 0.72)');
        dg.addColorStop(1, 'rgba(235, 240, 230, 0.12)');
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.arc(0, -10, 24, 0, TAU);
        ctx.fill();
        // Delicate radial filaments
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 16; i++) {
          const a = (i * TAU) / 16;
          ctx.beginPath();
          ctx.moveTo(0, -10);
          ctx.lineTo(Math.cos(a) * 21, -10 + Math.sin(a) * 21);
          ctx.stroke();
        }
        ctx.fillStyle = '#8F7B58';
        ctx.beginPath();
        ctx.arc(0, -10, 5, 0, TAU);
        ctx.fill();
        break;
      }

      case 'cat': {
        // Real sitting calico cat (natural proportions, realistic eyes tracking balls!)
        const tailWag = Math.sin(t * 2.4 + obj.seed) * 8;
        // Plush tail curving behind
        ctx.strokeStyle = '#3B3432';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(22, 22);
        ctx.quadraticCurveTo(46, 16 + tailWag, 42, -6 + tailWag * 0.7);
        ctx.stroke();

        // Body with soft warm cream fur shading
        const bg = ctx.createRadialGradient(-12, -4, 4, 2, 10, 38);
        bg.addColorStop(0, '#FFFBF4');
        bg.addColorStop(0.7, '#EFE6D8');
        bg.addColorStop(1, '#CFC2B0');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.ellipse(2, 12, 30, 25, 0, 0, TAU);
        ctx.fill();

        // Calico patches on body (warm ginger + charcoal)
        ctx.fillStyle = '#D98542';
        ctx.beginPath();
        ctx.ellipse(16, 8, 14, 12, 0.3, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#3B3432';
        ctx.beginPath();
        ctx.ellipse(22, 18, 9, 8, 0, 0, TAU);
        ctx.fill();

        // Front tucked paws
        ctx.fillStyle = '#FAF5EC';
        ctx.beginPath();
        ctx.ellipse(-10, 31, 9, 5.5, 0, 0, TAU);
        ctx.ellipse(8, 31, 9, 5.5, 0, 0, TAU);
        ctx.fill();

        // Head
        const hg = ctx.createRadialGradient(-14, -22, 3, -6, -14, 25);
        hg.addColorStop(0, '#FFFDF9');
        hg.addColorStop(0.75, '#EDE4D5');
        hg.addColorStop(1, '#CFC0AC');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.ellipse(-6, -15, 22, 19, 0, 0, TAU);
        ctx.fill();

        // Calico patch over right ear/forehead
        ctx.fillStyle = '#D98542';
        ctx.beginPath();
        ctx.arc(6, -24, 12, 0, TAU);
        ctx.fill();

        // Pointed cat ears with soft pink inner ear
        ctx.fillStyle = '#3B3432';
        ctx.beginPath();
        ctx.moveTo(-24, -22); ctx.lineTo(-22, -40); ctx.lineTo(-10, -31); ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#D98542';
        ctx.beginPath();
        ctx.moveTo(12, -22); ctx.lineTo(10, -40); ctx.lineTo(-2, -31); ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#E8B2B2';
        ctx.beginPath();
        ctx.moveTo(-21, -24); ctx.lineTo(-20, -34); ctx.lineTo(-13, -29); ctx.closePath();
        ctx.moveTo(9, -24); ctx.lineTo(8, -34); ctx.lineTo(1, -29); ctx.closePath();
        ctx.fill();

        // Real amber-green feline eyes tracking nearby moving objects!
        let lx = 0, ly = 0;
        if (lookTarget) {
          const ang = Math.atan2(lookTarget.y - obj.y, lookTarget.x - obj.x);
          lx = Math.cos(ang) * 1.8;
          ly = Math.sin(ang) * 1.4;
        }
        const blink = Math.sin(t * 1.3 + obj.seed) > 0.96;
        if (blink) {
          ctx.strokeStyle = '#3B3432';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-17, -15); ctx.lineTo(-10, -15);
          ctx.moveTo(-2, -15); ctx.lineTo(5, -15);
          ctx.stroke();
        } else {
          [-13.5, 1.5].forEach((ex) => {
            ctx.fillStyle = '#8FB052';
            ctx.beginPath();
            ctx.ellipse(ex, -15, 4, 3.6, 0, 0, TAU);
            ctx.fill();
            ctx.fillStyle = '#1E1A18';
            ctx.beginPath();
            ctx.ellipse(ex + lx, -15 + ly, 1.8, 3, 0, 0, TAU);
            ctx.fill();
            ctx.fillStyle = '#FFF';
            ctx.beginPath();
            ctx.arc(ex - 1.2, -16.4, 1.1, 0, TAU);
            ctx.fill();
          });
        }
        // Tiny pink nose + whiskers
        ctx.fillStyle = '#D98C92';
        ctx.beginPath();
        ctx.moveTo(-8.5, -10); ctx.lineTo(-3.5, -10); ctx.lineTo(-6, -7.5); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(70, 58, 48, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-18, -9); ctx.lineTo(-31, -10);
        ctx.moveTo(-18, -6); ctx.lineTo(-30, -4);
        ctx.moveTo(6, -9); ctx.lineTo(19, -10);
        ctx.moveTo(6, -6); ctx.lineTo(18, -4);
        ctx.stroke();
        break;
      }

      case 'sparrow': {
        // Real Japanese sparrow (すずめ)
        const hopFlap = obj.vy < -40 ? Math.sin(t * 32) * 0.5 : 0;
        // Slender legs
        ctx.strokeStyle = '#8A6B52';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-4, 16); ctx.lineTo(-6, 26);
        ctx.moveTo(5, 16); ctx.lineTo(7, 26);
        ctx.stroke();
        // Tail feathers
        ctx.fillStyle = '#73533C';
        ctx.beginPath();
        ctx.moveTo(14, 4); ctx.lineTo(32, -4); ctx.lineTo(30, 6); ctx.lineTo(14, 12);
        ctx.closePath(); ctx.fill();
        // Plump cream-buff belly
        const bg = ctx.createRadialGradient(-6, 2, 3, 0, 6, 22);
        bg.addColorStop(0, '#F5EFE2');
        bg.addColorStop(0.75, '#D8CAB6');
        bg.addColorStop(1, '#A69682');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.ellipse(0, 6, 20, 15, -0.1, 0, TAU);
        ctx.fill();
        // Brown feathered wing
        ctx.save();
        ctx.translate(4, 2);
        ctx.rotate(hopFlap);
        ctx.fillStyle = '#8B6244';
        ctx.beginPath();
        ctx.ellipse(2, 2, 15, 9, -0.25, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#5E3F29';
        ctx.beginPath();
        ctx.ellipse(4, 4, 10, 4, -0.25, 0, TAU);
        ctx.fill();
        ctx.restore();
        // Head with chestnut crown & white cheek + dark cheek spot
        ctx.fillStyle = '#F7F2E8';
        ctx.beginPath();
        ctx.arc(-12, -8, 12, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#7D4930';
        ctx.beginPath();
        ctx.arc(-12, -10, 12, Math.PI * 0.98, Math.PI * 2.02);
        ctx.fill();
        ctx.fillStyle = '#2B2420';
        ctx.beginPath();
        ctx.arc(-10, -5, 2.8, 0, TAU);
        ctx.fill();
        // Eye & tiny dark beak
        ctx.fillStyle = '#1A1614';
        ctx.beginPath();
        ctx.arc(-16, -9, 2.3, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.arc(-16.6, -9.8, 0.8, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#4B3E36';
        ctx.beginPath();
        ctx.moveTo(-23, -8); ctx.lineTo(-30, -6); ctx.lineTo(-23, -3.5); ctx.closePath();
        ctx.fill();
        break;
      }

      case 'duck': {
        // Real glossy yellow vinyl rubber bath ducky
        const dg = ctx.createRadialGradient(-10, 2, 4, 2, 10, 36);
        dg.addColorStop(0, '#FFF178');
        dg.addColorStop(0.5, '#F5CB32');
        dg.addColorStop(1, '#C99812');
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.ellipse(4, 12, 30, 20, 0, 0, TAU);
        ctx.fill();
        // Tail flick
        ctx.beginPath();
        ctx.moveTo(24, 2); ctx.lineTo(36, -6); ctx.lineTo(31, 14); ctx.closePath();
        ctx.fill();
        // Molded wing ridge
        ctx.fillStyle = 'rgba(204, 148, 16, 0.35)';
        ctx.beginPath();
        ctx.ellipse(10, 12, 15, 9, -0.2, 0, TAU);
        ctx.fill();
        // Head
        const hg = ctx.createRadialGradient(-16, -18, 3, -10, -12, 20);
        hg.addColorStop(0, '#FFF282');
        hg.addColorStop(0.6, '#F5CB32');
        hg.addColorStop(1, '#C79514');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(-10, -12, 18, 0, TAU);
        ctx.fill();
        // Glossy vinyl shine
        ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
        ctx.beginPath();
        ctx.ellipse(-15, -20, 6, 3.2, -0.4, 0, TAU);
        ctx.fill();
        // Orange molded beak
        ctx.fillStyle = '#EB7828';
        ctx.beginPath();
        ctx.ellipse(-28, -9, 9.5, 5.2, -0.05, 0, TAU);
        ctx.fill();
        // Small painted bath-toy eye
        ctx.fillStyle = '#241E18';
        ctx.beginPath();
        ctx.arc(-16, -14, 2.8, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.arc(-17, -15, 1, 0, TAU);
        ctx.fill();
        break;
      }

      case 'bucket': {
        // Wire handle
        ctx.strokeStyle = '#9BA8B2';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, -14, 24, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();
        // Red plastic sand bucket
        const bg = ctx.createLinearGradient(-28, 0, 28, 0);
        bg.addColorStop(0, '#F57367');
        bg.addColorStop(0.35, '#DF4A3E');
        bg.addColorStop(1, '#9E261E');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.moveTo(-26, -14); ctx.lineTo(26, -14); ctx.lineTo(20, 28); ctx.lineTo(-20, 28);
        ctx.closePath(); ctx.fill();
        // Specular highlight
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.beginPath();
        ctx.moveTo(-17, -12); ctx.lineTo(-10, -12); ctx.lineTo(-8, 25); ctx.lineTo(-14, 25);
        ctx.closePath(); ctx.fill();
        // Rim
        ctx.fillStyle = '#C93A2E';
        ctx.beginPath();
        ctx.roundRect(-29, -19, 58, 8, 4);
        ctx.fill();
        break;
      }

      case 'scoop': {
        ctx.save();
        ctx.rotate(-0.4);
        // Yellow plastic handle
        ctx.fillStyle = '#E8B82E';
        ctx.beginPath();
        ctx.roundRect(-34, -5, 32, 10, 5);
        ctx.fill();
        // Scoop blade
        const sg = ctx.createLinearGradient(-4, -14, 34, 14);
        sg.addColorStop(0, '#FCE068');
        sg.addColorStop(1, '#C49218');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.moveTo(-4, -10);
        ctx.lineTo(24, -14);
        ctx.quadraticCurveTo(38, 0, 24, 14);
        ctx.lineTo(-4, 10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.ellipse(12, -5, 11, 3, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
        break;
      }

      case 'pinecone': {
        // Real overlapping woody scales
        for (let row = -2; row <= 2; row++) {
          const cols = 3 - Math.abs(row === 2 ? 1 : 0);
          for (let c = -cols; c <= cols; c++) {
            const px = c * 7.5;
            const py = row * 8.5;
            if (Math.hypot(px / 18, py / 24) > 1) continue;
            ctx.fillStyle = (row + c) % 2 === 0 ? '#8C5B34' : '#6B4222';
            ctx.beginPath();
            ctx.ellipse(px, py, 7.5, 6, 0, 0, TAU);
            ctx.fill();
            ctx.strokeStyle = 'rgba(230, 188, 138, 0.35)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(px, py + 1, 5.5, 0.1 * Math.PI, 0.9 * Math.PI);
            ctx.stroke();
          }
        }
        break;
      }

      case 'leafboat': {
        // Real green folded bamboo-leaf boat (ささぶね)
        const lg = ctx.createLinearGradient(-34, -12, 34, 16);
        lg.addColorStop(0, '#7AC45E');
        lg.addColorStop(0.55, '#4F9A3E');
        lg.addColorStop(1, '#346E29');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(-36, 0);
        ctx.quadraticCurveTo(0, -18, 36, 0);
        ctx.quadraticCurveTo(22, 18, 0, 18);
        ctx.quadraticCurveTo(-22, 18, -36, 0);
        ctx.closePath();
        ctx.fill();
        // Inner hollow of leaf boat
        ctx.fillStyle = '#38702C';
        ctx.beginPath();
        ctx.ellipse(0, 1, 22, 7, 0, 0, TAU);
        ctx.fill();
        // Center vein highlight
        ctx.strokeStyle = 'rgba(205, 245, 175, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-30, 1); ctx.lineTo(30, 1);
        ctx.stroke();
        break;
      }

      case 'bubblebottle': {
        // Yellow cap
        ctx.fillStyle = '#F0C235';
        ctx.beginPath();
        ctx.roundRect(-14, -30, 28, 14, 4);
        ctx.fill();
        // Clear translucent bottle with soapy liquid inside
        ctx.fillStyle = 'rgba(210, 242, 255, 0.72)';
        ctx.strokeStyle = 'rgba(120, 178, 206, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-18, -16, 36, 44, 8);
        ctx.fill();
        ctx.stroke();
        // Soapy liquid fill
        ctx.fillStyle = 'rgba(130, 212, 245, 0.55)';
        ctx.beginPath();
        ctx.roundRect(-16, 2, 32, 24, 6);
        ctx.fill();
        // Shine
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.fillRect(-12, -12, 5, 34);
        break;
      }

      case 'bathcup': {
        const bg = ctx.createLinearGradient(-22, 0, 22, 0);
        bg.addColorStop(0, 'rgba(145, 218, 248, 0.88)');
        bg.addColorStop(0.5, 'rgba(84, 178, 222, 0.82)');
        bg.addColorStop(1, 'rgba(46, 134, 180, 0.88)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.moveTo(-22, -20); ctx.lineTo(22, -20); ctx.lineTo(17, 24); ctx.lineTo(-17, 24);
        ctx.closePath(); ctx.fill();
        // Little drainage holes at bottom!
        ctx.fillStyle = 'rgba(28, 72, 98, 0.65)';
        [-8, 0, 8].forEach((hx) => {
          ctx.beginPath(); ctx.arc(hx, 18, 2.4, 0, TAU); ctx.fill();
        });
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(-14, -17, 5, 36);
        break;
      }

      case 'sponge': {
        const sg = ctx.createLinearGradient(-28, -20, 28, 20);
        sg.addColorStop(0, '#FCE588');
        sg.addColorStop(0.6, '#E8C24A');
        sg.addColorStop(1, '#BA9224');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.roundRect(-28, -18, 56, 36, 12);
        ctx.fill();
        // Natural porous dimples
        ctx.fillStyle = 'rgba(155, 114, 24, 0.35)';
        [[-15, -6, 4], [4, -8, 3.2], [16, 2, 4.5], [-8, 8, 3.6], [6, 9, 2.8], [-20, 6, 2.6]].forEach(([px, py, pr]) => {
          ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill();
        });
        break;
      }

      case 'soap': {
        const sg = ctx.createRadialGradient(-10, -8, 4, 0, 0, 32);
        sg.addColorStop(0, '#FFFFFF');
        sg.addColorStop(0.65, '#F2ECE2');
        sg.addColorStop(1, '#D1C7B8');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.ellipse(0, 0, 28, 18, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(180, 170, 155, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, 20, 11, 0, 0, TAU);
        ctx.stroke();
        break;
      }

      case 'pingpong': {
        const r = 21;
        const pg = ctx.createRadialGradient(-r * 0.35, -r * 0.35, 2, 0, 0, r);
        pg.addColorStop(0, '#FFFFFF');
        pg.addColorStop(0.7, '#F2EFE6');
        pg.addColorStop(1, '#C7C1B2');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TAU);
        ctx.fill();
        break;
      }

      case 'basin': {
        // Classic yellow Japanese bath washbasin
        const bg = ctx.createLinearGradient(-34, 0, 34, 0);
        bg.addColorStop(0, '#FFE470');
        bg.addColorStop(0.45, '#F0C42E');
        bg.addColorStop(1, '#BD8F12');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.moveTo(-34, -10); ctx.lineTo(34, -10); ctx.lineTo(26, 22); ctx.lineTo(-26, 22);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#D9A91C';
        ctx.beginPath();
        ctx.ellipse(0, -10, 34, 10, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#FFF4B8';
        ctx.beginPath();
        ctx.ellipse(0, -10, 29, 7.5, 0, 0, TAU);
        ctx.fill();
        break;
      }
    }
  }

  // =========================================================
  // REAL PEEK-BURROWS (Tap empty ground -> real frog / sparrow / squirrel / sprout!)
  // =========================================================
  function drawPeekHole(ctx, pk, t) {
    const p = pk.progress;
    const open = p < 0.16 ? p / 0.16 : p > 0.8 ? (1 - p) / 0.2 : 1;
    const ease = 1 - Math.pow(1 - Math.max(0, Math.min(1, open)), 3);
    const r = pk.r * ease;
    if (r < 2) return;

    ctx.save();
    ctx.translate(pk.x, pk.y);
    // Small realistic earth burrow / puddle
    ctx.fillStyle = '#4B3624';
    ctx.beginPath();
    ctx.ellipse(0, 2, r, r * 0.56, 0, 0, TAU);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 2, r * 0.92, r * 0.52, 0, 0, TAU);
    ctx.rect(-r, -r * 1.6, r * 2, r * 1.62);
    ctx.clip();

    const popY = (1 - ease) * r * 1.2;
    ctx.translate(0, popY);

    if (pk.kind === 'frog') {
      // Real little green Japanese tree frog (あまがえる)
      ctx.fillStyle = '#6AB846';
      ctx.beginPath();
      ctx.ellipse(0, 2, 16, 11, 0, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-8, -7, 5, 0, TAU);
      ctx.arc(8, -7, 5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#F2D66B';
      ctx.beginPath();
      ctx.arc(-8, -7, 3.2, 0, TAU);
      ctx.arc(8, -7, 3.2, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#1D2418';
      ctx.beginPath();
      ctx.ellipse(-8, -7, 2.2, 1.3, 0, 0, TAU);
      ctx.ellipse(8, -7, 2.2, 1.3, 0, 0, TAU);
      ctx.fill();
    } else if (pk.kind === 'squirrel') {
      // Real cute brown squirrel peeking up holding an acorn
      ctx.fillStyle = '#A86B3B';
      ctx.beginPath();
      ctx.ellipse(-10, -14, 4.5, 7, -0.2, 0, TAU);
      ctx.ellipse(10, -14, 4.5, 7, 0.2, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -4, 14, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#E8D2B5';
      ctx.beginPath();
      ctx.ellipse(0, 4, 10, 7, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#1E1814';
      ctx.beginPath();
      ctx.arc(-6, -6, 2.5, 0, TAU);
      ctx.arc(6, -6, 2.5, 0, TAU);
      ctx.fill();
    } else if (pk.kind === 'sprout') {
      ctx.strokeStyle = '#4B8E3B';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, 6); ctx.lineTo(0, -14);
      ctx.stroke();
      ctx.fillStyle = '#6DC252';
      ctx.beginPath();
      ctx.ellipse(-9, -15, 9, 4.8, -0.35, 0, TAU);
      ctx.ellipse(9, -15, 9, 4.8, 0.35, 0, TAU);
      ctx.fill();
    } else {
      // Real little sparrow peeking
      ctx.fillStyle = '#F2EAE0';
      ctx.beginPath();
      ctx.arc(0, -3, 12, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#7D4930';
      ctx.beginPath();
      ctx.arc(0, -5, 12, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#1E1A16';
      ctx.beginPath();
      ctx.arc(-5, -4, 2.2, 0, TAU);
      ctx.arc(5, -4, 2.2, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#52443A';
      ctx.beginPath();
      ctx.moveTo(-3, -1); ctx.lineTo(3, -1); ctx.lineTo(0, 4); ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  }

  // =========================================================
  // AMBIENT PROPS (Real Soap Bubbles, Dandelion Seeds, Real Butterflies, Water Droplets)
  // =========================================================
  function drawProp(ctx, p, t) {
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.kind === 'bubble') {
      const r = p.r * (1 + Math.sin(t * 4.5 + p.seed) * 0.05);
      const g = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.08, 0, 0, r);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.78)');
      g.addColorStop(0.55, 'rgba(175, 232, 255, 0.14)');
      g.addColorStop(0.84, 'rgba(255, 195, 230, 0.25)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0.68)');
      ctx.fillStyle = g;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.35, -r * 0.35, r * 0.22, r * 0.11, -0.6, 0, TAU);
      ctx.fill();
    } else if (p.kind === 'seed') {
      // Real floating dandelion seed parachute
      ctx.rotate(Math.sin(t * 2.5 + p.seed) * 0.28);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 8); ctx.lineTo(0, -4);
      ctx.moveTo(0, -4); ctx.lineTo(-7, -9);
      ctx.moveTo(0, -4); ctx.lineTo(0, -11);
      ctx.moveTo(0, -4); ctx.lineTo(7, -9);
      ctx.stroke();
      ctx.fillStyle = '#8F7652';
      ctx.beginPath();
      ctx.ellipse(0, 9, 1.6, 3.2, 0, 0, TAU);
      ctx.fill();
    } else if (p.kind === 'butterfly') {
      // Real white cabbage butterfly (モンシロチョウ) or yellow butterfly (モンキチョウ)
      const flap = Math.abs(Math.sin(t * 14 + p.seed));
      ctx.rotate(Math.atan2(p.vy, p.vx) * 0.25);
      ctx.fillStyle = p.color || '#FFFDF5';
      ctx.strokeStyle = 'rgba(80, 72, 60, 0.32)';
      ctx.lineWidth = 1;
      // Left & right wings fluttering
      ctx.beginPath();
      ctx.ellipse(-6 * flap - 2, -4, 9 * flap + 3, 6, -0.4, 0, TAU);
      ctx.ellipse(6 * flap + 2, -4, 9 * flap + 3, 6, 0.4, 0, TAU);
      ctx.ellipse(-5 * flap - 1, 4, 6 * flap + 2, 4.5, 0.3, 0, TAU);
      ctx.ellipse(5 * flap + 1, 4, 6 * flap + 2, 4.5, -0.3, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4A433B';
      ctx.beginPath();
      ctx.ellipse(0, 0, 1.6, 6, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // =========================================================
  // UNDERGROUND TUNNEL RUMBLE & WATER STREAM ORBS
  // =========================================================
  function drawTunnelRumble(ctx, transit, t) {
    const u = Math.max(0, Math.min(1, 1 - transit.timer / transit.totalTimer));
    const x = transit.startX + (transit.endX - transit.startX) * u;
    const y = transit.startY + (transit.endY - transit.startY) * u;
    ctx.save();
    ctx.fillStyle = 'rgba(72, 52, 32, 0.32)';
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 24 + Math.sin(t * 28) * 4, 11, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#B89464';
    ctx.beginPath();
    ctx.ellipse(x, y, 18, 9, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawWaterStreamOrb(ctx, orb) {
    const u = Math.max(0, Math.min(1, orb.progress));
    const x = (1 - u) * (1 - u) * orb.sx + 2 * (1 - u) * u * orb.mx + u * u * orb.tx;
    const y = (1 - u) * (1 - u) * orb.sy + 2 * (1 - u) * u * orb.my + u * u * orb.ty;

    ctx.save();
    // Realistic shimmering arc of water droplets flying into the water hole!
    for (let k = 0; k < 4; k++) {
      const ku = Math.max(0, u - k * 0.055);
      const kx = (1 - ku) * (1 - ku) * orb.sx + 2 * (1 - ku) * ku * orb.mx + ku * ku * orb.tx;
      const ky = (1 - ku) * (1 - ku) * orb.sy + 2 * (1 - ku) * ku * orb.my + ku * ku * orb.ty;
      const r = 7.5 - k * 1.4;
      const g = ctx.createRadialGradient(kx - 2, ky - 2, 1, kx, ky, r);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      g.addColorStop(0.5, 'rgba(115, 215, 248, 0.85)');
      g.addColorStop(1, 'rgba(42, 146, 194, 0.4)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(kx, ky, Math.max(2, r), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // =========================================================
  // START CURTAIN (Warm Sunlit Frosted Window Looking Into the Real Garden!)
  // =========================================================
  function drawStartCurtain(ctx, w, h, t, openProgress) {
    const cx = w * 0.5;
    const cy = h * 0.56;
    const baseR = Math.min(w, h) * 0.21;
    const maxR = Math.hypot(w, h) * 0.82;
    const ease = openProgress * openProgress * (3 - 2 * openProgress);
    const holeR = baseR * (1 + Math.sin(t * 2.4) * 0.03) + (maxR - baseR) * ease;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.arc(cx, cy, holeR, 0, TAU, true);
    ctx.closePath();

    const cg = ctx.createLinearGradient(0, 0, w, h);
    cg.addColorStop(0, '#F5EFE3');
    cg.addColorStop(1, '#E3D7C3');
    ctx.fillStyle = cg;
    ctx.fill();

    // Subtle wooden/linen window frame rim around the circular peekhole
    ctx.beginPath();
    ctx.arc(cx, cy, holeR, 0, TAU);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.strokeStyle = '#8C7254';
    ctx.lineWidth = 3;
    ctx.stroke();

    if (openProgress === 0) {
      const rip = (t * 0.72) % 1;
      ctx.beginPath();
      ctx.arc(cx, cy, holeR + 10 + rip * 38, 0, TAU);
      ctx.strokeStyle = `rgba(68, 168, 210, ${(1 - rip) * 0.65})`;
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    ctx.restore();
  }

  window.Pokkari = window.Pokkari || {};
  window.Pokkari.art = {
    drawStage,
    getFaucetNozzle,
    drawRealRainbow,
    drawFloodSurface,
    drawBloomedFlowers,
    drawGusherFountain,
    drawHole,
    getHoleHandlePos,
    drawObject,
    drawPeekHole,
    drawProp,
    drawTunnelRumble,
    drawWaterStreamOrb,
    drawStartCurtain
  };
})();

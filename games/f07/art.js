(function () {
  window.Kuuki = window.Kuuki || {};

  // Realistic subtle air-stream palette matching the 5 real household tools
  const AIR_TYPES = {
    pump: {
      id: 'pump',
      tint: 'rgba(225, 240, 255, 0.42)',
      stroke: 'rgba(180, 215, 245, 0.85)',
      accent: '#7BAFD4',
      rgb: [210, 232, 250]
    },
    helium: {
      id: 'helium',
      tint: 'rgba(185, 230, 255, 0.44)',
      stroke: 'rgba(140, 210, 250, 0.9)',
      accent: '#59B4E6',
      rgb: [170, 224, 255]
    },
    soap: {
      id: 'soap',
      tint: 'rgba(200, 248, 240, 0.44)',
      stroke: 'rgba(140, 225, 215, 0.9)',
      accent: '#58C4B4',
      rgb: [185, 245, 236]
    },
    warm: {
      id: 'warm',
      tint: 'rgba(255, 232, 185, 0.45)',
      stroke: 'rgba(248, 198, 115, 0.9)',
      accent: '#E8A845',
      rgb: [255, 224, 165]
    },
    horn: {
      id: 'horn',
      tint: 'rgba(255, 218, 205, 0.44)',
      stroke: 'rgba(235, 145, 125, 0.9)',
      accent: '#DF735E',
      rgb: [255, 206, 192]
    }
  };

  window.Kuuki.AIR_TYPES = AIR_TYPES;

  // Cached subtle natural surface grain (plaster/wood warmth)
  let grainPattern = null;
  function getGrainPattern(ctx) {
    if (grainPattern) return grainPattern;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    const img = g.createImageData(128, 128);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 215 + Math.floor(Math.random() * 40);
      img.data[i] = v;
      img.data[i + 1] = v - 3;
      img.data[i + 2] = v - 8;
      img.data[i + 3] = 11;
    }
    g.putImageData(img, 0, 0);
    grainPattern = ctx.createPattern(c, 'repeat');
    return grainPattern;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function rgbStr(arr, alpha = 1) {
    return `rgba(${Math.round(arr[0])},${Math.round(arr[1])},${Math.round(arr[2])},${alpha})`;
  }

  // Draw the calm, uncluttered Sunlit Japanese Living Room (Veranda Window, Oak Floor, Rug, & Potted Plant)
  function drawLivingRoom(ctx, w, h, time, clouds, dustMotes, room) {
    const winX = w * 0.24;
    const winY = h * 0.055;
    const winW = w * 0.56;
    const winH = h * 0.565;
    const floorY = h * 0.625;
    const wind = room.windStrength; // 0 (still) .. 1 (BIG FAN BLAST!)

    // 1) Warm sunlit interior plaster wall
    const wallGrad = ctx.createLinearGradient(0, 0, w, floorY);
    wallGrad.addColorStop(0, '#F6F0E4');
    wallGrad.addColorStop(0.65, '#EFE7D8');
    wallGrad.addColorStop(1, '#E5DAC7');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, floorY);

    // 2) Calm Exterior Garden & Spring Sky seen cleanly through the closed veranda glass window
    ctx.save();
    ctx.beginPath();
    ctx.rect(winX, winY, winW, winH);
    ctx.clip();

    const skyGrad = ctx.createLinearGradient(winX, winY, winX, winY + winH);
    skyGrad.addColorStop(0, '#8CC7F2');
    skyGrad.addColorStop(0.58, '#CEE9FA');
    skyGrad.addColorStop(1, '#EEF7F2');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(winX, winY, winW, winH);

    // Warm afternoon sunlight halo in upper-left of outdoor sky
    const sunHalo = ctx.createRadialGradient(winX + winW * 0.16, winY + winH * 0.14, 10, winX + winW * 0.16, winY + winH * 0.14, winW * 0.42);
    sunHalo.addColorStop(0, 'rgba(255, 252, 232, 0.8)');
    sunHalo.addColorStop(1, 'rgba(255, 252, 232, 0)');
    ctx.fillStyle = sunHalo;
    ctx.fillRect(winX, winY, winW, winH);

    // Calm slow clouds outside
    clouds.forEach((c) => {
      ctx.save();
      ctx.translate(winX + c.x * winW, winY + c.y * winH * 0.46);
      ctx.scale(c.s, c.s);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.beginPath();
      ctx.arc(-22, 4, 16, 0, Math.PI * 2);
      ctx.arc(0, -4, 22, 0, Math.PI * 2);
      ctx.arc(24, 5, 16, 0, Math.PI * 2);
      ctx.arc(4, 9, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Calm sunlit yard & garden trees outside the closed window (completely serene!)
    ctx.fillStyle = '#CAE0B1';
    ctx.fillRect(winX, winY + winH * 0.78, winW, winH * 0.25);

    const drawGardenTree = (tx, ty, scale) => {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.strokeStyle = '#715847';
      ctx.lineWidth = 9 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 68 * scale);
      ctx.lineTo(0, -16 * scale);
      ctx.stroke();

      const clusters = [
        [-30, 6, 28],
        [30, 8, 26],
        [-12, -20, 31],
        [18, -16, 28],
        [0, -4, 32]
      ];
      clusters.forEach(([ox, oy, cr], idx) => {
        ctx.fillStyle = idx % 2 === 0 ? '#72AD6C' : '#89C180';
        ctx.beginPath();
        ctx.arc(ox * scale, -26 * scale + oy * scale, cr * scale, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    };
    drawGardenTree(winX + winW * 0.22, winY + winH * 0.69, 1.05);
    drawGardenTree(winX + winW * 0.78, winY + winH * 0.7, 1.02);

    // Veranda low rail outside
    ctx.fillStyle = '#DAD3C7';
    ctx.fillRect(winX, winY + winH * 0.88, winW, winH * 0.12);
    ctx.fillStyle = '#B8B0A3';
    ctx.fillRect(winX, winY + winH * 0.88, winW, 4);

    // Closed clean sliding glass panels with subtle sunlit reflections
    const paneW = winW * 0.515;
    [winX, winX + winW - paneW].forEach((px) => {
      ctx.fillStyle = 'rgba(225, 245, 255, 0.14)';
      ctx.fillRect(px, winY, paneW, winH);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.beginPath();
      ctx.moveTo(px + paneW * 0.18, winY);
      ctx.lineTo(px + paneW * 0.36, winY);
      ctx.lineTo(px + paneW * 0.1, winY + winH);
      ctx.lineTo(px - paneW * 0.08, winY + winH);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#A8ADB2';
      ctx.lineWidth = 6;
      ctx.strokeRect(px + 3, winY + 3, paneW - 6, winH - 6);
    });
    ctx.restore(); // end window clip

    // Wooden window casing & curtain rail
    ctx.strokeStyle = '#CAA983';
    ctx.lineWidth = 10;
    ctx.strokeRect(winX - 2, winY - 2, winW + 4, winH + 4);
    ctx.fillStyle = '#B8956E';
    ctx.fillRect(winX - 10, winY + winH, winW + 20, 10);
    ctx.fillStyle = '#8F7760';
    ctx.beginPath();
    ctx.roundRect(winX - 22, winY - 14, winW + 44, 7, 3);
    ctx.fill();

    // Neat sheer white lace curtains framing the closed window (still when fan is OFF; right hem gently flutters in fan wind!)
    const drawCalmCurtain = (anchorX, baseW, isLeft) => {
      const segs = 10;
      const curH = winH + 14;
      const widthSign = isLeft ? 1 : -1;
      const flutterAmt = isLeft ? wind * 0.12 : wind * 0.42;

      ctx.save();
      const leftPts = [];
      const rightPts = [];
      for (let i = 0; i <= segs; i++) {
        const f = i / segs;
        const wave = Math.sin(f * 3.8 - time * (4 + wind * 7)) * (flutterAmt * 18) * f;
        const push = flutterAmt * (f * f) * 52;
        const y = winY - 8 + f * curH;
        leftPts.push({ x: anchorX + push + wave * 0.6, y });
        rightPts.push({ x: anchorX + baseW * widthSign + push * 1.1 + wave, y });
      }
      ctx.fillStyle = 'rgba(255, 253, 248, 0.78)';
      ctx.beginPath();
      ctx.moveTo(leftPts[0].x, leftPts[0].y);
      for (let i = 1; i <= segs; i++) ctx.lineTo(leftPts[i].x, leftPts[i].y);
      for (let i = segs; i >= 0; i--) ctx.lineTo(rightPts[i].x, rightPts[i].y);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(210, 200, 185, 0.35)';
      ctx.lineWidth = 1.5;
      for (const frac of [0.35, 0.68]) {
        ctx.beginPath();
        for (let i = 0; i <= segs; i++) {
          const px = lerp(leftPts[i].x, rightPts[i].x, frac);
          const py = lerp(leftPts[i].y, rightPts[i].y, frac);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();
    };
    drawCalmCurtain(winX - 12, 54, true);
    drawCalmCurtain(winX + winW + 12, 54, false);

    // 3) Warm Natural Oak Wood Floor + Cozy Cream Woven Rug
    ctx.fillStyle = '#C9AA85';
    ctx.fillRect(0, floorY - 8, w, 10);

    const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
    floorGrad.addColorStop(0, '#DFBE93');
    floorGrad.addColorStop(0.55, '#CFA778');
    floorGrad.addColorStop(1, '#BA9061');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, w, h - floorY);

    ctx.strokeStyle = 'rgba(128, 92, 54, 0.17)';
    ctx.lineWidth = 1.5;
    const rows = [0.665, 0.71, 0.76, 0.815, 0.88, 0.95];
    rows.forEach((ry, idx) => {
      const y = h * ry;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
      const prevY = idx === 0 ? floorY : h * rows[idx - 1];
      const offset = (idx % 2) * 140 + 90;
      for (let x = offset; x < w; x += 260) {
        ctx.beginPath();
        ctx.moveTo(x, prevY);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
    });

    // Cozy Woven Cream Rug positioned cleanly to the right of the Big Stand Fan!
    const rugX = w * 0.21;
    const rugW = w * 0.74;
    const rugY = h * 0.655;
    const rugH = h * 0.14;
    ctx.save();
    ctx.fillStyle = 'rgba(110, 82, 50, 0.14)';
    ctx.beginPath();
    ctx.roundRect(rugX + 4, rugY + 5, rugW, rugH, 16);
    ctx.fill();

    const rugGrad = ctx.createLinearGradient(rugX, rugY, rugX, rugY + rugH);
    rugGrad.addColorStop(0, '#F5EFE3');
    rugGrad.addColorStop(1, '#E8DEC9');
    ctx.fillStyle = rugGrad;
    ctx.beginPath();
    ctx.roundRect(rugX, rugY, rugW, rugH, 14);
    ctx.fill();

    ctx.strokeStyle = 'rgba(182, 162, 134, 0.42)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.roundRect(rugX + 12, rugY + 9, rugW - 24, rugH - 18, 10);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 4) ONE calm potted green houseplant on the far right oak floor (leaves bend right cleanly when the Big Fan blows!)
    const plantX = w * 0.915;
    const plantY = floorY + 24;
    ctx.save();
    ctx.translate(plantX, plantY);
    // Contact shadow on floor
    ctx.fillStyle = 'rgba(95, 72, 46, 0.2)';
    ctx.beginPath();
    ctx.ellipse(6, 2, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    const leafBend = wind * 0.42 + (wind > 0.1 ? Math.sin(time * (5 + wind * 8)) * wind * 0.14 : 0);
    const leaves = [
      [-16, -64, -0.5, 26, 12, '#5A9A58'],
      [14, -72, 0.4, 28, 12, '#4C8B4B'],
      [-2, -88, -0.06, 26, 12, '#6DB068'],
      [24, -52, 0.72, 22, 10, '#62A35E'],
      [-24, -48, -0.78, 22, 10, '#4F8F4E']
    ];
    leaves.forEach(([lx, ly, rot, rx, ry, col]) => {
      ctx.save();
      ctx.rotate(leafBend * 0.75);
      ctx.strokeStyle = '#4B7A46';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.quadraticCurveTo(lx * 0.5, ly * 0.65, lx, ly);
      ctx.stroke();
      ctx.translate(lx, ly);
      ctx.rotate(rot + leafBend);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Terracotta pot
    const potGrad = ctx.createLinearGradient(-22, -38, 22, 0);
    potGrad.addColorStop(0, '#D4805A');
    potGrad.addColorStop(0.55, '#BF6A45');
    potGrad.addColorStop(1, '#9E5132');
    ctx.fillStyle = potGrad;
    ctx.beginPath();
    ctx.moveTo(-21, -38);
    ctx.lineTo(21, -38);
    ctx.lineTo(16, 0);
    ctx.lineTo(-16, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#D98964';
    ctx.beginPath();
    ctx.roundRect(-24, -46, 48, 10, 4);
    ctx.fill();
    ctx.restore();

    // 5) Soft Diagonal Afternoon Sunlight Patch falling from the veranda window onto the rug
    ctx.save();
    ctx.fillStyle = 'rgba(255, 251, 232, 0.2)';
    ctx.beginPath();
    ctx.moveTo(winX + 24, floorY + 6);
    ctx.lineTo(winX + winW * 0.82, floorY + 6);
    ctx.lineTo(winX + winW * 0.98, h * 0.79);
    ctx.lineTo(winX + winW * 0.14, h * 0.79);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Subtle sunlit dust motes (calm & still when fan OFF; sweep cleanly rightward when fan ON!)
    ctx.save();
    dustMotes.forEach((m) => {
      ctx.fillStyle = `rgba(255, 250, 225, ${m.alpha})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // 6) Foreground Warm Wooden Low Table / Tool Mat (holds the 5 real Air Tools)
    const trayY = h * 0.815;
    ctx.save();
    ctx.fillStyle = 'rgba(85, 60, 34, 0.22)';
    ctx.fillRect(0, trayY - 4, w, 10);

    const trayGrad = ctx.createLinearGradient(0, trayY, 0, h);
    trayGrad.addColorStop(0, '#EFE4D2');
    trayGrad.addColorStop(0.06, '#E4D4BC');
    trayGrad.addColorStop(1, '#D3BE9E');
    ctx.fillStyle = trayGrad;
    ctx.fillRect(0, trayY, w, h - trayY);

    ctx.fillStyle = 'rgba(255, 252, 245, 0.7)';
    ctx.fillRect(0, trayY, w, 3);
    ctx.restore();

    // Subtle natural wall/wood grain
    const pat = getGrainPattern(ctx);
    if (pat) {
      ctx.save();
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  // Draw THE HERO: Real Iconic White Japanese Stand Fan (扇風機) with Red Ribbon Streamer & Clean Focused Airflow!
  function drawStandFan(ctx, w, h, time, room) {
    const fan = room.fan;
    const sc = fan.scale;
    const wind = room.windStrength; // 0 (OFF) .. 0.3 (LOW) .. 1.0 (HIGH!)
    const power = room.fanPower; // 0 | 1 | 2

    ctx.save();
    ctx.translate(fan.x, fan.baseY);

    // Soft contact shadow under the weighted round fan base
    ctx.fillStyle = 'rgba(92, 68, 42, 0.24)';
    ctx.beginPath();
    ctx.ellipse(8 * sc, 6 * sc, 66 * sc, 15 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(sc, sc);

    // 1) Lower stand column + brushed chrome telescopic pole
    const colGrad = ctx.createLinearGradient(-10, -140, 10, -140);
    colGrad.addColorStop(0, '#F7F5F0');
    colGrad.addColorStop(0.5, '#E4E0D8');
    colGrad.addColorStop(1, '#C9C4BA');
    ctx.fillStyle = colGrad;
    ctx.strokeStyle = '#9E9990';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-10, -135, 20, 125, 6);
    ctx.fill();
    ctx.stroke();

    // Chrome upper inner rod
    const rodGrad = ctx.createLinearGradient(-5, -210, 5, -210);
    rodGrad.addColorStop(0, '#EEF2F5');
    rodGrad.addColorStop(0.5, '#B8C2CC');
    rodGrad.addColorStop(1, '#8D98A3');
    ctx.fillStyle = rodGrad;
    ctx.fillRect(-5, -212, 10, 82);

    // 2) Weighted matte-white round base + 3 REAL TACTILE SPEED BUTTONS (White OFF / Blue LOW / Coral HIGH)!
    const baseGrad = ctx.createLinearGradient(-58, -14, 58, 12);
    baseGrad.addColorStop(0, '#FCFBF8');
    baseGrad.addColorStop(0.55, '#ECE8E0');
    baseGrad.addColorStop(1, '#D6D0C5');
    ctx.fillStyle = baseGrad;
    ctx.strokeStyle = '#A69F94';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 62, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Raised sloped button console on front of base
    ctx.fillStyle = '#F5F2EB';
    ctx.beginPath();
    ctx.roundRect(-36, -12, 72, 18, 6);
    ctx.fill();
    ctx.stroke();

    // The 3 real mechanical piano-key buttons!
    const btns = [
      { bx: -22, col: '#EAE6DE', activeCol: '#D4CFC5', level: 0 }, // OFF (white)
      { bx: 0, col: '#9AD0EC', activeCol: '#59AEE0', level: 1 },   // LOW (soft blue)
      { bx: 22, col: '#F29A85', activeCol: '#E8533E', level: 2 }   // HIGH (bright coral-red!)
    ];
    btns.forEach((b) => {
      const pressed = power === b.level;
      ctx.fillStyle = pressed ? b.activeCol : b.col;
      ctx.strokeStyle = '#7E7870';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(b.bx - 8, pressed ? -6 : -9, 16, pressed ? 9 : 11, 3);
      ctx.fill();
      ctx.stroke();
    });

    // Clear glowing indicator dot above the HIGH button when fan is at FULL POWER!
    if (power === 2) {
      ctx.fillStyle = '#FF5238';
      ctx.shadowColor = 'rgba(255, 82, 56, 0.7)';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(22, -16, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // 3) Fan Motor Housing & Wire Guard Head (positioned at y = -228, facing RIGHT!)
    ctx.save();
    // Subtle physical vibration when spinning at HIGH power!
    const vibY = power === 2 ? Math.sin(time * 60) * 1.1 : 0;
    ctx.translate(4, -228 + vibY);

    // Back rounded motor housing behind the grille
    const mGrad = ctx.createLinearGradient(-46, -24, -6, 24);
    mGrad.addColorStop(0, '#FFFFFF');
    mGrad.addColorStop(0.6, '#E8E4DC');
    mGrad.addColorStop(1, '#CCC6BC');
    ctx.fillStyle = mGrad;
    ctx.strokeStyle = '#9E9990';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-26, 0, 26, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Circular rear guard dome (perspective ellipse because fan faces right-front!)
    const guardRx = 46;
    const guardRy = 76;
    ctx.fillStyle = 'rgba(236, 242, 246, 0.42)';
    ctx.strokeStyle = '#AEB5BC';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(6, 0, guardRx, guardRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 4) 5 Translucent Pale-Blue Plastic Fan Blades inside the guard!
    ctx.save();
    ctx.translate(10, 0);
    ctx.scale(0.58, 1.0); // perspective foreshortening facing right!

    if (wind > 0.65) {
      // Smooth translucent circular motion blur at FULL POWER!
      const blurGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, 68);
      blurGrad.addColorStop(0, 'rgba(130, 195, 232, 0.35)');
      blurGrad.addColorStop(0.7, 'rgba(155, 212, 242, 0.42)');
      blurGrad.addColorStop(1, 'rgba(155, 212, 242, 0.08)');
      ctx.fillStyle = blurGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 68, 0, Math.PI * 2);
      ctx.fill();
    }

    // Individual blades (crisp when OFF/LOW, subtle streaking ghost when HIGH)
    ctx.rotate(fan.bladeAngle);
    ctx.globalAlpha = wind > 0.65 ? 0.38 : 0.92;
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 5);
      const blGrad = ctx.createLinearGradient(0, 0, 0, -64);
      blGrad.addColorStop(0, '#80C4E8');
      blGrad.addColorStop(1, '#B3E0F7');
      ctx.fillStyle = blGrad;
      ctx.strokeStyle = '#5BA2CA';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-22, -18, -26, -54, -4, -64);
      ctx.bezierCurveTo(18, -66, 22, -26, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // Center white spinner hub cap
    ctx.fillStyle = '#F7F5F0';
    ctx.strokeStyle = '#9EA5AD';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 5) Crisp Front Metal Wire Guard (radial spokes + concentric rings)
    ctx.save();
    ctx.translate(14, 0);
    ctx.strokeStyle = 'rgba(165, 172, 180, 0.85)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * guardRx, Math.sin(a) * guardRy);
      ctx.stroke();
    }
    for (const frac of [0.45, 0.75, 1.0]) {
      ctx.lineWidth = frac === 1.0 ? 3.5 : 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, guardRx * frac, guardRy * frac, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Center front badge cap (no text!)
    ctx.fillStyle = '#F5F2EB';
    ctx.strokeStyle = '#9BA3AB';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 6) THE ICONIC BRIGHT RED RIBBON STREAMER TIED TO THE FAN GUARD!
    // OFF: hangs straight down limp! LOW: lifts gently! HIGH: SNAPS STRAIGHT HORIZONTAL!
    const ribbonLen = 78;
    const segs = 10;
    const restAngle = Math.PI * 0.5; // straight down!
    const targetAngle = wind < 0.05 ? restAngle : lerp(restAngle, 0.0, Math.min(1, wind * 1.15));

    ctx.strokeStyle = '#E53E36';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(8, 2);
    for (let i = 1; i <= segs; i++) {
      const f = i / segs;
      const distOut = f * ribbonLen;
      const flutter = wind > 0.05 ? Math.sin(f * 5.2 - time * (8 + wind * 20)) * (3 + wind * 10) * f : 0;
      const ang = targetAngle + (1 - wind) * 0.08 * f;
      const rx = 8 + Math.cos(ang) * distOut;
      const ry = 2 + Math.sin(ang) * distOut + flutter;
      ctx.lineTo(rx, ry);
    }
    ctx.stroke();
    // Subtle lighter center highlight on ribbon
    ctx.strokeStyle = 'rgba(255, 185, 175, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore(); // end guard
    ctx.restore(); // end head
    ctx.restore(); // end fan
  }

  // Draw Clean, Focused Horizontal Airflow Streamlines coming ONLY out of the Big Stand Fan!
  function drawFanAirflow(ctx, w, h, time, room) {
    const wind = room.windStrength;
    if (wind < 0.12) return;

    const fan = room.fan;
    const originX = fan.x + 56 * fan.scale;
    const originY = fan.baseY - 228 * fan.scale;
    const alpha = Math.min(0.62, (wind - 0.1) * 0.68);
    const streamCount = wind > 0.6 ? 5 : 2;
    const spanX = w * (0.35 + wind * 0.52);

    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < streamCount; i++) {
      const spread = (i - (streamCount - 1) * 0.5) / Math.max(1, streamCount - 1);
      const yStart = originY + spread * 115 * fan.scale;
      const speed = 260 + wind * 460;
      const phase = ((time * speed + i * 175) % spanX) / spanX;
      const segLen = 95 + wind * 145;
      const x1 = originX + phase * spanX;
      const x2 = x1 + segLen;
      const fade = Math.sin(phase * Math.PI);

      ctx.strokeStyle = `rgba(255, 253, 245, ${alpha * fade})`;
      ctx.lineWidth = 2.5 + wind * 2.5;
      ctx.beginPath();
      const y1 = yStart + spread * (phase * 70) + Math.sin(phase * 6 + i) * 7;
      const ym = yStart + spread * ((phase + 0.08) * 70) + Math.sin((phase + 0.08) * 6 + i) * 7;
      const y2 = yStart + spread * ((phase + 0.16) * 70) + Math.sin((phase + 0.16) * 6 + i) * 7;
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo((x1 + x2) * 0.5, ym, x2, y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Draw the 5 Real Everyday Air Tools on the foreground wooden tray!
  function drawAirTool(ctx, m, time) {
    const r = m.radius;
    const sc = r / 46;
    const press = m.pressAnim; // 0..1 when pressed

    ctx.save();
    ctx.translate(m.x, m.y);

    // Directional soft contact shadow on the wooden tray (light from upper-left!)
    ctx.fillStyle = 'rgba(95, 70, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(8, r * 0.66, r * 0.88, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle spring squash on tap
    ctx.translate(0, r * 0.58);
    ctx.scale(m.scaleX, m.scaleY);
    ctx.translate(0, -r * 0.58);
    ctx.scale(sc, sc);

    if (m.airType === 'pump') {
      // 1) RED & SILVER HAND BALLOON PUMP (ハンドポンプ)
      const plungerOffset = press * 18;
      // Silver steel plunger rod
      ctx.fillStyle = '#CFD6DC';
      ctx.strokeStyle = '#6E7A85';
      ctx.lineWidth = 2;
      ctx.fillRect(-4, -46 + plungerOffset, 8, 28);
      ctx.strokeRect(-4, -46 + plungerOffset, 8, 28);
      // Black matte T-handle
      ctx.fillStyle = '#3B4046';
      ctx.beginPath();
      ctx.roundRect(-24, -54 + plungerOffset, 48, 12, 6);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(-18, -52 + plungerOffset, 32, 3);

      // Cylindrical glossy red pump body
      const pGrad = ctx.createLinearGradient(-16, 0, 18, 0);
      pGrad.addColorStop(0, '#F26B5E');
      pGrad.addColorStop(0.35, '#DF4A3D');
      pGrad.addColorStop(1, '#A62D22');
      ctx.fillStyle = pGrad;
      ctx.strokeStyle = '#7D2018';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-16, -22, 32, 52, 6);
      ctx.fill();
      ctx.stroke();

      // Specular vertical highlight
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.fillRect(-10, -18, 5, 42);

      // Side air hose/nozzle pointing up-right!
      ctx.strokeStyle = '#40464D';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(14, 18);
      ctx.quadraticCurveTo(32, 16, 30, -12);
      ctx.stroke();
      // Tapered silver nozzle tip
      ctx.fillStyle = '#C9D2DA';
      ctx.beginPath();
      ctx.moveTo(26, -12);
      ctx.lineTo(34, -12);
      ctx.lineTo(31, -24);
      ctx.lineTo(29, -24);
      ctx.closePath();
      ctx.fill();

      // Black base foot
      ctx.fillStyle = '#3B4046';
      ctx.beginPath();
      ctx.roundRect(-26, 26, 52, 9, 4);
      ctx.fill();
    } else if (m.airType === 'helium') {
      // 2) PASTEL-BLUE PARTY HELIUM TANK (ヘリウムガスボンベ)
      // Cylindrical steel tank body
      const hGrad = ctx.createLinearGradient(-24, 0, 24, 0);
      hGrad.addColorStop(0, '#AEE2FC');
      hGrad.addColorStop(0.35, '#72C2EE');
      hGrad.addColorStop(1, '#4392C2');
      ctx.fillStyle = hGrad;
      ctx.strokeStyle = '#2B688E';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-22, 30);
      ctx.lineTo(-22, -10);
      ctx.arc(0, -10, 22, Math.PI, 0);
      ctx.lineTo(22, 30);
      ctx.quadraticCurveTo(0, 36, -22, 30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Clean white band stripe (no text!)
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(-20, 2, 40, 12);
      // Specular metallic sheen
      ctx.fillStyle = 'rgba(255,255,255,0.38)';
      ctx.beginPath();
      ctx.roundRect(-14, -22, 6, 48, 3);
      ctx.fill();

      // Brass collar & valve wheel
      ctx.fillStyle = '#D9B15A';
      ctx.strokeStyle = '#8F6F28';
      ctx.lineWidth = 2;
      ctx.fillRect(-6, -42, 12, 12);
      ctx.strokeRect(-6, -42, 12, 12);
      ctx.fillStyle = '#2C6A91';
      ctx.beginPath();
      ctx.roundRect(-14, -49, 28, 7, 3);
      ctx.fill();

      // Tilting black rubber helium nozzle
      ctx.save();
      ctx.translate(6, -38);
      ctx.rotate(-0.35 - press * 0.25);
      ctx.fillStyle = '#333940';
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(22, -3);
      ctx.lineTo(22, 3);
      ctx.lineTo(0, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (m.airType === 'soap') {
      // 3) CLEAR SOAP BUBBLE BOTTLE & DIPPING WAND (しゃぼんだま)
      // Yellow dipping wand rising out of bottle!
      const wandLift = press * 14 + Math.sin(time * 2.5) * 2;
      ctx.strokeStyle = '#E5B22C';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(0, -34 - wandLift);
      ctx.stroke();
      // Circular bubble wand ring with shimmering soap film inside!
      ctx.fillStyle = 'rgba(190, 245, 240, 0.55)';
      ctx.strokeStyle = '#F2C13A';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, -45 - wandLift, 11, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Clear bottle filled with minty soapy water
      ctx.fillStyle = 'rgba(175, 238, 228, 0.62)';
      ctx.strokeStyle = '#529C92';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-20, -14, 40, 46, 8);
      ctx.fill();
      ctx.stroke();

      // Water surface meniscus inside bottle
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(0, -3, 17, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      // White bottle cap collar
      ctx.fillStyle = '#F7F5EE';
      ctx.strokeStyle = '#AEB5B2';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-14, -22, 28, 10, 3);
      ctx.fill();
      ctx.stroke();
      // Glass highlight
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(-14, -10, 5, 34);
    } else if (m.airType === 'warm') {
      // 4) MATTE-YELLOW HOUSEHOLD HAIRDRYER (ドライヤー)
      ctx.save();
      ctx.translate(-2, 0);
      // Handle
      ctx.fillStyle = '#E3B942';
      ctx.strokeStyle = '#99751B';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(4, 0);
      ctx.lineTo(-2, 34);
      ctx.lineTo(-16, 32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Little dark power switch button on handle
      ctx.fillStyle = '#4A4640';
      ctx.beginPath();
      ctx.roundRect(-6, 8, 5, 11, 2);
      ctx.fill();

      // Barrel angled slightly upward toward the room
      ctx.rotate(-0.28);
      const dGrad = ctx.createLinearGradient(0, -24, 0, 12);
      dGrad.addColorStop(0, '#FFE485');
      dGrad.addColorStop(0.55, '#F2C54C');
      dGrad.addColorStop(1, '#C99824');
      ctx.fillStyle = dGrad;
      ctx.beginPath();
      ctx.moveTo(-26, -18);
      ctx.lineTo(24, -13);
      ctx.lineTo(24, 7);
      ctx.lineTo(-26, 12);
      ctx.arc(-26, -3, 15, Math.PI * 0.5, Math.PI * 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Concentrator nozzle tip
      ctx.fillStyle = '#4A4640';
      ctx.beginPath();
      ctx.roundRect(22, -14, 11, 22, 2);
      ctx.fill();
      // Warm glow shimmer when blowing!
      if (press > 0.05) {
        ctx.fillStyle = `rgba(255, 220, 140, ${press * 0.6})`;
        ctx.beginPath();
        ctx.ellipse(38, -3, 8 + press * 8, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (m.airType === 'horn') {
      // 5) REAL PAPER PARTY BLOWER / WHISTLE (ふきもどし)
      ctx.save();
      ctx.translate(-12, 8);
      ctx.rotate(-0.42);
      // White plastic mouthpiece
      ctx.fillStyle = '#F6F4EE';
      ctx.strokeStyle = '#8F8A82';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-24, -6, 22, 12, 4);
      ctx.fill();
      ctx.stroke();

      // Coiled festive striped paper tube that physically UNROLLS when pressed!!
      const unroll = press * 36;
      const hGrad = ctx.createLinearGradient(0, -8, 0, 8);
      hGrad.addColorStop(0, '#F07562');
      hGrad.addColorStop(0.5, '#D94D3D');
      hGrad.addColorStop(1, '#A83225');
      ctx.fillStyle = hGrad;
      ctx.strokeStyle = '#822319';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-4, -7, 26 + unroll, 14, 4);
      ctx.fill();
      ctx.stroke();

      // Gold festive diagonal stripes on paper blower
      ctx.fillStyle = '#F5CF6B';
      for (let sx = 4; sx < 18 + unroll; sx += 11) {
        ctx.fillRect(sx, -6, 4, 12);
      }

      // Curled spiral tip at the end!
      const tipX = 22 + unroll;
      ctx.fillStyle = '#E35B4A';
      ctx.beginPath();
      ctx.arc(tipX, -2, 11 - press * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#F5CF6B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tipX, -2, 6 - press * 2, 0, Math.PI * 1.5);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  // Draw a Realistic Sunlit Air-Current Puff (translucent swirling air + dust motes + subtle tool cue)
  function drawAirPuff(ctx, p, time) {
    const info = AIR_TYPES[p.airs[0]];
    const secondary = p.airs.length > 1 ? AIR_TYPES[p.airs[1]] : null;
    const r = p.radius;

    ctx.save();
    ctx.translate(p.x, p.y);

    // Organic swirling translucent air-pocket boundary
    const pts = [];
    const N = 10;
    for (let i = 0; i < N; i++) {
      const ang = (i / N) * Math.PI * 2;
      const wob =
        1 +
        Math.sin(ang * 3 + time * 4.2 + p.phase) * 0.08 +
        Math.cos(ang * 2 - time * 3.1 + p.phase) * 0.06;
      pts.push({ x: Math.cos(ang) * r * wob, y: Math.sin(ang) * r * wob });
    }

    const trace = () => {
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const p0 = pts[i];
        const p1 = pts[(i + 1) % N];
        const mx = (p0.x + p1.x) * 0.5;
        const my = (p0.y + p1.y) * 0.5;
        if (i === 0) {
          const prev = pts[N - 1];
          ctx.moveTo((prev.x + p0.x) * 0.5, (prev.y + p0.y) * 0.5);
        }
        ctx.quadraticCurveTo(p0.x, p0.y, mx, my);
      }
      ctx.closePath();
    };

    trace();
    if (secondary) {
      const g = ctx.createLinearGradient(-r, -r, r, r);
      g.addColorStop(0, rgbStr(info.rgb, 0.44));
      g.addColorStop(0.5, 'rgba(255,255,255,0.45)');
      g.addColorStop(1, rgbStr(secondary.rgb, 0.46));
      ctx.fillStyle = g;
    } else {
      const g = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r * 1.15);
      g.addColorStop(0, 'rgba(255,255,255,0.68)');
      g.addColorStop(0.55, rgbStr(info.rgb, 0.36));
      g.addColorStop(1, rgbStr(info.rgb, 0.52));
      ctx.fillStyle = g;
    }
    ctx.fill();

    // Subtle crisp sunlit air-ring rim
    ctx.strokeStyle = info.stroke;
    ctx.lineWidth = p.grabbedBy !== null ? 3 : 2.2;
    ctx.stroke();

    // Realistic internal rotating air-flow streamlines!
    ctx.save();
    ctx.rotate(time * 2.1 + p.phase);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.58, 0.15, Math.PI * 1.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.36, Math.PI * 1.2, Math.PI * 2.15);
    ctx.stroke();

    // Tiny catching dust motes / subtle physical cues per tool
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1;
      const rr = r * 0.48;
      if (p.airs.includes('soap')) {
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, 4.2, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.airs.includes('warm') ? 'rgba(255,240,185,0.9)' : 'rgba(255,255,255,0.88)';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // If helium, gentle upward chevron shimmer; if horn, subtle acoustic ring
    if (p.airs.includes('helium')) {
      ctx.strokeStyle = 'rgba(90, 175, 228, 0.78)';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-7, 3);
      ctx.lineTo(0, -5);
      ctx.lineTo(7, 3);
      ctx.stroke();
    } else if (p.airs.includes('horn')) {
      ctx.strokeStyle = 'rgba(220, 115, 95, 0.65)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Draw the 6 Real Household Inflatable Objects (Zero cartoon eyes! Authentic materials, directional light, floor shadows!)
  function drawObject(ctx, v, time) {
    const inf = v.inflationVisual; // 0 .. 3+
    const isEmpty = v.airs.length === 0 && !v.zipping;

    ctx.save();
    ctx.translate(v.x, v.y);

    // 1) Realistic directional floor shadow (light comes from upper-left window -> shadow falls lower-right!)
    if (!v.zipping) {
      const heightAboveFloor = Math.max(0, v.homeY - v.y);
      const shadowShiftX = 10 + heightAboveFloor * 0.14;
      const shadowScale = Math.max(0.28, 1 - heightAboveFloor / 460);
      const shadowAlpha = Math.max(0.04, 0.22 * shadowScale);
      ctx.save();
      ctx.translate(shadowShiftX, v.homeY - v.y + (20 + Math.min(1, inf) * 18));
      ctx.fillStyle = `rgba(92, 70, 44, ${shadowAlpha})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, (44 + inf * 12) * shadowScale, 10 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Subtle physical suction ring when player hovers an air puff nearby
    if (v.anticipation > 0.02) {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 252, 236, ${v.anticipation * 0.85})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -time * 32;
      ctx.beginPath();
      ctx.arc(0, 0, (54 + inf * 14) * v.baseScale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Smooth inflation morphing from flat/folded -> taut glossy inflated -> over-stretched
    const flatX = isEmpty ? 1.15 : 1.0;
    const flatY = isEmpty ? 0.42 : 1.0;
    const grow = 1 + inf * 0.24;
    const overTrembleX = v.overTimer > 0 ? Math.sin(time * 48) * 3 : 0;
    const overTrembleY = v.overTimer > 0 ? Math.cos(time * 54) * 3 : 0;
    const squishX = 1 + v.squishProgress * 0.34;
    const squishY = 1 - v.squishProgress * 0.34;

    const sx = (lerp(flatX, grow, Math.min(1, inf)) + Math.max(0, inf - 1) * 0.22) * v.scaleX * squishX * v.baseScale;
    const sy = (lerp(flatY, grow, Math.min(1, inf)) + Math.max(0, inf - 1) * 0.22) * v.scaleY * squishY * v.baseScale;

    ctx.translate(overTrembleX, overTrembleY);
    ctx.rotate(v.rotation);

    // Dangling real white cotton string for inflated Balloon (sways physically with velocity & wind!)
    if (v.kind === 'balloon' && inf > 0.2) {
      ctx.save();
      const ky = 36 * sy;
      const sway = Math.sin(time * 3.2 + v.phase) * 10 - v.vx * 0.06;
      ctx.strokeStyle = 'rgba(245, 240, 230, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, ky + 6);
      ctx.bezierCurveTo(sway * 0.5, ky + 28, -sway * 0.4, ky + 50, sway * 0.9, ky + 74);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.scale(sx, sy);

    if (v.kind === 'balloon') {
      // 1) REAL TRANSLUCENT RED LATEX BALLOON (赤いゴム風船)
      // Tied rubber knot neck at bottom
      ctx.fillStyle = '#C9382E';
      ctx.beginPath();
      ctx.moveTo(0, 32);
      ctx.lineTo(-7, 42);
      ctx.lineTo(7, 42);
      ctx.closePath();
      ctx.fill();

      // Translucent sunlit latex pear shape (light from upper-left!)
      const bGrad = ctx.createRadialGradient(-14, -14, 5, 0, 2, 44);
      bGrad.addColorStop(0, '#FF8F82');
      bGrad.addColorStop(0.38, '#E84C42');
      bGrad.addColorStop(0.82, '#C9332A');
      bGrad.addColorStop(1, '#E65E52'); // subtle sunlit subsurface rim bounce!
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.moveTo(0, 34);
      ctx.bezierCurveTo(-30, 24, -38, -6, -32, -22);
      ctx.bezierCurveTo(-24, -38, 24, -38, 32, -22);
      ctx.bezierCurveTo(38, -6, 30, 24, 0, 34);
      ctx.closePath();
      ctx.fill();

      // Subtle wrinkle creases when empty/flat
      if (isEmpty) {
        ctx.strokeStyle = 'rgba(130, 24, 18, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-18, -6);
        ctx.quadraticCurveTo(0, 4, 18, -4);
        ctx.stroke();
      } else {
        // Realistic glossy window-shaped specular highlight!
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.beginPath();
        ctx.ellipse(-14, -15, 8, 14, 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.beginPath();
        ctx.arc(-8, -2, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (v.kind === 'beachball') {
      // 2) REAL GLOSSY 6-PANEL VINYL BEACH BALL (ビーチボール)
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.clip();

      // Base warm white vinyl
      ctx.fillStyle = '#FCFBF7';
      ctx.fillRect(-40, -40, 80, 80);

      // Curved colored vinyl panels
      ctx.fillStyle = '#3B9BE0';
      ctx.beginPath();
      ctx.moveTo(0, -36);
      ctx.bezierCurveTo(-22, -16, -22, 16, 0, 36);
      ctx.bezierCurveTo(-40, 20, -40, -20, 0, -36);
      ctx.fill();

      ctx.fillStyle = '#F2C13A';
      ctx.beginPath();
      ctx.moveTo(0, -36);
      ctx.bezierCurveTo(22, -16, 22, 16, 0, 36);
      ctx.bezierCurveTo(40, 20, 40, -20, 0, -36);
      ctx.fill();

      ctx.fillStyle = '#EB5E4D';
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 36, 0, 0, Math.PI * 2);
      ctx.fill();

      // Top white vinyl cap circle
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, -28, 9, 0, Math.PI * 2);
      ctx.fill();

      // Directional 3D spherical shading (sunlight upper-left -> soft shadow lower-right)
      const sGrad = ctx.createRadialGradient(-12, -12, 6, 4, 6, 40);
      sGrad.addColorStop(0, 'rgba(255,255,255,0.32)');
      sGrad.addColorStop(0.6, 'rgba(255,255,255,0)');
      sGrad.addColorStop(1, 'rgba(40,55,75,0.28)');
      ctx.fillStyle = sGrad;
      ctx.fillRect(-40, -40, 80, 80);

      // Crisp glossy vinyl reflection
      if (!isEmpty) {
        ctx.fillStyle = 'rgba(255,255,255,0.52)';
        ctx.beginPath();
        ctx.ellipse(-14, -14, 7, 12, 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.strokeStyle = 'rgba(110, 120, 130, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.stroke();
    } else if (v.kind === 'glove') {
      // 3) REAL SOFT-PINK RUBBER KITCHEN GLOVE (ゴム手袋) — 5 fingers puff up!
      const gGrad = ctx.createRadialGradient(-10, -8, 6, 4, 8, 46);
      gGrad.addColorStop(0, '#FFD2DA');
      gGrad.addColorStop(0.55, '#F59CAE');
      gGrad.addColorStop(1, '#D47286');
      ctx.fillStyle = gGrad;
      ctx.strokeStyle = '#B85A6E';
      ctx.lineWidth = 2.2;

      const fSpread = isEmpty ? 0.55 : 1.0;
      const fFat = isEmpty ? 5.2 : 7.4;

      // 4 upright fingers + thumb!
      const fingers = [
        [-19 * fSpread, -24, -0.22, fFat, 19],
        [-7 * fSpread, -30, -0.07, fFat, 22],
        [6 * fSpread, -29, 0.08, fFat, 21],
        [18 * fSpread, -22, 0.24, fFat * 0.92, 17],
        [-27 * fSpread, -3, -0.82, fFat * 0.95, 16] // thumb
      ];
      fingers.forEach(([fx, fy, rot, rx, ry]) => {
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      // Plump palm body
      ctx.beginPath();
      ctx.roundRect(-24, -14, 48, 40, 16);
      ctx.fill();
      ctx.stroke();

      // Rolled cuff rim at wrist
      ctx.fillStyle = '#F7AAB9';
      ctx.beginPath();
      ctx.roundRect(-21, 22, 42, 10, 5);
      ctx.fill();
      ctx.stroke();

      // Subtle glossy latex highlights on puffed palm & fingers
      if (!isEmpty) {
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.beginPath();
        ctx.ellipse(-10, -2, 6, 11, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (v.kind === 'bag') {
      // 4) REAL TRANSLUCENT WHITE SUPERMARKET PLASTIC BAG (レジ袋)
      const puffW = isEmpty ? 34 : 38;
      // Semi-transparent crinkly polyethylene gradient
      const bgGrad = ctx.createRadialGradient(-10, -12, 6, 2, 4, 44);
      bgGrad.addColorStop(0, 'rgba(255, 255, 255, 0.86)');
      bgGrad.addColorStop(0.65, 'rgba(235, 242, 246, 0.62)');
      bgGrad.addColorStop(1, 'rgba(205, 218, 228, 0.56)');
      ctx.fillStyle = bgGrad;
      ctx.strokeStyle = 'rgba(165, 180, 192, 0.72)';
      ctx.lineWidth = 2;

      // Two characteristic supermarket bag loop handles at top
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 12, -24);
        ctx.quadraticCurveTo(s * 20, -44, s * 28, -36);
        ctx.quadraticCurveTo(s * 32, -26, s * 26, -16);
        ctx.stroke();
      }

      // Billowing faceted bag body
      ctx.beginPath();
      ctx.moveTo(-26, -24);
      ctx.quadraticCurveTo(0, -32, 26, -24);
      ctx.bezierCurveTo(puffW + 6, -4, puffW, 24, 22, 30);
      ctx.quadraticCurveTo(0, 36, -22, 30);
      ctx.bezierCurveTo(-puffW, 24, -puffW - 6, -4, -26, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Authentic crinkle light-crease facets!
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-16, -14);
      ctx.lineTo(-4, 6);
      ctx.lineTo(-14, 22);
      ctx.moveTo(14, -12);
      ctx.lineTo(6, 10);
      ctx.stroke();
    } else if (v.kind === 'ring') {
      // 5) REAL GLOSSY YELLOW VINYL SWIM RING (浮き輪) — real donut hole!
      const outerR = 38;
      const innerR = isEmpty ? 12 : 14;
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, outerR, 0, Math.PI * 2);
      ctx.arc(0, 0, innerR, 0, Math.PI * 2, true);
      ctx.closePath();

      const rGrad = ctx.createRadialGradient(-12, -12, 8, 4, 6, 42);
      rGrad.addColorStop(0, '#FFF1A6');
      rGrad.addColorStop(0.5, '#F5C93E');
      rGrad.addColorStop(1, '#CF961B');
      ctx.fillStyle = rGrad;
      ctx.fill('evenodd');

      // Alternating crisp white vinyl beach stripes
      ctx.save();
      ctx.clip('evenodd');
      ctx.fillStyle = 'rgba(255, 253, 245, 0.78)';
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 2 + 0.35);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, outerR + 4, -0.22, 0.22);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      ctx.strokeStyle = '#B88414';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, outerR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, innerR, 0, Math.PI * 2);
      ctx.stroke();

      // Glossy vinyl arc highlight
      if (!isEmpty) {
        ctx.strokeStyle = 'rgba(255,255,255,0.58)';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, 27, Math.PI * 1.05, Math.PI * 1.52);
        ctx.stroke();
      }
      ctx.restore();
    } else if (v.kind === 'kamifusen') {
      // 6) REAL JAPANESE WASHI PAPER BALLOON (紙風船 / Kamifusen!)
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, 35, 0, Math.PI * 2);
      ctx.clip();

      // Translucent striped traditional washi paper panels
      const panels = ['#E65F52', '#F4CD55', '#5EB0D9', '#6BB87B'];
      ctx.fillStyle = '#F7F1E1';
      ctx.fillRect(-40, -40, 80, 80);

      for (let i = 0; i < 4; i++) {
        const x1 = -35 + i * 17.5;
        ctx.fillStyle = panels[i];
        ctx.globalAlpha = 0.85;
        ctx.fillRect(x1, -36, 17.5, 72);
      }
      ctx.globalAlpha = 1;

      // Delicate translucent paper rib lines (authentic kamifusen creases!)
      ctx.strokeStyle = 'rgba(255, 250, 238, 0.72)';
      ctx.lineWidth = 1.6;
      for (const rx of [-22, -8, 8, 22]) {
        ctx.beginPath();
        ctx.moveTo(0, -35);
        ctx.quadraticCurveTo(rx * 1.4, 0, 0, 35);
        ctx.stroke();
      }

      // Soft sunlit paper translucency shading
      const kGrad = ctx.createRadialGradient(-10, -10, 6, 4, 6, 38);
      kGrad.addColorStop(0, 'rgba(255,255,245,0.34)');
      kGrad.addColorStop(0.65, 'rgba(255,255,255,0)');
      kGrad.addColorStop(1, 'rgba(70,50,35,0.24)');
      ctx.fillStyle = kGrad;
      ctx.fillRect(-40, -40, 80, 80);
      ctx.restore();

      // Authentic little round blow-hole on top of Kamifusen!
      ctx.fillStyle = '#524438';
      ctx.beginPath();
      ctx.ellipse(0, -32, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(130, 105, 80, 0.4)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 35, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore(); // end body scale
    ctx.restore();
  }

  // Draw realistic thin-film iridescent Soap Bubbles
  function drawBubble(ctx, b, time) {
    ctx.save();
    ctx.translate(b.x, b.y);
    const wob = Math.sin(time * 5 + b.phase) * 0.045;
    ctx.scale(1 + wob, 1 - wob);

    const g = ctx.createRadialGradient(-b.r * 0.3, -b.r * 0.3, b.r * 0.1, 0, 0, b.r);
    g.addColorStop(0, 'rgba(255,255,255,0.48)');
    g.addColorStop(0.6, `hsla(${b.hue}, 82%, 78%, 0.12)`);
    g.addColorStop(0.88, `hsla(${(b.hue + 75) % 360}, 90%, 74%, 0.34)`);
    g.addColorStop(1, 'rgba(255,255,255,0.82)');

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `hsla(${(b.hue + 120) % 360}, 80%, 82%, 0.72)`;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Crisp window reflection on the soap film
    ctx.fillStyle = 'rgba(255,255,255,0.84)';
    ctx.beginPath();
    ctx.ellipse(-b.r * 0.34, -b.r * 0.34, b.r * 0.2, b.r * 0.11, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Draw Real Dandelion Fluff, Cherry Petals, & Flying Tissues swept in by the Spring Wind!
  function drawGustElements(ctx, gustItems, time) {
    ctx.save();
    gustItems.forEach((it) => {
      ctx.save();
      ctx.translate(it.x, it.y);
      ctx.rotate(it.rot);

      if (it.kind === 'petal') {
        // Real notched pale-pink sakura petal fluttering with realistic flip!
        const flip = 0.45 + 0.55 * Math.abs(Math.cos(time * 3.8 + it.phase));
        ctx.scale(1, flip);
        ctx.fillStyle = it.color;
        ctx.beginPath();
        ctx.moveTo(0, -it.size);
        ctx.bezierCurveTo(it.size, -it.size * 0.6, it.size * 0.9, it.size * 0.7, 0, it.size);
        ctx.bezierCurveTo(-it.size * 0.9, it.size * 0.7, -it.size, -it.size * 0.6, 0, -it.size);
        ctx.fill();
      } else if (it.kind === 'dandelion') {
        // Real fluffy white dandelion seed (たんぽぽの綿毛)!
        const s = it.size;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.lineWidth = 1.4;
        // Stem
        ctx.beginPath();
        ctx.moveTo(0, s * 0.8);
        ctx.lineTo(0, -s * 0.15);
        ctx.stroke();
        // Tiny brown seed at bottom
        ctx.fillStyle = '#8C6E52';
        ctx.beginPath();
        ctx.ellipse(0, s * 0.85, 2.2, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        // Delicate feathery parachute filaments
        for (let a = -1.1; a <= 1.11; a += 0.36) {
          ctx.beginPath();
          ctx.moveTo(0, -s * 0.15);
          ctx.lineTo(Math.sin(a) * s, -s * 0.15 - Math.cos(a) * s * 0.85);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.arc(0, -s * 0.65, s * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else if (it.kind === 'tissue') {
        // Real fluttering white tissue sheet!
        const s = it.size;
        const bend = Math.sin(time * 5.2 + it.phase) * 7;
        ctx.fillStyle = 'rgba(255, 255, 253, 0.88)';
        ctx.strokeStyle = 'rgba(205, 200, 192, 0.55)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-s, -s * 0.65);
        ctx.quadraticCurveTo(0, -s * 0.85 + bend, s, -s * 0.55);
        ctx.quadraticCurveTo(s * 0.85, bend * 0.4, s * 0.95, s * 0.6);
        ctx.quadraticCurveTo(0, s * 0.4 + bend, -s * 0.95, s * 0.65);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    });
    ctx.restore();
  }

  // Draw silky sunlit Wind Draft Ribbons from swiping empty room space
  function drawWindRibbons(ctx, ribbons) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ribbons.forEach((rb) => {
      if (rb.points.length < 2) return;
      for (let i = 1; i < rb.points.length; i++) {
        const p0 = rb.points[i - 1];
        const p1 = rb.points[i];
        const life = Math.min(p0.life, p1.life);
        if (life <= 0) continue;
        ctx.strokeStyle = `rgba(255, 253, 245, ${life * 0.68})`;
        ctx.lineWidth = 2.5 + life * 9;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
    });
    ctx.restore();
  }

  function drawParticles(ctx, particles) {
    ctx.save();
    particles.forEach((pt) => {
      const a = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      ctx.save();
      ctx.globalAlpha = a;
      if (pt.kind === 'ring') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 2.8 * a;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (1.7 - a * 0.7), 0, Math.PI * 2);
        ctx.stroke();
      } else if (pt.kind === 'ghost') {
        ctx.strokeStyle = 'rgba(255,255,255,0.88)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });
    ctx.restore();
  }

  // Subtle wordless visual onboarding hint pointing from starter air puff to the flat Red Balloon
  function drawOnboardingCue(ctx, puff, targetObj, time, alpha) {
    if (!puff || !targetObj || alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const cycle = (time * 0.75) % 1;
    ctx.strokeStyle = `rgba(255,255,255,${(1 - cycle) * 0.85})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(puff.x, puff.y, puff.radius + 5 + cycle * 24, 0, Math.PI * 2);
    ctx.stroke();

    const mx = (puff.x + targetObj.x) * 0.5;
    const my = Math.min(puff.y, targetObj.y) - 36;
    ctx.strokeStyle = 'rgba(255,255,255,0.78)';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.setLineDash([7, 10]);
    ctx.lineDashOffset = -time * 38;
    ctx.beginPath();
    ctx.moveTo(puff.x, puff.y);
    ctx.quadraticCurveTo(mx, my, targetObj.x, targetObj.y - 12);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Clean minimal zero-text corner buttons (Sound & Tidy Reset — the big Fan itself is directly tappable!)
  function drawCornerButtons(ctx, buttons, muted, room) {
    // 1) Sound button (top-left)
    const sb = buttons.sound;
    ctx.save();
    ctx.translate(sb.x, sb.y);
    ctx.fillStyle = 'rgba(255,253,248,0.84)';
    ctx.strokeStyle = 'rgba(135,120,100,0.32)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, sb.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = muted ? '#A39B93' : '#5E5346';
    ctx.strokeStyle = muted ? '#A39B93' : '#5E5346';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.lineTo(-4, -5);
    ctx.lineTo(3, -11);
    ctx.lineTo(3, 11);
    ctx.lineTo(-4, 5);
    ctx.lineTo(-10, 5);
    ctx.closePath();
    ctx.fill();

    if (muted) {
      ctx.strokeStyle = '#D95D52';
      ctx.beginPath();
      ctx.moveTo(8, -5);
      ctx.lineTo(15, 5);
      ctx.moveTo(15, -5);
      ctx.lineTo(8, 5);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(5, 0, 6, -0.7, 0.7);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(5, 0, 11, -0.75, 0.75);
      ctx.stroke();
    }
    ctx.restore();

    // 2) Tidy Reset button (top-right)
    const rb = buttons.reset;
    ctx.save();
    ctx.translate(rb.x, rb.y);
    ctx.fillStyle = 'rgba(255,253,248,0.84)';
    ctx.strokeStyle = 'rgba(135,120,100,0.32)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, rb.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Clean circular refresh arrow icon (zero text)
    ctx.strokeStyle = '#5E5346';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 10, -Math.PI * 0.7, Math.PI * 0.95);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.lineTo(-10, -11);
    ctx.lineTo(-4, -9);
    ctx.stroke();
    ctx.restore();
  }

  window.Kuuki.art = {
    drawLivingRoom,
    drawStandFan,
    drawFanAirflow,
    drawAirTool,
    drawAirPuff,
    drawObject,
    drawBubble,
    drawWindRibbons,
    drawParticles,
    drawOnboardingCue,
    drawCornerButtons
  };
})();

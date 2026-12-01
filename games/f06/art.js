(function () {
  'use strict';

  const INK = '#3A2D4C';
  const TAU = Math.PI * 2;

  let paperPattern = null;

  function ensurePaperPattern(ctx) {
    if (paperPattern) return paperPattern;
    const off = document.createElement('canvas');
    off.width = 160;
    off.height = 160;
    const octx = off.getContext('2d');
    octx.clearRect(0, 0, 160, 160);
    for (let i = 0; i < 420; i++) {
      const x = (i * 53) % 160;
      const y = (i * 97 + ((i * 13) % 29)) % 160;
      const a = (i % 2 === 0) ? 0.028 : 0.022;
      octx.fillStyle = (i % 3 === 0) ? `rgba(110, 82, 56, ${a})` : `rgba(255, 255, 255, ${a + 0.015})`;
      octx.fillRect(x, y, 2, 2);
    }
    paperPattern = ctx.createPattern(off, 'repeat');
    return paperPattern;
  }

  function drawStar4(ctx, x, y, r, rot = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 === 0 ? r : r * 0.34;
      const a = (i * Math.PI) / 4;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawStar5(ctx, x, y, r, rot = -Math.PI / 2) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.45;
      const a = (i * Math.PI) / 5;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawHeart(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(-s * 1.1, -s * 0.45, -s * 0.65, -s * 1.25, 0, -s * 0.55);
    ctx.bezierCurveTo(s * 0.65, -s * 1.25, s * 1.1, -s * 0.45, 0, s * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawCuteFace(ctx, x, y, scale = 1, mood = 'happy', blink = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Rosy cheeks
    ctx.fillStyle = 'rgba(255, 130, 155, 0.45)';
    ctx.beginPath();
    ctx.ellipse(-15, 4, 6.2, 3.8, 0, 0, TAU);
    ctx.ellipse(15, 4, 6.2, 3.8, 0, 0, TAU);
    ctx.fill();

    // Eyes
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';

    if (blink || mood === 'joy') {
      ctx.beginPath();
      ctx.arc(-10, -2, 4.2, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(10, -2, 4.2, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else if (mood === 'wow') {
      ctx.beginPath();
      ctx.arc(-10, -2, 4.6, 0, TAU);
      ctx.arc(10, -2, 4.6, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#FFF';
      ctx.beginPath();
      ctx.arc(-11.4, -3.5, 1.7, 0, TAU);
      ctx.arc(8.6, -3.5, 1.7, 0, TAU);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(-10, -2, 3.6, 0, TAU);
      ctx.arc(10, -2, 3.6, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#FFF';
      ctx.beginPath();
      ctx.arc(-11.2, -3.2, 1.3, 0, TAU);
      ctx.arc(8.8, -3.2, 1.3, 0, TAU);
      ctx.fill();
    }

    // Mouth
    if (mood === 'wow') {
      ctx.fillStyle = '#FF7B89';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 6.5, 4.2, 5.2, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
    } else if (mood === 'sing') {
      ctx.fillStyle = '#FF7B89';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 4.5, 5.2, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 3.2, 4.6, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();
  }

  // =========================================================
  // FULL-SCREEN WORLD BACKGROUND (Cozy Room OR Inside-Out Dimension!)
  // =========================================================
  function drawWorldBackground(ctx, w, h, worldDim, roomIdx, t) {
    if (!worldDim || worldDim === 'room') {
      drawRoom(ctx, w, h, roomIdx, t);
      return;
    }

    // Inside-out! The whole iPad screen IS the Hole's secret world!
    drawDimensionWorld(ctx, worldDim, w, h, t, w * 0.5, h * 0.5);

    // Add a big joyful storybook signature centerpiece for the full-screen world!
    if (worldDim === 'ocean') {
      // Gentle giant smiling pastel whale gliding peacefully across the full ocean!
      const span = w + 380;
      const wx = ((t * 36 + w * 0.25) % span) - 190;
      const wy = h * 0.28 + Math.sin(t * 1.3) * 18;
      ctx.save();
      ctx.globalAlpha = 0.88;
      drawBigOceanWhale(ctx, wx, wy, Math.min(w, h) * 0.14, t);
      ctx.restore();

      // Soft sandy sea-floor wave at bottom
      ctx.fillStyle = 'rgba(255, 232, 185, 0.42)';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.82);
      ctx.quadraticCurveTo(w * 0.28, h * 0.76, w * 0.55, h * 0.83);
      ctx.quadraticCurveTo(w * 0.82, h * 0.89, w, h * 0.8);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
    } else if (worldDim === 'star') {
      // Soft glowing stardust Milky-Way ribbon arcing across the whole sky
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 240, 195, 0.16)';
      ctx.lineWidth = 76;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-60, h * 0.72);
      ctx.quadraticCurveTo(w * 0.48, h * 0.26, w + 60, h * 0.56);
      ctx.stroke();
      ctx.restore();

      // Big cheerful shooting star gliding occasionally
      const st = (t * 0.22) % 1;
      if (st < 0.45) {
        const u = st / 0.45;
        const sx = -40 + (w + 80) * u;
        const sy = h * 0.18 + Math.sin(u * Math.PI) * 55;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 242, 165, 0.65)';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx - 68, sy - 10);
        ctx.lineTo(sx, sy);
        ctx.stroke();
        ctx.fillStyle = '#FFF5A8';
        drawStar5(ctx, sx, sy, 14, t * 4);
        ctx.restore();
      }
    } else if (worldDim === 'cloud') {
      // Plump cloud floor pillows along the bottom!
      ctx.fillStyle = 'rgba(255, 253, 248, 0.92)';
      for (let x = -30; x <= w + 60; x += 110) {
        ctx.beginPath();
        ctx.arc(x, h * 0.91 + Math.sin(t * 1.4 + x * 0.02) * 5, 86, 0, TAU);
        ctx.fill();
      }
    } else if (worldDim === 'music') {
      // Joyful pastel concert floor wave at bottom
      ctx.fillStyle = 'rgba(255, 250, 235, 0.34)';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.8);
      for (let x = 0; x <= w + 60; x += 60) {
        ctx.lineTo(x, h * 0.8 + Math.sin(x * 0.02 + t * 3.2) * 10);
      }
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
    }

    // Subtle paper grain over full-screen dimension so the storybook cohesion stays magical
    const pat = ensurePaperPattern(ctx);
    if (pat) {
      ctx.save();
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  function drawBigOceanWhale(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y);
    // Tail fin
    const wag = Math.sin(t * 3.5) * 0.14;
    ctx.save();
    ctx.translate(-s * 1.05, s * 0.05);
    ctx.rotate(wag);
    ctx.fillStyle = '#87CEFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-s * 0.45, -s * 0.55, -s * 0.72, -s * 0.36);
    ctx.quadraticCurveTo(-s * 0.42, 0, -s * 0.72, s * 0.34);
    ctx.quadraticCurveTo(-s * 0.45, s * 0.52, 0, 0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();

    // Plump whale body
    ctx.fillStyle = '#87CEFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 1.15, s * 0.68, 0, 0, TAU);
    ctx.fill(); ctx.stroke();

    // Cream belly
    ctx.fillStyle = '#EAF7FF';
    ctx.beginPath();
    ctx.ellipse(s * 0.12, s * 0.32, s * 0.82, s * 0.28, 0, 0, Math.PI);
    ctx.fill();

    // Cute bubbly water-heart spout!
    ctx.strokeStyle = 'rgba(220, 252, 255, 0.88)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s * 0.15, -s * 0.66);
    ctx.quadraticCurveTo(s * 0.05, -s * 1.2, -s * 0.22, -s * 1.02 + Math.sin(t * 6) * 5);
    ctx.moveTo(s * 0.15, -s * 0.66);
    ctx.quadraticCurveTo(s * 0.3, -s * 1.2, s * 0.52, -s * 1.02 + Math.cos(t * 6) * 5);
    ctx.stroke();

    // Friendly face
    drawCuteFace(ctx, s * 0.48, -s * 0.02, s / 55, 'happy', Math.sin(t * 1.5) > 0.94);
    ctx.restore();
  }

  // =========================================================
  // ROOMS (3 Storybook Stages)
  // =========================================================
  function drawRoom(ctx, w, h, roomIdx, t) {
    if (roomIdx === 0) drawTeaRoom(ctx, w, h, t);
    else if (roomIdx === 1) drawGardenRoom(ctx, w, h, t);
    else drawBedroomRoom(ctx, w, h, t);

    // Subtle handcrafted paper texture over room
    const pat = ensurePaperPattern(ctx);
    if (pat) {
      ctx.save();
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  function drawTeaRoom(ctx, w, h, t) {
    // Warm cream wallpaper with gentle pastel stripes
    ctx.fillStyle = '#FAF2E3';
    ctx.fillRect(0, 0, w, h);

    const stripeW = Math.max(44, w / 18);
    ctx.fillStyle = 'rgba(255, 224, 196, 0.42)';
    for (let x = 0; x < w; x += stripeW * 2) {
      ctx.fillRect(x, 0, stripeW, h * 0.72);
    }

    // Wainscotting (soft sage-mint lower wall)
    const wainY = h * 0.56;
    ctx.fillStyle = '#D7EFE3';
    ctx.fillRect(0, wainY, w, h - wainY);
    ctx.fillStyle = '#FFFDF7';
    ctx.fillRect(0, wainY - 8, w, 12);
    ctx.strokeStyle = 'rgba(58, 45, 76, 0.16)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, wainY - 8);
    ctx.lineTo(w, wainY - 8);
    ctx.moveTo(0, wainY + 4);
    ctx.lineTo(w, wainY + 4);
    ctx.stroke();

    // Arched sunny window
    const winX = w * 0.5;
    const winY = h * 0.3;
    const winR = Math.min(w, h) * 0.17;
    const winPath = new Path2D();
    winPath.arc(winX, winY, winR, Math.PI, 0);
    winPath.lineTo(winX + winR, winY + winR * 0.72);
    winPath.lineTo(winX - winR, winY + winR * 0.72);
    winPath.closePath();

    ctx.save();
    ctx.save();
    ctx.clip(winPath);
    const skyG = ctx.createLinearGradient(0, winY - winR, 0, winY + winR);
    skyG.addColorStop(0, '#9AD9FF');
    skyG.addColorStop(1, '#DFF5FF');
    ctx.fillStyle = skyG;
    ctx.fillRect(winX - winR, winY - winR, winR * 2, winR * 2);

    // Drifting clouds outside
    const cx1 = winX - winR + ((t * 14) % (winR * 2.6)) - winR * 0.3;
    const cx2 = winX - winR + ((t * 9 + winR * 1.3) % (winR * 2.6)) - winR * 0.3;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    drawMiniCloud(ctx, cx1, winY - winR * 0.25, winR * 0.26);
    drawMiniCloud(ctx, cx2, winY + winR * 0.15, winR * 0.2);
    ctx.restore();

    ctx.strokeStyle = '#FFFDF9';
    ctx.lineWidth = 10;
    ctx.stroke(winPath);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke(winPath);

    // Window mullions
    ctx.beginPath();
    ctx.moveTo(winX, winY - winR);
    ctx.lineTo(winX, winY + winR * 0.72);
    ctx.moveTo(winX - winR, winY + winR * 0.08);
    ctx.lineTo(winX + winR, winY + winR * 0.08);
    ctx.strokeStyle = '#FFFDF9';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(58,45,76,0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Pastel bunting garland near top
    drawBunting(ctx, w, h * 0.12, t, ['#FF9BB0', '#FFD670', '#7FD8BE', '#9BB8FF', '#FFBA86']);

    // Tea-party scalloped table surface at bottom
    const tableY = h * 0.73;
    ctx.fillStyle = '#F2C59B';
    ctx.fillRect(0, tableY, w, h - tableY);

    // Scalloped cream & berry tablecloth
    ctx.fillStyle = '#FFF8EE';
    ctx.beginPath();
    ctx.moveTo(0, tableY);
    ctx.lineTo(w, tableY);
    ctx.lineTo(w, tableY + 34);
    const scStep = 44;
    for (let x = w; x >= -scStep; x -= scStep) {
      ctx.quadraticCurveTo(x - scStep * 0.5, tableY + 58, x - scStep, tableY + 34);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(58,45,76,0.22)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Subtle table top line
    ctx.strokeStyle = 'rgba(58,45,76,0.18)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, tableY);
    ctx.lineTo(w, tableY);
    ctx.stroke();
  }

  function drawGardenRoom(ctx, w, h, t) {
    // Soft sky
    const g = ctx.createLinearGradient(0, 0, 0, h * 0.75);
    g.addColorStop(0, '#A5E2FF');
    g.addColorStop(0.65, '#DCF5FF');
    g.addColorStop(1, '#FFF8DF');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Smiling paper sun in top-right corner
    const sunX = w * 0.84;
    const sunY = h * 0.22;
    const sunR = Math.min(w, h) * 0.085;
    ctx.save();
    ctx.translate(sunX, sunY);
    ctx.rotate(t * 0.12);
    ctx.fillStyle = '#FFE066';
    for (let i = 0; i < 12; i++) {
      ctx.save();
      ctx.rotate((i * TAU) / 12);
      ctx.beginPath();
      ctx.roundRect(-5, -sunR * 1.48, 10, sunR * 0.4, 5);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    ctx.fillStyle = '#FFD166';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, TAU);
    ctx.fill();
    ctx.stroke();
    drawCuteFace(ctx, sunX, sunY + 3, sunR / 44, 'happy', false);

    // Fluffy drifting clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    drawMiniCloud(ctx, ((t * 10 + w * 0.2) % (w + 200)) - 100, h * 0.2, 42);
    drawMiniCloud(ctx, ((t * 7 + w * 0.62) % (w + 200)) - 100, h * 0.28, 32);

    // Distant rolling hill
    ctx.fillStyle = '#BCE8B4';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.65);
    ctx.quadraticCurveTo(w * 0.28, h * 0.46, w * 0.56, h * 0.6);
    ctx.quadraticCurveTo(w * 0.82, h * 0.7, w, h * 0.54);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Cute white paper fence
    const fenceY = h * 0.62;
    ctx.fillStyle = '#FFFDF7';
    ctx.strokeStyle = 'rgba(58, 45, 76, 0.22)';
    ctx.lineWidth = 2;
    ctx.fillRect(0, fenceY + 12, w, 10);
    ctx.fillRect(0, fenceY + 34, w, 10);
    for (let x = 22; x < w; x += 52) {
      ctx.beginPath();
      ctx.moveTo(x - 10, fenceY + 54);
      ctx.lineTo(x - 10, fenceY + 4);
      ctx.lineTo(x, fenceY - 8);
      ctx.lineTo(x + 10, fenceY + 4);
      ctx.lineTo(x + 10, fenceY + 54);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Foreground meadow hill
    ctx.fillStyle = '#8FD694';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.7);
    ctx.quadraticCurveTo(w * 0.35, h * 0.63, w * 0.68, h * 0.71);
    ctx.quadraticCurveTo(w * 0.88, h * 0.75, w, h * 0.68);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Swaying little wildflowers
    const flowerSpots = [0.08, 0.18, 0.31, 0.47, 0.64, 0.79, 0.91];
    const petalCols = ['#FF9BB0', '#FFE066', '#FFFDF7', '#C3A6FF'];
    flowerSpots.forEach((fx, i) => {
      const px = w * fx;
      const py = h * (0.76 + (i % 3) * 0.045);
      const sway = Math.sin(t * 2.1 + i * 1.4) * 3;
      ctx.strokeStyle = '#53A667';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(px, py + 16);
      ctx.quadraticCurveTo(px + sway * 0.5, py + 7, px + sway, py);
      ctx.stroke();
      ctx.fillStyle = petalCols[i % petalCols.length];
      for (let p = 0; p < 5; p++) {
        const a = (p * TAU) / 5 + t * 0.2;
        ctx.beginPath();
        ctx.arc(px + sway + Math.cos(a) * 5, py + Math.sin(a) * 5, 3.6, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = '#FFD166';
      ctx.beginPath();
      ctx.arc(px + sway, py, 3.2, 0, TAU);
      ctx.fill();
    });
  }

  function drawBedroomRoom(ctx, w, h, t) {
    // Cozy pastel lavender-twilight nursery wall
    const g = ctx.createLinearGradient(0, 0, 0, h * 0.78);
    g.addColorStop(0, '#D8D3F8');
    g.addColorStop(1, '#EFE8FF');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Subtle wall stars/polka dots
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    const gap = 74;
    for (let y = 50; y < h * 0.72; y += gap) {
      for (let x = 35; x < w; x += gap) {
        const ox = ((Math.floor(y / gap) % 2) * gap) / 2;
        if ((x + y) % 3 === 0) drawStar4(ctx, x + ox, y, 6, 0);
        else {
          ctx.beginPath();
          ctx.arc(x + ox, y, 3.2, 0, TAU);
          ctx.fill();
        }
      }
    }

    // Round moon window
    const winX = w * 0.5;
    const winY = h * 0.31;
    const winR = Math.min(w, h) * 0.165;
    const winPath = new Path2D();
    winPath.arc(winX, winY, winR, 0, TAU);
    ctx.save();
    ctx.save();
    ctx.clip(winPath);
    const ng = ctx.createLinearGradient(0, winY - winR, 0, winY + winR);
    ng.addColorStop(0, '#2B2561');
    ng.addColorStop(1, '#584B9E');
    ctx.fillStyle = ng;
    ctx.fillRect(winX - winR, winY - winR, winR * 2, winR * 2);

    // Moon & stars in window
    ctx.fillStyle = '#FFE787';
    ctx.beginPath();
    ctx.arc(winX - winR * 0.16, winY - winR * 0.1, winR * 0.36, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#3B3278';
    ctx.beginPath();
    ctx.arc(winX - winR * 0.02, winY - winR * 0.2, winR * 0.31, 0, TAU);
    ctx.fill();

    ctx.fillStyle = '#FFF7C2';
    for (let i = 0; i < 6; i++) {
      const sx = winX - winR * 0.6 + ((i * 59) % Math.floor(winR * 1.3));
      const sy = winY - winR * 0.55 + ((i * 41) % Math.floor(winR * 1.1));
      const sr = 3.5 + Math.sin(t * 3 + i) * 1.8;
      drawStar4(ctx, sx, sy, sr, 0);
    }
    ctx.restore();
    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 10;
    ctx.stroke(winPath);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke(winPath);
    ctx.restore();

    // Warm fairy-light bunting
    drawFairyLights(ctx, w, h * 0.13, t);

    // Wooden floor + cozy oval pastel quilt rug
    const floorY = h * 0.72;
    ctx.fillStyle = '#E8CCB4';
    ctx.fillRect(0, floorY, w, h - floorY);
    ctx.strokeStyle = 'rgba(58,45,76,0.16)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(w, floorY);
    ctx.stroke();

    // Cozy quilt rug
    ctx.save();
    ctx.fillStyle = '#FFCCD8';
    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.85, w * 0.38, h * 0.11, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(58,45,76,0.2)';
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  function drawMiniCloud(ctx, x, y, s) {
    ctx.beginPath();
    ctx.arc(x, y, s * 0.55, 0, TAU);
    ctx.arc(x - s * 0.45, y + s * 0.12, s * 0.42, 0, TAU);
    ctx.arc(x + s * 0.48, y + s * 0.12, s * 0.44, 0, TAU);
    ctx.fill();
  }

  function drawBunting(ctx, w, yBase, t, cols) {
    ctx.save();
    ctx.strokeStyle = 'rgba(58, 45, 76, 0.35)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-10, yBase - 24);
    ctx.quadraticCurveTo(w * 0.5, yBase + 36, w + 10, yBase - 24);
    ctx.stroke();

    const count = 13;
    for (let i = 1; i < count; i++) {
      const u = i / count;
      const x = -10 + (w + 20) * u;
      const y = (1 - u) * (1 - u) * (yBase - 24) + 2 * (1 - u) * u * (yBase + 36) + u * u * (yBase - 24);
      const sway = Math.sin(t * 1.8 + i * 0.7) * 0.08;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(sway);
      ctx.fillStyle = cols[i % cols.length];
      ctx.strokeStyle = 'rgba(58, 45, 76, 0.38)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(14, 0);
      ctx.lineTo(0, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawFairyLights(ctx, w, yBase, t) {
    ctx.save();
    ctx.strokeStyle = 'rgba(58, 45, 76, 0.32)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-10, yBase - 22);
    ctx.quadraticCurveTo(w * 0.5, yBase + 34, w + 10, yBase - 22);
    ctx.stroke();

    const cols = ['#FFE588', '#FFB5C9', '#A8F0DF', '#B8CEFF'];
    const count = 12;
    for (let i = 1; i < count; i++) {
      const u = i / count;
      const x = -10 + (w + 20) * u;
      const y = (1 - u) * (1 - u) * (yBase - 22) + 2 * (1 - u) * u * (yBase + 34) + u * u * (yBase - 22);
      const glow = 0.65 + 0.35 * Math.sin(t * 2.6 + i * 0.9);
      ctx.fillStyle = `rgba(255, 240, 175, ${glow * 0.35})`;
      ctx.beginPath();
      ctx.arc(x, y + 10, 14, 0, TAU);
      ctx.fill();
      ctx.fillStyle = cols[i % cols.length];
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(x, y + 10, 6.5, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // =========================================================
  // 4 ALTERNATE DIMENSIONS (Rendered in World Space inside Clipped Holes!)
  // =========================================================
  function drawDimensionWorld(ctx, dim, w, h, t, holeX, holeY) {
    // Parallax offset makes moving a hole feel like sliding a window across a vast secret world!
    const px = (holeX - w * 0.5) * -0.18;
    const py = (holeY - h * 0.5) * -0.18;

    ctx.save();
    ctx.translate(px, py);

    if (dim === 'ocean') {
      const g = ctx.createLinearGradient(0, -h * 0.2, 0, h * 1.2);
      g.addColorStop(0, '#5EE6DC');
      g.addColorStop(0.5, '#1FA3B8');
      g.addColorStop(1, '#105A7A');
      ctx.fillStyle = g;
      ctx.fillRect(-w * 0.3, -h * 0.3, w * 1.6, h * 1.6);

      // Shimmering water caustic rays
      ctx.fillStyle = 'rgba(255, 255, 255, 0.11)';
      for (let i = 0; i < 6; i++) {
        const rx = w * (0.08 + i * 0.19) + Math.sin(t * 0.8 + i) * 35;
        ctx.beginPath();
        ctx.moveTo(rx, -h * 0.2);
        ctx.lineTo(rx + 65, -h * 0.2);
        ctx.lineTo(rx - 45, h * 1.2);
        ctx.lineTo(rx - 105, h * 1.2);
        ctx.closePath();
        ctx.fill();
      }

      // Swaying pastel ribbon seaweed
      for (let i = 0; i < 10; i++) {
        const kx = w * (-0.05 + i * 0.125);
        const kh = 140 + (i % 3) * 45;
        const sway = Math.sin(t * 2 + i) * 18;
        ctx.strokeStyle = i % 2 === 0 ? '#5BF0B5' : '#FF9FB5';
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(kx, h * 1.05);
        ctx.quadraticCurveTo(kx + sway, h * 1.05 - kh * 0.5, kx - sway * 0.6, h * 1.05 - kh);
        ctx.stroke();
      }

      // Swimming smiling pastel fish (lively dense school so every hole always frames fish!)
      const fishCols = ['#FF9BB0', '#FFE066', '#FFB86C', '#C5A3FF', '#FFF3B0', '#FF85A1'];
      for (let i = 0; i < 18; i++) {
        const dir = i % 2 === 0 ? 1 : -1;
        const speed = 28 + (i % 4) * 14;
        const span = w + 180;
        let fx = ((t * speed * dir + i * 115) % span + span) % span - 90;
        const fy = h * (0.08 + ((i * 0.137) % 0.82)) + Math.sin(t * 2.5 + i) * 12;
        drawCuteFish(ctx, fx, fy, 13 + (i % 3) * 4.5, fishCols[i % fishCols.length], dir, t + i);
      }

      // Rising bubbles
      for (let i = 0; i < 32; i++) {
        const bx = ((i * 73 + Math.sin(t * 1.6 + i) * 20) % (w + 80)) - 20;
        const by = h - (((t * (28 + (i % 4) * 10) + i * 57) % (h + 120)) - 40);
        const br = 4.5 + (i % 4) * 3.5;
        ctx.strokeStyle = 'rgba(255,255,255,0.82)';
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
    } else if (dim === 'star') {
      const g = ctx.createLinearGradient(0, -h * 0.2, 0, h * 1.2);
      g.addColorStop(0, '#17143D');
      g.addColorStop(0.55, '#2C2366');
      g.addColorStop(1, '#4C3585');
      ctx.fillStyle = g;
      ctx.fillRect(-w * 0.3, -h * 0.3, w * 1.6, h * 1.6);

      // Soft glowing nebula puffs
      const neb = [
        { x: w * 0.24, y: h * 0.3, r: 160, c: 'rgba(255, 138, 194, 0.2)' },
        { x: w * 0.72, y: h * 0.44, r: 190, c: 'rgba(116, 178, 255, 0.22)' },
        { x: w * 0.48, y: h * 0.72, r: 160, c: 'rgba(255, 224, 128, 0.16)' }
      ];
      neb.forEach((n) => {
        ctx.fillStyle = n.c;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, TAU);
        ctx.fill();
      });

      // Rich twinkling starfield across the entire hidden sky!
      const starCols = ['#FFF4A3', '#FFFFFF', '#B8D4FF', '#FFC2DC', '#A8F5E0'];
      for (let i = 0; i < 72; i++) {
        const sx = ((i * 107 + 25) % (w + 120)) - 60;
        const sy = ((i * 71 + 18) % (h + 120)) - 60;
        const twinkle = 0.55 + 0.45 * Math.sin(t * 3.2 + i * 1.7);
        ctx.fillStyle = starCols[i % starCols.length];
        drawStar4(ctx, sx, sy, (5.5 + (i % 4) * 3.2) * twinkle, t * 0.3 + i);
      }

      // Cute ringed pastel planets
      drawMiniPlanet(ctx, w * 0.25, h * 0.34, 30, '#FF9EBB', '#FFE07D', t);
      drawMiniPlanet(ctx, w * 0.74, h * 0.42, 32, '#7FE3D3', '#C9B3FF', t + 2);
      drawMiniPlanet(ctx, w * 0.52, h * 0.68, 26, '#FFB870', '#A8D8FF', t + 4);

      // Smiling sleepy moons (clean crescent geometry!)
      const moons = [[w * 0.54, h * 0.28], [w * 0.82, h * 0.34], [w * 0.2, h * 0.6]];
      moons.forEach(([mx, my0], idx) => {
        const my = my0 + Math.sin(t * 1.4 + idx) * 7;
        ctx.save();
        ctx.translate(mx, my);
        ctx.fillStyle = '#FFE57F';
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0.35 * Math.PI, 1.65 * Math.PI, false);
        ctx.arc(10, -2, 22, 1.52 * Math.PI, 0.48 * Math.PI, true);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 130, 155, 0.5)';
        ctx.beginPath();
        ctx.arc(-14, 7, 4, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(-15, 0, 3.5, 0, Math.PI);
        ctx.stroke();
        ctx.restore();
      });
    } else if (dim === 'cloud') {
      const g = ctx.createLinearGradient(0, -h * 0.2, 0, h * 1.2);
      g.addColorStop(0, '#FFAEC6');
      g.addColorStop(0.5, '#FFD6A5');
      g.addColorStop(1, '#FFF1C9');
      ctx.fillStyle = g;
      ctx.fillRect(-w * 0.3, -h * 0.3, w * 1.6, h * 1.6);

      // Pastel rainbow arches (two layered so rainbow is always peekable!)
      const rCols = ['#FF9BB0', '#FFD166', '#A0E8AF', '#8ECAE6', '#C9A9FF'];
      [[w * 0.5, h * 0.88, Math.min(w, h) * 0.62], [w * 0.28, h * 0.52, Math.min(w, h) * 0.32]].forEach(([rx, ry, rr]) => {
        rCols.forEach((c, idx) => {
          ctx.strokeStyle = c;
          ctx.lineWidth = 11;
          ctx.beginPath();
          ctx.arc(rx, ry, Math.max(20, rr - idx * 11), Math.PI, 0);
          ctx.stroke();
        });
      });

      // Plump drifting marshmallow clouds across the whole sky!
      for (let i = 0; i < 16; i++) {
        const cx = ((t * (14 + (i % 3) * 5) + i * 135) % (w + 220)) - 110;
        const cy = h * (0.08 + ((i * 0.163) % 0.82));
        ctx.fillStyle = 'rgba(255, 253, 248, 0.94)';
        drawMiniCloud(ctx, cx, cy, 34 + (i % 3) * 12);
      }

      // Floating pastel sprinkles & marshmallows
      const spCols = ['#FF7B9C', '#6CE0C3', '#7DAEFF', '#FFD166', '#C59BFF'];
      for (let i = 0; i < 42; i++) {
        const sx = ((i * 79) % (w + 80)) - 40;
        const sy = ((i * 59 + t * 18) % (h + 80)) - 40;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(t * 0.9 + i);
        ctx.fillStyle = spCols[i % spCols.length];
        ctx.beginPath();
        ctx.roundRect(-7, -3.2, 14, 6.4, 3.2);
        ctx.fill();
        ctx.restore();
      }
    } else if (dim === 'music') {
      const g = ctx.createLinearGradient(0, -h * 0.2, w, h * 1.2);
      g.addColorStop(0, '#FFE382');
      g.addColorStop(0.5, '#FFAC8A');
      g.addColorStop(1, '#FF8FA8');
      ctx.fillStyle = g;
      ctx.fillRect(-w * 0.3, -h * 0.3, w * 1.6, h * 1.6);

      // Gentle dancing musical staves (wavy cream ribbons)
      ctx.strokeStyle = 'rgba(255, 252, 240, 0.42)';
      ctx.lineWidth = 4;
      for (let row = 0; row < 4; row++) {
        const ry = h * (0.18 + row * 0.22);
        ctx.beginPath();
        for (let x = -80; x <= w + 80; x += 30) {
          const y = ry + Math.sin(x * 0.015 + t * 2.2 + row) * 14;
          if (x === -80) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Spinning cheerful pinwheels
      const pwSpots = [
        { x: w * 0.22, y: h * 0.28, r: 34 },
        { x: w * 0.74, y: h * 0.34, r: 40 },
        { x: w * 0.42, y: h * 0.72, r: 36 }
      ];
      pwSpots.forEach((p, idx) => {
        drawPinwheel(ctx, p.x, p.y, p.r, t * (idx % 2 === 0 ? 1.2 : -1.1) + idx);
      });

      // Bouncing musical notes
      const noteCols = ['#3A2D4C', '#FFFDF7', '#5BC8AF', '#6C9BFF', '#FF5E84'];
      for (let i = 0; i < 14; i++) {
        const nx = ((i * 113 + t * 26) % (w + 100)) - 50;
        const ny = h * (0.15 + ((i * 0.17) % 0.7)) + Math.sin(t * 4.2 + i) * 12;
        drawMusicNoteGlyph(ctx, nx, ny, 14 + (i % 3) * 3, noteCols[i % noteCols.length]);
      }
    }

    ctx.restore();
  }

  function drawCuteFish(ctx, x, y, r, color, dir, phase) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    const tailWag = Math.sin(phase * 7) * 0.25;

    ctx.fillStyle = color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;

    // Tail
    ctx.save();
    ctx.translate(-r * 0.85, 0);
    ctx.rotate(tailWag);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-r * 0.75, -r * 0.55);
    ctx.lineTo(-r * 0.75, r * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Body
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.66, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Eye
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(r * 0.42, -r * 0.1, r * 0.14, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#FFF';
    ctx.beginPath();
    ctx.arc(r * 0.46, -r * 0.14, r * 0.05, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawMiniPlanet(ctx, x, y, r, bodyCol, ringCol, t) {
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 1.3) * 6);
    ctx.rotate(-0.22);
    ctx.strokeStyle = ringCol;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.65, r * 0.44, 0, Math.PI, TAU);
    ctx.stroke();

    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = ringCol;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.65, r * 0.44, 0, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  function drawPinwheel(ctx, x, y, r, rot) {
    const cols = ['#FFFDF7', '#5BC8AF', '#7DAEFF', '#FF6E91', '#FFE066', '#C9A9FF'];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * TAU) / 6);
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(r * 0.55, -r * 0.5, r, 0);
      ctx.quadraticCurveTo(r * 0.45, r * 0.25, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#FFFDF7';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.18, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawMusicNoteGlyph(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2.4, s * 0.18);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(-s * 0.35, s * 0.35, s * 0.34, s * 0.26, -0.35, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s * 0.06, s * 0.28);
    ctx.lineTo(-s * 0.06, -s * 0.72);
    ctx.quadraticCurveTo(s * 0.55, -s * 0.58, s * 0.46, -s * 0.12);
    ctx.stroke();
    ctx.restore();
  }

  // =========================================================
  // PORTABLE HOLE RENDERING (Wiggly Organic Shape + Clipped Dimension + Stretch Handle)
  // =========================================================
  function traceHolePath(ctx, hole, t) {
    const pts = 36;
    const baseR = hole.r * hole.bounceScale;
    const vx = hole.vx || 0;
    const vy = hole.vy || 0;
    const speed = Math.min(26, Math.hypot(vx, vy));
    const stretchDir = Math.atan2(vy, vx);
    const stretchAmt = speed * 0.0045;

    ctx.beginPath();
    for (let i = 0; i <= pts; i++) {
      const a = (i / pts) * TAU;
      const wobble =
        Math.sin(a * 3 + t * 3.1 + hole.seed) * 0.028 +
        Math.cos(a * 5 - t * 2.2 + hole.seed * 1.7) * 0.016 +
        (hole.slurpPulse || 0) * Math.sin(a * 4 + t * 12) * 0.06;
      const dirAlign = Math.cos(a - stretchDir);
      const r = baseR * (1 + wobble + dirAlign * dirAlign * stretchAmt - stretchAmt * 0.4);
      const px = hole.x + Math.cos(a) * r;
      const py = hole.y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawHole(ctx, hole, w, h, t, overlappingToys, isNearPartner, roomIdx = 0, chargeInfo = null) {
    const r = hole.r * hole.bounceScale;

    // 1. Soft paper-cut outer lift halo
    ctx.save();
    traceHolePath(ctx, hole, t);
    ctx.shadowColor = 'rgba(58, 45, 76, 0.24)';
    ctx.shadowBlur = hole.dragging ? 22 : 12;
    ctx.shadowOffsetY = hole.dragging ? 8 : 4;
    ctx.fillStyle = '#1E1B3A';
    ctx.fill();
    ctx.restore();

    // 2. Clipped live alternate dimension (OR shrunken Cozy Room!) inside the hole!
    ctx.save();
    traceHolePath(ctx, hole, t);
    ctx.clip();

    if (hole.dim === 'room') {
      // The cozy Room itself is now trapped INSIDE this portable hole!!
      const miniScale = Math.max(0.28, (r * 2.35) / Math.min(w, h));
      ctx.save();
      ctx.translate(hole.x, hole.y);
      ctx.scale(miniScale, miniScale);
      ctx.translate(-w * 0.5, -h * 0.46);
      drawRoom(ctx, w, h, roomIdx, t);
      ctx.restore();
    } else {
      drawDimensionWorld(ctx, hole.dim, w, h, t, hole.x, hole.y);
    }

    // 2b. X-Ray Toy Ghosts: when the hole slides over a toy, show its glowing magic cutout inside!
    if (overlappingToys && overlappingToys.length > 0) {
      overlappingToys.forEach((toy) => {
        ctx.save();
        ctx.translate(toy.x, toy.y);
        ctx.rotate(toy.angle);
        ctx.scale(toy.scale * toy.sx, toy.scale * toy.sy);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 3.5;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, toy.baseR * 0.86, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
        // Cute surprised eyes peeking right through the dimension!
        drawCuteFace(ctx, 0, -4, 0.9, 'wow', false);
        ctx.restore();
      });
    }

    // Inner depth shadow (makes the hole genuinely feel recessed into the page!)
    const innerG = ctx.createRadialGradient(hole.x, hole.y, r * 0.62, hole.x, hole.y, r * 1.04);
    innerG.addColorStop(0, 'rgba(0,0,0,0)');
    innerG.addColorStop(0.82, 'rgba(20, 14, 42, 0.16)');
    innerG.addColorStop(1, 'rgba(20, 14, 42, 0.48)');
    ctx.fillStyle = innerG;
    ctx.fillRect(hole.x - r * 1.3, hole.y - r * 1.3, r * 2.6, r * 2.6);

    ctx.restore();

    // 3. Handmade Dimension Rim
    ctx.save();
    traceHolePath(ctx, hole, t);
    const rimColors = {
      ocean: '#67E8DF',
      star: '#FFE074',
      cloud: '#FFFDF7',
      music: '#FF9278',
      room: '#FF9BB5'
    };
    ctx.strokeStyle = rimColors[hole.dim] || '#FFFDF7';
    ctx.lineWidth = 10;
    ctx.stroke();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Decorative rim ornaments
    if (hole.dim === 'ocean') {
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8 + t * 0.35;
        const bx = hole.x + Math.cos(a) * (r + 1);
        const by = hole.y + Math.sin(a) * (r + 1);
        ctx.fillStyle = '#E8FFFD';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(bx, by, 4.5, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
    } else if (hole.dim === 'star') {
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6 - t * 0.45;
        const sx = hole.x + Math.cos(a) * (r + 2);
        const sy = hole.y + Math.sin(a) * (r + 2);
        ctx.fillStyle = '#FFF9C4';
        drawStar4(ctx, sx, sy, 7, t + i);
      }
    } else if (hole.dim === 'cloud') {
      const bumps = 14;
      for (let i = 0; i < bumps; i++) {
        const a = (i * TAU) / bumps + t * 0.15;
        const cx = hole.x + Math.cos(a) * (r + 2);
        const cy = hole.y + Math.sin(a) * (r + 2);
        ctx.fillStyle = '#FFFDF7';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 8, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
    } else if (hole.dim === 'music') {
      ctx.save();
      traceHolePath(ctx, hole, t);
      ctx.strokeStyle = '#FFE47A';
      ctx.lineWidth = 6;
      ctx.setLineDash([12, 12]);
      ctx.lineDashOffset = -t * 28;
      ctx.stroke();
      ctx.restore();
    } else if (hole.dim === 'room') {
      // Cute cozy home-frame crest at top of the Room Hole!
      ctx.save();
      ctx.translate(hole.x, hole.y - r - 3);
      ctx.fillStyle = '#FFE074';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-16, 4);
      ctx.lineTo(0, -12);
      ctx.lineTo(16, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 3b. World-Flip Charge Halo (5 joyful glowing pearls filling up around the rim!)
    if (chargeInfo && (chargeInfo.charge > 0 || chargeInfo.ready)) {
      const { charge, maxCharge, ready } = chargeInfo;
      const dotCols = ['#FF8FA3', '#FFE066', '#6CE8DF', '#9BB8FF', '#D1A6FF'];

      if (ready) {
        // Exciting pulsing rainbow beacon inviting ONE MORE TAP!
        const rip = (t * 1.15) % 1;
        ctx.beginPath();
        ctx.arc(hole.x, hole.y, r + 10 + rip * 46, 0, TAU);
        ctx.strokeStyle = `rgba(255, 224, 102, ${(1 - rip) * 0.9})`;
        ctx.lineWidth = 7;
        ctx.stroke();

        const rip2 = ((t * 1.15) + 0.5) % 1;
        ctx.beginPath();
        ctx.arc(hole.x, hole.y, r + 10 + rip2 * 46, 0, TAU);
        ctx.strokeStyle = `rgba(255, 143, 163, ${(1 - rip2) * 0.85})`;
        ctx.lineWidth = 5;
        ctx.stroke();
      }

      for (let i = 0; i < maxCharge; i++) {
        const a = -Math.PI * 0.82 + (i / (maxCharge - 1)) * Math.PI * 0.64;
        const dist = r + 20;
        const px = hole.x + Math.cos(a) * dist;
        const py = hole.y + Math.sin(a) * dist;
        const filled = i < charge || ready;
        ctx.save();
        if (filled) {
          const pulse = ready ? 1.25 + Math.sin(t * 10 + i) * 0.2 : 1.05;
          ctx.translate(px, py);
          ctx.scale(pulse, pulse);
          ctx.fillStyle = dotCols[i % dotCols.length];
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.2;
          drawStar4(ctx, 0, 0, 10, t * (ready ? 3 : 0.8) + i);
          ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(255, 252, 245, 0.78)';
          ctx.strokeStyle = 'rgba(58, 45, 76, 0.35)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px, py, 5.5, 0, TAU);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 4. Chunky 1-Finger Stretch Handle on lower-right rim!
    const handlePos = getHoleHandlePos(hole);
    const hPulse = 1 + Math.sin(t * 4 + hole.seed) * 0.08 + (hole.resizing ? 0.2 : 0);
    ctx.save();
    ctx.translate(handlePos.x, handlePos.y);
    ctx.scale(hPulse, hPulse);
    ctx.fillStyle = '#FFFDF7';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Inner colored resize icon (two outward/inward arrows along diagonal)
    ctx.rotate(0.65);
    ctx.strokeStyle = rimColors[hole.dim] === '#FFFDF7' ? '#FF8FA3' : '#3A2D4C';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.moveTo(-3, -3.5);
    ctx.lineTo(-6.5, 0);
    ctx.lineTo(-3, 3.5);
    ctx.moveTo(3, -3.5);
    ctx.lineTo(6.5, 0);
    ctx.lineTo(3, 3.5);
    ctx.stroke();
    ctx.restore();

    // 5. Excited cute anticipation eyes when two holes are about to FUSE OR ready to FLIP THE WORLD!
    if (isNearPartner || (chargeInfo && chargeInfo.ready)) {
      ctx.save();
      ctx.translate(hole.x, hole.y - r - 8);
      const hop = Math.abs(Math.sin(t * 12)) * 7;
      ctx.translate(0, -hop);
      ctx.fillStyle = '#FFFDF7';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(-11, 0, 8, 0, TAU);
      ctx.arc(11, 0, 8, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-10, 0, 3.8, 0, TAU);
      ctx.arc(10, 0, 3.8, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#FFE066';
      ctx.beginPath();
      ctx.arc(-11.5, -1.8, 1.8, 0, TAU);
      ctx.arc(8.5, -1.8, 1.8, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawChargeOrb(ctx, orb, t) {
    const u = Math.max(0, Math.min(1, orb.progress));
    const ease = u * u * (3 - 2 * u);
    const x = (1 - ease) * (1 - ease) * orb.sx + 2 * (1 - ease) * ease * orb.mx + ease * ease * orb.tx;
    const y = (1 - ease) * (1 - ease) * orb.sy + 2 * (1 - ease) * ease * orb.my + ease * ease * orb.ty;

    ctx.save();
    // Soft glowing halo
    const g = ctx.createRadialGradient(x, y, 2, x, y, 24);
    g.addColorStop(0, 'rgba(255, 244, 160, 0.95)');
    g.addColorStop(0.5, 'rgba(255, 160, 200, 0.45)');
    g.addColorStop(1, 'rgba(255, 160, 200, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, TAU);
    ctx.fill();

    // Bright star core
    ctx.fillStyle = orb.color || '#FFE066';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    drawStar4(ctx, x, y, 13, t * 7);
    ctx.stroke();
    ctx.restore();
  }

  // =========================================================
  // WORLD FLIP IRIS TRANSITION (The Hole Swallows the Whole Screen!)
  // =========================================================
  function drawWorldFlipOverlay(ctx, flip, w, h, roomIdx, t) {
    const p = Math.max(0, Math.min(1, flip.progress));
    // Smooth dramatic ease-in-out expansion from hole radius to full-screen
    const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    const maxR = Math.hypot(w, h) * 1.12;
    const curR = flip.startR + (maxR - flip.startR) * ease;

    ctx.save();
    ctx.beginPath();
    ctx.arc(flip.x, flip.y, curR, 0, TAU);
    ctx.save();
    ctx.clip();
    drawWorldBackground(ctx, w, h, flip.newWorld, roomIdx, t);
    ctx.restore();

    // Sparkling expanding hole rim sweeping across the screen!
    if (curR < maxR * 0.98) {
      ctx.beginPath();
      ctx.arc(flip.x, flip.y, curR, 0, TAU);
      ctx.strokeStyle = '#FFFDF7';
      ctx.lineWidth = 18;
      ctx.stroke();
      ctx.strokeStyle = '#FFE066';
      ctx.lineWidth = 9;
      ctx.setLineDash([18, 14]);
      ctx.lineDashOffset = -t * 90;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  function getHoleHandlePos(hole) {
    const a = 0.65;
    const r = hole.r * hole.bounceScale + 4;
    return {
      x: hole.x + Math.cos(a) * r,
      y: hole.y + Math.sin(a) * r
    };
  }

  // =========================================================
  // FUSION VORTEX (Hole x Hole Surreal Party!)
  // =========================================================
  function drawFusionVortex(ctx, fusion, w, h, t) {
    const p = fusion.progress; // 0..1
    const env = p < 0.14 ? p / 0.14 : p > 0.84 ? (1 - p) / 0.16 : 1;
    const r = fusion.maxR * Math.max(0.05, env) * (1 + Math.sin(t * 9) * 0.045);

    ctx.save();
    // Swirling rainbow outer aura
    const aura = ctx.createRadialGradient(fusion.x, fusion.y, r * 0.4, fusion.x, fusion.y, r * 1.45);
    aura.addColorStop(0, 'rgba(255, 240, 175, 0.5)');
    aura.addColorStop(0.6, 'rgba(255, 155, 200, 0.28)');
    aura.addColorStop(1, 'rgba(255, 155, 200, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(fusion.x, fusion.y, r * 1.45, 0, TAU);
    ctx.fill();

    // Clipped dual-dimension swirl
    ctx.save();
    ctx.beginPath();
    ctx.arc(fusion.x, fusion.y, r, 0, TAU);
    ctx.clip();

    drawDimensionWorld(ctx, fusion.dimA, w, h, t * 1.8, fusion.x, fusion.y);

    // Second dimension spiral mask
    ctx.save();
    ctx.translate(fusion.x, fusion.y);
    ctx.rotate(t * 2.1);
    ctx.beginPath();
    for (let s = 0; s < 3; s++) {
      const a0 = (s * TAU) / 3;
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r * 1.2, a0, a0 + Math.PI / 3);
      ctx.closePath();
    }
    ctx.clip();
    ctx.rotate(-t * 2.1);
    ctx.translate(-fusion.x, -fusion.y);
    drawDimensionWorld(ctx, fusion.dimB, w, h, t * 1.8, fusion.x, fusion.y);
    ctx.restore();

    // Special centerpiece character for certain combos!
    if (fusion.key === 'music+ocean') {
      // Adorable singing pastel whale peeking out!
      drawMiniWhale(ctx, fusion.x, fusion.y + r * 0.18 + Math.sin(t * 5) * 8, r * 0.58, t);
    } else if (fusion.key === 'music+star') {
      // Smiling Disco Moon with star sunglasses!
      drawDiscoMoon(ctx, fusion.x, fusion.y + Math.sin(t * 6) * 8, r * 0.56, t);
    }

    ctx.restore();

    // Sparkling double ring
    ctx.beginPath();
    ctx.arc(fusion.x, fusion.y, r, 0, TAU);
    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 11;
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Orbiting stars
    const cols = ['#FFE066', '#FF8FA3', '#6CE8DF', '#C3A6FF'];
    for (let i = 0; i < 10; i++) {
      const a = (i * TAU) / 10 + t * 2.4;
      ctx.fillStyle = cols[i % cols.length];
      drawStar4(ctx, fusion.x + Math.cos(a) * (r + 14), fusion.y + Math.sin(a) * (r + 14), 10, t * 3 + i);
    }

    ctx.restore();
  }

  function drawMiniWhale(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y);
    // Water spout fountain
    ctx.strokeStyle = '#A8F5FF';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.6);
    ctx.quadraticCurveTo(-s * 0.25, -s * 1.35, -s * 0.55, -s * 1.05 + Math.sin(t * 10) * 6);
    ctx.moveTo(0, -s * 0.6);
    ctx.quadraticCurveTo(s * 0.25, -s * 1.35, s * 0.55, -s * 1.05 + Math.cos(t * 10) * 6);
    ctx.stroke();

    // Whale body
    ctx.fillStyle = '#7FC8FF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.72, Math.PI, 0);
    ctx.lineTo(s * 0.72, s * 0.35);
    ctx.quadraticCurveTo(0, s * 0.58, -s * 0.72, s * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Belly
    ctx.fillStyle = '#E8F7FF';
    ctx.beginPath();
    ctx.ellipse(0, s * 0.25, s * 0.5, s * 0.22, 0, 0, Math.PI);
    ctx.fill();

    drawCuteFace(ctx, 0, -s * 0.05, s / 44, 'sing', false);
    ctx.restore();
  }

  function drawDiscoMoon(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 6) * 0.14);
    ctx.fillStyle = '#FFE472';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.78, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Star sunglasses!
    ctx.fillStyle = '#FF6E91';
    drawStar5(ctx, -s * 0.28, -s * 0.08, s * 0.28, -Math.PI / 2);
    drawStar5(ctx, s * 0.28, -s * 0.08, s * 0.28, -Math.PI / 2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-s * 0.1, -s * 0.08);
    ctx.lineTo(s * 0.1, -s * 0.08);
    ctx.stroke();

    // Big happy grin
    ctx.fillStyle = '#FF7B89';
    ctx.beginPath();
    ctx.arc(0, s * 0.2, s * 0.22, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // =========================================================
  // TOYS (15 Room Toys + 4 Bonus Toys, with 4 Dimension Transformations!)
  // =========================================================
  function drawToy(ctx, toy, t) {
    ctx.save();
    ctx.translate(toy.x, toy.y);

    // Dance rhythm when Music-transformed!
    let danceRot = 0;
    let danceY = 0;
    if (toy.dim === 'music') {
      danceRot = Math.sin(t * 7.2 + toy.seed) * 0.14;
      danceY = -Math.abs(Math.sin(t * 7.2 + toy.seed)) * 8;
    } else if (toy.dim === 'ocean' || toy.dim === 'star') {
      danceY = Math.sin(t * 2.6 + toy.seed) * 6;
    }

    ctx.translate(0, danceY);

    // Soft paper-cut drop shadow
    ctx.save();
    ctx.translate(0, toy.baseR * toy.scale * 0.85);
    ctx.fillStyle = 'rgba(58, 45, 76, 0.15)';
    ctx.beginPath();
    ctx.ellipse(0, 0, toy.baseR * toy.scale * 0.72, toy.baseR * toy.scale * 0.2, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.rotate(toy.angle + danceRot);
    ctx.scale(toy.scale * toy.sx, toy.scale * toy.sy);

    // Dimension BACK aura
    if (toy.dim === 'star') {
      const g = ctx.createRadialGradient(0, 0, 12, 0, 0, toy.baseR * 1.45);
      g.addColorStop(0, 'rgba(255, 232, 125, 0.45)');
      g.addColorStop(1, 'rgba(130, 110, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, toy.baseR * 1.45, 0, TAU);
      ctx.fill();
    } else if (toy.dim === 'cloud') {
      // Fluffy cloud tutu behind toy
      ctx.fillStyle = 'rgba(255, 253, 248, 0.92)';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8 + t * 0.4;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * (toy.baseR * 0.78), Math.sin(a) * (toy.baseR * 0.72), 14, 0, TAU);
        ctx.fill();
      }
    }

    const blink = (Math.sin(t * 1.4 + toy.seed * 3.1) > 0.96);
    const mood = toy.dragging ? 'wow' : toy.happyTimer > 0 ? 'joy' : toy.dim === 'music' ? 'sing' : 'happy';

    drawToyBody(ctx, toy.type, t + toy.seed, mood, blink, toy.dim);

    // Dimension FRONT Transformation Accessories!
    if (toy.dim === 'ocean') {
      // Iridescent bubble helmet & orbiting baby fish!
      ctx.strokeStyle = 'rgba(165, 252, 246, 0.92)';
      ctx.fillStyle = 'rgba(110, 235, 235, 0.18)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -2, toy.baseR * 1.08, 0, TAU);
      ctx.fill();
      ctx.stroke();

      // Bubble shine
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, -2, toy.baseR * 0.92, -Math.PI * 0.78, -Math.PI * 0.46);
      ctx.stroke();

      // Tiny orbiting buddy fish
      const fa = t * 2.2 + toy.seed;
      drawCuteFish(ctx, Math.cos(fa) * (toy.baseR * 1.15), Math.sin(fa) * (toy.baseR * 0.55) - 6, 9, '#FFE066', Math.sin(fa) > 0 ? -1 : 1, t);
    } else if (toy.dim === 'star') {
      // Orbiting golden stars & tiny glowing crescent crown
      ctx.fillStyle = '#FFE472';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      drawStar4(ctx, -toy.baseR * 0.85, -toy.baseR * 0.65 + Math.sin(t * 4) * 5, 10, t);
      drawStar4(ctx, toy.baseR * 0.88, -toy.baseR * 0.35 + Math.cos(t * 3.5) * 5, 8, -t);
      drawStar4(ctx, 0, -toy.baseR * 1.08, 12, t * 0.8);
    } else if (toy.dim === 'cloud') {
      // Whipped-cream swirl hat + colorful sprinkles!
      ctx.fillStyle = '#FFFDF7';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(-10, -toy.baseR * 0.88, 11, 0, TAU);
      ctx.arc(10, -toy.baseR * 0.88, 11, 0, TAU);
      ctx.arc(0, -toy.baseR * 1.0, 12, 0, TAU);
      ctx.fill();
      ctx.stroke();

      const spC = ['#FF7B9C', '#5BC8AF', '#6C9BFF', '#FFD166'];
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.translate(-16 + i * 6.5, -toy.baseR * 0.92 + (i % 2) * 5);
        ctx.rotate(i * 0.9);
        ctx.fillStyle = spC[i % spC.length];
        ctx.fillRect(-3.5, -1.5, 7, 3);
        ctx.restore();
      }
    } else if (toy.dim === 'music') {
      // Cute tilted musical party cone hat + dancing note
      ctx.save();
      ctx.translate(4, -toy.baseR * 0.92);
      ctx.rotate(0.18);
      ctx.fillStyle = '#FF7B9C';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-14, 6);
      ctx.lineTo(14, 6);
      ctx.lineTo(0, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFE066';
      ctx.beginPath();
      ctx.arc(0, -25, 5.5, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      drawMusicNoteGlyph(ctx, toy.baseR * 0.92, -toy.baseR * 0.65 + Math.sin(t * 7) * 6, 12, '#FF5E84');
    }

    ctx.restore();
  }

  function drawToyBody(ctx, type, t, mood, blink, dim) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    switch (type) {
      case 'cat': {
        // Swishing tail
        ctx.save();
        ctx.strokeStyle = dim === 'star' ? '#5647A6' : '#FFB980';
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.moveTo(26, 20);
        ctx.quadraticCurveTo(46, 12 + Math.sin(t * 4) * 9, 44, -8 + Math.sin(t * 4) * 6);
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();

        // Ears
        const baseCol = dim === 'star' ? '#463A8A' : dim === 'ocean' ? '#E2FFFD' : '#FFFBF2';
        const patchCol = dim === 'star' ? '#FFE074' : '#FFB980';
        ctx.fillStyle = baseCol;
        ctx.beginPath();
        ctx.moveTo(-28, -14); ctx.lineTo(-26, -42); ctx.lineTo(-6, -28); ctx.closePath();
        ctx.moveTo(28, -14); ctx.lineTo(26, -42); ctx.lineTo(6, -28); ctx.closePath();
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = '#FFAEC0';
        ctx.beginPath();
        ctx.moveTo(-23, -18); ctx.lineTo(-22, -34); ctx.lineTo(-11, -25); ctx.closePath();
        ctx.moveTo(23, -18); ctx.lineTo(22, -34); ctx.lineTo(11, -25); ctx.closePath();
        ctx.fill();

        // Plump mochi body
        ctx.fillStyle = baseCol;
        ctx.beginPath();
        ctx.ellipse(0, 4, 38, 34, 0, 0, TAU);
        ctx.fill(); ctx.stroke();

        // Calico ear-side patch
        ctx.fillStyle = patchCol;
        ctx.beginPath();
        ctx.arc(17, -14, 14, 0, TAU);
        ctx.fill();

        // Cute paws
        ctx.fillStyle = baseCol;
        ctx.beginPath();
        ctx.ellipse(-14, 34, 10, 6.5, 0, 0, TAU);
        ctx.ellipse(14, 34, 10, 6.5, 0, 0, TAU);
        ctx.fill(); ctx.stroke();

        // Whiskers
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-26, 2); ctx.lineTo(-39, 0);
        ctx.moveTo(-26, 8); ctx.lineTo(-38, 10);
        ctx.moveTo(26, 2); ctx.lineTo(39, 0);
        ctx.moveTo(26, 8); ctx.lineTo(38, 10);
        ctx.stroke();

        drawCuteFace(ctx, 0, 2, 1.05, mood, blink);
        break;
      }

      case 'cake': {
        // Cake plate
        ctx.fillStyle = '#FFE699';
        ctx.beginPath();
        ctx.ellipse(0, 32, 40, 10, 0, 0, TAU);
        ctx.fill(); ctx.stroke();

        // Sponge base
        ctx.fillStyle = dim === 'star' ? '#5E4B9E' : '#FFE0A3';
        ctx.beginPath();
        ctx.roundRect(-30, -14, 60, 44, 10);
        ctx.fill(); ctx.stroke();

        // Jam stripe
        ctx.fillStyle = '#FF7B9C';
        ctx.fillRect(-29, 7, 58, 8);

        // Wavy cream frosting top
        ctx.fillStyle = dim === 'ocean' ? '#D4FFFC' : '#FFFDF7';
        ctx.beginPath();
        ctx.moveTo(-32, -12);
        ctx.quadraticCurveTo(-32, -26, 0, -26);
        ctx.quadraticCurveTo(32, -26, 32, -12);
        ctx.lineTo(32, -2);
        for (let x = 32; x > -32; x -= 16) {
          ctx.quadraticCurveTo(x - 8, 9, x - 16, -2);
        }
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Big shiny strawberry on top!
        ctx.fillStyle = '#FF5E7E';
        ctx.beginPath();
        ctx.moveTo(0, -45);
        ctx.bezierCurveTo(14, -44, 13, -24, 0, -21);
        ctx.bezierCurveTo(-13, -24, -14, -44, 0, -45);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#5BC8AF';
        ctx.beginPath();
        ctx.ellipse(0, -44, 8, 3.5, 0, 0, TAU);
        ctx.fill(); ctx.stroke();

        drawCuteFace(ctx, 0, 12, 0.9, mood, blink);
        break;
      }

      case 'teapot': {
        const bodyCol = dim === 'star' ? '#6D65C9' : dim === 'cloud' ? '#FFB5C9' : '#7FD8BE';
        // Handle
        ctx.strokeStyle = INK;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(28, 4, 16, -Math.PI * 0.55, Math.PI * 0.55);
        ctx.stroke();
        ctx.strokeStyle = bodyCol;
        ctx.lineWidth = 4.5;
        ctx.stroke();

        // Spout
        ctx.fillStyle = bodyCol;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-26, 12);
        ctx.quadraticCurveTo(-45, 2, -46, -14);
        ctx.lineTo(-35, -15);
        ctx.quadraticCurveTo(-34, -2, -20, -2);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Round body
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.ellipse(0, 6, 33, 28, 0, 0, TAU);
        ctx.fill(); ctx.stroke();

        // Bobbing lid
        const lidLift = mood === 'joy' || mood === 'wow' ? -8 : Math.sin(t * 3) * 1.5;
        ctx.save();
        ctx.translate(0, lidLift);
        ctx.fillStyle = '#FFE074';
        ctx.beginPath();
        ctx.ellipse(0, -21, 19, 7, 0, 0, TAU);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -31, 6.5, 0, TAU);
        ctx.fill(); ctx.stroke();
        ctx.restore();

        drawCuteFace(ctx, 0, 9, 0.95, mood, blink);
        break;
      }

      case 'flower': {
        // Terracotta pot
        ctx.fillStyle = '#F29C6B';
        ctx.beginPath();
        ctx.moveTo(-20, 10); ctx.lineTo(20, 10); ctx.lineTo(15, 36); ctx.lineTo(-15, 36);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.roundRect(-24, 3, 48, 10, 4);
        ctx.fill(); ctx.stroke();

        // Stem & leaves
        ctx.strokeStyle = '#53B882';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(0, 4); ctx.lineTo(0, -14);
        ctx.stroke();

        // Spinning petals!
        const spin = mood === 'joy' ? t * 7 : Math.sin(t * 2) * 0.15;
        ctx.save();
        ctx.translate(0, -20);
        ctx.rotate(spin);
        const pCol = dim === 'ocean' ? '#6CE8E0' : dim === 'star' ? '#B9A4FF' : '#FF9BB5';
        ctx.fillStyle = pCol;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        for (let i = 0; i < 7; i++) {
          const a = (i * TAU) / 7;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 18, Math.sin(a) * 18, 11, 0, TAU);
          ctx.fill(); ctx.stroke();
        }
        ctx.fillStyle = '#FFE066';
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, TAU);
        ctx.fill(); ctx.stroke();
        ctx.restore();

        drawCuteFace(ctx, 0, -19, 0.72, mood, blink);
        break;
      }

      case 'clock': {
        // Feet
        ctx.fillStyle = '#FF8FA3';
        ctx.beginPath();
        ctx.arc(-18, 30, 8, 0, TAU);
        ctx.arc(18, 30, 8, 0, TAU);
        ctx.fill(); ctx.stroke();

        // Twin bells (jiggle when joyful!)
        const jiggle = mood === 'joy' ? Math.sin(t * 28) * 4 : 0;
        ctx.fillStyle = '#FF8FA3';
        ctx.beginPath();
        ctx.arc(-22 + jiggle, -25, 13, Math.PI * 0.75, Math.PI * 1.9);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.arc(22 + jiggle, -25, 13, Math.PI * 1.1, Math.PI * 0.25);
        ctx.closePath(); ctx.fill(); ctx.stroke();

        // Outer round case
        ctx.fillStyle = dim === 'star' ? '#7068C9' : '#FFD666';
        ctx.beginPath();
        ctx.arc(0, 2, 33, 0, TAU);
        ctx.fill(); ctx.stroke();

        // Cream dial
        ctx.fillStyle = '#FFFDF7';
        ctx.beginPath();
        ctx.arc(0, 2, 24, 0, TAU);
        ctx.fill(); ctx.stroke();

        // Spinning hands
        ctx.strokeStyle = '#FF6E91';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.lineTo(Math.cos(t * 1.6) * 14, 2 + Math.sin(t * 1.6) * 14);
        ctx.moveTo(0, 2);
        ctx.lineTo(Math.cos(t * 0.4) * 9, 2 + Math.sin(t * 0.4) * 9);
        ctx.stroke();

        drawCuteFace(ctx, 0, 6, 0.85, mood, blink);
        break;
      }

      case 'bunny': {
        const bCol = dim === 'star' ? '#D6CCFF' : '#FFF7F2';
        // Tall floppy ears
        const earWig = Math.sin(t * 4) * 0.1;
        ctx.fillStyle = bCol;
        ctx.save(); ctx.translate(-12, -26); ctx.rotate(-0.18 + earWig);
        ctx.beginPath(); ctx.ellipse(0, -16, 9, 22, 0, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFB5C9';
        ctx.beginPath(); ctx.ellipse(0, -15, 4.5, 14, 0, 0, TAU); ctx.fill();
        ctx.restore();

        ctx.fillStyle = bCol;
        ctx.save(); ctx.translate(12, -26); ctx.rotate(0.18 - earWig);
        ctx.beginPath(); ctx.ellipse(0, -16, 9, 22, 0, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFB5C9';
        ctx.beginPath(); ctx.ellipse(0, -15, 4.5, 14, 0, 0, TAU); ctx.fill();
        ctx.restore();

        // Plump body
        ctx.fillStyle = bCol;
        ctx.beginPath();
        ctx.ellipse(0, 8, 32, 30, 0, 0, TAU);
        ctx.fill(); ctx.stroke();

        // Fluffy tail
        ctx.fillStyle = '#FFFDF7';
        ctx.beginPath();
        ctx.arc(31, 18, 9, 0, TAU);
        ctx.fill(); ctx.stroke();

        drawCuteFace(ctx, 0, 4, 1.0, mood, blink);
        break;
      }

      case 'umbrella': {
        // J-handle
        ctx.strokeStyle = '#FFD166';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(0, -12); ctx.lineTo(0, 32);
        ctx.arc(7, 32, 7, Math.PI, 0, true);
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Scalloped canopy
        const uCol = dim === 'ocean' ? '#6CE8DF' : dim === 'star' ? '#7E72D6' : '#FF85A1';
        ctx.fillStyle = uCol;
        ctx.beginPath();
        ctx.arc(0, 2, 38, Math.PI, 0);
        ctx.quadraticCurveTo(25, -8, 13, 2);
        ctx.quadraticCurveTo(0, -8, -13, 2);
        ctx.quadraticCurveTo(-25, -8, -38, 2);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Polka dots
        ctx.fillStyle = '#FFFDF7';
        [[-18, -14], [0, -24], [18, -14], [-10, -8], [10, -8]].forEach(([dx, dy]) => {
          ctx.beginPath(); ctx.arc(dx, dy, 4.2, 0, TAU); ctx.fill();
        });

        drawCuteFace(ctx, 0, -12, 0.85, mood, blink);
        break;
      }

      case 'wateringcan': {
        const cCol = dim === 'cloud' ? '#FFB5C9' : '#7DC8FF';
        // Handle
        ctx.strokeStyle = INK;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(24, -4, 17, -Math.PI * 0.65, Math.PI * 0.55);
        ctx.stroke();
        ctx.strokeStyle = cCol;
        ctx.lineWidth = 4;
        ctx.stroke();

        // Long spout + rose nozzle
        ctx.fillStyle = cCol;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-22, 10); ctx.lineTo(-46, -12); ctx.lineTo(-39, -20); ctx.lineTo(-18, -4);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFE066';
        ctx.beginPath();
        ctx.ellipse(-44, -17, 5, 10, 0.7, 0, TAU);
        ctx.fill(); ctx.stroke();

        // Can body
        ctx.fillStyle = cCol;
        ctx.beginPath();
        ctx.roundRect(-24, -20, 48, 48, 16);
        ctx.fill(); ctx.stroke();

        drawCuteFace(ctx, 0, 6, 0.95, mood, blink);
        break;
      }

      case 'apple': {
        // Stem & leaf
        ctx.strokeStyle = '#7A543E';
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(2, -39); ctx.stroke();
        ctx.fillStyle = '#6BD495';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(13, -34, 12, 6, -0.45, 0, TAU);
        ctx.fill(); ctx.stroke();

        // Glossy apple body
        ctx.fillStyle = dim === 'star' ? '#997BFF' : dim === 'ocean' ? '#5CE1E6' : '#FF6B7B';
        ctx.beginPath();
        ctx.moveTo(0, -22);
        ctx.bezierCurveTo(22, -34, 38, -8, 30, 18);
        ctx.bezierCurveTo(22, 36, 6, 36, 0, 30);
        ctx.bezierCurveTo(-6, 36, -22, 36, -30, 18);
        ctx.bezierCurveTo(-38, -8, -22, -34, 0, -22);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Highlight
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.ellipse(-15, -8, 6, 11, 0.35, 0, TAU);
        ctx.fill();

        drawCuteFace(ctx, 0, 5, 0.98, mood, blink);
        break;
      }

      case 'duck': {
        const dCol = dim === 'cloud' ? '#FFD6E0' : '#FFE066';
        // Plump bath-duck body
        ctx.fillStyle = dCol;
        ctx.beginPath();
        ctx.ellipse(4, 12, 34, 24, 0, 0, TAU);
        ctx.fill(); ctx.stroke();
        // Head
        ctx.beginPath();
        ctx.arc(-8, -14, 22, 0, TAU);
        ctx.fill(); ctx.stroke();
        // Orange beak
        ctx.fillStyle = '#FF9654';
        ctx.beginPath();
        ctx.ellipse(-29, -11, 11, 6.5, -0.1, 0, TAU);
        ctx.fill(); ctx.stroke();
        // Wing
        ctx.fillStyle = '#FFD045';
        ctx.beginPath();
        ctx.ellipse(12, 12, 15, 9, -0.25, 0, TAU);
        ctx.fill(); ctx.stroke();

        drawCuteFace(ctx, -6, -15, 0.78, mood, blink);
        break;
      }

      case 'bear': {
        const fCol = dim === 'star' ? '#7B6BC9' : dim === 'ocean' ? '#8BE4E0' : '#E2A774';
        // Round ears
        ctx.fillStyle = fCol;
        ctx.beginPath();
        ctx.arc(-22, -26, 12, 0, TAU);
        ctx.arc(22, -26, 12, 0, TAU);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFD3B0';
        ctx.beginPath();
        ctx.arc(-22, -26, 6, 0, TAU);
        ctx.arc(22, -26, 6, 0, TAU);
        ctx.fill();

        // Body & head
        ctx.fillStyle = fCol;
        ctx.beginPath();
        ctx.ellipse(0, 14, 30, 26, 0, 0, TAU);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -10, 26, 0, TAU);
        ctx.fill(); ctx.stroke();

        // Muzzle & tummy patch
        ctx.fillStyle = '#FFF2DF';
        ctx.beginPath();
        ctx.ellipse(0, 16, 16, 14, 0, 0, TAU);
        ctx.ellipse(0, -4, 12, 9, 0, 0, TAU);
        ctx.fill();

        // Little bow tie
        ctx.fillStyle = '#FF7B9C';
        ctx.beginPath();
        ctx.moveTo(0, 9); ctx.lineTo(-10, 4); ctx.lineTo(-10, 14); ctx.closePath();
        ctx.moveTo(0, 9); ctx.lineTo(10, 4); ctx.lineTo(10, 14); ctx.closePath();
        ctx.fill(); ctx.stroke();

        drawCuteFace(ctx, 0, -10, 0.9, mood, blink);
        break;
      }

      case 'crown': {
        ctx.fillStyle = '#FFE066';
        ctx.beginPath();
        ctx.moveTo(-32, 22);
        ctx.lineTo(-36, -18);
        ctx.lineTo(-14, 0);
        ctx.lineTo(0, -28);
        ctx.lineTo(14, 0);
        ctx.lineTo(36, -18);
        ctx.lineTo(32, 22);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Gems on tips
        const gems = [[-36, -20, '#FF7B9C'], [0, -30, '#6CE8DF'], [36, -20, '#B89EFF']];
        gems.forEach(([gx, gy, c]) => {
          ctx.fillStyle = c;
          ctx.beginPath(); ctx.arc(gx, gy, 6.5, 0, TAU); ctx.fill(); ctx.stroke();
        });

        drawCuteFace(ctx, 0, 9, 0.85, mood, blink);
        break;
      }

      case 'train': {
        // Chimney
        ctx.fillStyle = '#FF7B89';
        ctx.beginPath();
        ctx.roundRect(-26, -34, 14, 24, 4);
        ctx.fill(); ctx.stroke();
        // Cab
        ctx.fillStyle = '#6C9BFF';
        ctx.beginPath();
        ctx.roundRect(2, -28, 30, 44, 7);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#E8F4FF';
        ctx.beginPath();
        ctx.roundRect(8, -21, 18, 16, 4);
        ctx.fill(); ctx.stroke();
        // Boiler
        ctx.fillStyle = '#5BC8AF';
        ctx.beginPath();
        ctx.roundRect(-34, -12, 42, 28, 8);
        ctx.fill(); ctx.stroke();
        // Wheels
        [-20, 4, 22].forEach((wx) => {
          ctx.fillStyle = '#FFE066';
          ctx.beginPath(); ctx.arc(wx, 21, 10, 0, TAU); ctx.fill(); ctx.stroke();
          ctx.fillStyle = INK;
          ctx.beginPath(); ctx.arc(wx, 21, 3, 0, TAU); ctx.fill();
        });
        drawCuteFace(ctx, -14, 1, 0.72, mood, blink);
        break;
      }

      case 'balloon': {
        // Curly string
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, 22);
        ctx.bezierCurveTo(-12, 34, 12, 44, -2, 54);
        ctx.stroke();

        // Heart-plump balloon
        ctx.fillStyle = dim === 'star' ? '#A38CFF' : dim === 'ocean' ? '#6CE8E0' : '#FF8FB1';
        ctx.beginPath();
        ctx.moveTo(0, 22);
        ctx.bezierCurveTo(-40, -2, -34, -40, 0, -22);
        ctx.bezierCurveTo(34, -40, 40, -2, 0, 22);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Glossy shine
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath();
        ctx.ellipse(-13, -15, 5, 9, 0.5, 0, TAU);
        ctx.fill();

        drawCuteFace(ctx, 0, -3, 0.88, mood, blink);
        break;
      }

      case 'doll': {
        // Cute kokeshi / roly-poly nesting doll
        ctx.fillStyle = dim === 'ocean' ? '#5DD3D0' : '#FF829D';
        ctx.beginPath();
        ctx.ellipse(0, 8, 28, 30, 0, 0, TAU);
        ctx.fill(); ctx.stroke();

        // Floral kimono belly
        ctx.fillStyle = '#FFE066';
        ctx.beginPath();
        ctx.arc(0, 22, 10, 0, TAU);
        ctx.fill();

        // Round wooden head
        ctx.fillStyle = '#FFE8D6';
        ctx.beginPath();
        ctx.arc(0, -14, 21, 0, TAU);
        ctx.fill(); ctx.stroke();

        // Cute bob hair + bun
        ctx.fillStyle = '#3A2D4C';
        ctx.beginPath();
        ctx.arc(0, -16, 22, Math.PI * 0.92, Math.PI * 2.08);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, -38, 8, 0, TAU);
        ctx.fill();

        drawCuteFace(ctx, 0, -10, 0.82, mood, blink);
        break;
      }

      // --- BONUS UNLOCKABLE SURPRISE TOYS! ---
      case 'donut': {
        ctx.fillStyle = '#F2BC79';
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, TAU);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FF94B8';
        ctx.beginPath();
        ctx.arc(0, 0, 31, 0, TAU);
        ctx.fill();
        // Donut hole in center!
        ctx.fillStyle = '#FAF4E8';
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, TAU);
        ctx.fill(); ctx.stroke();
        // Sprinkles
        const sc = ['#FFE066', '#6CE8DF', '#FFFDF7', '#9BB8FF'];
        for (let i = 0; i < 8; i++) {
          const a = (i * TAU) / 8;
          ctx.save();
          ctx.translate(Math.cos(a) * 21, Math.sin(a) * 21);
          ctx.rotate(a + 0.5);
          ctx.fillStyle = sc[i % sc.length];
          ctx.fillRect(-4, -2, 8, 4);
          ctx.restore();
        }
        drawCuteFace(ctx, 0, -18, 0.62, mood, blink);
        break;
      }

      case 'wand': {
        // Handle
        ctx.strokeStyle = '#FF94B8';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(0, -6); ctx.lineTo(0, 38);
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Big smiling star head
        ctx.fillStyle = '#FFE066';
        drawStar5(ctx, 0, -10, 32, -Math.PI / 2);
        ctx.stroke();
        drawCuteFace(ctx, 0, -8, 0.78, mood, blink);
        break;
      }

      case 'ball': {
        ctx.fillStyle = '#FFFDF7';
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, TAU);
        ctx.fill();
        // Colorful beachball wedges
        const cols = ['#FF85A1', '#FFE066', '#6CE8DF', '#9BB8FF'];
        cols.forEach((c, i) => {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, 32, (i * TAU) / 4, ((i + 1) * TAU) / 4);
          ctx.closePath();
          ctx.fill();
        });
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, TAU);
        ctx.stroke();
        drawCuteFace(ctx, 0, 2, 0.9, mood, blink);
        break;
      }

      case 'paperboat': {
        ctx.fillStyle = '#FFFDF7';
        ctx.beginPath();
        ctx.moveTo(-38, 6); ctx.lineTo(38, 6); ctx.lineTo(24, 24); ctx.lineTo(-24, 24);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#8ECAE6';
        ctx.beginPath();
        ctx.moveTo(-24, 6); ctx.lineTo(0, -30); ctx.lineTo(24, 6);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        drawCuteFace(ctx, 0, 14, 0.65, mood, blink);
        break;
      }
    }
  }

  // =========================================================
  // PEEK-HOLES (Tap empty wallpaper -> cute surprise pops out!)
  // =========================================================
  function drawPeekHole(ctx, pk, t) {
    const p = pk.progress; // 0..1
    const open = p < 0.16 ? p / 0.16 : p > 0.82 ? (1 - p) / 0.18 : 1;
    const ease = 1 - Math.pow(1 - Math.max(0, Math.min(1, open)), 3);
    const r = pk.r * ease;
    if (r < 2) return;

    ctx.save();
    ctx.translate(pk.x, pk.y);

    // Dark cozy little peep-hole
    ctx.fillStyle = '#251E4A';
    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Clipped interior surprise
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.94, 0, TAU);
    ctx.clip();

    const popY = (1 - ease) * r * 1.1;
    ctx.translate(0, popY);

    if (pk.kind === 'eyes') {
      const lookX = Math.sin(t * 4 + pk.seed) * 4;
      const blink = Math.sin(t * 6 + pk.seed) > 0.88;
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.ellipse(-11, 0, 8.5, blink ? 1.5 : 10, 0, 0, TAU);
      ctx.ellipse(11, 0, 8.5, blink ? 1.5 : 10, 0, 0, TAU);
      ctx.fill();
      if (!blink) {
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(-11 + lookX, 0, 4.5, 0, TAU);
        ctx.arc(11 + lookX, 0, 4.5, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#FFE066';
        drawStar4(ctx, -12 + lookX, -2, 2.8);
        drawStar4(ctx, 10 + lookX, -2, 2.8);
      }
    } else if (pk.kind === 'bunny') {
      ctx.fillStyle = '#FFE8F0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(-10, -14, 6, 16, -0.15, 0, TAU);
      ctx.ellipse(10, -14, 6, 16, 0.15, 0, TAU);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 8, 17, 0, TAU);
      ctx.fill(); ctx.stroke();
      drawCuteFace(ctx, 0, 8, 0.65, 'happy', false);
    } else if (pk.kind === 'frog') {
      ctx.fillStyle = '#7CE3A1';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-11, -6, 8, 0, TAU);
      ctx.arc(11, -6, 8, 0, TAU);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 10, 20, 14, 0, 0, TAU);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-11, -6, 3.5, 0, TAU);
      ctx.arc(11, -6, 3.5, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 7, 7, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else if (pk.kind === 'bird') {
      ctx.fillStyle = '#7FD4FF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 6, 16, 0, TAU);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFD166';
      ctx.beginPath();
      ctx.moveTo(0, 4); ctx.lineTo(-6, 10); ctx.lineTo(6, 10); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-6, 1, 2.8, 0, TAU);
      ctx.arc(6, 1, 2.8, 0, TAU);
      ctx.fill();
    } else if (pk.kind === 'moon') {
      ctx.fillStyle = '#FFE472';
      ctx.beginPath();
      ctx.arc(0, 2, 18, 0, TAU);
      ctx.fill();
      drawCuteFace(ctx, 0, 3, 0.65, 'joy', true);
    } else if (pk.kind === 'octo') {
      // Adorable kawaii pastel peach octopus waving hello
      ctx.fillStyle = '#FFA3B5';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 4, 15, 0, TAU);
      ctx.fill(); ctx.stroke();
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(i * 12, 18 + Math.sin(t * 9 + i) * 3, 5, 0, TAU);
        ctx.fill(); ctx.stroke();
      }
      drawCuteFace(ctx, 0, 4, 0.6, 'happy', false);
    } else {
      // Cheerful daisy sprout
      ctx.fillStyle = '#FFFDF7';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6 + t * 2.5;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 11, Math.sin(a) * 11, 7, 0, TAU);
        ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = '#FFE066';
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, TAU);
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  // =========================================================
  // AMBIENT INTERACTIVE PROPS (Bubbles, Star Marbles, Cloud Cushions, Music Notes, Jellyfish, Comets)
  // =========================================================
  function drawProp(ctx, p, t) {
    ctx.save();
    ctx.translate(p.x, p.y);
    const s = p.scale || 1;
    ctx.scale(s, s);

    if (p.kind === 'bubble') {
      const r = p.r * (1 + Math.sin(t * 5 + p.seed) * 0.06);
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g.addColorStop(0, 'rgba(255,255,255,0.85)');
      g.addColorStop(0.55, 'rgba(130, 240, 255, 0.25)');
      g.addColorStop(0.85, 'rgba(255, 165, 220, 0.35)');
      g.addColorStop(1, 'rgba(255,255,255,0.72)');
      ctx.fillStyle = g;
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFF';
      ctx.beginPath();
      ctx.ellipse(-r * 0.35, -r * 0.35, r * 0.22, r * 0.12, -0.6, 0, TAU);
      ctx.fill();
    } else if (p.kind === 'starmarble') {
      ctx.rotate(p.angle || t * 2);
      ctx.fillStyle = p.color || '#FFE472';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      drawStar5(ctx, 0, 0, p.r, -Math.PI / 2);
      ctx.stroke();
      ctx.fillStyle = '#FFF';
      ctx.beginPath();
      ctx.arc(-p.r * 0.2, -p.r * 0.2, p.r * 0.18, 0, TAU);
      ctx.fill();
    } else if (p.kind === 'cushion') {
      const sq = 1 + Math.sin(t * 4 + p.seed) * 0.05;
      ctx.scale(sq, 2 - sq);
      ctx.fillStyle = '#FFFDF7';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(-14, 2, 16, 0, TAU);
      ctx.arc(14, 2, 16, 0, TAU);
      ctx.arc(0, -6, 18, 0, TAU);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.ellipse(0, 3, 22, 14, 0, 0, TAU);
      ctx.fill();
      drawCuteFace(ctx, 0, 2, 0.58, 'happy', false);
    } else if (p.kind === 'note') {
      ctx.rotate(Math.sin(t * 6 + p.seed) * 0.22);
      drawMusicNoteGlyph(ctx, 0, 0, p.r, p.color || '#FF6E91');
    } else if (p.kind === 'jelly') {
      // Glowing pastel star-jellyfish (from Ocean+Star fusion!)
      const pulse = Math.sin(t * 5 + p.seed);
      ctx.rotate(Math.atan2(p.vy, p.vx) + Math.PI / 2);
      ctx.strokeStyle = p.color || '#C8A8FF';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 8, 6);
        ctx.quadraticCurveTo(i * 11 + pulse * 5, 18, i * 7 - pulse * 5, 30);
        ctx.stroke();
      }
      ctx.fillStyle = p.color || '#C8A8FF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 4, p.r * (1 + pulse * 0.08), Math.PI, 0);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFF7B8';
      drawStar4(ctx, 0, -p.r * 0.32, 6, t);
    } else if (p.kind === 'balloonprop') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, p.r);
      ctx.quadraticCurveTo(6, p.r + 14, -4, p.r + 24);
      ctx.stroke();
      ctx.fillStyle = p.color || '#FF9BB5';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r * 0.85, p.r, 0, 0, TAU);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.ellipse(-p.r * 0.28, -p.r * 0.3, p.r * 0.2, p.r * 0.34, 0.3, 0, TAU);
      ctx.fill();
    } else if (p.kind === 'comet') {
      ctx.fillStyle = p.color || '#FFD6E0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-p.r, -p.r * 0.72, p.r * 2, p.r * 1.44, p.r * 0.7);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFE066';
      drawStar4(ctx, 0, 0, p.r * 0.5, t * 4);
    }

    ctx.restore();
  }

  // =========================================================
  // START CURTAIN (Zero-Text Opening Peephole!)
  // =========================================================
  function drawStartCurtain(ctx, w, h, t, openProgress) {
    // openProgress: 0 = waiting for tap on central inviting hole; 0..1 = iris-wipe expanding!
    const cx = w * 0.5;
    const cy = h * 0.5;
    const baseR = Math.min(w, h) * 0.2;
    const maxR = Math.hypot(w, h) * 0.78;
    const ease = openProgress * openProgress * (3 - 2 * openProgress);
    const holeR = baseR * (1 + Math.sin(t * 2.8) * 0.045) + (maxR - baseR) * ease;

    ctx.save();
    // Draw cozy storybook paper cover with a circular hole cut right out of the middle!
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.arc(cx, cy, holeR, 0, TAU, true);
    ctx.closePath();

    ctx.fillStyle = '#F7E7CE';
    ctx.fill();

    // Subtle polka-dot paper pattern on the cover
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(255, 165, 185, 0.25)';
    const step = 64;
    for (let y = 24; y < h; y += step) {
      for (let x = 24; x < w; x += step) {
        const ox = ((Math.floor(y / step) % 2) * step) / 2;
        ctx.beginPath();
        ctx.arc(x + ox, y, 8, 0, TAU);
        ctx.fill();
      }
    }
    // Corner playful paper-cut sparkles
    const corners = [
      [w * 0.16, h * 0.22, '#FF8FA3'],
      [w * 0.84, h * 0.24, '#6CE8DF'],
      [w * 0.18, h * 0.78, '#FFE066'],
      [w * 0.82, h * 0.76, '#B89EFF']
    ];
    corners.forEach(([sx, sy, c], idx) => {
      ctx.fillStyle = c;
      drawStar4(ctx, sx, sy + Math.sin(t * 2 + idx) * 6, 22, t * 0.5 + idx);
    });
    ctx.restore();

    // Stitched inviting rim around the opening hole
    ctx.beginPath();
    ctx.arc(cx, cy, holeR, 0, TAU);
    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Gentle expanding ripple inviting a 5-year-old to tap/poke the hole!
    if (openProgress === 0) {
      const rip = (t * 0.75) % 1;
      ctx.beginPath();
      ctx.arc(cx, cy, holeR + 12 + rip * 42, 0, TAU);
      ctx.strokeStyle = `rgba(255, 130, 155, ${(1 - rip) * 0.65})`;
      ctx.lineWidth = 5;
      ctx.stroke();

      // Cute floating pointer sparkle on rim
      const pa = -0.35 + Math.sin(t * 2.5) * 0.2;
      const px = cx + Math.cos(pa) * (holeR + 4);
      const py = cy + Math.sin(pa) * (holeR + 4);
      ctx.fillStyle = '#FFE066';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      drawStar4(ctx, px, py, 16, t * 1.4);
      ctx.stroke();
    }

    ctx.restore();
  }

  // =========================================================
  // FIRST-TIME VISUAL AFFORDANCE HINT (Zero Text! Fades after 1st drag)
  // =========================================================
  function drawDragHint(ctx, fromX, fromY, toX, toY, t, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const u = (t * 0.55) % 1;
    const ease = u < 0.75 ? (u / 0.75) * (u / 0.75) * (3 - 2 * (u / 0.75)) : 1;
    const mx = (fromX + toX) * 0.5 + 68;
    const my = (fromY + toY) * 0.5 - 32;

    // Soft dashed curved arc
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 5;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.quadraticCurveTo(mx, my, toX, toY - 38);
    ctx.stroke();
    ctx.setLineDash([]);

    // Moving glowing sparkle bead along arc
    const ty = toY - 38;
    const x = (1 - ease) * (1 - ease) * fromX + 2 * (1 - ease) * ease * mx + ease * ease * toX;
    const y = (1 - ease) * (1 - ease) * fromY + 2 * (1 - ease) * ease * my + ease * ease * ty;
    ctx.fillStyle = '#FFE066';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  window.Pokkari = window.Pokkari || {};
  window.Pokkari.art = {
    drawRoom,
    drawWorldBackground,
    drawHole,
    getHoleHandlePos,
    drawChargeOrb,
    drawWorldFlipOverlay,
    drawFusionVortex,
    drawToy,
    drawPeekHole,
    drawProp,
    drawStartCurtain,
    drawDragHint,
    drawStar4,
    drawHeart,
    INK
  };
})();

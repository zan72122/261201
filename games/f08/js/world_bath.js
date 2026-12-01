(function () {
  'use strict';

  window.TimeLens = window.TimeLens || {};
  window.TimeLens.Worlds = window.TimeLens.Worlds || {};

  const Art = window.TimeLens.Art;

  const entities = [
    { id: 'mirror', x: 255,  y: 250, rx: 105, ry: 110 },
    { id: 'soap',   x: 255,  y: 418, rx: 95,  ry: 80  },
    { id: 'shower', x: 465,  y: 270, rx: 85,  ry: 145 },
    { id: 'tub',    x: 840,  y: 535, rx: 220, ry: 115 },
    { id: 'duck',   x: 785,  y: 445, rx: 75,  ry: 65  }
  ];

  // ONE unmistakable everyday bath phenomenon at a time!
  const focalEvents = [
    { id: 'fill_tub',      focusX: 835, focusY: 485, focusR: 290, dur: 3.3, shiftsBase: null },
    { id: 'foam',          focusX: 255, focusY: 410, focusR: 225, dur: 3.0, shiftsBase: null },
    { id: 'fog_mirror',    focusX: 255, focusY: 250, focusR: 220, dur: 3.1, shiftsBase: null },
    { id: 'nightfall',     focusX: 600, focusY: 380, focusR: 680, dur: 3.0, shiftsBase: 'night' },
    { id: 'morning_reset', focusX: 600, focusY: 380, focusR: 680, dur: 2.5, shiftsBase: 'noon', resetsCompleted: true }
  ];

  function drawBackdrop(ctx, state, t, W, H, ev) {
    const evId = ev && ev.activeId;
    const evP = (ev && ev.p) || 0;
    const isNightfall = evId === 'nightfall';
    const isMorningReset = evId === 'morning_reset';
    if (isNightfall) state = evP < 0.5 ? 'evening' : 'night';
    else if (isMorningReset) state = evP < 0.5 ? 'morning' : 'noon';

    // 1. Clean Japanese Bathroom Ceramic Tile Wall
    const wallCol =
      state === 'night' ? '#465466' :
      state === 'evening' ? '#ede4d8' :
      state === 'morning' ? '#eaf2f5' : '#f2f7f8';
    const groutCol =
      state === 'night' ? 'rgba(20, 26, 36, 0.42)' : 'rgba(135, 160, 175, 0.25)';
    Art.drawTileWall(ctx, 0, 0, W, H * 0.68, 52, wallCol, groutCol);

    // 2. Real Frosted Bathroom Window (right-upper wall) with outdoor light color!
    const wx = 785, wy = 110, ww = 250, wh = 165;
    const winBg = ctx.createLinearGradient(wx, wy, wx, wy + wh);
    if (state === 'morning') {
      winBg.addColorStop(0, '#c2e4f7'); winBg.addColorStop(1, '#f7ebd4');
    } else if (state === 'evening') {
      winBg.addColorStop(0, '#f2a266'); winBg.addColorStop(1, '#fce0a2');
    } else if (state === 'night') {
      winBg.addColorStop(0, '#1d2b4f'); winBg.addColorStop(1, '#2b3d69');
    } else {
      winBg.addColorStop(0, '#d8f2fc'); winBg.addColorStop(1, '#ffffff');
    }
    ctx.fillStyle = winBg;
    ctx.fillRect(wx, wy, ww, wh);
    // Frosted glass soft horizontal sheen
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    for (let y = wy + 12; y < wy + wh; y += 22) {
      ctx.fillRect(wx, y, ww, 8);
    }
    ctx.strokeStyle = state === 'night' ? '#707b8c' : '#d2dce0';
    ctx.lineWidth = 10;
    ctx.strokeRect(wx, wy, ww, wh);
    ctx.beginPath(); ctx.moveTo(wx + ww * 0.5, wy); ctx.lineTo(wx + ww * 0.5, wy + wh); ctx.stroke();

    // 3. Textured Wet Bathroom Floor Tiles
    const floorY = H * 0.68;
    const flCol =
      state === 'night' ? '#364252' :
      state === 'evening' ? '#cfc9be' : '#d8e2e6';
    Art.drawTileWall(ctx, 0, floorY, W, H - floorY, 44, flCol, groutCol);

    // White bathroom counter shelf under the mirror
    ctx.fillStyle = state === 'night' ? '#6d7887' : '#ffffff';
    ctx.strokeStyle = state === 'night' ? '#3e4754' : '#c4d1d6';
    ctx.lineWidth = 2.5;
    ctx.fillRect(115, 458, 280, 16);
    ctx.strokeRect(115, 458, 280, 16);

    // Warm frosted bathroom wall lamp glow at night!
    if (state === 'night') {
      const lamp = ctx.createRadialGradient(600, 160, 15, 600, 360, 560);
      lamp.addColorStop(0, 'rgba(255, 232, 178, 0.38)');
      lamp.addColorStop(0.55, 'rgba(255, 215, 148, 0.16)');
      lamp.addColorStop(1, 'rgba(20, 30, 52, 0.34)');
      ctx.fillStyle = lamp;
      ctx.fillRect(0, 0, W, H);
    }

    // Warm bathroom steam only gently when evening/night
    if (state === 'evening' || state === 'night') {
      for (let i = 0; i < 3; i++) {
        const sy = H * 0.52 - ((t * 14 + i * 75) % 240);
        const sx = 640 + i * 95 + Math.sin(t * 1.2 + i) * 20;
        Art.drawSteamPuff(ctx, sx, sy, 44, 0.12);
      }
    }
  }

  // ==================== 1. STEAMING BATHROOM MIRROR ====================
  function drawMirror(ctx, e, state, t, poke, ev) {
    const isFogEvent = ev && ev.activeId === 'fog_mirror';
    const evP = (ev && ev.p) || 0;
    const comp = (ev && ev.completed) || {};
    const foggedDone = !!(ev && ev.useCompleted && comp.mirrorFogged);

    ctx.save();
    ctx.translate(e.x, e.y);

    // Mirror bevel frame
    ctx.fillStyle = state === 'night' ? '#7a8799' : '#d6e2e8';
    ctx.strokeStyle = state === 'night' ? '#495361' : '#9eb2bd';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-84, -96, 168, 192, 12) : ctx.fillRect(-84, -96, 168, 192);
    ctx.fill(); ctx.stroke();

    // Clear reflective mirror glass
    const mg = ctx.createLinearGradient(-76, -88, 76, 88);
    if (state === 'night') {
      mg.addColorStop(0, '#5a6b80'); mg.addColorStop(0.5, '#7c8ea3'); mg.addColorStop(1, '#4c5b6e');
    } else if (state === 'evening') {
      mg.addColorStop(0, '#f5e8d6'); mg.addColorStop(0.5, '#e6eef2'); mg.addColorStop(1, '#d6c8b8');
    } else {
      mg.addColorStop(0, '#e3f4fa'); mg.addColorStop(0.5, '#ffffff'); mg.addColorStop(1, '#cfe7f0');
    }
    ctx.fillStyle = mg;
    ctx.fillRect(-76, -88, 152, 176);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.beginPath();
    ctx.moveTo(-58, -88); ctx.lineTo(-18, -88); ctx.lineTo(-76, 20); ctx.lineTo(-76, -34);
    ctx.closePath(); ctx.fill();

    // CRYSTAL-CLEAR BEFORE -> AFTER: crystal-clear mirror -> smoothly frosts opaque white + 3 clear sliding drops!
    const fogAmt =
      poke > 0.1 ? Math.max(0, 0.78 - poke * 0.65) :
      isFogEvent ? Math.min(0.84, evP * 1.15) :
      foggedDone ? 0.82 :
      state === 'morning' || state === 'noon' ? 0.0 :
      state === 'evening' ? 0.52 : 0.76;

    if (fogAmt > 0.04) {
      ctx.fillStyle = `rgba(246, 250, 252, ${fogAmt})`;
      ctx.fillRect(-76, -88, 152, 176);

      if (poke > 0.1) {
        ctx.strokeStyle = 'rgba(185, 224, 240, 0.72)';
        ctx.lineWidth = 22;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 12, 42, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }

      // 3 crisp water droplets sliding cleanly down leaving clear vertical streaks!
      const dropProg = isFogEvent ? Math.max(0, (evP - 0.5) / 0.5) : 1;
      if (dropProg > 0) {
        [-42, -6, 36].forEach((dx, i) => {
          const dy = isFogEvent
            ? (-65 + Math.max(0, dropProg - i * 0.15) * 145)
            : (-60 + ((t * 14 + i * 48) % 130));
          ctx.strokeStyle = 'rgba(165, 205, 225, 0.78)';
          ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(dx, -72); ctx.lineTo(dx, dy); ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(dx, dy, 4, 0, Math.PI * 2); ctx.fill();
        });
      }
    }

    ctx.restore();
  }

  // ==================== 2. FOAMING SOAP PUMP & SPONGE ====================
  function drawSoap(ctx, e, state, t, poke, ev) {
    const isFoamEvent = ev && ev.activeId === 'foam';
    const evP = (ev && ev.p) || 0;
    const comp = (ev && ev.completed) || {};
    const foamDone = !!(ev && ev.useCompleted && comp.foamGrown);

    Art.drawCastShadow(ctx, e.x - 36, e.y + 42, 34, 9, state);
    Art.drawCastShadow(ctx, e.x + 36, e.y + 42, 42, 11, state);
    ctx.save();
    ctx.translate(e.x, e.y + 18);

    // Foaming hand-soap pump bottle (presses cleanly at start of 'foam' event!)
    ctx.save();
    ctx.translate(-36, 0);
    const press = (isFoamEvent && evP < 0.25) ? Math.sin((evP / 0.25) * Math.PI) * 10 : poke * 8;
    ctx.fillStyle = state === 'night' ? '#7a9ab0' : '#96c6e0';
    ctx.strokeStyle = state === 'night' ? '#4f687a' : '#6c9db8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-22, -26, 44, 52, 10) : ctx.fillRect(-22, -26, 44, 52);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f7f9fa';
    ctx.fillRect(-5, -42 + press, 10, 16);
    ctx.fillRect(-5, -46 + press, 26, 7);
    ctx.restore();

    // Yellow bath sponge + snowy white soap mountain swelling 3x taller during 'foam' event!
    ctx.save();
    ctx.translate(36, 12);
    ctx.fillStyle = state === 'night' ? '#b09a46' : '#f2d35e';
    ctx.strokeStyle = state === 'night' ? '#7a692b' : '#c9a938';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-34, -8, 68, 24, 8) : ctx.fillRect(-34, -8, 68, 24);
    ctx.fill(); ctx.stroke();

    const foamScale =
      isFoamEvent ? (0.1 + evP * 2.1) :
      foamDone ? 2.2 :
      state === 'evening' ? 1.1 :
      state === 'night' ? 0.5 : 0.12;
    const totalF = foamScale + poke * 0.35;

    if (totalF > 0.22) {
      const mounds = [
        [-28, -14, 19], [0, -28, 26], [28, -12, 18],
        [-16, -42, 19], [16, -40, 18], [0, -56, 20]
      ];
      ctx.fillStyle = state === 'night' ? 'rgba(225, 232, 242, 0.94)' : 'rgba(255, 255, 255, 0.98)';
      ctx.strokeStyle = 'rgba(190, 215, 228, 0.55)';
      ctx.lineWidth = 1.6;
      const s = Math.min(1.45, totalF * 0.72);
      mounds.forEach(([mx, my, r]) => {
        ctx.beginPath();
        ctx.arc(mx * s, my * s, r * s, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      });
    }
    ctx.restore();

    ctx.restore();
  }

  // ==================== 3. CHROME SHOWERHEAD & WATER SPRAY ====================
  function drawShower(ctx, e, state, t, poke, surge) {
    ctx.save();
    ctx.translate(e.x, e.y);

    // Chrome slide bar & flexible metal hose
    ctx.strokeStyle = state === 'night' ? '#7c8794' : '#b8c4cf';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-26, -85); ctx.lineTo(-26, 95); ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-26, 75); ctx.quadraticCurveTo(10, 118, 28, 6); ctx.stroke();

    // Chrome showerhead angled downward
    ctx.save();
    ctx.translate(22, -46);
    ctx.rotate(0.42);
    ctx.fillStyle = state === 'night' ? '#8c97a6' : '#dce4eb';
    ctx.strokeStyle = '#6c7785';
    ctx.lineWidth = 2.2;
    ctx.fillRect(-6, 0, 12, 54);
    ctx.beginPath(); ctx.ellipse(0, -6, 22, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();

    // Real shimmering water streams spraying downward (noon / evening / poke / surge!)
    const spraying = surge || poke > 0.1 || state === 'noon' || state === 'evening';
    if (spraying) {
      const intensity = surge ? 1.0 : poke > 0.1 ? 0.95 : state === 'evening' ? 0.85 : 0.45;
      const streams = surge ? 9 : 6;
      ctx.strokeStyle = state === 'night' ? 'rgba(180, 218, 245, 0.55)' : 'rgba(165, 224, 250, 0.72)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([14, 10]);
      ctx.lineDashOffset = -t * (surge ? 420 : 280);
      for (let i = 0; i < streams; i++) {
        const frac = (i / (streams - 1)) - 0.5;
        ctx.beginPath();
        ctx.moveTo(32 + frac * 16, -34);
        ctx.lineTo(72 + frac * 84 * intensity, 270);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  // ==================== 4. REAL JAPANESE BATHTUB & CHROME FAUCET ====================
  function getTubFillLevel(state, ev) {
    const isFillEvent = ev && ev.activeId === 'fill_tub';
    const evP = (ev && ev.p) || 0;
    const comp = (ev && ev.completed) || {};
    if (isFillEvent) return Math.min(1, evP * 1.05);
    if (ev && ev.useCompleted && comp.tubFilled) return 1.0;
    if (state === 'morning' || state === 'noon') return 0.0; // Clearly EMPTY before fill_tub!
    return 1.0; // Full warm bath in evening/night
  }

  function drawTub(ctx, e, state, t, poke, ev) {
    const isFillEvent = ev && ev.activeId === 'fill_tub';
    const evP = (ev && ev.p) || 0;
    const fill = getTubFillLevel(state, ev);
    const pouring = (isFillEvent && evP < 0.92) || poke > 0.15;

    Art.drawCastShadow(ctx, e.x, e.y + 92, 200, 24, state);
    ctx.save();
    ctx.translate(e.x, e.y + 18);

    // Chrome wall faucet pouring warm bathwater!
    ctx.fillStyle = state === 'night' ? '#8591a1' : '#d8e0e8';
    ctx.strokeStyle = '#6c7785';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(140, -108, 42, 16, 6) : ctx.fillRect(140, -108, 42, 16);
    ctx.fill(); ctx.stroke();
    ctx.fillRect(138, -96, 12, 14);

    // Tub interior back wall
    ctx.fillStyle = state === 'night' ? '#7d8a99' : '#e6eff2';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-195, -52, 390, 128, 22) : ctx.fillRect(-195, -52, 390, 128);
    ctx.fill();

    // Clear water rising smoothly from bottom (0%) to brimming top (100%)!
    const wy = 4 - fill * 46;
    if (pouring) {
      ctx.fillStyle = 'rgba(145, 216, 248, 0.86)';
      ctx.fillRect(139, -82, 10 + Math.sin(t * 24) * 1.4, Math.max(12, wy + 86));
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(144, wy + 2, 20 + Math.sin(t * 16) * 6, 5.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (fill > 0.04) {
      const wg = ctx.createLinearGradient(0, wy, 0, 32);
      if (state === 'night') {
        wg.addColorStop(0, 'rgba(105, 165, 205, 0.84)'); wg.addColorStop(1, 'rgba(72, 122, 165, 0.92)');
      } else {
        wg.addColorStop(0, 'rgba(142, 214, 246, 0.84)'); wg.addColorStop(1, 'rgba(100, 184, 224, 0.92)');
      }
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(-184, wy);
      for (let x = -184; x < 184; x += 46) {
        ctx.quadraticCurveTo(x + 23, wy + Math.sin(t * (isFillEvent ? 6 : 2.5) + x * 0.04) * (isFillEvent ? 5 : 2.2), x + 46, wy);
      }
      ctx.lineTo(184, 52);
      ctx.lineTo(-184, 52);
      ctx.closePath();
      ctx.fill();

      // Floating real yellow yuzu citrus fruits in evening/night bath!
      if (state === 'evening' || state === 'night') {
        [[72, wy + 4], [108, wy + 8]].forEach(([yx, yy], i) => {
          ctx.fillStyle = '#f0c435';
          ctx.beginPath(); ctx.arc(yx, yy + Math.sin(t * 2 + i) * 2.5, 12, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#5c8c42';
          ctx.beginPath(); ctx.arc(yx, yy - 11 + Math.sin(t * 2 + i) * 2.5, 2.5, 0, Math.PI * 2); ctx.fill();
        });
      }
    }

    // Crisp white ceramic tub front apron & rim
    ctx.fillStyle = state === 'night' ? '#a6b2bf' : '#ffffff';
    ctx.strokeStyle = state === 'night' ? '#5c6878' : '#c0d0d9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-200, -12, 400, 96, 18) : ctx.fillRect(-200, -12, 400, 96);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = state === 'night' ? '#bdcad6' : '#f7fbfc';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-206, -24, 412, 18, 9) : ctx.fillRect(-206, -24, 412, 18);
    ctx.fill(); ctx.stroke();

    ctx.restore();
  }

  // ==================== 5. CLASSIC YELLOW RUBBER BATH DUCK ====================
  function drawDuck(ctx, e, state, t, poke, ev) {
    const fill = getTubFillLevel(state, ev);
    const inWater = fill > 0.08;
    // Physically rises UP from the dry tub bottom as the water fills!
    const dx = inWater ? Math.sin(t * 1.1) * (24 * fill) : -12;
    const dy = (64 - fill * 48) + (inWater ? Math.sin(t * 3.2) * 3 : 0);
    const hop = Math.sin(poke * Math.PI) * 20;

    ctx.save();
    ctx.translate(e.x + dx, e.y + dy - hop);
    ctx.rotate(inWater ? Math.sin(t * 2.4) * 0.08 : 0);

    const yCol = state === 'night' ? '#bfa33b' : '#f5cf42';
    const yShade = state === 'night' ? '#9e842c' : '#e0b32b';

    if (inWater) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 14, 34, 7, 0, 0, Math.PI * 2); ctx.stroke();
    }

    ctx.fillStyle = yCol;
    ctx.beginPath(); ctx.ellipse(4, 4, 26, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(35, -8); ctx.lineTo(28, 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = yShade;
    ctx.beginPath(); ctx.ellipse(8, 4, 13, 8, -0.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = yCol;
    ctx.beginPath(); ctx.arc(-14, -14, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = state === 'night' ? '#b86228' : '#e87e35';
    ctx.beginPath(); ctx.ellipse(-28, -12, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#241e1a';
    ctx.beginPath(); ctx.arc(-18, -16, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-19, -17, 1, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }

  function drawEntity(ctx, e, state, t, poke, ev) {
    const effState =
      ev && ev.activeId === 'nightfall' ? (ev.p < 0.5 ? 'evening' : 'night') :
      ev && ev.activeId === 'morning_reset' ? (ev.p < 0.5 ? 'morning' : 'noon') : state;
    switch (e.id) {
      case 'mirror': return drawMirror(ctx, e, effState, t, poke, ev);
      case 'soap':   return drawSoap(ctx, e, effState, t, poke, ev);
      case 'shower': return drawShower(ctx, e, effState, t, poke, false);
      case 'tub':    return drawTub(ctx, e, effState, t, poke, ev);
      case 'duck':   return drawDuck(ctx, e, effState, t, poke, ev);
    }
  }

  window.TimeLens.Worlds.bath = {
    id: 'bath',
    entities,
    focalEvents,
    drawBackdrop,
    drawEntity
  };
})();

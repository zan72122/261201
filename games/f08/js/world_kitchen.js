(function () {
  'use strict';

  window.TimeLens = window.TimeLens || {};
  window.TimeLens.Worlds = window.TimeLens.Worlds || {};

  const Art = window.TimeLens.Art;

  const entities = [
    { id: 'tomato',  x: 195,  y: 440, rx: 95,  ry: 135 },
    { id: 'toaster', x: 375,  y: 510, rx: 95,  ry: 95  },
    { id: 'pancake', x: 590,  y: 520, rx: 115, ry: 95  },
    { id: 'clock',   x: 845,  y: 225, rx: 85,  ry: 85  },
    { id: 'glass',   x: 795,  y: 515, rx: 75,  ry: 95  },
    { id: 'kettle',  x: 1005, y: 495, rx: 105, ry: 115 }
  ];

  // ONE unmistakable everyday event at a time!
  const focalEvents = [
    { id: 'toast',         focusX: 375,  focusY: 465, focusR: 225, dur: 2.8, shiftsBase: null },
    { id: 'kettle',        focusX: 1005, focusY: 370, focusR: 290, dur: 3.3, shiftsBase: null },
    { id: 'nightfall',     focusX: 600,  focusY: 380, focusR: 680, dur: 3.0, shiftsBase: 'night' },
    { id: 'morning_reset', focusX: 600,  focusY: 380, focusR: 680, dur: 2.5, shiftsBase: 'noon', resetsCompleted: true }
  ];

  function drawBackdrop(ctx, state, t, W, H, ev) {
    const evId = ev && ev.activeId;
    const evP = (ev && ev.p) || 0;
    const comp = (ev && ev.completed) || {};
    const isKettleBoil = evId === 'kettle' || !!(ev && ev.useCompleted && comp.kettleBoiled);
    const isNightfall = evId === 'nightfall';
    const isMorningReset = evId === 'morning_reset';

    if (isNightfall) state = evP < 0.5 ? 'evening' : 'night';
    else if (isMorningReset) state = evP < 0.5 ? 'morning' : 'noon';

    // 1. Clean Ceramic Tile Kitchen Backsplash Wall
    const tileCol =
      state === 'night' ? '#3d4152' :
      state === 'evening' ? '#ede0cf' :
      state === 'morning' ? '#f2f4f5' : '#f7f5f0';
    const groutCol =
      state === 'night' ? 'rgba(20, 22, 32, 0.45)' : 'rgba(160, 152, 140, 0.28)';
    Art.drawTileWall(ctx, 0, 0, W, H * 0.65, 56, tileCol, groutCol);

    // 2. Real Kitchen Window (left-center) showing outdoor sky & garden trees!
    const wx = 195, wy = 115, ww = 390, wh = 255;
    ctx.save();
    // Window sky
    const sky = ctx.createLinearGradient(wx, wy, wx, wy + wh);
    if (state === 'morning') {
      sky.addColorStop(0, '#9bc7e6'); sky.addColorStop(1, '#fae5ce');
    } else if (state === 'evening') {
      sky.addColorStop(0, '#7c78a3'); sky.addColorStop(0.55, '#eb9668'); sky.addColorStop(1, '#fce0a2');
    } else if (state === 'night') {
      sky.addColorStop(0, '#131d3b'); sky.addColorStop(1, '#263661');
    } else {
      sky.addColorStop(0, '#72bde8'); sky.addColorStop(1, '#dcf2fc');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(wx, wy, ww, wh);

    // Distant greenery outside window
    ctx.fillStyle = state === 'night' ? '#1c2e28' : state === 'evening' ? '#5e7340' : '#6ca354';
    ctx.beginPath();
    ctx.arc(wx + 90, wy + wh - 15, 78, Math.PI, 0);
    ctx.arc(wx + 240, wy + wh - 10, 92, Math.PI, 0);
    ctx.arc(wx + 350, wy + wh - 20, 68, Math.PI, 0);
    ctx.fill();

    // Window pane frame (wooden mullion)
    ctx.strokeStyle = state === 'night' ? '#52463c' : '#d6c2a5';
    ctx.lineWidth = 14;
    ctx.strokeRect(wx, wy, ww, wh);
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(wx + ww * 0.5, wy); ctx.lineTo(wx + ww * 0.5, wy + wh);
    ctx.moveTo(wx, wy + wh * 0.52); ctx.lineTo(wx + ww, wy + wh * 0.52);
    ctx.stroke();

    // Diagonal window glass reflection
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.moveTo(wx + 20, wy + 10); ctx.lineTo(wx + 95, wy + 10);
    ctx.lineTo(wx + 35, wy + wh - 10); ctx.lineTo(wx + 10, wy + wh - 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 3. Solid Oak Kitchen Countertop & Stove Burners on Right
    const counterY = H * 0.64;
    const woodBase = state === 'night' ? '#594638' : state === 'evening' ? '#cfa070' : '#dec097';
    const woodDark = state === 'night' ? '#30251d' : '#8a623c';
    const woodSeam = state === 'night' ? '#3b2e24' : 'rgba(115, 82, 50, 0.28)';
    Art.drawWoodPlanks(ctx, 0, counterY, W, H - counterY, woodBase, woodDark, woodSeam, 6);
    // Subtle countertop backsplash shadow
    ctx.fillStyle = 'rgba(30, 22, 16, 0.16)';
    ctx.fillRect(0, counterY, W, 10);

    // Built-in black glass induction/gas stove plate on right for the kettle
    ctx.fillStyle = state === 'night' ? '#23262e' : '#353840';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(900, counterY + 26, 210, 74, 10) : ctx.fillRect(900, counterY + 26, 210, 74);
    ctx.fill();
    // Subtle burner ring (glows bright orange ONLY when kettle is boiling!)
    ctx.strokeStyle = (state === 'evening' || isKettleBoil) ? 'rgba(255, 108, 45, 0.92)' : 'rgba(160, 168, 180, 0.42)';
    ctx.lineWidth = (isKettleBoil) ? 5.5 : 4;
    ctx.beginPath();
    ctx.ellipse(1005, counterY + 62, 56, 18, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 4. Real Warm Kitchen Hanging Pendant Lamp (clicks ON cleanly at night!)
    const lx = 600;
    ctx.strokeStyle = '#4a433d';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, 56); ctx.stroke();
    if (state === 'night') {
      const lampOn = !isNightfall || evP > 0.62;
      if (lampOn) {
        const pool = ctx.createRadialGradient(lx, 240, 20, lx, 440, 520);
        pool.addColorStop(0, 'rgba(255, 224, 152, 0.40)');
        pool.addColorStop(0.55, 'rgba(255, 202, 122, 0.16)');
        pool.addColorStop(1, 'rgba(20, 26, 48, 0.36)');
        ctx.fillStyle = pool;
        ctx.fillRect(0, 0, W, H);
      } else {
        ctx.fillStyle = 'rgba(18, 24, 42, 0.38)';
        ctx.fillRect(0, 0, W, H);
      }
    }

    // 5. Real Slanted Window Sunbeam Across Kitchen Counter
    if (state !== 'night') {
      const shift = state === 'morning' ? 140 : state === 'evening' ? -110 : 20;
      ctx.save();
      ctx.fillStyle =
        state === 'evening' ? 'rgba(255, 195, 115, 0.22)' :
        state === 'morning' ? 'rgba(255, 248, 224, 0.20)' : 'rgba(255, 255, 240, 0.15)';
      ctx.beginPath();
      ctx.moveTo(wx, wy + wh);
      ctx.lineTo(wx + ww, wy + wh);
      ctx.lineTo(wx + ww + shift, H);
      ctx.lineTo(wx + shift, H);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // ==================== 1. POTTED CHERRY TOMATO PLANT ====================
  function drawTomato(ctx, e, state, t, poke, surge) {
    Art.drawCastShadow(ctx, e.x, e.y + 106, 48, 12, state);
    ctx.save();
    ctx.translate(e.x, e.y + 102);

    const sw = Math.sin(t * (surge ? 4.5 : 1.5) + poke * 9) * (surge ? 7 : 2 + poke * 6);
    const growth = state === 'morning' ? 0.38 : state === 'noon' ? 0.78 : 1.0;

    // Wooden bamboo support stake
    ctx.strokeStyle = state === 'night' ? '#63533d' : '#a88c5e';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(6, -42); ctx.lineTo(6, -155); ctx.stroke();

    // Main tomato stem & natural serrated leaves
    ctx.strokeStyle = state === 'night' ? '#2c5430' : '#4a8a42';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -42);
    ctx.quadraticCurveTo(-8 + sw * 0.5, -42 - 65 * growth, sw, -42 - 125 * growth);
    ctx.stroke();

    const branches = [[-32, -82], [30, -96], [-26, -124], [24, -138]];
    branches.forEach(([bx, by], i) => {
      if (state === 'morning' && i >= 2) return;
      const fx = bx * growth + sw;
      const fy = -42 + (by + 42) * growth;
      ctx.strokeStyle = state === 'night' ? '#2e5932' : '#529448';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(sw * 0.4, fy + 10); ctx.lineTo(fx, fy); ctx.stroke();
      // Leaflets
      ctx.fillStyle = state === 'night' ? '#315c36' : '#5ca34e';
      ctx.beginPath(); ctx.ellipse(fx, fy - 4, 15, 7, bx < 0 ? -0.35 : 0.35, 0, Math.PI * 2); ctx.fill();

      // Real fruit ripening: tiny yellow flower (noon) -> green tomato (evening/early) -> glossy red tomato (night/surge)!
      if (state === 'noon') {
        ctx.fillStyle = '#f2d046';
        ctx.beginPath(); ctx.arc(fx, fy + 8, 5.5, 0, Math.PI * 2); ctx.fill();
      } else if (state === 'evening' || state === 'night' || surge) {
        const ripen = surge ? (0.5 + 0.5 * Math.sin(t * 2.5 + i)) : (state === 'evening' ? 0.35 : 1.0);
        const rCol = ripen > 0.65 ? (state === 'night' ? '#b8352e' : '#e03e34') : '#88b848';
        ctx.fillStyle = rCol;
        ctx.beginPath(); ctx.arc(fx, fy + 12, 10.5, 0, Math.PI * 2); ctx.fill();
        // Glossy real tomato highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.beginPath(); ctx.ellipse(fx - 3.5, fy + 9, 3.2, 2, -0.5, 0, Math.PI * 2); ctx.fill();
      }
    });

    // Matte ceramic white-and-terracotta planter pot
    ctx.fillStyle = state === 'night' ? '#7a746c' : '#ece7de';
    ctx.strokeStyle = state === 'night' ? '#4a453f' : '#c7bfb2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-34, -42); ctx.lineTo(34, -42); ctx.lineTo(26, 4); ctx.lineTo(-26, 4); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = state === 'night' ? '#5c4636' : '#855f42';
    ctx.fillRect(-36, -48, 72, 9);

    ctx.restore();
  }

  // ==================== 2. POP-UP TOASTER & BREAD SLICES ====================
  function drawToaster(ctx, e, state, t, poke, ev) {
    const isToastEvent = ev && ev.activeId === 'toast';
    const evP = (ev && ev.p) || 0;
    const comp = (ev && ev.completed) || {};
    const poppedDone = !!(ev && ev.useCompleted && comp.toastPopped);

    Art.drawCastShadow(ctx, e.x, e.y + 44, 62, 14, state);
    ctx.save();
    ctx.translate(e.x, e.y + 10);

    // CRYSTAL-CLEAR BEFORE -> AFTER:
    // Before: bread tucked down inside toasting (y = -4, orange indicator lit).
    // During 'toast': ticks quietly (0..0.55) -> KA-CHUNK! launches cleanly high (-95) then settles proudly upright (-42) golden-brown with butter!
    let popY = -4;
    let isToasted = false;
    let heating = false;

    if (isToastEvent) {
      if (evP < 0.55) {
        heating = true;
        popY = -4;
        // Subtle anticipation tremble just before pop
        if (evP > 0.45) ctx.translate(Math.sin(t * 50) * 1.6, 0);
      } else {
        isToasted = true;
        const u = Math.min(1, (evP - 0.55) / 0.45);
        // Clean parabolic pop-up launch and neat landing in slot!
        const arc = Math.sin(Math.min(1, u * 1.45) * Math.PI) * 62;
        popY = -42 - arc;
      }
    } else if (poppedDone) {
      isToasted = true;
      popY = -42 - Math.sin(poke * Math.PI) * 28;
    } else if (state === 'morning') {
      popY = -28; // pale raw bread ready to toast
    } else if (state === 'noon') {
      heating = true;
      popY = -4 - Math.sin(poke * Math.PI) * 30;
    } else {
      isToasted = true;
      popY = -40 - Math.sin(poke * Math.PI) * 26;
    }

    const crustCol = isToasted ? '#8f5524' : '#c9a370';
    const crumbCol = isToasted ? '#d99e4e' : '#faf0d7';

    // Two slices of real square Japanese shokupan bread
    [-16, 14].forEach((bx) => {
      ctx.fillStyle = crustCol;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(bx - 22, popY, 44, 48, 8) : ctx.fillRect(bx - 22, popY, 44, 48);
      ctx.fill();
      ctx.fillStyle = crumbCol;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(bx - 17, popY + 5, 34, 38, 5) : ctx.fillRect(bx - 17, popY + 5, 34, 38);
      ctx.fill();
    });

    // Melting pat of golden butter + crisp wisp of warm toast steam once popped!
    if (isToasted) {
      ctx.fillStyle = '#fae078';
      ctx.fillRect(-25, popY + 14, 17, 13);
      Art.drawSteamPuff(ctx, -4, popY - 14 - ((t * 18) % 24), 14, 0.30);
    }

    // Stainless & cream retro toaster body
    const bodyGrad = ctx.createLinearGradient(-58, -10, 58, 34);
    if (state === 'night') {
      bodyGrad.addColorStop(0, '#787d8a'); bodyGrad.addColorStop(1, '#4c515c');
    } else {
      bodyGrad.addColorStop(0, '#f5f2eb'); bodyGrad.addColorStop(0.55, '#e3ded4'); bodyGrad.addColorStop(1, '#c7c1b6');
    }
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = state === 'night' ? '#363a42' : '#9c968b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-56, -12, 112, 52, 16) : ctx.fillRect(-56, -12, 112, 52);
    ctx.fill(); ctx.stroke();

    // Toaster lever snaps cleanly UP when popped!
    const leverY = heating ? 22 : 2;
    ctx.fillStyle = '#4a433d';
    ctx.fillRect(54, leverY, 12, 7);
    if (heating) {
      ctx.fillStyle = '#ff6530';
      ctx.beginPath(); ctx.arc(-34, 24, 5, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }

  // ==================== 3. PANCAKE BATTER -> SKILLET -> GOLDEN HOTCAKES ====================
  function drawPancake(ctx, e, state, t, poke, surge) {
    Art.drawCastShadow(ctx, e.x, e.y + 42, 76, 16, state);
    ctx.save();
    ctx.translate(e.x, e.y + 18);
    const bounce = Math.sin(poke * Math.PI) * 8;
    ctx.translate(0, -bounce);

    if (state === 'morning') {
      // Clear glass mixing bowl with flour, fresh cracked egg & stainless whisk!
      ctx.fillStyle = 'rgba(235, 245, 252, 0.65)';
      ctx.strokeStyle = 'rgba(155, 178, 195, 0.85)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, -8, 52, 0, Math.PI);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Creamy pale batter inside
      ctx.fillStyle = '#f7ebd0';
      ctx.beginPath(); ctx.ellipse(0, -4, 46, 13, 0, 0, Math.PI * 2); ctx.fill();
      // Egg yolk waiting to be whisked!
      ctx.fillStyle = '#f2a829';
      ctx.beginPath(); ctx.ellipse(-10, -4, 11, 7, 0, 0, Math.PI * 2); ctx.fill();
      // Whisk handle leaning in bowl
      ctx.save();
      ctx.translate(22, -16);
      ctx.rotate(0.45 + Math.sin(poke * 12) * 0.35);
      ctx.strokeStyle = '#9ca6b0';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -48); ctx.stroke();
      ctx.restore();
    } else if (state === 'noon') {
      // Cast-iron skillet cooking a bubbling golden hotcake with gentle steam!
      ctx.fillStyle = '#3b3d42';
      ctx.fillRect(58, 0, 48, 10);
      ctx.beginPath(); ctx.ellipse(0, 10, 66, 20, 0, 0, Math.PI * 2); ctx.fill();
      // Rising pancake batter with tiny cooking bubbles
      ctx.fillStyle = '#e8b968';
      ctx.beginPath(); ctx.ellipse(0, 5, 48, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c99344';
      [[-18, 4], [4, 1], [20, 7], [-4, 9]].forEach(([bx, by], i) => {
        const r = 2 + Math.abs(Math.sin(t * 3 + i)) * 2;
        ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill();
      });
      Art.drawSteamPuff(ctx, -12, -24 - ((t * 18) % 26), 18, 0.3);
      Art.drawSteamPuff(ctx, 16, -34 - ((t * 15 + 12) % 26), 16, 0.25);
    } else if (state === 'evening' || surge) {
      // Ceramic white plate with a tall stack of freshly baked hotcakes, melting butter & maple syrup!
      ctx.fillStyle = '#faf8f2';
      ctx.strokeStyle = '#d4cec2';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(0, 16, 72, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      const stackCount = surge ? Math.min(4, 1 + Math.floor(((t * 1.4) % 4))) : 3;
      for (let i = 0; i < stackCount; i++) {
        const py = 6 - i * 16;
        ctx.fillStyle = '#f5dfb2';
        ctx.beginPath(); ctx.ellipse(0, py + 4, 48, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#cf893c';
        ctx.beginPath(); ctx.ellipse(0, py, 47, 13, 0, 0, Math.PI * 2); ctx.fill();
      }
      // Glossy maple syrup drizzle & melting square of butter on top!
      const topY = 6 - (stackCount - 1) * 16;
      ctx.fillStyle = 'rgba(168, 86, 24, 0.72)';
      ctx.beginPath(); ctx.ellipse(0, topY, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fae27a';
      ctx.fillRect(-10, topY - 8, 20, 11);
      // Warm steam rising!
      Art.drawSteamPuff(ctx, 0, topY - 26 - ((t * 16) % 24), 18, 0.32);
    } else {
      // Night: Empty cleaned ceramic plate with a few golden crumbs & silver fork after dinner!
      ctx.fillStyle = '#c4c0b8';
      ctx.strokeStyle = '#8c8880';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(0, 16, 70, 19, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#9e703c';
      [[-18, 14], [-6, 20], [14, 15], [4, 11]].forEach(([cx, cy]) => {
        ctx.beginPath(); ctx.arc(cx, cy, 2.5, 0, Math.PI * 2); ctx.fill();
      });
      // Resting silver fork
      ctx.strokeStyle = '#aeb6c2';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-42, 18); ctx.lineTo(38, 10); ctx.stroke();
    }

    ctx.restore();
  }

  // ==================== 4. REAL ANALOG WALL CLOCK ====================
  function drawClock(ctx, e, state, t, poke, surge) {
    ctx.save();
    ctx.translate(e.x, e.y);

    // Subtle wall shadow
    ctx.fillStyle = 'rgba(28, 22, 16, 0.18)';
    ctx.beginPath(); ctx.arc(4, 7, 56, 0, Math.PI * 2); ctx.fill();

    // Natural oak wood circular clock frame
    ctx.fillStyle = state === 'night' ? '#c9c4b8' : '#fcfaf4';
    ctx.strokeStyle = state === 'night' ? '#5c4938' : '#a87d52';
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(0, 0, 54, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // 12 crisp real clock hour ticks (no numbers needed!)
    ctx.strokeStyle = '#4f463e';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
      ctx.lineWidth = i % 3 === 0 ? 3.2 : 1.8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 38, Math.sin(a) * 38);
      ctx.lineTo(Math.cos(a) * 46, Math.sin(a) * 46);
      ctx.stroke();
    }

    // Real clock hands showing actual time of day (7:00, 12:30, 17:15, 21:00) — spinning rapidly during surge!
    const hourVal =
      surge ? (t * 4.5) :
      state === 'morning' ? 7.0 :
      state === 'noon' ? 12.5 :
      state === 'evening' ? 17.25 : 21.0;
    const hAng = ((hourVal % 12) / 12) * Math.PI * 2 - Math.PI * 0.5;
    const mAng = ((hourVal % 1) + (surge ? t * 2.2 : poke * 0.5)) * Math.PI * 2 - Math.PI * 0.5;

    ctx.strokeStyle = '#332d27';
    ctx.lineCap = 'round';
    // Hour hand
    ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(hAng) * 24, Math.sin(hAng) * 24); ctx.stroke();
    // Minute hand
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(mAng) * 36, Math.sin(mAng) * 36); ctx.stroke();
    // Red second hand sweeping gently
    const sAng = (t * (surge ? 6 : 0.6)) % (Math.PI * 2);
    ctx.strokeStyle = '#c94c42';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(sAng) * 38, Math.sin(sAng) * 38); ctx.stroke();

    ctx.fillStyle = '#332d27';
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // ==================== 5. GLASS OF ICED LEMONADE ====================
  function drawGlass(ctx, e, state, t, poke, surge) {
    Art.drawCastShadow(ctx, e.x, e.y + 42, 34, 10, state);
    ctx.save();
    ctx.translate(e.x, e.y);
    const tilt = Math.sin(poke * Math.PI * 3) * 0.06;
    ctx.rotate(tilt);

    // Liquid inside glass
    ctx.fillStyle = state === 'night' ? 'rgba(205, 178, 92, 0.72)' : 'rgba(247, 214, 102, 0.84)';
    ctx.beginPath();
    ctx.moveTo(-25, -18); ctx.lineTo(25, -18); ctx.lineTo(20, 38); ctx.lineTo(-20, 38); ctx.closePath();
    ctx.fill();

    // Real lemon slice
    ctx.fillStyle = '#f5da52';
    ctx.strokeStyle = '#fff5c2';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(-4, 14, 13, 9, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Ice cubes melting progressively across time!
    const iceScale =
      surge ? (0.4 + 0.6 * Math.abs(Math.cos(t * 2))) :
      state === 'morning' ? 1.0 :
      state === 'noon' ? 0.68 :
      state === 'evening' ? 0.25 : 0;

    if (iceScale > 0.1) {
      const bob = Math.sin(t * 2.5 + poke * 8) * 2.5;
      ctx.fillStyle = 'rgba(235, 250, 255, 0.78)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 1.6;
      [[-10, -14 + bob, -0.15], [10, -11 - bob, 0.2]].forEach(([ix, iy, rot]) => {
        ctx.save();
        ctx.translate(ix, iy);
        ctx.rotate(rot);
        const s = 14 * iceScale;
        ctx.fillRect(-s / 2, -s / 2, s, s);
        ctx.strokeRect(-s / 2, -s / 2, s, s);
        ctx.restore();
      });
    }

    // Clear tumbler walls + condensation water beads!
    ctx.fillStyle = 'rgba(235, 248, 255, 0.20)';
    ctx.strokeStyle = state === 'night' ? 'rgba(195, 212, 232, 0.6)' : 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-29, -36); ctx.lineTo(29, -36); ctx.lineTo(22, 42); ctx.lineTo(-22, 42); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Condensation droplets on cool glass (noon & morning)
    if (state === 'morning' || state === 'noon') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      [[-14, -4], [12, 8], [-6, 22], [16, -12]].forEach(([dx, dy]) => {
        ctx.beginPath(); ctx.arc(dx, dy, 2.2, 0, Math.PI * 2); ctx.fill();
      });
    }

    ctx.restore();
  }

  // ==================== 6. ENAMEL KETTLE ON THE STOVE ====================
  function drawKettle(ctx, e, state, t, poke, ev) {
    const isKettleEvent = ev && ev.activeId === 'kettle';
    const evP = (ev && ev.p) || 0;
    const comp = (ev && ev.completed) || {};
    const boiledDone = !!(ev && ev.useCompleted && comp.kettleBoiled);

    Art.drawCastShadow(ctx, e.x, e.y + 52, 62, 15, state);
    ctx.save();
    ctx.translate(e.x, e.y + 20);

    const boiling = isKettleEvent || boiledDone || state === 'evening' || poke > 0.15;
    const vibAmt = isKettleEvent ? 1.8 * evP : (boiledDone ? 1.2 : 0.8);
    if (boiling) {
      ctx.translate(Math.sin(t * 42) * vibAmt, Math.cos(t * 36) * vibAmt * 0.7);
    }

    // ONE huge unmistakable tall plume of white steam rising to the ceiling when kettle boils!
    if (boiling) {
      const puffs = (isKettleEvent || boiledDone) ? 9 : 4;
      const height = isKettleEvent ? (140 + evP * 240) : (boiledDone ? 290 : 110);
      for (let i = 0; i < puffs; i++) {
        const p = ((t * 0.65 + i / puffs) % 1);
        const sx = 64 + p * 36 + Math.sin(p * 5 + i) * 12;
        const sy = -36 - p * height;
        Art.drawSteamPuff(ctx, sx, sy, 16 + p * 42, (1 - p) * ((isKettleEvent || boiledDone) ? 0.62 : 0.36));
      }
    }

    // Handle arch
    ctx.strokeStyle = '#38322e';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -24, 38, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();

    // Red-terracotta enameled spout
    const kBase = state === 'night' ? '#8c4234' : '#d15a43';
    const kHi = state === 'night' ? '#a8594a' : '#e67d67';
    ctx.fillStyle = kBase;
    ctx.beginPath();
    ctx.moveTo(34, 8); ctx.lineTo(66, -34); ctx.lineTo(54, -38); ctx.lineTo(28, -10); ctx.closePath();
    ctx.fill();

    // Enamel kettle body
    ctx.fillStyle = kBase;
    ctx.beginPath();
    ctx.moveTo(-48, 32);
    ctx.quadraticCurveTo(-50, -22, -26, -26);
    ctx.lineTo(26, -26);
    ctx.quadraticCurveTo(50, -22, 48, 32);
    ctx.closePath();
    ctx.fill();

    // Glossy enamel highlight reflection
    ctx.fillStyle = kHi;
    ctx.beginPath();
    ctx.ellipse(-20, 4, 11, 20, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Lid & wooden knob
    ctx.fillStyle = '#38322e';
    ctx.beginPath(); ctx.ellipse(0, -26, 24, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -35, 7, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }

  function drawEntity(ctx, e, state, t, poke, ev) {
    const effState =
      ev && ev.activeId === 'nightfall' ? (ev.p < 0.5 ? 'evening' : 'night') :
      ev && ev.activeId === 'morning_reset' ? (ev.p < 0.5 ? 'morning' : 'noon') : state;
    switch (e.id) {
      case 'tomato':  return drawTomato(ctx, e, effState, t, poke, false);
      case 'toaster': return drawToaster(ctx, e, effState, t, poke, ev);
      case 'pancake': return drawPancake(ctx, e, effState, t, poke, false);
      case 'clock':   return drawClock(ctx, e, effState, t, poke, false);
      case 'glass':   return drawGlass(ctx, e, effState, t, poke, false);
      case 'kettle':  return drawKettle(ctx, e, effState, t, poke, ev);
    }
  }

  window.TimeLens.Worlds.kitchen = {
    id: 'kitchen',
    entities,
    focalEvents,
    drawBackdrop,
    drawEntity
  };
})();

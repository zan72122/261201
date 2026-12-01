(function () {
  'use strict';

  window.TimeLens = window.TimeLens || {};
  window.TimeLens.Worlds = window.TimeLens.Worlds || {};

  const Art = window.TimeLens.Art;

  const entities = [
    { id: 'tree',      x: 158,  y: 430, rx: 125, ry: 195 },
    { id: 'cat',       x: 385,  y: 545, rx: 95,  ry: 80  },
    { id: 'dandelion', x: 565,  y: 565, rx: 85,  ry: 85  },
    { id: 'icecream',  x: 730,  y: 515, rx: 90,  ry: 95  },
    { id: 'tulip',     x: 895,  y: 545, rx: 95,  ry: 100 },
    { id: 'sparrow',   x: 1045, y: 555, rx: 90,  ry: 80  }
  ];

  // ONE clear, unmistakable real-world event at a time!
  const focalEvents = [
    { id: 'petals',        focusX: 480, focusY: 460, focusR: 480, dur: 3.4, shiftsBase: null },
    { id: 'dandelion',     focusX: 585, focusY: 465, focusR: 260, dur: 3.1, shiftsBase: null },
    { id: 'nightfall',     focusX: 600, focusY: 380, focusR: 680, dur: 3.2, shiftsBase: 'night' },
    { id: 'morning_reset', focusX: 600, focusY: 380, focusR: 680, dur: 2.6, shiftsBase: 'noon', resetsCompleted: true }
  ];

  // Cached offscreen canvases for a rich, unmistakable, 60fps real sakura petal carpet!
  const carpetCache = {};
  function getPetalCarpetCanvas(W, H, theme) {
    const key = W + 'x' + H + ':' + theme;
    if (carpetCache[key]) return carpetCache[key];

    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    const lawnTop = H * 0.60;
    const isNight = theme === 'night';
    const isEvening = theme === 'evening';

    // 1. Thick organic wind-blown sakura petal blanket covering the lawn!
    g.save();
    g.beginPath();
    g.moveTo(0, lawnTop + 6);
    g.bezierCurveTo(W * 0.22, lawnTop - 4, W * 0.50, lawnTop + 14, W * 0.78, lawnTop + 4);
    g.quadraticCurveTo(W * 0.90, lawnTop + 10, W, lawnTop + 16);
    g.lineTo(W, H);
    g.lineTo(0, H);
    g.closePath();

    const baseGrad = g.createLinearGradient(0, lawnTop, 0, H);
    if (isNight) {
      baseGrad.addColorStop(0, 'rgba(132, 114, 148, 0.78)');
      baseGrad.addColorStop(0.45, 'rgba(148, 128, 164, 0.88)');
      baseGrad.addColorStop(1, 'rgba(120, 102, 138, 0.92)');
    } else if (isEvening) {
      baseGrad.addColorStop(0, 'rgba(240, 168, 162, 0.80)');
      baseGrad.addColorStop(0.45, 'rgba(246, 182, 174, 0.90)');
      baseGrad.addColorStop(1, 'rgba(232, 152, 150, 0.94)');
    } else {
      baseGrad.addColorStop(0, 'rgba(248, 198, 214, 0.82)');
      baseGrad.addColorStop(0.45, 'rgba(252, 210, 224, 0.92)');
      baseGrad.addColorStop(1, 'rgba(244, 186, 206, 0.95)');
    }
    g.fillStyle = baseGrad;
    g.fill();

    // 2. Soft contoured wind-drift mounds & gentle shadowed troughs for real physical depth
    const drifts = [
      [190, 520, 240, 56], [480, 560, 280, 62], [820, 535, 250, 54],
      [290, 650, 310, 68], [720, 665, 330, 72], [1040, 610, 220, 58]
    ];
    drifts.forEach(([dx, dy, rx, ry], i) => {
      g.fillStyle = isNight
        ? (i % 2 === 0 ? 'rgba(166, 148, 182, 0.42)' : 'rgba(104, 88, 122, 0.36)')
        : isEvening
        ? (i % 2 === 0 ? 'rgba(255, 210, 196, 0.48)' : 'rgba(216, 134, 134, 0.34)')
        : (i % 2 === 0 ? 'rgba(255, 236, 242, 0.56)' : 'rgba(232, 158, 184, 0.34)');
      g.beginPath();
      g.ellipse(dx, dy, rx, ry, (i % 2 === 0 ? -0.05 : 0.04), 0, Math.PI * 2);
      g.fill();
    });

    // 3. A few realistic tufts of green grass peeking subtly through the petal blanket
    g.strokeStyle = isNight ? 'rgba(42, 68, 52, 0.45)' : 'rgba(78, 132, 58, 0.38)';
    g.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
      const gx = 40 + ((i * 151) % (W - 80));
      const gy = lawnTop + 26 + ((i * 67) % (H - lawnTop - 45));
      g.beginPath();
      g.moveTo(gx, gy); g.lineTo(gx - 3, gy - 9);
      g.moveTo(gx + 3, gy); g.lineTo(gx + 5, gy - 8);
      g.stroke();
    }

    // 4. 440 crisp individual overlapping fallen sakura petals across the whole carpet!
    const palette = isNight
      ? ['#9d8cb0', '#b3a1c7', '#89789c', '#c4b4d6']
      : isEvening
      ? ['#f5b8ad', '#fad0c3', '#e89994', '#ffe2d6']
      : ['#fad2df', '#fce6ee', '#f2adc4', '#fff5f8', '#f7bfd1'];

    // Deterministic LCG so the carpet never flickers
    let s = 4219;
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

    for (let i = 0; i < 440; i++) {
      const px = rnd() * W;
      const py = lawnTop + 4 + rnd() * (H - lawnTop - 8);
      const size = 6.2 + rnd() * 5.2;
      const rot = rnd() * Math.PI * 2;
      const col = palette[i % palette.length];
      Art.drawCherryPetal(g, px, py, size, rot, col);
    }

    g.restore();
    carpetCache[key] = c;
    return c;
  }

  function drawBackdrop(ctx, state, t, W, H, ev) {
    const evId = ev && ev.activeId;
    const evP = (ev && ev.p) || 0;
    const comp = (ev && ev.completed) || {};
    const isPetalWind = evId === 'petals';
    const isNightfall = evId === 'nightfall';
    const isMorningReset = evId === 'morning_reset';

    let effState = state;
    if (isNightfall) {
      effState = evP < 0.45 ? 'evening' : 'night';
    } else if (isMorningReset) {
      effState = evP < 0.5 ? 'morning' : 'noon';
    }
    state = effState;

    // 1. Realistic Sky Gradient (smoothly sweeps during surge time-lapse!)
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.65);
    if (state === 'morning') {
      sky.addColorStop(0, '#9bc7e6');
      sky.addColorStop(0.55, '#d4e9f5');
      sky.addColorStop(1, '#fae5ce');
    } else if (state === 'evening') {
      sky.addColorStop(0, '#5a6d9c');
      sky.addColorStop(0.45, '#d9886a');
      sky.addColorStop(0.82, '#f5b86e');
      sky.addColorStop(1, '#fce0a2');
    } else if (state === 'night') {
      sky.addColorStop(0, '#111a36');
      sky.addColorStop(0.6, '#1f2e54');
      sky.addColorStop(1, '#31446e');
    } else {
      // noon
      sky.addColorStop(0, '#6bb8e8');
      sky.addColorStop(0.62, '#b9e0f7');
      sky.addColorStop(1, '#e8f4fa');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // 2. Real Sun / Moon & Soft Natural Clouds (NO faces!)
    if (state === 'night') {
      // Fine realistic stars
      for (let i = 0; i < 36; i++) {
        const sx = ((i * 173 + 45) % (W - 60)) + 30;
        const sy = ((i * 89 + 20) % 280) + 20;
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.4 + i * 2.1));
        ctx.fillStyle = `rgba(255, 250, 232, ${tw * 0.85})`;
        ctx.beginPath();
        ctx.arc(sx, sy, (i % 4 === 0 ? 1.9 : 1.1), 0, Math.PI * 2);
        ctx.fill();
      }
      // Realistic soft-glow crescent moon
      const mx = 880, my = 128;
      const mg = ctx.createRadialGradient(mx, my, 12, mx, my, 85);
      mg.addColorStop(0, 'rgba(255, 246, 200, 0.35)');
      mg.addColorStop(1, 'rgba(255, 246, 200, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(mx, my, 85, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f7ebc1';
      ctx.beginPath();
      ctx.arc(mx, my, 28, 0.22 * Math.PI, 1.78 * Math.PI);
      ctx.quadraticCurveTo(mx - 6, my, mx + 20, my - 18);
      ctx.fill();
    } else {
      // Sun position follows real arc across the sky!
      const sunX = isNightfall ? (420 + evP * 540) : (state === 'morning' ? 220 : state === 'evening' ? 960 : 420);
      const sunY = isNightfall ? (112 + evP * 170) : (state === 'morning' ? 245 : state === 'evening' ? 260 : 112);
      const sg = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 150);
      if (state === 'evening') {
        sg.addColorStop(0, 'rgba(255, 224, 150, 0.85)');
        sg.addColorStop(0.35, 'rgba(255, 175, 95, 0.32)');
        sg.addColorStop(1, 'rgba(255, 160, 80, 0)');
      } else {
        sg.addColorStop(0, 'rgba(255, 252, 230, 0.92)');
        sg.addColorStop(0.32, 'rgba(255, 245, 200, 0.32)');
        sg.addColorStop(1, 'rgba(255, 245, 200, 0)');
      }
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(sunX, sunY, 150, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = state === 'evening' ? '#ffda8a' : '#fffbe8';
      ctx.beginPath(); ctx.arc(sunX, sunY, 32, 0, Math.PI * 2); ctx.fill();

      // Natural layered cumulus clouds drifting gently
      const cCol = state === 'evening' ? 'rgba(255, 212, 176, 0.78)' : state === 'morning' ? 'rgba(255, 248, 242, 0.84)' : 'rgba(255, 255, 255, 0.86)';
      const windSpd = isPetalWind ? 22 : 6;
      [[240, 140, 1.15], [760, 115, 0.95], [1040, 165, 0.85]].forEach(([bx, by, sc], i) => {
        const cx = ((bx + t * windSpd * (0.8 + i * 0.2)) % (W + 240)) - 120;
        ctx.save();
        ctx.translate(cx, by);
        ctx.scale(sc, sc);
        ctx.fillStyle = cCol;
        ctx.beginPath();
        ctx.ellipse(0, 12, 62, 18, 0, 0, Math.PI * 2);
        ctx.arc(-28, 2, 24, 0, Math.PI * 2);
        ctx.arc(-2, -10, 30, 0, Math.PI * 2);
        ctx.arc(28, 0, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    // 3. Distant Neighborhood Roofs & Garden Wooden Fence (grounded residential home feel!)
    const fenceCol =
      state === 'night' ? '#363b4d' :
      state === 'evening' ? '#9e7254' :
      state === 'morning' ? '#a6937e' : '#b89a78';
    const bushCol =
      state === 'night' ? '#233836' :
      state === 'evening' ? '#586b42' :
      state === 'morning' ? '#5e8c58' : '#5f944d';

    // Soft neighborhood hedges behind fence
    ctx.fillStyle = bushCol;
    for (let x = 40; x < W + 60; x += 110) {
      ctx.beginPath();
      ctx.arc(x, H * 0.52 + Math.sin(x * 0.03) * 12, 62, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wooden backyard fence slats
    ctx.fillStyle = fenceCol;
    ctx.fillRect(0, H * 0.49, W, H * 0.13);
    ctx.strokeStyle = state === 'night' ? 'rgba(15,18,28,0.45)' : 'rgba(65,44,24,0.25)';
    ctx.lineWidth = 2;
    for (let fx = 0; fx < W; fx += 46) {
      ctx.beginPath();
      ctx.moveTo(fx, H * 0.49);
      ctx.lineTo(fx, H * 0.62);
      ctx.stroke();
    }
    // Fence top rail
    ctx.fillStyle = state === 'night' ? '#2a2f40' : 'rgba(85,58,32,0.22)';
    ctx.fillRect(0, H * 0.49, W, 7);

    // 4. Real Backyard Grass Lawn
    const lawnGrad = ctx.createLinearGradient(0, H * 0.60, 0, H);
    if (state === 'night') {
      lawnGrad.addColorStop(0, '#22382b');
      lawnGrad.addColorStop(1, '#192b21');
    } else if (state === 'evening') {
      lawnGrad.addColorStop(0, '#7c8f43');
      lawnGrad.addColorStop(1, '#586b30');
    } else if (state === 'morning') {
      lawnGrad.addColorStop(0, '#78ab5e');
      lawnGrad.addColorStop(1, '#5d9148');
    } else {
      lawnGrad.addColorStop(0, '#7bb854');
      lawnGrad.addColorStop(1, '#619c3f');
    }
    ctx.fillStyle = lawnGrad;
    ctx.fillRect(0, H * 0.60, W, H * 0.40);

    // Subtle blades of grass texture across the yard
    ctx.strokeStyle = state === 'night' ? 'rgba(55, 85, 65, 0.35)' : 'rgba(42, 82, 28, 0.22)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 42; i++) {
      const gx = (i * 97 + 25) % W;
      const gy = H * 0.63 + ((i * 53) % (H * 0.32));
      const sw = Math.sin(t * (isPetalWind ? 5 : 1.6) + i) * (isPetalWind ? 5 : 1.8);
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 3 + sw, gy - 11);
      ctx.moveTo(gx + 3, gy);
      ctx.lineTo(gx + 6 + sw, gy - 9);
      ctx.stroke();
    }

    // CLEAR BEFORE -> AFTER CONTRAST: Lush, unmistakable pink sakura petal carpet sweeping across the entire lawn!
    // (Only shown in the AFTER world — peeking back with the Morning lens shows 100% clean green grass!)
    const carpetProgress =
      (ev && ev.useCompleted && comp.petalsFallen) ? 1.0 :
      isPetalWind ? Math.min(1, Math.max(0, (evP - 0.08) / 0.86)) : 0;

    if (carpetProgress > 0.01) {
      const theme = state === 'night' ? 'night' : state === 'evening' ? 'evening' : 'day';
      const carpetImg = getPetalCarpetCanvas(W, H, theme);
      ctx.save();
      // Smooth organic accumulation across the whole lawn (no artificial hard clip edge!)
      if (carpetProgress < 0.99) {
        const ease = carpetProgress * carpetProgress * (3 - 2 * carpetProgress);
        ctx.globalAlpha = ease;
      }
      ctx.drawImage(carpetImg, 0, 0);
      ctx.restore();
    }

    // 5. Japanese Wooden Veranda (Engawa) beside the cherry tree where the house cat rests!
    const engX = 248;
    const engY = H * 0.70;
    const engW = 240;
    // Shadow under veranda
    ctx.fillStyle = 'rgba(20, 24, 16, 0.30)';
    ctx.fillRect(engX - 4, engY + 72, engW + 14, 22);
    // Wooden veranda planks
    const wBase = state === 'night' ? '#4a3d33' : state === 'evening' ? '#b37d4c' : state === 'morning' ? '#b5946d' : '#c9a173';
    const wDark = state === 'night' ? '#241d18' : '#6e4a28';
    const wSeam = state === 'night' ? '#2c241e' : 'rgba(84, 54, 28, 0.42)';
    Art.drawWoodPlanks(ctx, engX, engY, engW, 74, wBase, wDark, wSeam, 5);
    // Veranda front edge fascia
    ctx.fillStyle = state === 'night' ? '#362c24' : '#8f6740';
    ctx.fillRect(engX, engY + 74, engW, 12);

    // A few stray fallen sakura petals resting naturally on the wooden veranda planks after the wind!
    if (carpetProgress > 0.35) {
      const pCol = state === 'night' ? '#a896ba' : '#fad2df';
      [[272, engY + 18, 0.4], [308, engY + 52, 1.8], [442, engY + 24, 2.5], [462, engY + 58, 0.9], [330, engY + 14, 1.2]].forEach(([px, py, rot]) => {
        Art.drawCherryPetal(ctx, px, py, 6.8, rot, pCol);
      });
    }

    // Warm indoor shoji light spilling onto veranda at night!
    if (state === 'night') {
      const glow = ctx.createRadialGradient(engX + engW * 0.5, engY + 10, 10, engX + engW * 0.5, engY + 35, 220);
      glow.addColorStop(0, 'rgba(255, 212, 130, 0.42)');
      glow.addColorStop(0.6, 'rgba(255, 195, 105, 0.14)');
      glow.addColorStop(1, 'rgba(255, 190, 95, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(engX - 40, engY - 60, engW + 80, 190);
    }

    // 6. Real Golden-Hour / Morning Sunbeams (subtle atmospheric lighting!)
    if (state === 'evening') {
      const beam = ctx.createLinearGradient(W, 0, W * 0.35, H);
      beam.addColorStop(0, 'rgba(255, 188, 102, 0.18)');
      beam.addColorStop(1, 'rgba(255, 188, 102, 0)');
      ctx.fillStyle = beam;
      ctx.fillRect(0, 0, W, H);
    } else if (state === 'morning') {
      const beam = ctx.createLinearGradient(0, 0, W * 0.65, H);
      beam.addColorStop(0, 'rgba(255, 246, 224, 0.18)');
      beam.addColorStop(1, 'rgba(255, 246, 224, 0)');
      ctx.fillStyle = beam;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // ==================== 1. REAL CHERRY TREE ====================
  function drawTree(ctx, e, state, t, poke, ev) {
    const isPetalWind = ev && ev.activeId === 'petals';
    const evP = (ev && ev.p) || 0;
    const comp = (ev && ev.completed) || {};
    const shedAmt =
      (ev && ev.useCompleted && comp.petalsFallen) ? 1.0 :
      isPetalWind ? evP : 0;

    Art.drawCastShadow(ctx, e.x, e.y + 92, 92, 22, state);

    const sway = Math.sin(t * (isPetalWind ? 5.2 : 1.4) + poke * 8) * (isPetalWind ? 0.065 : 0.012 + poke * 0.035);
    ctx.save();
    ctx.translate(e.x, e.y + 92);
    ctx.rotate(sway);

    // Realistic textured cherry bark trunk & forked boughs
    const bark = state === 'night' ? '#362c2b' : state === 'evening' ? '#634334' : '#6e5041';
    const barkLight = state === 'night' ? '#4a3d3c' : state === 'evening' ? '#8c5d43' : '#8a6856';
    ctx.fillStyle = bark;
    ctx.beginPath();
    ctx.moveTo(-30, 4);
    ctx.quadraticCurveTo(-20, -85, -16, -175);
    ctx.lineTo(-68, -245);
    ctx.lineTo(-56, -252);
    ctx.lineTo(-4, -196);
    ctx.lineTo(14, -262);
    ctx.lineTo(26, -258);
    ctx.lineTo(14, -192);
    ctx.lineTo(74, -238);
    ctx.lineTo(80, -226);
    ctx.lineTo(18, -162);
    ctx.quadraticCurveTo(22, -75, 34, 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = barkLight;
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.quadraticCurveTo(-12, -85, -9, -172);
    ctx.lineTo(0, -172);
    ctx.quadraticCurveTo(-2, -85, -4, 0);
    ctx.closePath();
    ctx.fill();

    // Fresh spring green leaf canopy revealed cleanly AFTER the sakura petals blow away!
    const clusters = [
      [-68, -242, 48], [64, -228, 46], [-18, -278, 56],
      [34, -270, 50], [-42, -206, 42], [20, -210, 44], [0, -245, 58]
    ];
    if (shedAmt > 0.15) {
      clusters.forEach(([cx, cy, r], i) => {
        const gr = r * (0.72 + shedAmt * 0.22);
        const dx = Math.sin(t * 2 + i) * 2;
        ctx.fillStyle = state === 'night' ? '#2c4d35' : state === 'evening' ? '#587d3c' : '#65a349';
        ctx.beginPath(); ctx.arc(cx + dx, cy + 4, gr, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = state === 'night' ? '#3d6647' : state === 'evening' ? '#7aa34e' : '#84c25d';
        ctx.beginPath(); ctx.arc(cx + dx - 4, cy - 4, gr * 0.85, 0, Math.PI * 2); ctx.fill();
      });
    }

    // Full pink sakura canopy shrinks cleanly away as petals blow onto the lawn!
    const pinkScale = (state === 'morning' ? 0.8 : 1.0) * Math.max(0.28, 1 - shedAmt * 0.72);
    clusters.forEach(([cx, cy, r], i) => {
      if (shedAmt > 0.75 && i % 2 === 1) return; // Leave just a few remaining pink accents on the green tree!
      const rr = r * pinkScale;
      const dx = Math.sin(t * (isPetalWind ? 6 : 1.6) + i) * (isPetalWind ? 7 : 1.8);
      ctx.fillStyle =
        state === 'night' ? '#635c7d' :
        state === 'evening' ? '#c97e87' :
        state === 'morning' ? '#d99aad' : '#e6a8ba';
      ctx.beginPath(); ctx.arc(cx + dx, cy + 7, rr, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle =
        state === 'night' ? '#8c83ab' :
        state === 'evening' ? '#f5b29d' :
        state === 'morning' ? '#f2c4d0' : '#fad4df';
      ctx.beginPath(); ctx.arc(cx + dx - 3, cy - 2, rr * 0.92, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = state === 'night' ? 'rgba(220,225,255,0.28)' : 'rgba(255, 248, 250, 0.55)';
      ctx.beginPath(); ctx.arc(cx + dx - rr * 0.25, cy - rr * 0.25, rr * 0.42, 0, Math.PI * 2); ctx.fill();
    });

    // Dense, lush sweeping sakura blizzard lifting off the tree across the whole yard during 'petals'!
    if (isPetalWind || poke > 0.05) {
      const cnt = isPetalWind ? 85 : 6;
      const pCols = state === 'night' ? ['#b8b0d6', '#a398c4'] : ['#fad2df', '#fce6ee', '#f2b0c6', '#fff5f8'];
      for (let i = 0; i < cnt; i++) {
        const speed = 1.1 + (i % 5) * 0.22;
        const p = isPetalWind ? ((evP * speed + i * 0.037) % 1) : ((t * 0.45 + i * 0.18) % 1);
        const startX = -70 + (i % 7) * 24;
        const startY = -275 + (i % 6) * 26;
        const reachX = isPetalWind ? (360 + (i % 9) * 95) : 130;
        const dropY = isPetalWind ? (260 + (i % 5) * 58) : 230;
        const px = startX + p * reachX + Math.sin(p * 8 + i) * 28;
        const py = startY + p * p * dropY + Math.cos(p * 6 + i) * 14;
        const sz = isPetalWind ? (6.8 + (i % 4) * 1.8) : 7;
        Art.drawCherryPetal(ctx, px, py, sz, p * 7 + i, pCols[i % pCols.length]);
      }
    }

    ctx.restore();
  }

  // ==================== 2. REAL ORANGE TABBY CAT ====================
  function drawCat(ctx, e, state, t, poke, surge) {
    const breath = Math.sin(t * 2.4) * 1.6;
    const coat = state === 'night' ? '#63493a' : state === 'evening' ? '#c97c42' : '#d68e4d';
    const stripe = state === 'night' ? '#3d2c22' : '#965624';
    const belly = state === 'night' ? '#8c7d70' : '#f5ead8';

    Art.drawCastShadow(ctx, e.x, e.y + 34, 54, 13, state);

    ctx.save();
    ctx.translate(e.x, e.y + 26);

    if (state === 'morning') {
      // Curled up asleep in a warm ball in the morning sun
      ctx.fillStyle = coat;
      ctx.beginPath();
      ctx.ellipse(0, -6, 46, 26 + breath * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Tabby back stripes
      ctx.strokeStyle = stripe;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(i * 14, -10, 14, -Math.PI * 0.7, -Math.PI * 0.3);
        ctx.stroke();
      }
      // Curled tail tucked around front
      ctx.strokeStyle = coat;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.arc(4, 2, 34, 0.08 * Math.PI, 0.72 * Math.PI);
      ctx.stroke();
      // Tucked sleeping head
      ctx.fillStyle = coat;
      ctx.beginPath();
      ctx.arc(-24, -12, 19, 0, Math.PI * 2);
      ctx.fill();
      // Pointed ears (twitch slightly when poked)
      const twitch = poke * Math.sin(t * 24) * 4;
      ctx.beginPath();
      ctx.moveTo(-36, -24); ctx.lineTo(-40, -38 - twitch); ctx.lineTo(-24, -29); ctx.closePath();
      ctx.moveTo(-14, -26); ctx.lineTo(-10, -38); ctx.lineTo(-22, -29); ctx.closePath();
      ctx.fill();
      // Closed peaceful eyes
      ctx.strokeStyle = '#3b2618';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(-30, -10, 4, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.arc(-18, -10, 4, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else if (state === 'evening') {
      // Stretched out lazily basking in golden sunset light
      ctx.fillStyle = coat;
      ctx.beginPath();
      ctx.ellipse(4, -6, 54, 20 + breath * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Extended front white paws
      ctx.fillStyle = belly;
      ctx.beginPath();
      ctx.ellipse(-44, 6, 15, 6, 0, 0, Math.PI * 2);
      ctx.ellipse(-34, 9, 14, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Long waving tail behind
      ctx.strokeStyle = coat;
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(52, -4);
      ctx.quadraticCurveTo(76, -12 + Math.sin(t * 2.5) * 8, 86, -22 + Math.sin(t * 2.5) * 6);
      ctx.stroke();
      // Resting head lifted slightly
      ctx.fillStyle = coat;
      ctx.beginPath();
      ctx.ellipse(-34, -20, 20, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-46, -30); ctx.lineTo(-50, -45); ctx.lineTo(-34, -35); ctx.closePath();
      ctx.moveTo(-22, -30); ctx.lineTo(-18, -45); ctx.lineTo(-30, -35); ctx.closePath();
      ctx.fill();
      drawRealCatFace(ctx, -34, -20, state, t, poke);
    } else {
      // Noon, Night, or Surge: Alert seated house cat!
      const hop = Math.sin(poke * Math.PI) * 10;
      ctx.translate(0, -hop);
      // Natural curved tail swishing gently
      ctx.strokeStyle = coat;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.quadraticCurveTo(56, -4 + Math.sin(t * (surge ? 5 : 2.2)) * 12, 52, -32 + Math.sin(t * 2.2) * 8);
      ctx.stroke();

      // Seated anatomical body
      ctx.fillStyle = coat;
      ctx.beginPath();
      ctx.ellipse(2, -20, 27, 32 + breath * 0.4, 0.08, 0, Math.PI * 2);
      ctx.fill();
      // Soft cream chest fur
      ctx.fillStyle = belly;
      ctx.beginPath();
      ctx.ellipse(-4, -18, 13, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      // Front legs & white paws
      ctx.fillStyle = coat;
      ctx.fillRect(-16, -10, 9, 20);
      ctx.fillRect(0, -10, 9, 20);
      ctx.fillStyle = belly;
      ctx.beginPath();
      ctx.ellipse(-12, 10, 7, 4.5, 0, 0, Math.PI * 2);
      ctx.ellipse(4, 10, 7, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Playful raised paw swatting at cherry petals during surge!
      if (surge || poke > 0.2) {
        const swat = Math.sin(t * 8) * 8;
        ctx.strokeStyle = coat;
        ctx.lineWidth = 8.5;
        ctx.beginPath();
        ctx.moveTo(-14, -26);
        ctx.lineTo(-34, -44 + swat);
        ctx.stroke();
        ctx.fillStyle = belly;
        ctx.beginPath();
        ctx.arc(-35, -45 + swat, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Head + triangular ears with inner pink
      const headTilt = surge ? -0.15 : Math.sin(t * 1.1) * 0.04;
      ctx.save();
      ctx.translate(-6, -54);
      ctx.rotate(headTilt);
      ctx.fillStyle = coat;
      ctx.beginPath();
      ctx.moveTo(-19, -8); ctx.lineTo(-22, -28); ctx.lineTo(-5, -17); ctx.closePath();
      ctx.moveTo(19, -8); ctx.lineTo(22, -28); ctx.lineTo(5, -17); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = state === 'night' ? '#7a5a5a' : '#e8a8a8';
      ctx.beginPath();
      ctx.moveTo(-16, -11); ctx.lineTo(-19, -23); ctx.lineTo(-8, -16); ctx.closePath();
      ctx.moveTo(16, -11); ctx.lineTo(19, -23); ctx.lineTo(8, -16); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = coat;
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      // Forehead tabby M-mark
      ctx.strokeStyle = stripe;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, -16); ctx.lineTo(-4, -9);
      ctx.moveTo(0, -17); ctx.lineTo(0, -9);
      ctx.moveTo(6, -16); ctx.lineTo(4, -9);
      ctx.stroke();
      drawRealCatFace(ctx, 0, 1, state, t, poke);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawRealCatFace(ctx, x, y, state, t, poke) {
    ctx.save();
    ctx.translate(x, y);
    const blink = ((t * 0.8 + 1.3) % 4.6) > 4.44;
    // Realistic almond cat eyes (amber-green in daylight, soft reflective yellow-green at night)
    [-8.5, 8.5].forEach((ex) => {
      if (blink) {
        ctx.strokeStyle = '#2e2016';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(ex - 4, 0); ctx.lineTo(ex + 4, 0); ctx.stroke();
      } else {
        ctx.fillStyle = state === 'night' ? '#d9e67c' : '#96a84c';
        ctx.beginPath(); ctx.ellipse(ex, 0, 4.4, 3.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1b1612';
        ctx.beginPath(); ctx.ellipse(ex, 0, state === 'night' ? 2.6 : 1.4, 2.8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.beginPath(); ctx.arc(ex - 1.4, -1, 1.1, 0, Math.PI * 2); ctx.fill();
      }
    });
    // Tiny pink triangle nose & realistic muzzle
    ctx.fillStyle = '#d98c84';
    ctx.beginPath();
    ctx.moveTo(-2.8, 4); ctx.lineTo(2.8, 4); ctx.lineTo(0, 6.8); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#4a3122';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, 6.8); ctx.quadraticCurveTo(-3, 9.5, -5.5, 8.2);
    ctx.moveTo(0, 6.8); ctx.quadraticCurveTo(3, 9.5, 5.5, 8.2);
    ctx.stroke();
    // Fine whiskers
    ctx.strokeStyle = state === 'night' ? 'rgba(200,195,185,0.45)' : 'rgba(95,70,50,0.45)';
    ctx.lineWidth = 1;
    [-1, 1].forEach((d) => {
      ctx.beginPath();
      ctx.moveTo(d * 10, 5); ctx.lineTo(d * 24, 3);
      ctx.moveTo(d * 10, 7); ctx.lineTo(d * 23, 8);
      ctx.stroke();
    });
    ctx.restore();
  }

  // ==================== 3. REAL DANDELION PATCH ====================
  function drawDandelion(ctx, e, state, t, poke, ev) {
    const isFluffEvent = ev && ev.activeId === 'dandelion';
    const evP = (ev && ev.p) || 0;
    const comp = (ev && ev.completed) || {};
    const fluffBlown = !!(ev && ev.useCompleted && comp.fluffBlown);

    Art.drawCastShadow(ctx, e.x, e.y + 30, 46, 11, state);
    ctx.save();
    ctx.translate(e.x, e.y + 28);

    // Jagged real green rosette leaves at ground
    const leafCol = state === 'night' ? '#2c4a30' : state === 'evening' ? '#4f7332' : '#4f8c36';
    ctx.fillStyle = leafCol;
    [-0.95, -0.5, 0.45, 0.95].forEach((ang) => {
      ctx.save();
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-12, -20, 0, -40);
      ctx.quadraticCurveTo(12, -20, 0, 0);
      ctx.fill();
      ctx.restore();
    });

    // 3 natural stems — during 'dandelion' event, all 3 turn fluffy white & blow bare cleanly 1-by-1!
    const stems = [[-22, -62], [2, -76], [26, -54]];
    stems.forEach(([sx, sy], i) => {
      const sw = Math.sin(t * (isFluffEvent ? 5.5 : 1.8) + i * 1.4 + poke * 9) * (isFluffEvent ? 12 : 3 + poke * 9);
      ctx.strokeStyle = state === 'night' ? '#3a5e3c' : '#659c44';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.quadraticCurveTo(sx * 0.5 + sw * 0.5, sy * 0.55, sx + sw, sy);
      ctx.stroke();

      const hx = sx + sw;
      const hy = sy;
      const stemBlowThreshold = 0.25 + i * 0.22;
      const isBareNow = fluffBlown || (isFluffEvent && evP > stemBlowThreshold);

      if (isBareNow || state === 'night') {
        // Cleanly bare seed stem AFTER all white fluff flew into the sky!
        ctx.fillStyle = '#73604a';
        ctx.beginPath(); ctx.arc(hx, hy, 5.2, 0, Math.PI * 2); ctx.fill();
      } else if (state === 'morning') {
        ctx.fillStyle = '#5c8f3b';
        ctx.beginPath(); ctx.ellipse(hx, hy, 7, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e8c83c';
        ctx.beginPath(); ctx.arc(hx, hy - 7, 4, 0, Math.PI * 2); ctx.fill();
      } else if (state === 'evening' || isFluffEvent) {
        // Big round white fluffy dandelion seedhead (watage!)
        ctx.fillStyle = state === 'evening' ? 'rgba(255, 240, 222, 0.72)' : 'rgba(255, 255, 252, 0.85)';
        ctx.beginPath(); ctx.arc(hx, hy, 20, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 1.1;
        for (let p = 0; p < 16; p++) {
          const a = (p / 16) * Math.PI * 2;
          ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + Math.cos(a) * 19, hy + Math.sin(a) * 19); ctx.stroke();
        }
        ctx.fillStyle = '#8c7250';
        ctx.beginPath(); ctx.arc(hx, hy, 4.5, 0, Math.PI * 2); ctx.fill();
      } else {
        // Noon: bright sunny-yellow dandelion flower
        ctx.fillStyle = '#e8b525';
        ctx.beginPath(); ctx.arc(hx, hy, 15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f7d53b';
        for (let p = 0; p < 14; p++) {
          const a = (p / 14) * Math.PI * 2;
          ctx.beginPath(); ctx.ellipse(hx + Math.cos(a) * 11, hy + Math.sin(a) * 11, 5.5, 2.2, a, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#d99e1a';
        ctx.beginPath(); ctx.arc(hx, hy, 6, 0, Math.PI * 2); ctx.fill();
      }
    });

    // Clear upward cloud of floating white dandelion parachutes during the 'dandelion' event!
    if (isFluffEvent) {
      for (let i = 0; i < 16; i++) {
        const launch = 0.2 + (i % 3) * 0.22;
        if (evP > launch) {
          const u = Math.min(1, (evP - launch) / 0.7);
          const fx = -20 + (i % 3) * 22 + u * (160 + (i % 5) * 45) + Math.sin(u * 6 + i) * 16;
          const fy = -70 - u * (210 + (i % 4) * 55);
          Art.drawDandelionFluff(ctx, fx, fy, 12.5, 0.2 + Math.sin(t * 3 + i) * 0.15);
        }
      }
    }

    ctx.restore();
  }

  // ==================== 4. REAL GLASS DISH ICE CREAM ON GARDEN TABLE ====================
  function drawIceCream(ctx, e, state, t, poke, surge) {
    // Small round wooden garden stool/table
    Art.drawCastShadow(ctx, e.x, e.y + 68, 62, 15, state);
    ctx.save();
    ctx.translate(e.x, e.y);

    // Table legs & wooden top
    ctx.strokeStyle = state === 'night' ? '#3d3028' : '#7d5738';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-34, 18); ctx.lineTo(-42, 68);
    ctx.moveTo(34, 18); ctx.lineTo(42, 68);
    ctx.stroke();

    ctx.fillStyle = state === 'night' ? '#524236' : state === 'evening' ? '#b88254' : '#cfa276';
    ctx.strokeStyle = state === 'night' ? '#332820' : '#855c38';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 18, 62, 16, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Gentle jiggle on poke
    const jig = Math.sin(poke * Math.PI * 3) * 3;
    ctx.translate(jig, 0);

    // Real glass dessert dish (stem + curved clear bowl)
    ctx.fillStyle = state === 'night' ? 'rgba(175, 200, 235, 0.35)' : 'rgba(225, 244, 255, 0.58)';
    ctx.strokeStyle = state === 'night' ? 'rgba(200, 220, 250, 0.5)' : 'rgba(165, 195, 212, 0.85)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 14, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillRect(-5, 2, 10, 12);

    // Stainless dessert spoon resting in the dish
    ctx.strokeStyle = state === 'night' ? '#8c96a8' : '#cfd7e0';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(14, -12);
    ctx.lineTo(42, -46);
    ctx.stroke();

    // Ice cream melt progression based on real time!
    const meltLevel =
      surge ? (0.5 - 0.5 * Math.cos(t * 2.2)) :
      state === 'morning' ? 0.0 :
      state === 'noon' ? 0.25 :
      state === 'evening' ? 0.65 : 1.0;

    // Melted creamy pool at bottom of bowl
    if (meltLevel > 0.1) {
      ctx.fillStyle = state === 'night' ? '#b38c94' : '#f2c4cf';
      ctx.beginPath();
      ctx.ellipse(0, -10, 32, 10 + meltLevel * 4, 0, 0, Math.PI * 2);
      ctx.fill();
      // Glossy specular pool reflection
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.ellipse(-10, -12, 11, 3.2, -0.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Solid scoops shrinking realistically as meltLevel increases
    const scoopS = Math.max(0, 1 - meltLevel * 0.92);
    if (scoopS > 0.08) {
      // Vanilla scoop
      ctx.fillStyle = state === 'night' ? '#b8b0a2' : '#fcf5e3';
      ctx.beginPath();
      ctx.arc(-11 * scoopS, -18 - 8 * scoopS, 21 * scoopS, 0, Math.PI * 2);
      ctx.fill();
      // Strawberry scoop
      ctx.fillStyle = state === 'night' ? '#a67682' : '#f09cb0';
      ctx.beginPath();
      ctx.arc(10 * scoopS, -20 - 12 * scoopS, 20 * scoopS, 0, Math.PI * 2);
      ctx.fill();
      // Cold frost vapor in morning!
      if (state === 'morning') {
        Art.drawSteamPuff(ctx, -6, -42 - ((t * 14) % 16), 16, 0.28);
        Art.drawSteamPuff(ctx, 12, -48 - ((t * 11 + 8) % 16), 13, 0.24);
      }
    }

    // Front glass bowl rim & specular reflection
    ctx.fillStyle = state === 'night' ? 'rgba(180, 205, 240, 0.22)' : 'rgba(235, 248, 255, 0.35)';
    ctx.strokeStyle = state === 'night' ? 'rgba(210, 228, 255, 0.55)' : 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-38, -18);
    ctx.quadraticCurveTo(-34, 4, 0, 4);
    ctx.quadraticCurveTo(34, 4, 38, -18);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.restore();
  }

  // ==================== 5. TERRACOTTA POTTED TULIPS & RED WATERING CAN ====================
  function drawTulip(ctx, e, state, t, poke, surge) {
    Art.drawCastShadow(ctx, e.x - 14, e.y + 38, 36, 10, state);
    Art.drawCastShadow(ctx, e.x + 42, e.y + 38, 32, 9, state);

    ctx.save();
    ctx.translate(e.x, e.y + 36);

    // Classic red garden watering can on the right (tilts gently when poked!)
    ctx.save();
    ctx.translate(42, -16);
    ctx.rotate(-poke * 0.45);
    const canCol = state === 'night' ? '#7a3330' : '#cc4b42';
    ctx.strokeStyle = canCol;
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(16, -4, 14, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
    // Spout
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-14, 4); ctx.lineTo(-36, -18); ctx.stroke();
    ctx.fillStyle = state === 'night' ? '#8c8070' : '#d6c6ad';
    ctx.beginPath(); ctx.ellipse(-38, -20, 6, 9, 0.7, 0, Math.PI * 2); ctx.fill();
    // Can body
    ctx.fillStyle = canCol;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(-18, -18, 34, 36, 6) : ctx.fillRect(-18, -18, 34, 36);
    ctx.fill();
    // Water droplets pouring onto pot when poked!
    if (poke > 0.15) {
      ctx.fillStyle = '#9ad8f5';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(-44 - i * 4, -10 + i * 10, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Terracotta flower pot on the left
    ctx.save();
    ctx.translate(-14, 0);
    const growth = surge ? (0.45 + 0.55 * Math.sin(t * 2.5) * 0.5 + 0.5) : (state === 'morning' ? 0.35 : 1.0);
    const stems = [[-14, -68 * growth, '#d94545'], [2, -80 * growth, '#f0b835'], [16, -62 * growth, '#e0587a']];
    stems.forEach(([sx, sy, col], i) => {
      const sw = Math.sin(t * (surge ? 5 : 2) + i) * (surge ? 8 : 3);
      // Leaf
      ctx.fillStyle = state === 'night' ? '#2c4f32' : '#4f8c46';
      ctx.beginPath();
      ctx.moveTo(sx * 0.4, -34);
      ctx.quadraticCurveTo(sx * 1.4, -34 + sy * 0.4, sx * 0.9 + sw, -34 + sy * 0.65);
      ctx.quadraticCurveTo(sx * 0.2, -34 + sy * 0.3, sx * 0.4, -34);
      ctx.fill();
      // Stem
      ctx.strokeStyle = state === 'night' ? '#365e3b' : '#589c4c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sx * 0.35, -34);
      ctx.quadraticCurveTo(sx * 0.6, -34 + sy * 0.5, sx + sw, -34 + sy);
      ctx.stroke();

      // Real cup-shaped tulip blossom (tight buds in morning, open cup at noon/evening, closed sleeping at night!)
      const fx = sx + sw;
      const fy = -34 + sy;
      const openW = state === 'morning' ? 5 : state === 'night' ? 8 : 13;
      ctx.fillStyle = state === 'night' ? '#6e3a4c' : col;
      ctx.beginPath();
      ctx.moveTo(fx, fy + 4);
      ctx.bezierCurveTo(fx - openW, fy + 2, fx - openW, fy - 18, fx - openW * 0.45, fy - 22);
      ctx.lineTo(fx, fy - 14);
      ctx.lineTo(fx + openW * 0.45, fy - 22);
      ctx.bezierCurveTo(fx + openW, fy - 18, fx + openW, fy + 2, fx, fy + 4);
      ctx.closePath();
      ctx.fill();
    });

    // Pot body & lip
    ctx.fillStyle = state === 'night' ? '#633c2e' : '#bf6a47';
    ctx.beginPath();
    ctx.moveTo(-26, -34); ctx.lineTo(26, -34); ctx.lineTo(19, 4); ctx.lineTo(-19, 4); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = state === 'night' ? '#754837' : '#d17954';
    ctx.fillRect(-30, -42, 60, 10);
    ctx.restore();

    ctx.restore();
  }

  // ==================== 6. STEPPING-STONE PUDDLE & REAL SPARROW ====================
  function drawSparrow(ctx, e, state, t, poke, surge) {
    ctx.save();
    ctx.translate(e.x, e.y + 24);

    // Natural flat garden stepping stone
    ctx.fillStyle = state === 'night' ? '#454a54' : state === 'evening' ? '#9e9286' : '#9ca1a6';
    ctx.beginPath();
    ctx.ellipse(0, 6, 62, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Reflective rain puddle (full in morning -> shrinks by evening -> dry at night)
    if (state !== 'night') {
      const pScale = state === 'morning' ? 1.0 : state === 'noon' ? 0.8 : 0.55;
      ctx.fillStyle =
        state === 'evening' ? 'rgba(245, 178, 102, 0.72)' :
        state === 'morning' ? 'rgba(185, 222, 245, 0.78)' : 'rgba(145, 205, 242, 0.74)';
      ctx.beginPath();
      ctx.ellipse(-6, 5, 44 * pScale, 13 * pScale, 0, 0, Math.PI * 2);
      ctx.fill();
      // Subtle water ripple ring
      const rp = (t * 0.9) % 1;
      ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - rp) * 0.65})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(-6, 5, (10 + rp * 30) * pScale, (3 + rp * 9) * pScale, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (state === 'night') {
      // Soft glowing real Japanese fireflies (hotaru) drifting over the grass at night!
      for (let i = 0; i < 4; i++) {
        const fx = -32 + i * 24 + Math.sin(t * 1.4 + i * 2) * 14;
        const fy = -26 - i * 10 + Math.cos(t * 1.8 + i) * 10;
        const glow = 0.4 + 0.6 * Math.abs(Math.sin(t * 2.2 + i * 1.7));
        const g = ctx.createRadialGradient(fx, fy, 1, fx, fy, 16);
        g.addColorStop(0, `rgba(220, 255, 130, ${glow})`);
        g.addColorStop(1, 'rgba(220, 255, 130, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(fx, fy, 16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f2ffba';
        ctx.beginPath(); ctx.arc(fx, fy, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      // Real Japanese brown tree sparrow (suzume) — hops on poke, flies across during surge!
      const hop = Math.sin(poke * Math.PI) * 32;
      const flyX = surge ? Math.sin(t * 2.2) * 95 : 12;
      const flyY = surge ? -95 + Math.cos(t * 4.4) * 24 : -14 - hop;

      ctx.save();
      ctx.translate(flyX, flyY);
      // Thin dark bird legs when perched
      if (!surge && hop < 4) {
        ctx.strokeStyle = '#5c493b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-4, 10); ctx.lineTo(-5, 20);
        ctx.moveTo(4, 10); ctx.lineTo(5, 20);
        ctx.stroke();
      }
      // Tail feathers
      ctx.fillStyle = '#6b4c35';
      ctx.beginPath();
      ctx.moveTo(14, 0); ctx.lineTo(30, -8); ctx.lineTo(28, 4); ctx.closePath();
      ctx.fill();
      // Plump sparrow body (white belly + warm chestnut-brown back)
      ctx.fillStyle = '#ebe4d8';
      ctx.beginPath(); ctx.ellipse(0, 2, 18, 13, -0.1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8c6244';
      ctx.beginPath(); ctx.ellipse(2, -2, 16, 10, -0.15, Math.PI, 0); ctx.fill();
      // Wing (flaps when poked or soaring in surge!)
      ctx.save();
      ctx.translate(2, -2);
      ctx.rotate(surge || poke > 0.1 ? Math.sin(t * 22) * 0.7 : 0);
      ctx.fillStyle = '#734e34';
      ctx.beginPath(); ctx.ellipse(4, 0, 12, 6.5, 0.1, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      // Chestnut head, white cheek + classic black cheek spot
      ctx.fillStyle = '#7a4932';
      ctx.beginPath(); ctx.arc(-13, -9, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f5f0e6';
      ctx.beginPath(); ctx.ellipse(-12, -5, 6, 4.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#29221e';
      ctx.beginPath(); ctx.arc(-11, -5, 2.2, 0, Math.PI * 2); ctx.fill();
      // Real dark eye & small pointed beak
      ctx.fillStyle = '#14110f';
      ctx.beginPath(); ctx.arc(-17, -10, 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4a3d35';
      ctx.beginPath(); ctx.moveTo(-22, -10); ctx.lineTo(-29, -8); ctx.lineTo(-22, -6); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawEntity(ctx, e, state, t, poke, ev) {
    const effState =
      ev && ev.activeId === 'nightfall' ? (ev.p < 0.45 ? 'evening' : 'night') :
      ev && ev.activeId === 'morning_reset' ? (ev.p < 0.5 ? 'morning' : 'noon') : state;
    const isCalm = !!(ev && ev.activeId);
    switch (e.id) {
      case 'tree':      return drawTree(ctx, e, effState, t, poke, ev);
      case 'cat':       return drawCat(ctx, e, effState, t, poke, false);
      case 'dandelion': return drawDandelion(ctx, e, effState, t, poke, ev);
      case 'icecream':  return drawIceCream(ctx, e, effState, t, poke, false);
      case 'tulip':     return drawTulip(ctx, e, effState, t, poke, false);
      case 'sparrow':   return drawSparrow(ctx, e, effState, t, isCalm ? 0 : poke, false);
    }
  }

  window.TimeLens.Worlds.garden = {
    id: 'garden',
    entities,
    focalEvents,
    drawBackdrop,
    drawEntity
  };
})();

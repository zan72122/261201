(function () {
  'use strict';

  window.TimeLens = window.TimeLens || {};
  window.TimeLens.Worlds = window.TimeLens.Worlds || {};

  const Art = window.TimeLens.Art;

  const entities = [
    { id: 'tree',     x: 185,  y: 470, rx: 118, ry: 185, soundIdx: 0 },
    { id: 'cat',      x: 390,  y: 535, rx: 95,  ry: 105, soundIdx: 1 },
    { id: 'cake',     x: 615,  y: 520, rx: 112, ry: 120, soundIdx: 2 },
    { id: 'bird',     x: 830,  y: 285, rx: 105, ry: 100, soundIdx: 3 },
    { id: 'pond',     x: 865,  y: 575, rx: 115, ry: 85,  soundIdx: 4 },
    { id: 'icecream', x: 1045, y: 510, rx: 88,  ry: 120, soundIdx: 5 }
  ];

  function drawBackdrop(ctx, state, t, W, H, skyPulse) {
    // Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.75);
    if (state === 'past') {
      sky.addColorStop(0, '#ffd6b0');
      sky.addColorStop(0.55, '#ffefc7');
      sky.addColorStop(1, '#fff8e3');
    } else if (state === 'future') {
      sky.addColorStop(0, '#1d2252');
      sky.addColorStop(0.55, '#373e85');
      sky.addColorStop(1, '#6859a8');
    } else if (state === 'silly') {
      sky.addColorStop(0, '#ffb5df');
      sky.addColorStop(0.5, '#d8f7ff');
      sky.addColorStop(1, '#fff3b8');
    } else if (state === 'dream') {
      sky.addColorStop(0, '#2d1c63');
      sky.addColorStop(0.45, '#7345a8');
      sky.addColorStop(0.85, '#e87bbd');
      sky.addColorStop(1, '#ffd0a6');
    } else {
      sky.addColorStop(0, '#9be2ff');
      sky.addColorStop(0.6, '#d9f6ff');
      sky.addColorStop(1, '#fffbe8');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Sky celestial bodies & atmosphere
    if (state === 'present') {
      // Smiling sunny sun
      const sx = 590, sy = 115;
      const sp = 1 + (skyPulse || 0) * 0.18;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(sp, sp);
      ctx.rotate(t * 0.25);
      for (let i = 0; i < 12; i++) {
        ctx.rotate((Math.PI * 2) / 12);
        ctx.fillStyle = '#ffe066';
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(-5, -62, 10, 18, 5) : ctx.fillRect(-5, -62, 10, 18);
        ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = '#ffd447';
      ctx.beginPath();
      ctx.arc(sx, sy, 38 * sp, 0, Math.PI * 2);
      ctx.fill();
      Art.drawCuteFace(ctx, sx, sy + 2, { gap: 11, eyeR: 3.3, t, seed: 11, poke: skyPulse });

      // Drifting clouds
      Art.drawCloud(ctx, ((220 + t * 12) % (W + 160)) - 80, 125, 1.05, '#ffffff');
      Art.drawCloud(ctx, ((960 + t * 8) % (W + 160)) - 80, 105, 0.9, '#ffffff');
    } else if (state === 'past') {
      // Soft rising sunrise & sleepy crescent
      const sx = 590, sy = 240 + Math.sin(t) * 6;
      ctx.fillStyle = 'rgba(255, 198, 125, 0.35)';
      ctx.beginPath();
      ctx.arc(sx, sy, 88, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffbc73';
      ctx.beginPath();
      ctx.arc(sx, sy, 52, 0, Math.PI * 2);
      ctx.fill();
      Art.drawCuteFace(ctx, sx, sy + 3, { gap: 13, eyeR: 3.5, t, seed: 22, mood: 'sleepy' });
      // Pastel dawn clouds
      Art.drawCloud(ctx, 260 + Math.sin(t * 0.4) * 18, 145, 0.95, '#fff4df');
      Art.drawCloud(ctx, 940 - Math.sin(t * 0.35) * 16, 130, 0.85, '#ffe5d1');
    } else if (state === 'future') {
      // Twinkling stars + smiling crescent moon
      for (let i = 0; i < 24; i++) {
        const px = ((i * 157 + 40) % (W - 60)) + 30;
        const py = ((i * 89 + 25) % 290) + 24;
        const tw = 0.55 + 0.45 * Math.sin(t * 2.6 + i * 1.4);
        Art.drawSparkle(ctx, px, py, 3.5 + tw * 4.5, i % 3 === 0 ? '#a8f0ff' : '#fff3a8', t * 0.4 + i);
      }
      // Shooting star periodic
      const st = (t * 0.55) % 3.2;
      if (st < 0.85) {
        const p = st / 0.85;
        const x1 = 1040 - p * 420;
        const y1 = 60 + p * 120;
        const grad = ctx.createLinearGradient(x1, y1, x1 + 80, y1 - 24);
        grad.addColorStop(0, 'rgba(255,250,190,0.95)');
        grad.addColorStop(1, 'rgba(255,250,190,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 + 80, y1 - 24);
        ctx.stroke();
        Art.drawStar(ctx, x1, y1, 8, 3.5, 5, '#fff6a6', t * 5);
      }
      // Crescent moon
      const mx = 590, my = 120;
      ctx.fillStyle = '#ffe97d';
      ctx.beginPath();
      ctx.arc(mx, my, 42, 0.2 * Math.PI, 1.8 * Math.PI);
      ctx.quadraticCurveTo(mx - 10, my, mx + 30, my - 25);
      ctx.fill();
      Art.drawCuteFace(ctx, mx - 12, my + 2, { gap: 8, eyeR: 2.8, t, seed: 33, mood: 'sleepy' });
    } else if (state === 'silly') {
      // Rainbow stripes + upside-down clouds + floating sky fish!
      ctx.save();
      ctx.globalAlpha = 0.25;
      const rCols = ['#ff88b8', '#ffcf6b', '#8cf09a', '#80d8ff', '#c29eff'];
      rCols.forEach((c, idx) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = 22;
        ctx.beginPath();
        ctx.arc(W * 0.5, H * 0.82, 460 - idx * 24, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();
      });
      ctx.restore();
      // Upside-down giggling clouds
      ctx.save();
      ctx.translate(310 + Math.sin(t * 1.2) * 20, 120);
      ctx.scale(1, -1);
      Art.drawCloud(ctx, 0, 0, 0.95, '#fff0fa', '#ff9cd2');
      ctx.restore();
      ctx.save();
      ctx.translate(880 - Math.sin(t * 1.1) * 24, 130);
      ctx.scale(1, -1);
      Art.drawCloud(ctx, 0, 0, 0.88, '#e8fbff', '#7ed4f5');
      ctx.restore();
      // Silly floating polka-dot umbrellas in the sky
      for (let i = 0; i < 3; i++) {
        const ux = ((180 + i * 380 + t * 28) % (W + 100)) - 50;
        const uy = 110 + Math.sin(t * 2 + i * 2) * 22;
        ctx.save();
        ctx.translate(ux, uy);
        ctx.rotate(Math.sin(t * 2.5 + i) * 0.25);
        ctx.fillStyle = ['#ff8ab4', '#ffd866', '#8de0ff'][i];
        ctx.beginPath();
        ctx.arc(0, 0, 22, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#6c4d5b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 22);
        ctx.arc(4, 22, 4, Math.PI, 0, true);
        ctx.stroke();
        ctx.restore();
      }
    } else if (state === 'dream') {
      // Swirling aurora ribbons + smiling ringed planets!
      ctx.save();
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        for (let x = 0; x <= W; x += 40) {
          const y = 135 + i * 48 + Math.sin(x * 0.008 + t * 1.4 + i) * 34;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = ['rgba(128,255,219,0.28)', 'rgba(255,158,224,0.28)', 'rgba(255,232,128,0.26)'][i];
        ctx.lineWidth = 32;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.restore();
      // Smiling Saturn planet
      const px = 590, py = 122 + Math.sin(t * 1.8) * 8;
      ctx.save();
      ctx.translate(px, py);
      ctx.strokeStyle = '#ffe57f';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(0, 2, 58, 16, -0.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ff9ed2';
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.fill();
      Art.drawCuteFace(ctx, 0, 2, { gap: 9, eyeR: 3.1, t, seed: 55, mood: 'starry' });
      ctx.restore();
      for (let i = 0; i < 18; i++) {
        const sx = ((i * 193 + 50) % (W - 80)) + 40;
        const sy = ((i * 97 + 30) % 270) + 25;
        Art.drawStar(ctx, sx, sy, 6 + (i % 3) * 2, 3, 5, i % 2 ? '#ffe978' : '#94f7ff', t + i);
      }
    }

    // Rolling storybook hills
    const hill1 =
      state === 'past' ? '#e7d996' :
      state === 'future' ? '#3a4a82' :
      state === 'silly' ? '#c5f2a0' :
      state === 'dream' ? '#6b4899' :
      '#a8e082';
    const hill2 =
      state === 'past' ? '#d4c97e' :
      state === 'future' ? '#2c3769' :
      state === 'silly' ? '#ffdaef' :
      state === 'dream' ? '#8c53b8' :
      '#89cf67';

    // Back hill
    ctx.fillStyle = hill1;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.62);
    ctx.quadraticCurveTo(W * 0.28, H * 0.49, W * 0.56, H * 0.59);
    ctx.quadraticCurveTo(W * 0.82, H * 0.67, W, H * 0.54);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Front lawn
    ctx.fillStyle = hill2;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.67);
    ctx.quadraticCurveTo(W * 0.35, H * 0.60, W * 0.68, H * 0.67);
    ctx.quadraticCurveTo(W * 0.88, H * 0.71, W, H * 0.64);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Little decorative meadow dots / glowing mushrooms / star-flowers
    for (let i = 0; i < 11; i++) {
      const fx = 70 + i * 106;
      const fy = H * 0.72 + Math.sin(i * 2.1) * 32;
      if (state === 'future' || state === 'dream') {
        Art.drawSparkle(ctx, fx, fy, 6, state === 'dream' ? '#ffe885' : '#8bf7ff', t + i);
      } else if (state === 'past') {
        ctx.fillStyle = '#fff5cf';
        ctx.beginPath();
        ctx.arc(fx, fy, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = i % 2 === 0 ? '#fff5a6' : '#ffb8d0';
        ctx.beginPath();
        ctx.arc(fx, fy, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // ==================== ENTITY 1: TREE ====================
  function drawTree(ctx, e, state, t, poke, look, isTriple) {
    const bounce = Math.sin(poke * Math.PI) * 18;
    const sqX = 1 + Math.sin(poke * Math.PI * 2) * 0.1;
    const sqY = 1 - Math.sin(poke * Math.PI * 2) * 0.08;

    ctx.save();
    ctx.translate(e.x, e.y + 80);
    ctx.scale(sqX, sqY);
    ctx.translate(0, -bounce);

    if (state === 'past') {
      // Cute soil mound + tiny giggling baby sprout wearing a petal hat!
      ctx.fillStyle = '#9e704f';
      ctx.beginPath();
      ctx.ellipse(0, 12, 64, 20, 0, Math.PI, 0);
      ctx.fill();
      const sway = Math.sin(t * 3.2) * 0.14;
      ctx.save();
      ctx.rotate(sway);
      ctx.strokeStyle = '#6ec255';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.quadraticCurveTo(6, -34, 0, -64);
      ctx.stroke();
      // Two chubby baby leaves
      ctx.fillStyle = '#8be067';
      ctx.strokeStyle = '#4f8f3b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(-26, -68, 28, 16, -0.4, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(26, -68, 28, 16, 0.4, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Cute bulb face
      ctx.fillStyle = '#c4f285';
      ctx.beginPath();
      ctx.arc(0, -34, 24, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      Art.drawCuteFace(ctx, 0, -34, { gap: 8, eyeR: 3.2, t, seed: 1, poke, lookTarget: look, worldPos: e });
      ctx.restore();
    } else if (state === 'future') {
      // Glowing nocturnal crystal-lantern tree with hanging moon-fruits
      ctx.fillStyle = '#47437a';
      ctx.strokeStyle = '#2a2654';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-26, 12);
      ctx.quadraticCurveTo(-18, -75, -12, -165);
      ctx.lineTo(14, -165);
      ctx.quadraticCurveTo(18, -75, 28, 12);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Glowing canopy clouds
      const canopy = [
        [-48, -175, 48, '#5362b8'],
        [46, -170, 46, '#4c59ad'],
        [0, -218, 62, '#6476d4'],
        [-10, -155, 52, '#5a6ac4']
      ];
      canopy.forEach(([cx, cy, r, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      });
      // Hanging glowing lanterns
      [-55, 0, 56].forEach((lx, i) => {
        const sw = Math.sin(t * 2 + i * 1.4) * 6;
        const ly = -125 + (i === 1 ? -22 : 6);
        ctx.strokeStyle = '#a8e6ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(lx, ly - 32);
        ctx.lineTo(lx + sw, ly);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 238, 145, 0.32)';
        ctx.beginPath();
        ctx.arc(lx + sw, ly + 8, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff08a';
        ctx.beginPath();
        ctx.arc(lx + sw, ly + 8, 11, 0, Math.PI * 2);
        ctx.fill();
      });
      Art.drawCuteFace(ctx, 0, -195, { gap: 15, eyeR: 4, t, seed: 2, poke, color: '#fff8d6', lookTarget: look, worldPos: e });
    } else if (state === 'silly') {
      // Upside-down floating cloud-tree! Canopy on bottom, roots waving in the air!
      const bob = Math.sin(t * 2.8) * 14;
      ctx.translate(0, -110 + bob);
      // Roots wiggling up like silly hair
      ctx.strokeStyle = '#b57b52';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 8, -45);
        ctx.quadraticCurveTo(i * 18 + Math.sin(t * 5 + i) * 10, -82, i * 24, -108);
        ctx.stroke();
      }
      // Trunk
      ctx.fillStyle = '#c4895c';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-20, -52, 40, 88, 14) : ctx.fillRect(-20, -52, 40, 88);
      ctx.fill();
      // Pink cotton-candy canopy underneath
      ctx.fillStyle = '#ff9ed2';
      [[-42, 46, 38], [42, 46, 38], [0, 62, 48]].forEach(([cx, cy, r]) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      });
      // Upside-down goofy face
      ctx.save();
      ctx.translate(0, 52);
      ctx.scale(1, -1);
      Art.drawCuteFace(ctx, 0, 0, { gap: 14, eyeR: 4.2, t, seed: 3, mood: 'silly', poke });
      ctx.restore();
    } else if (state === 'dream') {
      // Musical Rainbow Candy-Chime Tree!
      ctx.fillStyle = '#f2a2d6';
      ctx.strokeStyle = '#733e70';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-24, 10);
      ctx.quadraticCurveTo(-14, -80, -10, -165);
      ctx.lineTo(12, -165);
      ctx.quadraticCurveTo(16, -80, 26, 10);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      const cols = ['#ff8ec7', '#ffe26a', '#7ff0d6', '#9fb8ff'];
      [[-50, -172, 46], [50, -168, 45], [0, -218, 58], [0, -155, 48]].forEach(([cx, cy, r], i) => {
        ctx.fillStyle = cols[i];
        ctx.beginPath();
        ctx.arc(cx, cy + Math.sin(t * 3 + i) * 4, r, 0, Math.PI * 2);
        ctx.fill();
      });
      Art.drawNote(ctx, -68, -110 + Math.sin(t * 3) * 10, 18, '#ffe866');
      Art.drawNote(ctx, 64, -120 + Math.cos(t * 3) * 10, 18, '#8bf7ff');
      Art.drawCuteFace(ctx, 0, -196, { gap: 15, eyeR: 4.2, t, seed: 4, mood: 'starry', poke });
      if (isTriple) Art.drawPartyHat(ctx, 0, -275, 1.2, t);
    } else {
      // Present: Lush blossom tree with wooden swing!
      ctx.fillStyle = '#a96f48';
      ctx.strokeStyle = '#6b432a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-28, 12);
      ctx.quadraticCurveTo(-16, -75, -14, -165);
      ctx.lineTo(14, -165);
      ctx.quadraticCurveTo(16, -75, 30, 12);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Branch for swing
      ctx.beginPath();
      ctx.moveTo(10, -135);
      ctx.quadraticCurveTo(55, -142, 82, -126);
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#a96f48';
      ctx.lineCap = 'round';
      ctx.stroke();
      // Little swing
      const sw = Math.sin(t * 2.2 + poke * 6) * 0.22;
      ctx.save();
      ctx.translate(64, -130);
      ctx.rotate(sw);
      ctx.strokeStyle = '#d9b07c';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-12, 0); ctx.lineTo(-12, 72);
      ctx.moveTo(12, 0); ctx.lineTo(12, 72);
      ctx.stroke();
      ctx.fillStyle = '#e08b55';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-20, 70, 40, 10, 4) : ctx.fillRect(-20, 70, 40, 10);
      ctx.fill();
      ctx.restore();
      // Leaf canopy
      const puffs = [[-52, -172, 48], [48, -174, 46], [0, -218, 60], [-8, -155, 48]];
      ctx.fillStyle = '#7bd164';
      puffs.forEach(([cx, cy, r]) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      });
      // Pink blossoms
      [[-45, -192], [28, -225], [52, -162], [-22, -148], [14, -182]].forEach(([bx, by]) => {
        ctx.fillStyle = '#ffb5cc';
        ctx.beginPath();
        ctx.arc(bx, by, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff18c';
        ctx.beginPath();
        ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
        ctx.fill();
      });
      Art.drawCuteFace(ctx, -2, -196, { gap: 14, eyeR: 3.8, t, seed: 5, poke, lookTarget: look, worldPos: e });
    }

    ctx.restore();
  }

  // ==================== ENTITY 2: CAT ====================
  function drawCat(ctx, e, state, t, poke, look, isTriple) {
    const hop = Math.sin(poke * Math.PI) * 26;
    const stretchX = 1 + Math.sin(poke * Math.PI * 2) * 0.12;
    const stretchY = 1 - Math.sin(poke * Math.PI * 2) * 0.1;

    ctx.save();
    ctx.translate(e.x, e.y - hop);
    ctx.scale(stretchX, stretchY);

    if (state === 'past') {
      // Teeny baby kitten peeking out of a cozy polka-dot teacup!
      // Kitten head popping up
      const peek = Math.sin(t * 3.5) * 4;
      ctx.save();
      ctx.translate(0, -18 + peek);
      // Tiny ears
      ctx.fillStyle = '#ffd08a';
      ctx.strokeStyle = '#7a4d2e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-22, -12); ctx.lineTo(-28, -36); ctx.lineTo(-6, -24); ctx.closePath();
      ctx.moveTo(22, -12); ctx.lineTo(28, -36); ctx.lineTo(6, -24); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Round baby head
      ctx.beginPath();
      ctx.arc(0, -6, 28, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      Art.drawCuteFace(ctx, 0, -6, { gap: 9.5, eyeR: 3.8, t, seed: 10, mood: 'cat', poke, lookTarget: look, worldPos: e });
      ctx.restore();

      // Teacup
      ctx.strokeStyle = '#d47c99';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(36, 12, 16, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      ctx.fillStyle = '#fff5f8';
      ctx.strokeStyle = '#d47c99';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-38, -8);
      ctx.lineTo(38, -8);
      ctx.quadraticCurveTo(36, 42, 0, 42);
      ctx.quadraticCurveTo(-36, 42, -38, -8);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Dots on teacup
      ctx.fillStyle = '#ff9ebb';
      [[-18, 12], [0, 20], [18, 12]].forEach(([dx, dy]) => {
        ctx.beginPath(); ctx.arc(dx, dy, 5, 0, Math.PI * 2); ctx.fill();
      });
    } else if (state === 'future') {
      // Majestic floating Starry Wizard-Cat with golden crown, cape & orbiting yarn-planet!
      const flt = Math.sin(t * 2.2) * 10;
      ctx.translate(0, -18 + flt);
      // Floating velvet cushion underneath
      ctx.fillStyle = '#6c5ce7';
      ctx.strokeStyle = '#ffd54f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 56, 52, 16, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Starry wizard cloak
      ctx.fillStyle = '#3f3d9e';
      ctx.beginPath();
      ctx.moveTo(-42, 46);
      ctx.quadraticCurveTo(-36, -6, 0, -14);
      ctx.quadraticCurveTo(36, -6, 42, 46);
      ctx.closePath();
      ctx.fill();
      Art.drawStar(ctx, -16, 20, 6, 2.5, 5, '#ffe875', t);
      Art.drawStar(ctx, 18, 28, 5, 2, 5, '#8ef5ff', -t);
      // Cat head
      ctx.fillStyle = '#e5dbff';
      ctx.strokeStyle = '#4e4280';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-28, -26); ctx.lineTo(-36, -54); ctx.lineTo(-10, -40); ctx.closePath();
      ctx.moveTo(28, -26); ctx.lineTo(36, -54); ctx.lineTo(10, -40); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -22, 36, 31, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Fluffy wizard beard
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-18, -4);
      ctx.quadraticCurveTo(0, 26, 18, -4);
      ctx.closePath();
      ctx.fill();
      Art.drawCrown(ctx, 0, -58, 0.92);
      Art.drawCuteFace(ctx, 0, -24, { gap: 12, eyeR: 3.8, t, seed: 12, mood: 'cat', poke, lookTarget: look, worldPos: e });
      // Orbiting magic yarn orb
      const ox = Math.cos(t * 2.4) * 60;
      const oy = -10 + Math.sin(t * 2.4) * 18;
      ctx.fillStyle = '#ff85c0';
      ctx.beginPath();
      ctx.arc(ox, oy, 12, 0, Math.PI * 2);
      ctx.fill();
      Art.drawSparkle(ctx, ox, oy, 7, '#fff7cc', t * 3);
    } else if (state === 'silly') {
      // Upside-down stretchy accordion-cat floating from a balloon!
      const bob = Math.sin(t * 3.4) * 14;
      ctx.translate(0, -16 + bob);
      // Balloon tied to tail
      ctx.strokeStyle = '#6b4d5a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -25);
      ctx.lineTo(0, -78);
      ctx.stroke();
      ctx.fillStyle = '#7ce8ff';
      ctx.beginPath();
      ctx.ellipse(0, -96, 22, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      // Stretchy wobbly body
      ctx.fillStyle = '#ffbe76';
      ctx.strokeStyle = '#7a4d2e';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 28 + Math.sin(t * 6) * 5, 42, Math.sin(t * 3) * 0.15, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Stripes
      ctx.strokeStyle = '#e08941';
      ctx.lineWidth = 4;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(-22, i * 12);
        ctx.lineTo(22, i * 12);
        ctx.stroke();
      }
      // Upside-down head at the bottom!
      ctx.save();
      ctx.translate(0, 36);
      ctx.scale(1, -1);
      ctx.fillStyle = '#ffbe76';
      ctx.strokeStyle = '#7a4d2e';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-20, -14); ctx.lineTo(-26, -38); ctx.lineTo(-5, -24); ctx.closePath();
      ctx.moveTo(20, -14); ctx.lineTo(26, -38); ctx.lineTo(5, -24); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -6, 26, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      Art.drawCuteFace(ctx, 0, -6, { gap: 9.5, eyeR: 3.6, t, seed: 13, mood: 'silly', poke });
      ctx.restore();
    } else if (state === 'dream') {
      // Rainbow Disco Piano-Cat riding a glowing star!
      const bob = Math.sin(t * 4) * 10;
      ctx.translate(0, -12 + bob);
      // Mini rainbow piano keys below
      const kCols = ['#ff85b3', '#ffcf6b', '#8cf09a', '#80d8ff', '#c29eff'];
      kCols.forEach((c, i) => {
        const ky = 28 + Math.sin(t * 8 + i) * 4;
        ctx.fillStyle = c;
        ctx.strokeStyle = '#5c3b66';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(-50 + i * 20, ky, 19, 26, 5) : ctx.fillRect(-50 + i * 20, ky, 19, 26);
        ctx.fill(); ctx.stroke();
      });
      // Rainbow Cat
      const grad = ctx.createLinearGradient(-35, -40, 35, 25);
      grad.addColorStop(0, '#ff9cd2');
      grad.addColorStop(0.5, '#ffe680');
      grad.addColorStop(1, '#8cf5ff');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#613c6e';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-26, -24); ctx.lineTo(-34, -52); ctx.lineTo(-8, -36); ctx.closePath();
      ctx.moveTo(26, -24); ctx.lineTo(34, -52); ctx.lineTo(8, -36); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -10, 36, 32, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      Art.drawCuteFace(ctx, 0, -14, { gap: 12, eyeR: 4, t, seed: 14, mood: 'starry', poke });
      Art.drawNote(ctx, 50, -32 + Math.sin(t * 5) * 8, 16, '#ffe666');
      if (isTriple) Art.drawPartyHat(ctx, 0, -56, 1.0, t);
    } else {
      // Present: Plump cheerful orange striped cat purring!
      // Wagging tail
      ctx.strokeStyle = '#f5a958';
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(32, 24);
      ctx.quadraticCurveTo(64, 14 + Math.sin(t * 3.5) * 14, 58, -16 + Math.sin(t * 3.5) * 10);
      ctx.stroke();
      // Plump body
      ctx.fillStyle = '#ffbe73';
      ctx.strokeStyle = '#7a4d2e';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 14, 42, 34, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Tummy patch
      ctx.fillStyle = '#fff2d9';
      ctx.beginPath();
      ctx.ellipse(0, 20, 22, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      // Head + ears
      ctx.fillStyle = '#ffbe73';
      ctx.beginPath();
      ctx.moveTo(-28, -26); ctx.lineTo(-34, -52); ctx.lineTo(-10, -38); ctx.closePath();
      ctx.moveTo(28, -26); ctx.lineTo(34, -52); ctx.lineTo(10, -38); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -20, 34, 28, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Forehead stripes
      ctx.strokeStyle = '#d9843b';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      [-8, 0, 8].forEach((sx) => {
        ctx.beginPath();
        ctx.moveTo(sx, -46);
        ctx.lineTo(sx, -36);
        ctx.stroke();
      });
      Art.drawCuteFace(ctx, 0, -20, { gap: 11.5, eyeR: 3.7, t, seed: 15, mood: 'cat', poke, lookTarget: look, worldPos: e });
      // Cute paws
      ctx.fillStyle = '#fff2d9';
      ctx.strokeStyle = '#7a4d2e';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(-16, 44, 12, 8, 0, 0, Math.PI * 2);
      ctx.ellipse(16, 44, 12, 8, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }

    ctx.restore();
  }

  // ==================== ENTITY 3: CAKE & TEA TABLE ====================
  function drawCake(ctx, e, state, t, poke, look, isTriple) {
    const hop = Math.sin(poke * Math.PI) * 20;
    ctx.save();
    ctx.translate(e.x, e.y);

    // Table surface (present in all except silly where it floats!)
    if (state !== 'silly') {
      ctx.fillStyle = state === 'future' ? '#49458c' : state === 'dream' ? '#9e5cc7' : '#fff5e4';
      ctx.strokeStyle = state === 'future' ? '#9ea8ff' : '#d69c72';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 56, 86, 22, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Tablecloth scallop
      ctx.fillStyle = state === 'future' ? '#6662b8' : state === 'dream' ? '#ff9ed2' : '#ffc8d9';
      ctx.beginPath();
      ctx.ellipse(0, 62, 74, 14, 0, 0, Math.PI);
      ctx.fill();
    }

    ctx.translate(0, -hop);

    if (state === 'past') {
      // Mixing bowl + happy bouncing flour puff + dancing whisk & cute egg!
      ctx.fillStyle = '#8ad6eb';
      ctx.strokeStyle = '#437d94';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 12, 46, 0, Math.PI);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Bouncing flour cloud
      const fy = -10 + Math.sin(t * 4.5) * 7;
      Art.drawCloud(ctx, 0, fy, 0.85, '#fffdf7', '#e6d7c3');
      Art.drawCuteFace(ctx, 0, fy + 2, { gap: 11, eyeR: 3.3, t, seed: 20, poke, lookTarget: look, worldPos: e });
      // Dancing whisk on right
      ctx.save();
      ctx.translate(42, -20);
      ctx.rotate(Math.sin(t * 6) * 0.35);
      ctx.strokeStyle = '#c48358';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -34); ctx.lineTo(0, -4);
      ctx.stroke();
      ctx.strokeStyle = '#9eaab8';
      ctx.lineWidth = 2.5;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.ellipse(i * 4, 12, 7, 16, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (state === 'future') {
      // Towering 5-tier royal festival cake with glowing dancing candles!
      const tiers = [
        [56, 26, '#ffb5d5'],
        [44, 24, '#ffe699'],
        [34, 22, '#a8f0ff'],
        [24, 20, '#d5b8ff']
      ];
      let cy = 48;
      tiers.forEach(([w, h, col], i) => {
        const wob = Math.sin(t * 3 + i * 0.8) * 3;
        ctx.fillStyle = col;
        ctx.strokeStyle = '#4c3a75';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(-w + wob, cy - h, w * 2, h, 8) : ctx.fillRect(-w + wob, cy - h, w * 2, h);
        ctx.fill(); ctx.stroke();
        cy -= h;
      });
      // Dancing sparkler candles
      [-14, 0, 14].forEach((cx, i) => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 3, cy - 22, 6, 22);
        const fl = 1 + Math.sin(t * 10 + i) * 0.2;
        ctx.fillStyle = '#ffe55c';
        ctx.beginPath();
        ctx.ellipse(cx, cy - 28, 5 * fl, 9 * fl, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      Art.drawCuteFace(ctx, 0, 26, { gap: 13, eyeR: 3.5, t, seed: 22, poke, lookTarget: look, worldPos: e });
    } else if (state === 'silly') {
      // Upside-down teacup pouring tea UPWARDS into a floating teapot!
      const bob = Math.sin(t * 3) * 10;
      // Floating teapot at top
      ctx.save();
      ctx.translate(-12, -55 + bob);
      ctx.rotate(-0.25 + Math.sin(t * 2.5) * 0.1);
      ctx.fillStyle = '#ff94b8';
      ctx.strokeStyle = '#733850';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Spout
      ctx.beginPath();
      ctx.moveTo(26, -6); ctx.lineTo(48, -22); ctx.lineTo(44, 4); ctx.closePath();
      ctx.fill(); ctx.stroke();
      Art.drawCuteFace(ctx, -2, 0, { gap: 9, eyeR: 3.2, t, seed: 23, mood: 'silly', poke });
      ctx.restore();
      // Tea stream flowing UPWARD with rising drops!
      ctx.strokeStyle = '#ffcf5c';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(20, 42);
      ctx.quadraticCurveTo(36, 0, 28, -56 + bob);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const p = ((t * 1.4 + i * 0.25) % 1);
        ctx.fillStyle = '#ffe885';
        ctx.beginPath();
        ctx.arc(24 + Math.sin(p * 6) * 6, 40 - p * 92, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Upside-down teacup at bottom
      ctx.fillStyle = '#9be8ff';
      ctx.strokeStyle = '#3c718a';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(16, 48, 28, Math.PI, 0);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (state === 'dream') {
      // Spinning Cupcake Carousel!
      // Canopy roof
      ctx.fillStyle = '#ff85c0';
      ctx.strokeStyle = '#63345e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-64, -48);
      ctx.lineTo(0, -96);
      ctx.lineTo(64, -48);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ffe866';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, -48); ctx.lineTo(0, 48);
      ctx.stroke();
      // 3 orbiting mini cupcakes
      for (let i = 0; i < 3; i++) {
        const ang = t * 2 + (i * Math.PI * 2) / 3;
        const cx = Math.cos(ang) * 48;
        const cy = 6 + Math.sin(ang * 2) * 14;
        ctx.fillStyle = ['#ffd166', '#8cf0ff', '#ffb5e8'][i];
        ctx.beginPath();
        ctx.arc(cx, cy - 8, 16, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#ffe2b8';
        ctx.fillRect(cx - 12, cy - 8, 24, 16);
        ctx.fillStyle = '#ff5c8a';
        ctx.beginPath();
        ctx.arc(cx, cy - 24, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      Art.drawCuteFace(ctx, 0, -64, { gap: 10, eyeR: 3.2, t, seed: 24, mood: 'starry', poke });
      if (isTriple) Art.drawPartyHat(ctx, 0, -112, 1.0, t);
    } else {
      // Present: Delicious Strawberry Shortcake!
      ctx.fillStyle = '#fff5e0';
      ctx.strokeStyle = '#b37452';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-52, -16, 104, 64, 14) : ctx.fillRect(-52, -16, 104, 64);
      ctx.fill(); ctx.stroke();
      // Pink cream band
      ctx.fillStyle = '#ffadc6';
      ctx.fillRect(-50, 12, 100, 14);
      // Whipped frosting drips
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-52, -16);
      for (let i = 0; i < 5; i++) {
        ctx.quadraticCurveTo(-42 + i * 21, -2, -31 + i * 21, -16);
      }
      ctx.lineTo(52, -16);
      ctx.closePath();
      ctx.fill();
      // Big smiling strawberries on top
      [-28, 0, 28].forEach((sx, i) => {
        ctx.fillStyle = '#ff5978';
        ctx.beginPath();
        ctx.ellipse(sx, -28 - (i === 1 ? 6 : 0), 12, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6cc752';
        ctx.beginPath();
        ctx.ellipse(sx, -41 - (i === 1 ? 6 : 0), 9, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      Art.drawCuteFace(ctx, 0, 20, { gap: 14, eyeR: 3.8, t, seed: 25, poke, lookTarget: look, worldPos: e });
    }

    ctx.restore();
  }

  // ==================== ENTITY 4: BIRD / EGG ====================
  function drawBird(ctx, e, state, t, poke, look, isTriple) {
    const hop = Math.sin(poke * Math.PI) * 24;
    ctx.save();
    ctx.translate(e.x, e.y - hop);

    if (state === 'past') {
      // Cozy nest + wiggling polka-dot egg!
      ctx.fillStyle = '#c98e55';
      ctx.strokeStyle = '#7d502b';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 32, 54, 20, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Wiggling egg
      ctx.save();
      ctx.rotate(Math.sin(t * 5 + poke * 12) * (0.14 + poke * 0.2));
      ctx.fillStyle = '#fff9eb';
      ctx.strokeStyle = '#c4986c';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, -4, 30, 40, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Pastel polka dots
      ctx.fillStyle = '#ff9ec2';
      ctx.beginPath(); ctx.arc(-12, -16, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8ce0ff';
      ctx.beginPath(); ctx.arc(14, -4, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe066';
      ctx.beginPath(); ctx.arc(-8, 12, 6, 0, Math.PI * 2); ctx.fill();
      Art.drawCuteFace(ctx, 0, -4, { gap: 9, eyeR: 3.1, t, seed: 30, poke, lookTarget: look, worldPos: e });
      ctx.restore();
    } else if (state === 'future') {
      // Giant fluffy Rainbow Cloud-Phoenix with trailing star-feathers!
      const fl = Math.sin(t * 3.5) * 12;
      ctx.translate(0, fl);
      // Giant glowing wings
      const flap = Math.sin(t * 5.5 + poke * 10) * 0.35;
      [-1, 1].forEach((dir) => {
        ctx.save();
        ctx.scale(dir, 1);
        ctx.rotate(flap);
        const wg = ctx.createLinearGradient(0, -20, 88, 10);
        wg.addColorStop(0, '#fff5a6');
        wg.addColorStop(0.5, '#ff9cd2');
        wg.addColorStop(1, '#8cf5ff');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.ellipse(46, -8, 46, 22, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      // Cloud body
      Art.drawCloud(ctx, 0, 2, 1.05, '#fffdf7', '#b5a8ff');
      // Golden crest + beak
      Art.drawCrown(ctx, 0, -34, 0.72);
      ctx.fillStyle = '#ffb84d';
      ctx.beginPath();
      ctx.moveTo(-6, 4); ctx.lineTo(6, 4); ctx.lineTo(0, 14); ctx.closePath();
      ctx.fill();
      Art.drawCuteFace(ctx, 0, -4, { gap: 12, eyeR: 3.6, t, seed: 32, poke, lookTarget: look, worldPos: e });
      Art.drawSparkle(ctx, -64, 24, 9, '#ffe875', t * 3);
      Art.drawSparkle(ctx, 64, 18, 8, '#8ef5ff', -t * 3);
    } else if (state === 'silly') {
      // Goofy bird wearing its nest upside-down as a hat, looping backwards!
      const lx = Math.sin(t * 2.4) * 26;
      const ly = Math.cos(t * 4.8) * 14;
      ctx.translate(lx, ly);
      ctx.fillStyle = '#7cd9ff';
      ctx.strokeStyle = '#3b6c8c';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 8, 30, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Flapping silly wings
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.ellipse(-34, 4, 16, 9, Math.sin(t * 14) * 0.6, 0, Math.PI * 2);
      ctx.ellipse(34, 4, 16, 9, -Math.sin(t * 14) * 0.6, 0, Math.PI * 2);
      ctx.fill();
      // Nest worn as a silly hat!
      ctx.fillStyle = '#c98e55';
      ctx.strokeStyle = '#7d502b';
      ctx.beginPath();
      ctx.arc(0, -16, 32, Math.PI, 0);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      Art.drawCuteFace(ctx, 0, 10, { gap: 10, eyeR: 3.5, t, seed: 33, mood: 'silly', poke });
    } else if (state === 'dream') {
      // Sparkling Origami Star-Bird dropping musical chime notes!
      ctx.translate(0, Math.sin(t * 3.5) * 10);
      ctx.fillStyle = '#ffe975';
      ctx.strokeStyle = '#8b5cc4';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      // Origami wings
      const fl = Math.sin(t * 6) * 16;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(-68, -28 + fl); ctx.lineTo(-22, 18); ctx.closePath();
      ctx.moveTo(0, 0); ctx.lineTo(68, -28 + fl); ctx.lineTo(22, 18); ctx.closePath();
      ctx.fillStyle = '#9cf5ff';
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffb5e8';
      ctx.beginPath();
      ctx.moveTo(0, -34); ctx.lineTo(28, 12); ctx.lineTo(0, 34); ctx.lineTo(-28, 12); ctx.closePath();
      ctx.fill(); ctx.stroke();
      Art.drawCuteFace(ctx, 0, 2, { gap: 10, eyeR: 3.4, t, seed: 34, mood: 'starry', poke });
      Art.drawNote(ctx, -44, 34 + Math.sin(t * 4) * 8, 15, '#ffe866');
      if (isTriple) Art.drawPartyHat(ctx, 0, -44, 0.9, t);
    } else {
      // Present: Cheerful singing bluebird on a little leafy branch!
      ctx.strokeStyle = '#9e6a44';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-64, 34);
      ctx.quadraticCurveTo(0, 24, 68, 36);
      ctx.stroke();
      // Round bluebird
      ctx.fillStyle = '#6ec6ff';
      ctx.strokeStyle = '#366894';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 34, 30, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Soft cream belly
      ctx.fillStyle = '#fff9e6';
      ctx.beginPath();
      ctx.ellipse(0, 10, 22, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      // Wings
      const fl = Math.sin(t * 4 + poke * 14) * 0.25;
      ctx.fillStyle = '#4eaef0';
      ctx.save();
      ctx.translate(-30, 0); ctx.rotate(fl);
      ctx.beginPath(); ctx.ellipse(-6, 4, 14, 9, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(30, 0); ctx.rotate(-fl);
      ctx.beginPath(); ctx.ellipse(6, 4, 14, 9, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      // Beak
      ctx.fillStyle = '#ffb84d';
      ctx.beginPath();
      ctx.moveTo(-6, -2); ctx.lineTo(6, -2); ctx.lineTo(0, 9); ctx.closePath();
      ctx.fill();
      Art.drawCuteFace(ctx, 0, -8, { gap: 11, eyeR: 3.5, t, seed: 35, poke, mouthY: 16, lookTarget: look, worldPos: e });
      if (poke > 0.05) {
        Art.drawNote(ctx, 36, -34 - (1 - poke) * 18, 16, '#ff7eb6');
      }
    }

    ctx.restore();
  }

  // ==================== ENTITY 5: POND & BOAT ====================
  function drawPond(ctx, e, state, t, poke, look, isTriple) {
    const hop = Math.sin(poke * Math.PI) * 16;
    ctx.save();
    ctx.translate(e.x, e.y);

    if (state === 'past') {
      // Tiny puddle + flat unfolded origami paper square + smiling raindrops!
      ctx.fillStyle = '#bceeff';
      ctx.beginPath();
      ctx.ellipse(0, 22, 74, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      // Unfolded origami paper gently fluttering
      ctx.save();
      ctx.translate(0, -10 - hop + Math.sin(t * 2.5) * 6);
      ctx.rotate(Math.sin(t * 2) * 0.14);
      ctx.fillStyle = '#fff5c4';
      ctx.strokeStyle = '#e0a24a';
      ctx.lineWidth = 3;
      ctx.fillRect(-34, -34, 68, 68);
      ctx.strokeRect(-34, -34, 68, 68);
      // Fold crease lines
      ctx.strokeStyle = 'rgba(224, 162, 74, 0.45)';
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(-34, -34); ctx.lineTo(34, 34);
      ctx.moveTo(34, -34); ctx.lineTo(-34, 34);
      ctx.stroke();
      ctx.setLineDash([]);
      Art.drawCuteFace(ctx, 0, 0, { gap: 12, eyeR: 3.4, t, seed: 40, poke, lookTarget: look, worldPos: e });
      ctx.restore();
    } else if (state === 'future') {
      // Glowing nocturnal starry pond + whimsical candy submarine!
      ctx.fillStyle = '#2d4587';
      ctx.strokeStyle = '#7ce8ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 22, 92, 32, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Candy submarine
      const bob = Math.sin(t * 2.6) * 6 - hop;
      ctx.save();
      ctx.translate(0, -4 + bob);
      // Periscope
      ctx.strokeStyle = '#ffd54f';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -24); ctx.lineTo(0, -52); ctx.lineTo(16, -52);
      ctx.stroke();
      // Hull
      ctx.fillStyle = '#ffcf5c';
      ctx.strokeStyle = '#8c5a2b';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 56, 28, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Glowing portholes
      [-24, 0, 24].forEach((px) => {
        ctx.fillStyle = '#8ef5ff';
        ctx.strokeStyle = '#4b6ca6';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(px, -2, 10, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      });
      Art.drawCuteFace(ctx, 0, -2, { gap: 4.5, eyeR: 2.2, t, seed: 42, poke, cheeks: false });
      ctx.restore();
    } else if (state === 'silly') {
      // Floating jelly-cube pond hovering in mid-air with the boat sailing upside-down underneath!
      const bob = Math.sin(t * 3) * 10 - hop;
      ctx.save();
      ctx.translate(0, -26 + bob);
      // Floating translucent water cube
      ctx.fillStyle = 'rgba(110, 218, 255, 0.72)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-58, -32, 116, 62, 18) : ctx.fillRect(-58, -32, 116, 62);
      ctx.fill(); ctx.stroke();
      // Upside-down boat underneath
      ctx.save();
      ctx.translate(0, 46);
      ctx.scale(1, -1);
      ctx.fillStyle = '#fff5d6';
      ctx.strokeStyle = '#b37a4c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-42, 0); ctx.lineTo(42, 0); ctx.lineTo(28, 20); ctx.lineTo(-28, 20); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -26); ctx.lineTo(24, 0); ctx.lineTo(-24, 0); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
      Art.drawCuteFace(ctx, 0, -2, { gap: 15, eyeR: 3.8, t, seed: 43, mood: 'silly', poke });
      ctx.restore();
    } else if (state === 'dream') {
      // Galaxy pool with a giant glowing rubber-ducky planet!
      ctx.fillStyle = '#4e3594';
      ctx.strokeStyle = '#ff9ed2';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 24, 92, 32, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Glowing rubber ducky!
      ctx.save();
      ctx.translate(0, -6 - hop + Math.sin(t * 3.5) * 6);
      ctx.fillStyle = '#ffe75c';
      ctx.strokeStyle = '#a87020';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(4, 12, 36, 22, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.arc(-18, -12, 22, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Orange bill
      ctx.fillStyle = '#ff8c42';
      ctx.beginPath();
      ctx.ellipse(-38, -10, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      Art.drawCuteFace(ctx, -18, -14, { gap: 7, eyeR: 3, t, seed: 44, mood: 'starry', poke });
      if (isTriple) Art.drawPartyHat(ctx, -18, -42, 0.85, t);
      ctx.restore();
    } else {
      // Present: Blue pond with origami paper boat & cute smiling lilypad!
      ctx.fillStyle = '#7ad4f5';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 22, 92, 32, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Lilypad
      ctx.fillStyle = '#75cf63';
      ctx.beginPath();
      ctx.arc(48, 24, 20, 0.25, Math.PI * 1.9);
      ctx.lineTo(48, 24);
      ctx.closePath();
      ctx.fill();
      // Paper boat bobbing
      const bob = Math.sin(t * 2.5) * 5 - hop;
      ctx.save();
      ctx.translate(-12, 4 + bob);
      ctx.rotate(Math.sin(t * 2.2) * 0.08);
      ctx.fillStyle = '#fffdf7';
      ctx.strokeStyle = '#6c8ea8';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-46, 0); ctx.lineTo(46, 0); ctx.lineTo(30, 22); ctx.lineTo(-30, 22); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffefad';
      ctx.beginPath();
      ctx.moveTo(0, -34); ctx.lineTo(26, 0); ctx.lineTo(-26, 0); ctx.closePath();
      ctx.fill(); ctx.stroke();
      Art.drawCuteFace(ctx, 0, 10, { gap: 10, eyeR: 2.8, t, seed: 45, poke, lookTarget: look, worldPos: e });
      ctx.restore();
    }

    ctx.restore();
  }

  // ==================== ENTITY 6: ICE CREAM FRIEND ====================
  function drawIceCream(ctx, e, state, t, poke, look, isTriple) {
    const hop = Math.sin(poke * Math.PI) * 24;
    ctx.save();
    ctx.translate(e.x, e.y - hop);

    if (state === 'past') {
      // Swirling frosty snow-crystal cloud making ice cream!
      ctx.translate(0, Math.sin(t * 3) * 8);
      Art.drawCloud(ctx, 0, -10, 1.0, '#e8fbff', '#8cd4f5');
      for (let i = 0; i < 5; i++) {
        const ang = t * 2 + (i * Math.PI * 2) / 5;
        Art.drawSparkle(ctx, Math.cos(ang) * 52, -10 + Math.sin(ang) * 38, 8, '#ffffff', t * 3);
      }
      Art.drawCuteFace(ctx, 0, -10, { gap: 12, eyeR: 3.6, t, seed: 50, poke, lookTarget: look, worldPos: e });
    } else if (state === 'future') {
      // Happy melted pink puddle splashing with tiny yellow boots & cute umbrella!
      ctx.fillStyle = '#ff9ec2';
      ctx.strokeStyle = '#c45e85';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(0, 42, 58 + Math.sin(t * 4) * 5, 22, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Cute puddle face
      Art.drawCuteFace(ctx, 0, 40, { gap: 14, eyeR: 3.4, t, seed: 52, poke, lookTarget: look, worldPos: e });
      // Tiny umbrella standing in puddle
      ctx.strokeStyle = '#6c4d5a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(22, 30); ctx.lineTo(22, -26);
      ctx.stroke();
      ctx.fillStyle = '#ffe066';
      ctx.strokeStyle = '#d49a2a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(22, -26, 30, Math.PI, 0);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (state === 'silly') {
      // Ice cream scoop bouncing on top of an UPSIDE-DOWN cone like a pogo stick!
      const pogo = Math.abs(Math.sin(t * 5)) * 24;
      ctx.translate(0, -pogo);
      // Upside-down cone pointing UP
      ctx.fillStyle = '#e8b36b';
      ctx.strokeStyle = '#996733';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-26, 50); ctx.lineTo(26, 50); ctx.lineTo(0, -6); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Mint scoop balanced on the tip!
      ctx.fillStyle = '#98f5c8';
      ctx.strokeStyle = '#3b8c68';
      ctx.beginPath();
      ctx.arc(0, -28, 30, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      Art.drawCuteFace(ctx, 0, -28, { gap: 10, eyeR: 3.5, t, seed: 53, mood: 'silly', poke });
    } else if (state === 'dream') {
      // Glittering Parfait Castle with sparkling cherry!
      ctx.fillStyle = 'rgba(210, 245, 255, 0.85)';
      ctx.strokeStyle = '#7ca8d4';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-36, -12); ctx.lineTo(36, -12); ctx.lineTo(20, 44); ctx.lineTo(-20, 44); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillRect(-6, 44, 12, 16);
      ctx.beginPath(); ctx.ellipse(0, 62, 26, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Rainbow scoops
      ctx.fillStyle = '#ff9ed2'; ctx.beginPath(); ctx.arc(-14, -24, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8ef5ff'; ctx.beginPath(); ctx.arc(14, -24, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe875'; ctx.beginPath(); ctx.arc(0, -48, 26, 0, Math.PI * 2); ctx.fill();
      Art.drawCuteFace(ctx, 0, -48, { gap: 9, eyeR: 3.3, t, seed: 54, mood: 'starry', poke });
      if (isTriple) Art.drawPartyHat(ctx, 0, -82, 0.9, t);
    } else {
      // Present: Smiling strawberry & mint double-scoop cone!
      ctx.fillStyle = '#f0ba73';
      ctx.strokeStyle = '#9c6b36';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-28, 4); ctx.lineTo(28, 4); ctx.lineTo(0, 64); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Mint scoop
      ctx.fillStyle = '#a3f2cf';
      ctx.strokeStyle = '#479473';
      ctx.beginPath();
      ctx.arc(0, -10, 32, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Pink strawberry scoop
      ctx.fillStyle = '#ffa6c4';
      ctx.strokeStyle = '#c45e85';
      ctx.beginPath();
      ctx.arc(0, -44, 28, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Cherry on top
      ctx.fillStyle = '#ff4d6d';
      ctx.beginPath();
      ctx.arc(0, -76, 10, 0, Math.PI * 2);
      ctx.fill();
      Art.drawCuteFace(ctx, 0, -44, { gap: 10, eyeR: 3.4, t, seed: 55, poke, lookTarget: look, worldPos: e });
    }

    ctx.restore();
  }

  function drawEntity(ctx, e, state, t, poke, look, isTriple) {
    switch (e.id) {
      case 'tree':     return drawTree(ctx, e, state, t, poke, look, isTriple);
      case 'cat':      return drawCat(ctx, e, state, t, poke, look, isTriple);
      case 'cake':     return drawCake(ctx, e, state, t, poke, look, isTriple);
      case 'bird':     return drawBird(ctx, e, state, t, poke, look, isTriple);
      case 'pond':     return drawPond(ctx, e, state, t, poke, look, isTriple);
      case 'icecream': return drawIceCream(ctx, e, state, t, poke, look, isTriple);
    }
  }

  window.TimeLens.Worlds.garden = {
    id: 'garden',
    entities,
    drawBackdrop,
    drawEntity
  };
})();

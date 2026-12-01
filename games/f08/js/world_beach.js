(function () {
  'use strict';

  window.TimeLens = window.TimeLens || {};
  window.TimeLens.Worlds = window.TimeLens.Worlds || {};

  const Art = window.TimeLens.Art;

  const entities = [
    { id: 'lighthouse', x: 175,  y: 425, rx: 95,  ry: 165, soundIdx: 0 },
    { id: 'octopus',    x: 380,  y: 545, rx: 105, ry: 95,  soundIdx: 1 },
    { id: 'sandcastle', x: 615,  y: 505, rx: 118, ry: 120, soundIdx: 2 },
    { id: 'skywhale',   x: 795,  y: 195, rx: 120, ry: 88,  soundIdx: 3 },
    { id: 'shell',      x: 845,  y: 565, rx: 98,  ry: 85,  soundIdx: 4 },
    { id: 'watermelon', x: 1040, y: 520, rx: 98,  ry: 100, soundIdx: 5 }
  ];

  function drawBackdrop(ctx, state, t, W, H, skyPulse) {
    // Sky
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.65);
    if (state === 'past') {
      sky.addColorStop(0, '#ffccb0');
      sky.addColorStop(1, '#fff3cf');
    } else if (state === 'future') {
      sky.addColorStop(0, '#131d47');
      sky.addColorStop(1, '#2f458a');
    } else if (state === 'silly') {
      sky.addColorStop(0, '#a8f0ff');
      sky.addColorStop(1, '#ffe6f4');
    } else if (state === 'dream') {
      sky.addColorStop(0, '#2c1e66');
      sky.addColorStop(0.55, '#8c4eb8');
      sky.addColorStop(1, '#ffa8cf');
    } else {
      sky.addColorStop(0, '#78d8ff');
      sky.addColorStop(1, '#dcf8ff');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Sun / Moon / Upside-down Ocean Waves
    if (state === 'silly') {
      // Waves hanging from the TOP of the sky!
      ctx.fillStyle = '#63ccf2';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(W, 0);
      ctx.lineTo(W, 130);
      for (let x = W; x >= 0; x -= 60) {
        ctx.quadraticCurveTo(x - 30, 155 + Math.sin(t * 3 + x * 0.03) * 14, x - 60, 130);
      }
      ctx.closePath();
      ctx.fill();
    } else if (state === 'future') {
      // Full moon + bioluminescent sparkles
      ctx.fillStyle = '#fff3a6';
      ctx.beginPath();
      ctx.arc(380, 125, 44 * (1 + (skyPulse || 0) * 0.14), 0, Math.PI * 2);
      ctx.fill();
      Art.drawCuteFace(ctx, 380, 127, { gap: 12, eyeR: 3.2, t, seed: 120, mood: 'sleepy' });
      for (let i = 0; i < 20; i++) {
        Art.drawSparkle(ctx, (i * 151 + 40) % W, (i * 73 + 30) % 270, 5, '#a8f5ff', t + i);
      }
    } else if (state === 'dream') {
      for (let i = 0; i < 18; i++) {
        Art.drawStar(ctx, (i * 167 + 40) % W, (i * 83 + 25) % 260, 7, 3, 5, i % 2 ? '#ffe875' : '#9cf5ff', t + i);
      }
    } else {
      // Warm sun
      ctx.fillStyle = state === 'past' ? '#ffb873' : '#ffe066';
      ctx.beginPath();
      ctx.arc(380, state === 'past' ? 210 : 120, 42 * (1 + (skyPulse || 0) * 0.16), 0, Math.PI * 2);
      ctx.fill();
      Art.drawCuteFace(ctx, 380, (state === 'past' ? 212 : 122), { gap: 11, eyeR: 3.3, t, seed: 121, poke: skyPulse });
    }

    // Ocean band
    const seaCol =
      state === 'past' ? '#9edbe6' :
      state === 'future' ? '#1c3a7d' :
      state === 'silly' ? '#ffd5eb' :
      state === 'dream' ? '#6e47b5' : '#58c9f0';
    ctx.fillStyle = seaCol;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.56);
    for (let x = 0; x <= W; x += 80) {
      ctx.quadraticCurveTo(x + 40, H * 0.54 + Math.sin(t * 2 + x * 0.02) * 8, x + 80, H * 0.56);
    }
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Glowing water shimmer in future/dream
    if (state === 'future' || state === 'dream') {
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = state === 'dream' ? 'rgba(255, 224, 150, 0.55)' : 'rgba(130, 245, 255, 0.55)';
        ctx.beginPath();
        ctx.ellipse(90 + i * 95 + Math.sin(t * 2 + i) * 10, H * 0.61 + (i % 2) * 18, 22, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Sandy beach foreground
    ctx.fillStyle =
      state === 'past' ? '#f5ddb3' :
      state === 'future' ? '#4d4f8c' :
      state === 'silly' ? '#c8f5a8' :
      state === 'dream' ? '#b87ce0' : '#ffe4a8';
    ctx.beginPath();
    ctx.moveTo(0, H * 0.70);
    ctx.quadraticCurveTo(W * 0.32, H * 0.64, W * 0.65, H * 0.69);
    ctx.quadraticCurveTo(W * 0.88, H * 0.72, W, H * 0.66);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
  }

  // ==================== 1. LIGHTHOUSE ====================
  function drawLighthouse(ctx, e, state, t, poke, look, isTriple) {
    const hop = Math.sin(poke * Math.PI) * 18;
    ctx.save();
    ctx.translate(e.x, e.y + 70 - hop);

    if (state === 'past') {
      // Stacked colorful toy blocks & a warm firefly lantern!
      const bks = [[0, -18, 66, 36, '#ffd166'], [0, -54, 52, 36, '#ff9eb5'], [0, -88, 38, 34, '#8ce0ff']];
      bks.forEach(([x, y, w, h, c]) => {
        ctx.fillStyle = c; ctx.strokeStyle = '#7a5233'; ctx.lineWidth = 3;
        ctx.fillRect(x - w / 2, y - h / 2, w, h); ctx.strokeRect(x - w / 2, y - h / 2, w, h);
      });
      ctx.fillStyle = '#fff59c';
      ctx.beginPath(); ctx.arc(0, -124, 18, 0, Math.PI * 2); ctx.fill();
      Art.drawCuteFace(ctx, 0, -54, { gap: 10, eyeR: 3.3, t, seed: 130, poke, lookTarget: look, worldPos: e });
    } else if (state === 'future') {
      // Starry prism beacon casting rainbow aurora beams!
      ctx.fillStyle = 'rgba(140, 245, 255, 0.22)';
      ctx.beginPath(); ctx.moveTo(0, -165); ctx.lineTo(240, -230); ctx.lineTo(240, -100); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7c8cff';
      ctx.strokeStyle = '#d4f5ff';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-18, -150); ctx.lineTo(18, -150); ctx.lineTo(34, 0); ctx.closePath();
      ctx.fill(); ctx.stroke();
      Art.drawStar(ctx, 0, -168, 22, 10, 5, '#ffe875', t * 2);
      Art.drawCuteFace(ctx, 0, -76, { gap: 11, eyeR: 3.4, t, seed: 131, color: '#fff8d6', poke, lookTarget: look, worldPos: e });
    } else if (state === 'silly') {
      // Rubbery bendy lighthouse swaying and bowing hello!
      const bend = Math.sin(t * 3.5) * 42;
      ctx.strokeStyle = '#ff7b89';
      ctx.lineWidth = 40;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(bend * 0.6, -75, bend, -150);
      ctx.stroke();
      ctx.fillStyle = '#ffe066';
      ctx.beginPath(); ctx.arc(bend, -162, 24, 0, Math.PI * 2); ctx.fill();
      Art.drawCuteFace(ctx, bend, -162, { gap: 9, eyeR: 3.3, t, seed: 132, mood: 'silly', poke });
    } else if (state === 'dream') {
      // Giant glowing Rainbow Lollipop Beacon!
      ctx.strokeStyle = '#fff5e6';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -110); ctx.stroke();
      ctx.fillStyle = '#ff9ed2';
      ctx.strokeStyle = '#ffe875';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(0, -145, 48, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#8cf5ff';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, -145, 30, t, t + Math.PI * 1.4); ctx.stroke();
      Art.drawCuteFace(ctx, 0, -145, { gap: 12, eyeR: 3.8, t, seed: 133, mood: 'starry', poke });
      if (isTriple) Art.drawPartyHat(ctx, 0, -205, 1.0, t);
    } else {
      // Present: Classic red-and-white striped storybook lighthouse!
      ctx.fillStyle = '#fffdf7';
      ctx.strokeStyle = '#6e4542';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(-36, 0); ctx.lineTo(-22, -148); ctx.lineTo(22, -148); ctx.lineTo(36, 0); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Red stripes
      ctx.fillStyle = '#ff7272';
      ctx.fillRect(-31, -46, 62, 26);
      ctx.fillRect(-26, -104, 52, 26);
      // Lantern top
      ctx.fillStyle = '#ffe566';
      ctx.fillRect(-18, -172, 36, 24); ctx.strokeRect(-18, -172, 36, 24);
      ctx.fillStyle = '#ff7272';
      ctx.beginPath(); ctx.moveTo(-24, -172); ctx.lineTo(0, -198); ctx.lineTo(24, -172); ctx.closePath(); ctx.fill(); ctx.stroke();
      Art.drawCuteFace(ctx, 0, -68, { gap: 11, eyeR: 3.4, t, seed: 134, poke, lookTarget: look, worldPos: e });
    }

    ctx.restore();
  }

  // ==================== 2. FRIENDLY OCTOPUS ====================
  function drawOctopus(ctx, e, state, t, poke, look, isTriple) {
    const hop = Math.sin(poke * Math.PI) * 24;
    ctx.save();
    ctx.translate(e.x, e.y - hop);

    if (state === 'past') {
      // Bashful tiny baby octopus peeking out of a spiral pastel shell!
      ctx.fillStyle = '#ffd6a8';
      ctx.strokeStyle = '#a87042';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.ellipse(0, 18, 46, 32, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffa8cf';
      ctx.strokeStyle = '#99476b';
      ctx.beginPath(); ctx.arc(0, -8 + Math.sin(t * 3.5) * 4, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      Art.drawCuteFace(ctx, 0, -8, { gap: 8.5, eyeR: 3.4, t, seed: 140, poke, lookTarget: look, worldPos: e });
    } else if (state === 'future') {
      // Glittery Sea-Queen Octopus with pearl crown & bubble-wand!
      ctx.strokeStyle = '#c49eff';
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 12, 16);
        ctx.quadraticCurveTo(i * 22, 42 + Math.sin(t * 4 + i) * 8, i * 26, 48);
        ctx.stroke();
      }
      ctx.fillStyle = '#d4b5ff';
      ctx.strokeStyle = '#5e4299';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.ellipse(0, -8, 38, 34, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      Art.drawCrown(ctx, 0, -48, 0.9);
      Art.drawCuteFace(ctx, 0, -8, { gap: 12, eyeR: 3.6, t, seed: 141, poke, lookTarget: look, worldPos: e });
    } else if (state === 'silly') {
      // Octopus spinning like a silly pinwheel!
      ctx.save();
      ctx.rotate(t * 2.8);
      ctx.strokeStyle = '#ff94b8';
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(Math.cos(a + 0.4) * 34, Math.sin(a + 0.4) * 34, Math.cos(a) * 52, Math.sin(a) * 52);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = '#ff94b8';
      ctx.strokeStyle = '#8c3d5e';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      Art.drawCuteFace(ctx, 0, 0, { gap: 11, eyeR: 3.6, t, seed: 142, mood: 'silly', poke });
    } else if (state === 'dream') {
      // Rainbow Neon DJ Octopus tapping glowing drum-shells!
      ctx.strokeStyle = '#8cf5ff';
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(i * 12, 12); ctx.lineTo(i * 22, 42 + Math.sin(t * 8 + i) * 7); ctx.stroke();
      }
      const g = ctx.createLinearGradient(-35, -35, 35, 25);
      g.addColorStop(0, '#ff8ec7'); g.addColorStop(0.5, '#ffe875'); g.addColorStop(1, '#8cf5ff');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#5e3885';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.ellipse(0, -10, 38, 34, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      Art.drawCuteFace(ctx, 0, -10, { gap: 12, eyeR: 3.8, t, seed: 143, mood: 'starry', poke });
      Art.drawNote(ctx, 50, -34 + Math.sin(t * 5) * 8, 16, '#ffe866');
      if (isTriple) Art.drawPartyHat(ctx, 0, -54, 0.95, t);
    } else {
      // Present: Cheerful pink round octopus juggling tiny shells!
      ctx.strokeStyle = '#ff8cb5';
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 12, 14);
        ctx.quadraticCurveTo(i * 22, 38 + Math.sin(t * 3.5 + i) * 8, i * 26, 46);
        ctx.stroke();
      }
      ctx.fillStyle = '#ff9ec2';
      ctx.strokeStyle = '#99476b';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.ellipse(0, -8, 36, 33, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      Art.drawCuteFace(ctx, 0, -8, { gap: 12, eyeR: 3.6, t, seed: 144, poke, lookTarget: look, worldPos: e });
      // Juggling star shells above
      for (let i = 0; i < 3; i++) {
        const a = t * 3 + (i * Math.PI * 2) / 3;
        ctx.fillStyle = ['#ffe066', '#8ce0ff', '#fff0b8'][i];
        ctx.beginPath(); ctx.arc(Math.cos(a) * 44, -46 + Math.sin(a) * 14, 8, 0, Math.PI * 2); ctx.fill();
      }
    }

    ctx.restore();
  }

  // ==================== 3. SANDCASTLE ====================
  function drawSandcastle(ctx, e, state, t, poke, look, isTriple) {
    const hop = Math.sin(poke * Math.PI) * 18;
    ctx.save();
    ctx.translate(e.x, e.y - hop);

    if (state === 'past') {
      // Sparkling sand pile + bouncing plastic bucket!
      ctx.fillStyle = '#f5d08a';
      ctx.strokeStyle = '#b88a44';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(-64, 52); ctx.quadraticCurveTo(0, -28, 64, 52); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Plastic bucket hopping on top
      ctx.save();
      ctx.translate(0, -18 + Math.sin(t * 4) * 6);
      ctx.rotate(Math.sin(t * 3) * 0.15);
      ctx.fillStyle = '#ff7b89';
      ctx.strokeStyle = '#8c3c48';
      ctx.beginPath(); ctx.moveTo(-24, -18); ctx.lineTo(24, -18); ctx.lineTo(18, 22); ctx.lineTo(-18, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
      Art.drawCuteFace(ctx, 0, 2, { gap: 9, eyeR: 3.1, t, seed: 150, poke, lookTarget: look, worldPos: e });
      ctx.restore();
    } else if (state === 'future') {
      // Towering Fairytale Pearl-and-Coral Palace!
      ctx.fillStyle = '#ffd5ec';
      ctx.strokeStyle = '#7c5299';
      ctx.lineWidth = 3.2;
      ctx.fillRect(-56, -12, 112, 64); ctx.strokeRect(-56, -12, 112, 64);
      [-48, 0, 48].forEach((tx, i) => {
        const th = i === 1 ? 74 : 46;
        ctx.fillStyle = '#fff5fc';
        ctx.fillRect(tx - 16, -12 - th * 0.5, 32, th * 0.5);
        ctx.fillStyle = i === 1 ? '#8cf5ff' : '#ffd966';
        ctx.beginPath(); ctx.moveTo(tx - 20, -12 - th * 0.5); ctx.lineTo(tx, -12 - th); ctx.lineTo(tx + 20, -12 - th * 0.5); ctx.closePath();
        ctx.fill(); ctx.stroke();
      });
      Art.drawCuteFace(ctx, 0, 22, { gap: 14, eyeR: 3.6, t, seed: 151, poke, lookTarget: look, worldPos: e });
    } else if (state === 'silly') {
      // Upside-down floating sandcastle held up by bubbles!
      ctx.save();
      ctx.translate(0, -8 + Math.sin(t * 3) * 10);
      ctx.scale(1, -1);
      ctx.fillStyle = '#f5cc7a';
      ctx.strokeStyle = '#a87836';
      ctx.lineWidth = 3.2;
      ctx.fillRect(-48, -14, 96, 56); ctx.strokeRect(-48, -14, 96, 56);
      [-36, 0, 36].forEach((tx) => {
        ctx.fillRect(tx - 14, -40, 28, 28); ctx.strokeRect(tx - 14, -40, 28, 28);
      });
      Art.drawCuteFace(ctx, 0, 12, { gap: 14, eyeR: 3.5, t, seed: 152, mood: 'silly', poke });
      ctx.restore();
    } else if (state === 'dream') {
      // Glowing Crystal Glass-Castle!
      ctx.fillStyle = 'rgba(180, 245, 255, 0.78)';
      ctx.strokeStyle = '#ffe875';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-54, 52); ctx.lineTo(-42, -32); ctx.lineTo(-18, -10);
      ctx.lineTo(0, -78); ctx.lineTo(18, -10); ctx.lineTo(42, -32); ctx.lineTo(54, 52);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      Art.drawCuteFace(ctx, 0, 18, { gap: 14, eyeR: 3.8, t, seed: 153, mood: 'starry', poke });
      if (isTriple) Art.drawPartyHat(ctx, 0, -90, 0.95, t);
    } else {
      // Present: Cute bucket sandcastle with waving flags!
      ctx.fillStyle = '#f5ce82';
      ctx.strokeStyle = '#ab7b38';
      ctx.lineWidth = 3.2;
      ctx.fillRect(-52, -4, 104, 56); ctx.strokeRect(-52, -4, 104, 56);
      [-40, 0, 40].forEach((tx, i) => {
        const h = i === 1 ? 42 : 28;
        ctx.fillStyle = '#f5ce82';
        ctx.strokeStyle = '#ab7b38';
        ctx.lineWidth = 3.2;
        ctx.fillRect(tx - 15, -4 - h, 30, h); ctx.strokeRect(tx - 15, -4 - h, 30, h);
        // Little flag
        ctx.strokeStyle = '#7a4d2e'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(tx, -4 - h); ctx.lineTo(tx, -24 - h); ctx.stroke();
        ctx.fillStyle = ['#ff7b89', '#73c7ff', '#ffe066'][i];
        ctx.beginPath(); ctx.moveTo(tx, -24 - h); ctx.lineTo(tx + 18, -17 - h); ctx.lineTo(tx, -10 - h); ctx.closePath(); ctx.fill();
      });
      Art.drawCuteFace(ctx, 0, 24, { gap: 14, eyeR: 3.6, t, seed: 154, poke, lookTarget: look, worldPos: e });
    }

    ctx.restore();
  }

  // ==================== 4. SKY WHALE ====================
  function drawSkyWhale(ctx, e, state, t, poke, look, isTriple) {
    const hop = Math.sin(poke * Math.PI) * 20;
    const drift = Math.sin(t * 1.6) * 16;
    ctx.save();
    ctx.translate(e.x + drift, e.y - hop + Math.cos(t * 2.2) * 8);

    if (state === 'past') {
      // Tiny happy steam puffs rising!
      Art.drawCloud(ctx, 0, 0, 0.85, '#fffdf7', '#d9c9b8');
      Art.drawCloud(ctx, -45, 22, 0.45, '#fff9eb');
      Art.drawCloud(ctx, 48, 16, 0.4, '#fff9eb');
      Art.drawCuteFace(ctx, 0, 2, { gap: 12, eyeR: 3.3, t, seed: 160, poke, lookTarget: look, worldPos: e });
    } else if (state === 'future') {
      // Majestic Starry Sky-Whale carrying tiny glowing island trees!
      ctx.fillStyle = '#6375d4';
      ctx.strokeStyle = '#b5e8ff';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.ellipse(-8, 6, 68, 34, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(54, 6); ctx.lineTo(84, -18); ctx.lineTo(80, 18); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Tiny glowing island on its back
      ctx.fillStyle = '#8ce88c';
      ctx.beginPath(); ctx.arc(-6, -24, 24, Math.PI, 0); ctx.fill();
      Art.drawStar(ctx, -6, -42, 10, 4.5, 5, '#ffe875', t);
      Art.drawCuteFace(ctx, -32, 6, { gap: 10, eyeR: 3.4, t, seed: 161, color: '#fff8d6', poke, lookTarget: look, worldPos: e });
    } else if (state === 'silly') {
      // Upside-down umbrella-whale raining colorful gummy drops!
      ctx.save();
      ctx.scale(1, -1);
      ctx.fillStyle = '#9cf0ff';
      ctx.strokeStyle = '#3b7d9c';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.ellipse(-6, 0, 58, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      Art.drawCuteFace(ctx, -22, 0, { gap: 10, eyeR: 3.4, t, seed: 162, mood: 'silly', poke });
      ctx.restore();
      const gCols = ['#ff85b3', '#ffe066', '#8cf09a', '#c29eff'];
      for (let i = 0; i < 4; i++) {
        const gy = 36 + ((t * 42 + i * 24) % 52);
        ctx.fillStyle = gCols[i];
        ctx.beginPath(); ctx.arc(-36 + i * 24, gy, 7, 0, Math.PI * 2); ctx.fill();
      }
    } else if (state === 'dream') {
      // Aurora-Winged Singing Whale!
      const wg = ctx.createLinearGradient(-70, -40, 70, 30);
      wg.addColorStop(0, '#ff9cd2'); wg.addColorStop(0.5, '#ffe875'); wg.addColorStop(1, '#8cf5ff');
      ctx.fillStyle = wg;
      ctx.strokeStyle = '#633c8c';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.ellipse(-6, 6, 64, 32, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(52, 6); ctx.lineTo(82, -16); ctx.lineTo(78, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
      Art.drawCuteFace(ctx, -28, 6, { gap: 10, eyeR: 3.6, t, seed: 163, mood: 'starry', poke });
      Art.drawNote(ctx, -78, -24 + Math.sin(t * 4) * 8, 17, '#ffe866');
      if (isTriple) Art.drawPartyHat(ctx, -28, -36, 0.9, t);
    } else {
      // Present: Fluffy whale-shaped cloud spouting tiny water hearts!
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#9ccce6';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.ellipse(-8, 6, 62, 32, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(48, 6); ctx.lineTo(78, -16); ctx.lineTo(74, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Little water spout
      ctx.strokeStyle = '#7ad4ff';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-22, -26); ctx.quadraticCurveTo(-24, -48, -38, -42);
      ctx.moveTo(-22, -26); ctx.quadraticCurveTo(-20, -48, -6, -42);
      ctx.stroke();
      Art.drawCuteFace(ctx, -28, 6, { gap: 10, eyeR: 3.4, t, seed: 164, poke, lookTarget: look, worldPos: e });
    }

    ctx.restore();
  }

  // ==================== 5. GIANT SEASHELL ====================
  function drawShell(ctx, e, state, t, poke, look, isTriple) {
    const hop = Math.sin(poke * Math.PI) * 20;
    ctx.save();
    ctx.translate(e.x, e.y - hop);

    if (state === 'past') {
      // Swirling ocean-foam spiral!
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < 34; i++) {
        const a = i * 0.35 + t * 2;
        const r = i * 1.45;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.stroke();
      Art.drawCuteFace(ctx, 0, 0, { gap: 10, eyeR: 3.2, t, seed: 170, poke, lookTarget: look, worldPos: e });
    } else if (state === 'future') {
      // Wide-open shell revealing a giant glowing rainbow pearl!
      ctx.fillStyle = '#ffb5d8';
      ctx.strokeStyle = '#994c72';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.ellipse(0, 22, 54, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -14, 52, 34, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Singing pearl
      const pg = ctx.createRadialGradient(-6, -4, 4, 0, 2, 26);
      pg.addColorStop(0, '#ffffff'); pg.addColorStop(0.6, '#fff2b8'); pg.addColorStop(1, '#a8f0ff');
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.arc(0, 2 + Math.sin(t * 3) * 4, 24, 0, Math.PI * 2); ctx.fill();
      Art.drawCuteFace(ctx, 0, 2 + Math.sin(t * 3) * 4, { gap: 8.5, eyeR: 3.2, t, seed: 171, poke, lookTarget: look, worldPos: e });
    } else if (state === 'silly') {
      // Chattering castanet shell clapping happily!
      const clap = Math.abs(Math.sin(t * 6.5)) * 0.45;
      ctx.save(); ctx.rotate(-clap);
      ctx.fillStyle = '#ff94b8'; ctx.strokeStyle = '#8c3c5a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 44, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.save(); ctx.rotate(clap);
      ctx.fillStyle = '#ffe066'; ctx.strokeStyle = '#997024'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 8, 44, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      Art.drawCuteFace(ctx, 0, -14, { gap: 11, eyeR: 3.4, t, seed: 172, mood: 'silly', poke });
    } else if (state === 'dream') {
      // Floating Crown-Shell Music Stage!
      ctx.fillStyle = '#ff9ed2';
      ctx.strokeStyle = '#ffe875';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 8, 48, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      Art.drawCrown(ctx, 0, -44, 0.85);
      Art.drawCuteFace(ctx, 0, -12, { gap: 12, eyeR: 3.6, t, seed: 173, mood: 'starry', poke });
      if (isTriple) Art.drawPartyHat(ctx, 0, -68, 0.85, t);
    } else {
      // Present: Pretty pink scallop shell!
      ctx.fillStyle = '#ffa8c8';
      ctx.strokeStyle = '#b35478';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 34);
      ctx.lineTo(-48, -4);
      ctx.quadraticCurveTo(0, -48, 48, -4);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      Art.drawCuteFace(ctx, 0, 2, { gap: 12, eyeR: 3.4, t, seed: 174, poke, lookTarget: look, worldPos: e });
    }

    ctx.restore();
  }

  // ==================== 6. WATERMELON PICNIC ====================
  function drawWatermelon(ctx, e, state, t, poke, look, isTriple) {
    const hop = Math.sin(poke * Math.PI) * 22;
    ctx.save();
    ctx.translate(e.x, e.y - hop);

    if (state === 'past') {
      // Tiny cute shiny seed with curling green sprout vine!
      ctx.strokeStyle = '#6ec255';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 18);
      ctx.bezierCurveTo(36, 12, 36, -34, 8, -26);
      ctx.stroke();
      ctx.fillStyle = '#524038';
      ctx.beginPath(); ctx.ellipse(0, 12, 22, 30, 0, 0, Math.PI * 2); ctx.fill();
      Art.drawCuteFace(ctx, 0, 10, { gap: 8, eyeR: 3, t, seed: 180, color: '#fff8e8', poke, lookTarget: look, worldPos: e });
    } else if (state === 'future') {
      // Giant Watermelon Carriage with golden wheels & parasol!
      ctx.fillStyle = '#59b859';
      ctx.strokeStyle = '#2d6e32';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Stripes
      ctx.strokeStyle = '#2d6e32'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, 42, -0.6, 0.6); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 42, Math.PI - 0.6, Math.PI + 0.6); ctx.stroke();
      // Wheels
      ctx.fillStyle = '#ffe066'; ctx.strokeStyle = '#a87020'; ctx.lineWidth = 3;
      [-28, 28].forEach((wx) => {
        ctx.beginPath(); ctx.arc(wx, 44, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
      Art.drawCuteFace(ctx, 0, 0, { gap: 13, eyeR: 3.5, t, seed: 181, color: '#fffdf2', poke, lookTarget: look, worldPos: e });
    } else if (state === 'silly') {
      // Watermelon slice spinning like a smiley boomerang!
      ctx.save();
      ctx.rotate(t * 2.5);
      ctx.fillStyle = '#6cc752';
      ctx.beginPath(); ctx.arc(0, 0, 48, 0, Math.PI); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff6b81';
      ctx.beginPath(); ctx.arc(0, 0, 39, 0, Math.PI); ctx.closePath(); ctx.fill();
      Art.drawCuteFace(ctx, 0, 14, { gap: 11, eyeR: 3.3, t, seed: 182, mood: 'silly', poke });
      ctx.restore();
    } else if (state === 'dream') {
      // Sparkling Sherbet Star-Fruit Fountain!
      ctx.fillStyle = '#ff8ec7';
      ctx.strokeStyle = '#ffe875';
      ctx.lineWidth = 3.5;
      Art.drawStar(ctx, 0, 4, 50, 26, 5, '#ff8ec7', Math.sin(t * 2) * 0.15);
      Art.drawStar(ctx, 0, 4, 34, 17, 5, '#ffe875', Math.sin(t * 2) * 0.15);
      Art.drawCuteFace(ctx, 0, 4, { gap: 11, eyeR: 3.5, t, seed: 183, mood: 'starry', poke });
      if (isTriple) Art.drawPartyHat(ctx, 0, -52, 0.9, t);
    } else {
      // Present: Smiling juicy watermelon slice!
      ctx.fillStyle = '#5ec45e';
      ctx.strokeStyle = '#2f7535';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(0, -4, 52, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff5e4';
      ctx.beginPath(); ctx.arc(0, -4, 44, 0, Math.PI); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff6b81';
      ctx.beginPath(); ctx.arc(0, -4, 39, 0, Math.PI); ctx.closePath(); ctx.fill();
      // Cute seeds
      ctx.fillStyle = '#4a302c';
      [[-20, 8], [20, 8], [-12, 24], [12, 24]].forEach(([sx, sy]) => {
        ctx.beginPath(); ctx.ellipse(sx, sy, 3.2, 5, 0, 0, Math.PI * 2); ctx.fill();
      });
      Art.drawCuteFace(ctx, 0, 10, { gap: 11, eyeR: 3.4, t, seed: 184, poke, lookTarget: look, worldPos: e });
    }

    ctx.restore();
  }

  function drawEntity(ctx, e, state, t, poke, look, isTriple) {
    switch (e.id) {
      case 'lighthouse': return drawLighthouse(ctx, e, state, t, poke, look, isTriple);
      case 'octopus':    return drawOctopus(ctx, e, state, t, poke, look, isTriple);
      case 'sandcastle': return drawSandcastle(ctx, e, state, t, poke, look, isTriple);
      case 'skywhale':   return drawSkyWhale(ctx, e, state, t, poke, look, isTriple);
      case 'shell':      return drawShell(ctx, e, state, t, poke, look, isTriple);
      case 'watermelon': return drawWatermelon(ctx, e, state, t, poke, look, isTriple);
    }
  }

  window.TimeLens.Worlds.beach = {
    id: 'beach',
    entities,
    drawBackdrop,
    drawEntity
  };
})();

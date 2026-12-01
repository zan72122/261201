(function () {
  'use strict';

  window.TimeLens = window.TimeLens || {};
  window.TimeLens.Worlds = window.TimeLens.Worlds || {};

  const Art = window.TimeLens.Art;

  const entities = [
    { id: 'cactus',   x: 225, y: 255, rx: 85,  ry: 95,  soundIdx: 0 },
    { id: 'teddy',    x: 215, y: 515, rx: 105, ry: 120, soundIdx: 1 },
    { id: 'clock',    x: 600, y: 205, rx: 95,  ry: 105, soundIdx: 2 },
    { id: 'train',    x: 600, y: 555, rx: 130, ry: 95,  soundIdx: 3 },
    { id: 'fishbowl', x: 965, y: 265, rx: 95,  ry: 95,  soundIdx: 4 },
    { id: 'giftbox',  x: 965, y: 525, rx: 98,  ry: 112, soundIdx: 5 }
  ];

  function drawBackdrop(ctx, state, t, W, H, skyPulse) {
    // Wall background
    if (state === 'past') {
      ctx.fillStyle = '#faf1dc';
      ctx.fillRect(0, 0, W, H);
      // Sketchbook faint grid
      ctx.strokeStyle = 'rgba(180, 148, 108, 0.22)';
      ctx.lineWidth = 1.5;
      for (let x = 0; x < W; x += 48) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }
      for (let y = 0; y < H; y += 48) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
    } else if (state === 'future') {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#1e2454');
      g.addColorStop(1, '#3b3778');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      // Glowing star-projector ceiling dots
      for (let i = 0; i < 24; i++) {
        const px = ((i * 173 + 30) % (W - 60)) + 30;
        const py = ((i * 97 + 20) % (H * 0.65)) + 20;
        Art.drawStar(ctx, px, py, 6, 2.8, 5, i % 2 ? 'rgba(255,240,140,0.45)' : 'rgba(140,240,255,0.42)', t * 0.4 + i);
      }
    } else if (state === 'silly') {
      ctx.fillStyle = '#ffe5f4';
      ctx.fillRect(0, 0, W, H);
      // Upside-down floor at the TOP!
      ctx.fillStyle = '#ffcf86';
      ctx.fillRect(0, 0, W, H * 0.22);
      // Silly floating polka dots
      const cols = ['#8cf0ff', '#ffe26a', '#a8f08c', '#ff9cd2'];
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = cols[i % cols.length];
        ctx.beginPath();
        ctx.arc((i * 89 + 40) % W, 190 + ((i * 67) % 340) + Math.sin(t * 2 + i) * 10, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (state === 'dream') {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#3a226b');
      g.addColorStop(0.5, '#7a45a3');
      g.addColorStop(1, '#d978b6');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      // Cozy fairy-tent drapes from top center
      ctx.strokeStyle = 'rgba(255, 224, 150, 0.35)';
      ctx.lineWidth = 6;
      for (let i = 0; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(W * 0.5, -20);
        ctx.quadraticCurveTo(W * 0.5 + (i - 4) * 140, H * 0.35, i * (W / 8), H * 0.72);
        ctx.stroke();
      }
    } else {
      // Present: Cozy pastel striped playroom wall
      ctx.fillStyle = '#fff3e2';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255, 206, 175, 0.32)';
      for (let x = 0; x < W; x += 64) {
        ctx.fillRect(x, 0, 32, H * 0.68);
      }
    }

    // Big Arched Window in back-left / center-right
    const wx = 395, wy = 210, wr = 76;
    ctx.save();
    ctx.beginPath();
    ctx.arc(wx, wy, wr, Math.PI, 0);
    ctx.lineTo(wx + wr, wy + 78);
    ctx.lineTo(wx - wr, wy + 78);
    ctx.closePath();
    ctx.fillStyle =
      state === 'future' ? '#191d47' :
      state === 'past' ? '#ffd7b0' :
      state === 'dream' ? '#5e399e' :
      state === 'silly' ? '#c5f5d0' : '#9ee3ff';
    ctx.fill();
    if (state === 'future' || state === 'dream') {
      Art.drawStar(ctx, wx - 24, wy - 14, 9, 4, 5, '#ffe875', t);
      Art.drawStar(ctx, wx + 26, wy + 8, 7, 3, 5, '#8cf5ff', -t);
    } else {
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.arc(wx - 22, wy - 14, 18 * (1 + (skyPulse || 0) * 0.15), 0, Math.PI * 2);
      ctx.fill();
      Art.drawCloud(ctx, wx + 20, wy + 22, 0.52, '#ffffff');
    }
    ctx.strokeStyle = state === 'future' ? '#7b78c4' : '#e6b891';
    ctx.lineWidth = 8;
    ctx.stroke();
    // Window crossbars
    ctx.beginPath();
    ctx.moveTo(wx, wy - wr); ctx.lineTo(wx, wy + 78);
    ctx.moveTo(wx - wr, wy + 12); ctx.lineTo(wx + wr, wy + 12);
    ctx.stroke();
    ctx.restore();

    // Wooden shelves for cactus & fishbowl
    const shelfCol = state === 'future' ? '#58529e' : state === 'dream' ? '#a663cc' : '#d99e6c';
    ctx.fillStyle = shelfCol;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(135, 316, 185, 16, 8) : ctx.fillRect(135, 316, 185, 16);
    ctx.roundRect ? ctx.roundRect(870, 326, 190, 16, 8) : ctx.fillRect(870, 326, 190, 16);
    ctx.fill();

    // Floor & soft oval rug
    if (state !== 'silly') {
      ctx.fillStyle =
        state === 'past' ? '#e8d7b7' :
        state === 'future' ? '#2c295c' :
        state === 'dream' ? '#6b3e96' : '#f2cda0';
      ctx.fillRect(0, H * 0.67, W, H * 0.33);
      // Soft cozy rug
      ctx.fillStyle =
        state === 'past' ? '#f7e5c3' :
        state === 'future' ? '#4f4899' :
        state === 'dream' ? '#ff9ed2' : '#ffd1dc';
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(W * 0.5, H * 0.81, 440, 82, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = '#c2f0ff';
      ctx.fillRect(0, H * 0.72, W, H * 0.28);
    }
  }

  // ==================== 1. TEDDY BEAR ====================
  function drawTeddy(ctx, e, state, t, poke, look, isTriple) {
    const hop = Math.sin(poke * Math.PI) * 24;
    ctx.save();
    ctx.translate(e.x, e.y - hop);

    if (state === 'past') {
      // Fluffy cotton cloud + dancing spool of thread & shiny button!
      const bob = Math.sin(t * 3.5) * 8;
      Art.drawCloud(ctx, 0, -10 + bob, 1.15, '#fffdf7', '#e0c9b1');
      Art.drawCuteFace(ctx, 0, -8 + bob, { gap: 14, eyeR: 3.6, t, seed: 60, poke, lookTarget: look, worldPos: e });
      // Spool of thread hopping beside
      ctx.save();
      ctx.translate(48, 36 + Math.sin(t * 5) * 6);
      ctx.fillStyle = '#ff85b3';
      ctx.fillRect(-14, -18, 28, 36);
      ctx.fillStyle = '#d99e6c';
      ctx.fillRect(-18, -24, 36, 8);
      ctx.fillRect(-18, 16, 36, 8);
      ctx.restore();
      // Cute yellow button
      ctx.fillStyle = '#ffe066';
      ctx.strokeStyle = '#c9932e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-48, 38, 16, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (state === 'future') {
      // Royal Plush-King Teddy with glowing patchwork cape & golden crown!
      ctx.fillStyle = '#6c5ce7';
      ctx.beginPath();
      ctx.moveTo(-56, 62); ctx.quadraticCurveTo(-48, -10, 0, -24); ctx.quadraticCurveTo(48, -10, 56, 62); ctx.closePath();
      ctx.fill();
      // Bear body
      ctx.fillStyle = '#d99e6c';
      ctx.strokeStyle = '#6e4526';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.ellipse(0, 22, 42, 46, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Ears & head
      ctx.beginPath(); ctx.arc(-26, -54, 15, 0, Math.PI * 2); ctx.arc(26, -54, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -30, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fae0c5';
      ctx.beginPath(); ctx.ellipse(0, -22, 16, 12, 0, 0, Math.PI * 2); ctx.fill();
      Art.drawCrown(ctx, 0, -70, 0.95);
      Art.drawCuteFace(ctx, 0, -34, { gap: 12, eyeR: 3.6, t, seed: 61, poke, lookTarget: look, worldPos: e });
    } else if (state === 'silly') {
      // Acrobatic Teddy standing upside-down on its ears juggling stars!
      ctx.save();
      ctx.rotate(Math.sin(t * 4) * 0.14);
      ctx.scale(1, -1);
      ctx.fillStyle = '#d99e6c';
      ctx.strokeStyle = '#6e4526';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.ellipse(0, 14, 38, 42, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(-24, -52, 14, 0, Math.PI * 2); ctx.arc(24, -52, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -28, 32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      Art.drawCuteFace(ctx, 0, -30, { gap: 11, eyeR: 3.5, t, seed: 62, mood: 'silly', poke });
      ctx.restore();
      Art.drawStar(ctx, -44, -58 + Math.sin(t * 6) * 10, 12, 5, 5, '#ffe066', t * 3);
      Art.drawStar(ctx, 44, -58 + Math.cos(t * 6) * 10, 12, 5, 5, '#7ce8ff', -t * 3);
    } else if (state === 'dream') {
      // Glowing Constellation Star-Bear!
      const bob = Math.sin(t * 2.8) * 8;
      ctx.translate(0, bob);
      ctx.fillStyle = 'rgba(138, 224, 255, 0.38)';
      ctx.strokeStyle = '#fff39c';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.ellipse(0, 18, 42, 46, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(-25, -52, 15, 0, Math.PI * 2); ctx.arc(25, -52, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -28, 33, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Constellation lines inside
      ctx.strokeStyle = 'rgba(255, 245, 175, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-18, 2); ctx.lineTo(0, 26); ctx.lineTo(20, 8); ctx.stroke();
      Art.drawStar(ctx, -18, 2, 6, 2.5, 5, '#fff6a6', t);
      Art.drawStar(ctx, 0, 26, 7, 3, 5, '#ff9ed2', -t);
      Art.drawStar(ctx, 20, 8, 6, 2.5, 5, '#8cf5ff', t);
      Art.drawCuteFace(ctx, 0, -30, { gap: 12, eyeR: 3.8, t, seed: 63, mood: 'starry', poke });
      if (isTriple) Art.drawPartyHat(ctx, 0, -72, 1.0, t);
    } else {
      // Present: Cozy stitched Teddy Bear with red bow!
      ctx.fillStyle = '#cf915e';
      ctx.strokeStyle = '#6e4526';
      ctx.lineWidth = 3.5;
      // Legs & arms
      ctx.beginPath();
      ctx.ellipse(-34, 48, 18, 13, -0.3, 0, Math.PI * 2);
      ctx.ellipse(34, 48, 18, 13, 0.3, 0, Math.PI * 2);
      ctx.ellipse(-42, 6, 14, 22, 0.45, 0, Math.PI * 2);
      ctx.ellipse(42, 6, 14, 22, -0.45, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Body
      ctx.beginPath(); ctx.ellipse(0, 20, 38, 42, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f5d6b8';
      ctx.beginPath(); ctx.ellipse(0, 24, 22, 24, 0, 0, Math.PI * 2); ctx.fill();
      // Ears & head
      ctx.fillStyle = '#cf915e';
      ctx.beginPath(); ctx.arc(-25, -52, 14, 0, Math.PI * 2); ctx.arc(25, -52, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -28, 33, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f5d6b8';
      ctx.beginPath(); ctx.ellipse(0, -20, 15, 11, 0, 0, Math.PI * 2); ctx.fill();
      // Red bowtie
      ctx.fillStyle = '#ff6b8b';
      ctx.beginPath();
      ctx.moveTo(0, 2); ctx.lineTo(-16, -6); ctx.lineTo(-16, 10); ctx.closePath();
      ctx.moveTo(0, 2); ctx.lineTo(16, -6); ctx.lineTo(16, 10); ctx.closePath();
      ctx.fill();
      Art.drawCuteFace(ctx, 0, -32, { gap: 11.5, eyeR: 3.5, t, seed: 64, poke, lookTarget: look, worldPos: e });
    }

    ctx.restore();
  }

  // ==================== 2. CUCKOO CLOCK / OWL ====================
  function drawClock(ctx, e, state, t, poke, look, isTriple) {
    const hop = Math.sin(poke * Math.PI) * 16;
    ctx.save();
    ctx.translate(e.x, e.y - hop);

    if (state === 'past') {
      // Floating friendly golden gears & bouncing curly spring!
      [[-28, -10, 24, 1], [24, 14, 20, -1.3], [16, -34, 16, 1.6]].forEach(([gx, gy, r, spd], i) => {
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(t * spd + poke * 4);
        ctx.fillStyle = ['#ffd56b', '#ffab73', '#8ce0ff'][i];
        ctx.strokeStyle = '#7d522b';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * Math.PI * 2;
          const rr = k % 2 === 0 ? r : r * 0.76;
          if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
          else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      });
      Art.drawCuteFace(ctx, -28, -10, { gap: 8, eyeR: 3, t, seed: 70, poke, lookTarget: look, worldPos: e });
    } else if (state === 'future') {
      // Grand golden astronomical moon-clock with orbiting gems!
      ctx.fillStyle = '#3d3985';
      ctx.strokeStyle = '#ffd966';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = t * 1.6 + (i * Math.PI) / 2;
        Art.drawStar(ctx, Math.cos(a) * 68, Math.sin(a) * 68, 9, 4, 5, i % 2 ? '#8cf5ff' : '#ff9ed2', t * 2);
      }
      // Clock hands
      ctx.strokeStyle = '#fff5a6';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(Math.cos(t * 2) * 32, Math.sin(t * 2) * 32);
      ctx.moveTo(0, 0); ctx.lineTo(Math.cos(t * 0.5) * 20, Math.sin(t * 0.5) * 20);
      ctx.stroke();
      Art.drawCuteFace(ctx, 0, 2, { gap: 14, eyeR: 3.5, t, seed: 71, color: '#fff8d6', poke, lookTarget: look, worldPos: e });
    } else if (state === 'silly') {
      // Dizzy spinning backwards clock with goofy owl popping out!
      ctx.save();
      ctx.rotate(-t * 2.4);
      ctx.fillStyle = '#ff94c2';
      ctx.strokeStyle = '#733850';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 48, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.moveTo(0, 0); ctx.lineTo(24, 10); ctx.stroke();
      ctx.restore();
      Art.drawCuteFace(ctx, 0, 0, { gap: 13, eyeR: 3.8, t, seed: 72, mood: 'silly', poke });
    } else if (state === 'dream') {
      // Rainbow Disco Mirror-Ball Owl!
      ctx.fillStyle = '#9cf0ff';
      ctx.strokeStyle = '#7c52b8';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(0, 0, 48, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Mirror facets
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2;
      for (let i = -30; i <= 30; i += 15) {
        ctx.beginPath(); ctx.moveTo(-44, i); ctx.lineTo(44, i); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(i, -44); ctx.lineTo(i, 44); ctx.stroke();
      }
      Art.drawCuteFace(ctx, 0, 0, { gap: 14, eyeR: 4.2, t, seed: 73, mood: 'starry', poke });
      if (isTriple) Art.drawPartyHat(ctx, 0, -56, 0.9, t);
    } else {
      // Present: Friendly wooden cuckoo-house clock with swinging pendulum!
      const sw = Math.sin(t * 3.2) * 0.25;
      ctx.save();
      ctx.translate(0, 42);
      ctx.rotate(sw);
      ctx.strokeStyle = '#c4834b';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 46); ctx.stroke();
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath(); ctx.arc(0, 50, 12, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      // Little house body
      ctx.fillStyle = '#d99862';
      ctx.strokeStyle = '#6e4526';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-48, -14); ctx.lineTo(0, -60); ctx.lineTo(48, -14);
      ctx.lineTo(42, 48); ctx.lineTo(-42, 48); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Cream dial
      ctx.fillStyle = '#fffdf5';
      ctx.beginPath(); ctx.arc(0, 8, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Cute hands
      ctx.strokeStyle = '#6e4526';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 8); ctx.lineTo(0, -10);
      ctx.moveTo(0, 8); ctx.lineTo(14, 14);
      ctx.stroke();
      Art.drawCuteFace(ctx, 0, -24, { gap: 9, eyeR: 3.2, t, seed: 74, poke, lookTarget: look, worldPos: e });
    }

    ctx.restore();
  }

  // ==================== 3. POTTED CACTUS ====================
  function drawCactus(ctx, e, state, t, poke, look, isTriple) {
    const hop = Math.sin(poke * Math.PI) * 20;
    ctx.save();
    ctx.translate(e.x, e.y - hop);

    if (state === 'past') {
      // Soft clay lump swirling into a tiny pot with a smiling seed!
      ctx.fillStyle = '#e09169';
      ctx.strokeStyle = '#8c4e30';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.ellipse(0, 34, 42, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#b5f279';
      ctx.beginPath(); ctx.ellipse(0, -4 + Math.sin(t * 4) * 5, 22, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      Art.drawCuteFace(ctx, 0, -4, { gap: 8, eyeR: 3.2, t, seed: 80, poke, lookTarget: look, worldPos: e });
    } else if (state === 'future') {
      // Glowing crystal fairy-light bouquet!
      ctx.fillStyle = '#665cc4';
      ctx.beginPath(); ctx.moveTo(-30, 12); ctx.lineTo(30, 12); ctx.lineTo(22, 58); ctx.lineTo(-22, 58); ctx.closePath(); ctx.fill();
      [-28, 0, 28].forEach((bx, i) => {
        const by = -22 - (i === 1 ? 16 : 0) + Math.sin(t * 3 + i) * 5;
        ctx.strokeStyle = '#8cf5ff';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(0, 12); ctx.quadraticCurveTo(bx * 0.5, -5, bx, by); ctx.stroke();
        ctx.fillStyle = ['#ff9ed2', '#ffe875', '#8cf5ff'][i];
        ctx.beginPath(); ctx.arc(bx, by, 18, 0, Math.PI * 2); ctx.fill();
      });
      Art.drawCuteFace(ctx, 0, -38, { gap: 7, eyeR: 2.8, t, seed: 81, poke, lookTarget: look, worldPos: e });
    } else if (state === 'silly') {
      // Trampoline flower bouncing shiny rainbow balls!
      ctx.fillStyle = '#ff94b8';
      ctx.strokeStyle = '#733850';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.ellipse(0, 22, 46, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const b1 = Math.abs(Math.sin(t * 5)) * 46;
      ctx.fillStyle = '#ffe066';
      ctx.beginPath(); ctx.arc(-16, -6 - b1, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7ce8ff';
      ctx.beginPath(); ctx.arc(18, -6 - Math.abs(Math.cos(t * 5)) * 46, 14, 0, Math.PI * 2); ctx.fill();
      Art.drawCuteFace(ctx, 0, 22, { gap: 13, eyeR: 3.2, t, seed: 82, mood: 'silly', poke });
    } else if (state === 'dream') {
      // Singing Musical-Note Flower!
      ctx.fillStyle = '#d98cff';
      ctx.beginPath(); ctx.moveTo(-28, 16); ctx.lineTo(28, 16); ctx.lineTo(20, 58); ctx.lineTo(-20, 58); ctx.closePath(); ctx.fill();
      const cols = ['#ff8ec7', '#ffe26a', '#7ff0d6', '#9fb8ff', '#ffb59c'];
      for (let i = 0; i < 5; i++) {
        const a = t * 1.4 + (i * Math.PI * 2) / 5;
        ctx.fillStyle = cols[i];
        ctx.beginPath(); ctx.arc(Math.cos(a) * 26, -18 + Math.sin(a) * 26, 18, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#fff59c';
      ctx.beginPath(); ctx.arc(0, -18, 22, 0, Math.PI * 2); ctx.fill();
      Art.drawCuteFace(ctx, 0, -18, { gap: 8, eyeR: 3.3, t, seed: 83, mood: 'starry', poke });
      Art.drawNote(ctx, 42, -46 + Math.sin(t * 4) * 8, 16, '#ffe866');
      if (isTriple) Art.drawPartyHat(ctx, 0, -52, 0.85, t);
    } else {
      // Present: Cute round smiling cactus with a pink flower on top!
      ctx.fillStyle = '#e0895c';
      ctx.strokeStyle = '#8c4b2b';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(-34, 14); ctx.lineTo(34, 14); ctx.lineTo(24, 58); ctx.lineTo(-24, 58); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7ad169';
      ctx.strokeStyle = '#3c7a36';
      ctx.beginPath(); ctx.ellipse(0, -8, 34, 38, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Little flower
      ctx.fillStyle = '#ff94b8';
      ctx.beginPath(); ctx.arc(0, -48, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe566';
      ctx.beginPath(); ctx.arc(0, -48, 5.5, 0, Math.PI * 2); ctx.fill();
      Art.drawCuteFace(ctx, 0, -8, { gap: 11, eyeR: 3.4, t, seed: 84, poke, lookTarget: look, worldPos: e });
    }

    ctx.restore();
  }

  // ==================== 4. TOY TRAIN ====================
  function drawTrain(ctx, e, state, t, poke, look, isTriple) {
    const hop = Math.sin(poke * Math.PI) * 20;
    const chug = Math.sin(t * 4) * 8;
    ctx.save();
    ctx.translate(e.x + chug, e.y - hop);

    if (state === 'past') {
      // Raw wooden blocks & colorful round wheels hopping happily!
      const blocks = [[-52, 8, 42, 42, '#f5c687'], [0, 14, 48, 36, '#ff9eb5'], [54, 18, 38, 32, '#8cd9ff']];
      blocks.forEach(([bx, by, w, h, col], i) => {
        ctx.save();
        ctx.translate(bx, by + Math.sin(t * 4 + i) * 5);
        ctx.fillStyle = col;
        ctx.strokeStyle = '#7a5233';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(-w / 2, -h / 2, w, h, 8) : ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.fill(); ctx.stroke();
        ctx.restore();
      });
      Art.drawCuteFace(ctx, 0, 14, { gap: 11, eyeR: 3.3, t, seed: 90, poke, lookTarget: look, worldPos: e });
    } else if (state === 'future') {
      // Sleek glowing Starlight Express floating on stardust!
      ctx.translate(0, Math.sin(t * 3) * 8);
      const grad = ctx.createLinearGradient(-95, -20, 95, 25);
      grad.addColorStop(0, '#9cf5ff');
      grad.addColorStop(0.5, '#c2b5ff');
      grad.addColorStop(1, '#ff9ed2');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#4c3e8c';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 6, 94, 30, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Glowing windows
      [-45, -10, 25, 56].forEach((wx) => {
        ctx.fillStyle = '#fff7a6';
        ctx.beginPath(); ctx.arc(wx, 0, 10, 0, Math.PI * 2); ctx.fill();
      });
      Art.drawCuteFace(ctx, -56, 2, { gap: 9, eyeR: 3.3, t, seed: 91, poke, lookTarget: look, worldPos: e });
      Art.drawSparkle(ctx, 108, 12, 10, '#ffe875', t * 4);
    } else if (state === 'silly') {
      // Train riding UPSIDE-DOWN on a floating cloud-track!
      ctx.save();
      ctx.scale(1, -1);
      ctx.fillStyle = '#ff85b3';
      ctx.strokeStyle = '#6e3a52';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-72, -22, 144, 48, 14) : ctx.fillRect(-72, -22, 144, 48);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffe066';
      [-44, 0, 44].forEach((wx) => {
        ctx.beginPath(); ctx.arc(wx, 28, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
      Art.drawCuteFace(ctx, -28, 2, { gap: 11, eyeR: 3.5, t, seed: 92, mood: 'silly', poke });
      ctx.restore();
    } else if (state === 'dream') {
      // Rainbow Xylophone Musical Train!
      const bars = ['#ff7eb6', '#ffb86c', '#ffe866', '#8cf09a', '#80d8ff', '#c29eff'];
      bars.forEach((col, i) => {
        const bx = -75 + i * 30;
        const bh = 44 - i * 3;
        ctx.fillStyle = col;
        ctx.strokeStyle = '#5c3b66';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(bx - 12, 28 - bh + Math.sin(t * 7 + i) * 4, 24, bh, 8) : ctx.fillRect(bx - 12, 28 - bh, 24, bh);
        ctx.fill(); ctx.stroke();
      });
      Art.drawCuteFace(ctx, -45, 6, { gap: 10, eyeR: 3.4, t, seed: 93, mood: 'starry', poke });
      Art.drawNote(ctx, 88, -28 + Math.sin(t * 4) * 8, 17, '#ffe866');
      if (isTriple) Art.drawPartyHat(ctx, -45, -36, 0.9, t);
    } else {
      // Present: Cute wooden choo-choo train puffing cotton clouds!
      Art.drawCloud(ctx, -64, -56 - ((t * 18) % 24), 0.45, '#ffffff');
      // Funnel
      ctx.fillStyle = '#ff7b89';
      ctx.strokeStyle = '#6e3a42';
      ctx.lineWidth = 3.2;
      ctx.fillRect(-64, -44, 20, 26); ctx.strokeRect(-64, -44, 20, 26);
      // Engine + caboose
      ctx.fillStyle = '#73c7ff';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-78, -18, 92, 48, 12) : ctx.fillRect(-78, -18, 92, 48);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(22, -32, 62, 62, 12) : ctx.fillRect(22, -32, 62, 62);
      ctx.fill(); ctx.stroke();
      // Wheels
      ctx.fillStyle = '#ff9eb5';
      [-52, -8, 52].forEach((wx) => {
        ctx.beginPath(); ctx.arc(wx, 34, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
      Art.drawCuteFace(ctx, -32, 6, { gap: 11, eyeR: 3.4, t, seed: 94, poke, lookTarget: look, worldPos: e });
    }

    ctx.restore();
  }

  // ==================== 5. FISHBOWL ====================
  function drawFishbowl(ctx, e, state, t, poke, look, isTriple) {
    const hop = Math.sin(poke * Math.PI) * 18;
    ctx.save();
    ctx.translate(e.x, e.y - hop);

    if (state === 'past') {
      // Empty bowl filling with smiling raindrops & a tiny sparkling bubble-egg!
      ctx.fillStyle = 'rgba(215, 245, 255, 0.65)';
      ctx.strokeStyle = '#7bb8d9';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(0, 6, 48, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Falling happy raindrops
      for (let i = 0; i < 3; i++) {
        const ry = -56 + ((t * 48 + i * 28) % 62);
        ctx.fillStyle = '#7ad4ff';
        ctx.beginPath(); ctx.arc(-18 + i * 18, ry, 7, 0, Math.PI * 2); ctx.fill();
      }
      Art.drawCuteFace(ctx, 0, 14, { gap: 11, eyeR: 3.3, t, seed: 100, poke, lookTarget: look, worldPos: e });
    } else if (state === 'future') {
      // Glowing Coral Palace Bowl with crowned mini-whale!
      ctx.fillStyle = 'rgba(54, 78, 168, 0.85)';
      ctx.strokeStyle = '#9cf5ff';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 4, 54, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Mini whale swimming
      const wx = Math.sin(t * 2.2) * 14;
      ctx.fillStyle = '#9cf0ff';
      ctx.beginPath(); ctx.ellipse(wx, 4, 28, 18, 0, 0, Math.PI * 2); ctx.fill();
      Art.drawCrown(ctx, wx, -18, 0.62);
      Art.drawCuteFace(ctx, wx, 4, { gap: 9, eyeR: 3, t, seed: 101, poke, lookTarget: look, worldPos: e });
    } else if (state === 'silly') {
      // Goldfish flying OUTSIDE the bowl in mid-air while water floats as bubbles!
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.strokeStyle = '#8ccae6';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(0, 14, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Goldfish orbiting outside!
      const fx = Math.cos(t * 2.5) * 62;
      const fy = -22 + Math.sin(t * 5) * 14;
      ctx.fillStyle = '#ff944d';
      ctx.beginPath(); ctx.ellipse(fx, fy, 24, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(fx + 20, fy); ctx.lineTo(fx + 36, fy - 12); ctx.lineTo(fx + 36, fy + 12); ctx.closePath(); ctx.fill();
      Art.drawCuteFace(ctx, fx - 4, fy, { gap: 6, eyeR: 2.8, t, seed: 102, mood: 'silly', poke });
    } else if (state === 'dream') {
      // Starry Galaxy Bowl with glowing pastel Lantern-Jellyfish!
      ctx.fillStyle = 'rgba(92, 54, 158, 0.85)';
      ctx.strokeStyle = '#ff9ed2';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 4, 52, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const jy = Math.sin(t * 3.2) * 8;
      ctx.fillStyle = '#ff9ed2';
      ctx.beginPath(); ctx.arc(0, -4 + jy, 24, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ffe875';
      ctx.lineWidth = 3;
      [-12, 0, 12].forEach((rx, i) => {
        ctx.beginPath();
        ctx.moveTo(rx, -4 + jy);
        ctx.quadraticCurveTo(rx + Math.sin(t * 5 + i) * 6, 14 + jy, rx, 26 + jy);
        ctx.stroke();
      });
      Art.drawCuteFace(ctx, 0, -10 + jy, { gap: 8, eyeR: 3, t, seed: 103, mood: 'starry', poke });
      if (isTriple) Art.drawPartyHat(ctx, 0, -38 + jy, 0.8, t);
    } else {
      // Present: Glass fishbowl with happy orange goldfish & bubbles!
      ctx.fillStyle = 'rgba(182, 236, 255, 0.72)';
      ctx.strokeStyle = '#6db5db';
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(0, 6, 50, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Goldfish
      const fx = Math.sin(t * 2.2) * 16;
      ctx.fillStyle = '#ff944d';
      ctx.beginPath(); ctx.ellipse(fx, 10, 22, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(fx + 18, 10); ctx.lineTo(fx + 32, 0); ctx.lineTo(fx + 32, 20); ctx.closePath(); ctx.fill();
      Art.drawCuteFace(ctx, fx - 4, 10, { gap: 6, eyeR: 2.6, t, seed: 104, poke, lookTarget: look, worldPos: e });
      // Bubbles
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.arc(-20, -14 - ((t * 14) % 16), 5, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }

  // ==================== 6. GIFT BOX / JACK-IN-THE-BOX ====================
  function drawGiftBox(ctx, e, state, t, poke, look, isTriple) {
    const hop = Math.sin(poke * Math.PI) * 24;
    ctx.save();
    ctx.translate(e.x, e.y - hop);

    if (state === 'past') {
      // Flat colorful wrapping paper & curling playful ribbon!
      ctx.fillStyle = '#ffe5f0';
      ctx.strokeStyle = '#e07ca3';
      ctx.lineWidth = 3;
      ctx.save();
      ctx.rotate(Math.sin(t * 2) * 0.08);
      ctx.fillRect(-46, -24, 92, 62);
      ctx.strokeRect(-46, -24, 92, 62);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(-8, -24, 16, 62);
      ctx.fillRect(-46, -2, 92, 16);
      Art.drawCuteFace(ctx, 0, 8, { gap: 14, eyeR: 3.4, t, seed: 110, poke, lookTarget: look, worldPos: e });
      ctx.restore();
    } else if (state === 'future') {
      // Glowing Music-Box Mini Castle!
      ctx.fillStyle = '#9c8cff';
      ctx.strokeStyle = '#4e3f9c';
      ctx.lineWidth = 3.2;
      ctx.fillRect(-42, -8, 84, 58); ctx.strokeRect(-42, -8, 84, 58);
      // Castle turrets
      [-34, 0, 34].forEach((tx, i) => {
        const th = i === 1 ? 46 : 30;
        ctx.fillStyle = '#ffd975';
        ctx.beginPath();
        ctx.moveTo(tx - 16, -8); ctx.lineTo(tx, -8 - th); ctx.lineTo(tx + 16, -8); ctx.closePath();
        ctx.fill(); ctx.stroke();
      });
      Art.drawCuteFace(ctx, 0, 22, { gap: 13, eyeR: 3.5, t, seed: 111, poke, lookTarget: look, worldPos: e });
    } else if (state === 'silly') {
      // Box bouncing upside-down ON TOP of the springy star!
      const b = Math.abs(Math.sin(t * 5)) * 22;
      ctx.fillStyle = '#ffe066';
      Art.drawStar(ctx, 0, 42, 26, 13, 5, '#ffe066', t);
      ctx.save();
      ctx.translate(0, -18 - b);
      ctx.rotate(Math.sin(t * 5) * 0.2);
      ctx.fillStyle = '#8ce0ff';
      ctx.strokeStyle = '#3b6c8c';
      ctx.lineWidth = 3.2;
      ctx.fillRect(-34, -30, 68, 56); ctx.strokeRect(-34, -30, 68, 56);
      Art.drawCuteFace(ctx, 0, -2, { gap: 12, eyeR: 3.5, t, seed: 112, mood: 'silly', poke });
      ctx.restore();
    } else if (state === 'dream') {
      // Rainbow Confetti-Fountain Box!
      ctx.fillStyle = '#ff85c0';
      ctx.strokeStyle = '#63345e';
      ctx.lineWidth = 3.2;
      ctx.fillRect(-38, 4, 76, 52); ctx.strokeRect(-38, 4, 76, 52);
      const cols = ['#ffe866', '#8cf5ff', '#a8f08c', '#ff9cd2'];
      for (let i = 0; i < 6; i++) {
        const p = ((t * 1.2 + i * 0.17) % 1);
        const cx = Math.sin(i * 2.1) * p * 60;
        const cy = -4 - p * 82 + p * p * 30;
        Art.drawStar(ctx, cx, cy, 9, 4, 5, cols[i % cols.length], t * 4 + i);
      }
      Art.drawCuteFace(ctx, 0, 30, { gap: 12, eyeR: 3.5, t, seed: 113, mood: 'starry', poke });
      if (isTriple) Art.drawPartyHat(ctx, 0, -20, 0.9, t);
    } else {
      // Present: Smiling Jack-in-the-Box star popping up!
      const pop = Math.sin(t * 3.2 + poke * 8) * 10;
      ctx.strokeStyle = '#8c9eb5';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 6); ctx.lineTo(-10, -10 + pop * 0.4); ctx.lineTo(10, -24 + pop * 0.7); ctx.lineTo(0, -40 + pop);
      ctx.stroke();
      Art.drawStar(ctx, 0, -50 + pop, 34, 17, 5, '#ffe066', Math.sin(t * 2) * 0.15);
      Art.drawCuteFace(ctx, 0, -50 + pop, { gap: 9, eyeR: 3.2, t, seed: 114, poke, lookTarget: look, worldPos: e });
      // Box base
      ctx.fillStyle = '#ff94b8';
      ctx.strokeStyle = '#7a3c56';
      ctx.lineWidth = 3.2;
      ctx.fillRect(-38, 4, 76, 54); ctx.strokeRect(-38, 4, 76, 54);
      ctx.fillStyle = '#8cf0ff';
      ctx.fillRect(-8, 4, 16, 54);
    }

    ctx.restore();
  }

  function drawEntity(ctx, e, state, t, poke, look, isTriple) {
    switch (e.id) {
      case 'teddy':    return drawTeddy(ctx, e, state, t, poke, look, isTriple);
      case 'clock':    return drawClock(ctx, e, state, t, poke, look, isTriple);
      case 'cactus':   return drawCactus(ctx, e, state, t, poke, look, isTriple);
      case 'train':    return drawTrain(ctx, e, state, t, poke, look, isTriple);
      case 'fishbowl': return drawFishbowl(ctx, e, state, t, poke, look, isTriple);
      case 'giftbox':  return drawGiftBox(ctx, e, state, t, poke, look, isTriple);
    }
  }

  window.TimeLens.Worlds.room = {
    id: 'room',
    entities,
    drawBackdrop,
    drawEntity
  };
})();

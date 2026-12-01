(function () {
  'use strict';

  const DREAM_PALETTES = {
    tea: {
      main: '#ffd7b5',
      glow: '#ffae9c',
      rim: '#fff3e2',
      accent: '#f48c98',
      dark: '#9b5c6e',
    },
    dance: {
      main: '#ff7d8e',
      glow: '#ff9e7a',
      rim: '#ffe4dc',
      accent: '#ffd166',
      dark: '#9e2f4b',
    },
    yarn: {
      main: '#ffc875',
      glow: '#ff9ec7',
      rim: '#fff2cf',
      accent: '#d49bff',
      dark: '#a85f2c',
    },
    ocean: {
      main: '#7be9e2',
      glow: '#62b8ff',
      rim: '#e0fffb',
      accent: '#ff9fc4',
      dark: '#2c6c94',
    },
    star: {
      main: '#ffe885',
      glow: '#b49bff',
      rim: '#fffbe0',
      accent: '#8be9fd',
      dark: '#6c56b8',
    },
  };

  let grainPatternCanvas = null;

  function getGrainCanvas() {
    if (grainPatternCanvas) return grainPatternCanvas;
    const c = document.createElement('canvas');
    c.width = 140;
    c.height = 140;
    const g = c.getContext('2d');
    for (let i = 0; i < 950; i++) {
      const x = Math.random() * 140;
      const y = Math.random() * 140;
      const r = 0.6 + Math.random() * 1.4;
      g.fillStyle = i % 2 === 0 ? 'rgba(255, 248, 232, 0.045)' : 'rgba(15, 10, 35, 0.05)';
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    grainPatternCanvas = c;
    return c;
  }

  function drawStarShape(ctx, x, y, outerR, innerR, points, rot) {
    ctx.beginPath();
    const step = Math.PI / points;
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (rot || 0) + i * step - Math.PI / 2;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawFourPointStar(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.closePath();
  }

  function drawHeart(ctx, x, y, size) {
    ctx.beginPath();
    ctx.moveTo(x, y + size * 0.3);
    ctx.bezierCurveTo(x - size, y - size * 0.35, x - size * 0.55, y - size * 1.1, x, y - size * 0.45);
    ctx.bezierCurveTo(x + size * 0.55, y - size * 1.1, x + size, y - size * 0.35, x, y + size * 0.3);
    ctx.closePath();
  }

  function drawSleepyFace(ctx, x, y, scale, blushColor, smileScale, excited) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Rosy cheeks
    ctx.fillStyle = blushColor || 'rgba(255, 138, 165, 0.52)';
    ctx.beginPath();
    ctx.ellipse(-15, 4, 6.2, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(15, 4, 6.2, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Closed peaceful eyes (or happy curved eyes when excited)
    ctx.strokeStyle = '#3c2a4d';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    if (excited) {
      // Happy ^ ^ curves
      ctx.beginPath();
      ctx.arc(-10, 0, 5, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(10, 0, 5, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      // Sleepy u u curves
      ctx.beginPath();
      ctx.arc(-10, -2, 5, Math.PI * 0.12, Math.PI * 0.88);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(10, -2, 5, Math.PI * 0.12, Math.PI * 0.88);
      ctx.stroke();
    }

    // Gentle sleepy smile
    ctx.lineWidth = 2.2;
    const sm = smileScale || 1;
    ctx.beginPath();
    ctx.arc(0, 4, 3.8 * sm, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();

    ctx.restore();
  }

  function drawMiniBoot(ctx, x, y, s, flip, rot) {
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.scale((flip ? -1 : 1) * s, s);

    // Boot body
    const grad = ctx.createLinearGradient(-12, -18, 18, 16);
    grad.addColorStop(0, '#ff6d82');
    grad.addColorStop(1, '#d93855');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#4a1b30';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-10, -16);
    ctx.lineTo(6, -16);
    ctx.lineTo(6, 0);
    ctx.quadraticCurveTo(18, 1, 18, 10);
    ctx.quadraticCurveTo(18, 15, 11, 15);
    ctx.lineTo(-10, 15);
    ctx.quadraticCurveTo(-13, 15, -13, 11);
    ctx.lineTo(-10, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sole
    ctx.fillStyle = '#52243a';
    ctx.beginPath();
    ctx.roundRect(-13, 12, 31, 4.5, 2.5);
    ctx.fill();

    // Cream cuff
    ctx.fillStyle = '#fff3df';
    ctx.strokeStyle = '#4a1b30';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-12, -20, 20, 7, 3.5);
    ctx.fill();
    ctx.stroke();

    // Specular shine
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(9, 7, 4.2, 2.2, -0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawMiniYarnBall(ctx, x, y, r, t, withRing) {
    ctx.save();
    ctx.translate(x, y);

    if (withRing) {
      // Back half of Saturn ring
      ctx.save();
      ctx.rotate(-0.32 + Math.sin(t * 1.4) * 0.08);
      ctx.strokeStyle = 'rgba(255, 232, 168, 0.85)';
      ctx.lineWidth = Math.max(2, r * 0.22);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.75, r * 0.45, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    grad.addColorStop(0, '#ffd4e8');
    grad.addColorStop(0.6, '#ff8fc1');
    grad.addColorStop(1, '#cf5d96');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Yarn strands
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.rotate(t * 0.7);
    ctx.strokeStyle = 'rgba(255, 242, 249, 0.55)';
    ctx.lineWidth = Math.max(1.4, r * 0.12);
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(i * r * 0.45, 0, r * 0.9, -1.2, 1.2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(166, 62, 114, 0.45)';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(0, i * r * 0.55, r * 0.95, 0.2, 2.8);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = '#6c2c52';
    ctx.lineWidth = Math.max(1.5, r * 0.12);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    if (withRing) {
      // Front half of Saturn ring
      ctx.save();
      ctx.rotate(-0.32 + Math.sin(t * 1.4) * 0.08);
      ctx.strokeStyle = '#fff1b8';
      ctx.lineWidth = Math.max(2, r * 0.22);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.75, r * 0.45, 0, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawSugarCube(ctx, x, y, size, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    const h = size * 0.5;
    ctx.fillStyle = '#fffaf0';
    ctx.strokeStyle = '#c8b4d8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-h, -h, size, size, size * 0.22);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 214, 224, 0.5)';
    ctx.beginPath();
    ctx.roundRect(-h + 2, -h + 2, size * 0.45, size * 0.35, 2);
    ctx.fill();
    ctx.restore();
  }

  function drawTinyFish(ctx, x, y, s, color, dir) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale((dir || 1) * s, s);
    ctx.fillStyle = color || '#ffb07c';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(-16, -6);
    ctx.lineTo(-15, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3c2a4d';
    ctx.beginPath();
    ctx.arc(4.5, -1, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawTeapotLid(ctx, x, y, s, rot) {
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.scale(s, s);
    ctx.fillStyle = '#fff5e4';
    ctx.strokeStyle = '#4e3562';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 7, 0, Math.PI, Math.PI * 2);
    ctx.quadraticCurveTo(0, 5, -20, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold knob
    ctx.fillStyle = '#ffd573';
    ctx.beginPath();
    ctx.arc(0, -10, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawMermaidFin(ctx, x, y, s, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.scale(s, s);
    const g = ctx.createLinearGradient(0, -12, 24, 12);
    g.addColorStop(0, color || '#79ede2');
    g.addColorStop(1, '#c69cff');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#336c7d';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(14, -18, 28, -10);
    ctx.quadraticCurveTo(18, -1, 20, 0);
    ctx.quadraticCurveTo(18, 2, 28, 12);
    ctx.quadraticCurveTo(13, 18, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawMusicNote(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = color || '#ffd166';
    ctx.strokeStyle = color || '#ffd166';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(-4, 6, 5.5, 4, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0.5, 5);
    ctx.lineTo(0.5, -11);
    ctx.quadraticCurveTo(9, -10, 10, -3);
    ctx.stroke();
    ctx.restore();
  }

  function drawCatEars(ctx, yOffset, spread, color, innerColor) {
    const sides = [-1, 1];
    sides.forEach((side) => {
      ctx.save();
      ctx.translate(side * spread, yOffset);
      ctx.rotate(side * 0.24);
      ctx.fillStyle = color || '#f7b96b';
      ctx.strokeStyle = '#5a3520';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-10, 8);
      ctx.quadraticCurveTo(-2, -16, 2, -15);
      ctx.quadraticCurveTo(8, -12, 11, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = innerColor || '#ffa8be';
      ctx.beginPath();
      ctx.moveTo(-5, 5);
      ctx.lineTo(1, -8);
      ctx.lineTo(6, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
  }

  // =========================================================================
  // ROOM & DYNAMIC SKY (Reacts to Moon's Dream + Dream-Fest!)
  // =========================================================================
  function drawRoom(ctx, w, h, t, state) {
    const moonDream = state.moonDream || 'star';
    const curtainSwing = state.curtainSwing || 0;

    // 1. Cozy bedroom wall gradient
    const wallGrad = ctx.createLinearGradient(0, 0, 0, h);
    if (moonDream === 'ocean') {
      wallGrad.addColorStop(0, '#182447');
      wallGrad.addColorStop(0.68, '#23325c');
      wallGrad.addColorStop(1, '#1c2446');
    } else if (moonDream === 'tea') {
      wallGrad.addColorStop(0, '#2a1f44');
      wallGrad.addColorStop(0.68, '#3d2a52');
      wallGrad.addColorStop(1, '#2a1d3d');
    } else if (moonDream === 'dance') {
      wallGrad.addColorStop(0, '#2b1b42');
      wallGrad.addColorStop(0.68, '#412554');
      wallGrad.addColorStop(1, '#2b193c');
    } else if (moonDream === 'yarn') {
      wallGrad.addColorStop(0, '#241d46');
      wallGrad.addColorStop(0.68, '#392c5d');
      wallGrad.addColorStop(1, '#261e42');
    } else {
      wallGrad.addColorStop(0, '#1a1738');
      wallGrad.addColorStop(0.68, '#292252');
      wallGrad.addColorStop(1, '#1e193d');
    }
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle storybook wallpaper stripes & tiny stars
    ctx.save();
    const stripeW = Math.max(46, w / 20);
    ctx.fillStyle = 'rgba(255, 245, 224, 0.024)';
    for (let x = 0; x < w; x += stripeW * 2) {
      ctx.fillRect(x, 0, stripeW, h * 0.72);
    }
    ctx.fillStyle = 'rgba(255, 236, 186, 0.09)';
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 11; col++) {
        const sx = (col + (row % 2) * 0.5) * (w / 10);
        const sy = row * (h * 0.14) + h * 0.08;
        drawFourPointStar(ctx, sx, sy, 3.2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 2. Arched Window (where the Moon rests!)
    const wx = state.windowPos.x;
    const wy = state.windowPos.y;
    const wr = state.windowPos.r;
    const winBottom = wy + wr * 1.02;

    // Soft moonlight halo spilling onto the bedroom wall
    const haloGrad = ctx.createRadialGradient(wx, wy, wr * 0.5, wx, wy, wr * 2.5);
    if (moonDream === 'ocean') {
      haloGrad.addColorStop(0, 'rgba(116, 235, 229, 0.28)');
      haloGrad.addColorStop(1, 'rgba(116, 235, 229, 0)');
    } else if (moonDream === 'tea') {
      haloGrad.addColorStop(0, 'rgba(255, 198, 178, 0.28)');
      haloGrad.addColorStop(1, 'rgba(255, 198, 178, 0)');
    } else if (moonDream === 'dance') {
      haloGrad.addColorStop(0, 'rgba(255, 148, 168, 0.25)');
      haloGrad.addColorStop(1, 'rgba(255, 148, 168, 0)');
    } else if (moonDream === 'yarn') {
      haloGrad.addColorStop(0, 'rgba(255, 206, 145, 0.26)');
      haloGrad.addColorStop(1, 'rgba(255, 206, 145, 0)');
    } else {
      haloGrad.addColorStop(0, 'rgba(255, 234, 152, 0.28)');
      haloGrad.addColorStop(1, 'rgba(255, 234, 152, 0)');
    }
    ctx.fillStyle = haloGrad;
    ctx.fillRect(0, 0, w, h);

    // Draw inside the arched window (clipped)
    ctx.save();
    ctx.beginPath();
    ctx.arc(wx, wy, wr, Math.PI, 0, false);
    ctx.lineTo(wx + wr, winBottom);
    ctx.lineTo(wx - wr, winBottom);
    ctx.closePath();
    ctx.clip();

    const skyGrad = ctx.createLinearGradient(wx, wy - wr, wx, winBottom);
    if (moonDream === 'ocean') {
      skyGrad.addColorStop(0, '#0a2a4a');
      skyGrad.addColorStop(0.55, '#135076');
      skyGrad.addColorStop(1, '#1e7694');
    } else if (moonDream === 'tea') {
      skyGrad.addColorStop(0, '#2a173d');
      skyGrad.addColorStop(0.55, '#683966');
      skyGrad.addColorStop(1, '#c57b88');
    } else if (moonDream === 'dance') {
      skyGrad.addColorStop(0, '#25103d');
      skyGrad.addColorStop(0.55, '#592266');
      skyGrad.addColorStop(1, '#a93b6b');
    } else if (moonDream === 'yarn') {
      skyGrad.addColorStop(0, '#1d143d');
      skyGrad.addColorStop(0.55, '#462c6e');
      skyGrad.addColorStop(1, '#845792');
    } else {
      skyGrad.addColorStop(0, '#0d0f2b');
      skyGrad.addColorStop(0.6, '#1a2154');
      skyGrad.addColorStop(1, '#2b3472');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(wx - wr - 4, wy - wr - 4, wr * 2 + 8, wr * 2.1 + 8);

    // Sky theme magic details
    if (moonDream === 'tea') {
      // Milky-tea aurora ribbon + puffy warm clouds
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 232, 200, 0.34)';
      ctx.lineWidth = wr * 0.22;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(wx - wr * 1.1, wy + Math.sin(t * 0.9) * 14);
      ctx.bezierCurveTo(wx - wr * 0.3, wy - wr * 0.45, wx + wr * 0.35, wy + wr * 0.35, wx + wr * 1.1, wy - wr * 0.2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 240, 224, 0.22)';
      for (let i = 0; i < 4; i++) {
        const cx = wx - wr + ((t * 14 + i * wr * 0.65) % (wr * 2.3));
        const cy = wy - wr * 0.35 + (i % 2) * wr * 0.55;
        ctx.beginPath();
        ctx.arc(cx, cy, 18, 0, Math.PI * 2);
        ctx.arc(cx + 16, cy - 5, 14, 0, Math.PI * 2);
        ctx.arc(cx - 14, cy + 2, 13, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (moonDream === 'ocean') {
      // Underwater rays + silhouette swimming dream-fish
      ctx.save();
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = 'rgba(155, 255, 245, 0.08)';
        const rx = wx - wr * 0.7 + i * wr * 0.65 + Math.sin(t * 0.8 + i) * 12;
        ctx.beginPath();
        ctx.moveTo(rx, wy - wr);
        ctx.lineTo(rx + 28, wy - wr);
        ctx.lineTo(rx - 20, winBottom);
        ctx.lineTo(rx - 54, winBottom);
        ctx.closePath();
        ctx.fill();
      }
      for (let i = 0; i < 4; i++) {
        const fx = wx - wr + ((t * (18 + i * 5) + i * 70) % (wr * 2.4)) - 15;
        const fy = wy - wr * 0.4 + i * wr * 0.34 + Math.sin(t * 2 + i) * 6;
        drawTinyFish(ctx, fx, fy, 0.75 + (i % 2) * 0.25, 'rgba(175, 255, 244, 0.45)', 1);
      }
      ctx.restore();
    } else if (moonDream === 'yarn') {
      // Swirling pastel yarn threads in the sky
      ctx.save();
      const colors = ['rgba(255,180,215,0.28)', 'rgba(255,224,148,0.26)', 'rgba(196,174,255,0.28)'];
      colors.forEach((col, i) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let px = -wr; px <= wr; px += 12) {
          const py = wy - wr * 0.45 + i * wr * 0.45 + Math.sin(px * 0.035 + t * 1.1 + i) * 14;
          if (px === -wr) ctx.moveTo(wx + px, py);
          else ctx.lineTo(wx + px, py);
        }
        ctx.stroke();
      });
      ctx.restore();
    }

    // Window stars (they dance when moonDream === 'dance'!)
    for (let i = 0; i < 16; i++) {
      const a = (i * 1.97) % (Math.PI * 2);
      const dist = wr * (0.28 + ((i * 0.37) % 0.65));
      const danceBounce = moonDream === 'dance' ? Math.abs(Math.sin(t * 4.5 + i)) * -10 : 0;
      const sx = wx + Math.cos(a) * dist;
      const sy = wy + Math.sin(a) * dist * 0.78 - wr * 0.1 + danceBounce;
      const tw = 0.55 + 0.45 * Math.sin(t * 2.5 + i * 1.7);
      ctx.fillStyle = moonDream === 'dance'
        ? `rgba(255, 224, 150, ${tw})`
        : `rgba(255, 248, 214, ${tw * 0.9})`;
      drawFourPointStar(ctx, sx, sy, 2.5 + (i % 3) * 1.6);
      ctx.fill();
    }

    ctx.restore();

    // Window frame & windowsill
    ctx.save();
    ctx.strokeStyle = '#6c5694';
    ctx.lineWidth = Math.max(8, wr * 0.09);
    ctx.beginPath();
    ctx.arc(wx, wy, wr, Math.PI, 0, false);
    ctx.lineTo(wx + wr, winBottom);
    ctx.lineTo(wx - wr, winBottom);
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = '#a48cc9';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Windowsill ledge
    const sillGrad = ctx.createLinearGradient(0, winBottom - 8, 0, winBottom + 16);
    sillGrad.addColorStop(0, '#8d75b5');
    sillGrad.addColorStop(1, '#503d74');
    ctx.fillStyle = sillGrad;
    ctx.beginPath();
    ctx.roundRect(wx - wr * 1.18, winBottom - 6, wr * 2.36, 20, 10);
    ctx.fill();
    ctx.strokeStyle = '#cbb6e8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Billowing sheer curtains on left & right of window
    const sway = Math.sin(t * 1.1) * 7 + curtainSwing * 22;
    [-1, 1].forEach((side) => {
      ctx.save();
      const cx = wx + side * (wr * 1.05);
      const topY = wy - wr * 1.02;
      const botY = winBottom + wr * 0.32;
      const cGrad = ctx.createLinearGradient(cx - side * 20, topY, cx + side * 40, botY);
      cGrad.addColorStop(0, 'rgba(218, 198, 255, 0.34)');
      cGrad.addColorStop(1, 'rgba(155, 134, 214, 0.14)');
      ctx.fillStyle = cGrad;
      ctx.beginPath();
      ctx.moveTo(cx - side * 14, topY);
      ctx.quadraticCurveTo(cx + side * 18, topY + (botY - topY) * 0.35, cx + side * (32 + sway * side * 0.5), botY);
      ctx.quadraticCurveTo(cx + side * (6 + sway * 0.4), botY - 8, cx - side * (16 - sway * 0.35), botY - 12);
      ctx.quadraticCurveTo(cx - side * 4, topY + (botY - topY) * 0.45, cx - side * 14, topY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 245, 224, 0.22)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();

    // 3. Dream-Fest Aurora Celebration Ribbons (soft fading pastel curtain)
    if (state.festTimer > 0) {
      const alpha = Math.min(1, state.festTimer / 1.2) * 0.48;
      const pA = DREAM_PALETTES[state.festDreams[0]] || DREAM_PALETTES.star;
      const pB = DREAM_PALETTES[state.festDreams[1]] || DREAM_PALETTES.ocean;
      ctx.save();
      ctx.globalAlpha = alpha;
      for (let layer = 0; layer < 2; layer++) {
        const topY = layer === 0 ? 0 : h * 0.05;
        const botY = h * (layer === 0 ? 0.42 : 0.34);
        const aurGrad = ctx.createLinearGradient(0, topY, 0, botY);
        aurGrad.addColorStop(0, layer === 0 ? pA.glow : pB.main);
        aurGrad.addColorStop(0.55, layer === 0 ? pB.glow + '88' : pA.accent + '77');
        aurGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = aurGrad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(w, 0);
        for (let x = w; x >= 0; x -= 32) {
          const wave =
            Math.sin(x * 0.007 + t * (2.2 + layer * 0.6) + layer * 1.7) * 28 +
            Math.cos(x * 0.014 - t * 1.5) * 16;
          ctx.lineTo(x, botY + wave);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 4. Bedroom Floor & Baseboard
    const floorY = h * 0.72;
    const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
    floorGrad.addColorStop(0, '#362755');
    floorGrad.addColorStop(0.35, '#291e45');
    floorGrad.addColorStop(1, '#1c1433');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, w, h - floorY);

    // Baseboard trim
    ctx.fillStyle = '#533f7d';
    ctx.fillRect(0, floorY - 6, w, 10);
    ctx.fillStyle = 'rgba(255, 240, 214, 0.14)';
    ctx.fillRect(0, floorY - 6, w, 2);

    // Soft moonbeam pool on the floor
    ctx.save();
    const beamGrad = ctx.createRadialGradient(w * 0.52, floorY + (h - floorY) * 0.4, 20, w * 0.52, floorY + (h - floorY) * 0.4, w * 0.34);
    beamGrad.addColorStop(0, 'rgba(255, 240, 194, 0.14)');
    beamGrad.addColorStop(1, 'rgba(255, 240, 194, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.ellipse(w * 0.52, floorY + (h - floorY) * 0.42, w * 0.34, (h - floorY) * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 5. Furniture & Cozy Spots for Sleepers
    const u = state.unit;

    // 5a. Wooden Storybook Table under Teapot
    const tp = state.spots.teapot;
    ctx.save();
    const tableTopY = tp.y + u * 0.54;
    const tableW = u * 2.15;
    // Shadow
    ctx.fillStyle = 'rgba(10, 6, 26, 0.42)';
    ctx.beginPath();
    ctx.ellipse(tp.x, h * 0.93, tableW * 0.52, u * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs
    ctx.strokeStyle = '#5a3a58';
    ctx.lineWidth = Math.max(7, u * 0.13);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tp.x - tableW * 0.35, tableTopY + 6);
    ctx.lineTo(tp.x - tableW * 0.41, h * 0.92);
    ctx.moveTo(tp.x + tableW * 0.35, tableTopY + 6);
    ctx.lineTo(tp.x + tableW * 0.41, h * 0.92);
    ctx.stroke();
    // Tabletop
    const tblGrad = ctx.createLinearGradient(tp.x, tableTopY - 12, tp.x, tableTopY + 24);
    tblGrad.addColorStop(0, '#9e6b85');
    tblGrad.addColorStop(1, '#663f5d');
    ctx.fillStyle = tblGrad;
    ctx.strokeStyle = '#3b213b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(tp.x - tableW * 0.5, tableTopY - 6, tableW, u * 0.28, 12);
    ctx.fill();
    ctx.stroke();
    // Lacy doily
    ctx.fillStyle = 'rgba(255, 246, 232, 0.85)';
    ctx.beginPath();
    ctx.ellipse(tp.x, tableTopY - 5, tableW * 0.34, u * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 5b. Plush Floor Cushion & Woven Rug under Croissant-Cat
    const cp = state.spots.cat;
    ctx.save();
    // Big woven oval rug
    ctx.fillStyle = '#4c3474';
    ctx.strokeStyle = '#7f5ea8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(cp.x, cp.y + u * 0.42, u * 1.95, u * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = 'rgba(255, 224, 152, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cp.x, cp.y + u * 0.42, u * 1.62, u * 0.43, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Round plump cushion
    const cushGrad = ctx.createRadialGradient(cp.x - u * 0.25, cp.y + u * 0.2, 8, cp.x, cp.y + u * 0.3, u * 1.15);
    cushGrad.addColorStop(0, '#b57ec4');
    cushGrad.addColorStop(1, '#6d448a');
    ctx.fillStyle = cushGrad;
    ctx.strokeStyle = '#3d2254';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cp.x, cp.y + u * 0.32, u * 1.08, u * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 5c. Braided Bedside Mat under Red Boots
    const bp = state.spots.boots;
    ctx.save();
    ctx.fillStyle = '#6b4573';
    ctx.strokeStyle = '#d99ec2';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(bp.x, bp.y + u * 0.48, u * 1.28, u * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 240, 210, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(bp.x, bp.y + u * 0.48, u * 0.92, u * 0.25, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 6. 5-Star Nursery Ceiling Mobile (Visual indicator of swapped dreams!)
    drawCeilingMobile(ctx, w, h, t, state);

    // 7. Ambient Sleepy Dust Motes
    ctx.save();
    for (let i = 0; i < 18; i++) {
      const mx = ((i * 193.7 + t * (8 + (i % 4) * 3)) % (w + 40)) - 20;
      const my = ((i * 97.3 + Math.sin(t * 0.7 + i) * 28) % (h * 0.85)) + 20;
      const ma = 0.14 + 0.16 * Math.sin(t * 1.8 + i * 2.1);
      ctx.fillStyle = `rgba(255, 246, 212, ${ma})`;
      ctx.beginPath();
      ctx.arc(mx, my, 1.5 + (i % 3) * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCeilingMobile(ctx, w, h, t, state) {
    const cx = w * 0.39;
    const topY = 0;
    const barY = Math.min(72, h * 0.105);
    const span = Math.min(200, w * 0.21);
    const allSwapped = state.swappedCount === 5;
    const sway = Math.sin(t * (allSwapped ? 2.4 : 0.9)) * (allSwapped ? 0.08 : 0.03);

    ctx.save();
    ctx.translate(cx, topY);
    ctx.rotate(sway);

    // Center hanger thread
    ctx.strokeStyle = 'rgba(255, 236, 186, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, barY);
    ctx.stroke();

    // Curved mobile hoop
    ctx.strokeStyle = allSwapped ? '#ffe885' : 'rgba(255, 232, 186, 0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-span * 0.5, barY + 10);
    ctx.quadraticCurveTo(0, barY - 12, span * 0.5, barY + 10);
    ctx.stroke();

    // 5 hanging stars (one per sleeper)
    const sleepers = state.sleepers || [];
    sleepers.forEach((sl, idx) => {
      const frac = idx / 4 - 0.5;
      const sx = frac * span;
      const attachY = barY - 1 + Math.abs(frac) * 22;
      const dropLen = 22 + (idx % 2) * 14;
      const sy = attachY + dropLen;
      const isSwapped = sl.dream !== sl.nativeDream;
      const pal = DREAM_PALETTES[sl.dream] || DREAM_PALETTES.star;

      ctx.strokeStyle = 'rgba(255, 240, 210, 0.42)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, attachY);
      ctx.lineTo(sx, sy);
      ctx.stroke();

      ctx.save();
      ctx.translate(sx, sy);
      const spin = isSwapped ? Math.sin(t * 2.6 + idx) * 0.35 : Math.sin(t * 0.9 + idx) * 0.1;
      ctx.rotate(spin);

      if (isSwapped) {
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
        g.addColorStop(0, pal.glow);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
      }

      drawStarShape(ctx, 0, 0, isSwapped ? 11.5 : 8.5, isSwapped ? 5.2 : 4, 5, 0);
      ctx.fillStyle = isSwapped ? pal.main : 'rgba(218, 212, 242, 0.45)';
      ctx.fill();
      ctx.strokeStyle = isSwapped ? '#fffaf0' : 'rgba(255, 248, 232, 0.3)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    });

    ctx.restore();
  }

  function drawPaperGrain(ctx, w, h) {
    const grain = getGrainCanvas();
    const pat = ctx.createPattern(grain, 'repeat');
    if (pat) {
      ctx.save();
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  // =========================================================================
  // ALL 25 SLEEPER × DREAM TRANSFORMATIONS
  // =========================================================================
  function drawSleeper(ctx, sleeperId, dreamType, t, scale, squishX, squishY, excitement, isPortrait) {
    ctx.save();
    const breath = isPortrait ? 0 : Math.sin(t * 2.1 + sleeperId.length) * 0.032;
    const sx = (scale || 1) * (squishX || 1) * (1 - breath * 0.6);
    const sy = (scale || 1) * (squishY || 1) * (1 + breath);
    ctx.scale(sx, sy);

    if (sleeperId === 'teapot') {
      drawTeapot(ctx, dreamType, t, excitement, isPortrait);
    } else if (sleeperId === 'boots') {
      drawBoots(ctx, dreamType, t, excitement, isPortrait);
    } else if (sleeperId === 'cat') {
      drawCroissantCat(ctx, dreamType, t, excitement, isPortrait);
    } else if (sleeperId === 'fish') {
      drawBalloonFish(ctx, dreamType, t, excitement, isPortrait);
    } else if (sleeperId === 'moon') {
      drawSleepingMoon(ctx, dreamType, t, excitement, isPortrait);
    }

    ctx.restore();
  }

  // ---------------- 1. TEAPOT (5 forms) ----------------
  function drawTeapot(ctx, dream, t, excited, isPortrait) {
    ctx.save();

    // Star dream: levitates and tilts pouring starlight!
    let bodyY = 0;
    let bodyRot = 0;
    if (dream === 'star') {
      bodyY = -18 + Math.sin(t * 2.4) * 7;
      bodyRot = 0.24 + Math.sin(t * 1.8) * 0.06;
    } else if (dream === 'dance') {
      bodyY = -Math.abs(Math.sin(t * 5.2)) * 12 - 8;
      bodyRot = Math.sin(t * 5.2) * 0.11;
    }

    ctx.translate(0, bodyY);
    ctx.rotate(bodyRot);

    // Dance dream: two bouncy red tap-dancing boots underneath!
    if (dream === 'dance') {
      const kickL = Math.sin(t * 5.2) * 0.35;
      const kickR = -Math.sin(t * 5.2) * 0.35;
      drawMiniBoot(ctx, -18, 42, 0.78, true, kickL);
      drawMiniBoot(ctx, 18, 42, 0.78, false, kickR);
    }

    // Handle (left)
    ctx.strokeStyle = dream === 'star' ? '#ffe484' : dream === 'ocean' ? '#7be9e2' : '#f2d9f7';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-38, 2, 20, Math.PI * 0.45, Math.PI * 1.55);
    ctx.stroke();
    ctx.strokeStyle = '#49315d';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-38, 2, 24, Math.PI * 0.42, Math.PI * 1.58);
    ctx.stroke();

    // Spout (right)
    ctx.save();
    ctx.fillStyle = dream === 'ocean'
      ? 'rgba(138, 240, 236, 0.72)'
      : dream === 'star'
      ? '#494e9e'
      : dream === 'yarn'
      ? '#f7b96b'
      : '#f7e7f5';
    ctx.strokeStyle = '#49315d';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(30, 8);
    ctx.quadraticCurveTo(54, 6, 58, -18);
    ctx.lineTo(48, -22);
    ctx.quadraticCurveTo(44, -4, 28, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Main Teapot Body
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 6, 40, 34, 0, 0, Math.PI * 2);

    if (dream === 'ocean') {
      // Translucent glass aquarium teapot!
      const g = ctx.createRadialGradient(-12, -8, 6, 0, 6, 42);
      g.addColorStop(0, 'rgba(218, 255, 252, 0.85)');
      g.addColorStop(0.55, 'rgba(104, 224, 224, 0.65)');
      g.addColorStop(1, 'rgba(54, 146, 186, 0.82)');
      ctx.fillStyle = g;
      ctx.fill();

      // Clip interior water + swimming goldfish
      ctx.save();
      ctx.clip();
      ctx.fillStyle = 'rgba(72, 198, 214, 0.48)';
      ctx.beginPath();
      ctx.moveTo(-45, 2);
      ctx.quadraticCurveTo(-15, -4 + Math.sin(t * 3) * 4, 0, 2);
      ctx.quadraticCurveTo(18, 8 - Math.sin(t * 3) * 4, 45, 2);
      ctx.lineTo(45, 45);
      ctx.lineTo(-45, 45);
      ctx.closePath();
      ctx.fill();
      const fx1 = Math.sin(t * 1.8) * 16;
      const fx2 = Math.cos(t * 1.4) * 14;
      drawTinyFish(ctx, fx1, 14 + Math.cos(t * 2.5) * 3, 0.72, '#ff9f6e', Math.cos(t * 1.8) >= 0 ? 1 : -1);
      drawTinyFish(ctx, fx2, 24, 0.56, '#ffd166', -Math.sin(t * 1.4) >= 0 ? 1 : -1);
      ctx.restore();
    } else if (dream === 'star') {
      // Celestial indigo porcelain with gold constellation
      const g = ctx.createRadialGradient(-12, -10, 6, 0, 6, 42);
      g.addColorStop(0, '#6a72cc');
      g.addColorStop(1, '#2f3278');
      ctx.fillStyle = g;
      ctx.fill();

      ctx.save();
      ctx.clip();
      ctx.strokeStyle = 'rgba(255, 232, 133, 0.6)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-20, 14);
      ctx.lineTo(-6, 22);
      ctx.lineTo(14, 16);
      ctx.lineTo(24, 24);
      ctx.stroke();
      [[-20, 14], [-6, 22], [14, 16], [24, 24]].forEach(([sx, sy]) => {
        ctx.fillStyle = '#fff5b8';
        drawFourPointStar(ctx, sx, sy, 4.2);
        ctx.fill();
      });
      ctx.restore();
    } else if (dream === 'yarn') {
      // Warm golden cat-striped teapot!
      const g = ctx.createRadialGradient(-12, -10, 6, 0, 6, 42);
      g.addColorStop(0, '#ffe0a6');
      g.addColorStop(0.65, '#f5b363');
      g.addColorStop(1, '#d68240');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = 'rgba(166, 86, 36, 0.45)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      [-10, 0, 10].forEach((sx, idx) => {
        ctx.beginPath();
        ctx.moveTo(sx, -24);
        ctx.lineTo(sx, idx === 1 ? -11 : -14);
        ctx.stroke();
      });
      ctx.restore();
    } else {
      // Classic cozy porcelain lavender-cream teapot
      const g = ctx.createRadialGradient(-12, -10, 6, 0, 6, 42);
      g.addColorStop(0, '#fff7f0');
      g.addColorStop(0.65, dream === 'dance' ? '#ffd9e2' : '#ecd9f7');
      g.addColorStop(1, dream === 'dance' ? '#f59ab2' : '#c6a7e2');
      ctx.fillStyle = g;
      ctx.fill();
    }

    ctx.strokeStyle = '#49315d';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Specular highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.beginPath();
    ctx.ellipse(-18, -8, 10, 5.5, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Cat ears & whiskers for yarn dream
    if (dream === 'yarn') {
      drawCatEars(ctx, -26, 20, '#f5b363', '#ffa8be');
      ctx.strokeStyle = '#5a3520';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.moveTo(side * 22, 7);
        ctx.lineTo(side * 35, 4);
        ctx.moveTo(side * 22, 12);
        ctx.lineTo(side * 34, 14);
        ctx.stroke();
      });
    }

    // Lid (clacks in dance dream, bobs softly otherwise!)
    const lidPop = dream === 'dance' ? -Math.abs(Math.sin(t * 5.2)) * 10 : Math.sin(t * 2.8) * 2.5;
    const lidRot = dream === 'dance' ? Math.sin(t * 5.2) * 0.22 : 0;
    drawTeapotLid(ctx, 0, -26 + lidPop, 1.05, lidRot);

    // Sleepy face
    drawSleepyFace(ctx, 0, 6, 0.95, dream === 'star' ? 'rgba(255,210,130,0.55)' : 'rgba(255,130,162,0.52)', 1, excited);

    // Spout effects!
    if (!isPortrait) {
      if (dream === 'tea') {
        // Soft rising heart-steam
        for (let i = 0; i < 3; i++) {
          const phase = (t * 0.7 + i * 0.33) % 1;
          ctx.save();
          ctx.globalAlpha = (1 - phase) * 0.75;
          ctx.fillStyle = '#fff5eb';
          drawHeart(ctx, 56 + Math.sin(phase * 5 + i) * 7, -26 - phase * 34, 6 + phase * 5);
          ctx.fill();
          ctx.restore();
        }
      } else if (dream === 'yarn') {
        // Orbiting yarn ball spooled from spout
        const bx = 66 + Math.cos(t * 2.2) * 8;
        const by = -28 + Math.sin(t * 2.2) * 8;
        ctx.strokeStyle = '#ff9ec7';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(54, -20);
        ctx.quadraticCurveTo(60, -10, bx, by);
        ctx.stroke();
        drawMiniYarnBall(ctx, bx, by, 10, t, false);
      } else if (dream === 'ocean') {
        for (let i = 0; i < 3; i++) {
          const p = (t * 0.8 + i * 0.33) % 1;
          ctx.save();
          ctx.globalAlpha = 1 - p;
          ctx.fillStyle = 'rgba(180, 255, 250, 0.45)';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(58 + p * 14, -26 - p * 36, 4 + p * 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      } else if (dream === 'star') {
        // Pouring golden starlight waterfall!
        ctx.save();
        const wf = ctx.createLinearGradient(56, -20, 62, 55);
        wf.addColorStop(0, 'rgba(255, 245, 175, 0.85)');
        wf.addColorStop(1, 'rgba(255, 230, 130, 0)');
        ctx.strokeStyle = wf;
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(54, -20);
        ctx.quadraticCurveTo(72, 10, 52, 56);
        ctx.stroke();
        for (let i = 0; i < 4; i++) {
          const p = (t * 1.1 + i * 0.25) % 1;
          ctx.fillStyle = '#fff9c4';
          drawFourPointStar(ctx, 56 + Math.sin(p * 3) * 10, -18 + p * 70, 5.5 * (1 - p * 0.4));
          ctx.fill();
        }
        ctx.restore();
      } else if (dream === 'dance') {
        const p = (t * 1.1) % 1;
        ctx.save();
        ctx.globalAlpha = 1 - p;
        drawMusicNote(ctx, 62 + p * 10, -24 - p * 26, 0.85, '#ffd166');
        ctx.restore();
      }
    }

    ctx.restore();
  }

  // ---------------- 2. RED BOOTS (5 forms) ----------------
  function drawBoots(ctx, dream, t, excited, isPortrait) {
    ctx.save();

    if (dream === 'star') {
      // Upside-down zero-gravity boots walking on a puffy starry cloud!
      const fy = -20 + Math.sin(t * 2) * 7;
      ctx.translate(0, fy);

      // Puffy starry cloud ABOVE them
      ctx.save();
      ctx.fillStyle = '#f5efff';
      ctx.strokeStyle = '#6c56b8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(-24, -26, 17, 0, Math.PI * 2);
      ctx.arc(0, -34, 22, 0, Math.PI * 2);
      ctx.arc(24, -26, 17, 0, Math.PI * 2);
      ctx.arc(0, -20, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffe885';
      drawFourPointStar(ctx, -18, -30, 5);
      ctx.fill();
      drawFourPointStar(ctx, 18, -28, 4.5);
      ctx.fill();
      ctx.restore();

      // Upside-down red boots tip-toeing on the underside of the cloud!
      const stepL = Math.sin(t * 2.8) * 5;
      const stepR = -Math.sin(t * 2.8) * 5;
      ctx.save();
      ctx.scale(1, -1);
      drawSingleHeroBoot(ctx, -18, -4 + stepL, 0.9, true, 'star', t, excited);
      drawSingleHeroBoot(ctx, 20, -4 + stepR, 0.9, false, 'star', t, excited);
      ctx.restore();

      ctx.restore();
      return;
    }

    if (dream === 'ocean') {
      // Swimming mermaid boots floating through the air!
      const swimY = -12 + Math.sin(t * 2.2) * 10;
      const swimX = Math.cos(t * 1.4) * 8;
      ctx.translate(swimX, swimY);
      ctx.rotate(Math.sin(t * 2.2) * 0.12);
      drawMermaidFin(ctx, -38, 6, 0.95, Math.PI + Math.sin(t * 4.5) * 0.25, '#79ede2');
      drawMermaidFin(ctx, 38, 6, 0.95, Math.sin(t * 4.5) * 0.25, '#96f2ff');
      drawSingleHeroBoot(ctx, -19, 4, 0.95, true, 'ocean', t, excited);
      drawSingleHeroBoot(ctx, 19, 4, 0.95, false, 'ocean', t, excited);
      ctx.restore();
      return;
    }

    // Standard paired positioning with dream-specific motion
    const tapL = dream === 'dance' ? Math.max(0, Math.sin(t * 4.4)) * -8 : dream === 'yarn' ? Math.abs(Math.sin(t * 3.2)) * -7 : 0;
    const tapR = dream === 'dance' ? Math.max(0, -Math.sin(t * 4.4)) * -8 : dream === 'yarn' ? Math.abs(Math.cos(t * 3.2)) * -7 : 0;

    if (dream === 'yarn') {
      // Cute swishing cat tails behind the fluffy slippers!
      [-1, 1].forEach((side) => {
        ctx.save();
        ctx.strokeStyle = '#f5b363';
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(side * 28, 12);
        ctx.quadraticCurveTo(side * 46, -2 + Math.sin(t * 3.5 + side) * 8, side * 38, -20);
        ctx.stroke();
        ctx.restore();
      });
    }

    drawSingleHeroBoot(ctx, -21, 8 + tapL, 1.0, true, dream, t, excited);
    drawSingleHeroBoot(ctx, 21, 8 + tapR, 1.0, false, dream, t, excited);

    if (dream === 'tea' && !isPortrait) {
      // Rising steam curls from the teacup-boots!
      [-21, 21].forEach((bx, idx) => {
        const p = (t * 0.7 + idx * 0.45) % 1;
        ctx.save();
        ctx.globalAlpha = (1 - p) * 0.7;
        ctx.strokeStyle = '#fff4e6';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx, -26 - p * 8);
        ctx.quadraticCurveTo(bx - 7, -36 - p * 18, bx + 4, -48 - p * 26);
        ctx.stroke();
        ctx.restore();
      });
    }

    ctx.restore();
  }

  function drawSingleHeroBoot(ctx, x, y, s, flip, dream, t, excited) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale((flip ? -1 : 1) * s, s);

    // Teacup saucer & handle for tea dream!
    if (dream === 'tea') {
      ctx.fillStyle = '#fff4e4';
      ctx.strokeStyle = '#5c3c66';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(2, 24, 24, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Teacup handle
      ctx.strokeStyle = '#f7d8eb';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(-15, -4, 10, Math.PI * 0.5, Math.PI * 1.5);
      ctx.stroke();
      ctx.strokeStyle = '#5c3c66';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-15, -4, 12.5, Math.PI * 0.48, Math.PI * 1.52);
      ctx.stroke();
    }

    // Boot silhouette
    const g = ctx.createLinearGradient(-15, -24, 24, 22);
    if (dream === 'tea') {
      g.addColorStop(0, '#fff6f0');
      g.addColorStop(1, '#f4c6d8');
    } else if (dream === 'yarn') {
      g.addColorStop(0, '#ffd89e');
      g.addColorStop(1, '#e69755');
    } else if (dream === 'ocean') {
      g.addColorStop(0, '#ff8aa6');
      g.addColorStop(1, '#6dd6df');
    } else {
      g.addColorStop(0, '#ff788e');
      g.addColorStop(1, '#d93758');
    }

    ctx.fillStyle = g;
    ctx.strokeStyle = '#4a1b34';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-14, -22);
    ctx.lineTo(8, -22);
    ctx.lineTo(9, 0);
    ctx.quadraticCurveTo(25, 2, 25, 14);
    ctx.quadraticCurveTo(25, 21, 15, 21);
    ctx.lineTo(-14, 21);
    ctx.quadraticCurveTo(-17, 21, -17, 16);
    ctx.lineTo(-14, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sole
    if (dream !== 'tea') {
      ctx.fillStyle = '#54243e';
      ctx.beginPath();
      ctx.roundRect(-17, 17, 42, 6, 3);
      ctx.fill();
    }

    // Top collar / tea rim / yarn fluff
    if (dream === 'tea') {
      ctx.fillStyle = '#e89d6b';
      ctx.beginPath();
      ctx.ellipse(-3, -21, 11, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff5e4';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else if (dream === 'yarn') {
      // Fluffy pom-pom cuff & cat ears
      ctx.fillStyle = '#fff3e2';
      ctx.strokeStyle = '#5a3520';
      ctx.lineWidth = 2;
      for (let i = -12; i <= 8; i += 6.5) {
        ctx.beginPath();
        ctx.arc(i, -22, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Cute kitty ears on toe
      ctx.fillStyle = '#f5b363';
      ctx.beginPath();
      ctx.moveTo(10, 3);
      ctx.lineTo(14, -7);
      ctx.lineTo(19, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = '#fff3df';
      ctx.strokeStyle = '#4a1b34';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-16, -26, 26, 8, 4);
      ctx.fill();
      ctx.stroke();
      // Yellow laces
      ctx.strokeStyle = '#ffe484';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(4, -12);
      ctx.lineTo(11, -12);
      ctx.moveTo(4, -5);
      ctx.lineTo(11, -5);
      ctx.stroke();
    }

    // Cute sleepy closed eye on each boot
    ctx.strokeStyle = '#3c2a4d';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (excited) {
      ctx.arc(-2, 4, 4, Math.PI * 1.1, Math.PI * 1.9);
    } else {
      ctx.arc(-2, 2, 4, Math.PI * 0.15, Math.PI * 0.85);
    }
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 150, 180, 0.5)';
    ctx.beginPath();
    ctx.arc(-7, 6, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // ---------------- 3. CROISSANT-CAT (5 forms) ----------------
  function drawCroissantCat(ctx, dream, t, excited, isPortrait) {
    ctx.save();

    if (dream === 'star') {
      // Glowing Crescent-Moon Cat floating high in zero-gravity!
      const fy = -24 + Math.sin(t * 2.1) * 9;
      ctx.translate(0, fy);
      ctx.rotate(Math.sin(t * 1.5) * 0.14);

      // Soft starlight glow
      const halo = ctx.createRadialGradient(0, 0, 12, 0, 0, 60);
      halo.addColorStop(0, 'rgba(255, 238, 148, 0.45)');
      halo.addColorStop(1, 'rgba(255, 238, 148, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 60, 0, Math.PI * 2);
      ctx.fill();

      // Orbiting mini stars
      for (let i = 0; i < 4; i++) {
        const a = t * 1.4 + i * (Math.PI / 2);
        ctx.fillStyle = '#fff7bd';
        drawFourPointStar(ctx, Math.cos(a) * 48, Math.sin(a) * 32, 5.5);
        ctx.fill();
      }
    } else if (dream === 'dance') {
      // Standing tall and groovy on 4 tiny red tap-shoes!
      const hop = -Math.abs(Math.sin(t * 5.0)) * 10 - 12;
      ctx.translate(0, hop);
      ctx.rotate(Math.sin(t * 5.0) * 0.08);
      const s = Math.sin(t * 5.0);
      drawMiniBoot(ctx, -32, 34, 0.65, true, s * 0.35);
      drawMiniBoot(ctx, -12, 36, 0.65, true, -s * 0.35);
      drawMiniBoot(ctx, 12, 36, 0.65, false, s * 0.35);
      drawMiniBoot(ctx, 32, 34, 0.65, false, -s * 0.35);
    } else if (dream === 'ocean') {
      // Floating Mer-Cat with bubble helmet & mermaid fin!
      const fy = -16 + Math.sin(t * 2.3) * 8;
      ctx.translate(0, fy);
      ctx.rotate(Math.sin(t * 1.8) * 0.07);
      drawMermaidFin(ctx, 34, 4, 1.15, Math.sin(t * 4.2) * 0.22 - 0.15, '#79ede2');
    }

    // Curled tail (for non-ocean)
    if (dream !== 'ocean') {
      ctx.save();
      ctx.strokeStyle = dream === 'star' ? '#ffe582' : dream === 'tea' ? '#f7dff0' : '#e89d4f';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(32, 10);
      ctx.quadraticCurveTo(50, 2 + Math.sin(t * 2.5) * 6, 44, -14);
      ctx.stroke();
      ctx.strokeStyle = '#5a3520';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
    }

    // Croissant-shaped curved cat body
    ctx.save();
    const g = ctx.createRadialGradient(-8, -10, 6, 0, 6, 52);
    if (dream === 'star') {
      g.addColorStop(0, '#fff9c4');
      g.addColorStop(0.65, '#ffe074');
      g.addColorStop(1, '#e8a838');
    } else if (dream === 'ocean') {
      g.addColorStop(0, '#ffe8b8');
      g.addColorStop(0.65, '#9be8e0');
      g.addColorStop(1, '#58b3c9');
    } else if (dream === 'tea') {
      g.addColorStop(0, '#fff6eb');
      g.addColorStop(0.7, '#f7d6e6');
      g.addColorStop(1, '#d9a4c6');
    } else {
      g.addColorStop(0, '#ffe4a8');
      g.addColorStop(0.6, '#f6b35e');
      g.addColorStop(1, '#cf7934');
    }
    ctx.fillStyle = g;
    ctx.strokeStyle = dream === 'star' ? '#7a5820' : '#5c341d';
    ctx.lineWidth = 3;

    // Plump crescent-croissant body curve
    ctx.beginPath();
    ctx.ellipse(0, 6, 44, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Flaky croissant ridges
    ctx.strokeStyle = dream === 'star' ? 'rgba(204, 145, 32, 0.45)' : 'rgba(138, 69, 25, 0.35)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(8, 8, 22, -Math.PI * 0.55, Math.PI * 0.45);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(22, 10, 17, -Math.PI * 0.5, Math.PI * 0.45);
    ctx.stroke();
    ctx.restore();

    // Cat head on the left-center of the croissant!
    ctx.save();
    ctx.translate(-14, -4);
    const headCol = dream === 'star' ? '#ffe785' : dream === 'tea' ? '#fff2f6' : '#f7ba6a';
    drawCatEars(ctx, -18, 15, headCol, '#ff9eb8');

    ctx.fillStyle = headCol;
    ctx.strokeStyle = '#5c341d';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Whiskers
    ctx.strokeStyle = '#5c341d';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(side * 16, 2);
      ctx.lineTo(side * 28, -1);
      ctx.moveTo(side * 16, 6);
      ctx.lineTo(side * 27, 8);
      ctx.stroke();
    });

    // Sleepy cat face
    drawSleepyFace(ctx, 0, 1, 0.82, 'rgba(255, 130, 165, 0.55)', 1.0, excited);

    // Teapot lid hat for tea dream!
    if (dream === 'tea') {
      drawTeapotLid(ctx, 0, -21, 0.78, -0.1);
    }

    // Translucent glass bubble-helmet for ocean dream!
    if (dream === 'ocean') {
      ctx.fillStyle = 'rgba(190, 252, 255, 0.24)';
      ctx.strokeStyle = 'rgba(220, 255, 255, 0.85)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, -2, 31, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.beginPath();
      ctx.ellipse(-11, -14, 8, 4, -0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Native yarn dream: orbiting mini yarn-planet
    if (dream === 'yarn' && !isPortrait) {
      const ox = 28 + Math.cos(t * 1.7) * 14;
      const oy = -28 + Math.sin(t * 1.7) * 6;
      drawMiniYarnBall(ctx, ox, oy, 10, t, true);
    }

    // Tea dream: gentle steam curl rising off its warm back
    if (dream === 'tea' && !isPortrait) {
      const p = (t * 0.65) % 1;
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.7;
      ctx.fillStyle = '#fff5eb';
      drawHeart(ctx, 20 + Math.sin(p * 4) * 5, -24 - p * 26, 5 + p * 4);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  // ---------------- 4. BALLOON-FISH (5 forms) ----------------
  function drawBalloonFish(ctx, dream, t, excited, isPortrait) {
    ctx.save();
    const bob = Math.sin(t * 2.0) * 7;
    ctx.translate(0, bob);

    // Outer habitat sphere / teacup-globe
    if (dream === 'tea') {
      // Cozy floating porcelain teacup-globe!
      ctx.save();
      // Handle
      ctx.strokeStyle = '#fff3e8';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(44, 2, 16, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
      ctx.strokeStyle = '#5c3c66';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(44, 2, 19.5, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();

      // Cup body
      const cg = ctx.createLinearGradient(-40, -18, 40, 38);
      cg.addColorStop(0, 'rgba(255, 240, 232, 0.85)');
      cg.addColorStop(1, 'rgba(244, 184, 202, 0.88)');
      ctx.fillStyle = cg;
      ctx.strokeStyle = '#5c3c66';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-42, -10);
      ctx.quadraticCurveTo(-40, 38, 0, 38);
      ctx.quadraticCurveTo(40, 38, 42, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Saucer
      ctx.fillStyle = '#fff5e8';
      ctx.beginPath();
      ctx.ellipse(0, 41, 46, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (dream === 'ocean') {
      // Shimmering floating water-bubble around the fish
      const bg = ctx.createRadialGradient(-16, -18, 8, 0, 0, 52);
      bg.addColorStop(0, 'rgba(224, 255, 255, 0.36)');
      bg.addColorStop(0.7, 'rgba(104, 218, 234, 0.20)');
      bg.addColorStop(1, 'rgba(155, 248, 255, 0.52)');
      ctx.fillStyle = bg;
      ctx.strokeStyle = 'rgba(210, 255, 255, 0.72)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 50, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.ellipse(-18, -22, 13, 6, -0.55, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dance dream: two comical cherry-red boots kicking underneath!
    if (dream === 'dance') {
      const k = Math.sin(t * 5.4) * 0.4;
      drawMiniBoot(ctx, -14, 34, 0.78, true, k);
      drawMiniBoot(ctx, 14, 34, 0.78, false, -k);
    }

    // Tail fin (left side)
    ctx.save();
    const tailWag = Math.sin(t * 3.8) * 0.22;
    ctx.translate(-30, 0);
    ctx.rotate(tailWag);
    ctx.fillStyle = dream === 'star'
      ? '#4b55a8'
      : dream === 'yarn'
      ? '#f7b96b'
      : '#ff9ebb';
    ctx.strokeStyle = '#472a57';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.quadraticCurveTo(-16, -24, -24, -14);
    ctx.quadraticCurveTo(-14, 0, -24, 14);
    ctx.quadraticCurveTo(-16, 24, 4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Chubby fish body
    ctx.save();
    const fg = ctx.createRadialGradient(-8, -10, 5, 0, 0, 36);
    if (dream === 'star') {
      fg.addColorStop(0, '#5a63c2');
      fg.addColorStop(1, '#232663');
    } else if (dream === 'yarn') {
      fg.addColorStop(0, '#ffe3a8');
      fg.addColorStop(1, '#e8984c');
    } else if (dream === 'dance') {
      fg.addColorStop(0, '#ffb4c6');
      fg.addColorStop(1, '#ff7796');
    } else {
      fg.addColorStop(0, '#a8f8ef');
      fg.addColorStop(0.65, '#6cd4df');
      fg.addColorStop(1, '#4c9ec4');
    }
    ctx.fillStyle = fg;
    ctx.strokeStyle = dream === 'star' ? '#ffe885' : '#3a2a54';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(2, 0, 34, 27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Constellation lines inside fish for star dream!
    if (dream === 'star') {
      ctx.strokeStyle = 'rgba(255, 236, 150, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-18, -4);
      ctx.lineTo(-4, -12);
      ctx.lineTo(12, -6);
      ctx.lineTo(6, 12);
      ctx.lineTo(-12, 10);
      ctx.closePath();
      ctx.stroke();
      [[-18, -4], [-4, -12], [12, -6], [6, 12], [-12, 10]].forEach(([sx, sy]) => {
        ctx.fillStyle = '#fff9c4';
        drawFourPointStar(ctx, sx, sy, 4.5);
        ctx.fill();
      });
    } else if (dream === 'yarn') {
      // Tabby cat stripes + ears + whiskers (literally a Cat-Fish!)
      ctx.strokeStyle = 'rgba(155, 76, 26, 0.42)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-10, -24);
      ctx.lineTo(-10, -10);
      ctx.moveTo(0, -26);
      ctx.lineTo(0, -11);
      ctx.stroke();
      drawCatEars(ctx, -22, 14, '#f5b363', '#ffa8be');
      ctx.strokeStyle = '#5a3520';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(22, 2);
      ctx.lineTo(36, -2);
      ctx.moveTo(22, 7);
      ctx.lineTo(35, 10);
      ctx.stroke();
    } else {
      // Cute dorsal fin
      ctx.fillStyle = '#ff9ebb';
      ctx.strokeStyle = '#472a57';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-8, -25);
      ctx.quadraticCurveTo(2, -39, 14, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Tea dream: cute little teapot lid hat!
    if (dream === 'tea') {
      drawTeapotLid(ctx, 2, -26, 0.72, 0.08);
    }

    // Side fluttering fin
    ctx.save();
    ctx.translate(2, 6);
    ctx.rotate(Math.sin(t * 4.2) * 0.3);
    ctx.fillStyle = dream === 'star' ? '#ffe885' : '#ffd0df';
    ctx.strokeStyle = '#472a57';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-6, 4, 11, 6, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Sleepy fish eye & cheek
    drawSleepyFace(ctx, 14, -2, 0.72, 'rgba(255, 130, 165, 0.55)', 0.9, excited);

    ctx.restore();

    // Yarn dream: batting a yarn planet with its tail!
    if (dream === 'yarn' && !isPortrait) {
      const yx = -46 + Math.sin(t * 2.5) * 6;
      const yy = -18 + Math.cos(t * 2.5) * 6;
      drawMiniYarnBall(ctx, yx, yy, 10, t, true);
    }

    ctx.restore();
  }

  // ---------------- 5. THE SLEEPING MOON (5 forms) ----------------
  function drawSleepingMoon(ctx, dream, t, excited, isPortrait) {
    ctx.save();

    // Dance dream: swings happily left-and-right like a musical pendulum!
    const swing = dream === 'dance' ? Math.sin(t * 3.2) * 0.24 : Math.sin(t * 1.1) * 0.05;
    ctx.rotate(swing);

    // Soft lunar aura
    const aura = ctx.createRadialGradient(0, 0, 18, 0, 0, 74);
    const pal = DREAM_PALETTES[dream] || DREAM_PALETTES.star;
    aura.addColorStop(0, pal.glow + '55');
    aura.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fill();

    // Dance dream: two dangling cherry-red boots kicking below the crescent!
    if (dream === 'dance') {
      const k = Math.sin(t * 5.2) * 0.35;
      drawMiniBoot(ctx, -10, 56, 0.85, true, k);
      drawMiniBoot(ctx, 18, 54, 0.85, false, -k);
    }

    // Tea dream: curved porcelain spout on the right horn pouring milky-tea!
    if (dream === 'tea') {
      ctx.save();
      ctx.fillStyle = '#fff5e8';
      ctx.strokeStyle = '#5a3a66';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(20, 22);
      ctx.quadraticCurveTo(44, 24, 48, 4);
      ctx.lineTo(39, 1);
      ctx.quadraticCurveTo(36, 14, 18, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (!isPortrait) {
        const teaStream = ctx.createLinearGradient(44, 6, 48, 72);
        teaStream.addColorStop(0, 'rgba(255, 232, 200, 0.8)');
        teaStream.addColorStop(1, 'rgba(255, 205, 195, 0)');
        ctx.strokeStyle = teaStream;
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(45, 6);
        ctx.quadraticCurveTo(56, 32, 44, 68);
        ctx.stroke();
        drawSugarCube(ctx, 48, 22 + ((t * 28) % 34), 8, t * 2);
      }
      ctx.restore();
    }

    // Main Crescent Moon Path (clean plump storybook crescent facing right!)
    ctx.save();
    const moonR = 52;
    const hornA = 0.64;
    ctx.beginPath();
    ctx.arc(0, 0, moonR, hornA, Math.PI * 2 - hornA, false);
    ctx.bezierCurveTo(
      moonR * 0.14,
      -moonR * 0.36,
      moonR * 0.14,
      moonR * 0.36,
      Math.cos(hornA) * moonR,
      Math.sin(hornA) * moonR
    );
    ctx.closePath();

    if (dream === 'ocean') {
      // Crystal Aquarium Moon filled with turquoise water & tiny fish!
      const mg = ctx.createRadialGradient(-16, -12, 8, 0, 0, 56);
      mg.addColorStop(0, '#ccfdfa');
      mg.addColorStop(0.55, '#66d6e2');
      mg.addColorStop(1, '#2b89b0');
      ctx.fillStyle = mg;
      ctx.fill();

      ctx.save();
      ctx.clip();
      ctx.fillStyle = 'rgba(25, 118, 165, 0.38)';
      ctx.beginPath();
      ctx.moveTo(-58, 6);
      ctx.quadraticCurveTo(-24, -4 + Math.sin(t * 2.5) * 6, 0, 8);
      ctx.quadraticCurveTo(22, 18 - Math.sin(t * 2.5) * 6, 56, 6);
      ctx.lineTo(56, 60);
      ctx.lineTo(-58, 60);
      ctx.closePath();
      ctx.fill();
      drawTinyFish(ctx, -20 + Math.sin(t * 1.5) * 14, 18, 0.7, '#ffe082', Math.cos(t * 1.5) >= 0 ? 1 : -1);
      drawTinyFish(ctx, -14 + Math.cos(t * 1.2) * 12, -16, 0.58, '#ff9ebb', -Math.sin(t * 1.2) >= 0 ? 1 : -1);
      ctx.restore();
    } else if (dream === 'yarn') {
      // Cozy Knitted Yarn-Moon!
      const mg = ctx.createRadialGradient(-18, -14, 8, 0, 0, 56);
      mg.addColorStop(0, '#ffe3f0');
      mg.addColorStop(0.6, '#ffb2cc');
      mg.addColorStop(1, '#e07da3');
      ctx.fillStyle = mg;
      ctx.fill();

      ctx.save();
      ctx.clip();
      ctx.strokeStyle = 'rgba(255, 246, 224, 0.52)';
      ctx.lineWidth = 3;
      for (let i = -40; i <= 40; i += 12) {
        ctx.beginPath();
        ctx.arc(-20, i, 38, -0.8, 0.8);
        ctx.stroke();
      }
      ctx.restore();
    } else if (dream === 'tea') {
      // Porcelain Teapot-Moon!
      const mg = ctx.createRadialGradient(-16, -14, 8, 0, 0, 56);
      mg.addColorStop(0, '#fff9f2');
      mg.addColorStop(0.65, '#f8dce8');
      mg.addColorStop(1, '#d7acc9');
      ctx.fillStyle = mg;
      ctx.fill();
    } else {
      // Classic lush butter-gold Moon
      const mg = ctx.createRadialGradient(-18, -16, 6, 0, 0, 56);
      mg.addColorStop(0, '#fff9cc');
      mg.addColorStop(0.6, '#ffe175');
      mg.addColorStop(1, '#f0b247');
      ctx.fillStyle = mg;
      ctx.fill();
    }

    ctx.strokeStyle = dream === 'ocean' ? '#255a7d' : '#6e4c2e';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // Cute soft moon crater dimples (when star or dance)
    if (dream === 'star' || dream === 'dance') {
      ctx.fillStyle = 'rgba(220, 152, 52, 0.28)';
      ctx.beginPath();
      ctx.arc(-28, -22, 6, 0, Math.PI * 2);
      ctx.arc(-32, 18, 4.5, 0, Math.PI * 2);
      ctx.arc(-10, 34, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dream-specific hats & accessories on the Moon
    if (dream === 'star') {
      // Cozy starry nightcap on upper horn
      ctx.save();
      ctx.translate(-8, -44);
      ctx.rotate(-0.25 + Math.sin(t * 1.5) * 0.06);
      ctx.fillStyle = '#6b67cc';
      ctx.strokeStyle = '#382f6e';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-18, 6);
      ctx.quadraticCurveTo(-4, -22, 26, -18);
      ctx.quadraticCurveTo(10, -2, 16, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff5d6';
      ctx.beginPath();
      ctx.arc(28, -17, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (dream === 'tea') {
      drawTeapotLid(ctx, -6, -48, 0.9, -0.15);
    } else if (dream === 'yarn') {
      drawCatEars(ctx, -40, 14, '#ffb2cc', '#fff0d6');
      // Dangling yarn ball from lower chin!
      ctx.strokeStyle = '#ffe599';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(14, 38);
      ctx.quadraticCurveTo(22, 52, 18 + Math.sin(t * 2.2) * 5, 62);
      ctx.stroke();
      drawMiniYarnBall(ctx, 18 + Math.sin(t * 2.2) * 5, 64, 9.5, t, false);
    }

    // Peaceful Moon face (positioned on the plump inner crescent!)
    drawSleepyFace(ctx, -18, 2, 0.92, 'rgba(255, 138, 160, 0.55)', 1.05, excited);

    ctx.restore();
  }

  // =========================================================================
  // WOBBLY TRANSLUCENT SOAP-JELLY DREAM BUBBLE + ANIMATED MINI-SCENE
  // =========================================================================
  function drawDreamBubble(ctx, x, y, r, dreamType, t, isDragged, highlightPulse) {
    const pal = DREAM_PALETTES[dreamType] || DREAM_PALETTES.star;
    ctx.save();
    ctx.translate(x, y);

    const pulse = 1 + (highlightPulse || 0) * 0.14;
    ctx.scale(pulse, pulse);

    // Outer glow when dragged or highlighted
    if (isDragged || highlightPulse > 0.05) {
      const g = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.65);
      g.addColorStop(0, pal.glow + '88');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.65, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wobbly soap-jelly perimeter
    const segs = 36;
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const wob =
        Math.sin(a * 3 + t * 2.6) * (isDragged ? 3.2 : 1.9) +
        Math.cos(a * 2 - t * 2.1) * (isDragged ? 2.4 : 1.4);
      const rr = r + wob;
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    const bg = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.12, 0, 0, r * 1.08);
    bg.addColorStop(0, 'rgba(255, 255, 255, 0.56)');
    bg.addColorStop(0.45, pal.main + '55');
    bg.addColorStop(0.85, pal.glow + '88');
    bg.addColorStop(1, pal.rim + 'dd');
    ctx.fillStyle = bg;
    ctx.fill();

    ctx.strokeStyle = isDragged ? '#ffffff' : pal.rim;
    ctx.lineWidth = isDragged ? 3.5 : 2.5;
    ctx.stroke();

    // Animated miniature dream icon inside the bubble
    drawDreamIcon(ctx, dreamType, r * 0.62, t);

    // Pearlescent soap-bubble highlight arcs
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.34, -r * 0.38, r * 0.26, r * 0.13, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(r * 0.35, r * 0.34, r * 0.08, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawDreamIcon(ctx, dreamType, s, t) {
    ctx.save();
    const sc = s / 26;
    ctx.scale(sc, sc);

    if (dreamType === 'tea') {
      // Cute floating teacup + heart steam + sugar cube
      ctx.fillStyle = '#fff5ea';
      ctx.strokeStyle = '#5a3a66';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-15, -3);
      ctx.quadraticCurveTo(-14, 15, 0, 15);
      ctx.quadraticCurveTo(14, 15, 15, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(15, 4, 5.5, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
      ctx.fillStyle = '#f497a9';
      drawHeart(ctx, -2 + Math.sin(t * 2.5) * 2.5, -11 - Math.abs(Math.sin(t * 2)) * 3, 6);
      ctx.fill();
      drawSugarCube(ctx, 11, -11 + Math.cos(t * 2.5) * 2.5, 8.5, 0.25);
    } else if (dreamType === 'dance') {
      // Mini dancing boots + bouncy music note
      const b = Math.sin(t * 4.5) * 3;
      drawMiniBoot(ctx, -9, 6 + b, 0.55, true, -0.15);
      drawMiniBoot(ctx, 9, 6 - b, 0.55, false, 0.15);
      drawMusicNote(ctx, 0, -11 + Math.cos(t * 4.5) * 2, 0.72, '#ffe885');
    } else if (dreamType === 'yarn') {
      // Fuzzy Saturn-ringed yarn planet
      drawMiniYarnBall(ctx, 0, 1, 13.5, t, true);
    } else if (dreamType === 'ocean') {
      // Shimmering aqua wave + tiny fish + bubbles
      drawTinyFish(ctx, Math.sin(t * 2.2) * 4, 2 + Math.cos(t * 2.2) * 3, 1.1, '#ff9ebb', 1);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.arc(13, -10 - (t * 4 % 6), 3.2, 0, Math.PI * 2);
      ctx.arc(17, -4, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (dreamType === 'star') {
      // Golden crescent & twinkling stars
      ctx.save();
      ctx.rotate(Math.sin(t * 1.8) * 0.12);
      ctx.fillStyle = '#ffe87c';
      ctx.strokeStyle = '#7a5820';
      ctx.lineWidth = 2;
      const cr = 14;
      const ha = 0.68;
      ctx.beginPath();
      ctx.arc(-2, 1, cr, ha, Math.PI * 2 - ha, false);
      ctx.bezierCurveTo(0, -4, 0, 6, -2 + Math.cos(ha) * cr, 1 + Math.sin(ha) * cr);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#fffce0';
      drawFourPointStar(ctx, 11, -10, 6 + Math.sin(t * 3.5) * 1.2);
      ctx.fill();
      drawFourPointStar(ctx, 12, 10, 4.2);
      ctx.fill();
    }

    ctx.restore();
  }

  // =========================================================================
  // INTERACTIVE PLAYABLE DREAM-TOYS
  // =========================================================================
  function drawToy(ctx, toy, t) {
    ctx.save();
    ctx.translate(toy.x, toy.y);
    const s = toy.scale * (1 + Math.sin(t * 4 + toy.seed) * 0.06);
    ctx.scale(s, s);
    ctx.rotate(toy.rot);

    if (toy.dream === 'tea') {
      if (toy.variant === 0) {
        drawSugarCube(ctx, 0, 0, 26, 0);
      } else {
        ctx.fillStyle = 'rgba(255, 232, 238, 0.88)';
        ctx.strokeStyle = '#f497a9';
        ctx.lineWidth = 2;
        drawHeart(ctx, 0, 4, 15);
        ctx.fill();
        ctx.stroke();
      }
    } else if (toy.dream === 'dance') {
      if (toy.variant === 0) {
        drawMusicNote(ctx, 0, 0, 1.45, '#ffd166');
      } else {
        drawMiniBoot(ctx, 0, 0, 0.72, toy.seed > 3, 0);
      }
    } else if (toy.dream === 'yarn') {
      drawMiniYarnBall(ctx, 0, 0, 15, t + toy.seed, toy.variant === 0);
    } else if (toy.dream === 'ocean') {
      if (toy.variant === 0) {
        const g = ctx.createRadialGradient(-6, -6, 2, 0, 0, 19);
        g.addColorStop(0, 'rgba(255,255,255,0.75)');
        g.addColorStop(0.55, 'rgba(135, 245, 242, 0.42)');
        g.addColorStop(1, 'rgba(255, 180, 230, 0.65)');
        ctx.fillStyle = g;
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.ellipse(-6, -7, 5, 2.6, -0.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        drawTinyFish(ctx, 0, 0, 1.45, '#ffad96', toy.vx >= 0 ? 1 : -1);
      }
    } else if (toy.dream === 'star') {
      ctx.fillStyle = '#ffe985';
      ctx.strokeStyle = '#fffdf0';
      ctx.lineWidth = 2;
      drawStarShape(ctx, 0, 0, 17, 7.8, 5, 0);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  // =========================================================================
  // DREAM-SEED ORB (3-STAR BUILD-UP HANGING IN BEDROOM)
  // =========================================================================
  function drawDreamSeedOrb(ctx, x, y, charge, t, scale) {
    const c = Math.max(0, Math.min(3, charge || 0));
    const litStars = Math.floor(c + 0.001);
    const sc = (scale || 1) * (1 + c * 0.11);
    const ready = c >= 3;

    ctx.save();
    ctx.translate(x, y);

    // Delicate golden hanging thread up to mobile
    ctx.strokeStyle = 'rgba(255, 236, 186, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -48 * (scale || 1));
    ctx.lineTo(0, -18 * sc);
    ctx.stroke();

    // Expanding warm dream aura as charge builds
    const auraR = (36 + c * 18) * (scale || 1) * (ready ? 1.15 + Math.sin(t * 7) * 0.14 : 1);
    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, auraR);
    if (ready) {
      aura.addColorStop(0, 'rgba(255, 250, 210, 0.92)');
      aura.addColorStop(0.45, 'rgba(255, 175, 224, 0.55)');
      aura.addColorStop(1, 'rgba(130, 235, 255, 0)');
    } else if (c > 0) {
      aura.addColorStop(0, 'rgba(255, 238, 168, 0.65)');
      aura.addColorStop(0.55, 'rgba(212, 168, 255, 0.25)');
      aura.addColorStop(1, 'rgba(212, 168, 255, 0)');
    } else {
      aura.addColorStop(0, 'rgba(220, 210, 255, 0.24)');
      aura.addColorStop(1, 'rgba(220, 210, 255, 0)');
    }
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Central translucent Dream-Seed Glass Orb
    const r = 20 * sc * (ready ? 1 + Math.sin(t * 8) * 0.08 : 1);
    const og = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r * 1.05);
    if (ready) {
      og.addColorStop(0, '#ffffff');
      og.addColorStop(0.4, '#ffe89e');
      og.addColorStop(0.8, '#ff9ed2');
      og.addColorStop(1, '#9beeff');
    } else {
      og.addColorStop(0, 'rgba(255, 252, 238, 0.85)');
      og.addColorStop(0.55, c >= 2 ? 'rgba(255, 210, 155, 0.72)' : 'rgba(186, 174, 242, 0.45)');
      og.addColorStop(1, 'rgba(138, 122, 214, 0.68)');
    }
    ctx.fillStyle = og;
    ctx.strokeStyle = c > 0 ? '#fff6d6' : 'rgba(255, 248, 232, 0.48)';
    ctx.lineWidth = ready ? 3.2 : 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute miniature sleeping cloud-whale silhouette waking inside the orb!
    ctx.save();
    ctx.globalAlpha = 0.28 + (c / 3) * 0.65;
    ctx.scale(sc * 0.75, sc * 0.75);
    ctx.fillStyle = ready ? '#fffef5' : '#e6dcff';
    ctx.beginPath();
    ctx.ellipse(-2, 2, 13, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(9, 2);
    ctx.lineTo(17, -5);
    ctx.lineTo(16, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 3 Clear Orbiting Star Slots (1 -> 2 -> 3 visual progression, zero numbers!)
    const orbitR = r + 13 * (scale || 1);
    for (let i = 0; i < 3; i++) {
      const baseA = -Math.PI * 0.5 + (i - 1) * 1.05;
      const a = ready ? baseA + t * 2.8 : baseA + Math.sin(t * 1.4 + i) * 0.08;
      const sx = Math.cos(a) * orbitR;
      const sy = Math.sin(a) * orbitR;
      const isLit = i < litStars;

      if (isLit) {
        const sg = ctx.createRadialGradient(sx, sy, 1, sx, sy, 14);
        sg.addColorStop(0, 'rgba(255, 244, 165, 0.9)');
        sg.addColorStop(1, 'rgba(255, 244, 165, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sx, sy, 14, 0, Math.PI * 2);
        ctx.fill();
      }

      drawStarShape(ctx, sx, sy, isLit ? 9.5 : 6.8, isLit ? 4.5 : 3.2, 5, isLit ? Math.sin(t * 3 + i) * 0.25 : 0);
      ctx.fillStyle = isLit ? '#ffe97d' : 'rgba(232, 224, 255, 0.22)';
      ctx.fill();
      ctx.strokeStyle = isLit ? '#fffdf0' : 'rgba(255, 248, 232, 0.42)';
      ctx.lineWidth = isLit ? 1.8 : 1.3;
      ctx.stroke();
    }

    ctx.restore();
  }

  // =========================================================================
  // BIG DREAM SKY WORLD (ROOM DISSOLVES INTO ENDLESS FLOATING SKY!)
  // =========================================================================
  function drawPuffyCloud(ctx, x, y, scale, fill, stroke) {
    const blobs = [
      [-34, 6, 22],
      [-12, -8, 28],
      [18, -4, 25],
      [38, 8, 19],
    ];
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Clean seam-free silhouette outline (expanded shadow circles under main fill)
    if (stroke) {
      ctx.fillStyle = stroke;
      ctx.beginPath();
      blobs.forEach(([bx, by, br]) => {
        ctx.moveTo(bx + br + 2.6, by);
        ctx.arc(bx, by, br + 2.6, 0, Math.PI * 2);
      });
      ctx.roundRect(-44.6, 1.4, 91.2, 27.2, 13.6);
      ctx.fill();
    }

    ctx.fillStyle = fill;
    ctx.beginPath();
    blobs.forEach(([bx, by, br]) => {
      ctx.moveTo(bx + br, by);
      ctx.arc(bx, by, br, 0, Math.PI * 2);
    });
    ctx.roundRect(-42, 4, 86, 22, 11);
    ctx.fill();
    ctx.restore();
  }

  function drawDreamSkyWorld(ctx, w, h, t, state) {
    const whaleDream = state.whaleDream || 'native';
    const u = state.unit;

    // 1. Vast Luminous Pastel-Twilight Dream Sky (reacts to the Giant Sky-Whale's dream!)
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    if (whaleDream === 'tea') {
      sky.addColorStop(0, '#2e1d52');
      sky.addColorStop(0.42, '#693d78');
      sky.addColorStop(0.76, '#c97c9c');
      sky.addColorStop(1, '#f7bfa8');
    } else if (whaleDream === 'dance') {
      sky.addColorStop(0, '#2a164a');
      sky.addColorStop(0.42, '#6d2a73');
      sky.addColorStop(0.76, '#d95d8e');
      sky.addColorStop(1, '#ffb184');
    } else if (whaleDream === 'yarn') {
      sky.addColorStop(0, '#231b54');
      sky.addColorStop(0.45, '#593c88');
      sky.addColorStop(0.78, '#b578b8');
      sky.addColorStop(1, '#f8c398');
    } else if (whaleDream === 'ocean') {
      sky.addColorStop(0, '#0f2854');
      sky.addColorStop(0.45, '#1d5d8c');
      sky.addColorStop(0.78, '#46a8bd');
      sky.addColorStop(1, '#9be8df');
    } else if (whaleDream === 'star') {
      sky.addColorStop(0, '#0e113d');
      sky.addColorStop(0.45, '#2b2b7a');
      sky.addColorStop(0.78, '#6a52ab');
      sky.addColorStop(1, '#c996d8');
    } else {
      // Native Dream-Sky: dreamy lavender-aurora to warm rose-peach horizon!
      sky.addColorStop(0, '#191b4f');
      sky.addColorStop(0.42, '#3d337d');
      sky.addColorStop(0.74, '#885ca8');
      sky.addColorStop(1, '#e89ec0');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // 2. Sweeping Rainbow Milky-Way Ribbon across the sky
    ctx.save();
    const mw = ctx.createLinearGradient(0, h * 0.12, w, h * 0.56);
    mw.addColorStop(0, 'rgba(130, 232, 255, 0.20)');
    mw.addColorStop(0.35, 'rgba(255, 234, 152, 0.24)');
    mw.addColorStop(0.7, 'rgba(255, 166, 214, 0.24)');
    mw.addColorStop(1, 'rgba(182, 164, 255, 0.18)');
    ctx.strokeStyle = mw;
    ctx.lineWidth = h * 0.22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-w * 0.08, h * 0.44 + Math.sin(t * 0.6) * 18);
    ctx.bezierCurveTo(w * 0.3, h * 0.14, w * 0.68, h * 0.52, w * 1.08, h * 0.18);
    ctx.stroke();
    ctx.restore();

    // 3. Soft Glowing Twinkling Sky Stars
    ctx.save();
    for (let i = 0; i < 36; i++) {
      const sx = ((i * 197.3) % w);
      const sy = ((i * 83.7) % (h * 0.68)) + 16;
      const tw = 0.4 + 0.6 * Math.sin(t * (1.8 + (i % 4) * 0.5) + i * 2.1);
      ctx.fillStyle = `rgba(255, 251, 224, ${tw * 0.85})`;
      drawFourPointStar(ctx, sx, sy, 2.2 + (i % 3) * 1.9);
      ctx.fill();
    }
    ctx.restore();

    // 4. Drifting Mid-Sky Pastel Clouds
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const speed = 10 + (i % 3) * 6;
      const cx = ((i * (w / 4.5) + t * speed) % (w + 260)) - 130;
      const cy = h * (0.18 + (i % 3) * 0.22) + Math.sin(t * 0.7 + i) * 8;
      const sc = (0.85 + (i % 3) * 0.35) * (u / 92);
      drawPuffyCloud(ctx, cx, cy, sc, 'rgba(255, 240, 250, 0.18)');
    }
    ctx.restore();

    // 5. Dream-Fest Aurora Boost (if bubble fusion also active!)
    if (state.festTimer > 0) {
      const alpha = Math.min(1, state.festTimer / 1.2) * 0.45;
      const pA = DREAM_PALETTES[state.festDreams[0]] || DREAM_PALETTES.star;
      const pB = DREAM_PALETTES[state.festDreams[1]] || DREAM_PALETTES.ocean;
      ctx.save();
      ctx.globalAlpha = alpha;
      const ag = ctx.createLinearGradient(0, 0, 0, h * 0.44);
      ag.addColorStop(0, pA.glow);
      ag.addColorStop(0.55, pB.main + '99');
      ag.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = ag;
      ctx.fillRect(0, 0, w, h * 0.46);
      ctx.restore();
    }

    // 6. Rolling Fluffy Cloud Sea along the bottom horizon
    ctx.save();
    const seaGrad = ctx.createLinearGradient(0, h * 0.78, 0, h);
    seaGrad.addColorStop(0, 'rgba(255, 236, 248, 0.48)');
    seaGrad.addColorStop(1, 'rgba(218, 198, 252, 0.78)');
    ctx.fillStyle = seaGrad;
    ctx.beginPath();
    ctx.moveTo(0, h);
    const bumps = 8;
    for (let i = 0; i <= bumps; i++) {
      const bx = (w / bumps) * i;
      const by = h * 0.89 + Math.sin(t * 0.8 + i * 1.3) * 10;
      ctx.arc(bx, by, w / (bumps * 1.45), Math.PI, 0, false);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 7. Magical Flying Furniture Platforms under the 3 lower Sleepers!
    const tp = state.spots.teapot;
    const cp = state.spots.cat;
    const bp = state.spots.boots;

    // 7a. Winged Floating Table under Teapot!
    if (tp) {
      ctx.save();
      const flap = Math.sin(t * 4.5) * 0.25;
      const ty = tp.y + u * 0.50;
      const tw = u * 1.85;
      // Cute fluffy cloud-wings flapping on left & right of the table!
      [-1, 1].forEach((side) => {
        ctx.save();
        ctx.translate(tp.x + side * (tw * 0.48), ty + 4);
        ctx.rotate(side * (-0.15 + flap));
        ctx.fillStyle = '#fff5fa';
        ctx.strokeStyle = '#9e7fc2';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(side * 22, -4, 24, 12, side * -0.2, 0, Math.PI * 2);
        ctx.ellipse(side * 16, 7, 17, 9, side * 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
      // Floating tabletop
      const tblGrad = ctx.createLinearGradient(tp.x, ty - 10, tp.x, ty + 20);
      tblGrad.addColorStop(0, '#c28aa8');
      tblGrad.addColorStop(1, '#7a4d78');
      ctx.fillStyle = tblGrad;
      ctx.strokeStyle = '#472852';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.roundRect(tp.x - tw * 0.5, ty - 6, tw, u * 0.24, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 248, 236, 0.9)';
      ctx.beginPath();
      ctx.ellipse(tp.x, ty - 5, tw * 0.34, u * 0.07, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 7b. Flying Magic Carpet with Golden Tassels under Croissant-Cat!
    if (cp) {
      ctx.save();
      const cy = cp.y + u * 0.38;
      const wave = Math.sin(t * 2.8) * 5;
      ctx.fillStyle = '#6f42a6';
      ctx.strokeStyle = '#ffe58f';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(cp.x - u * 1.45, cy + wave);
      ctx.quadraticCurveTo(cp.x, cy - u * 0.34 - wave * 0.5, cp.x + u * 1.45, cy - wave);
      ctx.quadraticCurveTo(cp.x, cy + u * 0.54 + wave * 0.5, cp.x - u * 1.45, cy + wave);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Golden corner tassels fluttering
      ctx.fillStyle = '#ffe58f';
      ctx.beginPath();
      ctx.arc(cp.x - u * 1.48, cy + wave + 3, 6.5, 0, Math.PI * 2);
      ctx.arc(cp.x + u * 1.48, cy - wave + 3, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 7c. Fluffy Riding Cloud under Red Boots!
    if (bp) {
      drawPuffyCloud(
        ctx,
        bp.x,
        bp.y + u * 0.44,
        (u / 80) * 1.12,
        'rgba(255, 244, 252, 0.92)',
        '#b89ce0'
      );
    }
  }

  // =========================================================================
  // GIANT SLEEPING SKY-WHALE (6 UNMISTAKABLE FORMS!)
  // =========================================================================
  function drawSkyWhale(ctx, dream, t, scale, squishX, squishY, excited, facingRight) {
    ctx.save();
    const breath = Math.sin(t * 1.9) * 0.03;
    const dir = facingRight ? 1 : -1;
    ctx.scale(dir * (scale || 1) * (squishX || 1) * (1 - breath * 0.5), (scale || 1) * (squishY || 1) * (1 + breath));

    // Dance dream: happy rhythmic sky-waltz bounce!
    if (dream === 'dance') {
      ctx.translate(0, -Math.abs(Math.sin(t * 4.8)) * 12);
      ctx.rotate(Math.sin(t * 4.8) * 0.06);
    } else {
      ctx.rotate(Math.sin(t * 1.4) * 0.035);
    }

    // Soft glowing whale aura
    const aura = ctx.createRadialGradient(0, 0, 35, 0, 0, 165);
    const pal = DREAM_PALETTES[dream] || { glow: '#d8b4ff' };
    aura.addColorStop(0, pal.glow + '55');
    aura.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.ellipse(0, 0, 165, 105, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dance dream: 4 GIANT cherry-red dancing boots kicking under the whale's belly!
    if (dream === 'dance') {
      const k = Math.sin(t * 4.8) * 0.35;
      drawMiniBoot(ctx, -58, 56, 1.05, true, k);
      drawMiniBoot(ctx, -18, 60, 1.05, false, -k);
      drawMiniBoot(ctx, 22, 60, 1.05, false, k);
      drawMiniBoot(ctx, 60, 54, 1.05, false, -k);
    }

    // Animated Blowhole Fountain Spray (always alive & themed to dream!)
    const bhX = 48;
    const bhY = -56;
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const p = (t * 0.9 + i * 0.25) % 1;
      const spread = (i % 2 === 0 ? -1 : 1) * (14 + p * 38);
      const sy = bhY - 8 - Math.sin(p * Math.PI) * 48 - p * 14;
      ctx.globalAlpha = (1 - p) * 0.9;
      if (dream === 'tea') {
        ctx.fillStyle = '#fff3eb';
        drawHeart(ctx, bhX + spread, sy, 7 + p * 4);
        ctx.fill();
      } else if (dream === 'dance') {
        drawMusicNote(ctx, bhX + spread, sy, 0.95, '#ffe57f');
      } else if (dream === 'yarn') {
        drawMiniYarnBall(ctx, bhX + spread, sy, 8.5, t + i, i % 2 === 0);
      } else if (dream === 'ocean') {
        ctx.fillStyle = 'rgba(185, 255, 252, 0.65)';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(bhX + spread, sy, 5 + p * 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = '#fff9c4';
        drawFourPointStar(ctx, bhX + spread, sy, 6 + (1 - p) * 4);
        ctx.fill();
      }
    }
    ctx.restore();

    // Sweeping Whale Tail Fluke (left side, gently waving!)
    ctx.save();
    ctx.translate(-96, 2);
    ctx.rotate(Math.sin(t * 2.5) * 0.16);
    const tailCol = dream === 'tea'
      ? '#f3c6de'
      : dream === 'dance'
      ? '#ff85a2'
      : dream === 'yarn'
      ? '#f5b363'
      : dream === 'ocean'
      ? '#64dce2'
      : dream === 'star'
      ? '#393e8f'
      : '#b197f5';
    ctx.fillStyle = tailCol;
    ctx.strokeStyle = dream === 'star' ? '#ffe885' : '#4a3268';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.quadraticCurveTo(-18, -14, -44, -42);
    ctx.quadraticCurveTo(-56, -24, -28, -2);
    ctx.quadraticCurveTo(-56, 22, -40, 38);
    ctx.quadraticCurveTo(-14, 14, 14, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Main Giant Plump Whale Body
    function traceWhaleBodyPath() {
      ctx.beginPath();
      ctx.moveTo(-98, 6);
      ctx.bezierCurveTo(-88, -42, -20, -68, 52, -56);
      ctx.bezierCurveTo(106, -46, 122, -8, 114, 24);
      ctx.bezierCurveTo(104, 54, 48, 56, -18, 48);
      ctx.bezierCurveTo(-68, 42, -98, 28, -98, 6);
      ctx.closePath();
    }

    ctx.save();
    traceWhaleBodyPath();

    const bg = ctx.createLinearGradient(0, -66, 0, 56);
    if (dream === 'tea') {
      bg.addColorStop(0, '#fff7f2');
      bg.addColorStop(0.65, '#f6d4e6');
      bg.addColorStop(1, '#d9a4c9');
    } else if (dream === 'dance') {
      bg.addColorStop(0, '#ffb8cb');
      bg.addColorStop(0.65, '#ff7d9e');
      bg.addColorStop(1, '#db547e');
    } else if (dream === 'yarn') {
      bg.addColorStop(0, '#ffe3a8');
      bg.addColorStop(0.65, '#f7b768');
      bg.addColorStop(1, '#d98444');
    } else if (dream === 'ocean') {
      bg.addColorStop(0, 'rgba(212, 255, 254, 0.90)');
      bg.addColorStop(0.55, 'rgba(98, 224, 232, 0.72)');
      bg.addColorStop(1, 'rgba(48, 148, 194, 0.86)');
    } else if (dream === 'star') {
      bg.addColorStop(0, '#5a62c7');
      bg.addColorStop(0.6, '#2e327a');
      bg.addColorStop(1, '#1c1d54');
    } else {
      // Cozy pastel lavender-sky native Dream-Whale!
      bg.addColorStop(0, '#d9c8ff');
      bg.addColorStop(0.6, '#9c86e8');
      bg.addColorStop(1, '#6f5cc2');
    }
    ctx.fillStyle = bg;
    ctx.fill();

    // Clipped interior details per dream!
    ctx.save();
    ctx.clip();

    if (dream === 'ocean') {
      // Crystal Aquarium Whale with gentle sloshing sea & 3 tiny glowing fish inside!
      ctx.fillStyle = 'rgba(56, 186, 214, 0.42)';
      ctx.beginPath();
      ctx.moveTo(-110, 4);
      ctx.quadraticCurveTo(-30, -10 + Math.sin(t * 2.5) * 8, 25, 4);
      ctx.quadraticCurveTo(75, 16 - Math.sin(t * 2.5) * 8, 130, 0);
      ctx.lineTo(130, 70);
      ctx.lineTo(-110, 70);
      ctx.closePath();
      ctx.fill();
      drawTinyFish(ctx, -28 + Math.sin(t * 1.4) * 26, 14, 0.95, '#ff9f6e', Math.cos(t * 1.4) >= 0 ? 1 : -1);
      drawTinyFish(ctx, 28 + Math.cos(t * 1.2) * 22, -6, 0.8, '#ffe07d', -Math.sin(t * 1.2) >= 0 ? 1 : -1);
      drawTinyFish(ctx, 0 + Math.sin(t * 1.7 + 1) * 20, 28, 0.72, '#ff9ebb', Math.cos(t * 1.7 + 1) >= 0 ? 1 : -1);
    } else if (dream === 'star') {
      // Glowing golden constellation lines across the Galaxy Whale!
      ctx.strokeStyle = 'rgba(255, 238, 150, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-64, 4);
      ctx.lineTo(-32, -22);
      ctx.lineTo(8, -12);
      ctx.lineTo(38, -28);
      ctx.lineTo(18, 14);
      ctx.lineTo(-28, 18);
      ctx.closePath();
      ctx.stroke();
      [[-64, 4], [-32, -22], [8, -12], [38, -28], [18, 14], [-28, 18]].forEach(([sx, sy]) => {
        ctx.fillStyle = '#fff9c4';
        drawFourPointStar(ctx, sx, sy, 6);
        ctx.fill();
      });
    } else if (dream === 'yarn') {
      // Cozy knitted pastel tabby stripes!
      ctx.strokeStyle = 'rgba(255, 235, 245, 0.45)';
      ctx.lineWidth = 8;
      for (let sx = -52; sx <= 28; sx += 26) {
        ctx.beginPath();
        ctx.moveTo(sx, -66);
        ctx.quadraticCurveTo(sx - 8, -16, sx + 4, 20);
        ctx.stroke();
      }
    }

    // Soft creamy pleated whale belly (for non-ocean)
    if (dream !== 'ocean') {
      ctx.fillStyle = dream === 'star' ? 'rgba(255, 240, 175, 0.22)' : 'rgba(255, 249, 238, 0.72)';
      ctx.beginPath();
      ctx.ellipse(26, 44, 88, 26, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = dream === 'star' ? 'rgba(255, 238, 165, 0.35)' : 'rgba(130, 96, 158, 0.24)';
      ctx.lineWidth = 2.2;
      for (let i = -30; i <= 80; i += 18) {
        ctx.beginPath();
        ctx.moveTo(i, 24);
        ctx.quadraticCurveTo(i + 4, 40, i + 10, 56);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Crisp storybook outline (re-trace outer body contour cleanly!)
    traceWhaleBodyPath();
    ctx.strokeStyle = dream === 'star' ? '#ffe885' : '#4a3268';
    ctx.lineWidth = 3.4;
    ctx.stroke();

    // Soft glossy back highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.beginPath();
    ctx.ellipse(-6, -38, 42, 11, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Head Crown / Hats per Dream!
    if (dream === 'tea') {
      // Giant porcelain teapot lid on top of the Whale's head!
      drawTeapotLid(ctx, 24, -58, 1.55, 0.08);
    } else if (dream === 'yarn') {
      // Giant cute fluffy cat ears + whiskers!
      ctx.save();
      ctx.translate(46, -42);
      drawCatEars(ctx, -14, 24, '#f7b768', '#ffa6c1');
      ctx.restore();
      ctx.strokeStyle = '#5a3520';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(96, -2);
      ctx.lineTo(124, -8);
      ctx.moveTo(96, 6);
      ctx.lineTo(123, 8);
      ctx.stroke();
    } else {
      // Dainty tilted golden dream-crown on its forehead!
      ctx.save();
      ctx.translate(22, -57);
      ctx.rotate(-0.12);
      ctx.fillStyle = '#ffe57f';
      ctx.strokeStyle = '#6e4c2e';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-16, 4);
      ctx.lineTo(-20, -16);
      ctx.lineTo(-7, -6);
      ctx.lineTo(0, -21);
      ctx.lineTo(7, -6);
      ctx.lineTo(20, -16);
      ctx.lineTo(16, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Gentle Flapping Side Fin
    ctx.save();
    ctx.translate(22, 24);
    ctx.rotate(Math.sin(t * 2.4) * 0.22);
    ctx.fillStyle = tailCol;
    ctx.strokeStyle = dream === 'star' ? '#ffe885' : '#4a3268';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-24, 18, -32, 34);
    ctx.quadraticCurveTo(-8, 36, 16, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Giant Peaceful Sleepy Whale Face (on right cheek!)
    ctx.save();
    ctx.translate(76, 0);
    // Rosy cheek
    ctx.fillStyle = 'rgba(255, 134, 168, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-8, 12, 12, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Closed curved sleepy eye (or happy ^ when tickled/fed!)
    ctx.strokeStyle = dream === 'star' ? '#fff7c2' : '#3d2852';
    ctx.lineWidth = 3.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (excited) {
      ctx.arc(0, -2, 10, Math.PI * 1.12, Math.PI * 1.88);
    } else {
      ctx.arc(0, -6, 10, Math.PI * 0.12, Math.PI * 0.88);
    }
    ctx.stroke();
    // Big gentle sleepy smile curving along the whale's mouth
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(36, 14);
    ctx.quadraticCurveTo(22, 26, 4, 22);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  // =========================================================================
  // CLOUD-SHOCKWAVE TRANSITION (BEDROOM MELTS INTO BIG DREAM SKY!)
  // =========================================================================
  function drawCloudBurstWave(ctx, w, h, cx, cy, progress) {
    if (progress <= 0 || progress >= 1) return;
    const maxR = Math.hypot(w, h) * 0.85;
    const ringR = progress * maxR;
    const fade = progress < 0.45 ? progress / 0.45 : (1 - progress) / 0.55;

    ctx.save();
    ctx.globalAlpha = Math.max(0, fade * 0.88);
    const puffs = 18;
    for (let i = 0; i < puffs; i++) {
      const a = (Math.PI * 2 * i) / puffs + progress * 0.45;
      const px = cx + Math.cos(a) * ringR;
      const py = cy + Math.sin(a) * ringR;
      const pr = 54 + (i % 3) * 26;
      const cg = ctx.createRadialGradient(px, py, 6, px, py, pr);
      cg.addColorStop(0, 'rgba(255, 248, 255, 0.92)');
      cg.addColorStop(0.6, 'rgba(255, 220, 244, 0.55)');
      cg.addColorStop(1, 'rgba(255, 220, 244, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  window.DreamArt = {
    DREAM_PALETTES: DREAM_PALETTES,
    drawRoom: drawRoom,
    drawDreamSkyWorld: drawDreamSkyWorld,
    drawDreamSeedOrb: drawDreamSeedOrb,
    drawSkyWhale: drawSkyWhale,
    drawCloudBurstWave: drawCloudBurstWave,
    drawPaperGrain: drawPaperGrain,
    drawSleeper: drawSleeper,
    drawDreamBubble: drawDreamBubble,
    drawDreamIcon: drawDreamIcon,
    drawToy: drawToy,
    drawFourPointStar: drawFourPointStar,
    drawStarShape: drawStarShape,
  };
})();

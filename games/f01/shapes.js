(function (global) {
  'use strict';

  const INK = '#4a3527';

  const OBJECT_DEFS = [
    { id: 'teapot',    accent: '#6fd3c4', particleColor: '#ff96c5', emote: 'hearts' },
    { id: 'cactus',    accent: '#7bc97a', particleColor: '#ff7eb3', emote: 'petals' },
    { id: 'croissant', accent: '#f5b041', particleColor: '#ffe066', emote: 'purr' },
    { id: 'parasol',   accent: '#ff7474', particleColor: '#7ce8ff', emote: 'bubbles' },
    { id: 'boot',      accent: '#f05454', particleColor: '#ffd166', emote: 'notes' },
    { id: 'duck',      accent: '#ffd94a', particleColor: '#ff9fe5', emote: 'stars' },
    { id: 'bell',      accent: '#f7c548', particleColor: '#fff275', emote: 'rings' },
    { id: 'cloud',     accent: '#b7c8ff', particleColor: '#a8f0ff', emote: 'stardrops' }
  ];

  const MYSTERY_DEFS = [
    { id: 'whale',     particleColor: '#7be3ff', emote: 'bubbles' },
    { id: 'butterfly', particleColor: '#ffb3f6', emote: 'petals' },
    { id: 'catprince', particleColor: '#ffe078', emote: 'stars' },
    { id: 'dino',      particleColor: '#9bf0a8', emote: 'notes' },
    { id: 'sunflower', particleColor: '#ffd447', emote: 'petals' },
    { id: 'rabbit',    particleColor: '#ffd6e8', emote: 'hearts' },
    { id: 'cake',      particleColor: '#ff99c8', emote: 'stars' },
    { id: 'dragon',    particleColor: '#b99cff', emote: 'stardrops' }
  ];

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : (
      ctx.moveTo(x + r, y),
      ctx.arcTo(x + w, y, x + w, y + h, r),
      ctx.arcTo(x + w, y + h, x, y + h, r),
      ctx.arcTo(x, y + h, x, y, r),
      ctx.arcTo(x, y, x + w, y, r),
      ctx.closePath()
    );
  }

  function drawStar(ctx, cx, cy, rOuter, rInner, points) {
    const pts = points || 5;
    ctx.beginPath();
    for (let i = 0; i < pts * 2; i++) {
      const r = i % 2 === 0 ? rOuter : rInner;
      const a = (i * Math.PI) / pts - Math.PI / 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function drawHeart(ctx, cx, cy, size) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + size * 0.45);
    ctx.bezierCurveTo(cx - size, cy - size * 0.1, cx - size * 0.9, cy - size * 0.9, cx, cy - size * 0.3);
    ctx.bezierCurveTo(cx + size * 0.9, cy - size * 0.9, cx + size, cy - size * 0.1, cx, cy + size * 0.45);
    ctx.closePath();
  }

  // ==========================================================
  // OBJECT ILLUSTRATION RENDERER
  // Local coords: base at (0, 0), object sits above y <= 0, height ~84px
  // ==========================================================
  function drawObject(ctx, id, t, opts) {
    const o = opts || {};
    const shadowless = !!o.shadowless;
    const sneezing = o.sneezeProgress || 0; // 0..1
    const happy = o.happyTimer || 0;

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    switch (id) {
      case 'teapot': {
        // Handle
        ctx.beginPath();
        ctx.arc(28, -36, 15, -Math.PI * 0.55, Math.PI * 0.55);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 9.5;
        ctx.stroke();
        ctx.strokeStyle = '#5ac4b5';
        ctx.lineWidth = 4.8;
        ctx.stroke();

        // Spout
        ctx.beginPath();
        ctx.moveTo(-24, -24);
        ctx.quadraticCurveTo(-46, -28, -44, -50);
        ctx.quadraticCurveTo(-42, -55, -36, -52);
        ctx.quadraticCurveTo(-34, -39, -20, -40);
        ctx.closePath();
        ctx.fillStyle = '#5ac4b5';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.stroke();

        // Body
        ctx.beginPath();
        ctx.ellipse(0, -30, 31, 26, 0, 0, Math.PI * 2);
        const grad = ctx.createRadialGradient(-10, -40, 4, 0, -30, 34);
        grad.addColorStop(0, '#9ff0e3');
        grad.addColorStop(1, '#55bfb0');
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.2;
        ctx.stroke();

        // Cute cream polka dots
        ctx.fillStyle = 'rgba(255, 250, 232, 0.85)';
        [[-14, -22, 4.5], [13, -20, 4.8], [1, -15, 3.8], [16, -37, 3.8], [-15, -39, 3.6]].forEach(([x, y, r]) => {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        });

        // Lid
        ctx.beginPath();
        ctx.ellipse(0, -54, 17, 6.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#ffdf78';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.8;
        ctx.stroke();

        // Lid knob
        ctx.beginPath();
        ctx.arc(0, -64, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ff809f';
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'cactus': {
        // Left arm
        ctx.beginPath();
        ctx.moveTo(-14, -44);
        ctx.quadraticCurveTo(-36, -44, -33, -62);
        ctx.arc(-27, -62, 6.5, Math.PI, 0);
        ctx.quadraticCurveTo(-21, -52, -13, -53);
        ctx.closePath();
        ctx.fillStyle = '#73c674';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.stroke();

        // Right arm
        ctx.beginPath();
        ctx.moveTo(14, -48);
        ctx.quadraticCurveTo(35, -48, 32, -68);
        ctx.arc(26, -68, 6.2, 0, Math.PI, true);
        ctx.quadraticCurveTo(21, -56, 13, -57);
        ctx.closePath();
        ctx.fillStyle = '#68ba69';
        ctx.fill();
        ctx.stroke();

        // Main cactus body
        ctx.beginPath();
        ctx.ellipse(0, -50, 20, 29, 0, 0, Math.PI * 2);
        const cg = ctx.createRadialGradient(-6, -60, 4, 0, -50, 30);
        cg.addColorStop(0, '#a0e898');
        cg.addColorStop(1, '#5bb05d');
        ctx.fillStyle = cg;
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.2;
        ctx.stroke();

        // Subtle vertical rib lines
        ctx.strokeStyle = 'rgba(56, 114, 58, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-7, -74); ctx.quadraticCurveTo(-10, -50, -6, -26);
        ctx.moveTo(7, -74);  ctx.quadraticCurveTo(10, -50, 6, -26);
        ctx.stroke();

        // Terracotta pot
        ctx.beginPath();
        ctx.moveTo(-21, -26);
        ctx.lineTo(21, -26);
        ctx.lineTo(15, -2);
        ctx.lineTo(-15, -2);
        ctx.closePath();
        ctx.fillStyle = '#e5865a';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.stroke();

        roundRect(ctx, -25, -33, 50, 10, 5);
        ctx.fillStyle = '#f29a6f';
        ctx.fill();
        ctx.stroke();

        // Blooming pink flower on top
        const sway = Math.sin(t * 2.5) * 0.08;
        ctx.save();
        ctx.translate(2, -79);
        ctx.rotate(sway);
        ctx.fillStyle = '#ff85b3';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        for (let i = 0; i < 5; i++) {
          const a = (i * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * 8, Math.sin(a) * 8, 6, 4.5, a, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffe066';
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        break;
      }

      case 'croissant': {
        // Golden flaky crescent (snug on base)
        ctx.save();
        ctx.translate(0, 6);
        ctx.beginPath();
        ctx.moveTo(-36, -10);
        ctx.bezierCurveTo(-40, -40, -14, -56, 0, -55);
        ctx.bezierCurveTo(14, -56, 40, -40, 36, -10);
        ctx.bezierCurveTo(32, -2, 20, -6, 16, -16);
        ctx.bezierCurveTo(10, -25, -10, -25, -16, -16);
        ctx.bezierCurveTo(-20, -6, -32, -2, -36, -10);
        ctx.closePath();
        const crg = ctx.createLinearGradient(0, -56, 0, -6);
        crg.addColorStop(0, '#ffd470');
        crg.addColorStop(0.55, '#f2a43c');
        crg.addColorStop(1, '#d67c22');
        ctx.fillStyle = crg;
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.2;
        ctx.stroke();

        // Layer folds
        ctx.strokeStyle = '#9c5416';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-16, -50); ctx.quadraticCurveTo(-18, -34, -10, -22);
        ctx.moveTo(16, -50);  ctx.quadraticCurveTo(18, -34, 10, -22);
        ctx.moveTo(-29, -32); ctx.quadraticCurveTo(-25, -24, -18, -17);
        ctx.moveTo(29, -32);  ctx.quadraticCurveTo(25, -24, 18, -17);
        ctx.stroke();

        // Glossy butter highlight
        ctx.strokeStyle = 'rgba(255, 252, 232, 0.7)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, -34, 12, -Math.PI * 0.72, -Math.PI * 0.28);
        ctx.stroke();
        ctx.restore();
        break;
      }

      case 'parasol': {
        // Wooden pole + J-handle
        ctx.strokeStyle = '#8b5a3c';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(0, -80);
        ctx.lineTo(0, -10);
        ctx.arc(7, -10, 7, Math.PI, 0, true);
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Canopy
        ctx.beginPath();
        ctx.moveTo(-40, -44);
        ctx.quadraticCurveTo(-36, -78, 0, -80);
        ctx.quadraticCurveTo(36, -78, 40, -44);
        // Scalloped bottom
        ctx.quadraticCurveTo(30, -51, 20, -44);
        ctx.quadraticCurveTo(10, -51, 0, -44);
        ctx.quadraticCurveTo(-10, -51, -20, -44);
        ctx.quadraticCurveTo(-30, -51, -40, -44);
        ctx.closePath();
        ctx.fillStyle = '#ff7272';
        ctx.fill();

        // Cream center stripe
        ctx.beginPath();
        ctx.moveTo(-16, -46);
        ctx.quadraticCurveTo(-12, -74, 0, -80);
        ctx.quadraticCurveTo(12, -74, 16, -46);
        ctx.quadraticCurveTo(8, -50, 0, -44);
        ctx.quadraticCurveTo(-8, -50, -16, -46);
        ctx.closePath();
        ctx.fillStyle = '#fff3d6';
        ctx.fill();

        // Canopy outline
        ctx.beginPath();
        ctx.moveTo(-40, -44);
        ctx.quadraticCurveTo(-36, -78, 0, -80);
        ctx.quadraticCurveTo(36, -78, 40, -44);
        ctx.quadraticCurveTo(30, -51, 20, -44);
        ctx.quadraticCurveTo(10, -51, 0, -44);
        ctx.quadraticCurveTo(-10, -51, -20, -44);
        ctx.quadraticCurveTo(-30, -51, -40, -44);
        ctx.closePath();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.1;
        ctx.stroke();

        // Star tip
        drawStar(ctx, 0, -85, 7, 3.3, 5);
        ctx.fillStyle = '#ffe066';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        break;
      }

      case 'boot': {
        // Sole
        roundRect(ctx, -27, -11, 56, 10, 5);
        ctx.fillStyle = '#ffe066';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.stroke();

        // Boot shape
        ctx.beginPath();
        ctx.moveTo(-22, -10);
        ctx.lineTo(-22, -68);
        ctx.quadraticCurveTo(-22, -74, -15, -74);
        ctx.lineTo(10, -74);
        ctx.quadraticCurveTo(16, -74, 15, -67);
        ctx.lineTo(13, -34);
        ctx.quadraticCurveTo(32, -33, 30, -15);
        ctx.quadraticCurveTo(29, -10, 22, -10);
        ctx.closePath();
        const bg = ctx.createLinearGradient(-22, -74, 24, -10);
        bg.addColorStop(0, '#ff7878');
        bg.addColorStop(1, '#dc3d4b');
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.2;
        ctx.stroke();

        // Top yellow cuff
        roundRect(ctx, -24, -76, 41, 11, 5);
        ctx.fillStyle = '#ffe066';
        ctx.fill();
        ctx.stroke();

        // Cute shiny gleam
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-13, -55);
        ctx.lineTo(-13, -24);
        ctx.stroke();

        // Little flower badge
        ctx.fillStyle = '#fff5d6';
        ctx.beginPath();
        ctx.arc(0, -42, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      }

      case 'duck': {
        // Body
        ctx.beginPath();
        ctx.ellipse(2, -23, 30, 21, 0, 0, Math.PI * 2);
        const dg = ctx.createRadialGradient(-8, -32, 4, 2, -23, 32);
        dg.addColorStop(0, '#fff08a');
        dg.addColorStop(1, '#f7be2e');
        ctx.fillStyle = dg;
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.2;
        ctx.stroke();

        // Tail tuft
        ctx.beginPath();
        ctx.moveTo(26, -24);
        ctx.quadraticCurveTo(40, -34, 34, -42);
        ctx.quadraticCurveTo(24, -36, 20, -32);
        ctx.fillStyle = '#f9c73c';
        ctx.fill();
        ctx.stroke();

        // Wing
        ctx.beginPath();
        ctx.ellipse(6, -22, 15, 9, -0.2, 0, Math.PI * 2);
        ctx.fillStyle = '#ffe66d';
        ctx.fill();
        ctx.stroke();

        // Head
        ctx.beginPath();
        ctx.arc(-14, -50, 18, 0, Math.PI * 2);
        ctx.fillStyle = '#ffdf5e';
        ctx.fill();
        ctx.stroke();

        // Beak
        ctx.beginPath();
        ctx.ellipse(-33, -48, 10, 5.5, -0.1, 0, Math.PI * 2);
        ctx.fillStyle = '#ff8647';
        ctx.fill();
        ctx.stroke();

        // Cute default eye if not shadowless
        if (!shadowless && sneezing === 0) {
          ctx.fillStyle = INK;
          ctx.beginPath();
          ctx.arc(-19, -52, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(-20, -53, 1.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 130, 155, 0.55)';
          ctx.beginPath();
          ctx.ellipse(-13, -46, 4.5, 2.8, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Tiny golden crown
        ctx.beginPath();
        ctx.moveTo(-23, -65);
        ctx.lineTo(-25, -77);
        ctx.lineTo(-18, -71);
        ctx.lineTo(-14, -80);
        ctx.lineTo(-10, -71);
        ctx.lineTo(-3, -77);
        ctx.lineTo(-5, -65);
        ctx.closePath();
        ctx.fillStyle = '#ffb703';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        break;
      }

      case 'bell': {
        // Clapper ball
        ctx.beginPath();
        ctx.arc(0, -7, 8, 0, Math.PI * 2);
        ctx.fillStyle = '#e89d24';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.stroke();

        // Wooden handle
        roundRect(ctx, -6, -80, 12, 26, 6);
        ctx.fillStyle = '#c8734d';
        ctx.fill();
        ctx.stroke();

        // Bell dome
        ctx.beginPath();
        ctx.moveTo(-30, -12);
        ctx.bezierCurveTo(-28, -26, -20, -34, -18, -50);
        ctx.arc(0, -50, 18, Math.PI, 0);
        ctx.bezierCurveTo(20, -34, 28, -26, 30, -12);
        ctx.closePath();
        const bellG = ctx.createLinearGradient(-28, -50, 28, -12);
        bellG.addColorStop(0, '#fff09c');
        bellG.addColorStop(0.5, '#f7c548');
        bellG.addColorStop(1, '#d9961e');
        ctx.fillStyle = bellG;
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.2;
        ctx.stroke();

        // Pink ribbon bow
        ctx.fillStyle = '#ff6b9d';
        ctx.beginPath();
        ctx.ellipse(-10, -59, 9, 5.5, -0.35, 0, Math.PI * 2);
        ctx.ellipse(10, -59, 9, 5.5, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -59, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ff8fb8';
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'cloud': {
        // Fluffy cloud pillow
        ctx.beginPath();
        ctx.arc(-22, -24, 17, Math.PI * 0.5, Math.PI * 1.65);
        ctx.arc(-8, -42, 19, Math.PI * 1.0, Math.PI * 1.9);
        ctx.arc(14, -40, 18, Math.PI * 1.15, Math.PI * 2.0);
        ctx.arc(24, -24, 16, Math.PI * 1.4, Math.PI * 0.5);
        ctx.closePath();
        const clg = ctx.createLinearGradient(0, -60, 0, -8);
        clg.addColorStop(0, '#ffffff');
        clg.addColorStop(1, '#d9e4ff');
        ctx.fillStyle = clg;
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.1;
        ctx.stroke();

        // Little stitched star patches
        drawStar(ctx, -12, -28, 7, 3.2, 5);
        ctx.fillStyle = '#ffe066';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        drawStar(ctx, 14, -24, 5.5, 2.5, 5);
        ctx.fillStyle = '#ffa6d4';
        ctx.fill();
        ctx.stroke();
        break;
      }
    }

    // Adorable surprised face on the OBJECT itself when shadowless or sneezing!
    if (shadowless || sneezing > 0) {
      const fy = id === 'parasol' ? -60 : id === 'duck' ? -50 : id === 'cactus' ? -50 : -34;
      const fx = id === 'duck' ? -14 : 0;

      if (sneezing > 0) {
        // Squinched >_< sneeze face!
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(fx - 13, fy - 4); ctx.lineTo(fx - 6, fy); ctx.lineTo(fx - 13, fy + 4);
        ctx.moveTo(fx + 13, fy - 4); ctx.lineTo(fx + 6, fy); ctx.lineTo(fx + 13, fy + 4);
        ctx.stroke();
        // Little scrunched mouth
        ctx.beginPath();
        ctx.arc(fx, fy + 8, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ff7b9c';
        ctx.fill();
        ctx.stroke();
      } else {
        // Surprised o_o looking down at missing shadow!
        const blink = Math.sin(t * 2.8) > 0.96;
        // White sclera
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        if (blink) {
          ctx.beginPath();
          ctx.moveTo(fx - 13, fy); ctx.lineTo(fx - 5, fy);
          ctx.moveTo(fx + 5, fy);  ctx.lineTo(fx + 13, fy);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(fx - 9, fy, 5.5, 0, Math.PI * 2);
          ctx.arc(fx + 9, fy, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Pupils looking DOWN at their bare feet!
          ctx.fillStyle = INK;
          ctx.beginPath();
          ctx.arc(fx - 9, fy + 2.4, 2.5, 0, Math.PI * 2);
          ctx.arc(fx + 9, fy + 2.4, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        // Surprised little "o" mouth
        ctx.fillStyle = '#ff859d';
        ctx.beginPath();
        ctx.ellipse(fx, fy + 9.5, 3.6, 4.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Cute floating "?" sparkle bubble above head!
        const bob = Math.sin(t * 5) * 3;
        ctx.save();
        ctx.translate(fx + 20, fy - 34 + bob);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.strokeStyle = '#ff94b2';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Pure visual exclamation / swirl mark (no words)
        ctx.fillStyle = '#ff6b94';
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(-2, -6, 4, 7.5, 2) : ctx.rect(-2, -6, 4, 7.5);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 4.8, 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (happy > 0) {
      // Tiny sparkle glow when object just received a swapped shadow!
      drawStar(ctx, 26, -68 - Math.sin(t * 9) * 5, 7, 3, 4);
      ctx.fillStyle = '#ffe066';
      ctx.fill();
    }

    ctx.restore();
  }

  // ==========================================================
  // SHADOW SILHOUETTE PATH BUILDER
  // Drawn anchored at (0, 0) extending along POSITIVE Y (0 .. ~105)
  // so projecting away from sun is natural and smooth!
  // ==========================================================
  function addCircle(ctx, cx, cy, r) {
    ctx.moveTo(cx + r, cy);
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
  }

  function addEllipse(ctx, cx, cy, rx, ry, rot) {
    const a = rot || 0;
    ctx.moveTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * rx);
    ctx.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), a, 0, Math.PI * 2);
  }

  function buildShadowPath(ctx, shapeId, t, awake) {
    const wig = awake ? Math.sin(t * 6.5) : Math.sin(t * 1.4) * 0.22;
    const wig2 = awake ? Math.cos(t * 5.2) : Math.cos(t * 1.1) * 0.2;

    ctx.beginPath();

    switch (shapeId) {
      case 'teapot': {
        // Round cozy teapot body + wiggling spout & handle (all clockwise winding!)
        addEllipse(ctx, 0, 42, 34 + wig * 1.8, 30 - wig * 1.2, 0);
        // Lid & knob
        addEllipse(ctx, 0, 72, 18, 9, 0);
        addCircle(ctx, 0, 84, 8);
        // Wiggling spout (left, clockwise)
        ctx.moveTo(-18, 48);
        ctx.quadraticCurveTo(-34, 48, -34, 62 + wig * 5);
        ctx.quadraticCurveTo(-40, 70 + wig * 7, -48, 64 + wig * 7);
        ctx.quadraticCurveTo(-50, 38 + wig * 6, -22, 34);
        ctx.closePath();
        // Handle loop (right, solid thick crescent clockwise)
        ctx.moveTo(24, 24);
        ctx.bezierCurveTo(54, 22, 54, 64, 24, 60);
        ctx.bezierCurveTo(39, 54, 39, 32, 24, 32);
        ctx.closePath();
        break;
      }

      case 'cactus': {
        // Pot base (clockwise)
        ctx.moveTo(-22, 6);
        ctx.lineTo(22, 6);
        ctx.lineTo(25, 32);
        ctx.lineTo(-25, 32);
        ctx.closePath();
        // Main cactus
        addEllipse(ctx, 0, 56, 21, 31, 0);
        // Left waving arm (clockwise!)
        ctx.moveTo(-14, 54);
        ctx.quadraticCurveTo(-24, 54, -22, 70 + wig * 8);
        ctx.arc(-30, 70 + wig * 8, 8, 0, Math.PI, false);
        ctx.quadraticCurveTo(-42, 46 + wig * 6, -14, 44);
        ctx.closePath();
        // Right waving arm (clockwise!)
        ctx.moveTo(14, 48);
        ctx.quadraticCurveTo(42, 50 - wig * 6, 38, 76 - wig * 8);
        ctx.arc(30, 76 - wig * 8, 8, 0, Math.PI, false);
        ctx.quadraticCurveTo(24, 58, 14, 58);
        ctx.closePath();
        // Flower silhouette puff
        for (let i = 0; i < 5; i++) {
          const a = (i * Math.PI * 2) / 5 + wig * 0.25;
          addCircle(ctx, Math.cos(a) * 10, 91 + Math.sin(a) * 9, 6);
        }
        break;
      }

      case 'croissant': {
        const curl = wig * 5;
        ctx.moveTo(-38, 16);
        ctx.bezierCurveTo(-32, 6, -20, 12, -16, 26);
        ctx.bezierCurveTo(-10, 38, 10, 38, 16, 26);
        ctx.bezierCurveTo(20, 12, 32, 6, 38, 16);
        ctx.bezierCurveTo(44, 54, 16, 76, 0, 74);
        ctx.bezierCurveTo(-16, 76, -44, 54, -38, 16);
        ctx.closePath();
        // Playful soft rounded cat-ears when awake (clockwise!)
        if (awake) {
          ctx.moveTo(-5, 71);
          ctx.quadraticCurveTo(-22, 92 + curl * 0.4, -22, 65);
          ctx.closePath();
          ctx.moveTo(22, 65);
          ctx.quadraticCurveTo(22, 92 - curl * 0.4, 5, 71);
          ctx.closePath();
        }
        break;
      }

      case 'parasol': {
        const pulse = wig * 4;
        ctx.rect(-4.5, 4, 9, 46);
        // Canopy (clockwise)
        ctx.moveTo(-44 - pulse, 50);
        ctx.quadraticCurveTo(-32, 60 - pulse * 0.5, -22, 48);
        ctx.quadraticCurveTo(-11, 60 - pulse * 0.5, 0, 48);
        ctx.quadraticCurveTo(11, 60 - pulse * 0.5, 22, 48);
        ctx.quadraticCurveTo(32, 60 - pulse * 0.5, 44 + pulse, 50);
        ctx.quadraticCurveTo(38, 92 + pulse * 0.5, 0, 96 + pulse * 0.5);
        ctx.quadraticCurveTo(-38, 92 + pulse * 0.5, -44 - pulse, 50);
        ctx.closePath();
        if (awake) {
          [-26, 0, 26].forEach((rx, idx) => {
            const w = Math.sin(t * 7 + idx * 1.7) * 6;
            ctx.moveTo(rx - 3, 50);
            ctx.quadraticCurveTo(rx + w, 34, rx - w * 0.6, 18);
            ctx.quadraticCurveTo(rx + 4 + w, 34, rx + 3, 50);
            ctx.closePath();
          });
        }
        break;
      }

      case 'boot': {
        const kick = wig * 4;
        ctx.moveTo(-24, 10);
        ctx.lineTo(30, 10 + kick);
        ctx.quadraticCurveTo(38, 12 + kick, 36, 26 + kick);
        ctx.quadraticCurveTo(34, 40, 16, 42);
        ctx.lineTo(18, 82);
        ctx.quadraticCurveTo(18, 90, 8, 90);
        ctx.lineTo(-18, 90);
        ctx.quadraticCurveTo(-26, 90, -26, 82);
        ctx.closePath();
        break;
      }

      case 'duck': {
        const flap = wig * 7;
        addEllipse(ctx, 3, 30, 32, 23, 0);
        addCircle(ctx, -14, 62, 19);
        addEllipse(ctx, -36, 60, 12, 6.5, 0.1);
        // Crown (clockwise)
        ctx.moveTo(-4, 78);
        ctx.lineTo(-1, 94);
        ctx.lineTo(-10, 86);
        ctx.lineTo(-14, 98);
        ctx.lineTo(-18, 86);
        ctx.lineTo(-27, 94);
        ctx.lineTo(-24, 78);
        ctx.closePath();
        // Flapping wing
        addEllipse(ctx, 24, 36 + flap, 16, 8, 0.4 + wig * 0.25);
        break;
      }

      case 'bell': {
        const swing = wig * 5;
        addCircle(ctx, swing, 12, 9);
        // Bell dome (clockwise)
        ctx.moveTo(33, 18);
        ctx.bezierCurveTo(30, 34, 22, 44, 19, 62);
        ctx.arc(0, 62, 19, 0, Math.PI, false);
        ctx.bezierCurveTo(-22, 44, -30, 34, -33, 18);
        ctx.closePath();
        ctx.rect(-7, 74, 14, 24);
        addEllipse(ctx, -13, 74, 11, 6, 0.3);
        addEllipse(ctx, 13, 74, 11, 6, -0.3);
        break;
      }

      case 'cloud': {
        const b1 = wig * 3;
        const b2 = wig2 * 3;
        addCircle(ctx, -24, 34 + b1, 19);
        addCircle(ctx, -8, 54 + b2, 22);
        addCircle(ctx, 15, 50 - b1, 20);
        addCircle(ctx, 26, 34 + b2, 18);
        addEllipse(ctx, 0, 26, 26, 16, 0);
        break;
      }

      // ================= MYSTERY FANTASY SHADOWS =================
      case 'whale': {
        const tailW = wig * 8;
        addEllipse(ctx, -6, 46, 38, 27, -0.1);
        // Swishing tail stem + flukes (clockwise)
        ctx.moveTo(26, 40);
        ctx.quadraticCurveTo(46, 48 + tailW * 0.5, 50, 68 + tailW);
        ctx.quadraticCurveTo(64, 62 + tailW, 66, 76 + tailW);
        ctx.quadraticCurveTo(54, 80 + tailW, 46, 74 + tailW);
        ctx.quadraticCurveTo(42, 86 + tailW, 30, 82 + tailW);
        ctx.quadraticCurveTo(36, 66 + tailW * 0.5, 22, 54);
        ctx.closePath();
        // Cute water spout plume at top (clockwise)
        ctx.moveTo(-8, 70);
        ctx.quadraticCurveTo(-6, 92, 8, 92 - wig * 4);
        ctx.quadraticCurveTo(0, 102 - wig * 4, -12, 92);
        ctx.quadraticCurveTo(-24, 102 + wig * 4, -32, 92 + wig * 4);
        ctx.quadraticCurveTo(-18, 92, -12, 70);
        ctx.closePath();
        break;
      }

      case 'butterfly': {
        const flap = 0.72 + Math.sin(t * 7.5) * 0.28;
        addEllipse(ctx, 0, 52, 8, 30, 0);
        addEllipse(ctx, -28 * flap, 68, 28 * flap, 22, -0.35);
        addEllipse(ctx, 28 * flap, 68, 28 * flap, 22, 0.35);
        addEllipse(ctx, -20 * flap, 34, 20 * flap, 16, 0.35);
        addEllipse(ctx, 20 * flap, 34, 20 * flap, 16, -0.35);
        addCircle(ctx, -18, 95, 5);
        addCircle(ctx, 18, 95, 5);
        ctx.moveTo(-1, 80); ctx.lineTo(-14, 96); ctx.lineTo(-19, 95); ctx.lineTo(-3, 78); ctx.closePath();
        ctx.moveTo(3, 78);  ctx.lineTo(19, 95);  ctx.lineTo(14, 96);  ctx.lineTo(1, 80);  ctx.closePath();
        break;
      }

      case 'catprince': {
        const swish = wig * 9;
        addEllipse(ctx, 0, 34, 28, 25, 0);
        addCircle(ctx, 0, 68, 22);
        // Pointy cat ears (clockwise)
        ctx.moveTo(-4, 88); ctx.lineTo(-22, 102); ctx.lineTo(-18, 78); ctx.closePath();
        ctx.moveTo(18, 78); ctx.lineTo(22, 102);  ctx.lineTo(4, 88);   ctx.closePath();
        // Tiny royal crown between ears (clockwise)
        ctx.moveTo(8, 88); ctx.lineTo(9, 101); ctx.lineTo(3, 94);
        ctx.lineTo(0, 104); ctx.lineTo(-3, 94); ctx.lineTo(-9, 101); ctx.lineTo(-8, 88);
        ctx.closePath();
        // Swishing long tail (clockwise)
        ctx.moveTo(22, 26);
        ctx.bezierCurveTo(50, 26, 54 + swish, 64, 38 + swish, 74);
        ctx.bezierCurveTo(46 + swish, 60, 42, 34, 20, 36);
        ctx.closePath();
        addCircle(ctx, 38 + swish, 74, 6);
        break;
      }

      case 'dino': {
        const bob = wig * 6;
        addEllipse(ctx, 4, 36, 30, 22, 0);
        ctx.rect(-18, 6, 14, 24);
        ctx.rect(10, 6, 14, 24);
        // Tail (clockwise)
        ctx.moveTo(26, 26);
        ctx.quadraticCurveTo(54, 24, 58, 42 + bob * 0.5);
        ctx.quadraticCurveTo(42, 46, 26, 44);
        ctx.closePath();
        // Long neck + happy round head (clockwise)
        ctx.moveTo(-6, 42);
        ctx.quadraticCurveTo(-6 + bob * 0.5, 92, -22 + bob * 0.5, 92);
        ctx.quadraticCurveTo(-28, 68, -18, 38);
        ctx.closePath();
        addEllipse(ctx, -20 + bob * 0.5, 94, 16, 12, -0.15);
        break;
      }

      case 'sunflower': {
        ctx.rect(-5, 6, 10, 50);
        addEllipse(ctx, -20, 32 + wig * 4, 16, 8, -0.4);
        addEllipse(ctx, 20, 32 - wig * 4, 16, 8, 0.4);
        addCircle(ctx, 0, 68, 22);
        const rot = t * 0.7;
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI * 2) / 10 + rot;
          addEllipse(ctx, Math.cos(a) * 29, 68 + Math.sin(a) * 29, 12, 7.5, a);
        }
        break;
      }

      case 'rabbit': {
        const earSway = wig * 0.18;
        addEllipse(ctx, 0, 32, 27, 23, 0);
        addCircle(ctx, 27, 28, 10);
        addCircle(ctx, 0, 62, 20);
        // Two extra-long floppy ears using clean rotated ellipses!
        const aL = -0.22 + earSway;
        const aR = 0.28 - earSway;
        addEllipse(ctx, -10 + Math.sin(aL) * 22, 78 + Math.cos(aL) * 22, 8.5, 24, -aL);
        addEllipse(ctx, 10 + Math.sin(aR) * 22, 78 + Math.cos(aR) * 22, 8.5, 24, -aR);
        break;
      }

      case 'cake': {
        ctx.rect(-36, 10, 72, 24);
        ctx.rect(-27, 34, 54, 22);
        ctx.rect(-18, 56, 36, 20);
        [-10, 0, 10].forEach((cx, i) => {
          ctx.rect(cx - 2.5, 76, 5, 14);
          const fl = Math.sin(t * 9 + i * 2) * 2;
          ctx.moveTo(cx, 90);
          ctx.quadraticCurveTo(cx - 5.5, 98, cx + fl * 0.4, 106);
          ctx.quadraticCurveTo(cx + 5.5, 98, cx, 90);
          ctx.closePath();
        });
        break;
      }

      case 'dragon': {
        const flap = wig * 6;
        addEllipse(ctx, 0, 38, 28, 24, 0);
        addEllipse(ctx, -4, 72, 22, 17, 0);
        addEllipse(ctx, -14, 92, 5, 10, -0.3);
        addEllipse(ctx, 6, 92, 5, 10, 0.3);
        addEllipse(ctx, 34, 56 + flap, 19, 12, 0.4);
        addEllipse(ctx, -34, 56 - flap, 19, 12, -0.4);
        ctx.moveTo(22, 22);
        ctx.quadraticCurveTo(50, 16, 48, 36 + flap * 0.5);
        ctx.quadraticCurveTo(40, 26, 20, 30);
        ctx.closePath();
        addCircle(ctx, 48, 36 + flap * 0.5, 7.5);
        break;
      }

      default:
        addEllipse(ctx, 0, 46, 30, 34, 0);
    }
  }

  // ==========================================================
  // EXPRESSIVE SHADOW FACE (drawn upright in screen space!)
  // ==========================================================
  function drawShadowFace(ctx, x, y, opts) {
    const o = opts || {};
    const scale = o.scale || 1;
    const mood = o.mood || 'happy'; // 'sleep', 'happy', 'giggle', 'dizzy', 'starry', 'surprised'
    const lookX = Math.max(-1, Math.min(1, o.lookX || 0));
    const lookY = Math.max(-1, Math.min(1, o.lookY || 0));
    const t = o.time || 0;
    const blink = !!o.blink;
    const isNight = !!o.isNight;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const eyeWhite = isNight ? '#fff8d6' : '#fffdf7';
    const pupilColor = isNight ? '#1b1a3d' : '#2e2144';
    const cheekColor = isNight ? 'rgba(255, 150, 210, 0.48)' : 'rgba(255, 138, 178, 0.45)';

    if (mood === 'sleep') {
      // Cozy closed eyelashes
      ctx.strokeStyle = 'rgba(255, 250, 235, 0.72)';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-11, 0, 5.5, 0.2, Math.PI - 0.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(11, 0, 5.5, 0.2, Math.PI - 0.2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Rosy cheeks
    ctx.fillStyle = cheekColor;
    ctx.beginPath();
    ctx.ellipse(-18, 7, 6, 3.6, 0, 0, Math.PI * 2);
    ctx.ellipse(18, 7, 6, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (mood === 'giggle') {
      // Joyful ^ ^ laughing eyes!
      ctx.strokeStyle = eyeWhite;
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-11, 2, 6.2, Math.PI + 0.3, -0.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(11, 2, 6.2, Math.PI + 0.3, -0.3);
      ctx.stroke();
      // Big laughing mouth
      ctx.fillStyle = '#ff94b8';
      ctx.beginPath();
      ctx.arc(0, 7, 6.5, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = eyeWhite;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (mood === 'dizzy') {
      // Spinning spiral eyes
      ctx.strokeStyle = eyeWhite;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      [-11, 11].forEach((ex, idx) => {
        ctx.save();
        ctx.translate(ex, 0);
        ctx.rotate(t * (idx === 0 ? 7 : -7));
        ctx.beginPath();
        for (let a = 0; a < Math.PI * 3.6; a += 0.3) {
          const r = a * 0.72;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      });
      // Wavy dizzy mouth
      ctx.strokeStyle = eyeWhite;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(-6, 9);
      ctx.quadraticCurveTo(-3, 6, 0, 9);
      ctx.quadraticCurveTo(3, 12, 6, 9);
      ctx.stroke();
    } else if (blink) {
      ctx.strokeStyle = eyeWhite;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-16, 0); ctx.lineTo(-6, 0);
      ctx.moveTo(6, 0);   ctx.lineTo(16, 0);
      ctx.stroke();
      // Smile
      ctx.beginPath();
      ctx.arc(0, 6, 5, 0.15, Math.PI - 0.15);
      ctx.stroke();
    } else {
      // Big expressive warm eyes!
      [-11, 11].forEach((ex) => {
        ctx.fillStyle = eyeWhite;
        ctx.strokeStyle = isNight ? 'rgba(18, 16, 44, 0.5)' : 'rgba(56, 36, 84, 0.32)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(ex, 0, 7.2, 8.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const px = ex + lookX * 2.6;
        const py = lookY * 2.4;
        ctx.fillStyle = pupilColor;
        ctx.beginPath();
        ctx.arc(px, py, 4.1, 0, Math.PI * 2);
        ctx.fill();

        // Sparkle glint (starry in starry mood!)
        if (mood === 'starry') {
          drawStar(ctx, px - 1.2, py - 1.5, 3.1, 1.3, 4);
          ctx.fillStyle = '#fff5a8';
          ctx.fill();
        } else {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(px - 1.6, py - 1.8, 1.7, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Mouth
      if (mood === 'surprised') {
        ctx.fillStyle = '#ff94b8';
        ctx.beginPath();
        ctx.ellipse(0, 10, 4.2, 5.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = eyeWhite;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      } else {
        ctx.strokeStyle = eyeWhite;
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 6, 5.5, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  const AURORA_PALETTES = [
    { top: '#5ef2ff', bot: '#7a7bff', rim: '#d9fdff', glow: 'rgba(94, 242, 255, 0.45)', wing: 'rgba(180, 252, 255, 0.48)' },
    { top: '#ff8ad4', bot: '#9e6bff', rim: '#ffe0f5', glow: 'rgba(255, 138, 212, 0.48)', wing: 'rgba(255, 206, 240, 0.50)' },
    { top: '#ffe46b', bot: '#ff7b9c', rim: '#fff7cc', glow: 'rgba(255, 224, 107, 0.46)', wing: 'rgba(255, 238, 175, 0.50)' },
    { top: '#78f5b5', bot: '#46a8ff', rim: '#dbffed', glow: 'rgba(120, 245, 181, 0.45)', wing: 'rgba(186, 255, 224, 0.48)' },
    { top: '#c49bff', bot: '#ff7ec4', rim: '#f0e3ff', glow: 'rgba(196, 155, 255, 0.48)', wing: 'rgba(232, 210, 255, 0.50)' },
    { top: '#ffaa6b', bot: '#ff5ea8', rim: '#ffe7d4', glow: 'rgba(255, 170, 107, 0.46)', wing: 'rgba(255, 220, 194, 0.48)' }
  ];

  // ==========================================================
  // GIANT GLOWING AURORA SHADOW-FRIEND (Magic Eclipse Carnival!)
  // Drawn upright with base/feet around (0, 0), rising UP to y ~ -175
  // ==========================================================
  function drawGiantShadowFriend(ctx, gf, t, look) {
    const pal = AURORA_PALETTES[((gf.colorIdx || 0) % AURORA_PALETTES.length + AURORA_PALETTES.length) % AURORA_PALETTES.length];
    const scale = gf.giantScale || 1;
    const flap = Math.sin(t * 9.5 + gf.uid * 1.7) * 0.28;
    const bounce = Math.sin(t * 6.0 + gf.uid) * 4;

    ctx.save();
    ctx.translate(gf.x, gf.y + gf.hopY);

    // Glowing floor reflection ring beneath the giant friend
    ctx.fillStyle = pal.glow;
    ctx.beginPath();
    ctx.ellipse(0, -gf.hopY + 8, 58 * scale, 18 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(scale * gf.scaleX, scale * gf.scaleY);

    // Soft ambient neon-pastel aura behind body
    const aura = ctx.createRadialGradient(0, -78, 16, 0, -78, 128);
    aura.addColorStop(0, pal.glow);
    aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -78, 128, 0, Math.PI * 2);
    ctx.fill();

    // Fluttering translucent starlight fairy wings!
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * 44, -84 + bounce * 0.5);
      ctx.rotate(side * (-0.28 + flap));
      ctx.fillStyle = pal.wing;
      ctx.strokeStyle = pal.rim;
      ctx.lineWidth = 2.6;
      // Upper wing petal
      ctx.beginPath();
      ctx.ellipse(side * 28, -14, 34, 18, side * -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Lower wing petal
      ctx.beginPath();
      ctx.ellipse(side * 20, 12, 22, 13, side * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // Cute bouncy dancing feet!
    const stepA = Math.sin(gf.dancePhase) * 9;
    const stepB = Math.sin(gf.dancePhase + Math.PI) * 9;
    ctx.fillStyle = pal.bot;
    ctx.strokeStyle = pal.rim;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(-22, 2 + Math.min(0, stepA), 15, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(22, 2 + Math.min(0, stepB), 15, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Giant Upright Silhouette filled with luminous Aurora Gradient!
    ctx.save();
    ctx.translate(0, -4);
    ctx.scale(1.68 * (gf.facing || 1), -1.68);
    buildShadowPath(ctx, gf.shapeId, t + gf.uid * 0.8, true);

    const grad = ctx.createLinearGradient(0, 100, 0, 0);
    grad.addColorStop(0, pal.top);
    grad.addColorStop(1, pal.bot);
    ctx.fillStyle = grad;
    ctx.fill();

    // Twinkling stardust & dreamy highlights inside the giant body
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.ellipse(-14, 66, 26, 18, -0.3, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 6; i++) {
      const sx = Math.sin(i * 2.1 + gf.uid) * 26;
      const sy = 22 + ((i * 15) % 64);
      const sr = 2.5 + Math.abs(Math.sin(t * 4 + i + gf.uid)) * 2.2;
      drawStar(ctx, sx, sy, sr * 1.6, sr * 0.65, 4);
      ctx.fillStyle = 'rgba(255, 252, 210, 0.85)';
      ctx.fill();
    }
    ctx.restore();

    // Crisp luminous rim outline
    ctx.strokeStyle = pal.rim;
    ctx.lineWidth = 2.8;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();

    // Huge joyful expressive face!
    drawShadowFace(ctx, 0, -78 + bounce * 0.4, {
      scale: 1.55,
      mood: gf.mood || 'starry',
      lookX: look ? look.x : 0,
      lookY: look ? look.y : 0,
      time: t,
      blink: Math.sin(t * 2.4 + gf.uid) > 0.965,
      isNight: true
    });

    // Little glowing sparkle star hovering above head
    const starY = -168 + Math.sin(t * 5 + gf.uid) * 6;
    drawStar(ctx, 0, starY, 10, 4.5, 5);
    ctx.fillStyle = '#fff394';
    ctx.fill();

    ctx.restore();
  }

  // Render thumbnail icon for toy dock button
  function renderToyIcon(canvas, id) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = 48 * dpr;
    canvas.height = 48 * dpr;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.translate(24, 42);
    ctx.scale(0.46, 0.46);
    drawObject(ctx, id, 0, {});
    ctx.restore();
  }

  global.KageShapes = {
    OBJECT_DEFS,
    MYSTERY_DEFS,
    AURORA_PALETTES,
    drawObject,
    buildShadowPath,
    drawShadowFace,
    drawGiantShadowFriend,
    drawStar,
    drawHeart,
    renderToyIcon
  };
})(window);

(function (global) {
  'use strict';

  const OBJECT_DEFS = [
    { id: 'cat',      weight: 'heavy' },
    { id: 'pinwheel', weight: 'light' },
    { id: 'plant',    weight: 'heavy' },
    { id: 'bubbles',  weight: 'light' },
    { id: 'pitcher',  weight: 'heavy' },
    { id: 'horse',    weight: 'heavy' },
    { id: 'kettle',   weight: 'heavy' },
    { id: 'umbrella', weight: 'light' }
  ];

  function addCircle(ctx, cx, cy, r) {
    ctx.moveTo(cx + r, cy);
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
  }

  function addEllipse(ctx, cx, cy, rx, ry, rot) {
    const a = rot || 0;
    ctx.moveTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * rx);
    ctx.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), a, 0, Math.PI * 2);
  }

  // ==========================================================
  // REALISTIC PAINTERLY 2D OBJECT RENDERER
  // Local coords: base sits at y = 0, object rises into negative y (~ -95px)
  // lightDir: -1 (light from left) .. +1 (light from right), lightAmt: 0..1
  // ==========================================================
  function drawRealObject(ctx, id, t, anim, lightDir, lightAmt) {
    const a = anim || {};
    const lDir = lightDir || 0;
    const rimAlpha = 0.22 + (lightAmt || 0.5) * 0.32;

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    switch (id) {
      case 'cat': {
        const tailWag = Math.sin(t * 2.2 + (a.tailBoost || 0) * 6) * (0.28 + (a.tailBoost || 0) * 0.45);
        const pawLift = a.pawLift || 0;
        const blink = Math.sin(t * 1.4) > 0.96;
        const stretch = a.stretch || 0;

        // Curling tabby tail behind body
        ctx.save();
        ctx.translate(22, -12);
        ctx.rotate(tailWag);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(24, -4, 30, -34, 16, -46);
        ctx.strokeStyle = '#c2793d';
        ctx.lineWidth = 10;
        ctx.stroke();
        ctx.strokeStyle = '#8c4e22';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(15, -18); ctx.lineTo(23, -15);
        ctx.moveTo(19, -30); ctx.lineTo(27, -28);
        ctx.stroke();
        ctx.restore();

        // Sitting cat haunches & torso
        ctx.beginPath();
        ctx.moveTo(-22, 0);
        ctx.bezierCurveTo(-28, -24, -22, -52 - stretch * 6, -4, -56 - stretch * 6);
        ctx.bezierCurveTo(18, -56 - stretch * 6, 28, -26, 24, 0);
        ctx.closePath();
        const bodyG = ctx.createLinearGradient(-26 + lDir * 12, -50, 26 + lDir * 12, 0);
        bodyG.addColorStop(0, '#e5a361');
        bodyG.addColorStop(0.55, '#cf8241');
        bodyG.addColorStop(1, '#9d5926');
        ctx.fillStyle = bodyG;
        ctx.fill();
        ctx.strokeStyle = '#5c3317';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Soft cream chest fur
        ctx.beginPath();
        ctx.ellipse(-6, -24, 11, 18, 0.1, 0, Math.PI * 2);
        ctx.fillStyle = '#f7e6ce';
        ctx.fill();

        // Tabby back stripes
        ctx.strokeStyle = 'rgba(110, 56, 20, 0.45)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(10, -40); ctx.quadraticCurveTo(18, -36, 21, -28);
        ctx.moveTo(12, -26); ctx.quadraticCurveTo(19, -22, 22, -14);
        ctx.stroke();

        // Front paws (left paw lifts playfully when batting!)
        ctx.fillStyle = '#f7e6ce';
        ctx.strokeStyle = '#5c3317';
        ctx.lineWidth = 1.8;
        // Right resting paw
        ctx.beginPath();
        ctx.ellipse(4, -3, 7, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Left paw (lifts up when tapped!)
        ctx.save();
        ctx.translate(-12, -4 - pawLift * 36);
        ctx.rotate(-pawLift * 0.7);
        ctx.beginPath();
        ctx.ellipse(0, 0, 7.5, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Cat Head
        const headY = -63 - stretch * 8;
        ctx.save();
        ctx.translate(-6, headY);
        ctx.rotate((a.headTilt || 0) + Math.sin(t * 1.1) * 0.04);

        // Pointed cat ears
        ctx.fillStyle = '#cf8241';
        ctx.strokeStyle = '#5c3317';
        ctx.lineWidth = 2;
        // Left ear
        ctx.beginPath();
        ctx.moveTo(-16, -8); ctx.lineTo(-19, -27); ctx.lineTo(-3, -15); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ebb0a2';
        ctx.beginPath();
        ctx.moveTo(-14, -10); ctx.lineTo(-16, -22); ctx.lineTo(-6, -15); ctx.closePath();
        ctx.fill();
        // Right ear
        ctx.fillStyle = '#cf8241';
        ctx.beginPath();
        ctx.moveTo(16, -8); ctx.lineTo(19, -27); ctx.lineTo(3, -15); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ebb0a2';
        ctx.beginPath();
        ctx.moveTo(14, -10); ctx.lineTo(16, -22); ctx.lineTo(6, -15); ctx.closePath();
        ctx.fill();

        // Head oval
        ctx.beginPath();
        ctx.ellipse(0, 0, 19, 16, 0, 0, Math.PI * 2);
        const headG = ctx.createRadialGradient(-5 + lDir * 6, -5, 2, 0, 0, 21);
        headG.addColorStop(0, '#f0b678');
        headG.addColorStop(0.7, '#d18442');
        headG.addColorStop(1, '#9e5a26');
        ctx.fillStyle = headG;
        ctx.fill();
        ctx.stroke();

        // Forehead tabby M-stripes
        ctx.strokeStyle = 'rgba(105, 52, 18, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -14); ctx.lineTo(0, -7);
        ctx.moveTo(-5, -13); ctx.lineTo(-3, -7);
        ctx.moveTo(5, -13); ctx.lineTo(3, -7);
        ctx.stroke();

        // Cream muzzle
        ctx.fillStyle = '#f8ead4';
        ctx.beginPath();
        ctx.ellipse(-4, 5, 5.5, 4.2, 0, 0, Math.PI * 2);
        ctx.ellipse(4, 5, 5.5, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Realistic warm amber-green cat eyes
        if (blink) {
          ctx.strokeStyle = '#472812';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-11, -1); ctx.quadraticCurveTo(-7.5, 1.5, -4, -1);
          ctx.moveTo(4, -1); ctx.quadraticCurveTo(7.5, 1.5, 11, -1);
          ctx.stroke();
        } else {
          [-7.5, 7.5].forEach((ex) => {
            ctx.fillStyle = '#c8c456';
            ctx.beginPath();
            ctx.ellipse(ex, -1.5, 4, 3.6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#241a10';
            ctx.beginPath();
            ctx.ellipse(ex, -1.5, 1.6, 3.1, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(ex - 1.2, -2.6, 1, 0, Math.PI * 2);
            ctx.fill();
          });
        }

        // Tiny pink nose & mouth
        ctx.fillStyle = '#d97c82';
        ctx.beginPath();
        ctx.moveTo(-2.5, 2.5); ctx.lineTo(2.5, 2.5); ctx.lineTo(0, 5.2); ctx.closePath();
        ctx.fill();

        // Fine real whiskers
        ctx.strokeStyle = 'rgba(255, 250, 240, 0.8)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-12, 3); ctx.lineTo(-27, 1);
        ctx.moveTo(-12, 6); ctx.lineTo(-26, 7);
        ctx.moveTo(12, 3); ctx.lineTo(27, 1);
        ctx.moveTo(12, 6); ctx.lineTo(26, 7);
        ctx.stroke();
        ctx.restore();
        break;
      }

      case 'pinwheel': {
        const ang = a.angle || 0;
        // Wooden stand base
        ctx.fillStyle = '#c89b6c';
        ctx.strokeStyle = '#6b492c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, -3, 18, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Wooden dowel stick
        ctx.fillStyle = '#d4aa7d';
        ctx.fillRect(-3, -64, 6, 61);
        ctx.strokeRect(-3, -64, 6, 61);

        // Spinning folded paper vanes
        ctx.save();
        ctx.translate(0, -64);
        ctx.rotate(ang);
        const vaneColors = [
          ['#e26d5c', '#c95242'],
          ['#f4d58d', '#ddb866'],
          ['#5fa8a0', '#458982'],
          ['#708d81', '#537065']
        ];
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate((i * Math.PI) / 2);
          // Back triangle
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(8, -28);
          ctx.lineTo(28, -14);
          ctx.closePath();
          ctx.fillStyle = vaneColors[i][1];
          ctx.fill();
          ctx.strokeStyle = '#5c3c28';
          ctx.lineWidth = 1.6;
          ctx.stroke();

          // Folded front curl
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(16, -24, 28, -14);
          ctx.quadraticCurveTo(14, -4, 0, 0);
          ctx.fillStyle = vaneColors[i][0];
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        // Brass center pin
        ctx.beginPath();
        ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#e6c26e';
        ctx.fill();
        ctx.strokeStyle = '#6b4d1e';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
        break;
      }

      case 'plant': {
        const sway = (a.sway || 0) + Math.sin(t * 1.4) * 0.03;

        // Lush botanical monstera leaves on curved stems
        const leaves = [
          { ang: -0.78, len: 48, rx: 14, ry: 20, col: '#4a8552', dark: '#35633c' },
          { ang: 0.72,  len: 46, rx: 14, ry: 19, col: '#467d4e', dark: '#315c38' },
          { ang: -0.34, len: 58, rx: 15, ry: 22, col: '#5a9c60', dark: '#3e7544' },
          { ang: 0.30,  len: 55, rx: 15, ry: 21, col: '#529158', dark: '#396b3e' },
          { ang: 0.02,  len: 64, rx: 16, ry: 23, col: '#67ab6c', dark: '#48824d' }
        ];
        leaves.forEach((lf, idx) => {
          const bend = sway * (0.7 + idx * 0.14);
          ctx.save();
          ctx.translate(0, -34);
          ctx.rotate(lf.ang + bend);
          // Stem
          ctx.strokeStyle = '#3f6e42';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(4, -lf.len * 0.5, 0, -lf.len);
          ctx.stroke();

          // Heart-like monstera leaf blade
          ctx.translate(0, -lf.len);
          ctx.beginPath();
          ctx.moveTo(0, 8);
          ctx.bezierCurveTo(-lf.rx * 1.25, 4, -lf.rx * 1.15, -lf.ry * 0.85, 0, -lf.ry);
          ctx.bezierCurveTo(lf.rx * 1.15, -lf.ry * 0.85, lf.rx * 1.25, 4, 0, 8);
          ctx.closePath();
          const lg = ctx.createLinearGradient(-lf.rx, -lf.ry, lf.rx, 8);
          lg.addColorStop(0, lf.col);
          lg.addColorStop(1, lf.dark);
          ctx.fillStyle = lg;
          ctx.fill();
          ctx.strokeStyle = '#294d2e';
          ctx.lineWidth = 1.6;
          ctx.stroke();

          // Center leaf vein
          ctx.strokeStyle = 'rgba(182, 232, 174, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, 6);
          ctx.lineTo(0, -lf.ry * 0.78);
          ctx.stroke();
          ctx.restore();
        });

        // Terracotta pot & saucer
        ctx.fillStyle = '#b35c3b';
        ctx.strokeStyle = '#5e2e1c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, -2, 22, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Pot body
        ctx.beginPath();
        ctx.moveTo(-21, -30);
        ctx.lineTo(21, -30);
        ctx.lineTo(15, -3);
        ctx.lineTo(-15, -3);
        ctx.closePath();
        const potG = ctx.createLinearGradient(-22 + lDir * 8, -30, 22 + lDir * 8, -3);
        potG.addColorStop(0, '#dc8661');
        potG.addColorStop(0.55, '#c46a45');
        potG.addColorStop(1, '#94482a');
        ctx.fillStyle = potG;
        ctx.fill();
        ctx.stroke();

        // Pot rim
        ctx.fillStyle = '#d47b56';
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(-24, -37, 48, 9, 3) : ctx.rect(-24, -37, 48, 9);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'bubbles': {
        const tilt = a.tilt || 0;
        ctx.save();
        ctx.rotate(tilt);

        // Bubble wand sticking out of bottle
        ctx.strokeStyle = '#e06b8b';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(3, -46);
        ctx.lineTo(7, -70);
        ctx.stroke();
        // Wand circular ring
        ctx.beginPath();
        ctx.ellipse(9, -81, 10, 12, 0.14, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(180, 238, 255, 0.36)';
        ctx.fill();
        ctx.strokeStyle = '#e06b8b';
        ctx.lineWidth = 3.4;
        ctx.stroke();

        // Translucent plastic soap bottle
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(-16, -44, 32, 44, 7) : ctx.rect(-16, -44, 32, 44);
        const bg = ctx.createLinearGradient(-16, -44, 16, 0);
        bg.addColorStop(0, 'rgba(130, 198, 232, 0.85)');
        bg.addColorStop(0.5, 'rgba(92, 168, 212, 0.78)');
        bg.addColorStop(1, 'rgba(68, 134, 178, 0.88)');
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.strokeStyle = '#385d78';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Soapy liquid inside
        ctx.fillStyle = 'rgba(218, 245, 255, 0.42)';
        ctx.fillRect(-14, -26, 28, 24);

        // Bottle neck & screw collar
        ctx.fillStyle = '#f2d06b';
        ctx.strokeStyle = '#6e5620';
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(-12, -52, 24, 9, 3) : ctx.rect(-12, -52, 24, 9);
        ctx.fill();
        ctx.stroke();

        // Specular highlight stripe
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-10, -39);
        ctx.lineTo(-10, -8);
        ctx.stroke();
        ctx.restore();
        break;
      }

      case 'pitcher': {
        const slosh = (a.slosh || 0) * Math.sin(t * 9.5);

        // Curved glass handle
        ctx.beginPath();
        ctx.moveTo(19, -58);
        ctx.bezierCurveTo(38, -58, 38, -18, 18, -16);
        ctx.strokeStyle = 'rgba(155, 192, 208, 0.85)';
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(84, 118, 134, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Glass body shape
        ctx.beginPath();
        ctx.moveTo(-22, -68);
        ctx.lineTo(-17, -64);
        ctx.bezierCurveTo(-24, -44, -24, -12, -16, -2);
        ctx.lineTo(16, -2);
        ctx.bezierCurveTo(24, -12, 23, -44, 18, -66);
        ctx.closePath();
        const gg = ctx.createLinearGradient(-22, -66, 22, -2);
        gg.addColorStop(0, 'rgba(224, 244, 252, 0.56)');
        gg.addColorStop(0.5, 'rgba(186, 224, 238, 0.34)');
        gg.addColorStop(1, 'rgba(156, 204, 222, 0.58)');
        ctx.fillStyle = gg;
        ctx.fill();

        // Clear rippling water inside pitcher
        ctx.save();
        ctx.clip();
        const waterY = -36;
        ctx.beginPath();
        ctx.moveTo(-28, waterY + slosh * 9);
        ctx.quadraticCurveTo(0, waterY - slosh * 8, 28, waterY - slosh * 9);
        ctx.lineTo(28, 4);
        ctx.lineTo(-28, 4);
        ctx.closePath();
        const wg = ctx.createLinearGradient(0, waterY - 8, 0, 0);
        wg.addColorStop(0, 'rgba(130, 212, 240, 0.58)');
        wg.addColorStop(1, 'rgba(84, 172, 212, 0.72)');
        ctx.fillStyle = wg;
        ctx.fill();
        // Water surface shimmer
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-22, waterY + slosh * 7);
        ctx.quadraticCurveTo(0, waterY - slosh * 7, 22, waterY - slosh * 7);
        ctx.stroke();
        ctx.restore();

        // Crisp glass outline & highlights
        ctx.beginPath();
        ctx.moveTo(-22, -68);
        ctx.lineTo(-17, -64);
        ctx.bezierCurveTo(-24, -44, -24, -12, -16, -2);
        ctx.lineTo(16, -2);
        ctx.bezierCurveTo(24, -12, 23, -44, 18, -66);
        ctx.closePath();
        ctx.strokeStyle = 'rgba(78, 114, 130, 0.78)';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Bright glass specular streaks
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-13, -56); ctx.quadraticCurveTo(-17, -34, -12, -10);
        ctx.stroke();
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(11, -54); ctx.lineTo(11, -14);
        ctx.stroke();
        break;
      }

      case 'horse': {
        const rock = a.rock || 0;
        ctx.save();
        ctx.translate(0, -10);
        ctx.rotate(rock);
        ctx.translate(0, 10);

        // Curved wooden rocker rail
        ctx.beginPath();
        ctx.moveTo(-40, -10);
        ctx.quadraticCurveTo(0, 5, 40, -10);
        ctx.strokeStyle = '#9e683b';
        ctx.lineWidth = 6.5;
        ctx.stroke();
        ctx.strokeStyle = '#5c381c';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Wooden legs
        ctx.strokeStyle = '#c48f5a';
        ctx.lineWidth = 7.5;
        ctx.beginPath();
        ctx.moveTo(-18, -32); ctx.lineTo(-24, -6);
        ctx.moveTo(18, -32);  ctx.lineTo(24, -6);
        ctx.stroke();
        ctx.strokeStyle = '#5c381c';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Wooden horse body & neck & head
        ctx.beginPath();
        ctx.moveTo(24, -36);
        ctx.quadraticCurveTo(26, -24, 16, -24);
        ctx.lineTo(-14, -24);
        ctx.quadraticCurveTo(-24, -24, -24, -36);
        ctx.lineTo(-28, -56);
        ctx.lineTo(-42, -52);
        ctx.quadraticCurveTo(-46, -58, -38, -64);
        ctx.lineTo(-24, -74);
        ctx.lineTo(-18, -82);
        ctx.lineTo(-14, -72);
        ctx.quadraticCurveTo(-6, -64, -8, -44);
        ctx.lineTo(20, -44);
        ctx.closePath();
        const hg = ctx.createLinearGradient(-40, -76, 26, -24);
        hg.addColorStop(0, '#e3ba88');
        hg.addColorStop(0.6, '#cc9a64');
        hg.addColorStop(1, '#a87442');
        ctx.fillStyle = hg;
        ctx.fill();
        ctx.strokeStyle = '#5c381c';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Painted red wooden saddle & mane
        ctx.fillStyle = '#c94c42';
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(-8, -46, 20, 12, 4) : ctx.rect(-8, -46, 20, 12);
        ctx.fill();
        ctx.stroke();

        // Yarn tail
        ctx.strokeStyle = '#754624';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(24, -40);
        ctx.quadraticCurveTo(36, -34, 34, -20);
        ctx.stroke();

        // Tiny painted wooden peg eye
        ctx.fillStyle = '#3d2412';
        ctx.beginPath();
        ctx.arc(-26, -64, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }

      case 'kettle': {
        const rattle = a.rattle || 0;
        const lidJig = Math.sin(t * 44) * rattle * 2.5;

        // Arched wooden & metal top handle
        ctx.beginPath();
        ctx.arc(0, -48, 25, Math.PI * 1.12, Math.PI * 1.88);
        ctx.strokeStyle = '#47362c';
        ctx.lineWidth = 6.5;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -48, 25, Math.PI * 1.32, Math.PI * 1.68);
        ctx.strokeStyle = '#b87a4a';
        ctx.lineWidth = 8.5;
        ctx.stroke();

        // Enamel spout
        ctx.beginPath();
        ctx.moveTo(-24, -22);
        ctx.quadraticCurveTo(-44, -24, -44, -48);
        ctx.lineTo(-36, -50);
        ctx.quadraticCurveTo(-34, -34, -20, -34);
        ctx.closePath();
        ctx.fillStyle = '#5b8f82';
        ctx.fill();
        ctx.strokeStyle = '#2d4740';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Kettle body (matte sage-green enamel)
        ctx.beginPath();
        ctx.moveTo(-28, -4);
        ctx.bezierCurveTo(-32, -26, -24, -46, -16, -50);
        ctx.lineTo(16, -50);
        ctx.bezierCurveTo(24, -46, 32, -26, 28, -4);
        ctx.closePath();
        const kg = ctx.createLinearGradient(-30 + lDir * 10, -48, 30 + lDir * 10, -4);
        kg.addColorStop(0, '#8ec2b4');
        kg.addColorStop(0.5, '#5f9688');
        kg.addColorStop(1, '#3d695e');
        ctx.fillStyle = kg;
        ctx.fill();
        ctx.strokeStyle = '#2d4740';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Lid + wooden knob (rattles when steaming!)
        ctx.save();
        ctx.translate(0, -50 - Math.abs(lidJig));
        ctx.rotate(lidJig * 0.04);
        ctx.beginPath();
        ctx.ellipse(0, 0, 15, 5, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#d9dedc';
        ctx.fill();
        ctx.strokeStyle = '#2d4740';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -7, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#a86b3e';
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        break;
      }

      case 'umbrella': {
        const open = a.open != null ? a.open : 1;
        const spread = 12 + open * 30;
        const tipY = -88;
        const hemY = -50 + (1 - open) * 26;

        // Wooden J-handle & shaft
        ctx.strokeStyle = '#7a4f30';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(0, tipY);
        ctx.lineTo(0, -8);
        ctx.arc(6.5, -8, 6.5, Math.PI, 0, true);
        ctx.stroke();

        // Canopy fabric (classic mustard-ochre & cream real umbrella)
        ctx.beginPath();
        ctx.moveTo(-spread, hemY);
        ctx.quadraticCurveTo(-spread * 0.88, tipY + 6, 0, tipY + 4);
        ctx.quadraticCurveTo(spread * 0.88, tipY + 6, spread, hemY);
        if (open > 0.35) {
          ctx.quadraticCurveTo(spread * 0.65, hemY - 6, spread * 0.35, hemY);
          ctx.quadraticCurveTo(0, hemY - 6, -spread * 0.35, hemY);
          ctx.quadraticCurveTo(-spread * 0.65, hemY - 6, -spread, hemY);
        }
        ctx.closePath();
        const ug = ctx.createLinearGradient(-spread, tipY, spread, hemY);
        ug.addColorStop(0, '#e3a64b');
        ug.addColorStop(0.5, '#d48735');
        ug.addColorStop(1, '#ab6222');
        ctx.fillStyle = ug;
        ctx.fill();
        ctx.strokeStyle = '#5c3416';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Cream panel stripe
        if (open > 0.25) {
          ctx.beginPath();
          ctx.moveTo(-spread * 0.35, hemY);
          ctx.quadraticCurveTo(-spread * 0.28, tipY + 10, 0, tipY + 4);
          ctx.quadraticCurveTo(spread * 0.28, tipY + 10, spread * 0.35, hemY);
          ctx.quadraticCurveTo(0, hemY - 6, -spread * 0.35, hemY);
          ctx.closePath();
          ctx.fillStyle = '#f7ecd5';
          ctx.fill();
          ctx.stroke();
        }
        break;
      }
    }

    ctx.restore();
  }

  // ==========================================================
  // EXACT MATCHED OPTICAL WALL-SHADOW SILHOUETTE
  // Drawn upright in wall-space with base at y = 0, rising into negative y (~ -95px)
  // All subpaths strictly clockwise for clean solid nonzero fills!
  // ==========================================================
  function buildWallShadowPath(ctx, id, t, anim) {
    const a = anim || {};
    ctx.beginPath();

    switch (id) {
      case 'cat': {
        const tailWag = Math.sin(t * 2.2 + (a.tailBoost || 0) * 6) * (0.28 + (a.tailBoost || 0) * 0.45);
        const pawLift = a.pawLift || 0;
        const stretch = a.stretch || 0;
        const headY = -63 - stretch * 8;

        // Torso (clockwise)
        ctx.moveTo(-22, 0);
        ctx.bezierCurveTo(-28, -24, -22, -52 - stretch * 6, -4, -56 - stretch * 6);
        ctx.bezierCurveTo(18, -56 - stretch * 6, 28, -26, 24, 0);
        ctx.closePath();

        // Head + ears
        addEllipse(ctx, -6, headY, 19, 16, 0);
        ctx.moveTo(-22, headY - 8); ctx.lineTo(-25, headY - 28); ctx.lineTo(-9, headY - 14); ctx.closePath();
        ctx.moveTo(-3, headY - 14); ctx.lineTo(13, headY - 28); ctx.lineTo(10, headY - 8); ctx.closePath();

        // Lifted paw silhouette when batting (clockwise winding!)
        if (pawLift > 0.05) {
          addEllipse(ctx, -14 - pawLift * 8, -8 - pawLift * 34, 8, 6, -pawLift * 0.6);
          ctx.moveTo(-6, -18);
          ctx.lineTo(-8 - pawLift * 5, -4 - pawLift * 30);
          ctx.lineTo(-14 - pawLift * 8, -8 - pawLift * 34);
          ctx.lineTo(-14, -22);
          ctx.closePath();
        }
        break;
      }

      case 'pinwheel': {
        const ang = a.angle || 0;
        addEllipse(ctx, 0, -3, 18, 6, 0);
        ctx.rect(-3.5, -64, 7, 62);
        for (let i = 0; i < 4; i++) {
          const rot = ang + (i * Math.PI) / 2;
          const c = Math.cos(rot);
          const s = Math.sin(rot);
          const p1x = 0, p1y = -64;
          const p2x = 8 * c - (-29) * s, p2y = -64 + 8 * s + (-29) * c;
          const p3x = 30 * c - (-14) * s, p3y = -64 + 30 * s + (-14) * c;
          ctx.moveTo(p1x, p1y);
          ctx.lineTo(p2x, p2y);
          ctx.lineTo(p3x, p3y);
          ctx.closePath();
        }
        addCircle(ctx, 0, -64, 6);
        break;
      }

      case 'plant': {
        const sway = (a.sway || 0) + Math.sin(t * 1.4) * 0.03;
        // Pot silhouette (clockwise)
        ctx.moveTo(-24, -37);
        ctx.lineTo(24, -37);
        ctx.lineTo(24, -28);
        ctx.lineTo(20, -28);
        ctx.lineTo(15, -2);
        ctx.lineTo(-15, -2);
        ctx.lineTo(-20, -28);
        ctx.lineTo(-24, -28);
        ctx.closePath();

        // Leaves (stems stroked smoothly in strokeWallShadowDetails!)
        const leaves = [
          { ang: -0.78, len: 48, rx: 15, ry: 21 },
          { ang: 0.72,  len: 46, rx: 15, ry: 20 },
          { ang: -0.34, len: 58, rx: 16, ry: 23 },
          { ang: 0.30,  len: 55, rx: 16, ry: 22 },
          { ang: 0.02,  len: 64, rx: 17, ry: 24 }
        ];
        leaves.forEach((lf, idx) => {
          const rot = lf.ang + sway * (0.7 + idx * 0.14);
          const tx = Math.sin(rot) * lf.len;
          const ty = -34 - Math.cos(rot) * lf.len;
          addEllipse(ctx, tx, ty - 4, lf.rx, lf.ry * 0.78, rot);
        });
        break;
      }

      case 'bubbles': {
        // Bottle silhouette (wand stem & hollow ring stroked smoothly in strokeWallShadowDetails!)
        ctx.rect(-16, -45, 32, 45);
        ctx.rect(-12, -53, 24, 10);
        break;
      }

      case 'pitcher': {
        // Glass pitcher silhouette (handle stroked smoothly in strokeWallShadowDetails!)
        ctx.moveTo(-22, -68);
        ctx.lineTo(18, -66);
        ctx.bezierCurveTo(24, -44, 24, -12, 16, -2);
        ctx.lineTo(-16, -2);
        ctx.bezierCurveTo(-24, -12, -24, -44, -17, -64);
        ctx.closePath();
        break;
      }

      case 'horse': {
        const rock = a.rock || 0;
        const pts = [
          [-40, -10], [0, -2], [40, -10], [38, -4], [0, 4], [-38, -4]
        ];
        // Transform helper for rocking angle around (0, -10)
        const tx = (x, y) => x * Math.cos(rock) - (y + 10) * Math.sin(rock);
        const ty = (x, y) => -10 + x * Math.sin(rock) + (y + 10) * Math.cos(rock);

        // Rocker rail
        ctx.moveTo(tx(-40, -11), ty(-40, -11));
        ctx.lineTo(tx(0, -3), ty(0, -3));
        ctx.lineTo(tx(40, -11), ty(40, -11));
        ctx.lineTo(tx(40, -5), ty(40, -5));
        ctx.lineTo(tx(0, 3), ty(0, 3));
        ctx.lineTo(tx(-40, -5), ty(-40, -5));
        ctx.closePath();

        // Legs
        [[-18, -32, -24, -6], [18, -32, 24, -6]].forEach(([x1, y1, x2, y2]) => {
          ctx.moveTo(tx(x1 - 4, y1), ty(x1 - 4, y1));
          ctx.lineTo(tx(x1 + 4, y1), ty(x1 + 4, y1));
          ctx.lineTo(tx(x2 + 4, y2), ty(x2 + 4, y2));
          ctx.lineTo(tx(x2 - 4, y2), ty(x2 - 4, y2));
          ctx.closePath();
        });

        // Horse silhouette (clockwise)
        const body = [
          [-24, -36], [-28, -56], [-42, -52], [-42, -62], [-24, -74],
          [-18, -83], [-13, -72], [-8, -46], [22, -46], [34, -34],
          [34, -20], [26, -24], [24, -24], [-22, -24]
        ];
        ctx.moveTo(tx(body[0][0], body[0][1]), ty(body[0][0], body[0][1]));
        for (let i = 1; i < body.length; i++) {
          ctx.lineTo(tx(body[i][0], body[i][1]), ty(body[i][0], body[i][1]));
        }
        ctx.closePath();
        break;
      }

      case 'kettle': {
        const rattle = a.rattle || 0;
        const lidJig = Math.abs(Math.sin(t * 44) * rattle * 2.5);
        // Body (clockwise)
        ctx.moveTo(-28, -4);
        ctx.bezierCurveTo(-32, -26, -24, -46, -16, -50);
        ctx.lineTo(16, -50);
        ctx.bezierCurveTo(24, -46, 32, -26, 28, -4);
        ctx.closePath();
        // Spout (clockwise)
        ctx.moveTo(-20, -34);
        ctx.quadraticCurveTo(-34, -34, -36, -50);
        ctx.lineTo(-44, -48);
        ctx.quadraticCurveTo(-44, -24, -24, -22);
        ctx.closePath();
        // Lid & knob (handle stroked smoothly in strokeWallShadowDetails!)
        addEllipse(ctx, 0, -51 - lidJig, 15, 5, 0);
        addCircle(ctx, 0, -58 - lidJig, 5.5);
        break;
      }

      case 'umbrella': {
        const open = a.open != null ? a.open : 1;
        const spread = 12 + open * 30;
        const tipY = -88;
        const hemY = -50 + (1 - open) * 26;
        // Shaft
        ctx.rect(-2.5, tipY, 5, 82);
        addCircle(ctx, 6.5, -5, 4);
        // Canopy (clockwise)
        ctx.moveTo(-spread, hemY);
        ctx.quadraticCurveTo(-spread * 0.88, tipY + 6, 0, tipY + 4);
        ctx.quadraticCurveTo(spread * 0.88, tipY + 6, spread, hemY);
        if (open > 0.35) {
          ctx.quadraticCurveTo(spread * 0.65, hemY - 6, spread * 0.35, hemY);
          ctx.quadraticCurveTo(0, hemY - 6, -spread * 0.35, hemY);
          ctx.quadraticCurveTo(-spread * 0.65, hemY - 6, -spread, hemY);
        }
        ctx.closePath();
        break;
      }
    }
  }

  // Smooth continuous stroked shadow parts (tails, stems, rings, handles — zero beaded dots!)
  function strokeWallShadowDetails(ctx, id, t, anim, strokeStyle) {
    const a = anim || {};
    ctx.save();
    ctx.strokeStyle = strokeStyle;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (id) {
      case 'cat': {
        const tailWag = Math.sin(t * 2.2 + (a.tailBoost || 0) * 6) * (0.28 + (a.tailBoost || 0) * 0.45);
        const stretch = a.stretch || 0;
        const headY = -63 - stretch * 8;
        ctx.save();
        ctx.translate(22, -12);
        ctx.rotate(tailWag);
        ctx.lineWidth = 9.5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(24, -4, 30, -34, 16, -46);
        ctx.stroke();
        ctx.restore();

        // Crisp fine cat whiskers visible on the giant spotlight silhouette!
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-18, headY + 3); ctx.lineTo(-35, headY + 1);
        ctx.moveTo(-18, headY + 6); ctx.lineTo(-34, headY + 8);
        ctx.moveTo(6, headY + 3);   ctx.lineTo(23, headY + 1);
        ctx.moveTo(6, headY + 6);   ctx.lineTo(22, headY + 8);
        ctx.stroke();
        break;
      }
      case 'plant': {
        const sway = (a.sway || 0) + Math.sin(t * 1.4) * 0.03;
        const leaves = [
          { ang: -0.78, len: 36 },
          { ang: 0.72,  len: 34 },
          { ang: -0.34, len: 44 },
          { ang: 0.30,  len: 42 },
          { ang: 0.02,  len: 50 }
        ];
        ctx.lineWidth = 3.2;
        leaves.forEach((lf, idx) => {
          const rot = lf.ang + sway * (0.7 + idx * 0.14);
          const tx = Math.sin(rot) * lf.len;
          const ty = -34 - Math.cos(rot) * lf.len;
          ctx.beginPath();
          ctx.moveTo(0, -34);
          ctx.quadraticCurveTo(tx * 0.5 + 2, -34 + (ty + 34) * 0.5, tx, ty);
          ctx.stroke();
        });
        break;
      }
      case 'bubbles': {
        const tilt = a.tilt || 0;
        ctx.rotate(tilt);
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(3, -46);
        ctx.lineTo(7, -70);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(9, -81, 10, 12, 0.14, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }
      case 'pitcher': {
        ctx.lineWidth = 6.2;
        ctx.beginPath();
        ctx.moveTo(19, -58);
        ctx.bezierCurveTo(38, -58, 38, -18, 18, -16);
        ctx.stroke();
        break;
      }
      case 'kettle': {
        ctx.lineWidth = 7.5;
        ctx.beginPath();
        ctx.arc(0, -48, 25, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
        break;
      }
    }
    ctx.restore();
  }

  // Render crisp thumbnail for bottom toy dock
  function renderToyThumb(canvas, id) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = 46 * dpr;
    canvas.height = 46 * dpr;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.translate(23, 40);
    ctx.scale(0.42, 0.42);
    drawRealObject(ctx, id, 0, { open: 1 }, -0.4, 0.6);
    ctx.restore();
  }

  global.RoomObjects = {
    OBJECT_DEFS,
    drawRealObject,
    buildWallShadowPath,
    strokeWallShadowDetails,
    renderToyThumb
  };
})(window);

// Three uncluttered real-life stages (Home Kitchen, Home Bathroom, Neighborhood Park)
// Each stage features ONE crystal-clear, high-contrast, real-causality Big Change ("一度に一つ、はっきりと")
(function (global) {
  'use strict';

  const M = global.Materials;
  const PI = Math.PI;

  function makeActor(cfg) {
    return Object.assign({
      x: cfg.homeX,
      y: cfg.homeY,
      vx: 0,
      vy: 0,
      rot: 0,
      vrot: 0,
      radius: 66,
      floorOffset: 44,
      restitution: 0.42,
      draggable: true,
      fixed: false,
      buoyant: false,
      squash: 1,
      squashVel: 0,
      state: {}
    }, cfg);
  }

  // =========================================================================
  // STAGE 0: HOME KITCHEN COUNTER (自宅の台所)
  // ONE BIG CHANGE: Flat pancake batter in dark skillet swells into ONE towering golden fluffy castella cake!
  // =========================================================================
  function createKitchenStage(patterns) {
    const actors = [
      // 1. HERO: Cast-Iron Skillet + Rising Golden Castella Cake (フライパンと巨大な黄金カステラ)
      makeActor({
        id: 'fryingPan',
        homeX: -195,
        homeY: 204,
        radius: 92,
        floorOffset: 34,
        fixed: true,
        draggable: false,
        state: {
          riseT: 0,          // 0 = flat batter, 1 = full giant cake!
          risen: false,
          lidSlide: 0,       // 0 = on pan, 1 = lifted off to left
          jiggle: 0,
          steamT: 0,
          // Detached giant cake physics when flipped 180°!
          cakeDetached: false,
          cakeX: -195,
          cakeY: 112,
          cakeVx: 0,
          cakeVy: 0,
          cakeRot: 0
        },
        onTap(actor, stage, game) {
          if (actor.state.risen) {
            actor.state.jiggle = 1.3;
            game.audio.cakeJiggle();
            return;
          }
          actor.state.jiggle = 0.7;
          actor.state.steamT = 1.2;
          game.audio.lidRattle();
          stage.markDiscovery(0);
          game.addBuildup(24);
        },
        draw(ctx, actor, stage, game) {
          const t = game.time;
          const st = actor.state;
          const preWarm = st.risen ? 1 : M.clamp(game.buildup / 100, 0, 1);

          ctx.save();
          // Matte dark trivet ring under skillet
          ctx.fillStyle = '#363432';
          ctx.beginPath();
          ctx.ellipse(0, 32, 78, 12, 0, 0, PI * 2);
          ctx.fill();
          if (preWarm > 0.15) {
            ctx.strokeStyle = `rgba(218, 102, 42, ${preWarm * 0.55})`;
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.ellipse(0, 32, 64, 9, 0, 0, PI * 2);
            ctx.stroke();
          }

          // Skillet wooden handle extending cleanly to the right
          ctx.save();
          ctx.translate(68, 4);
          ctx.rotate(-0.16);
          ctx.fillStyle = '#4A4E57';
          ctx.fillRect(-4, -5, 22, 10);
          const hGrad = ctx.createLinearGradient(14, -9, 14, 9);
          hGrad.addColorStop(0, '#C8925A');
          hGrad.addColorStop(0.55, '#A46D39');
          hGrad.addColorStop(1, '#754922');
          ctx.fillStyle = hGrad;
          ctx.beginPath();
          ctx.roundRect(14, -8, 68, 16, 7);
          ctx.fill();
          ctx.restore();

          // Dark cast-iron pan back rim
          ctx.fillStyle = '#24262B';
          ctx.beginPath();
          ctx.ellipse(0, -4, 78, 14, 0, 0, PI * 2);
          ctx.fill();

          // Batter / Giant Castella Cake inside pan (unless detached mid-flip!)
          if (!st.cakeDetached) {
            const cakeH = st.risen
              ? M.lerp(18, 212, M.smoothstep(0, 1, st.riseT))
              : 10 + preWarm * 14;
            const cakeW = st.risen
              ? M.lerp(66, 84, M.smoothstep(0, 1, st.riseT))
              : 65;
            drawCastellaCake(ctx, 0, -2, cakeW, cakeH, st.riseT, st.jiggle, t);
          }

          // Cast-iron skillet front wall (dark high-contrast frame!)
          const pGrad = ctx.createLinearGradient(-78, 0, 78, 0);
          pGrad.addColorStop(0, '#626670');
          pGrad.addColorStop(0.28, '#3F434B');
          pGrad.addColorStop(0.75, '#292C33');
          pGrad.addColorStop(1, '#40444D');
          ctx.fillStyle = pGrad;
          ctx.strokeStyle = '#1D1F24';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-78, -4);
          ctx.quadraticCurveTo(0, 10, 78, -4);
          ctx.lineTo(68, 28);
          ctx.quadraticCurveTo(0, 38, -68, 28);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Clear domed Glass Lid (sits cleanly on skillet BEFORE climax; rises & slides softly aside when cake swells!)
          const slide = M.smoothstep(0, 1, st.lidSlide);
          const lidX = -slide * 155;
          const lidY = -6 - Math.sin(slide * PI) * 140 + slide * 36;
          const lidRot = -slide * 0.42;
          const lidWobble = (!st.risen && (st.jiggle > 0.05 || preWarm > 0.65))
            ? Math.sin(t * 26) * (0.025 + st.jiggle * 0.04)
            : 0;

          ctx.save();
          ctx.translate(lidX, lidY);
          ctx.rotate(lidRot + lidWobble);
          const lidGrad = ctx.createRadialGradient(-24, -28, 6, 0, -10, 78);
          lidGrad.addColorStop(0, 'rgba(255, 255, 255, 0.56)');
          lidGrad.addColorStop(0.55, 'rgba(225, 238, 245, 0.22)');
          lidGrad.addColorStop(1, 'rgba(170, 190, 206, 0.4)');
          ctx.fillStyle = lidGrad;
          ctx.strokeStyle = '#929BA6';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-75, 0);
          ctx.quadraticCurveTo(-58, -48, 0, -48);
          ctx.quadraticCurveTo(58, -48, 75, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Crisp glass reflection highlight
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, -4, 54, PI * 1.15, PI * 1.42);
          ctx.stroke();
          // Lid handle knob
          ctx.fillStyle = '#2E3138';
          ctx.beginPath();
          ctx.roundRect(-14, -59, 28, 12, 5);
          ctx.fill();
          ctx.restore();

          // Gentle warm steam wisps rising calmly above the cake
          if (st.risen || st.steamT > 0.05 || preWarm > 0.4) {
            const sAlpha = st.risen ? 0.42 : Math.max(st.steamT * 0.35, (preWarm - 0.4) * 0.4);
            const steamBaseY = st.risen && !st.cakeDetached ? -224 : -60;
            ctx.save();
            ctx.strokeStyle = `rgba(255, 255, 255, ${sAlpha})`;
            ctx.lineWidth = 4;
            ctx.lineCap = 'round';
            [-28, 0, 28].forEach((sx, i) => {
              const phase = ((t * 0.65 + i * 0.33) % 1);
              ctx.globalAlpha = sAlpha * Math.sin(phase * PI);
              ctx.beginPath();
              ctx.moveTo(sx, steamBaseY - phase * 18);
              ctx.quadraticCurveTo(sx + Math.sin(t * 2 + i) * 10, steamBaseY - 26 - phase * 24, sx, steamBaseY - 52 - phase * 28);
              ctx.stroke();
            });
            ctx.restore();
          }

          ctx.restore();
        }
      }),

      // 2. Clear Drinking Glass with Water (ガラスのコップ)
      makeActor({
        id: 'waterCup',
        homeX: 55,
        homeY: 204,
        radius: 52,
        floorOffset: 34,
        restitution: 0.2,
        state: { fill: 0.72 },
        onTap(actor, stage, game) {
          game.audio.glassClink(0.75);
          actor.squashVel += 2.2;
          actor.state.fill = Math.min(0.88, actor.state.fill + 0.14);
          for (let i = 0; i < 5; i++) {
            stage.items.push({
              kind: 'water',
              x: actor.x + (Math.random() - 0.5) * 26,
              y: actor.y - 28,
              vx: (Math.random() - 0.5) * 75,
              vy: -120 - Math.random() * 60,
              size: 5 + Math.random() * 2.5,
              life: 1.3
            });
          }
          stage.markDiscovery(1);
          game.addBuildup(16);
        },
        draw(ctx, actor) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(-27, -34);
          ctx.lineTo(27, -34);
          ctx.lineTo(22, 34);
          ctx.lineTo(-22, 34);
          ctx.closePath();

          ctx.fillStyle = 'rgba(232, 246, 252, 0.44)';
          ctx.fill();

          if (actor.state.fill > 0.04) {
            ctx.save();
            ctx.clip();
            const topY = 32 - actor.state.fill * 56;
            const wg = ctx.createLinearGradient(0, topY, 0, 34);
            wg.addColorStop(0, 'rgba(128, 206, 238, 0.65)');
            wg.addColorStop(1, 'rgba(72, 162, 206, 0.78)');
            ctx.fillStyle = wg;
            ctx.fillRect(-32, topY, 64, 70);
            ctx.fillStyle = 'rgba(235, 252, 255, 0.8)';
            ctx.beginPath();
            ctx.ellipse(0, topY, 24, 4, 0, 0, PI * 2);
            ctx.fill();
            ctx.restore();
          }

          ctx.strokeStyle = 'rgba(115, 155, 175, 0.85)';
          ctx.lineWidth = 2.6;
          ctx.stroke();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
          ctx.fillRect(-20, 28, 40, 5);
          ctx.beginPath();
          ctx.roundRect(-19, -26, 6, 48, 3);
          ctx.fill();
          ctx.restore();
        }
      }),

      // 3. Glossy Red Fuji Apple (本物のリンゴ)
      makeActor({
        id: 'redApple',
        homeX: 195,
        homeY: 208,
        radius: 46,
        floorOffset: 30,
        restitution: 0.54,
        onTap(actor, stage, game) {
          const grav = game.side === 0 ? 1 : -1;
          actor.vy = -grav * 340;
          actor.vx = (Math.random() - 0.5) * 200;
          actor.vrot = (Math.random() - 0.5) * 8;
          game.audio.woodClack(0.7);
          game.addBuildup(16);
        },
        draw(ctx) {
          ctx.save();
          const g = ctx.createRadialGradient(-12, -12, 4, 0, 4, 38);
          g.addColorStop(0, '#F56951');
          g.addColorStop(0.55, '#C93026');
          g.addColorStop(1, '#781712');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(0, -24);
          ctx.bezierCurveTo(28, -32, 36, 4, 20, 26);
          ctx.quadraticCurveTo(8, 34, 0, 27);
          ctx.quadraticCurveTo(-8, 34, -20, 26);
          ctx.bezierCurveTo(-36, 4, -28, -32, 0, -24);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 240, 225, 0.52)';
          ctx.beginPath();
          ctx.ellipse(-12, -10, 7, 12, -0.35, 0, PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#5C3B1E';
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, -22);
          ctx.quadraticCurveTo(2, -32, 6, -37);
          ctx.stroke();
          ctx.fillStyle = '#5D9143';
          ctx.strokeStyle = '#3C6328';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(15, -31, 12, 5.5, -0.35, 0, PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }),

      // 4. Real Calico House Cat (本物の三毛猫 — calmly turns to gaze UP at the giant golden cake!)
      makeActor({
        id: 'calicoCat',
        homeX: 375,
        homeY: 186,
        radius: 76,
        floorOffset: 52,
        restitution: 0.15,
        state: { purrTimer: 0, rightingAngle: 0, gazeUp: 0 },
        onTap(actor, stage, game) {
          actor.state.purrTimer = 1.6;
          actor.squashVel += 2.4;
          game.audio.catPurr();
          game.addBuildup(16);
        },
        draw(ctx, actor, stage, game) {
          const t = game.time;
          const breath = Math.sin(t * 2.4) * 2;
          const blink = ((t + 1.1) % 4.6) > 4.44 || actor.state.purrTimer > 0.2;

          ctx.save();
          ctx.rotate(actor.state.rightingAngle);

          // Swaying calico tail
          ctx.strokeStyle = '#363230';
          ctx.lineWidth = 11;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(42, 34);
          ctx.bezierCurveTo(72, 28, 76 + Math.sin(t * 2.4) * 9, -8, 62 + Math.sin(t * 2.4) * 11, -24);
          ctx.stroke();
          ctx.strokeStyle = '#D17A3A';
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(64 + Math.sin(t * 2.4) * 8, -4);
          ctx.lineTo(62 + Math.sin(t * 2.4) * 11, -24);
          ctx.stroke();

          // Seated body
          const bGrad = ctx.createRadialGradient(-16, -6, 10, 0, 14, 58);
          bGrad.addColorStop(0, '#FFFDF8');
          bGrad.addColorStop(0.75, '#EDE4D6');
          bGrad.addColorStop(1, '#CFC2B0');
          ctx.fillStyle = bGrad;
          ctx.strokeStyle = '#9C8D7B';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(6, 14 - breath * 0.4, 42, 38 + breath * 0.3, 0.1, 0, PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.save();
          ctx.clip();
          ctx.fillStyle = '#CE7438';
          ctx.beginPath();
          ctx.ellipse(28, 4, 24, 22, 0.4, 0, PI * 2);
          ctx.fill();
          ctx.fillStyle = '#383431';
          ctx.beginPath();
          ctx.ellipse(34, 28, 20, 18, -0.2, 0, PI * 2);
          ctx.fill();
          ctx.restore();

          // Front paws
          ctx.fillStyle = '#FAF5EC';
          ctx.strokeStyle = '#9C8D7B';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(-20, 44, 13, 8, 0, 0, PI * 2);
          ctx.ellipse(2, 46, 13, 8, 0, 0, PI * 2);
          ctx.fill();
          ctx.stroke();

          // Natural head (gently tilts upward to admire the Giant Cake!)
          ctx.save();
          ctx.translate(-18, -22);
          ctx.rotate(actor.state.gazeUp * 0.18);

          ctx.fillStyle = '#CE7438';
          ctx.strokeStyle = '#7D4B24';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-22, -12);
          ctx.lineTo(-27, -36);
          ctx.lineTo(-6, -24);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#383431';
          ctx.strokeStyle = '#242120';
          ctx.beginPath();
          ctx.moveTo(22, -12);
          ctx.lineTo(26, -35);
          ctx.lineTo(6, -24);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#E6B3A8';
          ctx.beginPath();
          ctx.moveTo(-20, -16);
          ctx.lineTo(-23, -29);
          ctx.lineTo(-10, -22);
          ctx.closePath();
          ctx.fill();

          const hGrad = ctx.createRadialGradient(-8, -8, 4, 0, 0, 30);
          hGrad.addColorStop(0, '#FFFDF9');
          hGrad.addColorStop(1, '#E5DAC8');
          ctx.fillStyle = hGrad;
          ctx.strokeStyle = '#9C8D7B';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, 0, 27, 23, 0, 0, PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.save();
          ctx.clip();
          ctx.fillStyle = '#CE7438';
          ctx.beginPath();
          ctx.arc(-18, -16, 16, 0, PI * 2);
          ctx.fill();
          ctx.fillStyle = '#383431';
          ctx.beginPath();
          ctx.arc(17, -15, 16, 0, PI * 2);
          ctx.fill();
          ctx.restore();

          // Natural amber cat eyes looking left-up toward the giant cake when risen!
          const lx = -actor.state.gazeUp * 2.2;
          const ly = -actor.state.gazeUp * 1.8;
          if (blink) {
            ctx.strokeStyle = '#4A3F38';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(-10, -1, 5, 0.15 * PI, 0.85 * PI);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(10, -1, 5, 0.15 * PI, 0.85 * PI);
            ctx.stroke();
          } else {
            [-10, 10].forEach(ex => {
              ctx.fillStyle = '#C98E2E';
              ctx.strokeStyle = '#3B322C';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.ellipse(ex, -1, 5.4, 4.4, 0, 0, PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#1E1A18';
              ctx.beginPath();
              ctx.ellipse(ex + lx, -1 + ly, 1.8, 3.6, 0, 0, PI * 2);
              ctx.fill();
              ctx.fillStyle = 'rgba(255,255,255,0.85)';
              ctx.beginPath();
              ctx.arc(ex - 1.6, -2.4, 1.3, 0, PI * 2);
              ctx.fill();
            });
          }

          ctx.fillStyle = '#D98E8A';
          ctx.beginPath();
          ctx.moveTo(-3.5, 5);
          ctx.lineTo(3.5, 5);
          ctx.lineTo(0, 8.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#6E5F54';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, 8.5);
          ctx.quadraticCurveTo(-4, 12, -7, 10);
          ctx.moveTo(0, 8.5);
          ctx.quadraticCurveTo(4, 12, 7, 10);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(130, 118, 105, 0.65)';
          ctx.lineWidth = 1.1;
          [-1, 1].forEach(dir => {
            ctx.beginPath();
            ctx.moveTo(dir * 13, 5);
            ctx.lineTo(dir * 31, 2);
            ctx.moveTo(dir * 13, 8);
            ctx.lineTo(dir * 32, 9);
            ctx.stroke();
          });

          ctx.restore();
          ctx.restore();
        }
      })
    ];

    // Helper: draw ONE towering, warm golden-brown fluffy Castella/Soufflé Pancake!
    function drawCastellaCake(ctx, cx, baseY, halfW, height, riseT, jiggle, time) {
      const wobble = Math.sin(time * 16) * jiggle * 0.08;
      ctx.save();
      ctx.translate(cx, baseY);
      ctx.transform(1, 0, wobble, 1, 0, 0);

      // Warm golden sponge body with upper-left sunlight gradient
      const sGrad = ctx.createLinearGradient(-halfW, -height, halfW, 0);
      sGrad.addColorStop(0, '#FFF0B8');
      sGrad.addColorStop(0.42, '#F7D274');
      sGrad.addColorStop(0.85, '#DEB04E');
      sGrad.addColorStop(1, '#BA8830');
      ctx.fillStyle = sGrad;
      ctx.strokeStyle = '#9C6B24';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-halfW + 4, 4);
      ctx.quadraticCurveTo(-halfW - 6 * riseT, -height * 0.5, -halfW + 6, -height + 24);
      ctx.quadraticCurveTo(0, -height - 16 * riseT, halfW - 6, -height + 24);
      ctx.quadraticCurveTo(halfW + 6 * riseT, -height * 0.5, halfW - 4, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Rich toasted caramel-brown castella dome crust on top!
      if (height > 26) {
        const topGrad = ctx.createLinearGradient(0, -height - 14, 0, -height + 34);
        topGrad.addColorStop(0, '#D98132');
        topGrad.addColorStop(0.6, '#B85F1E');
        topGrad.addColorStop(1, '#944714');
        ctx.fillStyle = topGrad;
        ctx.beginPath();
        ctx.moveTo(-halfW + 5, -height + 26);
        ctx.quadraticCurveTo(0, -height - 20 * riseT, halfW - 5, -height + 26);
        ctx.quadraticCurveTo(0, -height + 38, -halfW + 5, -height + 26);
        ctx.closePath();
        ctx.fill();

        // Subtle sunlit specular sheen on the browned dome
        ctx.fillStyle = 'rgba(255, 224, 175, 0.35)';
        ctx.beginPath();
        ctx.ellipse(-halfW * 0.34, -height + 12, halfW * 0.28, 7, -0.22, 0, PI * 2);
        ctx.fill();
      }

      // Melting square pat of golden butter perched right on top once risen!
      if (riseT > 0.45) {
        const ba = M.smoothstep(0.45, 0.85, riseT);
        ctx.save();
        ctx.globalAlpha = ba;
        ctx.translate(0, -height - 4);
        // Melted butter pool
        ctx.fillStyle = 'rgba(255, 222, 102, 0.82)';
        ctx.beginPath();
        ctx.ellipse(0, 12, 32, 7, 0, 0, PI * 2);
        ctx.fill();
        // Crisp butter pat block
        ctx.fillStyle = '#FFF2A6';
        ctx.strokeStyle = '#D6A638';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-18, -6, 36, 17, 4);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    }

    return {
      id: 'kitchen',
      index: 0,
      floorY: 238,
      ceilY: -272,
      pullCordStyle: 'chain',
      actors,
      items: [],
      discoveries: [false, false, false],
      climaxState: 'idle',
      markDiscovery(i) { this.discoveries[i] = true; },
      getActor(id) { return this.actors.find(a => a.id === id); },
      triggerClimax(game) {
        // ONE CRYSTAL-CLEAR BIG CHANGE: Flat skillet batter rises into ONE towering golden fluffy Castella Cake!
        const pan = this.getActor('fryingPan');
        pan.state.risen = true;
        pan.state.riseT = 0.02;
        pan.state.lidSlide = 0;
        pan.state.cakeDetached = false;
        pan.state.jiggle = 1.1;
        this.climaxState = 'active';
        this.markDiscovery(0);
        this.markDiscovery(2);
        game.audio.cakeRise();
      },
      onHeroTap(wx, wy, game) {
        const pan = this.getActor('fryingPan');
        const st = pan.state;
        if (!st.risen) return false;
        const cx = st.cakeDetached ? st.cakeX : pan.x;
        const cy = st.cakeDetached ? st.cakeY : pan.y - 110;
        if (Math.hypot(wx - cx, wy - cy) < 115) {
          st.jiggle = 1.4;
          if (st.cakeDetached) {
            st.cakeVy -= (game.side === 0 ? 1 : -1) * 260;
          }
          game.audio.cakeJiggle();
          return true;
        }
        return false;
      },
      onFlip(side, game) {
        const pan = this.getActor('fryingPan');
        const cup = this.getActor('waterCup');
        // Flipping upside down slides the Giant Golden Cake smoothly right out of the skillet!
        if (pan.state.risen && pan.state.riseT > 0.7 && !pan.state.cakeDetached && side === 1) {
          pan.state.cakeDetached = true;
          pan.state.cakeX = pan.x;
          pan.state.cakeY = pan.y - 108;
          pan.state.cakeVx = 25;
          pan.state.cakeVy = 0;
          pan.state.cakeRot = 0;
        }
        // Clean small splash of water from glass cup
        if (cup && cup.state.fill > 0.15) {
          for (let i = 0; i < 10; i++) {
            this.items.push({
              kind: 'water',
              x: cup.x + (Math.random() - 0.5) * 32,
              y: cup.y,
              vx: (Math.random() - 0.5) * 65,
              vy: 0,
              size: 5 + Math.random() * 2.5,
              life: 1.5
            });
          }
          cup.state.fill = Math.max(0.18, cup.state.fill - 0.35);
          game.audio.waterSplash(0.6);
        }
      },
      update(dt, game) {
        const pan = this.getActor('fryingPan');
        const cat = this.getActor('calicoCat');
        const st = pan.state;

        st.jiggle = Math.max(0, st.jiggle - dt * 1.15);
        st.steamT = Math.max(0, st.steamT - dt * 0.9);

        if (st.risen) {
          if (st.riseT < 1) {
            st.riseT = Math.min(1, st.riseT + dt / 1.25);
          }
          if (st.lidSlide < 1) {
            st.lidSlide = Math.min(1, st.lidSlide + dt / 0.85);
          }
        }

        // Detached giant cake real gravity physics when kitchen is flipped!
        if (st.cakeDetached) {
          const gravDir = game.side === 0 ? 1 : -1;
          st.cakeVy += 720 * gravDir * dt;
          st.cakeX += st.cakeVx * dt;
          st.cakeY += st.cakeVy * dt;
          st.cakeVx *= Math.pow(0.2, dt);
          const botLim = this.floorY - 104;
          const topLim = this.ceilY + 106;
          if (st.cakeY > botLim) {
            if (Math.abs(st.cakeVy) > 90) { st.jiggle = 1.3; game.audio.cakeJiggle(); }
            st.cakeY = botLim;
            st.cakeVy = -st.cakeVy * 0.28;
            if (Math.abs(st.cakeVy) < 25) st.cakeVy = 0;
          } else if (st.cakeY < topLim) {
            if (Math.abs(st.cakeVy) > 90) { st.jiggle = 1.3; game.audio.cakeJiggle(); }
            st.cakeY = topLim;
            st.cakeVy = -st.cakeVy * 0.28;
            if (Math.abs(st.cakeVy) < 25) st.cakeVy = 0;
          }
        }

        cat.state.purrTimer = Math.max(0, cat.state.purrTimer - dt);
        cat.state.rightingAngle = M.lerp(cat.state.rightingAngle, game.side === 1 ? PI : 0, Math.min(1, dt * 6));
        cat.state.gazeUp = M.lerp(cat.state.gazeUp, st.risen ? 1 : 0, Math.min(1, dt * 4));
      },
      drawEnvironment(ctx, w, h) {
        ctx.save();
        ctx.fillStyle = patterns.subwayTile || '#F4F0E9';
        ctx.fillRect(-w / 2, -h / 2, w, h);
        const shade = ctx.createLinearGradient(-w * 0.45, -h * 0.45, w * 0.45, h * 0.45);
        shade.addColorStop(0, 'rgba(255, 250, 232, 0.28)');
        shade.addColorStop(0.55, 'rgba(240, 230, 212, 0.05)');
        shade.addColorStop(1, 'rgba(95, 75, 55, 0.18)');
        ctx.fillStyle = shade;
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.restore();
      },
      drawRoomFixtures(ctx) {
        ctx.save();
        // Upper-left sunlit kitchen window
        const skyG = ctx.createLinearGradient(-550, -245, -550, -70);
        skyG.addColorStop(0, '#B8DCF7');
        skyG.addColorStop(1, '#FFF8E2');
        ctx.fillStyle = skyG;
        ctx.fillRect(-550, -245, 230, 175);
        ctx.strokeStyle = '#F7F3EC';
        ctx.lineWidth = 10;
        ctx.strokeRect(-556, -251, 242, 187);
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(-435, -251);
        ctx.lineTo(-435, -64);
        ctx.moveTo(-556, -158);
        ctx.lineTo(-314, -158);
        ctx.stroke();

        // Warm wooden shelf on upper-right
        ctx.fillStyle = '#B8895A';
        ctx.strokeStyle = '#7A5430';
        ctx.lineWidth = 2;
        ctx.fillRect(145, -135, 290, 15);
        ctx.strokeRect(145, -135, 290, 15);
        ctx.fillStyle = 'rgba(45, 32, 20, 0.13)';
        ctx.fillRect(152, -120, 286, 10);

        M.drawSunbeams(ctx, -560, -255, 920, 520, 0.14);

        // Top ceiling plaster beam
        ctx.fillStyle = '#DDD3C2';
        ctx.fillRect(-800, -480, 1600, 208);
        ctx.fillStyle = '#BFA98B';
        ctx.fillRect(-800, -280, 1600, 10);

        // Bottom warm oak wooden kitchen countertop
        ctx.fillStyle = patterns.oakWood || '#C89B6E';
        ctx.fillRect(-800, 236, 1600, 250);
        ctx.fillStyle = 'rgba(255, 246, 224, 0.35)';
        ctx.fillRect(-800, 236, 1600, 6);
        ctx.fillStyle = 'rgba(72, 48, 24, 0.24)';
        ctx.fillRect(-800, 258, 1600, 6);
        ctx.restore();
      },
      drawHeroOverlay(ctx, game) {
        const pan = this.getActor('fryingPan');
        const st = pan.state;
        if (st.cakeDetached) {
          drawCastellaCake(ctx, st.cakeX, st.cakeY + 106, 84, 212, 1, st.jiggle, game.time);
        }
      }
    };
  }

  // =========================================================================
  // STAGE 1: HOME BATHROOM (自宅のお風呂場)
  // ONE BIG CHANGE: ONE colossal, crystal-clear iridescent soap bubble slowly inflates to huge size & drifts across the room!
  // =========================================================================
  function createBathroomStage(patterns) {
    const giantBubble = {
      active: false,
      inflating: false,
      inflateT: 0,
      x: -110,
      y: 85,
      vx: 0,
      vy: 0,
      radius: 16,
      targetRadius: 104,
      wobble: 0
    };

    const actors = [
      // 1. Chrome Wall Faucet
      makeActor({
        id: 'faucet',
        homeX: -340,
        homeY: 18,
        radius: 74,
        floorOffset: 40,
        fixed: true,
        draggable: false,
        state: { flowTimer: 0 },
        onTap(actor, stage, game) {
          actor.state.flowTimer = 2.0;
          game.audio.waterPour();
          stage.markDiscovery(1);
          game.addBuildup(20);
        },
        draw(ctx, actor, stage, game) {
          const t = game.time;
          ctx.save();
          const mGrad = ctx.createLinearGradient(-34, -24, 24, 24);
          mGrad.addColorStop(0, '#FFFFFF');
          mGrad.addColorStop(0.35, '#C8D3DA');
          mGrad.addColorStop(0.75, '#7E8D96');
          mGrad.addColorStop(1, '#B8C6CE');
          ctx.fillStyle = mGrad;
          ctx.strokeStyle = '#5C6970';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(-42, -26, 26, 52, 6);
          ctx.fill();
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(-18, -10);
          ctx.lineTo(36, -10);
          ctx.quadraticCurveTo(56, -10, 56, 12);
          ctx.lineTo(56, 24);
          ctx.lineTo(38, 24);
          ctx.lineTo(38, 12);
          ctx.quadraticCurveTo(38, 6, 30, 6);
          ctx.lineTo(-18, 6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.save();
          ctx.rotate(actor.state.flowTimer > 0 ? -0.35 : 0);
          ctx.beginPath();
          ctx.roundRect(-8, -32, 34, 11, 5);
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          if (actor.state.flowTimer > 0) {
            const wGrad = ctx.createLinearGradient(39, 24, 55, 24);
            wGrad.addColorStop(0, 'rgba(190, 238, 255, 0.72)');
            wGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.88)');
            wGrad.addColorStop(1, 'rgba(135, 212, 240, 0.65)');
            ctx.fillStyle = wGrad;
            const sway = Math.sin(t * 24) * 1.4;
            ctx.beginPath();
            ctx.moveTo(41, 24);
            ctx.lineTo(53, 24);
            ctx.lineTo(56 + sway, 174);
            ctx.lineTo(38 + sway, 174);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }
      }),

      // 2. HERO: Foaming Soap Pump Bottle (泡ソープボトル — grows ONE giant soap bubble!)
      makeActor({
        id: 'soapPump',
        homeX: -145,
        homeY: 168,
        radius: 66,
        floorOffset: 54,
        restitution: 0.25,
        state: { press: 0 },
        onTap(actor, stage, game) {
          actor.state.press = 1;
          game.audio.soapPump();
          // Release just ONE clean normal-sized bubble (keeps scene uncluttered and makes the Giant Bubble contrast huge!)
          const smallBubbles = stage.items.filter(it => it.kind === 'bubble');
          if (smallBubbles.length < 4) {
            stage.items.push({
              kind: 'bubble',
              x: actor.x + 28,
              y: actor.y - 68,
              vx: 28 + Math.random() * 22,
              vy: -42,
              size: 20 + Math.random() * 6,
              age: 0,
              seed: Math.random() * 50,
              persistent: true
            });
          }
          stage.markDiscovery(0);
          game.addBuildup(24);
        },
        draw(ctx, actor, stage, game) {
          const pOff = actor.state.press * 12;
          const preBubble = (!giantBubble.active && game.buildup > 25) ? M.clamp((game.buildup - 25) / 75, 0, 1) : 0;

          ctx.save();
          ctx.fillStyle = '#FAFBFD';
          ctx.strokeStyle = '#9BB2BE';
          ctx.lineWidth = 2;
          ctx.fillRect(-6, -66 + pOff, 12, 24 - pOff);
          ctx.beginPath();
          ctx.roundRect(-12, -74 + pOff, 44, 11, 5);
          ctx.fill();
          ctx.stroke();

          // Subtle growing preview bubble bead right on the nozzle tip as buildup climbs!
          if (preBubble > 0.05) {
            M.drawRealBubble(ctx, { x: 34, y: -74 + pOff - preBubble * 16, size: 7 + preBubble * 18, age: game.time, seed: 3 });
          }

          ctx.fillStyle = '#5DA5BD';
          ctx.beginPath();
          ctx.roundRect(-16, -46, 32, 12, 4);
          ctx.fill();

          const bGrad = ctx.createLinearGradient(-34, 0, 34, 0);
          bGrad.addColorStop(0, '#F5FBFC');
          bGrad.addColorStop(0.45, '#DFF1F6');
          bGrad.addColorStop(1, '#B3D5E0');
          ctx.fillStyle = bGrad;
          ctx.strokeStyle = '#7FA5B5';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.roundRect(-34, -34, 68, 86, [18, 18, 10, 10]);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = 'rgba(130, 206, 212, 0.52)';
          ctx.beginPath();
          ctx.roundRect(-30, 6, 60, 42, [4, 4, 8, 8]);
          ctx.fill();

          ctx.fillStyle = 'rgba(255,255,255,0.72)';
          ctx.beginPath();
          ctx.roundRect(-24, -24, 8, 66, 4);
          ctx.fill();
          ctx.restore();
        }
      }),

      // 3. Yellow Rubber Bath Duck
      makeActor({
        id: 'rubberDuck',
        homeX: 115,
        homeY: 168,
        radius: 56,
        floorOffset: 28,
        buoyant: true,
        restitution: 0.42,
        onTap(actor, stage, game) {
          const grav = game.side === 0 ? 1 : -1;
          actor.vy = -grav * 230;
          actor.vx = (Math.random() - 0.5) * 140;
          actor.squashVel += 3.0;
          game.audio.duckSqueak();
          game.audio.waterSplash(0.55);
          stage.markDiscovery(1);
          game.addBuildup(18);
        },
        draw(ctx) {
          ctx.save();
          const dGrad = ctx.createRadialGradient(-10, -8, 6, 0, 6, 46);
          dGrad.addColorStop(0, '#FFE46B');
          dGrad.addColorStop(0.65, '#F2BE29');
          dGrad.addColorStop(1, '#C48D14');
          ctx.fillStyle = dGrad;
          ctx.strokeStyle = '#9E700E';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-40, 2);
          ctx.quadraticCurveTo(-34, -14, -22, -6);
          ctx.bezierCurveTo(-10, -14, 34, -10, 38, 10);
          ctx.bezierCurveTo(38, 28, -36, 28, -40, 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.strokeStyle = 'rgba(165, 118, 18, 0.55)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(-4, 6, 17, 0.1 * PI, 0.9 * PI);
          ctx.stroke();

          ctx.fillStyle = dGrad;
          ctx.strokeStyle = '#9E700E';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(20, -20, 20, 0, PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#E67624';
          ctx.strokeStyle = '#A64D10';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(36, -24);
          ctx.quadraticCurveTo(54, -21, 52, -14);
          ctx.quadraticCurveTo(44, -10, 36, -14);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#24201C';
          ctx.beginPath();
          ctx.arc(27, -24, 3.6, 0, PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(25.8, -25.2, 1.3, 0, PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }),

      // 4. Translucent Blue Bath Basin
      makeActor({
        id: 'bathBasin',
        homeX: 335,
        homeY: 196,
        radius: 68,
        floorOffset: 28,
        buoyant: true,
        restitution: 0.35,
        onTap(actor, stage, game) {
          actor.squashVel += 2.4;
          game.audio.waterSplash(0.7);
          for (let i = 0; i < 8; i++) {
            stage.items.push({
              kind: 'water',
              x: actor.x + (Math.random() - 0.5) * 55,
              y: actor.y - 12,
              vx: (Math.random() - 0.5) * 150,
              vy: -(game.side === 0 ? 1 : -1) * (130 + Math.random() * 110),
              size: 5 + Math.random() * 3,
              life: 1.4
            });
          }
          game.addBuildup(16);
        },
        draw(ctx) {
          ctx.save();
          const bGrad = ctx.createLinearGradient(-58, 0, 58, 0);
          bGrad.addColorStop(0, 'rgba(182, 224, 240, 0.88)');
          bGrad.addColorStop(0.5, 'rgba(130, 194, 220, 0.78)');
          bGrad.addColorStop(1, 'rgba(95, 162, 192, 0.88)');
          ctx.fillStyle = bGrad;
          ctx.strokeStyle = '#5E98B3';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(-58, -16);
          ctx.lineTo(58, -16);
          ctx.lineTo(44, 26);
          ctx.quadraticCurveTo(0, 34, -44, 26);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = 'rgba(218, 244, 252, 0.85)';
          ctx.beginPath();
          ctx.ellipse(0, -16, 58, 11, 0, 0, PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      })
    ];

    function drawColossalBubble(ctx, b, time) {
      const r = b.radius;
      ctx.save();
      ctx.translate(b.x, b.y);
      const wob = 1 + Math.sin(time * 3.4) * 0.032 + Math.sin(time * 11) * b.wobble * 0.06;
      ctx.scale(wob, 2 - wob);

      // High-contrast translucent giant soap film!
      const g = ctx.createRadialGradient(-r * 0.28, -r * 0.28, r * 0.1, 0, 0, r);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
      g.addColorStop(0.62, 'rgba(200, 240, 255, 0.14)');
      g.addColorStop(0.84, 'rgba(255, 182, 222, 0.34)');
      g.addColorStop(0.94, 'rgba(110, 218, 245, 0.62)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0.86)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, PI * 2);
      ctx.fill();

      // Crisp iridescent thin-film double rim so silhouette pops cleanly against pale tiles!
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(72, 178, 214, 0.72)';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.985, 0, PI * 2);
      ctx.stroke();

      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(232, 132, 188, 0.52)';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.94, PI * 0.08, PI * 0.78);
      ctx.stroke();

      ctx.lineWidth = 4.5;
      ctx.strokeStyle = 'rgba(255, 224, 128, 0.45)';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.93, PI * 1.12, PI * 1.72);
      ctx.stroke();

      // Sharp curved frosted-window reflection at upper-left (classic giant soap bubble realism!)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.38, -r * 0.38, r * 0.24, r * 0.11, -0.78, 0, PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-r * 0.14, -r * 0.58, r * 0.06, 0, PI * 2);
      ctx.fill();

      // Soft lower-right bounce sheen
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.beginPath();
      ctx.ellipse(r * 0.34, r * 0.42, r * 0.19, r * 0.08, -0.62, 0, PI * 2);
      ctx.fill();

      ctx.restore();
    }

    return {
      id: 'bathroom',
      index: 1,
      floorY: 238,
      ceilY: -272,
      waterLineY: 184,
      pullCordStyle: 'chain',
      actors,
      items: [],
      giantBubble,
      discoveries: [false, false, false],
      markDiscovery(i) { this.discoveries[i] = true; },
      getActor(id) { return this.actors.find(a => a.id === id); },
      triggerClimax(game) {
        // ONE CRYSTAL-CLEAR BIG CHANGE: ONE colossal iridescent soap bubble inflates from the soap pump!
        const soap = this.getActor('soapPump');
        soap.state.press = 1;
        giantBubble.active = true;
        giantBubble.inflating = true;
        giantBubble.inflateT = 0;
        giantBubble.x = soap.x + 36;
        giantBubble.y = soap.y - 84;
        giantBubble.vx = 95;
        giantBubble.vy = -55;
        giantBubble.radius = 18;
        giantBubble.wobble = 0.8;
        this.markDiscovery(0);
        this.markDiscovery(2);
        game.audio.giantBubbleGrow();
      },
      onHeroTap(wx, wy, game) {
        if (!giantBubble.active || giantBubble.inflating) return false;
        if (Math.hypot(wx - giantBubble.x, wy - giantBubble.y) <= giantBubble.radius + 14) {
          // ONE deeply satisfying wet PACHIN!! bursts into 12 crisp water droplets!
          giantBubble.active = false;
          game.audio.giantBubblePop();
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * PI * 2;
            this.items.push({
              kind: 'water',
              x: giantBubble.x + Math.cos(a) * giantBubble.radius * 0.65,
              y: giantBubble.y + Math.sin(a) * giantBubble.radius * 0.65,
              vx: Math.cos(a) * 145,
              vy: Math.sin(a) * 110,
              size: 6 + Math.random() * 2.5,
              life: 1.5
            });
          }
          const duck = this.getActor('rubberDuck');
          if (duck) { duck.vy -= 120; duck.squashVel += 2.2; }
          return true;
        }
        return false;
      },
      onHeroSwipe(wx, wy, vx, vy) {
        if (!giantBubble.active || giantBubble.inflating) return;
        if (Math.hypot(wx - giantBubble.x, wy - giantBubble.y) < giantBubble.radius + 65) {
          giantBubble.vx += vx * 0.25;
          giantBubble.vy += vy * 0.25;
          giantBubble.wobble = Math.min(1.2, giantBubble.wobble + 0.5);
        }
      },
      onFlip(side, game) {
        if (giantBubble.active) {
          giantBubble.wobble = 1.0;
        }
        game.audio.waterSplash(0.65);
      },
      update(dt, game) {
        const faucet = this.getActor('faucet');
        const soap = this.getActor('soapPump');
        soap.state.press = Math.max(0, soap.state.press - dt * 3.0);

        if (faucet.state.flowTimer > 0) {
          faucet.state.flowTimer -= dt;
          if (Math.random() < dt * 10) {
            this.items.push({
              kind: 'water',
              x: faucet.x + 46 + (Math.random() - 0.5) * 10,
              y: 182,
              vx: (Math.random() - 0.5) * 100,
              vy: -75 - Math.random() * 60,
              size: 4.5 + Math.random() * 2,
              life: 0.8
            });
          }
        }

        // Update the ONE Colossal Soap Bubble!
        if (giantBubble.active) {
          giantBubble.wobble = Math.max(0, giantBubble.wobble - dt * 1.2);
          if (giantBubble.inflating) {
            giantBubble.inflateT = Math.min(1, giantBubble.inflateT + dt / 1.25);
            const e = M.smoothstep(0, 1, giantBubble.inflateT);
            giantBubble.radius = M.lerp(18, giantBubble.targetRadius, e);
            giantBubble.x = M.lerp(soap.x + 36, 10, e);
            giantBubble.y = M.lerp(soap.y - 84, -36, e);
            if (giantBubble.inflateT >= 1) {
              giantBubble.inflating = false;
              giantBubble.vx = 45;
              giantBubble.vy = -22;
            }
          } else {
            const gravDir = game.side === 0 ? 1 : -1;
            // Gentle slow buoyancy & majestic drift in open sunlit air
            const targetY = game.side === 0 ? -42 : 34;
            giantBubble.vy += ((targetY - giantBubble.y) * 0.9 - gravDir * 8) * dt;
            giantBubble.vx += Math.sin(game.time * 0.85) * 26 * dt;
            giantBubble.vx *= Math.pow(0.45, dt);
            giantBubble.vy *= Math.pow(0.45, dt);
            giantBubble.x += giantBubble.vx * dt;
            giantBubble.y += giantBubble.vy * dt;

            const pad = giantBubble.radius + 14;
            if (giantBubble.x < -540 + pad) { giantBubble.x = -540 + pad; giantBubble.vx = Math.abs(giantBubble.vx) * 0.7; giantBubble.wobble = 0.8; }
            if (giantBubble.x > 540 - pad) { giantBubble.x = 540 - pad; giantBubble.vx = -Math.abs(giantBubble.vx) * 0.7; giantBubble.wobble = 0.8; }
            if (giantBubble.y < this.ceilY + pad) { giantBubble.y = this.ceilY + pad; giantBubble.vy = Math.abs(giantBubble.vy) * 0.6; giantBubble.wobble = 0.7; }
            if (giantBubble.y > this.floorY - pad) { giantBubble.y = this.floorY - pad; giantBubble.vy = -Math.abs(giantBubble.vy) * 0.6; giantBubble.wobble = 0.7; }
          }
        }
      },
      drawEnvironment(ctx, w, h) {
        ctx.save();
        ctx.fillStyle = patterns.bathTile || '#E8F4F8';
        ctx.fillRect(-w / 2, -h / 2, w, h);
        const shade = ctx.createLinearGradient(-w * 0.45, -h * 0.45, w * 0.45, h * 0.45);
        shade.addColorStop(0, 'rgba(255, 255, 250, 0.25)');
        shade.addColorStop(1, 'rgba(55, 95, 115, 0.16)');
        ctx.fillStyle = shade;
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.restore();
      },
      drawRoomFixtures(ctx, game) {
        const t = game.time;
        ctx.save();
        // Frosted sunlit window on upper-left
        const fGrad = ctx.createLinearGradient(-532, -240, -328, -101);
        fGrad.addColorStop(0, 'rgba(255, 253, 240, 0.92)');
        fGrad.addColorStop(1, 'rgba(205, 236, 248, 0.85)');
        ctx.fillStyle = fGrad;
        ctx.fillRect(-532, -240, 204, 139);
        ctx.strokeStyle = '#C9DCE2';
        ctx.lineWidth = 8;
        ctx.strokeRect(-536, -244, 212, 147);

        // Towel rail on upper-right
        ctx.fillStyle = '#B8C8D0';
        ctx.fillRect(180, -142, 230, 9);
        ctx.fillStyle = '#F5F0E6';
        ctx.strokeStyle = '#CFC6B8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(235, -144, 116, 90, 8);
        ctx.fill();
        ctx.stroke();

        M.drawSunbeams(ctx, -540, -248, 860, 500, 0.13);

        ctx.fillStyle = '#D5E5EB';
        ctx.fillRect(-800, -480, 1600, 208);

        // Clean calm clear bathwater along bottom (no busy foam dots!)
        const wGrad = ctx.createLinearGradient(0, 178, 0, 260);
        wGrad.addColorStop(0, 'rgba(130, 210, 235, 0.45)');
        wGrad.addColorStop(1, 'rgba(65, 152, 188, 0.68)');
        ctx.fillStyle = wGrad;
        ctx.beginPath();
        ctx.moveTo(-800, 186);
        for (let x = -800; x <= 800; x += 80) {
          ctx.lineTo(x, 184 + Math.sin(x * 0.015 + t * 2.1) * 3);
        }
        ctx.lineTo(800, 480);
        ctx.lineTo(-800, 480);
        ctx.closePath();
        ctx.fill();

        // Crisp water surface shimmer line
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-800, 186);
        for (let x = -800; x <= 800; x += 80) {
          ctx.lineTo(x, 184 + Math.sin(x * 0.015 + t * 2.1) * 3);
        }
        ctx.stroke();

        ctx.fillStyle = '#F7FBFD';
        ctx.fillRect(-800, 238, 1600, 250);
        ctx.fillStyle = 'rgba(140, 175, 190, 0.35)';
        ctx.fillRect(-800, 238, 1600, 6);
        ctx.restore();
      },
      drawHeroOverlay(ctx, game) {
        if (giantBubble.active) {
          drawColossalBubble(ctx, giantBubble, game.time);
        }
      }
    };
  }

  // =========================================================================
  // STAGE 2: NEIGHBORHOOD PARK (近所の公園)
  // ONE BIG CHANGE: Tiny green sprout grows straight up taller than the park bench into ONE giant golden Sunflower!
  // =========================================================================
  function createParkStage(patterns) {
    const actors = [
      // 1. HERO: Green Sprout -> ONE Towering Giant Golden Sunflower (小さな芽 → 巨大な1輪のひまわり！)
      makeActor({
        id: 'sunflower',
        homeX: -245,
        homeY: 222,
        radius: 82,
        floorOffset: 16,
        fixed: true,
        draggable: false,
        state: {
          bloomed: false,
          growT: 0,      // 0 = small bud, 1 = towering 290px stem + huge 176px golden flower!
          swayVel: 0,
          sway: 0
        },
        onTap(actor, stage, game) {
          actor.state.swayVel += 5.5;
          if (actor.state.bloomed) {
            game.audio.leafRustle();
            // Drop 5 crisp real striped sunflower seeds onto the grass for the sparrow!
            const grav = game.side === 0 ? 1 : -1;
            for (let i = 0; i < 5; i++) {
              stage.items.push({
                kind: 'seed',
                x: actor.x + (Math.random() - 0.5) * 60,
                y: actor.y - 265,
                vx: (Math.random() - 0.5) * 160 + 45,
                vy: -grav * (50 + Math.random() * 80),
                size: 8,
                rot: Math.random() * PI * 2,
                vrot: (Math.random() - 0.5) * 8,
                restitution: 0.35,
                persistent: true
              });
            }
            if (stage.items.length > 24) stage.items.splice(0, stage.items.length - 24);
            return;
          }
          // Tapping sprout invites watering can to water it!
          const can = stage.getActor('wateringCan');
          if (can) can.onTap(can, stage, game);
        },
        draw(ctx, actor, stage, game) {
          const t = game.time;
          const st = actor.state;
          const preGrow = st.bloomed ? 1 : M.clamp(game.buildup / 100, 0, 1);
          const stemH = st.bloomed
            ? M.lerp(72, 278, M.smoothstep(0, 0.72, st.growT))
            : 26 + preGrow * 46;
          const bloomOpen = st.bloomed ? M.smoothstep(0.42, 1, st.growT) : 0;
          const swayX = Math.sin(t * 1.9) * (4 + bloomOpen * 7) + st.sway * 28;

          ctx.save();
          // Small patch of dark garden soil at root base
          ctx.fillStyle = '#5E442E';
          ctx.beginPath();
          ctx.ellipse(0, 14, 34, 9, 0, 0, PI * 2);
          ctx.fill();

          // Sturdy organic green sunflower stalk
          ctx.strokeStyle = '#4B7D35';
          ctx.lineWidth = 6 + bloomOpen * 10;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, 12);
          ctx.quadraticCurveTo(swayX * 0.45, -stemH * 0.48, swayX, -stemH);
          ctx.stroke();

          // Broad heart-shaped green sunflower leaves along stem!
          const drawHeartLeaf = (lx, ly, sc, dir) => {
            ctx.save();
            ctx.translate(lx, ly);
            ctx.scale(dir * sc, sc);
            const lg = ctx.createLinearGradient(0, -18, 48, 18);
            lg.addColorStop(0, '#6CA348');
            lg.addColorStop(1, '#44702B');
            ctx.fillStyle = lg;
            ctx.strokeStyle = '#33571F';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.bezierCurveTo(16, -24, 48, -16, 56, 2);
            ctx.bezierCurveTo(42, 22, 12, 18, 0, 0);
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = 'rgba(180, 224, 140, 0.45)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(4, 0);
            ctx.lineTo(44, 1);
            ctx.stroke();
            ctx.restore();
          };

          // Basal sprout leaves (always visible)
          drawHeartLeaf(swayX * 0.1, -14, 0.55 + preGrow * 0.35, -1);
          drawHeartLeaf(swayX * 0.1, -18, 0.55 + preGrow * 0.35, 1);

          // Lush mid-stalk giant leaves unfurl as stem shoots up!
          if (stemH > 105) {
            const lf = M.clamp((stemH - 105) / 140, 0, 1);
            drawHeartLeaf(swayX * 0.4, -stemH * 0.38, lf * 1.15, -1);
            drawHeartLeaf(swayX * 0.58, -stemH * 0.6, lf * 1.05, 1);
          }

          // Top of stalk: Closed Green Bud BEFORE climax -> ONE GIANT GOLDEN SUNFLOWER AFTER!
          ctx.save();
          ctx.translate(swayX, -stemH);

          if (bloomOpen < 0.15) {
            // Tight green closed sunflower bud
            const budR = 11 + preGrow * 10;
            ctx.fillStyle = '#5C8F40';
            ctx.strokeStyle = '#375C24';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, -budR * 0.4, budR, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
            // Hint of golden petal peeking at very top when almost ready!
            if (preGrow > 0.6) {
              ctx.fillStyle = '#F2C029';
              ctx.beginPath();
              ctx.ellipse(0, -budR * 1.15, budR * 0.5, budR * 0.35, 0, 0, PI * 2);
              ctx.fill();
            }
          }

          if (bloomOpen > 0.02) {
            ctx.save();
            ctx.scale(bloomOpen, bloomOpen);
            // Back layer of warm amber-gold petals
            const backCount = 16;
            for (let i = 0; i < backCount; i++) {
              ctx.save();
              ctx.rotate((i / backCount) * PI * 2 + 0.18);
              ctx.fillStyle = '#E09E1B';
              ctx.strokeStyle = '#AD720D';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(-10, -40);
              ctx.quadraticCurveTo(0, -96, 10, -40);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }
            // Front layer of vivid sunlit yellow petals!
            const frontCount = 16;
            for (let i = 0; i < frontCount; i++) {
              ctx.save();
              ctx.rotate((i / frontCount) * PI * 2);
              const pg = ctx.createLinearGradient(0, -38, 0, -92);
              pg.addColorStop(0, '#E8A81E');
              pg.addColorStop(0.55, '#FAD23C');
              pg.addColorStop(1, '#FFE875');
              ctx.fillStyle = pg;
              ctx.strokeStyle = '#C48414';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(-11, -38);
              ctx.quadraticCurveTo(0, -94, 11, -38);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }

            // Crisp rich dark-brown spiral seed disk center!
            const cg = ctx.createRadialGradient(-12, -12, 8, 0, 0, 48);
            cg.addColorStop(0, '#784A24');
            cg.addColorStop(0.65, '#4F2E14');
            cg.addColorStop(1, '#331C0B');
            ctx.fillStyle = cg;
            ctx.strokeStyle = '#2B1708';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.arc(0, 0, 46, 0, PI * 2);
            ctx.fill();
            ctx.stroke();

            // Natural golden-angle sunflower seed dots (phyllotaxis!)
            ctx.fillStyle = 'rgba(205, 152, 84, 0.42)';
            for (let k = 0; k < 34; k++) {
              const r = Math.sqrt(k / 34) * 38;
              const ang = k * 2.39996;
              ctx.beginPath();
              ctx.arc(Math.cos(ang) * r, Math.sin(ang) * r, 2.4, 0, PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }
          ctx.restore();
          ctx.restore();
        }
      }),

      // 2. Classic Sage-Green Metal Watering Can (じょうろ)
      makeActor({
        id: 'wateringCan',
        homeX: -55,
        homeY: 196,
        radius: 62,
        floorOffset: 42,
        restitution: 0.3,
        state: { tilt: 0, pourTimer: 0 },
        onTap(actor, stage, game) {
          actor.state.pourTimer = 1.15;
          game.audio.waterCanPour();
          for (let i = 0; i < 10; i++) {
            stage.items.push({
              kind: 'water',
              x: actor.x - 58 - Math.random() * 14,
              y: actor.y - 22 + Math.random() * 12,
              vx: -95 - Math.random() * 45,
              vy: 20 + Math.random() * 35,
              size: 4.5 + Math.random() * 2,
              life: 1.1
            });
          }
          stage.markDiscovery(0);
          game.addBuildup(24);
        },
        draw(ctx, actor) {
          ctx.save();
          ctx.rotate(-actor.state.tilt);

          // Curved metal handle on right
          ctx.strokeStyle = '#537356';
          ctx.lineWidth = 7;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(32, -4, 24, -PI * 0.55, PI * 0.45);
          ctx.stroke();

          // Long tapered watering spout pointing left toward the sunflower sprout!
          ctx.fillStyle = '#739C77';
          ctx.strokeStyle = '#48664B';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-26, 12);
          ctx.lineTo(-64, -24);
          ctx.lineTo(-56, -32);
          ctx.lineTo(-22, -6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Brass sprinkler rose head
          ctx.fillStyle = '#D4A857';
          ctx.strokeStyle = '#8C6828';
          ctx.beginPath();
          ctx.ellipse(-62, -29, 7, 13, 0.72, 0, PI * 2);
          ctx.fill();
          ctx.stroke();

          // Galvanized sage-green body
          const cGrad = ctx.createLinearGradient(-32, 0, 32, 0);
          cGrad.addColorStop(0, '#96BF9A');
          cGrad.addColorStop(0.5, '#739C77');
          cGrad.addColorStop(1, '#527355');
          ctx.fillStyle = cGrad;
          ctx.strokeStyle = '#3E5940';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.roundRect(-30, -28, 60, 68, [8, 8, 12, 12]);
          ctx.fill();
          ctx.stroke();

          // Highlight band
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.fillRect(-20, -22, 8, 54);
          ctx.restore();
        }
      }),

      // 3. Red Rubber Playground Ball
      makeActor({
        id: 'redBall',
        homeX: 155,
        homeY: 188,
        radius: 56,
        floorOffset: 48,
        restitution: 0.78,
        onTap(actor, stage, game) {
          const grav = game.side === 0 ? 1 : -1;
          actor.vy = -grav * 480;
          actor.vx = (Math.random() - 0.5) * 260;
          actor.vrot = actor.vx * 0.024;
          actor.squashVel -= 3.2;
          game.audio.rubberBounce(0.88);
          stage.markDiscovery(1);
          game.addBuildup(16);
        },
        draw(ctx) {
          ctx.save();
          const g = ctx.createRadialGradient(-16, -16, 6, 0, 0, 48);
          g.addColorStop(0, '#F26B5B');
          g.addColorStop(0.5, '#D13B2E');
          g.addColorStop(0.88, '#9C2118');
          g.addColorStop(1, '#6E140E');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, 46, 0, PI * 2);
          ctx.fill();
          ctx.save();
          ctx.clip();
          ctx.strokeStyle = 'rgba(255, 248, 240, 0.55)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.ellipse(0, 0, 46, 18, 0.25, 0, PI * 2);
          ctx.stroke();
          ctx.restore();
          ctx.fillStyle = 'rgba(255, 240, 232, 0.35)';
          ctx.beginPath();
          ctx.ellipse(-16, -18, 13, 8, -0.55, 0, PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }),

      // 4. Real Japanese Park Sparrow (本物のスズメ — flies up to perch on the Giant Sunflower!)
      makeActor({
        id: 'sparrow',
        homeX: 355,
        homeY: 204,
        radius: 52,
        floorOffset: 30,
        restitution: 0.25,
        state: { flapTimer: 0, facing: -1, rightingAngle: 0, perchedOnFlower: false },
        onTap(actor, stage, game) {
          actor.state.perchedOnFlower = false;
          const grav = game.side === 0 ? 1 : -1;
          actor.state.flapTimer = 1.0;
          actor.vy = -grav * 290;
          actor.vx = (Math.random() > 0.5 ? 1 : -1) * 165;
          actor.state.facing = actor.vx >= 0 ? 1 : -1;
          game.audio.birdChirp();
          game.addBuildup(16);
        },
        draw(ctx, actor, stage, game) {
          const t = game.time;
          const flapping = actor.state.flapTimer > 0.05 || (!actor.state.perchedOnFlower && Math.abs(actor.vy) > 90);
          ctx.save();
          ctx.rotate(actor.state.rightingAngle);
          ctx.scale(actor.state.facing, 1);

          ctx.strokeStyle = '#8F6A4A';
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-4, 14);
          ctx.lineTo(-6, 28);
          ctx.lineTo(2, 29);
          ctx.moveTo(6, 14);
          ctx.lineTo(5, 28);
          ctx.lineTo(13, 29);
          ctx.stroke();

          ctx.fillStyle = '#5E4634';
          ctx.beginPath();
          ctx.moveTo(-18, 2);
          ctx.lineTo(-42, -8);
          ctx.lineTo(-38, 4);
          ctx.lineTo(-18, 10);
          ctx.closePath();
          ctx.fill();

          const bGrad = ctx.createRadialGradient(4, -2, 4, 0, 4, 28);
          bGrad.addColorStop(0, '#F7F1E6');
          bGrad.addColorStop(0.65, '#DDD1BE');
          bGrad.addColorStop(1, '#AE9C84');
          ctx.fillStyle = bGrad;
          ctx.beginPath();
          ctx.ellipse(0, 4, 24, 17, -0.15, 0, PI * 2);
          ctx.fill();

          ctx.save();
          ctx.translate(-4, 0);
          ctx.rotate(flapping ? Math.sin(t * 36) * 0.85 - 0.35 : 0);
          ctx.fillStyle = '#8C5B38';
          ctx.strokeStyle = '#57361E';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(-2, 0, 20, 10, -0.1, 0, PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#EFE6D8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-10, -3);
          ctx.lineTo(6, -1);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = '#F5EFE4';
          ctx.beginPath();
          ctx.arc(17, -10, 13.5, 0, PI * 2);
          ctx.fill();
          ctx.fillStyle = '#7E4124';
          ctx.beginPath();
          ctx.arc(17, -11, 13.5, PI * 1.02, PI * 2.04);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#292421';
          ctx.beginPath();
          ctx.arc(18, -5, 3.4, 0, PI * 2);
          ctx.fill();
          ctx.fillStyle = '#1A1715';
          ctx.beginPath();
          ctx.arc(22, -12, 2.5, 0, PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(21.2, -12.8, 0.9, 0, PI * 2);
          ctx.fill();
          ctx.fillStyle = '#524942';
          ctx.beginPath();
          ctx.moveTo(29, -12);
          ctx.lineTo(39, -9);
          ctx.lineTo(29, -6);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      })
    ];

    return {
      id: 'park',
      index: 2,
      floorY: 238,
      ceilY: -272,
      pullCordStyle: 'rope',
      actors,
      items: [],
      discoveries: [false, false, false],
      markDiscovery(i) { this.discoveries[i] = true; },
      getActor(id) { return this.actors.find(a => a.id === id); },
      triggerClimax(game) {
        // ONE CRYSTAL-CLEAR BIG CHANGE: Tiny green sprout shoots up into ONE towering Giant Golden Sunflower!
        const sf = this.getActor('sunflower');
        const bird = this.getActor('sparrow');
        sf.state.bloomed = true;
        sf.state.growT = 0.02;
        sf.state.swayVel = 3.5;
        if (bird) {
          bird.state.perchedOnFlower = true;
          bird.state.flapTimer = 1.3;
          bird.state.facing = -1;
        }
        this.markDiscovery(0);
        this.markDiscovery(2);
        game.audio.sunflowerGrow();
      },
      onHeroTap(wx, wy, game) {
        const sf = this.getActor('sunflower');
        if (!sf.state.bloomed) return false;
        if (Math.hypot(wx - sf.x, wy - (sf.y - 275)) < 105) {
          sf.onTap(sf, this, game);
          return true;
        }
        return false;
      },
      onFlip(side, game) {
        const bird = this.getActor('sparrow');
        const sf = this.getActor('sunflower');
        if (bird) {
          bird.state.perchedOnFlower = false;
          bird.state.flapTimer = 1.1;
        }
        if (sf) sf.state.swayVel += 5;
      },
      update(dt, game) {
        const sf = this.getActor('sunflower');
        const can = this.getActor('wateringCan');
        const bird = this.getActor('sparrow');

        // Sunflower growth & gentle natural stalk spring sway
        if (sf.state.bloomed && sf.state.growT < 1) {
          sf.state.growT = Math.min(1, sf.state.growT + dt / 1.35);
        }
        sf.state.swayVel += (-sf.state.sway * 18 - sf.state.swayVel * 3.2) * dt;
        sf.state.sway = M.clamp(sf.state.sway + sf.state.swayVel * dt, -1, 1);

        // Watering can gentle tilt
        if (can.state.pourTimer > 0) {
          can.state.pourTimer -= dt;
          can.state.tilt = M.lerp(can.state.tilt, 0.52, Math.min(1, dt * 8));
        } else {
          can.state.tilt = M.lerp(can.state.tilt, 0, Math.min(1, dt * 6));
        }

        // Sparrow perches peacefully right on top of the Giant Sunflower once bloomed!
        bird.state.flapTimer = Math.max(0, bird.state.flapTimer - dt);
        bird.state.rightingAngle = M.lerp(bird.state.rightingAngle, game.side === 1 ? PI : 0, Math.min(1, dt * 6));
        if (bird.state.perchedOnFlower && sf.state.bloomed && sf.state.growT > 0.72 && game.side === 0 && game.dragActor !== bird) {
          const swayX = Math.sin(game.time * 1.9) * 11 + sf.state.sway * 28;
          const targetX = sf.x + swayX + 14;
          const targetY = sf.y - 278 - 76;
          bird.x = M.lerp(bird.x, targetX, Math.min(1, dt * 4.5));
          bird.y = M.lerp(bird.y, targetY, Math.min(1, dt * 4.5));
          bird.vx = 0;
          bird.vy = 0;
        }
      },
      drawEnvironment(ctx, w, h, game) {
        const sky = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
        sky.addColorStop(0, '#7BB9E6');
        sky.addColorStop(0.58, '#C8E5F8');
        sky.addColorStop(1, '#F5EFE0');
        ctx.fillStyle = sky;
        ctx.fillRect(-w / 2, -h / 2, w, h);

        // Two calm soft clouds
        ctx.save();
        ctx.fillStyle = 'rgba(255, 253, 248, 0.76)';
        const drift = (game.time * 5) % (w + 400);
        [-w * 0.3, w * 0.22].forEach((bx, idx) => {
          const cx = ((bx + drift + w * 0.6) % (w + 320)) - w * 0.6;
          const cy = -h * 0.26 + idx * 32;
          ctx.beginPath();
          ctx.arc(cx, cy, 40, 0, PI * 2);
          ctx.arc(cx + 36, cy - 8, 48, 0, PI * 2);
          ctx.arc(cx + 78, cy, 34, 0, PI * 2);
          ctx.fill();
        });
        ctx.restore();
      },
      drawRoomFixtures(ctx) {
        ctx.save();
        // Distant sunlit lawn ridge
        ctx.fillStyle = '#A8C496';
        ctx.beginPath();
        ctx.moveTo(-800, 240);
        ctx.quadraticCurveTo(-240, 145, 200, 190);
        ctx.quadraticCurveTo(520, 150, 800, 198);
        ctx.lineTo(800, 320);
        ctx.lineTo(-800, 320);
        ctx.closePath();
        ctx.fill();

        // Clean wooden park bench in right-midground (gives instant scale contrast to the towering sunflower!)
        ctx.save();
        ctx.translate(155, 152);
        ctx.fillStyle = '#3E474C';
        ctx.fillRect(-130, 12, 12, 74);
        ctx.fillRect(118, 12, 12, 74);
        ctx.fillStyle = patterns.oakWood || '#BD8A59';
        ctx.strokeStyle = '#6E4B29';
        ctx.lineWidth = 2;
        [[-145, -34, 290, 18], [-145, -10, 290, 18], [-150, 16, 300, 16]].forEach(([bx, by, bw, bh]) => {
          ctx.beginPath();
          ctx.roundRect(bx, by, bw, bh, 4);
          ctx.fill();
          ctx.stroke();
        });
        ctx.restore();

        M.drawSunbeams(ctx, -600, -280, 980, 560, 0.13);

        // Slender sunlit oak park pergola beam at top
        ctx.fillStyle = patterns.oakWood || '#9C744A';
        ctx.fillRect(-800, -310, 1600, 38);
        ctx.fillStyle = '#6E4F30';
        ctx.fillRect(-800, -276, 1600, 5);

        // Calm sunlit green park lawn
        const grassG = ctx.createLinearGradient(0, 226, 0, 360);
        grassG.addColorStop(0, '#7EB05B');
        grassG.addColorStop(0.4, '#669946');
        grassG.addColorStop(1, '#4C7A33');
        ctx.fillStyle = grassG;
        ctx.beginPath();
        ctx.moveTo(-800, 232);
        ctx.quadraticCurveTo(-240, 222, 180, 232);
        ctx.quadraticCurveTo(520, 238, 800, 228);
        ctx.lineTo(800, 480);
        ctx.lineTo(-800, 480);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    };
  }

  global.Stages = {
    createAll(patterns) {
      return [
        createKitchenStage(patterns),
        createBathroomStage(patterns),
        createParkStage(patterns)
      ];
    },
    createByIndex(idx, patterns) {
      if (idx === 1) return createBathroomStage(patterns);
      if (idx === 2) return createParkStage(patterns);
      return createKitchenStage(patterns);
    }
  };
})(window);

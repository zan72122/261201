// Three handcrafted reversible storybook worlds & 15 optical-illusion actors
(function (global) {
  'use strict';

  const U = global.DrawUtils;
  const PI = Math.PI;

  const RAINBOW = ['#FF6B8B', '#FFA94D', '#FFD43B', '#69DB7C', '#4DABF7', '#B197FC'];

  function makeActor(cfg) {
    return Object.assign({
      x: cfg.homeA.x,
      y: cfg.homeA.y,
      vx: 0,
      vy: 0,
      radius: 78,
      draggable: true,
      floatingA: false,
      floatingB: false,
      scaleX: 1,
      scaleY: 1,
      squashVel: 0,
      wobble: 0,
      wobbleVel: 0,
      mood: 'happy',
      moodTimer: 0,
      blinkPhase: Math.random() * 5,
      bobPhase: Math.random() * Math.PI * 2,
      riderId: null,
      ridingId: null,
      state: {}
    }, cfg);
  }

  function bounce(actor, amount = 0.24) {
    actor.squashVel += amount * 14;
    actor.wobbleVel += (Math.random() > 0.5 ? 1 : -1) * 4.5;
  }

  function giggle(actor, duration = 1.4) {
    actor.mood = 'giggle';
    actor.moodTimer = Math.max(actor.moodTimer, duration);
  }

  function isBlinking(actor, time) {
    const t = (time + actor.blinkPhase) % 4.3;
    return t > 4.12;
  }

  function getFaceMood(actor, game) {
    if (game.isFlipping) return 'surprised';
    if (actor.moodTimer > 0) return actor.mood;
    return 'happy';
  }

  // Shared helper: draw a glowing aura when an actor is upgraded / miracle-ready
  function drawMagicHalo(ctx, r, time, color = '#FFD166') {
    ctx.save();
    const a = 0.22 + Math.sin(time * 4) * 0.1;
    const grad = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.45);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha *= a;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.45, 0, PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // =========================================================================
  // WORLD 1: SKY MEADOW <-> STARRY DREAM
  // =========================================================================
  function createMeadowWorld() {
    const clovers = [
      { id: 'c1', x: -380, y: -252, eaten: false, flyT: 0, startX: -380, startY: -252 },
      { id: 'c2', x: -80, y: -258, eaten: false, flyT: 0, startX: -80, startY: -258 },
      { id: 'c3', x: 230, y: -252, eaten: false, flyT: 0, startX: 230, startY: -252 }
    ];

    const actors = [
      // 1. CLOUD (Side A) <-> SHEEP (Side B)
      makeActor({
        id: 'cloudSheep',
        homeA: { x: -240, y: -170 },
        homeB: { x: -250, y: -205 },
        floatingA: true,
        floatingB: false,
        radius: 86,
        state: { rainbow: false, rainTimer: 0, beckonTarget: null },
        onTap(actor, world, game) {
          bounce(actor, 0.26);
          giggle(actor, 1.5);
          if (game.side === 0) {
            actor.state.rainTimer = 1.6;
            game.audio.rain();
            // Spawn raindrops below the cloud
            const tulip = world.getActor('tulipDancer');
            if (tulip && Math.abs(actor.x - tulip.x) < 175) {
              growTulip(tulip, world, game);
            }
            for (let i = 0; i < 8; i++) {
              const col = actor.state.rainbow ? RAINBOW[i % RAINBOW.length] : '#5CC8FF';
              game.spawnParticle({
                x: actor.x + (Math.random() - 0.5) * 90,
                y: actor.y + 34 + Math.random() * 14,
                vx: (Math.random() - 0.5) * 18,
                vy: 150 + Math.random() * 80,
                size: actor.state.rainbow ? 8 : 6,
                color: col,
                kind: 'drop',
                life: 1.15
              });
            }
            if (actor.state.rainbow) {
              game.unlockMiracle(0, actor.x, actor.y);
            }
          } else {
            // Side B: Sheep bounces & baas! If un-eaten clover exists nearby, jump toward it!
            actor.vy = 210; // jumps upward in Side B (+y is up!)
            game.audio.tap(2);
            game.spawnBurst(actor.x, actor.y, actor.state.rainbow ? RAINBOW : ['#FFFFFF', '#FFE082'], 8, 'sparkle');
            if (!actor.state.rainbow) {
              const c = world.extras.clovers.find(cl => !cl.eaten);
              if (c && Math.hypot(actor.x - c.x, actor.y - c.y) < 150) {
                feedCloverToSheep(c, actor, world, game);
              }
            }
          }
        },
        onDrag(actor, world, game) {
          if (game.side === 0) {
            // If dragged roughly over the tulip, gently auto-rain on it!
            const tulip = world.getActor('tulipDancer');
            if (tulip && Math.abs(actor.x - tulip.x) < 125 && actor.y < tulip.y - 40) {
              if (actor.state.rainTimer <= 0.1) {
                actor.state.rainTimer = 1.1;
                game.audio.rain();
                growTulip(tulip, world, game);
              }
            }
          } else {
            // Side B: Dragging sheep near any star-clover eats it!
            for (const c of world.extras.clovers) {
              if (!c.eaten && Math.hypot(actor.x - c.x, actor.y - c.y) < 105) {
                feedCloverToSheep(c, actor, world, game);
              }
            }
          }
        },
        onDropOn(actor, other, world, game) {
          if (game.side === 1 && other.id === 'moonCradle') {
            mountVehicle(actor, other, game);
            return true;
          }
          return false;
        },
        getHint(actor, world, game) {
          if (!world.miracles[0]) {
            if (game.side === 1 && !actor.state.rainbow) return { icon: 'clover', offsetY: 90 };
            if (game.side === 1 && actor.state.rainbow) return { icon: 'flip', offsetY: 90 };
            if (game.side === 0 && actor.state.rainbow) return { icon: 'rain', offsetY: -86 };
          }
          return null;
        },
        draw(ctx, actor, world, game) {
          const m = game.morph; // 0 = Cloud, 1 = Sheep
          const time = game.time;
          const isRainbow = actor.state.rainbow;
          const legPop = U.smoothstep(0.45, 0.92, m);

          if (isRainbow) {
            drawMagicHalo(ctx, 76, time, '#FFD166');
          }

          // Side B sheep legs & tail (drawn in world space pointing toward -y = down in Side B!)
          if (legPop > 0.01) {
            ctx.save();
            const legLen = 30 * legPop;
            const walk = Math.sin(time * 6 + actor.x * 0.05) * (Math.abs(actor.vx) > 10 ? 6 : 1.5);
            ctx.strokeStyle = '#6D5B7B';
            ctx.lineWidth = 8.5;
            ctx.lineCap = 'round';
            [-36, -15, 15, 36].forEach((lx, i) => {
              const swing = (i % 2 === 0 ? walk : -walk);
              ctx.beginPath();
              ctx.moveTo(lx, -34);
              ctx.lineTo(lx + swing, -34 - legLen);
              ctx.stroke();
              // Cute dark hooves
              ctx.fillStyle = '#4A3B59';
              ctx.beginPath();
              ctx.arc(lx + swing, -34 - legLen, 5.5, 0, PI * 2);
              ctx.fill();
            });
            // Little curly tail on the right
            ctx.fillStyle = isRainbow ? '#FF8FAB' : '#FFFDF8';
            ctx.strokeStyle = '#B8A9C9';
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.arc(68, -6 + Math.sin(time * 8) * 3, 12 * legPop, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }

          // Shared fluffy cloud/wool body (seamless two-pass puff silhouette!)
          ctx.save();
          let bodyFill = '#FFFFFF';
          if (isRainbow) {
            const grad = ctx.createLinearGradient(-72, -45, 72, 45);
            grad.addColorStop(0, '#FFB3C6');
            grad.addColorStop(0.25, '#FFE082');
            grad.addColorStop(0.5, '#A8F0C6');
            grad.addColorStop(0.75, '#9CE3FF');
            grad.addColorStop(1, '#D5B8FF');
            bodyFill = grad;
          }
          const bodyStroke = U.lerpColor('#8CC5EA', '#C7B8E0', m);
          U.drawFluffyCloud(ctx, 148, 92, bodyFill, bodyStroke, 4);

          // Soft inner highlight
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.beginPath();
          ctx.ellipse(-18, -14, 30, 12, -0.15, 0, PI * 2);
          ctx.fill();
          ctx.restore();

          // Side A face (upright in world space)
          if (m < 0.65) {
            ctx.save();
            ctx.globalAlpha *= U.clamp(1 - m * 1.6, 0, 1);
            U.drawCuteFace(ctx, {
              x: 0,
              y: 10,
              scale: 1.05,
              mood: actor.state.rainTimer > 0 ? 'giggle' : getFaceMood(actor, game),
              blink: isBlinking(actor, time),
              eyeColor: '#4E6B8A'
            });
            ctx.restore();
          }

          // Side B Sheep face & floppy ears (rotated PI so upright in Side B!)
          if (m > 0.35) {
            ctx.save();
            ctx.rotate(PI);
            const a = U.smoothstep(0.35, 0.85, m);
            ctx.globalAlpha *= a;
            const earPop = U.smoothstep(0.4, 0.9, m);

            // Cute cream sheep head oval peeking forward on left
            ctx.translate(-34, 4);
            // Floppy ears
            ctx.fillStyle = '#F7DFC4';
            ctx.strokeStyle = '#9E8574';
            ctx.lineWidth = 3;
            const earWig = Math.sin(time * 5) * 0.08;
            ctx.save();
            ctx.rotate(-0.4 + earWig);
            ctx.beginPath();
            ctx.ellipse(-26, -6, 15 * earPop, 8 * earPop, -0.3, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
            ctx.save();
            ctx.rotate(0.4 - earWig);
            ctx.beginPath();
            ctx.ellipse(26, -6, 15 * earPop, 8 * earPop, 0.3, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();

            // Face oval
            ctx.fillStyle = '#FFF0DC';
            ctx.beginPath();
            ctx.ellipse(0, 2, 27 * earPop, 24 * earPop, 0, 0, PI * 2);
            ctx.fill();
            ctx.stroke();

            // Wool puff on forehead
            ctx.fillStyle = isRainbow ? '#FFE082' : '#FFFFFF';
            ctx.beginPath();
            ctx.arc(-8, -18, 9 * earPop, 0, PI * 2);
            ctx.arc(2, -20, 10 * earPop, 0, PI * 2);
            ctx.arc(11, -17, 8 * earPop, 0, PI * 2);
            ctx.fill();

            U.drawCuteFace(ctx, {
              x: 0,
              y: 3,
              scale: 0.84,
              mood: getFaceMood(actor, game),
              blink: isBlinking(actor, time),
              eyeColor: '#5C4450'
            });
            ctx.restore();
          }
        }
      }),

      // 2. ICE CREAM CONE (Side A) <-> WIZARD-HAT GNOME (Side B)
      makeActor({
        id: 'iceCreamGnome',
        homeA: { x: -340, y: 205 },
        homeB: { x: 130, y: -190 },
        floatingA: false,
        floatingB: false,
        radius: 82,
        state: { scoops: 1, danceTimer: 0 },
        onTap(actor, world, game) {
          bounce(actor, 0.28);
          giggle(actor, 1.5);
          if (game.side === 0) {
            if (actor.state.scoops < 3) {
              actor.state.scoops += 1;
              game.audio.scoop(actor.state.scoops);
              game.spawnBurst(actor.x, actor.y - 30 - actor.state.scoops * 24, ['#FF9EBB', '#A8F0C6', '#FFE082', '#FFFFFF'], 12, 'sparkle');
            } else {
              // Already 3 scoops + cherry! Joyful jiggle & sprinkles
              game.audio.scoop(4);
              game.spawnBurst(actor.x, actor.y - 95, RAINBOW, 14, 'star');
            }
          } else {
            // Side B: Hat-Gnome hops & sneezes confetti stars!
            actor.vy = 230;
            actor.state.danceTimer = 2.0;
            game.audio.tap(actor.state.scoops + 2);
            game.spawnBurst(actor.x, actor.y + 40, RAINBOW, 12, 'star');
            if (actor.state.scoops >= 3) {
              game.unlockMiracle(2, actor.x, actor.y);
            }
          }
        },
        onDropOn(actor, other, world, game) {
          if (game.side === 1 && other.id === 'moonCradle') {
            mountVehicle(actor, other, game);
            return true;
          }
          return false;
        },
        getHint(actor, world, game) {
          if (!world.miracles[2]) {
            if (game.side === 0 && actor.state.scoops < 3) return { icon: 'scoop', offsetY: -125 };
            if (game.side === 0 && actor.state.scoops >= 3) return { icon: 'flip', offsetY: -135 };
          }
          return null;
        },
        draw(ctx, actor, world, game) {
          const m = game.morph; // 0 = Ice Cream Cone, 1 = Hat-Gnome
          const time = game.time;
          const scoops = actor.state.scoops;
          const feetPop = U.smoothstep(0.45, 0.92, m);
          const scoopColors = ['#FFACC5', '#B9FBC0', '#FFE699'];
          const scoopStrokes = ['#D96B8E', '#57B875', '#E0A83E'];

          if (scoops >= 3 && m > 0.6) {
            drawMagicHalo(ctx, 74, time, '#FF9EBB');
          }

          // Side B stubby dancing feet (attached to the top scoop -> bottom in Side B!)
          if (feetPop > 0.01) {
            const topY = -28 - (scoops - 1) * 26;
            const hop = actor.state.danceTimer > 0 ? Math.sin(time * 16) * 6 : Math.sin(time * 4) * 2;
            ctx.fillStyle = '#FF758F';
            ctx.strokeStyle = '#A83853';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(-16, topY - 26 - hop * feetPop, 12 * feetPop, 8 * feetPop, 0.2, 0, PI * 2);
            ctx.ellipse(16, topY - 26 + hop * feetPop, 12 * feetPop, 8 * feetPop, -0.2, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
          }

          // Scoops stacked toward -y (which is UP in Side A, and DOWN = Gnome's round body in Side B!)
          for (let i = 0; i < scoops; i++) {
            const sy = -22 - i * 26;
            const sr = 35 - i * 2.5;
            ctx.fillStyle = scoopColors[i];
            ctx.strokeStyle = scoopStrokes[i];
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(0, sy, sr, 0, PI * 2);
            ctx.fill();
            ctx.stroke();

            // Cute ruffled ice-cream rim on first scoop
            if (i === 0) {
              ctx.fillStyle = scoopColors[0];
              for (let k = -2; k <= 2; k++) {
                ctx.beginPath();
                ctx.arc(k * 14, -4, 9, 0, PI * 2);
                ctx.fill();
              }
            }
          }

          // Cherry on top of 3rd scoop (becomes glowing magic cherry-pompom or cozy pillow!)
          if (scoops >= 3) {
            const cy = -22 - 2 * 26 - 35;
            ctx.fillStyle = '#E63946';
            ctx.strokeStyle = '#9E1F2A';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(0, cy, 11, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.6)';
            ctx.beginPath();
            ctx.arc(-3.5, cy - 3.5, 3, 0, PI * 2);
            ctx.fill();
          }

          // Waffle Cone pointing DOWN (+y in Side A -> pointing UP as Wizard Hat in Side B!)
          ctx.fillStyle = '#F5C67A';
          ctx.strokeStyle = '#C48A3B';
          ctx.lineWidth = 3.5;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(-32, -2);
          ctx.lineTo(32, -2);
          ctx.lineTo(0, 74);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Waffle grid lines
          ctx.save();
          ctx.clip();
          ctx.strokeStyle = 'rgba(196, 138, 59, 0.45)';
          ctx.lineWidth = 2.2;
          for (let d = -40; d <= 80; d += 14) {
            ctx.beginPath();
            ctx.moveTo(-40, d);
            ctx.lineTo(40, d + 40);
            ctx.moveTo(40, d);
            ctx.lineTo(-40, d + 40);
            ctx.stroke();
          }
          ctx.restore();

          // Star pompom at cone tip when in Side B (Wizard Hat tip!)
          if (feetPop > 0.05) {
            ctx.save();
            ctx.translate(0, 76);
            ctx.scale(feetPop, feetPop);
            ctx.fillStyle = scoops >= 3 ? '#FFD166' : '#FFF3B0';
            ctx.strokeStyle = '#D99B26';
            ctx.lineWidth = 2;
            U.drawStar(ctx, 0, 0, scoops >= 3 ? 14 : 9, scoops >= 3 ? 6.5 : 4.5, 5);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }

          // Side A cute face on bottom scoop
          if (m < 0.65) {
            ctx.save();
            ctx.globalAlpha *= U.clamp(1 - m * 1.6, 0, 1);
            U.drawCuteFace(ctx, {
              x: 0,
              y: -24,
              scale: 0.78,
              mood: getFaceMood(actor, game),
              blink: isBlinking(actor, time),
              eyeColor: '#6B3D52'
            });
            ctx.restore();
          }

          // Side B Gnome face (rotated PI so upright in Side B!)
          if (m > 0.35) {
            ctx.save();
            const faceY = -22 - (scoops - 1) * 14;
            ctx.translate(0, faceY);
            ctx.rotate(PI);
            ctx.globalAlpha *= U.smoothstep(0.35, 0.85, m);
            U.drawCuteFace(ctx, {
              x: 0,
              y: 0,
              scale: 0.9,
              mood: actor.state.danceTimer > 0 ? 'giggle' : getFaceMood(actor, game),
              blink: isBlinking(actor, time),
              eyeColor: '#5B3954'
            });
            ctx.restore();
          }
        }
      }),

      // 3. SAILBOAT (Side A) <-> FAIRY MUSHROOM HOUSE (Side B)
      makeActor({
        id: 'boatMushroom',
        homeA: { x: 20, y: 225 },
        homeB: { x: -65, y: -195 },
        floatingA: false,
        floatingB: false,
        radius: 86,
        state: { fairiesAwake: false, doorOpen: 0 },
        onTap(actor, world, game) {
          bounce(actor, 0.25);
          giggle(actor, 1.4);
          if (game.side === 0) {
            game.audio.tap(4);
            actor.vx += (Math.random() > 0.5 ? 1 : -1) * 110;
            game.spawnBurst(actor.x, actor.y - 35, ['#72EFDD', '#FFF3B0', '#FFFFFF'], 10, 'note');
            if (actor.state.fairiesAwake) {
              game.unlockMiracle(3, actor.x, actor.y);
            }
          } else {
            // Knock on the mushroom house door -> wake 3 little glowing fairies!
            game.audio.knock();
            actor.state.fairiesAwake = true;
            actor.state.doorOpen = 1;
            game.spawnBurst(actor.x, actor.y - 10, ['#FFE082', '#FF9EBB', '#72EFDD'], 15, 'sparkle');
          }
        },
        getHint(actor, world, game) {
          if (!world.miracles[3]) {
            if (game.side === 1 && !actor.state.fairiesAwake) return { icon: 'knock', offsetY: 96 };
            if (game.side === 1 && actor.state.fairiesAwake) return { icon: 'flip', offsetY: 96 };
          }
          return null;
        },
        draw(ctx, actor, world, game) {
          const m = game.morph; // 0 = Sailboat, 1 = Mushroom House
          const time = game.time;
          const mushPop = U.smoothstep(0.4, 0.92, m);
          const boatPop = U.clamp(1 - m * 1.5, 0, 1);

          if (actor.state.fairiesAwake) {
            drawMagicHalo(ctx, 82, time, '#72EFDD');
          }

          // Water puddle ripple under boat in Side A
          if (boatPop > 0.05) {
            ctx.save();
            ctx.globalAlpha *= boatPop * 0.7;
            ctx.fillStyle = '#7ED4F7';
            ctx.beginPath();
            ctx.ellipse(0, 42, 84 + Math.sin(time * 3) * 5, 16, 0, 0, PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Sail / Mushroom Stem (extends toward -y = UP in Side A, DOWN = stem in Side B!)
          ctx.save();
          // Smoothly morph between cream mushroom stem and triangular striped sail
          ctx.fillStyle = U.lerpColor('#FFF9EC', '#FFF3D9', m);
          ctx.strokeStyle = U.lerpColor('#D8A47F', '#C79B74', m);
          ctx.lineWidth = 3.5;
          ctx.lineJoin = 'round';
          const topHalfW = U.lerp(4, 34, mushPop);
          const botHalfW = U.lerp(44, 38, mushPop);
          ctx.beginPath();
          ctx.moveTo(-topHalfW, -74);
          ctx.lineTo(topHalfW, -74);
          ctx.quadraticCurveTo(botHalfW + 4, -36, botHalfW, 2);
          ctx.lineTo(-botHalfW, 2);
          ctx.quadraticCurveTo(-botHalfW - 4, -36, -topHalfW, -74);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Boat mast & stripes (Side A)
          if (boatPop > 0.05) {
            ctx.save();
            ctx.globalAlpha *= boatPop;
            ctx.strokeStyle = '#FF8FAB';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(-18, -32);
            ctx.lineTo(18, -32);
            ctx.moveTo(-30, -14);
            ctx.lineTo(30, -14);
            ctx.stroke();
            // Flag at mast tip
            ctx.fillStyle = '#FFD166';
            ctx.beginPath();
            ctx.moveTo(0, -76);
            ctx.lineTo(24, -68 + Math.sin(time * 6) * 3);
            ctx.lineTo(0, -60);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          // Mushroom Door & glowing window (Side B, rotated PI so door stands on Side-B ground!)
          if (mushPop > 0.05) {
            ctx.save();
            ctx.translate(0, -38);
            ctx.rotate(PI);
            ctx.globalAlpha *= mushPop;
            // Cute arched wooden door
            ctx.fillStyle = actor.state.fairiesAwake ? '#FFE599' : '#B56B45';
            ctx.strokeStyle = '#7A4227';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.roundRect(-15, -4, 30, 38, [16, 16, 2, 2]);
            ctx.fill();
            ctx.stroke();
            // Doorknob
            ctx.fillStyle = '#FFD166';
            ctx.beginPath();
            ctx.arc(8, 16, 3.5, 0, PI * 2);
            ctx.fill();
            // Round cozy window
            ctx.fillStyle = actor.state.fairiesAwake ? '#FFF3B0' : '#9CE3FF';
            ctx.beginPath();
            ctx.arc(0, -18, 9, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
          ctx.restore();

          // Boat Hull (Side A bottom) <-> Red Spotted Mushroom Cap (Side B top!)
          ctx.save();
          ctx.fillStyle = '#FF5D73';
          ctx.strokeStyle = '#B8334A';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(-70, 0);
          ctx.quadraticCurveTo(0, -8 * mushPop, 70, 0);
          ctx.bezierCurveTo(64, 52, -64, 52, -70, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Cute cream spots (visible subtly on boat as portholes, bright mushroom spots in Side B!)
          ctx.fillStyle = '#FFF7E8';
          const spotA = U.lerp(0.6, 1, mushPop);
          ctx.globalAlpha *= spotA;
          [[-36, 16, 9], [0, 26, 12], [36, 16, 9], [-16, 10, 6.5], [18, 12, 6.5]].forEach(([sx, sy, sr]) => {
            ctx.beginPath();
            ctx.arc(sx, sy, sr, 0, PI * 2);
            ctx.fill();
          });
          ctx.restore();

          // 3 Tiny Fairies / Tiny Sailors when awakened!
          if (actor.state.fairiesAwake) {
            const colors = ['#FFE082', '#FF9EBB', '#72EFDD'];
            for (let i = 0; i < 3; i++) {
              const offset = (i - 1) * 32;
              const hop = Math.abs(Math.sin(time * 5 + i * 1.4)) * 12;
              ctx.save();
              if (m < 0.5) {
                // Side A: Tiny Sailors riding in the boat waving!
                ctx.translate(offset, -8 - hop);
                // Little sailor body
                ctx.fillStyle = colors[i];
                ctx.strokeStyle = '#5B4B7A';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(0, 0, 10, 0, PI * 2);
                ctx.fill();
                ctx.stroke();
                // Tiny sailor hat!
                ctx.fillStyle = '#FFFFFF';
                ctx.beginPath();
                ctx.arc(0, -9, 7, PI, 0);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#4B6584';
                ctx.beginPath();
                ctx.arc(-3, -1, 1.5, 0, PI * 2);
                ctx.arc(3, -1, 1.5, 0, PI * 2);
                ctx.fill();
              } else {
                // Side B: Tiny Glowing Fairies fluttering around the Mushroom House!
                const fx = offset * 1.8 + Math.sin(time * 2.5 + i * 2) * 18;
                const fy = -20 + Math.cos(time * 3 + i * 2) * 24;
                ctx.translate(fx, fy);
                ctx.rotate(PI);
                ctx.fillStyle = 'rgba(255,255,255,0.75)';
                const flap = Math.sin(time * 20 + i) * 0.4;
                ctx.beginPath();
                ctx.ellipse(-9, -2, 8, 4.5, -0.4 + flap, 0, PI * 2);
                ctx.ellipse(9, -2, 8, 4.5, 0.4 - flap, 0, PI * 2);
                ctx.fill();
                ctx.fillStyle = colors[i];
                ctx.beginPath();
                ctx.arc(0, 0, 8.5, 0, PI * 2);
                ctx.fill();
              }
              ctx.restore();
            }
          }
        }
      }),

      // 4. TULIP FLOWER (Side A) <-> TWIRLING BELL-BALLERINA (Side B)
      makeActor({
        id: 'tulipDancer',
        homeA: { x: 310, y: 215 },
        homeB: { x: 260, y: 55 },
        floatingA: false,
        floatingB: true,
        radius: 82,
        state: { bloom: 0, spinVel: 0, spinAngle: 0 },
        onTap(actor, world, game) {
          bounce(actor, 0.25);
          giggle(actor, 1.4);
          if (game.side === 0) {
            if (actor.state.bloom < 2) {
              // Tapping tulip beckons the cloud gently over to rain on it!
              const cloud = world.getActor('cloudSheep');
              if (cloud) {
                cloud.state.beckonTarget = { x: actor.x, y: -165 };
              }
              game.audio.tap(5);
              game.spawnBurst(actor.x, actor.y - 40, ['#FF9EBB', '#FFE082'], 6, 'sparkle');
            } else {
              game.audio.musicBox();
              game.spawnBurst(actor.x, actor.y - 50, RAINBOW, 12, 'sparkle');
            }
          } else {
            // Side B: Ballerina pirouettes with sparkling music-box notes!
            actor.state.spinVel = 12;
            game.audio.musicBox();
            game.spawnBurst(actor.x, actor.y, ['#FF9EBB', '#FFD166', '#D5B8FF'], 14, 'note');
            if (actor.state.bloom >= 2) {
              game.unlockMiracle(1, actor.x, actor.y);
            }
          }
        },
        getHint(actor, world, game) {
          if (!world.miracles[1]) {
            if (game.side === 0 && actor.state.bloom < 2) return { icon: 'rain', offsetY: -115 };
            if (game.side === 0 && actor.state.bloom >= 2) return { icon: 'flip', offsetY: -125 };
          }
          return null;
        },
        draw(ctx, actor, world, game) {
          const m = game.morph; // 0 = Tulip, 1 = Twirling Ballerina
          const time = game.time;
          const bloomScale = 1 + actor.state.bloom * 0.24;
          const dancerPop = U.smoothstep(0.45, 0.92, m);

          if (actor.state.bloom >= 2) {
            drawMagicHalo(ctx, 78, time, '#FF9EBB');
          }

          ctx.save();
          ctx.scale(bloomScale, bloomScale);

          // Stem (+y in Side A = rooted in ground; in Side B = ribbon-headband sticking UP!)
          ctx.strokeStyle = '#57B875';
          ctx.lineWidth = 7;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, 6);
          ctx.quadraticCurveTo(Math.sin(time * 2.5) * 8, 36, 0, 56);
          ctx.stroke();

          // Leaves (become cute angel-wing bows in Side B!)
          ctx.fillStyle = '#74D68E';
          ctx.strokeStyle = '#3E945A';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(-20, 34, 18, 8, -0.45, 0, PI * 2);
          ctx.ellipse(20, 34, 18, 8, 0.45, 0, PI * 2);
          ctx.fill();
          ctx.stroke();

          // Side B Ballerina ballet slippers peeking out from under the bell skirt (-y = down in Side B!)
          if (dancerPop > 0.05) {
            const kick = Math.sin(time * 7 + actor.state.spinAngle) * 7;
            ctx.strokeStyle = '#FFE0CC';
            ctx.lineWidth = 6.5;
            ctx.beginPath();
            ctx.moveTo(-10, -34);
            ctx.lineTo(-14 + kick, -62 * dancerPop);
            ctx.moveTo(10, -34);
            ctx.lineTo(14 - kick, -62 * dancerPop);
            ctx.stroke();
            ctx.fillStyle = '#FF758F';
            ctx.beginPath();
            ctx.ellipse(-15 + kick, -64 * dancerPop, 7, 4.5, 0, 0, PI * 2);
            ctx.ellipse(15 - kick, -64 * dancerPop, 7, 4.5, 0, 0, PI * 2);
            ctx.fill();
          }

          // Tulip Bell Petals (open toward -y: Tulip cup in Side A, Princess Tutu Dress in Side B!)
          const sway = Math.sin(actor.state.spinAngle) * 0.16;
          ctx.save();
          ctx.scale(1 + Math.abs(sway) * 0.4, 1);
          const pColor = actor.state.bloom >= 2 ? '#FF75A0' : '#FF9EBB';
          const pStroke = '#C94A74';
          ctx.lineWidth = 3.2;
          ctx.strokeStyle = pStroke;

          // Back center tall petal
          ctx.fillStyle = actor.state.bloom >= 2 ? '#FF5D8F' : '#FF85A9';
          ctx.beginPath();
          ctx.ellipse(0, -18, 22, 29, 0, 0, PI * 2);
          ctx.fill();
          ctx.stroke();

          // Left & right lush front petals cupping warmly together
          ctx.fillStyle = pColor;
          ctx.beginPath();
          ctx.moveTo(0, 12);
          ctx.bezierCurveTo(-48, 8, -46, -42, -16, -40);
          ctx.bezierCurveTo(-4, -38, -2, -8, 0, 12);
          ctx.fill();
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(0, 12);
          ctx.bezierCurveTo(48, 8, 46, -42, 16, -40);
          ctx.bezierCurveTo(4, -38, 2, -8, 0, 12);
          ctx.fill();
          ctx.stroke();

          // Soft inner highlight petal at center base
          ctx.fillStyle = actor.state.bloom >= 2 ? '#FFC2D4' : '#FFD4E2';
          ctx.beginPath();
          ctx.ellipse(0, -10, 16, 20, 0, 0, PI * 2);
          ctx.fill();
          ctx.stroke();

          // Golden sparkles on giant bloomed dress/petals
          if (actor.state.bloom >= 2) {
            U.drawSparkle(ctx, -18, -18, 6, '#FFF3B0');
            U.drawSparkle(ctx, 18, -16, 6, '#FFF3B0');
            U.drawSparkle(ctx, 0, -28, 7, '#FFD166');
          }
          ctx.restore();

          // Side A Tulip face
          if (m < 0.65) {
            ctx.save();
            ctx.globalAlpha *= U.clamp(1 - m * 1.6, 0, 1);
            U.drawCuteFace(ctx, {
              x: 0,
              y: -14,
              scale: 0.72,
              mood: getFaceMood(actor, game),
              blink: isBlinking(actor, time),
              eyeColor: '#6B2F4A'
            });
            ctx.restore();
          }

          // Side B Ballerina head peeking right above the tutu waist (+y = up in Side B!)
          if (dancerPop > 0.05) {
            ctx.save();
            ctx.translate(0, 22);
            ctx.rotate(PI);
            ctx.globalAlpha *= dancerPop;
            // Little peach face + golden crown
            ctx.fillStyle = '#FFE5D4';
            ctx.strokeStyle = '#C98A74';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(0, 0, 17, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
            if (actor.state.bloom >= 2) {
              ctx.fillStyle = '#FFD166';
              ctx.beginPath();
              ctx.moveTo(-10, -14);
              ctx.lineTo(-6, -24);
              ctx.lineTo(0, -17);
              ctx.lineTo(6, -24);
              ctx.lineTo(10, -14);
              ctx.closePath();
              ctx.fill();
            }
            U.drawCuteFace(ctx, {
              x: 0,
              y: 2,
              scale: 0.56,
              mood: actor.state.spinVel > 1 ? 'giggle' : getFaceMood(actor, game),
              blink: isBlinking(actor, time),
              eyeColor: '#5C3950'
            });
            ctx.restore();
          }
          ctx.restore();
        }
      }),

      // 5. CRESCENT MOON (Side A Sky) <-> ROCKING GOLDEN CRADLE (Side B Ground)
      makeActor({
        id: 'moonCradle',
        homeA: { x: 260, y: -175 },
        homeB: { x: 330, y: -215 },
        floatingA: true,
        floatingB: false,
        radius: 86,
        state: { rockVel: 0, rockAngle: 0 },
        onTap(actor, world, game) {
          bounce(actor, 0.22);
          giggle(actor, 1.4);
          actor.state.rockVel += 4.5;
          game.audio.tap(6);
          game.spawnBurst(actor.x, actor.y, ['#FFD166', '#FFF3B0', '#FF9EBB'], 10, 'star');
          if (game.side === 1 && !actor.riderId) {
            // Invite nearest friend (Sheep or Hat-Gnome) to hop right in!
            const candidates = [world.getActor('cloudSheep'), world.getActor('iceCreamGnome')].filter(Boolean);
            candidates.sort((a, b) => Math.hypot(a.x - actor.x, a.y - actor.y) - Math.hypot(b.x - actor.x, b.y - actor.y));
            if (candidates[0]) {
              mountVehicle(candidates[0], actor, game);
            }
          } else if (game.side === 0 && actor.riderId) {
            game.unlockMiracle(4, actor.x, actor.y);
          }
        },
        getHint(actor, world, game) {
          if (!world.miracles[4]) {
            if (game.side === 1 && !actor.riderId) return { icon: 'ride', offsetY: 96 };
            if (game.side === 1 && actor.riderId) return { icon: 'flip', offsetY: 112 };
          }
          return null;
        },
        draw(ctx, actor, world, game) {
          const m = game.morph; // 0 = Sky Moon, 1 = Rocking Cradle
          const time = game.time;
          const rock = Math.sin(actor.state.rockAngle) * 0.22;

          if (actor.riderId) {
            drawMagicHalo(ctx, 84, time, '#FFD166');
          }

          ctx.save();
          ctx.rotate(rock);

          // Golden Crescent Moon (deep luminous arc: Moon in Side A, Rocking Cradle in Side B!)
          ctx.fillStyle = '#FFE066';
          ctx.strokeStyle = '#E09F3E';
          ctx.lineWidth = 4;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.arc(0, 22, 74, PI * 1.12, PI * 1.88, false);
          ctx.quadraticCurveTo(0, -34, -68.5, -5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Soft cozy pillow nestled inside cradle when in Side B
          if (m > 0.35) {
            ctx.save();
            ctx.globalAlpha *= U.smoothstep(0.35, 0.85, m);
            ctx.fillStyle = '#FFACC5';
            ctx.beginPath();
            ctx.ellipse(0, -34, 30, 10, 0, 0, PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Cute face on the moon-cradle
          ctx.save();
          if (m > 0.5) {
            ctx.translate(0, -40);
            ctx.rotate(PI);
          } else {
            ctx.translate(0, -36);
          }
          U.drawCuteFace(ctx, {
            x: 0,
            y: 0,
            scale: 0.72,
            mood: actor.riderId ? 'giggle' : getFaceMood(actor, game),
            blink: isBlinking(actor, time),
            eyeColor: '#7A5220'
          });
          ctx.restore();

          // Twinkling star charm dangling from moon tip
          U.drawSparkle(ctx, -64, 6 + Math.sin(time * 4) * 4, 9, '#FFF3B0');
          U.drawSparkle(ctx, 64, 6 + Math.cos(time * 4) * 4, 9, '#FFF3B0');
          ctx.restore();
        }
      })
    ];

    function growTulip(tulip, world, game) {
      if (tulip.state.bloom < 2) {
        tulip.state.bloom += 1;
        bounce(tulip, 0.32);
        giggle(tulip, 1.6);
        game.audio.scoop(tulip.state.bloom + 1);
        game.spawnBurst(tulip.x, tulip.y - 30, ['#FF9EBB', '#74D68E', '#FFD166'], 14, 'sparkle');
      }
    }

    function feedCloverToSheep(clover, sheep, world, game) {
      clover.eaten = true;
      sheep.state.rainbow = true;
      bounce(sheep, 0.34);
      giggle(sheep, 2.2);
      game.audio.munch();
      game.spawnBurst(sheep.x, sheep.y, RAINBOW, 18, 'star');
    }

    function mountVehicle(rider, vehicle, game) {
      // Unmount any previous rider
      if (vehicle.riderId && vehicle.riderId !== rider.id) {
        const prev = game.currentWorld.getActor(vehicle.riderId);
        if (prev) prev.ridingId = null;
      }
      vehicle.riderId = rider.id;
      rider.ridingId = vehicle.id;
      bounce(vehicle, 0.25);
      bounce(rider, 0.28);
      giggle(rider, 2.0);
      giggle(vehicle, 2.0);
      game.audio.hopIn();
      game.spawnBurst(vehicle.x, vehicle.y, ['#FFD166', '#FF9EBB', '#72EFDD'], 14, 'heart');
    }

    return {
      id: 'meadow',
      actors,
      extras: { clovers },
      miracles: [false, false, false, false, false],
      getActor(id) { return this.actors.find(a => a.id === id); },
      onFlipComplete(side, game) {
        const cloud = this.getActor('cloudSheep');
        const gnome = this.getActor('iceCreamGnome');
        const boat = this.getActor('boatMushroom');
        const tulip = this.getActor('tulipDancer');
        const moon = this.getActor('moonCradle');

        if (side === 0) {
          if (cloud.state.rainbow) {
            cloud.state.rainTimer = 1.8;
            game.unlockMiracle(0, cloud.x, cloud.y);
          }
          if (boat.state.fairiesAwake) {
            game.unlockMiracle(3, boat.x, boat.y);
          }
          if (moon.riderId) {
            game.unlockMiracle(4, moon.x, moon.y);
          }
        } else {
          if (tulip.state.bloom >= 2) {
            tulip.state.spinVel = 10;
            game.unlockMiracle(1, tulip.x, tulip.y);
          }
          if (gnome.state.scoops >= 3) {
            gnome.state.danceTimer = 2.6;
            game.unlockMiracle(2, gnome.x, gnome.y);
          }
        }
      },
      onWorldTap(wx, wy, game) {
        if (game.side === 1) {
          // Tapping any Star-Clover on the Side-B meadow feeds it straight to the Sheep!
          for (const c of this.extras.clovers) {
            if (!c.eaten && Math.hypot(wx - c.x, wy - c.y) < 55) {
              const sheep = this.getActor('cloudSheep');
              feedCloverToSheep(c, sheep, this, game);
              return true;
            }
          }
        }
        return false;
      },
      update(dt, game) {
        const cloud = this.getActor('cloudSheep');
        const tulip = this.getActor('tulipDancer');
        const gnome = this.getActor('iceCreamGnome');
        const moon = this.getActor('moonCradle');

        // Cloud gentle beckon toward tulip if tapped
        if (game.side === 0 && cloud.state.beckonTarget && game.dragActor !== cloud) {
          const dx = cloud.state.beckonTarget.x - cloud.x;
          cloud.x += dx * Math.min(1, dt * 4.5);
          if (Math.abs(dx) < 28) {
            cloud.state.beckonTarget = null;
            cloud.state.rainTimer = 1.5;
            game.audio.rain();
            growTulip(tulip, this, game);
          }
        }

        // Ongoing cloud rain particles
        if (game.side === 0 && cloud.state.rainTimer > 0) {
          cloud.state.rainTimer -= dt;
          if (Math.random() < dt * 16) {
            const col = cloud.state.rainbow ? RAINBOW[Math.floor(Math.random() * RAINBOW.length)] : '#5CC8FF';
            game.spawnParticle({
              x: cloud.x + (Math.random() - 0.5) * 90,
              y: cloud.y + 38,
              vx: 0,
              vy: 190,
              size: cloud.state.rainbow ? 7.5 : 5.5,
              color: col,
              kind: 'drop',
              life: 0.9
            });
          }
        }

        // Ballerina spin decay
        if (tulip.state.spinVel > 0.05) {
          tulip.state.spinAngle += tulip.state.spinVel * dt;
          tulip.state.spinVel *= Math.pow(0.28, dt);
        } else {
          tulip.state.spinAngle += dt * (game.side === 1 ? 1.8 : 0.4);
        }

        if (gnome.state.danceTimer > 0) {
          gnome.state.danceTimer -= dt;
        }

        // Moon gentle rocking
        moon.state.rockAngle += dt * (2.6 + moon.state.rockVel);
        moon.state.rockVel *= Math.pow(0.2, dt);

        // Rider stays nestled in Moon-Cradle!
        if (moon.riderId) {
          const rider = this.getActor(moon.riderId);
          if (rider && game.dragActor !== rider) {
            const targetX = moon.x;
            const targetY = game.side === 1 ? moon.y + 34 : moon.y - 44;
            rider.x = U.lerp(rider.x, targetX, Math.min(1, dt * 10));
            rider.y = U.lerp(rider.y, targetY, Math.min(1, dt * 10));
            rider.vx = 0;
            rider.vy = 0;
          }
        }
      },
      drawBackground(ctx, w, h, game) {
        const b = game.flipBlend; // 0 = Day Meadow, 1 = Starry Dream
        const topCol = U.lerpColor('#AEE2FF', '#282554', b);
        const midCol = U.lerpColor('#FFF6E3', '#493D7A', b);
        const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
        grad.addColorStop(0, topCol);
        grad.addColorStop(1, midCol);
        ctx.fillStyle = grad;
        ctx.fillRect(-w / 2, -h / 2, w, h);

        // Twinkling starry background (visible as Side B appears)
        if (b > 0.1) {
          ctx.save();
          ctx.globalAlpha = U.smoothstep(0.1, 0.85, b);
          for (let i = 0; i < 36; i++) {
            const sx = Math.sin(i * 12.7) * (w * 0.48);
            const sy = Math.cos(i * 7.3) * (h * 0.44);
            const tw = 0.4 + 0.6 * Math.abs(Math.sin(game.time * (1.4 + (i % 5) * 0.4) + i));
            U.drawSparkle(ctx, sx, sy, 3.5 + (i % 3) * 2.2, i % 3 === 0 ? '#FFD166' : '#FFF8EB', tw);
          }
          ctx.restore();
        }
      },
      drawWorldDecor(ctx, game) {
        const b = game.flipBlend;
        // Side A Rolling Mint Hills (+y = bottom in Side A, top dreamy canopy in Side B!)
        ctx.save();
        ctx.fillStyle = U.lerpColor('#9AE6B4', '#394D73', b);
        ctx.beginPath();
        ctx.moveTo(-780, 480);
        ctx.lineTo(-780, 225);
        ctx.quadraticCurveTo(-360, 175, 0, 232);
        ctx.quadraticCurveTo(360, 175, 780, 225);
        ctx.lineTo(780, 480);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = U.lerpColor('#76D49A', '#2D3F61', b);
        ctx.beginPath();
        ctx.moveTo(-780, 480);
        ctx.lineTo(-780, 265);
        ctx.quadraticCurveTo(-200, 235, 220, 272);
        ctx.quadraticCurveTo(520, 245, 780, 265);
        ctx.lineTo(780, 480);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Side B Starry Dream Meadow (-y = bottom in Side B, softly vanishes in Side A sky!)
        if (b > 0.08) {
          ctx.save();
          ctx.globalAlpha = U.smoothstep(0.08, 0.72, b);
          ctx.fillStyle = '#4B6587';
          ctx.beginPath();
          ctx.moveTo(-780, -480);
          ctx.lineTo(-780, -238);
          ctx.quadraticCurveTo(-320, -198, 40, -242);
          ctx.quadraticCurveTo(420, -205, 780, -238);
          ctx.lineTo(780, -480);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#3B5272';
          ctx.beginPath();
          ctx.moveTo(-780, -480);
          ctx.lineTo(-780, -270);
          ctx.quadraticCurveTo(-180, -242, 240, -276);
          ctx.quadraticCurveTo(540, -252, 780, -270);
          ctx.lineTo(780, -480);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Star-Clovers growing on the Side B meadow!
        ctx.save();
        if (b > 0.25) {
          ctx.save();
          ctx.globalAlpha = U.smoothstep(0.25, 0.85, b);
          for (const c of this.extras.clovers) {
            if (c.eaten) continue;
            ctx.save();
            ctx.translate(c.x, c.y);
            ctx.rotate(PI); // upright on Side B ground!
            const sway = Math.sin(game.time * 3.2 + c.x) * 4;
            ctx.strokeStyle = '#74D68E';
            ctx.lineWidth = 4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(0, 12);
            ctx.quadraticCurveTo(sway, -4, sway * 0.6, -18);
            ctx.stroke();
            ctx.fillStyle = '#FFD166';
            ctx.strokeStyle = '#F4A261';
            ctx.lineWidth = 2;
            U.drawStar(ctx, sway * 0.6, -22, 14, 6.5, 5);
            ctx.fill();
            ctx.stroke();
            U.drawSparkle(ctx, sway * 0.6, -22, 5, '#FFFFFF');
            ctx.restore();
          }
          ctx.restore();
        }
        ctx.restore();
      }
    };
  }

  // =========================================================================
  // WORLD 2: TEA-TABLE <-> UNDERWATER BUBBLE GARDEN
  // =========================================================================
  function createTeatimeWorld() {
    const actors = [
      // 1. TEAPOT (Side A) <-> BABY ELEPHANT (Side B)
      makeActor({
        id: 'teapotElephant',
        homeA: { x: -290, y: 200 },
        homeB: { x: -260, y: -195 },
        floatingA: false,
        floatingB: false,
        radius: 86,
        state: { pourTimer: 0, trumpetCount: 0, tilt: 0 },
        onTap(actor, world, game) {
          bounce(actor, 0.24);
          giggle(actor, 1.5);
          if (game.side === 0) {
            // Pour delicious strawberry rainbow tea toward the Teacup!
            actor.state.pourTimer = 1.4;
            game.audio.pour();
            const cup = world.getActor('teacupTurtle');
            if (cup) {
              cup.state.filled = true;
              bounce(cup, 0.28);
              giggle(cup, 1.8);
              game.spawnBurst(cup.x, cup.y - 25, ['#FF9EBB', '#FFD166', '#72EFDD'], 14, 'sparkle');
            }
          } else {
            // Side B: Baby Elephant trumpets giant rainbow bubbles!
            actor.state.trumpetCount = Math.min(3, actor.state.trumpetCount + 1);
            game.audio.trumpet();
            for (let i = 0; i < 8; i++) {
              game.spawnParticle({
                x: actor.x + 56,
                y: actor.y + 10,
                vx: 45 + Math.random() * 80,
                vy: 50 + Math.random() * 90,
                size: 10 + Math.random() * 14,
                color: RAINBOW[i % RAINBOW.length],
                kind: 'bubble',
                life: 1.8
              });
            }
          }
        },
        onDrag(actor, world, game) {
          if (game.side === 0) {
            const cup = world.getActor('teacupTurtle');
            if (cup && Math.hypot(actor.x - cup.x, actor.y - cup.y) < 165 && !cup.state.filled) {
              actor.state.pourTimer = 1.2;
              cup.state.filled = true;
              game.audio.pour();
              bounce(cup, 0.3);
              giggle(cup, 1.8);
              game.spawnBurst(cup.x, cup.y - 25, ['#FF9EBB', '#FFD166', '#72EFDD'], 14, 'sparkle');
            }
          }
        },
        onDropOn(actor, other, world, game) {
          if (game.side === 1 && other.id === 'parasolBoat') {
            mountBoat(actor, other, game);
            return true;
          }
          return false;
        },
        getHint(actor, world, game) {
          const cup = world.getActor('teacupTurtle');
          if (!world.miracles[0] && game.side === 0 && !cup.state.filled) {
            return { icon: 'pour', offsetY: -108 };
          }
          if (!world.miracles[4]) {
            if (game.side === 1 && actor.state.trumpetCount < 3) return { icon: 'music', offsetY: 98 };
            if (game.side === 1 && actor.state.trumpetCount >= 3) return { icon: 'flip', offsetY: 98 };
          }
          return null;
        },
        draw(ctx, actor, world, game) {
          const m = game.morph; // 0 = Teapot, 1 = Baby Elephant
          const time = game.time;
          const elePop = U.smoothstep(0.42, 0.92, m);

          if (actor.state.trumpetCount >= 3) {
            drawMagicHalo(ctx, 84, time, '#72EFDD');
          }

          ctx.save();
          ctx.rotate(actor.state.tilt);

          // Side B Baby Elephant stubby legs (pointing toward -y = down in Side B!)
          if (elePop > 0.05) {
            ctx.fillStyle = '#90DBF4';
            ctx.strokeStyle = '#4B97B8';
            ctx.lineWidth = 3.5;
            [-24, 18].forEach((lx, i) => {
              const step = Math.sin(time * 5 + i * PI) * 3;
              ctx.beginPath();
              ctx.roundRect(lx - 11, -56 * elePop + step, 22, 26 * elePop, 9);
              ctx.fill();
              ctx.stroke();
            });
          }

          // Spout (Side A curves out-and-up) <-> Elephant Trunk (Side B curls out-and-up/down!)
          ctx.strokeStyle = U.lerpColor('#D96B8E', '#4B97B8', m);
          ctx.lineWidth = 14;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(42, 4);
          ctx.bezierCurveTo(68, 4, 72, -32, 60, -38 + Math.sin(time * 5) * 4 * elePop);
          ctx.stroke();
          ctx.strokeStyle = U.lerpColor('#FF9EBB', '#90DBF4', m);
          ctx.lineWidth = 8.5;
          ctx.stroke();

          // Handle (Side A) <-> Curly Elephant Tail (Side B)
          ctx.strokeStyle = U.lerpColor('#D96B8E', '#4B97B8', m);
          ctx.lineWidth = 9;
          ctx.beginPath();
          ctx.arc(-48, 2, 18, PI * 0.55, PI * 1.45);
          ctx.stroke();

          // Floppy Elephant Ear popping out in Side B!
          if (elePop > 0.05) {
            const flap = Math.sin(time * 4.5) * 0.14;
            ctx.save();
            ctx.translate(-12, 0);
            ctx.rotate(flap);
            ctx.fillStyle = '#BDE0FE';
            ctx.strokeStyle = '#4B97B8';
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.ellipse(-18, 6, 26 * elePop, 32 * elePop, -0.25, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#FFC8DD';
            ctx.beginPath();
            ctx.ellipse(-18, 6, 15 * elePop, 20 * elePop, -0.25, 0, PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Round Teapot Body <-> Chubby Elephant Body
          ctx.fillStyle = U.lerpColor('#FF9EBB', '#90DBF4', m);
          ctx.strokeStyle = U.lerpColor('#D96B8E', '#4B97B8', m);
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.ellipse(0, 4, 48, 40, 0, 0, PI * 2);
          ctx.fill();
          ctx.stroke();

          // Cute polka dots
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          [[-24, 14], [22, 16], [0, 26]].forEach(([dx, dy]) => {
            ctx.beginPath();
            ctx.arc(dx, dy, 6.5, 0, PI * 2);
            ctx.fill();
          });

          // Teapot lid & golden knob (at -y in Side A -> cute belly button/bow in Side B!)
          if (m < 0.7) {
            ctx.save();
            ctx.globalAlpha *= U.clamp(1 - m * 1.5, 0, 1);
            ctx.fillStyle = '#FFE082';
            ctx.strokeStyle = '#D96B8E';
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.ellipse(0, -34, 24, 8, 0, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(0, -45, 8.5, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }

          // Pouring tea stream in Side A
          if (game.side === 0 && actor.state.pourTimer > 0) {
            ctx.strokeStyle = '#FF758F';
            ctx.lineWidth = 7;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(64, -34);
            ctx.quadraticCurveTo(106, -18, 128, 36);
            ctx.stroke();
          }

          // Face (upright in A, rotated PI in B)
          ctx.save();
          if (m > 0.5) {
            ctx.translate(16, 4);
            ctx.rotate(PI);
          } else {
            ctx.translate(0, 2);
          }
          U.drawCuteFace(ctx, {
            x: 0,
            y: 0,
            scale: 0.88,
            mood: actor.state.pourTimer > 0 ? 'giggle' : getFaceMood(actor, game),
            blink: isBlinking(actor, time),
            eyeColor: '#4A3B59'
          });
          ctx.restore();
          ctx.restore();
        }
      }),

      // 2. TEACUP (Side A) <-> SWIMMING TURTLE (Side B)
      makeActor({
        id: 'teacupTurtle',
        homeA: { x: -60, y: 215 },
        homeB: { x: 260, y: -70 },
        floatingA: false,
        floatingB: true,
        radius: 80,
        state: { filled: false },
        onTap(actor, world, game) {
          bounce(actor, 0.26);
          giggle(actor, 1.5);
          if (game.side === 0) {
            game.audio.tap(1);
            if (!actor.state.filled) {
              // Tapping empty cup invites teapot to pour!
              const pot = world.getActor('teapotElephant');
              if (pot) pot.onTap(pot, world, game);
            } else {
              game.spawnBurst(actor.x, actor.y - 30, RAINBOW, 10, 'heart');
            }
          } else {
            // Side B: Turtle swims a joyful loop!
            actor.vx = (Math.random() > 0.5 ? 1 : -1) * 160;
            actor.vy = 80;
            game.audio.pour();
            game.spawnBurst(actor.x, actor.y, actor.state.filled ? RAINBOW : ['#72EFDD', '#A8F0C6'], 12, 'bubble');
            if (actor.state.filled) {
              game.unlockMiracle(0, actor.x, actor.y);
            }
          }
        },
        onDropOn(actor, other, world, game) {
          if (game.side === 1 && other.id === 'parasolBoat') {
            mountBoat(actor, other, game);
            return true;
          }
          return false;
        },
        getHint(actor, world, game) {
          if (!world.miracles[0] && game.side === 0 && actor.state.filled) {
            return { icon: 'flip', offsetY: -96 };
          }
          return null;
        },
        draw(ctx, actor, world, game) {
          const m = game.morph; // 0 = Teacup, 1 = Swimming Turtle
          const time = game.time;
          const turtlePop = U.smoothstep(0.4, 0.92, m);

          if (actor.state.filled && m > 0.5) {
            drawMagicHalo(ctx, 84, time, '#72EFDD');
          }

          // Side B Rainbow Bubble-Wings if filled with tea!
          if (turtlePop > 0.05 && actor.state.filled) {
            const flap = Math.sin(time * 9) * 0.28;
            ctx.save();
            ctx.globalAlpha *= turtlePop;
            ctx.fillStyle = 'rgba(255, 198, 225, 0.78)';
            ctx.strokeStyle = '#FFD166';
            ctx.lineWidth = 3;
            ctx.save();
            ctx.rotate(flap);
            ctx.beginPath();
            ctx.ellipse(-42, 22, 30, 15, -0.5, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
            ctx.save();
            ctx.rotate(-flap);
            ctx.beginPath();
            ctx.ellipse(42, 22, 30, 15, 0.5, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
            ctx.restore();
          }

          // Side B Turtle head & paddle flippers peeking out from the cup rim (-y = bottom in Side B!)
          if (turtlePop > 0.05) {
            const pad = Math.sin(time * 7) * 6;
            ctx.save();
            ctx.globalAlpha *= turtlePop;
            ctx.fillStyle = '#80ED99';
            ctx.strokeStyle = '#38A36A';
            ctx.lineWidth = 3.2;
            // Flippers
            ctx.beginPath();
            ctx.ellipse(-34, -28 + pad * 0.5, 16 * turtlePop, 9 * turtlePop, 0.4, 0, PI * 2);
            ctx.ellipse(34, -28 - pad * 0.5, 16 * turtlePop, 9 * turtlePop, -0.4, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
            // Cute smiling turtle head extending right
            ctx.beginPath();
            ctx.arc(54 * turtlePop, -14, 21 * turtlePop, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.save();
            ctx.translate(54 * turtlePop, -14);
            ctx.rotate(PI);
            U.drawCuteFace(ctx, {
              x: 0,
              y: 0,
              scale: 0.62,
              mood: getFaceMood(actor, game),
              blink: isBlinking(actor, time),
              eyeColor: '#255C3E'
            });
            ctx.restore();
            ctx.restore();
          }

          // Teacup saucer (Side A only, fades out during flip)
          if (m < 0.6) {
            ctx.save();
            ctx.globalAlpha *= U.clamp(1 - m * 1.8, 0, 1);
            ctx.fillStyle = '#FFFDF7';
            ctx.strokeStyle = '#D4B2D8';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(0, 32, 62, 13, 0, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }

          // Cup Handle (becomes cute little shell-ring / tail in Side B!)
          ctx.strokeStyle = '#9D75CB';
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.arc(-44, 0, 14, PI * 0.5, PI * 1.5);
          ctx.stroke();

          // Teacup Bowl (Side A) <-> Painted Turtle Shell (Side B!)
          ctx.fillStyle = '#C8B6FF';
          ctx.strokeStyle = '#7E5EB0';
          ctx.lineWidth = 3.8;
          ctx.beginPath();
          ctx.moveTo(-46, -22);
          ctx.lineTo(46, -22);
          ctx.bezierCurveTo(46, 36, -46, 36, -46, -22);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Shell / Cup decorative stripes
          ctx.fillStyle = actor.state.filled ? '#FF9EBB' : '#FFE082';
          ctx.beginPath();
          ctx.arc(-18, 6, 9, 0, PI * 2);
          ctx.arc(18, 6, 9, 0, PI * 2);
          ctx.arc(0, 18, 10, 0, PI * 2);
          ctx.fill();

          // Glowing tea surface in Side A!
          if (m < 0.65) {
            ctx.save();
            ctx.globalAlpha *= U.clamp(1 - m * 1.6, 0, 1);
            ctx.fillStyle = actor.state.filled ? '#FF758F' : '#FFF4E6';
            ctx.strokeStyle = '#7E5EB0';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(0, -22, 46, 11, 0, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
            if (actor.state.filled) {
              // Cute rising steam hearts!
              const sy = -38 - ((time * 22) % 24);
              U.drawHeart(ctx, Math.sin(time * 3) * 8, sy, 8, '#FF8FAB');
            }
            ctx.restore();
          }
        }
      }),

      // 3. BIRTHDAY CAKE (Side A) <-> DISCO JELLYFISH (Side B)
      makeActor({
        id: 'cakeJellyfish',
        homeA: { x: 165, y: 205 },
        homeB: { x: 110, y: 95 },
        floatingA: false,
        floatingB: true,
        radius: 84,
        state: { candlesLit: 0 },
        onTap(actor, world, game) {
          bounce(actor, 0.26);
          giggle(actor, 1.5);
          if (game.side === 0) {
            if (actor.state.candlesLit < 3) {
              actor.state.candlesLit += 1;
              game.audio.flame(actor.state.candlesLit);
              game.spawnBurst(actor.x + (actor.state.candlesLit - 2) * 24, actor.y - 68, ['#FFD166', '#FF8FAB', '#FFF3B0'], 12, 'sparkle');
            } else {
              game.audio.musicBox();
              game.spawnBurst(actor.x, actor.y - 65, RAINBOW, 16, 'star');
            }
          } else {
            // Side B: Jellyfish pulses upward and glows!
            actor.vy = 140;
            game.audio.musicBox();
            game.spawnBurst(actor.x, actor.y, actor.state.candlesLit >= 3 ? RAINBOW : ['#FF9EBB', '#72EFDD'], 14, 'sparkle');
            if (actor.state.candlesLit >= 3) {
              game.unlockMiracle(1, actor.x, actor.y);
            }
          }
        },
        getHint(actor, world, game) {
          if (!world.miracles[1]) {
            if (game.side === 0 && actor.state.candlesLit < 3) return { icon: 'flame', offsetY: -120 };
            if (game.side === 0 && actor.state.candlesLit >= 3) return { icon: 'flip', offsetY: -120 };
          }
          return null;
        },
        draw(ctx, actor, world, game) {
          const m = game.morph; // 0 = Birthday Cake, 1 = Jellyfish
          const time = game.time;
          const lit = actor.state.candlesLit;
          const jellyPop = U.smoothstep(0.4, 0.92, m);

          if (lit >= 3 && m > 0.5) {
            drawMagicHalo(ctx, 96, time, '#FF9EBB');
          }

          // 3 Candles (sticking UP in Side A -> dangling wavy Jellyfish Tentacles in Side B!)
          const candleCols = ['#FF8FAB', '#72EFDD', '#FFE082'];
          for (let i = 0; i < 3; i++) {
            const cx = (i - 1) * 24;
            const wave = Math.sin(time * 5.5 + i * 1.5) * 14 * jellyPop;
            const len = 36 + 22 * jellyPop;
            ctx.strokeStyle = candleCols[i];
            ctx.lineWidth = U.lerp(9, 7, jellyPop);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(cx, -24);
            ctx.quadraticCurveTo(cx + wave, -24 - len * 0.5, cx - wave * 0.6, -24 - len);
            ctx.stroke();

            // Lit Flame (Side A) <-> Glowing Disco Lantern Orb at tentacle tip (Side B!)
            if (i < lit) {
              const tipX = cx - wave * 0.6;
              const tipY = -24 - len - 8;
              ctx.save();
              ctx.fillStyle = jellyPop > 0.5 ? RAINBOW[(i * 2 + Math.floor(time * 4)) % RAINBOW.length] : '#FFB703';
              ctx.beginPath();
              ctx.arc(tipX, tipY, 8 + Math.sin(time * 12 + i) * 1.8, 0, PI * 2);
              ctx.fill();
              ctx.fillStyle = '#FFFDF0';
              ctx.beginPath();
              ctx.arc(tipX, tipY, 3.5, 0, PI * 2);
              ctx.fill();
              ctx.restore();
            }
          }

          // Frosted Cake Base (Side A) <-> Jellyfish Bell Dome (Side B!)
          ctx.fillStyle = lit >= 3 && m > 0.6 ? '#FFC8DD' : '#FFF3E0';
          ctx.strokeStyle = '#E08DAC';
          ctx.lineWidth = 3.8;
          ctx.beginPath();
          ctx.roundRect(-50, -28, 100, 58, [16, 16, 26 * jellyPop + 10, 26 * jellyPop + 10]);
          ctx.fill();
          ctx.stroke();

          // Scalloped strawberry frosting drip
          ctx.fillStyle = '#FF9EBB';
          ctx.beginPath();
          ctx.moveTo(-50, -14);
          for (let k = -40; k <= 40; k += 20) {
            ctx.quadraticCurveTo(k - 10, -2, k, -14);
            ctx.quadraticCurveTo(k + 10, -2, k + 20, -14);
          }
          ctx.lineTo(50, -26);
          ctx.lineTo(-50, -26);
          ctx.closePath();
          ctx.fill();

          // Cute face
          ctx.save();
          ctx.translate(0, 6);
          if (m > 0.5) ctx.rotate(PI);
          U.drawCuteFace(ctx, {
            x: 0,
            y: 0,
            scale: 0.85,
            mood: lit >= 3 ? 'giggle' : getFaceMood(actor, game),
            blink: isBlinking(actor, time),
            eyeColor: '#6B3850'
          });
          ctx.restore();
        }
      }),

      // 4. STRIPED PARASOL (Side A Sky) <-> BOWL-BOAT (Side B Ocean)
      makeActor({
        id: 'parasolBoat',
        homeA: { x: 20, y: -155 },
        homeB: { x: 40, y: -195 },
        floatingA: true,
        floatingB: false,
        radius: 88,
        state: { spin: 0 },
        onTap(actor, world, game) {
          bounce(actor, 0.24);
          giggle(actor, 1.4);
          actor.state.spin += 1;
          game.audio.tap(3);
          game.spawnBurst(actor.x, actor.y, ['#72EFDD', '#FF9EBB', '#FFD166'], 10, 'bubble');
          if (game.side === 1 && !actor.riderId) {
            const turtle = world.getActor('teacupTurtle');
            if (turtle) mountBoat(turtle, actor, game);
          } else if (game.side === 0 && actor.riderId) {
            game.unlockMiracle(2, actor.x, actor.y);
          }
        },
        getHint(actor, world, game) {
          if (!world.miracles[2]) {
            if (game.side === 1 && !actor.riderId) return { icon: 'ride', offsetY: 96 };
            if (game.side === 1 && actor.riderId) return { icon: 'flip', offsetY: 112 };
          }
          return null;
        },
        draw(ctx, actor, world, game) {
          const m = game.morph; // 0 = Floating Parasol, 1 = Bowl-Boat
          const time = game.time;
          const sway = Math.sin(time * 2.4) * 0.08;

          if (actor.riderId) {
            drawMagicHalo(ctx, 88, time, '#FFD166');
          }

          ctx.save();
          ctx.rotate(sway);

          // J-Handle pointing DOWN in Side A (+y) -> sticks UP as a curly boat-mast in Side B!
          ctx.strokeStyle = '#C98A4B';
          ctx.lineWidth = 7;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, -10);
          ctx.lineTo(0, 56);
          ctx.arc(11, 56, 11, PI, 0, true);
          ctx.stroke();

          // Striped Umbrella Canopy (dome toward -y -> Bowl hull resting on Side-B water!)
          const stripes = ['#FF758F', '#FFF8EB', '#56CFE1', '#FFF8EB', '#FF758F'];
          ctx.fillStyle = '#FF758F';
          ctx.strokeStyle = '#B8405E';
          ctx.lineWidth = 3.8;
          ctx.beginPath();
          ctx.arc(0, 8, 68, PI, 0, false);
          ctx.quadraticCurveTo(34, 0, 0, 8);
          ctx.quadraticCurveTo(-34, 0, -68, 8);
          ctx.closePath();
          ctx.fill();

          ctx.save();
          ctx.clip();
          for (let i = 0; i < 5; i++) {
            ctx.fillStyle = stripes[i];
            ctx.fillRect(-70 + i * 28, -66, 28, 80);
          }
          ctx.restore();

          ctx.beginPath();
          ctx.arc(0, 8, 68, PI, 0, false);
          ctx.stroke();

          // Cute little golden tip on top of dome
          ctx.fillStyle = '#FFD166';
          ctx.beginPath();
          ctx.arc(0, -62, 7, 0, PI * 2);
          ctx.fill();

          ctx.restore();
        }
      }),

      // 5. WIGGLY PUDDING (Side A) <-> GOLDEN FAIRY BELL (Side B Ceiling)
      makeActor({
        id: 'puddingBell',
        homeA: { x: 370, y: 215 },
        homeB: { x: -290, y: 175 },
        floatingA: false,
        floatingB: true,
        radius: 80,
        state: { rings: 0, jiggle: 0, ringWave: 0 },
        onTap(actor, world, game) {
          bounce(actor, 0.34);
          giggle(actor, 1.6);
          actor.state.jiggle = 1.6;
          if (game.side === 0) {
            game.audio.boing(1.05);
            game.spawnBurst(actor.x, actor.y - 25, ['#FFD166', '#B56B45', '#FFF3B0'], 10, 'note');
            if (actor.state.rings >= 3) {
              game.unlockMiracle(3, actor.x, actor.y);
            }
          } else {
            // Side B: Ring the Giant Golden Bell!
            actor.state.rings = Math.min(3, actor.state.rings + 1);
            actor.state.ringWave = 1.0;
            game.audio.bell();
            game.spawnBurst(actor.x, actor.y - 30, ['#FFD166', '#FFF3B0', '#72EFDD'], 14, 'note');
            // Make all friends do a happy bounce to the chime!
            world.actors.forEach(a => {
              if (a !== actor) {
                bounce(a, 0.2);
                giggle(a, 1.2);
              }
            });
          }
        },
        getHint(actor, world, game) {
          if (!world.miracles[3]) {
            if (game.side === 1 && actor.state.rings < 3) return { icon: 'music', offsetY: 96 };
            if (game.side === 1 && actor.state.rings >= 3) return { icon: 'flip', offsetY: 96 };
          }
          return null;
        },
        draw(ctx, actor, world, game) {
          const m = game.morph; // 0 = Pudding, 1 = Golden Bell
          const time = game.time;
          const bellPop = U.smoothstep(0.4, 0.92, m);
          const jig = Math.sin(time * 18) * actor.state.jiggle * 0.16;

          if (actor.state.rings >= 3) {
            drawMagicHalo(ctx, 82, time, '#FFD166');
          }

          // Expanding chime sound wave ring in Side B
          if (actor.state.ringWave > 0.01) {
            ctx.save();
            ctx.strokeStyle = '#FFD166';
            ctx.lineWidth = 5;
            ctx.globalAlpha = actor.state.ringWave;
            ctx.beginPath();
            ctx.arc(0, 0, 50 + (1 - actor.state.ringWave) * 140, 0, PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          ctx.save();
          ctx.rotate(jig);

          // Bell ribbon hanging to ceiling in Side B (+y = up in Side B!)
          if (bellPop > 0.05) {
            ctx.strokeStyle = '#FF8FAB';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(0, 32);
            ctx.lineTo(0, 120 * bellPop);
            ctx.stroke();
            // Bell clapper peeking at -y (bottom of bell in Side B!)
            ctx.fillStyle = '#FFE082';
            ctx.strokeStyle = '#C98A26';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(Math.sin(time * 14) * actor.state.jiggle * 12, -38 * bellPop, 12 * bellPop, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
          }

          // Pudding Plate (Side A only)
          if (m < 0.6) {
            ctx.save();
            ctx.globalAlpha *= U.clamp(1 - m * 1.8, 0, 1);
            ctx.fillStyle = '#FFFDF7';
            ctx.strokeStyle = '#E0C3A8';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(0, 34, 62, 13, 0, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }

          // Pudding / Golden Bell Body!
          ctx.fillStyle = U.lerpColor('#FFE082', '#FFD166', m);
          ctx.strokeStyle = '#C98A26';
          ctx.lineWidth = 3.8;
          ctx.beginPath();
          ctx.moveTo(-48, 30);
          ctx.quadraticCurveTo(-40, -34, 0, -34);
          ctx.quadraticCurveTo(40, -34, 48, 30);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Caramel Cap (Side A top) <-> Golden Bell Rim Trim (Side B bottom!)
          ctx.fillStyle = U.lerpColor('#9E5B32', '#F4A261', m);
          ctx.beginPath();
          ctx.moveTo(-36, -12);
          ctx.quadraticCurveTo(-30, -35, 0, -35);
          ctx.quadraticCurveTo(30, -35, 36, -12);
          ctx.quadraticCurveTo(18, -4, 0, -12);
          ctx.quadraticCurveTo(-18, -4, -36, -12);
          ctx.closePath();
          ctx.fill();

          // Cute face
          ctx.save();
          ctx.translate(0, 8);
          if (m > 0.5) ctx.rotate(PI);
          U.drawCuteFace(ctx, {
            x: 0,
            y: 0,
            scale: 0.82,
            mood: actor.state.jiggle > 0.2 ? 'giggle' : getFaceMood(actor, game),
            blink: isBlinking(actor, time),
            eyeColor: '#6B421D'
          });
          ctx.restore();
          ctx.restore();
        }
      })
    ];

    function mountBoat(rider, boat, game) {
      if (boat.riderId && boat.riderId !== rider.id) {
        const prev = game.currentWorld.getActor(boat.riderId);
        if (prev) prev.ridingId = null;
      }
      boat.riderId = rider.id;
      rider.ridingId = boat.id;
      bounce(boat, 0.25);
      bounce(rider, 0.28);
      giggle(rider, 2.0);
      game.audio.hopIn();
      game.spawnBurst(boat.x, boat.y, ['#72EFDD', '#FFD166', '#FF9EBB'], 14, 'bubble');
    }

    return {
      id: 'teatime',
      actors,
      extras: {},
      miracles: [false, false, false, false, false],
      getActor(id) { return this.actors.find(a => a.id === id); },
      onFlipComplete(side, game) {
        const pot = this.getActor('teapotElephant');
        const cup = this.getActor('teacupTurtle');
        const cake = this.getActor('cakeJellyfish');
        const boat = this.getActor('parasolBoat');
        const pudding = this.getActor('puddingBell');

        if (side === 1) {
          if (cup.state.filled) game.unlockMiracle(0, cup.x, cup.y);
          if (cake.state.candlesLit >= 3) game.unlockMiracle(1, cake.x, cake.y);
        } else {
          if (boat.riderId) game.unlockMiracle(2, boat.x, boat.y);
          if (pudding.state.rings >= 3) {
            pudding.state.jiggle = 1.8;
            game.unlockMiracle(3, pudding.x, pudding.y);
          }
          if (pot.state.trumpetCount >= 3) {
            game.unlockMiracle(4, pot.x, pot.y);
            for (let i = 0; i < 14; i++) {
              game.spawnParticle({
                x: (Math.random() - 0.5) * 800,
                y: 120 + Math.random() * 140,
                vx: (Math.random() - 0.5) * 40,
                vy: -70 - Math.random() * 60,
                size: 12 + Math.random() * 14,
                color: RAINBOW[i % RAINBOW.length],
                kind: 'bubble',
                life: 2.2
              });
            }
          }
        }
      },
      onWorldTap() { return false; },
      update(dt, game) {
        const pot = this.getActor('teapotElephant');
        const pudding = this.getActor('puddingBell');
        const boat = this.getActor('parasolBoat');

        if (pot.state.pourTimer > 0) {
          pot.state.pourTimer -= dt;
          pot.state.tilt = U.lerp(pot.state.tilt, 0.36, Math.min(1, dt * 8));
        } else {
          pot.state.tilt = U.lerp(pot.state.tilt, 0, Math.min(1, dt * 6));
        }

        pudding.state.jiggle = Math.max(0, pudding.state.jiggle - dt * 1.4);
        pudding.state.ringWave = Math.max(0, pudding.state.ringWave - dt * 1.3);

        if (boat.riderId) {
          const rider = this.getActor(boat.riderId);
          if (rider && game.dragActor !== rider) {
            const targetX = boat.x;
            const targetY = game.side === 1 ? boat.y + 30 : boat.y + 42;
            rider.x = U.lerp(rider.x, targetX, Math.min(1, dt * 10));
            rider.y = U.lerp(rider.y, targetY, Math.min(1, dt * 10));
            rider.vx = 0;
            rider.vy = 0;
          }
        }
      },
      drawBackground(ctx, w, h, game) {
        const b = game.flipBlend;
        const topCol = U.lerpColor('#FFF1E4', '#16697A', b);
        const botCol = U.lerpColor('#FFD8C2', '#3CA8BC', b);
        const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
        grad.addColorStop(0, topCol);
        grad.addColorStop(1, botCol);
        ctx.fillStyle = grad;
        ctx.fillRect(-w / 2, -h / 2, w, h);

        // Soft pastel wallpaper stripes (Side A)
        if (b < 0.85) {
          ctx.save();
          ctx.globalAlpha = (1 - b) * 0.25;
          ctx.fillStyle = '#FFFFFF';
          for (let x = -w / 2; x < w / 2; x += 68) {
            ctx.fillRect(x, -h / 2, 24, h);
          }
          ctx.restore();
        }

        // Underwater shimmering bubbles (Side B)
        if (b > 0.1) {
          ctx.save();
          ctx.globalAlpha = U.smoothstep(0.1, 0.85, b) * 0.4;
          ctx.strokeStyle = '#D8F8FF';
          ctx.lineWidth = 2.5;
          for (let i = 0; i < 20; i++) {
            const bx = Math.sin(i * 9.1) * (w * 0.46);
            const by = ((h * 0.5 - ((game.time * (24 + (i % 4) * 8) + i * 70) % h)));
            ctx.beginPath();
            ctx.arc(bx, by, 5 + (i % 4) * 4, 0, PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }
      },
      drawWorldDecor(ctx, game) {
        const b = game.flipBlend;
        // Side A Cozy Tea-Table with scalloped lace trim (+y)
        ctx.save();
        ctx.fillStyle = U.lerpColor('#EBB98A', '#26788A', b);
        ctx.fillRect(-780, 232, 1560, 260);
        // Scalloped cream lace edge
        ctx.fillStyle = U.lerpColor('#FFF9F0', 'rgba(130, 230, 240, 0.35)', b);
        for (let x = -740; x <= 740; x += 48) {
          ctx.beginPath();
          ctx.arc(x, 240, 24, 0, PI);
          ctx.fill();
        }
        ctx.restore();

        // Side B Sandy Coral Seafloor (-y = bottom in Side B, fades cleanly in Side A!)
        if (b > 0.08) {
          ctx.save();
          ctx.globalAlpha = U.smoothstep(0.08, 0.72, b);
          ctx.fillStyle = '#F3B89F';
          ctx.beginPath();
          ctx.moveTo(-780, -480);
          ctx.lineTo(-780, -236);
          ctx.quadraticCurveTo(-240, -206, 120, -242);
          ctx.quadraticCurveTo(460, -214, 780, -238);
          ctx.lineTo(780, -480);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#E59F85';
          ctx.beginPath();
          ctx.moveTo(-780, -480);
          ctx.lineTo(-780, -268);
          ctx.quadraticCurveTo(-120, -244, 300, -272);
          ctx.quadraticCurveTo(560, -254, 780, -268);
          ctx.lineTo(780, -480);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    };
  }

  // =========================================================================
  // WORLD 3: SUNNY CIRCUS <-> COSMIC STAR-CAROUSEL
  // =========================================================================
  function createCircusWorld() {
    const actors = [
      // 1. POPCORN BUCKET (Side A) <-> MEGA-FLUFFY POPCORN PUPPY (Side B)
      makeActor({
        id: 'popcornPuppy',
        homeA: { x: -340, y: 205 },
        homeB: { x: -350, y: -190 },
        floatingA: false,
        floatingB: false,
        radius: 86,
        state: { pops: 0 },
        onTap(actor, world, game) {
          bounce(actor, 0.28);
          giggle(actor, 1.5);
          if (game.side === 0) {
            if (actor.state.pops < 3) {
              actor.state.pops += 1;
            }
            game.audio.pop(actor.state.pops);
            game.spawnBurst(actor.x, actor.y - 45, ['#FFF8DC', '#FFE082', '#FFFFFF'], 12, 'sparkle');
          } else {
            // Side B: Fluffy Popcorn Puppy does a super bouncy hop!
            actor.vy = 240;
            game.audio.tap(actor.state.pops + 1);
            game.spawnBurst(actor.x, actor.y, ['#FFF8DC', '#FFD166', '#FF9EBB'], 12, 'heart');
            if (actor.state.pops >= 3) {
              game.unlockMiracle(0, actor.x, actor.y);
            }
          }
        },
        onDropOn(actor, other, world, game) {
          if (game.side === 1 && other.id === 'rainbowSlide') {
            mountSlide(actor, other, game);
            return true;
          }
          return false;
        },
        getHint(actor, world, game) {
          if (!world.miracles[0]) {
            if (game.side === 0 && actor.state.pops < 3) return { icon: 'pop', offsetY: -120 };
            if (game.side === 0 && actor.state.pops >= 3) return { icon: 'flip', offsetY: -125 };
          }
          return null;
        },
        draw(ctx, actor, world, game) {
          const m = game.morph; // 0 = Popcorn Bucket, 1 = Fluffy Puppy in Striped Hat
          const time = game.time;
          const pops = actor.state.pops;
          const pupPop = U.smoothstep(0.42, 0.92, m);
          const puffScale = 0.72 + pops * 0.22;

          if (pops >= 3 && m > 0.5) {
            drawMagicHalo(ctx, 90, time, '#FFE082');
          }

          // Side B Cute Puppy Paws peeking out beneath the fluffy popcorn (-y = bottom in Side B!)
          if (pupPop > 0.05) {
            const pawY = -36 - pops * 12;
            ctx.fillStyle = '#FFF4D6';
            ctx.strokeStyle = '#C99A5B';
            ctx.lineWidth = 3;
            [-24, 24].forEach((px, i) => {
              const wag = Math.sin(time * 7 + i * PI) * 4;
              ctx.beginPath();
              ctx.ellipse(px, (pawY - 12 + wag) * pupPop, 12 * pupPop, 9 * pupPop, 0, 0, PI * 2);
              ctx.fill();
              ctx.stroke();
            });
          }

          // Fluffy Popcorn Cloud (seamless two-pass puff silhouette!)
          ctx.save();
          ctx.translate(0, -24 - pops * 5);
          ctx.scale(puffScale, puffScale);
          const puffs = [
            [-30, 8, 22], [30, 8, 22], [-18, -12, 24], [18, -12, 24], [0, -22, 26], [0, 4, 26]
          ];
          ctx.fillStyle = '#E6C27A';
          puffs.forEach(([px, py, pr]) => {
            ctx.beginPath();
            ctx.arc(px, py, pr + 3.5, 0, PI * 2);
            ctx.fill();
          });
          ctx.fillStyle = '#FFFBF0';
          puffs.forEach(([px, py, pr]) => {
            ctx.beginPath();
            ctx.arc(px, py, pr, 0, PI * 2);
            ctx.fill();
          });
          ctx.restore();

          // Red-and-White Striped Popcorn Bucket (+y = bottom in Side A -> STRIPED CIRCUS HAT in Side B!)
          ctx.save();
          ctx.fillStyle = '#FFFDF7';
          ctx.strokeStyle = '#C94545';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(-40, -6);
          ctx.lineTo(40, -6);
          ctx.lineTo(30, 56);
          ctx.lineTo(-30, 56);
          ctx.closePath();
          ctx.fill();
          ctx.save();
          ctx.clip();
          ctx.fillStyle = '#FF5D73';
          for (let sx = -42; sx <= 42; sx += 22) {
            ctx.fillRect(sx, -8, 11, 70);
          }
          ctx.restore();
          // Re-trace clean bucket outline before stroking
          ctx.beginPath();
          ctx.moveTo(-40, -6);
          ctx.lineTo(40, -6);
          ctx.lineTo(30, 56);
          ctx.lineTo(-30, 56);
          ctx.closePath();
          ctx.stroke();
          ctx.restore();

          // Side B Puppy Ears & Giggling Face inside the fluffy popcorn!
          if (pupPop > 0.05) {
            ctx.save();
            ctx.translate(0, -26 - pops * 6);
            ctx.rotate(PI);
            ctx.globalAlpha *= pupPop;
            // Floppy fluffy ears
            ctx.fillStyle = '#FFE8B6';
            ctx.strokeStyle = '#C99A5B';
            ctx.lineWidth = 3;
            const earBob = Math.sin(time * 6) * 0.12;
            ctx.save();
            ctx.rotate(-0.2 + earBob);
            ctx.beginPath();
            ctx.ellipse(-34 - pops * 4, 4, 14, 22, 0.25, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
            ctx.save();
            ctx.rotate(0.2 - earBob);
            ctx.beginPath();
            ctx.ellipse(34 + pops * 4, 4, 14, 22, -0.25, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();

            U.drawCuteFace(ctx, {
              x: 0,
              y: 2,
              scale: 0.9,
              mood: pops >= 3 ? 'giggle' : getFaceMood(actor, game),
              blink: isBlinking(actor, time),
              eyeColor: '#5B3D2E'
            });
            ctx.restore();
          }
        }
      }),

      // 2. CIRCUS DRUM (Side A) <-> MAGICIAN'S TOP HAT + BUNNY (Side B)
      makeActor({
        id: 'drumHat',
        homeA: { x: -40, y: 215 },
        homeB: { x: 170, y: -200 },
        floatingA: false,
        floatingB: false,
        radius: 86,
        state: { bunnyOut: false, bunnyBounce: 0 },
        onTap(actor, world, game) {
          bounce(actor, 0.3);
          giggle(actor, 1.4);
          if (game.side === 0) {
            game.audio.drum();
            actor.state.bunnyBounce = 1.6;
            game.spawnBurst(actor.x, actor.y - 36, ['#FFD166', '#FF6B6B', '#72EFDD'], 12, 'note');
            if (actor.state.bunnyOut) {
              game.unlockMiracle(1, actor.x, actor.y);
            }
          } else {
            // Side B: POOF! Pull a giggling White Star-Bunny from the Top Hat!
            actor.state.bunnyOut = true;
            actor.state.bunnyBounce = 1.8;
            game.audio.poof();
            game.spawnBurst(actor.x, actor.y + 42, ['#FFFFFF', '#FFD166', '#D5B8FF'], 18, 'star');
          }
        },
        onDropOn(actor, other, world, game) {
          if (game.side === 1 && actor.state.bunnyOut && other.id === 'rainbowSlide') {
            mountSlide(actor, other, game);
            return true;
          }
          return false;
        },
        getHint(actor, world, game) {
          if (!world.miracles[1]) {
            if (game.side === 1 && !actor.state.bunnyOut) return { icon: 'bunny', offsetY: 98 };
            if (game.side === 1 && actor.state.bunnyOut) return { icon: 'flip', offsetY: 112 };
          }
          return null;
        },
        draw(ctx, actor, world, game) {
          const m = game.morph; // 0 = Circus Drum, 1 = Magician's Top Hat
          const time = game.time;
          const hatPop = U.smoothstep(0.4, 0.92, m);

          if (actor.state.bunnyOut) {
            drawMagicHalo(ctx, 84, time, '#D5B8FF');
          }

          // White Star-Bunny!
          // In Side A: bouncing joyfully on TOP of the Drum (-y)!
          // In Side B: popping joyfully OUT of the Top Hat (+y)!
          if (actor.state.bunnyOut) {
            const hop = Math.abs(Math.sin(time * (4.5 + actor.state.bunnyBounce * 2))) * (22 + actor.state.bunnyBounce * 12);
            ctx.save();
            if (m < 0.5) {
              ctx.translate(0, -56 - hop);
            } else {
              ctx.translate(0, 56 + hop);
              ctx.rotate(PI);
            }
            // Bunny ears
            ctx.fillStyle = '#FFFFFF';
            ctx.strokeStyle = '#7E6BA6';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(-10, -26, 7.5, 18, -0.18, 0, PI * 2);
            ctx.ellipse(10, -26, 7.5, 18, 0.18, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#FFB3C6';
            ctx.beginPath();
            ctx.ellipse(-10, -26, 3.8, 11, -0.18, 0, PI * 2);
            ctx.ellipse(10, -26, 3.8, 11, 0.18, 0, PI * 2);
            ctx.fill();
            // Bunny round body/head
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(0, 0, 22, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
            U.drawCuteFace(ctx, {
              x: 0,
              y: 2,
              scale: 0.72,
              mood: 'giggle',
              blink: isBlinking(actor, time),
              eyeColor: '#5B4B7A'
            });
            ctx.restore();
          }

          // Wide Golden Drum Bottom Rim (+y) -> Wide Magician's Hat Brim (at top of hat opening in Side B!)
          ctx.fillStyle = U.lerpColor('#FFD166', '#3A315E', m);
          ctx.strokeStyle = U.lerpColor('#C98A26', '#FFD166', m);
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.ellipse(0, 32, 66, 14, 0, 0, PI * 2);
          ctx.fill();
          ctx.stroke();

          // Drum Cylinder Body <-> Top Hat Crown!
          ctx.fillStyle = U.lerpColor('#FF5D73', '#493D7A', m);
          ctx.strokeStyle = U.lerpColor('#B8334A', '#29214D', m);
          ctx.lineWidth = 3.8;
          ctx.beginPath();
          ctx.roundRect(-46, -28, 92, 60, 10);
          ctx.fill();
          ctx.stroke();

          // Zigzag circus drum cords (Side A) <-> Golden Magician Ribbon Band (Side B)
          if (m < 0.6) {
            ctx.save();
            ctx.globalAlpha *= U.clamp(1 - m * 1.7, 0, 1);
            ctx.strokeStyle = '#FFD166';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(-42, -20);
            ctx.lineTo(-22, 22);
            ctx.lineTo(0, -20);
            ctx.lineTo(22, 22);
            ctx.lineTo(42, -20);
            ctx.stroke();
            ctx.restore();
          }
          if (hatPop > 0.05) {
            ctx.save();
            ctx.globalAlpha *= hatPop;
            ctx.fillStyle = '#FF758F';
            ctx.fillRect(-45, 10, 90, 14);
            ctx.fillStyle = '#FFD166';
            U.drawStar(ctx, 0, 17, 10, 4.5, 5);
            ctx.fill();
            ctx.restore();
          }

          // Top Drumhead (-y in Side A -> flat base of Top Hat resting on Side-B floor!)
          ctx.fillStyle = U.lerpColor('#FFFDF5', '#3A315E', m);
          ctx.strokeStyle = U.lerpColor('#C98A26', '#29214D', m);
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.ellipse(0, -28, 46, 11, 0, 0, PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }),

      // 3. RAINBOW XYLOPHONE ARCH (Side A Sky) <-> RAINBOW HAMMOCK-SLIDE (Side B Ground)
      makeActor({
        id: 'rainbowSlide',
        homeA: { x: -40, y: -165 },
        homeB: { x: -90, y: -200 },
        floatingA: true,
        floatingB: false,
        draggable: false,
        radius: 120,
        state: { noteIdx: 0, slideT: 0, lastNoteBin: -1, flashBand: -1, flashTimer: 0 },
        onTap(actor, world, game) {
          bounce(actor, 0.16);
          if (game.side === 0) {
            // Play musical xylophone note!
            game.audio.xylophone(actor.state.noteIdx);
            actor.state.flashBand = actor.state.noteIdx % RAINBOW.length;
            actor.state.flashTimer = 0.45;
            actor.state.noteIdx = (actor.state.noteIdx + 1) % 8;
            game.spawnBurst(actor.x + (Math.random() - 0.5) * 140, actor.y - 20, RAINBOW, 10, 'note');
          } else {
            // Side B: Invite Popcorn-Puppy (or Bunny) onto the Rainbow Hammock-Slide!
            if (!actor.riderId) {
              const puppy = world.getActor('popcornPuppy');
              if (puppy) mountSlide(puppy, actor, game);
            } else {
              game.audio.xylophone(actor.state.noteIdx++);
              game.spawnBurst(actor.x, actor.y, RAINBOW, 12, 'star');
            }
          }
        },
        getHint(actor, world, game) {
          if (!world.miracles[3] && game.side === 1 && !actor.riderId) {
            return { icon: 'ride', offsetY: 96 };
          }
          return null;
        },
        draw(ctx, actor, world, game) {
          const time = game.time;

          if (actor.riderId) {
            drawMagicHalo(ctx, 115, time, '#FFD166');
          }

          // 6 Vibrant Rainbow Bands arching toward -y (Arch in Side A, Smiling Hammock-Slide in Side B!)
          for (let i = 0; i < RAINBOW.length; i++) {
            const r = 112 - i * 11;
            const glowing = actor.state.flashBand === i && actor.state.flashTimer > 0;
            ctx.strokeStyle = glowing ? '#FFFFFF' : RAINBOW[i];
            ctx.lineWidth = glowing ? 14 : 11;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(0, 44, r, PI * 1.12, PI * 1.88, false);
            ctx.stroke();
          }

          // Cute little fluffy cloud cushions on both ends (seamless two-pass!)
          [-96, 96].forEach(cx => {
            const cPuffs = [[cx, 12, 20], [cx - 13, 16, 15], [cx + 13, 16, 15]];
            ctx.fillStyle = '#D5C8EB';
            cPuffs.forEach(([px, py, pr]) => {
              ctx.beginPath();
              ctx.arc(px, py, pr + 3, 0, PI * 2);
              ctx.fill();
            });
            ctx.fillStyle = '#FFFFFF';
            cPuffs.forEach(([px, py, pr]) => {
              ctx.beginPath();
              ctx.arc(px, py, pr, 0, PI * 2);
              ctx.fill();
            });
          });
        }
      }),

      // 4. CIRCUS TENT (Side A) <-> GIANT SPINNING TOP (Side B)
      makeActor({
        id: 'tentTop',
        homeA: { x: 295, y: 205 },
        homeB: { x: -160, y: 105 },
        floatingA: false,
        floatingB: true,
        radius: 86,
        state: { spinPower: 0, spinAngle: 0 },
        onTap(actor, world, game) {
          bounce(actor, 0.25);
          giggle(actor, 1.4);
          if (game.side === 0) {
            game.audio.tap(5);
            game.spawnBurst(actor.x, actor.y - 55, RAINBOW, 14, 'star');
            if (actor.state.spinPower >= 3) {
              game.unlockMiracle(2, actor.x, actor.y);
            }
          } else {
            // Side B: Spin the giant Cosmic Top faster and faster!
            actor.state.spinPower = Math.min(3, actor.state.spinPower + 1);
            game.audio.spin();
            game.spawnBurst(actor.x, actor.y, ['#FFD166', '#72EFDD', '#FF9EBB'], 16, 'sparkle');
          }
        },
        getHint(actor, world, game) {
          if (!world.miracles[2]) {
            if (game.side === 1 && actor.state.spinPower < 3) return { icon: 'spin', offsetY: 98 };
            if (game.side === 1 && actor.state.spinPower >= 3) return { icon: 'flip', offsetY: 98 };
          }
          return null;
        },
        draw(ctx, actor, world, game) {
          const m = game.morph; // 0 = Circus Tent, 1 = Spinning Top
          const time = game.time;
          const topPop = U.smoothstep(0.4, 0.92, m);
          const lit = actor.state.spinPower >= 3;

          if (lit) {
            drawMagicHalo(ctx, 88, time, '#FFD166');
          }

          // Spinning motion rings in Side B!
          if (topPop > 0.2 && actor.state.spinPower > 0) {
            ctx.save();
            ctx.globalAlpha *= topPop * 0.65;
            ctx.strokeStyle = '#FFD166';
            ctx.lineWidth = 3.5;
            const ringR = 54 + Math.sin(time * 12) * 8;
            ctx.beginPath();
            ctx.ellipse(0, 12, ringR, 14, 0, 0, PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Pointy Spire / Spinning Top Tip (pointing toward -y = UP in Side A, balancing tip DOWN in Side B!)
          ctx.fillStyle = '#FFD166';
          ctx.strokeStyle = '#C98A26';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(-10, -48);
          ctx.lineTo(10, -48);
          ctx.lineTo(0, -78);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Pennant Flag (Side A only)
          if (m < 0.6) {
            ctx.save();
            ctx.globalAlpha *= U.clamp(1 - m * 1.7, 0, 1);
            ctx.fillStyle = '#56CFE1';
            ctx.beginPath();
            ctx.moveTo(0, -76);
            ctx.lineTo(28, -68 + Math.sin(time * 6) * 3);
            ctx.lineTo(0, -60);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          // Striped Cone Canopy (Tent roof <-> Spinning Top body!)
          const stripeShift = Math.sin(actor.state.spinAngle) * 14 * topPop;
          ctx.save();
          ctx.fillStyle = '#FFF8EB';
          ctx.strokeStyle = '#C94545';
          ctx.lineWidth = 3.8;
          ctx.beginPath();
          ctx.moveTo(0, -52);
          ctx.lineTo(66, 26);
          ctx.quadraticCurveTo(0, 44, -66, 26);
          ctx.closePath();
          ctx.fill();

          ctx.save();
          ctx.clip();
          ctx.fillStyle = '#FF5D73';
          for (let i = -3; i <= 3; i++) {
            const x1 = i * 32 + stripeShift;
            ctx.beginPath();
            ctx.moveTo(0, -54);
            ctx.lineTo(x1 + 16, 48);
            ctx.lineTo(x1, 48);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
          // Re-trace clean tent outline before stroking (no stray stripe lines!)
          ctx.beginPath();
          ctx.moveTo(0, -52);
          ctx.lineTo(66, 26);
          ctx.quadraticCurveTo(0, 44, -66, 26);
          ctx.closePath();
          ctx.stroke();

          // Circus Tent Entrance Curtain (Side A)
          if (m < 0.65) {
            ctx.save();
            ctx.globalAlpha *= U.clamp(1 - m * 1.6, 0, 1);
            ctx.fillStyle = lit ? '#FFE599' : '#4A3F78';
            ctx.beginPath();
            ctx.arc(0, 34, 22, PI, 0);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          // Illuminated glowing fairy-lights rim when powered up!
          if (lit) {
            for (let i = -2; i <= 2; i++) {
              const bx = i * 24;
              const by = 22 + (1 - Math.abs(i) / 3) * 8;
              ctx.fillStyle = RAINBOW[(i + 2 + Math.floor(time * 5)) % RAINBOW.length];
              ctx.beginPath();
              ctx.arc(bx, by, 6.5, 0, PI * 2);
              ctx.fill();
            }
          }

          // Spinning Top handle knob (at +y = top of spinning top in Side B!)
          if (topPop > 0.05) {
            ctx.fillStyle = '#FFD166';
            ctx.strokeStyle = '#C98A26';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.roundRect(-10, 32, 20, 24 * topPop, 8);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }
      }),

      // 5. SMILING SUN (Side A Sky) <-> GROOVY DANCING SUNFLOWER (Side B Ground)
      makeActor({
        id: 'sunSunflower',
        homeA: { x: 310, y: -175 },
        homeB: { x: -340, y: 120 },
        floatingA: true,
        floatingB: false,
        radius: 82,
        state: { bloomLevel: 0 },
        onTap(actor, world, game) {
          bounce(actor, 0.28);
          giggle(actor, 1.6);
          if (game.side === 0) {
            game.audio.tap(7);
            game.spawnBurst(actor.x, actor.y, actor.state.bloomLevel >= 3 ? RAINBOW : ['#FFD166', '#FFA94D'], 14, 'sparkle');
            if (actor.state.bloomLevel >= 3) {
              game.unlockMiracle(4, actor.x, actor.y);
            }
          } else {
            // Side B: Tickle the Groovy Sunflower to bloom sparkling star-petals!
            actor.state.bloomLevel = Math.min(3, actor.state.bloomLevel + 1);
            game.audio.scoop(actor.state.bloomLevel + 1);
            game.spawnBurst(actor.x, actor.y, RAINBOW, 14, 'star');
          }
        },
        getHint(actor, world, game) {
          if (!world.miracles[4]) {
            if (game.side === 1 && actor.state.bloomLevel < 3) return { icon: 'clover', offsetY: 98 };
            if (game.side === 1 && actor.state.bloomLevel >= 3) return { icon: 'flip', offsetY: 98 };
          }
          return null;
        },
        draw(ctx, actor, world, game) {
          const m = game.morph; // 0 = Sun, 1 = Groovy Sunflower
          const time = game.time;
          const flowerPop = U.smoothstep(0.4, 0.92, m);
          const superBloom = actor.state.bloomLevel >= 3;

          if (superBloom) {
            drawMagicHalo(ctx, 92, time, '#FFD166');
          }

          // Side B Sunflower Stem & Leaves (pointing toward -y = down to Side B ground!)
          if (flowerPop > 0.05) {
            const groove = Math.sin(time * 5.2) * 10;
            ctx.strokeStyle = '#57B875';
            ctx.lineWidth = 9;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(0, -34);
            ctx.quadraticCurveTo(groove, -64 * flowerPop, 0, -96 * flowerPop);
            ctx.stroke();

            ctx.fillStyle = '#74D68E';
            ctx.strokeStyle = '#388E56';
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.ellipse(-22, -66 * flowerPop, 20 * flowerPop, 10 * flowerPop, 0.4, 0, PI * 2);
            ctx.ellipse(22, -66 * flowerPop, 20 * flowerPop, 10 * flowerPop, -0.4, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
          }

          // Rotating Sun Rays <-> Sunflower Petals!
          const numPetals = 12;
          ctx.save();
          ctx.rotate(time * (superBloom ? 1.4 : 0.45));
          for (let i = 0; i < numPetals; i++) {
            ctx.save();
            ctx.rotate((i * PI * 2) / numPetals);
            ctx.fillStyle = superBloom ? RAINBOW[i % RAINBOW.length] : (i % 2 === 0 ? '#FFD166' : '#FFB703');
            ctx.strokeStyle = '#E08E26';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.ellipse(0, -48 - actor.state.bloomLevel * 2.5, 11 + flowerPop * 3, 20 + actor.state.bloomLevel * 2, 0, 0, PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
          ctx.restore();

          // Sun Center <-> Sunflower Center
          ctx.fillStyle = U.lerpColor('#FFE066', '#8C5230', m);
          ctx.strokeStyle = U.lerpColor('#F4A261', '#5C331A', m);
          ctx.lineWidth = 3.8;
          ctx.beginPath();
          ctx.arc(0, 0, 36, 0, PI * 2);
          ctx.fill();
          ctx.stroke();

          // Face (Sun smiles in A; Sunflower wears groovy sunglasses in B!)
          ctx.save();
          if (m > 0.5) ctx.rotate(PI);
          U.drawCuteFace(ctx, {
            x: 0,
            y: 2,
            scale: 0.92,
            mood: m > 0.5 ? 'cool' : getFaceMood(actor, game),
            blink: isBlinking(actor, time),
            eyeColor: m > 0.5 ? '#FFF3B0' : '#7A421D'
          });
          ctx.restore();
        }
      })
    ];

    // Keep Sunflower anchored at Side B ground!
    actors[4].homeB = { x: 370, y: -155 };

    function mountSlide(rider, slide, game) {
      if (slide.riderId && slide.riderId !== rider.id) {
        const prev = game.currentWorld.getActor(slide.riderId);
        if (prev) prev.ridingId = null;
      }
      slide.riderId = rider.id;
      rider.ridingId = slide.id;
      slide.state.slideT = 0;
      bounce(rider, 0.28);
      giggle(rider, 2.2);
      game.audio.hopIn();
      game.unlockMiracle(3, slide.x, slide.y);
      game.spawnBurst(slide.x, slide.y, RAINBOW, 16, 'note');
    }

    return {
      id: 'circus',
      actors,
      extras: {},
      miracles: [false, false, false, false, false],
      getActor(id) { return this.actors.find(a => a.id === id); },
      onFlipComplete(side, game) {
        const puppy = this.getActor('popcornPuppy');
        const drum = this.getActor('drumHat');
        const tent = this.getActor('tentTop');
        const sun = this.getActor('sunSunflower');

        if (side === 1) {
          if (puppy.state.pops >= 3) game.unlockMiracle(0, puppy.x, puppy.y);
        } else {
          if (drum.state.bunnyOut) {
            drum.state.bunnyBounce = 2.0;
            game.unlockMiracle(1, drum.x, drum.y);
          }
          if (tent.state.spinPower >= 3) {
            game.unlockMiracle(2, tent.x, tent.y);
            game.spawnBurst(tent.x, tent.y - 60, RAINBOW, 22, 'star');
          }
          if (sun.state.bloomLevel >= 3) {
            game.unlockMiracle(4, sun.x, sun.y);
          }
        }
      },
      onWorldTap() { return false; },
      update(dt, game) {
        const drum = this.getActor('drumHat');
        const tent = this.getActor('tentTop');
        const slide = this.getActor('rainbowSlide');

        drum.state.bunnyBounce = Math.max(0, drum.state.bunnyBounce - dt * 0.9);
        tent.state.spinAngle += dt * (1.2 + tent.state.spinPower * 5.2);
        slide.state.flashTimer = Math.max(0, slide.state.flashTimer - dt);

        // Rider zooms joyfully back and forth along the Rainbow Hammock-Slide in Side B!
        if (slide.riderId) {
          const rider = this.getActor(slide.riderId);
          if (rider && game.dragActor !== rider) {
            if (game.side === 1) {
              slide.state.slideT += dt * 2.3;
              const s = Math.sin(slide.state.slideT); // -1 to +1
              const angle = PI * 1.5 + s * 0.85;
              const targetX = slide.x + Math.cos(angle) * 84;
              const targetY = slide.y + 44 + Math.sin(angle) * 84 + 28;
              rider.x = U.lerp(rider.x, targetX, Math.min(1, dt * 12));
              rider.y = U.lerp(rider.y, targetY, Math.min(1, dt * 12));
              rider.vx = 0;
              rider.vy = 0;
              const bin = Math.floor((s + 1) * 3.5);
              if (bin !== slide.state.lastNoteBin) {
                slide.state.lastNoteBin = bin;
                slide.state.flashBand = bin % RAINBOW.length;
                slide.state.flashTimer = 0.25;
                game.audio.xylophone(bin);
              }
            } else {
              // In Side A, rider sits happily on top of the Rainbow Bridge!
              rider.x = U.lerp(rider.x, slide.x, Math.min(1, dt * 8));
              rider.y = U.lerp(rider.y, slide.y - 78, Math.min(1, dt * 8));
              rider.vx = 0;
              rider.vy = 0;
            }
          }
        }
      },
      drawBackground(ctx, w, h, game) {
        const b = game.flipBlend;
        const topCol = U.lerpColor('#FFF5D9', '#191D45', b);
        const botCol = U.lerpColor('#FFE4B8', '#342B66', b);
        const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
        grad.addColorStop(0, topCol);
        grad.addColorStop(1, botCol);
        ctx.fillStyle = grad;
        ctx.fillRect(-w / 2, -h / 2, w, h);

        // Warm sunburst circus rays (Side A)
        if (b < 0.85) {
          ctx.save();
          ctx.globalAlpha = (1 - b) * 0.2;
          ctx.fillStyle = '#FFD166';
          for (let i = 0; i < 12; i++) {
            ctx.save();
            ctx.rotate((i * PI) / 6 + game.time * 0.04);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(-45, -w);
            ctx.lineTo(45, -w);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
          ctx.restore();
        }

        // Starry cosmic carousel twinkles (Side B)
        if (b > 0.1) {
          ctx.save();
          ctx.globalAlpha = U.smoothstep(0.1, 0.85, b);
          for (let i = 0; i < 40; i++) {
            const sx = Math.sin(i * 15.3) * (w * 0.48);
            const sy = Math.cos(i * 9.7) * (h * 0.44);
            const tw = 0.35 + 0.65 * Math.abs(Math.sin(game.time * (1.8 + (i % 4) * 0.5) + i));
            U.drawSparkle(ctx, sx, sy, 3.5 + (i % 3) * 2.4, RAINBOW[i % RAINBOW.length], tw);
          }
          ctx.restore();
        }
      },
      drawWorldDecor(ctx, game) {
        const b = game.flipBlend;
        // Side A Circus Ring Floor (+y)
        ctx.save();
        ctx.fillStyle = U.lerpColor('#F7C88B', '#2B2959', b);
        ctx.beginPath();
        ctx.ellipse(0, 355, 860, 145, 0, 0, PI * 2);
        ctx.fill();
        ctx.strokeStyle = U.lerpColor('#FF6B6B', '#FFD166', b);
        ctx.lineWidth = 8;
        ctx.stroke();
        ctx.restore();

        // Side B Cosmic Carousel Floor (-y = bottom in Side B, fades cleanly in Side A!)
        if (b > 0.08) {
          ctx.save();
          ctx.globalAlpha = U.smoothstep(0.08, 0.72, b);
          ctx.fillStyle = '#3F3A7B';
          ctx.beginPath();
          ctx.ellipse(0, -355, 860, 145, 0, 0, PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 209, 102, 0.72)';
          ctx.lineWidth = 5;
          ctx.setLineDash([14, 14]);
          ctx.stroke();
          ctx.restore();
        }
      }
    };
  }

  global.Worlds = {
    createAll() {
      return [createMeadowWorld(), createTeatimeWorld(), createCircusWorld()];
    },
    createByIndex(idx) {
      if (idx === 1) return createTeatimeWorld();
      if (idx === 2) return createCircusWorld();
      return createMeadowWorld();
    }
  };
})(window);

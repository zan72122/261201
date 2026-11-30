(function (global) {
  'use strict';

  const ED = (global.EggDragon = global.EggDragon || {});
  const U = ED.Utils;

  class Dragon {
    constructor(options) {
      this.id = 'drg_' + Math.random().toString(36).slice(2, 9);
      this.isGuardian = !!options.isGuardian;
      this.dna = options.dna;
      this.x = options.x;
      this.y = options.y;
      this.homeX = options.x;
      this.homeY = options.y;
      this.targetX = options.x;
      this.targetY = options.y;
      this.scale = options.scale || (this.isGuardian ? 1.18 : 0.62);
      this.facing = options.facing !== undefined ? options.facing : -1; // -1 = faces left (toward nest)

      // Animation & emotion state
      this.emotion = 'happy'; // 'happy' | 'joy' | 'purr' | 'pout' | 'shy' | 'curious' | 'proud' | 'sleepy'
      this.emotionTimer = 0;
      this.blinkTimer = 1.5 + Math.random() * 3.5;
      this.blinkProgress = 0;
      this.breathPhase = Math.random() * Math.PI * 2;
      this.wingSpread = this.isGuardian ? 0.55 : 0.35;
      this.wingTarget = this.wingSpread;
      this.hopY = 0;
      this.hopVy = 0;
      this.headTilt = 0;
      this.headTiltTarget = 0;
      this.gazeX = 0;
      this.gazeY = 0;
      this.tailWag = 0;
      this.blushExtra = 0;
      this.isCarried = false;
      this.isNapping = false;
      this.petAccum = 0;
      this.breathCooldown = 0;
      this.birthPop = this.isGuardian ? 1 : 0;

      // Autonomous AI for babies (and gentle idle shifts for guardian)
      this.aiState = this.isGuardian ? 'watch' : 'celebrate';
      this.aiTimer = this.isGuardian ? 3.5 : 2.2;
      this.partnerDragon = null;
      this.cuddleEgg = null;
      this.ambientSparkleTimer = Math.random() * 0.6;
    }

    setEmotion(emotion, duration) {
      this.emotion = emotion;
      this.emotionTimer = duration || 3.2;
      if (emotion === 'joy' || emotion === 'proud') {
        this.wingTarget = 1.28;
        this.blushExtra = 1.0;
        this.headTiltTarget = -0.1;
        this.isNapping = false;
      } else if (emotion === 'surprised') {
        this.wingTarget = 1.22;
        this.headTiltTarget = -0.14;
        this.isNapping = false;
      } else if (emotion === 'pout') {
        this.wingTarget = 0.15;
        this.headTiltTarget = 0.16;
        this.isNapping = false;
      } else if (emotion === 'shy' || emotion === 'worried') {
        this.wingTarget = 0.22;
        this.headTiltTarget = -0.12;
        this.isNapping = false;
      } else if (emotion === 'curious') {
        this.headTiltTarget = 0.22;
        this.wingTarget = 0.65;
        this.isNapping = false;
      } else if (emotion === 'purr') {
        this.wingTarget = 0.72;
        this.blushExtra = 1.0;
        this.isNapping = false;
      } else if (emotion === 'sleepy') {
        this.wingTarget = 0.12;
        this.isNapping = true;
      }
    }

    hitTest(wx, wy, margin) {
      const r = (this.isGuardian ? 105 : 60) * (this.scale / (this.isGuardian ? 1.56 : 0.68)) + (margin || 14);
      const dx = wx - this.x;
      const dy = wy - (this.y - 56 * this.scale - this.hopY);
      return dx * dx + dy * dy <= r * r;
    }

    onTap(world) {
      this.isNapping = false;
      this.aiState = this.isGuardian ? 'watch' : 'idle';
      this.aiTimer = 2.6;

      if (this.emotion === 'pout' || this.emotion === 'shy') {
        // Cheering up a pouty/shy dragon!
        this.setEmotion('joy', 3.5);
        this.hopVy = -260;
        ED.Audio.playDragonVoice('joy', this.dna.voicePitch);
      } else if (this.isGuardian) {
        this.setEmotion('proud', 3.4);
        this.hopVy = -140;
        ED.Audio.playDragonVoice('proud', 0.9);
      } else {
        this.setEmotion('joy', 3.2);
        this.hopVy = -290;
        ED.Audio.playDragonVoice('joy', this.dna.voicePitch);
      }

      this.emitBreath(world);
    }

    onPet(world, speed) {
      this.isNapping = false;
      this.petAccum += 0.15 + Math.min(0.25, speed * 0.01);
      this.setEmotion('purr', 2.4);
      this.tailWag = Math.min(1.6, this.tailWag + 0.35);
      ED.Audio.playDragonVoice('purr', this.isGuardian ? 0.85 : this.dna.voicePitch);

      if (world && Math.random() < 0.45) {
        world.spawnSparkle(
          this.x + U.randRange(-44, 44) * this.scale,
          this.y - 52 * this.scale + U.randRange(-25, 18),
          this.dna.palette.sparkle,
          U.randRange(4.5, 9)
        );
      }

      // Petting the guardian makes her radiate warm golden stardust to nearby eggs!
      if (this.isGuardian && this.petAccum > 1.2 && world) {
        this.petAccum = 0;
        this.emitBreath(world);
        if (world.warmAllEggsSlightly) {
          world.warmAllEggsSlightly(0.025);
        }
      }
    }

    emitBreath(world) {
      if (!world || this.breathCooldown > 0) return;
      this.breathCooldown = 0.55;
      const mouthX = this.x + this.facing * 56 * this.scale;
      const mouthY = this.y - 82 * this.scale - this.hopY;
      const dirX = this.facing;
      const type = this.isGuardian ? 'sparkles' : this.dna.breathType;

      ED.Audio.playBreath(type);
      world.spawnDragonBreath(mouthX, mouthY, dirX, type, this.dna.palette);
    }

    update(dt, time, world) {
      this.breathPhase += dt * (this.isNapping ? 1.4 : 2.6);
      if (this.birthPop < 1) {
        this.birthPop = Math.min(1, this.birthPop + dt * 2.4);
      }
      if (this.breathCooldown > 0) this.breathCooldown -= dt;
      this.tailWag = Math.max(0, this.tailWag - dt * 1.1);
      this.blushExtra = Math.max(0, this.blushExtra - dt * 0.45);

      // Natural blinking
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        this.blinkTimer = 2.4 + Math.random() * 4.2;
        this.blinkProgress = 1.0;
      }
      if (this.blinkProgress > 0) {
        this.blinkProgress = Math.max(0, this.blinkProgress - dt * 5.8);
      }

      // Emotion timer return to gentle happy baseline
      if (this.emotionTimer > 0) {
        this.emotionTimer -= dt;
        if (this.emotionTimer <= 0 && !this.isNapping) {
          this.emotion = 'happy';
          this.headTiltTarget = 0;
          this.wingTarget = this.isGuardian ? 0.55 + Math.min(0.42, (world ? world.babies.length * 0.08 : 0)) : 0.35;
        }
      }

      // Wing & head springs
      this.wingSpread = U.lerp(this.wingSpread, this.wingTarget, dt * 4.5);
      this.headTilt = U.lerp(this.headTilt, this.headTiltTarget, dt * 4.2);

      // Hop physics
      if (this.hopY > 0 || this.hopVy !== 0) {
        this.hopVy += 880 * dt;
        this.hopY -= this.hopVy * dt;
        if (this.hopY <= 0) {
          this.hopY = 0;
          this.hopVy = 0;
        }
      }

      // Gaze tracking toward pointer or interesting active object
      if (world) {
        let lookX = world.lookFocusX || 620;
        let lookY = world.lookFocusY || 460;
        const dx = lookX - this.x;
        const dy = lookY - (this.y - 60 * this.scale);
        const len = Math.sqrt(dx * dx + dy * dy) + 1;
        this.gazeX = U.lerp(this.gazeX, U.clamp((dx / len) * 4.5, -4.5, 4.5), dt * 4);
        this.gazeY = U.lerp(this.gazeY, U.clamp((dy / len) * 3.5, -3.5, 3.5), dt * 4);
      }

      // Guardian gentle ambient sparkles (matches m05.jpg dense stardust halo!)
      if (this.isGuardian && world) {
        this.ambientSparkleTimer -= dt;
        if (this.ambientSparkleTimer <= 0) {
          this.ambientSparkleTimer = 0.09 + Math.random() * 0.14;
          world.spawnSparkle(
            this.x + U.randRange(-145, 160),
            this.y - 105 + U.randRange(-135, 90),
            Math.random() < 0.58 ? '#ffd4e6' : '#fff5cf',
            U.randRange(3.2, 11.5)
          );
        }
        // Guardian spreads wings wider proudly as family grows!
        if (this.emotion === 'happy') {
          const familyPride = Math.min(0.4, (world.babies ? world.babies.length : 0) * 0.065);
          this.wingTarget = 0.55 + familyPride + Math.sin(time * 1.1) * 0.06;
        }
      }

      // Baby Dragon autonomous AI
      if (!this.isGuardian && !this.isCarried && world) {
        this._updateBabyAI(dt, time, world);
      }
    }

    _updateBabyAI(dt, time, world) {
      this.aiTimer -= dt;

      // Move toward target smoothly with little cute waddle hops
      const dx = this.targetX - this.x;
      const dy = this.targetY - this.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > 6) {
        const speed = this.aiState === 'play_butterfly' ? 115 : 74;
        const step = Math.min(d, speed * dt);
        this.x += (dx / d) * step;
        this.y += (dy / d) * step;
        if (Math.abs(dx) > 4) {
          this.facing = dx >= 0 ? 1 : -1;
        }
        if (this.hopY <= 0 && Math.random() < dt * 4.5) {
          this.hopVy = -115;
        }
      } else if (this.aiState === 'nuzzle' && this.partnerDragon) {
        // Nose-boop!
        const p = this.partnerDragon;
        this.facing = p.x >= this.x ? 1 : -1;
        p.facing = -this.facing;
        this.setEmotion('joy', 2.8);
        p.setEmotion('joy', 2.8);
        this.hopVy = -170;
        p.hopVy = -170;
        ED.Audio.playDragonVoice('joy', this.dna.voicePitch);
        // Spawn cute little sparkles/hearts between noses!
        const mx = (this.x + p.x) * 0.5;
        const my = Math.min(this.y, p.y) - 42;
        for (let i = 0; i < 6; i++) {
          world.spawnSparkle(mx + U.randRange(-22, 22), my + U.randRange(-22, 12), '#ffb8d0', U.randRange(5, 9));
        }
        this.partnerDragon = null;
        this.aiState = 'idle';
        this.aiTimer = 3.5;
      } else if (this.aiState === 'cuddle_egg' && this.cuddleEgg) {
        if (this.cuddleEgg.state === 'incubating') {
          this.cuddleEgg.cuddleBoost = 1.0;
          this.facing = this.cuddleEgg.x >= this.x ? 1 : -1;
          if (Math.random() < dt * 0.65) {
            world.spawnSparkle(
              this.cuddleEgg.x + U.randRange(-35, 35),
              this.cuddleEgg.y + U.randRange(-35, 20),
              this.dna.palette.sparkle,
              U.randRange(4, 7)
            );
          }
        }
      }

      if (this.aiTimer <= 0) {
        this._pickNextBabyActivity(world);
      }
    }

    _pickNextBabyActivity(world) {
      this.isNapping = false;
      this.partnerDragon = null;
      this.cuddleEgg = null;
      const r = Math.random();

      // 1. Nuzzle another baby dragon if one exists!
      const others = world.babies.filter((b) => b !== this && !b.isCarried);
      if (others.length > 0 && r < 0.24) {
        const buddy = U.pick(others);
        this.aiState = 'nuzzle';
        this.partnerDragon = buddy;
        const side = this.x < buddy.x ? -1 : 1;
        this.targetX = U.clamp(buddy.x + side * 66, 120, 1320);
        this.targetY = U.clamp(buddy.y + U.randRange(-12, 12), 540, 860);
        this.aiTimer = 5.5;
        this.setEmotion('happy', 3.5);
        return;
      }

      // 2. Chase a butterfly if present!
      if (world.butterflies && world.butterflies.length > 0 && r < 0.44) {
        const bf = U.pick(world.butterflies);
        this.aiState = 'play_butterfly';
        this.targetX = U.clamp(bf.x + U.randRange(-40, 40), 140, 1300);
        this.targetY = U.clamp(Math.max(580, bf.y + 90), 580, 850);
        this.setEmotion('curious', 3.6);
        this.aiTimer = 4.2;
        return;
      }

      // 3. Cuddle near an incubating egg to help warm it!
      const warmEggs = world.eggs.filter((e) => e.state === 'incubating');
      if (warmEggs.length > 0 && r < 0.62) {
        const egg = U.pick(warmEggs);
        this.aiState = 'cuddle_egg';
        this.cuddleEgg = egg;
        // Sit along front nest edge near that egg
        this.targetX = U.clamp(egg.homeX + U.randRange(-65, 65), 220, 960);
        this.targetY = 745 + U.randRange(-15, 45);
        this.setEmotion('purr', 4.5);
        this.aiTimer = 6.5;
        return;
      }

      // 4. Take a cozy nap!
      if (r < 0.78) {
        this.aiState = 'nap';
        this.targetX = this.x;
        this.targetY = this.y;
        this.setEmotion('sleepy', 6.5);
        this.aiTimer = 6.5;
        return;
      }

      // 5. Playful breath puff + hop around clearing!
      this.aiState = 'explore';
      const spot = world.pickBabySpot();
      this.targetX = spot.x;
      this.targetY = spot.y;
      this.aiTimer = 4.2 + Math.random() * 3.5;
      if (Math.random() < 0.55) {
        this.emitBreath(world);
      }
    }

    draw(ctx, time) {
      const pal = this.dna.palette;
      const popEase = this.birthPop < 1 ? U.smoothstep(0, 1, this.birthPop) : 1;
      const sc = this.scale * (0.35 + popEase * 0.65);
      const breathe = Math.sin(this.breathPhase) * 0.025;
      const chub = this.dna.chubby || 1.0;

      ctx.save();
      ctx.translate(this.x, this.y - this.hopY);

      // Soft mossy contact shadow on ground
      const shadowScale = Math.max(0.55, 1 - this.hopY / 280);
      ctx.fillStyle = 'rgba(42, 46, 26, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 4 * sc, 54 * sc * shadowScale, 15 * sc * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.scale(this.facing * sc, sc);
      ctx.scale(1 - breathe * 0.4, 1 + breathe);

      // 1. Back Wing
      this._drawWing(ctx, time, -1, pal);

      // 2. Curled Storybook Tail with tip ornament & ridge bumps
      this._drawTail(ctx, time, pal);

      // 3. Hind Leg
      this._drawHindLeg(ctx, pal);

      // 4. Plump Torso + Cream Belly + Pattern Markings
      this._drawBody(ctx, pal, chub);

      // 5. Front Wing (outstretched on the right/back side just like m05.jpg!)
      this._drawWing(ctx, time, 1, pal);

      // 6. Front Paws (reaching gently toward nest rim)
      this._drawFrontPaws(ctx, time, pal);

      // 7. Expressive Head, Horns/Crest, Eyes, Cheeks & Smile
      this._drawHead(ctx, time, pal);

      // 8. Emotion visual cues (cute pout puff, sleepy bubbles, shy sweat/shimmer)
      this._drawEmotionOverlay(ctx, time, pal);

      ctx.restore();
    }

    _drawTail(ctx, time, pal) {
      const wag = Math.sin(time * (2.8 + this.tailWag * 5) + this.dna.seed) * (0.08 + this.tailWag * 0.14);
      ctx.save();
      ctx.translate(-22, -14);
      ctx.rotate(wag);

      // Graceful curved storybook tail sweeping back & curling softly up (like m05.jpg!)
      ctx.beginPath();
      ctx.moveTo(6, 12);
      ctx.bezierCurveTo(-24, 22, -62, 18, -82, -16);
      ctx.bezierCurveTo(-66, 0, -34, 4, 4, -8);
      ctx.closePath();
      const tg = ctx.createLinearGradient(0, -10, -82, -10);
      tg.addColorStop(0, pal.body);
      tg.addColorStop(0.6, pal.bodyLight);
      tg.addColorStop(1, pal.bodyShade);
      ctx.fillStyle = tg;
      ctx.fill();
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 1.9;
      ctx.stroke();

      // Tiny luminous scale dots & dorsal ridge bumps along tail
      ctx.fillStyle = U.hexAlpha(pal.belly, 0.65);
      [[-20, 7, 2.2], [-36, 9, 2.0], [-52, 6, 1.8], [-64, 0, 1.6]].forEach(([sx, sy, sr]) => {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = pal.crest;
      for (let i = 0; i < 5; i++) {
        const t = i / 5;
        const bx = -12 - t * 50;
        const by = -4 + Math.sin(t * Math.PI) * 5 - t * 8;
        ctx.beginPath();
        ctx.arc(bx, by, 3.8 - t * 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = 1.0;
        ctx.stroke();
      }

      // Combinatorial tail tip!
      const tipX = -82;
      const tipY = -16;
      const ts = this.dna.tailStyle || 'spade';
      ctx.fillStyle = pal.wing;
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 1.5;
      if (ts === 'star') {
        U.drawSparkleStar(ctx, tipX, tipY, 11, pal.sparkle, 0.95, time * 0.8);
      } else if (ts === 'plume') {
        U.drawFeather(ctx, tipX + 4, tipY + 4, 24, 12, -2.2, 'cream', 0.18, 0.95);
      } else if (ts === 'ribbon') {
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.quadraticCurveTo(tipX - 15, tipY - 12, tipX - 6, tipY - 22);
        ctx.quadraticCurveTo(tipX + 5, tipY - 10, tipX, tipY);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.quadraticCurveTo(tipX - 12, tipY - 6, tipX - 4, tipY - 18);
        ctx.quadraticCurveTo(tipX + 7, tipY - 11, tipX, tipY);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }

    _drawWing(ctx, time, side, pal) {
      const excited = this.emotion === 'joy' || this.emotion === 'proud' || this.emotion === 'surprised';
      const flapFreq = this.isCarried ? 14 : excited ? 9.5 : 2.8;
      const flapAmp = this.isCarried ? 0.22 : excited ? 0.16 : 0.05;
      const flap = Math.sin(time * flapFreq + this.dna.seed) * flapAmp;
      const spread = this.wingSpread;
      const wScale = (this.dna.wingScale || 1.0) * (side === -1 ? 0.72 : 0.92);
      const ws = this.isGuardian ? 'scalloped' : (this.dna.wingStyle || 'scalloped');

      ctx.save();
      ctx.translate(side === 1 ? -14 : -4, -56);
      // Graceful UPWARD arch matching assets/m05.jpg!
      ctx.rotate((side === 1 ? 0.24 : -0.05) + spread * 0.22 + flap * side);
      ctx.scale(wScale, wScale);

      const wg = ctx.createLinearGradient(0, -10, -86, -42);
      wg.addColorStop(0, pal.wing);
      wg.addColorStop(0.58, U.mixHex(pal.wing, '#fff5e0', 0.28));
      wg.addColorStop(1, pal.wingShade);

      if (ws === 'butterfly') {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-18, -46, -68, -50, -64, -12);
        ctx.bezierCurveTo(-58, 12, -28, 18, -6, 8);
        ctx.closePath();
        ctx.fillStyle = wg;
        ctx.fill();
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = U.hexAlpha(pal.sparkle, 0.72);
        ctx.beginPath();
        ctx.ellipse(-40, -18, 9, 6.5, -0.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (ws === 'feathered') {
        for (let i = 0; i < 4; i++) {
          U.drawFeather(
            ctx,
            -2,
            -4 + i * 4,
            66 - i * 9,
            20 - i * 2,
            -2.45 - i * 0.2,
            i % 2 === 0 ? 'cream' : 'blush',
            0.14,
            0.95
          );
        }
      } else if (ws === 'fairy') {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-22, -52, -78, -40, -66, -6);
        ctx.bezierCurveTo(-54, 16, -24, 16, 0, 6);
        ctx.closePath();
        ctx.fillStyle = U.hexAlpha(pal.wing, 0.74);
        ctx.fill();
        ctx.strokeStyle = U.hexAlpha(pal.ink, 0.7);
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 250, 232, 0.75)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.quadraticCurveTo(-32, -22, -58, -18);
        ctx.moveTo(-4, 2);
        ctx.quadraticCurveTo(-28, -4, -52, 2);
        ctx.stroke();
      } else if (ws === 'leaf') {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-18, -38, -68, -36, -72, -8);
        ctx.bezierCurveTo(-56, 18, -20, 18, 0, 6);
        ctx.closePath();
        ctx.fillStyle = wg;
        ctx.fill();
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.strokeStyle = U.hexAlpha(pal.ink, 0.45);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.quadraticCurveTo(-34, -12, -68, -8);
        ctx.stroke();
      } else {
        // Iconic scalloped storybook dragon wing arching gracefully up-right (exact match to m05.jpg!)
        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.quadraticCurveTo(-20, -42, -46, -50);
        ctx.quadraticCurveTo(-72, -36, -86, -4);
        ctx.quadraticCurveTo(-66, -12, -54, 12);
        ctx.quadraticCurveTo(-38, -2, -24, 18);
        ctx.quadraticCurveTo(-12, 6, -2, 16);
        ctx.closePath();
        ctx.fillStyle = wg;
        ctx.fill();
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = 1.9;
        ctx.stroke();

        ctx.strokeStyle = U.hexAlpha(pal.ink, 0.48);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-44, -46);
        ctx.lineTo(-54, 11);
        ctx.moveTo(-44, -46);
        ctx.lineTo(-24, 16);
        ctx.stroke();

        ctx.strokeStyle = pal.bodyLight;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-2, 2);
        ctx.quadraticCurveTo(-20, -40, -46, -48);
        ctx.stroke();
      }

      ctx.restore();
    }

    _drawHindLeg(ctx, pal) {
      ctx.save();
      // Plump seated haunch + cute three-toed foot resting firmly on mossy ground!
      ctx.beginPath();
      ctx.ellipse(-10, -18, 21, 19, 0.15, 0, Math.PI * 2);
      const lg = ctx.createRadialGradient(-6, -24, 2, -10, -18, 23);
      lg.addColorStop(0, pal.bodyLight);
      lg.addColorStop(0.62, pal.body);
      lg.addColorStop(1, pal.bodyShade);
      ctx.fillStyle = lg;
      ctx.fill();
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 1.9;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(2, -2, 17, 8.5, 0.04, 0, Math.PI * 2);
      ctx.fillStyle = pal.body;
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = U.hexAlpha(pal.ink, 0.55);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(8, -4);
      ctx.lineTo(14, 1);
      ctx.moveTo(3, -3);
      ctx.lineTo(8, 3);
      ctx.stroke();
      ctx.restore();
    }

    _drawBody(ctx, pal, chub) {
      ctx.save();
      // Upright, huggable pear-shaped dragon torso + sweet neck (matching m05.jpg!)
      ctx.beginPath();
      ctx.moveTo(2, -74);
      ctx.bezierCurveTo(26 * chub, -68, 36 * chub, -24, 20 * chub, -2);
      ctx.bezierCurveTo(-4 * chub, 6, -34 * chub, -4, -32 * chub, -32);
      ctx.bezierCurveTo(-30 * chub, -54, -14 * chub, -74, 2, -74);
      ctx.closePath();

      const bg = ctx.createRadialGradient(10, -52, 4, -2, -30, 52);
      bg.addColorStop(0, pal.bodyLight);
      bg.addColorStop(0.58, pal.body);
      bg.addColorStop(1, pal.bodyShade);
      ctx.fillStyle = bg;
      ctx.fill();

      ctx.save();
      ctx.clip();

      ctx.beginPath();
      ctx.ellipse(17 * chub, -32, 18 * chub, 32, 0.12, 0, Math.PI * 2);
      ctx.fillStyle = pal.belly;
      ctx.fill();

      ctx.strokeStyle = U.hexAlpha(pal.bodyShade, 0.34);
      ctx.lineWidth = 1.3;
      for (let i = 0; i < 5; i++) {
        const y = -52 + i * 10;
        ctx.beginPath();
        ctx.moveTo(5, y);
        ctx.quadraticCurveTo(18, y + 3, 29, y - 1);
        ctx.stroke();
      }

      this._drawPatternMarkings(ctx, pal);
      ctx.restore();

      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 2.0;
      ctx.stroke();
      ctx.restore();
    }

    _drawPatternMarkings(ctx, pal) {
      const pat = this.isGuardian ? 'speckles' : (this.dna.pattern || 'speckles');
      if (pat === 'speckles') {
        ctx.fillStyle = U.hexAlpha(pal.belly, 0.8);
        const pts = [[-16, -42, 3.6], [-24, -30, 3.0], [-10, -26, 2.8], [-20, -16, 3.2], [-6, -48, 2.6]];
        for (let i = 0; i < pts.length; i++) {
          ctx.beginPath();
          ctx.arc(pts[i][0], pts[i][1], pts[i][2], 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (pat === 'stars') {
        U.drawSparkleStar(ctx, -16, -38, 9.5, '#fff6d0', 0.96, 0.2);
        U.drawSparkleStar(ctx, -6, -20, 7.0, pal.sparkle, 0.92, 0.4);
        U.drawSparkleStar(ctx, -23, -22, 5.5, '#fffdf6', 0.9, 0.1);
      } else if (pat === 'polka') {
        ctx.fillStyle = U.hexAlpha(pal.ink, 0.28);
        [[-18, -42, 6.2], [-8, -26, 5.5], [-24, -22, 5.8], [-14, -12, 4.8]].forEach(([x, y, r]) => {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (pat === 'stripes') {
        ctx.strokeStyle = U.hexAlpha(pal.ink, 0.34);
        ctx.lineWidth = 4.6;
        ctx.lineCap = 'round';
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.moveTo(-30, -48 + i * 10.5);
          ctx.quadraticCurveTo(-17, -43 + i * 10.5, -6, -48 + i * 10.5);
          ctx.stroke();
        }
      } else if (pat === 'petals' || pat === 'hearts') {
        ctx.fillStyle = U.hexAlpha(pal.cheek, 0.82);
        [[-16, -34, 1.0], [-8, -19, 0.78]].forEach(([hx, hy, hs]) => {
          ctx.save();
          ctx.translate(hx, hy);
          ctx.scale(hs, hs);
          ctx.beginPath();
          ctx.arc(-3.5, 0, 4.6, 0, Math.PI * 2);
          ctx.arc(3.5, 0, 4.6, 0, Math.PI * 2);
          ctx.lineTo(0, 9.5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        });
      }
    }

    _drawFrontPaws(ctx, time, pal) {
      const reach = this.isGuardian ? 1 : 0;
      const wave = this.emotion === 'joy' ? Math.sin(time * 12) * 5 : 0;
      ctx.save();
      // Extended front paw reaching affectionately onto nest rim!
      ctx.beginPath();
      ctx.ellipse(26 + reach * 10, -44 - reach * 8 - wave, 15, 8.8, -0.22, 0, Math.PI * 2);
      ctx.fillStyle = pal.bodyLight;
      ctx.fill();
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Second cute front paw tucked gently at chest
      ctx.beginPath();
      ctx.ellipse(18, -28 + wave * 0.4, 12.5, 8.0, 0.18, 0, Math.PI * 2);
      ctx.fillStyle = pal.body;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    _drawHead(ctx, time, pal) {
      ctx.save();
      ctx.translate(10, -86);
      ctx.rotate(this.headTilt + Math.sin(time * 1.9 + this.dna.seed) * 0.028);

      // 1. Horns / Crest behind/atop head
      this._drawHorns(ctx, pal);

      // 2. Round adorable storybook dragon head & snout (larger & sweeter, matching m05.jpg!)
      ctx.beginPath();
      ctx.moveTo(6, -34);
      ctx.bezierCurveTo(30, -32, 40, -14, 52, -4);
      ctx.bezierCurveTo(58, 3, 55, 16, 40, 22);
      ctx.bezierCurveTo(20, 28, -16, 27, -29, 12);
      ctx.bezierCurveTo(-40, -4, -30, -36, 6, -34);
      ctx.closePath();

      const hg = ctx.createRadialGradient(14, -18, 4, 4, -2, 48);
      hg.addColorStop(0, pal.bodyLight);
      hg.addColorStop(0.56, pal.body);
      hg.addColorStop(1, pal.bodyShade);
      ctx.fillStyle = hg;
      ctx.fill();

      ctx.save();
      ctx.clip();
      ctx.beginPath();
      ctx.ellipse(27, 16, 27, 12, -0.1, 0, Math.PI * 2);
      ctx.fillStyle = U.hexAlpha(pal.belly, 0.88);
      ctx.fill();

      ctx.fillStyle = U.hexAlpha(pal.belly, 0.78);
      [[-12, -16, 2.6], [-20, -6, 2.2], [-16, 5, 2.8], [-4, -22, 2.0], [-24, 2, 1.8]].forEach(([sx, sy, sr]) => {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 2.0;
      ctx.stroke();

      // 3. Cute rosy cheek blush
      const cheekAlpha = 0.36 + this.blushExtra * 0.25 + (this.emotion === 'pout' ? 0.26 : 0);
      ctx.fillStyle = U.hexAlpha(pal.cheek, cheekAlpha);
      ctx.beginPath();
      ctx.ellipse(16, 10, 10.5, 6.8, 0.08, 0, Math.PI * 2);
      ctx.fill();

      // 4. Tiny nostrils on snout
      ctx.fillStyle = U.hexAlpha(pal.ink, 0.65);
      ctx.beginPath();
      ctx.ellipse(44, -1, 2.3, 1.5, -0.4, 0, Math.PI * 2);
      ctx.ellipse(50, -2, 1.7, 1.2, -0.2, 0, Math.PI * 2);
      ctx.fill();

      // 5. Big glossy storybook eye!
      this._drawEye(ctx, pal);

      // 6. Expressive Mouth
      this._drawMouth(ctx, pal);

      ctx.restore();
    }

    _drawHorns(ctx, pal) {
      const hs = this.isGuardian ? 'ridge' : (this.dna.hornStyle || 'ridge');
      ctx.save();
      ctx.fillStyle = pal.crest;
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 1.5;

      if (hs === 'antler') {
        // Little sprouting leafy woodland antlers!
        ctx.beginPath();
        ctx.moveTo(-8, -26);
        ctx.quadraticCurveTo(-18, -46, -12, -52);
        ctx.moveTo(-14, -38);
        ctx.lineTo(-24, -44);
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.strokeStyle = pal.crest;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        // Tiny leaf bud at tip
        ctx.fillStyle = '#9ac284';
        ctx.beginPath();
        ctx.ellipse(-11, -53, 5, 3.2, -0.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (hs === 'curved') {
        // Sweet curved ram-like baby horns
        ctx.beginPath();
        ctx.moveTo(-6, -26);
        ctx.bezierCurveTo(-14, -46, -34, -42, -30, -24);
        ctx.bezierCurveTo(-24, -30, -14, -30, -14, -22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (hs === 'crown') {
        // Shimmering crystal crown ridge
        const pts = [[-14, -25, 11], [-4, -29, 15], [6, -28, 10]];
        pts.forEach(([x, y, h]) => {
          ctx.beginPath();
          ctx.moveTo(x - 5, y);
          ctx.lineTo(x, y - h);
          ctx.lineTo(x + 5, y);
          ctx.closePath();
          ctx.fillStyle = U.mixHex(pal.crest, '#fff6d8', 0.45);
          ctx.fill();
          ctx.stroke();
        });
      } else if (hs === 'starTuft') {
        // Fluffy twin ear-tufts + floating tiny star!
        ctx.beginPath();
        ctx.moveTo(-12, -24);
        ctx.quadraticCurveTo(-26, -42, -8, -36);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        U.drawSparkleStar(ctx, -16, -40, 7, pal.sparkle, 0.95, 0);
      } else {
        // Iconic rounded ridge nubbins running along crown & neck (matching m05.jpg!)
        const nubs = [
          [14, -28, 4.4],
          [4, -32, 5.4],
          [-7, -31, 5.8],
          [-18, -25, 5.2],
          [-26, -15, 4.6],
          [-28, -4, 4.0],
        ];
        for (let i = 0; i < nubs.length; i++) {
          const [nx, ny, nr] = nubs[i];
          ctx.beginPath();
          ctx.ellipse(nx, ny, nr, nr * 0.78, -0.35 + i * 0.22, 0, Math.PI * 2);
          ctx.fillStyle = i % 2 === 0 ? pal.crest : pal.bodyLight;
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawEye(ctx, pal) {
      const ex = 15;
      const ey = -7;

      // Closed happy / blissful / sleepy eyes
      if (this.isNapping || this.emotion === 'sleepy') {
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(ex, ey + 2, 8.5, 0.18 * Math.PI, 0.82 * Math.PI);
        ctx.stroke();
        return;
      }

      if (this.emotion === 'purr' || this.blinkProgress > 0.45) {
        // Happy upward smiling crescent eye!
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(ex, ey + 5, 9, 1.15 * Math.PI, 1.85 * Math.PI);
        ctx.stroke();
        return;
      }

      // Open glossy storybook eye (matching m05.jpg!)
      const r = this.emotion === 'surprised' ? 13.4 : this.emotion === 'curious' ? 12.0 : 10.8;
      const gx = this.gazeX * this.facing * 0.55;
      const gy = this.gazeY * 0.45;

      // Soft sclera rim
      ctx.fillStyle = '#fffdf8';
      ctx.beginPath();
      ctx.ellipse(ex, ey, r, r * 1.06, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Deep luminous indigo-blue iris
      const ig = ctx.createRadialGradient(ex + gx - 2, ey + gy + 3, 2, ex + gx, ey + gy, r * 0.92);
      ig.addColorStop(0, '#4f6e96');
      ig.addColorStop(0.55, pal.eye);
      ig.addColorStop(1, '#141c2c');
      ctx.fillStyle = ig;
      ctx.beginPath();
      ctx.arc(ex + gx, ey + gy, r * (this.emotion === 'surprised' ? 0.74 : 0.82), 0, Math.PI * 2);
      ctx.fill();

      // Crisp dual specular catchlights (+ twinkling star glint when surprised or joyful!)
      if (this.emotion === 'surprised' || this.emotion === 'joy' || this.emotion === 'proud') {
        U.drawSparkleStar(ctx, ex + gx - 2.6, ey + gy - 2.8, r * 0.42, '#fffdf4', 0.98, 0);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex + gx - 3.2, ey + gy - 3.4, r * 0.31, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + gx + 3.2, ey + gy + 2.8, r * 0.14, 0, Math.PI * 2);
      ctx.fill();

      // Watery shimmer if shy/worried
      if (this.emotion === 'shy' || this.emotion === 'worried') {
        ctx.fillStyle = 'rgba(220, 244, 255, 0.72)';
        ctx.beginPath();
        ctx.ellipse(ex, ey + r * 0.58, r * 0.55, 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Expressive Eyebrow!
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (this.emotion === 'pout') {
        ctx.moveTo(ex - 9, ey - r - 4);
        ctx.lineTo(ex + 9, ey - r + 1);
      } else if (this.emotion === 'shy' || this.emotion === 'worried') {
        ctx.moveTo(ex - 9, ey - r + 1);
        ctx.lineTo(ex + 8, ey - r - 5);
      } else if (this.emotion === 'surprised') {
        // High arched surprised eyebrow!
        ctx.moveTo(ex - 9, ey - r - 4);
        ctx.quadraticCurveTo(ex, ey - r - 12, ex + 10, ey - r - 4);
      } else {
        ctx.moveTo(ex - 8, ey - r - 3);
        ctx.quadraticCurveTo(ex, ey - r - 7, ex + 9, ey - r - 2);
      }
      ctx.stroke();
    }

    _drawMouth(ctx, pal) {
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';

      if (this.emotion === 'pout') {
        ctx.beginPath();
        ctx.moveTo(22, 13);
        ctx.quadraticCurveTo(30, 9, 39, 13);
        ctx.stroke();
      } else if (this.emotion === 'shy' || this.emotion === 'worried') {
        ctx.beginPath();
        ctx.moveTo(24, 13);
        ctx.quadraticCurveTo(32, 10.5, 38, 12.5);
        ctx.stroke();
      } else if (this.emotion === 'surprised') {
        // Big adorable open 'O' gasp of delight/surprise!
        ctx.beginPath();
        ctx.ellipse(34, 12, 6.2, 7.6, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#e07a88';
        ctx.fill();
        ctx.stroke();
      } else if (this.emotion === 'joy' || this.emotion === 'proud') {
        // Huge beaming open happy smile with rosy mouth!
        ctx.beginPath();
        ctx.moveTo(18, 9);
        ctx.quadraticCurveTo(35, 16, 46, 7);
        ctx.quadraticCurveTo(35, 25, 18, 9);
        ctx.fillStyle = '#df7988';
        ctx.fill();
        ctx.stroke();
      } else if (this.emotion === 'curious') {
        ctx.beginPath();
        ctx.ellipse(34, 11, 4.4, 5.2, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#d98590';
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(20, 10);
        ctx.quadraticCurveTo(33, 15.5, 43, 8.5);
        ctx.stroke();
      }
    }

    _drawEmotionOverlay(ctx, time, pal) {
      if (this.emotion === 'pout') {
        const pulse = 0.85 + Math.sin(time * 9) * 0.15;
        ctx.save();
        ctx.translate(48, -10);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = 'rgba(255, 250, 245, 0.85)';
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.arc(7, -3, 5.5, 0, Math.PI * 2);
        ctx.arc(6, 4, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (this.emotion === 'surprised') {
        // Pure visual golden surprise sunburst rays around crown (NO text!)
        const pop = 0.88 + Math.sin(time * 14) * 0.14;
        ctx.save();
        ctx.translate(18, -124);
        ctx.scale(pop, pop);
        ctx.strokeStyle = '#fff0a8';
        ctx.lineWidth = 3.0;
        ctx.lineCap = 'round';
        const rays = [[-16, -6, -24, -18], [0, -10, 0, -24], [16, -6, 24, -18]];
        for (let i = 0; i < rays.length; i++) {
          ctx.beginPath();
          ctx.moveTo(rays[i][0], rays[i][1]);
          ctx.lineTo(rays[i][2], rays[i][3]);
          ctx.stroke();
        }
        U.drawSparkleStar(ctx, 26, -10, 8.5, '#fff4b8', 0.95, time * 2);
        ctx.restore();
      } else if (this.emotion === 'joy' || this.emotion === 'proud') {
        // Overflowing joyful pastel hearts + sparkling stars above head!
        const lift = Math.sin(time * 5.2) * 5;
        ctx.save();
        ctx.translate(16, -126 + lift);
        // Heart 1
        ctx.fillStyle = U.hexAlpha('#f48ca4', 0.92);
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.bezierCurveTo(-11, -3, -9, -13, 0, -5);
        ctx.bezierCurveTo(9, -13, 11, -3, 0, 6);
        ctx.fill();
        // Heart 2 (smaller, dancing beside)
        ctx.save();
        ctx.translate(20, -10 - lift * 0.5);
        ctx.scale(0.68, 0.68);
        ctx.fillStyle = U.hexAlpha('#ffb3c6', 0.9);
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.bezierCurveTo(-11, -3, -9, -13, 0, -5);
        ctx.bezierCurveTo(9, -13, 11, -3, 0, 6);
        ctx.fill();
        ctx.restore();
        U.drawSparkleStar(ctx, -18, -8, 8.5, '#fff3b8', 0.95, time * 1.5);
        ctx.restore();
      } else if (this.isNapping || this.emotion === 'sleepy') {
        const rise = (time * 16 + this.dna.seed) % 34;
        const alpha = 1 - rise / 34;
        ctx.save();
        ctx.globalAlpha = alpha * 0.72;
        ctx.strokeStyle = '#fff8dc';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(38 + Math.sin(time * 2) * 5, -24 - rise, 5 + (rise / 34) * 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (this.emotion === 'purr') {
        const lift = Math.sin(time * 4) * 4;
        ctx.save();
        ctx.translate(10, -122 + lift);
        ctx.fillStyle = U.hexAlpha(pal.cheek, 0.88);
        ctx.beginPath();
        ctx.moveTo(0, 5);
        ctx.bezierCurveTo(-10, -3, -8, -12, 0, -5);
        ctx.bezierCurveTo(8, -12, 10, -3, 0, 5);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  ED.Dragon = Dragon;
})(window);

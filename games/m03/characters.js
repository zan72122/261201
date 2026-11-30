(function () {
  'use strict';

  const Onsen = (window.Onsen = window.Onsen || {});
  const INK = '#3b2b25';
  const INK_SOFT = 'rgba(59, 43, 37, 0.72)';

  // Winding stepping-stone path from bathhouse doorway down to pool rim
  const ENTRY_PATH = [
    { x: 960, y: 162 },
    { x: 905, y: 192 },
    { x: 842, y: 226 },
    { x: 785, y: 266 },
    { x: 752, y: 304 },
  ];

  // Pool soak spots (designed around assets/m03.jpg composition!)
  const SPOTS = {
    monkey:   { x: 316, y: 406, kind: 'water' },
    capybara: { x: 696, y: 392, kind: 'water' },
    rabbit:   { x: 952, y: 454, kind: 'ledge' },
    guestA:   { x: 496, y: 360, kind: 'water' },
    guestB:   { x: 222, y: 494, kind: 'water' },
  };

  function lerp(a, b, t) { return a + (b - a) * t; }

  class Animal {
    constructor(species, spotKey, startInPool = false) {
      this.id = species + '_' + Math.floor(Math.random() * 100000);
      this.species = species;
      this.spotKey = spotKey;
      const spot = SPOTS[spotKey] || SPOTS.guestA;
      this.targetX = spot.x;
      this.targetY = spot.y;

      this.state = startInPool ? 'soaking' : (species === 'bird' ? 'flying_in' : 'walking_in');
      this.pathT = startInPool ? 1 : 0;

      if (startInPool) {
        this.x = spot.x;
        this.y = spot.y;
      } else if (species === 'bird') {
        this.x = Math.random() < 0.5 ? -40 : 1240;
        this.y = 75 + Math.random() * 80;
      } else {
        this.x = ENTRY_PATH[0].x;
        this.y = ENTRY_PATH[0].y;
      }

      this.vx = 0;
      this.vy = 0;
      this.facing = spotKey === 'rabbit' || spotKey === 'capybara' ? -1 : 1;

      // Emotional state machine (喜怒哀楽: sleepy, happy, sparkle, surprised, sneeze, pout, dizzy, shy)
      this.emotion = species === 'capybara' ? 'sleepy' : 'happy';
      this.emotionTimer = 0;
      this.sneezeWindup = 0;
      this.annoyance = 0;
      this.bounce = 0;
      this.shakeTimer = 0;
      this.soakAge = startInPool ? Math.random() * 12 : 0;
      this.maxSoak = (species === 'capybara') ? 9999 : (42 + Math.random() * 26); // Capybara stays as beloved anchor!
      this.blinkTimer = 1.5 + Math.random() * 3.5;
      this.isBlinking = false;
      this.phase = Math.random() * Math.PI * 2;
      this.lookAngle = 0;

      // Persistent watercolor bath tint absorbed into animal's lower fur/feathers
      this.tintRGB = { r: 255, g: 255, b: 255 };
      this.tintAmount = 0;

      // Accessories & playful props
      this.hasTowel = false;
      this.towelTint = { r: 255, g: 248, b: 238 };
      this.foamCrown = 0; // accumulates when bath is foamy!
      this.perchHost = null; // for bird perching on Capybara's head
      this.removed = false;
    }

    setEmotion(emo, duration = 3.2, sound = null) {
      this.emotion = emo;
      this.emotionTimer = duration;
      this.bounce = Math.max(this.bounce, emo === 'surprised' || emo === 'sneeze' ? 1.0 : 0.65);
      if (sound) sound.playAnimalEmotion(emo, this.species);
    }

    getHitRadius() {
      if (this.species === 'capybara') return 82;
      if (this.species === 'bird') return 36;
      return 62;
    }

    getHeadPos() {
      if (this.species === 'capybara') return { x: this.x - 16, y: this.y - 68 };
      if (this.species === 'monkey')   return { x: this.x, y: this.y - 54 };
      if (this.species === 'rabbit')   return { x: this.x - 4, y: this.y - 56 };
      if (this.species === 'penguin')  return { x: this.x, y: this.y - 52 };
      if (this.species === 'redpanda') return { x: this.x, y: this.y - 52 };
      return { x: this.x, y: this.y - 22 };
    }

    update(dt, time, fluid, manager) {
      this.phase += dt;
      this.bounce = Math.max(0, this.bounce - dt * 3.2);
      this.annoyance = Math.max(0, this.annoyance - dt * 0.22);

      // Natural blinking
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        if (!this.isBlinking) {
          this.isBlinking = true;
          this.blinkTimer = 0.14;
        } else {
          this.isBlinking = false;
          this.blinkTimer = 2.4 + Math.random() * 3.8;
        }
      }

      // Emotion timer decay -> settle into mood-appropriate resting emotion
      if (this.emotionTimer > 0) {
        this.emotionTimer -= dt;
        if (this.emotionTimer <= 0) {
          this.emotion = this._restingEmotion(fluid);
        }
      } else {
        this.emotion = this._restingEmotion(fluid);
      }

      // Sneeze wind-up -> ACHOO!
      if (this.sneezeWindup > 0) {
        this.sneezeWindup -= dt;
        if (this.sneezeWindup <= 0) {
          this.setEmotion('sneeze', 1.8, manager.sound);
          this.foamCrown = Math.max(0, this.foamCrown - 0.6);
          if (manager.onSplashDroplets) {
            const hp = this.getHeadPos();
            manager.onSplashDroplets(hp.x, hp.y + 18, 12, this.tintAmount > 0.1 ? this.tintRGB : { r: 215, g: 242, b: 255 });
          }
          fluid.addRipple(this.x, this.y + 14, 95, 'rgba(255,255,255,0.8)');
        }
      }

      // State machine
      if (this.state === 'walking_in') {
        this.pathT += dt * 0.28;
        const pos = this._sampleEntryPath(Math.min(1, this.pathT));
        if (this.pathT >= 1) {
          // Move from rim into pool spot
          const dx = this.targetX - this.x;
          const dy = this.targetY - this.y;
          const d = Math.hypot(dx, dy);
          if (d < 8) {
            this.x = this.targetX;
            this.y = this.targetY;
            this.state = 'soaking';
            this.setEmotion('happy', 3.0, manager.sound);
            fluid.addRipple(this.x, this.y + 12, 88, 'rgba(255,255,255,0.85)');
            if (manager.sound) manager.sound.playWaterDrop(0.85, 0.9);
            if (manager.onSplashDroplets) {
              manager.onSplashDroplets(this.x, this.y + 6, 10, fluid.dominantRGB);
            }
          } else {
            const spd = 115;
            this.x += (dx / d) * spd * dt;
            this.y += (dy / d) * spd * dt;
            this.facing = dx >= 0 ? 1 : -1;
          }
        } else {
          const prevX = this.x;
          this.x = pos.x;
          this.y = pos.y;
          if (Math.abs(this.x - prevX) > 0.1) this.facing = this.x >= prevX ? 1 : -1;
        }
      } else if (this.state === 'flying_in') {
        // Bird swoops gracefully onto perch (Capybara's head or mossy rock)
        let tx = this.targetX, ty = this.targetY;
        if (this.perchHost && !this.perchHost.removed && this.perchHost.state === 'soaking') {
          const hp = this.perchHost.getHeadPos();
          tx = hp.x + 8;
          ty = hp.y - 10;
        }
        const dx = tx - this.x;
        const dy = ty - this.y;
        const d = Math.hypot(dx, dy);
        if (d < 9) {
          this.x = tx;
          this.y = ty;
          this.state = 'soaking';
          this.setEmotion('happy', 2.8, manager.sound);
        } else {
          const spd = Math.max(95, d * 2.2);
          this.x += (dx / d) * spd * dt;
          this.y += (dy / d) * spd * dt + Math.sin(time * 9) * 18 * dt;
          this.facing = dx >= 0 ? 1 : -1;
        }
      } else if (this.state === 'soaking') {
        this.soakAge += dt;

        // If bird is perched on Capybara's head, follow gently
        if (this.species === 'bird' && this.perchHost && !this.perchHost.removed) {
          const hp = this.perchHost.getHeadPos();
          this.x = hp.x + 8;
          this.y = hp.y - 10 - this.perchHost.bounce * 8 + Math.sin(time * 2.2 + this.perchHost.phase) * 2;
        } else {
          // Gentle bobbing & subtle water drift sway while staying anchored near spot
          const vel = fluid.sampleVelocityAt(this.x, this.y + 10);
          const flowSpeed = Math.hypot(vel.vx, vel.vy);
          this.vx += (vel.vx * 0.14 + (this.targetX - this.x) * 3.8 - this.vx * 4.2) * dt;
          this.vy += (vel.vy * 0.08 + (this.targetY - this.y) * 4.2 - this.vy * 4.2) * dt;
          this.x += this.vx * dt;
          this.y += this.vy * dt;

          // If stirred super fast by player -> cute dizzy reaction!
          if (flowSpeed > 52 && this.emotionTimer <= 0.2) {
            this.setEmotion('dizzy', 2.2, manager.sound);
          }

          // Absorb subtle pastel bath tint into animal's lower fur/feathers!
          const col = fluid.sampleColorAt(this.x, this.y + 12);
          if (col.intensity > 0.06) {
            const blend = dt * 0.18 * col.intensity;
            this.tintRGB.r = lerp(this.tintRGB.r, col.r, Math.min(0.4, blend * 2.2));
            this.tintRGB.g = lerp(this.tintRGB.g, col.g, Math.min(0.4, blend * 2.2));
            this.tintRGB.b = lerp(this.tintRGB.b, col.b, Math.min(0.4, blend * 2.2));
            this.tintAmount = Math.min(0.55, this.tintAmount + dt * 0.055 * col.intensity);
          }

          // Accumulate cute foam crown when water is foamy
          if (col.foam > 0.28 || fluid.foamLevel > 0.32) {
            this.foamCrown = Math.min(1, this.foamCrown + dt * 0.16);
            // Capybara occasionally sneezes when lots of bubbles tickle its nose!
            if (this.species === 'capybara' && this.foamCrown > 0.65 && this.sneezeWindup <= 0 && this.emotionTimer <= 0 && Math.random() < dt * 0.18) {
              this.sneezeWindup = 0.65;
            }
          } else {
            this.foamCrown = Math.max(0, this.foamCrown - dt * 0.06);
          }

          // Soft ambient concentric water ring every few seconds
          if (Math.random() < dt * 0.28 && this.species !== 'rabbit') {
            fluid.addRipple(this.x, this.y + 16, 62, 'rgba(255,255,255,0.42)');
          }
        }

        // Time to climb out, shake water droplets off, hang towel on lodge shelf, and stroll away!
        if (this.soakAge > this.maxSoak && manager.canDepart(this)) {
          if (this.species === 'bird') {
            this.state = 'flying_out';
            this.setEmotion('happy', 1.5, manager.sound);
          } else {
            this.state = 'exiting_shake';
            this.shakeTimer = 1.65;
            this.setEmotion('shake', 1.6, manager.sound);
          }
        }
      } else if (this.state === 'exiting_shake') {
        // Move toward rim stepping stone and shake whole body vigorously!
        const rimX = 758;
        const rimY = 304;
        const dx = rimX - this.x;
        const dy = rimY - this.y;
        const d = Math.hypot(dx, dy);
        if (d > 14) {
          this.x += (dx / d) * 115 * dt;
          this.y += (dy / d) * 115 * dt;
          this.facing = dx >= 0 ? 1 : -1;
        } else {
          this.shakeTimer -= dt;
          // Spray sparkling tinted droplets while shaking!
          if (Math.random() < dt * 16 && manager.onSplashDroplets) {
            const dropColor = this.tintAmount > 0.08 ? this.tintRGB : fluid.dominantRGB;
            manager.onSplashDroplets(this.x, this.y - 16, 2, dropColor);
          }
          if (this.shakeTimer <= 0) {
            // Deposit a color-tinted folded towel on the bathhouse shelf!
            const towelColor = this.tintAmount > 0.08 ? this.tintRGB : fluid.dominantRGB;
            if (manager.onTowelDeposit) manager.onTowelDeposit(towelColor);
            this.state = 'walking_out';
            this.pathT = 1;
          }
        }
      } else if (this.state === 'walking_out') {
        this.pathT -= dt * 0.32;
        if (this.pathT <= 0) {
          this.removed = true;
        } else {
          const prevX = this.x;
          const pos = this._sampleEntryPath(this.pathT);
          this.x = pos.x;
          this.y = pos.y;
          if (Math.abs(this.x - prevX) > 0.1) this.facing = this.x >= prevX ? 1 : -1;
        }
      } else if (this.state === 'flying_out') {
        this.x += (this.facing >= 0 ? 1 : -1) * 155 * dt;
        this.y -= 95 * dt;
        if (this.x < -80 || this.x > 1280 || this.y < -80) {
          this.removed = true;
        }
      }
    }

    _sampleEntryPath(t) {
      const segs = ENTRY_PATH.length - 1;
      const scaled = Math.max(0, Math.min(segs - 0.0001, t * segs));
      const idx = Math.floor(scaled);
      const u = scaled - idx;
      const a = ENTRY_PATH[idx];
      const b = ENTRY_PATH[idx + 1];
      return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) };
    }

    _restingEmotion(fluid) {
      const mood = fluid.specialMood;
      if (mood === 'rainbow') return 'sparkle';
      if (this.species === 'penguin') {
        if (mood === 'sunset') return 'pout'; // Penguin gets warm & flustered in sunset bath!
        if (mood === 'soda' || mood === 'emerald') return 'sparkle';
        return 'happy';
      }
      if (this.species === 'capybara') {
        if (mood === 'sunset' || mood === 'sakura') return 'sleepy';
        if (mood === 'emerald') return 'sparkle';
        return 'sleepy';
      }
      if (this.species === 'rabbit') {
        if (mood === 'sakura' || mood === 'sunset') return 'sparkle';
        if (fluid.totalPigment < 0.035 && this.soakAge > 16) return 'shy'; // Gently hopes for pretty colors!
        return 'happy';
      }
      if (mood === 'sunset' || mood === 'emerald' || mood === 'sakura') return 'happy';
      return 'happy';
    }

    // Player tapped directly on this animal -> context-sensitive expressive reaction!
    onTap(fluid, manager) {
      this.annoyance += 0.45;
      if (this.species === 'bird') {
        if (this.annoyance > 0.85) {
          this.setEmotion('pout', 2.4, manager.sound); // Puffs up like an angry cottonball!
        } else {
          this.setEmotion('sparkle', 2.4, manager.sound);
        }
        return;
      }

      if (this.foamCrown > 0.45) {
        this.sneezeWindup = 0.25;
        return;
      }

      if (this.annoyance > 1.25) {
        // Cute grumpy pout when poked repeatedly!
        this.setEmotion('pout', 2.8, manager.sound);
        this.annoyance = 0.35;
      } else if (this.emotion === 'sleepy') {
        this.setEmotion('surprised', 1.6, manager.sound);
      } else if (fluid.specialMood === 'rainbow' || fluid.totalPigment > 0.22) {
        this.setEmotion('sparkle', 2.8, manager.sound);
      } else {
        this.setEmotion('happy', 2.6, manager.sound);
      }
      fluid.addRipple(this.x, this.y + 14, 78, 'rgba(255,255,255,0.75)');
      if (manager.onSplashDroplets) {
        manager.onSplashDroplets(this.x, this.y - 6, 7, this.tintAmount > 0.1 ? this.tintRGB : fluid.dominantRGB);
      }
    }

    // Player poured colored bath salt near or onto this animal
    onColorPour(pigmentIdx, fluid, manager) {
      this.annoyance = Math.max(0, this.annoyance - 0.5);
      // Fizzy blue (2) or tingly mint (4) tickles Capybara's nose -> adorable sneeze!
      if (this.species === 'capybara' && (pigmentIdx === 2 || pigmentIdx === 4) && this.sneezeWindup <= 0 && Math.random() < 0.55) {
        this.sneezeWindup = 0.48;
        return;
      }
      // Penguin LOVES blue/mint, gets flustered by fiery pink/yellow!
      if (this.species === 'penguin') {
        if (pigmentIdx === 2 || pigmentIdx === 4) {
          this.setEmotion('sparkle', 3.4, manager.sound);
        } else if (pigmentIdx === 0 || pigmentIdx === 1) {
          this.setEmotion('pout', 2.4, manager.sound);
        } else {
          this.setEmotion('happy', 2.8, manager.sound);
        }
        return;
      }
      // Rabbit & Red Panda adore sakura pink & sunny yellow & lavender!
      if (pigmentIdx === 0 || pigmentIdx === 1 || pigmentIdx === 3) {
        this.setEmotion('sparkle', 3.2, manager.sound);
      } else {
        this.setEmotion('happy', 2.6, manager.sound);
      }
    }

    onGiveTowel(fluid, manager) {
      this.hasTowel = true;
      this.annoyance = 0;
      const c = fluid.dominantRGB;
      this.towelTint = {
        r: Math.round(252 * 0.72 + c.r * 0.28),
        g: Math.round(248 * 0.72 + c.g * 0.28),
        b: Math.round(242 * 0.72 + c.b * 0.28),
      };
      this.setEmotion(this.species === 'capybara' ? 'sleepy' : 'happy', 4.0, manager.sound);
      this.bounce = 0.85;
    }

    draw(ctx, time, fluid) {
      const inWater = this.state === 'soaking' && this.species !== 'bird' && this.species !== 'rabbit';
      const bob = this.state === 'soaking' ? Math.sin(time * 2.1 + this.phase) * 2.6 : Math.abs(Math.sin(time * 9.5)) * 4.5;
      const shakeX = this.state === 'exiting_shake' || this.emotion === 'shake'
        ? Math.sin(time * 48) * 6.5
        : (this.sneezeWindup > 0 ? Math.sin(time * 36) * 2.5 : 0);
      const scalePop = 1 + this.bounce * 0.09;
      const walkScale = (this.state === 'walking_in' || this.state === 'walking_out')
        ? lerp(0.54, 0.92, Math.max(0, Math.min(1, this.pathT)))
        : 1.0;

      // Crisp storybook water rings around soaking animals (just like assets/m03.jpg!)
      if (inWater) {
        this._drawWaterRings(ctx, time, fluid);
      }

      ctx.save();
      ctx.translate(this.x + shakeX, this.y + bob - this.bounce * 7);
      ctx.scale(scalePop * walkScale, scalePop * walkScale);

      if (this.species === 'capybara') this._drawCapybara(ctx, time, inWater);
      else if (this.species === 'monkey') this._drawMonkey(ctx, time, inWater);
      else if (this.species === 'rabbit') this._drawRabbit(ctx, time);
      else if (this.species === 'penguin') this._drawPenguin(ctx, time, inWater);
      else if (this.species === 'redpanda') this._drawRedPanda(ctx, time, inWater);
      else if (this.species === 'bird') this._drawBird(ctx, time);

      // Cute folded towel resting on head!
      if (this.hasTowel && this.species !== 'bird') {
        this._drawHeadTowel(ctx, time);
      }

      // Cute foam crown bubbles on head when bath is foamy!
      if (this.foamCrown > 0.25 && this.species !== 'bird') {
        this._drawFoamCrown(ctx, time);
      }

      // Expressive non-verbal emotion sparkles/puffs (zero text!)
      this._drawEmotionFlourish(ctx, time);

      ctx.restore();
    }

    _drawWaterRings(ctx, time, fluid) {
      const rx = this.species === 'capybara' ? 92 : 68;
      const ry = this.species === 'capybara' ? 28 : 22;
      const pulse = Math.sin(time * 2.4 + this.phase) * 3;
      const c = fluid.dominantRGB;
      ctx.save();
      ctx.translate(this.x, this.y + 18);
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = 'rgba(255, 253, 248, 0.78)';
      ctx.beginPath();
      ctx.ellipse(0, 0, rx + pulse, ry + pulse * 0.35, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 2.0;
      ctx.strokeStyle = `rgba(${Math.round(c.r * 0.5 + 128)}, ${Math.round(c.g * 0.5 + 128)}, ${Math.round(c.b * 0.5 + 128)}, 0.55)`;
      ctx.beginPath();
      ctx.ellipse(0, 2, rx * 1.18 + pulse * 1.4, ry * 1.18 + pulse * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    _applyFurTintOverlay(ctx, yStart, height) {
      if (this.tintAmount < 0.04) return;
      ctx.fillStyle = `rgba(${Math.round(this.tintRGB.r)}, ${Math.round(this.tintRGB.g)}, ${Math.round(this.tintRGB.b)}, ${(this.tintAmount * 0.52).toFixed(2)})`;
      ctx.fillRect(-100, yStart, 200, height);
    }

    // 1. CAPYBARA — Iconic warm zen capybara from assets/m03.jpg center!
    _drawCapybara(ctx, time, inWater) {
      const nod = this.emotion === 'sleepy' ? Math.sin(time * 1.3 + this.phase) * 0.04 : 0;
      ctx.save();
      ctx.rotate(nod);

      // Plump fuzzy brown body soaking in water
      const bodyG = ctx.createRadialGradient(8, -14, 10, 4, 0, 88);
      bodyG.addColorStop(0, '#b58458');
      bodyG.addColorStop(0.65, '#8f623e');
      bodyG.addColorStop(1, '#68452c');
      ctx.fillStyle = bodyG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;

      ctx.beginPath();
      ctx.moveTo(-66, 20);
      ctx.bezierCurveTo(-68, -28, -25, -56, 22, -52);
      ctx.bezierCurveTo(66, -46, 86, -8, 84, 22);
      ctx.quadraticCurveTo(10, 32, -66, 20);
      ctx.closePath();
      ctx.fill();

      // Fur watercolor bath tint near waterline!
      ctx.save();
      ctx.clip();
      this._applyFurTintOverlay(ctx, 2, 34);
      // Painterly bristled fur texture strokes
      ctx.strokeStyle = 'rgba(65, 42, 26, 0.38)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 18; i++) {
        const fx = -48 + (i % 9) * 14;
        const fy = -30 + Math.floor(i / 9) * 22;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx + 7, fy + 9);
        ctx.stroke();
      }
      ctx.restore();

      // Re-stroke body outline
      ctx.beginPath();
      ctx.moveTo(-66, 20);
      ctx.bezierCurveTo(-68, -28, -25, -56, 22, -52);
      ctx.bezierCurveTo(66, -46, 86, -8, 84, 22);
      ctx.quadraticCurveTo(10, 32, -66, 20);
      ctx.stroke();

      // Cute resting front paws splashing gently
      const pawBob = Math.sin(time * 2.5) * 2;
      ctx.fillStyle = '#795134';
      // Left paw
      ctx.beginPath();
      ctx.ellipse(-58, 12 + pawBob, 22, 10, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Right paw
      ctx.beginPath();
      ctx.ellipse(2, 22 - pawBob, 24, 10, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Iconic blocky serene Capybara head (tilted slightly left/up like assets/m03.jpg!)
      ctx.save();
      ctx.translate(-18, -42);
      const sneezeTilt = this.emotion === 'sneeze' ? -0.22 : (this.sneezeWindup > 0 ? 0.14 : 0);
      ctx.rotate(sneezeTilt);

      // Back ear
      ctx.fillStyle = '#7e5536';
      ctx.beginPath();
      ctx.ellipse(12, -36, 9, 12, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Head silhouette
      const headG = ctx.createRadialGradient(-16, -12, 8, -4, -4, 52);
      headG.addColorStop(0, '#c29264');
      headG.addColorStop(0.65, '#9d6e46');
      headG.addColorStop(1, '#785134');
      ctx.fillStyle = headG;
      ctx.beginPath();
      ctx.moveTo(-46, -6);
      ctx.bezierCurveTo(-50, -32, -22, -44, 12, -38);
      ctx.bezierCurveTo(44, -32, 52, -4, 42, 22);
      ctx.bezierCurveTo(24, 38, -26, 36, -40, 18);
      ctx.quadraticCurveTo(-48, 8, -46, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Front ear with pink-tan inner ear
      ctx.fillStyle = '#8b5e3c';
      ctx.beginPath();
      ctx.ellipse(34, -28, 10, 13, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c9937a';
      ctx.beginPath();
      ctx.ellipse(34, -27, 5, 7, 0.35, 0, Math.PI * 2);
      ctx.fill();

      // Big cute dark snout & nostrils
      ctx.fillStyle = '#6c4932';
      ctx.beginPath();
      ctx.ellipse(-34, -2, 13, 14, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Nostrils
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(-38, -5, 3.2, 2.2, -0.3, 0, Math.PI * 2);
      ctx.ellipse(-28, -4, 3.0, 2.1, 0.25, 0, Math.PI * 2);
      ctx.fill();

      // Subtle smile / pout / sneeze mouth
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      if (this.emotion === 'sneeze') {
        ctx.fillStyle = '#d96e7a';
        ctx.beginPath();
        ctx.ellipse(-26, 15, 7, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (this.emotion === 'pout') {
        ctx.beginPath();
        ctx.moveTo(-34, 14);
        ctx.quadraticCurveTo(-24, 9, -15, 14);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(-34, 11);
        ctx.quadraticCurveTo(-26, 17, -18, 13);
        ctx.stroke();
      }

      // Whiskers
      ctx.strokeStyle = INK_SOFT;
      ctx.lineWidth = 1.2;
      for (const wy of [-2, 4, 10]) {
        ctx.beginPath();
        ctx.moveTo(-43, wy);
        ctx.lineTo(-59, wy + (wy - 4) * 0.35);
        ctx.stroke();
      }

      // Rosy warm cheek blush
      ctx.fillStyle = this.emotion === 'pout' ? 'rgba(235, 102, 102, 0.5)' : 'rgba(240, 145, 145, 0.38)';
      ctx.beginPath();
      ctx.ellipse(4, 6, 10, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Expressive Capybara eye (x=6, y=-10)
      this._drawExpressiveEye(ctx, 6, -10, 1.05, true);

      ctx.restore();

      // Waterline crisp white foam rim across lower belly when soaking
      if (inWater) {
        ctx.strokeStyle = 'rgba(255, 254, 250, 0.85)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-72, 22);
        ctx.quadraticCurveTo(8, 30, 88, 22);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. MONKEY — Playful warm brown monkey from assets/m03.jpg left!
    _drawMonkey(ctx, time, inWater) {
      const sway = Math.sin(time * 2.4 + this.phase) * 0.045;
      ctx.save();
      ctx.rotate(sway);

      // Curled monkey tail sticking out behind on left!
      ctx.strokeStyle = INK;
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-34, 12);
      ctx.bezierCurveTo(-68, 22, -88, -14, -66, -24);
      ctx.bezierCurveTo(-52, -30, -48, -10, -56, -6);
      ctx.stroke();
      ctx.strokeStyle = '#8b5a36';
      ctx.lineWidth = 6.5;
      ctx.stroke();

      // Torso in water
      const bodyG = ctx.createRadialGradient(-4, -2, 6, 0, 4, 42);
      bodyG.addColorStop(0, '#aa7147');
      bodyG.addColorStop(1, '#7c4e2e');
      ctx.fillStyle = bodyG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 6, 36, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.clip();
      this._applyFurTintOverlay(ctx, 4, 30);
      ctx.restore();
      ctx.stroke();

      // Cute splashing/resting monkey arms & paws
      const wave = (this.emotion === 'sparkle' || this.emotion === 'happy') ? Math.sin(time * 7.5) * 7 : Math.sin(time * 2) * 2;
      ctx.fillStyle = '#99623b';
      // Left arm
      ctx.beginPath();
      ctx.ellipse(-30, 4 - wave * 0.4, 16, 10, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Right arm
      ctx.beginPath();
      ctx.ellipse(34, 2 + wave * 0.4, 17, 10, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Cream hands
      ctx.fillStyle = '#f2cfb2';
      ctx.beginPath();
      ctx.ellipse(-19, 10 - wave * 0.4, 9, 7, 0.1, 0, Math.PI * 2);
      ctx.ellipse(38, 9 + wave * 0.4, 9, 7, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Head
      ctx.save();
      ctx.translate(2, -32);

      // Round monkey ears
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#8f5b37';
        ctx.beginPath();
        ctx.arc(side * 37, -2, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f3ceb2';
        ctx.beginPath();
        ctx.arc(side * 37, -2, 7.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fuzzy round brown head + tuft on top
      ctx.fillStyle = '#9a633d';
      ctx.beginPath();
      ctx.ellipse(0, -4, 36, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Top fur tuft
      ctx.beginPath();
      ctx.moveTo(-6, -34);
      ctx.lineTo(-2, -44);
      ctx.lineTo(3, -36);
      ctx.lineTo(8, -42);
      ctx.lineTo(10, -33);
      ctx.fill();
      ctx.stroke();

      // Heart-shaped peach monkey face mask
      ctx.fillStyle = '#f9ddc6';
      ctx.beginPath();
      ctx.ellipse(-12, -6, 15, 16, -0.1, 0, Math.PI * 2);
      ctx.ellipse(12, -6, 15, 16, 0.1, 0, Math.PI * 2);
      ctx.ellipse(0, 8, 28, 17, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rosy cheeks
      ctx.fillStyle = 'rgba(244, 128, 146, 0.56)';
      ctx.beginPath();
      ctx.ellipse(-19, 6, 7.5, 4.8, 0, 0, Math.PI * 2);
      ctx.ellipse(19, 6, 7.5, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Eyes
      this._drawExpressiveEye(ctx, -12, -5, 0.9, false);
      this._drawExpressiveEye(ctx, 12, -5, 0.9, false);

      // Tiny nose & cheerful mouth
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(0, 2, 3, 2, 0, 0, Math.PI * 2);
      ctx.fill();

      this._drawCuteMouth(ctx, 0, 10, 1.0);
      ctx.restore();

      if (inWater) {
        ctx.strokeStyle = 'rgba(255, 254, 250, 0.85)';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-48, 20);
        ctx.quadraticCurveTo(0, 28, 52, 20);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. RABBIT — Adorable fluffy white bunny leaning on right stone ledge (exact match to assets/m03.jpg!)
    _drawRabbit(ctx, time) {
      const earWiggle = Math.sin(time * 2.8 + this.phase) * 0.06;
      const earDroop = (this.emotion === 'shy' || this.emotion === 'pout') ? 0.55 : 0;

      ctx.save();
      // Cute fluffy round body behind ledge
      const bodyG = ctx.createRadialGradient(-6, -4, 6, 0, 4, 42);
      bodyG.addColorStop(0, '#ffffff');
      bodyG.addColorStop(0.75, '#f6efe8');
      bodyG.addColorStop(1, '#ded3ca');
      ctx.fillStyle = bodyG;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;

      // Fluffy cotton tail on right!
      ctx.beginPath();
      ctx.arc(36, 18, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Main body
      ctx.beginPath();
      ctx.ellipse(4, 12, 36, 28, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.clip();
      this._applyFurTintOverlay(ctx, 6, 36);
      ctx.restore();
      ctx.stroke();

      // Cute paws leaning forward on the flat stone ledge
      const pawTap = this.emotion === 'sparkle' ? Math.sin(time * 8) * 3.5 : 0;
      ctx.fillStyle = '#fcf8f4';
      ctx.beginPath();
      ctx.ellipse(-32, 22 - pawTap, 14, 9, -0.25, 0, Math.PI * 2);
      ctx.ellipse(2, 28 + pawTap, 15, 9, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Fluffy round bunny head
      ctx.save();
      ctx.translate(-6, -24);

      // Tall pink-lined bunny ears!
      // Left ear
      ctx.save();
      ctx.translate(-10, -24);
      ctx.rotate(-0.18 + earWiggle - earDroop);
      ctx.fillStyle = '#fffcf9';
      ctx.beginPath();
      ctx.ellipse(0, -24, 11, 29, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f9c2cf';
      ctx.beginPath();
      ctx.ellipse(0, -22, 5.5, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Right ear
      ctx.save();
      ctx.translate(14, -22);
      ctx.rotate(0.45 - earWiggle + earDroop * 0.8);
      ctx.fillStyle = '#fffcf9';
      ctx.beginPath();
      ctx.ellipse(0, -25, 11, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f9c2cf';
      ctx.beginPath();
      ctx.ellipse(0, -23, 5.5, 21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Head circle (slightly fluffy cheeks)
      ctx.fillStyle = '#fffdf9';
      ctx.beginPath();
      ctx.ellipse(0, 0, 35, 29, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Soft pink cheek blushes
      ctx.fillStyle = 'rgba(248, 142, 166, 0.56)';
      ctx.beginPath();
      ctx.ellipse(-20, 8, 8, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(17, 10, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Eyes
      this._drawExpressiveEye(ctx, -14, -2, 0.92, false);
      this._drawExpressiveEye(ctx, 11, 0, 0.92, false);

      // Cute pink triangle nose & bunny smile
      ctx.fillStyle = '#e78798';
      ctx.beginPath();
      ctx.moveTo(-4, 4);
      ctx.lineTo(2, 4);
      ctx.lineTo(-1, 8);
      ctx.closePath();
      ctx.fill();
      this._drawCuteMouth(ctx, -1, 12, 0.92);

      ctx.restore();
      ctx.restore();
    }

    // 4. PENGUIN — Plump slate-blue & cream penguin visitor!
    _drawPenguin(ctx, time, inWater) {
      const flap = this.emotion === 'sparkle' ? Math.sin(time * 11) * 0.45
        : this.emotion === 'pout' ? Math.sin(time * 9) * 0.38
        : Math.sin(time * 2.5 + this.phase) * 0.08;
      ctx.save();

      // Plump rounded penguin body
      ctx.fillStyle = '#4e6785';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, -4, 34, 40, 0, 0, Math.PI * 2);
      ctx.fill();

      // Creamy white tummy + bath tint absorption
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#faf7f0';
      ctx.beginPath();
      ctx.ellipse(0, 6, 24, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      this._applyFurTintOverlay(ctx, 8, 36);
      ctx.restore();

      ctx.beginPath();
      ctx.ellipse(0, -4, 34, 40, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Flippers
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 31, -2);
        ctx.rotate(side * (0.35 + flap));
        ctx.fillStyle = '#4a627f';
        ctx.beginPath();
        ctx.ellipse(0, 8, 8, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Head white cheek patches
      ctx.fillStyle = '#faf7f0';
      ctx.beginPath();
      ctx.ellipse(-12, -20, 12, 13, 0, 0, Math.PI * 2);
      ctx.ellipse(12, -20, 12, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rosy cheeks
      ctx.fillStyle = this.emotion === 'pout' ? 'rgba(242, 108, 108, 0.58)' : 'rgba(246, 146, 166, 0.48)';
      ctx.beginPath();
      ctx.ellipse(-18, -14, 6.5, 4, 0, 0, Math.PI * 2);
      ctx.ellipse(18, -14, 6.5, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Eyes
      this._drawExpressiveEye(ctx, -12, -23, 0.85, false);
      this._drawExpressiveEye(ctx, 12, -23, 0.85, false);

      // Cute orange penguin beak
      ctx.fillStyle = '#f29938';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-7, -15);
      ctx.quadraticCurveTo(0, -21, 7, -15);
      ctx.quadraticCurveTo(0, -7, -7, -15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (inWater) {
        ctx.strokeStyle = 'rgba(255, 254, 250, 0.85)';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-40, 22);
        ctx.quadraticCurveTo(0, 30, 40, 22);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 5. RED PANDA — Cinnamon-rust visitor with striped fluffy tail & white cheeks!
    _drawRedPanda(ctx, time, inWater) {
      const wag = Math.sin(time * 3.1 + this.phase) * 0.14;
      ctx.save();

      // Fluffy striped tail curling behind!
      ctx.save();
      ctx.translate(-30, 12);
      ctx.rotate(-0.4 + wag);
      ctx.fillStyle = '#c86238';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.ellipse(-18, -8, 28, 13, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tail stripes
      ctx.fillStyle = '#733824';
      ctx.fillRect(-26, -15, 7, 16);
      ctx.fillRect(-12, -11, 7, 16);
      ctx.restore();

      // Body
      ctx.fillStyle = '#c96238';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 8, 34, 25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.clip();
      this._applyFurTintOverlay(ctx, 6, 30);
      ctx.restore();
      ctx.stroke();

      // Cute dark-brown paws resting at waterline
      ctx.fillStyle = '#4e332a';
      ctx.beginPath();
      ctx.ellipse(-22, 16, 11, 7, -0.2, 0, Math.PI * 2);
      ctx.ellipse(22, 16, 11, 7, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Head
      ctx.save();
      ctx.translate(0, -28);

      // Pointed white-rimmed ears
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#fff9f2';
        ctx.beginPath();
        ctx.moveTo(side * 16, -24);
        ctx.lineTo(side * 33, -36);
        ctx.lineTo(side * 30, -12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#c86238';
        ctx.beginPath();
        ctx.moveTo(side * 19, -22);
        ctx.lineTo(side * 29, -30);
        ctx.lineTo(side * 27, -14);
        ctx.closePath();
        ctx.fill();
      }

      // Main cinnamon head
      ctx.fillStyle = '#d46b3e';
      ctx.beginPath();
      ctx.ellipse(0, 0, 34, 27, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute white cheek tufts & muzzle
      ctx.fillStyle = '#fff9f0';
      ctx.beginPath();
      ctx.ellipse(-18, 6, 12, 9, -0.2, 0, Math.PI * 2);
      ctx.ellipse(18, 6, 12, 9, 0.2, 0, Math.PI * 2);
      ctx.ellipse(0, 9, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tiny white eyebrow dots
      ctx.beginPath();
      ctx.arc(-11, -11, 4, 0, Math.PI * 2);
      ctx.arc(11, -11, 4, 0, Math.PI * 2);
      ctx.fill();

      // Eyes
      this._drawExpressiveEye(ctx, -12, -2, 0.88, false);
      this._drawExpressiveEye(ctx, 12, -2, 0.88, false);

      // Little dark nose & smile
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(0, 4, 4, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      this._drawCuteMouth(ctx, 0, 11, 0.88);
      ctx.restore();

      if (inWater) {
        ctx.strokeStyle = 'rgba(255, 254, 250, 0.85)';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-42, 20);
        ctx.quadraticCurveTo(0, 28, 42, 20);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 6. FLUFFY LITTLE BIRD (Shima-enaga snow-fairy bird!)
    _drawBird(ctx, time) {
      const puff = this.emotion === 'pout' ? 1.2 : 1.0;
      const wingFlap = (this.state === 'flying_in' || this.state === 'flying_out')
        ? Math.sin(time * 24) * 0.9
        : (this.emotion === 'sparkle' ? Math.sin(time * 12) * 0.4 : 0.05);

      ctx.save();
      ctx.scale(this.facing * puff, puff);

      // Cute tail feather
      ctx.fillStyle = '#6c6874';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-14, 2);
      ctx.lineTo(-28, -5);
      ctx.lineTo(-24, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Plump cottonball white body
      ctx.fillStyle = '#fffdf9';
      ctx.beginPath();
      ctx.ellipse(0, 0, 17, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.clip();
      this._applyFurTintOverlay(ctx, 2, 18);
      ctx.restore();
      ctx.stroke();

      // Tiny wing
      ctx.save();
      ctx.translate(-3, 0);
      ctx.rotate(-wingFlap);
      ctx.fillStyle = '#dfd8d4';
      ctx.beginPath();
      ctx.ellipse(-2, 2, 9, 6, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Rosy cheek & tiny shiny eye
      ctx.fillStyle = 'rgba(248, 138, 160, 0.52)';
      ctx.beginPath();
      ctx.ellipse(6, 2, 3.5, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();

      this._drawExpressiveEye(ctx, 7, -3, 0.52, false);

      // Tiny beak
      ctx.fillStyle = '#f2a43b';
      ctx.beginPath();
      ctx.moveTo(14, -2);
      ctx.lineTo(20, 0);
      ctx.lineTo(14, 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    // Shared expressive eye renderer (handles sleepy, happy, sparkle, surprised, sneeze, pout, dizzy, shy!)
    _drawExpressiveEye(ctx, x, y, sc, isSideProfile) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      ctx.strokeStyle = INK;
      ctx.fillStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';

      if (this.emotion === 'sleepy' || this.isBlinking) {
        // Serene curved closed eye
        ctx.beginPath();
        ctx.arc(0, 1, 6.5, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      } else if (this.emotion === 'happy') {
        // Joyful smiling "^ ^" arc eye!
        ctx.beginPath();
        ctx.arc(0, 3, 6.5, 1.15 * Math.PI, 1.85 * Math.PI);
        ctx.stroke();
      } else if (this.emotion === 'sneeze' || this.sneezeWindup > 0) {
        // Scrunched "> <" sneeze eye!
        ctx.beginPath();
        ctx.moveTo(-5, -4);
        ctx.lineTo(3, 0);
        ctx.lineTo(-5, 4);
        ctx.stroke();
      } else if (this.emotion === 'dizzy') {
        // Cute animated spiral eye!
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        for (let a = 0; a < Math.PI * 4; a += 0.35) {
          const r = a * 0.58;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      } else if (this.emotion === 'sparkle') {
        // Big wide shiny starry eyes!
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-1.8, -1.8, 2.4, 0, Math.PI * 2);
        ctx.arc(2.0, 1.6, 1.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.emotion === 'pout') {
        // Cute grumpy eye with angled furrowed brow!
        ctx.beginPath();
        ctx.arc(0, 1, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(-1.2, -0.4, 1.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-6, -6);
        ctx.lineTo(6, -3);
        ctx.stroke();
      } else if (this.emotion === 'surprised') {
        // Wide cute O-eye
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Shy / soft gentle dot eye
        ctx.beginPath();
        ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(-1.3, -1.4, 1.4, 0, Math.PI * 2);
        ctx.fill();
        if (this.emotion === 'shy' && !isSideProfile) {
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-6, -5);
          ctx.lineTo(4, -7);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawCuteMouth(ctx, x, y, sc) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      if (this.emotion === 'happy' || this.emotion === 'sparkle') {
        ctx.fillStyle = '#d96e7d';
        ctx.beginPath();
        ctx.arc(0, -1, 7, 0.1 * Math.PI, 0.9 * Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (this.emotion === 'pout') {
        ctx.beginPath();
        ctx.arc(0, 5, 5, 1.15 * Math.PI, 1.85 * Math.PI);
        ctx.stroke();
      } else if (this.emotion === 'surprised' || this.emotion === 'sneeze') {
        ctx.fillStyle = '#d96e7d';
        ctx.beginPath();
        ctx.ellipse(0, 1, 4.5, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(-5, 0);
        ctx.quadraticCurveTo(0, 4.5, 5, 0);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawHeadTowel(ctx, time) {
      let tx = 0, ty = -62;
      if (this.species === 'capybara') { tx = -12; ty = -80; }
      else if (this.species === 'monkey') { tx = 2; ty = -66; }
      else if (this.species === 'rabbit') { tx = -6; ty = -54; }
      else if (this.species === 'penguin') { tx = 0; ty = -48; }
      else if (this.species === 'redpanda') { tx = 0; ty = -56; }

      ctx.save();
      ctx.translate(tx, ty + Math.sin(time * 2.2 + this.phase) * 1.2);
      ctx.rotate(Math.sin(time * 1.6 + this.phase) * 0.05);
      ctx.fillStyle = `rgb(${this.towelTint.r},${this.towelTint.g},${this.towelTint.b})`;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.roundRect(-20, -7, 40, 13, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e68aa6';
      ctx.fillRect(-16, -2, 32, 3);
      ctx.restore();
    }

    _drawFoamCrown(ctx, time) {
      let fx = 0, fy = -56;
      if (this.species === 'capybara') { fx = -16; fy = -76; }
      else if (this.species === 'monkey') { fx = 2; fy = -63; }
      else if (this.species === 'rabbit') { fx = -6; fy = -52; }
      else if (this.species === 'penguin') { fx = 0; fy = -46; }
      else if (this.species === 'redpanda') { fx = 0; fy = -53; }

      const s = Math.min(1, this.foamCrown);
      ctx.save();
      ctx.translate(fx, fy);
      ctx.scale(s, s);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.strokeStyle = 'rgba(155, 198, 232, 0.8)';
      ctx.lineWidth = 1.4;
      const puffs = [
        { x: -11, y: 2, r: 7 },
        { x: 0, y: -3, r: 9.5 },
        { x: 11, y: 2, r: 7.5 },
        { x: 5, y: -7 + Math.sin(time * 3) * 1, r: 5.5 },
      ];
      for (const p of puffs) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawEmotionFlourish(ctx, time) {
      // Pure visual emotion cues (sparkles, little hearts, soft puff cloud, sleep bubbles — ZERO text!)
      if (this.emotion === 'sparkle') {
        for (let i = 0; i < 3; i++) {
          const a = time * 2.2 + i * 2.1;
          const sx = Math.cos(a) * 44;
          const sy = -54 + Math.sin(a * 1.4) * 14;
          const sr = 4.5 + Math.sin(time * 7 + i) * 1.8;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.fillStyle = i % 2 === 0 ? '#fff6a6' : '#ffd2ef';
          ctx.beginPath();
          ctx.moveTo(0, -sr);
          ctx.quadraticCurveTo(0, 0, sr, 0);
          ctx.quadraticCurveTo(0, 0, 0, sr);
          ctx.quadraticCurveTo(0, 0, -sr, 0);
          ctx.quadraticCurveTo(0, 0, 0, -sr);
          ctx.fill();
          ctx.restore();
        }
      } else if (this.emotion === 'pout') {
        // Cute little rosy steam puff icon above head!
        const py = -74 - Math.abs(Math.sin(time * 5)) * 6;
        ctx.save();
        ctx.translate(22, py);
        ctx.fillStyle = 'rgba(255, 224, 228, 0.88)';
        ctx.strokeStyle = '#d46c7a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(-5, 2, 5.5, 0, Math.PI * 2);
        ctx.arc(3, -1, 6.5, 0, Math.PI * 2);
        ctx.arc(8, 4, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else if (this.emotion === 'sleepy' && this.species === 'capybara') {
        // Tiny translucent dreamy bubble expanding & shrinking by snout!
        const br = 4.5 + Math.sin(time * 1.8) * 2.2;
        ctx.save();
        ctx.fillStyle = 'rgba(225, 245, 255, 0.65)';
        ctx.strokeStyle = 'rgba(130, 180, 225, 0.75)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(-58, -42, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  class CharacterManager {
    constructor(sound) {
      this.sound = sound;
      this.animals = [];
      this.onSplashDroplets = null;
      this.onTowelDeposit = null;
      this.nextGuestTimer = 11; // first extra visitor arrives soon!
      this.visitorCycle = 0;

      // Initial cast matching assets/m03.jpg:
      // Capybara already soaking peacefully, Monkey already splashing left, Rabbit hopping in right away!
      const capy = new Animal('capybara', 'capybara', true);
      const monkey = new Animal('monkey', 'monkey', true);
      const rabbit = new Animal('rabbit', 'rabbit', false);
      rabbit.pathT = 0.62; // almost at the water when game starts -> lively opening motion!
      const pos = rabbit._sampleEntryPath(rabbit.pathT);
      rabbit.x = pos.x;
      rabbit.y = pos.y;
      rabbit.maxSoak = 78;
      monkey.maxSoak = 32; // So Monkey finishes a soak, shakes droplets, and leaves a colorful towel on the lodge shelf!

      this.animals.push(capy, monkey, rabbit);
    }

    canDepart(animal) {
      // Always keep Capybara + at least 2 other bathers so the bath never looks lonely
      if (animal.species === 'capybara') return false;
      const activeNonBirds = this.animals.filter((a) => a.species !== 'bird' && a.state === 'soaking');
      return activeNonBirds.length >= 3;
    }

    findFreeSpot(preferred) {
      const taken = new Set(this.animals.filter((a) => !a.removed && a.species !== 'bird').map((a) => a.spotKey));
      if (preferred && !taken.has(preferred)) return preferred;
      for (const k of ['guestA', 'guestB', 'monkey', 'rabbit']) {
        if (!taken.has(k)) return k;
      }
      return null;
    }

    spawnNextGuest(fluid) {
      const hasSpecies = (sp) => this.animals.some((a) => a.species === sp && !a.removed);

      // Occasionally bring the adorable Little Bird onto Capybara's head or mossy rim!
      if (!hasSpecies('bird') && (this.visitorCycle % 3 === 1 || fluid.specialMood === 'rainbow')) {
        const bird = new Animal('bird', 'guestA', false);
        const capy = this.animals.find((a) => a.species === 'capybara');
        if (capy && Math.random() < 0.65) {
          bird.perchHost = capy;
        } else {
          bird.targetX = 472;
          bird.targetY = 272;
        }
        bird.maxSoak = 24 + Math.random() * 14;
        this.animals.push(bird);
        this.visitorCycle++;
        return;
      }

      // Otherwise invite Penguin, Red Panda, or returning Rabbit/Monkey to an open spot
      const candidates = ['penguin', 'redpanda', 'rabbit', 'monkey'].filter((sp) => !hasSpecies(sp));
      if (candidates.length === 0) return;

      // Bias Penguin when soda/mint/blue, Red Panda when sunset/rainbow/sakura!
      let pick = candidates[this.visitorCycle % candidates.length];
      if ((fluid.specialMood === 'soda' || fluid.totals[2] > 0.05) && candidates.includes('penguin')) {
        pick = 'penguin';
      } else if ((fluid.specialMood === 'sunset' || fluid.specialMood === 'rainbow') && candidates.includes('redpanda')) {
        pick = 'redpanda';
      }

      const spotKey = this.findFreeSpot(pick === 'rabbit' ? 'rabbit' : pick === 'monkey' ? 'monkey' : null);
      if (!spotKey) return;
      const guest = new Animal(pick, spotKey, false);
      this.animals.push(guest);
      this.visitorCycle++;
    }

    // Celebrate special bath mood discovery!
    celebrateMood(mood) {
      for (const a of this.animals) {
        if (a.state !== 'soaking') continue;
        if (mood === 'rainbow') {
          a.setEmotion('sparkle', 5.0, null);
          a.bounce = 1.0;
        } else if (mood === 'sunset' && a.species === 'penguin') {
          a.setEmotion('pout', 3.5, null);
        } else if (mood === 'bubble' && a.species === 'capybara') {
          a.sneezeWindup = 0.55;
        } else {
          a.setEmotion('sparkle', 3.4, null);
        }
      }
    }

    reactToPourNear(wx, wy, pigmentIdx, fluid) {
      for (const a of this.animals) {
        if (a.state !== 'soaking') continue;
        const d = Math.hypot(a.x - wx, a.y - wy);
        if (d < 165) {
          a.onColorPour(pigmentIdx, fluid, this);
        }
      }
    }

    hitTest(wx, wy) {
      // Check front-to-back by y
      const sorted = [...this.animals].sort((a, b) => b.y - a.y);
      for (const a of sorted) {
        if (a.removed) continue;
        const r = a.getHitRadius();
        if (Math.hypot(wx - a.x, wy - (a.y - 16)) <= r) {
          return a;
        }
      }
      return null;
    }

    giveTowelTo(animal, fluid) {
      if (!animal) {
        // Pick a soaking animal without a towel yet (prefer Capybara first!)
        const pool = this.animals.filter((a) => a.state === 'soaking' && a.species !== 'bird');
        animal = pool.find((a) => !a.hasTowel && a.species === 'capybara')
              || pool.find((a) => !a.hasTowel)
              || pool[0];
      }
      if (animal) animal.onGiveTowel(fluid, this);
      return animal;
    }

    update(dt, time, fluid) {
      this.nextGuestTimer -= dt;
      if (this.nextGuestTimer <= 0) {
        this.spawnNextGuest(fluid);
        this.nextGuestTimer = 14 + Math.random() * 9;
      }

      for (let i = this.animals.length - 1; i >= 0; i--) {
        const a = this.animals[i];
        a.update(dt, time, fluid, this);
        if (a.removed) this.animals.splice(i, 1);
      }
    }

    // Draw animals sorted properly by depth (walking behind pool vs soaking in pool vs perched on ledge)
    drawWalkingBehind(ctx, time, fluid) {
      for (const a of this.animals) {
        if (a.state === 'walking_in' || a.state === 'walking_out') {
          a.draw(ctx, time, fluid);
        }
      }
    }

    drawInPool(ctx, time, fluid, scenery) {
      const inPool = this.animals
        .filter((a) => a.state !== 'walking_in' && a.state !== 'walking_out')
        .sort((a, b) => a.y - b.y);

      let drewLedge = false;
      for (const a of inPool) {
        // Draw Rabbit's flat stone ledge just before Rabbit (or at y ~ 455) so Rabbit leans naturally over it!
        if (!drewLedge && a.y > 450) {
          scenery.drawRabbitLedge(ctx);
          drewLedge = true;
        }
        a.draw(ctx, time, fluid);
      }
      if (!drewLedge) {
        scenery.drawRabbitLedge(ctx);
      }
    }
  }

  Onsen.CharacterManager = CharacterManager;
})();

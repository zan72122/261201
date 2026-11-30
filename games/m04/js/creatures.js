(function (global) {
  'use strict';

  const Garden = (global.Garden = global.Garden || {});
  const U = Garden.Utils;

  // =========================================================================
  // 1. Expressive Bumblebee (ミツバチ) — Pollination & Emotional Star of m04!
  // =========================================================================
  class Bee {
    constructor(x, y, id) {
      this.id = id;
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1; // 1 = right, -1 = left
      this.wingPhase = Math.random() * Math.PI * 2;
      this.bobPhase = Math.random() * Math.PI * 2;
      this.size = 0.92 + Math.random() * 0.2;

      // Emotional state machine:
      // 'curious' | 'flying' | 'nectar' | 'happy' | 'surprised' | 'grumpy' | 'guided' | 'napping' | 'waggle'
      this.mood = 'flying';
      this.moodTimer = 0;
      this.targetPlant = null;
      this.targetX = x;
      this.targetY = y;
      this.cheekPuff = 0; // 0..1 puffs up rosy & chubby while collecting nectar!
      this.pollenColor = null; // RGB carried from last visited flower
      this.pollenAmount = 0;   // 0..1 visible golden/colored pollen baskets
      this.wetness = 0;        // 0..1 splashed by water -> shakes dry grumpily!
      this.shakePhase = 0;
      this.trailTimer = 0;
      this.waggleTimer = 0;
      this.visitCount = 0;
    }

    splashWithWater() {
      if (this.mood === 'guided') return;
      this.wetness = 1.0;
      this.mood = 'grumpy';
      this.moodTimer = 2.6;
      this.targetPlant = null;
      this.cheekPuff = Math.max(0, this.cheekPuff - 0.3);
      // Fly up toward sunlit sky to shake dry!
      this.targetX = U.clamp(this.x + (Math.random() - 0.5) * 160, 120, 1100);
      this.targetY = Math.max(110, this.y - 110);
      Garden.Sound.playBeeVoice('grumpy');
    }

    tapSurprise(flowerMgr, world) {
      this.mood = 'surprised';
      this.moodTimer = 1.6;
      this.targetPlant = null;
      this.vx = (Math.random() > 0.5 ? 1 : -1) * 140;
      this.vy = -120;
      Garden.Sound.playBeeVoice('surprised');
      // Puff a little cloud of pollen sparkles!
      const col = this.pollenColor || { r: 255, g: 224, b: 96 };
      flowerMgr.spawnFragranceSparkles(this.x, this.y, col, 8);
      // Pick a new flower to zip toward next
      const blooms = flowerMgr.getBloomingPlants();
      if (blooms.length > 0) {
        const next = U.pick(blooms);
        const h = next.getHeadPosition(world);
        this.targetPlant = next;
        this.targetX = h.x;
        this.targetY = h.y - 12;
      }
    }

    celebrateFlower(plant, world) {
      if (this.mood === 'guided' || this.mood === 'grumpy') return;
      this.mood = 'happy';
      this.moodTimer = 3.2;
      this.targetPlant = plant;
      const h = plant.getHeadPosition(world);
      this.targetX = h.x;
      this.targetY = h.y - 24;
      Garden.Sound.playBeeVoice('happy');
    }

    releaseGuide(flowerMgr, world, creatures) {
      this.mood = 'happy';
      this.moodTimer = 1.8;
      // Check if dropped near any bud or flower -> immediate guided pollination!
      const plants = flowerMgr.getAllPlants();
      let closest = null;
      let bestD = 78 * (world.H / 800);
      for (let i = 0; i < plants.length; i++) {
        const p = plants[i];
        const h = p.getHeadPosition(world);
        const d = U.dist(this.x, this.y, h.x, h.y);
        if (d < bestD) {
          bestD = d;
          closest = p;
        }
      }
      if (closest) {
        this.wasPlayerGuided = true;
        this._interactWithPlant(closest, flowerMgr, world, creatures);
      }
    }

    _interactWithPlant(plant, flowerMgr, world, creatures) {
      const head = plant.getHeadPosition(world);
      if (plant.bloomed) {
        // Cross-pollinate if carrying pollen -> sparkle burst & gentle accent WITHOUT washing out the player's chosen flower color!
        if (this.pollenColor && this.pollenAmount > 0.25) {
          if (!plant.isPlayerSown && !plant.hasBeenBeeTinted) {
            plant.hasBeenBeeTinted = true;
            plant.mixColorFrom(this.pollenColor, 0.28, U.pick(['ombre', 'speckled']));
          } else {
            plant.pollinatedByColor = { ...this.pollenColor };
            plant.bloomFlash = Math.max(plant.bloomFlash, 0.7);
            plant.tapBounce = Math.max(plant.tapBounce, 0.55);
          }
          flowerMgr.spawnFragranceSparkles(head.x, head.y, this.pollenColor, 14);
          Garden.Sound.playPollinate();

          // Launch a glowing hybrid cotton-fluff seed into back furrows ONLY (never overwriting empty front furrows 2 & 3!)
          const backEmpties = world.plots.filter((p) => !p.isLawnPlot && !p.plant && p.furrowIndex <= 1).length;
          const now = world.time;
          if (backEmpties > 6 && flowerMgr.floatingSeeds.length === 0 && (now - creatures.lastBeeSeedTime > 38 || this.wasPlayerGuided)) {
            creatures.lastBeeSeedTime = now;
            const guided = !!this.wasPlayerGuided;
            this.wasPlayerGuided = false;
            flowerMgr.spawnFloatingHybridSeed(head.x, head.y, plant.species, {
              primaryColor: U.mixFloralColors(plant.primaryColor, this.pollenColor, 0.5),
              secondaryColor: { ...this.pollenColor },
              centerColor: { ...plant.centerColor },
              pattern: U.pick(['bicolor', 'ombre', 'speckled']),
              generation: Math.min(6, plant.generation + 1),
              isHybrid: true,
              fromBee: true
            }, !guided);
          }
        }
        // Collect sweet nectar & fresh pollen!
        this.pollenColor = { ...plant.primaryColor };
        this.pollenAmount = 1.0;
        this.mood = 'nectar';
        this.moodTimer = 2.0 + Math.random() * 1.1;
        this.targetPlant = plant;
        this.visitCount++;
        Garden.Sound.playBeeVoice('nectar');
      } else if (plant.growth >= 0.22 && this.pollenColor && this.pollenAmount > 0.2) {
        // Pollen delivered to a sprout/bud -> boosts growth & adds subtle accent while keeping player's chosen seed color unmistakable!
        const mixStrength = plant.isPlayerSown ? 0.10 : 0.45;
        plant.mixColorFrom(this.pollenColor, mixStrength, plant.isPlayerSown ? 'speckled' : 'bicolor');
        plant.growth = Math.min(0.99, plant.growth + 0.28);
        plant.waterTotal = Math.max(plant.waterTotal, 0.50);
        this.pollenAmount = Math.max(0.25, this.pollenAmount - 0.35);
        this.mood = 'happy';
        this.moodTimer = 1.5;
        flowerMgr.spawnFragranceSparkles(head.x, head.y, this.pollenColor, 14);
        Garden.Sound.playPollinate();
      } else {
        this.mood = 'curious';
        this.moodTimer = 1.3;
      }
    }

    _pickNextDestination(flowerMgr, world) {
      const blooms = flowerMgr.getBloomingPlants();
      const buds = flowerMgr.getGrowingPlants();

      // If carrying pollen and there's a growing bud, high chance to cross-pollinate it!
      if (this.pollenColor && this.pollenAmount > 0.35 && buds.length > 0 && Math.random() < 0.58) {
        const bud = U.pick(buds);
        this.targetPlant = bud;
        const h = bud.getHeadPosition(world);
        this.targetX = h.x;
        this.targetY = h.y - 12;
        this.mood = 'flying';
        return;
      }

      if (blooms.length > 0) {
        // Prefer a different flower than the current one
        const choices = blooms.length > 1 ? blooms.filter((b) => b !== this.targetPlant) : blooms;
        const next = U.pick(choices);
        this.targetPlant = next;
        const h = next.getHeadPosition(world);
        this.targetX = h.x;
        this.targetY = h.y - 14;
        this.mood = 'flying';
        return;
      }

      // If no blooms exist yet, drift curiously around border wildflowers or sprouts
      this.targetPlant = null;
      this.mood = 'curious';
      this.moodTimer = 3.0 + Math.random() * 2.0;
      this.targetX = world.W * (0.16 + Math.random() * 0.68);
      this.targetY = world.H * (0.36 + Math.random() * 0.36);
    }

    update(dt, world, flowerMgr, creatures) {
      const wingSpeed = this.mood === 'napping' ? 4 : (this.mood === 'grumpy' || this.mood === 'surprised' ? 54 : 36);
      this.wingPhase += dt * wingSpeed;
      this.bobPhase += dt * 3.8;
      this.moodTimer = Math.max(0, this.moodTimer - dt);

      // Emit iconic golden-white stardust pollen sparkles while flying (signature visual of m04.jpg!)
      this.trailTimer -= dt;
      if (this.trailTimer <= 0 && this.mood !== 'napping') {
        const hasPollen = this.pollenAmount > 0.1;
        this.trailTimer = this.mood === 'guided' || this.mood === 'waggle' ? 0.045 : (hasPollen ? 0.075 : 0.16);
        const col = hasPollen && Math.random() < 0.45 ? this.pollenColor : { r: 255, g: 244, b: 178 };
        creatures.spawnPollenTrail(this.x - this.facing * 10, this.y + 4, col, hasPollen ? 1.0 : 0.55);
      }

      if (this.mood === 'guided') {
        this.cheekPuff = U.lerp(this.cheekPuff, 0.35, dt * 4);
        return;
      }

      if (this.mood === 'grumpy') {
        this.shakePhase += dt * 36;
        this.wetness = Math.max(0, this.wetness - dt * 0.4);
        // Move toward sunlit sky while shaking dry
        this.vx += ((this.targetX - this.x) * 2.0 - this.vx * 2.5) * dt;
        this.vy += ((this.targetY - this.y) * 2.0 - this.vy * 2.5) * dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        if (Math.random() < dt * 10) {
          creatures.spawnWaterShakeDrop(this.x, this.y);
        }
        if (this.moodTimer <= 0) {
          this.wetness = 0;
          this._pickNextDestination(flowerMgr, world);
        }
        return;
      }

      if (this.mood === 'surprised') {
        this.vx *= Math.pow(0.18, dt);
        this.vy *= Math.pow(0.18, dt);
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        if (this.moodTimer <= 0) {
          this.mood = 'flying';
          if (!this.targetPlant) this._pickNextDestination(flowerMgr, world);
        }
        return;
      }

      if (this.mood === 'waggle') {
        this.waggleTimer += dt * 4.2;
        const wx = this.targetX + Math.sin(this.waggleTimer) * 42;
        const wy = this.targetY + Math.sin(this.waggleTimer * 2) * 18;
        this.facing = Math.cos(this.waggleTimer) >= 0 ? 1 : -1;
        this.x += (wx - this.x) * Math.min(1, dt * 6);
        this.y += (wy - this.y) * Math.min(1, dt * 6);
        if (this.moodTimer <= 0) {
          this._pickNextDestination(flowerMgr, world);
        }
        return;
      }

      if (this.mood === 'napping') {
        if (this.targetPlant) {
          const h = this.targetPlant.getHeadPosition(world);
          this.x = U.lerp(this.x, h.x, dt * 5);
          this.y = U.lerp(this.y, h.y - 4, dt * 5);
        }
        this.cheekPuff = U.lerp(this.cheekPuff, 0.7, dt * 2);
        if (this.moodTimer <= 0) {
          this._pickNextDestination(flowerMgr, world);
        }
        return;
      }

      if (this.mood === 'nectar') {
        if (this.targetPlant) {
          const h = this.targetPlant.getHeadPosition(world);
          this.x = U.lerp(this.x, h.x + Math.sin(this.bobPhase * 2.2) * 4, dt * 6);
          this.y = U.lerp(this.y, h.y - 10 + Math.cos(this.bobPhase * 3.1) * 3, dt * 6);
        }
        // Puff up cheeks contentedly while sipping nectar!
        this.cheekPuff = U.lerp(this.cheekPuff, 1.0, dt * 3.2);
        if (this.moodTimer <= 0) {
          // Occasional cozy nap during golden hour or after several visits
          const goldenHour = Math.sin(world.dayPhase * Math.PI * 2 - 0.6) * 0.5 + 0.5;
          if (goldenHour > 0.68 && this.targetPlant && this.targetPlant.bloomed && Math.random() < 0.22) {
            this.mood = 'napping';
            this.moodTimer = 5.5;
          } else if (this.visitCount >= 3 && Math.random() < 0.25) {
            // Adorable figure-8 waggle dance!
            this.mood = 'waggle';
            this.moodTimer = 3.8;
            this.targetX = U.clamp(this.x, world.W * 0.2, world.W * 0.8);
            this.targetY = U.clamp(this.y - 55, world.H * 0.26, world.H * 0.58);
            this.visitCount = 0;
          } else {
            this._pickNextDestination(flowerMgr, world);
          }
        }
        return;
      }

      if (this.mood === 'happy' && this.targetPlant) {
        const h = this.targetPlant.getHeadPosition(world);
        const orbAng = world.time * 4.5 + this.id;
        const ox = h.x + Math.cos(orbAng) * 28;
        const oy = h.y - 20 + Math.sin(orbAng * 1.5) * 12;
        this.facing = ox >= this.x ? 1 : -1;
        this.x += (ox - this.x) * Math.min(1, dt * 5);
        this.y += (oy - this.y) * Math.min(1, dt * 5);
        this.cheekPuff = U.lerp(this.cheekPuff, 0.5, dt * 2.5);
        if (this.moodTimer <= 0) {
          this._interactWithPlant(this.targetPlant, flowerMgr, world, creatures);
        }
        return;
      }

      // Flying / Curious smoothly toward target
      this.cheekPuff = U.lerp(this.cheekPuff, this.pollenAmount * 0.35, dt * 1.5);
      if (this.targetPlant) {
        const h = this.targetPlant.getHeadPosition(world);
        this.targetX = h.x;
        this.targetY = h.y - 12;
      }
      const dx = this.targetX - this.x;
      const dy = this.targetY - this.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (Math.abs(dx) > 4) this.facing = dx >= 0 ? 1 : -1;

      const maxSpd = 145 * (world.W / 1280);
      const desiredVx = d > 1 ? (dx / d) * Math.min(maxSpd, d * 2.4) : 0;
      const desiredVy = d > 1 ? (dy / d) * Math.min(maxSpd, d * 2.4) + Math.sin(this.bobPhase) * 22 : 0;
      this.vx += (desiredVx - this.vx) * Math.min(1, dt * 3.8);
      this.vy += (desiredVy - this.vy) * Math.min(1, dt * 3.8);
      this.x += this.vx * dt;
      this.y += this.vy * dt;

      if (d < 18) {
        if (this.targetPlant) {
          this._interactWithPlant(this.targetPlant, flowerMgr, world, creatures);
        } else {
          this._pickNextDestination(flowerMgr, world);
        }
      }
    }

    draw(ctx, world) {
      const s = this.size * Math.min(world.W / 1280, world.H / 800) * 1.05;
      const shakeX = this.mood === 'grumpy' ? Math.sin(this.shakePhase) * 4.5 : 0;
      const bobY = this.mood === 'napping' ? 0 : Math.sin(this.bobPhase) * 3.2;

      ctx.save();
      ctx.translate(this.x + shakeX, this.y + bobY);
      ctx.scale(this.facing * s, s);

      // Soft warm glow around busy pollinating bee
      if (this.pollenAmount > 0.25 || this.mood === 'happy' || this.mood === 'waggle') {
        const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
        g.addColorStop(0, 'rgba(255, 245, 178, 0.36)');
        g.addColorStop(1, 'rgba(255, 245, 178, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.fill();
      }

      // Back translucent veined wing
      const wingFlap = Math.sin(this.wingPhase) * 0.45;
      ctx.save();
      ctx.translate(-3, -10);
      ctx.rotate(-0.45 + wingFlap);
      ctx.fillStyle = 'rgba(255, 254, 248, 0.72)';
      ctx.strokeStyle = U.INK.soft;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(-4, -9, 7.5, 12.5, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Tiny dangling fuzzy legs + colored pollen baskets on hind leg!
      ctx.strokeStyle = U.INK.dark;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      [-6, -1, 4].forEach((lx, i) => {
        ctx.beginPath();
        ctx.moveTo(lx, 9);
        ctx.lineTo(lx - 2 + i * 0.5, 15);
        ctx.stroke();
      });
      if (this.pollenAmount > 0.15) {
        const pCol = this.pollenColor || { r: 255, g: 215, b: 64 };
        ctx.fillStyle = U.rgbStr(pCol);
        ctx.strokeStyle = U.INK.soft;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(-6, 12.5, 3.2 + this.pollenAmount * 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Cute tiny stinger nub (rounded storybook tail)
      ctx.fillStyle = '#33261b';
      ctx.beginPath();
      ctx.moveTo(-15, 0);
      ctx.lineTo(-19, 2);
      ctx.lineTo(-15, 4);
      ctx.closePath();
      ctx.fill();

      // Plump fuzzy round golden-yellow bumblebee body
      const bodyGrad = ctx.createRadialGradient(4, -5, 2, 0, 0, 18);
      bodyGrad.addColorStop(0, '#ffea75');
      bodyGrad.addColorStop(0.65, '#f6c332');
      bodyGrad.addColorStop(1, '#d89a1c');
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = U.INK.dark;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 16.5, 13.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Velvet dark-brown bumblebee stripes clipped inside body
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#36271c';
      ctx.fillRect(-13, -16, 5.2, 32);
      ctx.fillRect(-3.5, -16, 5.2, 32);
      ctx.restore();
      ctx.stroke();

      // Front translucent wing with delicate veins
      ctx.save();
      ctx.translate(1, -9);
      ctx.rotate(-0.2 - wingFlap * 1.15);
      ctx.fillStyle = 'rgba(255, 255, 252, 0.84)';
      ctx.strokeStyle = U.INK.soft;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.ellipse(-2, -10, 8.2, 13.5, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(90, 74, 58, 0.25)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(0, -1);
      ctx.lineTo(-3, -18);
      ctx.stroke();
      ctx.restore();

      // Curly cute antennae
      ctx.strokeStyle = U.INK.dark;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(10, -8);
      ctx.quadraticCurveTo(15, -16, 19, -14);
      ctx.moveTo(12, -6);
      ctx.quadraticCurveTo(18, -12, 21, -9);
      ctx.stroke();
      ctx.fillStyle = U.INK.dark;
      ctx.beginPath();
      ctx.arc(19, -14, 1.5, 0, Math.PI * 2);
      ctx.arc(21, -9, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Expressive face (eyes, eyebrows, puffed rosy cheeks!)
      // Puffed rosy cheek when sipping nectar or super happy!
      const cheekR = 2.6 + this.cheekPuff * 3.8;
      ctx.fillStyle = `rgba(244, 128, 138, ${(0.45 + this.cheekPuff * 0.45).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(9.5, 4.5, cheekR * 1.25, cheekR, 0, 0, Math.PI * 2);
      ctx.fill();

      if (this.mood === 'surprised') {
        // Wide O_O eyes!
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = U.INK.dark;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(10.5, -2.5, 4.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#251a12';
        ctx.beginPath();
        ctx.arc(11.5, -2.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
        // Little open 'o' mouth
        ctx.beginPath();
        ctx.arc(13.5, 4.5, 2.0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (this.mood === 'grumpy') {
        // Furrowed >_< wet grumpy brows!
        ctx.strokeStyle = U.INK.dark;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(7.5, -5);
        ctx.lineTo(13.5, -2);
        ctx.lineTo(8.0, 0.5);
        ctx.stroke();
        // Little pouty mouth
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(13, 5.5, 2.4, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      } else if (this.mood === 'happy' || this.mood === 'nectar' || this.mood === 'waggle') {
        // Joyful crescent ^_^ eye
        ctx.strokeStyle = U.INK.dark;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(10.5, -1.5, 3.0, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        // Sweet smile
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(12.5, 2.5, 2.5, 0.15, Math.PI * 0.85);
        ctx.stroke();
      } else if (this.mood === 'napping') {
        // Cozy closed sleeping eye
        ctx.strokeStyle = U.INK.dark;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(10.5, -2, 2.8, 0.1, Math.PI - 0.1);
        ctx.stroke();
      } else {
        // Curious bright twinkling storybook eye
        ctx.fillStyle = '#281d15';
        ctx.beginPath();
        ctx.arc(10.5, -2.5, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(11.3, -3.4, 1.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = U.INK.dark;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(12.2, 2.5, 2.0, 0.2, Math.PI * 0.78);
        ctx.stroke();
      }

      ctx.restore();

      // Cozy floating bubble when napping (pure bubble shapes, ZERO 'Z' letters!)
      if (this.mood === 'napping') {
        const bProg = (world.time * 0.7 + this.id) % 1;
        ctx.save();
        ctx.globalAlpha = (1 - bProg) * 0.7;
        ctx.fillStyle = 'rgba(225, 245, 255, 0.85)';
        ctx.strokeStyle = 'rgba(110, 150, 185, 0.6)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(this.x + this.facing * (12 + bProg * 8), this.y - 10 - bProg * 22, 3 + bProg * 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // =========================================================================
  // 2. Guardian Little Bird (番人の小鳥) perched on the cozy shed!
  // =========================================================================
  class GuardianBird {
    constructor(isFriend) {
      this.isFriend = !!isFriend;
      this.active = !isFriend; // Second duet bird arrives when garden blossoms richly!
      this.x = 0;
      this.y = 0;
      this.homeX = 0;
      this.homeY = 0;
      this.mood = 'curious'; // 'curious' | 'singing' | 'excited' | 'grumpy' | 'sheltering'
      this.moodTimer = 0;
      this.hopY = 0;
      this.hopPhase = 0;
      this.headTilt = 0;
      this.beakOpen = 0;
      this.wingFlap = 0;
      this.singCooldown = 7 + Math.random() * 6;
      this.notes = []; // Pure custom-drawn vector musical note icons (no text!)
      this.facing = 1;
    }

    syncHome(world) {
      const s = world.shed.scale;
      if (!this.isFriend) {
        // Perched on the roof ridge / wooden fence right beside shed
        this.homeX = world.shed.x + 18 * s;
        this.homeY = world.shed.y - 26 * s;
      } else {
        this.homeX = world.shed.x + 42 * s;
        this.homeY = world.shed.y + 18 * s;
      }
      if (this.x === 0) {
        this.x = this.homeX;
        this.y = this.homeY;
      }
    }

    reactToBloom(bloomCount) {
      if (!this.active) return;
      this.mood = 'singing';
      this.moodTimer = 2.6 + Math.min(2.0, bloomCount * 0.08);
      this.wingFlap = 1.0;
      Garden.Sound.playBirdSong(bloomCount, 'happy');
      this._emitNotes(bloomCount >= 12 ? 3 : 2);
    }

    reactToSeeds() {
      if (!this.active || this.mood === 'grumpy') return;
      this.mood = 'excited';
      this.moodTimer = 1.6;
      this.wingFlap = 0.8;
    }

    reactToWaterSplash() {
      if (!this.active) return;
      this.mood = 'grumpy';
      this.moodTimer = 2.4;
      this.wingFlap = 1.0;
      Garden.Sound.playBirdSong(1, 'grumpy');
    }

    tapSing(bloomCount) {
      if (!this.active) return;
      this.mood = 'singing';
      this.moodTimer = 2.8;
      this.wingFlap = 1.0;
      Garden.Sound.playBirdSong(bloomCount, 'happy');
      this._emitNotes(Math.min(5, 2 + Math.floor(bloomCount / 5)));
    }

    _emitNotes(count) {
      const colors = ['#f27a8a', '#f7b940', '#7c9cf2', '#a87de8', '#6dc48c'];
      for (let i = 0; i < count; i++) {
        this.notes.push({
          x: this.x + this.facing * 12,
          y: this.y - 12,
          vx: this.facing * (14 + Math.random() * 18) + (Math.random() - 0.5) * 14,
          vy: -24 - Math.random() * 18,
          life: 1.8 + Math.random() * 0.7,
          maxLife: 2.2,
          kind: i % 2, // 0 = single eighth note, 1 = beamed pair
          color: colors[Math.floor(Math.random() * colors.length)],
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    update(dt, world, bloomCount) {
      if (this.isFriend && !this.active && bloomCount >= 9) {
        this.active = true;
        this.x = -30;
        this.y = world.H * 0.18;
        this.reactToBloom(bloomCount);
      }
      if (!this.active) return;

      this.syncHome(world);
      const isRaining = world.clouds.some((c) => c.rainTimer > 0 && Math.abs(c.x - world.shed.x) < world.W * 0.35);

      // Glide softly toward home perch (or duck under shed eaves during rain!)
      const targetX = isRaining && !this.isFriend ? world.shed.x + 6 * world.shed.scale : this.homeX;
      const targetY = isRaining && !this.isFriend ? world.shed.y - 7 * world.shed.scale : this.homeY;
      this.x += (targetX - this.x) * Math.min(1, dt * 3.5);
      this.y += (targetY - this.y) * Math.min(1, dt * 3.5);

      if (isRaining && this.mood !== 'grumpy') {
        this.mood = 'sheltering';
      } else if (this.mood === 'sheltering' && !isRaining) {
        this.mood = 'curious';
      }

      this.moodTimer = Math.max(0, this.moodTimer - dt);
      if (this.moodTimer <= 0 && this.mood !== 'sheltering') {
        this.mood = 'curious';
      }

      // Spontaneous singing: the livelier the flower garden, the more often & joyfully it sings!
      this.singCooldown -= dt * (1 + bloomCount * 0.055);
      if (this.singCooldown <= 0 && this.mood === 'curious') {
        this.singCooldown = Math.max(4.5, 13 - bloomCount * 0.35) + Math.random() * 4;
        this.mood = 'singing';
        this.moodTimer = 2.4;
        this._emitNotes(bloomCount >= 10 ? 3 : 1);
        Garden.Sound.playBirdSong(bloomCount, 'happy');
      }

      // Animation kinematics
      if (this.mood === 'singing' || this.mood === 'excited') {
        this.hopPhase += dt * 11;
        this.hopY = Math.abs(Math.sin(this.hopPhase)) * 7;
        this.beakOpen = Math.abs(Math.sin(world.time * 13)) * 0.7;
        this.headTilt = Math.sin(world.time * 5) * 0.14;
      } else if (this.mood === 'grumpy') {
        this.hopPhase += dt * 24;
        this.hopY = Math.abs(Math.sin(this.hopPhase)) * 3;
        this.beakOpen = 0.4;
        this.headTilt = Math.sin(this.hopPhase) * 0.22;
      } else {
        this.hopY = U.lerp(this.hopY, 0, dt * 8);
        this.beakOpen = U.lerp(this.beakOpen, 0, dt * 10);
        this.headTilt = Math.sin(world.time * 1.4 + (this.isFriend ? 2 : 0)) * 0.16;
      }
      this.wingFlap = Math.max(0, this.wingFlap - dt * 1.8);

      // Update floating painted music note icons
      for (let i = this.notes.length - 1; i >= 0; i--) {
        const n = this.notes[i];
        n.x += (n.vx + Math.sin(world.time * 4 + n.phase) * 10) * dt;
        n.y += n.vy * dt;
        n.life -= dt;
        if (n.life <= 0) this.notes.splice(i, 1);
      }
    }

    draw(ctx, world) {
      if (!this.active) return;
      const s = world.shed.scale * 1.15;

      ctx.save();
      ctx.translate(this.x, this.y - this.hopY);
      ctx.scale(this.facing * s, s);

      // Tiny bird feet on roof/fence
      ctx.strokeStyle = '#70492b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-3, 8);
      ctx.lineTo(-3, 13);
      ctx.moveTo(3, 8);
      ctx.lineTo(3, 13);
      ctx.stroke();

      // Tail feathers
      ctx.fillStyle = this.isFriend ? '#e2984b' : '#4a85b8';
      ctx.strokeStyle = U.INK.dark;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-10, 1);
      ctx.lineTo(-22, -4 + Math.sin(world.time * 6) * 1.5);
      ctx.lineTo(-19, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Plump round storybook songbird body
      const bodyCol = this.isFriend ? '#f4b860' : '#64a3d6';
      const bellyCol = this.isFriend ? '#fff1cf' : '#f4e6d2';
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12.5, 10.5, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Warm cream/peach chest
      ctx.fillStyle = bellyCol;
      ctx.beginPath();
      ctx.ellipse(4, 2.5, 7.5, 7.2, 0.1, 0, Math.PI * 2);
      ctx.fill();

      // Flapping little wing
      ctx.save();
      ctx.translate(-2, -1);
      ctx.rotate(-0.15 - Math.sin(world.time * 22) * this.wingFlap * 0.75);
      ctx.fillStyle = this.isFriend ? '#dc8c3e' : '#4d87ba';
      ctx.beginPath();
      ctx.ellipse(-2, 2, 8.2, 5.2, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Expressive tilted head
      ctx.save();
      ctx.translate(6, -7);
      ctx.rotate(this.headTilt);
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.arc(0, 0, 8.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute tuft on top of head
      ctx.beginPath();
      ctx.moveTo(-2, -7.5);
      ctx.quadraticCurveTo(-5, -13, 0, -10.5);
      ctx.quadraticCurveTo(1, -14, 3, -7.5);
      ctx.fill();
      ctx.stroke();

      // Beak (opens while singing!)
      ctx.fillStyle = '#f2a23a';
      ctx.beginPath();
      ctx.moveTo(7, -2);
      ctx.lineTo(14.5, -1 - this.beakOpen * 3.5);
      ctx.lineTo(7, 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (this.beakOpen > 0.12) {
        ctx.beginPath();
        ctx.moveTo(7, 0.5);
        ctx.lineTo(13, 2.5 + this.beakOpen * 3.5);
        ctx.lineTo(7, 2.8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Rosy cheek
      ctx.fillStyle = 'rgba(242, 128, 134, 0.55)';
      ctx.beginPath();
      ctx.arc(3.5, 2.2, 2.4, 0, Math.PI * 2);
      ctx.fill();

      // Eye expression!
      if (this.mood === 'singing') {
        ctx.strokeStyle = U.INK.dark;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(3.2, -1.5, 2.4, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      } else if (this.mood === 'grumpy') {
        ctx.strokeStyle = U.INK.dark;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(0.8, -4.0);
        ctx.lineTo(5.6, -1.5);
        ctx.stroke();
        ctx.fillStyle = '#251a12';
        ctx.beginPath();
        ctx.arc(3.2, -0.5, 1.7, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#251a12';
        ctx.beginPath();
        ctx.arc(3.2, -1.5, 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(3.8, -2.2, 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.restore();

      // Custom-drawn vector musical note shapes (pure shapes, zero font/text!)
      for (let i = 0; i < this.notes.length; i++) {
        const n = this.notes[i];
        ctx.save();
        ctx.globalAlpha = U.clamp(n.life / n.maxLife, 0, 0.9);
        ctx.translate(n.x, n.y);
        ctx.fillStyle = n.color;
        ctx.strokeStyle = n.color;
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        if (n.kind === 0) {
          ctx.beginPath();
          ctx.ellipse(0, 0, 3.8, 2.8, -0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(3, -1);
          ctx.lineTo(3, -12);
          ctx.quadraticCurveTo(9, -11, 8, -6);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.ellipse(-4, 1, 3.3, 2.4, -0.3, 0, Math.PI * 2);
          ctx.ellipse(5, -1, 3.3, 2.4, -0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(-1.2, 0);
          ctx.lineTo(-1.2, -11);
          ctx.lineTo(7.8, -13);
          ctx.lineTo(7.8, -2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  // =========================================================================
  // 3. Watercolor Butterflies (Monarch, Blue Adonis, Lemon, Rare Rainbow!)
  // =========================================================================
  const BUTTERFLY_TYPES = {
    monarch: { upper: '#f39832', lower: '#f8be4c', trim: '#38281c', spot: '#fff7e0' },
    blue:    { upper: '#6fb4ee', lower: '#a8d5f7', trim: '#344768', spot: '#eef7ff' },
    lemon:   { upper: '#f6e780', lower: '#fcf2b0', trim: '#63532c', spot: '#ffffff' },
    rose:    { upper: '#f598b4', lower: '#fbc6d6', trim: '#593346', spot: '#fff5f8' },
    rainbow: { upper: '#f48fb1', lower: '#81d4fa', trim: '#5c4b7d', spot: '#fff59d', iridescent: true }
  };

  class Butterfly {
    constructor(x, y, variant) {
      this.x = x;
      this.y = y;
      this.variant = variant || 'monarch';
      this.palette = BUTTERFLY_TYPES[this.variant];
      this.wingPhase = Math.random() * Math.PI * 2;
      this.vx = 0;
      this.vy = 0;
      this.targetX = x;
      this.targetY = y;
      this.perchTimer = 0;
      this.facing = 1;
      this.scale = 0.85 + Math.random() * 0.25;
      this.loopTimer = 0;
    }

    tapFlutter(flowerMgr) {
      this.perchTimer = 0;
      this.loopTimer = 1.6;
      Garden.Sound.playPetalTap(6);
      const col = U.hexToRgb(this.palette.upper);
      flowerMgr.spawnFragranceSparkles(this.x, this.y, col, 9);
    }

    update(dt, world, flowerMgr) {
      if (this.perchTimer > 0) {
        this.perchTimer -= dt;
        this.wingPhase += dt * 3.2; // Gently opening & closing wings while perched
        return;
      }

      this.wingPhase += dt * (this.loopTimer > 0 ? 18 : 11.5);
      if (this.loopTimer > 0) {
        this.loopTimer -= dt;
        this.x += Math.cos(world.time * 6) * 85 * dt;
        this.y += (Math.sin(world.time * 12) * 45 - 25) * dt;
        return;
      }

      const dx = this.targetX - this.x;
      const dy = this.targetY - this.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (Math.abs(dx) > 5) this.facing = dx >= 0 ? 1 : -1;

      if (d < 22) {
        const blooms = flowerMgr.getBloomingPlants();
        const buds = flowerMgr.getGrowingPlants();
        if (buds.length > 0 && Math.random() < 0.35) {
          // Butterfly gently dusts a growing bud, helping it bloom!
          const bud = U.pick(buds);
          const h = bud.getHeadPosition(world);
          bud.growth = Math.min(0.99, bud.growth + 0.16);
          flowerMgr.spawnFragranceSparkles(h.x, h.y, U.hexToRgb(this.palette.upper), 7);
          this.targetX = h.x;
          this.targetY = h.y - 12;
          this.perchTimer = 1.6;
        } else if (blooms.length > 0 && Math.random() < 0.55) {
          const b = U.pick(blooms);
          const h = b.getHeadPosition(world);
          this.targetX = h.x;
          this.targetY = h.y - 10;
          this.perchTimer = 1.8 + Math.random() * 2.2;
        } else {
          this.targetX = world.W * (0.12 + Math.random() * 0.76);
          this.targetY = world.H * (0.20 + Math.random() * 0.48);
        }
      }

      const spd = 75 * (world.W / 1280);
      const dvx = d > 1 ? (dx / d) * spd : 0;
      const dvy = d > 1 ? (dy / d) * spd + Math.sin(this.wingPhase * 0.6) * 28 : 0;
      this.vx += (dvx - this.vx) * Math.min(1, dt * 2.5);
      this.vy += (dvy - this.vy) * Math.min(1, dt * 2.5);
      this.x += this.vx * dt;
      this.y += this.vy * dt;

      if (this.palette.iridescent && Math.random() < dt * 7) {
        flowerMgr.spawnFragranceSparkles(this.x, this.y, { r: 255, g: 242, b: 205 }, 1);
      }
    }

    draw(ctx, world) {
      const s = this.scale * Math.min(world.W / 1280, world.H / 800) * 1.1;
      const flap = 0.28 + Math.abs(Math.sin(this.wingPhase)) * 0.78;
      const pal = this.palette;

      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.vx * 0.0025);
      ctx.scale(this.facing * s, s);

      // Left & right painted watercolor wings
      [-1, 1].forEach((side) => {
        ctx.save();
        ctx.scale(side === 1 ? flap : flap * 0.72, 1);

        // Upper forewing
        ctx.fillStyle = pal.iridescent
          ? `hsl(${(world.time * 45 + (side === 1 ? 0 : 40)) % 360}, 78%, 76%)`
          : pal.upper;
        ctx.strokeStyle = pal.trim;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -1);
        ctx.bezierCurveTo(side * 10, -18, side * 24, -14, side * 19, 1);
        ctx.quadraticCurveTo(side * 10, 4, 0, 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Lower hindwing
        ctx.fillStyle = pal.iridescent
          ? `hsl(${(world.time * 45 + 140) % 360}, 78%, 80%)`
          : pal.lower;
        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.bezierCurveTo(side * 14, 3, side * 15, 16, side * 4, 13);
        ctx.quadraticCurveTo(side * 1, 8, 0, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Wing accent dots
        ctx.fillStyle = pal.spot;
        ctx.beginPath();
        ctx.arc(side * 13, -7, 2.2, 0, Math.PI * 2);
        ctx.arc(side * 8, 7, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Slender butterfly body & curled antennae
      ctx.fillStyle = pal.trim;
      ctx.beginPath();
      ctx.ellipse(0, 2, 2.0, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.trim;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-0.5, -6);
      ctx.quadraticCurveTo(-5, -12, -7, -11);
      ctx.moveTo(0.5, -6);
      ctx.quadraticCurveTo(5, -12, 7, -11);
      ctx.stroke();

      ctx.restore();
    }
  }

  // =========================================================================
  // 4. Cute Storybook Polka-Dot Ladybug (テントウムシ)
  // =========================================================================
  class Ladybug {
    constructor(plant, world) {
      this.plant = plant;
      this.climbT = 0.2;
      this.dir = 1;
      this.x = plant.x;
      this.y = plant.y;
      this.flying = false;
      this.targetPlant = null;
      this.flyT = 0;
      this.startX = this.x;
      this.startY = this.y;
      this.shyTimer = 0;
      this.pauseTimer = 0;
    }

    tapPlay(flowerMgr, world) {
      this.shyTimer = 0.7;
      Garden.Sound.playPetalTap(8);
      const blooms = flowerMgr.getBloomingPlants().filter((b) => b !== this.plant);
      if (blooms.length > 0) {
        this.targetPlant = U.pick(blooms);
        this.flying = true;
        this.flyT = 0;
        this.startX = this.x;
        this.startY = this.y;
      }
    }

    update(dt, world, flowerMgr) {
      if (this.shyTimer > 0) {
        this.shyTimer -= dt;
        return;
      }
      if (this.flying && this.targetPlant) {
        this.flyT += dt * 0.65;
        const u = U.clamp(this.flyT, 0, 1);
        const h = this.targetPlant.getHeadPosition(world);
        this.x = U.lerp(this.startX, h.x, u);
        this.y = U.lerp(this.startY, h.y, u) - Math.sin(u * Math.PI) * 55;
        if (u >= 1) {
          this.plant = this.targetPlant;
          this.climbT = 0.85;
          this.flying = false;
          this.pauseTimer = 2.0;
        }
        return;
      }

      if (!this.plant) return;
      if (this.pauseTimer > 0) {
        this.pauseTimer -= dt;
      } else {
        this.climbT += this.dir * dt * 0.16;
        if (this.climbT >= 0.96) {
          this.climbT = 0.96;
          this.dir = -1;
          this.pauseTimer = 2.2 + Math.random() * 2.0;
        } else if (this.climbT <= 0.18) {
          this.climbT = 0.18;
          this.dir = 1;
          this.pauseTimer = 1.5;
        }
      }
      const head = this.plant.getHeadPosition(world);
      this.x = U.lerp(this.plant.x, head.x, this.climbT);
      this.y = U.lerp(this.plant.y, head.y, this.climbT);
    }

    draw(ctx, world) {
      const s = Math.min(world.W / 1280, world.H / 800) * 1.05;
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.scale(s, s);
      if (this.flying) {
        // Tiny fluttering transparent wings when hopping flowers
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.beginPath();
        ctx.ellipse(-6, -3, 5, 2.5, -0.5, 0, Math.PI * 2);
        ctx.ellipse(6, -3, 5, 2.5, 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Glossy bright red rounded shell
      ctx.fillStyle = '#e54542';
      ctx.strokeStyle = U.INK.dark;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.5, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Little dark head & cute dot eyes
      ctx.fillStyle = '#2d231c';
      ctx.beginPath();
      ctx.arc(0, -5.2, 2.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-1.1, -5.8, 0.8, 0, Math.PI * 2);
      ctx.arc(1.1, -5.8, 0.8, 0, Math.PI * 2);
      ctx.fill();

      // Polka dots & center shell line
      ctx.strokeStyle = '#2d231c';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(0, -3.5);
      ctx.lineTo(0, 6);
      ctx.stroke();
      ctx.fillStyle = '#2d231c';
      [[-2.2, -0.5], [2.2, -0.5], [-2.0, 2.8], [2.0, 2.8]].forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.arc(dx, dy, 1.15, 0, Math.PI * 2);
        ctx.fill();
      });

      // Tiny glossy highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.beginPath();
      ctx.ellipse(-2.0, -2.5, 1.4, 0.8, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // =========================================================================
  // Creature Manager
  // =========================================================================
  class CreatureManager {
    constructor(world, flowerMgr) {
      this.world = world;
      this.flowerMgr = flowerMgr;
      this.bees = [];
      this.butterflies = [];
      this.ladybugs = [];
      this.guardianBird = new GuardianBird(false);
      this.friendBird = new GuardianBird(true);
      this.pollenTrail = [];
      this.shakeDrops = [];
      this.lastBeeSeedTime = 35; // Keep open beds pristine for the player first!
    }

    initStarterCreatures() {
      const W = this.world.W;
      const H = this.world.H;
      this.guardianBird.syncHome(this.world);
      this.friendBird.syncHome(this.world);

      // 4 plump bumblebees flying over the hillside (matching m04.jpg!)
      const beeStarts = [
        { x: W * 0.29, y: H * 0.44 },
        { x: W * 0.35, y: H * 0.38 },
        { x: W * 0.65, y: H * 0.48 },
        { x: W * 0.74, y: H * 0.56 }
      ];
      beeStarts.forEach((b, i) => {
        const bee = new Bee(b.x, b.y, i);
        bee.pollenColor = i % 2 === 0 ? { ...U.SPECIES.poppy.color } : { ...U.SPECIES.daffodil.color };
        bee.pollenAmount = 0.65;
        this.bees.push(bee);
      });

      // 4 iconic watercolor butterflies fluttering across the lush meadow (Blue, Monarch, Lemon, Rose!)
      this.butterflies.push(new Butterfly(W * 0.21, H * 0.40, 'blue'));
      this.butterflies.push(new Butterfly(W * 0.37, H * 0.28, 'monarch'));
      this.butterflies.push(new Butterfly(W * 0.78, H * 0.44, 'lemon'));
      this.butterflies.push(new Butterfly(W * 0.11, H * 0.52, 'rose'));
    }

    spawnPollenTrail(x, y, color, intensity) {
      if (this.pollenTrail.length > 220) this.pollenTrail.shift();
      this.pollenTrail.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 14,
        vy: 6 + Math.random() * 14,
        r: (1.6 + Math.random() * 2.6) * intensity,
        color: color || { r: 255, g: 244, b: 175 },
        life: 1.3 + Math.random() * 0.9,
        maxLife: 2.0,
        twinkle: Math.random() * Math.PI * 2
      });
    }

    spawnWaterShakeDrop(x, y) {
      const ang = Math.random() * Math.PI * 2;
      this.shakeDrops.push({
        x,
        y,
        vx: Math.cos(ang) * (50 + Math.random() * 45),
        vy: Math.sin(ang) * 40 - 30,
        life: 0.55
      });
    }

    onFlowerBloomed(plant) {
      const bloomCount = this.flowerMgr.getBloomingPlants().length;
      this.guardianBird.reactToBloom(bloomCount);
      if (this.friendBird.active) this.friendBird.reactToBloom(bloomCount);

      // Nearest idle/flying bee rushes over to celebrate the new bloom!
      const head = plant.getHeadPosition(this.world);
      let nearest = null;
      let bestD = 9999;
      for (let i = 0; i < this.bees.length; i++) {
        const b = this.bees[i];
        if (b.mood === 'guided' || b.mood === 'grumpy') continue;
        const d = U.dist(b.x, b.y, head.x, head.y);
        if (d < bestD) {
          bestD = d;
          nearest = b;
        }
      }
      if (nearest) nearest.celebrateFlower(plant, this.world);

      // Progressive accumulation milestones -> new joyful visitors arrive from the sunlit horizon!
      const targetBees = Math.min(8, 4 + Math.floor((bloomCount - 3) / 4));
      if (this.bees.length < targetBees) {
        const newBee = new Bee(this.world.W + 25, this.world.H * (0.25 + Math.random() * 0.2), this.bees.length);
        newBee.celebrateFlower(plant, this.world);
        this.bees.push(newBee);
      }

      // Ladybugs arrive when garden grows lush!
      const targetBugs = Math.min(4, Math.floor((bloomCount - 3) / 3));
      if (bloomCount >= 5 && this.ladybugs.length < Math.max(1, targetBugs)) {
        this.ladybugs.push(new Ladybug(plant, this.world));
      }

      // Extra butterflies & rare Iridescent Rainbow Butterfly when 2+ hybrids bloom!
      const hybrids = this.flowerMgr.getHybridCount();
      const hasRainbow = this.butterflies.some((bf) => bf.variant === 'rainbow');
      if (hybrids >= 2 && !hasRainbow) {
        const rb = new Butterfly(this.world.W + 30, this.world.H * 0.25, 'rainbow');
        rb.targetX = head.x;
        rb.targetY = head.y - 30;
        this.butterflies.push(rb);
      } else if (bloomCount >= 10 && this.butterflies.length < 5) {
        this.butterflies.push(new Butterfly(-20, this.world.H * 0.3, U.pick(['monarch', 'blue', 'lemon'])));
      }
    }

    splashAreaWithWater(x, y, radius) {
      for (let i = 0; i < this.bees.length; i++) {
        const b = this.bees[i];
        if (b.mood !== 'grumpy' && U.dist(x, y, b.x, b.y) < radius) {
          b.splashWithWater();
        }
      }
      if (U.dist(x, y, this.guardianBird.x, this.guardianBird.y) < radius * 1.2 && this.guardianBird.mood !== 'grumpy') {
        this.guardianBird.reactToWaterSplash();
      }
    }

    hitTestBee(x, y) {
      const r = 34 * Math.min(this.world.W / 1280, this.world.H / 800);
      for (let i = this.bees.length - 1; i >= 0; i--) {
        if (U.dist(x, y, this.bees[i].x, this.bees[i].y) <= r) return this.bees[i];
      }
      return null;
    }

    hitTestBird(x, y) {
      const r = 40 * this.world.shed.scale;
      if (U.dist(x, y, this.guardianBird.x, this.guardianBird.y) <= r) return this.guardianBird;
      if (this.friendBird.active && U.dist(x, y, this.friendBird.x, this.friendBird.y) <= r) return this.friendBird;
      return null;
    }

    hitTestButterfly(x, y) {
      const r = 34 * Math.min(this.world.W / 1280, this.world.H / 800);
      for (let i = this.butterflies.length - 1; i >= 0; i--) {
        if (U.dist(x, y, this.butterflies[i].x, this.butterflies[i].y) <= r) return this.butterflies[i];
      }
      return null;
    }

    hitTestLadybug(x, y) {
      const r = 24 * Math.min(this.world.W / 1280, this.world.H / 800);
      for (let i = this.ladybugs.length - 1; i >= 0; i--) {
        if (U.dist(x, y, this.ladybugs[i].x, this.ladybugs[i].y) <= r) return this.ladybugs[i];
      }
      return null;
    }

    update(dt) {
      const bloomCount = this.flowerMgr.getBloomingPlants().length;
      this.guardianBird.update(dt, this.world, bloomCount);
      this.friendBird.update(dt, this.world, bloomCount);

      for (let i = 0; i < this.bees.length; i++) {
        this.bees[i].update(dt, this.world, this.flowerMgr, this);
      }
      for (let i = 0; i < this.butterflies.length; i++) {
        this.butterflies[i].update(dt, this.world, this.flowerMgr);
      }
      for (let i = 0; i < this.ladybugs.length; i++) {
        this.ladybugs[i].update(dt, this.world, this.flowerMgr);
      }

      // Shimmering golden pollen trails
      for (let i = this.pollenTrail.length - 1; i >= 0; i--) {
        const p = this.pollenTrail[i];
        p.x += (p.vx + this.world.windAt(p.x) * 16) * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) this.pollenTrail.splice(i, 1);
      }

      // Water droplets shaken off grumpy wet bees
      for (let i = this.shakeDrops.length - 1; i >= 0; i--) {
        const d = this.shakeDrops[i];
        d.vy += 190 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.life -= dt;
        if (d.life <= 0) this.shakeDrops.splice(i, 1);
      }
    }

    drawBirds(ctx) {
      this.guardianBird.draw(ctx, this.world);
      this.friendBird.draw(ctx, this.world);
    }

    drawLadybugs(ctx) {
      for (let i = 0; i < this.ladybugs.length; i++) {
        this.ladybugs[i].draw(ctx, this.world);
      }
    }

    drawFlyingCreaturesAndPollen(ctx) {
      // Shimmering stardust pollen trail behind flying bees (iconic m04.jpg glow!)
      for (let i = 0; i < this.pollenTrail.length; i++) {
        const p = this.pollenTrail[i];
        const a = U.clamp(p.life / p.maxLife, 0, 1);
        const tw = 0.65 + Math.sin(this.world.time * 9 + p.twinkle) * 0.35;
        const r = p.r * tw;
        ctx.save();
        ctx.globalAlpha = a * 0.88;
        ctx.fillStyle = U.rgbStr(p.color);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
        if (r > 2.2) {
          ctx.fillStyle = 'rgba(255, 255, 245, 0.9)';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - r * 1.9);
          ctx.lineTo(p.x + r * 0.35, p.y - r * 0.35);
          ctx.lineTo(p.x + r * 1.9, p.y);
          ctx.lineTo(p.x + r * 0.35, p.y + r * 0.35);
          ctx.lineTo(p.x, p.y + r * 1.9);
          ctx.lineTo(p.x - r * 0.35, p.y + r * 0.35);
          ctx.lineTo(p.x - r * 1.9, p.y);
          ctx.lineTo(p.x - r * 0.35, p.y - r * 0.35);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Shaken water droplets
      ctx.save();
      ctx.fillStyle = 'rgba(182, 226, 252, 0.85)';
      for (let i = 0; i < this.shakeDrops.length; i++) {
        const d = this.shakeDrops[i];
        ctx.beginPath();
        ctx.arc(d.x, d.y, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Butterflies
      for (let i = 0; i < this.butterflies.length; i++) {
        this.butterflies[i].draw(ctx, this.world);
      }

      // Bumblebees
      for (let i = 0; i < this.bees.length; i++) {
        this.bees[i].draw(ctx, this.world);
      }
    }
  }

  Garden.CreatureManager = CreatureManager;
})(window);

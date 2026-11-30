(function (global) {
  'use strict';

  const Garden = (global.Garden = global.Garden || {});
  const U = Garden.Utils;

  // Individual living flower / seed / sprout / bud on a furrow plot
  class FlowerPlant {
    constructor(plot, speciesId, genetics) {
      this.plot = plot;
      this.x = plot.x;
      this.y = plot.y;
      this.depthScale = plot.depthScale;
      this.species = speciesId;
      const sp = U.SPECIES[speciesId];

      // Continuous genetic color & traits (supports 100+ hybrid variations!)
      this.primaryColor = genetics && genetics.primaryColor ? { ...genetics.primaryColor } : { ...sp.color };
      this.secondaryColor = genetics && genetics.secondaryColor ? { ...genetics.secondaryColor } : { ...sp.accent };
      this.centerColor = genetics && genetics.centerColor ? { ...genetics.centerColor } : { ...sp.center };
      this.pattern = (genetics && genetics.pattern) || 'solid'; // 'solid' | 'ombre' | 'speckled' | 'bicolor'
      this.generation = (genetics && genetics.generation) || 1;
      this.isHybrid = !!(genetics && genetics.isHybrid);
      this.fromBee = !!(genetics && genetics.fromBee);

      // Growth state (fast, big, unmistakable continuous animation!):
      // 0.00..0.18: plump colored seed nestled in fresh soil
      // 0.18..0.44: bright green twin-leaf sprout springing up
      // 0.44..0.76: tall rising stem & big colored swelling bud
      // 0.76..1.00: petals unfurling wide into full bloom!
      this.growth = (genetics && genetics.initialGrowth !== undefined) ? genetics.initialGrowth : 0.12;
      this.waterTotal = (genetics && genetics.waterTotal !== undefined) ? genetics.waterTotal : 0.0;
      this.waterTier = 'dry'; // 'dry' | 'balanced' | 'lush'
      this.sizeMultiplier = 1.0;
      this.targetSizeMultiplier = 1.0; // Smooth elastic swell when watered!
      this.stemStretch = 1.0;          // Smooth vertical shoot-up when watered!
      this.targetStemStretch = 1.0;
      this.waterGlow = 0;              // Rising aqua-gold shimmer right after watering!
      this.saturationBoost = 0;
      this.extraPetals = false;
      this.companionCount = 0; // 0 (dry/normal) | 1 (balanced-wet) | 2 (lush watered triple cluster!)
      this.bloomed = this.growth >= 0.99;
      this.sproutedSoundPlayed = this.growth >= 0.22;

      // Living visual motion & material state
      this.seed = Math.floor(Math.random() * 100000);
      this.phase = Math.random() * Math.PI * 2;
      this.leanAngle = (Math.random() - 0.5) * 0.14;
      this.tapBounce = 0.65;
      this.bloomFlash = 0;
      this.thirstPulse = 0;
      this.thirstTimer = 0;
      this.dewdrops = [];     // Sparkling crystal dewdrops resting on petals!
      this.leafDewdrops = []; // Sparkling crystal dewdrops clinging visibly to leaves!
      this.pollinatedByColor = null;
      this.seedReleaseCooldown = 3.0 + Math.random() * 2.5;
      this.seedsReleasedCount = 0;

      if (this.bloomed) {
        this._finalizeTraitsFromWater();
        this.sizeMultiplier = this.targetSizeMultiplier;
        this.stemStretch = this.targetStemStretch;
      }
    }

    _spawnPersistentDewdrops(count) {
      const n = count || 3;
      for (let i = 0; i < n; i++) {
        if (this.dewdrops.length < 5) {
          this.dewdrops.push({
            ox: (Math.random() - 0.5) * 24,
            oy: (Math.random() - 0.5) * 16,
            vy: 0.4 + Math.random() * 0.5, // Very slow gentle glide so dewdrops linger ~28-35s!
            r: 2.8 + Math.random() * 1.9,
            life: 26 + Math.random() * 10,
            maxLife: 36,
            twinkle: Math.random() * Math.PI * 2
          });
        }
        if (this.leafDewdrops.length < 4) {
          this.leafDewdrops.push({
            side: i % 2 === 0 ? -1 : 1,
            frac: 0.45 + Math.random() * 0.4,
            r: 2.6 + Math.random() * 1.6,
            life: 28 + Math.random() * 10,
            maxLife: 38,
            twinkle: Math.random() * Math.PI * 2
          });
        }
      }
    }

    _finalizeTraitsFromWater() {
      // Dramatic, 5yo-unmistakable standalone watering contrast!
      // Dry (unwatered): petite compact jewel flower (0.68x flower, 0.78x short stem, no dewdrops)
      // Balanced water: tall healthy flower (1.12x flower, 1.12x stem, 1 companion bud, dewdrops)
      // Generous water: GIANT lush multi-blossom (1.46x huge open flower, 1.38x tall stem, 2 companion blossoms, sparkling dewdrops!)
      const w = U.clamp(this.waterTotal, 0, 2.5);
      if (w < 0.28) {
        this.waterTier = 'dry';
        this.targetSizeMultiplier = 0.68;
        this.targetStemStretch = 0.78;
        this.saturationBoost = 20;
        this.extraPetals = false;
        this.companionCount = 0;
        this.primaryColor = U.adjustColor(this.primaryColor, 18, -8);
      } else if (w < 0.85) {
        this.waterTier = 'balanced';
        this.targetSizeMultiplier = U.lerp(1.06, 1.24, (w - 0.28) / 0.57);
        this.targetStemStretch = U.lerp(1.08, 1.24, (w - 0.28) / 0.57);
        this.saturationBoost = 4;
        this.extraPetals = w > 0.62;
        this.companionCount = w > 0.58 ? 1 : 0;
        this._spawnPersistentDewdrops(2);
      } else {
        this.waterTier = 'lush';
        this.targetSizeMultiplier = U.lerp(1.34, 1.52, Math.min(1, (w - 0.85) / 0.85));
        this.targetStemStretch = U.lerp(1.26, 1.44, Math.min(1, (w - 0.85) / 0.85));
        this.saturationBoost = 2;
        this.extraPetals = true;
        this.companionCount = 2;
        this._spawnPersistentDewdrops(4);
      }
    }

    mixColorFrom(donorColor, strength, patternHint) {
      const ratio = U.clamp(strength, 0.28, 0.65);
      this.secondaryColor = { ...donorColor };
      this.primaryColor = U.mixFloralColors(this.primaryColor, donorColor, ratio);
      this.isHybrid = true;
      this.generation = Math.min(6, this.generation + 1);
      if (patternHint) {
        this.pattern = patternHint;
      } else {
        this.pattern = U.pick(['bicolor', 'ombre', 'speckled']);
      }
      this.pollinatedByColor = { ...donorColor };
      this.bloomFlash = 1.0;
      this.tapBounce = Math.max(this.tapBounce, 0.85);
    }

    receiveWater(amount) {
      this.waterTotal = Math.min(2.5, this.waterTotal + amount * 1.65);
      this.thirstPulse = 0;
      this.waterGlow = Math.min(1.0, this.waterGlow + amount * 1.4);

      if (!this.bloomed) {
        this.growth = Math.min(1.0, this.growth + amount * 0.62);
        this.targetStemStretch = U.lerp(0.95, 1.38, Math.min(1, this.waterTotal / 1.1));
        this.tapBounce = Math.max(this.tapBounce, 0.42);
        if (this.leafDewdrops.length < 3 && Math.random() < 0.5) {
          this._spawnPersistentDewdrops(1);
        }
      } else {
        // Watering ANY bloomed flower visibly shoots its stem WAY taller, opens its petals huge, sprouts side blossoms, and coats leaves+petals with sparkling crystal dewdrops!
        const prevTier = this.waterTier;
        if (this.waterTotal >= 0.85) {
          this.waterTier = 'lush';
          this.targetSizeMultiplier = U.lerp(1.36, 1.54, Math.min(1, (this.waterTotal - 0.85) / 0.85));
          this.targetStemStretch = U.lerp(1.28, 1.46, Math.min(1, (this.waterTotal - 0.85) / 0.85));
          this.extraPetals = true;
          this.companionCount = 2;
          if (prevTier !== 'lush') {
            this.bloomFlash = 1.0;
            this.tapBounce = 1.0;
            Garden.Sound.playBloom(U.SPECIES[this.species].pitchIndex, 1.35);
          }
        } else if (this.waterTotal >= 0.30) {
          this.waterTier = 'balanced';
          this.targetSizeMultiplier = U.lerp(1.08, 1.28, (this.waterTotal - 0.30) / 0.55);
          this.targetStemStretch = U.lerp(1.10, 1.26, (this.waterTotal - 0.30) / 0.55);
          this.extraPetals = this.waterTotal > 0.55;
          this.companionCount = this.waterTotal > 0.52 ? 1 : 0;
          if (prevTier === 'dry') {
            this.bloomFlash = 0.9;
            this.tapBounce = 0.95;
            Garden.Sound.playSprout();
          }
        } else {
          this.tapBounce = Math.max(this.tapBounce, 0.35);
        }

        if (Math.random() < 0.72) {
          this._spawnPersistentDewdrops(1);
        }
      }
    }

    getHeadPosition(world) {
      const sp = U.SPECIES[this.species];
      const stemProgress = U.smoothstep(0.14, 0.82, this.growth);
      const scale = this.depthScale * this.stemStretch;
      const stemH = 58 * sp.stemH * stemProgress * scale;
      const w = world.windAt(this.x);
      const sway = (w * 11 + Math.sin(world.time * 2.2 + this.phase) * 3.5 + Math.sin(this.tapBounce * Math.PI * 3) * this.tapBounce * 10) * stemProgress * this.depthScale;
      return {
        x: this.x + sway + this.leanAngle * stemH,
        y: this.y - stemH
      };
    }

    update(dt, world, manager) {
      const moist = this.plot.moisture;

      if (!this.bloomed) {
        // Fast, rewarding continuous growth!
        // Watered soil: seed -> full bloom in ~3-6 seconds!
        // Dry soil (no water): sprouts visibly in ~1.5s, shows gentle water-drop hint as bud,
        // and eventually opens into a cute petite jewel mini-flower (~13-16s) showing the dry-vs-watered branch!
        let growthRate;
        if (moist > 0.26) {
          growthRate = 0.14 + moist * 0.24; // ~3 to 5 seconds to full bloom!
          this.waterTotal = Math.min(2.5, this.waterTotal + moist * dt * 0.14);
        } else if (this.fromBee) {
          // Bee-pollinated floating hybrid seeds sprout briskly so players clearly witness bee->flower multiplication!
          growthRate = 0.11;
          this.waterTotal = Math.max(this.waterTotal, 0.55);
        } else if (this.growth < 0.24) {
          // Pop out of soil into visible cute green sprout right away (~0.7s)
          growthRate = 0.18;
        } else {
          // Dry unwatered growth: steady visible climb to a cute petite miniature flower (~14s)
          growthRate = 0.055;
        }

        const prev = this.growth;
        this.growth = Math.min(1.0, this.growth + growthRate * dt);

        if (!this.sproutedSoundPlayed && this.growth >= 0.22) {
          this.sproutedSoundPlayed = true;
          Garden.Sound.playSprout();
          this.tapBounce = 0.85;
        }

        // Gentle picture-only water-droplet thought bubble on dry buds so 5yo knows watering makes it BIG!
        if (moist <= 0.26 && this.growth > 0.42 && this.growth < 0.82) {
          this.thirstTimer += dt;
          if (this.thirstTimer > 4.2) {
            this.thirstTimer = 0;
            this.thirstPulse = 1.6;
          }
        }

        // Entering bloom!
        if (!this.bloomed && this.growth >= 0.99) {
          this.growth = 1.0;
          this.bloomed = true;
          this._finalizeTraitsFromWater();

          // Neighbor color blending ("隣同士の色が混ざった中間色の花")
          const neighbors = world.findNeighborPlants(this.plot, 128 * (world.H / 800));
          const bloomingNeighbors = neighbors.filter((n) => n.bloomed);
          if (bloomingNeighbors.length > 0 && !this.isHybrid) {
            const nb = U.pick(bloomingNeighbors);
            this.mixColorFrom(nb.primaryColor, 0.36, U.pick(['ombre', 'bicolor']));
          }

          this.bloomFlash = 1.0;
          this.tapBounce = 1.0;
          const sp = U.SPECIES[this.species];
          Garden.Sound.playBloom(sp.pitchIndex, this.sizeMultiplier);

          const head = this.getHeadPosition(world);
          manager.spawnFragranceSparkles(head.x, head.y, this.primaryColor, this.waterTier === 'lush' ? 20 : 12);
          if (manager.onFlowerBloomed) {
            manager.onFlowerBloomed(this);
          }
        }
      } else {
        // Pollinated blooms release glowing hybrid cotton-fluff seeds quickly so players SEE bees multiply flowers!
        if (this.pollinatedByColor && this.seedsReleasedCount < 2) {
          this.seedReleaseCooldown -= dt;
          if (this.seedReleaseCooldown <= 0) {
            this.seedsReleasedCount++;
            this.seedReleaseCooldown = 9 + Math.random() * 6;
            const head = this.getHeadPosition(world);
            manager.spawnFloatingHybridSeed(head.x, head.y, this.species, {
              primaryColor: U.mixFloralColors(this.primaryColor, this.pollinatedByColor, 0.5),
              secondaryColor: { ...this.pollinatedByColor },
              centerColor: { ...this.centerColor },
              pattern: U.pick(['bicolor', 'ombre', 'speckled']),
              generation: Math.min(6, this.generation + 1),
              isHybrid: true,
              fromBee: true
            });
          }
        }
      }

      // Smooth elastic real-time stretching & petal expansion when watered!
      this.sizeMultiplier += (this.targetSizeMultiplier - this.sizeMultiplier) * Math.min(1, dt * 3.4);
      this.stemStretch += (this.targetStemStretch - this.stemStretch) * Math.min(1, dt * 3.2);
      this.waterGlow = Math.max(0, this.waterGlow - dt * 0.85);
      if (this.waterGlow > 0.25 && Math.random() < dt * 7) {
        const h = this.getHeadPosition(world);
        manager.spawnFragranceSparkles(
          U.lerp(this.x, h.x, Math.random()),
          U.lerp(this.y, h.y, Math.random()),
          { r: 175, g: 236, b: 255 },
          1
        );
      }

      this.tapBounce = Math.max(0, this.tapBounce - dt * 1.9);
      this.bloomFlash = Math.max(0, this.bloomFlash - dt * 1.2);
      this.thirstPulse = Math.max(0, this.thirstPulse - dt * 0.65);

      for (let i = this.dewdrops.length - 1; i >= 0; i--) {
        const d = this.dewdrops[i];
        d.oy += d.vy * dt;
        d.life -= dt;
        if (d.life <= 0 || d.oy > 26) {
          world.addWaterAt(this.x + d.ox, this.y, 0.04);
          this.dewdrops.splice(i, 1);
        }
      }

      for (let i = this.leafDewdrops.length - 1; i >= 0; i--) {
        this.leafDewdrops[i].life -= dt;
        if (this.leafDewdrops[i].life <= 0) {
          this.leafDewdrops.splice(i, 1);
        }
      }
    }
  }

  // Shared botanical watercolor + ink flower head renderer (6 unmistakable species + hybrid patterns!)
  function drawFlowerHead(ctx, species, x, y, radius, primary, secondary, center, pattern, extraPetals, openFactor, timePhase) {
    const open = U.clamp(openFactor, 0, 1);
    const r = radius * (0.38 + 0.62 * open);
    ctx.save();
    ctx.translate(x, y);

    const pCol = U.rgbStr(primary);
    const sCol = U.rgbStr(secondary);
    const cCol = U.rgbStr(center);
    const darkEdge = U.rgbStr(U.adjustColor(primary, 6, -16));

    if (species === 'poppy') {
      const petalCount = extraPetals ? 6 : 4;
      for (let i = 0; i < petalCount; i++) {
        const ang = (i / petalCount) * Math.PI * 2 + 0.35;
        ctx.save();
        ctx.rotate(ang);
        const grad = ctx.createRadialGradient(0, -r * 0.15, r * 0.1, 0, -r * 0.65, r * 0.95);
        grad.addColorStop(0, pattern === 'bicolor' ? sCol : darkEdge);
        grad.addColorStop(0.52, pCol);
        grad.addColorStop(1, pattern === 'ombre' ? sCol : U.rgbStr(U.adjustColor(primary, -4, 14)));
        ctx.fillStyle = grad;
        ctx.strokeStyle = U.INK.soft;
        ctx.lineWidth = Math.max(1.0, r * 0.065);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-r * 0.68, -r * 0.25, -r * 0.76, -r * 1.0, 0, -r * 1.08);
        ctx.bezierCurveTo(r * 0.76, -r * 1.0, r * 0.68, -r * 0.25, 0, 0);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = cCol;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.27, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe585';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.29, Math.sin(a) * r * 0.29, r * 0.058, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (species === 'daffodil') {
      const outerCount = extraPetals ? 8 : 6;
      for (let i = 0; i < outerCount; i++) {
        const ang = (i / outerCount) * Math.PI * 2 - Math.PI / 2;
        ctx.save();
        ctx.rotate(ang);
        ctx.fillStyle = (pattern === 'ombre' || pattern === 'bicolor') && i % 2 === 0 ? sCol : pCol;
        ctx.strokeStyle = U.INK.soft;
        ctx.lineWidth = Math.max(1.0, r * 0.062);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-r * 0.36, -r * 0.56, 0, -r * 1.12);
        ctx.quadraticCurveTo(r * 0.36, -r * 0.56, 0, 0);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = pattern === 'bicolor' ? sCol : U.rgbStr(U.adjustColor(secondary, 12, -4));
      ctx.strokeStyle = U.INK.soft;
      ctx.lineWidth = Math.max(1.0, r * 0.068);
      ctx.beginPath();
      const lobes = 8;
      for (let i = 0; i <= lobes * 2; i++) {
        const a = (i / (lobes * 2)) * Math.PI * 2;
        const rr = r * (i % 2 === 0 ? 0.46 : 0.36);
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = cCol;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.19, 0, Math.PI * 2);
      ctx.fill();
    } else if (species === 'lupine') {
      const tiers = extraPetals ? 9 : 7;
      const spireH = r * 2.55;
      for (let t = 0; t < tiers; t++) {
        const frac = t / (tiers - 1);
        const ty = r * 0.72 - frac * spireH;
        const w = r * U.lerp(0.66, 0.24, frac);
        const fCol = frac > 0.55 || pattern === 'ombre' || pattern === 'bicolor'
          ? U.rgbStr(U.mixFloralColors(primary, secondary, frac * 0.85))
          : pCol;

        [-1, 0, 1].forEach((side) => {
          if (frac > 0.82 && side !== 0) return;
          const fx = side * w * 0.62;
          const fr = w * (side === 0 ? 0.54 : 0.48);
          ctx.fillStyle = side === 0 ? U.rgbStr(U.adjustColor(primary, 0, 12)) : fCol;
          ctx.strokeStyle = U.INK.soft;
          ctx.lineWidth = Math.max(0.85, r * 0.052);
          ctx.beginPath();
          ctx.ellipse(fx, ty, fr * 1.05, fr * 0.8, side * 0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
      }
      ctx.fillStyle = cCol;
      ctx.beginPath();
      ctx.arc(0, r * 0.72 - spireH - r * 0.16, r * 0.15, 0, Math.PI * 2);
      ctx.fill();
    } else if (species === 'cornflower') {
      const petals = extraPetals ? 12 : 9;
      for (let i = 0; i < petals; i++) {
        const ang = (i / petals) * Math.PI * 2 + timePhase * 0.03;
        ctx.save();
        ctx.rotate(ang);
        ctx.fillStyle = (pattern === 'ombre' || pattern === 'bicolor') && i % 2 === 1 ? sCol : pCol;
        ctx.strokeStyle = U.INK.soft;
        ctx.lineWidth = Math.max(0.9, r * 0.055);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-r * 0.23, -r * 0.86);
        ctx.lineTo(-r * 0.09, -r * 1.08);
        ctx.lineTo(0, -r * 0.90);
        ctx.lineTo(r * 0.09, -r * 1.08);
        ctx.lineTo(r * 0.23, -r * 0.86);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = cCol;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    } else if (species === 'marigold') {
      const layers = extraPetals ? 3 : 2;
      for (let ly = 0; ly < layers; ly++) {
        const count = 11 - ly * 2;
        const lr = r * (1.05 - ly * 0.28);
        const col = ly === 0 ? pCol : (ly === 1 ? sCol : U.rgbStr(U.adjustColor(primary, 6, 16)));
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2 + ly * 0.35;
          ctx.save();
          ctx.rotate(ang);
          ctx.fillStyle = col;
          ctx.strokeStyle = U.INK.soft;
          ctx.lineWidth = Math.max(0.85, r * 0.05);
          ctx.beginPath();
          ctx.ellipse(0, -lr * 0.56, lr * 0.25, lr * 0.50, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.fillStyle = cCol;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.23, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const petals = extraPetals ? 14 : 10;
      for (let i = 0; i < petals; i++) {
        const ang = (i / petals) * Math.PI * 2;
        ctx.save();
        ctx.rotate(ang);
        ctx.fillStyle = (pattern === 'ombre' || pattern === 'bicolor') && i % 2 === 0 ? sCol : pCol;
        ctx.strokeStyle = U.INK.soft;
        ctx.lineWidth = Math.max(0.9, r * 0.052);
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.60, r * 0.20, r * 0.50, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = cCol;
      ctx.strokeStyle = U.INK.soft;
      ctx.lineWidth = Math.max(0.9, r * 0.055);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.31, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (pattern === 'speckled' && open > 0.6) {
      ctx.fillStyle = sCol;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.5;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.54, Math.sin(a) * r * 0.54, r * 0.085, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  class FlowerManager {
    constructor(world) {
      this.world = world;
      this.petals = [];
      this.sparkles = [];
      this.floatingSeeds = [];
      this.onFlowerBloomed = null;
    }

    seedStarterGarden() {
      // Wide-open, inviting starter beds: only 3 compact blooms + 2 small sprouts on 41 plots (36 wide-open soil spots!)
      const starters = [
        { idx: 1, sp: 'poppy', g: 1.0, w: 0.16 },
        { idx: 7, sp: 'daffodil', g: 1.0, w: 0.16 },
        { idx: 12, sp: 'poppy', g: 1.0, w: 0.16 },
        { idx: 21, sp: 'cornflower', g: 0.36, w: 0.10 },
        { idx: 35, sp: 'daisy', g: 0.34, w: 0.10 }
      ];

      starters.forEach((st) => {
        const plot = this.world.plots[st.idx];
        if (!plot || plot.plant) return;
        plot.plant = new FlowerPlant(plot, st.sp, { initialGrowth: st.g, waterTotal: st.w });
        plot.moisture = 0.10;
      });
    }

    plantSeedAt(x, y, speciesId, customGenetics, allowLawn) {
      const furrowReach = 62 * (this.world.H / 800);
      // 1. Prefer an empty plot right near (x, y)
      let emptyBest = null;
      let emptyD = furrowReach;
      for (let i = 0; i < this.world.plots.length; i++) {
        const p = this.world.plots[i];
        if (p.plant) continue;
        const d = U.dist(x, y, p.x, p.y);
        if (d < emptyD) {
          emptyD = d;
          emptyBest = p;
        }
      }

      if (emptyBest) {
        const alreadyWet = emptyBest.moisture > 0.32;
        emptyBest.plant = new FlowerPlant(emptyBest, speciesId, {
          ...(customGenetics || {}),
          initialGrowth: alreadyWet ? 0.24 : 0.15,
          waterTotal: alreadyWet ? emptyBest.moisture * 0.85 : 0.0
        });
        this.world.spawnSoilCrumble(emptyBest.x, emptyBest.y, 7);
        this.spawnFragranceSparkles(emptyBest.x, emptyBest.y - 8, U.SPECIES[speciesId].color, 7);
        return emptyBest.plant;
      }

      // 2. If tapped/dropped on open grass or open furrow spot with no nearby occupied plant, create a custom plot right at (x, y)!
      if (allowLawn && y > this.world.H * 0.35 && y < this.world.H * 0.86) {
        const nearestAny = this.world.findNearestPlot(x, y, 36 * (this.world.H / 800));
        if (!nearestAny) {
          const lawnPlot = this.world.createCustomLawnPlot(x, y);
          lawnPlot.plant = new FlowerPlant(lawnPlot, speciesId, {
            ...(customGenetics || {}),
            initialGrowth: 0.15,
            waterTotal: 0.0
          });
          this.world.spawnSoilCrumble(x, y, 7);
          this.spawnFragranceSparkles(x, y - 8, U.SPECIES[speciesId].color, 7);
          return lawnPlot.plant;
        }
      }

      // 3. If dropped directly on a growing sprout/bud, mix genetics into a two-tone hybrid!
      const plot = this.world.findNearestPlot(x, y, 80 * (this.world.H / 800));
      if (plot && plot.plant && plot.plant.growth < 0.88) {
        const donor = customGenetics && customGenetics.primaryColor
          ? customGenetics.primaryColor
          : U.SPECIES[speciesId].color;
        plot.plant.mixColorFrom(donor, 0.48, 'bicolor');
        plot.plant.growth = Math.min(0.95, plot.plant.growth + 0.16);
        this.spawnFragranceSparkles(plot.x, plot.y - 16, donor, 10);
        return plot.plant;
      }
      return null;
    }

    getBloomingPlants() {
      const list = [];
      for (let i = 0; i < this.world.plots.length; i++) {
        const p = this.world.plots[i].plant;
        if (p && p.bloomed) list.push(p);
      }
      return list;
    }

    getGrowingPlants() {
      const list = [];
      for (let i = 0; i < this.world.plots.length; i++) {
        const p = this.world.plots[i].plant;
        if (p && p.growth >= 0.22 && !p.bloomed) list.push(p);
      }
      return list;
    }

    getAllPlants() {
      const list = [];
      for (let i = 0; i < this.world.plots.length; i++) {
        if (this.world.plots[i].plant) list.push(this.world.plots[i].plant);
      }
      return list;
    }

    getHybridCount() {
      let c = 0;
      for (let i = 0; i < this.world.plots.length; i++) {
        const p = this.world.plots[i].plant;
        if (p && p.bloomed && p.isHybrid) c++;
      }
      return c;
    }

    spawnFragranceSparkles(x, y, color, count) {
      const n = count || 8;
      for (let i = 0; i < n; i++) {
        if (this.sparkles.length > 200) this.sparkles.shift();
        const ang = Math.random() * Math.PI * 2;
        const spd = 14 + Math.random() * 38;
        this.sparkles.push({
          x: x + (Math.random() - 0.5) * 16,
          y: y + (Math.random() - 0.5) * 12,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 24,
          r: 2.5 + Math.random() * 3.8,
          life: 0.9 + Math.random() * 0.7,
          maxLife: 1.4,
          color: i % 3 === 0 ? { r: 255, g: 248, b: 196 } : color,
          twinkle: Math.random() * Math.PI * 2
        });
      }
    }

    spawnPetals(x, y, color, count) {
      const n = count || 4;
      for (let i = 0; i < n; i++) {
        if (this.petals.length > 90) this.petals.shift();
        this.petals.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.3) * 38,
          vy: -20 - Math.random() * 28,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 4.5,
          r: 4.5 + Math.random() * 3.5,
          color: { ...color },
          groundY: y + 36 + Math.random() * 50,
          settled: false,
          life: 14 + Math.random() * 8
        });
      }
    }

    spawnFloatingHybridSeed(x, y, speciesId, genetics) {
      const empties = this.world.plots.filter((p) => !p.plant);
      if (empties.length === 0) return false;
      // Pick a nearby empty furrow spot so the visual cause-and-effect from bee -> flower is unmistakable!
      empties.sort((a, b) => U.dist(a.x, a.y, x, y) - U.dist(b.x, b.y, x, y));
      const pool = empties.slice(0, Math.min(5, empties.length));
      const target = U.pick(pool);
      this.floatingSeeds.push({
        x,
        y,
        startX: x,
        startY: y,
        targetPlot: target,
        species: speciesId,
        genetics,
        t: 0,
        duration: 2.8 + Math.random() * 1.4,
        arcH: 65 + Math.random() * 40,
        phase: Math.random() * Math.PI * 2
      });
      return true;
    }

    tapPlantAt(x, y) {
      const plants = this.getAllPlants().sort((a, b) => b.y - a.y);
      for (let i = 0; i < plants.length; i++) {
        const p = plants[i];
        const head = p.getHeadPosition(this.world);
        const hitR = (p.bloomed ? 40 : 32) * p.depthScale;
        if (U.dist(x, y, head.x, head.y) <= hitR || U.dist(x, y, p.x, p.y - 14) <= hitR * 0.85) {
          p.tapBounce = 1.0;
          if (p.bloomed) {
            this.spawnPetals(head.x, head.y, p.primaryColor, 5);
            this.spawnFragranceSparkles(head.x, head.y, p.primaryColor, 14);
            Garden.Sound.playPetalTap(U.SPECIES[p.species].pitchIndex);
            return { type: 'bloom', plant: p, head };
          } else {
            if (p.plot.moisture > 0.24) {
              p.growth = Math.min(0.99, p.growth + 0.22);
              this.spawnFragranceSparkles(head.x, head.y, p.primaryColor, 7);
              Garden.Sound.playSprout();
            } else {
              p.thirstPulse = 2.0;
              p.growth = Math.min(0.95, p.growth + 0.08);
              Garden.Sound.playSoilCrumble();
            }
            return { type: 'bud', plant: p, head };
          }
        }
      }

      for (let i = this.world.borderFlowers.length - 1; i >= 0; i--) {
        const b = this.world.borderFlowers[i];
        if (b.bloomProg < 0.6) continue;
        const headY = b.y - 34 * b.scale;
        if (U.dist(x, y, b.x, headY) < 28 * b.scale) {
          b.wiggle = 1.0;
          this.spawnPetals(b.x, headY, b.primary, 3);
          this.spawnFragranceSparkles(b.x, headY, b.primary, 7);
          Garden.Sound.playPetalTap(U.SPECIES[b.species].pitchIndex);
          return { type: 'border', flower: b };
        }
      }

      return null;
    }

    triggerBreezePetals() {
      const blooms = this.getBloomingPlants();
      for (let i = 0; i < Math.min(5, blooms.length); i++) {
        const b = U.pick(blooms);
        const h = b.getHeadPosition(this.world);
        this.spawnPetals(h.x, h.y, b.primaryColor, 2);
      }
      for (let i = 0; i < 3; i++) {
        const bf = U.pick(this.world.borderFlowers);
        if (bf && bf.bloomProg > 0.8) {
          this.spawnPetals(bf.x, bf.y - 30 * bf.scale, bf.primary, 1);
        }
      }
    }

    update(dt) {
      for (let i = 0; i < this.world.plots.length; i++) {
        const p = this.world.plots[i].plant;
        if (p) p.update(dt, this.world, this);
      }

      for (let i = this.petals.length - 1; i >= 0; i--) {
        const pt = this.petals[i];
        if (!pt.settled) {
          const w = this.world.windAt(pt.x);
          pt.vx += (w * 42 - pt.vx * 1.4) * dt;
          pt.vy += (28 - pt.vy * 0.6) * dt;
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.rot += pt.vrot * dt;
          if (pt.y >= pt.groundY) {
            pt.y = pt.groundY;
            pt.settled = true;
          }
        } else {
          pt.life -= dt;
          if (pt.life <= 0) this.petals.splice(i, 1);
        }
      }

      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const sp = this.sparkles[i];
        const w = this.world.windAt(sp.x);
        sp.x += (sp.vx + w * 24) * dt;
        sp.y += sp.vy * dt;
        sp.vx *= 0.96;
        sp.vy *= 0.97;
        sp.life -= dt;
        if (sp.life <= 0) this.sparkles.splice(i, 1);
      }

      // Floating hybrid cotton-fluff seeds -> visibly sprout a new hybrid flower on landing!
      for (let i = this.floatingSeeds.length - 1; i >= 0; i--) {
        const fs = this.floatingSeeds[i];
        fs.t += dt / fs.duration;
        const u = U.clamp(fs.t, 0, 1);
        fs.x = U.lerp(fs.startX, fs.targetPlot.x, u) + Math.sin(u * Math.PI * 3 + fs.phase) * 16;
        fs.y = U.lerp(fs.startY, fs.targetPlot.y, u) - Math.sin(u * Math.PI) * fs.arcH;
        if (Math.random() < dt * 8) {
          this.spawnFragranceSparkles(fs.x, fs.y, fs.genetics.primaryColor, 1);
        }
        if (u >= 1) {
          if (!fs.targetPlot.plant) {
            fs.targetPlot.plant = new FlowerPlant(fs.targetPlot, fs.species, {
              ...fs.genetics,
              initialGrowth: 0.28,
              waterTotal: 0.72,
              fromBee: true
            });
            fs.targetPlot.moisture = Math.max(fs.targetPlot.moisture, 0.52);
            this.spawnFragranceSparkles(fs.targetPlot.x, fs.targetPlot.y - 10, fs.genetics.primaryColor, 10);
            Garden.Sound.playSprout();
          }
          this.floatingSeeds.splice(i, 1);
        }
      }
    }

    drawAllPlantsAndBorders(ctx, drawInRowCallback) {
      const items = [];
      for (let i = 0; i < this.world.plots.length; i++) {
        const p = this.world.plots[i].plant;
        if (p) items.push({ y: p.y, kind: 'plant', obj: p });
      }
      for (let i = 0; i < this.world.borderFlowers.length; i++) {
        const b = this.world.borderFlowers[i];
        if (b.bloomProg > 0.05) items.push({ y: b.y, kind: 'border', obj: b });
      }
      items.sort((a, b) => a.y - b.y);

      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (it.kind === 'plant') {
          this._drawFurrowPlant(ctx, it.obj);
        } else {
          this._drawBorderFlower(ctx, it.obj);
        }
        if (drawInRowCallback) drawInRowCallback(it.y);
      }
    }

    _drawFurrowPlant(ctx, p) {
      const sp = U.SPECIES[p.species];
      const s = p.depthScale;
      const g = p.growth;
      const w = this.world.windAt(p.x);
      const bounce = Math.sin(p.tapBounce * Math.PI * 3) * p.tapBounce * 0.24;

      ctx.save();

      // Stage 1: Plump, brightly visible species-colored seeds nestled in soil (0..0.28)
      if (g < 0.28) {
        const seedAlpha = 1 - U.smoothstep(0.20, 0.28, g);
        ctx.globalAlpha = seedAlpha;
        // Little cozy pale-earth mound ring so seeds pop out clearly against dark dirt!
        ctx.fillStyle = 'rgba(210, 178, 134, 0.48)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 1, 13 * s, 6 * s, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = U.rgbStr(p.primaryColor);
        ctx.strokeStyle = U.INK.dark;
        ctx.lineWidth = 1.2;
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath();
          ctx.ellipse(p.x + k * 6 * s, p.y - 2 * s + Math.abs(k) * 1.8, 4.4 * s, 3.0 * s, k * 0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      if (g < 0.14) {
        ctx.restore();
        return;
      }

      // Stage 2+: Lush vibrant green sprout & rising stem (stretches visibly taller when watered!)
      const stemProg = U.smoothstep(0.14, 0.82, g);
      const scale = s * (p.bloomed ? p.sizeMultiplier : U.lerp(0.85, 1.15, Math.min(1, p.waterTotal)));
      const stemScale = s * p.stemStretch;
      const stemH = 58 * sp.stemH * stemProg * stemScale;
      const swayX = (w * 11 + Math.sin(this.world.time * 2.2 + p.phase) * 3.5 + bounce * 38) * stemProg * s;
      const tipX = p.x + swayX + p.leanAngle * stemH;
      const tipY = p.y - stemH;
      const midX = (p.x + tipX) * 0.5 + swayX * 0.2;
      const midY = (p.y + tipY) * 0.52;

      // Ground shadow
      ctx.fillStyle = 'rgba(35, 24, 14, 0.24)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 1, 13 * scale, 5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Big vivid bright-green sprout leaves
      const leafProg = U.smoothstep(0.14, 0.36, g);
      const leafLen = 23 * leafProg * scale;
      const leafW = 8.4 * leafProg * scale;
      this._drawLeaf(ctx, p.x, p.y - 4 * scale, -0.88 + w * 0.12, leafLen, leafW, '#7cb44c');
      this._drawLeaf(ctx, p.x, p.y - 4 * scale, 0.88 + w * 0.12, leafLen, leafW, '#689e3e');

      if (stemProg > 0.30) {
        const upperLeaf = U.smoothstep(0.30, 0.65, g);
        this._drawLeaf(ctx, midX, midY + 4 * scale, -1.05 + w * 0.15, 20 * upperLeaf * scale, 6.4 * upperLeaf * scale, '#82bc52');
        this._drawLeaf(ctx, midX, midY + 2 * scale, 1.05 + w * 0.15, 19 * upperLeaf * scale, 6.2 * upperLeaf * scale, '#6ca442');
      }

      // Sparkling crystal dewdrops resting visibly on the watered flower's leaves!
      if (p.leafDewdrops.length > 0 && leafProg > 0.4) {
        for (let i = 0; i < p.leafDewdrops.length; i++) {
          const ld = p.leafDewdrops[i];
          const a = U.clamp(ld.life / 4.0, 0, 0.96);
          const lx = (i < 2 ? p.x : midX) + ld.side * leafLen * ld.frac * 0.72;
          const ly = (i < 2 ? p.y - 6 * scale : midY) - leafLen * ld.frac * 0.48;
          this._drawSparklingDewdrop(ctx, lx, ly, ld.r * s, a, this.world.time * 4.5 + ld.twinkle);
        }
      }

      if (stemH > 3) {
        ctx.strokeStyle = '#4e7e32';
        ctx.lineWidth = Math.max(2.2, 3.6 * scale);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.quadraticCurveTo(midX, midY, tipX, tipY);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(196, 232, 128, 0.58)';
        ctx.lineWidth = Math.max(0.9, 1.2 * scale);
        ctx.beginPath();
        ctx.moveTo(p.x - 0.9, p.y);
        ctx.quadraticCurveTo(midX - 0.9, midY, tipX - 0.9, tipY);
        ctx.stroke();
      }

      // Stage 3: Big unmistakable colored swelling Bud (0.40..0.82)
      if (g >= 0.40 && g < 0.82) {
        const budProg = U.smoothstep(0.40, 0.76, g);
        const budR = (8.5 + budProg * 9.5) * scale;
        ctx.save();
        ctx.translate(tipX, tipY);
        const droop = p.species === 'poppy' ? (1 - budProg) * 0.55 : 0;
        ctx.rotate(droop + w * 0.15);

        ctx.fillStyle = U.rgbStr(p.primaryColor);
        ctx.strokeStyle = U.INK.dark;
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.ellipse(0, -budR * 0.48, budR * 0.66, budR * 0.92, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#5e8e3b';
        ctx.beginPath();
        ctx.arc(0, 0, budR * 0.70, 0, Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Stage 4: Big Lush Unfurling / Full Bloom (0.76..1.0)!
      if (g >= 0.76) {
        const open = U.easeOutBack(U.clamp((g - 0.76) / 0.24, 0, 1));
        const headR = 25.5 * scale * (1 + Math.sin(p.tapBounce * Math.PI) * 0.15);

        // Generously watered flowers sprout 1 or 2 companion side blossoms (dramatic visual branch!)
        if (p.companionCount >= 1 && open > 0.65) {
          const sideSign = p.seed % 2 === 0 ? 1 : -1;
          const sides = p.companionCount >= 2 ? [-1, 1] : [sideSign];
          sides.forEach((sgn, idx) => {
            const sideX = tipX + sgn * (19 + idx * 3) * scale;
            const sideY = tipY + (14 + idx * 4) * scale;
            ctx.strokeStyle = '#527f34';
            ctx.lineWidth = Math.max(1.6, 2.5 * scale);
            ctx.beginPath();
            ctx.moveTo(midX, midY);
            ctx.quadraticCurveTo((midX + sideX) * 0.5, sideY + 6, sideX, sideY);
            ctx.stroke();
            drawFlowerHead(
              ctx,
              p.species,
              sideX,
              sideY,
              headR * 0.68,
              p.secondaryColor,
              p.primaryColor,
              p.centerColor,
              p.pattern,
              false,
              open,
              p.phase + 1 + idx
            );
          });
        }

        // Luminous warm glow on freshly bloomed, hybrid, or super-watered flowers
        if (p.bloomFlash > 0.02 || p.waterTier === 'lush') {
          const glowA = Math.max(p.bloomFlash * 0.68, p.waterTier === 'lush' ? 0.18 : 0);
          const glow = ctx.createRadialGradient(tipX, tipY, 2, tipX, tipY, headR * 2.2);
          glow.addColorStop(0, `rgba(255, 248, 198, ${glowA.toFixed(3)})`);
          glow.addColorStop(1, 'rgba(255, 248, 198, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(tipX, tipY, headR * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.save();
        ctx.translate(tipX, tipY);
        ctx.rotate(w * 0.14 + bounce * 0.6);
        drawFlowerHead(
          ctx,
          p.species,
          0,
          0,
          headR,
          p.primaryColor,
          p.secondaryColor,
          p.centerColor,
          p.pattern,
          p.extraPetals,
          open,
          p.phase
        );
        ctx.restore();

        // Sparkling persistent crystal dewdrops on watered petals!
        for (let i = 0; i < p.dewdrops.length; i++) {
          const d = p.dewdrops[i];
          const a = U.clamp(d.life / 4.0, 0, 0.96);
          this._drawSparklingDewdrop(ctx, tipX + d.ox * s, tipY + d.oy * s, d.r * s, a, this.world.time * 4.5 + d.twinkle);
        }
      }

      // Picture-only blue water-droplet thought bubble above dry buds (ZERO text!)
      if (p.thirstPulse > 0.02) {
        const a = Math.min(1, p.thirstPulse);
        const bx = tipX;
        const by = tipY - 26 * s - (2.0 - p.thirstPulse) * 6;
        ctx.save();
        ctx.globalAlpha = a * 0.94;
        ctx.fillStyle = 'rgba(255, 253, 245, 0.94)';
        ctx.strokeStyle = U.INK.soft;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(bx, by, 14 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#4aaef0';
        ctx.beginPath();
        ctx.moveTo(bx, by - 8 * s);
        ctx.quadraticCurveTo(bx + 7 * s, by + 1 * s, bx, by + 7 * s);
        ctx.quadraticCurveTo(bx - 7 * s, by + 1 * s, bx, by - 8 * s);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    }

    _drawBorderFlower(ctx, b) {
      const s = b.scale * U.easeOutBack(b.bloomProg);
      const sp = U.SPECIES[b.species];
      const w = this.world.windAt(b.x);
      const wig = Math.sin(b.wiggle * Math.PI * 3) * b.wiggle * 8;
      const stemH = 38 * sp.stemH * s;
      const sway = (w * 9 + Math.sin(this.world.time * 1.9 + b.phase) * 3 + wig) * s;
      const tipX = b.x + sway;
      const tipY = b.y - stemH;

      ctx.save();
      this._drawLeaf(ctx, b.x, b.y - 4 * s, -0.9 + w * 0.1, 16 * s, 5.2 * s, '#568036');
      this._drawLeaf(ctx, b.x, b.y - 4 * s, 0.9 + w * 0.1, 15 * s, 5.0 * s, '#689342');

      ctx.strokeStyle = '#4c7430';
      ctx.lineWidth = Math.max(1.5, 2.8 * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.quadraticCurveTo((b.x + tipX) * 0.5, (b.y + tipY) * 0.55, tipX, tipY);
      ctx.stroke();

      ctx.translate(tipX, tipY);
      ctx.rotate(w * 0.12);
      drawFlowerHead(ctx, b.species, 0, 0, 17.5 * s, b.primary, b.secondary, b.center, 'solid', false, 1, b.phase);
      ctx.restore();
    }

    _drawSparklingDewdrop(ctx, x, y, r, alpha, twinklePhase) {
      ctx.save();
      ctx.globalAlpha = alpha;
      // Plump translucent crystal droplet body
      const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r * 1.15);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, '#c6eeff');
      g.addColorStop(1, '#79c6ef');
      ctx.fillStyle = g;
      ctx.strokeStyle = 'rgba(54, 118, 168, 0.65)';
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Crisp specular highlight
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x - r * 0.32, y - r * 0.32, r * 0.36, 0, Math.PI * 2);
      ctx.fill();

      // Twinkling 4-point star glint!
      const gl = Math.sin(twinklePhase);
      if (gl > 0.25) {
        const sr = r * (1.2 + gl * 1.1);
        ctx.fillStyle = `rgba(255, 255, 255, ${(gl * 0.92).toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(x, y - sr);
        ctx.lineTo(x + sr * 0.2, y - sr * 0.2);
        ctx.lineTo(x + sr, y);
        ctx.lineTo(x + sr * 0.2, y + sr * 0.2);
        ctx.lineTo(x, y + sr);
        ctx.lineTo(x - sr * 0.2, y + sr * 0.2);
        ctx.lineTo(x - sr, y);
        ctx.lineTo(x - sr * 0.2, y - sr * 0.2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _drawLeaf(ctx, x, y, angle, len, width, color) {
      if (len < 2) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = color;
      ctx.strokeStyle = U.INK.soft;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-width, -len * 0.5, 0, -len);
      ctx.quadraticCurveTo(width, -len * 0.5, 0, 0);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    drawParticles(ctx) {
      for (let i = 0; i < this.petals.length; i++) {
        const pt = this.petals[i];
        ctx.save();
        ctx.globalAlpha = U.clamp(pt.life * 0.3, 0, 0.92);
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.fillStyle = U.rgbStr(pt.color);
        ctx.strokeStyle = 'rgba(65, 45, 32, 0.35)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.r * 1.15, pt.r * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Prominent glowing hybrid cotton-fluff seeds gliding from bee-pollinated flowers into empty furrows!
      for (let i = 0; i < this.floatingSeeds.length; i++) {
        const fs = this.floatingSeeds[i];
        ctx.save();
        ctx.translate(fs.x, fs.y);
        const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
        halo.addColorStop(0, U.rgbStr(fs.genetics.primaryColor, 0.55));
        halo.addColorStop(1, U.rgbStr(fs.genetics.primaryColor, 0));
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();

        // Fluffy white dandelion-like parachute strands
        ctx.strokeStyle = 'rgba(255, 253, 244, 0.95)';
        ctx.lineWidth = 1.4;
        for (let k = -2; k <= 2; k++) {
          ctx.beginPath();
          ctx.moveTo(0, 2);
          ctx.lineTo(k * 4.5, -10 + Math.abs(k) * 1.4);
          ctx.stroke();
        }
        ctx.fillStyle = U.rgbStr(fs.genetics.primaryColor);
        ctx.strokeStyle = U.INK.dark;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(0, 5, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      for (let i = 0; i < this.sparkles.length; i++) {
        const sp = this.sparkles[i];
        const a = U.clamp(sp.life / sp.maxLife, 0, 1);
        const tw = 0.65 + Math.sin(this.world.time * 10 + sp.twinkle) * 0.35;
        const r = sp.r * tw;
        ctx.save();
        ctx.globalAlpha = a * 0.92;
        ctx.translate(sp.x, sp.y);
        ctx.fillStyle = U.rgbStr(sp.color);
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.6);
        ctx.quadraticCurveTo(r * 0.25, -r * 0.25, r * 1.6, 0);
        ctx.quadraticCurveTo(r * 0.25, r * 0.25, 0, r * 1.6);
        ctx.quadraticCurveTo(-r * 0.25, r * 0.25, -r * 1.6, 0);
        ctx.quadraticCurveTo(-r * 0.25, -r * 0.25, 0, -r * 1.6);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  Garden.FlowerPlant = FlowerPlant;
  Garden.drawFlowerHead = drawFlowerHead;
  Garden.FlowerManager = FlowerManager;
})(window);

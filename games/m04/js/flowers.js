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

      // Growth state (continuous!)
      // 0.00..0.18: nestled seed
      // 0.18..0.46: twin-leaf sprout
      // 0.46..0.78: rising stem & swelling bud
      // 0.78..1.00: petals unfurling into full bloom
      this.growth = (genetics && genetics.initialGrowth !== undefined) ? genetics.initialGrowth : 0.04;
      this.waterTotal = (genetics && genetics.waterTotal !== undefined) ? genetics.waterTotal : 0.6;
      this.sizeMultiplier = 1.0; // Computed from waterTotal when blooming!
      this.saturationBoost = 0;  // Low water -> petite jewel deep hue; high water -> big fluffy lush bloom!
      this.extraPetals = false;  // High water -> extra double petal ring / companion side blossom!
      this.bloomed = this.growth >= 0.99;
      this.sproutedSoundPlayed = this.growth >= 0.22;

      // Living visual motion & material state
      this.seed = Math.floor(Math.random() * 100000);
      this.phase = Math.random() * Math.PI * 2;
      this.leanAngle = (Math.random() - 0.5) * 0.16;
      this.tapBounce = 0;
      this.bloomFlash = 0;
      this.thirstPulse = 0;
      this.dewdrops = []; // Glistening water droplets sliding along petals!
      this.pollenTimer = 0;
      this.pollinatedByColor = null;
      this.seedReleaseCooldown = 8 + Math.random() * 8;
      this.hasReleasedSeed = false;

      if (this.bloomed) {
        this._finalizeTraitsFromWater();
      }
    }

    _finalizeTraitsFromWater() {
      // Water amount shapes size, richness, and lushness!
      const w = U.clamp(this.waterTotal, 0.2, 1.8);
      if (w < 0.55) {
        // Petite jewel-like vibrant flower
        this.sizeMultiplier = U.lerp(0.76, 0.90, (w - 0.2) / 0.35);
        this.saturationBoost = 18;
        this.extraPetals = false;
      } else if (w < 1.05) {
        // Classic storybook bloom
        this.sizeMultiplier = U.lerp(0.92, 1.12, (w - 0.55) / 0.5);
        this.saturationBoost = 4;
        this.extraPetals = false;
      } else {
        // Giant lush double-fluffy bloom with morning dew!
        this.sizeMultiplier = U.lerp(1.14, 1.40, Math.min(1, (w - 1.05) / 0.65));
        this.saturationBoost = 0;
        this.extraPetals = true;
      }
      this.primaryColor = U.adjustColor(this.primaryColor, this.saturationBoost, this.saturationBoost > 10 ? -6 : 2);
    }

    // Mix genetics when another seed lands on a young sprout OR a bee brings pollen!
    mixColorFrom(donorColor, strength, patternHint) {
      const ratio = U.clamp(strength, 0.15, 0.65);
      this.secondaryColor = U.mixFloralColors(this.secondaryColor, donorColor, Math.min(0.85, ratio + 0.25));
      this.primaryColor = U.mixFloralColors(this.primaryColor, donorColor, ratio);
      this.isHybrid = true;
      this.generation = Math.min(6, this.generation + 1);
      if (patternHint) {
        this.pattern = patternHint;
      } else if (this.pattern === 'solid') {
        this.pattern = U.pick(['ombre', 'bicolor', 'speckled']);
      }
      this.pollinatedByColor = { ...donorColor };
      this.bloomFlash = Math.max(this.bloomFlash, 0.65);
      this.tapBounce = Math.max(this.tapBounce, 0.6);
    }

    receiveWater(amount) {
      this.waterTotal = Math.min(2.0, this.waterTotal + amount * 0.95);
      if (this.growth < 0.99) {
        // Water accelerates germination & blooming smoothly!
        this.growth = Math.min(1.0, this.growth + amount * 0.28);
      } else {
        // Watering a blooming flower beads glistening dewdrops on petals & refreshes it!
        this.tapBounce = Math.max(this.tapBounce, 0.35);
        if (this.dewdrops.length < 5 && Math.random() < 0.45) {
          this.dewdrops.push({
            ox: (Math.random() - 0.5) * 18,
            oy: (Math.random() - 0.5) * 12,
            vy: 4 + Math.random() * 6,
            r: 2.2 + Math.random() * 1.8,
            life: 1.0
          });
        }
      }
    }

    getHeadPosition(world) {
      const sp = U.SPECIES[this.species];
      const stemProgress = U.smoothstep(0.16, 0.85, this.growth);
      const scale = this.depthScale * (this.bloomed ? this.sizeMultiplier : 0.95);
      const stemH = 54 * sp.stemH * stemProgress * scale;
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
        // Continuous natural growth driven by soil moisture (+ gentle ambient growth even when idle so buds slowly swell!)
        const growthRate = moist > 0.24
          ? (0.045 + moist * 0.13)
          : (this.growth >= 0.45 ? 0.011 : 0.005); // Buds slowly swell even in idle!
        const prev = this.growth;
        this.growth = Math.min(1.0, this.growth + growthRate * dt);

        if (!this.sproutedSoundPlayed && this.growth >= 0.22) {
          this.sproutedSoundPlayed = true;
          Garden.Sound.playSprout();
          this.tapBounce = 0.7;
        }

        // Entering bloom! Absorb subtle tint from blooming neighbors & finalize water traits!
        if (prev < 0.99 && this.growth >= 0.99) {
          this.growth = 1.0;
          this.bloomed = true;
          this._finalizeTraitsFromWater();

          // Neighbor color blending (explicitly requested: "隣同士の色が混ざった中間色の花")
          const neighbors = world.findNeighborPlants(this.plot, 115 * (world.H / 800));
          const bloomingNeighbors = neighbors.filter((n) => n.bloomed);
          if (bloomingNeighbors.length > 0 && !this.isHybrid) {
            const nb = U.pick(bloomingNeighbors);
            this.mixColorFrom(nb.primaryColor, 0.34, U.pick(['ombre', 'bicolor']));
          }

          this.bloomFlash = 1.0;
          this.tapBounce = 1.0;
          const sp = U.SPECIES[this.species];
          Garden.Sound.playBloom(sp.pitchIndex, this.sizeMultiplier);

          const head = this.getHeadPosition(world);
          manager.spawnFragranceSparkles(head.x, head.y, this.primaryColor, 14);
          if (manager.onFlowerBloomed) {
            manager.onFlowerBloomed(this);
          }
        }
      } else {
        // Pollinated blooms occasionally release floating hybrid seeds onto the breeze!
        if (this.pollinatedByColor && !this.hasReleasedSeed) {
          this.seedReleaseCooldown -= dt;
          if (this.seedReleaseCooldown <= 0) {
            this.hasReleasedSeed = true;
            const head = this.getHeadPosition(world);
            manager.spawnFloatingHybridSeed(head.x, head.y, this.species, {
              primaryColor: U.mixFloralColors(this.primaryColor, this.pollinatedByColor, 0.5),
              secondaryColor: { ...this.pollinatedByColor },
              centerColor: { ...this.centerColor },
              pattern: U.pick(['ombre', 'bicolor', 'speckled']),
              generation: Math.min(6, this.generation + 1),
              isHybrid: true
            });
          }
        }
      }

      // Decay bounce, flash, thirst hint
      this.tapBounce = Math.max(0, this.tapBounce - dt * 1.9);
      this.bloomFlash = Math.max(0, this.bloomFlash - dt * 1.4);
      this.thirstPulse = Math.max(0, this.thirstPulse - dt * 0.65);

      // Update sliding dewdrops on petals -> drip down into soil!
      for (let i = this.dewdrops.length - 1; i >= 0; i--) {
        const d = this.dewdrops[i];
        d.oy += d.vy * dt;
        d.vy += 12 * dt;
        d.life -= dt * 0.35;
        if (d.life <= 0 || d.oy > 34) {
          world.addWaterAt(this.x + d.ox, this.y, 0.06);
          this.dewdrops.splice(i, 1);
        }
      }
    }
  }

  // Shared botanical watercolor + ink flower head renderer (used for furrow plants, border flowers & seed pouches!)
  function drawFlowerHead(ctx, species, x, y, radius, primary, secondary, center, pattern, extraPetals, openFactor, timePhase) {
    const open = U.clamp(openFactor, 0, 1);
    const r = radius * (0.35 + 0.65 * open);
    ctx.save();
    ctx.translate(x, y);

    const pCol = U.rgbStr(primary);
    const sCol = U.rgbStr(secondary);
    const cCol = U.rgbStr(center);
    const darkEdge = U.rgbStr(U.adjustColor(primary, 6, -16));

    if (species === 'poppy') {
      // Cup-shaped ruffled silky poppy petals (signature flower of m04.jpg!)
      const petalCount = extraPetals ? 6 : 4;
      for (let i = 0; i < petalCount; i++) {
        const ang = (i / petalCount) * Math.PI * 2 + 0.35;
        ctx.save();
        ctx.rotate(ang);
        const grad = ctx.createRadialGradient(0, -r * 0.15, r * 0.1, 0, -r * 0.65, r * 0.9);
        grad.addColorStop(0, pattern === 'bicolor' ? sCol : darkEdge);
        grad.addColorStop(0.55, pCol);
        grad.addColorStop(1, pattern === 'ombre' ? sCol : U.rgbStr(U.adjustColor(primary, -4, 14)));
        ctx.fillStyle = grad;
        ctx.strokeStyle = U.INK.soft;
        ctx.lineWidth = Math.max(1.0, r * 0.07);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-r * 0.65, -r * 0.25, -r * 0.72, -r * 0.98, 0, -r * 1.05);
        ctx.bezierCurveTo(r * 0.72, -r * 0.98, r * 0.65, -r * 0.25, 0, 0);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // Fuzzy dark velvet poppy stamen center
      ctx.fillStyle = cCol;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe585';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.28, Math.sin(a) * r * 0.28, r * 0.055, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (species === 'daffodil') {
      // 6 pointed outer perianth petals + ruffled 3D central trumpet cup (exact m04.jpg daffodils!)
      const outerCount = extraPetals ? 8 : 6;
      for (let i = 0; i < outerCount; i++) {
        const ang = (i / outerCount) * Math.PI * 2 - Math.PI / 2;
        ctx.save();
        ctx.rotate(ang);
        ctx.fillStyle = pattern === 'ombre' && i % 2 === 0 ? sCol : pCol;
        ctx.strokeStyle = U.INK.soft;
        ctx.lineWidth = Math.max(1.0, r * 0.065);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-r * 0.34, -r * 0.55, 0, -r * 1.08);
        ctx.quadraticCurveTo(r * 0.34, -r * 0.55, 0, 0);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // Ruffled central trumpet cup
      ctx.fillStyle = pattern === 'bicolor' ? sCol : U.rgbStr(U.adjustColor(secondary, 10, -4));
      ctx.strokeStyle = U.INK.soft;
      ctx.lineWidth = Math.max(1.0, r * 0.07);
      ctx.beginPath();
      const lobes = 8;
      for (let i = 0; i <= lobes * 2; i++) {
        const a = (i / (lobes * 2)) * Math.PI * 2;
        const rr = r * (i % 2 === 0 ? 0.44 : 0.35);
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
      ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
    } else if (species === 'lupine') {
      // Iconic tall spire of stacked purple-violet florets (matching left & right borders of m04.jpg!)
      const tiers = extraPetals ? 9 : 7;
      const spireH = r * 2.45;
      for (let t = 0; t < tiers; t++) {
        const frac = t / (tiers - 1);
        const ty = r * 0.72 - frac * spireH;
        const w = r * U.lerp(0.62, 0.22, frac);
        const fCol = frac > 0.65 || pattern === 'ombre'
          ? U.rgbStr(U.mixFloralColors(primary, secondary, frac * 0.78))
          : pCol;

        [-1, 0, 1].forEach((side) => {
          if (frac > 0.82 && side !== 0) return;
          const fx = side * w * 0.62;
          const fr = w * (side === 0 ? 0.52 : 0.46);
          ctx.fillStyle = side === 0 ? U.rgbStr(U.adjustColor(primary, 0, 12)) : fCol;
          ctx.strokeStyle = U.INK.soft;
          ctx.lineWidth = Math.max(0.85, r * 0.055);
          ctx.beginPath();
          ctx.ellipse(fx, ty, fr * 1.05, fr * 0.78, side * 0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
      }
      // Pale sunlit tip bud
      ctx.fillStyle = cCol;
      ctx.beginPath();
      ctx.arc(0, r * 0.72 - spireH - r * 0.16, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
    } else if (species === 'cornflower') {
      // Starry jagged radiating petals (exact cobalt-blue blooms in bottom-right of m04.jpg!)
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
        ctx.lineTo(-r * 0.22, -r * 0.85);
        ctx.lineTo(-r * 0.08, -r * 1.05);
        ctx.lineTo(0, -r * 0.88);
        ctx.lineTo(r * 0.08, -r * 1.05);
        ctx.lineTo(r * 0.22, -r * 0.85);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = cCol;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.27, 0, Math.PI * 2);
      ctx.fill();
    } else if (species === 'marigold') {
      // Plush double-layered tangerine pom-pom petals
      const layers = extraPetals ? 3 : 2;
      for (let ly = 0; ly < layers; ly++) {
        const count = 11 - ly * 2;
        const lr = r * (1.02 - ly * 0.28);
        const col = ly === 0 ? pCol : (ly === 1 ? sCol : U.rgbStr(U.adjustColor(primary, 6, 16)));
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2 + ly * 0.35;
          ctx.save();
          ctx.rotate(ang);
          ctx.fillStyle = col;
          ctx.strokeStyle = U.INK.soft;
          ctx.lineWidth = Math.max(0.85, r * 0.05);
          ctx.beginPath();
          ctx.ellipse(0, -lr * 0.56, lr * 0.24, lr * 0.48, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.fillStyle = cCol;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Daisy: crisp cream-white (or hybrid pastel!) radiating petals with plump golden center
      const petals = extraPetals ? 14 : 10;
      for (let i = 0; i < petals; i++) {
        const ang = (i / petals) * Math.PI * 2;
        ctx.save();
        ctx.rotate(ang);
        ctx.fillStyle = pattern === 'ombre' ? sCol : pCol;
        ctx.strokeStyle = U.INK.soft;
        ctx.lineWidth = Math.max(0.9, r * 0.055);
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.58, r * 0.19, r * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = cCol;
      ctx.strokeStyle = U.INK.soft;
      ctx.lineWidth = Math.max(0.9, r * 0.055);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.30, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Speckled hybrid pattern overlay (delicate fairy freckles!)
    if (pattern === 'speckled' && open > 0.6) {
      ctx.fillStyle = sCol;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.5;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52, r * 0.075, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  class FlowerManager {
    constructor(world) {
      this.world = world;
      this.petals = [];        // Detached softly drifting petals (persistence on ground too!)
      this.sparkles = [];      // Fragrance & golden pollen sparkles
      this.floatingSeeds = []; // Cross-pollinated floating hybrid seeds gliding on the breeze!
      this.onFlowerBloomed = null;
    }

    seedStarterGarden() {
      // Initial state: sparse soil furrows with inviting starter blooms & tiny twin-leaf sprouts
      // Matches m04.jpg's hillside silhouette while leaving ~32 soil spots wide open for the player!
      const starters = [
        { idx: 1, sp: 'poppy', g: 1.0, w: 0.9 },
        { idx: 3, sp: 'poppy', g: 0.84, w: 0.75 },
        { idx: 6, sp: 'daffodil', g: 1.0, w: 0.95 },
        { idx: 12, sp: 'poppy', g: 1.0, w: 1.05 },
        { idx: 14, sp: 'daffodil', g: 0.68, w: 0.65 },
        { idx: 16, sp: 'lupine', g: 1.0, w: 0.85 },
        { idx: 20, sp: 'cornflower', g: 0.36, w: 0.55 },
        { idx: 23, sp: 'poppy', g: 0.34, w: 0.5 },
        { idx: 26, sp: 'marigold', g: 0.38, w: 0.6 },
        { idx: 33, sp: 'daisy', g: 0.32, w: 0.5 },
        { idx: 38, sp: 'daffodil', g: 1.0, w: 0.9 }
      ];

      starters.forEach((st) => {
        const plot = this.world.plots[st.idx];
        if (!plot || plot.plant) return;
        plot.plant = new FlowerPlant(plot, st.sp, { initialGrowth: st.g, waterTotal: st.w });
        plot.moisture = Math.max(plot.moisture, 0.35);
      });
    }

    plantSeedAt(x, y, speciesId, customGenetics) {
      const plot = this.world.findNearestPlot(x, y, 72 * (this.world.H / 800));
      if (!plot) return null;

      if (!plot.plant) {
        plot.plant = new FlowerPlant(plot, speciesId, customGenetics);
        this.world.spawnSoilCrumble(plot.x, plot.y, 5);
        return plot.plant;
      }

      // If spot already has a seed/sprout, mix colors into a hybrid!
      if (plot.plant.growth < 0.72) {
        const donor = customGenetics && customGenetics.primaryColor
          ? customGenetics.primaryColor
          : U.SPECIES[speciesId].color;
        plot.plant.mixColorFrom(donor, 0.45);
        this.spawnFragranceSparkles(plot.x, plot.y - 12, donor, 6);
        return plot.plant;
      }

      // Otherwise look for a nearby empty plot so tossing seeds near flowers still fills the bed!
      let emptyBest = null;
      let bestD = 125 * (this.world.H / 800);
      for (let i = 0; i < this.world.plots.length; i++) {
        const p = this.world.plots[i];
        if (p.plant) continue;
        const d = U.dist(x, y, p.x, p.y);
        if (d < bestD) {
          bestD = d;
          emptyBest = p;
        }
      }
      if (emptyBest) {
        emptyBest.plant = new FlowerPlant(emptyBest, speciesId, customGenetics);
        this.world.spawnSoilCrumble(emptyBest.x, emptyBest.y, 4);
        return emptyBest.plant;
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
        if (p && p.growth >= 0.35 && !p.bloomed) list.push(p);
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
        if (this.sparkles.length > 180) this.sparkles.shift();
        const ang = Math.random() * Math.PI * 2;
        const spd = 12 + Math.random() * 34;
        this.sparkles.push({
          x: x + (Math.random() - 0.5) * 16,
          y: y + (Math.random() - 0.5) * 12,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 24,
          r: 2.2 + Math.random() * 3.5,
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
          r: 4 + Math.random() * 3.5,
          color: { ...color },
          groundY: y + 36 + Math.random() * 50,
          settled: false,
          life: 14 + Math.random() * 8
        });
      }
    }

    spawnFloatingHybridSeed(x, y, speciesId, genetics) {
      // Find an empty plot to drift gently toward
      const empties = this.world.plots.filter((p) => !p.plant);
      if (empties.length === 0) return;
      const target = U.pick(empties);
      this.floatingSeeds.push({
        x,
        y,
        startX: x,
        startY: y,
        targetPlot: target,
        species: speciesId,
        genetics,
        t: 0,
        duration: 4.5 + Math.random() * 2.5,
        arcH: 60 + Math.random() * 45,
        phase: Math.random() * Math.PI * 2
      });
    }

    tapPlantAt(x, y) {
      // Check furrow plants first (front-to-back)
      const plants = this.getAllPlants().sort((a, b) => b.y - a.y);
      for (let i = 0; i < plants.length; i++) {
        const p = plants[i];
        const head = p.getHeadPosition(this.world);
        const hitR = (p.bloomed ? 36 : 28) * p.depthScale;
        if (U.dist(x, y, head.x, head.y) <= hitR || U.dist(x, y, p.x, p.y - 12) <= hitR * 0.85) {
          p.tapBounce = 1.0;
          if (p.bloomed) {
            // Petals flutter & fragrance sparkles expand!
            this.spawnPetals(head.x, head.y, p.primaryColor, 4);
            this.spawnFragranceSparkles(head.x, head.y, p.primaryColor, 12);
            Garden.Sound.playPetalTap(U.SPECIES[p.species].pitchIndex);
            return { type: 'bloom', plant: p, head };
          } else {
            // Bud/sprout gently nudges forward if moist, or shows tiny water-droplet thought bubble if dry!
            if (p.plot.moisture > 0.25) {
              p.growth = Math.min(0.985, p.growth + 0.14);
              this.spawnFragranceSparkles(head.x, head.y, p.primaryColor, 5);
              Garden.Sound.playSprout();
            } else {
              p.thirstPulse = 1.8;
              Garden.Sound.playSoilCrumble();
            }
            return { type: 'bud', plant: p, head };
          }
        }
      }

      // Also let player tap framing border flowers for soft petals & sparkles!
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
      // Also scatter a couple petals from border flowers so meadow always feels lush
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

      // Detached petals drift on wind & softly settle on grass/soil (lasting visual traces!)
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

      // Fragrance & pollen sparkles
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

      // Floating hybrid cotton-fluff seeds gliding across the hillside to plant new generations!
      for (let i = this.floatingSeeds.length - 1; i >= 0; i--) {
        const fs = this.floatingSeeds[i];
        fs.t += dt / fs.duration;
        const u = U.clamp(fs.t, 0, 1);
        fs.x = U.lerp(fs.startX, fs.targetPlot.x, u) + Math.sin(u * Math.PI * 3 + fs.phase) * 16;
        fs.y = U.lerp(fs.startY, fs.targetPlot.y, u) - Math.sin(u * Math.PI) * fs.arcH;
        if (u >= 1) {
          if (!fs.targetPlot.plant) {
            fs.targetPlot.plant = new FlowerPlant(fs.targetPlot, fs.species, {
              ...fs.genetics,
              initialGrowth: 0.14,
              waterTotal: 0.72
            });
            fs.targetPlot.moisture = Math.max(fs.targetPlot.moisture, 0.42);
            this.spawnFragranceSparkles(fs.targetPlot.x, fs.targetPlot.y - 8, fs.genetics.primaryColor, 7);
          }
          this.floatingSeeds.splice(i, 1);
        }
      }
    }

    drawAllPlantsAndBorders(ctx, drawInRowCallback) {
      // Depth-sort furrow plants AND decorative border flowers together by y-coordinate!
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
      const bounce = Math.sin(p.tapBounce * Math.PI * 3) * p.tapBounce * 0.22;

      ctx.save();

      // Stage 1: Nestled seeds in rich soil (0..0.24)
      if (g < 0.24) {
        const seedAlpha = 1 - U.smoothstep(0.16, 0.24, g);
        ctx.globalAlpha = seedAlpha;
        ctx.fillStyle = sp.seedColor;
        ctx.strokeStyle = U.INK.soft;
        ctx.lineWidth = 1;
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath();
          ctx.ellipse(p.x + k * 5 * s, p.y - 1.5 * s + Math.abs(k) * 1.5, 3.2 * s, 2.2 * s, k * 0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      if (g < 0.14) {
        ctx.restore();
        return;
      }

      // Stage 2+: Stem & Botanical Leaves
      const stemProg = U.smoothstep(0.14, 0.85, g);
      const scale = s * (p.bloomed ? p.sizeMultiplier : 0.96);
      const stemH = 54 * sp.stemH * stemProg * scale;
      const swayX = (w * 11 + Math.sin(this.world.time * 2.2 + p.phase) * 3.5 + bounce * 36) * stemProg * s;
      const tipX = p.x + swayX + p.leanAngle * stemH;
      const tipY = p.y - stemH;
      const midX = (p.x + tipX) * 0.5 + swayX * 0.2;
      const midY = (p.y + tipY) * 0.52;

      // Soft ground shadow under plant
      ctx.fillStyle = 'rgba(35, 24, 14, 0.24)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 1, 11 * scale, 4.5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Twin sprout leaves at base (always stay as lush basal foliage!)
      const leafProg = U.smoothstep(0.15, 0.45, g);
      const leafLen = 18 * leafProg * scale;
      const leafW = 6.5 * leafProg * scale;
      this._drawLeaf(ctx, p.x, p.y - 4 * scale, -0.85 + w * 0.12, leafLen, leafW, '#6f9c46');
      this._drawLeaf(ctx, p.x, p.y - 4 * scale, 0.85 + w * 0.12, leafLen, leafW, '#5e8b3a');

      if (stemProg > 0.35) {
        const upperLeaf = U.smoothstep(0.35, 0.72, g);
        this._drawLeaf(ctx, midX, midY + 4 * scale, -1.05 + w * 0.15, 16 * upperLeaf * scale, 5.2 * upperLeaf * scale, '#76a44c');
        this._drawLeaf(ctx, midX, midY + 2 * scale, 1.05 + w * 0.15, 15 * upperLeaf * scale, 5.0 * upperLeaf * scale, '#64923e');
      }

      // Curved organic stem
      if (stemH > 3) {
        ctx.strokeStyle = '#4e7733';
        ctx.lineWidth = Math.max(1.8, 3.2 * scale);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.quadraticCurveTo(midX, midY, tipX, tipY);
        ctx.stroke();

        // Subtle warm highlight along stem
        ctx.strokeStyle = 'rgba(182, 218, 118, 0.5)';
        ctx.lineWidth = Math.max(0.8, 1.1 * scale);
        ctx.beginPath();
        ctx.moveTo(p.x - 0.8, p.y);
        ctx.quadraticCurveTo(midX - 0.8, midY, tipX - 0.8, tipY);
        ctx.stroke();
      }

      // Stage 3: Swelling Bud (0.45..0.82) — drooping fuzzy poppy buds just like m04.jpg!
      if (g >= 0.45 && g < 0.84) {
        const budProg = U.smoothstep(0.45, 0.78, g);
        const budR = (6 + budProg * 7) * scale;
        ctx.save();
        ctx.translate(tipX, tipY);
        const droop = p.species === 'poppy' ? (1 - budProg) * 0.65 : 0;
        ctx.rotate(droop + w * 0.15);

        // Colored peeking petal tip
        ctx.fillStyle = U.rgbStr(p.primaryColor);
        ctx.strokeStyle = U.INK.soft;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, -budR * 0.45, budR * 0.62, budR * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Green sepal cup hugging the bud
        ctx.fillStyle = '#5e883b';
        ctx.beginPath();
        ctx.arc(0, 0, budR * 0.66, 0, Math.PI);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Stage 4: Unfurling / Full Bloom (0.76..1.0)!
      if (g >= 0.76) {
        const open = U.easeOutBack(U.clamp((g - 0.76) / 0.24, 0, 1));
        const headR = 23.0 * scale * (1 + Math.sin(p.tapBounce * Math.PI) * 0.14);

        // Giant well-watered flowers grow an adorable companion side blossom!
        if (p.extraPetals && open > 0.75) {
          const sideX = tipX + (p.seed % 2 === 0 ? 15 : -15) * scale;
          const sideY = tipY + 12 * scale;
          ctx.strokeStyle = '#527c35';
          ctx.lineWidth = Math.max(1.4, 2.2 * scale);
          ctx.beginPath();
          ctx.moveTo(midX, midY);
          ctx.quadraticCurveTo((midX + sideX) * 0.5, sideY + 6, sideX, sideY);
          ctx.stroke();
          drawFlowerHead(
            ctx,
            p.species,
            sideX,
            sideY,
            headR * 0.66,
            p.secondaryColor,
            p.primaryColor,
            p.centerColor,
            p.pattern,
            false,
            open,
            p.phase + 1
          );
        }

        // Soft warm aura when freshly bloomed or cross-pollinated
        if (p.bloomFlash > 0.02) {
          const glow = ctx.createRadialGradient(tipX, tipY, 2, tipX, tipY, headR * 2.1);
          glow.addColorStop(0, `rgba(255, 248, 204, ${(p.bloomFlash * 0.62).toFixed(3)})`);
          glow.addColorStop(1, 'rgba(255, 248, 204, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(tipX, tipY, headR * 2.1, 0, Math.PI * 2);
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

        // Glistening dewdrops rolling softly along watered petals
        for (let i = 0; i < p.dewdrops.length; i++) {
          const d = p.dewdrops[i];
          ctx.save();
          ctx.globalAlpha = U.clamp(d.life, 0, 0.9);
          ctx.fillStyle = '#d9f2ff';
          ctx.strokeStyle = 'rgba(72, 130, 175, 0.5)';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.arc(tipX + d.ox, tipY + d.oy, d.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(tipX + d.ox - d.r * 0.3, tipY + d.oy - d.r * 0.3, d.r * 0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Picture-only blue water droplet thought puff if a dry bud is tapped (ZERO text!)
      if (p.thirstPulse > 0.02) {
        const a = Math.min(1, p.thirstPulse);
        const bx = tipX;
        const by = tipY - 24 * s - (1.8 - p.thirstPulse) * 8;
        ctx.save();
        ctx.globalAlpha = a * 0.92;
        ctx.fillStyle = 'rgba(255, 253, 245, 0.9)';
        ctx.strokeStyle = U.INK.soft;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(bx, by, 13 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Cute blue water droplet icon inside bubble
        ctx.fillStyle = '#5bb4eb';
        ctx.beginPath();
        ctx.moveTo(bx, by - 7 * s);
        ctx.quadraticCurveTo(bx + 6 * s, by + 1 * s, bx, by + 6 * s);
        ctx.quadraticCurveTo(bx - 6 * s, by + 1 * s, bx, by - 7 * s);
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

    _drawLeaf(ctx, x, y, angle, len, width, color) {
      if (len < 2) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = color;
      ctx.strokeStyle = U.INK.soft;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-width, -len * 0.5, 0, -len);
      ctx.quadraticCurveTo(width, -len * 0.5, 0, 0);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    drawParticles(ctx) {
      // Drifting & settled petals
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

      // Floating hybrid cotton-fluff seeds
      for (let i = 0; i < this.floatingSeeds.length; i++) {
        const fs = this.floatingSeeds[i];
        ctx.save();
        ctx.translate(fs.x, fs.y);
        // Glowing pastel halo
        ctx.fillStyle = U.rgbStr(fs.genetics.primaryColor, 0.28);
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
        // Delicate fluffy parachute strands
        ctx.strokeStyle = 'rgba(255, 252, 240, 0.9)';
        ctx.lineWidth = 1.1;
        for (let k = -2; k <= 2; k++) {
          ctx.beginPath();
          ctx.moveTo(0, 2);
          ctx.lineTo(k * 3.5, -7 + Math.abs(k));
          ctx.stroke();
        }
        // Colored seed core
        ctx.fillStyle = U.rgbStr(fs.genetics.primaryColor);
        ctx.strokeStyle = U.INK.soft;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(0, 4, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Fragrance & golden pollen sparkles (4-point starry glint like m04.jpg!)
      for (let i = 0; i < this.sparkles.length; i++) {
        const sp = this.sparkles[i];
        const a = U.clamp(sp.life / sp.maxLife, 0, 1);
        const tw = 0.65 + Math.sin(this.world.time * 10 + sp.twinkle) * 0.35;
        const r = sp.r * tw;
        ctx.save();
        ctx.globalAlpha = a * 0.9;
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

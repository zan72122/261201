(function (global) {
  'use strict';

  const Garden = (global.Garden = global.Garden || {});
  const U = Garden.Utils;

  // =========================================================================
  // 1. Vintage Galvanized Metal Watering Can (exact silhouette of m04.jpg!)
  // =========================================================================
  class WateringCan {
    constructor() {
      this.homeX = 140;
      this.homeY = 650;
      this.x = 140;
      this.y = 650;
      this.scale = 1;
      this.dragging = false;
      this.tilt = 0;
      this.tapPourTimer = 0;
      this.drops = [];
      this.splashes = [];
      this.emitAcc = 0;
      this.idleBob = 0;
      this.pourTarget = null; // Live aim ring on soil beneath water arc!
    }

    layout(W, H) {
      this.scale = Math.min(W / 1280, H / 800) * 1.24;
      this.homeX = W * 0.105;
      this.homeY = H * 0.79;
      if (!this.dragging) {
        this.x = this.homeX;
        this.y = this.homeY;
      }
    }

    hitTest(x, y) {
      const r = 68 * this.scale;
      return U.dist(x, y, this.x, this.y) <= r;
    }

    triggerTapSplash() {
      this.tapPourTimer = 1.4;
      Garden.Sound.playWaterDrop(0.8);
    }

    getSpoutTip() {
      const s = this.scale;
      const lx = 66 * s;
      const ly = -22 * s;
      const c = Math.cos(this.tilt);
      const sn = Math.sin(this.tilt);
      return {
        x: this.x + lx * c - ly * sn,
        y: this.y + lx * sn + ly * c
      };
    }

    update(dt, world, creatures) {
      this.idleBob += dt * 2.2;
      if (this.tapPourTimer > 0) this.tapPourTimer = Math.max(0, this.tapPourTimer - dt);

      if (!this.dragging) {
        this.x += (this.homeX - this.x) * Math.min(1, dt * 6.5);
        this.y += (this.homeY - this.y) * Math.min(1, dt * 6.5);
      }

      const targetTilt = this.dragging ? 0.55 : (this.tapPourTimer > 0 ? 0.48 : 0.02);
      this.tilt += (targetTilt - this.tilt) * Math.min(1, dt * 9);

      const pouringStrength = this.tilt > 0.22 ? U.clamp((this.tilt - 0.22) / 0.28, 0, 1) : 0;
      Garden.Sound.setWaterPouring(pouringStrength);

      if (pouringStrength > 0.1) {
        const spout = this.getSpoutTip();
        // Aim naturally right where a child holds the watering can over a furrow (short intuitive arc!)
        const aimX = U.clamp(spout.x + 28 * this.scale, 30, world.W - 30);
        const aimY = U.clamp(spout.y + 58 * this.scale, world.H * 0.35, world.H * 0.95);
        this.pourTarget = { x: aimX, y: aimY };

        // Directly feed gentle steady moisture to the soil zone under both spout aim & can base so watering NEVER misses!
        world.addWaterAt(aimX, aimY, dt * 0.55 * pouringStrength);
        if (this.dragging && world.isPointOnFurrow(this.x, this.y + 20 * this.scale, 1.25)) {
          world.addWaterAt(this.x, this.y + 20 * this.scale, dt * 0.35 * pouringStrength);
        }

        this.emitAcc += dt * (42 * pouringStrength);
        while (this.emitAcc >= 1) {
          this.emitAcc -= 1;
          if (this.drops.length < 140) {
            const spread = (Math.random() - 0.5) * 0.42;
            const spd = (68 + Math.random() * 44) * this.scale;
            const ang = 0.72 + this.tilt * 0.45 + spread;
            const groundY = U.clamp(
              aimY + (Math.random() - 0.5) * 38 * this.scale,
              world.H * 0.35,
              world.H * 0.96
            );
            this.drops.push({
              x: spout.x + (Math.random() - 0.5) * 10 * this.scale,
              y: spout.y + (Math.random() - 0.5) * 8 * this.scale,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd * 0.65,
              groundY,
              r: (2.2 + Math.random() * 1.9) * this.scale
            });
          }
        }
      } else {
        this.emitAcc = 0;
        this.pourTarget = null;
      }

      for (let i = this.drops.length - 1; i >= 0; i--) {
        const d = this.drops[i];
        d.vy += 460 * this.scale * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;

        if (Math.random() < 0.25) {
          creatures.splashAreaWithWater(d.x, d.y, 28 * this.scale);
        }

        if (d.y >= d.groundY) {
          world.addWaterAt(d.x, d.y, 0.14);
          if (this.splashes.length < 56) {
            this.splashes.push({
              x: d.x,
              y: d.y,
              r: 2,
              maxR: (14 + Math.random() * 10) * this.scale,
              life: 0.44
            });
          }
          this.drops.splice(i, 1);
        }
      }

      for (let i = this.splashes.length - 1; i >= 0; i--) {
        const sp = this.splashes[i];
        sp.life -= dt;
        sp.r += (sp.maxR - sp.r) * Math.min(1, dt * 10);
        if (sp.life <= 0) this.splashes.splice(i, 1);
      }
    }

    drawWaterParticles(ctx) {
      ctx.save();
      // Subtle shimmering water-target halo on soil while actively pouring
      if (this.dragging && this.pourTarget) {
        const g = ctx.createRadialGradient(this.pourTarget.x, this.pourTarget.y, 4, this.pourTarget.x, this.pourTarget.y, 44 * this.scale);
        g.addColorStop(0, 'rgba(176, 232, 255, 0.32)');
        g.addColorStop(1, 'rgba(176, 232, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(this.pourTarget.x, this.pourTarget.y, 44 * this.scale, 22 * this.scale, -0.25, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < this.splashes.length; i++) {
        const sp = this.splashes[i];
        ctx.strokeStyle = `rgba(210, 240, 255, ${(sp.life * 1.8).toFixed(2)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(sp.x, sp.y, sp.r, sp.r * 0.48, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (let i = 0; i < this.drops.length; i++) {
        const d = this.drops[i];
        ctx.fillStyle = 'rgba(206, 240, 255, 0.92)';
        ctx.strokeStyle = 'rgba(78, 144, 188, 0.58)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, d.r * 0.72, d.r * 1.58, Math.atan2(d.vy, d.vx) - Math.PI * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Tiny golden-white sunlight sparkle on select falling water drops (exact m04.jpg magic!)
        if (i % 5 === 0) {
          ctx.fillStyle = 'rgba(255, 253, 232, 0.92)';
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    draw(ctx) {
      const s = this.scale * (this.dragging ? 1.07 : 1.0);
      ctx.save();

      if (!this.dragging) {
        ctx.fillStyle = 'rgba(38, 52, 24, 0.28)';
        ctx.beginPath();
        ctx.ellipse(this.x + 2, this.y + 34 * s, 44 * s, 11 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.translate(this.x, this.y);
      ctx.rotate(this.tilt);
      ctx.scale(s, s);

      // Curved rustic wooden/copper top handle
      ctx.strokeStyle = '#7e5534';
      ctx.lineWidth = 7.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-26, 22);
      ctx.bezierCurveTo(-48, -14, -22, -48, 26, -24);
      ctx.stroke();
      ctx.strokeStyle = U.INK.dark;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-28, 22);
      ctx.bezierCurveTo(-51, -15, -24, -52, 28, -26);
      ctx.stroke();

      // Long tapered galvanized zinc spout
      const spoutGrad = ctx.createLinearGradient(20, 8, 66, -26);
      spoutGrad.addColorStop(0, '#7c8b89');
      spoutGrad.addColorStop(0.5, '#a8b7b4');
      spoutGrad.addColorStop(1, '#849390');
      ctx.fillStyle = spoutGrad;
      ctx.strokeStyle = U.INK.dark;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(22, 16);
      ctx.lineTo(60, -24);
      ctx.lineTo(54, -29);
      ctx.lineTo(20, 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sprinkler rose head
      ctx.save();
      ctx.translate(61, -24);
      ctx.rotate(0.68);
      ctx.fillStyle = '#c5d1ce';
      ctx.beginPath();
      ctx.ellipse(2, 0, 7.5, 13.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#475452';
      for (let r = -8; r <= 8; r += 4) {
        ctx.beginPath();
        ctx.arc(3, r, 1.1, 0, Math.PI * 2);
        ctx.arc(0, r + 1.5, 1.0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Cylindrical galvanized body
      const bodyGrad = ctx.createLinearGradient(-34, 0, 34, 0);
      bodyGrad.addColorStop(0, '#6e7c7b');
      bodyGrad.addColorStop(0.28, '#9eadab');
      bodyGrad.addColorStop(0.55, '#c4d0ce');
      bodyGrad.addColorStop(0.82, '#869593');
      bodyGrad.addColorStop(1, '#5e6b6a');
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = U.INK.dark;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-29, -20);
      ctx.lineTo(-34, 29);
      ctx.quadraticCurveTo(0, 39, 34, 29);
      ctx.lineTo(29, -20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(56, 66, 65, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-31, 4);
      ctx.quadraticCurveTo(0, 11, 31, 4);
      ctx.moveTo(-32, 18);
      ctx.quadraticCurveTo(0, 25, 32, 18);
      ctx.stroke();

      ctx.fillStyle = '#46585c';
      ctx.strokeStyle = U.INK.dark;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, -20, 29, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(130, 198, 232, 0.75)';
      ctx.beginPath();
      ctx.ellipse(2, -19, 21, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#a4b3b0';
      ctx.beginPath();
      ctx.ellipse(0, -20, 29, 9.5, 0, -Math.PI * 0.12, Math.PI * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
  }

  // =========================================================================
  // 2. Hand-Painted Cloth Seed Pouches (Picture-Only — ZERO text/numbers!)
  // =========================================================================
  class SeedPouch {
    constructor(speciesId, index) {
      this.species = speciesId;
      this.index = index;
      this.sp = U.SPECIES[speciesId];
      this.homeX = 0;
      this.homeY = 0;
      this.x = 0;
      this.y = 0;
      this.scale = 1;
      this.dragging = false;
      this.tilt = 0;
      this.hop = 0;
      this.scatterAcc = 0;
      this.aimPlot = null;
    }

    layout(W, H, total) {
      this.scale = Math.min(W / 1280, H / 800) * 1.06;
      const spacing = Math.min(66 * this.scale, (W * 0.35) / total);
      const startX = W * 0.185;
      this.homeX = startX + this.index * spacing;
      this.homeY = H * 0.915;
      if (!this.dragging) {
        this.x = this.homeX;
        this.y = this.homeY;
      }
    }

    hitTest(x, y) {
      const r = 36 * this.scale;
      return U.dist(x, y, this.x, this.y) <= r;
    }

    draw(ctx) {
      const s = this.scale * (this.dragging ? 1.14 : 1.0);
      const hopY = Math.sin(this.hop * Math.PI) * 14 * s;
      ctx.save();

      // Gentle glowing soil-spot target ring when hovering over a furrow!
      if (this.dragging && this.aimPlot) {
        ctx.fillStyle = U.rgbStr(this.sp.color, 0.28);
        ctx.strokeStyle = U.rgbStr(this.sp.color, 0.72);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(this.aimPlot.x, this.aimPlot.y, 24 * s, 11 * s, -0.32, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      if (!this.dragging) {
        ctx.fillStyle = 'rgba(38, 52, 24, 0.26)';
        ctx.beginPath();
        ctx.ellipse(this.x, this.y + 24 * s, 24 * s, 7 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.translate(this.x, this.y - hopY);
      ctx.rotate(this.tilt);
      ctx.scale(s, s);

      ctx.fillStyle = this.sp.pouchColor;
      ctx.strokeStyle = U.INK.dark;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-11, -18);
      ctx.quadraticCurveTo(-15, -28, -6, -26);
      ctx.quadraticCurveTo(0, -30, 6, -26);
      ctx.quadraticCurveTo(15, -28, 11, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = this.sp.pouchColor;
      ctx.beginPath();
      ctx.moveTo(-12, -18);
      ctx.bezierCurveTo(-24, -6, -25, 19, -12, 23);
      ctx.quadraticCurveTo(0, 26, 12, 23);
      ctx.bezierCurveTo(25, 19, 24, -6, 12, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = this.sp.pouchTrim;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-12, -17);
      ctx.quadraticCurveTo(0, -14, 12, -17);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 253, 246, 0.88)';
      ctx.strokeStyle = 'rgba(90, 68, 48, 0.28)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(0, 4, 14.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      Garden.drawFlowerHead(
        ctx,
        this.species,
        0,
        this.species === 'lupine' ? 9 : 4,
        this.species === 'lupine' ? 8.2 : 11.4,
        this.sp.color,
        this.sp.accent,
        this.sp.center,
        'solid',
        false,
        1.0,
        0
      );

      ctx.restore();
    }
  }

  // =========================================================================
  // Tool Manager
  // =========================================================================
  class ToolManager {
    constructor(world, flowerMgr, creatures) {
      this.world = world;
      this.flowerMgr = flowerMgr;
      this.creatures = creatures;
      this.wateringCan = new WateringCan();
      this.pouches = U.SPECIES_LIST.map((sp, i) => new SeedPouch(sp, i));
      this.fallingSeeds = [];
    }

    layout(W, H) {
      this.wateringCan.layout(W, H);
      this.pouches.forEach((p) => p.layout(W, H, this.pouches.length));
    }

    spawnTumblingSeed(x, y, targetX, targetY, speciesId) {
      const sp = U.SPECIES[speciesId];
      this.fallingSeeds.push({
        x,
        y,
        startX: x,
        startY: y,
        targetX,
        targetY,
        t: 0,
        dur: 0.34 + Math.random() * 0.12,
        arcH: 30 + Math.random() * 20,
        species: speciesId,
        color: U.rgbStr(sp.color),
        rot: Math.random() * Math.PI * 2
      });
      Garden.Sound.playSeedDrop();
    }

    tapSeedPouch(pouch) {
      pouch.hop = 1.0;
      const empties = this.world.plots
        .filter((p) => !p.plant)
        .sort((a, b) => U.dist(a.x, a.y, pouch.x, pouch.y) - U.dist(b.x, b.y, pouch.x, pouch.y));
      const targets = empties.length > 0
        ? empties.slice(0, Math.min(2, empties.length))
        : [U.pick(this.world.plots)];

      targets.forEach((plot) => {
        this.spawnTumblingSeed(pouch.x, pouch.y - 22, plot.x, plot.y, pouch.species);
      });
      this.creatures.guardianBird.reactToSeeds();
    }

    update(dt) {
      this.wateringCan.update(dt, this.world, this.creatures);

      for (let i = 0; i < this.pouches.length; i++) {
        const p = this.pouches[i];
        p.hop = Math.max(0, p.hop - dt * 2.8);
        if (!p.dragging) {
          p.x += (p.homeX - p.x) * Math.min(1, dt * 8);
          p.y += (p.homeY - p.y) * Math.min(1, dt * 8);
          p.tilt += (0 - p.tilt) * Math.min(1, dt * 8);
          p.scatterAcc = 0;
          p.aimPlot = null;
        } else {
          // Aim right under the pouch so dragging directly over a furrow always hits accurately!
          const aimX = p.x + 8 * p.scale;
          const aimY = p.y + 18 * p.scale;
          const nearPlot = this.world.findNearestPlot(aimX, aimY, 96 * p.scale);
          const overFurrow = nearPlot !== null || this.world.isPointOnFurrow(aimX, aimY, 1.4);
          p.aimPlot = nearPlot;
          const targetTilt = overFurrow ? 1.18 : 0.32;
          p.tilt += (targetTilt - p.tilt) * Math.min(1, dt * 9);

          if (overFurrow) {
            p.scatterAcc += dt * 6.0;
            while (p.scatterAcc >= 1) {
              p.scatterAcc -= 1;
              const tx = nearPlot ? nearPlot.x + (Math.random() - 0.5) * 14 : aimX;
              const ty = nearPlot ? nearPlot.y + (Math.random() - 0.5) * 10 : aimY;
              this.spawnTumblingSeed(p.x + 10 * p.scale, p.y + 2 * p.scale, tx, ty, p.species);
              this.creatures.guardianBird.reactToSeeds();
            }
          }
        }
      }

      for (let i = this.fallingSeeds.length - 1; i >= 0; i--) {
        const fs = this.fallingSeeds[i];
        fs.t += dt / fs.dur;
        const u = U.clamp(fs.t, 0, 1);
        fs.x = U.lerp(fs.startX, fs.targetX, u);
        fs.y = U.lerp(fs.startY, fs.targetY, u) - Math.sin(u * Math.PI) * fs.arcH;
        fs.rot += dt * 11;
        if (u >= 1) {
          this.flowerMgr.plantSeedAt(fs.targetX, fs.targetY, fs.species);
          this.fallingSeeds.splice(i, 1);
        }
      }
    }

    draw(ctx) {
      this.wateringCan.drawWaterParticles(ctx);

      // Bright species-colored tumbling seeds in flight
      for (let i = 0; i < this.fallingSeeds.length; i++) {
        const fs = this.fallingSeeds[i];
        ctx.save();
        ctx.translate(fs.x, fs.y);
        ctx.rotate(fs.rot);
        ctx.fillStyle = fs.color;
        ctx.strokeStyle = U.INK.dark;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(0, 0, 4.8, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      let draggedTool = null;
      for (let i = 0; i < this.pouches.length; i++) {
        if (this.pouches[i].dragging) draggedTool = this.pouches[i];
        else this.pouches[i].draw(ctx);
      }
      if (!this.wateringCan.dragging) {
        this.wateringCan.draw(ctx);
      } else {
        draggedTool = this.wateringCan;
      }
      if (draggedTool) {
        draggedTool.draw(ctx);
      }
    }
  }

  Garden.ToolManager = ToolManager;
})(window);

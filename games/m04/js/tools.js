(function (global) {
  'use strict';

  const Garden = (global.Garden = global.Garden || {});
  const U = Garden.Utils;

  // =========================================================================
  // 1. Vintage Galvanized Metal Watering Can (exact silhouette of m04.jpg!)
  //    Supports BOTH direct drag AND tap-to-select + tap/drag/long-press on garden!
  // =========================================================================
  class WateringCan {
    constructor() {
      this.homeX = 140;
      this.homeY = 650;
      this.x = 140;
      this.y = 650;
      this.scale = 1;
      this.dragging = false;
      this.selected = false;
      this.selectBounce = 0;
      this.tilt = 0;
      this.tapPourTimer = 0;
      // Remote pour target when selected and player taps/drags/holds anywhere on garden!
      this.remotePourTarget = null; // { x, y }
      this.remotePourTimer = 0;
      this.remoteHoldActive = false;
      this.drops = [];
      this.splashes = [];
      this.emitAcc = 0;
      this.idleBob = 0;
      this.pourTarget = null;
    }

    layout(W, H) {
      this.scale = Math.min(W / 1280, H / 800) * 1.24;
      this.homeX = W * 0.105;
      this.homeY = H * 0.79;
      if (!this.dragging && this.remotePourTimer <= 0 && !this.remoteHoldActive) {
        this.x = this.homeX;
        this.y = this.homeY;
      }
    }

    hitTest(x, y) {
      const r = 72 * this.scale;
      return U.dist(x, y, this.x, this.y) <= r || U.dist(x, y, this.homeX, this.homeY) <= r;
    }

    // Swoop the watering can directly over (targetX, targetY) and pour sparkling water right onto it!
    startRemotePour(targetX, targetY, holdMode) {
      this.remotePourTarget = { x: targetX, y: targetY };
      this.remotePourTimer = Math.max(this.remotePourTimer, 1.75);
      this.remoteHoldActive = !!holdMode;
      Garden.Sound.playWaterDrop(0.7);
    }

    updateRemotePour(targetX, targetY) {
      this.remotePourTarget = { x: targetX, y: targetY };
      this.remotePourTimer = Math.max(this.remotePourTimer, 0.55);
      this.remoteHoldActive = true;
    }

    endRemotePourHold() {
      this.remoteHoldActive = false;
    }

    triggerTapSplash() {
      this.tapPourTimer = 1.1;
      this.selectBounce = 1.0;
      Garden.Sound.playWaterDrop(0.8);
    }

    getSpoutTip() {
      const s = this.scale * (this.selected || this.dragging ? 1.16 : 1.0);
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
      this.idleBob += dt * 3.4;
      this.selectBounce = Math.max(0, this.selectBounce - dt * 2.8);
      if (this.tapPourTimer > 0) this.tapPourTimer = Math.max(0, this.tapPourTimer - dt);
      if (!this.remoteHoldActive && this.remotePourTimer > 0) {
        this.remotePourTimer = Math.max(0, this.remotePourTimer - dt);
        if (this.remotePourTimer <= 0) this.remotePourTarget = null;
      }

      const isRemotePouring = (this.remoteHoldActive || this.remotePourTimer > 0) && this.remotePourTarget;

      // Smoothly position the watering can: dragged -> finger, remote pouring -> directly above target, else -> home!
      if (isRemotePouring && !this.dragging) {
        const hoverX = U.clamp(this.remotePourTarget.x - 86 * this.scale, 46, world.W - 90);
        const hoverY = U.clamp(this.remotePourTarget.y - 54 * this.scale, 64, world.H - 60);
        this.x += (hoverX - this.x) * Math.min(1, dt * 13);
        this.y += (hoverY - this.y) * Math.min(1, dt * 13);
      } else if (!this.dragging) {
        const liftY = this.selected ? -12 * this.scale : 0;
        this.x += (this.homeX - this.x) * Math.min(1, dt * 7.5);
        this.y += (this.homeY + liftY - this.y) * Math.min(1, dt * 7.5);
      }

      const activePour = this.dragging || isRemotePouring || this.tapPourTimer > 0;
      const targetTilt = (this.dragging || isRemotePouring) ? 0.56 : (this.tapPourTimer > 0 ? 0.46 : (this.selected ? 0.10 : 0.02));
      this.tilt += (targetTilt - this.tilt) * Math.min(1, dt * 10);

      const pouringStrength = activePour && this.tilt > 0.22 ? U.clamp((this.tilt - 0.22) / 0.28, 0, 1) : 0;
      Garden.Sound.setWaterPouring(pouringStrength);

      if (pouringStrength > 0.1) {
        const spout = this.getSpoutTip();
        const aimX = isRemotePouring
          ? this.remotePourTarget.x
          : U.clamp(spout.x + 26 * this.scale, 30, world.W - 30);
        const aimY = isRemotePouring
          ? this.remotePourTarget.y
          : U.clamp(spout.y + 56 * this.scale, world.H * 0.35, world.H * 0.95);
        this.pourTarget = { x: aimX, y: aimY };

        // Continuously soak the exact target spot so soil turns deep wet & watered flowers surge!
        world.addWaterAt(aimX, aimY, dt * 0.95 * pouringStrength);
        if (this.dragging && world.isPointOnFurrow(this.x, this.y + 20 * this.scale, 1.25)) {
          world.addWaterAt(this.x, this.y + 20 * this.scale, dt * 0.40 * pouringStrength);
        }

        this.emitAcc += dt * (48 * pouringStrength);
        while (this.emitAcc >= 1) {
          this.emitAcc -= 1;
          if (this.drops.length < 150) {
            const dx = aimX - spout.x;
            const dy = aimY - spout.y;
            const flightT = 0.28 + Math.random() * 0.10;
            const vx = dx / flightT + (Math.random() - 0.5) * 32;
            const vy = (dy - 0.5 * 440 * this.scale * flightT * flightT) / flightT + (Math.random() - 0.5) * 20;
            this.drops.push({
              x: spout.x + (Math.random() - 0.5) * 10 * this.scale,
              y: spout.y + (Math.random() - 0.5) * 8 * this.scale,
              vx,
              vy,
              groundY: U.clamp(aimY + (Math.random() - 0.5) * 24 * this.scale, world.H * 0.35, world.H * 0.96),
              r: (2.3 + Math.random() * 2.0) * this.scale
            });
          }
        }
      } else {
        this.emitAcc = 0;
        this.pourTarget = null;
      }

      for (let i = this.drops.length - 1; i >= 0; i--) {
        const d = this.drops[i];
        d.vy += 440 * this.scale * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;

        if (Math.random() < 0.25) {
          creatures.splashAreaWithWater(d.x, d.y, 28 * this.scale);
        }

        if (d.y >= d.groundY) {
          world.addWaterAt(d.x, d.y, 0.16);
          if (this.splashes.length < 64) {
            this.splashes.push({
              x: d.x,
              y: d.y,
              r: 2.5,
              maxR: (16 + Math.random() * 11) * this.scale,
              life: 0.46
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
      if ((this.dragging || this.remoteHoldActive || this.remotePourTimer > 0) && this.pourTarget) {
        const g = ctx.createRadialGradient(this.pourTarget.x, this.pourTarget.y, 4, this.pourTarget.x, this.pourTarget.y, 50 * this.scale);
        g.addColorStop(0, 'rgba(176, 236, 255, 0.42)');
        g.addColorStop(1, 'rgba(176, 236, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(this.pourTarget.x, this.pourTarget.y, 50 * this.scale, 24 * this.scale, -0.25, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < this.splashes.length; i++) {
        const sp = this.splashes[i];
        ctx.strokeStyle = `rgba(218, 244, 255, ${(sp.life * 1.9).toFixed(2)})`;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.ellipse(sp.x, sp.y, sp.r, sp.r * 0.48, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (let i = 0; i < this.drops.length; i++) {
        const d = this.drops[i];
        ctx.fillStyle = 'rgba(206, 242, 255, 0.94)';
        ctx.strokeStyle = 'rgba(68, 138, 188, 0.62)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, d.r * 0.72, d.r * 1.62, Math.atan2(d.vy, d.vx) - Math.PI * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (i % 4 === 0) {
          ctx.fillStyle = 'rgba(255, 254, 236, 0.95)';
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r * 0.58, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    draw(ctx, worldTime) {
      const pulse = Math.sin((worldTime || 0) * 4.2) * 0.5 + 0.5;
      const activeScale = this.dragging ? 1.14 : (this.selected ? 1.20 + pulse * 0.05 : 1.0);
      const s = this.scale * activeScale;
      const bobY = this.selected && !this.dragging && !this.remotePourTarget ? Math.sin(this.idleBob) * 5.5 * this.scale : 0;
      const bounceY = Math.sin(this.selectBounce * Math.PI) * 14 * this.scale;

      ctx.save();

      // UNMISTAKABLE 5-YEAR-OLD SELECTION HIGHLIGHT HALO & RING (ZERO TEXT!)
      if (this.selected && !this.dragging && !this.remotePourTarget) {
        const hx = this.x;
        const hy = this.y - bobY - bounceY;
        const haloR = (68 + pulse * 10) * this.scale;
        const halo = ctx.createRadialGradient(hx, hy, 12 * this.scale, hx, hy, haloR);
        halo.addColorStop(0, 'rgba(255, 252, 210, 0.85)');
        halo.addColorStop(0.55, 'rgba(130, 218, 255, 0.45)');
        halo.addColorStop(1, 'rgba(130, 218, 255, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(hx, hy, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Crisp luminous golden-aqua selection ring
        ctx.strokeStyle = 'rgba(255, 246, 170, 0.95)';
        ctx.lineWidth = 4.2 * this.scale;
        ctx.beginPath();
        ctx.arc(hx, hy, (54 + pulse * 3.5) * this.scale, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#4fb8f0';
        ctx.lineWidth = 2.4 * this.scale;
        ctx.beginPath();
        ctx.arc(hx, hy, (57 + pulse * 3.5) * this.scale, 0, Math.PI * 2);
        ctx.stroke();

        // Orbiting bright star sparkles around selected watering can!
        for (let k = 0; k < 4; k++) {
          const ang = (worldTime || 0) * 2.0 + (k * Math.PI) / 2;
          const sx = hx + Math.cos(ang) * 58 * this.scale;
          const sy = hy + Math.sin(ang) * 46 * this.scale;
          const sr = (5.5 + pulse * 2.2) * this.scale;
          ctx.fillStyle = k % 2 === 0 ? '#fff9c4' : '#c4eeff';
          ctx.beginPath();
          ctx.moveTo(sx, sy - sr);
          ctx.lineTo(sx + sr * 0.25, sy - sr * 0.25);
          ctx.lineTo(sx + sr, sy);
          ctx.lineTo(sx + sr * 0.25, sy + sr * 0.25);
          ctx.lineTo(sx, sy + sr);
          ctx.lineTo(sx - sr * 0.25, sy + sr * 0.25);
          ctx.lineTo(sx - sr, sy);
          ctx.lineTo(sx - sr * 0.25, sy - sr * 0.25);
          ctx.closePath();
          ctx.fill();
        }
      }

      if (!this.dragging && !this.remotePourTarget) {
        ctx.fillStyle = 'rgba(38, 52, 24, 0.28)';
        ctx.beginPath();
        ctx.ellipse(this.homeX + 2, this.homeY + 34 * this.scale, 44 * this.scale, 11 * this.scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.translate(this.x, this.y - bobY - bounceY);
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

      ctx.fillStyle = 'rgba(130, 198, 232, 0.78)';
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
  //    Supports BOTH direct drag AND tap-to-select + tap/drag anywhere on soil/grass!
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
      this.selected = false;
      this.tilt = 0;
      this.hop = 0;
      this.scatterAcc = 0;
      this.aimPlot = null;
    }

    layout(W, H, total) {
      this.scale = Math.min(W / 1280, H / 800) * 1.06;
      const spacing = Math.min(68 * this.scale, (W * 0.36) / total);
      const startX = W * 0.185;
      this.homeX = startX + this.index * spacing;
      this.homeY = H * 0.912;
      if (!this.dragging) {
        this.x = this.homeX;
        this.y = this.homeY;
      }
    }

    hitTest(x, y) {
      const r = 38 * this.scale;
      const liftY = this.selected ? -18 * this.scale : 0;
      return U.dist(x, y, this.x, this.y) <= r || U.dist(x, y, this.homeX, this.homeY + liftY) <= r;
    }

    draw(ctx, worldTime) {
      const pulse = Math.sin((worldTime || 0) * 4.8 + this.index) * 0.5 + 0.5;
      const activeScale = this.dragging ? 1.18 : (this.selected ? 1.24 + pulse * 0.06 : 1.0);
      const s = this.scale * activeScale;
      const selectBob = this.selected && !this.dragging ? Math.sin((worldTime || 0) * 4.4) * 4.5 * this.scale : 0;
      const hopY = Math.sin(this.hop * Math.PI) * 16 * this.scale;
      ctx.save();

      // Gentle glowing soil-spot target ring when dragging pouch over a furrow
      if (this.dragging && this.aimPlot) {
        ctx.fillStyle = U.rgbStr(this.sp.color, 0.30);
        ctx.strokeStyle = U.rgbStr(this.sp.color, 0.78);
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.ellipse(this.aimPlot.x, this.aimPlot.y, 24 * s, 11 * s, -0.32, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // UNMISTAKABLE 5-YEAR-OLD SELECTION HIGHLIGHT HALO & GLOWING RING (ZERO TEXT!)
      if (this.selected && !this.dragging) {
        const hx = this.x;
        const hy = this.y - selectBob - hopY;
        const haloR = (46 + pulse * 8) * this.scale;
        const halo = ctx.createRadialGradient(hx, hy, 8 * this.scale, hx, hy, haloR);
        halo.addColorStop(0, 'rgba(255, 253, 214, 0.92)');
        halo.addColorStop(0.55, U.rgbStr(this.sp.color, 0.45));
        halo.addColorStop(1, U.rgbStr(this.sp.color, 0));
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(hx, hy, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Crisp bright double ring
        ctx.strokeStyle = 'rgba(255, 250, 175, 0.98)';
        ctx.lineWidth = 4.0 * this.scale;
        ctx.beginPath();
        ctx.arc(hx, hy, (34 + pulse * 3) * this.scale, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = this.sp.pouchTrim;
        ctx.lineWidth = 2.4 * this.scale;
        ctx.beginPath();
        ctx.arc(hx, hy, (37 + pulse * 3) * this.scale, 0, Math.PI * 2);
        ctx.stroke();

        // Orbiting bright star sparkles!
        for (let k = 0; k < 3; k++) {
          const ang = (worldTime || 0) * 2.4 + (k * Math.PI * 2) / 3;
          const sx = hx + Math.cos(ang) * 38 * this.scale;
          const sy = hy + Math.sin(ang) * 34 * this.scale;
          const sr = (5.0 + pulse * 2.0) * this.scale;
          ctx.fillStyle = k === 0 ? '#fff9c4' : U.rgbStr(this.sp.color);
          ctx.beginPath();
          ctx.moveTo(sx, sy - sr);
          ctx.lineTo(sx + sr * 0.25, sy - sr * 0.25);
          ctx.lineTo(sx + sr, sy);
          ctx.lineTo(sx + sr * 0.25, sy + sr * 0.25);
          ctx.lineTo(sx, sy + sr);
          ctx.lineTo(sx - sr * 0.25, sy + sr * 0.25);
          ctx.lineTo(sx - sr, sy);
          ctx.lineTo(sx - sr * 0.25, sy - sr * 0.25);
          ctx.closePath();
          ctx.fill();
        }
      }

      if (!this.dragging) {
        ctx.fillStyle = 'rgba(38, 52, 24, 0.26)';
        ctx.beginPath();
        ctx.ellipse(this.homeX, this.homeY + 24 * this.scale, 24 * this.scale, 7 * this.scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.translate(this.x, this.y - selectBob - hopY);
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

      ctx.fillStyle = 'rgba(255, 253, 246, 0.90)';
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
  // Tool Manager (Selection + Remote Tap/Drag Pour & Sow + Direct Drag!)
  // =========================================================================
  class ToolManager {
    constructor(world, flowerMgr, creatures) {
      this.world = world;
      this.flowerMgr = flowerMgr;
      this.creatures = creatures;
      this.wateringCan = new WateringCan();
      this.pouches = U.SPECIES_LIST.map((sp, i) => new SeedPouch(sp, i));
      this.fallingSeeds = [];
      this.selected = null; // null | { kind: 'can' } | { kind: 'pouch', pouch: SeedPouch }
    }

    layout(W, H) {
      this.wateringCan.layout(W, H);
      this.pouches.forEach((p) => p.layout(W, H, this.pouches.length));
    }

    selectWateringCan() {
      this.pouches.forEach((p) => { p.selected = false; });
      this.wateringCan.selected = true;
      this.wateringCan.selectBounce = 1.0;
      this.selected = { kind: 'can' };
      Garden.Sound.playWaterDrop(0.75);
    }

    selectPouch(pouch) {
      this.wateringCan.selected = false;
      this.pouches.forEach((p) => { p.selected = (p === pouch); });
      pouch.hop = 1.0;
      this.selected = { kind: 'pouch', pouch };
      Garden.Sound.playPetalTap(pouch.sp.pitchIndex);
    }

    getSelectedSummary() {
      if (!this.selected) return null;
      return this.selected.kind === 'can' ? 'watering_can' : 'pouch:' + this.selected.pouch.species;
    }

    spawnTumblingSeed(x, y, targetX, targetY, speciesId, allowLawn) {
      const sp = U.SPECIES[speciesId];
      this.fallingSeeds.push({
        x,
        y,
        startX: x,
        startY: y,
        targetX,
        targetY,
        t: 0,
        dur: 0.30 + Math.random() * 0.10,
        arcH: 36 + Math.random() * 24,
        species: speciesId,
        color: U.rgbStr(sp.color),
        allowLawn: !!allowLawn,
        rot: Math.random() * Math.PI * 2
      });
      Garden.Sound.playSeedDrop();
    }

    // Sow seeds directly onto the EXACT tapped/dragged soil or meadow grass spot!
    // Plants visible plump seeds IMMEDIATELY at (x, y) while also launching a quick visual seed arc from the pouch!
    sowAtSpot(x, y, pouch) {
      if (!pouch) return;
      pouch.hop = 1.0;
      this.flowerMgr.plantSeedAt(x, y, pouch.species, null, true);
      // Visual tumbling seed trail from pouch -> (x, y) (visual only, already planted right at (x, y)!)
      const sp = U.SPECIES[pouch.species];
      for (let k = 0; k < 2; k++) {
        this.fallingSeeds.push({
          x: pouch.x,
          y: pouch.y - 24,
          startX: pouch.x,
          startY: pouch.y - 24,
          targetX: x + (k - 0.5) * 10,
          targetY: y + (k - 0.5) * 5,
          t: 0,
          dur: 0.24 + k * 0.06,
          arcH: 34 + k * 14,
          species: pouch.species,
          color: U.rgbStr(sp.color),
          visualOnly: true,
          rot: Math.random() * Math.PI * 2
        });
      }
      Garden.Sound.playSeedDrop();
      this.creatures.guardianBird.reactToSeeds();
    }

    update(dt) {
      this.wateringCan.update(dt, this.world, this.creatures);

      for (let i = 0; i < this.pouches.length; i++) {
        const p = this.pouches[i];
        p.hop = Math.max(0, p.hop - dt * 2.8);
        if (!p.dragging) {
          const liftY = p.selected ? -18 * p.scale : 0;
          p.x += (p.homeX - p.x) * Math.min(1, dt * 8.5);
          p.y += (p.homeY + liftY - p.y) * Math.min(1, dt * 8.5);
          p.tilt += ((p.selected ? -0.06 : 0) - p.tilt) * Math.min(1, dt * 8);
          p.scatterAcc = 0;
          p.aimPlot = null;
        } else {
          const aimX = p.x + 8 * p.scale;
          const aimY = p.y + 18 * p.scale;
          const inGardenZone = aimY > this.world.H * 0.35 && aimY < this.world.H * 0.86;
          const nearPlot = this.world.findNearestPlot(aimX, aimY, 72 * p.scale);
          p.aimPlot = nearPlot;
          const targetTilt = inGardenZone ? 1.18 : 0.32;
          p.tilt += (targetTilt - p.tilt) * Math.min(1, dt * 9);

          if (inGardenZone) {
            p.scatterAcc += dt * 4.8;
            while (p.scatterAcc >= 1) {
              p.scatterAcc -= 1;
              const tx = nearPlot && !nearPlot.plant ? nearPlot.x : aimX;
              const ty = nearPlot && !nearPlot.plant ? nearPlot.y : aimY;
              this.spawnTumblingSeed(p.x + 10 * p.scale, p.y + 2 * p.scale, tx, ty, p.species, true);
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
          if (!fs.visualOnly) {
            this.flowerMgr.plantSeedAt(fs.targetX, fs.targetY, fs.species, null, fs.allowLawn);
          }
          this.fallingSeeds.splice(i, 1);
        }
      }
    }

    draw(ctx, worldTime) {
      this.wateringCan.drawWaterParticles(ctx);

      for (let i = 0; i < this.fallingSeeds.length; i++) {
        const fs = this.fallingSeeds[i];
        ctx.save();
        ctx.translate(fs.x, fs.y);
        ctx.rotate(fs.rot);
        ctx.fillStyle = fs.color;
        ctx.strokeStyle = U.INK.dark;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.2, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      let topTool = null;
      for (let i = 0; i < this.pouches.length; i++) {
        if (this.pouches[i].dragging) topTool = this.pouches[i];
        else this.pouches[i].draw(ctx, worldTime);
      }
      if (!this.wateringCan.dragging && !this.wateringCan.remotePourTarget) {
        this.wateringCan.draw(ctx, worldTime);
      } else {
        topTool = this.wateringCan;
      }
      if (topTool) {
        topTool.draw(ctx, worldTime);
      }
    }
  }

  Garden.ToolManager = ToolManager;
})(window);
